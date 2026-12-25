// node tests/meaning.test.mjs
import assert from 'node:assert/strict';
import { aboutLyrics, pageOf } from '../src/utils/songMeaning.js';
import { nameOf } from '../src/utils/lyricsService.js';
import { readStory, readFeels, FEELS, WORLDS } from '../src/utils/videoStory.js';
import { directVideo } from '../src/utils/musicVideo.js';

// The real name of a song, also when YouTube wrote it
assert.deepEqual(nameOf({ id: 'yt_1', title: 'Ana Bell - Slow Rain (Official Lyric Video)', subtitle: 'AnaBellVEVO' }), { artist: 'Ana Bell', title: 'Slow Rain' });
assert.deepEqual(nameOf({ id: 'yt_2', title: 'Slow Rain - Ana Bell', subtitle: 'Ana Bell - Topic' }), { artist: 'Ana Bell', title: 'Slow Rain' });
assert.deepEqual(nameOf({ id: 'v', title: 'Slow Rain (From "A Film")', subtitle: 'Ana Bell' }), { artist: 'Ana Bell', title: 'Slow Rain' });
assert.deepEqual(nameOf({ id: 'v', title: 'Rain - Part 2', subtitle: 'Ana Bell' }), { artist: 'Ana Bell', title: 'Rain - Part 2' });

// Only the page about this song by this artist will do
const pages = [{ id: 1, title: 'Slow Rain', description: 'Weather', excerpt: '' }, { id: 2, title: 'Slow Rain (Bob Cee song)', description: '2001 single by Bob Cee', excerpt: '' }, { id: 3, title: 'Slow Rain (Ana Bell song)', description: '2020 single', excerpt: '<span>Ana</span> Bell' }];
assert.equal(pageOf(pages, { title: 'Slow Rain', artist: 'Ana Bell' }).id, 3);
assert.equal(pageOf(pages, { title: 'Slow Rain', artist: 'Zed' }), undefined);
const page = '"Slow Rain" is a song by Ana Bell. The lyrics are about a break-up.\n\n== Critical reception ==\nA critic wrote about a party.\n=== Year-end lists ===\nIt was about joy.\n== Lyrics ==\nThe lyrics describe her regret after losing a former lover.\nIt is in C major.';
assert.equal(aboutLyrics(page), 'The lyrics are about a break-up. The lyrics describe her regret after losing a former lover.');
assert.equal(aboutLyrics(undefined), '');

// The meaning decides, not a single word
const lines = (...t) => t.map((text, i) => ({ text, time: i * 5, end: i * 5 + 4, words: [{ text, time: i * 5, end: i * 5 + 4 }] }));
const story = (title, about, ...t) => readStory({ title, about }, lines(...t), () => 0.5);
const deep = story('In the Deep', 'The song is about a break-up and the revenge of a scorned, angry woman after a betrayal.', 'down in the deep', 'you had it all');
assert.equal(deep.feel, 'anger'); assert.equal(deep.world, 'fire');
const danced = story('Her Man', 'A ballad about regret and heartbreak after a break-up.', 'take her dancing', 'every party', 'she loved to dance');
assert(danced.sad); assert(!['dance', 'garden', 'toys', 'wedding', 'sunset'].includes(danced.world), danced.world);
assert.equal(story('Untitled', 'Sebuah lagu tentang pernikahan, ditulis untuk istrinya.').world, 'wedding');
assert.equal(story('Snow', 'It is a love song.', 'snow in december', 'winter is cold', 'snow and ice').world, 'winter'); // a place the song really sings about stays
assert.equal(story('x', '').feel, null);
// The song before this one does not push it out of its own theme
assert.equal(readStory({ title: 'Her Man', about: 'About heartbreak after a break-up, and regret.' }, [], () => 0.5, ['rain']).sad, true);
assert.equal(readStory({ title: 'Snow' }, lines('snow in december', 'so cold'), () => 0.5, ['winter']).world, 'winter');
for (const feel of Object.values(FEELS)) for (const name of [...feel.worlds, ...feel.never]) assert(WORLDS[name], name);
assert.equal(readFeels({}, []).length, Object.keys(FEELS).length);

// Words without times still decide what the video shows
const loose = directVideo({ song: { id: 'p', title: 'p' }, lines: [], plain: 'driving down the highway\n\nin your car tonight', duration: 120 });
assert.equal(loose.story.world, 'road'); assert(loose.shots.some(s => s.film === 'drive'));
console.log('meaning ok');
