import React, { useEffect, useRef, useState, lazy, Suspense } from 'react';
import { Play, Pause, SkipBack, SkipForward, Shuffle, Repeat, Repeat1, Volume2, VolumeX, Plus, Upload, Trash2, MicVocal, X, ChevronRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import ErrorBoundary from './ErrorBoundary';
import {
  useMusic, useMusicClock, getQueue, getSong, play, stop, toggle, next, previous, seek, setVolume,
  toggleRepeat, toggleShuffle, toggleAutoplay, toggleBlend, canBlend, wantsMotion, deviceIsStill, toggleMotion, getPlaybackTime, getDuration, rejectSong, setSharedSongs, loadDeviceSongs, addDeviceSong, removeDeviceSong,
  setOnMusicStart, isPlaying, openPanel, closePanel, formatTime, connectPartner, hearPartner, toggleTogether
} from '../utils/musicPlayer';
import { learn } from '../utils/songRadio';
import { broadcastGameEvent, subscribeToGameEvents, sharedNow } from '../services/supabase';
import { usePlayers } from '../pages/MiniGames/useSharedGame';
import { enhanceAlbumsWithDefaults } from '../utils/vinylAlbumsHelper';
import '../styles/player.css';

const LyricsView = lazy(() => import('./LyricsView'));
const AddSongAlbumModal = lazy(() => import('./AddSongAlbumModal'));

export function Disc({ song, playing, className = '' }) {
  const [brokenSrc, setBrokenSrc] = useState('');
  return (
    <span className={`disc ${playing && wantsMotion() ? 'is-spinning' : ''} ${className}`} aria-hidden="true">
      <span className="disc-face">
        {song?.src && !song.onDevice && song.src !== brokenSrc && (
          <img src={song.src} alt="" className="disc-label" draggable="false" onError={() => setBrokenSrc(song.src)} />
        )}
      </span>
      <span className="disc-hole" />
    </span>
  );
}

const TURN = 200;            // degrees a second: a record at 33 turns a minute
const ARM = { rest: 4, first: 29, last: 46 }; // where the arm stands, and where the grooves begin and end
const TURN_SECONDS = 12;     // how far one turn by hand moves through the song

// The turntable. Press the record to play it, or turn it by hand to move through the song.
// It winds up and runs down like a real one, and the arm travels inwards with the song.
function Deck({ song, music }) {
  const ref = useRef(null);
  const live = useRef(null);
  const hand = useRef(null);
  const wake = useRef(null);
  const justTurned = useRef(-1000);
  const [handTime, setHandTime] = useState(null);
  const spinning = music.playing && !music.loading;
  const moves = wantsMotion();
  live.current = { playing: music.playing, spinning, moves };

  useEffect(() => {
    const deck = ref.current;
    let frame = 0; let last = 0; let turn = 0; let speed = 0; let arm = ARM.rest;
    const draw = (now) => {
      const still = !live.current.moves;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const { playing, spinning: runs } = live.current;
      const held = hand.current?.moved;
      const length = getDuration();
      const time = held ? hand.current.time : getPlaybackTime();
      const goal = playing || held ? ARM.first + (ARM.last - ARM.first) * Math.min(1, length ? time / length : 0) : ARM.rest;
      if (still) { arm = goal; speed = 0; } else {
        arm += (goal - arm) * (1 - Math.exp(-dt * 5));
        const wanted = runs && !held ? TURN : 0;
        speed += (wanted - speed) * (1 - Math.exp(-dt * (wanted ? 3.2 : 2)));
        if (held) { speed = 0; turn = hand.current.turn; } else turn = (turn + speed * dt) % 360;
      }
      if (hand.current && !held) hand.current.turn = turn;
      deck.style.setProperty('--turn', `${turn.toFixed(2)}deg`);
      deck.style.setProperty('--arm', `${arm.toFixed(2)}deg`);
      // Up in the air while it swings, down once it is over the groove
      deck.style.setProperty('--lift', Math.min(1, Math.abs(goal - arm) / 6 + (playing ? 0 : 0.35)).toFixed(3));
      const busy = held || Math.abs(goal - arm) > 0.02 || speed > 0.5 || (playing && !still);
      frame = busy ? requestAnimationFrame(draw) : 0;
    };
    wake.current = () => { if (!frame) { last = performance.now(); frame = requestAnimationFrame(draw); } };
    wake.current();
    return () => { cancelAnimationFrame(frame); frame = 0; };
  }, []);
  useEffect(() => { wake.current(); }, [music.playing, music.loading, song?.id, moves]);

  const angleAt = (e) => {
    const box = ref.current.querySelector('.deck-platter').getBoundingClientRect();
    return Math.atan2(e.clientY - box.top - box.height / 2, e.clientX - box.left - box.width / 2) * 180 / Math.PI;
  };
  const onDown = (e) => {
    if (e.button || !song || !e.target.closest('.deck-platter')) return;
    hand.current = { id: e.pointerId, angle: angleAt(e), travelled: 0, moved: false, turn: 0, time: getPlaybackTime() };
    wake.current();
  };
  const onMove = (e) => {
    const h = hand.current;
    if (!h || h.id !== e.pointerId) return;
    const angle = angleAt(e);
    const by = ((angle - h.angle + 540) % 360) - 180;
    h.angle = angle; h.travelled += Math.abs(by);
    if (!h.moved) {
      if (h.travelled < 6) return;
      h.moved = true; ref.current.setPointerCapture(e.pointerId);
    }
    h.turn += by;
    h.time = Math.max(0, Math.min((getDuration() || 1) - 1, h.time + (by / 360) * TURN_SECONDS));
    setHandTime(h.time);
    wake.current();
  };
  const onUp = (e) => {
    const h = hand.current;
    if (!h || h.id !== e.pointerId) return;
    if (h.moved && e.type === 'pointerup') seek(h.time);
    hand.current = null;
    // The click that ends a turn by hand must not pause the song
    if (h.moved) justTurned.current = performance.now();
    setHandTime(null);
    wake.current();
  };
  return (
    <button
      ref={ref} type="button" className={`deck ${music.playing ? 'is-playing' : ''} ${handTime !== null ? 'is-held' : ''}`}
      onClick={() => { if (performance.now() - justTurned.current > 250) toggle(); }}
      onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
      aria-label={music.playing ? 'Pause' : 'Play'} title="Press to play or pause. Turn the record to move through the song."
    >
      <span className="deck-platter"><Disc key={song?.id} song={song} className="disc-lg" /></span>
      <span className="deck-arm" aria-hidden="true"><span className="deck-arm-weight" /><span className="deck-arm-head" /></span>
      <span className="deck-knob" aria-hidden="true" />
      {handTime !== null && <span className="deck-time" aria-hidden="true">{formatTime(handTime)}</span>}
    </button>
  );
}

export function Progress({ song }) {
  const { time, duration: loaded } = useMusicClock();
  const duration = loaded || song?.duration || 0;
  const [dragging, setDragging] = useState(null);
  const value = dragging ?? time;
  const commit = () => { if (dragging !== null) { seek(dragging); setDragging(null); } };
  return (
    <div className="player-progress">
      <span>{formatTime(value)}</span>
      <input
        type="range" min="0" max={Math.max(1, Math.floor(duration))} step="1" value={Math.min(value, duration || 0)}
        onChange={(e) => setDragging(Number(e.target.value))}
        onPointerUp={commit} onKeyUp={commit} onBlur={commit}
        aria-label="Position in song" aria-valuetext={`${formatTime(value)} of ${formatTime(duration)}`}
      />
      <span>{formatTime(duration)}</span>
    </div>
  );
}

function SongRow({ song, isCurrent, playing, canRemove, onRemove }) {
  const [asking, setAsking] = useState(false);
  const by = song.addedBy ? `, added by ${song.addedBy}` : '';
  return (
    <li className={`song-row ${isCurrent ? 'is-current' : ''}`}>
      <button
        type="button" className="song-row-main"
        onClick={() => (isCurrent ? toggle() : play(song.id, true))}
        aria-current={isCurrent ? 'true' : undefined}
        aria-label={`${isCurrent && playing ? 'Pause' : 'Play'} ${song.title}`}
      >
        <Disc song={song} playing={isCurrent && playing} className="disc-sm" />
        <span className="song-row-text">
          <span className="song-row-title">{song.title}</span>
          <span className="song-row-sub">{song.subtitle || song.artist || 'Unknown artist'}{by}</span>
        </span>
      </button>
      {canRemove && (asking ? (
        <span className="song-row-confirm">
          <button type="button" className="player-text-btn is-danger" onClick={() => onRemove(song)}>Remove</button>
          <button type="button" className="player-text-btn" onClick={() => setAsking(false)} autoFocus>Keep</button>
        </span>
      ) : (
        <button type="button" className="player-icon-btn song-row-remove" onClick={() => setAsking(true)} aria-label={`Remove ${song.title}`} title="Remove">
          <Trash2 size={16} aria-hidden="true" />
        </button>
      ))}
    </li>
  );
}

// A recommended song: play it, keep it, or say no to it
function PickRow({ song, isCurrent, playing, onAdd }) {
  return (
    <li className={`song-row ${isCurrent ? 'is-current' : ''}`}>
      <button type="button" className="song-row-main" onClick={() => (isCurrent ? toggle() : play(song.id, true))} aria-current={isCurrent ? 'true' : undefined} aria-label={`${isCurrent && playing ? 'Pause' : 'Play'} ${song.title}`}>
        <Disc song={song} playing={isCurrent && playing} className="disc-sm" />
        <span className="song-row-text">
          <span className="song-row-title">{song.title}</span>
          <span className="song-row-sub">{song.subtitle}{song.because ? `, because you like ${song.because}` : ''}</span>
        </span>
      </button>
      <button type="button" className="player-icon-btn" onClick={() => onAdd(song)} aria-label={`Add ${song.title} to our songs`} title="Add to our songs"><Plus size={18} aria-hidden="true" /></button>
      <button type="button" className="player-icon-btn" onClick={() => rejectSong(song.id)} aria-label={`${song.title} is not for me`} title="Not for me"><X size={18} aria-hidden="true" /></button>
    </li>
  );
}

export default function SongPlayer({ title = 'Our songs' }) {
  const { vinylAlbums, updateVinylAlbums, currentUser, partner, isPartnerOnline } = useApp();
  const partnerName = partner?.name || 'Your partner';
  const music = useMusic();
  const fileRef = useRef(null);
  const [note, setNote] = useState('');
  const queue = getQueue(music);
  const song = getSong(music);
  const lastVolume = useRef(75);

  const remove = (target) => {
    if (target.onDevice) removeDeviceSong(target.id);
    else updateVinylAlbums(vinylAlbums.filter(s => s.id !== target.id), 'REMOVE', target.title);
  };

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('audio/')) { setNote('That file is not a song. Choose an audio file, like an MP3.'); return; }
    const { id, saved } = await addDeviceSong(file);
    setNote(saved ? '' : 'Added for now, but this browser could not keep it. It will be gone after a reload.');
    play(id, true);
  };

  // What is playing now and the picks still to come
  const picks = music.radio.filter(s => !queue.some(q => q.id === s.id));
  const upcoming = picks.slice(Math.max(0, picks.findIndex(s => s.id === song?.id)));
  const keep = (pick) => {
    const { because, ...plain } = pick;
    learn(pick, 'add');
    updateVinylAlbums([...vinylAlbums, { ...plain, addedBy: currentUser?.name || 'You', addedAt: Date.now() }], 'ADD', pick.title);
  };

  const toggleMute = () => {
    if (music.volume > 0) { lastVolume.current = music.volume; setVolume(0); }
    else setVolume(lastVolume.current || 75);
  };

  return (
    <section className="player" aria-label={title}>
      <div className="player-body">
        <div className="player-now">
          <Deck song={song} music={music} />

          <div className="player-info">
            <p className="player-title">{song?.title || 'No songs yet'}</p>
            <p className="player-artist">
              {music.loading ? 'Finding the song' : song ? (song.subtitle || song.artist || 'Unknown artist') : 'Add a song to start your playlist'}
            </p>
            {music.waiting
              ? <p className="player-together" role="status">{partnerName} is playing {music.waiting.title}. Tap to listen too.</p>
              : music.role === 'follow' && music.playing ? <p className="player-together" role="status">Listening along with {partnerName}</p>
                : music.role === 'lead' && music.playing && music.together && isPartnerOnline && !song?.onDevice && <p className="player-together" role="status">Shared with {partnerName}</p>}
            <Progress song={song} />
            <div className="player-controls">
              <button type="button" className="player-icon-btn" onClick={toggleShuffle} aria-pressed={music.shuffle} aria-label="Shuffle" title="Shuffle"><Shuffle size={18} aria-hidden="true" /></button>
              <button type="button" className="player-icon-btn" onClick={previous} aria-label="Previous song" title="Previous"><SkipBack size={20} fill="currentColor" aria-hidden="true" /></button>
              <button type="button" className="player-play" onClick={toggle} disabled={!song} aria-label={music.playing ? 'Pause' : 'Play'}>
                {music.playing ? <Pause size={24} fill="currentColor" aria-hidden="true" /> : <Play size={24} fill="currentColor" aria-hidden="true" />}
              </button>
              <button type="button" className="player-icon-btn" onClick={next} aria-label="Next song" title="Next"><SkipForward size={20} fill="currentColor" aria-hidden="true" /></button>
              <button type="button" className="player-icon-btn" onClick={toggleRepeat} aria-pressed={music.repeat === 'one'} aria-label="Repeat this song" title="Repeat this song">
                {music.repeat === 'one' ? <Repeat1 size={18} aria-hidden="true" /> : <Repeat size={18} aria-hidden="true" />}
              </button>
            </div>
            <div className="player-extras">
              <div className="player-volume">
                <button type="button" className="player-icon-btn" onClick={toggleMute} aria-label={music.volume === 0 ? 'Unmute' : 'Mute'}>
                  {music.volume === 0 ? <VolumeX size={18} aria-hidden="true" /> : <Volume2 size={18} aria-hidden="true" />}
                </button>
                <input type="range" min="0" max="100" value={music.volume} onChange={(e) => setVolume(Number(e.target.value))} aria-label="Volume" />
              </div>
              <button type="button" className="player-text-btn" onClick={() => openPanel('lyrics')} disabled={!song}>
                <MicVocal size={16} aria-hidden="true" /> Video and lyrics
              </button>
            </div>
            <button type="button" className="player-more" onClick={() => { openPanel('player'); setTimeout(() => document.querySelector('.player-sheet .player-list')?.scrollIntoView(), 50); }}>
              All songs ({queue.length}) <ChevronRight size={18} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="player-list">
          <div className="player-list-head">
            <h2 className="player-heading">{title}</h2>
            <span className="player-count">{queue.length} {queue.length === 1 ? 'song' : 'songs'}</span>
          </div>
          <ul className="song-list">
            {queue.map(s => (
              <SongRow
                key={s.id} song={s} isCurrent={s.id === song?.id} playing={music.playing}
                canRemove={s.onDevice || music.shared.length > 1} onRemove={remove}
              />
            ))}
          </ul>
          <label className="player-autoplay">
            <input type="checkbox" role="switch" checked={music.autoplay} onChange={toggleAutoplay} />
            <span>When the list ends, play songs we might like</span>
          </label>
          {partner && (
            <label className="player-autoplay">
              <input type="checkbox" role="switch" checked={music.together} onChange={toggleTogether} />
              <span>Play, pause and skip for both of us</span>
            </label>
          )}
          {canBlend() && (
            <label className="player-autoplay">
              <input type="checkbox" role="switch" checked={music.blend} onChange={toggleBlend} />
              <span>Blend each song into the next</span>
            </label>
          )}
          {deviceIsStill() && (
            <label className="player-autoplay">
              <input type="checkbox" role="switch" checked={wantsMotion()} onChange={toggleMotion} />
              <span>Turn the record and move the video, although this device has animations off</span>
            </label>
          )}
          {music.autoplay && upcoming.length > 0 && (
            <ul className="song-list" aria-label="Songs you might like">
              {upcoming.slice(0, 4).map(s => <PickRow key={s.id} song={s} isCurrent={s.id === song?.id} playing={music.playing} onAdd={keep} />)}
            </ul>
          )}
          <div className="player-add">
            <button type="button" className="home-btn home-btn-primary" onClick={() => openPanel('add')}>
              <Plus size={16} aria-hidden="true" /> Add a song
            </button>
            <button type="button" className="home-btn" onClick={() => fileRef.current?.click()} title="Plays on this device only">
              <Upload size={16} aria-hidden="true" /> From this device
            </button>
            <input ref={fileRef} type="file" accept="audio/*" hidden onChange={onFile} />
          </div>
        </div>
      </div>
      {(music.error || note) && <p className="player-note" role="status">{music.error || note}</p>}
    </section>
  );
}

// Small player: the record and song name open the full player, the button plays or pauses.
export function MiniPlayer({ withSkip = false, className = '' }) {
  const music = useMusic();
  const song = getSong(music);
  return (
    <div className={`mini-player ${music.playing ? 'is-playing' : ''} ${className}`} data-music>
      <button type="button" className="mini-player-song" onClick={() => openPanel('player')} aria-label={`Open songs. ${song ? `Current song: ${song.title}` : 'No songs yet'}`}>
        <Disc song={song} playing={music.playing} className="disc-xs" />
        <span className="mini-player-title">{song?.title || 'Songs'}</span>
      </button>
      <button type="button" className="mini-player-btn" onClick={toggle} disabled={!song} aria-label={music.playing ? 'Pause music' : 'Play music'}>
        {music.playing ? <Pause size={15} fill="currentColor" aria-hidden="true" /> : <Play size={15} fill="currentColor" aria-hidden="true" />}
      </button>
      {withSkip && (
        <button type="button" className="mini-player-btn" onClick={next} disabled={!song} aria-label="Next song">
          <SkipForward size={15} fill="currentColor" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

function PlayerSheet() {
  const ref = useRef(null);
  const { isLoFiPlaying, handleToggleLoFi } = useApp();
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog
      ref={ref} className="player-sheet" aria-label="Songs" data-music onClose={closePanel}
      onClick={(e) => { if (e.target === ref.current) ref.current.close(); }}
    >
      <div className="player-sheet-inner">
        <div className="player-sheet-bar">
          <button type="button" className="shell-chip" onClick={handleToggleLoFi} aria-pressed={!!isLoFiPlaying}>Lo-fi radio</button>
          <button type="button" className="player-icon-btn" onClick={() => ref.current?.close()} aria-label="Close"><X size={20} aria-hidden="true" /></button>
        </div>
        <SongPlayer />
      </div>
    </dialog>
  );
}

// Mounted once in App: feeds the playlist to the player and shows the player, lyrics and add-song panels.
export function MusicLayer() {
  const { vinylAlbums, updateVinylAlbums, currentUser, partner, isLoFiPlaying, handleToggleLoFi } = useApp();
  const { room, myId } = usePlayers();
  const hasPartner = Boolean(partner?.id || partner?.uid);
  const music = useMusic();
  const lofi = useRef({});
  const addWasOpened = useRef(false); // stays mounted after that: closing it is what stops a preview
  if (music.panel === 'add') addWasOpened.current = true;
  lofi.current = { on: isLoFiPlaying, toggle: handleToggleLoFi };

  useEffect(() => { setSharedSongs(enhanceAlbumsWithDefaults(vinylAlbums)); }, [vinylAlbums]);
  useEffect(() => {
    loadDeviceSongs();
    setOnMusicStart(() => { if (lofi.current.on) lofi.current.toggle(); });
    return () => { if (isPlaying()) stop(); };
  }, []);
  // The same song at the same moment on both phones
  useEffect(() => {
    if (!hasPartner) return undefined;
    sharedNow(); // starts measuring the clock both phones share
    connectPartner({ now: sharedNow, send: (board) => broadcastGameEvent(room, 'music', { type: 'PULSE', senderId: myId, board }).catch(() => {}) });
    const leave = subscribeToGameEvents(room, 'music', (event) => { if (event?.board) hearPartner(event.board, String(event.senderId) === myId); });
    return () => { leave?.(); connectPartner(null); };
  }, [hasPartner, room, myId]);
  // Only one thing plays at a time
  useEffect(() => { if (isLoFiPlaying) stop(); }, [isLoFiPlaying]);

  const addSong = (song) => {
    if (!vinylAlbums.some(s => s.id === song.id)) {
      updateVinylAlbums([{ ...song, addedBy: currentUser?.name || 'You', addedAt: Date.now() }, ...vinylAlbums], 'ADD', song.title);
    }
    closePanel();
  };

  return (
    <>
      {music.panel === 'player' && <PlayerSheet />}
      <ErrorBoundary resetKey={music.panel}>
        <Suspense fallback={null}>
          {music.panel === 'lyrics' && <LyricsView />}
          {addWasOpened.current && <AddSongAlbumModal isOpen={music.panel === 'add'} onClose={closePanel} onAddSong={addSong} existingIds={music.shared.map(s => s.id)} />}
        </Suspense>
      </ErrorBoundary>
    </>
  );
}
