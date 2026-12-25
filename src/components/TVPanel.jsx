import React, { useState } from 'react';
import { X, Music, Maximize2, SkipForward } from 'lucide-react';
import { CURATED_YOUTUBE_PRESETS } from '../utils/youtubeSyncService';
import '../styles/settings.css';
import '../styles/room-editor.css';

const videos = CURATED_YOUTUBE_PRESETS.filter((v, i, all) => all.findIndex((o) => o.id === v.id) === i);
const plain = (title) => title.replace(/\p{Extended_Pictographic}|\uFE0F/gu, '').replace(/\s+/g, ' ').trim();

/** Everything the TV in the room can do: your music, a video for both of you, sound, and how the TV looks */
export default function TVPanel({ on, onPower, song, showsMusic, onMusic, video, onVideo, onLink, muted, volume, onVolume, onNext, onFullScreen, small, onSmall, isRetro, onStyle, onClose }) {
  const [link, setLink] = useState('');
  const [linkError, setLinkError] = useState('');
  const sound = muted ? 0 : volume;

  const playLink = (e) => {
    e.preventDefault();
    if (onLink(link.trim())) { setLink(''); setLinkError(''); } else setLinkError('That is not a YouTube link. Copy it from the address bar or from Share.');
  };

  return (
    <dialog className="room-editor tv-panel" aria-label="TV" ref={(el) => { if (el && !el.open) el.showModal(); }} onClose={onClose} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="room-editor-body">
        <header>
          <h2>TV</h2>
          <button type="button" className="room-tool" aria-label="Close" onClick={onClose}><X size={18} aria-hidden="true" /></button>
          <label className="settings-check"><input type="checkbox" role="switch" checked={on} onChange={onPower} /><span>{on ? 'On' : 'Off'}</span></label>
        </header>
        <div className="room-editor-scroll">
          {on && <>
            <button type="button" className="tv-choice" aria-pressed={showsMusic} disabled={!song} onClick={onMusic}>
              <span className="tv-choice-icon"><Music size={22} aria-hidden="true" /></span>
              <span><strong>My music</strong><small>{song ? `The video of ${song.title}` : 'Add a song on Home first'}</small></span>
            </button>

            {!showsMusic && (
              <div className="tv-now">
                <p>Now on: <strong>{plain(video.title || 'Your video')}</strong></p>
                <label className="tv-sound">Sound <input type="range" min="0" max="100" value={sound} aria-valuetext={sound ? `${sound}%` : 'Off'} onChange={(e) => onVolume(Number(e.target.value))} /></label>
                <div className="room-choice">
                  <button type="button" onClick={onNext}><SkipForward size={16} aria-hidden="true" /> Next video</button>
                  <button type="button" onClick={onFullScreen}><Maximize2 size={16} aria-hidden="true" /> Big screen</button>
                  <button type="button" aria-pressed={small} onClick={onSmall}>Keep in a corner</button>
                </div>
              </div>
            )}

            <form className="tv-link" onSubmit={playLink}>
              <label htmlFor="tv-link">Play a YouTube link</label>
              <div><input id="tv-link" type="text" inputMode="url" placeholder="Paste it here" value={link} aria-invalid={Boolean(linkError)} aria-describedby="tv-link-error" onChange={(e) => { setLink(e.target.value); setLinkError(''); }} /><button type="submit" className="room-btn is-main" disabled={!link.trim()}>Play</button></div>
              <p id="tv-link-error" role="alert">{linkError}</p>
            </form>

            <section aria-labelledby="tv-pick">
              <h3 id="tv-pick">Or pick something for the two of you</h3>
              <div className="tv-list">
                {videos.map((v) => (
                  <button key={v.id} type="button" className="tv-choice" aria-pressed={!showsMusic && video?.videoId === v.id} onClick={() => onVideo(v)}>
                    <img src={`https://i.ytimg.com/vi/${v.id}/default.jpg`} alt="" loading="lazy" width="80" height="60" />
                    <span><strong>{plain(v.title)}</strong><small>{v.duration}</small></span>
                  </button>
                ))}
              </div>
            </section>
          </>}

          <div className="room-choice" role="group" aria-label="How the TV looks">
            <button type="button" aria-pressed={!isRetro} onClick={() => onStyle('tv_modern')}>Flat TV</button>
            <button type="button" aria-pressed={isRetro} onClick={() => onStyle('tv_retro')}>Old wooden TV</button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
