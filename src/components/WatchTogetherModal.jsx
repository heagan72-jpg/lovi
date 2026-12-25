import React, { useState, useEffect, useRef } from 'react';
import { 
  Tv, 
  X, 
  Minimize2, 
  Maximize2, 
  Play, 
  Pause,
  RotateCcw,
  RotateCw,
  Search, 
  Link as LinkIcon, 
  Heart, 
  Sparkles, 
  Volume2, 
  MessageSquare, 
  Check, 
  Share2, 
  Film,
  Users,
  Radio,
  Clipboard
} from 'lucide-react';
import { 
  CURATED_YOUTUBE_PRESETS, 
  YOUTUBE_REACTIONS, 
  extractYouTubeId, 
  getYouTubeEmbedUrl, 
  getSavedYouTubeState, 
  saveYouTubeState,
  formatVideoTime
} from '../utils/youtubeSyncService';
import { 
  broadcastGameEvent, 
  subscribeToGameEvents,
  backendSaveCinemaState,
  backendGetCinemaState,
  subscribeToCinemaState
} from '../services/firebase';
import { playPopSound, playCelebrateSound } from '../utils/soundEffects';

export default function WatchTogetherModal({ 
  isOpen, 
  onClose, 
  currentUser, 
  partner,
  onActivitySet
}) {
  const myUserId = currentUser?.id || 'p1';
  const partnerName = partner?.name || 'Partner';
  const coupleId = currentUser?.coupleId 
    || currentUser?.couple_id
    || partner?.coupleId 
    || partner?.couple_id
    || (currentUser?.id && partner?.id ? [currentUser.id, partner.id].sort().join('_') : 'shared_couple_room');

  const broadcastCinemaEvent = (actionType, eventPayload = {}) => {
    const cleanPayload = {};
    Object.keys(eventPayload).forEach(key => {
      if (eventPayload[key] !== undefined) {
        cleanPayload[key] = eventPayload[key];
      }
    });

    const data = {
      action: actionType,
      ...cleanPayload,
      senderId: myUserId,
      senderName: currentUser?.name || 'You',
      timestamp: Date.now()
    };
    broadcastGameEvent(coupleId, 'cinema', data);
  };

  const [currentVideoId, setCurrentVideoId] = useState(() => getSavedYouTubeState().videoId);
  const [currentVideoTitle, setCurrentVideoTitle] = useState(() => getSavedYouTubeState().title);
  const [urlInput, setUrlInput] = useState('');
  const [urlError, setUrlError] = useState(null);
  const [isMinimized, setIsMinimized] = useState(false);
  const [reactions, setReactions] = useState([]);
  const [cinemaChat, setCinemaChat] = useState([]);
  const [chatMessage, setChatMessage] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('All');

  // Synchronized Playback State
  const [isPlaying, setIsPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(300);
  const [syncNotice, setSyncNotice] = useState(null);

  const iframeRef = useRef(null);
  const pipIframeRef = useRef(null);
  const isRemoteActionRef = useRef(false);
  const ignoreStateChangesUntilRef = useRef(0);
  const currentTimeRef = useRef(0);
  currentTimeRef.current = currentTime;
  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;
  const currentVideoIdRef = useRef(currentVideoId);
  currentVideoIdRef.current = currentVideoId;
  const currentVideoTitleRef = useRef(currentVideoTitle);
  currentVideoTitleRef.current = currentVideoTitle;
  const videoVersionRef = useRef(0);
  const noticeTimerRef = useRef(null);

  const showSyncNotice = (text) => {
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    setSyncNotice(text);
    noticeTimerRef.current = setTimeout(() => setSyncNotice(null), 3200);
  };

  // Helper to post commands to YouTube iframe
  const postPlayerCommand = (func, args = []) => {
    const message = JSON.stringify({ event: 'command', func, args });
    if (iframeRef.current && iframeRef.current.contentWindow) {
      try {
        iframeRef.current.contentWindow.postMessage(message, '*');
      } catch (e) {}
    }
    if (pipIframeRef.current && pipIframeRef.current.contentWindow) {
      try {
        pipIframeRef.current.contentWindow.postMessage(message, '*');
      } catch (e) {}
    }
  };

  const handleIframeLoad = () => {
    const initPlayer = () => {
      try {
        const handshake = JSON.stringify({ event: 'listening', id: 1 });
        if (iframeRef.current && iframeRef.current.contentWindow) {
          iframeRef.current.contentWindow.postMessage(handshake, '*');
        }
        if (pipIframeRef.current && pipIframeRef.current.contentWindow) {
          pipIframeRef.current.contentWindow.postMessage(handshake, '*');
        }
      } catch (e) {}
      postPlayerCommand('addEventListener', ['onStateChange']);
      postPlayerCommand('addEventListener', ['infoDelivery']);
      if (currentTimeRef.current > 0) {
        postPlayerCommand('seekTo', [currentTimeRef.current, true]);
      }
      if (isPlayingRef.current) {
        postPlayerCommand('playVideo');
      } else {
        postPlayerCommand('pauseVideo');
      }
    };

    initPlayer();
    setTimeout(initPlayer, 400);
    setTimeout(initPlayer, 1000);
  };

  // Local 1-second progress ticker to keep UI scrubber and timestamp moving accurately
  useEffect(() => {
    if (!isPlaying || !isOpen) return;
    const ticker = setInterval(() => {
      setCurrentTime(prev => {
        const next = Math.min(prev + 1, duration || 9999);
        currentTimeRef.current = next;
        return next;
      });
      postPlayerCommand('getCurrentTime');
    }, 1000);
    return () => clearInterval(ticker);
  }, [isPlaying, isOpen, duration]);

  // Listen to incoming messages from YouTube player iframe
  useEffect(() => {
    const handleMessage = (e) => {
      if (e.source && e.source !== iframeRef.current?.contentWindow && e.source !== pipIframeRef.current?.contentWindow) {
        return; // Ignore messages from other iframes on the page (e.g. 3D room TV)
      }
      if (!e.data) return;
      let data = null;
      if (typeof e.data === 'string') {
        try {
          data = JSON.parse(e.data);
        } catch {
          return;
        }
      } else if (typeof e.data === 'object') {
        data = e.data;
      }
      if (!data) return;

      const isIgnoring = Date.now() < ignoreStateChangesUntilRef.current || isRemoteActionRef.current;

      if (data.event === 'onStateChange') {
        // 1: PLAYING, 2: PAUSED, 0: ENDED
        if (data.info === 1) {
          if (!isPlayingRef.current) {
            setIsPlaying(true);
            isPlayingRef.current = true;
            if (!isIgnoring) {
              broadcastCinemaEvent('PLAY', {
                time: currentTimeRef.current,
                videoId: currentVideoIdRef.current
              });
            }
          }
        } else if (data.info === 2) {
          if (isPlayingRef.current) {
            setIsPlaying(false);
            isPlayingRef.current = false;
            if (!isIgnoring) {
              broadcastCinemaEvent('PAUSE', {
                time: currentTimeRef.current,
                videoId: currentVideoIdRef.current
              });
            }
          }
        }
      } else if (data.event === 'infoDelivery' && data.info) {
        if (typeof data.info.currentTime === 'number') {
          const t = Math.floor(data.info.currentTime);
          if (Math.abs(currentTimeRef.current - t) > 1.5) {
            setCurrentTime(t);
            currentTimeRef.current = t;
          }
        }
        if (typeof data.info.duration === 'number' && data.info.duration > 0) {
          setDuration(Math.floor(data.info.duration));
        }
        if (!isIgnoring) {
          if (data.info.playerState === 1 && !isPlayingRef.current) {
            setIsPlaying(true);
            isPlayingRef.current = true;
          } else if (data.info.playerState === 2 && isPlayingRef.current) {
            setIsPlaying(false);
            isPlayingRef.current = false;
          }
        }
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [myUserId, currentUser?.name]);

  // Load latest stored state when opened & request sync from partner
  useEffect(() => {
    if (!isOpen) return;

    if (onActivitySet) {
      onActivitySet('movie');
    }

    // 1. Fetch authoritative state from cloud database (single source of truth for the couple)
    backendGetCinemaState(coupleId).then(cloudState => {
      if (cloudState && cloudState.videoId) {
        const cloudVer = cloudState.version || 1;
        if (cloudVer >= videoVersionRef.current) {
          videoVersionRef.current = cloudVer;
          setCurrentVideoId(cloudState.videoId);
          currentVideoIdRef.current = cloudState.videoId;
          setCurrentVideoTitle(cloudState.title || 'Shared YouTube Video');
          currentVideoTitleRef.current = cloudState.title || 'Shared YouTube Video';
          if (typeof cloudState.currentTime === 'number') {
            setCurrentTime(cloudState.currentTime);
            currentTimeRef.current = cloudState.currentTime;
          }
        }
      } else {
        const saved = getSavedYouTubeState();
        setCurrentVideoId(saved.videoId || CURATED_YOUTUBE_PRESETS[0].id);
        setCurrentVideoTitle(saved.title || CURATED_YOUTUBE_PRESETS[0].title);
      }
    });

    // 2. Ask partner for active cinema state so playback time is synchronized
    broadcastCinemaEvent('REQUEST_STATE', {
      time: currentTimeRef.current,
      isPlaying: isPlayingRef.current,
      version: videoVersionRef.current
    });
    // onActivitySet is a new function on every render: as a dependency it ran this again and again and pulled the video back
  }, [isOpen, coupleId, myUserId]);

  // Live real-time listener to cloud cinema state updates
  useEffect(() => {
    if (!isOpen || !coupleId) return;

    const unsubCloud = subscribeToCinemaState(coupleId, (cloud) => {
      if (!cloud || !cloud.videoId) return;
      const ver = cloud.version || 0;
      if (ver > videoVersionRef.current) {
        videoVersionRef.current = ver;
        if (cloud.videoId !== currentVideoIdRef.current) {
          ignoreStateChangesUntilRef.current = Date.now() + 3500;
          setCurrentVideoId(cloud.videoId);
          currentVideoIdRef.current = cloud.videoId;
          setCurrentVideoTitle(cloud.title || 'Shared YouTube Video');
          currentVideoTitleRef.current = cloud.title || 'Shared YouTube Video';
          setCurrentTime(cloud.currentTime || 0);
          currentTimeRef.current = cloud.currentTime || 0;
          setIsPlaying(cloud.isPlaying !== false);
          isPlayingRef.current = cloud.isPlaying !== false;
          showSyncNotice(`🎬 Cinema updated to: ${cloud.title}`);
        }
      }
    });

    return () => unsubCloud();
  }, [isOpen, coupleId]);

  // Real-time synchronization with partner
  useEffect(() => {
    if (!isOpen) return;

    const unsub = subscribeToGameEvents(coupleId, 'cinema', (event) => {
      if (!event) return;

      const action = event.action || event.type || event.payload?.action || event.payload?.type;
      const senderId = event.senderId || event.payload?.senderId;
      const senderName = event.senderName || event.payload?.senderName;
      const time = event.time ?? event.payload?.time;
      const videoId = event.videoId || event.payload?.videoId;
      const title = event.title || event.payload?.title;
      const partnerPlaying = event.isPlaying ?? event.payload?.isPlaying;
      const timestamp = event.timestamp || event.payload?.timestamp;
      const eventVersion = event.version || event.payload?.version || 0;

      if (senderId === myUserId) return; // Ignore own echo

      if (action === 'PAUSE') {
        isRemoteActionRef.current = true;
        ignoreStateChangesUntilRef.current = Date.now() + 2500;
        setIsPlaying(false);
        isPlayingRef.current = false;
        postPlayerCommand('pauseVideo');
        if (typeof time === 'number') {
          postPlayerCommand('seekTo', [time, true]);
          setCurrentTime(time);
          currentTimeRef.current = time;
        }
        showSyncNotice(`⏸️ ${senderName || partnerName} paused the cinema`);
        setTimeout(() => { isRemoteActionRef.current = false; }, 2000);
      } else if (action === 'PLAY') {
        isRemoteActionRef.current = true;
        ignoreStateChangesUntilRef.current = Date.now() + 2500;
        setIsPlaying(true);
        isPlayingRef.current = true;
        if (typeof time === 'number') {
          postPlayerCommand('seekTo', [time, true]);
          setCurrentTime(time);
          currentTimeRef.current = time;
        }
        postPlayerCommand('playVideo');
        showSyncNotice(`▶️ ${senderName || partnerName} resumed playback`);
        setTimeout(() => { isRemoteActionRef.current = false; }, 2000);
      } else if (action === 'SEEK') {
        isRemoteActionRef.current = true;
        ignoreStateChangesUntilRef.current = Date.now() + 2500;
        if (typeof time === 'number') {
          postPlayerCommand('seekTo', [time, true]);
          setCurrentTime(time);
          currentTimeRef.current = time;
        }
        showSyncNotice(`⏩ ${senderName || partnerName} jumped to ${formatVideoTime(time)}`);
        setTimeout(() => { isRemoteActionRef.current = false; }, 2000);
      } else if (action === 'CHANGE_VIDEO') {
        if (eventVersion >= videoVersionRef.current) {
          videoVersionRef.current = eventVersion;
          if (videoId && videoId !== currentVideoIdRef.current) {
            ignoreStateChangesUntilRef.current = Date.now() + 3500;
            setCurrentVideoId(videoId);
            currentVideoIdRef.current = videoId;
            setCurrentVideoTitle(title || 'Shared YouTube Video');
            currentVideoTitleRef.current = title || 'Shared YouTube Video';
            setCurrentTime(0);
            currentTimeRef.current = 0;
            setIsPlaying(true);
            isPlayingRef.current = true;
            saveYouTubeState({ videoId, title, updatedBy: senderName });
            showSyncNotice(`🎬 ${senderName || partnerName} chose a new video`);
          }
        }
      } else if (action === 'REQUEST_STATE') {
        // Partner joined the cinema -> reply with current playback status
        broadcastCinemaEvent('STATE_RESPONSE', {
          videoId: currentVideoIdRef.current,
          title: currentVideoTitleRef.current,
          time: currentTimeRef.current,
          isPlaying: isPlayingRef.current,
          version: videoVersionRef.current
        });
      } else if (action === 'STATE_RESPONSE') {
        // Only accept if newer than our local version
        if (eventVersion >= videoVersionRef.current) {
          videoVersionRef.current = eventVersion;
          if (videoId && videoId !== currentVideoIdRef.current) {
            ignoreStateChangesUntilRef.current = Date.now() + 3500;
            setCurrentVideoId(videoId);
            currentVideoIdRef.current = videoId;
            setCurrentVideoTitle(title || 'Shared YouTube Video');
            currentVideoTitleRef.current = title || 'Shared YouTube Video';
          }
          const elapsed = Math.max(0, (Date.now() - (timestamp || Date.now())) / 1000);
          const targetTime = Math.max(0, (time || 0) + (partnerPlaying ? elapsed : 0));
          isRemoteActionRef.current = true;
          postPlayerCommand('seekTo', [targetTime, true]);
          setCurrentTime(Math.floor(targetTime));
          currentTimeRef.current = Math.floor(targetTime);
          if (partnerPlaying) {
            postPlayerCommand('playVideo');
            setIsPlaying(true);
            isPlayingRef.current = true;
          } else {
            postPlayerCommand('pauseVideo');
            setIsPlaying(false);
            isPlayingRef.current = false;
          }
          showSyncNotice(`⚡ Synchronized with ${senderName || partnerName}`);
          setTimeout(() => { isRemoteActionRef.current = false; }, 2000);
        }
      } else if (action === 'HEARTBEAT') {
        // Exclusively correct playback time-drift on the active video — NEVER switch videos inside heartbeat!
        if (isPlayingRef.current && typeof time === 'number' && videoId === currentVideoIdRef.current) {
          const diff = Math.abs(currentTimeRef.current - time);
          if (diff > 3.5) {
            ignoreStateChangesUntilRef.current = Date.now() + 2500;
            isRemoteActionRef.current = true;
            postPlayerCommand('seekTo', [time, true]);
            setCurrentTime(time);
            currentTimeRef.current = time;
            setTimeout(() => { isRemoteActionRef.current = false; }, 1500);
          }
        }
      } else if (action === 'YOUTUBE_REACTION') {
        const emoji = event.emoji || event.payload?.emoji;
        const from = event.from || event.payload?.from;
        if (emoji) triggerReactionParticle(emoji, from);
      } else if (action === 'YOUTUBE_CINEMA_CHAT') {
        const chatItem = event.entry || event.payload || {
          id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          sender: event.sender || senderName,
          text: event.text,
          time: event.time
        };
        setCinemaChat(prev => [...prev.slice(-12), chatItem]);
      }
    });

    return () => {
      if (typeof unsub === 'function') unsub();
    };
  }, [isOpen, coupleId, myUserId, partnerName]);

  // Periodic heartbeat while playing to prevent time desynchronization (leader only, 6s throttle)
  useEffect(() => {
    if (!isPlaying || !isOpen) return;
    const isLeader = (currentUser?.id || 'a') <= (partner?.id || 'z');
    if (!isLeader) return;

    const interval = setInterval(() => {
      broadcastCinemaEvent('HEARTBEAT', {
        time: currentTimeRef.current,
        videoId: currentVideoIdRef.current,
        title: currentVideoTitleRef.current,
        isPlaying: true
      });
    }, 6000);
    return () => clearInterval(interval);
  }, [isPlaying, isOpen, coupleId, myUserId, currentUser?.id, partner?.id]);

  // Clean reaction particles after animation
  useEffect(() => {
    if (reactions.length > 0) {
      const timer = setTimeout(() => {
        setReactions(prev => prev.slice(1));
      }, 2200);
      return () => clearTimeout(timer);
    }
  }, [reactions]);

  const triggerReactionParticle = (emoji, fromName) => {
    const newReaction = {
      id: Math.random().toString(36).substring(7),
      emoji,
      fromName: fromName || 'Partner',
      x: 20 + Math.random() * 60,
      y: 70 + Math.random() * 15
    };
    setReactions(prev => [...prev.slice(-8), newReaction]);
  };

  const handleSendReaction = (item) => {
    playPopSound();
    triggerReactionParticle(item.emoji, currentUser?.name || 'You');
    broadcastCinemaEvent('YOUTUBE_REACTION', {
      emoji: item.emoji,
      from: currentUser?.name || 'Alex'
    });
  };

  const handleTogglePlayPause = () => {
    playPopSound();
    ignoreStateChangesUntilRef.current = Date.now() + 2500;
    if (isPlaying) {
      setIsPlaying(false);
      isPlayingRef.current = false;
      postPlayerCommand('pauseVideo');
      broadcastCinemaEvent('PAUSE', {
        time: currentTimeRef.current,
        videoId: currentVideoId
      });
      showSyncNotice(`⏸️ You paused the cinema`);
    } else {
      setIsPlaying(true);
      isPlayingRef.current = true;
      postPlayerCommand('seekTo', [currentTimeRef.current, true]);
      postPlayerCommand('playVideo');
      broadcastCinemaEvent('PLAY', {
        time: currentTimeRef.current,
        videoId: currentVideoId
      });
      showSyncNotice(`▶️ You resumed playback`);
    }
  };

  const handleSeek = (newTime) => {
    const target = Math.max(0, Math.min(newTime, duration || 9999));
    ignoreStateChangesUntilRef.current = Date.now() + 2500;
    setCurrentTime(target);
    currentTimeRef.current = target;
    postPlayerCommand('seekTo', [target, true]);
    broadcastCinemaEvent('SEEK', {
      time: target,
      videoId: currentVideoId
    });
  };

  const handleSkip = (secondsDelta) => {
    playPopSound();
    handleSeek(currentTimeRef.current + secondsDelta);
  };

  const loadVideoById = (videoId) => {
    if (!videoId) return;
    setUrlError(null);
    playCelebrateSound();
    const newVersion = Date.now();
    videoVersionRef.current = newVersion;
    ignoreStateChangesUntilRef.current = Date.now() + 3500;
    const newTitle = `Custom YouTube Video (${videoId})`;
    setCurrentVideoId(videoId);
    currentVideoIdRef.current = videoId;
    setCurrentVideoTitle(newTitle);
    currentVideoTitleRef.current = newTitle;
    setCurrentTime(0);
    currentTimeRef.current = 0;
    setIsPlaying(true);
    isPlayingRef.current = true;
    setUrlInput('');

    saveYouTubeState({
      videoId,
      title: newTitle,
      updatedBy: currentUser?.name || 'You'
    });

    backendSaveCinemaState(coupleId, {
      videoId,
      title: newTitle,
      currentTime: 0,
      isPlaying: true,
      version: newVersion,
      updatedBy: currentUser?.name || 'You'
    });

    broadcastCinemaEvent('CHANGE_VIDEO', {
      videoId,
      title: newTitle,
      time: 0,
      version: newVersion
    });

    showSyncNotice(`🎬 Playing: ${newTitle}`);
  };

  const handleLoadUrl = (e) => {
    if (e) e.preventDefault();
    if (!urlInput.trim()) return;

    const extractedId = extractYouTubeId(urlInput);
    if (!extractedId) {
      setUrlError('Could not recognize YouTube URL. Please check the link or paste a standard YouTube video link.');
      showSyncNotice('⚠️ Unrecognized YouTube link format');
      return;
    }

    loadVideoById(extractedId);
  };

  const handlePasteClipboard = async () => {
    try {
      if (!navigator?.clipboard?.readText) {
        showSyncNotice('Clipboard access unavailable — paste directly into the box');
        return;
      }
      const text = await navigator.clipboard.readText();
      if (!text || !text.trim()) {
        showSyncNotice('Clipboard is empty. Copy a YouTube link first!');
        return;
      }
      setUrlInput(text.trim());
      const extractedId = extractYouTubeId(text);
      if (extractedId) {
        loadVideoById(extractedId);
      } else {
        setUrlError('Could not recognize YouTube URL from clipboard. Please verify the copied link.');
      }
    } catch (err) {
      showSyncNotice('Tip: Paste with Ctrl+V / Cmd+V into the input');
    }
  };

  const handleSelectPreset = (preset) => {
    playPopSound();
    const newVersion = Date.now();
    videoVersionRef.current = newVersion;
    ignoreStateChangesUntilRef.current = Date.now() + 3500;
    setCurrentVideoId(preset.id);
    currentVideoIdRef.current = preset.id;
    setCurrentVideoTitle(preset.title);
    currentVideoTitleRef.current = preset.title;
    setCurrentTime(0);
    currentTimeRef.current = 0;
    setIsPlaying(true);
    isPlayingRef.current = true;

    saveYouTubeState({
      videoId: preset.id,
      title: preset.title,
      channel: preset.channel,
      updatedBy: currentUser?.name || 'You'
    });

    backendSaveCinemaState(coupleId, {
      videoId: preset.id,
      title: preset.title,
      channel: preset.channel,
      currentTime: 0,
      isPlaying: true,
      version: newVersion,
      updatedBy: currentUser?.name || 'You'
    });

    broadcastCinemaEvent('CHANGE_VIDEO', {
      videoId: preset.id,
      title: preset.title,
      channel: preset.channel,
      time: 0,
      version: newVersion
    });
  };

  const handleSendChat = (e) => {
    e.preventDefault();
    if (!chatMessage.trim()) return;
    
    const entry = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      sender: currentUser?.name || 'Alex',
      text: chatMessage.trim(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setCinemaChat(prev => [...prev.slice(-12), entry]);
    setChatMessage('');

    broadcastCinemaEvent('YOUTUBE_CINEMA_CHAT', {
      entry,
      text: entry.text,
      sender: entry.sender,
      time: entry.time
    });
  };

  const handleCopyLink = () => {
    const link = `https://www.youtube.com/watch?v=${currentVideoId}`;
    navigator.clipboard.writeText(link);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  if (!isOpen) return null;

  // PICTURE-IN-PICTURE (MINIMIZED FLOATING DOCK)
  if (isMinimized) {
    return (
      <div
        id="youtube-pip-floating-dock"
        style={{
          position: 'fixed',
          bottom: '24px',
          right: '24px',
          width: '360px',
          backgroundColor: '#1E293B',
          borderRadius: '16px',
          border: '2px solid #334155',
          boxShadow: '0 16px 36px rgba(0, 0, 0, 0.4), 0 0 0 1px rgba(255, 255, 255, 0.1)',
          zIndex: 9999,
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          animation: 'popIn 0.25s ease-out'
        }}
      >
        {/* Floating Header */}
        <div 
          style={{
            padding: '0.5rem 0.75rem',
            background: 'linear-gradient(to right, #0F172A, #1E293B)',
            color: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid #334155'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', overflow: 'hidden' }}>
            <span style={{ fontSize: '0.85rem' }}>🍿</span>
            <span 
              style={{ 
                fontSize: '0.78rem', 
                fontWeight: 600, 
                whiteSpace: 'nowrap', 
                overflow: 'hidden', 
                textOverflow: 'ellipsis',
                maxWidth: '190px'
              }}
            >
              {currentVideoTitle}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <button
              onClick={handleTogglePlayPause}
              style={{
                background: isPlaying ? 'rgba(239, 68, 68, 0.2)' : 'rgba(34, 197, 94, 0.2)',
                border: '1px solid rgba(255, 255, 255, 0.15)',
                color: '#FFFFFF',
                borderRadius: '6px',
                padding: '0.25rem 0.4rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.2rem',
                fontSize: '0.75rem',
                fontWeight: 700
              }}
              title={isPlaying ? 'Pause Together' : 'Play Together'}
            >
              {isPlaying ? <Pause size={11} fill="#FFFFFF" /> : <Play size={11} fill="#FFFFFF" />}
            </button>
            <button
              onClick={() => setIsMinimized(false)}
              style={{
                background: 'rgba(255, 255, 255, 0.1)',
                border: 'none',
                color: '#CBD5E1',
                borderRadius: '6px',
                padding: '0.25rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center'
              }}
              title="Expand to Full Cinema"
            >
              <Maximize2 size={13} />
            </button>
            <button
              onClick={onClose}
              style={{
                background: 'rgba(255, 255, 255, 0.1)',
                border: 'none',
                color: '#CBD5E1',
                borderRadius: '6px',
                padding: '0.25rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center'
              }}
              title="Close Player"
            >
              <X size={13} />
            </button>
          </div>
        </div>

        {/* 16:9 Embedded Mini Player */}
        <div style={{ position: 'relative', width: '100%', paddingBottom: '56.25%', backgroundColor: '#000000' }}>
          <iframe
            key={`pip-${currentVideoId}`}
            ref={pipIframeRef}
            src={getYouTubeEmbedUrl(currentVideoId, true)}
            onLoad={handleIframeLoad}
            title="Lovi Cozy Cinema"
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              height: '100%',
              border: 'none'
            }}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        </div>

        {/* Quick Mini Reactions Bar */}
        <div 
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-around',
            padding: '0.35rem 0.5rem',
            background: '#0F172A',
            borderTop: '1px solid #334155'
          }}
        >
          {YOUTUBE_REACTIONS.slice(0, 4).map(item => (
            <button
              key={item.emoji}
              onClick={() => handleSendReaction(item)}
              style={{
                background: 'transparent',
                border: 'none',
                fontSize: '1.1rem',
                cursor: 'pointer',
                padding: '0.1rem 0.4rem',
                borderRadius: '6px',
                transition: 'transform 0.1s ease'
              }}
              title={item.label}
            >
              {item.emoji}
            </button>
          ))}
          <button
            onClick={() => setIsMinimized(false)}
            style={{
              background: '#334155',
              border: 'none',
              color: '#F1F5F9',
              fontSize: '0.75rem',
              fontWeight: 600,
              padding: '0.2rem 0.5rem',
              borderRadius: '999px',
              cursor: 'pointer'
            }}
          >
            Full Cinema 🗖
          </button>
        </div>
      </div>
    );
  }

  // FULL THEATER CINEMA MODAL
  return (
    <div 
      className="modal-overlay" 
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.85)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 999,
        padding: '1.25rem'
      }}
    >
      <div 
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '960px',
          maxHeight: '92vh',
          backgroundColor: '#0F172A',
          color: '#F8FAFC',
          borderRadius: '24px',
          border: '2px solid #334155',
          boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.7), 0 0 40px rgba(225, 29, 72, 0.15)',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          position: 'relative'
        }}
      >
        {/* Floating Live Reactions Over Cinema */}
        <div 
          style={{ 
            position: 'absolute', 
            inset: 0, 
            pointerEvents: 'none', 
            overflow: 'hidden', 
            zIndex: 40 
          }}
        >
          {reactions.map(r => (
            <div
              key={r.id}
              style={{
                position: 'absolute',
                left: `${r.x}%`,
                top: `${r.y}%`,
                transform: 'translate(-50%, -50%)',
                animation: 'floatUpEmoji 2.2s ease-out forwards',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '0.15rem'
              }}
            >
              <span style={{ fontSize: '2.5rem', filter: 'drop-shadow(0 4px 10px rgba(0,0,0,0.5))' }}>
                {r.emoji}
              </span>
              <span 
                style={{
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  color: '#FFFFFF',
                  background: 'rgba(0, 0, 0, 0.65)',
                  padding: '0.1rem 0.35rem',
                  borderRadius: '999px',
                  border: '1px solid rgba(255, 255, 255, 0.2)'
                }}
              >
                {r.fromName}
              </span>
            </div>
          ))}
        </div>

        {/* Modal Top Header */}
        <div 
          style={{
            padding: '1.15rem 1.5rem',
            borderBottom: '1px solid #1E293B',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'linear-gradient(to right, #0F172A, #1E293B)',
            flexWrap: 'wrap',
            gap: '0.75rem'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div 
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '12px',
                background: 'linear-gradient(135deg, #E11D48, #F43F5E)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 14px rgba(225, 29, 72, 0.4)'
              }}
            >
              <Film size={20} color="#FFFFFF" />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <h2 style={{ fontSize: '1.2rem', fontWeight: 700, color: '#FFFFFF', margin: 0 }}>
                  Cozy Cinema
                </h2>
                <span 
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.25rem',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    color: '#10B981',
                    background: 'rgba(16, 185, 129, 0.15)',
                    padding: '0.15rem 0.5rem',
                    borderRadius: '999px',
                    border: '1px solid rgba(16, 185, 129, 0.3)'
                  }}
                >
                  <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#10B981', display: 'inline-block' }} />
                  Synced Live
                </span>
              </div>
              <p style={{ fontSize: '0.78rem', color: '#94A3B8', margin: 0, marginTop: '0.1rem' }}>
                Watch YouTube together in sync with {partner?.name || 'Partner'} across the miles 🍿
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {/* Copy Video Link Button */}
            <button
              onClick={handleCopyLink}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.35rem',
                background: 'rgba(255, 255, 255, 0.08)',
                border: '1px solid rgba(255, 255, 255, 0.15)',
                color: '#E2E8F0',
                padding: '0.4rem 0.75rem',
                borderRadius: '10px',
                fontSize: '0.75rem',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}
              title="Copy current YouTube URL"
            >
              {copiedLink ? <Check size={14} color="#10B981" /> : <Share2 size={14} />}
              {copiedLink ? 'Copied!' : 'Share Link'}
            </button>

            {/* Minimize to PiP Button */}
            <button
              onClick={() => setIsMinimized(true)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.35rem',
                background: 'rgba(255, 255, 255, 0.08)',
                border: '1px solid rgba(255, 255, 255, 0.15)',
                color: '#E2E8F0',
                padding: '0.4rem 0.75rem',
                borderRadius: '10px',
                fontSize: '0.75rem',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}
              title="Minimize to floating window while roaming the room"
            >
              <Minimize2 size={14} /> Mini PiP
            </button>

            {/* Close Button */}
            <button
              onClick={onClose}
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                background: 'rgba(255, 255, 255, 0.08)',
                border: '1px solid rgba(255, 255, 255, 0.15)',
                color: '#CBD5E1',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}
              title="Close Cinema"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Cinema Body Content */}
        <div style={{ padding: '1.25rem 1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          
          {/* Main 16:9 Screen Theater */}
          <div 
            style={{
              position: 'relative',
              width: '100%',
              paddingBottom: '56.25%',
              borderRadius: '16px',
              overflow: 'hidden',
              backgroundColor: '#000000',
              border: '2px solid #334155',
              boxShadow: '0 12px 30px rgba(0, 0, 0, 0.6)'
            }}
          >
            {/* Live Synchronized Partner Action Toast Overlay */}
            {syncNotice && (
              <div
                style={{
                  position: 'absolute',
                  top: '16px',
                  left: '50%',
                  transform: 'translateX(-50%)',
                  background: 'rgba(15, 23, 42, 0.94)',
                  backdropFilter: 'blur(12px)',
                  color: '#FFFFFF',
                  border: '1.5px solid #38BDF8',
                  padding: '0.45rem 1.15rem',
                  borderRadius: '999px',
                  fontSize: '0.825rem',
                  fontWeight: 700,
                  zIndex: 25,
                  boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  animation: 'fadeIn 0.2s ease',
                  pointerEvents: 'none'
                }}
              >
                <Sparkles size={14} color="#38BDF8" />
                <span>{syncNotice}</span>
              </div>
            )}

            <iframe
              key={`theater-${currentVideoId}`}
              ref={iframeRef}
              src={getYouTubeEmbedUrl(currentVideoId, true)}
              onLoad={handleIframeLoad}
              title="Lovi Cozy Cinema Main Screen"
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                border: 'none'
              }}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          </div>

          {/* ======================================================== */}
          {/* SYNCHRONIZED COZY CINEMA CONTROL BAR                     */}
          {/* ======================================================== */}
          <div
            style={{
              background: 'linear-gradient(135deg, #0F172A 0%, #1E293B 100%)',
              border: '1.5px solid #334155',
              borderRadius: '16px',
              padding: '0.85rem 1.25rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.65rem',
              boxShadow: '0 8px 24px rgba(0, 0, 0, 0.35)'
            }}
          >
            {/* Scrubber & Timestamp Header */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <span style={{ fontSize: '0.8rem', color: '#CBD5E1', fontFamily: 'monospace', fontWeight: 700, minWidth: '45px' }}>
                {formatVideoTime(currentTime)}
              </span>

              {/* Custom Progress Scrubber */}
              <div style={{ position: 'relative', flex: 1, display: 'flex', alignItems: 'center' }}>
                <input
                  type="range"
                  min="0"
                  max={duration || 100}
                  step="1"
                  value={currentTime}
                  onChange={(e) => handleSeek(Number(e.target.value))}
                  style={{
                    width: '100%',
                    height: '6px',
                    borderRadius: '999px',
                    background: `linear-gradient(to right, #E07A5F 0%, #E07A5F ${(duration > 0 ? (currentTime / duration) * 100 : 0)}%, #334155 ${(duration > 0 ? (currentTime / duration) * 100 : 0)}%, #334155 100%)`,
                    outline: 'none',
                    cursor: 'pointer',
                    appearance: 'none',
                    WebkitAppearance: 'none'
                  }}
                />
              </div>

              <span style={{ fontSize: '0.8rem', color: '#94A3B8', fontFamily: 'monospace', fontWeight: 600, minWidth: '45px', textAlign: 'right' }}>
                {formatVideoTime(duration)}
              </span>
            </div>

            {/* Controls Row: Play/Pause, Skips, Sync status */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                {/* Rewind 10s */}
                <button
                  onClick={() => handleSkip(-10)}
                  style={{
                    background: 'rgba(255, 255, 255, 0.08)',
                    border: '1px solid rgba(255, 255, 255, 0.15)',
                    color: '#E2E8F0',
                    borderRadius: '10px',
                    padding: '0.35rem 0.65rem',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.25rem'
                  }}
                  title="Jump back 10 seconds together"
                >
                  <RotateCcw size={13} /> -10s
                </button>

                {/* Main Play/Pause Button */}
                <button
                  onClick={handleTogglePlayPause}
                  style={{
                    background: isPlaying 
                      ? 'linear-gradient(135deg, #E07A5F 0%, #C85A3D 100%)' 
                      : 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
                    border: 'none',
                    color: '#FFFFFF',
                    borderRadius: '12px',
                    padding: '0.45rem 1.15rem',
                    fontSize: '0.85rem',
                    fontWeight: 800,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    boxShadow: isPlaying ? '0 4px 14px rgba(224, 122, 95, 0.4)' : '0 4px 14px rgba(16, 185, 129, 0.4)',
                    letterSpacing: '0.03em',
                    transition: 'transform 0.15s ease'
                  }}
                >
                  {isPlaying ? (
                    <><Pause size={15} fill="#FFFFFF" /> <span>Pause Together</span></>
                  ) : (
                    <><Play size={15} fill="#FFFFFF" /> <span>Play Together</span></>
                  )}
                </button>

                {/* Forward 10s */}
                <button
                  onClick={() => handleSkip(10)}
                  style={{
                    background: 'rgba(255, 255, 255, 0.08)',
                    border: '1px solid rgba(255, 255, 255, 0.15)',
                    color: '#E2E8F0',
                    borderRadius: '10px',
                    padding: '0.35rem 0.65rem',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.25rem'
                  }}
                  title="Jump forward 10 seconds together"
                >
                  +10s <RotateCw size={13} />
                </button>
              </div>

              {/* Live Sync Status Pill */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  background: 'rgba(34, 197, 94, 0.12)',
                  border: '1px solid rgba(34, 197, 94, 0.3)',
                  borderRadius: '999px',
                  padding: '0.25rem 0.75rem',
                  fontSize: '0.75rem',
                  color: '#86EFAC',
                  fontWeight: 600
                }}
              >
                <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#22c55e', display: 'inline-block', boxShadow: '0 0 6px #22c55e' }} />
                <span>Synchronized with {partnerName}</span>
              </div>
            </div>
          </div>

          {/* Video Title & Interactive Reactions Bar */}
          <div 
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: '#1E293B',
              padding: '0.75rem 1.1rem',
              borderRadius: '16px',
              border: '1px solid #334155',
              flexWrap: 'wrap',
              gap: '0.75rem'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', minWidth: '220px', flex: 1 }}>
              <span style={{ fontSize: '1.2rem' }}>🎬</span>
              <div>
                <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#F8FAFC' }}>
                  {currentVideoTitle}
                </div>
                <div style={{ fontSize: '0.75rem', color: '#94A3B8' }}>
                  Streaming synchronously for Alex & Sam 💕
                </div>
              </div>
            </div>

            {/* Quick Live Emoji Reactions */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <span style={{ fontSize: '0.75rem', color: '#94A3B8', fontWeight: 600, marginRight: '0.2rem' }}>
                React:
              </span>
              {YOUTUBE_REACTIONS.map(item => (
                <button
                  key={item.emoji}
                  onClick={() => handleSendReaction(item)}
                  style={{
                    background: 'rgba(255, 255, 255, 0.08)',
                    border: '1px solid rgba(255, 255, 255, 0.12)',
                    borderRadius: '10px',
                    padding: '0.35rem 0.6rem',
                    fontSize: '1.15rem',
                    cursor: 'pointer',
                    transition: 'transform 0.15s ease, background 0.15s ease'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.18)'}
                  onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1.0)'}
                  title={`${item.label} (${item.desc})`}
                >
                  {item.emoji}
                </button>
              ))}
            </div>
          </div>

          {/* URL Input Form - Paste any YouTube link */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
            <form 
              onSubmit={handleLoadUrl}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.45rem',
                background: '#1E293B',
                padding: '0.45rem 0.75rem',
                borderRadius: '14px',
                border: urlError ? '1.5px solid #EF4444' : '1.5px solid #334155',
                transition: 'border-color 0.2s ease'
              }}
            >
              <LinkIcon size={16} color={urlError ? '#EF4444' : '#94A3B8'} />
              <input
                type="text"
                placeholder="Paste any YouTube link or ID (e.g. youtube.com/watch?v=..., youtu.be/..., shorts, live...)"
                value={urlInput}
                onChange={(e) => {
                  setUrlInput(e.target.value);
                  if (urlError) setUrlError(null);
                }}
                onPaste={(e) => {
                  if (urlError) setUrlError(null);
                }}
                style={{
                  flex: 1,
                  background: 'transparent',
                  border: 'none',
                  color: '#FFFFFF',
                  fontSize: '0.85rem',
                  outline: 'none',
                  padding: '0.35rem 0.2rem'
                }}
              />
              <button
                type="button"
                onClick={handlePasteClipboard}
                title="Paste link directly from your clipboard"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.3rem',
                  background: 'rgba(255, 255, 255, 0.08)',
                  border: '1px solid rgba(255, 255, 255, 0.15)',
                  color: '#E2E8F0',
                  padding: '0.45rem 0.75rem',
                  borderRadius: '10px',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  transition: 'background 0.15s ease'
                }}
              >
                <Clipboard size={13} /> Paste
              </button>
              <button
                type="submit"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  background: 'linear-gradient(135deg, #E11D48, #F43F5E)',
                  border: 'none',
                  color: '#FFFFFF',
                  padding: '0.45rem 1rem',
                  borderRadius: '10px',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 2px 8px rgba(225, 29, 72, 0.3)',
                  whiteSpace: 'nowrap'
                }}
              >
                <Play size={13} fill="#FFFFFF" /> Load Video
              </button>
            </form>
            {urlError && (
              <div style={{ color: '#F87171', fontSize: '0.75rem', paddingLeft: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                <span>⚠️</span>
                <span>{urlError}</span>
              </div>
            )}
          </div>

          {/* Curated Cozy Couple Video Presets */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <span style={{ fontSize: '1rem' }}>✨</span>
                <span style={{ fontSize: '0.88rem', fontWeight: 700, color: '#F1F5F9' }}>
                  Curated Couple Watchlist
                </span>
                <span style={{ fontSize: '0.75rem', color: '#94A3B8' }}>
                  (Click any video to start watching together)
                </span>
              </div>
            </div>

            <div 
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
                gap: '0.75rem'
              }}
            >
              {CURATED_YOUTUBE_PRESETS.map((preset) => {
                const isSelected = currentVideoId === preset.id;
                return (
                  <div
                    key={preset.id}
                    onClick={() => handleSelectPreset(preset)}
                    style={{
                      background: isSelected ? 'linear-gradient(135deg, rgba(225, 29, 72, 0.18), rgba(30, 41, 59, 0.95))' : '#1E293B',
                      border: isSelected ? '2px solid #E11D48' : '1px solid #334155',
                      borderRadius: '14px',
                      padding: '0.65rem',
                      display: 'flex',
                      gap: '0.65rem',
                      alignItems: 'center',
                      cursor: 'pointer',
                      transition: 'all 0.18s ease',
                      position: 'relative',
                      boxShadow: isSelected ? '0 4px 14px rgba(225, 29, 72, 0.25)' : 'none'
                    }}
                    onMouseEnter={(e) => {
                      if (!isSelected) e.currentTarget.style.borderColor = '#64748B';
                    }}
                    onMouseLeave={(e) => {
                      if (!isSelected) e.currentTarget.style.borderColor = '#334155';
                    }}
                  >
                    <div 
                      style={{
                        width: '84px',
                        height: '56px',
                        borderRadius: '8px',
                        overflow: 'hidden',
                        position: 'relative',
                        flexShrink: 0,
                        backgroundColor: '#0F172A'
                      }}
                    >
                      <img 
                        src={preset.thumbnail} 
                        alt={preset.title}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                      <div 
                        style={{
                          position: 'absolute',
                          bottom: '3px',
                          right: '4px',
                          background: 'rgba(0, 0, 0, 0.8)',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          color: '#FFFFFF',
                          padding: '0.05rem 0.25rem',
                          borderRadius: '4px'
                        }}
                      >
                        {preset.duration}
                      </div>
                    </div>

                    <div style={{ flex: 1, overflow: 'hidden' }}>
                      <div 
                        style={{
                          fontSize: '0.78rem',
                          fontWeight: isSelected ? 700 : 600,
                          color: isSelected ? '#FDA4AF' : '#F1F5F9',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          marginBottom: '0.2rem'
                        }}
                      >
                        {preset.title}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: '#94A3B8' }}>
                        {preset.channel}
                      </div>
                      <span 
                        style={{
                          display: 'inline-block',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          color: isSelected ? '#FFE4E6' : '#E2E8F0',
                          background: isSelected ? '#BE123C' : 'rgba(255, 255, 255, 0.08)',
                          padding: '0.1rem 0.4rem',
                          borderRadius: '999px',
                          marginTop: '0.25rem'
                        }}
                      >
                        {preset.badge}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Cinema Chat & Popcorn Whispers */}
          <div 
            style={{
              background: '#1E293B',
              borderRadius: '16px',
              border: '1px solid #334155',
              padding: '0.85rem 1.1rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.65rem'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem', fontWeight: 700, color: '#E2E8F0' }}>
                <MessageSquare size={14} color="#E11D48" /> Popcorn Whispers (Chat while watching)
              </div>
              <span style={{ fontSize: '0.75rem', color: '#94A3B8' }}>
                {partner?.name || 'Partner'} is tuned in 💕
              </span>
            </div>

            {/* Chat Messages */}
            <div 
              style={{
                maxHeight: '80px',
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.35rem',
                fontSize: '0.78rem'
              }}
            >
              {cinemaChat.length === 0 ? (
                <span style={{ color: '#64748B', fontStyle: 'italic', fontSize: '0.75rem' }}>
                  No whispers yet. Leave a sweet comment or reaction while watching together!
                </span>
              ) : (
                cinemaChat.map(msg => (
                  <div key={msg.id} style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                    <span style={{ fontWeight: 700, color: msg.sender === currentUser?.name ? '#FDA4AF' : '#A7F3D0', fontSize: '0.75rem' }}>
                      {msg.sender}:
                    </span>
                    <span style={{ color: '#F1F5F9' }}>{msg.text}</span>
                    <span style={{ color: '#64748B', fontSize: '0.75rem', marginLeft: 'auto' }}>{msg.time}</span>
                  </div>
                ))
              )}
            </div>

            {/* Chat Input */}
            <form onSubmit={handleSendChat} style={{ display: 'flex', gap: '0.5rem', marginTop: '0.2rem' }}>
              <input
                type="text"
                placeholder={`Whisper something to ${partner?.name || 'partner'}...`}
                value={chatMessage}
                onChange={(e) => setChatMessage(e.target.value)}
                style={{
                  flex: 1,
                  background: 'rgba(15, 23, 42, 0.7)',
                  border: '1px solid #334155',
                  borderRadius: '10px',
                  color: '#FFFFFF',
                  padding: '0.45rem 0.75rem',
                  fontSize: '0.78rem',
                  outline: 'none'
                }}
              />
              <button
                type="submit"
                style={{
                  background: '#334155',
                  border: 'none',
                  color: '#FFFFFF',
                  fontWeight: 600,
                  fontSize: '0.75rem',
                  padding: '0.45rem 0.9rem',
                  borderRadius: '10px',
                  cursor: 'pointer'
                }}
              >
                Send
              </button>
            </form>
          </div>

        </div>
      </div>

      <style>{`
        @keyframes floatUpEmoji {
          0% {
            opacity: 1;
            transform: translate(-50%, 0) scale(0.6);
          }
          50% {
            opacity: 1;
            transform: translate(-50%, -60px) scale(1.2);
          }
          100% {
            opacity: 0;
            transform: translate(-50%, -140px) scale(1.4);
          }
        }
        @keyframes popIn {
          from {
            opacity: 0;
            transform: scale(0.9) translateY(12px);
          }
          to {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
        }
      `}</style>
    </div>
  );
}
