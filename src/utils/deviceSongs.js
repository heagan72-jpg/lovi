// Audio files people add from their own device. Kept in this browser (IndexedDB), never uploaded.
function openAudioDB() {
  return new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    try {
      const request = indexedDB.open('lovi_room_audio_db', 1);
      request.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains('songs')) {
          db.createObjectStore('songs', { keyPath: 'id' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch (e) {
      resolve(null);
    }
  });
}

export async function saveSongToDB(songRecord) {
  const db = await openAudioDB();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction('songs', 'readwrite');
      const store = tx.objectStore('songs');
      store.put(songRecord);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch (e) {
      resolve(false);
    }
  });
}

export async function deleteSongFromDB(id) {
  const db = await openAudioDB();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction('songs', 'readwrite');
      const store = tx.objectStore('songs');
      store.delete(id);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch (e) {
      resolve(false);
    }
  });
}

export async function getAllSongsFromDB() {
  const db = await openAudioDB();
  if (!db) return [];
  return new Promise((resolve) => {
    try {
      const tx = db.transaction('songs', 'readonly');
      const store = tx.objectStore('songs');
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => resolve([]);
    } catch (e) {
      resolve([]);
    }
  });
}
