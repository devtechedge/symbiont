import * as THREE from "three";
import { VerletChain, type Vec3 } from "../creature/verlet";
import { SimplexNoise, layeredNoise } from "../creature/noise";
import { initialMood, stepMood, type MoodState, type MoodInput } from "../creature/moodFsm";
import { isFastStrike, isGentleStroke, stepMetabolism } from "../creature/metabolism";
import { BIOME_PALETTES } from "./biome";
import { QUALITY, effectiveDpr } from "./quality";
import { audio } from "../audio/engine";
import { tickMic } from "../senses/mic";
import { useStore } from "../store";
import type { Biome, Genome, Quality } from "../types";
import bellVert from "./shaders/bell.vert.glsl?raw";
import bellFrag from "./shaders/bell.frag.glsl?raw";
import noiseGlsl from "./shaders/noise.glsl?raw";
import { setupBloomComposer, type ComposerLike } from "./postfx";
import { circadianTint } from "./circadian";

const BELL_RADIUS = 1;

export interface RendererHandle {
  dispose: () => void;
  snapshotPng: () => string;
  setPaused: (p: boolean) => void;
}

export async function createRenderer(canvas: HTMLCanvasElement, host: HTMLElement): Promise<RendererHandle> {
  const gl2 = canvas.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "high-performance" });
  if (!gl2) throw new Error("WebGL2 not available");

  const renderer = new THREE.WebGLRenderer({
    canvas,
    context: gl2,
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.setClearColor(0x060912, 1);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x081022, 0.05);

  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  camera.position.set(0, 0.4, 5.2);

  // damped orbit state
  const orbit = { theta: 0, phi: 1.1, radius: 5.2, targetTheta: 0, targetPhi: 1.1, targetRadius: 5.2, damping: 0.12 };

  const noise = new SimplexNoise(1337);
  let store = useStore.getState();
  const genome: Genome = store.genome;
  let quality: Quality = genome.quality;
  let biome: Biome = genome.biome;
  let palette = BIOME_PALETTES[biome];

  // ---- bell ----
  const q = QUALITY[quality];
  const bellGeo = new THREE.IcosahedronGeometry(BELL_RADIUS, Math.max(1, Math.floor(q.bellSegments / 8)));
  // scale uv not needed
  const bellMat = new THREE.ShaderMaterial({
    vertexShader: noiseGlsl + "\n" + bellVert,
    fragmentShader: bellFrag,
    uniforms: {
      uTime: { value: 0 },
      uBreath: { value: genome.breathRate },
      uBreathPhase: { value: 0 },
      uDisp: { value: 0.5 },
      uNoiseScale: { value: 1.3 },
      uCurrent: { value: new THREE.Vector3() },
      uColor: { value: palette.color.clone() },
      uRim: { value: palette.rim.clone() },
      uEmissive: { value: palette.emissive.clone() },
      uPulse: { value: 0 },
      uGlow: { value: genome.glow },
      uRoomLight: { value: 0.5 },
    },
  });
  const bell = new THREE.Mesh(bellGeo, bellMat);
  bell.scale.setScalar(genome.scale);
  scene.add(bell);

  // ---- tentacles (verlet chains rendered as lines) ----
  let chains: VerletChain[] = [];
  let tentacleLines: THREE.Line[] = [];
  const tentacleMat = new THREE.LineBasicMaterial({ color: palette.rim, transparent: true, opacity: 0.85 });
  function rebuildTentacles(count: number): void {
    for (const l of tentacleLines) {
      scene.remove(l);
      l.geometry.dispose();
    }
    tentacleLines = [];
    chains = [];
    const segs = QUALITY[quality].tentacleSegments;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const anchor: Vec3 = { x: Math.cos(a) * 0.55, y: -0.45, z: Math.sin(a) * 0.55 };
      const chain = new VerletChain(anchor, {
        count: segs,
        length: 2.2 + (i % 3) * 0.3,
        stiffness: 0.9,
        drag: 0.86,
        buoyancy: 0.18,
        current: { x: 0, y: 0, z: 0 },
        currentStrength: genome.currentStrength,
      });
      chains.push(chain);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(segs * 3), 3));
      const line = new THREE.Line(geo, tentacleMat);
      line.frustumCulled = false;
      tentacleLines.push(line);
      scene.add(line);
    }
  }
  rebuildTentacles(genome.tentacleCount);

  // ---- plankton (instanced) ----
  const planktonGeo = new THREE.SphereGeometry(0.015, 6, 6);
  const planktonMat = new THREE.MeshBasicMaterial({ color: palette.plankton, transparent: true, opacity: 0.8 });
  let planktonCount = QUALITY[quality].planktonCount;
  let plankton = new THREE.InstancedMesh(planktonGeo, planktonMat, planktonCount);
  scene.add(plankton);
  let planktonData: Float32Array = seedPlankton(planktonCount);
  const planktonDensityScale = 1;

  // ---- marine snow ----
  const snowGeo = new THREE.BufferGeometry();
  const snowCount = QUALITY[quality].snowCount;
  const snowPos = new Float32Array(snowCount * 3);
  seedSnow(snowPos, snowCount);
  snowGeo.setAttribute("position", new THREE.BufferAttribute(snowPos, 3));
  const snowMat = new THREE.PointsMaterial({ color: palette.snow, size: 0.02, transparent: true, opacity: 0.5, sizeAttenuation: true });
  const snow = new THREE.Points(snowGeo, snowMat);
  scene.add(snow);

  // ---- volumetric god-ray shafts (additive cones) ----
  const godrayMat = new THREE.MeshBasicMaterial({
    color: palette.godray,
    transparent: true,
    opacity: 0.045,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const godrays: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.2, 8, 16, 1, true), godrayMat);
    cone.position.set((i - 2) * 1.4, 5, -2 - i * 0.4);
    cone.rotation.x = Math.PI;
    scene.add(cone);
    godrays.push(cone);
  }

  // ---- lazy selective bloom ----
  let composer: ComposerLike | null = null;
  let bloomPass: { strength: number } | null = null;
  async function setupComposer(): Promise<void> {
    if (!QUALITY[quality].bloom) {
      composer = null;
      bloomPass = null;
      return;
    }
    const result = await setupBloomComposer(renderer, scene, camera, host.clientWidth, host.clientHeight, QUALITY[quality].bloomStrength);
    if (result) {
      composer = result.composer;
      bloomPass = result.bloom;
      resize();
    } else {
      composer = null;
      bloomPass = null;
    }
  }
  void setupComposer();

  // ---- sizing ----
  let width = 0;
  let height = 0;
  function resize(): void {
    const w = host.clientWidth || 1;
    const h = host.clientHeight || 1;
    if (w === width && h === height) return;
    width = w;
    height = h;
    const dpr = effectiveDpr(quality);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    composer?.setSize(w, h);
  }
  const ro = new ResizeObserver(() => resize());
  ro.observe(host);
  resize();

  // ---- interaction ----
  const pointer = { x: 0, y: 0, ndcX: 0, ndcY: 0, down: false, speed: 0, lastX: 0, lastY: 0, active: false, lastMove: performance.now() };
  let proximity = 0;
  let strokeAccum = 0;
  let strokeRate = 0;
  let dragging = false;
  let lastDragX = 0;
  let lastDragY = 0;

  const raycaster = new THREE.Raycaster();
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const hit = new THREE.Vector3();
  const pointerWorld = new THREE.Vector3(999, 999, 999);

  function onPointerMove(ev: PointerEvent): void {
    const rect = canvas.getBoundingClientRect();
    const nx = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -(((ev.clientY - rect.top) / rect.height) * 2 - 1);
    const dt = Math.max(1, performance.now() - pointer.lastMove) / 1000;
    const dx = nx - pointer.ndcX;
    const dy = ny - pointer.ndcY;
    pointer.speed = Math.hypot(dx, dy) / dt;
    pointer.ndcX = nx;
    pointer.ndcY = ny;
    pointer.active = true;
    pointer.lastMove = performance.now();
    raycaster.setFromCamera(new THREE.Vector2(nx, ny), camera);
    if (raycaster.ray.intersectPlane(plane, hit)) {
      pointerWorld.copy(hit);
      const d = hit.length();
      proximity = Math.max(0, Math.min(1, 1 - d / 3.5));
      // stroke accumulation
      if (isGentleStroke(pointer.speed, proximity)) strokeAccum += pointer.speed * dt * 8;
      // fast strike recoil + startle
      if (isFastStrike(pointer.speed, proximity)) {
        for (const c of chains) c.target = null;
        useStore.getState().setMotion(1);
        audio.chime("startled");
        // recoil
        const recoil = hit.clone().normalize().multiplyScalar(0.6);
        for (const c of chains) {
          // nudge prev to inject velocity
          for (let i = 1; i < c.points.length; i++) {
            c.prev[i]!.x -= recoil.x * 0.02;
            c.prev[i]!.y -= recoil.y * 0.02;
          }
        }
      }
    }
    if (dragging) {
      orbit.targetTheta -= (ev.clientX - lastDragX) * 0.005;
      orbit.targetPhi = clamp(orbit.targetPhi - (ev.clientY - lastDragY) * 0.005, 0.15, Math.PI - 0.15);
      lastDragX = ev.clientX;
      lastDragY = ev.clientY;
    }
  }

  function onPointerDown(ev: PointerEvent): void {
    dragging = true;
    lastDragX = ev.clientX;
    lastDragY = ev.clientY;
    pointer.down = true;
    canvas.setPointerCapture?.(ev.pointerId);
    // arm audio on first gesture
    void audio.arm().then(() => useStore.getState().setAudioArmed(true));
  }
  function onPointerUp(ev: PointerEvent): void {
    dragging = false;
    pointer.down = false;
    canvas.releasePointerCapture?.(ev.pointerId);
  }
  function onPointerLeave(): void {
    pointer.active = false;
    proximity = 0;
    pointerWorld.set(999, 999, 999);
  }
  function onWheel(ev: WheelEvent): void {
    ev.preventDefault();
    orbit.targetRadius = clamp(orbit.targetRadius + ev.deltaY * 0.002, 2.4, 12);
  }

  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointerleave", onPointerLeave);
  canvas.addEventListener("wheel", onWheel, { passive: false });

  // keyboard pan/orbit for full keyboard operability
  function onKeyDown(ev: KeyboardEvent): void {
    const step = 0.08;
    switch (ev.key) {
      case "ArrowLeft": orbit.targetTheta -= step; break;
      case "ArrowRight": orbit.targetTheta += step; break;
      case "ArrowUp": orbit.targetPhi = clamp(orbit.targetPhi - step, 0.15, Math.PI - 0.15); break;
      case "ArrowDown": orbit.targetPhi = clamp(orbit.targetPhi + step, 0.15, Math.PI - 0.15); break;
      case "+": case "=": orbit.targetRadius = clamp(orbit.targetRadius - 0.3, 2.4, 12); break;
      case "-": orbit.targetRadius = clamp(orbit.targetRadius + 0.3, 2.4, 12); break;
      default: break;
    }
  }
  canvas.addEventListener("keydown", onKeyDown);

  // ---- context loss ----
  let paused = false;
  function onContextLost(ev: Event): void {
    ev.preventDefault();
    paused = true;
  }
  async function onContextRestored(): Promise<void> {
    paused = false;
    // rebuild essential GPU resources
    bellMat.needsUpdate = true;
    tentacleMat.needsUpdate = true;
    planktonMat.needsUpdate = true;
    snowMat.needsUpdate = true;
    await setupComposer();
  }
  canvas.addEventListener("webglcontextlost", onContextLost);
  canvas.addEventListener("webglcontextrestored", () => void onContextRestored());

  // ---- visibility ----
  function onVisibility(): void {
    paused = document.visibilityState !== "visible";
  }
  document.addEventListener("visibilitychange", onVisibility);

  // ---- FSM + metabolism + loop ----
  let moodState: MoodState = initialMood(0);
  let lastT = performance.now();
  const startT = performance.now();
  let lastInteraction = performance.now();
  let raf = 0;
  let frameCount = 0;
  let lastFpsT = performance.now();
  let drawCalls = 0;
  let lastMoodChime: string = moodState.mood;

  function syncFromStore(): void {
    store = useStore.getState();
    const g = store.genome;
    if (g.tentacleCount !== chains.length) rebuildTentacles(g.tentacleCount);
    if (g.quality !== quality) {
      quality = g.quality;
      void setupComposer();
      resize();
    }
    if (g.biome !== biome) {
      biome = g.biome;
      palette = BIOME_PALETTES[biome];
      bellMat.uniforms.uColor!.value.copy(palette.color);
      bellMat.uniforms.uRim!.value.copy(palette.rim);
      bellMat.uniforms.uEmissive!.value.copy(palette.emissive);
      tentacleMat.color.copy(palette.rim);
      planktonMat.color.copy(palette.plankton);
      snowMat.color.copy(palette.snow);
      godrayMat.color.copy(palette.godray);
      scene.background = palette.background.clone();
      (scene.fog as THREE.FogExp2).color.copy(palette.fog);
      renderer.setClearColor(palette.background, 1);
    }
    bellMat.uniforms.uGlow!.value = g.glow;
    bellMat.uniforms.uBreath!.value = g.breathRate;
    bellMat.uniforms.uDisp!.value = 0.5 * g.scale;
    bell.scale.setScalar(g.scale);
    if (bloomPass) bloomPass.strength = QUALITY[quality].bloomStrength * (0.5 + g.bloom);
    // plankton density scales visible count
    const want = Math.floor(QUALITY[quality].planktonCount * (0.3 + g.planktonDensity * 1.2) * planktonDensityScale);
    if (want !== planktonCount) rebuildPlankton(want);
  }

  function rebuildPlankton(count: number): void {
    scene.remove(plankton);
    plankton.dispose();
    planktonCount = Math.max(1, count);
    plankton = new THREE.InstancedMesh(planktonGeo, planktonMat, planktonCount);
    planktonData = seedPlankton(planktonCount);
    scene.add(plankton);
  }

  const tmpMat = new THREE.Matrix4();
  const tmpPos = new THREE.Vector3();

  function animate(now: number): void {
    raf = requestAnimationFrame(animate);
    if (paused) {
      lastT = now;
      return;
    }
    syncFromStore();
    tickMic();
    store = useStore.getState();
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    const t = (now - startT) / 1000;
    const calm = store.calm || store.reducedMotion;
    const speedScale = calm ? 0.35 : 1;

    // damped orbit
    orbit.theta += (orbit.targetTheta - orbit.theta) * orbit.damping;
    orbit.phi += (orbit.targetPhi - orbit.phi) * orbit.damping;
    orbit.radius += (orbit.targetRadius - orbit.radius) * orbit.damping;
    const sinPhi = Math.sin(orbit.phi);
    camera.position.set(
      orbit.radius * sinPhi * Math.sin(orbit.theta),
      orbit.radius * Math.cos(orbit.phi),
      orbit.radius * sinPhi * Math.cos(orbit.theta),
    );
    camera.lookAt(0, 0, 0);

    // current forces incl device tilt
    const tilt = store.currentTilt;
    const curStrength = store.genome.currentStrength;
    const current: Vec3 = {
      x: (tilt.x + noise.fbm(t * 0.1, 0, 0, 2) * 0.5) * curStrength,
      y: (noise.fbm(0, t * 0.1, 0, 2) * 0.3) * curStrength,
      z: (tilt.y + noise.fbm(0, 0, t * 0.1, 2) * 0.5) * curStrength,
    };
    bellMat.uniforms.uCurrent!.value.set(current.x, current.y, current.z);

    // procedural respiration
    const breathRate = store.genome.breathRate * speedScale;
    const breathPhase = (t * breathRate) % 1;
    bellMat.uniforms.uBreathPhase!.value = breathPhase;
    bellMat.uniforms.uTime!.value = t * speedScale;
    const breathAmount = Math.sin(breathPhase * Math.PI * 2) * 0.5 + 0.5;
    audio.breathe(breathAmount, calm ? 0.25 : 0.5);
    audio.react(store.bands);

    // pulse map: combine breath + audio + mood
    const audioPulse = store.bands.level;
    bellMat.uniforms.uPulse!.value = (breathPhase + audioPulse * 0.4 + (store.mood === "startled" ? 0.3 : 0)) % 1;
    bellMat.uniforms.uRoomLight!.value = store.roomLuminance;
    // circadian tint follows visitor local clock
    const nowDate = new Date();
    const circ = circadianTint(nowDate.getHours() + nowDate.getMinutes() / 60);
    const emissive = palette.emissive.clone();
    emissive.lerp(new THREE.Color(circ.warmth > 0.5 ? "#ffb454" : "#8a5cf6"), 0.18 * circ.warmth + 0.1 * (1 - circ.warmth));
    emissive.multiplyScalar(circ.intensity);
    bellMat.uniforms.uEmissive!.value.copy(emissive);

    // ---- tentacles verlet ----
    const reachTarget = pointer.active ? { x: pointerWorld.x, y: pointerWorld.y, z: pointerWorld.z } : null;
    for (let i = 0; i < chains.length; i++) {
      const chain = chains[i]!;
      const a = (i / chains.length) * Math.PI * 2 + t * 0.05 * speedScale;
      const r = 0.55 * store.genome.scale;
      chain.setAnchor({ x: Math.cos(a) * r, y: -0.45 * store.genome.scale, z: Math.sin(a) * r });
      // anchor follows bell breath slightly
      chain.params.current = current;
      chain.params.currentStrength = curStrength;
      // reach toward cursor scaled by proximity; recoil handled on strike
      chain.target = reachTarget ? { x: reachTarget.x, y: reachTarget.y, z: reachTarget.z } : null;
      // layered noise on rest length for organic idle
      const n = layeredNoise(noise, i * 0.7, t * 0.3, 0, t);
      chain.params.length = (2.2 + (i % 3) * 0.3) * (1 + n * 0.06);
      chain.step(dt * speedScale * (calm ? 0.5 : 1));
      const line = tentacleLines[i]!;
      const arr = (line.geometry.getAttribute("position") as THREE.BufferAttribute).array as Float32Array;
      for (let p = 0; p < chain.points.length; p++) {
        const pt = chain.points[p]!;
        arr[p * 3] = pt.x;
        arr[p * 3 + 1] = pt.y;
        arr[p * 3 + 2] = pt.z;
      }
      (line.geometry.getAttribute("position") as THREE.BufferAttribute).needsUpdate = true;
    }

    // ---- plankton drift ----
    updatePlankton(dt * speedScale, current, t);
    // ---- marine snow ----
    updateSnow(dt * speedScale);
    // ---- godrays ----
    for (let i = 0; i < godrays.length; i++) {
      const g = godrays[i]!;
      g.rotation.z = Math.sin(t * 0.1 + i) * 0.05;
      (g.material as THREE.MeshBasicMaterial).opacity = QUALITY[quality].godrays ? 0.035 + store.roomLuminance * 0.03 : 0;
      g.visible = QUALITY[quality].godrays;
    }

    // ---- FSM + metabolism ----
    const idleSeconds = (now - lastInteraction) / 1000;
    strokeAccum *= 0.9;
    strokeRate = Math.min(1, strokeAccum);
    useStore.getState().setStrokeRate(strokeRate);
    if (proximity > 0.3 || store.bands.level > 0.1 || store.motion > 0.2) lastInteraction = now;
    useStore.getState().setProximity(proximity);

    const moodInput: MoodInput = {
      vitals: store.vitals,
      motion: Math.max(store.motion, store.vision.motion),
      onset: store.bands.level > 0.55 ? store.bands.level : 0,
      strokeRate,
      proximity,
      startleImpulse: false,
      humSustained: store.humSustained,
      idleSeconds,
    };
    const prevMood = moodState.mood;
    moodState = stepMood(moodState, moodInput, t, calm);
    if (moodState.mood !== prevMood) {
      useStore.getState().setMood(moodState.mood);
      if (moodState.mood !== lastMoodChime) {
        audio.chime(moodState.mood);
        lastMoodChime = moodState.mood;
      }
    }

    const stimulation = clamp01(proximity + store.bands.level + store.vision.motion);
    const vitals = stepMetabolism(store.vitals, {
      dt,
      stimulation,
      stroking: strokeRate,
      resting: moodState.mood === "resting",
      idleSeconds,
    });
    // bond persisted separately; keep runtime bond in sync
    useStore.getState().setVitals(vitals);
    // decay transient motion
    useStore.getState().setMotion(store.motion * 0.9);

    // room light adaptation from webcam
    // (store.roomLuminance set by camera sense)

    // ---- render ----
    if (composer) composer.render();
    else renderer.render(scene, camera);
    drawCalls = renderer.info.render.calls;
    useStore.getState().setDrawCalls(drawCalls);

    // fps
    frameCount++;
    if (now - lastFpsT > 500) {
      useStore.getState().setFps(Math.round(frameCount / ((now - lastFpsT) / 1000)));
      frameCount = 0;
      lastFpsT = now;
    }

    // persist bond occasionally
    if (Math.floor(t) % 5 === 0) useStore.getState().setBond(vitals.bond);
  }

  function updatePlankton(dt: number, current: Vec3, t: number): void {
    for (let i = 0; i < planktonCount; i++) {
      const idx = i * 4;
      // [x,y,z,phase]
      const x = planktonData[idx] ?? 0;
      const y = planktonData[idx + 1] ?? 0;
      const z = planktonData[idx + 2] ?? 0;
      const phase = planktonData[idx + 3] ?? 0;
      const nx = x + current.x * dt * 0.3 + Math.sin(t * 0.3 + phase) * 0.0008;
      const ny = y + current.y * dt * 0.2 + 0.0004 * dt * 60 * 0.016; // gentle upward drift
      const nz = z + current.z * dt * 0.3;
      // wrap
      const wx = wrap(nx, -6, 6);
      const wy = wrap(ny, -4, 4);
      const wz = wrap(nz, -6, 6);
      planktonData[idx] = wx;
      planktonData[idx + 1] = wy;
      planktonData[idx + 2] = wz;
      tmpPos.set(wx, wy, wz);
      tmpMat.makeTranslation(wx, wy, wz);
      plankton.setMatrixAt(i, tmpMat);
    }
    plankton.instanceMatrix.needsUpdate = true;
  }

  function updateSnow(dt: number): void {
    const arr = snowGeo.getAttribute("position") as THREE.BufferAttribute;
    const a = arr.array as Float32Array;
    for (let i = 0; i < snowCount; i++) {
      a[i * 3 + 1]! -= dt * 0.15; // fall
      a[i * 3]! += Math.sin(i + a[i * 3 + 1]!) * 0.0003;
      if (a[i * 3 + 1]! < -4) a[i * 3 + 1] = 4;
    }
    arr.needsUpdate = true;
  }

  raf = requestAnimationFrame(animate);

  // initial background
  scene.background = palette.background.clone();

  return {
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointerleave", onPointerLeave);
      canvas.removeEventListener("wheel", onWheel);
      canvas.removeEventListener("keydown", onKeyDown);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      document.removeEventListener("visibilitychange", onVisibility);
      for (const l of tentacleLines) l.geometry.dispose();
      tentacleMat.dispose();
      bellGeo.dispose();
      bellMat.dispose();
      planktonGeo.dispose();
      planktonMat.dispose();
      plankton.dispose();
      snowGeo.dispose();
      snowMat.dispose();
      godrayMat.dispose();
      for (const g of godrays) g.geometry.dispose();
      composer?.dispose?.();
      renderer.dispose();
      renderer.forceContextLoss?.();
    },
    snapshotPng() {
      // render once then read pixels
      if (composer) composer.render();
      else renderer.render(scene, camera);
      return canvas.toDataURL("image/png");
    },
    setPaused(p: boolean) {
      paused = p;
    },
  };
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}
function clamp01(v: number): number {
  return clamp(v, 0, 1);
}
function wrap(v: number, lo: number, hi: number): number {
  const range = hi - lo;
  return (((v - lo) % range) + range) % range + lo;
}

function seedPlankton(count: number): Float32Array {
  const data = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    data[i * 4] = (Math.random() * 2 - 1) * 6;
    data[i * 4 + 1] = (Math.random() * 2 - 1) * 4;
    data[i * 4 + 2] = (Math.random() * 2 - 1) * 6;
    data[i * 4 + 3] = Math.random() * Math.PI * 2;
  }
  return data;
}

function seedSnow(arr: Float32Array, count: number): void {
  for (let i = 0; i < count; i++) {
    arr[i * 3] = (Math.random() * 2 - 1) * 6;
    arr[i * 3 + 1] = (Math.random() * 2 - 1) * 4;
    arr[i * 3 + 2] = (Math.random() * 2 - 1) * 6;
  }
}
