import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import * as THREE from 'three';
import { softBox, softRound, softBall, plankWood, plasterGrain } from '../utils/shapes3D';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CSS3DRenderer, CSS3DObject } from 'three/examples/jsm/renderers/CSS3DRenderer.js';
import { useApp } from '../context/AppContext';

import { buildAvatarModel } from '../components/RiggedGLBCharacter';
import { Heart, Hand, ArrowUp, ArrowDown, ArrowLeft, ArrowRight, Home, Sliders, Compass, MapPin, Coffee, Eye, Volume2, X, ChevronLeft, ChevronRight, Plus, Tv, RotateCw, Trash2, Shirt, Undo2, Move, Music, Sofa, HandHeart, PartyPopper, Send } from 'lucide-react';
import { MiniPlayer } from '../components/SongPlayer';
import { play, startHere, stop, useMusic, getQueue, getSong, getPlaybackTime, getDuration, wantsMotion, isPlaying as isMusicOn } from '../utils/musicPlayer';
import { playPopSound, playCelebrateSound, playDoorTransitionSound, playAlienClawSound, playTVClickSound } from '../utils/soundEffects';
import { 
  broadcastLiveEvent, 
  subscribeToLiveEvents,
  broadcastVirtualWorldMovement,
  subscribeToVirtualWorldMovement
} from '../services/supabase';
import { getSavedYouTubeState, saveYouTubeState, extractYouTubeId, getNextAlgorithmicVideo, recordWatchHistory, getWatchHistory } from '../utils/youtubeSyncService';
import {
  createZzzTextures,
  spawnZzzParticle,
  spawnZzzBurst,
  updateFloatingZzz,
  disposeFloatingZzz
} from '../utils/sleepZzz3D';
import { getDSTAwareOffset, formatPersonTime, getPersonLocalHour } from '../utils/worldCities';
import {
  createToyStoryCloudsTexture,
  createWoodyPosterTexture,
  createAlien3D,
  createAndyBed3D,
  createAndyDresser3D,
  createWainscotingPanels,
  createBedroomDoor3D,
  createTheClaw3D,
  createPizzaPlanetRocket3D,
  createRoundAndyRug3D
} from '../utils/toyStoryProps3D';
import { 
  createDumbbell, 
  createGymMat, 
  createWaterBottle, 
  createLaptopModel, 
  createStudyMaterials, 
  createHandPen, 
  createHeadphones,
  createStudyDesk,
  createStudyChair,
  createArmchair,
  createSmallSideTable
} from '../utils/activityProps3D';
import { ROOM_ACTIVITIES } from '../context/AppContext';
import { getEffectiveActivity, getActivityInfo } from '../utils/activityHelper';
import { getServerTime } from '../utils/serverTime';
import TVPanel from '../components/TVPanel';
import RoomCustomizerModal, { furnitureName } from '../components/RoomCustomizerModal';
import { createCustomDecorationMesh, getDecorationCollider } from '../utils/roomDecorations3D';
import { changeClothes, limpOf, paceOf, spring } from '../utils/limp';
import { CHAR_RADIUS, resolveCollisions, seatsOf } from '../utils/roomPhysics';
import { FACING, HOLDING, checkSpot, chooseSeat, createLife, createThings, isSamePlace, readAction, spotsFor } from '../utils/roomLife';
import { chestOf, keepCupLevel, poseBody } from '../utils/roomPose';
import { poseActivity } from '../utils/activityPose';
import { createSofa3D, createCoffeeTable3D, createBed3D, createSleeperQuilt3D, createCredenza3D, createBonsai3D, createFireplace3D, createRug3D, createCeilingLamp3D, createMug, createBall3D, createPillow3D } from '../utils/furniture3D';
import { cornersOf, fixedFurniture, isBlocked, putItem, settle, turned } from '../utils/roomLayout';

// Camera POV Presets with smooth transitions and target frames
const CAMERA_POVS = [
  {
    id: 'iso',
    label: 'Isometric',
    icon: '📐',
    desc: 'Cozy elevated diagonal overview',
    pos: [6.8, 7.8, 8.2],
    target: [0, 0.8, 0]
  },
  {
    id: 'fpv',
    label: 'First Person',
    icon: '👀',
    desc: 'Walk & look through your own eyes',
    pos: [0, 1.25, 0],
    target: [0, 1.25, -1]
  },
  {
    id: 'face',
    label: 'Face to Face',
    icon: '👁️',
    desc: 'Eye-level front view facing you',
    pos: [0, 1.35, 3.25],
    target: [0, 0.9, 0]
  },
  {
    id: 'focus_user',
    label: 'Focus Me',
    icon: '👤',
    desc: 'Close-up framing your station',
    pos: [-1.4, 1.45, 2.1],
    target: [-0.85, 0.85, 0.5]
  },
  {
    id: 'focus_partner',
    label: 'Focus Partner',
    icon: '💖',
    desc: 'Close-up framing partner station',
    pos: [1.4, 1.45, 2.1],
    target: [0.85, 0.85, 0.5]
  },
  {
    id: 'top',
    label: 'Top-Down',
    icon: '🗺️',
    desc: 'Floor plan overview',
    pos: [0.01, 10.2, 0.01],
    target: [0, 0, 0]
  }
];

// Room Place Presets (Theme Rooms for Shared Room & Couples Haven)
const NO_FURNITURE = [];

const PLACE_PRESETS = [
  {
    id: 'toystory_andy',
    name: "Andy's Cloud Room (Toy Story)",
    desc: "Andy's iconic blue sky cloud wallpaper, Woody poster, cowboy spindle bed & 'You've Got a Friend in Me' music!",
    icon: '🧸',
    badge: 'Special Edition',
    config: {
      placeId: 'toystory_andy',
      placeName: "Andy's Cloud Room (Toy Story)",
      wallColor: '#5EA7DF',
      floorColor: '#C68B59',
      sofaColor: '#D97706',
      rugColor: '#FEF3C7',
      hasFairyLights: false,
      hasFireplace: false,
      plantType: 'cactus',
      hasPictureFrame: true,
      frameArt: 'photo',
      isToyStory: true,
      toyStorySubTheme: 'andy',
    }
  },
  {
    id: 'toystory_alien',
    name: 'Pizza Planet Arcade (Alien Edition)',
    desc: 'Cosmic glowing arcade stars, The Claw spotlight, 3-eyed Alien friends & "You\'ve Got a Friend in Me" music!',
    icon: '🛸',
    badge: 'Special Edition',
    config: {
      placeId: 'toystory_alien',
      placeName: 'Pizza Planet Arcade',
      wallColor: '#18103A',
      floorColor: '#2D1B4E',
      sofaColor: '#10B981',
      rugColor: '#312E81',
      hasFairyLights: true,
      hasFireplace: false,
      plantType: 'alien_antenna',
      hasPictureFrame: true,
      frameArt: 'constellation',
      isToyStory: true,
      toyStorySubTheme: 'alien',
    }
  },
  {
    id: 'cabin',
    name: 'Vancouver Pine Cabin',
    desc: 'Rustic timber warmth, stone fireplace, and misty mountain pine forest.',
    icon: '🌲',
    config: {
      placeId: 'cabin',
      placeName: 'Vancouver Pine Cabin',
      wallColor: '#C9A683',
      floorColor: '#BCA084',
      sofaColor: '#CE7E60',
      rugColor: '#F2ECE2',
      hasFairyLights: false,
      hasFireplace: true,
      plantType: 'monstera',
      hasPictureFrame: true,
      frameArt: 'photo',
      isToyStory: false,
    }
  },
  {
    id: 'tokyo',
    name: 'Tokyo Tatami Loft',
    desc: 'Japanese minimalist calm, woven tatami, and flowering cherry bonsai.',
    icon: '🌸',
    config: {
      placeId: 'tokyo',
      placeName: 'Tokyo Tatami Loft',
      wallColor: '#EDE7DF',
      floorColor: '#DDD4B4',
      sofaColor: '#9CB094',
      rugColor: '#E8E1D5',
      hasFairyLights: false,
      hasFireplace: false,
      plantType: 'bonsai',
      hasPictureFrame: true,
      frameArt: 'botanical',
      isToyStory: false,
    }
  },
  {
    id: 'paris',
    name: 'Parisian Balcony Studio',
    desc: 'Soft French linen, lavender blooms, and romantic city evening glow.',
    icon: '✨',
    config: {
      placeId: 'paris',
      placeName: 'Parisian Balcony Studio',
      wallColor: '#F5EFE6',
      floorColor: '#EAD8C2',
      sofaColor: '#34445C',
      rugColor: '#EAE0D5',
      hasFairyLights: true,
      hasFireplace: false,
      plantType: 'lavender',
      hasPictureFrame: true,
      frameArt: 'photo',
      isToyStory: false,
    }
  },
  {
    id: 'greenhouse',
    name: 'Starlit Greenhouse',
    desc: 'Deep midnight starlight, glowing fairy string lights, and lush tropical greenery.',
    icon: '🌙',
    config: {
      placeId: 'greenhouse',
      placeName: 'Starlit Greenhouse',
      wallColor: '#232B36',
      floorColor: '#C6CBD0',
      sofaColor: '#F2EBE0',
      rugColor: '#3D4A59',
      hasFairyLights: true,
      hasFireplace: true,
      plantType: 'monstera',
      hasPictureFrame: true,
      frameArt: 'constellation',
      isToyStory: false,
    }
  },
  {
    id: 'santorini',
    name: 'Santorini Cliff Villa',
    desc: 'Sunlit whitewashed stone, Aegean azure blue, and bougainvillea blossoms.',
    icon: '🏛️',
    config: {
      placeId: 'santorini',
      placeName: 'Santorini Cliff Villa',
      wallColor: '#FAFAFA',
      floorColor: '#E5DACB',
      sofaColor: '#2B5876',
      rugColor: '#EDF2F4',
      hasFairyLights: true,
      hasFireplace: false,
      plantType: 'bougainvillea',
      hasPictureFrame: true,
      frameArt: 'photo',
      isToyStory: false,
    }
  },
  {
    id: 'kyoto',
    name: 'Kyoto Machiya Teahouse',
    desc: 'Cedar lattice wood, bamboo tatami flooring, and peaceful zen stone harmony.',
    icon: '🍵',
    config: {
      placeId: 'kyoto',
      placeName: 'Kyoto Machiya Teahouse',
      wallColor: '#DFD5C6',
      floorColor: '#CBB89D',
      sofaColor: '#7A8B7B',
      rugColor: '#D8CCA3',
      hasFairyLights: false,
      hasFireplace: false,
      plantType: 'bonsai',
      hasPictureFrame: true,
      frameArt: 'botanical',
      isToyStory: false,
    }
  }
];

// Calculate local time condition based on timezone offset
function getTimeCondition(offsetHours, person = null) {
  const now = getServerTime();
  let hour, formattedTime;
  if (person) {
    hour = Math.floor(getPersonLocalHour(person, now));
    formattedTime = formatPersonTime(person, now);
  } else {
    const effectiveOffset = typeof offsetHours === 'number' ? offsetHours : 0;
    const utc = now.getTime() + (now.getTimezoneOffset() * 60000);
    const targetDate = new Date(utc + (3600000 * effectiveOffset));
    hour = targetDate.getUTCHours();
    formattedTime = targetDate.toLocaleTimeString([], { timeZone: 'UTC', hour: '2-digit', minute: '2-digit' });
  }

  let phase = 'morning';
  let isSleeping = false;
  let label = 'Morning';

  if (hour >= 5 && hour < 12) {
    phase = 'morning';
    label = 'Morning';
  } else if (hour >= 12 && hour < 17) {
    phase = 'afternoon';
    label = 'Afternoon';
  } else if (hour >= 17 && hour < 21) {
    phase = 'evening';
    label = 'Evening';
  } else {
    // Night: 9:00 PM to 4:59 AM (Partner is sleeping!)
    phase = 'night';
    isSleeping = true;
    label = 'Night';
  }

  return { hour, phase, isSleeping, label, formattedTime };
}

// Generate dynamic outside window scenery texture matching the place and time
function createWindowTexture(placeId = 'cabin', timeOfDay = 'sunset') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 360;
  const ctx = canvas.getContext('2d');

  // 1. Sky Gradient based on time of day
  const grad = ctx.createLinearGradient(0, 0, 0, 260);
  if (timeOfDay === 'night') {
    grad.addColorStop(0, '#09101E');
    grad.addColorStop(0.65, '#16233B');
    grad.addColorStop(1, '#25354F');
  } else if (timeOfDay === 'evening') {
    grad.addColorStop(0, '#E07A5F');
    grad.addColorStop(0.4, '#F4A261');
    grad.addColorStop(0.75, '#E9C46A');
    grad.addColorStop(1, '#F3E9D2');
  } else if (timeOfDay === 'morning') {
    grad.addColorStop(0, '#8ECAE6');
    grad.addColorStop(0.5, '#F1FAEE');
    grad.addColorStop(1, '#FFE3E0');
  } else {
    // afternoon
    grad.addColorStop(0, '#64B5F6');
    grad.addColorStop(0.6, '#BBDEFB');
    grad.addColorStop(1, '#E3F2FD');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 360);

  // 2. Stars / Sun / Moon
  if (timeOfDay === 'night') {
    ctx.fillStyle = '#FFFFFF';
    const stars = [
      [30, 40, 1.5], [60, 80, 1], [110, 30, 2], [160, 60, 1.5], [200, 35, 1],
      [45, 120, 1], [140, 100, 1.2], [220, 90, 1.5], [90, 70, 1]
    ];
    stars.forEach(([x, y, r]) => {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    });
    // Crescent Moon
    ctx.fillStyle = '#FFF8E7';
    ctx.beginPath();
    ctx.arc(190, 55, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#16233B';
    ctx.beginPath();
    ctx.arc(196, 52, 14, 0, Math.PI * 2);
    ctx.fill();
  } else if (timeOfDay === 'evening') {
    // Setting Sun
    ctx.fillStyle = '#FFF275';
    ctx.beginPath();
    ctx.arc(128, 170, 22, 0, Math.PI * 2);
    ctx.fill();
  } else if (timeOfDay === 'morning') {
    // Morning rising sun
    ctx.fillStyle = '#FFE082';
    ctx.beginPath();
    ctx.arc(75, 120, 20, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Clear midday sun
    ctx.fillStyle = '#FFF9A6';
    ctx.beginPath();
    ctx.arc(60, 55, 22, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Place Specific Silhouette Scenery
  if (placeId === 'tokyo') {
    // Mt Fuji cone silhouette
    ctx.fillStyle = timeOfDay === 'night' ? '#1D2736' : timeOfDay === 'evening' ? '#8A5A65' : '#8FA4B5';
    ctx.beginPath();
    ctx.moveTo(35, 260);
    ctx.lineTo(128, 135);
    ctx.lineTo(220, 260);
    ctx.closePath();
    ctx.fill();
    // Fuji snow cap
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(102, 170);
    ctx.lineTo(128, 135);
    ctx.lineTo(154, 170);
    ctx.lineTo(142, 176);
    ctx.lineTo(128, 170);
    ctx.lineTo(114, 176);
    ctx.closePath();
    ctx.fill();
    // Tokyo skyline silhouettes
    ctx.fillStyle = timeOfDay === 'night' ? '#101622' : timeOfDay === 'evening' ? '#5E414D' : '#5C715E';
    ctx.fillRect(20, 210, 30, 150);
    ctx.fillRect(70, 230, 25, 130);
    ctx.fillRect(170, 220, 35, 140);
  } else if (placeId === 'paris') {
    ctx.fillStyle = timeOfDay === 'night' ? '#141E28' : timeOfDay === 'evening' ? '#7A5C61' : '#738290';
    // Eiffel Tower spire
    ctx.beginPath();
    ctx.moveTo(124, 260);
    ctx.lineTo(127, 130);
    ctx.lineTo(129, 130);
    ctx.lineTo(132, 260);
    ctx.fill();
    // Mansard roofs
    ctx.fillRect(10, 220, 60, 140);
    ctx.fillRect(80, 235, 80, 125);
    ctx.fillRect(175, 215, 75, 145);
  } else if (placeId === 'santorini') {
    ctx.fillStyle = timeOfDay === 'night' ? '#0C182A' : '#1D4E89';
    ctx.fillRect(0, 200, 256, 160);
    ctx.fillStyle = '#F5F5F5';
    ctx.fillRect(120, 185, 80, 75);
    ctx.fillStyle = '#0077B6';
    ctx.beginPath();
    ctx.arc(160, 185, 26, Math.PI, 0);
    ctx.fill();
  } else if (placeId === 'kyoto') {
    ctx.fillStyle = timeOfDay === 'night' ? '#121A15' : timeOfDay === 'evening' ? '#524136' : '#475B46';
    ctx.beginPath();
    ctx.moveTo(50, 220);
    ctx.lineTo(128, 170);
    ctx.lineTo(206, 220);
    ctx.lineTo(190, 230);
    ctx.lineTo(66, 230);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(90, 230, 76, 130);
    ctx.lineWidth = 4;
    ctx.strokeStyle = ctx.fillStyle;
    ctx.beginPath();
    ctx.moveTo(220, 360); ctx.lineTo(225, 150);
    ctx.moveTo(238, 360); ctx.lineTo(242, 170);
    ctx.stroke();
  } else {
    // Cabin: Pine trees & mountain ridges
    ctx.fillStyle = timeOfDay === 'night' ? '#1A2938' : timeOfDay === 'evening' ? '#685044' : '#6A8E72';
    ctx.beginPath();
    ctx.moveTo(0, 240);
    ctx.lineTo(90, 170);
    ctx.lineTo(180, 220);
    ctx.lineTo(256, 180);
    ctx.lineTo(256, 360);
    ctx.lineTo(0, 360);
    ctx.closePath();
    ctx.fill();

    const drawPine = (px, py, h, w) => {
      ctx.beginPath();
      ctx.moveTo(px, py - h);
      ctx.lineTo(px + w / 2, py);
      ctx.lineTo(px - w / 2, py);
      ctx.closePath();
      ctx.fill();
    };
    ctx.fillStyle = timeOfDay === 'night' ? '#0F1A1E' : timeOfDay === 'evening' ? '#3F3029' : '#3E5C43';
    drawPine(40, 270, 75, 45);
    drawPine(85, 290, 60, 38);
    drawPine(150, 280, 80, 50);
    drawPine(215, 275, 70, 42);
  }

  // 4. Arched window frame mullions
  ctx.strokeStyle = '#5A4634';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 248, 352);
  ctx.beginPath();
  ctx.moveTo(128, 4);
  ctx.lineTo(128, 356);
  ctx.moveTo(4, 180);
  ctx.lineTo(252, 180);
  ctx.stroke();

  return new THREE.CanvasTexture(canvas);
}

// Generate dynamic picture frame canvas texture
function createFrameTexture(frameArt = 'photo', partnerName = 'Sam', userName = 'Alex') {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#FBF8F3';
  ctx.fillRect(0, 0, 128, 160);
  ctx.strokeStyle = '#E0D8CB';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 120, 152);

  if (frameArt === 'constellation') {
    ctx.fillStyle = '#1B263B';
    ctx.fillRect(8, 8, 112, 115);
    ctx.fillStyle = '#FFFFFF';
    const stars = [[24, 25], [45, 60], [80, 40], [100, 80], [60, 100]];
    stars.forEach(([x, y]) => {
      ctx.beginPath();
      ctx.arc(x, y, 2, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(24, 25); ctx.lineTo(45, 60); ctx.lineTo(80, 40); ctx.lineTo(100, 80);
    ctx.stroke();
  } else if (frameArt === 'botanical') {
    ctx.fillStyle = '#E8EFE6';
    ctx.fillRect(8, 8, 112, 115);
    ctx.fillStyle = '#4E6E58';
    ctx.font = '36px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🌿', 64, 75);
  } else if (frameArt === 'heart') {
    ctx.fillStyle = '#F7ECE8';
    ctx.fillRect(8, 8, 112, 115);
    ctx.fillStyle = '#C25A55';
    ctx.font = '42px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('❤️', 64, 75);
  } else {
    ctx.fillStyle = '#EFE9DE';
    ctx.fillRect(8, 8, 112, 115);
    ctx.font = '32px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('👩‍❤️‍👨', 64, 65);
    ctx.font = 'bold 9px sans-serif';
    ctx.fillStyle = '#292E28';
    ctx.fillText(`${userName} & ${partnerName}`, 64, 95);
  }

  return new THREE.CanvasTexture(canvas);
}

// Create dynamic cute 3D ceramic teacup with steam for "Share warm tea" action
function createTeacupModel() {
  const teaGroup = new THREE.Group();

  // Ceramic Cup Body
  const cupGeo = softRound(0.09, 0.065, 0.12, 16);
  const cupMat = new THREE.MeshStandardMaterial({
    color: 0xFDFBF7,
    roughness: 0.35,
    metalness: 0.05,
  });
  const cup = new THREE.Mesh(cupGeo, cupMat);
  cup.position.y = 0.06;
  cup.castShadow = true;
  teaGroup.add(cup);

  // Matcha / Tea Liquid Surface
  const liquidGeo = new THREE.CircleGeometry(0.082, 16);
  const liquidMat = new THREE.MeshStandardMaterial({
    color: 0x7E9A68,
    roughness: 0.25,
  });
  const liquid = new THREE.Mesh(liquidGeo, liquidMat);
  liquid.rotation.x = -Math.PI / 2;
  liquid.position.y = 0.116;
  teaGroup.add(liquid);

  // Cup Handle
  const handleGeo = new THREE.TorusGeometry(0.038, 0.012, 8, 12, Math.PI);
  const handle = new THREE.Mesh(handleGeo, cupMat);
  handle.position.set(0.088, 0.06, 0);
  handle.rotation.z = -Math.PI / 2;
  teaGroup.add(handle);

  // Steam particle group
  const steamGroup = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const steamGeo = softBall(0.022 + i * 0.008, 8, 8);
    const steamMat = new THREE.MeshBasicMaterial({
      color: 0xFFFFFF,
      transparent: true,
      opacity: 0.55,
    });
    const steamPuff = new THREE.Mesh(steamGeo, steamMat);
    steamPuff.position.set((Math.random() - 0.5) * 0.04, 0.14 + i * 0.06, (Math.random() - 0.5) * 0.04);
    steamPuff.userData = { initialY: 0.14 + i * 0.06, phase: i * 1.5 };
    steamGroup.add(steamPuff);
  }
  teaGroup.add(steamGroup);
  teaGroup.userData = { steamGroup };

  return teaGroup;
}

// Create cute 3D Handheld TV Remote model for character
function createTVRemoteModel(isRetro = false) {
  const group = new THREE.Group();
  group.name = 'handheld_tv_remote';

  // Remote body
  const bodyGeo = softBox(0.065, 0.16, 0.024);
  const bodyMat = new THREE.MeshStandardMaterial({
    color: isRetro ? 0x3E2723 : 0x1E293B,
    roughness: isRetro ? 0.7 : 0.28,
    metalness: isRetro ? 0.08 : 0.35,
  });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.castShadow = true;
  group.add(body);

  // Red power button
  const powerGeo = softRound(0.009, 0.009, 0.008, 12);
  const powerMat = new THREE.MeshStandardMaterial({
    color: 0xEF4444,
    emissive: 0xEF4444,
    emissiveIntensity: 0.5,
    roughness: 0.3
  });
  const powerBtn = new THREE.Mesh(powerGeo, powerMat);
  powerBtn.rotation.x = Math.PI / 2;
  powerBtn.position.set(-0.016, 0.056, 0.013);
  group.add(powerBtn);

  // LED indicator dot
  const ledGeo = softBall(0.004, 8, 8);
  const ledMat = new THREE.MeshBasicMaterial({ color: 0x22C55E });
  const led = new THREE.Mesh(ledGeo, ledMat);
  led.position.set(0.016, 0.056, 0.013);
  group.add(led);

  // Directional navigation pad (D-Pad circle)
  const dpadMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 });
  const dpadRing = new THREE.Mesh(new THREE.TorusGeometry(0.015, 0.004, 8, 16), dpadMat);
  dpadRing.position.set(0, 0.016, 0.013);
  group.add(dpadRing);

  const okBtn = new THREE.Mesh(
    softRound(0.006, 0.006, 0.006, 12),
    new THREE.MeshStandardMaterial({ color: 0x6366F1, roughness: 0.3 })
  );
  okBtn.rotation.x = Math.PI / 2;
  okBtn.position.set(0, 0.016, 0.013);
  group.add(okBtn);

  // Keypad button grid
  const keyMat = new THREE.MeshStandardMaterial({ color: isRetro ? 0xD4D4D8 : 0x475569, roughness: 0.4 });
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 2; c++) {
      const b = new THREE.Mesh(softBox(0.012, 0.009, 0.005), keyMat);
      b.position.set(-0.013 + c * 0.026, -0.018 - r * 0.02, 0.013);
      group.add(b);
    }
  }

  // IR Emitter Diode at the front tip
  const irGeo = softBall(0.007, 12, 12);
  const irMat = new THREE.MeshStandardMaterial({
    color: 0x38BDF8,
    emissive: 0x0284C7,
    emissiveIntensity: 0.8,
    roughness: 0.2
  });
  const irTip = new THREE.Mesh(irGeo, irMat);
  irTip.name = 'remote_ir_tip';
  irTip.position.set(0, 0.082, 0);
  group.add(irTip);

  // Retro telescopic antenna
  if (isRetro) {
    const antGeo = softRound(0.0025, 0.0025, 0.07, 8);
    const antMat = new THREE.MeshStandardMaterial({ color: 0xD1D5DB, metalness: 0.85, roughness: 0.2 });
    const ant = new THREE.Mesh(antGeo, antMat);
    ant.position.set(0.02, 0.11, 0);
    group.add(ant);
  }

  return group;
}

// Create 3D Heart Mesh for Hug / Love interactions
function createHeartMesh(colorHex = 0xEE6B7E) {
  const shape = new THREE.Shape();
  const x = 0, y = 0;
  shape.moveTo(x, y + 0.04);
  shape.bezierCurveTo(x, y + 0.07, x - 0.06, y + 0.12, x - 0.11, y + 0.12);
  shape.bezierCurveTo(x - 0.16, y + 0.12, x - 0.16, y + 0.05, x - 0.16, y + 0.05);
  shape.bezierCurveTo(x - 0.16, y - 0.02, x - 0.07, y - 0.08, x, y - 0.15);
  shape.bezierCurveTo(x + 0.07, y - 0.08, x + 0.16, y - 0.02, x + 0.16, y + 0.05);
  shape.bezierCurveTo(x + 0.16, y + 0.05, x + 0.16, y + 0.12, x + 0.11, y + 0.12);
  shape.bezierCurveTo(x + 0.06, y + 0.12, x, y + 0.07, x, y + 0.04);

  const extrudeSettings = { depth: 0.035, bevelEnabled: true, bevelSegments: 2, steps: 1, bevelSize: 0.015, bevelThickness: 0.015 };
  const geo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.35,
    metalness: 0.1,
    emissive: colorHex,
    emissiveIntensity: 0.3,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.scale.set(0.65, 0.65, 0.65);
  return mesh;
}

// Get dynamic room obstacles based on current room mode and active state
function getRoomColliders(roomMode, partnerPos, roomConfig, isDoorOpen = false) {
  const colliders = [];
  const isToyStory = roomMode === 'toystory' || (roomMode === 'shared' && (roomConfig?.placeId === 'toystory_andy' || roomConfig?.placeId === 'toystory_alien' || roomConfig?.isToyStory === true));

  // 1. The room's own furniture
  colliders.push(...fixedFurniture(roomMode, { isToyStory, hasFireplace: roomConfig?.hasFireplace }));

  // 6. The other person, when they are up
  if (partnerPos) colliders.push({ type: 'circle', name: 'partner', cx: partnerPos.x, cz: partnerPos.z, radius: 0.35 });

  // 7. SimCity Custom Placed Decorations
  if (roomMode !== 'partner' && roomConfig) {
    const decList = (roomMode === 'shared' && Array.isArray(roomConfig.sharedDecorations))
      ? roomConfig.sharedDecorations
      : (Array.isArray(roomConfig.decorations) ? roomConfig.decorations : []);
    decList.forEach(item => {
      const col = getDecorationCollider(item);
      if (col) colliders.push(col);
    });
  }

  // 9. Interactive Bedroom Door on Left Wall (present in all room themes; blocks when closed, open for walking through)
  if (!isDoorOpen) {
    colliders.push({
      type: 'box',
      name: 'bedroom_door',
      minX: -3.45,
      maxX: -3.05,
      minZ: 0.5,
      maxZ: 1.9,
    });
  }

  return colliders;
}

// Global high-performance asset caches for instant 0ms room startup & tab switches
let cachedRoomEnvTexture = null;
let cachedPmremGen = null;
let cachedCloudsTexture = null;
let cachedZzzTextures = null;

function getCachedToyStoryCloudsTexture() {
  if (!cachedCloudsTexture) {
    cachedCloudsTexture = createToyStoryCloudsTexture();
  }
  return cachedCloudsTexture;
}

function getCachedZzzTextures() {
  if (!cachedZzzTextures) {
    cachedZzzTextures = createZzzTextures();
  }
  return cachedZzzTextures;
}

export default function VirtualWorld({ isTabActive = true }) {
  const mountRef = useRef(null);
  const isTabActiveRef = useRef(isTabActive);

  useEffect(() => {
    isTabActiveRef.current = isTabActive;
    if (isTabActive && sceneState.current.renderer && sceneState.current.camera && mountRef.current) {
      // Force instantaneous refresh and resize when returning to Virtual World tab
      const width = mountRef.current.clientWidth;
      const height = mountRef.current.clientHeight;
      if (width > 0 && height > 0) {
        sceneState.current.camera.aspect = width / height;
        sceneState.current.camera.updateProjectionMatrix();
        sceneState.current.renderer.setSize(width, height);
        if (sceneState.current.cssRenderer) {
          sceneState.current.cssRenderer.setSize(width, height);
        }
      }
    }
  }, [isTabActive]);

  const alexBubbleRef = useRef(null);
  const samBubbleRef = useRef(null);
  const toastTimerRef = useRef(null);
  const { 
    currentUser, 
    partner, 
    updateUserActivity, 
    updatePartnerActivity,
    isPartnerOnline: contextIsPartnerOnline,
    isLoFiPlaying, 
    roomConfig, 
    updateRoomConfig,
    toyStoryVolume,
    openWatchTogether,
    isWatchTogetherOpen,
    setActiveTab,
    addStickyNote,
    coupleId: contextCoupleId
  } = useApp();

  // Room View Modes: 'partner' | 'shared' | 'mine'
  const [roomMode, setRoomMode] = useState('shared'); // default to cozy shared room!
  const [isPartnerOnline, setIsPartnerOnline] = useState(false);
  const effectiveIsPartnerOnline = Boolean(isPartnerOnline || contextIsPartnerOnline);
  const [isToyStoryPlaying, setIsToyStoryPlaying] = useState(false);

  // Time Setting: 'auto' (real-world live time of that city) | 'morning' | 'afternoon' | 'evening' | 'night'
  const [timeSetting, setTimeSetting] = useState('auto');
  
  const [activeSpeech, setActiveSpeech] = useState({ alex: '', sam: '' });
  const [chatInput, setChatInput] = useState('');
  const speechTimers = useRef({});
  /** Words over somebody's head. who: 'alex' (you) or 'sam' (your partner) */
  const say = useCallback((who, text, seconds = 4.5) => {
    clearTimeout(speechTimers.current[who]);
    setActiveSpeech((prev) => ({ ...prev, [who]: text }));
    speechTimers.current[who] = setTimeout(() => setActiveSpeech((prev) => ({ ...prev, [who]: '' })), Math.max(seconds, text.length * 0.08) * 1000);
  }, []);
  useEffect(() => () => Object.values(speechTimers.current).forEach(clearTimeout), []);
  // What both of you are doing in the room right now, for the buttons
  const [scene3D, setScene3D] = useState({ seat: null, act: null, theirSeat: null, here: false, holds: null });
  const moodsRef = useRef([]);
  moodsRef.current = [currentUser?.currentMood, partner?.currentMood];
  const [interactionToast, setInteractionToast] = useState(null);

  const showToast = useCallback((msg) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setInteractionToast(msg);
    toastTimerRef.current = setTimeout(() => {
      setInteractionToast(null);
    }, 4500);
  }, []);

  const [showRoomCustomizer, setShowRoomCustomizer] = useState(false);
  const [customizerTab, setCustomizerTab] = useState('places');
  const [editingRoomName, setEditingRoomName] = useState(roomConfig.placeName || '');

  const [liveDecoratingMode, setLiveDecoratingMode] = useState(false);
  const [selectedLiveDecId, setSelectedLiveDecId] = useState(null);
  const liveDecoratingModeRef = useRef(false);
  const selectedLiveDecIdRef = useRef(null);

  useEffect(() => {
    liveDecoratingModeRef.current = liveDecoratingMode;
  }, [liveDecoratingMode]);

  useEffect(() => {
    selectedLiveDecIdRef.current = selectedLiveDecId;
  }, [selectedLiveDecId]);

  // --- Moving furniture: drag it, or tap it and then tap the floor ---
  const decorKey = roomMode === 'shared' ? 'sharedDecorations' : 'decorations';
  const decorations = (roomMode !== 'partner' && roomConfig[decorKey]) || NO_FURNITURE;
  const selectedItem = liveDecoratingMode ? decorations.find((d) => d.id === selectedLiveDecId) : null;
  const [undoList, setUndoList] = useState([]); // [{ id, before }], latest last
  const changeItem = (id, next) => {
    setUndoList((list) => [...list.slice(-29), { id, before: decorations.find((d) => d.id === id) }]);
    updateRoomConfig({ [decorKey]: putItem(decorations, id, next) });
    playPopSound();
  };
  const undoChange = () => {
    const last = undoList[undoList.length - 1];
    if (!last) return;
    setUndoList(undoList.slice(0, -1));
    updateRoomConfig({ [decorKey]: putItem(decorations, last.id, last.before) });
    setSelectedLiveDecId(last.id);
    playPopSound();
  };
  const removeSelected = () => { changeItem(selectedItem.id, null); setSelectedLiveDecId(null); };
  const setMoving = (on) => {
    setLiveDecoratingMode(on);
    setSelectedLiveDecId(null);
    setUndoList([]);
    if (on && sceneState.current.isFPV) changePov('iso'); // furniture is easier to place when you see the whole floor
  };
  useEffect(() => { setLiveDecoratingMode(false); setSelectedLiveDecId(null); setUndoList([]); }, [roomMode]);

  // Toy Story Theme detection: active when in Toy Story theme (Andy's Room or Pizza Planet)
  const isToyStory = (roomMode === 'toystory') || (roomMode === 'shared' && (roomConfig?.placeId === 'toystory_andy' || roomConfig?.placeId === 'toystory_alien' || roomConfig?.isToyStory === true));
  const toyStoryTheme = roomConfig?.toyStorySubTheme || (roomConfig?.placeId === 'toystory_alien' ? 'alien' : 'andy');

  // The 3D scene is only rebuilt when the look of the room changes, so it reads the furniture from here
  const fixedItems = useMemo(() => fixedFurniture(roomMode, { isToyStory, hasFireplace: roomConfig.hasFireplace }), [roomMode, isToyStory, roomConfig.hasFireplace]);
  const roomLook = JSON.stringify({ ...roomConfig, decorations: 0, sharedDecorations: 0, placeName: 0 });
  const decorRef = useRef(null);
  decorRef.current = { roomConfig, decorations, selectedItem, fixedItems, changeItem, undoChange, removeSelected, setMoving, select: setSelectedLiveDecId };

  // Smooth Door Walkthrough Transition State ('idle' | 'entering' | 'opening' | 'passing_through')
  const [doorTransition, setDoorTransition] = useState({
    active: false,
    phase: 'idle',
    targetRoom: null,
    targetTitle: '',
    targetCity: '',
    badge: '🚪'
  });

  const handleSwitchRoomWithDoor = useCallback((targetMode) => {
    if (targetMode === roomMode || doorTransition.active) return;

    const targetTitle = targetMode === 'partner' 
      ? `${partner.name}'s Room`
      : targetMode === 'shared'
        ? (isToyStory ? "Andy's Room" : 'our room')
        : `${currentUser.name}'s Room`;

    const targetCity = targetMode === 'partner'
      ? (partner.city?.split(',')?.[0] || 'Tokyo')
      : targetMode === 'mine'
        ? (currentUser.city?.split(',')?.[0] || 'Vancouver')
        : 'Together Across Distance';

    const badge = targetMode === 'partner' ? '🗾' : targetMode === 'shared' ? '🏡' : '🛋️';

    // 1. Play door opening and arrival chime
    playDoorTransitionSound();

    // 2. Start door approach and knob animation
    setDoorTransition({
      active: true,
      phase: 'entering',
      targetRoom: targetMode,
      targetTitle,
      targetCity,
      badge
    });

    // Step A: Door opens / swings inward
    setTimeout(() => {
      setDoorTransition(prev => ({ ...prev, phase: 'opening' }));
    }, 130);

    // Step B: Push camera through the open doorway into the new room
    setTimeout(() => {
      setRoomMode(targetMode);
      setDoorTransition(prev => ({ ...prev, phase: 'passing_through' }));
    }, 490);

    // Step C: Fade out overlay smoothly, revealing the new room
    setTimeout(() => {
      setDoorTransition({
        active: false,
        phase: 'idle',
        targetRoom: null,
        targetTitle: '',
        targetCity: '',
        badge: '🚪'
      });
    }, 850);
  }, [roomMode, doorTransition.active, partner.name, partner.city, currentUser.name, currentUser.city, isToyStory]);

  // Smooth Room Theme Transitions state
  const [transitionPhase, setTransitionPhase] = useState('idle'); // 'idle' | 'exit' | 'enter'
  const [transitionDirection, setTransitionDirection] = useState('next'); // 'next' | 'prev'

  // Shared Room Theme Previews: Theme index, active preset, next/back carousel navigation
  const currentThemeIndex = useMemo(() => {
    const idx = PLACE_PRESETS.findIndex(p => p.id === (roomConfig?.placeId || 'toystory_andy'));
    return idx >= 0 ? idx : 0;
  }, [roomConfig?.placeId]);

  const currentThemePreset = PLACE_PRESETS[currentThemeIndex] || PLACE_PRESETS[0];

  // Magical Interactive Door: Opens in 3D and walks character through into the next room theme
  const handleWalkThroughDoorToNextTheme = useCallback(() => {
    if (doorTransition.active) return;

    // 1. Physically swing open the 3D door on its hinges
    if (sceneState.current.doorMesh?.userData) {
      sceneState.current.doorMesh.userData.isOpen = true;
      sceneState.current.doorMesh.userData.targetAngle = -1.45;
    }

    // 2. Play door opening and arrival chime
    playDoorTransitionSound();

    // 3. User avatar walks towards the doorway
    if (sceneState.current.userMesh) {
      sceneState.current.life?.walk([{ x: -2.6, z: 1.2 }, { x: -3.2, z: 1.2 }]);
    }

    // 4. Calculate next theme preset
    const nextIdx = (currentThemeIndex + 1) % PLACE_PRESETS.length;
    const nextPreset = PLACE_PRESETS[nextIdx];

    // 5. Trigger smooth walkthrough sequence
    setDoorTransition({
      active: true,
      phase: 'entering',
      targetRoom: nextPreset.id,
      targetTitle: nextPreset.name,
      targetCity: nextPreset.desc?.split('•')?.[0]?.trim() || 'Next Cozy World',
      badge: nextPreset.icon || '🚪'
    });

    // Step A: Door swings fully open
    setTimeout(() => {
      setDoorTransition(prev => ({ ...prev, phase: 'opening' }));
    }, 140);

    // Step B: Push through the open doorway into the new theme room
    setTimeout(() => {
      updateRoomConfig(nextPreset.config);
      broadcastLiveEvent('ROOM_THEME_WALKTHROUGH', {
        userId: currentUser.id,
        from: currentUser.name || 'Alex',
        config: nextPreset.config,
        name: nextPreset.name,
        presetId: nextPreset.id
      });
      // Place user just inside the new room by the door, stepping forward into the room
      if (sceneState.current.userMesh) {
        sceneState.current.userMesh.position.set(-2.6, 0, 1.2);
        sceneState.current.userMesh.rotation.y = Math.PI / 2;
        sceneState.current.userPos = { x: -2.6, z: 1.2 };
        sceneState.current.userTargetPos = { x: -2.6, z: 1.2 };
        sceneState.current.life?.place(-2.6, 1.2, Math.PI / 2);
        sceneState.current.life?.walk([{ x: -2.0, z: 1.2 }]);
      }
      setDoorTransition(prev => ({ ...prev, phase: 'passing_through' }));
      showToast(`Stepped through the door into ${nextPreset.name}!`);
    }, 500);

    // Step C: Fade out portal overlay smoothly and gently latch door closed in new room
    setTimeout(() => {
      setDoorTransition({
        active: false,
        phase: 'idle',
        targetRoom: null,
        targetTitle: '',
        targetCity: '',
        badge: '🚪'
      });
      setTimeout(() => {
        if (sceneState.current.doorMesh?.userData) {
          sceneState.current.doorMesh.userData.targetAngle = 0;
          sceneState.current.doorMesh.userData.isOpen = false;
        }
      }, 350);
    }, 900);
  }, [doorTransition.active, currentThemeIndex, updateRoomConfig]);

  // Keep references fresh for the 3D render loop without tearing down the scene
  const walkThroughDoorRef = useRef(handleWalkThroughDoorToNextTheme);
  const doorTransitionRef = useRef(doorTransition);
  useEffect(() => {
    walkThroughDoorRef.current = handleWalkThroughDoorToNextTheme;
    doorTransitionRef.current = doorTransition;
  }, [handleWalkThroughDoorToNextTheme, doorTransition]);

  const handleNextTheme = () => {
    if (transitionPhase !== 'idle') return;
    setTransitionDirection('next');
    setTransitionPhase('exit');
    playPopSound();

    const nextIdx = (currentThemeIndex + 1) % PLACE_PRESETS.length;
    const nextPreset = PLACE_PRESETS[nextIdx];

    setTimeout(() => {
      updateRoomConfig(nextPreset.config);
      setTransitionPhase('enter');
      showToast(`Switched Theme: ${nextPreset.icon} ${nextPreset.name}`);
      
      requestAnimationFrame(() => {
        setTimeout(() => {
          setTransitionPhase('idle');
        }, 35);
      });
    }, 180);
  };

  const handlePrevTheme = () => {
    if (transitionPhase !== 'idle') return;
    setTransitionDirection('prev');
    setTransitionPhase('exit');
    playPopSound();

    const prevIdx = (currentThemeIndex - 1 + PLACE_PRESETS.length) % PLACE_PRESETS.length;
    const prevPreset = PLACE_PRESETS[prevIdx];

    setTimeout(() => {
      updateRoomConfig(prevPreset.config);
      setTransitionPhase('enter');
      showToast(`Switched Theme: ${prevPreset.icon} ${prevPreset.name}`);
      
      requestAnimationFrame(() => {
        setTimeout(() => {
          setTransitionPhase('idle');
        }, 35);
      });
    }, 180);
  };

  const handleSelectThemeById = (presetId) => {
    if (transitionPhase !== 'idle') return;
    const preset = PLACE_PRESETS.find(p => p.id === presetId);
    if (!preset) return;
    setTransitionDirection('next');
    setTransitionPhase('exit');
    playPopSound();

    setTimeout(() => {
      updateRoomConfig(preset.config);
      setTransitionPhase('enter');
      showToast(`Switched Theme: ${preset.icon} ${preset.name}`);
      
      requestAnimationFrame(() => {
        setTimeout(() => {
          setTransitionPhase('idle');
        }, 35);
      });
    }, 180);
  };

  // Calculate live time condition for the target room (fully DST-aware)
  const browserOffset = typeof window !== 'undefined' ? -(new Date().getTimezoneOffset() / 60) : 0;
  const targetPerson = roomMode === 'partner' ? partner : currentUser;
  const targetOffset = getDSTAwareOffset(
    targetPerson?.timezoneOffset ?? browserOffset,
    targetPerson?.city || '',
    getServerTime(),
    targetPerson?.timeZone
  );

  const autoCondition = getTimeCondition(targetOffset, targetPerson);
  const effectiveTimeOfDay = timeSetting === 'auto' ? autoCondition.phase : timeSetting;
  const isSleeping = !effectiveIsPartnerOnline && (timeSetting === 'auto' ? autoCondition.isSleeping : timeSetting === 'night') && (roomMode === 'partner');

  // Camera POV mode state ('iso' | 'face' | 'focus_user' | 'focus_partner' | 'top')
  const [cameraPov, setCameraPov] = useState('iso');

  const sceneState = useRef({
    scene: null,
    camera: null,
    renderer: null,
    controls: null,
    targetCamPos: null,
    targetCamLookAt: null,
    isLerpingCam: false,
    userMesh: null,
    partnerMesh: null,
    activityProps: [],
    recordPlayer: null,
    fireLight: null,
    keys: { forward: false, backward: false, left: false, right: false, shift: false },
    isJumping: false,
    jumpVelocity: 0,
    jumpHeight: 0,
    triggerJump: null,
    userPos: { x: 0, z: 1.5 },
    partnerPos: { x: 1.35, z: 0.35 },
    partnerTargetPos: { x: 1.35, z: 0.35 },
    partnerTargetRotY: -0.20,
    partnerIsWalking: false,
    partnerIsRunning: false,
    partnerJumpHeight: 0,
    partnerWalkCycle: 0,
    partnerAction: null,
    partnerLastMoveTime: 0,
    partnerHoldingRemote: false,
    lastPosBroadcastTime: 0,
    lastBroadcastState: null,
    userTargetPos: { x: 0, z: 1.5 },
    walkCycle: 0,
    life: null,
    things: null,
    lifeRoom: '',
    seatMeshes: [],
    thingMeshes: {},
    partnerActTime: 0,
    partnerInRoom: false,
    floatingHearts: [],
    floatingZzz: [],
    zzzTextures: [],
    lastPartnerZzzTime: 0,
    lastUserZzzTime: 0,
    alienMeshes: [],
    tvMeshes: [],
    decorationMeshes: [],
    together: null,
    receive: null,
    isFPV: false,
    fpvYaw: 0,
    fpvPitch: 0,
    doorMesh: null,
    fpvOnlyMeshes: [],
    characterRemoteMesh: null,
    fpvRemoteMesh: null,
  });

  // --- Room TV & Background YouTube Playback State ---
  const [isTVPowered, setIsTVPowered] = useState(true);
  const [tvVolume, setTvVolume] = useState(75);
  // Default isTVMuted to true so last played video starts with NO VOLUME when opening room
  const [isTVMuted, setIsTVMuted] = useState(true);
  const [isTVRemoteOpen, setIsTVRemoteOpen] = useState(false);
  const [isMiniVideoOpen, setIsMiniVideoOpen] = useState(false);
  const [currentVideoState, setCurrentVideoState] = useState(() => getSavedYouTubeState());
  const tvAudioIframeRef = useRef(null);
  const lastAutoNextTimeRef = useRef(0);

  // Close mini in-room TV if full Cinema modal is open to avoid 2 simultaneous videos
  useEffect(() => {
    if (isWatchTogetherOpen && isMiniVideoOpen) {
      setIsMiniVideoOpen(false);
    }
  }, [isWatchTogetherOpen, isMiniVideoOpen]);

  // The TV shows the video of the playing song, unless somebody picked something to watch.
  // Only one of them has sound: whichever was started last.
  const music = useMusic();
  const [tvSource, setTvSource] = useState('music'); // 'music' | 'video'
  const isMusicOnTV = !currentVideoState?.videoId || (tvSource === 'music' && Boolean(getSong(music)));
  const isMusicOnTVRef = useRef(isMusicOnTV);
  isMusicOnTVRef.current = isMusicOnTV;
  useEffect(() => {
    if (music.playing) { setTvSource('music'); setIsTVMuted(true); }
  }, [music.playing]);
  useEffect(() => {
    if (!isTVMuted) { setTvSource('video'); stop(); }
  }, [isTVMuted]);

  const isTVPoweredRef = useRef(isTVPowered);
  isTVPoweredRef.current = isTVPowered;
  const isTVMutedRef = useRef(isTVMuted);
  isTVMutedRef.current = isTVMuted;
  const isTVRemoteOpenRef = useRef(isTVRemoteOpen);
  isTVRemoteOpenRef.current = isTVRemoteOpen;
  const currentVideoStateRef = useRef(currentVideoState);
  currentVideoStateRef.current = currentVideoState;

  // Detect whether room has a TV decoration placed (either Retro or Modern TV)
  const activeTVDecoration = decorations.find((d) => d.type === 'tv_retro' || d.type === 'tv_modern');
  const hasTVInRoom = Boolean(activeTVDecoration);
  const activeTVDecorationRef = useRef(activeTVDecoration);
  activeTVDecorationRef.current = activeTVDecoration;

  // YouTube Algorithmic Auto-Next Trigger
  const handleAutoNextVideo = useCallback(() => {
    // Debounce to prevent duplicate triggers from simultaneous events
    if (Date.now() - lastAutoNextTimeRef.current < 4500) return;
    lastAutoNextTimeRef.current = Date.now();

    const currentVid = currentVideoStateRef.current?.videoId;
    recordWatchHistory(currentVid);
    const history = getWatchHistory();
    const nextPreset = getNextAlgorithmicVideo(currentVid, history);

    const updated = {
      videoId: nextPreset.id,
      title: nextPreset.title,
      channel: nextPreset.channel,
      duration: nextPreset.duration,
      durationSec: nextPreset.durationSec,
      category: nextPreset.category,
      currentTime: 0,
      isPlaying: true,
      updatedAt: Date.now(),
      updatedBy: currentUser.name || 'Alex',
      autoNext: true
    };

    setCurrentVideoState(updated);
    saveYouTubeState(updated);
    broadcastLiveEvent({
      type: 'YOUTUBE_WATCH_UPDATE',
      payload: updated
    });
    showToast(`Auto-playing next: ${nextPreset.title}`);
  }, [currentUser.name, showToast]);

  // Listen to YouTube Player IFrame events (stateChange, time updates, video end)
  useEffect(() => {
    const handleYouTubeMessage = (event) => {
      try {
        if (event.source && tvAudioIframeRef.current?.contentWindow && event.source !== tvAudioIframeRef.current.contentWindow) {
          return; // Ignore messages from full cinema or other iframes
        }
        const data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
        if (!data) return;

        // Video State Changes (0 = ended, 1 = playing, 2 = paused)
        if (data.event === 'onStateChange') {
          if (data.info === 0) {
            // Video finished playing -> seamless auto-advance using YouTube algorithm
            handleAutoNextVideo();
          } else if (data.info === 1) {
            if (currentVideoStateRef.current) {
              currentVideoStateRef.current.isPlaying = true;
            }
          } else if (data.info === 2) {
            if (currentVideoStateRef.current) {
              currentVideoStateRef.current.isPlaying = false;
            }
          }
        }

        // Real-time YouTube playback progress delivery (currentTime & duration)
        if (data.event === 'infoDelivery' && data.info) {
          if (typeof data.info.currentTime === 'number' && data.info.currentTime >= 0) {
            if (currentVideoStateRef.current) {
              currentVideoStateRef.current.currentTime = data.info.currentTime;
            }
          }
          if (typeof data.info.duration === 'number' && data.info.duration > 0) {
            if (currentVideoStateRef.current) {
              currentVideoStateRef.current.durationSec = data.info.duration;
            }
          }
        }
      } catch (e) {
        // Not a JSON message or unrelated window message
      }
    };

    window.addEventListener('message', handleYouTubeMessage);

    // Initial handshake ping to YouTube IFrame
    const pingInterval = setInterval(() => {
      if (tvAudioIframeRef.current?.contentWindow) {
        try {
          tvAudioIframeRef.current.contentWindow.postMessage(
            JSON.stringify({ event: 'listening' }),
            '*'
          );
        } catch (e) {}
      }
    }, 2500);

    return () => {
      window.removeEventListener('message', handleYouTubeMessage);
      clearInterval(pingInterval);
    };
  }, [handleAutoNextVideo]);

  // Sync 3D Character Movement, Actions, and YouTube with partner in real-time
  useEffect(() => {
    const myUid = currentUser?.id || currentUser?.uid;
    if (!myUid) return;

    const resolvedCoupleId = contextCoupleId 
      || currentUser?.coupleId 
      || currentUser?.couple_id 
      || partner?.coupleId 
      || partner?.couple_id 
      || (currentUser?.id && partner?.id ? [currentUser.id, partner.id].sort().join('_') : 'shared_couple_room');

    // 1. High-frequency 3D movement synchronization (sub-millisecond local BroadcastChannel + Firestore)
    const unsubMove = subscribeToVirtualWorldMovement(
      resolvedCoupleId,
      myUid,
      (packet) => {
        if (!packet) return;
        const senderId = (packet.userId || packet.id) ? String(packet.userId || packet.id).trim() : '';
        if (senderId && senderId === String(myUid).trim()) return;

        // Monotonic check: Strictly discard older or out-of-order packets from slower transports
        const pktTime = packet.t || packet.timestamp || Date.now();
        if (sceneState.current.partnerLastPacketTime && pktTime < sceneState.current.partnerLastPacketTime) {
          return;
        }
        sceneState.current.partnerLastPacketTime = pktTime;

        const isOld = Date.now() - pktTime > 60000; // where they were when they left
        if (!isOld) setIsPartnerOnline(true);
        sceneState.current.partnerInRoom = isSamePlace(roomMode, packet.rm || packet.roomMode || 'shared');
        if (!sceneState.current.partnerInRoom) return; // they are walking around in another room
        sceneState.current.things?.unpack(packet.o, senderId < String(myUid));

        const targetX = typeof packet.x === 'number' ? packet.x : 0;
        const targetZ = typeof packet.z === 'number' ? packet.z : 0;
        const vx = typeof packet.vx === 'number' ? packet.vx : (typeof packet.velocityX === 'number' ? packet.velocityX : 0);
        const vz = typeof packet.vz === 'number' ? packet.vz : (typeof packet.velocityZ === 'number' ? packet.velocityZ : 0);

        sceneState.current.partnerTargetPos = {
          x: targetX,
          y: packet.y || 0,
          z: targetZ
        };
        sceneState.current.partnerVelocity = { x: vx, z: vz };

        if (typeof packet.r === 'number' || typeof packet.rotY === 'number') {
          sceneState.current.partnerTargetRotY = packet.r ?? packet.rotY;
        }
        sceneState.current.partnerIsWalking = Boolean(packet.w ?? packet.isWalking);
        sceneState.current.partnerIsRunning = Boolean(packet.s ?? packet.isRunning);
        sceneState.current.partnerJumpHeight = packet.j ?? packet.jumpH ?? 0;
        const nextAction = packet.a || packet.action || null;
        if (nextAction !== sceneState.current.partnerAction) sceneState.current.partnerActTime = 0;
        sceneState.current.partnerAction = nextAction;
        // Both sat down on the same seat at the same moment: one of the two moves over
        const theirSeat = readAction(nextAction).seat;
        if (theirSeat !== null && senderId < String(myUid) && sceneState.current.life?.sitting && readAction(sceneState.current.life.action).seat === theirSeat) sceneState.current.together?.('sit');
        sceneState.current.partnerHoldingRemote = Boolean(packet.rem ?? packet.holdingRemote);
        if (!isOld) sceneState.current.partnerLastMoveTime = Date.now();
      }
    );

    // 2. Room live events & action synchronization — listen on couple channel + global
    const liveChannels = [
      resolvedCoupleId !== 'shared_couple_room' ? `couple_${resolvedCoupleId}` : null
    ].filter(Boolean);
    const unsubLive = subscribeToLiveEvents(liveChannels, (event) => {
      if (!event) return;

      // Online presence ping
      if (event.type === 'VIRTUAL_WORLD_PING' && (!myUid || String(event.userId).trim() !== String(myUid).trim())) {
        setIsPartnerOnline(true);
        // Reply with our current position immediately so partner sees us right away
        if (sceneState.current.userMesh) {
          broadcastVirtualWorldMovement({
            userId: myUid,
            userName: currentUser.name || 'Alex',
            coupleId: resolvedCoupleId,
            roomMode,
            holdingRemote: isTVRemoteOpenRef.current,
            x: Number(sceneState.current.userMesh.position.x.toFixed(3)),
            y: Number(sceneState.current.userMesh.position.y.toFixed(3)),
            z: Number(sceneState.current.userMesh.position.z.toFixed(3)),
            rotY: Number(sceneState.current.userMesh.rotation.y.toFixed(3)),
            isWalking: false,
            isRunning: false,
            jumpH: 0,
            action: sceneState.current.life?.action || null,
            o: sceneState.current.things?.pack() || null
          });
        }
      }

      // Real-time activity sync across devices
      if (event.type === 'ACTIVITY_UPDATE') {
        const payload = event.payload || event;
        const senderId = payload.userId || payload.userUid || event.userId;
        if (senderId && String(senderId).trim() !== String(myUid).trim()) {
          setIsPartnerOnline(true);
        }
      }

      // Real-time Outfit / Avatar live hot-swap
      if (event.type === 'AVATAR_UPDATE') {
        const payload = event.payload || event;
        const senderId = payload.senderId || payload.userId || payload.userUid || event.userId;
        const senderEmail = payload.senderEmail || payload.userEmail || event.userEmail;
        const myUidStr = String(myUid || '').trim().toLowerCase();
        const myEmailStr = String(currentUser?.email || '').trim().toLowerCase();
        const senderIdStr = String(senderId || '').trim().toLowerCase();
        const senderEmailStr = String(senderEmail || '').trim().toLowerCase();

        const isFromSelf = Boolean(
          (senderIdStr && myUidStr && senderIdStr === myUidStr) ||
          (senderEmailStr && myEmailStr && senderEmailStr === myEmailStr)
        );

        // DO NOT update partner mesh if event originated from self!
        if (!isFromSelf && payload.avatar) {
          const scene = sceneState.current?.scene;
          if (scene) {
            const oldMesh = sceneState.current?.partnerMesh;
            const currentPos = oldMesh ? oldMesh.position.clone() : new THREE.Vector3(1.2, 0, 0);
            const currentRotY = oldMesh ? oldMesh.rotation.y : -Math.PI / 4;
            const newMesh = buildAvatarModel({
              ...payload.avatar,
              expression: (isSleeping || partner.currentActivity === 'sleep') ? 'sleep' : (payload.avatar?.expression || 'smile')
            });
            newMesh.position.copy(currentPos);
            newMesh.rotation.y = currentRotY;
            changeClothes(oldMesh, newMesh);
            if (oldMesh) scene.remove(oldMesh);
            scene.add(newMesh);
            sceneState.current.partnerMesh = newMesh;
            setIsPartnerOnline(true);
            showToast(`${partner.name || 'Partner'} changed their outfit!`);
          }
        }
      }

      // Real-time user offline notification
      if (event.type === 'USER_OFFLINE') {
        const payload = event.payload || event;
        const senderId = payload.userId || payload.userUid || event.userId;
        if (senderId && String(senderId).trim() !== String(myUid).trim()) {
          setIsPartnerOnline(false);
          sceneState.current.partnerLastMoveTime = 0;
        }
      }

      // Synchronized Actions (Hug, Wave, Tea, Sit, Whisper, Tuck in)
      if (event.type === 'VIRTUAL_WORLD_ACTION' && event.userId !== currentUser.id) {
        setIsPartnerOnline(true);
        sceneState.current?.receive?.(event);
      }

      // Synchronized Room Walk-Through
      if (event.type === 'ROOM_THEME_WALKTHROUGH' && event.userId !== currentUser.id) {
        if (event.config) {
          updateRoomConfig(event.config);
          showToast(`${event.from || partner.name} stepped through the door into ${event.name || 'Next Cozy World'}!`);
        }
      }

      // YouTube Sync
      if (event.type === 'YOUTUBE_WATCH_UPDATE' && event.payload) {
        const { videoId, title, channel, duration, durationSec, category, updatedBy, autoNext, currentTime } = event.payload;
        if (videoId && (videoId !== currentVideoState.videoId || autoNext)) {
          lastAutoNextTimeRef.current = Date.now();
          const updated = {
            videoId,
            title,
            channel: channel || 'Lovi TV',
            duration: duration || '03:30',
            durationSec: durationSec || 210,
            category: category || 'YouTube Video',
            currentTime: currentTime || 0,
            isPlaying: true,
            updatedAt: Date.now(),
            updatedBy,
            autoNext
          };
          setCurrentVideoState(updated);
          saveYouTubeState(updated);
          if (!autoNext) setTvSource('video');
          if (autoNext) {
            showToast(`Auto-playing next: ${title || 'Next Video'}`);
          } else {
            showToast(`Partner switched TV to: ${title || 'New Video'}`);
          }
        }
      }
    });

    // Send initial join ping
    broadcastLiveEvent('VIRTUAL_WORLD_PING', {
      userId: currentUser.id,
      name: currentUser.name || 'Alex'
    });

    // Check partner online status periodically without premature timeouts
    const interval = setInterval(() => {
      const lastMove = sceneState.current.partnerLastMoveTime || 0;
      if (Date.now() - lastMove > 35000 && !contextIsPartnerOnline) {
        setIsPartnerOnline(false);
      }
    }, 5000);

    return () => {
      if (typeof unsubMove === 'function') unsubMove();
      if (typeof unsubLive === 'function') unsubLive();
      clearInterval(interval);
    };
  }, [currentUser?.id, currentUser?.uid, currentUser?.email, currentUser?.coupleId, partner?.name, roomMode, currentVideoState?.videoId, updateRoomConfig, showToast]);

  // Synchronize in-room 3D TV screen player iframe on state changes
  useEffect(() => {
    const iframe = sceneState.current.tvIframe;
    const wrapper = sceneState.current.tvWrapper;
    if (!iframe) return;

    if (!isTVPowered || isWatchTogetherOpen || isMusicOnTV) {
      if (wrapper) wrapper.style.display = 'none';
      try {
        iframe.contentWindow?.postMessage(JSON.stringify({ event: 'command', func: 'pauseVideo' }), '*');
        iframe.contentWindow?.postMessage(JSON.stringify({ event: 'command', func: 'mute' }), '*');
      } catch (e) {}
      return;
    }

    if (wrapper) wrapper.style.display = 'block';

    const vid = currentVideoState?.videoId;
    if (vid) {
      if (iframe.dataset.videoId !== vid) {
        iframe.dataset.videoId = vid;
        iframe.src = `https://www.youtube.com/embed/${vid}?autoplay=1&enablejsapi=1&playsinline=1&controls=0&mute=${isTVMuted ? '1' : '0'}&rel=0`;
      } else {
        try {
          iframe.contentWindow?.postMessage(JSON.stringify({ event: 'command', func: isTVMuted ? 'mute' : 'unMute' }), '*');
          iframe.contentWindow?.postMessage(JSON.stringify({ event: 'command', func: 'setVolume', args: [tvVolume] }), '*');
          if (currentVideoState.isPlaying) {
            iframe.contentWindow?.postMessage(JSON.stringify({ event: 'command', func: 'playVideo' }), '*');
          }
        } catch (e) {}
      }
    }
  }, [currentVideoState?.videoId, currentVideoState?.isPlaying, isTVPowered, isTVMuted, tvVolume, isWatchTogetherOpen, isMusicOnTV]);

  const handleSelectTVChannel = (preset) => {
    playCelebrateSound();
    const updated = {
      videoId: preset.id,
      title: preset.title,
      channel: preset.channel,
      duration: preset.duration,
      durationSec: preset.durationSec,
      category: preset.category,
      currentTime: 0,
      isPlaying: true,
      updatedAt: Date.now(),
      updatedBy: currentUser.name || 'Alex'
    };
    setCurrentVideoState(updated);
    saveYouTubeState(updated);
    // User interacted with TV presets -> enable sound
    setIsTVMuted(false);
    if (tvVolume === 0) setTvVolume(75);
    broadcastLiveEvent({
      type: 'YOUTUBE_WATCH_UPDATE',
      payload: updated
    });
  };

  const handlePlayCustomTVUrl = (link) => {
    const extractedId = extractYouTubeId(link);
    if (!extractedId) return false;
    playCelebrateSound();
    const updated = {
      videoId: extractedId,
      title: 'Your video',
      channel: 'YouTube',
      duration: 'Live / Video',
      durationSec: 300,
      category: 'Custom Video',
      currentTime: 0,
      isPlaying: true,
      updatedAt: Date.now(),
      updatedBy: currentUser.name || 'Alex'
    };
    setCurrentVideoState(updated);
    saveYouTubeState(updated);
    // User tuned custom video -> enable sound
    setIsTVMuted(false);
    if (tvVolume === 0) setTvVolume(75);
    broadcastLiveEvent({
      type: 'YOUTUBE_WATCH_UPDATE',
      payload: updated
    });
    return true;
  };

  const showMusicOnTV = () => { setIsTVMuted(true); setTvSource('music'); play(); };

  // Synchronize In-Room TV Background Audio Volume, Mute & Power in real time
  useEffect(() => {
    if (tvAudioIframeRef.current?.contentWindow) {
      try {
        const isMuted = isTVMuted || !isTVPowered || tvVolume === 0;
        tvAudioIframeRef.current.contentWindow.postMessage(
          JSON.stringify({
            event: 'command',
            func: isMuted ? 'mute' : 'unMute',
            args: []
          }),
          '*'
        );
        tvAudioIframeRef.current.contentWindow.postMessage(
          JSON.stringify({
            event: 'command',
            func: 'setVolume',
            args: [isMuted ? 0 : tvVolume]
          }),
          '*'
        );
        if (!isMuted) {
          tvAudioIframeRef.current.contentWindow.postMessage(
            JSON.stringify({
              event: 'command',
              func: 'playVideo',
              args: []
            }),
            '*'
          );
        }
      } catch (e) {}
    }
  }, [tvVolume, isTVMuted, isTVPowered, currentVideoState?.videoId]);

  // --- Room music: the Home playlist, only while you are in the room ---
  const isMusicPlayingRef = useRef(false);
  isMusicPlayingRef.current = music.playing || isLoFiPlaying;
  const wasToyStoryRef = useRef(false);
  const toyStorySongId = () => getQueue().find(s => /friend in me/i.test(s.title || ''))?.id;

  useEffect(() => {
    startHere(isToyStory ? toyStorySongId() : undefined);
    // After a page reload the browser blocks sound until the first tap
    const onFirstTap = (e) => {
      if (!isMusicOn() && !e.target.closest?.('[data-music]')) startHere();
    };
    window.addEventListener('pointerdown', onFirstTap, { once: true });
    return () => {
      window.removeEventListener('pointerdown', onFirstTap);
      stop();
    };
  }, []);

  // Switching to the Toy Story room starts its song
  useEffect(() => {
    if (isToyStory && !wasToyStoryRef.current && toyStorySongId()) startHere(toyStorySongId());
    wasToyStoryRef.current = Boolean(isToyStory);
  }, [isToyStory]);

  const changePov = (povId) => {
    setCameraPov(povId);
    playPopSound();
    const preset = CAMERA_POVS.find(p => p.id === povId);
    if (!preset) return;

    if (povId === 'fpv') {
      sceneState.current.isFPV = true;
      sceneState.current.isLerpingCam = false;
      if (sceneState.current.fpvOnlyMeshes) {
        sceneState.current.fpvOnlyMeshes.forEach(m => { m.visible = true; });
      }
      if (sceneState.current.camera) {
        sceneState.current.camera.fov = 70;
        sceneState.current.camera.updateProjectionMatrix();
      }
      if (sceneState.current.controls) {
        sceneState.current.controls.enabled = false;
      }
      const user = sceneState.current.userMesh;
      if (user) {
        if (user.userData?.head) {
          user.userData.head.visible = false;
        }
        sceneState.current.fpvYaw = user.rotation.y ? user.rotation.y - Math.PI : 0;
        sceneState.current.fpvPitch = 0;
        if (sceneState.current.camera) {
          sceneState.current.camera.rotation.order = 'YXZ';
          sceneState.current.camera.position.set(user.position.x, user.position.y + 1.25, user.position.z);
          sceneState.current.camera.rotation.set(0, sceneState.current.fpvYaw, 0);
        }
      }
      if (currentUser?.currentActivity !== 'roam') {
        updateUserActivity('roam');
      }
      showToast('Drag to look around, W A S D to walk');
      return;
    }

    // Exiting FPV to a 3rd-person preset
    if (sceneState.current.isFPV) {
      sceneState.current.isFPV = false;
      if (sceneState.current.fpvOnlyMeshes) {
        sceneState.current.fpvOnlyMeshes.forEach(m => { m.visible = false; });
      }
      if (sceneState.current.camera) {
        sceneState.current.camera.fov = 36;
        sceneState.current.camera.updateProjectionMatrix();
      }
      const user = sceneState.current.userMesh;
      if (user && user.userData?.head) {
        user.userData.head.visible = true;
      }
      if (sceneState.current.controls) {
        sceneState.current.controls.enabled = true;
      }
    }

    if (preset && sceneState.current.camera && sceneState.current.controls) {
      sceneState.current.targetCamPos = new THREE.Vector3(...preset.pos);
      sceneState.current.targetCamLookAt = new THREE.Vector3(...preset.target);
      sceneState.current.isLerpingCam = true;
    }
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // SCENE SETUP - Constant, calm cozy background (no glitching, always consistent)
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xF5F2EB);
    sceneState.current.scene = scene;
    sceneState.current.seatMeshes = [];

    // Clear any previous canvas element before adding new renderer (safe for StrictMode)
    while (container.firstChild) {
      container.removeChild(container.firstChild);
    }

    // CAMERA (With smooth OrbitControls and POV Presets)
    const width = container.clientWidth > 0 ? container.clientWidth : 800;
    const height = container.clientHeight > 0 ? container.clientHeight : 500;
    const aspect = width / height;
    const activePreset = CAMERA_POVS.find(p => p.id === cameraPov) || CAMERA_POVS[0];
    const isInitialFPV = (activePreset.id === 'fpv');
    const camera = new THREE.PerspectiveCamera(isInitialFPV ? 70 : 36, aspect, 0.1, 100);
    sceneState.current.isFPV = isInitialFPV;
    
    // Preserve orbital position if already orbited by user, otherwise apply active preset
    const prevPos = sceneState.current.camera ? sceneState.current.camera.position.clone() : null;
    const prevTarget = sceneState.current.controls ? sceneState.current.controls.target.clone() : null;

    if (prevPos && prevTarget && !isInitialFPV) {
      camera.position.copy(prevPos);
      camera.lookAt(prevTarget);
    } else {
      camera.position.set(...activePreset.pos);
      camera.lookAt(...activePreset.target);
    }
    sceneState.current.camera = camera;

    // RENDERER & HIGH-FIDELITY GRAPHICS PIPELINE (Optimized for instant load & 60fps)
    const renderer = new THREE.WebGLRenderer({ 
      antialias: true, 
      alpha: true,
      powerPreference: 'high-performance',
      precision: 'mediump'
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.96;
    container.appendChild(renderer.domElement);
    sceneState.current.renderer = renderer;

    // In-Room 3D Television Screen Projection Engine (CSS3DRenderer)
    const cssRenderer = new CSS3DRenderer();
    cssRenderer.setSize(width, height);
    cssRenderer.domElement.style.position = 'absolute';
    cssRenderer.domElement.style.top = '0';
    cssRenderer.domElement.style.left = '0';
    cssRenderer.domElement.style.width = '100%';
    cssRenderer.domElement.style.height = '100%';
    cssRenderer.domElement.style.pointerEvents = 'none';
    cssRenderer.domElement.style.overflow = 'hidden';
    cssRenderer.domElement.style.zIndex = '5';
    container.appendChild(cssRenderer.domElement);
    sceneState.current.cssRenderer = cssRenderer;

    const cssScene = new THREE.Scene();
    sceneState.current.cssScene = cssScene;

    // Physical Environment Map for specular reflections & realistic depth (Cached globally for instant startup)
    if (!cachedRoomEnvTexture) {
      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      pmremGenerator.compileEquirectangularShader();
      const roomEnv = new RoomEnvironment();
      cachedRoomEnvTexture = pmremGenerator.fromScene(roomEnv, 0.04).texture;
      cachedPmremGen = pmremGenerator;
    }
    scene.environment = cachedRoomEnvTexture;
    if ('environmentIntensity' in scene) {
      scene.environmentIntensity = 0.35;
    }

    // ORBIT CONTROLS for 360° Free Rotation, Smooth Damping, and Zoom
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI / 2 - 0.05; // Prevents camera from dipping beneath floor
    controls.minDistance = 1.6;
    controls.maxDistance = 16.0;
    if (prevTarget) {
      controls.target.copy(prevTarget);
    } else {
      controls.target.set(...activePreset.target);
    }
    controls.update();
    if (isInitialFPV) {
      controls.enabled = false;
    }
    sceneState.current.controls = controls;

    controls.addEventListener('start', () => {
      // User manually rotated or zoomed; stop preset auto-lerp
      sceneState.current.isLerpingCam = false;
    });

    // Helper to configure crisp, high-performance shadow maps
    const configureDirectionalShadow = (dirLight) => {
      dirLight.castShadow = true;
      dirLight.shadow.mapSize.width = 1024;
      dirLight.shadow.mapSize.height = 1024;
      dirLight.shadow.camera.near = 0.5;
      dirLight.shadow.camera.far = 28;
      dirLight.shadow.camera.left = -5.5;
      dirLight.shadow.camera.right = 5.5;
      dirLight.shadow.camera.top = 5.5;
      dirLight.shadow.camera.bottom = -5.5;
      dirLight.shadow.bias = -0.0001;
      dirLight.shadow.normalBias = 0.025;
      dirLight.shadow.radius = 4;
    };

    // UNIFIED COZY LIGHTING SYSTEM - Always optimal, warm, clear, and glitch-free
    const hemiLight = new THREE.HemisphereLight(0xFFF7EC, 0xCDB49A, 0.6);
    scene.add(hemiLight);

    const ambientLight = new THREE.AmbientLight(0xFFF8F0, 0.22);
    scene.add(ambientLight);

    const sunLight = new THREE.DirectionalLight(0xFFEFD2, 2.1);
    sunLight.position.set(6, 11, 7.5);
    configureDirectionalShadow(sunLight);
    scene.add(sunLight);

    // Soft sky fill to eliminate harsh dark shadows
    const skyFill = new THREE.DirectionalLight(0xEAF1FB, 0.35);
    skyFill.position.set(-5, 7.5, -4);
    scene.add(skyFill);

    // Warm bedside lamp glow for intimate cozy ambiance
    const bedsideLamp = new THREE.PointLight(0xFFA559, 1.15, 7.5, 1.1);
    bedsideLamp.position.set(-1.8, 1.4, -1.8);
    bedsideLamp.castShadow = true;
    bedsideLamp.shadow.mapSize.width = 512;
    bedsideLamp.shadow.mapSize.height = 512;
    bedsideLamp.shadow.bias = -0.0005;
    bedsideLamp.shadow.normalBias = 0.05; // without this, walls lit at a low angle get stripes
    scene.add(bedsideLamp);

    // Soft room center fill light for pleasant even illumination
    const centerFill = new THREE.PointLight(0xFFE8CC, 0.85, 8.5, 1.1);
    centerFill.position.set(0.2, 2.1, 0.2);
    scene.add(centerFill);

    // Consistent soothing distance fog
    scene.fog = new THREE.Fog(0xF5F2EB, 18, 38);

    // --- PRE-RENDER SLEEP ZZZ PARTICLES & PROPS (Cached for instant startup) ---
    sceneState.current.zzzTextures = getCachedZzzTextures();
    sceneState.current.floatingZzz = [];
    sceneState.current.alienMeshes = [];

    // --- ROOM INTERIOR GEOMETRY ---
    // If in partner room (Tokyo), default to tatami & linen walls
    const floorColorHex = roomMode === 'partner' 
      ? 0xDDD4B4 
      : isToyStory
        ? (toyStoryTheme === 'alien' ? 0x2D1B4E : 0xC68B59) // Warm amber oak wood floor like Andy's room!
        : parseInt((roomConfig.floorColor || '#EAD8C2').replace('#', '0x'), 16);

    const wallColorHex = roomMode === 'partner'
      ? 0xEDE7DF
      : parseInt((roomConfig.wallColor || '#E4ECE0').replace('#', '0x'), 16);

    // Floor
    const floorGeo = softBox(7, 0.2, 7);
    const floorMat = new THREE.MeshStandardMaterial({ 
      color: floorColorHex,
      roughness: 0.55,
      ...(roomMode === 'partner' ? {} : { map: plankWood() })
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.position.y = -0.1;
    floor.receiveShadow = true;
    scene.add(floor);

    // Tatami lines
    if (roomMode === 'partner') for (let i = -3.2; i <= 3.2; i += 0.8) {
      const plankLine = new THREE.Mesh(
        softBox(6.9, 0.01, 0.02),
        new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.07 })
      );
      plankLine.position.set(0, 0.01, i);
      scene.add(plankLine);
    }

    // Walls
    let wallMatLeft, wallMatBack, wallMatRight, wallMatFront;
    if (isToyStory) {
      if (toyStoryTheme === 'alien') {
        const alienWallMat = new THREE.MeshStandardMaterial({ color: 0x18103A, roughness: 0.7 });
        wallMatLeft = alienWallMat;
        wallMatBack = alienWallMat;
        wallMatRight = alienWallMat;
        wallMatFront = alienWallMat;
      } else {
        const sharedCloudTex = getCachedToyStoryCloudsTexture();
        wallMatLeft = new THREE.MeshStandardMaterial({ map: sharedCloudTex, roughness: 0.85 });
        wallMatBack = new THREE.MeshStandardMaterial({ map: sharedCloudTex, roughness: 0.85 });
        wallMatRight = new THREE.MeshStandardMaterial({ map: sharedCloudTex, roughness: 0.85 });
        wallMatFront = new THREE.MeshStandardMaterial({ map: sharedCloudTex, roughness: 0.85 });
      }
    } else {
      const defaultWallMat = new THREE.MeshStandardMaterial({ color: wallColorHex, roughness: 0.9, bumpMap: plasterGrain(), bumpScale: 1.2 });
      wallMatLeft = defaultWallMat;
      wallMatBack = defaultWallMat;
      wallMatRight = defaultWallMat;
      wallMatFront = defaultWallMat;
    }

    // Standard Dollhouse Cutaway Walls (Left & Back)
    // The left wall is built around the door opening. Each part keeps its place in the wallpaper
    for (const [z0, z1, y0] of [[-3.5, 0.59, -0.1], [1.81, 3.5, -0.1], [0.59, 1.81, 2.47]]) {
      const geo = new THREE.BoxGeometry(0.2, 4.1 - y0, z1 - z0);
      geo.translate(-3.5, (4.1 + y0) / 2, (z0 + z1) / 2);
      const { position, uv } = geo.attributes;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (3.5 - position.getZ(i)) / 7, (position.getY(i) + 0.1) / 4.2);
      const part = new THREE.Mesh(geo, wallMatLeft);
      part.receiveShadow = true;
      scene.add(part);
    }

    const backWall = new THREE.Mesh(softBox(7, 4.2, 0.2), wallMatBack);
    backWall.position.set(0, 2, -3.5);
    backWall.receiveShadow = true;
    scene.add(backWall);

    // Full Real Room Enclosure for First-Person View (Right wall, Front wall, Ceiling & Lamp)
    const rightWall = new THREE.Mesh(softBox(0.2, 4.2, 7), wallMatRight);
    rightWall.position.set(3.5, 2, 0);
    rightWall.receiveShadow = true;
    rightWall.visible = isInitialFPV;
    scene.add(rightWall);

    const frontWall = new THREE.Mesh(softBox(7, 4.2, 0.2), wallMatFront);
    frontWall.position.set(0, 2, 3.5);
    frontWall.receiveShadow = true;
    frontWall.visible = isInitialFPV;
    scene.add(frontWall);

    const ceilingMat = new THREE.MeshStandardMaterial({
      color: isToyStory && toyStoryTheme === 'alien' ? 0x130E26 : 0xFAF7F2,
      roughness: 0.95
    });
    const ceiling = new THREE.Mesh(softBox(7.2, 0.2, 7.2), ceilingMat);
    ceiling.position.set(0, 4.2, 0);
    ceiling.receiveShadow = true;
    ceiling.visible = isInitialFPV;
    scene.add(ceiling);

    const ceilingLampGroup = createCeilingLamp3D();
    ceilingLampGroup.visible = isInitialFPV;
    scene.add(ceilingLampGroup);

    // Baseboards (Split around bedroom door opening z: 0.49 to 1.91 on left wall for all themes)
    const trimColor = isToyStory ? 0xFDFBF7 : 0xC4B097;
    const baseboardLeftBack = new THREE.Mesh(
      softBox(0.25, 0.25, 3.99),
      new THREE.MeshStandardMaterial({ color: trimColor })
    );
    baseboardLeftBack.position.set(-3.4, 0.12, -1.505);
    scene.add(baseboardLeftBack);

    const baseboardLeftFront = new THREE.Mesh(
      softBox(0.25, 0.25, 1.59),
      new THREE.MeshStandardMaterial({ color: trimColor })
    );
    baseboardLeftFront.position.set(-3.4, 0.12, 2.705);
    scene.add(baseboardLeftFront);

    const baseboardBack = new THREE.Mesh(
      softBox(7, 0.25, 0.25),
      new THREE.MeshStandardMaterial({ color: trimColor })
    );
    baseboardBack.position.set(0, 0.12, -3.4);
    scene.add(baseboardBack);

    // FPV Right & Front Baseboards
    const baseboardRight = new THREE.Mesh(
      softBox(0.25, 0.25, 6.95),
      new THREE.MeshStandardMaterial({ color: trimColor })
    );
    baseboardRight.position.set(3.4, 0.12, 0);
    baseboardRight.visible = isInitialFPV;
    scene.add(baseboardRight);

    const baseboardFront = new THREE.Mesh(
      softBox(6.95, 0.25, 0.25),
      new THREE.MeshStandardMaterial({ color: trimColor })
    );
    baseboardFront.position.set(0, 0.12, 3.4);
    baseboardFront.visible = isInitialFPV;
    scene.add(baseboardFront);

    // Interactive Bedroom Door on Left Wall (Always present in all themes, swings open into room)
    const bedroomDoor = createBedroomDoor3D();
    bedroomDoor.position.set(-3.38, 0, 1.2);
    bedroomDoor.rotation.y = Math.PI / 2;
    scene.add(bedroomDoor);
    sceneState.current.doorMesh = bedroomDoor;

    // FPV Only Meshes (hidden in 3rd-person isometric view, fully rendered in First-Person View)
    const fpvMeshes = [rightWall, frontWall, ceiling, ceilingLampGroup, baseboardRight, baseboardFront];
    fpvMeshes.forEach(m => {
      m.visible = isInitialFPV;
    });
    sceneState.current.fpvOnlyMeshes = fpvMeshes;

    // --- SPECIAL EDITION: TOY STORY & ALIEN ROOM ---
    if (isToyStory) {
      if (toyStoryTheme === 'andy') {
        // Lower half white beadboard wainscoting paneling (From Image 1)
        const wainscotBack = createWainscotingPanels(7.0, 1.15);
        wainscotBack.position.set(0, 0, -3.38);
        scene.add(wainscotBack);

        // Left wall wainscoting split around Andy's bedroom door (door at z = 1.2, width 1.42m from z: 0.49 to 1.91)
        const wainscotLeftBack = createWainscotingPanels(3.99, 1.15);
        wainscotLeftBack.position.set(-3.38, 0, -1.505);
        wainscotLeftBack.rotation.y = Math.PI / 2;
        scene.add(wainscotLeftBack);

        const wainscotLeftFront = createWainscotingPanels(1.59, 1.15);
        wainscotLeftFront.position.set(-3.38, 0, 2.705);
        wainscotLeftFront.rotation.y = Math.PI / 2;
        scene.add(wainscotLeftFront);

        // Right & Front wall wainscoting for First-Person View
        const wainscotRight = createWainscotingPanels(7.0, 1.15);
        wainscotRight.position.set(3.38, 0, 0);
        wainscotRight.rotation.y = -Math.PI / 2;
        wainscotRight.visible = isInitialFPV;
        scene.add(wainscotRight);
        sceneState.current.fpvOnlyMeshes.push(wainscotRight);

        const wainscotFront = createWainscotingPanels(7.0, 1.15);
        wainscotFront.position.set(0, 0, 3.38);
        wainscotFront.rotation.y = Math.PI;
        wainscotFront.visible = isInitialFPV;
        scene.add(wainscotFront);
        sceneState.current.fpvOnlyMeshes.push(wainscotFront);

        // Andy's Classic Wooden Spindle Bed with Cowboy Quilt (From Image 1)
        const andyBed = createAndyBed3D();
        andyBed.position.set(-1.8, 0, -1.6);
        scene.add(andyBed);
        sceneState.current.seatMeshes.push(andyBed); andyBed.userData.seat = 'bed';

        // Andy's White 4-Drawer Dresser with Desk Globe & Red Lamp (From Image 1)
        const andyDresser = createAndyDresser3D();
        andyDresser.position.set(1.5, 0, -2.4);
        scene.add(andyDresser);

        // Woody "ABC ROUNDUP" Poster on back wall (From Image 1)
        const woodyTex = createWoodyPosterTexture();
        const woodyPoster = new THREE.Mesh(
          new THREE.PlaneGeometry(1.05, 1.4),
          new THREE.MeshBasicMaterial({ map: woodyTex })
        );
        woodyPoster.position.set(1.5, 2.15, -3.37);
        scene.add(woodyPoster);

        // Round Braided Rug on the floor (From Image 1)
        const roundRug = createRoundAndyRug3D(1.4);
        roundRug.position.set(0.15, 0, 0.35);
        scene.add(roundRug);

        // 3D Interactive Three-Eyed Alien Toy Buddy (From Image 2)
        const alienBuddy = createAlien3D({
          scale: 0.9,
          pose: 'wave',
          name: 'Alien Toy Buddy',
        });
        alienBuddy.position.set(1.7, 0, 0.5);
        alienBuddy.rotation.y = -Math.PI * 0.35;
        scene.add(alienBuddy);
        sceneState.current.alienMeshes.push(alienBuddy);

        // Second mini Alien companion near the bed/toy area
        const alienMini = createAlien3D({
          scale: 0.72,
          pose: 'cheer',
          name: 'Little Green Pal',
        });
        alienMini.position.set(-0.35, 0, -0.6);
        alienMini.rotation.y = Math.PI * 0.22;
        scene.add(alienMini);
        sceneState.current.alienMeshes.push(alienMini);

      } else {
        // --- ALIEN PIZZA PLANET SUB-THEME ---
        // Glowing Neon Stars on back wall
        for (let i = 0; i < 18; i++) {
          const star = new THREE.Mesh(
            softBall(0.045, 8, 8),
            new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0x93E02A : 0xF4D03F })
          );
          star.position.set(-3 + (i % 6) * 1.2, 1.7 + Math.floor(i / 6) * 0.7, -3.38);
          scene.add(star);
        }

        // Pizza Planet Rocket Ship in corner
        const rocket = createPizzaPlanetRocket3D();
        rocket.position.set(2.4, 0, -2.4);
        rocket.rotation.y = -Math.PI * 0.25;
        scene.add(rocket);

        // "THE CLAW" hanging from ceiling with spotlight!
        const theClaw = createTheClaw3D();
        theClaw.position.set(0, 3.2, -0.6);
        scene.add(theClaw);

        // Trio of Three-Eyed Aliens worshipping "The Claaaw!" (From Image 2)
        const alienCenter = createAlien3D({
          scale: 1.0,
          pose: 'claw',
          name: 'The Chosen One',
        });
        alienCenter.position.set(0, 0, -0.6);
        scene.add(alienCenter);
        sceneState.current.alienMeshes.push(alienCenter);

        const alienLeft = createAlien3D({
          scale: 0.88,
          pose: 'claw',
          name: 'Alien Brother',
        });
        alienLeft.position.set(-0.65, 0, -0.45);
        alienLeft.rotation.y = 0.35;
        scene.add(alienLeft);
        sceneState.current.alienMeshes.push(alienLeft);

        const alienRight = createAlien3D({
          scale: 0.88,
          pose: 'claw',
          name: 'Alien Sister',
        });
        alienRight.position.set(0.65, 0, -0.45);
        alienRight.rotation.y = -0.35;
        scene.add(alienRight);
        sceneState.current.alienMeshes.push(alienRight);

        // Andy's Bed so characters can sleep in Pizza Planet edition too
        const andyBed = createAndyBed3D();
        andyBed.position.set(-1.8, 0, -1.6);
        scene.add(andyBed);
        sceneState.current.seatMeshes.push(andyBed); andyBed.userData.seat = 'bed';

        // Round rug underneath the Aliens
        const roundRug = createRoundAndyRug3D(1.6);
        roundRug.position.set(0, 0, -0.6);
        scene.add(roundRug);
      }
    }

    // --- COZY BED (FOR PERSONAL BEDROOMS: PARTNER & MINE) ---
    if (roomMode === 'partner' || roomMode === 'mine') {
      const bedGroup = createBed3D(roomMode === 'partner' ? 0x8FA48F : 0x5B7A68);
      bedGroup.position.set(-1.8, 0, -1.6);
      scene.add(bedGroup);
      sceneState.current.seatMeshes.push(bedGroup); bedGroup.userData.seat = 'bed';

      // Cozy Bedroom Armchair for Chill & Coffee
      const armchair = createArmchair(roomMode === 'partner' ? 0xA8B9A0 : 0xCE7E60);
      armchair.position.set(1.7, 0, -1.2);
      armchair.rotation.y = -Math.PI * 0.25;
      scene.add(armchair);
      sceneState.current.seatMeshes.push(armchair); armchair.userData.seat = 'armchair';

      // Small Side Table beside Armchair
      const sideTable = createSmallSideTable(0xDECDBC);
      sideTable.position.set(2.25, 0, -0.85);
      scene.add(sideTable);

      const sideMug = createMug(roomMode === 'partner' ? 0x34445C : 0xA8B9A0);
      sideMug.position.set(2.25, 0.394, -0.85);
      scene.add(sideMug);
    }

    // --- SHARED LIVING ROOM (SOFA & CENTER COFFEE TABLE) ---
    if (roomMode === 'shared' && !isToyStory) {
      const sofaColorHex = parseInt((roomConfig.sofaColor || '#9CB094').replace('#', '0x'), 16);
      const sofaGroup = createSofa3D(sofaColorHex);
      sofaGroup.position.set(0.0, 0, -1.8);
      scene.add(sofaGroup);
      sceneState.current.seatMeshes.push(sofaGroup); sofaGroup.userData.seat = 'sofa';

      // Compact, Perfectly Positioned Coffee Table (directly in front of sofa at z = -0.85)
      const tableGroup = createCoffeeTable3D();
      tableGroup.position.set(0.0, 0, -0.85);
      scene.add(tableGroup);
    }

    // Gramophone & Vinyl player (Lo-fi music station)
    if (!isToyStory) {
      const credenza = createCredenza3D();
      if (roomMode === 'shared') credenza.position.set(-2.5, 0, -2.5);
      else {
        // In personal bedrooms: placed safely against left wall, clear of bedroom door at z = 1.2
        credenza.position.set(-2.85, 0, -0.65);
        credenza.rotation.y = Math.PI / 2;
      }
      scene.add(credenza);
      sceneState.current.recordPlayer = credenza.userData.player;
    }

    // --- DECORATIVE PLANT (BONSAI FOR PARTNER TOKYO ROOM) ---
    if (roomMode === 'partner') {
      const plantGroup = createBonsai3D();
      plantGroup.position.set(2.6, 0, -2.4);
      scene.add(plantGroup);
    }

    // --- ARCHED WINDOW OUTLOOK ---
    if (!isToyStory) {
      const placeForWindow = roomMode === 'partner' ? 'tokyo' : (roomConfig.placeId || 'cabin');
      const windowTexture = createWindowTexture(placeForWindow, 'morning');
      const glass = new THREE.Mesh(
        new THREE.PlaneGeometry(1.6, 2.2),
        new THREE.MeshBasicMaterial({ map: windowTexture })
      );
      glass.position.set(0, 2.3, -3.39);
      scene.add(glass);
    }

    // --- FAIRY STRING LIGHTS ---
    if (roomConfig.hasFairyLights && roomMode !== 'partner' && !isToyStory) {
      const stringGeo = new THREE.BufferGeometry();
      const stringPoints = [];
      for (let i = 0; i <= 24; i++) {
        const sx = -3.2 + (i / 24) * 6.4;
        const sy = 3.35 - Math.sin((i / 24) * Math.PI) * 0.42;
        stringPoints.push(new THREE.Vector3(sx, sy, -3.42));
      }
      stringGeo.setFromPoints(stringPoints);
      const stringMat = new THREE.LineBasicMaterial({ color: 0xD4C49C, transparent: true, opacity: 0.7 });
      const stringLine = new THREE.Line(stringGeo, stringMat);
      scene.add(stringLine);

      // Light bulbs
      const bulbGeo = softBall(0.045, 8, 8);
      const bulbMat = new THREE.MeshStandardMaterial({
        color: 0xFFF2AA,
        emissive: 0xFFAA33,
        emissiveIntensity: 1.2
      });
      for (let i = 1; i < 24; i += 2) {
        const sx = -3.2 + (i / 24) * 6.4;
        const sy = 3.35 - Math.sin((i / 24) * Math.PI) * 0.42;
        const bulb = new THREE.Mesh(bulbGeo, bulbMat);
        bulb.position.set(sx, sy, -3.41);
        scene.add(bulb);
      }
      const fairyPointLight = new THREE.PointLight(0xFFAA44, 0.5, 6);
      fairyPointLight.position.set(0, 3.0, -3.1);
      scene.add(fairyPointLight);
    }

    // --- COZY FIREPLACE ---
    if (roomConfig.hasFireplace && roomMode !== 'partner' && !isToyStory) {
      const fpGroup = createFireplace3D();
      // Fireplace warm glow
      const fireLight = new THREE.PointLight(0xFF6600, 0.8, 4.5);
      fireLight.position.set(0, 0.4, 0.3);
      fpGroup.add(fireLight);

      fpGroup.position.set(2.8, 0, 0.8);
      fpGroup.rotation.y = -Math.PI * 0.5;
      scene.add(fpGroup);
    }

    // --- AREA RUG ---
    if (roomConfig.rugColor && roomConfig.rugColor !== 'transparent' && roomMode !== 'partner' && !isToyStory) {
      const rugColorHex = parseInt((roomConfig.rugColor || '#DDD1B8').replace('#', '0x'), 16);
      const rugMesh = createRug3D(rugColorHex);
      rugMesh.position.set(roomMode === 'shared' ? 0 : 0.6, 0, roomMode === 'shared' ? -0.7 : 0.2);
      scene.add(rugMesh);
    }

    // --- SIMCITY CUSTOM DECORATIONS ---
    sceneState.current.tvMeshes = [];
    sceneState.current.decorationMeshes = [];
    let drag = null; // the piece of furniture under the finger

    // Moves, adds and removes only what changed, so the room does not blink while you decorate
    const syncDecorations = (items) => {
      const old = [...sceneState.current.decorationMeshes];
      const meshes = items.map((item) => {
        const i = old.findIndex((m) => m.userData.decorationId === item.id && m.userData.decorationType === item.type);
        const mesh = i < 0 ? createCustomDecorationMesh(item) : old.splice(i, 1)[0];
        if (i < 0) scene.add(mesh);
        if (drag?.mesh !== mesh) {
          mesh.position.set(item.x || 0, 0, item.z || 0);
          mesh.rotation.y = item.rotation || 0;
        }
        return mesh;
      });
      old.forEach((mesh) => {
        scene.remove(mesh);
        mesh.traverse((o) => { o.geometry?.dispose(); });
      });
      sceneState.current.decorationMeshes = meshes;
      const tvs = meshes.filter((m) => m.userData.isTV);
      const newTV = tvs[0] !== sceneState.current.tvMeshes[0];
      sceneState.current.tvMeshes = tvs;
      if (newTV) mountTVScreen();
    };
    sceneState.current.syncDecorations = syncDecorations;

    const mountTVScreen = () => {
      // Mount In-Room 3D TV Screen Object in CSS3D Scene
      if (sceneState.current.tvCssObject && sceneState.current.cssScene) {
        sceneState.current.cssScene.remove(sceneState.current.tvCssObject);
        sceneState.current.tvCssObject = null;
        sceneState.current.tvIframe = null;
        sceneState.current.tvWrapper = null;
      }

      const activeTvMesh = sceneState.current.tvMeshes?.[0];
      if (activeTvMesh && sceneState.current.cssScene) {
        const isRetro = activeTvMesh.userData?.tvType === 'retro';
      
        const wrapper = document.createElement('div');
        wrapper.id = 'lovi-room-tv-css3d-screen';
        wrapper.style.width = isRetro ? '640px' : '960px';
        wrapper.style.height = isRetro ? '480px' : '540px';
        wrapper.style.backgroundColor = '#000000';
        wrapper.style.borderRadius = isRetro ? '24px' : '4px';
        wrapper.style.overflow = 'hidden';
        wrapper.style.pointerEvents = 'none';
        wrapper.style.backfaceVisibility = 'hidden';
        wrapper.style.boxShadow = isRetro 
          ? 'inset 0 0 35px rgba(0,0,0,0.85), 0 0 20px rgba(0,0,0,0.8)' 
          : '0 0 25px rgba(0,0,0,0.7)';
      
        const iframe = document.createElement('iframe');
        iframe.id = 'lovi-room-tv-iframe';
        iframe.style.width = '100%';
        iframe.style.height = '100%';
        iframe.style.border = 'none';
        iframe.style.pointerEvents = 'none';
        iframe.referrerPolicy = 'strict-origin-when-cross-origin';
        iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      
        const currentVid = currentVideoStateRef.current?.videoId;
        const initialMuted = isTVMutedRef.current || !isTVPoweredRef.current;
        if (currentVid && isTVPoweredRef.current && !isMusicOnTVRef.current) {
          iframe.src = `https://www.youtube.com/embed/${currentVid}?autoplay=1&enablejsapi=1&playsinline=1&controls=0&mute=${initialMuted ? '1' : '0'}&rel=0`;
          iframe.dataset.videoId = currentVid;
        }
        wrapper.appendChild(iframe);
      
        const cssObject = new CSS3DObject(wrapper);
        const scaleFactor = isRetro ? (0.58 / 640) : (1.18 / 960);
        cssObject.scale.set(scaleFactor, scaleFactor, scaleFactor);
      
        sceneState.current.cssScene.add(cssObject);
        sceneState.current.tvCssObject = cssObject;
        sceneState.current.tvIframe = iframe;
        sceneState.current.tvWrapper = wrapper;
        tvAudioIframeRef.current = iframe;
      }
    };
    syncDecorations(decorRef.current.decorations);

    // The outline on the floor under the chosen piece of furniture, in its real size
    const outline = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false }));
    outline.position.y = 0.03;
    outline.visible = false;
    scene.add(outline);
    const showOutline = (mesh) => {
      outline.visible = Boolean(mesh);
      if (!mesh) return;
      const type = mesh.userData.decorationType;
      if (outline.userData.type !== type) {
        outline.userData.type = type;
        const corners = cornersOf({ type }).map(([x, z]) => new THREE.Vector2(x + Math.sign(x) * 0.09, z + Math.sign(z) * 0.09));
        const frame = new THREE.Shape(corners);
        frame.holes = [new THREE.Path(cornersOf({ type }).map(([x, z]) => new THREE.Vector2(x + Math.sign(x) * 0.04, z + Math.sign(z) * 0.04)))];
        outline.geometry.dispose();
        outline.geometry = new THREE.ShapeGeometry(frame).rotateX(Math.PI / 2);
      }
      const { x, z } = mesh.position;
      outline.position.set(x, 0.03, z);
      outline.rotation.y = mesh.rotation.y;
      const { decorations: items, fixedItems: fixed } = decorRef.current;
      outline.material.color.set(isBlocked({ id: mesh.userData.decorationId, type, x, z, rotation: mesh.rotation.y }, items, fixed) ? 0xC8502E : 0x3E8E5A);
    };

    // Name label helper with dynamic auto-sizing activity badge
    const makeNameSprite = (name, badge = null) => {
      const displayText = badge ? `${name} • ${badge}` : name;

      // 1. Measure text accurately first
      const measureCanvas = document.createElement('canvas');
      const measureCtx = measureCanvas.getContext('2d');
      measureCtx.font = 'bold 20px "Plus Jakarta Sans", sans-serif';
      const textMetrics = measureCtx.measureText(displayText);
      const textWidth = Math.ceil(textMetrics.width);

      // 2. Compute dynamic pill dimensions with generous horizontal breathing room
      // Cap radius is pillHeight / 2 = 24px. Adding 56px total padding ensures at least 28px breathing room from the curved edges.
      const pillHeight = 48;
      const horizontalPadding = 56;
      const pillWidth = Math.max(160, textWidth + horizontalPadding);
      
      const margin = 10; // margin around pill for stroke
      const canvasWidth = pillWidth + margin * 2;
      const canvasHeight = pillHeight + margin * 2;

      // 3. Render at 2x resolution for retina-crispness in 3D
      const scale = 2;
      const canvas = document.createElement('canvas');
      canvas.width = canvasWidth * scale;
      canvas.height = canvasHeight * scale;
      const ctx = canvas.getContext('2d');
      ctx.scale(scale, scale);

      const pillX = margin;
      const pillY = margin;
      const radius = pillHeight / 2;

      // Draw pill background
      ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
      ctx.beginPath();
      ctx.roundRect(pillX, pillY, pillWidth, pillHeight, radius);
      ctx.fill();

      // Draw border
      ctx.strokeStyle = badge ? '#E07A5F' : '#A8B9A0';
      ctx.lineWidth = 3.5;
      ctx.stroke();

      // Draw text centered precisely inside the pill
      ctx.fillStyle = '#232B2B';
      ctx.font = 'bold 20px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(displayText, canvasWidth / 2, canvasHeight / 2);

      const texture = new THREE.CanvasTexture(canvas);
      texture.minFilter = THREE.LinearFilter;
      texture.generateMipmaps = false;

      const spriteMat = new THREE.SpriteMaterial({ map: texture, depthTest: false });
      const sprite = new THREE.Sprite(spriteMat);
      
      // Keep vertical height in world units consistent while scaling width proportionally
      const worldHeight = 0.28;
      const worldWidth = worldHeight * (canvasWidth / canvasHeight);
      sprite.scale.set(worldWidth, worldHeight, 1);
      sprite.position.set(0, 2.15, 0);
      return sprite;
    };

    // ROOM OCCUPANCY:
    // Both user and partner are ALWAYS visible so they can see each other and interact in ALL rooms!
    const showUser = true;
    const showPartner = true;

    // Activity animation is only shown in their own room!
    // In shared room (and visiting partner's room), animations are strictly based on character movement.
    const userActivity = roomMode === 'mine'
      ? getEffectiveActivity(currentUser)
      : 'roam';

    const partnerActivity = roomMode === 'partner'
      ? ((!effectiveIsPartnerOnline && isSleeping) ? 'sleep' : getEffectiveActivity(partner))
      : 'roam';

    // Helper to spawn activity stations, props, and face avatars forward & towards each other
    const applyCharacterActivity = (avatarMesh, role, activity, isSleepingStatus) => {
      const isPersonalRoom = roomMode === 'partner' || roomMode === 'mine';

      // Reset all bone/joint rotations & scales
      if (avatarMesh.userData.legL) {
        avatarMesh.userData.legL.rotation.set(0, 0, 0);
        avatarMesh.userData.legL.position.set(-0.14, 0.32, 0);
      }
      if (avatarMesh.userData.legR) {
        avatarMesh.userData.legR.rotation.set(0, 0, 0);
        avatarMesh.userData.legR.position.set(0.14, 0.32, 0);
      }
      if (avatarMesh.userData.armL) {
        avatarMesh.userData.armL.rotation.set(0, 0, 0);
      }
      if (avatarMesh.userData.armR) {
        avatarMesh.userData.armR.rotation.set(0, 0, 0);
      }
      if (avatarMesh.userData.body) {
        avatarMesh.userData.body.rotation.set(0, 0, 0);
        avatarMesh.userData.body.scale.set(1, 1, 1);
      }
      if (avatarMesh.userData.head) {
        avatarMesh.userData.head.rotation.set(0, 0, 0);
        avatarMesh.userData.head.position.set(0, 1.25, 0);
      }
      avatarMesh.rotation.set(0, 0, 0);
      avatarMesh.position.set(0, 0, 0);

      // Determine open floor base position for study/gym/roam:
      let basePos = { x: 0, z: 0 };
      let baseRotY = 0;

      if (isToyStory) {
        if (role === 'partner') {
          basePos = sceneState.current.partnerTargetPos || { x: 1.35, z: 0.35 };
          baseRotY = -0.25;
        } else {
          basePos = { x: 0.2, z: 1.15 };
          baseRotY = 0.3;
        }
      } else if (roomMode === 'partner') {
        if (role === 'partner') {
          // Partner Sam in their own Tokyo room
          basePos = sceneState.current.partnerTargetPos || { x: 1.35, z: 0.35 };
          baseRotY = 0;
        } else {
          // Alex visiting partner's room: stands in open front room facing partner
          basePos = { x: 0.1, z: 1.15 };
          baseRotY = 0.3;
        }
      } else if (roomMode === 'mine') {
        if (role === 'user') {
          basePos = sceneState.current.userTargetPos || { x: 0.55, z: 0.35 };
          baseRotY = 0;
        } else {
          // Partner visiting user's personal room: stands nearby facing user!
          basePos = sceneState.current.partnerTargetPos || { x: 1.1, z: 0.85 };
          baseRotY = typeof sceneState.current.partnerTargetRotY === 'number' ? sceneState.current.partnerTargetRotY : -Math.PI * 0.35;
        }
      } else {
        // Shared Living Room: Alex on left station, Sam on right station (respects live target pos)
        if (role === 'user') {
          basePos = sceneState.current.userTargetPos || { x: -1.35, z: 0.35 };
          baseRotY = 0.20;
        } else {
          basePos = sceneState.current.partnerTargetPos || { x: 1.35, z: 0.35 };
          baseRotY = typeof sceneState.current.partnerTargetRotY === 'number' ? sceneState.current.partnerTargetRotY : -0.20;
        }
      }

      // --- ACTIVITY 1: SLEEP / ASLEEP ---
      if ((!effectiveIsPartnerOnline && activity === 'sleep') || (!effectiveIsPartnerOnline && isSleepingStatus)) {
        const charName = role === 'user' ? `${currentUser.name} (You)` : partner.name;

        if (isPersonalRoom || isToyStory) {
          // Resting comfortably in bed (-1.8, 0, -1.6)
          // Head rests on pillow at z = -2.32, face looking up peacefully, feet at z = -1.05 under quilt
          avatarMesh.position.set(-1.8, 0.38, -1.05);
          avatarMesh.rotation.set(-Math.PI / 2, 0, 0);
          if (isPersonalRoom && avatarMesh.userData.head) avatarMesh.userData.head.rotation.x = 0.6; // propped up on the pillow

          if (avatarMesh.userData.armL) avatarMesh.userData.armL.rotation.x = -0.3;
          if (avatarMesh.userData.armR) avatarMesh.userData.armR.rotation.x = -0.3;

          const sleepSprite = makeNameSprite(charName, 'Asleep');
          sleepSprite.position.set(-1.8, 1.15, -2.25);
          scene.add(sleepSprite);
          sceneState.current.activityProps.push(sleepSprite);
          if (isPersonalRoom && !isToyStory) {
            const quilt = createSleeperQuilt3D(roomMode === 'partner' ? 0x8FA48F : 0x5B7A68);
            quilt.position.set(-1.8, 0, -1.6);
            scene.add(quilt);
            sceneState.current.activityProps.push(quilt);
          }

          if (role === 'user') {
            sceneState.current.userPos = { x: -1.8, z: -1.05 };
            sceneState.current.userTargetPos = { x: -1.8, z: -1.05 };
          } else {
            sceneState.current.partnerPos = { x: -1.8, z: -1.05 };
          }
          return;
        } else {
          // Shared Living Room: Power nap on sofa
          const sofaX = role === 'user' ? -0.65 : 0.65;
          avatarMesh.position.set(sofaX, 0.28, -1.45);
          avatarMesh.rotation.y = role === 'user' ? 0.15 : -0.15;
          if (avatarMesh.userData.legL) avatarMesh.userData.legL.rotation.x = -1.45;
          if (avatarMesh.userData.legR) avatarMesh.userData.legR.rotation.x = -1.45;
          if (avatarMesh.userData.head) avatarMesh.userData.head.rotation.z = role === 'user' ? 0.22 : -0.22;
          avatarMesh.add(makeNameSprite(charName, 'Power Nap'));

          if (role === 'user') {
            sceneState.current.userPos = { x: sofaX, z: -1.45 };
            sceneState.current.userTargetPos = { x: sofaX, z: -1.45 };
          } else {
            sceneState.current.partnerPos = { x: sofaX, z: -1.45 };
          }
          return;
        }
      }

      // --- ACTIVITY 2: COFFEE / TEA BREAK ---
      if (activity === 'coffee') {
        const charName = role === 'user' ? `${currentUser.name} (You)` : partner.name;
        if (isPersonalRoom) {
          // Seated in cozy armchair at (1.7, 0, -1.2)
          avatarMesh.position.set(1.7, 0.09, -1.2);
          avatarMesh.rotation.y = -Math.PI * 0.25;
        } else {
          // Seated on shared sofa
          const sofaX = role === 'user' ? -0.65 : 0.65;
          avatarMesh.position.set(sofaX, 0.26, -1.45);
          avatarMesh.rotation.y = role === 'user' ? 0.15 : -0.15;
        }

        if (avatarMesh.userData.legL) avatarMesh.userData.legL.rotation.x = -1.45;
        if (avatarMesh.userData.legR) avatarMesh.userData.legR.rotation.x = -1.45;
        if (avatarMesh.userData.armL) avatarMesh.userData.armL.rotation.x = -0.3;
        if (avatarMesh.userData.armR) avatarMesh.userData.armR.rotation.x = -0.65;

        const teacup = createTeacupModel();
        teacup.position.set(0.08, -0.42, 0.08);
        (avatarMesh.userData.handR || avatarMesh.userData.armR).add(teacup);

        avatarMesh.add(makeNameSprite(charName, 'Coffee Break'));
      }

      // --- ACTIVITY 3: LO-FI CHILL ---
      else if (activity === 'chill') {
        const charName = role === 'user' ? `${currentUser.name} (You)` : partner.name;
        if (isPersonalRoom) {
          // Seated in cozy armchair at (1.7, 0, -1.2)
          avatarMesh.position.set(1.7, 0.09, -1.2);
          avatarMesh.rotation.y = -Math.PI * 0.25;
        } else {
          // Seated on shared sofa
          const sofaX = role === 'user' ? -0.65 : 0.65;
          avatarMesh.position.set(sofaX, 0.26, -1.45);
          avatarMesh.rotation.y = role === 'user' ? 0.15 : -0.15;
        }

        if (avatarMesh.userData.legL) avatarMesh.userData.legL.rotation.x = -1.45;
        if (avatarMesh.userData.legR) avatarMesh.userData.legR.rotation.x = -1.45;
        if (avatarMesh.userData.armL) avatarMesh.userData.armL.rotation.x = -0.35;
        if (avatarMesh.userData.armR) avatarMesh.userData.armR.rotation.x = -0.35;

        const hp = createHeadphones(role === 'user' ? 0xA8B9A0 : 0x34445C);
        avatarMesh.userData.headGroup.add(hp);

        avatarMesh.add(makeNameSprite(charName, 'Lo-Fi Chill'));
      }

      // --- ACTIVITY 4: PLAY LAPTOP ---
      else if (activity === 'laptop') {
        const charName = role === 'user' ? `${currentUser.name} (You)` : partner.name;
        const fwdX = Math.sin(baseRotY);
        const fwdZ = Math.cos(baseRotY);
        const deskDist = 0.54;
        const deskX = basePos.x + fwdX * deskDist;
        const deskZ = basePos.z + fwdZ * deskDist;

        // Wooden study chair
        const chair = createStudyChair(role === 'user' ? 0xA67B5B : 0x8C6D53);
        chair.position.set(basePos.x, 0, basePos.z);
        chair.rotation.y = baseRotY;
        scene.add(chair);
        sceneState.current.activityProps.push(chair);

        // Wooden study desk
        const desk = createStudyDesk(role === 'user' ? 0xC4A482 : 0xB09378);
        desk.position.set(deskX, 0, deskZ);
        desk.rotation.y = baseRotY;
        scene.add(desk);
        sceneState.current.activityProps.push(desk);

        // Laptop model on desk (resting properly on top of desk surface, facing user)
        const laptop = createLaptopModel();
        laptop.position.set(deskX - fwdX * 0.06, 0.48, deskZ - fwdZ * 0.06);
        laptop.rotation.y = baseRotY + Math.PI;
        scene.add(laptop);
        sceneState.current.activityProps.push(laptop);

        // Character seated naturally in chair with feet on floor under desk
        avatarMesh.position.set(basePos.x, 0.01, basePos.z);
        avatarMesh.rotation.y = baseRotY;
        if (avatarMesh.userData.legL) {
          avatarMesh.userData.legL.rotation.x = -0.22;
          avatarMesh.userData.legL.rotation.z = -0.05;
        }
        if (avatarMesh.userData.legR) {
          avatarMesh.userData.legR.rotation.x = -0.22;
          avatarMesh.userData.legR.rotation.z = 0.05;
        }
        if (avatarMesh.userData.armL) {
          avatarMesh.userData.armL.rotation.x = -1.02;
          avatarMesh.userData.armL.rotation.y = 0.28;
          avatarMesh.userData.armL.rotation.z = 0.14;
        }
        if (avatarMesh.userData.armR) {
          avatarMesh.userData.armR.rotation.x = -1.02;
          avatarMesh.userData.armR.rotation.y = -0.28;
          avatarMesh.userData.armR.rotation.z = -0.14;
        }

        avatarMesh.add(makeNameSprite(charName, 'Play Laptop'));
      }

      // --- ACTIVITY 5: HAVING CLASS / STUDY ---
      else if (activity === 'class') {
        const charName = role === 'user' ? `${currentUser.name} (You)` : partner.name;
        const fwdX = Math.sin(baseRotY);
        const fwdZ = Math.cos(baseRotY);
        const deskDist = 0.54;
        const deskX = basePos.x + fwdX * deskDist;
        const deskZ = basePos.z + fwdZ * deskDist;

        const chair = createStudyChair(role === 'user' ? 0xA67B5B : 0x8C6D53);
        chair.position.set(basePos.x, 0, basePos.z);
        chair.rotation.y = baseRotY;
        scene.add(chair);
        sceneState.current.activityProps.push(chair);

        const desk = createStudyDesk(role === 'user' ? 0xC4A482 : 0xB09378);
        desk.position.set(deskX, 0, deskZ);
        desk.rotation.y = baseRotY;
        scene.add(desk);
        sceneState.current.activityProps.push(desk);

        const studyStuff = createStudyMaterials();
        studyStuff.position.set(deskX - fwdX * 0.06, 0.48, deskZ - fwdZ * 0.06);
        studyStuff.rotation.y = baseRotY;
        scene.add(studyStuff);
        sceneState.current.activityProps.push(studyStuff);

        const pen = createHandPen(role === 'user' ? 0x34445C : 0x6D4C41);
        pen.position.set(0.08, -0.42, 0.06);
        pen.rotation.x = -Math.PI / 4;
        (avatarMesh.userData.handR || avatarMesh.userData.armR).add(pen);

        // Character seated naturally in chair with feet on floor under desk
        avatarMesh.position.set(basePos.x, 0.01, basePos.z);
        avatarMesh.rotation.y = baseRotY;
        if (avatarMesh.userData.legL) {
          avatarMesh.userData.legL.rotation.x = -0.22;
          avatarMesh.userData.legL.rotation.z = -0.05;
        }
        if (avatarMesh.userData.legR) {
          avatarMesh.userData.legR.rotation.x = -0.22;
          avatarMesh.userData.legR.rotation.z = 0.05;
        }
        if (avatarMesh.userData.armL) {
          avatarMesh.userData.armL.rotation.x = -1.0;
          avatarMesh.userData.armL.rotation.y = 0.28;
          avatarMesh.userData.armL.rotation.z = 0.16;
        }
        if (avatarMesh.userData.armR) {
          avatarMesh.userData.armR.rotation.x = -1.05;
          avatarMesh.userData.armR.rotation.y = -0.25;
          avatarMesh.userData.armR.rotation.z = -0.12;
        }

        avatarMesh.add(makeNameSprite(charName, 'Having Class'));
      }

      // --- ACTIVITY 6: GYM WORKOUT ---
      else if (activity === 'gym') {
        const charName = role === 'user' ? `${currentUser.name} (You)` : partner.name;
        avatarMesh.position.set(basePos.x, 0, basePos.z);
        avatarMesh.rotation.y = baseRotY;

        const matColor = role === 'user' ? 0xD97757 : 0x5B8E7D;
        const bottleColor = role === 'user' ? 0x4EA8DE : 0xF4A261;
        const ringColor = role === 'user' ? 0xFF6584 : 0x4EA8DE;

        const gymMat = createGymMat(matColor);
        gymMat.position.set(basePos.x, 0.005, basePos.z);
        gymMat.rotation.y = baseRotY;
        scene.add(gymMat);
        sceneState.current.activityProps.push(gymMat);

        const bottle = createWaterBottle(bottleColor);
        bottle.position.set(basePos.x + 0.65, 0, basePos.z + 0.1);
        scene.add(bottle);
        sceneState.current.activityProps.push(bottle);

        const dumbbellL = createDumbbell(0x2B2D42, ringColor);
        dumbbellL.position.set(-0.08, -0.42, 0);
        (avatarMesh.userData.handL || avatarMesh.userData.armL).add(dumbbellL);

        const dumbbellR = createDumbbell(0x2B2D42, ringColor);
        dumbbellR.position.set(0.08, -0.42, 0);
        (avatarMesh.userData.handR || avatarMesh.userData.armR).add(dumbbellR);

        avatarMesh.add(makeNameSprite(charName, 'Gym Workout'));
      }

      // --- ACTIVITY: WATCH YOUTUBE / COZY CINEMA ---
      else if (activity === 'movie') {
        const charName = role === 'user' ? `${currentUser.name} (You)` : partner.name;
        const sofaX = role === 'user' ? -0.55 : 0.55;
        avatarMesh.position.set(sofaX, 0.28, -1.35);
        avatarMesh.rotation.y = role === 'user' ? 0.1 : -0.1;
        if (avatarMesh.userData.legL) avatarMesh.userData.legL.rotation.x = -1.45;
        if (avatarMesh.userData.legR) avatarMesh.userData.legR.rotation.x = -1.45;
        avatarMesh.add(makeNameSprite(charName, 'Watch YouTube'));
      }

      // --- ACTIVITY 7: FREE ROAM ---
      else {
        const charName = role === 'user' ? `${currentUser.name} (You)` : partner.name;
        avatarMesh.position.set(basePos.x, 0, basePos.z);
        avatarMesh.rotation.y = baseRotY;
        avatarMesh.add(makeNameSprite(charName));
      }

      // Sync position tracking
      if (role === 'user') {
        sceneState.current.userPos = { x: avatarMesh.position.x, z: avatarMesh.position.z };
        sceneState.current.userTargetPos = { x: avatarMesh.position.x, z: avatarMesh.position.z };
      } else {
        sceneState.current.partnerPos = { x: avatarMesh.position.x, z: avatarMesh.position.z };
      }
    };

    // Clean previous activity props from scene
    if (sceneState.current.activityProps.length > 0) {
      sceneState.current.activityProps.forEach(p => {
        scene.remove(p);
        if (p.geometry) p.geometry.dispose();
        if (p.material) {
          if (Array.isArray(p.material)) p.material.forEach(m => m.dispose());
          else p.material.dispose();
        }
      });
      sceneState.current.activityProps = [];
    }

    // --- AVATAR 1: USER (ALEX) ---
    if (showUser) {
      const userAvatarMesh = buildAvatarModel({
        ...currentUser.avatar,
        expression: (roomMode === 'mine' && userActivity === 'sleep') ? 'sleep' : (currentUser.avatar?.expression || 'smile')
      });
      applyCharacterActivity(userAvatarMesh, 'user', userActivity, false);
      scene.add(userAvatarMesh);
      sceneState.current.userMesh = userAvatarMesh;
    } else {
      sceneState.current.userMesh = null;
    }

    // --- AVATAR 2: PARTNER (SAM) ---
    if (showPartner) {
      const partnerAvatarMesh = buildAvatarModel({
        ...partner.avatar,
        expression: (roomMode === 'partner' && (isSleeping || partnerActivity === 'sleep')) ? 'sleep' : (partner.avatar?.expression || 'smile')
      });
      applyCharacterActivity(partnerAvatarMesh, 'partner', partnerActivity, roomMode === 'partner' && isSleeping);
      scene.add(partnerAvatarMesh);
      sceneState.current.partnerMesh = partnerAvatarMesh;
    } else {
      sceneState.current.partnerMesh = null;
    }

    // Where I was and what I was doing goes on when the room is drawn again. Another room starts afresh
    const lifeRoom = `${roomMode}/${isToyStory}`;
    const seats = seatsOf(roomMode, isToyStory);
    const makeColliders = () => {
      const st = sceneState.current;
      return getRoomColliders(roomMode, st.partnerMesh?.visible && !isSleeping ? st.partnerPos : null, decorRef.current.roomConfig, st.doorMesh?.userData?.isOpen || false);
    };
    const life = sceneState.current.life ||= createLife();
    const isNewRoom = sceneState.current.lifeRoom !== lifeRoom;
    if (isNewRoom) sceneState.current.partnerInRoom = false;
    if (isNewRoom) sceneState.current.things = createThings(roomMode, getRoomColliders(roomMode, null, decorRef.current.roomConfig));
    if (sceneState.current.userMesh && (isNewRoom || userActivity !== 'roam')) {
      const m = sceneState.current.userMesh;
      life.place(m.position.x, m.position.z, m.rotation.y);
    }
    sceneState.current.lifeRoom = lifeRoom;
    const things = sceneState.current.things;
    const thingMeshes = { ball: createBall3D(), pillow: createPillow3D() };
    Object.values(thingMeshes).forEach((m) => scene.add(m));

    const roamFirst = () => { if (currentUser?.currentActivity !== 'roam') updateUserActivity('roam'); };
    const isHere = () => sceneState.current.partnerInRoom && Date.now() - (sceneState.current.partnerLastMoveTime || 0) < 6000;
    const them = () => {
      const st = sceneState.current; const m = st.partnerMesh; if (!m || !m.visible) return null;
      const { seat, act } = isHere() ? readAction(st.partnerAction) : { seat: null, act: null };
      return { x: m.position.x, z: m.position.z, seat, act, here: isHere() && act !== 'busy' };
    };
    const tell = (actionType, more) => broadcastLiveEvent('VIRTUAL_WORLD_ACTION', { userId: currentUser.id, actionType, room: roomMode, from: currentUser.name || 'Your partner', ...more });
    const sitOn = (name) => {
      const i = chooseSeat(seats, life.floor, them(), name); if (i < 0) return showToast('That seat is taken');
      roamFirst(); life.sit(seats[i], i, makeColliders()); return tell('sit');
    };
    const toOther = () => { const o = them(); return o ? { yaw: Math.atan2(o.x - life.floor.x, o.z - life.floor.z) } : null; };
    // What the buttons do. Together means: both walk there, on both phones
    sceneState.current.together = (wanted) => {
      let type = wanted; const other = them(); const mySeat = life.sitting; const nextToMe = mySeat && other?.seat != null && seats[other.seat]?.name === mySeat.name;
      if (type === 'sit') return sitOn();
      if (type === 'stand') return life.stand();
      if (type === 'let_go') { life.pose(null); return tell('let_go'); }
      if (type === 'hug' && nextToMe) type = 'cuddle';
      if (mySeat && (nextToMe || type === 'tea' || type === 'wave')) { life.pose(type); return tell(type, { seated: true }); }
      if (!other) { roamFirst(); life.do('wave'); tell(type); return showToast(`${partner.name} is not in this room, but gets it on their phone`); }
      if (FACING.includes(type) && partnerActivity !== 'roam' && !other.here) { roamFirst(); life.do('wave', toOther()); tell(type); return showToast(`${partner.name} is busy, but gets it on their phone`); }
      if (!FACING.includes(type)) { roamFirst(); life.do(type, ['tuck_in', 'whisper'].includes(type) ? { x: -1.0, z: -1.9, yaw: -Math.PI / 2 } : toOther(), makeColliders()); return tell(type); }
      roamFirst();
      const where = other.seat != null && seats[other.seat] ? seats[other.seat].front : other;
      const spots = spotsFor(type, life.floor, where, getRoomColliders(roomMode, null, decorRef.current.roomConfig), !other.here);
      life.do(type, spots.me, getRoomColliders(roomMode, null, decorRef.current.roomConfig)); return tell(type, other.here ? { spot: spots.you } : {});
    };
    const said = { hug: 'gives you a hug', cuddle: 'cuddles up to you', hands: 'holds your hand', wave: 'waves at you', tea: 'brought tea', highfive: 'gives you a high five', dance: 'wants to dance with you', sit: 'sat down', cheer: 'cheers you on', tuck_in: 'tucked you in', whisper: 'wished you sweet dreams' };
    sceneState.current.receive = ({ actionType: type, from, room, spot, seated, text }) => {
      const name = from || partner.name || 'Your partner';
      if (type === 'say') { const words = String(text || '').slice(0, 200); if (words && isSamePlace(roomMode, room || roomMode) && sceneState.current.partnerMesh?.visible) say('sam', words, 6); else if (words) showToast(`${name}: ${words}`); return; }
      if (type === 'let_go') { if (HOLDING.includes(life.act)) life.pose(null); return; }
      if (said[type]) showToast(`${name} ${said[type]}`);
      if (room && !isSamePlace(roomMode, room)) return;
      if (seated) { if (life.sitting && [...HOLDING, 'highfive'].includes(type)) life.pose(type); return; }
      const place = checkSpot(spot);
      if (place && FACING.includes(type) && userActivity === 'roam') life.do(type, place, getRoomColliders(roomMode, null, decorRef.current.roomConfig));
    };
    // The ball and the pillow: go there, bend down, pick up. Then throw it or put it down
    sceneState.current.grab = (t) => {
      if (things.held) return showToast('Your hands are full');
      if (t.holder === 'them') return showToast(`${partner.name} has it`);
      roamFirst(); const cs = makeColliders(); const f = life.floor; const d = Math.hypot(f.x - t.x, f.z - t.z) || 1;
      const near = { x: t.x + (f.x - t.x) / d * 0.44, z: t.z + (f.z - t.z) / d * 0.44 }; const end = resolveCollisions(near.x, near.z, cs, CHAR_RADIUS);
      life.do('pick', { ...near, yaw: Math.atan2(t.x - end.x, t.z - end.z) }, cs, () => { const w = life.walker; if (!things.held && Math.hypot(w.x - t.x, w.z - t.z) < 1.1) things.pick(t); });
      return null;
    };
    sceneState.current.toss = (away) => {
      const t = things.held; if (!t) return;
      const other = them(); const { x, z, yaw } = life.walker;
      if (!away) { life.do('drop', null, null, () => { if (things.held === t) { things.release(t); } }); return; }
      const goal = other ? { x: other.x, y: 0.75, z: other.z } : { x: x + Math.sin(yaw) * 2, y: 0.2, z: z + Math.cos(yaw) * 2 };
      life.do('throw', toOther(), null, () => { if (things.held === t) things.release(t, goal, other?.here); });
    };

    // INTERACTION: Floor Click to Walk & Safe Orbit vs Drag Handling
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    // The furniture under the pointer. Small things are easier to catch by the floor they stand on
    const furnitureAt = () => {
      const meshes = sceneState.current.decorationMeshes;
      let hit = raycaster.intersectObjects(meshes, true)[0]?.object;
      while (hit && !hit.userData.isDecoration) hit = hit.parent;
      if (hit) return hit;
      const point = raycaster.intersectObject(floor)[0]?.point;
      return point && meshes.find((m) => Math.hypot(m.position.x - point.x, m.position.z - point.z) < 0.32);
    };

    const handleCanvasClick = (e) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);

      if (liveDecoratingModeRef.current) {
        const { selectedItem: item, select, changeItem: change } = decorRef.current;
        const mesh = furnitureAt();
        if (mesh) { select(mesh.userData.decorationId); playPopSound(); return; }
        const hit = item && raycaster.intersectObject(floor)[0];
        if (hit) change(item.id, settle(item, hit.point.x, hit.point.z));
        return;
      }

      // Check if user clicked an interactive 3-Eyed Alien!
      if (sceneState.current.alienMeshes && sceneState.current.alienMeshes.length > 0) {
        const alienHits = raycaster.intersectObjects(sceneState.current.alienMeshes, true);
        if (alienHits.length > 0) {
          let hitObj = alienHits[0].object;
          while (hitObj.parent && !hitObj.userData?.isAlien) {
            hitObj = hitObj.parent;
          }
          if (hitObj.userData?.isAlien) {
            playAlienClawSound();
            hitObj.userData.bounceOffset = 1.0;
            const quotes = hitObj.userData.speechQuotes;
            const quote = quotes[Math.floor(Math.random() * quotes.length)];
            showToast(`Alien says: "${quote}"`);
            return;
          }
        }
      }

      // Check if user clicked Bedroom Door (Opens 3D door & walks through into next theme)
      if (sceneState.current.doorMesh) {
        const doorHits = raycaster.intersectObject(sceneState.current.doorMesh, true);
        if (doorHits.length > 0) {
          walkThroughDoorRef.current?.();
          return;
        }
      }

      // Check if user clicked any Room TV in 3D (toggles power/unmutes & opens remote)
      if (sceneState.current.tvMeshes && sceneState.current.tvMeshes.length > 0) {
        const tvHits = raycaster.intersectObjects(sceneState.current.tvMeshes, true);
        if (tvHits.length > 0) {
          if (!isTVPoweredRef.current) {
            setIsTVPowered(true);
          }
          playTVClickSound(true);
          setIsTVRemoteOpen(true);
          return;
        }
      }

      // Whatever is in front: the ball, your partner, a place to sit, or the floor
      const st = sceneState.current;
      const hit = raycaster.intersectObjects([floor, ...st.seatMeshes, ...Object.values(thingMeshes), ...(st.partnerMesh?.visible ? [st.partnerMesh] : [])], true)[0];
      if (!hit) return;
      let top = hit.object;
      while (top.parent && top !== st.partnerMesh && !top.userData.seat && !top.userData.thing) top = top.parent;
      const small = top.userData.thing ? things.of(top.userData.thing) : hit.object === floor && things.list.find((t) => Math.hypot(t.x - hit.point.x, t.z - hit.point.z) < 0.3); // small things are hard to hit with a thumb
      playPopSound();
      if (small) { if (small === things.held) st.toss(false); else st.grab(small); return; }
      if (top === st.partnerMesh) { if (!isSleeping) st.together('wave'); return; }
      if (top.userData.seat) { if (!(isSleeping && top.userData.seat === 'bed')) sitOn(top.userData.seat); return; }
      roamFirst();
      life.goTo(hit.point, makeColliders());
    };

    // Distinguish quick tap (<8px drag) for walking/interacting from longer drags for moving items, 360° orbiting, or FPV looking
    let pointerStart = null;
    let isPointerDragging = false;
    let lastPointerPos = { x: 0, y: 0 };
    const floorLevel = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const onPlane = new THREE.Vector3();
    const aim = (e) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(mouse, camera);
    };

    const handlePointerDown = (e) => {
      if (pointerStart) return; // a second finger zooms, it does not grab
      pointerStart = { x: e.clientX, y: e.clientY, time: performance.now() };
      lastPointerPos = { x: e.clientX, y: e.clientY };
      isPointerDragging = true;
      drag = null;
      if (!liveDecoratingModeRef.current) return;
      aim(e);
      const mesh = furnitureAt();
      const item = mesh && decorRef.current.decorations.find((d) => d.id === mesh.userData.decorationId);
      if (!item) return;
      // Hold it by the spot that was touched, so it does not jump to the finger
      const height = raycaster.intersectObject(mesh, true)[0]?.point.y || 0;
      floorLevel.constant = -height;
      const at = raycaster.ray.intersectPlane(floorLevel, onPlane);
      if (!at) return;
      drag = { mesh, item, moved: false, dx: mesh.position.x - at.x, dz: mesh.position.z - at.z };
      if (sceneState.current.controls) sceneState.current.controls.enabled = false;
    };

    const handlePointerMove = (e) => {
      if (!isPointerDragging) return;

      if (drag) {
        if (!drag.moved && Math.hypot(e.clientX - pointerStart.x, e.clientY - pointerStart.y) < 6) return;
        if (!drag.moved) decorRef.current.select(drag.item.id);
        drag.moved = true;
        aim(e);
        const at = raycaster.ray.intersectPlane(floorLevel, onPlane);
        if (!at) return;
        drag.to = settle(drag.item, at.x + drag.dx, at.z + drag.dz);
        drag.mesh.position.set(drag.to.x, 0, drag.to.z);
        drag.mesh.rotation.y = drag.to.rotation;
        return;
      }

      if (sceneState.current.isFPV) {
        const dx = e.clientX - lastPointerPos.x;
        const dy = e.clientY - lastPointerPos.y;
        lastPointerPos = { x: e.clientX, y: e.clientY };

        sceneState.current.fpvYaw -= dx * 0.0042;
        sceneState.current.fpvPitch = Math.max(-1.18, Math.min(1.18, sceneState.current.fpvPitch - dy * 0.0035));
        if (sceneState.current.camera) {
          sceneState.current.camera.rotation.order = 'YXZ';
          sceneState.current.camera.rotation.set(sceneState.current.fpvPitch, sceneState.current.fpvYaw, 0);
        }
      }
    };

    const handlePointerUp = (e) => {
      isPointerDragging = false;
      const dist = pointerStart ? Math.hypot(e.clientX - pointerStart.x, e.clientY - pointerStart.y) : 0;
      const elapsed = pointerStart ? performance.now() - pointerStart.time : 0;
      pointerStart = null;

      const dropped = drag;
      drag = null;
      if (sceneState.current.controls && !sceneState.current.isFPV) {
        sceneState.current.controls.enabled = true;
      }

      if (dropped?.moved) {
        if (dropped.to) decorRef.current.changeItem(dropped.item.id, dropped.to);
        return;
      }

      // Quick clean click with no camera orbit drag -> floor movement / interaction / pick up!
      if (dist < 8 && elapsed < 450) {
        handleCanvasClick(e);
      }
    };

    // The browser took the touch away (a call, a swipe from the edge): put everything back
    const handlePointerCancel = () => {
      isPointerDragging = false;
      pointerStart = null;
      drag = null;
      if (sceneState.current.controls && !sceneState.current.isFPV) sceneState.current.controls.enabled = true;
      syncDecorations(decorRef.current.decorations);
    };

    container.addEventListener('pointerdown', handlePointerDown, true); // before the camera controls see it
    window.addEventListener('pointercancel', handlePointerCancel);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);

    // JUMP ACTION TRIGGER
    const triggerJump = () => {
      if (sceneState.current.isJumping || sceneState.current.jumpHeight > 0.05) return;
      roamFirst();
      if (life.seated) { life.stand(); return; }
      sceneState.current.jumpIn = 0.1; // the knees bend first
      playPopSound();
    };
    sceneState.current.triggerJump = triggerJump;

    // KEYBOARD INPUT
    const handleKeyDown = (e) => {
      // Don't trigger room hotkeys when typing in inputs/chat
      if (['INPUT', 'TEXTAREA'].includes(e.target?.tagName) || e.target?.isContentEditable) {
        return;
      }

      if (liveDecoratingModeRef.current) {
        const { selectedItem: item, changeItem: change, undoChange: undo, removeSelected: remove, select, setMoving: moving } = decorRef.current;
        const step = { ArrowLeft: [-0.1, 0], ArrowRight: [0.1, 0], ArrowUp: [0, -0.1], ArrowDown: [0, 0.1] }[e.code];
        if (e.code === 'Escape') { if (item) select(null); else moving(false); }
        else if (e.code === 'KeyZ' && (e.ctrlKey || e.metaKey)) undo();
        else if (!item) return;
        else if (step) change(item.id, settle(item, item.x + step[0], item.z + step[1], false));
        else if (e.code === 'KeyR' && !e.ctrlKey && !e.metaKey) change(item.id, turned(item));
        else if (['Delete', 'Backspace'].includes(e.code)) remove();
        else return;
        e.preventDefault();
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        triggerJump();
        return;
      }
      if (e.code === 'Escape') {
        if (sceneState.current.isFPV) {
          changePov('iso');
          return;
        }
      }
      if (['ArrowUp', 'KeyW', 'ArrowDown', 'KeyS', 'ArrowLeft', 'KeyA', 'ArrowRight', 'KeyD'].includes(e.code)) {
        if (currentUser.currentActivity !== 'roam') {
          updateUserActivity('roam');
        }
      }
      if (['ArrowUp', 'KeyW'].includes(e.code)) sceneState.current.keys.forward = true;
      if (['ArrowDown', 'KeyS'].includes(e.code)) sceneState.current.keys.backward = true;
      if (['ArrowLeft', 'KeyA'].includes(e.code)) sceneState.current.keys.left = true;
      if (['ArrowRight', 'KeyD'].includes(e.code)) sceneState.current.keys.right = true;
      if (e.shiftKey || ['ShiftLeft', 'ShiftRight'].includes(e.code)) {
        sceneState.current.keys.shift = true;
      }
    };

    const handleKeyUp = (e) => {
      if (['ArrowUp', 'KeyW'].includes(e.code)) sceneState.current.keys.forward = false;
      if (['ArrowDown', 'KeyS'].includes(e.code)) sceneState.current.keys.backward = false;
      if (['ArrowLeft', 'KeyA'].includes(e.code)) sceneState.current.keys.left = false;
      if (['ArrowRight', 'KeyD'].includes(e.code)) sceneState.current.keys.right = false;
      if (['ShiftLeft', 'ShiftRight'].includes(e.code) || !e.shiftKey) {
        sceneState.current.keys.shift = false;
      }
    };

    const resetMovementKeys = () => {
      if (sceneState.current && sceneState.current.keys) {
        sceneState.current.keys.forward = false;
        sceneState.current.keys.backward = false;
        sceneState.current.keys.left = false;
        sceneState.current.keys.right = false;
        sceneState.current.keys.shift = false;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', resetMovementKeys);
    window.addEventListener('focus', resetMovementKeys);
    document.addEventListener('visibilitychange', resetMovementKeys);

    // ANIMATION LOOP
    let isWalking = false;
    let isRunning = false;
    const doorSwing = { a: 0, v: 0 };
    const press = new Map(); // how far each seat gives way under somebody
    const handleSpot = new THREE.Vector3();
    const rollBy = new THREE.Vector3();
    const rollTurn = new THREE.Quaternion();
    let shown = '';
    let animationFrameId;
    let clock = new THREE.Clock();

    const startAnimate = () => {
      if (!animationFrameId && isTabActiveRef.current && !document.hidden) {
        animationFrameId = requestAnimationFrame(animate);
      }
    };

    const animate = () => {
      animationFrameId = null;
      if (!isTabActiveRef.current || document.hidden) {
        // Paused while in other tabs (Mini-games, Memories, etc.) or in background to use 0% CPU & 0% GPU
        return;
      }
      const delta = clock.getDelta();
      const time = clock.getElapsedTime();

      // Vinyl Record rotation
      sceneState.current.recordPlayer?.userData.play(delta, isMusicPlayingRef.current && wantsMotion(), getPlaybackTime() / (getDuration() || 1), getSong()?.onDevice ? '' : getSong()?.src);

      // Dynamic Room TV Screen & Ambient Glow Animation
      if (sceneState.current.tvMeshes && sceneState.current.tvMeshes.length > 0) {
        const isPlaying = isTVPoweredRef.current;
        const isMusic = isMusicOnTVRef.current;
        const videoState = currentVideoStateRef.current;

        // Smooth continuous time increment when playing between API delivery ticks
        if (isPlaying && videoState && !isMusic) {
          if (typeof videoState.currentTime === 'number') {
            videoState.currentTime += delta;
            // Fallback auto-advance if video reaches its end and event was missed
            if (videoState.durationSec && videoState.currentTime >= videoState.durationSec + 1) {
              handleAutoNextVideo();
            }
          }
        }

        sceneState.current.tvMeshes.forEach(mesh => {
          if (typeof mesh.userData?.updateScreen === 'function') {
            mesh.userData.updateScreen(time, { on: isPlaying, music: isMusic });
          }
        });
      }

      // Jump & Gravity Physics
      const GRAVITY = 18.0;
      if (sceneState.current.jumpIn > 0) {
        sceneState.current.jumpIn -= delta;
        if (sceneState.current.jumpIn <= 0) { sceneState.current.isJumping = true; sceneState.current.jumpVelocity = 5.0; }
      }
      if (sceneState.current.isJumping || sceneState.current.jumpHeight > 0) {
        sceneState.current.jumpVelocity -= GRAVITY * delta;
        sceneState.current.jumpHeight += sceneState.current.jumpVelocity * delta;
        if (sceneState.current.jumpHeight <= 0) {
          sceneState.current.jumpHeight = 0;
          sceneState.current.jumpVelocity = 0;
          sceneState.current.isJumping = false;
        }
      }
      const jumpH = sceneState.current.jumpHeight;

      const keys = sceneState.current.keys;
      const user = sceneState.current.userMesh;
      const partnerObj = sceneState.current.partnerMesh;
      const dt = Math.min(delta, 0.05);

      // The springs step aside while the poses below are set
      if (user) limpOf(user).begin();
      if (partnerObj) limpOf(partnerObj).begin();

      // Natural 3D Eye Blinking & Animation Updates (Rigged GLB & Procedural)
      if (user?.userData?.update) {
        user.userData.update(delta, time, isWalking, isRunning);
      } else if (user?.userData?.updateBlink) {
        user.userData.updateBlink(time);
      }

      if (partnerObj?.userData?.update) {
        partnerObj.userData.update(delta, time, Boolean(sceneState.current.partnerIsWalking), false);
      } else if (partnerObj?.userData?.updateBlink) {
        partnerObj.userData.updateBlink(time);
      }

      const colliders = makeColliders();

      // The keys point where the picture points: up is away from you, however you turned the room
      let push = null;
      if (keys.forward || keys.backward || keys.left || keys.right) {
        let fwd = 0;
        let strafe = 0;
        if (keys.forward) fwd += 1;
        if (keys.backward) fwd -= 1;
        if (keys.right) strafe += 1;
        if (keys.left) strafe -= 1;

        if (fwd !== 0 || strafe !== 0) {
          const len = Math.hypot(fwd, strafe);
          const eye = sceneState.current.controls?.target;
          const yaw = sceneState.current.isFPV ? sceneState.current.fpvYaw || 0 : Math.atan2(camera.position.x - eye.x, camera.position.z - eye.z);
          push = {
            x: (-Math.sin(yaw) * fwd + Math.cos(yaw) * strafe) / len,
            z: (-Math.cos(yaw) * fwd - Math.sin(yaw) * strafe) / len
          };
        }
      }

      const st = sceneState.current;
      const other = them();
      const isMine = userActivity === 'roam' || life.busy; // otherwise I am at my desk, in bed or working out
      let posed = { posed: userActivity !== 'roam', standing: false };
      if (user) {
        if (st.isFPV) life.walker.yaw = st.fpvYaw + Math.PI;
        isRunning = Boolean(push && keys.shift);
        const body = life.update(dt, { push, run: isRunning, pace: paceOf(moodsRef.current[0]), colliders, other, face: life.busy ? null : st.isFPV ? st.fpvYaw + Math.PI : things.incoming ? Math.atan2(things.incoming.x - life.walker.x, things.incoming.z - life.walker.z) : null });
        const w = life.walker;
        isWalking = body.speed > 0.08;
        if (isMine) {
          user.position.set(w.x, Math.max(jumpH, life.y), w.z);
          user.rotation.set(0, w.yaw, 0);
          st.userPos = { x: w.x, z: w.z };
          st.userTargetPos = { x: w.x, z: w.z };
          limpOf(user).mood(moodsRef.current[0]);
          if (body.bump > 1.9) limpOf(user).jolt(Math.min(1.2, body.bump / 2.6)); // ran into it
          if (body.landed) limpOf(user).jolt(0.35);
          const thing = things.held || (life.act === 'pick' ? things.list.find((t) => Math.hypot(t.x - w.x, t.z - w.z) < 1.1) : null);
          const ball = things.list.find((t) => t.holder !== 'me' && Math.hypot(t.vx, t.vz) > 0.6);
          const tv = st.tvMeshes?.[0];
          // Eyes go to whoever is close, to what is moving, or to the TV from the couch
          const look = isWalking ? null
            : ball ? handleSpot.set(ball.x, ball.y, ball.z)
              : life.sitting && isTVPoweredRef.current && tv ? handleSpot.copy(tv.position).setY(1.1)
                : other && partnerObj && Math.hypot(other.x - w.x, other.z - w.z) < 2.4 && Math.sin(time * 0.31) > -0.4 ? handleSpot.set(other.x, partnerObj.position.y + 1.2, other.z) : null;
          posed = poseBody(user, { act: life.act, t: life.t, seated: body.seatedBy, other: other && partnerObj, thing, look, crouch: Math.max(body.crouch, st.jumpIn > 0 ? 1 : 0), makeCup: createTeacupModel }, time);
        }
      }

      // ----------------------------------------------------
      // REAL-TIME DUO 3D MOVEMENT BROADCASTER
      // ----------------------------------------------------
      if (user && currentUser?.id) {
        const now = performance.now();
        const userPos = user.position;
        const userRotY = user.rotation.y;
        const currentAction = isMine ? life.action : 'busy';
        const lastState = sceneState.current.lastBroadcastState;

        const vx = isWalking ? life.walker.vx : 0;
        const vz = isWalking ? life.walker.vz : 0;

        const movedDist = lastState ? Math.hypot(userPos.x - lastState.x, userPos.z - lastState.z) : 999;
        const rotChanged = lastState ? Math.abs(userRotY - lastState.rotY) > 0.06 : true;
        const stateChanged = !lastState || 
          lastState.isWalking !== isWalking || 
          lastState.isRunning !== isRunning || 
          Math.abs((lastState.jumpH || 0) - jumpH) > 0.05 ||
          lastState.action !== currentAction ||
          lastState.holds !== things.held;

        // Optimized network pacing: 55ms interval (~18Hz) when moving, immediate on state change, 2500ms heartbeat
        const shouldBroadcast = stateChanged || 
          (isWalking && (now - sceneState.current.lastPosBroadcastTime > 55)) || 
          ((movedDist > 0.04 || things.moving || Math.abs(userPos.y - lastState.y) > 0.04) && (now - sceneState.current.lastPosBroadcastTime > 55)) ||
          (rotChanged && (now - sceneState.current.lastPosBroadcastTime > 75)) ||
          (now - sceneState.current.lastPosBroadcastTime > 2500);

        if (shouldBroadcast) {
          sceneState.current.lastPosBroadcastTime = now;
          sceneState.current.lastBroadcastState = {
            x: Number(userPos.x.toFixed(2)),
            y: Number(userPos.y.toFixed(2)),
            z: Number(userPos.z.toFixed(2)),
            rotY: Number(userRotY.toFixed(2)),
            isWalking,
            isRunning,
            jumpH: Number(jumpH.toFixed(2)),
            action: currentAction,
            holds: things.held
          };

          broadcastVirtualWorldMovement({
            userId: currentUser.id || currentUser.uid,
            userName: currentUser.name || 'Alex',
            coupleId: contextCoupleId || currentUser.coupleId || currentUser.couple_id || partner?.coupleId || partner?.couple_id || (currentUser?.id && partner?.id ? [currentUser.id, partner.id].sort().join('_') : 'shared_couple_room'),
            roomMode,
            holdingRemote: isTVRemoteOpenRef.current,
            vx: Number(vx.toFixed(2)),
            vz: Number(vz.toFixed(2)),
            ...sceneState.current.lastBroadcastState,
            o: things.pack()
          });
        }
      }

      // ==========================================
      // HANDHELD TV REMOTE IN CHARACTER'S HAND
      // ==========================================
      const isHoldingRemote = isTVRemoteOpenRef.current;
      const isRetroTV = activeTVDecorationRef.current?.type === 'tv_retro';

      if (user && user.userData.armR) {
        const hand = user.userData.handR || user.userData.armR;
        let remoteProp = hand.getObjectByName('handheld_tv_remote');
        if (isHoldingRemote) {
          if (!remoteProp) {
            remoteProp = createTVRemoteModel(isRetroTV);
            remoteProp.position.set(0.04, -0.42, 0.08);
            remoteProp.rotation.set(Math.PI / 2, 0, 0);
            hand.add(remoteProp);
            sceneState.current.characterRemoteMesh = remoteProp;
          }
          // Overwrite armR to raise and point remote forward towards TV!
          user.userData.armR.rotation.x = -1.35 + Math.sin(time * 3) * 0.03;
          user.userData.armR.rotation.y = -0.22;
          user.userData.armR.rotation.z = 0.12;
          user.userData.armR.userData.bend = -0.25;
        } else if (remoteProp) {
          hand.remove(remoteProp);
          sceneState.current.characterRemoteMesh = null;
        }
      }

      sceneState.current.walkCycle += life.walker ? Math.hypot(life.walker.vx, life.walker.vz) * delta * 6 : 0;

      // First Person View (FPV) Handheld Remote
      if (sceneState.current.isFPV) {
        let fpvRemote = sceneState.current.fpvRemoteMesh;
        if (isHoldingRemote) {
          if (!fpvRemote) {
            fpvRemote = createTVRemoteModel(isRetroTV);
            fpvRemote.scale.set(1.4, 1.4, 1.4);
            scene.add(fpvRemote);
            sceneState.current.fpvRemoteMesh = fpvRemote;
          }
          fpvRemote.visible = true;
          const camDir = new THREE.Vector3();
          camera.getWorldDirection(camDir);
          const right = new THREE.Vector3().crossVectors(camDir, camera.up).normalize();
          const bob = isWalking ? Math.sin(sceneState.current.walkCycle) * 0.015 : Math.sin(time * 2) * 0.003;
          fpvRemote.position.copy(camera.position)
            .addScaledVector(camDir, 0.52)
            .addScaledVector(right, 0.24)
            .addScaledVector(camera.up, -0.22 + bob);
          fpvRemote.rotation.set(
            sceneState.current.fpvPitch + 0.35,
            sceneState.current.fpvYaw + 0.15,
            -0.12
          );
        } else if (fpvRemote) {
          fpvRemote.visible = false;
        }
      } else if (sceneState.current.fpvRemoteMesh) {
        sceneState.current.fpvRemoteMesh.visible = false;
      }

      // 3D Bedroom Door Hinge Animation & Proximity/Walk-Through Trigger
      if (sceneState.current.doorMesh?.userData) {
        const dData = sceneState.current.doorMesh.userData;
        if (dData.hingePivot) {
          // Heavy, on hinges: swings on a little and settles
          dData.hingePivot.rotation.y = spring(doorSwing, dData.targetAngle || 0, 34, 7.5, dt);
          dData.doorLight.intensity = 0.4 * Math.min(1, Math.abs(dData.hingePivot.rotation.y) / 1.45);
        }

        // Automatic opening on proximity & walk-in detection
        if (user && !doorTransitionRef.current?.active) {
          const distToDoor = Math.hypot(user.position.x - (-3.38), user.position.z - 1.2);

          // Close enough to reach the knob
          if (distToDoor < 1.15 && !dData.isOpen) {
            dData.isOpen = true;
            dData.targetAngle = -1.45;
            playDoorTransitionSound();
          } else if (distToDoor > 1.7 && dData.isOpen && !doorTransitionRef.current?.active) {
            // Close if user turned away
            dData.isOpen = false;
            dData.targetAngle = 0;
          }

          // Walk into doorway threshold -> Trigger walk through to next theme
          if (dData.isOpen && doorSwing.a > -0.9 && distToDoor < 1.25 && !life.seated && !things.held) {
            dData.doorLeaf.updateWorldMatrix(true, false);
            limpOf(user).hand('R', dData.doorLeaf.localToWorld(handleSpot.set(0.525, 1.05, 0.1)));
          }
          if (dData.isOpen && doorSwing.a < -0.8 && (distToDoor < 0.85 || (user.position.x <= -3.05 && Math.abs(user.position.z - 1.2) < 0.65))) {
            walkThroughDoorRef.current?.();
          }
        }
      }

      // Hearts while you hold each other
      const holdsAct = life.act === 'hug' || life.act === 'cuddle';
      if (holdsAct && user && partnerObj && other && life.t > 0.8 && time - (st.lastHeartTime || 0) > (life.act === 'hug' ? 0.5 : 2.4)) {
        st.lastHeartTime = time;
        const heart = createHeartMesh(Math.random() > 0.4 ? 0xFF6584 : 0xFFAEC0);
        heart.position.set((user.position.x + other.x) / 2 + (Math.random() - 0.5) * 0.25, 1.5 + user.position.y, (user.position.z + other.z) / 2 + (Math.random() - 0.5) * 0.25);
        heart.scale.setScalar(0.01);
        heart.rotation.y = Math.random() * Math.PI;
        heart.userData = { birthTime: time, speedY: 0.4 + Math.random() * 0.25, rotSpeed: (Math.random() - 0.5) * 3, driftX: (Math.random() - 0.5) * 0.25, driftZ: (Math.random() - 0.5) * 0.25 };
        scene.add(heart);
        st.floatingHearts.push(heart);
      }

      // Update Floating 3D Hearts
      for (let i = sceneState.current.floatingHearts.length - 1; i >= 0; i--) {
        const heart = sceneState.current.floatingHearts[i];
        heart.position.y += delta * heart.userData.speedY;
        heart.position.x += delta * heart.userData.driftX;
        heart.position.z += delta * heart.userData.driftZ;
        heart.rotation.y += delta * heart.userData.rotSpeed;
        const age = time - heart.userData.birthTime;
        if (age < 0.3) {
          const s = (age / 0.3) * 0.65;
          heart.scale.set(s, s, s);
        } else if (age > 2.0) {
          const s = Math.max(0, (1 - (age - 2.0) / 0.8) * 0.65);
          heart.scale.set(s, s, s);
        }
        if (age > 2.8) {
          scene.remove(heart);
          if (heart.geometry) heart.geometry.dispose();
          if (heart.material) heart.material.dispose();
          sceneState.current.floatingHearts.splice(i, 1);
        }
      }

      // ==========================================
      // SPAWN & UPDATE FLOATING ZZZZZ EFFECT
      // (Only shown in their own respective room when asleep)
      // ==========================================
      const isPartnerAsleep = (roomMode === 'partner' && (isSleeping || partnerActivity === 'sleep'));
      if (isPartnerAsleep && partnerObj) {
        if (time - sceneState.current.lastPartnerZzzTime > 0.88) {
          sceneState.current.lastPartnerZzzTime = time;
          const headPos = new THREE.Vector3();
          if (partnerObj.userData.head) {
            partnerObj.userData.head.getWorldPosition(headPos);
          } else {
            headPos.copy(partnerObj.position);
            headPos.y += 1.25;
          }
          const step = Math.floor(time / 0.88) % 4;
          spawnZzzParticle(
            scene, 
            sceneState.current.floatingZzz, 
            sceneState.current.zzzTextures, 
            headPos, 
            step
          );
        }
      }

      const isUserAsleep = (roomMode === 'mine' && userActivity === 'sleep');
      if (isUserAsleep && user) {
        if (time - sceneState.current.lastUserZzzTime > 0.88) {
          sceneState.current.lastUserZzzTime = time;
          const headPos = new THREE.Vector3();
          if (user.userData.head) {
            user.userData.head.getWorldPosition(headPos);
          } else {
            headPos.copy(user.position);
            headPos.y += 1.25;
          }
          const step = Math.floor(time / 0.88) % 4;
          spawnZzzParticle(
            scene, 
            sceneState.current.floatingZzz, 
            sceneState.current.zzzTextures, 
            headPos, 
            step
          );
        }
      }

      // Update all active floating Zzzzz particles
      updateFloatingZzz(sceneState.current.floatingZzz, scene, time, delta);

      // Animate Toy Story Aliens (Gentle antenna sway, waving/claw worship, click bounce)
      if (sceneState.current.alienMeshes && sceneState.current.alienMeshes.length > 0) {
        sceneState.current.alienMeshes.forEach((alien, idx) => {
          if (!alien) return;
          const u = alien.userData;
          if (u.headGroup) {
            u.headGroup.rotation.z = Math.sin(time * 2.2 + idx * 1.3) * 0.05;
          }
          if (u.finial) {
            u.finial.position.x = Math.sin(time * 3.6 + idx) * 0.015;
          }
          if (u.pose === 'wave' && u.armR) {
            u.armR.rotation.z = -1.8 + Math.sin(time * 4.6) * 0.22;
          } else if (u.pose === 'claw' && u.armL && u.armR) {
            u.armL.rotation.z = 2.1 + Math.sin(time * 2.5 + idx) * 0.12;
            u.armR.rotation.z = -2.1 - Math.sin(time * 2.5 + idx) * 0.12;
          }
          if (u.bounceOffset > 0) {
            alien.position.y = Math.sin((1 - u.bounceOffset) * Math.PI) * 0.24;
            u.bounceOffset -= delta * 2.5;
            if (u.bounceOffset < 0) {
              u.bounceOffset = 0;
              alien.position.y = 0;
            }
          }
        });
      }

      // First Person View (FPV) Camera Attachment & Orientation
      if (sceneState.current.isFPV && user) {
        const bobScale = isRunning ? 0.038 : 0.022;
        const bob = isWalking ? Math.sin(sceneState.current.walkCycle) * bobScale : Math.sin(time * 2.5) * 0.005;
        camera.position.set(
          user.position.x,
          user.position.y + 1.25 + bob,
          user.position.z
        );
        camera.rotation.order = 'YXZ';
        camera.rotation.set(sceneState.current.fpvPitch, sceneState.current.fpvYaw, 0);

        if (user.userData?.head && user.userData.head.visible) {
          user.userData.head.visible = false;
        }
      } else {
        if (user && user.userData?.head && !user.userData.head.visible) {
          user.userData.head.visible = true;
        }

        // Camera POV Presets smooth lerp interpolation
        if (sceneState.current.isLerpingCam && sceneState.current.targetCamPos && sceneState.current.controls) {
          camera.position.lerp(sceneState.current.targetCamPos, 0.08);
          sceneState.current.controls.target.lerp(sceneState.current.targetCamLookAt, 0.08);
          if (
            camera.position.distanceTo(sceneState.current.targetCamPos) < 0.03 &&
            sceneState.current.controls.target.distanceTo(sceneState.current.targetCamLookAt) < 0.03
          ) {
            camera.position.copy(sceneState.current.targetCamPos);
            sceneState.current.controls.target.copy(sceneState.current.targetCamLookAt);
            sceneState.current.isLerpingCam = false;
          }
        }

        if (sceneState.current.controls) {
          sceneState.current.controls.update();
        }
      }

      // Nobody stands in the way while you move furniture
      [user, partnerObj, ...Object.values(thingMeshes)].forEach((m) => { if (m) m.visible = !liveDecoratingModeRef.current; });
      if (partnerObj && roomMode === 'mine' && !isHere()) partnerObj.visible = false; // your own room, without a visitor
      showOutline(liveDecoratingModeRef.current && sceneState.current.decorationMeshes.find((m) => m.userData.decorationId === selectedLiveDecIdRef.current));

      // 1. At the desk, in bed, working out
      if (user && !isMine) {
        if (userActivity === 'sleep') user.position.y = 0.38 + Math.sin(time * 1.6) * 0.015;
        poseActivity(user, userActivity, time);
      }

      // 2. RUN REAL-TIME DUO KINEMATICS & ACTIVITY ANIMATION FOR PARTNER (SAM)
      let theirs = { posed: roomMode === 'partner' && partnerActivity !== 'roam' && !sceneState.current.partnerIsWalking, standing: false };
      if (partnerObj) {
        const pTarget = sceneState.current.partnerTargetPos || sceneState.current.partnerPos || { x: partnerObj.position.x, z: partnerObj.position.z };
        const pTargetRotY = typeof sceneState.current.partnerTargetRotY === 'number' ? sceneState.current.partnerTargetRotY : 0;
        const pIsWalking = Boolean(sceneState.current.partnerIsWalking);
        const distToTarget = Math.hypot(pTarget.x - partnerObj.position.x, pTarget.z - partnerObj.position.z);
        const isPartnerActivelyMoving = pIsWalking || distToTarget > 0.035 || (Date.now() - (sceneState.current.partnerLastMoveTime || 0) < 1800);

        if (roomMode === 'partner' && !effectiveIsPartnerOnline && !isPartnerActivelyMoving && (isSleeping || partnerActivity === 'sleep')) {
          // Asleep breathing when completely idle in partner's own room
          partnerObj.position.y = 0.38 + Math.sin(time * 1.6) * 0.015;
          poseActivity(partnerObj, 'sleep', time);
        } else if (roomMode === 'partner' && partnerActivity !== 'roam' && !isPartnerActivelyMoving) {
          poseActivity(partnerObj, partnerActivity, time);
        } else {
          // 1. Continuous Butter-Smooth 60fps Position Lerp (exponential decay with dead-reckoning)
          const pVelocity = sceneState.current.partnerVelocity || { x: 0, z: 0 };
          const pLastPacket = sceneState.current.partnerLastPacketTime || Date.now();
          const latencySec = pIsWalking ? Math.min(0.18, Math.max(0, (Date.now() - pLastPacket) / 1000)) : 0;
          
          // Extrapolate expected position based on velocity (dead-reckoning eliminates network jitter)
          const extrapolatedX = pTarget.x + pVelocity.x * latencySec;
          const extrapolatedZ = pTarget.z + pVelocity.z * latencySec;

          const distToTarget = Math.hypot(extrapolatedX - partnerObj.position.x, extrapolatedZ - partnerObj.position.z);

          if (distToTarget > 3.0) {
            // Snap on large jumps (e.g. room load or door teleport)
            partnerObj.position.x = extrapolatedX;
            partnerObj.position.z = extrapolatedZ;
          } else {
            const decayRate = distToTarget > 0.3 ? 22 : 16;
            const lerpAlpha = 1 - Math.exp(-decayRate * delta);
            partnerObj.position.x = THREE.MathUtils.lerp(partnerObj.position.x, extrapolatedX, lerpAlpha);
            partnerObj.position.z = THREE.MathUtils.lerp(partnerObj.position.z, extrapolatedZ, lerpAlpha);
          }
          sceneState.current.partnerPos = { x: partnerObj.position.x, z: partnerObj.position.z };

          // Somebody who is not here still turns to you and joins in
          const isAway = !isHere() || readAction(st.partnerAction).act === 'busy';
          const joinsIn = isAway && FACING.includes(life.act) && user;
          st.partnerActTime += dt;
          const { seat, act } = isAway ? { seat: null, act: null } : readAction(st.partnerAction);
          const goalYaw = joinsIn ? Math.atan2(user.position.x - partnerObj.position.x, user.position.z - partnerObj.position.z) + (life.act === 'hug' ? 0.4 : 0) : pTargetRotY;
          const rotDiff = Math.atan2(Math.sin(goalYaw - partnerObj.rotation.y), Math.cos(goalYaw - partnerObj.rotation.y));
          partnerObj.rotation.set(0, partnerObj.rotation.y + rotDiff * (1 - Math.exp(-dt * (joinsIn ? 6 : 14))), 0);
          partnerObj.position.y += ((isAway ? 0 : pTarget.y || 0) - partnerObj.position.y) * (1 - Math.exp(-dt * 18));

          limpOf(partnerObj).mood(moodsRef.current[1]);
          const seatY = seat !== null && seats[seat] ? seats[seat].y : 0;
          const close = user && !pIsWalking && Math.hypot(user.position.x - partnerObj.position.x, user.position.z - partnerObj.position.z) < 2.4 && Math.sin(time * 0.27 + 2) > -0.4;
          theirs = poseBody(partnerObj, {
            act: joinsIn ? life.act : act, t: joinsIn ? life.t : st.partnerActTime, other: user, makeCup: createTeacupModel,
            seated: seatY ? Math.min(1, partnerObj.position.y / seatY) : 0, thing: things.list.find((t) => t.holder === 'them'),
            look: close ? new THREE.Vector3(user.position.x, user.position.y + 1.2, user.position.z) : null
          }, time);
        }
      }

      // The ball and the pillow: they roll, bounce, get kicked, and lie in somebody's arms
      const me3 = user && isMine ? { x: user.position.x, z: user.position.z, vx: life.walker.vx, vz: life.walker.vz, chest: chestOf(user, life.act === 'drop' ? Math.min(1, life.t * 3) * 0.45 : life.act === 'pick' ? Math.max(0, 1 - (life.t - 0.41) * 3) * 0.45 : 0) } : null;
      const them3 = partnerObj?.visible && other ? { x: other.x, z: other.z, vx: other.here ? sceneState.current.partnerVelocity?.x || 0 : 0, vz: other.here ? sceneState.current.partnerVelocity?.z || 0 : 0, chest: chestOf(partnerObj) } : null;
      if (things.update(dt, colliders, me3, them3, !life.busy || Boolean(life.sitting)).length) showToast('Caught it');
      things.list.forEach((t) => {
        const m = thingMeshes[t.kind]; m.position.set(t.x, t.y, t.z);
        if (t.holder) m.quaternion.setFromAxisAngle(m.up, (t.holder === 'me' ? user : partnerObj)?.rotation.y || 0);
        else { rollBy.set(t.vz, 0, -t.vx); const v = rollBy.length(); if (v > 0.01) m.quaternion.premultiply(rollTurn.setFromAxisAngle(rollBy.divideScalar(v), v * dt / 0.15 * (t.kind === 'ball' ? 1 : 0.2))); }
        if (t.kind === 'pillow' && !t.holder && Math.hypot(t.vx, t.vy, t.vz) < 0.3) { m.rotation.x *= 0.9; m.rotation.z *= 0.9; } // ends up flat
        const flat = Math.min(0.22, t.hit * (t.kind === 'ball' ? 0.035 : 0.06)); m.userData.flat = Math.max(flat, (m.userData.flat || 0) * Math.exp(-dt * 12)); m.scale.set(1 + m.userData.flat / 2, 1 - m.userData.flat, 1 + m.userData.flat / 2);
      });

      // A seat gives way under whoever sits on it
      st.seatMeshes.forEach((m) => {
        const on = [life.sitting?.name, seats[other?.seat]?.name].filter((n) => n === m.userData.seat).length;
        if (!press.has(m)) press.set(m, { a: 1, v: 0 });
        m.scale.y = spring(press.get(m), 1 - on * 0.022, 190, 8, dt);
      });

      // What the buttons need to know
      const holds = things.held?.kind || null;
      const now3D = { seat: life.sitting?.name || null, act: life.sitting ? life.act : null, theirSeat: seats[other?.seat]?.name || null, here: Boolean(other), holds };
      if (JSON.stringify(now3D) !== shown) { shown = JSON.stringify(now3D); setScene3D(now3D); }
      // Holding hands ends when the other one gets up
      if (HOLDING.includes(life.act) && other && other.seat === null && life.t > 1.5) life.pose(null);

      // Project 3D character head positions to 2D screen coordinates so speech bubbles follow avatars
      if (container) {
        const cWidth = container.clientWidth;
        const cHeight = container.clientHeight;

        if (cWidth > 0 && cHeight > 0) {
          const bothSpeaking = !!(alexBubbleRef.current && samBubbleRef.current);
          const avatarsAreClose = user && partnerObj && user.position.distanceTo(partnerObj.position) < 1.8;

          // Alex (user avatar)
          if (alexBubbleRef.current && user) {
            if (sceneState.current.isFPV) {
              alexBubbleRef.current.style.opacity = '0';
              alexBubbleRef.current.style.visibility = 'hidden';
            } else {
              const alexPos = new THREE.Vector3();
              user.getWorldPosition(alexPos);
              // Sits just above character head and name badge
              alexPos.y += (bothSpeaking && avatarsAreClose) ? 1.68 : 1.52;
              alexPos.project(camera);

              if (alexPos.z > -1 && alexPos.z < 1) {
                const rawX = (alexPos.x * 0.5 + 0.5) * cWidth - ((bothSpeaking && avatarsAreClose) ? 50 : 0);
                const rawY = (-(alexPos.y * 0.5) + 0.5) * cHeight;
                const screenX = Math.max(85, Math.min(cWidth - 85, rawX));
                const screenY = Math.max(38, Math.min(cHeight - 15, rawY));

                alexBubbleRef.current.style.left = `${screenX}px`;
                alexBubbleRef.current.style.top = `${screenY}px`;
                alexBubbleRef.current.style.opacity = '1';
                alexBubbleRef.current.style.visibility = 'visible';
              } else {
                alexBubbleRef.current.style.opacity = '0';
                alexBubbleRef.current.style.visibility = 'hidden';
              }
            }
          }

          // Sam (partner avatar)
          if (samBubbleRef.current && partnerObj) {
            const samPos = new THREE.Vector3();
            partnerObj.getWorldPosition(samPos);
            samPos.y += isSleeping ? 0.85 : 1.52;
            samPos.project(camera);

            if (samPos.z > -1 && samPos.z < 1) {
              const rawX = (samPos.x * 0.5 + 0.5) * cWidth + ((bothSpeaking && avatarsAreClose) ? 50 : 0);
              const rawY = (-(samPos.y * 0.5) + 0.5) * cHeight;
              const screenX = Math.max(85, Math.min(cWidth - 85, rawX));
              const screenY = Math.max(38, Math.min(cHeight - 15, rawY));

              samBubbleRef.current.style.left = `${screenX}px`;
              samBubbleRef.current.style.top = `${screenY}px`;
              samBubbleRef.current.style.opacity = '1';
              samBubbleRef.current.style.visibility = 'visible';
            } else {
              samBubbleRef.current.style.opacity = '0';
              samBubbleRef.current.style.visibility = 'hidden';
            }
          }
        }
      }

      // Then every joint hangs on its spring again
      if (user) {
        limpOf(user).end(delta, { ...posed, posed: posed.posed || (isTVRemoteOpenRef.current && !isWalking), standing: posed.standing || (isMine && !life.seated), asleep: userActivity === 'sleep' && !isMine });
        keepCupLevel(user);
      }
      if (partnerObj) {
        limpOf(partnerObj).end(delta, { ...theirs, asleep: roomMode === 'partner' && (isSleeping || partnerActivity === 'sleep') && !sceneState.current.partnerIsWalking });
        keepCupLevel(partnerObj);
      }

      renderer.render(scene, camera);

      // Sync In-World TV Screen CSS3D Object with 3D TV Screen Mesh
      const activeTv = sceneState.current.tvMeshes?.[0];
      const tvCssObj = sceneState.current.tvCssObject;
      const screenMesh = activeTv?.userData?.screenMesh;

      if (activeTv && tvCssObj && screenMesh && isTVPoweredRef.current && !isMusicOnTVRef.current) {
        const worldPos = new THREE.Vector3();
        const worldQuat = new THREE.Quaternion();
        screenMesh.getWorldPosition(worldPos);
        screenMesh.getWorldQuaternion(worldQuat);

        // Nudge forward slightly along the screen normal (+Z) so it sits cleanly on the screen face
        const normal = new THREE.Vector3(0, 0, 1).applyQuaternion(worldQuat).normalize();
        tvCssObj.position.copy(worldPos).addScaledVector(normal, 0.008);
        tvCssObj.quaternion.copy(worldQuat);

        // Check if screen is facing camera
        const toCamera = camera.position.clone().sub(worldPos).normalize();
        const facingDot = normal.dot(toCamera);

        if (facingDot > 0.02) {
          tvCssObj.visible = true;
          if (sceneState.current.tvWrapper) {
            sceneState.current.tvWrapper.style.display = 'block';
          }
        } else {
          tvCssObj.visible = false;
          if (sceneState.current.tvWrapper) {
            sceneState.current.tvWrapper.style.display = 'none';
          }
        }
      } else if (tvCssObj) {
        tvCssObj.visible = false;
        if (sceneState.current.tvWrapper) {
          sceneState.current.tvWrapper.style.display = 'none';
        }
      }

      if (sceneState.current.cssRenderer && sceneState.current.cssScene) {
        sceneState.current.cssRenderer.render(sceneState.current.cssScene, camera);
      }

      if (isTabActiveRef.current && !document.hidden) {
        animationFrameId = requestAnimationFrame(animate);
      }
    };

    startAnimate();

    const handleTabVisibility = () => {
      if (!document.hidden && isTabActiveRef.current) {
        startAnimate();
      }
    };
    document.addEventListener('visibilitychange', handleTabVisibility);

    const handleResize = () => {
      if (!container || !container.clientWidth || !container.clientHeight) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
      if (sceneState.current.cssRenderer) {
        sceneState.current.cssRenderer.setSize(container.clientWidth, container.clientHeight);
      }
    };

    window.addEventListener('resize', handleResize);
    // The room also changes size without a window resize (sidebar collapse, rotation, layout shifts)
    const roomResizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => handleResize()) : null;
    if (roomResizeObserver) roomResizeObserver.observe(container);

    return () => {
      if (roomResizeObserver) roomResizeObserver.disconnect();
      document.removeEventListener('visibilitychange', handleTabVisibility);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', resetMovementKeys);
      window.removeEventListener('focus', resetMovementKeys);
      document.removeEventListener('visibilitychange', resetMovementKeys);
      window.removeEventListener('resize', handleResize);
      container.removeEventListener('pointerdown', handlePointerDown, true);
      window.removeEventListener('pointercancel', handlePointerCancel);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
      }
      if (sceneState.current.controls) {
        sceneState.current.controls.dispose();
      }
      sceneState.current.floatingHearts.forEach(h => {
        scene.remove(h);
        if (h.geometry) h.geometry.dispose();
        if (h.material) h.material.dispose();
      });
      sceneState.current.floatingHearts = [];
      disposeFloatingZzz(sceneState.current.floatingZzz, scene);
      sceneState.current.alienMeshes = [];
      if (sceneState.current.activityProps.length > 0) {
        sceneState.current.activityProps.forEach(p => {
          scene.remove(p);
          if (p.geometry) p.geometry.dispose();
          if (p.material) {
            if (Array.isArray(p.material)) p.material.forEach(m => m.dispose());
            else p.material.dispose();
          }
        });
        sceneState.current.activityProps = [];
      }
      if (renderer.domElement && renderer.domElement.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement);
      }
      if (sceneState.current.envTexture) {
        sceneState.current.envTexture.dispose();
        sceneState.current.envTexture = null;
      }
      if (sceneState.current.pmremGenerator) {
        sceneState.current.pmremGenerator.dispose();
        sceneState.current.pmremGenerator = null;
      }
      if (sceneState.current.cssRenderer?.domElement?.parentNode) {
        sceneState.current.cssRenderer.domElement.parentNode.removeChild(sceneState.current.cssRenderer.domElement);
      }
      sceneState.current.cssRenderer = null;
      sceneState.current.cssScene = null;
      sceneState.current.tvCssObject = null;
      sceneState.current.tvIframe = null;
      sceneState.current.tvWrapper = null;

      // Deep clean entire scene graph to free GPU geometry buffers and textures from RAM
      if (scene) {
        scene.traverse((obj) => {
          if (obj.geometry) {
            obj.geometry.dispose();
          }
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

      renderer.dispose();
    };
  }, [
    currentUser?.name, 
    partner?.name, 
    currentUser?.currentActivity, 
    partner?.currentActivity, 
    roomMode, 
    isSleeping, 
    effectiveIsPartnerOnline,
    roomLook,
    toyStoryTheme
  ]);

  useEffect(() => { sceneState.current.syncDecorations?.(decorations); }, [decorations]);

  // Live Hot-Swap of Partner 3D Avatar (Clothes, Outfit, Hair, Accessories, Skin, Expression)
  useEffect(() => {
    const scene = sceneState.current?.scene;
    const oldMesh = sceneState.current?.partnerMesh;
    if (!scene) return;

    const currentPos = oldMesh ? oldMesh.position.clone() : new THREE.Vector3(1.2, 0, 0);
    const currentRotY = oldMesh ? oldMesh.rotation.y : -Math.PI / 4;

    const newMesh = buildAvatarModel({
      ...(partner.avatar || {}),
      expression: (isSleeping || partner.currentActivity === 'sleep') ? 'sleep' : (partner.avatar?.expression || 'smile')
    });
    newMesh.position.copy(currentPos);
    newMesh.rotation.y = currentRotY;

    changeClothes(oldMesh, newMesh);
    if (oldMesh) scene.remove(oldMesh);
    scene.add(newMesh);
    sceneState.current.partnerMesh = newMesh;
  }, [
    partner.avatar?.modelType,
    partner.avatar?.modelUrl,
    partner.avatar?.glbPreset,
    partner.avatar?.skin,
    partner.avatar?.hairStyle,
    partner.avatar?.hairColor,
    partner.avatar?.outfit,
    partner.avatar?.outfitColor,
    partner.avatar?.accessory,
    partner.avatar?.expression,
    roomMode,
    isSleeping,
    partner.currentActivity
  ]);

  // Live Hot-Swap of User 3D Avatar (Clothes, Outfit, Hair, Accessories, Skin, Expression)
  useEffect(() => {
    const scene = sceneState.current?.scene;
    const oldMesh = sceneState.current?.userMesh;
    if (!scene) return;

    const currentPos = oldMesh ? oldMesh.position.clone() : new THREE.Vector3(0, 0, 1.5);
    const currentRotY = oldMesh ? oldMesh.rotation.y : 0;

    const newMesh = buildAvatarModel({
      ...(currentUser.avatar || {}),
      expression: currentUser.currentActivity === 'sleep' ? 'sleep' : (currentUser.avatar?.expression || 'smile')
    });
    newMesh.position.copy(currentPos);
    newMesh.rotation.y = currentRotY;

    changeClothes(oldMesh, newMesh);
    if (oldMesh) scene.remove(oldMesh);
    scene.add(newMesh);
    sceneState.current.userMesh = newMesh;
  }, [
    currentUser.avatar?.modelType,
    currentUser.avatar?.modelUrl,
    currentUser.avatar?.glbPreset,
    currentUser.avatar?.skin,
    currentUser.avatar?.hairStyle,
    currentUser.avatar?.hairColor,
    currentUser.avatar?.outfit,
    currentUser.avatar?.outfitColor,
    currentUser.avatar?.accessory,
    currentUser.avatar?.expression,
    currentUser.currentActivity
  ]);

  // Actions for Partner Nighttime / Sleeping
  const handleTuckIn = () => {
    playPopSound();
    sceneState.current.together?.('tuck_in');
    showToast(`You gently pulled up the blanket so ${partner.name} stays warm`);
    say('alex', '*pulls blanket up*');

    // Sweet dreaming Zzzzz particle burst!
    const headPos = new THREE.Vector3();
    if (sceneState.current.partnerMesh?.userData.head) {
      sceneState.current.partnerMesh.userData.head.getWorldPosition(headPos);
    } else {
      headPos.set(-1.8, 0.75, -2.25);
    }
    spawnZzzBurst(
      sceneState.current.scene,
      sceneState.current.floatingZzz,
      sceneState.current.zzzTextures,
      headPos,
      4
    );
  };

  const handleWhisperSleep = () => {
    playPopSound();
    sceneState.current.together?.('whisper');
    showToast(`You whispered sweet dreams into ${partner.name}'s room`);
    say('alex', 'Sweet dreams, sleep warm...');

    // Sweet dreaming Zzzzz particle burst!
    const headPos = new THREE.Vector3();
    if (sceneState.current.partnerMesh?.userData.head) {
      sceneState.current.partnerMesh.userData.head.getWorldPosition(headPos);
    } else {
      headPos.set(-1.8, 0.75, -2.25);
    }
    spawnZzzBurst(
      sceneState.current.scene,
      sceneState.current.floatingZzz,
      sceneState.current.zzzTextures,
      headPos,
      4
    );
  };

  const handleLeaveBedsideNote = () => {
    playPopSound();
    addStickyNote('Thinking of you');
    showToast(`You left ${partner.name} a note: Thinking of you`);
  };

  const handleDoGymReps = () => {
    playCelebrateSound();
    showToast(`You powered through 10 dumbbell curls! Feeling strong and energized`);
    say('alex', 'Set complete! Feeling pumped!');
  };

  const handleStudyFocus = () => {
    playPopSound();
    showToast(`Reviewed study notes and lecture takeaways`);
    say('alex', 'Note to self: Exam coming up!');
  };

  const handleLaptopCode = () => {
    playPopSound();
    showToast(`Git commit & pushed: 'Building cozy things for us'`);
    say('alex', 'Code compiled successfully!');
  };

  const handleCheerPartner = () => {
    playCelebrateSound();
    sceneState.current.together?.('cheer');
    say('alex', `You got this, ${partner.name}! Proud of you!`);
  };

  const handleInfinityAndBeyond = () => {
    playCelebrateSound();
    sceneState.current.together?.('cheer');
    say('alex', 'To Infinity... and BEYOND!');
  };

  const handleAlienChant = () => {
    playAlienClawSound();
    if (sceneState.current.alienMeshes?.length) {
      sceneState.current.alienMeshes.forEach(a => a.onClick?.());
    }
    showToast('Aliens: "Ooooohhh! A stranger from the outside! The Claw is our master!"');
    say('alex', 'I come in peace!');
  };

  const handleChatBubble = (e) => {
    e.preventDefault();
    const text = chatInput.trim();
    if (!text) return;
    playPopSound();
    say('alex', text, 6);
    broadcastLiveEvent('VIRTUAL_WORLD_ACTION', { userId: currentUser.id, actionType: 'say', text, room: roomMode, from: currentUser.name || 'Your partner' });
    setChatInput('');
  };

  const together = (type) => { playPopSound(); sceneState.current.together?.(type); };
  const hasPartnerNear = scene3D.here;
  const seatName = isToyStory || roomMode !== 'shared' ? 'Sit down' : 'Sit on the couch';
  const button = (type, label, Icon, isMain = false) => (
    <button key={type} type="button" className={`room-btn${isMain ? ' is-main' : ''}`} onClick={() => together(type)}>{Icon && <Icon size={18} aria-hidden="true" />} {label}</button>
  );
  // The same buttons in every room: what you can do from where you are now
  const roomButtons = scene3D.seat ? [
    HOLDING.includes(scene3D.act)
      ? button('let_go', 'Let go', null, true)
      : scene3D.theirSeat === scene3D.seat && button('cuddle', 'Cuddle', Heart, true),
    scene3D.theirSeat === scene3D.seat && !HOLDING.includes(scene3D.act) && button('hands', 'Hold hands', HandHeart),
    scene3D.theirSeat === scene3D.seat && button('highfive', 'High five', Hand),
    button('tea', 'Tea', Coffee),
    button('stand', 'Stand up', ArrowUp, scene3D.theirSeat !== scene3D.seat)
  ] : [
    button('sit', scene3D.theirSeat ? `Sit with ${partner.name}` : seatName, Sofa, Boolean(scene3D.theirSeat)),
    button('hug', `Hug ${partner.name}`, Heart, !scene3D.theirSeat),
    button('wave', 'Wave', Hand),
    hasPartnerNear && button('tea', 'Tea', Coffee),
    hasPartnerNear && button('highfive', 'High five', PartyPopper),
    hasPartnerNear && button('dance', 'Dance', Music)
  ];

  // The walking buttons press the same keys as W A S D. A short tap still gives a whole step
  const walk = (key, down) => {
    if (down) {
      if (currentUser?.currentActivity !== 'roam') updateUserActivity('roam');
      sceneState.current.keys[key] = true;
    } else setTimeout(() => { sceneState.current.keys[key] = false; }, 180);
  };

  return (
    <div className="page-container" style={{ paddingBottom: '3rem' }}>
      
      {/* 1. ROOM LOCATION SELECTOR (VISIT PARTNER'S ROOM / SHARED ROOM / MY ROOM) */}
      <div className="room-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem', flexWrap: 'wrap', gap: '0.65rem' }}>
        <div>
          <h1 style={{ fontSize: 'var(--header-size)', marginBottom: '0.15rem' }}>
            {roomMode === 'partner' 
              ? `Visiting ${partner?.name || 'Partner'}'s Room in ${partner?.city?.split(',')?.[0] || 'Tokyo'}` 
              : roomMode === 'mine' 
                ? `My Room in ${currentUser?.city?.split(',')?.[0] || 'Vancouver'}` 
                : isToyStory
                  ? (toyStoryTheme === 'alien' ? 'Pizza Planet Arcade (Alien Edition)' : "Andy's Room (Toy Story Edition)")
                  : (roomConfig?.placeName || 'Our Shared Room')}
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            {roomMode === 'partner'
              ? (isSleeping 
                  ? `It's ${autoCondition.formattedTime} in ${partner.city?.split(',')?.[0] || 'Partner City'}. ${partner.name} is fast asleep` 
                  : `It's ${autoCondition.formattedTime} in ${partner.city?.split(',')?.[0] || 'Partner City'}. ${partner.name} is ${getActivityInfo(getEffectiveActivity(partner), partner).verb}`)
              : roomMode === 'mine'
                ? `You are ${getActivityInfo(getEffectiveActivity(currentUser), currentUser).verb}`
                : isToyStory
                  ? (toyStoryTheme === 'alien' 
                      ? 'The Claw, the aliens and the arcade.' 
                      : 'Cloud wallpaper, Andy\'s bed and all his toys.')
                  : `You and ${partner?.name || 'your partner'}, in the same place.`}
          </p>
        </div>

        {/* Room Switcher Pills: STRICTLY Partner's Room, Shared Room, My Room & Decorate */}
        <div className="scroll-pills-row" style={{ width: '100%', maxWidth: 'fit-content' }}>
          <button
            id="room-pill-partner"
            onClick={() => handleSwitchRoomWithDoor('partner')}
            disabled={doorTransition.active}
            className={roomMode === 'partner' ? 'btn-primary' : 'btn-outline'}
            style={{ fontSize: '0.8rem', padding: '0.35rem 0.75rem', whiteSpace: 'nowrap' }}
          >
            <MapPin size={13} /> {partner.name}'s Room
          </button>
          
          <button
            id="room-pill-shared"
            onClick={() => handleSwitchRoomWithDoor('shared')}
            disabled={doorTransition.active}
            className={roomMode === 'shared' ? 'btn-primary' : 'btn-outline'}
            style={{ fontSize: '0.8rem', padding: '0.35rem 0.75rem', whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
          >
            <Home size={13} /> Shared Room
            {isPartnerOnline && (
              <span
                style={{
                  width: '7px',
                  height: '7px',
                  borderRadius: '50%',
                  backgroundColor: '#22c55e',
                  boxShadow: '0 0 6px #22c55e',
                  display: 'inline-block'
                }}
                title={`${partner.name} is online roaming in the room!`}
              />
            )}
          </button>
          
          <button
            id="room-pill-mine"
            onClick={() => handleSwitchRoomWithDoor('mine')}
            disabled={doorTransition.active}
            className={roomMode === 'mine' ? 'btn-primary' : 'btn-outline'}
            style={{ fontSize: '0.8rem', padding: '0.35rem 0.75rem', whiteSpace: 'nowrap' }}
          >
            <Compass size={13} /> My Room
          </button>

          <button
            id="room-btn-decorate"
            onClick={() => { playPopSound(); setShowRoomCustomizer(true); }}
            className="btn-secondary"
            style={{ 
              fontSize: '0.8rem', 
              padding: '0.35rem 0.85rem', 
              whiteSpace: 'nowrap',
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem',
              boxShadow: '0 2px 8px rgba(224, 122, 95, 0.25)'
            }}
          >
            <Sliders size={13} /> Decorate
          </button>

          <button
            id="room-btn-wardrobe"
            onClick={() => {
              playPopSound();
              if (window.location.hash !== '#settings') {
                window.location.hash = '#settings';
              }
              setActiveTab('settings');
            }}
            className="btn-outline"
            style={{ 
              fontSize: '0.8rem', 
              padding: '0.35rem 0.85rem', 
              whiteSpace: 'nowrap',
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem',
              boxShadow: '0 2px 8px rgba(43, 58, 76, 0.15)'
            }}
            title="Customize 3D clothes and save outfit to database"
          >
            <Shirt size={13} /> Outfits
          </button>
        </div>
      </div>

      {/* 3D Viewport */}
      <div 
        className="room-viewport"
        style={{
          position: 'relative',
          width: '100%',
          height: 'clamp(380px, 66vh, 680px)',
          borderRadius: 'var(--radius-lg)',
          overflow: 'hidden',
          background: 'var(--bg-muted)',
          border: '1px solid var(--border-subtle)',
          boxShadow: 'var(--shadow-card)',
          touchAction: 'none'
        }}
      >
        <div 
          ref={mountRef} 
          className="room-viewport-picture"
          style={{ 
            width: '100%', 
            height: '100%',
            transition: doorTransition.active
              ? 'transform 0.44s cubic-bezier(0.2, 0.8, 0.2, 1), filter 0.3s ease'
              : transitionPhase === 'idle' 
                ? 'opacity 0.28s cubic-bezier(0.2, 0.8, 0.2, 1), transform 0.28s cubic-bezier(0.2, 0.8, 0.2, 1), filter 0.28s ease'
                : transitionPhase === 'exit'
                  ? 'opacity 0.18s cubic-bezier(0.4, 0, 1, 1), transform 0.18s cubic-bezier(0.4, 0, 1, 1), filter 0.18s ease'
                  : 'none',
            opacity: transitionPhase === 'idle' ? 1 : 0.25,
            transform: doorTransition.phase === 'passing_through'
              ? 'scale(1.08)'
              : transitionPhase === 'idle'
                ? 'scale(1) translateX(0)'
                : transitionPhase === 'exit'
                  ? (transitionDirection === 'next' ? 'scale(0.97) translateX(-24px)' : 'scale(0.97) translateX(24px)')
                  : (transitionDirection === 'next' ? 'scale(0.97) translateX(24px)' : 'scale(0.97) translateX(-24px)'),
            filter: doorTransition.phase === 'opening'
              ? 'brightness(1.16)'
              : transitionPhase === 'idle' ? 'none' : 'blur(3px)'
          }} 
        />

        {/* Smooth Room Transition Ambience Overlay */}
        <div 
          style={{
            position: 'absolute',
            inset: 0,
            background: 'radial-gradient(circle at center, rgba(255, 255, 255, 0.2) 0%, rgba(255, 255, 255, 0) 70%)',
            pointerEvents: 'none',
            opacity: transitionPhase !== 'idle' ? 1 : 0,
            transition: 'opacity 0.22s ease',
            zIndex: 6
          }}
        />

        {/* ============================================================== */}
        {/* IMMERSIVE 3D DOOR WALKTHROUGH TRANSITION OVERLAY               */}
        {/* ============================================================== */}
        {doorTransition.active && (
          <div
            id="door-walkthrough-portal"
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 35,
              pointerEvents: 'none',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              perspective: '1200px',
              backgroundColor: doorTransition.phase === 'passing_through' ? 'rgba(255, 252, 245, 0.5)' : 'rgba(10, 14, 22, 0.42)',
              backdropFilter: doorTransition.phase === 'passing_through' ? 'none' : 'blur(4px)',
              transition: 'background-color 0.4s ease, backdrop-filter 0.4s ease'
            }}
          >
            {/* Volumetric Warm Golden Ambient Beam */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: 'radial-gradient(circle at center, rgba(254, 240, 138, 0.55) 0%, rgba(217, 119, 6, 0.22) 42%, rgba(0, 0, 0, 0) 70%)',
                opacity: doorTransition.phase === 'opening' ? 1 : doorTransition.phase === 'passing_through' ? 0.3 : 0.6,
                transform: doorTransition.phase === 'passing_through' ? 'scale(2.0)' : 'scale(1)',
                transition: 'all 0.48s cubic-bezier(0.2, 0.8, 0.2, 1)'
              }}
            />

            {/* Floating Room Entry Badge */}
            <div
              style={{
                position: 'absolute',
                top: '12%',
                padding: '0.45rem 1.25rem',
                borderRadius: '999px',
                background: 'rgba(255, 255, 255, 0.94)',
                border: '1.5px solid rgba(224, 122, 95, 0.4)',
                boxShadow: '0 8px 24px rgba(0, 0, 0, 0.22)',
                color: '#292E28',
                fontSize: '0.92rem',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                gap: '0.45rem',
                zIndex: 40,
                transform: doorTransition.phase === 'passing_through' ? 'translateY(-25px) scale(1.15)' : 'translateY(0) scale(1)',
                opacity: doorTransition.phase === 'passing_through' ? 0 : 1,
                transition: 'all 0.35s cubic-bezier(0.2, 0.8, 0.2, 1)',
                backdropFilter: 'blur(8px)'
              }}
            >
              <span style={{ fontSize: '1.1rem' }}>{doorTransition.badge}</span>
              <span>Entering {doorTransition.targetTitle}...</span>
              <span style={{ fontSize: '0.75rem', fontWeight: 500, color: '#64748B', paddingLeft: '0.2rem' }}>
                ({doorTransition.targetCity})
              </span>
            </div>

            {/* 3D Door Portal Rig */}
            <div
              style={{
                position: 'relative',
                width: '180px',
                height: '320px',
                transformStyle: 'preserve-3d',
                transform: doorTransition.phase === 'entering'
                  ? 'scale(1) translateZ(0)'
                  : doorTransition.phase === 'opening'
                    ? 'scale(1.08) translateZ(60px)'
                    : 'scale(3.2) translateZ(320px)',
                opacity: doorTransition.phase === 'passing_through' ? 0 : 1,
                transition: 'transform 0.46s cubic-bezier(0.2, 0.8, 0.2, 1), opacity 0.28s ease',
                zIndex: 38
              }}
            >
              {/* Outer Architrave Door Frame (Ivory / Wood Molding) */}
              <div
                style={{
                  position: 'absolute',
                  inset: '-10px -12px 0 -12px',
                  border: '10px solid #FAF7F0',
                  borderBottom: 'none',
                  borderRadius: '6px 6px 0 0',
                  boxShadow: '0 12px 36px rgba(0, 0, 0, 0.45), inset 0 0 8px rgba(0, 0, 0, 0.1)',
                  zIndex: 30
                }}
              >
                {/* Top Crown Molding Overhang */}
                <div
                  style={{
                    position: 'absolute',
                    top: '-15px',
                    left: '-14px',
                    right: '-14px',
                    height: '14px',
                    background: '#F0EDE4',
                    borderRadius: '3px',
                    boxShadow: '0 3px 8px rgba(0, 0, 0, 0.2)'
                  }}
                />
              </div>

              {/* Inside Gateway Void / Light Stream Portal */}
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'linear-gradient(175deg, #FFFBEB 0%, #FEF08A 45%, #F59E0B 100%)',
                  boxShadow: 'inset 0 0 35px rgba(234, 88, 12, 0.4), 0 0 50px rgba(253, 224, 71, 0.7)',
                  overflow: 'hidden',
                  zIndex: 10,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                {/* Streaming Light Rays */}
                <div
                  style={{
                    width: '100%',
                    height: '100%',
                    background: 'repeating-linear-gradient(90deg, rgba(255,255,255,0.4) 0px, rgba(255,255,255,0.4) 6px, transparent 6px, transparent 18px)',
                    opacity: doorTransition.phase === 'opening' || doorTransition.phase === 'passing_through' ? 0.85 : 0.2,
                    transform: 'skewX(-10deg)',
                    transition: 'opacity 0.3s ease'
                  }}
                />
              </div>

              {/* Floor Threshold Plate */}
              <div
                style={{
                  position: 'absolute',
                  bottom: '-4px',
                  left: '-12px',
                  right: '-12px',
                  height: '8px',
                  background: '#E2D9C8',
                  borderRadius: '2px',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
                  zIndex: 32
                }}
              />

              {/* The Swinging Door Leaf Slab */}
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: '#FDFBF7',
                  border: '1px solid #EBE5D8',
                  boxShadow: 'inset 0 0 10px rgba(0, 0, 0, 0.05), 4px 0 12px rgba(0, 0, 0, 0.2)',
                  transformOrigin: 'left center',
                  transformStyle: 'preserve-3d',
                  transform: doorTransition.phase === 'entering'
                    ? 'rotateY(0deg)'
                    : 'rotateY(-84deg) translateZ(-6px)',
                  transition: 'transform 0.44s cubic-bezier(0.2, 0.8, 0.2, 1)',
                  zIndex: 20,
                  display: 'flex',
                  flexDirection: 'column',
                  padding: '12px 10px',
                  justifyContent: 'space-between'
                }}
              >
                {/* 6 Raised Door Panels */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', height: '100%' }}>
                  {/* Top Pair */}
                  <div style={{ background: '#F8F5EE', border: '1px solid #E2D9C8', borderRadius: '3px', boxShadow: 'inset 1px 1px 2px rgba(0,0,0,0.06)' }} />
                  <div style={{ background: '#F8F5EE', border: '1px solid #E2D9C8', borderRadius: '3px', boxShadow: 'inset 1px 1px 2px rgba(0,0,0,0.06)' }} />
                  {/* Middle Pair (Tall) */}
                  <div style={{ background: '#F8F5EE', border: '1px solid #E2D9C8', borderRadius: '3px', boxShadow: 'inset 1px 1px 2px rgba(0,0,0,0.06)', gridRow: 'span 2' }} />
                  <div style={{ background: '#F8F5EE', border: '1px solid #E2D9C8', borderRadius: '3px', boxShadow: 'inset 1px 1px 2px rgba(0,0,0,0.06)', gridRow: 'span 2' }} />
                  {/* Bottom Pair */}
                  <div style={{ background: '#F8F5EE', border: '1px solid #E2D9C8', borderRadius: '3px', boxShadow: 'inset 1px 1px 2px rgba(0,0,0,0.06)' }} />
                  <div style={{ background: '#F8F5EE', border: '1px solid #E2D9C8', borderRadius: '3px', boxShadow: 'inset 1px 1px 2px rgba(0,0,0,0.06)' }} />
                </div>

                {/* Polished Brass Knob Assembly */}
                <div
                  style={{
                    position: 'absolute',
                    right: '12px',
                    top: '52%',
                    transform: 'translateY(-50%)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 25
                  }}
                >
                  {/* Escutcheon Plate */}
                  <div
                    style={{
                      width: '10px',
                      height: '28px',
                      background: 'linear-gradient(180deg, #FACC15 0%, #CA8A04 100%)',
                      borderRadius: '2px',
                      boxShadow: '0 1px 3px rgba(0,0,0,0.3)'
                    }}
                  />
                  {/* Brass Sphere Knob (with rotation on click) */}
                  <div
                    style={{
                      position: 'absolute',
                      right: '-3px',
                      width: '16px',
                      height: '16px',
                      borderRadius: '50%',
                      background: 'radial-gradient(circle at 35% 35%, #FEF08A 0%, #EAB308 55%, #854D0E 100%)',
                      boxShadow: '0 2px 5px rgba(0,0,0,0.35)',
                      transform: doorTransition.phase === 'opening' || doorTransition.phase === 'passing_through' ? 'rotate(35deg)' : 'rotate(0deg)',
                      transition: 'transform 0.2s ease'
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Responsive Top Bar Navigation & Media Controls */}
        <div className="room-viewport-topbar">
          {/* Left: Room Theme or Avatar Room Pill */}
          <div
            id="room-3d-banner"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.25rem',
              background: 'rgba(255, 255, 255, 0.94)',
              backdropFilter: 'blur(10px)',
              padding: roomMode === 'shared' ? '0.22rem 0.45rem' : '0.34rem 0.75rem',
              borderRadius: 'var(--radius-full)',
              fontSize: '0.8rem',
              fontWeight: 600,
              color: '#1E293B',
              boxShadow: '0 2px 8px rgba(0, 0, 0, 0.08)',
              border: (roomMode === 'shared' && isToyStory) ? '1.5px solid #90cdf4' : '1px solid #CBD5E1',
              userSelect: 'none',
              flexShrink: 0
            }}
          >
            {roomMode === 'shared' ? (
              <>
                {/* Simple Previous Button */}
                <button
                  id="theme-banner-prev-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    handlePrevTheme();
                  }}
                  disabled={transitionPhase !== 'idle'}
                  className="room-arrow"
                  aria-label="Previous room style" title="Previous room style"
                >
                  <ChevronLeft size={20} aria-hidden="true" />
                </button>

                {/* Theme Name & Counter */}
                <div 
                  style={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: '0.3rem', 
                    padding: '0 0.25rem',
                    opacity: transitionPhase !== 'idle' ? 0.35 : 1,
                    transform: transitionPhase !== 'idle' ? 'scale(0.96)' : 'scale(1)',
                    transition: 'all 0.18s ease'
                  }}
                >
                  <span style={{ fontSize: '1rem' }}>{currentThemePreset.icon}</span>
                  <span 
                    className="room-theme-title-text"
                    style={{ 
                      fontWeight: 700, 
                      fontSize: '0.8rem', 
                      color: '#1e293b', 
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      maxWidth: '140px'
                    }}
                  >
                    {currentThemePreset.name.replace(/\s*\([^)]*\)/g, '')}
                  </span>
                  <span className="room-theme-counter-badge" style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 500, flexShrink: 0 }}>
                    ({currentThemeIndex + 1}/{PLACE_PRESETS.length})
                  </span>
                </div>

                {/* Simple Next Button */}
                <button
                  id="theme-banner-next-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleNextTheme();
                  }}
                  disabled={transitionPhase !== 'idle'}
                  className="room-arrow"
                  aria-label="Next room style" title="Next room style"
                >
                  <ChevronRight size={20} aria-hidden="true" />
                </button>
              </>
            ) : (
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0 0.3rem' }}>
                <MapPin size={13} color="var(--primary-dark)" />
                <span style={{ fontWeight: 700, fontSize: '0.78rem', whiteSpace: 'nowrap' }}>
                  {roomMode === 'partner' 
                    ? `${partner.name}'s Room (${partner.city?.split(',')?.[0] || 'Tokyo'})` 
                    : `${currentUser.name}'s Room`}
                </span>
              </div>
            )}
          </div>

          {isPartnerOnline && (
            <div
              id="room-partner-live-badge"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                background: 'rgba(255, 255, 255, 0.94)',
                border: '1.5px solid #22c55e',
                borderRadius: '999px',
                padding: '0.24rem 0.65rem',
                fontSize: '0.75rem',
                fontWeight: 700,
                color: '#15803d',
                backdropFilter: 'blur(8px)',
                boxShadow: '0 2px 6px rgba(34, 197, 94, 0.2)',
                userSelect: 'none',
                flexShrink: 0
              }}
            >
              <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#22c55e', boxShadow: '0 0 6px #22c55e', display: 'inline-block' }} />
              <span>{partner.name} Online</span>
            </div>
          )}

          {/* Right Group: Unified Audio/Media Strip + Decorate Button */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '0.35rem', flex: '1 1 auto', minWidth: 0 }}>
            {/* Quick Media Strip: NEVER wraps vertically */}
            <div className="room-audio-pill" onClick={(e) => e.stopPropagation()}>
              <MiniPlayer withSkip />

              {/* Watch YouTube Together Banner Button */}
              <button
                id="room-watch-youtube-btn"
                className="room-btn room-hide-on-mobile"
                onClick={(e) => {
                  e.stopPropagation();
                  playPopSound();
                  stop();
                  openWatchTogether();
                }}
              >
                <Tv size={18} aria-hidden="true" />
                <span>Watch together</span>
              </button>
            </div>

          </div>
        </div>

        {/* Floating Quick Action Controls (Top-Left of 3D Scene) */}
        <div
          id="room-top-left-floating-controls"
          className="room-tools"
          style={{
            position: 'absolute',
            top: '4.1rem',
            left: '0.65rem',
            display: liveDecoratingMode ? 'none' : 'flex',
            alignItems: 'center',
            gap: '0.45rem',
            zIndex: 22,
            pointerEvents: 'auto'
          }}
        >
          {/* Simple First-Person View (FPV) Toggle Button */}
          <button
            id="room-pov-btn-fpv"
            onClick={() => changePov(cameraPov === 'fpv' ? 'iso' : 'fpv')}
            className="room-btn"
            title={cameraPov === 'fpv' ? 'Switch back to third-person view' : 'Step into the room in first-person view'}
          >
            <Eye size={18} aria-hidden="true" />
            <span className="room-btn-label">{cameraPov === 'fpv' ? 'Whole room' : 'My view'}</span>
          </button>

          {roomMode !== 'partner' && (
            <button type="button" id="room-btn-decor-mode-floating" className="room-btn" onClick={() => { playPopSound(); setMoving(true); }}>
              <Move size={18} aria-hidden="true" /> <span className="room-btn-label">Move furniture</span>
            </button>
          )}

          {hasTVInRoom && (
            <div className="room-tv">
              <button type="button" id="room-tv-remote-trigger-btn" className="room-btn" aria-expanded={isTVRemoteOpen} onClick={() => { playTVClickSound(true); setIsTVRemoteOpen(!isTVRemoteOpen); }}>
                <Tv size={18} aria-hidden="true" /> <span className="room-btn-label">TV</span>
              </button>
              {isTVPowered && !isMusicOnTV && isTVMuted && <button type="button" id="room-tv-quick-unmute-btn" className="room-btn" onClick={() => setIsTVMuted(false)}><Volume2 size={18} aria-hidden="true" /> <span className="room-btn-label">Turn on sound</span></button>}
              {isTVPowered && !isMusicOnTV && getSong(music) && <button type="button" className="room-btn" onClick={showMusicOnTV}><Music size={18} aria-hidden="true" /> <span className="room-btn-label">Show my music</span></button>}
            </div>
          )}
        </div>

        {/* FPV Mode Reticle Crosshair Dot (Eye-level focus point) */}
        {cameraPov === 'fpv' && (
          <div
            id="fpv-reticle-dot"
            style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              width: '6px',
              height: '6px',
              borderRadius: '50%',
              backgroundColor: 'rgba(255, 255, 255, 0.9)',
              boxShadow: '0 0 3px rgba(0, 0, 0, 0.8), 0 0 8px rgba(255, 255, 255, 0.7)',
              pointerEvents: 'none',
              zIndex: 25
            }}
          />
        )}

        {/* Speech Bubbles (Smoothly follow avatar characters in 3D space) */}
        {activeSpeech.alex && (
          <div 
            ref={alexBubbleRef}
            style={{
              position: 'absolute',
              transform: 'translate(-50%, -100%)',
              willChange: 'left, top',
              background: '#FFFFFF',
              color: 'var(--text-main, #232B2B)',
              padding: '0.45rem 0.85rem',
              borderRadius: '16px',
              border: '2px solid #232B2B',
              fontSize: '0.825rem',
              fontWeight: 600,
              boxShadow: '0 4px 16px rgba(0, 0, 0, 0.16), 0 2px 0 #232B2B',
              pointerEvents: 'none',
              zIndex: 30,
              maxWidth: '220px',
              minWidth: '90px',
              wordBreak: 'break-word',
              lineHeight: 1.3,
              transition: 'opacity 0.15s ease'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', marginBottom: '0.2rem' }}>
              <span 
                style={{ 
                  fontSize: '0.75rem', 
                  color: '#FFFFFF',
                  background: 'var(--primary-dark, #34445C)',
                  padding: '0.1rem 0.45rem',
                  borderRadius: '999px',
                  fontWeight: 700, 
                  letterSpacing: '0.02em',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.2rem'
                }}
              >
                <span>{currentUser.name}</span>
              </span>
            </div>
            <div style={{ color: '#232B2B', padding: '0 0.1rem' }}>
              {activeSpeech.alex}
            </div>
            {/* Comic speech bubble tail pointing directly at character head */}
            <div 
              style={{
                position: 'absolute',
                bottom: '-9px',
                left: '50%',
                transform: 'translateX(-50%)',
                width: 0,
                height: 0,
                borderLeft: '7px solid transparent',
                borderRight: '7px solid transparent',
                borderTop: '9px solid #232B2B'
              }}
            >
              <div 
                style={{
                  position: 'absolute',
                  top: '-10px',
                  left: '-5px',
                  width: 0,
                  height: 0,
                  borderLeft: '5px solid transparent',
                  borderRight: '5px solid transparent',
                  borderTop: '7px solid #FFFFFF'
                }}
              />
            </div>
          </div>
        )}

        {activeSpeech.sam && (
          <div 
            ref={samBubbleRef}
            style={{
              position: 'absolute',
              transform: 'translate(-50%, -100%)',
              willChange: 'left, top',
              background: '#FFFFFF',
              color: 'var(--text-main, #232B2B)',
              padding: '0.45rem 0.85rem',
              borderRadius: '16px',
              border: '2px solid #232B2B',
              fontSize: '0.825rem',
              fontWeight: 600,
              boxShadow: '0 4px 16px rgba(0, 0, 0, 0.16), 0 2px 0 #232B2B',
              pointerEvents: 'none',
              zIndex: 29,
              maxWidth: '220px',
              minWidth: '90px',
              wordBreak: 'break-word',
              lineHeight: 1.3,
              transition: 'opacity 0.15s ease'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', marginBottom: '0.2rem' }}>
              <span 
                style={{ 
                  fontSize: '0.75rem', 
                  color: '#FFFFFF',
                  background: 'var(--secondary, #E07A5F)',
                  padding: '0.1rem 0.45rem',
                  borderRadius: '999px',
                  fontWeight: 700, 
                  letterSpacing: '0.02em',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.2rem'
                }}
              >
                <span>{partner.name}</span>
              </span>
            </div>
            <div style={{ color: '#232B2B', padding: '0 0.1rem' }}>
              {activeSpeech.sam}
            </div>
            {/* Comic speech bubble tail pointing directly at character head */}
            <div 
              style={{
                position: 'absolute',
                bottom: '-9px',
                left: '50%',
                transform: 'translateX(-50%)',
                width: 0,
                height: 0,
                borderLeft: '7px solid transparent',
                borderRight: '7px solid transparent',
                borderTop: '9px solid #232B2B'
              }}
            >
              <div 
                style={{
                  position: 'absolute',
                  top: '-10px',
                  left: '-5px',
                  width: 0,
                  height: 0,
                  borderLeft: '5px solid transparent',
                  borderRight: '5px solid transparent',
                  borderTop: '7px solid #FFFFFF'
                }}
              />
            </div>
          </div>
        )}

        {interactionToast && (
          <div
            className="chat-bubble-toast"
            className="room-toast"
          >
            <span>{interactionToast}</span>
            <button type="button" aria-label="Close" onClick={() => setInteractionToast(null)}><X size={16} /></button>
          </div>
        )}

        {/* Bottom left: D-pad */}
        <div
          className="room-mobile-dpad-container"
          style={{
            position: 'absolute',
            bottom: '0.65rem',
            left: '0.65rem',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
            gap: '0.45rem',
            zIndex: 25,
            pointerEvents: 'none'
          }}
        >
          {/* On-screen D-pad */}
          {!liveDecoratingMode && (
            <div className="room-pad" role="group" aria-label="Walk">
              {[['forward', 'Walk forward', ArrowUp], ['left', 'Walk left', ArrowLeft], ['jump'], ['right', 'Walk right', ArrowRight], ['backward', 'Walk back', ArrowDown]].map(([key, label, Icon]) => key === 'jump'
                ? <button key={key} type="button" className="is-jump" onClick={() => sceneState.current.triggerJump?.()}>Jump</button>
                : <button key={key} type="button" className={`is-${key}`} aria-label={label} title={`${label}: hold to keep going`} onContextMenu={(e) => e.preventDefault()}
                    onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); walk(key, true); }}
                    onPointerUp={() => walk(key, false)} onPointerCancel={() => walk(key, false)}
                    onClick={(e) => { if (e.detail === 0) { walk(key, true); walk(key, false); } }}><Icon size={22} aria-hidden="true" /></button>)}
            </div>
          )}
        </div>

        {/* Hotspot Action Buttons */}
        <div
          className="room-viewport-action-buttons"
          hidden={liveDecoratingMode}
          style={{
            position: 'absolute',
            bottom: '0.65rem',
            right: '0.65rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.4rem',
            alignItems: 'flex-end',
            maxWidth: 'calc(100% - 130px)',
            zIndex: 25,
            pointerEvents: 'auto'
          }}
        >
          <div className="room-actions">
            {scene3D.holds ? <>
              <button type="button" className="room-btn is-main" onClick={() => sceneState.current.toss?.(true)}><Send size={18} aria-hidden="true" /> Throw{hasPartnerNear ? ` to ${partner.name}` : ''}</button>
              <button type="button" className="room-btn" onClick={() => sceneState.current.toss?.(false)}>Put down</button>
            </> : <>
              {roomMode === 'mine' && getEffectiveActivity(currentUser) === 'gym' && <button type="button" className="room-btn" onClick={handleDoGymReps}>Do 10 curls</button>}
              {roomMode === 'mine' && getEffectiveActivity(currentUser) === 'laptop' && <button type="button" className="room-btn" onClick={handleLaptopCode}>Show what you are working on</button>}
              {roomMode === 'mine' && getEffectiveActivity(currentUser) === 'class' && <button type="button" className="room-btn" onClick={handleStudyFocus}>Go over your notes</button>}
              {roomMode === 'partner' && !isSleeping && !scene3D.seat && <button type="button" className="room-btn" onClick={handleCheerPartner}>Cheer {partner.name} on</button>}
              {isToyStory && !isSleeping && !scene3D.seat && <button type="button" className="room-btn" onClick={handleInfinityAndBeyond}>To Infinity & Beyond!</button>}
              {isToyStory && !isSleeping && !scene3D.seat && <button type="button" className="room-btn" onClick={handleAlienChant}>"The Claw!"</button>}
              {isSleeping && !scene3D.seat ? <>
                <button type="button" className="room-btn is-main" onClick={handleTuckIn}>Tuck in blanket</button>
                <button type="button" className="room-btn" onClick={handleWhisperSleep}>Whisper sweet dreams</button>
                <button type="button" className="room-btn" onClick={handleLeaveBedsideNote}>Leave a note</button>
              </> : roomButtons}
            </>}
          </div>
        </div>

        {liveDecoratingMode && (
          <div id="live-decorating-hud" className="room-moving" role="group" aria-label="Move furniture">
            <p role="status">{selectedItem ? <><strong>{furnitureName(selectedItem)}</strong> Drag it, or tap the floor.</> : decorations.length ? 'Drag a piece of furniture to move it.' : 'Nothing to move yet.'}</p>
            {selectedItem && <>
              <button type="button" className="room-btn" onClick={() => changeItem(selectedItem.id, turned(selectedItem))}><RotateCw size={18} aria-hidden="true" /> Turn</button>
              <button type="button" className="room-btn" onClick={removeSelected}><Trash2 size={18} aria-hidden="true" /> Remove</button>
            </>}
            {undoList.length > 0 && <button type="button" className="room-btn" onClick={undoChange}><Undo2 size={18} aria-hidden="true" /> Undo</button>}
            <button type="button" className="room-btn" onClick={() => { playPopSound(); setShowRoomCustomizer(true); }}><Plus size={18} aria-hidden="true" /> Add</button>
            <button type="button" className="room-btn is-main" onClick={() => { playPopSound(); setMoving(false); }}>Done</button>
          </div>
        )}
      </div>

      {/* Room status and your activity: below the room so the room comes first */}
      <div className="room-below">
        <form className="room-say" onSubmit={handleChatBubble}>
          <input type="text" aria-label={`Say something to ${partner.name}`} placeholder={isSleeping ? `Whisper to ${partner.name}, who is asleep` : `Say something to ${partner.name}`} value={chatInput} onChange={(e) => setChatInput(e.target.value)} />
          <button type="submit" className="btn-primary">Send</button>
        </form>
        <label className="room-activity">What you are doing
          <select value={currentUser.currentActivity || 'auto'} onChange={(e) => { playPopSound(); updateUserActivity(e.target.value); }}>
            {ROOM_ACTIVITIES.map((act) => <option key={act.id} value={act.id}>{act.id === 'auto' ? `Follow my day (now: ${getActivityInfo(getEffectiveActivity(currentUser), currentUser).title})` : act.label}</option>)}
          </select>
        </label>
        <p className="room-keys">Click the floor or use W A S D to walk. Hold Shift to run, press Space to jump. Click the couch to sit, or the ball to pick it up.</p>
      </div>

      <RoomCustomizerModal
        isOpen={showRoomCustomizer}
        onClose={() => setShowRoomCustomizer(false)}
        roomConfig={roomConfig}
        updateRoomConfig={updateRoomConfig}
        roomMode={roomMode}
        onEnterLivePlacingMode={(decId) => {
          setShowRoomCustomizer(false);
          if (!liveDecoratingMode) setMoving(true);
          setSelectedLiveDecId(decId);
        }}
      />

      {/* Pop-out Mini TV Floating Player (When enabled by user) */}
      {hasTVInRoom && isMiniVideoOpen && currentVideoState?.videoId && (
        <div 
          style={{
            position: 'fixed',
            bottom: '88px',
            right: '20px',
            width: '320px',
            height: '210px',
            zIndex: 90,
            borderRadius: '16px',
            overflow: 'hidden',
            boxShadow: '0 12px 36px rgba(0,0,0,0.4), 0 0 0 2px rgba(255,255,255,0.2)',
            background: '#0F172A',
            transition: 'all 0.25s cubic-bezier(0.34, 1.56, 0.64, 1)'
          }}
        >
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0.45rem 0.75rem',
            background: '#1E293B',
            color: '#F8FAFC',
            fontSize: '0.75rem',
            fontWeight: 600
          }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              TV Mini-Screen
            </span>
            <button 
              onClick={() => setIsMiniVideoOpen(false)}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#94A3B8',
                cursor: 'pointer',
                fontSize: '0.8rem',
                padding: '0.1rem 0.3rem'
              }}
              title="Close mini screen"
            >
              ✕
            </button>
          </div>
          <iframe
            id="lovi-room-tv-mini-iframe"
            key={`${currentVideoState.videoId}-mini`}
            src={`https://www.youtube-nocookie.com/embed/${currentVideoState.videoId}?autoplay=1&enablejsapi=1&playsinline=1&controls=1&mute=1&origin=${typeof window !== 'undefined' ? window.location.origin : ''}`}
            title="Lovi Mini TV Player"
            allow="autoplay; encrypted-media; picture-in-picture"
            style={{
              width: '100%',
              height: 'calc(100% - 30px)',
              border: 'none'
            }}
          />
        </div>
      )}

      {/* In-Room 3D TV Screen handles both synchronized video and audio directly on the television in 3D space */}

      {isTVRemoteOpen && hasTVInRoom && (
        <TVPanel
          on={isTVPowered} onPower={() => { playTVClickSound(!isTVPowered); setIsTVPowered(!isTVPowered); }}
          song={getSong(music)} showsMusic={isMusicOnTV} onMusic={showMusicOnTV}
          video={currentVideoState} onVideo={handleSelectTVChannel} onLink={handlePlayCustomTVUrl}
          muted={isTVMuted} volume={tvVolume} onVolume={(value) => { if (value > 0) setTvVolume(value); setIsTVMuted(value === 0); }}
          onNext={handleAutoNextVideo} onFullScreen={() => { setIsTVRemoteOpen(false); stop(); openWatchTogether(); }}
          small={isMiniVideoOpen} onSmall={() => setIsMiniVideoOpen(!isMiniVideoOpen)}
          isRetro={activeTVDecoration.type === 'tv_retro'}
          onStyle={(type) => { if (type !== activeTVDecoration.type) updateRoomConfig({ [decorKey]: putItem(decorations, activeTVDecoration.id, { ...activeTVDecoration, type, name: type === 'tv_retro' ? 'Old wooden TV' : 'Flat TV and stand' }) }); }}
          onClose={() => setIsTVRemoteOpen(false)}
        />
      )}
    </div>
  );
}
