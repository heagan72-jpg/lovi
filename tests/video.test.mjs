// node tests/video.test.mjs
import assert from 'node:assert/strict';
import { directVideo, shotAt, voiceAt, huesOf, STOCKS } from '../src/utils/musicVideo.js';
import { FILMS, FILM_NAMES } from '../src/utils/filmScenes.js';
import { WORLDS, readLine, toneOf, hourOf, keyWord } from '../src/utils/videoStory.js';
import { finishLines } from '../src/utils/lyricsService.js';
import { FACES, arrival, fitLine, pickFace, temperOf } from '../src/utils/videoType.js';

const lines = finishLines(Array.from({ length: 40 }, (_, i) => ({ time: 5 + i * 4.5, text: i % 9 === 4 ? 'the rain on your window' : `some words that are sung ${i}` })), 200);
const make = (id, genre, take = 0) => directVideo({ song: { id, title: id, genre }, lines, duration: 200, take });
const plan = (v) => v.shots.map(s => [s.film, s.from, s.hour, s.dice].join()).join('|');
const words = (...texts) => finishLines(Array.from({ length: 24 }, (_, i) => ({ time: 5 + i * 5, text: texts[i % texts.length] })), 130);
const about = (title, texts, genre = 'Pop', avoid = []) => directVideo({ song: { id: title, title, genre }, lines: words(...texts), duration: 130, avoid });
const memory = (v) => ({ medium: v.look.stock, world: v.story.world, colours: v.colours, text: [v.face.family], pictures: v.pictures });
const a = make('a', 'Jazz');
assert.equal(a.shots[0].from, 0);
assert(a.shots.length > 12);
a.shots.forEach((s, i) => { if (i) assert(s.from > a.shots[i - 1].from); assert(FILMS[s.film], s.film); assert(s.hour >= 0 && s.hour <= 1); });
assert.equal(plan(a), plan(make('a', 'Jazz')));          // steady while you watch
assert.notEqual(plan(a), plan(make('a', 'Jazz', 1)));    // new cuts next time

// The video is about what the song is about
assert.equal(about('Ocean Eyes', ['the waves keep rolling to the shore', 'some words']).story.world, 'sea');
assert.equal(about('x', ['driving down the highway tonight', 'in your car']).story.world, 'road');
assert.equal(about('x', ['snow is falling this december', 'so cold']).story.world, 'winter');
assert.equal(about('x', ['aku rindu kamu jauh di sana', 'sendiri lagi']).story.world, 'journey');
assert(about('x', ['driving down the highway tonight', 'in your car']).shots.some(s => s.film === 'drive'));
// Every line gets a scene of what it says, in the light and colours it names
assert.deepEqual(['kiss me slowly', 'we were dancing', 'marry me', 'the rain is falling', 'you said goodbye', 'lost in the darkness', 'nothing here'].map(x => readLine(x)[0]), ['rings', 'mirror', 'rings', 'rain', 'train', 'candle', undefined]);
assert.equal(hourOf('under the moonlight'), 1); assert(hourOf('early in the morning') < 0.4); assert.equal(hourOf('some words'), null);
assert(toneOf('the night is dark')); assert.equal(toneOf('some words'), null);
const night = about('x', ['some words here', 'the night is dark']); assert(new Set(night.shots.map(s => s.palette.mid.join())).size >= 2);
// The light moves on through the song
const day = about('Ocean Eyes', ['the waves keep rolling to the shore', 'some words']).shots; assert(Math.abs(day.at(-1).hour - day[0].hour) > 0.15, day.map(s => s.hour.toFixed(2)).join());
// No scene comes back before at least five others were shown, and the chorus comes home
for (const texts of [['we were dancing', 'nothing to draw'], ['kiss me', 'hold me', 'love you'], ['x y z']]) { const names = about('q', texts).shots.map(s => s.film); names.forEach((n, i) => assert(!names.slice(Math.max(0, i - 5), i).includes(n), names.join(' '))); }
const song = finishLines(Array.from({ length: 48 }, (_, i) => ({ time: 5 + i * 7, text: i % 12 === 6 ? 'this is what we came to say' : `verse ${i} goes on` })), 345);
const sung = directVideo({ song: { id: 'c', title: 'c' }, lines: song, duration: 345 }).shots; const chorus = [6, 18, 30, 42].map(i => sung[shotAt(sung, song.filter(l => !l.gap)[i].time)]).filter(s => song.some(l => /came to say/.test(l.text) && Math.abs(l.time - 0.25 - s.from) < 0.01));
assert(chorus.length > 1 && new Set(chorus.map(s => s.film)).size === 1, chorus.map(s => s.film).join()); assert(chorus.at(-1).lift);
// Two places that fit equally well take turns, and the film and lettering are never those of the video before it
const first = about('x', ['on the road', 'by the sea']); const second = about('y', ['on the road', 'by the sea'], 'Pop', [memory(first)]);
assert.notEqual(second.story.world, first.story.world); assert.notEqual(second.look.stock, first.look.stock); assert.notEqual(second.face.family, first.face.family);
// Every world has its own lettering, and a sad rock song is not shouted
assert.deepEqual(Object.keys(FACES).sort(), Object.keys(WORLDS).sort());
for (const world of Object.keys(WORLDS)) for (const temper of ['soft', 'loud']) assert.equal(pickFace(world, temper, () => 0.5).temper, temper, world);
assert.equal(temperOf('Rock', true, 3), 'soft'); assert.equal(temperOf('Rock', false, 2), 'loud');
assert(FACES.winter.includes(about('x', ['snow is falling this december', 'so cold']).face));
// The word the scene comes from stands out
assert.equal(keyWord([{ text: 'we ' }, { text: 'were ' }, { text: 'dancing' }]), 2); assert.equal(keyWord([{ text: 'la ' }, { text: 'la' }]), -1);
// Words flow in one after the other, never back, and are there right after they are sung
for (const line of lines.filter(l => !l.gap)) line.words.forEach((word, k) => {
  let was = 0; for (let t = line.time - 1; t < line.end + 1; t += 1 / 60) { const now = arrival(line, k, t); assert(now >= was && now - was < 0.06); if (k) assert(now <= arrival(line, k - 1, t)); was = now; }
  assert.equal(arrival(line, k, word.time - 0.5), 0); assert(arrival(line, k, line.time + 0.75) === 1);
});
assert(fitLine(FACES.space[2], 'unforgettable').widest > 10); assert(fitLine(FACES.city[2], 'hey').fit > fitLine(FACES.city[2], 'a much longer line that needs several rows to fit').fit);
// The same words in the next song open on other scenes
const love = (id, avoid) => about(id, ['I love you', 'hold my hand', 'look at me', 'all the time'], 'Pop', avoid); const one = love('m', []);
const two = love('n', [memory(one)]);
assert(two.pictures.slice(0, 4).filter(x => one.pictures.slice(0, 4).includes(x)).length <= 1, two.pictures + ' / ' + one.pictures);
assert.equal(new Set(Array.from({ length: 50 }, (_, i) => plan(make('song' + i, 'Pop')))).size, 50);
assert.equal(new Set(Object.keys(STOCKS).map((_, i) => make('a', 'Jazz', i).look.stock)).size, 5); // five edits, five kinds of film
for (const world of Object.values(WORLDS)) { assert(world.films.length >= 6); for (const x of world.films) assert(FILMS[x], x); for (const c of world.colours) assert(/^([0-9a-f]{6} ?){6}$/.test(c), c); }
const used = new Set(Object.values(WORLDS).flatMap(x => x.films)); for (const x of FILM_NAMES) assert(used.has(x), `${x} is never shown`);
assert(directVideo({ song: { id: 'x' }, lines: [], duration: 100 }).shots.length >= 4); // works without words
assert.equal(shotAt(a.shots, a.shots[3].from + 0.1), 3);
const line = lines.find(l => !l.gap); assert.equal(voiceAt(line, line.time - 1), 0); assert(voiceAt(line, line.words[0].time + 0.1) > 0.3); assert.equal(voiceAt(undefined, 1), 0);
assert.equal(huesOf(new Uint8ClampedArray(4 * 100).fill(120)), null);
assert(Math.abs(huesOf(Uint8ClampedArray.from({ length: 400 }, (_, i) => [200, 30, 30, 255][i % 4])).h1 - 7) < 9);
console.log('video ok');
