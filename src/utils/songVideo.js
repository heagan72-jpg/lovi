// What the full-screen music video and the TV in the 3D room share, and the TV's own copy of the video.
import { fetchLyrics } from './lyricsService';
import { fetchMeaning } from './songMeaning';
import { directVideo, drawPlain, voiceAt, shotAt, coverHues } from './musicVideo';
import { createCamera } from './filmCamera';
import { arrival, fitLine, fontOf, loadFace } from './videoType';
import { searchOnlineSongs } from './vinylAlbumsHelper';
import { getSong, getPlaybackTime, getDuration, isPlaying, wantsMotion } from './musicPlayer';

export const stored = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
export const store = (key, value) => { try { localStorage.setItem(key, value); } catch { /* private mode */ } };
export const lineAt = (lines, t) => { let i = -1; while (i + 1 < lines.length && lines[i + 1].time <= t) i++; return i; };
export { wantsMotion };

// What the last six videos looked like, latest first, so the next one does not repeat them
export const LOOKS = 'lovi_video_looks';
export const recentLooks = () => { try { const list = JSON.parse(stored(LOOKS)); return Array.isArray(list) ? list : []; } catch { return []; } };

// Players report their position in small jumps. This follows it smoothly, and only jumps for a real seek
export function steadyClock() {
  let at = 0; let last = 0;
  return (reported, running, ms) => {
    const gap = Math.min(0.25, (ms - last) / 1000); last = ms;
    if (running) at += gap;
    const off = reported - at;
    if (Math.abs(off) > 0.4 || !running) at = reported; else at += off * Math.min(1, gap * 4);
    return at;
  };
}

// Songs saved before we kept the kind of music: look it up once
export async function findGenre(song) {
  if (!song || song.genre || song.onDevice) return song?.genre || '';
  const key = `lovi_genre_${song.id}`;
  const known = stored(key);
  if (known) return known;
  const genre = (await searchOnlineSongs(`${song.subtitle || ''} ${song.title}`))[0]?.genre || '';
  if (genre) store(key, genre);
  return genre;
}

/** What the video needs to know besides the words. After three seconds it goes on without what is still missing. */
export async function aboutSong(song) {
  const soon = (promise, other) => Promise.race([promise.catch(() => other), new Promise(done => setTimeout(done, 3000, other))]);
  const [hues, genre, about] = await Promise.all([soon(coverHues(song?.src)), soon(findGenre(song), ''), soon(fetchMeaning(song), '')]);
  return { hues, genre, about };
}

/** Breaks a line of words into rows that fit. `measure` gives the width of a text. */
export function wrapWords(words, measure, width) {
  const rows = [];
  for (const word of words) {
    const row = rows[rows.length - 1];
    if (row && measure([...row, word].map(w => w.text).join('').trimEnd()) <= width) row.push(word); else rows.push([word]);
  }
  return rows;
}

// --- The TV in the 3D room. One for the whole app: the room is rebuilt often, the video should carry on ---
let tv = null;
function open(song) {
  const length = Math.round(getDuration()); // of the recording that is playing: lyrics differ between recordings
  if (tv?.id === song.id && Math.abs(tv.length - length) <= 1) return;
  const mine = tv = { ...(tv || { clock: steadyClock() }), id: song.id, length, video: null, lines: [], last: '' };
  const make = (found, { hues, genre, about }) => {
    if (tv !== mine) return;
    const lines = mine.lines = found?.lines || [];
    mine.video = directVideo({ song: { ...song, genre, about }, lines, plain: found?.plain, duration: getDuration() || song.duration, hues, take: 0, avoid: recentLooks().filter(v => v.id !== song.id) });
    loadFace(mine.video.face);
  };
  Promise.all([fetchLyrics(song, length).catch(() => null), aboutSong(song)]).then(([found, about]) => make(found, about));
}

function drawWords(ctx, w, h, { lines, video: { face } }, t, index) {
  const line = lines[index];
  if (!line || line.gap || t > (lines[index + 1]?.time ?? Infinity)) return;
  const { fit, widest } = fitLine(face, line.text);
  const size = Math.round(Math.min(h * 0.125 * fit, w * 0.86 / widest));
  ctx.font = fontOf(face, size);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  const rows = wrapWords(line.words, (text) => ctx.measureText(text).width, w * 0.86).slice(0, 3);
  const shade = ctx.createLinearGradient(0, h * 0.5, 0, h); // keeps the words readable on a bright picture
  shade.addColorStop(0, 'rgba(0, 0, 0, 0)'); shade.addColorStop(1, 'rgba(0, 0, 0, 0.55)');
  ctx.fillStyle = shade; ctx.fillRect(0, h * 0.5, w, h * 0.5);
  ctx.shadowColor = 'rgba(0, 0, 0, 0.6)'; ctx.shadowBlur = size * 0.35;
  rows.forEach((row, r) => {
    let x = (w - ctx.measureText(row.map(word => word.text).join('').trimEnd()).width) / 2;
    const y = h * 0.92 - (rows.length - 1 - r) * size * 1.25;
    for (const word of row) {
      const here = arrival(line, line.words.indexOf(word), t);
      ctx.globalAlpha = here; ctx.fillStyle = '#fff';
      ctx.fillText(word.text, x, y + (1 - here) * size * 0.18);
      x += ctx.measureText(word.text).width;
    }
  });
  ctx.shadowBlur = 0; ctx.globalAlpha = 1;
}

/** Draws the video of the current song on a TV screen. Returns the colour of its light, or null when there is no song. */
export function drawSongOnTV(ctx, w, h, now) {
  const song = getSong();
  if (!song) return null;
  open(song);
  const { video, lines, clock } = tv;
  if (!video) { ctx.fillStyle = '#14110f'; ctx.fillRect(0, 0, w, h); return [120, 110, 100]; }
  const playing = isPlaying(); const move = wantsMotion();
  const t = clock(getPlaybackTime(), playing, now) + (Number(stored(`lovi_lyrics_offset_${song.id}`)) || 0);
  const index = lineAt(lines, t); const at = shotAt(video.shots, t);
  if (!tv.screen) { tv.screen = document.createElement('canvas'); tv.camera = createCamera(tv.screen); }
  const { screen, camera } = tv;
  if (screen.width !== w || screen.height !== h) { screen.width = w; screen.height = h; tv.last = ''; }
  // Paused, or asked for no movement: the picture holds still
  const key = `${song.id}|${w}|${at}|${move ? t : index}`;
  if (camera && key !== tv.last && camera.film(video.shots, at, { t, beat: voiceAt(lines[index], t), length: getDuration(), still: !move }, video.look, 0.7)) tv.last = key;
  if (camera) ctx.drawImage(screen, 0, 0, w, h); else drawPlain(ctx, w, h, video.palette);
  drawWords(ctx, w, h, tv, t, index);
  return video.shots[at].palette.light;
}
