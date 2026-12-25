import React, { useState, lazy, Suspense } from 'react';
import ErrorBoundary from '../components/ErrorBoundary';
import { useApp, ROOM_ACTIVITIES } from '../context/AppContext';
import AvatarRenderer from '../components/AvatarRenderer';
import ReunionTimeWidget from '../components/ReunionTimeWidget';
import SplitFlapGreeting from '../components/SplitFlapGreeting';
import SongPlayer from '../components/SongPlayer';
import PlaceCards from '../components/PlaceCards';
import { isRecapSeason, recapYear } from '../utils/yearRecap';
import { getEffectiveActivity } from '../utils/activityHelper';
import { getDSTAwareOffset, resolvePersonTimezone, formatPersonTime, getPersonLocalHour } from '../utils/worldCities';
import { 
  Heart, 
  Video, 
  Globe, 
  Gamepad2, 
  Camera, 
  Mail, 
  Calendar, 
  MoreHorizontal, 
  Bell, 
  Volume2, 
  VolumeX, 
  ArrowRight, 
  Sparkles,
  Check,
  Plus,
  Trash2,
  Clock,
  X,
  ChevronLeft,
  ChevronRight,
  GripVertical,
  ChevronUp,
  ChevronDown,
  RotateCcw,
  Eye,
  EyeOff,
  LayoutGrid,
  CalendarHeart,
  Cake,
  Film,
  Coffee,
  Phone,
  Utensils,
  Plane
} from 'lucide-react';
import { playPopSound, playPokeSound, playCelebrateSound } from '../utils/soundEffects';
import { openGoogleCalendar, downloadAppleCalendarIcs } from '../utils/calendarHelper';
import { 
  getNextOccurrenceDate, 
  getMilestoneCountdown, 
  formatMilestoneMonthDay, 
  getDaysTogether, 
  getNextAnniversaryOrdinal 
} from '../utils/milestoneHelper';

// One or two words are enough next to the picture
const PARTNER_DOING = { sleep: 'Sleeping', coffee: 'Having coffee', class: 'In class', chill: 'Listening to music', laptop: 'On the laptop', gym: 'Working out', movie: 'Watching a video', roam: 'Walking around' };

const YearRecap = lazy(() => import('../components/YearRecap'));
const PartnerPreview3D = lazy(() => import('../components/PartnerPreview3D'));
const PartnerWorldGlobe = lazy(() => import('../components/PartnerWorldGlobe'));

// Default home order: your partner first, then places to go, your songs, then dates. The globe is opt-in under Edit home.
// Saved layouts (lovi_home_widgets_v7) are left alone, so anyone who already customised keeps their order.
const DEFAULT_HOME_WIDGETS = [
  { id: 'hero', name: 'Your partner right now', icon: '', visible: true },
  { id: 'moments', name: 'Do something together', icon: '', visible: true },
  { id: 'music', name: 'Our songs', icon: '', visible: true },
  { id: 'feelings_events', name: 'Mood and next date', icon: '', visible: true },
  { id: 'reunion', name: 'Countdown to your reunion', icon: '', visible: true },
  { id: 'memory_banner', name: 'A memory', icon: '', visible: true },
  { id: 'album_globe', name: 'Globe', icon: '', visible: false },
];

const HOME_WIDGETS_STORAGE_KEY = 'lovi_home_widgets_v7';

export const MOOD_DEFINITIONS = {
  peaceful: { id: 'peaceful', label: 'Peaceful', face: '⌣', color: '#D4DFCE', emotion: 'smile' },
  calm: { id: 'peaceful', label: 'Peaceful', face: '⌣', color: '#D4DFCE', emotion: 'smile' },
  happy: { id: 'happy', label: 'Happy', face: '◡', color: '#FDE2CE', emotion: 'happy' },
  tired: { id: 'tired', label: 'Tired', face: '—', color: '#E5E1DA', emotion: 'sleep' },
  low: { id: 'low', label: 'Low', face: '⌢', color: '#D6E4EE', emotion: 'sad' },
  loving: { id: 'loving', label: 'Loving', face: '♡', color: '#FCD5CE', emotion: 'love' },
  cozy: { id: 'cozy', label: 'Peaceful', face: '⌣', color: '#D4DFCE', emotion: 'smile' },
  missing_you: { id: 'missing_you', label: 'Loving', face: '♡', color: '#FCD5CE', emotion: 'love' },
};

export function getMoodInfo(moodId) {
  if (!moodId) return MOOD_DEFINITIONS.peaceful;
  const key = String(moodId).toLowerCase().trim();
  return MOOD_DEFINITIONS[key] || {
    id: key,
    label: key.charAt(0).toUpperCase() + key.slice(1).replace(/_/g, ' '),
    face: '⌣',
    color: '#D4DFCE',
    emotion: 'smile'
  };
}

export function formatCheckInTime(timestamp) {
  if (!timestamp) return 'Checked in recently';
  const num = typeof timestamp === 'number' ? timestamp : new Date(timestamp).getTime();
  if (isNaN(num)) return 'Checked in recently';
  const diffMs = Date.now() - num;
  if (diffMs < 0 || diffMs < 45000) return 'Checked in just now';
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `Checked in ${diffMin} min ago`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `Checked in ${diffHour}h ago`;
  const diffDays = Math.floor(diffHour / 24);
  if (diffDays === 1) return 'Checked in yesterday';
  if (diffDays < 7) return `Checked in ${diffDays}d ago`;
  return `Checked in on ${new Date(num).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
}

export default function Dashboard() {
  const { 
    currentTime,
    currentUser, 
    partner, 
    updateUserActivity,
    updatePartnerActivity,
    sendPoke, 
    pokeNotification, 
    setActiveTab, 
    isLoFiPlaying, 
    handleToggleLoFi,
    events,
    addEvent,
    deleteEvent,
    memories,
    letters,
    stickyNotes,
    milestones,
    updateMilestones,
    daysTogether,
    nextMeetupDays,
    reunionConfig,
    updateReunionConfig,
    updateUserMood,
    isPartnerOnline
  } = useApp();

  const selectedMood = currentUser?.currentMood || 'peaceful';
  const handleSelectMood = (moodId) => {
    if (updateUserMood) {
      updateUserMood(moodId);
    }
  };
  const [showRecap, setShowRecap] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [showAddEventModal, setShowAddEventModal] = useState(false);
  const [showAllEventsModal, setShowAllEventsModal] = useState(false);
  const [showMilestonesModal, setShowMilestonesModal] = useState(false);
  const [activeEventIndex, setActiveEventIndex] = useState(0);
  const [calendarMenuOpen, setCalendarMenuOpen] = useState(false);
  const [calendarToast, setCalendarToast] = useState(null);
  const touchStartXRef = React.useRef(null);


  // Home Page Customizable Widgets State (iOS / Android Style)
  const [widgets, setWidgets] = useState(() => {
    try {
      const saved = localStorage.getItem(HOME_WIDGETS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const ids = new Set(parsed.map(w => w.id));
          const merged = [...parsed];
          // A card added in a newer version goes to its default place, not the bottom
          DEFAULT_HOME_WIDGETS.forEach((dw, i) => {
            if (!ids.has(dw.id)) merged.splice(i, 0, dw);
          });
          return merged;
        }
      }
    } catch (e) {}
    return DEFAULT_HOME_WIDGETS;
  });

  const [isCustomizing, setIsCustomizing] = useState(false);
  const [draggedWidgetIdx, setDraggedWidgetIdx] = useState(null);
  const [dragOverIdx, setDragOverIdx] = useState(null);
  const [customizingToast, setCustomizingToast] = useState(null);

  const holdTimerRef = React.useRef(null);
  const holdStartPosRef = React.useRef({ x: 0, y: 0 });

  const showCustomToast = (msg) => {
    setCustomizingToast(msg);
    setTimeout(() => {
      setCustomizingToast(prev => prev === msg ? null : prev);
    }, 3500);
  };

  const saveWidgets = (newWidgets) => {
    setWidgets(newWidgets);
    try {
      localStorage.setItem(HOME_WIDGETS_STORAGE_KEY, JSON.stringify(newWidgets));
    } catch (e) {}
  };

  const handleResetWidgets = () => {
    saveWidgets(DEFAULT_HOME_WIDGETS);
    showCustomToast('Home reset to the default layout.');
  };

  const handleMoveWidget = (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= widgets.length) return;
    const newWidgets = [...widgets];
    const [moved] = newWidgets.splice(index, 1);
    newWidgets.splice(targetIndex, 0, moved);
    saveWidgets(newWidgets);
  };

  const handleToggleWidgetVisibility = (id) => {
    const newWidgets = widgets.map(w => w.id === id ? { ...w, visible: !w.visible } : w);
    saveWidgets(newWidgets);
  };

  // Drag & drop handlers
  const handleDragStart = (idx) => {
    setDraggedWidgetIdx(idx);
  };

  const handleDragOver = (e, idx) => {
    e.preventDefault();
    if (dragOverIdx !== idx) {
      setDragOverIdx(idx);
    }
  };

  const handleDrop = (idx) => {
    if (draggedWidgetIdx === null || draggedWidgetIdx === idx) {
      setDraggedWidgetIdx(null);
      setDragOverIdx(null);
      return;
    }
    const newWidgets = [...widgets];
    const [moved] = newWidgets.splice(draggedWidgetIdx, 1);
    newWidgets.splice(idx, 0, moved);
    saveWidgets(newWidgets);
    setDraggedWidgetIdx(null);
    setDragOverIdx(null);
  };

  const handleDragEnd = () => {
    setDraggedWidgetIdx(null);
    setDragOverIdx(null);
  };

  // Hold to customize handlers (long press for 450ms)
  const handleWidgetPointerDown = (e) => {
    if (isCustomizing) return;
    if (e.target.closest('button, input, textarea, select, a, [role="button"]')) {
      return;
    }
    holdStartPosRef.current = { x: e.clientX, y: e.clientY };
    if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
    holdTimerRef.current = setTimeout(() => {
      setIsCustomizing(true);
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        try { navigator.vibrate(60); } catch(err) {}
      }
      showCustomToast('Customize mode active! Drag or use arrows to change position.');
    }, 450);
  };

  const handleWidgetPointerMove = (e) => {
    if (!holdTimerRef.current) return;
    const dx = Math.abs(e.clientX - holdStartPosRef.current.x);
    const dy = Math.abs(e.clientY - holdStartPosRef.current.y);
    if (dx > 8 || dy > 8) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  const handleWidgetPointerUpOrCancel = () => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  // Form fields for new event
  const [newEventTitle, setNewEventTitle] = useState('Sunday Movie Night');
  const [newEventDate, setNewEventDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 3);
    return d.toISOString().split('T')[0];
  });
  const [newEventTime, setNewEventTime] = useState('20:00');
  const [newEventCategory, setNewEventCategory] = useState('movie');
  const [newEventNote, setNewEventNote] = useState('');

  const EVENT_PRESETS = [
    { title: `${partner.name}'s Birthday Party`, category: 'birthday' },
    { title: 'Our Special Anniversary', category: 'anniversary' },
    { title: 'Sunday Movie Night', category: 'movie' },
    { title: 'Virtual Coffee Date', category: 'coffee' },
    { title: 'Late Night Call', category: 'call' },
    { title: 'Candlelight Dinner', category: 'dinner' },
    { title: 'Reunion Flight Countdown', category: 'flight' },
    { title: 'Co-op Gaming Session', category: 'game' },
  ];

  const handleApplyPreset = (preset) => {
    playPopSound();
    setNewEventTitle(preset.title);
    setNewEventCategory(preset.category);
  };

  const handleCreateEvent = (e) => {
    e.preventDefault();
    if (!newEventTitle.trim() || !newEventDate) return;
    addEvent({
      title: newEventTitle.trim(),
      date: newEventDate,
      time: newEventTime,
      category: newEventCategory,
      note: newEventNote.trim()
    });
    setShowAddEventModal(false);
    setNewEventNote('');
  };

  const [milestoneForm, setMilestoneForm] = useState({
    anniversaryDate: milestones?.anniversaryDate || '',
    userBirthday: milestones?.userBirthday || '',
    partnerBirthday: milestones?.partnerBirthday || partner?.birthday || '',
    autoAddToReminders: milestones?.autoAddToReminders !== false,
  });

  // Only auto-prompt if user's own birthday is missing and has not been prompted or saved
  const isMissingSpecialDates = !milestones?.userBirthday && !currentUser?.birthday;

  React.useEffect(() => {
    if (showMilestonesModal) {
      setMilestoneForm({
        anniversaryDate: milestones?.anniversaryDate || partner?.anniversaryDate || currentUser?.anniversaryDate || '',
        userBirthday: milestones?.userBirthday || currentUser?.birthday || '',
        partnerBirthday: milestones?.partnerBirthday || partner?.birthday || '',
        autoAddToReminders: milestones?.autoAddToReminders !== false,
      });
    }
  }, [showMilestonesModal, milestones, partner?.anniversaryDate, partner?.birthday, currentUser?.birthday, currentUser?.anniversaryDate]);

  const handleSaveMilestones = (e) => {
    e.preventDefault();
    updateMilestones(milestoneForm);
    sessionStorage.setItem('lovi_asked_special_dates', 'true');
    localStorage.setItem('lovi_dates_prompt_completed', 'true');
    playCelebrateSound();
    setShowMilestonesModal(false);
    showCalendarToast('Special dates saved & auto-added to reminders!');
  };

  // Sort upcoming events chronologically
  const sortedEvents = React.useMemo(() => {
    return [...(events || [])].sort((a, b) => {
      const dateA = new Date(`${a.date}T${a.time || '00:00'}`);
      const dateB = new Date(`${b.date}T${b.time || '00:00'}`);
      return dateA - dateB;
    });
  }, [events]);

  const safeActiveEventIndex = Math.min(activeEventIndex, Math.max(0, (sortedEvents?.length || 1) - 1));
  const currentDisplayedEvent = sortedEvents[safeActiveEventIndex] || sortedEvents[0];

  const handleNextEvent = (e) => {
    if (e) e.stopPropagation();
    playPopSound();
    setActiveEventIndex(prev => (prev + 1) % (sortedEvents.length || 1));
  };

  const handlePrevEvent = (e) => {
    if (e) e.stopPropagation();
    playPopSound();
    setActiveEventIndex(prev => (prev - 1 + (sortedEvents.length || 1)) % (sortedEvents.length || 1));
  };

  const showCalendarToast = (msg) => {
    setCalendarToast(msg);
    setTimeout(() => {
      setCalendarToast(null);
    }, 3400);
  };

  const handleTouchStart = (e) => {
    touchStartXRef.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e) => {
    if (touchStartXRef.current === null) return;
    const diff = touchStartXRef.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 40 && sortedEvents.length > 1) {
      if (diff > 0) {
        handleNextEvent();
      } else {
        handlePrevEvent();
      }
    }
    touchStartXRef.current = null;
  };

  const nextEvent = currentDisplayedEvent;

  const getEventCountdown = (eventDateStr, eventTimeStr) => {
    if (!eventDateStr) return '';
    const today = currentTime ? new Date(currentTime) : new Date();
    today.setHours(0, 0, 0, 0);
    const [y, m, d] = eventDateStr.split('-').map(Number);
    const target = new Date(y, m - 1, d);
    target.setHours(0, 0, 0, 0);
    const diffTime = target.getTime() - today.getTime();
    const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));

    let timeFormatted = '';
    if (eventTimeStr && eventTimeStr !== '00:00') {
      const [h, min] = eventTimeStr.split(':').map(Number);
      const period = h >= 12 ? 'PM' : 'AM';
      const hour12 = h % 12 === 0 ? 12 : h % 12;
      timeFormatted = ` · ${hour12}:${min < 10 ? '0' + min : min} ${period}`;
    }

    if (diffDays === 0) return `Today${timeFormatted}`;
    if (diffDays === 1) return `Tomorrow${timeFormatted}`;
    if (diffDays > 1) return `In ${diffDays} days${timeFormatted}`;
    if (diffDays === -1) return `Yesterday${timeFormatted}`;
    return `${Math.abs(diffDays)} days ago${timeFormatted}`;
  };

  const CATEGORY_ICONS = { birthday: Cake, anniversary: Heart, movie: Film, coffee: Coffee, call: Phone, dinner: Utensils, flight: Plane, game: Gamepad2 };
  const getCategoryIcon = (category) => {
    const Icon = CATEGORY_ICONS[category] || Calendar;
    return <Icon size={18} aria-hidden="true" />;
  };


  // Time calculations - reactive to real-time server synchronized clock
  const now = currentTime || new Date();
  const browserOffset = -(now.getTimezoneOffset() / 60);

  const userTz = resolvePersonTimezone(currentUser);
  const userOffset = getDSTAwareOffset(
    typeof currentUser?.timezoneOffset === 'number' ? currentUser.timezoneOffset : browserOffset,
    currentUser?.city || '',
    now,
    userTz
  );

  const partnerTz = resolvePersonTimezone(partner);
  const partnerOffset = getDSTAwareOffset(
    typeof partner?.timezoneOffset === 'number' ? partner.timezoneOffset : 11,
    partner?.city || '',
    now,
    partnerTz
  );

  const partnerTime = formatPersonTime(partner, now);
  const partnerEffectiveActivity = getEffectiveActivity(partner);

  const userTime = formatPersonTime(currentUser, now);

  // User's actual local date, hour and dynamic greeting
  const userLocalHour = Math.floor(getPersonLocalHour(currentUser, now));

  // Dynamic greeting matching user's real local time of day
  const userGreeting = userLocalHour >= 5 && userLocalHour < 12 
    ? 'Good morning' 
    : userLocalHour >= 12 && userLocalHour < 17 
    ? 'Good afternoon' 
    : userLocalHour >= 17 && userLocalHour < 22 
    ? 'Good evening' 
    : 'Good night';

  const dateFormatted = userTz
    ? now.toLocaleDateString('en-US', { timeZone: userTz, weekday: 'long', month: 'long', day: 'numeric' })
    : now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

  const moods = [
    { id: 'happy', label: 'Happy', face: '◡' },
    { id: 'peaceful', label: 'Peaceful', face: '⌣' },
    { id: 'tired', label: 'Tired', face: '—' },
    { id: 'low', label: 'Low', face: '⌢' },
  ];

  const partnerMoodInfo = getMoodInfo(partner?.currentMood || 'peaceful');

  // Dynamic Memories Pool synchronized with real user data & scrapbook album
  const displayMemories = React.useMemo(() => {
    // 1. Real user scrapbook & photobooth memories (sorted newest first)
    const userMems = (memories || []).map(m => {
      let author = currentUser?.name || 'You';
      if (m.createdBy) {
        author = m.createdBy;
      } else if (m.sender) {
        author = m.sender;
      } else if (partner?.name) {
        author = partner.name;
      }

      return {
        id: m.id || `mem-${Math.random()}`,
        title: m.title || 'Saved Moment',
        quote: m.note || m.caption || m.title || 'A quiet, precious moment captured together.',
        savedBy: author,
        date: m.date || 'In Album',
        color: m.imageColor || (m.category === 'Milestone' ? '#97A890' : m.category === 'Photobooth' ? '#E07A5F' : '#576B7C'),
        imageUrl: m.imageUrl || m.photoUrl || null,
        isCustom: true
      };
    });

    // 2. Real love letters written by the couple (if any)
    const letterMems = (letters || []).slice(0, 2).map(l => ({
      id: `letter-${l.id}`,
      title: `Letter • ${l.title || 'A whisper across distance'}`,
      quote: l.content ? (l.content.length > 130 ? `${l.content.slice(0, 130).trim()}...` : l.content) : 'Thinking of you always.',
      savedBy: l.sender || partner?.name || currentUser?.name || 'Love',
      date: l.date || 'Recent letter',
      color: '#A89276',
      imageUrl: null,
      isCustom: true
    }));

    // 3. Real love sticky notes left for each other (if any)
    const noteMems = (stickyNotes || []).slice(0, 2).map(n => ({
      id: `note-${n.id}`,
      title: `Note from ${n.author || partner?.name || 'Your Partner'}`,
      quote: n.text || 'Sending you warm love today.',
      savedBy: n.author || partner?.name || currentUser?.name,
      date: 'On the board',
      color: n.color || '#E7ECE4',
      imageUrl: null,
      isCustom: true
    }));

    // Prioritize authentic couple memories, letters, and notes
    const realItems = [...userMems, ...letterMems, ...noteMems];

    if (realItems.length > 0) {
      return realItems;
    }

    // 4. Personalized starter moments dynamically synthesized from the couple's actual profile
    // (using real partner & user names, days together, and cities - never hardcoded fake airport stories)
    const pName = partner?.name || 'Your Partner';
    const uName = currentUser?.name || 'You';
    const days = daysTogether || 1;
    const pCity = partner?.city ? partner.city.split(',')[0].trim() : 'Distance';
    const uCity = currentUser?.city ? currentUser.city.split(',')[0].trim() : 'Home';

    return [
      {
        id: 'real-journey-1',
        title: 'Our Love Story',
        quote: `${days} days together and counting! Every single mile between ${uCity} and ${pCity} makes our love stronger.`,
        savedBy: `${uName} & ${pName}`,
        date: `Day ${days}`,
        color: 'var(--color-ink-2)',
        imageUrl: null
      },
      {
        id: 'real-photobooth-2',
        title: 'Photobooth Memories',
        quote: `Snap your first dual photobooth strip with ${pName} in the studio to see your moving poses featured here!`,
        savedBy: 'Lovi Studio',
        date: 'Today',
        color: 'var(--color-accent)',
        imageUrl: null
      },
      {
        id: 'real-reunion-3',
        title: 'Reunion Countdown',
        quote: nextMeetupDays 
          ? `Counting down every sunrise until our next hug — only ${nextMeetupDays} days to go!` 
          : `Holding each other close across time zones. Soon we will be together in real life.`,
        savedBy: pName,
        date: 'Countdown',
        color: '#34445C',
        imageUrl: null
      }
    ];
  }, [memories, letters, stickyNotes, currentUser?.name, currentUser?.city, partner?.name, partner?.city, daysTogether, nextMeetupDays]);

  const [activeMemoryIdx, setActiveMemoryIdx] = useState(0);
  const [fadeAnim, setFadeAnim] = useState(true);
  const [isMemoryHovered, setIsMemoryHovered] = useState(false);

  // Auto-advance memories banner every 5.5s (pauses on hover)
  React.useEffect(() => {
    if (!displayMemories.length || isMemoryHovered) return;
    const timer = setInterval(() => {
      setFadeAnim(false);
      setTimeout(() => {
        setActiveMemoryIdx(prev => (prev + 1) % displayMemories.length);
        setFadeAnim(true);
      }, 220);
    }, 5500);
    return () => clearInterval(timer);
  }, [displayMemories.length, isMemoryHovered]);

  const handleNextMemory = (e) => {
    e?.stopPropagation();
    playPopSound();
    setFadeAnim(false);
    setTimeout(() => {
      setActiveMemoryIdx(prev => (prev + 1) % displayMemories.length);
      setFadeAnim(true);
    }, 150);
  };

  const handlePrevMemory = (e) => {
    e?.stopPropagation();
    playPopSound();
    setFadeAnim(false);
    setTimeout(() => {
      setActiveMemoryIdx(prev => (prev - 1 + displayMemories.length) % displayMemories.length);
      setFadeAnim(true);
    }, 150);
  };

  const currentMemory = displayMemories[activeMemoryIdx] || displayMemories[0];

  const renderWidgetContent = (widgetId) => {
    switch (widgetId) {
      case 'hero': {
        return (
          <div className="hero-activity-combo-grid">
            {/* Your partner, right now: press to go to their room */}
            <button type="button" className="partner-now" onClick={() => { playPopSound(); setActiveTab('world'); }} title={`Visit ${partner.name}'s room`}>
              <ErrorBoundary fallback={null}>
                <Suspense fallback={null}>
                  <PartnerPreview3D avatar={partner.avatar || partner.avatar_data} activity={partnerEffectiveActivity} hour={getPersonLocalHour(partner, now)} />
                </Suspense>
              </ErrorBoundary>
              <span className="partner-now-words">
                <span className="partner-now-name">{partner.name}</span>
                <span className="partner-now-doing">{PARTNER_DOING[partnerEffectiveActivity] || PARTNER_DOING.roam}</span>
              </span>
              <span className="partner-now-time">{partnerTime}</span>
            </button>

            {/* Your partner at a glance, and your own activity */}
            <section className="user-presence-strip compact-side-strip home-panel" aria-label="Activity">
              <div className="retro-side-strip-content">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-xs)', marginTop: 'var(--space-2xs)' }}>
                  <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 'var(--space-xs)', flexWrap: 'wrap' }}>
                    <h3 className="home-panel-label">What are you doing?</h3>
                    <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-ink-2)' }}>
                      {partner.name} sees this
                    </span>
                  </div>

                  <div className="user-activity-chips-wrap">
                    {ROOM_ACTIVITIES.map((act) => {
                      const isSelected = (currentUser?.currentActivity || 'auto') === act.id;
                      return (
                        <button
                          key={act.id}
                          type="button"
                          onClick={() => {
                            playPopSound();
                            updateUserActivity(act.id);
                          }}
                          className={`user-activity-chip ${isSelected ? 'active' : ''}`}
                          aria-pressed={isSelected}
                        >
                          <span>{act.id === 'auto' ? 'Auto routine' : act.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>
          </div>
        );
      }
      case 'globe':
        return null;
      case 'reunion':
        return (
          <ReunionTimeWidget 
            currentUser={currentUser} 
            partner={partner} 
            reunionConfig={reunionConfig}
            onUpdateReunionConfig={updateReunionConfig}
          />
        );
      case 'routine':
        return null;
      case 'feelings_events':
        return (
        // 
      <div style={{ marginBottom: '1.5rem' }}>
        
        {/* Section Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '0.85rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div style={{ textAlign: 'left', minWidth: 0 }}>
            <h2 className="home-section-title"
            >
              How are you feeling?
            </h2>
          </div>
        </div>

        {/* Two Cards Layout */}
        <div className="compact-grid-2">
          
          {/* Card 1: Mood Selector & Partner Check-in (Retro Window) */}
          <div className="mood-card" style={{ width: '100%', minWidth: 0, padding: 0 }}>

            <div style={{ padding: '1.15rem 1.15rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '1rem', flex: 1 }}>
              {/* Segmented Cartoon Pill Bar matching user reference */}
              <div className="cartoon-pill-bar" style={{ width: '100%', minWidth: 0 }}>
              {moods.map((m) => {
                const isSelected = selectedMood === m.id || (m.id === 'peaceful' && selectedMood === 'calm');
                return (
                  <button
                    key={m.id}
                    onClick={() => { playPopSound(); handleSelectMood(m.id); }}
                    className={`cartoon-pill-segment ${isSelected ? 'active' : ''}`}
                    title={m.label}
                    style={{ minWidth: 0 }}
                  >
                    <span style={{ fontSize: '1.45rem', fontWeight: 600, lineHeight: 1, color: 'var(--color-ink)' }}>
                      {m.face}
                    </span>
                    <span style={{ fontSize: '0.75rem', fontWeight: isSelected ? 700 : 500, color: isSelected ? 'var(--color-ink)' : 'var(--color-ink-2)', marginTop: '0.25rem' }}>
                      {m.label}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Partner's Status Row */}
            <div 
              style={{ 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'space-between', 
                paddingTop: '0.75rem', 
                borderTop: '1.5px solid var(--border-subtle, var(--color-ink))' 
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                <div style={{ position: 'relative', borderRadius: '50%', border: '1.5px solid var(--color-ink)', overflow: 'hidden', display: 'flex' }}>
                  <AvatarRenderer avatar={partner.avatar} size={28} emotion={partnerMoodInfo.emotion || "smile"} />
                  {isPartnerOnline && (
                    <span
                      style={{
                        position: 'absolute',
                        bottom: '0px',
                        right: '0px',
                        width: '7px',
                        height: '7px',
                        borderRadius: '50%',
                        backgroundColor: 'var(--color-online)',
                        border: '1.5px solid var(--color-surface)'
                      }}
                      title="Online"
                    />
                  )}
                </div>
                <div>
                  <div style={{ fontSize: '0.825rem', fontWeight: 600, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    <span>{partner.name} is {partnerMoodInfo.label.toLowerCase()}</span>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: isPartnerOnline ? 'var(--color-online)' : 'var(--color-ink-2)', fontWeight: isPartnerOnline ? 600 : 400, display: 'flex', alignItems: 'center', gap: '4px' }}>
                    {isPartnerOnline ? (
                      <>
                        <span 
                          style={{ 
                            width: 6, 
                            height: 6, 
                            borderRadius: '50%', 
                            backgroundColor: 'var(--color-online)', 
                            display: 'inline-block', 
                            boxShadow: '0 0 0 2px rgba(34,197,94,0.25)' 
                          }} 
                        />
                        Active now
                      </>
                    ) : (
                      <>
                        <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: 'var(--color-muted)', display: 'inline-block' }} />
                        {formatCheckInTime(partner?.lastActive)}
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Gentle Mood Emoji / Smile Indicator */}
              <div 
                style={{ 
                  width: '28px', 
                  height: '28px', 
                  borderRadius: '50%', 
                  backgroundColor: partnerMoodInfo.color || 'var(--color-paper-3)', 
                  border: '1.5px solid var(--border-subtle, var(--color-ink))',
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center',
                  fontSize: '1rem',
                  color: 'var(--scene-ink)',
                  fontWeight: 600,
                  transition: 'background-color 0.25s ease, transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1)'
                }}
                title={`${partner.name} is feeling ${partnerMoodInfo.label}`}
              >
                {partnerMoodInfo.face}
              </div>
            </div>
          </div>
        </div>

          {/* Card 2: Next Date / Shared Reminders Card (Retro Window) */}
          <div className="next-date-card" style={{ padding: 0 }}>

            <div style={{ padding: '1.15rem 1.35rem' }}>
              {/* Header: Section Title + Pagination + Actions */}
              <div className="next-date-header">
                <div className="next-date-title-group">
                  <span className="next-date-tag">
                    Next Date
                  </span>

                  {/* Clean Minimal Carousel Controls */}
                  {sortedEvents.length > 1 && (
                    <div className="next-date-stepper">
                      <button
                        type="button"
                        onClick={handlePrevEvent}
                        className="next-date-stepper-btn"
                        title="Previous date"
                      >
                        <ChevronLeft size={13} />
                      </button>

                      <span className="next-date-stepper-count">
                        {safeActiveEventIndex + 1} of {sortedEvents.length}
                      </span>

                      <button
                        type="button"
                        onClick={handleNextEvent}
                        className="next-date-stepper-btn"
                        title="Next date"
                      >
                        <ChevronRight size={13} />
                      </button>
                    </div>
                  )}
                </div>

                {/* Header Actions */}
                <div className="next-date-top-actions">
                  <button 
                    type="button"
                    onClick={() => { playPopSound(); setShowMilestonesModal(true); }}
                    className="next-date-btn-dates"
                    title="View and edit couple birthdays & anniversary"
                  >
                    <Sparkles size={12} color="var(--color-accent)" />
                    <span>Special dates</span>
                  </button>

                  <button 
                    type="button"
                    onClick={() => { playPopSound(); setShowAddEventModal(true); }}
                    className="next-date-btn-add"
                    title="Add a date for both of you"
                  >
                    <Plus size={13} />
                    <span>Add date</span>
                  </button>
                </div>
              </div>

              {/* Event Body with Fixed Slide Translation */}
              {sortedEvents.length > 0 ? (
                <div 
                  style={{ position: 'relative', overflow: 'hidden', width: '100%', minWidth: 0, marginTop: '0.85rem' }}
                  onTouchStart={handleTouchStart}
                  onTouchEnd={handleTouchEnd}
                >
                  <div
                    style={{
                      display: 'flex',
                      transform: `translateX(-${(safeActiveEventIndex * 100) / (sortedEvents.length || 1)}%)`,
                      transition: 'transform 0.35s cubic-bezier(0.16, 1, 0.3, 1)',
                      width: `${(sortedEvents.length || 1) * 100}%`,
                      willChange: 'transform'
                    }}
                  >
                    {sortedEvents.map((evt, idx) => {
                      const countdownText = getEventCountdown(evt.date, evt.time);
                      const cleanTitle = (evt.title || '').replace(/[💖✨💕🎉🎂🎁]/gu, '').trim();
                      const dateObj = new Date(evt.date + 'T00:00:00');
                      const formattedDate = !isNaN(dateObj) 
                        ? dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                        : evt.date;

                      const isAnniversary = evt.category === 'anniversary';
                      const isBirthday = evt.category === 'birthday';

                      return (
                        <div 
                          key={evt.id || idx}
                          style={{
                            width: `${100 / (sortedEvents.length || 1)}%`,
                            flexShrink: 0,
                            boxSizing: 'border-box'
                          }}
                        >
                          <div className="next-date-item">
                            {/* Category Emblem */}
                            <div 
                              className="next-date-emblem"
                              style={{ 
                                backgroundColor: isAnniversary || isBirthday ? 'var(--color-accent-soft)' : 'var(--color-paper-2)',
                                borderColor: isAnniversary ? 'rgba(225, 29, 72, 0.15)' : isBirthday ? 'rgba(217, 119, 6, 0.15)' : 'rgba(44, 38, 34, 0.08)'
                              }}
                            >
                              {getCategoryIcon(evt.category)}
                            </div>

                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div className="next-date-title-lockup">
                                <h3 className="next-date-title" title={evt.title}>
                                  {cleanTitle || evt.title}
                                </h3>

                                {/* Countdown Capsule */}
                                <span
                                  className="next-date-countdown-capsule"
                                  style={{
                                    backgroundColor: isAnniversary || isBirthday ? 'var(--color-accent-soft)' : 'var(--color-paper-2)',
                                    color: 'var(--color-accent)',
                                    border: `1px solid ${isAnniversary ? 'rgba(225, 29, 72, 0.12)' : isBirthday ? 'rgba(217, 119, 6, 0.12)' : 'rgba(44, 38, 34, 0.08)'}`
                                  }}
                                >
                                  {countdownText.split('·')[0].trim()}
                                </span>
                              </div>

                              {/* Date and Context Info */}
                              <div className="next-date-meta-row">
                                <span>{formattedDate}</span>
                                {evt.time && evt.time !== '00:00' && (
                                  <>
                                    <span>{evt.time}</span>
                                  </>
                                )}
                                {evt.createdBy && evt.createdBy !== 'System (Auto)' && (
                                  <>
                                    <span>By {evt.createdBy}</span>
                                  </>
                                )}
                                {evt.isMilestone && daysTogether && (
                                  <>
                                    <span style={{ color: 'var(--color-accent)', fontWeight: 600 }}>{daysTogether} days together</span>
                                  </>
                                )}
                              </div>

                              {/* Personal Note */}
                              {evt.note && !evt.isMilestone && (
                                <div className="next-date-note-box">
                                  "{evt.note}"
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div style={{ padding: '1.25rem 0', textAlign: 'center', color: 'var(--color-ink-2)', fontSize: '0.825rem' }}>
                  No upcoming dates yet. Tap Add date to plan a moment together.
                </div>
              )}
            </div>

            {/* Bottom Actions */}
            <div className="next-date-footer">
              <button
                type="button"
                onClick={() => { playPokeSound(); sendPoke(); }}
                className="next-date-btn-action"
              >
                <Bell size={14} aria-hidden="true" /><span>Remind {partner.name}</span>
              </button>

              {/* Set in Calendar Dropdown */}
              {currentDisplayedEvent && (
                <div style={{ position: 'relative', flex: '1 1 auto', minWidth: 0 }}>
                  <button
                    type="button"
                    onClick={() => {
                      playPopSound();
                      setCalendarMenuOpen(prev => !prev);
                    }}
                    className="next-date-btn-action"
                    style={{ width: '100%' }}
                  >
                    <Calendar size={13} color="var(--color-accent)" />
                    <span>Calendar ▾</span>
                  </button>

                  {/* Calendar Choice Dropdown Menu */}
                  {calendarMenuOpen && (
                    <div 
                      style={{
                        position: 'absolute',
                        bottom: 'calc(100% + 8px)',
                        right: 0,
                        backgroundColor: 'var(--color-surface)',
                        borderRadius: '14px',
                        border: '1px solid rgba(44, 38, 34, 0.1)',
                        boxShadow: '0 12px 32px -4px rgba(35, 28, 24, 0.15)',
                        padding: '0.45rem',
                        minWidth: '200px',
                        maxWidth: 'calc(100vw - 2.5rem)',
                        zIndex: 30,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.2rem',
                        animation: 'reunionFadeIn 0.15s ease'
                      }}
                    >
                      <div style={{ fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-ink-2)', padding: '0.25rem 0.5rem' }}>
                        Add to calendar
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          playPopSound();
                          openGoogleCalendar(currentDisplayedEvent);
                          setCalendarMenuOpen(false);
                          showCalendarToast(`Opening Google Calendar for "${currentDisplayedEvent.title}"...`);
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.6rem',
                          padding: '0.45rem 0.6rem',
                          borderRadius: '8px',
                          border: 'none',
                          background: 'transparent',
                          cursor: 'pointer',
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          color: 'var(--color-ink)',
                          textAlign: 'left',
                          transition: 'background 0.15s ease'
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#FAF8F5'}
                        onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                      >
                        <Calendar size={17} aria-hidden="true" />
                        <div>
                          <div>Google Calendar</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--color-ink-2)', fontWeight: 400 }}>Open web / calendar app</div>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          playPopSound();
                          downloadAppleCalendarIcs(currentDisplayedEvent);
                          setCalendarMenuOpen(false);
                          showCalendarToast(`Apple Calendar (.ics) ready for "${currentDisplayedEvent.title}"!`);
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.6rem',
                          padding: '0.45rem 0.6rem',
                          borderRadius: '8px',
                          border: 'none',
                          background: 'transparent',
                          cursor: 'pointer',
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          color: 'var(--color-ink)',
                          textAlign: 'left',
                          transition: 'background 0.15s ease'
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#FAF8F5'}
                        onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                      >
                        <Calendar size={17} aria-hidden="true" />
                        <div>
                          <div>Apple Calendar</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--color-ink-2)', fontWeight: 400 }}>Import .ics to iPhone / Mac</div>
                        </div>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {sortedEvents.length > 0 && (
                <button
                  type="button"
                  onClick={() => { playPopSound(); setShowAllEventsModal(true); }}
                  className="next-date-btn-action"
                  style={{ color: 'var(--color-ink-2)', backgroundColor: 'var(--color-surface)' }}
                >
                  <span>All Events ({sortedEvents.length})</span>
                </button>
              )}
            </div>
          </div>

        </div>
      </div>

        );
      case 'moments': {
        const count = (list, one, many) => (list?.length ? `${list.length} ${list.length === 1 ? one : many}` : '');
        const places = [
          { tab: 'world', title: 'Our room', sub: 'Walk around and hang out' },
          { tab: 'games', title: 'Games', sub: 'Six games for two' },
          { tab: 'photobooth', title: 'Photobooth', sub: 'Take a strip together' },
          { tab: 'memories', title: 'Memories', sub: count(memories, 'photo saved', 'photos saved') || 'Save your first photo' },
          { tab: 'letters', title: 'Letters', sub: count(letters, 'letter', 'letters') || 'Write the first one' },
        ];
        return (
          <section className="home-section" aria-labelledby="home-together-title">
            <div className="home-section-head">
              <h2 id="home-together-title" className="home-section-title">Do something together</h2>
            </div>
            <PlaceCards places={places} onOpen={(tab) => { playPopSound(); setActiveTab(tab); }} />
          </section>
        );
      }
      case 'memory_banner': {
        const { title, quote, imageUrl, savedBy, date } = currentMemory;
        const open = () => { playPopSound(); setActiveTab('memories'); };
        return (
          <section
            className="home-section"
            aria-labelledby="home-memory-title"
            onMouseEnter={() => setIsMemoryHovered(true)}
            onMouseLeave={() => setIsMemoryHovered(false)}
            onFocus={() => setIsMemoryHovered(true)}
            onBlur={() => setIsMemoryHovered(false)}
          >
            <div className="home-section-head">
              <h2 id="home-memory-title" className="home-section-title">From your memories</h2>
            </div>
            <div className="memory-card">
              <button type="button" className={`memory-view${fadeAnim ? '' : ' is-changing'}`} onClick={open} aria-label={`Open memories: ${title}`}>
                {imageUrl
                  ? <img key={imageUrl} className="memory-print" src={imageUrl} alt="" />
                  : <span className="memory-note">{quote}</span>}
              </button>
              <div className="memory-side">
                <div className={`memory-words${fadeAnim ? '' : ' is-changing'}`}>
                  <h3 className="memory-title">{title}</h3>
                  {imageUrl && quote.trim() !== title.trim() && <p className="memory-quote">{quote}</p>}
                  <p className="memory-meta">{date}<br />Saved by {savedBy}</p>
                </div>
                {displayMemories.length > 1 && (
                  <div className="memory-steps">
                    <button type="button" className="memory-step" onClick={handlePrevMemory} aria-label="Previous memory"><ChevronLeft size={20} /></button>
                    <span>{displayMemories.indexOf(currentMemory) + 1} of {displayMemories.length}</span>
                    <button type="button" className="memory-step" onClick={handleNextMemory} aria-label="Next memory"><ChevronRight size={20} /></button>
                  </div>
                )}
              </div>
            </div>
          </section>
        );
      }
      case 'music':
        return <SongPlayer />;
      case 'album_globe':
      case 'vinyl_rail':
        return (
          <Suspense fallback={<div style={{ height: 420 }} />}>
            <PartnerWorldGlobe 
              currentUser={currentUser}
              partner={partner}
              height={420}
            />
          </Suspense>
        );
      default:
        return null;
    }
  };

  return (
    <div className="page-container animate-fade-in" style={{ paddingBottom: '3rem', maxWidth: '1120px' }}>
      
      {/* Toast Notification when poked */}
      {pokeNotification && (
        <div
          style={{
            position: 'fixed',
            top: '2rem',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 1000,
            background: 'var(--color-surface)',
            color: 'var(--text-main)',
            border: '1px solid var(--border-subtle)',
            padding: '0.75rem 1.5rem',
            borderRadius: '999px',
            boxShadow: 'var(--shadow-lg)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.65rem',
            fontWeight: 500,
            fontSize: '0.925rem',
            animation: 'fadeIn 0.25s ease'
          }}
        >
          <Heart size={18} color="var(--color-accent)" fill="var(--color-accent)" aria-hidden="true" />
          {pokeNotification.message}
        </div>
      )}

      {/* Toast Notification for Customize Mode */}
      {customizingToast && (
        <div
          style={{
            position: 'fixed',
            top: '2rem',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 1000,
            background: 'var(--color-ink)',
            color: 'var(--color-paper)',
            border: '1px solid var(--color-ink)',
            padding: '0.65rem 1.35rem',
            borderRadius: '999px',
            boxShadow: 'var(--shadow-lg)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.65rem',
            fontWeight: 600,
            fontSize: '0.85rem',
            animation: 'fadeIn 0.25s ease'
          }}
        >
          <Sparkles size={16} color="var(--color-ink-2)" aria-hidden="true" />
          <span>{customizingToast}</span>
        </div>
      )}

      {/* Greeting: today's date, the split-flap hello, and the one page-level control */}
      <header className="home-head">
        <div className="home-greeting">
          <p className="home-date">{dateFormatted}</p>
          <SplitFlapGreeting
            userGreeting={userGreeting}
            userName={currentUser?.name || 'Sweetheart'}
            icon="♡"
            userLocalHour={userLocalHour}
          />
        </div>

        <button
          type="button"
          className="home-btn"
          aria-pressed={isCustomizing}
          onClick={() => {
            setIsCustomizing(prev => !prev);
            if (!isCustomizing) {
              showCustomToast('Edit mode on. Drag cards or use the arrows to reorder.');
            }
          }}
          title="Reorder, hide or show the cards on your home"
        >
          <LayoutGrid size={15} aria-hidden="true" />
          <span>{isCustomizing ? 'Done' : 'Edit home'}</span>
        </button>
      </header>

      {/* Missing birthday or anniversary: one calm prompt */}
      {isMissingSpecialDates && (
        <section className="home-notice" aria-labelledby="home-dates-notice">
          <CalendarHeart size={22} className="home-notice-icon" aria-hidden="true" />
          <div className="home-notice-body">
            <h2 id="home-dates-notice" className="home-notice-title">
              {!milestones?.userBirthday && !milestones?.anniversaryDate
                ? 'Add your birthday and anniversary'
                : !milestones?.userBirthday
                ? 'Add your birthday'
                : 'Add your anniversary'}
            </h2>
            <p className="home-notice-text">
              {!milestones?.userBirthday && !milestones?.anniversaryDate
                ? 'Lovi uses them to count your days together and remind you both before each one.'
                : !milestones?.userBirthday
                ? 'So your partner never misses your special day.'
                : 'So Lovi can count your days together and show milestone countdowns.'}
            </p>
          </div>
          <button
            type="button"
            className="home-btn home-btn-primary"
            onClick={() => {
              playPopSound();
              setShowMilestonesModal(true);
            }}
          >
            Add dates
          </button>
        </section>
      )}

      {isRecapSeason() && (
        <button type="button" className="home-recap" onClick={() => { playPopSound(); setShowRecap(true); }}>
          <span className="home-recap-photos" aria-hidden="true">
            {displayMemories.filter(m => m.isCustom && m.imageUrl).slice(0, 3).map((m, i) => <img key={i} src={m.imageUrl} alt="" />)}
          </span>
          <span className="home-recap-text"><strong>Our {recapYear()}</strong><span>The photos, letters and songs of your year</span></span>
          <ChevronRight size={24} aria-hidden="true" />
        </button>
      )}
      {showRecap && <Suspense fallback={null}><YearRecap onClose={() => setShowRecap(false)} /></Suspense>}

      {/* Edit mode bar */}
      {isCustomizing && (
        <div className="home-editor" role="region" aria-label="Edit home">
          <div className="home-editor-copy">
            <p className="home-editor-title">Edit your home</p>
            <p className="home-editor-text">Drag a card, or use the arrows to move it. The eye button hides or shows it.</p>
          </div>
          <div className="home-editor-actions">
            <button type="button" className="home-btn" onClick={handleResetWidgets} title="Reset to the default order">
              <RotateCcw size={14} aria-hidden="true" />
              <span>Reset</span>
            </button>
            <button type="button" className="home-btn home-btn-primary" onClick={() => setIsCustomizing(false)}>
              <Check size={14} aria-hidden="true" />
              <span>Done</span>
            </button>
          </div>
        </div>
      )}

      {/* Customizable Home Page Widgets (Reorderable via Hold or Edit Mode) */}
      {widgets.map((widget, index) => {
        if (!widget.visible && !isCustomizing) return null;

        if (!widget.visible && isCustomizing) {
          return (
            <div key={widget.id} className="home-widget-wrapper home-hidden-card">
              <div className="home-hidden-label">
                <EyeOff size={15} aria-hidden="true" />
                <span>Hidden: {DEFAULT_HOME_WIDGETS.find(d => d.id === widget.id)?.name || widget.name}</span>
              </div>
              <div className="home-editor-actions">
                <button
                  type="button"
                  onClick={() => handleMoveWidget(index, -1)}
                  disabled={index === 0}
                  className="widget-edit-btn"
                  aria-label="Move up"
                  title="Move up"
                >
                  <ChevronUp size={14} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => handleMoveWidget(index, 1)}
                  disabled={index === widgets.length - 1}
                  className="widget-edit-btn"
                  aria-label="Move down"
                  title="Move down"
                >
                  <ChevronDown size={14} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleWidgetVisibility(widget.id)}
                  className="widget-edit-btn"
                >
                  <Eye size={14} aria-hidden="true" />
                  <span>Show</span>
                </button>
              </div>
            </div>
          );
        }

        return (
          <div
            key={widget.id}
            id={`widget-${widget.id}`}
            className={`home-widget-wrapper ${isCustomizing ? 'customizing' : ''} ${draggedWidgetIdx === index ? 'dragging' : ''} ${dragOverIdx === index ? 'drag-over' : ''}`}
            draggable={isCustomizing}
            onDragStart={() => handleDragStart(index)}
            onDragOver={(e) => handleDragOver(e, index)}
            onDrop={() => handleDrop(index)}
            onDragEnd={handleDragEnd}
            onPointerDown={handleWidgetPointerDown}
            onPointerMove={handleWidgetPointerMove}
            onPointerUp={handleWidgetPointerUpOrCancel}
            onPointerCancel={handleWidgetPointerUpOrCancel}
          >
            {isCustomizing && (
              <div className="widget-edit-bar">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', cursor: 'grab' }}>
                  <GripVertical size={16} />
                  <span>{DEFAULT_HOME_WIDGETS.find(d => d.id === widget.id)?.name || widget.name}</span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                  <button
                    type="button"
                    onClick={() => handleMoveWidget(index, -1)}
                    disabled={index === 0}
                    className="widget-edit-btn"
                    title="Move up"
                  >
                    <ChevronUp size={13} />
                    <span>Up</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleMoveWidget(index, 1)}
                    disabled={index === widgets.length - 1}
                    className="widget-edit-btn"
                    title="Move down"
                  >
                    <ChevronDown size={13} />
                    <span>Down</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleToggleWidgetVisibility(widget.id)}
                    className="widget-edit-btn"
                    title="Hide widget from home screen"
                  >
                    <EyeOff size={13} />
                    <span>Hide</span>
                  </button>
                </div>
              </div>
            )}

            {renderWidgetContent(widget.id)}
          </div>
        );
      })}

      {/* ADD EVENT MODAL (Shared between both users) */}
      {showAddEventModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.45)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
            backdropFilter: 'blur(4px)',
            animation: 'fadeIn 0.2s ease'
          }}
          onClick={(e) => { if (e.target === e.currentTarget) setShowAddEventModal(false); }}
        >
          <div
            style={{
              backgroundColor: 'var(--color-surface)',
              borderRadius: '24px',
              maxWidth: '460px',
              width: '100%',
              padding: '1.4rem',
              boxShadow: 'var(--shadow-lg)',
              border: '1px solid var(--border-subtle)',
              maxHeight: '90vh',
              overflowY: 'auto'
            }}
          >
            {/* Modal Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.85rem' }}>
              <div>
                <span style={{ fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.1em', color: 'var(--text-eyebrow)', textTransform: 'uppercase' }}>
                  A date for both of you
                </span>
                <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.4rem', fontWeight: 600, color: 'var(--text-main)', marginTop: '0.15rem' }}>
                  Schedule a Date or Event
                </h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: '0.1rem' }}>
                  Both you and {partner.name} will see this event and countdown on your home screen.
                </p>
              </div>

              <button
                type="button"
                onClick={() => { playPopSound(); setShowAddEventModal(false); }}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: '4px' }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Quick Presets */}
            <div style={{ marginBottom: '0.85rem' }}>
              <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.35rem' }}>
                Quick Ideas:
              </label>
              <div className="scroll-pills-row">
                {EVENT_PRESETS.map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleApplyPreset(preset)}
                    style={{
                      padding: '0.3rem 0.65rem',
                      borderRadius: '999px',
                      fontSize: '0.75rem',
                      background: newEventTitle === preset.title ? 'var(--primary-light)' : 'var(--bg-card-subtle)',
                      border: newEventTitle === preset.title ? '1px solid var(--primary)' : '1px solid var(--border-subtle)',
                      color: newEventTitle === preset.title ? 'var(--primary-dark)' : 'var(--text-main)',
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.25rem'
                    }}
                  >
                    <span>{preset.title}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Form */}
            <form onSubmit={handleCreateEvent} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: '0.25rem' }}>
                  Event Title
                </label>
                <input
                  type="text"
                  value={newEventTitle}
                  onChange={(e) => setNewEventTitle(e.target.value)}
                  placeholder="e.g. Sunday Movie Night in Bed"
                  required
                  style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '10px', fontSize: '0.88rem' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '0.65rem' }}>
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: '0.25rem' }}>
                    Date
                  </label>
                  <input
                    type="date"
                    value={newEventDate}
                    onChange={(e) => setNewEventDate(e.target.value)}
                    required
                    style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '10px', fontSize: '0.85rem' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: '0.25rem' }}>
                    Time
                  </label>
                  <input
                    type="time"
                    value={newEventTime}
                    onChange={(e) => setNewEventTime(e.target.value)}
                    style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '10px', fontSize: '0.85rem' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: '0.25rem' }}>
                  Little Note (Optional)
                </label>
                <input
                  type="text"
                  value={newEventNote}
                  onChange={(e) => setNewEventNote(e.target.value)}
                  placeholder="e.g. Don't forget popcorn & warm tea!"
                  style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '10px', fontSize: '0.85rem' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.45rem' }}>
                <button
                  type="button"
                  className="btn-outline"
                  onClick={() => { playPopSound(); setShowAddEventModal(false); }}
                  style={{ padding: '0.5rem 0.95rem', fontSize: '0.825rem' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  style={{ padding: '0.5rem 1.25rem', fontSize: '0.825rem' }}
                >
                  Add to Home Screen
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW ALL EVENTS MODAL */}
      {showAllEventsModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.45)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
            backdropFilter: 'blur(4px)',
            animation: 'fadeIn 0.2s ease'
          }}
          onClick={(e) => { if (e.target === e.currentTarget) setShowAllEventsModal(false); }}
        >
          <div
            style={{
              backgroundColor: 'var(--color-surface)',
              borderRadius: '24px',
              maxWidth: '480px',
              width: '100%',
              padding: '1.4rem',
              boxShadow: 'var(--shadow-lg)',
              border: '1px solid var(--border-subtle)',
              maxHeight: '90vh',
              overflowY: 'auto'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <div>
                <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.4rem', fontWeight: 600, color: 'var(--text-main)' }}>
                  Upcoming Shared Dates
                </h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                  Visible to both {currentUser.name} and {partner.name}.
                </p>
              </div>

              <button
                type="button"
                onClick={() => { playPopSound(); setShowAllEventsModal(false); }}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: '4px' }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', marginBottom: '1.25rem' }}>
              {sortedEvents.map((evt) => (
                <div
                  key={evt.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.75rem',
                    borderRadius: '14px',
                    background: 'var(--bg-card-subtle)',
                    border: '1px solid var(--border-subtle)'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                    <div style={{ fontSize: '1.25rem' }}>
                      {getCategoryIcon(evt.category)}
                    </div>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '0.925rem', fontWeight: 600, color: 'var(--text-main)' }}>
                          {evt.title}
                        </span>
                        {evt.isMilestone && (
                          <span
                            style={{
                              fontSize: '0.75rem',
                              padding: '1px 6px',
                              borderRadius: '999px',
                              backgroundColor: 'var(--color-accent-soft)',
                              color: 'var(--color-accent)',
                              fontWeight: 700,
                              border: '1px solid var(--color-accent)',
                              letterSpacing: '0.02em',
                              whiteSpace: 'nowrap'
                            }}
                          >
                            Auto milestone
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', gap: '0.35rem' }}>
                        <span>{getEventCountdown(evt.date, evt.time)}</span>
                        {evt.createdBy && <span>• by {evt.createdBy}</span>}
                      </div>
                      {evt.note && (
                        <div style={{ fontSize: '0.75rem', color: 'var(--primary-dark)', marginTop: '0.15rem' }}>
                          "{evt.note}"
                        </div>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    <button
                      type="button"
                      onClick={() => {
                        playPopSound();
                        openGoogleCalendar(evt);
                        showCalendarToast(`Opening Google Calendar for "${evt.title}"...`);
                      }}
                      title="Set in Google Calendar"
                      style={{
                        background: 'var(--color-surface)',
                        border: '1px solid var(--border-subtle, var(--color-ink))',
                        borderRadius: '6px',
                        padding: '4px 7px',
                        fontSize: '0.75rem',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.2rem',
                        fontWeight: 600,
                        color: 'var(--text-main)',
                        boxShadow: '1px 1px 0 rgba(35, 43, 43, 0.08)'
                      }}
                    >
                      <Calendar size={14} aria-hidden="true" /> Google
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        playPopSound();
                        downloadAppleCalendarIcs(evt);
                        showCalendarToast(`Apple Calendar (.ics) ready for "${evt.title}"!`);
                      }}
                      title="Set in Apple Calendar"
                      style={{
                        background: 'var(--color-surface)',
                        border: '1px solid var(--border-subtle, var(--color-ink))',
                        borderRadius: '6px',
                        padding: '4px 7px',
                        fontSize: '0.75rem',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.2rem',
                        fontWeight: 600,
                        color: 'var(--text-main)',
                        boxShadow: '1px 1px 0 rgba(35, 43, 43, 0.08)'
                      }}
                    >
                      <Calendar size={14} aria-hidden="true" /> Apple
                    </button>

                    {evt.isMilestone ? (
                      <button
                        type="button"
                        onClick={() => {
                          playPopSound();
                          setShowAllEventsModal(false);
                          setShowMilestonesModal(true);
                        }}
                        title="Edit couple milestone dates"
                        style={{
                          background: 'var(--color-accent-soft)',
                          border: '1px solid var(--color-accent)',
                          color: 'var(--color-accent)',
                          padding: '4px 7px',
                          cursor: 'pointer',
                          borderRadius: '6px',
                          fontSize: '0.75rem',
                          fontWeight: 600
                        }}
                      >
                        Edit
                      </button>
                    ) : (
                      <button
                        onClick={() => deleteEvent(evt.id)}
                        title="Remove event"
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: 'var(--text-muted)',
                          padding: '6px',
                          cursor: 'pointer',
                          borderRadius: '6px'
                        }}
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <button
                type="button"
                className="btn-outline"
                onClick={() => setShowAllEventsModal(false)}
                style={{ padding: '0.45rem 1rem', fontSize: '0.825rem' }}
              >
                Close
              </button>

              <div style={{ display: 'flex', gap: '0.4rem' }}>
                <button
                  type="button"
                  className="btn-outline"
                  onClick={() => {
                    playPopSound();
                    setShowAllEventsModal(false);
                    setShowMilestonesModal(true);
                  }}
                  style={{ padding: '0.45rem 0.95rem', fontSize: '0.825rem', display: 'flex', alignItems: 'center', gap: '0.3rem', backgroundColor: 'var(--color-accent-soft)', color: 'var(--color-accent)', border: '1.5px solid var(--color-accent)' }}
                >
                  Milestones
                </button>

                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => {
                    playPopSound();
                    setShowAllEventsModal(false);
                    setShowAddEventModal(true);
                  }}
                  style={{ padding: '0.45rem 1.15rem', fontSize: '0.825rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
                >
                  <Plus size={14} /> Add new event
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* COUPLE MILESTONES & BIRTHDAYS MODAL */}
      {showMilestonesModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.45)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
            backdropFilter: 'blur(4px)',
            animation: 'fadeIn 0.2s ease'
          }}
          onClick={(e) => { if (e.target === e.currentTarget) setShowMilestonesModal(false); }}
        >
          <div
            style={{
              backgroundColor: 'var(--color-surface)',
              borderRadius: '24px',
              maxWidth: '480px',
              width: '100%',
              padding: '1.4rem',
              boxShadow: 'var(--shadow-lg)',
              border: '2px solid var(--border-subtle, var(--color-ink))',
              maxHeight: '92vh',
              overflowY: 'auto'
            }}
          >
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.85rem' }}>
              <div>
                <span style={{ fontSize: 'var(--text-sm)', fontWeight: 700, color: 'var(--color-accent)' }}>
                  Auto-remembered dates
                </span>
                <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.4rem', fontWeight: 600, color: 'var(--text-main)', marginTop: '0.15rem' }}>
                  Couple Birthdays & Anniversary
                </h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: '0.1rem' }}>
                  {milestoneForm.anniversaryDate || milestoneForm.partnerBirthday
                    ? `Your partner has already set shared dates! Enter your birthday to complete your couple reminders.`
                    : `Enter your special dates once. Lovi automatically remembers them and schedules countdown reminders on your Home Screen!`}
                </p>
              </div>

              <button
                type="button"
                onClick={() => { playPopSound(); sessionStorage.setItem('lovi_asked_special_dates', 'true'); setShowMilestonesModal(false); }}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: '4px' }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveMilestones} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
              {/* Anniversary Card */}
              <div 
                style={{ 
                  backgroundColor: 'var(--color-accent-soft)', 
                  borderRadius: '16px', 
                  padding: '0.85rem 0.95rem',
                  border: '1.5px solid var(--color-accent)'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                  <label style={{ fontSize: '0.825rem', fontWeight: 700, color: 'var(--color-accent)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    Relationship anniversary
                  </label>
                  {milestoneForm.anniversaryDate ? (
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--color-accent)', backgroundColor: 'var(--color-accent-soft)', padding: '1px 8px', borderRadius: '999px' }}>
                      Together {getDaysTogether(milestoneForm.anniversaryDate)} days!
                    </span>
                  ) : (
                    <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-accent)', backgroundColor: 'var(--color-accent-soft)', padding: '1px 7px', borderRadius: '999px' }}>
                      Not set yet
                    </span>
                  )}
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--color-accent)', marginBottom: '0.45rem' }}>
                  {milestoneForm.anniversaryDate ? `Synced couple anniversary` : `When did your love story begin?`}
                </div>
                <input
                  type="date"
                  value={milestoneForm.anniversaryDate}
                  onChange={(e) => setMilestoneForm(prev => ({ ...prev, anniversaryDate: e.target.value }))}
                  style={{ width: '100%', padding: '0.5rem 0.75rem', borderRadius: '10px', fontSize: '0.85rem', border: '1.5px solid var(--color-accent)', backgroundColor: 'var(--color-surface)' }}
                />
                {milestoneForm.anniversaryDate && (
                  <div style={{ fontSize: '0.75rem', color: 'var(--color-accent)', marginTop: '0.35rem', fontWeight: 600 }}>
                    Next: {getNextAnniversaryOrdinal(milestoneForm.anniversaryDate, getNextOccurrenceDate(milestoneForm.anniversaryDate))} Year Anniversary on {formatMilestoneMonthDay(getNextOccurrenceDate(milestoneForm.anniversaryDate))} ({getMilestoneCountdown(getNextOccurrenceDate(milestoneForm.anniversaryDate))})
                  </div>
                )}
              </div>

              {/* User Birthday Card */}
              <div 
                style={{ 
                  backgroundColor: 'var(--color-paper-2)', 
                  borderRadius: '16px', 
                  padding: '0.85rem 0.95rem',
                  border: '1.5px solid #86EFAC'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                  <label style={{ fontSize: '0.825rem', fontWeight: 700, color: 'var(--color-ink)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    Your birthday ({currentUser.name})
                  </label>
                  {milestoneForm.userBirthday ? (
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--color-ink)', backgroundColor: 'var(--color-paper-2)', padding: '1px 8px', borderRadius: '999px' }}>
                      {getMilestoneCountdown(getNextOccurrenceDate(milestoneForm.userBirthday))}
                    </span>
                  ) : (
                    <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-ink)', backgroundColor: 'var(--color-paper-2)', padding: '1px 7px', borderRadius: '999px' }}>
                      Please enter below
                    </span>
                  )}
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--color-ink)', marginBottom: '0.45rem' }}>
                  Your special day to celebrate with {partner.name}
                </div>
                <input
                  type="date"
                  value={milestoneForm.userBirthday}
                  onChange={(e) => setMilestoneForm(prev => ({ ...prev, userBirthday: e.target.value }))}
                  style={{ width: '100%', padding: '0.5rem 0.75rem', borderRadius: '10px', fontSize: '0.85rem', border: '1.5px solid var(--color-online)', backgroundColor: 'var(--color-surface)' }}
                />
                {milestoneForm.userBirthday && (
                  <div style={{ fontSize: '0.75rem', color: 'var(--color-ink)', marginTop: '0.35rem', fontWeight: 600 }}>
                    Next celebration: {formatMilestoneMonthDay(getNextOccurrenceDate(milestoneForm.userBirthday))}
                  </div>
                )}
              </div>

              {/* Partner Birthday Card */}
              <div 
                style={{ 
                  backgroundColor: 'var(--color-paper-2)', 
                  borderRadius: '16px', 
                  padding: '0.85rem 0.95rem',
                  border: '1.5px solid #93C5FD'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                  <label style={{ fontSize: '0.825rem', fontWeight: 700, color: 'var(--color-ink)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    {partner.name}'s birthday
                  </label>
                  {milestoneForm.partnerBirthday ? (
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--color-ink)', backgroundColor: 'var(--color-paper-2)', padding: '1px 8px', borderRadius: '999px' }}>
                      {getMilestoneCountdown(getNextOccurrenceDate(milestoneForm.partnerBirthday))}
                    </span>
                  ) : (
                    <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-ink)', backgroundColor: 'var(--color-paper-2)', padding: '1px 7px', borderRadius: '999px' }}>
                      Not set yet
                    </span>
                  )}
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--color-ink)', marginBottom: '0.45rem' }}>
                  {milestoneForm.partnerBirthday ? `Synced from ${partner.name}'s profile!` : `Don't forget to prepare surprises and sweet love letters!`}
                </div>
                <input
                  type="date"
                  value={milestoneForm.partnerBirthday}
                  onChange={(e) => setMilestoneForm(prev => ({ ...prev, partnerBirthday: e.target.value }))}
                  style={{ width: '100%', padding: '0.5rem 0.75rem', borderRadius: '10px', fontSize: '0.85rem', border: '1.5px solid var(--color-ink-2)', backgroundColor: 'var(--color-surface)' }}
                />
                {milestoneForm.partnerBirthday && (
                  <div style={{ fontSize: '0.75rem', color: 'var(--color-ink)', marginTop: '0.35rem', fontWeight: 600 }}>
                    Next celebration: {formatMilestoneMonthDay(getNextOccurrenceDate(milestoneForm.partnerBirthday))}
                  </div>
                )}
              </div>

              {/* Auto Add Checkbox */}
              <label 
                style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '0.5rem', 
                  fontSize: '0.8rem', 
                  color: 'var(--text-main)', 
                  cursor: 'pointer',
                  padding: '0.35rem 0.15rem'
                }}
              >
                <input
                  type="checkbox"
                  checked={milestoneForm.autoAddToReminders}
                  onChange={(e) => setMilestoneForm(prev => ({ ...prev, autoAddToReminders: e.target.checked }))}
                  style={{ width: '16px', height: '16px', accentColor: 'var(--primary)' }}
                />
                <span>Auto-sync these special dates to Home Reminders & Calendars</span>
              </label>

              {/* Action Buttons */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.45rem' }}>
                <button
                  type="button"
                  className="btn-outline"
                  onClick={() => { playPopSound(); sessionStorage.setItem('lovi_asked_special_dates', 'true'); setShowMilestonesModal(false); }}
                  style={{ padding: '0.5rem 0.95rem', fontSize: '0.825rem' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  style={{ padding: '0.5rem 1.25rem', fontSize: '0.825rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
                >
                  <Sparkles size={14} />
                  <span>Save Special Dates</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Floating Calendar Notification Toast */}
      {calendarToast && (
        <div
          style={{
            position: 'fixed',
            bottom: '75px',
            left: '50%',
            transform: 'translateX(-50%)',
            backgroundColor: 'var(--color-ink)',
            color: 'var(--color-paper)',
            padding: '0.55rem 1.15rem',
            borderRadius: '999px',
            fontSize: '0.8rem',
            fontWeight: 600,
            boxShadow: '0 4px 18px rgba(0,0,0,0.25)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            gap: '0.45rem',
            animation: 'fadeIn 0.2s ease',
            whiteSpace: 'nowrap'
          }}
        >
          <span>{calendarToast}</span>
        </div>
      )}

    </div>
  );
}
