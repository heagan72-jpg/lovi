import * as THREE from 'three';
import { softBox, softRound, softBall } from './shapes3D.js';

/**
 * Procedural Canvas Texture for Andy's iconic Sky-Blue Clouds Wallpaper
 */
export function createToyStoryCloudsTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Andy's room sky blue background
  ctx.fillStyle = '#5FA8DE';
  ctx.fillRect(0, 0, 512, 512);

  // Helper to draw a single classic Pixar cumulus cloud
  const drawPixarCloud = (cx, cy, s) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);

    // Subtle soft cloud shadow
    ctx.fillStyle = 'rgba(70, 130, 180, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 8, 38, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pure fluffy white cloud body
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();

    // Flat bottom base with rounded ends
    ctx.roundRect(-36, -4, 72, 16, 8);

    // Center tall lobe
    ctx.arc(0, -14, 18, 0, Math.PI * 2);

    // Left medium lobe
    ctx.arc(-20, -8, 14, 0, Math.PI * 2);

    // Right medium lobe
    ctx.arc(18, -9, 13, 0, Math.PI * 2);

    // Far right tiny puff
    ctx.arc(28, -4, 9, 0, Math.PI * 2);

    ctx.fill();
    ctx.restore();
  };

  // Staggered cloud pattern across the 512x512 tile
  const clouds = [
    { x: 70, y: 70, s: 1.15 },
    { x: 320, y: 80, s: 1.1 },
    { x: 195, y: 195, s: 1.25 },
    { x: 445, y: 210, s: 1.05 },
    { x: 80, y: 330, s: 1.2 },
    { x: 335, y: 345, s: 1.18 },
    { x: 200, y: 460, s: 1.1 },
    { x: 460, y: 470, s: 1.15 },
    // Wrap-around edges for seamless tiling
    { x: 512 + 70, y: 70, s: 1.15 },
    { x: -55, y: 210, s: 1.05 },
  ];

  clouds.forEach(c => drawPixarCloud(c.x, c.y, c.s));

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2.5, 2.0);
  return texture;
}

/**
 * Procedural Woody "ABC ROUNDUP" Poster Texture
 */
export function createWoodyPosterTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 340;
  const ctx = canvas.getContext('2d');

  // Deep cyan-blue poster background
  ctx.fillStyle = '#1D70B8';
  ctx.fillRect(0, 0, 256, 340);

  // Red border outline
  ctx.strokeStyle = '#D9381E';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 246, 330);

  // Yellow banner at top
  ctx.fillStyle = '#F4D03F';
  ctx.font = 'bold 24px "Arial Black", Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WOODY\'S', 128, 48);
  ctx.font = 'bold 20px "Arial Black", Impact, sans-serif';
  ctx.fillText('ROUNDUP', 128, 75);

  // Sunset circle behind Woody
  ctx.fillStyle = '#F5B041';
  ctx.beginPath();
  ctx.arc(128, 175, 68, 0, Math.PI * 2);
  ctx.fill();

  // Cowboy Hat
  ctx.fillStyle = '#935116';
  ctx.beginPath();
  ctx.ellipse(128, 130, 42, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(128, 122, 18, Math.PI, Math.PI * 2);
  ctx.fill();

  // Face
  ctx.fillStyle = '#FADBD8';
  ctx.beginPath();
  ctx.arc(128, 150, 16, 0, Math.PI * 2);
  ctx.fill();

  // Yellow Plaid Shirt & Cow-print Vest
  ctx.fillStyle = '#F9E79F';
  ctx.fillRect(114, 166, 28, 38);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(112, 166, 8, 34);
  ctx.fillRect(136, 166, 8, 34);
  ctx.fillStyle = '#1C2833';
  ctx.fillRect(113, 172, 5, 6);
  ctx.fillRect(138, 178, 5, 7);

  // Blue Jeans
  ctx.fillStyle = '#2471A3';
  ctx.fillRect(114, 204, 28, 42);

  // Sheriff Star
  ctx.fillStyle = '#F1C40F';
  ctx.font = '16px sans-serif';
  ctx.fillText('⭐', 119, 185);

  // Lasso rope swirl
  ctx.strokeStyle = '#D4AC0D';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.ellipse(135, 145, 62, 52, 0.3, 0, Math.PI * 2);
  ctx.stroke();

  // Bottom text
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 16px "Arial Black", sans-serif';
  ctx.fillText('THE GOLDEN WEST', 128, 280);
  ctx.fillStyle = '#FAD7A0';
  ctx.font = 'italic 12px sans-serif';
  ctx.fillText('Since 1957 • Andy\'s Room', 128, 305);

  return new THREE.CanvasTexture(canvas);
}

/**
 * 3D Toy Story Alien (Little Green Man / LGM)
 * Faithful recreation of the 3-eyed Pizza Planet Aliens!
 */
export function createAlien3D(options = {}) {
  const {
    scale = 1.0,
    pose = 'wave', // 'wave' | 'claw' | 'cheer'
    name = 'Alien',
    badgeText = '🛸 Pizza Planet Alien',
  } = options;

  const alienGroup = new THREE.Group();
  alienGroup.name = name;

  // High quality Toy Story materials with physical gloss and rich colors
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0x93E02A, // Vibrant Lime Green
    roughness: 0.38,
    metalness: 0.04,
  });

  const suitMat = new THREE.MeshStandardMaterial({
    color: 0x1B6AC9, // Cobalt / Royal Blue Space Suit
    roughness: 0.44,
    metalness: 0.06,
  });

  const collarMat = new THREE.MeshStandardMaterial({
    color: 0x8E24AA, // Vivid Purple Collar Ring
    roughness: 0.32,
    metalness: 0.06,
  });

  const beltMat = new THREE.MeshStandardMaterial({
    color: 0x0D2B60, // Deep Navy Belt
    roughness: 0.5,
  });

  const bootMat = new THREE.MeshStandardMaterial({
    color: 0x0A224D, // Dark Navy Space Boots
    roughness: 0.5,
  });

  const eyeWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xFFFFFF,
    roughness: 0.1,
    metalness: 0.02,
  });

  const pupilMat = new THREE.MeshStandardMaterial({
    color: 0x111111,
    roughness: 0.1,
    metalness: 0.05,
  });

  // 1. CHUBBY BODY (Space Suit)
  const bodyGeo = softBall(0.24, 20, 16);
  bodyGeo.scale(1.0, 1.15, 0.88);
  const body = new THREE.Mesh(bodyGeo, suitMat);
  body.position.set(0, 0.36, 0);
  body.castShadow = true;
  alienGroup.add(body);

  // Belt
  const belt = new THREE.Mesh(
    new THREE.TorusGeometry(0.23, 0.035, 8, 24),
    beltMat
  );
  belt.rotation.x = Math.PI / 2;
  belt.position.set(0, 0.28, 0);
  alienGroup.add(belt);

  // Purple Neck Collar Ring
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.18, 0.048, 12, 24),
    collarMat
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.55, 0);
  collar.castShadow = true;
  alienGroup.add(collar);

  // Pizza Planet Chest Badge (Saturn with red planet & yellow ring)
  const badgeGroup = new THREE.Group();
  const planetBall = new THREE.Mesh(
    softBall(0.035, 12, 8),
    new THREE.MeshStandardMaterial({ color: 0xE74C3C, roughness: 0.3 })
  );
  const planetRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.055, 0.009, 6, 16),
    new THREE.MeshStandardMaterial({ color: 0xF4D03F, roughness: 0.3 })
  );
  planetRing.rotation.x = Math.PI * 0.35;
  badgeGroup.add(planetBall);
  badgeGroup.add(planetRing);
  badgeGroup.position.set(-0.09, 0.44, 0.18);
  badgeGroup.rotation.y = 0.2;
  alienGroup.add(badgeGroup);

  // 2. WIDE OVAL LIME GREEN HEAD
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.72, 0);

  const headGeo = softBall(0.26, 24, 18);
  headGeo.scale(1.36, 0.95, 1.05);
  const head = new THREE.Mesh(headGeo, skinMat);
  head.castShadow = true;
  headGroup.add(head);

  // Antenna: Stalk + Sphere Finial
  const stalkCurve = softRound(0.016, 0.02, 0.22, 10);
  const stalk = new THREE.Mesh(stalkCurve, skinMat);
  stalk.position.set(0, 0.28, 0);
  headGroup.add(stalk);

  const finial = new THREE.Mesh(
    softBall(0.048, 14, 12),
    skinMat
  );
  finial.position.set(0, 0.40, 0);
  finial.castShadow = true;
  headGroup.add(finial);

  // Pointy Elf Ears (Left and Right)
  const earGeo = new THREE.ConeGeometry(0.07, 0.22, 12);
  const earL = new THREE.Mesh(earGeo, skinMat);
  earL.position.set(-0.35, 0.02, 0);
  earL.rotation.z = Math.PI * 0.42;
  earL.rotation.x = 0.15;
  headGroup.add(earL);

  const earR = new THREE.Mesh(earGeo, skinMat);
  earR.position.set(0.35, 0.02, 0);
  earR.rotation.z = -Math.PI * 0.42;
  earR.rotation.x = 0.15;
  headGroup.add(earR);

  // 3 ICONIC ROUND EYES
  const createEye = (x, y, z, rotY) => {
    const eye = new THREE.Group();
    // Eye White
    const white = new THREE.Mesh(
      softBall(0.072, 16, 12),
      eyeWhiteMat
    );
    white.scale.set(1.0, 1.05, 0.55);
    eye.add(white);

    // Black Pupil
    const pupil = new THREE.Mesh(
      softBall(0.038, 12, 10),
      pupilMat
    );
    pupil.position.set(0, 0, 0.036);
    eye.add(pupil);

    // Shiny Catchlight Sparkle
    const shine = new THREE.Mesh(
      softBall(0.012, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xFFFFFF })
    );
    shine.position.set(0.014, 0.014, 0.055);
    eye.add(shine);

    eye.position.set(x, y, z);
    eye.rotation.y = rotY;
    return eye;
  };

  const leftEye = createEye(-0.13, 0.05, 0.24, -0.22);
  const centerEye = createEye(0.0, 0.07, 0.26, 0.0);
  const rightEye = createEye(0.13, 0.05, 0.24, 0.22);
  headGroup.add(leftEye);
  headGroup.add(centerEye);
  headGroup.add(rightEye);

  // Cute Open "Ooooh!" / Gentle Smile Mouth
  const mouthCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-0.08, -0.09, 0.25),
    new THREE.Vector3(0.0, -0.15, 0.26),
    new THREE.Vector3(0.08, -0.09, 0.25)
  );
  const mouth = new THREE.Mesh(
    new THREE.TubeGeometry(mouthCurve, 12, 0.012, 8, false),
    new THREE.MeshBasicMaterial({ color: 0x2E6B0D })
  );
  headGroup.add(mouth);

  alienGroup.add(headGroup);

  // 3. SHORT LEGS & SPACE BOOTS
  const legL = new THREE.Mesh(
    softRound(0.065, 0.07, 0.16, 12),
    suitMat
  );
  legL.position.set(-0.11, 0.15, 0);
  alienGroup.add(legL);

  const footL = new THREE.Mesh(
    softBox(0.15, 0.08, 0.22),
    bootMat
  );
  footL.position.set(-0.11, 0.04, 0.04);
  footL.castShadow = true;
  alienGroup.add(footL);

  const legR = new THREE.Mesh(
    softRound(0.065, 0.07, 0.16, 12),
    suitMat
  );
  legR.position.set(0.11, 0.15, 0);
  alienGroup.add(legR);

  const footR = new THREE.Mesh(
    softBox(0.15, 0.08, 0.22),
    bootMat
  );
  footR.position.set(0.11, 0.04, 0.04);
  footR.castShadow = true;
  alienGroup.add(footR);

  // 4. ARMS & 3-FINGERED LIME HANDS
  const armL = new THREE.Group();
  armL.position.set(-0.25, 0.44, 0);
  const armSleeveL = new THREE.Mesh(
    softRound(0.05, 0.045, 0.18, 10),
    suitMat
  );
  armSleeveL.position.set(0, -0.08, 0);
  armL.add(armSleeveL);
  const handL = new THREE.Mesh(
    softBall(0.055, 10, 8),
    skinMat
  );
  handL.position.set(0, -0.17, 0);
  armL.add(handL);
  alienGroup.add(armL);

  const armR = new THREE.Group();
  armR.position.set(0.25, 0.44, 0);
  const armSleeveR = new THREE.Mesh(
    softRound(0.05, 0.045, 0.18, 10),
    suitMat
  );
  armSleeveR.position.set(0, -0.08, 0);
  armR.add(armSleeveR);
  const handR = new THREE.Mesh(
    softBall(0.055, 10, 8),
    skinMat
  );
  handR.position.set(0, -0.17, 0);
  armR.add(handR);
  alienGroup.add(armR);

  // Setup arm rotations based on requested pose
  if (pose === 'wave') {
    armL.rotation.z = 0.3;
    armR.rotation.z = -1.8; // Waving high in the air!
    armR.rotation.x = -0.4;
  } else if (pose === 'claw') {
    // Both arms raised worshipping "The Claaaw!"
    armL.rotation.z = 2.1;
    armL.rotation.x = -0.4;
    armR.rotation.z = -2.1;
    armR.rotation.x = -0.4;
    headGroup.rotation.x = -0.35; // looking up towards the claw!
  } else if (pose === 'cheer') {
    armL.rotation.z = 1.3;
    armR.rotation.z = -1.3;
  }

  alienGroup.scale.set(scale, scale, scale);

  // Store interactive refs in userData
  alienGroup.userData = {
    isAlien: true,
    pose,
    headGroup,
    armL,
    armR,
    finial,
    bounceOffset: 0,
    baseY: 0,
    speechQuotes: [
      'The Claaaaaw! 🛸',
      'Oooooooohhh! ✨',
      'You have saved our lives, we are eternally grateful! 🙌',
      'A stranger from the outside! 👾',
      'The claw chooses who will go and who will stay! ⭐',
      'Andy is coming! Everyone freeze! 🧸',
    ],
  };

  return alienGroup;
}

/**
 * Andy's Classic Wooden Spindle Bed with Cowboy Quilt (From Image 1)
 */
export function createAndyBed3D() {
  const bedGroup = new THREE.Group();

  const woodMat = new THREE.MeshStandardMaterial({
    color: 0xC67A26, // Warm Honey Amber Cedar Wood
    roughness: 0.65,
  });

  const quiltMat = new THREE.MeshStandardMaterial({
    color: 0xDCA12C, // Golden Western Cowboy Yellow Quilt
    roughness: 0.85,
  });

  const sheetMat = new THREE.MeshStandardMaterial({
    color: 0xFDFBF7,
    roughness: 0.9,
  });

  // Bed Frame Base
  const frame = new THREE.Mesh(
    softBox(1.65, 0.25, 2.4),
    woodMat
  );
  frame.position.set(0, 0.16, 0);
  frame.castShadow = true;
  frame.receiveShadow = true;
  bedGroup.add(frame);

  // Mattress
  const mattress = new THREE.Mesh(
    softBox(1.5, 0.22, 2.25),
    sheetMat
  );
  mattress.position.set(0, 0.36, 0);
  mattress.castShadow = true;
  bedGroup.add(mattress);

  // Golden Western Quilt with patterned border
  const quilt = new THREE.Mesh(
    softBox(1.54, 0.18, 1.55),
    quiltMat
  );
  quilt.position.set(0, 0.44, 0.32);
  quilt.castShadow = true;
  bedGroup.add(quilt);

  // Cowboy Quilt Pattern stripes (Western motif)
  const stripe = new THREE.Mesh(
    softBox(1.55, 0.02, 0.28),
    new THREE.MeshStandardMaterial({ color: 0x8C3B14, roughness: 0.8 })
  );
  stripe.position.set(0, 0.54, -0.15);
  bedGroup.add(stripe);

  // Pillow
  const pillow = new THREE.Mesh(
    softBox(0.85, 0.14, 0.48),
    new THREE.MeshStandardMaterial({ color: 0xF7F3E8, roughness: 0.95 })
  );
  pillow.position.set(0, 0.48, -0.74);
  pillow.castShadow = true;
  bedGroup.add(pillow);

  // ARCHED WOODEN HEADBOARD (Iconic Andy's Bed!)
  const headboardGroup = new THREE.Group();
  headboardGroup.position.set(0, 0, -1.18);

  // Left Post with Spherical Finial
  const postL = new THREE.Mesh(
    softRound(0.065, 0.065, 1.45, 16),
    woodMat
  );
  postL.position.set(-0.8, 0.72, 0);
  postL.castShadow = true;
  headboardGroup.add(postL);

  const finialL = new THREE.Mesh(
    softBall(0.095, 16, 12),
    woodMat
  );
  finialL.position.set(-0.8, 1.48, 0);
  headboardGroup.add(finialL);

  // Right Post with Spherical Finial
  const postR = new THREE.Mesh(
    softRound(0.065, 0.065, 1.45, 16),
    woodMat
  );
  postR.position.set(0.8, 0.72, 0);
  postR.castShadow = true;
  headboardGroup.add(postR);

  const finialR = new THREE.Mesh(
    softBall(0.095, 16, 12),
    woodMat
  );
  finialR.position.set(0.8, 1.48, 0);
  headboardGroup.add(finialR);

  // Curved Arched Center Board
  const archPanel = new THREE.Mesh(
    softBox(1.48, 0.65, 0.08),
    woodMat
  );
  archPanel.position.set(0, 0.95, 0);
  headboardGroup.add(archPanel);

  // Spindle dowels
  for (let i = -0.55; i <= 0.55; i += 0.22) {
    const spindle = new THREE.Mesh(
      softRound(0.03, 0.03, 0.55, 10),
      woodMat
    );
    spindle.position.set(i, 0.95, 0);
    headboardGroup.add(spindle);
  }

  // Crescent Moon cutout / carving on headboard
  const moonDeco = new THREE.Mesh(
    softRound(0.09, 0.09, 0.09, 16),
    new THREE.MeshStandardMaterial({ color: 0xA35B1A })
  );
  moonDeco.rotation.x = Math.PI / 2;
  moonDeco.position.set(0, 1.25, 0.01);
  headboardGroup.add(moonDeco);

  bedGroup.add(headboardGroup);

  // FOOTBOARD POSTS (Front of bed)
  const footboardGroup = new THREE.Group();
  footboardGroup.position.set(0, 0, 1.18);

  const footPostL = new THREE.Mesh(
    softRound(0.06, 0.06, 0.95, 16),
    woodMat
  );
  footPostL.position.set(-0.8, 0.48, 0);
  footboardGroup.add(footPostL);
  const footFinialL = new THREE.Mesh(
    softBall(0.085, 16, 12),
    woodMat
  );
  footFinialL.position.set(-0.8, 0.98, 0);
  footboardGroup.add(footFinialL);

  const footPostR = new THREE.Mesh(
    softRound(0.06, 0.06, 0.95, 16),
    woodMat
  );
  footPostR.position.set(0.8, 0.48, 0);
  footboardGroup.add(footPostR);
  const footFinialR = new THREE.Mesh(
    softBall(0.085, 16, 12),
    woodMat
  );
  footFinialR.position.set(0.8, 0.98, 0);
  footboardGroup.add(footFinialR);

  // Curved Foot Rail
  const footRail = new THREE.Mesh(
    softBox(1.48, 0.35, 0.06),
    woodMat
  );
  footRail.position.set(0, 0.45, 0);
  footboardGroup.add(footRail);

  bedGroup.add(footboardGroup);

  return bedGroup;
}

/**
 * Andy's White 4-Drawer Dresser with Globe & Bedside Table (From Image 1)
 */
export function createAndyDresser3D() {
  const group = new THREE.Group();

  const whiteWood = new THREE.MeshStandardMaterial({
    color: 0xF4F2EB, // Off-white painted wood
    roughness: 0.6,
  });

  const knobMat = new THREE.MeshStandardMaterial({
    color: 0xC67A26, // Honey wood knobs
    roughness: 0.5,
  });

  // Main Cabinet Box
  const dresserBody = new THREE.Mesh(
    softBox(1.15, 1.05, 0.58),
    whiteWood
  );
  dresserBody.position.set(0, 0.58, 0);
  dresserBody.castShadow = true;
  dresserBody.receiveShadow = true;
  group.add(dresserBody);

  // Curved dresser feet
  const footGeo = softRound(0.045, 0.03, 0.12, 12);
  [
    [-0.5, 0.06, -0.22],
    [0.5, 0.06, -0.22],
    [-0.5, 0.06, 0.22],
    [0.5, 0.06, 0.22],
  ].forEach(([x, y, z]) => {
    const foot = new THREE.Mesh(footGeo, whiteWood);
    foot.position.set(x, y, z);
    group.add(foot);
  });

  // Top Table Ledge
  const topLedge = new THREE.Mesh(
    softBox(1.22, 0.06, 0.64),
    whiteWood
  );
  topLedge.position.set(0, 1.12, 0);
  topLedge.castShadow = true;
  group.add(topLedge);

  // 4 Drawer Panels & Knobs
  for (let i = 0; i < 4; i++) {
    const dy = 0.26 + i * 0.22;
    // Drawer line
    const drawerLine = new THREE.Mesh(
      softBox(1.02, 0.015, 0.02),
      new THREE.MeshBasicMaterial({ color: 0xCCCCCC })
    );
    drawerLine.position.set(0, dy, 0.292);
    group.add(drawerLine);

    // Left Knob
    const knobL = new THREE.Mesh(
      softBall(0.032, 10, 8),
      knobMat
    );
    knobL.position.set(-0.32, dy + 0.1, 0.31);
    group.add(knobL);

    // Right Knob
    const knobR = new THREE.Mesh(
      softBall(0.032, 10, 8),
      knobMat
    );
    knobR.position.set(0.32, dy + 0.1, 0.31);
    group.add(knobR);
  }

  // DESK GLOBE ON TOP (From Image 1)
  const globeGroup = new THREE.Group();
  globeGroup.position.set(0.25, 1.15, 0);

  // Globe stand base
  const standBase = new THREE.Mesh(
    softRound(0.09, 0.11, 0.04, 16),
    new THREE.MeshStandardMaterial({ color: 0xD4AC0D, metalness: 0.5, roughness: 0.3 })
  );
  standBase.position.set(0, 0.02, 0);
  globeGroup.add(standBase);

  // Semi-circular brass meridian arc
  const arcCurve = new THREE.TorusGeometry(0.18, 0.014, 8, 20, Math.PI);
  const arc = new THREE.Mesh(
    arcCurve,
    new THREE.MeshStandardMaterial({ color: 0xD4AC0D, metalness: 0.6, roughness: 0.3 })
  );
  arc.position.set(0, 0.22, 0);
  arc.rotation.z = Math.PI * 0.15;
  globeGroup.add(arc);

  // Earth Sphere
  const earth = new THREE.Mesh(
    softBall(0.15, 18, 14),
    new THREE.MeshStandardMaterial({ color: 0x3498DB, roughness: 0.4 })
  );
  earth.position.set(0, 0.22, 0);
  globeGroup.add(earth);

  // Green Continents on Earth
  const continent = new THREE.Mesh(
    softBall(0.152, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0x27AE60, roughness: 0.7 })
  );
  continent.scale.set(0.7, 0.5, 0.7);
  continent.position.set(0.04, 0.24, 0.06);
  globeGroup.add(continent);

  group.add(globeGroup);

  // Andy's Bedside Table Lamp (From Image 1)
  const lampGroup = new THREE.Group();
  lampGroup.position.set(-0.32, 1.15, 0);

  // Round ceramic vase base (Red-orange like Image 1)
  const lampBase = new THREE.Mesh(
    softBall(0.10, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0xC0392B, roughness: 0.3 })
  );
  lampBase.position.set(0, 0.11, 0);
  lampGroup.add(lampBase);

  // Conical Cream Lamp Shade
  const shade = new THREE.Mesh(
    softRound(0.09, 0.17, 0.19, 16),
    new THREE.MeshStandardMaterial({
      color: 0xFCF3CF,
      roughness: 0.4,
      emissive: 0xF39C12,
      emissiveIntensity: 0.25,
    })
  );
  shade.position.set(0, 0.26, 0);
  lampGroup.add(shade);

  // Cozy Point Light for night glow
  const lampLight = new THREE.PointLight(0xFFE082, 0.7, 3.5);
  lampLight.position.set(0, 0.28, 0);
  lampGroup.add(lampLight);

  group.add(lampGroup);

  return group;
}

/**
 * White Wainscoting / Beadboard Lower Wall Panel System
 */
export function createWainscotingPanels(width = 7.0, height = 1.15) {
  const group = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({
    color: 0xFDFBF7,
    roughness: 0.7,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xEDE8DC,
    roughness: 0.6,
  });

  // Base Backing Board
  const panel = new THREE.Mesh(
    softBox(width, height, 0.03),
    whiteMat
  );
  panel.position.set(0, height / 2, 0);
  group.add(panel);

  // Vertical beadboard groove stripes
  const stripeGeo = softBox(0.015, height, 0.015);
  const stripeMat = new THREE.MeshBasicMaterial({ color: 0xDDD6C8 });
  for (let x = -width / 2 + 0.15; x <= width / 2 - 0.15; x += 0.22) {
    const s = new THREE.Mesh(stripeGeo, stripeMat);
    s.position.set(x, height / 2, 0.018);
    group.add(s);
  }

  // Top Chair-Rail Molding Ledge
  const topRail = new THREE.Mesh(
    softBox(width, 0.065, 0.075),
    trimMat
  );
  topRail.position.set(0, height, 0.03);
  topRail.castShadow = true;
  group.add(topRail);

  return group;
}

/** A lit hallway, seen when the bedroom door is open */
function paintHallway() {
  const canvas = document.createElement('canvas');
  canvas.width = 280; canvas.height = 520;
  const ctx = canvas.getContext('2d');
  const shape = (colour, ...points) => { ctx.fillStyle = colour; ctx.beginPath(); points.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.fill(); };
  shape('#E9D3AF', [0, 0], [70, 60], [70, 390], [0, 520]);
  shape('#DDC49C', [280, 0], [210, 60], [210, 390], [280, 520]);
  shape('#F6EAD3', [0, 0], [280, 0], [210, 60], [70, 60]);
  shape('#F3E0BF', [70, 60], [210, 60], [210, 390], [70, 390]);
  shape('#A9794E', [0, 520], [70, 390], [210, 390], [280, 520]);
  ctx.strokeStyle = 'rgba(70, 40, 20, 0.25)'; ctx.lineWidth = 2;
  for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(70 + i * 140 / 6, 390); ctx.lineTo(i * 280 / 6, 520); ctx.stroke(); }
  shape('#FBF6EA', [70, 380], [210, 380], [210, 391], [70, 391]);
  // A window at the end, and its light on the floor
  shape('#FBF6EA', [104, 124], [176, 124], [176, 262], [104, 262]);
  shape('#CFE3EC', [111, 131], [169, 131], [169, 255], [111, 255]);
  shape('#FBF6EA', [138, 131], [142, 131], [142, 255], [138, 255]);
  shape('#FBF6EA', [111, 190], [169, 190], [169, 194], [111, 194]);
  shape('rgba(255, 240, 205, 0.4)', [112, 392], [168, 392], [205, 500], [90, 500]);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * White six-panel bedroom door with a brass knob. It stands in a real opening in the left wall.
 */
export function createBedroomDoor3D() {
  const doorGroup = new THREE.Group();

  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xFAF7F0, roughness: 0.65 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xF2EFE6, roughness: 0.6 });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xD4AC0D,
    metalness: 0.75,
    roughness: 0.25,
  });

  // Base Plinth Blocks (Bottom of casing where baseboard meets the door frame)
  const plinthGeo = softBox(0.10, 0.26, 0.10);
  const plinthL = new THREE.Mesh(plinthGeo, trimMat);
  plinthL.position.set(-0.64, 0.13, 0);
  doorGroup.add(plinthL);

  const plinthR = new THREE.Mesh(plinthGeo, trimMat);
  plinthR.position.set(0.64, 0.13, 0);
  doorGroup.add(plinthR);

  // Door Threshold / Sill Plate (Floor level)
  const threshold = new THREE.Mesh(
    softBox(1.24, 0.02, 0.09),
    new THREE.MeshStandardMaterial({ color: 0xE5DFD3, roughness: 0.6 })
  );
  threshold.position.set(0, 0.01, 0.005);
  doorGroup.add(threshold);

  // Vertical Frame Casings (Architrave)
  const frameL = new THREE.Mesh(softBox(0.08, 2.38, 0.08), trimMat);
  frameL.position.set(-0.64, 1.33, 0);
  doorGroup.add(frameL);

  const frameR = new THREE.Mesh(softBox(0.08, 2.38, 0.08), trimMat);
  frameR.position.set(0.64, 1.33, 0);
  doorGroup.add(frameR);

  // Top Header Casing with Overhang
  const frameTop = new THREE.Mesh(softBox(1.42, 0.12, 0.10), trimMat);
  frameTop.position.set(0, 2.52, 0);
  frameTop.castShadow = true;
  doorGroup.add(frameTop);

  // White lining of the opening, through the thickness of the wall
  for (const side of [-1, 1]) {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.02, 2.47, 0.2), trimMat);
    jamb.position.set(side * 0.61, 1.235, -0.13);
    jamb.receiveShadow = true;
    doorGroup.add(jamb);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.02, 0.2), trimMat);
  lintel.position.set(0, 2.47, -0.13);
  doorGroup.add(lintel);

  // The hallway behind it, painted on a board at the far side of the wall
  const doorwayPortal = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.6), new THREE.MeshBasicMaterial({ map: paintHallway() }));
  doorwayPortal.position.set(0, 1.25, -0.24);
  doorGroup.add(doorwayPortal);

  // Light from the hallway; the room only gets it while the door is open
  const doorLight = new THREE.PointLight(0xFDE68A, 0, 4.0);
  doorLight.position.set(0, 1.4, -0.1);
  doorGroup.add(doorLight);

  // Door Hinge Pivot on the left side (x = -0.59)
  const hingePivot = new THREE.Group();
  hingePivot.position.set(-0.59, 0, 0);
  doorGroup.add(hingePivot);

  // Door Leaf Group (offset by +0.59 so slab is centered at origin)
  const doorLeaf = new THREE.Group();
  doorLeaf.position.set(0.59, 0, 0);
  hingePivot.add(doorLeaf);

  // One solid frame with six openings, a thin board behind them and a raised field in each, the same on both sides
  const panels = [[1.98, 0.42], [1.3, 0.68], [0.49, 0.6]].flatMap(([y, h]) => [-0.265, 0.265].map((x) => ({ x, y, w: 0.4, h })));
  const rect = (path, x, y, w, h) => path.moveTo(x - w / 2, y - h / 2).lineTo(x + w / 2, y - h / 2).lineTo(x + w / 2, y + h / 2).lineTo(x - w / 2, y + h / 2).closePath();
  const bevel = 0.012;
  const outline = rect(new THREE.Shape(), 0, 1.23, 1.18 - bevel * 2, 2.42 - bevel * 2);
  outline.holes = panels.map(({ x, y, w, h }) => rect(new THREE.Path(), x, y, w, h));
  const frameGeo = new THREE.ExtrudeGeometry(outline, { depth: 0.05 - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2 });
  frameGeo.translate(0, 0, bevel - 0.025);
  const addToLeaf = (geometry, material, x, y, z = 0) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    doorLeaf.add(mesh);
    return mesh;
  };
  addToLeaf(frameGeo, whiteMat, 0, 0);
  addToLeaf(new THREE.BoxGeometry(1.1, 2.34, 0.016), whiteMat, 0, 1.23);
  panels.forEach(({ x, y, w, h }) => addToLeaf(softBox(w - 0.12, h - 0.12, 0.036), whiteMat, x, y));

  // Brass hinges, and a round knob on each side
  [2.1, 1.25, 0.35].forEach((y) => addToLeaf(softRound(0.012, 0.012, 0.1, 12), brassMat, -0.592, y, 0.03));
  for (const side of [-1, 1]) {
    addToLeaf(new THREE.CylinderGeometry(0.036, 0.036, 0.01, 24), brassMat, 0.525, 1.05, side * 0.03).rotation.x = Math.PI / 2;
    addToLeaf(new THREE.CylinderGeometry(0.013, 0.016, 0.04, 16), brassMat, 0.525, 1.05, side * 0.048).rotation.x = Math.PI / 2;
    addToLeaf(softBall(0.036, 24, 16), brassMat, 0.525, 1.05, side * 0.084).scale.z = 0.75;
  }

  doorGroup.userData = {
    isDoor: true,
    name: 'andy_door',
    hingePivot,
    doorLeaf,
    doorwayPortal,
    doorLight,
    isOpen: false,
    targetAngle: 0
  };

  return doorGroup;
}

/**
 * Pizza Planet "THE CLAW" hanging from ceiling
 */
export function createTheClaw3D() {
  const group = new THREE.Group();
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xCCCCCC,
    metalness: 0.85,
    roughness: 0.2,
  });

  // Hanging Cable from ceiling
  const cable = new THREE.Mesh(
    softRound(0.012, 0.012, 1.2, 8),
    new THREE.MeshBasicMaterial({ color: 0x444444 })
  );
  cable.position.set(0, 0.6, 0);
  group.add(cable);

  // Central Mechanism Housing (Round dome)
  const dome = new THREE.Mesh(
    softBall(0.16, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0xE74C3C, metalness: 0.6, roughness: 0.3 })
  );
  dome.position.set(0, 0, 0);
  group.add(dome);

  // Glowing Yellow Ring on Housing
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.18, 0.02, 8, 20),
    new THREE.MeshStandardMaterial({ color: 0xF1C40F, emissive: 0xF1C40F, emissiveIntensity: 0.5 })
  );
  ring.rotation.x = Math.PI / 2;
  group.add(ring);

  // 3 Articulated Prongs (The Claw Fingers)
  for (let i = 0; i < 3; i++) {
    const angle = (i / 3) * Math.PI * 2;
    const prongGroup = new THREE.Group();
    prongGroup.position.set(Math.cos(angle) * 0.14, -0.04, Math.sin(angle) * 0.14);
    prongGroup.rotation.y = angle;

    // Upper Segment
    const seg1 = new THREE.Mesh(softRound(0.022, 0.022, 0.26, 8), chromeMat);
    seg1.position.set(0.06, -0.11, 0);
    seg1.rotation.z = -0.55;
    prongGroup.add(seg1);

    // Curved Claw Tip
    const seg2 = new THREE.Mesh(softRound(0.02, 0.008, 0.22, 8), chromeMat);
    seg2.position.set(0.09, -0.28, 0);
    seg2.rotation.z = 0.55;
    prongGroup.add(seg2);

    group.add(prongGroup);
  }

  // Soft Spotlight beaming down onto the Aliens below
  const clawLight = new THREE.SpotLight(0x93E02A, 1.2, 5, Math.PI / 6, 0.4);
  clawLight.position.set(0, 0, 0);
  clawLight.target.position.set(0, -3, 0);
  group.add(clawLight);
  group.add(clawLight.target);

  return group;
}

/**
 * Pizza Planet Rocket Ship Prop
 */
export function createPizzaPlanetRocket3D() {
  const group = new THREE.Group();

  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xFDFBF7, roughness: 0.4 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xE74C3C, roughness: 0.4 });
  const yellowMat = new THREE.MeshStandardMaterial({
    color: 0xF4D03F,
    emissive: 0xF39C12,
    emissiveIntensity: 0.8,
  });

  // Rocket Fuselage (White cone-cylinder)
  const body = new THREE.Mesh(
    softRound(0.18, 0.25, 0.85, 20),
    whiteMat
  );
  body.position.set(0, 0.65, 0);
  body.castShadow = true;
  group.add(body);

  // Red Nosecone
  const nose = new THREE.Mesh(
    new THREE.ConeGeometry(0.18, 0.38, 20),
    redMat
  );
  nose.position.set(0, 1.25, 0);
  nose.castShadow = true;
  group.add(nose);

  // 3 Red Tail Fins
  for (let i = 0; i < 3; i++) {
    const angle = (i / 3) * Math.PI * 2;
    const fin = new THREE.Mesh(
      softBox(0.03, 0.35, 0.22),
      redMat
    );
    fin.position.set(Math.cos(angle) * 0.28, 0.35, Math.sin(angle) * 0.28);
    fin.rotation.y = angle;
    group.add(fin);
  }

  // Thruster Flame Glow
  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.12, 0.25, 12),
    yellowMat
  );
  flame.position.set(0, 0.12, 0);
  flame.rotation.x = Math.PI;
  group.add(flame);

  return group;
}

/**
 * Round Braided Carpet (From Image 1)
 */
export function createRoundAndyRug3D(radius = 1.35) {
  const group = new THREE.Group();

  // Dark Slate Blue & White Braided Pattern (matching Image 1 rug)
  const rugMat = new THREE.MeshStandardMaterial({
    color: 0x3A506B,
    roughness: 0.95,
  });

  const rugMesh = new THREE.Mesh(
    softRound(radius, radius, 0.015, 32),
    rugMat
  );
  rugMesh.position.set(0, 0.01, 0);
  rugMesh.receiveShadow = true;
  group.add(rugMesh);

  // Concentric ring detail
  const innerRing = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.65, 0.018, 4, 32),
    new THREE.MeshStandardMaterial({ color: 0xFDFBF7, roughness: 0.9 })
  );
  innerRing.rotation.x = Math.PI / 2;
  innerRing.position.set(0, 0.018, 0);
  group.add(innerRing);

  return group;
}
