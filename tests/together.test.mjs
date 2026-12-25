// node tests/together.test.mjs
import assert from 'node:assert/strict';
import { answer, expectedAt, readMessage, plainSong } from '../src/utils/listenTogether.js';

const m = { acted: 100, step: 0, playing: true, loading: false, at: 1000, pos: 30 };
const me = { acted: 50, step: 0, role: null, first: false };
assert.equal(answer(m, me, 1500), 'start'); // the other pressed play
assert.equal(answer({ ...m, playing: false }, { ...me, role: 'follow' }, 1500), 'stop'); // and pause
assert.equal(answer({ ...m, playing: false }, { ...me, role: 'lead' }, 1500), 'stop');
assert.equal(answer({ ...m, playing: false }, me, 1500), null); // my own room music goes on
assert.equal(answer(m, { ...me, acted: 200, role: 'lead' }, 1500), null); // I pressed something later
assert.equal(answer(m, { ...me, first: true }, 1500), 'start'); // joining in
assert.equal(answer(m, { ...me, first: true }, 9e6), null); // a message from yesterday
assert.equal(answer(m, { ...me, acted: 100, role: 'follow' }, 1500), 'align');
assert.equal(answer({ ...m, step: 1 }, { ...me, acted: 100, role: 'follow' }, 1500), 'start'); // the next song
assert.equal(answer({ ...m, step: 1 }, { ...me, acted: 100 }, 1500), null); // I stopped listening along
assert.equal(expectedAt(m, 3000), 32);
assert.equal(expectedAt({ ...m, loading: true }, 3000), 30);
assert.equal(expectedAt({ ...m, playing: false }, 3000), 30);

const song = { id: 'a', title: 'A', src: 'javascript:alert(1)', fullAudioUrl: 'https://x.test/a.mp3', youtubeId: 'nope' };
assert.deepEqual([plainSong(song).src, plainSong(song).fullAudioUrl, plainSong(song).youtubeId], ['', 'https://x.test/a.mp3', undefined]);
assert.equal(plainSong({ ...song, onDevice: true }), null);
assert.equal(readMessage('{'), null);
assert.equal(readMessage(JSON.stringify(m)), null); // playing, but no song
assert.equal(readMessage(JSON.stringify({ ...m, song })).song.id, 'a');
console.log('together ok');
