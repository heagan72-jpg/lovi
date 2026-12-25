import React, { useState, useRef, useEffect, useCallback } from 'react';
import '../styles/booth.css';
import { createPortal } from 'react-dom';
import { useApp } from '../context/AppContext';
import { Camera, Video, VideoOff, Upload, ArrowRight, ArrowLeft, Square, RotateCcw, Wifi, Check, AlertCircle, Copy, Plus } from 'lucide-react';
import { playShutterSound, playPopSound, playCelebrateSound, startPrinterSound, stopPrinterSound, playChimeNote } from '../utils/soundEffects';
import { processImageFile } from '../utils/photoUploadHelper';
import { PhotoboothPeerConnection } from '../utils/photoboothWebRTC';
import { FRAMES, drawStrip, loadStripImages, stripFontsReady } from '../utils/photoboothStrip';
import StripCanvas from '../components/StripCanvas';
import FramePicker from '../components/FramePicker';
import { 
  broadcastLiveEvent, 
  subscribeToLiveEvents, 
  isSupabaseConfigured, 
  supabase, 
  backendUpdateCouplePhotobooth, 
  subscribeToCoupleDoc, 
  backendSendPoke,
  sharedNow,
} from '../services/supabase';
import { notifyPartner } from '../utils/alerts';
import { PhotoboothMotionRecorder } from '../utils/photoboothMotionRecorder';
import { PhotoboothShotRecorder } from '../utils/photoboothShotRecorder';
import { saveMediaToGallery, createAnimatedGifFromFrames, detectBlobExtension } from '../utils/photoboothGalleryExport';
import PhotoboothMotionReplayModal from '../components/PhotoboothMotionReplayModal';
import PhotoboothMachinePrint, { FilterPicker } from '../components/PhotoboothMachinePrint';
import MotionPhotoStrip from '../components/MotionPhotoStrip';
import { PhotoboothStickerTray, drawStickersOnExportCanvas } from '../components/PhotoboothStickers';

// Master studio resolution presets (Authentic Korean & Retro Photobooth Strips - Ultra HD 4K Print Quality)
// Time between shutter targets in a series (pose change + countdown); both partners use it
const SHOT_GAP_MS = 5300;

const PHOTOBOOTH_LAYOUTS = [
  {
    id: 'single_portrait',
    title: 'One photo',
    cutsCount: 1,
    aspect: '1 / 1.25',
    canvasWidth: 2400,
    canvasHeight: 3040,
  },
  {
    id: 'dual_side',
    title: 'Side by side',
    cutsCount: 1, // 1 combined dual shot
    aspect: '1.35 / 1',
    canvasWidth: 3840,
    canvasHeight: 2840,
  },
  {
    id: 'korean_4cut',
    title: 'Strip of 4',
    cutsCount: 4,
    aspect: '1 / 2.7',
    canvasWidth: 2400,
    canvasHeight: 6700,
  },
  {
    id: 'classic_3cut',
    title: 'Strip of 3',
    cutsCount: 3,
    aspect: '1 / 2.05',
    canvasWidth: 2400,
    canvasHeight: 5080,
  },
  {
    id: 'stack_2cut',
    title: 'Strip of 2',
    cutsCount: 2,
    aspect: '1 / 1.66',
    canvasWidth: 2400,
    canvasHeight: 4000,
  },
  {
    id: 'quad_2x2',
    title: 'Square of 4',
    cutsCount: 4,
    aspect: '1 / 1.15',
    canvasWidth: 3200,
    canvasHeight: 3680,
  },
];

export default function Photobooth() {
  const { currentUser, partner, coupleId: contextCoupleId, addMemory, setActiveTab } = useApp();

  // Video references for BOTH users
  const myVideoRef = useRef(null);
  const partnerVideoRef = useRef(null);
  const myStreamRef = useRef(null);
  const partnerStreamRef = useRef(null);
  const peerConnRef = useRef(null);
  const renderCountRef = useRef(0);
  const galleryStripInputRef = useRef(null);

  // Duo Online Photobooth Room States
  const coupleId = contextCoupleId 
    || currentUser?.coupleId 
    || currentUser?.couple_id 
    || partner?.coupleId 
    || partner?.couple_id 
    || (currentUser?.id && partner?.id ? [currentUser.id, partner.id].sort().join('_') : null);

  const defaultBoothCode = coupleId 
    ? `BOOTH-${coupleId.replace(/[^A-Za-z0-9]/g, '').slice(-6).toUpperCase()}` 
    : 'LOVI-BOOTH';
  const [boothRoomCode, setBoothRoomCode] = useState(defaultBoothCode);
  const [partnerRoomCode, setPartnerRoomCode] = useState(null);
  const [partnerPhotoboothState, setPartnerPhotoboothState] = useState(null);
  const [partnerInBooth, setPartnerInBooth] = useState(false);
  const [partnerLiveFrame, setPartnerLiveFrame] = useState(null);
  const [copiedBoothLink, setCopiedBoothLink] = useState(false);
  const [copiedBoothCode, setCopiedBoothCode] = useState(false);
  const partnerFramesByShotRef = useRef({});
  const myFramesByShotRef = useRef({});
  const accumulatedShotsRef = useRef([]);
  const partnerLiveFrameRef = useRef(null);
  const liveStreamIntervalRef = useRef(null);
  const pendingSignalsRef = useRef([]);
  const boothRoomCodeRef = useRef(boothRoomCode);
  boothRoomCodeRef.current = boothRoomCode;

  // Workflow steps: 'choose_layout' -> 'take_photos'
  const [currentStep, setCurrentStep] = useState('choose_layout');
  const [selectedLayoutId, setSelectedLayoutId] = useState('korean_4cut');
  const [selectedFrameColor, setSelectedFrameColor] = useState('classic_white');
  const [slideDirection, setSlideDirection] = useState('next'); // 'next' | 'prev'
  const [isSliding, setIsSliding] = useState(false);
  const [caption, setCaption] = useState('Distance means so little when you mean so much.');

  // Camera & WebRTC State
  const [isMyCameraActive, setIsMyCameraActive] = useState(false);
  const [isPartnerCameraActive, setIsPartnerCameraActive] = useState(false);
  const [hasPartnerStream, setHasPartnerStream] = useState(false);
  const [webRtcStatus, setWebRtcStatus] = useState('idle'); // 'idle' | 'connecting' | 'connected' | 'simulated'
  const [cameraError, setCameraError] = useState(null);
  const [mirrorMyCamera, setMirrorMyCamera] = useState(true);
  const [partnerCustomPhoto, setPartnerCustomPhoto] = useState(null);
  const [simulationActive, setSimulationActive] = useState(false);

  const [partnerVideoPlaying, setPartnerVideoPlaying] = useState(false);

  // Keep partner and local video elements synchronized and continuously playing when streams arrive or when entering take_photos
  useEffect(() => {
    const syncVideos = () => {
      if (myStreamRef.current && myVideoRef.current) {
        if (myVideoRef.current.srcObject !== myStreamRef.current) {
          myVideoRef.current.srcObject = myStreamRef.current;
        }
        if (myVideoRef.current.paused) {
          myVideoRef.current.play().catch(() => {});
        }
      }

      if (partnerStreamRef.current && partnerVideoRef.current) {
        if (partnerVideoRef.current.srcObject !== partnerStreamRef.current) {
          partnerVideoRef.current.srcObject = partnerStreamRef.current;
        }
        if (partnerVideoRef.current.paused) {
          partnerVideoRef.current.play().then(() => {
            setPartnerVideoPlaying(true);
          }).catch(() => {});
        } else if (partnerVideoRef.current.readyState >= 2) {
          setPartnerVideoPlaying(true);
        }
      }
    };

    syncVideos();
    const interval = setInterval(syncVideos, 400);
    return () => clearInterval(interval);
  }, [currentStep, hasPartnerStream, isPartnerCameraActive, isMyCameraActive]);

  // Synchronized countdown & flash
  const [shots, setShots] = useState([]); // array of { userFrame, partnerFrame }
  const [currentShotIndex, setCurrentShotIndex] = useState(0);
  const [isCapturingSeries, setIsCapturingSeries] = useState(false);
  const [countdown, setCountdown] = useState(null);
  const [isFlashing, setIsFlashing] = useState(false);
  const [developedPhotoUrl, setDevelopedPhotoUrl] = useState(null);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [inviteSentFeedback, setInviteSentFeedback] = useState(false);

  // Placed Custom Stickers on Photobooth Strip (Emojis & Dynamic Avatar Poses)
  const [placedStickers, setPlacedStickers] = useState([]);

  // Photo Filter: 'bw' (B&W Noir - matching user's photo) | 'color' | 'vintage'
  const [photoFilter, setPhotoFilter] = useState('bw');

  // Photobooth Machine Printing Animation State
  const [isPrinting, setIsPrinting] = useState(false);
  const [printProgress, setPrintProgress] = useState(0);
  const printTimerRef = useRef(null);

  // Real-time Motion Replay state (Real photobooth video replay)
  const [replayData, setReplayData] = useState(null);
  const [isGeneratingReplay, setIsGeneratingReplay] = useState(false);
  const [showReplayModal, setShowReplayModal] = useState(false);
  const recorderRef = useRef(new PhotoboothMotionRecorder());
  const shotRecorderRef = useRef(new PhotoboothShotRecorder());

  // Concurrency & timer safety refs
  const isCapturingRef = useRef(false);
  const handledSyncEventsRef = useRef(new Set());
  const countdownIntervalRef = useRef(null);
  const breatherTimeoutRef = useRef(null);

  const selectedLayout = PHOTOBOOTH_LAYOUTS.find(l => l.id === selectedLayoutId) || PHOTOBOOTH_LAYOUTS[0];
  const frameColorConfig = FRAMES.find(f => f.id === selectedFrameColor) || FRAMES[0];

  // Stable refs for real-time live events to prevent unsubscription churn
  const selectedLayoutRef = useRef(selectedLayout);
  selectedLayoutRef.current = selectedLayout;
  const frameColorConfigRef = useRef(frameColorConfig);
  frameColorConfigRef.current = frameColorConfig;
  const isMyCameraActiveRef = useRef(isMyCameraActive);
  isMyCameraActiveRef.current = isMyCameraActive;
  const isPartnerCameraActiveRef = useRef(isPartnerCameraActive);
  isPartnerCameraActiveRef.current = isPartnerCameraActive;
  const mirrorMyCameraRef = useRef(mirrorMyCamera);
  mirrorMyCameraRef.current = mirrorMyCamera;
  const replayDataRef = useRef(replayData);
  replayDataRef.current = replayData;

  const handleSelectFrameColor = useCallback((frameId) => {
    playPopSound();
    setSelectedFrameColor(frameId);
    const myUid = currentUser?.id || currentUser?.uid;
    broadcastLiveEvent('PHOTOBOOTH_FRAME_SYNC', {
      roomCode: boothRoomCodeRef.current,
      frameId,
      fromUserId: myUid,
      coupleId: coupleId
    });
    if (coupleId) {
      backendUpdateCouplePhotobooth(coupleId, {
        frameId,
        roomCode: boothRoomCodeRef.current
      });
    }
    if (shots && shots.length > 0) {
      renderFinalLayout(shots, frameId, photoFilter, false);
    }
  }, [shots, photoFilter, currentUser?.id, currentUser?.uid, coupleId]);

  const handleSelectLayout = useCallback((layoutId) => {
    playPopSound();
    setSelectedLayoutId(layoutId);
    const myUid = currentUser?.id || currentUser?.uid;
    broadcastLiveEvent('PHOTOBOOTH_LAYOUT_SYNC', {
      roomCode: boothRoomCodeRef.current,
      layoutId,
      fromUserId: myUid,
      coupleId: coupleId
    });
    if (coupleId) {
      backendUpdateCouplePhotobooth(coupleId, {
        layoutId,
        roomCode: boothRoomCodeRef.current
      });
    }
  }, [currentUser?.id, currentUser?.uid, coupleId]);

  const handleCaptionChange = useCallback((newCaption) => {
    setCaption(newCaption);
    const myUid = currentUser?.id || currentUser?.uid;
    broadcastLiveEvent('PHOTOBOOTH_CAPTION_SYNC', {
      roomCode: boothRoomCodeRef.current,
      caption: newCaption,
      fromUserId: myUid,
      coupleId: coupleId
    });
    if (coupleId) {
      backendUpdateCouplePhotobooth(coupleId, {
        caption: newCaption,
        roomCode: boothRoomCodeRef.current
      });
    }
  }, [currentUser?.id, currentUser?.uid, coupleId]);

  const handleFilterChange = useCallback((newFilter) => {
    setPhotoFilter(newFilter);
    if (shots && shots.length > 0) {
      renderFinalLayout(shots, selectedFrameColor, newFilter, false);
    }
    const myUid = currentUser?.id || currentUser?.uid;
    broadcastLiveEvent('PHOTOBOOTH_FILTER_SYNC', {
      roomCode: boothRoomCodeRef.current,
      filter: newFilter,
      fromUserId: myUid,
      coupleId: coupleId
    });
  }, [shots, selectedFrameColor, currentUser?.id, currentUser?.uid, coupleId]);

  const handleAddSticker = useCallback((newSticker) => {
    if (!newSticker) return;
    playPopSound();
    setPlacedStickers((prev) => {
      const safePrev = Array.isArray(prev) ? prev.filter(Boolean) : [];
      const next = [...safePrev, newSticker];
      const myUid = currentUser?.id || currentUser?.uid;
      broadcastLiveEvent('PHOTOBOOTH_STICKERS_SYNC', {
        roomCode: boothRoomCodeRef.current,
        stickers: next,
        fromUserId: myUid,
        coupleId: coupleId
      });
      if (coupleId) {
        backendUpdateCouplePhotobooth(coupleId, {
          placedStickers: next,
          roomCode: boothRoomCodeRef.current
        });
      }
      if (shots && shots.length > 0) {
        renderFinalLayout(shots, selectedFrameColor, photoFilter, false, next);
      }
      return next;
    });
  }, [shots, selectedFrameColor, photoFilter, currentUser?.id, currentUser?.uid, coupleId]);

  const handleUpdateStickers = useCallback((updater) => {
    setPlacedStickers((prev) => {
      const safePrev = Array.isArray(prev) ? prev.filter(Boolean) : [];
      const next = typeof updater === 'function' ? updater(safePrev) : updater;
      const safeNext = Array.isArray(next) ? next.filter(Boolean) : [];
      const myUid = currentUser?.id || currentUser?.uid;
      broadcastLiveEvent('PHOTOBOOTH_STICKERS_SYNC', {
        roomCode: boothRoomCodeRef.current,
        stickers: safeNext,
        fromUserId: myUid,
        coupleId: coupleId
      });
      if (coupleId) {
        backendUpdateCouplePhotobooth(coupleId, {
          placedStickers: safeNext,
          roomCode: boothRoomCodeRef.current
        });
      }
      if (shots && shots.length > 0) {
        renderFinalLayout(shots, selectedFrameColor, photoFilter, false, safeNext);
      }
      return safeNext;
    });
  }, [shots, selectedFrameColor, photoFilter, currentUser?.id, currentUser?.uid, coupleId]);

  const handlePrevTheme = useCallback(() => {
    playPopSound();
    setSlideDirection('prev');
    setIsSliding(true);
    setTimeout(() => {
      setSelectedFrameColor((prevId) => {
        const idx = FRAMES.findIndex(f => f.id === prevId);
        const newIdx = idx <= 0 ? FRAMES.length - 1 : idx - 1;
        const newId = FRAMES[newIdx].id;
        const myUid = currentUser?.id || currentUser?.uid;
        broadcastLiveEvent('PHOTOBOOTH_FRAME_SYNC', {
          roomCode: boothRoomCodeRef.current,
          frameId: newId,
          fromUserId: myUid,
          coupleId: coupleId
        });
        if (coupleId) {
          backendUpdateCouplePhotobooth(coupleId, {
            frameId: newId,
            roomCode: boothRoomCodeRef.current
          });
        }
        return newId;
      });
      setIsSliding(false);
    }, 130);
  }, [currentUser?.id, currentUser?.uid, coupleId]);

  const handleNextTheme = useCallback(() => {
    playPopSound();
    setSlideDirection('next');
    setIsSliding(true);
    setTimeout(() => {
      setSelectedFrameColor((prevId) => {
        const idx = FRAMES.findIndex(f => f.id === prevId);
        const newIdx = (idx + 1) % FRAMES.length;
        const newId = FRAMES[newIdx].id;
        const myUid = currentUser?.id || currentUser?.uid;
        broadcastLiveEvent('PHOTOBOOTH_FRAME_SYNC', {
          roomCode: boothRoomCodeRef.current,
          frameId: newId,
          fromUserId: myUid,
          coupleId: coupleId
        });
        if (coupleId) {
          backendUpdateCouplePhotobooth(coupleId, {
            frameId: newId,
            roomCode: boothRoomCodeRef.current
          });
        }
        return newId;
      });
      setIsSliding(false);
    }, 130);
  }, [currentUser?.id, currentUser?.uid, coupleId]);

  // URL Room Parameter Auto-join on Mount & Couple Code Setting
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const bParam = params.get('booth') || params.get('room');
      if (bParam) {
        const clean = bParam.trim().toUpperCase();
        if (clean) {
          setBoothRoomCode(clean);
          return;
        }
      }
      if (defaultBoothCode) {
        setBoothRoomCode(defaultBoothCode);
      }
    }
  }, [defaultBoothCode]);

  // Real-time Couple Document Subscription for atomic Photobooth Status
  useEffect(() => {
    if (!coupleId) return;
    const unsub = subscribeToCoupleDoc(coupleId, (coupleData) => {
      if (!coupleData) return;
      if (coupleData.photobooth) {
        const pb = coupleData.photobooth;
        const myUid = String(currentUser?.id || currentUser?.uid || '').trim();
        const pbUid = String(pb.userId || '').trim();
        const isFromSelf = pbUid && pbUid === myUid;
        const isRecent = pb.timestamp && (Date.now() - pb.timestamp < 45000); // 45s fresh session window
        if (!isFromSelf && isRecent && pb.inBooth) {
          setPartnerInBooth(true);
          setPartnerPhotoboothState(pb);
          if (pb.roomCode) {
            setPartnerRoomCode(pb.roomCode);
            setBoothRoomCode(pb.roomCode);
          }
          if (pb.layoutId) setSelectedLayoutId(pb.layoutId);
          if (pb.frameId) setSelectedFrameColor(pb.frameId);
          if (pb.caption !== undefined) setCaption(pb.caption);
          if (pb.placedStickers && Array.isArray(pb.placedStickers)) {
            setPlacedStickers(pb.placedStickers);
          }
        } else if (!isFromSelf && pb.inBooth === false) {
          setPartnerInBooth(false);
          setPartnerPhotoboothState(null);
        }
      }
    });
    return () => unsub();
  }, [coupleId, currentUser?.id, currentUser?.uid]);

  // Request active partner state on mount so existing photobooth setup syncs immediately
  useEffect(() => {
    const myUid = currentUser?.id || currentUser?.uid;
    broadcastLiveEvent('PHOTOBOOTH_REQUEST_STATE', {
      fromUserId: myUid,
      userId: myUid,
      coupleId: coupleId,
      roomCode: boothRoomCodeRef.current
    });
  }, [coupleId, currentUser?.id, currentUser?.uid]);

  const handleSyncWithPartner = useCallback(() => {
    playPopSound();
    const targetCode = coupleId 
      ? `BOOTH-${coupleId.replace(/[^A-Za-z0-9]/g, '').slice(-6).toUpperCase()}` 
      : 'LOVI-BOOTH';
    setBoothRoomCode(targetCode);
    const myUid = currentUser?.id || currentUser?.uid;
    broadcastLiveEvent('PHOTOBOOTH_PEER_JOIN', {
      roomCode: targetCode,
      fromUserId: myUid,
      userId: myUid,
      fromName: currentUser?.name,
      userName: currentUser?.name,
      layoutId: selectedLayoutId,
      frameId: selectedFrameColor,
      caption: caption,
      coupleId: coupleId
    });
    if (coupleId) {
      backendUpdateCouplePhotobooth(coupleId, {
        inBooth: true,
        userId: myUid,
        userName: currentUser?.name,
        step: currentStep,
        roomCode: targetCode,
        layoutId: selectedLayoutId,
        frameId: selectedFrameColor,
        caption: caption
      });
    }
    setInviteSentFeedback(true);
    setTimeout(() => setInviteSentFeedback(false), 3000);
  }, [currentUser, coupleId, currentStep, selectedLayoutId, selectedFrameColor, caption]);

  const handleJoinPartnerRoom = useCallback((targetCode) => {
    const code = (targetCode || partnerRoomCode || boothRoomCode).trim().toUpperCase();
    if (!code) return;
    playPopSound();
    setBoothRoomCode(code);
    if (partnerPhotoboothState?.layoutId) {
      setSelectedLayoutId(partnerPhotoboothState.layoutId);
    }
    if (partnerPhotoboothState?.frameId) {
      setSelectedFrameColor(partnerPhotoboothState.frameId);
    }
    if (partnerPhotoboothState?.caption) {
      setCaption(partnerPhotoboothState.caption);
    }
    setCurrentStep('take_photos'); // Directly enter camera studio with partner!
    const myUid = currentUser?.id || currentUser?.uid;
    broadcastLiveEvent('PHOTOBOOTH_PEER_JOIN', {
      roomCode: code,
      fromUserId: myUid,
      userId: myUid,
      fromName: currentUser?.name,
      userName: currentUser?.name,
      layoutId: partnerPhotoboothState?.layoutId || selectedLayoutId,
      frameId: partnerPhotoboothState?.frameId || selectedFrameColor,
      caption: partnerPhotoboothState?.caption || caption,
      coupleId: coupleId
    });
    if (coupleId) {
      backendUpdateCouplePhotobooth(coupleId, {
        inBooth: true,
        userId: myUid,
        userName: currentUser?.name,
        step: 'take_photos',
        roomCode: code,
        layoutId: partnerPhotoboothState?.layoutId || selectedLayoutId,
        frameId: partnerPhotoboothState?.frameId || selectedFrameColor,
        caption: partnerPhotoboothState?.caption || caption
      });
    }
  }, [partnerRoomCode, boothRoomCode, partnerPhotoboothState, currentUser, coupleId, selectedLayoutId, selectedFrameColor, caption]);

  const handleCopyBoothCode = useCallback(() => {
    playPopSound();
    if (typeof window !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(boothRoomCode);
      setCopiedBoothCode(true);
      setTimeout(() => setCopiedBoothCode(false), 2500);
    }
  }, [boothRoomCode]);

  const handleCopyBoothLink = useCallback(() => {
    playPopSound();
    if (typeof window !== 'undefined') {
      const url = `${window.location.origin}/?booth=${boothRoomCode}#photobooth`;
      if (navigator.clipboard) {
        navigator.clipboard.writeText(url);
      }
      setCopiedBoothLink(true);
      setTimeout(() => setCopiedBoothLink(false), 3000);
    }
  }, [boothRoomCode]);



  const handleSetStep = useCallback((newStep) => {
    playPopSound();
    setCurrentStep(newStep);
    const myUid = currentUser?.id || currentUser?.uid;
    broadcastLiveEvent('PHOTOBOOTH_STEP_SYNC', {
      roomCode: boothRoomCodeRef.current,
      step: newStep,
      fromUserId: myUid,
      userId: myUid,
      fromName: currentUser?.name,
      coupleId: coupleId
    });
    if (coupleId) {
      backendUpdateCouplePhotobooth(coupleId, {
        inBooth: newStep === 'take_photos',
        userId: myUid,
        userName: currentUser?.name,
        step: newStep,
        roomCode: boothRoomCodeRef.current,
        layoutId: selectedLayoutId,
        frameId: selectedFrameColor,
        caption: caption
      });
    }
  }, [currentUser, coupleId, selectedLayoutId, selectedFrameColor, caption]);

  const handleEnterCameraStudio = useCallback(() => {
    handleSetStep('take_photos');
  }, [handleSetStep]);

  const handleBackToLayout = useCallback(() => {
    handleSetStep('choose_layout');
  }, [handleSetStep]);

  const handleGoToFrame = useCallback(() => {
    handleSetStep('choose_frame');
  }, [handleSetStep]);

  const handleGoToStudio = useCallback(() => {
    handleSetStep('take_photos');
  }, [handleSetStep]);

  const handleGoToDeco = useCallback(() => {
    handleSetStep('customize_strip');
  }, [handleSetStep]);

  const handleRetakePhotos = useCallback(() => {
    playPopSound();
    setShots([]);
    setDevelopedPhotoUrl(null);
    handleSetStep('take_photos');
  }, [handleSetStep]);

  const handleStartOver = useCallback(() => {
    playPopSound();
    setShots([]);
    setDevelopedPhotoUrl(null);
    setPlacedStickers([]);
    handleSetStep('choose_layout');
  }, [handleSetStep]);

  // Keyboard left/right arrow navigation for theme frames
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (e.key === 'ArrowLeft') {
        handlePrevTheme();
      } else if (e.key === 'ArrowRight') {
        handleNextTheme();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handlePrevTheme, handleNextTheme]);

  // If photos are already taken / developed, automatically re-render layout when theme, filter, or layout changes
  useEffect(() => {
    if (shots && shots.length > 0) {
      renderFinalLayout(shots, selectedFrameColor, photoFilter, false);
    }
  }, [selectedFrameColor, photoFilter, selectedLayoutId, caption]);

  const triggerPrintAnimation = useCallback(() => {
    if (printTimerRef.current) clearInterval(printTimerRef.current);
    setIsPrinting(true);
    setPrintProgress(0);
    startPrinterSound();

    const startTime = Date.now();
    const duration = 3200; // 3.2 seconds smooth mechanical extrusion

    printTimerRef.current = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(100, (elapsed / duration) * 100);
      setPrintProgress(progress);

      if (progress >= 100) {
        clearInterval(printTimerRef.current);
        printTimerRef.current = null;
        setIsPrinting(false);
        stopPrinterSound();
        playCelebrateSound();
      }
    }, 35);
  }, []);

  const handleSkipPrint = useCallback(() => {
    if (printTimerRef.current) {
      clearInterval(printTimerRef.current);
      printTimerRef.current = null;
    }
    setPrintProgress(100);
    setIsPrinting(false);
    stopPrinterSound();
  }, []);

  const handleReprint = useCallback(() => {
    playPopSound();
    triggerPrintAnimation();
  }, [triggerPrintAnimation]);

  const handleGoToPrint = useCallback(() => {
    handleSetStep('print_result');
    setTimeout(() => {
      triggerPrintAnimation();
    }, 250);
  }, [handleSetStep, triggerPrintAnimation]);

  // Clean up printing timer and audio synthesizer on unmount
  useEffect(() => {
    return () => {
      if (printTimerRef.current) clearInterval(printTimerRef.current);
      stopPrinterSound();
    };
  }, []);

  // =========================================================================
  // 1. HIGH-DEFINITION CAMERA INITIALIZATION (Preserving Native Resolution)
  // =========================================================================
  const startCamera = async () => {
    setCameraError(null);
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        let stream = null;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: {
              width: { ideal: 1920, min: 1280 },
              height: { ideal: 1080, min: 720 },
              facingMode: 'user',
            },
            audio: false,
          });
        } catch (constraintErr) {
          console.warn('[Photobooth] High-res camera constraint rejected, falling back to standard video:', constraintErr);
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        }
        myStreamRef.current = stream;

        if (myVideoRef.current) {
          myVideoRef.current.srcObject = stream;
          try { await myVideoRef.current.play(); } catch (e) {}
        }

        setIsMyCameraActive(true);

        // Notify WebRTC peer connection of local stream
        initOrUpdatePeerConnection(stream);

        // Broadcast to partner that I'm inside the Photobooth Studio
        const myUid = currentUser?.id || currentUser?.uid;
        broadcastLiveEvent('PHOTOBOOTH_PEER_JOIN', {
          userId: myUid,
          fromUserId: myUid,
          userName: currentUser?.name,
          fromName: currentUser?.name,
          layoutId: selectedLayoutId,
          coupleId: coupleId,
          roomCode: boothRoomCodeRef.current
        });

        if (coupleId) {
          backendUpdateCouplePhotobooth(coupleId, {
            inBooth: true,
            userId: myUid,
            userName: currentUser?.name,
            step: 'take_photos',
            roomCode: boothRoomCodeRef.current,
            layoutId: selectedLayoutId,
            frameId: selectedFrameColor,
            caption: caption
          });
        }

      } else {
        setCameraError('Camera access not supported by browser.');
      }
    } catch (err) {
      console.warn('Camera access error:', err);
      setCameraError('Please allow camera permission in your browser/phone settings.');
    }
  };

  const stopCamera = () => {
    if (liveStreamIntervalRef.current) {
      clearInterval(liveStreamIntervalRef.current);
      liveStreamIntervalRef.current = null;
    }
    if (myStreamRef.current) {
      myStreamRef.current.getTracks().forEach(track => track.stop());
      myStreamRef.current = null;
    }
    if (myVideoRef.current) {
      myVideoRef.current.srcObject = null;
    }
    setIsMyCameraActive(false);

    if (peerConnRef.current) {
      peerConnRef.current.cleanup();
      peerConnRef.current = null;
    }
    setWebRtcStatus('idle');
    setHasPartnerStream(false);

    if (coupleId) {
      const myUid = currentUser?.id || currentUser?.uid;
      backendUpdateCouplePhotobooth(coupleId, {
        inBooth: false,
        userId: myUid,
        roomCode: boothRoomCodeRef.current
      });
      broadcastLiveEvent('PHOTOBOOTH_PEER_LEAVE', {
        userId: myUid,
        fromUserId: myUid,
        coupleId: coupleId,
        roomCode: boothRoomCodeRef.current
      });
    }
  };

  // =========================================================================
  // 2. WEBRTC PEER-TO-PEER VIDEO ENGINE (Encrypted Dual Stream)
  // =========================================================================
  const initOrUpdatePeerConnection = (localStream) => {
    if (peerConnRef.current) {
      peerConnRef.current.cleanup();
    }

    const myUid = currentUser?.id || currentUser?.uid;
    const partnerUid = partner?.id || partner?.uid;

    const peer = new PhotoboothPeerConnection({
      localUserId: myUid,
      partnerUserId: partnerUid,
      onRemoteStream: (remoteStream) => {
        console.log('[Photobooth] Remote partner camera connected via WebRTC!');
        partnerStreamRef.current = remoteStream;
        setHasPartnerStream(true);
        if (partnerVideoRef.current) {
          partnerVideoRef.current.srcObject = remoteStream;
          partnerVideoRef.current.play().catch(() => {});
        }
        setIsPartnerCameraActive(true);
        setPartnerInBooth(true);
        setWebRtcStatus('connected');
      },
      onConnectionStateChange: (state) => {
        if (state === 'connected') {
          setWebRtcStatus('connected');
          setIsPartnerCameraActive(true);
          setHasPartnerStream(Boolean(partnerStreamRef.current));
          setPartnerInBooth(true);
        } else if (state === 'connecting') {
          setWebRtcStatus('connecting');
        } else if (state === 'disconnected' || state === 'failed') {
          setWebRtcStatus('idle');
          setHasPartnerStream(false);
          setPartnerVideoPlaying(false);
          if (!partnerLiveFrameRef.current) {
            setIsPartnerCameraActive(false);
          }
        }
      },
      sendSignal: (signal) => {
        const payload = {
          ...signal,
          fromUserId: myUid,
          userId: myUid,
          coupleId: coupleId,
          roomCode: boothRoomCodeRef.current
        };
        try {
          localStorage.setItem('lovi_webrtc_signal_bus', JSON.stringify({ payload, _ts: Date.now() + Math.random() }));
        } catch {}
        broadcastLiveEvent('PHOTOBOOTH_WEBRTC_SIGNAL', payload);
      },
    });

    peer.initialize(localStream);
    peerConnRef.current = peer;

    // Process any buffered WebRTC signals that arrived before camera was initialized
    if (pendingSignalsRef.current && pendingSignalsRef.current.length > 0) {
      const buffered = [...pendingSignalsRef.current];
      pendingSignalsRef.current = [];
      buffered.forEach(sig => peer.handleSignal(sig));
    }

    // If partner is already in booth, initiate WebRTC offer
    if (partnerInBooth || isPartnerCameraActiveRef.current) {
      setTimeout(() => {
        if (peerConnRef.current) {
          setWebRtcStatus('connecting');
          peerConnRef.current.createOffer();
        }
      }, 400);
    }
  };

  // Cross-tab direct WebRTC signal bus for instant dual-window pairing on the same device
  useEffect(() => {
    const handleStorageSignal = (e) => {
      if (e.key === 'lovi_webrtc_signal_bus' && e.newValue) {
        try {
          const { payload } = JSON.parse(e.newValue);
          if (!payload) return;
          const myUid = String(currentUser?.id || currentUser?.uid || '').trim();
          const senderId = payload.fromUserId || payload.userId;
          if (senderId && String(senderId).trim() === myUid) return;

          setPartnerInBooth(true);
          if (peerConnRef.current) {
            peerConnRef.current.handleSignal(payload);
          } else {
            pendingSignalsRef.current.push(payload);
          }
        } catch {}
      }
    };
    window.addEventListener('storage', handleStorageSignal);
    return () => window.removeEventListener('storage', handleStorageSignal);
  }, [currentUser]);

  // Handle incoming live broadcast signals from partner
  useEffect(() => {
    const mountTime = Date.now();
    const channels = [
      coupleId ? `couple_${coupleId}` : null,
      boothRoomCode ? `room_${boothRoomCode}` : null,
      partnerRoomCode ? `room_${partnerRoomCode}` : null,
    ].filter(Boolean);

    const unsubscribe = subscribeToLiveEvents(channels, (event) => {
      if (!event?.type) return;

      const myUid = String(currentUser?.id || currentUser?.uid || '').trim();

      // Drop stale signals/frames from previous sessions (older than mount time)
      const eventTs = Number(event.timestamp || (event.payload && event.payload.timestamp) || 0);
      if (eventTs > 0 && eventTs < mountTime - 2500) {
        if (event.type === 'PHOTOBOOTH_CAMERA_STREAM' ||
            event.type === 'PHOTOBOOTH_FRAME_EXCHANGE' ||
            event.type === 'PHOTOBOOTH_FINAL_DEVELOPED' ||
            event.type === 'PHOTOBOOTH_SYNC_START') {
          return;
        }
      }

      if (event.type === 'PHOTOBOOTH_PEER_JOIN') {
        const senderId = event.fromUserId || event.userId;
        if (senderId && String(senderId).trim() !== myUid) {
          setPartnerInBooth(true);
          if (event.roomCode) {
            setPartnerRoomCode(event.roomCode);
            setBoothRoomCode(event.roomCode);
          }
          if (event.layoutId) setSelectedLayoutId(event.layoutId);
          if (event.frameId) setSelectedFrameColor(event.frameId);
          if (event.caption) setCaption(event.caption);

          if (isMyCameraActiveRef.current && peerConnRef.current) {
            setWebRtcStatus('connecting');
            peerConnRef.current.createOffer();
          }
        }
      } else if (event.type === 'PHOTOBOOTH_ROOM_UPDATE') {
        const senderId = event.fromUserId || event.userId;
        if (senderId && String(senderId).trim() !== myUid && event.roomCode) {
          setPartnerRoomCode(event.roomCode);
          setBoothRoomCode(event.roomCode);
          setPartnerInBooth(true);
        }
      } else if (event.type === 'PHOTOBOOTH_INVITE') {
        const senderId = event.fromUserId || event.userId;
        if (senderId && String(senderId).trim() !== myUid) {
          setPartnerInBooth(true);
          if (event.roomCode) {
            setPartnerRoomCode(event.roomCode);
            setBoothRoomCode(event.roomCode);
          }
        }
      } else if (event.type === 'PHOTOBOOTH_PEER_LEAVE') {
        const senderId = event.fromUserId || event.userId;
        if (senderId && String(senderId).trim() !== myUid) {
          setPartnerInBooth(false);
          setIsPartnerCameraActive(false);
          setWebRtcStatus('idle');
        }
      } else if (event.type === 'PHOTOBOOTH_LAYOUT_SYNC') {
        const senderId = event.fromUserId || event.userId;
        if (senderId && String(senderId).trim() !== myUid && event.layoutId) {
          setSelectedLayoutId(event.layoutId);
          if (shots && shots.length > 0) {
            renderFinalLayout(shots, selectedFrameColor, photoFilter, false);
          }
        }
      } else if (event.type === 'PHOTOBOOTH_FRAME_SYNC') {
        const senderId = event.fromUserId || event.userId;
        if (senderId && String(senderId).trim() !== myUid && event.frameId) {
          setSelectedFrameColor(event.frameId);
          if (shots && shots.length > 0) {
            renderFinalLayout(shots, event.frameId, photoFilter, false);
          }
        }
      } else if (event.type === 'PHOTOBOOTH_CAPTION_SYNC') {
        const senderId = event.fromUserId || event.userId;
        if (senderId && String(senderId).trim() !== myUid && event.caption !== undefined) {
          setCaption(event.caption);
        }
      } else if (event.type === 'PHOTOBOOTH_FILTER_SYNC') {
        const senderId = event.fromUserId || event.userId;
        if (senderId && String(senderId).trim() !== myUid && event.filter) {
          setPhotoFilter(event.filter);
          if (shots && shots.length > 0) {
            renderFinalLayout(shots, selectedFrameColor, event.filter, false);
          }
        }
      } else if (event.type === 'PHOTOBOOTH_STICKERS_SYNC') {
        const senderId = event.fromUserId || event.userId;
        if (event.stickers && String(senderId).trim() !== myUid) {
          setPlacedStickers(event.stickers);
          if (shots && shots.length > 0) {
            renderFinalLayout(shots, selectedFrameColor, photoFilter, false, event.stickers);
          }
        }
      } else if (event.type === 'PHOTOBOOTH_SAVED') {
        if (event.memory) {
          addMemory(event.memory);
          setSavedSuccess(true);
          playCelebrateSound();
        }
      } else if (event.type === 'PHOTOBOOTH_STEP_SYNC') {
        const senderId = event.fromUserId || event.userId;
        if (senderId && String(senderId).trim() !== myUid && event.step) {
          setCurrentStep(event.step);
          if (event.step === 'take_photos') {
            setPartnerInBooth(true);
          }
        }
      } else if (event.type === 'PHOTOBOOTH_CAMERA_STREAM') {
        const senderId = event.fromUserId || event.userId;
        if (senderId && String(senderId).trim() !== myUid && event.image) {
          setPartnerLiveFrame(event.image);
          partnerLiveFrameRef.current = event.image;
          setIsPartnerCameraActive(true);
          setPartnerInBooth(true);
          if (shotRecorderRef.current && typeof shotRecorderRef.current.updatePartnerFrame === 'function') {
            shotRecorderRef.current.updatePartnerFrame(event.image);
          }
        }
      } else if (event.type === 'PHOTOBOOTH_WEBRTC_SIGNAL' || event.type === 'offer' || event.type === 'answer' || event.type === 'candidate') {
        const signal = event.payload || event;
        const senderId = signal.fromUserId || signal.userId || event.fromUserId || event.userId;
        if (senderId && String(senderId).trim() === myUid) return;

        setPartnerInBooth(true);
        if (peerConnRef.current) {
          peerConnRef.current.handleSignal(signal);
        } else {
          pendingSignalsRef.current.push(signal);
        }
      } else if (event.type === 'PHOTOBOOTH_REQUEST_STATE') {
        const senderId = event.fromUserId || event.userId;
        if (senderId && String(senderId).trim() !== myUid) {
          broadcastLiveEvent('PHOTOBOOTH_STATE_SYNC', {
            roomCode: boothRoomCodeRef.current,
            fromUserId: myUid,
            layoutId: selectedLayoutRef.current?.id,
            frameId: selectedFrameColor,
            caption,
            step: currentStep,
            filter: photoFilter
          });
        }
      } else if (event.type === 'PHOTOBOOTH_STATE_SYNC') {
        const senderId = event.fromUserId || event.userId;
        if (senderId && String(senderId).trim() !== myUid) {
          setPartnerInBooth(true);
          if (event.roomCode) {
            setPartnerRoomCode(event.roomCode);
            setBoothRoomCode(event.roomCode);
          }
          if (event.layoutId) setSelectedLayoutId(event.layoutId);
          if (event.frameId) setSelectedFrameColor(event.frameId);
          if (event.caption !== undefined) setCaption(event.caption);
          if (event.filter) setPhotoFilter(event.filter);
          if (event.step === 'take_photos') {
            setPartnerInBooth(true);
          }
        }
      } else if (event.type === 'PHOTOBOOTH_SYNC_START') {
        // Partner started the countdown shutter!
        const payload = event.payload || {};
        const senderId = payload.fromUserId || payload.userId || event.fromUserId || event.userId;
        if (senderId && String(senderId).trim() === myUid) return;

        // Prevent duplicate execution using unique syncId (clock-skew immune)
        const syncId = payload.syncId || `${payload.timestamp || event.timestamp || ''}_${senderId || ''}`;
        if (handledSyncEventsRef.current.has(syncId)) return;
        handledSyncEventsRef.current.add(syncId);
        if (handledSyncEventsRef.current.size > 100) {
          const first = handledSyncEventsRef.current.values().next().value;
          handledSyncEventsRef.current.delete(first);
        }

        // Guard against concurrent capture loops
        if (isCapturingRef.current) return;
        isCapturingRef.current = true;

        playPopSound();
        const incomingLayoutId = payload.layoutId;
        const targetLayout = PHOTOBOOTH_LAYOUTS.find(l => l.id === incomingLayoutId) || selectedLayoutRef.current;
        const targetCutsCount = payload.cutsCount || targetLayout.cutsCount;

        if (incomingLayoutId) {
          setSelectedLayoutId(incomingLayoutId);
        }
        setIsCapturingSeries(true);
        setShots([]);
        myFramesByShotRef.current = {};
        partnerFramesByShotRef.current = {};
        accumulatedShotsRef.current = [];
        setDevelopedPhotoUrl(null);
        setReplayData(null);
        try {
          recorderRef.current.start({
            myVideo: myVideoRef.current,
            partnerVideo: partnerVideoRef.current,
            mirrorMyCamera: mirrorMyCameraRef.current,
            simulationActive: !isPartnerCameraActiveRef.current && !partnerLiveFrameRef.current,
            frameConfig: frameColorConfigRef.current,
            currentUser: currentUser,
            partner: partner,
            totalCuts: targetCutsCount
          });
        } catch (e) {
          console.warn('[Photobooth] Motion recorder partner sync notice:', e);
        }
        const targetTimestamp = payload.targetTimestamp || (Date.now() + 3200);
        runCaptureShot(1, [], targetCutsCount, targetTimestamp);
      } else if (event.type === 'PHOTOBOOTH_REPLAY_SAVED') {
        if (event.payload?.replayData && !replayDataRef.current) {
          setReplayData(event.payload.replayData);
        }
      } else if (event.type === 'PHOTOBOOTH_FRAME_EXCHANGE') {
        // Direct snapshot frame received from partner camera for a specific shot
        const senderId = event.fromUserId || event.userId;
        if (event.frameUrl && String(senderId).trim() !== myUid) {
          const shotIdx = Number(event.shotIndex) || 1;
          partnerFramesByShotRef.current[shotIdx] = event.frameUrl;
          
          if (accumulatedShotsRef.current && accumulatedShotsRef.current.length > 0) {
            const updated = accumulatedShotsRef.current.map(s => 
              s.shotNumber === shotIdx ? { ...s, partnerFrame: event.frameUrl } : s
            );
            accumulatedShotsRef.current = updated;
            setShots(updated);
            renderFinalLayout(updated, selectedFrameColor, photoFilter, false);
          } else {
            setShots((prevShots) => {
              if (!prevShots || prevShots.length === 0) return prevShots;
              const updated = prevShots.map(s => s.shotNumber === shotIdx ? { ...s, partnerFrame: event.frameUrl } : s);
              accumulatedShotsRef.current = updated;
              renderFinalLayout(updated, selectedFrameColor, photoFilter, false);
              return updated;
            });
          }
        }
      } else if (event.type === 'PHOTOBOOTH_FINAL_DEVELOPED') {
        const senderId = event.fromUserId || event.userId;
        if (String(senderId).trim() !== myUid) {
          if (event.placedStickers) {
            setPlacedStickers(event.placedStickers);
          }
          if (event.replayData) {
            setReplayData(event.replayData);
          }
          if (event.developedPhotoUrl) {
            setDevelopedPhotoUrl(event.developedPhotoUrl);
          }
          if (event.shots) {
            accumulatedShotsRef.current = event.shots;
            setShots(event.shots);
            renderFinalLayout(event.shots, selectedFrameColor, photoFilter, true, event.placedStickers || placedStickers);
          }
        }
      }
    });

    return () => unsubscribe();
  }, [currentUser?.id, currentUser?.uid, coupleId, boothRoomCode, selectedFrameColor, photoFilter]);

  // Continuous real-time camera stream fallback across firewalls and network transitions
  useEffect(() => {
    if (currentStep === 'take_photos' && isMyCameraActive) {
      liveStreamIntervalRef.current = setInterval(() => {
        if (myVideoRef.current && myVideoRef.current.readyState >= 2) {
          try {
            // Crisp 400x300 preview frame at 0.50 quality gives smooth real-time motion at minimal bandwidth (~6KB/frame)
            const canvas = document.createElement('canvas');
            canvas.width = 400;
            canvas.height = 300;
            const ctx = canvas.getContext('2d');
            ctx.imageSmoothingEnabled = true;
            if (mirrorMyCamera) {
              ctx.translate(canvas.width, 0);
              ctx.scale(-1, 1);
            }
            ctx.drawImage(myVideoRef.current, 0, 0, canvas.width, canvas.height);
            const dataUrl = canvas.toDataURL('image/jpeg', 0.50);
            const myUid = currentUser?.id || currentUser?.uid;
            broadcastLiveEvent('PHOTOBOOTH_CAMERA_STREAM', {
              roomCode: boothRoomCodeRef.current,
              fromUserId: myUid,
              userId: myUid,
              image: dataUrl,
              coupleId: coupleId
            });
          } catch {}
        }
      }, 260);
    } else {
      if (liveStreamIntervalRef.current) {
        clearInterval(liveStreamIntervalRef.current);
        liveStreamIntervalRef.current = null;
      }
    }
    return () => {
      if (liveStreamIntervalRef.current) {
        clearInterval(liveStreamIntervalRef.current);
        liveStreamIntervalRef.current = null;
      }
    };
  }, [currentStep, isMyCameraActive, mirrorMyCamera, currentUser?.id, currentUser?.uid, coupleId]);

  useEffect(() => {
    if (currentStep === 'take_photos') {
      startCamera();
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [currentStep]);

  // =========================================================================
  // 3. CAPTURE HIGH-RESOLUTION NATIVE FRAMES
  // =========================================================================
  const captureVideoNativeFrame = (videoEl, mirror = false, quality = 0.96) => {
    if (!videoEl || videoEl.readyState < 2) return null;

    let nativeWidth = videoEl.videoWidth || 1920;
    let nativeHeight = videoEl.videoHeight || 1080;

    // Read full hardware sensor resolution from video track settings if available
    try {
      if (videoEl.srcObject && typeof videoEl.srcObject.getVideoTracks === 'function') {
        const track = videoEl.srcObject.getVideoTracks()[0];
        if (track && typeof track.getSettings === 'function') {
          const settings = track.getSettings();
          if (settings.width && settings.height) {
            nativeWidth = Math.max(nativeWidth, settings.width);
            nativeHeight = Math.max(nativeHeight, settings.height);
          }
        }
      }
    } catch (e) {}

    // Support Ultra HD 2400px native frame capture for studio-quality prints
    const maxDim = 2400;
    let targetW = nativeWidth;
    let targetH = nativeHeight;
    if (targetW > maxDim || targetH > maxDim) {
      if (targetW > targetH) {
        targetH = Math.round((targetH * maxDim) / targetW);
        targetW = maxDim;
      } else {
        targetW = Math.round((targetW * maxDim) / targetH);
        targetH = maxDim;
      }
    }

    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = targetW;
    tempCanvas.height = targetH;
    const ctx = tempCanvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    if (mirror) {
      ctx.translate(targetW, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(videoEl, 0, 0, targetW, targetH);

    // High quality JPEG (0.96) preserves razor-sharp details with zero compression artifacts
    return tempCanvas.toDataURL('image/jpeg', quality);
  };

  // Generate fallback or simulated frame for solo testing
  const generateSimulatedPartnerFrame = (shotIndex) => {
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = 1920;
    tempCanvas.height = 1440;
    const ctx = tempCanvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // Distinct soft pastel studio backdrops for each cut
    const gradients = [
      ['#E8EDE5', '#C5D4BF'],
      ['#FBF0F3', '#FBCFE8'],
      ['#E0F2FE', '#BAE6FD'],
      ['#FEF3C7', '#FDE68A']
    ];
    const poses = [
      'Peace & Smile',
      'Finger Heart',
      'Cheerful Wink',
      'Warm Hug'
    ];
    const [c1, c2] = gradients[(shotIndex - 1) % gradients.length];
    const poseName = poses[(shotIndex - 1) % poses.length];

    const grad = ctx.createLinearGradient(0, 0, tempCanvas.width, tempCanvas.height);
    grad.addColorStop(0, c1);
    grad.addColorStop(1, c2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);

    // Cute Partner Silhouette & Pose
    ctx.fillStyle = '#292E28';
    ctx.font = 'bold 54px Plus Jakarta Sans, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${partner.name}'s Cut #${shotIndex}`, tempCanvas.width / 2, tempCanvas.height / 2 - 35);

    ctx.font = 'bold 44px Plus Jakarta Sans, sans-serif';
    ctx.fillStyle = '#E07A5F';
    ctx.fillText(poseName, tempCanvas.width / 2, tempCanvas.height / 2 + 25);

    ctx.font = '36px Plus Jakarta Sans, sans-serif';
    ctx.fillStyle = '#475569';
    ctx.fillText(`Connecting live from ${partner.city?.split(',')?.[0] || 'Distance'}`, tempCanvas.width / 2, tempCanvas.height / 2 + 85);

    return tempCanvas.toDataURL('image/png');
  };

  // =========================================================================
  // 4. SYNCHRONIZED COUNTDOWN & SHUTTER SEQUENCE
  // =========================================================================
  const handleCancelCapture = useCallback(() => {
    if (countdownIntervalRef.current) {
      clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = null;
    }
    if (breatherTimeoutRef.current) {
      clearTimeout(breatherTimeoutRef.current);
      breatherTimeoutRef.current = null;
    }
    isCapturingRef.current = false;
    setIsCapturingSeries(false);
    setCountdown(null);
    setIsFlashing(false);
    try {
      shotRecorderRef.current.stopShot().catch(() => {});
    } catch {}
  }, []);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
      if (breatherTimeoutRef.current) clearTimeout(breatherTimeoutRef.current);
      isCapturingRef.current = false;
    };
  }, []);

  const handleStartCaptureSeries = () => {
    // Prevent accidental rapid double-clicks or re-entrancy
    if (isCapturingRef.current || isCapturingSeries) return;
    isCapturingRef.current = true;

    playPopSound();
    setIsCapturingSeries(true);
    setShots([]);
    myFramesByShotRef.current = {};
    partnerFramesByShotRef.current = {};
    accumulatedShotsRef.current = [];
    setDevelopedPhotoUrl(null);
    setReplayData(null);

    // Initialize & start real-time motion replay recorder
    try {
      recorderRef.current.start({
        myVideo: myVideoRef.current,
        partnerVideo: partnerVideoRef.current,
        mirrorMyCamera: mirrorMyCamera,
        simulationActive: !isPartnerCameraActive && !partnerLiveFrameRef.current,
        frameConfig: frameColorConfig,
        currentUser: currentUser,
        partner: partner,
        totalCuts: selectedLayout.cutsCount
      });
    } catch (err) {
      console.warn('[Photobooth] Failed to start motion recorder:', err);
    }

    // Both phones count down to the same instant on the shared server clock
    const syncTimestamp = sharedNow();
    const targetTimestamp = syncTimestamp + 3200;
    const syncId = 'shutter_' + syncTimestamp + '_' + Math.random().toString(36).slice(2, 7);
    handledSyncEventsRef.current.add(syncId);

    const myUid = currentUser?.id || currentUser?.uid;

    // Broadcast trigger so partner's camera counts down simultaneously
    broadcastLiveEvent('PHOTOBOOTH_SYNC_START', {
      roomCode: boothRoomCodeRef.current,
      fromUserId: myUid,
      userId: myUid,
      coupleId: coupleId,
      layoutId: selectedLayout.id,
      cutsCount: selectedLayout.cutsCount,
      syncId,
      timestamp: syncTimestamp,
      targetTimestamp,
    });

    runCaptureShot(1, [], selectedLayout.cutsCount, targetTimestamp);
  };

  const runCaptureShot = (shotNumber, accumulatedShots, totalCuts, targetTimestamp) => {
    // Clear any previous interval/timeout before starting new shot
    if (countdownIntervalRef.current) {
      clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = null;
    }
    if (breatherTimeoutRef.current) {
      clearTimeout(breatherTimeoutRef.current);
      breatherTimeoutRef.current = null;
    }

    setCurrentShotIndex(shotNumber);

    // Exact millisecond target synchronization (3 full seconds countdown)
    const effectiveTarget = targetTimestamp || (sharedNow() + 3150);

    const initialDiff = effectiveTarget - sharedNow();
    let initialSec = 3;
    if (initialDiff > 2000) initialSec = 3;
    else if (initialDiff > 1000) initialSec = 2;
    else if (initialDiff > 0) initialSec = 1;
    setCountdown(initialSec);

    // Start live motion recording for this specific shot cut
    try {
      shotRecorderRef.current.startShot({
        myVideo: myVideoRef.current,
        partnerVideo: partnerVideoRef.current,
        mirrorMyCamera: mirrorMyCamera,
        simulationActive: !isPartnerCameraActive && !partnerLiveFrameRef.current,
        currentUser: currentUser,
        partner: partner,
        shotIndex: shotNumber
      });
      if (partnerLiveFrameRef.current && typeof shotRecorderRef.current.updatePartnerFrame === 'function') {
        shotRecorderRef.current.updatePartnerFrame(partnerLiveFrameRef.current);
      }
    } catch (err) {
      console.warn('[Photobooth] Error starting shot motion recording:', err);
    }

    // High-frequency, jitter-free countdown ticker (ticks every 40ms)
    // Guarantees strictly 1.0s for 3, 1.0s for 2, 1.0s for 1 - never skips or sticks!
    let lastNumber = initialSec;
    playChimeNote(523.25, 0, 0.12);

    countdownIntervalRef.current = setInterval(async () => {
      const remainingMs = effectiveTarget - sharedNow();

      if (remainingMs > 2000) {
        if (lastNumber !== 3) {
          lastNumber = 3;
          setCountdown(3);
          playChimeNote(523.25, 0, 0.12);
        }
      } else if (remainingMs > 1000) {
        if (lastNumber !== 2) {
          lastNumber = 2;
          setCountdown(2);
          playChimeNote(587.33, 0, 0.12);
        }
      } else if (remainingMs > 40) {
        if (lastNumber !== 1) {
          lastNumber = 1;
          setCountdown(1);
          playChimeNote(659.25, 0, 0.14);
        }
      } else {
        if (countdownIntervalRef.current) {
          clearInterval(countdownIntervalRef.current);
          countdownIntervalRef.current = null;
        }
        setCountdown(null);

        // Flash & Shutter
        setIsFlashing(true);
        playShutterSound();
        setTimeout(() => setIsFlashing(false), 280);

        // Complete motion recording for this cut
        let shotMotion = null;
        try {
          shotMotion = await shotRecorderRef.current.stopShot();
        } catch (err) {
          console.warn('[Photobooth] Error stopping shot motion recording:', err);
        }

        // Capture my camera at full sensor resolution (up to 2400px) and send it to my partner
        const userFrame = captureVideoNativeFrame(myVideoRef.current, mirrorMyCamera, 0.92);
        if (userFrame) {
          myFramesByShotRef.current[shotNumber] = userFrame;
          const myUid = currentUser?.id || currentUser?.uid;
          broadcastLiveEvent('PHOTOBOOTH_FRAME_EXCHANGE', {
            roomCode: boothRoomCodeRef.current,
            shotIndex: shotNumber,
            frameUrl: userFrame,
            fromUserId: myUid,
            userId: myUid,
            coupleId: coupleId
          });
        }

        // Partner's half: grab their live WebRTC video at the exact flash (same instant, already HD),
        // then prefer their own full-resolution camera frame if it arrives within 1.5s (it also upgrades later).
        let partnerFrame = partnerFramesByShotRef.current[shotNumber] || null;
        const liveRemoteFrame = (!partnerFrame && isPartnerCameraActive && partnerVideoRef.current && partnerVideoRef.current.readyState >= 2)
          ? captureVideoNativeFrame(partnerVideoRef.current, false, 0.92)
          : null;
        if (!partnerFrame && (isPartnerCameraActive || hasPartnerStream || partnerLiveFrameRef.current)) {
          const startWait = Date.now();
          while (!partnerFramesByShotRef.current[shotNumber] && Date.now() - startWait < 1500) {
            await new Promise(r => setTimeout(r, 60));
          }
          partnerFrame = partnerFramesByShotRef.current[shotNumber] || null;
        }
        if (!partnerFrame) {
          partnerFrame = liveRemoteFrame || partnerLiveFrameRef.current || generateSimulatedPartnerFrame(shotNumber);
        }
        partnerFramesByShotRef.current[shotNumber] = partnerFrame;

        const shotPair = {
          userFrame: userFrame || generateSimulatedPartnerFrame(shotNumber),
          partnerFrame: partnerFrame,
          shotNumber,
          motionUrl: shotMotion?.url || null,
          motionBlob: shotMotion?.blob || null,
          motionFrames: shotMotion?.frames || []
        };

        const existingShots = accumulatedShotsRef.current.filter(s => s.shotNumber < shotNumber);
        const nextAccumulated = [...existingShots, shotPair];
        accumulatedShotsRef.current = nextAccumulated;
        setShots(nextAccumulated);

        if (shotNumber < totalCuts) {
          // Same schedule on both phones: each shot is SHOT_GAP_MS after the last target (2.2s to change pose + 3s countdown)
          const nextTarget = effectiveTarget + SHOT_GAP_MS;
          breatherTimeoutRef.current = setTimeout(() => {
            runCaptureShot(shotNumber + 1, accumulatedShotsRef.current, totalCuts, nextTarget);
          }, Math.max(0, (nextTarget - 3100) - sharedNow()));
        } else {
          // All shots complete! Finalize motion replay and develop final strip
          isCapturingRef.current = false;
          setIsCapturingSeries(false);
          setCountdown(null);
          playCelebrateSound();

          // Wait 350ms to ensure final partner frames have settled
          await new Promise(r => setTimeout(r, 350));
          const finalShots = accumulatedShotsRef.current.length === totalCuts 
            ? accumulatedShotsRef.current 
            : nextAccumulated;

          const stripMotionData = {
            type: 'motion_strip',
            shots: finalShots,
            url: finalShots[0]?.motionUrl || null,
            blob: finalShots[0]?.motionBlob || null,
            layout: selectedLayout,
            frameConfig: frameColorConfig,
          };
          setReplayData(stripMotionData);

          const myUid = currentUser?.id || currentUser?.uid;
          // Broadcast replay ready & final shots to partner
          broadcastLiveEvent('PHOTOBOOTH_REPLAY_SAVED', {
            replayData: stripMotionData,
            fromUserId: myUid,
            userId: myUid,
            fromName: currentUser?.name,
            coupleId: coupleId,
            roomCode: boothRoomCodeRef.current
          });

          broadcastLiveEvent('PHOTOBOOTH_FINAL_DEVELOPED', {
            roomCode: boothRoomCodeRef.current,
            shots: finalShots,
            placedStickers: placedStickers,
            fromUserId: myUid,
            userId: myUid,
            coupleId: coupleId
          });

          setTimeout(async () => {
            const url = await renderFinalLayout(finalShots, selectedFrameColor, photoFilter, true);
            if (url) {
              if (coupleId) {
                // Not the pictures: they are too big for the couple's record, and the partner gets them in the messages
                backendUpdateCouplePhotobooth(coupleId, { placedStickers });
              }
              // Partner already has the shots and replay from the messages above; send only the finished strip
              broadcastLiveEvent('PHOTOBOOTH_FINAL_DEVELOPED', {
                roomCode: boothRoomCodeRef.current,
                developedPhotoUrl: url,
                placedStickers: placedStickers,
                fromUserId: myUid,
                userId: myUid,
                coupleId: coupleId
              });
            }

            // Transition to customize_strip step for filter & decoration
            setCurrentStep('customize_strip');
            broadcastLiveEvent('PHOTOBOOTH_STEP_SYNC', {
              roomCode: boothRoomCodeRef.current,
              step: 'customize_strip',
              fromUserId: myUid,
              userId: myUid,
              fromName: currentUser?.name,
              coupleId: coupleId
            });
            if (coupleId) {
              backendUpdateCouplePhotobooth(coupleId, {
                inBooth: false,
                userId: myUid,
                userName: currentUser?.name,
                step: 'customize_strip',
                roomCode: boothRoomCodeRef.current
              });
            }
          }, 500);
        }
      }
    }, 40);
  };

  // =========================================================================
  // 5. MASTER HIGH-DPI CANVAS COMPOSITOR (Full Studio Resolution)
  // =========================================================================
  // =========================================================================
  // 5. MASTER HIGH-DPI CANVAS COMPOSITOR (Full Studio Resolution - Square Frames)
  // =========================================================================
  const renderStripCanvas = async (capturedShots, frameId, filter, stickers) => {
    const layout = selectedLayout;
    const [images] = await Promise.all([loadStripImages(capturedShots, currentUser, partner), stripFontsReady()]);
    const canvas = document.createElement('canvas');
    canvas.width = layout.canvasWidth;
    canvas.height = layout.canvasHeight;
    const ctx = canvas.getContext('2d');
    const frame = FRAMES.find(f => f.id === frameId) || frameColorConfig;
    drawStrip(ctx, { layout, frame, images, filter, currentUser, partner, caption });
    await drawStickersOnExportCanvas(ctx, stickers || [], canvas.width, canvas.height, currentUser, partner);
    return canvas;
  };

  const renderFinalLayout = async (capturedShots, overrideFrameColor = null, activeFilter = null, triggerAnimation = false, overrideStickers = null) => {
    // Each render has its own canvas and only the newest is shown, so quick frame taps can't mix two designs
    const renderId = ++renderCountRef.current;
    const canvas = await renderStripCanvas(
      capturedShots,
      overrideFrameColor || selectedFrameColor,
      activeFilter || photoFilter,
      overrideStickers ?? placedStickers
    );
    // JPEG: same look as PNG for photos, about a tenth of the size to sync
    const url = canvas.toDataURL('image/jpeg', 0.92);
    if (renderId === renderCountRef.current) setDevelopedPhotoUrl(url);
    if (triggerAnimation) triggerPrintAnimation();
    return url;
  };

  // =========================================================================
  // 6. BACKEND SYNCHRONIZATION & STORAGE (Secured by RLS)
  // =========================================================================
  const handleSaveToMemories = async () => {
    if (!developedPhotoUrl) return;
    playCelebrateSound();

    // A blob: address only works on this phone until it reloads, so it is not worth keeping
    const motionUrl = replayData?.url?.startsWith('blob:') ? null : replayData?.url || null;
    const newMemory = {
      id: `photo-${Date.now()}`,
      title: `${selectedLayout.title} Photobooth Strip`,
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      category: 'Photobooth',
      note: caption || 'Photobooth memories captured together.',
      imageUrl: developedPhotoUrl,
      motionUrl,
      hasMotion: Boolean(motionUrl),
      replayType: replayData?.type || null,
      imageColor: frameColorConfig.bg === '#2B374A' ? '#34445C' : '#A8B9A0',
      location: `${currentUser.city?.split(',')?.[0] || 'Here'} & ${partner.city?.split(',')?.[0] || 'There'}`,
      createdBy: currentUser.name,
      createdAt: new Date().toISOString(),
    };

    // Save into Context & localStorage
    addMemory(newMemory);

    // Persist securely to Supabase PostgreSQL with couple Row Level Security
    if (isSupabaseConfigured && supabase) {
      try {
        const coupleId = currentUser.coupleId || currentUser.couple_id;
        await supabase.from('memories').insert({
          couple_id: coupleId,
          created_by: currentUser.id,
          title: newMemory.title,
          date: newMemory.date,
          category: 'Photobooth',
          note: newMemory.note,
          image_url: newMemory.imageUrl,
          location: newMemory.location,
        });
      } catch (err) {
        console.warn('[Photobooth] Supabase memory save notice:', err);
      }
    }

    // Broadcast live event to partner's open screen
    broadcastLiveEvent('PHOTOBOOTH_SAVED', {
      memory: newMemory,
      fromName: currentUser.name,
    });

    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 5000);
  };

  // =========================================================================
  // 7. BULLETPROOF DIRECT-TO-GALLERY EXPORT & DOWNLOAD
  // =========================================================================
  const [isExportingMedia, setIsExportingMedia] = useState(false);

  const triggerBlobDownload = async (blob, fileName, mimeType = null) => {
    try {
      const res = await saveMediaToGallery({
        blob,
        fileName,
        title: 'Lovi Photobooth Strip',
        text: 'Save your photobooth strip directly to Photos / Gallery',
        mimeType: mimeType || blob.type || 'image/png'
      });
      if (res.success) {
        setDownloadSuccess(true);
        setTimeout(() => setDownloadSuccess(false), 4500);
      }
    } catch (e) {
      console.error('[Photobooth] triggerBlobDownload failed:', e);
      throw e; // the result page tells the user
    }
  };

  const fallbackDataUrlDownload = async (dataUrl, fileName, mimeType = 'image/png') => {
    if (!dataUrl) return;
    try {
      const res = await saveMediaToGallery({
        dataUrl,
        fileName,
        title: 'Lovi Photobooth Strip',
        text: 'Save your photobooth strip directly to Photos / Gallery',
        mimeType
      });
      if (res.success) {
        setDownloadSuccess(true);
        setTimeout(() => setDownloadSuccess(false), 4500);
      }
    } catch (err) {
      console.warn('[Photobooth] fallbackDataUrlDownload error:', err);
      throw err;
    }
  };

  const handleDownload = async (format = 'jpg') => {
    playPopSound();
    const isPng = format === 'png';
    const mime = isPng ? 'image/png' : 'image/jpeg';
    const fileName = `Lovi_Photobooth_${selectedLayout.id}_${Date.now()}.${isPng ? 'png' : 'jpg'}`;

    // A partner who only received the finished strip has no shots to redraw from
    if (!shots?.length) {
      await fallbackDataUrlDownload(developedPhotoUrl, fileName.replace(/png$/, 'jpg'), 'image/jpeg');
      return;
    }
    const canvas = await renderStripCanvas(shots, selectedFrameColor, photoFilter, placedStickers);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, mime, 0.95));
    if (blob) await triggerBlobDownload(blob, fileName, mime);
    else await fallbackDataUrlDownload(developedPhotoUrl, fileName.replace(/png$/, 'jpg'), 'image/jpeg');
  };

  const handleDownloadMotionReplay = async (format = 'video') => {
    if (!replayData && !shots.some(s => s.motionBlob || s.motionUrl)) return;
    playPopSound();
    setIsExportingMedia(true);

    try {
      if (format === 'gif') {
        const frames = replayData?.frames?.length > 0
          ? replayData.frames
          : shots.flatMap(s => s.motionFrames || []);
        
        if (frames.length > 0) {
          const gifBlob = await createAnimatedGifFromFrames(frames, {
            width: 360,
            height: 480,
            delayMs: 120,
            maxFrames: 20
          });
          const res = await saveMediaToGallery({
            blob: gifBlob,
            fileName: `Lovi_Motion_Strip_${selectedLayout.id}_${Date.now()}.gif`,
            title: 'Lovi Photobooth Motion Loop',
            text: 'Save looping photobooth GIF directly to Photos / Gallery',
            mimeType: 'image/gif'
          });
          if (res.success) {
            setDownloadSuccess(true);
            setTimeout(() => setDownloadSuccess(false), 4500);
          }
          return;
        }
      }

      const motionBlob = replayData?.blob || shots.find(s => s.motionBlob)?.motionBlob;
      if (motionBlob) {
        const ext = detectBlobExtension(motionBlob, 'mp4');
        const res = await saveMediaToGallery({
          blob: motionBlob,
          fileName: `Lovi_Motion_Strip_${selectedLayout.id}_${Date.now()}.${ext}`,
          title: 'Lovi Photobooth Motion Video',
          text: 'Save live motion strip directly to Photos / Gallery',
          mimeType: motionBlob.type || (ext === 'mp4' ? 'video/mp4' : 'video/webm')
        });
        if (res.success) {
          setDownloadSuccess(true);
          setTimeout(() => setDownloadSuccess(false), 4500);
        }
      } else if (replayData?.url || shots[0]?.motionUrl) {
        const url = replayData?.url || shots[0].motionUrl;
        const a = document.createElement('a');
        a.href = url;
        a.download = `Lovi_Motion_Strip_${selectedLayout.id}_${Date.now()}.mp4`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setDownloadSuccess(true);
        setTimeout(() => setDownloadSuccess(false), 4500);
      } else if (replayData?.frames && replayData.frames.length > 0) {
        await saveMediaToGallery({
          dataUrl: replayData.frames[0],
          fileName: `Lovi_Motion_Frame_${selectedLayout.id}_${Date.now()}.jpg`,
          title: 'Lovi Photobooth Motion Photo',
          mimeType: 'image/jpeg'
        });
        setDownloadSuccess(true);
        setTimeout(() => setDownloadSuccess(false), 4500);
      }
    } catch (e) {
      console.warn('[Photobooth] handleDownloadMotionReplay error:', e);
    } finally {
      setIsExportingMedia(false);
    }
  };

  const handleInvitePartner = () => {
    playPopSound();
    setInviteSentFeedback(true);
    const myUid = currentUser?.id || currentUser?.uid;
    broadcastLiveEvent('PHOTOBOOTH_INVITE', {
      fromUserId: myUid,
      userId: myUid,
      fromName: currentUser?.name,
      coupleId: coupleId,
      roomCode: boothRoomCodeRef.current
    });
    if (coupleId) {
      backendSendPoke(coupleId, currentUser);
      backendUpdateCouplePhotobooth(coupleId, {
        inBooth: true,
        userId: myUid,
        userName: currentUser?.name,
        step: currentStep,
        roomCode: boothRoomCodeRef.current,
        layoutId: selectedLayoutId,
        frameId: selectedFrameColor,
        caption: caption
      });
    }
    const partnerId = partner?.id || partner?.uid;
    if (partnerId) {
      notifyPartner('booth', boothRoomCodeRef.current);
    }
    setTimeout(() => setInviteSentFeedback(false), 5000);
  };

  const handleToggleSimulation = () => {
    playPopSound();
    setSimulationActive(prev => !prev);
    if (!simulationActive) {
      setIsPartnerCameraActive(true);
      setWebRtcStatus('simulated');
    } else {
      setIsPartnerCameraActive(false);
      setWebRtcStatus('idle');
    }
  };

  const BOOTH_STEPS = [
    ['choose_layout', 'Shape'], ['choose_frame', 'Frame'], ['take_photos', 'Photos'], ['customize_strip', 'Decorate'], ['print_result', 'Keep']
  ];
  const stepIndex = BOOTH_STEPS.findIndex(([id]) => id === currentStep);
  const partnerIsHere = partnerInBooth || isPartnerCameraActive || partnerRoomCode;

  return (
    <div className="page-container animate-fade-in">
      <ol className="booth-steps">
        {BOOTH_STEPS.map(([id, title], i) => (
          <li key={id}><button type="button" disabled={i > stepIndex} aria-current={i === stepIndex ? 'step' : undefined} onClick={() => handleSetStep(id)}>{title}</button></li>
        ))}
      </ol>

      {currentStep === 'choose_layout' && (
        <div className="booth-shapes">
          {partnerIsHere && (
            <div className="booth-waiting">
              <p><strong>{partner?.name || 'Your partner'} is in the booth.</strong></p>
              <button type="button" className="btn-primary" onClick={() => (partnerInBooth || partnerRoomCode ? handleJoinPartnerRoom(partnerRoomCode || boothRoomCode) : handleEnterCameraStudio())}><Camera size={17} /> Join</button>
            </div>
          )}
          <h2>Pick a shape</h2>
          <div className="booth-shape-list" role="group" aria-label="Shape">
            {PHOTOBOOTH_LAYOUTS.map((layout) => (
              <button key={layout.id} type="button" aria-pressed={selectedLayoutId === layout.id} onClick={() => handleSelectLayout(layout.id)}>
                <span className={`booth-shape is-${layout.id}`} aria-hidden="true">{Array.from({ length: layout.id === 'dual_side' ? 2 : layout.cutsCount }, (_, i) => <i key={i} />)}</span>
                {layout.title}
              </button>
            ))}
          </div>
          <div className="strip-actions"><button type="button" className="home-btn home-btn-primary" onClick={handleGoToFrame}>Next: pick a frame</button></div>
        </div>
      )}

      {/* STEP 2: CHOOSE FRAME COLOR & CAPTION */}
      {currentStep === 'choose_frame' && (
        <section className="strip-step" aria-labelledby="frame-step-title">
          <div className="strip-stage">
            <StripCanvas
              layout={selectedLayout}
              frame={frameColorConfig}
              shots={shots}
              filter={photoFilter}
              currentUser={currentUser}
              partner={partner}
              caption={caption}
              width={selectedLayout.canvasWidth > 2400 ? 360 : 230}
              label={`Preview of the ${frameColorConfig.name} frame`}
            />
          </div>
          <div className="strip-panel">
            <h2 id="frame-step-title" className="strip-title">Pick your frame</h2>
            <FramePicker layout={selectedLayout} value={selectedFrameColor} onSelect={handleSelectFrameColor} />
            <label className="strip-field">
              <span>Note on the strip (optional)</span>
              <input
                type="text"
                value={caption}
                maxLength={80}
                onChange={(e) => handleCaptionChange(e.target.value)}
                placeholder="Our first date"
              />
            </label>
            <div className="strip-actions">
              <button type="button" className="home-btn" onClick={handleBackToLayout}>Back</button>
              <button type="button" className="home-btn home-btn-primary" onClick={handleGoToStudio}>
                <Camera size={17} aria-hidden="true" /> Go to the booth
              </button>
            </div>
          </div>
        </section>
      )}

      {/* STEP 3: THE PHOTOBOOTH STUDIO ROOM */}
      {currentStep === 'take_photos' && (
        <section className="booth-room" aria-label="Photobooth">
          <div className="booth-curtain booth-curtain-left" aria-hidden="true" />
          <div className="booth-curtain booth-curtain-right" aria-hidden="true" />

          <div className="booth-cabinet">
            {/* Camera housing: lens and the lamp that lights while counting down */}
            <div className="booth-housing">
              <div className="booth-lens" aria-hidden="true"><span /></div>
              <div className={`booth-lamp ${countdown ? 'is-on' : ''}`} aria-hidden="true" />
              <p className="booth-housing-label">{countdown ? 'Look here' : selectedLayout.title}</p>
            </div>

            {/* Room status: code, connection, partner */}
            <div className="booth-status">
              <span className="booth-chip booth-code">
                Room {boothRoomCode}
                <button
                  type="button"
                  className="booth-icon-btn"
                  onClick={handleCopyBoothCode}
                  aria-label={copiedBoothCode ? 'Room code copied' : 'Copy room code'}
                  title="Copy room code"
                >
                  {copiedBoothCode ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
                </button>
              </span>
              <span className={`booth-chip booth-conn is-${webRtcStatus === 'connected' ? 'live' : webRtcStatus === 'simulated' ? 'test' : 'waiting'}`}>
                <Wifi size={13} aria-hidden="true" />
                {webRtcStatus === 'connected' ? 'Live with ' + (partner?.name || 'partner') : webRtcStatus === 'simulated' ? 'Test partner' : 'Waiting for ' + (partner?.name || 'partner')}
              </span>
              {!isPartnerCameraActive && (
                <button type="button" className="booth-chip booth-chip-btn" onClick={handleInvitePartner}>
                  {inviteSentFeedback ? 'Invite sent' : `Invite ${partner?.name || 'partner'}`}
                </button>
              )}
              <button
                type="button"
                className="booth-chip booth-chip-btn"
                onClick={handleToggleSimulation}
                aria-pressed={!!simulationActive}
                title="Practise with a test partner"
              >
                Test mode
              </button>
            </div>

            {cameraError && (
              <p className="booth-error" role="alert">
                <AlertCircle size={16} aria-hidden="true" />
                <span>{cameraError}</span>
              </p>
            )}

            {/* The booth screen: both of you behind one bezel */}
            <div className="booth-screen">
              <div className="booth-pane">
                <video
                  ref={myVideoRef}
                  autoPlay
                  playsInline
                  muted
                  className="booth-video"
                  style={{ transform: mirrorMyCamera ? 'scaleX(-1)' : 'none', display: isMyCameraActive ? 'block' : 'none' }}
                />
                {!isMyCameraActive && (
                  <div className="booth-pane-empty">
                    <VideoOff size={28} aria-hidden="true" />
                    <span>Starting your camera</span>
                  </div>
                )}
                <span className="booth-pane-name">{currentUser.name}</span>
              </div>

              <div className="booth-pane">
                <video
                  ref={partnerVideoRef}
                  autoPlay
                  playsInline
                  className="booth-video"
                  style={{ display: isPartnerCameraActive ? 'block' : 'none' }}
                />
                {!isPartnerCameraActive && (
                  <div className="booth-pane-empty">
                    <span className="booth-pane-empty-title">Waiting for {partner?.name || 'your partner'}</span>
                    <span>Send the invite, or use Test mode to practise.</span>
                  </div>
                )}
                <span className="booth-pane-name">{partner?.name || 'Partner'}</span>
              </div>

              {countdown && (
                <div className="booth-countdown" key={countdown} aria-live="assertive">
                  <span className="booth-countdown-num">{countdown}</span>
                  <span className="booth-countdown-shot">
                    {selectedLayout.cutsCount === 1 ? 'Smile' : `Shot ${currentShotIndex} of ${selectedLayout.cutsCount}`}
                  </span>
                </div>
              )}
            </div>

            {/* Shot counter: one window per cut, lit when taken */}
            <ol className="booth-shots" aria-label={`${shots.length} of ${selectedLayout.cutsCount} shots taken`}>
              {Array.from({ length: selectedLayout.cutsCount }).map((_, idx) => (
                <li key={idx} className={shots.length > idx ? 'is-taken' : (isCapturingSeries && currentShotIndex === idx + 1 ? 'is-now' : '')} />
              ))}
            </ol>

            {/* Control deck */}
            <div className="booth-deck">
              <button type="button" className="booth-deck-btn" onClick={handleGoToFrame} disabled={isCapturingSeries}>
                Back
              </button>

              {isCapturingSeries ? (
                <button type="button" className="booth-shutter is-stop" onClick={handleCancelCapture}>
                  <span>Stop</span>
                </button>
              ) : (
                <button
                  type="button"
                  className="booth-shutter"
                  onClick={handleStartCaptureSeries}
                  aria-label={`Start: ${selectedLayout.cutsCount === 1 ? 'one photo' : `${selectedLayout.cutsCount} shots`}, 3 second countdown each`}
                >
                  <span>Start</span>
                </button>
              )}

              <div className="booth-deck-side">
                <button
                  type="button"
                  className="booth-deck-btn"
                  onClick={() => setMirrorMyCamera(prev => !prev)}
                  aria-pressed={mirrorMyCamera}
                >
                  Mirror
                </button>
                <button
                  type="button"
                  className="booth-deck-btn"
                  onClick={() => galleryStripInputRef.current?.click()}
                  disabled={isCapturingSeries}
                >
                  <Upload size={15} aria-hidden="true" /> Upload
                </button>
              </div>
            </div>
            <p className="booth-hint">
              {isCapturingSeries
                ? 'Both cameras flash together. 2 seconds between shots to change pose.'
                : `${selectedLayout.cutsCount === 1 ? 'One photo' : `${selectedLayout.cutsCount} shots`}, 3 second countdown each. ${partner?.name || 'Your partner'}'s camera flashes at the same moment.`}
            </p>
          </div>
        </section>
      )}

      {/* STEP 4: CUSTOMIZE STRIP (FILTERS & STICKERS) */}
      {currentStep === 'customize_strip' && (
        <section className="strip-step" aria-labelledby="decorate-step-title">
          <div className="strip-stage">
            {shots?.length > 0 ? (
              <MotionPhotoStrip
                shots={shots}
                motion={false}
                selectedLayout={selectedLayout}
                frameColorConfig={frameColorConfig}
                currentUser={currentUser}
                partner={partner}
                caption={caption}
                photoFilter={photoFilter}
                placedStickers={placedStickers}
                onUpdateStickers={handleUpdateStickers}
                width={selectedLayout.canvasWidth > 2400 ? 360 : 230}
              />
            ) : developedPhotoUrl ? (
              <img className="strip-canvas" src={developedPhotoUrl} alt="Your photo strip" />
            ) : (
              <p className="strip-note">Developing your strip…</p>
            )}
          </div>
          <div className="strip-panel">
            <h2 id="decorate-step-title" className="strip-title">Decorate it</h2>
            <FilterPicker value={photoFilter} onSelect={handleFilterChange} />
            <PhotoboothStickerTray
              currentUser={currentUser}
              partner={partner}
              onAddSticker={handleAddSticker}
              placedCount={placedStickers.length}
            />
            <p className="strip-note">Drag a sticker to move it. Tap it to resize or remove it.</p>
            <div className="strip-actions">
              <button type="button" className="home-btn" onClick={handleRetakePhotos}>
                <RotateCcw size={15} aria-hidden="true" /> Retake
              </button>
              <button type="button" className="home-btn home-btn-primary" onClick={handleGoToPrint}>Print it</button>
            </div>
          </div>
        </section>
      )}

      {/* STEP 5: PRINT & KEEPSAKE */}
      {currentStep === 'print_result' && (
        <PhotoboothMachinePrint
          photoUrl={developedPhotoUrl}
          shots={shots}
          caption={caption}
          isPrinting={isPrinting}
          printProgress={printProgress}
          onSkipPrint={handleSkipPrint}
          onReprint={handleReprint}
          onDownload={handleDownload}
          downloadSuccess={downloadSuccess}
          onSaveToMemories={handleSaveToMemories}
          savedSuccess={savedSuccess}
          selectedLayout={selectedLayout}
          frameColorConfig={frameColorConfig}
          onSelectFrameColor={handleSelectFrameColor}
          currentUser={currentUser}
          partner={partner}
          photoFilter={photoFilter}
          onChangeFilter={handleFilterChange}
          placedStickers={placedStickers}
          onUpdateStickers={handleUpdateStickers}
          onStartOver={handleStartOver}
        />
      )}

      {/* HIDDEN GALLERY PHOTO UPLOAD INPUT */}
      <input 
        type="file" 
        ref={galleryStripInputRef} 
        multiple 
        accept="image/*" 
        style={{ display: 'none' }} 
        onChange={async (e) => {
          const files = Array.from(e.target.files || []);
          if (!files.length) return;
          playPopSound();
          const processed = [];
          for (const file of files.slice(0, selectedLayout.cutsCount)) {
            const res = await processImageFile(file, 3840, 3840, 0.98);
            processed.push({ userFrame: res.dataUrl, partnerFrame: res.dataUrl });
          }
          while (processed.length < selectedLayout.cutsCount) {
            processed.push(processed[processed.length - 1] || processed[0]);
          }
          setShots(processed);
          await renderFinalLayout(processed);
          handleGoToDeco();
        }} 
      />

      {/* FLASH OVERLAY PORTAL */}
      {isFlashing && typeof document !== 'undefined' && createPortal(
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: '#FFFFFF',
            zIndex: 999999,
            opacity: 0.95,
            pointerEvents: 'none',
            transition: 'opacity 0.28s ease'
          }}
        />,
        document.body
      )}



      {/* FULLSCREEN MOTION REPLAY CINEMA MODAL */}
      <PhotoboothMotionReplayModal
        isOpen={showReplayModal}
        onClose={() => setShowReplayModal(false)}
        replayData={replayData}
        shots={shots}
        caption={caption}
        photoFilter={photoFilter}
        developedPhotoUrl={developedPhotoUrl}
        frameColorConfig={frameColorConfig}
        selectedLayout={selectedLayout}
        currentUser={currentUser}
        partner={partner}
        onSaveToMemories={handleSaveToMemories}
        savedSuccess={savedSuccess}
      />
    </div>
  );
}
