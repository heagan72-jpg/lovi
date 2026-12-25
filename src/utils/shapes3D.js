import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/** A box with softened edges that catch the light. Very thin or room-sized boxes stay plain. */
export function softBox(w = 1, h = 1, d = 1) {
  const thin = Math.min(w, h, d);
  if (thin < 0.012 || Math.max(w, h, d) > 5) return new THREE.BoxGeometry(w, h, d);
  return new RoundedBoxGeometry(w, h, d, thin > 0.05 ? 2 : 1, Math.min(thin * 0.24, 0.045));
}

/** Same arguments as THREE.CylinderGeometry, with rounded rims where they would be seen */
export function softRound(top = 1, bottom = 1, h = 1, segments = 32, ...rest) {
  if (rest.length || Math.min(top, bottom) < 0.05 || segments < 8 || h < 0.012 || h > 4) return new THREE.CylinderGeometry(top, bottom, h, segments, ...rest);
  return softCylinder(top, bottom, h, Math.max(segments, 24), Math.min(0.03, h * 0.32, Math.min(top, bottom) * 0.3));
}

/** Same arguments as THREE.SphereGeometry, never visibly faceted */
export function softBall(r = 1, across = 32, down = 16, ...rest) {
  return new THREE.SphereGeometry(r, r > 0.05 ? Math.max(across, 24) : across, r > 0.05 ? Math.max(down, 16) : down, ...rest);
}

/** A cylinder with rounded rims */
export function softCylinder(top, bottom, h, segments = 24, rim = Math.min(0.03, h * 0.3, top * 0.5, bottom * 0.5)) {
  const pts = [new THREE.Vector2(0, -h / 2)];
  for (let i = 0; i <= 4; i++) { const a = (i / 4) * Math.PI / 2; pts.push(new THREE.Vector2(bottom - rim + Math.sin(a) * rim, -h / 2 + rim - Math.cos(a) * rim)); }
  for (let i = 0; i <= 4; i++) { const a = (i / 4) * Math.PI / 2; pts.push(new THREE.Vector2(top - rim + Math.cos(a) * rim, h / 2 - rim + Math.sin(a) * rim)); }
  pts.push(new THREE.Vector2(0, h / 2));
  return new THREE.LatheGeometry(pts, segments);
}

/**
 * A soft tube along a path with round ends: sleeves, locks of hair, eyebrows.
 * radius(t) gives its thickness from 0 to 1; flat < 1 presses it against the surface around `center`.
 */
export function limb(points, radius, { flat = 1, center = null, steps = 14, sides = 12 } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  const { normals, binormals } = curve.computeFrenetFrames(steps);
  const length = curve.getLength();
  const mid = center && new THREE.Vector3(...center);
  const pos = []; const uv = []; const index = [];
  const c = new THREE.Vector3(); const v = new THREE.Vector3(); const out = new THREE.Vector3();
  for (let i = 0; i <= steps; i++) {
    // Rings sit closer together at both ends, so the ends come out round
    const t = (1 - Math.cos((i / steps) * Math.PI)) / 2;
    curve.getPointAt(t, c);
    const full = typeof radius === 'function' ? radius(t) : radius;
    const near = Math.min(1, (Math.min(t, 1 - t) * length) / Math.max(full, 1e-4));
    const r = full * Math.sqrt(Math.max(0, 1 - (1 - near) ** 2));
    const at = Math.round(t * steps);
    if (mid) out.copy(c).sub(mid).normalize();
    for (let k = 0; k <= sides; k++) {
      const a = (k / sides) * Math.PI * 2;
      v.set(0, 0, 0).addScaledVector(normals[at], Math.cos(a) * r).addScaledVector(binormals[at], Math.sin(a) * r);
      if (mid) v.addScaledVector(out, -v.dot(out) * (1 - flat));
      pos.push(c.x + v.x, c.y + v.y, c.z + v.z);
      uv.push((k / sides) * 0.25, t);
      if (i < steps && k < sides) { const p = i * (sides + 1) + k; const q = p + sides + 1; index.push(p, p + 1, q, q, p + 1, q + 1); }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

// Grey textures that give cloth and hair a surface. Made once, shared by everyone.
const made = {};
function grain(name, size, repeat, draw) {
  if (!made[name]) {
    const c = document.createElement('canvas'); c.width = c.height = size;
    const ctx = c.getContext('2d'); ctx.fillStyle = 'rgb(128,128,128)'; ctx.fillRect(0, 0, size, size);
    draw(ctx, size);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(...repeat); tex.anisotropy = 4;
    made[name] = tex;
  }
  return made[name];
}
export const knitGrain = () => grain('knit', 64, [26, 16], (ctx, s) => {
  ctx.lineWidth = 9; ctx.lineCap = 'round';
  for (const y of [-s / 2, 0, s / 2, s]) for (const [x, d] of [[s * 0.27, 1], [s * 0.73, -1]]) { ctx.strokeStyle = 'rgb(225,225,225)'; ctx.beginPath(); ctx.moveTo(x - 12 * d, y); ctx.lineTo(x + 6 * d, y + 24); ctx.stroke(); }
  ctx.fillStyle = 'rgb(30,30,30)'; ctx.fillRect(0, 0, 3, s); ctx.fillRect(s / 2 - 1, 0, 3, s);
});
export const weaveGrain = () => grain('weave', 64, [14, 7], (ctx, s) => {
  for (let y = 0; y < s; y += 8) for (let x = 0; x < s; x += 8) { const over = (x + y) / 8 % 2; ctx.fillStyle = over ? 'rgb(178,178,178)' : 'rgb(84,84,84)'; ctx.fillRect(x + 1, y + 1, 6, 6); }
});
export const strandGrain = () => grain('strand', 256, [3, 1], (ctx, s) => {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 90; i++) { const g = Math.floor(60 + rnd() * 140); ctx.fillStyle = `rgba(${g},${g},${g},0.55)`; ctx.fillRect(rnd() * s, 0, 1 + rnd() * 5, s); }
});
export const plasterGrain = () => grain('plaster', 256, [4, 3], (ctx, s) => {
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 900; i++) { const g = Math.floor(105 + rnd() * 46); ctx.fillStyle = `rgba(${g},${g},${g},0.35)`; ctx.beginPath(); ctx.ellipse(rnd() * s, rnd() * s, 3 + rnd() * 16, 2 + rnd() * 5, rnd() * 3, 0, 7); ctx.fill(); }
});
// Pale planks with grain and staggered joints. The floor's own colour shows through, so every room keeps its choice
export const plankWood = () => {
  const tex = grain('planks', 1024, [1, 1], (ctx, s) => {
    let seed = 23; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const rows = 12; const tall = s / rows;
    for (let r = 0; r < rows; r++) for (let x = -rnd() * 300; x < s;) {
      const long = 260 + rnd() * 260; const v = 214 + Math.floor(rnd() * 38);
      ctx.save(); ctx.beginPath(); ctx.rect(x, r * tall, long, tall); ctx.clip();
      ctx.fillStyle = `rgb(${v},${v - 3},${v - 9})`; ctx.fillRect(x, r * tall, long, tall);
      for (let k = 0; k < 13; k++) { const y = (r + rnd()) * tall; ctx.strokeStyle = `rgba(92,62,38,${0.05 + rnd() * 0.1})`; ctx.lineWidth = 0.8 + rnd() * 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.bezierCurveTo(x + long * 0.3, y + rnd() * 12 - 6, x + long * 0.6, y + rnd() * 12 - 6, x + long, y + rnd() * 6 - 3); ctx.stroke(); }
      if (rnd() > 0.72) { ctx.strokeStyle = 'rgba(92,62,38,0.2)'; const cx = x + long * (0.2 + rnd() * 0.6); for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.ellipse(cx, (r + 0.5) * tall, k * 7, k * 3.4, 0, 0, 7); ctx.stroke(); } }
      ctx.restore();
      ctx.fillStyle = 'rgba(58,38,24,0.5)'; ctx.fillRect(x, r * tall, 2, tall); ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(x + 2, r * tall, 1.5, tall);
      x += long;
    }
    for (let r = 0; r < rows; r++) { ctx.fillStyle = 'rgba(58,38,24,0.5)'; ctx.fillRect(0, r * tall, s, 2); ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(0, r * tall + 2, s, 1.5); }
  });
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
};
export const glowSpot = () => grain('spot', 64, [1, 1], (ctx, s) => {
  ctx.clearRect(0, 0, s, s); const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,0.62)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
});

/** Studio light for scenes: soft reflections and natural colour roll-off. Returns a function that frees it. */
export function studioLook(renderer, scene, { reflections = 0.5, exposure = 1 } = {}) {
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = exposure;
  const maker = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const target = maker.fromScene(room, 0.04);
  room.dispose(); maker.dispose();
  scene.environment = target.texture;
  scene.environmentIntensity = reflections;
  return () => { scene.environment = null; target.dispose(); };
}

// ---------- Shapes for furniture: things that are stuffed, turned, sawn or grown ----------

/** A stuffed cushion. `square` keeps the outline boxy (higher) or oval (lower), `puff` makes the sides rounder when lower. */
export function cushion(w, h, d, { square = 6, puff = 2.6, segments = 12 } = {}) {
  const geo = new THREE.BoxGeometry(2, 2, 2, segments, Math.max(6, segments - 4), segments);
  const pos = geo.attributes.position; const nor = geo.attributes.normal; const n = new THREE.Vector3();
  const edge = (v) => Math.sin(v * Math.PI / 2); // more points where the surface bends
  for (let i = 0; i < pos.count; i++) {
    const x = edge(pos.getX(i)); const y = edge(pos.getY(i)); const z = edge(pos.getZ(i));
    const plan = (Math.abs(x) ** square + Math.abs(z) ** square) ** (1 / square);
    const r = (plan ** puff + Math.abs(y) ** puff) ** (-1 / puff);
    pos.setXYZ(i, x * r * w / 2, y * r * h / 2, z * r * d / 2);
    const side = plan > 1e-6 ? plan ** (puff - square) : 0;
    const slope = (v, k) => Math.sign(v) * Math.abs(v) ** (k - 1);
    n.set(side * slope(x, square) / w, slope(y, puff) / h, side * slope(z, square) / d).normalize();
    nor.setXYZ(i, n.x, n.y, n.z);
  }
  return geo;
}

/** The same cushion standing up: w wide, h tall and d thick */
export const pillow = (w, h, d, options) => cushion(w, d, h, options).rotateX(Math.PI / 2);

/** The stitched edge around a cushion of the same size */
export function piping(w, d, { square = 6, thick = 0.008 } = {}) {
  const pts = Array.from({ length: 48 }, (_, i) => {
    const a = (i / 48) * Math.PI * 2; const c = Math.cos(a); const s = Math.sin(a);
    const r = (Math.abs(c) ** square + Math.abs(s) ** square) ** (-1 / square);
    return new THREE.Vector3(c * r * w / 2, 0, s * r * d / 2);
  });
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 96, thick, 6, true);
}

/** Turned on a lathe: [radius, height] points from bottom to top, joined by a smooth line */
export function turnedShape(points, segments = 32, smooth = 5) {
  const line = new THREE.SplineCurve(points.map((p) => new THREE.Vector2(...p))).getPoints((points.length - 1) * smooth);
  return new THREE.LatheGeometry(line.map((p) => p.set(Math.max(0, p.x), p.y)), segments);
}

/** Sawn from a board: any outline, with rounded edges. Lies in the x/y plane, its thickness around z = 0. */
export function panel(shape, thick, round = thick * 0.35) {
  const geo = new THREE.ExtrudeGeometry(shape, { depth: Math.max(1e-4, thick - 2 * round), bevelEnabled: true, bevelSize: round, bevelOffset: -round, bevelThickness: round, bevelSegments: thick > 0.03 ? 3 : 1, curveSegments: shape.corner ? (shape.corner > 0.03 ? 4 : 2) : 12 });
  // The grain of wood runs along the longest side
  geo.computeBoundingBox(); const size = geo.boundingBox.getSize(new THREE.Vector3());
  if (size.y > size.x) { const uv = geo.attributes.uv; const { start, count } = geo.groups[0]; for (let i = start; i < start + count; i++) uv.setXY(i, uv.getY(i), uv.getX(i)); }
  return geo.translate(0, 0, round - thick / 2);
}

export function roundedRect(w, h, r) {
  const s = new THREE.Shape(); const x = w / 2; const y = h / 2; s.corner = r;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2);
  s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
  return s;
}

/** A flat board with round corners, lying down: table tops, shelves, cabinets */
export const slab = (w, h, d, corner = 0.05, round) => panel(roundedRect(w, d, corner), h, round ?? Math.min(h * 0.4, corner * 0.6)).rotateX(-Math.PI / 2);

/** Cloth laid over a bed. Hangs down on the left, on the right and at the foot (+z), with soft folds. */
export function drape(w, d, drop, { folds = 0.012, round = 0.07 } = {}) {
  const geo = new THREE.PlaneGeometry(1, 1, 60, 56);
  const pos = geo.attributes.position;
  // Distance along the cloth, turned into how far out and how far down it is
  const over = (s, half) => {
    const a = Math.abs(s) - (half - round); const arc = round * Math.PI / 2;
    if (a <= 0) return [s, 0];
    if (a < arc) return [Math.sign(s) * (half - round + Math.sin(a / round) * round), round - Math.cos(a / round) * round];
    return [Math.sign(s) * half, round + a - arc];
  };
  for (let i = 0; i < pos.count; i++) {
    const s = pos.getX(i) * (w + 2 * drop); const t = (0.5 - pos.getY(i)) * (d + drop);
    const [x, downX] = over(s, w / 2); const [z, downZ] = t < d / 2 ? [t - d / 2, 0] : over(t - d / 2, d / 2);
    const down = Math.max(downX, downZ); const loose = Math.min(1, down / 0.12);
    const wave = Math.sin(t * 15 + 1) * 0.6 + Math.sin(t * 27) * 0.4; const waveZ = Math.sin(s * 14) * 0.6 + Math.sin(s * 25 + 2) * 0.4;
    pos.setXYZ(i,
      x + Math.sign(x) * loose * (downX >= downZ ? folds * (1 + wave) : 0),
      -down + (1 - loose) * folds * 0.55 * (Math.sin(x * 7 + z * 5) + Math.sin(z * 11 - x * 4)),
      z + loose * (downZ > downX ? folds * (1 + waveZ) : 0));
  }
  geo.computeVertexNormals();
  return geo;
}

/** A clump of leaves: round, but never a ball. `seed` makes each one its own. */
export function clump(r, seed = 1, flat = 0.8) {
  const geo = new THREE.SphereGeometry(r, 28, 20); const pos = geo.attributes.position; const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).divideScalar(r);
    const lump = Math.sin(v.x * 5 + seed) * Math.sin(v.y * 6 + seed * 2.3) * Math.sin(v.z * 5 + seed * 1.7) * 0.2 + Math.sin(v.x * 13 + seed) * Math.sin(v.z * 12 - seed) * Math.sin(v.y * 11) * 0.09;
    v.multiplyScalar(r * (1 + lump)); pos.setXYZ(i, v.x, v.y * flat, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Joins everything made of the same material into one mesh, so a phone has less to draw. Moving parts (userData.play) stay apart. */
export function joinParts(group) {
  group.updateMatrixWorld(true);
  const home = group.matrixWorld.clone().invert(); const sets = new Map();
  const visit = (o) => {
    if (o.userData.play && o !== group) return;
    if (o.isMesh && !o.isInstancedMesh && !Array.isArray(o.material)) {
      const key = `${o.material.uuid}|${o.castShadow}`;
      if (!sets.has(key)) sets.set(key, []);
      sets.get(key).push(o);
    }
    o.children.forEach(visit);
  };
  visit(group);
  for (const list of sets.values()) {
    if (list.length < 2) continue;
    const parts = list.map((o) => {
      const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      for (const name of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(name)) geo.deleteAttribute(name);
      return geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(home, o.matrixWorld));
    });
    const one = new THREE.Mesh(mergeGeometries(parts), list[0].material);
    one.castShadow = list[0].castShadow; one.receiveShadow = true;
    list.forEach((o) => { o.children.slice().forEach((c) => o.parent.attach(c)); o.removeFromParent(); o.geometry.dispose(); });
    parts.forEach((g) => g.dispose());
    group.add(one);
  }
  return group;
}

/** Pale wood with a grain, to colour with a material */
export const timberGrain = () => {
  const tex = grain('timber', 512, [1, 1], (ctx, s) => {
    let seed = 31; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    ctx.fillStyle = 'rgb(240,236,230)'; ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 70; i++) {
      const y = rnd() * s; const bend = rnd() * 14 - 7;
      ctx.strokeStyle = `rgba(84,54,30,${0.05 + rnd() * 0.13})`; ctx.lineWidth = 0.8 + rnd() * 3.4;
      for (const shift of [-s, 0, s]) { ctx.beginPath(); ctx.moveTo(0, y + shift); ctx.bezierCurveTo(s * 0.33, y + shift + bend, s * 0.66, y + shift - bend, s, y + shift); ctx.stroke(); }
    }
  });
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
};
