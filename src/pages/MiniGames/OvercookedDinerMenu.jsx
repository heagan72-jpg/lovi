import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { softBox, softRound, softBall, studioLook } from '../../utils/shapes3D';
import { buildChibiCharacter } from '../../components/CartoonCharacter3D';
import { createChefHat } from '../../utils/kitchen3D';
import { Play, Users, Wifi, ArrowLeft, ChefHat, BookOpen, Volume2, VolumeX, ChevronRight, Star } from 'lucide-react';
import { toggleKitchenMusicMute, isKitchenMusicMuted, startKitchenMusic } from '../../utils/kitchenMusic';

export default function OvercookedDinerMenu({
  currentUser,
  partner,
  onSelectCampaign,
  onSelectArcadeMode,
  onOpenRecipes,
  onBack,
  totalStars = 0,
  levelScores = {}
}) {
  const [isMuted, setIsMuted] = useState(() => isKitchenMusicMuted());
  const canvasRef = useRef(null);

  // Mount 3D Chibi Couple Chefs inside the Cozy Kitchen Diner
  useEffect(() => {
    const container = canvasRef.current;
    if (!container) return;

    const width = container.clientWidth || 600;
    const height = container.clientHeight || 540;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x2A1507); // Warm dark amber vignette

    // Comfortable camera framing: comfortable distance & angle to see both chefs and full kitchen
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 50);
    camera.position.set(0, 1.48, 4.8);
    camera.lookAt(0, 0.78, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    const freeStudio = studioLook(renderer, scene, { reflections: 0.4, exposure: 1.05 });
    container.appendChild(renderer.domElement);

    // Warm Kitchen Lighting (Cozy diner ambiance)
    const hemiLight = new THREE.HemisphereLight(0xFFFBEB, 0x7A4A2A, 0.95);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xFFF3D6, 2.3);
    dirLight.position.set(3, 5, 4);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(1024, 1024);
    dirLight.shadow.normalBias = 0.025;
    dirLight.shadow.radius = 3;
    scene.add(dirLight);

    const warmFillL = new THREE.PointLight(0xF59E0B, 0.9, 7);
    warmFillL.position.set(-2, 2.2, 2.2);
    scene.add(warmFillL);

    const warmFillR = new THREE.PointLight(0x60A5FA, 0.65, 7);
    warmFillR.position.set(2, 2.2, 2.2);
    scene.add(warmFillR);

    // --- KITCHEN BACKGROUND ---
    // 1. Subway Tile Wall Texture
    const wallCanvas = document.createElement('canvas');
    wallCanvas.width = 512;
    wallCanvas.height = 512;
    const wCtx = wallCanvas.getContext('2d');
    // Upper warm terracotta section
    wCtx.fillStyle = '#D97706';
    wCtx.fillRect(0, 0, 512, 170);
    // Lower cream ceramic subway tiles
    wCtx.fillStyle = '#FFFDF7';
    wCtx.fillRect(0, 170, 512, 342);
    wCtx.strokeStyle = '#E2D5C3';
    wCtx.lineWidth = 3;
    for (let y = 170; y < 512; y += 38) {
      wCtx.beginPath();
      wCtx.moveTo(0, y);
      wCtx.lineTo(512, y);
      wCtx.stroke();
      const offset = ((y - 170) / 38) % 2 === 0 ? 0 : 38;
      for (let x = offset; x < 512; x += 76) {
        wCtx.beginPath();
        wCtx.moveTo(x, y);
        wCtx.lineTo(x, y + 38);
        wCtx.stroke();
      }
    }
    const wallTex = new THREE.CanvasTexture(wallCanvas);
    const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.75 });
    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(8, 5), wallMat);
    backWall.position.set(0, 1.7, -1.2);
    scene.add(backWall);

    // 2. Polished Oak Dado Rail dividing tile and paint
    const railMat = new THREE.MeshStandardMaterial({ color: 0x92400E, roughness: 0.5 });
    const dadoRail = new THREE.Mesh(softBox(8, 0.08, 0.08), railMat);
    dadoRail.position.set(0, 1.88, -1.16);
    scene.add(dadoRail);

    // 3. Floating Spice Shelf on Back Wall
    const shelf = new THREE.Mesh(softBox(3.2, 0.05, 0.26), railMat);
    shelf.position.set(0, 2.05, -1.1);
    scene.add(shelf);

    // Glass Spice Jars with Colorful Spices
    const jarColors = [0xEF4444, 0xF59E0B, 0x10B981, 0xFAF7F2]; // Paprika, Curry, Basil, Salt
    [-0.9, -0.6, 0.6, 0.9].forEach((jx, idx) => {
      const jar = new THREE.Mesh(
        softRound(0.045, 0.045, 0.12, 12),
        new THREE.MeshStandardMaterial({ color: jarColors[idx], roughness: 0.3 })
      );
      jar.position.set(jx, 2.14, -1.1);
      scene.add(jar);

      const lid = new THREE.Mesh(
        softRound(0.048, 0.048, 0.025, 12),
        new THREE.MeshStandardMaterial({ color: 0xD4AF37, metalness: 0.7, roughness: 0.3 })
      );
      lid.position.set(jx, 2.21, -1.1);
      scene.add(lid);
    });

    // Potted Mini Herb Plant in the Center of Shelf
    const potMini = new THREE.Mesh(
      softRound(0.065, 0.05, 0.09, 12),
      new THREE.MeshStandardMaterial({ color: 0xB45309, roughness: 0.8 })
    );
    potMini.position.set(0, 2.12, -1.1);
    scene.add(potMini);
    const plantMini = new THREE.Mesh(
      softBall(0.08, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0x22C55E, roughness: 0.85 })
    );
    plantMini.position.set(0, 2.22, -1.1);
    scene.add(plantMini);

    // 4. Stainless Steel Hanging Utensil Rack
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xE2E8F0, metalness: 0.85, roughness: 0.2 });
    const rackRod = new THREE.Mesh(softRound(0.012, 0.012, 2.4, 8), chromeMat);
    rackRod.rotation.z = Math.PI / 2;
    rackRod.position.set(0, 1.62, -1.12);
    scene.add(rackRod);

    // Hanging Utensils (Pan, Ladle, Spatula, Whisk)
    // Mini skillet pan
    const miniPan = new THREE.Mesh(softRound(0.12, 0.10, 0.03, 16), chromeMat);
    miniPan.rotation.x = Math.PI / 2;
    miniPan.position.set(-0.7, 1.48, -1.11);
    scene.add(miniPan);
    // Ladle
    const ladle = new THREE.Mesh(softRound(0.008, 0.008, 0.22, 6), chromeMat);
    ladle.position.set(-0.25, 1.49, -1.11);
    scene.add(ladle);
    // Spatula
    const hungSpatula = new THREE.Mesh(softBox(0.04, 0.22, 0.008), chromeMat);
    hungSpatula.position.set(0.25, 1.49, -1.11);
    scene.add(hungSpatula);
    // Whisk
    const whisk = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.20, 8), chromeMat);
    whisk.rotation.x = Math.PI;
    whisk.position.set(0.7, 1.49, -1.11);
    scene.add(whisk);

    // 5. Checkered Diner Floor
    const floorGeo = new THREE.PlaneGeometry(8, 4);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x582A0E, roughness: 0.85 });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.position.set(0, 0.22, 0);
    scene.add(floorMesh);

    // --- KITCHEN COUNTER ---
    const counterBodyMat = new THREE.MeshStandardMaterial({ color: 0x78350F, roughness: 0.65 });
    const counterTopMat = new THREE.MeshStandardMaterial({ color: 0xB45309, roughness: 0.35 });
    
    // Counter Base
    const counterBase = new THREE.Mesh(softBox(5.0, 0.44, 1.25), counterBodyMat);
    counterBase.position.set(0, 0.42, 0.38);
    scene.add(counterBase);

    // Beveled Cherry Butcher Block Top
    const counterTop = new THREE.Mesh(softBox(5.15, 0.06, 1.32), counterTopMat);
    counterTop.position.set(0, 0.66, 0.38);
    counterTop.receiveShadow = true;
    scene.add(counterTop);

    // --- KITCHEN COUNTER PROPS & STATIONS ---

    // 1. LEFT STATION: Cooktop & Red Stew Pot (P1 / Chef 1)
    const stoveBase = new THREE.Mesh(
      softBox(0.92, 0.04, 0.80),
      new THREE.MeshStandardMaterial({ color: 0x1E293B, roughness: 0.45 })
    );
    stoveBase.position.set(-1.30, 0.70, 0.36);
    scene.add(stoveBase);

    // Red Stockpot
    const potMat = new THREE.MeshStandardMaterial({ color: 0xDC2626, metalness: 0.2, roughness: 0.35 });
    const pot = new THREE.Mesh(softRound(0.25, 0.22, 0.30, 20), potMat);
    pot.position.set(-1.30, 0.86, 0.36);
    pot.castShadow = true;
    scene.add(pot);

    // Pot Handles
    [-0.26, 0.26].forEach(hx => {
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.012, 6, 12), potMat);
      handle.position.set(-1.30 + hx, 0.92, 0.36);
      handle.rotation.y = Math.PI / 2;
      scene.add(handle);
    });

    // Simmering Soup Liquid
    const soupMat = new THREE.MeshBasicMaterial({ color: 0xFBBF24 });
    const soup = new THREE.Mesh(new THREE.CircleGeometry(0.22, 16), soupMat);
    soup.rotation.x = -Math.PI / 2;
    soup.position.set(-1.30, 0.99, 0.36);
    scene.add(soup);

    // Animated Steam Puffs
    const steamPuffs = [];
    for (let s = 0; s < 4; s++) {
      const spMesh = new THREE.Mesh(
        softBall(0.055, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.75 })
      );
      spMesh.position.set(-1.30 + (Math.random() - 0.5) * 0.12, 1.06 + s * 0.14, 0.36);
      scene.add(spMesh);
      steamPuffs.push({ mesh: spMesh, baseY: 1.06 + s * 0.14 });
    }

    // 2. CENTER STATION: Shared Chopping Board & Veggies
    const boardMat = new THREE.MeshStandardMaterial({ color: 0xD97706, roughness: 0.6 });
    const board = new THREE.Mesh(softBox(0.85, 0.035, 0.52), boardMat);
    board.position.set(0, 0.70, 0.42);
    scene.add(board);

    // Sliced Tomato on Board
    const tomatoMat = new THREE.MeshStandardMaterial({ color: 0xEF4444, roughness: 0.35 });
    const tomatoSlice1 = new THREE.Mesh(softRound(0.065, 0.065, 0.018, 14), tomatoMat);
    tomatoSlice1.position.set(-0.16, 0.73, 0.42);
    scene.add(tomatoSlice1);

    const tomatoSlice2 = new THREE.Mesh(softRound(0.065, 0.065, 0.018, 14), tomatoMat);
    tomatoSlice2.position.set(-0.06, 0.73, 0.38);
    scene.add(tomatoSlice2);

    // Fresh Green Lettuce Ribbons
    const lettuceMat = new THREE.MeshStandardMaterial({ color: 0x22C55E, roughness: 0.65 });
    const lettuceLeaf = new THREE.Mesh(softBox(0.18, 0.015, 0.12), lettuceMat);
    lettuceLeaf.position.set(0.14, 0.73, 0.44);
    lettuceLeaf.rotation.y = 0.35;
    scene.add(lettuceLeaf);

    // Chef's Knife on the board
    const knifeBlade = new THREE.Mesh(softBox(0.24, 0.008, 0.04), chromeMat);
    knifeBlade.position.set(0.12, 0.73, 0.32);
    knifeBlade.rotation.y = -0.4;
    scene.add(knifeBlade);
    const knifeHandle = new THREE.Mesh(
      softBox(0.10, 0.016, 0.024),
      new THREE.MeshStandardMaterial({ color: 0x1E293B, roughness: 0.5 })
    );
    knifeHandle.position.set(0.24, 0.73, 0.28);
    knifeHandle.rotation.y = -0.4;
    scene.add(knifeHandle);

    // 3. RIGHT STATION: Burger Plating & Squeeze Bottles (P2 / Chef 2)
    // White Ceramic Serving Plate
    const plateMat = new THREE.MeshStandardMaterial({ color: 0xFAF7F2, roughness: 0.25 });
    const plate = new THREE.Mesh(softRound(0.34, 0.30, 0.025, 24), plateMat);
    plate.position.set(1.28, 0.70, 0.38);
    scene.add(plate);

    // Stacked Mini Overcooked Burger
    const bunMat = new THREE.MeshStandardMaterial({ color: 0xD97706, roughness: 0.45 });
    const pattyMat = new THREE.MeshStandardMaterial({ color: 0x451A03, roughness: 0.8 });
    const cheeseMat = new THREE.MeshStandardMaterial({ color: 0xFBBF24, roughness: 0.4 });

    // Bottom bun
    const bunBottom = new THREE.Mesh(softRound(0.14, 0.13, 0.035, 18), bunMat);
    bunBottom.position.set(1.28, 0.73, 0.38);
    scene.add(bunBottom);
    // Meat patty
    const patty = new THREE.Mesh(softRound(0.145, 0.145, 0.035, 18), pattyMat);
    patty.position.set(1.28, 0.765, 0.38);
    scene.add(patty);
    // Melted cheese
    const cheese = new THREE.Mesh(softBox(0.22, 0.012, 0.22), cheeseMat);
    cheese.position.set(1.28, 0.785, 0.38);
    cheese.rotation.y = Math.PI / 4;
    scene.add(cheese);
    // Lettuce
    const burgerLettuce = new THREE.Mesh(softRound(0.16, 0.16, 0.015, 12), lettuceMat);
    burgerLettuce.position.set(1.28, 0.80, 0.38);
    scene.add(burgerLettuce);
    // Tomato
    const burgerTomato = new THREE.Mesh(softRound(0.135, 0.135, 0.02, 16), tomatoMat);
    burgerTomato.position.set(1.28, 0.815, 0.38);
    scene.add(burgerTomato);
    // Top glossy bun with dome
    const bunTop = new THREE.Mesh(softBall(0.145, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), bunMat);
    bunTop.position.set(1.28, 0.825, 0.38);
    scene.add(bunTop);

    // Ketchup & Mustard Diner Squeeze Bottles behind plate
    const ketchup = new THREE.Mesh(
      softRound(0.045, 0.045, 0.20, 12),
      new THREE.MeshStandardMaterial({ color: 0xEF4444, roughness: 0.4 })
    );
    ketchup.position.set(1.68, 0.79, 0.22);
    scene.add(ketchup);
    const ketchupTip = new THREE.Mesh(
      new THREE.ConeGeometry(0.018, 0.06, 10),
      new THREE.MeshStandardMaterial({ color: 0xEF4444 })
    );
    ketchupTip.position.set(1.68, 0.92, 0.22);
    scene.add(ketchupTip);

    const mustard = new THREE.Mesh(
      softRound(0.045, 0.045, 0.20, 12),
      new THREE.MeshStandardMaterial({ color: 0xFACC15, roughness: 0.4 })
    );
    mustard.position.set(1.55, 0.79, 0.20);
    scene.add(mustard);
    const mustardTip = new THREE.Mesh(
      new THREE.ConeGeometry(0.018, 0.06, 10),
      new THREE.MeshStandardMaterial({ color: 0xFACC15 })
    );
    mustardTip.position.set(1.55, 0.92, 0.20);
    scene.add(mustardTip);

    // --- CHEF CHARACTERS (P1 & P2 TOGETHER IN THE KITCHEN!) ---
    // Soft contact shadow helper
    const createShadow = (x, z) => {
      const sh = new THREE.Mesh(
        new THREE.CircleGeometry(0.35, 20),
        new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.32 })
      );
      sh.rotation.x = -Math.PI / 2;
      sh.position.set(x, 0.225, z);
      return sh;
    };

    // 1. CHEF 1: P1 (Current User, e.g. Heagan)
    const chef1 = buildChibiCharacter({
      ...(currentUser?.avatar || {}),
      expression: 'smile'
    });
    const hat1 = createChefHat(0xE07A5F); // Coral chef hat matching P1 badge
    hat1.position.y = 0.42;
    if (chef1.userData?.head) chef1.userData.head.add(hat1);
    chef1.position.set(-0.62, 0.20, -0.05);
    chef1.scale.set(0.78, 0.78, 0.78);
    chef1.rotation.y = 0.20; // Angled warmly towards partner
    scene.add(chef1);
    scene.add(createShadow(-0.62, -0.05));

    // Wooden spatula in Chef 1's right hand
    if (chef1.userData?.armR) {
      const spatulaProp = new THREE.Mesh(softBox(0.03, 0.28, 0.01), chromeMat);
      spatulaProp.position.set(0, -0.28, 0.08);
      spatulaProp.rotation.x = Math.PI / 4;
      chef1.userData.armR.add(spatulaProp);
    }

    // 2. CHEF 2: P2 (Partner)
    const chef2 = buildChibiCharacter({
      ...(partner?.avatar || {}),
      expression: 'smile'
    });
    const hat2 = createChefHat(0x3B82F6); // Blue chef hat matching P2 badge
    hat2.position.y = 0.42;
    if (chef2.userData?.head) chef2.userData.head.add(hat2);
    chef2.position.set(0.62, 0.20, -0.05);
    chef2.scale.set(0.78, 0.78, 0.78);
    chef2.rotation.y = -0.20; // Angled warmly towards partner
    scene.add(chef2);
    scene.add(createShadow(0.62, -0.05));

    // Rolling pin / spoon in Chef 2's left hand
    if (chef2.userData?.armL) {
      const pinMat = new THREE.MeshStandardMaterial({ color: 0xD97706, roughness: 0.5 });
      const pinProp = new THREE.Mesh(softRound(0.02, 0.02, 0.28, 10), pinMat);
      pinProp.position.set(0, -0.28, 0.08);
      pinProp.rotation.x = Math.PI / 4;
      chef2.userData.armL.add(pinProp);
    }

    let animId;
    let clock = new THREE.Clock();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const time = clock.getElapsedTime();

      // Chef 1 Living Kinematics (Breathing, head sway, stirring)
      chef1.position.y = 0.22 + Math.sin(time * 2.4) * 0.012;
      if (chef1.userData?.head) {
        chef1.userData.head.rotation.y = 0.20 + Math.sin(time * 1.6) * 0.06;
        chef1.userData.head.rotation.z = Math.sin(time * 2.2) * 0.025;
      }
      if (chef1.userData?.armR) {
        chef1.userData.armR.rotation.x = -0.65 + Math.sin(time * 3.5) * 0.16;
      }

      // Chef 2 Living Kinematics (Breathing, head sway, gesturing)
      chef2.position.y = 0.22 + Math.sin(time * 2.4 + 1.2) * 0.012;
      if (chef2.userData?.head) {
        chef2.userData.head.rotation.y = -0.20 - Math.cos(time * 1.6) * 0.06;
        chef2.userData.head.rotation.z = -Math.cos(time * 2.2) * 0.025;
      }
      if (chef2.userData?.armL) {
        chef2.userData.armL.rotation.x = -0.60 + Math.cos(time * 3.2) * 0.14;
      }
      if (chef2.userData?.armR) {
        chef2.userData.armR.rotation.z = 0.28 + Math.sin(time * 2.0) * 0.08;
      }

      // Rising Steam Animation
      steamPuffs.forEach(sp => {
        sp.mesh.position.y += 0.0035;
        sp.mesh.scale.setScalar(1 + (sp.mesh.position.y - sp.baseY) * 2.2);
        sp.mesh.material.opacity = Math.max(0, 0.75 - (sp.mesh.position.y - sp.baseY) * 1.5);
        if (sp.mesh.position.y > sp.baseY + 0.48) {
          sp.mesh.position.y = sp.baseY;
          sp.mesh.scale.setScalar(1);
          sp.mesh.material.opacity = 0.75;
        }
      });

      // Stove burner warm simmer pulse
      soupMat.color.setHex(Math.sin(time * 10) > 0.1 ? 0xFDE047 : 0xF59E0B);

      renderer.render(scene, camera);
    };

    const startAnimate = () => {
      if (!animId && !document.hidden) {
        animId = requestAnimationFrame(animate);
      }
    };

    startAnimate();

    const onVisibilityChange = () => {
      if (!document.hidden) startAnimate();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w === 0 || h === 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (animId) cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      if (renderer.domElement && renderer.domElement.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement);
      }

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

      freeStudio();
      renderer.dispose();
    };
  }, [currentUser, partner]);

  const modes = [
    { icon: Wifi, title: 'Together online', note: `You and ${partner?.name || 'your partner'}, each on your own device`, go: () => onSelectArcadeMode('ONLINE') },
    { icon: Users, title: 'Together on one keyboard', note: 'Two cooks side by side', go: () => onSelectArcadeMode('LOCAL') },
    { icon: ChefHat, title: 'Practise alone', note: 'Switch between both cooks', go: () => onSelectArcadeMode('SOLO') },
    { icon: BookOpen, title: 'Recipes', note: 'What goes into each order', go: onOpenRecipes }
  ];
  return (
    <div className="kitchen-ui animate-fade-in">
      <div className="kitchen-bar">
        <button type="button" className="plain-btn" onClick={onBack}><ArrowLeft size={16} /> Games</button>
        <button type="button" className="plain-btn" aria-pressed={!isMuted} onClick={() => { startKitchenMusic(); setIsMuted(toggleKitchenMusicMute()); }}>
          {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />} {isMuted ? 'Music off' : 'Music on'}
        </button>
      </div>
      <div className="kitchen-menu">
        <div className="kitchen-stage"><div ref={canvasRef} aria-hidden="true" /></div>
        <div className="kitchen-choices">
          <h1>{currentUser?.name || 'You'} and {partner?.name || 'your partner'} run a kitchen</h1>
          <p>Orders come in fast. One of you chops, the other fries, and everything has to be on the plate before the customer leaves.</p>
          <button type="button" className="plain-btn is-main" onClick={onSelectCampaign}><Play size={18} /> Choose a level</button>
          <span className="kitchen-stars"><Star size={16} fill="currentColor" /> {totalStars} of 9 stars so far</span>
          <ul className="kitchen-modes">
            {modes.map(({ icon: Icon, title, note, go }) => (
              <li key={title}><button type="button" onClick={go}><Icon size={20} /><span><strong>{title}</strong><small>{note}</small></span><ChevronRight size={18} /></button></li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
