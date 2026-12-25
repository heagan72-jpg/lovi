import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { softBox, softRound, softBall, studioLook } from '../../utils/shapes3D';
import { ArrowLeft, Check, Play } from 'lucide-react';
import { buildChibiCharacter } from '../../components/CartoonCharacter3D';
import { createChefHat } from '../../utils/kitchen3D';
import confetti from 'canvas-confetti';

export default function OvercookedLobby({
  roomId = 'CHEF-ROOM',
  isHost = true,
  isPeerConnected = false,
  connectionType = 'Connecting...',
  peerLatency = 0,
  currentUser = {},
  partner = {},
  partnerPlayerName = 'Partner Chef',
  selectedLevel = { name: 'Cozy Cafe' },
  copiedLink = false,
  onCopyLink,
  onLeaveLobby,
  onStartGame,
  onStartSoloPractice,
  gameMode = 'ONLINE',
  p1Ready = false,
  p2Ready = false,
  onToggleReady
}) {
  const isLocalP1 = isHost;
  const myReady = isLocalP1 ? p1Ready : p2Ready;
  const partnerReady = isLocalP1 ? p2Ready : p1Ready;
  const bothReady = Boolean(p1Ready && p2Ready);
  const mountRef = useRef(null);
  const chef2Ref = useRef(null);
  const chef2ShadowRef = useRef(null);
  const awaitingStationRef = useRef(null);
  const [partnerJoinedNotice, setPartnerJoinedNotice] = useState(false);
  const prevConnectedRef = useRef(isPeerConnected);

  // Trigger celebration banner when partner connects
  useEffect(() => {
    if (!prevConnectedRef.current && isPeerConnected) {
      setPartnerJoinedNotice(true);
      confetti({ particleCount: 45, spread: 65, origin: { y: 0.4 } });
      const timer = setTimeout(() => setPartnerJoinedNotice(false), 4000);
      return () => clearTimeout(timer);
    }
    prevConnectedRef.current = isPeerConnected;
  }, [isPeerConnected]);

  // Keep Chef 2 visible in 3D scene (both chefs ready)
  useEffect(() => {
    if (chef2Ref.current) {
      chef2Ref.current.visible = true;
    }
    if (chef2ShadowRef.current) {
      chef2ShadowRef.current.visible = true;
    }
    if (awaitingStationRef.current) {
      awaitingStationRef.current.visible = false;
    }
  }, [isPeerConnected]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 560;

    // 1. Scene, Camera, Renderer
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x2A1810); // Warm kitchen ambient background

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 50);
    camera.position.set(0, 1.48, 4.8);
    camera.lookAt(0, 0.92, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    const freeStudio = studioLook(renderer, scene, { reflections: 0.4, exposure: 1.05 });
    container.replaceChildren(renderer.domElement);

    // 2. Warm Kitchen Lighting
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

    // 3. Subway Tile Wall Texture
    const wallCanvas = document.createElement('canvas');
    wallCanvas.width = 512;
    wallCanvas.height = 512;
    const wCtx = wallCanvas.getContext('2d');
    wCtx.fillStyle = '#D97706'; // Terracotta top header
    wCtx.fillRect(0, 0, 512, 170);
    wCtx.fillStyle = '#FFFDF7'; // Cream tiles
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

    // Oak Dado Rail
    const railMat = new THREE.MeshStandardMaterial({ color: 0x92400E, roughness: 0.5 });
    const dadoRail = new THREE.Mesh(softBox(8, 0.08, 0.08), railMat);
    dadoRail.position.set(0, 1.88, -1.16);
    scene.add(dadoRail);

    // Floating Spice Shelf
    const shelf = new THREE.Mesh(softBox(3.2, 0.05, 0.26), railMat);
    shelf.position.set(0, 2.05, -1.1);
    scene.add(shelf);

    // Glass Spice Jars
    const jarColors = [0xEF4444, 0xF59E0B, 0x10B981, 0xFAF7F2];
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

    // Potted Mini Herb Plant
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

    // Stainless Steel Hanging Utensil Rack
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xE2E8F0, metalness: 0.85, roughness: 0.2 });
    const rackRod = new THREE.Mesh(softRound(0.012, 0.012, 2.4, 8), chromeMat);
    rackRod.rotation.z = Math.PI / 2;
    rackRod.position.set(0, 1.62, -1.12);
    scene.add(rackRod);

    // Utensils (Pan, Ladle, Spatula, Whisk)
    const miniPan = new THREE.Mesh(softRound(0.12, 0.10, 0.03, 16), chromeMat);
    miniPan.rotation.x = Math.PI / 2;
    miniPan.position.set(-0.7, 1.48, -1.11);
    scene.add(miniPan);

    const ladle = new THREE.Mesh(softRound(0.008, 0.008, 0.22, 6), chromeMat);
    ladle.position.set(-0.25, 1.49, -1.11);
    scene.add(ladle);

    const hungSpatula = new THREE.Mesh(softBox(0.04, 0.22, 0.008), chromeMat);
    hungSpatula.position.set(0.25, 1.49, -1.11);
    scene.add(hungSpatula);

    const whisk = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.20, 8), chromeMat);
    whisk.rotation.x = Math.PI;
    whisk.position.set(0.7, 1.49, -1.11);
    scene.add(whisk);

    // Checkered Floor
    const floorMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(8, 4).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x582A0E, roughness: 0.85 })
    );
    floorMesh.position.set(0, 0.22, 0);
    scene.add(floorMesh);

    // Butcher Block Kitchen Counter
    const counterBodyMat = new THREE.MeshStandardMaterial({ color: 0x78350F, roughness: 0.65 });
    const counterTopMat = new THREE.MeshStandardMaterial({ color: 0xB45309, roughness: 0.35 });
    
    const counterBase = new THREE.Mesh(softBox(5.0, 0.44, 1.25), counterBodyMat);
    counterBase.position.set(0, 0.42, 0.38);
    scene.add(counterBase);

    const counterTop = new THREE.Mesh(softBox(5.15, 0.06, 1.32), counterTopMat);
    counterTop.position.set(0, 0.66, 0.38);
    scene.add(counterTop);

    // Left Station: Induction Stove & Dutch Oven Stockpot
    const cooktop = new THREE.Mesh(
      softBox(0.85, 0.02, 0.85),
      new THREE.MeshStandardMaterial({ color: 0x1E293B, roughness: 0.2, metalness: 0.5 })
    );
    cooktop.position.set(-1.4, 0.70, 0.35);
    scene.add(cooktop);

    const burnerRing = new THREE.Mesh(
      new THREE.RingGeometry(0.12, 0.22, 24).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xEF4444, side: THREE.DoubleSide })
    );
    burnerRing.position.set(-1.4, 0.715, 0.35);
    scene.add(burnerRing);

    const potMat = new THREE.MeshStandardMaterial({ color: 0xDC2626, roughness: 0.3, metalness: 0.2 });
    const pot = new THREE.Mesh(softRound(0.24, 0.22, 0.24, 20), potMat);
    pot.position.set(-1.4, 0.83, 0.35);
    scene.add(pot);

    const soupMat = new THREE.MeshStandardMaterial({ color: 0xF59E0B, roughness: 0.2 });
    const soup = new THREE.Mesh(softRound(0.21, 0.21, 0.02, 16), soupMat);
    soup.position.set(-1.4, 0.91, 0.35);
    scene.add(soup);

    // Rising Steam Puffs
    const steamPuffs = [];
    const steamGeo = softBall(0.045, 8, 8);
    for (let i = 0; i < 4; i++) {
      const sMat = new THREE.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.7 });
      const puff = new THREE.Mesh(steamGeo, sMat);
      puff.position.set(-1.4 + (Math.random() - 0.5) * 0.12, 0.96 + i * 0.08, 0.35 + (Math.random() - 0.5) * 0.12);
      scene.add(puff);
      steamPuffs.push({ mesh: puff, baseY: 0.96, speed: 0.003 + i * 0.001 });
    }

    // Center Station: Chopping Board & Chef Knife
    const boardMat = new THREE.MeshStandardMaterial({ color: 0xCA8A04, roughness: 0.4 });
    const board = new THREE.Mesh(softBox(0.65, 0.025, 0.45), boardMat);
    board.position.set(0, 0.70, 0.35);
    scene.add(board);

    // Tomato Slices
    const tomMat = new THREE.MeshStandardMaterial({ color: 0xEF4444, roughness: 0.3 });
    [-0.12, 0.02, 0.14].forEach((tx, i) => {
      const tom = new THREE.Mesh(softRound(0.05, 0.05, 0.015, 12), tomMat);
      tom.position.set(tx, 0.725, 0.34 + (i % 2) * 0.04);
      scene.add(tom);
    });

    // Lettuce Leaf Ribbon
    const letMat = new THREE.MeshStandardMaterial({ color: 0x22C55E, roughness: 0.5 });
    const lettuceMesh = new THREE.Mesh(softBox(0.18, 0.015, 0.08), letMat);
    lettuceMesh.position.set(-0.10, 0.725, 0.44);
    lettuceMesh.rotation.y = 0.3;
    scene.add(lettuceMesh);

    // Chef Knife
    const bladeMat = new THREE.MeshStandardMaterial({ color: 0xE2E8F0, metalness: 0.9, roughness: 0.15 });
    const blade = new THREE.Mesh(softBox(0.24, 0.04, 0.005), bladeMat);
    blade.position.set(0.12, 0.725, 0.46);
    blade.rotation.y = -0.4;
    scene.add(blade);

    // Right Station: Plating Station (Burger + Condiment Bottles)
    const plate = new THREE.Mesh(
      softRound(0.26, 0.22, 0.02, 20),
      new THREE.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 0.2 })
    );
    plate.position.set(1.4, 0.70, 0.35);
    scene.add(plate);

    const bunMat = new THREE.MeshStandardMaterial({ color: 0xD97706, roughness: 0.5 });
    const pattyMat = new THREE.MeshStandardMaterial({ color: 0x451A03, roughness: 0.8 });
    const cheeseMat = new THREE.MeshStandardMaterial({ color: 0xFACC15, roughness: 0.4 });

    const bottomBun = new THREE.Mesh(softRound(0.12, 0.12, 0.03, 16), bunMat);
    bottomBun.position.set(1.4, 0.725, 0.35);
    scene.add(bottomBun);

    const patty = new THREE.Mesh(softRound(0.13, 0.13, 0.03, 16), pattyMat);
    patty.position.set(1.4, 0.755, 0.35);
    scene.add(patty);

    const cheese = new THREE.Mesh(softBox(0.16, 0.01, 0.16), cheeseMat);
    cheese.position.set(1.4, 0.775, 0.35);
    cheese.rotation.y = 0.4;
    scene.add(cheese);

    const topBun = new THREE.Mesh(softBall(0.12, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), bunMat);
    topBun.position.set(1.4, 0.785, 0.35);
    scene.add(topBun);

    // Squeeze Condiment Bottles
    const ketchup = new THREE.Mesh(
      softRound(0.04, 0.045, 0.18, 12),
      new THREE.MeshStandardMaterial({ color: 0xDC2626, roughness: 0.4 })
    );
    ketchup.position.set(1.72, 0.79, 0.42);
    scene.add(ketchup);

    const mustard = new THREE.Mesh(
      softRound(0.04, 0.045, 0.18, 12),
      new THREE.MeshStandardMaterial({ color: 0xF59E0B, roughness: 0.4 })
    );
    mustard.position.set(1.82, 0.79, 0.32);
    scene.add(mustard);

    // Contact Shadow Helper
    const createShadow = (x, z) => {
      const sh = new THREE.Mesh(
        new THREE.RingGeometry(0.04, 0.34, 24),
        new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28 })
      );
      sh.rotation.x = -Math.PI / 2;
      sh.position.set(x, 0.225, z);
      return sh;
    };

    // 4. CHEF 1: P1 (Current User / Host)
    const chef1 = buildChibiCharacter({
      ...(currentUser?.avatar || {}),
      expression: 'smile'
    });
    const hat1 = createChefHat(0xE07A5F); // Coral chef hat
    hat1.position.y = 0.42;
    if (chef1.userData?.head) chef1.userData.head.add(hat1);
    chef1.position.set(-0.70, 0.20, -0.05);
    chef1.scale.set(0.78, 0.78, 0.78);
    chef1.rotation.y = 0.20; // Angled towards partner station
    scene.add(chef1);
    scene.add(createShadow(-0.70, -0.05));

    // Wooden spatula in Chef 1's right hand
    if (chef1.userData?.armR) {
      const spatulaProp = new THREE.Mesh(softBox(0.03, 0.28, 0.01), chromeMat);
      spatulaProp.position.set(0, -0.28, 0.08);
      spatulaProp.rotation.x = Math.PI / 4;
      chef1.userData.armR.add(spatulaProp);
    }

    // 5. CHEF 2: P2 (Partner Chef)
    const chef2 = buildChibiCharacter({
      ...(partner?.avatar || {}),
      expression: 'smile'
    });
    const hat2 = createChefHat(0x3B82F6); // Blue chef hat
    hat2.position.y = 0.42;
    if (chef2.userData?.head) chef2.userData.head.add(hat2);
    chef2.position.set(0.70, 0.20, -0.05);
    chef2.scale.set(0.78, 0.78, 0.78);
    chef2.rotation.y = -0.20; // Angled towards Chef 1
    
    // Utensil in Chef 2's left hand
    if (chef2.userData?.armL) {
      const pinMat = new THREE.MeshStandardMaterial({ color: 0xD97706, roughness: 0.5 });
      const pinProp = new THREE.Mesh(softRound(0.02, 0.02, 0.28, 10), pinMat);
      pinProp.position.set(0, -0.28, 0.08);
      pinProp.rotation.x = Math.PI / 4;
      chef2.userData.armL.add(pinProp);
    }

    const chef2Shadow = createShadow(0.70, -0.05);
    scene.add(chef2Shadow);
    scene.add(chef2);

    // Set initial visibility (both chefs ready)
    chef2.visible = true;
    chef2Shadow.visible = true;
    chef2Ref.current = chef2;
    chef2ShadowRef.current = chef2Shadow;

    // 6. Awaiting Partner Placeholder (hidden by default since partner is auto-ready)
    const awaitingGroup = new THREE.Group();
    awaitingGroup.position.set(0.70, 0.20, -0.05);

    // Glowing golden pedestal ring on floor
    const awaitRing = new THREE.Mesh(
      new THREE.RingGeometry(0.24, 0.36, 24).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xF59E0B, transparent: true, opacity: 0.6, side: THREE.DoubleSide })
    );
    awaitRing.position.y = 0.028;
    awaitingGroup.add(awaitRing);

    // Blue Chef Hat resting neatly on counter at partner station
    const waitingHat = createChefHat(0x3B82F6);
    waitingHat.position.set(0, 0.52, 0.40);
    waitingHat.scale.set(0.72, 0.72, 0.72);
    waitingHat.rotation.z = 0.08;
    awaitingGroup.add(waitingHat);

    awaitingGroup.visible = false;
    awaitingStationRef.current = awaitingGroup;
    scene.add(awaitingGroup);

    // Animation Loop
    let animId;
    const clock = new THREE.Clock();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const time = clock.getElapsedTime();

      // Chef 1 Idle Kinematics (Breathing, glancing, stirring)
      chef1.position.y = 0.20 + Math.sin(time * 2.4) * 0.012;
      if (chef1.userData?.head) {
        chef1.userData.head.rotation.y = 0.20 + Math.sin(time * 1.5) * 0.06;
        chef1.userData.head.rotation.z = Math.sin(time * 2.1) * 0.025;
      }
      if (chef1.userData?.armR) {
        chef1.userData.armR.rotation.x = -0.65 + Math.sin(time * 3.4) * 0.16;
      }

      // Chef 2 Kinematics (When Connected)
      if (chef2.visible) {
        chef2.position.y = 0.20 + Math.sin(time * 2.4 + 1.2) * 0.012;
        if (chef2.userData?.head) {
          chef2.userData.head.rotation.y = -0.20 - Math.cos(time * 1.5) * 0.06;
          chef2.userData.head.rotation.z = -Math.cos(time * 2.1) * 0.025;
        }
        if (chef2.userData?.armL) {
          chef2.userData.armL.rotation.x = -0.60 + Math.cos(time * 3.0) * 0.14;
        }
        // Friendly waving right arm
        if (chef2.userData?.armR) {
          chef2.userData.armR.rotation.z = 0.55 + Math.sin(time * 4.5) * 0.22;
          chef2.userData.armR.rotation.x = -0.45;
        }
      } else {
        // Subtle resting hat breathing
        waitingHat.position.y = 0.52 + Math.sin(time * 2.2) * 0.005;
        awaitRing.scale.setScalar(1 + Math.sin(time * 2.5) * 0.04);
      }

      // Rising Steam Animation
      steamPuffs.forEach(sp => {
        sp.mesh.position.y += sp.speed;
        sp.mesh.scale.setScalar(1 + (sp.mesh.position.y - sp.baseY) * 2.2);
        sp.mesh.material.opacity = Math.max(0, 0.7 - (sp.mesh.position.y - sp.baseY) * 1.5);
        if (sp.mesh.position.y > sp.baseY + 0.48) {
          sp.mesh.position.y = sp.baseY;
          sp.mesh.scale.setScalar(1);
          sp.mesh.material.opacity = 0.7;
        }
      });

      // Stove Burner Glow
      burnerRing.material.color.setHSL(0.02, 0.95, 0.45 + Math.sin(time * 4) * 0.08);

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
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('resize', handleResize);

    return () => {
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

      freeStudio();
      renderer.dispose();
      wallTex.dispose();
    };
  }, [currentUser, partner]);

  const cooks = [
    { name: isHost ? currentUser?.name : (partnerPlayerName || partner?.name), mine: isHost, ready: p1Ready, here: isHost || isPeerConnected },
    { name: isHost ? (partner?.name || partnerPlayerName) : currentUser?.name, mine: !isHost, ready: p2Ready, here: !isHost || isPeerConnected }
  ];
  const other = cooks.find(cook => !cook.mine).name || 'your partner';
  return (
    <div className="kitchen-ui kitchen-lobby">
      <div className="kitchen-bar">
        <button type="button" className="plain-btn" onClick={onLeaveLobby}><ArrowLeft size={16} /> Leave</button>
        <h1>{selectedLevel.name || 'The kitchen'}</h1>
        <span className={`kitchen-line ${isPeerConnected ? 'is-on' : ''}`} role="status">{partnerJoinedNotice ? `${other} just walked in` : isPeerConnected ? 'Connected' : `Waiting for ${other}`}</span>
      </div>
      <div className="kitchen-stage"><div ref={mountRef} aria-hidden="true" /></div>
      <ul className="kitchen-cooks">
        {cooks.map((cook, i) => (
          <li key={i} className={cook.ready ? 'is-ready' : ''}><strong>{cook.name || 'Cook'}{cook.mine ? ' (you)' : ''}</strong><span>{cook.ready ? 'Ready' : cook.here ? 'Not ready yet' : 'Not here yet'}</span></li>
        ))}
      </ul>
      <div className="kitchen-actions">
        {bothReady
          ? <button type="button" className="plain-btn is-main" onClick={onStartGame}><Play size={18} /> Start cooking</button>
          : <button type="button" className={`plain-btn ${myReady ? '' : 'is-main'}`} onClick={onToggleReady}>{myReady ? 'Wait, not ready' : <><Check size={18} /> I am ready</>}</button>}
        {bothReady && <button type="button" className="plain-btn" onClick={onToggleReady}>Wait, not ready</button>}
        {!isPeerConnected && onStartSoloPractice && <button type="button" className="plain-btn" onClick={onStartSoloPractice}>Practise alone while you wait</button>}
      </div>
    </div>
  );
}
