/**
 * Lovi Firebase Engine — Real-time Online Synchronization for Couples
 * 
 * Powered by Firebase Authentication & Cloud Firestore.
 * Supports real-time sync across devices, couple pairing via invite codes,
 * 3D virtual world sync, letters, memories, and activity updates.
 */

import { initializeApp, getApps, getApp } from 'firebase/app';
import { 
  getAuth, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut as fbSignOut, 
  onAuthStateChanged,
  updateProfile,
  GoogleAuthProvider,
  signInWithPopup,
  getAdditionalUserInfo,
  sendPasswordResetEmail,
  sendEmailVerification
} from 'firebase/auth';
import { 
  getFirestore, 
  doc, 
  setDoc, 
  getDoc, 
  updateDoc, 
  addDoc,
  collection, 
  query, 
  where, 
  getDocs, 
  onSnapshot,
  serverTimestamp,
  runTransaction,
  deleteDoc
} from 'firebase/firestore';
import { 
  getDatabase, 
  ref as rtdbRef, 
  set as rtdbSet, 
  get as rtdbGet, 
  onValue as rtdbOnValue, 
  update as rtdbUpdate,
  push as rtdbPush,
  remove as rtdbRemove,
  runTransaction as rtdbTransaction,
  query as rtdbQuery,
  limitToLast as rtdbLimitToLast,
  limitToFirst as rtdbLimitToFirst,
  onChildAdded as rtdbOnChildAdded
} from 'firebase/database';
import { peerBus } from './peerBus';
import { createSharedLists, applyListChange } from '../utils/sharedList.js';
import { createSlotReader } from '../utils/slots.js';
import { isDefaultAvatar } from '../utils/avatarUtils';
import { setItemSafe, getItemSync, getItemAsync } from '../utils/storageEngine';
import { createUnsent, deviceStore } from '../utils/unsentMemories';
import { sanitizeObjectDeep, sanitizeText, isSafeUrl, globalEventRateLimiter } from '../utils/security';
import { guessHomeCity } from '../utils/worldCities';
import { DEFAULT_VINYL_ALBUMS, enhanceAlbumsWithDefaults } from '../utils/vinylAlbumsHelper';

// 1. Firebase Project Credentials from Vite .env
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || '',
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL || 'https://lovi-73a1e-default-rtdb.asia-southeast1.firebasedatabase.app'
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && 
  firebaseConfig.projectId && 
  !firebaseConfig.apiKey.includes('your_api_key')
);

// Initialize Firebase App instance
let app = null;
let auth = null;
let db = null;
let rtdb = null;

if (isFirebaseConfigured) {
  try {
    app = getApps().length ? getApp() : initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
    try {
      rtdb = getDatabase(app, firebaseConfig.databaseURL);
      console.log('⚡ [Firebase RTDB] Unlimited Realtime Database connected:', firebaseConfig.databaseURL);
    } catch (rtdbErr) {
      console.warn('⚠️ [Firebase RTDB] RTDB init note:', rtdbErr);
    }
    console.log('✨ [Firebase] Lovi Realtime Sync initialized successfully for project:', firebaseConfig.projectId);
  } catch (err) {
    console.error('❌ [Firebase] Initialization failed:', err);
  }
} else {
  console.log('ℹ️ [Firebase] Running in Local Offline Mode. Add VITE_FIREBASE_* keys to .env for cloud sync.');
}

export { app, auth, db, rtdb };

export const LOVI_TAB_ID = (typeof window !== 'undefined')
  ? (window.__loviTabId || (window.__loviTabId = `tab_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`))
  : 'server';

// =============================================================
// HIGH-PERFORMANCE POOLED BROADCAST CHANNELS
// Reuses persistent channel instances across the application,
// eliminating GC pauses, transient allocations, and timer leakages.
// =============================================================
const globalBcPool = new Map();

export function getPooledBroadcastChannel(name) {
  if (typeof window === 'undefined' || !window.BroadcastChannel) return null;
  let ch = globalBcPool.get(name);
  if (!ch) {
    try {
      ch = new BroadcastChannel(name);
      globalBcPool.set(name, ch);
    } catch {
      return null;
    }
  }
  return ch;
}

export function broadcastViaPooledChannel(name, data) {
  const ch = getPooledBroadcastChannel(name);
  if (ch) {
    try {
      ch.postMessage(data);
    } catch (e) {
      try {
        const fresh = new BroadcastChannel(name);
        globalBcPool.set(name, fresh);
        fresh.postMessage(data);
      } catch {}
    }
  }
}

/**
 * Strips all undefined fields recursively and shields against Prototype Pollution.
 */
export function sanitizeForFirestore(val, depth = 0) {
  return sanitizeObjectDeep(val, depth);
}

// =============================================================
// STORAGE KEYS & LOCAL RESET
// =============================================================
const STORAGE_KEYS = {
  USERS: 'lovi_db_users',
  COUPLES: 'lovi_db_couples',
  SESSION: 'lovi_db_session',
  USER: 'lovi_user',
  PARTNER: 'lovi_partner',
  MILESTONES: 'lovi_milestones',
  ROOM_ITEMS: 'lovi_room_items',
  LETTERS: 'lovi_letters',
  MEMORIES: 'lovi_memories',
  STICKY_NOTES: 'lovi_sticky_notes'
};

/**
 * Completely resets and deletes all old mock user data from localStorage
 */
export function resetAllUserData(keepCurrentUser = false) {
  if (typeof window === 'undefined') return;
  const keys = [
    STORAGE_KEYS.USERS,
    STORAGE_KEYS.COUPLES,
    STORAGE_KEYS.PARTNER,
    'lovi_partner',
    STORAGE_KEYS.MILESTONES,
    STORAGE_KEYS.ROOM_ITEMS,
    STORAGE_KEYS.LETTERS,
    STORAGE_KEYS.MEMORIES,
    STORAGE_KEYS.STICKY_NOTES,
    'lovi_skip_pairing',
    'lovi_timeline',
    'lovi_photobooth_photos',
    'lovi_is_user_a'
  ];
  if (!keepCurrentUser) {
    keys.push(STORAGE_KEYS.SESSION, STORAGE_KEYS.USER, 'lovi_user');
  }
  keys.forEach(k => localStorage.removeItem(k));
  console.log(`🧹 [Lovi] All previous couple cache wiped clean (keepCurrentUser: ${keepCurrentUser}).`);
}

export function resetAllCoupleData(userId = null) {
  resetAllUserData(Boolean(userId));
}

// Local storage fallback helpers (used only when Firebase keys are not in .env)
function getLocalUsers() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS) || '[]');
  } catch {
    return [];
  }
}
function saveLocalUsers(users) {
  localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
}
function getLocalCouples() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.COUPLES) || '[]');
  } catch {
    return [];
  }
}
function saveLocalCouples(couples) {
  localStorage.setItem(STORAGE_KEYS.COUPLES, JSON.stringify(couples));
}

export function generateCoupleCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return `LOVI-${Array.from(bytes, b => chars[b % 32]).join('')}`;
}

const codeSuffix = (code) => String(code || '').toUpperCase().replace(/^LOVI-?/, '').replace(/[^A-Z0-9]/g, '');
// Matches the $key check in database.rules.json
const emailLookupKey = (email) => String(email || '').trim().toLowerCase().replace(/\./g, ',');

/**
 * Make this account findable by its invite code and email. The lookup records hold only the account id,
 * never the profile. Gives the account a code first if it has none, or an old 4-letter one while unpaired.
 */
async function publishInviteCode(user, profile) {
  const suffix = codeSuffix(profile.coupleCode);
  const isPaired = Boolean(profile.partnerId || profile.coupleId);
  if (!suffix || (!isPaired && suffix.length < 8)) {
    profile.coupleCode = generateCoupleCode();
    if (rtdb) rtdbUpdate(rtdbRef(rtdb, `users/${user.uid}`), { coupleCode: profile.coupleCode }).catch(() => {});
  }
  if (rtdb) {
    try {
      rtdbSet(rtdbRef(rtdb, `invite_codes/${codeSuffix(profile.coupleCode)}`), { id: user.uid }).catch(() => {});
      if (user.email) rtdbSet(rtdbRef(rtdb, `email_lookup/${emailLookupKey(user.email)}`), { id: user.uid }).catch(() => {});
    } catch {}
  }
  await syncFirestorePairing(user.uid, profile);
}

// Firestore rules cannot see the Realtime Database, so keep the pairing fields they check up to date there.
// Waits for the write, otherwise the first reads of an older couple's letters would be refused.
async function syncFirestorePairing(uid, { coupleId = null, partnerId = null }) {
  if (!db) return;
  const flag = `lovi_fs_pairing_${uid}`;
  const value = `${coupleId}|${partnerId}`;
  if (localStorage.getItem(flag) === value) return;
  try {
    await Promise.race([
      setDoc(doc(db, 'users', uid), { coupleId, partnerId }, { merge: true }),
      new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 3000))
    ]);
    localStorage.setItem(flag, value);
  } catch (e) {
    console.warn('[Pairing] Firestore sync will retry next time:', e?.message || e);
  }
}

// =============================================================
// AUTHENTICATION (Sign Up, Sign In, Sign Out, Session)
// =============================================================

/**
 * Create the Lovi profile (local, RTDB, Firestore) for a freshly created Firebase Auth user
 */
async function createUserProfile(user, { name, birthday = '', anniversaryDate = '', ...place }) {
  const inviteCode = generateCoupleCode();
  const home = { ...guessHomeCity(), ...Object.fromEntries(Object.entries(place).filter(([, v]) => v !== undefined && v !== null && v !== '')) };
  const profileData = {
    id: user.uid,
    uid: user.uid,
    email: user.email.toLowerCase(),
    name: name.trim(),
    ...home,
    birthday: birthday || '',
    anniversaryDate: anniversaryDate || '',
    coupleId: null,
    coupleCode: inviteCode,
    partnerId: null,
    setupCompleted: false,
    avatar: {
      skin: '#F3CFB6',
      hairStyle: 'short',
      hairColor: '#3E2723',
      outfit: 'sweater',
      outfitColor: '#A8B9A0',
      accessory: 'none',
      expression: 'smile',
    },
    createdAt: Date.now(),
    updatedAt: Date.now()
  };

  // 1. Instant local storage session & user persistence
  localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify({ userId: user.uid, email: user.email }));
  localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(profileData));
  localStorage.setItem('lovi_user', JSON.stringify(profileData));

  // 2. Realtime Database: the profile first, then its lookup records
  if (rtdb) {
    rtdbSet(rtdbRef(rtdb, `users/${user.uid}`), profileData).catch((e) => console.warn('[Sign up] profile save failed:', e?.message || e));
    publishInviteCode(user, profileData);
  }

  // 3. Firestore background save with quick timeout (won't freeze if quota reached)
  if (db) {
    Promise.race([
      setDoc(doc(db, 'users', user.uid), { ...profileData, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }, { merge: true }),
      new Promise((_, reject) => setTimeout(() => reject(new Error('Firestore timeout')), 1500))
    ]).catch(() => {});
  }

  return { user, profile: profileData };
}

/**
 * Sign up a new user via Firebase Auth and create Firestore profile
 */
export async function backendSignUp({ email, password, name, city = 'My city', timezoneOffset = -(new Date().getTimezoneOffset() / 60), timeZone, latitude, longitude, birthday = '', anniversaryDate = '' }) {
  if (isFirebaseConfigured && auth) {
    const { user } = await createUserWithEmailAndPassword(auth, email.trim(), password);
    resetAllUserData(); // only once the account exists: a failed sign-up must not clear this device
    await updateProfile(user, { displayName: name.trim() }).catch(() => {});
    // A verified email keeps the password working if this person later uses Google with the same address
    sendEmailVerification(user).catch(() => {});
    return createUserProfile(user, { name, city, timezoneOffset, timeZone, latitude, longitude, birthday, anniversaryDate });
  }

  // Local fallback mode
  const users = getLocalUsers();
  const existing = users.find(u => u.email.toLowerCase() === email.trim().toLowerCase());
  if (existing) {
    throw new Error('An account with this email already exists.');
  }
  resetAllUserData();

  const newId = `user-${Date.now()}`;
  const inviteCode = generateCoupleCode();
  const newUser = {
    id: newId,
    email: email.trim().toLowerCase(),
    password,
    name: name.trim(),
    city: city.trim(),
    timezoneOffset: Number(timezoneOffset) || 0,
    birthday: birthday || '',
    anniversaryDate: anniversaryDate || '',
    coupleId: null,
    coupleCode: inviteCode,
    partnerId: null,
    setupCompleted: false,
    avatar: {
      skin: '#F3CFB6',
      hairStyle: 'short',
      hairColor: '#3E2723',
      outfit: 'sweater',
      outfitColor: '#A8B9A0',
      accessory: 'none',
      expression: 'smile',
    }
  };

  users.push(newUser);
  saveLocalUsers(users);
  localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify({ userId: newId, email: newUser.email }));
  return { user: newUser, profile: newUser };
}

/**
 * Load (or repair) the Lovi profile for a signed-in Firebase credential and persist the session
 */
async function finishSignIn(cred) {
  const { user } = cred;
  let profile = { id: user.uid, uid: user.uid, email: user.email, name: user.displayName || 'You' };
  const within = (promise, ms) => Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms))]);

  // The profile decides whether setup and pairing are done, so wait for a slow phone connection
  let saved;
  try { saved = await within(rtdbGet(rtdbRef(rtdb, `users/${user.uid}`)), 10000); } catch { /* handled below */ }
  if (!saved) throw Object.assign(new Error('Profile not loaded'), { code: 'auth/network-request-failed' });
  const loaded = true;
  if (saved.exists()) profile = { ...profile, ...saved.val() };

  if (!profile.coupleCode && db) {
    let old;
    try { old = await within(getDoc(doc(db, 'users', user.uid)), 5000); } catch { /* keep what we have */ }
    if (old?.exists() && old.data().coupleCode) profile = { ...profile, ...old.data() };
    // Signed up, but the profile never reached the server: make it now
    else if (old && !saved.exists()) return { ...(await createUserProfile(user, { name: profile.name })), isNewUser: true };
  }

  if ((!profile.name || profile.name === 'Alex' || profile.name === 'You') && cred.user.displayName) {
    profile.name = cred.user.displayName;
  }

  if (loaded) await publishInviteCode(cred.user, profile);

  localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify({ userId: cred.user.uid, email: cred.user.email }));
  localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(profile));
  localStorage.setItem('lovi_user', JSON.stringify(profile));
  return { user: cred.user, profile };
}

/**
 * Sign in (or sign up on first use) with a Google account via popup
 */
export async function backendSignInWithGoogle() {
  if (!isFirebaseConfigured || !auth) throw Object.assign(new Error('offline'), { code: 'auth/not-configured' });
  const cred = await signInWithPopup(auth, new GoogleAuthProvider());
  if (getAdditionalUserInfo(cred)?.isNewUser) {
    resetAllUserData();
    const res = await createUserProfile(cred.user, { name: cred.user.displayName || 'You' });
    return { ...res, isNewUser: true };
  }
  return finishSignIn(cred);
}

/**
 * Sign in existing user via Firebase Auth
 */
export async function backendSignIn({ email, password }) {
  const clean = (email || '').trim().toLowerCase();

  if (isFirebaseConfigured && auth) {
    const cred = await signInWithEmailAndPassword(auth, clean, password);
    return finishSignIn(cred);
  }

  // Local fallback mode
  const users = getLocalUsers();
  const found = users.find(u => 
    (u.email && u.email.toLowerCase() === clean) ||
    (u.name && u.name.toLowerCase() === clean) ||
    (u.alternateEmail && u.alternateEmail.toLowerCase() === clean)
  );

  if (!found || found.password !== password) {
    throw new Error('Invalid email or password. Please check your credentials.');
  }

  localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify({ userId: found.id, email: found.email }));
  return { user: found, profile: found };
}

/**
 * Email a link that sets a new password. Also how someone who joined with Google adds a password.
 */
export async function backendSendPasswordReset(email) {
  if (!isFirebaseConfigured || !auth) throw Object.assign(new Error('offline'), { code: 'auth/not-configured' });
  await sendPasswordResetEmail(auth, email.trim().toLowerCase());
}

const LOGIN_ERRORS = {
  'auth/invalid-credential': "That email and password don't match. If you joined with Google, use Continue with Google, or set a password with the link below.",
  'auth/email-already-in-use': 'This email already has an account. Sign in instead. If you joined with Google, use Continue with Google.',
  'auth/invalid-email': "That email address doesn't look right. Check it for typos.",
  'auth/weak-password': 'Use at least 6 characters for your password.',
  'auth/too-many-requests': 'Too many tries. Wait a few minutes, or reset your password.',
  'auth/network-request-failed': "Couldn't reach Lovi. Check your connection and try again.",
  'auth/user-disabled': 'This account has been turned off.',
  'auth/popup-blocked': 'Your browser blocked the Google window. Allow pop-ups for this site and try again.',
  'auth/unauthorized-domain': "Google sign-in isn't turned on for this web address yet. Use your email and password for now.",
  'auth/operation-not-allowed': "This way of signing in isn't turned on yet.",
  'auth/not-configured': 'This needs an internet connection to Lovi, which is off in this version.',
  'auth/popup-closed-by-user': '',
  'auth/cancelled-popup-request': ''
};
for (const same of ['wrong-password', 'user-not-found', 'invalid-login-credentials']) LOGIN_ERRORS[`auth/${same}`] = LOGIN_ERRORS['auth/invalid-credential'];
LOGIN_ERRORS['auth/missing-email'] = LOGIN_ERRORS['auth/invalid-email'];
LOGIN_ERRORS['auth/password-does-not-meet-requirements'] = LOGIN_ERRORS['auth/weak-password'];

/** What to tell the person. An empty string means they closed the window themselves: say nothing. */
export function loginErrorMessage(err) {
  if (err?.code in LOGIN_ERRORS) return LOGIN_ERRORS[err.code];
  return err?.code ? 'Signing in did not work. Please try again.' : (err?.message || 'Signing in did not work. Please try again.');
}

/**
 * Sign out user
 */
export async function backendSignOut() {
  if (isFirebaseConfigured && auth) {
    try {
      await fbSignOut(auth);
    } catch (e) {
      console.warn('Firebase signout error:', e);
    }
  }
  localStorage.removeItem(STORAGE_KEYS.SESSION);
  localStorage.removeItem(STORAGE_KEYS.USER);
  localStorage.removeItem(STORAGE_KEYS.PARTNER);
  localStorage.removeItem('lovi_user');
  localStorage.removeItem('lovi_partner');
}

/**
 * Get current session user
 */
export async function backendGetCurrentSession() {
  let fallbackUser = null;
  try {
    const saved = localStorage.getItem('lovi_user');
    if (saved) fallbackUser = JSON.parse(saved);
  } catch {}

  if (isFirebaseConfigured && auth) {
    return new Promise((resolve) => {
      // Safety timeout: if network or backend hangs, resolve with cached fallback within 1200ms
      const timer = setTimeout(() => {
        if (fallbackUser && (fallbackUser.id || fallbackUser.uid) && fallbackUser.id !== 'alex' && fallbackUser.id !== 'sam') {
          resolve({ session: { userId: fallbackUser.id || fallbackUser.uid }, user: fallbackUser, profile: fallbackUser });
        } else {
          resolve(null);
        }
      }, 1200);

      const unsubscribe = onAuthStateChanged(auth, async (user) => {
        clearTimeout(timer);
        unsubscribe();
        // Signed out: ask to sign in again. Carrying on with the saved profile would lose every change made.
        if (!user) return resolve(null);

        try {
          let profile = null;
          let loaded = false; // did the server answer?

          // 1. Ultra-fast RTDB user fetch (UNLIMITED quota, ~30ms)
          if (rtdb) {
            try {
              const rtdbSnap = await Promise.race([
                rtdbGet(rtdbRef(rtdb, `users/${user.uid}`)),
                new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 600))
              ]);
              loaded = true;
              if (rtdbSnap && rtdbSnap.exists()) {
                profile = { id: user.uid, uid: user.uid, email: user.email, ...rtdbSnap.val() };
              }
            } catch (e) {}
          }

          // 2. Firestore fetch fallback with safety timeout race
          if (!profile && db) {
            try {
              const userSnap = await Promise.race([
                getDoc(doc(db, 'users', user.uid)),
                new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 800))
              ]);
              if (userSnap && userSnap.exists()) {
                profile = { id: user.uid, uid: user.uid, email: user.email, ...userSnap.data() };
              }
            } catch (e) {}
          }

          const isSameFallback = Boolean(
            fallbackUser && (
              fallbackUser.id === user.uid || 
              fallbackUser.uid === user.uid || 
              (fallbackUser.email && user.email && fallbackUser.email.toLowerCase() === user.email.toLowerCase())
            )
          );

          if (!profile) {
            profile = { 
              id: user.uid, 
              uid: user.uid, 
              email: user.email, 
              ...(isSameFallback ? fallbackUser : {}),
              name: (isSameFallback ? fallbackUser?.name : null) || user.displayName || (user.email ? user.email.split('@')[0] : 'You')
            };
          } else {
            // Ensure displayName takes precedence if profile name is missing or generic
            if ((!profile.name || profile.name === 'Alex' || profile.name === 'You') && user.displayName) {
              profile.name = user.displayName;
            }
          }

          // The partner disconnected while this device was closed: drop the saved pairing too
          if (profile.isUnpaired) Object.assign(profile, { coupleId: null, partnerId: null });
          if (loaded) await publishInviteCode(user, profile);

          // Persist isUserA flag so role reads are always correct
          if (profile.isUserA !== undefined) {
            try { localStorage.setItem('lovi_is_user_a', String(Boolean(profile.isUserA))); } catch {}
          }
          const merged = { ...(fallbackUser || {}), ...profile, isUnpaired: profile.isUnpaired || null };
          try { localStorage.setItem('lovi_user', JSON.stringify(merged)); } catch {}
          resolve({ session: { userId: user.uid }, user, profile: merged });
        } catch (e) {
          console.warn('Session user fetch note:', e);
          if (fallbackUser) {
            resolve({ session: { userId: user.uid || fallbackUser.id }, user: user || fallbackUser, profile: fallbackUser });
          } else {
            resolve({ session: { userId: user.uid }, user, profile: { id: user.uid, uid: user.uid, email: user.email } });
          }
        }
      });
    });
  }

  // Local fallback
  try {
    if (fallbackUser && (fallbackUser.id || fallbackUser.uid)) {
      return { session: { userId: fallbackUser.id || fallbackUser.uid }, user: fallbackUser, profile: fallbackUser };
    }
    const sessionStr = localStorage.getItem(STORAGE_KEYS.SESSION);
    if (!sessionStr) return null;
    const { userId } = JSON.parse(sessionStr);
    const users = getLocalUsers();
    let user = users.find(u => u.id === userId);
    if (!user) return null;
    if (!user.coupleCode) {
      user.coupleCode = generateCoupleCode();
      saveLocalUsers(users);
    }
    return { session: { userId }, user, profile: user };
  } catch {
    return null;
  }
}

/**
 * Update user profile
 */
export async function backendUpdateUserProfile(userId, updates = {}) {
  const cleanUid = (auth && auth.currentUser) 
    ? auth.currentUser.uid 
    : (userId && userId !== 'alex' && userId !== 'sam' && userId !== 'user-alex' && userId !== 'user-sam' ? userId : (userId || null));
  if (!cleanUid) return;

  const rawDataToSave = {
    ...updates,
    id: cleanUid,
    uid: cleanUid,
    updatedAt: serverTimestamp()
  };

  if (updates.avatar) {
    rawDataToSave.avatar = updates.avatar;
    rawDataToSave.avatar_data = updates.avatar;
  }

  if (updates.currentMood) {
    rawDataToSave.currentMood = updates.currentMood;
    rawDataToSave.current_mood = updates.currentMood;
    rawDataToSave.mood = updates.currentMood;
    rawDataToSave.moodUpdatedAt = updates.moodUpdatedAt || Date.now();
    rawDataToSave.mood_updated_at = updates.moodUpdatedAt || Date.now();
  }

  const dataToSave = sanitizeForFirestore(rawDataToSave);

  if (isFirebaseConfigured && db) {
    try {
      const userRef = doc(db, 'users', cleanUid);
      let coupleId = updates.coupleId;
      if (!coupleId) {
        try {
          const saved = localStorage.getItem('lovi_user');
          if (saved) {
            const parsed = JSON.parse(saved);
            coupleId = parsed.coupleId || parsed.couple_id;
          }
        } catch {}
      }

      const writes = [setDoc(userRef, dataToSave, { merge: true })];

      if (rtdb && cleanUid) {
        try {
          const rtdbUserData = sanitizeForFirestore({
            ...rawDataToSave,
            updatedAt: Date.now()
          });
          rtdbUpdate(rtdbRef(rtdb, `users/${cleanUid}`), rtdbUserData).catch((err) => console.warn('rtdb user update err:', err));
        } catch (e) {}
      }

      if (coupleId) {
        const coupleRef = doc(db, 'couples', coupleId);
        let isUserA = true;
        if (updates.isUserA !== undefined) {
          isUserA = Boolean(updates.isUserA);
        } else {
          // Prefer the persistent flag set during pairing
          const storedFlag = typeof window !== 'undefined' ? localStorage.getItem('lovi_is_user_a') : null;
          if (storedFlag !== null) {
            isUserA = storedFlag === 'true';
          } else {
            // Fallback: read from saved user profile
            try {
              const savedUser = localStorage.getItem('lovi_user');
              if (savedUser) {
                const u = JSON.parse(savedUser);
                if (u.isUserA !== undefined) {
                  isUserA = Boolean(u.isUserA);
                }
              }
            } catch {}
          }
        }

        const coupleUpdates = {
          updatedAt: serverTimestamp()
        };
        if (updates.name) {
          coupleUpdates[isUserA ? 'userAName' : 'userBName'] = updates.name;
        }
        if (updates.city) {
          coupleUpdates[isUserA ? 'userACity' : 'userBCity'] = updates.city;
        }
        if (updates.timeZone || updates.timezone) {
          coupleUpdates[isUserA ? 'userATimezone' : 'userBTimezone'] = updates.timeZone || updates.timezone;
        }
        if (typeof updates.timezoneOffset === 'number') {
          coupleUpdates[isUserA ? 'userATimezoneOffset' : 'userBTimezoneOffset'] = updates.timezoneOffset;
        }
        if (updates.currentMood) {
          coupleUpdates[isUserA ? 'userAMood' : 'userBMood'] = updates.currentMood;
          coupleUpdates[isUserA ? 'userAMoodUpdatedAt' : 'userBMoodUpdatedAt'] = updates.moodUpdatedAt || Date.now();
        }
        if (updates.avatar) {
          coupleUpdates[isUserA ? 'userAAvatar' : 'userBAvatar'] = updates.avatar;
          coupleUpdates[`members/${cleanUid}/avatar`] = updates.avatar;
        }
        if (updates.currentActivity) {
          coupleUpdates[isUserA ? 'userAActivity' : 'userBActivity'] = updates.currentActivity;
        }
        if (updates.lastActive) {
          coupleUpdates[isUserA ? 'userALastActive' : 'userBLastActive'] = updates.lastActive;
        }
        if (updates.anniversaryDate || updates.anniversary_date) {
          coupleUpdates.anniversaryDate = updates.anniversaryDate || updates.anniversary_date;
        }
        if (updates.reunionConfig) {
          coupleUpdates.reunionConfig = updates.reunionConfig;
          if (updates.reunionConfig.reunionDate) coupleUpdates.reunionDate = updates.reunionConfig.reunionDate;
          if (updates.reunionConfig.reunionCity) coupleUpdates.reunionCity = updates.reunionConfig.reunionCity;
          if (updates.reunionConfig.reunionTime) coupleUpdates.reunionTime = updates.reunionConfig.reunionTime;
          if (updates.reunionConfig.reunionTitle) coupleUpdates.reunionTitle = updates.reunionConfig.reunionTitle;
        } else {
          if (updates.reunionDate) coupleUpdates.reunionDate = updates.reunionDate;
          if (updates.reunionCity) coupleUpdates.reunionCity = updates.reunionCity;
          if (updates.reunionTime) coupleUpdates.reunionTime = updates.reunionTime;
          if (updates.reunionTitle) coupleUpdates.reunionTitle = updates.reunionTitle;
        }

        const sanitizedCoupleUpdates = sanitizeForFirestore(coupleUpdates);
        writes.push(setDoc(coupleRef, sanitizedCoupleUpdates, { merge: true }));

        if (rtdb) {
          try {
            const rtdbCoupleUpdates = sanitizeForFirestore({
              ...coupleUpdates,
              updatedAt: Date.now()
            });
            rtdbUpdate(rtdbRef(rtdb, `couples/${coupleId}`), rtdbCoupleUpdates).catch((err) => console.warn('rtdb couple update err:', err));
          } catch (e) {}
        }

        if (typeof window !== 'undefined' && window.BroadcastChannel) {
          try {
            broadcastViaPooledChannel(`lovi_couple_doc_${coupleId}`, { ...coupleUpdates, _senderTabId: LOVI_TAB_ID });
          } catch {}
        }
      }

      await Promise.race([
        Promise.all(writes),
        new Promise(resolve => setTimeout(resolve, 2000))
      ]);
    } catch (e) {
      console.error('Firebase profile update error:', e);
    }
  }

  // Local storage cache & fallback
  try {
    const localUserStr = localStorage.getItem('lovi_user');
    if (localUserStr) {
      const localUser = JSON.parse(localUserStr);
      if (!localUser.id || localUser.id === cleanUid || localUser.uid === cleanUid || localUser.id === 'alex' || localUser.id === userId) {
        const mergedLocal = {
          ...localUser,
          ...updates,
          id: cleanUid,
          uid: cleanUid,
          avatar: updates.avatar ? { ...(localUser.avatar || {}), ...updates.avatar } : localUser.avatar,
          avatar_data: updates.avatar ? { ...(localUser.avatar_data || {}), ...updates.avatar } : localUser.avatar_data
        };
        localStorage.setItem('lovi_user', JSON.stringify(mergedLocal));
      }
    }
  } catch (e) {}

  const users = getLocalUsers();
  const idx = users.findIndex(u => u.id === cleanUid || u.id === userId);
  if (idx !== -1) {
    users[idx] = { 
      ...users[idx], 
      ...updates,
      avatar: updates.avatar ? { ...(users[idx].avatar || {}), ...updates.avatar } : users[idx].avatar
    };
    saveLocalUsers(users);
  }

  // Always broadcast via BroadcastChannel so other tabs / windows update with 0ms latency
  if (typeof window !== 'undefined' && window.BroadcastChannel) {
    try {
      let cachedUser = null;
      try {
        const uStr = localStorage.getItem('lovi_user');
        if (uStr) cachedUser = JSON.parse(uStr);
      } catch {}
      const fullUser = idx !== -1 ? users[idx] : { ...(cachedUser || {}), id: cleanUid, ...updates };
      broadcastViaPooledChannel(`lovi_live_user_${cleanUid}`, { ...fullUser, _senderTabId: LOVI_TAB_ID });
    } catch {}
  }
}

// =============================================================
// COUPLE PAIRING & REALTIME PARTNER SYNC
// =============================================================

/**
 * Pair with a partner using their invite code or email
 * Accepts either backendPairWithCode(code) OR backendPairWithCode(userId, code)
 */
export async function backendPairWithCode(arg1, arg2) {
  // Support both (inviteCode) and (userIdOrObject, inviteCode)
  let cleanInput = '';
  let callerUser = null;

  if (arg2 !== undefined) {
    cleanInput = (arg2 || '').trim();
    if (typeof arg1 === 'object' && arg1 !== null) {
      callerUser = arg1;
    } else if (typeof arg1 === 'string') {
      callerUser = { id: arg1 };
    }
  } else {
    cleanInput = (arg1 || '').trim();
  }

  if (!cleanInput) throw new Error('Please enter your partner’s couple invite code or email.');

  const rawInput = (cleanInput || '').trim();
  const upperInput = rawInput.toUpperCase().replace(/\s+/g, '');
  const codeOnly = upperInput.replace(/^LOVI-?/, '').replace(/[^A-Z0-9]/g, '');
  const formattedCode = `LOVI-${codeOnly}`;
  const cleanEmail = rawInput.toLowerCase();

  // Resolve current session / user
  let currentUser = {};
  try {
    const saved = localStorage.getItem('lovi_user') || localStorage.getItem(STORAGE_KEYS.USER);
    if (saved) currentUser = JSON.parse(saved);
  } catch (e) {}
  if (callerUser && typeof callerUser === 'object') {
    currentUser = { ...currentUser, ...callerUser };
  }
  if (!currentUser?.id && !currentUser?.uid) {
    const currentSession = await backendGetCurrentSession();
    currentUser = { ...(currentSession?.profile || currentSession?.user || {}), ...currentUser };
  }

  if (!currentUser?.id && !currentUser?.uid) {
    throw new Error('Please sign in before pairing with your partner.');
  }

  const currentUserId = currentUser.id || currentUser.uid;

  if (isFirebaseConfigured) {
    let partnerId = null;

    const isEmail = rawInput.includes('@');
    if (rtdb) {
      const lookup = isEmail ? `email_lookup/${emailLookupKey(rawInput)}` : `invite_codes/${codeOnly}`;
      try {
        const snap = await rtdbGet(rtdbRef(rtdb, lookup));
        partnerId = snap.exists() ? snap.val().id : null;
      } catch (e) {
        console.warn('[Pairing] lookup note:', e?.message || e);
      }
    }

    // 3. Fallback: Demo sweetheart codes
    if (!partnerId && (upperInput === 'LOVI-7580-TWIN' || upperInput === 'LOVI-LINK' || upperInput.includes('TWIN'))) {
      const demoPartner = {
        id: 'partner_maya_twin',
        name: 'Maya',
        email: 'maya.sweetheart@lovi.app',
        city: 'Tokyo, Japan',
        timezoneOffset: 9,
        coupleCode: 'LOVI-7580-TWIN',
        gender: 'female',
        isPaired: true
      };
      const coupleId = `couple_${[currentUserId, demoPartner.id].sort().join('_')}`;
      if (db) {
        updateDoc(doc(db, 'users', currentUserId), {
          coupleId,
          partnerId: demoPartner.id,
          updatedAt: serverTimestamp()
        }).catch(() => {});
      }
      if (rtdb) {
        rtdbUpdate(rtdbRef(rtdb, `users/${currentUserId}`), {
          coupleId,
          partnerId: demoPartner.id
        }).catch(() => {});
      }
      
      const coupleResult = {
        id: coupleId,
        code: 'LOVI-7580-TWIN',
        anniversaryDate: currentUser.anniversaryDate || new Date().toISOString().split('T')[0]
      };
      
      localStorage.setItem('lovi_partner', JSON.stringify(demoPartner));
      localStorage.setItem('lovi_skip_pairing', 'false');
      return { id: coupleId, code: 'LOVI-7580-TWIN', couple: coupleResult, partner: demoPartner };
    }

    if (!partnerId) {
      throw new Error(isEmail
        ? `No Lovi account was found for ${cleanEmail}. Ask your partner to sign up or open Lovi once, then try again.`
        : `Invite code "${cleanInput}" was not found. Ask your partner to open Lovi and send you the code it shows now.`);
    }
    if (partnerId === currentUserId) {
      throw new Error('You cannot pair with your own invite code. Share it with your partner!');
    }

    const mySnap = await rtdbGet(rtdbRef(rtdb, `users/${currentUserId}`));
    const me = mySnap.val() || {};
    currentUser = { ...currentUser, ...me };

    // Whoever shared the code is user A. Re-linking the same partner keeps the roles they already had.
    const relinking = me.partnerId === partnerId;
    const iAmUserA = relinking && me.isUserA === true;
    const coupleId = relinking && me.coupleId ? me.coupleId : `couple_${[currentUserId, partnerId].sort().join('_')}`;

    // Proof for the database rules: their invite code, or for an email, that they entered my email too
    await rtdbUpdate(rtdbRef(rtdb, `users/${currentUserId}`), isEmail ? { pairEmail: cleanEmail } : { joinCode: `LOVI-${codeOnly}` });

    if (me.partnerId && !relinking) await unlinkPartner(me.partnerId).catch(() => {});

    // Both profiles change together or not at all
    const mine = `users/${currentUserId}`;
    const theirs = `users/${partnerId}`;
    try {
      await rtdbUpdate(rtdbRef(rtdb), {
        [`${mine}/coupleId`]: coupleId,
        [`${mine}/partnerId`]: partnerId,
        [`${mine}/isUserA`]: iAmUserA,
        [`${mine}/isUnpaired`]: null,
        [`${mine}/pairEmail`]: null,
        [`${theirs}/coupleId`]: coupleId,
        [`${theirs}/partnerId`]: currentUserId,
        [`${theirs}/isUserA`]: !iAmUserA,
        [`${theirs}/isUnpaired`]: null,
        [`${theirs}/pairEmail`]: null
      });
    } catch (e) {
      if (!/permission/i.test(`${e?.code} ${e?.message}`)) throw new Error('Could not connect. Check your internet and try again.');
      throw new Error(isEmail
        ? `Almost there. Now ask your partner to enter your email (${auth?.currentUser?.email || currentUser.email}) in their Lovi, and you will be connected. If they already have a partner in Lovi, they need to disconnect first.`
        : 'This code cannot be used right now. Your partner may already be connected to someone, or has a newer code. Ask them to check their Lovi.');
    }
    await syncFirestorePairing(currentUserId, { coupleId, partnerId });

    // Connected, so their profile can now be read
    const partnerSnap = await rtdbGet(rtdbRef(rtdb, theirs)).catch(() => null);
    const partner = { ...(partnerSnap?.val() || {}), id: partnerId, uid: partnerId };
    const anniversaryDate = partner.anniversaryDate || currentUser.anniversaryDate || new Date().toISOString().split('T')[0];
    rtdbUpdate(rtdbRef(rtdb), { [`${mine}/anniversaryDate`]: anniversaryDate, [`${theirs}/anniversaryDate`]: anniversaryDate }).catch(() => {});

    const [userA, userB] = iAmUserA ? [currentUser, partner] : [partner, currentUser];
    const [userAId, userBId] = iAmUserA ? [currentUserId, partnerId] : [partnerId, currentUserId];
    const nameOf = (u) => u.name || u.display_name || 'Partner';
    const avatarOf = (u) => u.avatar || u.avatar_data || {};
    const moodOf = (u) => u.currentMood || u.mood || 'peaceful';
    const couplePayload = sanitizeForFirestore({
      id: coupleId,
      userAId,
      userBId,
      userAName: nameOf(userA),
      userBName: nameOf(userB),
      userACity: userA.city || '',
      userBCity: userB.city || '',
      userATimezoneOffset: userA.timezoneOffset || 0,
      userBTimezoneOffset: userB.timezoneOffset || 0,
      userAAvatar: avatarOf(userA),
      userBAvatar: avatarOf(userB),
      members: {
        [userAId]: { id: userAId, name: nameOf(userA), avatar: avatarOf(userA) },
        [userBId]: { id: userBId, name: nameOf(userB), avatar: avatarOf(userB) }
      },
      userAMood: moodOf(userA),
      userBMood: moodOf(userB),
      userAActivity: 'auto',
      userBActivity: 'auto',
      anniversaryDate
    });
    // update, not set: re-linking must keep the couple's songs and reunion plans
    rtdbUpdate(rtdbRef(rtdb, `couples/${coupleId}`), { ...couplePayload, updatedAt: Date.now() })
      .catch((e) => console.warn('[Pairing] couple record note:', e?.message || e));
    if (db) {
      setDoc(doc(db, 'couples', coupleId), { ...couplePayload, updatedAt: serverTimestamp() }, { merge: true })
        .catch((e) => console.warn('[Pairing] couple record note:', e?.message || e));
    }

    const updatedCurrent = { ...currentUser, id: currentUserId, uid: currentUserId, coupleId, partnerId, isUserA: iAmUserA, isUnpaired: null, anniversaryDate };
    try {
      localStorage.setItem('lovi_is_user_a', String(iAmUserA));
      localStorage.setItem('lovi_partner', JSON.stringify(partner));
      localStorage.setItem('lovi_user', JSON.stringify(updatedCurrent));
      localStorage.removeItem('lovi_skip_pairing');
    } catch {}

    // The partner's device notices through its own profile listener; this also tells other open tabs
    broadcastLiveEvent('PARTNER_PAIRED', { coupleId, pairedBy: currentUserId, userAId, userBId, timestamp: Date.now() }).catch(() => {});

    const code = currentUser.coupleCode; // each person keeps their own code
    return { id: coupleId, code, couple: { id: coupleId, code, anniversaryDate }, partner: { ...partner, isPaired: true } };
  }

  // Local offline fallback
  const cleanCode = formattedCode;
  const users = getLocalUsers();
  const partner = users.find(u => 
    (u.coupleCode === cleanCode || (u.email && u.email.toLowerCase() === cleanEmail)) && 
    u.id !== currentUserId
  );

  if (!partner) {
    if (cleanCode === 'LOVI-7580-TWIN' || cleanCode === 'LOVI-LINK' || cleanCode.includes('TWIN')) {
      const demoPartner = {
        id: 'partner_maya_twin',
        name: 'Maya',
        email: 'maya.sweetheart@lovi.app',
        city: 'Tokyo, Japan',
        timezoneOffset: 9,
        coupleCode: 'LOVI-7580-TWIN',
        gender: 'female',
        isPaired: true
      };
      const coupleId = `couple-${Date.now()}`;
      const coupleData = { id: coupleId, code: 'LOVI-7580-TWIN' };
      localStorage.setItem('lovi_partner', JSON.stringify(demoPartner));
      localStorage.removeItem('lovi_skip_pairing');
      return { id: coupleId, code: 'LOVI-7580-TWIN', couple: coupleData, partner: demoPartner };
    }
    throw new Error(`Invite code or email "${cleanInput}" was not found.`);
  }

  const coupleId = partner.coupleId || `couple-${Date.now()}`;
  partner.coupleId = coupleId;
  partner.partnerId = currentUserId;

  const me = users.find(u => u.id === currentUserId);
  if (me) {
    me.coupleId = coupleId;
    me.coupleCode = partner.coupleCode || cleanCode;
    me.partnerId = partner.id;
  }

  const couples = getLocalCouples();
  couples.push({
    id: coupleId,
    code: partner.coupleCode || cleanCode,
    userAId: partner.id,
    userBId: currentUserId,
    anniversaryDate: partner.anniversaryDate || me?.anniversaryDate || ''
  });

  saveLocalUsers(users);
  saveLocalCouples(couples);
  localStorage.setItem(STORAGE_KEYS.PARTNER, JSON.stringify(partner));
  localStorage.setItem('lovi_partner', JSON.stringify(partner));
  localStorage.removeItem('lovi_skip_pairing');

  const coupleData = { id: coupleId, code: partner.coupleCode || cleanCode };
  return { id: coupleId, code: partner.coupleCode || cleanCode, couple: coupleData, partner };
}

export async function backendPairWithEmail(arg1, arg2) {
  return backendPairWithCode(arg1, arg2);
}

// Clears the other side of a pairing. Dropping their code too means nobody can reconnect with an old one.
function unlinkPartner(partnerId) {
  return rtdbUpdate(rtdbRef(rtdb, `users/${partnerId}`), {
    coupleId: null, partnerId: null, isPaired: false, isUnpaired: true, coupleCode: null, pairEmail: null
  });
}

/**
 * Cleanly unpair/disconnect partner for the current user across RTDB, Firestore, and storage
 */
export async function backendUnpairPartner(userId) {
  let currentUserId = userId;
  if (!currentUserId && auth?.currentUser) currentUserId = auth.currentUser.uid;
  if (!currentUserId && typeof window !== 'undefined') {
    try {
      const u = JSON.parse(localStorage.getItem('lovi_user') || '{}');
      currentUserId = u.id || u.uid;
    } catch {}
  }
  if (!currentUserId) return;

  let partnerId = null;
  let coupleId = null;
  if (typeof window !== 'undefined') {
    try {
      const u = JSON.parse(localStorage.getItem('lovi_user') || '{}');
      const p = JSON.parse(localStorage.getItem('lovi_partner') || '{}');
      partnerId = u.partnerId || u.partner_id || p.id || p.uid;
      coupleId = u.coupleId || u.couple_id || p.coupleId;
    } catch {}
  }

  // 1. Both profiles, each on its own: a partner who already left must not block this side
  const newCode = generateCoupleCode();
  if (rtdb) {
    const oldCode = await rtdbGet(rtdbRef(rtdb, `users/${currentUserId}/coupleCode`)).then(x => x.val()).catch(() => null);
    if (partnerId) await unlinkPartner(partnerId).catch(() => {});
    await rtdbUpdate(rtdbRef(rtdb, `users/${currentUserId}`), {
      coupleId: null, partnerId: null, isPaired: false, isUnpaired: true, coupleCode: newCode, pairEmail: null, joinCode: null
    });
    if (oldCode) rtdbRemove(rtdbRef(rtdb, `invite_codes/${codeSuffix(oldCode)}`)).catch(() => {});
    if (auth?.currentUser) publishInviteCode(auth.currentUser, { coupleCode: newCode });
    if (coupleId) rtdbUpdate(rtdbRef(rtdb, `couples/${coupleId}`), { unpairedAt: Date.now() }).catch(() => {});
  }

  // 3. Clear local storage
  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem('lovi_partner');
      localStorage.removeItem(STORAGE_KEYS.PARTNER);
      const u = JSON.parse(localStorage.getItem('lovi_user') || '{}');
      const updated = { ...u, coupleId: null, partnerId: null, isPaired: false, ...(rtdb ? { coupleCode: newCode } : {}) };
      localStorage.setItem('lovi_user', JSON.stringify(updated));
      localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(updated));
    } catch {}
  }

  // 4. Live event notification
  try {
    broadcastLiveEvent('PARTNER_UNPAIRED', {
      unpairedBy: currentUserId,
      partnerId,
      coupleId,
      timestamp: Date.now()
    });
  } catch {}
}

/**
 * Get Partner profile
 */
export async function backendGetPartner(userObj) {
  if (!userObj) return null;

  let cachedPartner = null;
  try {
    const saved = localStorage.getItem('lovi_partner');
    if (saved) cachedPartner = JSON.parse(saved);
  } catch {}

  const currentUid = (auth && auth.currentUser) ? auth.currentUser.uid : (userObj.id || userObj.uid);
  let partnerId = userObj.partnerId || userObj.partner_id;

  // If user has no couple or partner assigned at all, return null (prevent stale ghost partner)
  if (!partnerId && !userObj.coupleId && !userObj.couple_id) {
    return null;
  }

  // If cached partner belongs to a different partner ID, invalidate cached partner immediately!
  if (cachedPartner && partnerId && String(cachedPartner.id || cachedPartner.uid || '') !== String(partnerId)) {
    cachedPartner = null;
  }
  if (!partnerId && cachedPartner?.id) {
    partnerId = cachedPartner.id;
  }
  let coupleData = null;

  let pData = {};

  // 1. Ultra-fast Realtime Database retrieval (< 30ms, zero quota limit!)
  if (rtdb) {
    const cId = userObj.coupleId || userObj.couple_id || cachedPartner?.coupleId;
    if (cId) {
      try {
        const snap = await Promise.race([
          rtdbGet(rtdbRef(rtdb, `couples/${cId}`)),
          new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 350))
        ]);
        if (snap && snap.exists()) {
          coupleData = snap.val();
          if (!partnerId) {
            partnerId = coupleData.userAId === currentUid ? coupleData.userBId : coupleData.userAId;
          }
        }
      } catch (e) {}
    }

    if (partnerId) {
      try {
        const snapP = await Promise.race([
          rtdbGet(rtdbRef(rtdb, `users/${partnerId}`)),
          new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 350))
        ]);
        if (snapP && snapP.exists()) {
          pData = snapP.val() || {};
        }
      } catch (e) {}
    }
  }

  // 2. Fallback to Firestore with fast 350ms timeout race (prevents stall on quota limits)
  const isPDataAvatarDefault = !pData.avatar || isDefaultAvatar(pData.avatar);
  if (isFirebaseConfigured && db && (!coupleData || Object.keys(pData).length === 0 || isPDataAvatarDefault)) {
    try {
      const cId = userObj.coupleId || userObj.couple_id || cachedPartner?.coupleId;
      if (cId && !coupleData) {
        try {
          const coupleSnap = await Promise.race([
            getDoc(doc(db, 'couples', cId)),
            new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 350))
          ]);
          if (coupleSnap && coupleSnap.exists()) {
            coupleData = coupleSnap.data();
            if (!partnerId) {
              partnerId = coupleData.userAId === currentUid ? coupleData.userBId : coupleData.userAId;
            }
          }
        } catch (e) {}
      }

      if (partnerId && (Object.keys(pData).length === 0 || isPDataAvatarDefault)) {
        try {
          const snap = await Promise.race([
            getDoc(doc(db, 'users', partnerId)),
            new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 350))
          ]);
          if (snap && snap.exists()) {
            const fsData = snap.data() || {};
            // If Firestore has a customized avatar, adopt it over RTDB's default
            if (fsData.avatar && !isDefaultAvatar(fsData.avatar)) {
              pData = { ...pData, ...fsData };
            } else if (Object.keys(pData).length === 0) {
              pData = fsData;
            }
          }
        } catch (e) {}
      }
    } catch (e) {
      // Fast fallback
    }
  }

  // 3. Assemble complete partner profile
  if (partnerId || coupleData || cachedPartner) {
    if (cachedPartner && partnerId && String(cachedPartner.id || cachedPartner.uid || '') !== String(partnerId)) {
      cachedPartner = null;
    }
    const isPartnerUserA = coupleData && String(coupleData.userAId || '').trim() === String(partnerId).trim();
    const coupleMood = coupleData ? (isPartnerUserA ? coupleData.userAMood : coupleData.userBMood) : null;
    const coupleMoodTime = coupleData ? (isPartnerUserA ? coupleData.userAMoodUpdatedAt : coupleData.userBMoodUpdatedAt) : null;
    const memberAvatar = coupleData?.members?.[partnerId]?.avatar;
    const coupleAvatar = memberAvatar || (coupleData ? (isPartnerUserA ? coupleData.userAAvatar : coupleData.userBAvatar) : null);
    const coupleName = coupleData ? (isPartnerUserA ? coupleData.userAName : coupleData.userBName) : null;
    const coupleCity = coupleData ? (isPartnerUserA ? coupleData.userACity : coupleData.userBCity) : null;
    const coupleTz = coupleData ? (isPartnerUserA ? coupleData.userATimezoneOffset : coupleData.userBTimezoneOffset) : null;
    const coupleIanaTz = coupleData ? (isPartnerUserA ? coupleData.userATimezone : coupleData.userBTimezone) : null;
    const coupleAct = coupleData ? (isPartnerUserA ? coupleData.userAActivity : coupleData.userBActivity) : null;
    const coupleLastActive = coupleData ? (isPartnerUserA ? coupleData.userALastActive : coupleData.userBLastActive) : null;

    if (Object.keys(pData).length > 0 || coupleData || cachedPartner) {
      const rawAvatars = [
        cachedPartner?.avatar,
        pData.avatar_data,
        pData.avatar,
        coupleAvatar
      ].filter(a => a && typeof a === 'object' && Object.keys(a).length > 0);

      // Prioritize customized avatars so a default uncustomized placeholder never clobbers customized outfit
      const customAvatars = rawAvatars.filter(a => !isDefaultAvatar(a));
      const targetAvatars = customAvatars.length > 0 ? customAvatars : rawAvatars;
      const mergedAvatar = targetAvatars.reduce((acc, curr) => ({ ...acc, ...curr }), {});

      // Strip avatar fields from pData before spreading — mergedAvatar already has the correct result
      const { avatar: _a, avatar_data: _ad, ...pDataNoAvatar } = pData;

      const fullPartner = { 
        ...(cachedPartner || {}),
        id: partnerId || coupleData?.userBId || cachedPartner?.id, 
        uid: partnerId || coupleData?.userBId || cachedPartner?.uid, 
        name: pData.name || pData.display_name || coupleName || cachedPartner?.name || 'Your Partner',
        city: pData.city || coupleCity || cachedPartner?.city || 'Partner City',
        timeZone: pData.timeZone || pData.timezone || coupleIanaTz || cachedPartner?.timeZone || null,
        timezoneOffset: typeof pData.timezoneOffset === 'number' ? pData.timezoneOffset : (typeof coupleTz === 'number' ? coupleTz : (cachedPartner?.timezoneOffset ?? 9)),
        ...pDataNoAvatar, 
        avatar: mergedAvatar,
        currentMood: coupleMood || pData.currentMood || pData.current_mood || pData.mood || cachedPartner?.currentMood || 'peaceful',
        moodUpdatedAt: coupleMoodTime || pData.moodUpdatedAt || pData.mood_updated_at || cachedPartner?.moodUpdatedAt || Date.now(),
        currentActivity: coupleAct || pData.currentActivity || pData.current_activity || cachedPartner?.currentActivity || 'auto',
        lastActive: coupleLastActive || pData.lastActive || pData.last_active || cachedPartner?.lastActive || Date.now(),
        isPaired: true 
      };

      try { localStorage.setItem('lovi_partner', JSON.stringify(fullPartner)); } catch {}
      return fullPartner;
    }
  }

  if (cachedPartner) return { ...cachedPartner, isPaired: true };

  // Local fallback
  const users = getLocalUsers();
  if (!partnerId && (userObj.coupleId || userObj.couple_id)) {
    const cId = userObj.coupleId || userObj.couple_id;
    const couples = getLocalCouples();
    const c = couples.find(cp => cp.id === cId);
    if (c) {
      const currentUid = userObj.id || userObj.uid;
      partnerId = c.userAId === currentUid ? c.userBId : c.userAId;
    }
  }
  const partner = users.find(u => u.id === partnerId);
  return partner ? { ...partner, isPaired: true } : null;
}

// =============================================================
// REALTIME LIVE EVENT BROADCASTING (Firestore onSnapshot)
// =============================================================


export async function backendSendPoke(coupleId, fromUser) {
  if (!coupleId || !isFirebaseConfigured || !db) return;
  try {
    const coupleRef = doc(db, 'couples', coupleId);
    await setDoc(coupleRef, {
      lastPoke: {
        fromId: fromUser?.id || fromUser?.uid,
        fromName: fromUser?.name || 'Your partner',
        timestamp: Date.now()
      }
    }, { merge: true });
  } catch (e) {
    console.warn('backendSendPoke error:', e);
  }
}

export async function backendUpdateCouplePhotobooth(coupleId, boothData = {}) {
  if (!coupleId) return;
  const payload = { ...boothData, timestamp: Date.now() };

  // Always broadcast cross-tab instantly (works even without Firebase)
  if (typeof window !== 'undefined' && window.BroadcastChannel) {
    try {
      broadcastViaPooledChannel(`lovi_couple_doc_${coupleId}`, { photobooth: payload, _senderTabId: LOVI_TAB_ID });
    } catch {}
  }

  if (!isFirebaseConfigured || !db) return;
  try {
    const coupleRef = doc(db, 'couples', coupleId);
    await setDoc(coupleRef, sanitizeForFirestore({
      photobooth: payload
    }), { merge: true });
  } catch (e) {
    console.warn('backendUpdateCouplePhotobooth error:', e);
  }
}

/**
 * Direct Couple Document Updater
 * Atomically updates couple attributes (anniversaryDate, userAAvatar, userBAvatar, etc.)
 * and notifies both partner devices in real time.
 */
export async function backendUpdateCouple(coupleId, updates = {}) {
  if (!coupleId) return;
  try {
    if (isFirebaseConfigured && db) {
      const coupleRef = doc(db, 'couples', coupleId);
      const payload = sanitizeForFirestore({
        ...updates,
        updatedAt: serverTimestamp()
      });
      await setDoc(coupleRef, payload, { merge: true });
    }

    if (rtdb) {
      try {
        rtdbUpdate(rtdbRef(rtdb, `couples/${coupleId}`), sanitizeForFirestore({ ...updates, updatedAt: Date.now() })).catch(() => {});
      } catch (e) {}
    }

    if (typeof window !== 'undefined' && window.BroadcastChannel) {
      try {
        broadcastViaPooledChannel(`lovi_couple_doc_${coupleId}`, { ...updates, _senderTabId: LOVI_TAB_ID });
      } catch {}
    }
  } catch (e) {
    console.warn('backendUpdateCouple error:', e);
  }
}

// Accounts without a partner get a channel of their own, so no two couples ever share one.
export function getSoloKey() {
  try {
    const u = JSON.parse(localStorage.getItem('lovi_user') || '{}');
    return `solo_${u.id || u.uid || LOVI_TAB_ID}`;
  } catch {
    return `solo_${LOVI_TAB_ID}`;
  }
}

// 'default' and 'shared_couple_room' mean "no partner yet": never let those reach a shared record.
function privateStoreId(coupleId) {
  return !coupleId || coupleId === 'default' || coupleId === 'shared_couple_room' ? getSoloKey() : coupleId;
}

let activeRealtimeChannel = null;

export function setRealtimeCoupleChannel(coupleId) {
  activeRealtimeChannel = coupleId ? `couple_${coupleId}` : null;
  return activeRealtimeChannel;
}

// Shared clock: Firebase's measured offset between this device and the server (ms precision),
// so two phones can agree on "flash at T" even when their own clocks differ by seconds.
let _serverOffsetMs = 0;
let _serverOffsetListening = false;
export function sharedNow() {
  if (!_serverOffsetListening && rtdb) {
    _serverOffsetListening = true;
    try {
      rtdbOnValue(rtdbRef(rtdb, '.info/serverTimeOffset'), (snap) => { _serverOffsetMs = Number(snap.val()) || 0; });
    } catch {}
  }
  return Date.now() + _serverOffsetMs;
}

// Events that must never be overwritten by the next one (the live_events slot keeps only the latest).
// They go to a per-message queue instead; frames are large, so they also skip the localStorage bus.
const QUEUED_EVENT_TYPES = new Set([
  'PHOTOBOOTH_SYNC_START',
  'PHOTOBOOTH_FRAME_EXCHANGE',
  'PHOTOBOOTH_FINAL_DEVELOPED',
  'PHOTOBOOTH_REPLAY_SAVED',
  'PHOTOBOOTH_STEP_SYNC',
  'PHOTOBOOTH_SAVED',
]);
const QUEUE_KEEP_MS = 2 * 60 * 1000;

let _slotCount = 0;
const sendToSlot = (path, payload) => rtdbSet(
  rtdbRef(rtdb, `${path}/${auth?.currentUser?.uid || LOVI_TAB_ID}`),
  { ...payload, _n: `${LOVI_TAB_ID}_${++_slotCount}` }
).catch(() => {});
const listenToSlots = (path, onMessage) => {
  const read = createSlotReader();
  return rtdbOnValue(rtdbRef(rtdb, path), (snapshot) => read(snapshot.val()).forEach(onMessage));
};

export async function broadcastLiveEvent(channelOrType, eventData) {
  let eventPayload = {};
  let channel = activeRealtimeChannel;

  if (typeof channelOrType === 'string' && eventData !== undefined) {
    // Called as broadcastLiveEvent('POKE', { from: 'Heagan' })
    channel = activeRealtimeChannel;
    eventPayload = {
      ...eventData,
      type: channelOrType,
      payload: eventData,
      timestamp: Date.now()
    };
  } else if (typeof channelOrType === 'object' && channelOrType !== null) {
    // Called as broadcastLiveEvent({ type: 'POKE', payload: ... })
    channel = activeRealtimeChannel;
    eventPayload = {
      ...channelOrType,
      timestamp: Date.now()
    };
  } else if (typeof channelOrType === 'string') {
    channel = activeRealtimeChannel;
    eventPayload = {
      type: channelOrType,
      timestamp: Date.now()
    };
  }

  // Explicit coupleId routing fallback
  let directCoupleId = eventPayload.coupleId || eventData?.coupleId || (eventPayload.payload && eventPayload.payload.coupleId);
  if (!directCoupleId) {
    try {
      const saved = localStorage.getItem('lovi_user');
      if (saved) {
        const parsed = JSON.parse(saved);
        directCoupleId = parsed.coupleId || parsed.couple_id;
      }
    } catch {}
  }

  if (directCoupleId) {
    channel = `couple_${directCoupleId}`;
  }

  if (!channel) channel = getSoloKey();

  // WebRTC signals need unique IDs per message (ICE candidates are frequent)
  // Use addDoc so each signal gets its own document and none overwrite each other
  const isWebRtcSignal = eventPayload.type === 'PHOTOBOOTH_WEBRTC_SIGNAL' || 
    eventPayload.type === 'offer' || eventPayload.type === 'answer' || eventPayload.type === 'candidate';

  // If this is a high-frequency camera preview frame, isolate it to a dedicated _stream doc so it never clobbers WebRTC/shutter signals
  const isHighFreqStream = eventPayload.type === 'PHOTOBOOTH_CAMERA_STREAM';
  const isQueued = QUEUED_EVENT_TYPES.has(eventPayload.type);
  const targetDocName = isHighFreqStream ? `${channel}_stream` : channel;

  const eventPayloadWithTab = {
    ...eventPayload,
    _senderTabId: LOVI_TAB_ID
  };

  // 1. Firebase Realtime Database dispatch (UNLIMITED writes, zero quota exhaustion!)
  if (rtdb) {
    try {
      const rtdbPayload = sanitizeForFirestore(eventPayloadWithTab);
      if (isWebRtcSignal) {
        const sigKey = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        rtdbSet(rtdbRef(rtdb, `webrtc_signals/${targetDocName}/${sigKey}`), rtdbPayload).catch(() => {});
      } else if (isQueued) {
        const msgRef = rtdbPush(rtdbRef(rtdb, `live_queue/${channel}`));
        rtdbSet(msgRef, { ...rtdbPayload, _ts: sharedNow() }).catch(err => console.warn('[Live queue] send failed:', err?.message || err));
        setTimeout(() => { rtdbRemove(msgRef).catch(() => {}); }, QUEUE_KEEP_MS);
      } else {
        sendToSlot(`live_events/${targetDocName}`, rtdbPayload);
      }
    } catch (e) {}
  }

  // 2. Cross-tab storage event bus for instant zero-latency sync without consuming Firestore quota
  if (typeof window !== 'undefined' && !isQueued && !isHighFreqStream) {
    try {
      localStorage.setItem('lovi_live_event_bus', JSON.stringify({ eventPayload: eventPayloadWithTab, _nonce: Date.now() + Math.random() }));
    } catch {}
  }

  // 3. Local BroadcastChannel for instant cross-tab / window communication
  if (typeof window !== 'undefined' && window.BroadcastChannel) {
    try {
      broadcastViaPooledChannel(`lovi_live_${targetDocName}`, eventPayloadWithTab);

      // Also broadcast to both base and _webrtc room channels
      if (eventPayload.roomCode) {
        broadcastViaPooledChannel(`lovi_live_room_${eventPayload.roomCode}`, eventPayloadWithTab);
        broadcastViaPooledChannel(`lovi_live_room_${eventPayload.roomCode}_webrtc`, eventPayloadWithTab);
      }

      if (isWebRtcSignal) {
        broadcastViaPooledChannel(`lovi_live_${channel}_webrtc`, eventPayloadWithTab);
      }
    } catch {}
  }
}

export function subscribeToLiveEvents(channelOrCallback, maybeCallback) {
  let baseChannels = [];
  let onEvent = null;

  if (typeof channelOrCallback === 'function') {
    // Called as subscribeToLiveEvents((event) => { ... })
    baseChannels = [activeRealtimeChannel || getSoloKey()];
    onEvent = channelOrCallback;
  } else if (Array.isArray(channelOrCallback)) {
    // Called as subscribeToLiveEvents(['couple_123', 'room_ABC'], (event) => { ... })
    baseChannels = channelOrCallback.filter(Boolean);
    onEvent = maybeCallback;
  } else {
    // Called as subscribeToLiveEvents('channel', (event) => { ... })
    baseChannels = [channelOrCallback || activeRealtimeChannel || getSoloKey()];
    onEvent = maybeCallback;
  }

  if (!onEvent) return () => {};

  const cleanups = [];
  if (baseChannels.length === 0) baseChannels = [getSoloKey()];
  const channelsToListen = Array.from(new Set([
    ...baseChannels,
    ...baseChannels.map(c => `${c}_stream`),
    ...baseChannels.map(c => `${c}_webrtc`)
  ]));
  const seenEventKeys = new Set();

  const safeOnEvent = (data) => {
    if (!data || !data.type) return;
    if (data._senderTabId && data._senderTabId === LOVI_TAB_ID) return;
    const key = `${data.type}_${data.timestamp || ''}_${data.userId || data.userUid || ''}_${data.payload?.id || data.payload?.updatedAt || ''}`;
    if (seenEventKeys.has(key)) return;
    seenEventKeys.add(key);
    if (seenEventKeys.size > 200) {
      const first = seenEventKeys.values().next().value;
      seenEventKeys.delete(first);
    }
    onEvent(data);
  };

  // Cross-tab storage event bus listener for immediate 0ms synchronization
  if (typeof window !== 'undefined') {
    const handleStorageBus = (e) => {
      if (e.key === 'lovi_live_event_bus' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (parsed && parsed.eventPayload) {
            safeOnEvent(parsed.eventPayload);
          }
        } catch {}
      }
    };
    window.addEventListener('storage', handleStorageBus);
    cleanups.push(() => window.removeEventListener('storage', handleStorageBus));
  }

  channelsToListen.forEach(chan => {
    // 1. Firebase Realtime Database listener ("room_" channels only ever link tabs on one device)
    if (rtdb && !chan.startsWith('room_')) {
      try {
        const unsubLive = listenToSlots(`live_events/${chan}`, safeOnEvent);
        cleanups.push(() => {
          try { if (typeof unsubLive === 'function') unsubLive(); } catch {}
        });

        // Per-message queue for events that must not be overwritten (shutter start, HD frames, developed strip).
        // Push keys are time-ordered, so limitToLast needs no index; old messages are skipped by their _ts.
        const queueRef = rtdbRef(rtdb, `live_queue/${chan}`);
        const sinceTs = sharedNow() - 15000;
        const unsubQueue = rtdbOnChildAdded(rtdbQuery(queueRef, rtdbLimitToLast(25)), (child) => {
          const data = child.val();
          if (!data || Number(data._ts || 0) < sinceTs) return;
          if (data._senderTabId && data._senderTabId === LOVI_TAB_ID) return;
          const key = `rtdb_queue_${child.key}`;
          if (seenEventKeys.has(key)) return;
          seenEventKeys.add(key);
          onEvent(data);
        });
        cleanups.push(() => { try { unsubQueue(); } catch {} });
        // Sweep messages left behind by closed tabs (oldest first)
        rtdbGet(rtdbQuery(queueRef, rtdbLimitToFirst(50)))
          .then(old => {
            const cutoff = sharedNow() - QUEUE_KEEP_MS;
            old.forEach(c => { if (Number(c.val()?._ts || 0) < cutoff) rtdbRemove(c.ref).catch(() => {}); });
          })
          .catch(() => {});

        // Also listen to webrtc_signals on RTDB
        const webrtcRtdbRef = rtdbRef(rtdb, `webrtc_signals/${chan}`);
        const unsubWebrtc = rtdbOnValue(webrtcRtdbRef, (snapshot) => {
          if (snapshot.exists()) {
            const val = snapshot.val();
            if (val && typeof val === 'object') {
              const now = Date.now();
              Object.entries(val).forEach(([k, data]) => {
                if (!data) return;
                if (data._senderTabId && data._senderTabId === LOVI_TAB_ID) return;
                const sigTs = Number(data._ts || data.timestamp || 0);
                if (sigTs > 0 && (now - sigTs > 25000)) return;
                const key = `rtdb_webrtc_${k}_${sigTs}`;
                if (!seenEventKeys.has(key)) {
                  seenEventKeys.add(key);
                  if (seenEventKeys.size > 400) {
                    const first = seenEventKeys.values().next().value;
                    seenEventKeys.delete(first);
                  }
                  onEvent(data);
                }
              });
            }
          }
        });
        cleanups.push(() => {
          try { if (typeof unsubWebrtc === 'function') unsubWebrtc(); } catch {}
        });
      } catch (e) {}
    }

    // RTDB and BroadcastChannel handle 100% of ephemeral live events and WebRTC signals with zero Firestore quota consumption.

    // BroadcastChannel for cross-tab sync
    if (typeof window !== 'undefined' && window.BroadcastChannel) {
      try {
        const bc = new BroadcastChannel(`lovi_live_${chan}`);
        bc.onmessage = (e) => {
          if (e.data) safeOnEvent(e.data);
        };
        cleanups.push(() => bc.close());
      } catch {}

      // WebRTC cross-tab channel (keyed differently to avoid cross-talk)
      try {
        const webrtcBc = new BroadcastChannel(`lovi_live_${chan}_webrtc`);
        webrtcBc.onmessage = (e) => {
          if (e.data) {
            if (e.data._senderTabId && e.data._senderTabId === LOVI_TAB_ID) return;
            onEvent(e.data);
          }
        };
        cleanups.push(() => webrtcBc.close());
      } catch {}
    }
  });

  return () => {
    cleanups.forEach(fn => {
      try { fn(); } catch {}
    });
  };
}

/**
 * High-Frequency 3D Virtual World Movement Synchronizer
 * Broadcasts position, rotation, walk/sprint cycles, jumping, and interactions
 * with ultra-fast BroadcastChannel fallback and throttled Firestore persistence.
 */
let lastMovementFirestoreWrite = 0;
let pendingMovementTimeout = null;
let lastPendingPacket = null;
const persistentMovementChannels = new Map();

function getMovementBc(chanName) {
  if (typeof window === 'undefined' || !window.BroadcastChannel) return null;
  if (!persistentMovementChannels.has(chanName)) {
    try {
      persistentMovementChannels.set(chanName, new BroadcastChannel(chanName));
    } catch {
      return null;
    }
  }
  return persistentMovementChannels.get(chanName);
}

function getCleanCoupleChannel(coupleId) {
  let cId = coupleId;
  const isInvalid = !cId || cId === 'shared_couple_room' || cId.includes('partner-pending') || cId.includes('partner-default');
  if (isInvalid && typeof window !== 'undefined') {
    try {
      const u = localStorage.getItem('lovi_user');
      const p = localStorage.getItem('lovi_partner');
      const uObj = u ? JSON.parse(u) : null;
      const pObj = p ? JSON.parse(p) : null;
      
      cId = uObj?.coupleId || uObj?.couple_id || pObj?.coupleId || pObj?.couple_id;
      if (!cId && uObj?.id && pObj?.id) {
        cId = `duo_${[String(uObj.id), String(pObj.id)].sort().join('_')}`;
      }
      if (!cId) {
        cId = uObj?.coupleCode || pObj?.coupleCode;
      }
    } catch {}
  }
  if (!cId || cId === 'shared_couple_room' || cId.includes('partner-pending') || cId.includes('partner-default')) {
    return getSoloKey();
  }
  return `couple_${String(cId).trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_')}`;
}

export async function broadcastVirtualWorldMovement(packet) {
  if (!packet) return;
  const channel = getCleanCoupleChannel(packet.coupleId);
  const now = Date.now();
  const userId = packet.userId || packet.id;
  if (!userId) return;

  // Build high-efficiency compact payload (minimal bytes over network)
  const compactData = {
    id: String(userId),
    userId: String(userId),
    x: typeof packet.x === 'number' ? Number(packet.x.toFixed(2)) : 0,
    z: typeof packet.z === 'number' ? Number(packet.z.toFixed(2)) : 0,
    y: typeof packet.y === 'number' ? Number(packet.y.toFixed(2)) : 0,
    r: typeof packet.rotY === 'number' ? Number(packet.rotY.toFixed(2)) : (typeof packet.r === 'number' ? Number(packet.r.toFixed(2)) : 0),
    rotY: typeof packet.rotY === 'number' ? Number(packet.rotY.toFixed(2)) : (typeof packet.r === 'number' ? Number(packet.r.toFixed(2)) : 0),
    vx: typeof packet.vx === 'number' ? Number(packet.vx.toFixed(2)) : (typeof packet.velocityX === 'number' ? Number(packet.velocityX.toFixed(2)) : 0),
    vz: typeof packet.vz === 'number' ? Number(packet.vz.toFixed(2)) : (typeof packet.velocityZ === 'number' ? Number(packet.velocityZ.toFixed(2)) : 0),
    w: packet.isWalking || packet.w ? 1 : 0,
    isWalking: Boolean(packet.isWalking || packet.w),
    s: packet.isRunning || packet.s ? 1 : 0,
    isRunning: Boolean(packet.isRunning || packet.s),
    j: typeof packet.jumpH === 'number' ? Number(packet.jumpH.toFixed(2)) : (typeof packet.j === 'number' ? Number(packet.j.toFixed(2)) : 0),
    jumpH: typeof packet.jumpH === 'number' ? Number(packet.jumpH.toFixed(2)) : (typeof packet.j === 'number' ? Number(packet.j.toFixed(2)) : 0),
    a: packet.action || packet.a || null,
    action: packet.action || packet.a || null,
    o: packet.o || null, // the ball and the pillow, from whoever touched them last
    rem: Boolean(packet.holdingRemote || packet.rem),
    holdingRemote: Boolean(packet.holdingRemote || packet.rem),
    rm: packet.roomMode || packet.rm || 'shared',
    roomMode: packet.roomMode || packet.rm || 'shared',
    t: packet.t || packet.timestamp || now,
    timestamp: packet.t || packet.timestamp || now
  };

  // 1. Direct WebRTC P2P dispatch (ultra-fast, zero cloud roundtrip)
  if (!peerBus.isConnected && !peerBus.peer) {
    peerBus.connect(packet.coupleId || channel);
  }
  peerBus.send({ isMovementEvent: true, channel, data: compactData });

  // 2. Firebase Realtime Database dispatch (instant cloud relay)
  if (rtdb && userId) {
    try {
      rtdbSet(rtdbRef(rtdb, `room_positions/${channel}/${userId}`), compactData).catch(() => {});
    } catch (e) {}
  }

  // 3. Instant local BroadcastChannel (sub-millisecond latency for dual tabs/windows)
  if (typeof window !== 'undefined' && window.BroadcastChannel) {
    try {
      const bc = getMovementBc(`lovi_3d_move_${channel}`);
      if (bc) bc.postMessage(compactData);
    } catch {}
  }

  // 4. Cross-tab storage event bus
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem('lovi_3d_move_bus', JSON.stringify({ data: compactData, _n: Math.random() }));
    } catch {}
  }

  // 5. Cloud relay is handled in real-time by Firebase Realtime Database (RTDB, Step 2) and WebRTC P2P (Step 1)
  // Skipping Firestore document writes for movement ensures daily write quota is never exhausted.
}

export function subscribeToVirtualWorldMovement(coupleId, currentUserId, onMove) {
  const channel = getCleanCoupleChannel(coupleId);
  const cleanUserId = currentUserId ? String(currentUserId).trim() : '';
  const cleanups = [];
  const channelsToListen = [channel];

  // 1. Direct WebRTC P2P listener (Zero Firestore quota used)
  peerBus.connect(coupleId || channel);
  const unsubPeer = peerBus.subscribe((packet) => {
    if (packet && packet.isMovementEvent && packet.data) {
      const senderId = packet.data.userId ? String(packet.data.userId).trim() : '';
      if (!cleanUserId || senderId !== cleanUserId) {
        onMove(packet.data);
      }
    }
  });
  cleanups.push(unsubPeer);

  // 2. Firebase Realtime Database listener (UNLIMITED, instant sub-50ms sync)
  if (rtdb) {
    try {
      const posRef = rtdbRef(rtdb, `room_positions/${channel}`);
      const stopPosRef = rtdbOnValue(posRef, (snapshot) => {
        if (snapshot.exists()) {
          const val = snapshot.val();
          if (val && typeof val === 'object') {
            Object.values(val).forEach(userPos => {
              if (userPos && userPos.userId) {
                const senderId = String(userPos.userId).trim();
                if (!cleanUserId || senderId !== cleanUserId) {
                  onMove(userPos);
                }
              }
            });
          }
        }
      });
      cleanups.push(() => {
        try { stopPosRef(); } catch {}
      });
    } catch (e) {}
  }

  // 3. BroadcastChannel listener (0ms latency for dual tabs/windows)
  if (typeof window !== 'undefined' && window.BroadcastChannel) {
    channelsToListen.forEach(chan => {
      try {
        const bc = new BroadcastChannel(`lovi_3d_move_${chan}`);
        bc.onmessage = (e) => {
          if (e.data) {
            const senderId = e.data.userId ? String(e.data.userId).trim() : '';
            if (!cleanUserId || senderId !== cleanUserId) {
              onMove(e.data);
            }
          }
        };
        cleanups.push(() => { try { bc.close(); } catch {} });
      } catch {}
    });
  }

  // 4. Storage event bus listener for guaranteed same-origin sync
  if (typeof window !== 'undefined') {
    const handleMoveStorage = (e) => {
      if (e.key === 'lovi_3d_move_bus' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (parsed && parsed.data) {
            const senderId = parsed.data.userId ? String(parsed.data.userId).trim() : '';
            if (!cleanUserId || senderId !== cleanUserId) {
              onMove(parsed.data);
            }
          }
        } catch {}
      }
    };
    window.addEventListener('storage', handleMoveStorage);
    cleanups.push(() => window.removeEventListener('storage', handleMoveStorage));
  }

  return () => {
    cleanups.forEach(fn => {
      try { fn(); } catch {}
    });
  };
}

/**
 * Real-time User Document Listener
 * Automatically synchronizes partner state when someone pairs with this user from another device.
 */
export function subscribeToUserDoc(userId, onUpdate) {
  if (!userId || !onUpdate) return () => {};
  const cleanups = [];

  // 1. Firebase Realtime Database listener (UNLIMITED writes, zero quota exhaustion!)
  if (rtdb) {
    try {
      const userRef = rtdbRef(rtdb, `users/${userId}`);
      const unsubRtdb = rtdbOnValue(userRef, (snapshot) => {
        if (snapshot.exists()) {
          const val = snapshot.val();
          if (auth?.currentUser?.uid === userId) {
            // Only from my own profile: the partner's says the opposite, and my mood and clothes would be saved as theirs
            if (val.isUserA !== undefined) {
              try { localStorage.setItem('lovi_is_user_a', String(Boolean(val.isUserA))); } catch {}
            }
            // The partner may have just connected or disconnected from their own device
            if (!val.coupleCode) publishInviteCode(auth.currentUser, { ...val });
            else syncFirestorePairing(userId, val);
          }
          onUpdate({ isUnpaired: null, ...val });
        }
      });
      cleanups.push(() => {
        try { if (typeof unsubRtdb === 'function') unsubRtdb(); } catch {}
      });
    } catch (e) {}
  }

  // 2. Firestore listener
  if (isFirebaseConfigured && db) {
    try {
      const unsub = onSnapshot(doc(db, 'users', userId), (snap) => {
        if (snap.exists()) {
          // Pairing is decided in the Realtime Database; an older copy here must not undo it
          const { coupleId, partnerId, isPaired, isUserA, coupleCode, ...rest } = snap.data();
          onUpdate(rtdb ? rest : snap.data());
        }
      }, (err) => {
        // Quota exceeded: silent fallback (RTDB and BroadcastChannel handle updates)
      });
      cleanups.push(unsub);
    } catch (e) {
      // Setup error fallback
    }
  }

  // Cross-tab storage & BroadcastChannel fallback
  if (typeof window !== 'undefined') {
    const handleStorage = (e) => {
      if (e.key === STORAGE_KEYS.USERS || e.key === 'lovi_user' || e.key === STORAGE_KEYS.PARTNER) {
        const users = getLocalUsers();
        const found = users.find(u => u.id === userId);
        if (found) onUpdate(found);
      }
    };
    window.addEventListener('storage', handleStorage);
    cleanups.push(() => window.removeEventListener('storage', handleStorage));

    // Live broadcast channel listener for immediate in-app synchronization
    try {
      const bc = new BroadcastChannel(`lovi_live_user_${userId}`);
      bc.onmessage = (e) => {
        if (!e.data) return;
        if (e.data._senderTabId && e.data._senderTabId === LOVI_TAB_ID) return;
        onUpdate(e.data);
      };
      cleanups.push(() => bc.close());
    } catch {}
  }

  return () => {
    cleanups.forEach(fn => {
      try { fn(); } catch {}
    });
  };
}

/**
 * Real-time Couple Document Listener
 * Automatically synchronizes partner mood, avatar, activity, and presence between both devices.
 */
export function subscribeToCoupleDoc(coupleId, onUpdate) {
  if (!coupleId || !onUpdate) return () => {};
  const cleanups = [];

  // 1. Firebase Realtime Database listener (UNLIMITED writes, zero quota exhaustion!)
  if (rtdb) {
    try {
      const coupleRef = rtdbRef(rtdb, `couples/${coupleId}`);
      const stopCoupleRef = rtdbOnValue(coupleRef, (snapshot) => {
        if (snapshot.exists()) {
          onUpdate(snapshot.val());
        }
      });
      cleanups.push(() => {
        try { stopCoupleRef(); } catch {}
      });
    } catch (e) {}
  }

  // 2. Firestore listener
  if (isFirebaseConfigured && db) {
    try {
      const unsub = onSnapshot(doc(db, 'couples', coupleId), (snap) => {
        if (snap.exists()) {
          onUpdate(snap.data());
        }
      }, (err) => {
        // Quota exceeded: silent fallback (RTDB and BroadcastChannel handle updates)
      });
      cleanups.push(unsub);
    } catch (e) {
      // Setup error fallback
    }
  }

  // Cross-tab broadcast channel listener for immediate in-app synchronization
  if (typeof window !== 'undefined' && window.BroadcastChannel) {
    try {
      const bc = new BroadcastChannel(`lovi_couple_doc_${coupleId}`);
      bc.onmessage = (e) => {
        if (!e.data) return;
        if (e.data._senderTabId && e.data._senderTabId === LOVI_TAB_ID) return;
        onUpdate(e.data);
      };
      cleanups.push(() => { try { bc.close(); } catch {} });
    } catch {}
  }

  return () => {
    cleanups.forEach(fn => {
      try { fn(); } catch {}
    });
  };
}

// =============================================================
// REALTIME APP CONTENT SYNC (Room, Letters, Memories, Sticky Notes)
// =============================================================

export async function backendSaveRoomConfig(coupleId, config) {
  if (!coupleId) return;

  // Broadcast locally immediately across tabs
  if (typeof window !== 'undefined' && window.BroadcastChannel) {
    try {
      broadcastViaPooledChannel(`lovi_room_config_${coupleId}`, config);
    } catch {}
  }

  if (isFirebaseConfigured && db) {
    try {
      await setDoc(doc(db, 'rooms', privateStoreId(coupleId)), { ...config, updatedAt: serverTimestamp() }, { merge: true });
    } catch (e) {
      console.warn('Firebase save room config error:', e);
    }
  } else {
    localStorage.setItem(`lovi_room_${coupleId}`, JSON.stringify(config));
  }
}

/**
 * Real-time Room Configuration Listener
 * Keeps wallpaper, flooring, furniture, decorations, and room themes 100% in sync between both partners
 */
export function subscribeToRoomConfig(coupleId, onUpdate) {
  if (!coupleId || !onUpdate) return () => {};
  const cleanups = [];

  // 1. Cross-tab BroadcastChannel
  if (typeof window !== 'undefined' && window.BroadcastChannel) {
    try {
      const bc = new BroadcastChannel(`lovi_room_config_${coupleId}`);
      bc.onmessage = (e) => {
        if (e.data) onUpdate(e.data);
      };
      cleanups.push(() => { try { bc.close(); } catch {} });
    } catch {}
  }

  // 2. Remote Firestore onSnapshot
  if (isFirebaseConfigured && db) {
    try {
      const unsub = onSnapshot(doc(db, 'rooms', privateStoreId(coupleId)), (snap) => {
        if (snap.exists()) {
          onUpdate(snap.data());
        }
      }, (err) => {
        console.warn('Firestore room config subscription error:', err);
      });
      cleanups.push(unsub);
    } catch (e) {
      console.warn('Firestore room config listener setup error:', e);
    }
  }

  return () => {
    cleanups.forEach(fn => {
      try { fn(); } catch {}
    });
  };
}

export async function backendGetRoomConfig(coupleId) {
  if (!coupleId) return null;
  if (isFirebaseConfigured && db) {
    const snap = await getDoc(doc(db, 'rooms', privateStoreId(coupleId)));
    return snap.exists() ? snap.data() : null;
  }
  try {
    return JSON.parse(localStorage.getItem(`lovi_room_${coupleId}`) || 'null');
  } catch {
    return null;
  }
}

export function getDeletedMemoryIds() {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem('lovi_deleted_memories') : null;
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function markMemoryAsDeleted(memoryId) {
  if (!memoryId) return;
  try {
    const list = getDeletedMemoryIds();
    const strId = String(memoryId);
    if (!list.includes(strId)) {
      list.push(strId);
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('lovi_deleted_memories', JSON.stringify(list));
      }
    }
  } catch {}
}

export function unmarkMemoryAsDeleted(memoryId) {
  if (!memoryId) return;
  try {
    const list = getDeletedMemoryIds();
    const strId = String(memoryId);
    const updated = list.filter(id => id !== strId);
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('lovi_deleted_memories', JSON.stringify(updated));
    }
  } catch {}
}


// -------------------------------------------------------------------------
// MEMORIES (every saved photo: uploads, photobooth strips, doodles)
// Stored one record per memory at memoryItems/{storeId}/{key} in the Realtime Database,
// so two people adding photos at once can never overwrite each other.
// A delete writes a tombstone ({ deleted: true }) so a stale device cannot bring it back.
// -------------------------------------------------------------------------

// Couples share coupleId; an unpaired account gets its own private bucket (never a shared 'default').
function resolveMemoryStoreId(coupleId) {
  if (coupleId && coupleId !== 'default') return String(coupleId);
  const uid = auth?.currentUser?.uid;
  return uid ? `solo_${uid}` : null;
}

// Firebase restores the signed-in user shortly after load; wait for it before picking a solo bucket
async function resolveMemoryStoreIdAsync(coupleId) {
  if (!(coupleId && coupleId !== 'default') && auth?.authStateReady) {
    try { await auth.authStateReady(); } catch {}
  }
  return resolveMemoryStoreId(coupleId);
}

const memoryKey = (id) => String(id).replace(/[.#$[\]/]/g, '_');

// Last known server state per store: key -> serialized item or 'DELETED'
const _memoryServerState = new Map();
const deletedOnServer = (storeId) => (key) => _memoryServerState.get(storeId)?.get(key) === 'DELETED';

export const unsentMemories = createUnsent({
  store: deviceStore,
  write: (storeId, key, item) => rtdbUpdate(rtdbRef(rtdb, `memoryItems/${storeId}`), { [key]: item })
});
const withUnsent = (storeId, list) => (storeId ? unsentMemories.merge(storeId, list, memoryKey, deletedOnServer(storeId)) : list);

function normalizeMemory(m) {
  return {
    id: m.id || ('mem_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6)),
    title: sanitizeText(m.title, 200),
    note: sanitizeText(m.note, 2000),
    location: sanitizeText(m.location, 100),
    createdBy: sanitizeText(m.createdBy, 100),
    createdByUserId: m.createdByUserId || null,
    category: m.category || 'Photos',
    date: m.date || new Date().toISOString().split('T')[0],
    createdAt: m.createdAt || new Date().toISOString(),
    imageUrl: m.imageUrl || m.photoUrl || m.url || m.image || null,
    motionUrl: m.motionUrl || null,
    hasMotion: Boolean(m.hasMotion || m.motionUrl),
    replayType: m.replayType || null,
    imageColor: m.imageColor || null,
    type: m.type || (m.category === 'Letters' ? 'letter' : 'photo')
  };
}

// Turn the server node into a newest-first list, remembering tombstones
function readMemoryNode(storeId, val) {
  const state = new Map();
  const list = [];
  Object.entries(val || {}).forEach(([key, item]) => {
    if (!item || typeof item !== 'object') return;
    if (item.deleted) { state.set(key, 'DELETED'); return; }
    state.set(key, JSON.stringify(item));
    list.push(item);
  });
  _memoryServerState.set(storeId, state);
  return list.sort((x, y) => String(y.createdAt || '').localeCompare(String(x.createdAt || '')));
}

function cacheMemoriesLocally(coupleId, list) {
  try {
    setItemSafe(`lovi_memories_${coupleId || 'default'}`, list);
    setItemSafe('lovi_memories', list);
  } catch {}
}

/** Save one new memory. It stays on this device until the server confirms it. */
export async function backendAddMemory(coupleId, memory) {
  const storeId = await resolveMemoryStoreIdAsync(coupleId);
  if (!rtdb || !storeId) return;
  const item = sanitizeForFirestore(normalizeMemory(memory));
  const saved = await unsentMemories.add(storeId, memoryKey(item.id), item);
  if (saved && !storeId.startsWith('solo_')) {
    rtdbUpdate(rtdbRef(rtdb, `couples/${storeId}`), { lastMemoryAt: Date.now() }).catch(() => {});
  }
}

/**
 * Save memories: writes only new or changed items (an edit to a caption counts), never removes by omission.
 * Deleting goes through backendDeleteMemory.
 */
export async function backendSaveMemories(coupleId, memories) {
  const rawList = Array.isArray(memories) ? memories.filter(m => m && typeof m === 'object') : [];
  const sanitized = sanitizeForFirestore(rawList.map(normalizeMemory)) || [];
  cacheMemoriesLocally(coupleId, sanitized);

  if (typeof window !== 'undefined' && window.BroadcastChannel) {
    try { broadcastViaPooledChannel(`lovi_memories_${coupleId || 'default'}`, sanitized); } catch {}
  }

  const storeId = await resolveMemoryStoreIdAsync(coupleId);
  if (!rtdb || !storeId) return;

  if (!_memoryServerState.has(storeId)) {
    // First save this session: learn what the server has (and its tombstones) before writing
    try {
      const snap = await rtdbGet(rtdbRef(rtdb, `memoryItems/${storeId}`));
      readMemoryNode(storeId, snap.exists() ? snap.val() : null);
    } catch (err) {
      console.warn('[Memories] could not read server state, saving anyway:', err?.message || err);
      _memoryServerState.set(storeId, new Map());
    }
  }
  const state = _memoryServerState.get(storeId);

  const updates = {};
  sanitized.forEach(item => {
    const key = memoryKey(item.id);
    const serialized = JSON.stringify(item);
    if (state.get(key) === 'DELETED' || state.get(key) === serialized) return;
    updates[key] = item;
    state.set(key, serialized);
  });
  if (Object.keys(updates).length === 0) return;

  try {
    await rtdbUpdate(rtdbRef(rtdb, `memoryItems/${storeId}`), updates);
    if (!storeId.startsWith('solo_')) {
      rtdbUpdate(rtdbRef(rtdb, `couples/${storeId}`), { lastMemoryAt: Date.now() }).catch(() => {});
    }
  } catch (err) {
    // Forget what we thought we wrote so the next save retries it
    Object.keys(updates).forEach(k => state.delete(k));
    console.warn('[Memories] save failed:', err?.message || err);
  }
}

/** Delete one memory for both partners (tombstone, so an offline device cannot resurrect it). */
export async function backendDeleteMemory(coupleId, memoryId) {
  if (!memoryId) return;
  const storeId = await resolveMemoryStoreIdAsync(coupleId);
  if (!rtdb || !storeId) return;
  const key = memoryKey(memoryId);
  if (!_memoryServerState.has(storeId)) _memoryServerState.set(storeId, new Map());
  _memoryServerState.get(storeId).set(key, 'DELETED');
  await unsentMemories.add(storeId, key, { id: String(memoryId), deleted: true, deletedAt: Date.now() });
}

// One-time move of a couple's old whole-list record (RTDB, then Firestore) into per-item records
async function migrateLegacyMemories(storeId) {
  // Solo accounts used the shared 'default' list; take back only what this account created
  const soloUid = storeId.startsWith('solo_') ? storeId.slice(5) : null;
  const legacyPath = soloUid ? 'memories/default' : `memories/${storeId}`;
  let legacy = [];
  try {
    const snap = await rtdbGet(rtdbRef(rtdb, legacyPath));
    const val = snap.exists() ? snap.val() : null;
    legacy = Array.isArray(val) ? val : (val?.items || []);
  } catch {}
  if (soloUid) {
    legacy = (Array.isArray(legacy) ? legacy : []).filter(m => m && String(m.createdByUserId || '') === soloUid);
  } else if ((!Array.isArray(legacy) || legacy.length === 0) && isFirebaseConfigured && db) {
    try {
      const fsSnap = await getDoc(doc(db, 'memories', storeId));
      legacy = fsSnap.exists() ? (fsSnap.data()?.items || []) : [];
    } catch {}
  }
  const deletedIds = getDeletedMemoryIds();
  const items = (Array.isArray(legacy) ? legacy : []).filter(m => m && m.id && !deletedIds.includes(String(m.id))).map(normalizeMemory);
  if (items.length === 0) return [];
  const updates = {};
  items.forEach(item => { updates[memoryKey(item.id)] = item; });
  await rtdbUpdate(rtdbRef(rtdb, `memoryItems/${storeId}`), sanitizeForFirestore(updates));
  return items;
}

export async function backendGetMemories(coupleId, fallback = []) {
  const storeId = await resolveMemoryStoreIdAsync(coupleId);
  if (rtdb && storeId) await unsentMemories.resume(storeId);
  return withUnsent(storeId, await readMemories(coupleId, storeId, fallback));
}

async function readMemories(coupleId, storeId, fallback) {

  if (rtdb && storeId) {
    try {
      const snap = await Promise.race([
        rtdbGet(rtdbRef(rtdb, `memoryItems/${storeId}`)),
        new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 4000))
      ]);
      if (snap.exists()) {
        const list = readMemoryNode(storeId, snap.val());
        cacheMemoriesLocally(coupleId, list);
        return list;
      }
      const migrated = await migrateLegacyMemories(storeId);
      readMemoryNode(storeId, Object.fromEntries(migrated.map(m => [memoryKey(m.id), m])));
      if (migrated.length > 0) {
        cacheMemoriesLocally(coupleId, migrated);
        return migrated;
      }
      return fallback;
    } catch (err) {
      console.warn('[Memories] load failed, using this device\'s copy:', err?.message || err);
    }
  }

  // Offline: this device's last copy for this couple only (never another account's)
  try {
    const cid = coupleId || 'default';
    const local = getItemSync(`lovi_memories_${cid}`) || await getItemAsync(`lovi_memories_${cid}`);
    if (Array.isArray(local) && local.length > 0) {
      const deletedIds = getDeletedMemoryIds();
      return local.filter(m => m && !deletedIds.includes(String(m.id)));
    }
  } catch {}
  return fallback;
}

export function subscribeToMemories(coupleId, onUpdate) {
  if (!onUpdate) return () => {};
  const cleanups = [];
  let stopped = false;

  // Same-device tabs
  if (typeof window !== 'undefined' && window.BroadcastChannel) {
    try {
      const bc = new BroadcastChannel(`lovi_memories_${coupleId || 'default'}`);
      bc.onmessage = (e) => { if (Array.isArray(e.data)) onUpdate(e.data); };
      cleanups.push(() => { try { bc.close(); } catch {} });
    } catch {}
  }

  // Partner's devices: the live per-item node (empty lists are delivered too, so deleting the last photo syncs)
  resolveMemoryStoreIdAsync(coupleId).then(async storeId => {
    if (!rtdb || !storeId) return;
    let sendAgain = await unsentMemories.resume(storeId); // known before the first list arrives, so it cannot hide them
    if (stopped) return;
    const ref = rtdbRef(rtdb, `memoryItems/${storeId}`);
    const unsub = rtdbOnValue(ref, (snapshot) => {
      const list = withUnsent(storeId, readMemoryNode(storeId, snapshot.exists() ? snapshot.val() : null));
      cacheMemoriesLocally(coupleId, list);
      onUpdate(list);
      sendAgain?.(deletedOnServer(storeId));
      sendAgain = null;
    }, (err) => console.warn('[Memories] live sync error:', err?.message || err));
    cleanups.push(unsub);
  });

  return () => {
    stopped = true;
    cleanups.forEach(fn => { try { fn(); } catch {} });
  };
}

// =========================================================================
// COZY CINEMA SYNCHRONIZATION & PERSISTENCE
// =========================================================================

export async function backendSaveCinemaState(coupleId, state) {
  if (!coupleId || !state) return;
  const payload = {
    videoId: state.videoId || '09R8_2nJtjg',
    title: state.title || 'Cozy Cinema Stream',
    channel: state.channel || 'Lovi Cinema',
    duration: state.duration || '03:30',
    durationSec: state.durationSec || 210,
    currentTime: typeof state.currentTime === 'number' ? state.currentTime : 0,
    isPlaying: typeof state.isPlaying === 'boolean' ? state.isPlaying : true,
    version: state.version || Date.now(),
    updatedBy: state.updatedBy || 'Partner',
    updatedAt: Date.now()
  };

  try {
    localStorage.setItem('lovi_youtube_watch_state', JSON.stringify(payload));
    localStorage.setItem(`lovi_cinema_${coupleId}`, JSON.stringify(payload));
  } catch {}

  // 1. BroadcastChannel for instant cross-tab sync
  if (typeof window !== 'undefined' && window.BroadcastChannel) {
    try {
      broadcastViaPooledChannel(`lovi_cinema_${coupleId}`, payload);
    } catch {}
  }

  // 2. Realtime Database (ultra-fast cloud sync, zero quota exhaustion)
  if (rtdb && coupleId) {
    try {
      rtdbSet(rtdbRef(rtdb, `cinema/${privateStoreId(coupleId)}`), payload).catch(() => {});
    } catch (e) {}
  }

  // 3. Firestore persistence
  if (isFirebaseConfigured && db) {
    Promise.race([
      setDoc(doc(db, 'cinema', privateStoreId(coupleId)), payload, { merge: true }),
      new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 2500))
    ]).catch(() => {});
  }
}

export async function backendGetCinemaState(coupleId) {
  if (!coupleId) {
    try {
      const saved = localStorage.getItem('lovi_youtube_watch_state');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  }

  // 1. RTDB
  if (rtdb && coupleId) {
    try {
      const snap = await Promise.race([
        rtdbGet(rtdbRef(rtdb, `cinema/${privateStoreId(coupleId)}`)),
        new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 2500))
      ]);
      if (snap && snap.exists()) {
        const val = snap.val();
        if (val && val.videoId) {
          try {
            localStorage.setItem('lovi_youtube_watch_state', JSON.stringify(val));
            localStorage.setItem(`lovi_cinema_${coupleId}`, JSON.stringify(val));
          } catch {}
          return val;
        }
      }
    } catch {}
  }

  // 2. Firestore
  if (isFirebaseConfigured && db) {
    try {
      const snap = await Promise.race([
        getDoc(doc(db, 'cinema', privateStoreId(coupleId))),
        new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 2500))
      ]);
      if (snap && snap.exists()) {
        const val = snap.data();
        if (val && val.videoId) {
          try {
            localStorage.setItem('lovi_youtube_watch_state', JSON.stringify(val));
            localStorage.setItem(`lovi_cinema_${coupleId}`, JSON.stringify(val));
          } catch {}
          return val;
        }
      }
    } catch {}
  }

  // 3. LocalStorage fallback
  try {
    const raw = localStorage.getItem(`lovi_cinema_${coupleId}`) || localStorage.getItem('lovi_youtube_watch_state');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function subscribeToCinemaState(coupleId, onUpdate) {
  if (!coupleId || !onUpdate) return () => {};
  const cleanups = [];

  // 1. BroadcastChannel
  if (typeof window !== 'undefined' && window.BroadcastChannel) {
    try {
      const bc = new BroadcastChannel(`lovi_cinema_${coupleId}`);
      bc.onmessage = (e) => {
        if (e.data && e.data.videoId) onUpdate(e.data);
      };
      cleanups.push(() => { try { bc.close(); } catch {} });
    } catch {}
  }

  // 2. RTDB live listener
  if (rtdb && coupleId) {
    try {
      const cinRef = rtdbRef(rtdb, `cinema/${privateStoreId(coupleId)}`);
      const stopCinRef = rtdbOnValue(cinRef, (snapshot) => {
        if (snapshot.exists()) {
          const val = snapshot.val();
          if (val && val.videoId) onUpdate(val);
        }
      });
      cleanups.push(() => {
        try { stopCinRef(); } catch {}
      });
    } catch (e) {}
  }

  // 3. Firestore live listener
  if (isFirebaseConfigured && db) {
    try {
      const unsub = onSnapshot(doc(db, 'cinema', privateStoreId(coupleId)), (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          if (data && data.videoId) onUpdate(data);
        }
      }, () => {});
      cleanups.push(unsub);
    } catch (e) {}
  }

  return () => {
    cleanups.forEach(fn => { try { fn(); } catch {} });
  };
}

// =========================================================================
// REUNION TIME & DESTINATION SYNCHRONIZATION
// =========================================================================

export async function backendSaveReunionConfig(coupleId, config) {
  if (!coupleId || !config) return;

  const payload = {
    reunionTitle: config.reunionTitle || 'Next Time We Meet',
    reunionCity: config.reunionCity || 'Tokyo, Japan',
    reunionDate: config.reunionDate || new Date().toISOString().split('T')[0],
    reunionTime: config.reunionTime || '18:00',
    theme: config.theme || 'glass',
    layout: config.layout || 'medium',
    showClock: config.showClock !== false,
    showCountdown: config.showCountdown !== false,
    showHourDiff: config.showHourDiff !== false,
    clockTarget: config.clockTarget || 'partner',
    secondHandMode: config.secondHandMode || 'smooth',
    enableTickSound: Boolean(config.enableTickSound),
    updatedAt: Date.now()
  };

  // Local storage dual-key cache
  try {
    localStorage.setItem('lovi_reunion_widget_config', JSON.stringify(payload));
    localStorage.setItem(`lovi_reunion_${coupleId}`, JSON.stringify(payload));
  } catch {}

  // 1. BroadcastChannel across local tabs
  if (typeof window !== 'undefined' && window.BroadcastChannel) {
    try {
      broadcastViaPooledChannel(`lovi_reunion_${coupleId}`, { ...payload, _senderTabId: LOVI_TAB_ID });
      broadcastViaPooledChannel(`lovi_couple_doc_${coupleId}`, {
        reunionConfig: payload,
        reunionDate: payload.reunionDate,
        reunionCity: payload.reunionCity,
        reunionTime: payload.reunionTime,
        reunionTitle: payload.reunionTitle,
        _senderTabId: LOVI_TAB_ID
      });
    } catch {}
  }

  // 2. Realtime Database (instant cloud sync across partner devices)
  if (rtdb && coupleId) {
    try {
      const cleanPayload = sanitizeForFirestore(payload);
      // Direct set on reunionConfig node so child listeners fire immediately
      rtdbSet(rtdbRef(rtdb, `couples/${coupleId}/reunionConfig`), cleanPayload).catch(() => {});
      // Also update parent couple node so couple document listeners fire immediately
      rtdbUpdate(rtdbRef(rtdb, `couples/${coupleId}`), sanitizeForFirestore({
        reunionConfig: payload,
        reunionDate: payload.reunionDate,
        reunionCity: payload.reunionCity,
        reunionTime: payload.reunionTime,
        reunionTitle: payload.reunionTitle,
        updatedAt: Date.now()
      })).catch(() => {});
    } catch (e) {}
  }

  // 3. Firestore persistence (durable cloud storage)
  if (isFirebaseConfigured && db) {
    setDoc(doc(db, 'couples', coupleId), sanitizeForFirestore({
      reunionConfig: payload,
      reunionDate: payload.reunionDate,
      reunionCity: payload.reunionCity,
      reunionTime: payload.reunionTime,
      reunionTitle: payload.reunionTitle,
      updatedAt: serverTimestamp()
    }), { merge: true }).catch(err => console.warn('Firestore reunion save error:', err));
  }
}

export async function backendGetReunionConfig(coupleId) {
  if (!coupleId) {
    try {
      const saved = localStorage.getItem('lovi_reunion_widget_config');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  }

  // 1. Realtime Database: check reunionConfig sub-node first
  if (rtdb && coupleId) {
    try {
      const snap = await Promise.race([
        rtdbGet(rtdbRef(rtdb, `couples/${coupleId}/reunionConfig`)),
        new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 2000))
      ]);
      if (snap && snap.exists()) {
        const val = snap.val();
        if (val && (val.reunionDate || val.reunionCity)) {
          try {
            localStorage.setItem('lovi_reunion_widget_config', JSON.stringify(val));
            localStorage.setItem(`lovi_reunion_${coupleId}`, JSON.stringify(val));
          } catch {}
          return val;
        }
      }
    } catch {}

    // Check parent couples node for root fields
    try {
      const parentSnap = await Promise.race([
        rtdbGet(rtdbRef(rtdb, `couples/${coupleId}`)),
        new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 2000))
      ]);
      if (parentSnap && parentSnap.exists()) {
        const pVal = parentSnap.val();
        const conf = pVal?.reunionConfig || (pVal?.reunionDate || pVal?.reunionCity ? {
          reunionTitle: pVal.reunionTitle,
          reunionCity: pVal.reunionCity,
          reunionDate: pVal.reunionDate,
          reunionTime: pVal.reunionTime
        } : null);
        if (conf) {
          try {
            localStorage.setItem('lovi_reunion_widget_config', JSON.stringify(conf));
            localStorage.setItem(`lovi_reunion_${coupleId}`, JSON.stringify(conf));
          } catch {}
          return conf;
        }
      }
    } catch {}
  }

  // 2. Firestore
  if (isFirebaseConfigured && db) {
    try {
      const snap = await Promise.race([
        getDoc(doc(db, 'couples', coupleId)),
        new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 1500))
      ]);
      if (snap && snap.exists()) {
        const data = snap.data();
        const conf = data?.reunionConfig || (data?.reunionDate || data?.reunionCity ? {
          reunionTitle: data.reunionTitle,
          reunionCity: data.reunionCity,
          reunionDate: data.reunionDate,
          reunionTime: data.reunionTime
        } : null);
        if (conf) {
          try {
            localStorage.setItem('lovi_reunion_widget_config', JSON.stringify(conf));
            localStorage.setItem(`lovi_reunion_${coupleId}`, JSON.stringify(conf));
          } catch {}
          return conf;
        }
      }
    } catch {}
  }

  // 3. Local fallback
  try {
    const raw = localStorage.getItem(`lovi_reunion_${coupleId}`) || localStorage.getItem('lovi_reunion_widget_config');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function subscribeToReunionConfig(coupleId, onUpdate) {
  if (!coupleId || !onUpdate) return () => {};
  const cleanups = [];
  let lastKnownConfigJson = '';

  // Helper to safely parse and forward config with deduplication
  const handleConfig = (raw) => {
    if (!raw) return;
    const conf = raw.reunionConfig || (raw.reunionDate || raw.reunionCity ? raw : null);
    if (conf && (conf.reunionDate || conf.reunionCity)) {
      const currentJson = JSON.stringify({
        date: conf.reunionDate,
        city: conf.reunionCity,
        time: conf.reunionTime,
        title: conf.reunionTitle
      });
      if (currentJson === lastKnownConfigJson) return; // Deduplicate to prevent infinite re-render loops
      lastKnownConfigJson = currentJson;

      try {
        localStorage.setItem('lovi_reunion_widget_config', JSON.stringify(conf));
        localStorage.setItem(`lovi_reunion_${coupleId}`, JSON.stringify(conf));
      } catch {}
      onUpdate(conf);
    }
  };

  // 1. BroadcastChannels
  if (typeof window !== 'undefined' && window.BroadcastChannel) {
    try {
      const bc = new BroadcastChannel(`lovi_reunion_${coupleId}`);
      bc.onmessage = (e) => {
        if (!e.data) return;
        if (e.data._senderTabId && e.data._senderTabId === LOVI_TAB_ID) return;
        handleConfig(e.data);
      };
      cleanups.push(() => { try { bc.close(); } catch {} });
    } catch {}
    try {
      const bcDoc = new BroadcastChannel(`lovi_couple_doc_${coupleId}`);
      bcDoc.onmessage = (e) => {
        if (!e.data) return;
        if (e.data._senderTabId && e.data._senderTabId === LOVI_TAB_ID) return;
        handleConfig(e.data);
      };
      cleanups.push(() => { try { bcDoc.close(); } catch {} });
    } catch {}
  }

  // 2. RTDB listeners: check sub-node and parent node
  if (rtdb && coupleId) {
    try {
      const rRef = rtdbRef(rtdb, `couples/${coupleId}/reunionConfig`);
      const stopRRef = rtdbOnValue(rRef, (snapshot) => {
        if (snapshot.exists()) handleConfig(snapshot.val());
      });
      cleanups.push(() => { try { stopRRef(); } catch {} });
    } catch (e) {}

    try {
      const pRef = rtdbRef(rtdb, `couples/${coupleId}`);
      const stopPRef = rtdbOnValue(pRef, (snapshot) => {
        if (snapshot.exists()) handleConfig(snapshot.val());
      });
      cleanups.push(() => { try { stopPRef(); } catch {} });
    } catch (e) {}
  }

  // 3. Firestore listener
  if (isFirebaseConfigured && db) {
    try {
      const unsub = onSnapshot(doc(db, 'couples', coupleId), (snap) => {
        if (snap.exists()) handleConfig(snap.data());
      }, () => {});
      cleanups.push(unsub);
    } catch (e) {}
  }

  return () => {
    cleanups.forEach(fn => { try { fn(); } catch {} });
  };
}

// Letters, notes, dates, capsules and photo strips: one Firestore document per couple, a copy on the device
const sharedLists = createSharedLists({
  listen: (name, owner, onList) => {
    if (!isFirebaseConfigured || !db) return () => {};
    return onSnapshot(doc(db, name, owner), { includeMetadataChanges: true }, (snap) => {
      if (snap.metadata.fromCache) return; // offline: an empty answer here does not mean an empty list
      onList(snap.exists() ? snap.data().items || [] : null);
    }, (err) => console.warn(`[Shared lists] ${name}:`, err?.message || err));
  },
  change: async (name, owner, edit) => {
    if (!isFirebaseConfigured || !db) return;
    const ref = doc(db, name, owner);
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      // the JSON round trip drops undefined fields, which Firestore refuses together with the whole list
      tx.set(ref, { items: JSON.parse(JSON.stringify(edit(snap.exists() ? snap.data().items || [] : null))), updatedAt: serverTimestamp() }, { merge: true });
    });
  },
  storage: { getItem: (k) => localStorage.getItem(k), setItem: (k, v) => localStorage.setItem(k, v), removeItem: (k) => localStorage.removeItem(k) }
});

const LIST_KEYS = { letters: 'lovi_letters', sticky_notes: 'lovi_sticky', events: 'lovi_events', capsules: 'lovi_capsules', photobooth: 'lovi_photos' };
function saveSharedList(name, coupleId, items) {
  if (!coupleId) return Promise.resolve();
  const owner = privateStoreId(coupleId);
  return sharedLists.save(name, owner, `${LIST_KEYS[name]}_${owner}`, items);
}
export function deleteFromSharedList(name, coupleId, id) {
  const owner = privateStoreId(coupleId);
  return sharedLists.remove(name, owner, `${LIST_KEYS[name]}_${owner}`, id);
}
/** Calls onList with this device's copy, then with every change either person makes. Returns a stop function. */
export function subscribeToSharedList(name, coupleId, onList) {
  const owner = privateStoreId(coupleId);
  return sharedLists.subscribe(name, owner, `${LIST_KEYS[name]}_${owner}`, onList);
}
// What the next start shows until the server answers
const rememberOnDevice = (key, items) => { try { localStorage.setItem(key, JSON.stringify(items)); } catch {} };
const cleanItems = (items, clean) => (Array.isArray(items) ? items : []).map((item) => (item && typeof item === 'object' ? { ...item, ...clean(item) } : item));

export async function backendSaveLetters(coupleId, letters) {
  const items = cleanItems(letters, (l) => ({ title: sanitizeText(l.title, 300), content: sanitizeText(l.content, 10000), author: sanitizeText(l.author, 100) }));
  rememberOnDevice('lovi_letters', items);
  return saveSharedList('letters', coupleId, items);
}

export async function backendSaveStickyNotes(coupleId, notes) {
  return saveSharedList('sticky_notes', coupleId, cleanItems(notes, (n) => ({ text: sanitizeText(n.text, 1000) })));
}

export async function backendSaveEvents(coupleId, events) {
  rememberOnDevice('lovi_events', events);
  return saveSharedList('events', coupleId, events);
}

export const backendSaveCapsules = (coupleId, capsules) => saveSharedList('capsules', coupleId, capsules);

export async function backendSavePhotobooth(coupleId, photos) {
  rememberOnDevice('lovi_photobooth_stills', photos);
  return saveSharedList('photobooth', coupleId, photos);
}

// =============================================================
// ONLINE DUO MINI-GAMES REALTIME SYNCHRONIZATION
// =============================================================

function getCleanGameChannel(coupleId, gameId) {
  let cId = coupleId;
  // A kitchen room code (CHEF-...) is not a couple: the database only lets a couple into its own channel
  const isInvalid = !cId || cId === 'shared_couple_room' || /^chef/i.test(cId) || cId.includes('partner-pending') || cId.includes('partner-default');
  if (isInvalid && typeof window !== 'undefined') {
    try {
      const u = localStorage.getItem('lovi_user');
      const p = localStorage.getItem('lovi_partner');
      const uObj = u ? JSON.parse(u) : null;
      const pObj = p ? JSON.parse(p) : null;

      cId = uObj?.coupleId || uObj?.couple_id || pObj?.coupleId || pObj?.couple_id;
      if (!cId && uObj?.id && pObj?.id) {
        cId = `duo_${[String(uObj.id), String(pObj.id)].sort().join('_')}`;
      }
      if (!cId) {
        cId = uObj?.coupleCode || pObj?.coupleCode;
      }
    } catch {}
  }
  if (!cId || cId.includes('partner-pending') || cId.includes('partner-default')) {
    cId = getSoloKey();
  }
  const safeCouple = String(cId).trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_');
  const safeGame = String(gameId || 'game').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_');
  return `game_${safeGame}_${safeCouple}`;
}

/**
 * Broadcast an event for an online duo mini-game (Love Tac-Toe, Doodle, Quiz, Memory, Would You Rather, Overcooked)
 */
export async function broadcastGameEvent(coupleId, gameId, eventData = {}) {
  const channel = getCleanGameChannel(coupleId, gameId);
  const safeGame = String(gameId || 'game').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_');
  
  let senderId = eventData.senderId || auth?.currentUser?.uid;
  if (!senderId && typeof window !== 'undefined') {
    try {
      const u = localStorage.getItem('lovi_user');
      if (u) senderId = JSON.parse(u)?.id || 'anon';
    } catch {
      senderId = 'anon';
    }
  }
  if (!senderId) senderId = 'anon';

  // Sanitize eventData: omit any keys that have undefined value so Firestore/RTDB never reject
  const sanitizedEventData = {};
  if (eventData && typeof eventData === 'object') {
    for (const [k, v] of Object.entries(eventData)) {
      if (v !== undefined) {
        sanitizedEventData[k] = v;
      }
    }
  }
  
  const payload = {
    gameId: safeGame,
    channel,
    coupleId: coupleId || 'shared_couple_room',
    ...sanitizedEventData,
    senderId,
    timestamp: Date.now()
  };

  // 1. Direct WebRTC PeerBus dispatch (only connect if not already connected/connecting)
  try {
    if (!peerBus.isConnected && !peerBus.peer) {
      peerBus.connect(coupleId || channel);
    }
    peerBus.send({ isGameEvent: true, channel, safeGame, payload });
  } catch (e) {}

  // 2. Firebase Realtime Database dispatch (UNLIMITED writes, zero quota exhaustion!)
  if (rtdb) {
    try {
      sendToSlot(`mini_games/${channel}`, payload);
    } catch (e) {}
  }

  // 3. Instant cross-tab storage bus dispatch (0ms latency, zero Firestore quota)
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem('lovi_game_bus', JSON.stringify({
        channel,
        safeGame,
        payload,
        _ts: Date.now() + Math.random()
      }));
    } catch {}
  }

  // 3. Instant BroadcastChannel dispatch across room, game, and global channels
  if (typeof window !== 'undefined' && window.BroadcastChannel) {
    try {
      broadcastViaPooledChannel(`lovi_game_${channel}`, payload);
      broadcastViaPooledChannel(`lovi_game_${safeGame}_global`, payload);
      broadcastViaPooledChannel(`lovi_game_game_${safeGame}_shared_couple_room`, payload);
    } catch {}
  }

  // 4. Non-blocking Firestore write for cross-device remote persistence (quota-safe)
  // Skip high-frequency ephemeral pings (heartbeats, pulses) so Firestore quota is never exhausted
  const isHighFreq = ['HEARTBEAT', 'PULSE', 'PING', 'CURSOR'].includes(sanitizedEventData.action || sanitizedEventData.type);
  if (!isHighFreq && isFirebaseConfigured && db) {
    Promise.race([
      Promise.all([
        setDoc(doc(db, 'mini_games', channel), payload),
        setDoc(doc(db, 'live_events', channel), {
          type: 'GAME_EVENT',
          ...payload
        })
      ]),
      new Promise((_, reject) => setTimeout(() => reject(new Error('Firestore write timeout')), 2500))
    ]).catch((e) => {
      // Gracefully silent on quota exceeded (WebRTC & RTDB already delivered it!)
    });
  }
}

/**
 * Subscribe to real-time events for an online duo mini-game
 */
export function subscribeToGameEvents(coupleId, gameId, onEvent) {
  if (!onEvent) return () => {};
  const channel = getCleanGameChannel(coupleId, gameId);
  const safeGame = String(gameId || 'game').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_');
  const cleanups = [];
  const handledPackets = new Set();

  const handlePacket = (data) => {
    if (!data) return;
    const isRequestSync = data.action === 'REQUEST_SYNC' || data.type === 'REQUEST_SYNC';
    if (!isRequestSync) {
      const packetKey = `${data.senderId || ''}_${data.timestamp || ''}_${data.action || data.type || ''}_${JSON.stringify(data.board || data.strokes || data.answer || data.picks || data.cardId || data.nextIndex || '')}`;
      if (handledPackets.has(packetKey)) return;
      handledPackets.add(packetKey);
      if (handledPackets.size > 200) {
        const first = handledPackets.values().next().value;
        handledPackets.delete(first);
      }
    }
    onEvent(data);
  };

  // 1. Direct WebRTC PeerBus listener (Realtime across internet with 0 Firestore quota)
  peerBus.connect(coupleId || channel);
  const unsubPeer = peerBus.subscribe((packet) => {
    if (!packet) return;
    if (packet.isGameEvent && packet.payload) {
      const matches = packet.safeGame === safeGame || packet.channel === channel || packet.payload.gameId === safeGame;
      if (matches) {
        handlePacket(packet.payload);
      }
    } else if (packet.gameId === safeGame || packet.channel === channel) {
      handlePacket(packet);
    }
  });
  cleanups.push(unsubPeer);

  // 2. Firebase Realtime Database listener (UNLIMITED writes, zero quota exhaustion!)
  if (rtdb) {
    try {
      const stopGameRef = listenToSlots(`mini_games/${channel}`, handlePacket);
      cleanups.push(() => {
        try { stopGameRef(); } catch {}
      });
    } catch (e) {}
  }

  // 3. Instant cross-tab storage event bus listener
  if (typeof window !== 'undefined') {
    const handleGameStorage = (e) => {
      if (e.key === 'lovi_game_bus' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (parsed && parsed.payload) {
            const matchesGame = parsed.safeGame === safeGame || parsed.channel === channel || parsed.payload.gameId === safeGame;
            if (matchesGame) {
              handlePacket(parsed.payload);
            }
          }
        } catch {}
      }
    };
    window.addEventListener('storage', handleGameStorage);
    cleanups.push(() => window.removeEventListener('storage', handleGameStorage));
  }

  // 3. BroadcastChannel listeners
  if (typeof window !== 'undefined' && window.BroadcastChannel) {
    try {
      const bc = new BroadcastChannel(`lovi_game_${channel}`);
      bc.onmessage = (e) => {
        if (e.data) handlePacket(e.data);
      };
      cleanups.push(() => { try { bc.close(); } catch {} });

      const gameBc = new BroadcastChannel(`lovi_game_${safeGame}_global`);
      gameBc.onmessage = (e) => {
        if (e.data) handlePacket(e.data);
      };
      cleanups.push(() => { try { gameBc.close(); } catch {} });

      const globalBc = new BroadcastChannel(`lovi_game_game_${safeGame}_shared_couple_room`);
      globalBc.onmessage = (e) => {
        if (e.data) handlePacket(e.data);
      };
      cleanups.push(() => { try { globalBc.close(); } catch {} });
    } catch {}
  }

  // 4. Firestore snapshot listeners with timeout / error handling
  if (isFirebaseConfigured && db) {
    try {
      const unsub = onSnapshot(doc(db, 'mini_games', channel), (snap) => {
        if (snap.exists()) {
          handlePacket(snap.data());
        }
      }, (err) => {
        // Quota exceeded: silent fallback
      });
      cleanups.push(unsub);

      const unsubLive = onSnapshot(doc(db, 'live_events', channel), (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          if (d && (d.type === 'GAME_EVENT' || d.gameId === safeGame)) {
            handlePacket(d);
          }
        }
      }, (err) => {
        // Quota exceeded: silent fallback
      });
      cleanups.push(unsubLive);
    } catch (e) {
      // Setup error fallback
    }
  }

  return () => {
    cleanups.forEach(fn => {
      try { fn(); } catch {}
    });
  };
}

// =========================================================================
// =========================================================================
// Real-Time Couple Vinyl Shelf (Album Rail) Persistence & Cross-Device Sync
// =========================================================================

/** `before`: the list this device showed before the change, so only what was added or removed is sent */
export async function backendSaveVinylAlbums(coupleId, albums, before = []) {
  const targetId = coupleId || 'default';
  const rawList = Array.isArray(albums) ? albums : [];
  const dataToSave = rawList.map(a => {
    if (!a || typeof a !== 'object') return a;
    const durSec = Number(a.duration || (a.durationMs ? Math.round(a.durationMs / 1000) : 180));
    const durMs = Number(a.durationMs || (a.duration ? a.duration * 1000 : 180000));
    return {
      id: String(a.id || ('vinyl_' + Date.now())),
      title: sanitizeText(a.title, 200),
      subtitle: sanitizeText(a.subtitle, 200),
      album: sanitizeText(a.album, 200),
      genre: sanitizeText(a.genre, 60) || '',
      src: a.src || a.imageUrl || a.coverUrl || '',
      fullAudioUrl: a.fullAudioUrl || '',
      previewUrl: a.previewUrl || '',
      audioUrl: a.audioUrl || '',
      youtubeId: a.youtubeId || '',
      releaseDate: a.releaseDate || '',
      duration: durSec,
      durationMs: durMs,
      isDefault: Boolean(a.isDefault),
      addedBy: a.addedBy || '',
      addedAt: a.addedAt || Date.now()
    };
  });

  const sanitized = sanitizeForFirestore(dataToSave) || [];

  // 1. Dual-key local persistence
  try {
    setItemSafe(`lovi_vinyl_shelf_${targetId}`, sanitized);
    setItemSafe('lovi_vinyl_shelf_v1', sanitized);
  } catch (err) {
    console.warn('[StorageEngine] Error saving vinyl shelf locally:', err);
  }

  // 2. BroadcastChannel for instant cross-tab sync
  if (typeof window !== 'undefined' && window.BroadcastChannel) {
    try {
      broadcastViaPooledChannel(`lovi_vinyl_shelf_${targetId}`, sanitized);
      if (targetId !== 'default') {
        broadcastViaPooledChannel('lovi_vinyl_shelf_v1', sanitized);
      }
    } catch {}
  }

  // 3. Realtime Database (instant cloud sync across partner devices)
  let shelf = sanitized;
  if (rtdb && targetId) {
    try {
      const { committed, snapshot } = await rtdbTransaction(rtdbRef(rtdb, `vinyl_shelf/${privateStoreId(targetId)}`), (saved) => {
        const there = Array.isArray(saved) ? saved : saved?.items;
        return { items: there ? applyListChange(Object.values(there), before, sanitized) : sanitized, updatedAt: Date.now() };
      });
      if (committed) shelf = Object.values(snapshot.val()?.items || {});
      if (targetId !== 'default') {
        rtdbSet(rtdbRef(rtdb, `couples/${targetId}/vinylAlbums`), shelf).catch(() => {});
      }
    } catch (err) {
      console.warn('[RTDB Vinyl Shelf Save]', err);
    }
  }

  // 4. Firestore persistence (durable cloud storage)
  if (isFirebaseConfigured && db) {
    try {
      if (targetId !== 'default') {
        setDoc(doc(db, 'couples', targetId), sanitizeForFirestore({
          vinylAlbums: shelf,
          updatedAt: Date.now()
        }), { merge: true }).catch(() => {});
      }
      setDoc(doc(db, 'vinyl_shelf', privateStoreId(targetId)), sanitizeForFirestore({
        items: shelf,
        updatedAt: Date.now()
      }), { merge: true }).catch(() => {});
    } catch (err) {
      console.warn('[Firestore Vinyl Shelf Save]', err);
    }
  }
}

export async function backendGetVinylAlbums(coupleId, fallback = []) {
  const targetId = coupleId || 'default';
  const targetsToCheck = [privateStoreId(targetId)];

  const ensureDuration = (items) => {
    if (!Array.isArray(items)) return DEFAULT_VINYL_ALBUMS;
    const formatted = items.map(a => ({
      ...a,
      duration: Number(a.duration || (a.durationMs ? Math.round(a.durationMs / 1000) : 180)),
      durationMs: Number(a.durationMs || (a.duration ? a.duration * 1000 : 180000))
    }));
    return enhanceAlbumsWithDefaults(formatted);
  };

  // 1. RTDB fetch (ultra-fast, real-time)
  if (rtdb) {
    for (const cid of targetsToCheck) {
      try {
        const snap = await Promise.race([
          rtdbGet(rtdbRef(rtdb, `vinyl_shelf/${cid}`)),
          new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 2500))
        ]);
        if (snap && snap.exists()) {
          const val = snap.val();
          const items = Array.isArray(val) ? val : (val?.items || []);
          if (Array.isArray(items) && items.length > 0) {
            const formatted = ensureDuration(items);
            try {
              setItemSafe(`lovi_vinyl_shelf_${targetId}`, formatted);
              setItemSafe('lovi_vinyl_shelf_v1', formatted);
            } catch {}
            return formatted;
          }
        }

        const coupleSnap = await rtdbGet(rtdbRef(rtdb, `couples/${cid}/vinylAlbums`)).catch(() => null);
        if (coupleSnap && coupleSnap.exists()) {
          const cVal = coupleSnap.val();
          if (Array.isArray(cVal) && cVal.length > 0) {
            const formatted = ensureDuration(cVal);
            try {
              setItemSafe(`lovi_vinyl_shelf_${targetId}`, formatted);
              setItemSafe('lovi_vinyl_shelf_v1', formatted);
            } catch {}
            return formatted;
          }
        }
      } catch (err) {}
    }
  }

  // 2. Firestore fetch
  if (isFirebaseConfigured && db) {
    for (const cid of targetsToCheck) {
      try {
        const snap = await Promise.race([
          getDoc(doc(db, 'couples', cid)),
          new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 2000))
        ]);
        if (snap && snap.exists()) {
          const data = snap.data();
          if (Array.isArray(data?.vinylAlbums) && data.vinylAlbums.length > 0) {
            const formatted = ensureDuration(data.vinylAlbums);
            try {
              setItemSafe(`lovi_vinyl_shelf_${targetId}`, formatted);
              setItemSafe('lovi_vinyl_shelf_v1', formatted);
            } catch {}
            return formatted;
          }
        }
      } catch (err) {}
    }
  }

  // 3. Fallback to localStorage
  try {
    for (const cid of targetsToCheck) {
      const savedByCouple = getItemSync(`lovi_vinyl_shelf_${cid}`);
      if (Array.isArray(savedByCouple) && savedByCouple.length > 0) return ensureDuration(savedByCouple);

      const rawCouple = localStorage.getItem(`lovi_vinyl_shelf_${cid}`);
      if (rawCouple) {
        const parsed = JSON.parse(rawCouple);
        if (Array.isArray(parsed) && parsed.length > 0) return ensureDuration(parsed);
      }
    }

    const savedGlobal = getItemSync('lovi_vinyl_shelf_v1');
    if (Array.isArray(savedGlobal) && savedGlobal.length > 0) return ensureDuration(savedGlobal);

    const rawGlobal = localStorage.getItem('lovi_vinyl_shelf_v1');
    if (rawGlobal) {
      const parsed = JSON.parse(rawGlobal);
      if (Array.isArray(parsed) && parsed.length > 0) return ensureDuration(parsed);
    }
  } catch {}

  return ensureDuration(fallback);
}

export function subscribeToVinylAlbums(coupleId, onUpdate) {
  if (!coupleId || !onUpdate) return () => {};
  const cleanups = [];
  let lastKnownHash = '';

  const handleAlbums = (rawList) => {
    if (!rawList) return;
    const items = Array.isArray(rawList) ? rawList : (rawList.items || rawList.vinylAlbums || []);
    if (!Array.isArray(items) || items.length === 0) return;

    const currentHash = items.map(a => `${a.id || a.title}_${a.duration || a.durationMs || ''}`).join('|');
    if (currentHash === lastKnownHash) return;
    lastKnownHash = currentHash;

    const formatted = enhanceAlbumsWithDefaults(items.map(a => ({
      ...a,
      duration: Number(a.duration || (a.durationMs ? Math.round(a.durationMs / 1000) : 180)),
      durationMs: Number(a.durationMs || (a.duration ? a.duration * 1000 : 180000))
    })));

    try {
      setItemSafe(`lovi_vinyl_shelf_${coupleId}`, formatted);
      setItemSafe('lovi_vinyl_shelf_v1', formatted);
    } catch {}

    onUpdate(formatted);
  };

  // 1. Cross-tab BroadcastChannel & LocalStorage Event Bus, only without the Realtime Database: they carry one device's own list
  if (!rtdb && typeof window !== 'undefined') {
    if (window.BroadcastChannel) {
      try {
        const bc = new BroadcastChannel(`lovi_vinyl_shelf_${coupleId}`);
        bc.onmessage = (e) => {
          if (!e.data) return;
          handleAlbums(e.data);
        };
        cleanups.push(() => { try { bc.close(); } catch {} });

        if (coupleId !== 'default') {
          const bcGlobal = new BroadcastChannel('lovi_vinyl_shelf_v1');
          bcGlobal.onmessage = (e) => {
            if (!e.data) return;
            handleAlbums(e.data);
          };
          cleanups.push(() => { try { bcGlobal.close(); } catch {} });
        }
      } catch {}
    }

    const handleStorage = (e) => {
      if ((e.key === `lovi_vinyl_shelf_${coupleId}` || e.key === 'lovi_vinyl_shelf_v1') && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed) && parsed.length > 0) {
            handleAlbums(parsed);
          }
        } catch {}
      }
    };
    window.addEventListener('storage', handleStorage);
    cleanups.push(() => window.removeEventListener('storage', handleStorage));
  }

  // 2. Realtime Database listener (Zero-latency instant cloud sync across partner devices)
  if (rtdb && coupleId) {
    try {
      const vinylRef = rtdbRef(rtdb, `vinyl_shelf/${privateStoreId(coupleId)}`);
      const stopVinylRef = rtdbOnValue(vinylRef, (snapshot) => {
        if (snapshot.exists()) {
          const val = snapshot.val();
          handleAlbums(val?.items || val);
        }
      });
      cleanups.push(() => { try { stopVinylRef(); } catch {} });
    } catch (e) {
      console.warn('[RTDB subscribeToVinylAlbums error]', e);
    }
  }

  // 3. Firestore snapshot listener, only without the Realtime Database: its copies arrive later and would bring old lists back
  if (!rtdb && isFirebaseConfigured && db) {
    try {
      const unsubFsVinyl = onSnapshot(doc(db, 'vinyl_shelf', privateStoreId(coupleId)), (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          handleAlbums(data?.items || data?.vinylAlbums);
        }
      }, () => {});
      cleanups.push(unsubFsVinyl);

      if (coupleId !== 'default') {
        const unsubFsCouple = onSnapshot(doc(db, 'couples', coupleId), (snap) => {
          if (snap.exists()) {
            const data = snap.data();
            if (data?.vinylAlbums) {
              handleAlbums(data.vinylAlbums);
            }
          }
        }, () => {});
        cleanups.push(unsubFsCouple);
      }
    } catch (e) {
      console.warn('[Firestore subscribeToVinylAlbums error]', e);
    }
  }

  return () => {
    cleanups.forEach(fn => {
      try { fn(); } catch {}
    });
  };
}

