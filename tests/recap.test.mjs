// node tests/recap.test.mjs
import assert from 'node:assert/strict';
import { buildRecap, whenOf, recapYear, isRecapSeason, spread } from '../src/utils/yearRecap.js';

const day = (d) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].join('-');
assert.equal(day(whenOf({ date: 'December 23, 2026', createdAt: '2020-01-05' })), '2026-12-23');
assert.equal(day(whenOf({ date: '2026-03-01' })), '2026-3-1'); // the same day in every time zone
assert.equal(whenOf({ date: 'Just now', id: `letter_${new Date(2026, 4, 2).getTime()}_x` }).getMonth(), 4);
assert.equal(whenOf({ createdAt: { seconds: 1780000000 } }).getFullYear(), 2026);
assert.equal(whenOf({ date: 'Just now' }), null);
assert.deepEqual([recapYear(new Date(2027, 0, 9)), recapYear(new Date(2026, 11, 1)), isRecapSeason(new Date(2026, 5, 1))], [2026, 2026, false]);
assert.deepEqual(spread([1, 2, 3, 4, 5, 6, 7], 3), [1, 4, 7]);

const r = buildRecap({
  year: 2026, myId: 'me',
  memories: [{ date: 'Mar 3, 2026', imageUrl: 'b' }, { date: 'Mar 1, 2026', imageUrl: 'a' }, { date: 'Mar 1, 2025', imageUrl: 'old' }, { date: 'Jul 1, 2026', title: 'no photo' }, null],
  letters: [{ id: `letter_${new Date(2026, 2, 5).getTime()}`, senderId: 'me', content: 'one two three' }, { date: 'Apr 1, 2026', senderId: 'you', content: 'four' }],
  notes: [{ createdAt: new Date(2026, 5, 1).getTime(), text: 'five six' }],
  songs: [{ addedAt: new Date(2026, 1, 1).getTime(), subtitle: 'Laufey' }, { addedAt: new Date(2026, 1, 2).getTime(), subtitle: 'Laufey, Beabadoobee' }, { subtitle: 'came with the app' }],
  plays: [{ title: 'A', n: 2 }, { title: 'B', n: 9 }, { title: 'C', n: 1 }]
});
assert.deepEqual(r.photos.map(p => p.src), ['a', 'b']); // in order, only this year
assert.deepEqual(r.letters, { mine: 1, theirs: 1, words: 6, notes: 1 });
assert.equal(r.fullest, 2);
assert.equal(r.total, 8);
assert.equal(r.artist, 'Laufey');
assert.deepEqual(r.top.map(p => p.title), ['B', 'A']);
assert.equal(buildRecap({ year: 2026 }).fullest, null);
console.log('recap ok');
