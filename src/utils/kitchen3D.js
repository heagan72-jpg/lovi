import * as THREE from 'three';
import { softBox, softRound, softBall } from './shapes3D.js';
import { createPatiosAndStreetEnvironment } from './kitchenCustomers';

/**
 * 3D Kitchen Meshes & Procedural Assets for Overcooked Kitchen
 * Stylized cartoon low-poly / smooth-shaded models matching Lovi's aesthetics.
 */

// Colors palette
export const KITCHEN_COLORS = {
  counterWood: 0xE8D5C4,
  counterTop: 0x2EBFA5, // Overcooked signature vibrant teal/cyan ceramic countertops!
  counterMetal: 0xD1D5DB,
  boardWood: 0xC19A6B,
  stoveBlack: 0x1F2937,
  stoveGlow: 0xEF4444,
  panMetal: 0x4B5563,
  conveyorGreen: 0x10B981,
  trashMetal: 0x6B7280,
  trashRim: 0x374151,

  // Ingredients
  tomatoRed: 0xEF4444,
  tomatoLeaf: 0x22C55E,
  lettuceGreen: 0x4ADE80,
  meatRaw: 0xB91C1C,
  meatCooked: 0x78350F,
  meatBurned: 0x18181B,
  bunGold: 0xF59E0B,
  bunSesame: 0xFEF3C7,
  cheeseYellow: 0xFBBF24,
  plateWhite: 0xFFFFFF,
  plateRim: 0xE2E8F0,
};

/**
 * Chef Hat Mesh to attach to character head
 */
export function createChefHat(trimColor = 0xE07A5F) {
  const hatGroup = new THREE.Group();

  // 1. Hat Base Band
  const bandGeo = softRound(0.24, 0.24, 0.12, 18);
  const bandMat = new THREE.MeshStandardMaterial({
    color: trimColor,
    roughness: 0.5,
    metalness: 0.1
  });
  const band = new THREE.Mesh(bandGeo, bandMat);
  band.position.y = 0.06;
  hatGroup.add(band);

  // 2. Tall Puffy Toque Crown
  const toqueGeo = softRound(0.32, 0.23, 0.35, 18);
  const toqueMat = new THREE.MeshStandardMaterial({
    color: 0xFFFFFF,
    roughness: 0.4,
    metalness: 0.05
  });
  const toque = new THREE.Mesh(toqueGeo, toqueMat);
  toque.position.y = 0.26;
  hatGroup.add(toque);

  // 3. Fluffy Gathered Puffs on Top
  for (let i = 0; i < 6; i++) {
    const puffGeo = softBall(0.12, 10, 8);
    const puff = new THREE.Mesh(puffGeo, toqueMat);
    const angle = (i / 6) * Math.PI * 2;
    puff.position.set(Math.cos(angle) * 0.18, 0.42, Math.sin(angle) * 0.18);
    hatGroup.add(puff);
  }

  const centerPuff = new THREE.Mesh(softBall(0.16, 12, 8), toqueMat);
  centerPuff.position.set(0, 0.44, 0);
  hatGroup.add(centerPuff);

  hatGroup.position.set(0, 0.26, 0);
  hatGroup.castShadow = true;
  return hatGroup;
}

/**
 * Kitchen Floor & Wall Mesh
 */
export function createKitchenStage(gridWidth = 8, gridHeight = 6, theme = 'cafe', hasDriveThru = false) {
  const stageGroup = new THREE.Group();

  // Floor tiles
  const floorGeo = new THREE.PlaneGeometry(gridWidth, gridHeight);
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  if (theme === 'space') {
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 4;
    for (let i = 0; i <= 512; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0); ctx.lineTo(i, 512);
      ctx.moveTo(0, i); ctx.lineTo(512, i);
      ctx.stroke();
    }
  } else if (theme === 'divided') {
    // Rich wooden terracotta parquet checkerboard
    const tileSize = 64;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#FEF3C7' : '#FDE68A';
        ctx.fillRect(c * tileSize, r * tileSize, tileSize, tileSize);
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 2;
        ctx.strokeRect(c * tileSize, r * tileSize, tileSize, tileSize);
      }
    }
  } else {
    // Overcooked signature vibrant cream & terracotta checkerboard
    const tileSize = 64;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#FFFFFF' : '#FED7AA';
        ctx.fillRect(c * tileSize, r * tileSize, tileSize, tileSize);
        ctx.strokeStyle = '#FDBA74';
        ctx.lineWidth = 2;
        ctx.strokeRect(c * tileSize, r * tileSize, tileSize, tileSize);
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(gridWidth / 2, gridHeight / 2);

  const floorMat = new THREE.MeshStandardMaterial({
    map: texture,
    roughness: 0.35,
    metalness: 0.08
  });

  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0;
  floor.receiveShadow = true;
  stageGroup.add(floor);

  // Natural Overcooked Restaurant Environment (Brick walls, Dining Patios, Tables, Sidewalk, Shade Trees, Pigeons, Drive-Thru)
  const patioEnv = createPatiosAndStreetEnvironment(gridWidth, gridHeight, theme, hasDriveThru);
  stageGroup.add(patioEnv.group);
  stageGroup.userData.patioEnv = patioEnv;

  // Cozy Overhead Hanging Pendant Lamps
  [-2.2, 2.2].forEach(lx => {
    const lampCord = new THREE.Mesh(
      softRound(0.015, 0.015, 1.6, 6),
      new THREE.MeshBasicMaterial({ color: 0x1E293B })
    );
    lampCord.position.set(lx, 2.9, 0);
    stageGroup.add(lampCord);

    const lampShade = new THREE.Mesh(
      new THREE.ConeGeometry(0.28, 0.22, 16, 1, true),
      new THREE.MeshStandardMaterial({ color: 0xD97706, roughness: 0.3, metalness: 0.2, side: THREE.DoubleSide })
    );
    lampShade.position.set(lx, 2.1, 0);
    stageGroup.add(lampShade);

    const bulb = new THREE.Mesh(
      softBall(0.09, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xFEF08A })
    );
    bulb.position.set(lx, 2.05, 0);
    stageGroup.add(bulb);
  });

  return stageGroup;
}

/**
 * Animated Living Surrounding World Environments for Overcooked Maps
 */
export function createSurroundingEnvironment(gridWidth = 8, gridHeight = 6, theme = 'cafe') {
  const envGroup = new THREE.Group();
  const updatables = [];

  if (theme === 'space') {
    // ==========================================
    // THEME 3: SPACE CRUISER OBSERVATION DECK
    // ==========================================
    // 1. Surrounding Hull Deck Plating
    const deckGeo = new THREE.PlaneGeometry(36, 32);
    const deckMat = new THREE.MeshStandardMaterial({
      color: 0x0F172A,
      roughness: 0.65,
      metalness: 0.45
    });
    const deck = new THREE.Mesh(deckGeo, deckMat);
    deck.rotation.x = -Math.PI / 2;
    deck.position.y = -0.02;
    envGroup.add(deck);

    // Glowing Neon Blue Hull Grid Strips
    const neonMat = new THREE.MeshBasicMaterial({ color: 0x38BDF8 });
    [-gridWidth / 2 - 0.25, gridWidth / 2 + 0.25].forEach(hx => {
      const line = new THREE.Mesh(softBox(0.12, 0.04, gridHeight + 1.6), neonMat);
      line.position.set(hx, 0.015, 0);
      envGroup.add(line);
    });

    // 2. Twinkling Stars in Cosmos (180 Glittering Stars)
    const starGeo = softBall(0.065, 6, 6);
    const stars = [];
    for (let i = 0; i < 160; i++) {
      const starMat = new THREE.MeshBasicMaterial({
        color: i % 4 === 0 ? 0x93C5FD : (i % 6 === 0 ? 0xFDE047 : 0xFFFFFF),
        transparent: true,
        opacity: 0.75
      });
      const star = new THREE.Mesh(starGeo, starMat);
      const angle = Math.random() * Math.PI * 2;
      const dist = 14 + Math.random() * 12;
      star.position.set(
        Math.cos(angle) * dist,
        3 + Math.random() * 9,
        -10 - Math.random() * 12
      );
      envGroup.add(star);
      stars.push({ mat: starMat, speed: 2 + Math.random() * 3, phase: Math.random() * 6 });
    }

    // 3. Majestic Ringed Planet in Background
    const planetGroup = new THREE.Group();
    planetGroup.position.set(11, 6.2, -16);
    const planetMesh = new THREE.Mesh(
      softBall(3.4, 24, 24),
      new THREE.MeshStandardMaterial({ color: 0x8B5CF6, roughness: 0.7 })
    );
    planetGroup.add(planetMesh);

    // Glowing Planetary Rings
    const ringGeo = new THREE.RingGeometry(4.2, 5.8, 32);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xC084FC,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.75
    });
    const rings = new THREE.Mesh(ringGeo, ringMat);
    rings.rotation.x = Math.PI / 2.6;
    planetGroup.add(rings);
    envGroup.add(planetGroup);

    // 4. Floating & Tumbling Asteroids
    const asteroids = [];
    for (let i = 0; i < 6; i++) {
      const astGeo = new THREE.DodecahedronGeometry(0.45 + Math.random() * 0.45, 0);
      const astMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9 });
      const ast = new THREE.Mesh(astGeo, astMat);
      ast.position.set(
        -14 + i * 5.5,
        2.5 + Math.random() * 4,
        -8 - Math.random() * 4
      );
      envGroup.add(ast);
      asteroids.push({
        mesh: ast,
        rotSpeedX: (Math.random() - 0.5) * 0.8,
        rotSpeedY: (Math.random() - 0.5) * 0.8,
        speed: 0.6 + Math.random() * 0.5,
        baseX: -16 + i * 5.5
      });
    }

    // 5. Blinking Terminal LEDs on Observation Deck
    const leds = [];
    const ledColors = [0xEF4444, 0x10B981, 0x38BDF8, 0xF59E0B];
    for (let i = 0; i < 8; i++) {
      const ledMat = new THREE.MeshBasicMaterial({ color: ledColors[i % 4] });
      const led = new THREE.Mesh(softBox(0.08, 0.08, 0.04), ledMat);
      led.position.set(-3.2 + i * 0.9, 1.85, -gridHeight / 2 - 0.04);
      envGroup.add(led);
      leds.push({ mat: ledMat, col: ledColors[i % 4], phase: i * 0.8 });
    }

    updatables.push((delta, time) => {
      planetGroup.rotation.y = time * 0.04;

      stars.forEach(s => {
        s.mat.opacity = 0.35 + Math.sin(time * s.speed + s.phase) * 0.45;
      });

      asteroids.forEach(a => {
        a.mesh.rotation.x += a.rotSpeedX * delta;
        a.mesh.rotation.y += a.rotSpeedY * delta;
        a.mesh.position.x = ((time * a.speed + a.baseX + 20) % 36) - 18;
      });

      leds.forEach(l => {
        const on = Math.sin(time * 4 + l.phase) > 0;
        l.mat.color.setHex(on ? l.col : 0x1E293B);
      });
    });

  } else if (theme === 'divided') {
    // ==========================================
    // THEME 2: SUNNY RIVER RAPIDS KITCHEN
    // ==========================================
    // 1. Floating Wooden Pontoon Raft Beams Underneath Kitchen
    const beamMat = new THREE.MeshStandardMaterial({ color: 0x78350F, roughness: 0.8 });
    [-gridWidth / 2 - 0.4, 0, gridWidth / 2 + 0.4].forEach(rx => {
      const beam = new THREE.Mesh(softRound(0.35, 0.35, gridHeight + 1.4, 12), beamMat);
      beam.rotation.x = Math.PI / 2;
      beam.position.set(rx, -0.22, 0);
      envGroup.add(beam);
    });

    // 2. Rushing Blue River Water Plane (36 x 32)
    const riverGeo = new THREE.PlaneGeometry(36, 32);
    const riverCanvas = document.createElement('canvas');
    riverCanvas.width = 256;
    riverCanvas.height = 256;
    const rCtx = riverCanvas.getContext('2d');
    rCtx.fillStyle = '#0284C7';
    rCtx.fillRect(0, 0, 256, 256);
    rCtx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    rCtx.lineWidth = 3;
    for (let y = 0; y < 256; y += 24) {
      rCtx.beginPath();
      rCtx.moveTo(0, y);
      rCtx.bezierCurveTo(64, y - 8, 128, y + 8, 192, y - 8);
      rCtx.lineTo(256, y);
      rCtx.stroke();
    }
    const riverTex = new THREE.CanvasTexture(riverCanvas);
    riverTex.wrapS = THREE.RepeatWrapping;
    riverTex.wrapT = THREE.RepeatWrapping;
    riverTex.repeat.set(4, 4);

    const riverMat = new THREE.MeshStandardMaterial({
      map: riverTex,
      roughness: 0.25,
      metalness: 0.2
    });
    const river = new THREE.Mesh(riverGeo, riverMat);
    river.rotation.x = -Math.PI / 2;
    river.position.y = -0.16;
    envGroup.add(river);

    // 3. Drifting Wooden Logs in the River
    const logs = [];
    const logMat = new THREE.MeshStandardMaterial({ color: 0x5C3817, roughness: 0.85 });
    for (let i = 0; i < 4; i++) {
      const logMesh = new THREE.Mesh(softRound(0.22, 0.22, 2.4, 10), logMat);
      logMesh.rotation.z = Math.PI / 2.2;
      const lx = (i % 2 === 0 ? -1 : 1) * (gridWidth / 2 + 2.4 + (i * 1.5));
      logMesh.position.set(lx, -0.12, -8 + i * 5);
      envGroup.add(logMesh);
      logs.push({ mesh: logMesh, speed: 2.2 + (i % 2) * 0.6, baseX: lx, offsetZ: i * 6 });
    }

    // 4. Bobbing Water Lilies / Lily Pads
    const lilyPads = [];
    const padMat = new THREE.MeshStandardMaterial({ color: 0x16A34A, roughness: 0.6 });
    const flowerMat = new THREE.MeshStandardMaterial({ color: 0xF472B6, roughness: 0.4 });
    for (let i = 0; i < 6; i++) {
      const padGroup = new THREE.Group();
      const pad = new THREE.Mesh(softRound(0.35, 0.35, 0.03, 14), padMat);
      padGroup.add(pad);
      const flower = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.15, 8), flowerMat);
      flower.position.y = 0.08;
      padGroup.add(flower);
      const px = (i < 3 ? -1 : 1) * (gridWidth / 2 + 1.8 + Math.random() * 2);
      padGroup.position.set(px, -0.14, -6 + i * 3);
      envGroup.add(padGroup);
      lilyPads.push({ group: padGroup, baseZ: -6 + i * 3, phase: i * 1.2 });
    }

    // 5. Riverbank Rocks & Boulders on Left and Right
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x64748B, roughness: 0.8 });
    [-gridWidth / 2 - 4.2, gridWidth / 2 + 4.2].forEach(sideX => {
      for (let r = 0; r < 4; r++) {
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65 + Math.random() * 0.4, 0), rockMat);
        rock.position.set(sideX + (Math.random() - 0.5) * 1.2, 0.2, -4 + r * 2.8);
        rock.rotation.set(Math.random(), Math.random(), Math.random());
        envGroup.add(rock);
      }
    });

    // 6. Floating River Buoys
    const buoys = [];
    [-gridWidth / 2 - 1.2, gridWidth / 2 + 1.2].forEach((bx, bIdx) => {
      const buoy = new THREE.Mesh(
        softBall(0.28, 12, 10),
        new THREE.MeshStandardMaterial({ color: bIdx === 0 ? 0xEF4444 : 0xF59E0B, roughness: 0.3 })
      );
      buoy.position.set(bx, -0.06, 0);
      envGroup.add(buoy);
      buoys.push({ mesh: buoy, phase: bIdx * 2.5 });
    });

    updatables.push((delta, time) => {
      riverTex.offset.y = -(time * 0.35) % 1;

      logs.forEach(l => {
        l.mesh.position.z = ((time * l.speed + l.offsetZ) % 26) - 13;
        l.mesh.rotation.y = Math.sin(time * 2 + l.offsetZ) * 0.1;
      });

      lilyPads.forEach(lp => {
        lp.group.position.y = -0.14 + Math.sin(time * 2.5 + lp.phase) * 0.02;
        lp.group.rotation.z = Math.sin(time * 2 + lp.phase) * 0.03;
      });

      buoys.forEach(b => {
        b.mesh.position.y = -0.06 + Math.sin(time * 3 + b.phase) * 0.05;
        b.mesh.rotation.z = Math.sin(time * 2.5 + b.phase) * 0.06;
      });
    });

  } else {
    // ==========================================
    // THEME 1: COZY CAFE OUTDOOR STREET PLAZA
    // ==========================================
    // 1. Cobblestone Plaza & Park Ground Plane (36 x 32)
    const plazaCanvas = document.createElement('canvas');
    plazaCanvas.width = 512;
    plazaCanvas.height = 512;
    const pCtx = plazaCanvas.getContext('2d');
    pCtx.fillStyle = '#86EFAC';
    pCtx.fillRect(0, 0, 512, 512);
    // Sidewalk
    pCtx.fillStyle = '#F1F5F9';
    pCtx.fillRect(64, 128, 384, 320);
    pCtx.strokeStyle = '#CBD5E1';
    pCtx.lineWidth = 2;
    for (let x = 64; x <= 448; x += 32) {
      pCtx.beginPath(); pCtx.moveTo(x, 128); pCtx.lineTo(x, 448); pCtx.stroke();
    }
    for (let y = 128; y <= 448; y += 32) {
      pCtx.beginPath(); pCtx.moveTo(64, y); pCtx.lineTo(448, y); pCtx.stroke();
    }
    // Asphalt Street Road at top
    pCtx.fillStyle = '#334155';
    pCtx.fillRect(0, 0, 512, 96);
    // Yellow dashed center road line
    pCtx.strokeStyle = '#FDE047';
    pCtx.lineWidth = 4;
    pCtx.setLineDash([20, 16]);
    pCtx.beginPath(); pCtx.moveTo(0, 48); pCtx.lineTo(512, 48); pCtx.stroke();
    pCtx.setLineDash([]);

    const plazaTex = new THREE.CanvasTexture(plazaCanvas);
    const plazaMat = new THREE.MeshStandardMaterial({
      map: plazaTex,
      roughness: 0.65
    });
    const plaza = new THREE.Mesh(new THREE.PlaneGeometry(36, 32), plazaMat);
    plaza.rotation.x = -Math.PI / 2;
    plaza.position.set(0, -0.02, 0);
    envGroup.add(plaza);

    // 2. Animated Cartoon Food Truck on Road
    const truckGroup = new THREE.Group();
    const truckBody = new THREE.Mesh(
      softBox(3.2, 1.4, 1.4),
      new THREE.MeshStandardMaterial({ color: 0xF59E0B, roughness: 0.4 })
    );
    truckBody.position.y = 0.95;
    truckGroup.add(truckBody);
    const truckCab = new THREE.Mesh(
      softBox(1.0, 1.1, 1.36),
      new THREE.MeshStandardMaterial({ color: 0xFBBF24, roughness: 0.4 })
    );
    truckCab.position.set(1.6, 0.8, 0);
    truckGroup.add(truckCab);
    const windshield = new THREE.Mesh(
      softBox(0.1, 0.6, 1.2),
      new THREE.MeshStandardMaterial({ color: 0xBAE6FD, roughness: 0.2 })
    );
    windshield.position.set(2.12, 0.9, 0);
    truckGroup.add(windshield);
    const win = new THREE.Mesh(
      softBox(1.6, 0.6, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x1E293B })
    );
    win.position.set(-0.2, 1.0, 0.72);
    truckGroup.add(win);
    const logoBurger = new THREE.Mesh(
      softBall(0.28, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xEF4444 })
    );
    logoBurger.scale.set(1, 0.6, 1);
    logoBurger.position.set(-0.2, 1.0, 0.76);
    truckGroup.add(logoBurger);

    const truckWheels = [];
    const wheelGeo = softRound(0.3, 0.3, 0.22, 14);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1E293B, roughness: 0.8 });
    [[-1.0, 0.7], [1.2, 0.7], [-1.0, -0.7], [1.2, -0.7]].forEach(([wx, wz]) => {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.rotation.x = Math.PI / 2;
      w.position.set(wx, 0.3, wz);
      truckGroup.add(w);
      truckWheels.push(w);
    });

    const roadZ = -gridHeight / 2 - 2.8;
    truckGroup.position.set(-16, 0, roadZ + 0.3);
    envGroup.add(truckGroup);

    // 3. Cute Red Scooter in Opposite Lane
    const scooterGroup = new THREE.Group();
    const scootBody = new THREE.Mesh(
      softBox(1.1, 0.5, 0.4),
      new THREE.MeshStandardMaterial({ color: 0xEF4444, roughness: 0.3 })
    );
    scootBody.position.y = 0.45;
    scooterGroup.add(scootBody);
    const scootHead = new THREE.Mesh(
      softRound(0.04, 0.04, 0.6, 8),
      new THREE.MeshStandardMaterial({ color: 0x94A3B8 })
    );
    scootHead.position.set(-0.4, 0.7, 0);
    scooterGroup.add(scootHead);
    const scootWheels = [];
    [-0.4, 0.4].forEach(sx => {
      const sw = new THREE.Mesh(softRound(0.18, 0.18, 0.12, 12), wheelMat);
      sw.rotation.x = Math.PI / 2;
      sw.position.set(sx, 0.18, 0);
      scooterGroup.add(sw);
      scootWheels.push(sw);
    });
    scooterGroup.position.set(16, 0, roadZ - 0.5);
    scooterGroup.rotation.y = Math.PI;
    envGroup.add(scooterGroup);

    // 4. Stylized Low-Poly Cartoon Trees that Sway in Wind
    const trees = [];
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350F, roughness: 0.8 });
    const leafMat1 = new THREE.MeshStandardMaterial({ color: 0x22C55E, roughness: 0.6 });
    const leafMat2 = new THREE.MeshStandardMaterial({ color: 0x16A34A, roughness: 0.6 });

    const treePositions = [
      [-gridWidth / 2 - 2.6, roadZ + 1.2],
      [-gridWidth / 2 - 3.4, 1.2],
      [-gridWidth / 2 - 2.8, 3.8],
      [gridWidth / 2 + 2.6, roadZ + 1.2],
      [gridWidth / 2 + 3.4, 1.2],
      [gridWidth / 2 + 2.8, 3.8]
    ];

    treePositions.forEach(([tx, tz], tIdx) => {
      const treeGroup = new THREE.Group();
      const trunk = new THREE.Mesh(softRound(0.18, 0.24, 1.2, 8), trunkMat);
      trunk.position.y = 0.6;
      treeGroup.add(trunk);
      const canopy1 = new THREE.Mesh(softBall(0.9, 10, 8), leafMat1);
      canopy1.position.y = 1.6;
      treeGroup.add(canopy1);
      const canopy2 = new THREE.Mesh(softBall(0.7, 10, 8), leafMat2);
      canopy2.position.set(0.1, 2.2, 0);
      treeGroup.add(canopy2);

      treeGroup.position.set(tx, 0, tz);
      envGroup.add(treeGroup);
      trees.push({ group: treeGroup, phase: tIdx * 1.3 });
    });

    // 5. Puffy Cartoon Clouds Drifting in Sky
    const clouds = [];
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 0.3, transparent: true, opacity: 0.92 });
    for (let c = 0; c < 5; c++) {
      const cloudGroup = new THREE.Group();
      for (let p = 0; p < 4; p++) {
        const puff = new THREE.Mesh(softBall(0.7 + (p % 2) * 0.3, 10, 8), cloudMat);
        puff.position.set((p - 1.5) * 0.7, Math.sin(p) * 0.2, 0);
        cloudGroup.add(puff);
      }
      const cy = 6.2 + (c % 2) * 1.4;
      const cz = -6 - c * 2.5;
      cloudGroup.position.set(-18 + c * 8.5, cy, cz);
      envGroup.add(cloudGroup);
      clouds.push({ group: cloudGroup, baseOffset: c * 8.5, y: cy, z: cz });
    }

    // 6. Outdoor Cafe Dining Tables with Checkered Cloths & Parasols
    [[-gridWidth / 2 - 1.8, -0.6], [gridWidth / 2 + 1.8, -0.6]].forEach(([cx, cz]) => {
      const table = new THREE.Mesh(softRound(0.55, 0.55, 0.6, 14), new THREE.MeshStandardMaterial({ color: 0xFFFFFF }));
      table.position.set(cx, 0.3, cz);
      envGroup.add(table);
      const cloth = new THREE.Mesh(softRound(0.58, 0.58, 0.05, 14), new THREE.MeshStandardMaterial({ color: 0xEF4444 }));
      cloth.position.set(cx, 0.62, cz);
      envGroup.add(cloth);
      const pole = new THREE.Mesh(softRound(0.02, 0.02, 2.0, 8), new THREE.MeshStandardMaterial({ color: 0x475569 }));
      pole.position.set(cx, 1.0, cz);
      envGroup.add(pole);
      const parasol = new THREE.Mesh(new THREE.ConeGeometry(1.1, 0.45, 16), new THREE.MeshStandardMaterial({ color: 0xF59E0B, roughness: 0.4 }));
      parasol.position.set(cx, 2.0, cz);
      envGroup.add(parasol);
    });

    // 7. Hopping Cartoon Birds / Pigeons on Sidewalk
    const birds = [];
    const birdMat = new THREE.MeshStandardMaterial({ color: 0x64748B });
    [[-2.5, gridHeight / 2 + 1.2], [2.2, gridHeight / 2 + 1.4]].forEach(([bx, bz], bIdx) => {
      const birdGroup = new THREE.Group();
      const bBody = new THREE.Mesh(softBall(0.12, 8, 6), birdMat);
      bBody.scale.set(1, 0.8, 1.4);
      birdGroup.add(bBody);
      const bHead = new THREE.Mesh(softBall(0.08, 8, 6), birdMat);
      bHead.position.set(0, 0.1, 0.12);
      birdGroup.add(bHead);
      birdGroup.position.set(bx, 0.1, bz);
      envGroup.add(birdGroup);
      birds.push({ group: birdGroup, phase: bIdx * 2.5 });
    });

    updatables.push((delta, time) => {
      const truckX = ((time * 2.6) % 38) - 19;
      truckGroup.position.x = truckX;
      truckWheels.forEach(w => { w.rotation.z -= delta * 8; });

      const scootX = 19 - ((time * 3.8) % 38);
      scooterGroup.position.x = scootX;
      scootWheels.forEach(sw => { sw.rotation.z += delta * 12; });

      trees.forEach(t => {
        t.group.rotation.z = Math.sin(time * 1.5 + t.phase) * 0.04;
      });

      clouds.forEach(cl => {
        cl.group.position.x = ((time * 0.4 + cl.baseOffset + 20) % 40) - 20;
      });

      birds.forEach(b => {
        b.group.position.y = 0.1 + Math.abs(Math.sin(time * 5 + b.phase)) * 0.06;
        b.group.rotation.x = Math.sin(time * 5 + b.phase) * 0.18;
      });
    });
  }

  return {
    group: envGroup,
    update: (delta, time) => {
      updatables.forEach(fn => fn(delta, time));
    }
  };
}

/**
 * Chef Soft Contact Shadow on Floor (Overcooked Style)
 */
export function createChefFloorShadow() {
  const geo = new THREE.CircleGeometry(0.36, 20);
  const mat = new THREE.MeshBasicMaterial({
    color: 0x000000,
    opacity: 0.28,
    transparent: true,
    depthWrite: false
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.015;
  return mesh;
}

/**
 * Animated Glowing Selection Ring for Active Chef in Solo Mode
 */
export function createActiveChefRing() {
  const ringGeo = new THREE.RingGeometry(0.42, 0.52, 32);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xF59E0B,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.85
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.02;
  return ring;
}

// Helper for canvas rounded rectangles
function drawRoundRect(ctx, x, y, width, height, radius) {
  if (typeof ctx.roundRect === 'function') {
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
    return;
  }
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

/**
 * Floating Overcooked-style Cooking & Chopping Progress Indicator
 * Renders a circular ingredient bubble above and a filling progress capsule bar below
 */
export function createStationProgressGauge() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 140;
  const ctx = canvas.getContext('2d');

  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;

  const mat = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
    depthWrite: false
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.2, 0.65, 1.0);
  sprite.position.set(0, 1.62, 0);
  sprite.renderOrder = 999;
  sprite.visible = false;

  const update = ({ progress = 0, status = 'cooking', icon = '🥩' }) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 1. TOP CIRCULAR BADGE BUBBLE (Overcooked Style)
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 3;

    ctx.beginPath();
    ctx.arc(128, 42, 32, 0, Math.PI * 2);
    // Outer border color
    if (status === 'burning') {
      ctx.fillStyle = '#EF4444';
    } else if (status === 'cooked') {
      ctx.fillStyle = '#10B981';
    } else {
      ctx.fillStyle = '#FFFFFF';
    }
    ctx.fill();

    // Inner White Disk
    ctx.shadowColor = 'transparent';
    ctx.beginPath();
    ctx.arc(128, 42, 28, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = status === 'burning' ? '#DC2626' : (status === 'cooked' ? '#059669' : '#CBD5E1');
    ctx.stroke();

    // Icon in bubble (Emoji / Symbol)
    ctx.font = '34px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(icon, 128, 44);
    ctx.restore();

    // 2. BOTTOM HORIZONTAL PROGRESS BAR (Capsule Pill)
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 2;

    // White Pill Border
    drawRoundRect(ctx, 36, 88, 184, 28, 14);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#CBD5E1';
    ctx.stroke();

    // Inner Dark Track
    ctx.shadowColor = 'transparent';
    drawRoundRect(ctx, 40, 92, 176, 20, 10);
    ctx.fillStyle = '#0F172A';
    ctx.fill();

    // Filled Progress Bar
    const ratio = Math.max(0, Math.min(1, progress));
    const fillWidth = Math.round(ratio * 176);

    if (fillWidth > 6) {
      drawRoundRect(ctx, 40, 92, fillWidth, 20, 10);
      const grad = ctx.createLinearGradient(40, 92, 40, 112);

      if (status === 'burning') {
        grad.addColorStop(0, '#F87171');
        grad.addColorStop(1, '#DC2626');
      } else if (status === 'cooked') {
        grad.addColorStop(0, '#34D399');
        grad.addColorStop(1, '#059669');
      } else if (status === 'chopping') {
        grad.addColorStop(0, '#60A5FA');
        grad.addColorStop(1, '#2563EB');
      } else {
        // Cooking in progress (Vibrant Overcooked Green)
        grad.addColorStop(0, '#86EFAC');
        grad.addColorStop(0.3, '#22C55E');
        grad.addColorStop(1, '#15803D');
      }

      ctx.fillStyle = grad;
      ctx.fill();

      // Top glossy highlight reflection
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.fillRect(44, 94, Math.max(0, fillWidth - 8), 3);
    }

    ctx.restore();

    texture.needsUpdate = true;
  };

  sprite.userData = { canvas, ctx, texture, update };
  return sprite;
}

/**
 * Individual Kitchen Station Counter (1x1 unit)
 */
export function createCounterMesh(type, options = {}) {
  const group = new THREE.Group();
  group.userData = { type, ...options };

  // 1. Counter Body with Cartoon Beveled Panels
  const bodyGeo = softBox(0.92, 0.82, 0.92);
  let bodyColor = options.isPassCounter ? 0xF59E0B : KITCHEN_COLORS.counterWood;
  if (type === 'stove') bodyColor = 0x1E293B;
  if (type === 'serving') bodyColor = 0x059669;
  if (type === 'trash') bodyColor = 0x475569;

  const bodyMat = new THREE.MeshStandardMaterial({
    color: bodyColor,
    roughness: 0.45,
    metalness: type === 'stove' ? 0.35 : 0.1
  });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.position.y = 0.41;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // A recessed foot, so counters stand on the floor instead of growing out of it
  const foot = new THREE.Mesh(softBox(0.86, 0.1, 0.86), new THREE.MeshStandardMaterial({ color: 0x3B2A20, roughness: 0.8 }));
  foot.position.y = 0.05;
  body.position.y = 0.45;
  body.scale.y = 0.9;
  group.add(foot);

  // Two doors below the drawer
  if (!options.isPassCounter && !['stove', 'trash', 'serving'].includes(type)) {
    for (const x of [-0.185, 0.185]) {
      const door = new THREE.Mesh(softBox(0.345, 0.3, 0.04), new THREE.MeshStandardMaterial({ color: 0xDCC3A2, roughness: 0.6 }));
      door.position.set(x, 0.29, 0.46);
      group.add(door);
      const knob = new THREE.Mesh(softBall(0.02, 14, 10), new THREE.MeshStandardMaterial({ color: 0xD9A441, metalness: 0.7, roughness: 0.3 }));
      knob.position.set(x * 0.35, 0.37, 0.492);
      group.add(knob);
    }
  }

  // Decorative Cabinet Handles / Drawer Face
  if (!options.isPassCounter && type !== 'stove' && type !== 'trash') {
    const drawerFace = new THREE.Mesh(
      softBox(0.715, 0.2, 0.04),
      new THREE.MeshStandardMaterial({ color: 0xD4B996, roughness: 0.5 })
    );
    drawerFace.position.set(0, 0.61, 0.46);
    group.add(drawerFace);

    const handle = new THREE.Mesh(
      softRound(0.018, 0.018, 0.24, 8),
      new THREE.MeshStandardMaterial({ color: 0xD97706, metalness: 0.8, roughness: 0.2 })
    );
    handle.rotation.z = Math.PI / 2;
    handle.position.set(0, 0.61, 0.495);
    group.add(handle);
  }

  // 2. Counter Top Slab (Polished Ceramic / Stainless Steel)
  const topGeo = softBox(0.98, 0.09, 0.98);
  const topMat = new THREE.MeshStandardMaterial({
    color: type === 'stove' ? 0x0F172A : (options.isPassCounter ? 0xFEF3C7 : KITCHEN_COLORS.counterTop),
    roughness: 0.25,
    metalness: type === 'stove' ? 0.45 : 0.12
  });
  const top = new THREE.Mesh(topGeo, topMat);
  top.position.y = 0.865;
  top.castShadow = true;
  top.receiveShadow = true;
  group.add(top);

  // 3. Station-Specific Attachments & Visuals
  if (type.startsWith('crate_')) {
    // Ingredient Crate with Open Slats and floating label
    const ingType = type.replace('crate_', '');
    const slat = new THREE.MeshStandardMaterial({ color: 0xB98A5C, roughness: 0.8 });
    for (let side = 0; side < 4; side++) for (const y of [0.95, 1.05]) {
      const board = new THREE.Mesh(softBox(0.8, 0.08, 0.045), slat);
      board.position.set(Math.sin(side * Math.PI / 2) * 0.38, y, Math.cos(side * Math.PI / 2) * 0.38);
      board.rotation.y = side * Math.PI / 2;
      board.castShadow = true;
      group.add(board);
    }

    // Decorative Ingredient inside crate
    const displayIng = createIngredientMesh(ingType);
    displayIng.position.set(0, 1.08, 0);
    displayIng.scale.set(1.15, 1.15, 1.15);
    group.add(displayIng);
  } else if (type === 'cutting_board') {
    // Wooden Cutting Board
    const boardGeo = softBox(0.72, 0.05, 0.58);
    const boardMat = new THREE.MeshStandardMaterial({
      color: KITCHEN_COLORS.boardWood,
      roughness: 0.6
    });
    const board = new THREE.Mesh(boardGeo, boardMat);
    board.position.set(0, 0.92, 0);
    board.castShadow = true;
    group.add(board);

    // Animated Chopping Chef Knife
    const knifeGroup = new THREE.Group();
    const bladeGeo = softBox(0.04, 0.12, 0.38);
    const bladeMat = new THREE.MeshStandardMaterial({ color: 0xE2E8F0, metalness: 0.8, roughness: 0.2 });
    const blade = new THREE.Mesh(bladeGeo, bladeMat);
    blade.position.y = 0.06;
    knifeGroup.add(blade);

    const handleGeo = softRound(0.03, 0.03, 0.14, 8);
    const handleMat = new THREE.MeshStandardMaterial({ color: 0x451A03 });
    const handle = new THREE.Mesh(handleGeo, handleMat);
    handle.rotation.x = Math.PI / 2;
    handle.position.set(0, 0.08, -0.22);
    knifeGroup.add(handle);

    knifeGroup.position.set(0.24, 0.95, 0);
    knifeGroup.rotation.y = 0.15;
    group.add(knifeGroup);
    group.userData.knifeMesh = knifeGroup;

    // Floating Overcooked-style chopping progress gauge
    const gaugeSprite = createStationProgressGauge();
    group.add(gaugeSprite);
    group.userData.gaugeSprite = gaugeSprite;
  } else if (type === 'stove') {
    // Induction Burner Ring
    const burnerGeo = new THREE.RingGeometry(0.12, 0.32, 24);
    const burnerMat = new THREE.MeshBasicMaterial({ color: KITCHEN_COLORS.stoveGlow, side: THREE.DoubleSide });
    const burner = new THREE.Mesh(burnerGeo, burnerMat);
    burner.rotation.x = -Math.PI / 2;
    burner.position.y = 0.905;
    group.add(burner);
    group.userData.burnerGlow = burner;

    // Frying Pan
    const panGroup = new THREE.Group();
    const panBaseGeo = softRound(0.34, 0.30, 0.08, 20);
    const panMat = new THREE.MeshStandardMaterial({ color: KITCHEN_COLORS.panMetal, metalness: 0.7, roughness: 0.3 });
    const panBase = new THREE.Mesh(panBaseGeo, panMat);
    panBase.position.y = 0.04;
    panGroup.add(panBase);

    // Pan Handle
    const panHandleGeo = softRound(0.03, 0.03, 0.38, 8);
    const panHandle = new THREE.Mesh(panHandleGeo, panMat);
    panHandle.rotation.x = Math.PI / 2;
    panHandle.position.set(0, 0.06, 0.42);
    panGroup.add(panHandle);

    panGroup.position.set(0, 0.91, 0);
    group.add(panGroup);
    group.userData.panMesh = panGroup;

    // Floating Overcooked-style cooking progress gauge
    const gaugeSprite = createStationProgressGauge();
    group.add(gaugeSprite);
    group.userData.gaugeSprite = gaugeSprite;
  } else if (type === 'serving') {
    // Conveyor Hatch & Service Bell
    const hatchGeo = softBox(0.85, 0.04, 0.85);
    const hatchMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.4 });
    const hatch = new THREE.Mesh(hatchGeo, hatchMat);
    hatch.position.y = 0.92;
    group.add(hatch);

    // Service Bell 🛎️
    const bellGroup = new THREE.Group();
    const bellBase = new THREE.Mesh(softRound(0.1, 0.12, 0.03, 14), new THREE.MeshStandardMaterial({ color: 0xD97706, metalness: 0.8 }));
    const bellDome = new THREE.Mesh(softBall(0.08, 12, 8), new THREE.MeshStandardMaterial({ color: 0xFBBF24, metalness: 0.9, roughness: 0.2 }));
    bellDome.position.y = 0.05;
    bellGroup.add(bellBase);
    bellGroup.add(bellDome);
    bellGroup.position.set(0.32, 0.93, 0.32);
    group.add(bellGroup);
  } else if (type === 'trash') {
    // Kitchen Bin Pedal & Top Hatch
    const lidGeo = softRound(0.38, 0.38, 0.06, 16);
    const lidMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6 });
    const lid = new THREE.Mesh(lidGeo, lidMat);
    lid.position.y = 0.93;
    group.add(lid);
  } else if (type === 'plate_dispenser') {
    // Stack of 3 clean white plates
    for (let i = 0; i < 3; i++) {
      const p = createIngredientMesh('plate');
      p.position.set(0, 0.92 + i * 0.04, 0);
      group.add(p);
    }
  }

  // 3D Station Floating Progress Gauge (for Chopping / Cooking / Burning)
  const gaugeGroup = new THREE.Group();
  gaugeGroup.visible = false;
  gaugeGroup.position.set(0, 1.45, 0);

  // Background bar
  const gaugeBgGeo = softBox(0.72, 0.12, 0.06);
  const gaugeBg = new THREE.Mesh(gaugeBgGeo, new THREE.MeshBasicMaterial({ color: 0x1E293B }));
  gaugeGroup.add(gaugeBg);

  // Fill bar
  const gaugeFillGeo = softBox(0.68, 0.08, 0.07);
  const gaugeFillMat = new THREE.MeshBasicMaterial({ color: 0x22C55E });
  const gaugeFill = new THREE.Mesh(gaugeFillGeo, gaugeFillMat);
  gaugeFill.position.z = 0.01;
  gaugeGroup.add(gaugeFill);

  group.add(gaugeGroup);
  group.userData.gauge = gaugeGroup;
  group.userData.gaugeFill = gaugeFill;
  group.userData.gaugeFillMat = gaugeFillMat;

  return group;
}

// A hand-shaped patty: uneven edge, softly lumpy top
function pattyShape(radius, height) {
  const geo = new THREE.SphereGeometry(1, 28, 14);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const a = Math.atan2(z, x);
    const wobble = 1 + 0.035 * Math.sin(a * 5 + 1) + 0.025 * Math.sin(a * 9);
    const lump = 1 + 0.12 * Math.sin(x * 9) * Math.sin(z * 8 + 1);
    p.setXYZ(i, x * radius * wobble, Math.sign(y) * Math.abs(y) ** 0.45 * height * 0.5 * lump, z * radius * wobble);
  }
  geo.computeVertexNormals();
  return geo;
}

function lettuceLeaf(radius, color) {
  const geo = new THREE.SphereGeometry(radius, 22, 8, 0, Math.PI * 1.1, 0, Math.PI * 0.5);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const edge = 1 - p.getY(i) / radius; // more frill towards the rim
    const a = Math.atan2(p.getZ(i), p.getX(i));
    const frill = 1 + edge * edge * 0.13 * Math.sin(a * 13);
    p.setXYZ(i, p.getX(i) * frill, p.getY(i) + edge * edge * 0.022 * Math.cos(a * 11), p.getZ(i) * frill);
  }
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.62, side: THREE.DoubleSide }));
}

function tomatoSlice() {
  const slice = new THREE.Group();
  const skin = new THREE.Mesh(softRound(0.105, 0.105, 0.03, 26), new THREE.MeshStandardMaterial({ color: 0xDC2626, roughness: 0.3 }));
  skin.castShadow = true;
  slice.add(skin);
  const flesh = new THREE.Mesh(new THREE.CircleGeometry(0.088, 26), new THREE.MeshStandardMaterial({ color: 0xF4664F, roughness: 0.25 }));
  flesh.rotation.x = -Math.PI / 2;
  flesh.position.y = 0.0156;
  slice.add(flesh);
  const pulp = new THREE.MeshStandardMaterial({ color: 0xF7A072, roughness: 0.3 });
  for (let i = 0; i < 4; i++) {
    const pocket = new THREE.Mesh(new THREE.CircleGeometry(0.025, 14), pulp);
    pocket.rotation.x = -Math.PI / 2;
    pocket.position.set(Math.cos(i * 1.57) * 0.046, 0.0162, Math.sin(i * 1.57) * 0.046);
    slice.add(pocket);
  }
  return slice;
}

function bun(radius) {
  const crust = new THREE.MeshStandardMaterial({ color: 0xDE8F35, roughness: 0.42 });
  const crumb = new THREE.MeshStandardMaterial({ color: 0xF8DFB0, roughness: 0.85 });
  const bottom = new THREE.Group();
  const base = new THREE.Mesh(softRound(radius, radius * 0.95, 0.045, 28), crust);
  base.castShadow = true;
  const cut = new THREE.Mesh(new THREE.CircleGeometry(radius * 0.9, 28), crumb);
  cut.rotation.x = -Math.PI / 2;
  cut.position.y = 0.0235;
  bottom.add(base, cut);
  const top = new THREE.Group();
  const dome = new THREE.Mesh(new THREE.LatheGeometry([[0.001, 0], [0.92, 0], [1.02, 0.07], [1.05, 0.2], [0.98, 0.42], [0.78, 0.63], [0.45, 0.76], [0.001, 0.8]].map(([x, y]) => new THREE.Vector2(x * radius, y * radius)), 32), crust);
  dome.castShadow = true;
  top.add(dome);
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4; const out = Math.sqrt((i + 0.5) / 13) * 0.68;
    const seed = new THREE.Mesh(softBall(0.0115, 8, 6), new THREE.MeshStandardMaterial({ color: KITCHEN_COLORS.bunSesame, roughness: 0.6 }));
    seed.position.set(Math.cos(a) * out * radius, radius * (0.8 - out * out * 0.42) + 0.001, Math.sin(a) * out * radius);
    seed.scale.set(1, 0.6, 1.5);
    seed.rotation.y = a;
    top.add(seed);
  }
  return { bottom, top };
}

/**
 * 3D Ingredient Meshes
 */
export function createIngredientMesh(type) {
  const group = new THREE.Group();
  group.userData = { ingredientType: type };

  switch (type) {
    case 'tomato': {
      // Red shiny round tomato
      const tGeo = softBall(0.16, 14, 12);
      const tMat = new THREE.MeshStandardMaterial({ color: KITCHEN_COLORS.tomatoRed, roughness: 0.3, metalness: 0.1 });
      const tomato = new THREE.Mesh(tGeo, tMat);
      tomato.castShadow = true;
      group.add(tomato);

      // Green leafy calyx star on top
      const stemMat = new THREE.MeshStandardMaterial({ color: KITCHEN_COLORS.tomatoLeaf, roughness: 0.5 });
      for (let i = 0; i < 5; i++) {
        const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.1, 4), stemMat);
        const a = (i / 5) * Math.PI * 2;
        leaf.rotation.x = Math.PI / 2;
        leaf.rotation.z = -a;
        leaf.position.set(Math.cos(a) * 0.06, 0.14, Math.sin(a) * 0.06);
        group.add(leaf);
      }
      break;
    }

    case 'tomato_chopped': {
      for (let i = 0; i < 3; i++) {
        const slice = tomatoSlice();
        slice.position.set(Math.cos(i * 2.1) * 0.085, 0.03 + i * 0.012, Math.sin(i * 2.1) * 0.085);
        slice.rotation.set((i - 1) * 0.12, i, 0.1);
        group.add(slice);
      }
      break;
    }

    case 'lettuce': {
      const core = new THREE.Mesh(softBall(0.13, 20, 14), new THREE.MeshStandardMaterial({ color: 0xBEEA9B, roughness: 0.7 }));
      group.add(core);
      for (let i = 0; i < 9; i++) {
        const leaf = lettuceLeaf(0.19, i % 2 ? KITCHEN_COLORS.lettuceGreen : 0x2FAE57);
        leaf.rotation.set(0.35 + (i % 3) * 0.42, i * 2.4, 0, 'YXZ');
        leaf.position.y = -0.03;
        leaf.castShadow = true;
        group.add(leaf);
      }
      break;
    }

    case 'lettuce_chopped': {
      for (let i = 0; i < 6; i++) {
        const leaf = lettuceLeaf(0.13, i % 2 ? 0x86EFAC : 0x4FC46C);
        leaf.scale.y = 0.35;
        leaf.position.set(Math.cos(i * 1.05) * 0.09, 0.012 + (i % 2) * 0.014, Math.sin(i * 1.05) * 0.09);
        leaf.rotation.y = i * 1.7;
        group.add(leaf);
      }
      break;
    }

    case 'meat': {
      // Raw beef patty
      const mMat = new THREE.MeshStandardMaterial({ color: KITCHEN_COLORS.meatRaw, roughness: 0.7 });
      const patty = new THREE.Mesh(pattyShape(0.18, 0.08), mMat);
      patty.castShadow = true;
      group.add(patty);
      break;
    }

    case 'meat_chopped': {
      // Prepared raw patty ready for stove
      const mMat = new THREE.MeshStandardMaterial({ color: 0xDC2626, roughness: 0.5 });
      const patty = new THREE.Mesh(pattyShape(0.19, 0.06), mMat);
      patty.castShadow = true;
      group.add(patty);
      break;
    }

    case 'meat_cooked': {
      // Sizzled cooked brown patty
      const cMat = new THREE.MeshStandardMaterial({ color: KITCHEN_COLORS.meatCooked, roughness: 0.4 });
      const patty = new THREE.Mesh(pattyShape(0.19, 0.06), cMat);
      patty.castShadow = true;
      group.add(patty);

      // Grill mark lines
      const grillMat = new THREE.MeshBasicMaterial({ color: 0x3E1C07 });
      for (let g = -1; g <= 1; g++) {
        const line = new THREE.Mesh(softBox(0.02, 0.005, 0.28), grillMat);
        line.position.set(g * 0.08, 0.035, 0);
        line.rotation.y = 0.3;
        group.add(line);
      }
      break;
    }

    case 'meat_burned': {
      // Charred carbon black patty
      const bMat = new THREE.MeshStandardMaterial({ color: KITCHEN_COLORS.meatBurned, roughness: 0.9 });
      const patty = new THREE.Mesh(pattyShape(0.18, 0.06), bMat);
      group.add(patty);
      break;
    }

    case 'bun': {
      const parts = bun(0.2);
      parts.top.position.y = 0.055;
      group.add(parts.bottom, parts.top);
      break;
    }

    case 'cheese': {
      // A wedge with holes, like in a picture book
      const shape = new THREE.Shape([[-0.13, -0.09], [0.13, 0], [-0.13, 0.09]].map(([x, y]) => new THREE.Vector2(x, y)));
      const wedge = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.09, bevelEnabled: true, bevelSize: 0.014, bevelThickness: 0.014, bevelSegments: 3 }), new THREE.MeshStandardMaterial({ color: KITCHEN_COLORS.cheeseYellow, roughness: 0.5 }));
      wedge.rotation.x = -Math.PI / 2;
      wedge.position.y = -0.03;
      wedge.castShadow = true;
      group.add(wedge);
      const holeMat = new THREE.MeshStandardMaterial({ color: 0xD9930D, roughness: 0.8 });
      for (const [x, y, z, size] of [[-0.05, 0.076, 0.01, 0.026], [0.03, 0.076, -0.01, 0.017], [-0.09, 0.076, -0.045, 0.014], [-0.144, 0.02, 0.03, 0.022], [-0.144, 0.045, -0.04, 0.014]]) {
        const hole = new THREE.Mesh(softBall(size, 14, 10), holeMat);
        hole.position.set(x, y, z);
        hole.scale[y > 0.07 ? 'y' : 'x'] = 0.12;
        group.add(hole);
      }
      break;
    }

    case 'cheese_chopped': {
      // A slice whose corners sag over what is below
      const geo = new THREE.BoxGeometry(0.32, 0.014, 0.32, 10, 1, 10);
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - Math.max(0, Math.hypot(p.getX(i), p.getZ(i)) - 0.15) * 0.8);
      geo.computeVertexNormals();
      const slice = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xFDB022, roughness: 0.4 }));
      slice.rotation.y = 0.2;
      slice.castShadow = true;
      group.add(slice);
      break;
    }

    case 'plate': {
      // Ceramic white dish plate with beveled rim
      const pMat = new THREE.MeshStandardMaterial({ color: KITCHEN_COLORS.plateWhite, roughness: 0.2, metalness: 0.1 });
      const base = new THREE.Mesh(softRound(0.24, 0.20, 0.03, 18), pMat);
      base.castShadow = true;
      group.add(base);

      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.018, 12, 36), pMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.02;
      group.add(rim);
      break;
    }

    default: {
      const fallback = new THREE.Mesh(
        softBall(0.12, 10, 10),
        new THREE.MeshStandardMaterial({ color: 0xE2E8F0 })
      );
      group.add(fallback);
      break;
    }
  }

  return group;
}

/**
 * Create Assembled Dish Platter (Burger, Salad, Cheeseburger)
 */
export function createAssembledDishMesh(recipeId, ingredients = []) {
  const dishGroup = new THREE.Group();
  dishGroup.userData = { recipeId, isDish: true, ingredients };

  // Always sits on a ceramic plate
  const plate = createIngredientMesh('plate');
  dishGroup.add(plate);

  if (recipeId === 'salad') {
    // Bed of chopped lettuce + chopped tomato wedges on plate
    const lettuce = createIngredientMesh('lettuce_chopped');
    lettuce.position.y = 0.04;
    dishGroup.add(lettuce);

    const tomato = createIngredientMesh('tomato_chopped');
    tomato.position.set(0, 0.08, 0);
    dishGroup.add(tomato);
  } else if (recipeId === 'burger') {
    // Bottom Bun + Cooked Patty + Top Bun
    const { bottom: bunBottom, top: bunTop } = bun(0.19);
    bunBottom.position.y = 0.035;
    dishGroup.add(bunBottom);

    const meat = createIngredientMesh('meat_cooked');
    meat.position.y = 0.08;
    dishGroup.add(meat);

    bunTop.position.y = 0.13;
    dishGroup.add(bunTop);
  } else if (recipeId === 'cheeseburger') {
    // Bun + Cooked Patty + Melted Cheese Slice + Top Bun
    const { bottom: bunBottom, top: bunTop } = bun(0.19);
    bunBottom.position.y = 0.035;
    dishGroup.add(bunBottom);

    const meat = createIngredientMesh('meat_cooked');
    meat.position.y = 0.08;
    dishGroup.add(meat);

    const cheese = createIngredientMesh('cheese_chopped');
    cheese.position.y = 0.12;
    dishGroup.add(cheese);

    const hasTomato = Array.isArray(ingredients) && (ingredients.includes('tomato') || ingredients.includes('tomato_chopped'));
    if (hasTomato) {
      const tomato = createIngredientMesh('tomato_chopped');
      tomato.position.set(0, 0.15, 0);
      dishGroup.add(tomato);
    }

    bunTop.position.y = hasTomato ? 0.19 : 0.16;
    dishGroup.add(bunTop);
  } else {
    // Partial dish: render each placed ingredient so far (e.g. Bun only, Bun+Cheese, Patty only)
    const ings = Array.isArray(ingredients) ? ingredients : [];
    let currentY = 0.035;
    ings.forEach(ing => {
      const ingMesh = createIngredientMesh(ing);
      ingMesh.position.y = currentY;
      ingMesh.scale.set(0.92, 0.92, 0.92);
      dishGroup.add(ingMesh);
      currentY += 0.045;
    });
  }

  return dishGroup;
}
