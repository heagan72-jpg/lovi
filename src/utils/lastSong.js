// The song this device played last, and how far in, so it goes on after a reload or a later visit.
const KEY = 'lovi_last_song';

export function keepLast({ id, time, duration, playing, song }) {
  try { localStorage.setItem(KEY, JSON.stringify({ id, time, duration, playing, song })); } catch { /* private mode */ }
}

/** { id, time, duration, playing, song }, or null. `song` is only there for a recommended song, which is in no playlist */
export function readLast() {
  try {
    const last = JSON.parse(localStorage.getItem(KEY));
    if (typeof last?.id !== 'string' || !last.id) return null;
    const duration = last.duration > 0 ? last.duration : 0;
    const over = duration && last.time > duration - 5; // all but over: from the top
    return {
      id: last.id, duration, time: last.time > 0 && !over ? last.time : 0, playing: last.playing === true,
      song: last.song?.id === last.id && last.song.title ? last.song : null
    };
  } catch { return null; }
}
