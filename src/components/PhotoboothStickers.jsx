import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Sparkles, Smile, Heart, Coffee, Star, X, Plus, Minus, Move } from 'lucide-react';
import AvatarRenderer from './AvatarRenderer';

export const PHOTOBOOTH_EMOJI_STICKERS = [
  '💖', '✨', '🧸', '🍓', '🎀', '🌸', '📸', '🎞️', 
  '☕', '💌', '💫', '🧁', '🥂', '🛸', '🍕', '👽', '🤠', '⭐'
];

export const AVATAR_POSES = [
  { id: 'peace', name: 'Peace Sign', emoji: '✌️', emotion: 'smile', badge: '✌️' },
  { id: 'heart', name: 'Heart Hands', emoji: '🫶', emotion: 'joyful', badge: '🫶' },
  { id: 'wink', name: 'Playful Wink', emoji: '😉', emotion: 'wink', badge: '✨' },
  { id: 'coffee', name: 'Cozy Sip', emoji: '☕', emotion: 'smile', badge: '☕' },
  { id: 'sleepy', name: 'Sleepy Cute', emoji: '😴', emotion: 'sleep', badge: '💤' },
  { id: 'sparkle', name: 'Sparkle Star', emoji: '🌟', emotion: 'joyful', badge: '💖' },
];

/**
 * Generates dynamic avatar stickers based on both characters
 */
export function getAvailableAvatarStickers(currentUser, partner) {
  const stickers = [];

  // Current User Poses
  AVATAR_POSES.forEach(pose => {
    stickers.push({
      id: `user_${pose.id}`,
      type: 'avatar',
      target: 'user',
      label: `${currentUser?.name || 'You'} ${pose.emoji}`,
      avatar: currentUser?.avatar || {},
      emotion: pose.emotion,
      badge: pose.badge,
      characterName: currentUser?.name || 'You'
    });
  });

  // Partner Poses
  if (partner) {
    AVATAR_POSES.forEach(pose => {
      stickers.push({
        id: `partner_${pose.id}`,
        type: 'avatar',
        target: 'partner',
        label: `${partner?.name || 'Partner'} ${pose.emoji}`,
        avatar: partner?.avatar || {},
        emotion: pose.emotion,
        badge: pose.badge,
        characterName: partner?.name || 'Partner'
      });
    });

    // Duo Together Stickers
    stickers.push({
      id: 'duo_hug',
      type: 'duo',
      label: 'Sweet Hug 🤗',
      userAvatar: currentUser?.avatar || {},
      partnerAvatar: partner?.avatar || {},
      badge: '💕'
    });
    stickers.push({
      id: 'duo_cheers',
      type: 'duo',
      label: 'Cheers Toast 🥂',
      userAvatar: currentUser?.avatar || {},
      partnerAvatar: partner?.avatar || {},
      badge: '🥂'
    });
    stickers.push({
      id: 'duo_love',
      type: 'duo',
      label: 'Love Note 💌',
      userAvatar: currentUser?.avatar || {},
      partnerAvatar: partner?.avatar || {},
      badge: '💌'
    });
  }

  return stickers;
}

/**
 * Interactive draggable sticker overlay on top of the photobooth strip
 */
const STICKER_STRIP_WIDTH = 233;

export function PhotoboothStickerOverlay({
  stickers = [],
  onUpdateStickers,
  containerRef,
  currentUser,
  partner,
  readOnly = false
}) {
  const [selectedStickerId, setSelectedStickerId] = useState(null);
  const dragRef = useRef(null);
  // Sticker graphics are drawn for a 233px strip; scale them with the real one so the preview matches the print
  const [stripWidth, setStripWidth] = useState(STICKER_STRIP_WIDTH);
  useEffect(() => {
    const el = containerRef?.current;
    if (!el) return;
    const watch = new ResizeObserver(() => { if (el.clientWidth) setStripWidth(el.clientWidth); });
    watch.observe(el);
    return () => watch.disconnect();
  }, [containerRef]);

  // Clean up any lingering drag state on unmount
  useEffect(() => {
    return () => {
      dragRef.current = null;
    };
  }, []);

  // Handle Drag Move
  const handlePointerDown = (e, stickerId) => {
    if (readOnly || !stickerId) return;
    e.stopPropagation();
    setSelectedStickerId(stickerId);

    const container = containerRef?.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();

    const clientX = e.clientX ?? e.touches?.[0]?.clientX;
    const clientY = e.clientY ?? e.touches?.[0]?.clientY;
    if (clientX === undefined || clientY === undefined) return;

    const sticker = (stickers || []).find(s => s && s.id === stickerId);
    if (!sticker) return;

    dragRef.current = {
      stickerId,
      startX: clientX,
      startY: clientY,
      startStickerX: sticker.x,
      startStickerY: sticker.y,
      rectW: rect.width || 1,
      rectH: rect.height || 1,
    };

    const targetStickerId = stickerId;

    const handlePointerMove = (moveEvt) => {
      const activeDrag = dragRef.current;
      if (!activeDrag || activeDrag.stickerId !== targetStickerId) return;

      const curX = moveEvt.clientX ?? moveEvt.touches?.[0]?.clientX;
      const curY = moveEvt.clientY ?? moveEvt.touches?.[0]?.clientY;
      if (curX === undefined || curY === undefined) return;

      const deltaX = (curX - activeDrag.startX) / (activeDrag.rectW || 1);
      const deltaY = (curY - activeDrag.startY) / (activeDrag.rectH || 1);

      const newX = Math.max(0.04, Math.min(0.96, activeDrag.startStickerX + deltaX));
      const newY = Math.max(0.04, Math.min(0.96, activeDrag.startStickerY + deltaY));

      onUpdateStickers(prev => {
        if (!Array.isArray(prev)) return [];
        return prev.map(s => {
          if (!s || s.id !== targetStickerId) return s;
          return { ...s, x: newX, y: newY };
        });
      });
    };

    const handlePointerUp = () => {
      dragRef.current = null;
      window.removeEventListener('mousemove', handlePointerMove);
      window.removeEventListener('mouseup', handlePointerUp);
      window.removeEventListener('touchmove', handlePointerMove);
      window.removeEventListener('touchend', handlePointerUp);
    };

    window.addEventListener('mousemove', handlePointerMove);
    window.addEventListener('mouseup', handlePointerUp);
    window.addEventListener('touchmove', handlePointerMove);
    window.addEventListener('touchend', handlePointerUp);
  };

  const handleScaleSticker = (e, stickerId, delta) => {
    e.stopPropagation();
    onUpdateStickers(prev => {
      if (!Array.isArray(prev)) return [];
      return prev.filter(Boolean).map(s => {
        if (!s || s.id !== stickerId) return s;
        const nextScale = Math.max(0.6, Math.min(2.4, (s.scale || 1) + delta));
        return { ...s, scale: nextScale };
      });
    });
  };

  const handleDeleteSticker = (e, stickerId) => {
    e.stopPropagation();
    onUpdateStickers(prev => {
      if (!Array.isArray(prev)) return [];
      return prev.filter(s => s && s.id !== stickerId);
    });
    if (selectedStickerId === stickerId) setSelectedStickerId(null);
  };

  return (
    <div 
      className="photobooth-stickers-overlay"
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        pointerEvents: readOnly ? 'none' : 'auto',
        overflow: 'hidden',
        zIndex: 10
      }}
      onClick={() => setSelectedStickerId(null)}
    >
      {(stickers || []).filter(Boolean).map(sticker => {
        if (!sticker || !sticker.id) return null;
        const isSelected = selectedStickerId === sticker.id && !readOnly;
        const scale = (sticker.scale || 1.0) * (stripWidth / STICKER_STRIP_WIDTH);
        const isDragging = dragRef.current?.stickerId === sticker.id;

        return (
          <div
            key={sticker.id}
            onMouseDown={(e) => handlePointerDown(e, sticker.id)}
            onTouchStart={(e) => handlePointerDown(e, sticker.id)}
            style={{
              position: 'absolute',
              left: `${sticker.x * 100}%`,
              top: `${sticker.y * 100}%`,
              transform: `translate(-50%, -50%) scale(${scale})`,
              cursor: readOnly ? 'default' : 'grab',
              userSelect: 'none',
              touchAction: 'none',
              zIndex: isSelected ? 20 : 12,
              filter: isSelected ? 'drop-shadow(0 4px 10px rgba(0,0,0,0.35))' : 'drop-shadow(0 2px 5px rgba(0,0,0,0.22))',
              transition: isDragging ? 'none' : 'transform 0.12s ease'
            }}
          >
            {/* Sticker Graphic */}
            {sticker.type === 'avatar' ? (
              <div style={{ position: 'relative', width: 44, height: 44 }}>
                <AvatarRenderer
                  avatar={sticker.avatar}
                  emotion={sticker.emotion}
                  size={44}
                  className="rounded-full shadow-md"
                />
                {sticker.badge && (
                  <div style={{
                    position: 'absolute',
                    bottom: -2,
                    right: -2,
                    fontSize: '14px',
                    lineHeight: 1,
                    filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.3))'
                  }}>
                    {sticker.badge}
                  </div>
                )}
              </div>
            ) : sticker.type === 'duo' ? (
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center', background: 'rgba(255,255,255,0.92)', padding: '3px 6px', borderRadius: '999px', border: '1.5px solid rgba(0,0,0,0.12)', boxShadow: '0 2px 6px rgba(0,0,0,0.15)' }}>
                <div style={{ marginRight: -6, zIndex: 1 }}>
                  <AvatarRenderer avatar={sticker.userAvatar} emotion="joyful" size={28} />
                </div>
                <div style={{ zIndex: 2 }}>
                  <AvatarRenderer avatar={sticker.partnerAvatar} emotion="smile" size={28} />
                </div>
                <span style={{ marginLeft: 4, fontSize: '13px' }}>{sticker.badge || '💕'}</span>
              </div>
            ) : (
              <div style={{ 
                fontSize: `${28 * (sticker.baseSize || 1)}px`, 
                lineHeight: 1,
                textShadow: '0 1px 3px rgba(0,0,0,0.35)' 
              }}>
                {sticker.emoji || sticker.content}
              </div>
            )}

            {/* Selection Controls (Scale & Remove) */}
            {isSelected && (
              <div 
                style={{
                  position: 'absolute',
                  top: -26,
                  left: '50%',
                  transform: 'translateX(-50%)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '3px',
                  backgroundColor: 'rgba(24, 24, 27, 0.92)',
                  backdropFilter: 'blur(4px)',
                  padding: '2px 5px',
                  borderRadius: '999px',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
                  zIndex: 30
                }}
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={(e) => handleScaleSticker(e, sticker.id, 0.15)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#FFFFFF',
                    padding: '2px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center'
                  }}
                  title="Make larger"
                >
                  <Plus size={11} />
                </button>
                <button
                  type="button"
                  onClick={(e) => handleScaleSticker(e, sticker.id, -0.15)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#FFFFFF',
                    padding: '2px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center'
                  }}
                  title="Make smaller"
                >
                  <Minus size={11} />
                </button>
                <button
                  type="button"
                  onClick={(e) => handleDeleteSticker(e, sticker.id)}
                  style={{
                    background: '#EF4444',
                    border: 'none',
                    color: '#FFFFFF',
                    borderRadius: '50%',
                    width: 14,
                    height: 14,
                    padding: 0,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginLeft: 2
                  }}
                  title="Remove sticker"
                >
                  <X size={9} strokeWidth={3} />
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/**
 * Sticker Tray for choosing emojis and character avatar poses
 */
export function PhotoboothStickerTray({
  currentUser,
  partner,
  onAddSticker,
  placedCount = 0
}) {
  const [activeTab, setActiveTab] = useState('avatars'); // 'avatars' | 'emojis'
  const avatarStickers = getAvailableAvatarStickers(currentUser, partner);

  const handleSelectSticker = (item) => {
    // Generate randomized friendly position near center of strip
    const randomOffsetX = (Math.random() - 0.5) * 0.4;
    const randomOffsetY = (Math.random() - 0.5) * 0.4;

    const newSticker = {
      id: `stk_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      x: Math.max(0.15, Math.min(0.85, 0.5 + randomOffsetX)),
      y: Math.max(0.15, Math.min(0.85, 0.5 + randomOffsetY)),
      scale: 1.0,
      rotation: 0,
      ...item
    };

    onAddSticker(newSticker);
  };

  return (
    <div 
      className="photobooth-sticker-tray"
      style={{
        backgroundColor: 'var(--bg-card, #FFFFFF)',
        border: '1.5px solid var(--border-subtle, rgba(0,0,0,0.08))',
        borderRadius: '16px',
        padding: '0.85rem',
        marginTop: '0.85rem',
        boxShadow: 'var(--shadow-sm, 0 2px 8px rgba(0,0,0,0.04))',
        width: '100%',
        maxWidth: '100%',
        boxSizing: 'border-box'
      }}
    >
      {/* Header with Tabs */}
      <div 
        style={{ 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'space-between', 
          flexWrap: 'wrap',
          gap: '0.45rem',
          marginBottom: '0.65rem' 
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', whiteSpace: 'nowrap' }}>
          <Sparkles size={15} style={{ color: '#EAB308', flexShrink: 0 }} />
          <span style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-main, #1C1917)' }}>
            Custom Couple Stickers
          </span>
          {placedCount > 0 && (
            <span style={{ fontSize: '0.7rem', backgroundColor: 'var(--bg-muted, #F4F4F5)', padding: '2px 7px', borderRadius: '999px', fontWeight: 600, color: 'var(--text-muted, #71717A)', lineHeight: 1 }}>
              {placedCount} placed
            </span>
          )}
        </div>

        <div style={{ display: 'flex', gap: '3px', background: 'var(--bg-muted, #F4F4F5)', padding: '2px', borderRadius: '999px', flexShrink: 0 }}>
          <button
            type="button"
            onClick={() => setActiveTab('avatars')}
            style={{
              background: activeTab === 'avatars' ? 'var(--bg-card, #FFFFFF)' : 'none',
              border: 'none',
              borderRadius: '999px',
              padding: '3px 9px',
              fontSize: '0.74rem',
              fontWeight: activeTab === 'avatars' ? 700 : 500,
              color: activeTab === 'avatars' ? 'var(--primary-dark, #18181B)' : 'var(--text-muted, #71717A)',
              cursor: 'pointer',
              boxShadow: activeTab === 'avatars' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
              transition: 'all 0.15s ease'
            }}
          >
            🎭 Chibi Poses
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('emojis')}
            style={{
              background: activeTab === 'emojis' ? 'var(--bg-card, #FFFFFF)' : 'none',
              border: 'none',
              borderRadius: '999px',
              padding: '3px 9px',
              fontSize: '0.74rem',
              fontWeight: activeTab === 'emojis' ? 700 : 500,
              color: activeTab === 'emojis' ? 'var(--primary-dark, #18181B)' : 'var(--text-muted, #71717A)',
              cursor: 'pointer',
              boxShadow: activeTab === 'emojis' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
              transition: 'all 0.15s ease'
            }}
          >
            ✨ Emojis
          </button>
        </div>
      </div>

      {/* Sticker Options Shelf */}
      {activeTab === 'avatars' ? (
        <div 
          className="scroll-pills-row"
          style={{
            display: 'flex',
            gap: '0.55rem',
            overflowX: 'auto',
            paddingBottom: '4px',
            paddingTop: '2px',
            scrollbarWidth: 'none',
            msOverflowStyle: 'none',
            WebkitOverflowScrolling: 'touch'
          }}
        >
          {avatarStickers.map(stk => (
            <button
              key={stk.id}
              type="button"
              onClick={() => handleSelectSticker(stk)}
              style={{
                flexShrink: 0,
                background: 'none',
                border: '1.5px solid rgba(0,0,0,0.06)',
                borderRadius: '12px',
                padding: '6px 8px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '3px',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                backgroundColor: 'rgba(0,0,0,0.02)'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.borderColor = 'var(--primary, #E11D48)';
                e.currentTarget.style.backgroundColor = 'rgba(225, 29, 72, 0.04)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'none';
                e.currentTarget.style.borderColor = 'rgba(0,0,0,0.06)';
                e.currentTarget.style.backgroundColor = 'rgba(0,0,0,0.02)';
              }}
            >
              {stk.type === 'avatar' ? (
                <div style={{ position: 'relative', width: 36, height: 36 }}>
                  <AvatarRenderer avatar={stk.avatar} emotion={stk.emotion} size={36} />
                  <span style={{ position: 'absolute', bottom: -2, right: -2, fontSize: '11px', lineHeight: 1 }}>{stk.badge}</span>
                </div>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  <div style={{ marginRight: -5, zIndex: 1 }}>
                    <AvatarRenderer avatar={stk.userAvatar} emotion="joyful" size={24} />
                  </div>
                  <div style={{ zIndex: 2 }}>
                    <AvatarRenderer avatar={stk.partnerAvatar} emotion="smile" size={24} />
                  </div>
                  <span style={{ marginLeft: 2, fontSize: '11px' }}>{stk.badge}</span>
                </div>
              )}
              <span style={{ fontSize: '0.68rem', fontWeight: 600, color: 'var(--text-main, #3F3F46)', whiteSpace: 'nowrap' }}>
                {stk.label}
              </span>
            </button>
          ))}
        </div>
      ) : (
        <div 
          className="scroll-pills-row"
          style={{
            display: 'flex',
            gap: '0.45rem',
            overflowX: 'auto',
            paddingBottom: '4px',
            paddingTop: '2px',
            scrollbarWidth: 'none',
            msOverflowStyle: 'none',
            WebkitOverflowScrolling: 'touch'
          }}
        >
          {PHOTOBOOTH_EMOJI_STICKERS.map((emoji, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleSelectSticker({ type: 'emoji', emoji, label: emoji })}
              style={{
                flexShrink: 0,
                width: 38,
                height: 38,
                borderRadius: '10px',
                border: '1.5px solid rgba(0,0,0,0.06)',
                backgroundColor: 'rgba(0,0,0,0.02)',
                fontSize: '20px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'scale(1.15)';
                e.currentTarget.style.borderColor = 'var(--primary, #E11D48)';
                e.currentTarget.style.backgroundColor = 'rgba(225, 29, 72, 0.05)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'none';
                e.currentTarget.style.borderColor = 'rgba(0,0,0,0.06)';
                e.currentTarget.style.backgroundColor = 'rgba(0,0,0,0.02)';
              }}
            >
              {emoji}
            </button>
          ))}
        </div>
      )}

      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted, #71717A)', textAlign: 'center', marginTop: '0.55rem', lineHeight: 1.4 }}>
        Tap any sticker to place on your photobooth strip. Drag to move, tap to resize or remove ✨
      </div>
    </div>
  );
}

const avatarImages = new Map();

/** The avatar's own SVG as an image a canvas can draw, so a chibi sticker prints as the chibi. */
function avatarImage(avatar, emotion) {
  const key = JSON.stringify([avatar, emotion]);
  if (!avatarImages.has(key)) {
    avatarImages.set(key, (async () => {
      const holder = document.createElement('div');
      const root = createRoot(holder);
      flushSync(() => root.render(<AvatarRenderer avatar={avatar} emotion={emotion} size={300} />));
      const svg = holder.querySelector('svg');
      svg.setAttribute('width', 300);
      svg.setAttribute('height', 300);
      // An image can't see the page's CSS variables, so write their values in
      const css = getComputedStyle(document.documentElement);
      const markup = new XMLSerializer().serializeToString(svg)
        .replace(/var\((--[\w-]+)(?:,\s*([^()]*))?\)/g, (_, name, fallback) => css.getPropertyValue(name).trim() || fallback || 'none');
      root.unmount();
      const img = new Image();
      img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
      await img.decode();
      return img;
    })().catch(() => null));
  }
  return avatarImages.get(key);
}

/**
 * Draws all placed stickers directly onto an export canvas (Full 4K HD resolution)
 */
export async function drawStickersOnExportCanvas(ctx, stickers = [], canvasWidth, canvasHeight, currentUser, partner) {
  if (!stickers || stickers.length === 0) return;

  for (const sticker of stickers) {
    if (!sticker) continue;
    const posX = Math.round((sticker.x ?? 0.5) * canvasWidth);
    const posY = Math.round((sticker.y ?? 0.5) * canvasHeight);
    const scale = (sticker.scale || 1.0) * (canvasWidth / 300); // 36px emoji at 300 = 12% of the width, same as the 28px preview at 233

    ctx.save();
    ctx.translate(posX, posY);
    ctx.scale(scale, scale);

    if (sticker.type === 'emoji') {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const fontSize = Math.round(36 * (sticker.baseSize || 1));
      ctx.font = `${fontSize}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
      
      // Subtle sticker drop shadow
      ctx.shadowColor = 'rgba(0,0,0,0.35)';
      ctx.shadowBlur = 6;
      ctx.shadowOffsetY = 3;
      ctx.fillText(sticker.emoji || sticker.content || '', 0, 0); // older stickers saved the emoji as `content`
    } else if (sticker.type === 'avatar' || sticker.type === 'duo') {
      const duo = sticker.type === 'duo';
      const [first, second] = await Promise.all(duo
        ? [avatarImage(sticker.userAvatar, 'joyful'), avatarImage(sticker.partnerAvatar, 'smile')]
        : [avatarImage(sticker.avatar, sticker.emotion)]);
      const face = (img, x, r) => {
        ctx.save();
        ctx.beginPath();
        ctx.arc(x, 0, r, 0, Math.PI * 2);
        ctx.fillStyle = '#F4EFE8';
        ctx.fill();
        ctx.clip();
        if (img) ctx.drawImage(img, x - r, -r, r * 2, r * 2);
        ctx.restore();
      };
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (duo) {
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.roundRect(-51, -23, 102, 46, 23);
        ctx.fill();
        face(first, -28, 18);
        face(second, 0, 18);
        ctx.fillStyle = '#18181B';
        ctx.font = '17px sans-serif';
        ctx.fillText(sticker.badge || '💕', 34, 1);
      } else {
        face(first, 0, 28);
        if (sticker.badge) {
          ctx.font = '18px sans-serif';
          ctx.fillText(sticker.badge, 21, 21);
        }
      }
    }

    ctx.restore();
  }
}
