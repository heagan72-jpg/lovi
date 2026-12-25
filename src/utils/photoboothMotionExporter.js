/**
 * photoboothMotionExporter.js
 * Composites the ENTIRE vertical photobooth strip (frame styling, theme badges,
 * all motion video cuts with active photo filter, couple watermark, full timestamp, and caption)
 * into a downloadable high-definition MP4 video or animated GIF.
 * 
 * Ensures 100% visual parity between the website live preview and the saved files.
 */

import { getOptimalVideoConfig, createAnimatedGifFromFrames, saveMediaToGallery, detectBlobExtension } from './photoboothGalleryExport';
import { drawCoverImage } from './photoboothWebRTC';
import { FRAMES, PHOTO_FILTERS, drawStrip, drawStripOverlay, loadStripImages, stripFontsReady, stripGeometry } from './photoboothStrip';
import { drawStickersOnExportCanvas } from '../components/PhotoboothStickers';

/**
 * Composites and exports the complete Motion Photobooth Strip as MP4 or GIF
 */
export async function exportFullMotionPhotoStrip({
  shots = [],
  selectedLayout,
  frameColorConfig,
  currentUser = { name: 'You' },
  partner = { name: 'Partner' },
  caption = '',
  photoFilter = 'color',
  placedStickers = [],
  format = 'video', // 'video' | 'gif'
  onProgress = null
}) {
  if (!shots || shots.length === 0) {
    throw new Error('No photobooth shots available to export.');
  }

  // 1. Same strip as the photo download, at video size
  const layout = selectedLayout;
  const frame = frameColorConfig || FRAMES[0];
  const targetWidth = layout.canvasWidth > 2400 ? 1440 : 1080;
  const scale = targetWidth / layout.canvasWidth;
  // H.264 needs even dimensions
  const targetHeight = Math.round((layout.canvasHeight * scale) / 2) * 2;

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  // 2. Everything that doesn't move is drawn once: paper, still photos, text
  const [images] = await Promise.all([loadStripImages(shots, currentUser, partner), stripFontsReady()]);
  const still = document.createElement('canvas');
  still.width = targetWidth;
  still.height = targetHeight;
  const sctx = still.getContext('2d');
  sctx.scale(scale, scale);
  drawStrip(sctx, { layout, frame, images, filter: photoFilter, currentUser, partner, caption });

  // 3. One looping clip per cut
  const clips = await Promise.all(shots.map((s) => new Promise((resolve) => {
    if (!s?.motionUrl) return resolve(null);
    const v = document.createElement('video');
    v.crossOrigin = 'anonymous';
    v.muted = true;
    v.loop = true;
    v.playsInline = true;
    v.onloadeddata = () => { v.play().catch(() => {}); resolve(v); };
    v.onerror = () => resolve(null);
    setTimeout(() => resolve(v), 1500);
    v.src = s.motionUrl;
  })));
  const { slots } = stripGeometry(layout, frame);

  // Load sticker avatars now, so they're already there in the first video frame
  await drawStickersOnExportCanvas(ctx, placedStickers, canvas.width, canvas.height, currentUser, partner);

  // 4. Render a single frame of the entire photobooth strip
  const renderFrame = () => {
    ctx.drawImage(still, 0, 0);
    ctx.save();
    ctx.scale(scale, scale);
    clips.forEach((v, i) => {
      const cut = slots.filter(slot => slot.shot === i);
      if (!cut.length || !v || v.readyState < 2) return; // the still photo underneath stays visible
      const last = cut[cut.length - 1];
      ctx.filter = PHOTO_FILTERS[photoFilter] || 'none';
      drawCoverImage(ctx, v, cut[0].x, cut[0].y, last.x + last.w - cut[0].x, last.h, false, 0.38, 0.5, true, frame.bg);
      ctx.filter = 'none';
    });
    drawStripOverlay(ctx, layout, frame);
    ctx.restore();
    drawStickersOnExportCanvas(ctx, placedStickers, canvas.width, canvas.height, currentUser, partner);
  };

  // 5. EXPORT MODE A: MP4 VIDEO RECORDING OF THE FULL STRIP
  if (format === 'video') {
    return new Promise((resolve, reject) => {
      const videoConfig = getOptimalVideoConfig();
      const mimeType = videoConfig.mimeType;
      const ext = videoConfig.extension;

      renderFrame();

      try {
        if (typeof canvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
          throw new Error('Canvas video capture not supported in this browser.');
        }

        const stream = canvas.captureStream(30);
        const mediaRecorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 8000000 });
        const chunks = [];

        mediaRecorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) chunks.push(e.data);
        };

        mediaRecorder.onstop = () => {
          const blob = new Blob(chunks, { type: mimeType });
          resolve({ blob, extension: ext, mimeType });
        };

        mediaRecorder.start(100);

        // Run animation loop for 3.2 seconds
        const startTime = Date.now();
        const duration = 3200;

        const loop = () => {
          renderFrame();
          if (Date.now() - startTime < duration) {
            requestAnimationFrame(loop);
          } else {
            mediaRecorder.stop();
          }
        };

        requestAnimationFrame(loop);
      } catch (err) {
        console.warn('[photoboothMotionExporter] Canvas stream recording failed, falling back to static capture:', err);
        canvas.toBlob((blob) => {
          resolve({ blob, extension: 'jpg', mimeType: 'image/jpeg' });
        }, 'image/jpeg', 0.98);
      }
    });
  }

  // 6. EXPORT MODE B: ANIMATED GIF LOOP OF THE FULL STRIP
  if (format === 'gif') {
    const frames = [];
    const totalFrames = 18;
    const intervalMs = 120; // ~8.3 fps

    for (let f = 0; f < totalFrames; f++) {
      renderFrame();
      frames.push(canvas.toDataURL('image/jpeg', 0.95));
      await new Promise(r => setTimeout(r, intervalMs));
    }

    const gifWidth = 540;
    const gifHeight = Math.round(540 * (targetHeight / targetWidth));

    const gifBlob = await createAnimatedGifFromFrames(frames, {
      width: gifWidth,
      height: gifHeight,
      delayMs: intervalMs,
      maxFrames: totalFrames
    });

    return { blob: gifBlob, extension: 'gif', mimeType: 'image/gif' };
  }

  throw new Error(`Unsupported motion export format: ${format}`);
}
