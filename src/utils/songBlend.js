// Plans how one song hands over to the next, like a DJ would. Traits come from songAnalysis.js and may be missing.
const SURE = 0.7;     // how steady both beats must be before they are laid on top of each other
const STRETCH = 0.05; // a song played up to 5% faster or slower still sounds like itself
const LEVEL = -16;    // LUFS every song is brought down to

// Keys on the circle of fifths: neighbours share all tones but one
const place = ({ tone, minor }) => ((minor ? tone + 3 : tone) * 7) % 12;
/** How well two keys sound together, 0 to 1 */
export function keyFit(a, b) {
  if (!a || !b) return 0.5;
  const gap = Math.abs(place(a) - place(b)); const steps = Math.min(gap, 12 - gap);
  return Math.max(0, [1, 0.85, 0.45, 0.15][steps] ?? 0) - (a.minor !== b.minor && steps ? 0.1 : 0);
}

/** How much faster the next song has to be played to keep the same beat, or null when that would change it too much */
export function tempoRate(a, b) {
  if (!a?.bpm || !b?.bpm) return null;
  const rate = [1, 2, 0.5].map(k => a.bpm * k / b.bpm).sort((x, y) => Math.abs(x - 1) - Math.abs(y - 1))[0];
  return Math.abs(rate - 1) <= STRETCH ? rate : null;
}

/** How naturally one song follows another, 0 to 1: by key most, then tempo and energy. 0.5 when nothing is known */
export function songFit(a, b) {
  if (!a || !b) return 0.5;
  const from = a.tail || a.head; const rate = tempoRate(from, b.head);
  const off = from && b.head ? Math.min(...[1, 2, 0.5].map(k => Math.abs(Math.log2(from.bpm * k / b.head.bpm)))) : 0.25;
  const tempo = rate ? 1 : Math.max(0, 1 - off * 3);
  return 0.55 * Math.max(0, keyFit(a.key, b.key)) + 0.45 * tempo;
}

/** How far to turn a song down so that all of them sound equally loud. `tamed`: YouTube already turns loud ones down to -14 */
export function evenOut(traits, tamed = false) {
  if (!Number.isFinite(traits?.loud)) return 1;
  return Math.max(0.3, Math.min(1, 10 ** ((LEVEL - (tamed ? Math.min(-14, traits.loud) : traits.loud)) / 20)));
}

/**
 * { at, seconds, enter, rate, bars }: when the next song comes in, for how long both play, where it starts, and how fast.
 * `bars` is set when the two beats run together.
 * Without the words: the end of the song. With them: after the last sung line, longer over a long ending and shorter when
 * both would be singing at once. A very long ending isn't played out.
 */
export function blendPlan(length, sungUntil = null, nextSings = null, a = null, b = null) {
  const end = Math.min(length - 0.5, a?.end > length * 0.6 ? a.end : Infinity); // never into the silence at the end
  const enter = b?.start > 0.4 && b.start < 12 && !(nextSings !== null && nextSings < b.start + 1) ? b.start - 0.1 : 0; // nor from the silence before a song
  const sings = nextSings === null ? null : nextSings - enter;
  const hasWords = sungUntil > length * 0.4 && sungUntil <= length;
  const calm = hasWords ? sungUntil : a?.outro > length * 0.6 ? a.outro : null; // from here on nothing important is left
  const clash = a?.key && b?.key && keyFit(a.key, b.key) < 0.3;
  let seconds = calm === null ? 9 : Math.max(6, Math.min(12, end - calm - 1));
  if (clash) seconds = Math.min(seconds, 6); // melodies that don't go together meet only shortly
  if (sings !== null && sings > 4) seconds = Math.min(seconds, Math.max(6, sings)); // be gone before the next one sings
  if (hasWords && calm > end - seconds && sings !== null && sings < seconds - 1) seconds = 4;
  const at = calm === null ? end - seconds : Math.min(end - seconds, Math.max(calm + 1, end - 21.5));
  const plan = { at, seconds, enter, rate: 1, bars: 0 };

  const rate = tempoRate(a?.tail, b?.head);
  if (!rate || a.tail.sure < SURE || b.head.sure < SURE) return plan;
  // Whole bars, from the first beat of one to the first beat of the other
  const bar = 240 / a.tail.bpm; const bars = Math.floor(Math.min(12, end - (calm === null ? end - 12 : calm)) / bar);
  const next = 240 / b.head.bpm; const first = b.head.beat + Math.ceil((Math.max(enter, 0) - b.head.beat - 0.05) / next) * next;
  const longest = Math.min(bars, clash ? Math.max(1, Math.floor(6 / bar)) : bars, sings !== null && sings > 4 ? Math.max(1, Math.floor((nextSings - first) / rate / bar)) : bars);
  if (longest * bar < 3.5 || (nextSings !== null && first > nextSings - 0.5)) return plan;
  // Halfway through when the song itself starts to fade: later and the energy drops, earlier and something is missed
  const latest = Math.min(end - longest * bar, Math.max(calm === null ? 0 : calm + bar, a.outro > length * 0.6 ? a.outro - longest * bar / 2 : Infinity));
  const on = a.tail.beat + Math.floor((latest - a.tail.beat) / bar) * bar;
  if (calm !== null && on < calm - 0.1) return plan;
  return { at: on, seconds: longest * bar, enter: first, rate, bars: longest };
}

/** How loud both songs are, `p` (0 to 1) of the way: together as loud as one, without a jolt at the start or the end */
export function blendGain(p, rising) {
  const eased = p * p * (3 - 2 * p) * Math.PI / 2;
  return rising ? Math.sin(eased) : Math.cos(eased);
}

/** The bass (in dB) of both songs: two bass lines at once turn to mud, so they change places around the middle */
export function blendBass(p, rising) {
  const x = Math.max(0, Math.min(1, (p - 0.42) / 0.16)); const over = x * x * (3 - 2 * x);
  return -22 * (rising ? 1 - over : over);
}

/** How fast to play the next song right now so that its beat falls on the other one's. `late`: seconds it is behind */
export const keepTime = (rate, late) => rate * (1 + Math.max(-0.03, Math.min(0.03, late * 0.8)));
