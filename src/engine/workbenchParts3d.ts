import * as THREE from 'three';
import type { ComponentSpec, ComponentSimState, PlacedComponent } from '../types/hardware';
import { getRotatedPinOffset, normalizeRotation } from './componentTransform';
import {
  createBeveledBoxGeo,
  createDrilledTabGeo,
  createEtchedComponentTexture,
  createHighResBreadboardTexture,
  createLcd16x2ScreenTexture,
  createSolarPanelTexture,
  type WorkbenchMaterialSet,
} from './workbench3dMaterials';

export interface AnimatedRotor {
  obj: THREE.Object3D;
  axis: 'x' | 'y' | 'z';
  speed: number;
}

export interface BuildComponentContext {
  comp: PlacedComponent;
  spec: ComponentSpec;
  simState: ComponentSimState | undefined;
  center: THREE.Vector3;
  cW: number;
  cD: number;
  scale: number;
  toWorld: (px: number, py: number, yHeight?: number) => THREE.Vector3;
  breadboardFrontZ: number;
  pinWorldMap: Map<string, THREE.Vector3>;
  rotors: AnimatedRotor[];
  disposableTextures: THREE.Texture[];
  mats: WorkbenchMaterialSet;
  isSoftwareGl: boolean;
  createLabelTexture: (text: string, subtext: string, bg: string, fg?: string) => THREE.CanvasTexture;
  createUltrasonicPcbTexture: () => THREE.CanvasTexture;
  createTransducerMeshTexture: () => THREE.CanvasTexture;
  addCallout: (text: string, pos: THREE.Vector3, accent?: string) => void;
}

const _dummy = new THREE.Object3D();

/**
 * Builds a sleek sculpted 1:24 diecast crimson sports coupe obstacle target with beveled fastback lines,
 * metallic automotive clearcoat, tinted glass cockpit, projector headlights, wing mirrors, spoiler,
 * and 4 grooved rubber tires with 5-spoke brushed alloy rims & red brake calipers.
 */
export function buildRealisticSportsCar3d(
  mats: WorkbenchMaterialSet,
  isSoftwareGl: boolean,
  isAlertClose: boolean,
): THREE.Group {
  const car = new THREE.Group();

  // 1. Sculpted fastback coupe side profile extruded along width X with smooth chamfer bevels
  const profile = new THREE.Shape();
  profile.moveTo(-0.96, 0.14);
  profile.lineTo(0.96, 0.14);
  profile.lineTo(0.99, 0.34);
  profile.lineTo(0.94, 0.48); // rear decklip / subtle spoiler tip
  profile.lineTo(0.78, 0.47);
  profile.lineTo(0.32, 0.72); // fastback rear glass slope
  profile.lineTo(-0.18, 0.72); // roof crown
  profile.lineTo(-0.56, 0.48); // raked windshield base
  profile.lineTo(-0.94, 0.39); // low sporty hood slope
  profile.lineTo(-1.01, 0.25); // front splitter nose
  profile.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(profile, {
    depth: 0.98,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.055,
    bevelSegments: 4,
    curveSegments: 8,
  });
  bodyGeo.translate(0, 0, -0.49);
  bodyGeo.rotateY(-Math.PI / 2); // Align -X profile nose to -Z forward (toward sensor)

  const shell = new THREE.Mesh(bodyGeo, mats.carPaintMat);
  shell.castShadow = !isSoftwareGl;
  shell.receiveShadow = !isSoftwareGl;
  car.add(shell);

  // Sculpted lower dark aerodynamic side skirts, front splitter & rear diffuser
  const underTrim = new THREE.Mesh(
    createBeveledBoxGeo(1.12, 0.08, 2.06, 0.06, 0.015, 4),
    mats.darkPlasticMat,
  );
  underTrim.position.set(0, 0.14, 0.01);
  car.add(underTrim);

  // Flared front/rear crimson fender arches framing the wheel openings
  for (const fx of [-0.51, 0.51]) {
    for (const fz of [-0.58, 0.58]) {
      const well = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.18, 16), mats.blackHeaderMat);
      well.rotation.z = Math.PI / 2;
      well.position.set(fx * 0.92, 0.22, fz);
      car.add(well);
    }
  }

  // 2. Wrap-around tinted smoked panoramic glass canopy (windshield + side windows + fastback)
  const glassProfile = new THREE.Shape();
  glassProfile.moveTo(-0.54, 0.49);
  glassProfile.lineTo(0.72, 0.49);
  glassProfile.lineTo(0.28, 0.75);
  glassProfile.lineTo(-0.17, 0.75);
  glassProfile.closePath();

  const glassGeo = new THREE.ExtrudeGeometry(glassProfile, {
    depth: 0.86,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.025,
    bevelSegments: 3,
  });
  glassGeo.translate(0, 0, -0.43);
  glassGeo.rotateY(-Math.PI / 2);
  const cabinGlass = new THREE.Mesh(glassGeo, mats.tintedGlassMat);
  cabinGlass.position.y = 0.005;
  car.add(cabinGlass);

  // Rear carbon ducktail wing + Dual side wing mirrors
  const spoiler = new THREE.Mesh(createBeveledBoxGeo(1.02, 0.05, 0.14, 0.02, 0.01, 3), mats.darkMetalMat);
  spoiler.position.set(0, 0.54, 0.93);
  car.add(spoiler);

  for (const sx of [-1, 1]) {
    const mirrorCap = new THREE.Mesh(createBeveledBoxGeo(0.14, 0.07, 0.1, 0.025, 0.01, 2), mats.carPaintMat);
    mirrorCap.position.set(sx * 0.59, 0.49, -0.34);
    car.add(mirrorCap);
  }

  // 3. Front Grille, Crisp LED Projector Headlights (-Z facing sensor!), Rear Lightbar & Twin Chrome Exhausts
  const frontGrille = new THREE.Mesh(createBeveledBoxGeo(0.54, 0.12, 0.06, 0.02, 0.008, 2), mats.blackHeaderMat);
  frontGrille.position.set(0, 0.22, -1.03);
  car.add(frontGrille);

  const drlMat = new THREE.MeshStandardMaterial({
    color: '#F8FAFC',
    emissive: isAlertClose ? '#FEF08A' : '#E0F2FE',
    emissiveIntensity: 1.5,
    roughness: 0.1,
  });
  for (const hx of [-0.36, 0.36]) {
    const headHousing = new THREE.Mesh(createBeveledBoxGeo(0.22, 0.09, 0.08, 0.02, 0.008, 2), mats.darkMetalMat);
    headHousing.position.set(hx, 0.31, -0.99);
    const drl = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.055, 0.04), drlMat);
    drl.position.set(hx, 0.315, -1.025);
    car.add(headHousing, drl);
  }

  // Rear full-width crimson LED brake lightbar + dual chrome exhaust tips
  const tailBar = new THREE.Mesh(
    createBeveledBoxGeo(0.88, 0.07, 0.05, 0.015, 0.006, 2),
    new THREE.MeshStandardMaterial({
      color: '#EF4444',
      emissive: isAlertClose ? '#FF1F1F' : '#991B1B',
      emissiveIntensity: isAlertClose ? 2.1 : 0.75,
      roughness: 0.15,
    }),
  );
  tailBar.position.set(0, 0.37, 1.0);
  car.add(tailBar);

  for (const ex of [-0.26, 0.26]) {
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.09, 12), mats.chromeMat);
    tip.rotation.x = Math.PI / 2;
    tip.position.set(ex, 0.17, 1.04);
    car.add(tip);
  }

  // 4. Sculpted Tire Profile (LatheGeometry) + 5-Spoke Machined Alloy Rims + Red Calipers
  const tirePts = [
    new THREE.Vector2(0.14, -0.075),
    new THREE.Vector2(0.215, -0.072),
    new THREE.Vector2(0.228, -0.045),
    new THREE.Vector2(0.228, 0.045),
    new THREE.Vector2(0.215, 0.072),
    new THREE.Vector2(0.14, 0.075),
  ];
  const tireGeo = new THREE.LatheGeometry(tirePts, 20);
  tireGeo.rotateZ(Math.PI / 2);

  const rimRingGeo = new THREE.TorusGeometry(0.135, 0.016, 8, 18);
  rimRingGeo.rotateY(Math.PI / 2);

  const rotorGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.03, 14);
  rotorGeo.rotateZ(Math.PI / 2);

  const spokeGeo = new THREE.BoxGeometry(0.024, 0.24, 0.026);
  const spokeInst = new THREE.InstancedMesh(spokeGeo, mats.chromeMat, 20); // 4 wheels x 5 spokes
  let spokeIdx = 0;

  for (const wx of [-0.55, 0.55]) {
    for (const wz of [-0.58, 0.58]) {
      const tire = new THREE.Mesh(tireGeo, mats.rubberTireMat);
      tire.position.set(wx, 0.22, wz);
      tire.castShadow = !isSoftwareGl;

      const rotor = new THREE.Mesh(rotorGeo, mats.darkMetalMat);
      rotor.position.set(wx * 0.96, 0.22, wz);

      const outerSign = wx > 0 ? 1 : -1;
      const rimRing = new THREE.Mesh(rimRingGeo, mats.chromeMat);
      rimRing.position.set(wx + outerSign * 0.056, 0.22, wz);

      const lugHub = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.03, 12), mats.darkMetalMat);
      lugHub.rotation.z = Math.PI / 2;
      lugHub.position.set(wx + outerSign * 0.058, 0.22, wz);

      const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.08, 0.055), mats.carPaintMat);
      caliper.position.set(wx + outerSign * 0.025, 0.25, wz - 0.06);

      car.add(tire, rotor, rimRing, lugHub, caliper);

      for (let s = 0; s < 5; s++) {
        const ang = (s / 5) * Math.PI * 2;
        _dummy.position.set(wx + outerSign * 0.058, 0.22, wz);
        _dummy.rotation.set(ang, 0, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        spokeInst.setMatrixAt(spokeIdx++, _dummy.matrix);
      }
    }
  }
  spokeInst.instanceMatrix.needsUpdate = true;
  car.add(spokeInst);

  return car;
}

/**
 * Builds an injection-molded white MB-102 prototyping breadboard with interlocking dovetail tabs,
 * chamfered outer edges, crisp row/column legends, recessed DIP center ravine, and 2.54mm tie sockets.
 */
export function buildRealisticBreadboard3d(
  bbW: number,
  bbD: number,
  bbCenter: THREE.Vector3,
  mats: WorkbenchMaterialSet,
  disposableTextures: THREE.Texture[],
  isSoftwareGl: boolean,
): THREE.Group {
  const bbGroup = new THREE.Group();
  bbGroup.position.set(bbCenter.x, 0.11, bbCenter.z);

  const absSideMat = new THREE.MeshStandardMaterial({ color: '#DDE3EC', roughness: 0.44, metalness: 0.03 });
  const body = new THREE.Mesh(createBeveledBoxGeo(bbW, 0.22, bbD, 0.09, 0.018, 4), absSideMat);
  body.castShadow = !isSoftwareGl;
  body.receiveShadow = !isSoftwareGl;
  bbGroup.add(body);

  const bbTex = createHighResBreadboardTexture();
  disposableTextures.push(bbTex);
  const topPlate = new THREE.Mesh(
    new THREE.PlaneGeometry(bbW - 0.06, bbD - 0.06),
    new THREE.MeshStandardMaterial({ map: bbTex, roughness: 0.4, metalness: 0.04 }),
  );
  topPlate.rotation.x = -Math.PI / 2;
  topPlate.position.y = 0.112;
  topPlate.receiveShadow = !isSoftwareGl;
  bbGroup.add(topPlate);

  // Molded interlocking dovetail mounting lugs on left edge
  const tabInst = new THREE.InstancedMesh(createBeveledBoxGeo(0.12, 0.18, 0.34, 0.02, 0.008, 2), absSideMat, 3);
  [-bbD * 0.3, 0, bbD * 0.3].forEach((tz, idx) => {
    _dummy.position.set(-bbW / 2 - 0.05, -0.01, tz);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    tabInst.setMatrixAt(idx, _dummy.matrix);
  });
  tabInst.instanceMatrix.needsUpdate = true;
  bbGroup.add(tabInst);

  // Subtle recessed center DIP valley trim
  const ravine = new THREE.Mesh(
    new THREE.BoxGeometry(bbW * 0.92, 0.012, 0.3),
    new THREE.MeshStandardMaterial({ color: '#C2CCD8', roughness: 0.72 }),
  );
  ravine.position.y = 0.113;
  bbGroup.add(ravine);

  void mats;
  return bbGroup;
}

function addTerminalScrewBlock(
  group: THREE.Group,
  x: number,
  y: number,
  z: number,
  pinsCount: number,
  blockColor: string,
  mats: WorkbenchMaterialSet,
  rotY = 0,
): void {
  const bGroup = new THREE.Group();
  bGroup.position.set(x, y, z);
  bGroup.rotation.y = rotY;

  const w = pinsCount * 0.28 + 0.08;
  const housing = new THREE.Mesh(
    createBeveledBoxGeo(w, 0.34, 0.34, 0.025, 0.01, 2),
    new THREE.MeshStandardMaterial({ color: blockColor, roughness: 0.42 }),
  );
  housing.position.y = 0.17;
  bGroup.add(housing);

  const screwInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.075, 0.075, 0.05, 12), mats.chromeMat, pinsCount);
  const pocketInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.14, 0.14, 0.06), mats.blackHeaderMat, pinsCount);
  for (let i = 0; i < pinsCount; i++) {
    const px = -((pinsCount - 1) * 0.28) / 2 + i * 0.28;
    _dummy.position.set(px, 0.35, 0);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    screwInst.setMatrixAt(i, _dummy.matrix);

    _dummy.position.set(px, 0.13, 0.16);
    _dummy.updateMatrix();
    pocketInst.setMatrixAt(i, _dummy.matrix);
  }
  screwInst.instanceMatrix.needsUpdate = true;
  pocketInst.instanceMatrix.needsUpdate = true;
  bGroup.add(screwInst, pocketInst);
  group.add(bGroup);
}

/**
 * Builds every 3D workbench component (motors, drones, cars, batteries, displays, sensors,
 * passives) with sculpted multi-part geometry and registers exact world pin coordinates.
 */
export function buildWorkbenchComponent3d(ctx: BuildComponentContext): THREE.Group {
  const {
    comp,
    spec,
    simState,
    center,
    cW,
    cD,
    toWorld,
    breadboardFrontZ,
    pinWorldMap,
    rotors,
    disposableTextures,
    mats,
    isSoftwareGl,
    createLabelTexture,
    createUltrasonicPcbTexture,
    createTransducerMeshTexture,
    addCallout,
  } = ctx;

  const isActive = Boolean(simState?.active);
  const group = new THREE.Group();
  group.position.copy(center);
  const rotDeg = normalizeRotation(comp.rotation);
  group.rotation.y = -((rotDeg * Math.PI) / 180);

  // Pin studs seated neatly at component tie-points
  const studInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.048, 0.048, 0.28, 8), mats.goldMat, spec.pins.length);
  spec.pins.forEach((p, idx) => {
    const rotPin = getRotatedPinOffset(p.x, p.y, spec.width, spec.height, rotDeg);
    pinWorldMap.set(`${comp.instanceId}:${p.id}`, toWorld(comp.x + rotPin.x, comp.y + rotPin.y, 0.45));
    const unrotPw = toWorld(comp.x + p.x, comp.y + p.y, 0.45);
    _dummy.position.set(unrotPw.x - center.x, 0.14, unrotPw.z - center.z);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    studInst.setMatrixAt(idx, _dummy.matrix);
  });
  studInst.instanceMatrix.needsUpdate = true;
  group.add(studInst);

  if (comp.typeId === 'bldc-motor') {
    // Carbon fiber X-mount + visible wound copper stator coils + red CNC vented outrunner bell + twisted airfoil prop
    const mount = new THREE.Mesh(createBeveledBoxGeo(1.38, 0.1, 1.38, 0.18, 0.012, 4), mats.darkMetalMat);
    mount.position.y = 0.06;
    group.add(mount);

    const coilInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.11, 0.34, 0.16), mats.copperMat, 12);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      _dummy.position.set(Math.sin(a) * 0.42, 0.34, Math.cos(a) * 0.42);
      _dummy.rotation.set(0, a, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      coilInst.setMatrixAt(i, _dummy.matrix);
    }
    coilInst.instanceMatrix.needsUpdate = true;
    group.add(coilInst);

    const bellMat = new THREE.MeshStandardMaterial({ color: '#DC2626', metalness: 0.82, roughness: 0.2 });
    const bellTop = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.56, 0.42, 24), bellMat);
    bellTop.position.y = 0.54;
    bellTop.castShadow = !isSoftwareGl;
    const bellTrim = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.032, 8, 24), mats.chromeMat);
    bellTrim.rotation.x = Math.PI / 2;
    bellTrim.position.y = 0.74;
    group.add(bellTop, bellTrim);

    const rotorGroup = new THREE.Group();
    rotorGroup.position.y = 0.86;
    const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.34, 16), mats.chromeMat);
    spinner.position.y = 0.15;
    rotorGroup.add(spinner);

    // Sculpted cambered drone propeller blades (curved pitched airfoils)
    const bladeMat = new THREE.MeshStandardMaterial({
      color: isActive ? '#0EA5E9' : '#1E293B',
      roughness: 0.28,
      metalness: 0.15,
    });
    for (const dir of [-1, 1]) {
      for (const ortho of [false, true]) {
        const blade = new THREE.Mesh(createBeveledBoxGeo(1.18, 0.036, 0.24, 0.08, 0.01, 4), bladeMat);
        blade.position.set(ortho ? 0 : dir * 0.62, 0.02, ortho ? dir * 0.62 : 0);
        blade.rotation.y = ortho ? Math.PI / 2 : 0;
        blade.rotation.x = dir * 0.18;
        blade.castShadow = !isSoftwareGl;
        rotorGroup.add(blade);
      }
    }
    group.add(rotorGroup);
    if (isActive) rotors.push({ obj: rotorGroup, axis: 'y', speed: 16 });
  } else if (comp.typeId === 'cooling-fan') {
    const frame = new THREE.Mesh(createBeveledBoxGeo(1.78, 0.42, 1.78, 0.18, 0.02, 4), mats.darkPlasticMat);
    frame.position.y = 0.22;
    frame.castShadow = !isSoftwareGl;
    group.add(frame);

    const shroudRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.74, 0.08, 10, 28),
      new THREE.MeshStandardMaterial({
        color: isActive ? '#38BDF8' : '#334155',
        emissive: isActive ? '#0284C7' : '#000000',
        emissiveIntensity: isActive ? 0.65 : 0,
      }),
    );
    shroudRing.rotation.x = Math.PI / 2;
    shroudRing.position.y = 0.44;
    group.add(shroudRing);

    const impeller = new THREE.Group();
    impeller.position.y = 0.34;
    impeller.add(new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.22, 18), mats.brushedAlumMat));
    const bladeMat = new THREE.MeshStandardMaterial({
      color: isActive ? '#38BDF8' : '#64748B',
      roughness: 0.3,
      metalness: 0.15,
    });
    for (let i = 0; i < 7; i++) {
      const b = new THREE.Mesh(createBeveledBoxGeo(0.22, 0.04, 0.54, 0.04, 0.008, 2), bladeMat);
      const a = (i / 7) * Math.PI * 2;
      b.position.set(Math.sin(a) * 0.42, 0, Math.cos(a) * 0.42);
      b.rotation.y = a + 0.25;
      b.rotation.z = 0.42;
      impeller.add(b);
    }
    group.add(impeller);
    if (isActive) rotors.push({ obj: impeller, axis: 'y', speed: 12 });
  } else if (comp.typeId === 'tt-gear-motor') {
    // Authentic Yellow TT Gearbox Clamshell + Rear Brushed 130 Motor + White Retaining Strap + Treaded Robot Wheel
    const gearMat = new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.34, metalness: 0.04 });
    const gearbox = new THREE.Mesh(createBeveledBoxGeo(1.18, 0.56, 0.72, 0.08, 0.02, 4), gearMat);
    gearbox.position.set(-0.22, 0.34, 0);
    gearbox.castShadow = !isSoftwareGl;

    const motorCan = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.62, 18), mats.brushedAlumMat);
    motorCan.rotation.z = Math.PI / 2;
    motorCan.position.set(-1.02, 0.34, 0);
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.54, 0.52), mats.whiteShroudMat);
    strap.position.set(-0.92, 0.34, 0);
    const shaftStub = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.16, 0.12), mats.whiteShroudMat);
    shaftStub.position.set(0.5, 0.34, 0);
    group.add(gearbox, motorCan, strap, shaftStub);

    const wheelGroup = new THREE.Group();
    wheelGroup.position.set(0.68, 0.58, 0);

    const tirePts = [
      new THREE.Vector2(0.36, -0.18),
      new THREE.Vector2(0.56, -0.17),
      new THREE.Vector2(0.58, -0.13),
      new THREE.Vector2(0.58, 0.13),
      new THREE.Vector2(0.56, 0.17),
      new THREE.Vector2(0.36, 0.18),
    ];
    const tireGeo = new THREE.LatheGeometry(tirePts, 24);
    tireGeo.rotateZ(Math.PI / 2);
    const tire = new THREE.Mesh(tireGeo, mats.rubberTireMat);
    tire.castShadow = !isSoftwareGl;

    // 18 rubber tread lugs around the tire circumference
    const lugInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.32, 0.045, 0.07), mats.rubberTireMat, 18);
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      _dummy.position.set(0, Math.cos(a) * 0.59, Math.sin(a) * 0.59);
      _dummy.rotation.set(-a, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      lugInst.setMatrixAt(i, _dummy.matrix);
    }
    lugInst.instanceMatrix.needsUpdate = true;

    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.36, 18), gearMat);
    rim.rotation.z = Math.PI / 2;
    const hubScrew = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.4, 12), mats.chromeMat);
    hubScrew.rotation.z = Math.PI / 2;

    wheelGroup.add(tire, lugInst, rim, hubScrew);
    for (let s = 0; s < 6; s++) {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.58, 0.07), mats.darkPlasticMat);
      sp.rotation.x = (s / 6) * Math.PI;
      wheelGroup.add(sp);
    }
    group.add(wheelGroup);
    if (isActive) rotors.push({ obj: wheelGroup, axis: 'x', speed: 8.5 });
  } else if (comp.typeId === 'dc-motor') {
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.78, 22), mats.brushedAlumMat);
    can.position.y = 0.42;
    can.castShadow = !isSoftwareGl;
    const endbell = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.14, 22), mats.darkPlasticMat);
    endbell.position.y = 0.09;
    const bushing = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.1, 16), mats.goldMat);
    bushing.position.y = 0.84;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.32, 12), mats.chromeMat);
    shaft.position.y = 0.96;
    group.add(can, endbell, bushing, shaft);

    const rotor = new THREE.Group();
    rotor.position.y = 1.06;
    const bladeCol = new THREE.MeshStandardMaterial({ color: isActive ? '#0284C7' : '#64748B', roughness: 0.3 });
    for (let b = 0; b < 3; b++) {
      const blade = new THREE.Mesh(createBeveledBoxGeo(0.75, 0.04, 0.18, 0.04, 0.008, 2), bladeCol);
      const a = (b / 3) * Math.PI * 2;
      blade.position.set(Math.cos(a) * 0.38, 0, Math.sin(a) * 0.38);
      blade.rotation.y = -a;
      blade.rotation.x = 0.22;
      rotor.add(blade);
    }
    group.add(rotor);
    if (isActive) rotors.push({ obj: rotor, axis: 'y', speed: 12 });
  } else if (comp.typeId === 'servo') {
    const sgBlue = new THREE.MeshPhysicalMaterial({
      color: '#0284C7',
      roughness: 0.22,
      transmission: 0.25,
      thickness: 0.4,
      transparent: true,
      opacity: 0.9,
    });
    const body = new THREE.Mesh(createBeveledBoxGeo(1.44, 0.74, 0.78, 0.06, 0.018, 4), sgBlue);
    body.position.y = 0.39;
    body.castShadow = !isSoftwareGl;
    const flanges = new THREE.Mesh(createBeveledBoxGeo(1.88, 0.09, 0.76, 0.04, 0.01, 3), sgBlue);
    flanges.position.y = 0.56;
    const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.36, 0.22, 20), sgBlue);
    turret.position.set(0.35, 0.82, 0);
    group.add(body, flanges, turret);

    const angleDeg = simState?.outputValue ?? 45;
    const horn = new THREE.Group();
    horn.position.set(0.35, 0.96, 0);
    horn.rotation.y = -((angleDeg - 90) * Math.PI) / 180;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.1, 16), mats.whiteShroudMat);
    const arm = new THREE.Mesh(createBeveledBoxGeo(0.92, 0.075, 0.2, 0.06, 0.012, 3), mats.whiteShroudMat);
    arm.position.x = 0.34;
    const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 10), mats.chromeMat);
    horn.add(hub, arm, screw);
    group.add(horn);
  } else if (comp.typeId === 'l298n-driver') {
    const redPcb = new THREE.Mesh(
      createBeveledBoxGeo(cW * 0.9, 0.14, cD * 0.86, 0.08, 0.015, 4),
      new THREE.MeshStandardMaterial({ color: '#B91C1C', roughness: 0.38, metalness: 0.08 }),
    );
    redPcb.position.y = 0.1;
    redPcb.castShadow = !isSoftwareGl;
    group.add(redPcb);

    // Extruded anodized multi-fin aluminum heatsink + bolted Multiwatt-15 L298N IC
    const hsBase = new THREE.Mesh(createBeveledBoxGeo(1.38, 0.72, 0.58, 0.03, 0.012, 3), mats.darkMetalMat);
    hsBase.position.set(0, 0.5, -0.35);
    hsBase.castShadow = !isSoftwareGl;
    group.add(hsBase);

    const finInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.09, 0.74, 0.38), mats.darkMetalMat, 6);
    for (let f = 0; f < 6; f++) {
      _dummy.position.set(-0.55 + f * 0.22, 0.52, -0.58);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      finInst.setMatrixAt(f, _dummy.matrix);
    }
    finInst.instanceMatrix.needsUpdate = true;
    group.add(finInst);

    const l298Ic = new THREE.Mesh(createBeveledBoxGeo(0.95, 0.52, 0.18, 0.02, 0.008, 2), mats.darkPlasticMat);
    l298Ic.position.set(0, 0.45, -0.02);
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.12, 12), mats.chromeMat);
    bolt.rotation.x = Math.PI / 2;
    bolt.position.set(0, 0.68, 0.06);
    group.add(l298Ic, bolt);

    // 3 signature Blue Screw Terminal Blocks + 2 black/silver radial filter caps
    addTerminalScrewBlock(group, -cW * 0.32, 0.17, 0.15, 2, '#0284C7', mats, Math.PI / 2);
    addTerminalScrewBlock(group, cW * 0.32, 0.17, 0.15, 2, '#0284C7', mats, -Math.PI / 2);
    addTerminalScrewBlock(group, -0.22, 0.17, cD * 0.28, 3, '#0284C7', mats, 0);

    for (const cx of [0.35, 0.65]) {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.42, 16), mats.darkPlasticMat);
      cap.position.set(cx, 0.38, 0.28);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.02, 16), mats.chromeMat);
      top.position.set(cx, 0.59, 0.28);
      group.add(cap, top);
    }
  } else if (comp.typeId === 'esc-30a') {
    const tex = createLabelTexture('30A BLHeli', isActive ? 'ARMED OK' : '2-4S ESC', '#D97706', '#0F172A');
    disposableTextures.push(tex);
    const body = new THREE.Mesh(
      createBeveledBoxGeo(cW * 0.8, 0.34, cD * 0.64, 0.06, 0.02, 4),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.32 }),
    );
    body.position.y = 0.22;
    body.castShadow = !isSoftwareGl;
    // Yellow XT60 plug + 3 gold bullet leads
    const xt60 = new THREE.Mesh(
      createBeveledBoxGeo(0.46, 0.24, 0.32, 0.04, 0.012, 3),
      new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.36 }),
    );
    xt60.position.set(-cW * 0.36, 0.2, 0.45);
    group.add(body, xt60);
    for (let i = 0; i < 3; i++) {
      const bullet = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.24, 10), mats.goldMat);
      bullet.rotation.z = Math.PI / 2;
      bullet.position.set(cW * 0.44, 0.2, -0.22 + i * 0.22);
      group.add(bullet);
    }
  } else if (comp.typeId.startsWith('led-')) {
    const ledCol = spec.color ?? '#EF4444';
    for (const lx of [-0.18, 0.18]) {
      const lead = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.34, 8), mats.chromeMat);
      lead.position.set(lx, 0.17, 0);
      group.add(lead);
    }
    const anvil = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.22, 0.04), mats.chromeMat);
    anvil.position.set(-0.07, 0.44, 0);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.04), mats.chromeMat);
    post.position.set(0.08, 0.45, 0);
    group.add(anvil, post);

    const ledProfile: THREE.Vector2[] = [
      new THREE.Vector2(0.001, 0),
      new THREE.Vector2(0.35, 0),
      new THREE.Vector2(0.35, 0.08),
      new THREE.Vector2(0.29, 0.095),
      new THREE.Vector2(0.285, 0.42),
    ];
    for (let li = 1; li <= 9; li++) {
      const ang = (li / 9) * (Math.PI / 2);
      ledProfile.push(new THREE.Vector2(Math.cos(ang) * 0.285, 0.42 + Math.sin(ang) * 0.285));
    }
    const domeMat = new THREE.MeshPhysicalMaterial({
      color: ledCol,
      emissive: isActive ? ledCol : '#2A080C',
      emissiveIntensity: isActive ? 2.2 : 0.14,
      roughness: 0.1,
      clearcoat: 1.0,
      transparent: true,
      opacity: isActive ? 0.94 : 0.78,
    });
    const ledLens = new THREE.Mesh(new THREE.LatheGeometry(ledProfile, 22), domeMat);
    ledLens.position.y = 0.28;
    ledLens.castShadow = !isSoftwareGl;
    group.add(ledLens);

    if (isActive) {
      const halo = new THREE.Mesh(
        new THREE.SphereGeometry(0.68, 16, 14),
        new THREE.MeshBasicMaterial({ color: ledCol, transparent: true, opacity: 0.24, depthWrite: false }),
      );
      halo.position.y = 0.62;
      group.add(halo);
    }
  } else if (comp.typeId === 'button') {
    const pressed = comp.controlValue > 0;
    const base = new THREE.Mesh(createBeveledBoxGeo(1.16, 0.24, 1.16, 0.05, 0.015, 3), mats.darkPlasticMat);
    base.position.y = 0.14;
    const plate = new THREE.Mesh(createBeveledBoxGeo(1.1, 0.07, 1.1, 0.04, 0.01, 3), mats.brushedAlumMat);
    plate.position.y = 0.3;
    const plunger = new THREE.Mesh(
      new THREE.CylinderGeometry(0.34, 0.37, pressed ? 0.14 : 0.32, 20),
      new THREE.MeshStandardMaterial({ color: pressed ? '#10B981' : '#EF4444', roughness: 0.28 }),
    );
    plunger.position.y = pressed ? 0.41 : 0.5;
    group.add(base, plate, plunger);
  } else if (comp.typeId === 'potentiometer') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.28, 20), mats.brushedAlumMat);
    base.position.y = 0.18;
    const hexNut = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.1, 6), mats.goldMat);
    hexNut.position.y = 0.36;
    const knob = new THREE.Group();
    knob.position.y = 0.58;
    knob.rotation.y = -((comp.controlValue / 100) * Math.PI * 1.5 - Math.PI * 0.75);
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.35, 0.36, 22), mats.darkPlasticMat);
    const pointer = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 0.26), mats.whiteShroudMat);
    pointer.position.set(0, 0.18, -0.14);
    knob.add(dial, pointer);
    group.add(base, hexNut, knob);
  } else if (comp.typeId === 'joystick') {
    const pcb = new THREE.Mesh(createBeveledBoxGeo(cW * 0.86, 0.14, cD * 0.86, 0.06, 0.014, 3), mats.darkPlasticMat);
    pcb.position.y = 0.1;
    const gimbal = new THREE.Mesh(createBeveledBoxGeo(0.92, 0.38, 0.92, 0.04, 0.012, 3), mats.brushedAlumMat);
    gimbal.position.y = 0.36;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.35, 14), mats.darkPlasticMat);
    shaft.position.y = 0.65;
    const thumb = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.32, 0.16, 22), mats.rubberTireMat);
    thumb.position.y = 0.86;
    group.add(pcb, gimbal, shaft, thumb);
  } else if (comp.typeId === 'ultrasonic') {
    const usPcbTex = createUltrasonicPcbTexture();
    const usMeshTex = createTransducerMeshTexture();
    disposableTextures.push(usPcbTex, usMeshTex);

    const usSideMat = new THREE.MeshStandardMaterial({ color: '#1E3A8A', roughness: 0.45 });
    const usFrontMat = new THREE.MeshStandardMaterial({ map: usPcbTex, roughness: 0.34, metalness: 0.12 });
    const pcb = new THREE.Mesh(createBeveledBoxGeo(2.65, 1.04, 0.16, 0.06, 0.014, 4), usSideMat);
    pcb.position.set(0, 0.62, -0.14);
    pcb.castShadow = !isSoftwareGl;
    const frontFace = new THREE.Mesh(new THREE.PlaneGeometry(2.58, 0.98), usFrontMat);
    frontFace.position.set(0, 0.62, -0.056);
    group.add(pcb, frontFace);

    const xtal = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.44, 14), mats.brushedAlumMat);
    xtal.rotation.z = Math.PI / 2;
    xtal.position.set(0, 0.96, 0.04);
    group.add(xtal);

    const grilleMat = new THREE.MeshStandardMaterial({ map: usMeshTex, metalness: 0.58, roughness: 0.34 });
    for (const sx of [-0.7, 0.7]) {
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.42, 0.54, 24), mats.brushedAlumMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(sx, 0.58, 0.21);
      barrel.castShadow = !isSoftwareGl;
      const lipRing = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.032, 10, 24), mats.chromeMat);
      lipRing.position.set(sx, 0.58, 0.48);
      const meshDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.04, 22), grilleMat);
      meshDisc.rotation.x = Math.PI / 2;
      meshDisc.position.set(sx, 0.58, 0.465);
      const acousticCore = new THREE.Mesh(
        new THREE.SphereGeometry(0.12, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
        mats.darkMetalMat,
      );
      acousticCore.rotation.x = Math.PI / 2;
      acousticCore.position.set(sx, 0.58, 0.465);
      group.add(barrel, lipRing, meshDisc, acousticCore);
    }

    // Photorealistic sculpted Crimson Sports Coupe Obstacle placed past breadboard edge
    const distCm = Math.max(5, Math.min(100, comp.controlValue));
    const targetWorldZ = Math.max(center.z + 2.35, breadboardFrontZ + 1.25) + (distCm / 100) * 1.45;
    const carOffsetZ = targetWorldZ - center.z;
    const carGroup = buildRealisticSportsCar3d(mats, isSoftwareGl, distCm < 25);
    carGroup.position.set(0, -0.15, carOffsetZ);
    group.add(carGroup);

    const waveStartZ = Math.max(0.85, breadboardFrontZ - center.z + 0.08);
    const waveEndZ = Math.max(waveStartZ + 0.35, carOffsetZ - 1.05);
    for (let wIdx = 0; wIdx < 3; wIdx++) {
      const frac = (wIdx + 0.4) / 3.0;
      const waveZ = waveStartZ + (waveEndZ - waveStartZ) * frac;
      const wave = new THREE.Mesh(
        new THREE.TorusGeometry(0.28 + wIdx * 0.14, 0.022, 8, 22, Math.PI),
        new THREE.MeshBasicMaterial({
          color: distCm < 25 ? '#F59E0B' : '#38BDF8',
          transparent: true,
          opacity: 0.55 - wIdx * 0.13,
          depthWrite: false,
        }),
      );
      wave.rotation.x = Math.PI / 2;
      wave.position.set(0, 0.56, waveZ);
      group.add(wave);
    }

    addCallout(
      `Obstacle · ${distCm}cm`,
      new THREE.Vector3(center.x, 1.35, targetWorldZ),
      distCm < 25 ? '#D97706' : '#EF4444',
    );
  } else if (comp.typeId.startsWith('transistor-') || comp.typeId.startsWith('mosfet-')) {
    const isTo220 =
      comp.typeId === 'mosfet-n' ||
      comp.typeId === 'mosfet-p' ||
      comp.typeId === 'transistor-darlington' ||
      comp.typeId === 'transistor-igbt';
    if (isTo220) {
      // Drilled aluminum/copper heatsink tab with real circular screw hole + chamfered epoxy package
      const tab = new THREE.Mesh(createDrilledTabGeo(0.86, 0.94, 0.09, 0.13), mats.brushedAlumMat);
      tab.position.set(0, 0.72, -0.2);
      const resin = new THREE.Mesh(createBeveledBoxGeo(0.88, 0.66, 0.32, 0.03, 0.015, 3), mats.darkPlasticMat);
      resin.position.set(0, 0.46, 0.02);
      resin.castShadow = !isSoftwareGl;
      group.add(tab, resin);
    } else {
      const col =
        comp.typeId === 'transistor-pnp'
          ? '#312E81'
          : comp.typeId === 'transistor-jfet'
            ? '#065F46'
            : '#141923';
      const cyl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.36, 0.36, 0.62, 18, 1, false, 0, Math.PI * 1.35),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.42 }),
      );
      cyl.position.y = 0.46;
      cyl.castShadow = !isSoftwareGl;
      group.add(cyl);
    }
    if (isActive) {
      const ind = new THREE.Mesh(
        new THREE.TorusGeometry(0.52, 0.04, 8, 20),
        new THREE.MeshStandardMaterial({ color: '#10B981', emissive: '#10B981', emissiveIntensity: 1.5 }),
      );
      ind.rotation.x = Math.PI / 2;
      ind.position.y = 0.08;
      group.add(ind);
    }
  } else if (comp.typeId.startsWith('battery-') || comp.typeId === 'solar-panel') {
    if (comp.typeId === 'battery-liion') {
      const cell = new THREE.Mesh(
        new THREE.CylinderGeometry(0.36, 0.36, 1.82, 22),
        new THREE.MeshStandardMaterial({ color: '#2563EB', roughness: 0.28, metalness: 0.28 }),
      );
      cell.rotation.z = Math.PI / 2;
      cell.position.y = 0.38;
      cell.castShadow = !isSoftwareGl;
      const whiteRing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.04, 8, 18), mats.whiteShroudMat);
      whiteRing.rotation.y = Math.PI / 2;
      whiteRing.position.set(0.88, 0.38, 0);
      const posNib = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.12, 14), mats.chromeMat);
      posNib.rotation.z = Math.PI / 2;
      posNib.position.set(0.94, 0.38, 0);
      group.add(cell, whiteRing, posNib);
    } else if (comp.typeId === 'solar-panel') {
      const frame = new THREE.Mesh(createBeveledBoxGeo(2.16, 0.14, 1.46, 0.05, 0.015, 3), mats.brushedAlumMat);
      frame.position.y = 0.34;
      frame.rotation.x = 0.2;
      frame.castShadow = !isSoftwareGl;
      const pvTex = createSolarPanelTexture();
      disposableTextures.push(pvTex);
      const wafer = new THREE.Mesh(
        new THREE.PlaneGeometry(1.98, 1.3),
        new THREE.MeshPhysicalMaterial({ map: pvTex, roughness: 0.14, clearcoat: 0.9, metalness: 0.22 }),
      );
      wafer.rotation.x = -Math.PI / 2;
      wafer.position.set(0, 0.074, 0);
      frame.add(wafer);
      group.add(frame);
    } else if (comp.typeId === 'battery-9v') {
      const tex = createLabelTexture('9V ULTRA', 'ALKALINE', '#111827', '#FACC15');
      disposableTextures.push(tex);
      const cell = new THREE.Mesh(
        createBeveledBoxGeo(1.08, 0.85, 1.45, 0.08, 0.02, 4),
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.36, metalness: 0.22 }),
      );
      cell.position.y = 0.45;
      cell.castShadow = !isSoftwareGl;
      const maleSnap = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.16, 12), mats.chromeMat);
      maleSnap.position.set(-0.24, 0.92, -0.45);
      const femSnap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.16, 6), mats.chromeMat);
      femSnap.position.set(0.24, 0.92, -0.45);
      group.add(cell, maleSnap, femSnap);
    } else if (comp.typeId === 'battery-aa-pack') {
      const tray = new THREE.Mesh(createBeveledBoxGeo(cW * 0.84, 0.44, cD * 0.8, 0.06, 0.015, 3), mats.darkPlasticMat);
      tray.position.y = 0.25;
      group.add(tray);
      for (let i = 0; i < 4; i++) {
        const ax = -cW * 0.28 + i * (cW * 0.185);
        const body = new THREE.Mesh(
          new THREE.CylinderGeometry(0.16, 0.16, 1.18, 14),
          new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.3 }),
        );
        body.rotation.x = Math.PI / 2;
        body.position.set(ax, 0.38, 0);
        const top = new THREE.Mesh(new THREE.CylinderGeometry(0.162, 0.162, 0.36, 14), mats.copperMat);
        top.rotation.x = Math.PI / 2;
        top.position.set(ax, 0.38, -0.41);
        group.add(body, top);
      }
    } else {
      const tex = createLabelTexture('3S LiPo', '11.1V 2200mAh', '#0F172A', '#FACC15');
      disposableTextures.push(tex);
      const pack = new THREE.Mesh(
        createBeveledBoxGeo(cW * 0.82, 0.68, cD * 0.76, 0.07, 0.02, 4),
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.38 }),
      );
      pack.position.y = 0.38;
      pack.castShadow = !isSoftwareGl;
      const xt60 = new THREE.Mesh(
        createBeveledBoxGeo(0.42, 0.22, 0.3, 0.04, 0.01, 2),
        new THREE.MeshStandardMaterial({ color: '#FACC15' }),
      );
      xt60.position.set(0.32, 0.24, cD * 0.45);
      const bal = new THREE.Mesh(createBeveledBoxGeo(0.32, 0.14, 0.2, 0.02, 0.008, 2), mats.whiteShroudMat);
      bal.position.set(-0.34, 0.2, cD * 0.44);
      group.add(pack, xt60, bal);
    }
  } else if (comp.typeId.startsWith('resistor-') || comp.typeId === 'diode') {
    const isDiode = comp.typeId === 'diode';
    const leadSpan = Math.max(0.82, cW * 0.42);
    const leadPts = [
      new THREE.Vector3(-leadSpan, 0.04, 0),
      new THREE.Vector3(-leadSpan, 0.34, 0),
      new THREE.Vector3(leadSpan, 0.34, 0),
      new THREE.Vector3(leadSpan, 0.04, 0),
    ];
    const leadCurve = new THREE.CatmullRomCurve3(leadPts, false, 'catmullrom', 0.14);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(leadCurve, 22, 0.032, 8, false), mats.chromeMat));

    if (isDiode) {
      const diodeBody = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.18, 0.96, 18),
        new THREE.MeshStandardMaterial({ color: '#141923', roughness: 0.34, metalness: 0.08 }),
      );
      diodeBody.rotation.z = Math.PI / 2;
      diodeBody.position.y = 0.34;
      diodeBody.castShadow = !isSoftwareGl;
      const cathodeBand = new THREE.Mesh(new THREE.CylinderGeometry(0.184, 0.184, 0.16, 18), mats.chromeMat);
      cathodeBand.rotation.z = Math.PI / 2;
      cathodeBand.position.set(0.28, 0.34, 0);
      group.add(diodeBody, cathodeBand);
    } else {
      const resProfile: THREE.Vector2[] = [
        new THREE.Vector2(0.035, -0.58),
        new THREE.Vector2(0.17, -0.56),
        new THREE.Vector2(0.22, -0.49),
        new THREE.Vector2(0.22, -0.35),
        new THREE.Vector2(0.185, -0.28),
        new THREE.Vector2(0.185, 0.28),
        new THREE.Vector2(0.22, 0.35),
        new THREE.Vector2(0.22, 0.49),
        new THREE.Vector2(0.17, 0.56),
        new THREE.Vector2(0.035, 0.58),
      ];
      const resBody = new THREE.Mesh(
        new THREE.LatheGeometry(resProfile, 22),
        new THREE.MeshStandardMaterial({ color: '#DFBE86', roughness: 0.32, metalness: 0.04 }),
      );
      resBody.rotation.z = Math.PI / 2;
      resBody.position.y = 0.34;
      resBody.castShadow = !isSoftwareGl;
      group.add(resBody);

      const bandColors =
        comp.typeId === 'resistor-220'
          ? ['#DC2626', '#DC2626', '#78350F', '#EAB308']
          : comp.typeId === 'resistor-1k'
            ? ['#78350F', '#111827', '#DC2626', '#EAB308']
            : ['#78350F', '#111827', '#EA580C', '#EAB308'];
      const bandPositions = [-0.38, -0.15, 0.08, 0.38];
      bandColors.forEach((col, bIdx) => {
        const isEndCap = bIdx === 0 || bIdx === 3;
        const isGold = bIdx === 3;
        const rBand = isEndCap ? 0.223 : 0.189;
        const band = new THREE.Mesh(
          new THREE.CylinderGeometry(rBand, rBand, 0.095, 20),
          new THREE.MeshStandardMaterial({ color: col, roughness: isGold ? 0.2 : 0.28, metalness: isGold ? 0.85 : 0.08 }),
        );
        band.rotation.z = Math.PI / 2;
        band.position.set(bandPositions[bIdx], 0.34, 0);
        group.add(band);
      });
    }
  } else if (comp.typeId === 'buzzer') {
    const buzBody = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.7, 0.62, 28), mats.darkPlasticMat);
    buzBody.position.y = 0.38;
    buzBody.castShadow = !isSoftwareGl;
    const topRim = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.045, 10, 28), mats.darkMetalMat);
    topRim.rotation.x = Math.PI / 2;
    topRim.position.y = 0.68;
    const soundHole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.06, 20),
      new THREE.MeshStandardMaterial({ color: '#05070B', roughness: 0.8 }),
    );
    soundHole.position.y = 0.675;
    const brassDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.04, 18), mats.goldMat);
    brassDisc.position.y = 0.69;
    const plusH = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, 0.04), mats.whiteShroudMat);
    plusH.position.set(-0.36, 0.7, -0.18);
    const plusV = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.02, 0.18), mats.whiteShroudMat);
    plusV.position.set(-0.36, 0.7, -0.18);
    group.add(buzBody, topRim, soundHole, brassDisc, plusH, plusV);

    if (isActive) {
      for (const rIdx of [0, 1]) {
        const pulseRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.32 + rIdx * 0.24, 0.022, 8, 24),
          new THREE.MeshBasicMaterial({
            color: '#F59E0B',
            transparent: true,
            opacity: 0.75 - rIdx * 0.28,
            depthWrite: false,
          }),
        );
        pulseRing.rotation.x = Math.PI / 2;
        pulseRing.position.y = 0.84 + rIdx * 0.18;
        group.add(pulseRing);
      }
    }
  } else if (comp.typeId === 'ac-bulb') {
    // Edison E27 threaded screw base + glass A19 bulb envelope + glowing tungsten filament
    const e27Base = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.24, 0.36, 18), mats.goldMat);
    e27Base.position.y = 0.2;
    const threadRing1 = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.028, 6, 18), mats.chromeMat);
    threadRing1.rotation.x = Math.PI / 2;
    threadRing1.position.y = 0.16;
    const threadRing2 = threadRing1.clone();
    threadRing2.position.y = 0.26;
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: isActive ? '#FEF08A' : '#F1F5F9',
      emissive: isActive ? '#FACC15' : '#000000',
      emissiveIntensity: isActive ? 1.85 : 0,
      roughness: 0.12,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.86,
    });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.54, 22, 18), glassMat);
    bulb.position.y = 0.84;
    const filament = new THREE.Mesh(
      new THREE.TorusGeometry(0.14, 0.02, 6, 16, Math.PI),
      new THREE.MeshStandardMaterial({
        color: isActive ? '#FFFBEB' : '#94A3B8',
        emissive: isActive ? '#FDE047' : '#000000',
        emissiveIntensity: isActive ? 2.8 : 0,
      }),
    );
    filament.position.y = 0.76;
    group.add(e27Base, threadRing1, threadRing2, bulb, filament);
    if (isActive) {
      const halo = new THREE.Mesh(
        new THREE.SphereGeometry(0.84, 16, 12),
        new THREE.MeshBasicMaterial({ color: '#FDE047', transparent: true, opacity: 0.24, depthWrite: false }),
      );
      halo.position.y = 0.86;
      group.add(halo);
    }
  } else if (comp.typeId === 'lcd-16x2') {
    const tex = createLcd16x2ScreenTexture(simState?.displayText ?? 'CIRCUITCRAFT', isActive);
    disposableTextures.push(tex);
    const pcb = new THREE.Mesh(
      createBeveledBoxGeo(cW * 0.92, 0.18, cD * 0.84, 0.06, 0.015, 3),
      new THREE.MeshStandardMaterial({ color: '#15803D', roughness: 0.44 }),
    );
    pcb.position.y = 0.12;
    const bezel = new THREE.Mesh(createBeveledBoxGeo(cW * 0.84, 0.2, cD * 0.68, 0.04, 0.012, 3), mats.blackHeaderMat);
    bezel.position.y = 0.26;
    bezel.castShadow = !isSoftwareGl;
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(cW * 0.76, cD * 0.56),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.24 }),
    );
    screen.rotation.x = -Math.PI / 2;
    screen.position.y = 0.365;
    group.add(pcb, bezel, screen);
  } else if (comp.typeId === 'seven-segment') {
    const housing = new THREE.Mesh(createBeveledBoxGeo(1.18, 0.44, 1.48, 0.05, 0.015, 3), mats.darkPlasticMat);
    housing.position.y = 0.26;
    housing.castShadow = !isSoftwareGl;
    group.add(housing);

    // Physical glowing 7-segment display bars (a-g + dp)
    const ch = (simState?.displayText || '8').trim().slice(-1);
    const segMap: Record<string, string> = {
      '0': 'abcdef',
      '1': 'bc',
      '2': 'abged',
      '3': 'abgcd',
      '4': 'fgbc',
      '5': 'afgcd',
      '6': 'afgecd',
      '7': 'abc',
      '8': 'abcdefg',
      '9': 'abcdfg',
      '-': 'g',
    };
    const onMask = isActive ? segMap[ch] ?? 'abcdefg' : '';
    const onSegMat = new THREE.MeshStandardMaterial({
      color: '#FF3B3B',
      emissive: '#FF1F1F',
      emissiveIntensity: 2.3,
    });
    const offSegMat = new THREE.MeshStandardMaterial({ color: '#2E1A1E', roughness: 0.5 });

    const segSpecs: Array<[string, number, number, boolean]> = [
      ['a', 0, -0.46, true],
      ['b', 0.26, -0.23, false],
      ['c', 0.26, 0.23, false],
      ['d', 0, 0.46, true],
      ['e', -0.26, 0.23, false],
      ['f', -0.26, -0.23, false],
      ['g', 0, 0, true],
    ];
    for (const [id, sx, sz, horiz] of segSpecs) {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(horiz ? 0.38 : 0.09, 0.03, horiz ? 0.09 : 0.36),
        onMask.includes(id) ? onSegMat : offSegMat,
      );
      m.position.set(sx, 0.488, sz);
      group.add(m);
    }
  } else if (comp.typeId === 'relay') {
    const pcb = new THREE.Mesh(
      createBeveledBoxGeo(cW * 0.9, 0.14, cD * 0.84, 0.06, 0.014, 3),
      new THREE.MeshStandardMaterial({ color: '#1E3A8A', roughness: 0.42 }),
    );
    pcb.position.y = 0.1;
    const cube = new THREE.Mesh(
      createBeveledBoxGeo(1.05, 0.62, 0.82, 0.04, 0.014, 3),
      new THREE.MeshStandardMaterial({ color: '#0284C7', roughness: 0.25 }),
    );
    cube.position.set(0.1, 0.46, -0.1);
    cube.castShadow = !isSoftwareGl;
    group.add(pcb, cube);
    addTerminalScrewBlock(group, -0.1, 0.17, cD * 0.28, 3, '#15803D', mats);
  } else if (comp.typeId === 'pir-sensor') {
    const pcb = new THREE.Mesh(
      createBeveledBoxGeo(cW * 0.88, 0.14, cD * 0.8, 0.06, 0.014, 3),
      new THREE.MeshStandardMaterial({ color: '#15803D', roughness: 0.45 }),
    );
    pcb.position.y = 0.1;
    // Iconic low-poly faceted Fresnel translucent PIR dome
    const fresnelDome = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.56, 1),
      new THREE.MeshStandardMaterial({
        color: '#F8FAFC',
        roughness: 0.32,
        flatShading: true,
        emissive: isActive ? '#FACC15' : '#000000',
        emissiveIntensity: isActive ? 0.45 : 0,
      }),
    );
    fresnelDome.position.y = 0.42;
    group.add(pcb, fresnelDome);
  } else if (comp.typeId === 'dht11') {
    const pcb = new THREE.Mesh(createBeveledBoxGeo(cW * 0.86, 0.14, cD * 0.8, 0.05, 0.012, 3), mats.darkPlasticMat);
    pcb.position.y = 0.1;
    const cage = new THREE.Mesh(
      createBeveledBoxGeo(cW * 0.66, 0.56, cD * 0.56, 0.05, 0.014, 3),
      new THREE.MeshStandardMaterial({ color: '#0EA5E9', roughness: 0.32 }),
    );
    cage.position.set(0, 0.44, -0.08);
    cage.castShadow = !isSoftwareGl;
    // 3x3 recessed dark vent slots on DHT11 grille face
    const ventInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.14, 0.03, 0.12), mats.blackHeaderMat, 9);
    let vIdx = 0;
    for (let r = -1; r <= 1; r++) {
      for (let c = -1; c <= 1; c++) {
        _dummy.position.set(c * 0.22, 0.725, -0.08 + r * 0.18);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        ventInst.setMatrixAt(vIdx++, _dummy.matrix);
      }
    }
    ventInst.instanceMatrix.needsUpdate = true;
    group.add(pcb, cage, ventInst);
  } else if (comp.typeId === 'gas-sensor') {
    const usMeshTex = createTransducerMeshTexture();
    disposableTextures.push(usMeshTex);
    const pcb = new THREE.Mesh(
      createBeveledBoxGeo(cW * 0.86, 0.14, cD * 0.8, 0.05, 0.012, 3),
      new THREE.MeshStandardMaterial({ color: '#B91C1C', roughness: 0.42 }),
    );
    pcb.position.y = 0.1;
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 0.12, 20), mats.goldMat);
    collar.position.set(0, 0.22, -0.05);
    const meshCan = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.44, 0.52, 22),
      new THREE.MeshStandardMaterial({ map: usMeshTex, metalness: 0.62, roughness: 0.34 }),
    );
    meshCan.position.set(0, 0.54, -0.05);
    meshCan.castShadow = !isSoftwareGl;
    group.add(pcb, collar, meshCan);
  } else if (comp.typeId === 'breadboard-rail') {
    const rail = new THREE.Mesh(createBeveledBoxGeo(cW * 0.92, 0.2, 0.72, 0.05, 0.012, 3), mats.whiteShroudMat);
    rail.position.y = 0.14;
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(cW * 0.84, 0.025, 0.08),
      new THREE.MeshStandardMaterial({ color: simState?.displayText === '+V BUS' ? '#DC2626' : '#2563EB' }),
    );
    stripe.position.set(0, 0.245, -0.18);
    group.add(rail, stripe);
  } else {
    // Detailed beveled PCB breakout modules (MPU6050, OLED, RF Receiver w/ copper coil antenna, LDR, IR, Soil, IR Remote)
    const modColor =
      comp.typeId === 'mpu6050' || comp.typeId === 'oled' || comp.typeId === 'ldr'
        ? '#1D4ED8'
        : comp.typeId === 'rf-receiver' || comp.typeId === 'ir-remote'
          ? '#0F766E'
          : comp.typeId === 'soil-sensor'
            ? '#7C2D12'
            : '#1E293B';

    const tex = createEtchedComponentTexture(
      spec.shortName,
      simState?.displayText ?? (isActive ? 'ACTIVE' : 'READY'),
      modColor,
      '#F8FAFC',
      false,
    );
    disposableTextures.push(tex);
    const moduleBox = new THREE.Mesh(
      createBeveledBoxGeo(cW * 0.85, 0.22, cD * 0.76, 0.05, 0.014, 3),
      new THREE.MeshStandardMaterial({ color: modColor, roughness: 0.4 }),
    );
    moduleBox.position.y = 0.14;
    moduleBox.castShadow = !isSoftwareGl;
    const topFace = new THREE.Mesh(
      new THREE.PlaneGeometry(cW * 0.76, cD * 0.66),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.32 }),
    );
    topFace.rotation.x = -Math.PI / 2;
    topFace.position.y = 0.255;
    group.add(moduleBox, topFace);

    if (comp.typeId === 'rf-receiver') {
      // Iconic helical copper spring antenna coil
      for (let c = 0; c < 6; c++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 6, 14), mats.copperMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.set(-cW * 0.28, 0.34 + c * 0.075, -0.18);
        group.add(ring);
      }
    } else if (comp.typeId === 'ir-sensor') {
      const em = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.26, 14), mats.tintedGlassMat);
      em.rotation.x = Math.PI / 2;
      em.position.set(-0.22, 0.22, -cD * 0.45);
      const rx = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.12, 0.26, 14),
        new THREE.MeshPhysicalMaterial({ color: '#E0F2FE', roughness: 0.1, transmission: 0.4, transparent: true }),
      );
      rx.rotation.x = Math.PI / 2;
      rx.position.set(0.22, 0.22, -cD * 0.45);
      group.add(em, rx);
    }
  }

  addCallout(
    comp.typeId === 'ultrasonic' ? 'HC-SR04' : spec.shortName,
    new THREE.Vector3(center.x, 1.38, center.z - 0.35),
    isActive ? '#10B981' : '#334155',
  );

  return group;
}
