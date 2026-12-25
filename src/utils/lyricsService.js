// Timed lyrics from LRCLIB. Every line gets { time, end, text, words: [{ text, time, end }] }.
const cache = new Map();
const API = 'https://lrclib.net/api';

const unquote = (raw) => {
  const s = raw.trim();
  if (s.startsWith("'")) return s.slice(1, s.endsWith("'") ? -1 : undefined).replace(/''/g, "'");
  if (s.startsWith('"')) { try { return JSON.parse(s); } catch { return s.replace(/^"|"$/g, ''); } }
  return s;
};

// LRCLIB's word-timed format is YAML with a fixed layout, so only that layout is read
export function parseWordTimed(file) {
  const lines = [];
  let line = null;
  let word = null;
  for (const row of (file || '').split('\n')) {
    const m = row.match(/^( {0,4})(- )?(text|start_ms|end_ms): ?(.*)$/);
    if (!m) { if (/^\S/.test(row) && !row.startsWith('lines:') && lines.length) break; continue; }
    const [, indent, dash, key, value] = m;
    const inWord = indent.length >= (dash ? 2 : 4);
    if (dash && inWord && line) { word = { text: unquote(value) }; line.words.push(word); }
    else if (dash) { line = { words: [] }; word = null; lines.push(line); }
    else if (key !== 'text') { const target = inWord ? word : line; if (target) target[key === 'start_ms' ? 'time' : 'end'] = Number(value) / 1000; }
  }
  return lines.filter(l => l.time >= 0 && l.words.length && l.words.every(w => w.time >= 0))
    .map(l => ({ time: l.time, end: l.end, text: l.words.map(w => w.text).join('').trim(), words: l.words }))
    .filter(l => l.text);
}

export function parseLrcLyrics(lrc) {
  const lines = [];
  for (const row of (lrc || '').split('\n')) {
    const text = row.replace(/\[[^\]]*\]/g, '').trim();
    for (const m of row.matchAll(/\[(\d{1,3}):(\d{2}(?:\.\d+)?)\]/g)) lines.push({ time: m[1] * 60 + Number(m[2]), text });
  }
  return lines.sort((a, b) => a.time - b.time);
}

// Fill in ends, spread the words where only the line is timed, and mark the long gaps between verses
export function finishLines(raw, duration = 0) {
  const out = [];
  const gap = (from, to) => {
    const third = (to - from) / 3;
    out.push({ gap: true, time: from, end: to, text: '', words: [0, 1, 2].map(i => ({ text: '', time: from + i * third, end: from + (i + 1) * third })) });
  };
  raw.forEach((line, i) => {
    if (!line.text) return;
    const next = raw[i + 1]?.time ?? Math.max(duration, line.time + 6);
    const before = out.at(-1)?.end ?? 0;
    if (line.time - before > (out.length ? 6 : 3)) gap(before, line.time - 0.3);
    let { words } = line; let guess = false;
    let end = Math.min(line.end || Infinity, next);
    if (!words) {
      const parts = line.text.match(/\S+\s*/g) || [line.text];
      const size = parts.map(p => p.trim().length + 2);
      const total = size.reduce((a, b) => a + b, 0);
      guess = true;
      // People sing about 13 letters a second at most, and rarely hold a line right up to the next one
      end = line.time + Math.min((next - line.time) * 0.92, Math.max(1.2, total * 0.13));
      // Nobody timed the single words, and a guess would light up the wrong one: the line comes in as a whole, on time
      const gapTime = Math.min(0.1, (end - line.time) * 0.5 / parts.length);
      words = parts.map((text, k) => ({ text, time: line.time + k * gapTime, end: line.time + (k + 1) * gapTime }));
    } else {
      if (!(end > words.at(-1).time)) end = words.at(-1).time + 0.5;
      words = words.map((w, k) => ({ ...w, end: Math.max(w.time + 0.05, words[k + 1]?.time ?? end) }));
    }
    out.push({ time: line.time, end, text: line.text, words, ...(guess && { guess }) });
  });
  return out;
}

const clean = (s = '') => s.replace(/\([^)]*(official|audio|video|lyrics?|soundtrack|from |remaster|version|feat\.|ft\.)[^)]*\)|\[[^\]]*\]/gi, '').replace(/\s(feat|ft)\. .*$/i, '').replace(/\s+-\s+[^-]*(remaster|version|from ).*$/i, '').trim();

const same = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
/** The song's real name and artist. YouTube titles often hold both: "JVKE - golden hour (Official Video)". */
export function nameOf(song) {
  const title = clean(song.title); const artist = clean(song.subtitle || song.artist).replace(/\s*(- Topic|VEVO)$/i, '');
  const parts = title.split(/\s+[-–—|]\s+/);
  if (parts.length > 1) {
    const mine = parts.findIndex(p => artist && same(p) && (same(artist).includes(same(p)) || same(p).includes(same(artist))));
    if (mine >= 0) return { artist: parts[mine], title: parts[mine ? 0 : 1] };
    if (/^yt_/.test(song.id || '')) return { artist: parts[0], title: parts[1] };
  }
  return { title, artist };
}

const toLyrics = (data, duration) => {
  if (!data) return null;
  if (data.instrumental) return { lines: [], instrumental: true };
  let lines = parseWordTimed(data.lyricsfile);
  if (!lines.length) lines = parseLrcLyrics(data.syncedLyrics);
  if (lines.length) return { lines: finishLines(lines, data.duration || duration) };
  return data.plainLyrics ? { lines: [], plain: data.plainLyrics } : null;
};

async function getJson(url, limit) {
  const res = await fetch(url, limit ? { signal: AbortSignal.timeout(limit) } : undefined);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Lyrics: HTTP ${res.status}`);
  return res.json();
}

/** Resolves to { lines, plain?, instrumental? }, or null when nobody has written them down. Throws when offline. */
export async function fetchLyrics(song, length = 0) {
  if (!song?.title || song.onDevice) return null;
  const { title, artist } = nameOf(song);
  // The recording that is playing can be longer than the one in the shop, and its lyrics are timed differently
  const duration = Math.round(length || song.duration || 0);
  const key = `lovi_words_${artist}_${title}_${duration}`.toLowerCase();
  if (cache.has(key)) return cache.get(key);
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved?.lines) { cache.set(key, saved); return saved; }
  } catch { /* fetch it again */ }

  const q = (o) => new URLSearchParams(o).toString();
  let result = null; let failed = null;
  try {
    result = toLyrics(await getJson(`${API}/get?${q({ artist_name: artist, track_name: title, ...(duration > 40 ? { duration } : {}) })}`), duration);
    if (!result?.lines.length && !result?.instrumental) {
      // No exact match: take the timed recording closest in length
      const found = (await getJson(`${API}/search?${q({ artist_name: artist, track_name: title })}`)) || [];
      const off = (r) => (duration > 40 ? Math.abs((r.duration || 0) - duration) : 0);
      const best = found.filter(r => r.syncedLyrics).sort((a, b) => off(a) - off(b))[0];
      if (best) result = toLyrics((await getJson(`${API}/get/${best.id}`).catch(() => null)) || best, duration);
    }
  } catch (error) { failed = error; }
  if (!result && artist) {
    // Somebody else may have the words, without the times. Not kept: the timed ones may come later
    const words = await getJson(`https://api.lyrics.ovh/v1/${encodeURIComponent(artist)}/${encodeURIComponent(title)}`, 6000).catch(() => null);
    if (words?.lyrics?.trim()) { result = { lines: [], plain: words.lyrics.trim() }; if (!failed) cache.set(key, result); return result; }
  }
  if (failed) throw failed;
  cache.set(key, result);
  if (result) { try { localStorage.setItem(key, JSON.stringify(result)); } catch { /* storage full: memory is enough */ } }
  return result;
}
