// Listens to a song the way a DJ does: tempo and where the beats fall, key, loudness, and where the music starts and ends.
// Works on plain numbers (one channel), so it runs in a worker and in the tests.

function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const step = -2 * Math.PI / len; const half = len >> 1;
    for (let k = 0; k < half; k++) {
      const c = Math.cos(step * k); const s = Math.sin(step * k);
      for (let i = k; i < n; i += len) {
        const j = i + half; const x = re[j] * c - im[j] * s; const y = re[j] * s + im[j] * c;
        re[j] = re[i] - x; im[j] = im[i] - y; re[i] += x; im[i] += y;
      }
    }
  }
}

function spectra(samples, size, hop, from, to, each) {
  const shape = Float32Array.from({ length: size }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / size));
  const re = new Float32Array(size); const im = new Float32Array(size); const mag = new Float32Array(size / 2);
  for (let at = from, n = 0; at + size <= to; at += hop, n++) {
    for (let i = 0; i < size; i++) { re[i] = samples[at + i] * shape[i]; im[i] = 0; }
    fft(re, im);
    for (let i = 0; i < size / 2; i++) mag[i] = Math.hypot(re[i], im[i]);
    each(mag, n);
  }
}

/** The steady beat in a part of a song: { bpm, beat, sure }. `beat` is the time of a first beat of a bar; `sure` runs from 0 to 1. */
export function findBeat(samples, rate, fromSec, toSec) {
  const size = 512; const hop = 64; const fps = rate / hop;
  const from = Math.max(0, Math.floor(fromSec * rate)); const to = Math.min(samples.length, Math.floor(toSec * rate));
  const count = Math.floor((to - from - size) / hop) + 1;
  if (count < fps * 12) return null; // too short to be sure of anything
  const raw = new Float32Array(count); const low = new Float32Array(count); let last = new Float32Array(size / 2);
  const deep = Math.max(2, Math.round(160 / (rate / size)));
  spectra(samples, size, hop, from, to, (mag, n) => {
    const now = new Float32Array(size / 2); let rise = 0; let thump = 0;
    for (let i = 1; i < size / 2; i++) {
      now[i] = Math.log1p(mag[i] * 8);
      const up = now[i] - last[i];
      if (up > 0) rise += up;
      if (i <= deep) thump += Math.max(0, Math.expm1(now[i]) - Math.expm1(last[i])); // by real strength: a kick is not a hi-hat
    }
    if (n) { raw[n] = rise; low[n] = thump; }
    last = now;
  });
  // Only what stands out from the second around it counts as a hit
  const hits = (line) => {
    const out = new Float32Array(count); const w = Math.round(fps / 2); let sum = 0; let square = 0;
    for (let i = -w; i < count; i++) { if (i + w < count) sum += line[i + w]; if (i - w - 1 >= 0) sum -= line[i - w - 1]; if (i >= 0) { out[i] = Math.max(0, line[i] - sum / (Math.min(count, i + w + 1) - Math.max(0, i - w))); square += out[i] ** 2; } }
    const scale = Math.sqrt(square / count) || 1;
    for (let i = 0; i < count; i++) out[i] /= scale;
    return out;
  };
  const onset = hits(raw); const bass = hits(low);
  const echo = (lag) => { let s = 0; const k = Math.floor(lag); const f = lag - k; for (let i = 0; i + k + 1 < count; i++) s += onset[i] * (onset[i + k] * (1 - f) + onset[i + k + 1] * f); return s / (count - k - 1); };
  // A tempo is right when one beat, half a bar, a bar and two bars later the same happens again. People tap most songs near 115
  let best = 0; let bpm = 0;
  for (let t = 60; t <= 185; t += 0.5) {
    const lag = 60 / t * fps;
    const s = (0.8 * echo(lag) + echo(lag * 2) + 1.5 * echo(lag * 4) + 0.7 * echo(lag * 8)) * Math.exp(-0.5 * (Math.log2(t / 115) / 0.75) ** 2);
    if (s > best) { best = s; bpm = t; }
  }
  if (!bpm) return null;
  // Now exactly: the ruler with even marks that touches the most hits
  const wide = (line, at) => { const i = Math.round(at); return Math.max(line[i] || 0, 0.8 * (line[i - 1] || 0), 0.8 * (line[i + 1] || 0)); };
  let top = -1; let gap = 0; let shift = 0;
  for (let t = bpm - 1.2; t <= bpm + 1.2; t += 0.04) {
    const step = 60 / t * fps;
    for (let s = 0; s < step; s += 1) { let sum = 0; let n = 0; for (let at = s; at < count; at += step) { sum += wide(onset, at); n++; } if (sum / n > top) { top = sum / n; gap = step; shift = s; } }
  }
  const usual = onset.reduce((a, b) => a + b, 0) / count;
  // Players speed up and slow down a little. The marks of each quarter on their own show how much
  const drift = [0, 1, 2, 3].map((q) => {
    let high = -1; let off = 0;
    for (let d = -Math.round(gap / 3); d <= gap / 3; d++) { let sum = 0; for (let at = shift + gap * Math.ceil((count * q / 4 - shift) / gap); at < count * (q + 1) / 4; at += gap) sum += wide(onset, at + d); if (sum > high) { high = sum; off = Math.abs(d) / fps; } }
    return off;
  }).sort((a, b) => a - b)[2];
  // The first beat of a bar is the one with the most bass
  let bar = 0; let most = -1;
  for (let k = 0; k < 4; k++) { let sum = 0; let n = 0; for (let at = shift + k * gap; at < count; at += gap * 4) { sum += wide(bass, at) + 0.15 * wide(onset, at); n++; } if (sum / n > most) { most = sum / n; bar = k; } }
  const centre = size / 2 / rate; // a hit is seen when it reaches the middle of the window
  return { bpm: +(60 * fps / gap).toFixed(2), beat: +(from / rate + (shift + bar * gap) / fps + centre).toFixed(3), sure: +(Math.max(0, Math.min(1, (top / (usual + 1e-6) - 1.5) / 3)) * Math.max(0, 1 - drift / 0.09)).toFixed(2) };
}

// How often each tone is heard in a major and a minor key (Temperley)
const MAJOR = [5, 2, 3.5, 2, 4.5, 4, 2, 4.5, 2, 3.5, 1.5, 4];
const MINOR = [5, 2, 3.5, 4.5, 2, 4, 2, 4.5, 3.5, 2, 1.5, 4];
const like = (a, b) => { const ma = a.reduce((x, y) => x + y) / 12; const mb = b.reduce((x, y) => x + y) / 12; let up = 0; let da = 0; let db = 0; for (let i = 0; i < 12; i++) { up += (a[i] - ma) * (b[i] - mb); da += (a[i] - ma) ** 2; db += (b[i] - mb) ** 2; } return up / (Math.sqrt(da * db) || 1); };

/** The key: { tone: 0 to 11 (C is 0), minor } */
export function findKey(samples, rate) {
  const size = 4096; const tones = new Array(12).fill(0);
  const first = Math.ceil(65 / (rate / size)); const lastBin = Math.min(size / 2 - 2, Math.floor(900 / (rate / size)));
  spectra(samples, size, size, 0, samples.length, (mag) => {
    let total = 1e-9; const now = new Array(12).fill(0);
    for (let i = first; i <= lastBin; i++) if (mag[i] > mag[i - 1] && mag[i] >= mag[i + 1]) { // only the peaks are notes
      const a = mag[i - 1]; const b = mag[i]; const c = mag[i + 1]; const at = i + 0.5 * (a - c) / (a - 2 * b + c || 1);
      const tone = ((Math.round(12 * Math.log2(at * rate / size / 440)) + 69) % 12 + 12) % 12; const p = Math.sqrt(b);
      now[tone] += p; total += p;
    }
    for (let i = 0; i < 12; i++) tones[i] += now[i] / total;
  });
  let best = -2; let key = { tone: 0, minor: false };
  for (let tone = 0; tone < 12; tone++) for (const minor of [false, true]) {
    const s = like(tones.map((_, i) => tones[(i + tone) % 12]), minor ? MINOR : MAJOR);
    if (s > best) { best = s; key = { tone, minor }; }
  }
  return key;
}

const filter = (x, [b0, b1, b2, a1, a2]) => { const y = new Float32Array(x.length); let x1 = 0; let x2 = 0; let y1 = 0; let y2 = 0; for (let i = 0; i < x.length; i++) { const v = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; } return y; };
// The ear hears bass less and voices more (ITU-R BS.1770)
function asHeard(samples, rate) {
  const A = 10 ** (4 / 40); let w = 2 * Math.PI * 1500 / rate; let c = Math.cos(w); let a = Math.sin(w) / Math.SQRT2; const q = 2 * Math.sqrt(A) * a;
  let d = (A + 1) - (A - 1) * c + q;
  const shelf = [A * ((A + 1) + (A - 1) * c + q) / d, -2 * A * ((A - 1) + (A + 1) * c) / d, A * ((A + 1) + (A - 1) * c - q) / d, 2 * ((A - 1) - (A + 1) * c) / d, ((A + 1) - (A - 1) * c - q) / d];
  w = 2 * Math.PI * 38 / rate; c = Math.cos(w); a = Math.sin(w); d = 1 + a;
  return filter(filter(samples, shelf), [(1 + c) / 2 / d, -(1 + c) / d, (1 + c) / 2 / d, -2 * c / d, (1 - a) / d]);
}

const mean = (list) => list.reduce((a, b) => a + b, 0) / (list.length || 1);
const dB = (power) => 10 * Math.log10(power + 1e-10);

/** Loudness in LUFS, and when the music really starts, dies away and ends */
export function findLevels(samples, rate) {
  const heard = asHeard(samples, rate); const step = Math.round(rate * 0.1); const power = [];
  for (let at = 0; at + step <= heard.length; at += step) { let s = 0; for (let i = at; i < at + step; i++) s += heard[i] * heard[i]; power.push(s / step); }
  const blocks = power.map((_, i) => mean(power.slice(i, i + 4))).slice(0, Math.max(1, power.length - 3));
  // Two channels together are about 3 dB louder than their average
  const lufs = (list) => dB(mean(list)) - 0.691 + 3;
  const audible = blocks.filter(p => dB(p) + 2.3 > -70); const gate = lufs(audible) - 10;
  const loud = lufs(audible.filter(p => dB(p) + 2.3 > gate));
  const isMusic = (p) => dB(p) + 2.3 > loud - 32;
  const start = Math.max(0, power.findIndex(isMusic)); const end = power.findLastIndex(isMusic) + 1;
  // The ending: after the last moment that is as full as the song usually is
  const smooth = power.map((_, i) => mean(power.slice(Math.max(0, i - 10), i + 10))); const full = smooth.findLastIndex(p => dB(p) + 2.3 > loud - 4);
  return { loud: +loud.toFixed(1), start: +(start * 0.1).toFixed(1), end: +(Math.min(power.length, end) * 0.1).toFixed(1), outro: +(Math.max(0, full) * 0.1).toFixed(1) };
}

/** Everything about a whole song, or (`part`) what a short sample can tell */
export function analyse(samples, rate, part = false) {
  const length = samples.length / rate; const { loud, start, end, outro } = findLevels(samples, rate); const key = findKey(samples, rate);
  if (part) return { part, loud, key, head: findBeat(samples, rate, 0, length) };
  return { loud, key, start, end, outro, head: findBeat(samples, rate, start, start + 45), tail: findBeat(samples, rate, Math.max(0, end - 50), end) };
}
