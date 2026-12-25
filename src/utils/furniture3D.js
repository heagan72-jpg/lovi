// The furniture that belongs to the rooms. Sizes match fixedFurniture in roomLayout.js, so people walk around it, not through it.
import * as THREE from 'three';
import { cushion, pillow, piping, joinParts, turnedShape, panel, roundedRect, slab, drape, clump, limb, softCylinder, weaveGrain, knitGrain, timberGrain } from './shapes3D.js';

export const fabric = (color, more) => new THREE.MeshStandardMaterial({ color, roughness: 0.92, bumpMap: weaveGrain(), bumpScale: 0.5, ...more });
export const timber = (color, more) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, map: timberGrain(), ...more });
export const glaze = (color, more) => new THREE.MeshStandardMaterial({ color, roughness: 0.32, side: THREE.DoubleSide, ...more });
export const metal = (color, more) => new THREE.MeshStandardMaterial({ color, roughness: 0.32, metalness: 0.75, ...more });

/** Puts a shape in a group. Everything casts and catches shadows. */
export function put(group, geometry, material, [x, y, z] = [0, 0, 0], [rx, ry, rz] = [0, 0, 0]) {
  // Along a leg or a branch, not around it
  if (geometry.type === 'BufferGeometry' && material.map === timberGrain()) { const uv = geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i)); }
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z); mesh.rotation.set(rx, ry, rz);
  mesh.castShadow = mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}
const darker = (color, by = 0.82) => new THREE.Color(color).multiplyScalar(by);

/** A leg that leans outwards and gets thinner, from the floor up to `height` */
export const leg = (x, z, height, { lean = 0.05, thick = 0.028 } = {}) => {
  const out = Math.hypot(x, z) || 1;
  return limb([[x + (x / out) * lean, 0, z + (z / out) * lean], [x + (x / out) * lean * 0.45, height * 0.5, z + (z / out) * lean * 0.45], [x, height, z]], (t) => thick * (0.62 + 0.38 * t), { steps: 10 });
};
const legs = (group, material, x, z, height, options) => [[-x, -z], [x, -z], [-x, z], [x, z]].forEach(([lx, lz]) => put(group, leg(lx, lz, height, options), material));

/** A mug with a hollow inside and a handle */
export function createMug(color, size = 1) {
  const group = new THREE.Group(); const mat = glaze(color);
  put(group, turnedShape([[0, 0.004], [0.04, 0], [0.05, 0.012], [0.056, 0.06], [0.058, 0.106], [0.054, 0.108], [0.051, 0.06], [0.044, 0.016], [0, 0.014]], 28), mat);
  put(group, softCylinder(0.05, 0.05, 0.006), new THREE.MeshStandardMaterial({ color: 0x5A3A26, roughness: 0.25 }), [0, 0.086, 0]);
  put(group, limb([[0.05, 0.088, 0], [0.086, 0.082, 0], [0.09, 0.048, 0], [0.052, 0.026, 0]], 0.0085), mat);
  group.scale.setScalar(size);
  return joinParts(group);
}

/** Sofa and armchair come from the same workshop */
function createSeat({ width, depth, seatTop, backTop, arm, armTop, color, places, throws = [] }) {
  const group = new THREE.Group();
  const cloth = fabric(color); const trim = fabric(darker(color)); const wood = timber(0x6B4A32);
  const inner = width - arm * 2; const legH = seatTop * 0.2; const pad = seatTop * 0.4; const base = seatTop - pad - legH + 0.03;
  legs(group, wood, width / 2 - 0.12, depth / 2 - 0.1, legH + 0.03, { thick: 0.032 });
  put(group, cushion(width - 0.04, base, depth - 0.04, { square: 14, puff: 7 }), cloth, [0, legH + base / 2, 0]);
  // The back leans a little, like one you can sink into
  put(group, cushion(width - 0.06, backTop - legH, depth * 0.24, { square: 14, puff: 5 }), cloth, [0, (backTop + legH) / 2, -depth / 2 + depth * 0.13], [-0.05, 0, 0]);
  const each = inner / places;
  for (let i = 0; i < places; i++) {
    const x = -inner / 2 + each * (i + 0.5);
    put(group, cushion(each - 0.012, pad, depth * 0.8, { square: 9, puff: 3 }), cloth, [x, seatTop - pad / 2, depth * 0.09]);
    put(group, piping(each - 0.014, depth * 0.8 - 0.002, { square: 9, thick: 0.007 }), trim, [x, seatTop - pad / 2, depth * 0.09]);
    const tall = (backTop - seatTop) * 0.98;
    put(group, pillow(each - 0.02, tall, depth * 0.27, { square: 6.5, puff: 2.2 }), cloth, [x, seatTop + tall / 2 - 0.02, -depth * 0.21], [-0.16, 0, 0]);
    put(group, piping(each - 0.022, tall - 0.002, { square: 6.5, thick: 0.007 }).rotateX(Math.PI / 2), trim, [x, seatTop + tall / 2 - 0.02, -depth * 0.21], [-0.16, 0, 0]);
  }
  for (const side of [-1, 1]) {
    const x = side * (width - arm) / 2;
    put(group, cushion(arm, armTop - legH, depth, { square: 7, puff: 6 }), cloth, [x, (armTop + legH) / 2, 0]);
    // The rolled top, with a round end you can see from the front
    put(group, limb([[x + side * 0.012, armTop - 0.035, -depth / 2 + 0.05], [x + side * 0.016, armTop - 0.02, 0], [x + side * 0.012, armTop - 0.035, depth / 2 + 0.01]], arm * 0.56, { steps: 16, sides: 20 }), cloth);
    put(group, softCylinder(arm * 0.2, arm * 0.2, 0.012), trim, [x + side * 0.012, armTop - 0.035, depth / 2 + 0.008], [Math.PI / 2, 0, 0]);
  }
  throws.forEach(([x, hue, turn]) => put(group, pillow(0.42, 0.42, 0.17, { square: 4.6, puff: 1.8 }), fabric(hue, { bumpMap: knitGrain() }), [x, seatTop + 0.17, depth * 0.03], [-0.3, turn, turn * 0.5]));
  return joinParts(group);
}
export const createSofa3D = (color) => createSeat({ width: 2.98, depth: 1.1, seatTop: 0.6, backTop: 1.36, arm: 0.3, armTop: 0.94, color, places: 2, throws: [[-1.0, 0xEBDCC4, 0.35], [1.0, 0xC9785A, -0.35]] });
export const createArmchair3D = (color) => createSeat({ width: 0.88, depth: 0.7, seatTop: 0.34, backTop: 0.82, arm: 0.15, armTop: 0.5, color, places: 1 });

/** Round table with three legs that meet the top in a ring */
export function createRoundTable3D({ radius, height, color, shelf = false }) {
  const group = new THREE.Group(); const wood = timber(color); const dark = timber(darker(color, 0.62));
  put(group, turnedShape([[0, height - 0.045], [radius * 0.8, height - 0.045], [radius * 0.97, height - 0.03], [radius, height - 0.012], [radius * 0.985, height], [radius * 0.93, height], [radius * 0.9, height - 0.006], [0, height - 0.006]], 48, 4), wood);
  put(group, new THREE.TorusGeometry(radius * 0.62, 0.014, 10, 40), dark, [0, height - 0.055, 0], [Math.PI / 2, 0, 0]);
  if (shelf) put(group, softCylinder(radius * 0.6, radius * 0.6, 0.022, 40), wood, [0, height * 0.38, 0]);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.4; put(group, leg(Math.cos(a) * radius * 0.62, Math.sin(a) * radius * 0.62, height - 0.04, { lean: radius * 0.24, thick: 0.024 }), dark); }
  return joinParts(group);
}

/** A book lying down */
const book = (group, color, w, h, d, y, turn, x = 0, z = 0) => {
  put(group, slab(w, h, d, 0.008), new THREE.MeshStandardMaterial({ color, roughness: 0.7 }), [x, y + h / 2, z], [0, turn, 0]);
  put(group, slab(w - 0.012, h * 0.7, d + 0.001, 0.004), new THREE.MeshStandardMaterial({ color: 0xF1E8D6, roughness: 0.9 }), [x + Math.cos(turn) * 0.007, y + h / 2, z - Math.sin(turn) * 0.007], [0, turn, 0]);
};

export function createCoffeeTable3D() {
  const group = createRoundTable3D({ radius: 0.46, height: 0.4, color: 0xDDBF9A, shelf: true });
  const mugs = [[0xA8B9A0, -0.16, 0.12, 2.4], [0x34445C, 0.18, 0.08, 0.4]];
  mugs.forEach(([color, x, z, turn]) => { const mug = createMug(color, 0.95); mug.position.set(x, 0.396, z); mug.rotation.y = turn; group.add(mug); });
  book(group, 0xC9785A, 0.24, 0.028, 0.17, 0.164, 0.3); book(group, 0xE4C77F, 0.21, 0.024, 0.15, 0.192, -0.1);
  // A bowl vase with three dried stems
  put(group, turnedShape([[0, 0], [0.03, 0], [0.052, 0.03], [0.048, 0.075], [0.022, 0.105], [0.026, 0.125], [0.02, 0.124], [0.016, 0.105], [0, 0.1]], 28), glaze(0xEFE6D8, { roughness: 0.6 }), [0.02, 0.394, -0.18]);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1; const top = [0.02 + Math.cos(a) * 0.055, 0.7 + i * 0.035, -0.18 + Math.sin(a) * 0.05];
    put(group, limb([[0.02, 0.47, -0.18], [0.02 + Math.cos(a) * 0.02, 0.6, -0.18 + Math.sin(a) * 0.02], top], 0.004, { sides: 6 }), timber(0x9A8158));
    put(group, clump(0.026, i + 2, 1.7), new THREE.MeshStandardMaterial({ color: 0xE0C59B, roughness: 0.95 }), top);
  }
  return joinParts(group);
}

/** Lamp for a bedside: glazed foot, cloth shade that glows */
export function createTableLamp3D(color = 0x4E6480) {
  const group = new THREE.Group();
  put(group, turnedShape([[0, 0], [0.062, 0], [0.066, 0.012], [0.04, 0.03], [0.07, 0.085], [0.062, 0.14], [0.022, 0.178], [0.016, 0.2], [0, 0.2]], 32), glaze(color));
  put(group, softCylinder(0.008, 0.008, 0.1, 12, 0.002), metal(0xC9A35B), [0, 0.24, 0]);
  put(group, turnedShape([[0.155, 0.2], [0.146, 0.24], [0.12, 0.33], [0.1, 0.39], [0.096, 0.39], [0.115, 0.33], [0.141, 0.24], [0.15, 0.2]], 36, 3), fabric(0xFBF0D9, { side: THREE.DoubleSide, emissive: 0xFFC877, emissiveIntensity: 0.35 }));
  return joinParts(group);
}

/** The bed stands with its head at the back (-z). Its own nightstand and lamp are on the right. */
export function createBed3D(quilt) {
  const group = new THREE.Group(); const wood = timber(0xB08E6C); const linen = fabric(0xFBF6EC);
  legs(group, timber(0x7A5A40), 0.7, 1.03, 0.16, { thick: 0.036, lean: 0.03 });
  put(group, slab(1.62, 0.17, 2.3, 0.09, 0.03), wood, [0, 0.195, 0]);
  // Headboard: one long soft arch, padded
  const arch = (w, h) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h * 0.62); s.bezierCurveTo(w / 2, h * 0.92, w * 0.3, h, 0, h); s.bezierCurveTo(-w * 0.3, h, -w / 2, h * 0.92, -w / 2, h * 0.62); s.closePath(); return s; };
  put(group, panel(arch(1.64, 0.92), 0.07, 0.025), wood, [0, 0.12, -1.13]);
  for (let i = 0; i < 4; i++) { const x = -0.54 + i * 0.36; const h = 0.5 - Math.abs(i - 1.5) * 0.045; put(group, pillow(0.35, h, 0.09, { square: 5.5, puff: 2.2 }), fabric(darker(quilt, 1.12)), [x, 0.68 - Math.abs(i - 1.5) * 0.015, -1.075]); }
  put(group, cushion(1.5, 0.24, 2.16, { square: 16, puff: 4 }), linen, [0, 0.35, 0.02]);
  for (const x of [-0.36, 0.36]) put(group, cushion(0.66, 0.17, 0.42, { square: 4.6, puff: 1.9 }), linen, [x, 0.5, -0.76], [0.2, x * 0.12, 0]);
  const cover = fabric(quilt, { side: THREE.DoubleSide, bumpMap: knitGrain(), bumpScale: 0.8 });
  put(group, drape(1.55, 1.58, 0.25), cover, [0, 0.505, 0.33]);
  // The sheet folded back over the quilt
  put(group, drape(1.62, 0.26, 0.21, { folds: 0.004 }), fabric(0xFBF6EC, { side: THREE.DoubleSide }), [0, 0.524, -0.38]);

  const stand = new THREE.Group(); stand.position.set(1.15, 0, -0.72); group.add(stand);
  legs(stand, timber(0x5F4330), 0.19, 0.18, 0.14, { thick: 0.024, lean: 0.03 });
  put(stand, slab(0.52, 0.3, 0.5, 0.05, 0.02), wood, [0, 0.28, 0]);
  put(stand, slab(0.56, 0.026, 0.54, 0.06), timber(0xC5A480), [0, 0.442, 0]);
  for (const y of [0.212, 0.346]) {
    put(stand, panel(roundedRect(0.43, 0.118, 0.018), 0.022, 0.007), timber(0xC5A480), [0, y, 0.252]);
    put(stand, turnedShape([[0, 0], [0.008, 0.002], [0.007, 0.012], [0.016, 0.022], [0.012, 0.03], [0, 0.032]], 18), metal(0xC9A35B), [0, y, 0.262], [Math.PI / 2, 0, 0]);
  }
  const lamp = createTableLamp3D(); lamp.position.set(0, 0.454, -0.04); stand.add(lamp);
  return joinParts(group);
}

/** The quilt where somebody lies under it, in the place of the bed itself */
export function createSleeperQuilt3D(quilt) {
  const mound = new THREE.Mesh(cushion(1.12, 0.66, 1.3, { square: 3.2, puff: 2.3, segments: 24 }).translate(0, 0.44, 0.24), fabric(quilt, { bumpMap: knitGrain(), bumpScale: 0.8 }));
  mound.castShadow = mound.receiveShadow = true;
  return mound;
}

/** A record player whose record turns, winds up and runs down, with an arm that follows the song */
export function createRecordPlayer3D() {
  const group = new THREE.Group(); const steel = metal(0xD6D0C6); const black = new THREE.MeshStandardMaterial({ color: 0x1B1817, roughness: 0.35 });
  put(group, slab(0.56, 0.07, 0.42, 0.03, 0.012), timber(0x8A5636), [0, 0.055, 0]);
  for (const [x, z] of [[-0.22, -0.15], [0.22, -0.15], [-0.22, 0.15], [0.22, 0.15]]) put(group, softCylinder(0.024, 0.02, 0.022, 20), black, [x, 0.011, z]);
  const turning = new THREE.Group(); turning.position.set(-0.07, 0.092, 0); group.add(turning);
  put(turning, turnedShape([[0, 0], [0.182, 0], [0.188, 0.006], [0.186, 0.016], [0.17, 0.018], [0, 0.018]], 56, 3), steel);
  // Grooves are real ridges, so the light plays over them as the room turns
  const ridges = [[0, 0.0245], [0.06, 0.0245]];
  for (let i = 0; i <= 26; i++) ridges.push([0.066 + i * 0.0041, 0.0245 + (i % 2) * 0.0011]);
  ridges.push([0.176, 0.024], [0.177, 0.02]);
  put(turning, new THREE.LatheGeometry(ridges.map((p) => new THREE.Vector2(...p)).reverse(), 64), new THREE.MeshStandardMaterial({ color: 0x1C1918, roughness: 0.28, metalness: 0.2 }));
  const label = new THREE.MeshStandardMaterial({ color: 0xC9584A, roughness: 0.75 });
  const face = put(turning, new THREE.CircleGeometry(0.064, 36), label, [0, 0.0262, 0], [-Math.PI / 2, 0, 0]); face.castShadow = false;
  // Not in the middle of the label: this is what you see going round
  const mark = put(turning, slab(0.05, 0.001, 0.007, 0.003), new THREE.MeshStandardMaterial({ color: 0xF6EBD8, roughness: 0.8 }), [0, 0.0268, 0.035]);
  put(turning, turnedShape([[0.005, 0.018], [0.005, 0.036], [0, 0.038]], 12), steel);

  const pivot = new THREE.Group(); pivot.position.set(0.2, 0.092, -0.13); group.add(pivot);
  put(group, turnedShape([[0, 0], [0.036, 0], [0.036, 0.012], [0.022, 0.018], [0.018, 0.034], [0, 0.036]], 28), steel, [0.2, 0.089, -0.13]);
  const arm = new THREE.Group(); arm.position.y = 0.042; pivot.add(arm);
  put(arm, limb([[0, 0, -0.045], [0, 0.002, 0.04], [0.012, 0.002, 0.13], [-0.004, -0.004, 0.225]], 0.0048, { steps: 24 }), steel);
  put(arm, softCylinder(0.015, 0.015, 0.03, 20, 0.004), black, [0, 0, -0.05], [Math.PI / 2, 0, 0]);
  put(arm, slab(0.02, 0.012, 0.042, 0.006), black, [-0.007, -0.007, 0.238], [0, -0.32, 0]);
  put(group, softCylinder(0.017, 0.019, 0.016, 24, 0.004), steel, [0.21, 0.098, 0.15]);

  let speed = 0; let swing = 0; let cover = '';
  const loader = new THREE.TextureLoader(); loader.setCrossOrigin('anonymous');
  /** progress runs from 0 to 1 through the song */
  group.userData.play = (delta, playing, progress = 0, src = '') => {
    if (src !== cover) {
      cover = src; label.map?.dispose(); label.map = null; label.color.set(0xC9584A); label.needsUpdate = true; mark.visible = true;
      if (src) loader.load(src, (tex) => {
        if (cover !== src) { tex.dispose(); return; }
        tex.colorSpace = THREE.SRGBColorSpace; label.map = tex; label.color.set(0xFFFFFF); label.needsUpdate = true; mark.visible = false;
      }, undefined, () => {});
    }
    speed += ((playing ? 3.49 : 0) - speed) * (1 - Math.exp(-delta * (playing ? 3.2 : 2)));
    turning.rotation.y -= speed * delta;
    const goal = playing ? -0.4 - 0.3 * Math.min(1, progress) : 0.12;
    swing += (goal - swing) * (1 - Math.exp(-delta * 4));
    pivot.rotation.y = swing;
    arm.rotation.x = -Math.min(0.09, Math.abs(goal - swing) * 0.5 + (playing ? 0 : 0.05)) + 0.07;
  };
  group.userData.play(0, false);
  return group;
}

/** Low cabinet with ribbed doors. The record player stands on it. */
export function createCredenza3D() {
  const group = new THREE.Group(); const wood = timber(0xB08E6C); const pale = timber(0xC9A985);
  legs(group, timber(0x5F4330), 0.62, 0.26, 0.2, { thick: 0.03 });
  put(group, slab(1.56, 0.68, 0.74, 0.06, 0.025), wood, [0, 0.53, 0]);
  put(group, slab(1.62, 0.035, 0.8, 0.08), pale, [0, 0.885, 0]);
  const rib = limb([[0, -0.26, 0], [0, 0, 0], [0, 0.26, 0]], 0.019, { steps: 8, sides: 10 });
  const ribs = new THREE.InstancedMesh(rib, pale, 36); const at = new THREE.Matrix4(); let i = 0;
  for (const side of [-1, 1]) for (let k = 0; k < 18; k++) ribs.setMatrixAt(i++, at.makeTranslation(side * (0.045 + k * 0.0385), 0.53, 0.368));
  ribs.castShadow = ribs.receiveShadow = true; group.add(ribs);
  for (const x of [-0.045, 0.045]) put(group, limb([[x, 0.45, 0.392], [x, 0.53, 0.412], [x, 0.61, 0.392]], 0.009), metal(0xC9A35B));
  // Records leaning in a row, and a little plant
  const covers = [0xC9785A, 0x34445C, 0xE4C77F, 0x8FA48F, 0xEADFCB];
  covers.forEach((color, k) => put(group, panel(roundedRect(0.27, 0.27, 0.006), 0.008, 0.002), new THREE.MeshStandardMaterial({ color, roughness: 0.75 }), [-0.56 + k * 0.012, 1.036, -0.06 + k * 0.016], [-0.12 - k * 0.012, 0.32, 0]));
  const pot = createLeafyPot3D(0.34); pot.position.set(0.62, 0.902, -0.12); group.add(pot);
  const player = createRecordPlayer3D(); player.position.set(0.1, 0.902, 0.06); group.add(player);
  group.userData.player = player;
  return joinParts(group);
}

const leafShape = (() => {
  let shape;
  // One half goes up with cuts between the lobes, the other half comes back down
  return () => {
    if (shape) return shape;
    const side = [[0.1, -0.05], [0.3, 0.02], [0.36, 0.17], [0.17, 0.2], [0.37, 0.3], [0.34, 0.44], [0.13, 0.4], [0.29, 0.56], [0.23, 0.68], [0.08, 0.6], [0.13, 0.82]];
    shape = new THREE.Shape(); shape.moveTo(0, 0.06);
    const curve = (list) => { for (let i = 0; i < list.length; i++) { const [x, y] = list[i]; const [px, py] = i ? list[i - 1] : [0, 0.06]; const wide = Math.max(Math.abs(x), Math.abs(px)); shape.quadraticCurveTo(Math.sign(x || px) * wide, (y + py) / 2, x, y); } };
    curve(side); shape.quadraticCurveTo(0.05, 0.94, 0, 1); shape.quadraticCurveTo(-0.05, 0.94, -0.13, 0.82);
    for (const [x, y] of [...side].reverse().slice(1)) shape.quadraticCurveTo(-x * 0.98, y + 0.06, -x, y);
    shape.quadraticCurveTo(-0.04, -0.03, 0, 0.06);
    return shape;
  };
})();

/** One big leaf that hangs over at its tip */
export function leafGeometry(size, cut = true) {
  let geo;
  if (cut) geo = new THREE.ShapeGeometry(leafShape(), 5);
  else { const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(0.34, 0.2, 0.3, 0.7, 0, 1); s.bezierCurveTo(-0.3, 0.7, -0.34, 0.2, 0, 0); geo = new THREE.ShapeGeometry(s, 12); }
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i); const y = pos.getY(i); pos.setXYZ(i, x * size, (y - y * y * 0.16) * size, (Math.abs(x) * 0.32 - y * y * 0.42) * size); }
  geo.computeVertexNormals();
  return geo;
}

/** Small pot with plain leaves; `size` is its full height */
export function createLeafyPot3D(size, color = 0xF0E4D2) {
  const group = new THREE.Group(); const leaves = new THREE.MeshStandardMaterial({ color: 0x55794B, roughness: 0.55, side: THREE.DoubleSide });
  put(group, turnedShape([[0, 0], [0.16, 0], [0.2, 0.05], [0.24, 0.3], [0.22, 0.32], [0.2, 0.28], [0, 0.27]], 28), glaze(color, { roughness: 0.6 }));
  for (let i = 0; i < 11; i++) { const l = put(group, leafGeometry(0.42 + (i % 3) * 0.12, false), leaves, [0, 0.27, 0]); l.rotation.set(0.95 - (i % 4) * 0.24, i * 2.4, 0, 'YXZ'); }
  group.scale.setScalar(size);
  return joinParts(group);
}

export function createMonstera3D() {
  const group = new THREE.Group(); const leaves = new THREE.MeshStandardMaterial({ color: 0x3F6B48, roughness: 0.45, side: THREE.DoubleSide }); const stems = new THREE.MeshStandardMaterial({ color: 0x5E8250, roughness: 0.6 });
  put(group, turnedShape([[0, 0], [0.17, 0], [0.2, 0.02], [0.25, 0.3], [0.27, 0.4], [0.275, 0.43], [0.255, 0.435], [0.24, 0.39], [0, 0.385]], 40), glaze(0xC9785A, { roughness: 0.85 }));
  put(group, clump(0.225, 4, 0.16), new THREE.MeshStandardMaterial({ color: 0x4A3427, roughness: 1 }), [0, 0.385, 0]);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4; const tall = 0.95 - i * 0.055; const out = 0.07 + i * 0.017; const c = Math.cos(a); const s = Math.sin(a);
    put(group, limb([[c * 0.03, 0.38, s * 0.03], [c * out * 0.5, 0.38 + tall * 0.38, s * out * 0.5], [c * out * 1.3, tall, s * out * 1.3]], 0.009, { sides: 8 }), stems);
    const leaf = put(group, leafGeometry(0.34 - i * 0.008), leaves, [c * out * 1.3, tall, s * out * 1.3]);
    leaf.rotation.set(1.0 + (i % 3) * 0.14, Math.PI / 2 - a, 0, 'YXZ');
  }
  return joinParts(group);
}

/** Bonsai in bloom. `size` 1 stands about 1.1 m high. */
export function createBonsai3D(size = 1) {
  const group = new THREE.Group(); const bark = timber(0x6A4836, { roughness: 0.9 });
  put(group, turnedShape([[0, 0], [0.2, 0], [0.22, 0.03], [0.29, 0.3], [0.32, 0.36], [0.31, 0.385], [0.285, 0.38], [0.27, 0.33], [0, 0.33]], 40), glaze(0x5F7E86, { roughness: 0.4 }));
  put(group, clump(0.27, 3, 0.2), new THREE.MeshStandardMaterial({ color: 0x64794A, roughness: 1 }), [0, 0.33, 0]);
  put(group, limb([[-0.06, 0.32, 0], [0.05, 0.48, 0.02], [-0.05, 0.64, 0.01], [0.05, 0.84, -0.01]], (t) => 0.07 - t * 0.042, { steps: 26 }), bark);
  const pads = [[0.05, 0.94, -0.01, 0.17], [-0.23, 0.73, 0.05, 0.14], [0.25, 0.68, 0.03, 0.13], [0.02, 0.78, 0.2, 0.12], [0.03, 0.8, -0.2, 0.12]];
  const blossom = [0xF1A9BA, 0xF7C6D0, 0xE994AA].map((color) => new THREE.MeshStandardMaterial({ color, roughness: 0.85 }));
  const petal = new THREE.InstancedMesh(new THREE.SphereGeometry(0.019, 7, 5).scale(1, 0.55, 1), blossom[1], pads.length * 46); const at = new THREE.Object3D(); let n = 0;
  pads.forEach(([x, y, z, r], k) => {
    if (k) put(group, limb([[0, 0.6 + k * 0.03, 0], [x * 0.55, y - 0.07, z * 0.55], [x, y - 0.03, z]], (t) => 0.026 - t * 0.014), bark);
    put(group, clump(r, k + 1, 0.55), blossom[k % 3], [x, y, z]);
    for (let i = 0; i < 46; i++) { const a = i * 2.4; const up = (i / 46) * 1.5 - 0.45; const flat = Math.sqrt(Math.max(0, 1 - up * up)); at.position.set(x + Math.cos(a) * flat * r * 1.04, y + up * r * 0.6, z + Math.sin(a) * flat * r * 1.04); at.rotation.set(i, a, 0); at.updateMatrix(); petal.setMatrixAt(n++, at.matrix); }
  });
  petal.castShadow = true; group.add(petal);
  group.scale.setScalar(size);
  return joinParts(group);
}

/** Fireplace: plastered arch, oak shelf, logs and flames. Faces +z. */
export function createFireplace3D() {
  const group = new THREE.Group(); const plaster = new THREE.MeshStandardMaterial({ color: 0xE9DFD0, roughness: 0.95 }); const stone = new THREE.MeshStandardMaterial({ color: 0x8B7F74, roughness: 0.95 });
  put(group, slab(1.24, 0.1, 0.72, 0.06), stone, [0, 0.05, 0.04]);
  const front = new THREE.Shape(); front.moveTo(-0.54, 0); front.lineTo(0.54, 0); front.bezierCurveTo(0.54, 0.5, 0.5, 0.9, 0.44, 1.12); front.lineTo(-0.44, 1.12); front.bezierCurveTo(-0.5, 0.9, -0.54, 0.5, -0.54, 0);
  const mouth = new THREE.Path(); mouth.moveTo(-0.32, 0.03); mouth.absarc(0, 0.36, 0.32, Math.PI, 0, true); mouth.lineTo(0.32, 0.03); front.holes.push(mouth);
  put(group, panel(front, 0.42, 0.03), plaster, [0, 0.09, 0.03]);
  put(group, slab(0.8, 0.82, 0.03, 0.01), new THREE.MeshStandardMaterial({ color: 0x2A211C, roughness: 1 }), [0, 0.5, -0.14]);
  // Bricks around the mouth
  const brick = new THREE.InstancedMesh(slab(0.085, 0.06, 0.05, 0.012, 0.008), new THREE.MeshStandardMaterial({ color: 0xA9604A, roughness: 0.9 }), 21); const at = new THREE.Object3D();
  for (let i = 0; i < 21; i++) {
    const k = i - 10; const a = Math.max(-1, Math.min(1, k / 6)) * Math.PI / 2; const below = Math.max(0, Math.abs(k) - 6) * 0.085;
    at.position.set(Math.sin(a) * 0.362, 0.45 + Math.cos(a) * 0.362 - below, 0.242); at.rotation.set(0, 0, -a + Math.PI / 2); at.updateMatrix(); brick.setMatrixAt(i, at.matrix);
  }
  brick.castShadow = brick.receiveShadow = true; group.add(brick);
  put(group, slab(1.16, 0.075, 0.56, 0.03), timber(0x8A6547), [0, 1.245, 0.05]);
  const bark = timber(0x5B3E2B, { roughness: 1 });
  put(group, limb([[-0.22, 0.16, 0.06], [0, 0.17, 0.08], [0.22, 0.155, 0.05]], 0.048), bark);
  put(group, limb([[-0.2, 0.15, -0.05], [0.02, 0.165, -0.04], [0.21, 0.16, -0.06]], 0.045), bark);
  put(group, limb([[-0.16, 0.24, 0.06], [0.02, 0.25, 0], [0.15, 0.23, -0.07]], 0.042), bark);
  const glow = (color, strength) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: strength, roughness: 1 });
  put(group, clump(0.2, 6, 0.22), glow(0xE2501E, 1.1), [0, 0.13, 0.01]).castShadow = false;
  const flame = (x, z, h, w, mat) => { const m = put(group, limb([[x, 0.2, z], [x + w * 0.4, 0.2 + h * 0.4, z], [x - w * 0.3, 0.2 + h * 0.75, z], [x + w * 0.1, 0.2 + h, z]], (t) => w * Math.sin(Math.PI * Math.min(1, 0.22 + t * 0.78)) ** 0.8, { steps: 20 }), mat); m.castShadow = false; };
  const orange = glow(0xF27A24, 1.2); const yellow = glow(0xFFC24A, 1.3);
  flame(-0.12, -0.02, 0.24, 0.05, orange); flame(0.02, 0, 0.34, 0.065, orange); flame(0.14, -0.01, 0.22, 0.045, orange); flame(-0.04, 0.05, 0.19, 0.036, yellow); flame(0.07, 0.05, 0.22, 0.036, yellow);
  // On the shelf: two candles and a frame
  [[-0.42, 0.16], [-0.33, 0.1]].forEach(([x, h]) => {
    put(group, turnedShape([[0, 0], [0.036, 0], [0.034, 0.008], [0.014, 0.016], [0.02, 0.03], [0, 0.03]], 20), metal(0xC9A35B), [x, 1.282, 0.08]);
    put(group, softCylinder(0.014, 0.014, h, 16, 0.004), new THREE.MeshStandardMaterial({ color: 0xF7EEDC, roughness: 0.6 }), [x, 1.31 + h / 2, 0.08]);
  });
  const pot = createLeafyPot3D(0.28, 0x8FA48F); pot.position.set(0.4, 1.282, 0.05); group.add(pot);
  return joinParts(group);
}

/** Rug with round corners, a woven border and a soft fringe at both ends */
export function createRug3D(color, w = 3.2, d = 2.4) {
  const group = new THREE.Group(); const wool = fabric(color, { bumpMap: knitGrain(), bumpScale: 1.2 }); const line = fabric(darker(color, 0.8), { bumpMap: knitGrain() });
  const flat = (geo, mat, y) => { const m = put(group, geo, mat, [0, y, 0]); m.castShadow = false; };
  flat(slab(w, 0.014, d, 0.1, 0.005), line, 0.008); flat(slab(w - 0.16, 0.014, d - 0.16, 0.07, 0.005), wool, 0.0115);
  flat(slab(w - 0.36, 0.014, d - 0.36, 0.05, 0.005), line, 0.0135); flat(slab(w - 0.4, 0.014, d - 0.4, 0.045, 0.005), wool, 0.0155);
  const count = Math.round((d - 0.16) / 0.045); const threads = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.006, 0.05, 3, 6).rotateZ(Math.PI / 2), fabric(0xF3EADB), count * 2); const at = new THREE.Matrix4();
  for (let i = 0; i < count * 2; i++) threads.setMatrixAt(i, at.makeTranslation((i < count ? -1 : 1) * (w / 2 + 0.022), 0.008, -d / 2 + 0.1 + (i % count) * 0.045));
  threads.receiveShadow = true; group.add(threads);
  return group;
}

/** Lamp under the ceiling: a wide glazed bell */
export function createCeilingLamp3D() {
  const group = new THREE.Group();
  put(group, turnedShape([[0.06, 0], [0.06, -0.02], [0.012, -0.035], [0.01, -0.16], [0.05, -0.19]], 24), metal(0xC9A35B), [0, 4.2, 0]);
  put(group, turnedShape([[0.05, 0.16], [0.12, 0.15], [0.26, 0.08], [0.34, 0], [0.33, -0.002], [0.24, 0.075], [0.11, 0.14], [0.05, 0.15]], 48), glaze(0xF3EFE6), [0, 3.86, 0]);
  put(group, clump(0.09, 0, 1), new THREE.MeshBasicMaterial({ color: 0xFFF6DC }), [0, 3.92, 0]).castShadow = false;
  return joinParts(group);
}

/** A ball with stitched panels, small enough to kick */
export function createBall3D() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const ctx = c.getContext('2d');
  ['#D2694A', '#F3E7D3', '#5E7F8C', '#F3E7D3', '#E0B25A', '#F3E7D3'].forEach((color, i) => { ctx.fillStyle = color; ctx.fillRect(i * 512 / 6, 0, 512 / 6 + 1, 256); });
  ctx.strokeStyle = 'rgba(70,50,35,0.35)'; ctx.lineWidth = 2; for (let i = 0; i <= 6; i++) { ctx.beginPath(); ctx.moveTo(i * 512 / 6, 0); ctx.lineTo(i * 512 / 6, 256); ctx.stroke(); }
  ctx.fillStyle = '#F3E7D3'; ctx.fillRect(0, 0, 512, 18); ctx.fillRect(0, 238, 512, 18);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const group = new THREE.Group(); put(group, new THREE.SphereGeometry(0.15, 40, 28), new THREE.MeshStandardMaterial({ map, roughness: 0.55 }));
  group.userData.thing = 'ball'; return group;
}
/** A loose cushion to throw */
export function createPillow3D(color = 0xC98267) {
  const group = new THREE.Group(); put(group, pillow(0.44, 0.44, 0.2, { square: 4.6, puff: 1.8 }), fabric(color, { bumpMap: knitGrain() }), [0, -0.05, 0], [Math.PI / 2, 0, 0]);
  group.userData.thing = 'pillow'; return group;
}
