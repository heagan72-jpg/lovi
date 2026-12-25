/**
 * Lovi Photobooth WebRTC Engine
 * Enables peer-to-peer live camera streaming between long-distance partners.
 * High-definition, end-to-end encrypted (DTLS-SRTP), zero server middleman.
 */

const RTC_CONFIG = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' },
    { urls: 'stun:global.stun.twilio.com:3478' },
    {
      urls: [
        'turn:openrelay.metered.ca:80',
        'turn:openrelay.metered.ca:443',
        'turn:openrelay.metered.ca:443?transport=tcp',
      ],
      username: 'openrelay',
      credential: 'openrelay',
    },
  ],
  iceCandidatePoolSize: 10,
};

export class PhotoboothPeerConnection {
  constructor({ localUserId, partnerUserId, onRemoteStream, onConnectionStateChange, sendSignal }) {
    this.localUserId = localUserId;
    this.partnerUserId = partnerUserId;
    this.onRemoteStream = onRemoteStream;
    this.onConnectionStateChange = onConnectionStateChange;
    this.sendSignal = sendSignal;

    // Perfect negotiation role: deterministically choose who yields in an offer collision
    this.isPolite = String(this.localUserId || '').localeCompare(String(this.partnerUserId || '')) > 0;
    this.makingOffer = false;
    this.peer = null;
    this.localStream = null;
    this.remoteStream = null;
    this.pendingCandidates = [];
  }

  /**
   * Initializes RTCPeerConnection with local camera stream
   */
  initialize(localStream) {
    this.cleanup();
    this.localStream = localStream;

    this.peer = new RTCPeerConnection(RTC_CONFIG);

    // Attach local camera tracks
    if (this.localStream) {
      this.localStream.getTracks().forEach((track) => {
        if (track.kind === 'video') {
          // Photos are cut from this stream: ask the encoder to keep resolution (not frame rate) when bandwidth drops
          try { track.contentHint = 'detail'; } catch (e) {}
          try {
            this.peer.addTransceiver(track, {
              direction: 'sendrecv',
              streams: [this.localStream],
              sendEncodings: [{ maxBitrate: 4_000_000, maxFramerate: 30 }],
            });
            return;
          } catch (e) {
            // Older browsers: plain addTrack below
          }
        }
        this.peer.addTrack(track, this.localStream);
      });
    }

    // Handle incoming remote partner video track
    this.peer.ontrack = (event) => {
      console.log('[WebRTC Photobooth] Received remote partner video stream:', event.streams);
      if (event.streams && event.streams[0]) {
        this.remoteStream = event.streams[0];
        if (this.onRemoteStream) {
          this.onRemoteStream(this.remoteStream);
        }
      }
    };

    // Handle ICE candidates
    this.peer.onicecandidate = (event) => {
      if (event.candidate && this.sendSignal) {
        this.sendSignal({
          type: 'candidate',
          candidate: event.candidate.toJSON ? event.candidate.toJSON() : event.candidate,
          fromUserId: this.localUserId,
          toUserId: this.partnerUserId,
        });
      }
    };

    // Connection state changes
    this.peer.onconnectionstatechange = () => {
      const state = this.peer ? this.peer.connectionState : 'closed';
      console.log('[WebRTC Photobooth] Connection state changed:', state);
      if (this.onConnectionStateChange) {
        this.onConnectionStateChange(state);
      }
      if (state === 'failed' && this.peer && typeof this.peer.restartIce === 'function') {
        try { this.peer.restartIce(); } catch (e) {}
      }
    };

    this.peer.oniceconnectionstatechange = () => {
      const iceState = this.peer ? this.peer.iceConnectionState : 'closed';
      console.log('[WebRTC Photobooth] ICE connection state:', iceState);
    };
  }

  /**
   * Initiates WebRTC Offer to partner
   */
  async createOffer() {
    if (!this.peer || this.makingOffer) return;
    try {
      this.makingOffer = true;
      const offer = await this.peer.createOffer({
        offerToReceiveVideo: true,
        offerToReceiveAudio: false,
      });
      if (this.peer.signalingState !== 'stable') return;
      await this.peer.setLocalDescription(offer);

      // Wait briefly for candidate gathering to pack candidates directly into SDP
      await new Promise(resolve => {
        if (!this.peer || this.peer.iceGatheringState === 'complete') {
          resolve();
        } else {
          const handler = () => {
            if (!this.peer || this.peer.iceGatheringState === 'complete') {
              if (this.peer) this.peer.removeEventListener('icegatheringstatechange', handler);
              resolve();
            }
          };
          this.peer.addEventListener('icegatheringstatechange', handler);
          setTimeout(resolve, 600);
        }
      });

      if (this.sendSignal && this.peer) {
        this.sendSignal({
          type: 'offer',
          sdp: this.peer.localDescription ? this.peer.localDescription.toJSON() : offer,
          fromUserId: this.localUserId,
          toUserId: this.partnerUserId,
        });
      }
    } catch (err) {
      console.error('[WebRTC Photobooth] Failed to create offer:', err);
    } finally {
      this.makingOffer = false;
    }
  }

  /**
   * Handles incoming signal from partner (offer, answer, or candidate)
   */
  async handleSignal(signal) {
    if (!this.peer || !signal) return;

    try {
      if (signal.type === 'offer') {
        console.log('[WebRTC Photobooth] Received offer from partner, isPolite:', this.isPolite);
        const isOfferCollision = Boolean(
          this.makingOffer || (this.peer.signalingState && this.peer.signalingState !== 'stable')
        );

        if (isOfferCollision) {
          if (!this.isPolite) {
            console.log('[WebRTC Photobooth] Impolite peer ignoring conflicting offer');
            return;
          }
          console.log('[WebRTC Photobooth] Polite peer rolling back to accept remote offer');
          try {
            await this.peer.setLocalDescription({ type: 'rollback' });
          } catch (e) {
            console.warn('[WebRTC Photobooth] Rollback warning:', e);
          }
        }

        await this.peer.setRemoteDescription(new RTCSessionDescription(signal.sdp));

        // Flush queued candidates
        while (this.pendingCandidates.length > 0) {
          const candidate = this.pendingCandidates.shift();
          try {
            await this.peer.addIceCandidate(new RTCIceCandidate(candidate));
          } catch (e) {}
        }

        const answer = await this.peer.createAnswer();
        await this.peer.setLocalDescription(answer);

        // Brief candidate gathering for answer
        await new Promise(resolve => {
          if (!this.peer || this.peer.iceGatheringState === 'complete') {
            resolve();
          } else {
            const handler = () => {
              if (!this.peer || this.peer.iceGatheringState === 'complete') {
                if (this.peer) this.peer.removeEventListener('icegatheringstatechange', handler);
                resolve();
              }
            };
            this.peer.addEventListener('icegatheringstatechange', handler);
            setTimeout(resolve, 600);
          }
        });

        if (this.sendSignal && this.peer) {
          this.sendSignal({
            type: 'answer',
            sdp: this.peer.localDescription ? this.peer.localDescription.toJSON() : answer,
            fromUserId: this.localUserId,
            toUserId: this.partnerUserId,
          });
        }
      } else if (signal.type === 'answer') {
        console.log('[WebRTC Photobooth] Received answer from partner');
        if (this.peer.signalingState === 'have-local-offer') {
          await this.peer.setRemoteDescription(new RTCSessionDescription(signal.sdp));

          while (this.pendingCandidates.length > 0) {
            const candidate = this.pendingCandidates.shift();
            try {
              await this.peer.addIceCandidate(new RTCIceCandidate(candidate));
            } catch (e) {}
          }
        }
      } else if (signal.type === 'candidate' && signal.candidate) {
        if (this.peer.remoteDescription && this.peer.remoteDescription.type) {
          try {
            await this.peer.addIceCandidate(new RTCIceCandidate(signal.candidate));
          } catch (e) {}
        } else {
          this.pendingCandidates.push(signal.candidate);
        }
      }
    } catch (err) {
      console.error('[WebRTC Photobooth] Error handling signal:', err);
    }
  }

  cleanup() {
    if (this.peer) {
      this.peer.onconnectionstatechange = null;
      this.peer.ontrack = null;
      this.peer.onicecandidate = null;
      this.peer.close();
      this.peer = null;
    }
    this.remoteStream = null;
    this.pendingCandidates = [];
  }
}

/**
 * Draws an image or video frame preserving 100% of the original photo with ZERO CROPPING.
 * Fits the full aspect ratio inside the target bounding box (contain mode) so heads, faces,
 * hairstyles, hands, and poses are never cut off or lost.
 */
export function drawCoverImage(
  ctx, 
  videoOrImg, 
  targetX, 
  targetY, 
  targetWidth, 
  targetHeight, 
  mirror = false, 
  focalY = 0.38, 
  focalX = 0.5,
  noCrop = true,
  matteBg = null
) {
  const sourceWidth = videoOrImg.videoWidth || videoOrImg.naturalWidth || videoOrImg.width;
  const sourceHeight = videoOrImg.videoHeight || videoOrImg.naturalHeight || videoOrImg.height;

  if (!sourceWidth || !sourceHeight) return false;

  const sourceAspect = sourceWidth / sourceHeight;
  const targetAspect = targetWidth / targetHeight;

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (noCrop) {
    // 100% Full-Frame HD rendering: ZERO CROPPING
    let destW = targetWidth;
    let destH = targetHeight;
    let destX = targetX;
    let destY = targetY;

    if (sourceAspect > targetAspect) {
      // Photo is wider than target slot: fit width, center vertically
      destW = targetWidth;
      destH = Math.round(targetWidth / sourceAspect);
      destY = targetY + Math.round((targetHeight - destH) / 2);
    } else {
      // Photo is taller than target slot: fit height, center horizontally
      destH = targetHeight;
      destW = Math.round(targetHeight * sourceAspect);
      destX = targetX + Math.round((targetWidth - destW) / 2);
    }

    if (matteBg) {
      ctx.fillStyle = matteBg;
      ctx.fillRect(targetX, targetY, targetWidth, targetHeight);
    }

    if (mirror) {
      ctx.translate(destX + destW, destY);
      ctx.scale(-1, 1);
      ctx.drawImage(videoOrImg, 0, 0, sourceWidth, sourceHeight, 0, 0, destW, destH);
    } else {
      ctx.drawImage(videoOrImg, 0, 0, sourceWidth, sourceHeight, destX, destY, destW, destH);
    }

    ctx.restore();
    return true;
  }

  // Fallback crop logic if specifically disabled
  let cropX = 0;
  let cropY = 0;
  let cropWidth = sourceWidth;
  let cropHeight = sourceHeight;

  if (sourceAspect > targetAspect) {
    cropWidth = Math.min(sourceWidth, sourceHeight * targetAspect);
    const maxCropX = Math.max(0, sourceWidth - cropWidth);
    const anchorX = Math.max(0, Math.min(1, focalX));
    cropX = Math.max(0, Math.min(maxCropX, maxCropX * anchorX));
  } else {
    cropHeight = Math.min(sourceHeight, sourceWidth / targetAspect);
    const maxCropY = Math.max(0, sourceHeight - cropHeight);
    // Bias crop towards top third where heads & faces naturally sit
    const anchorRatio = Math.max(0, Math.min(1, focalY));
    cropY = Math.max(0, Math.min(maxCropY, maxCropY * anchorRatio));
  }

  if (mirror) {
    ctx.translate(targetX + targetWidth, targetY);
    ctx.scale(-1, 1);
    ctx.drawImage(videoOrImg, cropX, cropY, cropWidth, cropHeight, 0, 0, targetWidth, targetHeight);
  } else {
    ctx.drawImage(videoOrImg, cropX, cropY, cropWidth, cropHeight, targetX, targetY, targetWidth, targetHeight);
  }

  ctx.restore();
  return true;
}
