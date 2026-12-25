// How a character carries itself. The rest of the code says where it goes and what it is doing; this adds what a body does by itself:
// feet that stay where they are put down, knees and elbows, hands that reach things, eyes that look, and weight that swings on.
//   const limp = limpOf(mesh); limp.begin(); ...pose the character... limp.end(delta, { posed, asleep });
//   In between: limp.hand('R', point) reaches for something, limp.look(point) looks at it, limp.mood('tired') changes the walk.
import * as THREE from 'three';

const JOINTS = ['body', 'head', 'armL', 'armR', 'legL', 'legR'];
//              stiffness, damping: on their own, and while they do something on purpose
const FEEL = { body: [120, 15, 130, 17], head: [90, 12, 110, 14], arm: [75, 8.5, 150, 17], leg: [260, 26, 200, 24] };
const TIRED = { body: [70, 7], head: [38, 4.4], arm: [34, 3.4] };
const MOODS = { // slump, bounce, arm swing, speed
  tired: [0.17, 0.6, 0.55, 0.78], happy: [-0.03, 1.5, 1.25, 1.08], calm: [0.02, 1, 1, 1],
};
const clamp = THREE.MathUtils.clamp; const mix = THREE.MathUtils.lerp;
const smooth = (t) => t * t * (3 - 2 * t);
const NECK = 0.3; // how far the neck is below the middle of the head
const HIP = 0.32; const THIGH = 0.14; const ANKLE = 0.04; // the ankle is this far above the floor
const ELBOW = -0.2; const HAND = [0.08, -0.42]; // in the arm: the elbow, and the middle of the hand
const TAU = Math.PI * 2;
const turnTo = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

/** The way somebody walks, from the mood they chose in the app */
export const walkOf = (mood) => (/tired|sleep|sad|sick|stress|lonely|miss|exhaust|gloom/i.test(mood || '') ? 'tired' : /happy|joy|excit|love|energ|playful|great/i.test(mood || '') ? 'happy' : 'calm');
export const paceOf = (mood) => MOODS[walkOf(mood)][3];

/** Moves a spring { a, v } towards `goal`. Small steps, so a slow phone cannot make it explode. */
export function spring(s, goal, stiffness, damping, dt, push = 0) {
  const steps = Math.max(1, Math.ceil(dt * 120)); const h = dt / steps;
  for (let i = 0; i < steps; i++) { s.v += ((goal - s.a) * stiffness - s.v * damping + push) * h; s.a += s.v * h; }
  return s.a;
}

// Lets one limb bend at the knee or elbow (x) and at the ankle (y)
function hinged(limb, isLeg, held) {
  const bend = { value: new THREE.Vector2() };
  limb.updateWorldMatrix(true, true);
  const home = limb.matrixWorld.clone().invert(); const at = isLeg ? -THIGH : ELBOW;
  const bendable = (o) => { for (let p = o; p && p !== limb; p = p.parent) if (p === held) return false; return true; };
  limb.traverse((mesh) => {
    if (!mesh.isMesh || Array.isArray(mesh.material) || !bendable(mesh)) return;
    const toLimb = { value: new THREE.Matrix4().multiplyMatrices(home, mesh.matrixWorld) }; const back = { value: toLimb.value.clone().invert() };
    const material = mesh.material = mesh.material.clone();
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { uBend: bend, uToLimb: toLimb, uBack: back });
      shader.vertexShader = `uniform vec2 uBend; uniform mat4 uToLimb; uniform mat4 uBack;
        vec2 swing(vec2 p, float a) { float s = sin(a); float c = cos(a); return vec2(p.x * c - p.y * s, p.x * s + p.y * c); }\n${shader.vertexShader}`
        .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
          vec3 rest = (uToLimb * vec4(position, 1.0)).xyz;
          float lower = uBend.x * smoothstep(${(at + 0.06).toFixed(3)}, ${(at - 0.06).toFixed(3)}, rest.y);
          float foot = ${isLeg ? 'uBend.y * smoothstep(-0.18, -0.22, rest.y)' : '0.0'};
          vec3 turned = mat3(uToLimb) * objectNormal; turned.yz = swing(swing(turned.yz, foot), lower);
          objectNormal = normalize(mat3(uBack) * turned);`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vec3 inLimb = (uToLimb * vec4(transformed, 1.0)).xyz;
          inLimb.yz = swing(inLimb.yz - vec2(-0.27, 0.0), foot) + vec2(-0.27, 0.0);
          inLimb.yz = swing(inLimb.yz - vec2(${at.toFixed(3)}, 0.0), lower) + vec2(${at.toFixed(3)}, 0.0);
          transformed = (uBack * vec4(inLimb, 1.0)).xyz;`);
    };
    material.customProgramCacheKey = () => (isLeg ? 'knee' : 'elbow');
  });
  return bend.value;
}

const X = new THREE.Vector3(1, 0, 0); const Y = new THREE.Vector3(0, 1, 0);
const v1 = new THREE.Vector3(); const v2 = new THREE.Vector3(); const v3 = new THREE.Vector3(); const v4 = new THREE.Vector3(); const v5 = new THREE.Vector3(); const v6 = new THREE.Vector3();
const m1 = new THREE.Matrix4(); const m2 = new THREE.Matrix4(); const q1 = new THREE.Quaternion(); const inv = new THREE.Matrix4();
/** Turns a bent limb so that its end, `end` in its own space, points along `to`, with the knee or elbow on the side of `pole` */
function aim(out, end, to, pole, side) {
  const a = v1.copy(end).normalize(); const n = v2.copy(X).multiplyScalar(side); n.addScaledVector(a, -n.dot(a)).normalize();
  m1.makeBasis(a, n, v3.crossVectors(a, n));
  const b = v4.copy(to).normalize(); const k = v5.crossVectors(b, pole);
  if (k.lengthSq() < 1e-5) k.set(side, 0, 0).addScaledVector(b, -b.x * side);
  k.normalize(); m2.makeBasis(b, k, v6.crossVectors(b, k));
  return out.setFromRotationMatrix(m2.multiply(m1.transpose()));
}

function createLimp(mesh) {
  const springs = {}; const bends = {}; let base = null; let joints = null; let style = MOODS.calm; let isTired = false;
  let last = null; let speed = 0; let phase = Math.random(); let clock = Math.random() * 9; let fall = 0; let drop = 0; let grip = 0; let dip = 0;
  const flow = { x: 0, z: 0, f: 0, r: 0, turn: 0, af: 0, ar: 0 }; const squash = { a: 1, v: 0 };
  const feet = [-1, 1].map((side) => ({ side, x: 0, z: 0, yaw: 0, u: -1, from: null, y: 0, pitch: 0 }));
  const arms = { L: { side: -1, point: new THREE.Vector3(), on: false, w: 0, pole: new THREE.Vector3() }, R: { side: 1, point: new THREE.Vector3(), on: false, w: 0, pole: new THREE.Vector3() } };
  const gaze = { point: new THREE.Vector3(), on: false, yaw: { a: 0, v: 0 }, pitch: { a: 0, v: 0 } };
  const lean = new THREE.Vector3(); const nod = new THREE.Vector3(); const at = new THREE.Vector3(); const to = new THREE.Vector3(); const end = new THREE.Vector3(); const pole = new THREE.Vector3(); const turn = new THREE.Quaternion();

  const rest = (foot, width) => { const c = Math.cos(mesh.rotation.y); const s = Math.sin(mesh.rotation.y); const w = foot.side * width; return [mesh.position.x + w * c, mesh.position.z - w * s]; };
  const settleFeet = () => feet.forEach((f) => { [f.x, f.z] = rest(f, 0.13); f.yaw = mesh.rotation.y; f.u = -1; f.y = 0; f.pitch = 0; });

  // Walking: a foot on the floor does not move. It is lifted, swings to where the body is going to be, and carries the weight again
  function step(dt, walk, run) {
    const stride = 0.2 + speed * 0.135; const cycle = speed > 0.12 ? (2 * stride) / speed : 1; const air = 0.4 + run * 0.2;
    const before = phase; if (speed > 0.12) phase = (phase + dt / cycle) % 1;
    for (const f of feet) {
      const start = f.side < 0 ? 0 : 0.5; const passed = speed > 0.12 && (before <= start ? phase >= start || phase < before : phase < before && phase >= start);
      const [rx, rz] = rest(f, mix(0.13, 0.085, walk)); const off = Math.hypot(f.x - rx, f.z - rz); const other = feet[f.side < 0 ? 1 : 0];
      if (off > 1) { f.x = rx; f.z = rz; f.u = -1; } // it was put somewhere else
      const uneasy = speed <= 0.3 && other.u < 0 && (off > 0.05 || Math.abs(turnTo(f.yaw, mesh.rotation.y)) > 0.45);
      if (f.u < 0 && (passed || uneasy || off > 0.34)) { f.u = 0; f.from = [f.x, f.z, f.yaw, f.y]; }
      if (f.u >= 0) {
        const time = speed > 0.3 ? air * cycle : 0.24;
        f.u = Math.min(1, f.u + dt / time);
        const ahead = speed > 0.12 ? (1 - f.u) * time + ((1 - air) * cycle) / 2 : 0; const k = smooth(f.u);
        f.x = mix(f.from[0], rx + flow.x * ahead, k); f.z = mix(f.from[1], rz + flow.z * ahead, k); f.yaw = f.from[2] + turnTo(f.from[2], mesh.rotation.y) * k;
        f.y = mix(f.from[3], 0, k) + Math.sin(f.u * Math.PI) * (0.035 + walk * 0.02 + run * 0.09);
        f.pitch = mix(0.5 * walk, -0.3 * walk, k) * Math.sin(Math.min(1, f.u + 0.15) * Math.PI); // toe leaves last, heel arrives first
        if (f.u === 1) { f.u = -1; f.y = 0; f.pitch = 0; dip = Math.max(dip, 0.3 + run * 0.7); }
      } else { // the heel comes up once the body has passed the foot
        const s = Math.sin(mesh.rotation.y); const c = Math.cos(mesh.rotation.y); const behind = clamp(((mesh.position.x - f.x) * s + (mesh.position.z - f.z) * c - 0.05) / 0.2, 0, 1) * walk;
        f.y = behind * 0.05; f.pitch = behind * 0.55;
      }
    }
  }

  // Knees and hips so that the ankle is exactly where the foot is
  function plant(f, name) {
    const leg = joints[name]; const { body } = joints;
    inv.copy(body.matrixWorld).invert();
    at.set(f.x, mesh.position.y + ANKLE + f.y, f.z).applyMatrix4(inv).sub(leg.position);
    const far = at.length(); const stretch = clamp(far / (2 * THIGH), 1, 1.18); const d = clamp(far / stretch, 0.13, 2 * THIGH - 0.0005);
    const knee = Math.acos(clamp((d * d) / (2 * THIGH * THIGH) - 1, -1, 1));
    end.set(0, -THIGH - THIGH * Math.cos(knee), -THIGH * Math.sin(knee));
    const yaw = f.yaw - mesh.rotation.y + f.side * 0.1; pole.set(Math.sin(yaw), 0, Math.cos(yaw));
    aim(leg.quaternion, end, at, pole, -1); leg.scale.y = stretch;
    const shin = nod.set(0, -Math.cos(knee), -Math.sin(knee)).applyQuaternion(leg.quaternion);
    bends[name]?.set(knee, clamp(f.pitch - body.rotation.x - Math.atan2(-shin.z, -shin.y), -1.2, 1.2));
    springs[name].bend = { a: knee, v: 0 };
    ['x', 'y', 'z'].forEach((k, i) => { springs[name][i].a = leg.rotation[k]; springs[name][i].v = 0; });
  }

  // The hand goes to a point in the room, as far as the arm allows
  function reach(arm, name, dt) {
    arm.w += ((arm.on ? 1 : 0) - arm.w) * (1 - Math.exp(-dt * (arm.on ? 9 : 7))); if (arm.w < 0.01) return;
    const joint = joints[name]; const { body } = joints; const held = mesh.userData[`hand${name[3]}`];
    inv.copy(body.matrixWorld).invert(); to.copy(arm.point).applyMatrix4(inv).sub(joint.position);
    const hx = arm.side * HAND[0]; const fore = HAND[1] - ELBOW; const full = Math.hypot(HAND[0], HAND[1]);
    const far = to.length(); const stretch = clamp(far / full, 1, 1.28); const d = clamp(far / stretch, 0.17, full - 0.001);
    const elbow = Math.acos(clamp((d * d - hx * hx - ELBOW * ELBOW - fore * fore) / (2 * ELBOW * fore), -1, 1));
    end.set(hx, ELBOW + fore * Math.cos(elbow), -fore * Math.sin(elbow));
    pole.copy(arm.pole); if (!pole.lengthSq()) pole.set(arm.side * 0.7, -0.6, -0.5);
    aim(turn, end, to, pole, 1);
    joint.quaternion.slerp(turn, smooth(arm.w)); joint.scale.y = mix(1, stretch, arm.w);
    const bend = mix(bends[name]?.x ?? 0, -elbow, smooth(arm.w));
    bends[name]?.set(bend, 0); springs[name].bend.a = bend;
    ['x', 'y', 'z'].forEach((k, i) => { springs[name][i].a = joint.rotation[k]; springs[name][i].v = 0; });
    if (held) holdOut(held, bend);
  }
  const holdOut = (held, bend) => { held.rotation.x = bend; held.position.set(0, ELBOW - ELBOW * Math.cos(bend), -ELBOW * Math.sin(bend)); };

  return {
    /** The same person in other clothes: carry on in the middle of the movement */
    wear(next) { mesh = next; joints = null; base = null; },
    mood(name) { const key = walkOf(name); style = MOODS[key]; isTired = key === 'tired'; },
    hand(side, point, bendTowards) { const arm = arms[side]; arm.on = Boolean(point); if (point) arm.point.copy(point); if (bendTowards) arm.pole.copy(bendTowards); else arm.pole.set(0, 0, 0); },
    look(point) { gaze.on = Boolean(point); if (point) gaze.point.copy(point); },
    /** Bends the knees, before a jump or to pick something up. 0 to 1 */
    crouch(depth) { grip = depth; },
    jolt(f = 1) { if (!springs.body?.length) return; springs.body[0].v -= 5 * f; springs.head[0].v -= 6 * f; springs.armL[0].v -= 9 * f; springs.armR[0].v -= 8 * f; springs.armL[2].v -= 5 * f; springs.armR[2].v += 5 * f; },
    /** Where a foot is and whether it carries weight, for tests */
    feet: () => feet.map((f) => ({ x: f.x, z: f.z, down: f.u < 0 })),

    /** Puts back the pose from before, so the code that poses the character never sees what was added */
    begin() {
      if (joints) for (const n of JOINTS) joints[n].userData.bend = 0;
      if (!base) return;
      for (const [joint, r, p, s] of base) { joint.rotation.copy(r); joint.position.copy(p); joint.scale.copy(s); }
      base = null;
    },
    end(delta, { posed = false, standing = false, asleep = false } = {}) { // standing: posed, with both feet still on the floor
      const u = mesh.userData;
      if (u.isRiggedGLB || !u.body || !u.head || !u.armL || !u.armR || !u.legL || !u.legR) return;
      if (joints?.body !== u.body) {
        const isNew = !springs.body;
        joints = Object.fromEntries(JOINTS.map((n) => [n, u[n]]));
        for (const n of JOINTS) {
          const r = joints[n].rotation;
          if (isNew) { springs[n] = ['x', 'y', 'z'].map((k) => ({ a: r[k], v: 0 })); springs[n].bend = { a: 0, v: 0 }; }
          if (n.startsWith('arm') || n.startsWith('leg')) bends[n] = hinged(joints[n], n.startsWith('leg'), u[`hand${n[3]}`]);
        }
        if (isNew) settleFeet();
      }
      const dt = clamp(delta, 0.001, 0.05); clock += dt;

      // How it moves over the floor, seen from the character itself
      const now = { x: mesh.position.x, y: mesh.position.y, z: mesh.position.z, t: mesh.rotation.y };
      last ||= now;
      let vx = (now.x - last.x) / dt; let vz = (now.z - last.z) / dt; let vy = (now.y - last.y) / dt;
      if (Math.hypot(vx, vz) > 9) { vx = vz = 0; settleFeet(); } // put somewhere else, not walked there
      if (Math.abs(vy) > 12) vy = 0;
      const spin = clamp(turnTo(last.t, now.t) / dt, -9, 9);
      last = now;
      const c = Math.cos(now.t); const s = Math.sin(now.t); const ease = 1 - Math.exp(-dt * 14);
      flow.x += (vx - flow.x) * ease; flow.z += (vz - flow.z) * ease;
      const f = flow.x * s + flow.z * c; const r = flow.x * c - flow.z * s;
      flow.af += (clamp((f - flow.f) / dt, -16, 16) - flow.af) * ease; flow.ar += (clamp((r - flow.r) / dt, -16, 16) - flow.ar) * ease;
      flow.f = f; flow.r = r; flow.turn += (spin - flow.turn) * ease;
      speed = Math.hypot(flow.x, flow.z);

      if (asleep) {
        for (const n of JOINTS) { const rot = joints[n].rotation; springs[n].forEach((q, i) => { q.a = rot[['x', 'y', 'z'][i]]; q.v = 0; }); springs[n].bend.a = 0; bends[n]?.set(0, 0); }
        settleFeet(); return;
      }
      base = JOINTS.map((n) => [joints[n], joints[n].rotation.clone(), joints[n].position.clone(), joints[n].scale.clone()]);

      const goal = Object.fromEntries(JOINTS.map((n) => { const q = joints[n].rotation; return [n, [q.x, q.y, q.z, joints[n].userData.bend || 0]]; }));
      const inAir = now.y > 0.1 && !posed; const onFeet = (!posed || standing) && !inAir;
      const [slump, bounce, swing] = style; const walk = clamp(speed / 1.1, 0, 1); const run = clamp((speed - 1.7) / 1, 0, 1);
      const { body, head } = joints;
      if (!posed) {
        const wave = Math.sin((phase + 0.02) * TAU + 0.9); // the left leg is in front when this is high
        const breath = Math.sin(clock * 1.7) * 0.012; const shift = Math.sin(clock * 0.43) * (1 - walk);
        goal.body = [slump + 0.02 + walk * 0.05 + run * 0.17 + breath * 0.5, -wave * 0.13 * walk, -wave * 0.03 * walk + shift * 0.02];
        goal.head = [slump * 0.8 - run * 0.1 - walk * 0.02 - breath, wave * 0.09 * walk + Math.sin(clock * 0.31) ** 3 * 0.35 * (1 - walk), Math.sin(clock * 0.53) * 0.035 * (1 - walk) + wave * 0.015 * walk];
        for (const [n, side] of [['armL', -1], ['armR', 1]]) {
          const sw = -side * wave * swing * walk; // opposite to the leg on the same side
          goal[n] = [-goal.body[0] + sw * mix(0.42, 0.75, run) - run * 0.15 + breath, 0, side * (0.06 + run * 0.12), -(0.16 + walk * 0.18 + Math.max(0, -sw) * 0.35 + run * 0.95)];
        }
        if (inAir) { // the knees come up, the arms help to keep balance
          const up = clamp(vy / 3, -1, 1); const tuck = clamp(now.y / 0.4, 0, 1);
          goal.armL = [-0.5 - up * 0.5, 0, -0.55 + up * 0.2, -0.5]; goal.armR = [-0.5 - up * 0.5, 0, 0.55 - up * 0.2, -0.5];
          goal.legL = [-0.55 * tuck, 0, -0.06, 0.95 * tuck]; goal.legR = [-0.25 * tuck, 0, 0.06, 0.7 * tuck]; goal.body[0] = 0.12; goal.head[0] = -up * 0.12;
        }
      }

      // Look at something: first the eyes, then the head
      let yaw = 0; let pitch = 0;
      if (gaze.on) {
        at.copy(gaze.point); at.x -= now.x; at.z -= now.z; at.y -= now.y + 1.25;
        yaw = turnTo(now.t, Math.atan2(at.x, at.z)); pitch = clamp(-Math.atan2(at.y, Math.max(0.3, Math.hypot(at.x, at.z))), -0.4, 0.45);
        if (Math.abs(yaw) > 2) { yaw = 0; pitch = 0; } // behind: that would hurt
        yaw = clamp(yaw, -1, 1);
      }
      spring(gaze.yaw, yaw, 60, 14, dt); spring(gaze.pitch, pitch, 60, 14, dt);
      if (gaze.on || Math.abs(gaze.yaw.a) > 0.01) { goal.head[0] = goal.head[0] * 0.5 + gaze.pitch.a * 0.8; goal.head[1] = goal.head[1] * (gaze.on ? 0.15 : 1) + gaze.yaw.a * 0.75; }
      u.moveEyes?.(clamp((gaze.on ? yaw - gaze.yaw.a * 0.6 : Math.sin(clock * 0.31) ** 3) * 0.6 + flow.turn * 0.08, -1, 1), clamp(gaze.on ? -pitch * 1.6 : 0, -1, 1));

      if (inAir) fall = Math.min(fall, vy);
      else if (fall < -1) { // the knees take the landing
        const hit = Math.min(1, -fall / 4.5); fall = 0; dip = 1.5 * hit; settleFeet();
        squash.v -= 1.5 * hit; springs.head[0].v += 2.2 * hit; springs.body[0].v += 1.1 * hit; springs.armL[0].v += 2 * hit; springs.armR[0].v += 2 * hit;
      } else fall = 0;

      const give = posed ? 0.2 : 1; const out = Math.abs(flow.turn);
      const push = { // weight that wants to go on
        body: [-flow.af * 1.1, 0, flow.ar * 0.9], head: [-flow.af * 0.5, flow.turn * 1.4, flow.ar * 0.4],
        armL: [flow.af * 1.6, 0, -flow.ar * 1.4 - out * 1.2], armR: [flow.af * 1.6, 0, -flow.ar * 1.4 + out * 1.2], legL: [0, 0, 0], legR: [0, 0, 0],
      };
      for (const n of JOINTS) {
        const kind = FEEL[n] ? n : n.slice(0, 3); const [k, d] = isTired && !posed ? TIRED[kind] || FEEL[kind] : FEEL[kind]; const [, , kPosed, dPosed] = FEEL[kind];
        const rot = joints[n].rotation; const q = springs[n];
        ['x', 'y', 'z'].forEach((axis, i) => { rot[axis] = clamp(spring(q[i], goal[n][i], posed ? kPosed : k, posed ? dPosed : d, dt, push[n][i] * give), -3.4, 3.4); });
        if (bends[n]) { const bend = clamp(spring(q.bend, goal[n][3], 130, 15, dt), n.startsWith('leg') ? 0 : -2.5, n.startsWith('leg') ? 2.3 : 0); bends[n].set(bend, 0); const held = u[`hand${n[3]}`]; if (held && n.startsWith('arm')) holdOut(held, bend); }
      }
      spring(squash, 1, 170, 15, dt); squash.a = clamp(squash.a, 0.82, 1.1);
      body.scale.y *= squash.a; const wide = 1 / Math.sqrt(squash.a); body.scale.x *= wide; body.scale.z *= wide;

      let rise = 0; let side = 0;
      if (onFeet) {
        step(dt, walk, run);
        dip *= Math.exp(-dt * 9);
        rise = -0.012 * walk - dip * 0.035 - grip * 0.1 + Math.cos(phase * 2 * TAU) * (0.012 + run * 0.022) * walk * bounce;
        side = Math.sin(phase * TAU + 0.6) * 0.02 * walk * (1 - run) + Math.sin(clock * 0.43) * 0.018 * (1 - walk); // over the leg that carries
        // Low enough that both legs reach the floor
        let need = 0;
        for (const ft of feet) { const [hx, hz] = rest(ft, 0.14); const h = Math.min(0.28, Math.hypot(ft.x - hx, ft.z - hz)); if (ft.u < 0) need = Math.max(need, HIP - ANKLE - ft.y - Math.sqrt(Math.max(0.03, 0.105 - h * h)) + rise); }
        drop += (Math.max(0, need) - drop) * (1 - Math.exp(-dt * 24)); rise -= drop;
      } else { settleFeet(); drop = 0; }
      body.position.y += rise; body.position.x += side;

      mesh.updateWorldMatrix(true, false); body.updateMatrix(); body.matrixWorld.multiplyMatrices(mesh.matrixWorld, body.matrix);
      if (onFeet) { plant(feet[0], 'legL'); plant(feet[1], 'legR'); }
      reach(arms.L, 'armL', dt); reach(arms.R, 'armR', dt);

      // The head sits on the neck: it goes where the shoulders go, and hangs from there
      lean.set(0, 1.25 - NECK, 0); nod.copy(lean).multiply(body.scale).applyQuaternion(q1.setFromEuler(body.rotation)).sub(lean); head.position.add(nod); head.position.y += rise; head.position.x += side;
      nod.copy(Y).multiplyScalar(NECK).applyEuler(head.rotation); nod.y -= NECK; head.position.add(nod);
    },
  };
}

const known = new WeakMap();
export function limpOf(mesh) {
  if (!known.has(mesh)) known.set(mesh, createLimp(mesh));
  return known.get(mesh);
}
/** `next` replaces `old`, in the middle of whatever it was doing */
export function changeClothes(old, next) {
  if (!old || !known.has(old) || old === next) return;
  const limp = known.get(old); known.delete(old); limp.wear(next); known.set(next, limp);
}
