import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { buildAvatarModel } from './RiggedGLBCharacter';
import { studioLook, timberGrain, turnedShape, roundedRect, panel } from '../utils/shapes3D';
import { put, fabric, timber, glaze, createArmchair3D, createBed3D, createSleeperQuilt3D, createLeafyPot3D, createMonstera3D, createMug, createRoundTable3D, createRug3D, createTableLamp3D } from '../utils/furniture3D';
import { createDumbbell, createGymMat, createHandPen, createHeadphones, createLaptopModel, createStudyChair, createStudyDesk, createStudyMaterials } from '../utils/activityProps3D';
import { poseActivity } from '../utils/activityPose';
import { limpOf } from '../utils/limp';
import { wantsMotion } from '../utils/musicPlayer';

// Wall, floor, sky and light by the hour where your partner is
const HOURS = {
  day: { wall: 0xE9D9C3, sky: ['#9CC7DC', '#E4F0EC'], sun: 0xFFF3DF, strength: 2.1, fill: 0.75, lamp: 0 },
  dusk: { wall: 0xDDBB9F, sky: ['#7C86A8', '#F2B48C'], sun: 0xFFC08A, strength: 1.5, fill: 0.5, lamp: 1.6 },
  night: { wall: 0x8C8FA3, sky: ['#141D35', '#3A4A72'], sun: 0x9FB4E6, strength: 0.75, fill: 0.34, lamp: 4 },
};
const hourOf = (h) => (h < 6 || h >= 20 ? 'night' : h >= 17 ? 'dusk' : 'day');

function windowPicture(mood) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 320; const ctx = c.getContext('2d');
  const sky = ctx.createLinearGradient(0, 0, 0, 320); sky.addColorStop(0, HOURS[mood].sky[0]); sky.addColorStop(1, HOURS[mood].sky[1]); ctx.fillStyle = sky; ctx.fillRect(0, 0, 256, 320);
  let seed = 9; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  if (mood === 'night') for (let i = 0; i < 34; i++) { ctx.fillStyle = `rgba(255,246,220,${0.3 + rnd() * 0.6})`; ctx.beginPath(); ctx.arc(rnd() * 256, rnd() * 220, 0.8 + rnd() * 1.5, 0, 7); ctx.fill(); }
  ctx.fillStyle = mood === 'night' ? '#F4EBCB' : mood === 'dusk' ? '#FFE2AE' : '#FFF9E8';
  ctx.beginPath(); ctx.arc(176, mood === 'dusk' ? 214 : 84, 24, 0, 7); ctx.fill();
  if (mood === 'night') { ctx.fillStyle = '#1B2643'; ctx.beginPath(); ctx.arc(165, 76, 21, 0, 7); ctx.fill(); }
  ['#00000014', '#00000024'].forEach((shade, k) => { ctx.fillStyle = shade; ctx.beginPath(); ctx.moveTo(0, 320); for (let x = 0; x <= 256; x += 8) ctx.lineTo(x, 262 + k * 24 - Math.sin(x / 46 + k * 2) * 15); ctx.lineTo(256, 320); ctx.fill(); });
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; return tex;
}

/** What stands around them, and where they are. Returns the character's place. */
function furnish(scene, u, act) {
  const add = (thing, x, y, z, turn = 0) => { thing.position.set(x, y, z); thing.rotation.y = turn; scene.add(thing); return thing; };
  if (act === 'sleep') {
    add(createBed3D(0x7F9BB0), 0.1, 0, -0.35); add(createSleeperQuilt3D(0x7F9BB0), 0.1, 0, -0.35);
    if (u.head) u.head.rotation.x = 0.6; // propped up on the pillow, so you see the face
    return { x: 0.1, y: 0.38, z: 0.2, flat: true };
  }
  add(createRug3D(0xD9C7AE, 2.5, 1.7), 0, 0, 0.25);
  add(createMonstera3D(), 1.55, 0, -0.75);
  if (act === 'laptop' || act === 'class') {
    const turn = 0.42; const fx = Math.sin(turn); const fz = Math.cos(turn);
    add(createStudyChair(), 0, 0, 0, turn); add(createStudyDesk(), fx * 0.54, 0, fz * 0.54, turn);
    if (act === 'laptop') add(createLaptopModel(), fx * 0.48, 0.48, fz * 0.48, turn + Math.PI);
    else { add(createStudyMaterials(), fx * 0.48, 0.48, fz * 0.48, turn); const pen = createHandPen(); pen.position.set(0.08, -0.42, 0.06); pen.rotation.x = -Math.PI / 4; u.armR?.add(pen); }
    return { x: 0, y: 0.01, z: 0, turn };
  }
  if (act === 'gym') {
    add(createGymMat(0x5B8E7D), 0, 0.02, 0.3, 0);
    for (const [arm, side] of [[u.armL, -1], [u.armR, 1]]) { const d = createDumbbell(); d.position.set(side * 0.08, -0.42, 0); arm?.add(d); }
    return { x: 0, y: 0.02, z: 0.3, turn: 0.2 };
  }
  if (act === 'coffee' || act === 'chill' || act === 'movie') {
    add(createArmchair3D(0x8FA48F), 0, 0, 0, 0.62); add(createRoundTable3D({ radius: 0.26, height: 0.42, color: 0xDDBF9A }), 0.85, 0, 0.15);
    if (act === 'chill') u.headGroup?.add(createHeadphones(0x34445C));
    if (act === 'coffee') { const mug = createMug(0xF1E7D6, 0.9); mug.position.set(0.08, -0.47, 0.08); u.armR?.add(mug); } else add(createMug(0xA8B9A0), 0.85, 0.415, 0.15, 2);
    return { x: 0.03, y: 0.07, z: 0.04, turn: 0.62, sits: true };
  }
  return { x: 0, y: 0, z: 0.35, turn: 0.2, walks: true };
}

const breathe = (u, time) => { if (u.body) u.body.scale.y = 1 + Math.sin(time * 2.2) * 0.014; };

/** A small live room with only your partner in it, doing what they do right now. */
export default function PartnerPreview3D({ avatar, activity, hour }) {
  const ref = useRef(null);
  const mood = hourOf(hour);
  const look = JSON.stringify(avatar || {}); // the partner object is new on every tick, the avatar seldom is

  useEffect(() => {
    const box = ref.current;
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true }); } catch { return undefined; } // no 3D here: the words next to it still say everything
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.domElement.style.cssText = 'display:block;width:100%;height:100%';
    box.appendChild(renderer.domElement);

    const light = HOURS[mood]; const scene = new THREE.Scene(); scene.background = new THREE.Color(light.wall);
    const free = studioLook(renderer, scene, { reflections: light.fill * 0.6 });
    const sun = new THREE.DirectionalLight(light.sun, light.strength); sun.position.set(2.6, 4.2, 3.4); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.normalBias = 0.02; sun.shadow.radius = 4;
    Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -3 });
    scene.add(sun, new THREE.HemisphereLight(0xFFF6EA, 0xB08F70, light.fill));

    // The room: floor, wall, skirting board, window, picture, lamp
    const boards = timberGrain().clone(); boards.repeat.set(3, 3); boards.needsUpdate = true;
    put(scene, new THREE.PlaneGeometry(14, 6), new THREE.MeshStandardMaterial({ color: 0xC79C72, map: boards, roughness: 0.7 }), [0, 0, 1.4], [-Math.PI / 2, 0, 0]).castShadow = false;
    put(scene, new THREE.PlaneGeometry(14, 6), new THREE.MeshStandardMaterial({ color: light.wall, roughness: 1 }), [0, 3, -1.6]).castShadow = false;
    put(scene, panel(roundedRect(14, 0.16, 0.02), 0.05, 0.015), new THREE.MeshStandardMaterial({ color: 0xF6EDE0, roughness: 0.8 }), [0, 0.08, -1.58]);
    const view = put(scene, new THREE.PlaneGeometry(1.0, 1.25), new THREE.MeshBasicMaterial({ map: windowPicture(mood), toneMapped: false }), [-1.6, 1.62, -1.585]); view.castShadow = view.receiveShadow = false;
    const frame = roundedRect(1.16, 1.41, 0.05); frame.holes.push(roundedRect(1.0, 1.25, 0.03)); const white = timber(0xF8F0E4);
    put(scene, panel(frame, 0.07, 0.015), white, [-1.6, 1.62, -1.56]); put(scene, panel(roundedRect(0.035, 1.27, 0.01), 0.04, 0.008), white, [-1.6, 1.62, -1.57]); put(scene, panel(roundedRect(1.3, 0.05, 0.02), 0.2, 0.015), white, [-1.6, 0.92, -1.5]);
    const pot = createLeafyPot3D(0.3); pot.position.set(-1.3, 0.945, -1.49); scene.add(pot);
    put(scene, turnedShape([[0, 0], [0.2, 0], [0.24, 0.02], [0.2, 0.09], [0.22, 0.4], [0.24, 0.45], [0, 0.45]], 36), timber(0xB08E6C), [-1.75, 0, -0.95]);
    const lamp = createTableLamp3D(0x7F9BB0); lamp.position.set(-1.75, 0.45, -0.95); scene.add(lamp);
    if (light.lamp) { const glow = new THREE.PointLight(0xFFC57A, light.lamp, 6, 1.6); glow.position.set(-1.55, 1.0, -0.6); scene.add(glow); }
    put(scene, new THREE.TorusGeometry(0.2, 0.022, 12, 44), timber(0xA07C58), [1.45, 1.95, -1.57]); put(scene, new THREE.CircleGeometry(0.2, 40), fabric(0xC98267), [1.45, 1.95, -1.58]);
    put(scene, turnedShape([[0, 0], [0.028, 0.002], [0.02, 0.01], [0, 0.012]], 20), glaze(0xF6EDE0), [1.45, 1.95, -1.57], [Math.PI / 2, 0, 0]);

    const parsed = JSON.parse(look);
    const person = buildAvatarModel({ ...parsed, expression: activity === 'sleep' ? 'sleep' : parsed.expression || 'smile' });
    scene.add(person);
    const spot = furnish(scene, person.userData, activity);
    person.position.set(spot.x, spot.y, spot.z);
    if (spot.flat) person.rotation.x = -Math.PI / 2; else person.rotation.y = spot.turn;

    const camera = new THREE.PerspectiveCamera(30, 2, 0.1, 40);
    const resize = () => {
      const w = box.clientWidth; const h = box.clientHeight; if (!w || !h) return;
      renderer.setSize(w, h, false); camera.aspect = w / h;
      const near = spot.flat ? 1.12 : 1; const back = Math.max(4.3, 3.6 / Math.max(0.6, camera.aspect) + 2.2) * near;
      camera.position.set(0, spot.flat ? 3.5 : 1.45, spot.flat ? back - 0.7 : back + 0.5); camera.lookAt(0, spot.flat ? 0.55 : 0.82, spot.flat ? -0.4 : 0); camera.updateProjectionMatrix();
    };

    const paces = wantsMotion(); // a device with animations off keeps the small movements, without the walking
    let raf = 0; let last = 0; let time = 0; let seen = true; let goal = paces ? 0.55 : 0; let wait = 0;
    const move = (dt) => {
      const u = person.userData; const limp = limpOf(person);
      limp.begin(); time += dt; u.updateBlink?.(time);
      u.update?.(dt, time, Boolean(spot.walks && wait <= 0), false);
      if (spot.walks) { // shuffles to one side, stands there nodding off, shuffles back
        const dx = goal - person.position.x;
        if (wait > 0) { wait -= dt; if (wait <= 0) { if (paces) goal = -goal; else wait = 4.5; } } else if (Math.abs(dx) < 0.03) wait = 4.5; else person.position.x += Math.sign(dx) * Math.min(Math.abs(dx), dt * 0.62);
        const face = wait > 0 ? 0.1 : Math.sign(dx) * 1.05; person.rotation.y += (face - person.rotation.y) * (1 - Math.exp(-dt * 4));
      } else { breathe(u, time); poseActivity(person, activity, time); if (activity === 'gym') person.position.y += spot.y; }
      if (spot.sits) for (const leg of [u.legL, u.legR]) if (leg) { leg.rotation.x = -1.2; leg.position.z = 0.1; leg.userData.bend = 0.9; } // knees over the edge of the seat
      limp.end(dt, { posed: !spot.walks, asleep: Boolean(spot.flat) });
    };
    const draw = (now) => { raf = 0; const dt = Math.min(0.05, (now - last) / 1000); last = now; move(dt); renderer.render(scene, camera); wake(); };
    const wake = () => { if (!raf && seen && !document.hidden) raf = requestAnimationFrame(draw); };
    const start = () => { last = performance.now(); wake(); };
    const sizes = new ResizeObserver(() => { resize(); renderer.render(scene, camera); }); sizes.observe(box);
    const watch = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) start(); }); watch.observe(box);
    document.addEventListener('visibilitychange', start);
    resize(); for (let i = 0; i < 50; i++) move(0.03); // settled into the pose before the first picture
    renderer.render(scene, camera); start();

    return () => {
      cancelAnimationFrame(raf); raf = 0; seen = false; sizes.disconnect(); watch.disconnect(); document.removeEventListener('visibilitychange', start);
      scene.traverse((o) => { o.geometry?.dispose(); [].concat(o.material || []).forEach((m) => { m.map?.dispose(); m.dispose(); }); });
      free(); renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove();
    };
  }, [look, activity, mood]);

  return <div ref={ref} className="partner-now-view" aria-hidden="true" />;
}
