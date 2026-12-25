import * as THREE from 'three';
import { softBox, softCylinder, limb, knitGrain, weaveGrain, strandGrain, glowSpot } from '../utils/shapes3D.js';

// Procedural textures for Toy Story costumes
function createWoodyPlaidTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#FFD200';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#D32F2F';
  ctx.lineWidth = 3;
  for (let x = 0; x <= 128; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 128);
    ctx.stroke();
  }
  for (let y = 0; y <= 128; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(128, y);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 3);
  return tex;
}

function createCowPrintTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#18181B';
  const drawSpot = (cx, cy, rx, ry, rot) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(rx * 0.4, ry * 0.4, rx * 0.5, ry * 0.6, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  drawSpot(45, 55, 26, 18, 0.3);
  drawSpot(165, 45, 34, 22, -0.4);
  drawSpot(100, 135, 28, 20, 0.8);
  drawSpot(210, 140, 22, 16, 0.1);
  drawSpot(50, 210, 32, 22, -0.2);
  drawSpot(175, 215, 30, 19, 0.5);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.5, 1.5);
  return tex;
}

function createBuzzWingTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, 128, 64);
  ctx.fillStyle = '#DC2626';
  for (let x = -64; x < 200; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 24, 0);
    ctx.lineTo(x + 4, 64);
    ctx.lineTo(x - 20, 64);
    ctx.closePath();
    ctx.fill();
  }
  return new THREE.CanvasTexture(canvas);
}

// Procedural texture for Southeast Asian Batik Shirt
function createBatikTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  // Deep heritage indigo/navy base
  ctx.fillStyle = '#1B314B';
  ctx.fillRect(0, 0, 256, 256);

  // Traditional Batik motif: Kawung / floral medallions in gold, cream & ochre
  const drawMedallion = (cx, cy, r) => {
    ctx.save();
    ctx.translate(cx, cy);
    // Center circle
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2);
    ctx.fillStyle = '#C5A059';
    ctx.fill();

    // 4 intersecting petals (classic Kawung motif)
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.ellipse(r * 0.55, 0, r * 0.35, r * 0.18, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#E8D28A';
      ctx.fill();
      ctx.strokeStyle = '#996515';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    ctx.restore();
  };

  for (let x = 32; x <= 256; x += 64) {
    for (let y = 32; y <= 256; y += 64) {
      drawMedallion(x, y, 22);
    }
  }

  // Cross floral diamonds in between
  ctx.fillStyle = '#E8D28A';
  for (let x = 0; x <= 256; x += 64) {
    for (let y = 0; y <= 256; y += 64) {
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

// Procedural texture for Modern Local Streetwear Graphic Tee
function createStreetwearTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#222222'; // Premium washed black
  ctx.fillRect(0, 0, 256, 256);

  // Minimalist typography & logo badge
  ctx.fillStyle = '#FAFAFA';
  ctx.fillRect(68, 88, 120, 36);
  ctx.fillStyle = '#111111';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('LOVI STUDIO', 128, 106);

  // Subtle accent line
  ctx.strokeStyle = '#EF4444';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(68, 128);
  ctx.lineTo(188, 128);
  ctx.stroke();

  return new THREE.CanvasTexture(canvas);
}

/**
 * Creates a charming, stylized chibi cartoon character in Three.js
 * Proportions: Cute rounded head with soft cheeks, expressive face, sculpted stylized hair,
 * cozy knitwear/hoodie body, and little animated feet and hands.
 */
export function buildChibiCharacter(avatarProps = {}, options = {}) {
  const {
    skin = '#F3CFB6',
    hairStyle = 'wavy',
    hairColor = '#3E2723',
    outfit = 'sweater',
    outfitColor = '#A8B9A0',
    accessory = 'blush',
    expression = 'smile',
  } = avatarProps;

  const characterGroup = new THREE.Group();

  // Color parsers
  const skinColor = new THREE.Color(skin);
  const hairColorVal = new THREE.Color(hairColor);
  const outfitColorVal = new THREE.Color(outfitColor);
  const darkDetailColor = new THREE.Color('#292E28');

  // High-fidelity materials with physical light response and soft cartoon sheen
  const skinMat = new THREE.MeshPhysicalMaterial({
    color: skinColor,
    roughness: 0.58,
    // A little self-light in the skin's own colour keeps it warm instead of muddy under tone mapping
    emissive: skinColor,
    emissiveIntensity: 0.12,
    // Warm light round the edges, the way thin skin glows
    sheen: 0.7, sheenRoughness: 0.45, sheenColor: skinColor.clone().lerp(new THREE.Color('#FF8E6B'), 0.45),
  });

  const hairMat = new THREE.MeshPhysicalMaterial({
    color: hairColorVal,
    roughness: 0.56,
    bumpMap: strandGrain(), bumpScale: 1.6,
    sheen: 0.6, sheenRoughness: 0.35, sheenColor: hairColorVal.clone().lerp(new THREE.Color('#FFD9B0'), 0.35),
  });

  const isKnit = ['sweater', 'hoodie', 'cardigan'].includes(outfit);
  const outfitMat = new THREE.MeshPhysicalMaterial({
    color: outfitColorVal,
    roughness: 0.86,
    bumpMap: isKnit ? knitGrain() : weaveGrain(), bumpScale: isKnit ? 1.5 : 0.5,
    sheen: 0.8, sheenRoughness: 0.6, sheenColor: outfitColorVal.clone().lerp(new THREE.Color('#FFFFFF'), 0.4),
  });

  // Custom Toy Story torso & arm materials
  let customTorsoMat = outfitMat;
  let customArmMat = outfitMat;

  if (outfit === 'woody') {
    const woodyTex = createWoodyPlaidTexture();
    customTorsoMat = new THREE.MeshStandardMaterial({
      map: woodyTex,
      roughness: 0.65,
      metalness: 0.04
    });
    customArmMat = customTorsoMat;
  } else if (outfit === 'buzz') {
    customTorsoMat = new THREE.MeshStandardMaterial({
      color: 0xF8FAFC,
      roughness: 0.28,
      metalness: 0.12
    });
    customArmMat = customTorsoMat;
  } else if (outfit === 'jessie') {
    customTorsoMat = new THREE.MeshStandardMaterial({
      color: 0xFFFFFF,
      roughness: 0.55,
      metalness: 0.04
    });
    customArmMat = customTorsoMat;
  } else if (outfit === 'alien') {
    customTorsoMat = new THREE.MeshStandardMaterial({
      color: 0x1B6AC9,
      roughness: 0.48,
      metalness: 0.05
    });
    customArmMat = customTorsoMat;
  } else if (outfit === 'uncle') {
    // Asian Uncle: White ribbed pagoda singlet
    customTorsoMat = new THREE.MeshStandardMaterial({
      color: 0xF8F7F4,
      roughness: 0.75,
      metalness: 0.02
    });
    // Singlet is sleeveless, so arms are skin!
    customArmMat = skinMat;
  } else if (outfit === 'batik') {
    // Southeast Asian Heritage Batik Shirt
    const batikTex = createBatikTexture();
    customTorsoMat = new THREE.MeshStandardMaterial({
      map: batikTex,
      roughness: 0.62,
      metalness: 0.05
    });
    customArmMat = customTorsoMat;
  } else if (outfit === 'oversized_tee') {
    // Modern Urban Asian Streetwear Graphic Tee
    const streetTex = createStreetwearTexture();
    streetTex.wrapS = THREE.RepeatWrapping;
    streetTex.offset.x = 0.5; // the print belongs on the chest
    customTorsoMat = new THREE.MeshStandardMaterial({
      map: streetTex,
      roughness: 0.75,
      metalness: 0.02
    });
    customArmMat = new THREE.MeshStandardMaterial({
      color: 0x222222,
      roughness: 0.75
    });
  } else if (outfit === 'linen') {
    // Cozy Asian Cafe Breezy Linen Shirt
    customTorsoMat = new THREE.MeshStandardMaterial({
      color: 0xE8E2D5,
      roughness: 0.82,
      metalness: 0.01
    });
    customArmMat = customTorsoMat;
  } else if (outfit === 'polo_uncle') {
    // Smart Casual / Neighborhood Polo
    customTorsoMat = new THREE.MeshStandardMaterial({
      color: outfitColorVal,
      roughness: 0.65,
      metalness: 0.02
    });
    customArmMat = customTorsoMat;
  } else if (outfit === 'cheongsam') {
    // Modern Cheongsam / Qipao Dress
    customTorsoMat = new THREE.MeshStandardMaterial({
      color: 0xB91C1C, // Rich Imperial Red
      roughness: 0.35, // Silk sheen
      metalness: 0.08
    });
    customArmMat = skinMat; // Sleeveless or capped
  }

  const pantsMat = new THREE.MeshStandardMaterial({
    color: outfit === 'woody' || outfit === 'jessie'
      ? new THREE.Color('#1D4ED8') // Denim Blue Jeans
      : outfit === 'buzz'
      ? new THREE.Color('#FFFFFF') // Space Ranger White Pants
      : outfit === 'alien'
      ? new THREE.Color('#1B6AC9') // Royal Blue Jumpsuit
      : outfit === 'uncle'
      ? new THREE.Color('#4D5C48') // Vintage Asian Uncle Khaki/Olive Bermuda Shorts
      : outfit === 'batik'
      ? new THREE.Color('#1E293B') // Smart Navy/Charcoal Chinos
      : outfit === 'oversized_tee'
      ? new THREE.Color('#334155') // Relaxed Streetwear Cargo Pants
      : outfit === 'linen'
      ? new THREE.Color('#D6CEBE') // Relaxed Oatmeal Linen Trousers
      : outfit === 'cheongsam'
      ? new THREE.Color('#991B1B') // Matching silk skirt
      : new THREE.Color('#3A423D'),
    roughness: 0.72,
    metalness: 0.02,
  });

  const shoesMat = new THREE.MeshStandardMaterial({
    color: outfit === 'woody' || outfit === 'jessie'
      ? new THREE.Color('#78350F') // Western Cowboy Leather Boots
      : outfit === 'buzz'
      ? new THREE.Color('#55C335') // Lime Green / White Space Boots
      : outfit === 'alien'
      ? new THREE.Color('#0D2B60') // Dark Space Boots
      : outfit === 'uncle'
      ? new THREE.Color('#2563EB') // Iconic Blue & White Flip-Flop Slippers
      : outfit === 'batik'
      ? new THREE.Color('#451A03') // Polished Brown Loafers
      : outfit === 'oversized_tee'
      ? new THREE.Color('#FFFFFF') // Retro Streetwear Sneakers
      : outfit === 'cheongsam'
      ? new THREE.Color('#7F1D1D') // Classic Silk Slippers
      : new THREE.Color('#38302A'),
    roughness: 0.5,
    metalness: 0.05,
  });

  // ===================
  // 1. HEAD & FACE
  // ===================
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.25, 0);

  // Soft chibi head (smooth high-definition sphere with cute chubby cheeks)
  const headGeo = new THREE.SphereGeometry(0.42, 40, 32);
  const headMesh = new THREE.Mesh(headGeo, skinMat);
  headMesh.scale.set(1.04, 0.98, 1.0);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headGroup.add(headMesh);

  // Cute Little Ears
  const earGeo = new THREE.SphereGeometry(0.09, 20, 20);
  const leftEar = new THREE.Mesh(earGeo, skinMat);
  leftEar.scale.set(0.6, 1.0, 0.8);
  leftEar.position.set(-0.43, 0.0, 0.0);
  leftEar.castShadow = true;
  leftEar.receiveShadow = true;
  headGroup.add(leftEar);

  const rightEar = new THREE.Mesh(earGeo, skinMat);
  rightEar.scale.set(0.6, 1.0, 0.8);
  rightEar.position.set(0.43, 0.0, 0.0);
  rightEar.castShadow = true;
  rightEar.receiveShadow = true;
  headGroup.add(rightEar);

  // Rosy Soft Cheeks with warm ambient flush
  {
    const strongBlush = accessory === 'blush' || expression === 'joyful';
    const blushMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#F0776B'),
      map: glowSpot(),
      transparent: true,
      opacity: strongBlush ? 0.62 : 0.34,
      depthWrite: false,
    });
    // Patches of the cheek itself, so the colour follows the face
    for (const side of [-1, 1]) {
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.4235, 14, 12, Math.PI / 2 + side * 0.63 - 0.3, 0.6, Math.PI / 2 - 0.02, 0.44), blushMat);
      cheek.scale.copy(headMesh.scale);
      headGroup.add(cheek);
    }
  }

  // High-Definition Expressive Cartoon Eyes with Glossy Depth & Dual Catchlights
  const eyeGroup = new THREE.Group();
  const eyeOuterMat = new THREE.MeshStandardMaterial({
    color: 0x1A1514,
    roughness: 0.12,
    metalness: 0.05,
  });
  const irisMat = new THREE.MeshStandardMaterial({
    color: 0x3E291D,
    roughness: 0.22,
    metalness: 0.02,
  });
  const catchlightPrimaryMat = new THREE.MeshBasicMaterial({ color: 0xFFFFFF });
  const catchlightSecondaryMat = new THREE.MeshBasicMaterial({
    color: 0xFFF7EB,
    transparent: true,
    opacity: 0.8,
  });
  const eyeLineMat = new THREE.MeshStandardMaterial({
    color: 0x221B18,
    roughness: 0.25,
  });

  let eyeLGroup = null;
  let eyeRGroup = null;
  let closedEyeL = null;
  let closedEyeR = null;

  if (expression === 'wink') {
    // Left eye open with layered depth & sparkle
    eyeLGroup = new THREE.Group();
    eyeLGroup.position.set(-0.14, 0.03, 0.415);

    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.05, 20, 20), eyeOuterMat);
    eyeL.scale.set(1.0, 1.25, 0.42);
    eyeLGroup.add(eyeL);

    const irisL = new THREE.Mesh(new THREE.SphereGeometry(0.042, 16, 16), irisMat);
    irisL.scale.set(0.9, 1.15, 0.32);
    irisL.position.set(0, -0.005, 0.016);
    eyeLGroup.add(irisL);

    const hlL1 = new THREE.Mesh(new THREE.SphereGeometry(0.017, 12, 12), catchlightPrimaryMat);
    hlL1.position.set(0.016, 0.024, 0.027);
    eyeLGroup.add(hlL1);

    const hlL2 = new THREE.Mesh(new THREE.SphereGeometry(0.009, 10, 10), catchlightSecondaryMat);
    hlL2.position.set(-0.016, -0.022, 0.027);
    eyeLGroup.add(hlL2);

    eyeGroup.add(eyeLGroup);

    // Left closed eye arc during blink
    const curveBlinkL = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-0.19, 0.035, 0.422),
      new THREE.Vector3(-0.14, 0.005, 0.422),
      new THREE.Vector3(-0.09, 0.035, 0.422)
    );
    closedEyeL = new THREE.Mesh(new THREE.TubeGeometry(curveBlinkL, 16, 0.012, 8, false), eyeLineMat);
    closedEyeL.visible = false;
    eyeGroup.add(closedEyeL);

    // Right eye playful wink arc
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0.09, 0.01, 0.422),
      new THREE.Vector3(0.14, 0.065, 0.422),
      new THREE.Vector3(0.19, 0.01, 0.422)
    );
    const tubeGeo = new THREE.TubeGeometry(curve, 16, 0.013, 8, false);
    const eyeR = new THREE.Mesh(tubeGeo, eyeLineMat);
    eyeGroup.add(eyeR);
  } else if (expression === 'sleep') {
    // Both eyes sweet sleepy closed curves
    const curveL = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-0.19, 0.04, 0.42),
      new THREE.Vector3(-0.14, -0.012, 0.42),
      new THREE.Vector3(-0.09, 0.04, 0.42)
    );
    const eyeL = new THREE.Mesh(new THREE.TubeGeometry(curveL, 16, 0.013, 8, false), eyeLineMat);
    eyeGroup.add(eyeL);

    const curveR = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0.09, 0.04, 0.42),
      new THREE.Vector3(0.14, -0.012, 0.42),
      new THREE.Vector3(0.19, 0.04, 0.42)
    );
    const eyeR = new THREE.Mesh(new THREE.TubeGeometry(curveR, 16, 0.013, 8, false), eyeLineMat);
    eyeGroup.add(eyeR);
  } else {
    // Normal / Joyful / Smile - Dual Glossy Eyes with Catchlights & Dynamic Blinking Eyelids
    eyeLGroup = new THREE.Group();
    eyeLGroup.position.set(-0.14, 0.03, 0.415);

    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.05, 20, 20), eyeOuterMat);
    eyeL.scale.set(1.0, 1.25, 0.42);
    eyeLGroup.add(eyeL);

    const irisL = new THREE.Mesh(new THREE.SphereGeometry(0.042, 16, 16), irisMat);
    irisL.scale.set(0.9, 1.15, 0.32);
    irisL.position.set(0, -0.005, 0.016);
    eyeLGroup.add(irisL);

    const hlL1 = new THREE.Mesh(new THREE.SphereGeometry(0.017, 12, 12), catchlightPrimaryMat);
    hlL1.position.set(0.016, 0.024, 0.027);
    eyeLGroup.add(hlL1);

    const hlL2 = new THREE.Mesh(new THREE.SphereGeometry(0.009, 10, 10), catchlightSecondaryMat);
    hlL2.position.set(-0.016, -0.022, 0.027);
    eyeLGroup.add(hlL2);

    eyeGroup.add(eyeLGroup);

    eyeRGroup = new THREE.Group();
    eyeRGroup.position.set(0.14, 0.03, 0.415);

    const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.05, 20, 20), eyeOuterMat);
    eyeR.scale.set(1.0, 1.25, 0.42);
    eyeRGroup.add(eyeR);

    const irisR = new THREE.Mesh(new THREE.SphereGeometry(0.042, 16, 16), irisMat);
    irisR.scale.set(0.9, 1.15, 0.32);
    irisR.position.set(0, -0.005, 0.016);
    eyeRGroup.add(irisR);

    const hlR1 = new THREE.Mesh(new THREE.SphereGeometry(0.017, 12, 12), catchlightPrimaryMat);
    hlR1.position.set(0.016, 0.024, 0.027);
    eyeRGroup.add(hlR1);

    const hlR2 = new THREE.Mesh(new THREE.SphereGeometry(0.009, 10, 10), catchlightSecondaryMat);
    hlR2.position.set(-0.016, -0.022, 0.027);
    eyeRGroup.add(hlR2);

    eyeGroup.add(eyeRGroup);

    // Left closed eye arc during blink
    const curveBlinkL = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-0.19, 0.035, 0.422),
      new THREE.Vector3(-0.14, 0.005, 0.422),
      new THREE.Vector3(-0.09, 0.035, 0.422)
    );
    closedEyeL = new THREE.Mesh(new THREE.TubeGeometry(curveBlinkL, 16, 0.012, 8, false), eyeLineMat);
    closedEyeL.visible = false;
    eyeGroup.add(closedEyeL);

    // Right closed eye arc during blink
    const curveBlinkR = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0.09, 0.035, 0.422),
      new THREE.Vector3(0.14, 0.005, 0.422),
      new THREE.Vector3(0.19, 0.035, 0.422)
    );
    closedEyeR = new THREE.Mesh(new THREE.TubeGeometry(curveBlinkR, 16, 0.012, 8, false), eyeLineMat);
    closedEyeR.visible = false;
    eyeGroup.add(closedEyeR);
  }

  // Soft curved expressive eyebrows
  const browMat = new THREE.MeshStandardMaterial({ color: hairColorVal, roughness: 0.4 });
  const surface = (yaw, up, lift = 0) => [Math.sin(yaw) * Math.cos(up) * (0.436 + lift), Math.sin(up) * (0.412 + lift), Math.cos(yaw) * Math.cos(up) * (0.42 + lift)];
  for (const side of [-1, 1]) {
    const lifted = expression === 'joyful' ? 0.03 : 0;
    eyeGroup.add(new THREE.Mesh(limb([surface(side * 0.23, 0.335 + lifted, 0.006), surface(side * 0.35, 0.375 + lifted, 0.008), surface(side * 0.47, 0.325 + lifted, 0.006)], (t) => 0.0125 - 0.005 * t, { steps: 16, sides: 8 }), browMat));
  }

  // Natural 3D Blinking Controller with random intervals and organic double-blinks
  let nextBlinkTime = 1.0 + Math.random() * 2.5;
  let isBlinking = false;
  let blinkStartTime = 0;
  let isDoubleBlink = false;

  const updateBlink = (currentTime) => {
    if (expression === 'sleep') return;
    if (typeof currentTime !== 'number') return;

    if (!isBlinking && currentTime >= nextBlinkTime) {
      isBlinking = true;
      blinkStartTime = currentTime;
    }

    if (isBlinking) {
      const elapsed = currentTime - blinkStartTime;
      const duration = 0.15; // 150ms blink duration
      if (elapsed < duration) {
        const p = elapsed / duration;
        // Smooth sine wave squash: 1.0 -> 0.05 -> 1.0
        const scale = 0.525 - 0.475 * Math.cos(p * Math.PI * 2);
        const clampedScale = Math.max(0.05, Math.min(1.0, scale));

        if (eyeLGroup) eyeLGroup.scale.y = clampedScale;
        if (eyeRGroup) eyeRGroup.scale.y = clampedScale;

        const isClosed = clampedScale < 0.28;
        if (closedEyeL) closedEyeL.visible = isClosed;
        if (closedEyeR) closedEyeR.visible = isClosed;
        if (eyeLGroup) eyeLGroup.visible = !isClosed;
        if (eyeRGroup) eyeRGroup.visible = !isClosed;

      } else {
        // Reset to fully open
        isBlinking = false;
        if (eyeLGroup) {
          eyeLGroup.scale.y = 1.0;
          eyeLGroup.visible = true;
        }
        if (eyeRGroup) {
          eyeRGroup.scale.y = 1.0;
          eyeRGroup.visible = true;
        }
        if (closedEyeL) closedEyeL.visible = false;
        if (closedEyeR) closedEyeR.visible = false;

        // 25% chance of realistic double-blink
        if (!isDoubleBlink && Math.random() < 0.25) {
          isDoubleBlink = true;
          nextBlinkTime = currentTime + 0.12;
        } else {
          isDoubleBlink = false;
          nextBlinkTime = currentTime + 2.5 + Math.random() * 3.5;
        }
      }
    }
  };

  // Sweet Smile (Silky smooth curved tube)
  const smileCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-0.065, -0.09, 0.418),
    new THREE.Vector3(0, expression === 'joyful' ? -0.155 : -0.12, 0.426),
    new THREE.Vector3(0.065, -0.09, 0.418)
  );
  const mouthMesh = new THREE.Mesh(limb(smileCurve.getPoints(4).map(v => v.toArray()), 0.0125, { steps: 14, sides: 8 }), eyeLineMat);
  eyeGroup.add(mouthMesh);

  // Asian Uncle Mustache accessory or when outfit === 'uncle'
  if (accessory === 'mustache' || accessory === 'uncle_mustache' || outfit === 'uncle') {
    const mustacheMat = new THREE.MeshStandardMaterial({
      color: 0x221B18,
      roughness: 0.75
    });
    const mustacheL = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.11, 12), mustacheMat);
    mustacheL.rotation.z = Math.PI / 2.3;
    mustacheL.position.set(-0.055, -0.062, 0.428);
    headGroup.add(mustacheL);

    const mustacheR = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.11, 12), mustacheMat);
    mustacheR.rotation.z = -Math.PI / 2.3;
    mustacheR.position.set(0.055, -0.062, 0.428);
    headGroup.add(mustacheR);
  }

  headGroup.add(eyeGroup);

  // ===================
  // 2. STYLIZED HAIR (Crown & Back only, face 100% open)
  // ===================
  const hairGroup = new THREE.Group();

  // Crown & Back Skull Cap - covers the top and back, tilted backwards
  const crownGeo = new THREE.SphereGeometry(0.445, 40, 22, 0, Math.PI * 2, 0, Math.PI * 0.52);
  const hairCap = new THREE.Mesh(crownGeo, hairMat);
  hairCap.position.set(0, 0.08, -0.06);
  hairCap.rotation.x = -0.52; // Tilted back so hairline rests high on forehead
  hairCap.castShadow = true;
  hairGroup.add(hairCap);

  // Back-of-head full volume
  const backHeadGeo = new THREE.SphereGeometry(0.41, 24, 16);
  const backHead = new THREE.Mesh(backHeadGeo, hairMat);
  backHead.scale.set(1.02, 0.95, 0.95);
  backHead.position.set(0, 0.02, -0.14);
  backHead.castShadow = true;
  hairGroup.add(backHead);

  // A lock of hair lying on the head, from points given as [yaw, height angle, lift] or plain [x, y, z] made with at()
  const at = (x, y, z) => ({ xyz: [x, y, z] });
  const lock = (path, thick, { flat = 0.55, tip = 0.15 } = {}) => {
    const geo = limb(path.map(q => (q.xyz ? q.xyz : surface(...q))), (t) => thick * (0.62 + 0.38 * Math.sin(Math.min(1, t * 1.6) * Math.PI / 2)) * (1 - (1 - tip) * Math.max(0, (t - 0.45) / 0.55) ** 1.7), { flat, center: [0, 0, -0.04] });
    const mesh = new THREE.Mesh(geo, hairMat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    hairGroup.add(mesh);
  };

  // Hair in front of the ears
  if (hairStyle !== 'buzz') for (const side of [-1, 1]) lock([[side * 1.3, 0.62, 0.012], [side * 1.38, 0.3, 0.016], [side * 1.36, -0.02, 0.006]], 0.055);

  // Fringe: locks that fall from the crown and stop above the brows
  const addFringe = (count, spread, { sweep = 0.16, end = 0.44, thick = 0.105 } = {}) => {
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0 : (i / (count - 1)) * 2 - 1; // -1..1
      const yaw = t * spread;
      lock([[yaw * 0.5, 1.2, 0.035], [yaw * 0.85, 0.92, 0.055], [yaw, 0.66, 0.045], [yaw + sweep, end + Math.abs(Math.sin(i * 2.3)) * 0.05, 0.016]], thick);
    }
  };
  // Hair hanging down the sides and back
  const addCurtain = (count, from, length, { thick = 0.105, wave = 0, flare = 0 } = {}) => {
    for (let i = 0; i < count; i++) {
      const yaw = from + (i / (count - 1)) * (Math.PI * 2 - 2 * from);
      const sway = wave * (i % 2 ? 1 : -1);
      const ring = (radius, y, twist) => at(Math.sin(yaw + twist) * radius, y, Math.cos(yaw + twist) * radius - 0.05);
      lock([[yaw, 0.75, 0.02], [yaw, 0.25, 0.045], ring(0.455, -length * 0.35, sway), ring(0.43 + flare * 0.5, -length * 0.72, -sway), ring(0.37 + flare, -length, sway * 0.6)], thick, { tip: 0.3 });
    }
  };
  const SPECIAL_HAIR = ['wavy', 'bob', 'topbun', 'bangs', 'curly', 'buzz', 'sidepart', 'messy', 'undercut', 'curls_fade', 'manbun', 'ponytail'];
  if (hairStyle === 'short' || !SPECIAL_HAIR.includes(hairStyle)) {
    addFringe(6, 0.95);
  } else if (hairStyle === 'bob' || hairStyle === 'bangs') {
    addFringe(8, 0.98, { sweep: 0, end: 0.4, thick: 0.085 });
  } else if (['ponytail', 'topbun', 'manbun', 'wavy'].includes(hairStyle)) {
    addFringe(5, 0.85, { sweep: 0.22, end: 0.47 });
  }

  if (hairStyle === 'wavy') {
    addCurtain(13, 1.62, 0.56, { wave: 0.1, flare: 0.03 });
  } else if (hairStyle === 'bob') {
    addCurtain(13, 1.42, 0.3, { flare: -0.03, thick: 0.11 });
  } else if (hairStyle === 'topbun') {
    // Cute top bun on the crown
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 16), hairMat);
    bun.position.set(0, 0.54, -0.08);
    bun.scale.set(1.15, 0.9, 1.15);
    bun.castShadow = true;
    hairGroup.add(bun);

    // Bun tie band
    const tie = new THREE.Mesh(
      new THREE.TorusGeometry(0.16, 0.03, 8, 16),
      new THREE.MeshStandardMaterial({ color: outfitColorVal })
    );
    tie.rotation.x = Math.PI / 2;
    tie.position.set(0, 0.44, -0.08);
    hairGroup.add(tie);
  } else if (hairStyle === 'bangs') {
    addCurtain(11, 1.7, 0.46);
    for (const side of [-1, 1]) lock([[side * 1.1, 0.7, 0.03], [side * 1.2, 0.3, 0.035], [side * 1.18, -0.12, 0.012]], 0.06);
  } else if (hairStyle === 'curly') {
    // Cute curls surrounding the crown and sides, keeping face open
    for (let i = 0; i < 11; i++) {
      const curl = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 12), hairMat);
      const angle = (i / 11) * Math.PI * 1.6 + 0.6;
      curl.position.set(Math.cos(angle) * 0.38, 0.24 + Math.sin(angle) * 0.16, -0.15 + Math.sin(angle) * 0.25);
      hairGroup.add(curl);
    }
    // Crown volume puffs
    const puff1 = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), hairMat);
    puff1.position.set(-0.12, 0.44, -0.05);
    hairGroup.add(puff1);

    const puff2 = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), hairMat);
    puff2.position.set(0.12, 0.44, -0.05);
    hairGroup.add(puff2);
  } else if (hairStyle === 'buzz') {
    // Clean Men's Buzz Cut / High Fade: close-cropped skull cap, zero bangs
    const buzzGeo = new THREE.SphereGeometry(0.428, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.48);
    const buzzMesh = new THREE.Mesh(buzzGeo, hairMat);
    buzzMesh.position.set(0, 0.06, -0.05);
    buzzMesh.rotation.x = -0.45;
    buzzMesh.castShadow = true;
    hairGroup.add(buzzMesh);
  } else if (hairStyle === 'sidepart') {
    // Everything combed over from one side
    for (let i = 0; i < 6; i++) lock([[-0.55 - i * 0.12, 0.72 + i * 0.09, 0.012], [-0.1 - i * 0.1, 1.02 + i * 0.05, 0.075], [0.7 - i * 0.05, 0.86 + i * 0.06, 0.06], [1.12 + i * 0.12, 0.48 + i * 0.05, 0.014]], 0.1);
  } else if (hairStyle === 'messy') {
    for (let i = 0; i < 15; i++) {
      const yaw = i * 2.4; const up = 0.62 + (i % 5) * 0.14;
      lock([[yaw, 1.35, 0.03], [yaw, up + 0.32, 0.07], [yaw + 0.25, up, 0.085 + (i % 3) * 0.018]], 0.1, { flat: 0.75, tip: 0.06 });
    }
  } else if (hairStyle === 'undercut') {
    // Combed straight back from the hairline
    for (let i = 0; i < 6; i++) { const x = (i / 5) * 2 - 1; lock([[x * 0.62, 0.6, 0.004], [x * 0.55, 0.92, 0.1], at(x * 0.2, 0.52, -0.1), at(x * 0.17, 0.36, -0.4)], 0.095, { flat: 0.8 }); }
  } else if (hairStyle === 'curls_fade') {
    // Men's Short Curly Fade: tapered sides with tight curly puffs on top
    for (let i = 0; i < 7; i++) {
      const curl = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), hairMat);
      const angle = (i / 7) * Math.PI * 2;
      curl.position.set(Math.cos(angle) * 0.16, 0.40, -0.02 + Math.sin(angle) * 0.16);
      hairGroup.add(curl);
    }
    const centerCurl = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), hairMat);
    centerCurl.position.set(0, 0.43, -0.02);
    hairGroup.add(centerCurl);
  } else if (hairStyle === 'manbun') {
    // Men's Top Knot / Man Bun with shaved sides
    const knotBase = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 14), hairMat);
    knotBase.scale.set(1.1, 0.6, 1.1);
    knotBase.position.set(0, 0.36, -0.05);
    hairGroup.add(knotBase);

    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 14), hairMat);
    bun.position.set(0, 0.46, -0.15);
    hairGroup.add(bun);
  } else if (hairStyle === 'ponytail') {
    for (const side of [-1, 0, 1]) lock([at(side * 0.03, 0.3, -0.42), at(side * 0.07, 0.34, -0.58), at(side * 0.09, 0.02, -0.7), at(side * 0.05, -0.34, -0.6)], 0.09, { flat: 1, tip: 0.1 });
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.026, 10, 20), new THREE.MeshStandardMaterial({ color: outfitColorVal, roughness: 0.7 }));
    tie.position.set(0, 0.31, -0.49);
    hairGroup.add(tie);
  } else {
    // Short crop: layers from the crown down
    for (let i = 0; i < 12; i++) { const yaw = 0.9 + (i / 11) * (Math.PI * 2 - 1.8); lock([[yaw, 1.3, 0.03], [yaw + 0.1, 0.85, 0.05], [yaw + 0.2, 0.36 + (i % 2) * 0.12, 0.03]], 0.115); }
  }

  if (accessory === 'buzz_hood') {
    hairGroup.visible = false;
  }

  headGroup.add(hairGroup);

  // ===================
  // 3. ACCESSORIES
  // ===================
  if (accessory === 'glasses') {
    const glassesGroup = new THREE.Group();
    const rimMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#34445C') });
    
    // Wire circles
    const rimL = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.012, 12, 24), rimMat);
    rimL.position.set(-0.14, 0.03, 0.42);
    glassesGroup.add(rimL);

    const rimR = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.012, 12, 24), rimMat);
    rimR.position.set(0.14, 0.03, 0.42);
    glassesGroup.add(rimR);

    // Bridge
    const bridge = new THREE.Mesh(softBox(0.08, 0.012, 0.012), rimMat);
    bridge.position.set(0, 0.03, 0.43);
    glassesGroup.add(bridge);

    headGroup.add(glassesGroup);
  } else if (accessory === 'beanie') {
    const beanieMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#34445C'),
      roughness: 0.8,
    });
    const beanie = new THREE.Mesh(new THREE.LatheGeometry([[0.47, -0.14], [0.49, -0.12], [0.49, -0.04], [0.47, -0.02], [0.455, 0.02], [0.4, 0.14], [0.26, 0.23], [0.001, 0.26]].map(([x, y]) => new THREE.Vector2(x, y)), 36), beanieMat);
    beanie.position.set(0, 0.32, -0.04);
    beanie.rotation.x = -0.2;
    headGroup.add(beanie);

    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 12), beanieMat);
    pom.position.set(0, 0.52, -0.1);
    headGroup.add(pom);
  } else if (accessory === 'headphones') {
    const hpMat = new THREE.MeshStandardMaterial({ color: new THREE.Color('#34445C'), roughness: 0.4 });
    const earPadL = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 16), hpMat);
    earPadL.position.set(-0.46, 0, 0);
    earPadL.rotation.z = Math.PI / 2;
    headGroup.add(earPadL);

    const earPadR = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 16), hpMat);
    earPadR.position.set(0.46, 0, 0);
    earPadR.rotation.z = Math.PI / 2;
    headGroup.add(earPadR);

    const band = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.025, 12, 24, Math.PI), hpMat);
    band.position.set(0, 0.08, 0);
    headGroup.add(band);
  } else if (accessory === 'woody_hat') {
    // 3D Woody's Saddle Brown Cowboy Hat
    const hatGroup = new THREE.Group();
    const hatMat = new THREE.MeshStandardMaterial({
      color: 0x854D0E,
      roughness: 0.65,
      metalness: 0.05
    });
    const bandMat = new THREE.MeshStandardMaterial({
      color: 0x3E1F07,
      roughness: 0.8
    });

    // Curved western brim with side curls
    const brimGeo = new THREE.CylinderGeometry(0.66, 0.66, 0.03, 32);
    const brim = new THREE.Mesh(brimGeo, hatMat);
    brim.scale.set(1.15, 1.0, 1.25);
    brim.position.set(0, 0.38, -0.02);
    brim.rotation.x = -0.15;
    brim.castShadow = true;
    hatGroup.add(brim);

    // Turned up brim edges
    const rimL = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.02, 8, 24, Math.PI), hatMat);
    rimL.rotation.y = Math.PI / 2;
    rimL.rotation.x = -0.2;
    rimL.position.set(0, 0.40, -0.02);
    hatGroup.add(rimL);

    // Pinched cowboy crown with center crease
    const crownGeo = new THREE.CylinderGeometry(0.25, 0.32, 0.36, 24);
    const crown = new THREE.Mesh(crownGeo, hatMat);
    crown.scale.set(0.95, 1.0, 1.15);
    crown.position.set(0, 0.54, -0.04);
    crown.rotation.x = -0.15;
    crown.castShadow = true;
    hatGroup.add(crown);

    // Hatband
    const hatBand = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.025, 8, 24), bandMat);
    hatBand.rotation.x = Math.PI / 2 - 0.15;
    hatBand.position.set(0, 0.40, -0.02);
    hatGroup.add(hatBand);

    headGroup.add(hatGroup);
  } else if (accessory === 'buzz_hood') {
    // 3D Buzz Lightyear Space Ranger Full-Cover Helmet 🚀
    const helmetGroup = new THREE.Group();

    // 1. Sleek Purple Balaclava / Cowl (inner astronaut skullcap)
    const hoodMat = new THREE.MeshStandardMaterial({
      color: 0x6D28D9,
      roughness: 0.45,
      metalness: 0.05
    });

    // Purple cowl enclosing the back, sides, and top
    const cowl = new THREE.Mesh(
      new THREE.SphereGeometry(0.445, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.70),
      hoodMat
    );
    cowl.position.set(0, 0.04, -0.04);
    cowl.rotation.x = -0.22;
    cowl.castShadow = true;
    helmetGroup.add(cowl);

    // Under-chin cowl strap
    const chinStrap = new THREE.Mesh(
      softBox(0.32, 0.07, 0.16),
      hoodMat
    );
    chinStrap.position.set(0, -0.16, 0.18);
    chinStrap.rotation.x = 0.2;
    helmetGroup.add(chinStrap);

    // 2. Communication Ear Pucks
    const puckMat = new THREE.MeshStandardMaterial({
      color: 0xF8FAFC,
      roughness: 0.28,
      metalness: 0.1
    });
    const puckDarkMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.4
    });

    [-1, 1].forEach((side) => {
      const puck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 16), puckMat);
      puck.position.set(side * 0.44, 0, 0.02);
      puck.rotation.z = Math.PI / 2;
      helmetGroup.add(puck);

      const puckCore = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.07, 16), puckDarkMat);
      puckCore.position.set(side * 0.445, 0, 0.02);
      puckCore.rotation.z = Math.PI / 2;
      helmetGroup.add(puckCore);
    });

    // 3. FULL CLEAR SPHERICAL VISOR DOME (Completely enclosing and covering the face)
    const visorMat = new THREE.MeshPhysicalMaterial({
      color: 0xCDEBFA, // Clear aerospace crystal glass with cool tint
      transparent: true,
      opacity: 0.38,
      roughness: 0.06,
      metalness: 0.1,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      transmission: 0.65,
      ior: 1.45,
      reflectivity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false, // Ensures face features inside remain crisp and visible
    });
    const visorDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.505, 36, 32),
      visorMat
    );
    visorDome.position.set(0, 0.04, 0.02);
    helmetGroup.add(visorDome);

    // 4. Glossy Specular Glass Reflection Sheen (Curved visor reflection)
    const glareMat = new THREE.MeshBasicMaterial({
      color: 0xFFFFFF,
      transparent: true,
      opacity: 0.55,
    });
    const glareArc = new THREE.Mesh(
      new THREE.TorusGeometry(0.38, 0.015, 8, 24, Math.PI * 0.45),
      glareMat
    );
    glareArc.position.set(-0.06, 0.22, 0.36);
    glareArc.rotation.z = 0.35;
    glareArc.rotation.x = -0.3;
    helmetGroup.add(glareArc);

    const gleamDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.022, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.7 })
    );
    gleamDot.position.set(-0.25, 0.30, 0.38);
    helmetGroup.add(gleamDot);

    // 5. Collar Neck Seal Ring & Space Ranger Accents
    const collarBaseMat = new THREE.MeshStandardMaterial({
      color: 0xF8FAFC,
      roughness: 0.25,
      metalness: 0.15,
    });
    const collarGreenMat = new THREE.MeshStandardMaterial({
      color: 0x55C335,
      roughness: 0.3,
      metalness: 0.1,
    });
    const collarBaseRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.44, 0.038, 12, 32),
      collarBaseMat
    );
    collarBaseRing.rotation.x = Math.PI / 2;
    collarBaseRing.position.set(0, -0.22, 0.02);
    collarBaseRing.castShadow = true;
    helmetGroup.add(collarBaseRing);

    const collarAccent = new THREE.Mesh(
      new THREE.TorusGeometry(0.445, 0.016, 10, 32),
      collarGreenMat
    );
    collarAccent.rotation.x = Math.PI / 2;
    collarAccent.position.set(0, -0.20, 0.02);
    helmetGroup.add(collarAccent);

    // Front blue helmet release latch
    const latchBadge = new THREE.Mesh(
      softBox(0.09, 0.045, 0.035),
      new THREE.MeshStandardMaterial({ color: 0x3B82F6, roughness: 0.3 })
    );
    latchBadge.position.set(0, -0.20, 0.46);
    helmetGroup.add(latchBadge);

    headGroup.add(helmetGroup);
  } else if (accessory === 'alien_antenna') {
    // 3D Pizza Planet Alien Antenna, Ears & 3rd Eye
    const alienGreenMat = new THREE.MeshStandardMaterial({
      color: 0x84CC16,
      roughness: 0.45,
      metalness: 0.05
    });

    // Center antenna stalk
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.28, 12), alienGreenMat);
    stalk.position.set(0, 0.52, -0.02);
    headGroup.add(stalk);

    // Antenna sphere ball tip
    const tipBall = new THREE.Mesh(new THREE.SphereGeometry(0.065, 16, 16), new THREE.MeshStandardMaterial({ color: 0xA3E635, roughness: 0.25 }));
    tipBall.position.set(0, 0.68, -0.02);
    headGroup.add(tipBall);

    // Pointed alien ears on left and right
    const earGeo = new THREE.ConeGeometry(0.075, 0.24, 4);
    const earL = new THREE.Mesh(earGeo, alienGreenMat);
    earL.position.set(-0.48, 0.02, 0);
    earL.rotation.z = Math.PI * 0.45;
    earL.rotation.y = -0.3;
    headGroup.add(earL);

    const earR = new THREE.Mesh(earGeo, alienGreenMat);
    earR.position.set(0.48, 0.02, 0);
    earR.rotation.z = -Math.PI * 0.45;
    earR.rotation.y = 0.3;
    headGroup.add(earR);

    // 3rd Eye on forehead
    const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 0.2 });
    const eyePupilMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
    const eye3 = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 12), eyeWhiteMat);
    eye3.position.set(0, 0.16, 0.40);
    headGroup.add(eye3);

    const pupil3 = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 10), eyePupilMat);
    pupil3.position.set(0, 0.16, 0.445);
    headGroup.add(pupil3);
  }

  characterGroup.add(headGroup);

  // ===================
  // 4. BODY & CLOTHING
  // ===================
  const bodyGroup = new THREE.Group();

  // Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.14, 16), skinMat);
  neck.position.set(0, 0.94, 0);
  bodyGroup.add(neck);

  // Torso / Sweater / Hoodie / Shirt / Jacket
  // Straight sides like before, with a hem that turns in softly instead of ending in a sharp edge
  const torsoGeo = new THREE.LatheGeometry([[0, -0.29], [0.27, -0.29], [0.315, -0.305], [0.338, -0.295], [0.346, -0.265], [0.343, -0.2], [0.325, -0.05], [0.302, 0.14], [0.288, 0.29]].map(([x, y]) => new THREE.Vector2(x, y)), 36);
  { const p = torsoGeo.attributes.position; for (let i = 0; i < p.count; i++) torsoGeo.attributes.uv.setY(i, (p.getY(i) + 0.305) / 0.6); } // prints keep their proportions
  const torsoRadius = (y) => 0.346 - 0.1 * (y - 0.34);
  // A piece of cloth lying on the body: plackets, pockets, vest panels
  const cloth = (mat, x, y, w, h, lift = 0.014, back = false) => {
    const geo = new THREE.PlaneGeometry(w, h, 14, 10);
    const p = geo.attributes.position; const q = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const edge = q.getX(i) < 0.001 || q.getX(i) > 0.999 || q.getY(i) < 0.001 || q.getY(i) > 0.999;
      const high = y + p.getY(i); const rad = torsoRadius(high) + (edge ? -0.012 : lift);
      const a = (x + p.getX(i)) / 0.32 + (back ? Math.PI : 0);
      p.setXYZ(i, Math.sin(a) * rad, high, Math.cos(a) * rad);
    }
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true; mesh.receiveShadow = true;
    bodyGroup.add(mesh);
    return mesh;
  };
  const torso = new THREE.Mesh(torsoGeo, customTorsoMat);
  torso.position.set(0, 0.62, 0);
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyGroup.add(torso);

  // Rounded shoulders: a flattened dome over the torso top so it reads as a body, not a tube
  const shoulders = new THREE.Mesh(
    new THREE.SphereGeometry(0.29, 36, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    customTorsoMat
  );
  shoulders.scale.set(1.0, 0.36, 1.0);
  shoulders.position.set(0, 0.908, 0);
  shoulders.castShadow = true;
  bodyGroup.add(shoulders);

  // Collar detail
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.04, 14, 32), customTorsoMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.985, 0);
  bodyGroup.add(collar);

  if (outfit === 'uncle' || accessory === 'towel' || accessory === 'good_morning_towel') {
    // Classic white cotton "Good Morning" Towel draped across neck / shoulder
    const towelMat = new THREE.MeshStandardMaterial({ color: 0xFDFBF7, roughness: 0.85 });
    const towelStripeMat = new THREE.MeshStandardMaterial({ color: 0xDC2626, roughness: 0.6 });

    // Towel neck wrap
    const towelWrap = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.045, 12, 24), towelMat);
    towelWrap.rotation.x = Math.PI / 2;
    towelWrap.position.set(0, 0.92, 0);
    bodyGroup.add(towelWrap);

    // Left drape
    cloth(towelMat, -0.11, 0.72, 0.11, 0.38, 0.03);

    // Left drape red stripe
    cloth(towelStripeMat, -0.11, 0.58, 0.112, 0.03, 0.034);

    // Right drape (shorter / folded over shoulder)
    cloth(towelMat, 0.12, 0.78, 0.11, 0.26, 0.03);
  } else if (outfit === 'batik') {
    // Heritage Batik button placket & golden collar rim
    const placketMat = new THREE.MeshStandardMaterial({ color: 0xC5A059, roughness: 0.5 });
    cloth(placketMat, 0, 0.645, 0.055, 0.5);

    // Golden buttons
    for (let b = 0; b < 3; b++) {
      const btn = new THREE.Mesh(
        new THREE.SphereGeometry(0.015, 8, 8),
        new THREE.MeshStandardMaterial({ color: 0xF59E0B, metalness: 0.8, roughness: 0.2 })
      );
      btn.position.set(0, 0.76 - b * 0.12, torsoRadius(0.76 - b * 0.12) + 0.017);
      bodyGroup.add(btn);
    }
  } else if (outfit === 'cheongsam') {
    // Mandarin high collar
    const collarMat = new THREE.MeshStandardMaterial({ color: 0x991B1B, roughness: 0.4 });
    const mCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.14, 0.07, 16), collarMat);
    mCollar.position.set(0, 0.94, 0);
    bodyGroup.add(mCollar);

    // Gold frog knots across chest
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xFBBF24, metalness: 0.7, roughness: 0.3 });
    const frog1 = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.008, 6, 12), goldMat);
    frog1.position.set(0.08, 0.82, 0.29);
    frog1.rotation.y = 0.2;
    bodyGroup.add(frog1);

    const frog2 = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.008, 6, 12), goldMat);
    frog2.position.set(0.14, 0.74, 0.27);
    frog2.rotation.y = 0.3;
    bodyGroup.add(frog2);

    // Slit dress lower flare
    const slitMat = new THREE.MeshStandardMaterial({ color: 0xB91C1C, roughness: 0.4 });
    const slitSkirt = new THREE.Mesh(softCylinder(0.336, 0.385, 0.24, 36, 0.012), slitMat);
    slitSkirt.position.set(0, 0.37, 0);
    bodyGroup.add(slitSkirt);
  } else if (outfit === 'polo_uncle') {
    // Classic knit polo collar & placket
    const placketMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 });
    cloth(placketMat, 0, 0.77, 0.06, 0.26);

    // Tiny white pearl buttons
    for (let b = 0; b < 2; b++) {
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), new THREE.MeshStandardMaterial({ color: 0xFFFFFF }));
      btn.position.set(0, 0.80 - b * 0.08, torsoRadius(0.8 - b * 0.08) + 0.017);
      bodyGroup.add(btn);
    }
  }

  if (outfit === 'woody') {
    // 1. Cowhide Print Vest on Woody
    const cowTex = createCowPrintTexture();
    const cowMat = new THREE.MeshStandardMaterial({
      map: cowTex,
      roughness: 0.6,
      metalness: 0.05
    });

    // Left Vest Flap
    cloth(cowMat, -0.21, 0.64, 0.2, 0.5, 0.03);

    // Right Vest Flap
    cloth(cowMat, 0.21, 0.64, 0.2, 0.5, 0.03);

    // Back Vest Panel
    cloth(cowMat, 0, 0.64, 0.8, 0.5, 0.03, true);

    // 2. Red Silk Bandana / Neckerchief around Neck
    const bandanaMat = new THREE.MeshStandardMaterial({ color: 0xDC2626, roughness: 0.5 });
    const bandanaRing = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.045, 12, 20), bandanaMat);
    bandanaRing.rotation.x = Math.PI / 2;
    bandanaRing.position.set(0, 0.92, 0);
    bodyGroup.add(bandanaRing);

    // Bandana front fold / point
    const bandanaPoint = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.14, 4), bandanaMat);
    bandanaPoint.rotation.z = Math.PI;
    bandanaPoint.rotation.y = Math.PI / 4;
    bandanaPoint.position.set(0, 0.82, 0.28);
    bodyGroup.add(bandanaPoint);

    // 3. Shiny Gold 5-point Sheriff Star Badge on Left Vest
    const starMat = new THREE.MeshStandardMaterial({
      color: 0xFBBF24,
      metalness: 0.85,
      roughness: 0.2
    });
    const starGroup = new THREE.Group();
    for (let i = 0; i < 5; i++) {
      const starRay = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.065, 4), starMat);
      const angle = (i / 5) * Math.PI * 2;
      starRay.position.set(Math.sin(angle) * 0.035, Math.cos(angle) * 0.035, 0);
      starRay.rotation.z = -angle;
      starGroup.add(starRay);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), starMat);
      tip.position.set(Math.sin(angle) * 0.065, Math.cos(angle) * 0.065, 0);
      starGroup.add(tip);
    }
    const starCenter = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.012, 12), starMat);
    starCenter.rotation.x = Math.PI / 2;
    starGroup.add(starCenter);
    starGroup.position.set(-0.16, 0.72, 0.32);
    starGroup.rotation.y = -0.15;
    bodyGroup.add(starGroup);

    // 4. Western Leather Rodeo Belt & Gold Steer Buckle
    const beltMat = new THREE.MeshStandardMaterial({ color: 0x78350F, roughness: 0.6 });
    const beltMesh = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.04, 10, 24), beltMat);
    beltMesh.rotation.x = Math.PI / 2;
    beltMesh.position.set(0, 0.36, 0);
    bodyGroup.add(beltMesh);

    const buckleMat = new THREE.MeshStandardMaterial({ color: 0xF59E0B, metalness: 0.9, roughness: 0.2 });
    const buckle = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.02, 16), buckleMat);
    buckle.scale.set(1.4, 1.0, 0.9);
    buckle.rotation.x = Math.PI / 2;
    buckle.position.set(0, 0.36, 0.34);
    bodyGroup.add(buckle);

    // 5. White Pull-String Ring on Woody's Back
    const pullRingMat = new THREE.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 0.4 });
    const pullRing = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 8, 16), pullRingMat);
    pullRing.position.set(0, 0.65, -0.32);
    bodyGroup.add(pullRing);
  } else if (outfit === 'buzz') {
    // 1. Lime Green Breastplate Armor
    const buzzGreenMat = new THREE.MeshStandardMaterial({ color: 0x55C335, roughness: 0.28, metalness: 0.1 });
    const buzzPurpleMat = new THREE.MeshStandardMaterial({ color: 0x7C3AED, roughness: 0.4 });
    const buzzRedMat = new THREE.MeshStandardMaterial({ color: 0xDC2626, roughness: 0.3 });

    const chestPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.34, 0.32, 32, 1, true, -Math.PI / 2, Math.PI), buzzGreenMat);
    chestPlate.position.set(0, 0.72, 0.02);
    bodyGroup.add(chestPlate);

    // Purple lower rib band
    cloth(buzzPurpleMat, 0, 0.52, 0.6, 0.09, 0.02);

    // 2. Three Colored Oval Command Buttons on right chest
    const btnColors = [0x2563EB, 0x16A34A, 0xDC2626]; // Blue, Green, Red
    btnColors.forEach((col, idx) => {
      const btnMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.2 });
      const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.07, 12), btnMat);
      btn.rotation.z = Math.PI / 2;
      btn.position.set(0.14, 0.80 - idx * 0.065, 0.32);
      bodyGroup.add(btn);
    });

    // 3. Space Ranger Hazard Triangle Badge on left chest
    const badgeMat = new THREE.MeshStandardMaterial({ color: 0xFBBF24, roughness: 0.3 });
    const badge = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.075, 3), badgeMat);
    badge.rotation.z = Math.PI;
    badge.position.set(-0.13, 0.76, 0.32);
    bodyGroup.add(badge);

    // 4. Red Circular Center Release Button
    const centerReleaseBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.02, 16), buzzRedMat);
    centerReleaseBtn.rotation.x = Math.PI / 2;
    centerReleaseBtn.position.set(0, 0.68, 0.33);
    bodyGroup.add(centerReleaseBtn);

    // 5. Jetpack Backpack with Deployed Wings on back!
    const jetpackMat = new THREE.MeshStandardMaterial({ color: 0xF8FAFC, roughness: 0.4 });
    const jetpack = new THREE.Mesh(softBox(0.36, 0.42, 0.16), jetpackMat);
    jetpack.position.set(0, 0.68, -0.32);
    bodyGroup.add(jetpack);

    // Purple thrusters at bottom
    for (let t = -1; t <= 1; t += 2) {
      const thruster = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.12, 12), buzzPurpleMat);
      thruster.position.set(t * 0.10, 0.44, -0.32);
      bodyGroup.add(thruster);
    }

    // Wings with hazard stripes and green tips
    const wingTex = createBuzzWingTexture();
    const wingMat = new THREE.MeshStandardMaterial({ map: wingTex, roughness: 0.5 });
    
    // Left Wing
    const wingL = new THREE.Mesh(softBox(0.48, 0.14, 0.02), wingMat);
    wingL.position.set(-0.46, 0.76, -0.32);
    bodyGroup.add(wingL);
    const wingTipL = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.14, 4), buzzGreenMat);
    wingTipL.rotation.z = Math.PI / 2;
    wingTipL.position.set(-0.74, 0.76, -0.32);
    bodyGroup.add(wingTipL);

    // Right Wing
    const wingR = new THREE.Mesh(softBox(0.48, 0.14, 0.02), wingMat);
    wingR.position.set(0.46, 0.76, -0.32);
    bodyGroup.add(wingR);
    const wingTipR = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.14, 4), buzzGreenMat);
    wingTipR.rotation.z = -Math.PI / 2;
    wingTipR.position.set(0.74, 0.76, -0.32);
    bodyGroup.add(wingTipR);
  } else if (outfit === 'jessie') {
    // 1. Sunshine Yellow Embroidered Yoke
    const yellowYokeMat = new THREE.MeshStandardMaterial({ color: 0xFBBF24, roughness: 0.5 });
    const yoke = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.32, 0.24, 32, 1, true, -Math.PI / 2, Math.PI), yellowYokeMat);
    yoke.position.set(0, 0.76, 0.02);
    bodyGroup.add(yoke);

    // Red ribbon neck bow
    const redBowMat = new THREE.MeshStandardMaterial({ color: 0xDC2626 });
    const bowCenter = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 10), redBowMat);
    bowCenter.position.set(0, 0.88, 0.28);
    bodyGroup.add(bowCenter);

    // Western Belt with Gold Buckle
    const beltMat = new THREE.MeshStandardMaterial({ color: 0x78350F, roughness: 0.6 });
    const beltMesh = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.04, 10, 24), beltMat);
    beltMesh.rotation.x = Math.PI / 2;
    beltMesh.position.set(0, 0.36, 0);
    bodyGroup.add(beltMesh);

    const buckleMat = new THREE.MeshStandardMaterial({ color: 0xF59E0B, metalness: 0.9, roughness: 0.2 });
    const buckle = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.02, 16), buckleMat);
    buckle.scale.set(1.4, 1.0, 0.9);
    buckle.rotation.x = Math.PI / 2;
    buckle.position.set(0, 0.36, 0.34);
    bodyGroup.add(buckle);
  } else if (outfit === 'alien') {
    // 1. Vivid Purple Turtleneck Collar Ring
    const alienPurpleMat = new THREE.MeshStandardMaterial({ color: 0x7E22CE, roughness: 0.4 });
    const alienCollar = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.05, 12, 24), alienPurpleMat);
    alienCollar.rotation.x = Math.PI / 2;
    alienCollar.position.set(0, 0.92, 0);
    bodyGroup.add(alienCollar);

    // 2. Pizza Planet Saturn Chest Badge
    const badgeGroup = new THREE.Group();
    const pBall = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 8), new THREE.MeshStandardMaterial({ color: 0xE74C3C, roughness: 0.3 }));
    const pRing = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.009, 6, 16), new THREE.MeshStandardMaterial({ color: 0xF4D03F, roughness: 0.3 }));
    pRing.rotation.x = Math.PI * 0.35;
    badgeGroup.add(pBall);
    badgeGroup.add(pRing);
    badgeGroup.position.set(-0.13, 0.72, 0.32);
    bodyGroup.add(badgeGroup);

    // 3. Dark Navy Utility Belt
    const alienBeltMat = new THREE.MeshStandardMaterial({ color: 0x0F172A, roughness: 0.6 });
    const alienBelt = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.035, 8, 24), alienBeltMat);
    alienBelt.rotation.x = Math.PI / 2;
    alienBelt.position.set(0, 0.36, 0);
    bodyGroup.add(alienBelt);
  } else if (outfit === 'hoodie') {
    // Hoodie hood lump behind back
    const hoodMesh = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 16), outfitMat);
    hoodMesh.scale.set(1.1, 0.6, 0.8);
    hoodMesh.position.set(0, 0.82, -0.22);
    bodyGroup.add(hoodMesh);

    // Front pocket
    cloth(outfitMat, 0, 0.47, 0.34, 0.17, 0.03);
  } else if (outfit === 'cardigan') {
    // Cardigan V-neck white shirt insert
    cloth(new THREE.MeshStandardMaterial({ color: 0xFDFDFD, roughness: 0.6 }), 0, 0.76, 0.15, 0.3);
  } else if (outfit === 'flannel' || outfit === 'shirt') {
    // Button-up Shirt / Flannel: Collar tabs + center button placket
    cloth(new THREE.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 0.7 }), 0, 0.645, 0.06, 0.5);

    // Tiny white buttons
    for (let b = 0; b < 3; b++) {
      const buttonMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.016, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0x333333 })
      );
      buttonMesh.position.set(0, 0.76 - b * 0.12, torsoRadius(0.76 - b * 0.12) + 0.016);
      bodyGroup.add(buttonMesh);
    }
  } else if (outfit === 'jacket') {
    // Denim / Bomber Jacket over white inner tee
    cloth(new THREE.MeshStandardMaterial({ color: 0xF5F5F5, roughness: 0.7 }), 0, 0.645, 0.2, 0.52, 0.008);

    // Left & Right jacket flaps
    cloth(outfitMat, -0.14, 0.64, 0.1, 0.54, 0.03);

    cloth(outfitMat, 0.14, 0.64, 0.1, 0.54, 0.03);
  } else if (outfit === 'suit') {
    // Tailored Blazer with crisp collar & tie
    cloth(new THREE.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 0.5 }), 0, 0.78, 0.17, 0.24, 0.01);

    cloth(new THREE.MeshStandardMaterial({ color: 0x1E2734, roughness: 0.5 }), 0, 0.76, 0.05, 0.27, 0.024);
  } else if (outfit === 'dress') {
    // Flared Dress bottom hem
    const skirtHem = new THREE.Mesh(
      new THREE.LatheGeometry([[0.27, 0.12], [0.335, 0.08], [0.375, -0.02], [0.43, -0.095], [0.436, -0.115], [0.41, -0.118], [0.1, -0.06]].map(([x, y]) => new THREE.Vector2(x, y)).reverse(), 40),
      outfitMat
    );
    skirtHem.position.set(0, 0.38, 0);
    bodyGroup.add(skirtHem);
  }

  // Arms with cute rounded hands & shadow casting
  // One sleeve from inside the shoulder to the wrist, bent a little at the elbow
  const sleeve = (side) => limb([[-side * 0.075, 0.045, 0], [side * 0.01, -0.06, 0], [side * 0.05, -0.22, 0.004], [side * 0.075, -0.385, 0.02]], (t) => 0.1 - 0.018 * t, { steps: 18, sides: 18 });
  const cuffGeo = new THREE.TorusGeometry(0.066, 0.02, 10, 22);
  const thumbGeo = new THREE.SphereGeometry(0.034, 12, 10);
  const handGeo = new THREE.SphereGeometry(0.08, 18, 16);

  // Left Arm Group
  const leftArmGroup = new THREE.Group();
  leftArmGroup.position.set(-0.35, 0.82, 0);
  const leftArm = new THREE.Mesh(sleeve(-1), customArmMat);
  leftArm.castShadow = true;
  leftArm.receiveShadow = true;
  leftArmGroup.add(leftArm);
  if (customArmMat !== skinMat) {
    const cuff = new THREE.Mesh(cuffGeo, customArmMat);
    cuff.position.set(-1 * 0.073, -0.372, 0.018);
    cuff.rotation.set(Math.PI / 2 - 0.08, -1 * 0.14, 0);
    leftArmGroup.add(cuff);
  }
  const leftThumb = new THREE.Mesh(thumbGeo, skinMat);
  leftThumb.position.set(-1 * 0.052, -0.425, 0.078);
  leftArmGroup.add(leftThumb);

  const leftHand = new THREE.Mesh(handGeo, skinMat);
  leftHand.position.set(-0.08, -0.42, 0);
  leftHand.castShadow = true;
  leftHand.receiveShadow = true;
  leftArmGroup.add(leftHand);
  bodyGroup.add(leftArmGroup);

  // Right Arm Group
  const rightArmGroup = new THREE.Group();
  rightArmGroup.position.set(0.35, 0.82, 0);
  const rightArm = new THREE.Mesh(sleeve(1), customArmMat);
  rightArm.castShadow = true;
  rightArm.receiveShadow = true;
  rightArmGroup.add(rightArm);
  if (customArmMat !== skinMat) {
    const cuff = new THREE.Mesh(cuffGeo, customArmMat);
    cuff.position.set(1 * 0.073, -0.372, 0.018);
    cuff.rotation.set(Math.PI / 2 - 0.08, 1 * 0.14, 0);
    rightArmGroup.add(cuff);
  }
  const rightThumb = new THREE.Mesh(thumbGeo, skinMat);
  rightThumb.position.set(1 * 0.052, -0.425, 0.078);
  rightArmGroup.add(rightThumb);

  // Laser button on Buzz's right arm
  if (outfit === 'buzz') {
    const laserMat = new THREE.MeshStandardMaterial({ color: 0xEF4444, roughness: 0.2 });
    const laserBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.04, 12), laserMat);
    laserBtn.position.set(0.08, -0.30, 0.04);
    laserBtn.castShadow = true;
    rightArmGroup.add(laserBtn);
  }

  const rightHand = new THREE.Mesh(handGeo, skinMat);
  rightHand.position.set(0.08, -0.42, 0);
  rightHand.castShadow = true;
  rightHand.receiveShadow = true;
  rightArmGroup.add(rightHand);
  bodyGroup.add(rightArmGroup);

  // ===================
  // 5. LEGS & LITTLE SHOES
  // ===================
  const legGeo = softCylinder(0.1, 0.098, 0.34, 22, 0.02);

  // Left Leg
  const leftLegGroup = new THREE.Group();
  leftLegGroup.position.set(-0.14, 0.32, 0);

  if (outfit === 'uncle') {
    // Asian Uncle: Bermuda shorts (top) + bare leg/knee (bottom)
    const shortGeo = softCylinder(0.1, 0.108, 0.17, 22, 0.02);
    const shortLeg = new THREE.Mesh(shortGeo, pantsMat);
    shortLeg.position.set(0, -0.08, 0);
    shortLeg.castShadow = true;
    leftLegGroup.add(shortLeg);

    const bareGeo = new THREE.CylinderGeometry(0.082, 0.076, 0.16, 16);
    const bareLeg = new THREE.Mesh(bareGeo, skinMat);
    bareLeg.position.set(0, -0.20, 0);
    bareLeg.castShadow = true;
    leftLegGroup.add(bareLeg);
  } else {
    const leftLeg = new THREE.Mesh(legGeo, pantsMat);
    leftLeg.position.set(0, -0.14, 0);
    leftLeg.castShadow = true;
    leftLeg.receiveShadow = true;
    leftLegGroup.add(leftLeg);
  }

  // Cowhide print chaps for Jessie
  if (outfit === 'jessie') {
    const cowTex = createCowPrintTexture();
    const cowMat = new THREE.MeshStandardMaterial({ map: cowTex, roughness: 0.6 });
    const chapL = new THREE.Mesh(softBox(0.12, 0.28, 0.04), cowMat);
    chapL.position.set(0, -0.14, 0.08);
    chapL.castShadow = true;
    chapL.receiveShadow = true;
    leftLegGroup.add(chapL);
  }

  // Sculpted Chibi Shoe with white rubber welt trim
  const leftShoe = new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 18), shoesMat);
  leftShoe.scale.set(0.96, 0.72, 1.4);
  leftShoe.position.set(0, -0.28, 0.04);
  leftShoe.castShadow = true;
  leftShoe.receiveShadow = true;
  leftLegGroup.add(leftShoe);

  const shoeSoleMat = new THREE.MeshStandardMaterial({ color: 0xFDFBF7, roughness: 0.4 });
  const leftSole = new THREE.Mesh(softCylinder(0.1, 0.1, 0.036, 26, 0.012), shoeSoleMat);
  leftSole.scale.set(1, 1, 1.46);
  leftSole.position.set(0, -0.325, 0.04);
  leftSole.castShadow = true;
  leftSole.receiveShadow = true;
  leftLegGroup.add(leftSole);

  // Iconic white flip-flop strap for Asian Uncle
  if (outfit === 'uncle') {
    const strapMat = new THREE.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 0.3 });
    const strap1 = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.1, 8), strapMat);
    strap1.rotation.z = 0.55;
    strap1.position.set(-0.025, -0.26, 0.05);
    leftLegGroup.add(strap1);

    const strap2 = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.1, 8), strapMat);
    strap2.rotation.z = -0.55;
    strap2.position.set(0.025, -0.26, 0.05);
    leftLegGroup.add(strap2);
  }

  // Spur wheels on Woody's boots
  if (outfit === 'woody') {
    const spurMat = new THREE.MeshStandardMaterial({ color: 0xD4AF37, metalness: 0.9, roughness: 0.2 });
    const spurL = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.007, 8, 16), spurMat);
    spurL.position.set(0, -0.28, -0.10);
    spurL.castShadow = true;
    leftLegGroup.add(spurL);
  }

  bodyGroup.add(leftLegGroup);

  // Right Leg
  const rightLegGroup = new THREE.Group();
  rightLegGroup.position.set(0.14, 0.32, 0);

  if (outfit === 'uncle') {
    // Asian Uncle: Bermuda shorts (top) + bare leg/knee (bottom)
    const shortGeo = softCylinder(0.1, 0.108, 0.17, 22, 0.02);
    const shortLeg = new THREE.Mesh(shortGeo, pantsMat);
    shortLeg.position.set(0, -0.08, 0);
    shortLeg.castShadow = true;
    rightLegGroup.add(shortLeg);

    const bareGeo = new THREE.CylinderGeometry(0.082, 0.076, 0.16, 16);
    const bareLeg = new THREE.Mesh(bareGeo, skinMat);
    bareLeg.position.set(0, -0.20, 0);
    bareLeg.castShadow = true;
    rightLegGroup.add(bareLeg);
  } else {
    const rightLeg = new THREE.Mesh(legGeo, pantsMat);
    rightLeg.position.set(0, -0.14, 0);
    rightLeg.castShadow = true;
    rightLeg.receiveShadow = true;
    rightLegGroup.add(rightLeg);
  }

  // Cowhide print chaps for Jessie
  if (outfit === 'jessie') {
    const cowTex = createCowPrintTexture();
    const cowMat = new THREE.MeshStandardMaterial({ map: cowTex, roughness: 0.6 });
    const chapR = new THREE.Mesh(softBox(0.12, 0.28, 0.04), cowMat);
    chapR.position.set(0, -0.14, 0.08);
    chapR.castShadow = true;
    chapR.receiveShadow = true;
    rightLegGroup.add(chapR);
  }

  const rightShoe = new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 18), shoesMat);
  rightShoe.scale.set(0.96, 0.72, 1.4);
  rightShoe.position.set(0, -0.28, 0.04);
  rightShoe.castShadow = true;
  rightShoe.receiveShadow = true;
  rightLegGroup.add(rightShoe);

  const rightSole = new THREE.Mesh(softCylinder(0.1, 0.1, 0.036, 26, 0.012), shoeSoleMat);
  rightSole.scale.set(1, 1, 1.46);
  rightSole.position.set(0, -0.325, 0.04);
  rightSole.castShadow = true;
  rightSole.receiveShadow = true;
  rightLegGroup.add(rightSole);

  // Iconic white flip-flop strap for Asian Uncle
  if (outfit === 'uncle') {
    const strapMat = new THREE.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 0.3 });
    const strap1 = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.1, 8), strapMat);
    strap1.rotation.z = 0.55;
    strap1.position.set(-0.025, -0.26, 0.05);
    rightLegGroup.add(strap1);

    const strap2 = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.1, 8), strapMat);
    strap2.rotation.z = -0.55;
    strap2.position.set(0.025, -0.26, 0.05);
    rightLegGroup.add(strap2);
  }

  // Spur wheels on Woody's boots
  if (outfit === 'woody') {
    const spurMat = new THREE.MeshStandardMaterial({ color: 0xD4AF37, metalness: 0.9, roughness: 0.2 });
    const spurR = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.007, 8, 16), spurMat);
    spurR.position.set(0, -0.28, -0.10);
    spurR.castShadow = true;
    rightLegGroup.add(spurR);
  }

  bodyGroup.add(rightLegGroup);

  characterGroup.add(bodyGroup);

  // Things in a hand hang here, so they come along when the elbow bends
  const handL = new THREE.Group(); leftArmGroup.add(handL);
  const handR = new THREE.Group(); rightArmGroup.add(handR);

  // Where the eyes look (-1 to 1 each way), and whether they are closed for a moment, as in a hug
  const eyes = [eyeLGroup, eyeRGroup].filter(Boolean).map((eye) => ({ eye, x: eye.position.x, y: eye.position.y }));
  const moveEyes = (x, y) => eyes.forEach((e) => e.eye.position.set(e.x + x * 0.022, e.y + y * 0.016, 0.415 - Math.abs(x) * 0.004));
  let eyesShut = false;
  const shutEyes = (shut) => {
    if (shut === eyesShut) return; eyesShut = shut;
    eyes.forEach(({ eye }) => { eye.visible = !shut; }); [closedEyeL, closedEyeR].forEach((e) => { if (e) e.visible = shut; });
  };

  // Expose key joints and natural blinking controller for animation
  characterGroup.userData = {
    headGroup,
    leftArmGroup,
    rightArmGroup,
    leftLegGroup,
    rightLegGroup,
    bodyGroup,
    // Convenient aliases
    head: headGroup,
    armL: leftArmGroup,
    armR: rightArmGroup,
    legL: leftLegGroup,
    legR: rightLegGroup,
    body: bodyGroup,
    handL,
    handR,
    moveEyes,
    shutEyes,
    updateBlink: (time) => { if (!eyesShut) updateBlink(time); },
  };

  characterGroup.updateBlink = updateBlink;

  return characterGroup;
}
