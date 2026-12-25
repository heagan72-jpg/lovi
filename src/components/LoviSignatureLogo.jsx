import React, { useState, useId } from 'react';
import { playPopSound } from '../utils/soundEffects';

/**
 * LoviSignatureLogo
 * Beautiful handwritten calligraphy wordmark with dynamic write-on pen stroke animation,
 * cute heart dot on 'i', smooth swash underline loop, and interactive tap-to-replay.
 */
export default function LoviSignatureLogo({ size = 'normal', interactive = true, className = '' }) {
  const [animCycle, setAnimCycle] = useState(0);
  const idPrefix = useId().replace(/:/g, '');

  const isSmall = size === 'small';
  const isLarge = size === 'large';

  const width = isSmall ? 92 : (isLarge ? 144 : 112);
  const height = isSmall ? 32 : (isLarge ? 50 : 38);

  const handleClick = (e) => {
    if (!interactive) return;
    try {
      playPopSound();
    } catch {}
    setAnimCycle(prev => prev + 1);
  };

  return (
    <div 
      key={animCycle}
      className={`lovi-signature-logo-container ${className}`}
      onClick={handleClick}
      title="Lovi ~ Tap to replay handwritten flourish ✨"
      style={{ 
        position: 'relative', 
        display: 'inline-flex', 
        alignItems: 'center',
        userSelect: 'none',
        lineHeight: 1,
        cursor: interactive ? 'pointer' : 'default',
        padding: '2px 0'
      }}
    >
      <style>{`
        @keyframes loviWordWrite_${idPrefix} {
          0% {
            clip-path: inset(0 100% 0 0);
          }
          22%, 92% {
            clip-path: inset(0 0% 0 0);
          }
          98%, 100% {
            clip-path: inset(0 100% 0 0);
          }
        }

        @keyframes loviPenTip_${idPrefix} {
          0% {
            transform: translate(2px, 18px) scale(0);
            opacity: 0;
          }
          3% {
            transform: translate(6px, 10px) scale(1);
            opacity: 1;
          }
          8% {
            transform: translate(16px, 24px) scale(1);
            opacity: 1;
          }
          13% {
            transform: translate(28px, 16px) scale(1);
            opacity: 1;
          }
          18% {
            transform: translate(40px, 22px) scale(1);
            opacity: 1;
          }
          22% {
            transform: translate(54px, 18px) scale(1.1);
            opacity: 1;
          }
          25%, 92% {
            transform: translate(54px, 18px) scale(0);
            opacity: 0;
          }
          98%, 100% {
            opacity: 0;
          }
        }

        @keyframes loviHeartDot_${idPrefix} {
          0%, 20% {
            opacity: 0;
            transform: scale(0);
          }
          25% {
            opacity: 1;
            transform: scale(1.5);
          }
          30%, 92% {
            opacity: 1;
            transform: scale(1);
          }
          98%, 100% {
            opacity: 0;
            transform: scale(0);
          }
        }

        @keyframes loviSwashDraw_${idPrefix} {
          0%, 24% {
            stroke-dashoffset: 240;
            opacity: 0;
          }
          26% {
            opacity: 1;
          }
          42%, 92% {
            stroke-dashoffset: 0;
            opacity: 1;
          }
          98%, 100% {
            stroke-dashoffset: 240;
            opacity: 0;
          }
        }

        @keyframes loviFlourishTwinkle_${idPrefix} {
          0%, 39% {
            opacity: 0;
            transform: scale(0) rotate(0deg);
          }
          45% {
            opacity: 1;
            transform: scale(1.4) rotate(45deg);
          }
          52%, 92% {
            opacity: 0.95;
            transform: scale(1) rotate(90deg);
          }
          98%, 100% {
            opacity: 0;
            transform: scale(0);
          }
        }

        .lovi-word-reveal-${idPrefix} {
          animation: loviWordWrite_${idPrefix} 7.5s cubic-bezier(0.42, 0, 0.2, 1) infinite;
        }

        .lovi-pen-sparkle-${idPrefix} {
          animation: loviPenTip_${idPrefix} 7.5s cubic-bezier(0.42, 0, 0.2, 1) infinite;
          pointer-events: none;
        }

        .lovi-heart-dot-${idPrefix} {
          transform-origin: 49.5px 7.5px;
          animation: loviHeartDot_${idPrefix} 7.5s cubic-bezier(0.34, 1.56, 0.64, 1) infinite;
        }

        .lovi-swash-${idPrefix} {
          stroke-dasharray: 240;
          stroke-dashoffset: 240;
          animation: loviSwashDraw_${idPrefix} 7.5s cubic-bezier(0.42, 0, 0.25, 1) infinite;
        }

        .lovi-sparkle-${idPrefix} {
          transform-origin: 98px 33px;
          animation: loviFlourishTwinkle_${idPrefix} 7.5s ease-in-out infinite;
        }

        .lovi-svg-wrap-${idPrefix} {
          filter: drop-shadow(0 2px 5px rgba(224, 83, 60, 0.25));
          transition: transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
        }

        .lovi-signature-logo-container:hover .lovi-svg-wrap-${idPrefix} {
          transform: scale(1.04);
        }
        .lovi-signature-logo-container:active .lovi-svg-wrap-${idPrefix} {
          transform: scale(0.97);
        }
      `}</style>

      <div className={`lovi-svg-wrap-${idPrefix}`}>
        <svg
          width={width}
          height={height}
          viewBox="0 0 120 44"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          style={{ overflow: 'visible', display: 'block' }}
        >
          <defs>
            <linearGradient id={`loviGrad_${idPrefix}`} x1="0%" y1="0%" x2="100%" y2="80%">
              <stop offset="0%" stopColor="#FF7A60" />
              <stop offset="50%" stopColor="#E0533C" />
              <stop offset="100%" stopColor="#C24128" />
            </linearGradient>
          </defs>

          {/* Flowing handwritten wordmark (Dancing Script with dotless i for dedicated heart dot) */}
          <g className={`lovi-word-reveal-${idPrefix}`}>
            <text
              x="1"
              y="25"
              fill={`url(#loviGrad_${idPrefix})`}
              stroke={`url(#loviGrad_${idPrefix})`}
              strokeWidth="0.35"
              style={{
                fontFamily: '"Dancing Script", "Caveat", "Sacramento", cursive',
                fontSize: '30px',
                fontWeight: 700,
                letterSpacing: '0.4px'
              }}
            >
              Lov&#305;
            </text>
          </g>

          {/* Golden pen tip sparkle that travels with the stroke */}
          <g className={`lovi-pen-sparkle-${idPrefix}`}>
            <circle cx="0" cy="0" r="2.2" fill="#FEF08A" />
            <circle cx="0" cy="0" r="1.1" fill="#FFFFFF" />
            <path d="M 0 -3.5 L 0.8 -0.8 L 3.5 0 L 0.8 0.8 L 0 3.5 L -0.8 0.8 L -3.5 0 L -0.8 -0.8 Z" fill="#F59E0B" />
          </g>

          {/* Sweet heart dot on the 'i' that pops in as pen lifts */}
          <g className={`lovi-heart-dot-${idPrefix}`}>
            <path
              d="M 49.5 5.8 C 48.5 4.3 46.7 5 46.7 6.4 C 46.7 7.8 49.5 9.8 49.5 9.8 C 49.5 9.8 52.3 7.8 52.3 6.4 C 52.3 5 50.5 4.3 49.5 5.8 Z"
              fill={`url(#loviGrad_${idPrefix})`}
            />
          </g>

          {/* Flowing Calligraphic Underline Swash */}
          <path
            d="M 3 29 C 24 37, 54 38, 80 29 C 93 24, 102 27, 98 33 C 94 37, 74 38, 56 37 C 34 36, 16 33, 8 30"
            fill="none"
            stroke={`url(#loviGrad_${idPrefix})`}
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={`lovi-swash-${idPrefix}`}
          />

          {/* Twinkle sparkle at the swash loop */}
          <g className={`lovi-sparkle-${idPrefix}`}>
            <path
              d="M 98 33 Q 98 29 96 29 Q 98 29 98 25 Q 98 29 100 29 Q 98 29 98 33 Z"
              fill="#E07A5F"
            />
            <circle cx="98" cy="29" r="1.1" fill="#FEF08A" />
          </g>
        </svg>
      </div>
    </div>
  );
}
