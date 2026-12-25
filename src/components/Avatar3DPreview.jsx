import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildAvatarModel } from './RiggedGLBCharacter';
import { RotateCw, Sparkles, Smile } from 'lucide-react';
import { playPopSound } from '../utils/soundEffects';

export default function Avatar3DPreview({ avatar, size = 260, interactive = true }) {
  const mountRef = useRef(null);
  const characterRef = useRef(null);
  const isDragging = useRef(false);
  const previousMousePosition = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // 1. Scene & High-Fidelity Studio Lighting
    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 50);
    camera.position.set(0, 1.05, 3.2);
    camera.lookAt(0, 0.95, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
    renderer.setSize(size, size);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.appendChild(renderer.domElement);

    // Studio Physical Environment Map for specular reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    pmremGenerator.compileEquirectangularShader();
    const roomEnv = new RoomEnvironment();
    const envTexture = pmremGenerator.fromScene(roomEnv, 0.04).texture;
    scene.environment = envTexture;
    if ('environmentIntensity' in scene) {
      scene.environmentIntensity = 0.55;
    }

    // Sky + Ground Bounce Light
    const hemiLight = new THREE.HemisphereLight(0xFFF9F0, 0xDECCA6, 0.65);
    scene.add(hemiLight);

    // Warm Key Light (High-Res Soft Shadow)
    const keyLight = new THREE.DirectionalLight(0xFFF7EC, 1.75);
    keyLight.position.set(2.5, 4, 3);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.bias = -0.0001;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    // Cool Soft Fill Light
    const fillLight = new THREE.DirectionalLight(0xDEEAFF, 0.75);
    fillLight.position.set(-2.5, 2, 2);
    scene.add(fillLight);

    // Cozy Rim Light
    const rimLight = new THREE.DirectionalLight(0xFFE2C2, 0.85);
    rimLight.position.set(0, 3, -3);
    scene.add(rimLight);

    // Subtle Ambient
    const ambientLight = new THREE.AmbientLight(0xFFFFFF, 0.4);
    scene.add(ambientLight);

    // Soft round pedestal shadow
    const shadowGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.02, 32);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x241C18,
      transparent: true,
      opacity: 0.14,
    });
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.position.set(0, 0.01, 0);
    shadowMesh.receiveShadow = true;
    scene.add(shadowMesh);

    // 2. Build 3D Character (Supports both procedural Chibi & Rigged GLB models)
    const character = buildAvatarModel(avatar);
    scene.add(character);
    characterRef.current = character;

    // 3. Mouse / Touch Drag to Rotate
    const onMouseDown = (e) => {
      isDragging.current = true;
      previousMousePosition.current = {
        x: e.clientX || (e.touches && e.touches[0].clientX),
        y: e.clientY || (e.touches && e.touches[0].clientY),
      };
    };

    const onMouseMove = (e) => {
      if (!isDragging.current || !characterRef.current) return;
      const clientX = e.clientX || (e.touches && e.touches[0].clientX);
      const deltaX = clientX - previousMousePosition.current.x;

      characterRef.current.rotation.y += deltaX * 0.012;

      previousMousePosition.current = {
        x: clientX,
        y: e.clientY || (e.touches && e.touches[0].clientY),
      };
    };

    const onMouseUp = () => {
      isDragging.current = false;
    };

    if (interactive) {
      container.addEventListener('mousedown', onMouseDown);
      window.addEventListener('mousemove', onMouseMove);
      window.addEventListener('mouseup', onMouseUp);

      container.addEventListener('touchstart', onMouseDown);
      window.addEventListener('touchmove', onMouseMove);
      window.addEventListener('touchend', onMouseUp);
    }

    // 4. Animation loop with visibility pausing
    let animationId = null;
    let clock = new THREE.Clock();
    let isVisible = true;

    const startAnimate = () => {
      if (!animationId && isVisible && !document.hidden) {
        animationId = requestAnimationFrame(animate);
      }
    };

    const animate = () => {
      animationId = null;
      if (!isVisible || document.hidden) return;

      const delta = clock.getDelta();
      const time = clock.getElapsedTime();

      if (characterRef.current) {
        // Skeletal Animation & Blink update for Rigged GLB
        if (characterRef.current.userData?.update) {
          characterRef.current.userData.update(delta, time, false, false);
        } else if (characterRef.current.userData?.updateBlink) {
          characterRef.current.userData.updateBlink(time);
        }

        // Idle breathing and soft subtle sway for procedural models
        const head = characterRef.current.userData?.headGroup;
        if (head && !characterRef.current.userData?.isRiggedGLB) {
          head.position.y = 1.25 + Math.sin(time * 2.5) * 0.015;
          head.rotation.z = Math.sin(time * 1.5) * 0.02;
        }

        // Slow gentle idle rotation when user is not dragging
        if (!isDragging.current) {
          characterRef.current.rotation.y += 0.003;
        }
      }

      renderer.render(scene, camera);
      animationId = requestAnimationFrame(animate);
    };

    startAnimate();

    const onVisibilityChange = () => {
      if (!document.hidden && isVisible) startAnimate();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const observer = new IntersectionObserver(([entry]) => {
      isVisible = Boolean(entry?.isIntersecting);
      if (isVisible) startAnimate();
    }, { threshold: 0.1 });
    observer.observe(container);

    return () => {
      if (animationId) cancelAnimationFrame(animationId);
      observer.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (interactive) {
        container.removeEventListener('mousedown', onMouseDown);
        window.removeEventListener('mousemove', onMouseMove);
        window.removeEventListener('mouseup', onMouseUp);
        container.removeEventListener('touchstart', onMouseDown);
        window.removeEventListener('touchmove', onMouseMove);
        window.removeEventListener('touchend', onMouseUp);
      }
      if (container && renderer.domElement) {
        container.removeChild(renderer.domElement);
      }

      // Deep clean scene graph to prevent memory leaks across avatar customization changes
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

      if (envTexture) envTexture.dispose();
      if (pmremGenerator) pmremGenerator.dispose();
      renderer.dispose();
    };
  }, [avatar, size, interactive]);

  const handleResetAngle = () => {
    playPopSound();
    if (characterRef.current) {
      characterRef.current.rotation.y = 0;
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <div
        style={{
          width: size,
          height: size,
          position: 'relative',
          borderRadius: '50%',
          background: 'radial-gradient(circle, var(--bg-card-subtle) 0%, var(--bg-muted) 100%)',
          boxShadow: 'var(--shadow-card)',
          border: '2px solid var(--border-subtle)',
          overflow: 'hidden',
          cursor: interactive ? 'grab' : 'default',
          touchAction: 'none',
        }}
      >
        <div ref={mountRef} style={{ width: '100%', height: '100%' }} />

        {interactive && (
          <div
            style={{
              position: 'absolute',
              bottom: '10px',
              left: '50%',
              transform: 'translateX(-50%)',
              background: 'var(--color-surface)',
              backdropFilter: 'blur(4px)',
              padding: '2px 8px',
              borderRadius: '999px',
              fontSize: '12px',
              color: 'var(--text-muted)',
              pointerEvents: 'none',
              whiteSpace: 'nowrap',
              border: '1px solid var(--border-subtle)',
            }}
          >
            Drag to turn
          </div>
        )}
      </div>

      {interactive && (
        <button
          onClick={handleResetAngle}
          className="btn-outline"
          style={{
            marginTop: '0.65rem',
            fontSize: '0.875rem',
            minHeight: '44px',
            padding: '0.25rem 1rem',
            borderRadius: 'var(--radius-full)',
          }}
        >
          <RotateCw size={12} /> Front View
        </button>
      )}
    </div>
  );
}
