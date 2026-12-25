import React, { useState, useEffect, lazy, Suspense } from 'react';
import ErrorBoundary from './components/ErrorBoundary';
import Auth from './pages/Auth';
import CouplePairing from './pages/CouplePairing';
import { 
  backendGetCurrentSession, 
  backendGetPartner, 
  backendSignOut, 
  backendUpdateUserProfile, 
  subscribeToUserDoc,
  resetAllCoupleData, 
  isSupabaseConfigured, 
} from './services/supabase';
import { turnOffAlerts } from './utils/alerts';
import { isDefaultAvatar } from './utils/avatarUtils';
import './styles/global.css';
import './styles/phone.css';

const loadMainApp = () => import('./MainApp');
const MainApp = lazy(loadMainApp);
const OnboardingWizard = lazy(() => import('./pages/OnboardingWizard')); // brings the 3D character along

// Signed in last time: fetch the app at once, while the session is being checked
try { if (localStorage.getItem('lovi_user')) loadMainApp().catch(() => {}); } catch { /* storage blocked: it loads when needed */ }

const opening = <div className="app-opening" role="status">Opening Lovi</div>;

// Helper to determine if user has already customized character & theme
function checkIfUserSetupDone(userObj) {
  if (!userObj) return false;

  // 1. Persistent local storage marker for this specific account
  if (userObj.id && localStorage.getItem(`lovi_setup_done_${userObj.id}`) === 'true') {
    return true;
  }

  // 2. Demo accounts already have characters and setup done
  const email = (userObj.email || '').toLowerCase();
  const uid = String(userObj.id || '');
  if (
    uid === 'alex' || 
    uid === 'sam' || 
    uid === 'user-alex' || 
    uid === 'user-sam' || 
    email === 'alex@lovi.app' || 
    email === 'sam@lovi.app'
  ) {
    return true;
  }

  // 3. User object flags from database / profile
  if (userObj.setupCompleted || userObj.setup_completed || userObj.hasCompletedSetup || userObj.has_completed_setup) {
    return true;
  }

  // 4. If user already chose a gender
  if (userObj.gender === 'male' || userObj.gender === 'female' || userObj.gender === 'neutral') {
    return true;
  }

  // 5. If user already has customized avatar data in profile
  if (userObj.avatar_data && typeof userObj.avatar_data === 'object' && Object.keys(userObj.avatar_data).length > 0) {
    return true;
  }

  return false;
}

export default function App() {
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem('lovi_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [partnerUser, setPartnerUser] = useState(() => {
    try {
      const saved = localStorage.getItem('lovi_partner');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [hasCompletedSetup, setHasCompletedSetup] = useState(() => {
    try {
      const saved = localStorage.getItem('lovi_user');
      if (saved) return checkIfUserSetupDone(JSON.parse(saved));
      return false;
    } catch {
      return false;
    }
  });
  const [isCouplePaired, setIsCouplePaired] = useState(() => {
    try {
      const hasSkipped = localStorage.getItem('lovi_skip_pairing') === 'true';
      const saved = localStorage.getItem('lovi_user');
      const savedP = localStorage.getItem('lovi_partner');
      if (saved) {
        const u = JSON.parse(saved);
        return Boolean(u.coupleId || u.couple_id || savedP || hasSkipped);
      }
      return hasSkipped;
    } catch {
      return false;
    }
  });
  const [loading, setLoading] = useState(() => {
    try {
      return !localStorage.getItem('lovi_user');
    } catch {
      return true;
    }
  });

  // Check existing session on mount
  useEffect(() => {
    let isMounted = true;
    const safetyTimer = setTimeout(() => {
      if (isMounted) setLoading(false);
    }, 700);

    async function initSession() {
      try {
        const sessionRes = await backendGetCurrentSession();
        if (!isMounted) return;

        if (sessionRes?.user) {
          let userObj = sessionRes.profile || sessionRes.user;

          // Merge latest saved avatar & profile settings from localStorage only if exact same user
          try {
            const savedLocalUser = localStorage.getItem('lovi_user');
            if (savedLocalUser) {
              const parsed = JSON.parse(savedLocalUser);
              const userUid = userObj.id || userObj.uid || sessionRes.user?.uid;
              const isMatch = Boolean(
                userUid && (parsed.id === userUid || parsed.uid === userUid) ||
                (parsed.email && userObj.email && parsed.email.toLowerCase() === userObj.email.toLowerCase())
              );

              if (isMatch) {
                userObj = {
                  ...parsed,
                  ...userObj, // Server data & authenticated identity ALWAYS take precedence!
                  name: userObj.name || userObj.displayName || userObj.display_name || parsed.name,
                  id: userUid,
                  uid: userUid,
                  coupleId: userObj.coupleId || parsed.coupleId || null,
                  partnerId: userObj.partnerId || parsed.partnerId || null,
                  avatar: {
                    ...(parsed.avatar || {}),
                    ...(userObj.avatar_data || {}),
                    ...(userObj.avatar || {})
                  },
                  currentMood: parsed.currentMood || userObj.currentMood || 'peaceful',
                  moodUpdatedAt: parsed.moodUpdatedAt || userObj.moodUpdatedAt || Date.now()
                };
              }
            }
          } catch (e) {}

          // Ensure name is preserved from session user if missing
          if (!userObj.name && sessionRes.user?.displayName) {
            userObj.name = sessionRes.user.displayName;
          }

          if (isMounted) setCurrentUser(userObj);
          try {
            localStorage.setItem('lovi_user', JSON.stringify(userObj));
          } catch {}
          
          let partnerObj = await backendGetPartner(userObj);
          if (!isMounted) return;

          if (partnerObj) {
            try {
              const savedPartner = localStorage.getItem('lovi_partner');
              if (savedPartner) {
                const parsedP = JSON.parse(savedPartner);
                const isSamePartner = Boolean(
                  parsedP.id && partnerObj.id && String(parsedP.id) === String(partnerObj.id)
                );

                if (isSamePartner) {
                  const pTime = Number(partnerObj.moodUpdatedAt || partnerObj.mood_updated_at || 0);
                  const savedTime = Number(parsedP.moodUpdatedAt || parsedP.mood_updated_at || 0);
                  const resolvedMood = (savedTime > pTime && parsedP.currentMood)
                    ? parsedP.currentMood
                    : (partnerObj.currentMood || partnerObj.current_mood || partnerObj.mood || parsedP.currentMood || 'peaceful');
                  const resolvedMoodTime = Math.max(pTime, savedTime) || Date.now();

                  const isParsedCustom = parsedP?.avatar && !isDefaultAvatar(parsedP.avatar);
                  const isPartnerCustom = partnerObj?.avatar && !isDefaultAvatar(partnerObj.avatar);

                  let resolvedAvatar = parsedP?.avatar || {};
                  if (isPartnerCustom) {
                    resolvedAvatar = { ...resolvedAvatar, ...partnerObj.avatar };
                  } else if (!isParsedCustom) {
                    resolvedAvatar = { ...resolvedAvatar, ...(partnerObj.avatar || {}) };
                  }

                  partnerObj = {
                    ...parsedP,
                    ...partnerObj,
                    avatar: resolvedAvatar,
                    currentMood: resolvedMood,
                    moodUpdatedAt: resolvedMoodTime
                  };
                } else {
                  // Partner changed or old cache is stale: discard old partner cache
                  localStorage.removeItem('lovi_partner');
                }
              }
            } catch (e) {}
            try {
              localStorage.setItem('lovi_partner', JSON.stringify(partnerObj));
            } catch (e) {}
          } else {
            // User currently has no active partner
            try { localStorage.removeItem('lovi_partner'); } catch {}
          }
          if (isMounted) setPartnerUser(partnerObj);
          
          const isSetupDone = checkIfUserSetupDone(userObj);
          if (isMounted) setHasCompletedSetup(isSetupDone);

          const hasSkipped = localStorage.getItem('lovi_skip_pairing') === 'true';
          const hasCouple = Boolean(userObj.coupleId || userObj.couple_id || partnerObj);
          if (isMounted) setIsCouplePaired(hasCouple || hasSkipped);
        } else {
          if (isMounted) {
            setCurrentUser(null);
            setPartnerUser(null);
            setHasCompletedSetup(false);
            setIsCouplePaired(false);
          }
        }
      } catch (err) {
        console.warn('Session init error:', err);
      } finally {
        clearTimeout(safetyTimer);
        if (isMounted) setLoading(false);
      }
    }

    initSession();

    return () => {
      isMounted = false;
      clearTimeout(safetyTimer);
    };
  }, []);

  // Real-time synchronization: Listen for live updates on currentUser doc
  // (e.g. partner pairs, partner switches, or partner unpairs)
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
        const updatedUser = {
          ...currentUser,
          ...freshData,
          coupleId: null,
          partnerId: null
        };
        setCurrentUser(updatedUser);
        setPartnerUser(null);
        setIsCouplePaired(false);
        try {
          localStorage.setItem('lovi_user', JSON.stringify(updatedUser));
          localStorage.removeItem('lovi_partner');
        } catch {}
        return;
      }

      // Preserve existing coupleId/partnerId during partial user updates
      const resolvedCoupleId = freshData.coupleId || freshData.couple_id || currentUser.coupleId || currentUser.couple_id;
      const resolvedPartnerId = freshData.partnerId || freshData.partner_id || currentUser.partnerId || currentUser.partner_id;

      // 2. Handle pairing or partner switch
      const isPartnerChanged = freshData.partnerId && freshData.partnerId !== currentUser.partnerId;
      const isCoupleChanged = freshData.coupleId && freshData.coupleId !== currentUser.coupleId;

      if ((resolvedCoupleId || resolvedPartnerId) && (isCoupleChanged || isPartnerChanged || !partnerUser)) {
        localStorage.removeItem('lovi_skip_pairing');
        if (isPartnerChanged) {
          try { localStorage.removeItem('lovi_partner'); } catch {}
        }

        const updatedUser = {
          ...currentUser,
          ...freshData,
          coupleId: resolvedCoupleId,
          partnerId: resolvedPartnerId
        };
        setCurrentUser(updatedUser);
        try {
          localStorage.setItem('lovi_user', JSON.stringify(updatedUser));
        } catch {}

        const partnerObj = await backendGetPartner(updatedUser);
        if (partnerObj) {
          try {
            const saved = localStorage.getItem('lovi_partner');
            if (saved) {
              const parsed = JSON.parse(saved);
              if (parsed?.avatar && !isDefaultAvatar(parsed.avatar) && isDefaultAvatar(partnerObj.avatar)) {
                partnerObj.avatar = parsed.avatar;
              }
            }
            localStorage.setItem('lovi_partner', JSON.stringify(partnerObj));
          } catch {}
          setPartnerUser(partnerObj);
          setIsCouplePaired(true);
        } else {
          setPartnerUser(null);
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
  }, [currentUser?.id, currentUser?.coupleId, currentUser?.partnerId, Boolean(partnerUser)]);

  const handleAuthSuccess = async (user, profile, options = {}) => {
    let userObj = profile || user;
    try {
      const savedLocalUser = localStorage.getItem('lovi_user');
      if (savedLocalUser) {
        const parsed = JSON.parse(savedLocalUser);
        const userUid = userObj.id || userObj.uid || user?.uid;
        const isMatch = Boolean(
          userUid && (parsed.id === userUid || parsed.uid === userUid) ||
          (parsed.email && userObj.email && parsed.email.toLowerCase() === userObj.email.toLowerCase())
        );
        if (isMatch) {
          userObj = {
            ...parsed,
            ...userObj, // Server data takes precedence!
            name: userObj.name || userObj.displayName || userObj.display_name || parsed.name,
            coupleId: userObj.coupleId || parsed.coupleId || null,
            partnerId: userObj.partnerId || parsed.partnerId || null,
            avatar: {
              ...(parsed.avatar || {}),
              ...(userObj.avatar || userObj.avatar_data || {})
            }
          };
        }
      }
    } catch (e) {}

    // Ensure name is properly populated
    if (!userObj.name && user?.displayName) {
      userObj.name = user.displayName;
    }

    setCurrentUser(userObj);
    try {
      localStorage.setItem('lovi_user', JSON.stringify(userObj));
    } catch {}
    
    // For fresh signups, partner is null. Only query partner if coupleId or partnerId exists!
    let partnerObj = null;
    if (!options.isSignUp && (userObj.coupleId || userObj.partnerId)) {
      partnerObj = await backendGetPartner(userObj);
    }
    setPartnerUser(partnerObj);
    const hasSkipped = localStorage.getItem('lovi_skip_pairing') === 'true';
    const hasCouple = Boolean(userObj.coupleId || userObj.couple_id || partnerObj);
    setIsCouplePaired(hasCouple || hasSkipped);

    // Only prompt for character & theme when it's first-time login or signup.
    // If the user already made it, bypass onboarding and go straight into the sanctuary!
    if (options.isSignUp) {
      setHasCompletedSetup(false);
    } else {
      const alreadySetup = checkIfUserSetupDone(userObj);
      setHasCompletedSetup(alreadySetup);
    }
  };

  const handleSetupComplete = async (updatedUser, themeId, typographyId, specialDates) => {
    const birthday = specialDates?.birthday || updatedUser?.birthday;
    const anniversaryDate = specialDates?.anniversaryDate || updatedUser?.anniversaryDate;

    const userWithSetup = {
      ...updatedUser,
      ...(birthday ? { birthday } : {}),
      ...(anniversaryDate ? { anniversaryDate } : {}),
      setupCompleted: true
    };

    if (userWithSetup?.id) {
      localStorage.setItem(`lovi_setup_done_${userWithSetup.id}`, 'true');
    }
    localStorage.setItem('lovi_user', JSON.stringify(userWithSetup));

    if (birthday || anniversaryDate) {
      try {
        const saved = JSON.parse(localStorage.getItem('lovi_milestones') || '{}');
        const nextMilestones = {
          ...saved,
          ...(birthday ? { userBirthday: birthday } : {}),
          ...(anniversaryDate ? { anniversaryDate } : {}),
          autoAddToReminders: true
        };
        localStorage.setItem('lovi_milestones', JSON.stringify(nextMilestones));
      } catch (e) {
        console.error('Error saving milestones:', e);
      }
    }
    
    if (themeId) {
      localStorage.setItem('lovi_theme', themeId);
      if (themeId === 'default') {
        document.documentElement.removeAttribute('data-theme');
      } else {
        document.documentElement.setAttribute('data-theme', themeId);
      }
    }
    
    if (typographyId) {
      localStorage.setItem('lovi_typography', typographyId);
    }
    
    // Sync to Supabase profiles & local database
    await backendUpdateUserProfile(userWithSetup.id, {
      gender: userWithSetup.gender,
      avatar: userWithSetup.avatar,
      theme: themeId,
      birthday: birthday || userWithSetup.birthday,
      anniversaryDate: anniversaryDate || userWithSetup.anniversaryDate,
      setupCompleted: true
    });
    
    setCurrentUser(userWithSetup);
    setHasCompletedSetup(true);
  };

  const handleSkipSetup = async () => {
    if (currentUser?.id) {
      localStorage.setItem(`lovi_setup_done_${currentUser.id}`, 'true');
      await backendUpdateUserProfile(currentUser.id, { setupCompleted: true });
    }
    setHasCompletedSetup(true);
  };

  const handlePairSuccess = async (coupleOrResult) => {
    localStorage.removeItem('lovi_skip_pairing');
    setIsCouplePaired(true);
    const coupleId = coupleOrResult?.id || coupleOrResult?.couple?.id;
    const coupleCode = coupleOrResult?.code || coupleOrResult?.couple?.code;
    const partner = coupleOrResult?.partner;

    const updatedUser = {
      ...(currentUser || {}),
      coupleId: coupleId || currentUser?.coupleId,
      coupleCode: coupleCode || currentUser?.coupleCode,
      partnerId: partner?.id || partner?.uid || currentUser?.partnerId,
      isUnpaired: null
    };
    setCurrentUser(updatedUser);
    try {
      localStorage.setItem('lovi_user', JSON.stringify(updatedUser));
    } catch {}
    
    let partnerObj = partner;
    if (!partnerObj && (updatedUser.coupleId || updatedUser.partnerId)) {
      partnerObj = await backendGetPartner(updatedUser);
    }
    setPartnerUser(partnerObj);
    if (partnerObj) {
      try {
        localStorage.setItem('lovi_partner', JSON.stringify(partnerObj));
      } catch {}
    }
  };

  const handleSkipPairing = () => {
    localStorage.setItem('lovi_skip_pairing', 'true');
    setIsCouplePaired(true);
  };

  const handleLogout = async () => {
    await turnOffAlerts(true); // while still signed in, so it may remove this device
    await backendSignOut();
    localStorage.removeItem('lovi_skip_pairing');
    localStorage.removeItem('lovi_user');
    localStorage.removeItem('lovi_partner');
    setCurrentUser(null);
    setPartnerUser(null);
    setHasCompletedSetup(false);
    setIsCouplePaired(false);
  };

  // The sign-in page is up: fetch the app in the background, so signing in does not wait for it
  const signedOut = !loading && !currentUser;
  useEffect(() => { if (signedOut) loadMainApp().catch(() => {}); }, [signedOut]);

  if (loading) return opening;

  // 1. Not Authenticated -> Show Auth Page (Login / Sign Up)
  if (!currentUser) {
    return <Auth onAuthSuccess={handleAuthSuccess} />;
  }

  // 2. Authenticated but Needs Gender/Character/Theme Customization -> Show Onboarding Wizard
  if (!hasCompletedSetup) {
    return (
      <ErrorBoundary>
        <Suspense fallback={opening}>
          <OnboardingWizard user={currentUser} onComplete={handleSetupComplete} onSkip={handleSkipSetup} />
        </Suspense>
      </ErrorBoundary>
    );
  }

  // 3. Authenticated but Couple Not Paired -> Show Couple Pairing Step
  if (!isCouplePaired) {
    return (
      <CouplePairing 
        user={currentUser} 
        onPairSuccess={handlePairSuccess} 
        onSkip={handleSkipPairing} 
      />
    );
  }

  // 4. Fully Authenticated, Configured & Paired -> Main Sanctuary
  return (
    <ErrorBoundary>
      <Suspense fallback={opening}>
        <MainApp sessionUser={currentUser} sessionPartner={partnerUser} onLogout={handleLogout} />
      </Suspense>
    </ErrorBoundary>
  );
}
