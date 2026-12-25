// Directs a music video for any song. videoStory reads what it is about and picks a scene for every line; the light moves on
// through the day as the song goes on, and the chorus comes back to the same place. filmCamera films it.
// Everything is worked out from the playback time, so it stays in step after a seek or a pause.
import { WORLDS, readStory, storyteller, toneOf, hourOf } from './videoStory.js';
import { pickFace, temperOf } from './videoType.js';

export const rgba = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
export const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
export const hash = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

// ---------- Colours ----------
const hsl = (h, s, l) => {
  const f = (n) => { const k = (n + h / 30) % 12; return 255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))); };
  return [f(0), f(8), f(4)];
};
const rgbToHsl = (r, g, b) => {
  const max = Math.max(r, g, b) / 255; const min = Math.min(r, g, b) / 255; const d = max - min; const l = (max + min) / 2;
  if (!d) return [0, 0, l];
  const h = max === r / 255 ? ((g - b) / 255 / d) % 6 : max === g / 255 ? (b - r) / 255 / d + 2 : (r - g) / 255 / d + 4;
  return [(h * 60 + 360) % 360, d / (1 - Math.abs(2 * l - 1)), l];
};
const parse = (hex) => [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16));
/** A colour set such as '2a1426 7a2e4a f08a4b ffc857 f25f5c fff1d0' as named colours. `dim` darkens the skies, for sad songs. */
export function readColours(text, dim = 0) {
  const [deep, mid, low, a, b, light] = text.split(' ').map(parse);
  return { deep, mid: mix(mid, deep, dim), glowDeep: mix(low, deep, dim * 0.8), soft: mix(low, mid, 0.35), a, b, light };
}
const hueOf = (hex) => rgbToHsl(...parse(hex))[0];
const apart = (x, y) => Math.abs(((x - y + 540) % 360) - 180);

/** The two strongest hues of a cover picture (rgba bytes). Null for a black and white cover. */
export function huesOf(data) {
  const bins = new Array(24).fill(0); let sat = 0; let n = 0;
  for (let i = 0; i < data.length; i += 4) {
    const [h, s, l] = rgbToHsl(data[i], data[i + 1], data[i + 2]);
    if (s < 0.14 || l < 0.08 || l > 0.94) continue;
    bins[Math.floor(h / 15) % 24] += s; sat += s; n++;
  }
  if (n < data.length / 4 * 0.06) return null;
  const top = bins.indexOf(Math.max(...bins));
  const apart = (i) => Math.min(Math.abs(i - top), 24 - Math.abs(i - top));
  const second = bins.reduce((best, v, i) => (apart(i) >= 3 && v > (bins[best] ?? 0) ? i : best), -1);
  return { h1: top * 15 + 7, h2: second < 0 ? null : second * 15 + 7, s: Math.max(0.3, Math.min(0.75, sat / n)) };
}
export function coverHues(src) {
  return new Promise((done) => {
    if (!src || src.startsWith('blob:')) return done(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onerror = () => done(null);
    img.onload = () => {
      try {
        const c = document.createElement('canvas'); c.width = c.height = 32;
        const x = c.getContext('2d'); x.drawImage(img, 0, 0, 32, 32);
        done(huesOf(x.getImageData(0, 0, 32, 32).data));
      } catch { done(null); }
    };
    // A separate address, so a copy cached without permission to read it is not reused
    img.src = src.replace(/\/\d+x\d+bb\./, '/100x100bb.');
  });
}

export const seedOf = (text) => { let h = 2166136261; for (const c of String(text)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const randomFrom = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let x = Math.imul(seed ^ (seed >>> 15), 1 | seed); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
const shuffle = (list, random) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(random() * (i + 1)); [a[i], a[k]] = [a[k], a[i]]; } return a; };

// Kinds of film. A whole video is shot on one of them
export const STOCKS = {
  portrait: { contrast: 0.18, sat: 1.0, warm: 0.02, grain: 0.045 },
  slide: { contrast: 0.42, sat: 1.18, warm: 0.005, grain: 0.03 },
  tungsten: { contrast: 0.3, sat: 0.94, warm: -0.025, grain: 0.05 },
  faded: { contrast: 0.06, sat: 0.84, warm: 0.035, grain: 0.065 },
  night: { contrast: 0.36, sat: 1.06, warm: -0.01, grain: 0.06 }
};

/** Plans the whole video. `take` counts new edits of the same song; `avoid` lists { medium, world, colours, text, pictures } of the videos seen just before, latest first. */
/** `plain` holds the words when nobody knows when they are sung: they still say what the song is about. */
export function directVideo({ song, lines, plain = '', duration, hues, take = 0, avoid = [] }) {
  const id = `${song?.id}|${song?.title}`;
  const own = randomFrom(seedOf(id));            // the same for this song every time
  const cut = randomFrom(seedOf(`${id}|${take}`)); // new for every edit
  const loose = lines.length ? [] : plain.split('\n').filter(x => x.trim()).map(text => ({ text, words: [] }));
  const story = readStory(song, lines.length ? lines : loose, own, avoid.map(v => v.world));
  const world = WORLDS[story.world];

  // Of the colour sets made for this world, the one closest to the cover
  const sets = shuffle(world.colours, own); const last = avoid[0]?.colours;
  if (hues) sets.sort((x, y) => apart(hueOf(x.split(' ')[1]), hues.h1) - apart(hueOf(y.split(' ')[1]), hues.h1));
  const colours = sets.find(x => x !== last); const palette = readColours(colours, story.sad ? 0.28 : 0);

  const stocks = shuffle(Object.keys(STOCKS), own); const used = avoid.slice(0, 2).map(v => v.medium);
  const turned = stocks.map((_, i) => stocks[(take + i) % stocks.length]); const stock = turned.find(m => !used.includes(m)) || turned[0];

  const sung = lines.filter(l => !l.gap);
  const pace = sung.length ? sung.reduce((n, l) => n + l.words.length, 0) / sung.reduce((n, l) => n + l.end - l.time, 0.1) : 1.5;
  // Slow songs melt from one place into the next; sad ones may go through black
  const look = { ...STOCKS[stock], stock, cut: story.sad && own() < 0.6 ? 'dip' : 'dissolve', fade: pace > 2.6 ? 0.5 : pace > 1.8 ? 0.8 : 1.3 };
  if (story.sad) look.sat *= 0.88;

  // The light moves on through the song. Some videos start at night and end at sunrise
  const [from, to] = !story.sad && world.hours[1] === 1 && own() < 0.3 ? [1, 0.3] : world.hours;

  const said = (line) => line.text.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, '').trim();
  const times = new Map(); for (const line of sung) times.set(said(line), (times.get(said(line)) || 0) + 1);
  const most = [...times].reduce((a, b) => (b[1] > a[1] ? b : a), ['', 0]); const hook = most[1] > 1 ? most[0] : null; // the line the song keeps coming back to
  let home = null; const heard = new Set();

  const tell = storyteller(story, cut, new Set(avoid.slice(0, 2).flatMap(v => (v.pictures || []).slice(0, 5))));
  const shots = []; const end = duration || lines.at(-1)?.end || 240;
  const add = (at, line) => {
    const text = line && !line.gap ? line.text : ''; const key = text && said(line); const back = key && heard.has(key); if (key) heard.add(key);
    const film = tell(text, key === hook ? home : null); if (key === hook) home ||= film;
    const tone = text && toneOf(text);
    shots.push({
      from: at, film, hour: Math.max(0, Math.min(1, (text && hourOf(text)) ?? from + (to - from) * Math.min(1, at / end) + (cut() - 0.5) * 0.08)),
      palette: tone ? readColours(tone) : palette, lift: Boolean(back), side: cut() < 0.5 ? -1 : 1, dice: [cut(), cut(), cut(), cut()], at: Math.floor(cut() * 400), seed: shots.length * 17
    });
  };
  // One typeface for the whole song, from its own story
  const face = pickFace(story.world, temperOf(song?.genre, story.sad, pace), randomFrom(seedOf(`${id}|face`)), avoid.slice(0, 3).flatMap(v => v.text || []), take);
  const centred = face.look !== 'paper' && own() < 0.6;
  // Quick singing gets quick cuts
  const length = () => (8 / Math.max(0.85, Math.min(1.7, pace / 1.9))) * (0.75 + cut() * 0.5);
  let until = 0; let chorus = -99;
  for (const line of lines) {
    // The chorus always gets a cut of its own
    const opens = hook && !line.gap && said(line) === hook && line.time - chorus > 25;
    if (line.time < until && shots.length && !(opens && line.time - shots.at(-1).from > 3)) continue;
    if (opens) chorus = line.time;
    add(shots.length ? line.time - 0.25 : 0, line);
    until = line.time + length();
  }
  // After the last word, or for a song without words, the story goes on by itself
  for (let at = shots.length ? until + 4 : 0; at < end - 5; at += 8 + cut() * 5) add(at, loose[Math.floor(loose.length * at / end)]);
  return { palette, colours, pictures: [...new Set(shots.map(x => x.film))], look, shots, story, face, centred };
}

export const shotAt = (shots, t) => { let i = 0; while (i + 1 < shots.length && shots[i + 1].from <= t) i++; return i; };

/** 0 to 1 while a word is sung, so the light can breathe with the voice */
export function voiceAt(line, t) {
  if (!line || line.gap) return 0;
  return line.words.reduce((most, x) => (t < x.time ? most : Math.max(most, Math.min(1, (t - x.time) / 0.16, 1 - (t - x.end) / 0.6))), 0);
}

/** For a device that cannot film: just the song's own evening sky */
export function drawPlain(ctx, w, h, { deep, mid, soft }) {
  const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, rgba(deep)); g.addColorStop(0.6, rgba(mid)); g.addColorStop(1, rgba(soft));
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
}
