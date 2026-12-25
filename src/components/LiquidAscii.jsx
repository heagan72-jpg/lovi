import React, { useEffect, useRef, useState, useCallback } from 'react';

/**
 * LiquidAscii - Sloshing water drawn in ASCII characters.
 * Implements a 2D particle-fluid solver with surface detection,
 * spatial hashing, cursor disturbance forces, and ambient sloshing.
 *
 * @param {string|number} width - Container width (default '100%')
 * @param {string|number} height - Container height (default '100%')
 * @param {string} className - Additional CSS class name
 * @param {React.ReactNode} children - Children content overlaid on top
 * @param {number} speed - Simulation speed multiplier (default 0.9)
 * @param {number} cellSize - Grid cell size in pixels for ASCII characters (default 15)
 * @param {number} gravity - Gravity strength (negative = downward, default -25)
 * @param {number} flipRatio - Viscosity blending ratio (default 0.3)
 * @param {number} pressureIters - Pressure relaxation iterations (default 30)
 * @param {number} separationIters - Particle separation iterations (default 3)
 * @param {number} overRelaxation - Over-relaxation factor (default 1.5)
 * @param {number} fillHeight - Fraction of screen filled with fluid (default 0.4)
 * @param {number} cursorRadius - Radius of cursor disturbance (default 0.25)
 * @param {number} cursorForce - Strength of cursor disturbance (default 66)
 * @param {string} characters - ASCII character density ramp (default " ·:-~=+*#%@")
 * @param {string} color - Text / fluid color
 * @param {boolean} isFixed - Whether to position fixed across viewport as background
 */
export default function LiquidAscii({
  width = '100%',
  height = '100%',
  className = '',
  children,
  speed = 0.9,
  cellSize = 16,
  gravity = -25,
  flipRatio = 0.3,
  pressureIters = 8,
  separationIters = 2,
  overRelaxation = 1.4,
  fillHeight = 0.35,
  cursorRadius = 0.22,
  cursorForce = 66,
  characters = ' ·:-~=+*#%@',
  color,
  isFixed = false
}) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let animId = 0;
    let isAlive = true;
    let lastFrameTime = 0;

    // Viewport dimensions
    let w = container.clientWidth || window.innerWidth;
    let h = container.clientHeight || window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const updateSize = () => {
      w = container.clientWidth || window.innerWidth;
      h = container.clientHeight || window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
    };

    updateSize();

    // Fluid simulation parameters
    const cellSpacing = cellSize;
    let numCols = Math.max(10, Math.floor(w / cellSpacing));
    let numRows = Math.max(8, Math.floor(h / cellSpacing));

    // Particle pool setup
    const particleSpacing = cellSpacing * 0.72;
    const pRadius = particleSpacing * 0.52;
    const pRadius2 = pRadius * pRadius;
    const minDist = pRadius * 2;
    const minDist2 = minDist * minDist;

    // Estimate initial particle count based on fillHeight — capped to 800 for high efficiency
    const targetCols = Math.floor(w / particleSpacing);
    const targetRows = Math.floor((h * fillHeight) / particleSpacing);
    const maxParticles = Math.min(800, Math.max(150, targetCols * targetRows));

    const pX = new Float32Array(maxParticles);
    const pY = new Float32Array(maxParticles);
    const pVx = new Float32Array(maxParticles);
    const pVy = new Float32Array(maxParticles);

    let numParticles = 0;
    const startY = h * (1 - fillHeight);

    for (let py = startY; py < h - pRadius && numParticles < maxParticles; py += particleSpacing) {
      const stagger = ((Math.floor(py / particleSpacing) % 2) * particleSpacing) * 0.5;
      for (let px = pRadius + 4 + stagger; px < w - pRadius - 4 && numParticles < maxParticles; px += particleSpacing) {
        pX[numParticles] = px + (Math.random() - 0.5) * 2;
        pY[numParticles] = py + (Math.random() - 0.5) * 2;
        pVx[numParticles] = (Math.random() - 0.5) * 4;
        pVy[numParticles] = (Math.random() - 0.5) * 4;
        numParticles++;
      }
    }

    // Spatial hash grid for fast particle-particle separation
    const gridInv = 1.0 / minDist;
    let gridCols = Math.floor(w * gridInv) + 1;
    let gridRows = Math.floor(h * gridInv) + 1;
    let gridCells = gridCols * gridRows;

    let head = new Int32Array(gridCells);
    let next = new Int32Array(maxParticles);

    // Mouse / touch interaction state
    const pointer = {
      x: -9999,
      y: -9999,
      vx: 0,
      vy: 0,
      active: false,
      lastX: 0,
      lastY: 0,
      lastTime: performance.now()
    };

    const handlePointerMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      const currentX = e.clientX - rect.left;
      const currentY = e.clientY - rect.top;
      const now = performance.now();
      const dt = Math.max(0.008, (now - pointer.lastTime) / 1000);

      pointer.vx = (currentX - pointer.lastX) / dt;
      pointer.vy = (currentY - pointer.lastY) / dt;
      pointer.x = currentX;
      pointer.y = currentY;
      pointer.lastX = currentX;
      pointer.lastY = currentY;
      pointer.lastTime = now;
      pointer.active = true;
    };

    const handlePointerLeave = () => {
      pointer.active = false;
      pointer.x = -9999;
      pointer.y = -9999;
      pointer.vx = 0;
      pointer.vy = 0;
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerleave', handlePointerLeave);

    // Resize observer
    const resizeObserver = new ResizeObserver(() => {
      updateSize();
      numCols = Math.max(10, Math.floor(w / cellSpacing));
      numRows = Math.max(8, Math.floor(h / cellSpacing));
      gridCols = Math.floor(w * gridInv) + 1;
      gridRows = Math.floor(h * gridInv) + 1;
      gridCells = gridCols * gridRows;
      head = new Int32Array(gridCells);
    });

    resizeObserver.observe(container);

    // Grid accumulation buffers for rendering
    let cellDensity = new Float32Array(numCols * numRows);
    let cellVx = new Float32Array(numCols * numRows);
    let cellVy = new Float32Array(numCols * numRows);

    let lastTime = performance.now();
    let simTime = 0;

    const startTick = () => {
      if (!animId && isAlive && !document.hidden) {
        lastTime = performance.now();
        lastFrameTime = 0;
        animId = requestAnimationFrame(tick);
      }
    };

    // Main Physics & Render Tick (Throttled to 30 FPS & completely paused when hidden)
    const tick = (now) => {
      animId = 0;
      if (!isAlive || document.hidden) return;

      if (lastFrameTime && now - lastFrameTime < 32) {
        animId = requestAnimationFrame(tick);
        return;
      }
      lastFrameTime = now;

      const rawDt = Math.min(0.04, Math.max(0.016, (now - lastTime) / 1000));
      lastTime = now;
      const dt = rawDt * speed;
      simTime += dt;

      // Downward gravity (converted to positive canvas Y)
      const g = -gravity * 24;

      // Subtle ambient sloshing wave so water breathes naturally
      const ambientWaveX = Math.sin(simTime * 1.35) * 8.5 + Math.sin(simTime * 0.7 + 1.2) * 4.2;

      // Effective cursor radius in pixels
      const influenceRadius = Math.min(w, h) * cursorRadius;
      const influenceRadius2 = influenceRadius * influenceRadius;

      // 1. Particle Integration (Forces, Gravity, Ambient Breeze, Pointer)
      for (let i = 0; i < numParticles; i++) {
        pVy[i] += g * dt;
        pVx[i] += ambientWaveX * dt;

        // Pointer disturbance force
        if (pointer.active) {
          const dx = pX[i] - pointer.x;
          const dy = pY[i] - pointer.y;
          const dist2 = dx * dx + dy * dy;

          if (dist2 < influenceRadius2 && dist2 > 1) {
            const dist = Math.sqrt(dist2);
            const factor = (1 - dist / influenceRadius);
            
            // Push along pointer velocity + radial burst
            const pushX = (pointer.vx * 0.04 + (dx / dist) * cursorForce * 0.5) * factor;
            const pushY = (pointer.vy * 0.04 + (dy / dist) * cursorForce * 0.5) * factor;

            pVx[i] += pushX * dt * 40;
            pVy[i] += pushY * dt * 40;
          }
        }

        // Apply velocities
        pX[i] += pVx[i] * dt;
        pY[i] += pVy[i] * dt;

        // Damping
        pVx[i] *= 0.995;
        pVy[i] *= 0.995;
      }

      // 2. Spatial Hash Rebuilding
      head.fill(-1);
      for (let i = 0; i < numParticles; i++) {
        const xi = Math.max(0, Math.min(gridCols - 1, Math.floor(pX[i] * gridInv)));
        const yi = Math.max(0, Math.min(gridRows - 1, Math.floor(pY[i] * gridInv)));
        const cell = xi * gridRows + yi;
        next[i] = head[cell];
        head[cell] = i;
      }

      // 3. Particle-Particle Separation Iterations (FLIP incompressibility approximation)
      const iters = Math.max(1, separationIters);
      for (let step = 0; step < iters; step++) {
        for (let i = 0; i < numParticles; i++) {
          const px = pX[i];
          const py = pY[i];
          const xi = Math.floor(px * gridInv);
          const yi = Math.floor(py * gridInv);

          const x0 = Math.max(0, xi - 1);
          const x1 = Math.min(gridCols - 1, xi + 1);
          const y0 = Math.max(0, yi - 1);
          const y1 = Math.min(gridRows - 1, yi + 1);

          for (let gx = x0; gx <= x1; gx++) {
            for (let gy = y0; gy <= y1; gy++) {
              let j = head[gx * gridRows + gy];
              while (j !== -1) {
                if (j > i) {
                  const dx = pX[j] - px;
                  const dy = pY[j] - py;
                  const d2 = dx * dx + dy * dy;

                  if (d2 < minDist2 && d2 > 1e-6) {
                    const d = Math.sqrt(d2);
                    const delta = 0.5 * (minDist - d) * overRelaxation;
                    const nx = dx / d;
                    const ny = dy / d;

                    pX[i] -= nx * delta;
                    pY[i] -= ny * delta;
                    pX[j] += nx * delta;
                    pY[j] += ny * delta;

                    // Viscous transfer
                    const avgVx = (pVx[i] + pVx[j]) * 0.5;
                    const avgVy = (pVy[i] + pVy[j]) * 0.5;
                    pVx[i] = pVx[i] * (1 - flipRatio) + avgVx * flipRatio;
                    pVy[i] = pVy[i] * (1 - flipRatio) + avgVy * flipRatio;
                    pVx[j] = pVx[j] * (1 - flipRatio) + avgVx * flipRatio;
                    pVy[j] = pVy[j] * (1 - flipRatio) + avgVy * flipRatio;
                  }
                }
                j = next[j];
              }
            }
          }
        }
      }

      // 4. Boundary Collisions (Tank walls)
      for (let i = 0; i < numParticles; i++) {
        if (pX[i] < pRadius) {
          pX[i] = pRadius;
          pVx[i] = -pVx[i] * 0.35;
        } else if (pX[i] > w - pRadius) {
          pX[i] = w - pRadius;
          pVx[i] = -pVx[i] * 0.35;
        }

        if (pY[i] > h - pRadius) {
          pY[i] = h - pRadius;
          pVy[i] = -pVy[i] * 0.25;
          pVx[i] *= 0.85; // Floor friction
        } else if (pY[i] < pRadius) {
          pY[i] = pRadius;
          pVy[i] = -pVy[i] * 0.35;
        }
      }

      // 5. Render Fluid as ASCII Characters
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      // Reallocate grid buffers if size changed
      const totalCells = numCols * numRows;
      if (cellDensity.length !== totalCells) {
        cellDensity = new Float32Array(totalCells);
        cellVx = new Float32Array(totalCells);
        cellVy = new Float32Array(totalCells);
      } else {
        cellDensity.fill(0);
        cellVx.fill(0);
        cellVy.fill(0);
      }

      // Splat particles to grid
      const invCell = 1.0 / cellSpacing;
      for (let i = 0; i < numParticles; i++) {
        const cx = Math.max(0, Math.min(numCols - 1, Math.floor(pX[i] * invCell)));
        const cy = Math.max(0, Math.min(numRows - 1, Math.floor(pY[i] * invCell)));
        const idx = cy * numCols + cx;
        cellDensity[idx] += 1;
        cellVx[idx] += pVx[i];
        cellVy[idx] += pVy[i];
      }

      // Typography setup for ASCII canvas drawing
      const charRamp = characters || ' ·:-~=+*#%@';
      const rampLen = charRamp.length;
      const fontSize = Math.floor(cellSpacing * 0.95);
      ctx.font = `600 ${fontSize}px "SF Mono", Monaco, Consolas, "Liberation Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // Determine palette based on color prop or theme
      const isDark = document.documentElement.classList.contains('dark') || 
                     window.matchMedia?.('(prefers-color-scheme: dark)').matches;
      
      const defaultLiquidColor = isDark ? '#7DD3FC' : '#0284C7';
      const highlightColor = isDark ? '#BAE6FD' : '#0369A1';
      const deepColor = isDark ? 'rgba(125, 211, 252, 0.45)' : 'rgba(2, 132, 199, 0.45)';
      const activeColor = color || defaultLiquidColor;

      // Draw each ASCII cell
      for (let r = 0; r < numRows; r++) {
        for (let c = 0; c < numCols; c++) {
          const idx = r * numCols + c;
          const density = cellDensity[idx];

          if (density > 0) {
            // Check if this cell is on the fluid surface (cell above is empty)
            const isSurface = r > 0 && cellDensity[(r - 1) * numCols + c] === 0;
            const isCrest = isSurface && r > 1 && cellDensity[(r - 2) * numCols + c] === 0;

            let charToDraw = ' ';
            let fillStyle = activeColor;

            if (isCrest && density <= 2) {
              // Water spray / splash crest
              charToDraw = '~';
              fillStyle = highlightColor;
            } else if (isSurface) {
              // Surface boundary wave
              const vx = cellVx[idx] / density;
              charToDraw = Math.abs(vx) > 12 ? '=' : '~';
              fillStyle = highlightColor;
            } else {
              // Interior fluid density ramp
              const normalized = Math.min(1, density / 4.2);
              const charIndex = Math.min(rampLen - 1, Math.floor(normalized * (rampLen - 1)) + 1);
              charToDraw = charRamp[charIndex];
              fillStyle = density > 3 ? activeColor : deepColor;
            }

            const posX = c * cellSpacing + cellSpacing * 0.5;
            const posY = r * cellSpacing + cellSpacing * 0.5;

            ctx.fillStyle = fillStyle;
            ctx.fillText(charToDraw, posX, posY);
          }
        }
      }

      ctx.restore();

      animId = requestAnimationFrame(tick);
    };

    // Defer start slightly so initial page mount & React hydration are completely instantaneous
    const onVisibilityChange = () => {
      if (!document.hidden && isAlive) {
        startTick();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const startTimer = setTimeout(() => {
      if (isAlive) startTick();
    }, 150);

    return () => {
      isAlive = false;
      clearTimeout(startTimer);
      if (animId) cancelAnimationFrame(animId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      resizeObserver.disconnect();
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerleave', handlePointerLeave);
    };
  }, [
    speed,
    cellSize,
    gravity,
    flipRatio,
    pressureIters,
    separationIters,
    overRelaxation,
    fillHeight,
    cursorRadius,
    cursorForce,
    characters,
    color
  ]);

  const containerStyle = isFixed
    ? {
        position: 'fixed',
        inset: 0,
        width: '100vw',
        height: '100vh',
        zIndex: 0,
        pointerEvents: 'none',
        overflow: 'hidden'
      }
    : {
        position: 'relative',
        width,
        height,
        overflow: 'hidden'
      };

  return (
    <div
      ref={containerRef}
      className={`liquid-ascii-container ${className}`.trim()}
      style={containerStyle}
      aria-hidden="true"
    >
      <canvas
        ref={canvasRef}
        style={{
          display: 'block',
          width: '100%',
          height: '100%',
          pointerEvents: 'none'
        }}
      />
      {children && (
        <div style={{ position: 'relative', zIndex: 1, width: '100%', height: '100%' }}>
          {children}
        </div>
      )}
    </div>
  );
}
