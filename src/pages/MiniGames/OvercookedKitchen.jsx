import React, { useState, useEffect, useRef, useCallback } from 'react';
import * as THREE from 'three';
import { studioLook } from '../../utils/shapes3D';
import { useApp } from '../../context/AppContext';
import { buildChibiCharacter } from '../../components/CartoonCharacter3D';
import { 
  createKitchenStage, 
  createCounterMesh, 
  createIngredientMesh, 
  createAssembledDishMesh, 
  createChefHat,
  createChefFloorShadow,
  createActiveChefRing
} from '../../utils/kitchen3D';
import { 
  KITCHEN_LEVELS, 
  RECIPES, 
  INGREDIENT_NAMES, 
  createNewOrder, 
  QUICK_CHAT_MESSAGES 
} from '../../utils/kitchenData';
import { 
  KitchenMultiplayer, 
  generateKitchenRoomCode 
} from '../../utils/kitchenMultiplayer';
import { CustomerManager } from '../../utils/kitchenCustomers';
import { 
  playChopSound, 
  playSizzleSound, 
  playOrderBellSound, 
  playBurnWarningSound, 
  playErrorSound, 
  playGrabSound,
  playLevelCompleteSound,
  playStarPopSound,
  playCountdownBeep,
  playCountdownGo
} from '../../utils/kitchenSounds';
import { 
  startKitchenMusic, 
  stopKitchenMusic, 
  toggleKitchenMusicMute, 
  setKitchenMusicTempo, 
  isKitchenMusicMuted 
} from '../../utils/kitchenMusic';
import confetti from 'canvas-confetti';
import { ChevronRight, Hand, RefreshCw, RotateCcw, Star, UtensilsCrossed, Volume2, VolumeX } from 'lucide-react';
import '../../styles/games.css';

import OvercookedDinerMenu from './OvercookedDinerMenu';
import OvercookedWorldMap from './OvercookedWorldMap';
import OvercookedLobby from './OvercookedLobby';
import { broadcastGameEvent, subscribeToGameEvents } from '../../services/supabase';

const TICKET_ICONS = [['bun', '🍞'], ['meat', '🥩'], ['cheese', '🧀'], ['tomato', '🍅'], ['lettuce', '🥬']];

export default function OvercookedKitchen({ onBack }) {
  const { currentUser, partner, coupleId: contextCoupleId } = useApp();

  // Screen State: 'MENU' | 'MAP' | 'LOBBY' | 'GAME' | 'RESULTS'
  const [screen, setScreen] = useState('MENU');
  const [gameMode, setGameMode] = useState('ONLINE'); // 'ONLINE' | 'LOCAL' | 'SOLO'
  const [selectedLevelId, setSelectedLevelId] = useState(1);
  const [isMusicMuted, setIsMusicMuted] = useState(() => isKitchenMusicMuted());
  const [levelScores, setLevelScores] = useState(() => {
    try {
      const saved = localStorage.getItem('lovi_overcooked_level_scores');
      return saved ? JSON.parse(saved) : { 1: { score: 0, stars: 0 }, 2: { score: 0, stars: 0 }, 3: { score: 0, stars: 0 } };
    } catch {
      return { 1: { score: 0, stars: 0 }, 2: { score: 0, stars: 0 }, 3: { score: 0, stars: 0 } };
    }
  });
  const totalStars = Object.values(levelScores).reduce((acc, curr) => acc + (curr.stars || 0), 0);
  const [unlockedLevelId, setUnlockedLevelId] = useState(() => {
    try {
      const saved = localStorage.getItem('lovi_overcooked_unlocked_level');
      return saved ? parseInt(saved, 10) : 1;
    } catch {
      return 1;
    }
  });
  const [lockAlert, setLockAlert] = useState('');
  const [activeSoloChef, setActiveSoloChef] = useState('p1'); // 'p1' | 'p2' in SOLO mode
  const activeSoloChefRef = useRef('p1');
  const [showRecipesModal, setShowRecipesModal] = useState(false);
  const recipesRef = useRef(null);
  useEffect(() => {
    if (showRecipesModal) recipesRef.current?.showModal();
    else recipesRef.current?.close();
  }, [showRecipesModal]);

  const toggleSoloChef = useCallback(() => {
    const next = activeSoloChefRef.current === 'p1' ? 'p2' : 'p1';
    activeSoloChefRef.current = next;
    setActiveSoloChef(next);
  }, []);

  // Multiplayer Lobby State
  const [roomId, setRoomId] = useState('');
  const [joinInputCode, setJoinInputCode] = useState('');
  const [isHost, setIsHost] = useState(true);
  const isHostRef = useRef(isHost);
  isHostRef.current = isHost;
  const gameModeRef = useRef(gameMode);
  gameModeRef.current = gameMode;

  const [isPeerConnected, setIsPeerConnected] = useState(false);
  const isPeerConnectedRef = useRef(isPeerConnected);
  isPeerConnectedRef.current = isPeerConnected;
  const [connectionType, setConnectionType] = useState('Connecting...');
  const [peerLatency, setPeerLatency] = useState(0);
  const [copiedLink, setCopiedLink] = useState(false);
  const [p1Ready, setP1ReadyState] = useState(false);
  const [p2Ready, setP2ReadyState] = useState(false);
  const p1ReadyRef = useRef(false);
  const p2ReadyRef = useRef(false);

  const setP1Ready = useCallback((val) => {
    const next = typeof val === 'function' ? val(p1ReadyRef.current) : val;
    p1ReadyRef.current = next;
    setP1ReadyState(next);
  }, []);
  const setP2Ready = useCallback((val) => {
    const next = typeof val === 'function' ? val(p2ReadyRef.current) : val;
    p2ReadyRef.current = next;
    setP2ReadyState(next);
  }, []);
  const [partnerPlayerName, setPartnerPlayerName] = useState('Partner Chef');

  // Active Gameplay State
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(150);
  const [activeOrders, setActiveOrders] = useState([]);
  const [ordersCompleted, setOrdersCompleted] = useState(0);
  const [ordersFailed, setOrdersFailed] = useState(0);
  const [foodBurnedCount, setFoodBurnedCount] = useState(0);
  const [comboStreak, setComboStreak] = useState(0);
  const [activeEmotes, setActiveEmotes] = useState({ p1: null, p2: null });
  const [kitchenChatLog, setKitchenChatLog] = useState([]);
  const [customChatInput, setCustomChatInput] = useState('');
  const [actionPrompt, setActionPrompt] = useState(null);
  const [isHoldingChop, setIsHoldingChop] = useState(false);
  // Mirrors isHoldingChop for the render loop, which can't read state directly
  const isHoldingChopRef = useRef(false);
  isHoldingChopRef.current = isHoldingChop;
  const [joyPos, setJoyPos] = useState({ x: 0, y: 0 });
  const [countdown, setCountdown] = useState(null); // null | 3 | 2 | 1 | 'COOK!'
  const countdownTimerRef = useRef(null);

  const getLocalChefKey = useCallback(() => {
    if (gameModeRef.current === 'ONLINE') {
      return isHostRef.current ? 'p1' : 'p2';
    }
    if (gameModeRef.current === 'SOLO') {
      return activeSoloChefRef.current;
    }
    return 'p1';
  }, []);

  const startChopping = useCallback(() => {
    if (gameStateRef.current?.isCountingDown) return;
    const key = getLocalChefKey();
    if (gameStateRef.current && gameStateRef.current[key]) {
      gameStateRef.current[key].isChopping = true;
      setIsHoldingChop(true);
    }
  }, [getLocalChefKey]);

  const stopChopping = useCallback(() => {
    const key = getLocalChefKey();
    if (gameStateRef.current && gameStateRef.current[key]) {
      gameStateRef.current[key].isChopping = false;
      setIsHoldingChop(false);
    }
  }, [getLocalChefKey]);

  // Refs for 3D Game Engine
  const mountRef = useRef(null);
  const multiplayerRef = useRef(null);
  const customerManagerRef = useRef(null);
  const gameStateRef = useRef({
    isRunning: false,
    isCountingDown: false,
    level: KITCHEN_LEVELS[0],
    joystick: { x: 0, z: 0, active: false },
    p1: {
      x: -1.2, z: 1.0, rot: 0,
      holding: null, // null or { type, isDish, recipeId, ingredients: [] }
      isChopping: false,
      speed: 4.2
    },
    p2: {
      x: 1.2, z: 1.0, rot: 0,
      holding: null,
      isChopping: false,
      speed: 4.2
    },
    counters: {}, // counterId -> { type, x, z, item: null, chopProgress: 0, cookProgress: 0, mesh: null }
    keys: {
      // P1 (WASD + Space/E/F)
      w: false, a: false, s: false, d: false,
      space: false, e: false, f: false,
      // P2 (Arrow keys + Enter/L/K)
      up: false, left: false, down: false, right: false,
      enter: false, l: false, k: false
    },
    orders: [],
    score: 0,
    ordersServed: 0,
    ordersFailed: 0,
    burnedCount: 0,
    orderCooldown: 0,
    timeLeft: 150
  });

  const selectedLevel = KITCHEN_LEVELS.find(l => l.id === selectedLevelId) || KITCHEN_LEVELS[0];

  // =========================================================================
  // MULTIPLAYER SETUP & NETWORKING
  // =========================================================================

  const getSharedCoupleRoomCode = () => {
    const coupleKey = contextCoupleId
      || currentUser?.coupleId 
      || currentUser?.couple_id 
      || partner?.coupleId 
      || partner?.couple_id 
      || (currentUser?.id && partner?.id ? [currentUser.id, partner.id].sort().join('_') : null)
      || 'shared_couple_kitchen';
    return `CHEF-${coupleKey.replace(/[^A-Za-z0-9]/g, '').slice(0, 10).toUpperCase()}`;
  };

  const handleToggleReady = useCallback(() => {
    const isP1 = isHostRef.current;
    const currentReady = isP1 ? p1ReadyRef.current : p2ReadyRef.current;
    const nextReady = !currentReady;

    if (isP1) {
      setP1Ready(nextReady);
    } else {
      setP2Ready(nextReady);
    }

    const myId = String(currentUser?.id || currentUser?.uid || '');
    const coupleCode = getSharedCoupleRoomCode();
    const cleanId = coupleCode.replace(/[^A-Z0-9]/g, '');

    if (multiplayerRef.current) {
      multiplayerRef.current.send({
        type: 'READY_UPDATE',
        isP1,
        ready: nextReady,
        senderId: myId,
        senderName: currentUser?.name
      });
    }

    broadcastGameEvent(cleanId, 'overcooked', {
      type: 'READY_UPDATE',
      isP1,
      ready: nextReady,
      senderId: myId,
      senderName: currentUser?.name
    });
  }, [currentUser?.id, currentUser?.uid, currentUser?.name, setP1Ready, setP2Ready]);

  const startOnlineHost = () => {
    const coupleCode = getSharedCoupleRoomCode();
    const myId = String(currentUser?.id || currentUser?.uid || '');
    const partnerId = String(partner?.id || partner?.uid || '');
    const amHost = !partnerId || !myId || myId <= partnerId;

    setRoomId(coupleCode);
    setIsHost(amHost);
    setGameMode('ONLINE');
    setScreen('LOBBY');
    setP1Ready(false);
    setP2Ready(false);
    setIsPeerConnected(false);
    setPartnerPlayerName(partner?.name || 'Chef Partner');
    initMultiplayer(coupleCode, amHost);
  };

  const joinOnlineRoom = (codeToJoin) => {
    const clean = codeToJoin.trim().toUpperCase();
    if (!clean) return;
    setRoomId(clean);
    setIsHost(false);
    setGameMode('ONLINE');
    setScreen('LOBBY');
    setP1Ready(false);
    setP2Ready(false);
    initMultiplayer(clean, false);
  };

  const startLocalCoop = () => {
    setGameMode('LOCAL');
    gameModeRef.current = 'LOCAL';
    setP1Ready(true);
    setP2Ready(true);
    startGameSession();
  };

  const startSoloChef = () => {
    setGameMode('SOLO');
    gameModeRef.current = 'SOLO';
    setP1Ready(true);
    setP2Ready(true);
    startGameSession();
  };

  const initMultiplayer = (code, hostFlag) => {
    if (multiplayerRef.current) {
      multiplayerRef.current.destroy();
    }

    const isHostVal = Boolean(hostFlag);
    setIsHost(isHostVal);
    isHostRef.current = isHostVal;

    const myPlayerId = (currentUser.id || currentUser.uid || `chef_${isHostVal ? 'host' : 'guest'}_${Date.now()}`);
    const mp = new KitchenMultiplayer(code, isHostVal, currentUser.name || 'Chef', myPlayerId);
    multiplayerRef.current = mp;

    mp.onConnected(({ channelType }) => {
      setIsPeerConnected(true);
      setConnectionType(channelType);
      // Sync names & lobby state
      mp.send({
        type: 'LOBBY_SYNC',
        senderName: currentUser.name,
        senderId: currentUser.id || currentUser.uid,
        levelId: selectedLevelId,
        isHost: isHostVal,
        p1Ready: p1ReadyRef.current,
        p2Ready: p2ReadyRef.current
      });
    });

    mp.onDisconnected(() => {
      setIsPeerConnected(false);
      setConnectionType('Disconnected');
    });

    mp.onMessage((msg) => handleNetworkMessageRef.current(msg)); // always the newest: an old one still thinks this phone is the host

    mp.onError((errText) => {
      console.warn('[Kitchen] Multiplayer notice:', errText);
    });
  };

  // Auto-connect to room if URL has ?room=XYZ
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const roomParam = params.get('room');
      if (roomParam) {
        const cleanRoom = roomParam.trim().toUpperCase();
        if (cleanRoom) {
          setRoomId(cleanRoom);
          setIsHost(false);
          isHostRef.current = false;
          setGameMode('ONLINE');
          setScreen('LOBBY');
          setP1Ready(false);
          setP2Ready(false);
          initMultiplayer(cleanRoom, false);
        }
      }
    }
  }, []);

  // Auto-discover partner session: if partner already entered, instantly join lobby
  useEffect(() => {
    const coupleCode = getSharedCoupleRoomCode();
    const cleanId = coupleCode.replace(/[^A-Z0-9]/g, '');

    const unsubscribe = subscribeToGameEvents(cleanId, 'overcooked', (event) => {
      if (!event || event.senderId === (currentUser?.id || currentUser?.uid)) return;

      if (event.type === 'READY_UPDATE') {
        if (event.isP1 !== undefined) {
          if (event.isP1) {
            setP1Ready(Boolean(event.ready));
          } else {
            setP2Ready(Boolean(event.ready));
          }
        }
        return;
      }

      if (event.type === 'LOBBY_SYNC' || event.type === 'PEER_HELLO' || event.type === 'START_GAME' || event.type === 'START_REQUEST') {
        setIsPeerConnected(true);
        if (event.p1Ready !== undefined) setP1Ready(Boolean(event.p1Ready));
        if (event.p2Ready !== undefined) setP2Ready(Boolean(event.p2Ready));
        if (event.senderName) {
          setPartnerPlayerName(event.senderName);
        }
        if (event.levelId) {
          setSelectedLevelId(event.levelId);
        }
        setScreen(prev => {
          if (event.type === 'START_GAME') {
            return 'GAME';
          }
          if (prev === 'MENU' || prev === 'MAP') {
            return 'LOBBY';
          }
          return prev;
        });

        if (event.type === 'START_REQUEST' && isHostRef.current) {
          if (p1ReadyRef.current && p2ReadyRef.current) {
            startGameSession();
          }
        }

        if (!multiplayerRef.current) {
          const myId = String(currentUser?.id || currentUser?.uid || '');
          const partnerId = String(partner?.id || partner?.uid || '');
          const amHost = !partnerId || !myId || myId <= partnerId;
          setIsHost(amHost);
          isHostRef.current = amHost;
          initMultiplayer(coupleCode, amHost);
        }
      }
    });

    // Broadcast hello discovery so partner knows this user entered the game
    broadcastGameEvent(cleanId, 'overcooked', {
      type: 'PEER_HELLO',
      senderId: currentUser?.id || currentUser?.uid,
      senderName: currentUser?.name,
      levelId: selectedLevelId,
      p1Ready: p1ReadyRef.current,
      p2Ready: p2ReadyRef.current
    });

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [currentUser?.id, partner?.id, selectedLevelId, setP1Ready, setP2Ready]);

  const handleNetworkMessage = (msg) => {
    if (!msg || !msg.type) return;

    switch (msg.type) {
      case 'READY_UPDATE':
        if (msg.isP1 !== undefined) {
          if (msg.isP1) {
            setP1Ready(Boolean(msg.ready));
          } else {
            setP2Ready(Boolean(msg.ready));
          }
        }
        break;

      case 'PEER_HELLO':
      case 'LOBBY_SYNC':
        setIsPeerConnected(true);
        if (msg.p1Ready !== undefined) setP1Ready(Boolean(msg.p1Ready));
        if (msg.p2Ready !== undefined) setP2Ready(Boolean(msg.p2Ready));
        if (msg.senderName || msg.name) {
          setPartnerPlayerName(msg.senderName || msg.name);
        }
        if (msg.levelId && !isHostRef.current) setSelectedLevelId(msg.levelId);

        // Deterministically settle host / guest if both entered via startOnlineHost
        if (msg.isHost && isHostRef.current) {
          const myId = currentUser?.id || currentUser?.uid || '';
          const theirId = msg.senderId || '';
          if (myId && theirId && myId > theirId) {
            setIsHost(false);
            isHostRef.current = false;
            if (multiplayerRef.current) {
              multiplayerRef.current.isHost = false;
            }
          }
        }

        // If host received sync from guest, send host's lobby state back so guest is fully informed
        if (isHostRef.current && !msg.isHost && multiplayerRef.current) {
          multiplayerRef.current.send({
            type: 'LOBBY_SYNC',
            senderName: currentUser.name,
            senderId: currentUser.id || currentUser.uid,
            levelId: selectedLevelId,
            isHost: true,
            p1Ready: p1ReadyRef.current,
            p2Ready: p2ReadyRef.current
          });
        }
        break;

      case 'START_REQUEST':
        if (isHostRef.current && p1ReadyRef.current && p2ReadyRef.current) {
          startGameSession();
        }
        break;

      case 'LEVEL_CHANGE':
        if (!isHostRef.current && msg.levelId) {
          setSelectedLevelId(msg.levelId);
        }
        break;

      case 'START_GAME':
        if (msg.levelId) setSelectedLevelId(msg.levelId);
        startGameSession(msg.initialOrders, msg.levelId);
        break;

      case 'PLAYER_POS':
        // Update remote player's target coordinates for silky smooth 60fps interpolation
        const currentLocalKey = isHostRef.current ? 'p1' : 'p2';
        const currentRemoteKey = currentLocalKey === 'p1' ? 'p2' : 'p1';
        if (gameStateRef.current && gameStateRef.current[currentRemoteKey]) {
          gameStateRef.current[currentRemoteKey].targetX = msg.x;
          gameStateRef.current[currentRemoteKey].targetZ = msg.z;
          gameStateRef.current[currentRemoteKey].targetRot = msg.rot;
          gameStateRef.current[currentRemoteKey].isChopping = msg.isChopping;
          gameStateRef.current[currentRemoteKey].holding = msg.holding;
        }
        break;

      case 'STATION_UPDATE':
        // Counter station modified (item placed, taken, chopped, or cooked)
        if (gameStateRef.current.counters[msg.counterId]) {
          const c = gameStateRef.current.counters[msg.counterId];
          c.item = msg.item;
          c.chopProgress = msg.chopProgress || 0;
          c.cookProgress = msg.cookProgress || 0;
          updateStationMeshVisuals(msg.counterId);
        }
        break;

      case 'ORDERS_SYNC':
        // Guest receives authoritative orders, timer, and score from Host
        if (!isHostRef.current) {
          setActiveOrders(msg.orders);
          setScore(msg.score);
          setTimeLeft(msg.timeLeft);
          setComboStreak(msg.combo || 0);
          gameStateRef.current.orders = msg.orders;
          gameStateRef.current.score = msg.score;
          gameStateRef.current.timeLeft = msg.timeLeft;
          if (customerManagerRef.current && msg.orders) {
            customerManagerRef.current.syncOrders(msg.orders);
          }
        }
        break;

      case 'ORDER_SUCCESS':
        playOrderBellSound();
        confetti({ particleCount: 35, spread: 60, origin: { y: 0.25 } });
        if (customerManagerRef.current && msg.recipeId) {
          customerManagerRef.current.handleOrderServed(msg.recipeId, msg.orderId);
        }
        // If Host receives ORDER_SUCCESS from Guest, update authoritative game state!
        if (isHostRef.current) {
          if (msg.score !== undefined) {
            gameStateRef.current.score = msg.score;
            setScore(msg.score);
          }
          if (msg.ordersServed !== undefined) {
            gameStateRef.current.ordersServed = msg.ordersServed;
            setOrdersCompleted(msg.ordersServed);
          }
          // Remove matched order from host's orders array
          const idx = gameStateRef.current.orders.findIndex(o => o.orderId === msg.orderId || o.recipeId === msg.recipeId);
          if (idx !== -1) {
            gameStateRef.current.orders.splice(idx, 1);
            gameStateRef.current.orderCooldown = 2.5;
            setActiveOrders([...gameStateRef.current.orders]);
            if (customerManagerRef.current) {
              customerManagerRef.current.syncOrders(gameStateRef.current.orders);
            }
          }
          if (multiplayerRef.current) {
            multiplayerRef.current.send({
              type: 'ORDERS_SYNC',
              orders: gameStateRef.current.orders,
              score: gameStateRef.current.score,
              timeLeft: Math.ceil(gameStateRef.current.timeLeft),
              combo: gameStateRef.current.comboStreak
            });
          }
        }
        break;

      case 'ORDER_PENALTY':
        playErrorSound();
        if (isHostRef.current && msg.score !== undefined) {
          gameStateRef.current.score = msg.score;
          setScore(msg.score);
          if (multiplayerRef.current) {
            multiplayerRef.current.send({
              type: 'ORDERS_SYNC',
              orders: gameStateRef.current.orders,
              score: gameStateRef.current.score,
              timeLeft: Math.ceil(gameStateRef.current.timeLeft),
              combo: gameStateRef.current.comboStreak
            });
          }
        }
        break;

      case 'QUICK_CHAT':
        triggerFloatingEmote(msg.player, msg.text, msg.icon);
        break;

      case 'REMATCH_REQ':
        if (isHostRef.current) startGameSession(null, msg.levelId);
        break;

      default:
        break;
    }
  };

  const handleNetworkMessageRef = useRef(null);
  handleNetworkMessageRef.current = handleNetworkMessage;

  // Copy invitation link to clipboard
  const handleCopyLink = () => {
    const url = `${window.location.origin}${window.location.pathname}?game=kitchen&room=${roomId}`;
    navigator.clipboard?.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const triggerFloatingEmote = (player, text, icon = '💬') => {
    setActiveEmotes(prev => ({ ...prev, [player]: { text, icon } }));
    setKitchenChatLog(prev => [
      ...prev.slice(-4),
      { id: Date.now() + Math.random(), player, text, icon, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }
    ]);
    playGrabSound();
    setTimeout(() => {
      setActiveEmotes(prev => ({ ...prev, [player]: null }));
    }, 4000);
  };

  const sendQuickChat = (msgObjOrText) => {
    const isObj = typeof msgObjOrText === 'object' && msgObjOrText !== null;
    const text = isObj ? msgObjOrText.text : msgObjOrText;
    const icon = isObj ? (msgObjOrText.icon || '💬') : '💬';
    if (!text || !text.trim()) return;

    const playerKey = (gameMode === 'ONLINE' && !isHost) ? 'p2' : 'p1';
    triggerFloatingEmote(playerKey, text.trim(), icon);
    if (multiplayerRef.current && (isPeerConnectedRef.current || isPeerConnected || multiplayerRef.current.isConnected)) {
      multiplayerRef.current.send({
        type: 'QUICK_CHAT',
        player: playerKey,
        text: text.trim(),
        icon
      });
    }
  };

  const handleCustomChatSubmit = (e) => {
    e.preventDefault();
    if (!customChatInput.trim()) return;
    sendQuickChat(customChatInput.trim());
    setCustomChatInput('');
  };

  // =========================================================================
  // GAMEPLAY ENGINE (3D THREE.JS & PHYSICS)
  // =========================================================================

  const startGameSession = (initialOrdersFromHost, overrideLevelId) => {
    if (multiplayerRef.current && gameModeRef.current === 'ONLINE' && !isHostRef.current && !initialOrdersFromHost) {
      multiplayerRef.current.send({ type: 'REMATCH_REQ', levelId: overrideLevelId || selectedLevelId }); // the host starts the round for both
      return;
    }
    const targetLevel = (overrideLevelId && KITCHEN_LEVELS.find(l => l.id === overrideLevelId)) || selectedLevel;
    if (overrideLevelId) {
      setSelectedLevelId(overrideLevelId);
    }
    setScreen('GAME');
    setScore(0);
    setOrdersCompleted(0);
    setOrdersFailed(0);
    setFoodBurnedCount(0);
    setComboStreak(0);
    setTimeLeft(targetLevel.duration);

    // Reset active solo chef to p1
    activeSoloChefRef.current = 'p1';
    setActiveSoloChef('p1');

    // Initial 3 orders
    const orders = initialOrdersFromHost || [
      createNewOrder(targetLevel.recipes),
      createNewOrder(targetLevel.recipes),
      createNewOrder(targetLevel.recipes),
    ];
    setActiveOrders(orders);

    gameStateRef.current.level = targetLevel;
    gameStateRef.current.isRunning = true;
    gameStateRef.current.p1.x = targetLevel.p1Start.x;
    gameStateRef.current.p1.z = targetLevel.p1Start.z;
    gameStateRef.current.p1.rot = 0;
    gameStateRef.current.p1.holding = null;
    gameStateRef.current.p1.isChopping = false;
    gameStateRef.current.p2.x = targetLevel.p2Start.x;
    gameStateRef.current.p2.z = targetLevel.p2Start.z;
    gameStateRef.current.p2.rot = 0;
    gameStateRef.current.p2.holding = null;
    gameStateRef.current.p2.isChopping = false;
    gameStateRef.current.orders = orders;
    if (customerManagerRef.current) {
      customerManagerRef.current.syncOrders(orders);
    }
    gameStateRef.current.score = 0;
    gameStateRef.current.ordersServed = 0;
    gameStateRef.current.ordersFailed = 0;
    gameStateRef.current.burnedCount = 0;
    gameStateRef.current.orderCooldown = 0;
    gameStateRef.current.timeLeft = targetLevel.duration;

    // Reset station data while preserving 3D scene meshes
    const existingCounters = gameStateRef.current.counters || {};
    gameStateRef.current.counters = {};
    targetLevel.counters.forEach(c => {
      const existingMesh = existingCounters[c.id]?.mesh || null;
      gameStateRef.current.counters[c.id] = {
        id: c.id,
        x: c.x,
        z: c.z,
        type: c.type,
        isPassCounter: !!c.isPassCounter,
        item: null,
        chopProgress: 0,
        cookProgress: 0,
        mesh: existingMesh,
        holdingMesh: null
      };
      if (existingMesh) {
        updateStationMeshVisuals(c.id);
      }
    });

    if (multiplayerRef.current && gameModeRef.current === 'ONLINE' && isHostRef.current && !initialOrdersFromHost) {
      multiplayerRef.current.send({
        type: 'START_GAME',
        levelId: targetLevel.id,
        initialOrders: orders
      });
    }

    // Start Cartoon 3-2-1 Countdown Sequence
    if (countdownTimerRef.current) {
      clearTimeout(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    gameStateRef.current.isCountingDown = true;
    setCountdown(3);
    playCountdownBeep(3);

    countdownTimerRef.current = setTimeout(() => {
      setCountdown(2);
      playCountdownBeep(2);

      countdownTimerRef.current = setTimeout(() => {
        setCountdown(1);
        playCountdownBeep(1);

        countdownTimerRef.current = setTimeout(() => {
          setCountdown('COOK!');
          playCountdownGo();
          try {
            confetti({
              particleCount: 75,
              spread: 85,
              origin: { y: 0.45 },
              colors: ['#F59E0B', '#10B981', '#3B82F6', '#EF4444', '#EC4899']
            });
          } catch (e) {}
          gameStateRef.current.isCountingDown = false;

          countdownTimerRef.current = setTimeout(() => {
            setCountdown(null);
            countdownTimerRef.current = null;
          }, 750);
        }, 850);
      }, 850);
    }, 850);
  };

  // Helper to re-render 3D item sitting on counter top
  const updateStationMeshVisuals = (counterId) => {
    const station = gameStateRef.current.counters[counterId];
    if (!station || !station.mesh) return;

    // Remove previous holding 3D item with geometry/material disposal
    if (station.holdingMesh) {
      station.holdingMesh.traverse(child => {
        if (child.isMesh) {
          if (child.geometry) child.geometry.dispose();
          if (child.material) {
            if (Array.isArray(child.material)) child.material.forEach(m => m.dispose());
            else child.material.dispose();
          }
        }
      });
      station.mesh.remove(station.holdingMesh);
      station.holdingMesh = null;
    }

    if (station.item) {
      let itemMesh = null;
      if (station.item.isDish) {
        itemMesh = createAssembledDishMesh(station.item.recipeId, station.item.ingredients);
      } else {
        itemMesh = createIngredientMesh(station.item.type);
      }
      itemMesh.position.set(0, 0.94, 0);
      station.mesh.add(itemMesh);
      station.holdingMesh = itemMesh;
    }

    // UPDATE FLOATING OVERCOOKED PROGRESS GAUGE (Stoves & Cutting Boards)
    const gaugeSprite = station.mesh.userData?.gaugeSprite;
    if (gaugeSprite) {
      if (station.type === 'stove' && station.item && (station.item.type === 'meat' || station.item.type === 'meat_chopped' || station.item.type === 'meat_cooked' || station.item.type === 'meat_burned')) {
        gaugeSprite.visible = true;

        if (station.cookProgress < 1.0) {
          // 1. Cooking in progress (0% - 100%) -> Vibrant Overcooked Green
          gaugeSprite.userData.update({
            progress: station.cookProgress,
            status: 'cooking',
            icon: '🥩'
          });
        } else if (station.cookProgress < 1.4) {
          // 2. Cooked & Ready! -> Emerald Green with Checkmark
          gaugeSprite.userData.update({
            progress: 1.0,
            status: 'cooked',
            icon: '✓'
          });
        } else if (station.cookProgress < 2.0) {
          // 3. Warning: burning imminent! (Flashing red flame)
          const flash = Math.sin(Date.now() * 0.02) > 0;
          gaugeSprite.userData.update({
            progress: 1.0,
            status: 'burning',
            icon: flash ? '🔥' : '⚠️'
          });
        } else {
          // 4. Burned to a crisp!
          gaugeSprite.userData.update({
            progress: 1.0,
            status: 'burning',
            icon: '💨'
          });
        }
      } else if (station.type === 'cutting_board' && station.item) {
        const isChopped = station.item.type.includes('_chopped');
        if (!isChopped || station.chopProgress > 0) {
          gaugeSprite.visible = true;
          const icon = station.item.type.includes('tomato') ? '🍅' :
            station.item.type.includes('lettuce') ? '🥬' :
            station.item.type.includes('meat') ? '🥩' :
            station.item.type.includes('cheese') ? '🧀' : '🥕';

          gaugeSprite.userData.update({
            progress: station.chopProgress,
            status: station.chopProgress >= 1.0 ? 'cooked' : 'chopping',
            icon: station.chopProgress >= 1.0 ? '✓' : icon
          });
        } else {
          gaugeSprite.visible = false;
        }
      } else {
        gaugeSprite.visible = false;
      }
    }
  };

  // Mount 3D Scene when screen enters 'GAME'
  useEffect(() => {
    if (screen !== 'GAME') return;
    const container = mountRef.current;
    if (!container) return;

    // Start upbeat cartoon kitchen BGM
    startKitchenMusic();

    // SCENE SETUP
    const scene = new THREE.Scene();
    const skyColor = selectedLevel.theme === 'space'
      ? 0x070A14
      : (selectedLevel.theme === 'divided' ? 0x93C5FD : 0x7DD3FC);
    scene.background = new THREE.Color(skyColor);
    scene.fog = new THREE.Fog(skyColor, selectedLevel.theme === 'space' ? 25 : 18, selectedLevel.theme === 'space' ? 45 : 38);

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 500;
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 9.2, 7.8);
    camera.lookAt(0, 0.2, 0.3);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    const freeStudio = studioLook(renderer, scene, { reflections: 0.4, exposure: 1 });
    container.appendChild(renderer.domElement);

    // Warm Overcooked Studio Lighting
    const hemiLight = new THREE.HemisphereLight(0xFFF7ED, 0xC9A98A, 0.9);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xFFF1D8, 2.5);
    dirLight.position.set(6, 14, 7);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    dirLight.shadow.camera.near = 0.5;
    dirLight.shadow.camera.far = 30;
    dirLight.shadow.bias = -0.0003;
    dirLight.shadow.normalBias = 0.03;
    dirLight.shadow.radius = 3.5;
    for (const [side, far] of [['left', -8], ['right', 8], ['top', 8], ['bottom', -8]]) dirLight.shadow.camera[side] = far;
    scene.add(dirLight);

    const ambientLight = new THREE.AmbientLight(0xFFEDD5, 0.25);
    scene.add(ambientLight);

    // KITCHEN STAGE & COUNTERS
    const stage = createKitchenStage(selectedLevel.gridWidth, selectedLevel.gridHeight, selectedLevel.theme, selectedLevel.hasDriveThru);
    scene.add(stage);

    const customerMgr = new CustomerManager(scene, stage.userData.patioEnv || {}, selectedLevel);
    customerManagerRef.current = customerMgr;
    if (gameStateRef.current.orders && gameStateRef.current.orders.length > 0) {
      customerMgr.syncOrders(gameStateRef.current.orders);
    }

    selectedLevel.counters.forEach(c => {
      const counterMesh = createCounterMesh(c.type, { isPassCounter: c.isPassCounter });
      counterMesh.position.set(c.x, 0, c.z);
      scene.add(counterMesh);
      if (gameStateRef.current.counters[c.id]) {
        gameStateRef.current.counters[c.id].mesh = counterMesh;
      }
    });

    // CHEF 1: ALEX (Red Chef Hat)
    const p1Mesh = buildChibiCharacter({
      ...currentUser.avatar,
      expression: 'smile'
    });
    const p1Hat = createChefHat(0xE07A5F);
    p1Hat.position.y = 0.42;
    p1Mesh.userData.hat = p1Hat;
    if (p1Mesh.userData?.head) p1Mesh.userData.head.add(p1Hat);
    p1Mesh.position.set(selectedLevel.p1Start.x, 0, selectedLevel.p1Start.z);
    scene.add(p1Mesh);

    // CHEF 2: SAM (Blue Chef Hat)
    const p2Mesh = buildChibiCharacter({
      ...partner.avatar,
      expression: 'smile'
    });
    const p2Hat = createChefHat(0x3B82F6);
    p2Hat.position.y = 0.42;
    p2Mesh.userData.hat = p2Hat;
    if (p2Mesh.userData?.head) p2Mesh.userData.head.add(p2Hat);
    p2Mesh.position.set(selectedLevel.p2Start.x, 0, selectedLevel.p2Start.z);
    scene.add(p2Mesh);

    // Chef Soft Contact Shadows on Floor (Overcooked Style)
    const p1Shadow = createChefFloorShadow();
    p1Shadow.position.set(selectedLevel.p1Start.x, 0.015, selectedLevel.p1Start.z);
    scene.add(p1Shadow);

    const p2Shadow = createChefFloorShadow();
    p2Shadow.position.set(selectedLevel.p2Start.x, 0.015, selectedLevel.p2Start.z);
    scene.add(p2Shadow);

    // Active Chef Indicator Ring for Solo Mode
    const activeRing = createActiveChefRing();
    activeRing.visible = gameModeRef.current === 'SOLO';
    scene.add(activeRing);

    // Holding Item 3D visual anchors (In front of chef's chest, held with both hands)
    const p1HoldingGroup = new THREE.Group();
    p1HoldingGroup.position.set(0, 0.72, 0.44);
    p1Mesh.add(p1HoldingGroup);
    p1Mesh.userData.holdingGroup = p1HoldingGroup;

    const p2HoldingGroup = new THREE.Group();
    p2HoldingGroup.position.set(0, 0.72, 0.44);
    p2Mesh.add(p2HoldingGroup);
    p2Mesh.userData.holdingGroup = p2HoldingGroup;

    // INPUT LISTENERS (KEYBOARD)
    const handleKeyDown = (e) => {
      // Don't capture keys when typing in an input
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;

      // Solo Mode: Switch chef on Tab or Shift
      if (e.code === 'Tab' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        if (gameModeRef.current === 'SOLO') {
          e.preventDefault();
          toggleSoloChef();
          return;
        }
      }

      const k = gameStateRef.current.keys;
      const isSolo = gameModeRef.current === 'SOLO';
      const isOnline = gameModeRef.current === 'ONLINE';
      const activeSolo = activeSoloChefRef.current;
      const localChefKey = isOnline ? (isHostRef.current ? 'p1' : 'p2') : (isSolo ? activeSolo : 'p1');

      if (e.code === 'KeyW') k.w = true;
      if (e.code === 'KeyA') k.a = true;
      if (e.code === 'KeyS') k.s = true;
      if (e.code === 'KeyD') k.d = true;

      // Primary Actions: Space / E
      if (e.code === 'Space' || e.code === 'KeyE') {
        e.preventDefault();
        handlePlayerAction(localChefKey, 'INTERACT');
      }
      if (e.code === 'KeyF') {
        e.preventDefault();
        gameStateRef.current[localChefKey].isChopping = true;
        setIsHoldingChop(true);
      }

      // Arrow keys (Support WASD & Arrow keys seamlessly for local chef)
      if (e.code === 'ArrowUp') { e.preventDefault(); if (isSolo || isOnline) k.w = true; else k.up = true; }
      if (e.code === 'ArrowLeft') { e.preventDefault(); if (isSolo || isOnline) k.a = true; else k.left = true; }
      if (e.code === 'ArrowDown') { e.preventDefault(); if (isSolo || isOnline) k.s = true; else k.down = true; }
      if (e.code === 'ArrowRight') { e.preventDefault(); if (isSolo || isOnline) k.d = true; else k.right = true; }

      // Secondary Action: Enter / L / K
      if (e.code === 'Enter' || e.code === 'KeyL') {
        e.preventDefault();
        const targetInteract = (gameModeRef.current === 'LOCAL') ? 'p2' : localChefKey;
        handlePlayerAction(targetInteract, 'INTERACT');
      }
      if (e.code === 'KeyK') {
        e.preventDefault();
        const targetChop = (gameModeRef.current === 'LOCAL') ? 'p2' : localChefKey;
        gameStateRef.current[targetChop].isChopping = true;
        setIsHoldingChop(true);
      }
    };

    const handleKeyUp = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      const k = gameStateRef.current.keys;
      const isSolo = gameModeRef.current === 'SOLO';
      const isOnline = gameModeRef.current === 'ONLINE';
      const activeSolo = activeSoloChefRef.current;
      const localChefKey = isOnline ? (isHostRef.current ? 'p1' : 'p2') : (isSolo ? activeSolo : 'p1');

      if (e.code === 'KeyW') k.w = false;
      if (e.code === 'KeyA') k.a = false;
      if (e.code === 'KeyS') k.s = false;
      if (e.code === 'KeyD') k.d = false;
      if (e.code === 'KeyF') {
        gameStateRef.current[localChefKey].isChopping = false;
        setIsHoldingChop(false);
      }

      if (e.code === 'ArrowUp') { if (isSolo || isOnline) k.w = false; else k.up = false; }
      if (e.code === 'ArrowLeft') { if (isSolo || isOnline) k.a = false; else k.left = false; }
      if (e.code === 'ArrowDown') { if (isSolo || isOnline) k.s = false; else k.down = false; }
      if (e.code === 'ArrowRight') { if (isSolo || isOnline) k.d = false; else k.right = false; }
      if (e.code === 'KeyK') {
        const targetChop = (gameModeRef.current === 'LOCAL') ? 'p2' : localChefKey;
        gameStateRef.current[targetChop].isChopping = false;
        setIsHoldingChop(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    // ========================================================
    // 3D CANVAS POINTER INTERACTION: TAP TO PICK UP & HOLD TAP TO CHOP
    // ========================================================
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    let pointerDownTime = 0;
    let pointerDownPos = { x: 0, y: 0 };
    let holdTimer = null;
    let isChoppingHeld = false;

    const getRaycastCounter = (clientX, clientY) => {
      if (!renderer.domElement) return null;
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObjects(scene.children, true);
      for (const hit of intersects) {
        let curr = hit.object;
        while (curr && curr !== scene) {
          const match = Object.values(gameStateRef.current.counters).find(c => c.mesh === curr);
          if (match) return match;
          curr = curr.parent;
        }
      }
      return null;
    };

    const handleCanvasPointerDown = (e) => {
      if (gameStateRef.current.isCountingDown) return;
      pointerDownTime = Date.now();
      pointerDownPos = { x: e.clientX, y: e.clientY };
      const counter = getRaycastCounter(e.clientX, e.clientY);
      const localKey = gameModeRef.current === 'ONLINE' ? (isHostRef.current ? 'p1' : 'p2') : (gameModeRef.current === 'SOLO' ? activeSoloChefRef.current : 'p1');

      // If user presses on cutting board, start hold-to-chop!
      if (counter && counter.type === 'cutting_board') {
        holdTimer = setTimeout(() => {
          isChoppingHeld = true;
          const p = gameStateRef.current[localKey];
          p.rot = Math.atan2(counter.x - p.x, counter.z - p.z);
          p.isChopping = true;
          setIsHoldingChop(true);
        }, 180);
      }
    };

    const handleCanvasPointerUp = (e) => {
      if (holdTimer) {
        clearTimeout(holdTimer);
        holdTimer = null;
      }
      if (gameStateRef.current.isCountingDown) return;

      const localKey = gameModeRef.current === 'ONLINE' ? (isHostRef.current ? 'p1' : 'p2') : (gameModeRef.current === 'SOLO' ? activeSoloChefRef.current : 'p1');
      if (isChoppingHeld) {
        isChoppingHeld = false;
        gameStateRef.current[localKey].isChopping = false;
        setIsHoldingChop(false);
        return;
      }

      const elapsed = Date.now() - pointerDownTime;
      const distMoved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);

      // Quick TAP (< 320ms, < 15px travel) -> Tap to pick up / Drop / Interact
      if (elapsed < 320 && distMoved < 15) {
        const counter = getRaycastCounter(e.clientX, e.clientY);
        const p = gameStateRef.current[localKey];

        if (counter) {
          // Face counter and interact
          p.rot = Math.atan2(counter.x - p.x, counter.z - p.z);
          const d = Math.hypot(counter.x - p.x, counter.z - p.z);
          if (d <= 1.6) {
            handlePlayerAction(localKey, 'INTERACT');
          } else {
            // Walk to counter and interact
            const dirX = (counter.x - p.x) / d;
            const dirZ = (counter.z - p.z) / d;
            p.targetWalk = {
              x: counter.x - dirX * 0.85,
              z: counter.z - dirZ * 0.85,
              arrivalRot: p.rot,
              actionOnArrival: 'INTERACT'
            };
          }
        } else {
          // Clicked floor: Walk to floor point!
          const rect = renderer.domElement.getBoundingClientRect();
          mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
          raycaster.setFromCamera(mouse, camera);
          const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
          const planeHit = new THREE.Vector3();
          if (raycaster.ray.intersectPlane(ground, planeHit)) {
            p.targetWalk = { x: planeHit.x, z: planeHit.z };
          }
        }
      }
    };

    const handleCanvasPointerCancel = () => {
      if (holdTimer) clearTimeout(holdTimer);
      if (isChoppingHeld) {
        isChoppingHeld = false;
        const localKey = gameModeRef.current === 'ONLINE' ? (isHostRef.current ? 'p1' : 'p2') : (gameModeRef.current === 'SOLO' ? activeSoloChefRef.current : 'p1');
        gameStateRef.current[localKey].isChopping = false;
        setIsHoldingChop(false);
      }
    };

    renderer.domElement.addEventListener('pointerdown', handleCanvasPointerDown);
    renderer.domElement.addEventListener('pointerup', handleCanvasPointerUp);
    renderer.domElement.addEventListener('pointerleave', handleCanvasPointerCancel);
    renderer.domElement.addEventListener('pointercancel', handleCanvasPointerCancel);

    // ANIMATION & PHYSICS LOOP
    let animId;
    let clock = new THREE.Clock();
    let lastNetworkSync = 0;
    let lastOrderTick = 0;
    let lastPromptTick = 0;

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const delta = clock.getDelta();
      const time = clock.getElapsedTime();
      const state = gameStateRef.current;

      if (!state.isRunning) return;

      // 1. UPDATE TIMER & ORDERS (HOST ONLY or LOCAL/SOLO)
      if ((isHostRef.current || gameModeRef.current !== 'ONLINE') && !state.isCountingDown) {
        state.timeLeft -= delta;
        if (state.timeLeft <= 30) {
          setKitchenMusicTempo(1.22);
        } else {
          setKitchenMusicTempo(1.0);
        }
        if (state.timeLeft <= 0) {
          state.timeLeft = 0;
          endGameSession();
        }

        // Tick orders down
        let ordersChanged = false;
        state.orders.forEach((ord, idx) => {
          ord.timeLeft -= delta;
          if (ord.timeLeft <= 0) {
            // Order Expired! Penalty
            ordersChanged = true;
            state.score = Math.max(0, state.score - 30);
            state.ordersFailed += 1;
            playErrorSound();
            state.orders.splice(idx, 1);
            state.orderCooldown = 2.0; // Cooldown before replacing expired order
          }
        });

        // Add order if queue low AND cooldown elapsed (giving clear visual indication of order count reducing!)
        if (state.orderCooldown > 0) {
          state.orderCooldown -= delta;
        } else if (state.orders.length < 3) {
          state.orders.push(createNewOrder(selectedLevel.recipes));
          state.orderCooldown = 2.5; // Next order after 2.5s
          ordersChanged = true;
        }

        // Periodic state broadcast (every 1.2s or on changes)
        if (time - lastOrderTick > 1.2 || ordersChanged) {
          lastOrderTick = time;
          setTimeLeft(Math.ceil(state.timeLeft));
          setScore(state.score);
          setActiveOrders([...state.orders]);
          setOrdersFailed(state.ordersFailed);

          if (customerManagerRef.current && state.orders) {
            customerManagerRef.current.syncOrders(state.orders);
          }

          if (multiplayerRef.current && (isPeerConnectedRef.current || isPeerConnected || multiplayerRef.current.isConnected)) {
            multiplayerRef.current.send({
              type: 'ORDERS_SYNC',
              orders: state.orders,
              score: state.score,
              timeLeft: Math.ceil(state.timeLeft),
              combo: state.comboStreak
            });
          }
        }
      }

      // Check whether a candidate coordinate (x, z) collides with boundaries or counters
      const checkPositionBlocked = (pKey, x, z, r = 0.22) => {
        const halfW = selectedLevel.gridWidth / 2 - 0.45;
        const halfH = selectedLevel.gridHeight / 2 - 0.45;

        let minX = -halfW;
        let maxX = halfW;
        if (selectedLevel.theme === 'divided') {
          // Central pass counter column is at x = 0.0.
          if (pKey === 'p1') maxX = -0.42;
          if (pKey === 'p2') minX = 0.42;
        }

        // Room boundary walls
        if (x - r < minX || x + r > maxX || z - r < -halfH || z + r > halfH) {
          return true;
        }

        // Solid Counter AABB boxes (counters are 0.9 x 0.9 visuals with halfExtent 0.38)
        for (const c of Object.values(state.counters)) {
          const halfExtent = 0.38;
          const cx = Math.max(c.x - halfExtent, Math.min(x, c.x + halfExtent));
          const cz = Math.max(c.z - halfExtent, Math.min(z, c.z + halfExtent));
          const cdx = x - cx;
          const cdz = z - cz;
          if ((cdx * cdx + cdz * cdz) < (r * r)) {
            return true;
          }
        }
        return false;
      };

      // 2. PLAYER MOVEMENT & FUNNY CARTOON BOUNCY SLIDING COLLISION
      const movePlayer = (pKey, isLocalControl) => {
        const p = state[pKey];
        const k = state.keys;
        let dx = 0;
        let dz = 0;

        if (isLocalControl) {
          const js = state.joystick;
          if (js && js.active) {
            dx = js.x;
            dz = js.z;
          } else if (p.targetWalk) {
            const dist = Math.hypot(p.targetWalk.x - p.x, p.targetWalk.z - p.z);
            if (dist < 0.28) {
              if (p.targetWalk.actionOnArrival) {
                if (p.targetWalk.arrivalRot !== undefined) p.rot = p.targetWalk.arrivalRot;
                handlePlayerAction(pKey, p.targetWalk.actionOnArrival);
              }
              p.targetWalk = null;
            } else {
              dx = (p.targetWalk.x - p.x) / dist;
              dz = (p.targetWalk.z - p.z) / dist;
            }
          }

          if (!js?.active && !p.targetWalk) {
            if (gameModeRef.current === 'ONLINE') {
              // Local chef uses either WASD or Arrow keys seamlessly
              if (k.w || k.up) dz -= 1;
              if (k.s || k.down) dz += 1;
              if (k.a || k.left) dx -= 1;
              if (k.d || k.right) dx += 1;
            } else if (gameModeRef.current === 'SOLO') {
              if (k.w || k.up) dz -= 1;
              if (k.s || k.down) dz += 1;
              if (k.a || k.left) dx -= 1;
              if (k.d || k.right) dx += 1;
            } else if (pKey === 'p1') {
              if (k.w) dz -= 1;
              if (k.s) dz += 1;
              if (k.a) dx -= 1;
              if (k.d) dx += 1;
            } else if (pKey === 'p2') {
              if (k.up) dz -= 1;
              if (k.down) dz += 1;
              if (k.left) dx -= 1;
              if (k.right) dx += 1;
            }
          }

          if (state.isCountingDown) {
            dx = 0;
            dz = 0;
            p.targetWalk = null;
          }

          if (dx !== 0 || dz !== 0) {
            // Cancel targetWalk if player pressed physical directional keys
            if (!js?.active && p.targetWalk && (k.w || k.s || k.a || k.d || k.up || k.down || k.left || k.right)) {
              p.targetWalk = null;
            }

            const len = Math.hypot(dx, dz);
            const currentSpeed = 4.3; // Energetic cartoon scamper speed
            const stepX = (dx / len) * currentSpeed * delta;
            const stepZ = (dz / len) * currentSpeed * delta;
            const r = 0.22;

            // 1. Try moving diagonally
            if (!checkPositionBlocked(pKey, p.x + stepX, p.z + stepZ, r)) {
              p.x += stepX;
              p.z += stepZ;
            } else {
              // 2. Sliding: Try moving X alone
              let moved = false;
              if (!checkPositionBlocked(pKey, p.x + stepX, p.z, r)) {
                p.x += stepX;
                moved = true;
              }
              // 3. Sliding: Try moving Z alone
              if (!checkPositionBlocked(pKey, p.x, p.z + stepZ, r)) {
                p.z += stepZ;
                moved = true;
              }
              // 4. Slide out smoothly if wedged on corner
              if (!moved) {
                if (!checkPositionBlocked(pKey, p.x + stepX * 0.45, p.z + stepZ * 0.45, r * 0.72)) {
                  p.x += stepX * 0.45;
                  p.z += stepZ * 0.45;
                }
              }
            }

            // Smooth angular rotation towards moving direction
            const targetRot = Math.atan2(dx, dz);
            let diff = targetRot - p.rot;
            while (diff < -Math.PI) diff += Math.PI * 2;
            while (diff > Math.PI) diff -= Math.PI * 2;
            p.rot += diff * Math.min(1.0, delta * 24);
          }

          // Unstuck de-penetration pass: gently push out from any overlapping counter
          for (const c of Object.values(state.counters)) {
            const halfExtent = 0.38;
            const cx = Math.max(c.x - halfExtent, Math.min(p.x, c.x + halfExtent));
            const cz = Math.max(c.z - halfExtent, Math.min(p.z, c.z + halfExtent));
            const cdx = p.x - cx;
            const cdz = p.z - cz;
            const distSq = cdx * cdx + cdz * cdz;
            const r = 0.22;
            if (distSq < r * r && distSq > 0.00001) {
              const dist = Math.sqrt(distSq);
              const overlap = r - dist;
              p.x += (cdx / dist) * overlap;
              p.z += (cdz / dist) * overlap;
            }
          }
        } else {
          // Smooth remote player interpolation (lerp) for 60fps visuals
          if (p.targetX !== undefined && p.targetZ !== undefined) {
            const dist = Math.hypot(p.targetX - p.x, p.targetZ - p.z);
            if (dist > 3.0) {
              p.x = p.targetX;
              p.z = p.targetZ;
            } else {
              p.x = THREE.MathUtils.lerp(p.x, p.targetX, 0.35);
              p.z = THREE.MathUtils.lerp(p.z, p.targetZ, 0.35);
            }
            if (p.targetRot !== undefined) {
              p.rot = THREE.MathUtils.lerp(p.rot, p.targetRot, 0.35);
            }
          }
        }

        // Apply to 3D Meshes & Contact Shadows
        const mesh = pKey === 'p1' ? p1Mesh : p2Mesh;
        const shadow = pKey === 'p1' ? p1Shadow : p2Shadow;
        const holdingGroup = pKey === 'p1' ? p1HoldingGroup : p2HoldingGroup;

        mesh.position.x = p.x;
        mesh.position.z = p.z;
        mesh.rotation.y = THREE.MathUtils.lerp(mesh.rotation.y, p.rot, 0.28);

        shadow.position.x = p.x;
        shadow.position.z = p.z;

        const isMoving = isLocalControl 
          ? (dx !== 0 || dz !== 0) 
          : (p.targetX !== undefined && Math.hypot(p.targetX - p.x, p.targetZ - p.z) > 0.02);

        // ========================================================
        // HILARIOUS FUNNY OVERCOOKED CARTOON PHYSICS ANIMATIONS
        // ========================================================
        const walkFreq = 18;
        if (state.isCountingDown) {
          // Energetic pre-game cartoon ready bouncing
          mesh.position.y = Math.abs(Math.sin(time * 12)) * 0.10;
          const squash = Math.sin(time * 12);
          if (squash < 0) {
            mesh.scale.set(1.12, 0.88, 1.12);
          } else {
            mesh.scale.set(0.92, 1.12, 0.92);
          }
          mesh.rotation.x = THREE.MathUtils.lerp(mesh.rotation.x, 0, 0.25);
          mesh.rotation.z = Math.sin(time * 6) * 0.10;
          shadow.scale.setScalar(1.0 - (mesh.position.y / 0.10) * 0.25);
        } else if (isMoving) {
          // 1. High energetic cartoon hopping
          mesh.position.y = Math.abs(Math.sin(time * walkFreq)) * 0.12;

          // 2. Squash and stretch
          const squash = Math.sin(time * walkFreq);
          if (squash < 0) {
            // Landing squish
            mesh.scale.set(1.15, 0.85, 1.15);
          } else {
            // High jump stretch
            mesh.scale.set(0.88, 1.18, 0.88);
          }

          // 3. Funny leaning forward into the rush (Fall Guys / Overcooked scamper)
          mesh.rotation.x = THREE.MathUtils.lerp(mesh.rotation.x, 0.28, 0.25);

          // 4. Funny waddling side-to-side body roll
          mesh.rotation.z = Math.sin(time * (walkFreq / 2)) * 0.18;

          // 5. Contact shadow squashes and fades with jump height
          shadow.scale.setScalar(1.0 - (mesh.position.y / 0.12) * 0.25);
        } else {
          mesh.position.y = THREE.MathUtils.lerp(mesh.position.y, 0, 0.25);
          mesh.rotation.x = THREE.MathUtils.lerp(mesh.rotation.x, 0, 0.25);
          mesh.rotation.z = THREE.MathUtils.lerp(mesh.rotation.z, 0, 0.25);
          // Cute breathing idle
          mesh.scale.set(1.0, 1.0 + Math.sin(time * 3.5) * 0.03, 1.0);
          shadow.scale.setScalar(1.0);
        }

        // 6. Funny bouncy Chef Hat physics
        if (mesh.userData?.hat) {
          const hat = mesh.userData.hat;
          if (state.isCountingDown) {
            hat.rotation.z = -Math.sin(time * 6) * 0.18;
            hat.position.y = 0.42 + Math.abs(Math.sin(time * 12)) * 0.05;
            hat.scale.y = 1.0 + Math.sin(time * 12) * 0.12;
          } else if (isMoving) {
            hat.rotation.z = -Math.sin(time * (walkFreq / 2)) * 0.22;
            hat.rotation.x = -0.18; // Flops backwards in wind!
            hat.position.y = 0.42 + Math.abs(Math.sin(time * walkFreq)) * 0.05;
            hat.scale.y = 1.0 + Math.sin(time * walkFreq) * 0.14;
          } else if (p.isChopping) {
            // Hat vibrates wildly while chopping!
            hat.rotation.z = Math.sin(time * 36) * 0.15;
            hat.scale.y = 1.0 + Math.sin(time * 36) * 0.12;
            hat.position.y = 0.42 + Math.abs(Math.sin(time * 36)) * 0.04;
          } else {
            hat.rotation.z = THREE.MathUtils.lerp(hat.rotation.z, 0, 0.2);
            hat.rotation.x = THREE.MathUtils.lerp(hat.rotation.x, 0, 0.2);
            hat.position.y = THREE.MathUtils.lerp(hat.position.y, 0.42, 0.2);
            hat.scale.y = THREE.MathUtils.lerp(hat.scale.y, 1.0, 0.2);
          }
        }

        // 7. Holding Item Wiggle
        if (p.holding && holdingGroup) {
          if (isMoving) {
            holdingGroup.position.y = 0.72 + Math.abs(Math.sin(time * walkFreq)) * 0.06;
            holdingGroup.rotation.z = Math.sin(time * (walkFreq / 2)) * 0.12;
            holdingGroup.rotation.x = 0.1;
          } else {
            holdingGroup.position.y = 0.72 + Math.sin(time * 3.5) * 0.02;
            holdingGroup.rotation.z = 0;
            holdingGroup.rotation.x = 0;
          }
        }

        // 8. Chef Limbs Animation
        if (mesh.userData) {
          const { armL, armR, legL, legR } = mesh.userData;
          const isHolding = !!p.holding;
          const isChopping = p.isChopping;

          // Legs walk cycle
          if (legL && legR) {
            if (state.isCountingDown) {
              legL.rotation.x = Math.sin(time * 12) * 0.3;
              legR.rotation.x = -Math.sin(time * 12) * 0.3;
              legL.rotation.z = 0;
              legR.rotation.z = 0;
            } else if (isMoving) {
              legL.rotation.x = -Math.sin(time * walkFreq) * 0.85;
              legR.rotation.x = Math.sin(time * walkFreq) * 0.85;
              legL.rotation.z = Math.sin(time * walkFreq) * 0.14;
              legR.rotation.z = -Math.sin(time * walkFreq) * 0.14;
            } else {
              legL.rotation.x = THREE.MathUtils.lerp(legL.rotation.x, 0, 0.25);
              legR.rotation.x = THREE.MathUtils.lerp(legR.rotation.x, 0, 0.25);
              legL.rotation.z = THREE.MathUtils.lerp(legL.rotation.z, 0, 0.25);
              legR.rotation.z = THREE.MathUtils.lerp(legR.rotation.z, 0, 0.25);
            }
          }

          // Arms animation
          if (armL && armR) {
            if (state.isCountingDown) {
              // Cute ready pose: hands raised high in excitement!
              armL.rotation.x = -Math.PI / 1.7 + Math.sin(time * 12) * 0.25;
              armL.rotation.y = 0.22;
              armL.rotation.z = -0.28;
              armR.rotation.x = -Math.PI / 1.7 - Math.sin(time * 12) * 0.25;
              armR.rotation.y = -0.22;
              armR.rotation.z = 0.28;
            } else if (isChopping) {
              // Rapid, hilarious comic karate-chopping arms!
              armL.rotation.x = -Math.PI / 2.6 + Math.sin(time * 36) * 0.55;
              armL.rotation.y = 0.22;
              armL.rotation.z = -0.15;

              armR.rotation.x = -Math.PI / 2.6 - Math.sin(time * 36) * 0.55;
              armR.rotation.y = -0.22;
              armR.rotation.z = 0.15;
            } else if (isHolding) {
              // Both hands extended forward holding dish high with pride
              const holdBob = isMoving ? Math.sin(time * walkFreq) * 0.06 : 0;
              armL.rotation.x = -Math.PI / 2.2 + holdBob;
              armL.rotation.y = 0.32;
              armL.rotation.z = -0.12;

              armR.rotation.x = -Math.PI / 2.2 + holdBob;
              armR.rotation.y = -0.32;
              armR.rotation.z = 0.12;
            } else if (isMoving) {
              // Hilarious cartoon panic running arm flailing!
              armL.rotation.x = Math.sin(time * walkFreq) * 0.95;
              armL.rotation.y = 0;
              armL.rotation.z = -0.35 + Math.sin(time * walkFreq) * 0.25;

              armR.rotation.x = -Math.sin(time * walkFreq) * 0.95;
              armR.rotation.y = 0;
              armR.rotation.z = 0.35 - Math.sin(time * walkFreq) * 0.25;
            } else {
              // Relaxed idle arms
              armL.rotation.x = THREE.MathUtils.lerp(armL.rotation.x, 0, 0.2);
              armL.rotation.y = THREE.MathUtils.lerp(armL.rotation.y, 0, 0.2);
              armL.rotation.z = THREE.MathUtils.lerp(armL.rotation.z, 0, 0.2);

              armR.rotation.x = THREE.MathUtils.lerp(armR.rotation.x, 0, 0.2);
              armR.rotation.y = THREE.MathUtils.lerp(armR.rotation.y, 0, 0.2);
              armR.rotation.z = THREE.MathUtils.lerp(armR.rotation.z, 0, 0.2);
            }
          }
        }
      };

      // Determine who controls P1 & P2
      if (gameModeRef.current === 'ONLINE') {
        if (isHostRef.current) {
          movePlayer('p1', true);
          movePlayer('p2', false); // Received via WebRTC
        } else {
          movePlayer('p2', true);
          movePlayer('p1', false); // Received via WebRTC
        }
      } else if (gameModeRef.current === 'LOCAL') {
        movePlayer('p1', true);
        movePlayer('p2', true);
      } else {
        // SOLO MODE: player actively drives the selected chef (p1 or p2)
        movePlayer('p1', activeSoloChefRef.current === 'p1');
        movePlayer('p2', activeSoloChefRef.current === 'p2');
      }

      // Update Active Chef Ring in Solo Mode
      if (gameModeRef.current === 'SOLO' && activeRing) {
        const activePos = activeSoloChefRef.current === 'p1' ? state.p1 : state.p2;
        activeRing.visible = true;
        activeRing.position.x = activePos.x;
        activeRing.position.z = activePos.z;
        activeRing.scale.setScalar(1.0 + Math.sin(time * 6) * 0.08);
      } else if (activeRing) {
        activeRing.visible = false;
      }

      // 3. BROADCAST LOCAL POSITION OVER NETWORK (20Hz with delta thresholding)
      const canSendNetwork = gameModeRef.current === 'ONLINE' && 
        multiplayerRef.current && 
        (isPeerConnectedRef.current || multiplayerRef.current.isConnected);
      if (canSendNetwork) {
        if (time - lastNetworkSync > 0.05) {
          const localKey = isHostRef.current ? 'p1' : 'p2';
          const p = state[localKey];
          const hasMoved = Math.abs(p.x - (p.lastSentX ?? 999)) > 0.005 ||
                           Math.abs(p.z - (p.lastSentZ ?? 999)) > 0.005 ||
                           Math.abs(p.rot - (p.lastSentRot ?? 999)) > 0.02 ||
                           p.isChopping !== p.lastSentChopping ||
                           p.holding !== p.lastSentHolding ||
                           (time - (p.lastHeartbeat || 0) > 0.9);

          if (hasMoved) {
            lastNetworkSync = time;
            p.lastSentX = p.x;
            p.lastSentZ = p.z;
            p.lastSentRot = p.rot;
            p.lastSentChopping = p.isChopping;
            p.lastSentHolding = p.holding;
            p.lastHeartbeat = time;

            multiplayerRef.current.send({
              type: 'PLAYER_POS',
              playerKey: localKey,
              isHost: isHostRef.current,
              x: Number(p.x.toFixed(3)),
              z: Number(p.z.toFixed(3)),
              rot: Number(p.rot.toFixed(3)),
              isChopping: !!p.isChopping,
              holding: p.holding
            });
          }
        }
      }

      // 4. TICK CHOPPING PROGRESS
      ['p1', 'p2'].forEach(pKey => {
        const p = state[pKey];
        if (p.isChopping) {
          const facingCounter = getFacingCounter(pKey);
          if (facingCounter && facingCounter.type === 'cutting_board' && facingCounter.item) {
            // Animate knife
            if (facingCounter.mesh?.userData?.knifeMesh) {
              facingCounter.mesh.userData.knifeMesh.position.y = 0.95 + Math.abs(Math.sin(time * 18)) * 0.14;
            }

            facingCounter.chopProgress += delta * 0.45; // ~2.2 seconds to chop
            if (time % 0.28 < delta) playChopSound();

            if (facingCounter.chopProgress >= 1.0) {
              facingCounter.chopProgress = 1.0;
              // Transform item to chopped
              const rawType = facingCounter.item.type;
              if (rawType === 'tomato') facingCounter.item.type = 'tomato_chopped';
              else if (rawType === 'lettuce') facingCounter.item.type = 'lettuce_chopped';
              else if (rawType === 'meat') facingCounter.item.type = 'meat_chopped';
              else if (rawType === 'cheese') facingCounter.item.type = 'cheese_chopped';

              p.isChopping = false;
              playGrabSound();
              updateStationMeshVisuals(facingCounter.id);
              broadcastStationUpdate(facingCounter.id);
            } else {
              updateStationMeshVisuals(facingCounter.id);
            }
          } else {
            if (!isHoldingChopRef.current && !state.keys.f && !state.keys.k) {
              p.isChopping = false;
            }
          }
        }
      });

      // 5. TICK STOVE COOKING & BURNING (Accepts both raw meat and chopped patties)
      if (!state.isCountingDown) {
        Object.values(state.counters).forEach(c => {
          if (c.type === 'stove' && c.item && (c.item.type === 'meat' || c.item.type === 'meat_chopped' || c.item.type === 'meat_cooked')) {
            // Pan sizzle animation
            if (c.mesh?.userData?.panMesh) {
              c.mesh.userData.panMesh.position.x = Math.sin(time * 30) * 0.008;
            }

            c.cookProgress += delta * 0.14; // ~7 seconds to cook, 7 seconds to burn
            if (time % 0.35 < delta && c.cookProgress < 2.0) {
              playSizzleSound();
            }

            if (c.cookProgress >= 1.0 && (c.item.type === 'meat' || c.item.type === 'meat_chopped')) {
              // Perfectly Cooked Patty!
              c.item.type = 'meat_cooked';
              playGrabSound();
              updateStationMeshVisuals(c.id);
              broadcastStationUpdate(c.id);
            } else if (c.cookProgress >= 1.4 && c.cookProgress < 2.0) {
              // Burning warning!
              if (time % 0.6 < delta) playBurnWarningSound();
              updateStationMeshVisuals(c.id);
            } else if (c.cookProgress >= 2.0 && c.item.type === 'meat_cooked') {
              // Burned!
              c.item.type = 'meat_burned';
              state.burnedCount += 1;
              setFoodBurnedCount(state.burnedCount);
              state.score = Math.max(0, state.score - 15);
              setScore(state.score);
              playErrorSound();
              updateStationMeshVisuals(c.id);
              broadcastStationUpdate(c.id);
            } else {
              updateStationMeshVisuals(c.id);
            }
          }
        });
      }

      // 6. UPDATE 3D HELD ITEMS IN FRONT OF CHEF'S CHEST
      const updateHoldingGroup = (pKey, group) => {
        const item = state[pKey].holding;
        const currentTypeKey = item ? (item.isDish ? `dish_${item.recipeId}_${(item.ingredients || []).slice().sort().join('-')}` : item.type) : null;

        if (group.userData?.currentTypeKey !== currentTypeKey) {
          while (group.children.length > 0) {
            const child = group.children[0];
            child.traverse(c => {
              if (c.isMesh) {
                if (c.geometry) c.geometry.dispose();
                if (c.material) {
                  if (Array.isArray(c.material)) c.material.forEach(m => m.dispose());
                  else c.material.dispose();
                }
              }
            });
            group.remove(child);
          }
          group.userData.currentTypeKey = currentTypeKey;

          if (item) {
            let heldMesh = null;
            if (item.isDish) {
              heldMesh = createAssembledDishMesh(item.recipeId, item.ingredients);
            } else {
              heldMesh = createIngredientMesh(item.type);
            }
            heldMesh.scale.set(0.9, 0.9, 0.9);
            group.add(heldMesh);
          }
        }
      };

      updateHoldingGroup('p1', p1HoldingGroup);
      updateHoldingGroup('p2', p2HoldingGroup);

      // 7. DYNAMIC HUD ACTION PROMPT FOR FACING COUNTER
      if (time - lastPromptTick > 0.12) {
        lastPromptTick = time;
        const activeKey = gameMode === 'SOLO' ? activeSoloChefRef.current : (isHost ? 'p1' : 'p2');
        const facing = getFacingCounter(activeKey);
        const p = state[activeKey];
        let pText = null;

        if (facing) {
          if (facing.type.startsWith('crate_')) {
            const raw = facing.type.replace('crate_', '');
            pText = `Space: take ${raw}`;
          } else if (facing.type === 'plate_dispenser') {
            if (!p.holding) {
              pText = facing.item ? `Space: take the dish` : `Space: take a plate`;
            } else if (!p.holding.isDish && p.holding.type !== 'plate') {
              pText = `Space: put on a plate`;
            } else if (facing.item) {
              pText = `Space: put together`;
            } else {
              pText = null;
            }
          } else if (facing.type === 'trash') {
            pText = p.holding ? `Space: throw away` : null;
          } else if (facing.type === 'serving') {
            pText = (p.holding && p.holding.isDish) ? `Space: serve` : null;
          } else if (facing.type === 'stove') {
            if (!p.holding && facing.item) {
              pText = facing.item.type === 'meat_cooked' ? `Space: take the patty` : `Space: take from the pan`;
            } else if (p.holding && !facing.item) {
              pText = (p.holding.type === 'meat' || p.holding.type === 'meat_chopped') ? `Space: fry it` : null;
            } else if (p.holding && facing.item) {
              if (p.holding.type === 'plate' || p.holding.isDish) {
                pText = `Space: put the patty on the plate`;
              }
            }
          } else if (facing.type === 'cutting_board') {
            if (facing.item && !p.holding) {
              if (['tomato', 'lettuce', 'meat', 'cheese'].includes(facing.item.type)) {
                pText = `Hold F: chop, Space: pick up`;
              } else {
                pText = `Space: pick up`;
              }
            } else if (p.holding && !facing.item) {
              pText = `Space: put on the board`;
            } else if (p.holding && facing.item && (p.holding.type === 'plate' || p.holding.isDish)) {
              pText = `Space: put on the plate`;
            }
          } else {
            // Normal table counter
            if (!p.holding && facing.item) {
              pText = `Space: pick up`;
            } else if (p.holding && !facing.item) {
              pText = `Space: put down`;
            } else if (p.holding && facing.item) {
              pText = `Space: put together`;
            }
          }
        }
        setActionPrompt(pText);
      }

      if (stage.userData?.update) {
        stage.userData.update(delta, time);
      }

      // 8. UPDATE CUSTOMERS & DRIVE-THRU CARS
      if (customerManagerRef.current) {
        customerManagerRef.current.update(delta, time);
      }

      renderer.render(scene, camera);
    };

    animate();

    const handleResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      if (countdownTimerRef.current) {
        clearTimeout(countdownTimerRef.current);
        countdownTimerRef.current = null;
      }
      setCountdown(null);
      gameStateRef.current.isCountingDown = false;
      stopKitchenMusic();
      setKitchenMusicTempo(1.0);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animId);
      if (customerManagerRef.current) {
        customerManagerRef.current.dispose();
        customerManagerRef.current = null;
      }
      if (renderer.domElement) {
        renderer.domElement.removeEventListener('pointerdown', handleCanvasPointerDown);
        renderer.domElement.removeEventListener('pointerup', handleCanvasPointerUp);
        renderer.domElement.removeEventListener('pointerleave', handleCanvasPointerCancel);
        renderer.domElement.removeEventListener('pointercancel', handleCanvasPointerCancel);
        if (renderer.domElement.parentNode) {
          renderer.domElement.parentNode.removeChild(renderer.domElement);
        }
      }

      if (scene) {
        scene.traverse((obj) => {
          if (obj.geometry) obj.geometry.dispose();
          if (obj.material) {
            if (Array.isArray(obj.material)) {
              obj.material.forEach((m) => {
                if (m.map) m.map.dispose();
                m.dispose();
              });
            } else {
              if (obj.material.map) obj.material.map.dispose();
              obj.material.dispose();
            }
          }
        });
      }

      freeStudio();
      renderer.dispose();
    };
  }, [screen, selectedLevelId]);

  // =========================================================================
  // COUNTER INTERACTION & RECIPE ASSEMBLY LOGIC
  // =========================================================================

  const getFacingCounter = (pKey) => {
    const p = gameStateRef.current[pKey];
    const reach = 1.45;
    const fwdX = Math.sin(p.rot);
    const fwdZ = Math.cos(p.rot);
    const targetX = p.x + fwdX * 0.75;
    const targetZ = p.z + fwdZ * 0.75;

    let nearest = null;
    let minDist = reach;
    let fallback = null;
    let minFallbackDist = 1.35;

    Object.values(gameStateRef.current.counters).forEach(c => {
      const dRay = Math.hypot(targetX - c.x, targetZ - c.z);
      const dCenter = Math.hypot(p.x - c.x, p.z - c.z);
      const dirX = c.x - p.x;
      const dirZ = c.z - p.z;
      const dot = (dirX * fwdX + dirZ * fwdZ) / (dCenter || 1);

      // Facing ray has priority; proximity assist if facing generally towards counter
      const score = dot > 0.05 ? Math.min(dRay, dCenter * 0.85) : dRay;

      if (score < minDist) {
        minDist = score;
        nearest = c;
      }
      if (dCenter < minFallbackDist) {
        minFallbackDist = dCenter;
        fallback = c;
      }
    });

    return nearest || fallback;
  };

  const handlePlayerAction = (pKey, actionType) => {
    if (gameStateRef.current.isCountingDown) return;
    const p = gameStateRef.current[pKey];
    const counter = getFacingCounter(pKey);

    if (!counter) return;

    // A. INTERACT: PICK UP / DROP / COMBINE
    if (actionType === 'INTERACT') {
      // 1. INGREDIENT CRATES (Dispense infinite fresh ingredients)
      if (counter.type.startsWith('crate_')) {
        const rawType = counter.type.replace('crate_', '');
        if (!p.holding) {
          p.holding = { type: rawType, isDish: false };
          playGrabSound();
          broadcastPlayerPos();
          return;
        }
      }

      // 2. PLATE DISPENSER
      if (counter.type === 'plate_dispenser') {
        if (!p.holding) {
          // If someone placed a dish or item on top of the plate dispenser, pick it up!
          if (counter.item) {
            p.holding = counter.item;
            counter.item = null;
            counter.chopProgress = 0;
            counter.cookProgress = 0;
            playGrabSound();
            updateStationMeshVisuals(counter.id);
            broadcastStationUpdate(counter.id);
            broadcastPlayerPos();
            return;
          }
          // Otherwise dispense a fresh clean plate
          p.holding = { type: 'plate', isDish: false, ingredients: [] };
          playGrabSound();
          broadcastPlayerPos();
          return;
        } else {
          // Player is holding an item:
          // If counter.item is on the dispenser, try to combine!
          if (counter.item) {
            const assembled = tryCombineIngredients(p.holding, counter.item);
            if (assembled) {
              if (p.holding.type === 'plate' || p.holding.isDish) {
                p.holding = assembled;
                counter.item = null;
              } else {
                counter.item = assembled;
                p.holding = null;
              }
              playGrabSound();
              updateStationMeshVisuals(counter.id);
              broadcastStationUpdate(counter.id);
              broadcastPlayerPos();
              return;
            }
          }
          // If holding an unplated ingredient (like bun, patty, burger, salad):
          // Automatically plate it onto a fresh plate from the dispenser!
          if (!p.holding.isDish && p.holding.type !== 'plate') {
            const plated = tryCombineIngredients({ type: 'plate', isDish: false, ingredients: [] }, p.holding);
            if (plated) {
              p.holding = plated;
              playGrabSound();
              broadcastPlayerPos();
              return;
            }
          }
        }
      }

      // 3. TRASH CAN (Dispose of held item or clean plate)
      if (counter.type === 'trash') {
        if (p.holding) {
          p.holding = null;
          playGrabSound();
          broadcastPlayerPos();
          return;
        }
      }

      // 4. SERVING WINDOW (Submit order!)
      if (counter.type === 'serving') {
        if (p.holding && (p.holding.isDish || p.holding.type === 'plate')) {
          const served = submitOrderAtServing(pKey, p.holding);
          if (served) {
            p.holding = null;
            broadcastPlayerPos();
          }
          return;
        }
      }

      // 5. REGULAR COUNTERS / CUTTING BOARDS / STOVES
      // Case 5a: Player has nothing, Counter has an item -> Pick it up!
      if (!p.holding && counter.item) {
        p.holding = counter.item;
        counter.item = null;
        counter.chopProgress = 0;
        counter.cookProgress = 0;
        playGrabSound();
        updateStationMeshVisuals(counter.id);
        broadcastStationUpdate(counter.id);
        broadcastPlayerPos();
        return;
      }

      // Case 5b: Player has an item, Counter is empty -> Place item down!
      if (p.holding && !counter.item) {
        // Stove accepts raw meat, chopped patties, or cooked patties!
        if (counter.type === 'stove') {
          if (p.holding.type !== 'meat' && p.holding.type !== 'meat_chopped' && p.holding.type !== 'meat_cooked') {
            playErrorSound();
            return;
          }
        }

        counter.item = p.holding;
        counter.chopProgress = 0;
        counter.cookProgress = 0;
        p.holding = null;
        playGrabSound();
        updateStationMeshVisuals(counter.id);
        broadcastStationUpdate(counter.id);
        broadcastPlayerPos();
        return;
      }

      // Case 5c: RECIPE ASSEMBLY! Combining held item with counter item
      if (p.holding && counter.item) {
        const assembled = tryCombineIngredients(p.holding, counter.item);
        if (assembled) {
          // If player was holding a plate/dish (scooping from pan/board), keep the plated dish in hands!
          if (p.holding.type === 'plate' || p.holding.isDish) {
            p.holding = assembled;
            counter.item = null;
            counter.chopProgress = 0;
            counter.cookProgress = 0;
          } else {
            // Placing ingredient onto a counter plate or combining on table
            counter.item = assembled;
            p.holding = null;
          }
          playGrabSound();
          updateStationMeshVisuals(counter.id);
          broadcastStationUpdate(counter.id);
          broadcastPlayerPos();
          return;
        }
      }
    }
  };

  // Normalizes ingredient variations (e.g. raw meat/patty -> meat_cooked, cheese -> cheese_chopped)
  const normalizeIng = (t) => {
    if (t === 'meat' || t === 'meat_chopped') return 'meat_cooked';
    if (t === 'cheese') return 'cheese_chopped';
    if (t === 'tomato') return 'tomato_chopped';
    if (t === 'lettuce') return 'lettuce_chopped';
    return t;
  };

  // Combining items on plates or counters to form Burgers, Cheeseburgers, Salads
  const tryCombineIngredients = (held, onCounter) => {
    if (!held || !onCounter) return null;

    const t1 = held.type;
    const t2 = onCounter.type;

    // Helper to evaluate ingredients list and determine dish outcome
    const evaluateIngredients = (ingList) => {
      const ings = [...ingList];
      const hasBun = ings.includes('bun');
      const hasMeat = ings.includes('meat_cooked') || ings.includes('meat') || ings.includes('meat_chopped');
      const hasCheese = ings.includes('cheese_chopped') || ings.includes('cheese');
      const hasLettuce = ings.includes('lettuce_chopped') || ings.includes('lettuce');
      const hasTomato = ings.includes('tomato_chopped') || ings.includes('tomato');

      // 1. Cheeseburger (Bun + Meat + Cheese) - accepts tomato as well
      if (hasBun && hasMeat && hasCheese) {
        return {
          type: 'dish',
          isDish: true,
          recipeId: 'cheeseburger',
          name: 'Cheeseburger',
          ingredients: ['bun', 'meat_cooked', 'cheese_chopped', ...(hasTomato ? ['tomato_chopped'] : [])]
        };
      }

      // 2. Classic Burger (Bun + Meat)
      if (hasBun && hasMeat) {
        return {
          type: 'dish',
          isDish: true,
          recipeId: 'burger',
          name: 'Classic Burger',
          ingredients: ['bun', 'meat_cooked']
        };
      }

      // 3. Garden Salad (Lettuce + Tomato)
      if (hasLettuce && hasTomato) {
        return {
          type: 'dish',
          isDish: true,
          recipeId: 'salad',
          name: 'Garden Salad',
          ingredients: ['lettuce_chopped', 'tomato_chopped']
        };
      }

      // Partial dish in progress
      return {
        type: 'dish',
        isDish: true,
        recipeId: 'partial',
        name: 'Plated Ingredients',
        ingredients: ings.map(normalizeIng)
      };
    };

    // --- CASE A: Direct combination with existing Burger -> Upgrade to Cheeseburger! ---
    if (
      (held.recipeId === 'burger' && (t2 === 'cheese' || t2 === 'cheese_chopped')) ||
      (onCounter.recipeId === 'burger' && (t1 === 'cheese' || t1 === 'cheese_chopped'))
    ) {
      return {
        type: 'dish',
        isDish: true,
        recipeId: 'cheeseburger',
        name: 'Cheeseburger',
        ingredients: ['bun', 'meat_cooked', 'cheese_chopped']
      };
    }

    // --- CASE B: Combination with a Plate or Dish ---
    if (held.type === 'plate' || held.isDish || onCounter.type === 'plate' || onCounter.isDish) {
      const plateItem = (held.type === 'plate' || held.isDish) ? held : onCounter;
      const otherItem = (plateItem === held) ? onCounter : held;

      // Empty plate + already finished dish
      if (otherItem.type === 'plate' && plateItem.isDish) {
        return { ...plateItem };
      }
      if (plateItem.type === 'plate' && otherItem.isDish) {
        return { ...otherItem };
      }

      // Plate + ingredient
      const current = plateItem.ingredients ? [...plateItem.ingredients] : [];
      const newNorm = normalizeIng(otherItem.type);

      if (['bun', 'meat_cooked', 'cheese_chopped', 'lettuce_chopped', 'tomato_chopped'].includes(newNorm)) {
        if (!current.includes(newNorm)) {
          current.push(newNorm);
        }
        return evaluateIngredients(current);
      }
    }

    // --- CASE C: Direct combinations on counter without plate ---
    // 1. Bun + Meat -> Classic Burger
    if (
      (t1 === 'bun' && (t2 === 'meat_cooked' || t2 === 'meat' || t2 === 'meat_chopped')) ||
      ((t1 === 'meat_cooked' || t1 === 'meat' || t1 === 'meat_chopped') && t2 === 'bun')
    ) {
      return {
        type: 'dish',
        isDish: true,
        recipeId: 'burger',
        name: 'Classic Burger',
        ingredients: ['bun', 'meat_cooked']
      };
    }

    // 2. Bun + Cheese -> Partial Bun with Cheese
    if (
      (t1 === 'bun' && (t2 === 'cheese' || t2 === 'cheese_chopped')) ||
      ((t1 === 'cheese' || t1 === 'cheese_chopped') && t2 === 'bun')
    ) {
      return {
        type: 'dish',
        isDish: true,
        recipeId: 'partial',
        name: 'Bun with Cheese',
        ingredients: ['bun', 'cheese_chopped']
      };
    }

    // 3. Meat + Cheese -> Partial Cheesy Patty
    if (
      ((t1 === 'meat_cooked' || t1 === 'meat') && (t2 === 'cheese' || t2 === 'cheese_chopped')) ||
      ((t1 === 'cheese' || t1 === 'cheese_chopped') && (t2 === 'meat_cooked' || t2 === 'meat'))
    ) {
      return {
        type: 'dish',
        isDish: true,
        recipeId: 'partial',
        name: 'Cheesy Patty',
        ingredients: ['meat_cooked', 'cheese_chopped']
      };
    }

    // 4. Chopped Lettuce + Chopped Tomato -> Garden Salad
    if (
      ((t1 === 'lettuce_chopped' || t1 === 'lettuce') && (t2 === 'tomato_chopped' || t2 === 'tomato')) ||
      ((t1 === 'tomato_chopped' || t1 === 'tomato') && (t2 === 'lettuce_chopped' || t2 === 'lettuce'))
    ) {
      return {
        type: 'dish',
        isDish: true,
        recipeId: 'salad',
        name: 'Garden Salad',
        ingredients: ['lettuce_chopped', 'tomato_chopped']
      };
    }

    return null;
  };

  // Submit order at serving counter
  const submitOrderAtServing = (pKey, dish) => {
    const state = gameStateRef.current;
    if (!dish.isDish || dish.recipeId === 'partial') {
      // Empty plate or incomplete dish submitted!
      state.score = Math.max(0, state.score - 15);
      setScore(state.score);
      playErrorSound();
      triggerFloatingEmote(pKey, "Incomplete dish! Finish recipe first 🍳", "⚠️");
      return false;
    }

    // 1. Direct recipe match
    let orderIdx = state.orders.findIndex(ord => ord.recipeId === dish.recipeId);
    let bonusPoints = 0;

    // 2. Flexible recipe match:
    // Cheeseburger fulfills Burger order with +25 deluxe bonus!
    if (orderIdx === -1 && dish.recipeId === 'cheeseburger') {
      orderIdx = state.orders.findIndex(ord => ord.recipeId === 'burger');
      if (orderIdx !== -1) bonusPoints = 25;
    }
    // Classic Burger fulfills Cheeseburger if no standard burger order
    if (orderIdx === -1 && dish.recipeId === 'burger') {
      orderIdx = state.orders.findIndex(ord => ord.recipeId === 'cheeseburger');
    }

    // 3. Ingredient-based fallback
    if (orderIdx === -1 && Array.isArray(dish.ingredients)) {
      orderIdx = state.orders.findIndex(ord => {
        const recipeDef = RECIPES.find(r => r.id === ord.recipeId);
        if (!recipeDef) return false;
        return recipeDef.ingredients.every(req =>
          dish.ingredients.includes(req) ||
          (req === 'meat_cooked' && dish.ingredients.some(i => i.startsWith('meat')))
        );
      });
    }

    if (orderIdx !== -1) {
      // Correct Order Served!
      const matched = state.orders[orderIdx];
      const timeBonus = Math.round((matched.timeLeft / matched.timeTotal) * 40);
      const earnedPoints = matched.points + timeBonus + bonusPoints;

      state.score += earnedPoints;
      state.ordersServed += 1;
      state.comboStreak = (state.comboStreak || 0) + 1;

      setScore(state.score);
      setOrdersCompleted(state.ordersServed);
      setComboStreak(state.comboStreak);

      playOrderBellSound();
      confetti({ particleCount: 35, spread: 60, origin: { y: 0.25 } });

      if (customerManagerRef.current) {
        customerManagerRef.current.handleOrderServed(matched.recipeId, matched.orderId);
      }

      // Visually remove the order immediately so queue count visibly drops!
      state.orders.splice(orderIdx, 1);
      state.orderCooldown = 2.5; // Delay next incoming order by 2.5s so reduction is clearly seen!
      setActiveOrders([...state.orders]);

      if (customerManagerRef.current) {
        customerManagerRef.current.syncOrders(state.orders);
      }

      if (multiplayerRef.current && (isPeerConnectedRef.current || isPeerConnected || multiplayerRef.current.isConnected)) {
        multiplayerRef.current.send({
          type: 'ORDER_SUCCESS',
          score: state.score,
          ordersServed: state.ordersServed,
          recipeId: matched.recipeId,
          orderId: matched.orderId
        });
      }

      triggerFloatingEmote(pKey, `Order Served! +${earnedPoints} pts! ✨`, "⭐");
      return true;
    } else {
      // Recipe does not match current tickets!
      state.score = Math.max(0, state.score - 20);
      state.comboStreak = 0;
      setScore(state.score);
      setComboStreak(0);
      playErrorSound();
      triggerFloatingEmote(pKey, "Wrong Recipe! Check the ticket rack! ❌", "⚠️");

      if (multiplayerRef.current && (isPeerConnectedRef.current || isPeerConnected || multiplayerRef.current.isConnected)) {
        multiplayerRef.current.send({
          type: 'ORDER_PENALTY',
          score: state.score
        });
      }
      return false; // Keep dish in player's hands so work is not lost!
    }
  };

  const broadcastStationUpdate = (counterId) => {
    if (multiplayerRef.current && (isPeerConnectedRef.current || isPeerConnected || multiplayerRef.current.isConnected)) {
      const c = gameStateRef.current.counters[counterId];
      multiplayerRef.current.send({
        type: 'STATION_UPDATE',
        counterId,
        item: c.item,
        chopProgress: c.chopProgress,
        cookProgress: c.cookProgress
      });
    }
  };

  const broadcastPlayerPos = () => {
    if (multiplayerRef.current && (isPeerConnectedRef.current || isPeerConnected || multiplayerRef.current.isConnected)) {
      const localKey = (gameModeRef.current === 'ONLINE' && !isHostRef.current) ? 'p2' : 'p1';
      const p = gameStateRef.current[localKey];
      multiplayerRef.current.send({
        type: 'PLAYER_POS',
        playerKey: localKey,
        isHost: isHostRef.current,
        x: Number(p.x.toFixed(3)),
        z: Number(p.z.toFixed(3)),
        rot: Number(p.rot.toFixed(3)),
        isChopping: p.isChopping,
        holding: p.holding
      });
    }
  };

  const endGameSession = () => {
    if (countdownTimerRef.current) {
      clearTimeout(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    setCountdown(null);
    gameStateRef.current.isCountingDown = false;
    gameStateRef.current.isRunning = false;
    const finalScore = gameStateRef.current.score;
    const currentLvl = gameStateRef.current.level || selectedLevel;
    const earnedStars = finalScore >= currentLvl.targets.star3 ? 3 :
      finalScore >= currentLvl.targets.star2 ? 2 :
      finalScore >= currentLvl.targets.star1 ? 1 : 0;

    if (earnedStars >= 1) {
      const nextUnlocked = Math.max(unlockedLevelId, currentLvl.id + 1);
      setUnlockedLevelId(nextUnlocked);
      try {
        localStorage.setItem('lovi_overcooked_unlocked_level', String(nextUnlocked));
      } catch (e) {
        console.warn('Could not save unlocked level', e);
      }
      playLevelCompleteSound();
      confetti({ particleCount: 70, spread: 80, origin: { y: 0.3 } });
    }

    setLevelScores(prev => {
      const currentBest = prev[currentLvl.id] || { score: 0, stars: 0 };
      const updated = {
        ...prev,
        [currentLvl.id]: {
          score: Math.max(currentBest.score, finalScore),
          stars: Math.max(currentBest.stars, earnedStars)
        }
      };
      try {
        localStorage.setItem('lovi_overcooked_level_scores', JSON.stringify(updated));
      } catch (e) {
        console.warn('Could not save level scores', e);
      }
      return updated;
    });

    setScreen('RESULTS');
  };

  // Determine star rating based on level targets
  const getStarsEarned = () => {
    const currentLvl = gameStateRef.current.level || selectedLevel;
    if (score >= currentLvl.targets.star3) return 3;
    if (score >= currentLvl.targets.star2) return 2;
    if (score >= currentLvl.targets.star1) return 1;
    return 0;
  };

  // Staggered cartoon star pop sound effects on RESULTS screen
  useEffect(() => {
    if (screen === 'RESULTS') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      const currentLvl = gameStateRef.current.level || selectedLevel;
      const earned = score >= currentLvl.targets.star3 ? 3 :
        score >= currentLvl.targets.star2 ? 2 :
        score >= currentLvl.targets.star1 ? 1 : 0;

      const timers = [];
      if (earned >= 1) {
        timers.push(setTimeout(() => playStarPopSound(1), 220));
      }
      if (earned >= 2) {
        timers.push(setTimeout(() => {
          playStarPopSound(2);
          confetti({ particleCount: 35, spread: 60, origin: { y: 0.35, x: 0.5 } });
        }, 550));
      }
      if (earned >= 3) {
        timers.push(setTimeout(() => {
          playStarPopSound(3);
          confetti({ particleCount: 80, spread: 100, origin: { y: 0.3, x: 0.5 } });
        }, 900));
      }
      return () => {
        timers.forEach(clearTimeout);
      };
    }
  }, [screen, score]);

  return (
    <div className="page-container animate-fade-in" style={{ paddingBottom: '3rem', maxWidth: '1120px' }}>
      
      {/* =================================================================== */}
      {/* SCREEN 1: OVERCOOKED FOOD TRUCK DINER MENU                         */}
      {/* =================================================================== */}
      {screen === 'MENU' && (
        <OvercookedDinerMenu
          currentUser={currentUser}
          partner={partner}
          totalStars={totalStars}
          levelScores={levelScores}
          onSelectCampaign={() => setScreen('MAP')}
          onSelectArcadeMode={(mode) => {
            setGameMode(mode);
            if (mode === 'ONLINE') {
              startOnlineHost();
            } else {
              setScreen('MAP');
            }
          }}
          onOpenRecipes={() => setShowRecipesModal(true)}
          onBack={onBack}
        />
      )}

      {/* =================================================================== */}
      {/* SCREEN 1B: OVERCOOKED OVERWORLD LEVEL MAP                           */}
      {/* =================================================================== */}
      {screen === 'MAP' && (
        <OvercookedWorldMap
          selectedLevelId={selectedLevelId}
          unlockedLevelId={unlockedLevelId}
          levelScores={levelScores}
          totalStars={totalStars}
          gameMode={gameMode}
          currentUser={currentUser}
          partner={partner}
          onSelectLevel={(lvlId) => {
            setSelectedLevelId(lvlId);
            if (isHost && multiplayerRef.current && isPeerConnected) {
              multiplayerRef.current.send({
                type: 'LEVEL_CHANGE',
                levelId: lvlId
              });
            }
          }}
          onStartLevel={(lvlId) => {
            setSelectedLevelId(lvlId);
            if (gameMode === 'ONLINE') {
              startOnlineHost();
            } else if (gameMode === 'LOCAL') {
              startLocalCoop();
            } else {
              startSoloChef();
            }
          }}
          onBackToMenu={() => setScreen('MENU')}
          onChangeMode={(newMode) => setGameMode(newMode)}
        />
      )}

      {/* =================================================================== */}
      {/* =================================================================== */}
      {/* SCREEN 2: MULTIPLAYER LOBBY                                        */}
      {/* =================================================================== */}
      {screen === 'LOBBY' && (
        <OvercookedLobby
          roomId={roomId}
          isHost={isHost}
          isPeerConnected={isPeerConnected}
          connectionType={connectionType}
          peerLatency={peerLatency}
          currentUser={currentUser}
          partner={partner}
          partnerPlayerName={partnerPlayerName}
          selectedLevel={selectedLevel}
          copiedLink={copiedLink}
          onCopyLink={handleCopyLink}
          onLeaveLobby={() => setScreen('MENU')}
          p1Ready={p1Ready}
          p2Ready={p2Ready}
          onToggleReady={handleToggleReady}
          onStartGame={() => {
            if (!p1ReadyRef.current || !p2ReadyRef.current) {
              return; // To start, both users must press ready button!
            }
            if (isHost || !multiplayerRef.current) {
              startGameSession();
            } else {
              if (multiplayerRef.current) {
                multiplayerRef.current.send({
                  type: 'START_REQUEST',
                  senderName: currentUser?.name
                });
              }
              const coupleCode = getSharedCoupleRoomCode();
              const cleanId = coupleCode.replace(/[^A-Z0-9]/g, '');
              broadcastGameEvent(cleanId, 'overcooked', {
                type: 'START_REQUEST',
                senderId: currentUser?.id || currentUser?.uid,
                senderName: currentUser?.name
              });
            }
          }}
          onStartSoloPractice={() => {
            startSoloChef();
          }}
          gameMode={gameMode}
        />
      )}

      {/* =================================================================== */}
      {/* SCREEN 3: 3D KITCHEN GAMEPLAY                                      */}
      {/* =================================================================== */}
      {screen === 'GAME' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          
          {/* Orders, score and time in one strip */}
          <div className="kitchen-ui cook-hud" style={{ width: '100%' }}>
            <ul className="cook-tickets" aria-label="Orders">
              {activeOrders.map(ord => {
                const left = Math.max(0, Math.min(1, ord.timeLeft / ord.timeTotal));
                return (
                  <li key={ord.orderId} className={`cook-ticket ${left < 0.25 ? 'is-late' : ''}`} style={{ '--left': left }}>
                    <strong>{ord.name}</strong>
                    <span role="img" aria-label={ord.ingredients.map(x => INGREDIENT_NAMES[x] || x).join(', ')}>{ord.ingredients.map(x => TICKET_ICONS.find(([key]) => x.includes(key))?.[1] || '🥕').join('')}</span>
                    <i />
                  </li>
                );
              })}
            </ul>
            <div className="cook-score">
              <div className="cook-stars" role="img" aria-label={`${[1, 2, 3].filter(n => score >= selectedLevel.targets[`star${n}`]).length} of 3 stars`}>{[1, 2, 3].map(n => <Star key={n} size={18} className={score >= selectedLevel.targets[`star${n}`] ? 'is-won' : ''} />)}</div>
              <div><small>{comboStreak > 1 ? `${comboStreak} in a row` : 'Score'}</small><strong>{score}</strong></div>
              <div><small>Time</small><strong className={timeLeft < 30 ? 'is-late' : ''}>{Math.floor(timeLeft / 60)}:{Math.floor(timeLeft % 60).toString().padStart(2, '0')}</strong></div>
              <button type="button" className="plain-btn" aria-pressed={!isMusicMuted} aria-label="Kitchen music" onClick={() => setIsMusicMuted(toggleKitchenMusicMute())}>{isMusicMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}</button>
            </div>
          </div>

          {/* 3D Kitchen Canvas Viewport */}
          <div 
            style={{ 
              position: 'relative', 
              width: '100%', 
              height: 'clamp(380px, 62dvh, 640px)', 
              borderRadius: '20px', 
              overflow: 'hidden',
              boxShadow: '0 8px 30px rgba(0,0,0,0.15)',
              border: '2px solid var(--border-subtle)'
            }}
          >
            <div ref={mountRef} style={{ width: '100%', height: '100%' }} />

            {countdown !== null && <div className="cook-countdown" role="status"><span key={countdown}>{countdown === 'COOK!' ? 'Cook!' : countdown}</span></div>}

            {['p1', 'p2'].map(who => activeEmotes[who] && <div key={who} className={`cook-say is-${who}`}>{activeEmotes[who].text}</div>)}
            {kitchenChatLog.length > 0 && (
              <ul className="cook-log">
                {kitchenChatLog.slice(-3).map(msg => <li key={msg.id} className={`is-${msg.player}`}><strong>{(msg.player === 'p1') === isHost ? currentUser?.name : partner?.name}</strong> {msg.text}</li>)}
              </ul>
            )}

            {/* Left Controls: Solo Switch Chef & Responsive Virtual Joystick */}
            <div 
              style={{
                position: 'absolute',
                bottom: '14px',
                left: '14px',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.65rem',
                alignItems: 'flex-start',
                zIndex: 30
              }}
            >
              {/* Solo Mode: Switch Chef Button */}
              {gameModeRef.current === 'SOLO' && (
                <button type="button" onClick={toggleSoloChef} className="cook-switch"><RefreshCw size={16} /> Now {activeSoloChef === 'p1' ? currentUser?.name || 'cook 1' : partner?.name || 'cook 2'}</button>
              )}

              {/* Dynamic Virtual Joystick for Thumb & Mouse Navigation */}
              <div
                onPointerDown={(e) => {
                  e.preventDefault();
                  const target = e.currentTarget;
                  const rect = target.getBoundingClientRect();
                  const centerX = rect.left + rect.width / 2;
                  const centerY = rect.top + rect.height / 2;
                  const updateJoy = (clientX, clientY) => {
                    const dx = clientX - centerX;
                    const dy = clientY - centerY;
                    const dist = Math.hypot(dx, dy);
                    const maxR = 42;
                    const clampedDist = Math.min(dist, maxR);
                    const normX = dist > 0 ? (dx / dist) * (clampedDist / maxR) : 0;
                    const normZ = dist > 0 ? (dy / dist) * (clampedDist / maxR) : 0;
                    setJoyPos({ x: normX * clampedDist, y: normZ * clampedDist });
                    gameStateRef.current.joystick = { x: normX, z: normZ, active: true };
                  };
                  updateJoy(e.clientX, e.clientY);
                  const onMove = (me) => updateJoy(me.clientX, me.clientY);
                  const onEnd = () => {
                    setJoyPos({ x: 0, y: 0 });
                    gameStateRef.current.joystick = { x: 0, z: 0, active: false };
                    window.removeEventListener('pointermove', onMove);
                    window.removeEventListener('pointerup', onEnd);
                    window.removeEventListener('pointercancel', onEnd);
                  };
                  window.addEventListener('pointermove', onMove);
                  window.addEventListener('pointerup', onEnd);
                  window.addEventListener('pointercancel', onEnd);
                }}
                className="cook-stick"
                title="Drag to walk"
              >
                <i style={{ transform: `translate(${joyPos.x}px, ${joyPos.y}px)` }} />
              </div>
            </div>

            {/* Right Controls: Big Juicy Cartoon Action Buttons (Tap to pick up & Hold to Chop) */}
            <div style={{
              position: 'absolute',
              bottom: '16px',
              right: '16px',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              zIndex: 30
            }}>
              {/* Green Button: TAP TO PICK UP / DROP */}
              <button
                onPointerDown={(e) => {
                  e.preventDefault();
                  handlePlayerAction(getLocalChefKey(), 'INTERACT');
                }}
                className="cook-act"
              >
                <Hand size={24} /> Grab
              </button>

              {/* Red Button: HOLD TO CHOP */}
              <button
                onPointerDown={(e) => {
                  e.preventDefault();
                  startChopping();
                }}
                onPointerUp={(e) => {
                  e.preventDefault();
                  stopChopping();
                }}
                onPointerLeave={() => stopChopping()}
                onPointerCancel={() => stopChopping()}
                className={`cook-act is-chop ${isHoldingChop ? 'is-down' : ''}`}
              >
                <UtensilsCrossed size={24} /> Chop
              </button>
            </div>

            {actionPrompt && countdown === null && <div className="cook-prompt">{actionPrompt}</div>}
          </div>

          {gameMode === 'ONLINE' && (
            <div className="kitchen-ui cook-talk">
              {QUICK_CHAT_MESSAGES.map(m => <button key={m.id} type="button" onClick={() => sendQuickChat(m)}>{m.text}</button>)}
              <form onSubmit={handleCustomChatSubmit}>
                <input type="text" aria-label="Say something to your cook" placeholder="Or type it" value={customChatInput} onChange={e => setCustomChatInput(e.target.value)} maxLength={45} />
                <button type="submit" disabled={!customChatInput.trim()}>Say it</button>
              </form>
            </div>
          )}

          <div className="kitchen-ui cook-keys">
            <span>
              {gameMode === 'LOCAL'
                ? <>{currentUser?.name || 'Cook 1'}: <kbd>W A S D</kbd> move, <kbd>Space</kbd> grab, <kbd>F</kbd> chop. {partner?.name || 'Cook 2'}: <kbd>arrows</kbd>, <kbd>Enter</kbd>, <kbd>K</kbd></>
                : <><kbd>W A S D</kbd> move, <kbd>Space</kbd> grab, hold <kbd>F</kbd> to chop{gameMode === 'SOLO' && <>, <kbd>Tab</kbd> to swap cooks</>}</>}
            </span>
            <button type="button" className="plain-btn" onClick={() => endGameSession()}>End round</button>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* SCREEN 4: RESULTS & VICTORY                                        */}
      {/* =================================================================== */}
      {screen === 'RESULTS' && (() => {
        const stars = getStarsEarned();
        const next = KITCHEN_LEVELS.find(l => l.id === selectedLevelId + 1);
        const goal = [1, 2, 3].map(n => selectedLevel.targets[`star${n}`]).find(points => score < points);
        return (
          <div className="kitchen-ui cook-results">
            <div className="cook-stars" role="img" aria-label={`${stars} of 3 stars`}>{[1, 2, 3].map(n => <Star key={n} size={n === 2 ? 72 : 54} className={n <= stars ? 'is-won' : ''} />)}</div>
            <h1>{['Kitchen closed', 'You made it through', 'A good night', 'Not a plate out of place'][stars]}</h1>
            <p>{goal ? `${goal - score} more points for ${stars ? 'the next star' : 'your first star'}.` : 'All three stars. Nothing left to prove here.'}</p>
            <dl>
              <div><dt>Score</dt><dd>{score}</dd></div>
              <div><dt>Best</dt><dd>{Math.max(score, levelScores[selectedLevel.id]?.score || 0)}</dd></div>
              <div><dt>Orders served</dt><dd>{ordersCompleted}</dd></div>
              <div><dt>Burned</dt><dd>{foodBurnedCount}</dd></div>
            </dl>
            <div className="kitchen-actions">
              {stars > 0 && next && <button type="button" className="plain-btn is-main" onClick={() => startGameSession(null, next.id)}>Next kitchen <ChevronRight size={18} /></button>}
              <button type="button" className={`plain-btn ${stars > 0 && next ? '' : 'is-main'}`} onClick={() => startGameSession()}><RotateCcw size={16} /> Play again</button>
              <button type="button" className="plain-btn" onClick={() => setScreen('MAP')}>All kitchens</button>
              <button type="button" className="plain-btn" onClick={() => setScreen('MENU')}>Menu</button>
            </div>
          </div>
        );
      })()}

      <dialog ref={recipesRef} className="kitchen-ui cook-book" aria-labelledby="cook-book-title" onClose={() => setShowRecipesModal(false)} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
        <div className="kitchen-bar"><h2 id="cook-book-title">Recipes</h2><button type="button" className="plain-btn" onClick={() => setShowRecipesModal(false)}>Close</button></div>
        {[
          ['Garden Salad', 100, ['Chop the lettuce', 'Chop the tomato', 'Put both on a plate and serve']],
          ['Classic Burger', 120, ['Chop the meat', 'Fry it until brown, then take it off before it burns', 'Plate it with a bun and serve']],
          ['Cheeseburger', 160, ['Chop and fry the meat', 'Chop the cheese and the tomato', 'Plate everything with a bun and serve']]
        ].map(([name, points, steps]) => <section key={name}><h3>{name} <small>{points} points</small></h3><ol>{steps.map(step => <li key={step}>{step}</li>)}</ol></section>)}
      </dialog>
    </div>
  );
}
