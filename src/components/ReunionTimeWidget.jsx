import React, { useState, useEffect, useRef, useMemo, lazy, Suspense } from 'react';
import { 
  Clock, 
  Calendar, 
  Sparkles, 
  Settings2, 
  Heart, 
  ChevronRight, 
  Plane, 
  Volume2, 
  VolumeX, 
  Check, 
  X,
  Compass,
  ArrowRightLeft,
  MapPin,
  Layers,
  Minimize2,
  Globe
} from 'lucide-react';
import { playPopSound, playClockTickSound } from '../utils/soundEffects';
import { getServerTime } from '../utils/serverTime';
import { getDSTAwareOffset, getTimezoneDetails, findCityDetails, resolvePersonTimezone, formatPersonTime } from '../utils/worldCities';
import FlipCountdownDisplay from './FlipCountdownDisplay';
import { useApp } from '../context/AppContext';
import '../styles/ReunionTimeWidget.css';

const GlobeCountdownCanvas = lazy(() => import('./GlobeCountdownCanvas'));

// Default Widget Preferences
const STORAGE_KEY = 'lovi_reunion_widget_config';

const DEFAULT_CONFIG = {
  // Reunion Details
  reunionTitle: 'Next Time We Meet',
  reunionCity: 'Tokyo, Japan',
  reunionDate: (() => {
    const d = new Date();
    d.setDate(d.getDate() + 18);
    return d.toISOString().split('T')[0];
  })(),
  reunionTime: '18:00',
  
  // Widget Customization
  theme: 'midnight', // 'midnight' | 'glass' | 'parchment' | 'material' | 'rose'
  layout: 'globe', // 'globe' (3D Dotted Wireframe Earth) | 'medium' (Clock + Countdown) | 'compact' (Slim 1-line) | 'dual_dial' (Two Clocks)
  showClock: true,
  showCountdown: true,
  showHourDiff: true,
  clockTarget: 'partner', // 'partner' | 'user'
  secondHandMode: 'smooth', // 'smooth' | 'tick'
  enableTickSound: false
};

// Theme presets matching iOS & Android widgets
const THEMES = {
  glass: {
    id: 'glass',
    name: 'Atelier Ivory',
    cardBg: '#FFFFFF',
    backdropFilter: 'none',
    border: '1px solid rgba(44, 38, 34, 0.08)',
    textColor: '#231E1C',
    mutedColor: '#786B63',
    accentColor: '#C85A48',
    pillBg: '#F7F4EE',
    tallyBg: '#FAF8F5',
    tallyBorder: 'rgba(44, 38, 34, 0.08)',
    clockDialBg: '#FCFAF7',
    clockBorder: 'rgba(44, 38, 34, 0.16)',
    clockTicks: '#786B63',
    hourHand: '#231E1C',
    minuteHand: '#362E2A',
    secondHand: '#C85A48',
    pinColor: '#B86E38'
  },
  parchment: {
    id: 'parchment',
    name: 'Vintage Parchment',
    cardBg: '#F7F3E9',
    backdropFilter: 'none',
    border: '1px solid #D8CCA3',
    textColor: '#3A2E20',
    mutedColor: '#7A6B56',
    accentColor: '#8C5338',
    pillBg: '#EFE8D6',
    tallyBg: '#FAF5EA',
    tallyBorder: '#D8CCA3',
    clockDialBg: '#FAF5EA',
    clockBorder: '#BFA87E',
    clockTicks: '#8C7A5D',
    hourHand: '#3A2E20',
    minuteHand: '#4A3B2B',
    secondHand: '#A64B2A',
    pinColor: '#C49746'
  },
  midnight: {
    id: 'midnight',
    name: 'Midnight Gold',
    cardBg: '#18202F',
    backdropFilter: 'none',
    border: '1px solid #2B374E',
    textColor: '#F8FAFC',
    mutedColor: '#94A3B8',
    accentColor: '#F59E0B',
    pillBg: '#243046',
    tallyBg: '#1D273B',
    tallyBorder: '#2E3D59',
    clockDialBg: '#131A26',
    clockBorder: '#F59E0B',
    clockTicks: '#FCD34D',
    hourHand: '#F8FAFC',
    minuteHand: '#E2E8F0',
    secondHand: '#F59E0B',
    pinColor: '#FCD34D'
  },
  material: {
    id: 'material',
    name: 'Quiet Sage',
    cardBg: '#EDF3EC',
    backdropFilter: 'none',
    border: '1px solid #C4D7C2',
    textColor: '#233827',
    mutedColor: '#536E58',
    accentColor: '#4A7A54',
    pillBg: '#DFEAE0',
    tallyBg: '#F4F8F3',
    tallyBorder: '#C4D7C2',
    clockDialBg: '#FFFFFF',
    clockBorder: '#ADC6AB',
    clockTicks: '#6D8E73',
    hourHand: '#233827',
    minuteHand: '#3A5740',
    secondHand: '#D97706',
    pinColor: '#536E58'
  },
  rose: {
    id: 'rose',
    name: 'Blush Velvet',
    cardBg: '#FCF3F3',
    backdropFilter: 'none',
    border: '1px solid #F3CFD0',
    textColor: '#4A2A2F',
    mutedColor: '#8C5D64',
    accentColor: '#D95B6A',
    pillBg: '#F8E3E5',
    tallyBg: '#FDF6F7',
    tallyBorder: '#F3CFD0',
    clockDialBg: '#FFFFFF',
    clockBorder: '#EBB4B8',
    clockTicks: '#B57C83',
    hourHand: '#4A2A2F',
    minuteHand: '#6A3D44',
    secondHand: '#D95B6A',
    pinColor: '#D95B6A'
  }
};

/**
 * Vintage Mechanical Analog Clock Component
 * Smooth 60fps mechanical sweep or discrete ticking hand with vintage Roman markers
 */
function VintageAnalogClock({ 
  targetOffset, 
  title, 
  city, 
  themeStyle, 
  size = 98, 
  secondHandMode = 'smooth',
  enableTickSound = false 
}) {
  const radius = size / 2;
  const cx = radius;
  const cy = radius;
  const innerR = radius - 6;

  // Compute initial static angles for immediate correct first paint
  const initialAngles = useMemo(() => {
    const now = getServerTime();
    const utc = now.getTime() + (now.getTimezoneOffset() * 60000);
    const targetTime = new Date(utc + (3600000 * targetOffset));
    const hours = targetTime.getHours();
    const minutes = targetTime.getMinutes();
    const seconds = targetTime.getSeconds();
    return {
      hour: ((hours % 12) + minutes / 60 + seconds / 3600) * 30,
      minute: (minutes + seconds / 60) * 6,
      second: seconds * 6
    };
  }, [targetOffset]);

  const hourHandRef = useRef(null);
  const minuteHandRef = useRef(null);
  const secondHandRef = useRef(null);
  const lastSecRef = useRef(-1);

  useEffect(() => {
    const updateHands = () => {
      const now = getServerTime();
      const utc = now.getTime() + (now.getTimezoneOffset() * 60000);
      const targetTime = new Date(utc + (3600000 * targetOffset));

      const hours = targetTime.getHours();
      const minutes = targetTime.getMinutes();
      const seconds = targetTime.getSeconds();

      const secondDeg = seconds * 6; // 360 / 60
      const minuteDeg = (minutes + seconds / 60) * 6; // 360 / 60
      const hourDeg = ((hours % 12) + minutes / 60 + seconds / 3600) * 30; // 360 / 12

      // Directly update SVG transform attributes without triggering any React re-render
      if (hourHandRef.current) {
        hourHandRef.current.setAttribute('transform', `rotate(${hourDeg}, ${cx}, ${cy})`);
      }
      if (minuteHandRef.current) {
        minuteHandRef.current.setAttribute('transform', `rotate(${minuteDeg}, ${cx}, ${cy})`);
      }
      if (secondHandRef.current) {
        secondHandRef.current.setAttribute('transform', `rotate(${secondDeg}, ${cx}, ${cy})`);
      }

      // Subtle mechanical tick audio every whole second if enabled
      if (enableTickSound && seconds !== lastSecRef.current) {
        lastSecRef.current = seconds;
        playClockTickSound();
      }
    };

    updateHands();
    const timer = setInterval(updateHands, 1000);
    return () => clearInterval(timer);
  }, [targetOffset, enableTickSound, cx, cy]);

  // Roman numerals positions (12, 3, 6, 9)
  const romanMarkers = [
    { text: 'XII', angle: 0 },
    { text: 'III', angle: 90 },
    { text: 'VI', angle: 180 },
    { text: 'IX', angle: 270 }
  ];

  // 60 minute / 12 hour tick marks
  const ticks = Array.from({ length: 60 }, (_, i) => i * 6);

  return (
    <div className="reunion-clock-figure">
      <div 
        className="reunion-dial-case"
        style={{
          width: `${size}px`,
          height: `${size}px`,
        }}
        title={`${title}: ${city}`}
      >
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
          {/* Outer Bezel */}
          <circle 
            cx={cx} 
            cy={cy} 
            r={radius - 1} 
            fill={themeStyle.clockDialBg} 
            stroke={themeStyle.clockBorder} 
            strokeWidth="1.5" 
          />
          {/* Subtle Vintage Inner Chapter Ring */}
          <circle 
            cx={cx} 
            cy={cy} 
            r={innerR - 4} 
            fill="none" 
            stroke={themeStyle.clockBorder} 
            strokeWidth="0.75" 
            strokeDasharray="2 2"
            opacity="0.5"
          />

          {/* 60 Precision Dial Ticks */}
          {ticks.map((deg, i) => {
            const rad = ((deg - 90) * Math.PI) / 180;
            const isHour = deg % 30 === 0;
            const tickLen = isHour ? 4.5 : 2;
            const r1 = innerR;
            const r2 = innerR - tickLen;
            const x1 = cx + r1 * Math.cos(rad);
            const y1 = cy + r1 * Math.sin(rad);
            const x2 = cx + r2 * Math.cos(rad);
            const y2 = cy + r2 * Math.sin(rad);
            return (
              <line 
                key={i} 
                x1={x1} 
                y1={y1} 
                x2={x2} 
                y2={y2} 
                stroke={themeStyle.clockTicks} 
                strokeWidth={isHour ? 1.2 : 0.6} 
                strokeOpacity={isHour ? 0.9 : 0.45}
                strokeLinecap="round"
              />
            );
          })}

          {/* Roman Numerals: XII, III, VI, IX in Editorial Serif */}
          {romanMarkers.map(({ text, angle }) => {
            const rad = ((angle - 90) * Math.PI) / 180;
            const textR = innerR - 11;
            const x = cx + textR * Math.cos(rad);
            const y = cy + textR * Math.sin(rad);
            return (
              <text
                key={text}
                x={x}
                y={y}
                fill={themeStyle.textColor}
                fontSize={size > 80 ? '7.5' : '6.5'}
                fontFamily="'Newsreader', Georgia, serif"
                fontWeight="600"
                textAnchor="middle"
                dominantBaseline="central"
                letterSpacing="0.4px"
              >
                {text}
              </text>
            );
          })}

          {/* Vintage Hour Hand (Ornate spade/tapered) */}
          <g ref={hourHandRef} transform={`rotate(${initialAngles.hour}, ${cx}, ${cy})`}>
            <line 
              x1={cx} 
              y1={cy + 4} 
              x2={cx} 
              y2={cy - radius * 0.48} 
              stroke={themeStyle.hourHand} 
              strokeWidth="2.8" 
              strokeLinecap="round" 
            />
            {/* Hour Spade Accent */}
            <circle 
              cx={cx} 
              cy={cy - radius * 0.35} 
              r="2.2" 
              fill={themeStyle.hourHand} 
            />
          </g>

          {/* Vintage Minute Hand (Sleek elongated) */}
          <g ref={minuteHandRef} transform={`rotate(${initialAngles.minute}, ${cx}, ${cy})`}>
            <line 
              x1={cx} 
              y1={cy + 5} 
              x2={cx} 
              y2={cy - radius * 0.72} 
              stroke={themeStyle.minuteHand} 
              strokeWidth="1.8" 
              strokeLinecap="round" 
            />
          </g>

          {/* Second Hand (Smooth Sweeping Needle Hand) */}
          <g 
            ref={secondHandRef} 
            transform={`rotate(${initialAngles.second}, ${cx}, ${cy})`}
            style={{ transition: secondHandMode === 'smooth' ? 'transform 0.25s linear' : 'none' }}
          >
            <line 
              x1={cx} 
              y1={cy + 8} 
              x2={cx} 
              y2={cy - radius * 0.78} 
              stroke={themeStyle.secondHand} 
              strokeWidth="1" 
              strokeLinecap="round" 
            />
            {/* Second Hand Counterweight */}
            <circle 
              cx={cx} 
              cy={cy + 5} 
              r="1.6" 
              fill={themeStyle.secondHand} 
            />
          </g>

          {/* Center Brass Cap Rivet */}
          <circle 
            cx={cx} 
            cy={cy} 
            r="3" 
            fill={themeStyle.pinColor} 
            stroke="#FFFFFF" 
            strokeWidth="0.8" 
          />
        </svg>
      </div>

      {/* Clock Sub-caption */}
      <div className="reunion-clock-caption">
        <div className="reunion-clock-title">
          {title}
        </div>
        <div className="reunion-clock-city">
          {city}
        </div>
      </div>
    </div>
  );
}

/**
 * Main Customizable Reunion & Timezone Widget
 */
export default function ReunionTimeWidget({ 
  currentUser: propUser, 
  partner: propPartner,
  reunionConfig: propConfig,
  onUpdateReunionConfig: propOnUpdate
}) {
  const appContext = useApp();

  const currentUser = propUser || appContext.currentUser;
  const partner = propPartner || appContext.partner;
  const sharedReunionConfig = propConfig || appContext.reunionConfig;
  const updateSharedReunionConfig = propOnUpdate || appContext.updateReunionConfig;
  const coupleId = currentUser?.coupleId || currentUser?.couple_id || partner?.coupleId || partner?.couple_id;

  // Load persisted widget config (prioritizing shared couple config)
  const [config, setConfig] = useState(() => {
    if (sharedReunionConfig && (sharedReunionConfig.reunionDate || sharedReunionConfig.reunionCity)) {
      return { ...DEFAULT_CONFIG, ...sharedReunionConfig };
    }
    try {
      const cId = coupleId;
      const scoped = cId ? localStorage.getItem(`lovi_reunion_${cId}`) : null;
      if (scoped) {
        const parsed = JSON.parse(scoped);
        return { ...DEFAULT_CONFIG, ...parsed, layout: parsed.layout || 'globe' };
      }
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return { ...DEFAULT_CONFIG, ...parsed, layout: parsed.layout || 'globe' };
      }
    } catch (e) {}
    return DEFAULT_CONFIG;
  });

  const [showConfigModal, setShowConfigModal] = useState(false);
  const [tempConfig, setTempConfig] = useState(config);

  // Synchronize when partner or AppContext updates shared reunion details
  useEffect(() => {
    if (sharedReunionConfig && (sharedReunionConfig.reunionDate || sharedReunionConfig.reunionCity)) {
      setConfig(prev => ({ ...prev, ...sharedReunionConfig }));
    }
  }, [sharedReunionConfig]);

  // Time calculations - synchronized to real-time server clock
  const [currentTime, setCurrentTime] = useState(() => getServerTime());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(getServerTime());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Save config to shared couple database and sync to partner in real-time
  const saveConfig = (newConfig) => {
    setConfig(newConfig);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newConfig));
      if (coupleId) localStorage.setItem(`lovi_reunion_${coupleId}`, JSON.stringify(newConfig));
    } catch (e) {}

    // AppContext saves it, tells the partner and listens for their changes
    if (typeof updateSharedReunionConfig === 'function') {
      updateSharedReunionConfig(newConfig);
    }
  };

  // Active theme
  const themeStyle = THEMES[config.theme] || THEMES.glass;
  const followsApp = themeStyle === THEMES.glass; // the plain look takes the app's own colours, so it also works in the dark theme

  // Timezone Offsets & Hour Difference - fully DST-aware for both partners
  const browserOffset = -(currentTime.getTimezoneOffset() / 60);
  const userOffset = getDSTAwareOffset(
    currentUser?.timezoneOffset ?? browserOffset,
    currentUser?.city || '',
    currentTime,
    currentUser?.timeZone
  );
  const partnerOffset = getDSTAwareOffset(
    typeof partner?.timezoneOffset === 'number' ? partner.timezoneOffset : 11,
    partner?.city || '',
    currentTime,
    resolvePersonTimezone(partner)
  );
  const diffHours = partnerOffset - userOffset;
  const absDiff = Math.abs(diffHours);

  // Timezone and DST metadata for both partners
  const userTzDetails = getTimezoneDetails(currentUser, currentTime);
  const partnerTzDetails = getTimezoneDetails(partner, currentTime);
  const hasActiveDST = userTzDetails.isDST || partnerTzDetails.isDST;

  const userTimeStr = formatPersonTime(currentUser, currentTime);
  const partnerTimeStr = formatPersonTime(partner, currentTime);

  // Live Countdown Calculation to Reunion
  const reunionTimestamp = new Date(`${config.reunionDate}T${config.reunionTime || '00:00'}`).getTime();
  const nowMs = currentTime.getTime();
  const diffMs = reunionTimestamp - nowMs;
  const isPast = diffMs <= 0;

  const totalSecs = Math.max(0, Math.floor(diffMs / 1000));
  const days = Math.floor(totalSecs / 86400);
  const hours = Math.floor((totalSecs % 86400) / 3600);
  const minutes = Math.floor((totalSecs % 3600) / 60);
  const seconds = totalSecs % 60;

  // Format reunion date for display
  const reunionDateDisplay = new Date(`${config.reunionDate}T00:00:00`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });

  // Handle open modal
  const handleOpenCustomizer = () => {
    playPopSound();
    setTempConfig({ ...config });
    setShowConfigModal(true);
  };

  // Quick preset days helper
  const handleSetQuickDays = (daysToAdd) => {
    playPopSound();
    const d = new Date();
    d.setDate(d.getDate() + daysToAdd);
    const dateStr = d.toISOString().split('T')[0];
    setTempConfig(prev => ({ ...prev, reunionDate: dateStr }));
  };

  return (
    <>
      {/* Widget Container */}
      <div 
        id="reunion-timezone-widget"
        className="reunion-widget-card"
        style={{
          '--widget-card-bg': followsApp ? 'var(--color-surface)' : themeStyle.cardBg,
          '--widget-border': themeStyle.border,
          '--widget-text': followsApp ? 'var(--color-ink)' : themeStyle.textColor,
          '--widget-muted': followsApp ? 'var(--color-ink-2)' : themeStyle.mutedColor,
          '--widget-accent': themeStyle.accentColor,
          '--widget-pill-bg': followsApp ? 'var(--color-paper-2)' : themeStyle.pillBg,
          '--widget-pill-border': themeStyle.clockBorder || 'rgba(44, 38, 34, 0.1)',
          '--widget-tally-bg': themeStyle.tallyBg || 'var(--color-paper-2)',
          '--widget-tally-border': themeStyle.tallyBorder || 'rgba(44, 38, 34, 0.08)',
          backdropFilter: themeStyle.backdropFilter,
          WebkitBackdropFilter: themeStyle.backdropFilter,
          padding: 0,
          overflow: 'hidden'
        }}
      >
        <div style={{ padding: '1.15rem 1.4rem' }}>
          {/* Top Header: Widget Label & Smartphone Customize Button */}
          <div className="reunion-header-strip">
          
          {/* Timezone Difference Tag */}
          <div className="reunion-tz-group">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
              <div className="reunion-tz-pill">
                <Plane size={13} className="reunion-tz-icon" style={{ transform: 'rotate(-45deg)' }} />
                <span className="reunion-tz-status">
                  {diffHours === 0 
                    ? 'Same Timezone' 
                    : diffHours > 0 
                      ? `${partner?.name || 'Partner'} is +${diffHours}h ahead` 
                      : `${partner?.name || 'Partner'} is ${absDiff}h behind`}
                </span>
              </div>
              {hasActiveDST && (
                <span 
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.25rem',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    letterSpacing: '0.02em',
                    color: 'var(--color-waiting)',
                    backgroundColor: '#FEF3C7',
                    padding: '0.2rem 0.55rem',
                    borderRadius: '999px',
                    border: '1px solid #FCD34D'
                  }}
                  title={partnerTzDetails.isDST ? `${partner?.name || 'Partner'} is observing Daylight Saving Time` : `${currentUser?.name || 'You'} are observing Daylight Saving Time`}
                >
                  Daylight saving active ({partnerTzDetails.isDST ? (partner?.city?.split(',')?.[0] || partner?.name || 'Partner') : (currentUser?.city?.split(',')?.[0] || 'You')})
                </span>
              )}
            </div>
            <div className="reunion-tz-times">
              <span>{currentUser?.name || 'You'}: {userTimeStr}</span>
              <span className="reunion-tz-divider">↔</span>
              <span>{partner?.name || 'Partner'}: {partnerTimeStr}</span>
            </div>
          </div>

          {/* Action buttons: 3D Globe quick toggle & Full Customizer */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => {
                playPopSound();
                saveConfig({
                  ...config,
                  layout: config.layout === 'globe' ? 'medium' : 'globe'
                });
              }}
              className="reunion-customize-btn"
              style={{
                background: config.layout === 'globe' ? 'rgba(224, 122, 95, 0.15)' : undefined,
                borderColor: config.layout === 'globe' ? themeStyle.accentColor : undefined,
                color: config.layout === 'globe' ? themeStyle.accentColor : undefined
              }}
              title="Toggle between 3D Wireframe Globe and Classic Clock countdown"
            >
              <Globe size={12} color={themeStyle.accentColor} />
              <span>{config.layout === 'globe' ? 'Classic Clock' : '3D Globe'}</span>
            </button>

            <button
              onClick={handleOpenCustomizer}
              className="reunion-customize-btn"
              title="Customize widget theme, clocks, and reunion countdown"
            >
              <Settings2 size={12} color={themeStyle.accentColor} />
              <span>Customize</span>
            </button>
          </div>
        </div>

        {/* Content Body Based on Layout */}
        {config.layout === 'globe' ? (
          /* ================= 3D WIREFRAME DOTTED GLOBE COUNTDOWN LAYOUT ================= */
          <div style={{ display: 'flex', flexDirection: 'column', width: '100%', gap: '0.65rem' }}>
            {/* Header Lockup */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <Compass size={16} color="var(--widget-accent, #E07A5F)" />
                <span style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--widget-text)' }}>{config.reunionTitle}</span>
              </div>
              <div 
                style={{ 
                  display: 'inline-flex', 
                  alignItems: 'center', 
                  gap: '0.35rem', 
                  background: 'var(--widget-pill-bg)', 
                  padding: '0.25rem 0.65rem', 
                  borderRadius: '999px', 
                  fontSize: '0.75rem', 
                  color: 'var(--widget-muted)', 
                  border: '1px solid var(--widget-pill-border)' 
                }}
              >
                <Calendar size={12} />
                <span>{reunionDateDisplay}, {config.reunionCity}</span>
              </div>
            </div>

            {/* Countdown Tallies */}
            {isPast ? (
              <div style={{ background: 'rgba(22, 163, 74, 0.15)', border: '1px solid rgba(34, 197, 94, 0.3)', color: 'var(--color-online)', padding: '0.75rem 1rem', borderRadius: '14px', textAlign: 'center', fontWeight: 700 }}>
                Reunion day is here! Cherish every moment together.
              </div>
            ) : (
              <FlipCountdownDisplay
                days={days}
                hours={hours}
                minutes={minutes}
                seconds={seconds}
                theme={config.theme}
              />
            )}

            {/* 3D Interactive Wireframe Dotted Earth Globe */}
            <div style={{ width: '100%', borderRadius: '18px', overflow: 'hidden', border: '1px solid rgba(255, 255, 255, 0.08)', background: 'var(--color-ink)' }}>
              <Suspense fallback={<div style={{ height: 270 }} />}>
                <GlobeCountdownCanvas
                  userCoords={[
                    Number(
                      currentUser?.city?.toLowerCase().includes('melbourne') ? 144.9631 :
                      currentUser?.cityDetails?.longitude ?? currentUser?.longitude ?? 101.6869
                    ),
                    Number(
                      currentUser?.city?.toLowerCase().includes('melbourne') ? -37.8136 :
                      currentUser?.cityDetails?.latitude ?? currentUser?.latitude ?? 3.1390
                    )
                  ]}
                  destCoords={[
                    Number(
                      config.reunionCity?.toLowerCase().includes('melbourne') ? 144.9631 :
                      findCityDetails(config.reunionCity)?.lon ?? partner?.cityDetails?.longitude ?? (partner?.city?.toLowerCase().includes('melbourne') ? 144.9631 : partner?.longitude ?? 144.9631)
                    ),
                    Number(
                      config.reunionCity?.toLowerCase().includes('melbourne') ? -37.8136 :
                      findCityDetails(config.reunionCity)?.lat ?? partner?.cityDetails?.latitude ?? (partner?.city?.toLowerCase().includes('melbourne') ? -37.8136 : partner?.latitude ?? -37.8136)
                    )
                  ]}
                  userName={currentUser?.name || 'You'}
                  destName={config.reunionCity}
                  height={270}
                />
              </Suspense>
            </div>
          </div>
        ) : config.layout === 'compact' ? (
          /* ================= COMPACT 1-LINE PILL LAYOUT ================= */
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.65rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <div 
                style={{ 
                  width: '32px', 
                  height: '32px', 
                  borderRadius: '50%', 
                  background: themeStyle.pillBg, 
                  border: `1px solid ${themeStyle.clockBorder}`,
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center',
                  fontSize: '1rem' 
                }}
              >
                <Heart size={15} aria-hidden="true" />
              </div>
              <div>
                <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--widget-text)' }}>
                  {config.reunionTitle}
                </div>
                <div style={{ fontSize: '0.75rem', color: themeStyle.mutedColor }}>
                  {reunionDateDisplay}, {config.reunionCity}
                </div>
              </div>
            </div>

            {/* Countdown pill */}
            <div 
              style={{ 
                display: 'inline-flex', 
                alignItems: 'center', 
                gap: '0.45rem',
                background: themeStyle.pillBg,
                padding: '0.35rem 0.75rem',
                borderRadius: '999px',
                border: `1px solid ${themeStyle.clockBorder}`
              }}
            >
              <Clock size={13} color={themeStyle.accentColor} />
              {isPast ? (
                <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--color-online)' }}>Together Today! 🎉</span>
              ) : (
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.35rem', fontSize: '0.8rem', fontWeight: 700, color: 'var(--widget-text)' }}>
                  <span>{days}<small style={{ fontSize: '0.75rem', fontWeight: 500, color: themeStyle.mutedColor }}>d</small></span>
                  <span>{hours}<small style={{ fontSize: '0.75rem', fontWeight: 500, color: themeStyle.mutedColor }}>h</small></span>
                  <span>{minutes}<small style={{ fontSize: '0.75rem', fontWeight: 500, color: themeStyle.mutedColor }}>m</small></span>
                  <span style={{ color: themeStyle.accentColor }}>{seconds}<small style={{ fontSize: '0.75rem', fontWeight: 500 }}>s</small></span>
                </div>
              )}
            </div>
          </div>
        ) : config.layout === 'dual_dial' ? (
          /* ================= DUAL DIAL (WORLD CLOCK) LAYOUT ================= */
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-around', flexWrap: 'wrap', gap: '0.85rem', paddingTop: '0.2rem' }}>
            {/* User Clock */}
            <VintageAnalogClock 
              targetOffset={userOffset}
              title={`${currentUser?.name || 'You'} (Local)`}
              city={currentUser?.city?.split(',')?.[0] || 'Vancouver'}
              themeStyle={themeStyle}
              size={86}
              secondHandMode={config.secondHandMode}
              enableTickSound={config.enableTickSound}
            />

            {/* Center Reunion Badge */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', padding: '0 0.5rem', minWidth: '150px' }}>
              <Clock size={18} aria-hidden="true" style={{ marginBottom: '0.15rem' }} />
              <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--widget-text)' }}>
                {config.reunionTitle}
              </div>
              <div style={{ fontSize: '0.75rem', color: themeStyle.mutedColor, marginBottom: '0.35rem' }}>
                {reunionDateDisplay}
              </div>

              {/* Countdown Numbers */}
              {isPast ? (
                <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--color-online)' }}>Together Today! ❤️</span>
              ) : (
                <FlipCountdownDisplay
                  days={days}
                  hours={hours}
                  minutes={minutes}
                  seconds={seconds}
                  theme={config.theme}
                  compact={true}
                />
              )}
            </div>

            {/* Partner Clock */}
            <VintageAnalogClock 
              targetOffset={partnerOffset}
              title={`${partner?.name || 'Alex'}`}
              city={partner?.city?.split(',')?.[0] || 'Tokyo'}
              themeStyle={themeStyle}
              size={86}
              secondHandMode={config.secondHandMode}
              enableTickSound={false}
            />
          </div>
        ) : (
          /* ================= MEDIUM 2x1 SMART STACK (DEFAULT) ================= */
          <div className="reunion-main-grid">
            
            {/* Left Column: Handcrafted Analog Clock */}
            {config.showClock && (
              <div className="reunion-clock-column">
                <VintageAnalogClock 
                  targetOffset={config.clockTarget === 'user' ? userOffset : partnerOffset}
                  title={config.clockTarget === 'user' ? `${currentUser?.name || 'You'}` : `${partner?.name || 'Partner'}`}
                  city={config.clockTarget === 'user' ? currentUser?.city?.split(',')?.[0] : partner?.city?.split(',')?.[0]}
                  themeStyle={themeStyle}
                  size={96}
                  secondHandMode={config.secondHandMode}
                  enableTickSound={config.enableTickSound}
                />
              </div>
            )}

            {/* Right Column: Reunion Countdown Card */}
            {config.showCountdown && (
              <div className="reunion-countdown-column">
                <div className="reunion-heading-row">
                  <div className="reunion-heading-lockup">
                    <Compass size={16} className="reunion-heading-icon" />
                    <h3 className="reunion-heading">{config.reunionTitle}</h3>
                  </div>
                  <div className="reunion-destination-badge">
                    <Calendar size={12} />
                    <span>{reunionDateDisplay}, {config.reunionCity}</span>
                  </div>
                </div>

                {/* Countdown Digit Boxes */}
                {isPast ? (
                  <div className="reunion-celebration-banner">
                    Reunion day is here! Cherish every single moment together.
                  </div>
                ) : (
                  <FlipCountdownDisplay
                    days={days}
                    hours={hours}
                    minutes={minutes}
                    seconds={seconds}
                    theme={config.theme}
                  />
                )}
              </div>
            )}
          </div>
        )}
        </div>
      </div>

      {/* ================= SMARTPHONE CUSTOMIZER MODAL (iOS / ANDROID STYLE) ================= */}
      {/* ================= HALLMARK ATELIER CUSTOMIZER MODAL ================= */}
      {showConfigModal && (
        <div
          className="reunion-modal-overlay"
          onClick={() => setShowConfigModal(false)}
        >
          <div
            className="reunion-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="reunion-modal-header">
              <div className="reunion-modal-title-group">
                <div className="reunion-modal-icon-badge">
                  <Settings2 size={16} />
                </div>
                <div>
                  <h3 className="reunion-modal-heading">Banner Settings</h3>
                  <p className="reunion-modal-subheading">Personalize your countdown and clock</p>
                </div>
              </div>
              <button
                type="button"
                className="reunion-modal-close-btn"
                onClick={() => setShowConfigModal(false)}
                title="Close"
              >
                <X size={15} />
              </button>
            </div>

            {/* Modal Form Scroll Area */}
            <div className="reunion-modal-body">
              
              {/* 1. Reunion Countdown & Location */}
              <div className="reunion-modal-section">
                <label className="reunion-modal-section-label">
                  <Calendar size={13} color="#C85A48" />
                  When & Where We Meet
                </label>

                {/* Event Title & City */}
                <div className="reunion-form-row">
                  <div className="reunion-form-field">
                    <label className="reunion-field-label">Title</label>
                    <input 
                      type="text"
                      className="reunion-input-text"
                      value={tempConfig.reunionTitle}
                      onChange={(e) => setTempConfig(prev => ({ ...prev, reunionTitle: e.target.value }))}
                      placeholder="Next Time We Meet"
                    />
                  </div>
                  <div className="reunion-form-field">
                    <label className="reunion-field-label">Destination (Place We Meet)</label>
                    <input 
                      type="text"
                      className="reunion-input-text"
                      value={tempConfig.reunionCity}
                      onChange={(e) => setTempConfig(prev => ({ ...prev, reunionCity: e.target.value }))}
                      placeholder="Tokyo, Japan"
                    />
                  </div>
                </div>

                {/* Quick destination suggestion chips */}
                {(partner?.city || currentUser?.city) && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap', marginBottom: '0.65rem' }}>
                    <span style={{ fontSize: '0.75rem', color: 'var(--color-ink-2)' }}>Quick pick:</span>
                    {partner?.city && (
                      <button
                        type="button"
                        className="reunion-preset-chip"
                        onClick={() => { playPopSound(); setTempConfig(prev => ({ ...prev, reunionCity: partner.city })); }}
                      >
                        {partner.name || 'Partner'}'s city ({partner.city.split(',')[0]})
                      </button>
                    )}
                    {currentUser?.city && currentUser.city !== partner?.city && (
                      <button
                        type="button"
                        className="reunion-preset-chip"
                        onClick={() => { playPopSound(); setTempConfig(prev => ({ ...prev, reunionCity: currentUser.city })); }}
                      >
                        My city ({currentUser.city.split(',')[0]})
                      </button>
                    )}
                  </div>
                )}

                {/* Date & Time */}
                <div className="reunion-form-row">
                  <div className="reunion-form-field">
                    <label className="reunion-field-label">Date</label>
                    <input 
                      type="date"
                      className="reunion-input-date"
                      value={tempConfig.reunionDate}
                      onChange={(e) => setTempConfig(prev => ({ ...prev, reunionDate: e.target.value }))}
                    />
                  </div>
                  <div className="reunion-form-field">
                    <label className="reunion-field-label">Time</label>
                    <input 
                      type="time"
                      className="reunion-input-time"
                      value={tempConfig.reunionTime}
                      onChange={(e) => setTempConfig(prev => ({ ...prev, reunionTime: e.target.value }))}
                    />
                  </div>
                </div>

                {/* Quick Presets */}
                <div className="reunion-preset-strip">
                  <span style={{ fontSize: '0.75rem', color: 'var(--color-ink-2)', marginRight: '0.2rem' }}>Quick set:</span>
                  {[
                    { label: '+1 Week', days: 7 },
                    { label: '+2 Weeks', days: 14 },
                    { label: '+1 Month', days: 30 },
                    { label: '+3 Months', days: 90 }
                  ].map(p => (
                    <button
                      key={p.days}
                      type="button"
                      className="reunion-preset-chip"
                      onClick={() => handleSetQuickDays(p.days)}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 2. Banner Layout */}
              <div className="reunion-modal-section">
                <label className="reunion-modal-section-label">
                  <Layers size={13} color="#C85A48" />
                  Layout Style
                </label>
                <div className="reunion-layout-grid">
                  {[
                    { id: 'globe', label: '3D Wireframe Globe', desc: 'Dotted Earth Countdown', icon: <Globe size={18} /> },
                    { id: 'medium', label: 'Smart Stack', desc: 'Clock + Countdown', icon: <Layers size={18} /> },
                    { id: 'compact', label: 'Compact Pill', desc: 'Minimal Single Row', icon: <Clock size={18} /> },
                    { id: 'dual_dial', label: 'Dual Clocks', desc: 'You & Partner Dials', icon: <ArrowRightLeft size={18} /> }
                  ].map(l => {
                    const isSelected = tempConfig.layout === l.id;
                    return (
                      <button
                        key={l.id}
                        type="button"
                        className={`reunion-layout-option ${isSelected ? 'selected' : ''}`}
                        aria-pressed={isSelected}
                        onClick={() => { playPopSound(); setTempConfig(prev => ({ ...prev, layout: l.id })); }}
                      >
                        <div className="reunion-layout-icon">{l.icon}</div>
                        <span className="reunion-layout-name">{l.label}</span>
                        <span className="reunion-layout-desc">{l.desc}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3. Color Aesthetic */}
              <div className="reunion-modal-section">
                <label className="reunion-modal-section-label">
                  <Sparkles size={13} color="#C85A48" />
                  Color Palette
                </label>
                <div className="reunion-themes-row">
                  {Object.values(THEMES).map(t => {
                    const isSelected = tempConfig.theme === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        className={`reunion-theme-swatch ${isSelected ? 'selected' : ''}`}
                        style={{ backgroundColor: t.cardBg, color: t.textColor }}
                        onClick={() => { playPopSound(); setTempConfig(prev => ({ ...prev, theme: t.id })); }}
                        title={t.name}
                      >
                        <div 
                          className="reunion-theme-color-disc" 
                          style={{ backgroundColor: t.accentColor }}
                        >
                          {isSelected && <Check size={12} color="#FFFFFF" strokeWidth={3} />}
                        </div>
                        <span className="reunion-theme-name">{t.name.split(' ')[0]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 4. Clock & Audio Preferences */}
              <div className="reunion-modal-section">
                <label className="reunion-modal-section-label">
                  <Clock size={13} color="#C85A48" />
                  Clock Preferences
                </label>
                <div className="reunion-pref-box">
                  {/* Target Clock */}
                  <div className="reunion-pref-row">
                    <div className="reunion-pref-label-lockup">
                      <span className="reunion-pref-title">Clock Time</span>
                      <span className="reunion-pref-desc">Choose whose timezone dial to display</span>
                    </div>
                    <select
                      className="reunion-input-select"
                      style={{ width: 'auto', padding: '0.35rem 0.65rem' }}
                      value={tempConfig.clockTarget}
                      onChange={(e) => setTempConfig(prev => ({ ...prev, clockTarget: e.target.value }))}
                    >
                      <option value="partner">{partner?.name || 'Partner'}'s Time</option>
                      <option value="user">{currentUser?.name || 'You'}'s Time</option>
                    </select>
                  </div>

                  {/* Second Hand Motion */}
                  <div className="reunion-pref-row">
                    <div className="reunion-pref-label-lockup">
                      <span className="reunion-pref-title">Second Hand</span>
                      <span className="reunion-pref-desc">Movement style of the hand</span>
                    </div>
                    <div className="reunion-segmented-toggle">
                      <button
                        type="button"
                        className={`reunion-segment-btn ${tempConfig.secondHandMode === 'smooth' ? 'active' : ''}`}
                        onClick={() => setTempConfig(prev => ({ ...prev, secondHandMode: 'smooth' }))}
                      >
                        Smooth
                      </button>
                      <button
                        type="button"
                        className={`reunion-segment-btn ${tempConfig.secondHandMode === 'tick' ? 'active' : ''}`}
                        onClick={() => setTempConfig(prev => ({ ...prev, secondHandMode: 'tick' }))}
                      >
                        Tick
                      </button>
                    </div>
                  </div>

                  {/* Mechanical Tick Sound */}
                  <div className="reunion-pref-row">
                    <div className="reunion-pref-label-lockup">
                      <span className="reunion-pref-title">Ticking Audio</span>
                      <span className="reunion-pref-desc">Soft vintage mechanical sound</span>
                    </div>
                    <button
                      type="button"
                      className={`reunion-sound-toggle-btn ${tempConfig.enableTickSound ? 'active' : ''}`}
                      onClick={() => setTempConfig(prev => ({ ...prev, enableTickSound: !prev.enableTickSound }))}
                    >
                      {tempConfig.enableTickSound ? <Volume2 size={13} /> : <VolumeX size={13} />}
                      <span>{tempConfig.enableTickSound ? 'Enabled' : 'Muted'}</span>
                    </button>
                  </div>
                </div>
              </div>

            </div>

            {/* Modal Actions */}
            <div className="reunion-modal-footer">
              <button
                type="button"
                className="reunion-btn-secondary"
                onClick={() => setShowConfigModal(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="reunion-btn-primary"
                onClick={() => {
                  playPopSound();
                  saveConfig(tempConfig);
                  setShowConfigModal(false);
                }}
              >
                Save Settings
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
