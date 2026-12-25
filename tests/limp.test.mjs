// Floppy characters stay in one piece, on fast and very slow screens. Run: node tests/limp.test.mjs
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { limpOf, spring } from '../src/utils/limp.js';

const s = { a: 0, v: 0 };
for (let i = 0; i < 200; i++) spring(s, 1, 30, 2.3, 0.05);
assert(Math.abs(s.a - 1) < 0.01); // comes to rest where it should

const person = () => {
  const mesh = new THREE.Group(); const part = (y) => { const g = new THREE.Group(); g.position.y = y; return g; };
  const [body, head, armL, armR, legL, legR] = [0, 1.25, 0.82, 0.82, 0.32, 0.32].map(part);
  mesh.add(body, head); body.add(armL, armR, legL, legR); armL.add(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.4, 0.1), new THREE.MeshStandardMaterial()));
  mesh.userData = { body, head, armL, armR, legL, legR }; return mesh;
};
for (const dt of [1 / 144, 1 / 60, 0.4]) {
  const mesh = person(); const u = mesh.userData; const limp = limpOf(mesh);
  for (let i = 0; i < 600; i++) {
    limp.begin();
    assert.equal(u.head.position.y, 1.25); assert.equal(u.body.scale.y, 1); assert.equal(u.armL.rotation.x, 0); // posing code sees a clean pose
    const t = i * dt;
    if (i < 200) mesh.position.z += 2.4 * Math.min(dt, 0.05); // walks, then stops, turns and jumps
    else if (i < 300) mesh.rotation.y += 0.2;
    else if (i < 360) mesh.position.y = Math.sin((i - 300) / 60 * Math.PI) * 0.6; else mesh.position.y = 0;
    limp.end(dt);
    for (const j of Object.values(u)) { assert([...j.position, j.rotation.x, j.rotation.y, j.rotation.z, j.scale.y].every(Number.isFinite), `t=${t}`); }
    assert(Math.abs(u.head.position.y - 1.25) < 0.55 && Math.abs(u.head.rotation.x) < 1.6);
  }
}
const asleep = person(); limpOf(asleep).end(0.016, { asleep: true }); assert.equal(asleep.userData.head.rotation.x, 0); // in bed nothing swings
console.log('floppy characters ok');
