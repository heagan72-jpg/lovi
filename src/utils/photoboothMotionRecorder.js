/**
 * photoboothMotionRecorder.js
 * Captures real-time motion replay video of the couple's photobooth session:
 * - Records synchronized side-by-side video of both partners
 * - Composites live countdowns (3.. 2.. 1..), shutter flash pulses, photobooth theme frame, and couple watermark
 * - Produces a downloadable .webm / .mp4 video replay and animated motion clip
 */

import { getOptimalVideoConfig, detectBlobExtension } from './photoboothGalleryExport';

export class PhotoboothMotionRecorder {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = 960;
    this.canvas.height = 720;
    this.ctx = this.canvas.getContext('2d');
    
    this.mediaRecorder = null;
    this.chunks = [];
    this.animId = null;
    this.isRecording = false;

    this.options = {
      myVideo: null,
      partnerVideo: null,
      mirrorMyCamera: true,
      simulationActive: false,
      frameConfig: null,
      currentUser: null,
      partner: null,
      totalCuts: 4
    };

    this.currentShotIndex = 1;
    this.countdown = null;
    this.flashOpacity = 0;
    this.heartParticles = [];
    this.capturedFrames = []; // Fallback frame burst
    this.startTime = 0;
    this.selectedMimeType = 'video/mp4';
    this.videoExtension = 'mp4';
  }

  start(options) {
    this.options = { ...this.options, ...options };
    this.chunks = [];
    this.capturedFrames = [];
    this.isRecording = true;
    this.flashOpacity = 0;
    this.countdown = null;
    this.startTime = Date.now();

    // Check supported mime types - prioritizes MP4 for universal phone gallery & Camera Roll compatibility
    const videoConfig = getOptimalVideoConfig();
    const mimeType = videoConfig.mimeType;
    this.selectedMimeType = mimeType;
    this.videoExtension = videoConfig.extension;

    try {
      if (typeof this.canvas.captureStream === 'function' && typeof MediaRecorder !== 'undefined') {
        const stream = this.canvas.captureStream(25);
        this.mediaRecorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 2500000 });
        
        this.mediaRecorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) {
            this.chunks.push(e.data);
          }
        };

        this.mediaRecorder.start(100);
      }
    } catch (err) {
      console.warn('[PhotoboothMotionRecorder] MediaRecorder init notice:', err);
      this.mediaRecorder = null;
    }

    this.renderLoop();
  }

  setShotIndex(idx) {
    this.currentShotIndex = idx;
  }

  setCountdown(num) {
    this.countdown = num;
  }

  triggerFlash() {
    this.flashOpacity = 1.0;
    // Spawn heart particles on flash
    for (let i = 0; i < 8; i++) {
      this.heartParticles.push({
        x: this.canvas.width / 2 + (Math.random() - 0.5) * 400,
        y: this.canvas.height / 2 + (Math.random() - 0.5) * 200,
        emoji: ['💖', '✨', '📸', '💕', '🥰'][Math.floor(Math.random() * 5)],
        size: 24 + Math.random() * 16,
        alpha: 1.0,
        vy: -2 - Math.random() * 2
      });
    }
  }

  renderLoop() {
    if (!this.isRecording) return;

    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const { 
      myVideo, 
      partnerVideo, 
      mirrorMyCamera, 
      simulationActive, 
      frameConfig, 
      currentUser, 
      partner, 
      totalCuts 
    } = this.options;

    // 1. Draw Background Frame
    const bgColor = frameConfig?.bg || '#1E293B';
    const textColor = frameConfig?.text || '#FFFFFF';
    const accentColor = frameConfig?.accent || '#E07A5F';

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, w, h);

    // Decorative top header
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.fillRect(0, 0, w, 56);

    ctx.fillStyle = textColor;
    ctx.font = 'bold 20px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`🎞️ LOVI PHOTOBOOTH • MOTION REPLAY`, 24, 35);

    ctx.textAlign = 'right';
    ctx.font = '600 16px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = accentColor;
    ctx.fillText(`POSE ${this.currentShotIndex} OF ${totalCuts || 4}`, w - 24, 35);

    // 2. Video Viewports Area (Side-by-Side Dual Feed)
    const margin = 20;
    const topOffset = 68;
    const bottomHeight = 56;
    const viewportHeight = h - topOffset - bottomHeight - margin;
    const viewportWidth = (w - margin * 3) / 2;

    const drawViewport = (x, y, videoEl, isMirror, label, city) => {
      ctx.save();
      
      // Card Container
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.roundRect(x, y, viewportWidth, viewportHeight, 16);
      ctx.fill();
      ctx.clip();

      if (videoEl && videoEl.readyState >= 2) {
        ctx.save();
        if (isMirror) {
          ctx.translate(x + viewportWidth, y);
          ctx.scale(-1, 1);
          ctx.drawImage(videoEl, 0, 0, viewportWidth, viewportHeight);
        } else {
          ctx.drawImage(videoEl, x, y, viewportWidth, viewportHeight);
        }
        ctx.restore();
      } else {
        // Placeholder / Simulation View
        ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
        ctx.fillRect(x, y, viewportWidth, viewportHeight);

        ctx.fillStyle = textColor;
        ctx.textAlign = 'center';
        ctx.font = '48px sans-serif';
        ctx.fillText(simulationActive ? '🌸' : '📷', x + viewportWidth / 2, y + viewportHeight / 2 - 10);
        
        ctx.font = '600 16px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(simulationActive ? 'Dual Stream Simulated' : 'Live Camera Feed', x + viewportWidth / 2, y + viewportHeight / 2 + 35);
      }

      // Border around viewport
      ctx.restore();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x, y, viewportWidth, viewportHeight, 16);
      ctx.stroke();

      // Location / Name Tag Badge
      ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
      ctx.beginPath();
      ctx.roundRect(x + 12, y + viewportHeight - 38, 170, 26, 13);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '600 13px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`${label} • ${city || 'Here'}`, x + 24, y + viewportHeight - 21);
    };

    // Draw Left (User) & Right (Partner)
    const userCity = currentUser?.city ? currentUser.city.split(',')[0] : 'Vancouver';
    const partnerCity = partner?.city ? partner.city.split(',')[0] : 'Tokyo';

    drawViewport(margin, topOffset, myVideo, mirrorMyCamera, currentUser?.name || 'Alex', userCity);
    drawViewport(margin * 2 + viewportWidth, topOffset, partnerVideo, false, partner?.name || 'Sam', partnerCity);

    // 3. Bottom Strip Date & Watermark
    const dateStr = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    ctx.textAlign = 'center';
    ctx.fillStyle = textColor;
    ctx.font = '500 15px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`${currentUser?.name || 'Alex'}  💕  ${partner?.name || 'Sam'}   •   ${userCity} & ${partnerCity}   —   ${dateStr}`, w / 2, h - 22);

    // 4. Live Countdown Overlay
    if (this.countdown !== null && this.countdown > 0) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.fillRect(0, 0, w, h);

      // Pulsing ring
      const pulse = (Date.now() % 1000) / 1000;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 80 + pulse * 25, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 110px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(this.countdown), w / 2, h / 2 - 5);

      ctx.font = 'bold 22px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(`POSE ${this.currentShotIndex} OF ${totalCuts || 4} ✨ GET READY!`, w / 2, h / 2 + 85);
      ctx.textBaseline = 'alphabetic';
    }

    // 5. Camera Shutter Flash Effect
    if (this.flashOpacity > 0.01) {
      ctx.fillStyle = `rgba(255, 255, 255, ${this.flashOpacity})`;
      ctx.fillRect(0, 0, w, h);
      this.flashOpacity *= 0.78; // Rapid flash fade
    }

    // 6. Floating Heart Particles
    for (let i = this.heartParticles.length - 1; i >= 0; i--) {
      const p = this.heartParticles[i];
      p.y += p.vy;
      p.alpha -= 0.025;
      if (p.alpha <= 0) {
        this.heartParticles.splice(i, 1);
      } else {
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.font = `${p.size}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(p.emoji, p.x, p.y);
        ctx.restore();
      }
    }

    // Collect lightweight low-fps keyframe sample for fallback animation
    const now = Date.now();
    if (this.capturedFrames.length < 20 && (!this.lastFrameSample || now - this.lastFrameSample > 350)) {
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

  stop() {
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
            type: 'video',
            extension: ext,
            mimeType: blobMime
          });
        };
        this.mediaRecorder.stop();
      } else {
        // Fallback frame sequence
        resolve({
          url: this.capturedFrames[0] || null,
          blob: null,
          durationMs,
          frames: this.capturedFrames,
          type: 'frames',
          extension: 'jpg',
          mimeType: 'image/jpeg'
        });
      }
    });
  }
}
