import * as THREE from 'three';
import type { BoardSpec } from '../types/hardware';
import {
  createBeveledBoxGeo,
  createDetailedPcbMaps,
  createEtchedComponentTexture,
  createStadiumGeo,
  type WorkbenchMaterialSet,
} from './workbench3dMaterials';

export interface BuiltWorkbenchBoardContext {
  boardGroup: THREE.Group;
  pinWorldMap: Map<string, THREE.Vector3>;
  disposableTextures: THREE.Texture[];
}

export interface BuildWorkbenchBoardParams {
  board: BoardSpec;
  bW: number;
  bD: number;
  bCenter: THREE.Vector3;
  boardX: number;
  boardY: number;
  scale: number;
  toWorld: (px: number, py: number, yHeight?: number) => THREE.Vector3;
  mats: WorkbenchMaterialSet;
  isSoftwareGl: boolean;
  isSimRunning: boolean;
  activePins: string[];
}

const _dummy = new THREE.Object3D();

function addMountingStandOffs(
  boardGroup: THREE.Group,
  bW: number,
  bD: number,
  mats: WorkbenchMaterialSet,
): void {
  const holeGeo = new THREE.CylinderGeometry(0.105, 0.105, 0.165, 14, 1, true);
  const rimGeo = new THREE.TorusGeometry(0.115, 0.02, 8, 16);
  const footGeo = new THREE.CylinderGeometry(0.085, 0.105, 0.11, 12);

  const holeInst = new THREE.InstancedMesh(holeGeo, mats.goldMat, 4);
  const rimInst = new THREE.InstancedMesh(rimGeo, mats.goldMat, 4);
  const footInst = new THREE.InstancedMesh(footGeo, mats.darkMetalMat, 4);

  const corners: Array<[number, number]> = [
    [-bW * 0.435, -bD * 0.445],
    [bW * 0.435, -bD * 0.445],
    [-bW * 0.435, bD * 0.445],
    [bW * 0.435, bD * 0.445],
  ];

  corners.forEach(([cx, cz], idx) => {
    _dummy.position.set(cx, 0.0, cz);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    holeInst.setMatrixAt(idx, _dummy.matrix);

    _dummy.position.set(cx, 0.082, cz);
    _dummy.rotation.set(Math.PI / 2, 0, 0);
    _dummy.updateMatrix();
    rimInst.setMatrixAt(idx, _dummy.matrix);

    _dummy.position.set(cx, -0.095, cz);
    _dummy.rotation.set(0, 0, 0);
    _dummy.updateMatrix();
    footInst.setMatrixAt(idx, _dummy.matrix);
  });

  holeInst.instanceMatrix.needsUpdate = true;
  rimInst.instanceMatrix.needsUpdate = true;
  footInst.instanceMatrix.needsUpdate = true;
  boardGroup.add(holeInst, rimInst, footInst);
}

/**
 * Adds segmented matte-black female socket headers (Arduino / Motherboard) or chamfered
 * gold male header pins (ESP32 / Nano / Raspberry Pi / Pico) aligned 1:1 with curBoard.pins.
 */
function addAuthenticPinHeaders(
  boardGroup: THREE.Group,
  params: BuildWorkbenchBoardParams,
  pinWorldMap: Map<string, THREE.Vector3>,
): void {
  const { board, boardX, boardY, scale, toWorld, mats, isSoftwareGl, isSimRunning, activePins } = params;
  const isFemaleHeaderBoard =
    board.id === 'arduino-uno' || board.id === 'arduino-mega' || board.category === 'motherboard';

  // Cluster pins along Left (-X) and Right (+X) rails into realistic separated segments
  const buildColumnClusters = (sidePins: typeof board.pins) => {
    if (sidePins.length === 0) return;
    const sorted = [...sidePins].sort((a, b) => a.y - b.y);
    const clusters: Array<typeof board.pins> = [];
    let current: typeof board.pins = [sorted[0]];
    for (let i = 1; i < sorted.length; i++) {
      if (sorted[i].y - sorted[i - 1].y > 32) {
        clusters.push(current);
        current = [sorted[i]];
      } else {
        current.push(sorted[i]);
      }
    }
    clusters.push(current);

    for (const cluster of clusters) {
      const minY = Math.min(...cluster.map((p) => p.y));
      const maxY = Math.max(...cluster.map((p) => p.y));
      const avgX = cluster.reduce((acc, p) => acc + p.x, 0) / cluster.length;
      const stripLen = Math.max(0.46, (maxY - minY + 18) * scale);
      const localX = (avgX - board.width / 2) * scale;
      const localZ = ((minY + maxY) / 2 - board.height / 2) * scale;

      const housingH = isFemaleHeaderBoard ? 0.34 : 0.13;
      const housingY = isFemaleHeaderBoard ? 0.25 : 0.145;
      const housing = new THREE.Mesh(
        createBeveledBoxGeo(0.3, housingH, stripLen, 0.025, 0.012, 3),
        mats.blackHeaderMat,
      );
      housing.position.set(localX, housingY, localZ);
      housing.castShadow = !isSoftwareGl;
      boardGroup.add(housing);
    }
  };

  const leftPins = board.pins.filter((p) => p.x < board.width / 2);
  const rightPins = board.pins.filter((p) => p.x >= board.width / 2);
  buildColumnClusters(leftPins);
  buildColumnClusters(rightPins);

  const count = board.pins.length;
  if (count === 0) return;

  if (isFemaleHeaderBoard) {
    // Recessed square dark pin sockets + bright gold inner fork contacts inside each hole
    const cavityGeo = new THREE.BoxGeometry(0.135, 0.02, 0.135);
    const forkGeo = new THREE.BoxGeometry(0.085, 0.025, 0.032);
    const cavityMat = new THREE.MeshStandardMaterial({ color: '#030508', roughness: 0.9 });

    const cavityInst = new THREE.InstancedMesh(cavityGeo, cavityMat, count);
    const forkInst = new THREE.InstancedMesh(forkGeo, mats.goldMat, count);

    board.pins.forEach((pin, idx) => {
      const wp = toWorld(boardX + pin.x, boardY + pin.y, 0.53);
      pinWorldMap.set(`board:${pin.id}`, wp);

      const lx = (pin.x - board.width / 2) * scale;
      const lz = (pin.y - board.height / 2) * scale;

      _dummy.position.set(lx, 0.415, lz);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      cavityInst.setMatrixAt(idx, _dummy.matrix);

      _dummy.position.set(lx, 0.422, lz);
      _dummy.updateMatrix();
      forkInst.setMatrixAt(idx, _dummy.matrix);
    });

    cavityInst.instanceMatrix.needsUpdate = true;
    forkInst.instanceMatrix.needsUpdate = true;
    boardGroup.add(cavityInst, forkInst);
  } else {
    // Crisp square gold/tinned male header pins seated inside black spacers
    const passivePins: number[] = [];
    const activeIndices: number[] = [];

    board.pins.forEach((pin, idx) => {
      const wp = toWorld(boardX + pin.x, boardY + pin.y, 0.53);
      pinWorldMap.set(`board:${pin.id}`, wp);
      const isHigh = isSimRunning && (activePins.includes(pin.id) || pin.role === 'power');
      if (isHigh) activeIndices.push(idx);
      else passivePins.push(idx);
    });

    const malePinGeo = new THREE.BoxGeometry(0.068, 0.34, 0.068);
    const collarGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.018, 10);

    const makePinInst = (indices: number[], mat: THREE.Material) => {
      if (indices.length === 0) return;
      const pinInst = new THREE.InstancedMesh(malePinGeo, mat, indices.length);
      const collarInst = new THREE.InstancedMesh(collarGeo, mats.goldMat, indices.length);
      indices.forEach((pinIdx, i) => {
        const pin = board.pins[pinIdx];
        const lx = (pin.x - board.width / 2) * scale;
        const lz = (pin.y - board.height / 2) * scale;
        _dummy.position.set(lx, 0.3, lz);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        pinInst.setMatrixAt(i, _dummy.matrix);

        _dummy.position.set(lx, 0.088, lz);
        _dummy.updateMatrix();
        collarInst.setMatrixAt(i, _dummy.matrix);
      });
      pinInst.instanceMatrix.needsUpdate = true;
      collarInst.instanceMatrix.needsUpdate = true;
      boardGroup.add(pinInst, collarInst);
    };

    makePinInst(passivePins, mats.goldMat);
    const activeMat = new THREE.MeshStandardMaterial({
      color: '#FBBF24',
      emissive: '#F59E0B',
      emissiveIntensity: 0.72,
      metalness: 0.8,
      roughness: 0.18,
    });
    makePinInst(activeIndices, activeMat);
  }
}

function addRealisticUsbC(
  boardGroup: THREE.Group,
  x: number,
  z: number,
  facingNorth: boolean,
  mats: WorkbenchMaterialSet,
  isSoftwareGl: boolean,
): void {
  const g = new THREE.Group();
  g.position.set(x, 0.08, z);
  if (!facingNorth) g.rotation.y = Math.PI;

  // Rounded stadium stamped stainless steel receptacle body
  const shell = new THREE.Mesh(createStadiumGeo(0.74, 0.25, 0.66, 0.028), mats.brushedAlumMat);
  shell.position.y = 0.125;
  shell.castShadow = !isSoftwareGl;
  g.add(shell);

  // Dark inner throat + centered PCB pin tongue + gold contacts
  const cavity = new THREE.Mesh(createStadiumGeo(0.58, 0.145, 0.08, 0.015), mats.darkPlasticMat);
  cavity.position.set(0, 0.125, -0.305);
  const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.036, 0.12), mats.blackHeaderMat);
  tongue.position.set(0, 0.125, -0.285);
  const goldStrip = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.01, 0.05), mats.goldMat);
  goldStrip.position.set(0, 0.146, -0.295);

  // Top seam crimp line + 4 rear silver SMT pins
  const seam = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.008, 0.42), mats.darkMetalMat);
  seam.position.set(0, 0.251, 0.04);
  const pinRow = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.025, 0.1), mats.chromeMat, 6);
  for (let i = 0; i < 6; i++) {
    _dummy.position.set(-0.22 + i * 0.088, 0.015, 0.36);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    pinRow.setMatrixAt(i, _dummy.matrix);
  }
  pinRow.instanceMatrix.needsUpdate = true;

  g.add(cavity, tongue, goldStrip, seam, pinRow);
  boardGroup.add(g);
}

function addRealisticBarrelJack(
  boardGroup: THREE.Group,
  x: number,
  z: number,
  mats: WorkbenchMaterialSet,
  isSoftwareGl: boolean,
): void {
  const g = new THREE.Group();
  g.position.set(x, 0.08, z);

  // Molded chamfered nylon housing + stepped cylindrical nose ring
  const body = new THREE.Mesh(createBeveledBoxGeo(0.76, 0.64, 1.04, 0.05, 0.022, 4), mats.darkPlasticMat);
  body.position.set(0, 0.32, 0.02);
  body.castShadow = !isSoftwareGl;

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.12, 20), mats.darkPlasticMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.36, -0.51);

  const bore = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.08, 18), mats.blackHeaderMat);
  bore.rotation.x = Math.PI / 2;
  bore.position.set(0, 0.36, -0.545);

  const sleeveRim = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.018, 8, 20), mats.darkMetalMat);
  sleeveRim.position.set(0, 0.36, -0.57);

  const centerPin = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.24, 12), mats.chromeMat);
  centerPin.rotation.x = Math.PI / 2;
  centerPin.position.set(0, 0.36, -0.47);

  // Rear solder anchor lug blades on PCB
  const rearLug = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.06), mats.brushedAlumMat);
  rearLug.position.set(0, 0.04, 0.54);

  g.add(body, collar, bore, sleeveRim, centerPin, rearLug);
  boardGroup.add(g);
}

function addRealisticTactileButton(
  boardGroup: THREE.Group,
  x: number,
  z: number,
  mats: WorkbenchMaterialSet,
  capColor = '#F1F5F9',
): void {
  const g = new THREE.Group();
  g.position.set(x, 0.08, z);

  const base = new THREE.Mesh(createBeveledBoxGeo(0.36, 0.1, 0.36, 0.025, 0.01, 3), mats.darkPlasticMat);
  base.position.y = 0.05;
  const steelCap = new THREE.Mesh(createBeveledBoxGeo(0.32, 0.04, 0.32, 0.02, 0.008, 3), mats.brushedAlumMat);
  steelCap.position.y = 0.12;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.14, 0.02, 14), mats.goldMat);
  collar.position.y = 0.145;
  const plunger = new THREE.Mesh(
    new THREE.CylinderGeometry(0.095, 0.1, 0.11, 14),
    new THREE.MeshStandardMaterial({ color: capColor, roughness: 0.32 }),
  );
  plunger.position.y = 0.2;

  // 4 corner SMD gull-wing solder legs
  const legGeo = new THREE.BoxGeometry(0.08, 0.03, 0.06);
  const legInst = new THREE.InstancedMesh(legGeo, mats.chromeMat, 4);
  const coords: Array<[number, number]> = [
    [-0.2, -0.11],
    [0.2, -0.11],
    [-0.2, 0.11],
    [0.2, 0.11],
  ];
  coords.forEach(([lx, lz], idx) => {
    _dummy.position.set(lx, 0.02, lz);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    legInst.setMatrixAt(idx, _dummy.matrix);
  });
  legInst.instanceMatrix.needsUpdate = true;

  g.add(base, steelCap, collar, plunger, legInst);
  boardGroup.add(g);
}

function addRealisticQfpChip(
  boardGroup: THREE.Group,
  x: number,
  z: number,
  size: number,
  leadsPerSide: number,
  title: string,
  sub: string,
  mats: WorkbenchMaterialSet,
  disposableTextures: THREE.Texture[],
  isSoftwareGl: boolean,
  rotY = 0,
): void {
  const g = new THREE.Group();
  g.position.set(x, 0.08, z);
  g.rotation.y = rotY;

  const tex = createEtchedComponentTexture(title, sub, '#141923', '#E2E8F0', false);
  disposableTextures.push(tex);

  const sideMat = new THREE.MeshStandardMaterial({ color: '#10141D', roughness: 0.45, metalness: 0.08 });
  const topMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4, metalness: 0.12 });

  const body = new THREE.Mesh(createBeveledBoxGeo(size, 0.14, size, 0.04, 0.018, 4), sideMat);
  body.position.y = 0.085;
  body.castShadow = !isSoftwareGl;

  const topFace = new THREE.Mesh(new THREE.PlaneGeometry(size * 0.9, size * 0.9), topMat);
  topFace.rotation.x = -Math.PI / 2;
  topFace.position.y = 0.158;
  g.add(body, topFace);

  // Individual bent silver gull-wing IC leads along all 4 sides via 1 InstancedMesh
  const totalLeads = leadsPerSide * 4;
  const leadGeo = new THREE.BoxGeometry(0.026, 0.036, 0.14);
  const padGeo = new THREE.BoxGeometry(0.032, 0.008, 0.16);
  const leadInst = new THREE.InstancedMesh(leadGeo, mats.chromeMat, totalLeads);
  const padInst = new THREE.InstancedMesh(padGeo, mats.goldMat, totalLeads);

  const span = size * 0.78;
  const offset = size * 0.5 + 0.048;
  let idx = 0;

  for (let side = 0; side < 4; side++) {
    const angle = (side * Math.PI) / 2;
    for (let i = 0; i < leadsPerSide; i++) {
      const t = (i / Math.max(1, leadsPerSide - 1) - 0.5) * span;
      const px = Math.cos(angle) * t - Math.sin(angle) * offset;
      const pz = -Math.sin(angle) * t - Math.cos(angle) * offset;

      _dummy.position.set(px, 0.032, pz);
      _dummy.rotation.set(0, angle, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      leadInst.setMatrixAt(idx, _dummy.matrix);

      _dummy.position.set(px, 0.005, pz);
      _dummy.updateMatrix();
      padInst.setMatrixAt(idx, _dummy.matrix);
      idx++;
    }
  }
  leadInst.instanceMatrix.needsUpdate = true;
  padInst.instanceMatrix.needsUpdate = true;
  g.add(leadInst, padInst);

  boardGroup.add(g);
}

function addRealisticRfModule(
  boardGroup: THREE.Group,
  x: number,
  z: number,
  w: number,
  d: number,
  title: string,
  sub: string,
  mats: WorkbenchMaterialSet,
  disposableTextures: THREE.Texture[],
  isSoftwareGl: boolean,
  hasAntennaTip = true,
): void {
  const g = new THREE.Group();
  g.position.set(x, 0.08, z);

  // Dark green RF module carrier sub-PCB with gold antenna meander trace if exposed
  const carrierD = hasAntennaTip ? d * 1.24 : d * 1.06;
  const carrier = new THREE.Mesh(
    createBeveledBoxGeo(w * 1.04, 0.05, carrierD, 0.025, 0.008, 3),
    new THREE.MeshStandardMaterial({ color: '#0B3D2E', roughness: 0.45, metalness: 0.1 }),
  );
  carrier.position.set(0, 0.025, hasAntennaTip ? -d * 0.08 : 0);
  g.add(carrier);

  if (hasAntennaTip) {
    // Copper-gold meander antenna trace bars at top keepout zone
    const antMat = mats.goldMat;
    const az = -carrierD * 0.42;
    const zigInst = new THREE.InstancedMesh(new THREE.BoxGeometry(w * 0.14, 0.012, 0.045), antMat, 4);
    for (let i = 0; i < 4; i++) {
      _dummy.position.set(-w * 0.28 + i * (w * 0.185), 0.055, az + (i % 2 === 0 ? -0.05 : 0.05));
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      zigInst.setMatrixAt(i, _dummy.matrix);
    }
    zigInst.instanceMatrix.needsUpdate = true;
    g.add(zigInst);
  }

  // Brushed stainless RF shield can with crisp laser-etched texture
  const rfTex = createEtchedComponentTexture(title, sub, '#CBD5E1', '#0F172A', true);
  disposableTextures.push(rfTex);
  const canSide = mats.brushedAlumMat;
  const canTopMat = new THREE.MeshStandardMaterial({
    map: rfTex,
    metalness: 0.72,
    roughness: 0.25,
  });

  const canMesh = new THREE.Mesh(createBeveledBoxGeo(w, 0.17, d, 0.04, 0.016, 4), canSide);
  canMesh.position.set(0, 0.13, hasAntennaTip ? d * 0.03 : 0);
  canMesh.castShadow = !isSoftwareGl;

  const topPlate = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.92, d * 0.92), canTopMat);
  topPlate.rotation.x = -Math.PI / 2;
  topPlate.position.set(0, 0.217, hasAntennaTip ? d * 0.03 : 0);

  // Corner solder ground fillets
  const filletInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.11, 0.06, 0.11), mats.metalMat, 4);
  const fzBase = hasAntennaTip ? d * 0.03 : 0;
  [
    [-w * 0.48, fzBase - d * 0.46],
    [w * 0.48, fzBase - d * 0.46],
    [-w * 0.48, fzBase + d * 0.46],
    [w * 0.48, fzBase + d * 0.46],
  ].forEach(([fx, fz], i) => {
    _dummy.position.set(fx, 0.075, fz);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    filletInst.setMatrixAt(i, _dummy.matrix);
  });
  filletInst.instanceMatrix.needsUpdate = true;

  g.add(canMesh, topPlate, filletInst);
  boardGroup.add(g);
}

function addRealisticSmdCapacitor(
  boardGroup: THREE.Group,
  x: number,
  z: number,
  radius: number,
  height: number,
  mats: WorkbenchMaterialSet,
  isSoftwareGl: boolean,
): void {
  const g = new THREE.Group();
  g.position.set(x, 0.08, z);

  // Notched SMD black mounting baseplate
  const carrier = new THREE.Mesh(
    createBeveledBoxGeo(radius * 2.25, 0.055, radius * 2.25, 0.03, 0.008, 3),
    mats.darkPlasticMat,
  );
  carrier.position.y = 0.028;

  // Brushed aluminum cylindrical body + chamfered top rim
  const can = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius * 1.02, height, 20),
    mats.brushedAlumMat,
  );
  can.position.y = 0.055 + height / 2;
  can.castShadow = !isSoftwareGl;

  // Authentic negative polarity half-moon crescent & pressure vent ring on TOP face
  const cathodeCrescent = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.94, radius * 0.94, 0.012, 16, 1, false, 0, Math.PI * 0.88),
    mats.darkPlasticMat,
  );
  cathodeCrescent.position.y = 0.058 + height;
  cathodeCrescent.rotation.y = Math.PI * 0.55;

  const rim = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.94, 0.012, 8, 20), mats.metalMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.055 + height;

  g.add(carrier, can, cathodeCrescent, rim);
  boardGroup.add(g);
}

function addRealisticQwiicJstSh(
  boardGroup: THREE.Group,
  x: number,
  z: number,
  mats: WorkbenchMaterialSet,
): void {
  const g = new THREE.Group();
  g.position.set(x, 0.08, z);

  const shell = new THREE.Mesh(createBeveledBoxGeo(0.56, 0.17, 0.34, 0.025, 0.01, 3), mats.whiteShroudMat);
  shell.position.y = 0.085;
  const cavity = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.095, 0.06), mats.blackHeaderMat);
  cavity.position.set(0, 0.085, 0.155);

  const pins = new THREE.InstancedMesh(new THREE.BoxGeometry(0.026, 0.026, 0.09), mats.goldMat, 4);
  for (let i = 0; i < 4; i++) {
    _dummy.position.set(-0.135 + i * 0.09, 0.085, 0.125);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    pins.setMatrixAt(i, _dummy.matrix);
  }
  pins.instanceMatrix.needsUpdate = true;

  // Side silver SMT anchor ears
  const earL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.14), mats.chromeMat);
  earL.position.set(-0.3, 0.04, 0);
  const earR = earL.clone();
  earR.position.x = 0.3;

  g.add(shell, cavity, pins, earL, earR);
  boardGroup.add(g);
}

function addScatteredSmdPassives(
  boardGroup: THREE.Group,
  spots: Array<[number, number, number]>,
  mats: WorkbenchMaterialSet,
): void {
  if (spots.length === 0) return;
  const bodyGeo = new THREE.BoxGeometry(0.11, 0.045, 0.06);
  const capGeo = new THREE.BoxGeometry(0.04, 0.048, 0.064);

  const ceramicInst = new THREE.InstancedMesh(bodyGeo, mats.ceramicMat, spots.length);
  const termInst = new THREE.InstancedMesh(capGeo, mats.chromeMat, spots.length * 2);

  spots.forEach(([sx, sz, rot], i) => {
    _dummy.position.set(sx, 0.102, sz);
    _dummy.rotation.set(0, rot, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    ceramicInst.setMatrixAt(i, _dummy.matrix);

    const dx = Math.cos(rot) * 0.045;
    const dz = -Math.sin(rot) * 0.045;
    _dummy.position.set(sx - dx, 0.103, sz - dz);
    _dummy.updateMatrix();
    termInst.setMatrixAt(i * 2, _dummy.matrix);

    _dummy.position.set(sx + dx, 0.103, sz + dz);
    _dummy.updateMatrix();
    termInst.setMatrixAt(i * 2 + 1, _dummy.matrix);
  });

  ceramicInst.instanceMatrix.needsUpdate = true;
  termInst.instanceMatrix.needsUpdate = true;
  boardGroup.add(ceramicInst, termInst);
}

function addArduinoUnoDetails(
  boardGroup: THREE.Group,
  bW: number,
  bD: number,
  mats: WorkbenchMaterialSet,
  disposableTextures: THREE.Texture[],
  isSoftwareGl: boolean,
  isSimRunning: boolean,
  isD13Active: boolean,
): void {
  addRealisticUsbC(boardGroup, -bW * 0.25, -bD * 0.455, true, mats, isSoftwareGl);
  addRealisticTactileButton(boardGroup, 0.02, -bD * 0.41, mats, '#F8FAFC');
  addRealisticBarrelJack(boardGroup, bW * 0.24, -bD * 0.43, mats, isSoftwareGl);

  // Shielded 4R7 power inductor + buck chip + twin non-overlapping SMD filter capacitors
  const inductor = new THREE.Mesh(createBeveledBoxGeo(0.32, 0.17, 0.32, 0.03, 0.01, 3), mats.darkMetalMat);
  inductor.position.set(bW * 0.14, 0.165, -bD * 0.28);
  boardGroup.add(inductor);

  addRealisticSmdCapacitor(boardGroup, bW * 0.285, -bD * 0.25, 0.145, 0.28, mats, isSoftwareGl);
  addRealisticSmdCapacitor(boardGroup, bW * 0.285, -bD * 0.135, 0.145, 0.28, mats, isSoftwareGl);

  // 12x8 Programmable Red LED Matrix recessed in dark bezel frame
  const matW = bW * 0.48;
  const matD = bD * 0.21;
  const matrixZ = -bD * 0.055;
  const matrixBezel = new THREE.Mesh(
    createBeveledBoxGeo(matW + 0.1, 0.055, matD + 0.08, 0.03, 0.01, 3),
    mats.darkPlasticMat,
  );
  matrixBezel.position.set(0, 0.108, matrixZ);
  boardGroup.add(matrixBezel);

  const dotGeo = new THREE.CylinderGeometry(0.036, 0.042, 0.028, 10);
  const dotOnMat = new THREE.MeshStandardMaterial({
    color: '#FF3B3B',
    emissive: '#FF1F1F',
    emissiveIntensity: 1.9,
    roughness: 0.15,
  });
  const dotOffMat = new THREE.MeshStandardMaterial({
    color: '#52171D',
    roughness: 0.28,
    metalness: 0.14,
  });
  const litCoords: Array<[number, number]> = [];
  const offCoords: Array<[number, number]> = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 12; c++) {
      const px = -matW * 0.43 + (c / 11) * matW * 0.86;
      const pz = matrixZ - matD * 0.39 + (r / 7) * matD * 0.78;
      const isHeart =
        (r === 1 && (c === 3 || c === 4 || c === 7 || c === 8)) ||
        (r === 2 && c >= 2 && c <= 9) ||
        (r === 3 && c >= 2 && c <= 9) ||
        (r === 4 && c >= 3 && c <= 8) ||
        (r === 5 && c >= 4 && c <= 7) ||
        (r === 6 && (c === 5 || c === 6));
      if (isSimRunning && isHeart) litCoords.push([px, pz]);
      else offCoords.push([px, pz]);
    }
  }
  const addDots = (coords: Array<[number, number]>, mat: THREE.Material) => {
    if (coords.length === 0) return;
    const inst = new THREE.InstancedMesh(dotGeo, mat, coords.length);
    coords.forEach(([px, pz], idx) => {
      _dummy.position.set(px, 0.142, pz);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      inst.setMatrixAt(idx, _dummy.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
    boardGroup.add(inst);
  };
  addDots(litCoords, dotOnMat);
  addDots(offCoords, dotOffMat);

  // Lower-left ESP32-S3 RF module with exposed copper antenna & lower-right Renesas RA4M1 LQFP-64
  addRealisticRfModule(
    boardGroup,
    -bW * 0.17,
    bD * 0.165,
    1.12,
    1.08,
    'ESP32-S3',
    'Wi-Fi / BLE5',
    mats,
    disposableTextures,
    isSoftwareGl,
    true,
  );
  addRealisticQfpChip(
    boardGroup,
    bW * 0.16,
    bD * 0.17,
    1.04,
    14,
    'RA4M1',
    'ARM M4 48MHz',
    mats,
    disposableTextures,
    isSoftwareGl,
  );

  // Ceramic-gold 16MHz crystal between ESP & RA4M1 + Qwiic + 6-pin ICSP + Status LEDs
  const xtal = new THREE.Mesh(createStadiumGeo(0.28, 0.085, 0.44, 0.012), mats.goldMat);
  xtal.position.set(0.01, 0.125, bD * 0.16);
  boardGroup.add(xtal);

  addRealisticQwiicJstSh(boardGroup, bW * 0.11, bD * 0.35, mats);

  const icspBase = new THREE.Mesh(createBeveledBoxGeo(0.56, 0.12, 0.36, 0.02, 0.008, 3), mats.blackHeaderMat);
  icspBase.position.set(-bW * 0.14, 0.14, bD * 0.415);
  boardGroup.add(icspBase);
  const icspPins = new THREE.InstancedMesh(new THREE.BoxGeometry(0.055, 0.25, 0.055), mats.goldMat, 6);
  let pIdx = 0;
  for (const ix of [-0.16, 0, 0.16]) {
    for (const iz of [-0.08, 0.08]) {
      _dummy.position.set(-bW * 0.14 + ix, 0.22, bD * 0.415 + iz);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      icspPins.setMatrixAt(pIdx++, _dummy.matrix);
    }
  }
  icspPins.instanceMatrix.needsUpdate = true;
  boardGroup.add(icspPins);

  // ON / L / TX / RX 0805 SMD LEDs
  const makeLed = (lx: number, on: boolean, hex: string) => {
    const m = new THREE.Mesh(
      createBeveledBoxGeo(0.14, 0.065, 0.09, 0.015, 0.005, 2),
      new THREE.MeshStandardMaterial({
        color: on ? hex : '#293444',
        emissive: on ? hex : '#000000',
        emissiveIntensity: on ? 2.2 : 0,
        roughness: 0.2,
      }),
    );
    m.position.set(lx, 0.112, -bD * 0.215);
    boardGroup.add(m);
  };
  makeLed(-bW * 0.22, isSimRunning, '#10B981');
  makeLed(-bW * 0.12, isD13Active, '#F59E0B');
  makeLed(-bW * 0.03, isSimRunning, '#38BDF8');
  makeLed(bW * 0.06, false, '#F59E0B');

  addScatteredSmdPassives(
    boardGroup,
    [
      [-bW * 0.3, -bD * 0.25, 0],
      [-bW * 0.3, -bD * 0.19, 0],
      [bW * 0.05, bD * 0.29, Math.PI / 2],
      [-bW * 0.02, bD * 0.31, 0],
      [bW * 0.3, bD * 0.02, Math.PI / 2],
      [bW * 0.3, bD * 0.29, 0],
    ],
    mats,
  );
}

function addMotherboardDetails(
  boardGroup: THREE.Group,
  bW: number,
  bD: number,
  isGaming: boolean,
  mats: WorkbenchMaterialSet,
  disposableTextures: THREE.Texture[],
  isSoftwareGl: boolean,
  isSimRunning: boolean,
): void {
  const accentMat = new THREE.MeshStandardMaterial({
    color: isGaming ? '#38BDF8' : '#0EA5E9',
    emissive: isGaming && isSimRunning ? '#0284C7' : '#000000',
    emissiveIntensity: isGaming && isSimRunning ? 1.4 : 0,
    roughness: 0.3,
    metalness: 0.35,
  });
  const vrmMat = isGaming ? mats.darkMetalMat : mats.brushedAlumMat;

  // Rear I/O Metallic Stacks (RJ45, Dual USB3, HDMI, 3x Color Audio Jacks) along TOP edge (-Z), clear of left pin headers
  const ioShroud = new THREE.Mesh(
    createBeveledBoxGeo(bW * 0.46, 0.48, bD * 0.14, 0.05, 0.018, 4),
    isGaming ? mats.darkPlasticMat : mats.darkMetalMat,
  );
  ioShroud.position.set(-bW * 0.12, 0.32, -bD * 0.36);
  ioShroud.castShadow = !isSoftwareGl;
  boardGroup.add(ioShroud);

  for (const [px, pcol] of [
    [-1.55, '#CBD5E1'],
    [-0.95, '#2563EB'],
    [-0.38, '#DC2626'],
    [0.18, '#10B981'],
  ] as const) {
    const cage = new THREE.Mesh(createBeveledBoxGeo(0.46, 0.46, 0.42, 0.02, 0.01, 3), mats.brushedAlumMat);
    cage.position.set(px, 0.31, -bD * 0.44);
    const insert = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 0.24, 0.06),
      new THREE.MeshStandardMaterial({ color: pcol, roughness: 0.35 }),
    );
    insert.position.set(px, 0.31, -bD * 0.44 - 0.19);
    boardGroup.add(cage, insert);
  }

  // Finned VRM Heatsinks (Left vertical column & Top horizontal block, clear of +/-2.60 header rails)
  const leftVrmBase = new THREE.Mesh(createBeveledBoxGeo(0.48, 0.34, 2.0, 0.04, 0.014, 3), vrmMat);
  leftVrmBase.position.set(-1.68, 0.25, -1.02);
  leftVrmBase.castShadow = !isSoftwareGl;
  boardGroup.add(leftVrmBase);

  const finLeftInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.44, 0.15, 0.07), vrmMat, 6);
  for (let i = 0; i < 6; i++) {
    _dummy.position.set(-1.68, 0.48, -1.85 + i * 0.33);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    finLeftInst.setMatrixAt(i, _dummy.matrix);
  }
  finLeftInst.instanceMatrix.needsUpdate = true;
  boardGroup.add(finLeftInst);

  const topVrmBase = new THREE.Mesh(createBeveledBoxGeo(1.75, 0.32, 0.42, 0.04, 0.014, 3), vrmMat);
  topVrmBase.position.set(-0.1, 0.24, -2.18);
  boardGroup.add(topVrmBase);

  // Rows of Gray Square R50 Ferrite VRM Chokes & Solid Caps beside CPU socket
  const chokeInst = new THREE.InstancedMesh(
    createBeveledBoxGeo(0.22, 0.13, 0.22, 0.02, 0.008, 2),
    mats.darkMetalMat,
    6,
  );
  const polyCapInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.078, 0.078, 0.17, 12), mats.chromeMat, 6);
  for (let i = 0; i < 6; i++) {
    const cz = -1.78 + i * 0.29;
    _dummy.position.set(-1.12, 0.145, cz);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    chokeInst.setMatrixAt(i, _dummy.matrix);

    _dummy.position.set(-1.35, 0.165, cz);
    _dummy.updateMatrix();
    polyCapInst.setMatrixAt(i, _dummy.matrix);
  }
  chokeInst.instanceMatrix.needsUpdate = true;
  polyCapInst.instanceMatrix.needsUpdate = true;
  boardGroup.add(chokeInst, polyCapInst);

  // LGA CPU Socket + Hinged Retention Bezel + Brushed Processor IHS Lid + Locking Wire Arm
  const cpuFrame = new THREE.Mesh(createBeveledBoxGeo(1.48, 0.17, 1.48, 0.06, 0.018, 4), mats.brushedAlumMat);
  cpuFrame.position.set(-0.18, 0.165, -1.05);
  cpuFrame.castShadow = !isSoftwareGl;

  const cpuTex = createEtchedComponentTexture(
    isGaming ? 'RYZEN / X3D' : 'CORE LGA',
    isGaming ? 'AM5 SOCKET' : 'PRO WORKSTATION',
    '#D4DCE6',
    '#0F172A',
    true,
  );
  disposableTextures.push(cpuTex);
  const cpuIhs = new THREE.Mesh(
    createBeveledBoxGeo(1.06, 0.11, 1.06, 0.05, 0.016, 4),
    new THREE.MeshStandardMaterial({ map: cpuTex, metalness: 0.78, roughness: 0.22 }),
  );
  cpuIhs.position.set(-0.18, 0.29, -1.05);

  const latchWire = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.42, 8), mats.chromeMat);
  latchWire.rotation.x = Math.PI / 2;
  latchWire.position.set(0.62, 0.14, -1.05);
  boardGroup.add(cpuFrame, cpuIhs, latchWire);

  // 4× DDR5 DIMM Slots with recessed grooves & retention latches
  for (let d = 0; d < 4; d++) {
    const sx = 0.9 + d * 0.24;
    const slotMat = d % 2 === 0 ? accentMat : mats.darkPlasticMat;
    const slot = new THREE.Mesh(createBeveledBoxGeo(0.15, 0.24, 1.72, 0.015, 0.008, 2), slotMat);
    slot.position.set(sx, 0.2, -1.02);
    const groove = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.04, 1.56), mats.blackHeaderMat);
    groove.position.set(sx, 0.315, -1.02);
    const clipTop = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.27, 0.11), mats.brushedAlumMat);
    clipTop.position.set(sx, 0.22, -1.02 - 0.88);
    const clipBot = clipTop.clone();
    clipBot.position.z = -1.02 + 0.88;
    boardGroup.add(slot, groove, clipTop, clipBot);
  }

  // M.2 NVMe Brushed Aluminum Heatsink + 2 tiny Phillips mounting screws
  const m2Shield = new THREE.Mesh(createBeveledBoxGeo(1.82, 0.13, 0.4, 0.03, 0.012, 3), vrmMat);
  m2Shield.position.set(-0.25, 0.145, 0.28);
  boardGroup.add(m2Shield);
  for (const mx of [-1.05, 0.55]) {
    const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.04, 10), mats.chromeMat);
    screw.position.set(mx, 0.22, 0.28);
    boardGroup.add(screw);
  }

  // Steel-Armored PCIe x16 Slot + Secondary PCIe x1 Slot
  for (const [px, pz, pw, armored] of [
    [-0.55, 1.05, 2.35, true],
    [-0.75, 1.9, 1.85, false],
  ] as const) {
    const pcie = new THREE.Mesh(
      createBeveledBoxGeo(pw, 0.23, 0.27, 0.02, 0.01, 2),
      armored ? mats.brushedAlumMat : mats.darkPlasticMat,
    );
    pcie.position.set(px, 0.195, pz);
    const slit = new THREE.Mesh(new THREE.BoxGeometry(pw * 0.92, 0.045, 0.075), mats.blackHeaderMat);
    slit.position.set(px, 0.305, pz);
    const tailLatch = new THREE.Mesh(createBeveledBoxGeo(0.2, 0.21, 0.3, 0.02, 0.008, 2), accentMat);
    tailLatch.position.set(px + pw * 0.5 + 0.11, 0.195, pz);
    boardGroup.add(pcie, slit, tailLatch);
  }

  // Sculpted PCH Chipset Heatsink + CR2032 Silver CMOS Battery + 24-Pin ATX & 8-Pin EPS Sockets
  const pchTex = createEtchedComponentTexture(
    isGaming ? 'Z790 GAMING' : 'PRO CHIPSET',
    'NVMe · PCIe 5.0',
    isGaming ? '#1E293B' : '#334155',
    '#F8FAFC',
    false,
  );
  disposableTextures.push(pchTex);
  const pch = new THREE.Mesh(
    createBeveledBoxGeo(1.12, 0.25, 1.08, 0.06, 0.02, 4),
    new THREE.MeshStandardMaterial({ map: pchTex, metalness: 0.45, roughness: 0.28 }),
  );
  pch.position.set(1.42, 0.205, 1.65);
  boardGroup.add(pch);

  if (isGaming) {
    const rgbStrip = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.04, 0.085), accentMat);
    rgbStrip.position.set(1.42, 0.335, 1.98);
    boardGroup.add(rgbStrip);
  }

  // CR2032 Coin Battery in black plastic clip ring
  const batHolder = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.37, 0.12, 20), mats.darkPlasticMat);
  batHolder.position.set(-1.25, 0.14, 2.65);
  const batCell = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.1, 22), mats.chromeMat);
  batCell.position.set(-1.25, 0.17, 2.65);
  const batClip = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.024, 0.4), mats.brushedAlumMat);
  batClip.position.set(-1.25, 0.23, 2.65);
  boardGroup.add(batHolder, batCell, batClip);

  // 24-Pin ATX Power Socket inside right header margin + 8-pin CPU EPS along top-right
  const atx24 = new THREE.Mesh(createBeveledBoxGeo(0.34, 0.28, 1.32, 0.02, 0.01, 2), mats.darkPlasticMat);
  atx24.position.set(1.98, 0.22, -0.95);
  const eps8 = new THREE.Mesh(createBeveledBoxGeo(0.62, 0.26, 0.32, 0.02, 0.01, 2), mats.darkPlasticMat);
  eps8.position.set(1.25, 0.21, -bD * 0.41);
  boardGroup.add(atx24, eps8);
}

/**
 * Builds the photorealistic 3D PCB board or motherboard centered cleanly in the 3D Workbench,
 * populating pinWorldMap 1:1 with curBoard.pins so DuPont jumper wires plug straight into sockets.
 */
export function buildWorkbenchBoard3d(params: BuildWorkbenchBoardParams): BuiltWorkbenchBoardContext {
  const { board, bW, bD, bCenter, mats, isSoftwareGl, isSimRunning, activePins } = params;
  const pinWorldMap = new Map<string, THREE.Vector3>();
  const disposableTextures: THREE.Texture[] = [];

  const boardGroup = new THREE.Group();
  boardGroup.position.copy(bCenter);

  const isMotherboard = board.category === 'motherboard';
  const isGamingMobo = board.id === 'gaming-atx-mobo';
  const isCompact = board.width < 180;

  const leftLabels = board.pins.filter((p) => p.x < board.width / 2).map((p) => p.label);
  const rightLabels = board.pins.filter((p) => p.x >= board.width / 2).map((p) => p.label);

  const { colorMap, bumpMap, roughnessMap } = createDetailedPcbMaps({
    boardId: board.id,
    pcbColor: board.pcbColor,
    title: board.shortName,
    subtitle: board.voltage.split('·')[0].trim(),
    isMega: board.id === 'arduino-mega',
    isMotherboard,
    isGamingMobo,
    leftLabels: leftLabels.slice(0, 12),
    rightLabels: rightLabels.slice(0, 12),
    isCompact,
  });
  disposableTextures.push(colorMap, bumpMap, roughnessMap);

  const cornerRadius = isMotherboard || isCompact ? 0.08 : 0.14;
  const pcbGeo = createBeveledBoxGeo(bW, 0.16, bD, cornerRadius, 0.018, 5);
  const pcbBody = new THREE.Mesh(pcbGeo, mats.pcbSideMat);
  pcbBody.castShadow = !isSoftwareGl;
  pcbBody.receiveShadow = !isSoftwareGl;
  boardGroup.add(pcbBody);

  const topPlateMat = new THREE.MeshPhysicalMaterial({
    map: colorMap,
    bumpMap,
    bumpScale: 0.014,
    roughnessMap,
    roughness: 1.0,
    metalness: 0.09,
    clearcoat: 0.34,
    clearcoatRoughness: 0.28,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const topPlate = new THREE.Mesh(new THREE.PlaneGeometry(bW - 0.04, bD - 0.04), topPlateMat);
  topPlate.rotation.x = -Math.PI / 2;
  topPlate.position.y = 0.081;
  topPlate.receiveShadow = !isSoftwareGl;
  boardGroup.add(topPlate);

  addMountingStandOffs(boardGroup, bW, bD, mats);
  addAuthenticPinHeaders(boardGroup, params, pinWorldMap);

  const isD13Active =
    isSimRunning &&
    (activePins.includes('D13') ||
      activePins.includes('D2') ||
      activePins.includes('PC13') ||
      activePins.includes('GP15'));

  if (board.id === 'arduino-uno') {
    addArduinoUnoDetails(
      boardGroup,
      bW,
      bD,
      mats,
      disposableTextures,
      isSoftwareGl,
      isSimRunning,
      isD13Active,
    );
  } else if (board.id === 'arduino-mega') {
    // USB-B Square Shell + DC Barrel Jack + Reset + Caps + ATmega2560 QFP-100 + 16U2 + ICSP
    const usbB = new THREE.Mesh(createBeveledBoxGeo(1.08, 0.72, 1.18, 0.04, 0.02, 3), mats.brushedAlumMat);
    usbB.position.set(-bW * 0.22, 0.44, -bD * 0.44);
    usbB.castShadow = !isSoftwareGl;
    const usbSlot = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.44, 0.08), mats.darkPlasticMat);
    usbSlot.position.set(-bW * 0.22, 0.45, -bD * 0.44 - 0.57);
    const usbTongue = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.14), mats.whiteShroudMat);
    usbTongue.position.set(-bW * 0.22, 0.45, -bD * 0.44 - 0.52);
    boardGroup.add(usbB, usbSlot, usbTongue);

    addRealisticBarrelJack(boardGroup, bW * 0.24, -bD * 0.43, mats, isSoftwareGl);
    addRealisticTactileButton(boardGroup, 0.04, -bD * 0.41, mats, '#F8FAFC');
    addRealisticSmdCapacitor(boardGroup, bW * 0.26, -bD * 0.22, 0.15, 0.29, mats, isSoftwareGl);
    addRealisticSmdCapacitor(boardGroup, bW * 0.26, -bD * 0.1, 0.15, 0.29, mats, isSoftwareGl);
    addRealisticQfpChip(
      boardGroup,
      0,
      bD * 0.06,
      1.48,
      20,
      'ATmega2560',
      '16MHz · 256KB',
      mats,
      disposableTextures,
      isSoftwareGl,
    );
    addRealisticQfpChip(
      boardGroup,
      -bW * 0.2,
      -bD * 0.21,
      0.56,
      8,
      'ATmega16U2',
      'USB-UART',
      mats,
      disposableTextures,
      isSoftwareGl,
    );
  } else if (board.id === 'esp32-devkit' || board.id === 'esp8266-nodemcu') {
    const isEsp32 = board.id === 'esp32-devkit';
    addRealisticRfModule(
      boardGroup,
      0,
      -bD * 0.22,
      bW * 0.56,
      1.55,
      isEsp32 ? 'ESP-WROOM-32' : 'ESP-12E',
      '2.4GHz Wi-Fi/RF',
      mats,
      disposableTextures,
      isSoftwareGl,
      true,
    );
    addRealisticQfpChip(
      boardGroup,
      0.22,
      0.42,
      0.56,
      7,
      'CP2102',
      'USB BRIDGE',
      mats,
      disposableTextures,
      isSoftwareGl,
    );
    // AMS1117 3.3V Voltage Regulator w/ copper thermal tab
    const amsTab = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.22), mats.chromeMat);
    amsTab.position.set(-0.46, 0.105, 0.12);
    const amsBody = new THREE.Mesh(createBeveledBoxGeo(0.46, 0.12, 0.36, 0.02, 0.008, 2), mats.darkPlasticMat);
    amsBody.position.set(-0.46, 0.14, 0.26);
    boardGroup.add(amsTab, amsBody);

    addRealisticTactileButton(boardGroup, -0.58, bD * 0.34, mats, '#E2E8F0');
    addRealisticTactileButton(boardGroup, 0.58, bD * 0.34, mats, '#E2E8F0');
    addRealisticUsbC(boardGroup, 0, bD * 0.455, false, mats, isSoftwareGl);

    const pwrLed = new THREE.Mesh(
      createBeveledBoxGeo(0.16, 0.08, 0.1, 0.015, 0.005, 2),
      new THREE.MeshStandardMaterial({
        color: isSimRunning ? '#EF4444' : '#450A0A',
        emissive: isSimRunning ? '#EF4444' : '#000000',
        emissiveIntensity: isSimRunning ? 2.1 : 0,
      }),
    );
    pwrLed.position.set(-0.34, 0.12, bD * 0.21);
    boardGroup.add(pwrLed);
    addScatteredSmdPassives(
      boardGroup,
      [
        [0.48, 0.04, 0],
        [0.48, 0.18, 0],
        [-0.45, -0.1, Math.PI / 2],
        [0.12, 0.92, 0],
      ],
      mats,
    );
  } else if (board.id === 'esp32-cam') {
    // MicroSD stainless spring cage + OV2640 ribbon + knurled anodized barrel + multi-element lens + Flash LED
    const sdCage = new THREE.Mesh(createBeveledBoxGeo(1.38, 0.18, 1.44, 0.04, 0.014, 3), mats.brushedAlumMat);
    sdCage.position.set(0, 0.17, -bD * 0.26);
    boardGroup.add(sdCage);

    const ribbon = new THREE.Mesh(
      new THREE.BoxGeometry(0.64, 0.03, 0.65),
      new THREE.MeshStandardMaterial({ color: '#D97706', roughness: 0.4, metalness: 0.2 }),
    );
    ribbon.position.set(0, 0.11, 0.02);
    boardGroup.add(ribbon);

    const camSeat = new THREE.Mesh(createBeveledBoxGeo(1.18, 0.3, 1.18, 0.04, 0.015, 3), mats.darkPlasticMat);
    camSeat.position.set(0, 0.23, 0.4);
    const lensBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.45, 0.48, 22), mats.darkMetalMat);
    lensBarrel.position.set(0, 0.6, 0.4);
    lensBarrel.castShadow = !isSoftwareGl;
    const focusRing = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.035, 8, 22), mats.goldMat);
    focusRing.rotation.x = Math.PI / 2;
    focusRing.position.set(0, 0.72, 0.4);
    const sapphireGlass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.06, 20),
      new THREE.MeshPhysicalMaterial({ color: '#0284C7', metalness: 0.75, roughness: 0.06, clearcoat: 1 }),
    );
    sapphireGlass.position.set(0, 0.85, 0.4);
    boardGroup.add(camSeat, lensBarrel, focusRing, sapphireGlass);

    const flashOn = isSimRunning && (activePins.includes('GPIO4') || activePins.includes('D4'));
    const flashBezel = new THREE.Mesh(createBeveledBoxGeo(0.4, 0.08, 0.4, 0.03, 0.008, 2), mats.whiteShroudMat);
    flashBezel.position.set(bW * 0.25, 0.12, -bD * 0.05);
    const flashDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
      new THREE.MeshStandardMaterial({
        color: '#FDE047',
        emissive: flashOn ? '#FEF08A' : '#000000',
        emissiveIntensity: flashOn ? 2.6 : 0,
      }),
    );
    flashDome.position.set(bW * 0.25, 0.15, -bD * 0.05);
    boardGroup.add(flashBezel, flashDome);
  } else if (
    board.id === 'esp32-s3-ai' ||
    board.id === 'esp32-c6-matter' ||
    board.id === 'esp32-c3-mini'
  ) {
    const isC3 = board.id === 'esp32-c3-mini';
    const isC6 = board.id === 'esp32-c6-matter';
    addRealisticRfModule(
      boardGroup,
      0,
      -bD * 0.2,
      bW * 0.56,
      isC3 ? 1.15 : 1.72,
      isC3 ? 'ESP32-C3' : isC6 ? 'ESP32-C6' : 'ESP32-S3 AI',
      isC6 ? 'WiFi6 · Thread' : isC3 ? 'RISC-V Mini' : 'Vector AI',
      mats,
      disposableTextures,
      isSoftwareGl,
      true,
    );
    for (const ux of isC3 ? [0] : [-0.46, 0.46]) {
      addRealisticUsbC(boardGroup, ux, bD * 0.455, false, mats, isSoftwareGl);
    }
    addRealisticTactileButton(boardGroup, -bW * 0.28, bD * 0.28, mats, '#F8FAFC');
    addRealisticTactileButton(boardGroup, bW * 0.28, bD * 0.28, mats, '#F8FAFC');

    const rgbLed = new THREE.Mesh(
      createBeveledBoxGeo(0.28, 0.09, 0.28, 0.02, 0.008, 2),
      new THREE.MeshStandardMaterial({
        color: isSimRunning ? '#38BDF8' : '#334155',
        emissive: isSimRunning ? '#0EA5E9' : '#000000',
        emissiveIntensity: isSimRunning ? 2.2 : 0,
      }),
    );
    rgbLed.position.set(0, 0.125, bD * 0.2);
    boardGroup.add(rgbLed);
  } else if (board.id === 'jetson-orin-nano') {
    const hsBase = new THREE.Mesh(createBeveledBoxGeo(bW * 0.62, 0.42, bD * 0.5, 0.06, 0.02, 4), mats.darkMetalMat);
    hsBase.position.set(0, 0.29, -0.15);
    hsBase.castShadow = !isSoftwareGl;
    boardGroup.add(hsBase);

    const fins = new THREE.InstancedMesh(new THREE.BoxGeometry(bW * 0.6, 0.24, 0.075), mats.darkMetalMat, 9);
    for (let i = 0; i < 9; i++) {
      _dummy.position.set(0, 0.6, -0.15 - bD * 0.21 + i * (bD * 0.052));
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      fins.setMatrixAt(i, _dummy.matrix);
    }
    fins.instanceMatrix.needsUpdate = true;
    boardGroup.add(fins);

    for (const [ux, col] of [
      [-1.05, '#2563EB'],
      [0.0, '#10B981'],
      [1.05, '#2563EB'],
    ] as const) {
      const cage = new THREE.Mesh(createBeveledBoxGeo(0.84, 0.78, 0.92, 0.03, 0.015, 3), mats.brushedAlumMat);
      cage.position.set(ux, 0.47, -bD * 0.42);
      const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.08), new THREE.MeshStandardMaterial({ color: col }));
      tongue.position.set(ux, 0.48, -bD * 0.42 - 0.45);
      boardGroup.add(cage, tongue);
    }
  } else if (board.id === 'raspberry-pi-4') {
    for (const [px, pw, col] of [
      [-1.32, 1.08, '#CBD5E1'],
      [-0.02, 0.88, '#2563EB'],
      [1.18, 0.88, '#1E293B'],
    ] as const) {
      const cage = new THREE.Mesh(createBeveledBoxGeo(pw, 0.88, 1.0, 0.03, 0.015, 3), mats.brushedAlumMat);
      cage.position.set(px, 0.52, -bD * 0.41);
      cage.castShadow = !isSoftwareGl;
      const insert = new THREE.Mesh(
        new THREE.BoxGeometry(pw * 0.68, 0.18, 0.08),
        new THREE.MeshStandardMaterial({ color: col }),
      );
      insert.position.set(px, 0.54, -bD * 0.41 - 0.5);
      boardGroup.add(cage, insert);
    }
    addRealisticQfpChip(
      boardGroup,
      0,
      -0.32,
      1.32,
      16,
      'BCM2712',
      'ARM A76 QUAD',
      mats,
      disposableTextures,
      isSoftwareGl,
    );
    const rp1 = new THREE.Mesh(createBeveledBoxGeo(0.68, 0.12, 0.68, 0.03, 0.01, 3), mats.darkPlasticMat);
    rp1.position.set(-1.1, 0.14, 0.52);
    const ram = new THREE.Mesh(createBeveledBoxGeo(1.12, 0.12, 0.7, 0.03, 0.01, 3), mats.darkPlasticMat);
    ram.position.set(0.15, 0.14, 0.96);
    boardGroup.add(rp1, ram);
  } else if (isMotherboard) {
    addMotherboardDetails(
      boardGroup,
      bW,
      bD,
      isGamingMobo,
      mats,
      disposableTextures,
      isSoftwareGl,
      isSimRunning,
    );
  } else {
    // Arduino Nano, Pi Pico 2 W, STM32 BluePill & custom boards
    addRealisticUsbC(boardGroup, 0, -bD * 0.45, true, mats, isSoftwareGl);
    const isDiamond = board.id === 'arduino-nano' || board.id === 'stm32-bluepill';
    addRealisticQfpChip(
      boardGroup,
      0,
      0.06,
      bW * 0.44,
      10,
      board.shortName,
      board.voltage.split('·')[0].trim(),
      mats,
      disposableTextures,
      isSoftwareGl,
      isDiamond ? Math.PI / 4 : 0,
    );
    addRealisticTactileButton(boardGroup, 0, -bD * 0.24, mats, '#F8FAFC');
    if (board.id === 'raspberry-pi-pico') {
      addRealisticRfModule(
        boardGroup,
        0,
        bD * 0.28,
        bW * 0.5,
        0.9,
        'CYW43439',
        'Wi-Fi / BLE',
        mats,
        disposableTextures,
        isSoftwareGl,
        false,
      );
    }
    addScatteredSmdPassives(
      boardGroup,
      [
        [-bW * 0.26, -bD * 0.14, 0],
        [bW * 0.26, -bD * 0.14, 0],
        [-bW * 0.24, bD * 0.24, Math.PI / 2],
        [bW * 0.24, bD * 0.24, Math.PI / 2],
      ],
      mats,
    );
  }

  return { boardGroup, pinWorldMap, disposableTextures };
}
