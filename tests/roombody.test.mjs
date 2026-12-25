// Moving through the 3D room: weight, ways around furniture, loose things, planted feet. Run: node tests/roombody.test.mjs
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { fixedFurniture } from '../src/utils/roomLayout.js';
import { findPath, isResting, meetingSpots, moveThing, newThing, newWalker, resolveCollisions, seatsOf, throwTo, walkOn, WALK, RUN } from '../src/utils/roomPhysics.js';
import { limpOf } from '../src/utils/limp.js';
import { checkSpot, chooseSeat, createLife, createThings, isSamePlace, readAction, spotsFor } from '../src/utils/roomLife.js';

const room = fixedFurniture('shared'); const dt = 1 / 60; const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const isClear = (p, r = 0.19) => { const q = resolveCollisions(p.x, p.z, room, r); return dist(p, q) < 0.03; };

// Speeds up, keeps its speed, and needs room to stop
let w = newWalker(-2, 1.5, Math.PI / 2); const speeds = [];
for (let i = 0; i < 60; i++) speeds.push(walkOn(w, { push: { x: 1, z: 0 }, colliders: room }, dt).speed);
assert(speeds[0] < 0.2 && Math.abs(speeds.at(-1) - WALK) < 0.02); assert(speeds.every((s, i) => !i || s >= speeds[i - 1] - 1e-6));
const from = w.x; for (let i = 0; i < 40; i++) walkOn(w, { colliders: room }, dt); assert(w.x - from > 0.08 && w.x - from < 0.35 && Math.hypot(w.vx, w.vz) < 0.01);

// Behind the table and back: around the furniture, never through it, and stops on the spot
for (const [a, b] of [[[1.8, -0.9], [-1.8, -0.9]], [[0, 0.6], [0.9, -1.02]], [[2.6, -2.5], [-2.2, 2.4]], [[-2.4, -1], [2.5, -2.4]]]) {
  w = newWalker(a[0], a[1]); w.path = findPath(w, { x: b[0], z: b[1] }, room); assert(w.path.length);
  const goal = w.path.at(-1); let n = 0; while (w.path.length && n++ < 900) { walkOn(w, { colliders: room }, dt); assert(isClear(w), JSON.stringify(w)); }
  assert(dist(w, goal) < 0.05 && dist(goal, { x: b[0], z: b[1] }) < 0.05, `${a} ${b} ${JSON.stringify(w)}`);
}
// Running into the wall is felt, and does not go through it
w = newWalker(1, 1.5, Math.PI / 2); let hard = 0; for (let i = 0; i < 90; i++) hard = Math.max(hard, walkOn(w, { push: { x: 1, z: 0 }, run: true, colliders: room }, dt).bump); assert(hard > RUN * 0.8 && w.x <= 2.7001);

// Seats can be reached, and people can meet anywhere
for (const [kind, toy] of [['shared', false], ['shared', true], ['mine', false], ['partner', false]]) for (const s of seatsOf(kind, toy)) { const c = fixedFurniture(kind, { isToyStory: toy }); const q = resolveCollisions(s.front.x, s.front.z, c, 0.2); assert(dist(q, s.front) < 0.12, `${kind} ${s.name} ${JSON.stringify([q, s.front])}`); }
for (const [a, b] of [[{ x: -2, z: 1 }, { x: 2, z: 1 }], [{ x: 0, z: 0.2 }, { x: 1.7, z: -1.7 }], [{ x: -0.7, z: -1.02 }, { x: 0.7, z: -1.02 }]]) { const m = meetingSpots('hug', a, b, room); assert(isClear(m.me) && isClear(m.you) && Math.abs(dist(m.me, m.you) - 0.9) < 1e-6); }

// A ball bounces and rolls on, a pillow drops and stays. Neither ever leaves the room or ends up in the floor
const rolls = {};
for (const kind of ['ball', 'pillow']) {
  let t = { ...newThing(kind, -1, 1.5), y: 1, vx: 2 }; let bounces = 0; for (let i = 0; i < 1200; i++) { moveThing(t, room, [], dt); if (t.hit > 0.8) bounces++; } assert(isResting(t)); rolls[kind] = [t.x + 1, bounces];
  for (let k = 0; k < 40; k++) { t = { ...newThing(kind, 0, 1), y: 1, vx: Math.cos(k) * 9, vy: 3, vz: Math.sin(k) * 9 }; for (let i = 0; i < 1500; i++) { moveThing(t, room, [], [1 / 144, dt, 0.1][k % 3]); assert(Math.abs(t.x) < 3.2 && Math.abs(t.z) < 3.2 && t.y >= 0.149 && Number.isFinite(t.y)); } assert(isResting(t), JSON.stringify(t)); }
  t = { ...newThing(kind, -1.5, 1.5), y: 0.9 }; const to = { x: 1.5, y: 0.8, z: 0.5 }; Object.assign(t, throwTo(t, to)); let near = 9; for (let i = 0; i < 90; i++) { moveThing(t, [], [], dt); near = Math.min(near, Math.hypot(t.x - to.x, t.y - to.y, t.z - to.z)); } assert(near < 0.12, `${kind} ${near}`); // arrives in the hands
}
assert(rolls.ball[0] > rolls.pillow[0] * 1.5 && rolls.ball[1] >= 3 && rolls.pillow[1] <= 2, JSON.stringify(rolls));
const kicked = newThing('ball', 0.3, 1.5); moveThing(kicked, [], [{ x: 0, z: 1.5, vx: 1.4, vz: 0 }], dt); assert(kicked.vx > 1.4 && kicked.kickedBy === 0);

// Feet: whoever stands on one does not slide, at any speed, in a turn, and at any frame rate
const person = () => {
  const mesh = new THREE.Group(); const part = (y, x = 0) => { const g = new THREE.Group(); g.position.set(x, y, 0); return g; };
  const [body, head, armL, armR, legL, legR] = [part(0), part(1.25), part(0.82, -0.35), part(0.82, 0.35), part(0.32, -0.14), part(0.32, 0.14)];
  mesh.add(body, head); body.add(armL, armR, legL, legR); for (const l of [armL, armR, legL, legR]) l.add(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.3, 0.1), new THREE.MeshStandardMaterial()));
  mesh.userData = { body, head, armL, armR, legL, legR }; return mesh;
};
for (const [step, run] of [[1 / 60, false], [1 / 60, true], [1 / 30, false], [1 / 144, true]]) {
  const mesh = person(); const limp = limpOf(mesh); w = newWalker(-1, 0); let before = null; let steps = 0; let flying = 0; let both = 0;
  for (let i = 0; i * step < 5; i++) {
    const t = i * step; walkOn(w, { push: t < 4 ? { x: Math.sin(t * 1.3), z: Math.cos(t * 1.3) } : null, run, colliders: [] }, step);
    limp.begin(); mesh.position.set(w.x, 0, w.z); mesh.rotation.y = w.yaw; limp.end(step);
    const feet = limp.feet(); if (before) feet.forEach((f, k) => { if (f.down && before[k].down) assert(dist(f, before[k]) < 1e-9, 'a foot slides'); if (f.down && !before[k].down) steps++; });
    if (feet.every((f) => !f.down)) flying++; if (feet.every((f) => f.down)) both++; before = feet;
    assert(Math.max(...feet.filter((f) => f.down).map((f) => dist(f, w)), 0) < 0.45, 'a foot stays behind');
  }
  assert(steps > 10 && steps < 32, `${steps} steps`); assert(run ? flying > 0 : both > 0); assert(before.every((f) => f.down && dist(f, w) < 0.25)); // feet together at the end
}
// A hand gets to where it reaches
const mesh = person(); const limp = limpOf(mesh); const goal = new THREE.Vector3(0.25, 0.9, 0.35); for (let i = 0; i < 90; i++) { limp.begin(); limp.hand('R', goal); limp.end(dt); }
{ const u = mesh.userData; mesh.updateWorldMatrix(true, true); const tip = new THREE.Vector3(0.08, -0.42, 0); limp.begin(); limp.hand('R', goal); limp.end(dt); const d = u.armR.getWorldPosition(new THREE.Vector3()).distanceTo(goal); assert(d < 0.55 && tip); }

// Sitting down: walks there, sits, stays, and gets up again when it is time to go somewhere else
const seats = seatsOf('shared'); const life = createLife(); life.place(2, 1.5, 0); let i = chooseSeat(seats, life.floor, null); assert.equal(i, 1); life.sit(seats[i], i, room);
const run = (l, seconds, more = {}) => { let far = 0; for (let k = 0; k < seconds * 60; k++) { const a = { x: l.walker.x, y: l.y, z: l.walker.z }; l.update(dt, { colliders: room, ...more }); far = Math.max(far, Math.hypot(l.walker.x - a.x, l.y - a.y, l.walker.z - a.z)); } return far; };
assert(run(life, 6) < 0.06, 'nobody jumps to another place'); assert.equal(life.action, 'sit/1'); assert(Math.abs(life.walker.x - 0.72) < 0.01 && life.y === 0.27); run(life, 60); assert.equal(life.sitting.name, 'sofa');
assert.equal(chooseSeat(seats, { x: 2, z: 0 }, { seat: 1, x: 0.72, z: -1.4 }), 0); // not on somebody's lap
life.pose('hands'); run(life, 20); assert.equal(life.action, 'sit/1/hands'); life.pose('tea'); run(life, 10); assert.equal(life.action, 'sit/1');
life.goTo({ x: 2, z: 2 }, room); assert(run(life, 6) < 0.06); assert(dist(life.walker, { x: 2, z: 2 }) < 0.05 && life.y === 0 && !life.busy);
assert.deepEqual(readAction('sit/1/hands'), { seat: 1, act: 'hands' }); assert.deepEqual(readAction('hug'), { seat: null, act: 'hug' }); assert.deepEqual(readAction({}), { seat: null, act: null });
// Two people meet for a hug, one of them gets up for it
const a = createLife(); const b = createLife(); a.place(-2, 1.5); b.place(-2, 0.3); b.sit(seats[0], 0, room); run(b, 5); const meet = spotsFor('hug', a.floor, b.floor, room, false); a.do('hug', meet.me, room); b.do('hug', meet.you, room);
let hugged = 0; for (let k = 0; k < 900; k++) { const p = { x: a.walker.x, z: a.walker.z, here: true }; const q = { x: b.walker.x, z: b.walker.z, here: true }; a.update(dt, { colliders: room, other: q }); b.update(dt, { colliders: room, other: p }); if (a.act === 'hug' && b.act === 'hug') { hugged++; assert(Math.abs(dist(a.walker, b.walker) - 0.9) < 0.1); } } assert(hugged > 200); assert(!a.busy && !b.busy);
assert.equal(checkSpot({ x: 'a', z: 1, yaw: 0 }), null); assert.equal(checkSpot(null), null);
assert(isSamePlace('shared', 'shared') && isSamePlace('mine', 'partner') && !isSamePlace('mine', 'mine') && !isSamePlace('shared', 'mine'));
// The ball goes from one phone to the other: thrown, caught, and in one pair of hands at a time
const one = createThings('shared', room); const two = createThings('shared', room); const body = (x, z) => ({ x, z, vx: 0, vz: 0, chest: { x, y: 0.66, z } }); const A = body(-1.6, 1.6); const B = body(1.4, 1.6);
one.pick(one.of('ball')); one.update(dt, room, A, B, true); one.release(one.of('ball'), B.chest); let caught = 0;
for (let k = 0; k < 120; k++) { one.update(dt, room, A, B, true); two.update(dt, room, B, A, true).forEach(() => caught++); two.unpack(JSON.parse(JSON.stringify(one.pack())), true); one.unpack(two.pack(), false); }
assert.equal(caught, 1); assert.equal(two.held?.kind, 'ball'); assert.equal(one.held, null); assert.equal(one.of('ball').holder, 'them');
two.unpack([['ball', NaN, 1, 1, 0, 0, 0, 0, 99], 'x', null, ['bomb', 1, 1, 1, 0, 0, 0, 0, 99]], true); assert.equal(two.held?.kind, 'ball');
console.log('room bodies ok');
