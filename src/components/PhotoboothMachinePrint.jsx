import React, { useRef, useState } from 'react';
import { Download, BookmarkCheck, RotateCcw, Maximize2, X, ZoomIn, ZoomOut } from 'lucide-react';
import { playPopSound } from '../utils/soundEffects';
import { saveMediaToGallery } from '../utils/photoboothGalleryExport';
import { exportFullMotionPhotoStrip } from '../utils/photoboothMotionExporter';
import MotionPhotoStrip from './MotionPhotoStrip';
import FramePicker from './FramePicker';

const FILTERS = [
  { id: 'color', label: 'Colour' },
  { id: 'bw', label: 'Black & white' },
  { id: 'vintage', label: 'Vintage' },
  { id: 'warm', label: 'Warm' },
  { id: 'soft_pink', label: 'Soft pink' }
];

export function FilterPicker({ value, onSelect }) {
  return (
    <fieldset className="frame-group">
      <legend>Photo filter</legend>
      <div className="filter-row">
        {FILTERS.map(f => (
          <button key={f.id} type="button" className="home-btn" aria-pressed={value === f.id} onClick={() => onSelect(f.id)}>
            {f.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/** The last step: the strip slides out, then one big Save button. */
export default function PhotoboothMachinePrint({
  photoUrl,
  shots = [],
  caption = '',
  isPrinting,
  printProgress,
  onSkipPrint,
  onReprint,
  onDownload,
  downloadSuccess,
  onSaveToMemories,
  savedSuccess,
  selectedLayout,
  frameColorConfig,
  onSelectFrameColor,
  currentUser,
  partner,
  photoFilter = 'color',
  onChangeFilter,
  placedStickers = [],
  onUpdateStickers,
  onStartOver
}) {
  const viewerRef = useRef(null);
  const [zoomed, setZoomed] = useState(false);
  const [showMotion, setShowMotion] = useState(false);
  const [saving, setSaving] = useState(null); // 'jpg' | 'png' | 'video' | 'gif'
  const [saveError, setSaveError] = useState('');

  const isDone = !isPrinting && printProgress >= 100;
  const hasMotion = shots.some(s => s.motionUrl || s.motionBlob);
  const wide = selectedLayout.canvasWidth > 2400;

  const save = async (kind) => {
    setSaving(kind);
    setSaveError('');
    try {
      if (kind === 'jpg' || kind === 'png') {
        await onDownload(kind);
      } else {
        playPopSound();
        const res = await exportFullMotionPhotoStrip({
          shots, selectedLayout, frameColorConfig, currentUser, partner, caption, photoFilter, placedStickers, format: kind
        });
        await saveMediaToGallery({
          blob: res.blob,
          fileName: `Lovi_Photobooth_${selectedLayout.id}_${Date.now()}.${res.extension}`,
          title: 'Lovi photobooth strip',
          mimeType: res.mimeType
        });
      }
    } catch (err) {
      console.warn('[Photobooth] save failed:', err);
      setSaveError('That didn’t save. Please try again.');
    } finally {
      setSaving(null);
    }
  };

  const status = saveError
    || (saving === 'video' || saving === 'gif' ? 'Making your video, this takes a few seconds…' : '')
    || (saving ? 'Saving…' : '')
    || (downloadSuccess ? 'Photo saved to this device.' : '')
    || (savedSuccess ? `Saved to your album. ${partner?.name || 'Your partner'} can see it too.` : '');

  return (
    <section className="strip-step" aria-labelledby="print-step-title">
      <div className="strip-stage">
        <div className="print-slot" aria-hidden="true" />
        <div className="print-feed" style={{ maxWidth: wide ? 380 : 250 }}>
          <div style={{ transform: `translateY(${isPrinting ? printProgress - 100 : 0}%)` }}>
            {shots.length > 0 ? (
              <MotionPhotoStrip
                shots={shots}
                motion={showMotion}
                selectedLayout={selectedLayout}
                frameColorConfig={frameColorConfig}
                currentUser={currentUser}
                partner={partner}
                caption={caption}
                photoFilter={photoFilter}
                placedStickers={placedStickers}
                onUpdateStickers={isDone ? onUpdateStickers : null}
                width={wide ? 380 : 250}
              />
            ) : photoUrl ? (
              <img className="strip-canvas" src={photoUrl} alt="Your photo strip" />
            ) : (
              <p className="strip-note">Developing your strip…</p>
            )}
          </div>
        </div>
      </div>

      <div className="strip-panel">
        <h2 id="print-step-title" className="strip-title">{isPrinting ? 'Printing…' : 'Your strip is ready'}</h2>

        {isPrinting ? (
          <div className="strip-actions">
            <button type="button" className="home-btn" onClick={onSkipPrint}>Skip the wait</button>
          </div>
        ) : (
          <>
            <button type="button" className="home-btn home-btn-primary strip-save" onClick={() => save('jpg')} disabled={!photoUrl || !!saving}>
              <Download size={19} aria-hidden="true" /> Save photo
            </button>
            <div className="strip-actions">
              <button type="button" className="home-btn" onClick={() => { setZoomed(false); viewerRef.current?.showModal(); }} disabled={!photoUrl}>
                <Maximize2 size={15} aria-hidden="true" /> View full size
              </button>
              <button type="button" className="home-btn" onClick={onSaveToMemories} disabled={!photoUrl}>
                <BookmarkCheck size={16} aria-hidden="true" /> Add to our album
              </button>
            </div>
            <p className="strip-note" role="status">{status}</p>

            {shots.length > 0 && (
              <>
                <FramePicker layout={selectedLayout} value={frameColorConfig.id} onSelect={onSelectFrameColor} />
                <FilterPicker value={photoFilter} onSelect={onChangeFilter} />
              </>
            )}

            <details className="strip-more">
              <summary>More ways to save</summary>
              <div className="strip-actions">
                {shots.length > 0 && <button type="button" className="home-btn" onClick={() => save('png')} disabled={!!saving}>PNG (largest file)</button>}
                {hasMotion && (
                  <>
                    <button type="button" className="home-btn" onClick={() => save('video')} disabled={!!saving}>Moving strip (video)</button>
                    <button type="button" className="home-btn" onClick={() => save('gif')} disabled={!!saving}>Moving strip (GIF)</button>
                    <button type="button" className="home-btn" aria-pressed={showMotion} onClick={() => setShowMotion(m => !m)}>Play the movement</button>
                  </>
                )}
              </div>
            </details>

            <div className="strip-actions">
              <button type="button" className="home-btn" onClick={onReprint}>Print again</button>
              <button type="button" className="home-btn" onClick={onStartOver}>
                <RotateCcw size={15} aria-hidden="true" /> New strip
              </button>
            </div>
          </>
        )}
      </div>

      {/* Shows the exact file that gets saved */}
      <dialog ref={viewerRef} className="strip-viewer" aria-label="Your strip, full size" onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
        <div className="strip-viewer-bar">
          <button type="button" className="home-btn" onClick={() => setZoomed(z => !z)}>
            {zoomed ? <ZoomOut size={16} aria-hidden="true" /> : <ZoomIn size={16} aria-hidden="true" />} {zoomed ? 'Fit to screen' : 'Zoom in'}
          </button>
          <button type="button" className="home-btn home-btn-primary" onClick={() => save('jpg')} disabled={!!saving}>
            <Download size={16} aria-hidden="true" /> Save photo
          </button>
          <button type="button" className="home-btn" onClick={() => viewerRef.current?.close()} aria-label="Close">
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        <div className={`strip-viewer-photo ${zoomed ? 'is-zoomed' : ''}`}>
          {photoUrl && <img src={photoUrl} alt="Your photo strip" onClick={() => setZoomed(z => !z)} />}
        </div>
      </dialog>
    </section>
  );
}
