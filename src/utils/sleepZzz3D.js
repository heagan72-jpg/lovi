import * as THREE from 'three';

/**
 * Pre-render crisp, stylized Canvas Textures for floating Zzzzz sleeping particles
 * Features:
 * - Cozy warm pastel cream (#FFFDE8) to dreamy lavender/cyan gradient (#C3D9FF)
 * - Soft dreamy shadow for depth
 * - Dark slate outline (#2D3748) for perfect readability in Day, Sunset, and Night room lighting!
 */
export function createZzzTextures() {
  const letters = ['z', 'z', 'Z', 'Zzz'];
  const sizes = [128, 128, 160, 220];

  return letters.map((text, idx) => {
    const size = sizes[idx];
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    ctx.clearRect(0, 0, size, size);

    // Glowing drop shadow
    ctx.shadowColor = 'rgba(25, 38, 75, 0.45)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = 3;

    // Font
    const fontSize = text === 'Zzz' ? Math.round(size * 0.38) : Math.round(size * 0.58);
    ctx.font = `bold ${fontSize}px "Plus Jakarta Sans", "Quicksand", -apple-system, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Dreamy gradient
    const grad = ctx.createLinearGradient(0, size * 0.2, 0, size * 0.8);
    grad.addColorStop(0, '#FFFCE1'); // Soft warm moonbeam cream
    grad.addColorStop(1, '#BBD4F8'); // Gentle sleep lavender sky

    // Crisp outline for contrast against any wallpaper/furniture
    ctx.strokeStyle = '#293548';
    ctx.lineWidth = Math.max(3.5, size * 0.045);
    ctx.strokeText(text, size / 2, size / 2);

    ctx.fillStyle = grad;
    ctx.fillText(text, size / 2, size / 2);

    const texture = new THREE.CanvasTexture(canvas);
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    return texture;
  });
}

/**
 * Spawn a single floating Zzz sprite above character's head
 */
export function spawnZzzParticle(scene, floatingZzzArray, textures, headPos, textIdx = 0, extraSpeed = 0) {
  if (!scene || !floatingZzzArray || !textures || textures.length === 0) return;

  const tex = textures[textIdx % textures.length];
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    opacity: 0,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(mat);

  // Offset slightly around head
  const spawnX = headPos.x + (Math.random() - 0.5) * 0.16;
  const spawnY = headPos.y + 0.15 + Math.random() * 0.08;
  const spawnZ = headPos.z + (Math.random() - 0.5) * 0.16;
  sprite.position.set(spawnX, spawnY, spawnZ);

  // Progressive sizes: 'z' smaller, 'Z' bigger
  const baseScale = textIdx === 0 ? 0.32 : textIdx === 1 ? 0.40 : textIdx === 2 ? 0.50 : 0.62;

  sprite.userData = {
    birthTime: performance.now() / 1000,
    speedY: 0.38 + Math.random() * 0.12 + extraSpeed,
    driftX: (Math.random() - 0.45) * 0.18,
    driftZ: (Math.random() - 0.5) * 0.10,
    phase: Math.random() * Math.PI * 2,
    targetScale: baseScale,
    maxAge: 3.4,
  };

  sprite.scale.set(0.08, 0.08, 1);
  scene.add(sprite);
  floatingZzzArray.push(sprite);
}

/**
 * Burst of dreamy Zzz's and glowing sparkles when tucking in or whispering
 */
export function spawnZzzBurst(scene, floatingZzzArray, textures, headPos, count = 4) {
  for (let i = 0; i < count; i++) {
    setTimeout(() => {
      spawnZzzParticle(scene, floatingZzzArray, textures, headPos, i % textures.length, 0.18);
    }, i * 160);
  }
}

/**
 * Animate and update all floating Zzz particles in the render loop
 */
export function updateFloatingZzz(floatingZzzArray, scene, time, delta) {
  if (!floatingZzzArray || floatingZzzArray.length === 0) return;

  for (let i = floatingZzzArray.length - 1; i >= 0; i--) {
    const zzz = floatingZzzArray[i];
    const age = time - zzz.userData.birthTime;

    // Upward float & dreamy sinusoidal drift
    zzz.position.y += delta * zzz.userData.speedY;
    zzz.position.x += delta * (zzz.userData.driftX + Math.sin(age * 2.6 + zzz.userData.phase) * 0.14);
    zzz.position.z += delta * zzz.userData.driftZ;

    // Gentle swaying tilt
    zzz.material.rotation = Math.sin(age * 2.2 + zzz.userData.phase) * 0.16;

    // Lifecycle: bloom -> float -> fade
    if (age < 0.45) {
      const progress = age / 0.45;
      const s = zzz.userData.targetScale * (0.2 + 0.8 * progress);
      zzz.scale.set(s, s, 1);
      zzz.material.opacity = progress * 0.95;
    } else if (age < 2.2) {
      const s = zzz.userData.targetScale * (1.0 + (age - 0.45) * 0.06);
      zzz.scale.set(s, s, 1);
      zzz.material.opacity = 0.95;
    } else {
      const fadeProgress = (age - 2.2) / (zzz.userData.maxAge - 2.2);
      const s = zzz.userData.targetScale * 1.12;
      zzz.scale.set(s, s, 1);
      zzz.material.opacity = Math.max(0, 0.95 * (1 - fadeProgress));
    }

    // Expiration
    if (age >= zzz.userData.maxAge) {
      scene.remove(zzz);
      if (zzz.material) zzz.material.dispose();
      floatingZzzArray.splice(i, 1);
    }
  }
}

/**
 * Clean up all floating Zzz's on unmount or room switch
 */
export function disposeFloatingZzz(floatingZzzArray, scene) {
  if (!floatingZzzArray) return;
  floatingZzzArray.forEach(z => {
    if (scene) scene.remove(z);
    if (z.material) z.material.dispose();
  });
  floatingZzzArray.length = 0;
}
