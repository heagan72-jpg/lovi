/**
 * Photos (and photo deletes) the server has not confirmed yet. Each one is kept on this device until it has,
 * so closing Lovi while offline cannot lose it. Sent again the next time the same couple's memories are loaded.
 */
const DB = 'lovi_unsent';
const STORE = 'items';
let opening = null;
const open = () => (opening ??= new Promise((resolve, reject) => {
  const req = indexedDB.open(DB, 1);
  req.onupgradeneeded = () => req.result.createObjectStore(STORE);
  req.onsuccess = () => resolve(req.result);
  req.onerror = () => { opening = null; reject(req.error); };
}));
const run = async (mode, action) => {
  const tx = (await open()).transaction(STORE, mode);
  const req = action(tx.objectStore(STORE));
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve(req.result);
    tx.onabort = tx.onerror = () => reject(tx.error);
  });
};

/** One record per item, [store id, item key] -> item, so two tabs never overwrite each other's list */
export const deviceStore = {
  put: (owner, key, item) => run('readwrite', (s) => s.put({ key, item }, [owner, key])),
  remove: (owner, key) => run('readwrite', (s) => s.delete([owner, key])),
  all: (owner) => run('readonly', (s) => s.getAll(IDBKeyRange.bound([owner], [owner, []])))
};

/** write(owner, key, item) resolves only when the server has the item. */
export function createUnsent({ store, write }) {
  const owners = new Map();      // owner -> Map(key -> item), a copy of what the device holds
  const listeners = new Set();
  let current = null;            // the couple that is signed in now
  const of = (owner) => owners.get(owner) || owners.set(owner, new Map()).get(owner);
  const changed = () => listeners.forEach((fn) => fn());

  const forget = async (owner, key) => {
    of(owner).delete(key);
    changed();
    await store.remove(owner, key).catch(() => {});
  };
  const send = async (owner, key, item) => {
    await write(owner, key, item);
    if (of(owner).get(key) === item) await forget(owner, key); // not when it was changed or deleted meanwhile
  };

  return {
    /** Resolves to true once the server has it, false when it is waiting on this device. */
    async add(owner, key, item) {
      current = owner;
      of(owner).set(key, item);
      changed();
      await store.put(owner, key, item).catch((err) => console.warn('[Memories] this device could not keep a copy:', err?.message || err));
      try { await send(owner, key, item); return true; } catch (err) {
        console.warn('[Memories] not saved yet, will try again:', err?.message || err);
        return false;
      }
    },
    /** Reads what an earlier visit left behind. Call the result once the server's list is known, to send it again. */
    async resume(owner) {
      current = owner;
      const waiting = of(owner);
      const left = await store.all(owner).catch(() => []);
      left.forEach(({ key, item }) => { if (!waiting.has(key)) waiting.set(key, item); });
      changed();
      return (isDeleted) => left.forEach(({ key }) => {
        const item = waiting.get(key);
        if (!item) return;
        if (isDeleted(key)) forget(owner, key); // the other person deleted it: do not bring it back
        else send(owner, key, item).catch((err) => console.warn('[Memories] still not saved:', err?.message || err));
      });
    },
    /** The server's list with this device's waiting photos added and waiting deletes taken out. */
    merge(owner, list, keyOf, isDeleted) {
      const waiting = of(owner);
      if (!waiting.size) return list;
      const mine = [...waiting].filter(([key, item]) => !item.deleted && !isDeleted(key)).map(([, item]) => item);
      return [...mine, ...list.filter((item) => !waiting.has(keyOf(item.id)))]
        .sort((x, y) => String(y.createdAt || '').localeCompare(String(x.createdAt || '')));
    },
    count: () => (current ? of(current).size : 0),
    subscribe: (fn) => { listeners.add(fn); return () => listeners.delete(fn); }
  };
}
