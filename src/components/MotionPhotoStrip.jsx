import React, { useRef } from 'react';
import { stripGeometry, PHOTO_FILTERS } from '../utils/photoboothStrip';
import StripCanvas from './StripCanvas';
import { PhotoboothStickerOverlay } from './PhotoboothStickers';

/**
 * The strip on screen: the same drawing as the download, stickers on top, and (with `motion`) each cut's video.
 */
export default function MotionPhotoStrip({
  shots = [],
  selectedLayout,
  frameColorConfig,
  currentUser,
  partner,
  caption,
  photoFilter = 'color',
  placedStickers = [],
  onUpdateStickers = null,
  motion = true,
  width = 260
}) {
  const boxRef = useRef(null);
  const g = stripGeometry(selectedLayout, frameColorConfig);
  const strip = { layout: selectedLayout, frame: frameColorConfig, currentUser, partner, caption, width };

  // Each video holds both people, so it covers the whole cut (both slots of a side-by-side print)
  const clips = motion ? shots.slice(0, selectedLayout.cutsCount).map((s, i) => {
    const cut = g.slots.filter(slot => slot.shot === i);
    const last = cut[cut.length - 1];
    return s?.motionUrl && last && { url: s.motionUrl, x: cut[0].x, y: cut[0].y, w: last.x + last.w - cut[0].x, h: last.h };
  }).filter(Boolean) : [];
  const pct = (n, of) => `${(n / of) * 100}%`;

  return (
    <div ref={boxRef} className="strip-view" style={{ maxWidth: width, '--strip-ratio': g.W / g.H }}>
      <StripCanvas {...strip} shots={shots} filter={photoFilter} label={`Photo strip, ${frameColorConfig.name} frame`} />
      {clips.map(c => (
        <video
          key={c.url}
          src={c.url}
          autoPlay
          loop
          muted
          playsInline
          className="strip-clip"
          style={{
            left: pct(c.x, g.W), top: pct(c.y, g.H), width: pct(c.w, g.W), height: pct(c.h, g.H),
            filter: PHOTO_FILTERS[photoFilter] || 'none', backgroundColor: frameColorConfig.bg
          }}
        />
      ))}
      {clips.length > 0 && <div className="strip-art"><StripCanvas {...strip} overlayOnly /></div>}
      <PhotoboothStickerOverlay
        stickers={placedStickers}
        onUpdateStickers={onUpdateStickers}
        containerRef={boxRef}
        currentUser={currentUser}
        partner={partner}
        readOnly={!onUpdateStickers}
      />
    </div>
  );
}
