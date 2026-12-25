// Where things stand in the 3D room, in metres. Used by the room itself and by the floor plan in Decorate.
// x runs from left to right, z from the back wall to the front.

const WALL = 3.27; // the skirting board; the wall is just behind it
const NEAR_WALL = 0.75;
const TAU = Math.PI * 2;

// Left, right, back and front edge of each thing, measured from its middle, before it is turned
const EDGES = {
  tv_retro: [-0.5, 0.5, -0.25, 0.26], tv_modern: [-0.7, 0.7, -0.23, 0.23], bookshelf: [-0.58, 0.58, -0.23, 0.22],
  coffee_station: [-0.46, 0.46, -0.3, 0.3], neon_heart: [-0.37, 0.37, 0.09, 0.13], cat_bed: [-0.48, 0.48, -0.48, 0.48],
  guitar: [-0.24, 0.24, -0.19, 0.22], sunset_lamp: [-0.2, 0.2, -0.2, 0.2], floor_lamp: [-0.25, 0.62, -0.25, 0.25],
  telescope: [-0.41, 0.43, -0.37, 0.37], photo_easel: [-0.36, 0.36, -0.57, 0.06], plant_pot: [-0.45, 0.45, -0.45, 0.45],
  toy_woody_buzz: [-0.35, 0.37, -0.2, 0.2], toy_rex: [-0.28, 0.28, -0.66, 0.39], toy_hamm_bank: [-0.28, 0.28, -0.4, 0.41],
  toy_slinky: [-0.15, 0.15, -0.38, 0.45], toy_forky: [-0.23, 0.22, -0.11, 0.11], toy_space_lamp: [-0.24, 0.24, -0.24, 0.24],
  toy_alien_claw_lamp: [-0.26, 0.26, -0.26, 0.26], toy_pixar_ball: [-0.43, 0.32, -0.3, 0.3]
};
export const edgesOf = (type) => EDGES[type] || [-0.35, 0.35, -0.35, 0.35];

// These have a back: next to a wall they turn to face the room
const HAS_BACK = new Set(['tv_retro', 'tv_modern', 'bookshelf', 'coffee_station', 'neon_heart']);
const HANGS = new Set(['neon_heart']);
const TURNS = { back: 0, left: Math.PI / 2, front: Math.PI, right: -Math.PI / 2 };

/** The corners of a thing on the floor, turned the same way three.js turns it */
export function cornersOf({ type, x = 0, z = 0, rotation = 0 }) {
  const [l, r, b, f] = edgesOf(type); const c = Math.cos(rotation); const s = Math.sin(rotation);
  return [[l, b], [r, b], [r, f], [l, f]].map(([px, pz]) => [x + px * c + pz * s, z - px * s + pz * c]);
}
export function boundsOf(item) {
  const corners = cornersOf(item); const xs = corners.map((p) => p[0]); const zs = corners.map((p) => p[1]);
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) };
}

const tidy = (v) => Number(v.toFixed(2)) || 0;
function keepInside(item) {
  const b = boundsOf(item);
  return { ...item,
    x: tidy(item.x + Math.max(0, -WALL - b.minX) - Math.max(0, b.maxX - WALL)),
    z: tidy(item.z + Math.max(0, -WALL - b.minZ) - Math.max(0, b.maxZ - WALL)) };
}

/** Where a thing ends up when it is let go at x, z. Things with a back go flat against a wall that is close. */
export function settle(item, x, z, turnToWall = true) {
  const moved = { ...item, x, z, rotation: item.rotation || 0 };
  if (turnToWall && HAS_BACK.has(item.type)) {
    const gaps = { left: x + WALL, right: WALL - x, back: z + WALL, front: WALL - z };
    const wall = Object.keys(gaps).reduce((a, b) => (gaps[b] < gaps[a] ? b : a));
    if (gaps[wall] < NEAR_WALL || HANGS.has(item.type)) {
      const away = WALL + edgesOf(item.type)[2];
      const flat = { left: { x: -away }, right: { x: away }, back: { z: -away }, front: { z: away } }[wall];
      return keepInside({ ...moved, rotation: Number(TURNS[wall].toFixed(3)), ...flat });
    }
  }
  return keepInside(moved);
}

export const turned = (item) => keepInside({ ...item, rotation: Number((((item.rotation || 0) + Math.PI / 4) % TAU).toFixed(3)) });

const DOORWAY = { name: 'door', minX: -3.4, maxX: -2.7, minZ: 0.6, maxZ: 1.8 };

/** Furniture that belongs to the room and cannot be moved. Circles have cx, cz and radius. */
export function fixedFurniture(room, { isToyStory = false, hasFireplace = false } = {}) {
  const box = (name, minX, maxX, minZ, maxZ) => ({ type: 'box', name, minX, maxX, minZ, maxZ });
  const circle = (name, cx, cz, radius) => ({ type: 'circle', name, cx, cz, radius });
  if (isToyStory) return [box('andy_bed', -2.7, -0.9, -2.85, -0.35), box('andy_dresser', 0.85, 2.15, -2.85, -1.95), circle('alien1', 1.7, 0.5, 0.32)];
  const list = room === 'shared'
    ? [box('credenza', -3.3, -1.7, -2.9, -2.1), box('sofa', -1.45, 1.45, -2.35, -1.25), circle('table', 0, -0.85, 0.48)]
    : [box('credenza', -3.3, -2.4, -1.45, 0.15), box('bed', -2.65, -0.95, -2.75, -0.55), box('nightstand', -0.95, -0.35, -2.75, -2.15), circle('armchair', 1.7, -1.2, 0.52)];
  if (room === 'partner') list.push(circle('plant', 2.6, -2.4, 0.38));
  else if (hasFireplace) list.push(box('fireplace', 2.3, 3.3, 0.2, 1.4));
  return list;
}

/** True when a thing stands in another thing or in front of the door */
export function isBlocked(item, items, fixed) {
  if (HANGS.has(item.type)) return false;
  const a = boundsOf(item); const slack = 0.06;
  const hits = (b) => a.minX < b.maxX - slack && a.maxX > b.minX + slack && a.minZ < b.maxZ - slack && a.maxZ > b.minZ + slack;
  return hits(DOORWAY)
    || fixed.some((f) => hits(f.type === 'circle' ? { minX: f.cx - f.radius, maxX: f.cx + f.radius, minZ: f.cz - f.radius, maxZ: f.cz + f.radius } : f))
    || items.some((other) => other.id !== item.id && !HANGS.has(other.type) && hits(boundsOf(other)));
}

/** A free place for something new: along a wall if it has a back, otherwise as close as possible to where it usually stands */
export function freeSpot(item, items, fixed) {
  const steps = Array.from({ length: 27 }, (_, i) => (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.2);
  const places = HAS_BACK.has(item.type)
    ? ['left', 'back', 'right', 'front'].flatMap((wall) => steps.map((s) => ({ left: [-WALL, s], right: [WALL, s], back: [s, -WALL], front: [s, WALL] })[wall]))
    : steps.flatMap((sx) => steps.map((sz) => [item.x + sx, item.z + sz])).filter(([x, z]) => Math.abs(x) < 3 && Math.abs(z) < 3)
      .sort((a, b) => Math.hypot(a[0] - item.x, a[1] - item.z) - Math.hypot(b[0] - item.x, b[1] - item.z));
  for (const [x, z] of places) {
    const spot = settle(item, x, z);
    if (!isBlocked(spot, items, fixed)) return spot;
  }
  return settle(item, item.x, item.z);
}

/** The list with one thing changed, added, or (with null) taken away. Everything else stays as it is, also what a partner just moved. */
export function putItem(list, id, item) {
  if (!item) return list.filter((d) => d.id !== id);
  return list.some((d) => d.id === id) ? list.map((d) => (d.id === id ? item : d)) : [...list, item];
}
