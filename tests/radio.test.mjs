// node tests/radio.test.mjs
import assert from 'node:assert/strict';
const store = {};
globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; } };
const { buildTaste, rankSongs, learn, overlap, pickShuffled, signalAt, playsOf } = await import('../src/utils/songRadio.js');
const song = (subtitle, title, genre = 'Pop') => ({ id: `${subtitle}${title}`, subtitle, title, genre, album: '' });
const cand = (s, closeness = 0.5, rank = 0) => ({ song: s, closeness, rank, because: 'x' });
const opts = { random: () => 0 };
const playlist = [song('Laufey', 'From the Start', 'Jazz'), song('Norah', 'Sunrise', 'Jazz')];

let order = rankSongs([cand(song('A', '1', 'Metal')), cand(song('B', '1', 'Jazz'))], buildTaste(playlist), { ...opts, playlist });
assert.equal(order[0].subtitle, 'B'); // the kind of music you like comes first
order = rankSongs([cand(song('A', '1')), cand(song('A', '2')), cand(song('C', '1'))], buildTaste(playlist), opts);
assert.equal(order.length, 2); // one per artist
assert.equal(rankSongs([cand(song('Laufey', 'From The Start (Live)'))], buildTaste(playlist), { ...opts, playlist }).length, 0); // you already have it
assert.equal(rankSongs([cand(song('Laufey', 'Lover Girl'))], buildTaste(playlist), { ...opts, skipArtists: ['Laufey'] }).length, 0);

learn(song('Z', '1'), 'finish');
assert.equal(rankSongs([cand(song('Z', '1'))], buildTaste([]), opts).length, 0); // just heard
assert.equal(rankSongs([cand(song('Z', '2'))], buildTaste([]), opts).length, 1);
learn(song('Z', '1'), 'reject');
assert.equal(rankSongs([cand(song('Z', '2'))], buildTaste([]), opts).length, 0); // turned down
learn(song('Y', '1'), 'add');
order = rankSongs([cand(song('Q', '9')), cand(song('Y', '2'))], buildTaste([]), opts);
assert.equal(order[0].subtitle, 'Y');

// An artist two of yours lead to beats one that only one leads to; your own artists aren't news
const both = overlap([{ seed: 'A', list: [{ name: 'X', closeness: 0.5 }, { name: 'Y', closeness: 0.6 }] }, { seed: 'B', list: [{ name: 'X', closeness: 0.5 }, { name: 'A', closeness: 1 }] }]);
assert.deepEqual(both.sort((a, b) => b.closeness - a.closeness).map(a => a.name), ['X', 'Y']);

// The mood of the last songs decides between two equal genres
const history = { artists: {}, genres: { Rock: 3, Jazz: 3 }, recent: [], mood: [{ genre: 'Jazz', liked: 1, at: Date.now() }, { genre: 'Rock', liked: -1, at: Date.now() }] };
order = rankSongs([cand(song('R', '1', 'Rock')), cand(song('J', '1', 'Jazz'))], buildTaste([], history), opts);
assert.equal(order[0].subtitle, 'J');
assert.deepEqual(buildTaste([], { ...history, mood: history.mood.map(m => ({ ...m, at: 0 })) }).mood, {}); // yesterday's mood is over

// Shuffle: rarely the same artist twice in a row, and never stuck
const list = [song('A', '1'), song('A', '2'), song('A', '3'), song('B', '1'), song('C', '1')];
let again = 0;
for (let i = 0; i < 1000; i++) if (pickShuffled(list.slice(1), [list[0]], { recent: [] }).subtitle === 'A') again += 1;
assert.ok(again < 80, `the same artist again ${again} times in 1000`);
assert.equal(pickShuffled([list[1]], [list[0]], { recent: [] }), list[1]);
assert.equal(pickShuffled([], []), null);
assert.deepEqual([signalAt(1, 200), signalAt(10, 200), signalAt(60, 200), signalAt(150, 200)], [null, 'skip', null, 'most']);
const before = playsOf(new Date().getFullYear()).length;
learn(song('W', '1'), 'finish'); learn(song('W', '1'), 'finish'); learn(song('W', '1'), 'skip');
const counted = playsOf(new Date().getFullYear());
assert.deepEqual([counted.length - before, counted.find(p => p.subtitle === 'W').n], [1, 2]);
console.log('radio ok');
