import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Play, Pause, SkipBack, SkipForward, X } from 'lucide-react';
import { fetchLyrics } from '../utils/lyricsService';
import { directVideo, drawPlain, voiceAt, shotAt, hash, rgba } from '../utils/musicVideo';
import { createCamera } from '../utils/filmCamera';
import { arrival, fitLine, loadFace } from '../utils/videoType';
import { keyWord } from '../utils/videoStory';
import { stored, store, lineAt, steadyClock, aboutSong, recentLooks, wantsMotion, LOOKS } from '../utils/songVideo';
import { useMusic, getSong, getPlaybackTime, getDuration, play, toggle, next, previous, seek, closePanel, formatTime } from '../utils/musicPlayer';
import { Progress, Disc } from './SongPlayer';
import '../styles/lyrics.css';

const NONE = { lines: [] };
// Counts viewings per song, so a replay is never the same video
const seen = new Map();
const nextTake = (song) => { const n = seen.get(song?.id) ?? 0; seen.set(song?.id, n + 1); return n; };
const LEAD = 0.45; // seconds a line is on screen before it is sung

export default function LyricsView() {
  const music = useMusic();
  const song = getSong(music);
  const [search, setStatus] = useState('loading'); // loading | ready | none | error
  const [words, setLyrics] = useState(NONE);
  const [active, setActive] = useState(-1);
  const [shotIndex, setShotIndex] = useState(0);
  const [reading, setReading] = useState(() => stored('lovi_lyrics_view') === 'words'); // the full list instead of the video lettering
  const [browsing, setBrowsing] = useState(false); // they scrolled away from the current line
  const [offset, setOffset] = useState(0);
  const [tries, setTries] = useState(0);
  const [length, setLength] = useState(0); // of the recording that is playing
  const [about, setAbout] = useState(null); // the cover's colours, the kind of music and what it is about
  const look = about?.id === song?.id ? about : null; // never those of the song before
  // The video starts once it knows all of that, so it does not change its mind halfway a line
  const status = look ? search : 'loading'; const lyrics = look ? words : NONE;
  const [take, setTake] = useState(() => nextTake(song)); // a new edit every time it is watched
  const [idle, setIdle] = useState(false);
  const [moving, setMoving] = useState(wantsMotion);
  const dialog = useRef(null);
  const canvas = useRef(null);
  const list = useRef(null);
  const stage = useRef(null);
  const shownSong = useRef(song?.id);
  const offsetKey = `lovi_lyrics_offset_${song?.id}`;

  const video = useMemo(
    () => {
      const others = recentLooks().filter(v => v.id !== song?.id);
      return directVideo({ song: { ...song, genre: look?.genre, about: look?.about }, lines: lyrics.lines, plain: lyrics.plain, duration: length || song?.duration, hues: look?.hues, take, avoid: others });
    },
    [song?.id, lyrics, look, length, take]
  );
  const shot = video.shots[Math.min(shotIndex, video.shots.length - 1)];
  const live = useRef({});
  live.current = { id: song?.id, known: status !== 'loading', lines: lyrics.lines, video, offset, moving, length, playing: music.playing && !music.loading };
  useEffect(() => {
    if (status === 'loading' || !song) return;
    store(LOOKS, JSON.stringify([{ id: song.id, medium: video.look.stock, world: video.story.world, colours: video.colours, text: [video.face.family], pictures: video.pictures }, ...recentLooks().filter(v => v.id !== song.id)].slice(0, 6)));
  }, [video, status]);

  const { face } = video;
  useEffect(() => { loadFace(face); }, [face]);

  useEffect(() => { dialog.current?.showModal(); }, []);

  useEffect(() => {
    let gone = false;
    setStatus('loading'); setLyrics(NONE); setActive(-1); setBrowsing(false); setLength(0);
    setOffset(Number(stored(offsetKey)) || 0);
    setAbout(null);
    if (shownSong.current !== song?.id) { shownSong.current = song?.id; setTake(nextTake(song)); }
    aboutSong(song).then((found) => { if (!gone) setAbout({ ...found, id: song?.id }); });
    return () => { gone = true; };
  }, [song?.id, tries]);

  useEffect(() => {
    let gone = false;
    fetchLyrics(song, length).then(
      (found) => { if (!gone) { setLyrics(found || NONE); setStatus(found ? 'ready' : 'none'); } },
      () => { if (!gone) setStatus((s) => (s === 'ready' ? s : 'error')); }
    );
    return () => { gone = true; };
  }, [song?.id, tries, length]);

  // One loop draws the picture and fills the words, straight from the player's own clock
  useEffect(() => {
    const el = canvas.current;
    const camera = createCamera(el);
    const plain = camera ? null : el.getContext('2d');
    let frame; let shown = -1; let shownShot = 0; let lastStill = ''; let filmed = 0; let slow = 0; let id; let opened = 0; const clock = steadyClock();
    // How sharp the scenes are worked out. Phones start lower; film grain hides the difference
    const sharp = matchMedia('(pointer: coarse)').matches ? 360000 : 800000; let ease = 1; let quality = 1;
    const fit = () => {
      const longest = Math.max(el.clientWidth, el.clientHeight, 1);
      const scale = Math.min(window.devicePixelRatio || 1, 1.5, 1600 / longest);
      el.width = Math.max(1, el.clientWidth * scale); el.height = Math.max(1, el.clientHeight * scale);
      quality = Math.min(1, Math.sqrt(sharp / (el.width * el.height))) * ease;
      lastStill = '';
    };
    const watch = new ResizeObserver(fit);
    watch.observe(el); fit();
    const loop = (ms) => {
      frame = requestAnimationFrame(loop);
      const { lines, video: v, offset: shift, moving: move, length: known, playing } = live.current;
      const real = Math.round(getDuration());
      if (getPlaybackTime() > 0 && real > 40 && Math.abs(real - known) > 1) { live.current.length = real; setLength(real); }
      const t = clock(getPlaybackTime(), playing, ms) + shift;
      const index = lineAt(lines, t);
      // The next line comes in a moment early, once the last word is over
      const coming = lines[index + 1]; const visible = coming && t > coming.time - LEAD && t > (lines[index]?.end ?? 0) - 0.1 ? index + 1 : index;
      const at = shotAt(v.shots, t);
      if (visible !== shown) { shown = visible; setActive(visible); }
      if (at !== shownShot) { shownShot = at; setShotIndex(at); }
      // Both the line that is sung and the one on its way out
      for (const i of [visible - 1, visible]) {
        const line = lines[i];
        const box = list.current ? (i === visible ? list.current.children[i] : null) : stage.current?.querySelector(`[data-line="${i}"]`);
        const words = line && box?.querySelectorAll('.lyric-word');
        if (words?.length === line?.words.length) line?.words.forEach((word, k) => {
          const { style } = words[k];
          const set = (name, v) => { const text = v.toFixed(3); if (style.getPropertyValue(name) !== text) style.setProperty(name, text); };
          set('--sung', Math.max(0, Math.min(1, (t - word.time) / (word.end - word.time))));
          set('--in', arrival(line, k, t));
          set('--lift', Math.sin(Math.PI * Math.max(0, Math.min(1, (t - word.time + 0.1) / Math.max(0.35, word.end - word.time + 0.2)))));
        });
      }
      // Wait a moment for what the song is about, but not for ever
      if (id !== live.current.id) { id = live.current.id; opened = ms; }
      if (!live.current.known && ms - opened < 5000) return;
      // Thirty pictures a second, like film. The words above keep moving on every frame
      const gap = ms - filmed;
      if (move && gap < 30) return;
      const key = `${index}|${at}|${lines.length}|${v.shots[at].dice[0]}|${v.look.stock}`;
      if (!move && key === lastStill) return;
      filmed = ms;
      // On a slow phone, work it out smaller rather than stutter
      slow = move && gap > 46 && gap < 400 ? slow + 1 : Math.max(0, slow - 0.4);
      if (slow > 12 && ease > 0.45) { ease *= 0.82; slow = 0; fit(); }
      if (plain) { drawPlain(plain, el.width, el.height, v.palette); lastStill = key; return; }
      if (camera.film(v.shots, at, { t, beat: voiceAt(lines[index], t), length: getDuration(), still: !move }, v.look, quality)) lastStill = key;
    };
    frame = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(frame); watch.disconnect(); };
    // The canvas goes away with this window, and its drawing context with it
  }, []);

  // In the full list, keep the current line near the top unless they are reading ahead
  useEffect(() => {
    const box = list.current;
    if (!box || browsing) return;
    const line = box.children[Math.max(0, active)];
    if (line) box.scrollTo({ top: line.offsetTop - box.clientHeight * 0.3, behavior: moving ? 'smooth' : 'auto' });
  }, [active, browsing, status, reading]);

  // The buttons step aside while you watch, and come back at a touch
  const idleTimer = useRef(0);
  const wake = () => {
    setIdle(false);
    clearTimeout(idleTimer.current);
    idleTimer.current = setTimeout(() => setIdle(true), 4000);
  };
  useEffect(() => { wake(); return () => clearTimeout(idleTimer.current); }, [music.playing, reading]);

  const browseTimer = useRef(0);
  useEffect(() => () => clearTimeout(browseTimer.current), []);
  const onBrowse = () => {
    setBrowsing(true);
    clearTimeout(browseTimer.current);
    browseTimer.current = setTimeout(() => setBrowsing(false), 5000);
  };

  const nudge = (by) => { const value = Math.round((offset + by) * 10) / 10; setOffset(value); store(offsetKey, value); };
  const toggleMotion = () => { setMoving(!moving); store('lovi_lyrics_motion', moving ? 'off' : 'on'); };
  const toggleReading = () => { setReading(!reading); setBrowsing(false); store('lovi_lyrics_view', reading ? 'video' : 'words'); };
  const jump = (line) => {
    setBrowsing(false);
    seek(Math.max(0, line.time - offset));
    if (!music.playing) play();
  };

  const message = {
    loading: 'Finding the words',
    none: song?.onDevice ? 'Lyrics only work for songs from the search.' : 'Nobody has written down the words to this one yet.',
    error: "Couldn't load the lyrics. Check your connection."
  }[status] || '';
  const hasLines = lyrics.lines.length > 0;
  const line = lyrics.lines[active];
  const showCard = !line || (line.gap && active === 0);
  const pal = shot.palette;

  return (
    <dialog
      ref={dialog} className={`lyrics ${moving ? '' : 'is-still'} ${idle && music.playing && !reading ? 'is-idle' : ''} ${reading ? 'is-reading' : ''}`}
      aria-label={`Music video and lyrics for ${song?.title || 'this song'}`} data-music
      onClose={closePanel} onPointerMove={wake} onPointerDown={wake} onKeyDown={wake}
      style={{ '--v-a': rgba(pal.a), '--v-b': rgba(pal.b), '--v-light': rgba(pal.light), '--v-deep': rgba(pal.deep), '--face': `'${face.family}', ${face.back}`, '--face-weight': face.weight, '--face-style': face.italic ? 'italic' : 'normal' }}
    >
      <canvas ref={canvas} className="lyrics-scene" aria-hidden="true" />

      <header className="lyrics-head">
        <Disc song={song} playing={music.playing && !music.loading} className="disc-sm" />
        <div className="lyrics-song">
          <p className="lyrics-title">{song?.title}</p>
          <p className="lyrics-artist">{song?.subtitle || song?.artist}{song?.because ? `, because you like ${song.because}` : ''}</p>
        </div>
        <button type="button" className="player-icon-btn" onClick={() => dialog.current?.close()} aria-label="Close"><X size={22} aria-hidden="true" /></button>
      </header>

      {hasLines && reading && (
        <div className="lyrics-lines" ref={list} onWheel={onBrowse} onTouchMove={onBrowse}>
          {lyrics.lines.map((l, i) => (
            <button
              key={i} type="button" onClick={() => jump(l)} onFocus={(e) => { if (e.target.matches(':focus-visible')) onBrowse(); }}
              className={`lyric-line ${l.gap ? 'is-gap' : ''} ${i === active ? 'is-active' : i < active ? 'is-past' : ''}`}
              aria-current={i === active ? 'true' : undefined} aria-label={l.gap ? `Music only, from ${formatTime(l.time)}` : undefined}
            >
              {l.words.map((word, k) => <span key={k} className="lyric-word">{word.text}</span>)}
            </button>
          ))}
        </div>
      )}

      {!(hasLines && reading) && (
        <div className="video-stage" ref={stage}>
          {[active - 1, active].map((i) => {
            const l = lyrics.lines[i];
            if (!l || l.gap) return null;
            const look = video.shots[shotAt(video.shots, l.time)]; const { fit, widest } = fitLine(face, l.text); const key = keyWord(l.words);
            return (
              <p key={i} data-line={i} aria-hidden={i !== active} data-side={video.centred ? 0 : look.side} className={`video-text m-${face.move} ${face.look && `l-${face.look}`} ${i === active ? 'is-here' : 'is-gone'}`} style={{ '--fit': fit.toFixed(3), '--widest': widest.toFixed(2) }}>
                {l.words.map((word, k) => <React.Fragment key={k}><span className={`lyric-word ${k === key ? 'is-key' : ''}`} style={{ '--r': (hash(look.seed + i * 5 + k * 7) - 0.5).toFixed(2) }}>{word.text.trim()}</span>{/\s$/.test(word.text) ? ' ' : ''}</React.Fragment>)}
              </p>
            );
          })}
          {showCard && (
            <div className={`video-card ${lyrics.plain ? 'is-plain' : ''}`} tabIndex={lyrics.plain ? 0 : undefined}>
              <p className="video-card-title">{song?.title}</p>
              <p>{song?.subtitle || song?.artist}</p>
              {!hasLines && message && <p className="video-card-note" role="status">{message}</p>}
              {status === 'error' && <button type="button" className="player-text-btn" onClick={() => setTries(tries + 1)}>Try again</button>}
              {lyrics.plain && <p className="lyrics-plain">{lyrics.plain}</p>}
            </div>
          )}
        </div>
      )}

      <footer className="lyrics-foot">
        <div className="lyrics-tools">
          {hasLines && <button type="button" className="player-text-btn" onClick={toggleReading}>{reading ? 'Watch the video' : 'Read the words'}</button>}
          {!reading && <button type="button" className="player-text-btn" onClick={() => setTake(nextTake(song))}>New edit</button>}
          <button type="button" className="player-text-btn" onClick={toggleMotion}>{moving ? 'Hold still' : 'Animate'}</button>
          {reading && browsing && <button type="button" className="player-text-btn" onClick={() => setBrowsing(false)}>Back to now</button>}
        </div>
        {hasLines && reading && (
          <div className="lyrics-timing" role="group" aria-label="Lyrics timing">
            <span>Words out of step?</span>
            <button type="button" className="player-text-btn" onClick={() => nudge(-0.5)} aria-label="Show the words half a second later">Later</button>
            <button type="button" className="player-text-btn" onClick={() => nudge(0.5)} aria-label="Show the words half a second sooner">Sooner</button>
            <span aria-live="polite">{offset ? `${offset > 0 ? '+' : ''}${offset.toFixed(1)} s` : ''}</span>
          </div>
        )}
        <Progress song={song} />
        <div className="lyrics-controls">
          <button type="button" className="player-icon-btn" onClick={previous} aria-label="Previous song"><SkipBack size={22} fill="currentColor" aria-hidden="true" /></button>
          <button type="button" className="player-play" onClick={toggle} aria-label={music.playing ? 'Pause' : 'Play'}>
            {music.playing ? <Pause size={24} fill="currentColor" aria-hidden="true" /> : <Play size={24} fill="currentColor" aria-hidden="true" />}
          </button>
          <button type="button" className="player-icon-btn" onClick={next} aria-label="Next song"><SkipForward size={22} fill="currentColor" aria-hidden="true" /></button>
        </div>
      </footer>
    </dialog>
  );
}
