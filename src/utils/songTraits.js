// Tempo, key and loudness of songs, worked out once on this device and remembered.
// A song file is heard as a whole. Of a YouTube song only the shop's 30-second sample can be heard, not YouTube itself.
const KEY = 'lovi_song_traits';
const RATE = 11025; // enough for beats and keys, and a quarter of the memory
const known = new Map(); // song id and what was heard: a promise of its traits
let kept = null;
const readKept = () => { if (!kept) { try { kept = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { kept = {}; } } return kept; };

let worker = null; const waiting = new Map(); let count = 0;
function analyse(samples, part) {
  worker ||= Object.assign(new Worker(new URL('./songAnalysis.worker.js', import.meta.url), { type: 'module' }), {
    onmessage: ({ data }) => { waiting.get(data.id)?.(data.traits); waiting.delete(data.id); },
    onerror: () => { waiting.forEach(done => done(null)); waiting.clear(); worker = null; }
  });
  return new Promise((done) => { const id = ++count; waiting.set(id, done); worker.postMessage({ id, samples, rate: RATE, part }, [samples.buffer]); });
}

async function hear(url, part) {
  const res = await fetch(url, { signal: AbortSignal.timeout(30000) });
  if (!res.ok || Number(res.headers.get('content-length')) > 30e6) return null; // an hour-long mix would fill a phone's memory
  const sound = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(await res.arrayBuffer());
  const samples = new Float32Array(sound.length);
  for (let c = 0; c < sound.numberOfChannels; c++) { const from = sound.getChannelData(c); for (let i = 0; i < from.length; i++) samples[i] += from[i] / sound.numberOfChannels; }
  return analyse(samples, part);
}

/** Can the page itself read this sound? Only then can it be listened to and its bass be turned */
export const isOwn = (url) => { try { return Boolean(url) && (url.startsWith('blob:') || new URL(url, location.href).origin === location.origin); } catch { return false; } };

/** What is known already, without waiting */
export const traitsNow = (song) => (song && readKept()[song.id]) || null;

let line = Promise.resolve(); // one at a time: it is work for a phone
/** Resolves to the traits of a song, or null when it can't be heard */
export function traitsOf(song, file) {
  if (!song) return Promise.resolve(null);
  const whole = isOwn(file); const had = readKept()[song.id];
  if (had && (!whole || !had.part)) return Promise.resolve(had);
  const url = whole ? file : /^https:\/\/[\w-]+\.itunes\.apple\.com\//.test(song.previewUrl || '') ? song.previewUrl : '';
  if (!url || navigator.connection?.saveData) return Promise.resolve(null);
  const key = `${song.id}|${whole}`;
  if (!known.has(key)) known.set(key, line = line.then(() => hear(url, !whole)).then((traits) => {
    if (!traits) return null;
    delete kept[song.id];
    const all = Object.entries({ ...kept, [song.id]: traits }).slice(-300);
    kept = Object.fromEntries(all);
    try { localStorage.setItem(KEY, JSON.stringify(kept)); } catch { /* worked out again next time */ }
    return traits;
  }).catch(() => { known.delete(key); return null; }));
  return known.get(key);
}
