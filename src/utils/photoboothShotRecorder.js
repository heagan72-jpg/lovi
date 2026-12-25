/**
 * photoboothShotRecorder.js
 * Captures live motion video clips for each photo cut/shot in the photobooth.
 * Enables the Motion Photobooth Strip where each square box in the strip
 * plays the user's and partner's live video replay seamlessly in-frame.
 */
import { drawCoverImage } from './photoboothWebRTC';
import { getOptimalVideoConfig, saveMediaToGallery, detectBlobExtension } from './photoboothGalleryExport';

export class PhotoboothShotRecorder {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = 1440;
    this.canvas.height = 960;
    this.ctx = this.canvas.getContext('2d');

    this.mediaRecorder = null;
    this.chunks = [];
    this.animId = null;
    this.isRecording = false;
    this.startTime = 0;
    this.capturedFrames = [];
    this.particles = [];
    this.selectedMimeType = 'video/mp4';
    this.videoExtension = 'mp4';
    this.partnerLiveImg = null;

    this.options = {
      myVideo: null,
      partnerVideo: null,
      partnerLiveFrame: null,
      mirrorMyCamera: true,
      simulationActive: false,
      currentUser: null,
      partner: null,
      shotIndex: 1
    };
  }

  /**
   * Dynamically receives live partner camera frames during countdown
   */
  updatePartnerFrame(imgUrl) {
    if (!imgUrl) return;
    if (!this.partnerLiveImg) {
      this.partnerLiveImg = new Image();
    }
    this.partnerLiveImg.src = imgUrl;
  }

  /**
   * Starts recording the motion clip for a specific shot (countdown through shutter)
   */
  startShot(options) {
    this.options = { ...this.options, ...options };
    if (options.partnerLiveFrame) {
      this.updatePartnerFrame(options.partnerLiveFrame);
    }
    this.chunks = [];
    this.capturedFrames = [];
    this.particles = [];
    this.isRecording = true;
    this.startTime = Date.now();

    // Check supported mime types - prioritizes MP4 for universal phone gallery & Camera Roll compatibility
    const videoConfig = getOptimalVideoConfig();
    const mimeType = videoConfig.mimeType;
    this.selectedMimeType = mimeType;
    this.videoExtension = videoConfig.extension;

    try {
      if (typeof this.canvas.captureStream === 'function' && typeof MediaRecorder !== 'undefined') {
        const stream = this.canvas.captureStream(30);
        this.mediaRecorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 8000000 });

        this.mediaRecorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) {
            this.chunks.push(e.data);
          }
        };

        this.mediaRecorder.start(80);
      }
    } catch (err) {
      console.warn('[PhotoboothShotRecorder] MediaRecorder init notice:', err);
      this.mediaRecorder = null;
    }

    this.renderLoop();
  }

  renderLoop() {
    if (!this.isRecording) return;

    const ctx = this.ctx;
    const w = this.canvas.width;  // 1440 (3:2 overall ratio)
    const h = this.canvas.height; // 960
    const halfW = w / 2;          // 720x960 is exact 3:4 portrait per user
    const boxH = h;

    const {
      myVideo,
      partnerVideo,
      mirrorMyCamera,
      simulationActive,
      currentUser,
      partner,
      shotIndex
    } = this.options;

    // Clear background
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, 0, w, h);

    // 1. LEFT BOX: USER (360x480 - Natural 3:4 Portrait Framing)
    if (myVideo && myVideo.readyState >= 2) {
      drawCoverImage(ctx, myVideo, 0, 0, halfW, boxH, mirrorMyCamera);
    } else {
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(0, 0, halfW, boxH);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 24px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(currentUser?.name || 'You', halfW / 2, boxH / 2);
    }

    // 2. RIGHT BOX: PARTNER (360x480 - Natural 3:4 Portrait Framing)
    if (partnerVideo && partnerVideo.readyState >= 2 && !simulationActive) {
      drawCoverImage(ctx, partnerVideo, halfW, 0, halfW, boxH, false);
    } else if (this.partnerLiveImg && this.partnerLiveImg.complete && this.partnerLiveImg.naturalWidth > 0) {
      // Live incoming partner camera stream frames with subtle realistic handheld movement
      const t = (Date.now() - this.startTime) / 1000;
      const zoom = 1 + Math.sin(t * 1.8) * 0.015;
      ctx.save();
      ctx.beginPath();
      ctx.rect(halfW, 0, halfW, boxH);
      ctx.clip();
      ctx.translate(halfW + halfW / 2, boxH / 2);
      ctx.scale(zoom, zoom);
      ctx.translate(-(halfW + halfW / 2), -boxH / 2);
      drawCoverImage(ctx, this.partnerLiveImg, halfW, 0, halfW, boxH, false);
      ctx.restore();
    } else if (this.partnerImg && this.partnerImg.complete && this.partnerImg.naturalWidth > 0) {
      const t = (Date.now() - this.startTime) / 1000;
      const zoom = 1 + Math.sin(t * 2) * 0.02;
      ctx.save();
      ctx.beginPath();
      ctx.rect(halfW, 0, halfW, boxH);
      ctx.clip();
      ctx.translate(halfW + halfW / 2, boxH / 2);
      ctx.scale(zoom, zoom);
      ctx.translate(-(halfW + halfW / 2), -boxH / 2);
      drawCoverImage(ctx, this.partnerImg, halfW, 0, halfW, boxH, false);
      ctx.restore();
    } else {
      // Animated Simulation for Partner: gentle breathing & floating hearts
      const t = (Date.now() - this.startTime) / 1000;
      const grad = ctx.createLinearGradient(halfW, 0, w, h);
      const pulseColor = Math.sin(t * 3) > 0 ? '#FCE7F3' : '#FBCFE8';
      grad.addColorStop(0, '#FDF2F8');
      grad.addColorStop(1, pulseColor);
      ctx.fillStyle = grad;
      ctx.fillRect(halfW, 0, halfW, boxH);

      // Spawn floating hearts periodically
      if (Math.random() < 0.12 && this.particles.length < 12) {
        this.particles.push({
          x: halfW + 40 + Math.random() * (halfW - 80),
          y: boxH - 20,
          emoji: ['💖', '🌸', '✨', '💕', '🥰'][Math.floor(Math.random() * 5)],
          size: 18 + Math.random() * 12,
          vy: -1.5 - Math.random() * 2,
          alpha: 1.0
        });
      }

      // Render floating hearts
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.y += p.vy;
        p.alpha -= 0.02;
        if (p.alpha <= 0 || p.y < 20) {
          this.particles.splice(i, 1);
        } else {
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.font = `${p.size}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillText(p.emoji, p.x, p.y);
          ctx.restore();
        }
      }

      // Gentle floating partner center avatar / tag
      ctx.save();
      const bounce = Math.sin(t * 3.5) * 6;
      ctx.fillStyle = '#831843';
      ctx.font = 'bold 38px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🌸', halfW + halfW / 2, boxH / 2 - 20 + bounce);

      ctx.fillStyle = '#9D174D';
      ctx.font = 'bold 22px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(`${partner?.name || 'Partner'}`, halfW + halfW / 2, boxH / 2 + 20 + bounce);

      ctx.font = '15px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#701A75';
      ctx.fillText(`Pose #${shotIndex || 1} 💕`, halfW + halfW / 2, boxH / 2 + 48 + bounce);
      ctx.restore();
    }

    // 3. Subtle Hairline Seam between the two users
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(halfW, 0);
    ctx.lineTo(halfW, boxH);
    ctx.stroke();

    // Lightweight frame burst for fallback preview - sampled with throttled thumbnail to keep main thread at 60fps
    const now = Date.now();
    if (this.capturedFrames.length < 15 && (!this.lastFrameSample || now - this.lastFrameSample > 350)) {
      this.lastFrameSample = now;
      try {
        if (!this.thumbCanvas) {
          this.thumbCanvas = document.createElement('canvas');
          this.thumbCanvas.width = 480;
          this.thumbCanvas.height = 320;
          this.thumbCtx = this.thumbCanvas.getContext('2d');
        }
        this.thumbCtx.drawImage(this.canvas, 0, 0, 480, 320);
        this.capturedFrames.push(this.thumbCanvas.toDataURL('image/jpeg', 0.6));
      } catch (e) {}
    }

    this.animId = requestAnimationFrame(() => this.renderLoop());
  }

  /**
   * Stops recording and returns video URL, Blob, and frame sequence
   */
  stopShot() {
    this.isRecording = false;
    if (this.animId) {
      cancelAnimationFrame(this.animId);
      this.animId = null;
    }

    return new Promise((resolve) => {
      const durationMs = Date.now() - this.startTime;

      if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
        this.mediaRecorder.onstop = () => {
          const blobMime = this.mediaRecorder.mimeType || this.selectedMimeType || 'video/mp4';
          const blob = new Blob(this.chunks, { type: blobMime });
          const url = URL.createObjectURL(blob);
          const ext = this.videoExtension || detectBlobExtension(blob, 'mp4');
          resolve({
            url,
            blob,
            durationMs,
            frames: this.capturedFrames,
            shotIndex: this.options.shotIndex,
            extension: ext,
            mimeType: blobMime
          });
        };
        this.mediaRecorder.stop();
      } else {
        resolve({
          url: this.capturedFrames[0] || null,
          blob: null,
          durationMs,
          frames: this.capturedFrames,
          shotIndex: this.options.shotIndex,
          extension: 'jpg',
          mimeType: 'image/jpeg'
        });
      }
    });
  }
}

/**
 * Downloads or saves a video blob directly to the device Gallery / Camera Roll
 */
export async function downloadMotionBlob(blob, filename = null) {
  if (!blob) return;
  const ext = detectBlobExtension(blob, 'mp4');
  const safeFilename = filename || `lovi_motion_strip_${Date.now()}.${ext}`;
  const adjustedFilename = safeFilename.endsWith('.webm') && ext === 'mp4' 
    ? safeFilename.replace(/\.webm$/, '.mp4')
    : safeFilename;

  return saveMediaToGallery({
    blob,
    fileName: adjustedFilename,
    title: 'Lovi Photobooth Motion Replay',
    text: 'Save live motion strip to your Photos / Gallery 🎬',
    mimeType: blob.type || (ext === 'mp4' ? 'video/mp4' : 'video/webm')
  });
}
