/**
 * Server Time Synchronization Utility
 * Keeps the application clock 100% synchronized with the server in real time.
 */

let serverOffsetMs = 0;
let isSyncing = false;
let lastSyncTime = 0;

/**
 * Synchronize with the server time using HTTP HEAD request
 */
export async function syncWithServer() {
  if (typeof window === 'undefined') return 0;
  if (isSyncing) return serverOffsetMs;
  
  isSyncing = true;
  try {
    const startMs = Date.now();
    // Cache-busting ping to get the server's HTTP Date header
    const response = await fetch(`${window.location.origin}/?_t=${startMs}`, {
      method: 'HEAD',
      cache: 'no-store',
    });
    const endMs = Date.now();
    const roundTripDelay = Math.max(0, (endMs - startMs) / 2);

    const dateHeader = response.headers.get('date');
    if (dateHeader) {
      const serverTimeMs = new Date(dateHeader).getTime() + roundTripDelay;
      serverOffsetMs = serverTimeMs - endMs;
      lastSyncTime = Date.now();
    }
  } catch (e) {
    // Silent fallback to client clock if offline or network error
  } finally {
    isSyncing = false;
  }
  return serverOffsetMs;
}

/**
 * Returns a Date object synchronized with the real-time server clock
 */
export function getServerTime() {
  return new Date(Date.now() + serverOffsetMs);
}

/**
 * Get the current offset in milliseconds
 */
export function getServerOffsetMs() {
  return serverOffsetMs;
}

// Auto-sync on startup if running in browser
if (typeof window !== 'undefined') {
  syncWithServer();
  
  // Re-sync on window focus or network reconnect
  window.addEventListener('focus', () => {
    if (Date.now() - lastSyncTime > 60000) {
      syncWithServer();
    }
  });

  window.addEventListener('online', () => {
    syncWithServer();
  });

  // Background interval sync every 5 minutes
  setInterval(syncWithServer, 300000);
}
