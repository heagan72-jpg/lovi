import React, { useState, useEffect, useRef } from 'react';
import { 
  Search, 
  Plus, 
  Check, 
  Play, 
  Pause, 
  X, 
  Music, 
  Sparkles, 
  Loader2 
} from 'lucide-react';
import { searchOnlineSongs, searchYouTubeSongs, mergeSongs, resolveSongYouTubeId } from '../utils/vinylAlbumsHelper';
import { extractYouTubeId } from '../utils/youtubeSyncService';
import { stop } from '../utils/musicPlayer';
import { playPopSound, playCelebrateSound } from '../utils/soundEffects';

export default function AddSongAlbumModal({
  isOpen,
  onClose,
  onAddSong,
  existingIds = []
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [previewTrackId, setPreviewTrackId] = useState(null);
  const [resolvingSongId, setResolvingSongId] = useState(null);

  const [activeTab, setActiveTab] = useState('search');
  const [customTitle, setCustomTitle] = useState('');
  const [customArtist, setCustomArtist] = useState('');
  const [customAudioUrl, setCustomAudioUrl] = useState('');
  const [customCoverUrl, setCustomCoverUrl] = useState('');
  const [customDuration, setCustomDuration] = useState('3:15');

  const previewAudioRef = useRef(null);
  const searchTimeoutRef = useRef(null);
  const searchIdRef = useRef(0); // only the newest search may fill the list
  const [youTubeFailed, setYouTubeFailed] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 80);
      // Preload popular romantic suggestions if empty
      if (!query) {
        setIsLoading(true);
        const id = ++searchIdRef.current;
        searchOnlineSongs('Laufey Lover').then(res => {
          if (id !== searchIdRef.current) return;
          setResults(res.slice(0, 10));
          setIsLoading(false);
        });
      }
    } else {
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
        previewAudioRef.current.src = '';
      }
      setPreviewTrackId(null);
    }
  }, [isOpen]);

  const handleAddCustomSong = (e) => {
    e.preventDefault();
    if (!customTitle.trim()) return;
    playCelebrateSound();

    let durationSec = 195;
    if (customDuration.includes(':')) {
      const [m, s] = customDuration.split(':');
      durationSec = (parseInt(m, 10) || 0) * 60 + (parseInt(s, 10) || 0);
    } else if (!isNaN(Number(customDuration))) {
      durationSec = Number(customDuration);
    }

    const trimmedUrl = customAudioUrl.trim();
    const ytMatch = extractYouTubeId(trimmedUrl);
    const isYt = Boolean(ytMatch);

    const newSong = {
      id: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: customTitle.trim(),
      subtitle: customArtist.trim() || 'Custom Artist',
      album: 'Special Single',
      src: customCoverUrl.trim() || (isYt ? `https://img.youtube.com/vi/${ytMatch}/hqdefault.jpg` : 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&auto=format&fit=crop&q=80'),
      previewUrl: isYt ? '' : trimmedUrl,
      fullAudioUrl: isYt ? '' : trimmedUrl,
      youtubeId: isYt ? ytMatch : undefined,
      duration: durationSec,
      durationMs: durationSec * 1000
    };
    onAddSong(newSong);
  };

  // Debounced search
  const handleQueryChange = (e) => {
    const val = e.target.value;
    setQuery(val);

    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    const id = ++searchIdRef.current;
    setYouTubeFailed(false);
    if (!val.trim()) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    searchTimeoutRef.current = setTimeout(async () => {
      const videos = searchYouTubeSongs(val).catch(() => null);
      const store = (await searchOnlineSongs(val)).slice(0, 10); // short enough to reach the YouTube songs on a phone
      if (id !== searchIdRef.current) return;
      setResults(store);
      const more = await videos;
      if (id !== searchIdRef.current) return;
      setResults(mergeSongs(store, more || []));
      setYouTubeFailed(!more);
      setIsLoading(false);
    }, 500);
  };

  const handleTogglePreview = (song, e) => {
    e.stopPropagation();
    playPopSound();

    if (previewTrackId === song.id) {
      // Pause
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
      }
      setPreviewTrackId(null);
    } else {
      stop();
      if (!previewAudioRef.current) {
        previewAudioRef.current = new Audio();
      }
      previewAudioRef.current.src = song.previewUrl;
      previewAudioRef.current.volume = 0.7;
      previewAudioRef.current.play()
        .then(() => {
          setPreviewTrackId(song.id);
        })
        .catch(() => {
          setPreviewTrackId(null);
        });
    }
  };

  const handleAddSong = async (song) => {
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      previewAudioRef.current.currentTime = 0;
      previewAudioRef.current.src = '';
    }
    setPreviewTrackId(null);
    setResolvingSongId(song.id);
    playCelebrateSound();

    let songToAdd = { ...song };
    if (!songToAdd.youtubeId) {
      try {
        const ytId = await resolveSongYouTubeId(song.subtitle, song.title, song.duration);
        if (ytId) {
          songToAdd.youtubeId = ytId;
        }
      } catch (err) {
        console.warn('Auto resolve error:', err);
      }
    }

    setResolvingSongId(null);
    onAddSong(songToAdd);
  };

  if (!isOpen) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.75)',
        backdropFilter: 'blur(8px)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
        animation: 'fadeIn 0.2s ease'
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '560px',
          maxHeight: '85vh',
          backgroundColor: 'var(--bg-card, #FFFFFF)',
          borderRadius: '20px',
          border: '2px solid var(--border-subtle, #232B2B)',
          boxShadow: '0 24px 50px rgba(0,0,0,0.35), 4px 6px 0 var(--border-subtle, #232B2B)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          animation: 'scaleUp 0.22s cubic-bezier(0.16, 1, 0.3, 1)'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div
          style={{
            padding: '1.1rem 1.35rem 0.95rem',
            borderBottom: '1.5px solid var(--border-subtle, #232B2B)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: 'var(--bg-card-subtle, #FAF8F5)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <div>
              <div style={{ fontSize: '0.98rem', fontWeight: 800, color: 'var(--text-main, #231E1C)' }}>
                Add a song
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted, #786B63)' }}>
                It appears in both your playlists
              </div>
            </div>
          </div>

          <button
            type="button"
            aria-label="Close"
            onClick={() => { playPopSound(); onClose(); }}
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--text-muted)',
              padding: '6px',
              borderRadius: '8px'
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Tab Switcher */}
        <div style={{ display: 'flex', borderBottom: '1px solid var(--border-subtle, #E4DCD3)', padding: '0 1.35rem', backgroundColor: 'var(--bg-card-subtle, #FAF8F5)' }}>
          <button
            type="button"
            onClick={() => { playPopSound(); setActiveTab('search'); }}
            style={{
              padding: '0.6rem 1rem',
              fontSize: '0.8rem',
              fontWeight: 700,
              background: 'transparent',
              border: 'none',
              borderBottom: activeTab === 'search' ? '2.5px solid var(--color-accent)' : '2.5px solid transparent',
              color: activeTab === 'search' ? 'var(--color-accent)' : 'var(--text-muted)',
              cursor: 'pointer'
            }}
          >
            Search
          </button>
          <button
            type="button"
            onClick={() => { playPopSound(); setActiveTab('custom'); }}
            style={{
              padding: '0.6rem 1rem',
              fontSize: '0.8rem',
              fontWeight: 700,
              background: 'transparent',
              border: 'none',
              borderBottom: activeTab === 'custom' ? '2.5px solid var(--color-accent)' : '2.5px solid transparent',
              color: activeTab === 'custom' ? 'var(--color-accent)' : 'var(--text-muted)',
              cursor: 'pointer'
            }}
          >
            Paste a link
          </button>
        </div>

        {activeTab === 'custom' ? (
          /* Custom Full Song Form */
          <form
            onSubmit={handleAddCustomSong}
            style={{
              padding: '1.25rem 1.35rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.85rem',
              overflowY: 'auto'
            }}
          >
            <div>
              <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>
                Song title
              </label>
              <input
                type="text"
                required
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="e.g. Can't Help Falling in Love"
                style={{
                  width: '100%',
                  padding: '0.55rem 0.75rem',
                  borderRadius: '10px',
                  border: '1.5px solid var(--border-subtle, #D8D0C5)',
                  backgroundColor: 'var(--bg-card-subtle, #FAF8F5)',
                  fontSize: '0.85rem',
                  color: 'var(--text-main)',
                  outline: 'none'
                }}
              />
            </div>

            <div>
              <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>
                Artist (optional)
              </label>
              <input
                type="text"
                value={customArtist}
                onChange={(e) => setCustomArtist(e.target.value)}
                placeholder="e.g. Elvis Presley"
                style={{
                  width: '100%',
                  padding: '0.55rem 0.75rem',
                  borderRadius: '10px',
                  border: '1.5px solid var(--border-subtle, #D8D0C5)',
                  backgroundColor: 'var(--bg-card-subtle, #FAF8F5)',
                  fontSize: '0.85rem',
                  color: 'var(--text-main)',
                  outline: 'none'
                }}
              />
            </div>

            <div>
              <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>
                YouTube or audio file link
              </label>
              <input
                type="url"
                required
                value={customAudioUrl}
                onChange={(e) => setCustomAudioUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                style={{
                  width: '100%',
                  padding: '0.55rem 0.75rem',
                  borderRadius: '10px',
                  border: '1.5px solid var(--border-subtle, #D8D0C5)',
                  backgroundColor: 'var(--bg-card-subtle, #FAF8F5)',
                  fontSize: '0.85rem',
                  color: 'var(--text-main)',
                  outline: 'none'
                }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>
                  Length (minutes:seconds)
                </label>
                <input
                  type="text"
                  value={customDuration}
                  onChange={(e) => setCustomDuration(e.target.value)}
                  placeholder="3:15"
                  style={{
                    width: '100%',
                    padding: '0.55rem 0.75rem',
                    borderRadius: '10px',
                    border: '1.5px solid var(--border-subtle, #D8D0C5)',
                    backgroundColor: 'var(--bg-card-subtle, #FAF8F5)',
                    fontSize: '0.85rem',
                    color: 'var(--text-main)',
                    outline: 'none'
                  }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>
                  Cover picture link (optional)
                </label>
                <input
                  type="url"
                  value={customCoverUrl}
                  onChange={(e) => setCustomCoverUrl(e.target.value)}
                  placeholder="https://... cover image"
                  style={{
                    width: '100%',
                    padding: '0.55rem 0.75rem',
                    borderRadius: '10px',
                    border: '1.5px solid var(--border-subtle, #D8D0C5)',
                    backgroundColor: 'var(--bg-card-subtle, #FAF8F5)',
                    fontSize: '0.85rem',
                    color: 'var(--text-main)',
                    outline: 'none'
                  }}
                />
              </div>
            </div>

            <button
              type="submit"
              className="retro-btn primary"
              style={{
                marginTop: '0.5rem',
                padding: '0.65rem 1rem',
                fontSize: '0.85rem',
                fontWeight: 800,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.45rem',
                borderRadius: '12px'
              }}
            >
              <Plus size={16} />
              <span>Add song</span>
            </button>
          </form>
        ) : (
          <>
            {/* Search Bar */}
            <div style={{ padding: '0.95rem 1.35rem 0.65rem' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.65rem',
                  backgroundColor: 'var(--bg-card-subtle, #FAF8F5)',
                  border: '1.5px solid var(--border-subtle, #D8D0C5)',
                  borderRadius: '12px',
                  padding: '0.55rem 0.85rem'
                }}
              >
                <Search size={16} color="var(--text-muted)" />
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={handleQueryChange}
                  placeholder="Song name or artist"
                  style={{
                    flex: 1,
                    border: 'none',
                    background: 'transparent',
                    outline: 'none',
                    fontSize: '0.85rem',
                    color: 'var(--text-main)'
                  }}
                />
                {isLoading && <Loader2 size={16} className="animate-spin" color="var(--primary)" />}
              </div>
            </div>

        {/* Results List */}
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '0.5rem 1.35rem 1.25rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.65rem'
          }}
        >
          {results.length === 0 && !isLoading ? (
            <div
              style={{
                textAlign: 'center',
                padding: '2.5rem 1rem',
                color: 'var(--text-muted)',
                fontSize: '0.85rem'
              }}
            >
              <Music size={32} style={{ margin: '0 auto 0.65rem', opacity: 0.4 }} />
              <div>{youTubeFailed ? 'The search did not answer. Check your connection and try again.' : 'No songs found. Try the song name together with the artist.'}</div>
            </div>
          ) : (
            results.map((song, i) => {
              const isAdded = existingIds.includes(song.id);
              const isPlayingThis = previewTrackId === song.id;

              return (
                <React.Fragment key={song.id}>
                {song.fromYouTube && !results[i - 1]?.fromYouTube && (
                  <h3 style={{ margin: i ? '0.6rem 0 0' : 0, fontSize: '0.9rem', color: 'var(--text-main)' }}>More from YouTube: covers, live versions and other artists</h3>
                )}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.65rem 0.85rem',
                    borderRadius: '14px',
                    backgroundColor: isPlayingThis ? 'var(--color-accent-soft)' : 'var(--bg-card-subtle, #FAF8F5)',
                    border: `1.5px solid ${isPlayingThis ? 'var(--color-accent)' : 'var(--border-subtle, #E4DCD3)'}`,
                    transition: 'all 0.18s ease'
                  }}
                >
                  {/* Left: Album Cover + Song Info */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: 0, flex: 1 }}>
                    <div
                      style={{
                        position: 'relative',
                        width: '46px',
                        height: '46px',
                        borderRadius: '8px',
                        overflow: 'hidden',
                        boxShadow: '0 2px 6px rgba(0,0,0,0.15)',
                        flexShrink: 0,
                        backgroundColor: '#1E293B'
                      }}
                    >
                      <img
                        src={song.src}
                        alt=""
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        crossOrigin="anonymous"
                      />
                      {song.previewUrl && (
                        <button
                          type="button"
                          onClick={(e) => handleTogglePreview(song, e)}
                          style={{
                            position: 'absolute',
                            inset: 0,
                            background: isPlayingThis ? 'rgba(225, 29, 72, 0.65)' : 'rgba(0,0,0,0.3)',
                            border: 'none',
                            color: '#FFFFFF',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer'
                          }}
                          aria-label={isPlayingThis ? 'Stop preview' : `Preview ${song.title}`}
                        >
                          {isPlayingThis ? <Pause size={16} /> : <Play size={16} style={{ marginLeft: '1px' }} />}
                        </button>
                      )}
                    </div>

                    <div style={{ minWidth: 0, flex: 1, paddingRight: '0.5rem' }}>
                      <div
                        style={{
                          fontSize: '0.86rem',
                          fontWeight: 700,
                          color: 'var(--text-main, #231E1C)',
                          overflow: 'hidden',
                          display: '-webkit-box',
                          WebkitBoxOrient: 'vertical',
                          WebkitLineClamp: 2
                        }}
                        title={song.title}
                      >
                        {song.title}
                      </div>
                      <div
                        style={{
                          fontSize: '0.75rem',
                          color: 'var(--text-muted, #786B63)',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          marginTop: '1px'
                        }}
                      >
                        {song.subtitle} {song.album && `• ${song.album}`}
                      </div>
                    </div>
                  </div>

                  {/* Right: Add to Shelf Button */}
                  <button
                    type="button"
                    disabled={isAdded || resolvingSongId === song.id}
                    onClick={() => handleAddSong(song)}
                    className="retro-btn"
                    style={{
                      padding: '0.35rem 0.75rem',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      gap: '0.35rem',
                      borderRadius: '8px',
                      backgroundColor: isAdded ? 'var(--color-paper-3)' : 'var(--color-accent)',
                      color: isAdded ? 'var(--color-ink-2)' : 'var(--color-accent-ink)',
                      borderColor: 'transparent',
                      minHeight: '40px',
                      cursor: isAdded || resolvingSongId === song.id ? 'default' : 'pointer',
                      flexShrink: 0
                    }}
                  >
                    {isAdded ? (
                      <>
                        <Check size={13} />
                        <span>Added</span>
                      </>
                    ) : resolvingSongId === song.id ? (
                      <>
                        <Loader2 size={13} className="animate-spin" />
                        <span>Adding</span>
                      </>
                    ) : (
                      <>
                        <Plus size={13} />
                        <span>Add</span>
                      </>
                    )}
                  </button>
                </div>
                </React.Fragment>
              );
            })
          )}
          {youTubeFailed && results.length > 0 && !isLoading && (
            <p role="status" style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>YouTube did not answer, so some songs may be missing. Try again in a few minutes.</p>
          )}
        </div>
        </>
        )}
      </div>
    </div>
  );
}
