import * as THREE from 'three';

/** Moves a character through what they are doing: typing, lifting, sipping. `time` in seconds. */
export function poseActivity(charMesh, act, time) {
  if (!charMesh || !act || act === 'roam') return;

  // Keep seated activities seated properly
  if (act === 'laptop' || act === 'class') {
    // Chair sitting at desk: feet hang down naturally to floor under the desk
    if (charMesh.userData.legL) {
      charMesh.userData.legL.rotation.x = -0.22;
      charMesh.userData.legL.rotation.z = -0.05;
    }
    if (charMesh.userData.legR) {
      charMesh.userData.legR.rotation.x = -0.22;
      charMesh.userData.legR.rotation.z = 0.05;
    }
  } else if (act === 'coffee' || act === 'chill') {
    // Deep couch / armchair lounge
    if (charMesh.userData.legL) {
      charMesh.userData.legL.rotation.x = -1.45;
      charMesh.userData.legL.rotation.z = -0.04;
    }
    if (charMesh.userData.legR) {
      charMesh.userData.legR.rotation.x = -1.45;
      charMesh.userData.legR.rotation.z = 0.04;
    }
  }

  if (act === 'gym') {
    // GYM WORKOUT: Dynamic bicep curls, squats, and power breathing
    if (charMesh.userData.legL) {
      charMesh.userData.legL.rotation.x = 0;
      charMesh.userData.legL.rotation.z = 0;
    }
    if (charMesh.userData.legR) {
      charMesh.userData.legR.rotation.x = 0;
      charMesh.userData.legR.rotation.z = 0;
    }
    const repRate = 3.2;
    if (charMesh.userData.armL) {
      charMesh.userData.armL.rotation.x = -1.15 + Math.sin(time * repRate) * 0.72;
      charMesh.userData.armL.rotation.z = 0.22;
    }
    if (charMesh.userData.armR) {
      charMesh.userData.armR.rotation.x = -1.15 - Math.sin(time * repRate) * 0.72;
      charMesh.userData.armR.rotation.z = -0.22;
    }
    charMesh.position.y = Math.abs(Math.sin(time * repRate)) * 0.055;
    if (charMesh.userData.body) {
      charMesh.userData.body.rotation.x = Math.sin(time * repRate) * 0.08;
      charMesh.userData.body.rotation.z = Math.sin(time * repRate) * 0.03;
    }
    if (charMesh.userData.head) {
      charMesh.userData.head.rotation.x = -Math.sin(time * repRate) * 0.06;
    }
  } else if (act === 'laptop') {
    // PLAY LAPTOP: High speed typing & focused screen scanning
    if (charMesh.userData.armL) {
      charMesh.userData.armL.rotation.x = -1.02 + Math.sin(time * 18) * 0.03;
      charMesh.userData.armL.rotation.y = 0.28 + Math.sin(time * 9) * 0.02;
      charMesh.userData.armL.rotation.z = 0.14;
    }
    if (charMesh.userData.armR) {
      charMesh.userData.armR.rotation.x = -1.02 + Math.sin(time * 18 + 1.2) * 0.03;
      charMesh.userData.armR.rotation.y = -0.28 - Math.sin(time * 9) * 0.02;
      charMesh.userData.armR.rotation.z = -0.14;
    }
    if (charMesh.userData.head) {
      charMesh.userData.head.rotation.x = 0.22 + Math.sin(time * 2.5) * 0.02;
      charMesh.userData.head.rotation.y = Math.sin(time * 1.5) * 0.05;
    }
    if (charMesh.userData.body) {
      charMesh.userData.body.scale.y = 1 + Math.sin(time * 2.5) * 0.01;
    }
  } else if (act === 'class') {
    // STUDY / CLASS: Handwriting notes and glancing at lecture
    if (charMesh.userData.armR) {
      charMesh.userData.armR.rotation.x = -1.05 + Math.sin(time * 5.5) * 0.04;
      charMesh.userData.armR.rotation.y = -0.25 + Math.cos(time * 5.5) * 0.04;
      charMesh.userData.armR.rotation.z = -0.12;
    }
    if (charMesh.userData.armL) {
      charMesh.userData.armL.rotation.x = -1.0;
      charMesh.userData.armL.rotation.y = 0.28;
      charMesh.userData.armL.rotation.z = 0.16;
    }
    const lectureCycle = (time * 0.7) % 6;
    if (charMesh.userData.head) {
      if (lectureCycle > 4.2) {
        charMesh.userData.head.rotation.x = THREE.MathUtils.lerp(charMesh.userData.head.rotation.x, -0.08, 0.1);
      } else {
        charMesh.userData.head.rotation.x = THREE.MathUtils.lerp(charMesh.userData.head.rotation.x, 0.24, 0.1);
      }
    }
  } else if (act === 'chill') {
    // LO-FI CHILL: Headphone groove & rhythmic head bob
    if (charMesh.userData.head) {
      charMesh.userData.head.rotation.x = Math.sin(time * 3.8) * 0.12;
    }
    if (charMesh.userData.body) {
      charMesh.userData.body.rotation.z = Math.sin(time * 1.9) * 0.06;
    }
    if (charMesh.userData.armL) charMesh.userData.armL.rotation.x = -0.35 + Math.sin(time * 1.9) * 0.08;
    if (charMesh.userData.armR) charMesh.userData.armR.rotation.x = -0.35 - Math.sin(time * 1.9) * 0.08;
  } else if (act === 'coffee') {
    // COFFEE: Relaxed sipping cycle
    const sipCycle = (time * 0.6) % 6;
    if (charMesh.userData.armR) {
      if (sipCycle > 3.8) {
        charMesh.userData.armR.rotation.x = THREE.MathUtils.lerp(charMesh.userData.armR.rotation.x, -1.45, 0.1);
      } else {
        charMesh.userData.armR.rotation.x = THREE.MathUtils.lerp(charMesh.userData.armR.rotation.x, -0.6, 0.1);
      }
    }
    if (charMesh.userData.head) {
      if (sipCycle > 3.8) {
        charMesh.userData.head.rotation.x = THREE.MathUtils.lerp(charMesh.userData.head.rotation.x, -0.16, 0.1);
      } else {
        charMesh.userData.head.rotation.x = THREE.MathUtils.lerp(charMesh.userData.head.rotation.x, 0.05, 0.1);
      }
    }
  } else if (act === 'sleep') {
    // SLEEP / POWER NAP: Deep peaceful breathing
    if (charMesh.userData.body) {
      charMesh.userData.body.scale.y = 1 + Math.sin(time * 1.6) * 0.025;
      charMesh.userData.body.scale.x = 1 + Math.sin(time * 1.6) * 0.015;
    }
    if (charMesh.userData.head) {
      charMesh.userData.head.rotation.z = Math.sin(time * 1.2) * 0.025;
    }
    if (charMesh.userData.armL) charMesh.userData.armL.rotation.x = -0.3;
    if (charMesh.userData.armR) charMesh.userData.armR.rotation.x = -0.3;
  }
}
