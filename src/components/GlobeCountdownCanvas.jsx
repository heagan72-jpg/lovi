import React, { useEffect, useRef, useState, useMemo } from 'react';
import * as d3 from 'd3';
import { RefreshCw, ZoomIn, ZoomOut, Moon, Sun, Plane } from 'lucide-react';
import AvatarRenderer from './AvatarRenderer';
import worldLandGeo from '../utils/world_110m.json';

const FALLBACK_LAND = [
  { minLng: -20, maxLng: 145, minLat: -35, maxLat: 72 },
  { minLng: -130, maxLng: -35, minLat: -55, maxLat: 70 },
  { minLng: 112, maxLng: 154, minLat: -44, maxLat: -10 },
  { minLng: 95, maxLng: 146, minLat: -11, maxLat: 46 }
];

export default function GlobeCountdownCanvas({
  userCoords = [101.6869, 3.1390],
  destCoords = [144.9631, -37.8136],
  userName = 'You',
  destName = 'Melbourne, Australia',
  userAvatar = null,
  partnerAvatar = null,
  height = 280,
  className = ''
}) {
  const canvasRef = useRef(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [isDataLoaded, setIsDataLoaded] = useState(false);

  // Guarantee Melbourne coordinates if Melbourne is referenced in destName or userName
  const isDestMelbourne = typeof destName === 'string' && destName.toLowerCase().includes('melbourne');
  const isUserMelbourne = typeof userName === 'string' && userName.toLowerCase().includes('melbourne');

  const resolvedDestCoords = useMemo(() => {
    if (isDestMelbourne) return [144.9631, -37.8136];
    return destCoords;
  }, [isDestMelbourne, destCoords]);

  const resolvedUserCoords = useMemo(() => {
    if (isUserMelbourne) return [144.9631, -37.8136];
    return userCoords;
  }, [isUserMelbourne, userCoords]);

  const midLng = (resolvedUserCoords[0] + resolvedDestCoords[0]) / 2;
  const midLat = (resolvedUserCoords[1] + resolvedDestCoords[1]) / 2;

  // Real-time day/night calculations
  const dayNightInfo = useMemo(() => {
    const now = new Date();
    const utcHours = now.getUTCHours() + now.getUTCMinutes() / 60 + now.getUTCSeconds() / 3600;
    const sunLng = -((utcHours - 12) * 15);
    const dayOfYear = Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 86400000);
    const sunLat = -23.44 * Math.cos((2 * Math.PI / 365) * (dayOfYear + 10));

    const getSolarCos = (lng, lat) => {
      const rad = Math.PI / 180;
      return (
        Math.sin(lat * rad) * Math.sin(sunLat * rad) +
        Math.cos(lat * rad) * Math.cos(sunLat * rad) * Math.cos((lng - sunLng) * rad)
      );
    };

    const userSolarCos = getSolarCos(resolvedUserCoords[0], resolvedUserCoords[1]);
    const destSolarCos = getSolarCos(resolvedDestCoords[0], resolvedDestCoords[1]);

    return {
      sunLng,
      sunLat,
      isUserNight: userSolarCos < 0,
      isDestNight: destSolarCos < 0
    };
  }, [resolvedUserCoords, resolvedDestCoords]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext('2d');
    if (!context) return;

    let animFrameId;
    let landFeatures = null;
    const allDots = [];

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const width = rect.width || 500;
    const cHeight = height;

    canvas.width = width * dpr;
    canvas.height = cHeight * dpr;
    context.scale(dpr, dpr);

    const baseRadius = Math.min(width, cHeight) / 2.35;
    let currentRadius = baseRadius * zoomLevel;

    const projection = d3
      .geoOrthographic()
      .scale(currentRadius)
      .translate([width / 2, cHeight / 2])
      .clipAngle(90)
      .rotate([-midLng, -midLat]);

    const path = d3.geoPath().projection(projection).context(context);

    const pointInPoly = (pt, poly) => {
      let inside = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const xi = poly[i][0], yi = poly[i][1];
        const xj = poly[j][0], yj = poly[j][1];
        if (((yi > pt[1]) !== (yj > pt[1])) && (pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi)) {
          inside = !inside;
        }
      }
      return inside;
    };

    const generateDots = (feature, step = 4.4) => {
      const b = d3.geoBounds(feature);
      const geom = feature.geometry;
      if (!geom) return [];
      const dots = [];

      for (let lng = b[0][0]; lng <= b[1][0]; lng += step) {
        for (let lat = b[0][1]; lat <= b[1][1]; lat += step) {
          const pt = [lng, lat];
          let inside = false;
          if (geom.type === 'Polygon' && geom.coordinates[0]) {
            inside = pointInPoly(pt, geom.coordinates[0]);
          } else if (geom.type === 'MultiPolygon') {
            for (const p of geom.coordinates) {
              if (p[0] && pointInPoly(pt, p[0])) { inside = true; break; }
            }
          }
          if (inside) dots.push(pt);
        }
      }
      return dots;
    };

    const loadData = async () => {
      try {
        const res = await fetch('https://raw.githubusercontent.com/martynafford/natural-earth-geojson/refs/heads/master/110m/physical/ne_110m_land.json');
        if (res.ok) {
          landFeatures = await res.json();
          landFeatures.features.forEach(f => {
            const d = generateDots(f, 4.0);
            d.forEach(([lng, lat]) => allDots.push({ lng, lat }));
          });
          setIsDataLoaded(true);
        }
      } catch (err) {
        FALLBACK_LAND.forEach(box => {
          for (let lng = box.minLng; lng <= box.maxLng; lng += 4.5) {
            for (let lat = box.minLat; lat <= box.maxLat; lat += 4.5) {
              allDots.push({ lng, lat });
            }
          }
        });
        setIsDataLoaded(true);
      }
    };
    loadData();

    let rotation = [-midLng, -midLat];
    let arcProgress = 0;

    const render = () => {
      context.clearRect(0, 0, width, cHeight);

      currentRadius = baseRadius * zoomLevel;
      projection.scale(currentRadius);

      const rad = Math.PI / 180;
      const { sunLng, sunLat } = dayNightInfo;

      // 1. Atmosphere Outer Glow
      const center = projection.translate();
      const glowGrad = context.createRadialGradient(
        center[0], center[1], currentRadius * 0.95,
        center[0], center[1], currentRadius * 1.15
      );
      glowGrad.addColorStop(0, 'rgba(224, 122, 95, 0.18)');
      glowGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.08)');
      glowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      context.beginPath();
      context.arc(center[0], center[1], currentRadius * 1.15, 0, Math.PI * 2);
      context.fillStyle = glowGrad;
      context.fill();

      // 2. Ocean Sphere
      const oceanGrad = context.createRadialGradient(
        center[0] - currentRadius * 0.3,
        center[1] - currentRadius * 0.3,
        currentRadius * 0.1,
        center[0],
        center[1],
        currentRadius
      );
      oceanGrad.addColorStop(0, '#1E293B');
      oceanGrad.addColorStop(0.65, '#0F172A');
      oceanGrad.addColorStop(1, '#020617');

      context.beginPath();
      context.arc(center[0], center[1], currentRadius, 0, Math.PI * 2);
      context.fillStyle = oceanGrad;
      context.fill();
      context.strokeStyle = 'rgba(255, 255, 255, 0.15)';
      context.lineWidth = 1.25;
      context.stroke();

      // 3. Graticule Lat/Long Grid
      const graticule = d3.geoGraticule().step([20, 20]);
      context.beginPath();
      path(graticule());
      context.strokeStyle = 'rgba(255, 255, 255, 0.06)';
      context.lineWidth = 0.75;
      context.stroke();

      // 4. Realistic Solid Continent Landmasses
      if (worldLandGeo && worldLandGeo.features) {
        context.save();
        context.beginPath();
        context.arc(center[0], center[1], currentRadius, 0, Math.PI * 2);
        context.clip();

        // Base Land Fill (Foliage emerald green)
        context.beginPath();
        worldLandGeo.features.forEach(f => path(f));
        context.fillStyle = '#2A4E31';
        context.fill();

        // Coastline Contours
        context.lineWidth = 1.0;
        context.strokeStyle = 'rgba(134, 239, 172, 0.45)';
        context.stroke();

        context.restore();
      }

      // 5. Day / Night Terminator Shadow Overlay
      try {
        context.save();
        context.beginPath();
        context.arc(center[0], center[1], currentRadius, 0, Math.PI * 2);
        context.clip();

        // Night Hemisphere Shadow (Dark side)
        const nightCircle = d3.geoCircle().center([sunLng + 180, -sunLat]).radius(90);
        context.beginPath();
        path(nightCircle());
        context.fillStyle = 'rgba(2, 6, 23, 0.72)';
        context.fill();

        // Twilight band along terminator
        const twilightCircle = d3.geoCircle().center([sunLng + 180, -sunLat]).radius(92);
        context.beginPath();
        path(twilightCircle());
        context.lineWidth = 2.5;
        context.strokeStyle = 'rgba(249, 115, 22, 0.3)';
        context.stroke();

        context.restore();
      } catch (e) {}

      // 7. Great-Circle Geodesic Flight Trajectory
      const interpolate = d3.geoInterpolate(resolvedUserCoords, resolvedDestCoords);
      const arcPoints = [];
      const steps = 40;
      for (let i = 0; i <= steps; i++) {
        const coord = interpolate(i / steps);
        const p = projection(coord);
        if (p) arcPoints.push(p);
      }

      if (arcPoints.length > 1) {
        context.beginPath();
        context.moveTo(arcPoints[0][0], arcPoints[0][1]);
        for (let i = 1; i < arcPoints.length; i++) {
          context.lineTo(arcPoints[i][0], arcPoints[i][1]);
        }
        context.strokeStyle = 'rgba(224, 122, 95, 0.8)';
        context.lineWidth = 2.5;
        context.setLineDash([4, 3]);
        context.stroke();
        context.setLineDash([]);

        // Animated traveling love photon / flight marker
        arcProgress = (arcProgress + 0.009) % 1;
        const pulseCoord = interpolate(arcProgress);
        const pulsePt = projection(pulseCoord);
        if (pulsePt) {
          context.beginPath();
          context.arc(pulsePt[0], pulsePt[1], 4.5, 0, Math.PI * 2);
          context.fillStyle = '#E11D48';
          context.shadowColor = '#E11D48';
          context.shadowBlur = 10;
          context.fill();
          context.shadowBlur = 0;
        }
      }

      // 8. Pins for User & Destination
      const drawPin = (coords, label, isNight, isUser) => {
        const pt = projection(coords);
        if (!pt) return;

        const rot = projection.rotate();
        const centerLng = -rot[0];
        const centerLat = -rot[1];
        const distFromCenter = d3.geoDistance(coords, [centerLng, centerLat]);
        if (distFromCenter > Math.PI / 2) return;

        const accentColor = isUser ? '#38BDF8' : '#E07A5F';
        const pulse = 1 + Math.sin(Date.now() * 0.005) * 0.25;

        // Radar ring
        context.beginPath();
        context.arc(pt[0], pt[1], 7 * pulse, 0, Math.PI * 2);
        context.strokeStyle = isNight ? 'rgba(253, 224, 71, 0.7)' : accentColor;
        context.lineWidth = 1.5;
        context.stroke();

        // Core
        context.beginPath();
        context.arc(pt[0], pt[1], 4, 0, Math.PI * 2);
        context.fillStyle = isNight ? '#FBBF24' : '#FFFFFF';
        context.fill();
        context.strokeStyle = accentColor;
        context.lineWidth = 1.8;
        context.stroke();

        // Label
        const pillText = `${label} ${isNight ? '🌙' : '☀️'}`;
        context.font = 'bold 10px "Plus Jakarta Sans", sans-serif';
        const textWidth = context.measureText(pillText).width;
        const pillW = textWidth + 14;
        const pillH = 18;
        const pillX = pt[0] - pillW / 2;
        const pillY = pt[1] - 25;

        context.beginPath();
        context.roundRect(pillX, pillY, pillW, pillH, 999);
        context.fillStyle = isNight ? 'rgba(15, 23, 42, 0.92)' : 'rgba(255, 255, 255, 0.95)';
        context.fill();
        context.strokeStyle = isNight ? '#FBBF24' : accentColor;
        context.lineWidth = 1.25;
        context.stroke();

        context.fillStyle = isNight ? '#FDE047' : '#1E293B';
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillText(pillText, pt[0], pillY + pillH / 2);
      };

      drawPin(resolvedUserCoords, userName, dayNightInfo.isUserNight, true);
      drawPin(resolvedDestCoords, destName.split(',')[0], dayNightInfo.isDestNight, false);
    };

    let isVisible = true;
    let isDragging = false;
    let startX = 0, startY = 0;
    let startRot = [...rotation];

    const startTick = () => {
      if (!animFrameId && isVisible && !document.hidden) {
        animFrameId = requestAnimationFrame(tick);
      }
    };

    const tick = () => {
      animFrameId = null;
      if (!isVisible || document.hidden) return;

      if (autoRotate) {
        rotation[0] += 0.28;
        projection.rotate(rotation);
      }
      render();

      if (autoRotate || isDragging) {
        animFrameId = requestAnimationFrame(tick);
      }
    };

    // Initial render
    render();
    if (autoRotate) {
      startTick();
    }

    const onMouseDown = (e) => {
      isDragging = true;
      setAutoRotate(false);
      startX = e.clientX;
      startY = e.clientY;
      startRot = [...projection.rotate()];
      startTick();
    };

    const onMouseMove = (e) => {
      if (!isDragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      const sens = 0.45;
      const nextLng = startRot[0] + dx * sens;
      const nextLat = Math.max(-80, Math.min(80, startRot[1] - dy * sens));
      rotation = [nextLng, nextLat];
      projection.rotate(rotation);
      render();
    };

    const onMouseUp = () => { 
      isDragging = false; 
    };

    const onWheel = (e) => {
      e.preventDefault();
      setZoomLevel(prev => Math.max(0.7, Math.min(2.4, prev + (e.deltaY > 0 ? -0.12 : 0.12))));
    };

    canvas.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    canvas.addEventListener('wheel', onWheel, { passive: false });

    // Touch support
    const onTouchStart = (e) => {
      if (e.touches.length === 1) {
        isDragging = true;
        setAutoRotate(false);
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
        startRot = [...projection.rotate()];
        startTick();
      }
    };
    const onTouchMove = (e) => {
      if (!isDragging || e.touches.length !== 1) return;
      const dx = e.touches[0].clientX - startX;
      const dy = e.touches[0].clientY - startY;
      const sens = 0.45;
      const nextLng = startRot[0] + dx * sens;
      const nextLat = Math.max(-80, Math.min(80, startRot[1] - dy * sens));
      rotation = [nextLng, nextLat];
      projection.rotate(rotation);
      render();
    };

    canvas.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onMouseUp);

    const onVisibilityChange = () => {
      if (!document.hidden && isVisible && autoRotate) {
        startTick();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const observer = new IntersectionObserver(([entry]) => {
      isVisible = Boolean(entry?.isIntersecting);
      if (isVisible && autoRotate) {
        startTick();
      }
    }, { threshold: 0.05 });
    observer.observe(canvas);

    return () => {
      if (animFrameId) cancelAnimationFrame(animFrameId);
      observer.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      canvas.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onMouseUp);
    };
  }, [autoRotate, zoomLevel, resolvedUserCoords, resolvedDestCoords, dayNightInfo, height, midLng, midLat, userName, destName]);

  return (
    <div style={{ position: 'relative', width: '100%', height: `${height}px`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <canvas
        ref={canvasRef}
        style={{
          width: '100%',
          height: `${height}px`,
          cursor: autoRotate ? 'grab' : 'grabbing',
          touchAction: 'none'
        }}
      />
      {/* Quick rotation & zoom toolbar */}
      <div
        style={{
          position: 'absolute',
          bottom: '0.65rem',
          right: '0.65rem',
          display: 'flex',
          gap: '0.35rem',
          zIndex: 5
        }}
      >
        <button
          type="button"
          onClick={() => setAutoRotate(prev => !prev)}
          title={autoRotate ? "Pause spin" : "Auto-spin globe"}
          style={{
            width: '28px',
            height: '28px',
            borderRadius: '8px',
            background: autoRotate ? 'rgba(224, 122, 95, 0.9)' : 'rgba(30, 41, 59, 0.85)',
            border: '1px solid rgba(255, 255, 255, 0.2)',
            color: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer'
          }}
        >
          <RefreshCw size={13} style={{ animation: autoRotate ? 'spin 4s linear infinite' : 'none' }} />
        </button>
        <button
          type="button"
          onClick={() => setZoomLevel(prev => Math.min(2.2, prev + 0.18))}
          title="Zoom In"
          style={{
            width: '28px',
            height: '28px',
            borderRadius: '8px',
            background: 'rgba(30, 41, 59, 0.85)',
            border: '1px solid rgba(255, 255, 255, 0.2)',
            color: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer'
          }}
        >
          <ZoomIn size={13} />
        </button>
        <button
          type="button"
          onClick={() => setZoomLevel(prev => Math.max(0.7, prev - 0.18))}
          title="Zoom Out"
          style={{
            width: '28px',
            height: '28px',
            borderRadius: '8px',
            background: 'rgba(30, 41, 59, 0.85)',
            border: '1px solid rgba(255, 255, 255, 0.2)',
            color: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer'
          }}
        >
          <ZoomOut size={13} />
        </button>
      </div>

      {/* Flight Path / Night Status Hint */}
      <div
        style={{
          position: 'absolute',
          bottom: '0.65rem',
          left: '0.65rem',
          background: 'rgba(15, 23, 42, 0.8)',
          backdropFilter: 'blur(6px)',
          borderRadius: '999px',
          padding: '0.25rem 0.65rem',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          fontSize: '0.68rem',
          color: '#94A3B8',
          display: 'flex',
          alignItems: 'center',
          gap: '0.45rem',
          zIndex: 5
        }}
      >
        <Plane size={11} color="#E07A5F" />
        <span>Flight Path · Drag to rotate</span>
      </div>
    </div>
  );
}
