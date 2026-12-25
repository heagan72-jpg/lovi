// Songs from YouTube get a clean title and artist, and never show twice. Run: node tests/songsearch.test.mjs
import assert from 'node:assert/strict';
import { songFromVideo, mergeSongs, pickRecording } from '../src/utils/vinylAlbumsHelper.js';
import { videosIn } from '../sender/api/search-youtube.js';

const from = (title, channel) => { const s = songFromVideo({ videoId: 'abcdefghijk', title, channel, duration: 200 }); return [s.title, s.subtitle]; };
assert.deepEqual(from('TULUS - Hati-Hati di Jalan (Official Lyric Video)', 'Tulus'), ['Hati-Hati di Jalan', 'TULUS']);
assert.deepEqual(from('2112 - Reality Club (Official Lyric Video)', 'REALITY CLUB'), ['2112', 'Reality Club']);
assert.deepEqual(from('Alone Again (Naturally)', 'Gilbert O\'Sullivan - Topic'), ['Alone Again (Naturally)', 'Gilbert O\'Sullivan']);
assert.deepEqual(from('Until I Found You - Stephen Sanchez (Acoustic Cover by Will)', 'Will'), ['Until I Found You - Stephen Sanchez (Acoustic Cover by Will)', 'Will']);
assert.deepEqual(from('[Official Video]', 'X'), ['[Official Video]', 'X']);

const store = [{ id: 1, title: 'Hati-Hati di Jalan', subtitle: 'Tulus' }];
const videos = [{ title: 'Hati-hati di jalan', subtitle: 'TULUS' }, { title: '夜に駆ける', subtitle: 'YOASOBI' }, { title: 'アイドル', subtitle: 'YOASOBI' }, { title: 'アイドル', subtitle: 'YOASOBI' }];
assert.deepEqual(mergeSongs(store, videos).map((s) => s.title), ['Hati-Hati di Jalan', '夜に駆ける', 'アイドル']);

const video = (id, length) => ({ videoRenderer: { videoId: id, title: { runs: [{ text: 'A "}{\\' }] }, ownerText: { runs: [{ text: 'B' }] }, ...(length && { lengthText: { simpleText: length } }) } });
const page = `<script>var ytInitialData = ${JSON.stringify({ a: [video('aaaaaaaaaaa', '1:02:03'), video('bbbbbbbbbbb')] })};</script>`;
assert.deepEqual(videosIn(page), [{ videoId: 'aaaaaaaaaaa', title: 'A "}{\\', channel: 'B', duration: 3723 }]);
assert.equal(videosIn(page.replace('var ytInitialData = ', 'window["ytInitialData"]=')).length, 1); // YouTube writes this in more than one way
assert.equal(videosIn('"videoRenderer":{"videoId":').length, 0);
assert.deepEqual(videosIn('<html>'), []);
console.log('song search ok');

// The recording the lyrics are timed to: right length first, and never a live or sped up one unless asked for
const takes = [
  { videoId: 'clip', title: 'Artist - Song (Official Music Video)', channel: 'Artist', duration: 252 },
  { videoId: 'live', title: 'Song (Live at Wembley)', channel: 'Artist', duration: 211 },
  { videoId: 'audio', title: 'Song', channel: 'Artist - Topic', duration: 210 },
  { videoId: 'other', title: 'Another', channel: 'Artist - Topic', duration: 210 },
];
assert.equal(pickRecording(takes, { title: 'Song', duration: 210 }).videoId, 'audio');
assert.equal(pickRecording(takes, { title: 'Song (Live at Wembley)', duration: 211 }).videoId, 'live');
assert.equal(pickRecording([], { title: 'Song' }), null);
