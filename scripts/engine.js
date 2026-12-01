import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildHypercar } from './hypercar.js';

/**
 * VALKYRIA V12 — Showroom Engine
 * RoomEnvironment HDR reflections, 3 switchable atmospheres,
 * 360° studio light-bar rig, laminar wind-tunnel ribbons, and Web Audio V12.
 */

const CAMERA_PRESETS = {
  hero:    { pos: [4.25, 1.55, 3.65], target: [0.0, 0.58, 0.0] },
  wheel:   { pos: [2.35, 0.58, 2.25], target: [0.88, 0.36, 1.42] },
  aero:    { pos: [-3.45, 1.45, -3.55], target: [0.0, 0.68, -1.35] },
  top:     { pos: [0.01, 5.85, 0.65], target: [0.0, 0.35, 0.0] },
  cockpit: { pos: [0.95, 1.38, -0.15], target: [0.0, 0.65, 0.35] },
  atelier: { pos: [3.95, 1.50, 3.35], target: [0.0, 0.42, 0.0] },
};

const RIM_FINISHES = {
  titanium: { color: 0xd0d4da, roughness: 0.16 },
  bronze:   { color: 0xc29b59, roughness: 0.22 },
  stealth:  { color: 0x1a1c20, roughness: 0.42 },
};

export function createShowroomEngine(canvas) {
  if (!canvas) return null;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const state = {
    env: 'rotunda',
    doorsOpen: false,
    wingDeployed: false,
    windTunnel: false,
    xray: false,
    speed: 0,
    lightAngle: 42,
    freeOrbit: false,
    engineRunning: false,
    ignitionFlash: 0,
    revBoost: 0,
    time: 0,
    isPaused: false,
    cameraTweenActive: false,
  };

  // ------------------------------------------------------------------------
  // 1. Renderer & Procedural HDR Studio IBL (RoomEnvironment)
  // ------------------------------------------------------------------------
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true,
  });
  const getDpr = () => Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(getDpr());
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#efeae1');
  scene.fog = new THREE.Fog('#efeae1', 12, 34);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;

  const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 80);
  camera.position.set(...CAMERA_PRESETS.hero.pos);

  const controls = new OrbitControls(camera, canvas);
  controls.target.set(...CAMERA_PRESETS.hero.target);
  controls.enableDamping = true;
  controls.dampingFactor = 0.065;
  controls.enablePan = false;
  controls.enableZoom = false; // Enabled in Free 360° Studio mode so page scroll never fights
  controls.maxPolarAngle = Math.PI * 0.485;
  controls.minDistance = 2.1;
  controls.maxDistance = 9.5;
  controls.update();

  // ------------------------------------------------------------------------
  // 2. Sculpted Hypercar + Ground Stage + Studio Light-Bar Rig
  // ------------------------------------------------------------------------
  const car = buildHypercar();
  scene.add(car.root);

  // Subtle floor grid/radial markings texture
  function createFloorTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 512, 512);
    ctx.strokeStyle = 'rgba(128,128,128,0.18)';
    ctx.lineWidth = 1.5;
    for (let x = 0; x <= 512; x += 64) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 512); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, x); ctx.lineTo(512, x); ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(16, 16);
    return tex;
  }

  const floorTex = createFloorTexture();
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0xe7e1d6,
    map: floorTex,
    roughness: 0.45,
    metalness: 0.12,
  });
  const floorMesh = new THREE.Mesh(new THREE.CircleGeometry(28, 64), floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.receiveShadow = true;
  scene.add(floorMesh);

  // Architectural Rotunda Pedestal Ring
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xc2854e,
    metalness: 0.65,
    roughness: 0.35,
  });
  const rotundaRing = new THREE.Mesh(new THREE.RingGeometry(2.95, 3.01, 72), ringMat);
  rotundaRing.rotation.x = -Math.PI / 2;
  rotundaRing.position.y = 0.004;
  scene.add(rotundaRing);

  // Lights
  const hemiLight = new THREE.HemisphereLight(0xfff6ea, 0x8e867a, 0.85);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff4e2, 2.4);
  keyLight.position.set(5, 8, 5);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 22;
  keyLight.shadow.camera.left = -4;
  keyLight.shadow.camera.right = 4;
  keyLight.shadow.camera.top = 4;
  keyLight.shadow.camera.bottom = -4;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  // Draggable 360° Overhead Studio Light-Bar Rig
  const studioBarGroup = new THREE.Group();
  scene.add(studioBarGroup);

  const studioBarMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.04, 4.4),
    new THREE.MeshBasicMaterial({ color: 0xfff8eb })
  );
  studioBarMesh.position.set(0, 3.4, 0);
  studioBarGroup.add(studioBarMesh);

  const studioSpot = new THREE.SpotLight(0xfff6e5, 8, 18, Math.PI * 0.35, 0.65, 1.2);
  studioSpot.position.set(0, 3.35, 0);
  studioBarGroup.add(studioSpot);

  // Forward Laser Headlight Floor Spots
  const headSpotL = new THREE.SpotLight(0xeef6ff, 0, 16, Math.PI * 0.22, 0.6, 1.4);
  headSpotL.position.set(0.68, 0.48, 2.22);
  headSpotL.target.position.set(0.7, 0.0, 9.0);
  scene.add(headSpotL, headSpotL.target);

  const headSpotR = new THREE.SpotLight(0xeef6ff, 0, 16, Math.PI * 0.22, 0.6, 1.4);
  headSpotR.position.set(-0.68, 0.48, 2.22);
  headSpotR.target.position.set(-0.7, 0.0, 9.0);
  scene.add(headSpotR, headSpotR.target);

  // ------------------------------------------------------------------------
  // 3. Laminar Wind-Tunnel Airflow Streamlines (180 Tracer Streaks)
  // ------------------------------------------------------------------------
  const STREAM_COUNT = 180;
  const streamGeo = new THREE.BufferGeometry();
  const streamPositions = new Float32Array(STREAM_COUNT * 6); // 2 vertices per streak line
  const streamSeeds = [];

  for (let i = 0; i < STREAM_COUNT; i++) {
    streamSeeds.push({
      z: -3.5 + Math.random() * 7.0,
      x: (Math.random() - 0.5) * 2.1,
      laneOffset: 0.05 + Math.random() * 0.24,
      speed: 3.8 + Math.random() * 2.6,
    });
  }
  streamGeo.setAttribute('position', new THREE.BufferAttribute(streamPositions, 3));
  const streamMat = new THREE.LineBasicMaterial({
    color: 0x59d2ff,
    transparent: true,
    opacity: 0.0,
  });
  const streamLines = new THREE.LineSegments(streamGeo, streamMat);
  streamLines.visible = false;
  scene.add(streamLines);

  function aeroProfileY(z, absX) {
    if (absX > 0.96) return 0.24;
    if (z > 2.3 || z < -2.35) return 0.26;
    if (z > 0.85) return 0.25 + (2.3 - z) * 0.31;
    if (z > -0.25) return 0.70 + (0.85 - z) * 0.42;
    if (z > -1.35) return 1.16 - (-0.25 - z) * 0.28;
    return 0.85 - (-1.35 - z) * 0.14;
  }

  function updateWindStream(dt) {
    const show = state.windTunnel || state.speed > 130;
    streamLines.visible = show;
    if (!show) return;

    const alpha = state.windTunnel ? 0.68 : Math.min(0.75, (state.speed - 130) / 200);
    streamMat.opacity += (alpha - streamMat.opacity) * Math.min(1, dt * 6);
    const speedScale = 1 + (state.speed / 340) * 1.8;

    for (let i = 0; i < STREAM_COUNT; i++) {
      const s = streamSeeds[i];
      s.z -= s.speed * speedScale * dt;
      if (s.z < -3.6) s.z = 3.5;

      const absX = Math.abs(s.x);
      const y1 = aeroProfileY(s.z, absX) + s.laneOffset;
      const z2 = s.z + 0.26;
      const y2 = aeroProfileY(z2, absX) + s.laneOffset;

      const idx = i * 6;
      streamPositions[idx] = s.x;
      streamPositions[idx + 1] = y1;
      streamPositions[idx + 2] = s.z;
      streamPositions[idx + 3] = s.x;
      streamPositions[idx + 4] = y2;
      streamPositions[idx + 5] = z2;
    }
    streamGeo.attributes.position.needsUpdate = true;
  }

  // ------------------------------------------------------------------------
  // 4. Web Audio V12 Engine Synthesizer (Zero External Audio Dependencies!)
  // ------------------------------------------------------------------------
  let audioCtx = null;
  let v12Oscs = [];
  let v12Filter = null;
  let v12Master = null;

  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }

  function startV12Loop() {
    const ctx = ensureAudio();
    if (!ctx || v12Oscs.length) return;

    v12Master = ctx.createGain();
    v12Master.gain.setValueAtTime(0.001, ctx.currentTime);
    v12Master.gain.exponentialRampToValueAtTime(0.11, ctx.currentTime + 0.45);

    v12Filter = ctx.createBiquadFilter();
    v12Filter.type = 'lowpass';
    v12Filter.frequency.setValueAtTime(340, ctx.currentTime);
    v12Filter.Q.value = 3.2;

    v12Filter.connect(v12Master);
    v12Master.connect(ctx.destination);

    // Multi-harmonic V12 firing chord
    const ratios = [
      { freq: 44, type: 'sawtooth', gain: 0.45 },
      { freq: 66, type: 'sawtooth', gain: 0.35 },
      { freq: 88, type: 'triangle', gain: 0.30 },
      { freq: 132, type: 'sawtooth', gain: 0.16 },
    ];

    ratios.forEach((r) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = r.type;
      osc.frequency.setValueAtTime(r.freq, ctx.currentTime);
      g.gain.value = r.gain;
      osc.connect(g);
      g.connect(v12Filter);
      osc.start();
      v12Oscs.push({ osc, baseFreq: r.freq });
    });
  }

  function triggerRevAudio(peakMult = 2.8, duration = 1.4) {
    if (!state.engineRunning) startV12Loop();
    const ctx = ensureAudio();
    if (!ctx || !v12Oscs.length) return;

    const now = ctx.currentTime;
    v12Oscs.forEach(({ osc, baseFreq }) => {
      osc.frequency.cancelScheduledValues(now);
      osc.frequency.setValueAtTime(osc.frequency.value, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * peakMult, now + 0.38);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * (1 + (state.speed / 340) * 1.4), now + duration);
    });

    v12Filter.frequency.cancelScheduledValues(now);
    v12Filter.frequency.setValueAtTime(v12Filter.frequency.value, now);
    v12Filter.frequency.exponentialRampToValueAtTime(1450, now + 0.35);
    v12Filter.frequency.exponentialRampToValueAtTime(320 + (state.speed / 340) * 650, now + duration);
  }

  function updateEnginePitch() {
    if (!audioCtx || !v12Oscs.length || !state.engineRunning) return;
    const speedFactor = 1 + (state.speed / 340) * 1.65;
    const now = audioCtx.currentTime;
    v12Oscs.forEach(({ osc, baseFreq }) => {
      osc.frequency.setTargetAtTime(baseFreq * speedFactor, now, 0.08);
    });
    v12Filter.frequency.setTargetAtTime(300 + (state.speed / 340) * 850, now, 0.08);
  }

  // ------------------------------------------------------------------------
  // 5. Camera Tween & Environment Switcher
  // ------------------------------------------------------------------------
  const targetCamPos = new THREE.Vector3(...CAMERA_PRESETS.hero.pos);
  const targetLookAt = new THREE.Vector3(...CAMERA_PRESETS.hero.target);

  function setEnvironment(envName) {
    state.env = envName;
    document.body.setAttribute('data-env', envName);

    if (envName === 'rotunda') {
      scene.background.set('#efeae1');
      scene.fog.color.set('#efeae1');
      floorMat.color.set('#e7e1d6');
      floorMat.roughness = 0.45;
      floorMat.metalness = 0.12;
      rotundaRing.visible = true;
      keyLight.intensity = 2.4;
      keyLight.color.set('#fff4e2');
      hemiLight.intensity = 0.85;
      renderer.toneMappingExposure = 1.15;
      studioBarMesh.visible = true;
      studioSpot.intensity = 6;
      streamMat.color.set('#c2854e');
    } else if (envName === 'saltflat') {
      scene.background.set('#dce4e8');
      scene.fog.color.set('#dce4e8');
      floorMat.color.set('#cfdbe2');
      floorMat.roughness = 0.16;
      floorMat.metalness = 0.42;
      rotundaRing.visible = false;
      keyLight.intensity = 2.0;
      keyLight.color.set('#f4fbff');
      hemiLight.intensity = 1.05;
      renderer.toneMappingExposure = 1.18;
      studioBarMesh.visible = false;
      studioSpot.intensity = 4;
      streamMat.color.set('#3fa7d6');
    } else {
      // Night Vault
      scene.background.set('#090a0d');
      scene.fog.color.set('#090a0d');
      floorMat.color.set('#101216');
      floorMat.roughness = 0.18;
      floorMat.metalness = 0.52;
      rotundaRing.visible = true;
      keyLight.intensity = 0.55;
      keyLight.color.set('#d8b476');
      hemiLight.intensity = 0.35;
      renderer.toneMappingExposure = 1.25;
      studioBarMesh.visible = true;
      studioSpot.intensity = 16;
      streamMat.color.set('#d8b476');
    }
  }

  // ------------------------------------------------------------------------
  // 6. Render Loop & Lifecycle
  // ------------------------------------------------------------------------
  const clock = new THREE.Clock();
  let rafId = null;

  function tick() {
    if (state.isPaused) {
      rafId = null;
      return;
    }

    const dt = Math.min(clock.getDelta(), 0.05);
    state.time += dt;
    state.ignitionFlash = Math.max(0, state.ignitionFlash - dt * 1.4);
    state.revBoost = Math.max(0, state.revBoost - dt * 1.2);

    // Smooth camera preset / scroll rail transition
    if (state.cameraTweenActive) {
      camera.position.lerp(targetCamPos, Math.min(1, dt * 4.5));
      controls.target.lerp(targetLookAt, Math.min(1, dt * 5.0));
      if (camera.position.distanceTo(targetCamPos) < 0.04) {
        state.cameraTweenActive = false;
      }
    }

    // Studio Light-Bar Rotation
    studioBarGroup.rotation.y = THREE.MathUtils.degToRad(state.lightAngle);

    // Headlight beam intensity in Night Vault or when ignited
    const beamPower = state.env === 'vault' || state.engineRunning ? (state.env === 'vault' ? 14 : 5) : 0;
    headSpotL.intensity += (beamPower - headSpotL.intensity) * Math.min(1, dt * 6);
    headSpotR.intensity = headSpotL.intensity;

    // Scroll wet floor texture proportionally to proving speed
    if (state.speed > 0) {
      floorTex.offset.y -= (state.speed / 340) * 1.6 * dt;
    }

    car.update(dt, state);
    updateWindStream(dt);
    controls.update();
    renderer.render(scene, camera);

    if (!prefersReducedMotion) {
      rafId = requestAnimationFrame(tick);
    }
  }

  const onResize = () => {
    camera.aspect = window.innerWidth / Math.max(window.innerHeight, 1);
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(getDpr());
    renderer.setSize(window.innerWidth, window.innerHeight, false);
  };

  const onVisibility = () => {
    state.isPaused = document.hidden;
    if (!state.isPaused && !prefersReducedMotion && !rafId) {
      clock.start();
      tick();
    }
  };

  // Stop scroll camera tween immediately if user manually grabs 3D orbit
  controls.addEventListener('start', () => {
    state.cameraTweenActive = false;
  });

  window.addEventListener('resize', onResize, { passive: true });
  document.addEventListener('visibilitychange', onVisibility);
  setEnvironment('rotunda');

  if (prefersReducedMotion) {
    car.update(0.016, state);
    renderer.render(scene, camera);
  } else {
    rafId = requestAnimationFrame(tick);
  }

  return {
    setEnvironment,
    setPaint(hex) {
      car.materials.paintMat.color.set(hex);
    },
    setRimFinish(name) {
      const f = RIM_FINISHES[name];
      if (!f) return;
      car.materials.rimMat.color.setHex(f.color);
      car.materials.rimMat.roughness = f.roughness;
    },
    setDoorsOpen(open) {
      state.doorsOpen = open;
    },
    setWingDeployed(deployed) {
      state.wingDeployed = deployed;
    },
    setWindTunnel(enabled) {
      state.windTunnel = enabled;
    },
    setXRay(enabled) {
      state.xray = enabled;
    },
    setSpeed(kmh) {
      state.speed = Math.max(0, Math.min(340, kmh));
      updateEnginePitch();
    },
    setLightAngle(deg) {
      state.lightAngle = deg;
    },
    setCameraPreset(name) {
      const p = CAMERA_PRESETS[name];
      if (!p) return;
      targetCamPos.set(...p.pos);
      targetLookAt.set(...p.target);
      state.cameraTweenActive = true;
    },
    setFreeOrbit(enabled) {
      state.freeOrbit = enabled;
      controls.enableZoom = enabled;
      document.body.classList.toggle('is-free-orbit', enabled);
    },
    igniteEngine() {
      state.engineRunning = true;
      state.ignitionFlash = 1.0;
      state.revBoost = 0.85;
      triggerRevAudio(3.2, 1.8);
    },
    revEngine() {
      state.engineRunning = true;
      state.revBoost = 1.0;
      triggerRevAudio(3.6, 1.35);
    },
    captureRender() {
      renderer.render(scene, camera);
      return canvas.toDataURL('image/png');
    },
    getTelemetry() {
      const downforce = Math.round(Math.pow(state.speed / 340, 2) * 840);
      const pitch = state.wingDeployed ? 14 : Math.round(2 + (state.speed / 340) * 16);
      return {
        speed: Math.round(state.speed),
        downforce,
        wingPitch: pitch,
        engine: state.engineRunning ? (state.speed > 5 ? 'Track V12' : 'V12 Idle') : 'Standby',
      };
    },
  };
}
