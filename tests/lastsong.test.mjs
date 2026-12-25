// node tests/lastsong.test.mjs
import assert from 'node:assert/strict';
const store = {};
globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; } };
const { keepLast, readLast } = await import('../src/utils/lastSong.js');

assert.equal(readLast(), null);
keepLast({ id: 'a', time: 61.5, duration: 200, playing: true });
assert.deepEqual(readLast(), { id: 'a', time: 61.5, duration: 200, playing: true, song: null });
keepLast({ id: 'a', time: 198, duration: 200, playing: false, song: { id: 'a', title: 'A' } });
assert.equal(readLast().time, 0); assert.equal(readLast().song.title, 'A');
keepLast({ id: 'a', time: 30, duration: 0, playing: false, song: { id: 'b', title: 'B' } });
assert.equal(readLast().time, 30); assert.equal(readLast().song, null);
for (const bad of ['{', 'null', '5', '{"id":7}', '{"time":4}']) { store.lovi_last_song = bad; assert.equal(readLast(), null, bad); }
globalThis.localStorage = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
keepLast({ id: 'a' }); assert.equal(readLast(), null);
console.log('last song ok');
