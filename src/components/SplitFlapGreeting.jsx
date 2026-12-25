import React, { useState, useEffect } from 'react';
import { Moon, Sun } from 'lucide-react';
import { playPopSound } from '../utils/soundEffects';

/**
 * SplitFlapGreeting (High-Performance Mechanical Departure Board)
 * 
 * Authentic airport / train station Solari mechanical split-flap display:
 * - DAY / MORNING: Crisp ivory white mode with stamped jet-charcoal mechanical flaps.
 * - NIGHT: Stealth midnight black mode with luminous warm backlit illuminated font light effect.
 * - Auto-syncs to user's local hour (morning/day vs night) with a quick preview toggle.
 * - Array.from Unicode-safe parsing for clean emoji heart rendering.
 * - GPU-accelerated 60fps mechanical flap drops.
 */
export default function SplitFlapGreeting({
  userGreeting = 'Good day',
  userName = 'Sweetheart',
  icon = '♡',
  userLocalHour = null,
  isNight: propIsNight = null,
  className = ''
}) {
  const [flipKey, setFlipKey] = useState(0);
  const [manualMode, setManualMode] = useState(null); // 'day' | 'night' | null

  // Determine daytime (White mode) vs nighttime (Black mode with glowing font)
  const isNight = manualMode !== null 
    ? manualMode === 'night'
    : (typeof propIsNight === 'boolean'
        ? propIsNight
        : (typeof userLocalHour === 'number'
            ? (userLocalHour < 6 || userLocalHour >= 19)
            : (() => {
                const h = new Date().getHours();
                return h < 6 || h >= 19;
              })()
          )
      );

  const cleanGreeting = (userGreeting || 'Good day').trim().toUpperCase();
  const cleanName = (userName || 'Sweetheart').trim().toUpperCase();

  const lines = [
    cleanGreeting,
    cleanName + (icon ? ` ${icon}` : '')
  ];

  // Trigger smooth mechanical re-flip on click or when greeting/name changes
  useEffect(() => {
    setFlipKey((prev) => prev + 1);
  }, [userGreeting, userName, isNight]);

  const handleManualFlip = () => {
    playPopSound();
    setFlipKey((prev) => prev + 1);
  };

  return (
    <div 
      className={`split-flap-greeting-container ${className}`}
      onClick={handleManualFlip}
      title="Split-flap departure greeting • Tap to re-flip"
      style={{
        display: 'inline-flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        cursor: 'pointer',
        userSelect: 'none',
        marginTop: '0.35rem',
        maxWidth: '100%',
        boxSizing: 'border-box'
      }}
    >
      <style>{`
        /* =====================================================================
           BASE MECHANICAL SOLARI BOARD
           ===================================================================== */
        .solari-board-box {
          --tile-w: clamp(23px, 3.0vw, 32px);
          --tile-h: clamp(34px, 4.4vw, 46px);
          --font-size: clamp(20px, 2.7vw, 27px);
          display: inline-flex;
          flex-direction: column;
          gap: 7px;
          border-radius: 14px;
          padding: 10px 14px;
          max-width: 100%;
          box-sizing: border-box;
          transition: transform 0.15s ease, box-shadow 0.25s ease, background 0.3s ease, border-color 0.3s ease;
        }

        .solari-board-box:hover {
          transform: translateY(-1px);
        }

        .solari-board-box:active {
          transform: translateY(1px);
        }

        .solari-row-strip {
          display: flex;
          align-items: center;
          gap: 4px;
          flex-wrap: nowrap;
          overflow-x: auto;
          scrollbar-width: none;
        }
        .solari-row-strip::-webkit-scrollbar {
          display: none;
        }

        .solari-tile {
          position: relative;
          display: inline-flex;
          flex-direction: column;
          width: var(--tile-w);
          height: var(--tile-h);
          min-width: 22px;
          min-height: 32px;
          border-radius: 5px;
          overflow: hidden;
          flex-shrink: 0;
          perspective: 400px;
          transition: background 0.3s ease, border-color 0.3s ease;
        }

        .solari-tile.is-space {
          width: clamp(10px, 1.4vw, 15px);
          min-width: 10px;
          background: transparent !important;
          border: none !important;
          box-shadow: none !important;
        }

        @media (max-width: 480px) {
          .solari-tile { flex-shrink: 1; min-width: 14px; }
        }

        .solari-tile-top {
          position: relative;
          height: 50%;
          width: 100%;
          overflow: hidden;
          transform-origin: bottom center;
        }

        .solari-tile-bottom {
          position: relative;
          height: 50%;
          width: 100%;
          overflow: hidden;
        }

        .solari-char-top {
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 200%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: "SF Pro Display", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
          font-size: var(--font-size);
          font-weight: 700;
          line-height: 1;
          letter-spacing: 0.02em;
          text-align: center;
          -webkit-font-smoothing: antialiased;
        }

        .solari-char-bottom {
          position: absolute;
          top: -100%;
          left: 0;
          width: 100%;
          height: 200%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: "SF Pro Display", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
          font-size: var(--font-size);
          font-weight: 700;
          line-height: 1;
          letter-spacing: 0.02em;
          text-align: center;
          -webkit-font-smoothing: antialiased;
        }

        /* Center Seam & Pins */
        .solari-seam {
          position: absolute;
          top: 50%;
          left: 0;
          right: 0;
          height: 1px;
          z-index: 5;
          pointer-events: none;
        }

        .solari-pin-l {
          position: absolute;
          top: 50%;
          left: 0;
          width: 2px;
          height: 3px;
          transform: translateY(-50%);
          border-radius: 0 1px 1px 0;
          z-index: 6;
          pointer-events: none;
        }

        .solari-pin-r {
          position: absolute;
          top: 50%;
          right: 0;
          width: 2px;
          height: 3px;
          transform: translateY(-50%);
          border-radius: 1px 0 0 1px;
          z-index: 6;
          pointer-events: none;
        }

        /* =====================================================================
           DAY / MORNING: CRISP HIGH-VISIBILITY WHITE DEPARTURE BOARD
           ===================================================================== */
        .solari-board-box.is-day {
          background: #F4F2EC;
          border: 1.5px solid #D8D2C6;
          box-shadow: 0 4px 18px rgba(0, 0, 0, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.95);
        }

        .solari-board-box.is-day:hover {
          box-shadow: 0 6px 24px rgba(0, 0, 0, 0.12), inset 0 1px 0 rgba(255, 255, 255, 1);
        }

        .solari-board-box.is-day .solari-tile {
          background: #FFFFFF;
          border: 1px solid #CBC5B7;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1), inset 0 1px 0 rgba(255, 255, 255, 0.9);
        }

        .solari-board-box.is-day .solari-tile-top {
          background: linear-gradient(180deg, #FFFFFF 0%, #F5F3EC 100%);
          border-bottom: 0.5px solid rgba(0, 0, 0, 0.12);
        }

        .solari-board-box.is-day .solari-tile-bottom {
          background: linear-gradient(180deg, #EBE6DC 0%, #E0D9CC 100%);
          border-top: 0.5px solid rgba(255, 255, 255, 0.85);
        }

        .solari-board-box.is-day .solari-char-top,
        .solari-board-box.is-day .solari-char-bottom {
          color: #18181B;
          font-weight: 700;
          text-shadow: none;
        }

        .solari-board-box.is-day .solari-icon-heart {
          color: #E11D48 !important;
          font-size: calc(var(--font-size) + 1px) !important;
          filter: drop-shadow(0 1px 2px rgba(225, 29, 72, 0.25)) !important;
        }

        .solari-board-box.is-day .solari-seam {
          background: rgba(0, 0, 0, 0.18);
          box-shadow: 0 0.5px 0 rgba(255, 255, 255, 0.6);
        }

        .solari-board-box.is-day .solari-pin-l,
        .solari-board-box.is-day .solari-pin-r {
          background: #8C8578;
        }

        .solari-board-box.is-day .solari-tile.animate-flip .solari-tile-top {
          animation: solariDropDayKey 0.3s cubic-bezier(0.4, 0, 0.2, 1) forwards;
        }

        @keyframes solariDropDayKey {
          0% { transform: rotateX(0deg); }
          40% { transform: rotateX(-95deg); filter: brightness(0.86); }
          100% { transform: rotateX(0deg); filter: brightness(1); }
        }

        /* =====================================================================
           NIGHT: BLACK DEPARTURE BOARD WITH LUMINOUS ILLUMINATED FONT LIGHT
           ===================================================================== */
        .solari-board-box.is-night {
          background: #0C0D12;
          border: 1.5px solid #1D202A;
          box-shadow: 0 6px 24px rgba(0, 0, 0, 0.65), 0 0 25px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.07);
        }

        .solari-board-box.is-night:hover {
          box-shadow: 0 8px 30px rgba(0, 0, 0, 0.8), 0 0 35px rgba(254, 240, 138, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.12);
        }

        .solari-board-box.is-night .solari-tile {
          background: #13141B;
          border: 1px solid #232633;
          box-shadow: 0 2px 6px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.07);
          color: #FFFFFF;
        }

        .solari-board-box.is-night .solari-tile-top {
          background: linear-gradient(180deg, #1F222C 0%, #14161F 100%);
          border-bottom: 0.5px solid #08090C;
        }

        .solari-board-box.is-night .solari-tile-bottom {
          background: linear-gradient(180deg, #111218 0%, #0A0B0E 100%);
          border-top: 0.5px solid rgba(255, 255, 255, 0.04);
        }

        /* REALISTIC ILLUMINATED NIGHTTIME FONT LIGHT EFFECT - CLEAN & HIGH-VISIBILITY */
        .solari-board-box.is-night .solari-char-top,
        .solari-board-box.is-night .solari-char-bottom {
          color: #FFFDF8;
          font-weight: 700;
          text-shadow: 
            0 0 1px rgba(255, 255, 255, 0.8),
            0 0 4px rgba(253, 230, 138, 0.45);
          filter: none;
          -webkit-font-smoothing: antialiased;
        }

        .solari-board-box.is-night .solari-icon-heart {
          color: #FB7185 !important;
          text-shadow: 
            0 0 4px rgba(251, 113, 133, 0.6) !important;
          filter: none !important;
        }

        .solari-board-box.is-night .solari-seam {
          background: #07080B;
          box-shadow: 0 1px 0 rgba(255, 255, 255, 0.04);
        }

        .solari-board-box.is-night .solari-pin-l,
        .solari-board-box.is-night .solari-pin-r {
          background: #060709;
        }

        .solari-board-box.is-night .solari-tile.animate-flip .solari-tile-top {
          animation: solariDropNightKey 0.3s cubic-bezier(0.4, 0, 0.2, 1) forwards;
        }

        @keyframes solariDropNightKey {
          0% { transform: rotateX(0deg); }
          40% { transform: rotateX(-95deg); filter: brightness(0.65); }
          100% { transform: rotateX(0deg); filter: brightness(1); }
        }
      `}</style>

      <h2 className="visually-hidden">{(userGreeting || 'Good day').trim()}, {(userName || 'Sweetheart').trim()}</h2>
      {/* The Split-Flap Departure Board Box (decorative; the heading above carries the words) */}
      <div className={`solari-board-box ${isNight ? 'is-night' : 'is-day'}`} aria-hidden="true">
        {lines.map((lineText, rowIdx) => {
          const chars = Array.from(lineText);
          return (
            <div key={`${rowIdx}-${flipKey}`} className="solari-row-strip">
              {chars.map((char, charIdx) => {
                const isSpace = char === ' ';
                const isHeart = /[♡❤]|\p{Extended_Pictographic}/u.test(char);
                const animDelay = `${(rowIdx * 0.12 + charIdx * 0.022).toFixed(3)}s`;

                if (isSpace) {
                  return <div key={charIdx} className="solari-tile is-space" />;
                }

                return (
                  <div 
                    key={charIdx} 
                    className="solari-tile animate-flip"
                    style={{ animationDelay: animDelay }}
                  >
                    {/* Top half */}
                    <div 
                      className="solari-tile-top"
                      style={{ animationDelay: animDelay }}
                    >
                      <div className={`solari-char-top ${isHeart ? 'solari-icon-heart' : ''}`}>
                        {char}
                      </div>
                    </div>

                    {/* Bottom half */}
                    <div className="solari-tile-bottom">
                      <div className={`solari-char-bottom ${isHeart ? 'solari-icon-heart' : ''}`}>
                        {char}
                      </div>
                    </div>

                    {/* Mechanical Center Line & Hinges */}
                    <div className="solari-seam" />
                    <div className="solari-pin-l" />
                    <div className="solari-pin-r" />
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>

      {/* Day / night preview switch */}
      <button
        type="button"
        className="splitflap-mode-btn"
        onClick={(e) => {
          e.stopPropagation();
          playPopSound();
          setManualMode(prev => (prev === 'night' ? 'day' : prev === 'day' ? null : (isNight ? 'day' : 'night')));
          setFlipKey(k => k + 1);
        }}
        title={manualMode ? 'Back to automatic day and night' : 'Preview the other mode'}
      >
        {isNight ? <Moon size={13} aria-hidden="true" /> : <Sun size={13} aria-hidden="true" />}
        <span>{isNight ? 'Night' : 'Day'}{manualMode ? ' (manual)' : ''}</span>
      </button>
    </div>
  );
}
