// What somebody in the 3D room is doing: walking there, turning, sitting down, staying, getting up. And who has the ball.
// Every phone moves its own person and tells the other one about it. No three.js in here, so it can be tested on its own.
import { STUFF, findPath, meetingSpots, moveThing, newThing, newWalker, resolveCollisions, throwTo, walkOn } from './roomPhysics.js';

/** How long things take, in seconds. Not in the list: goes on until somebody stops */
export const LASTS = { hug: 5, tea: 9, wave: 2.6, highfive: 1.9, dance: 10, cheer: 2.6, tuck_in: 4, whisper: 4, pick: 0.75, throw: 0.5, drop: 0.6 };
/** Done face to face, so both walk to each other first */
export const FACING = ['hug', 'tea', 'highfive', 'dance'];
/** Done by two people next to each other on the couch, until one of them lets go */
export const HOLDING = ['cuddle', 'hands'];
const DOWN = 0.95; const UP = 0.7; const CLOSE = 0.47;
const smooth = (t) => t * t * (3 - 2 * t); const mix = (a, b, t) => a + (b - a) * t;
const turnBy = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

export const describe = (seat, act) => (seat === null ? act || null : `sit/${seat}${act ? `/${act}` : ''}`);
export function readAction(text) {
  if (typeof text !== 'string') return { seat: null, act: null };
  const [first, seat, act] = text.split('/');
  return first === 'sit' ? { seat: /^\d$/.test(seat) ? Number(seat) : null, act: act || null } : { seat: null, act: first || null };
}

export function createLife() {
  const w = newWalker(); let plan = null; let next = null; let y = 0; let shift = 0; let landed = false; let bump = 0;
  const wantsOther = () => plan && FACING.includes(plan.act);
  const leave = (then) => { next = then; if (life.seated) { if (plan.phase !== 'up') { plan.phase = 'up'; plan.t = 0; plan.s = 1; plan.act = null; } } else { plan = null; const go = next; next = null; go?.(); } };
  const life = {
    walker: w,
    get busy() { return Boolean(plan || w.path.length); },
    get sitting() { return plan?.seat && plan.phase === 'do' ? plan.seat : null; },
    get seated() { return plan?.seat && ['down', 'do', 'up'].includes(plan.phase) ? plan : null; },
    get act() { return plan?.phase === 'do' ? plan.act : null; },
    get t() { return plan?.t || 0; },
    get phase() { return plan?.phase || null; },
    /** Where the person stands, or would stand after getting up */
    get floor() { return life.seated ? { ...plan.seat.front } : { x: w.x, z: w.z }; },
    get action() { return plan?.seat && plan.phase === 'do' ? describe(plan.index, plan.act) : plan?.phase === 'do' ? plan.act : null; },
    place(x, z, yaw = w.yaw) { Object.assign(w, { x, z, yaw, vx: 0, vz: 0, path: [], stuck: 0 }); plan = null; next = null; y = 0; shift = 0; },
    walk(path) { leave(() => { w.path = path; }); },
    goTo(point, colliders) { const from = life.floor; const path = findPath(from, point, colliders); leave(() => { w.path = path; }); return path.at(-1); },
    sit(seat, index, colliders) { if (life.seated && plan.index === index && plan.phase !== 'up') return; const path = findPath(life.floor, seat.front, colliders); leave(() => { plan = { seat, index, act: null, phase: 'go', t: 0, s: 0, yaw: seat.yaw }; w.path = path; }); },
    stand() { if (life.seated) leave(null); },
    /** Something short, at a spot { x, z, yaw } or right here. `then` runs in the middle of it, when the hands are there */
    do(act, spot, colliders, then) {
      const path = spot && Number.isFinite(spot.x) ? findPath(life.floor, spot, colliders) : [];
      leave(() => { plan = { act, seat: null, phase: 'go', t: 0, yaw: spot?.yaw ?? null, then, middle: spot?.middle }; w.path = path; });
    },
    /** While sitting: something with the hands. null lets go */
    pose(act) { if (plan?.seat && plan.phase === 'do') { plan.act = act; plan.t = 0; } },
    /** `other`: { x, z, here, act }. Returns what the body needs to know */
    update(dt, { push = null, run = false, pace = 1, colliders = [], other = null, face = null, still = false }) {
      landed = false; bump = 0;
      if (push && plan) { if (life.seated) leave(null); else if (plan.phase !== 'do' || plan.act !== 'pick') plan = null; }
      if (life.seated) { // sitting down, sitting, getting up
        const { seat } = plan; plan.t += dt; w.vx = w.vz = 0;
        if (plan.phase === 'down') { plan.s = Math.min(1, plan.s + dt / DOWN); if (plan.s === 1) { plan.phase = 'do'; plan.t = 0; landed = true; } }
        if (plan.phase === 'up') { plan.s = Math.max(0, plan.s - dt / UP); }
        const wantsClose = plan.phase === 'do' && plan.act === 'cuddle' && seat.name === 'sofa';
        shift += ((wantsClose ? 1 : 0) - shift) * (1 - Math.exp(-dt * 3.5));
        if (plan.phase === 'do' && LASTS[plan.act] && plan.t > LASTS[plan.act]) plan.act = null;
        // Bends the knees first, then goes back and up onto the seat, and settles
        const k = smooth(Math.max(0, Math.min(1, (plan.s - 0.22) / 0.78))); const x = mix(seat.x, Math.sign(seat.x) * CLOSE, shift);
        w.x = mix(plan.from.x, x, k); w.z = mix(plan.from.z, seat.z, k); y = seat.y * k + Math.sin(k * Math.PI) * 0.11;
        w.yaw += turnBy(w.yaw, seat.yaw) * (1 - Math.exp(-dt * 9));
        const crouch = plan.phase === 'do' ? 0 : Math.max(0, 1 - Math.abs(plan.s - 0.12) / 0.14);
        if (plan.phase === 'up' && plan.s === 0) { plan = null; y = 0; shift = 0; const go = next; next = null; go?.(); }
        return { landed, bump, crouch, speed: 0, seatedBy: k };
      }
      y = 0;
      const wants = plan && plan.phase !== 'go' ? plan.yaw : null;
      const dance = plan?.phase === 'do' && plan.act === 'dance' && plan.middle;
      let speed = 0;
      if (dance) { // slowly round each other
        const a = plan.start + Math.sin(plan.t * 0.55) * 1.5; const m = plan.middle; const far = plan.far ||= Math.hypot(w.x - m.x, w.z - m.z); const at = resolveCollisions(m.x - Math.sin(a) * far, m.z - Math.cos(a) * far, colliders); const k = 1 - Math.exp(-dt * 6);
        w.x += (at.x - w.x) * k; w.z += (at.z - w.z) * k; w.yaw += turnBy(w.yaw, a) * k; w.vx = w.vz = 0;
      } else {
        const r = walkOn(w, { push: still ? null : push, run, pace, colliders, face: face ?? (w.path.length ? null : wants) }, dt); bump = r.bump; speed = r.speed;
      }
      if (plan) {
        plan.t += dt;
        if (plan.phase === 'go' && !w.path.length && speed < 0.2) { plan.phase = 'turn'; plan.t = 0; }
        if (plan.phase === 'turn' && (plan.yaw === null || Math.abs(turnBy(w.yaw, plan.yaw)) < 0.12 || plan.t > 1.2)) {
          const far = wantsOther() && other?.here && Math.hypot(other.x - w.x, other.z - w.z) > 1.4;
          if (plan.seat) { plan.phase = 'down'; plan.from = { x: w.x, z: w.z }; plan.t = 0; plan.s = 0; } else if (!far || plan.t > 5) { plan.phase = 'do'; plan.t = 0; plan.start = w.yaw; }
        }
        if (plan?.phase === 'do') {
          if (plan.then && plan.t > LASTS[plan.act] * 0.55) { const then = plan.then; plan.then = null; then(); }
          if (plan && plan.t > (LASTS[plan.act] || 3)) plan = null;
        }
      }
      return { landed, bump, crouch: 0, speed, seatedBy: 0 };
    },
    get y() { return y; },
  };
  return life;
}

/** The nearest free seat, on the couch next to the other one if they sit there */
export function chooseSeat(seats, from, other, name) {
  let best = -1; let cost = Infinity;
  seats.forEach((s, i) => {
    if (name && s.name !== name) return;
    if (other && (other.seat === i || Math.hypot(other.x - s.x, other.z - s.z) < 0.45)) return;
    const c = Math.hypot(from.x - s.front.x, from.z - s.front.z) + (seats[other?.seat]?.name === s.name ? 0 : other?.seat != null ? 10 : s.name === 'bed' ? 1.5 : 0);
    if (c < cost) { cost = c; best = i; }
  });
  return best;
}

export const spotsFor = (type, me, other, colliders, otherStays) => {
  const s = meetingSpots(type, me, other, colliders, otherStays); const yaw = Math.atan2(s.you.x - s.me.x, s.you.z - s.me.z); const middle = otherStays ? s.you : { x: (s.me.x + s.you.x) / 2, z: (s.me.z + s.you.z) / 2 };
  const past = type === 'hug' ? 0.4 : 0; // cheek to cheek, not nose to nose
  return { me: { ...s.me, yaw: yaw + past, middle }, you: { ...s.you, yaw: yaw + past + Math.PI, middle } };
};
const isNumber = (n) => typeof n === 'number' && Number.isFinite(n) && Math.abs(n) < 50;
/** A spot that came in from the other phone */
export const checkSpot = (s) => (s && isNumber(s.x) && isNumber(s.z) && isNumber(s.yaw) ? { x: s.x, z: s.z, yaw: s.yaw, middle: isNumber(s.middle?.x) && isNumber(s.middle?.z) ? { x: s.middle.x, z: s.middle.z } : undefined } : null);

/** Your room and theirs is the same place when one of you is visiting */
export const isSamePlace = (mine, theirs) => (['mine', 'partner'].includes(mine) || ['mine', 'partner'].includes(theirs) ? mine !== theirs && ['mine', 'partner'].includes(mine) && ['mine', 'partner'].includes(theirs) : true);

// ---------- The ball and the pillow ----------
/** Whoever touched a thing last moves it, the other phone follows. `seq` counts the touches */
export function createThings(room, colliders = []) {
  const place = (kind, x, z) => { const at = resolveCollisions(x, z, colliders, STUFF[kind].r + 0.03); return { ...newThing(kind, at.x, at.z), seq: 0, mine: false }; };
  const list = [place('ball', 2.1, 1.7), place('pillow', room === 'shared' ? -2.1 : 2.3, room === 'shared' ? 0.6 : 0.3)];
  const take = (t, holder) => { t.seq += 1; t.mine = true; t.holder = holder; };
  return {
    list,
    get held() { return list.find((t) => t.holder === 'me') || null; },
    of: (kind) => list.find((t) => t.kind === kind),
    pick(t) { if (t.holder === 'them') return false; Object.assign(t, { vx: 0, vy: 0, vz: 0 }); take(t, 'me'); return true; },
    /** `caught`: somebody is there to catch it, so it does not bounce off them on this phone first */
    release(t, to, caught) { take(t, null); Object.assign(t, to ? throwTo(t, to) : { vx: 0, vy: 0, vz: 0 }); t.safe = caught ? 1.4 : 0.3; },
    /** Something flying that is not from me */
    get incoming() { return list.find((t) => !t.mine && t.holder === null && t.y > 0.4 && Math.hypot(t.vx, t.vz) > 1.2) || null; },
    /** `me`, `them`: { x, y, z, vx, vz, chest } or null. chest is where a carried thing is */
    update(dt, cs, me, them, canCatch) {
      const got = [];
      for (const t of list) {
        t.safe = Math.max(0, (t.safe || 0) - dt);
        const who = t.holder === 'me' ? me : t.holder === 'them' ? them : null;
        if (who) { t.vx = t.vy = t.vz = 0; const k = 1 - Math.exp(-dt * 22); t.x += (who.chest.x - t.x) * k; t.y += (who.chest.y - t.y) * k; t.z += (who.chest.z - t.z) * k; continue; }
        if (t.holder === 'them') t.holder = null; // they left with it in their hands
        if (canCatch && me && !t.mine && Math.hypot(t.vx, t.vy, t.vz) > 1.2 && t.y > 0.4 && Math.hypot(t.x - me.x, t.z - me.z) < 0.62 && Math.abs(t.y - me.chest.y) < 0.55) { this.pick(t); got.push(t); continue; }
        const people = [me, them].map((p) => (p && t.safe === 0 ? p : { x: 99, z: 99, vx: 0, vz: 0 }));
        moveThing(t, cs, people, dt); if (t.kickedBy === 0) take(t, null);
      }
      return got;
    },
    get moving() { return list.some((t) => t.mine && t.holder === null && Math.hypot(t.vx, t.vy, t.vz) > 0.05); },
    /** For the other phone */
    pack: () => { const mine = list.filter((t) => t.mine).map((t) => [t.kind, ...[t.x, t.y, t.z, t.vx, t.vy, t.vz].map((n) => Math.round(n * 100) / 100), t.holder ? 1 : 0, t.seq]); return mine.length ? mine : null; },
    unpack(rows, theyWin) {
      if (!Array.isArray(rows)) return;
      for (const r of rows.slice(0, 4)) {
        const t = Array.isArray(r) && list.find((q) => q.kind === r[0]); if (!t || !r.slice(1, 7).every(isNumber) || !Number.isInteger(r[8]) || r[8] < t.seq || (r[8] === t.seq && t.mine && !theyWin)) continue;
        const isNew = r[8] > t.seq; const near = Math.hypot(t.x - r[1], t.y - r[2], t.z - r[3]) < 0.4; const k = near && !isNew ? 0.4 : 1;
        t.x += (r[1] - t.x) * k; t.y += (r[2] - t.y) * k; t.z += (r[3] - t.z) * k; [t.vx, t.vy, t.vz] = r.slice(4, 7);
        t.holder = r[7] ? 'them' : null; t.seq = r[8]; t.mine = false;
      }
    },
  };
}
