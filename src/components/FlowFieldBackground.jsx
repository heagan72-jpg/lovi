import React, { useState, useEffect } from 'react';
import FlowField from '@/components/ui/flow-field';

/**
 * FlowFieldBackground (KokonutUI Wind Streamlines)
 * 
 * Dynamic wind streamline field that parts around the cursor, swirls in its wake,
 * and scatters wind gusts on click.
 * 
 * Automatically adapts streamline colors, opacity, and ambient stars to the active user theme:
 * - Midnight / Dark: Starlit luminous cosmic streamers with gentle starfield
 * - Cedar / Forest: Organic pine/sage natural breeze
 * - Rose: Soft dusty rose floral wind
 * - Default / Cream: Warm humanist linen streamlines
 */
export default function FlowFieldBackground({
  className = '',
  overlayOpacity = 0.35,
  darkTheme,
  isFixed = true,
  density = 0.9,
  speed = 0.85,
  interactive = true,
  children
}) {
  const [themeState, setThemeState] = useState(() => {
    if (typeof document !== 'undefined') {
      const theme = document.documentElement.getAttribute('data-theme') || 'default';
      const isDark = theme === 'midnight' || theme === 'dark';
      return { theme, isDark };
    }
    return { theme: 'default', isDark: false };
  });

  useEffect(() => {
    const updateTheme = () => {
      const theme = document.documentElement.getAttribute('data-theme') || 'default';
      const isDark = theme === 'midnight' || theme === 'dark';
      setThemeState({ theme, isDark });
    };

    updateTheme();
    const observer = new MutationObserver(updateTheme);
    observer.observe(document.documentElement, { 
      attributes: true, 
      attributeFilter: ['data-theme', 'style', 'class'] 
    });
    return () => observer.disconnect();
  }, []);

  const effectiveDark = darkTheme !== undefined ? darkTheme : themeState.isDark;

  // Streamline color matching the user's active theme palette
  let streamlineColor = 'rgba(60, 50, 44, 0.42)'; // default warm charcoal on linen
  if (effectiveDark) {
    streamlineColor = 'rgba(175, 205, 235, 0.65)'; // luminous starlight cyan/blue
  } else if (themeState.theme === 'forest') {
    streamlineColor = 'rgba(52, 90, 65, 0.48)'; // pine forest green
  } else if (themeState.theme === 'rose') {
    streamlineColor = 'rgba(195, 85, 110, 0.45)'; // soft rose petal
  } else if (themeState.theme === 'cedar') {
    streamlineColor = 'rgba(120, 80, 50, 0.42)'; // warm cedar amber
  }

  return (
    <div
      className={`flow-field-bg-root ${className}`}
      style={{
        position: isFixed ? 'fixed' : 'absolute',
        inset: 0,
        width: '100vw',
        height: '100vh',
        zIndex: 0,
        pointerEvents: 'none',
        overflow: 'hidden',
        backgroundColor: 'var(--bg-main, #FBF8F4)',
        transition: 'background-color 0.3s ease'
      }}
    >
      {/* Background Starfield Twinkle for Night/Midnight theme */}
      {effectiveDark && (
        <div 
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage: `radial-gradient(1px 1px at 20px 30px, rgba(255,255,255,0.7), transparent),
                              radial-gradient(1.5px 1.5px at 120px 180px, rgba(255,255,255,0.85), transparent),
                              radial-gradient(1px 1px at 240px 90px, rgba(255,255,255,0.6), transparent),
                              radial-gradient(1.5px 1.5px at 380px 290px, rgba(143,168,133,0.75), transparent),
                              radial-gradient(1px 1px at 520px 140px, rgba(255,255,255,0.5), transparent),
                              radial-gradient(1.5px 1.5px at 700px 350px, rgba(139,162,196,0.8), transparent),
                              radial-gradient(1px 1px at 850px 210px, rgba(255,255,255,0.65), transparent),
                              radial-gradient(1.5px 1.5px at 980px 420px, rgba(255,255,255,0.7), transparent)`,
            backgroundSize: '1100px 600px',
            opacity: 0.55,
            zIndex: 0,
            pointerEvents: 'none'
          }}
        />
      )}

      {/* KokonutUI Wind Flow Field (Streamlines) */}
      <div 
        style={{
          position: 'absolute',
          inset: 0,
          color: streamlineColor,
          zIndex: 1,
          pointerEvents: 'none'
        }}
      >
        <FlowField 
          density={density}
          speed={speed}
          interactive={interactive}
          className="w-full h-full"
        />
      </div>

      {/* Gentle Radial Vignette Mask to keep foreground content perfectly legible */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: 2,
          pointerEvents: 'none',
          background: `radial-gradient(circle at 50% 40%, transparent 45%, var(--bg-main, #FBF8F4) 95%)`,
          opacity: typeof overlayOpacity === 'number' ? overlayOpacity : 0.45,
          transition: 'background 0.3s ease'
        }}
      />

      {/* Optional Children slot */}
      {children && (
        <div style={{ position: 'relative', zIndex: 10, pointerEvents: 'auto' }}>
          {children}
        </div>
      )}
    </div>
  );
}

export { FlowFieldBackground };
