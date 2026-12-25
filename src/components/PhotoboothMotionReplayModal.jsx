import React, { useState, useEffect, useRef } from 'react';
import { 
  Play, 
  Pause, 
  RotateCcw, 
  Download, 
  BookmarkCheck, 
  Volume2, 
  VolumeX, 
  Sparkles, 
  Video, 
  Image as ImageIcon,
  CheckCircle2,
  Film,
  X
} from 'lucide-react';
import { playPopSound, playCelebrateSound } from '../utils/soundEffects';
import MotionPhotoStrip from './MotionPhotoStrip';
import { downloadMotionBlob } from '../utils/photoboothShotRecorder';
import { saveMediaToGallery, createAnimatedGifFromFrames, detectBlobExtension } from '../utils/photoboothGalleryExport';

export default function PhotoboothMotionReplayModal({
  isOpen,
  onClose,
  replayData,
  shots = [],
  caption = '',
  photoFilter = 'color',
  developedPhotoUrl,
  frameColorConfig,
  selectedLayout,
  currentUser,
  partner,
  onSaveToMemories,
  savedSuccess
}) {
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [progress, setProgress] = useState(0);
  const [currentFrameIdx, setCurrentFrameIdx] = useState(0);
  const [downloadSuccess, setDownloadSuccess] = useState(false);

  const videoRef = useRef(null);

  // If using frame sequence fallback
  useEffect(() => {
    if (replayData?.type === 'frames' && replayData.frames?.length > 0 && isPlaying) {
      const interval = setInterval(() => {
        setCurrentFrameIdx(prev => (prev + 1) % replayData.frames.length);
      }, 140);
      return () => clearInterval(interval);
    }
  }, [replayData, isPlaying]);

  const handleTogglePlay = () => {
    playPopSound();
    if (replayData?.type === 'video' && videoRef.current) {
      if (videoRef.current.paused) {
        videoRef.current.play();
        setIsPlaying(true);
      } else {
        videoRef.current.pause();
        setIsPlaying(false);
      }
    } else {
      setIsPlaying(prev => !prev);
    }
  };

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      const current = videoRef.current.currentTime;
      const duration = videoRef.current.duration || 1;
      setProgress((current / duration) * 100);
    }
  };

  const [isExporting, setIsExporting] = useState(false);

  const handleDownloadVideo = async (format = 'video') => {
    playPopSound();
    if (!replayData) return;
    setIsExporting(true);

    try {
      if (format === 'gif') {
        const frames = replayData.frames || shots.flatMap(s => s.motionFrames || []);
        if (frames.length > 0) {
          const gifBlob = await createAnimatedGifFromFrames(frames, { width: 360, height: 480, delayMs: 120, maxFrames: 24 });
          const res = await saveMediaToGallery({
            blob: gifBlob,
            fileName: `Lovi_Motion_Replay_${Date.now()}.gif`,
            title: 'Lovi Photobooth Motion Loop',
            text: 'Save looping photobooth GIF to your Photos / Gallery 🎞️',
            mimeType: 'image/gif'
          });
          if (res.success) {
            setDownloadSuccess(true);
            setTimeout(() => setDownloadSuccess(false), 4000);
          }
          return;
        }
      }

      if (replayData.blob) {
        const ext = detectBlobExtension(replayData.blob, 'mp4');
        const res = await saveMediaToGallery({
          blob: replayData.blob,
          fileName: `Lovi_Photobooth_Motion_${Date.now()}.${ext}`,
          title: 'Lovi Photobooth Motion Video',
          text: 'Save motion replay video directly to Photos / Gallery 🎬',
          mimeType: replayData.blob.type || (ext === 'mp4' ? 'video/mp4' : 'video/webm')
        });
        if (res.success) {
          setDownloadSuccess(true);
          setTimeout(() => setDownloadSuccess(false), 4000);
        }
      } else if (replayData.url) {
        const a = document.createElement('a');
        a.href = replayData.url;
        a.download = `Lovi_Photobooth_Motion_${Date.now()}.mp4`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setDownloadSuccess(true);
        setTimeout(() => setDownloadSuccess(false), 4000);
      } else if (replayData.frames && replayData.frames.length > 0) {
        const res = await saveMediaToGallery({
          dataUrl: replayData.frames[0],
          fileName: `Lovi_Photobooth_Frame_${Date.now()}.jpg`,
          title: 'Lovi Photobooth Frame',
          mimeType: 'image/jpeg'
        });
        if (res.success) {
          setDownloadSuccess(true);
          setTimeout(() => setDownloadSuccess(false), 4000);
        }
      }
    } catch (err) {
      console.warn('[PhotoboothMotionReplayModal] Download notice:', err);
    } finally {
      setIsExporting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div 
      className="modal-overlay"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.88)',
        backdropFilter: 'blur(10px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        padding: '1.25rem'
      }}
    >
      <div 
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '820px',
          maxHeight: '94vh',
          backgroundColor: '#0F172A',
          color: '#F8FAFC',
          borderRadius: '24px',
          border: '2px solid #334155',
          boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.75), 0 0 35px rgba(224, 122, 95, 0.2)',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          position: 'relative'
        }}
      >
        {/* Header */}
        <div 
          style={{
            padding: '1.1rem 1.5rem',
            borderBottom: '1px solid #1E293B',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'linear-gradient(to right, #0F172A, #1E293B)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div 
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '12px',
                background: 'linear-gradient(135deg, #E07A5F, #F43F5E)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 12px rgba(224, 122, 95, 0.4)'
              }}
            >
              <Film size={20} color="#FFFFFF" />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#FFFFFF', margin: 0 }}>
                  Live Motion Video Replay
                </h3>
                <span 
                  style={{
                    fontSize: '0.68rem',
                    fontWeight: 700,
                    color: '#10B981',
                    background: 'rgba(16, 185, 129, 0.15)',
                    padding: '0.15rem 0.5rem',
                    borderRadius: '999px',
                    border: '1px solid rgba(16, 185, 129, 0.3)'
                  }}
                >
                  ✨ Life4Cuts Inspired
                </span>
              </div>
              <p style={{ fontSize: '0.76rem', color: '#94A3B8', margin: 0, marginTop: '0.15rem' }}>
                Behind-the-scenes motion replay of {currentUser?.name} & {partner?.name} doing the photobooth 🎬
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              background: 'rgba(255, 255, 255, 0.08)',
              border: '1px solid rgba(255, 255, 255, 0.15)',
              color: '#CBD5E1',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer'
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Video Player Display */}
        {/* Video Player / Motion Strip Display */}
        <div style={{ padding: '1.25rem 1.5rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
          
          {shots && shots.length > 0 ? (
            /* Selected Photo Frame with Live Motion Replay per User */
            <div 
              style={{
                display: 'flex',
                justifyContent: 'center',
                width: '100%',
                maxHeight: '68vh',
                overflowY: 'auto',
                padding: '0.5rem 0'
              }}
            >
              <MotionPhotoStrip
                shots={shots}
                selectedLayout={selectedLayout}
                frameColorConfig={frameColorConfig}
                currentUser={currentUser}
                partner={partner}
                caption={caption}
                photoFilter={photoFilter}
                width={300}
              />
            </div>
          ) : (
            <div 
              style={{
                position: 'relative',
                width: '100%',
                maxWidth: '680px',
                aspectRatio: '4 / 3',
                borderRadius: '16px',
                overflow: 'hidden',
                backgroundColor: '#000000',
                border: '2px solid #334155',
                boxShadow: '0 12px 32px rgba(0, 0, 0, 0.6)'
              }}
            >
              {replayData?.type === 'video' && replayData.url ? (
                <video
                  ref={videoRef}
                  src={replayData.url}
                  autoPlay
                  loop
                  muted={isMuted}
                  playsInline
                  onTimeUpdate={handleTimeUpdate}
                  style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                />
              ) : replayData?.frames && replayData.frames.length > 0 ? (
                <img 
                  src={replayData.frames[currentFrameIdx]} 
                  alt="Motion Replay Frame" 
                  style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                />
              ) : (
                <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#94A3B8' }}>
                  <Film size={48} style={{ opacity: 0.5, marginBottom: '0.5rem' }} />
                  <span>Motion Replay Processing...</span>
                </div>
              )}

              {/* Play / Pause Floating Overlay Control */}
              <div 
                onClick={handleTogglePlay}
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: isPlaying ? 'transparent' : 'rgba(0,0,0,0.4)',
                  cursor: 'pointer',
                  transition: 'background 0.2s ease'
                }}
              >
                {!isPlaying && (
                  <div 
                    style={{
                      width: '64px',
                      height: '64px',
                      borderRadius: '50%',
                      backgroundColor: 'rgba(224, 122, 95, 0.9)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: '0 8px 24px rgba(0,0,0,0.4)'
                    }}
                  >
                    <Play size={28} color="#FFFFFF" fill="#FFFFFF" style={{ marginLeft: '4px' }} />
                  </div>
                )}
              </div>

              {/* Video Progress Bar */}
              <div 
                style={{
                  position: 'absolute',
                  bottom: 0,
                  left: 0,
                  right: 0,
                  height: '4px',
                  backgroundColor: 'rgba(255, 255, 255, 0.2)'
                }}
              >
                <div 
                  style={{
                    height: '100%',
                    width: `${progress}%`,
                    backgroundColor: '#E07A5F',
                    transition: 'width 0.1s linear'
                  }}
                />
              </div>
            </div>
          )}

          {/* Action Toolbar */}
          <div 
            style={{
              width: '100%',
              maxWidth: '680px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: '#1E293B',
              padding: '0.75rem 1.25rem',
              borderRadius: '16px',
              border: '1px solid #334155',
              flexWrap: 'wrap',
              gap: '0.75rem'
            }}
          >
            {/* Play/Pause & Loop Toggle */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <button
                onClick={handleTogglePlay}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  background: '#334155',
                  border: 'none',
                  color: '#FFFFFF',
                  padding: '0.4rem 0.85rem',
                  borderRadius: '10px',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                {isPlaying ? <Pause size={14} /> : <Play size={14} fill="#FFFFFF" />}
                {isPlaying ? 'Pause' : 'Play'}
              </button>

              <span 
                style={{
                  fontSize: '0.72rem',
                  color: '#94A3B8',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.25rem'
                }}
              >
                <RotateCcw size={12} /> Auto-looping
              </span>
            </div>

            {/* Download & Save Buttons */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <div style={{ display: 'inline-flex', borderRadius: '12px', overflow: 'hidden', border: '1px solid #E07A5F', boxShadow: '0 3px 10px rgba(224, 122, 95, 0.35)' }}>
                <button
                  onClick={() => handleDownloadVideo('video')}
                  disabled={isExporting}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    background: 'linear-gradient(135deg, #E07A5F, #D2691E)',
                    border: 'none',
                    color: '#FFFFFF',
                    padding: '0.55rem 1.05rem',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                  title="Save live motion video directly into your phone Photos or device (.mp4)"
                >
                  <Download size={15} />
                  <span>{downloadSuccess ? 'Saved to Gallery! ✨' : isExporting ? 'Saving Video...' : 'Save Video (.mp4)'}</span>
                </button>
                <button
                  onClick={() => handleDownloadVideo('gif')}
                  disabled={isExporting}
                  style={{
                    padding: '0.55rem 0.65rem',
                    fontSize: '0.74rem',
                    fontWeight: 800,
                    background: '#C85A3F',
                    border: 'none',
                    borderLeft: '1px solid rgba(255,255,255,0.25)',
                    color: '#FFFFFF',
                    cursor: 'pointer'
                  }}
                  title="Save looping animated GIF photo directly to Camera Roll"
                >
                  GIF
                </button>
              </div>

              {onSaveToMemories && (
                <button
                  onClick={onSaveToMemories}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    background: '#334155',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    color: '#F1F5F9',
                    padding: '0.55rem 1.15rem',
                    borderRadius: '12px',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                  title="Save Replay & Photo Strip to Memories"
                >
                  <BookmarkCheck size={15} />
                  <span>Save to Album</span>
                </button>
              )}
            </div>
          </div>

          {/* Feedback Badges */}
          {downloadSuccess && (
            <div style={{ color: '#10B981', fontSize: '0.82rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <CheckCircle2 size={15} /> Video replay saved to your device downloads!
            </div>
          )}

          {savedSuccess && (
            <div style={{ color: '#10B981', fontSize: '0.82rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <CheckCircle2 size={15} /> Saved to both accounts! Replay video & strip are in your Couple Memories.
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
