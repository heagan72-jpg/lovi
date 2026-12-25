import React, { useEffect, useRef, useState, useMemo } from 'react';
import * as d3 from 'd3';
import { Globe, Compass, Sun, Moon } from 'lucide-react';
import AvatarRenderer from './AvatarRenderer';
import { findCityDetails, getDSTAwareOffset } from '../utils/worldCities';
import { calculateDistanceKm } from '../utils/locationHelper';
import { playPopSound } from '../utils/soundEffects';
import worldLandGeo from '../utils/world_110m.json';

// Curated major global population clusters for realistic NASA-style night city lights
const WORLD_CITY_LIGHTS = [
  // North America
  { name: 'NYC', lng: -74.006, lat: 40.7128, r: 1.8 },
  { name: 'LA', lng: -118.2437, lat: 34.0522, r: 1.8 },
  { name: 'Chicago', lng: -87.6298, lat: 41.8781, r: 1.5 },
  { name: 'Toronto', lng: -79.3832, lat: 43.6532, r: 1.4 },
  { name: 'Houston', lng: -95.3698, lat: 29.7604, r: 1.3 },
  { name: 'SF', lng: -122.4194, lat: 37.7749, r: 1.5 },
  { name: 'Mexico City', lng: -99.1332, lat: 19.4326, r: 1.8 },
  { name: 'Miami', lng: -80.1918, lat: 25.7617, r: 1.3 },
  { name: 'Vancouver', lng: -123.1207, lat: 49.2827, r: 1.2 },
  { name: 'Seattle', lng: -122.3321, lat: 47.6062, r: 1.3 },

  // South America
  { name: 'Sao Paulo', lng: -46.6333, lat: -23.5505, r: 1.8 },
  { name: 'Rio', lng: -43.1729, lat: -22.9068, r: 1.5 },
  { name: 'Buenos Aires', lng: -58.3816, lat: -34.6037, r: 1.6 },
  { name: 'Santiago', lng: -70.6693, lat: -33.4489, r: 1.3 },
  { name: 'Bogota', lng: -74.0721, lat: 4.711, r: 1.3 },
  { name: 'Lima', lng: -77.0428, lat: -12.0464, r: 1.3 },

  // Europe
  { name: 'London', lng: -0.1278, lat: 51.5074, r: 2.0 },
  { name: 'Paris', lng: 2.3522, lat: 48.8566, r: 1.8 },
  { name: 'Berlin', lng: 13.405, lat: 52.52, r: 1.5 },
  { name: 'Madrid', lng: -3.7038, lat: 40.4168, r: 1.5 },
  { name: 'Rome', lng: 12.4964, lat: 41.9028, r: 1.4 },
  { name: 'Amsterdam', lng: 4.9041, lat: 52.3676, r: 1.4 },
  { name: 'Moscow', lng: 37.6173, lat: 55.7558, r: 1.8 },
  { name: 'Istanbul', lng: 28.9784, lat: 41.0082, r: 1.6 },
  { name: 'Milan', lng: 9.19, lat: 45.4642, r: 1.3 },
  { name: 'Vienna', lng: 16.3738, lat: 48.2082, r: 1.2 },

  // Middle East & Africa
  { name: 'Cairo', lng: 31.2357, lat: 30.0444, r: 1.8 },
  { name: 'Dubai', lng: 55.2708, lat: 25.2048, r: 1.6 },
  { name: 'Riyadh', lng: 46.6753, lat: 24.7136, r: 1.4 },
  { name: 'Johannesburg', lng: 28.0473, lat: -26.2041, r: 1.5 },
  { name: 'Lagos', lng: 3.3792, lat: 6.5244, r: 1.4 },
  { name: 'Cape Town', lng: 18.4241, lat: -33.9249, r: 1.2 },

  // Asia
  { name: 'Tokyo', lng: 139.6917, lat: 35.6895, r: 2.2 },
  { name: 'Osaka', lng: 135.5023, lat: 34.6937, r: 1.6 },
  { name: 'Seoul', lng: 126.978, lat: 37.5665, r: 2.0 },
  { name: 'Beijing', lng: 116.4074, lat: 39.9042, r: 2.0 },
  { name: 'Shanghai', lng: 121.4737, lat: 31.2304, r: 2.2 },
  { name: 'Guangzhou', lng: 113.2644, lat: 23.1291, r: 1.8 },
  { name: 'Hong Kong', lng: 114.1694, lat: 22.3193, r: 1.8 },
  { name: 'Taipei', lng: 121.5654, lat: 25.033, r: 1.5 },
  { name: 'Bangkok', lng: 100.5018, lat: 13.7563, r: 1.6 },
  { name: 'Singapore', lng: 103.8198, lat: 1.3521, r: 1.7 },
  { name: 'Kuala Lumpur', lng: 101.6869, lat: 3.139, r: 1.6 },
  { name: 'Jakarta', lng: 106.8456, lat: -6.2088, r: 1.8 },
  { name: 'Manila', lng: 120.9842, lat: 14.5995, r: 1.6 },
  { name: 'Mumbai', lng: 72.8777, lat: 19.076, r: 1.9 },
  { name: 'Delhi', lng: 77.1025, lat: 28.7041, r: 1.9 },
  { name: 'Bengaluru', lng: 77.5946, lat: 12.9716, r: 1.5 },

  // Australia & New Zealand
  { name: 'Sydney', lng: 151.2093, lat: -33.8688, r: 1.8 },
  { name: 'Melbourne', lng: 144.9631, lat: -37.8136, r: 1.8 },
  { name: 'Brisbane', lng: 153.0251, lat: -27.4698, r: 1.3 },
  { name: 'Perth', lng: 115.8605, lat: -31.9505, r: 1.2 },
  { name: 'Auckland', lng: 174.7633, lat: -36.8485, r: 1.3 }
];

export default function PartnerWorldGlobe({
  currentUser,
  partner,
  className = '',
  height = 210
}) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const userPinRef = useRef(null);
  const partnerPinRef = useRef(null);

  const [autoRotate, setAutoRotate] = useState(true);
  const [countriesData, setCountriesData] = useState(null);

  // Extract locations with safe fallbacks
  const userCity = currentUser?.cityDetails?.cityName || currentUser?.city || 'Kuala Lumpur, Malaysia';
  const partnerCity = partner?.cityDetails?.cityName || partner?.city || 'Melbourne, Australia';

  // Resolve coordinates
  const userCityDetails = currentUser?.cityDetails || findCityDetails(userCity);
  const partnerCityDetails = partner?.cityDetails || findCityDetails(partnerCity);

  const isUserMelbourne = userCity.toLowerCase().includes('melbourne');
  const isPartnerMelbourne = partnerCity.toLowerCase().includes('melbourne');

  const userLng = Number(
    isUserMelbourne ? 144.9631 :
    userCityDetails?.lon ?? userCityDetails?.longitude ?? 101.6869
  );
  const userLat = Number(
    isUserMelbourne ? -37.8136 :
    userCityDetails?.lat ?? userCityDetails?.latitude ?? 3.1390
  );

  const partnerLng = Number(
    isPartnerMelbourne ? 144.9631 :
    partnerCityDetails?.lon ?? partnerCityDetails?.longitude ?? 144.9631
  );
  const partnerLat = Number(
    isPartnerMelbourne ? -37.8136 :
    partnerCityDetails?.lat ?? partnerCityDetails?.latitude ?? -37.8136
  );

  const userCoords = useMemo(() => [userLng, userLat], [userLng, userLat]);
  const partnerCoords = useMemo(() => [partnerLng, partnerLat], [partnerLng, partnerLat]);

  // Midpoint between both partners for optimal initial centering
  const midLng = (userLng + partnerLng) / 2;
  const midLat = (userLat + partnerLat) / 2;

  // Real great-circle distance
  const distanceKm = useMemo(() => {
    try {
      return calculateDistanceKm(userLat, userLng, partnerLat, partnerLng);
    } catch {
      return 6340;
    }
  }, [userLat, userLng, partnerLat, partnerLng]);

  // Real-time timezone difference
  const userOffset = useMemo(() => getDSTAwareOffset(currentUser), [currentUser]);
  const partnerOffset = useMemo(() => getDSTAwareOffset(partner), [partner]);
  const diffHours = partnerOffset - userOffset;
  const absDiff = Math.abs(diffHours);

  // Real solar calculations for day and night side
  const solarData = useMemo(() => {
    const now = new Date();
    const utcHours = now.getUTCHours() + now.getUTCMinutes() / 60 + now.getUTCSeconds() / 3600;
    const sunLng = -((utcHours - 12) * 15);
    const dayOfYear = Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 86400000);
    const sunLat = -23.44 * Math.cos((2 * Math.PI / 365) * (dayOfYear + 10));

    // Antipode of the sun (Night Pole)
    const nightLng = sunLng > 0 ? sunLng - 180 : sunLng + 180;
    const nightLat = -sunLat;

    const rad = Math.PI / 180;
    const getUserSolarCos = (lng, lat) => {
      return (
        Math.sin(lat * rad) * Math.sin(sunLat * rad) +
        Math.cos(lat * rad) * Math.cos(sunLat * rad) * Math.cos((lng - sunLng) * rad)
      );
    };

    return {
      sunLng,
      sunLat,
      nightLng,
      nightLat,
      isUserDay: getUserSolarCos(userLng, userLat) > 0,
      isPartnerDay: getUserSolarCos(partnerLng, partnerLat) > 0
    };
  }, [userLng, userLat, partnerLng, partnerLat]);

  // Load detailed country borders in background for fine cartographic lines
  useEffect(() => {
    fetch('/data/countries_110m.json')
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (data) setCountriesData(data);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext('2d');
    if (!context) return;

    let animFrameId;
    let dashOffset = 0;
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const width = rect.width || 500;
    const cHeight = height;

    canvas.width = width * dpr;
    canvas.height = cHeight * dpr;
    context.scale(dpr, dpr);

    const radius = Math.min(width, cHeight) / 2.32;

    // Centered orthographic projection
    let rotation = [-midLng, -midLat];
    const projection = d3
      .geoOrthographic()
      .scale(radius)
      .translate([width / 2, cHeight / 2])
      .clipAngle(90)
      .rotate(rotation);

    const path = d3.geoPath().projection(projection).context(context);
    const graticule = d3.geoGraticule().step([30, 30]);

    const { sunLng, sunLat, nightLng, nightLat } = solarData;
    const rad = Math.PI / 180;

    // Pre-compute terminator circle geometries once outside the render loop
    const nightCircleGeo = d3.geoCircle().center([nightLng, nightLat]).radius(90)();
    const coreNightCircleGeo = d3.geoCircle().center([nightLng, nightLat]).radius(70)();
    const twilightCircleGeo = d3.geoCircle().center([nightLng, nightLat]).radius(92)();

    // Generate fixed celestial star coordinates across deep space
    const STAR_COUNT = 135;
    const starCatalog = [];
    const starColors = [
      '#FFFFFF', // Pure diamond white
      '#FFF9EB', // Warm starlight
      '#BAE6FD', // Ice blue / Sirius
      '#DDD6FE', // Soft lilac / Pleiades
      '#FEF08A', // Golden dwarf
      '#FBCFE8'  // Rose nebula star
    ];

    for (let i = 0; i < STAR_COUNT; i++) {
      // Lateral bias: more stars in the vast empty lateral space left & right of the globe
      let nx = Math.random();
      if (Math.random() < 0.65) {
        nx = Math.random() < 0.5 ? Math.random() * 0.38 : 0.62 + Math.random() * 0.38;
      }
      const ny = Math.random();
      const isCross = i % 14 === 0; // Distinctive 4-point diamond flare star
      const baseRadius = isCross 
        ? (Math.random() * 0.8 + 1.2) 
        : (Math.random() < 0.75 ? Math.random() * 0.9 + 0.45 : Math.random() * 1.5 + 1.0);
      
      starCatalog.push({
        nx,
        ny,
        radius: baseRadius,
        baseAlpha: Math.random() * 0.45 + 0.4,
        twinkleSpeed: Math.random() * 0.04 + 0.015,
        phase: Math.random() * Math.PI * 2,
        color: starColors[Math.floor(Math.random() * starColors.length)],
        isCross,
        flareLen: baseRadius * (Math.random() * 2 + 3.5)
      });
    }

    // Curated Constellations for Romantic Deep Space Navigation
    const leftConstellation = [
      { nx: 0.08, ny: 0.28 },
      { nx: 0.16, ny: 0.22 },
      { nx: 0.24, ny: 0.35 },
      { nx: 0.29, ny: 0.62 },
      { nx: 0.21, ny: 0.75 },
      { nx: 0.12, ny: 0.68 }
    ];

    const rightConstellation = [
      { nx: 0.73, ny: 0.30 },
      { nx: 0.81, ny: 0.22 },
      { nx: 0.91, ny: 0.34 },
      { nx: 0.86, ny: 0.65 },
      { nx: 0.75, ny: 0.72 }
    ];

    // Shooting star state
    let shootingStar = null;
    let shootingStarCooldown = 180; // First shooting star appears ~3 seconds after load

    // Pre-create static radial gradients once to avoid garbage collection allocations every frame
    const cx = width / 2;
    const cy = cHeight / 2;

    const nebulaLeft = context.createRadialGradient(
      width * 0.18, cHeight * 0.45, 10,
      width * 0.18, cHeight * 0.45, Math.max(width * 0.28, 120)
    );
    nebulaLeft.addColorStop(0, 'rgba(139, 92, 246, 0.09)');
    nebulaLeft.addColorStop(0.5, 'rgba(59, 130, 246, 0.04)');
    nebulaLeft.addColorStop(1, 'rgba(0, 0, 0, 0)');

    const nebulaRight = context.createRadialGradient(
      width * 0.82, cHeight * 0.52, 10,
      width * 0.82, cHeight * 0.52, Math.max(width * 0.26, 110)
    );
    nebulaRight.addColorStop(0, 'rgba(20, 184, 166, 0.08)');
    nebulaRight.addColorStop(0.5, 'rgba(14, 165, 233, 0.03)');
    nebulaRight.addColorStop(1, 'rgba(0, 0, 0, 0)');

    const glowGrad = context.createRadialGradient(cx, cy, radius * 0.96, cx, cy, radius * 1.14);
    glowGrad.addColorStop(0, 'rgba(56, 189, 248, 0.28)');
    glowGrad.addColorStop(0.5, 'rgba(99, 102, 241, 0.12)');
    glowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

    let isVisible = true;
    let isDragging = false;
    let lastRenderTime = 0;

    const startAnimation = () => {
      if (!animFrameId && isVisible && !document.hidden) {
        lastRenderTime = 0;
        animFrameId = requestAnimationFrame(render);
      }
    };

    const render = () => {
      animFrameId = null;
      if (!isVisible || document.hidden) {
        return;
      }

      // Throttle auto-rotation to ~30 FPS to reduce CPU/GPU workload by 50%
      const nowMs = performance.now();
      if (!isDragging && lastRenderTime && nowMs - lastRenderTime < 32) {
        animFrameId = requestAnimationFrame(render);
        return;
      }
      lastRenderTime = nowMs;

      context.clearRect(0, 0, width, cHeight);

      // ==========================================
      // 0. COSMIC DEEP SPACE UNIVERSE & STARFIELD
      // ==========================================
      // A. Deep Interstellar Stardust / Nebulae
      context.fillStyle = nebulaLeft;
      context.fillRect(0, 0, width, cHeight);

      context.fillStyle = nebulaRight;
      context.fillRect(0, 0, width, cHeight);

      // B. Constellation Lines
      const drawConstellation = (nodes) => {
        context.save();
        context.strokeStyle = 'rgba(186, 230, 253, 0.12)';
        context.lineWidth = 0.75;
        context.setLineDash([2, 3]);
        context.beginPath();
        nodes.forEach((pt, idx) => {
          const px = pt.nx * width;
          const py = pt.ny * cHeight;
          if (idx === 0) context.moveTo(px, py);
          else context.lineTo(px, py);
        });
        context.stroke();
        context.setLineDash([]);

        // Constellation node stars
        nodes.forEach((pt) => {
          const px = pt.nx * width;
          const py = pt.ny * cHeight;
          context.beginPath();
          context.arc(px, py, 1.4, 0, Math.PI * 2);
          context.fillStyle = 'rgba(255, 255, 255, 0.75)';
          context.shadowColor = '#93C5FD';
          context.shadowBlur = 4;
          context.fill();
          context.shadowBlur = 0;
        });
        context.restore();
      };

      drawConstellation(leftConstellation);
      drawConstellation(rightConstellation);

      // C. Twinkling Deep Space Stars
      const now = performance.now() * 0.001;
      starCatalog.forEach((star) => {
        const sx = star.nx * width;
        const sy = star.ny * cHeight;
        
        const alpha = Math.max(0.12, Math.min(1, star.baseAlpha * (0.62 + 0.38 * Math.sin(now * (star.twinkleSpeed * 60) + star.phase))));
        
        if (star.isCross) {
          // 4-point diamond diffraction cross star
          context.save();
          context.globalAlpha = alpha;
          
          context.beginPath();
          context.arc(sx, sy, star.radius, 0, Math.PI * 2);
          context.fillStyle = star.color;
          context.shadowColor = star.color;
          context.shadowBlur = 5;
          context.fill();
          context.shadowBlur = 0;

          context.strokeStyle = star.color;
          context.lineWidth = 0.75;
          context.beginPath();
          context.moveTo(sx - star.flareLen, sy);
          context.lineTo(sx + star.flareLen, sy);
          context.moveTo(sx, sy - star.flareLen);
          context.lineTo(sx, sy + star.flareLen);
          context.stroke();
          context.restore();
        } else {
          // Circular starlight
          context.beginPath();
          context.arc(sx, sy, star.radius, 0, Math.PI * 2);
          context.fillStyle = star.color;
          context.globalAlpha = alpha;
          context.fill();
          context.globalAlpha = 1;
        }
      });

      // D. Periodic Wishing Shooting Star (Meteor Streak)
      if (!shootingStar) {
        shootingStarCooldown--;
        if (shootingStarCooldown <= 0) {
          const fromLeft = Math.random() < 0.5;
          shootingStar = {
            x: fromLeft ? Math.random() * (width * 0.25) : width * 0.7 + Math.random() * (width * 0.25),
            y: Math.random() * (cHeight * 0.35),
            vx: fromLeft ? (Math.random() * 3.5 + 4.5) : -(Math.random() * 3.5 + 4.5),
            vy: Math.random() * 2.2 + 2.0,
            len: Math.random() * 45 + 55,
            life: 45,
            maxLife: 45
          };
          shootingStarCooldown = Math.floor(Math.random() * 450) + 550; // next in 10-16s
        }
      } else {
        context.save();
        const progress = shootingStar.life / shootingStar.maxLife;
        const trailAlpha = Math.sin(progress * Math.PI) * 0.85;
        
        const grad = context.createLinearGradient(
          shootingStar.x, shootingStar.y,
          shootingStar.x - shootingStar.vx * (shootingStar.len / 6),
          shootingStar.y - shootingStar.vy * (shootingStar.len / 6)
        );
        grad.addColorStop(0, `rgba(255, 255, 255, ${trailAlpha})`);
        grad.addColorStop(0.3, `rgba(254, 240, 138, ${trailAlpha * 0.8})`);
        grad.addColorStop(1, 'rgba(255, 255, 255, 0)');

        context.strokeStyle = grad;
        context.lineWidth = 1.6;
        context.beginPath();
        context.moveTo(shootingStar.x, shootingStar.y);
        context.lineTo(
          shootingStar.x - shootingStar.vx * (shootingStar.len / 6),
          shootingStar.y - shootingStar.vy * (shootingStar.len / 6)
        );
        context.stroke();

        context.beginPath();
        context.arc(shootingStar.x, shootingStar.y, 1.2, 0, Math.PI * 2);
        context.fillStyle = `rgba(255, 255, 255, ${trailAlpha})`;
        context.fill();

        context.restore();

        shootingStar.x += shootingStar.vx;
        shootingStar.y += shootingStar.vy;
        shootingStar.life--;
        if (shootingStar.life <= 0) {
          shootingStar = null;
        }
      }

      // 1. Atmosphere Outer Glow (Blue orbital halo with day/night bias)
      context.beginPath();
      context.arc(cx, cy, radius * 1.14, 0, Math.PI * 2);
      context.fillStyle = glowGrad;
      context.fill();

      // 2. Realistic Ocean Sphere (Sunlit Azure Blue vs Night Dark Navy)
      context.beginPath();
      context.arc(cx, cy, radius, 0, Math.PI * 2);

      // Project sun position to determine specular reflection on water
      const sunProj = projection([sunLng, sunLat]);
      const centerCoords = projection.invert([cx, cy]);
      const isSunFacing = centerCoords ? d3.geoDistance(centerCoords, [sunLng, sunLat]) < Math.PI / 2 : true;

      const oceanLightX = isSunFacing && sunProj ? sunProj[0] : cx - radius * 0.3;
      const oceanLightY = isSunFacing && sunProj ? sunProj[1] : cy - radius * 0.3;

      const oceanGrad = context.createRadialGradient(
        oceanLightX,
        oceanLightY,
        radius * 0.1,
        cx,
        cy,
        radius
      );
      oceanGrad.addColorStop(0, '#1E40AF'); // Radiant sunlit ocean
      oceanGrad.addColorStop(0.35, '#1E293B'); // Deep coastal shelf
      oceanGrad.addColorStop(0.75, '#0F172A'); // Abyssal waters
      oceanGrad.addColorStop(1, '#020617'); // Space edge

      context.fillStyle = oceanGrad;
      context.fill();

      // Delicate outer limb edge stroke
      context.lineWidth = 1.2;
      context.strokeStyle = 'rgba(147, 197, 253, 0.4)';
      context.stroke();

      // 3. Coordinate Graticule Grid
      context.beginPath();
      path(graticule());
      context.lineWidth = 0.55;
      context.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      context.stroke();

      // 4. REALISTIC LANDMASS POLYGONS (Natural Earth Continents & Islands)
      if (worldLandGeo && worldLandGeo.features) {
        context.save();
        context.beginPath();
        context.arc(cx, cy, radius, 0, Math.PI * 2);
        context.clip();

        // A. Base Continent Land Fill (Rich Earth Forest & Moss Green)
        context.beginPath();
        worldLandGeo.features.forEach(f => path(f));
        context.fillStyle = '#2A4E31'; // Natural Earth foliage green
        context.fill();

        // B. Fine Coastline Contours (Luminous emerald coast)
        context.lineWidth = 1.0;
        context.strokeStyle = 'rgba(134, 239, 172, 0.45)';
        context.stroke();

        // C. Detailed Country Borders (if countries GeoJSON is loaded)
        if (countriesData && countriesData.features) {
          context.beginPath();
          countriesData.features.forEach(f => path(f));
          context.lineWidth = 0.5;
          context.strokeStyle = 'rgba(255, 255, 255, 0.14)'; // Hairline nation borders
          context.stroke();
        }

        context.restore();
      }

      // 5. REALISTIC BRIGHT SIDE & DARK SIDE (Day/Night Terminator)
      try {
        context.save();
        context.beginPath();
        context.arc(cx, cy, radius, 0, Math.PI * 2);
        context.clip();

        // A. Night Hemisphere Shadow (Dark Side)
        context.beginPath();
        path(nightCircleGeo);
        context.fillStyle = 'rgba(3, 7, 22, 0.74)'; // Deep atmospheric night shadow
        context.fill();

        // B. Core Night Deepening
        context.beginPath();
        path(coreNightCircleGeo);
        context.fillStyle = 'rgba(2, 4, 15, 0.28)';
        context.fill();

        // C. Twilight Terminator Glow (Warm golden sunrise/sunset band along day/night boundary)
        context.beginPath();
        path(twilightCircleGeo);
        context.lineWidth = 3.2;
        context.strokeStyle = 'rgba(249, 115, 22, 0.32)'; // Golden dusk/dawn light
        context.stroke();

        context.restore();
      } catch (e) {}

      // 6. NASA-Style City Night Lights (Only sparkle on the dark side!)
      if (centerCoords) {
        WORLD_CITY_LIGHTS.forEach(city => {
          // Check if city is in nighttime (solar angle < -0.04)
          const cosSolar = (
            Math.sin(city.lat * rad) * Math.sin(sunLat * rad) +
            Math.cos(city.lat * rad) * Math.cos(sunLat * rad) * Math.cos((city.lng - sunLng) * rad)
          );

          if (cosSolar < -0.04) {
            // City is on the dark/night side
            if (d3.geoDistance(centerCoords, [city.lng, city.lat]) < Math.PI / 2) {
              const pt = projection([city.lng, city.lat]);
              if (pt) {
                // Subtle golden night light
                context.beginPath();
                context.arc(pt[0], pt[1], city.r || 1.4, 0, Math.PI * 2);
                context.fillStyle = 'rgba(253, 224, 71, 0.88)';
                context.shadowColor = '#F59E0B';
                context.shadowBlur = 4;
                context.fill();
                context.shadowBlur = 0; // Reset shadow
              }
            }
          }
        });
      }

      // 7. Sunlit Day-Side Specular Solar Glow
      if (isSunFacing && sunProj) {
        context.save();
        context.beginPath();
        context.arc(cx, cy, radius, 0, Math.PI * 2);
        context.clip();

        const sunGlare = context.createRadialGradient(
          sunProj[0], sunProj[1], 0,
          sunProj[0], sunProj[1], radius * 0.75
        );
        sunGlare.addColorStop(0, 'rgba(255, 255, 255, 0.28)');
        sunGlare.addColorStop(0.4, 'rgba(254, 240, 138, 0.08)');
        sunGlare.addColorStop(1, 'rgba(255, 255, 255, 0)');
        context.beginPath();
        context.arc(sunProj[0], sunProj[1], radius * 0.75, 0, Math.PI * 2);
        context.fillStyle = sunGlare;
        context.fill();

        context.restore();
      }

      // 8. Great-Circle Connecting Love Line
      const route = {
        type: 'LineString',
        coordinates: [userCoords, partnerCoords]
      };
      dashOffset -= 0.6;
      context.beginPath();
      path(route);
      context.lineWidth = 2.4;
      context.setLineDash([6, 5]);
      context.lineDashOffset = dashOffset;
      context.strokeStyle = '#E07A5F';
      context.shadowColor = 'rgba(224, 122, 95, 0.8)';
      context.shadowBlur = 6;
      context.stroke();
      context.setLineDash([]);
      context.shadowBlur = 0;

      // 9. Project & Update Avatar Pins (Pure Avatars, NO TEXT)
      if (centerCoords) {
        const userDist = d3.geoDistance(centerCoords, userCoords);
        const partnerDist = d3.geoDistance(centerCoords, partnerCoords);
        const isUserVis = userDist < Math.PI / 2;
        const isPartnerVis = partnerDist < Math.PI / 2;

        const uP = projection(userCoords);
        const pP = projection(partnerCoords);

        if (userPinRef.current && uP) {
          if (isUserVis) {
            userPinRef.current.style.display = 'flex';
            userPinRef.current.style.left = `${uP[0]}px`;
            userPinRef.current.style.top = `${uP[1]}px`;
            userPinRef.current.style.opacity = '1';
          } else {
            userPinRef.current.style.display = 'none';
          }
        }

        if (partnerPinRef.current && pP) {
          if (isPartnerVis) {
            partnerPinRef.current.style.display = 'flex';
            partnerPinRef.current.style.left = `${pP[0]}px`;
            partnerPinRef.current.style.top = `${pP[1]}px`;
            partnerPinRef.current.style.opacity = '1';
          } else {
            partnerPinRef.current.style.display = 'none';
          }
        }
      }

      // Smooth auto rotation
      if (autoRotate) {
        rotation[0] += 0.22;
        projection.rotate(rotation);
      }

      animFrameId = requestAnimationFrame(render);
    };

    render();

    // Drag-to-rotate interaction (horizontal and vertical tilt)
    let startX = 0;
    let startY = 0;
    let startRot = [0, 0];

    const onMouseDown = (e) => {
      isDragging = true;
      startX = e.clientX;
      startY = e.clientY;
      startRot = [...rotation];
      startAnimation();
    };

    const onMouseMove = (e) => {
      if (!isDragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      rotation[0] = startRot[0] + dx * 0.45;
      rotation[1] = Math.max(-75, Math.min(75, startRot[1] - dy * 0.45));
      projection.rotate(rotation);
      startAnimation();
    };

    const onMouseUp = () => {
      isDragging = false;
    };

    // Touch support
    const onTouchStart = (e) => {
      if (e.touches.length === 1) {
        isDragging = true;
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
        startRot = [...rotation];
        startAnimation();
      }
    };

    const onTouchMove = (e) => {
      if (!isDragging || e.touches.length !== 1) return;
      const dx = e.touches[0].clientX - startX;
      const dy = e.touches[0].clientY - startY;
      rotation[0] = startRot[0] + dx * 0.45;
      rotation[1] = Math.max(-75, Math.min(75, startRot[1] - dy * 0.45));
      projection.rotate(rotation);
      startAnimation();
    };

    const onTouchEnd = () => {
      isDragging = false;
    };

    const canvasElem = canvas;
    canvasElem.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);

    canvasElem.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onTouchEnd);

    const onVisibilityChange = () => {
      if (!document.hidden && isVisible) {
        startAnimation();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const observer = new IntersectionObserver(([entry]) => {
      isVisible = Boolean(entry?.isIntersecting);
      if (isVisible) {
        startAnimation();
      }
    }, { threshold: 0.05 });
    if (containerRef.current) observer.observe(containerRef.current);

    return () => {
      if (animFrameId) cancelAnimationFrame(animFrameId);
      observer.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      canvasElem.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);

      canvasElem.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
    };
  }, [userCoords, partnerCoords, midLng, midLat, height, autoRotate, solarData, countriesData]);

  return (
    <div
      ref={containerRef}
      className={`partner-world-globe-container ${className}`}
      style={{
        position: 'relative',
        width: '100%',
        height: typeof height === 'number' ? `${height}px` : height,
        minHeight: typeof height === 'number' ? `${height}px` : '340px',
        borderRadius: '20px',
        background: 'radial-gradient(circle at 50% 50%, #0C1222 0%, #060913 60%, #020308 100%)',
        border: '2px solid var(--border-subtle, #232B2B)',
        boxShadow: '4px 6px 0 var(--border-subtle, #232B2B)',
        overflow: 'hidden',
        userSelect: 'none',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}
    >
      {/* Top Header Strip: Left Branding & Distance Badge, Right Pause/Play Toggle */}
      <div
        style={{
          position: 'absolute',
          top: '0.85rem',
          left: '1rem',
          right: '1rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          zIndex: 20,
          pointerEvents: 'none'
        }}
      >
        {/* Left: [ 🌐 ] Our World + [ ♥ 6,368 km • 3h diff ] */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap', pointerEvents: 'auto' }}>
          <div
            style={{
              width: '28px',
              height: '28px',
              borderRadius: '8px',
              background: 'rgba(255, 255, 255, 0.06)',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 2px 6px rgba(0,0,0,0.2)'
            }}
          >
            <Globe size={15} color="#E07A5F" />
          </div>

          <h3
            style={{
              fontFamily: 'var(--font-serif, "Playfair Display", Georgia, serif)',
              fontSize: '1.05rem',
              fontWeight: 600,
              color: '#F8FAFC',
              margin: 0,
              letterSpacing: '-0.01em',
              textShadow: '0 2px 8px rgba(0,0,0,0.5)'
            }}
          >
            Our World
          </h3>

          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              background: 'rgba(224, 122, 95, 0.16)',
              backdropFilter: 'blur(8px)',
              border: '1px solid rgba(224, 122, 95, 0.32)',
              borderRadius: '999px',
              padding: '0.2rem 0.65rem',
              fontSize: '0.73rem',
              fontWeight: 600,
              color: '#FCD5CE',
              boxShadow: '0 2px 6px rgba(0,0,0,0.2)'
            }}
          >
            <span style={{ color: '#E07A5F' }}>♥</span>
            <span>
              {distanceKm ? distanceKm.toLocaleString() : '6,368'} km
              <span style={{ opacity: 0.5, margin: '0 0.3rem' }}>•</span>
              {absDiff === 0 ? 'Same time' : `${absDiff}h diff`}
            </span>
          </div>
        </div>

        {/* Right: [ 🧭 Paused / Auto-spinning ] */}
        <button
          type="button"
          onClick={() => {
            playPopSound();
            setAutoRotate(r => !r);
          }}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.38rem',
            background: 'rgba(255, 255, 255, 0.05)',
            backdropFilter: 'blur(10px)',
            border: '1px solid rgba(255, 255, 255, 0.14)',
            borderRadius: '999px',
            padding: '0.26rem 0.75rem',
            fontSize: '0.72rem',
            fontWeight: 600,
            color: '#E2E8F0',
            cursor: 'pointer',
            pointerEvents: 'auto',
            boxShadow: '0 2px 8px rgba(0,0,0,0.25)',
            transition: 'all 0.2s ease'
          }}
          title={autoRotate ? 'Click to pause auto-rotation' : 'Click to start auto-spinning'}
        >
          <Compass 
            size={12} 
            color="#E07A5F" 
            style={{ 
              animation: autoRotate ? 'spin 6s linear infinite' : 'none',
              transformOrigin: 'center'
            }} 
          />
          <span>{autoRotate ? 'Auto-spinning' : 'Paused'}</span>
        </button>
      </div>

      {/* Main Celestial Canvas with Pure Avatar Bio Pins (NO TEXT) */}
      <div style={{ position: 'relative', width: '100%', height: `${height}px`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <canvas
          ref={canvasRef}
          style={{
            width: '100%',
            height: `${height}px`,
            cursor: 'grab',
            touchAction: 'none'
          }}
        />

        {/* User Avatar Bio Pin on Map (NO TEXT) */}
        <div
          ref={userPinRef}
          style={{
            position: 'absolute',
            transform: 'translate(-50%, -50%)',
            pointerEvents: 'none',
            zIndex: 10,
            display: 'none',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'opacity 0.2s ease'
          }}
        >
          <div
            style={{
              position: 'relative',
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              backgroundColor: '#FFFFFF',
              border: '2px solid #587A65',
              boxShadow: '0 0 14px rgba(88, 122, 101, 0.85), 0 3px 8px rgba(0,0,0,0.5)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden'
            }}
          >
            <AvatarRenderer avatar={currentUser?.avatar} size={26} />
          </div>
          {/* Subtle pulsating halo */}
          <div
            style={{
              position: 'absolute',
              inset: '-4px',
              borderRadius: '50%',
              border: '1.5px solid rgba(88, 122, 101, 0.65)',
              animation: 'ping 2s cubic-bezier(0, 0, 0.2, 1) infinite',
              pointerEvents: 'none'
            }}
          />
        </div>

        {/* Partner Avatar Bio Pin on Map (NO TEXT) */}
        <div
          ref={partnerPinRef}
          style={{
            position: 'absolute',
            transform: 'translate(-50%, -50%)',
            pointerEvents: 'none',
            zIndex: 10,
            display: 'none',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'opacity 0.2s ease'
          }}
        >
          <div
            style={{
              position: 'relative',
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              backgroundColor: '#FFFFFF',
              border: '2px solid #E07A5F',
              boxShadow: '0 0 14px rgba(224, 122, 95, 0.85), 0 3px 8px rgba(0,0,0,0.5)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden'
            }}
          >
            <AvatarRenderer avatar={partner?.avatar} size={26} />
          </div>
          {/* Subtle pulsating halo */}
          <div
            style={{
              position: 'absolute',
              inset: '-4px',
              borderRadius: '50%',
              border: '1.5px solid rgba(224, 122, 95, 0.65)',
              animation: 'ping 2s cubic-bezier(0, 0, 0.2, 1) infinite',
              pointerEvents: 'none'
            }}
          />
        </div>
      </div>
    </div>
  );
}
