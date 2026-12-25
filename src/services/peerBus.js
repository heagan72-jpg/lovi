/**
 * Lovi Universal WebRTC Peer Bus
 * 
 * Provides direct, zero-quota, ultra-low latency (10-30ms) peer-to-peer data channels
 * between two partners across the internet using WebRTC and public STUN servers.
 * 
 * Eliminates reliance on Firestore document writes for high-frequency game moves,
 * doodle strokes, and live interactions.
 */

let Peer = null; // the peerjs library, loaded at the first connection

const STUN_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun2.l.google.com:19302' },
  { urls: 'stun:global.stun.twilio.com:3478' }
];

class UniversalPeerBus {
  constructor() {
    this.peer = null;
    this.conn = null;
    this.activeRoomKey = null;
    this.myRole = null; // 'p1' | 'p2'
    this.isConnected = false;
    this.isDestroyed = false;
    this.listeners = new Set();
    this.reconnectTimer = null;
    this.pingTimer = null;
    this.recentPacketIds = new Set();
  }

  /**
   * Derive a clean, symmetric room key so both partners always use the exact same room ID
   */
  getNormalizedRoomKey(rawCoupleId) {
    let key = rawCoupleId;
    if (!key || key.includes('partner-pending') || key.includes('partner-default') || key === 'shared_couple_room') {
      try {
        const u = localStorage.getItem('lovi_user');
        const p = localStorage.getItem('lovi_partner');
        const uObj = u ? JSON.parse(u) : null;
        const pObj = p ? JSON.parse(p) : null;

        key = uObj?.coupleId || uObj?.couple_id || pObj?.coupleId || pObj?.couple_id;
        if (!key && uObj?.id && pObj?.id) {
          key = `duo_${[String(uObj.id), String(pObj.id)].sort().join('_')}`;
        }
        if (!key) {
          key = uObj?.coupleCode || pObj?.coupleCode;
        }
      } catch {}
    }
    const clean = String(key || `solo_${JSON.parse(localStorage.getItem('lovi_user') || '{}').id || Math.random().toString(36).slice(2)}`).trim().toLowerCase().replace(/[^a-z0-9]/g, '');
    return clean.slice(0, 32) || 'loviduolobby';
  }

  /**
   * Connect or ensure connection to the couple's WebRTC peer channel
   */
  connect(rawCoupleId) {
    if (typeof window === 'undefined') return;
    const roomKey = this.getNormalizedRoomKey(rawCoupleId);

    // Already connected to this exact room
    if (this.activeRoomKey === roomKey && (this.loading || (this.peer && !this.peer.destroyed))) {
      return;
    }

    this.disconnect();
    this.isDestroyed = false;
    this.activeRoomKey = roomKey;

    if (Peer) { this.initAsP1(roomKey); return; }
    this.loading = true;
    import('peerjs').then((lib) => { Peer = lib.Peer; }).catch((err) => console.warn('[PeerBus] could not load:', err?.message || err)).finally(() => {
      this.loading = false;
      // The person may have left, or moved to another room, while it was loading
      if (Peer && !this.peer && this.activeRoomKey) this.initAsP1(this.activeRoomKey);
    });
  }

  initAsP1(roomKey) {
    if (this.isDestroyed) return;
    const p1Id = `lovi-${roomKey}-p1`;
    const p2Id = `lovi-${roomKey}-p2`;

    try {
      this.peer = new Peer(p1Id, {
        debug: 0,
        config: { iceServers: STUN_SERVERS }
      });
      this.myRole = 'p1';

      this.peer.on('open', () => {
        console.log(`[PeerBus] Online as Host (${p1Id}). Waiting for partner...`);
        this.startHeartbeat();
      });

      this.peer.on('connection', (conn) => {
        console.log('[PeerBus] Partner connected via WebRTC!');
        this.setupConnection(conn);
      });

      this.peer.on('error', (err) => {
        if (err.type === 'unavailable-id') {
          // p1Id is already taken by the other user, so this user is P2!
          console.log(`[PeerBus] Host ID taken, joining as Client (${p2Id})...`);
          try { this.peer.destroy(); } catch {}
          this.initAsP2(roomKey);
        } else {
          console.warn('[PeerBus] Host error:', err?.type || err);
        }
      });
    } catch (e) {
      console.warn('[PeerBus] Peer initialization failed:', e);
    }
  }

  initAsP2(roomKey) {
    if (this.isDestroyed) return;
    const p1Id = `lovi-${roomKey}-p1`;
    const p2Id = `lovi-${roomKey}-p2`;

    try {
      this.peer = new Peer(p2Id, {
        debug: 0,
        config: { iceServers: STUN_SERVERS }
      });
      this.myRole = 'p2';

      this.peer.on('open', () => {
        console.log(`[PeerBus] Online as Client (${p2Id}). Dialing Host (${p1Id})...`);
        this.connectToP1(p1Id);
        this.startHeartbeat();
      });

      this.peer.on('connection', (conn) => {
        this.setupConnection(conn);
      });

      this.peer.on('error', (err) => {
        if (err.type === 'peer-unavailable') {
          // Host is not online yet, retry shortly
          this.scheduleP2Retry(p1Id);
        } else if (err.type === 'unavailable-id') {
          // Both slots transiently registered, generate randomized secondary client
          console.log('[PeerBus] P2 slot busy, retrying with secondary client...');
          this.initSecondaryClient(roomKey, p1Id);
        } else {
          console.warn('[PeerBus] Client error:', err?.type || err);
        }
      });
    } catch (e) {
      console.warn('[PeerBus] P2 initialization failed:', e);
    }
  }

  connectToP1(p1Id) {
    if (this.isDestroyed || !this.peer || this.peer.destroyed) return;
    try {
      const conn = this.peer.connect(p1Id, { reliable: true });
      this.setupConnection(conn);
    } catch (e) {
      console.warn('[PeerBus] Connection attempt to host failed:', e);
    }
  }

  initSecondaryClient(roomKey, targetHostId) {
    if (this.isDestroyed) return;
    try {
      this.peer = new Peer({
        debug: 0,
        config: { iceServers: STUN_SERVERS }
      });
      this.myRole = 'p2_alt';
      this.peer.on('open', () => {
        this.connectToP1(targetHostId);
      });
      this.peer.on('connection', (conn) => this.setupConnection(conn));
    } catch {}
  }

  scheduleP2Retry(p1Id) {
    if (this.isDestroyed || (this.conn && this.conn.open)) return;
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.reconnectTimer = setTimeout(() => {
      this.connectToP1(p1Id);
    }, 2000);
  }

  setupConnection(conn) {
    if (!conn) return;
    this.conn = conn;

    conn.on('open', () => {
      this.isConnected = true;
      console.log('⚡ [PeerBus] Direct WebRTC DataChannel OPEN! Instant 0ms sync active.');
      this.send({ type: '__PEER_HANDSHAKE__', role: this.myRole, ts: Date.now() });
    });

    conn.on('data', (raw) => {
      try {
        const packet = typeof raw === 'string' ? JSON.parse(raw) : raw;
        if (!packet) return;

        // Deduplicate packet IDs
        if (packet._pId) {
          if (this.recentPacketIds.has(packet._pId)) return;
          this.recentPacketIds.add(packet._pId);
          if (this.recentPacketIds.size > 200) {
            const first = this.recentPacketIds.values().next().value;
            this.recentPacketIds.delete(first);
          }
        }

        // Handle internal keepalive
        if (packet.type === '__PEER_PING__') {
          this.send({ type: '__PEER_PONG__', ts: packet.ts });
          return;
        }
        if (packet.type === '__PEER_PONG__' || packet.type === '__PEER_HANDSHAKE__') {
          return;
        }

        // Dispatch to all app subscribers
        this.listeners.forEach((fn) => {
          try { fn(packet); } catch (e) { console.error('[PeerBus] Listener error:', e); }
        });
      } catch (e) {
        console.warn('[PeerBus] Error parsing packet:', e);
      }
    });

    conn.on('close', () => {
      this.isConnected = false;
      console.log('[PeerBus] WebRTC DataChannel closed.');
    });

    conn.on('error', (err) => {
      console.warn('[PeerBus] DataChannel error:', err);
    });
  }

  startHeartbeat() {
    if (this.pingTimer) clearInterval(this.pingTimer);
    this.pingTimer = setInterval(() => {
      if (this.isDestroyed) return;
      if (this.conn && this.conn.open) {
        this.send({ type: '__PEER_PING__', ts: Date.now() });
      } else if (this.myRole && this.myRole.startsWith('p2') && this.activeRoomKey) {
        // Attempt reconnection to host
        this.connectToP1(`lovi-${this.activeRoomKey}-p1`);
      }
    }, 4000);
  }

  /**
   * Broadcast a payload directly across WebRTC DataChannel (0 Firestore quota used)
   */
  send(payload) {
    if (!payload || !this.conn || !this.conn.open) return false;
    try {
      const packet = {
        _pId: `${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
        ...payload
      };
      this.conn.send(packet);
      return true;
    } catch (e) {
      console.warn('[PeerBus] Send failed:', e);
      return false;
    }
  }

  /**
   * Subscribe to incoming WebRTC packets
   */
  subscribe(callback) {
    if (typeof callback !== 'function') return () => {};
    this.listeners.add(callback);
    return () => {
      this.listeners.delete(callback);
    };
  }

  disconnect() {
    if (this.pingTimer) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.conn) {
      try { this.conn.close(); } catch {}
      this.conn = null;
    }
    if (this.peer) {
      try { this.peer.destroy(); } catch {}
      this.peer = null;
    }
    this.isConnected = false;
    this.myRole = null;
    this.activeRoomKey = null;
  }
}

export const peerBus = new UniversalPeerBus();
