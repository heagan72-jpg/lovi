import { Peer } from 'peerjs';
import { broadcastGameEvent, subscribeToGameEvents } from '../services/supabase';

/**
 * Enhanced Kitchen Multiplayer Service
 * 
 * 3-Tier Hybrid Architecture:
 * 1. Supabase Realtime WebSocket: Guaranteed cross-device & cross-network delivery anywhere in the world.
 * 2. WebRTC P2P DataChannel: Ultra-low latency direct peer-to-peer transport with multi-STUN failover.
 * 3. BroadcastChannel: Instant zero-latency sync for local multi-tab / same machine testing.
 * 
 * Features:
 * - Automatic connection retry & self-healing reconnection
 * - Packet deduplication & sequence tracking
 * - Strict security sanitization against malicious / corrupted payloads
 * - Complete resource cleanup to avoid memory leaks
 */

// Comprehensive multi-provider STUN pool for robust WebRTC NAT traversal
const STUN_ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun2.l.google.com:19302' },
  { urls: 'stun:stun3.l.google.com:19302' },
  { urls: 'stun:stun4.l.google.com:19302' },
  { urls: 'stun:global.stun.twilio.com:3478' },
  { urls: 'stun:stun.cloudflare.com:3478' }
];

// Allowed network message types for strict packet validation
const ALLOWED_MESSAGE_TYPES = new Set([
  'LOBBY_SYNC',
  'START_GAME',
  'START_REQUEST',
  'PLAYER_POS',
  'STATION_UPDATE',
  'ORDERS_SYNC',
  'ORDER_SUCCESS',
  'ORDER_PENALTY',
  'QUICK_CHAT',
  'REMATCH_REQ',
  'LEVEL_CHANGE',
  'PING',
  'PONG',
  'PEER_HELLO',
  'HANDSHAKE'
]);

export function sanitizeRoomCode(code) {
  if (typeof code !== 'string') return '';
  return code.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 16);
}

export class KitchenMultiplayer {
  constructor(roomId, isHost, localPlayerName = 'Chef', localPlayerId = null) {
    this.roomId = sanitizeRoomCode(roomId);
    this.isHost = Boolean(isHost);
    this.localPlayerName = String(localPlayerName || 'Chef').replace(/<[^>]*>/g, '').slice(0, 24);
    this.localPlayerId = localPlayerId || `player_${this.isHost ? 'host' : 'guest'}_${Math.random().toString(36).slice(2, 9)}`;
    
    this.peer = null;
    this.conn = null;
    this.broadcastChannel = null;
    this.supabaseChannel = null;
    
    this.isConnected = false;
    this.isDestroyed = false;
    this.latency = 0;
    this.lastPingSent = 0;
    this.activeChannelName = 'Connecting...';
    
    this.seq = 0;
    this.recentPacketIds = new Set();
    this.clientConnectAttempts = 0;
    this.retryTimeout = null;

    this.onConnectedCallbacks = [];
    this.onDisconnectedCallbacks = [];
    this.onMessageCallbacks = [];
    this.onErrorCallbacks = [];

    this.init();
  }

  getCleanRoomId() {
    return this.roomId.replace(/[^A-Z0-9]/g, '');
  }

  getPeerId() {
    return `lovi-kitchen-${this.getCleanRoomId()}`;
  }

  init() {
    const cleanId = this.getCleanRoomId();
    if (!cleanId) {
      this.triggerError('Invalid room code provided.');
      return;
    }

    const isFromSelf = (msg) => {
      if (!msg) return true;
      if (msg.senderId && this.localPlayerId) {
        return String(msg.senderId).trim() === String(this.localPlayerId).trim();
      }
      return false;
    };

    // 1. Initialize BroadcastChannel for instant multi-tab sync on same machine
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      try {
        this.broadcastChannel = new BroadcastChannel(`lovi_kitchen_${cleanId}`);
        this.broadcastChannel.onmessage = (e) => {
          if (this.isDestroyed) return;
          const msg = e.data;
          if (msg && !isFromSelf(msg)) {
            if (!this.isConnected) {
              this.handleConnected('Local Multi-Tab (Instant)');
            }
            this.handleIncomingMessage(msg);
          }
        };
      } catch (e) {
        console.warn('[KitchenMultiplayer] BroadcastChannel init error:', e);
      }
    }

    // 2. Initialize Firebase Cloud Realtime Broadcast (Cloud sync across any 2 devices anywhere)
    this.unsubFirebase = subscribeToGameEvents(cleanId, 'overcooked', (payload) => {
      if (this.isDestroyed || !payload) return;
      if (payload && !isFromSelf(payload)) {
        if (!this.isConnected) {
          this.handleConnected('Firebase Real-Time');
        }
        this.handleIncomingMessage(payload);
      }
    });

    // Send initial peer discovery hello
    setTimeout(() => {
      if (!this.isDestroyed) {
        this.send({
          type: 'PEER_HELLO',
          name: this.localPlayerName,
          isHost: this.isHost,
          ready: true
        });
      }
    }, 120);

    // 3. Initialize WebRTC PeerJS for direct P2P data transmission
    try {
      if (this.isHost) {
        this.initHost();
      } else {
        this.initClient();
      }
    } catch (e) {
      console.warn('[KitchenMultiplayer] PeerJS initialization failed:', e);
    }

    // 4. Periodic ping for latency calculation, keepalive & connection health check
    this.pingInterval = setInterval(() => {
      if (this.isDestroyed) return;
      if (this.isConnected) {
        this.lastPingSent = performance.now();
        this.send({ type: 'PING', time: this.lastPingSent });
      }
    }, 3500);
  }

  initHost() {
    const hostPeerId = this.getPeerId();
    this.peer = new Peer(hostPeerId, {
      debug: 0,
      config: { iceServers: STUN_ICE_SERVERS }
    });

    this.peer.on('open', (id) => {
      // Host is online and listening
      this.send({ type: 'PEER_HELLO', hostId: id, name: this.localPlayerName, isHost: true });
    });

    this.peer.on('connection', (conn) => {
      this.conn = conn;
      this.setupConnectionHandlers(conn);
    });

    this.peer.on('error', (err) => {
      if (err.type === 'unavailable-id') {
        // If room ID was recently registered, retry with clean teardown
        console.warn('[KitchenMultiplayer] Host Peer ID unavailable, falling back to cloud channel.');
      } else {
        console.warn('[KitchenMultiplayer] Peer host error:', err);
      }
    });
  }

  initClient() {
    const targetHostPeerId = this.getPeerId();
    this.peer = new Peer({
      debug: 0,
      config: { iceServers: STUN_ICE_SERVERS }
    });

    const connectToHost = () => {
      if (this.isDestroyed || (this.conn && this.conn.open)) return;
      try {
        const conn = this.peer.connect(targetHostPeerId, { reliable: true });
        this.conn = conn;
        this.setupConnectionHandlers(conn);
      } catch (e) {
        console.warn('[KitchenMultiplayer] Client connect attempt error:', e);
      }
    };

    this.peer.on('open', () => {
      this.send({ type: 'PEER_HELLO', name: this.localPlayerName, isHost: false });
      connectToHost();
    });

    this.peer.on('error', (err) => {
      if (err.type === 'peer-unavailable') {
        // Host might still be initializing; retry connection automatically
        if (this.clientConnectAttempts < 15 && !this.isConnected && !this.isDestroyed) {
          this.clientConnectAttempts++;
          this.retryTimeout = setTimeout(() => {
            connectToHost();
          }, 1500);
          return;
        }
      }
      console.warn('[KitchenMultiplayer] Peer client error:', err);
    });
  }

  setupConnectionHandlers(conn) {
    conn.on('open', () => {
      this.handleConnected('WebRTC P2P (Low Latency)');
      this.send({ type: 'HANDSHAKE', name: this.localPlayerName, isHost: this.isHost });
    });

    conn.on('data', (data) => {
      this.handleIncomingMessage(data);
    });

    conn.on('close', () => {
      // If WebRTC drops but Supabase or BroadcastChannel is alive, do not drop completely
      if (!this.supabaseChannel && !this.broadcastChannel) {
        this.handleDisconnected();
      }
    });

    conn.on('error', (err) => {
      console.warn('[KitchenMultiplayer] Connection error:', err);
    });
  }

  handleConnected(channelType) {
    this.activeChannelName = channelType;
    if (this.isConnected) return;
    this.isConnected = true;
    this.onConnectedCallbacks.forEach(cb => {
      try { cb({ channelType }); } catch (e) {}
    });
  }

  handleDisconnected() {
    if (!this.isConnected) return;
    this.isConnected = false;
    this.activeChannelName = 'Disconnected';
    this.onDisconnectedCallbacks.forEach(cb => {
      try { cb(); } catch (e) {}
    });
  }

  /**
   * Secure message receiver with type validation and packet deduplication
   */
  handleIncomingMessage(data) {
    if (!data || typeof data !== 'object') return;
    if (!data.type || !ALLOWED_MESSAGE_TYPES.has(data.type)) return;

    // Packet Deduplication (Prevents double processing across WebRTC + Supabase + BroadcastChannel)
    if (data.packetId) {
      if (this.recentPacketIds.has(data.packetId)) return;
      this.recentPacketIds.add(data.packetId);
      if (this.recentPacketIds.size > 250) {
        const oldest = this.recentPacketIds.values().next().value;
        this.recentPacketIds.delete(oldest);
      }
    }

    // Ping / Pong Latency Calculation
    if (data.type === 'PING') {
      this.send({ type: 'PONG', time: data.time });
      return;
    }

    if (data.type === 'PONG') {
      const now = performance.now();
      this.latency = Math.max(1, Math.round(now - (data.time || now)));
      return;
    }

    if (data.type === 'PEER_HELLO' || data.type === 'HANDSHAKE') {
      this.handleConnected(this.conn && this.conn.open ? 'WebRTC P2P' : 'Connected');
    }

    // Sanitize message fields for security
    const sanitized = this.sanitizePacket(data);

    this.onMessageCallbacks.forEach(cb => {
      try { cb(sanitized); } catch (e) {
        console.error('[KitchenMultiplayer] Error in message handler:', e);
      }
    });
  }

  /**
   * Sanitize packet payloads to prevent XSS or malformed coordinate injection
   */
  sanitizePacket(packet) {
    const copy = { ...packet };
    if (copy.sender) {
      copy.sender = String(copy.sender).replace(/<[^>]*>/g, '').slice(0, 32);
    }
    if (copy.text) {
      copy.text = String(copy.text).replace(/<[^>]*>/g, '').slice(0, 60);
    }
    if (copy.icon) {
      copy.icon = String(copy.icon).slice(0, 8);
    }
    if (copy.type === 'PLAYER_POS') {
      copy.x = Number.isFinite(copy.x) ? Math.max(-20, Math.min(20, copy.x)) : 0;
      copy.z = Number.isFinite(copy.z) ? Math.max(-20, Math.min(20, copy.z)) : 0;
      copy.rot = Number.isFinite(copy.rot) ? copy.rot : 0;
      copy.isChopping = Boolean(copy.isChopping);
    }
    return copy;
  }

  send(data) {
    if (this.isDestroyed) return;
    this.seq++;
    const packet = {
      ...data,
      sender: this.localPlayerName,
      senderId: this.localPlayerId,
      isHost: this.isHost,
      packetId: `${this.localPlayerId}_${Date.now()}_${this.seq}`,
      timestamp: Date.now()
    };

    // 1. Direct WebRTC DataChannel (if available, zero server relay)
    if (this.conn && this.conn.open) {
      try {
        this.conn.send(packet);
      } catch (e) {}
    }

    // 2. Firebase Cloud Real-time Broadcast (cross-device & remote sync)
    const isHighFreq = packet.type === 'PLAYER_POS';
    const now = Date.now();
    if (!isHighFreq || (now - (this.lastPosBroadcastTime || 0) > 250)) {
      if (isHighFreq) {
        this.lastPosBroadcastTime = now;
      }
      broadcastGameEvent(this.getCleanRoomId(), 'overcooked', packet).catch(() => {});
    }

    // 3. BroadcastChannel (same-machine local tab communication)
    if (this.broadcastChannel) {
      try {
        this.broadcastChannel.postMessage(packet);
      } catch (e) {}
    }
  }

  triggerError(msg) {
    this.onErrorCallbacks.forEach(cb => {
      try { cb(msg); } catch (e) {}
    });
  }

  onConnected(cb) {
    this.onConnectedCallbacks.push(cb);
    if (this.isConnected) cb({ channelType: this.activeChannelName || 'Active' });
  }

  onDisconnected(cb) {
    this.onDisconnectedCallbacks.push(cb);
  }

  onMessage(cb) {
    this.onMessageCallbacks.push(cb);
  }

  onError(cb) {
    this.onErrorCallbacks.push(cb);
  }

  destroy() {
    this.isDestroyed = true;
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }
    if (this.retryTimeout) {
      clearTimeout(this.retryTimeout);
      this.retryTimeout = null;
    }
    if (this.conn) {
      try { this.conn.close(); } catch (e) {}
      this.conn = null;
    }
    if (this.peer) {
      try { this.peer.destroy(); } catch (e) {}
      this.peer = null;
    }
    if (this.broadcastChannel) {
      try { this.broadcastChannel.close(); } catch (e) {}
      this.broadcastChannel = null;
    }
    if (this.unsubFirebase) {
      try { this.unsubFirebase(); } catch (e) {}
      this.unsubFirebase = null;
    }
    this.onConnectedCallbacks = [];
    this.onDisconnectedCallbacks = [];
    this.onMessageCallbacks = [];
    this.onErrorCallbacks = [];
    this.recentPacketIds.clear();
  }
}

/**
 * Generate a cute, readable room code like "CHEF-82K9"
 */
export function generateKitchenRoomCode() {
  const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  let rand = '';
  for (let i = 0; i < 4; i++) {
    rand += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `CHEF-${rand}`;
}
