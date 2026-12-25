import * as THREE from 'three';
import { softBox, softRound, softBall, limb, glowSpot } from './shapes3D.js';

/**
 * Natural Restaurant Environment & Dynamic Customer System for Overcooked Kitchen
 * Matches the iconic Overcooked 2 aesthetic:
 * - Natural outdoor patios with terracotta decks, dining tables, chairs, and lush potted plants
 * - Sidewalk with shade trees, street lamps, and animated pecking pigeons
 * - Top asphalt road with drive-thru lane and ordering intercom
 * - Animated customers that walk in, sit, wait with order thought bubbles, eat when served, and leave tips!
 * - Drive-Thru service with animated cartoon cars pulling up to the window!
 */

// Palette for environment and customer variety
const HAIR_COLORS = [0x4A2E18, 0xD4A373, 0x1E1E1E, 0xEF4444, 0xEC4899, 0xF59E0B];
const OUTFIT_COLORS = [0x3B82F6, 0x10B981, 0xEC4899, 0x8B5CF6, 0xF59E0B, 0x06B6D4, 0xEF4444];
const SKIN_TONES = [0xFFDFC4, 0xF0D0B0, 0xE8BA9B, 0xC68642, 0x8D5524];
const CAR_COLORS = [0xEF4444, 0xF59E0B, 0x10B981, 0x3B82F6, 0x8B5CF6, 0xEC4899];

/**
 * Creates an animated Chibi Customer mesh with movable limbs and seated/eating support
 */
export function createCustomerChibi(variant = {}) {
  const group = new THREE.Group();
  group.name = 'customer_chibi';

  const skinColor = variant.skinColor || SKIN_TONES[Math.floor(Math.random() * SKIN_TONES.length)];
  const hairColor = variant.hairColor || HAIR_COLORS[Math.floor(Math.random() * HAIR_COLORS.length)];
  const outfitColor = variant.outfitColor || OUTFIT_COLORS[Math.floor(Math.random() * OUTFIT_COLORS.length)];
  const hairStyle = variant.hairStyle || Math.floor(Math.random() * 4); // 0: wavy, 1: bob, 2: spiky, 3: cap

  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.5 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.6 });
  const outfitMat = new THREE.MeshStandardMaterial({ color: outfitColor, roughness: 0.5 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1E293B, roughness: 0.7 });

  // 1. Torso / Sweater
  const bodyGeo = softRound(0.20, 0.18, 0.36, 12);
  const body = new THREE.Mesh(bodyGeo, outfitMat);
  body.position.y = 0.42;
  body.castShadow = true;
  group.add(body);

  // Scarf or Collar accent
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.19, 0.04, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 0.4 })
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.58;
  group.add(collar);

  // 2. Head with facial features
  const headGroup = new THREE.Group();
  headGroup.position.y = 0.78;

  const headGeo = softBall(0.25, 16, 16);
  const head = new THREE.Mesh(headGeo, skinMat);
  head.castShadow = true;
  headGroup.add(head);

  // Eyes (Glossy black with cute highlights)
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0F172A });
  const eyeL = new THREE.Mesh(softBall(0.032, 8, 8), eyeMat);
  eyeL.position.set(-0.09, 0.03, 0.22);
  eyeL.scale.set(1, 1.3, 0.4);
  headGroup.add(eyeL);

  const eyeR = eyeL.clone();
  eyeR.position.x = 0.09;
  headGroup.add(eyeR);

  // Blushing cheeks
  const blushMat = new THREE.MeshBasicMaterial({ color: 0xF0776B, map: glowSpot(), transparent: true, opacity: 0.6, depthWrite: false });
  const blushL = new THREE.Mesh(new THREE.CircleGeometry(0.055, 20), blushMat);
  blushL.position.set(-0.13, -0.04, 0.23);
  headGroup.add(blushL);

  const blushR = blushL.clone();
  blushR.position.x = 0.13;
  headGroup.add(blushR);

  // Hair styling
  // It covers the crown and the back of the head, never the face
  const capMat = hairStyle === 3 ? new THREE.MeshStandardMaterial({ color: outfitColor, roughness: 0.85 }) : hairMat;
  const cap = new THREE.Mesh(softBall(0.268, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52), capMat);
  cap.position.set(0, 0.05, -0.035);
  cap.rotation.x = -0.5;
  cap.castShadow = true;
  headGroup.add(cap);
  const back = new THREE.Mesh(softBall(0.25, 20, 14), hairMat);
  back.position.set(0, 0.01, -0.075);
  headGroup.add(back);
  const lock = (points, thick) => headGroup.add(new THREE.Mesh(limb(points, (t) => thick * (1 - 0.55 * t), { flat: 0.6, center: [0, 0, 0], steps: 8, sides: 8 }), hairMat));
  if (hairStyle !== 3) for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.095; // fringe
    lock([[x * 0.5, 0.275, 0.08], [x * 0.9, 0.225, 0.17], [x + 0.03, 0.135, 0.235]], 0.055);
  }
  if (hairStyle === 0 || hairStyle === 1) {
    const end = hairStyle === 0 ? -0.36 : -0.17;
    for (let i = 0; i < 7; i++) { const yaw = 1.55 + (i / 6) * (Math.PI * 2 - 3.1); const x = Math.sin(yaw); const z = Math.cos(yaw); lock([[x * 0.24, 0.14, z * 0.24 - 0.03], [x * 0.275, -0.02, z * 0.27 - 0.03], [x * 0.24, end, z * 0.24 - 0.03]], 0.075); }
  } else if (hairStyle === 2) {
    for (let i = 0; i < 6; i++) { const yaw = i * 1.05; lock([[Math.sin(yaw) * 0.09, 0.25, Math.cos(yaw) * 0.09 - 0.03], [Math.sin(yaw) * 0.16, 0.33, Math.cos(yaw) * 0.16 - 0.03], [Math.sin(yaw) * 0.24, 0.32, Math.cos(yaw) * 0.24 - 0.03]], 0.06); }
  } else {
    const brim = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.032, 10, 28), capMat);
    brim.position.set(0, 0.07, -0.03);
    brim.rotation.x = Math.PI / 2 - 0.5;
    headGroup.add(brim);
    const pompom = new THREE.Mesh(softBall(0.065, 14, 12), new THREE.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 0.95 }));
    pompom.position.set(0, 0.31, -0.17);
    headGroup.add(pompom);
  }
  // A small smile
  headGroup.add(new THREE.Mesh(limb([[-0.035, -0.055, 0.243], [0, -0.075, 0.246], [0.035, -0.055, 0.243]], 0.008, { steps: 8, sides: 6 }), eyeMat));

  group.add(headGroup);

  // 3. Arms (Articulated for walking and eating)
  const armL = new THREE.Group();
  armL.position.set(-0.24, 0.52, 0);
  const armLMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.22, 6, 16), outfitMat);
  armLMesh.position.y = -0.11;
  armL.add(armLMesh);
  group.add(armL);

  const armR = new THREE.Group();
  armR.position.set(0.24, 0.52, 0);
  const armRMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.22, 6, 16), outfitMat);
  armRMesh.position.y = -0.11;
  armR.add(armRMesh);
  group.add(armR);

  // 4. Legs (Articulated for walking and sitting)
  const legL = new THREE.Group();
  legL.position.set(-0.10, 0.24, 0);
  const legLMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.20, 6, 16), pantsMat);
  legLMesh.position.y = -0.10;
  legL.add(legLMesh);
  // Shoe
  const shoeL = new THREE.Mesh(softBox(0.11, 0.06, 0.16), new THREE.MeshStandardMaterial({ color: 0x334155 }));
  shoeL.position.set(0, -0.21, 0.03);
  legL.add(shoeL);
  group.add(legL);

  const legR = new THREE.Group();
  legR.position.set(0.10, 0.24, 0);
  const legRMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.20, 6, 16), pantsMat);
  legRMesh.position.y = -0.10;
  legR.add(legRMesh);
  const shoeR = shoeL.clone();
  legR.add(shoeR);
  group.add(legR);

  // 5. Floating Thought / Chat Bubble (Camera-facing Sprite with crisp icon, recipe title, and patience timer)
  const bubbleCanvas = document.createElement('canvas');
  bubbleCanvas.width = 256;
  bubbleCanvas.height = 256;
  const bubbleCtx = bubbleCanvas.getContext('2d');
  const bubbleTex = new THREE.CanvasTexture(bubbleCanvas);
  bubbleTex.minFilter = THREE.LinearFilter;
  bubbleTex.magFilter = THREE.LinearFilter;

  const spriteMat = new THREE.SpriteMaterial({
    map: bubbleTex,
    transparent: true,
    depthTest: false,
    depthWrite: false
  });
  const bubbleSprite = new THREE.Sprite(spriteMat);
  bubbleSprite.scale.set(1.45, 1.45, 1.0);
  bubbleSprite.position.set(0, 1.65, 0);
  bubbleSprite.renderOrder = 999;
  bubbleSprite.visible = false;
  group.add(bubbleSprite);

  // Store references on userData for animation
  group.userData = {
    headGroup,
    armL,
    armR,
    legL,
    legR,
    body,
    bubbleSprite,
    bubbleCanvas,
    bubbleCtx,
    bubbleTex,
    isSeated: false,
    isEating: false,
    eatTime: 0
  };

  group.scale.set(0.85, 0.85, 0.85);
  return group;
}

/**
 * Updates the thought bubble with recipe icon, readable order title, and patience bar
 */
export function updateCustomerBubble(customerMesh, iconText = '🍔', progress = 1.0, recipeName = '') {
  const u = customerMesh.userData;
  if (!u || !u.bubbleCtx) return;
  const ctx = u.bubbleCtx;

  ctx.clearRect(0, 0, 256, 256);

  // 1. Comic Bubble Body with Drop Shadow
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 4;

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(16, 14, 224, 168, 32);
  ctx.fill();

  // Pointer tail pointing to customer head
  ctx.beginPath();
  ctx.moveTo(110, 182);
  ctx.lineTo(128, 222);
  ctx.lineTo(146, 182);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Dark comic outline
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(16, 14, 224, 168, 32);
  ctx.stroke();

  // Tail outline
  ctx.beginPath();
  ctx.moveTo(108, 181);
  ctx.lineTo(128, 222);
  ctx.lineTo(148, 181);
  ctx.stroke();

  // Clean seam between bubble and tail
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(112, 178, 32, 8);

  // 2. Recipe Icon (Crisp & vibrant)
  ctx.font = '64px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(iconText, 128, 72);

  // 3. Recipe Name Label (Bold & prominent)
  if (recipeName) {
    ctx.font = 'bold 20px "Outfit", "Inter", sans-serif';
    ctx.fillStyle = '#0F172A';
    ctx.fillText(recipeName.toUpperCase(), 128, 128);
  }

  // 4. Patience Bar Background
  const barY = recipeName ? 148 : 138;
  ctx.fillStyle = '#E2E8F0';
  ctx.beginPath();
  ctx.roundRect(32, barY, 192, 16, 8);
  ctx.fill();

  // 5. Patience Bar Fill
  const barWidth = Math.max(0, Math.min(192, 192 * progress));
  const barColor = progress > 0.5 ? '#10B981' : (progress > 0.25 ? '#F59E0B' : '#EF4444');
  ctx.fillStyle = barColor;
  ctx.beginPath();
  ctx.roundRect(32, barY, barWidth, 16, 8);
  ctx.fill();

  // Subtle highlight
  if (barWidth > 12) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.fillRect(36, barY + 2, barWidth - 8, 4);
  }

  u.bubbleTex.needsUpdate = true;
  if (u.bubbleSprite) u.bubbleSprite.visible = true;
}

/**
 * Creates a cute stylized cartoon car for the Drive-Thru lane
 */
export function createCartoonCar(colorHex = 0xEF4444, carType = 'coupe') {
  const car = new THREE.Group();
  car.name = 'drivethru_car';

  const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.35, metalness: 0.25 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xBAE6FD, roughness: 0.1, metalness: 0.5, transparent: true, opacity: 0.85 });
  const blackMat = new THREE.MeshStandardMaterial({ color: 0x1E293B, roughness: 0.8 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xE2E8F0, metalness: 0.85, roughness: 0.2 });
  const lightMat = new THREE.MeshBasicMaterial({ color: 0xFEF08A });

  // 1. Lower Chassis
  const chassis = new THREE.Mesh(softBox(2.6, 0.55, 1.35), bodyMat);
  chassis.position.y = 0.45;
  chassis.castShadow = true;
  car.add(chassis);

  // Front & Back Bumpers
  const bumperF = new THREE.Mesh(softBox(0.12, 0.18, 1.38), chromeMat);
  bumperF.position.set(1.32, 0.35, 0);
  car.add(bumperF);
  const bumperB = bumperF.clone();
  bumperB.position.x = -1.32;
  car.add(bumperB);

  // 2. Cabin / Roof
  const cabin = new THREE.Mesh(softBox(1.4, 0.52, 1.2), bodyMat);
  cabin.position.set(-0.15, 0.95, 0);
  car.add(cabin);

  // Windshield & Rear Window
  const windshield = new THREE.Mesh(softBox(0.08, 0.42, 1.12), glassMat);
  windshield.rotation.z = -0.35;
  windshield.position.set(0.60, 0.92, 0);
  car.add(windshield);

  const rearWindow = new THREE.Mesh(softBox(0.08, 0.38, 1.12), glassMat);
  rearWindow.rotation.z = 0.32;
  rearWindow.position.set(-0.88, 0.92, 0);
  car.add(rearWindow);

  // Side Windows
  [-0.61, 0.61].forEach(sideZ => {
    const sideWin = new THREE.Mesh(softBox(1.2, 0.36, 0.04), glassMat);
    sideWin.position.set(-0.15, 0.93, sideZ);
    car.add(sideWin);
  });

  // 3. Headlights & Taillights
  [-0.42, 0.42].forEach(lz => {
    const hl = new THREE.Mesh(softBall(0.09, 8, 8), lightMat);
    hl.scale.set(0.6, 1, 1);
    hl.position.set(1.31, 0.52, lz);
    car.add(hl);

    const tl = new THREE.Mesh(softBox(0.05, 0.08, 0.18), new THREE.MeshBasicMaterial({ color: 0xEF4444 }));
    tl.position.set(-1.32, 0.52, lz);
    car.add(tl);
  });

  // 4. Wheels with Hubcaps
  const wheels = [];
  const wheelGeo = softRound(0.24, 0.24, 0.16, 16);
  const hubGeo = softRound(0.12, 0.12, 0.17, 12);

  const wheelPositions = [
    { x: 0.78, z: 0.68 },
    { x: 0.78, z: -0.68 },
    { x: -0.78, z: 0.68 },
    { x: -0.78, z: -0.68 }
  ];

  wheelPositions.forEach(pos => {
    const wGroup = new THREE.Group();
    wGroup.position.set(pos.x, 0.24, pos.z);

    const tire = new THREE.Mesh(wheelGeo, blackMat);
    tire.rotation.x = Math.PI / 2;
    tire.castShadow = true;
    wGroup.add(tire);

    const hub = new THREE.Mesh(hubGeo, chromeMat);
    hub.rotation.x = Math.PI / 2;
    wGroup.add(hub);

    car.add(wGroup);
    wheels.push(wGroup);
  });

  // 5. Roof Thought / Chat Bubble for Drive-Thru Order (Camera-facing Sprite)
  const bCanvas = document.createElement('canvas');
  bCanvas.width = 256;
  bCanvas.height = 256;
  const bCtx = bCanvas.getContext('2d');
  const bTex = new THREE.CanvasTexture(bCanvas);
  bTex.minFilter = THREE.LinearFilter;
  bTex.magFilter = THREE.LinearFilter;

  const carSpriteMat = new THREE.SpriteMaterial({
    map: bTex,
    transparent: true,
    depthTest: false,
    depthWrite: false
  });
  const bubbleSprite = new THREE.Sprite(carSpriteMat);
  bubbleSprite.scale.set(1.5, 1.5, 1.0);
  bubbleSprite.position.set(0, 1.95, 0);
  bubbleSprite.renderOrder = 999;
  bubbleSprite.visible = false;
  car.add(bubbleSprite);

  car.userData = {
    wheels,
    bubbleSprite,
    bubbleCanvas: bCanvas,
    bubbleCtx: bCtx,
    bubbleTex: bTex,
    speed: 0,
    targetX: 0,
    state: 'approaching' // approaching | waiting | served | leaving
  };

  car.scale.set(0.9, 0.9, 0.9);
  return car;
}

/**
 * Creates the complete natural surrounding environment:
 * - Kitchen brick walls enclosing the cooking space
 * - Left & Right outdoor dining terraces with tables, chairs, tablecloths, plates, and lush potted palms
 * - Top street sidewalk with shade trees, street lamps, and animated pecking pigeons
 * - Top road with asphalt, lane lines, and Drive-Thru window + speaker post!
 */
export function createPatiosAndStreetEnvironment(gridWidth = 8, gridHeight = 6, theme = 'cafe', hasDriveThru = false) {
  const envGroup = new THREE.Group();
  envGroup.name = 'natural_restaurant_environment';

  const halfW = gridWidth / 2;
  const halfH = gridHeight / 2;

  // 1. KITCHEN ENCLOSING BRICK WALLS (Overcooked Signature Warm Terracotta Bricks)
  const brickMat = new THREE.MeshStandardMaterial({ color: 0x9C4221, roughness: 0.75, metalness: 0.05 });
  const copingMat = new THREE.MeshStandardMaterial({ color: 0x652B14, roughness: 0.6 });

  // Left & Right Wall Pillars / Corner Blocks
  const cornerGeo = softBox(0.65, 1.45, 0.65);
  const corners = [
    { x: -halfW - 0.28, z: -halfH - 0.28 },
    { x: halfW + 0.28, z: -halfH - 0.28 },
    { x: -halfW - 0.28, z: halfH + 0.28 },
    { x: halfW + 0.28, z: halfH + 0.28 }
  ];
  corners.forEach(cp => {
    const corner = new THREE.Mesh(cornerGeo, brickMat);
    corner.position.set(cp.x, 0.725, cp.z);
    corner.castShadow = true;
    envGroup.add(corner);

    const cap = new THREE.Mesh(softBox(0.75, 0.14, 0.75), copingMat);
    cap.position.set(cp.x, 1.48, cp.z);
    envGroup.add(cap);
  });

  // Top Brick Wall with Open Serving / Drive-Thru Hatches
  const topWall = new THREE.Mesh(softBox(gridWidth + 0.6, 1.35, 0.35), brickMat);
  topWall.position.set(0, 0.675, -halfH - 0.28);
  topWall.castShadow = true;
  envGroup.add(topWall);

  const topCoping = new THREE.Mesh(softBox(gridWidth + 0.8, 0.14, 0.45), copingMat);
  topCoping.position.set(0, 1.42, -halfH - 0.28);
  envGroup.add(topCoping);

  // Arched Windows on Top Wall
  [-halfW * 0.55, halfW * 0.55].forEach(wx => {
    const winFrame = new THREE.Mesh(
      softBox(1.4, 0.85, 0.42),
      new THREE.MeshStandardMaterial({ color: 0x451A03, roughness: 0.5 })
    );
    winFrame.position.set(wx, 0.85, -halfH - 0.28);
    envGroup.add(winFrame);

    const glass = new THREE.Mesh(
      softBox(1.2, 0.7, 0.1),
      new THREE.MeshStandardMaterial({ color: 0xBAE6FD, transparent: true, opacity: 0.65 })
    );
    glass.position.set(wx, 0.85, -halfH - 0.28);
    envGroup.add(glass);
  });

  // Bottom Wall (Entrance / Counter border)
  const bottomWallL = new THREE.Mesh(softBox(halfW * 0.8, 0.55, 0.35), brickMat);
  bottomWallL.position.set(-halfW * 0.6, 0.275, halfH + 0.28);
  envGroup.add(bottomWallL);

  const bottomWallR = new THREE.Mesh(softBox(halfW * 0.8, 0.55, 0.35), brickMat);
  bottomWallR.position.set(halfW * 0.6, 0.275, halfH + 0.28);
  envGroup.add(bottomWallR);

  // 2. LEFT OUTDOOR DINING PATIO (Terracotta Deck + Bistro Tables + Customers)
  const patioLGeo = new THREE.PlaneGeometry(5.2, gridHeight + 2.2);
  const patioLMat = new THREE.MeshStandardMaterial({ color: 0x9A3412, roughness: 0.65 });
  const patioL = new THREE.Mesh(patioLGeo, patioLMat);
  patioL.rotation.x = -Math.PI / 2;
  patioL.position.set(-halfW - 2.8, 0.005, 0);
  patioL.receiveShadow = true;
  envGroup.add(patioL);

  // Patio Border Fence / Trim
  const fenceMat = new THREE.MeshStandardMaterial({ color: 0x78350F, roughness: 0.7 });
  const fenceL = new THREE.Mesh(softBox(0.12, 0.65, gridHeight + 2.2), fenceMat);
  fenceL.position.set(-halfW - 5.4, 0.325, 0);
  envGroup.add(fenceL);

  // 3. RIGHT OUTDOOR DINING PATIO (Dark Wood / Slate Deck)
  const patioRGeo = new THREE.PlaneGeometry(5.2, gridHeight + 2.2);
  const patioRMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 });
  const patioR = new THREE.Mesh(patioRGeo, patioRMat);
  patioR.rotation.x = -Math.PI / 2;
  patioR.position.set(halfW + 2.8, 0.005, 0);
  patioR.receiveShadow = true;
  envGroup.add(patioR);

  const fenceR = new THREE.Mesh(softBox(0.12, 0.65, gridHeight + 2.2), fenceMat);
  fenceR.position.set(halfW + 5.4, 0.325, 0);
  envGroup.add(fenceR);

  // 4. DINING BISTRO TABLES & CHAIRS (2 on Left, 2 on Right)
  const tableData = [
    { id: 'table_L1', x: -halfW - 2.4, z: -1.6, type: 'left' },
    { id: 'table_L2', x: -halfW - 2.4, z: 1.6, type: 'left' },
    { id: 'table_R1', x: halfW + 2.4, z: -1.6, type: 'right' },
    { id: 'table_R2', x: halfW + 2.4, z: 1.6, type: 'right' }
  ];

  const tables = [];
  const tableTopMat = new THREE.MeshStandardMaterial({ color: 0xFEF3C7, roughness: 0.35 });
  const clothMat = new THREE.MeshStandardMaterial({ color: 0x38BDF8, roughness: 0.5 });
  const chairMat = new THREE.MeshStandardMaterial({ color: 0x92400E, roughness: 0.6 });

  tableData.forEach(td => {
    const tGroup = new THREE.Group();
    tGroup.position.set(td.x, 0, td.z);

    // Table pedestal & top (compact bistro cafe table)
    const top = new THREE.Mesh(softRound(0.55, 0.55, 0.06, 24), tableTopMat);
    top.position.y = 0.74;
    top.castShadow = true;
    tGroup.add(top);

    // Tablecloth
    const cloth = new THREE.Mesh(softRound(0.57, 0.59, 0.03, 24), clothMat);
    cloth.position.y = 0.77;
    tGroup.add(cloth);

    const leg = new THREE.Mesh(softRound(0.06, 0.08, 0.72, 12), chairMat);
    leg.position.y = 0.36;
    tGroup.add(leg);

    const base = new THREE.Mesh(softRound(0.32, 0.32, 0.04, 16), chairMat);
    base.position.y = 0.02;
    tGroup.add(base);

    // Table condiments (Ketchup & Mustard Bottles neatly at side)
    const ketchup = new THREE.Mesh(softRound(0.03, 0.035, 0.12, 8), new THREE.MeshStandardMaterial({ color: 0xEF4444 }));
    ketchup.position.set(0.16, 0.84, -0.14);
    tGroup.add(ketchup);

    const mustard = new THREE.Mesh(softRound(0.03, 0.035, 0.12, 8), new THREE.MeshStandardMaterial({ color: 0xFACC15 }));
    mustard.position.set(0.10, 0.84, -0.20);
    tGroup.add(mustard);

    // Clean customer dining plate in front of seated customer
    const plateMesh = new THREE.Mesh(softRound(0.20, 0.17, 0.025, 16), new THREE.MeshStandardMaterial({ color: 0xFFFFFF }));
    plateMesh.position.set(0, 0.79, 0.16);
    tGroup.add(plateMesh);

    // 2 Dining Chairs (one on front cz = 0.60, one on back cz = -0.60)
    // Both chairs face the table center with backrests on the outside!
    const chairs = [];
    [-0.60, 0.60].forEach((cz, cIdx) => {
      const chair = new THREE.Group();
      chair.position.set(0, 0, cz);
      // North chair (cz = -0.60) faces +Z (towards table center at z=0)
      // South chair (cz = 0.60) faces -Z (towards table center at z=0)
      chair.rotation.y = cIdx === 0 ? 0 : Math.PI;

      // Seat Cushion
      const seat = new THREE.Mesh(softBox(0.46, 0.05, 0.42), chairMat);
      seat.position.y = 0.40;
      seat.castShadow = true;
      chair.add(seat);

      // Backrest (in chair local coords: always at local -Z, behind the seat)
      const back = new THREE.Mesh(softBox(0.44, 0.46, 0.05), chairMat);
      back.position.set(0, 0.65, -0.18);
      back.castShadow = true;
      chair.add(back);

      // Chair Legs
      [[-0.18, -0.16], [0.18, -0.16], [-0.18, 0.16], [0.18, 0.16]].forEach(([lx, lz]) => {
        const cLeg = new THREE.Mesh(softRound(0.02, 0.02, 0.40, 6), chairMat);
        cLeg.position.set(lx, 0.20, lz);
        cLeg.castShadow = true;
        chair.add(cLeg);
      });

      tGroup.add(chair);
      chairs.push(chair);
    });

    // Plate food container (where served food dish spawns!)
    const foodAnchor = new THREE.Group();
    foodAnchor.position.set(0, 0.81, 0.16);
    tGroup.add(foodAnchor);

    envGroup.add(tGroup);
    tables.push({
      id: td.id,
      group: tGroup,
      x: td.x,
      z: td.z,
      type: td.type,
      foodAnchor,
      chairs,
      isOccupied: false,
      currentCustomer: null,
      seatPos: { x: td.x, z: td.z + 0.60 }
    });
  });

  // 5. LUSH POTTED PLANTS & TROPICAL PALMS (Overcooked Signature Natural Decor)
  const potMat = new THREE.MeshStandardMaterial({ color: 0xC2410C, roughness: 0.8 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x16A34A, roughness: 0.4 });
  const darkLeafMat = new THREE.MeshStandardMaterial({ color: 0x15803D, roughness: 0.5 });

  const plantPositions = [
    { x: -halfW - 0.7, z: -halfH - 0.1 },
    { x: -halfW - 4.6, z: -halfH + 0.5 },
    { x: -halfW - 4.6, z: halfH - 0.5 },
    { x: halfW + 0.7, z: -halfH - 0.1 },
    { x: halfW + 4.6, z: -halfH + 0.5 },
    { x: halfW + 4.6, z: halfH - 0.5 },
    { x: 0, z: halfH + 0.8 }
  ];

  plantPositions.forEach(pp => {
    const pGroup = new THREE.Group();
    pGroup.position.set(pp.x, 0, pp.z);

    // Terracotta Planter Pot
    const pot = new THREE.Mesh(softRound(0.32, 0.24, 0.48, 14), potMat);
    pot.position.y = 0.24;
    pot.castShadow = true;
    pGroup.add(pot);

    // Lush Palm & Monstera Leaves
    for (let l = 0; l < 7; l++) {
      const angle = (l / 7) * Math.PI * 2;
      const leaf = new THREE.Mesh(
        softBall(0.28, 8, 8),
        l % 2 === 0 ? leafMat : darkLeafMat
      );
      leaf.scale.set(1.4, 0.18, 0.65);
      leaf.rotation.y = angle;
      leaf.rotation.z = 0.45;
      leaf.position.set(Math.cos(angle) * 0.22, 0.52, Math.sin(angle) * 0.22);
      pGroup.add(leaf);
    }

    envGroup.add(pGroup);
  });

  // 6. TOP SIDEWALK & PEDESTRIAN STREET
  const sidewalkGeo = new THREE.PlaneGeometry(36, 3.2);
  const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0xE2E8F0, roughness: 0.8 });
  const sidewalk = new THREE.Mesh(sidewalkGeo, sidewalkMat);
  sidewalk.rotation.x = -Math.PI / 2;
  sidewalk.position.set(0, 0.01, -halfH - 2.1);
  sidewalk.receiveShadow = true;
  envGroup.add(sidewalk);

  // Sidewalk Curb Stone
  const curb = new THREE.Mesh(
    softBox(36, 0.12, 0.24),
    new THREE.MeshStandardMaterial({ color: 0x94A3B8, roughness: 0.6 })
  );
  curb.position.set(0, 0.06, -halfH - 3.75);
  envGroup.add(curb);

  // Shade Trees on Sidewalk
  const treePositions = [-halfW - 2.8, halfW + 2.8, -halfW * 0.4, halfW * 0.4];
  treePositions.forEach(tx => {
    const tree = new THREE.Group();
    tree.position.set(tx, 0, -halfH - 2.4);

    // Trunk
    const trunk = new THREE.Mesh(
      softRound(0.14, 0.18, 1.8, 8),
      new THREE.MeshStandardMaterial({ color: 0x78350F, roughness: 0.85 })
    );
    trunk.position.y = 0.9;
    tree.add(trunk);

    // Foliage Spheres
    const foliage = new THREE.Mesh(
      softBall(0.85, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0x22C55E, roughness: 0.5 })
    );
    foliage.scale.set(1.2, 1.0, 1.2);
    foliage.position.y = 2.1;
    foliage.castShadow = true;
    tree.add(foliage);

    envGroup.add(tree);
  });

  // Street Lamps
  [-halfW - 1.2, halfW + 1.2].forEach(lx => {
    const lamp = new THREE.Group();
    lamp.position.set(lx, 0, -halfH - 3.4);

    const post = new THREE.Mesh(
      softRound(0.04, 0.06, 2.8, 8),
      new THREE.MeshStandardMaterial({ color: 0x1E293B, metalness: 0.7 })
    );
    post.position.y = 1.4;
    lamp.add(post);

    const lantern = new THREE.Mesh(
      softBall(0.16, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xFEF08A })
    );
    lantern.position.y = 2.8;
    lamp.add(lantern);

    envGroup.add(lamp);
  });

  // 7. ANIMATED SIDEWALK PIGEONS (Overcooked Cute Ambient Details)
  const pigeons = [];
  const pigeonMat = new THREE.MeshStandardMaterial({ color: 0x64748B, roughness: 0.6 });
  const beakMat = new THREE.MeshBasicMaterial({ color: 0xF59E0B });

  for (let i = 0; i < 4; i++) {
    const pigeon = new THREE.Group();
    const pBody = new THREE.Mesh(softBall(0.11, 8, 6), pigeonMat);
    pBody.scale.set(1, 0.8, 1.3);
    pBody.position.y = 0.12;
    pigeon.add(pBody);

    const pHead = new THREE.Mesh(softBall(0.06, 6, 6), new THREE.MeshStandardMaterial({ color: 0x475569 }));
    pHead.position.set(0, 0.20, 0.10);
    pigeon.add(pHead);

    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.05, 4), beakMat);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 0.20, 0.16);
    pigeon.add(beak);

    const startX = -3 + i * 2.2 + (Math.random() - 0.5) * 0.8;
    const startZ = -halfH - 1.6 - (Math.random() * 1.2);
    pigeon.position.set(startX, 0, startZ);
    envGroup.add(pigeon);

    pigeons.push({
      group: pigeon,
      baseX: startX,
      baseZ: startZ,
      peckPhase: i * 1.5,
      hopTimer: 0
    });
  }

  // 8. ASPHALT ROADWAY & LANE MARKINGS
  const roadGeo = new THREE.PlaneGeometry(36, 6.5);
  const roadCanvas = document.createElement('canvas');
  roadCanvas.width = 512;
  roadCanvas.height = 128;
  const roadCtx = roadCanvas.getContext('2d');

  // Asphalt Dark Slate
  roadCtx.fillStyle = '#1E293B';
  roadCtx.fillRect(0, 0, 512, 128);

  // White Outer Road Markings
  roadCtx.fillStyle = '#FFFFFF';
  roadCtx.fillRect(0, 6, 512, 6);
  roadCtx.fillRect(0, 116, 512, 6);

  // Yellow Dashed Center Line
  roadCtx.strokeStyle = '#FACC15';
  roadCtx.lineWidth = 5;
  roadCtx.setLineDash([28, 20]);
  roadCtx.beginPath();
  roadCtx.moveTo(0, 64);
  roadCtx.lineTo(512, 64);
  roadCtx.stroke();

  // If Drive-Thru: Paint "DRIVE-THRU ➔" on Road
  if (hasDriveThru) {
    roadCtx.setLineDash([]);
    roadCtx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    roadCtx.font = 'bold 22px sans-serif';
    roadCtx.textAlign = 'center';
    roadCtx.fillText('★ DRIVE - THRU LANE ➔', 256, 102);
  }

  const roadTex = new THREE.CanvasTexture(roadCanvas);
  roadTex.wrapS = THREE.RepeatWrapping;
  roadTex.repeat.set(3, 1);

  const roadMat = new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.8 });
  const road = new THREE.Mesh(roadGeo, roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0, -halfH - 7.0);
  road.receiveShadow = true;
  envGroup.add(road);

  // 9. DRIVE-THRU FACILITY (For Levels with Drive-Thru enabled)
  let driveThruHatch = null;
  let driveThruSpeaker = null;

  if (hasDriveThru) {
    const dtGroup = new THREE.Group();
    dtGroup.position.set(0, 0, -halfH - 0.28);

    // Striped Awning Canopy over Drive-Thru Window
    const awningCanvas = document.createElement('canvas');
    awningCanvas.width = 128;
    awningCanvas.height = 64;
    const aCtx = awningCanvas.getContext('2d');
    for (let c = 0; c < 8; c++) {
      aCtx.fillStyle = c % 2 === 0 ? '#EF4444' : '#FFFFFF';
      aCtx.fillRect(c * 16, 0, 16, 64);
    }
    const awningTex = new THREE.CanvasTexture(awningCanvas);
    const awningMat = new THREE.MeshStandardMaterial({ map: awningTex, roughness: 0.4 });

    const awning = new THREE.Mesh(softBox(2.4, 0.12, 0.85), awningMat);
    awning.rotation.x = 0.28;
    awning.position.set(0, 1.85, -0.45);
    dtGroup.add(awning);

    // Drive-Thru Sign Banner
    const signBoard = new THREE.Mesh(
      softBox(2.2, 0.35, 0.06),
      new THREE.MeshStandardMaterial({ color: 0xF59E0B, roughness: 0.3 })
    );
    signBoard.position.set(0, 2.12, -0.15);
    dtGroup.add(signBoard);

    // Drive-Thru Service Window Frame
    driveThruHatch = new THREE.Mesh(
      softBox(1.8, 1.0, 0.45),
      new THREE.MeshStandardMaterial({ color: 0x1E293B })
    );
    driveThruHatch.position.set(0, 0.85, 0);
    dtGroup.add(driveThruHatch);

    // Intercom Ordering Microphone / Menu Board Pillar along the Road
    driveThruSpeaker = new THREE.Group();
    driveThruSpeaker.position.set(3.2, 0, -halfH - 3.8);

    const post = new THREE.Mesh(softBox(0.18, 1.5, 0.18), new THREE.MeshStandardMaterial({ color: 0x334155 }));
    post.position.y = 0.75;
    driveThruSpeaker.add(post);

    const menuBoard = new THREE.Mesh(softBox(0.85, 0.65, 0.12), new THREE.MeshStandardMaterial({ color: 0x0F172A }));
    menuBoard.position.set(0, 1.45, 0);
    driveThruSpeaker.add(menuBoard);

    const speakerIcon = new THREE.Mesh(new THREE.CircleGeometry(0.12, 12), new THREE.MeshBasicMaterial({ color: 0xF59E0B }));
    speakerIcon.position.set(0, 1.45, 0.07);
    driveThruSpeaker.add(speakerIcon);

    envGroup.add(driveThruSpeaker);
    envGroup.add(dtGroup);
  }

  return {
    group: envGroup,
    tables,
    pigeons,
    hasDriveThru,
    driveThruHatch,
    driveThruSpeaker,
    driveThruWindowPos: { x: 0, z: -halfH - 5.2 }
  };
}

/**
 * Customer & Drive-Thru Car Lifecycle Manager
 */
export class CustomerManager {
  constructor(scene, envData, selectedLevel) {
    this.scene = scene;
    this.tables = envData.tables || [];
    this.pigeons = envData.pigeons || [];
    this.hasDriveThru = envData.hasDriveThru || false;
    this.driveThruWindowPos = envData.driveThruWindowPos || { x: 0, z: -8 };
    this.selectedLevel = selectedLevel;

    this.customers = [];
    this.cars = [];
    this.particles = [];
    this.orderMap = new Map(); // orderId -> customer / car
  }

  /**
   * Syncs active orders with customers and drive-thru cars
   */
  syncOrders(orders = []) {
    const currentOrderIds = new Set(orders.map(o => o.orderId));

    // Remove customers/cars whose orders expired or were removed
    for (const [orderId, entity] of this.orderMap.entries()) {
      if (!currentOrderIds.has(orderId) && (entity.state === 'seated' || entity.state === 'walking_in' || (entity.isCar && (entity.state === 'waiting' || entity.state === 'approaching')))) {
        // Customer was waiting and order expired
        this.dismissCustomer(entity, false);
        this.orderMap.delete(orderId);
      }
    }

    // Assign / spawn new customer or car for new orders
    orders.forEach((order, idx) => {
      if (!this.orderMap.has(order.orderId)) {
        // Check if we should spawn a Drive-Thru Car or a Dine-in Customer
        const shouldDriveThru = this.hasDriveThru && (idx % 2 === 1 || this.getAvailableTable() === null);

        if (shouldDriveThru && this.cars.length < 2) {
          const car = this.spawnDriveThruCar(order);
          if (car) this.orderMap.set(order.orderId, car);
        } else {
          const table = this.getAvailableTable();
          if (table) {
            const customer = this.spawnDineInCustomer(order, table);
            if (customer) this.orderMap.set(order.orderId, customer);
          }
        }
      } else {
        // Update patience timer on existing bubble only when waiting / seated
        const entity = this.orderMap.get(order.orderId);
        if (entity && entity.mesh && (entity.state === 'seated' || (entity.isCar && entity.state === 'waiting'))) {
          const progress = Math.max(0, order.timeLeft / order.timeTotal);
          const rName = order.name || (order.recipeId === 'cheeseburger' ? 'Cheeseburger' : (order.recipeId === 'burger' ? 'Burger' : 'Salad'));
          if (entity.isCar) {
            updateCarBubble(entity.mesh, order.icon || '🍔', progress, rName);
          } else {
            updateCustomerBubble(entity.mesh, order.icon || '🍔', progress, rName);
          }
        }
      }
    });
  }

  getAvailableTable() {
    return this.tables.find(t => !t.isOccupied) || null;
  }

  spawnDineInCustomer(order, table) {
    table.isOccupied = true;

    const mesh = createCustomerChibi();
    // Entrance point from sidewalk
    const startX = table.x < 0 ? -9.5 : 9.5;
    const startZ = -this.selectedLevel.gridHeight / 2 - 2.2;
    mesh.position.set(startX, 0, startZ);
    mesh.rotation.y = table.x < 0 ? Math.PI / 2 : -Math.PI / 2;
    this.scene.add(mesh);

    const recipeTitle = order.name || (order.recipeId === 'cheeseburger' ? 'Cheeseburger' : (order.recipeId === 'burger' ? 'Burger' : 'Salad'));

    const customer = {
      id: 'cust_' + Math.random().toString(36).substring(2, 7),
      orderId: order.orderId,
      recipeId: order.recipeId,
      recipeName: recipeTitle,
      recipeIcon: order.icon || '🍔',
      table,
      mesh,
      state: 'walking_in', // walking_in | seated | eating | leaving
      isCar: false,
      progress: 0,
      path: [
        { x: startX, z: startZ },
        { x: table.x, z: startZ },
        { x: table.x, z: table.seatPos.z }
      ],
      currentWaypoint: 0,
      walkCycle: 0,
      eatTimer: 0
    };

    table.currentCustomer = customer;
    this.customers.push(customer);
    return customer;
  }

  spawnDriveThruCar(order) {
    const carColor = CAR_COLORS[Math.floor(Math.random() * CAR_COLORS.length)];
    const mesh = createCartoonCar(carColor);
    // Spawns on road to the right
    const startX = 14;
    const roadZ = this.driveThruWindowPos.z;
    mesh.position.set(startX, 0, roadZ);
    mesh.rotation.y = -Math.PI / 2; // Driving to the left towards window
    this.scene.add(mesh);

    const recipeTitle = order.name || (order.recipeId === 'cheeseburger' ? 'Cheeseburger' : (order.recipeId === 'burger' ? 'Burger' : 'Salad'));

    const car = {
      id: 'car_' + Math.random().toString(36).substring(2, 7),
      orderId: order.orderId,
      recipeId: order.recipeId,
      recipeName: recipeTitle,
      recipeIcon: order.icon || '🍔',
      mesh,
      state: 'approaching', // approaching | waiting | served | leaving
      isCar: true,
      targetX: this.driveThruWindowPos.x + (this.cars.length * 3.4),
      roadZ,
      speed: 4.5
    };

    this.cars.push(car);
    return car;
  }

  /**
   * Called when an order is completed at the serving counter
   */
  handleOrderServed(recipeId, orderId = null) {
    // 1. Try to match specific orderId, or find entity with matching recipeId
    let target = null;
    if (orderId && this.orderMap.has(orderId)) {
      target = this.orderMap.get(orderId);
    } else {
      const recipeMatch = (candRecipe) => {
        if (candRecipe === recipeId) return true;
        if ((recipeId === 'burger' && candRecipe === 'cheeseburger') ||
            (recipeId === 'cheeseburger' && candRecipe === 'burger')) return true;
        return false;
      };

      // Prefer seated, then walking_in, then waiting car, then any active customer
      target = this.customers.find(c => recipeMatch(c.recipeId) && c.state === 'seated') ||
               this.customers.find(c => recipeMatch(c.recipeId) && c.state === 'walking_in') ||
               this.cars.find(c => recipeMatch(c.recipeId) && (c.state === 'waiting' || c.state === 'approaching')) ||
               this.customers.find(c => c.state === 'seated' || c.state === 'walking_in') ||
               this.cars.find(c => c.state === 'waiting');
    }

    if (!target) return;

    if (target.isCar) {
      // Drive-Thru served!
      target.state = 'served';
      if (target.mesh.userData.bubbleSprite) target.mesh.userData.bubbleSprite.visible = false;
      if (target.mesh.userData.bubbleGroup) target.mesh.userData.bubbleGroup.visible = false;
      this.spawnCelebrationParticles(target.mesh.position.x, 1.8, target.mesh.position.z);

      // Honk & drive off after 0.8s
      setTimeout(() => {
        target.state = 'leaving';
        target.targetX = -16; // Exit left
      }, 700);

      this.orderMap.delete(target.orderId);
    } else {
      // Dine-in Customer served!
      // If customer was still walking in, immediately seat them nicely at their chair!
      if (target.table) {
        target.mesh.position.set(target.table.seatPos.x, 0.32, target.table.seatPos.z);
        target.mesh.rotation.y = Math.PI + (target.table.type === 'left' ? 0.16 : -0.16);

        // Seated pose: thighs extend forward under table, arms rest on table
        const u = target.mesh.userData;
        if (u.legL) { u.legL.rotation.x = -Math.PI / 2; u.legL.position.y = 0.30; }
        if (u.legR) { u.legR.rotation.x = -Math.PI / 2; u.legR.position.y = 0.30; }
        if (u.armL) { u.armL.rotation.x = -0.45; }
        if (u.armR) { u.armR.rotation.x = -0.45; }
      }

      target.state = 'eating';
      target.eatTimer = 3.2;
      if (target.mesh.userData.bubbleSprite) target.mesh.userData.bubbleSprite.visible = false;
      if (target.mesh.userData.bubbleGroup) target.mesh.userData.bubbleGroup.visible = false;

      // Spawn delicious 3D food on their dining plate
      if (target.table && target.table.foodAnchor) {
        if (target.servedFoodMesh) {
          try { target.table.foodAnchor.remove(target.servedFoodMesh); } catch (e) {}
        }
        const dishMesh = createSimpleFoodMesh(recipeId || target.recipeId);
        target.table.foodAnchor.add(dishMesh);
        target.servedFoodMesh = dishMesh;
      }

      // Sparkle & heart particles
      const px = target.table ? target.table.x : target.mesh.position.x;
      const pz = target.table ? target.table.z : target.mesh.position.z;
      this.spawnCelebrationParticles(px, 1.2, pz);
      this.orderMap.delete(target.orderId);
    }
  }

  dismissCustomer(customer, happy = true) {
    if (customer.state === 'leaving') return;
    customer.state = 'leaving';
    if (customer.mesh.userData.bubbleSprite) customer.mesh.userData.bubbleSprite.visible = false;
    if (customer.mesh.userData.bubbleGroup) customer.mesh.userData.bubbleGroup.visible = false;

    // Reset legs to upright walking pose
    const u = customer.mesh.userData;
    if (u.legL) { u.legL.rotation.x = 0; u.legL.position.y = 0.24; }
    if (u.legR) { u.legR.rotation.x = 0; u.legR.position.y = 0.24; }
    if (u.armL) { u.armL.rotation.x = 0; }
    if (u.armR) { u.armR.rotation.x = 0; }

    // Remove food from table
    if (customer.servedFoodMesh && customer.table?.foodAnchor) {
      customer.table.foodAnchor.remove(customer.servedFoodMesh);
      customer.servedFoodMesh = null;
    }

    // Drop gold coins / tip on table if happy
    if (happy && customer.table) {
      this.spawnTipCoins(customer.table.x, 0.84, customer.table.z);
    }

    // Set exit path
    const exitX = customer.table ? (customer.table.x < 0 ? -12 : 12) : 10;
    const exitZ = -this.selectedLevel.gridHeight / 2 - 2.2;
    customer.path = [
      { x: customer.mesh.position.x, z: customer.mesh.position.z },
      { x: customer.table ? customer.table.x : 0, z: exitZ },
      { x: exitX, z: exitZ }
    ];
    customer.currentWaypoint = 0;

    if (customer.table) {
      customer.table.isOccupied = false;
      customer.table.currentCustomer = null;
    }
  }

  spawnCelebrationParticles(x, y, z) {
    for (let i = 0; i < 6; i++) {
      const isHeart = i % 2 === 0;
      const geo = isHeart ? softBall(0.09, 8, 8) : new THREE.DodecahedronGeometry(0.08, 0);
      const mat = new THREE.MeshBasicMaterial({ color: isHeart ? 0xEF4444 : 0xFACC15 });
      const p = new THREE.Mesh(geo, mat);
      p.position.set(x + (Math.random() - 0.5) * 0.6, y, z + (Math.random() - 0.5) * 0.6);
      this.scene.add(p);
      this.particles.push({
        mesh: p,
        velY: 1.2 + Math.random() * 0.8,
        velX: (Math.random() - 0.5) * 0.6,
        life: 1.2
      });
    }
  }

  spawnTipCoins(x, y, z) {
    for (let c = 0; c < 3; c++) {
      const coin = new THREE.Mesh(
        softRound(0.06, 0.06, 0.02, 12),
        new THREE.MeshStandardMaterial({ color: 0xF59E0B, metalness: 0.8, roughness: 0.2 })
      );
      coin.position.set(x + (c - 1) * 0.08, y, z + 0.12);
      this.scene.add(coin);
      // Remove coins after 4 seconds
      setTimeout(() => {
        try { this.scene.remove(coin); } catch (e) {}
      }, 4000);
    }
  }

  update(delta, time) {
    // 1. UPDATE DINE-IN CUSTOMERS
    for (let i = this.customers.length - 1; i >= 0; i--) {
      const c = this.customers[i];
      const u = c.mesh.userData;

      if (c.state === 'walking_in' || c.state === 'leaving') {
        c.walkCycle += delta * 9;
        const targetWp = c.path[c.currentWaypoint + 1];
        if (targetWp) {
          const dx = targetWp.x - c.mesh.position.x;
          const dz = targetWp.z - c.mesh.position.z;
          const dist = Math.hypot(dx, dz);
          const step = Math.min(dist, delta * 2.4);

          if (dist > 0.08) {
            c.mesh.position.x += (dx / dist) * step;
            c.mesh.position.z += (dz / dist) * step;
            c.mesh.rotation.y = Math.atan2(dx, dz);

            // Natural walking leg and arm swing
            const swing = Math.sin(c.walkCycle) * 0.65;
            if (u.legL) { u.legL.rotation.x = swing; u.legL.position.y = 0.24; }
            if (u.legR) { u.legR.rotation.x = -swing; u.legR.position.y = 0.24; }
            if (u.armL) u.armL.rotation.x = -swing * 0.8;
            if (u.armR) u.armR.rotation.x = swing * 0.8;
            c.mesh.position.y = Math.abs(Math.sin(c.walkCycle)) * 0.04;
          } else {
            c.currentWaypoint++;
            if (c.currentWaypoint >= c.path.length - 1) {
              if (c.state === 'walking_in') {
                // Arrived at table -> Sit down on chair!
                c.state = 'seated';
                // Height sitting on chair cushion
                c.mesh.position.set(c.table.seatPos.x, 0.32, c.table.seatPos.z);
                // Face towards table (negative Z in world) angled slightly into kitchen
                c.mesh.rotation.y = Math.PI + (c.table.type === 'left' ? 0.16 : -0.16);

                // Seated pose: thighs extend forward under table, arms rest on table
                if (u.legL) { u.legL.rotation.x = -Math.PI / 2; u.legL.position.y = 0.30; }
                if (u.legR) { u.legR.rotation.x = -Math.PI / 2; u.legR.position.y = 0.30; }
                if (u.armL) { u.armL.rotation.x = -0.45; }
                if (u.armR) { u.armR.rotation.x = -0.45; }
                if (u.bubbleSprite) u.bubbleSprite.visible = true;
                updateCustomerBubble(c.mesh, c.recipeIcon, 1.0, c.recipeName);
              } else {
                // Leaving complete -> Remove from scene
                this.scene.remove(c.mesh);
                this.customers.splice(i, 1);
                continue;
              }
            }
          }
        }
      } else if (c.state === 'seated') {
        // Idle looking around while waiting for food
        if (u.headGroup) {
          u.headGroup.rotation.y = Math.sin(time * 1.5 + c.walkCycle) * 0.22;
          u.headGroup.rotation.x = Math.sin(time * 2) * 0.05;
        }
      } else if (c.state === 'eating') {
        // Cheerful eating animation: chewing bobs, arms moving to mouth
        c.eatTimer -= delta;
        if (u.headGroup) {
          u.headGroup.rotation.x = -0.15 + Math.abs(Math.sin(time * 8)) * 0.15;
        }
        if (u.armL) {
          u.armL.rotation.x = -0.75 + Math.sin(time * 7) * 0.25;
        }
        if (u.armR) {
          u.armR.rotation.x = -0.55 + Math.cos(time * 7) * 0.20;
        }
        if (c.eatTimer <= 0) {
          // Finished eating -> Leave tip and exit restaurant
          this.dismissCustomer(c, true);
        }
      }
    }

    // 2. UPDATE DRIVE-THRU CARS
    for (let j = this.cars.length - 1; j >= 0; j--) {
      const car = this.cars[j];
      const cm = car.mesh;

      if (car.state === 'approaching') {
        const dx = car.targetX - cm.position.x;
        const dist = Math.abs(dx);
        if (dist > 0.1) {
          cm.position.x -= Math.min(dist, delta * car.speed);
          // Spin wheels
          cm.userData.wheels.forEach(w => { w.rotation.x -= delta * 12; });
        } else {
          // Stopped at Drive-Thru Window!
          car.state = 'waiting';
          if (cm.userData.bubbleSprite) cm.userData.bubbleSprite.visible = true;
          updateCarBubble(cm, car.recipeIcon, 1.0, car.recipeName);
        }
      } else if (car.state === 'waiting') {
        // Subtle engine idle shake
        cm.position.y = Math.sin(time * 18) * 0.008;
      } else if (car.state === 'leaving') {
        cm.position.x -= delta * 6.5; // Accelerate away
        cm.userData.wheels.forEach(w => { w.rotation.x -= delta * 20; });
        if (cm.position.x < -18) {
          // Exited screen -> Remove
          this.scene.remove(cm);
          this.cars.splice(j, 1);
        }
      }
    }

    // 3. ANIMATE PIGEONS (Waddling & Pecking on Sidewalk)
    this.pigeons.forEach(p => {
      p.peckPhase += delta * 3.5;
      p.group.rotation.x = Math.max(0, Math.sin(p.peckPhase)) * 0.45; // Peck ground
      if (Math.sin(p.peckPhase * 0.5) > 0.8) {
        p.group.rotation.y += (Math.random() - 0.5) * 0.2;
      }
    });

    // 4. ANIMATE CELEBRATION PARTICLES
    for (let pIdx = this.particles.length - 1; pIdx >= 0; pIdx--) {
      const part = this.particles[pIdx];
      part.life -= delta;
      part.mesh.position.y += part.velY * delta;
      part.mesh.position.x += part.velX * delta;
      part.mesh.scale.multiplyScalar(0.97);

      if (part.life <= 0) {
        if (part.mesh.geometry) part.mesh.geometry.dispose();
        if (part.mesh.material) part.mesh.material.dispose();
        this.scene.remove(part.mesh);
        this.particles.splice(pIdx, 1);
      }
    }
  }

  dispose() {
    const cleanMesh = (mesh) => {
      if (!mesh) return;
      mesh.traverse(child => {
        if (child.isMesh) {
          if (child.geometry) child.geometry.dispose();
          if (child.material) {
            if (Array.isArray(child.material)) child.material.forEach(m => m.dispose());
            else child.material.dispose();
          }
        }
      });
      mesh.removeFromParent(); // food hangs on its table, not on the scene
    };

    this.customers.forEach(c => cleanMesh(c.mesh));
    this.cars.forEach(car => cleanMesh(car.mesh));
    this.particles.forEach(p => cleanMesh(p.mesh));
    this.tables.forEach(t => {
      if (t.foodAnchor) {
        while (t.foodAnchor.children.length > 0) {
          cleanMesh(t.foodAnchor.children[0]);
        }
      }
      t.isOccupied = false;
      t.currentCustomer = null;
    });
    this.customers = [];
    this.cars = [];
    this.particles = [];
  }
}

function updateCarBubble(carMesh, iconText = '🍔', progress = 1.0, recipeName = '') {
  const u = carMesh.userData;
  if (!u || !u.bubbleCtx) return;
  const ctx = u.bubbleCtx;
  ctx.clearRect(0, 0, 256, 256);

  // 1. Comic Bubble Body with Drop Shadow
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 4;

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(16, 14, 224, 168, 32);
  ctx.fill();

  // Pointer tail pointing to car roof
  ctx.beginPath();
  ctx.moveTo(110, 182);
  ctx.lineTo(128, 222);
  ctx.lineTo(146, 182);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Dark comic outline
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(16, 14, 224, 168, 32);
  ctx.stroke();

  // Tail outline
  ctx.beginPath();
  ctx.moveTo(108, 181);
  ctx.lineTo(128, 222);
  ctx.lineTo(148, 181);
  ctx.stroke();

  // Clean seam
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(112, 178, 32, 8);

  // 2. Recipe Icon
  ctx.font = '64px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(iconText, 128, 72);

  // 3. Recipe Title
  if (recipeName) {
    ctx.font = 'bold 20px "Outfit", "Inter", sans-serif';
    ctx.fillStyle = '#0F172A';
    ctx.fillText(recipeName.toUpperCase(), 128, 128);
  }

  // 4. Patience Bar Background
  const barY = recipeName ? 148 : 138;
  ctx.fillStyle = '#E2E8F0';
  ctx.beginPath();
  ctx.roundRect(32, barY, 192, 16, 8);
  ctx.fill();

  // 5. Patience Bar Fill
  const barWidth = Math.max(0, Math.min(192, 192 * progress));
  const barColor = progress > 0.5 ? '#10B981' : (progress > 0.25 ? '#F59E0B' : '#EF4444');
  ctx.fillStyle = barColor;
  ctx.beginPath();
  ctx.roundRect(32, barY, barWidth, 16, 8);
  ctx.fill();

  if (barWidth > 12) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.fillRect(36, barY + 2, barWidth - 8, 4);
  }

  u.bubbleTex.needsUpdate = true;
  if (u.bubbleSprite) u.bubbleSprite.visible = true;
}

/**
 * Creates mini 3D food item to place on customer's dining table when served
 */
function createSimpleFoodMesh(recipeId = 'burger') {
  const group = new THREE.Group();
  if (recipeId === 'salad') {
    const bowl = new THREE.Mesh(softRound(0.18, 0.12, 0.08, 12), new THREE.MeshStandardMaterial({ color: 0xFFFFFF }));
    group.add(bowl);
    const leaves = new THREE.Mesh(softBall(0.14, 8, 8), new THREE.MeshStandardMaterial({ color: 0x22C55E }));
    leaves.scale.set(1, 0.6, 1);
    leaves.position.y = 0.06;
    group.add(leaves);
    const tom = new THREE.Mesh(softBall(0.04, 6, 6), new THREE.MeshStandardMaterial({ color: 0xEF4444 }));
    tom.position.set(0.05, 0.10, 0.04);
    group.add(tom);
  } else {
    // Burger
    const bunB = new THREE.Mesh(softRound(0.16, 0.16, 0.04, 12), new THREE.MeshStandardMaterial({ color: 0xF59E0B }));
    group.add(bunB);
    const patty = new THREE.Mesh(softRound(0.15, 0.15, 0.04, 12), new THREE.MeshStandardMaterial({ color: 0x78350F }));
    patty.position.y = 0.04;
    group.add(patty);
    if (recipeId === 'cheeseburger') {
      const cheese = new THREE.Mesh(softBox(0.24, 0.015, 0.24), new THREE.MeshStandardMaterial({ color: 0xFACC15 }));
      cheese.position.y = 0.065;
      cheese.rotation.y = 0.4;
      group.add(cheese);
    }
    const bunT = new THREE.Mesh(softBall(0.16, 12, 8), new THREE.MeshStandardMaterial({ color: 0xF59E0B }));
    bunT.scale.set(1, 0.65, 1);
    bunT.position.y = 0.10;
    group.add(bunT);
  }
  return group;
}
