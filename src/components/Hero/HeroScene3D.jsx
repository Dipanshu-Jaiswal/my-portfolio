import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useReducedMotion } from '../../hooks/useReducedMotion';

function readSceneTheme() {
  const styles = getComputedStyle(document.documentElement);
  const read = (name, fallback) => styles.getPropertyValue(name).trim() || fallback;
  const readNum = (name, fallback) => {
    const parsed = parseFloat(styles.getPropertyValue(name).trim());
    return Number.isFinite(parsed) ? parsed : fallback;
  };

  return {
    wireframe: read('--scene-wireframe', '#E8DCC4'),
    points: read('--scene-points', '#F5EEDF'),
    torus: read('--scene-torus', '#0F6B66'),
    sprite: read('--scene-sprite', '#E8DCC4'),
    dust: read('--scene-dust', '#E8DCC4'),
    wireframeOpacity: readNum('--scene-wireframe-opacity', 0.34),
    pointsOpacity: readNum('--scene-points-opacity', 0.90),
    pointsSize: readNum('--scene-points-size', 0.11),
    torusOpacity: readNum('--scene-torus-opacity', 0.36),
    spriteOpacity: readNum('--scene-sprite-opacity', 0.84),
    dustOpacity: readNum('--scene-dust-opacity', 0.42)
  };
}

export const HeroScene3D = () => {
  const mountRef = useRef(null);
  const [hasWebGL, setHasWebGL] = useState(true);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (prefersReducedMotion) return;

    const container = mountRef.current;
    if (!container) return;

    // Check WebGL availability
    const canvasTest = document.createElement('canvas');
    const gl = canvasTest.getContext('webgl') || canvasTest.getContext('experimental-webgl');
    if (!gl) {
      setHasWebGL(false);
      return;
    }

    let animationFrameId;
    let isVisible = true;
    const initialTheme = readSceneTheme();

    // Scene & Camera
    const scene = new THREE.Scene();
    const width = container.clientWidth;
    const height = container.clientHeight;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.z = 7;

    // Warm subtle ambient + directional lighting for dark hero backdrop
    const ambientLight = new THREE.AmbientLight(new THREE.Color(initialTheme.wireframe), 0.75);
    scene.add(ambientLight);
    const warmLight = new THREE.DirectionalLight(new THREE.Color(initialTheme.points), 0.9);
    warmLight.position.set(4, 5, 6);
    scene.add(warmLight);

    // Renderer with transparent canvas and DPR clamping to [1, 1.5]
    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance'
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    // Main 3D Group
    const mainGroup = new THREE.Group();
    scene.add(mainGroup);

    // 1. Central Core: Low-poly Icosahedron (Beige wireframe, Sand vertices)
    const isMobile = window.innerWidth < 768;
    const coreRadius = isMobile ? 1.6 : 2.0;
    const coreDetail = 1;

    const icosahedronGeo = new THREE.IcosahedronGeometry(coreRadius, coreDetail);

    const wireframeMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(initialTheme.wireframe),
      wireframe: true,
      transparent: true,
      opacity: initialTheme.wireframeOpacity
    });
    const coreMesh = new THREE.Mesh(icosahedronGeo, wireframeMat);
    mainGroup.add(coreMesh);

    const pointsMat = new THREE.PointsMaterial({
      color: new THREE.Color(initialTheme.points),
      size: isMobile ? initialTheme.pointsSize * 0.78 : initialTheme.pointsSize,
      transparent: true,
      opacity: initialTheme.pointsOpacity
    });
    const corePoints = new THREE.Points(icosahedronGeo, pointsMat);
    mainGroup.add(corePoints);

    // 2. Inner floating ring / Torus (Teal secondary tint)
    const torusGeo = new THREE.TorusGeometry(coreRadius * 1.35, 0.015, 12, 48);
    const torusMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(initialTheme.torus),
      transparent: true,
      opacity: initialTheme.torusOpacity
    });
    const torusMesh = new THREE.Mesh(torusGeo, torusMat);
    torusMesh.rotation.x = Math.PI / 3;
    mainGroup.add(torusMesh);

    // 3. Orbiting Code Symbol Sprites ({ }, < />, //, ;)
    const codeSymbols = ['{ }', '< / >', '//', ';', 'const', '=>'];
    const spriteGroup = new THREE.Group();
    mainGroup.add(spriteGroup);

    const drawSpriteCanvas = (canvas, text, color) => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.font = 'bold 32px "Space Grotesk", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = color;
      ctx.fillText(text, 64, 32);
    };

    const makeTextSprite = (text, color, opacity) => {
      const canvas = document.createElement('canvas');
      canvas.width = 128;
      canvas.height = 64;
      drawSpriteCanvas(canvas, text, color);

      const texture = new THREE.CanvasTexture(canvas);
      const spriteMat = new THREE.SpriteMaterial({
        map: texture,
        transparent: true,
        opacity
      });
      const sprite = new THREE.Sprite(spriteMat);
      sprite.scale.set(0.9, 0.45, 1);
      return { sprite, canvas, texture, text, material: spriteMat };
    };

    const orbitSprites = [];
    const symbolCount = isMobile ? 4 : codeSymbols.length;

    for (let i = 0; i < symbolCount; i++) {
      const spriteItem = makeTextSprite(
        codeSymbols[i],
        initialTheme.sprite,
        initialTheme.spriteOpacity
      );
      const angle = (i / symbolCount) * Math.PI * 2;
      const radius = coreRadius * 1.6;
      spriteItem.sprite.position.set(
        Math.cos(angle) * radius,
        Math.sin(angle * 2) * 0.4,
        Math.sin(angle) * radius
      );
      spriteGroup.add(spriteItem.sprite);
      orbitSprites.push({ ...spriteItem, angle, radius, speed: 0.005 + i * 0.002 });
    }

    // Floating subtle beige particle dust around the core
    const dustCount = isMobile ? 35 : 70;
    const dustGeo = new THREE.BufferGeometry();
    const dustPositions = new Float32Array(dustCount * 3);

    for (let i = 0; i < dustCount * 3; i += 3) {
      dustPositions[i] = (Math.random() - 0.5) * 8;
      dustPositions[i + 1] = (Math.random() - 0.5) * 8;
      dustPositions[i + 2] = (Math.random() - 0.5) * 5;
    }
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
    const dustMat = new THREE.PointsMaterial({
      color: new THREE.Color(initialTheme.dust),
      size: isMobile ? 0.04 : 0.05,
      transparent: true,
      opacity: initialTheme.dustOpacity
    });
    const dustParticles = new THREE.Points(dustGeo, dustMat);
    mainGroup.add(dustParticles);

    // Sync scene materials live whenever data-theme changes
    const applyTheme = () => {
      const t = readSceneTheme();
      ambientLight.color.set(t.wireframe);
      warmLight.color.set(t.points);
      wireframeMat.color.set(t.wireframe);
      wireframeMat.opacity = t.wireframeOpacity;
      pointsMat.color.set(t.points);
      pointsMat.opacity = t.pointsOpacity;
      pointsMat.size = isMobile ? t.pointsSize * 0.78 : t.pointsSize;
      torusMat.color.set(t.torus);
      torusMat.opacity = t.torusOpacity;
      dustMat.color.set(t.dust);
      dustMat.opacity = t.dustOpacity;

      orbitSprites.forEach((item) => {
        drawSpriteCanvas(item.canvas, item.text, t.sprite);
        item.texture.needsUpdate = true;
        item.material.opacity = t.spriteOpacity;
      });
    };

    const themeObserver = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.type === 'attributes' && mutation.attributeName === 'data-theme') {
          applyTheme();
        }
      }
    });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    // Mouse coordinates tracking with inertia lerp
    let targetRotationX = 0;
    let targetRotationY = 0;
    let currentRotationX = 0;
    let currentRotationY = 0;

    const handleMouseMove = (e) => {
      const x = (e.clientX / window.innerWidth) * 2 - 1;
      const y = -(e.clientY / window.innerHeight) * 2 + 1;
      targetRotationY = x * 0.45;
      targetRotationX = -y * 0.35;
    };
    window.addEventListener('mousemove', handleMouseMove, { passive: true });

    // Scroll reaction tracking
    let scrollY = window.scrollY;
    const handleScroll = () => {
      scrollY = window.scrollY;
    };
    window.addEventListener('scroll', handleScroll, { passive: true });

    // Resize handler
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // Visibility Observer to pause rendering when hero is out of view
    const observer = new IntersectionObserver(([entry]) => {
      isVisible = entry.isIntersecting;
    });
    observer.observe(container);

    // Animation Loop
    const clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      if (!isVisible) return;

      const time = clock.getElapsedTime();

      currentRotationX += (targetRotationX - currentRotationX) * 0.05;
      currentRotationY += (targetRotationY - currentRotationY) * 0.05;

      mainGroup.rotation.x = currentRotationX + Math.sin(time * 0.5) * 0.05;
      mainGroup.rotation.y = currentRotationY + time * 0.15;

      torusMesh.rotation.z += 0.008;

      orbitSprites.forEach((item) => {
        item.angle += item.speed;
        item.sprite.position.x = Math.cos(item.angle) * item.radius;
        item.sprite.position.z = Math.sin(item.angle) * item.radius;
        item.sprite.position.y = Math.sin(item.angle * 2 + time) * 0.45;
      });

      const scrollFactor = Math.min(scrollY / 600, 1);
      mainGroup.scale.setScalar(1 - scrollFactor * 0.35);
      mainGroup.position.y = -scrollFactor * 1.5;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(animationFrameId);
      themeObserver.disconnect();
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
      observer.disconnect();

      if (container && renderer.domElement) {
        container.removeChild(renderer.domElement);
      }
      orbitSprites.forEach((item) => {
        item.texture.dispose();
        item.material.dispose();
      });
      renderer.dispose();
      icosahedronGeo.dispose();
      wireframeMat.dispose();
      pointsMat.dispose();
      torusGeo.dispose();
      torusMat.dispose();
      dustGeo.dispose();
      dustMat.dispose();
    };
  }, [prefersReducedMotion]);

  if (prefersReducedMotion || !hasWebGL) {
    return (
      <div className="hero-3d-fallback" aria-hidden="true">
        <div className="fallback-wireframe-globe" />
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className="hero-3d-canvas-container"
      aria-hidden="true"
    />
  );
};
