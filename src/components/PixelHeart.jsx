import React from 'react';

/**
 * PixelHeart - Retro 16-bit Pixel Love Red Heart Icon
 * Perfectly centered horizontally (1px left/right margins) and vertically (2px top/bottom margins)
 */
export default function PixelHeart({ size = 20, className = '', style = {} }) {
  return (
    <svg 
      xmlns="http://www.w3.org/2000/svg" 
      viewBox="0 0 16 16" 
      width={size} 
      height={size} 
      className={className}
      style={{ 
        display: 'block', 
        shapeRendering: 'crispEdges',
        flexShrink: 0,
        ...style 
      }}
    >
      {/* Outer Outline (Deep Crimson #7F1D1D) - Centered in 16x16 */}
      <rect x="3" y="2" width="3" height="1" fill="#7F1D1D" />
      <rect x="10" y="2" width="3" height="1" fill="#7F1D1D" />
      <rect x="2" y="3" width="1" height="1" fill="#7F1D1D" />
      <rect x="6" y="3" width="1" height="1" fill="#7F1D1D" />
      <rect x="9" y="3" width="1" height="1" fill="#7F1D1D" />
      <rect x="13" y="3" width="1" height="1" fill="#7F1D1D" />
      <rect x="1" y="4" width="1" height="3" fill="#7F1D1D" />
      <rect x="7" y="4" width="2" height="1" fill="#7F1D1D" />
      <rect x="14" y="4" width="1" height="3" fill="#7F1D1D" />
      <rect x="2" y="7" width="1" height="1" fill="#7F1D1D" />
      <rect x="13" y="7" width="1" height="1" fill="#7F1D1D" />
      <rect x="3" y="8" width="1" height="1" fill="#7F1D1D" />
      <rect x="12" y="8" width="1" height="1" fill="#7F1D1D" />
      <rect x="4" y="9" width="1" height="1" fill="#7F1D1D" />
      <rect x="11" y="9" width="1" height="1" fill="#7F1D1D" />
      <rect x="5" y="10" width="1" height="1" fill="#7F1D1D" />
      <rect x="10" y="10" width="1" height="1" fill="#7F1D1D" />
      <rect x="6" y="11" width="1" height="1" fill="#7F1D1D" />
      <rect x="9" y="11" width="1" height="1" fill="#7F1D1D" />
      <rect x="7" y="12" width="2" height="1" fill="#7F1D1D" />
      <rect x="7" y="13" width="2" height="1" fill="#7F1D1D" />

      {/* Main Radiant Pixel Love Red Fill (#EF4444) */}
      <rect x="3" y="3" width="3" height="1" fill="#EF4444" />
      <rect x="10" y="3" width="3" height="1" fill="#EF4444" />
      <rect x="2" y="4" width="5" height="1" fill="#EF4444" />
      <rect x="9" y="4" width="5" height="1" fill="#EF4444" />
      <rect x="2" y="5" width="12" height="1" fill="#EF4444" />
      <rect x="2" y="6" width="12" height="1" fill="#EF4444" />
      <rect x="3" y="7" width="10" height="1" fill="#EF4444" />
      <rect x="4" y="8" width="8" height="1" fill="#EF4444" />
      <rect x="5" y="9" width="6" height="1" fill="#EF4444" />
      <rect x="6" y="10" width="4" height="1" fill="#EF4444" />
      <rect x="7" y="11" width="2" height="1" fill="#EF4444" />
      <rect x="7" y="12" width="2" height="1" fill="#EF4444" />

      {/* Bottom/Right Ruby Red Depth Shading (#DC2626) */}
      <rect x="11" y="6" width="2" height="1" fill="#DC2626" />
      <rect x="10" y="7" width="2" height="1" fill="#DC2626" />
      <rect x="9" y="8" width="2" height="1" fill="#DC2626" />
      <rect x="8" y="9" width="2" height="1" fill="#DC2626" />
      <rect x="7" y="10" width="2" height="1" fill="#DC2626" />
      <rect x="8" y="11" width="1" height="1" fill="#DC2626" />
      <rect x="8" y="12" width="1" height="1" fill="#DC2626" />

      {/* Top-Left Pixel Shine Highlight (#FFFFFF / #FECDD3) */}
      <rect x="3" y="4" width="2" height="1" fill="#FFFFFF" />
      <rect x="3" y="5" width="1" height="1" fill="#FFFFFF" />
      <rect x="10" y="4" width="2" height="1" fill="#FECDD3" />
    </svg>
  );
}
