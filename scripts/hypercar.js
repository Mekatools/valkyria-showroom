import * as THREE from 'three';

/**
 * VALKYRIA V12 — High-Detail Procedural 3D Hypercar Architecture
 * Sculpted beveled bodywork, hinged dihedral doors, active aero wing,
 * forged 10-spoke wheels, non-rotating 6-piston calipers, drilled rotors,
 * tinted glass cockpit interior, LED light blades, and X-Ray wireframe shell.
 */

function createCarbonTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#15171a';
  ctx.fillRect(0, 0, 64, 64);

  for (let y = 0; y < 64; y += 8) {
    for (let x = 0; x < 64; x += 8) {
      const shift = ((x + y) / 8) % 2 === 0;
      ctx.fillStyle = shift ? '#23262b' : '#111316';
      ctx.fillRect(x, y, 4, 8);
      ctx.fillStyle = shift ? '#181a1f' : '#2a2d33';
      ctx.fillRect(x + 4, y, 4, 8);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRotorTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#5c6066';
  ctx.fillRect(0, 0, 256, 256);

  // Machined concentric grooves
  for (let r = 42; r < 122; r += 4) {
    ctx.beginPath();
    ctx.arc(128, 128, r, 0, Math.PI * 2);
    ctx.strokeStyle = r % 8 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.22)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  // Cross-drilled cooling holes
  ctx.fillStyle = '#141517';
  const arms = 18;
  for (let a = 0; a < arms; a++) {
    const baseAngle = (a / arms) * Math.PI * 2;
    for (let j = 0; j < 4; j++) {
      const r = 64 + j * 14;
      const ang = baseAngle + j * 0.08;
      ctx.beginPath();
      ctx.arc(128 + Math.cos(ang) * r, 128 + Math.sin(ang) * r, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createTireTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#141517';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#090a0b';
  ctx.lineWidth = 5;
  for (let x = 36; x <= 220; x += 46) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }

  ctx.lineWidth = 3;
  for (let y = 0; y < 256; y += 22) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(128, y + 10);
    ctx.lineTo(256, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 5);
  return tex;
}

export function buildHypercar() {
  const root = new THREE.Group();
  const chassis = new THREE.Group(); // Sprung body (compresses under aero load)
  root.add(chassis);

  const carbonTex = createCarbonTexture();
  const rotorTex = createRotorTexture();
  const tireTex = createTireTexture();

  // ------------------------------------------------------------------------
  // Materials (Real-Time PBR Clearcoat, Carbon, Titanium, Glass, OLED)
  // ------------------------------------------------------------------------
  const paintMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#b8291e'),
    metalness: 0.72,
    roughness: 0.22,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    reflectivity: 1.0,
    envMapIntensity: 1.65,
  });

  const carbonMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: carbonTex,
    bumpMap: carbonTex,
    bumpScale: 0.008,
    metalness: 0.25,
    roughness: 0.34,
    clearcoat: 0.75,
    clearcoatRoughness: 0.14,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0e1419,
    metalness: 0.1,
    roughness: 0.05,
    transmission: 0.68,
    thickness: 0.18,
    ior: 1.52,
    transparent: true,
    opacity: 0.88,
    clearcoat: 1.0,
    envMapIntensity: 1.8,
  });

  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xd0d4da,
    metalness: 0.94,
    roughness: 0.16,
    envMapIntensity: 1.5,
  });

  const caliperMat = new THREE.MeshPhysicalMaterial({
    color: 0xd93829,
    metalness: 0.45,
    roughness: 0.25,
    clearcoat: 0.9,
  });

  const rotorMat = new THREE.MeshStandardMaterial({
    map: rotorTex,
    metalness: 0.85,
    roughness: 0.32,
    emissive: new THREE.Color('#ff2a00'),
    emissiveIntensity: 0.0,
  });

  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x17181a,
    roughnessMap: tireTex,
    bumpMap: tireTex,
    bumpScale: 0.014,
    roughness: 0.82,
    metalness: 0.05,
  });

  const matteDarkMat = new THREE.MeshStandardMaterial({
    color: 0x0c0d0f,
    roughness: 0.85,
    metalness: 0.15,
  });

  const exhaustMat = new THREE.MeshStandardMaterial({
    color: 0x9aa0a8,
    metalness: 0.96,
    roughness: 0.18,
  });

  const exhaustCoreMat = new THREE.MeshStandardMaterial({
    color: 0x1a1512,
    emissive: new THREE.Color('#ff5511'),
    emissiveIntensity: 0.05,
    roughness: 0.6,
  });

  const drlMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color('#eef6ff'),
    emissiveIntensity: 1.4,
    toneMapped: false,
  });

  const tailLedMat = new THREE.MeshStandardMaterial({
    color: 0xff2020,
    emissive: new THREE.Color('#ff1a1a'),
    emissiveIntensity: 1.5,
    toneMapped: false,
  });

  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x8f5936,
    roughness: 0.68,
    metalness: 0.05,
  });

  const xrayGroup = new THREE.Group();
  xrayGroup.visible = false;
  chassis.add(xrayGroup);

  const xrayLineMat = new THREE.LineBasicMaterial({
    color: 0x4fd1ff,
    transparent: true,
    opacity: 0.72,
  });

  function addShadowMesh(parent, geo, mat, cast = true, receive = true) {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = cast;
    m.receiveShadow = receive;
    parent.add(m);
    return m;
  }

  function addXRayEdges(geo, sourceMesh) {
    const edges = new THREE.EdgesGeometry(geo, 24);
    const line = new THREE.LineSegments(edges, xrayLineMat);
    line.position.copy(sourceMesh.position);
    line.rotation.copy(sourceMesh.rotation);
    line.scale.copy(sourceMesh.scale);
    xrayGroup.add(line);
  }

  // ------------------------------------------------------------------------
  // 1. Sculpted Main Monocoque & Clamshell Profile (ExtrudeGeometry)
  //    Drawn in Z-Y side profile (X = +Z front, Y = Height), then rotated Y=-PI/2
  // ------------------------------------------------------------------------
  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(-2.22, 0.24); // Rear lower tail
  bodyShape.lineTo(2.26, 0.20);  // Front nose tip
  bodyShape.quadraticCurveTo(2.38, 0.34, 2.08, 0.50); // Front splitter nose curve
  bodyShape.quadraticCurveTo(1.52, 0.66, 0.88, 0.68); // Hood clamshell
  bodyShape.quadraticCurveTo(0.45, 0.72, 0.15, 0.94); // Windshield rake
  bodyShape.quadraticCurveTo(-0.32, 1.12, -0.82, 0.96); // Roofline crown
  bodyShape.quadraticCurveTo(-1.45, 0.79, -2.14, 0.74); // Engine deck & Kamm tail
  bodyShape.lineTo(-2.25, 0.52);
  bodyShape.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth: 1.54,
    bevelEnabled: true,
    bevelSegments: 5,
    steps: 2,
    bevelSize: 0.14,
    bevelThickness: 0.18,
  });
  bodyGeo.translate(0, 0, -0.77);
  bodyGeo.rotateY(-Math.PI / 2);

  const mainBody = addShadowMesh(chassis, bodyGeo, paintMat);
  addXRayEdges(bodyGeo, mainBody);

  // ------------------------------------------------------------------------
  // 2. Front Carbon Splitter, Side Skirts & Rear 6-Fin Venturi Diffuser
  // ------------------------------------------------------------------------
  const splitterGeo = new THREE.BoxGeometry(1.96, 0.045, 0.75);
  const splitter = addShadowMesh(chassis, splitterGeo, carbonMat);
  splitter.position.set(0, 0.145, 2.08);

  // Front Aero Endplates
  [-0.98, 0.98].forEach((x) => {
    const fin = addShadowMesh(chassis, new THREE.BoxGeometry(0.03, 0.16, 0.42), carbonMat);
    fin.position.set(x, 0.20, 2.08);
  });

  // Side Skirts & Underfloor Carbon Tray
  const floorTray = addShadowMesh(chassis, new THREE.BoxGeometry(1.88, 0.05, 3.85), carbonMat);
  floorTray.position.set(0, 0.14, 0.02);

  [-0.96, 0.96].forEach((x) => {
    const skirt = addShadowMesh(chassis, new THREE.BoxGeometry(0.08, 0.07, 2.1), carbonMat);
    skirt.position.set(x, 0.16, 0.04);
  });

  // Rear Carbon Diffuser Housing + 6 Vertical Strakes
  const diffuserBase = addShadowMesh(chassis, new THREE.BoxGeometry(1.76, 0.22, 0.46), carbonMat);
  diffuserBase.position.set(0, 0.23, -2.14);
  diffuserBase.rotation.x = 0.22;

  [-0.68, -0.42, -0.16, 0.16, 0.42, 0.68].forEach((x) => {
    const strake = addShadowMesh(chassis, new THREE.BoxGeometry(0.024, 0.22, 0.52), carbonMat);
    strake.position.set(x, 0.21, -2.18);
  });

  // ------------------------------------------------------------------------
  // 3. Flared Widebody Wheel Arch Haunches + Dark Wheel Wells
  // ------------------------------------------------------------------------
  const fenderProfile = new THREE.Shape();
  fenderProfile.moveTo(-0.56, 0.18);
  fenderProfile.quadraticCurveTo(-0.52, 0.72, 0.0, 0.74);
  fenderProfile.quadraticCurveTo(0.54, 0.72, 0.56, 0.18);
  fenderProfile.lineTo(0.42, 0.18);
  fenderProfile.quadraticCurveTo(0.38, 0.54, 0.0, 0.55);
  fenderProfile.quadraticCurveTo(-0.38, 0.54, -0.42, 0.18);
  fenderProfile.closePath();

  const fenderGeo = new THREE.ExtrudeGeometry(fenderProfile, {
    depth: 0.26,
    bevelEnabled: true,
    bevelSegments: 4,
    bevelSize: 0.055,
    bevelThickness: 0.06,
  });
  fenderGeo.translate(0, 0, -0.13);
  fenderGeo.rotateY(-Math.PI / 2);

  const archPositions = [
    { x: -0.92, z: 1.42, s: 1.0 },
    { x: 0.92, z: 1.42, s: 1.0 },
    { x: -0.94, z: -1.36, s: 1.08 },
    { x: 0.94, z: -1.36, s: 1.08 },
  ];

  archPositions.forEach((p) => {
    const arch = addShadowMesh(chassis, fenderGeo, paintMat);
    arch.position.set(p.x, 0.02, p.z);
    arch.scale.set(1, p.s, p.s);
    addXRayEdges(fenderGeo, arch);

    // Dark recessed wheel liner drum
    const well = new THREE.Mesh(
      new THREE.CylinderGeometry(0.41 * p.s, 0.41 * p.s, 0.34, 24, 1, true, 0, Math.PI),
      matteDarkMat
    );
    well.rotation.z = Math.PI / 2;
    well.rotation.x = Math.PI / 2;
    well.position.set(p.x * 0.92, 0.35, p.z);
    chassis.add(well);
  });

  // Side V12 Air Intake Scoops
  [-0.95, 0.95].forEach((x) => {
    const scoop = addShadowMesh(chassis, new THREE.BoxGeometry(0.14, 0.34, 0.72), carbonMat);
    scoop.position.set(x, 0.54, -0.62);
    scoop.rotation.y = x > 0 ? -0.12 : 0.12;
  });

  // ------------------------------------------------------------------------
  // 4. Tinted Glass Cockpit Canopy & Sculpted Interior Detail
  // ------------------------------------------------------------------------
  const canopyShape = new THREE.Shape();
  canopyShape.moveTo(-0.88, 0.74);
  canopyShape.quadraticCurveTo(-0.35, 1.15, 0.20, 0.97);
  canopyShape.lineTo(0.84, 0.69);
  canopyShape.lineTo(-0.88, 0.74);

  const canopyGeo = new THREE.ExtrudeGeometry(canopyShape, {
    depth: 1.16,
    bevelEnabled: true,
    bevelSegments: 4,
    bevelSize: 0.08,
    bevelThickness: 0.09,
  });
  canopyGeo.translate(0, 0, -0.58);
  canopyGeo.rotateY(-Math.PI / 2);

  const canopyMesh = addShadowMesh(chassis, canopyGeo, glassMat, false, true);
  addXRayEdges(canopyGeo, canopyMesh);

  // Cockpit Interior (Seats, Yoke, Center Console, Glowing Gauge Cluster)
  const interior = new THREE.Group();
  chassis.add(interior);

  [-0.31, 0.31].forEach((sx) => {
    const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.48, 0.1), leatherMat);
    seatBack.position.set(sx, 0.64, -0.26);
    seatBack.rotation.x = -0.35;
    interior.add(seatBack);

    const seatBase = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.1, 0.42), leatherMat);
    seatBase.position.set(sx, 0.42, -0.05);
    interior.add(seatBase);
  });

  const consoleBar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.78), carbonMat);
  consoleBar.position.set(0, 0.48, 0.05);
  interior.add(consoleBar);

  const steeringYoke = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.018, 8, 20), carbonMat);
  steeringYoke.position.set(0.31, 0.66, 0.28);
  steeringYoke.rotation.x = -0.35;
  interior.add(steeringYoke);

  const clusterScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.22, 0.08),
    new THREE.MeshBasicMaterial({ color: 0x4fd1ff })
  );
  clusterScreen.position.set(0.31, 0.69, 0.42);
  clusterScreen.rotation.y = Math.PI;
  interior.add(clusterScreen);

  // Rear V12 Engine Bay Plenums under Glass Engine Cover Louvers
  [-0.14, 0.14].forEach((ex) => {
    const plenum = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.68), caliperMat);
    plenum.position.set(ex, 0.76, -1.32);
    chassis.add(plenum);
  });

  const engineGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.88), glassMat);
  engineGlass.rotation.x = -Math.PI / 2 - 0.16;
  engineGlass.position.set(0, 0.84, -1.38);
  chassis.add(engineGlass);

  for (let i = 0; i < 4; i++) {
    const louver = addShadowMesh(chassis, new THREE.BoxGeometry(0.78, 0.018, 0.06), carbonMat);
    louver.position.set(0, 0.86 - i * 0.03, -1.12 - i * 0.18);
    louver.rotation.x = 0.25;
  }

  // ------------------------------------------------------------------------
  // 5. Hinged Dihedral Butterfly Doors (Left & Right) + Side Aero Mirrors
  // ------------------------------------------------------------------------
  const doorGeo = new THREE.BoxGeometry(0.12, 0.36, 1.08);
  const doorWindowGeo = new THREE.BoxGeometry(0.05, 0.22, 0.86);

  function createDoor(sideSign) {
    const pivot = new THREE.Group();
    pivot.position.set(sideSign * 0.88, 0.62, 0.56);

    const doorPanel = addShadowMesh(pivot, doorGeo, paintMat);
    doorPanel.position.set(0, -0.1, -0.54);

    const doorBlade = addShadowMesh(pivot, new THREE.BoxGeometry(0.06, 0.16, 0.94), carbonMat);
    doorBlade.position.set(sideSign * 0.05, -0.22, -0.56);

    const doorGlass = new THREE.Mesh(doorWindowGeo, glassMat);
    doorGlass.position.set(-sideSign * 0.06, 0.15, -0.56);
    doorGlass.rotation.z = sideSign * 0.38;
    pivot.add(doorGlass);

    // Sculpted Aero Wing Mirror on Stalk
    const stalk = addShadowMesh(pivot, new THREE.BoxGeometry(0.18, 0.028, 0.05), carbonMat);
    stalk.position.set(sideSign * 0.11, 0.14, -0.14);
    stalk.rotation.z = sideSign * 0.25;

    const mirrorCap = addShadowMesh(pivot, new THREE.BoxGeometry(0.16, 0.08, 0.12), carbonMat);
    mirrorCap.position.set(sideSign * 0.22, 0.18, -0.14);

    chassis.add(pivot);
    return pivot;
  }

  const leftDoorPivot = createDoor(1);
  const rightDoorPivot = createDoor(-1);

  // ------------------------------------------------------------------------
  // 6. Active Hydraulic Swan-Neck Rear Wing
  // ------------------------------------------------------------------------
  const wingAssembly = new THREE.Group();
  wingAssembly.position.set(0, 0.78, -2.06);
  chassis.add(wingAssembly);

  [-0.44, 0.44].forEach((px) => {
    const pylon = addShadowMesh(wingAssembly, new THREE.BoxGeometry(0.035, 0.24, 0.16), carbonMat);
    pylon.position.set(px, 0.08, 0);
    pylon.rotation.x = -0.22;
  });

  const wingBladeGroup = new THREE.Group();
  wingBladeGroup.position.set(0, 0.22, -0.05);
  wingAssembly.add(wingBladeGroup);

  const mainFoil = addShadowMesh(wingBladeGroup, new THREE.BoxGeometry(1.94, 0.035, 0.34), carbonMat);
  addXRayEdges(new THREE.BoxGeometry(1.94, 0.035, 0.34), mainFoil);

  [-0.97, 0.97].forEach((ex) => {
    const endplate = addShadowMesh(wingBladeGroup, new THREE.BoxGeometry(0.025, 0.18, 0.42), paintMat);
    endplate.position.set(ex, -0.02, 0);
  });

  // ------------------------------------------------------------------------
  // 7. Quad Titanium / Inconel Exhausts + Inner Thermal Cores
  // ------------------------------------------------------------------------
  [-0.32, -0.18, 0.18, 0.32].forEach((ex) => {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.052, 0.18, 18), exhaustMat);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(ex, 0.44, -2.26);
    chassis.add(pipe);

    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.19, 14), exhaustCoreMat);
    core.rotation.x = Math.PI / 2;
    core.position.set(ex, 0.44, -2.26);
    chassis.add(core);
  });

  // ------------------------------------------------------------------------
  // 8. Front LED Light-Blades & Full-Width Rear OLED Tail Signature
  // ------------------------------------------------------------------------
  [-0.68, 0.68].forEach((lx) => {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.024, 0.14), drlMat);
    blade.position.set(lx, 0.46, 2.18);
    blade.rotation.y = lx > 0 ? -0.34 : 0.34;
    blade.rotation.x = 0.22;
    chassis.add(blade);
  });

  // Full-width sculpted crimson OLED tail bar
  const rearLedBar = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.032, 0.05), tailLedMat);
  rearLedBar.position.set(0, 0.62, -2.25);
  chassis.add(rearLedBar);

  [-0.78, 0.78].forEach((tx) => {
    const wingletLed = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.05), tailLedMat);
    wingletLed.position.set(tx, 0.59, -2.24);
    chassis.add(wingletLed);
  });

  // ------------------------------------------------------------------------
  // 9. Four Hyper-Detailed Wheels (Spinning Tire/Rim/Rotor + Fixed Caliper)
  // ------------------------------------------------------------------------
  const wheelCorners = [];

  function createWheelCorner(x, z, radius, isLeft) {
    const cornerRoot = new THREE.Group();
    cornerRoot.position.set(x, radius, z);
    root.add(cornerRoot);

    const spinGroup = new THREE.Group();
    cornerRoot.add(spinGroup);

    // Curved rubber tire via LatheGeometry
    const widthHalf = radius > 0.35 ? 0.175 : 0.145;
    const innerR = radius * 0.70;
    const tirePts = [
      new THREE.Vector2(innerR, -widthHalf),
      new THREE.Vector2(radius * 0.96, -widthHalf),
      new THREE.Vector2(radius, -widthHalf * 0.78),
      new THREE.Vector2(radius, widthHalf * 0.78),
      new THREE.Vector2(radius * 0.96, widthHalf),
      new THREE.Vector2(innerR, widthHalf),
    ];
    const tireGeo = new THREE.LatheGeometry(tirePts, 36);
    tireGeo.rotateZ(Math.PI / 2);
    const tireMesh = addShadowMesh(spinGroup, tireGeo, tireMat);
    addXRayEdges(tireGeo, tireMesh);

    // Deep-dish forged rim barrel
    const barrel = addShadowMesh(
      spinGroup,
      new THREE.CylinderGeometry(innerR * 1.02, innerR * 1.02, widthHalf * 1.65, 28, 1, true),
      rimMat
    );
    barrel.rotation.z = Math.PI / 2;

    // 10-spoke star forged spokes
    const outerSign = isLeft ? 1 : -1;
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2;
      const spoke = new THREE.Mesh(
        new THREE.BoxGeometry(0.028, innerR * 0.95, 0.022),
        rimMat
      );
      spoke.position.set(outerSign * widthHalf * 0.55, Math.cos(ang) * innerR * 0.48, Math.sin(ang) * innerR * 0.48);
      spoke.rotation.x = ang;
      spinGroup.add(spoke);
    }

    // Center-lock anodized nut
    const centerLock = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.062, 0.06, 6), caliperMat);
    centerLock.rotation.z = Math.PI / 2;
    centerLock.position.x = outerSign * widthHalf * 0.72;
    spinGroup.add(centerLock);

    // Cross-drilled ceramic brake rotor (spins with wheel)
    const rotor = new THREE.Mesh(
      new THREE.CylinderGeometry(innerR * 0.84, innerR * 0.84, 0.028, 28),
      rotorMat
    );
    rotor.rotation.z = Math.PI / 2;
    rotor.position.x = outerSign * 0.02;
    spinGroup.add(rotor);

    // Non-rotating 6-piston brake caliper wrapped around rotor edge
    const caliperGroup = new THREE.Group();
    cornerRoot.add(caliperGroup);
    const caliper = new THREE.Mesh(
      new THREE.BoxGeometry(0.085, 0.16, 0.095),
      caliperMat
    );
    caliper.position.set(outerSign * 0.025, innerR * 0.38, z > 0 ? -innerR * 0.62 : innerR * 0.62);
    caliper.rotation.x = z > 0 ? 0.55 : -0.55;
    caliperGroup.add(caliper);

    return { cornerRoot, spinGroup, radius };
  }

  wheelCorners.push(createWheelCorner(0.91, 1.42, 0.34, true));
  wheelCorners.push(createWheelCorner(-0.91, 1.42, 0.34, false));
  wheelCorners.push(createWheelCorner(0.94, -1.36, 0.365, true));
  wheelCorners.push(createWheelCorner(-0.94, -1.36, 0.365, false));

  // ------------------------------------------------------------------------
  // Smooth Real-Time Articulation & Physics Update
  // ------------------------------------------------------------------------
  let doorAnim = 0;
  let wingAnim = 0;
  let wingPitchAnim = 0;
  let xrayAnim = 0;

  return {
    root,
    materials: { paintMat, rimMat, caliperMat, rotorMat, exhaustCoreMat, drlMat, tailLedMat },
    update(dt, state) {
      // 1. Dihedral Butterfly Door Articulation
      const targetDoor = state.doorsOpen ? 1 : 0;
      doorAnim += (targetDoor - doorAnim) * Math.min(1, dt * 6.5);
      leftDoorPivot.rotation.z = -doorAnim * 0.92;
      leftDoorPivot.rotation.y = doorAnim * 0.38;
      rightDoorPivot.rotation.z = doorAnim * 0.92;
      rightDoorPivot.rotation.y = -doorAnim * 0.38;

      // 2. Active Aero Wing Deployment + Speed Pitch
      const autoDeploy = state.speed >= 110;
      const targetWing = state.wingDeployed || autoDeploy ? 1 : 0;
      wingAnim += (targetWing - wingAnim) * Math.min(1, dt * 5.5);
      wingAssembly.position.y = 0.78 + wingAnim * 0.15;

      const targetPitch = state.wingDeployed ? 0.24 : (state.speed / 340) * 0.28;
      wingPitchAnim += (targetPitch - wingPitchAnim) * Math.min(1, dt * 5.5);
      wingBladeGroup.rotation.x = -wingPitchAnim;

      // 3. Speed -> Wheel Rotation + Downforce Ride-Height Compression + Brake/Exhaust Heat
      const metersPerSec = state.speed / 3.6;
      wheelCorners.forEach((wc) => {
        wc.spinGroup.rotation.x += (metersPerSec / wc.radius) * dt;
      });

      const aeroDrop = (state.speed / 340) * 0.032;
      const rumble = state.engineRunning ? Math.sin(state.time * 42) * 0.0012 : 0;
      chassis.position.y = -aeroDrop + rumble;

      const heatFactor = Math.max(0, (state.speed - 140) / 200);
      rotorMat.emissiveIntensity = heatFactor * 0.65;
      exhaustCoreMat.emissiveIntensity = (state.engineRunning ? 0.35 : 0.05) + heatFactor * 1.8 + state.revBoost * 2.4;

      // 4. Headlights & Taillights Ignition Surge
      const ledBoost = state.engineRunning ? 1.8 + state.ignitionFlash * 2.5 : 0.65;
      drlMat.emissiveIntensity = ledBoost;
      tailLedMat.emissiveIntensity = ledBoost * 1.1;

      // 5. X-Ray Blueprint Shader Transition
      const targetXray = state.xray ? 1 : 0;
      xrayAnim += (targetXray - xrayAnim) * Math.min(1, dt * 7);
      xrayGroup.visible = xrayAnim > 0.05;
      xrayLineMat.opacity = xrayAnim * 0.85;
      paintMat.transparent = xrayAnim > 0.05;
      paintMat.opacity = 1 - xrayAnim * 0.82;
    },
  };
}
