// How things and people move through the 3D room: momentum, bumping into furniture, finding a way around it, and loose things with weight.
// No three.js in here, so it can be tested on its own. Metres, seconds, x to the right, z to the front.

export const ROOM_BOUNDS = {
  minX: -2.9,
  maxX: 2.9,
  minZ: -2.9,
  maxZ: 2.9,
};
export const CHAR_RADIUS = 0.20;

// Push candidate position out of any overlapping obstacles and keep inside room boundaries
export function resolveCollisions(px, pz, colliders, r = CHAR_RADIUS) {
  let x = px;
  let z = pz;
  let collided = false;
  let hitObstacle = null;

  // Clamp inside boundaries (allow stepping into doorway at x = -3.4 when in door opening z: 0.5 to 1.9)
  const isDoorwayZone = z >= 0.5 && z <= 1.9;
  const effectiveMinX = isDoorwayZone ? -3.45 : ROOM_BOUNDS.minX;
  const bMinX = effectiveMinX + r;
  const bMaxX = ROOM_BOUNDS.maxX - r;
  const bMinZ = ROOM_BOUNDS.minZ + r;
  const bMaxZ = ROOM_BOUNDS.maxZ - r;

  if (x < bMinX) { x = bMinX; collided = true; }
  if (x > bMaxX) { x = bMaxX; collided = true; }
  if (z < bMinZ) { z = bMinZ; collided = true; }
  if (z > bMaxZ) { z = bMaxZ; collided = true; }

  // Resolve against obstacle colliders (2 passes for smooth corner resolution)
  for (let iter = 0; iter < 2; iter++) {
    for (const col of colliders) {
      if (col.type === 'circle') {
        const dx = x - col.cx;
        const dz = z - col.cz;
        const distSq = dx * dx + dz * dz;
        const minD = col.radius + r;

        if (distSq < minD * minD) {
          const dist = Math.sqrt(distSq) || 0.001;
          const push = minD - dist;
          x += (dx / dist) * push;
          z += (dz / dist) * push;
          collided = true;
          hitObstacle = col;
        }
      } else if (col.type === 'box') {
        const closeX = Math.max(col.minX, Math.min(x, col.maxX));
        const closeZ = Math.max(col.minZ, Math.min(z, col.maxZ));
        const dx = x - closeX;
        const dz = z - closeZ;
        const distSq = dx * dx + dz * dz;
        const isInside = x >= col.minX && x <= col.maxX && z >= col.minZ && z <= col.maxZ;

        if (isInside) {
          const dL = Math.abs(x - col.minX);
          const dR = Math.abs(col.maxX - x);
          const dT = Math.abs(z - col.minZ);
          const dB = Math.abs(col.maxZ - z);
          const m = Math.min(dL, dR, dT, dB);

          if (m === dL) x = col.minX - r;
          else if (m === dR) x = col.maxX + r;
          else if (m === dT) z = col.minZ - r;
          else z = col.maxZ + r;

          collided = true;
          hitObstacle = col;
        } else if (distSq < r * r) {
          const dist = Math.sqrt(distSq) || 0.001;
          const push = r - dist;
          x += (dx / dist) * push;
          z += (dz / dist) * push;
          collided = true;
          hitObstacle = col;
        }
      }
    }

    // Re-clamp inside boundaries after push
    if (x < bMinX) { x = bMinX; collided = true; }
    if (x > bMaxX) { x = bMaxX; collided = true; }
    if (z < bMinZ) { z = bMinZ; collided = true; }
    if (z > bMaxZ) { z = bMaxZ; collided = true; }
  }

  return { x, z, collided, obstacle: hitObstacle };
}

const turnBy = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
const isFree = (x, z, colliders, r) => { const at = resolveCollisions(x, z, colliders, r); return Math.hypot(at.x - x, at.z - z) < 0.02; };
const isOpen = (a, b, colliders, r) => { const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.08); for (let i = 1; i < n; i++) if (!isFree(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n, colliders, r)) return false; return true; };

/** The way from one place to another around the furniture, as a few points. Ends as close as somebody can get. */
export function findPath(from, to, colliders, r = CHAR_RADIUS) {
  const goal = resolveCollisions(to.x, to.z, colliders, r); const end = { x: goal.x, z: goal.z };
  if (isOpen(from, end, colliders, r)) return [end];
  const CELL = 0.16; const N = 43; const cell = (v) => Math.max(0, Math.min(N - 1, Math.round(v / CELL) + 21)); const place = (c) => (c - 21) * CELL;
  const free = new Map(); const ok = (i, j) => { const k = i * N + j; if (!free.has(k)) free.set(k, isFree(place(i), place(j), colliders, r)); return free.get(k); };
  const start = cell(from.x) * N + cell(from.z); const target = [cell(end.x), cell(end.z)];
  const cost = new Map([[start, 0]]); const came = new Map(); const done = new Set(); const open = [start];
  const guess = (k) => Math.hypot(Math.floor(k / N) - target[0], (k % N) - target[1]);
  let best = start;
  while (open.length) {
    let at = 0; for (let i = 1; i < open.length; i++) if (cost.get(open[i]) + guess(open[i]) < cost.get(open[at]) + guess(open[at])) at = i;
    const k = open.splice(at, 1)[0]; if (done.has(k)) continue; done.add(k);
    if (guess(k) < guess(best)) best = k; if (guess(k) < 0.5) break;
    const i = Math.floor(k / N); const j = k % N;
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
      const a = i + di; const b = j + dj; if ((!di && !dj) || a < 0 || b < 0 || a >= N || b >= N || !ok(a, b) || (di && dj && !(ok(i, b) && ok(a, j)))) continue;
      const n = a * N + b; const c = cost.get(k) + Math.hypot(di, dj); if (c < (cost.get(n) ?? Infinity)) { cost.set(n, c); came.set(n, k); open.push(n); }
    }
  }
  const cells = []; for (let k = best; k !== undefined && k !== start; k = came.get(k)) cells.unshift({ x: place(Math.floor(k / N)), z: place(k % N) });
  if (guess(best) < 1.5 && (!cells.length || isOpen(cells.at(-1), end, colliders, r))) cells.push(end);
  const path = []; let at = from; // straight on wherever nothing is in the way
  while (cells.length) { let n = cells.length - 1; while (n > 0 && !isOpen(at, cells[n], colliders, r)) n--; at = cells[n]; path.push(at); cells.splice(0, n + 1); }
  return path;
}

export const WALK = 1.45; export const RUN = 2.9;
export const newWalker = (x = 0, z = 0, yaw = 0) => ({ x, z, vx: 0, vz: 0, yaw, path: [], stuck: 0 });

/**
 * Moves a person for one frame. `push` is where the keys point (length 0 to 1), otherwise the path is followed.
 * Starting, stopping and turning take time, like they do for a body with weight. Returns what was bumped into, and how hard.
 */
export function walkOn(w, { push = null, run = false, pace = 1, colliders = [], r = CHAR_RADIUS, face = null }, dt) {
  let wx = 0; let wz = 0; const top = (run ? RUN : WALK) * pace;
  if (push) { w.path = []; wx = push.x * top; wz = push.z * top; } else {
    while (w.path.length && Math.hypot(w.path[0].x - w.x, w.path[0].z - w.z) < (w.path.length > 1 ? 0.14 : 0.025)) w.path.shift();
    if (w.path.length) {
      const dx = w.path[0].x - w.x; const dz = w.path[0].z - w.z; const near = Math.hypot(dx, dz);
      let left = near; for (let i = 1; i < w.path.length; i++) left += Math.hypot(w.path[i].x - w.path[i - 1].x, w.path[i].z - w.path[i - 1].z);
      const go = Math.min(top, Math.sqrt(2 * 3 * left), left * 6 + 0.06); // slows down in time to stop there
      wx = dx / near * go; wz = dz / near * go;
    }
  }
  const want = Math.hypot(wx, wz);
  if (want > 0.05 && face === null) { // turns first, then goes: nobody walks sideways into a turn at full speed
    const off = turnBy(w.yaw, Math.atan2(wx, wz)); const slow = Math.max(0.2, Math.cos(off / 1.6)); wx *= slow; wz *= slow;
    w.yaw += Math.max(-9 * dt, Math.min(9 * dt, off * (1 - Math.exp(-dt * 11))));
  } else if (face !== null) w.yaw += Math.max(-7 * dt, Math.min(7 * dt, turnBy(w.yaw, face) * (1 - Math.exp(-dt * 8))));
  const ax = wx - w.vx; const az = wz - w.vz; const a = Math.hypot(ax, az); const most = (want < 0.05 ? 8 : run ? 6.5 : 5.5) * dt; const k = a > most ? most / a : 1;
  w.vx += ax * k; w.vz += az * k;
  const nx = w.x + w.vx * dt; const nz = w.z + w.vz * dt; const at = resolveCollisions(nx, nz, colliders, r); let bump = 0;
  const px = at.x - nx; const pz = at.z - nz; const p = Math.hypot(px, pz);
  if (p > 1e-5) { const into = -(w.vx * px + w.vz * pz) / p; if (into > 0) { bump = into; w.vx += px / p * into; w.vz += pz / p * into; } }
  w.x = at.x; w.z = at.z;
  w.stuck = w.path.length && Math.hypot(w.vx, w.vz) < 0.05 ? w.stuck + dt : 0; if (w.stuck > 0.7) { w.path = []; w.stuck = 0; }
  return { bump, obstacle: at.obstacle, speed: Math.hypot(w.vx, w.vz) };
}

// ---------- Loose things ----------
const GRAVITY = 9.8; const EDGE = 3.2;
// Tops you can land on. Everything else is taller than a throw
const TOPS = { table: 0.4, sofa: 0.6, bed: 0.52, andy_bed: 0.52, nightstand: 0.5, armchair: 0.36, credenza: 0.75 };
/** What a thing is made of: size, weight, how much it bounces, and how soon it stops on the floor */
export const STUFF = {
  ball: { r: 0.15, mass: 0.3, bounce: 0.72, slide: 0.55, air: 0.12, spin: 1 },
  pillow: { r: 0.15, mass: 0.7, bounce: 0.12, slide: 6.5, air: 0.35, spin: 0.25 },
};
export const newThing = (kind, x, z) => ({ kind, x, y: STUFF[kind].r, z, vx: 0, vy: 0, vz: 0, rx: 0, rz: 0, holder: null, hit: 0 });

/** Gravity, floor, walls, furniture and people. `people`: [{ x, z, vx, vz }]. `hit` is how hard it landed this frame, `kickedBy` who touched it */
export function moveThing(t, colliders, people, dt) {
  const m = STUFF[t.kind]; t.hit = 0; t.kickedBy = -1; if (t.holder !== null) return t;
  const steps = Math.max(1, Math.ceil(dt * 120)); const h = dt / steps;
  for (let i = 0; i < steps; i++) {
    t.vy -= GRAVITY * h; const drag = Math.exp(-m.air * h); t.vx *= drag; t.vz *= drag;
    const wasUnder = t.y - m.r; t.x += t.vx * h; t.y += t.vy * h; t.z += t.vz * h;
    let ground = 0;
    for (const c of colliders) {
      if (c.name === 'partner') continue;
      const top = c.top ?? TOPS[c.name] ?? 2; const cx = c.type === 'circle' ? c.cx : Math.max(c.minX, Math.min(t.x, c.maxX)); const cz = c.type === 'circle' ? c.cz : Math.max(c.minZ, Math.min(t.z, c.maxZ));
      let dx = t.x - cx; let dz = t.z - cz; const d = Math.hypot(dx, dz); const reach = m.r + (c.type === 'circle' ? c.radius : 0);
      if (d >= reach) continue;
      if (wasUnder >= top - 0.05) { if (d < reach - m.r * 0.5) ground = Math.max(ground, top); continue; }
      let out = reach - d;
      if (d < 1e-4) { // right inside: the shortest way out
        const ways = c.type === 'circle' ? [[1, 0, 0]] : [[t.x - c.minX, -1, 0], [c.maxX - t.x, 1, 0], [t.z - c.minZ, 0, -1], [c.maxZ - t.z, 0, 1]];
        const w = ways.reduce((a, b) => (b[0] < a[0] ? b : a)); dx = w[1]; dz = w[2]; out = w[0] + m.r;
      } else { dx /= d; dz /= d; }
      t.x += dx * out; t.z += dz * out; const into = -(t.vx * dx + t.vz * dz);
      if (into > 0) { t.vx += dx * into * (1 + m.bounce); t.vz += dz * into * (1 + m.bounce); t.hit = Math.max(t.hit, into); }
    }
    people.forEach((p, who) => {
      let dx = t.x - p.x; let dz = t.z - p.z; const d = Math.hypot(dx, dz) || 1e-4; const out = m.r + 0.2 - d;
      if (out <= 0 || t.y > 1.6) return; dx /= d; dz /= d; t.x += dx * out; t.z += dz * out;
      const into = p.vx * dx + p.vz * dz - (t.vx * dx + t.vz * dz); if (into <= 0) return;
      const give = 1 / (1 + m.mass); // light things fly further
      t.vx += dx * into * (1 + m.bounce) * give; t.vz += dz * into * (1 + m.bounce) * give;
      if (into > 0.3) { t.vy += into * m.bounce * give * 0.9; t.hit = Math.max(t.hit, into); t.kickedBy = who; }
    });
    for (const [k, v] of [['x', 'vx'], ['z', 'vz']]) if (Math.abs(t[k]) > EDGE - m.r) { t[k] = Math.sign(t[k]) * (EDGE - m.r); if (t[v] * t[k] > 0) { t.hit = Math.max(t.hit, Math.abs(t[v])); t[v] *= -m.bounce; } }
    if (t.y < ground + m.r) {
      t.y = ground + m.r;
      if (t.vy < 0) { const fast = -t.vy; if (fast > 0.5) t.hit = Math.max(t.hit, fast); t.vy = fast > 0.6 ? fast * m.bounce : 0; }
      const v = Math.hypot(t.vx, t.vz); const slow = Math.max(0, v - m.slide * h); const k = v > 0.01 ? slow / v : 0; t.vx *= k; t.vz *= k;
    }
    t.rx += t.vz / m.r * m.spin * h; t.rz -= t.vx / m.r * m.spin * h;
  }
  return t;
}
export const isResting = (t) => t.holder === null && Math.hypot(t.vx, t.vz) < 0.02 && Math.abs(t.vy) < 0.2;

/** The speed that brings a thing from here to there in a nice arc */
export function throwTo(t, to) {
  const { air } = STUFF[t.kind]; const dx = to.x - t.x; const dz = to.z - t.z; const time = 0.42 + Math.hypot(dx, dz) * 0.16; const drag = air * time / (1 - Math.exp(-air * time));
  return { vx: dx / time * drag, vy: (to.y - t.y) / time + GRAVITY * time / 2, vz: dz / time * drag };
}

// ---------- Places to sit, and to meet ----------
/** Where people can sit: the spot itself, which way it faces, and where you stand before you sit down */
export function seatsOf(room, isToyStory) {
  const seat = (name, x, y, z, yaw, out) => ({ name, x, y, z, yaw, front: { x: x + Math.sin(yaw) * out, z: z + Math.cos(yaw) * out } });
  if (room === 'shared' && !isToyStory) return [seat('sofa', -0.72, 0.27, -1.4, 0.12, 0.38), seat('sofa', 0.72, 0.27, -1.4, -0.12, 0.38)];
  const bed = [seat('bed', -1.0, 0.2, -1.75, Math.PI / 2, 0.42), seat('bed', -1.0, 0.2, -0.95, Math.PI / 2, 0.42)];
  return isToyStory ? bed : [...bed, seat('armchair', 1.7, 0.04, -1.2, -Math.PI / 4, 0.62)];
}

const GAP = { hug: 0.9, tea: 1.15, highfive: 1.04, dance: 0.95 }; // their heads are big
/** Two spots facing each other, halfway or (when the other stays put) next to them */
export function meetingSpots(type, a, b, colliders, otherStays = false) {
  const gap = GAP[type]; const dx = b.x - a.x; const dz = b.z - a.z; const line = Math.atan2(dx, dz); const cx = otherStays ? b.x : (a.x + b.x) / 2; const cz = otherStays ? b.z : (a.z + b.z) / 2;
  let best = null;
  for (const away of [0, 0.4, 0.8, 1.2, 1.6]) for (let i = 0; i < (away ? 8 : 1); i++) for (const twist of [0, 0.5, -0.5, 1, -1, Math.PI / 2]) {
    if (otherStays && away) continue;
    const t = line + twist; const mx = cx + Math.sin(i * Math.PI / 4) * away; const mz = cz + Math.cos(i * Math.PI / 4) * away; const half = otherStays ? 0 : gap / 2;
    const you = { x: mx + Math.sin(t) * half, z: mz + Math.cos(t) * half }; const me = { x: you.x - Math.sin(t) * gap, z: you.z - Math.cos(t) * gap };
    const isOk = isFree(me.x, me.z, colliders, 0.2) && (otherStays || isFree(you.x, you.z, colliders, 0.2)); const cost = away + Math.abs(twist) * 0.2;
    if (isOk && (!best || cost < best.cost)) best = { cost, me, you };
  }
  if (!best) return { me: { x: a.x, z: a.z }, you: { x: b.x, z: b.z } };
  return { me: best.me, you: best.you };
}
