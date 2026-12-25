// What the body does while somebody hugs, waves, drinks tea or sits. limp.js joins one pose to the next, so nothing here has to blend.
import * as THREE from 'three';
import { limpOf } from './limp.js';

const at = (m, x, y, z) => { const c = Math.cos(m.rotation.y); const s = Math.sin(m.rotation.y); return new THREE.Vector3(m.position.x + x * c + z * s, m.position.y + y, m.position.z - x * s + z * c); };
const face = (m) => at(m, 0, 1.25, 0.3);
const HOME = { body: [0, 0, 0], head: [0, 1.25, 0], armL: [-0.35, 0.82, 0], armR: [0.35, 0.82, 0], legL: [-0.14, 0.32, 0], legR: [0.14, 0.32, 0] };
/** Where a carried thing is */
export const chestOf = (m, low = 0) => at(m, 0, 0.66 - low, 0.45);

/**
 * `act` and how long it has been going on (`t`), `seated` 0 to 1, `other` the other person, `thing` something in the arms,
 * `look` a point to look at. Returns whether the body is posed, and whether the feet are still on the floor.
 */
export function poseBody(m, { act = null, t = 0, seated = 0, other = null, thing = null, look = null, crouch = 0, makeCup }, time) {
  const u = m.userData; const limp = limpOf(m);
  limp.hand('L', null); limp.hand('R', null); limp.look(look); limp.crouch(crouch);
  if (u.isRiggedGLB || !u.body || !u.head || !u.armL || !u.armR || !u.legL || !u.legR) return { posed: false, standing: false };
  for (const n in HOME) { u[n].rotation.set(0, 0, 0); u[n].position.set(...HOME[n]); u[n].scale.set(1, 1, 1); }
  u.shutEyes?.(false); if (u.cup) u.cup.visible = act === 'tea';
  const { body, head, armL, armR, legL, legR } = u; const breath = Math.sin(time * 1.6);
  const arm = (joint, x, y, z, bend) => { joint.rotation.set(x, y, z); joint.userData.bend = bend; };
  const sits = seated > 0.35;
  if (sits) {
    for (const [leg, s] of [[legL, -1], [legR, 1]]) { leg.rotation.set(-1.32, 0, s * 0.05); leg.userData.bend = 1.2 + Math.sin(time * 1.1 + s) * 0.06; }
    body.rotation.x = -0.05 + breath * 0.008; head.rotation.x = 0.03 - breath * 0.01; head.rotation.z = Math.sin(time * 0.37) * 0.04;
    arm(armL, -0.42, 0, -0.04, -0.62); arm(armR, -0.42, 0, 0.04, -0.62); // hands in the lap
    if (seated < 0.95) { body.rotation.x = 0.28 * Math.sin(Math.min(1, seated) * Math.PI); arm(armL, 0.5, 0, -0.3, -0.3); arm(armR, 0.5, 0, 0.3, -0.3); } // feels for the seat behind
  }
  // Which of my sides the other one is on, for things done next to each other
  const dx = other ? other.position.x - m.position.x : 0; const dz = other ? other.position.z - m.position.z : 0;
  const side = dx * Math.cos(m.rotation.y) - dz * Math.sin(m.rotation.y) < 0 ? 'L' : 'R'; const sign = side === 'L' ? -1 : 1; const middle = other && new THREE.Vector3((m.position.x + other.position.x) / 2, (m.position.y + other.position.y) / 2, (m.position.z + other.position.z) / 2);
  if (other && act) limp.look(face(other));
  const both = (x, y, z) => { limp.hand('L', at(m, -x, y, z)); limp.hand('R', at(m, x, y, z)); };

  if (act === 'hug' && other) {
    if (t < 0.55) both(0.5, 0.92, 0.3); // arms open
    else {
      const pat = Math.max(0, Math.sin(t * 5)) * 0.03 * (t > 2 && t < 3.6 ? 1 : 0); const hold = t < 4.4;
      if (hold) { limp.hand('L', at(other, 0.24, 0.7, 0.06)); limp.hand('R', at(other, -0.24, 0.78 + pat, 0.02)); u.shutEyes?.(true); limp.look(null); }
      body.rotation.x = 0.03; body.rotation.z = Math.sin(t * 1.5) * 0.04; head.rotation.z = 0.1; head.rotation.x = 0.03;
    }
  } else if (act === 'cuddle' && other) {
    body.rotation.z = -sign * 0.09; head.rotation.z = -sign * 0.2; head.rotation.x = 0.08; u.shutEyes?.(Math.sin(time * 0.35) > 0.2); limp.look(null);
    limp.hand(side, at(m, sign * 0.4, 0.42, 0.34)); limp.hand(side === 'L' ? 'R' : 'L', at(m, sign * 0.2, 0.48, 0.36));
  } else if (act === 'hands' && other) {
    limp.hand(side, middle.clone().add(at(m, 0, 0.5 + Math.sin(time * 1.3) * 0.012, 0.22)).sub(m.position)); if (Math.sin(time * 0.5) < 0) limp.look(look);
  } else if (act === 'highfive' && other) {
    const hit = t > 0.7 && t < 0.95; const up = t < 1.25;
    if (sits) { if (up) limp.hand(side, hit ? middle.clone().setY(m.position.y + 0.95) : at(m, sign * 0.5, 1.12, 0.2)); } else if (up) {
      const c = Math.cos(m.rotation.y); const s = Math.sin(m.rotation.y); // both hands, each straight across
      for (const [h, k] of [['L', -0.42], ['R', 0.42]]) limp.hand(h, hit ? new THREE.Vector3(middle.x + k * c, 1.02, middle.z - k * s) : at(m, k * 1.25, 1.1, 0.12));
      body.rotation.x = hit ? 0.08 : -0.05;
    }
  } else if (act === 'dance' && other) {
    const beat = t * 3.4; for (const [h, k] of [['L', -0.36], ['R', 0.36]]) limp.hand(h, middle.clone().add(at(m, k, 0.76 + Math.sin(beat + k * 4) * 0.05, 0)).sub(m.position));
    body.rotation.z = Math.sin(beat / 2) * 0.09; head.rotation.z = Math.sin(beat / 2 - 0.5) * 0.12; limp.crouch(0.18 + 0.18 * Math.sin(beat));
  } else if (act === 'tea') {
    if (!u.cup && makeCup && u.handR) { u.cup = makeCup(); u.cup.position.set(0.08, -0.42, 0.05); u.handR.add(u.cup); }
    const sip = (t % 3.2) / 3.2; const lift = sip > 0.45 && sip < 0.85 ? Math.sin(((sip - 0.45) / 0.4) * Math.PI) ** 0.6 : 0; // up, a sip, and down again
    limp.hand('R', at(m, 0.17 - lift * 0.1, 0.66 + lift * 0.36, 0.38 + lift * 0.12)); if (!sits) limp.hand('L', at(m, -0.08, 0.6 + lift * 0.2, 0.4));
    if (lift > 0.5) { u.shutEyes?.(true); limp.look(null); head.rotation.x = 0.14; body.rotation.x += 0.05; }
  } else if (act === 'wave') {
    limp.hand('R', at(m, 0.66 + Math.sin(t * 11) * 0.1, 1.2, 0.18)); head.rotation.z = 0.08; body.rotation.z = -0.03;
  } else if (act === 'cheer') {
    const up = Math.abs(Math.sin(t * 5)); both(0.6, 1.08 + up * 0.18, 0.12); limp.crouch(0.6 * (1 - up)); body.rotation.x = -0.04;
  } else if (act === 'tuck_in' || act === 'whisper') {
    const bow = Math.sin(Math.min(1, t / 4) * Math.PI); body.rotation.x = 0.35 * bow; head.rotation.x = 0.1 * bow;
    if (act === 'tuck_in') { limp.hand('L', at(m, -0.2, 0.66, 0.42 - bow * 0.1)); limp.hand('R', at(m, 0.2, 0.66, 0.42 - bow * 0.1)); } else limp.hand('R', at(m, 0.22, 1.0, 0.42));
  } else if ((act === 'pick' || act === 'drop') && thing) {
    limp.crouch(1); body.rotation.x = 0.6; head.rotation.x = 0.15;
    hold(limp, m, thing); return { posed: true, standing: true };
  } else if (act === 'throw') {
    if (t < 0.28) { both(0.22, 1.02, 0.12); body.rotation.x = -0.14; } else { both(0.2, 0.95, 0.52); body.rotation.x = 0.16; }
    if (look) limp.look(look);
  } else { if (thing) hold(limp, m, thing); return { posed: sits, standing: false }; }
  if (thing && act !== 'throw') hold(limp, m, thing);
  return { posed: true, standing: !sits };
}
function hold(limp, m, thing) {
  const c = Math.cos(m.rotation.y); const s = Math.sin(m.rotation.y); const p = new THREE.Vector3(thing.x, thing.y, thing.z);
  limp.hand('L', p.clone().add(new THREE.Vector3(-0.15 * c, 0, 0.15 * s))); limp.hand('R', p.add(new THREE.Vector3(0.15 * c, 0, -0.15 * s)));
}

const q = new THREE.Quaternion(); const lean = new THREE.Quaternion();
/** After limp.end(): tea stays in the cup */
export function keepCupLevel(m) {
  const { cup, handR } = m.userData; if (!cup?.visible) return;
  handR.updateWorldMatrix(true, false); handR.getWorldQuaternion(q).invert(); cup.quaternion.copy(q).multiply(lean.setFromAxisAngle(new THREE.Vector3(0, 1, 0), m.rotation.y));
  cup.userData.steamGroup?.children.forEach((puff) => { puff.position.y += 0.0015; if (puff.position.y > 0.42) puff.position.y = 0.15; });
}
