// node tests/blend.test.mjs
import assert from 'node:assert/strict';
import { blendPlan, blendGain, blendBass, keyFit, tempoRate, songFit, evenOut, keepTime } from '../src/utils/songBlend.js';
import { analyse, findBeat, findKey, findLevels } from '../src/utils/songAnalysis.js';
import { pickShuffled } from '../src/utils/songRadio.js';

const ends = ({ at, seconds }) => at + seconds;
const when = ({ at, seconds }) => ({ at, seconds });
assert.deepEqual(when(blendPlan(200)), { at: 190.5, seconds: 9 }); // no words known
assert.deepEqual(when(blendPlan(200, 260)), { at: 190.5, seconds: 9 }); // words of a longer recording
let plan = blendPlan(200, 190, 12);
assert.ok(plan.at >= 190 && ends(plan) <= 200); // starts once the singing is over
assert.equal(blendPlan(200, 150).seconds, 12);
assert.ok(blendPlan(200, 150).at >= 178); // most of a long ending is still played
assert.equal(blendPlan(200, 199, 1).seconds, 4); // both singing: a short hand-over
assert.equal(blendPlan(200, 170, 7).seconds, 7); // gone before the next one sings
const key = (tone, minor = false) => ({ tone, minor });
assert.equal(blendPlan(200, 170, 30, { key: key(0) }, { key: key(6) }).seconds, 6); // keys that clash meet shortly
assert.ok(ends(blendPlan(200, 170, 30, { end: 192 })) <= 192); // never into the silence at the end
assert.ok(Math.abs(blendPlan(200, 170, 30, null, { start: 3 }).enter - 2.9) < 1e-9);

// Beats: whole bars, first beat on first beat, never over the singing
const a = { key: key(9, true), end: 199, tail: { bpm: 120, beat: 150.25, sure: 0.9 } }; const b = { key: key(0), start: 0, head: { bpm: 117, beat: 0.4, sure: 0.9 } };
plan = blendPlan(200, 180, 20, a, b);
assert.ok(plan.bars >= 2 && Math.abs(plan.rate - 120 / 117) < 1e-9);
const off = (t, first, bar) => Math.abs((t - first) / bar - Math.round((t - first) / bar));
assert.ok(off(plan.at, 150.25, 2) < 1e-6 && off(plan.enter, 0.4, 240 / 117) < 1e-6 && plan.at >= 179.9);
const early = blendPlan(200, 170, 20, { ...a, outro: 190 }, b); assert.ok(early.at < 190 && ends(early) > 190 && early.at >= 169.9 && off(early.at, 150.25, 2) < 1e-6); // while there is still energy
assert.equal(blendPlan(200, 180, 20, { ...a, tail: { ...a.tail, sure: 0.4 } }, b).bars, 0); // not sure of the beat: no tricks
assert.equal(blendPlan(200, 180, 20, a, { ...b, head: { ...b.head, bpm: 100 } }).bars, 0); // too far apart
for (const sung of [null, 90, 150, 180, 188, 195, 199.9]) for (const first of [null, 0, 5, 30]) for (const [x, y] of [[null, null], [a, b], [a, { ...b, key: key(3) }]]) {
  plan = blendPlan(200, sung, first, x, y);
  assert.ok(plan.seconds >= 3.4 && plan.seconds <= 12.1 && ends(plan) <= 199.6 && plan.enter >= 0, `${sung} ${first} ${JSON.stringify(plan)}`);
  if (sung > 80 && sung < 188 && plan.bars) assert.ok(plan.at >= sung - 0.2);
}

assert.equal(keyFit(key(0), key(9, true)), 1); // C and A minor are the same tones
assert.ok(keyFit(key(0), key(7)) > 0.8 && keyFit(key(0), key(6)) === 0);
assert.equal(tempoRate({ bpm: 87 }, { bpm: 174 }), 1); assert.equal(tempoRate({ bpm: 100 }, { bpm: 120 }), null);
assert.ok(songFit(a, b) > 0.9 && songFit(a, { key: key(3), head: { bpm: 95 } }) < 0.5 && songFit(null, b) === 0.5);
assert.ok(Math.abs(evenOut({ loud: -10 }) - 0.501) < 0.01); assert.equal(evenOut({ loud: -20 }), 1); assert.equal(evenOut(null), 1);
assert.ok(evenOut({ loud: -8 }, true) > evenOut({ loud: -8 })); // YouTube has turned it down already
for (let p = 0; p <= 1; p += 0.1) assert.ok(Math.abs(blendGain(p, true) ** 2 + blendGain(p, false) ** 2 - 1) < 1e-9);
assert.equal(blendBass(0, true), -22); assert.equal(Math.abs(blendBass(1, true)), 0); assert.equal(blendBass(1, false), -22); for (let p = 0; p <= 1; p += 0.05) assert.ok(blendBass(p, true) + blendBass(p, false) < -21.9); // one bass at a time
let late = 0.05; for (let i = 0; i < 150; i++) late += 0.04 * (1.02 - keepTime(1.02, late)); assert.ok(Math.abs(late) < 0.004); // it finds the beat and stays on it

// The ear, on a tune made here: 104 beats a minute in A minor, with a second of silence before and two after
const rate = 11025; const length = 50; const tune = new Float32Array(rate * length); const beat = 60 / 104; let r = 1; const noise = () => { r = (r * 16807) % 2147483647; return r / 2147483647 * 2 - 1; };
const chords = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]];
for (let i = rate; i < rate * (length - 2); i++) {
  const t = i / rate - 1; const n = Math.floor(t / beat); const into = t - n * beat;
  let v = 0; for (const m of chords[Math.floor(n / 4) % 4]) v += 0.06 * Math.sin(2 * Math.PI * 440 * 2 ** ((m - 69) / 12) * t);
  v += (n % 4 === 0 ? 0.5 : 0.18) * Math.sin(2 * Math.PI * 60 * into) * Math.exp(-into * 14); if (n % 2) v += 0.16 * noise() * Math.exp(-into * 30);
  tune[i] = v;
}
const found = analyse(tune, rate);
assert.ok(Math.abs(found.head.bpm - 104) < 0.3, JSON.stringify(found)); assert.ok(off(found.head.beat, 1, beat * 4) * beat * 4 < 0.03, JSON.stringify(found.head)); assert.ok(found.head.sure > 0.7 && found.tail.sure > 0.7);
assert.ok(off(found.tail.beat, 1, beat * 4) * beat * 4 < 0.05, JSON.stringify(found.tail));
assert.ok(keyFit(found.key, key(9, true)) > 0.8, JSON.stringify(found.key));
assert.ok(Math.abs(found.start - 1) < 0.35 && Math.abs(found.end - 48) < 0.5, JSON.stringify(found));
assert.ok(Math.abs(findLevels(tune, rate).loud - findLevels(tune.map(x => x / 2), rate).loud - 6.02) < 0.1);
assert.equal(findBeat(tune.slice(0, rate * 5), rate, 0, 5), null); assert.ok(findKey(tune, rate));
const hiss = findBeat(Float32Array.from({ length: rate * 30 }, noise), rate, 0, 30); assert.ok(!hiss || hiss.sure < 0.7, JSON.stringify(hiss)); // no beat, no claim

// Shuffle leans towards songs that follow well, without always taking the same one
const songs = ['a', 'b', 'c', 'd'].map(id => ({ id, title: id, subtitle: id })); const got = {};
for (let i = 0; i < 2000; i++) { const s = pickShuffled(songs, [], { recent: [], random: () => ((r = (r * 16807) % 2147483647) / 2147483647), fit: x => (x.id === 'a' ? 1 : 0.2) }); got[s.id] = (got[s.id] || 0) + 1; }
assert.ok(got.a > got.b * 2 && got.b > 100, JSON.stringify(got));
console.log('blend ok');
