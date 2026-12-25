// Picks what to play when the playlist runs out.
// The ideas are the ones streaming services describe in public, the code and the data are our own:
// Taste = the songs you both saved + what this device finished, skipped, added or turned down,
//   and more closely: what you were in the mood for in the last songs, and at this time of day.
// Candidates = artists that listeners of your artists also play (ListenBrainz), with their songs from the iTunes search.
//   An artist that several of your artists lead to counts for more. One pick in five is something further away.
import { searchOnlineSongs } from './vinylAlbumsHelper.js';

const KEY = 'lovi_music_taste';
const SIGNALS = { saved: 2, finish: 1, most: 0.3, add: 3, skip: -1.5, reject: -6 };
const MOOD = 8; // songs back that still say something about the mood right now
const SIMILAR = 'session_based_days_7500_session_300_contribution_5_threshold_10_limit_100_filter_True_skip_30';
// Shop genre ids, for when no similar artist can be found
const CHARTS = { Pop: 14, Alternative: 20, 'R&B/Soul': 15, Soundtrack: 16, Rock: 21, 'Hip-Hop/Rap': 18, Dance: 17, Electronic: 7, 'Singer/Songwriter': 10, Jazz: 11, Classical: 5, Country: 6, 'K-Pop': 51, 'J-Pop': 27 };

const artistOf = (song) => (song?.subtitle || song?.artist || '').split(/,| & | feat\.? | ft\.? /i)[0].trim();
const keyOf = (song) => `${artistOf(song)}|${(song?.title || '').replace(/[([].*$|\s-\s.*$/, '')}`.toLowerCase().trim();

function load() {
  try {
    const t = JSON.parse(localStorage.getItem(KEY));
    if (t?.artists && t?.genres && Array.isArray(t.recent)) return { mood: [], hours: {}, ...t };
  } catch { /* start fresh */ }
  return { artists: {}, genres: {}, recent: [], mood: [], hours: {} };
}

const partOfDay = (hour = new Date().getHours()) => (hour < 5 ? 'night' : hour < 11 ? 'morning' : hour < 17 ? 'day' : hour < 22 ? 'evening' : 'night');
const clamp = (x) => Math.max(-1, Math.min(1, x));

/** What leaving a song at this point says about it. Under two seconds is only looking for another one. */
export const signalAt = (time, duration) => (time < 2 ? null : time < 30 ? 'skip' : duration > 0 && time > duration * 0.6 ? 'most' : null);

// How often each song was played to the end, per year, for the yearly recap. This year and the last one are kept
const YEARS = 'lovi_music_years';
const readYears = () => { try { return JSON.parse(localStorage.getItem(YEARS)) || {}; } catch { return {}; } };
export const playsOf = (year) => Object.values(readYears()[year] || {});
function countPlay(song) {
  const now = new Date().getFullYear(); const years = readYears();
  const songs = { ...years[now] }; const key = keyOf(song);
  songs[key] = { title: song.title, subtitle: song.subtitle || song.artist || '', src: song.src || '', n: (songs[key]?.n || 0) + 1 };
  const kept = Object.fromEntries(Object.entries(songs).sort((a, b) => b[1].n - a[1].n).slice(0, 400));
  try { localStorage.setItem(YEARS, JSON.stringify({ ...(years[now - 1] && { [now - 1]: years[now - 1] }), [now]: kept })); } catch { /* full storage */ }
}

/** Remember how a song went down: 'finish', 'most', 'skip', 'add' or 'reject' */
export function learn(song, signal) {
  const artist = artistOf(song).toLowerCase();
  if (!artist || song.onDevice) return;
  if (signal === 'finish') countPlay(song);
  const t = load();
  // Older habits fade a little each time, so it follows your taste as it changes
  const hours = t.hours[partOfDay()] ||= {};
  for (const group of [t.artists, t.genres, hours]) for (const k in group) { group[k] *= 0.985; if (Math.abs(group[k]) < 0.05) delete group[k]; }
  t.artists[artist] = (t.artists[artist] || 0) + SIGNALS[signal];
  if (song.genre) t.genres[song.genre] = (t.genres[song.genre] || 0) + SIGNALS[signal] / 6; // one song says little about a whole genre
  if (song.genre) hours[song.genre] = (hours[song.genre] || 0) + SIGNALS[signal] / 3;
  if (song.genre) t.mood = [{ genre: song.genre, liked: clamp(SIGNALS[signal]), at: Date.now() }, ...t.mood].slice(0, MOOD);
  t.recent = [keyOf(song), ...t.recent.filter(k => k !== keyOf(song))].slice(0, 80);
  try { localStorage.setItem(KEY, JSON.stringify(t)); } catch { /* it still works, it just won't remember */ }
}

export function buildTaste(playlist, history = load()) {
  const artists = { ...history.artists };
  const genres = { ...history.genres };
  for (const song of playlist) {
    const artist = artistOf(song).toLowerCase();
    if (!artist || song.onDevice) continue;
    artists[artist] = (artists[artist] || 0) + SIGNALS.saved;
    if (song.genre) genres[song.genre] = (genres[song.genre] || 0) + 1;
  }
  // The mood of this sitting: the newest songs count most, and after two hours it is a new sitting
  const mood = {};
  (history.mood || []).filter(m => Date.now() - m.at < 2 * 3600e3).forEach((m, i) => { mood[m.genre] = (mood[m.genre] || 0) + m.liked * 0.75 ** i; });
  return { artists, genres, recent: history.recent, mood, hour: history.hours?.[partOfDay()] || {} };
}

/** Artists that more than one of your artists lead to are the surest find */
export function overlap(lists) {
  const all = new Map();
  for (const { seed, list } of lists) for (const a of list) {
    const key = a.name.toLowerCase(); const had = all.get(key);
    if (lists.some(l => l.seed.toLowerCase() === key)) continue;
    if (!had) all.set(key, { ...a, because: seed, best: a.closeness });
    else {
      if (a.closeness > had.best) { had.best = a.closeness; had.because = seed; }
      had.closeness = Math.min(1, 1 - (1 - had.closeness) * (1 - a.closeness) + 0.1);
    }
  }
  return [...all.values()];
}

/**
 * Shuffle that feels random: the same artist is kept apart, and songs you heard lately wait their turn.
 * `before` holds the songs just played, the newest last. `fit` (0 to 1) says how well a song follows the one that is playing.
 */
export function pickShuffled(songs, before = [], { recent = load().recent, random = Math.random, fit = () => 0.5 } = {}) {
  const lately = before.slice(-6).reverse().map(s => artistOf(s).toLowerCase());
  const weight = (s) => {
    const gap = lately.indexOf(artistOf(s).toLowerCase()); const heard = recent.indexOf(keyOf(s));
    return (gap < 0 || s.onDevice ? 1 : [0.02, 0.15, 0.35][gap] ?? 0.7) * (heard < 0 ? 1.3 : 0.35 + Math.min(1, heard / 40) * 0.65) * (0.3 + fit(s) * 1.4);
  };
  return pickWeighted(songs, weight, 1, random)[0] || null;
}

/** Best first, one song per artist. `closeness` (0 to 1) is how much the artist's listeners overlap with yours. */
export function rankSongs(candidates, taste, { playlist = [], skipArtists = [], random = Math.random } = {}) {
  const known = new Set([...playlist.map(keyOf), ...taste.recent]);
  const topGenre = Math.max(1, ...Object.values(taste.genres));
  const topHour = Math.max(1, ...Object.values(taste.hour || {}));
  const used = new Set(skipArtists.map(a => a.toLowerCase()));
  const scored = [];
  for (const c of candidates) {
    const artist = artistOf(c.song).toLowerCase();
    const liking = taste.artists[artist] || 0;
    if (known.has(keyOf(c.song)) || liking <= -3 || /karaoke|tribute|instrumental|cover version|lullaby|made famous/i.test(`${c.song.title} ${c.song.subtitle} ${c.song.album}`)) continue;
    const g = c.song.genre;
    const genre = clamp((taste.genres[g] || 0) / topGenre);
    const score = 0.38 * c.closeness + 0.25 * genre + 0.2 * clamp((taste.mood?.[g] || 0) / 1.5) + 0.08 * clamp((taste.hour?.[g] || 0) / topHour)
      + 0.14 * clamp(liking / 4) + 0.13 * (1 - Math.min(1, c.rank / 10)) + 0.12 * random();
    scored.push({ ...c, artist, score });
  }
  return scored.sort((a, b) => b.score - a.score)
    .filter(({ artist }) => !used.has(artist) && used.add(artist))
    .map(({ song, because }) => ({ ...song, because }));
}

function pickWeighted(items, weight, count, random = Math.random) {
  const pool = [...items]; const out = [];
  while (pool.length && out.length < count) {
    let at = random() * pool.reduce((sum, x) => sum + weight(x), 0);
    let i = pool.findIndex(x => (at -= weight(x)) <= 0);
    if (i < 0) i = pool.length - 1;
    out.push(...pool.splice(i, 1));
  }
  return out;
}

// Kept for a month: these lists hardly change, and MusicBrainz asks for no more than one question a second
const NEAR_KEY = 'lovi_music_near';
const readNear = () => { try { return JSON.parse(localStorage.getItem(NEAR_KEY)) || {}; } catch { return {}; } };
let lastAsked = 0;
async function similarArtists(name) {
  const key = name.toLowerCase();
  const kept = readNear()[key];
  if (kept && Date.now() - kept.at < 30 * 864e5) return kept.list;
  const wait = lastAsked + 1100 - Date.now();
  lastAsked = Date.now() + Math.max(0, wait);
  if (wait > 0) await new Promise(r => setTimeout(r, wait));
  const get = async (url) => { const r = await fetch(url, { signal: AbortSignal.timeout(8000) }); if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); };
  const found = await get(`https://musicbrainz.org/ws/2/artist?query=${encodeURIComponent(`artist:"${name.replace(/"/g, '')}"`)}&fmt=json&limit=1`);
  const artist = found.artists?.[0];
  if (!artist || artist.score < 90) return [];
  const rows = await get(`https://labs.api.listenbrainz.org/similar-artists/json?artist_mbids=${artist.id}&algorithm=${SIMILAR}`);
  const best = rows[0]?.score || 1;
  const list = rows.slice(0, 24).map(r => ({ name: r.name, closeness: r.score / best }));
  const near = Object.entries({ ...readNear(), [key]: { at: Date.now(), list } }).sort((a, b) => b[1].at - a[1].at).slice(0, 60);
  try { localStorage.setItem(NEAR_KEY, JSON.stringify(Object.fromEntries(near))); } catch { /* asked again next time */ }
  return list;
}

async function chartSongs(genre) {
  const res = await fetch(`https://itunes.apple.com/us/rss/topsongs/limit=40/genre=${CHARTS[genre] || CHARTS.Pop}/json`);
  const entries = (await res.json()).feed?.entry || [];
  return entries.map((e, rank) => ({
    rank: rank / 4, closeness: 0.3, because: null,
    song: {
      id: `song_${e.id.attributes['im:id']}`, title: e['im:name'].label, subtitle: e['im:artist'].label, album: e['im:collection']?.['im:name']?.label || '',
      src: (e['im:image'].at(-1).label || '').replace(/\/\d+x\d+bb\./, '/600x600bb.'), genre: e.category.attributes.label,
      previewUrl: e.link?.find?.(l => l.attributes['im:assetType'] === 'preview')?.attributes.href || '', duration: 0
    }
  }));
}

/** A few songs you don't have yet, best first. An empty list means nothing could be reached. */
export async function recommendSongs({ playlist, current, skipArtists = [], count = 5 }) {
  const taste = buildTaste(playlist);
  const names = new Map([current, ...playlist].filter(s => s && !s.onDevice && artistOf(s)).map(s => [artistOf(s).toLowerCase(), artistOf(s)]));
  const now = artistOf(current).toLowerCase();
  const liked = [...names.keys()].filter(a => (taste.artists[a] || 0) > -1);
  // Three artists you like, leaning towards what is playing now
  const seeds = pickWeighted(liked, a => Math.max(0.3, taste.artists[a] || 0) * (a === now ? 2 : 1), 3).map(a => names.get(a));

  const near = overlap(await Promise.all(seeds.map(async seed => ({ seed, list: await similarArtists(seed).catch(() => []) }))))
    .filter(a => (taste.artists[a.name.toLowerCase()] || 0) > -3 && !skipArtists.some(s => s.toLowerCase() === a.name.toLowerCase()))
    .sort((a, b) => b.closeness - a.closeness);
  const sure = Math.ceil(near.length * 0.6);
  const artists = near.length
    ? [...pickWeighted(near.slice(0, sure), a => 0.1 + a.closeness ** 1.5, count + 1), ...pickWeighted(near.slice(sure), () => 1, 2).map(a => ({ ...a, isNew: true }))]
    : seeds.map(name => ({ name, closeness: 0.6, because: name }));
  const found = (await Promise.all(artists.map(async ({ name, closeness, because, isNew }) => (await searchOnlineSongs(name, { artistOnly: true }))
    .filter(song => song.subtitle.toLowerCase().includes(name.toLowerCase()))
    .slice(0, 10).map((song, rank) => ({ song, rank, closeness, because, isNew }))))).flat();

  let picks = rankSongs(found.filter(c => !c.isNew), taste, { playlist, skipArtists });
  const [surprise] = rankSongs(found.filter(c => c.isNew), taste, { playlist: [...playlist, ...picks], skipArtists });
  if (surprise) picks.splice(Math.min(count - 2, picks.length), 0, surprise); // after a few sure ones
  if (picks.length < 4) {
    const genre = Object.entries(taste.genres).filter(([g]) => CHARTS[g]).sort((a, b) => b[1] - a[1])[0]?.[0];
    picks = [...picks, ...rankSongs(await chartSongs(genre).catch(() => []), taste, { playlist: [...playlist, ...picks], skipArtists })];
  }
  return picks.slice(0, count);
}
