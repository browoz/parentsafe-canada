import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RectAreaLightUniformsLib } from "three/addons/lights/RectAreaLightUniformsLib.js";
import gsap from "gsap";
import {
  drawLockscreenToCanvas,
  drawWalletBackToCanvas,
  drawWalletFrontToCanvas,
} from "./card-canvas.js";

/**
 * Builds a rounded rectangle THREE.Shape centered at (0, 0).
 */
function createRoundedRectShape(width, height, radius) {
  const s = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  const r = Math.min(radius, width / 2, height / 2);
  s.moveTo(x + r, y);
  s.lineTo(x + width - r, y);
  s.quadraticCurveTo(x + width, y, x + width, y + r);
  s.lineTo(x + width, y + height - r);
  s.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  s.lineTo(x + r, y + height);
  s.quadraticCurveTo(x, y + height, x, y + height - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

/**
 * Builds a rounded-rectangle flat plane with clean 0..1 normalized UVs
 * so high-DPI CanvasTextures map cleanly edge to edge.
 */
function createRoundedPlaneGeometry(width, height, radius, segments = 16) {
  const shape = createRoundedRectShape(width, height, radius);
  const geom = new THREE.ShapeGeometry(shape, segments);
  const pos = geom.attributes.position;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uvs[i * 2] = (pos.getX(i) + width / 2) / width;
    uvs[i * 2 + 1] = (pos.getY(i) + height / 2) / height;
  }
  geom.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  return geom;
}

/**
 * Custom GLSL atmospheric studio backdrop shader with crimson volumetric glow,
 * subtle radial CAD rings, and triangular PDF dithering to eliminate banding.
 */
function createStudioBackdropMesh() {
  const material = new THREE.ShaderMaterial({
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uPulse: { value: 0 },
      uAspect: { value: 1.5 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uPulse;
      uniform float uAspect;
      varying vec2 vUv;

      float hash12(vec2 p) {
        vec3 p3 = fract(vec3(p.xyx) * 0.1031);
        p3 += dot(p3, p3.yzx + 33.33);
        return fract((p3.x + p3.y) * p3.z);
      }

      void main() {
        vec2 p = vUv - 0.5;
        p.x *= uAspect;

        float dist = length(p);
        vec3 deepHarbour = vec3(0.063, 0.125, 0.188);
        vec3 harbourMid = vec3(0.106, 0.302, 0.431);
        vec3 brassGlow = vec3(0.604, 0.388, 0.141);

        // Refined Linen & Harbour studio sweep
        vec3 col = mix(harbourMid, deepHarbour, smoothstep(0.08, 1.05, dist));

        // Subtle moving warm-brass/harbour halo behind the 3D pass
        vec2 glowCenter = vec2(sin(uTime * 0.32) * 0.09, cos(uTime * 0.24) * 0.06);
        float halo = exp(-length(p - glowCenter) * 3.1);
        col += mix(harbourMid, brassGlow, 0.35) * halo * (0.22 + uPulse * 0.18);

        // Architectural studio rings
        float rings = smoothstep(0.004, 0.0, abs(fract(dist * 5.2 - uTime * 0.04) - 0.5) - 0.492);
        col += vec3(0.75, 0.85, 0.92) * rings * (1.0 - smoothstep(0.12, 0.85, dist)) * 0.11;

        // TPDF dithering against 8-bit dark gradient banding
        float dither = (hash12(gl_FragCoord.xy) - hash12(gl_FragCoord.xy + 19.37)) / 255.0;
        col += dither;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(24, 16), material);
  mesh.position.set(0, 0, -4.5);
  return { mesh, material };
}

export function createParentSafe3DStage(container) {
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = false;
  renderer.domElement.className = "stage-webgl-canvas";
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x102030);

  // Studio IBL via PMREM + RoomEnvironment (zero external HDR network fetches)
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.36;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(36, 1.4, 0.1, 40);
  camera.position.set(0, 0.04, 6.1);
  camera.lookAt(0, 0, 0);

  // Lighting rig per threejs-lighting skill: off-axis softbox for bevel sheen without front glare washout
  RectAreaLightUniformsLib.init();
  const softbox = new THREE.RectAreaLight(0xffffff, 1.15, 5.2, 3.0);
  softbox.position.set(-4.8, 3.8, 2.0);
  softbox.lookAt(0, 0, 0);
  scene.add(softbox);

  const keyLight = new THREE.DirectionalLight(0xfffaf6, 1.05);
  keyLight.position.set(4.4, 3.6, 3.8);
  scene.add(keyLight);

  const crimsonRim = new THREE.DirectionalLight(0x38bdf8, 1.55);
  crimsonRim.position.set(-4.0, -1.5, -2.8);
  scene.add(crimsonRim);

  const coolFill = new THREE.HemisphereLight(0xf1f5f9, 0x1e293b, 0.78);
  scene.add(coolFill);

  // Custom GLSL atmospheric studio backdrop
  const backdrop = createStudioBackdropMesh();
  scene.add(backdrop.mesh);

  // Live offscreen canvases -> SRGBColorSpace CanvasTextures
  const frontCanvas = document.createElement("canvas");
  const backCanvas = document.createElement("canvas");
  const lockCanvas = document.createElement("canvas");

  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  function makeCanvasTex(canvas) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAniso;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    return tex;
  }

  const frontTex = makeCanvasTex(frontCanvas);
  const backTex = makeCanvasTex(backCanvas);
  const lockTex = makeCanvasTex(lockCanvas);

  // Pre-size canvases to exact final resolution BEFORE first WebGL frame so texStorage2D never locks to 300x150
  frontCanvas.width = 1200;
  frontCanvas.height = 756;
  backCanvas.width = 1200;
  backCanvas.height = 756;
  lockCanvas.width = 1170;
  lockCanvas.height = 2532;

  // Master interactive pivot group
  const stageRoot = new THREE.Group();
  scene.add(stageRoot);

  // === MODEL 1: 3D Physical Beveled CR80 Emergency Pass ===
  const passGroup = new THREE.Group();
  stageRoot.add(passGroup);

  const cardW = 3.55;
  const cardH = 2.235;
  const cardR = 0.16;
  const cardDepth = 0.055;

  const bodyShape = createRoundedRectShape(cardW, cardH, cardR);
  const bodyGeom = new THREE.ExtrudeGeometry(bodyShape, {
    depth: cardDepth,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.022,
    bevelSegments: 6,
    curveSegments: 20,
  });
  bodyGeom.translate(0, 0, -cardDepth / 2);

  const titaniumEdgeMat = new THREE.MeshPhysicalMaterial({
    color: 0x1b3448,
    metalness: 0.88,
    roughness: 0.24,
    clearcoat: 0.75,
    clearcoatRoughness: 0.18,
    iridescence: 0.14,
  });
  const cardBody = new THREE.Mesh(bodyGeom, titaniumEdgeMat);
  passGroup.add(cardBody);

  const faceGeom = createRoundedPlaneGeometry(cardW - 0.02, cardH - 0.02, cardR - 0.01, 20);
  const frontFaceMat = new THREE.MeshPhysicalMaterial({
    map: frontTex,
    roughness: 0.74,
    metalness: 0.0,
    clearcoat: 0.14,
    clearcoatRoughness: 0.48,
    specularIntensity: 0.3,
  });
  const frontMesh = new THREE.Mesh(faceGeom, frontFaceMat);
  frontMesh.position.z = cardDepth / 2 + 0.0235;
  passGroup.add(frontMesh);

  const backFaceMat = new THREE.MeshPhysicalMaterial({
    map: backTex,
    roughness: 0.74,
    metalness: 0.0,
    clearcoat: 0.14,
    clearcoatRoughness: 0.48,
    specularIntensity: 0.3,
  });
  const backMesh = new THREE.Mesh(faceGeom, backFaceMat);
  backMesh.rotation.y = Math.PI;
  backMesh.position.z = -(cardDepth / 2 + 0.0235);
  passGroup.add(backMesh);

  // Subtle crimson metallic edge accent ring around the card perimeter
  const rimPoints = bodyShape.getSpacedPoints(96).map((pt) => new THREE.Vector3(pt.x, pt.y, 0));
  const rimCurve = new THREE.CatmullRomCurve3(rimPoints, true);
  const rimTube = new THREE.Mesh(
    new THREE.TubeGeometry(rimCurve, 128, 0.011, 8, true),
    new THREE.MeshStandardMaterial({
      color: 0xc8102e,
      metalness: 0.65,
      roughness: 0.25,
      emissive: 0x450510,
      emissiveIntensity: 0.55,
    })
  );
  passGroup.add(rimTube);

  // === MODEL 2: 3D Physical Smartphone Lockscreen Preview ===
  const phoneGroup = new THREE.Group();
  phoneGroup.visible = false;
  phoneGroup.scale.setScalar(0.84);
  stageRoot.add(phoneGroup);

  const phoneW = 1.88;
  const phoneH = 3.86;
  const phoneR = 0.26;
  const phoneDepth = 0.14;

  const phoneShape = createRoundedRectShape(phoneW, phoneH, phoneR);
  const phoneBodyGeom = new THREE.ExtrudeGeometry(phoneShape, {
    depth: phoneDepth,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.032,
    bevelSegments: 6,
    curveSegments: 24,
  });
  phoneBodyGeom.translate(0, 0, -phoneDepth / 2);

  const phoneFrameMat = new THREE.MeshPhysicalMaterial({
    color: 0x161b26,
    metalness: 0.92,
    roughness: 0.22,
    clearcoat: 0.6,
    clearcoatRoughness: 0.2,
  });
  const phoneBody = new THREE.Mesh(phoneBodyGeom, phoneFrameMat);
  phoneGroup.add(phoneBody);

  const screenGeom = createRoundedPlaneGeometry(phoneW - 0.11, phoneH - 0.11, phoneR - 0.05, 24);
  const screenMat = new THREE.MeshPhysicalMaterial({
    map: lockTex,
    emissiveMap: lockTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.14,
    roughness: 0.48,
    metalness: 0.0,
    clearcoat: 0.22,
    clearcoatRoughness: 0.36,
    specularIntensity: 0.28,
  });
  const screenMesh = new THREE.Mesh(screenGeom, screenMat);
  screenMesh.position.z = phoneDepth / 2 + 0.034;
  phoneGroup.add(screenMesh);

  // Dynamic Island pill on glass
  const islandGeom = createRoundedPlaneGeometry(0.46, 0.11, 0.055, 12);
  const islandMesh = new THREE.Mesh(islandGeom, new THREE.MeshBasicMaterial({ color: 0x020617 }));
  islandMesh.position.set(0, phoneH / 2 - 0.20, phoneDepth / 2 + 0.037);
  phoneGroup.add(islandMesh);

  // Subtle clock overlay drawn directly on a transparent phone-clock overlay plane?
  // Already crisp in the lockscreen safe-zone! Add subtle back camera module for 360° drag delight.
  const camModule = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.68, 0.05),
    new THREE.MeshPhysicalMaterial({ color: 0x0f141e, metalness: 0.7, roughness: 0.25, clearcoat: 0.8 })
  );
  camModule.position.set(0.42, 1.32, -(phoneDepth / 2 + 0.04));
  phoneGroup.add(camModule);

  // === Interactive Drag-to-Inspect & Hover Parallax ===
  const dragState = {
    isDown: false,
    startX: 0,
    startY: 0,
    rotY: 0,
    rotX: 0,
    targetRotY: 0,
    targetRotX: 0,
    baseFlipY: 0,
    hoverX: 0,
    hoverY: 0,
  };

  let activeMode = "pass";
  let isFlipped = false;

  const dom = renderer.domElement;
  dom.style.touchAction = "pan-y";

  dom.addEventListener("pointerdown", (e) => {
    dragState.isDown = true;
    dragState.startX = e.clientX;
    dragState.startY = e.clientY;
    dom.setPointerCapture(e.pointerId);
    dom.classList.add("is-dragging");
  });

  dom.addEventListener("pointermove", (e) => {
    const rect = dom.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
    dragState.hoverX = nx * 0.14;
    dragState.hoverY = ny * 0.08;

    if (!dragState.isDown) return;
    const dx = e.clientX - dragState.startX;
    const dy = e.clientY - dragState.startY;
    dragState.startX = e.clientX;
    dragState.startY = e.clientY;
    dragState.targetRotY += dx * 0.0085;
    dragState.targetRotX = Math.max(-0.55, Math.min(0.55, dragState.targetRotX + dy * 0.0065));
  });

  function endDrag() {
    if (!dragState.isDown) return;
    dragState.isDown = false;
    dom.classList.remove("is-dragging");
  }
  dom.addEventListener("pointerup", endDrag);
  dom.addEventListener("pointercancel", endDrag);
  dom.addEventListener("pointerleave", () => {
    dragState.hoverX = 0;
    dragState.hoverY = 0;
  });

  // Aspect-aware framing so neither the 3D Pass nor 3D iPhone touches HUD controls on any viewport
  function computeCameraZ(mode, w, h) {
    const aspect = Math.max(0.55, w / Math.max(1, h));
    const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
    const hudFillY = w < 600 ? 0.58 : 0.64;
    const fillX = w < 600 ? 0.78 : 0.80;

    if (mode === "phone") {
      const zForH = 4.08 / (2 * tanHalfFov * hudFillY);
      const zForW = 2.25 / (2 * tanHalfFov * aspect * fillX);
      return Math.max(zForH, zForW, 9.2);
    }

    const zForH = 2.52 / (2 * tanHalfFov * hudFillY);
    const zForW = 3.88 / (2 * tanHalfFov * aspect * fillX);
    return Math.max(zForH, zForW, 6.15);
  }

  // Resize observer
  function syncSize() {
    const w = Math.max(260, container.clientWidth);
    const h = Math.max(320, container.clientHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    backdrop.material.uniforms.uAspect.value = w / h;
    gsap.killTweensOf(camera.position);
    camera.position.z = computeCameraZ(activeMode, w, h);
  }

  const ro = new ResizeObserver(syncSize);
  ro.observe(container);
  syncSize();

  // Animation loop via THREE.Timer (r183+ best practice)
  const timer = new THREE.Timer();
  timer.connect(document);
  const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  renderer.setAnimationLoop(() => {
    timer.update();
    const t = timer.getElapsed();
    backdrop.material.uniforms.uTime.value = reducedMotion ? 0 : t;

    // Smooth damped inertia
    dragState.rotY += (dragState.targetRotY - dragState.rotY) * 0.1;
    dragState.rotX += (dragState.targetRotX - dragState.rotX) * 0.1;

    const floatY = reducedMotion ? 0 : Math.sin(t * 1.45) * 0.055;
    const idleTiltY = reducedMotion || dragState.isDown ? 0 : Math.sin(t * 0.62) * 0.06;

    stageRoot.position.y = floatY;
    stageRoot.rotation.y = dragState.baseFlipY + dragState.rotY + idleTiltY + (dragState.isDown ? 0 : dragState.hoverX);
    stageRoot.rotation.x = dragState.rotX + (dragState.isDown ? 0 : dragState.hoverY);

    renderer.render(scene, camera);
  });

  // GSAP Entrance Timeline
  function playIntro() {
    if (reducedMotion) return;
    const tl = gsap.timeline({ defaults: { duration: 0.95, ease: "power3.out" } });
    tl.fromTo(passGroup.scale, { x: 0.82, y: 0.82, z: 0.82 }, { x: 1, y: 1, z: 1 }, 0)
      .fromTo(dragState, { targetRotY: -0.42, targetRotX: 0.18 }, { targetRotY: -0.06, targetRotX: 0.04, duration: 1.15 }, 0)
      .fromTo(backdrop.material.uniforms.uPulse, { value: 0.9 }, { value: 0, duration: 1.2 }, 0.1);
  }

  // Update all 3 live CanvasTextures immediately (never block Frame 0 on web font network latency)
  function updateTextures(state, insurer, pulse = false) {
    drawWalletFrontToCanvas(frontCanvas, state, insurer);
    drawWalletBackToCanvas(backCanvas, state, insurer);
    drawLockscreenToCanvas(lockCanvas, state, insurer);
    frontTex.needsUpdate = true;
    backTex.needsUpdate = true;
    lockTex.needsUpdate = true;

    if (pulse && !reducedMotion) {
      gsap.fromTo(
        backdrop.material.uniforms.uPulse,
        { value: 0.75 },
        { value: 0, duration: 0.75, ease: "power2.out", overwrite: "auto" }
      );
      gsap.to(stageRoot.scale, {
        x: 1.028,
        y: 1.028,
        z: 1.028,
        duration: 0.18,
        yoyo: true,
        repeat: 1,
        ease: "power2.inOut",
        overwrite: "auto",
      });
    }
  }

  function flipPass() {
    isFlipped = !isFlipped;
    dragState.targetRotY = 0;
    dragState.targetRotX = 0.04;
    const targetFlip = isFlipped ? Math.PI : 0;
    const baseZ = computeCameraZ(activeMode, container.clientWidth, container.clientHeight);
    const tl = gsap.timeline({ defaults: { ease: "power3.inOut" } });
    tl.to(dragState, { baseFlipY: targetFlip, duration: 0.78, overwrite: "auto" }, 0)
      .to(camera.position, { z: baseZ + 0.55, duration: 0.36, overwrite: "auto" }, 0)
      .to(camera.position, { z: baseZ, duration: 0.36 }, 0.36)
      .fromTo(backdrop.material.uniforms.uPulse, { value: 0.85 }, { value: 0, duration: 0.8 }, 0);
    return isFlipped;
  }

  function setMode(mode) {
    if (mode === activeMode) return;
    activeMode = mode;
    isFlipped = false;
    const isPhone = mode === "phone";
    const targetZ = computeCameraZ(mode, container.clientWidth, container.clientHeight);
    const restRotY = isPhone ? -0.10 : -0.06;

    gsap.killTweensOf([dragState, camera.position, passGroup.scale, phoneGroup.scale]);

    const tl = gsap.timeline({ defaults: { ease: "power3.inOut" } });
    const outgoing = isPhone ? passGroup : phoneGroup;
    const incoming = isPhone ? phoneGroup : passGroup;

    tl.to(outgoing.scale, { x: 0.72, y: 0.72, z: 0.72, duration: 0.24 }, 0)
      .to(camera.position, { z: targetZ, duration: 0.45, overwrite: "auto" }, 0)
      .call(() => {
        outgoing.visible = false;
        dragState.baseFlipY = 0;
        dragState.rotY = restRotY;
        dragState.targetRotY = restRotY;
        dragState.rotX = 0.04;
        dragState.targetRotX = 0.04;
        incoming.visible = true;
        incoming.scale.setScalar(0.8);
      })
      .to(incoming.scale, { x: 1, y: 1, z: 1, duration: 0.42, ease: "back.out(1.25)" })
      .fromTo(backdrop.material.uniforms.uPulse, { value: 0.75 }, { value: 0, duration: 0.65 }, 0.12);
  }

  function resetRotation() {
    gsap.to(dragState, {
      targetRotY: activeMode === "phone" ? -0.10 : -0.06,
      targetRotX: 0.04,
      duration: 0.55,
      ease: "power3.out",
      overwrite: "auto",
    });
  }

  function dispose() {
    ro.disconnect();
    timer.dispose();
    renderer.setAnimationLoop(null);
    frontTex.dispose();
    backTex.dispose();
    lockTex.dispose();
    envTex.dispose();
    bodyGeom.dispose();
    faceGeom.dispose();
    phoneBodyGeom.dispose();
    screenGeom.dispose();
    islandGeom.dispose();
    titaniumEdgeMat.dispose();
    frontFaceMat.dispose();
    backFaceMat.dispose();
    phoneFrameMat.dispose();
    screenMat.dispose();
    backdrop.material.dispose();
    renderer.dispose();
  }

  return {
    playIntro,
    updateTextures,
    flipPass,
    setMode,
    resetRotation,
    dispose,
  };
}
