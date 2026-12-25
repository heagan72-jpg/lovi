import React, { useState, useEffect, useRef } from 'react';

/**
 * Split-flap theme palette generator.
 * Harmonizes with the ReunionTimeWidget theme presets:
 * midnight | glass (ivory) | parchment | material (sage) | rose
 */
const getFlipColors = (themeId, isAccent = false) => {
  switch (themeId) {
    case 'midnight':
      return {
        topBg: '#131A28',
        bottomBg: '#1B2538',
        textColor: isAccent ? '#F59E0B' : '#F8FAFC',
        creaseColor: '#0A0E17',
        border: '1px solid rgba(245, 158, 11, 0.25)',
        shadow: '0 4px 14px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.1)',
        notchBg: '#18202F'
      };
    case 'parchment':
      return {
        topBg: '#2E2215',
        bottomBg: '#3B2D1D',
        textColor: isAccent ? '#D97706' : '#FAF3E3',
        creaseColor: '#1A130A',
        border: '1px solid rgba(216, 204, 163, 0.35)',
        shadow: '0 4px 14px rgba(40, 25, 10, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.08)',
        notchBg: '#F7F3E9'
      };
    case 'material': // Quiet Sage
      return {
        topBg: '#1A2A1E',
        bottomBg: '#233728',
        textColor: isAccent ? '#86EFAC' : '#F1F6F0',
        creaseColor: '#0E1710',
        border: '1px solid rgba(196, 215, 194, 0.35)',
        shadow: '0 4px 14px rgba(15, 30, 20, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.08)',
        notchBg: '#EDF3EC'
      };
    case 'rose': // Blush Velvet
      return {
        topBg: '#2A181C',
        bottomBg: '#382026',
        textColor: isAccent ? '#F472B6' : '#FFF0F3',
        creaseColor: '#170C0F',
        border: '1px solid rgba(243, 207, 208, 0.35)',
        shadow: '0 4px 14px rgba(35, 15, 20, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.08)',
        notchBg: '#FCF3F3'
      };
    case 'glass': // Atelier Ivory
    default:
      return {
        topBg: '#221D1B',
        bottomBg: '#2E2825',
        textColor: isAccent ? '#E07A5F' : '#FAF7F2',
        creaseColor: '#14100E',
        border: '1px solid rgba(44, 38, 34, 0.25)',
        shadow: '0 4px 14px rgba(35, 28, 24, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.1)',
        notchBg: '#FFFFFF'
      };
  }
};

/**
 * 3D Mechanical Split-Flap Single Digit Card
 * Features realistic 3D perspective, top/bottom half split, horizontal axle crease,
 * and a 60fps mechanical flip animation that drops down when the digit changes.
 */
function FlipDigit({ digit, themeColors, isCompact = false }) {
  const [currentVal, setCurrentVal] = useState(digit);
  const [prevVal, setPrevVal] = useState(digit);
  const [isFlipping, setIsFlipping] = useState(false);
  const [flipKey, setFlipKey] = useState(0);
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    if (digit !== currentVal) {
      setPrevVal(currentVal);
      setCurrentVal(digit);
      setIsFlipping(true);
      setFlipKey(k => k + 1);

      const timer = setTimeout(() => {
        setIsFlipping(false);
      }, 550);

      return () => clearTimeout(timer);
    }
  }, [digit, currentVal]);

  return (
    <div
      className={`reunion-flip-digit ${isCompact ? 'reunion-flip-digit-compact' : ''}`}
      style={{
        '--flip-top-bg': themeColors.topBg,
        '--flip-bottom-bg': themeColors.bottomBg,
        '--flip-text-color': themeColors.textColor,
        '--flip-notch-bg': themeColors.notchBg,
        border: themeColors.border,
        boxShadow: themeColors.shadow
      }}
    >
      {/* Static Top Flap Plate (Shows new/current digit) */}
      <div className="reunion-flip-half reunion-flip-top">
        <span>{currentVal}</span>
      </div>

      {/* Static Bottom Flap Plate (Shows old digit while flipping, then current) */}
      <div className="reunion-flip-half reunion-flip-bottom">
        <span>{isFlipping ? prevVal : currentVal}</span>
      </div>

      {/* Realistic Center Split Axle Seam */}
      <div 
        className="reunion-flip-seam" 
        style={{ backgroundColor: themeColors.creaseColor }} 
      />

      {/* 3D Falling Flap Leaf */}
      {isFlipping && (
        <div key={flipKey} className="reunion-flip-leaf reunion-animate-flip">
          {/* Front Face: Top half of OLD digit */}
          <div className="reunion-flip-half reunion-flip-top reunion-leaf-front">
            <span>{prevVal}</span>
          </div>
          {/* Back Face: Bottom half of NEW digit */}
          <div className="reunion-flip-half reunion-flip-bottom reunion-leaf-back">
            <span>{currentVal}</span>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * 2-Digit Mechanical Flip Unit (Tens & Ones) with Label
 */
function FlipUnit({ value, label, themeColors, isAccent = false, isCompact = false }) {
  const str = String(Math.max(0, value)).padStart(2, '0');
  const digits = str.split('').map(Number);

  return (
    <div className={`reunion-flip-unit ${isCompact ? 'reunion-flip-unit-compact' : ''}`}>
      <div className="reunion-flip-digits-row">
        {digits.map((d, idx) => (
          <FlipDigit
            key={`digit-${idx}`}
            digit={d}
            themeColors={themeColors}
            isCompact={isCompact}
          />
        ))}
      </div>
      <div 
        className="reunion-flip-unit-label"
      >
        {label}
      </div>
    </div>
  );
}

/**
 * Full 4-Column Mechanical Flip Clock Countdown Display
 * Units: [DAYS] [HOURS] [MINS] [SECS]
 */
export default function FlipCountdownDisplay({
  days = 0,
  hours = 0,
  minutes = 0,
  seconds = 0,
  theme = 'midnight',
  compact = false
}) {
  const standardColors = getFlipColors(theme, false);
  const accentColors = getFlipColors(theme, true);

  return (
    <div className={`reunion-flip-board ${compact ? 'reunion-flip-board-compact' : ''}`}>
      <FlipUnit
        value={days}
        label="DAYS"
        themeColors={standardColors}
        isCompact={compact}
      />
      <FlipUnit
        value={hours}
        label="HOURS"
        themeColors={standardColors}
        isCompact={compact}
      />
      <FlipUnit
        value={minutes}
        label="MINS"
        themeColors={standardColors}
        isCompact={compact}
      />
      <FlipUnit
        value={seconds}
        label="SECS"
        themeColors={accentColors}
        isAccent={true}
        isCompact={compact}
      />
    </div>
  );
}
