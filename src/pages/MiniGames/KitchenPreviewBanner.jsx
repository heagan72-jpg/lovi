import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { studioLook } from '../../utils/shapes3D';
import { useApp } from '../../context/AppContext';
import { buildChibiCharacter } from '../../components/CartoonCharacter3D';
import { 
  createKitchenStage, 
  createCounterMesh, 
  createChefHat, 
  createChefFloorShadow, 
  createIngredientMesh, 
  createAssembledDishMesh 
} from '../../utils/kitchen3D';

/**
 * Real 3D Gameplay Live Preview Banner for Overcooked Kitchen
 * - Live 3D Three.js scene featuring actual chibi characters (Alex & Sam in Chef Hats)
 * - Actual 3D Kitchen counters: cutting board, stove with sizzle smoke, burger station
 * - Cartoon walking, rapid karate-chopping, and burger assembly loop
 */
export default function KitchenPreviewBanner() {
  const containerRef = useRef(null);
  const { currentUser, partner } = useApp();

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // 1. Scene, Camera & Lighting Setup
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xFDE68A); // Warm sunny bistro backdrop

    const width = container.clientWidth || 340;
    const height = container.clientHeight || 155;
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 50);
    camera.position.set(0, 5.2, 4.9);
    camera.lookAt(0, 0.2, 0.05);

    let renderer;
    let freeStudio;
    try {
      renderer = new THREE.WebGLRenderer({ 
        antialias: false, 
        powerPreference: 'low-power',
        alpha: false 
      });
      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      freeStudio = studioLook(renderer, scene, { reflections: 0.4, exposure: 1 });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      container.appendChild(renderer.domElement);
    } catch (e) {
      console.warn('WebGL banner unavailable:', e);
      return;
    }

    // Warm Overcooked Studio Lights
    const hemiLight = new THREE.HemisphereLight(0xFFFBEB, 0xC9A98A, 0.9);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xFFF1D8, 2.5);
    dirLight.position.set(4, 9, 5);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(1024, 1024);
    dirLight.shadow.normalBias = 0.03;
    dirLight.shadow.radius = 3;
    scene.add(dirLight);

    const ambientLight = new THREE.AmbientLight(0xFFEDD5, 0.25);
    scene.add(ambientLight);

    // 2. Kitchen Stage & Floor
    const stage = createKitchenStage(5, 3.8, 'cafe', false);
    stage.position.set(0, -0.05, 0);
    scene.add(stage);

    // 3. Countertop Stations
    // Cutting board counter on Left
    const boardCounter = createCounterMesh('cutting_board');
    boardCounter.position.set(-1.6, 0, -0.4);
    scene.add(boardCounter);

    // Sliced tomato on board
    const tomatoSlice = createIngredientMesh('tomato_chopped');
    tomatoSlice.position.set(-1.6, 0.94, -0.4);
    scene.add(tomatoSlice);

    // Stove counter on Right
    const stoveCounter = createCounterMesh('stove');
    stoveCounter.position.set(1.6, 0, -0.4);
    scene.add(stoveCounter);

    // Sizzling patty on stove
    const pattyMesh = createIngredientMesh('meat_cooked');
    pattyMesh.position.set(1.6, 0.94, -0.4);
    scene.add(pattyMesh);

    // Island assembly table in Center
    const islandCounter = createCounterMesh('counter');
    islandCounter.position.set(0, 0, 0.4);
    scene.add(islandCounter);

    // Fresh assembled classic burger on island
    const burgerDish = createAssembledDishMesh('burger', ['bun', 'meat_cooked']);
    burgerDish.position.set(0, 0.94, 0.4);
    scene.add(burgerDish);

    // Tomato & Meat ingredient crates on Top Row
    const tomatoCrate = createCounterMesh('crate_tomato');
    tomatoCrate.position.set(-0.9, 0, -1.5);
    scene.add(tomatoCrate);

    const meatCrate = createCounterMesh('crate_meat');
    meatCrate.position.set(0.9, 0, -1.5);
    scene.add(meatCrate);

    // 4. Chef 1: Alex (Red Chef Hat)
    const p1Mesh = buildChibiCharacter({
      ...(currentUser?.avatar || {}),
      expression: 'smile'
    });
    const p1Hat = createChefHat(0xE07A5F);
    p1Hat.position.y = 0.42;
    p1Mesh.userData.hat = p1Hat;
    if (p1Mesh.userData?.head) p1Mesh.userData.head.add(p1Hat);
    p1Mesh.position.set(-1.0, 0, 0.2);
    scene.add(p1Mesh);

    const p1Shadow = createChefFloorShadow();
    p1Shadow.position.set(-1.0, 0.015, 0.2);
    scene.add(p1Shadow);

    // 5. Chef 2: Sam (Blue Chef Hat)
    const p2Mesh = buildChibiCharacter({
      ...(partner?.avatar || {}),
      expression: 'smile'
    });
    const p2Hat = createChefHat(0x3B82F6);
    p2Hat.position.y = 0.42;
    p2Mesh.userData.hat = p2Hat;
    if (p2Mesh.userData?.head) p2Mesh.userData.head.add(p2Hat);
    p2Mesh.position.set(1.0, 0, 0.2);
    scene.add(p2Mesh);

    const p2Shadow = createChefFloorShadow();
    p2Shadow.position.set(1.0, 0.015, 0.2);
    scene.add(p2Shadow);

    // Animated Sizzle Smoke Puffs from Stove
    const smokePuffs = [];
    for (let i = 0; i < 6; i++) {
      const puffGeo = new THREE.DodecahedronGeometry(0.08 + Math.random() * 0.05, 0);
      const puffMat = new THREE.MeshBasicMaterial({ 
        color: 0xFFFFFF, 
        transparent: true, 
        opacity: 0.6 
      });
      const puff = new THREE.Mesh(puffGeo, puffMat);
      puff.position.set(1.6 + (Math.random() - 0.5) * 0.2, 1.05 + i * 0.12, -0.4);
      puff.userData = { speedY: 0.4 + Math.random() * 0.4, seed: i };
      scene.add(puff);
      smokePuffs.push(puff);
    }

    // 6. Animation Loop (60 FPS gameplay simulation cycle)
    let clock = new THREE.Clock();
    let isVisible = true;
    let animId = null;

    const startAnimate = () => {
      if (!animId && isVisible && !document.hidden) {
        animId = requestAnimationFrame(animate);
      }
    };

    const animate = () => {
      animId = null;
      if (!isVisible || document.hidden) return;

      const delta = clock.getDelta();
      const time = clock.getElapsedTime();

      // Subtle cinematic camera drift to emphasize 3D space
      camera.position.x = Math.sin(time * 0.6) * 0.35;
      camera.position.z = 4.9 + Math.cos(time * 0.5) * 0.15;
      camera.lookAt(0, 0.3, 0.05);

      // Sizzle Smoke particles
      smokePuffs.forEach((puff, idx) => {
        puff.position.y += delta * puff.userData.speedY;
        puff.scale.addScalar(delta * 0.35);
        puff.material.opacity -= delta * 0.65;
        if (puff.position.y > 1.85 || puff.material.opacity <= 0) {
          puff.position.set(1.6 + (Math.random() - 0.5) * 0.2, 1.05, -0.4 + (Math.random() - 0.5) * 0.15);
          puff.scale.setScalar(0.7 + Math.random() * 0.4);
          puff.material.opacity = 0.55;
        }
      });

      // Stove glowing burner flicker
      if (stoveCounter.userData?.flameMesh) {
        stoveCounter.userData.flameMesh.scale.y = 1.0 + Math.sin(time * 24) * 0.2;
      }

      // Golden burger sparkle bob
      burgerDish.rotation.y = time * 0.8;
      burgerDish.position.y = 0.94 + Math.sin(time * 3.5) * 0.03;

      // 7. Loop Gameplay Behaviors (8-Second Choreographed Sequence)
      const loopTime = time % 7.5;

      // CHEF 1 (Alex - Red Hat): Chopping & Delivering
      if (loopTime < 3.2) {
        // Chopping at the cutting board: rapid karate chop!
        p1Mesh.position.x = -1.5;
        p1Mesh.position.z = 0.0;
        p1Mesh.rotation.y = -Math.PI / 2.2;
        p1Mesh.position.y = Math.abs(Math.sin(time * 18)) * 0.05;
        p1Mesh.scale.set(1.0 + Math.sin(time * 36) * 0.05, 1.0 - Math.sin(time * 36) * 0.05, 1.0);

        if (p1Mesh.userData?.hat) {
          p1Mesh.userData.hat.rotation.z = Math.sin(time * 36) * 0.15;
          p1Mesh.userData.hat.position.y = 0.42 + Math.abs(Math.sin(time * 36)) * 0.04;
        }
        if (p1Mesh.userData?.armL && p1Mesh.userData?.armR) {
          p1Mesh.userData.armL.rotation.x = -Math.PI / 2.5 + Math.sin(time * 36) * 0.6;
          p1Mesh.userData.armR.rotation.x = -Math.PI / 2.5 - Math.sin(time * 36) * 0.6;
        }
      } else if (loopTime < 5.4) {
        // Scampering with fresh ingredients towards island table!
        const prog = (loopTime - 3.2) / 2.2;
        p1Mesh.position.x = THREE.MathUtils.lerp(-1.5, -0.5, prog);
        p1Mesh.position.z = THREE.MathUtils.lerp(0.0, 0.4, prog);
        p1Mesh.rotation.y = Math.PI / 2.4;

        // Cartoon run physics: hop, forward lean, floppy hat
        p1Mesh.position.y = Math.abs(Math.sin(time * 18)) * 0.12;
        p1Mesh.rotation.x = 0.24; // Forward lean
        p1Mesh.rotation.z = Math.sin(time * 9) * 0.15;
        p1Mesh.scale.set(1.12, 0.88, 1.12);

        if (p1Mesh.userData?.hat) {
          p1Mesh.userData.hat.rotation.x = -0.22;
          p1Mesh.userData.hat.position.y = 0.42 + Math.abs(Math.sin(time * 18)) * 0.06;
        }
        if (p1Mesh.userData?.armL && p1Mesh.userData?.armR) {
          p1Mesh.userData.armL.rotation.x = -Math.PI / 2.1 + Math.sin(time * 18) * 0.1;
          p1Mesh.userData.armR.rotation.x = -Math.PI / 2.1 + Math.sin(time * 18) * 0.1;
        }
      } else {
        // Celebrating at the island: victory bounce!
        p1Mesh.position.x = -0.55;
        p1Mesh.position.z = 0.4;
        p1Mesh.rotation.y = 0.1;
        p1Mesh.rotation.x = 0;
        p1Mesh.position.y = Math.abs(Math.sin(time * 14)) * 0.14;
        p1Mesh.scale.set(1.08, 0.92, 1.08);

        if (p1Mesh.userData?.armL && p1Mesh.userData?.armR) {
          p1Mesh.userData.armL.rotation.x = -Math.PI / 1.7 + Math.sin(time * 14) * 0.3;
          p1Mesh.userData.armR.rotation.x = -Math.PI / 1.7 - Math.sin(time * 14) * 0.3;
        }
      }

      // CHEF 2 (Sam - Blue Hat): Cooking patty & plating burger
      if (loopTime < 3.8) {
        // Tending to the sizzling stove!
        p2Mesh.position.x = 1.45;
        p2Mesh.position.z = 0.0;
        p2Mesh.rotation.y = Math.PI / 2.2;
        p2Mesh.position.y = Math.abs(Math.sin(time * 8)) * 0.04;
        p2Mesh.rotation.x = 0.1;

        if (p2Mesh.userData?.armR) {
          // Spatula flip motion
          p2Mesh.userData.armR.rotation.x = -Math.PI / 2.2 + Math.sin(time * 12) * 0.35;
        }
      } else if (loopTime < 5.6) {
        // Dashing to burger plate!
        const prog = (loopTime - 3.8) / 1.8;
        p2Mesh.position.x = THREE.MathUtils.lerp(1.45, 0.55, prog);
        p2Mesh.position.z = THREE.MathUtils.lerp(0.0, 0.4, prog);
        p2Mesh.rotation.y = -Math.PI / 2.4;

        // Running bounce & forward lean
        p2Mesh.position.y = Math.abs(Math.sin(time * 18)) * 0.12;
        p2Mesh.rotation.x = 0.24;
        p2Mesh.rotation.z = -Math.sin(time * 9) * 0.15;
        p2Mesh.scale.set(1.12, 0.88, 1.12);

        if (p2Mesh.userData?.hat) {
          p2Mesh.userData.hat.rotation.x = -0.22;
          p2Mesh.userData.hat.position.y = 0.42 + Math.abs(Math.sin(time * 18)) * 0.06;
        }
      } else {
        // Celebrating burger completion!
        p2Mesh.position.x = 0.55;
        p2Mesh.position.z = 0.4;
        p2Mesh.rotation.y = -0.1;
        p2Mesh.rotation.x = 0;
        p2Mesh.position.y = Math.abs(Math.sin(time * 14)) * 0.14;
        p2Mesh.scale.set(1.08, 0.92, 1.08);

        if (p2Mesh.userData?.armL && p2Mesh.userData?.armR) {
          p2Mesh.userData.armL.rotation.x = -Math.PI / 1.7 - Math.sin(time * 14) * 0.3;
          p2Mesh.userData.armR.rotation.x = -Math.PI / 1.7 + Math.sin(time * 14) * 0.3;
        }
      }

      // Sync Soft Contact Floor Shadows
      p1Shadow.position.x = p1Mesh.position.x;
      p1Shadow.position.z = p1Mesh.position.z;
      p1Shadow.scale.setScalar(1.0 - (p1Mesh.position.y / 0.14) * 0.3);

      p2Shadow.position.x = p2Mesh.position.x;
      p2Shadow.position.z = p2Mesh.position.z;
      p2Shadow.scale.setScalar(1.0 - (p2Mesh.position.y / 0.14) * 0.3);

      renderer.render(scene, camera);

      if (isVisible && !document.hidden) {
        animId = requestAnimationFrame(animate);
      }
    };

    startAnimate();

    // 8. Responsive resize handling
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 340;
      const h = container.clientHeight || 155;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    const onVisibilityChange = () => {
      if (!document.hidden && isVisible) startAnimate();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const observer = new IntersectionObserver((entries) => {
      isVisible = Boolean(entries[0]?.isIntersecting);
      if (isVisible) startAnimate();
    }, { threshold: 0.1 });
    observer.observe(container);

    // 9. Cleanup
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('resize', handleResize);
      if (animId) cancelAnimationFrame(animId);

      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => {
              if (m.map) m.map.dispose();
              m.dispose();
            });
          } else {
            if (obj.material.map) obj.material.map.dispose();
            obj.material.dispose();
          }
        }
      });

      if (renderer) {
        if (renderer.domElement && renderer.domElement.parentNode) {
          renderer.domElement.parentNode.removeChild(renderer.domElement);
        }
        freeStudio?.();
        renderer.dispose();
      }
    };
  }, [currentUser?.avatar?.gender, partner?.avatar?.gender]);

  return <div ref={containerRef} style={{ position: 'absolute', inset: 0 }} aria-hidden="true" />;
}
