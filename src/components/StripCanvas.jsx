import React, { useEffect, useRef, useState } from 'react';
import { drawStrip, drawStripOverlay, loadStripImages, stripFontsReady } from '../utils/photoboothStrip';

/** A strip drawn on screen by the same code that makes the download. `width` is its largest CSS width in px. */
export default function StripCanvas({ layout, frame, shots, filter, currentUser, partner, caption, width = 260, label, overlayOnly = false }) {
  const canvasRef = useRef(null);
  const [images, setImages] = useState([]);

  useEffect(() => {
    let stale = false;
    loadStripImages(shots, currentUser, partner).then(list => { if (!stale) setImages(list); });
    return () => { stale = true; };
  }, [shots, currentUser?.id, partner?.id]);

  useEffect(() => {
    let stale = false;
    stripFontsReady().then(() => {
      const canvas = canvasRef.current;
      if (stale || !canvas) return;
      const px = Math.round(width * Math.min(window.devicePixelRatio || 1, 2));
      const scale = px / layout.canvasWidth;
      canvas.width = px;
      canvas.height = Math.round(layout.canvasHeight * scale);
      const ctx = canvas.getContext('2d');
      ctx.scale(scale, scale);
      if (overlayOnly) drawStripOverlay(ctx, layout, frame);
      else drawStrip(ctx, { layout, frame, images, filter, currentUser, partner, caption });
    });
    return () => { stale = true; };
  }, [layout, frame, images, filter, caption, width, currentUser?.name, currentUser?.city, partner?.name, partner?.city]);

  return (
    <canvas
      ref={canvasRef}
      className="strip-canvas"
      style={{ aspectRatio: `${layout.canvasWidth} / ${layout.canvasHeight}` }}
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
    />
  );
}
