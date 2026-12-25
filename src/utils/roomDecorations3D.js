import { drawSongOnTV } from './songVideo';
import * as THREE from 'three';
import { softBox, softRound, softBall, softCylinder, limb, joinParts, cushion, turnedShape, panel, roundedRect, slab, clump, knitGrain, strandGrain, weaveGrain } from './shapes3D.js';
import { put, leg, fabric, timber, glaze, metal, createMug, createTableLamp3D, createLeafyPot3D, createMonstera3D, createBonsai3D } from './furniture3D.js';

/**
 * roomDecorations3D.js
 * High quality, charming 3D furniture & decoration models for Lovi's SimCity-style Room Customizer.
 */

/**
 * 1. Acoustic guitar on a stand
 */
export function createGuitar3D() {
  const group = new THREE.Group();
  const black = new THREE.MeshStandardMaterial({ color: 0x2A2623, roughness: 0.45 });
  // Stand: a bent rod with two arms that hold the body
  for (const side of [-1, 1]) {
    put(group, limb([[side * 0.2, 0.008, 0.18], [side * 0.16, 0.05, 0.1], [side * 0.06, 0.22, -0.02], [0, 0.44, -0.08]], 0.011, { steps: 20 }), black);
    put(group, limb([[side * 0.09, 0.16, 0.02], [side * 0.1, 0.15, 0.1], [side * 0.1, 0.19, 0.15]], 0.012), black);
  }
  put(group, limb([[0, 0.44, -0.08], [0, 0.2, -0.13], [0, 0.01, -0.18]], 0.011), black);

  const guitar = new THREE.Group();
  guitar.position.set(0, 0.17, 0.09); guitar.rotation.x = -0.16; group.add(guitar);
  const outline = (grow = 0) => {
    const s = new THREE.Shape(); const g = grow;
    s.moveTo(0, -g);
    s.bezierCurveTo(0.17 + g, -g, 0.215 + g, 0.09, 0.2 + g, 0.17); s.bezierCurveTo(0.185 + g, 0.25, 0.125 + g, 0.25, 0.128 + g, 0.3);
    s.bezierCurveTo(0.13 + g, 0.34, 0.155 + g, 0.36, 0.148 + g, 0.41); s.bezierCurveTo(0.135 + g, 0.47 + g, 0.05, 0.475 + g, 0, 0.465 + g);
    s.bezierCurveTo(-0.05, 0.475 + g, -0.135 - g, 0.47 + g, -0.148 - g, 0.41); s.bezierCurveTo(-0.155 - g, 0.36, -0.13 - g, 0.34, -0.128 - g, 0.3);
    s.bezierCurveTo(-0.125 - g, 0.25, -0.185 - g, 0.25, -0.2 - g, 0.17); s.bezierCurveTo(-0.215 - g, 0.09, -0.17 - g, -g, 0, -g);
    return s;
  };
  put(guitar, panel(outline(), 0.09, 0.012), timber(0x9A5628, { roughness: 0.35 }));
  put(guitar, panel(outline(0.004), 0.012, 0.004), timber(0xEFE0C2), [0, 0, 0.038]);
  put(guitar, panel(outline(-0.004), 0.008, 0.003), timber(0xE0A564, { roughness: 0.3 }), [0, 0.001, 0.045]);
  const hole = put(guitar, new THREE.CircleGeometry(0.047, 36), new THREE.MeshStandardMaterial({ color: 0x1D140F, roughness: 1 }), [0, 0.3, 0.0502]); hole.castShadow = false;
  put(guitar, new THREE.TorusGeometry(0.052, 0.0035, 8, 40), timber(0x5B3A24), [0, 0.3, 0.049]);
  put(guitar, slab(0.13, 0.012, 0.026, 0.01), timber(0x4B3020), [0, 0.13, 0.054], [Math.PI / 2, 0, 0]);
  const neck = roundedRect(0.054, 0.4, 0.008);
  put(guitar, panel(neck, 0.026, 0.009), timber(0xB9824E), [0, 0.6, 0.034]);
  put(guitar, panel(roundedRect(0.05, 0.49, 0.006), 0.008, 0.002), timber(0x3E2A1F), [0, 0.56, 0.05]);
  const steel = metal(0xD9D2C4);
  for (let i = 0; i < 11; i++) put(guitar, slab(0.048, 0.002, 0.003, 0.001), steel, [0, 0.79 - i * 0.033 + i * i * 0.0007, 0.0548], [Math.PI / 2, 0, 0]);
  const head = new THREE.Shape(); head.moveTo(-0.027, 0); head.lineTo(0.027, 0); head.bezierCurveTo(0.03, 0.03, 0.045, 0.03, 0.044, 0.06); head.lineTo(0.038, 0.15); head.bezierCurveTo(0.02, 0.17, 0.01, 0.15, 0, 0.158); head.bezierCurveTo(-0.01, 0.15, -0.02, 0.17, -0.038, 0.15); head.lineTo(-0.044, 0.06); head.bezierCurveTo(-0.045, 0.03, -0.03, 0.03, -0.027, 0);
  put(guitar, panel(head, 0.018, 0.005), timber(0x7A4526, { roughness: 0.35 }), [0, 0.795, 0.034], [-0.16, 0, 0]);
  for (const side of [-1, 1]) for (let i = 0; i < 3; i++) put(guitar, cushion(0.026, 0.014, 0.011, { segments: 8 }), steel, [side * 0.056, 0.85 + i * 0.034, 0.025 - i * 0.006]);
  for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 0.0078; put(guitar, limb([[x * 1.25, 0.13, 0.062], [x * 1.05, 0.5, 0.0595], [x * 0.95, 0.8, 0.056]], 0.0009, { sides: 5, steps: 4 }), steel); }
  return joinParts(group);
}

/**
 * 2. Sleeping kitten in a round bed
 */
export function createCatBed3D() {
  const group = new THREE.Group();
  const plush = fabric(0xE3D2BC, { bumpMap: knitGrain(), bumpScale: 1.4 }); const inside = fabric(0xF5EBDC, { bumpMap: knitGrain() });
  put(group, turnedShape([[0, 0.004], [0.36, 0], [0.45, 0.05], [0.475, 0.13], [0.44, 0.2], [0.37, 0.21], [0.31, 0.15], [0.28, 0.1], [0, 0.09]], 48), plush);
  put(group, cushion(0.6, 0.1, 0.6, { square: 2.2, puff: 2.2 }), inside, [0, 0.1, 0]);

  const fur = fabric(0xE39A5C, { bumpMap: strandGrain(), bumpScale: 0.7 }); const white = fabric(0xFFF8EC, { bumpMap: strandGrain() }); const stripe = fabric(0xC87B42);
  // Curled up: the back follows a circle, thick at the hips and thin at the neck
  const curl = (from, to, radius, n = 7) => Array.from({ length: n }, (_, i) => { const a = from + (to - from) * i / (n - 1); return [Math.cos(a) * radius, 0.205, Math.sin(a) * radius]; });
  put(group, limb(curl(2.5, -1.3, 0.135), (t) => 0.082 + Math.sin(t * Math.PI) * 0.045 + t * 0.018, { steps: 34, sides: 22 }), fur);
  for (let i = 0; i < 5; i++) {
    const a = 1.7 - i * 0.55; const hoop = [-0.9, -0.3, 0.3, 0.9].map((k) => { const out = 0.135 + Math.sin(k) * 0.122; return [Math.cos(a) * out, 0.2 + Math.cos(k) * 0.128, Math.sin(a) * out]; });
    put(group, limb(hoop, (t) => 0.013 * Math.sin(Math.PI * (0.15 + t * 0.7)), { steps: 12 }), stripe);
  }
  const head = new THREE.Group(); head.position.set(-0.135, 0.235, 0.115); head.rotation.set(0.35, -0.5, 0.12); group.add(head);
  put(head, cushion(0.2, 0.165, 0.175, { square: 2.3, puff: 2.2 }), fur);
  put(head, cushion(0.095, 0.062, 0.06, { square: 2.2, puff: 2 }), white, [0, -0.03, 0.073]);
  put(head, cushion(0.018, 0.012, 0.012, { segments: 6, square: 2, puff: 2 }), new THREE.MeshStandardMaterial({ color: 0xD9828A, roughness: 0.5 }), [0, -0.012, 0.103]);
  const ink = new THREE.MeshStandardMaterial({ color: 0x4A2E20, roughness: 0.7 });
  for (const side of [-1, 1]) {
    const ear = new THREE.Shape(); ear.moveTo(-0.036, 0); ear.quadraticCurveTo(-0.022, 0.05, 0, 0.068); ear.quadraticCurveTo(0.022, 0.05, 0.036, 0); ear.quadraticCurveTo(0, -0.012, -0.036, 0);
    put(head, panel(ear, 0.018, 0.008), fur, [side * 0.06, 0.055, 0.005], [-0.1, side * 0.3, -side * 0.28]);
    put(head, panel(ear, 0.006, 0.002).scale(0.62, 0.62, 1), fabric(0xF2B9A6), [side * 0.061, 0.06, 0.0145], [-0.1, side * 0.3, -side * 0.28]);
    put(head, limb([[side * 0.028, 0.008, 0.086], [side * 0.044, -0.001, 0.083], [side * 0.06, 0.01, 0.074]], 0.0035, { sides: 6 }), ink); // asleep
  }
  put(group, limb([[0.05, 0.2, -0.14], [-0.1, 0.17, -0.19], [-0.21, 0.165, -0.06], [-0.22, 0.17, 0.07]], (t) => 0.036 - t * 0.008, { steps: 26 }), fur);
  put(group, limb([[-0.22, 0.17, 0.02], [-0.222, 0.17, 0.06], [-0.215, 0.172, 0.1]], 0.031), white);
  put(group, limb([[0.02, 0.17, 0.2], [-0.05, 0.155, 0.215], [-0.11, 0.155, 0.21]], 0.031), white);

  // Zzz over its head
  const zzzCanvas = document.createElement('canvas'); zzzCanvas.width = 128; zzzCanvas.height = 64;
  const ctx = zzzCanvas.getContext('2d'); ctx.fillStyle = '#CE7E60'; ctx.font = 'bold 36px sans-serif'; ctx.fillText('Zzz...', 12, 44);
  const zzz = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(zzzCanvas), transparent: true, opacity: 0.85 }));
  zzz.scale.set(0.45, 0.22, 1); zzz.position.set(-0.16, 0.5, 0.08); group.add(zzz);
  return joinParts(group);
}

/**
 * 3. Wooden bookshelf with books, a plant and small things
 */
export function createBookshelf3D() {
  const group = new THREE.Group(); const wood = timber(0xA07C58); const back = timber(0x86654A);
  for (const x of [-0.55, 0.55]) put(group, panel(roundedRect(0.43, 1.6, 0.05), 0.045, 0.014), wood, [x, 0.8, 0], [0, Math.PI / 2, 0]);
  put(group, panel(roundedRect(1.08, 1.5, 0.02), 0.02, 0.005), back, [0, 0.82, -0.195]);
  const levels = [0.09, 0.56, 1.03, 1.5];
  levels.forEach((y) => put(group, slab(1.07, 0.036, 0.41, 0.015), wood, [0, y, 0]));

  const colors = [0xC9785A, 0x34445C, 0xA8B9A0, 0xE4B56C, 0x8A6D88, 0x5F8264, 0xEADFCB, 0x9C4F47];
  const paper = new THREE.MeshStandardMaterial({ color: 0xF3EAD8, roughness: 0.95 }); const gold = metal(0xD9B96C);
  const standing = (x, y, wide, tall, deep, color, tilt = 0) => {
    const b = new THREE.Group(); b.position.set(x, y, 0.0); b.rotation.z = tilt; group.add(b);
    put(b, panel(roundedRect(wide, tall, wide * 0.24), deep, wide * 0.2), new THREE.MeshStandardMaterial({ color, roughness: 0.7 }), [0, tall / 2, 0]);
    put(b, slab(wide * 0.7, 0.004, deep * 0.94, 0.002), paper, [0, tall, -0.004]);
    for (const at of [0.16, 0.8]) put(b, panel(roundedRect(wide * 0.62, 0.006, 0.002), 0.002, 0.0006), gold, [0, tall * at, deep / 2 + 0.0004]);
  };
  const row = (y, from, sizes, first) => { let x = from; sizes.forEach((w, i) => { standing(x + w / 2, y, w, 0.27 + ((i * 7 + first) % 5) * 0.022, 0.23 + (i % 3) * 0.015, colors[(i + first) % colors.length]); x += w + 0.003; }); return x; };
  let end = row(0.578, -0.51, [0.05, 0.07, 0.042, 0.06, 0.054, 0.045, 0.066], 0); standing(end + 0.062, 0.578, 0.05, 0.28, 0.24, colors[7], 0.24);
  end = row(1.048, -0.05, [0.062, 0.046, 0.056, 0.07, 0.048, 0.06, 0.05], 3); standing(end + 0.055, 1.048, 0.045, 0.27, 0.23, colors[2], 0.2);
  // Lying books with a round stone on top
  [[0.3, 0.045, 0.21, 1], [0.27, 0.038, 0.2, 3], [0.24, 0.034, 0.18, 6]].reduce((y, [w, h, d, c]) => { put(group, slab(w, h, d, 0.01, 0.006), new THREE.MeshStandardMaterial({ color: colors[c], roughness: 0.7 }), [0.33, y + h / 2, 0.02], [0, c * 0.06 - 0.12, 0]); return y + h; }, 0.578);
  put(group, clump(0.045, 5, 0.75), new THREE.MeshStandardMaterial({ color: 0xB9AEE0, roughness: 0.25 }), [0.33, 0.726, 0.02]);
  put(group, turnedShape([[0, 0], [0.05, 0], [0.09, 0.05], [0.1, 0.12], [0.05, 0.2], [0.03, 0.25], [0.042, 0.28], [0.034, 0.28], [0.022, 0.25], [0, 0.24]], 36), glaze(0x7C97A8), [-0.38, 1.048, 0.02]);
  // Baskets at the bottom
  for (const x of [-0.27, 0.27]) {
    put(group, turnedShape([[0, 0], [0.7, 0], [0.86, 0.12], [0.96, 0.8], [1, 0.86], [0.96, 0.9], [0.9, 0.84], [0.8, 0.2], [0, 0.14]], 40).scale(0.225, 0.29, 0.165), fabric(0xD3B48A, { bumpScale: 2, side: THREE.DoubleSide }), [x, 0.11, 0.02]);
    put(group, cushion(0.34, 0.12, 0.24, { square: 3, puff: 2 }), fabric(x < 0 ? 0xC9785A : 0x8FA48F, { bumpMap: knitGrain() }), [x, 0.35, 0.02], [0.05, 0.1, x * 0.2]);
  }
  const pot = createLeafyPot3D(0.52); pot.position.set(0.3, 1.518, 0); group.add(pot);
  const lamp = createTableLamp3D(0xC9785A); lamp.scale.setScalar(0.8); lamp.position.set(-0.3, 1.518, 0); group.add(lamp);
  return joinParts(group);
}

/**
 * 4. Sunset lamp
 */
export function createSunsetLamp3D() {
  const group = new THREE.Group(); const black = metal(0x2B2826, { metalness: 0.5 }); const brass = metal(0xCFA95A);
  put(group, turnedShape([[0, 0], [0.18, 0], [0.19, 0.012], [0.16, 0.03], [0.05, 0.042], [0.02, 0.07], [0, 0.07]], 44), black);
  put(group, limb([[0, 0.05, 0], [0, 0.6, -0.015], [0, 1.1, -0.03], [0, 1.32, 0]], 0.0115, { steps: 26 }), black);
  put(group, turnedShape([[0, 0], [0.02, 0.004], [0.026, 0.026], [0.02, 0.048], [0, 0.052]], 24), brass, [0, 1.31, 0]);
  const head = new THREE.Group(); head.position.set(0, 1.38, 0.02); head.rotation.x = 0.12; group.add(head);
  put(head, turnedShape([[0, -0.1], [0.045, -0.094], [0.085, -0.055], [0.102, 0.01], [0.112, 0.055], [0.106, 0.06], [0.096, 0.02], [0, 0.015]], 44), black, [0, 0, 0], [Math.PI / 2, 0, 0]);
  put(head, new THREE.TorusGeometry(0.108, 0.006, 10, 44), brass, [0, 0, 0.056]);
  // Glass that goes from yellow in the middle to a red rim
  const c = document.createElement('canvas'); c.width = c.height = 128; const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, '#FFE9A8'); g.addColorStop(0.45, '#FFA84A'); g.addColorStop(0.8, '#F0603A'); g.addColorStop(1, '#B93A45'); ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  const glass = new THREE.CanvasTexture(c); glass.colorSpace = THREE.SRGBColorSpace;
  const dome = new THREE.SphereGeometry(0.16, 40, 12, 0, Math.PI * 2, 0, 0.71); const uv = dome.attributes.uv; const pos = dome.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + pos.getX(i) / 0.21, 0.5 + pos.getZ(i) / 0.21);
  put(head, dome, new THREE.MeshBasicMaterial({ map: glass }), [0, 0, -0.072], [Math.PI / 2, 0, 0]).castShadow = false;
  const light = new THREE.PointLight(0xFF7A00, 1.4, 4.5); light.position.set(0, 1.38, 0.3); group.add(light);
  return joinParts(group);
}

/**
 * 5. Neon heart on the wall: one bent glass tube on a clear board
 */
export function createNeonHeart3D() {
  const group = new THREE.Group();
  const heart = (size, y) => Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * Math.PI * 2; return new THREE.Vector3(size * 16 * Math.sin(a) ** 3, y + size * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)), 0); });
  const tube = (size, thick, color, y) => { const m = put(group, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(heart(size, y), true), 120, thick, 12, true), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.3, roughness: 0.25 }), [0, 0, 0.045]); m.castShadow = false; };
  tube(0.0205, 0.0145, 0xFF4D6D, 1.5); tube(0.0135, 0.01, 0xFFB3C1, 1.505);
  put(group, panel(roundedRect(0.74, 0.7, 0.09), 0.012, 0.004), new THREE.MeshStandardMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.16, roughness: 0.1 }), [0, 1.46, 0.012]).castShadow = false;
  const steel = metal(0xD9D2C4);
  for (const [x, y] of [[-0.32, 1.76], [0.32, 1.76], [-0.32, 1.16], [0.32, 1.16]]) put(group, softCylinder(0.013, 0.013, 0.03, 18, 0.004), steel, [x, y, 0.012], [Math.PI / 2, 0, 0]);
  const light = new THREE.PointLight(0xFF4D6D, 1.2, 3.2); light.position.set(0, 1.45, 0.2); group.add(light);
  return joinParts(group);
}

/**
 * 6. Coffee corner
 */
export function createCoffeeStation3D() {
  const group = new THREE.Group(); const wood = timber(0x94705A); const pale = timber(0xC5A480); const steel = metal(0xDDD8CF, { roughness: 0.2 }); const brass = metal(0xC9A35B);
  for (const [x, z] of [[-0.34, -0.2], [0.34, -0.2], [-0.34, 0.2], [0.34, 0.2]]) put(group, leg(x, z, 0.14, { lean: 0.02, thick: 0.028 }), timber(0x5F4330));
  put(group, slab(0.86, 0.64, 0.54, 0.05, 0.02), wood, [0, 0.445, 0]);
  for (const x of [-0.2, 0.2]) {
    put(group, panel(roundedRect(0.375, 0.56, 0.025), 0.022, 0.008), pale, [x, 0.445, 0.272]);
    put(group, turnedShape([[0, 0], [0.008, 0.002], [0.007, 0.012], [0.016, 0.022], [0.012, 0.03], [0, 0.032]], 18), brass, [x * 0.24, 0.5, 0.282], [Math.PI / 2, 0, 0]);
  }
  put(group, slab(0.92, 0.045, 0.6, 0.06), new THREE.MeshStandardMaterial({ color: 0xF6F1E8, roughness: 0.3 }), [0, 0.79, 0]);

  // Espresso machine: rounded body, warm top with cups, group head, tray, steam pipe
  const machine = new THREE.Group(); machine.position.set(-0.17, 0.813, -0.03); group.add(machine);
  const paint = new THREE.MeshStandardMaterial({ color: 0x3F5470, roughness: 0.28, metalness: 0.2 });
  put(machine, slab(0.38, 0.035, 0.36, 0.04), paint, [0, 0.022, 0.02]);
  put(machine, slab(0.38, 0.3, 0.15, 0.05, 0.03), paint, [0, 0.18, -0.09]);
  put(machine, slab(0.38, 0.115, 0.31, 0.06, 0.035), paint, [0, 0.325, -0.01]);
  put(machine, slab(0.35, 0.012, 0.27, 0.04), steel, [0, 0.389, -0.01]);
  put(machine, slab(0.28, 0.012, 0.17, 0.02), steel, [0, 0.044, 0.09]);
  put(machine, turnedShape([[0, 0], [0.035, 0], [0.042, 0.012], [0.042, 0.05], [0.034, 0.06], [0, 0.06]], 30), steel, [0, 0.222, 0.07]);
  put(machine, limb([[0, 0.22, 0.1], [0, 0.216, 0.16], [0, 0.205, 0.23]], (t) => 0.011 + t * 0.006), timber(0x4B3020));
  put(machine, limb([[0.13, 0.29, 0.13], [0.145, 0.22, 0.15], [0.15, 0.13, 0.16]], 0.006), steel);
  for (const x of [-0.12, 0.12]) put(machine, turnedShape([[0, 0], [0.024, 0], [0.026, 0.01], [0.02, 0.02], [0, 0.021]], 26), brass, [x, 0.325, 0.143], [Math.PI / 2, 0, 0]);
  put(machine, turnedShape([[0, 0], [0.03, 0], [0.031, 0.008], [0.026, 0.01], [0, 0.009]], 30), new THREE.MeshStandardMaterial({ color: 0xF6F1E8, roughness: 0.3 }), [0, 0.325, 0.143], [Math.PI / 2, 0, 0]);
  const cup = (color, x, y, z, turn, parent = group) => { const m = createMug(color, 0.62); m.position.set(x, y, z); m.rotation.y = turn; parent.add(m); };
  cup(0xF1E7D6, 0, 0.05, 0.075, 0.6, machine); cup(0xA8B9A0, -0.09, 0.395, -0.03, 2, machine); cup(0xC9785A, 0.02, 0.395, 0.02, 0.4, machine); cup(0xF1E7D6, 0.1, 0.395, -0.05, -1, machine);

  // Jar with beans, sugar bowl, plant
  put(group, turnedShape([[0, 0], [0.058, 0], [0.064, 0.012], [0.064, 0.11], [0.056, 0.125], [0, 0.125]], 32), new THREE.MeshStandardMaterial({ color: 0x4E342E, roughness: 0.95, bumpMap: knitGrain(), bumpScale: 3 }), [0.17, 0.815, -0.14]);
  put(group, turnedShape([[0.064, 0], [0.07, 0.01], [0.07, 0.15], [0.054, 0.18], [0.054, 0.195]], 32), new THREE.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 0.05, transparent: true, opacity: 0.28, side: THREE.DoubleSide }), [0.17, 0.813, -0.14]).castShadow = false;
  put(group, turnedShape([[0, 0], [0.054, 0], [0.057, 0.012], [0.05, 0.026], [0.014, 0.032], [0.018, 0.048], [0, 0.054]], 28), pale, [0.17, 1.005, -0.14]);
  put(group, turnedShape([[0, 0], [0.03, 0], [0.05, 0.03], [0.05, 0.05], [0.028, 0.068], [0.008, 0.074], [0.012, 0.086], [0, 0.092]], 28), glaze(0xE4B56C), [0.19, 0.813, 0.14]);
  const pot = createLeafyPot3D(0.4, 0xC9785A); pot.position.set(0.34, 0.813, -0.05); group.add(pot);
  return joinParts(group);
}

/**
 * 7. Brass telescope on a wooden tripod
 */
export function createTelescope3D() {
  const group = new THREE.Group(); const brass = metal(0xCFA95A, { roughness: 0.25 }); const wood = timber(0x6A4836); const dark = metal(0x2B2826, { metalness: 0.4 });
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5; const c = Math.cos(a); const s = Math.sin(a);
    put(group, limb([[c * 0.33, 0.03, s * 0.33], [c * 0.19, 0.5, s * 0.19], [c * 0.045, 0.98, s * 0.045]], (t) => 0.013 + t * 0.008, { steps: 12 }), wood);
    put(group, turnedShape([[0, 0], [0.011, 0.004], [0.017, 0.05], [0, 0.052]], 16), brass, [c * 0.337, 0, s * 0.337]);
    put(group, limb([[c * 0.21, 0.44, s * 0.21], [c * 0.1, 0.43, s * 0.1], [0, 0.45, 0]], 0.0055), brass);
  }
  put(group, turnedShape([[0, 0], [0.055, 0], [0.066, 0.02], [0.05, 0.045], [0.026, 0.06], [0.03, 0.09], [0, 0.1]], 32), brass, [0, 0.95, 0]);
  const tube = new THREE.Group(); tube.position.set(0, 1.12, 0); tube.rotation.set(0, Math.PI * 0.15, 0.42); group.add(tube);
  // Turned in one piece, thin at the eye and wide at the front, with a ring at every joint
  put(tube, turnedShape([[0, -0.44], [0.026, -0.44], [0.032, -0.425], [0.026, -0.4], [0.02, -0.385], [0.02, -0.29], [0.034, -0.275]], 32), dark, [0, 0, 0], [0, 0, -Math.PI / 2]);
  put(tube, turnedShape([[0.034, -0.285], [0.041, -0.275], [0.036, -0.26], [0.037, -0.07], [0.052, -0.055], [0.052, -0.035], [0.047, -0.02]], 36), brass, [0, 0, 0], [0, 0, -Math.PI / 2]);
  put(tube, turnedShape([[0.047, -0.03], [0.049, 0.1], [0.053, 0.3]], 36), timber(0x7A4526, { roughness: 0.3 }), [0, 0, 0], [0, 0, -Math.PI / 2]);
  put(tube, turnedShape([[0.053, 0.285], [0.062, 0.295], [0.062, 0.31], [0.058, 0.32], [0.066, 0.41], [0.07, 0.42], [0.064, 0.425], [0.056, 0.4], [0.05, 0.33]], 36), metal(0xCFA95A, { side: THREE.DoubleSide }), [0, 0, 0], [0, 0, -Math.PI / 2]);
  put(tube, turnedShape([[0, 0.402], [0.03, 0.398], [0.057, 0.385]], 32), new THREE.MeshStandardMaterial({ color: 0x7FB7CF, roughness: 0.05, metalness: 0.6, side: THREE.DoubleSide }), [0, 0, 0], [0, 0, -Math.PI / 2]);
  put(tube, new THREE.TorusGeometry(0.05, 0.009, 10, 36), dark, [0.01, 0, 0], [0, Math.PI / 2, 0]);
  put(tube, limb([[0.01, -0.05, 0], [0.005, -0.085, 0], [0, -0.1, 0]], 0.014), brass);
  put(tube, limb([[-0.2, 0.07, 0], [-0.08, 0.075, 0], [0.04, 0.08, 0]], 0.0125, { sides: 16 }), brass);
  return joinParts(group);
}

/**
 * 8. Painting of the two of you on an easel
 */
export function createPhotoEasel3D() {
  const group = new THREE.Group(); const wood = timber(0xBE9C78); const brass = metal(0xC9A35B);
  const beam = (from, to, w = 0.036) => { const a = new THREE.Vector3(...from); const b = new THREE.Vector3(...to); const m = put(group, panel(roundedRect(w, a.distanceTo(b), 0.008), 0.024, 0.005), wood, a.clone().add(b).multiplyScalar(0.5).toArray()); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize()); };
  beam([-0.31, 0, 0.03], [-0.045, 1.5, -0.1]); beam([0.31, 0, 0.03], [0.045, 1.5, -0.1]); beam([0, 0, -0.55], [0, 1.44, -0.12]);
  beam([-0.235, 0.42, 0], [0.235, 0.42, 0], 0.03);
  put(group, turnedShape([[0, -0.07], [0.009, -0.07], [0.009, 0.07], [0, 0.07]], 14, 2), brass, [0, 1.42, -0.1], [0, 0, Math.PI / 2]);
  put(group, slab(0.7, 0.028, 0.085, 0.012), wood, [0, 0.7, 0.005]); put(group, slab(0.7, 0.03, 0.014, 0.005), wood, [0, 0.725, 0.043]);
  const art = new THREE.Group(); art.position.set(0, 0.945, -0.012); art.rotation.x = -0.09; group.add(art);
  put(art, panel(roundedRect(0.6, 0.47, 0.012), 0.034, 0.008), fabric(0xF7F1E6));
  const painting = put(art, new THREE.PlaneGeometry(0.585, 0.455), new THREE.MeshStandardMaterial({ map: createCoupleCanvasTexture(), roughness: 0.85, bumpMap: weaveGrain(), bumpScale: 0.4 }), [0, 0, 0.0176]); painting.castShadow = false;
  put(group, slab(0.1, 0.05, 0.04, 0.008), wood, [0, 1.2, -0.05]);
  return joinParts(group);
}

function createCoupleCanvasTexture() {
  const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 400;
  const ctx = canvas.getContext('2d');
  // Two people on a hill in the evening, in broad strokes
  const sky = ctx.createLinearGradient(0, 0, 0, 300); sky.addColorStop(0, '#8FA9B8'); sky.addColorStop(0.55, '#F0C9A4'); sky.addColorStop(1, '#F3AE86');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 512, 400);
  let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 60; i++) { ctx.fillStyle = `rgba(255,${225 + rnd() * 25},${200 + rnd() * 40},${0.05 + rnd() * 0.12})`; ctx.beginPath(); ctx.ellipse(rnd() * 512, rnd() * 260, 30 + rnd() * 70, 3 + rnd() * 7, rnd() * 0.2 - 0.1, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#FBE3B4'; ctx.beginPath(); ctx.arc(352, 178, 42, 0, 7); ctx.fill();
  [['#A9A58C', 262, 34], ['#7C8F72', 296, 26], ['#566F57', 336, 20]].forEach(([color, y, tall], k) => { ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, 400); for (let x = 0; x <= 512; x += 8) ctx.lineTo(x, y - Math.sin(x / 90 + k * 1.9) * tall); ctx.lineTo(512, 400); ctx.fill(); });
  for (const [x, color, hair, lean] of [[222, '#34445C', '#3A2820', 0.09], [268, '#C9785A', '#6A4030', -0.09]]) {
    ctx.save(); ctx.translate(x, 330); ctx.rotate(lean); ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(-27, 26); ctx.bezierCurveTo(-30, -26, -18, -44, 0, -44); ctx.bezierCurveTo(18, -44, 30, -26, 27, 26); ctx.fill();
    ctx.fillStyle = hair; ctx.beginPath(); ctx.arc(0, -61, 20, 0, 7); ctx.fill(); ctx.restore();
  }
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 9. Arched floor lamp
 */
export function createFloorLamp3D() {
  const group = new THREE.Group(); const stand = metal(0x3A4657, { metalness: 0.5 }); const brass = metal(0xC9A35B);
  put(group, turnedShape([[0, 0], [0.22, 0], [0.235, 0.014], [0.2, 0.036], [0.05, 0.046], [0.026, 0.08], [0, 0.08]], 44), stand);
  put(group, limb([[0, 0.05, 0], [-0.03, 0.7, 0], [0, 1.4, 0], [0.16, 1.76, 0], [0.34, 1.78, 0], [0.4, 1.68, 0]], 0.0125, { steps: 44 }), stand);
  put(group, turnedShape([[0, 0], [0.022, 0], [0.028, 0.03], [0.014, 0.05], [0, 0.05]], 24), brass, [0.4, 1.64, 0]);
  put(group, turnedShape([[0.225, 0], [0.222, 0.012], [0.19, 0.1], [0.12, 0.18], [0.04, 0.21], [0.02, 0.212], [0.036, 0.203], [0.112, 0.172], [0.18, 0.096], [0.216, 0]], 44, 4), glaze(0xFBF4E4, { roughness: 0.6, emissive: 0xFFC877, emissiveIntensity: 0.22 }), [0.4, 1.45, 0]);
  put(group, clump(0.052, 0, 1.1), new THREE.MeshBasicMaterial({ color: 0xFFF0C8 }), [0.4, 1.53, 0]).castShadow = false;
  put(group, limb([[0.33, 1.47, 0.1], [0.33, 1.38, 0.1], [0.33, 1.3, 0.1]], 0.0025, { sides: 6 }), brass); put(group, turnedShape([[0, 0], [0.008, 0.006], [0.005, 0.026], [0, 0.028]], 14), brass, [0.33, 1.276, 0.1]);
  const light = new THREE.PointLight(0xFFE8B3, 1.1, 4.0); light.position.set(0.40, 1.42, 0); group.add(light);
  return joinParts(group);
}

/**
 * 10. Monstera, or a bonsai in bloom
 */
export const createPlantPot3D = (plantType = 'monstera') => (plantType === 'bonsai' ? createBonsai3D(0.85) : createMonstera3D());

/**
 * 11. Woody & Buzz Lightyear Buddy Figurines 🤠🚀
 */
export function createToyWoodyBuzz3D() {
  const group = new THREE.Group();

  // Wooden toy display block pedestal
  const pedMat = new THREE.MeshStandardMaterial({ color: 0xD8B892, roughness: 0.6 });
  const pedestal = new THREE.Mesh(softBox(0.7, 0.08, 0.4), pedMat);
  pedestal.position.set(0, 0.04, 0);
  pedestal.castShadow = true;
  pedestal.receiveShadow = true;
  group.add(pedestal);

  // --- WOODY (Left side, x = -0.18) ---
  const woody = new THREE.Group();
  woody.position.set(-0.18, 0.08, 0);

  // Boots (Brown with spurs)
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x5D3A1A, roughness: 0.7 });
  const bootL = new THREE.Mesh(softBox(0.06, 0.08, 0.09), bootMat);
  bootL.position.set(-0.05, 0.04, 0.01);
  const bootR = new THREE.Mesh(softBox(0.06, 0.08, 0.09), bootMat);
  bootR.position.set(0.05, 0.04, 0.01);
  woody.add(bootL, bootR);

  // Blue Jeans
  const jeansMat = new THREE.MeshStandardMaterial({ color: 0x2A52BE, roughness: 0.8 });
  const legL = new THREE.Mesh(softRound(0.028, 0.028, 0.22, 10), jeansMat);
  legL.position.set(-0.05, 0.18, 0);
  const legR = new THREE.Mesh(softRound(0.028, 0.028, 0.22, 10), jeansMat);
  legR.position.set(0.05, 0.18, 0);
  woody.add(legL, legR);

  // Yellow & Red Checkered Shirt
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0xE8A725, roughness: 0.7 });
  const torso = new THREE.Mesh(softBox(0.16, 0.22, 0.10), shirtMat);
  torso.position.set(0, 0.38, 0);
  torso.castShadow = true;
  woody.add(torso);

  // Cowhide Vest (White with black print)
  const vestMat = new THREE.MeshStandardMaterial({ color: 0xFDFBF7, roughness: 0.8 });
  const vest = new THREE.Mesh(softBox(0.17, 0.20, 0.11), vestMat);
  vest.position.set(0, 0.38, 0);
  woody.add(vest);

  // Gold Sheriff Star Badge
  const starMat = new THREE.MeshStandardMaterial({ color: 0xFFD700, metalness: 0.7, roughness: 0.3 });
  const badge = new THREE.Mesh(softRound(0.02, 0.02, 0.01, 5), starMat);
  badge.rotation.x = Math.PI / 2;
  badge.position.set(-0.04, 0.43, 0.06);
  woody.add(badge);

  // Red Bandana
  const redMat = new THREE.MeshStandardMaterial({ color: 0xD32F2F, roughness: 0.6 });
  const bandana = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.016, 8, 16), redMat);
  bandana.rotation.x = Math.PI / 2;
  bandana.position.set(0, 0.49, 0);
  woody.add(bandana);

  // Head
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xF8D7B8, roughness: 0.6 });
  const head = new THREE.Mesh(softBall(0.065, 16, 14), skinMat);
  head.position.set(0, 0.56, 0);
  woody.add(head);

  // Woody's Cowboy Hat (Brim + Crown)
  const hatMat = new THREE.MeshStandardMaterial({ color: 0x8B4513, roughness: 0.7 });
  const hatBrim = new THREE.Mesh(softRound(0.13, 0.13, 0.015, 20), hatMat);
  hatBrim.position.set(0, 0.61, 0);
  const hatCrown = new THREE.Mesh(softRound(0.06, 0.075, 0.08, 16), hatMat);
  hatCrown.position.set(0, 0.65, 0);
  woody.add(hatBrim, hatCrown);

  group.add(woody);

  // --- BUZZ LIGHTYEAR (Right side, x = 0.18) ---
  const buzz = new THREE.Group();
  buzz.position.set(0.18, 0.08, 0);

  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xF4F6F8, roughness: 0.4 });
  const greenMat = new THREE.MeshStandardMaterial({ color: 0x22C55E, roughness: 0.5 });
  const purpleMat = new THREE.MeshStandardMaterial({ color: 0x8B5CF6, roughness: 0.5 });

  // Boots (White with Green trim)
  const bBootL = new THREE.Mesh(softBox(0.07, 0.08, 0.10), whiteMat);
  bBootL.position.set(-0.06, 0.04, 0.01);
  const bBootR = new THREE.Mesh(softBox(0.07, 0.08, 0.10), whiteMat);
  bBootR.position.set(0.06, 0.04, 0.01);
  buzz.add(bBootL, bBootR);

  // Legs with green knee pads
  const bLegL = new THREE.Mesh(softRound(0.035, 0.035, 0.18, 12), whiteMat);
  bLegL.position.set(-0.06, 0.16, 0);
  const bLegR = new THREE.Mesh(softRound(0.035, 0.035, 0.18, 12), whiteMat);
  bLegR.position.set(0.06, 0.16, 0);
  const kneeL = new THREE.Mesh(softBall(0.038, 8, 8), greenMat);
  kneeL.position.set(-0.06, 0.14, 0.02);
  const kneeR = new THREE.Mesh(softBall(0.038, 8, 8), greenMat);
  kneeR.position.set(0.06, 0.14, 0.02);
  buzz.add(bLegL, bLegR, kneeL, kneeR);

  // Torso / Space Armor (White base, Green chest plate, red laser button)
  const bTorso = new THREE.Mesh(softBox(0.20, 0.22, 0.14), whiteMat);
  bTorso.position.set(0, 0.35, 0);
  bTorso.castShadow = true;
  buzz.add(bTorso);

  const chestPlate = new THREE.Mesh(softBox(0.21, 0.12, 0.15), greenMat);
  chestPlate.position.set(0, 0.40, 0);
  buzz.add(chestPlate);

  // Laser button (Red)
  const redBtn = new THREE.Mesh(softRound(0.015, 0.015, 0.01, 10), redMat);
  redBtn.rotation.x = Math.PI / 2;
  redBtn.position.set(0.06, 0.42, 0.08);
  buzz.add(redBtn);

  // Space Ranger Wings (Folded behind back)
  const wingMat = new THREE.MeshStandardMaterial({ color: 0x8B5CF6, roughness: 0.5 });
  const wings = new THREE.Mesh(softBox(0.38, 0.10, 0.03), wingMat);
  wings.position.set(0, 0.38, -0.09);
  buzz.add(wings);

  // Purple Balaclava / Head
  const bHead = new THREE.Mesh(softBall(0.07, 16, 14), purpleMat);
  bHead.position.set(0, 0.52, 0);
  const bFace = new THREE.Mesh(softBall(0.055, 14, 12), skinMat);
  bFace.position.set(0, 0.52, 0.02);
  buzz.add(bHead, bFace);

  // Visor Ring & Clear Spherical Bubble Visor Dome covering the face
  const visorRing = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.012, 8, 16), whiteMat);
  visorRing.rotation.x = Math.PI / 2;
  visorRing.position.set(0, 0.47, 0);
  buzz.add(visorRing);

  const bVisorMat = new THREE.MeshStandardMaterial({
    color: 0xDDF2FD,
    transparent: true,
    opacity: 0.42,
    roughness: 0.1,
    metalness: 0.15,
    depthWrite: false,
  });
  const bVisor = new THREE.Mesh(softBall(0.082, 18, 16), bVisorMat);
  bVisor.position.set(0, 0.52, 0.01);
  buzz.add(bVisor);

  group.add(buzz);
  return group;
}

/**
 * 12. Rex the Gentle Dinosaur 🦖
 */
export function createToyRex3D() {
  const group = new THREE.Group();
  const dinoGreenMat = new THREE.MeshStandardMaterial({ color: 0x4AA843, roughness: 0.65 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0x76C86F, roughness: 0.7 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xFDFBF7, roughness: 0.4 });
  const blackMat = new THREE.MeshBasicMaterial({ color: 0x1A1A1A });

  // Plump Body
  const body = new THREE.Mesh(softBall(0.24, 18, 16), dinoGreenMat);
  body.scale.set(1.0, 1.25, 1.15);
  body.position.set(0, 0.32, 0);
  body.castShadow = true;
  group.add(body);

  // Lighter Belly
  const belly = new THREE.Mesh(softBall(0.22, 16, 14), bellyMat);
  belly.scale.set(0.85, 1.1, 0.7);
  belly.position.set(0, 0.30, 0.12);
  group.add(belly);

  // Tail
  const tailBase = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.35, 14), dinoGreenMat);
  tailBase.rotation.x = -Math.PI / 2.6;
  tailBase.position.set(0, 0.22, -0.28);
  const tailTip = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.25, 12), dinoGreenMat);
  tailTip.rotation.x = -Math.PI / 3.2;
  tailTip.position.set(0, 0.30, -0.52);
  group.add(tailBase, tailTip);

  // Head & Snout
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.58, 0.14);

  const skull = new THREE.Mesh(softBall(0.17, 16, 14), dinoGreenMat);
  skull.scale.set(1.0, 1.1, 1.25);
  headGroup.add(skull);

  const snout = new THREE.Mesh(softBox(0.22, 0.16, 0.22), dinoGreenMat);
  snout.position.set(0, -0.02, 0.14);
  headGroup.add(snout);

  // Mouth & Pointy teeth
  const mouth = new THREE.Mesh(softBox(0.19, 0.05, 0.16), blackMat);
  mouth.position.set(0, -0.06, 0.16);
  headGroup.add(mouth);

  for (let i = -0.07; i <= 0.07; i += 0.035) {
    const toothTop = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.025, 4), whiteMat);
    toothTop.rotation.x = Math.PI;
    toothTop.position.set(i, -0.035, 0.23);
    headGroup.add(toothTop);
  }

  // Goofy Eyes
  for (const side of [-1, 1]) {
    const eyeWhite = new THREE.Mesh(softBall(0.045, 10, 10), whiteMat);
    eyeWhite.position.set(side * 0.10, 0.08, 0.16);
    const pupil = new THREE.Mesh(softBall(0.022, 8, 8), blackMat);
    pupil.position.set(side * 0.10, 0.08, 0.20);
    headGroup.add(eyeWhite, pupil);
  }
  group.add(headGroup);

  // Tiny Arms
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(softRound(0.03, 0.022, 0.14, 8), dinoGreenMat);
    arm.rotation.z = side * -0.5;
    arm.rotation.x = 0.8;
    arm.position.set(side * 0.19, 0.38, 0.16);
    group.add(arm);
  }

  // Sturdy Legs
  for (const side of [-1, 1]) {
    const thigh = new THREE.Mesh(softBall(0.12, 12, 12), dinoGreenMat);
    thigh.scale.set(0.8, 1.2, 1.0);
    thigh.position.set(side * 0.18, 0.18, -0.02);

    const foot = new THREE.Mesh(softBox(0.13, 0.08, 0.18), dinoGreenMat);
    foot.position.set(side * 0.18, 0.04, 0.06);
    foot.castShadow = true;
    group.add(thigh, foot);
  }

  return group;
}

/**
 * 13. Hamm the Piggy Bank 🐷
 */
export function createToyHamm3D() {
  const group = new THREE.Group();
  const pinkMat = new THREE.MeshStandardMaterial({ color: 0xF8B0D3, roughness: 0.55 });
  const darkPinkMat = new THREE.MeshStandardMaterial({ color: 0xEE7DAF, roughness: 0.6 });
  const blackMat = new THREE.MeshBasicMaterial({ color: 0x1A1A1A });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xFFD700, metalness: 0.8, roughness: 0.25 });

  // Plump Piggy Body
  const body = new THREE.Mesh(softBall(0.24, 18, 16), pinkMat);
  body.scale.set(1.15, 1.0, 1.4);
  body.position.set(0, 0.24, 0);
  body.castShadow = true;
  group.add(body);

  // Snout (Cylinder with 2 nostrils)
  const snout = new THREE.Mesh(softRound(0.08, 0.085, 0.08, 16), darkPinkMat);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, 0.22, 0.35);
  group.add(snout);

  for (const side of [-1, 1]) {
    const nostril = new THREE.Mesh(softBall(0.016, 6, 6), blackMat);
    nostril.position.set(side * 0.032, 0.22, 0.395);
    group.add(nostril);
  }

  // Eyes
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(softBall(0.022, 8, 8), blackMat);
    eye.position.set(side * 0.09, 0.30, 0.26);
    group.add(eye);
  }

  // Floppy Ears
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.12, 10), darkPinkMat);
    ear.rotation.z = side * -0.6;
    ear.rotation.x = -0.3;
    ear.position.set(side * 0.16, 0.40, 0.12);
    group.add(ear);
  }

  // Coin Slot on top with shiny Gold Coin!
  const slot = new THREE.Mesh(softBox(0.12, 0.015, 0.035), blackMat);
  slot.position.set(0, 0.48, -0.04);
  const coin = new THREE.Mesh(softRound(0.05, 0.05, 0.015, 16), goldMat);
  coin.rotation.z = Math.PI / 2;
  coin.position.set(0, 0.51, -0.04);
  group.add(slot, coin);

  // Curly Pig Tail
  const tail = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.014, 8, 16, Math.PI * 1.5), pinkMat);
  tail.position.set(0, 0.26, -0.35);
  tail.rotation.y = Math.PI / 2;
  group.add(tail);

  // 4 Stubby Feet
  for (const dx of [-0.14, 0.14]) {
    for (const dz of [-0.16, 0.16]) {
      const foot = new THREE.Mesh(softRound(0.042, 0.038, 0.10, 10), pinkMat);
      foot.position.set(dx, 0.05, dz);
      foot.castShadow = true;
      group.add(foot);
    }
  }

  return group;
}

/**
 * 14. Slinky Dog Coil Figurine 🐕
 */
export function createToySlinky3D() {
  const group = new THREE.Group();
  const brownMat = new THREE.MeshStandardMaterial({ color: 0x965A2C, roughness: 0.7 });
  const darkBrownMat = new THREE.MeshStandardMaterial({ color: 0x543216, roughness: 0.8 });
  const metalSpringMat = new THREE.MeshStandardMaterial({ color: 0xDCDCDC, metalness: 0.9, roughness: 0.2 });
  const greenCollarMat = new THREE.MeshStandardMaterial({ color: 0x16A34A, roughness: 0.5 });
  const blackMat = new THREE.MeshBasicMaterial({ color: 0x1A1A1A });

  // Front Chest & Head
  const frontGroup = new THREE.Group();
  frontGroup.position.set(0, 0, 0.18);

  const chest = new THREE.Mesh(softBall(0.12, 14, 12), brownMat);
  chest.position.set(0, 0.18, 0);
  frontGroup.add(chest);

  // Green collar
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.02, 8, 16), greenCollarMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.24, 0.04);
  frontGroup.add(collar);

  // Dog Head & Muzzle
  const head = new THREE.Mesh(softBall(0.11, 14, 12), brownMat);
  head.position.set(0, 0.32, 0.08);
  frontGroup.add(head);

  const snout = new THREE.Mesh(softRound(0.05, 0.065, 0.12, 12), brownMat);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, 0.28, 0.18);
  const nose = new THREE.Mesh(softBall(0.028, 8, 8), blackMat);
  nose.position.set(0, 0.30, 0.24);
  frontGroup.add(snout, nose);

  // Floppy ears
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(softBox(0.04, 0.18, 0.03), darkBrownMat);
    ear.rotation.z = side * 0.3;
    ear.position.set(side * 0.10, 0.28, 0.06);
    frontGroup.add(ear);
  }

  // Front Paws
  for (const side of [-1, 1]) {
    const paw = new THREE.Mesh(softRound(0.03, 0.035, 0.12, 8), brownMat);
    paw.position.set(side * 0.08, 0.06, 0.03);
    paw.castShadow = true;
    frontGroup.add(paw);
  }
  group.add(frontGroup);

  // Coiled Slinky Spring Body
  for (let i = 0; i < 7; i++) {
    const zPos = 0.12 - i * 0.055;
    const springRing = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.012, 8, 20), metalSpringMat);
    springRing.position.set(0, 0.18, zPos);
    group.add(springRing);
  }

  // Hindquarters & Back Paws
  const backGroup = new THREE.Group();
  backGroup.position.set(0, 0, -0.26);

  const butt = new THREE.Mesh(softBall(0.11, 14, 12), brownMat);
  butt.position.set(0, 0.18, 0);
  backGroup.add(butt);

  // Spring Tail with ball tip
  const tailPole = new THREE.Mesh(softRound(0.008, 0.008, 0.14, 6), metalSpringMat);
  tailPole.rotation.x = -0.6;
  tailPole.position.set(0, 0.26, -0.06);
  const tailBall = new THREE.Mesh(softBall(0.022, 8, 8), darkBrownMat);
  tailBall.position.set(0, 0.32, -0.10);
  backGroup.add(tailPole, tailBall);

  // Back Paws
  for (const side of [-1, 1]) {
    const paw = new THREE.Mesh(softRound(0.03, 0.035, 0.12, 8), brownMat);
    paw.position.set(side * 0.08, 0.06, -0.02);
    paw.castShadow = true;
    backGroup.add(paw);
  }
  group.add(backGroup);

  return group;
}

/**
 * 15. Forky Handmade Spork Pal 🍴
 */
export function createToyForky3D() {
  const group = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xFDFBF7, roughness: 0.3 });
  const redPipeMat = new THREE.MeshStandardMaterial({ color: 0xEF4444, roughness: 0.9 });
  const woodStickMat = new THREE.MeshStandardMaterial({ color: 0xEAD8C2, roughness: 0.7 });
  const clayMat = new THREE.MeshStandardMaterial({ color: 0xE2E8F0, roughness: 0.8 });
  const blackMat = new THREE.MeshBasicMaterial({ color: 0x1A1A1A });

  // Play-Dough Clay Mound Base
  const clay = new THREE.Mesh(softRound(0.08, 0.11, 0.05, 14), clayMat);
  clay.position.set(0, 0.025, 0);
  clay.castShadow = true;
  group.add(clay);

  // Broken Popsicle Sticks
  for (const side of [-1, 1]) {
    const stick = new THREE.Mesh(softBox(0.035, 0.012, 0.15), woodStickMat);
    stick.position.set(side * 0.045, 0.01, 0.02);
    stick.rotation.y = side * 0.3;
    group.add(stick);
  }

  // Rainbow arc on right stick
  const rainbow = new THREE.Mesh(
    new THREE.TorusGeometry(0.025, 0.008, 6, 12, Math.PI),
    new THREE.MeshBasicMaterial({ color: 0x3B82F6 })
  );
  rainbow.rotation.x = -Math.PI / 2;
  rainbow.position.set(0.045, 0.02, 0.03);
  group.add(rainbow);

  // Spork Stem
  const stem = new THREE.Mesh(softRound(0.02, 0.022, 0.36, 10), whiteMat);
  stem.position.set(0, 0.22, 0);
  group.add(stem);

  // Spork Head & Tines
  const sporkHead = new THREE.Mesh(softBall(0.09, 14, 12), whiteMat);
  sporkHead.scale.set(1.0, 1.25, 0.35);
  sporkHead.position.set(0, 0.44, 0);
  group.add(sporkHead);

  for (let i = -3; i <= 3; i += 2) {
    const tine = new THREE.Mesh(softBox(0.016, 0.06, 0.02), whiteMat);
    tine.position.set(i * 0.022, 0.54, 0);
    group.add(tine);
  }

  // Googly Eyes (Mismatched sizes!)
  const eyeL = new THREE.Mesh(softBall(0.028, 8, 8), whiteMat);
  eyeL.position.set(-0.03, 0.46, 0.035);
  const pupilL = new THREE.Mesh(softBall(0.014, 6, 6), blackMat);
  pupilL.position.set(-0.03, 0.46, 0.055);

  const eyeR = new THREE.Mesh(softBall(0.019, 8, 8), whiteMat);
  eyeR.position.set(0.03, 0.47, 0.035);
  const pupilR = new THREE.Mesh(softBall(0.009, 6, 6), blackMat);
  pupilR.position.set(0.03, 0.47, 0.05);

  group.add(eyeL, pupilL, eyeR, pupilR);

  // Red Pipe Cleaner Arms
  const armL = new THREE.Mesh(softRound(0.009, 0.009, 0.24, 6), redPipeMat);
  armL.rotation.z = 1.1;
  armL.position.set(-0.12, 0.30, 0);

  const armR = new THREE.Mesh(softRound(0.009, 0.009, 0.24, 6), redPipeMat);
  armR.rotation.z = -0.9;
  armR.rotation.x = 0.4;
  armR.position.set(0.12, 0.34, 0.04);
  group.add(armL, armR);

  return group;
}

/**
 * 16. Buzz Space Ranger Laser Lamp (Glowing Cosmic Green Light!) 🚀💡
 */
export function createToySpaceLamp3D() {
  const group = new THREE.Group();

  // Launchpad base
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x1E293B, metalness: 0.6, roughness: 0.4 });
  const purpleMat = new THREE.MeshStandardMaterial({ color: 0x8B5CF6, roughness: 0.4 });

  const base = new THREE.Mesh(softRound(0.20, 0.24, 0.08, 20), baseMat);
  base.position.set(0, 0.04, 0);
  base.castShadow = true;
  group.add(base);

  // Chrome support pillar
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xE2E8F0, metalness: 0.9, roughness: 0.1 });
  const pillar = new THREE.Mesh(softRound(0.035, 0.045, 0.55, 14), chromeMat);
  pillar.position.set(0, 0.34, 0);
  group.add(pillar);

  // Purple ring trim
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.10, 0.02, 8, 20), purpleMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.set(0, 0.58, 0);
  group.add(ring);

  // Glowing Space Visor Globe
  const globeGeo = softBall(0.16, 20, 16);
  const globeMat = new THREE.MeshStandardMaterial({
    color: 0x4ADE80,
    emissive: 0x22C55E,
    emissiveIntensity: 1.8,
    transparent: true,
    opacity: 0.88,
    roughness: 0.15
  });
  const globe = new THREE.Mesh(globeGeo, globeMat);
  globe.position.set(0, 0.72, 0);
  group.add(globe);

  // Real 3D Point Light for the room!
  const lampLight = new THREE.PointLight(0x22C55E, 1.4, 4.5);
  lampLight.position.set(0, 0.72, 0);
  group.add(lampLight);

  return group;
}

/**
 * 17. "The Claw" Neon Arcade Light 👽💡
 */
export function createToyAlienClawLamp3D() {
  const group = new THREE.Group();

  // Heavy Stand
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.3 });
  const silverMat = new THREE.MeshStandardMaterial({ color: 0xE2E8F0, metalness: 0.9, roughness: 0.1 });

  const standBase = new THREE.Mesh(softRound(0.22, 0.26, 0.06, 20), metalMat);
  standBase.position.set(0, 0.03, 0);
  group.add(standBase);

  // Arched Pole
  const vertical = new THREE.Mesh(softRound(0.025, 0.025, 0.9, 12), metalMat);
  vertical.position.set(-0.16, 0.48, 0);
  group.add(vertical);

  const horizontal = new THREE.Mesh(softRound(0.025, 0.025, 0.26, 12), metalMat);
  horizontal.rotation.z = Math.PI / 2;
  horizontal.position.set(-0.04, 0.92, 0);
  group.add(horizontal);

  // The 3-Pronged Crane Claw
  const clawGroup = new THREE.Group();
  clawGroup.position.set(0.08, 0.85, 0);

  const clawHub = new THREE.Mesh(softRound(0.05, 0.05, 0.04, 12), silverMat);
  clawGroup.add(clawHub);

  for (let i = 0; i < 3; i++) {
    const prong = new THREE.Mesh(softBox(0.016, 0.12, 0.03), silverMat);
    const ang = (i * Math.PI * 2) / 3;
    prong.position.set(Math.cos(ang) * 0.05, -0.06, Math.sin(ang) * 0.05);
    prong.rotation.z = Math.cos(ang) * -0.3;
    prong.rotation.x = Math.sin(ang) * 0.3;
    clawGroup.add(prong);
  }
  group.add(clawGroup);

  // Glowing Cosmic Star Orb held by The Claw
  const orb = new THREE.Mesh(
    softBall(0.07, 16, 16),
    new THREE.MeshStandardMaterial({
      color: 0x93E02A,
      emissive: 0x76C820,
      emissiveIntensity: 2.0
    })
  );
  orb.position.set(0.08, 0.73, 0);
  group.add(orb);

  // Mini Little Green Alien buddy underneath looking up!
  const alienMat = new THREE.MeshStandardMaterial({ color: 0x98E02C, roughness: 0.6 });
  const blueMat = new THREE.MeshStandardMaterial({ color: 0x1E40AF, roughness: 0.5 });

  const alienBody = new THREE.Mesh(softRound(0.06, 0.07, 0.14, 12), blueMat);
  alienBody.position.set(0.08, 0.12, 0);

  const alienHead = new THREE.Mesh(softBall(0.08, 14, 12), alienMat);
  alienHead.scale.set(1.25, 0.8, 0.9);
  alienHead.position.set(0.08, 0.24, 0);
  alienHead.rotation.x = -0.4; // Looking up at the claw!

  // Antenna
  const antenna = new THREE.Mesh(softRound(0.008, 0.008, 0.08, 6), alienMat);
  antenna.position.set(0.08, 0.33, -0.02);
  const ball = new THREE.Mesh(softBall(0.018, 6, 6), alienMat);
  ball.position.set(0.08, 0.37, -0.02);

  group.add(alienBody, alienHead, antenna, ball);

  // Real Arcade Spotlight
  const clawLight = new THREE.PointLight(0x93E02A, 1.2, 3.8);
  clawLight.position.set(0.08, 0.72, 0);
  group.add(clawLight);

  return group;
}

/**
 * 18. Pixar Luxo Star Ball & Desk Lamp ⭐💡
 */
export function createToyPixarBall3D() {
  const group = new THREE.Group();

  // Procedural Pixar Ball Canvas Texture (Yellow base, Blue equator stripe, Red star)
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Yellow base
  ctx.fillStyle = '#FFD200';
  ctx.fillRect(0, 0, 256, 256);

  // Thick Blue stripe through equator
  ctx.fillStyle = '#0055A5';
  ctx.fillRect(0, 95, 256, 66);

  // Red star in center
  ctx.fillStyle = '#DE2910';
  ctx.beginPath();
  const cx = 128, cy = 128, rOuter = 38, rInner = 16;
  for (let i = 0; i < 5; i++) {
    const aOuter = (i * 4 * Math.PI) / 5 - Math.PI / 2;
    const aInner = aOuter + Math.PI / 5;
    ctx.lineTo(cx + Math.cos(aOuter) * rOuter, cy + Math.sin(aOuter) * rOuter);
    ctx.lineTo(cx + Math.cos(aInner) * rInner, cy + Math.sin(aInner) * rInner);
  }
  ctx.closePath();
  ctx.fill();

  const ballTex = new THREE.CanvasTexture(canvas);
  const ballMat = new THREE.MeshStandardMaterial({ map: ballTex, roughness: 0.35 });

  const ballMesh = new THREE.Mesh(softBall(0.20, 24, 20), ballMat);
  ballMesh.position.set(-0.12, 0.20, 0);
  ballMesh.rotation.z = 0.25;
  ballMesh.rotation.y = 0.6;
  ballMesh.castShadow = true;
  group.add(ballMesh);

  // Luxo-style Architect Desk Lamp next to it
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x94A3B8, metalness: 0.7, roughness: 0.3 });
  const lampBase = new THREE.Mesh(softRound(0.12, 0.14, 0.03, 16), metalMat);
  lampBase.position.set(0.18, 0.015, 0);
  group.add(lampBase);

  // Articulated Arm
  const arm1 = new THREE.Mesh(softRound(0.012, 0.012, 0.35, 8), metalMat);
  arm1.rotation.z = -0.35;
  arm1.position.set(0.12, 0.16, 0);

  const arm2 = new THREE.Mesh(softRound(0.012, 0.012, 0.32, 8), metalMat);
  arm2.rotation.z = 0.45;
  arm2.position.set(0.06, 0.38, 0);

  // Lamp Shade pointing down at the ball
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.16, 16, 1, true), metalMat);
  shade.rotation.z = 0.75;
  shade.position.set(-0.02, 0.46, 0);

  group.add(arm1, arm2, shade);

  // Warm Reading Light
  const lampLight = new THREE.PointLight(0xFFF1C5, 1.2, 3.5);
  lampLight.position.set(-0.04, 0.44, 0);
  group.add(lampLight);

  return group;
}

/**
 * The picture on a TV: the video of the song that is playing, or a dark screen when it is off.
 * A YouTube video is a separate layer on top (see VirtualWorld), so here it only needs a dark background.
 */
function createTVScreenManager(isRetro = false) {
  const canvas = document.createElement('canvas');
  canvas.width = isRetro ? 480 : 560;
  canvas.height = isRetro ? 332 : 318;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  const { width, height } = canvas;
  let last = -1;
  let shown = '';

  const manager = {
    texture,
    inView: true, // set each time the screen is really drawn; no picture is made for a TV behind you
    update(time, { on, music }, ...lights) {
      if (time - last < 0.04) return;
      last = time;
      const glow = on && music && manager.inView ? drawSongOnTV(ctx, width, height, performance.now()) : null;
      if (on && music && !manager.inView) return;
      manager.inView = false;
      if (glow) {
        shown = 'music';
        const [r, g, b] = glow.map((v) => v / 255);
        lights.forEach((light, i) => { light.color.setRGB(r, g, b, THREE.SRGBColorSpace); light.intensity = i ? 0.9 : 1.2; });
        if (isRetro) {
          ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
          for (let y = 0; y < height; y += 4) ctx.fillRect(0, y, width, 1.5);
        }
        texture.needsUpdate = true;
        return;
      }
      const state = on ? 'video' : 'off';
      if (shown === state) return;
      shown = state;
      ctx.fillStyle = on ? '#14110f' : '#08090c';
      ctx.fillRect(0, 0, width, height);
      lights.forEach((light, i) => { light.color.set(0xBFD6EE); light.intensity = on ? (i ? 0.9 : 1.2) : 0; });
      texture.needsUpdate = true;
    }
  };
  return manager;
}

/**
 * 18. Vintage Retro Woodgrain CRT Box TV (With Rabbit Ears & Tactile Dials)
 * User can choose in decoration catalog to place in the room!
 */
export function createRetroTV3D() {
  const group = new THREE.Group();

  // Materials
  const woodCabinetMat = new THREE.MeshStandardMaterial({
    color: 0x5D381E, // Rich teak / walnut
    roughness: 0.6,
    metalness: 0.1
  });
  const darkBezelMat = new THREE.MeshStandardMaterial({
    color: 0x221B16,
    roughness: 0.5
  });
  const brassKnobMat = new THREE.MeshStandardMaterial({
    color: 0xD4AF37,
    roughness: 0.3,
    metalness: 0.8
  });
  const chromeAntennaMat = new THREE.MeshStandardMaterial({
    color: 0xD0D5DD,
    roughness: 0.15,
    metalness: 0.9
  });
  const speakerGrilleMat = new THREE.MeshStandardMaterial({
    color: 0x1A1410,
    roughness: 0.8
  });

  // 1. Tapered Mid-Century Wooden Legs (Height ~0.35m)
  const legGeo = softRound(0.022, 0.014, 0.36, 8);
  const legPositions = [
    { x: -0.38, z: 0.18, rotZ: 0.18, rotX: -0.15 },
    { x: 0.38, z: 0.18, rotZ: -0.18, rotX: -0.15 },
    { x: -0.38, z: -0.18, rotZ: 0.18, rotX: 0.15 },
    { x: 0.38, z: -0.18, rotZ: -0.18, rotX: 0.15 },
  ];

  legPositions.forEach(pos => {
    const leg = new THREE.Mesh(legGeo, woodCabinetMat);
    leg.position.set(pos.x, 0.17, pos.z);
    leg.rotation.z = pos.rotZ;
    leg.rotation.x = pos.rotX;
    leg.castShadow = true;
    group.add(leg);

    // Brass foot cap
    const cap = new THREE.Mesh(
      softRound(0.016, 0.016, 0.05, 8),
      brassKnobMat
    );
    cap.position.set(pos.x * 1.08, 0.025, pos.z * 1.08);
    group.add(cap);
  });

  // 2. Main Retro TV Wooden Cabinet Box
  // Base at y = 0.35, Body height = 0.54, depth = 0.46, width = 0.96
  const cabinetCenterY = 0.62;
  const cabinet = new THREE.Mesh(
    panel(roundedRect(0.96, 0.54, 0.1), 0.46, 0.035),
    woodCabinetMat
  );
  cabinet.position.set(0, cabinetCenterY, 0);
  cabinet.castShadow = true;
  cabinet.receiveShadow = true;
  group.add(cabinet);

  // Cabinet Top Trim Molding
  const topTrim = new THREE.Mesh(
    softBox(0.99, 0.03, 0.49),
    woodCabinetMat
  );
  topTrim.position.set(0, cabinetCenterY + 0.27, 0);
  topTrim.castShadow = true;
  group.add(topTrim);

  // 3. Front Face Inset & CRT Screen Frame
  const frontInset = new THREE.Mesh(
    panel(roundedRect(0.90, 0.48, 0.075), 0.04, 0.014),
    darkBezelMat
  );
  frontInset.position.set(0, cabinetCenterY, 0.22);
  group.add(frontInset);

  // 4. CRT Curved Tube Screen with Dynamic Canvas
  const screenManager = createTVScreenManager(true);
  const screenMat = new THREE.MeshBasicMaterial({
    map: screenManager.texture
  });
  // Curved CRT face (curved cylinder slice or flat screen)
  const screenMesh = new THREE.Mesh(
    softBox(0.58, 0.40, 0.02),
    screenMat
  );
  screenMesh.position.set(-0.12, cabinetCenterY, 0.245);
  screenMesh.onBeforeRender = () => { screenManager.inView = true; };
  group.add(screenMesh);

  // Protective curved glass gloss rim
  const glassRim = new THREE.Mesh(
    new THREE.RingGeometry(0.24, 0.26, 24),
    new THREE.MeshStandardMaterial({ color: 0x443322, roughness: 0.3 })
  );
  glassRim.position.set(-0.12, cabinetCenterY, 0.25);

  // 5. Side Control Panel (Dials, Power Lamp & Speaker Grille)
  const panelX = 0.28;

  // Upper Channel Tuning Dial
  const dialUpper = new THREE.Mesh(
    softRound(0.042, 0.042, 0.028, 16),
    brassKnobMat
  );
  dialUpper.rotation.x = Math.PI / 2;
  dialUpper.position.set(panelX, cabinetCenterY + 0.12, 0.25);
  group.add(dialUpper);

  // Lower Volume Dial
  const dialLower = new THREE.Mesh(
    softRound(0.036, 0.036, 0.026, 16),
    brassKnobMat
  );
  dialLower.rotation.x = Math.PI / 2;
  dialLower.position.set(panelX, cabinetCenterY + 0.02, 0.25);
  group.add(dialLower);

  // Power LED Amber Jewel Lamp
  const powerLed = new THREE.Mesh(
    softBall(0.014, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xF97316 })
  );
  powerLed.position.set(panelX, cabinetCenterY - 0.06, 0.25);
  group.add(powerLed);

  // Speaker Grille Slats
  for (let s = 0; s < 4; s++) {
    const slat = new THREE.Mesh(
      softBox(0.18, 0.014, 0.015),
      speakerGrilleMat
    );
    slat.position.set(panelX, cabinetCenterY - 0.11 - s * 0.026, 0.25);
    group.add(slat);
  }

  // 6. Rabbit Ear Telescoping Antennas on Top
  const antennaBaseY = cabinetCenterY + 0.285;
  const antBase = new THREE.Mesh(
    softRound(0.045, 0.055, 0.025, 12),
    darkBezelMat
  );
  antBase.position.set(0, antennaBaseY, -0.05);
  group.add(antBase);

  // Left Antenna Rod
  const antL = new THREE.Mesh(
    softRound(0.007, 0.010, 0.52, 8),
    chromeAntennaMat
  );
  antL.position.set(-0.14, antennaBaseY + 0.22, -0.09);
  antL.rotation.z = 0.52; // Tilted left
  antL.rotation.x = -0.22; // Tilted back
  group.add(antL);

  // Left Antenna Tip Sphere
  const tipL = new THREE.Mesh(
    softBall(0.016, 8, 8),
    brassKnobMat
  );
  tipL.position.set(-0.27, antennaBaseY + 0.44, -0.14);
  group.add(tipL);

  // Right Antenna Rod
  const antR = new THREE.Mesh(
    softRound(0.007, 0.010, 0.52, 8),
    chromeAntennaMat
  );
  antR.position.set(0.14, antennaBaseY + 0.22, -0.09);
  antR.rotation.z = -0.52; // Tilted right
  antR.rotation.x = -0.22; // Tilted back
  group.add(antR);

  // Right Antenna Tip Sphere
  const tipR = new THREE.Mesh(
    softBall(0.016, 8, 8),
    brassKnobMat
  );
  tipR.position.set(0.27, antennaBaseY + 0.44, -0.14);
  group.add(tipR);

  // 7. Dynamic Screen Light in Room
  const screenLight = new THREE.PointLight(0x70B5FF, 1.2, 3.5, 2);
  screenLight.position.set(-0.12, cabinetCenterY, 0.55);
  group.add(screenLight);

  // Store interactive handles on group userData
  group.userData = {
    isTV: true,
    tvType: 'retro',
    screenMesh,
    screenLight,
    updateScreen: (time, state) => screenManager.update(time, state, screenLight)
  };

  return group;
}

/**
 * 19. Modern 4K OLED Smart TV & Scandinavian Media Console Table
 * With razor-thin bezels, soundbar, rear LED Ambilight, and 4K UI screen!
 */
export function createModernTV3D() {
  const group = new THREE.Group();

  // Materials
  const oakConsoleMat = new THREE.MeshStandardMaterial({
    color: 0xC4A482, // Scandi Natural Light Oak
    roughness: 0.7,
    metalness: 0.05
  });
  const blackMetalMat = new THREE.MeshStandardMaterial({
    color: 0x1E2024,
    roughness: 0.3,
    metalness: 0.7
  });
  const soundbarFabricMat = new THREE.MeshStandardMaterial({
    color: 0x18181B,
    roughness: 0.9
  });
  const slimBezelMat = new THREE.MeshStandardMaterial({
    color: 0x111113,
    roughness: 0.2,
    metalness: 0.8
  });

  // 1. Scandinavian Media Console Table (Width 1.4m, Depth 0.46m, Tabletop y = 0.44m)
  // Table legs (matte black slim cylinders)
  const legPositions = [
    { x: -0.62, z: 0.18 },
    { x: 0.62, z: 0.18 },
    { x: -0.62, z: -0.18 },
    { x: 0.62, z: -0.18 }
  ];
  legPositions.forEach(pos => {
    const leg = new THREE.Mesh(
      softRound(0.016, 0.016, 0.22, 8),
      blackMetalMat
    );
    leg.position.set(pos.x, 0.11, pos.z);
    leg.castShadow = true;
    group.add(leg);
  });

  // Console Lower Storage Shelf
  const lowerShelf = new THREE.Mesh(
    softBox(1.36, 0.024, 0.42),
    oakConsoleMat
  );
  lowerShelf.position.set(0, 0.20, 0);
  lowerShelf.receiveShadow = true;
  group.add(lowerShelf);

  // Streaming Box / Console on lower shelf
  const streamingBox = new THREE.Mesh(
    softBox(0.24, 0.035, 0.20),
    blackMetalMat
  );
  streamingBox.position.set(-0.25, 0.23, 0.02);
  group.add(streamingBox);

  // Tiny Green Status LED on streaming box
  const led = new THREE.Mesh(
    softBall(0.008, 6, 6),
    new THREE.MeshBasicMaterial({ color: 0x22C55E })
  );
  led.position.set(-0.25, 0.23, 0.125);
  group.add(led);

  // Decorative Art / Book Stack on lower shelf
  const book1 = new THREE.Mesh(
    softBox(0.22, 0.022, 0.16),
    new THREE.MeshStandardMaterial({ color: 0xE07A5F, roughness: 0.8 })
  );
  book1.position.set(0.32, 0.225, 0.02);
  const book2 = new THREE.Mesh(
    softBox(0.20, 0.020, 0.15),
    new THREE.MeshStandardMaterial({ color: 0x3D5A80, roughness: 0.8 })
  );
  book2.position.set(0.32, 0.246, 0.01);
  group.add(book1, book2);

  // Console Tabletop
  const tabletopY = 0.40;
  const tabletop = new THREE.Mesh(
    softBox(1.40, 0.035, 0.46),
    oakConsoleMat
  );
  tabletop.position.set(0, tabletopY, 0);
  tabletop.castShadow = true;
  tabletop.receiveShadow = true;
  group.add(tabletop);

  // 2. Soundbar
  const soundbar = new THREE.Mesh(
    softBox(0.72, 0.045, 0.075),
    soundbarFabricMat
  );
  soundbar.position.set(0, tabletopY + 0.04, 0.12);
  soundbar.castShadow = true;
  group.add(soundbar);

  // 3. TV Stand Base & Neck
  const tvBase = new THREE.Mesh(
    softBox(0.38, 0.012, 0.20),
    blackMetalMat
  );
  tvBase.position.set(0, tabletopY + 0.022, -0.04);
  group.add(tvBase);

  const tvNeck = new THREE.Mesh(
    softBox(0.08, 0.12, 0.035),
    blackMetalMat
  );
  tvNeck.position.set(0, tabletopY + 0.08, -0.04);
  group.add(tvNeck);

  // 4. Ultra-Slim 4K OLED Screen (Width 1.20m, Height 0.70m, 16:9 ratio)
  const screenCenterY = tabletopY + 0.48;
  const screenChassis = new THREE.Mesh(
    softBox(1.22, 0.71, 0.024),
    slimBezelMat
  );
  screenChassis.position.set(0, screenCenterY, -0.04);
  screenChassis.castShadow = true;
  group.add(screenChassis);

  // Screen Face with Dynamic Canvas
  const screenManager = createTVScreenManager(false);
  const screenMat = new THREE.MeshBasicMaterial({
    map: screenManager.texture
  });
  const screenMesh = new THREE.Mesh(
    softBox(1.18, 0.67, 0.01),
    screenMat
  );
  screenMesh.position.set(0, screenCenterY, -0.025);
  screenMesh.onBeforeRender = () => { screenManager.inView = true; };
  group.add(screenMesh);

  // 5. Lights
  // Rear Bias Ambient LED Glow (Philips Ambilight style)
  const rearLight = new THREE.PointLight(0x6366F1, 0.9, 2.2, 2);
  rearLight.position.set(0, screenCenterY, -0.22);
  group.add(rearLight);

  // Front Screen Illumination
  const screenLight = new THREE.PointLight(0x93C5FD, 1.4, 3.8, 2);
  screenLight.position.set(0, screenCenterY, 0.45);
  group.add(screenLight);

  // Store interactive handles on group userData
  group.userData = {
    isTV: true,
    tvType: 'modern',
    screenMesh,
    screenLight,
    rearLight,
    updateScreen: (time, state) => screenManager.update(time, state, screenLight, rearLight)
  };

  return group;
}

/**
 * Master Factory: Instantiate custom decoration mesh based on type
 */
export function createCustomDecorationMesh(item) {
  let meshGroup;

  switch (item.type) {
    case 'tv_retro':
      meshGroup = createRetroTV3D();
      break;
    case 'tv_modern':
      meshGroup = createModernTV3D();
      break;
    case 'toy_woody_buzz':
      meshGroup = createToyWoodyBuzz3D();
      break;
    case 'toy_rex':
      meshGroup = createToyRex3D();
      break;
    case 'toy_hamm_bank':
      meshGroup = createToyHamm3D();
      break;
    case 'toy_slinky':
      meshGroup = createToySlinky3D();
      break;
    case 'toy_forky':
      meshGroup = createToyForky3D();
      break;
    case 'toy_space_lamp':
      meshGroup = createToySpaceLamp3D();
      break;
    case 'toy_alien_claw_lamp':
      meshGroup = createToyAlienClawLamp3D();
      break;
    case 'toy_pixar_ball':
      meshGroup = createToyPixarBall3D();
      break;
    case 'guitar':
      meshGroup = createGuitar3D();
      break;
    case 'cat_bed':
      meshGroup = createCatBed3D();
      break;
    case 'bookshelf':
      meshGroup = createBookshelf3D();
      break;
    case 'sunset_lamp':
      meshGroup = createSunsetLamp3D();
      break;
    case 'neon_heart':
      meshGroup = createNeonHeart3D();
      break;
    case 'coffee_station':
      meshGroup = createCoffeeStation3D();
      break;
    case 'telescope':
      meshGroup = createTelescope3D();
      break;
    case 'photo_easel':
      meshGroup = createPhotoEasel3D();
      break;
    case 'floor_lamp':
      meshGroup = createFloorLamp3D();
      break;
    case 'plant_pot':
    default:
      meshGroup = createPlantPot3D(item.variant || 'monstera');
      break;
  }

  meshGroup.position.set(item.x || 0, 0, item.z || 0);
  if (typeof item.rotation === 'number') {
    meshGroup.rotation.y = item.rotation;
  }

  meshGroup.userData = {
    ...meshGroup.userData,
    isDecoration: true,
    decorationId: item.id,
    decorationType: item.type,
  };

  return meshGroup;
}

/**
 * Returns bounding box for navigation collisions so characters don't walk through items
 */
export function getDecorationCollider(item) {
  const x = item.x || 0;
  const z = item.z || 0;
  let radius = 0.35;

  if (item.type === 'tv_retro') radius = 0.52;
  if (item.type === 'tv_modern') radius = 0.60;
  if (item.type === 'toy_woody_buzz') radius = 0.45;
  if (item.type === 'toy_rex') radius = 0.42;
  if (item.type === 'toy_hamm_bank') radius = 0.35;
  if (item.type === 'toy_slinky') radius = 0.38;
  if (item.type === 'toy_forky') radius = 0.25;
  if (item.type === 'toy_space_lamp') radius = 0.35;
  if (item.type === 'toy_alien_claw_lamp') radius = 0.38;
  if (item.type === 'toy_pixar_ball') radius = 0.40;
  if (item.type === 'bookshelf') radius = 0.55;
  if (item.type === 'coffee_station') radius = 0.50;
  if (item.type === 'cat_bed') radius = 0.38;

  return {
    minX: x - radius,
    maxX: x + radius,
    minZ: z - radius,
    maxZ: z + radius,
    name: item.name || item.type,
  };
}
