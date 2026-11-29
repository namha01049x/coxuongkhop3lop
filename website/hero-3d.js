/* ==========================================================================
   Cơ Xương Khớp 3 Lớp (coxuongkhop3lop.com)
   Interactive 360-degree 3D Sculptural Wellness Figure (Three.js)
   Refined, artistic, full-body, zero clinical/disease look
   ========================================================================== */

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

(function initHero3D() {
  const container = document.getElementById("hero3dWrap");
  const canvas = document.getElementById("hero3dCanvas");
  const fallbackImg = document.getElementById("heroFallbackImg");
  if (!container || !canvas) return;

  const prefersReduced =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance"
    });
  } catch (e) {
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40);
  camera.position.set(0.35, 1.35, 4.15);

  const controls = new OrbitControls(camera, canvas);
  controls.target.set(0, 1.15, 0);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enableZoom = false; /* Never hijack page scroll */
  controls.enablePan = false;
  controls.autoRotate = !prefersReduced;
  controls.autoRotateSpeed = 1.15;
  controls.minPolarAngle = Math.PI * 0.34;
  controls.maxPolarAngle = Math.PI * 0.62;
  controls.update();

  /* Soft Studio Lighting (Pearl & Botanical Emerald) */
  const hemiLight = new THREE.HemisphereLight(0xffffff, 0xc5d9cf, 1.45);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfffaf2, 1.9);
  keyLight.position.set(3.2, 4.8, 3.6);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x6ee7b7, 1.25);
  rimLight.position.set(-3.4, 2.8, -2.5);
  scene.add(rimLight);

  const fillLight = new THREE.PointLight(0x0e7490, 1.1, 10);
  fillLight.position.set(0, 1.2, -2.6);
  scene.add(fillLight);

  /* Sculptural Group */
  const figureGroup = new THREE.Group();
  scene.add(figureGroup);

  /* 1. Frosted Pearl-Jade Sculptural Body Material */
  const sculptureMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4f8f6,
    roughness: 0.24,
    metalness: 0.04,
    clearcoat: 0.75,
    clearcoatRoughness: 0.2,
    transmission: 0.18,
    transparent: true,
    opacity: 0.94
  });

  const accentNodeMat = new THREE.MeshStandardMaterial({
    color: 0x0b6e4f,
    emissive: 0x0b6e4f,
    emissiveIntensity: 0.55,
    roughness: 0.25,
    metalness: 0.3
  });

  const ringMat = new THREE.MeshStandardMaterial({
    color: 0x0e7490,
    emissive: 0x0b6e4f,
    emissiveIntensity: 0.35,
    roughness: 0.2,
    metalness: 0.6,
    transparent: true,
    opacity: 0.85
  });

  /* 2. Graceful Torso & Neck via LatheGeometry */
  const torsoPoints = [
    new THREE.Vector2(0.0, 1.02),
    new THREE.Vector2(0.16, 1.04),
    new THREE.Vector2(0.18, 1.12),
    new THREE.Vector2(0.145, 1.24),
    new THREE.Vector2(0.115, 1.36), /* slender waist */
    new THREE.Vector2(0.145, 1.52),
    new THREE.Vector2(0.165, 1.66), /* chest / shoulders */
    new THREE.Vector2(0.09, 1.74),
    new THREE.Vector2(0.055, 1.79), /* neck */
    new THREE.Vector2(0.052, 1.87),
    new THREE.Vector2(0.0, 1.89)
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoPoints, 48);
  torsoGeo.scale(1.06, 1.0, 0.72);
  const torsoMesh = new THREE.Mesh(torsoGeo, sculptureMat);
  figureGroup.add(torsoMesh);

  /* Head */
  const headGeo = new THREE.SphereGeometry(0.112, 36, 36);
  headGeo.scale(0.88, 1.12, 0.94);
  const headMesh = new THREE.Mesh(headGeo, sculptureMat);
  headMesh.position.set(0, 1.98, 0.01);
  figureGroup.add(headMesh);

  /* Helper to create smooth tapered organic limbs */
  function createTaperedLimb(points, radii) {
    const curve = new THREE.CatmullRomCurve3(points);
    const tubularSegments = 36;
    const radialSegments = 20;
    const geo = new THREE.TubeGeometry(curve, tubularSegments, 1, radialSegments, false);
    const pos = geo.attributes.position;
    const normal = geo.attributes.normal;

    for (let i = 0; i <= tubularSegments; i++) {
      const t = i / tubularSegments;
      const rIdx = t * (radii.length - 1);
      const lo = Math.floor(rIdx);
      const hi = Math.min(radii.length - 1, lo + 1);
      const frac = rIdx - lo;
      const radius = radii[lo] * (1 - frac) + radii[hi] * frac;
      const center = curve.getPointAt(t);

      for (let j = 0; j <= radialSegments; j++) {
        const idx = i * (radialSegments + 1) + j;
        const nx = normal.getX(idx);
        const ny = normal.getY(idx);
        const nz = normal.getZ(idx);
        pos.setXYZ(
          idx,
          center.x + nx * radius,
          center.y + ny * radius,
          center.z + nz * radius
        );
      }
    }
    geo.computeVertexNormals();
    return new THREE.Mesh(geo, sculptureMat);
  }

  /* Standing / Poised Walking Full-Body Legs */
  const leftLeg = createTaperedLimb(
    [
      new THREE.Vector3(-0.095, 1.07, 0.0),
      new THREE.Vector3(-0.105, 0.62, 0.04),
      new THREE.Vector3(-0.09, 0.16, -0.02),
      new THREE.Vector3(-0.09, 0.04, 0.05)
    ],
    [0.095, 0.068, 0.048, 0.036]
  );
  figureGroup.add(leftLeg);

  const rightLeg = createTaperedLimb(
    [
      new THREE.Vector3(0.095, 1.07, 0.0),
      new THREE.Vector3(0.11, 0.62, -0.03),
      new THREE.Vector3(0.105, 0.16, -0.1),
      new THREE.Vector3(0.105, 0.04, -0.04)
    ],
    [0.095, 0.068, 0.048, 0.036]
  );
  figureGroup.add(rightLeg);

  /* Graceful Arms */
  const leftArm = createTaperedLimb(
    [
      new THREE.Vector3(-0.17, 1.66, 0.0),
      new THREE.Vector3(-0.24, 1.38, 0.03),
      new THREE.Vector3(-0.21, 1.12, 0.12)
    ],
    [0.052, 0.038, 0.028]
  );
  figureGroup.add(leftArm);

  const rightArm = createTaperedLimb(
    [
      new THREE.Vector3(0.17, 1.66, 0.0),
      new THREE.Vector3(0.24, 1.38, -0.02),
      new THREE.Vector3(0.22, 1.14, 0.06)
    ],
    [0.052, 0.038, 0.028]
  );
  figureGroup.add(rightArm);

  /* 3. Subtle 3-Layer Wellness Aura (Xương - Sụn khớp - Cơ nâng đỡ) */
  /* Spine harmony line (Lớp 1) */
  const spineCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 1.12, -0.04),
    new THREE.Vector3(0, 1.36, -0.02),
    new THREE.Vector3(0, 1.64, -0.04)
  ]);
  const spineGlow = new THREE.Mesh(new THREE.TubeGeometry(spineCurve, 24, 0.012, 12, false), accentNodeMat);
  figureGroup.add(spineGlow);

  /* Joint harmony nodes (Lumbar + Knees - subtle emerald pearls) */
  const nodePositions = [
    [0, 1.34, 0.0],
    [-0.105, 0.62, 0.04],
    [0.11, 0.62, -0.03]
  ];
  const nodeGeo = new THREE.SphereGeometry(0.032, 20, 20);
  const pulseNodes = [];
  nodePositions.forEach(function (p) {
    const node = new THREE.Mesh(nodeGeo, accentNodeMat);
    node.position.set(p[0], p[1], p[2]);
    figureGroup.add(node);
    pulseNodes.push(node);
  });

  /* 3 Orbital Wellness Rings around the sculpture */
  const rings = [];
  const ringConfigs = [
    { r: 0.44, y: 1.48, tiltX: 0.28, tiltZ: 0.18 },
    { r: 0.52, y: 1.08, tiltX: -0.22, tiltZ: -0.15 },
    { r: 0.46, y: 0.62, tiltX: 0.24, tiltZ: -0.2 }
  ];
  ringConfigs.forEach(function (cfg) {
    const rMesh = new THREE.Mesh(new THREE.TorusGeometry(cfg.r, 0.008, 12, 72), ringMat);
    rMesh.position.y = cfg.y;
    rMesh.rotation.set(Math.PI / 2 + cfg.tiltX, 0, cfg.tiltZ);
    figureGroup.add(rMesh);
    rings.push(rMesh);
  });

  /* Subtle Pedestal Disc */
  const baseGeo = new THREE.CylinderGeometry(0.62, 0.68, 0.03, 48);
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0xd5e5dd,
    roughness: 0.4,
    metalness: 0.1
  });
  const baseDisc = new THREE.Mesh(baseGeo, baseMat);
  baseDisc.position.y = 0.01;
  figureGroup.add(baseDisc);

  /* Resize handler */
  function resize() {
    const width = container.clientWidth || 480;
    const height = container.clientHeight || 480;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  }
  resize();
  window.addEventListener("resize", resize);

  /* Hide fallback image once WebGL is ready */
  if (fallbackImg) {
    fallbackImg.style.display = "none";
  }

  /* Pause off-screen or hidden tab */
  let inView = true;
  if ("IntersectionObserver" in window) {
    const obs = new IntersectionObserver(
      function (entries) {
        inView = entries[0].isIntersecting;
      },
      { threshold: 0.05 }
    );
    obs.observe(container);
  }

  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    if (!inView || document.hidden) return;

    const t = clock.getElapsedTime();
    if (!prefersReduced) {
      rings.forEach(function (r, i) {
        r.rotation.z += 0.0025 * (i % 2 === 0 ? 1 : -1);
      });
      const s = 1 + Math.sin(t * 2.2) * 0.12;
      pulseNodes.forEach(function (n) {
        n.scale.set(s, s, s);
      });
    }

    controls.update();
    renderer.render(scene, camera);
  }
  animate();
})();
