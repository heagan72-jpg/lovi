// The rules for playing the same song on both phones. Whoever pressed a button last leads, the other follows.
// A message: { acted, step, playing, loading, at, pos, song, video, next, blend, tab }
//   acted: when somebody last pressed something (shared clock). step: songs that ran on by themselves since then.
export const ALIVE = 25000; // the leader repeats itself every 8 seconds, after this long it has gone

/** Where the song should be now */
export const expectedAt = (m, now) => (m.playing && !m.loading ? m.pos + Math.max(0, now - m.at) / 1000 : m.pos);

/**
 * What to do with a message from the other phone: 'start', 'stop', 'align' or null.
 * me: { acted, step, role: 'lead' | 'follow' | null, first: nothing heard yet since the app opened }
 */
export function answer(m, me, now) {
  if (m.acted < me.acted) return null; // I pressed something after that
  const alive = now - m.at < ALIVE;
  if (me.first) return m.playing && alive ? 'start' : null; // opened the app while the other is listening
  if (m.acted > me.acted) return m.playing ? (alive ? 'start' : null) : me.role ? 'stop' : null;
  if (me.role !== 'follow') return null; // I went my own way, like into my room
  if (m.step > me.step) return m.playing ? 'start' : 'stop';
  return m.playing && m.step === me.step ? 'align' : null;
}

const text = (v, max = 300) => (typeof v === 'string' ? v.slice(0, max) : '');
const link = (v) => (/^https:\/\//.test(v || '') ? text(v, 1000) : '');
/** Only what the player needs, and nothing that isn't what it says */
export function plainSong(s) {
  if (!s || s.onDevice || !text(s.id) || !text(s.title)) return null;
  const youtubeId = /^[\w-]{11}$/.test(s.youtubeId || '') ? s.youtubeId : '';
  return {
    id: text(s.id), title: text(s.title), subtitle: text(s.subtitle || s.artist), album: text(s.album), genre: text(s.genre), duration: Number(s.duration) || 0,
    src: link(s.src), previewUrl: link(s.previewUrl), audioUrl: link(s.audioUrl), fullAudioUrl: link(s.fullAudioUrl), ...(youtubeId && { youtubeId })
  };
}

export function readMessage(json) {
  try {
    const m = JSON.parse(json);
    if (![m.acted, m.step, m.at, m.pos].every(Number.isFinite)) return null;
    const song = plainSong(m.song);
    if (m.playing && !song) return null;
    return { ...m, playing: m.playing === true, song, next: plainSong(m.next), blend: Math.max(0, Math.min(12, Number(m.blend) || 0)), video: /^[\w-]{11}$/.test(m.video || '') ? m.video : '' };
  } catch { return null; }
}
