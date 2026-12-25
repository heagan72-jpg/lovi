// node tests/lyrics.test.mjs
import assert from 'node:assert/strict';
import { parseWordTimed, parseLrcLyrics, finishLines } from '../src/utils/lyricsService.js';

const file = `version: '1.0'
lines:
- text: It''s a test
  start_ms: 4000
  end_ms: 5500
  words:
  - text: 'It''s '
    start_ms: 4000
  - text: a
    start_ms: 4500
- text: Rain
  start_ms: 14000
  end_ms: 15000
  words:
  - text: Rain
    start_ms: 14000
plain: |-
  - text: not a line
`;
const words = finishLines(parseWordTimed(file));
assert.deepEqual(words.map(l => l.text), ['', "It's a", '', 'Rain']); // the gaps before each verse are marked
assert.deepEqual(words[1].words.map(w => [w.time, w.end]), [[4, 4.5], [4.5, 5.5]]);

const lrc = finishLines(parseLrcLyrics('[ar: x]\n[00:01.50][00:20.00] one two\n[00:04.00] three\n[00:07.00]'), 30);
assert.deepEqual(lrc.filter(l => !l.gap).map(l => [l.time, l.text]), [[1.5, 'one two'], [4, 'three'], [20, 'one two']]);
for (const list of [words, lrc]) for (const l of list) {
  assert(l.end > l.time);
  l.words.forEach((w, i) => { assert(w.end > w.time && w.time >= l.time && w.end <= l.end + 1e-6); assert(!i || w.time >= l.words[i - 1].time); });
}
// Only the line is timed: all of it arrives on time, and nothing is lit up by guesswork seconds later
assert(lrc.filter(l => !l.gap).every(l => l.guess && l.words.at(-1).time - l.time < 0.6));
assert(!words[1].guess);
console.log('lyrics ok');
