// The one song player for the whole app. Home, the top bar and the 3D room all control this same
// player, so two songs can never overlap. The queue is the couple's Home playlist.
import { useSyncExternalStore } from 'react';
import { resolveSongYouTubeId, findRecording } from './vinylAlbumsHelper';
import { recommendSongs, learn, pickShuffled, signalAt } from './songRadio';
import { blendPlan, blendGain, blendBass, evenOut, keepTime, songFit } from './songBlend';
import { isOwn, traitsNow, traitsOf } from './songTraits';
import { fetchLyrics } from './lyricsService';
import { fetchMeaning } from './songMeaning';
import { ALIVE, answer, expectedAt, plainSong, readMessage } from './listenTogether';
import { keepLast, readLast } from './lastSong';
import { getAllSongsFromDB, saveSongToDB, deleteSongFromDB } from './deviceSongs';

const VOLUME_KEY = 'lovi_vinyl_volume';
const AUTOPLAY_KEY = 'lovi_song_autoplay';
const BLEND_KEY = 'lovi_song_blend';
const TOGETHER_KEY = 'lovi_song_together';
const YT_ORIGIN = 'https://www.youtube.com';

let resume = readLast(); // where the last visit stopped, until something is played

let state = {
  shared: [],      // songs both partners have (Home playlist)
  device: [],      // audio files added from this device; they stay on it
  radio: resume?.song ? [resume.song] : [], // recommended songs that play once the playlist is over
  autoplay: isOn(AUTOPLAY_KEY),
  blend: isOn(BLEND_KEY), // songs run into each other
  together: isOn(TOGETHER_KEY), // play and pause on both phones
  role: null,      // 'lead': the other phone follows this one; 'follow': the other way round
  waiting: null,   // your partner's song, until a tap lets this browser play it
  songId: resume?.id || null,
  playing: false,
  loading: false,
  error: '',
  volume: readVolume(),
  repeat: 'all',   // 'all' | 'one'
  shuffle: false,
  panel: null      // 'player' | 'lyrics' | 'add'
};
let clock = { time: resume?.time || 0, duration: resume?.duration || 0 };

const listeners = new Set();
const clockListeners = new Set();
const set = (patch) => { state = { ...state, ...patch }; listeners.forEach(l => l()); };
let clockAt = 0;
const setClock = (time, duration) => { clock = { time, duration }; clockAt = performance.now(); clockListeners.forEach(l => l()); };

function readVolume() {
  try {
    const v = Number(localStorage.getItem(VOLUME_KEY) ?? 75);
    return v >= 0 && v <= 100 ? v : 75;
  } catch { return 75; }
}

function isOn(key) {
  try { return localStorage.getItem(key) !== 'off'; } catch { return true; }
}

export const getQueue = (s = state) => [...s.shared, ...s.device];
export const getSong = (s = state) => {
  const queue = getQueue(s);
  return queue.find(x => x.id === s.songId) || s.radio.find(x => x.id === s.songId) || queue[0] || null;
};

const isPreview = (url) => /itunes\.apple\.com|mzstatic\.com/.test(url || '');

// A real audio file wins; a 30-second store preview is only used when there is no YouTube version.
export function audioUrlFor(song) {
  if (!song) return '';
  if (song.fullAudioUrl) return song.fullAudioUrl;
  const file = [song.src, song.audioUrl, song.previewUrl]
    .find(u => u && !isPreview(u) && (u !== song.src || /\.(mp3|m4a|aac|ogg|wav)/i.test(u) || u.startsWith('blob:')));
  return file || '';
}
const previewUrlFor = (song) => song?.previewUrl || song?.audioUrl || '';

// ---------- Two decks, like a DJ's: a song plays on one while the next is brought in on the other ----------
// Each deck plays an audio file, or a YouTube frame for songs with no file.
const makeDeck = () => ({ audio: null, plain: null, wired: null, bass: null, even: 1, evening: 0, gliding: 0, frame: null, song: null, kind: 'audio', gain: 1, length: 0, blend: 0, leaving: false, held: false, timer: 0, cued: null, endsAt: 0 });
const decks = [makeDeck(), makeDeck()];
let live = decks[0];
const otherDeck = () => decks[decks[0] === live ? 1 : 0];
let request = 0;          // bumped by every play/stop, so a slow lookup can't start music after a stop
let blendedFor = -1;      // the request whose song has already handed over to the next one
let failedInARow = 0;

// iPhones ignore the volume a page asks for, so two songs would clash there: they follow each other instead
let mixes = null;
export function canBlend() {
  if (mixes === null) { try { const probe = new Audio(); probe.volume = 0.5; mixes = probe.volume === 0.5; } catch { mixes = false; } }
  return mixes;
}

// Songs of our own go through a small mixing desk: a bass knob for each deck, and a limiter so two songs together never distort.
// Sound from elsewhere would be silent in there, so that plays as before.
let desk = null; let desksIn = null;
function openDesk() {
  if (!canBlend()) return Promise.resolve();
  if (!desk) {
    try {
      desk = new AudioContext();
      const limit = new DynamicsCompressorNode(desk, { threshold: -2, knee: 0, ratio: 20, attack: 0.002, release: 0.12 });
      desksIn = new GainNode(desk, { gain: 0.8 }); // the limiter turns everything up by about as much
      desksIn.connect(limit).connect(desk.destination);
      desk.onstatechange = () => { if (desk.state !== 'running' && state.playing) desk.resume().catch(() => {}); };
    } catch { desk = null; return Promise.resolve(); }
  }
  return desk.state === 'running' ? Promise.resolve() : Promise.race([desk.resume().catch(() => {}), new Promise(done => setTimeout(done, 300))]);
}
const isWired = (deck) => deck.kind === 'audio' && Boolean(deck.audio) && deck.audio === deck.wired;
const turnBass = (deck, dB) => { if (isWired(deck)) deck.bass.gain.setTargetAtTime(dB, desk.currentTime, 0.03); };

const yt = (deck, func, args = []) =>
  deck.frame?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), YT_ORIGIN);

function level(deck, gain = deck.gain) {
  deck.gain = gain;
  if (deck.audio) deck.audio.volume = Math.max(0, Math.min(1, (state.volume / 100) * gain * deck.even));
  if (deck.kind === 'youtube') yt(deck, 'setVolume', [Math.round(state.volume * gain * deck.even)]);
}

// Its loudness became known while it plays: get there slowly, so nobody notices
function evenTo(deck, to) {
  clearInterval(deck.evening);
  deck.evening = setInterval(() => {
    deck.even += Math.max(-0.01, Math.min(0.01, to - deck.even));
    if (Math.abs(to - deck.even) < 0.005) clearInterval(deck.evening);
    level(deck);
  }, 150);
}

function fade(deck, to, seconds, done, each) {
  clearInterval(deck.timer);
  const from = deck.gain; const start = performance.now();
  deck.timer = setInterval(() => {
    const p = Math.min(1, (performance.now() - start) / (seconds * 1000));
    level(deck, to > from ? from + (to - from) * blendGain(p, true) : to + (from - to) * blendGain(p, false));
    each?.(p);
    if (p === 1) { clearInterval(deck.timer); deck.timer = 0; done?.(); }
  }, 40);
}

function silence(deck) {
  [deck.timer, deck.evening, deck.gliding].forEach(clearInterval);
  turnBass(deck, 0);
  if (deck.audio) deck.audio.playbackRate = 1;
  Object.assign(deck, { timer: 0, leaving: false, blend: 0, gain: 1, endsAt: 0 });
  deck.audio?.pause();
  yt(deck, 'pauseVideo');
}

// The new song can really be heard now: bring it up while the last one goes
function onHeard(deck) {
  failedInARow = 0;
  yt(deck, 'unMute');
  if (state.role === 'lead') tell(); else if (state.role === 'follow') setTimeout(align, 1300);
  if (!deck.blend) return;
  const last = otherDeck();
  // It may have taken a while to load: be done before the last song runs out
  const left = last.endsAt ? (last.endsAt - performance.now()) / 1000 - 0.3 : Infinity;
  const seconds = Math.min(deck.blend, Math.max(1, left));
  deck.blend = 0;
  const plan = mix?.for === request && last.leaving ? mix : null; const swap = plan && seconds > 3;
  const locked = plan?.bars && isWired(deck) && isWired(last);
  if (swap) turnBass(deck, blendBass(0, true));
  if (locked) { // nobody hears it yet: put it on the beat
    const late = lateBy(deck, last, plan);
    if (Math.abs(late) > 0.06) deck.audio.currentTime = Math.max(0, deck.audio.currentTime + late + 0.04);
  }
  fade(deck, 1, seconds, () => { turnBass(deck, 0); if (locked) easeTempo(deck); }, (p) => {
    if (swap) turnBass(deck, blendBass(p, true));
    if (locked && !last.audio.paused && !deck.audio.seeking) {
      const rate = keepTime(plan.rate, lateBy(deck, last, plan));
      if (Math.abs(rate - deck.audio.playbackRate) > 0.0015) deck.audio.playbackRate = rate;
    }
  });
  if (last.leaving) fade(last, 0, seconds, () => silence(last), swap && ((p) => turnBass(last, blendBass(p, false))));
}
const lateBy = (deck, last, plan) => plan.enter + (last.audio.currentTime - plan.at) * plan.rate - deck.audio.currentTime;

// Once it plays alone, a song goes back to its own tempo over about eight seconds
function easeTempo(deck) {
  deck.gliding = setInterval(() => {
    const off = deck.audio.playbackRate - 1;
    deck.audio.playbackRate = Math.abs(off) < 0.0015 ? 1 : 1 + off - Math.sign(off) * Math.min(Math.abs(off), 0.0015);
    if (deck.audio.playbackRate === 1) clearInterval(deck.gliding);
  }, 240);
}

// Loads a file on a deck: through the mixing desk when it is ours and the desk is on
function loadAudio(deck, url) {
  const wire = isOwn(url) && desk?.state === 'running'; const kind = wire ? 'wired' : 'plain';
  if (!deck[kind]) {
    deck[kind] = makeAudio(deck);
    if (wire) {
      deck.bass = new BiquadFilterNode(desk, { type: 'lowshelf', frequency: 180 });
      desk.createMediaElementSource(deck.wired).connect(deck.bass).connect(desksIn);
    }
  }
  if (deck.audio && deck.audio !== deck[kind]) deck.audio.pause();
  deck.audio = deck[kind];
  deck.audio.src = url;
}

function makeAudio(deck) {
  const audio = new Audio();
  audio.preload = 'auto';
  const mine = () => deck === live && deck.kind === 'audio' && deck.audio === audio;
  const tick = () => {
    if (!mine()) return;
    deck.length = Number.isFinite(audio.duration) ? audio.duration : 0;
    setClock(audio.currentTime, deck.length || getSong()?.duration || 0);
    maybeBlend();
  };
  audio.addEventListener('timeupdate', tick);
  audio.addEventListener('loadedmetadata', tick);
  audio.addEventListener('playing', () => { if (mine()) onHeard(deck); });
  audio.addEventListener('ended', () => { if (mine()) onEnded(); else if (deck.audio === audio) silence(deck); });
  audio.addEventListener('error', () => { if (mine() && state.playing) onFailed(); });
  // The browser or a headset can pause it too. This event arrives late, so check it is still paused
  audio.addEventListener('pause', () => { if (audio.paused && mine() && state.playing && !audio.ended && !state.loading) stop(); });
  return audio;
}

function loadYouTube(deck, id, from) {
  if (!deck.frame) {
    const frame = deck.frame = document.createElement('iframe');
    frame.title = 'Song player';
    frame.allow = 'autoplay; encrypted-media';
    frame.tabIndex = -1;
    frame.setAttribute('aria-hidden', 'true');
    frame.style.cssText = 'position:fixed;right:0;bottom:0;width:200px;height:200px;border:0;opacity:.001;pointer-events:none;z-index:-1';
    frame.addEventListener('load', () => {
      frame.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 1 }), YT_ORIGIN);
      yt(deck, 'addEventListener', ['onStateChange']);
      yt(deck, 'addEventListener', ['onError']);
      level(deck);
    });
    window.addEventListener('message', (e) => onYouTubeMessage(deck, e));
    document.body.appendChild(frame);
  }
  const { frame } = deck;
  if (frame.dataset.video === id) {
    level(deck);
    if (!deck.blend) yt(deck, 'unMute');
    yt(deck, 'seekTo', [from, true]);
    yt(deck, 'playVideo');
    return;
  }
  frame.dataset.video = id;
  // A song that is blended in starts silent, or its first moment would be at full volume
  frame.src = `${YT_ORIGIN}/embed/${encodeURIComponent(id)}?autoplay=1&enablejsapi=1&playsinline=1&controls=0&rel=0${deck.blend || deck.cued ? '&mute=1' : ''}${from ? `&start=${Math.floor(from)}` : ''}&origin=${encodeURIComponent(window.location.origin)}`;
}

/** The exact position right now. The clock above only ticks a few times a second, too coarse for lyrics. */
export function getPlaybackTime() {
  if (live.kind === 'audio') return live.audio && clock.time > 0 ? live.audio.currentTime : clock.time;
  const since = state.playing && !state.loading && !live.held ? (performance.now() - clockAt) / 1000 : 0;
  return clock.time + Math.min(since, 1.5);
}
export const getDuration = () => clock.duration || getSong()?.duration || 0;

let ytEndedFor = 0;
function onYouTubeMessage(deck, e) {
  if (e.origin !== YT_ORIGIN || e.source !== deck.frame?.contentWindow || deck.kind !== 'youtube') return;
  let data;
  try { data = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch { return; }
  const info = data?.info;
  const playerState = data?.event === 'onStateChange' ? info : info?.playerState;
  if (deck !== live) {
    if (playerState === 0) silence(deck);
    else if (playerState === 1 && !deck.leaving && !deck.timer) { // stopped while it was still loading, or waiting for its turn
      yt(deck, 'pauseVideo');
      if (deck.cued) yt(deck, 'seekTo', [0, true]);
      deck.ready = true;
    }
    return;
  }
  if (data?.event === 'onError') { if (state.playing) onFailed(); return; }
  if (playerState === 3) { deck.held = true; setClock(getPlaybackTime(), clock.duration); } // waiting for the network: the words wait too
  else if (playerState === 1 || playerState === 2) deck.held = false;
  if (typeof info?.currentTime === 'number') {
    deck.length = info.duration || deck.length;
    // The position was read a moment before this message arrived
    const age = state.playing && !deck.held && info.currentTimeLastUpdated_ ? Date.now() / 1000 - info.currentTimeLastUpdated_ : 0;
    setClock(info.currentTime + (age > 0 && age < 1 ? age : 0), deck.length || clock.duration || getSong()?.duration || 0);
    if (info.currentTime > 1) checkRecording(getSong(), deck);
    maybeBlend();
  }
  if (playerState === 1) {
    // Stopped while the video was still loading: hold it
    if (!state.playing) yt(deck, 'pauseVideo');
    else if (state.loading) { level(deck); set({ loading: false }); onHeard(deck); }
  } else if (playerState === 0 && state.playing && ytEndedFor !== request) {
    ytEndedFor = request;   // YouTube reports the end twice
    onEnded();
  }
}

// Lyrics are timed to the recording in the store. When the video runs longer or shorter, it is another recording:
// look for the right one now, and play that next time.
const betterKey = (song) => `lovi_yt_better_${song.id}`;
const readKept = (key) => { try { return localStorage.getItem(key) || ''; } catch { return ''; } };
function checkRecording(song, deck) {
  if (!song || !String(song.id).startsWith('song_') || song.onDevice || !song.duration || !deck.length || deck.checked === song.id) return;
  deck.checked = song.id;
  if (Math.abs(deck.length - song.duration) <= 3 || readKept(betterKey(song))) return;
  const playing = deck.frame?.dataset.video;
  findRecording(song.subtitle || song.artist, song.title, song.duration).then((found) => {
    const fits = found && found.videoId !== playing && Math.abs(found.duration - song.duration) <= 3;
    try { localStorage.setItem(betterKey(song), fits ? found.videoId : 'none'); if (fits) localStorage.removeItem(`lovi_lyrics_offset_${song.id}`); } catch { /* private mode */ }
  }).catch(() => {});
}
const videoFor = async (song) => {
  const better = readKept(betterKey(song));
  return (better && better !== 'none' ? better : song.youtubeId) || resolveSongYouTubeId(song.subtitle || song.artist, song.title, song.duration);
};

// Choose the next song well before this one ends, and have it waiting on the other deck
let upNext = null; // { for: the request it follows, song, videoId, sungUntil, sings }
async function cueNext() {
  if (upNext?.for === request || (isFollowing() && !remote.next)) return;
  const plan = upNext = { for: request, song: null, videoId: '', sungUntil: null, sings: null };
  const now = getSong(); const { length } = live;
  let song;
  if (isFollowing()) { // the other phone has chosen
    if (!findSong(remote.next.id)) set({ radio: [...state.radio, remote.next] });
    song = findSong(remote.next.id);
  } else song = await chooseNext();
  if (upNext !== plan || !song || song.id === now?.id) return;
  plan.song = song;
  if (state.role === 'lead') tell();
  fetchMeaning(song); // so its video knows what it is about from the first second
  fetchLyrics(now, length).then((l) => { plan.sungUntil = l?.lines.findLast(x => !x.gap)?.end ?? null; }).catch(() => {});
  fetchLyrics(song, song.duration).then((l) => { plan.sings = l?.lines.find(x => !x.gap)?.time ?? null; }).catch(() => {});
  if (!canBlend()) return;
  let url = audioUrlFor(song);
  if (!url) plan.videoId = sharedVideo.get(song.id) || await videoFor(song).catch(() => '') || '';
  if (!url && !plan.videoId) url = previewUrlFor(song);
  const deck = otherDeck();
  if (upNext !== plan || plan.for !== request || deck.leaving || deck.timer || !(url || plan.videoId)) return;
  silence(deck);
  Object.assign(deck, { song: null, cued: song.id, ready: false, gain: 0, length: 0, kind: plan.videoId ? 'youtube' : 'audio' });
  if (plan.videoId) loadYouTube(deck, plan.videoId, 0);
  else { loadAudio(deck, url); deck.audio.load(); deck.ready = true; }
}

// Near the end of a song, bring in the next one
let mix = null; // the plan for the change that is going on: blendPlan() and `for`, the request it belongs to
let blendTimer = 0;
function maybeBlend() {
  if (!state.playing || state.loading || state.repeat === 'one' || live.length < 45) return;
  const left = live.length - clock.time;
  if (left < 45) cueNext();
  if (!state.blend || blendedFor === request || !canBlend() || isFollowing()) return;
  const song = getSong(); const cued = otherDeck(); const isCued = upNext?.song && cued.cued === upNext.song.id && cued.ready;
  const a = traitsNow(song); const b = traitsNow(upNext?.song);
  // Beats can only be laid on each other when both songs are on the desk
  const plan = blendPlan(live.length, upNext?.sungUntil, upNext?.sings, live.kind === 'audio' ? a : a && { key: a.key }, b && !b.part && isCued && cued.kind === 'audio' ? (isWired(cued) && isWired(live) ? b : { ...b, head: null }) : b && { key: b.key });
  const { at, seconds } = plan;
  const headStart = plan.bars ? 0.05 : isCued ? 0.2 : 2.5; // not loaded yet: ask sooner
  const wait = at - headStart - getPlaybackTime();
  if (left <= 0 || wait > 0) { // the clock only ticks four times a second, too coarse for a beat
    clearTimeout(blendTimer);
    if (wait > 0 && wait < 0.6) blendTimer = setTimeout(maybeBlend, wait * 1000);
    return;
  }
  blendedFor = request;
  live.endsAt = performance.now() + left * 1000;
  if (song) learn(song, 'finish');
  mix = plan;
  advance(Math.max(1, Math.min(seconds, left)));
}

function onEnded() {
  if (blendedFor === request) return; // the next song is already on its way
  const song = getSong();
  if (song) learn(song, 'finish');
  if (state.repeat === 'one' && !isFollowing()) start(song?.id, true);
  else if (isFollowing()) { // your partner's phone picks the next song. If it doesn't, this one does
    const mine = request;
    setTimeout(() => { if (mine === request && state.playing) advance(); }, 4000);
  } else advance();
}

function onFailed() {
  if (isFollowing()) { halt(); set({ error: 'This song could not be played here.' }); return; }
  failedInARow += 1;
  if (failedInARow >= Math.min(3, getQueue().length + state.radio.length)) {
    failedInARow = 0;
    halt();
    set({ error: 'These songs could not be played. Check your connection, or add another song.' });
    return;
  }
  advance();
}

// ---------- Controls ----------
let onStart = null;
export const setOnMusicStart = (fn) => { onStart = fn; };

// Since the playlist started: with shuffle on, it is over once every song has had a turn
const heard = new Set();
const past = []; // song ids in the order they were played
const findSong = (id) => getQueue().find(s => s.id === id) || state.radio.find(s => s.id === id);

// Hear a song before it has to be mixed: this one, and the ones that may come next
function listenAhead(mine) {
  if (!canBlend() || !state.blend) return;
  setTimeout(() => {
    if (mine !== request || !state.playing) return;
    const song = getSong(); const deck = live;
    traitsOf(song, audioUrlFor(song)).then((traits) => { if (traits && mine === request && deck === live) evenTo(deck, evenOut(traits, deck.kind === 'youtube')); });
    const queue = getQueue(); const at = queue.findIndex(s => s.id === song?.id);
    const fresh = queue.filter(s => !heard.has(s.id)); const inRadio = inRadioAt(song?.id);
    const soon = inRadio >= 0 ? state.radio.slice(inRadio + 1, inRadio + 4) : state.shuffle && fresh.length ? [...fresh].sort(() => Math.random() - 0.5).slice(0, 4) : [queue[(at + 1) % queue.length]];
    soon.forEach(s => s && traitsOf(s, audioUrlFor(s)));
  }, 4000);
}

async function start(id = state.songId, restart = false, blend = 0, at = null) {
  if (resume?.playing && id === resume.id && !findSong(id)) return; // its list is still coming in: goOn() starts it
  const song = findSong(id) || getQueue()[0];
  if (!song) return;
  if (!restart && at === null && state.playing && !state.loading && song.id === state.songId) return; // it already is
  if (song.id !== state.songId && getQueue().every(s => heard.has(s.id))) getQueue().forEach(s => heard.delete(s.id)); // a new round
  heard.add(song.id);
  if (past.at(-1) !== song.id) past.push(song.id);
  const mine = ++request;
  const from = at ?? (song.id === state.songId && !restart ? clock.time : 0);
  const isSame = at === null && from > 0 && live.song === song.id; // it may have been stopped before it was loaded
  endResume();
  const wasHeard = state.playing && (blend > 0 || !state.loading);
  if (blend && mix && !mix.for) mix.for = mine; else mix = null;
  const isOpen = openDesk();
  onStart?.();
  set({ songId: song.id, playing: true, loading: true, error: '' });
  prepareRadio();
  listenAhead(mine);
  if (state.role === 'lead') { if (!isSame) { step += 1; stepBlend = blend; } tell(); }

  if (isSame) {
    if (canBlend()) { level(live, live.timer ? live.gain : 0); fade(live, 1, 0.3); }
    if (live.kind === 'youtube') { level(live); yt(live, 'unMute'); yt(live, 'playVideo'); set({ loading: false }); return; }
    return startAudio(live, mine);
  }

  setClock(from, (from && at === null && clock.duration) || song.duration || 0);
  const last = live;
  if (canBlend()) {
    live = otherDeck();
    silence(live);
    if (!wasHeard) silence(last);
    else if (blend) last.leaving = true; // plays on until the new song can be heard
    else fade(last, 0, 0.5, () => silence(last));
  } else silence(last);
  const deck = live;
  const soft = wasHeard && canBlend(); // a skipped song also comes in gently, only quicker
  const waiting = deck.cued === song.id;
  Object.assign(deck, { song: null, cued: null, length: 0, held: false, checked: null, blend: soft ? blend || 0.6 : 0, gain: soft ? 0 : 1 });

  let url = audioUrlFor(song);
  if (!url) {
    const videoId = sharedVideo.get(song.id) || (waiting && upNext?.song?.id === song.id && upNext.videoId) || await videoFor(song);
    if (mine !== request) return;
    if (videoId) {
      Object.assign(deck, { kind: 'youtube', song: song.id, even: evenOut(traitsNow(song), true) });
      updateMediaSession(song);
      loadYouTube(deck, videoId, from);
      return;
    }
    url = previewUrlFor(song);
  }
  if (!url) { onFailed(); return; }
  if (isOwn(url)) { await isOpen; if (mine !== request) return; }
  Object.assign(deck, { kind: 'audio', song: song.id, even: evenOut(traitsNow(song)) });
  if (!waiting || !deck.audio?.src) loadAudio(deck, url);
  if (from) deck.audio.currentTime = from;
  if (mix?.for === mine && mix.bars) deck.audio.playbackRate = mix.rate;
  updateMediaSession(song);
  return startAudio(deck, mine);
}

async function startAudio(deck, mine) {
  const el = deck.audio;
  level(deck);
  try {
    await el.play();
    if (mine === request) set({ loading: false });
  } catch (err) {
    if (mine !== request) return;
    // NotAllowedError: the browser wants a tap first. Anything else is reported by the 'error' event.
    if (err?.name === 'NotAllowedError') {
      decks.forEach(silence);
      set({ playing: false, loading: false, ...(state.role === 'follow' && { role: null, waiting: remote?.song }) });
    }
  }
}

function halt() {
  request += 1;
  if (resume) resume.playing = false; // they want quiet: keep the place, but don't start by itself
  const sounding = state.playing && !state.loading && canBlend();
  set({ playing: false, loading: false });
  silence(otherDeck());
  otherDeck().cued = null; upNext = null;
  if (sounding) fade(live, 0, 0.25, () => silence(live)); else silence(live); // no click when it stops
}

export const isPlaying = () => state.playing;

// ---------- Listening together ----------
// What somebody presses goes to both phones. What one phone does by itself, like the music of the room
// you walk into, stays on that phone: startHere() and stop().
let network = null;       // { send(json), now() }
let remote = null;        // the last message of the other phone
let acted = 0; let step = 0; let stepBlend = 0;
let isFirst = true;
let sendTimer = 0;
let lastAlign = 0;
const sharedVideo = new Map(); // song id: the video your partner hears, so both have the same recording
const TAB = (() => { // stays the same when the page is reloaded
  try { const id = sessionStorage.getItem('lovi_music_tab') || Math.random().toString(36).slice(2); sessionStorage.setItem('lovi_music_tab', id); return id; } catch { return Math.random().toString(36).slice(2); }
})();
const isAlive = () => Boolean(state.together && network && remote?.playing && remote.acted >= acted && network.now() - remote.at < ALIVE);
const isFollowing = () => state.role === 'follow' && isAlive();

// A moment later, so a drag along the song or two quick presses are one message
function tell() {
  if (!network || !state.together || sendTimer) return;
  sendTimer = setTimeout(() => {
    sendTimer = 0;
    if (state.role !== 'lead') return;
    const song = plainSong(getSong()); // a file on this device can't play on the other one
    network.send(JSON.stringify({
      acted, step, tab: TAB, playing: Boolean(state.playing && song), loading: state.loading, at: network.now(), pos: getPlaybackTime(), blend: stepBlend,
      song, video: live.kind === 'youtube' && live.song === song?.id ? live.frame?.dataset.video || '' : '', next: upNext?.for === request ? plainSong(upNext.song) : null
    }));
  }, 120);
}
setInterval(() => { if (state.role === 'lead' && state.playing) tell(); }, 8000);

function act() {
  acted = Math.max(acted + 1, network?.now() ?? Date.now()); step = 0; stepBlend = 0; isFirst = false;
  set({ role: 'lead', waiting: null });
  tell();
}

function follow(message, role = 'follow') {
  const { song } = message;
  const at = expectedAt(message, network.now());
  if (song.duration && at > song.duration + 15) return;
  if (state.role === 'follow' && message.acted === acted && message.step > step && getSong()) learn(getSong(), 'finish'); // it ran on to the next song
  acted = message.acted; step = message.step; stepBlend = message.blend;
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) { // no sound before the first tap
    if (!state.playing) { endResume(); set({ waiting: song }); window.addEventListener('click', joinIn); return; }
  }
  if (message.video) sharedVideo.set(song.id, message.video);
  if (!findSong(song.id)) set({ radio: [...state.radio, song] });
  set({ role, waiting: null });
  const isOtherVideo = message.video && live.kind === 'youtube' && live.song === song.id && live.frame?.dataset.video !== message.video;
  if (state.songId === song.id && !isOtherVideo && state.playing) return align();
  if (state.songId === song.id && !isOtherVideo && live.song === song.id && at >= 1) { moveTo(at); return start(song.id); } // it was only paused
  start(song.id, true, message.blend, at < 1 ? 0 : at);
}
function joinIn() {
  window.removeEventListener('click', joinIn);
  if (state.waiting && !state.playing && isAlive()) follow(remote);
  else set({ waiting: null });
}

// Songs load at different speeds: move to where the other phone is, but not for a difference nobody notices
function align() {
  if (!isFollowing() || !state.playing || state.loading || live.held || live.timer || remote.loading || remote.song.id !== state.songId) return;
  const at = expectedAt(remote, network.now());
  const wait = performance.now() - lastAlign;
  if (Math.abs(getPlaybackTime() - at) < (wait < 30000 ? 1.5 : 0.7) || wait < 5000 || at > getDuration() - 3) return;
  lastAlign = performance.now();
  moveTo(at + (live.kind === 'youtube' ? 0.25 : 0)); // YouTube takes a moment to jump
}

/** A message from the other phone, or our own last one after a reload */
export function hearPartner(json, isMine) {
  const message = network && state.together && readMessage(json);
  if (!message) return;
  if (isMine) { // this tab was leading before it was reloaded: go on doing that
    if ((isFirst || message.acted > acted) && message.tab === TAB && message.playing && network.now() - message.at < ALIVE) follow(message, 'lead');
    return;
  }
  const doThis = answer(message, { acted, step, role: state.role, first: isFirst }, network.now());
  isFirst = false;
  if (message.acted >= acted) remote = message;
  if (doThis === 'start') follow(message);
  else if (doThis === 'align') align();
  else if (doThis === 'stop') {
    acted = message.acted; step = message.step;
    halt();
    set({ role: 'follow', waiting: null });
    if (message.song?.id === state.songId) moveTo(message.pos);
  } else if (state.waiting) set({ waiting: message.playing ? message.song : null });
}

export function connectPartner(link) {
  network = link;
  isFirst = true;
  if (!link) { remote = null; set({ role: null, waiting: null }); }
}

export function toggleTogether() {
  const together = !state.together;
  try { localStorage.setItem(TOGETHER_KEY, together ? 'on' : 'off'); } catch { /* private mode */ }
  isFirst = true;
  set({ together, role: null, waiting: null });
}

// ---------- What the buttons do ----------
export function play(id, restart) {
  if (id === undefined && !state.playing && isAlive()) return follow(remote); // your partner is listening: join in
  start(id, restart);
  act();
}
export function toggle() {
  if (!state.playing) return play();
  halt();
  act();
}
/** Music that belongs to this phone only */
export function startHere(id) {
  if (!id && state.playing) return;
  if (!id && isAlive()) return follow(remote);
  if (id !== state.songId) set({ role: null });
  start(id);
}
export function stop() {
  set({ role: null });
  halt();
}

const inRadioAt = (id) => (getQueue().some(q => q.id === id) ? -1 : state.radio.findIndex(s => s.id === id));

// The song after this one: from the playlist, or a recommended one once the playlist is over
async function chooseNext() {
  const queue = getQueue();
  const id = getSong()?.id;
  const follows = (s) => songFit(traitsNow(getSong()), traitsNow(s));
  const isOver = state.shuffle ? queue.every(s => heard.has(s.id)) : queue.at(-1)?.id === id;
  if (state.autoplay && (isOver || inRadioAt(id) >= 0)) {
    // Of the next three, the one that follows this song most naturally
    const pick = () => {
      const near = (inRadioAt(id) >= 0 ? state.radio.slice(inRadioAt(id) + 1) : state.radio.filter(s => !heard.has(s.id))).slice(0, 3);
      const best = near.map((s, i) => [s, follows(s) - i * 0.08]).sort((x, y) => y[1] - x[1])[0]?.[0];
      if (best && best !== near[0]) { const rest = state.radio.filter(s => s !== best); rest.splice(rest.indexOf(near[0]), 0, best); set({ radio: rest }); }
      return best;
    };
    if (!pick()) await fillRadio();
    if (pick()) return pick(); // else nothing found, or offline: start the playlist again
  }
  if (state.shuffle && queue.length > 1) {
    const fresh = queue.filter(s => !heard.has(s.id) && s.id !== id);
    return pickShuffled(fresh.length ? fresh : queue.filter(s => s.id !== id), past.slice(-6).map(findSong).filter(Boolean), { fit: follows });
  }
  return queue[(queue.findIndex(s => s.id === id) + 1) % queue.length] || null;
}

async function advance(blend = 0) {
  if (state.role === 'follow') set({ role: 'lead' }); // the other phone has gone
  const mine = request;
  let to = upNext?.for === mine && upNext.song && findSong(upNext.song.id);
  if (!to) {
    if (!blend) set({ loading: true }); // blending: the last song is still playing
    to = await chooseNext();
    if (mine !== request) return; // they pressed something else meanwhile
  }
  const deck = otherDeck();
  if (to) start(to.id, true, blend, blend && mix?.enter && deck.cued === to.id && deck.kind === 'audio' ? mix.enter : null);
  else set({ loading: false });
}

function goBack() {
  const queue = getQueue(); const id = getSong()?.id; const inRadio = inRadioAt(id);
  if (inRadio > 0) return start(state.radio[inRadio - 1].id, true);
  if (state.shuffle && past.length > 1) {
    past.pop();
    const before = past.pop();
    if (findSong(before)) return start(before, true);
  }
  const at = queue.findIndex(s => s.id === id);
  const to = queue[at < 0 ? queue.length - 1 : (at - 1 + queue.length) % queue.length];
  if (to) start(to.id, true);
}

let filling = null;
function fillRadio() {
  filling ||= (async () => {
    try {
      const recentArtists = state.radio.slice(-4).map(s => s.subtitle);
      const picks = await recommendSongs({ playlist: [...getQueue(), ...state.radio], current: getSong(), skipArtists: recentArtists });
      const at = state.radio.findIndex(s => s.id === state.songId);
      set({ radio: [...state.radio.slice(Math.max(0, at - 10)), ...picks] });
    } catch (e) {
      console.warn('[Songs] No recommendations:', e?.message || e);
    } finally { filling = null; }
  })();
  return filling;
}

// Look for the next songs early, so there is no silence between them
function prepareRadio() {
  if (!state.autoplay || state.repeat === 'one') return;
  const queue = getQueue();
  const inRadio = inRadioAt(state.songId);
  const left = inRadio < 0 ? state.radio.filter(s => !heard.has(s.id)).length : state.radio.length - 1 - inRadio;
  const nearEnd = inRadio >= 0 || (state.shuffle ? queue.filter(s => !heard.has(s.id)).length < 1 : queue.at(-1)?.id === state.songId);
  if (nearEnd && left < 2) fillRadio();
}

/** Turn recommended songs on or off */
export function toggleAutoplay() {
  const autoplay = !state.autoplay;
  try { localStorage.setItem(AUTOPLAY_KEY, autoplay ? 'on' : 'off'); } catch { /* private mode */ }
  upNext = null;
  set({ autoplay });
  if (autoplay && state.playing) prepareRadio();
}

/** Let one song run into the next, or leave a clean break */
export function toggleBlend() {
  const blend = !state.blend;
  try { localStorage.setItem(BLEND_KEY, blend ? 'on' : 'off'); } catch { /* private mode */ }
  set({ blend });
}

// Turning records and moving pictures: follows the device, unless they chose for themselves
const MOTION_KEY = 'lovi_lyrics_motion';
export const deviceIsStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const wantsMotion = () => (readKept(MOTION_KEY) || (deviceIsStill() ? 'off' : 'on')) === 'on';
export function toggleMotion() {
  try { localStorage.setItem(MOTION_KEY, wantsMotion() ? 'off' : 'on'); } catch { /* private mode */ }
  set({});
}

/** "Not for me": drop it, and suggest less like it */
export function rejectSong(id) {
  const song = state.radio.find(s => s.id === id);
  if (!song) return;
  learn(song, 'reject');
  upNext = null;
  const wasCurrent = state.songId === id;
  const at = state.radio.indexOf(song);
  const radio = state.radio.filter(s => s.id !== id);
  const after = radio[at] || null;
  if (!wasCurrent) return set({ radio });
  const wasPlaying = state.playing;
  halt();
  set({ radio, songId: after?.id || getQueue().at(-1)?.id || null });
  setClock(0, 0);
  if (!wasPlaying) return;
  act();
  if (after) start(after.id, true);
  else advance();
}

export function next() {
  const song = getSong();
  const signal = song && signalAt(clock.time, clock.duration);
  if (signal) learn(song, signal);
  act();
  advance();
}
export function previous() {
  act();
  if (clock.time > 4) moveTo(0); else goBack();
}

export function seek(seconds) {
  moveTo(seconds);
  act();
}
function moveTo(seconds) {
  const t = Math.max(0, Math.min(seconds, clock.duration || seconds));
  if (live.kind === 'youtube') yt(live, 'seekTo', [t, true]);
  else if (live.audio) live.audio.currentTime = t;
  setClock(t, clock.duration);
}

export function setVolume(volume) {
  const v = Math.round(Math.max(0, Math.min(100, volume)));
  try { localStorage.setItem(VOLUME_KEY, String(v)); } catch { /* private mode */ }
  set({ volume: v });
  decks.forEach(deck => level(deck));
}
export const toggleRepeat = () => set({ repeat: state.repeat === 'one' ? 'all' : 'one' });
export const toggleShuffle = () => { upNext = null; set({ shuffle: !state.shuffle }); };

// Lyrics and Add open on top of the player sheet and return to it
let panelBack = null;
export function openPanel(panel) {
  panelBack = panel !== 'player' && state.panel === 'player' ? 'player' : null;
  set({ panel });
}
export function closePanel() {
  const back = panelBack;
  panelBack = null;
  set({ panel: back });
}

function updateMediaSession(song) {
  if (!('mediaSession' in navigator)) return;
  try {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: song.title || 'Lovi', artist: song.subtitle || song.artist || '',
      artwork: song.src && !song.onDevice ? [{ src: song.src }] : []
    });
    navigator.mediaSession.setActionHandler('play', () => play());
    navigator.mediaSession.setActionHandler('pause', () => { if (state.playing) toggle(); });
    navigator.mediaSession.setActionHandler('nexttrack', next);
    navigator.mediaSession.setActionHandler('previoustrack', previous);
  } catch { /* older browsers */ }
}

// ---------- Going on where the last visit stopped ----------
const keep = () => {
  if (!state.songId) return;
  const inRadio = !getQueue().some(s => s.id === state.songId) && state.radio.find(s => s.id === state.songId);
  keepLast({ id: state.songId, time: getPlaybackTime(), duration: clock.duration, playing: state.playing || !!resume?.playing, song: inRadio || undefined });
};
window.addEventListener('pagehide', keep);
document.addEventListener('visibilitychange', () => { if (document.hidden) keep(); });
setInterval(() => { if (state.playing) keep(); }, 5000); // a phone can close the app without a word

let soundTest = null;
const onTap = () => { if (resume?.playing && findSong(resume.id)) start(resume.id); };
function endResume() {
  resume = null;
  window.removeEventListener('click', onTap);
  soundTest?.close().catch(() => {});
  soundTest = null;
}
// It was playing when they left. Browsers may refuse sound until the page is tapped: then the first tap starts it.
function goOn() {
  if (!resume?.playing || soundTest || !findSong(resume.id)) return;
  window.addEventListener('click', onTap);
  try {
    soundTest = new AudioContext(); // only runs where sound is allowed already
    if (soundTest.state === 'running') setTimeout(onTap);
    else soundTest.onstatechange = () => { if (soundTest?.state === 'running') onTap(); };
  } catch { /* the tap will do */ }
}
// It was removed from the playlist meanwhile
setTimeout(() => { if (resume && !findSong(resume.id)) { endResume(); afterQueueChange(0); } }, 15000);

// ---------- Playlist ----------
export function setSharedSongs(shared) {
  const before = getQueue();
  const at = before.findIndex(s => s.id === state.songId);
  set({ shared: (shared || []).filter(s => s?.id) });
  if (before.map(s => s.id).join() !== getQueue().map(s => s.id).join()) upNext = null;
  afterQueueChange(at);
}

// The song that was playing got removed (here or by your partner): move to the one that took its place
function afterQueueChange(oldIndex) {
  const queue = getQueue();
  if (resume) return goOn(); // the list is still coming in
  if (!state.songId || findSong(state.songId)) return;
  const wasPlaying = state.playing;
  halt();
  const nextId = queue[Math.min(Math.max(oldIndex, 0), queue.length - 1)]?.id || null;
  setClock(0, 0);
  set({ songId: nextId });
  if (wasPlaying && nextId) start(nextId, true);
}

const toDeviceSong = (r) => ({
  id: r.id, title: r.title || (r.name || 'Song').replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' '),
  subtitle: 'On this device', onDevice: true, fullAudioUrl: URL.createObjectURL(r.blob)
});

export async function loadDeviceSongs() {
  const rows = (await getAllSongsFromDB()).filter(r => r?.blob).sort((a, b) => (a.addedAt || 0) - (b.addedAt || 0));
  state.device.forEach(s => URL.revokeObjectURL(s.fullAudioUrl));
  set({ device: rows.map(toDeviceSong) });
  goOn();
}

export async function addDeviceSong(file) {
  const row = { id: `song_${Date.now()}`, name: file.name, blob: file, addedAt: Date.now() };
  const saved = await saveSongToDB(row);
  set({ device: [...state.device, toDeviceSong(row)] });
  return { id: row.id, saved };
}

export async function removeDeviceSong(id) {
  const at = getQueue().findIndex(s => s.id === id);
  await deleteSongFromDB(id);
  set({ device: state.device.filter(s => s.id !== id) });
  afterQueueChange(at);
}

// ---------- React ----------
const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l); };
const subscribeClock = (l) => { clockListeners.add(l); return () => clockListeners.delete(l); };
export const useMusic = () => useSyncExternalStore(subscribe, () => state);
export const useMusicClock = () => useSyncExternalStore(subscribeClock, () => clock);

export function formatTime(seconds) {
  const s = Math.max(0, Math.floor(seconds || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
