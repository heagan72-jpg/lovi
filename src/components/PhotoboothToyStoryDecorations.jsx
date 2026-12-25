import React from 'react';

/**
 * PhotoboothToyStoryDecorations.jsx
 * High-fidelity, super cute SVG and Canvas graphics for:
 * 1. Toy Story Little Green Men (Aliens): 3 shiny eyes, pointy ears, antenna, expressions (ooo, smile, waving)
 * 2. Pizza Planet Delivery Shuttle: Red checkerboard banners, ringed planet logo, Delivery Shuttle emblem
 * 3. The Claw: Arcade metallic crane claw
 */

// -------------------------------------------------------------
// 1. CUTE 3-EYED ALIEN SVG COMPONENT
// -------------------------------------------------------------
export function CuteAlienSVG({ size = 48, expression = 'ooo', waving = false, style = {} }) {
  const width = size;
  const height = size * 1.05;

  return (
    <svg 
      width={width} 
      height={height} 
      viewBox="0 0 100 105" 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg"
      style={{ display: 'inline-block', verticalAlign: 'middle', filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.25))', ...style }}
    >
      {/* Blue Space Suit */}
      <path 
        d="M26 84 C26 76, 36 74, 50 74 C64 74, 74 76, 74 84 L76 102 C76 103, 74 104, 70 104 L30 104 C26 104, 24 103, 24 102 Z" 
        fill="#2563EB" 
        stroke="#1D4ED8" 
        strokeWidth="2.5" 
      />

      {/* Blue Suit Belt & Buckle */}
      <rect x="27" y="93" width="46" height="5.5" rx="2" fill="#1E40AF" />
      <rect x="46" y="91.5" width="8" height="8.5" rx="1.5" fill="#3B82F6" stroke="#1D4ED8" strokeWidth="1" />

      {/* Pizza Planet Chest Badge */}
      <g transform="translate(60, 81) scale(0.65)">
        <ellipse cx="6" cy="6" rx="7" ry="3.5" fill="none" stroke="#FBBF24" strokeWidth="1.8" transform="rotate(-20 6 6)" />
        <circle cx="6" cy="6" r="4.2" fill="#EF4444" />
        <circle cx="5" cy="5" r="0.9" fill="#FDE047" />
        <circle cx="7" cy="7" r="0.7" fill="#FDE047" />
      </g>

      {/* Left Hand / Arm */}
      {waving ? (
        <g>
          {/* Waving Right Hand */}
          <path d="M72 78 C80 72, 88 64, 88 56 C88 52, 82 50, 78 54 C74 58, 68 68, 68 74" fill="#84CC16" stroke="#4D7C0F" strokeWidth="2" strokeLinecap="round" />
          {/* Fingers */}
          <circle cx="89" cy="53" r="3.2" fill="#84CC16" />
          <circle cx="84" cy="49" r="3" fill="#84CC16" />
          <circle cx="79" cy="48" r="2.8" fill="#84CC16" />
        </g>
      ) : (
        <path d="M72 78 C78 82, 80 88, 76 92 C72 96, 68 93, 67 87" fill="#84CC16" stroke="#4D7C0F" strokeWidth="2" strokeLinecap="round" />
      )}
      <path d="M28 78 C22 82, 20 88, 24 92 C28 96, 32 93, 33 87" fill="#84CC16" stroke="#4D7C0F" strokeWidth="2" strokeLinecap="round" />

      {/* Purple Padded Collar Ring */}
      <ellipse cx="50" cy="74" rx="24" ry="7.5" fill="#9333EA" stroke="#6B21A8" strokeWidth="2.5" />
      <ellipse cx="50" cy="73" rx="21" ry="5.5" fill="#A855F7" />

      {/* Left Pointy Alien Ear */}
      <path d="M28 47 C14 45, 4 36, 6 44 C8 52, 20 55, 27 54 Z" fill="#84CC16" stroke="#4D7C0F" strokeWidth="2" strokeLinejoin="round" />
      <path d="M23 48 C16 47, 10 42, 11 46 C12 50, 18 52, 23 51" fill="#65A30D" opacity="0.6" />

      {/* Right Pointy Alien Ear */}
      <path d="M72 47 C86 45, 96 36, 94 44 C92 52, 80 55, 73 54 Z" fill="#84CC16" stroke="#4D7C0F" strokeWidth="2" strokeLinejoin="round" />
      <path d="M77 48 C84 47, 90 42, 89 46 C88 50, 82 52, 77 51" fill="#65A30D" opacity="0.6" />

      {/* Head Antenna */}
      <path d="M50 30 L50 14" stroke="#4D7C0F" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M50 30 L50 14" stroke="#84CC16" strokeWidth="3" strokeLinecap="round" />
      <circle cx="50" cy="11" r="6" fill="#84CC16" stroke="#4D7C0F" strokeWidth="2" />
      <circle cx="48" cy="9" r="2" fill="#BEF264" />

      {/* Lime Green Chubby Oval Head */}
      <ellipse cx="50" cy="49" rx="27" ry="21" fill="#84CC16" stroke="#4D7C0F" strokeWidth="2.5" />
      <ellipse cx="48" cy="45" rx="24" ry="17" fill="#A3E635" />

      {/* Cheeks / Blush */}
      <ellipse cx="32" cy="57" rx="4.5" ry="2.5" fill="#F472B6" opacity="0.45" />
      <ellipse cx="68" cy="57" rx="4.5" ry="2.5" fill="#F472B6" opacity="0.45" />

      {/* THREE BIG SHINY EYES */}
      {/* Eye Left */}
      <g>
        <ellipse cx="37" cy="44" rx="7.2" ry="8.2" fill="#FFFFFF" stroke="#4D7C0F" strokeWidth="1.8" />
        <ellipse cx="37" cy="44.5" rx="4.4" ry="5.2" fill="#0F172A" />
        {/* Sparkle highlights */}
        <circle cx="35.5" cy="42" r="1.9" fill="#FFFFFF" />
        <circle cx="39" cy="46" r="0.9" fill="#FFFFFF" />
      </g>

      {/* Eye Middle (Center) */}
      <g>
        <ellipse cx="50" cy="41.5" rx="7.8" ry="8.8" fill="#FFFFFF" stroke="#4D7C0F" strokeWidth="1.8" />
        <ellipse cx="50" cy="42" rx="4.8" ry="5.6" fill="#0F172A" />
        {/* Sparkle highlights */}
        <circle cx="48" cy="39.5" r="2.1" fill="#FFFFFF" />
        <circle cx="52" cy="44" r="1.1" fill="#FFFFFF" />
      </g>

      {/* Eye Right */}
      <g>
        <ellipse cx="63" cy="44" rx="7.2" ry="8.2" fill="#FFFFFF" stroke="#4D7C0F" strokeWidth="1.8" />
        <ellipse cx="63" cy="44.5" rx="4.4" ry="5.2" fill="#0F172A" />
        {/* Sparkle highlights */}
        <circle cx="61.5" cy="42" r="1.9" fill="#FFFFFF" />
        <circle cx="65" cy="46" r="0.9" fill="#FFFFFF" />
      </g>

      {/* Mouth Expressions */}
      {expression === 'ooo' ? (
        // The Iconic "Ooooohhh!" Mouth
        <g>
          <ellipse cx="50" cy="59.5" rx="5.2" ry="6.2" fill="#14532D" stroke="#4D7C0F" strokeWidth="1.6" />
          <ellipse cx="50" cy="62" rx="3.5" ry="2.2" fill="#DC2626" />
        </g>
      ) : expression === 'smile' ? (
        // Happy Sweet Grin
        <path d="M42 58 C44 63, 56 63, 58 58" fill="none" stroke="#166534" strokeWidth="2.5" strokeLinecap="round" />
      ) : (
        // Big Open Happy Smile
        <g>
          <path d="M41 57 C41 64, 59 64, 59 57 Z" fill="#14532D" stroke="#4D7C0F" strokeWidth="1.6" />
          <path d="M44 61 C47 64, 53 64, 56 61 Z" fill="#EF4444" />
        </g>
      )}
    </svg>
  );
}

// -------------------------------------------------------------
// 2. PIZZA PLANET LOGO & BADGE SVG
// -------------------------------------------------------------
export function PizzaPlanetBadgeSVG({ width = 160, compact = false }) {
  const height = compact ? width * 0.38 : width * 0.62;

  return (
    <svg 
      width={width} 
      height={height} 
      viewBox={compact ? "0 0 240 90" : "0 0 240 150"} 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg"
      style={{ display: 'block', margin: '0 auto' }}
    >
      {/* Saturn-Style Pizza Planet with Craters/Pepperonis */}
      <g transform="translate(18, 12)">
        {/* Back of the Ring */}
        <path 
          d="M-4 28 C-4 16, 56 8, 86 18" 
          stroke="#DC2626" 
          strokeWidth="6" 
          strokeLinecap="round" 
        />
        {/* Planet Globe */}
        <circle cx="38" cy="28" r="22" fill="#DC2626" />
        {/* Pepperoni Crater Dots */}
        <circle cx="30" cy="22" r="3.2" fill="#FFFFFF" />
        <circle cx="44" cy="18" r="2.8" fill="#FFFFFF" />
        <circle cx="28" cy="34" r="2.5" fill="#FFFFFF" />
        <circle cx="42" cy="31" r="3.6" fill="#FFFFFF" />
        <circle cx="48" cy="24" r="2.2" fill="#FFFFFF" />
        <circle cx="36" cy="40" r="2.5" fill="#FFFFFF" />
        {/* Front of the Ring */}
        <path 
          d="M-10 32 C-8 44, 52 50, 84 34" 
          stroke="#DC2626" 
          strokeWidth="6.5" 
          strokeLinecap="round" 
        />
        <path 
          d="M-8 32 C-6 42, 50 48, 80 34" 
          stroke="#FFFFFF" 
          strokeWidth="2.2" 
          strokeLinecap="round" 
        />
      </g>

      {/* "Pizza" Stylized Retro Script */}
      <text 
        x="92" 
        y="38" 
        fill="#DC2626" 
        fontFamily="'Impact', 'Arial Black', sans-serif" 
        fontStyle="italic" 
        fontSize="34" 
        letterSpacing="1"
      >
        Pizza
      </text>

      {/* "Planet" Stylized Retro Script */}
      <text 
        x="66" 
        y="78" 
        fill="#DC2626" 
        fontFamily="'Impact', 'Arial Black', sans-serif" 
        fontStyle="italic" 
        fontSize="44" 
        letterSpacing="1"
      >
        Planet
      </text>

      {!compact && (
        <>
          {/* "DELIVERY SHUTTLE" Banner Box */}
          <rect x="25" y="94" width="190" height="25" fill="#DC2626" rx="2" />
          <text 
            x="120" 
            y="112" 
            textAnchor="middle" 
            fill="#FFFFFF" 
            fontFamily="'Plus Jakarta Sans', Arial, sans-serif" 
            fontWeight="900" 
            fontSize="15" 
            letterSpacing="2.5"
          >
            DELIVERY SHUTTLE
          </text>

          {/* Subtitle: "SERVING YOUR LOCAL STAR CLUSTER" */}
          <text 
            x="120" 
            y="136" 
            textAnchor="middle" 
            fill="#DC2626" 
            fontFamily="'Plus Jakarta Sans', Arial, sans-serif" 
            fontWeight="800" 
            fontSize="9" 
            letterSpacing="1.2"
          >
            SERVING YOUR LOCAL STAR CLUSTER 🚀
          </text>
        </>
      )}
    </svg>
  );
}

// -------------------------------------------------------------
// 3. THE CLAW ARCADE SVG COMPONENT
// -------------------------------------------------------------
export function TheClawSVG({ width = 70, height = 48 }) {
  return (
    <svg width={width} height={height} viewBox="0 0 100 70" fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* Crane Cable */}
      <line x1="50" y1="0" x2="50" y2="22" stroke="#94A3B8" strokeWidth="4" />
      {/* Cable Joint */}
      <circle cx="50" cy="22" r="5" fill="#475569" stroke="#E2E8F0" strokeWidth="1.5" />
      {/* Claw Base Housing */}
      <path d="M38 28 L62 28 L56 38 L44 38 Z" fill="#64748B" stroke="#94A3B8" strokeWidth="1.5" />
      <circle cx="50" cy="33" r="3" fill="#F59E0B" />

      {/* Left Claw Prong */}
      <path d="M43 38 C40 48, 28 54, 25 64 C23 68, 30 68, 32 64 C36 56, 46 50, 47 38" fill="#CBD5E1" stroke="#475569" strokeWidth="1.5" />
      {/* Center Claw Prong */}
      <path d="M48 38 C48 50, 47 58, 50 68 C51 71, 54 70, 53 66 C51 58, 52 50, 52 38" fill="#E2E8F0" stroke="#475569" strokeWidth="1.5" />
      {/* Right Claw Prong */}
      <path d="M57 38 C60 48, 72 54, 75 64 C77 68, 70 68, 68 64 C64 56, 54 50, 53 38" fill="#CBD5E1" stroke="#475569" strokeWidth="1.5" />
    </svg>
  );
}

// -------------------------------------------------------------
// 4. CHECKERBOARD STRIP (HTML / CSS for Live Strip Preview)
// -------------------------------------------------------------
export function CheckerboardStrip({ height = 12, squareSize = 6, color1 = '#DC2626', color2 = '#FFFFFF' }) {
  return (
    <div 
      style={{
        width: '100%',
        height: `${height}px`,
        backgroundColor: color2,
        backgroundImage: `
          linear-gradient(45deg, ${color1} 25%, transparent 25%), 
          linear-gradient(-45deg, ${color1} 25%, transparent 25%), 
          linear-gradient(45deg, transparent 75%, ${color1} 75%), 
          linear-gradient(-45deg, transparent 75%, ${color1} 75%)
        `,
        backgroundSize: `${squareSize * 2}px ${squareSize * 2}px`,
        backgroundPosition: `0 0, 0 ${squareSize}px, ${squareSize}px -${squareSize}px, -${squareSize}px 0px`,
        borderTop: `1px solid ${color1}`,
        borderBottom: `1px solid ${color1}`,
      }}
    />
  );
}

// =============================================================
// 5. CANVAS DRAWING HELPERS FOR EXPORT & HIGH-RES PHOTO STRIPS
// =============================================================

/**
 * Draw 2-row racing checkerboard pattern on master canvas
 */
export function drawCanvasCheckerboard(ctx, x, y, width, height, squareSize, color1 = '#DC2626', color2 = '#FFFFFF') {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, width, height);
  ctx.clip();

  const cols = Math.ceil(width / squareSize);
  const rows = Math.ceil(height / squareSize);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? color1 : color2;
      ctx.fillRect(x + c * squareSize, y + r * squareSize, squareSize, squareSize);
    }
  }

  // Border lines
  ctx.strokeStyle = color1;
  ctx.lineWidth = Math.max(1, Math.round(squareSize * 0.1));
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + width, y);
  ctx.moveTo(x, y + height);
  ctx.lineTo(x + width, y + height);
  ctx.stroke();

  ctx.restore();
}

/**
 * Draw adorable 3-eyed Toy Story Alien directly on canvas
 */
export function drawCanvasCuteAlien(ctx, cx, cy, size, expression = 'ooo', waving = false) {
  ctx.save();
  const s = size / 100; // normalized to 100px viewBox

  ctx.translate(cx, cy);

  // Blue Suit
  ctx.fillStyle = '#2563EB';
  ctx.strokeStyle = '#1D4ED8';
  ctx.lineWidth = 2.5 * s;
  ctx.beginPath();
  ctx.moveTo((-24) * s, 34 * s);
  ctx.bezierCurveTo((-24) * s, 26 * s, (-14) * s, 24 * s, 0, 24 * s);
  ctx.bezierCurveTo(14 * s, 24 * s, 24 * s, 26 * s, 24 * s, 34 * s);
  ctx.lineTo(26 * s, 50 * s);
  ctx.lineTo((-26) * s, 50 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Belt
  ctx.fillStyle = '#1E40AF';
  ctx.fillRect((-23) * s, 42 * s, 46 * s, 5 * s);
  ctx.fillStyle = '#60A5FA';
  ctx.fillRect((-4) * s, 41 * s, 8 * s, 7 * s);

  // Purple Collar
  ctx.fillStyle = '#9333EA';
  ctx.strokeStyle = '#6B21A8';
  ctx.lineWidth = 2.5 * s;
  ctx.beginPath();
  ctx.ellipse(0, 24 * s, 24 * s, 7.5 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Ears
  ctx.fillStyle = '#84CC16';
  ctx.strokeStyle = '#4D7C0F';
  ctx.lineWidth = 2 * s;

  // Left Ear
  ctx.beginPath();
  ctx.moveTo((-22) * s, (-3) * s);
  ctx.bezierCurveTo((-36) * s, (-5) * s, (-46) * s, (-14) * s, (-44) * s, (-6) * s);
  ctx.bezierCurveTo((-42) * s, 2 * s, (-30) * s, 5 * s, (-23) * s, 4 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Right Ear
  ctx.beginPath();
  ctx.moveTo(22 * s, (-3) * s);
  ctx.bezierCurveTo(36 * s, (-5) * s, 46 * s, (-14) * s, 44 * s, (-6) * s);
  ctx.bezierCurveTo(42 * s, 2 * s, 30 * s, 5 * s, 23 * s, 4 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Antenna Stalk
  ctx.strokeStyle = '#4D7C0F';
  ctx.lineWidth = 3.5 * s;
  ctx.beginPath();
  ctx.moveTo(0, (-20) * s);
  ctx.lineTo(0, (-38) * s);
  ctx.stroke();

  // Antenna Ball
  ctx.fillStyle = '#84CC16';
  ctx.beginPath();
  ctx.arc(0, (-40) * s, 6.5 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Head
  ctx.fillStyle = '#84CC16';
  ctx.beginPath();
  ctx.ellipse(0, 0, 27 * s, 21 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cheeks
  ctx.fillStyle = 'rgba(244, 114, 182, 0.45)';
  ctx.beginPath();
  ctx.ellipse((-18) * s, 8 * s, 4.5 * s, 2.5 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(18 * s, 8 * s, 4.5 * s, 2.5 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // 3 Eyes
  const drawEye = (ex, ey, rx, ry) => {
    // White
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#4D7C0F';
    ctx.lineWidth = 1.8 * s;
    ctx.beginPath();
    ctx.ellipse(ex, ey, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Pupil
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.ellipse(ex, ey + 0.5 * s, rx * 0.6, ry * 0.65, 0, 0, Math.PI * 2);
    ctx.fill();

    // Glint
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(ex - rx * 0.25, ey - ry * 0.3, rx * 0.28, 0, Math.PI * 2);
    ctx.arc(ex + rx * 0.28, ey + ry * 0.2, rx * 0.14, 0, Math.PI * 2);
    ctx.fill();
  };

  drawEye((-13) * s, (-5) * s, 7.2 * s, 8.2 * s);
  drawEye(0, (-7.5) * s, 7.8 * s, 8.8 * s);
  drawEye(13 * s, (-5) * s, 7.2 * s, 8.2 * s);

  // Mouth
  if (expression === 'ooo') {
    ctx.fillStyle = '#14532D';
    ctx.strokeStyle = '#4D7C0F';
    ctx.lineWidth = 1.6 * s;
    ctx.beginPath();
    ctx.ellipse(0, 10.5 * s, 5.2 * s, 6.2 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.ellipse(0, 13 * s, 3.5 * s, 2.2 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = '#166534';
    ctx.lineWidth = 2.5 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 6 * s, 6 * s, 0.2 * Math.PI, 0.8 * Math.PI, false);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draw iconic Pizza Planet Logo with Delivery Shuttle banner on master canvas
 */
export function drawCanvasPizzaPlanetLogo(ctx, cx, cy, width) {
  ctx.save();
  ctx.translate(cx, cy);

  const scale = width / 240;

  // 1. Ring behind
  ctx.strokeStyle = '#DC2626';
  ctx.lineWidth = 6 * scale;
  ctx.beginPath();
  ctx.ellipse(-40 * scale, -25 * scale, 30 * scale, 12 * scale, -0.35, Math.PI * 0.9, Math.PI * 2.1);
  ctx.stroke();

  // 2. Planet Globe
  ctx.fillStyle = '#DC2626';
  ctx.beginPath();
  ctx.arc(-40 * scale, -25 * scale, 19 * scale, 0, Math.PI * 2);
  ctx.fill();

  // Pepperoni Craters
  ctx.fillStyle = '#FFFFFF';
  const dots = [
    [-48, -30, 2.8],
    [-35, -34, 2.4],
    [-50, -20, 2.2],
    [-37, -22, 3.2],
    [-32, -28, 2.0],
    [-42, -15, 2.2]
  ];
  dots.forEach(([dx, dy, r]) => {
    ctx.beginPath();
    ctx.arc(dx * scale, dy * scale, r * scale, 0, Math.PI * 2);
    ctx.fill();
  });

  // 3. Ring in front
  ctx.strokeStyle = '#DC2626';
  ctx.lineWidth = 6 * scale;
  ctx.beginPath();
  ctx.ellipse(-40 * scale, -25 * scale, 30 * scale, 12 * scale, -0.35, 0, Math.PI);
  ctx.stroke();

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2 * scale;
  ctx.beginPath();
  ctx.ellipse(-40 * scale, -25 * scale, 28 * scale, 10 * scale, -0.35, 0.1, Math.PI * 0.9);
  ctx.stroke();

  // 4. "Pizza" Text
  ctx.fillStyle = '#DC2626';
  ctx.font = `italic 900 ${Math.round(28 * scale)}px 'Impact', 'Arial Black', sans-serif`;
  ctx.fillText('Pizza', 0, -22 * scale);

  // 5. "Planet" Text
  ctx.font = `italic 900 ${Math.round(38 * scale)}px 'Impact', 'Arial Black', sans-serif`;
  ctx.fillText('Planet', -16 * scale, 14 * scale);

  // 6. DELIVERY SHUTTLE Box
  const boxW = 190 * scale;
  const boxH = 22 * scale;
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(-boxW / 2, 24 * scale, boxW, boxH);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `900 ${Math.round(13 * scale)}px 'Plus Jakarta Sans', Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('DELIVERY SHUTTLE', 0, 39 * scale);

  // 7. Subtitle
  ctx.fillStyle = '#DC2626';
  ctx.font = `800 ${Math.round(8.5 * scale)}px 'Plus Jakarta Sans', Arial, sans-serif`;
  ctx.fillText('SERVING YOUR LOCAL STAR CLUSTER 🚀', 0, 56 * scale);

  ctx.restore();
}

/**
 * Draw The Claw crane directly on canvas
 */
export function drawCanvasTheClaw(ctx, cx, cy, size) {
  ctx.save();
  ctx.translate(cx, cy);
  const s = size / 60;

  // Cable
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 4 * s;
  ctx.beginPath();
  ctx.moveTo(0, -30 * s);
  ctx.lineTo(0, -5 * s);
  ctx.stroke();

  // Housing
  ctx.fillStyle = '#64748B';
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 1.5 * s;
  ctx.beginPath();
  ctx.arc(0, 0, 8 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#F59E0B';
  ctx.beginPath();
  ctx.arc(0, 0, 3 * s, 0, Math.PI * 2);
  ctx.fill();

  // Prongs
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 3.5 * s;
  ctx.lineCap = 'round';

  // Left prong
  ctx.beginPath();
  ctx.moveTo(-5 * s, 4 * s);
  ctx.quadraticCurveTo(-18 * s, 18 * s, -12 * s, 26 * s);
  ctx.stroke();

  // Right prong
  ctx.beginPath();
  ctx.moveTo(5 * s, 4 * s);
  ctx.quadraticCurveTo(18 * s, 18 * s, 12 * s, 26 * s);
  ctx.stroke();

  // Center prong
  ctx.beginPath();
  ctx.moveTo(0, 6 * s);
  ctx.lineTo(0, 24 * s);
  ctx.stroke();

  ctx.restore();
}
