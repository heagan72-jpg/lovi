import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import AvatarRenderer from './AvatarRenderer';
import Lanyard from './Lanyard';
import { getDaysTogether } from '../utils/milestoneHelper';
import { X, ExternalLink, ShieldCheck, Heart } from 'lucide-react';

/**
 * Creates the Front Face Texture for the User Lanyard ID Card.
 * Rendered at crisp Ultra-HD resolution with bold, high-contrast typography and clear badge pills.
 */
function drawCardFront(ctx, width, height, avatarImg, user, partner) {
  // Base Card Background - Sleek Deep Cyber Glass
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, '#0D101E');
  bgGrad.addColorStop(0.5, '#16192E');
  bgGrad.addColorStop(1, '#0B0C15');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle Technical Grid Accent
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
  ctx.lineWidth = 1;
  for (let x = 30; x < width; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 30; y < height; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Outer Border Accent
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(16, 16, width - 32, height - 32, 24);
  ctx.stroke();

  // Corner Accent Brackets
  const bracketSize = 28;
  ctx.strokeStyle = '#EC4899'; // Vibrant Pink
  ctx.lineWidth = 4;
  // Top-left
  ctx.beginPath();
  ctx.moveTo(16, 16 + bracketSize); ctx.lineTo(16, 16); ctx.lineTo(16 + bracketSize, 16);
  ctx.stroke();
  // Top-right
  ctx.beginPath();
  ctx.moveTo(width - 16 - bracketSize, 16); ctx.lineTo(width - 16, 16); ctx.lineTo(width - 16, 16 + bracketSize);
  ctx.stroke();
  // Bottom-left
  ctx.beginPath();
  ctx.moveTo(16, height - 16 - bracketSize); ctx.lineTo(16, height - 16); ctx.lineTo(16 + bracketSize, height - 16);
  ctx.stroke();
  // Bottom-right
  ctx.beginPath();
  ctx.moveTo(width - 16 - bracketSize, height - 16); ctx.lineTo(width - 16, height - 16); ctx.lineTo(width - 16, height - 16 - bracketSize);
  ctx.stroke();

  // Top Hole Cutout (matches 3D clip slot)
  const slotW = 140;
  const slotH = 32;
  const slotX = (width - slotW) / 2;
  const slotY = 40;
  ctx.fillStyle = '#06070B';
  ctx.beginPath();
  ctx.roundRect(slotX, slotY, slotW, slotH, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Top Header Pill Badge (Solid backing for maximum contrast & clarity)
  const pillW = 380;
  const pillH = 46;
  const pillX = (width - pillW) / 2;
  const pillY = 96;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, pillH, 23);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Online Pulse Dot
  ctx.fillStyle = '#22C55E';
  ctx.beginPath();
  ctx.arc(pillX + 32, pillY + 23, 7, 0, Math.PI * 2);
  ctx.fill();

  // Header Title
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 22px "SF Mono", Monaco, Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('LOVI SANCTUARY PASS', width / 2 + 12, pillY + 31);

  // Character Photo Frame
  const frameSize = 300;
  const frameX = (width - frameSize) / 2;
  const frameY = 164;

  // Frame Background & Shadow
  ctx.fillStyle = '#151829';
  ctx.beginPath();
  ctx.roundRect(frameX, frameY, frameSize, frameSize, 24);
  ctx.fill();

  // Glowing Gradient Frame Border
  const borderGrad = ctx.createLinearGradient(frameX, frameY, frameX + frameSize, frameY + frameSize);
  borderGrad.addColorStop(0, '#F43F5E');
  borderGrad.addColorStop(0.5, '#A855F7');
  borderGrad.addColorStop(1, '#38BDF8');
  ctx.strokeStyle = borderGrad;
  ctx.lineWidth = 4;
  ctx.stroke();

  // Draw Avatar inside Frame
  if (avatarImg) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(frameX + 4, frameY + 4, frameSize - 8, frameSize - 8, 20);
    ctx.clip();
    ctx.drawImage(avatarImg, frameX + 4, frameY + 4, frameSize - 8, frameSize - 8);
    ctx.restore();
  }

  // Resident Name - High contrast bold white with deep drop shadow
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 46px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.textAlign = 'center';
  const userName = (user?.name || 'Resident').toUpperCase();
  ctx.fillText(userName, width / 2, 520);
  ctx.restore();

  // Citizen Status Pill
  const tagW = 420;
  const tagH = 42;
  const tagX = (width - tagW) / 2;
  const tagY = 548;
  ctx.fillStyle = 'rgba(244, 114, 182, 0.22)';
  ctx.beginPath();
  ctx.roundRect(tagX, tagY, tagW, tagH, 21);
  ctx.fill();
  ctx.strokeStyle = '#F472B6';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#FBCFE8';
  ctx.font = 'bold 20px "SF Mono", Monaco, Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('★ SANCTUARY CITIZEN // LV-01 ★', width / 2, tagY + 28);

  // Connected Partner Soulmate Pill
  const soulW = 460;
  const soulH = 46;
  const soulX = (width - soulW) / 2;
  const soulY = 604;
  ctx.fillStyle = 'rgba(225, 29, 72, 0.28)';
  ctx.beginPath();
  ctx.roundRect(soulX, soulY, soulW, soulH, 23);
  ctx.fill();
  ctx.strokeStyle = '#FB7185';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 22px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.textAlign = 'center';
  const partnerName = partner?.name ? `SOULMATE: ${partner.name.toUpperCase()} 💕` : 'LOVI SOULMATE NODE';
  ctx.fillText(partnerName, width / 2, soulY + 31);

  // Decorative Separator
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(60, 674);
  ctx.lineTo(width - 60, 674);
  ctx.stroke();

  // Barcode Box with crisp high-contrast procedural barcode
  const barBoxW = width - 120;
  const barBoxH = 110;
  const barBoxX = 60;
  const barBoxY = 696;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.roundRect(barBoxX, barBoxY, barBoxW, barBoxH, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Sharp procedural barcode
  ctx.fillStyle = '#FFFFFF';
  const barcodeY = 714;
  const barcodeHeight = 46;
  let currentX = 90;
  const targetEnd = width - 90;
  const codeSeq = [5, 2, 6, 3, 2, 5, 3, 6, 2, 4, 5, 2, 6, 3, 2, 5, 4, 2, 6, 4, 3, 2, 3, 6, 2, 5, 3, 4, 2, 6, 3, 5, 2, 4];
  for (let i = 0; i < codeSeq.length && currentX < targetEnd; i++) {
    const barW = codeSeq[i];
    ctx.fillRect(currentX, barcodeY, barW, barcodeHeight);
    currentX += barW + (i % 2 === 0 ? 5 : 3);
  }

  // Serial Number
  ctx.fillStyle = '#E2E8F0';
  ctx.font = 'bold 18px "SF Mono", Monaco, Consolas, monospace';
  ctx.textAlign = 'center';
  const userId = user?.id ? user.id.slice(0, 8).toUpperCase() : '8892-LV';
  ctx.fillText(`LOVI-PASS-${userId} // VERIFIED`, width / 2, 786);

  // Bottom Encryption Tag
  ctx.fillStyle = '#94A3B8';
  ctx.font = 'bold 14px "SF Mono", Monaco, Consolas, monospace';
  ctx.fillText('✦ QUANTUM ENCRYPTED • ZERO-KNOWLEDGE BOND ✦', width / 2, 832);
}

/**
 * Creates the Back Face Texture for the User Lanyard ID Card.
 * Rendered at crisp Ultra-HD resolution with prominent couple connection info and clean badges.
 */
function drawCardBack(ctx, width, height, user, partner, daysTogether) {
  // Reverse Background - Deep Cozy Wine & Violet gradient
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, '#1A0F24');
  bgGrad.addColorStop(0.5, '#2C143B');
  bgGrad.addColorStop(1, '#12091A');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Outer Border
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(16, 16, width - 32, height - 32, 24);
  ctx.stroke();

  // Corner Accent Brackets
  const bracketSize = 28;
  ctx.strokeStyle = '#FB7185';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(16, 16 + bracketSize); ctx.lineTo(16, 16); ctx.lineTo(16 + bracketSize, 16);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(width - 16 - bracketSize, 16); ctx.lineTo(width - 16, 16); ctx.lineTo(width - 16, 16 + bracketSize);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(16, height - 16 - bracketSize); ctx.lineTo(16, height - 16); ctx.lineTo(16 + bracketSize, height - 16);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(width - 16 - bracketSize, height - 16); ctx.lineTo(width - 16, height - 16); ctx.lineTo(width - 16, height - 16 - bracketSize);
  ctx.stroke();

  // Top Hole Cutout
  const slotW = 140;
  const slotH = 32;
  const slotX = (width - slotW) / 2;
  const slotY = 40;
  ctx.fillStyle = '#06070B';
  ctx.beginPath();
  ctx.roundRect(slotX, slotY, slotW, slotH, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Big Glowing Heart Emblem
  ctx.fillStyle = '#E11D48';
  ctx.font = '78px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('💖', width / 2, 154);

  // Couple Connection Header
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 38px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('LOVI PAIR KEYCARD', width / 2, 212);

  // Subtitle Pill
  const subW = 360;
  const subH = 38;
  const subX = (width - subW) / 2;
  const subY = 232;
  ctx.fillStyle = 'rgba(244, 63, 94, 0.25)';
  ctx.beginPath();
  ctx.roundRect(subX, subY, subW, subH, 19);
  ctx.fill();
  ctx.strokeStyle = 'rgba(244, 63, 94, 0.6)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#FDA4AF';
  ctx.font = 'bold 18px "SF Mono", Monaco, Consolas, monospace';
  ctx.fillText('TWO HEARTS • ONE SPACE', width / 2, subY + 25);

  // Couple Plaque Box
  const boxW = width - 120;
  const boxH = 160;
  const boxX = 60;
  const boxY = 294;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxW, boxH, 24);
  ctx.fill();
  ctx.strokeStyle = 'rgba(244, 114, 182, 0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Couple Names
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 40px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  const name1 = (user?.name || 'You').toUpperCase();
  const name2 = (partner?.name || 'Soulmate').toUpperCase();
  ctx.fillText(`${name1} & ${name2}`, width / 2, 352);

  // Days Counter Pill
  const pillW = 380;
  const pillH = 44;
  const pillX = (width - pillW) / 2;
  const pillY = 382;
  const pillGrad = ctx.createLinearGradient(pillX, 0, pillX + pillW, 0);
  pillGrad.addColorStop(0, '#E11D48');
  pillGrad.addColorStop(1, '#F43F5E');
  ctx.fillStyle = pillGrad;
  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, pillH, 22);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 21px "SF Mono", Monaco, Consolas, monospace';
  ctx.fillText(`♥ ${daysTogether} DAYS OF LOVE ♥`, width / 2, pillY + 30);

  // Heartfelt Motto Box
  const mottoBoxW = 560;
  const mottoBoxH = 96;
  const mottoBoxX = (width - mottoBoxW) / 2;
  const mottoBoxY = 482;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.roundRect(mottoBoxX, mottoBoxY, mottoBoxW, mottoBoxH, 20);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'italic bold 24px -apple-system, BlinkMacSystemFont, "Segoe UI", Georgia, serif';
  ctx.fillText('“No matter the distance,”', width / 2, 522);
  ctx.fillText('“we share the same sky.”', width / 2, 556);

  // Golden Security Smartchip Graphic
  const chipW = 110;
  const chipH = 75;
  const chipX = (width - chipW) / 2;
  const chipY = 604;
  const goldGrad = ctx.createLinearGradient(chipX, chipY, chipX + chipW, chipY + chipH);
  goldGrad.addColorStop(0, '#D97706');
  goldGrad.addColorStop(0.5, '#FBBF24');
  goldGrad.addColorStop(1, '#FEF08A');
  ctx.fillStyle = goldGrad;
  ctx.beginPath();
  ctx.roundRect(chipX, chipY, chipW, chipH, 12);
  ctx.fill();
  ctx.strokeStyle = '#92400E';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Smartchip Circuit Lines
  ctx.strokeStyle = '#B45309';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(chipX + 35, chipY); ctx.lineTo(chipX + 35, chipY + chipH);
  ctx.moveTo(chipX + 75, chipY); ctx.lineTo(chipX + 75, chipY + chipH);
  ctx.moveTo(chipX, chipY + 37); ctx.lineTo(chipX + chipW, chipY + 37);
  ctx.stroke();

  // Verified Couple Badge Tag
  const tagW = 360;
  const tagH = 42;
  const tagX = (width - tagW) / 2;
  const tagY = 702;
  ctx.fillStyle = 'rgba(251, 191, 36, 0.22)';
  ctx.beginPath();
  ctx.roundRect(tagX, tagY, tagW, tagH, 21);
  ctx.fill();
  ctx.strokeStyle = '#FBBF24';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#FDE047';
  ctx.font = 'bold 20px "SF Mono", Monaco, Consolas, monospace';
  ctx.fillText('★ VERIFIED COUPLE ★', width / 2, tagY + 28);

  // Node Security Info
  ctx.fillStyle = '#CBD5E1';
  ctx.font = 'bold 16px "SF Mono", Monaco, Consolas, monospace';
  ctx.fillText('LOVI SECURE NODE // 256-BIT BOND', width / 2, 774);

  const userId = user?.id ? user.id.slice(0, 8).toUpperCase() : '8892-LV';
  ctx.fillStyle = '#94A3B8';
  ctx.font = 'bold 14px "SF Mono", Monaco, Consolas, monospace';
  ctx.fillText(`ID: ${userId} • PERPETUAL HEART SYNC`, width / 2, 804);
}

export default function UserLanyardBadge() {
  const { currentUser, partner, milestones } = useApp();
  const [frontUrl, setFrontUrl] = useState('');
  const [backUrl, setBackUrl] = useState('');
  const [strapUrl, setStrapUrl] = useState('');
  const [isHovered, setIsHovered] = useState(false);
  const [isInspectOpen, setIsInspectOpen] = useState(false);

  const avatarContainerRef = useRef(null);
  const lastCardPropsRef = useRef('');
  const strapGeneratedRef = useRef(false);
  const daysTogether = getDaysTogether(milestones?.anniversaryDate);

  // Generate Ultra-HD Card Front & Back Textures using Canvas
  useEffect(() => {
    const avatarKey = JSON.stringify(currentUser?.avatar || {});
    const propsKey = `${currentUser?.name || ''}|${avatarKey}|${partner?.name || ''}|${daysTogether}`;
    if (lastCardPropsRef.current === propsKey && frontUrl) {
      return;
    }
    lastCardPropsRef.current = propsKey;

    // 720 x 1012.5 matches exact 1.6 : 2.25 portrait aspect ratio (crisp high-DPI quality at 1/4th RAM)
    const scaleFactor = 1;
    const baseW = 720;
    const baseH = 1012.5;
    const cardW = baseW * scaleFactor;
    const cardH = baseH * scaleFactor;

    // Grab serialized Avatar SVG
    const svgEl = avatarContainerRef.current?.querySelector('svg');
    let avatarImgPromise;

    if (svgEl) {
      const svgStr = new XMLSerializer().serializeToString(svgEl);
      const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
      const blobUrl = URL.createObjectURL(blob);
      const img = new Image();
      avatarImgPromise = new Promise((resolve) => {
        img.onload = () => {
          URL.revokeObjectURL(blobUrl);
          resolve(img);
        };
        img.onerror = () => resolve(null);
        img.src = blobUrl;
      });
    } else {
      avatarImgPromise = Promise.resolve(null);
    }

    avatarImgPromise.then((avatarImg) => {
      // Paint Front in Ultra-HD
      const canvasFront = document.createElement('canvas');
      canvasFront.width = cardW;
      canvasFront.height = cardH;
      const ctxFront = canvasFront.getContext('2d');
      if (ctxFront) {
        ctxFront.imageSmoothingEnabled = true;
        ctxFront.imageSmoothingQuality = 'high';
        ctxFront.scale(scaleFactor, scaleFactor);
        drawCardFront(ctxFront, baseW, baseH, avatarImg, currentUser, partner);
        setFrontUrl(canvasFront.toDataURL('image/png'));
      }

      // Paint Back in Ultra-HD
      const canvasBack = document.createElement('canvas');
      canvasBack.width = cardW;
      canvasBack.height = cardH;
      const ctxBack = canvasBack.getContext('2d');
      if (ctxBack) {
        ctxBack.imageSmoothingEnabled = true;
        ctxBack.imageSmoothingQuality = 'high';
        ctxBack.scale(scaleFactor, scaleFactor);
        drawCardBack(ctxBack, baseW, baseH, currentUser, partner, daysTogether);
        setBackUrl(canvasBack.toDataURL('image/png'));
      }
    });

    // Paint Custom Repeating Strap in HD (generate only once since it is static)
    if (!strapGeneratedRef.current) {
      strapGeneratedRef.current = true;
      const strapCanvas = document.createElement('canvas');
      strapCanvas.width = 384;
      strapCanvas.height = 768;
      const sCtx = strapCanvas.getContext('2d');
      if (sCtx) {
        sCtx.imageSmoothingEnabled = true;
        sCtx.imageSmoothingQuality = 'high';
        sCtx.scale(2, 2);
        sCtx.fillStyle = '#181926';
        sCtx.fillRect(0, 0, 192, 384);

        // Strap stitched borders
        sCtx.fillStyle = '#F472B6';
        sCtx.fillRect(10, 0, 4, 384);
        sCtx.fillRect(178, 0, 4, 384);

        // Text along strap
        sCtx.save();
        sCtx.translate(192, 0);
        sCtx.rotate(Math.PI / 2);
        sCtx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        sCtx.font = 'bold 22px "SF Mono", Monaco, Consolas, monospace';
        sCtx.textAlign = 'center';
        sCtx.fillText('✦ LOVI SANCTUARY ✦ LOVI SANCTUARY ✦', 192, 102);
        sCtx.restore();

        setStrapUrl(strapCanvas.toDataURL('image/png'));
      }
    }
  }, [
    currentUser?.name,
    currentUser?.avatar?.skin,
    currentUser?.avatar?.hair,
    currentUser?.avatar?.eyes,
    currentUser?.avatar?.mouth,
    currentUser?.avatar?.outfit,
    partner?.name,
    daysTogether
  ]);

  return (
    <>
      {/* High-Resolution Offscreen Avatar Source for crisp canvas texture serialization */}
      <div 
        style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden', opacity: 0, pointerEvents: 'none' }}
        aria-hidden="true"
      >
        <div ref={avatarContainerRef}>
          <AvatarRenderer avatar={currentUser?.avatar} size={500} />
        </div>
      </div>

      {/* Lanyard Desktop Widget - Hanging directly from top OS Taskbar in the corner */}
      <div
        className="lanyard-taskbar-widget"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        style={{
          position: 'absolute',
          top: '38px',
          right: '12px',
          width: '160px',
          height: '270px',
          zIndex: 95,
          pointerEvents: 'auto',
          opacity: 1,
          filter: isHovered 
            ? 'drop-shadow(0 14px 28px rgba(0,0,0,0.55)) saturate(1.1)' 
            : 'drop-shadow(0 8px 18px rgba(0,0,0,0.38)) saturate(1.02)'
        }}
        title="Your Sanctuary Resident Badge • Drag to swing • Click card to flip!"
      >
        {/* Retro Taskbar Clamp Fastener */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: '50%',
            transform: 'translateX(-50%)',
            width: '28px',
            height: '9px',
            background: 'linear-gradient(180deg, #F1F5F9 0%, #94A3B8 50%, #475569 100%)',
            borderRadius: '2px 2px 4px 4px',
            boxShadow: '0 2px 6px rgba(0,0,0,0.4)',
            zIndex: 10,
            border: '1.5px solid #334155',
            pointerEvents: 'none'
          }}
        />

        {frontUrl && (
          <Lanyard
            frontImage={frontUrl}
            backImage={backUrl || frontUrl}
            strapImage={strapUrl || undefined}
            strapColor="#181926"
            cardColor="#1A1D2E"
            orientation="portrait"
            finish="glossy"
            size={0.74}
            strapLength={0.24}
            strapWidth={0.52}
            metal="silver"
            gravity={1.1}
            damping={0.45}
            elasticity={0.6}
            breeze={0.35}
            interactive={true}
            intro={true}
          />
        )}

        {/* Hover Action Pill: Flip / Inspect Full Badge */}
        <div
          style={{
            position: 'absolute',
            bottom: '-6px',
            left: '50%',
            transform: 'translateX(-50%)',
            display: 'flex',
            gap: '4px',
            alignItems: 'center',
            opacity: isHovered ? 1 : 0,
            pointerEvents: isHovered ? 'auto' : 'none',
            transition: 'opacity 0.25s ease',
            zIndex: 100
          }}
        >
          <button
            onClick={() => setIsInspectOpen(true)}
            style={{
              background: 'linear-gradient(135deg, rgba(30, 27, 46, 0.95), rgba(15, 12, 25, 0.95))',
              backdropFilter: 'blur(10px)',
              color: '#F9FAFB',
              fontSize: '0.66rem',
              fontWeight: 800,
              letterSpacing: '0.04em',
              padding: '3px 10px',
              borderRadius: '999px',
              whiteSpace: 'nowrap',
              border: '1.5px solid rgba(244, 114, 182, 0.45)',
              boxShadow: '0 4px 14px rgba(0,0,0,0.5)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '4px'
            }}
            title="Inspect crystal-clear front and back view"
          >
            <span>✦ VIEW CARD</span>
          </button>
        </div>
      </div>

      {/* Inspect Modal: Crystal-clear side-by-side view of Front and Back */}
      {isInspectOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            background: 'rgba(8, 10, 20, 0.82)',
            backdropFilter: 'blur(12px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1.5rem',
            animation: 'fadeInModal 0.2s ease-out'
          }}
          onClick={() => setIsInspectOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: 'linear-gradient(145deg, #181B2E, #111322)',
              border: '1.5px solid rgba(244, 114, 182, 0.35)',
              borderRadius: '24px',
              padding: '1.75rem',
              maxWidth: '820px',
              width: '100%',
              boxShadow: '0 24px 60px rgba(0, 0, 0, 0.75)',
              display: 'flex',
              flexDirection: 'column',
              gap: '1.25rem',
              maxHeight: '92vh',
              overflowY: 'auto'
            }}
          >
            {/* Modal Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '10px',
                    background: 'linear-gradient(135deg, #EC4899, #8B5CF6)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#FFFFFF'
                  }}
                >
                  <ShieldCheck size={20} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#FFFFFF', letterSpacing: '0.02em' }}>
                    SANCTUARY RESIDENT ID
                  </h3>
                  <p style={{ margin: 0, fontSize: '0.75rem', color: '#94A3B8' }}>
                    Authenticated keycard • Both front and back sides in Ultra HD
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsInspectOpen(false)}
                style={{
                  background: 'rgba(255, 255, 255, 0.08)',
                  border: '1px solid rgba(255, 255, 255, 0.15)',
                  borderRadius: '999px',
                  padding: '6px',
                  cursor: 'pointer',
                  color: '#CBD5E1',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Side-by-Side Cards Display */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                gap: '1.5rem',
                justifyItems: 'center',
                alignItems: 'center'
              }}
            >
              {/* Front Card */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.6rem' }}>
                <div
                  style={{
                    position: 'relative',
                    width: '280px',
                    height: '394px',
                    borderRadius: '20px',
                    overflow: 'hidden',
                    boxShadow: '0 16px 36px rgba(0, 0, 0, 0.5)',
                    border: '2px solid rgba(255, 255, 255, 0.25)'
                  }}
                >
                  {frontUrl ? (
                    <img
                      src={frontUrl}
                      alt="Sanctuary ID Card Front"
                      style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
                    />
                  ) : (
                    <div style={{ width: '100%', height: '100%', background: '#1A1D2E' }} />
                  )}
                </div>
                <div
                  style={{
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    letterSpacing: '0.06em',
                    color: '#F472B6',
                    textTransform: 'uppercase'
                  }}
                >
                  ✦ FRONT SIDE: CITIZEN IDENTITY
                </div>
              </div>

              {/* Back Card */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.6rem' }}>
                <div
                  style={{
                    position: 'relative',
                    width: '280px',
                    height: '394px',
                    borderRadius: '20px',
                    overflow: 'hidden',
                    boxShadow: '0 16px 36px rgba(0, 0, 0, 0.5)',
                    border: '2px solid rgba(255, 255, 255, 0.25)'
                  }}
                >
                  {backUrl ? (
                    <img
                      src={backUrl}
                      alt="Sanctuary ID Card Back"
                      style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
                    />
                  ) : (
                    <div style={{ width: '100%', height: '100%', background: '#1A1D2E' }} />
                  )}
                </div>
                <div
                  style={{
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    letterSpacing: '0.06em',
                    color: '#FDA4AF',
                    textTransform: 'uppercase'
                  }}
                >
                  ✦ BACK SIDE: PAIR KEYCARD
                </div>
              </div>
            </div>

            {/* Bottom Info Bar */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                paddingTop: '0.75rem',
                borderTop: '1px solid rgba(255, 255, 255, 0.1)',
                fontSize: '0.75rem',
                color: '#94A3B8'
              }}
            >
              <span>Tip: Click and drag the hanging lanyard to swing it, or click the 3D card directly to flip it!</span>
              <button
                onClick={() => setIsInspectOpen(false)}
                style={{
                  background: 'linear-gradient(135deg, #EC4899, #BE185D)',
                  color: '#FFFFFF',
                  fontWeight: 700,
                  fontSize: '0.78rem',
                  padding: '6px 16px',
                  borderRadius: '10px',
                  border: 'none',
                  cursor: 'pointer'
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes fadeInModal {
          from { opacity: 0; transform: scale(0.97); }
          to { opacity: 1; transform: scale(1); }
        }
        @media (max-width: 820px) {
          .lanyard-taskbar-widget {
            right: 8px !important;
            transform: scale(0.85);
            transform-origin: top right;
          }
        }
        @media (max-width: 480px) {
          .lanyard-taskbar-widget {
            right: 4px !important;
            transform: scale(0.74);
            transform-origin: top right;
          }
        }
      `}</style>
    </>
  );
}
