import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { 
  playPopSound,
  playPokeSound, 
  playCelebrateSound, 
  playTimeCapsuleSealSound,
  playTimeCapsuleUnsealSound,
  toggleLoFiMusic, 
  getSavedToyStoryVolume, 
  setToyStoryVolume 
} from '../utils/soundEffects';
import { calculateDistanceKm } from '../utils/locationHelper';
import { applyCustomTheme, clearCustomTheme } from '../utils/themeHelper';
import { 
  DEFAULT_MILESTONES, 
  getNextOccurrenceDate, 
  getDaysTogether, 
  getNextAnniversaryOrdinal 
} from '../utils/milestoneHelper';
import { 
  broadcastLiveEvent, 
  subscribeToLiveEvents, 
  setRealtimeCoupleChannel, 
  backendUpdateUserProfile,
  backendSaveMemories,
  backendAddMemory,
  backendDeleteMemory,
  backendGetMemories,
  subscribeToMemories,
  markMemoryAsDeleted,
  unmarkMemoryAsDeleted,
  backendSaveLetters,
  backendSaveStickyNotes,
  backendSaveEvents,
  backendSaveCapsules,
  backendSaveRoomConfig,
  backendGetRoomConfig,
  subscribeToRoomConfig,
  subscribeToSharedList,
  deleteFromSharedList,
  backendSavePhotobooth,
  backendPairWithCode,
  backendUnpairPartner,
  backendGetPartner,
  backendGetCurrentSession,
  subscribeToUserDoc,
  subscribeToCoupleDoc,
  backendSendPoke,
  backendUpdateCouple,
  backendSaveReunionConfig,
  backendGetReunionConfig,
  subscribeToReunionConfig,
  backendSaveVinylAlbums,
  backendGetVinylAlbums,
  subscribeToVinylAlbums
} from '../services/supabase';
import { DEFAULT_VINYL_ALBUMS, enhanceAlbumsWithDefaults } from '../utils/vinylAlbumsHelper';

export const resolveActiveCoupleId = (u, p) => {
  if (u?.coupleId || u?.couple_id) return u.coupleId || u.couple_id;
  if (p?.coupleId || p?.couple_id) return p.coupleId || p.couple_id;
  if (u?.id && p?.id) return [u.id, p.id].sort().join('_');
  try {
    const saved = JSON.parse(localStorage.getItem('lovi_user') || '{}');
    if (saved.coupleId || saved.couple_id) return saved.coupleId || saved.couple_id;
    const direct = localStorage.getItem('lovi_couple_id');
    if (direct) return direct;
  } catch {}
  return 'default';
};

const isMilestoneEvent = (e) => Boolean(e?.isMilestone || String(e?.id || '').startsWith('milestone-'));

const areAlbumsEqual = (a, b) => {
  if (!Array.isArray(a) || !Array.isArray(b)) return false;
  if (a.length !== b.length) return false;
  return a.every((item, i) => {
    if (!item && !b[i]) return true;
    if (!item || !b[i]) return false;
    return String(item.id || item.title) === String(b[i].id || b[i].title);
  });
};
import { setItemSafe, getItemSync, getItemAsync } from '../utils/storageEngine';
import { alertHere, notifyPartner, refreshAlerts } from '../utils/alerts';
import { getServerTime, syncWithServer } from '../utils/serverTime';
import { isDefaultAvatar } from '../utils/avatarUtils';
import { getDSTAwareOffset, resolveIANATimezone, findCityDetails, resolvePersonTimezone, isContradictoryTimezone, formatPersonTime } from '../utils/worldCities';

const AppContext = createContext();

const INITIAL_USER = {
  id: 'alex',
  username: 'alex_cozy',
  name: 'Alex',
  city: 'Vancouver, Canada',
  latitude: 49.2827,
  longitude: -123.1207,
  timezoneOffset: -(new Date().getTimezoneOffset() / 60),
  avatar: {
    skin: '#F3CFB6',
    hairStyle: 'short',
    hairColor: '#3E2723',
    outfit: 'sweater',
    outfitColor: '#A8B9A0',
    accessory: 'none',
    expression: 'smile',
  },
  currentMood: 'peaceful',
  moodUpdatedAt: Date.now(),
  lastActive: Date.now(),
  currentActivity: 'auto', // 'auto' (real-life routine by local time) | 'gym' | 'laptop' | 'class' | 'coffee' | 'chill' | 'sleep' | 'roam'
  battery: 89,
};

const INITIAL_PARTNER = {
  id: 'sam',
  username: 'sam_wander',
  name: 'Sam',
  city: 'Melbourne, Australia',
  timeZone: 'Australia/Melbourne',
  latitude: -37.8136,
  longitude: 144.9631,
  timezoneOffset: 11, // Live Melbourne AEDT (UTC+11)
  status: 'offline', // 'online' | 'offline' | 'sleeping' | 'busy'
  avatar: {
    skin: '#FDDFCA',
    hairStyle: 'wavy',
    hairColor: '#6D4C41',
    outfit: 'cardigan',
    outfitColor: '#34445C',
    accessory: 'glasses',
    expression: 'smile',
  },
  currentMood: 'peaceful',
  moodUpdatedAt: Date.now() - 24 * 60 * 1000,
  lastActive: Date.now() - 24 * 60 * 1000, // 24 min ago initially as demo
  currentActivity: 'auto', // 'auto' | 'class' | 'laptop' | 'gym' | 'coffee' | 'chill' | 'sleep'
  battery: 76,
  weather: 'Light Rain • 17°C',
};

export const ROOM_ACTIVITIES = [
  { id: 'auto', label: 'Real-Life Routine (Auto)', icon: '⏰', desc: 'Syncs automatically with real-world local time' },
  { id: 'gym', label: 'Gym / Workout', icon: '🏋️', desc: 'Workout reps & lifting dumbbells' },
  { id: 'laptop', label: 'Play Laptop', icon: '💻', desc: 'Working & typing on laptop' },
  { id: 'class', label: 'Having Class', icon: '📚', desc: 'Attending lecture & taking notes' },
  { id: 'coffee', label: 'Coffee / Tea', icon: '☕', desc: 'Sipping a warm fresh brew' },
  { id: 'chill', label: 'Lo-Fi Chill', icon: '🎧', desc: 'Listening to music with headphones' },
  { id: 'movie', label: 'Watch YouTube', icon: '🍿', desc: 'Watching YouTube & movies together on couch' },
  { id: 'sleep', label: 'Rest / Sleep', icon: '💤', desc: 'Sleeping peacefully' },
  { id: 'roam', label: 'Free Roam', icon: '🚶', desc: 'Walk freely around the room' },
];

const INITIAL_MEMORIES = [
  {
    id: 1,
    title: 'Our First Airport Reunion',
    date: 'Oct 12, 2025',
    category: 'Milestone',
    note: 'The moment you ran through Terminal 3 with your green duffel bag. My heart has never felt so warm.',
    imageColor: '#A8B9A0',
    location: 'Haneda Airport',
  },
  {
    id: 2,
    title: 'Virtual Movie Night in Bed',
    date: 'Nov 24, 2025',
    category: 'Moments',
    note: 'Counting 3, 2, 1 to press play at the exact same second while eating hot buttered popcorn.',
    imageColor: '#34445C',
    location: 'FaceTime Call',
  },
  {
    id: 3,
    title: 'Handmade Matchy Mugs Arrived',
    date: 'Jan 15, 2026',
    category: 'Gifts',
    note: 'Now whenever I drink hot matcha latte, I know you are holding the twin mug across the ocean.',
    imageColor: '#D4A373',
    location: 'Postal Delivery',
  },
];

const INITIAL_LETTERS = [
  {
    id: 1,
    sender: 'Sam',
    recipient: 'Alex',
    date: 'Yesterday at 11:42 PM',
    title: 'A little whisper before sleep',
    content: "My dearest Alex, \n\nThe rain is gently tapping on my window right now, and the room feels a little too quiet without your sleepy chuckles. I listened to our playlist on the train ride home today and stared at the city lights. Just wanted to remind you how proud I am of all the hard work you did this week. Soon the countdown will hit single digits, and I will be hugging you for real. Sleep warmly.\n\nAlways yours,\nSam",
    paperStyle: 'linen',
    read: true,
  },
  {
    id: 2,
    sender: 'Alex',
    recipient: 'Sam',
    date: '3 days ago',
    title: 'When the autumn breeze hit today',
    content: "Sam, \n\nI walked by that coffee shop with the warm cinnamon rolls today and immediately wished I could split one with you. Thank you for being my constant anchor even with 16 hours of time difference. You make every distance feel conquerable.\n\nWith all my love,\nAlex",
    paperStyle: 'sage',
    read: true,
  }
];

const INITIAL_STICKY_NOTES = [
  { id: 1, text: "Don't forget to drink water today, my love! 💧", author: 'Sam', color: '#E7ECE4', rotation: -2 },
  { id: 2, text: "Only 18 days until our flight! I packed my warm sweater already.", author: 'Alex', color: '#FAF7F2', rotation: 3 },
  { id: 3, text: "Listening to the voice note you sent this morning on loop ❤️", author: 'Sam', color: '#EAEFF5', rotation: -1 },
];

export function deduplicateStickyNotes(notes) {
  if (!Array.isArray(notes)) return [];
  const seenIds = new Set();
  const result = [];

  for (const note of notes) {
    if (!note) continue;
    const noteId = String(note.id || '');
    if (noteId && seenIds.has(noteId)) continue;

    const isDuplicate = result.some(existing => {
      if (existing.id && note.id && String(existing.id) === String(note.id)) return true;
      if (
        (existing.text || '').trim().toLowerCase() === (note.text || '').trim().toLowerCase() && 
        (existing.author || '').trim().toLowerCase() === (note.author || '').trim().toLowerCase()
      ) {
        const t1 = Number(existing.createdAt || existing.id) || 0;
        const t2 = Number(note.createdAt || note.id) || 0;
        if (t1 && t2 && Math.abs(t1 - t2) < 30000) return true;
        if (!t1 || !t2) return true;
      }
      return false;
    });

    if (isDuplicate) continue;

    if (noteId) seenIds.add(noteId);
    result.push(note);
  }

  return result;
}

// Older versions put three sample capsules in every account; they are left out when the list is read
const SAMPLE_CAPSULES = ['cap-reunion-1', 'cap-lonely-2', 'cap-anniv-3'];

const INITIAL_EVENTS = [
  {
    id: 'evt-1',
    title: 'Sunday Movie Night in Bed',
    date: '2026-10-18',
    time: '20:00',
    category: 'movie',
    note: 'Watching our favorite film while on speaker call.',
    createdBy: 'Sam',
    icon: 'film'
  },
  {
    id: 'evt-2',
    title: 'Virtual Coffee & Croissant Date',
    date: '2026-10-22',
    time: '09:30',
    category: 'coffee',
    note: 'Morning coffee in Vancouver meets evening tea in Tokyo.',
    createdBy: 'Alex',
    icon: 'coffee'
  }
];

export function formatUser(rawUser) {
  const browserTzOffset = -(new Date().getTimezoneOffset() / 60);
  if (!rawUser) return { ...INITIAL_USER, timezoneOffset: browserTzOffset };
  const isDemo = rawUser.id === 'user-alex' || rawUser.id === 'user-sam' || rawUser.id === 'alex' || rawUser.id === 'sam';

  // Extract clean name, never allowing demo "Alex" fallback unless it is explicitly demo user
  const resolvedName = (rawUser.name && rawUser.name.trim()) 
    || (rawUser.displayName && rawUser.displayName.trim()) 
    || (rawUser.display_name && rawUser.display_name.trim()) 
    || (isDemo ? INITIAL_USER.name : (rawUser.email ? rawUser.email.split('@')[0] : 'You'));

  const resolvedId = rawUser.id || rawUser.uid || (isDemo ? INITIAL_USER.id : `user-${Date.now()}`);
  const resolvedEmail = rawUser.email || (isDemo ? INITIAL_USER.email : '');
  const resolvedUsername = rawUser.username || (isDemo ? INITIAL_USER.username : (resolvedEmail ? resolvedEmail.split('@')[0] : 'lovi_user'));

  const userCity = rawUser.city || (isDemo ? INITIAL_USER.city : 'Your City');
  const userDetails = findCityDetails(userCity);
  const isUserMelbourne = userCity.toLowerCase().includes('melbourne');
  const isUserTokyo = userCity.toLowerCase().includes('tokyo');

  const rawUserLat = rawUser.latitude ?? rawUser.lat;
  const rawUserLng = rawUser.longitude ?? rawUser.lng;

  const isUserStaleTokyoLat = !isUserTokyo && (rawUserLat === 35.6762 || rawUserLat === 35.6895);
  const isUserStaleTokyoLng = !isUserTokyo && (rawUserLng === 139.6503 || rawUserLng === 139.6917);

  const resolvedUserLat = isUserMelbourne ? -37.8136 : (
    (!isUserTokyo && isUserStaleTokyoLat && userDetails?.lat != null) ? userDetails.lat :
    (userDetails?.lat ?? rawUserLat ?? (isUserMelbourne ? -37.8136 : INITIAL_USER.latitude))
  );
  const resolvedUserLng = isUserMelbourne ? 144.9631 : (
    (!isUserTokyo && isUserStaleTokyoLng && userDetails?.lon != null) ? userDetails.lon :
    (userDetails?.lon ?? rawUserLng ?? (isUserMelbourne ? 144.9631 : INITIAL_USER.longitude))
  );

  return {
    ...INITIAL_USER,
    ...rawUser,
    id: resolvedId,
    uid: resolvedId,
    name: resolvedName,
    username: resolvedUsername,
    email: resolvedEmail,
    city: userCity,
    timeZone: (() => {
      const canonical = resolveIANATimezone(userCity) || userDetails?.timeZone;
      if (canonical && (!rawUser.timeZone || isContradictoryTimezone(userCity, rawUser.timeZone))) {
        return canonical;
      }
      return rawUser.timeZone || rawUser.timezone || canonical;
    })(),
    latitude: resolvedUserLat,
    longitude: resolvedUserLng,
    cityDetails: rawUser.cityDetails || (userDetails ? {
      cityName: userCity,
      latitude: resolvedUserLat,
      longitude: resolvedUserLng,
      timezoneOffset: userDetails.timezoneOffset,
      timeZone: userDetails.timeZone,
      country: userDetails.country,
      flag: userDetails.flag
    } : null),
    timezoneOffset: getDSTAwareOffset(
      rawUser.timezoneOffset ?? rawUser.timezone_offset,
      userCity,
      new Date(),
      resolveIANATimezone(userCity) || userDetails?.timeZone || rawUser.timeZone
    ),
    coupleId: rawUser.coupleId || rawUser.couple_id || null,
    coupleCode: rawUser.coupleCode || rawUser.invite_code || rawUser.code || '',
    partnerId: rawUser.partnerId || rawUser.partner_id || null,
    birthday: rawUser.birthday || rawUser.userBirthday || (isDemo ? '1998-11-20' : ''),
    anniversaryDate: rawUser.anniversaryDate || rawUser.anniversary_date || (isDemo ? '2024-08-14' : ''),
    gender: rawUser.gender || 'male',
    avatar: { 
      ...INITIAL_USER.avatar, 
      ...(rawUser.avatar_data || {}), 
      ...(rawUser.avatar || {}) 
    },
    currentMood: rawUser.currentMood || rawUser.current_mood || rawUser.mood || 'peaceful',
    moodUpdatedAt: rawUser.moodUpdatedAt || rawUser.mood_updated_at || Date.now(),
    lastActive: rawUser.lastActive || rawUser.last_active || Date.now(),
    currentActivity: rawUser.currentActivity || rawUser.current_activity || 'auto',
    battery: rawUser.battery ?? INITIAL_USER.battery,
  };
}

export function formatPartner(rawPartner, isPaired = false) {
  if (!rawPartner) {
    if (!isPaired) {
      return {
        id: 'partner-pending',
        username: 'partner_pending',
        name: 'Your Partner',
        city: 'Waiting to connect',
        latitude: 0,
        longitude: 0,
        timezoneOffset: 0,
        status: 'offline',
        avatar: {
          skin: '#FDDFCA',
          hairStyle: 'short',
          hairColor: '#4A3B32',
          outfit: 'sweater',
          outfitColor: '#C4D4C0',
          accessory: 'none',
          expression: 'smile',
        },
        currentMood: 'peaceful',
        moodUpdatedAt: Date.now() - 24 * 60 * 1000,
        lastActive: Date.now() - 24 * 60 * 1000,
        currentActivity: 'auto',
        battery: 100,
        weather: 'Waiting for partner to connect 💕',
        birthday: '',
        anniversaryDate: '',
        isPaired: false,
      };
    }
    return INITIAL_PARTNER;
  }

  const isDemo = rawPartner.id === 'user-alex' || rawPartner.id === 'user-sam' || rawPartner.id === 'alex' || rawPartner.id === 'sam';
  const partnerCity = rawPartner.city || INITIAL_PARTNER.city;
  const partnerDetails = findCityDetails(partnerCity);
  const isPartnerMelbourne = partnerCity.toLowerCase().includes('melbourne');
  const isPartnerTokyo = partnerCity.toLowerCase().includes('tokyo');

  const rawPartnerLat = rawPartner.latitude ?? rawPartner.lat;
  const rawPartnerLng = rawPartner.longitude ?? rawPartner.lng;

  const isStaleTokyoLat = !isPartnerTokyo && (rawPartnerLat === 35.6762 || rawPartnerLat === 35.6895);
  const isStaleTokyoLng = !isPartnerTokyo && (rawPartnerLng === 139.6503 || rawPartnerLng === 139.6917);

  const resolvedPartnerLat = isPartnerMelbourne ? -37.8136 : (
    (!isPartnerTokyo && isStaleTokyoLat && partnerDetails?.lat != null) ? partnerDetails.lat :
    (partnerDetails?.lat ?? rawPartnerLat ?? (isPartnerMelbourne ? -37.8136 : INITIAL_PARTNER.latitude))
  );
  const resolvedPartnerLng = isPartnerMelbourne ? 144.9631 : (
    (!isPartnerTokyo && isStaleTokyoLng && partnerDetails?.lon != null) ? partnerDetails.lon :
    (partnerDetails?.lon ?? rawPartnerLng ?? (isPartnerMelbourne ? 144.9631 : INITIAL_PARTNER.longitude))
  );

  return {
    ...INITIAL_PARTNER,
    ...rawPartner,
    id: rawPartner.id || INITIAL_PARTNER.id,
    name: rawPartner.name || rawPartner.display_name || INITIAL_PARTNER.name,
    email: rawPartner.email || '',
    city: partnerCity,
    timeZone: (() => {
      const canonical = resolveIANATimezone(partnerCity) || partnerDetails?.timeZone;
      if (canonical && (!rawPartner.timeZone || isContradictoryTimezone(partnerCity, rawPartner.timeZone))) {
        return canonical;
      }
      return rawPartner.timeZone || rawPartner.timezone || canonical;
    })(),
    latitude: resolvedPartnerLat,
    longitude: resolvedPartnerLng,
    cityDetails: rawPartner.cityDetails || (partnerDetails ? {
      cityName: partnerCity,
      latitude: resolvedPartnerLat,
      longitude: resolvedPartnerLng,
      timezoneOffset: partnerDetails.timezoneOffset,
      timeZone: partnerDetails.timeZone,
      country: partnerDetails.country,
      flag: partnerDetails.flag
    } : null),
    timezoneOffset: getDSTAwareOffset(
      rawPartner.timezoneOffset ?? rawPartner.timezone_offset,
      partnerCity,
      new Date(),
      resolveIANATimezone(partnerCity) || partnerDetails?.timeZone || rawPartner.timeZone
    ),
    status: rawPartner.status || 'offline',
    gender: rawPartner.gender || 'female',
    birthday: rawPartner.birthday || rawPartner.partnerBirthday || (isDemo ? '1999-04-16' : ''),
    anniversaryDate: rawPartner.anniversaryDate || rawPartner.anniversary_date || (isDemo ? '2024-08-14' : ''),
    avatar: { 
      ...INITIAL_PARTNER.avatar, 
      ...normalizePartnerAvatar(rawPartner)
    },
    currentMood: rawPartner.currentMood || rawPartner.current_mood || rawPartner.mood || 'peaceful',
    moodUpdatedAt: rawPartner.moodUpdatedAt || rawPartner.mood_updated_at || (Date.now() - 24 * 60 * 1000),
    lastActive: rawPartner.lastActive || rawPartner.last_active || (Date.now() - 24 * 60 * 1000),
    currentActivity: rawPartner.currentActivity || rawPartner.current_activity || 'auto',
    battery: rawPartner.battery ?? 76,
    weather: rawPartner.weather || 'Sunny • 21°C',
    isPaired: isPaired !== false,
  };
}

export function normalizePartnerAvatar(raw) {
  if (!raw) return {};
  let av = raw.avatar || raw.avatar_data;
  if (!av && (raw.skin || raw.hairStyle || raw.outfit)) av = raw;
  if (typeof av === 'string') {
    try { av = JSON.parse(av); } catch {}
  }
  let avData = raw.avatar_data;
  if (typeof avData === 'string') {
    try { avData = JSON.parse(avData); } catch {}
  }
  const merged = {
    ...(typeof av === 'object' && av !== null ? av : {}),
    ...(typeof avData === 'object' && avData !== null ? avData : {})
  };
  // Auto-recover if corrupted with string indices {"0":"{", "1":...}
  if (merged['0'] !== undefined && !merged.skin && !merged.outfit) {
    try {
      const reconstructed = Object.keys(merged).sort((a,b)=>Number(a)-Number(b)).map(k=>merged[k]).join('');
      const p = JSON.parse(reconstructed);
      if (p && typeof p === 'object') return p;
    } catch {}
  }
  return merged;
}

export function AppProvider({ children, sessionUser, sessionPartner, onLogout }) {
  const [currentUser, setCurrentUser] = useState(() => {
    let savedObj = null;
    try {
      const saved = localStorage.getItem('lovi_user');
      if (saved) savedObj = JSON.parse(saved);
    } catch (e) {}

    if (sessionUser) {
      // ONLY merge savedObj if it belongs to the EXACT SAME user!
      const userUid = sessionUser.id || sessionUser.uid;
      const isSameUser = Boolean(
        savedObj && userUid && (
          savedObj.id === userUid || 
          savedObj.uid === userUid || 
          (savedObj.email && sessionUser.email && savedObj.email.toLowerCase() === sessionUser.email.toLowerCase())
        )
      );

      const cached = isSameUser ? savedObj : null;

      const userAvatar = {
        ...(cached?.avatar || {}),
        ...(sessionUser.avatar_data || {}),
        ...(sessionUser.avatar || {})
      };
      const userMood = cached?.currentMood || sessionUser.currentMood || sessionUser.current_mood || 'peaceful';
      const userMoodTime = cached?.moodUpdatedAt || sessionUser.moodUpdatedAt || Date.now();

      return formatUser({
        ...(cached || {}),
        ...sessionUser, // Authenticated sessionUser ALWAYS takes precedence!
        name: sessionUser.name || sessionUser.displayName || sessionUser.display_name || cached?.name,
        avatar: userAvatar,
        currentMood: userMood,
        moodUpdatedAt: userMoodTime
      });
    }
    return savedObj ? formatUser(savedObj) : INITIAL_USER;
  });

  const [partner, setPartner] = useState(() => {
    const isPaired = Boolean(sessionUser?.coupleId || sessionUser?.couple_id || sessionPartner);
    let savedPartner = null;
    try {
      const saved = localStorage.getItem('lovi_partner');
      if (saved) savedPartner = JSON.parse(saved);
    } catch (e) {}

    if (sessionPartner) {
      const pTime = Number(sessionPartner.moodUpdatedAt || sessionPartner.mood_updated_at || 0);
      const savedTime = Number(savedPartner?.moodUpdatedAt || savedPartner?.mood_updated_at || 0);
      const resolvedMood = (savedTime > pTime && savedPartner?.currentMood) 
        ? savedPartner.currentMood 
        : (sessionPartner.currentMood || sessionPartner.current_mood || savedPartner?.currentMood || 'peaceful');
      const resolvedMoodTime = Math.max(pTime, savedTime) || Date.now();

      const partnerAvatar = {
        ...(savedPartner?.avatar || {}),
        ...(sessionPartner.avatar_data || {}),
        ...(sessionPartner.avatar || {})
      };

      return formatPartner({
        ...(savedPartner || {}),
        ...sessionPartner,
        avatar: partnerAvatar,
        currentMood: resolvedMood,
        moodUpdatedAt: resolvedMoodTime
      }, true);
    }
    if (sessionUser && !isPaired) return formatPartner(null, false);
    return savedPartner ? formatPartner(savedPartner, true) : INITIAL_PARTNER;
  });

  const [isPartnerOnline, setIsPartnerOnline] = useState(() => {
    const rawTime = sessionPartner?.lastActive || sessionPartner?.last_active;
    if (!rawTime) return false;
    const num = typeof rawTime === 'number' ? rawTime : new Date(rawTime).getTime();
    return !isNaN(num) && (Date.now() - num) < 25000;
  });

  // Real-time ticking clock synchronized to the server (updated on a gentle 15s cadence to prevent 60x/min app context thrashing)
  const [currentTime, setCurrentTime] = useState(() => getServerTime());

  useEffect(() => {
    syncWithServer();
    const timer = setInterval(() => {
      setCurrentTime(getServerTime());
    }, 15000);
    return () => clearInterval(timer);
  }, []);

  // Auto-synchronize currentUser with real browser local timezone and Daylight Saving Time
  useEffect(() => {
    try {
      const systemTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      setCurrentUser(prev => {
        if (!prev) return prev;
        const resolvedTz = prev.timeZone || systemTz || resolveIANATimezone(prev.city);
        const liveOffset = getDSTAwareOffset(prev.timezoneOffset, prev.city, new Date(), resolvedTz);
        if (prev.timeZone !== resolvedTz || prev.timezoneOffset !== liveOffset) {
          const updated = { ...prev, timeZone: resolvedTz, timezoneOffset: liveOffset };
          setItemSafe('lovi_user', updated);
          if (prev.id) {
            backendUpdateUserProfile(prev.id, { timeZone: resolvedTz, timezoneOffset: liveOffset }).catch(() => {});
          }
          return updated;
        }
        return prev;
      });
    } catch (e) {}
  }, []);

  // Auto-synchronize partner with canonical IANA timezone and live Daylight Saving Time for their city
  useEffect(() => {
    try {
      setPartner(prev => {
        if (!prev || !prev.city) return prev;
        const canonicalTz = resolveIANATimezone(prev.city);
        const resolvedTz = (canonicalTz && (!prev.timeZone || isContradictoryTimezone(prev.city, prev.timeZone)))
          ? canonicalTz
          : (prev.timeZone || canonicalTz);
        const liveOffset = getDSTAwareOffset(prev.timezoneOffset, prev.city, new Date(), resolvedTz);
        if (prev.timeZone !== resolvedTz || prev.timezoneOffset !== liveOffset) {
          const updated = { ...prev, timeZone: resolvedTz, timezoneOffset: liveOffset };
          try { localStorage.setItem('lovi_partner', JSON.stringify(updated)); } catch {}
          return updated;
        }
        return prev;
      });
    } catch (e) {}
  }, []);

  // Keep state cleanly synced when logged-in account changes
  useEffect(() => {
    if (sessionUser) {
      let mergedUser = sessionUser;
      try {
        const saved = localStorage.getItem('lovi_user');
        if (saved) {
          const parsed = JSON.parse(saved);
          const userUid = sessionUser.id || sessionUser.uid;
          const isSameUser = Boolean(
            userUid && (
              parsed.id === userUid || 
              parsed.uid === userUid || 
              (parsed.email && sessionUser.email && parsed.email.toLowerCase() === sessionUser.email.toLowerCase())
            )
          );

          if (isSameUser) {
            const userAvatar = {
              ...(parsed.avatar || {}),
              ...(sessionUser.avatar_data || {}),
              ...(sessionUser.avatar || {})
            };
            const userMood = parsed.currentMood || sessionUser.currentMood || sessionUser.current_mood || 'peaceful';
            const userMoodTime = parsed.moodUpdatedAt || sessionUser.moodUpdatedAt || Date.now();

            mergedUser = {
              ...parsed,
              ...sessionUser, // sessionUser ALWAYS takes precedence over cached data!
              name: sessionUser.name || sessionUser.displayName || sessionUser.display_name || parsed.name,
              avatar: userAvatar,
              currentMood: userMood,
              moodUpdatedAt: userMoodTime
            };
          }
        }
      } catch (e) {}

      const formattedU = formatUser(mergedUser);
      setCurrentUser(formattedU);
      setItemSafe('lovi_user', formattedU);

      const isPaired = Boolean(sessionUser.coupleId || sessionUser.couple_id || sessionPartner);
      let savedPartner = null;
      try {
        const saved = localStorage.getItem('lovi_partner');
        if (saved) savedPartner = JSON.parse(saved);
      } catch (e) {}

      const partnerSrc = sessionPartner || savedPartner;
      if (partnerSrc) {
        const pTime = Number(sessionPartner?.moodUpdatedAt || sessionPartner?.mood_updated_at || 0);
        const savedTime = Number(savedPartner?.moodUpdatedAt || savedPartner?.mood_updated_at || 0);
        const resolvedMood = (savedTime > pTime && savedPartner?.currentMood) 
          ? savedPartner.currentMood 
          : (sessionPartner?.currentMood || sessionPartner?.current_mood || savedPartner?.currentMood || 'peaceful');
        const resolvedMoodTime = Math.max(pTime, savedTime) || Date.now();

        const partnerAvatar = {
          ...(savedPartner?.avatar || {}),
          ...(sessionPartner?.avatar_data || {}),
          ...(sessionPartner?.avatar || {})
        };

        const formattedP = formatPartner({
          ...(savedPartner || {}),
          ...(sessionPartner || {}),
          avatar: partnerAvatar,
          currentMood: resolvedMood,
          moodUpdatedAt: resolvedMoodTime
        }, isPaired);
        setPartner(formattedP);
      }

      // Refresh partner profile from backend on session load without resetting updated outfit to default
      backendGetPartner(mergedUser).then(freshPartner => {
        if (freshPartner) {
          setPartner(prev => {
            const freshTime = Number(freshPartner.moodUpdatedAt || freshPartner.mood_updated_at || 0);
            const prevTime = Number(prev?.moodUpdatedAt || prev?.mood_updated_at || 0);
            const resolvedMood = (prevTime > freshTime && prev?.currentMood)
              ? prev.currentMood
              : (freshPartner.currentMood || freshPartner.current_mood || prev?.currentMood || 'peaceful');
            const resolvedMoodTime = Math.max(freshTime, prevTime) || Date.now();

            const isPrevCustom = prev?.avatar && !isDefaultAvatar(prev.avatar);
            const isFreshCustom = freshPartner?.avatar && !isDefaultAvatar(freshPartner.avatar);

            let nextAvatar = prev?.avatar || {};
            if (isFreshCustom) {
              nextAvatar = {
                ...nextAvatar,
                ...(freshPartner.avatar_data || {}),
                ...(freshPartner.avatar || {})
              };
            } else if (!isPrevCustom) {
              nextAvatar = {
                ...nextAvatar,
                ...(freshPartner.avatar_data || {}),
                ...(freshPartner.avatar || {})
              };
            }

            const freshFormattedP = formatPartner({ 
              ...freshPartner, 
              avatar: nextAvatar,
              currentMood: resolvedMood,
              moodUpdatedAt: resolvedMoodTime
            }, true);
            try {
              localStorage.setItem('lovi_partner', JSON.stringify(freshFormattedP));
            } catch (e) {}
            return freshFormattedP;
          });
        }
      }).catch(err => console.warn('Could not load fresh partner profile:', err));

      const isDemo = Boolean(
        (sessionUser.id === 'alex' || sessionUser.id === 'sam') && 
        (sessionUser.email === 'alex@lovi.app' || sessionUser.email === 'sam@lovi.app')
      );

      const coupleId = sessionUser.coupleId || sessionUser.couple_id || 'default';

      // Load all couple data from backend persistence layer (with local/offline fallback)
      backendGetMemories(coupleId, isDemo ? INITIAL_MEMORIES : []).then(m => {
        // The account's own list, even when empty, replaces whatever this device showed before
        if (Array.isArray(m)) {
          setMemories(m);
          memoriesHydratedRef.current = true;
        }
      });
      backendGetRoomConfig(coupleId, null).then(r => {
        if (r && typeof r === 'object') setRoomConfig(prev => ({ ...prev, ...r }));
      });
      backendGetVinylAlbums(coupleId, DEFAULT_VINYL_ALBUMS).then(v => {
        if (Array.isArray(v) && v.length > 0) {
          const enhanced = enhanceAlbumsWithDefaults(v);
          setVinylAlbums(enhanced);
          try {
            localStorage.setItem(`lovi_vinyl_shelf_${coupleId}`, JSON.stringify(enhanced));
            localStorage.setItem('lovi_vinyl_shelf_v1', JSON.stringify(enhanced));
          } catch (e) {}
        }
      });
    }
  }, [sessionUser?.id, sessionUser?.email, sessionPartner?.id]);

  const isDemoAccount = Boolean(
    sessionUser && 
    (sessionUser.id === 'alex' || sessionUser.id === 'sam') && 
    (sessionUser.email === 'alex@lovi.app' || sessionUser.email === 'sam@lovi.app')
  );

  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('lovi_theme') || 'default';
  });

  const [activeTab, setActiveTabState] = useState(() => {
    const hash = (typeof window !== 'undefined' ? window.location.hash.replace('#', '') : '');
    const validTabs = ['dashboard', 'world', 'games', 'photobooth', 'memories', 'letters', 'settings'];
    return validTabs.includes(hash) ? hash : 'dashboard';
  });

  const setActiveTab = (tab) => {
    if (typeof window !== 'undefined') {
      window.location.hash = tab;
    }
    setActiveTabState(tab);
  };

  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.replace('#', '');
      const validTabs = ['dashboard', 'world', 'games', 'photobooth', 'memories', 'letters', 'settings'];
      if (validTabs.includes(hash)) {
        setActiveTabState(hash);
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);
  const [isLoFiPlaying, setIsLoFiPlaying] = useState(false);
  const [pokeNotification, setPokeNotification] = useState(null);
  const handledPokeEventsRef = useRef(new Set());
  const partnerLastSeenLocalRef = useRef(
    sessionPartner?.lastActive ? (typeof sessionPartner.lastActive === 'number' ? sessionPartner.lastActive : new Date(sessionPartner.lastActive).getTime()) : 0
  );
  const currentUserRef = useRef(currentUser);
  useEffect(() => {
    currentUserRef.current = currentUser;
  }, [currentUser]);
  const [memories, setMemories] = useState(() => {
    try {
      const savedUser = JSON.parse(localStorage.getItem('lovi_user') || '{}');
      const cid = savedUser.coupleId || savedUser.couple_id;
      if (cid) {
        const scoped = getItemSync(`lovi_memories_${cid}`) || localStorage.getItem(`lovi_memories_${cid}`);
        const parsed = typeof scoped === 'string' ? JSON.parse(scoped) : scoped;
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {}
    return isDemoAccount ? INITIAL_MEMORIES : [];
  });
  const memoriesHydratedRef = useRef(false);
  const isRemoteMemoriesUpdateRef = useRef(false);
  const lastSavedMemoriesHashRef = useRef('');
  useEffect(() => {
    if (memories && memories.length > 0) {
      memoriesHydratedRef.current = true;
    }
  }, [memories]);

  // Asynchronous IndexedDB fallback hydration for large memories
  useEffect(() => {
    async function hydrateMemoriesFromStorage() {
      try {
        const savedUser = JSON.parse(localStorage.getItem('lovi_user') || '{}');
        const cid = savedUser?.coupleId || savedUser?.couple_id;
        const rawDel = localStorage.getItem('lovi_deleted_memories') || '[]';
        const deletedIds = JSON.parse(rawDel);
        const filterDel = (list) => Array.isArray(list) ? list.filter(m => m && !deletedIds.includes(String(m.id))) : [];

        if (cid) {
          const fromIdbCouple = await getItemAsync(`lovi_memories_${cid}`);
          const validCouple = filterDel(fromIdbCouple);
          if (validCouple.length > 0) {
            setMemories(validCouple);
            memoriesHydratedRef.current = true;
            return;
          }
        }
        // No device-wide fallback: it could hold another account's photos
      } catch (e) {}
    }
    hydrateMemoriesFromStorage();
  }, []);
  const lettersHydratedRef = useRef(false);
  const [letters, setLetters] = useState(() => {
    let saved = null;
    try {
      const u = localStorage.getItem('lovi_user');
      const coupleId = u ? (JSON.parse(u)?.coupleId || JSON.parse(u)?.couple_id) : null;
      if (coupleId) {
        saved = localStorage.getItem(`lovi_letters_${coupleId}`);
      }
    } catch (e) {}
    if (!saved) {
      try { saved = localStorage.getItem('lovi_letters'); } catch (e) {}
    }
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch (e) {}
    }
    return isDemoAccount ? INITIAL_LETTERS : [];
  });
  useEffect(() => {
    if (letters && letters.length > 0) {
      lettersHydratedRef.current = true;
    }
  }, []);
  const [stickyNotes, setStickyNotes] = useState(() => {
    const saved = localStorage.getItem('lovi_sticky_notes');
    if (saved) {
      try { 
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return deduplicateStickyNotes(parsed);
      } catch (e) {}
    }
    return isDemoAccount ? INITIAL_STICKY_NOTES : [];
  });
  const [capsules, setCapsules] = useState([]);
  const [photoboothStills, setPhotoboothStills] = useState(() => {
    const saved = localStorage.getItem('lovi_photobooth_stills');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) {}
    }
    return [];
  });
  const [events, setEvents] = useState(() => {
    const saved = localStorage.getItem('lovi_events');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) {}
    }
    return isDemoAccount ? INITIAL_EVENTS : [];
  });

  const [isWatchTogetherOpen, setIsWatchTogetherOpen] = useState(false);
  const openWatchTogether = () => setIsWatchTogetherOpen(true);
  const closeWatchTogether = () => setIsWatchTogetherOpen(false);

  const pairWithPartner = async (codeOrEmail) => {
    const result = await backendPairWithCode(currentUser?.id, codeOrEmail);
    const coupleId = result?.id || result?.couple?.id;
    const coupleCode = result?.code || result?.couple?.code;
    const partnerData = result?.partner;

    const updatedUser = {
      ...currentUser,
      coupleId: coupleId || currentUser?.coupleId,
      coupleCode: coupleCode || currentUser?.coupleCode,
      partnerId: partnerData?.id || currentUser?.partnerId,
      isUnpaired: null
    };
    setCurrentUser(updatedUser);
    localStorage.setItem('lovi_user', JSON.stringify(updatedUser));

    let partnerObj = partnerData;
    if (!partnerObj) {
      partnerObj = await backendGetPartner(updatedUser);
    }
    if (partnerObj) {
      const formatted = formatPartner(partnerObj, true);
      setPartner(formatted);
      localStorage.setItem('lovi_partner', JSON.stringify(formatted));
    }
    localStorage.removeItem('lovi_skip_pairing');
    try {
      broadcastLiveEvent('PARTNER_PAIRED', { coupleId, pairedBy: currentUser.name });
    } catch (e) {}
    return result;
  };

  const unpairPartner = async () => {
    try {
      await backendUnpairPartner(currentUser?.id);
    } catch (e) {
      console.warn('Unpair partner note:', e);
    }
    setCurrentUser(prev => ({
      ...prev,
      coupleId: null,
      partnerId: null,
      isPaired: false
    }));
    setPartner(INITIAL_PARTNER);
  };

  const [dailyCheckIn, setDailyCheckIn] = useState(() => ({
    userAnswer: '',
    userMood: 'cozy',
    hasAnswered: false,
    partnerAnswer: isDemoAccount ? "Watching the quiet rain in Shibuya, holding the matcha mug and thinking about your morning coffee." : "",
    partnerMood: isDemoAccount ? 'peaceful' : '',
    prompt: 'What is a cozy little detail from your day that you want to share with me?'
  }));

  const distanceKm = React.useMemo(() => {
    if (currentUser.latitude && currentUser.longitude && partner.latitude && partner.longitude) {
      return calculateDistanceKm(
        currentUser.latitude,
        currentUser.longitude,
        partner.latitude,
        partner.longitude
      );
    }
    return 7580;
  }, [currentUser.latitude, currentUser.longitude, partner.latitude, partner.longitude]);

  // Couple Milestones (Birthdays & Anniversary)
  const [milestones, setMilestones] = useState(() => {
    const userAnniv = sessionUser?.anniversaryDate || sessionUser?.anniversary_date || '';
    const partnerAnniv = sessionPartner?.anniversaryDate || sessionPartner?.anniversary_date || '';
    const resolvedAnniv = userAnniv || partnerAnniv || '';
    const resolvedUserBday = sessionUser?.birthday || '';
    const resolvedPartnerBday = sessionPartner?.birthday || '';

    try {
      const saved = localStorage.getItem('lovi_milestones');
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          userBirthday: parsed.userBirthday || resolvedUserBday,
          anniversaryDate: parsed.anniversaryDate || resolvedAnniv,
          partnerBirthday: parsed.partnerBirthday || resolvedPartnerBday,
          autoAddToReminders: parsed.autoAddToReminders !== false,
        };
      }
    } catch {}

    const isDemo = sessionUser?.id === 'alex-123' || sessionUser?.id === 'sam-456' || sessionUser?.id === 'alex' || sessionUser?.id === 'sam';
    if (isDemo) {
      return DEFAULT_MILESTONES;
    }

    return {
      userBirthday: resolvedUserBday,
      anniversaryDate: resolvedAnniv,
      partnerBirthday: resolvedPartnerBday,
      autoAddToReminders: true,
    };
  });

  // Keep milestones live and synchronized between couple
  useEffect(() => {
    const partnerBday = partner?.birthday || sessionPartner?.birthday || '';
    const partnerAnniv = partner?.anniversaryDate || sessionPartner?.anniversaryDate || '';
    const userAnniv = currentUser?.anniversaryDate || sessionUser?.anniversaryDate || '';
    const userBday = currentUser?.birthday || sessionUser?.birthday || '';
    const bestAnniv = userAnniv || partnerAnniv;

    setMilestones(prev => {
      let changed = false;
      const next = { ...prev };

      // Adopt partner's or user's best anniversary
      if (bestAnniv && (!next.anniversaryDate || (partnerAnniv && next.anniversaryDate !== partnerAnniv && !userAnniv))) {
        next.anniversaryDate = bestAnniv;
        changed = true;
      }
      // Adopt partner's birthday from partner profile
      if (partnerBday && next.partnerBirthday !== partnerBday) {
        next.partnerBirthday = partnerBday;
        changed = true;
      }
      // Adopt user's own birthday from profile if missing
      if (userBday && !next.userBirthday) {
        next.userBirthday = userBday;
        changed = true;
      }

      if (changed) {
        try {
          localStorage.setItem('lovi_milestones', JSON.stringify(next));
        } catch (e) {}
        return next;
      }
      return prev;
    });
  }, [
    partner?.birthday,
    partner?.anniversaryDate,
    currentUser?.anniversaryDate,
    currentUser?.birthday,
    sessionPartner?.birthday,
    sessionPartner?.anniversaryDate
  ]);

  // Calculate actual dynamic days together based on anniversary date
  const daysTogether = React.useMemo(() => {
    return getDaysTogether(milestones.anniversaryDate);
  }, [milestones.anniversaryDate]);

  const updateMilestones = (newValues) => {
    // Saved and sent out here, not inside the state updater: React may run that twice, or in the middle of drawing
    const next = { ...milestones, ...newValues };
    setMilestones(next);
    try {
      localStorage.setItem('lovi_milestones', JSON.stringify(next));
    } catch (e) {}

    const coupleId = currentUser?.coupleId || currentUser?.couple_id || partner?.coupleId || partner?.couple_id;

    if (currentUser?.id) {
      backendUpdateUserProfile(currentUser.id, {
        birthday: next.userBirthday,
        anniversaryDate: next.anniversaryDate,
        partnerBirthday: next.partnerBirthday,
        coupleId: coupleId
      }).catch(err => console.warn('Could not sync milestones to profile:', err));

      setCurrentUser(u => u ? { ...u, birthday: next.userBirthday, anniversaryDate: next.anniversaryDate } : u);
    }

    // Synchronize anniversary to couple document & broadcast to partner
    if (next.anniversaryDate) {
      if (coupleId) {
        backendUpdateCouple(coupleId, { anniversaryDate: next.anniversaryDate })
          .catch(err => console.warn('Could not sync anniversaryDate to couple doc:', err));
      }
      broadcastLiveEvent('ANNIVERSARY_SYNC', {
        anniversaryDate: next.anniversaryDate,
        coupleId: coupleId,
        updatedBy: currentUser?.id
      }).catch(() => {});
    }

    if (next.partnerBirthday || next.anniversaryDate) {
      setPartner(p => p ? { 
        ...p, 
        birthday: next.partnerBirthday || p.birthday, 
        anniversaryDate: next.anniversaryDate || p.anniversaryDate 
      } : p);
    }
  };

  // Automatically remember & sync birthdays and anniversary into home reminders
  useEffect(() => {
    if (!milestones.autoAddToReminders) return;

    setEvents(prevEvents => {
      const nonMilestoneEvents = (prevEvents || []).filter(e => !isMilestoneEvent(e));
      
      const userBdayNext = getNextOccurrenceDate(milestones.userBirthday);
      const partnerBdayNext = getNextOccurrenceDate(milestones.partnerBirthday);
      const anniversaryNext = getNextOccurrenceDate(milestones.anniversaryDate);

      const autoMilestones = [];

      if (userBdayNext) {
        autoMilestones.push({
          id: 'milestone-birthday-user',
          title: `${currentUser.name}'s Birthday 🎂`,
          date: userBdayNext,
          time: '00:00',
          category: 'birthday',
          note: `Celebrating ${currentUser.name}'s birthday! Make a wish ✨`,
          createdBy: 'System (Auto)',
          isMilestone: true,
        });
      }

      if (partnerBdayNext && partner?.isPaired !== false) {
        autoMilestones.push({
          id: 'milestone-birthday-partner',
          title: `${partner.name}'s Birthday 🎁`,
          date: partnerBdayNext,
          time: '00:00',
          category: 'birthday',
          note: `Celebrate ${partner.name}'s birthday with love, cards, and warm surprises 🎉`,
          createdBy: 'System (Auto)',
          isMilestone: true,
        });
      }

      if (anniversaryNext) {
        const years = getNextAnniversaryOrdinal(milestones.anniversaryDate, anniversaryNext);
        autoMilestones.push({
          id: 'milestone-anniversary',
          title: `Our ${years > 0 ? `${years} Year ` : ''}Anniversary 💖`,
          date: anniversaryNext,
          time: '00:00',
          category: 'anniversary',
          note: `Celebrating our special love journey! Together ${daysTogether} days and counting 💕`,
          createdBy: 'System (Auto)',
          isMilestone: true,
        });
      }

      return [...nonMilestoneEvents, ...autoMilestones];
    });
  }, [milestones, currentUser.name, partner.name, daysTogether]);

  // Shared Couple Reunion Time & Meeting Destination State
  const [reunionConfig, setReunionConfig] = useState(() => {
    try {
      const savedUser = JSON.parse(localStorage.getItem('lovi_user') || '{}');
      const cId = savedUser?.coupleId || savedUser?.couple_id;
      const scoped = cId ? localStorage.getItem(`lovi_reunion_${cId}`) : null;
      if (scoped) return JSON.parse(scoped);
      const saved = localStorage.getItem('lovi_reunion_widget_config');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return {
      reunionTitle: 'Next Time We Meet',
      reunionCity: 'Tokyo, Japan',
      reunionDate: (() => {
        const d = new Date();
        d.setDate(d.getDate() + 18);
        return d.toISOString().split('T')[0];
      })(),
      reunionTime: '18:00',
      theme: 'glass',
      layout: 'medium',
      showClock: true,
      showCountdown: true,
      showHourDiff: true,
      clockTarget: 'partner',
      secondHandMode: 'smooth',
      enableTickSound: false
    };
  });

  // Shared Couple Vinyl Record Shelf (Album Rail) State
  const [vinylAlbums, setVinylAlbums] = useState(() => {
    try {
      const cId = resolveActiveCoupleId();
      if (cId && cId !== 'default') {
        const scoped = localStorage.getItem(`lovi_vinyl_shelf_${cId}`);
        if (scoped) {
          const parsed = JSON.parse(scoped);
          if (Array.isArray(parsed) && parsed.length > 0) return enhanceAlbumsWithDefaults(parsed);
        }
      }
      const globalSaved = localStorage.getItem('lovi_vinyl_shelf_v1');
      if (globalSaved) {
        const parsed = JSON.parse(globalSaved);
        if (Array.isArray(parsed) && parsed.length > 0) return enhanceAlbumsWithDefaults(parsed);
      }
    } catch (e) {}
    return DEFAULT_VINYL_ALBUMS;
  });

  const [nextMeetupDays, setNextMeetupDays] = useState(() => {
    try {
      const savedUser = JSON.parse(localStorage.getItem('lovi_user') || '{}');
      const cId = savedUser?.coupleId || savedUser?.couple_id;
      const scoped = cId ? localStorage.getItem(`lovi_reunion_${cId}`) : null;
      const raw = scoped || localStorage.getItem('lovi_reunion_widget_config');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.reunionDate) {
          const rDate = new Date(`${parsed.reunionDate}T${parsed.reunionTime || '00:00'}`);
          const diff = Math.max(0, Math.ceil((rDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24)));
          if (!isNaN(diff)) return diff;
        }
      }
    } catch (e) {}
    return 18;
  });

  const updateReunionConfig = (newConfig) => {
    setReunionConfig(prev => {
      const merged = { ...prev, ...newConfig };
      try {
        localStorage.setItem('lovi_reunion_widget_config', JSON.stringify(merged));
        const cId = currentUser?.coupleId || currentUser?.couple_id || partner?.coupleId || partner?.couple_id;
        if (cId) localStorage.setItem(`lovi_reunion_${cId}`, JSON.stringify(merged));
      } catch (e) {}
      return merged;
    });

    if (newConfig.reunionDate) {
      const rDate = new Date(`${newConfig.reunionDate}T${newConfig.reunionTime || '00:00'}`);
      const diffDays = Math.max(0, Math.ceil((rDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24)));
      if (!isNaN(diffDays)) setNextMeetupDays(diffDays);
    }

    const coupleId = currentUser?.coupleId || currentUser?.couple_id || partner?.coupleId || partner?.couple_id || (() => {
      try {
        const saved = JSON.parse(localStorage.getItem('lovi_user') || '{}');
        return saved.coupleId || saved.couple_id || localStorage.getItem('lovi_couple_id');
      } catch { return null; }
    })();

    if (coupleId) {
      backendSaveReunionConfig(coupleId, newConfig).catch(() => {});
      backendUpdateCouple(coupleId, {
        reunionConfig: newConfig,
        reunionDate: newConfig.reunionDate,
        reunionCity: newConfig.reunionCity,
        reunionTime: newConfig.reunionTime,
        reunionTitle: newConfig.reunionTitle,
        updatedAt: Date.now()
      }).catch(() => {});
      broadcastLiveEvent('REUNION_CONFIG_UPDATE', { ...newConfig, coupleId });
    }
  };

  const updateVinylAlbums = (newAlbums, actionType = 'UPDATE', songTitle = '') => {
    const enhanced = enhanceAlbumsWithDefaults(newAlbums);
    setVinylAlbums(enhanced);
    const coupleId = resolveActiveCoupleId(currentUser, partner);

    try {
      localStorage.setItem(`lovi_vinyl_shelf_${coupleId}`, JSON.stringify(enhanced));
      localStorage.setItem('lovi_vinyl_shelf_v1', JSON.stringify(enhanced));
    } catch (e) {}

    backendSaveVinylAlbums(coupleId, enhanced, vinylAlbums).catch(err => console.warn('[Vinyl Sync Save]', err));

    broadcastLiveEvent('VINYL_ALBUMS_UPDATE', {
      albums: enhanced,
      coupleId,
      actionType,
      songTitle,
      fromName: currentUser?.name || 'Your partner',
      fromId: currentUser?.id || currentUser?.uid
    });

    if (actionType === 'ADD' && partner?.id) {
      notifyPartner('song');
    }
  };

  const updateUserLocation = ({ city, latitude, longitude, timezoneOffset, timeZone }) => {
    const prev = currentUser;
    const targetCity = city || prev.city;
    const targetTz = timeZone || resolveIANATimezone(targetCity);
    const effectiveOffset = getDSTAwareOffset(
      typeof timezoneOffset === 'number' ? timezoneOffset : prev.timezoneOffset,
      targetCity,
      new Date(),
      targetTz
    );
    const updated = {
      ...prev,
      city: targetCity,
      timeZone: targetTz,
      latitude: latitude || prev.latitude,
      longitude: longitude || prev.longitude,
      timezoneOffset: effectiveOffset,
    };
    try {
      localStorage.setItem('lovi_user', JSON.stringify(updated));
    } catch (e) {}

    setCurrentUser(u => ({ ...u, city: updated.city, timeZone: updated.timeZone, latitude: updated.latitude, longitude: updated.longitude, timezoneOffset: updated.timezoneOffset }));

    if (prev.id) {
      backendUpdateUserProfile(prev.id, {
        city: updated.city,
        timeZone: updated.timeZone,
        latitude: updated.latitude,
        longitude: updated.longitude,
        timezoneOffset: updated.timezoneOffset
      }).catch(err => console.warn('Could not sync location to backend:', err));
    }

    const coupleId = updated.coupleId || updated.couple_id || partner?.coupleId || partner?.couple_id || (() => {
      try {
        const saved = JSON.parse(localStorage.getItem('lovi_user') || '{}');
        return saved.coupleId || saved.couple_id || localStorage.getItem('lovi_couple_id');
      } catch { return null; }
    })();

    if (coupleId) {
      const isUserA = typeof window !== 'undefined' ? localStorage.getItem('lovi_is_user_a') !== 'false' : true;
      backendUpdateCouple(coupleId, {
        [isUserA ? 'userACity' : 'userBCity']: updated.city,
        [isUserA ? 'userATimezone' : 'userBTimezone']: updated.timeZone,
        [isUserA ? 'userATimezoneOffset' : 'userBTimezoneOffset']: updated.timezoneOffset,
        updatedAt: Date.now()
      }).catch(() => {});
      broadcastLiveEvent('PARTNER_LOCATION_UPDATE', {
        userId: updated.id || updated.uid,
        coupleId,
        city: updated.city,
        timeZone: updated.timeZone,
        timezoneOffset: updated.timezoneOffset
      });
    }
  };

  // Custom theme palette state
  const [customTheme, setCustomTheme] = useState(() => {
    const saved = localStorage.getItem('lovi_custom_theme');
    return saved ? JSON.parse(saved) : {
      primary: '#A8B9A0',
      secondary: '#34445C',
      bg: '#F5F3EE',
      card: '#FFFFFF',
      text: '#292E28',
    };
  });

  const updateCustomTheme = (newValues) => {
    setCustomTheme(prev => {
      const next = { ...prev, ...newValues };
      localStorage.setItem('lovi_custom_theme', JSON.stringify(next));
      return next;
    });
    setTheme('custom');
  };

  const resetTheme = () => {
    setTheme('default');
    clearCustomTheme();
  };

  // 3D Room places and customization state
  const [roomConfig, setRoomConfig] = useState(() => {
    const saved = localStorage.getItem('lovi_room_config');
    const defaults = {
      placeId: 'cabin',
      placeName: 'Vancouver Pine Cabin',
      wallColor: '#C9A683',
      floorColor: '#BCA084',
      sofaColor: '#CE7E60',
      rugColor: '#F2ECE2',
      hasFairyLights: true,
      hasFireplace: true,
      plantType: 'monstera', // 'monstera' | 'bonsai' | 'lavender' | 'bougainvillea' | 'cactus'
      hasPictureFrame: true,
      frameArt: 'photo', // 'photo' | 'heart' | 'constellation' | 'botanical'
      decorations: [
        { id: 'dec-guitar', type: 'guitar', name: 'Acoustic Lo-Fi Guitar', x: -2.6, z: -0.4, rotation: 0.3 },
        { id: 'dec-cat', type: 'cat_bed', name: 'Sleeping Kitten Cushion', x: 2.2, z: 1.4, rotation: -0.4 },
        { id: 'dec-lamp', type: 'sunset_lamp', name: 'Sunset Projection Lamp', x: 2.7, z: -1.7, rotation: 0 }
      ],
      sharedDecorations: [
        { id: 'dec-shared-woody-buzz', type: 'toy_woody_buzz', name: 'Woody & Buzz Toy Story Pals', x: -0.8, z: 0.9, rotation: 0.2 },
        { id: 'dec-shared-rex', type: 'toy_rex', name: 'Rex the Gentle Dinosaur', x: -2.2, z: 1.6, rotation: 0.5 },
        { id: 'dec-shared-claw', type: 'toy_alien_claw_lamp', name: 'The Claw Neon Arcade Light', x: 2.3, z: -0.8, rotation: 0 },
        { id: 'dec-shared-guitar', type: 'guitar', name: 'Acoustic Lo-Fi Guitar', x: -2.6, z: -0.4, rotation: 0.3 },
        { id: 'dec-shared-cat', type: 'cat_bed', name: 'Sleeping Kitten Cushion', x: 2.2, z: 1.4, rotation: -0.4 }
      ]
    };
    if (!saved) return defaults;
    try {
      const parsed = JSON.parse(saved);
      return { 
        ...defaults, 
        ...parsed, 
        decorations: Array.isArray(parsed.decorations) ? parsed.decorations : defaults.decorations,
        sharedDecorations: Array.isArray(parsed.sharedDecorations) ? parsed.sharedDecorations : defaults.sharedDecorations
      };
    } catch {
      return defaults;
    }
  });

  const updateRoomConfig = (newProps) => {
    setRoomConfig(prev => {
      const next = {
        ...prev,
        ...newProps,
        decorations: Array.isArray(newProps?.decorations) ? newProps.decorations : prev.decorations,
        sharedDecorations: Array.isArray(newProps?.sharedDecorations) ? newProps.sharedDecorations : prev.sharedDecorations
      };
      try {
        localStorage.setItem('lovi_room_config', JSON.stringify(next));
      } catch (e) {}
      return next;
    });
    // Only what changed: the whole room would undo what the other person is changing right now
    backendSaveRoomConfig(currentUser?.coupleId || currentUser?.couple_id || 'default', newProps);
    broadcastLiveEvent('ROOM_UPDATE', newProps);
  };

  // Apply theme to document element
  useEffect(() => {
    if (theme === 'custom') {
      document.documentElement.removeAttribute('data-theme');
      applyCustomTheme(customTheme);
    } else {
      clearCustomTheme();
      document.documentElement.setAttribute('data-theme', theme);
    }
    setItemSafe('lovi_theme', theme);
  }, [theme, customTheme]);

  // Sync state to local storage & backend
  useEffect(() => {
    setItemSafe('lovi_user', currentUser);
  }, [currentUser]);

  useEffect(() => {
    setItemSafe('lovi_partner', partner);
  }, [partner]);

  useEffect(() => {
    const coupleId = currentUser?.coupleId || currentUser?.couple_id;
    if (coupleId) {
      setRealtimeCoupleChannel(coupleId);
    }
  }, [currentUser?.coupleId, currentUser?.couple_id]);

  useEffect(() => {
    const coupleId = currentUser?.coupleId || currentUser?.couple_id || 'default';
    if (!memoriesHydratedRef.current || !Array.isArray(memories) || memories.length === 0) {
      return;
    }
    // Prevent echo loop when this update originated from remote listener
    if (isRemoteMemoriesUpdateRef.current) {
      isRemoteMemoriesUpdateRef.current = false;
      return;
    }
    const currentHash = `${memories.length}_${memories.map(m => (m?.id || '') + (m?.createdAt || '')).join('|')}`;
    if (currentHash === lastSavedMemoriesHashRef.current) {
      return;
    }
    lastSavedMemoriesHashRef.current = currentHash;
    const timer = setTimeout(() => {
      backendSaveMemories(coupleId, memories);
    }, 600);
    return () => clearTimeout(timer);
  }, [memories, currentUser?.coupleId, currentUser?.couple_id]);

  useEffect(() => {
    const coupleId = currentUser?.coupleId || currentUser?.couple_id || 'default';
    backendSavePhotobooth(coupleId, photoboothStills);
  }, [photoboothStills, currentUser?.coupleId, currentUser?.couple_id]);

  useEffect(() => {
    const coupleId = currentUser?.coupleId || currentUser?.couple_id || 'default';
    // Birthdays and the anniversary are worked out on each phone ("my birthday" differs), so they are not shared
    backendSaveEvents(coupleId, events.filter(e => !isMilestoneEvent(e)));
  }, [events, currentUser?.coupleId, currentUser?.couple_id]);

  useEffect(() => {
    const coupleId = currentUser?.coupleId || currentUser?.couple_id || 'default';
    if (!lettersHydratedRef.current && letters.length === 0) {
      return;
    }
    lettersHydratedRef.current = true;
    backendSaveLetters(coupleId, letters);
    try {
      localStorage.setItem('lovi_letters', JSON.stringify(letters));
    } catch (e) {}
  }, [letters, currentUser?.coupleId, currentUser?.couple_id]);

  useEffect(() => {
    const coupleId = currentUser?.coupleId || currentUser?.couple_id || 'default';
    const cleaned = deduplicateStickyNotes(stickyNotes);
    backendSaveStickyNotes(coupleId, cleaned);
    try {
      localStorage.setItem('lovi_sticky_notes', JSON.stringify(cleaned));
    } catch (e) {}
  }, [stickyNotes, currentUser?.coupleId, currentUser?.couple_id]);

  useEffect(() => {
    const coupleId = currentUser?.coupleId || currentUser?.couple_id || 'default';
    backendSaveCapsules(coupleId, capsules);
  }, [capsules, currentUser?.coupleId, currentUser?.couple_id]);

  // The shared lists, live. After the saves above, so what was written before pairing goes along.
  useEffect(() => {
    if (!currentUser?.id) return;
    const coupleId = currentUser?.coupleId || currentUser?.couple_id || 'default';
    const stops = [
      subscribeToSharedList('letters', coupleId, (list) => { lettersHydratedRef.current = true; setLetters(list); }),
      subscribeToSharedList('sticky_notes', coupleId, (list) => setStickyNotes(deduplicateStickyNotes(list))),
      subscribeToSharedList('events', coupleId, (list) => setEvents(prev => [...list.filter(e => !isMilestoneEvent(e)), ...prev.filter(isMilestoneEvent)])),
      subscribeToSharedList('capsules', coupleId, (list) => setCapsules(list.filter(item => !SAMPLE_CAPSULES.includes(item?.id)))),
      subscribeToSharedList('photobooth', coupleId, setPhotoboothStills)
    ];
    return () => stops.forEach(stop => stop());
  }, [currentUser?.id, currentUser?.coupleId, currentUser?.couple_id]);

  // Phone Lock/Unlock & Tab Focus auto-synchronization
  // When phone is unlocked or app is brought to foreground, refresh shared state
  useEffect(() => {
    const handleSyncOnWake = () => {
      if (document.visibilityState === 'visible') {
        console.log('[Lovi Sync] Phone unlocked or app focused - synchronizing latest couple data...');
        try {
          const savedPartner = localStorage.getItem('lovi_partner');
          if (savedPartner) setPartner(JSON.parse(savedPartner));


          const savedEvents = localStorage.getItem('lovi_events');
          if (savedEvents) setEvents(JSON.parse(savedEvents));

          const coupleId = currentUser?.coupleId || currentUser?.couple_id;
          const savedLetters = (coupleId && localStorage.getItem(`lovi_letters_${coupleId}`)) || localStorage.getItem('lovi_letters');
          if (savedLetters) {
            const parsed = JSON.parse(savedLetters);
            if (Array.isArray(parsed) && parsed.length > 0) {
              setLetters(parsed);
              lettersHydratedRef.current = true;
            }
          }

          const savedNotes = localStorage.getItem('lovi_sticky_notes');
          if (savedNotes) setStickyNotes(deduplicateStickyNotes(JSON.parse(savedNotes)));

          const savedRoom = localStorage.getItem('lovi_room_config');
          if (savedRoom) setRoomConfig(JSON.parse(savedRoom));

          const cId = currentUser?.coupleId || currentUser?.couple_id;
          const savedAlbums = localStorage.getItem(cId ? `lovi_vinyl_shelf_${cId}` : 'lovi_vinyl_shelf_v1');
          if (savedAlbums) {
            const parsed = JSON.parse(savedAlbums);
            if (Array.isArray(parsed) && parsed.length > 0) setVinylAlbums(enhanceAlbumsWithDefaults(parsed));
          }
        } catch (e) {
          console.warn('[Lovi Sync] Error during wake synchronization:', e);
        }
      }
    };

    document.addEventListener('visibilitychange', handleSyncOnWake);
    window.addEventListener('focus', handleSyncOnWake);
    return () => {
      document.removeEventListener('visibilitychange', handleSyncOnWake);
      window.removeEventListener('focus', handleSyncOnWake);
    };
  }, []);

  // Add event shared between both partners
  const addEvent = (eventData) => {
    playCelebrateSound();
    const newEvent = {
      id: 'evt-' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      createdBy: currentUser.name,
      ...eventData,
    };
    setEvents(prev => [...prev, newEvent]);
    broadcastLiveEvent('EVENT_ADDED', newEvent);
    
    if (partner?.id) {
      notifyPartner('date');
    }

    return newEvent;
  };

  // Delete event
  const deleteEvent = (eventId) => {
    playPokeSound();
    setEvents(prev => prev.filter(e => e.id !== eventId));
    deleteFromSharedList('events', currentUser?.coupleId || currentUser?.couple_id || 'default', eventId);
  };

  // Real-time synchronization across partner devices / tabs + Lock-Screen Push Alerts
  useEffect(() => {
    const coupleId = resolveActiveCoupleId(currentUser, partner);
    const channels = [];
    if (coupleId && coupleId !== 'default') {
      channels.push(`couple_${coupleId}`);
    }
    const unsubscribe = subscribeToLiveEvents(channels, (event) => {
      if (!event?.type) return;

      if (event.type === 'POKE') {
        const payload = event.payload || event;
        const fromId = payload.fromId || payload.userId || event.fromId || event.userId;
        const myUid = currentUser?.id || currentUser?.uid;
        const isFromSelf = Boolean(
          (fromId && String(fromId).trim() === String(myUid).trim()) ||
          (payload.from && payload.from === currentUser?.name)
        );
        if (isFromSelf) return;

        const pokeKey = `${payload.pokeId || event.pokeId || ''}_${fromId || ''}_${payload.timestamp || event.timestamp || ''}`;
        if (pokeKey && handledPokeEventsRef.current.has(pokeKey)) return;
        if (pokeKey) {
          handledPokeEventsRef.current.add(pokeKey);
          if (handledPokeEventsRef.current.size > 100) {
            const first = handledPokeEventsRef.current.values().next().value;
            handledPokeEventsRef.current.delete(first);
          }
        }

        partnerLastSeenLocalRef.current = Date.now();
        setIsPartnerOnline(true);
        playPokeSound();
        const fromName = payload.from || event.from || partner.name;
        setPokeNotification({
          message: `${fromName} sent you a warm hug! ✨`,
          timestamp: Date.now()
        });

        alertHere('hug', fromName);

        setTimeout(() => setPokeNotification(null), 6000);
      } else if (event.type === 'PHOTOBOOTH_INVITE') {
        const payload = event.payload || event;
        const fromId = payload.fromUserId || payload.userId || event.fromUserId || event.userId;
        const myUid = currentUser?.id || currentUser?.uid;
        const isFromSelf = Boolean(
          (fromId && String(fromId).trim() === String(myUid).trim()) ||
          (payload.fromName && payload.fromName === currentUser?.name)
        );
        if (isFromSelf) return;

        playPokeSound();
        const fromName = payload.fromName || event.fromName || partner.name;
        setPokeNotification({
          message: `📸 ${fromName} is in the Photobooth Studio! Tap to join!`,
          timestamp: Date.now()
        });

        alertHere('booth', fromName);

        setTimeout(() => setPokeNotification(null), 8000);
      } else if (event.type === 'ANNIVERSARY_SYNC') {
        const payload = event.payload || event;
        const newAnniv = payload.anniversaryDate || event.anniversaryDate;
        if (newAnniv) {
          setMilestones(prev => {
            if (prev.anniversaryDate === newAnniv) return prev;
            const next = { ...prev, anniversaryDate: newAnniv };
            try { localStorage.setItem('lovi_milestones', JSON.stringify(next)); } catch (e) {}
            return next;
          });
          setCurrentUser(u => {
            if (!u || u.anniversaryDate === newAnniv) return u;
            const next = { ...u, anniversaryDate: newAnniv };
            try { localStorage.setItem('lovi_user', JSON.stringify(next)); } catch (e) {}
            return next;
          });
          setPartner(p => {
            if (!p || p.anniversaryDate === newAnniv) return p;
            const next = { ...p, anniversaryDate: newAnniv };
            try { localStorage.setItem('lovi_partner', JSON.stringify(next)); } catch (e) {}
            return next;
          });
        }
      } else if (event.type === 'NEW_LETTER') {
        const letter = event.payload || event;
        if (letter && (letter.title || letter.content)) {
          const senderId = letter.senderId || event.senderId || event.userId;
          const sender = letter.sender || event.sender;
          const isFromSelf = (senderId && senderId === currentUser.id) || (sender && sender === currentUser.name);

          if (!isFromSelf) {
            // Only the alert: the letter itself comes with the shared list. Adding it here sent it back, which undid a quick delete
            playCelebrateSound();
            alertHere('letter', sender || partner.name);
          }
        }
      } else if (event.type === 'PHOTOBOOTH_SAVED') {
        playCelebrateSound();
        if (event.payload?.memory) {
          const newMem = event.payload.memory;
          memoriesHydratedRef.current = true;
          setMemories(prev => {
            const updated = [newMem, ...prev.filter(m => m.id !== newMem.id)];
            const coupleId = currentUser?.coupleId || currentUser?.couple_id || 'default';
            try {
              setItemSafe(`lovi_memories_${coupleId}`, updated);
              setItemSafe('lovi_memories', updated);
            } catch (e) {}
            return updated;
          });
          const fromName = event.payload?.fromName || partner.name;
          alertHere('photo', fromName);
        }
      } else if (event.type === 'MEMORY_ADDED') {
        const payload = event.payload || event;
        const newMem = payload.memory || payload;
        if (newMem && newMem.id) {
          const fromId = payload.fromUserId || payload.userId || event.userId;
          const myUid = currentUser?.id || currentUser?.uid;
          const isFromSelf = Boolean(
            (fromId && String(fromId).trim() === String(myUid).trim()) ||
            (payload.fromName && payload.fromName === currentUser?.name)
          );
          if (!isFromSelf) {
            memoriesHydratedRef.current = true;
            setMemories(prev => {
              if (prev.some(m => m.id === newMem.id)) return prev;
              const updated = [newMem, ...prev];
              const coupleId = currentUser?.coupleId || currentUser?.couple_id || 'default';
              try {
                setItemSafe(`lovi_memories_${coupleId}`, updated);
                setItemSafe('lovi_memories', updated);
              } catch (e) {}
              return updated;
            });
            playCelebrateSound();
            const fromName = payload.fromName || partner.name;
            alertHere(newMem.category === 'Photobooth' ? 'photo' : 'memory', fromName);
          }
        }
      } else if (event.type === 'MEMORY_DELETED') {
        const payload = event.payload || event;
        const memoryId = payload.memoryId || event.memoryId;
        if (memoryId) {
          const fromId = payload.fromUserId || payload.userId || event.userId;
          const myUid = currentUser?.id || currentUser?.uid;
          const isFromSelf = Boolean(
            (fromId && String(fromId).trim() === String(myUid).trim()) ||
            (payload.fromName && payload.fromName === currentUser?.name)
          );
          if (!isFromSelf) {
            memoriesHydratedRef.current = true;
            setMemories(prev => {
              const updated = prev.filter(m => m.id !== memoryId);
              const coupleId = currentUser?.coupleId || currentUser?.couple_id || 'default';
              try {
                setItemSafe(`lovi_memories_${coupleId}`, updated);
                setItemSafe('lovi_memories', updated);
              } catch (e) {}
              return updated;
            });
          }
        }
      } else if (event.type === 'STICKY_NOTE') {
        const note = event.payload || event;
        if (note && note.text) {
          const senderId = note.senderId || event.senderId || event.userId;
          const author = note.author || event.author;
          const isFromSelf = (senderId && senderId === currentUser.id) || (author && author === currentUser.name);

          if (!isFromSelf) {
            playCelebrateSound();
            alertHere('note', author || partner.name);
          }
        }
      } else if (event.type === 'EVENT_ADDED') {
        const ev = event.payload || event;
        if (ev && ev.title) {
          const creatorId = ev.createdByUserId || event.userId;
          const creator = ev.createdBy || event.creator;
          const isFromSelf = (creatorId && creatorId === currentUser.id) || (creator && creator === currentUser.name);

          if (!isFromSelf) {
            alertHere('date', creator || partner.name);
          }
        }
      } else if (event.type === 'ACTIVITY_UPDATE') {
        const payload = event.payload || event;
        const senderId = payload.userId || payload.userUid || event.userId;
        const isFromSelf = Boolean(
          (senderId && (senderId === currentUser?.id || senderId === currentUser?.uid)) ||
          (payload.userUid && (payload.userUid === currentUser?.uid || payload.userUid === currentUser?.id)) ||
          (payload.userEmail && currentUser?.email && payload.userEmail.toLowerCase() === currentUser.email.toLowerCase())
        );

        if (!isFromSelf && (payload.activity || event.payload?.activity)) {
          const act = payload.activity || event.payload?.activity;
          partnerLastSeenLocalRef.current = Date.now();
          setIsPartnerOnline(true);
          if (payload.target === 'partner' || payload.forPartner) {
            // Partner selected activity for me
            setCurrentUser(prev => {
              const updatedUser = { ...prev, currentActivity: act };
              try { localStorage.setItem('lovi_user', JSON.stringify(updatedUser)); } catch (e) {}
              return updatedUser;
            });
          } else {
            // Partner selected activity for themselves
            setPartner(prev => {
              const nextPartner = { ...prev, currentActivity: act, lastActive: Date.now() };
              try { localStorage.setItem('lovi_partner', JSON.stringify(nextPartner)); } catch (e) {}
              return nextPartner;
            });
          }
        }
      } else if (event.type === 'AVATAR_UPDATE') {
        const payload = event.payload || event;
        const senderId = payload.senderId || payload.userId || payload.userUid || event.userId;
        const senderEmail = payload.senderEmail || payload.userEmail || event.userEmail;
        const newAvatar = payload.avatar;

        if (newAvatar) {
          const myUid = currentUser?.id || currentUser?.uid;
          const myUidStr = String(myUid || '').trim().toLowerCase();
          const senderIdStr = String(senderId || '').trim().toLowerCase();
          const myEmailStr = String(currentUser?.email || '').trim().toLowerCase();
          const senderEmailStr = String(senderEmail || '').trim().toLowerCase();

          const isFromSelf = Boolean(
            (senderIdStr && myUidStr && senderIdStr === myUidStr) ||
            (senderEmailStr && myEmailStr && senderEmailStr === myEmailStr) ||
            (payload.userUid && myUidStr && String(payload.userUid).trim().toLowerCase() === myUidStr)
          );

          // If this event was broadcast by current user (or another tab of current user):
          if (isFromSelf) {
            setCurrentUser(prev => {
              const nextAvatar = { ...prev.avatar, ...newAvatar };
              const updated = { ...prev, avatar: nextAvatar };
              try {
                localStorage.setItem('lovi_user', JSON.stringify(updated));
              } catch (e) {}
              return updated;
            });
            // Crucial: DO NOT overwrite partner with own avatar!
            return;
          }

          // Otherwise, this update came from partner! Update partner's avatar
          setPartner(prev => {
            const safeNewAvatar = normalizePartnerAvatar({ avatar: newAvatar });
            const nextAvatar = { ...prev.avatar, ...safeNewAvatar, isCustomized: true, updatedAt: Date.now() };
            const nextPartner = {
              ...prev,
              avatar: nextAvatar
            };
            try {
              localStorage.setItem('lovi_partner', JSON.stringify(nextPartner));
            } catch (e) {}
            return nextPartner;
          });
          setIsPartnerOnline(true);
        }
      } else if (event.type === 'MOOD_UPDATE') {
        const payload = event.payload || event;
        const senderId = payload.userId || payload.userUid || event.userId;
        const newMood = payload.mood;
        if (newMood) {
          const isFromSelf = Boolean(
            (senderId && (senderId === currentUser?.id || senderId === currentUser?.uid)) ||
            (payload.userUid && (payload.userUid === currentUser?.uid || payload.userUid === currentUser?.id)) ||
            (payload.userEmail && currentUser?.email && payload.userEmail.toLowerCase() === currentUser.email.toLowerCase())
          );

          if (isFromSelf) {
            setCurrentUser(prev => {
              const updatedUser = {
                ...prev,
                currentMood: newMood,
                moodUpdatedAt: payload.updatedAt || Date.now(),
                lastActive: Date.now()
              };
              try { localStorage.setItem('lovi_user', JSON.stringify(updatedUser)); } catch (e) {}
              return updatedUser;
            });
          } else {
            setPartner(prev => {
              const nextPartner = {
                ...prev,
                currentMood: newMood,
                moodUpdatedAt: payload.updatedAt || Date.now(),
                lastActive: Date.now()
              };
              try {
                localStorage.setItem('lovi_partner', JSON.stringify(nextPartner));
              } catch (e) {}
              return nextPartner;
            });
            setIsPartnerOnline(true);
          }
        }
      } else if (event.type === 'HEARTBEAT') {
        const payload = event.payload || event;
        const senderId = payload.userId || payload.userUid || event.userId;
        const isFromSelf = Boolean(
          (senderId && (senderId === currentUser?.id || senderId === currentUser?.uid)) ||
          (payload.userUid && (payload.userUid === currentUser?.uid || payload.userUid === currentUser?.id)) ||
          (payload.userEmail && currentUser?.email && payload.userEmail.toLowerCase() === currentUser.email.toLowerCase())
        );

        if (!isFromSelf) {
          partnerLastSeenLocalRef.current = Date.now();
          setIsPartnerOnline(true);
          setPartner(prev => {
            const nextPartner = {
              ...prev,
              lastActive: Date.now(), // Use local receipt timestamp to eliminate cross-device clock skew
              ...(payload.mood ? { currentMood: payload.mood } : {})
            };
            try {
              localStorage.setItem('lovi_partner', JSON.stringify(nextPartner));
            } catch (e) {}
            return nextPartner;
          });
        }
      } else if (event.type === 'USER_OFFLINE') {
        const payload = event.payload || event;
        const senderId = payload.userId || payload.userUid || event.userId;
        const isFromSelf = Boolean(
          (senderId && (senderId === currentUser?.id || senderId === currentUser?.uid)) ||
          (payload.userUid && (payload.userUid === currentUser?.uid || payload.userUid === currentUser?.id)) ||
          (payload.userEmail && currentUser?.email && payload.userEmail.toLowerCase() === currentUser.email.toLowerCase())
        );

        if (!isFromSelf) {
          partnerLastSeenLocalRef.current = 0;
          setIsPartnerOnline(false);
          setPartner(prev => {
            const nextPartner = {
              ...prev,
              lastActive: payload.lastActive || Date.now()
            };
            try {
              localStorage.setItem('lovi_partner', JSON.stringify(nextPartner));
            } catch (e) {}
            return nextPartner;
          });
        }
      } else if (event.type === 'ROOM_UPDATE') {
        if (event.payload) {
          setRoomConfig(prev => {
            const merged = {
              ...prev,
              ...event.payload,
              decorations: Array.isArray(event.payload.decorations) ? event.payload.decorations : prev.decorations,
              sharedDecorations: Array.isArray(event.payload.sharedDecorations) ? event.payload.sharedDecorations : prev.sharedDecorations
            };
            try {
              localStorage.setItem('lovi_room_config', JSON.stringify(merged));
            } catch (e) {}
            return merged;
          });
        }
      } else if (event.type === 'CAPSULE_BURIED') {
        if (event.payload) {
          const author = event.payload?.author || partner.name;
          alertHere('capsule', author);
        }
      } else if (event.type === 'CAPSULE_UNSEALED') {
        const { capsuleId, openedAt } = event.payload || {};
        if (capsuleId) {
          setCapsules(prev => prev.map(c => c.id === capsuleId ? { ...c, isSealed: false, locked: false, openedAt } : c));
        }
      } else if (event.type === 'PARTNER_PAIRED') {
        if (event.payload?.userAId === currentUser.id || event.payload?.userBId === currentUser.id) {
          playCelebrateSound();
          backendGetCurrentSession().then(async (session) => {
            const freshUser = session?.profile || session?.user;
            if (freshUser) {
              setCurrentUser(prev => ({ ...prev, ...freshUser }));
              const freshPartner = await backendGetPartner(freshUser);
              if (freshPartner) {
                setPartner(formatPartner(freshPartner, true));
                localStorage.setItem('lovi_partner', JSON.stringify(freshPartner));
              }
            }
          });
        }
      } else if (event.type === 'REUNION_CONFIG_UPDATE') {
        const payload = event.payload || event;
        if (payload && (payload.reunionDate || payload.reunionCity)) {
          setReunionConfig(prev => {
            const next = { ...prev, ...payload };
            try {
              localStorage.setItem('lovi_reunion_widget_config', JSON.stringify(next));
              const cId = currentUser?.coupleId || currentUser?.couple_id || payload.coupleId;
              if (cId) localStorage.setItem(`lovi_reunion_${cId}`, JSON.stringify(next));
            } catch (e) {}
            return next;
          });
          if (payload.reunionDate) {
            const rDate = new Date(`${payload.reunionDate}T${payload.reunionTime || '00:00'}`);
            const diffDays = Math.max(0, Math.ceil((rDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24)));
            if (!isNaN(diffDays)) setNextMeetupDays(diffDays);
          }
        }
      } else if (event.type === 'VINYL_ALBUMS_UPDATE') {
        const payload = event.payload || event;
        const incomingAlbums = payload.albums;
        if (Array.isArray(incomingAlbums) && incomingAlbums.length > 0) {
          const fromId = payload.fromId || payload.userId || event.userId;
          const myUid = currentUser?.id || currentUser?.uid;
          const isFromSelf = Boolean(
            (fromId && String(fromId).trim() === String(myUid).trim()) ||
            (payload.fromName && payload.fromName === currentUser?.name)
          );

          if (!isFromSelf) {
            // The list itself comes from the shared shelf, which also has what I added at the same moment
            if (payload.actionType === 'ADD') {
              playCelebrateSound();
              const fromName = payload.fromName || partner?.name || 'Your partner';
              const songTitle = payload.songTitle ? `"${payload.songTitle}"` : 'a new song';
              setPokeNotification({
                message: `🎵 ${fromName} added ${songTitle} to Record Rail!`,
                timestamp: Date.now()
              });
              alertHere('song', fromName);
              setTimeout(() => setPokeNotification(null), 6000);
            } else if (payload.actionType === 'REMOVE') {
              playPopSound();
            }
          }
        }
      } else if (event.type === 'PARTNER_LOCATION_UPDATE') {
        const payload = event.payload || event;
        const myUid = currentUser?.id || currentUser?.uid;
        if (payload && payload.userId && String(payload.userId) !== String(myUid)) {
          setPartner(prev => {
            const next = {
              ...prev,
              city: payload.city || prev.city,
              timeZone: payload.timeZone || prev.timeZone,
              timezoneOffset: typeof payload.timezoneOffset === 'number' ? payload.timezoneOffset : prev.timezoneOffset
            };
            try { localStorage.setItem('lovi_partner', JSON.stringify(next)); } catch (e) {}
            return next;
          });
        }
      }

      // Any live event interaction originating from the partner (except offline events) confirms they are actively online
      const senderId = event.payload?.userId || event.userId || event.payload?.fromId;
      if (event.type !== 'USER_OFFLINE' && senderId && (senderId === partner.id || (!partner.id && senderId !== currentUser.id))) {
        partnerLastSeenLocalRef.current = Date.now();
        setIsPartnerOnline(true);
        setPartner(prev => ({ ...prev, lastActive: Date.now() }));
      }
    });

    return () => unsubscribe();
  }, [partner.name, partner.id, currentUser?.id, currentUser?.uid, currentUser?.email, currentUser?.coupleId, currentUser?.couple_id]);

  // Live real-time listener on couple document (atomic sync for pokes, partner mood/avatar/activity updates, anniversary date, and presence)
  useEffect(() => {
    const coupleId = currentUser?.coupleId || currentUser?.couple_id;
    if (!coupleId) return;

    const unsubCouple = subscribeToCoupleDoc(coupleId, (coupleData) => {
      if (!coupleData) return;

      const myUid = currentUser?.id || currentUser?.uid;

      // 1. Real-time Poke synchronization via Couple Document
      if (coupleData.lastPoke) {
        const poke = coupleData.lastPoke;
        const isFromSelf = poke.fromId && String(poke.fromId).trim() === String(myUid).trim();
        const pokeKey = `coupledoc_${poke.id || poke.pokeId || poke.timestamp || ''}_${poke.fromId || ''}`;
        if (!isFromSelf && !handledPokeEventsRef.current.has(pokeKey)) {
          handledPokeEventsRef.current.add(pokeKey);
          if (handledPokeEventsRef.current.size > 100) {
            const first = handledPokeEventsRef.current.values().next().value;
            handledPokeEventsRef.current.delete(first);
          }
          partnerLastSeenLocalRef.current = Date.now();
          setIsPartnerOnline(true);
          playPokeSound();
          const fromName = poke.fromName || partner.name;
          setPokeNotification({
            message: `${fromName} sent you a warm hug! ✨`,
            timestamp: Date.now()
          });
          alertHere('hug', fromName);
          setTimeout(() => setPokeNotification(null), 6000);
        }
      }

      // 2. Real-time Partner Mood / Avatar / Activity / Presence Sync via Couple Document
      const myUidStr = String(myUid || '').trim().toLowerCase();
      const myEmailStr = String(currentUser?.email || '').trim().toLowerCase();
      const myNameStr = String(currentUser?.name || '').trim().toLowerCase();

      let isMeUserA = null;
      if (coupleData.userAId && myUidStr && String(coupleData.userAId).trim().toLowerCase() === myUidStr) {
        isMeUserA = true;
      } else if (coupleData.userBId && myUidStr && String(coupleData.userBId).trim().toLowerCase() === myUidStr) {
        isMeUserA = false;
      } else if (coupleData.userAEmail && myEmailStr && String(coupleData.userAEmail).trim().toLowerCase() === myEmailStr) {
        isMeUserA = true;
      } else if (coupleData.userBEmail && myEmailStr && String(coupleData.userBEmail).trim().toLowerCase() === myEmailStr) {
        isMeUserA = false;
      } else if (coupleData.userAName && myNameStr && String(coupleData.userAName).trim().toLowerCase() === myNameStr) {
        isMeUserA = true;
      } else if (coupleData.userBName && myNameStr && String(coupleData.userBName).trim().toLowerCase() === myNameStr) {
        isMeUserA = false;
      }

      if (isMeUserA === null) {
        const storedFlag = typeof window !== 'undefined' ? localStorage.getItem('lovi_is_user_a') : null;
        if (storedFlag === 'true') {
          isMeUserA = true;
        } else if (storedFlag === 'false') {
          isMeUserA = false;
        } else if (typeof currentUser?.isUserA === 'boolean') {
          isMeUserA = currentUser.isUserA;
        } else {
          isMeUserA = true;
        }
      }

      try { localStorage.setItem('lovi_is_user_a', String(isMeUserA)); } catch {}

      const partnerMood = isMeUserA ? coupleData.userBMood : coupleData.userAMood;
      const partnerMoodTime = isMeUserA ? coupleData.userBMoodUpdatedAt : coupleData.userAMoodUpdatedAt;
      const partnerAvatar = isMeUserA ? coupleData.userBAvatar : coupleData.userAAvatar;
      const partnerAct = isMeUserA ? coupleData.userBActivity : coupleData.userAActivity;
      const partnerActive = isMeUserA ? coupleData.userBLastActive : coupleData.userALastActive;
      const partnerCity = isMeUserA ? coupleData.userBCity : coupleData.userACity;
      const partnerTz = isMeUserA ? coupleData.userBTimezone : coupleData.userATimezone;
      const partnerTzOffset = isMeUserA ? coupleData.userBTimezoneOffset : coupleData.userATimezoneOffset;

      // Atomic partner update: only modify fields that belong to partner
      setPartner(prev => {
        let changed = false;
        const nextPartner = { ...prev };

        if (partnerMood && (partnerMood !== prev.currentMood || !prev.currentMood)) {
          nextPartner.currentMood = partnerMood;
          nextPartner.moodUpdatedAt = partnerMoodTime || Date.now();
          changed = true;
        }

        if (partnerAvatar) {
          const safePartnerAvatar = normalizePartnerAvatar({ avatar: partnerAvatar });
          if (safePartnerAvatar && Object.keys(safePartnerAvatar).length > 0) {
            const isPrevCustom = prev?.avatar && !isDefaultAvatar(prev.avatar);
            const isIncomingCustom = !isDefaultAvatar(safePartnerAvatar);

            // Never let an uncustomized default avatar clobber an already customized partner avatar
            if (!isPrevCustom || isIncomingCustom) {
              const mergedAvatar = { ...(prev.avatar || {}), ...safePartnerAvatar };
              if (JSON.stringify(mergedAvatar) !== JSON.stringify(prev.avatar)) {
                nextPartner.avatar = mergedAvatar;
                changed = true;
              }
            }
          }
        }

        if (partnerAct && partnerAct !== prev.currentActivity) {
          nextPartner.currentActivity = partnerAct;
          changed = true;
        }

        if (partnerActive) {
          nextPartner.lastActive = partnerActive;
          changed = true;
        }

        // Live location sync: update partner city and timezone
        if (partnerCity && partnerCity !== prev.city) {
          nextPartner.city = partnerCity;
          changed = true;
        }
        if (partnerTz && partnerTz !== prev.timeZone) {
          nextPartner.timeZone = partnerTz;
          changed = true;
        }
        if (typeof partnerTzOffset === 'number' && partnerTzOffset !== prev.timezoneOffset) {
          nextPartner.timezoneOffset = partnerTzOffset;
          changed = true;
        }

        if (changed) {
          try {
            localStorage.setItem('lovi_partner', JSON.stringify(nextPartner));
          } catch (e) {}
          return nextPartner;
        }
        return prev;
      });

      if (partnerActive) {
        const numActive = typeof partnerActive === 'number' ? partnerActive : new Date(partnerActive).getTime();
        const isFresh = !isNaN(numActive) && (Date.now() - numActive) < 35000;
        if (isFresh) {
          partnerLastSeenLocalRef.current = numActive;
          setIsPartnerOnline(true);
        } else if ((Date.now() - (partnerLastSeenLocalRef.current || 0)) >= 35000) {
          setIsPartnerOnline(false);
        }
      }

      // 3. Live Anniversary Date Sync via Couple Document
      const coupleAnniv = coupleData.anniversaryDate || coupleData.anniversary_date;
      if (coupleAnniv) {
        setMilestones(prev => {
          if (prev.anniversaryDate === coupleAnniv) return prev;
          const next = { ...prev, anniversaryDate: coupleAnniv };
          try { localStorage.setItem('lovi_milestones', JSON.stringify(next)); } catch (e) {}
          return next;
        });
        setCurrentUser(u => {
          if (!u || u.anniversaryDate === coupleAnniv) return u;
          const next = { ...u, anniversaryDate: coupleAnniv };
          try { localStorage.setItem('lovi_user', JSON.stringify(next)); } catch (e) {}
          return next;
        });
        setPartner(p => {
          if (!p || p.anniversaryDate === coupleAnniv) return p;
          const next = { ...p, anniversaryDate: coupleAnniv };
          try { localStorage.setItem('lovi_partner', JSON.stringify(next)); } catch (e) {}
          return next;
        });
      }

      // 4. Live Reunion Place & Time Sync via Couple Document
      const confObj = typeof coupleData.reunionConfig === 'string'
        ? (() => { try { return JSON.parse(coupleData.reunionConfig); } catch { return {}; } })()
        : (coupleData.reunionConfig || {});
      const rawReunion = {
        ...confObj,
        reunionDate: coupleData.reunionDate || coupleData.reunion_date || confObj.reunionDate || confObj.reunion_date,
        reunionCity: coupleData.reunionCity || coupleData.reunion_city || confObj.reunionCity || confObj.reunion_city,
        reunionTime: coupleData.reunionTime || coupleData.reunion_time || confObj.reunionTime || confObj.reunion_time,
        reunionTitle: coupleData.reunionTitle || coupleData.reunion_title || confObj.reunionTitle || confObj.reunion_title
      };

      if (rawReunion && (rawReunion.reunionDate || rawReunion.reunionCity)) {
        setReunionConfig(prev => {
          const next = { ...prev, ...rawReunion };
          try {
            localStorage.setItem('lovi_reunion_widget_config', JSON.stringify(next));
            if (coupleId) localStorage.setItem(`lovi_reunion_${coupleId}`, JSON.stringify(next));
          } catch (e) {}
          return next;
        });

        if (rawReunion.reunionDate) {
          const rDate = new Date(`${rawReunion.reunionDate}T${rawReunion.reunionTime || '00:00'}`);
          const diffDays = Math.max(0, Math.ceil((rDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24)));
          if (!isNaN(diffDays)) setNextMeetupDays(diffDays);
        }
      }

      // 5. Live Vinyl Albums Sync via Couple Document
      if (Array.isArray(coupleData.vinylAlbums) && coupleData.vinylAlbums.length > 0) {
        setVinylAlbums(prev => {
          const nextHash = coupleData.vinylAlbums.map(a => `${a.id || a.title}_${a.duration || a.durationMs || ''}`).join('|');
          const prevHash = prev.map(a => `${a.id || a.title}_${a.duration || a.durationMs || ''}`).join('|');
          if (nextHash === prevHash) return prev;
          const enhanced = enhanceAlbumsWithDefaults(coupleData.vinylAlbums);
          try {
            localStorage.setItem(`lovi_vinyl_shelf_${coupleId}`, JSON.stringify(enhanced));
            localStorage.setItem('lovi_vinyl_shelf_v1', JSON.stringify(enhanced));
          } catch (e) {}
          return enhanced;
        });
      }
    });

    return () => unsubCouple();
  }, [currentUser?.id, currentUser?.uid, currentUser?.email, currentUser?.coupleId, currentUser?.couple_id, partner?.coupleId, partner?.name]);

  // Live real-time listener for Reunion Time & Meeting Destination (instant cloud synchronization)
  useEffect(() => {
    const coupleId = currentUser?.coupleId || currentUser?.couple_id || partner?.coupleId || partner?.couple_id || (() => {
      try {
        const saved = JSON.parse(localStorage.getItem('lovi_user') || '{}');
        return saved.coupleId || saved.couple_id || localStorage.getItem('lovi_couple_id');
      } catch { return null; }
    })();
    if (!coupleId) return;

    backendGetReunionConfig(coupleId).then(conf => {
      if (conf && (conf.reunionDate || conf.reunionCity)) {
        setReunionConfig(prev => ({ ...prev, ...conf }));
        if (conf.reunionDate) {
          const rDate = new Date(`${conf.reunionDate}T${conf.reunionTime || '00:00'}`);
          const diffDays = Math.max(0, Math.ceil((rDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24)));
          if (!isNaN(diffDays)) setNextMeetupDays(diffDays);
        }
      }
    }).catch(() => {});

    const unsub = subscribeToReunionConfig(coupleId, (conf) => {
      if (conf && (conf.reunionDate || conf.reunionCity)) {
        setReunionConfig(prev => {
          const next = { ...prev, ...conf };
          try {
            localStorage.setItem('lovi_reunion_widget_config', JSON.stringify(next));
            localStorage.setItem(`lovi_reunion_${coupleId}`, JSON.stringify(next));
          } catch (e) {}
          return next;
        });
        if (conf.reunionDate) {
          const rDate = new Date(`${conf.reunionDate}T${conf.reunionTime || '00:00'}`);
          const diffDays = Math.max(0, Math.ceil((rDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24)));
          if (!isNaN(diffDays)) setNextMeetupDays(diffDays);
        }
      }
    });

    return () => unsub();
  }, [currentUser?.coupleId, currentUser?.couple_id]);

  // Live real-time listener for shared Vinyl Albums Shelf (cross-device partner sync)
  useEffect(() => {
    const coupleId = resolveActiveCoupleId(currentUser, partner);
    if (!coupleId || coupleId === 'default') return;

    backendGetVinylAlbums(coupleId, DEFAULT_VINYL_ALBUMS).then(v => {
      if (Array.isArray(v) && v.length > 0) {
        const enhanced = enhanceAlbumsWithDefaults(v);
        setVinylAlbums(prev => areAlbumsEqual(prev, enhanced) ? prev : enhanced);
        try {
          localStorage.setItem(`lovi_vinyl_shelf_${coupleId}`, JSON.stringify(enhanced));
          localStorage.setItem('lovi_vinyl_shelf_v1', JSON.stringify(enhanced));
        } catch (e) {}
      }
    }).catch(() => {});

    const unsubVinyl = subscribeToVinylAlbums(coupleId, (remoteAlbums) => {
      if (Array.isArray(remoteAlbums) && remoteAlbums.length > 0) {
        const enhanced = enhanceAlbumsWithDefaults(remoteAlbums);
        setVinylAlbums(prev => areAlbumsEqual(prev, enhanced) ? prev : enhanced);
        try {
          localStorage.setItem(`lovi_vinyl_shelf_${coupleId}`, JSON.stringify(enhanced));
          localStorage.setItem('lovi_vinyl_shelf_v1', JSON.stringify(enhanced));
        } catch (e) {}
      }
    });

    return () => unsubVinyl();
  }, [currentUser?.coupleId, currentUser?.couple_id, partner?.coupleId, partner?.couple_id, currentUser?.id, partner?.id]);

  // Live real-time listener on room configuration (decorations, wallpaper, flooring, theme)
  useEffect(() => {
    const coupleId = currentUser?.coupleId || currentUser?.couple_id;
    if (!coupleId) return;

    const unsubRoom = subscribeToRoomConfig(coupleId, (remoteConfig) => {
      if (!remoteConfig) return;
      setRoomConfig(prev => {
        const merged = {
          ...prev,
          ...remoteConfig,
          decorations: Array.isArray(remoteConfig.decorations) ? remoteConfig.decorations : prev.decorations,
          sharedDecorations: Array.isArray(remoteConfig.sharedDecorations) ? remoteConfig.sharedDecorations : prev.sharedDecorations
        };
        try {
          localStorage.setItem('lovi_room_config', JSON.stringify(merged));
        } catch (e) {}
        return merged;
      });
    });

    return () => unsubRoom();
  }, [currentUser?.coupleId, currentUser?.couple_id]);

  // Live real-time listener on memories (dual-way sync across devices)
  useEffect(() => {
    if (!currentUser?.id) return;
    const coupleId = currentUser?.coupleId || currentUser?.couple_id || 'default';

    const unsubMemories = subscribeToMemories(coupleId, (remoteMemories) => {
      if (!Array.isArray(remoteMemories)) return;
      memoriesHydratedRef.current = true;
      const remoteHash = `${remoteMemories.length}_${remoteMemories.map(m => (m?.id || '') + (m?.createdAt || '')).join('|')}`;
      if (remoteHash === lastSavedMemoriesHashRef.current) return;

      isRemoteMemoriesUpdateRef.current = true;
      lastSavedMemoriesHashRef.current = remoteHash;

      setMemories(prev => {
        const prevHash = `${prev.length}_${prev.map(m => (m?.id || '') + (m?.createdAt || '')).join('|')}`;
        if (prevHash === remoteHash) return prev;
        try {
          setItemSafe(`lovi_memories_${coupleId}`, remoteMemories);
          setItemSafe('lovi_memories', remoteMemories);
        } catch (e) {}
        return remoteMemories;
      });
    });

    return () => unsubMemories();
  }, [currentUser?.id, currentUser?.coupleId, currentUser?.couple_id]);

  // Live real-time listener on currentUser profile (instantly detects when partner pairs from their device)
  useEffect(() => {
    if (!currentUser?.id) return;
    const unsub = subscribeToUserDoc(currentUser.id, async (freshData) => {
      if (!freshData) return;
      const newCoupleId = freshData.coupleId || freshData.couple_id || null;
      const newPartnerId = freshData.partnerId || freshData.partner_id || null;

      // 1. Only handle unpairing if an EXPLICIT unpair action/flag occurred
      const isExplicitUnpair = freshData.unpaired === true || 
        freshData.action === 'unpair' || 
        freshData.isUnpaired === true;

      if (isExplicitUnpair && (currentUser.coupleId || currentUser.partnerId)) {
        setCurrentUser(prev => ({
          ...prev,
          coupleId: null,
          partnerId: null,
          isPaired: false
        }));
        setPartner(INITIAL_PARTNER);
        try {
          localStorage.removeItem('lovi_partner');
        } catch {}
        return;
      }

      // Preserve existing coupleId/partnerId during partial updates
      const resolvedCoupleId = freshData.coupleId || freshData.couple_id || currentUser.coupleId || currentUser.couple_id;
      const resolvedPartnerId = freshData.partnerId || freshData.partner_id || currentUser.partnerId || currentUser.partner_id;

      // 2. Handle pairing or partner switch
      const isPartnerChanged = freshData.partnerId && freshData.partnerId !== currentUser.partnerId;
      const isCoupleChanged = freshData.coupleId && freshData.coupleId !== currentUser.coupleId;

      if ((resolvedCoupleId || resolvedPartnerId) && (isCoupleChanged || isPartnerChanged || !partner.isPaired)) {
        if (isPartnerChanged) {
          try { localStorage.removeItem('lovi_partner'); } catch {}
        }

        setCurrentUser(prev => ({
          ...prev,
          ...freshData,
          coupleId: resolvedCoupleId,
          partnerId: resolvedPartnerId
        }));

        const freshPartner = await backendGetPartner({ ...currentUser, coupleId: resolvedCoupleId, partnerId: resolvedPartnerId });
        if (freshPartner) {
          setPartner(prev => {
            const isPrevCustom = prev?.avatar && !isDefaultAvatar(prev.avatar);
            const isFreshCustom = freshPartner?.avatar && !isDefaultAvatar(freshPartner.avatar);
            const resolvedAvatar = (isPrevCustom && !isFreshCustom) ? prev.avatar : (freshPartner.avatar || prev.avatar);
            const formatted = formatPartner({ ...freshPartner, avatar: resolvedAvatar }, true);
            try { localStorage.setItem('lovi_partner', JSON.stringify(formatted)); } catch {}
            return formatted;
          });
          playCelebrateSound();
        } else {
          setPartner(INITIAL_PARTNER);
        }
      } else {
        // Merge partial user profile updates without losing couple pairing status
        setCurrentUser(prev => {
          if (!prev) return prev;
          const isNameSame = !freshData.name || freshData.name === prev.name;
          const isMoodSame = !freshData.currentMood || freshData.currentMood === prev.currentMood;
          const isCitySame = !freshData.city || freshData.city === prev.city;
          const isTzSame = !freshData.timeZone || freshData.timeZone === prev.timeZone;
          const isCoupleSame = resolvedCoupleId === prev.coupleId;
          const isPartnerSame = resolvedPartnerId === prev.partnerId;
          const isCodeSame = !freshData.coupleCode || freshData.coupleCode === prev.coupleCode;
          const isAvatarSame = !freshData.avatar || JSON.stringify(freshData.avatar) === JSON.stringify(prev.avatar);
          if (isNameSame && isMoodSame && isCitySame && isTzSame && isCoupleSame && isPartnerSame && isCodeSame && isAvatarSame) {
            return prev;
          }
          return {
            ...prev,
            ...freshData,
            coupleId: resolvedCoupleId,
            partnerId: resolvedPartnerId
          };
        });
      }
    });

    return () => unsub();
  }, [currentUser?.id, currentUser?.coupleId, currentUser?.partnerId, partner.isPaired]);

  // Live real-time listener on partner profile (updates avatar, mood, presence, and lastActive in real time)
  useEffect(() => {
    const isMock = !partner?.id || partner.id === 'partner-pending' || partner.id === 'partner-default' || partner.id === 'sam' || partner.id === 'alex';
    const partnerIdFromUser = currentUser?.partnerId || currentUser?.partner_id;
    const targetPartnerId = partnerIdFromUser || (!isMock ? partner.id : null);

    if (!targetPartnerId) return;
    const unsub = subscribeToUserDoc(targetPartnerId, (freshPartnerData) => {
      if (!freshPartnerData) return;
      setPartner(prev => {
        // Only update real-time presence/dynamic fields — never blindly overwrite
        // identity fields (name, bio, city, etc.) with potentially stale DB defaults.
        const nextMood = freshPartnerData.currentMood || freshPartnerData.current_mood || freshPartnerData.mood || prev.currentMood;
        const nextLastActive = freshPartnerData.lastActive || freshPartnerData.last_active || prev.lastActive;
        const nextActivity = freshPartnerData.currentActivity || freshPartnerData.current_activity || prev.currentActivity;
        const safeAvatar = normalizePartnerAvatar(freshPartnerData);
        const isPrevCustom = prev?.avatar && !isDefaultAvatar(prev.avatar);
        const isIncomingCustom = safeAvatar && !isDefaultAvatar(safeAvatar);
        const shouldUpdateAvatar = Boolean(safeAvatar && Object.keys(safeAvatar).length > 0 && (!isPrevCustom || isIncomingCustom));
        const updated = {
          ...prev,
          id: targetPartnerId,
          isPaired: true,
          // Identity fields: only update when fresh value is non-empty
          name: (freshPartnerData.name && freshPartnerData.name.trim()) || prev.name,
          city: (freshPartnerData.city && freshPartnerData.city.trim()) || prev.city,
          bio: (freshPartnerData.bio && freshPartnerData.bio.trim()) || prev.bio,
          email: freshPartnerData.email || prev.email,
          gender: freshPartnerData.gender || prev.gender,
          birthday: freshPartnerData.birthday || prev.birthday,
          anniversaryDate: freshPartnerData.anniversaryDate || freshPartnerData.anniversary_date || prev.anniversaryDate,
          timezoneOffset: typeof freshPartnerData.timezoneOffset === 'number' ? freshPartnerData.timezoneOffset
            : typeof freshPartnerData.timezone_offset === 'number' ? freshPartnerData.timezone_offset
            : prev.timezoneOffset,
          // Real-time presence fields
          currentMood: nextMood,
          moodUpdatedAt: freshPartnerData.moodUpdatedAt || freshPartnerData.mood_updated_at || prev.moodUpdatedAt,
          lastActive: nextLastActive,
          currentActivity: nextActivity,
          battery: freshPartnerData.battery ?? prev.battery,
          avatar: shouldUpdateAvatar ? { ...prev.avatar, ...safeAvatar } : prev.avatar
        };
        try { localStorage.setItem('lovi_partner', JSON.stringify(updated)); } catch (e) {}
        return updated;
      });

      const partnerActive = freshPartnerData.lastActive || freshPartnerData.last_active;
      if (partnerActive) {
        const numActive = typeof partnerActive === 'number' ? partnerActive : new Date(partnerActive).getTime();
        const isFresh = !isNaN(numActive) && (Date.now() - numActive) < 35000;
        if (isFresh) {
          partnerLastSeenLocalRef.current = numActive;
          setIsPartnerOnline(true);
        } else if ((Date.now() - (partnerLastSeenLocalRef.current || 0)) >= 35000) {
          setIsPartnerOnline(false);
        }
      }
    });

    return () => unsub();
  }, [partner?.id, currentUser?.partnerId, currentUser?.partner_id]);


  // App-wide presence heartbeat & online status monitoring
  useEffect(() => {
    if (!currentUser?.id) return;

    // Send immediate ping upon entering or focusing the app
    const sendPing = () => {
      const u = currentUserRef.current;
      if (!u?.id) return;
      broadcastLiveEvent('HEARTBEAT', {
        userId: u.id,
        userName: u.name,
        mood: u.currentMood || 'peaceful',
        lastActive: Date.now()
      });
    };
    sendPing();

    // Heartbeat every 25 seconds to maintain online presence comfortably
    const heartbeatTimer = setInterval(() => {
      sendPing();
    }, 25000);

    // Online / Offline monitor (evaluates partner activity every 5 seconds based on real last seen timestamp)
    const presenceCheckTimer = setInterval(() => {
      const isOnline = Boolean(partnerLastSeenLocalRef.current > 0 && (Date.now() - partnerLastSeenLocalRef.current) < 45000);
      setIsPartnerOnline(isOnline);
    }, 5000);

    // Throttled persistence of user's lastActive timestamp (every 60 seconds)
    const dbUpdateTimer = setInterval(() => {
      const u = currentUserRef.current;
      if (u?.id && u.id !== 'alex') {
        backendUpdateUserProfile(u.id, {
          lastActive: Date.now()
        }).catch(() => {});
      }
    }, 60000);

    const handleBeforeUnload = () => {
      const u = currentUserRef.current;
      if (u?.id) {
        broadcastLiveEvent('USER_OFFLINE', {
          userId: u.id,
          lastActive: Date.now()
        });
      }
    };

    const handleVisibilityChange = () => {
      const u = currentUserRef.current;
      if (document.visibilityState === 'visible') {
        sendPing();
        if (u?.id && u.id !== 'alex') {
          backendUpdateUserProfile(u.id, { lastActive: Date.now() }).catch(() => {});
        }
      } else if (u?.id) {
        broadcastLiveEvent('USER_OFFLINE', {
          userId: u.id,
          lastActive: Date.now()
        });
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearInterval(heartbeatTimer);
      clearInterval(presenceCheckTimer);
      clearInterval(dbUpdateTimer);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [currentUser?.id]);

  useEffect(() => { if (currentUser?.id) refreshAlerts(); }, [currentUser?.id]);

  // Send a gentle poke / love nudge
  const sendPoke = () => {
    playPokeSound();
    const coupleId = currentUser?.coupleId || currentUser?.couple_id;
    const fromId = currentUser?.id || currentUser?.uid;

    const pokeId = `${fromId}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    broadcastLiveEvent('POKE', { 
      pokeId,
      from: currentUser?.name || 'Your partner',
      fromId: fromId,
      userId: fromId,
      coupleId: coupleId
    });

    if (coupleId) {
      backendSendPoke(coupleId, currentUser);
    }

    if (partner?.id) {
      notifyPartner('hug');
    }

    setPokeNotification({
      message: `You sent a warm hug to ${partner.name}! ✨`,
      timestamp: Date.now()
    });

    setTimeout(() => {
      setPokeNotification(null);
    }, 4500);
  };

  // Toggle lo-fi ambient audio
  const handleToggleLoFi = () => {
    const nextState = !isLoFiPlaying;
    const isPlaying = toggleLoFiMusic(nextState);
    setIsLoFiPlaying(isPlaying);
  };

  // Toy Story volume state (saved across sessions)
  const [toyStoryVolume, setToyStoryVolumeState] = useState(() => getSavedToyStoryVolume());

  const updateToyStoryVolume = (val) => {
    const clamped = setToyStoryVolume(val);
    setToyStoryVolumeState(clamped);
    return clamped;
  };

  // Switch perspective between Alex and Sam to easily test/use both roles
  const switchPartnerProfile = () => {
    const oldUser = { ...currentUser };
    const oldPartner = { ...partner };
    setCurrentUser(oldPartner);
    setPartner(oldUser);
  };

  // Update Avatar (Persisted to localStorage & backend, synced live to partner)
  const updateAvatar = async (newAvatarProps = {}) => {
    // Worked out from the ref, not inside setState: that callback can run late, and an empty avatar would be saved.
    const nextAvatar = {
      ...(currentUserRef.current?.avatar || {}),
      ...newAvatarProps,
      isCustomized: true,
      updatedAt: Date.now()
    };
    currentUserRef.current = { ...currentUserRef.current, avatar: nextAvatar };
    const currentUid = currentUser?.id || currentUser?.uid;
    const coupleId = currentUser?.coupleId || currentUser?.couple_id || partner?.coupleId || partner?.couple_id;

    setCurrentUser(prev => {
      const updatedUser = { ...prev, avatar: nextAvatar };
      try {
        localStorage.setItem('lovi_user', JSON.stringify(updatedUser));
      } catch (e) {
        console.warn('Could not save user to localStorage:', e);
      }
      return updatedUser;
    });

    let isUserA = true;
    const storedIsUserA = typeof window !== 'undefined' ? localStorage.getItem('lovi_is_user_a') : null;
    if (storedIsUserA === 'true') {
      isUserA = true;
    } else if (storedIsUserA === 'false') {
      isUserA = false;
    } else if (typeof currentUser?.isUserA === 'boolean') {
      isUserA = currentUser.isUserA;
    } else if (partner?.id && currentUid && partner.id !== 'sam' && partner.id !== 'partner-pending') {
      isUserA = !partner.isUserA;
    }

    const coupleAvatarUpdate = isUserA 
      ? { userAAvatar: nextAvatar, userAId: currentUid } 
      : { userBAvatar: nextAvatar, userBId: currentUid };

    // Fire all cloud persistence in parallel in background
    const syncPromises = [];
    if (currentUid) {
      syncPromises.push(backendUpdateUserProfile(currentUid, { 
        avatar: nextAvatar,
        avatar_data: nextAvatar,
        coupleId,
        isUserA
      }).then(() => true, err => {
        console.warn('Could not sync avatar to backend profile:', err);
        return false;
      }));
    }

    if (coupleId) {
      syncPromises.push(backendUpdateCouple(coupleId, coupleAvatarUpdate).catch(err => console.warn('Could not sync avatar to couple doc:', err)));
    }

    syncPromises.push(broadcastLiveEvent('AVATAR_UPDATE', { 
      userId: currentUid, 
      userUid: currentUid,
      senderId: currentUid,
      senderEmail: currentUser?.email,
      userEmail: currentUser?.email,
      coupleId: coupleId, 
      avatar: nextAvatar 
    }).catch(() => {}));

    const results = await Promise.all(syncPromises);
    return { success: !results.includes(false), avatar: nextAvatar };
  };

  // Update Gender
  const updateUserGender = (gender) => {
    const currentUid = currentUser?.id || currentUser?.uid;
    const coupleId = currentUser?.coupleId || currentUser?.couple_id;
    setCurrentUser(prev => {
      const updatedUser = {
        ...prev,
        gender
      };
      try {
        localStorage.setItem('lovi_user', JSON.stringify(updatedUser));
      } catch (e) {}
      return updatedUser;
    });

    if (currentUid) {
      backendUpdateUserProfile(currentUid, { gender, coupleId })
        .catch(err => console.warn('Could not sync gender to backend profile:', err));
    }
  };

  // Update Activity
  const updateUserActivity = (activity) => {
    const currentUid = currentUser?.id || currentUser?.uid;
    const coupleId = currentUser?.coupleId || currentUser?.couple_id;
    setCurrentUser(prev => {
      const updatedUser = {
        ...prev,
        currentActivity: activity
      };
      try {
        localStorage.setItem('lovi_user', JSON.stringify(updatedUser));
      } catch (e) {}
      return updatedUser;
    });

    if (currentUid) {
      backendUpdateUserProfile(currentUid, { currentActivity: activity, coupleId })
        .catch(err => console.warn('Could not sync activity to backend profile:', err));
    }

    broadcastLiveEvent('ACTIVITY_UPDATE', { 
      userId: currentUid, 
      userUid: currentUid,
      userEmail: currentUser?.email,
      coupleId: coupleId,
      activity 
    });
  };

  // Update Mood / Feeling (Persisted locally & cloud, broadcasted live to partner)
  const updateUserMood = async (moodId) => {
    if (!moodId) return;
    const now = Date.now();
    const currentUid = currentUser?.id || currentUser?.uid;
    const coupleId = currentUser?.coupleId || currentUser?.couple_id;
    const userEmail = currentUser?.email;

    setCurrentUser(prev => {
      const updatedUser = {
        ...prev,
        currentMood: moodId,
        moodUpdatedAt: now,
        lastActive: now
      };
      try {
        localStorage.setItem('lovi_user', JSON.stringify(updatedUser));
      } catch (e) {}
      return updatedUser;
    });

    if (currentUid) {
      backendUpdateUserProfile(currentUid, { 
        currentMood: moodId, 
        moodUpdatedAt: now, 
        lastActive: now,
        coupleId
      }).catch(err => console.warn('Could not sync mood to backend profile:', err));
    }

    broadcastLiveEvent('MOOD_UPDATE', {
      userId: currentUid,
      userUid: currentUid,
      userEmail: userEmail,
      coupleId: coupleId,
      mood: moodId,
      updatedAt: now
    });
  };

  const updatePartnerActivity = (activity) => {
    const coupleId = currentUser?.coupleId || currentUser?.couple_id;
    const partnerId = partner?.id || partner?.uid;

    setPartner(prev => {
      const nextPartner = {
        ...prev,
        currentActivity: activity,
        lastActive: Date.now()
      };
      try {
        localStorage.setItem('lovi_partner', JSON.stringify(nextPartner));
      } catch (e) {}
      return nextPartner;
    });

    if (partnerId) {
      backendUpdateUserProfile(partnerId, { currentActivity: activity, coupleId })
        .catch(() => {});
    }

    broadcastLiveEvent('ACTIVITY_UPDATE', {
      userId: currentUser?.id || currentUser?.uid,
      target: 'partner',
      forPartner: true,
      coupleId: coupleId,
      activity
    });
  };

  // Add memory
  const addMemory = (memory) => {
    playCelebrateSound();
    const newMemory = {
      id: memory.id || ('mem_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6)),
      createdAt: memory.createdAt || new Date().toISOString(),
      createdBy: currentUser?.name || 'Alex',
      createdByUserId: currentUser?.id || 'alex',
      ...memory
    };

    unmarkMemoryAsDeleted(newMemory.id);
    memoriesHydratedRef.current = true;
    isRemoteMemoriesUpdateRef.current = false;
    setMemories(prev => {
      const updated = [newMemory, ...prev.filter(m => String(m.id) !== String(newMemory.id))];
      const coupleId = currentUser?.coupleId || currentUser?.couple_id || 'default';
      lastSavedMemoriesHashRef.current = `${updated.length}_${updated.map(m => (m?.id || '') + (m?.createdAt || '')).join('|')}`;
      try {
        setItemSafe(`lovi_memories_${coupleId}`, updated);
        setItemSafe('lovi_memories', updated);
      } catch (e) {}
      return updated;
    });
    backendAddMemory(currentUser?.coupleId || currentUser?.couple_id || 'default', newMemory);

    broadcastLiveEvent('MEMORY_ADDED', {
      memory: newMemory,
      fromUserId: currentUser?.id,
      fromName: currentUser?.name
    });

    if (partner?.id) {
      notifyPartner(newMemory.category === 'Photobooth' ? 'photo' : 'memory');
    }
  };

  // Delete memory
  const deleteMemory = (memoryId) => {
    if (!memoryId) return;
    playPokeSound();
    markMemoryAsDeleted(memoryId);
    memoriesHydratedRef.current = true;
    isRemoteMemoriesUpdateRef.current = false;
    backendDeleteMemory(currentUser?.coupleId || currentUser?.couple_id || 'default', memoryId);
    setMemories(prev => {
      const updated = prev.filter(m => String(m.id) !== String(memoryId));
      const coupleId = currentUser?.coupleId || currentUser?.couple_id || 'default';
      lastSavedMemoriesHashRef.current = `${updated.length}_${updated.map(m => (m?.id || '') + (m?.createdAt || '')).join('|')}`;
      try {
        setItemSafe(`lovi_memories_${coupleId}`, updated);
        setItemSafe('lovi_memories', updated);
      } catch (e) {}
      return updated;
    });

    broadcastLiveEvent('MEMORY_DELETED', {
      memoryId,
      fromUserId: currentUser?.id,
      fromName: currentUser?.name
    });
  };

  // Add letter
  const sendLetter = (title, content, paperStyle = 'cream') => {
    playCelebrateSound();
    const newLetter = {
      id: 'letter_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      senderId: currentUser.id,
      sender: currentUser.name,
      recipient: partner.name,
      date: 'Just now',
      title,
      content,
      paperStyle,
      read: true
    };
    lettersHydratedRef.current = true;
    setLetters(prev => {
      const updated = [newLetter, ...prev];
      const coupleId = currentUser?.coupleId || currentUser?.couple_id || 'default';
      try {
        localStorage.setItem('lovi_letters', JSON.stringify(updated));
      } catch (e) {}
      return updated;
    });
    broadcastLiveEvent('NEW_LETTER', newLetter);

    if (partner?.id) {
      notifyPartner('letter');
    }
  };

  // Add sticky note
  const addStickyNote = (text, color = '#E7ECE4') => {
    const cleanText = (text || '').trim();
    if (!cleanText) return;
    const now = Date.now();
    const noteId = `note_${now}_${Math.random().toString(36).slice(2, 7)}`;
    const rotation = (Math.random() * 6 - 3).toFixed(1);
    const newNote = {
      id: noteId,
      text: cleanText,
      author: currentUser.name,
      senderId: currentUser.id,
      color,
      rotation: Number(rotation),
      createdAt: now
    };

    setStickyNotes(prev => deduplicateStickyNotes([...prev, newNote]));
    broadcastLiveEvent('STICKY_NOTE', newNote);

    if (partner?.id) {
      notifyPartner('note');
    }
  };

  // Delete / Crumple sticky note
  const deleteStickyNote = (id) => {
    if (!id) return;
    setStickyNotes(prev => prev.filter(n => n.id !== id));
    deleteFromSharedList('sticky_notes', currentUser?.coupleId || currentUser?.couple_id || 'default', id);
  };

  // Complete daily check-in
  const submitDailyCheckIn = (mood, answer) => {
    playCelebrateSound();
    setDailyCheckIn(prev => ({
      ...prev,
      userMood: mood,
      userAnswer: answer,
      hasAnswered: true
    }));
  };

  // Add / Bury a Time Capsule
  const addCapsule = (capsuleData) => {
    playTimeCapsuleSealSound();
    const newCapsule = {
      id: 'cap-' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      author: currentUser.name,
      recipient: partner.name,
      buriedDate: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      isSealed: true,
      locked: capsuleData.lockType === 'date' ? true : (capsuleData.locked ?? true),
      capsuleVessel: capsuleData.capsuleVessel || 'brass',
      lockType: capsuleData.lockType || 'date',
      ...capsuleData
    };
    setCapsules(prev => [newCapsule, ...prev]);
    broadcastLiveEvent('CAPSULE_BURIED', newCapsule);

    if (partner?.id) {
      notifyPartner('capsule');
    }
    return newCapsule;
  };

  // Delete a Time Capsule
  const deleteCapsule = (capsuleId) => {
    playPokeSound();
    setCapsules(prev => prev.filter(c => c.id !== capsuleId));
    deleteFromSharedList('capsules', currentUser?.coupleId || currentUser?.couple_id || 'default', capsuleId);
  };

  // Open / Unseal a Time Capsule
  const openCapsule = (capsuleId) => {
    playTimeCapsuleUnsealSound();
    const openedAt = new Date().toISOString();
    setCapsules(prev => prev.map(c => {
      if (c.id === capsuleId) {
        return {
          ...c,
          isSealed: false,
          locked: false,
          openedAt
        };
      }
      return c;
    }));
    broadcastLiveEvent('CAPSULE_UNSEALED', { capsuleId, openedAt, unsealedBy: currentUser.name });
  };

  // Sidebar collapsed state (persisted in localStorage)
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem('lovi_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  const toggleSidebarCollapse = () => {
    setIsSidebarCollapsed(prev => {
      const next = !prev;
      try {
        localStorage.setItem('lovi_sidebar_collapsed', String(next));
      } catch {}
      return next;
    });
  };

  return (
    <AppContext.Provider
      value={{
        isSidebarCollapsed,
        setIsSidebarCollapsed,
        toggleSidebarCollapse,
        currentTime,
        currentUser,
        setCurrentUser,
        partner,
        setPartner,
        isPartnerOnline,
        updateUserMood,
        theme,
        setTheme,
        customTheme,
        updateCustomTheme,
        resetTheme,
        roomConfig,
        updateRoomConfig,
        activeTab,
        setActiveTab,
        isLoFiPlaying,
        handleToggleLoFi,
        toyStoryVolume,
        updateToyStoryVolume,
        pokeNotification,
        sendPoke,
        switchPartnerProfile,
        updateAvatar,
        updateUserGender,
        updateUserActivity,
        updatePartnerActivity,
        updateUserLocation,
        dailyCheckIn,
        submitDailyCheckIn,
        distanceKm,
        daysTogether,
        milestones,
        updateMilestones,
        nextMeetupDays,
        setNextMeetupDays,
        reunionConfig,
        updateReunionConfig,
        vinylAlbums,
        updateVinylAlbums,
        memories,
        addMemory,
        deleteMemory,
        letters,
        sendLetter,
        stickyNotes,
        addStickyNote,
        deleteStickyNote,
        capsules,
        addCapsule,
        deleteCapsule,
        openCapsule,
        photoboothStills,
        setPhotoboothStills,
        events,
        setEvents,
        addEvent,
        deleteEvent,
        isWatchTogetherOpen,
        setIsWatchTogetherOpen,
        openWatchTogether,
        closeWatchTogether,
        pairWithPartner,
        unpairPartner,
        onLogout,
        coupleId: resolveActiveCoupleId(currentUser, partner)
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  return context || {};
}
