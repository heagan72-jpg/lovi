import React, { useState, useEffect, useRef } from 'react';
import { Trash2, RotateCcw, X, Sparkles, Check } from 'lucide-react';
import PaperCrumple from './PaperCrumple';
import { playPaperCrumpleSound, playTrashTossSound } from '../utils/soundEffects';

/**
 * Generates an authentic sticky note image onto an offscreen canvas
 * and exports as a PNG data URL for Three.js texturing.
 */
function generateNoteTexture(note, width = 320, height = 400) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Background note color
  ctx.fillStyle = note.color || '#FEF08A';
  ctx.fillRect(0, 0, width, height);

  // Subtle paper grain & gradient
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.25)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0.08)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Subtle ruled or dot pattern
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.04)';
  ctx.lineWidth = 1;
  for (let y = 70; y < height - 50; y += 28) {
    ctx.beginPath();
    ctx.moveTo(24, y);
    ctx.lineTo(width - 24, y);
    ctx.stroke();
  }

  // Pushpin at top center
  const pinX = width / 2;
  const pinY = 22;
  ctx.save();
  // Pin shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
  ctx.beginPath();
  ctx.ellipse(pinX + 2, pinY + 6, 8, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Pin head
  const pinGrad = ctx.createRadialGradient(pinX - 2, pinY - 2, 1, pinX, pinY, 9);
  pinGrad.addColorStop(0, '#FF7676');
  pinGrad.addColorStop(0.7, '#D32F2F');
  pinGrad.addColorStop(1, '#9A0007');
  ctx.fillStyle = pinGrad;
  ctx.beginPath();
  ctx.arc(pinX, pinY, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Text formatting
  ctx.fillStyle = '#292E28';
  ctx.font = 'bold 22px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Caveat", cursive, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';

  const marginX = 28;
  const maxWidth = width - marginX * 2;
  const lineHeight = 28;
  let startY = 64;

  const words = (note.text || '').split(' ');
  let currentLine = '';

  for (let i = 0; i < words.length; i++) {
    const testLine = currentLine ? `${currentLine} ${words[i]}` : words[i];
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && i > 0) {
      ctx.fillText(currentLine, marginX, startY);
      currentLine = words[i];
      startY += lineHeight;
      if (startY > height - 80) {
        currentLine += '...';
        break;
      }
    } else {
      currentLine = testLine;
    }
  }
  if (currentLine) {
    ctx.fillText(currentLine, marginX, startY);
  }

  // Author signature at bottom right
  ctx.font = 'italic 16px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.fillStyle = '#555555';
  ctx.textAlign = 'right';
  ctx.fillText(`— ${note.author || 'Anonymous'}`, width - 28, height - 36);

  return canvas.toDataURL('image/png');
}

export default function CrumpleNoteModal({ note, onClose, onDelete }) {
  const [noteImg, setNoteImg] = useState('');
  const [crumpleState, setCrumpleState] = useState('flat');
  const [resetKey, setResetKey] = useState(0);
  const [isTossing, setIsTossing] = useState(false);
  const audioThrottledRef = useRef(false);

  useEffect(() => {
    if (note) {
      const dataUrl = generateNoteTexture(note, 320, 400);
      setNoteImg(dataUrl);
    }
  }, [note]);

  const handleStateChange = (state) => {
    setCrumpleState(state);
    if (state === 'holding') {
      if (!audioThrottledRef.current) {
        audioThrottledRef.current = true;
        playPaperCrumpleSound();
        setTimeout(() => {
          audioThrottledRef.current = false;
        }, 320);
      }
    } else if (state === 'crumpled') {
      playPaperCrumpleSound();
    }
  };

  const handleConfirmToss = () => {
    setIsTossing(true);
    playTrashTossSound();
    setTimeout(() => {
      onDelete(note.id);
      onClose();
    }, 450);
  };

  const handleReset = () => {
    setResetKey(prev => prev + 1);
    setCrumpleState('flat');
  };

  if (!note) return null;

  return (
    <div 
      className="crumple-modal-overlay"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        background: 'rgba(15, 12, 19, 0.75)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
        animation: 'fadeIn 0.2s ease-out'
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !isTossing) onClose();
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '460px',
          background: 'var(--bg-card, #ffffff)',
          borderRadius: '1.25rem',
          border: '1px solid rgba(255, 255, 255, 0.2)',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          transform: isTossing ? 'scale(0.85) translateY(40px) rotate(8deg)' : 'scale(1)',
          opacity: isTossing ? 0 : 1,
          transition: 'transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.4s ease'
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '1rem 1.25rem',
            borderBottom: '1px solid var(--border-subtle, rgba(0, 0, 0, 0.08))',
            background: 'var(--bg-card-header, rgba(245, 243, 240, 0.7))'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontSize: '1.25rem' }}>🗑️</span>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main, #292E28)' }}>
                Crumple to Discard
              </h3>
              <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--text-muted, #71717A)' }}>
                Interactive 3D paper simulation
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--text-muted, #71717A)',
              padding: '0.35rem',
              borderRadius: '0.5rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
            title="Cancel"
          >
            <X size={18} />
          </button>
        </div>

        {/* 3D Paper Crumple Stage */}
        <div 
          style={{
            position: 'relative',
            width: '100%',
            height: '420px',
            background: 'radial-gradient(circle at center, rgba(240, 235, 225, 0.8) 0%, rgba(215, 208, 195, 0.95) 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden'
          }}
        >
          {noteImg ? (
            <PaperCrumple
              key={`paper-crumple-${note.id}-${resetKey}`}
              src={noteImg}
              alt="Sticky note to crumple"
              width={280}
              height={350}
              sceneHeight={420}
              releaseBehavior="stay"
              crumpleAmount={0.92}
              crumpleDuration={0.6}
              releaseDuration={0.4}
              foldCount={8}
              foldSharpness={0.65}
              wrinkleDepth={0.8}
              creaseStrength={0.3}
              paperColor={note.color || '#FEF08A'}
              paperTexture={0.12}
              shadow={true}
              shadowOpacity={0.12}
              draggable={true}
              returnToOrigin={false}
              resetKey={resetKey}
              onStateChange={handleStateChange}
            />
          ) : (
            <div style={{ color: '#888', fontSize: '0.85rem' }}>Preparing paper...</div>
          )}

          {/* Interactive Hint Overlay Badge */}
          <div
            style={{
              position: 'absolute',
              top: '12px',
              left: '50%',
              transform: 'translateX(-50%)',
              background: 'rgba(255, 255, 255, 0.85)',
              backdropFilter: 'blur(6px)',
              padding: '0.35rem 0.85rem',
              borderRadius: '999px',
              fontSize: '0.75rem',
              fontWeight: 600,
              color: '#333',
              boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
              pointerEvents: 'none',
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem'
            }}
          >
            {crumpleState === 'holding' ? (
              <>✊ Squeezing paper tightly...</>
            ) : crumpleState === 'crumpled' ? (
              <>🗑️ Note wadded into a paper ball!</>
            ) : (
              <>🖐️ Click & hold paper to crumple and drag</>
            )}
          </div>
        </div>

        {/* Action Controls Footer */}
        <div
          style={{
            padding: '1rem 1.25rem',
            borderTop: '1px solid var(--border-subtle, rgba(0, 0, 0, 0.08))',
            background: 'var(--bg-card, #ffffff)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem'
          }}
        >
          <button
            type="button"
            onClick={handleReset}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              padding: '0.5rem 0.85rem',
              fontSize: '0.8rem',
              fontWeight: 500,
              background: 'var(--bg-secondary, #f4f4f5)',
              color: 'var(--text-main, #333333)',
              border: '1px solid var(--border-subtle, #e4e4e7)',
              borderRadius: '0.6rem',
              cursor: 'pointer',
              transition: 'background 0.2s ease'
            }}
            title="Uncrumple note"
          >
            <RotateCcw size={14} /> Un-crumple
          </button>

          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '0.5rem 0.9rem',
                fontSize: '0.8rem',
                fontWeight: 500,
                background: 'transparent',
                color: 'var(--text-muted, #71717A)',
                border: 'none',
                cursor: 'pointer'
              }}
            >
              Keep Note
            </button>

            <button
              type="button"
              onClick={handleConfirmToss}
              disabled={isTossing}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.5rem 1.1rem',
                fontSize: '0.8rem',
                fontWeight: 600,
                background: '#EF4444',
                color: '#ffffff',
                border: 'none',
                borderRadius: '0.6rem',
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(239, 68, 68, 0.3)',
                transition: 'transform 0.15s ease, background 0.15s ease'
              }}
            >
              <Trash2 size={14} />
              {crumpleState === 'crumpled' ? 'Toss Ball in Trash' : 'Crumple & Toss'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
