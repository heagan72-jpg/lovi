import * as THREE from 'three';
import { softBox, softRound } from './shapes3D.js';
import { createArmchair3D, createRoundTable3D } from './furniture3D.js';

/**
 * Creates high quality 3D props and accessories for character room activities:
 * - Gym / Workout (Dumbbells, Gym Mat, Sports Water Bottle, Sweat Particles)
 * - Play Laptop (Ultra-sleek laptop with glowing screen, keyboard, trackpad, screen light)
 * - Having Class (Open spiral notebook, pen, study tablet/lecture notes)
 * - Lo-Fi Chill (Pastel over-ear headphones)
 * - Warm Coffee / Tea (Ceramic mug with steam)
 */

/**
 * Creates a pair of chibi dumbbells
 */
export function createDumbbell(plateColor = 0x2B2D42, ringColor = 0xFF6584) {
  const group = new THREE.Group();

  const handleMat = new THREE.MeshStandardMaterial({
    color: 0xCCCCCC,
    metalness: 0.85,
    roughness: 0.25,
  });

  const plateMat = new THREE.MeshStandardMaterial({
    color: plateColor,
    roughness: 0.6,
    metalness: 0.1,
  });

  const accentMat = new THREE.MeshStandardMaterial({
    color: ringColor,
    roughness: 0.4,
    metalness: 0.2,
  });

  // Handle bar
  const handle = new THREE.Mesh(
    softRound(0.02, 0.02, 0.24, 12),
    handleMat
  );
  handle.rotation.z = Math.PI / 2;
  group.add(handle);

  // Left Weight Plate Outer
  const leftOuter = new THREE.Mesh(
    softRound(0.075, 0.075, 0.04, 16),
    plateMat
  );
  leftOuter.rotation.z = Math.PI / 2;
  leftOuter.position.set(-0.09, 0, 0);
  leftOuter.castShadow = true;
  group.add(leftOuter);

  // Left Accent Ring
  const leftRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.076, 0.007, 8, 16),
    accentMat
  );
  leftRing.rotation.y = Math.PI / 2;
  leftRing.position.set(-0.09, 0, 0);
  group.add(leftRing);

  // Right Weight Plate Outer
  const rightOuter = new THREE.Mesh(
    softRound(0.075, 0.075, 0.04, 16),
    plateMat
  );
  rightOuter.rotation.z = Math.PI / 2;
  rightOuter.position.set(0.09, 0, 0);
  rightOuter.castShadow = true;
  group.add(rightOuter);

  // Right Accent Ring
  const rightRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.076, 0.007, 8, 16),
    accentMat
  );
  rightRing.rotation.y = Math.PI / 2;
  rightRing.position.set(0.09, 0, 0);
  group.add(rightRing);

  group.scale.setScalar(0.95);
  return group;
}

/**
 * Creates a stylish fitness/yoga workout mat
 */
export function createGymMat(colorHex = 0xD97757) {
  const group = new THREE.Group();

  const matMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.85,
    metalness: 0.05,
  });

  // Main Mat
  const matGeo = softBox(1.15, 0.018, 1.8);
  const matMesh = new THREE.Mesh(matGeo, matMat);
  matMesh.position.set(0, 0.009, 0);
  matMesh.receiveShadow = true;
  group.add(matMesh);

  // Crisp White Workout Stripe
  const stripeMat = new THREE.MeshBasicMaterial({ color: 0xFDFBF7 });
  const stripe = new THREE.Mesh(
    softBox(0.03, 0.002, 1.6),
    stripeMat
  );
  stripe.position.set(0, 0.02, 0);
  group.add(stripe);

  // Subtle border outline
  const borderMat = new THREE.MeshStandardMaterial({
    color: 0xC85A3A,
    roughness: 0.7,
  });
  const borderL = new THREE.Mesh(softBox(0.02, 0.02, 1.8), borderMat);
  borderL.position.set(-0.57, 0.01, 0);
  group.add(borderL);

  const borderR = new THREE.Mesh(softBox(0.02, 0.02, 1.8), borderMat);
  borderR.position.set(0.57, 0.01, 0);
  group.add(borderR);

  return group;
}

/**
 * Creates sports shaker/water bottle
 */
export function createWaterBottle(colorHex = 0x4EA8DE) {
  const group = new THREE.Group();

  const bottleMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.35,
    metalness: 0.1,
  });

  // Bottle Body
  const body = new THREE.Mesh(
    softRound(0.065, 0.06, 0.24, 16),
    bottleMat
  );
  body.position.set(0, 0.12, 0);
  body.castShadow = true;
  group.add(body);

  // Black Rubber Grip Ring
  const grip = new THREE.Mesh(
    softRound(0.068, 0.068, 0.06, 16),
    new THREE.MeshStandardMaterial({ color: 0x2B2D42, roughness: 0.9 })
  );
  grip.position.set(0, 0.14, 0);
  group.add(grip);

  // Screw Cap
  const cap = new THREE.Mesh(
    softRound(0.045, 0.05, 0.05, 16),
    new THREE.MeshStandardMaterial({ color: 0x1E2229, roughness: 0.4 })
  );
  cap.position.set(0, 0.26, 0);
  group.add(cap);

  // Drink spout
  const spout = new THREE.Mesh(
    softRound(0.014, 0.014, 0.04, 12),
    new THREE.MeshStandardMaterial({ color: 0xFFFFFF })
  );
  spout.position.set(0.02, 0.3, 0);
  group.add(spout);

  return group;
}

/**
 * Creates a 3D Modern Laptop with glowing screen and keyboard
 */
export function createLaptopModel() {
  const laptopGroup = new THREE.Group();

  const aluminumMat = new THREE.MeshStandardMaterial({
    color: 0xD0D3D4,
    metalness: 0.8,
    roughness: 0.25,
  });

  const darkKeysMat = new THREE.MeshStandardMaterial({
    color: 0x1A1D20,
    roughness: 0.8,
  });

  // 1. Lower Deck (Base)
  const baseMesh = new THREE.Mesh(
    softBox(0.52, 0.022, 0.36),
    aluminumMat
  );
  baseMesh.position.set(0, 0.011, 0);
  baseMesh.castShadow = true;
  baseMesh.receiveShadow = true;
  laptopGroup.add(baseMesh);

  // Recessed Keyboard Plate
  const keyboard = new THREE.Mesh(
    softBox(0.44, 0.004, 0.18),
    darkKeysMat
  );
  keyboard.position.set(0, 0.023, -0.05);
  laptopGroup.add(keyboard);

  // Glass Trackpad
  const trackpad = new THREE.Mesh(
    softBox(0.16, 0.003, 0.10),
    new THREE.MeshStandardMaterial({ color: 0xB0B5BA, roughness: 0.2, metalness: 0.4 })
  );
  trackpad.position.set(0, 0.023, 0.10);
  laptopGroup.add(trackpad);

  // 2. Display Lid (Tilted back at ~107 degrees relative to keyboard, standing upright)
  const lidGroup = new THREE.Group();
  lidGroup.position.set(0, 0.02, -0.17); // Hinge pivot point
  lidGroup.rotation.x = -0.30; // ~17 deg back from vertical, perfectly open towards user

  const lidBack = new THREE.Mesh(
    softBox(0.52, 0.34, 0.016),
    aluminumMat
  );
  lidBack.position.set(0, 0.17, 0);
  lidBack.castShadow = true;
  lidGroup.add(lidBack);

  // Glowing Screen with canvas UI (code / browser / video)
  const screenCanvas = document.createElement('canvas');
  screenCanvas.width = 512;
  screenCanvas.height = 340;
  const ctx = screenCanvas.getContext('2d');

  // Screen background (Dark Modern IDE / Browser)
  ctx.fillStyle = '#181A1F';
  ctx.fillRect(0, 0, 512, 340);

  // Window header bar
  ctx.fillStyle = '#21252B';
  ctx.fillRect(0, 0, 512, 34);

  // Window dots
  ctx.fillStyle = '#E06C75';
  ctx.beginPath(); ctx.arc(22, 17, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#E5C07B';
  ctx.beginPath(); ctx.arc(42, 17, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#98C379';
  ctx.beginPath(); ctx.arc(62, 17, 6, 0, Math.PI * 2); ctx.fill();

  // Tab text
  ctx.fillStyle = '#ABB2BF';
  ctx.font = 'bold 15px monospace';
  ctx.fillText('ProjectLovi.jsx  ❤️  Tokyo_Sync', 90, 22);

  // Simulated code lines & glowing highlights
  const codeColors = ['#E5C07B', '#61AFEF', '#98C379', '#C678DD', '#E06C75', '#ABB2BF', '#61AFEF'];
  for (let i = 0; i < 9; i++) {
    const y = 62 + i * 28;
    const col = codeColors[i % codeColors.length];
    ctx.fillStyle = col;
    const w1 = 40 + (i * 37) % 110;
    ctx.fillRect(30, y, w1, 10);

    ctx.fillStyle = codeColors[(i + 2) % codeColors.length];
    const w2 = 60 + (i * 53) % 180;
    ctx.fillRect(40 + w1, y, w2, 10);

    if (i % 2 === 0) {
      ctx.fillStyle = '#98C379';
      ctx.fillRect(50 + w1 + w2, y, 75, 10);
    }
  }

  // Active cursor
  ctx.fillStyle = '#528BFF';
  ctx.fillRect(260, 258, 4, 18);

  const screenTex = new THREE.CanvasTexture(screenCanvas);
  const screenMat = new THREE.MeshBasicMaterial({
    map: screenTex,
  });

  const screenMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.48, 0.30),
    screenMat
  );
  screenMesh.position.set(0, 0.17, 0.009);
  lidGroup.add(screenMesh);

  // Back Apple-style glowing logo
  const logo = new THREE.Mesh(
    new THREE.CircleGeometry(0.026, 16),
    new THREE.MeshBasicMaterial({ color: 0xFFFFFF })
  );
  logo.position.set(0, 0.17, -0.009);
  logo.rotation.y = Math.PI;
  lidGroup.add(logo);

  laptopGroup.add(lidGroup);

  // Soft cyan/white screen glow point light
  const screenLight = new THREE.PointLight(0x80D8FF, 0.85, 1.3);
  screenLight.position.set(0, 0.22, 0.05);
  laptopGroup.add(screenLight);

  return laptopGroup;
}

/**
 * Creates open study notebook, pen, and lecture notes for "Having Class"
 */
export function createStudyMaterials() {
  const group = new THREE.Group();

  // 1. Open Spiral Notebook
  const bookGroup = new THREE.Group();

  const coverMat = new THREE.MeshStandardMaterial({
    color: 0x7E9A98,
    roughness: 0.6,
  });

  // Notebook Pages Canvas Texture
  const pageCanvas = document.createElement('canvas');
  pageCanvas.width = 256;
  pageCanvas.height = 320;
  const pCtx = pageCanvas.getContext('2d');

  pCtx.fillStyle = '#FCFAF2';
  pCtx.fillRect(0, 0, 256, 320);

  // Ruled lines
  pCtx.strokeStyle = '#D8D4C8';
  pCtx.lineWidth = 2;
  for (let y = 35; y < 300; y += 22) {
    pCtx.beginPath();
    pCtx.moveTo(25, y);
    pCtx.lineTo(235, y);
    pCtx.stroke();
  }

  // Red margin
  pCtx.strokeStyle = '#EFA09C';
  pCtx.lineWidth = 2;
  pCtx.beginPath();
  pCtx.moveTo(50, 15);
  pCtx.lineTo(50, 310);
  pCtx.stroke();

  // Handwritten notes simulation
  pCtx.fillStyle = '#34445C';
  pCtx.font = 'bold 16px sans-serif';
  pCtx.fillText('Lecture 4: Architecture', 60, 52);
  pCtx.font = '13px sans-serif';
  pCtx.fillText('• Point A -> Distance = 7,580 km', 60, 96);
  pCtx.fillText('• Cross-timezone sync active', 60, 118);
  pCtx.fillText('• Remember to take break! ❤️', 60, 162);

  const pageTex = new THREE.CanvasTexture(pageCanvas);
  const pageMat = new THREE.MeshBasicMaterial({ map: pageTex });

  // Left Page
  const pageL = new THREE.Mesh(softBox(0.24, 0.015, 0.32), coverMat);
  pageL.position.set(-0.125, 0.008, 0);
  pageL.rotation.y = 0.04;
  pageL.castShadow = true;
  bookGroup.add(pageL);

  const innerPageL = new THREE.Mesh(new THREE.PlaneGeometry(0.23, 0.30), pageMat);
  innerPageL.rotation.x = -Math.PI / 2;
  innerPageL.rotation.z = Math.PI;
  innerPageL.position.set(-0.125, 0.017, 0);
  bookGroup.add(innerPageL);

  // Right Page
  const pageR = new THREE.Mesh(softBox(0.24, 0.015, 0.32), coverMat);
  pageR.position.set(0.125, 0.008, 0);
  pageR.rotation.y = -0.04;
  pageR.castShadow = true;
  bookGroup.add(pageR);

  const innerPageR = new THREE.Mesh(new THREE.PlaneGeometry(0.23, 0.30), pageMat);
  innerPageR.rotation.x = -Math.PI / 2;
  innerPageR.position.set(0.125, 0.017, 0);
  bookGroup.add(innerPageR);

  // Center Spiral Rings
  for (let s = -0.13; s <= 0.13; s += 0.026) {
    const spiral = new THREE.Mesh(
      new THREE.TorusGeometry(0.018, 0.004, 6, 12),
      new THREE.MeshStandardMaterial({ color: 0x333333, metalness: 0.7 })
    );
    spiral.rotation.y = Math.PI / 2;
    spiral.position.set(0, 0.018, s);
    bookGroup.add(spiral);
  }

  group.add(bookGroup);

  // 2. Study Tablet / Lecture Screen beside notebook
  const tabletGroup = new THREE.Group();
  tabletGroup.position.set(0.38, 0.01, -0.05);
  tabletGroup.rotation.y = -0.28;

  const tabBody = new THREE.Mesh(
    softBox(0.36, 0.012, 0.25),
    new THREE.MeshStandardMaterial({ color: 0x34445C, roughness: 0.4 })
  );
  tabletGroup.add(tabBody);

  // Tablet Screen Canvas (Class Slides / Teacher)
  const tabCanvas = document.createElement('canvas');
  tabCanvas.width = 300;
  tabCanvas.height = 200;
  const tCtx = tabCanvas.getContext('2d');
  tCtx.fillStyle = '#232931';
  tCtx.fillRect(0, 0, 300, 200);

  tCtx.fillStyle = '#4ECCA3';
  tCtx.font = 'bold 17px sans-serif';
  tCtx.fillText('🔴 LIVE CLASS: Room 302', 20, 34);

  // Slide chart
  tCtx.fillStyle = '#393E46';
  tCtx.fillRect(20, 52, 260, 125);
  tCtx.strokeStyle = '#EEEEEE';
  tCtx.lineWidth = 3;
  tCtx.beginPath();
  tCtx.moveTo(40, 140);
  tCtx.lineTo(90, 95);
  tCtx.lineTo(150, 115);
  tCtx.lineTo(210, 75);
  tCtx.lineTo(260, 65);
  tCtx.stroke();

  const tabTex = new THREE.CanvasTexture(tabCanvas);
  const tabScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.33, 0.22),
    new THREE.MeshBasicMaterial({ map: tabTex })
  );
  tabScreen.rotation.x = -Math.PI / 2;
  tabScreen.position.set(0, 0.008, 0);
  tabletGroup.add(tabScreen);

  group.add(tabletGroup);

  return group;
}

/**
 * Creates writing pen for the character's hand
 */
export function createHandPen(colorHex = 0x34445C) {
  const penGroup = new THREE.Group();

  const body = new THREE.Mesh(
    softRound(0.014, 0.014, 0.22, 10),
    new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.3 })
  );
  body.castShadow = true;
  penGroup.add(body);

  const tip = new THREE.Mesh(
    new THREE.ConeGeometry(0.014, 0.035, 10),
    new THREE.MeshStandardMaterial({ color: 0xD4AF37, metalness: 0.8, roughness: 0.2 })
  );
  tip.position.set(0, -0.12, 0);
  tip.rotation.x = Math.PI;
  penGroup.add(tip);

  const clip = new THREE.Mesh(
    softBox(0.006, 0.07, 0.01),
    new THREE.MeshStandardMaterial({ color: 0xCCCCCC, metalness: 0.9 })
  );
  clip.position.set(0.018, 0.06, 0);
  penGroup.add(clip);

  penGroup.scale.setScalar(0.9);
  return penGroup;
}

/**
 * Creates stylish over-ear headphones to attach to headGroup
 */
export function createHeadphones(colorHex = 0xA8B9A0) {
  const hpGroup = new THREE.Group();

  const padMat = new THREE.MeshStandardMaterial({
    color: 0x292E28,
    roughness: 0.8,
  });

  const bodyMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.45,
    metalness: 0.2,
  });

  // Arch Headband over top of head
  const arch = new THREE.Mesh(
    new THREE.TorusGeometry(0.44, 0.036, 12, 32, Math.PI),
    bodyMat
  );
  arch.rotation.z = Math.PI;
  arch.position.set(0, 0.05, 0);
  hpGroup.add(arch);

  // Left Ear Cup
  const cupL = new THREE.Mesh(
    softRound(0.12, 0.12, 0.08, 18),
    bodyMat
  );
  cupL.rotation.z = Math.PI / 2;
  cupL.position.set(-0.44, 0.05, 0);
  cupL.castShadow = true;
  hpGroup.add(cupL);

  const padL = new THREE.Mesh(
    softRound(0.11, 0.11, 0.04, 18),
    padMat
  );
  padL.rotation.z = Math.PI / 2;
  padL.position.set(-0.40, 0.05, 0);
  hpGroup.add(padL);

  // Right Ear Cup
  const cupR = new THREE.Mesh(
    softRound(0.12, 0.12, 0.08, 18),
    bodyMat
  );
  cupR.rotation.z = Math.PI / 2;
  cupR.position.set(0.44, 0.05, 0);
  cupR.castShadow = true;
  hpGroup.add(cupR);

  const padR = new THREE.Mesh(
    softRound(0.11, 0.11, 0.04, 18),
    padMat
  );
  padR.rotation.z = Math.PI / 2;
  padR.position.set(0.40, 0.05, 0);
  hpGroup.add(padR);

  return hpGroup;
}

/**
 * Creates a wooden cartoon study/laptop desk
 */
export function createStudyDesk(woodColor = 0xC4A482) {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: woodColor, roughness: 0.65 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x34445C, roughness: 0.8 });

  // Desktop Surface (Height 0.46)
  const top = new THREE.Mesh(softBox(0.95, 0.04, 0.52), mat);
  top.position.y = 0.46;
  top.castShadow = true;
  top.receiveShadow = true;
  group.add(top);

  // 4 Legs
  const legGeo = softRound(0.025, 0.02, 0.44, 8);
  const legPositions = [
    [-0.42, 0.22, -0.21],
    [0.42, 0.22, -0.21],
    [-0.42, 0.22, 0.21],
    [0.42, 0.22, 0.21]
  ];
  legPositions.forEach(([x, y, z]) => {
    const leg = new THREE.Mesh(legGeo, darkMat);
    leg.position.set(x, y, z);
    leg.castShadow = true;
    group.add(leg);
  });

  return group;
}

/**
 * Creates a matching wooden study chair
 */
export function createStudyChair(woodColor = 0xA67B5B) {
  const group = new THREE.Group();
  const seatMat = new THREE.MeshStandardMaterial({ color: woodColor, roughness: 0.65 });
  const legMat = new THREE.MeshStandardMaterial({ color: 0x34445C, roughness: 0.8 });

  // Seat cushion / wooden base (Height 0.26)
  const seat = new THREE.Mesh(softBox(0.42, 0.035, 0.40), seatMat);
  seat.position.y = 0.26;
  seat.castShadow = true;
  seat.receiveShadow = true;
  group.add(seat);

  // Backrest
  const back = new THREE.Mesh(softBox(0.42, 0.32, 0.03), seatMat);
  back.position.set(0, 0.44, -0.18);
  back.castShadow = true;
  group.add(back);

  // 4 Legs
  const legGeo = softRound(0.02, 0.018, 0.26, 8);
  const legPositions = [
    [-0.18, 0.13, -0.16],
    [0.18, 0.13, -0.16],
    [-0.18, 0.13, 0.16],
    [0.18, 0.13, 0.16]
  ];
  legPositions.forEach(([x, y, z]) => {
    const leg = new THREE.Mesh(legGeo, legMat);
    leg.position.set(x, y, z);
    leg.castShadow = true;
    group.add(leg);
  });

  return group;
}

/** Bedroom armchair and its little table */
export const createArmchair = (fabricColor = 0xA8B9A0) => createArmchair3D(fabricColor);
export const createSmallSideTable = (color = 0xDECDBC) => createRoundTable3D({ radius: 0.28, height: 0.4, color });
