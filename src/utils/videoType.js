// The lettering of a song's video: one typeface for the whole song, chosen for the world the story is set in and for its temper.

// temper: how the letters feel. move: how words arrive (write, drift, rise or bounce). size: evens out small and large faces.
// wide: the width of a letter, in em, so a long word still fits a phone. look: something extra it is drawn with.
const face = (family, temper, move, size, wide, { weight = 400, italic = false, back = 'serif', look = '' } = {}) => ({ family, temper, move, size, wide, weight, italic, back, look });
const sans = { back: 'sans-serif' }; const script = { back: 'cursive' };
export const FACES = {
  sunset: [face('Gloock', 'soft', 'drift', 1, 0.56), face('Yeseva One', 'soft', 'write', 0.98, 0.6), face('Caprasimo', 'loud', 'bounce', 0.98, 0.62)],
  city: [face('Tilt Neon', 'soft', 'drift', 1.08, 0.58, { ...sans, look: 'glow' }), face('Syne', 'soft', 'drift', 0.94, 0.66, { ...sans, weight: 700 }), face('Bebas Neue', 'loud', 'rise', 1.4, 0.42, sans)],
  sea: [face('Cormorant', 'soft', 'drift', 1.2, 0.48, { weight: 600, italic: true }), face('Marcellus', 'soft', 'write', 1, 0.58), face('Righteous', 'loud', 'bounce', 0.98, 0.6, sans)],
  space: [face('Tenor Sans', 'soft', 'drift', 0.98, 0.6, sans), face('Poiret One', 'soft', 'drift', 1.14, 0.56, { ...sans, look: 'glow' }), face('Michroma', 'loud', 'rise', 0.72, 0.82, sans)],
  toys: [face('Fredoka', 'soft', 'bounce', 1.06, 0.56, { ...sans, weight: 600 }), face('Baloo 2', 'soft', 'bounce', 1.08, 0.54, { ...sans, weight: 700 }), face('Chewy', 'loud', 'bounce', 1.12, 0.5, { ...sans, look: 'paper' })],
  home: [face('Caveat', 'soft', 'write', 1.4, 0.42, { ...script, weight: 700 }), face('Kalam', 'soft', 'write', 1.02, 0.54, { ...script, weight: 700 }), face('Young Serif', 'loud', 'rise', 0.96, 0.6)],
  dance: [face('Tilt Neon', 'soft', 'drift', 1.08, 0.58, { ...sans, look: 'glow' }), face('Righteous', 'loud', 'bounce', 1, 0.6, sans), face('Bungee', 'loud', 'rise', 0.82, 0.76, sans)],
  road: [face('Yellowtail', 'soft', 'write', 1.26, 0.48, script), face('Bebas Neue', 'loud', 'rise', 1.4, 0.42, sans), face('Alfa Slab One', 'loud', 'rise', 0.84, 0.7)],
  garden: [face('Parisienne', 'soft', 'write', 1.24, 0.48, script), face('Fraunces', 'soft', 'drift', 0.98, 0.56, { weight: 600, italic: true }), face('Gilda Display', 'loud', 'rise', 1, 0.56)],
  rain: [face('Spectral', 'soft', 'drift', 1.02, 0.52, { weight: 500, italic: true }), face('Special Elite', 'soft', 'write', 0.92, 0.6, { back: 'monospace' }), face('Bebas Neue', 'loud', 'rise', 1.4, 0.42, sans)],
  winter: [face('Josefin Sans', 'soft', 'drift', 1.04, 0.56, { ...sans, weight: 600 }), face('Mountains of Christmas', 'soft', 'bounce', 1.18, 0.5, { weight: 700 }), face('Cinzel Decorative', 'loud', 'rise', 0.86, 0.76, { weight: 700 })],
  cafe: [face('DM Serif Display', 'soft', 'drift', 1.06, 0.52, { italic: true }), face('Playball', 'soft', 'write', 1.18, 0.5, script), face('Limelight', 'loud', 'rise', 0.96, 0.62)],
  sky: [face('Quicksand', 'soft', 'drift', 1, 0.58, { ...sans, weight: 700 }), face('Comfortaa', 'soft', 'write', 0.94, 0.62, { ...sans, weight: 700 }), face('Fredoka', 'loud', 'bounce', 1.06, 0.56, { ...sans, weight: 600 })],
  journey: [face('Special Elite', 'soft', 'write', 0.92, 0.6, { back: 'monospace' }), face('Spectral', 'soft', 'drift', 1.02, 0.52, { weight: 500, italic: true }), face('Staatliches', 'loud', 'rise', 1.26, 0.46, sans)],
  castle: [face('IM Fell English', 'soft', 'write', 1.1, 0.5, { italic: true }), face('Almendra', 'soft', 'drift', 1.08, 0.54, { weight: 700 }), face('Cinzel Decorative', 'loud', 'rise', 0.86, 0.76, { weight: 700 })],
  wedding: [face('Great Vibes', 'soft', 'write', 1.5, 0.42, script), face('Cormorant', 'soft', 'drift', 1.2, 0.48, { weight: 600, italic: true }), face('Playball', 'loud', 'write', 1.18, 0.5, script)],
  fire: [face('Young Serif', 'soft', 'drift', 0.96, 0.6), face('Anton', 'loud', 'rise', 1.16, 0.48, sans), face('Bowlby One', 'loud', 'rise', 0.8, 0.76, sans)],
  woods: [face('IM Fell English', 'soft', 'drift', 1.1, 0.5, { italic: true }), face('Amatic SC', 'soft', 'write', 1.56, 0.38, { ...sans, weight: 700 }), face('Almendra', 'loud', 'rise', 1.08, 0.54, { weight: 700 })],
  stage: [face('Playball', 'soft', 'write', 1.18, 0.5, script), face('Abril Fatface', 'loud', 'rise', 0.98, 0.58), face('Shrikhand', 'loud', 'bounce', 0.96, 0.64)]
};

/** Loud or soft: a sad song is never shouted, whatever its kind. `pace` is in words a second. */
export const temperOf = (genre, sad, pace) => {
  if (sad || /jazz|r&b|soul|blues|vocal|singer|folk|country|acoustic|classical|ambient|new age/i.test(genre || '')) return 'soft';
  return /rock|metal|punk|hip-hop|rap|dance|electronic|house|techno|disco|k-pop/i.test(genre || '') || pace > 2.7 ? 'loud' : 'soft';
};

/** The face for a song: from its world, in its temper, and not one of `used` (latest songs first) when there is another */
export function pickFace(world, temper, random, used = [], take = 0) {
  const rank = (f) => (f.temper === temper ? 2 : 0) - (used.includes(f.family) ? 3 : 0);
  const list = FACES[world].map((f) => [f, rank(f), random()]).sort((x, y) => y[1] - x[1] || y[2] - x[2]);
  const best = list.filter((x) => x[1] === list[0][1]);
  return best[take % best.length][0];
}

export const fontOf = (f, size) => `${f.italic ? 'italic ' : ''}${f.weight} ${size}px "${f.family}", ${f.back}`;

/** Fetches a face the first time a song needs it. Offline, the fallback stays */
export function loadFace(f) {
  const id = `face-${f.family.replace(/\s/g, '-')}`;
  const ready = () => document.fonts?.load(fontOf(f, 40)).catch(() => {});
  if (document.getElementById(id)) { ready(); return; }
  const link = document.createElement('link');
  link.id = id; link.rel = 'stylesheet'; link.onload = ready; link.onerror = () => link.remove();
  link.href = `https://fonts.googleapis.com/css2?family=${f.family.replace(/\s/g, '+')}:ital,wght@${f.italic ? 1 : 0},${f.weight}&display=swap`;
  document.head.append(link);
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
/** How large a line is set: short ones fill the picture, long ones stay under four rows. `widest` is its longest word in em. */
export function fitLine(f, text) {
  const longest = Math.max(1, ...text.split(/\s+/).map((x) => x.length));
  return { fit: f.size * clamp(1.34 - text.length / 62, 0.62, 1.16), widest: longest * f.wide };
}

/** How far word `k` has arrived at time `t`, from 0 to 1. Every word takes the same unhurried time and overlaps the next,
 *  so a line flows in as one movement. Where only the line was timed, its words follow each other just ahead of the voice. */
export const ARRIVE = 0.62;
export function arrival(line, k, t) {
  const from = line.guess ? line.time - 0.4 + k * Math.min(0.09, 0.5 / line.words.length) : line.words[k].time - 0.26;
  const x = clamp((t - from) / ARRIVE, 0, 1);
  return x * x * x * (x * (x * 6 - 15) + 10);
}
