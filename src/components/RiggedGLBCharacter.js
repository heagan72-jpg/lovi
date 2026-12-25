import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { buildChibiCharacter } from './CartoonCharacter3D';

// In-memory cache for loaded GLTF results to prevent duplicate network downloads and parsing
const gltfCache = new Map();
const gltfLoader = new GLTFLoader();

/**
 * Loads a .glb or .gltf file from a URL or object URL with caching
 */
export function loadGLTFAsset(url) {
  if (gltfCache.has(url)) {
    return Promise.resolve(gltfCache.get(url));
  }
  return new Promise((resolve, reject) => {
    gltfLoader.load(
      url,
      (gltf) => {
        gltfCache.set(url, gltf);
        resolve(gltf);
      },
      undefined,
      (error) => {
        console.warn(`[RiggedGLBCharacter] Could not load model from "${url}":`, error);
        reject(error);
      }
    );
  });
}

/**
 * Configures a loaded GLTF into a fully rigged, shadow-casting, animated, and blinking character group.
 */
export function setupRiggedCharacter(gltf, options = {}) {
  const {
    targetHeight = 1.75, // Standard human height in Three.js world units
    initialAnimation = 'idle',
    skinTint = null,
  } = options;

  // Clone using SkeletonUtils so skinned meshes and bone hierarchies are cloned properly
  const root = new THREE.Group();
  const character = SkeletonUtils.clone(gltf.scene);

  // 1. Calculate Bounding Box and scale/align so feet are at Y = 0
  const bbox = new THREE.Box3().setFromObject(character);
  const size = new THREE.Vector3();
  bbox.getSize(size);

  const rawHeight = size.y || 1.8;
  const scale = rawHeight > 0.01 ? targetHeight / rawHeight : 1.0;
  character.scale.set(scale, scale, scale);

  // Recalculate after scaling to anchor precisely at floor level
  const scaledBbox = new THREE.Box3().setFromObject(character);
  character.position.y = -scaledBbox.min.y;
  character.position.x = -(scaledBbox.min.x + scaledBbox.max.x) / 2;
  character.position.z = -(scaledBbox.min.z + scaledBbox.max.z) / 2;

  root.add(character);

  // 2. Discover Morph Targets (Facial Blendshapes) and configure shadow casting
  const blinkTargets = [];
  let headBoneOrMesh = null;

  character.traverse((obj) => {
    if (obj.isMesh || obj.isSkinnedMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;

      // Enhance material for warm studio lighting
      if (obj.material) {
        if (Array.isArray(obj.material)) {
          obj.material.forEach((mat) => {
            mat.roughness = Math.min(Math.max(mat.roughness ?? 0.6, 0.4), 0.85);
          });
        } else {
          obj.material.roughness = Math.min(Math.max(obj.material.roughness ?? 0.6, 0.4), 0.85);
        }
      }

      // Check for morph target blendshapes (e.g. eyeBlinkLeft, eyeBlinkRight, blink)
      if (obj.morphTargetDictionary && obj.morphTargetInfluences) {
        const dict = obj.morphTargetDictionary;
        const blinkKeys = Object.keys(dict).filter((key) => {
          const lower = key.toLowerCase();
          return (
            lower.includes('blink') ||
            lower.includes('eye_closed') ||
            lower.includes('eyesclosed') ||
            lower === 'eyes_blink'
          );
        });

        blinkKeys.forEach((key) => {
          blinkTargets.push({
            mesh: obj,
            index: dict[key],
          });
        });
      }
    }

    // Identify head bone or head group for name sprites and camera focus
    if (!headBoneOrMesh) {
      const lowerName = (obj.name || '').toLowerCase();
      if (lowerName.includes('head') || lowerName.includes('neck')) {
        headBoneOrMesh = obj;
      }
    }
  });

  // 3. Setup AnimationMixer & Actions
  const mixer = new THREE.AnimationMixer(character);
  const actions = {};
  let currentAction = null;

  if (gltf.animations && gltf.animations.length > 0) {
    gltf.animations.forEach((clip) => {
      const name = clip.name.toLowerCase();
      const action = mixer.clipAction(clip);
      actions[name] = action;

      // Map common synonyms to standard states
      if (name.includes('idle')) actions['idle'] = action;
      if (name.includes('walk') || name.includes('walking')) actions['walk'] = action;
      if (name.includes('run') || name.includes('sprint')) actions['run'] = action;
      if (name.includes('sit') || name.includes('sitting')) actions['sit'] = action;
      if (name.includes('wave') || name.includes('waving')) actions['wave'] = action;
      if (name.includes('sleep') || name.includes('lay')) actions['sleep'] = action;
    });

    // Start with idle or the first available animation
    const startingClip =
      actions[initialAnimation] ||
      actions['idle'] ||
      Object.values(actions)[0];

    if (startingClip) {
      startingClip.play();
      currentAction = startingClip;
    }
  }

  // Crossfade helper between animations
  const setAnimation = (animName, duration = 0.28) => {
    const targetAction = actions[animName.toLowerCase()];
    if (!targetAction || targetAction === currentAction) return;

    targetAction.reset();
    targetAction.fadeIn(duration);
    targetAction.play();

    if (currentAction) {
      currentAction.fadeOut(duration);
    }
    currentAction = targetAction;
  };

  // 4. Natural Eye Blinking Logic
  let nextBlinkTime = 2.0;
  let isBlinking = false;
  let blinkProgress = 0;

  const updateBlink = (time) => {
    if (blinkTargets.length === 0) return;

    if (!isBlinking && time >= nextBlinkTime) {
      isBlinking = true;
      blinkProgress = 0;
    }

    if (isBlinking) {
      blinkProgress += 0.085;
      const blinkWeight = Math.sin(blinkProgress * Math.PI);

      blinkTargets.forEach(({ mesh, index }) => {
        mesh.morphTargetInfluences[index] = Math.max(0, Math.min(1, blinkWeight));
      });

      if (blinkProgress >= 1.0) {
        isBlinking = false;
        blinkTargets.forEach(({ mesh, index }) => {
          mesh.morphTargetInfluences[index] = 0;
        });
        // Next blink occurs naturally in 2.8 to 5.2 seconds
        nextBlinkTime = time + 2.8 + Math.random() * 2.4;
      }
    }
  };

  // 5. UserData Interface for Seamless Integration
  root.userData = {
    isRiggedGLB: true,
    mixer,
    actions,
    character,
    headGroup: headBoneOrMesh || character,
    head: headBoneOrMesh || character,
    updateBlink,
    setAnimation,
    update: (delta, time, isWalking = false, isRunning = false) => {
      // 1. Update Skeletal Animation Mixer
      if (mixer) {
        mixer.update(delta);
      }

      // 2. Auto-switch between Walk/Run and Idle if walk animations exist
      if (actions['walk'] && actions['idle']) {
        if (isWalking) {
          if (isRunning && actions['run']) {
            setAnimation('run');
          } else {
            setAnimation('walk');
          }
        } else {
          setAnimation('idle');
        }
      }

      // 3. Eye Blinking
      updateBlink(time);
    },
  };

  return root;
}

/**
 * Universal Avatar Model Factory:
 * Seamlessly handles both:
 * 1. Procedural Stylized Chibi Characters (default)
 * 2. High-Fidelity Rigged 3D GLTF / GLB Character Models (Option 1)
 */
export function buildAvatarModel(avatarProps = {}, options = {}) {
  const isGLB =
    avatarProps.modelType === 'glb' ||
    Boolean(avatarProps.modelUrl) ||
    Boolean(avatarProps.glbPreset);

  if (!isGLB) {
    // Return standard procedural chibi character
    return buildChibiCharacter(avatarProps, options);
  }

  // Create container group immediately for instant synchronous rendering
  const container = new THREE.Group();
  container.name = 'AvatarModelContainer';

  // Spawn lightweight procedural fallback while GLB model loads
  const fallbackMesh = buildChibiCharacter(avatarProps, options);
  container.add(fallbackMesh);
  container.userData = fallbackMesh.userData;

  // Resolve model URL (custom uploaded URL or preset file in /models/)
  const modelUrl =
    avatarProps.modelUrl ||
    (avatarProps.glbPreset ? `/models/${avatarProps.glbPreset}.glb` : '/models/uncle.glb');

  loadGLTFAsset(modelUrl)
    .then((gltf) => {
      // Setup rigged character
      const riggedCharacter = setupRiggedCharacter(gltf, {
        targetHeight: options.targetHeight || 1.75,
        initialAnimation: options.initialAnimation || 'idle',
      });

      // Swap out fallback placeholder with rigged GLB model
      container.remove(fallbackMesh);
      container.add(riggedCharacter);
      container.userData = riggedCharacter.userData;

      if (options.onLoaded) {
        options.onLoaded(riggedCharacter);
      }
    })
    .catch((err) => {
      console.warn(
        `[buildAvatarModel] Keeping procedural avatar fallback because "${modelUrl}" was not found or failed to load.`,
        err
      );
    });

  return container;
}

