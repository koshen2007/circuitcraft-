import * as THREE from 'three';

/**
 * Shared photorealistic PBR materials, chamfered Extrude geometries, and
 * high-resolution procedural PCB / hardware CanvasTextures for the 3D Workbench.
 */

export interface WorkbenchMaterialSet {
  goldMat: THREE.MeshStandardMaterial;
  copperMat: THREE.MeshStandardMaterial;
  metalMat: THREE.MeshStandardMaterial;
  brushedAlumMat: THREE.MeshStandardMaterial;
  darkMetalMat: THREE.MeshStandardMaterial;
  darkPlasticMat: THREE.MeshStandardMaterial;
  blackHeaderMat: THREE.MeshStandardMaterial;
  whiteShroudMat: THREE.MeshStandardMaterial;
  rubberTireMat: THREE.MeshStandardMaterial;
  ceramicMat: THREE.MeshStandardMaterial;
  chromeMat: THREE.MeshStandardMaterial;
  carPaintMat: THREE.MeshPhysicalMaterial;
  tintedGlassMat: THREE.MeshPhysicalMaterial;
  pcbSideMat: THREE.MeshStandardMaterial;
}

export function createWorkbenchMaterials(pcbColor?: string): WorkbenchMaterialSet {
  const polyOpt = { polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 };
  const fr4EdgeHex = pcbColor
    ? `#${new THREE.Color(pcbColor).lerp(new THREE.Color('#7A7254'), 0.44).getHexString()}`
    : '#2B3A35';

  return {
    goldMat: new THREE.MeshStandardMaterial({ color: '#E8B931', metalness: 0.92, roughness: 0.18, ...polyOpt }),
    copperMat: new THREE.MeshStandardMaterial({ color: '#C87533', metalness: 0.9, roughness: 0.24, ...polyOpt }),
    metalMat: new THREE.MeshStandardMaterial({ color: '#E2E8F0', metalness: 0.88, roughness: 0.19, ...polyOpt }),
    brushedAlumMat: new THREE.MeshStandardMaterial({ color: '#CBD5E1', metalness: 0.86, roughness: 0.27, ...polyOpt }),
    darkMetalMat: new THREE.MeshStandardMaterial({ color: '#27303F', metalness: 0.82, roughness: 0.34, ...polyOpt }),
    darkPlasticMat: new THREE.MeshStandardMaterial({ color: '#141923', roughness: 0.44, metalness: 0.08, ...polyOpt }),
    blackHeaderMat: new THREE.MeshStandardMaterial({ color: '#10141D', roughness: 0.54, metalness: 0.05, ...polyOpt }),
    whiteShroudMat: new THREE.MeshStandardMaterial({ color: '#F1F5F9', roughness: 0.36, metalness: 0.04, ...polyOpt }),
    rubberTireMat: new THREE.MeshStandardMaterial({ color: '#11161E', roughness: 0.88, metalness: 0.04, ...polyOpt }),
    ceramicMat: new THREE.MeshStandardMaterial({ color: '#C8A97E', roughness: 0.38, metalness: 0.04, ...polyOpt }),
    chromeMat: new THREE.MeshStandardMaterial({ color: '#F8FAFC', metalness: 0.96, roughness: 0.12, ...polyOpt }),
    carPaintMat: new THREE.MeshPhysicalMaterial({
      color: '#D91E2A',
      metalness: 0.42,
      roughness: 0.22,
      clearcoat: 1.0,
      clearcoatRoughness: 0.07,
      reflectivity: 0.9,
      ...polyOpt,
    }),
    tintedGlassMat: new THREE.MeshPhysicalMaterial({
      color: '#0F172A',
      metalness: 0.25,
      roughness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      reflectivity: 1.0,
      ...polyOpt,
    }),
    pcbSideMat: new THREE.MeshStandardMaterial({ color: fr4EdgeHex, roughness: 0.62, metalness: 0.06, ...polyOpt }),
  };
}

function createRoundedRectShape(w: number, d: number, r: number): THREE.Shape {
  const hw = w / 2;
  const hd = d / 2;
  const rad = Math.min(r, hw * 0.46, hd * 0.46);
  const shape = new THREE.Shape();
  shape.moveTo(-hw + rad, -hd);
  shape.lineTo(hw - rad, -hd);
  shape.quadraticCurveTo(hw, -hd, hw, -hd + rad);
  shape.lineTo(hw, hd - rad);
  shape.quadraticCurveTo(hw, hd, hw - rad, hd);
  shape.lineTo(-hw + rad, hd);
  shape.quadraticCurveTo(-hw, hd, -hw, hd - rad);
  shape.lineTo(-hw, -hd + rad);
  shape.quadraticCurveTo(-hw, -hd, -hw + rad, -hd);
  return shape;
}

/**
 * Chamfered & rounded 3D box centered horizontally at (0,0) resting cleanly from y = 0..h.
 */
export function createBeveledBoxGeo(
  w: number,
  h: number,
  d: number,
  cornerRadius = 0.06,
  bevel = 0.015,
  segments = 5,
): THREE.BufferGeometry {
  const b = Math.min(bevel, h * 0.28, w * 0.16, d * 0.16);
  const innerW = Math.max(0.02, w - b * 2);
  const innerD = Math.max(0.02, d - b * 2);
  const innerH = Math.max(0.01, h - b * 2);
  const shape = createRoundedRectShape(innerW, innerD, Math.max(0.005, cornerRadius - b));
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerH,
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 2,
    curveSegments: segments,
  });
  geo.rotateX(-Math.PI / 2);
  geo.center();
  return geo;
}

/**
 * Rounded aluminum/steel stadium can (USB-C housing, 16MHz crystal, shield rim) centered around 0,0,0.
 */
export function createStadiumGeo(
  w: number,
  h: number,
  d: number,
  bevel = 0.02,
): THREE.BufferGeometry {
  const radius = Math.min(w, d) * 0.46;
  return createBeveledBoxGeo(w, h, d, radius, bevel, 7);
}

/**
 * Drilled TO-220 heatsink metal tab centered vertically in XY plane with a real screw hole.
 */
export function createDrilledTabGeo(w: number, h: number, depth: number, holeRadius: number): THREE.BufferGeometry {
  const hw = w / 2;
  const hh = h / 2;
  const r = Math.min(w, h) * 0.12;
  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  const hole = new THREE.Path();
  hole.absarc(0, hh * 0.34, holeRadius, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 1,
    curveSegments: 10,
  });
  geo.center();
  return geo;
}

export function createEtchedComponentTexture(
  title: string,
  sub: string,
  bgHex: string,
  fgHex = '#E2E8F0',
  isMetallic = false,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  if (isMetallic) {
    const grad = ctx.createLinearGradient(0, 0, 512, 256);
    grad.addColorStop(0, '#D4DCE6');
    grad.addColorStop(0.35, bgHex);
    grad.addColorStop(0.65, '#E2E8F0');
    grad.addColorStop(1, '#B8C4D4');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    // Subtle brushed hairline steel lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 1;
    for (let y = 0; y < 256; y += 3) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.lineWidth = 5;
    ctx.strokeRect(10, 10, 492, 236);
  } else {
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 512, 256);
    // Molded epoxy micro-grain
    ctx.fillStyle = 'rgba(255, 255, 255, 0.025)';
    for (let i = 0; i < 650; i++) {
      ctx.fillRect((i * 73) % 512, (i * 47) % 256, 2, 2);
    }
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 3;
    ctx.strokeRect(8, 8, 496, 240);
  }

  // Pin 1 dimple indicator bottom-left
  ctx.fillStyle = isMetallic ? 'rgba(15,23,42,0.45)' : 'rgba(226,232,240,0.55)';
  ctx.beginPath();
  ctx.arc(42, 212, 11, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = fgHex;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 50px monospace';
  ctx.fillText(title.slice(0, 14), 256, 104);

  ctx.fillStyle = isMetallic ? '#334155' : '#94A3B8';
  ctx.font = '700 28px monospace';
  ctx.fillText(sub.slice(0, 18), 256, 168);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export interface PcbTextureSet {
  colorMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

export interface PcbTextureOptions {
  boardId: string;
  pcbColor: string;
  title: string;
  subtitle: string;
  isMega?: boolean;
  isMotherboard?: boolean;
  isGamingMobo?: boolean;
  leftLabels?: string[];
  rightLabels?: string[];
  isCompact?: boolean;
}

/**
 * Generates synchronized color, copper-trace bump height, and satin/gloss roughness maps
 * for authentic multi-layer FR4 solder-mask reflections inside the 3D Workbench.
 */
export function createDetailedPcbMaps(opts: PcbTextureOptions): PcbTextureSet {
  const W = 768;
  const H = 960;

  const cCol = document.createElement('canvas');
  cCol.width = W;
  cCol.height = H;
  const ctx = cCol.getContext('2d')!;

  const cBump = document.createElement('canvas');
  cBump.width = W;
  cBump.height = H;
  const bCtx = cBump.getContext('2d')!;

  const cRough = document.createElement('canvas');
  cRough.width = W;
  cRough.height = H;
  const rCtx = cRough.getContext('2d')!;

  const baseColor = new THREE.Color(opts.pcbColor || '#0E7B83');
  const darkColor = baseColor.clone().multiplyScalar(0.68);
  const brightTraceColor = baseColor.clone().lerp(new THREE.Color('#7CE7DC'), 0.28);

  // Base solder mask fill
  ctx.fillStyle = `#${baseColor.getHexString()}`;
  ctx.fillRect(0, 0, W, H);

  // Matte fiberglass weave baseline (bump mid-dark, roughness ~0.46)
  bCtx.fillStyle = 'rgb(88,88,88)';
  bCtx.fillRect(0, 0, W, H);
  rCtx.fillStyle = 'rgb(122,122,122)';
  rCtx.fillRect(0, 0, W, H);

  // Diagonal ground-plane copper pour zones under solder mask
  ctx.fillStyle = `#${darkColor.getHexString()}`;
  ctx.globalAlpha = 0.28;
  ctx.fillRect(42, 48, W - 84, H - 96);
  ctx.globalAlpha = 1;

  // Copper trace buses routed cleanly at 45-degree bends (appears in albedo, bump, and glossy roughness)
  const drawTrace = (pts: Array<[number, number]>, lw = 4.2) => {
    ctx.strokeStyle = `#${brightTraceColor.getHexString()}`;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = 0.42;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.stroke();
    ctx.globalAlpha = 1;

    bCtx.strokeStyle = 'rgb(175,175,175)';
    bCtx.lineWidth = lw + 1;
    bCtx.lineCap = 'round';
    bCtx.lineJoin = 'round';
    bCtx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? bCtx.moveTo(x, y) : bCtx.lineTo(x, y)));
    bCtx.stroke();

    rCtx.strokeStyle = 'rgb(76,76,76)';
    rCtx.lineWidth = lw;
    rCtx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? rCtx.moveTo(x, y) : rCtx.lineTo(x, y)));
    rCtx.stroke();
  };

  if (opts.isMotherboard) {
    // High-speed DDR5 / PCIe impedance-matched differential trace buses
    for (let lane = 0; lane < 18; lane++) {
      const yBase = 160 + lane * 40;
      const midY = yBase + (lane % 2 === 0 ? 18 : -18);
      drawTrace(
        [
          [92, yBase],
          [210, yBase],
          [250, midY],
          [320, midY],
          [350, midY + 12],
          [420, midY + 12],
          [470, yBase],
          [676, yBase],
        ],
        3.6,
      );
    }
    for (let xLane = 0; xLane < 10; xLane++) {
      const x = 140 + xLane * 52;
      drawTrace(
        [
          [x, 110],
          [x, 380],
          [x + 14, 410],
          [x + 14, 840],
        ],
        3.2,
      );
    }
  } else {
    // Microcontroller fan-out bus traces between MCU center and left/right pin headers
    for (let i = 0; i < 14; i++) {
      const py = 180 + i * 50;
      drawTrace(
        [
          [68, py],
          [165, py],
          [220, py + (i % 2 === 0 ? 22 : -22)],
          [320, py + (i % 2 === 0 ? 22 : -22)],
        ],
        4.0,
      );
      drawTrace(
        [
          [W - 68, py - 14],
          [W - 165, py - 14],
          [W - 220, py + (i % 2 === 0 ? 14 : -14)],
          [W - 320, py + (i % 2 === 0 ? 14 : -14)],
        ],
        4.0,
      );
    }
  }

  // Subtle tented micro-vias (ENIG gold rings with center drill holes)
  const viaPoints: Array<[number, number]> = [
    [130, 148],
    [146, 148],
    [622, 148],
    [638, 148],
    [138, 822],
    [630, 822],
    [350, 260],
    [418, 260],
    [290, 620],
    [478, 620],
    [210, 440],
    [558, 440],
  ];
  for (const [vx, vy] of viaPoints) {
    ctx.fillStyle = '#D4AF37';
    ctx.beginPath();
    ctx.arc(vx, vy, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0B1220';
    ctx.beginPath();
    ctx.arc(vx, vy, 2.3, 0, Math.PI * 2);
    ctx.fill();

    bCtx.fillStyle = 'rgb(205,205,205)';
    bCtx.beginPath();
    bCtx.arc(vx, vy, 5.5, 0, Math.PI * 2);
    bCtx.fill();
    rCtx.fillStyle = 'rgb(45,45,45)';
    rCtx.beginPath();
    rCtx.arc(vx, vy, 5.5, 0, Math.PI * 2);
    rCtx.fill();
  }

  // Crisp perimeter white silkscreen frame
  ctx.strokeStyle = opts.isGamingMobo ? 'rgba(56, 189, 248, 0.55)' : 'rgba(248, 250, 252, 0.52)';
  ctx.lineWidth = 3.5;
  ctx.strokeRect(18, 18, W - 36, H - 36);

  // Corner mounting ENIG gold pad collars
  for (const [mx, my] of [
    [46, 48],
    [W - 46, 48],
    [46, H - 48],
    [W - 46, H - 48],
  ]) {
    ctx.fillStyle = '#EAB308';
    ctx.beginPath();
    ctx.arc(mx, my, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#090D16';
    ctx.beginPath();
    ctx.arc(mx, my, 10.5, 0, Math.PI * 2);
    ctx.fill();

    rCtx.fillStyle = 'rgb(42,42,42)';
    rCtx.beginPath();
    rCtx.arc(mx, my, 22, 0, Math.PI * 2);
    rCtx.fill();
  }

  // Crisp top header typography positioned cleanly away from barrel jack / caps
  ctx.fillStyle = '#F8FAFC';
  ctx.textAlign = 'center';
  if (opts.boardId === 'arduino-uno') {
    ctx.font = '800 38px sans-serif';
    ctx.fillText('UNO R4 WiFi', W * 0.41, 212);
    ctx.font = '700 16px monospace';
    ctx.fillStyle = 'rgba(248, 250, 252, 0.88)';
    ctx.fillText('RA4M1 ARM  ·  ESP32-S3', W * 0.41, 242);

    ctx.font = '700 15px monospace';
    ctx.fillStyle = 'rgba(248, 250, 252, 0.78)';
    ctx.fillText('12×8 LED MATRIX', W * 0.49, 304);
    ctx.fillText('QWIIC', W * 0.61, 758);
    ctx.fillText('ICSP', W * 0.36, 816);

    // Status LED micro legends cleanly tucked above ON / L / TX / RX
    ctx.font = '700 13px monospace';
    ctx.fillText('ON', W * 0.28, 260);
    ctx.fillText('L', W * 0.38, 260);
    ctx.fillText('TX', W * 0.47, 260);
    ctx.fillText('RX', W * 0.56, 260);
  } else {
    ctx.font = opts.isCompact ? '800 32px sans-serif' : '800 40px sans-serif';
    ctx.fillText(opts.title.slice(0, 18), W * 0.5, opts.isMotherboard ? 92 : 176);
    ctx.font = '700 17px monospace';
    ctx.fillStyle = 'rgba(226, 232, 240, 0.84)';
    ctx.fillText(opts.subtitle.slice(0, 28), W * 0.5, opts.isMotherboard ? 122 : 210);
  }

  // Crisp left & right silkscreen pin legends
  if (opts.leftLabels && opts.leftLabels.length > 0) {
    ctx.font = '700 16px monospace';
    ctx.fillStyle = '#F8FAFC';
    ctx.textAlign = 'left';
    const startY = 250;
    const stepY = Math.min(68, Math.floor(620 / Math.max(1, opts.leftLabels.length)));
    opts.leftLabels.forEach((lbl, idx) => {
      ctx.fillText(lbl, 76, startY + idx * stepY);
    });
  }
  if (opts.rightLabels && opts.rightLabels.length > 0) {
    ctx.font = '700 16px monospace';
    ctx.fillStyle = '#F8FAFC';
    ctx.textAlign = 'right';
    const startY = 220;
    const stepY = Math.min(68, Math.floor(640 / Math.max(1, opts.rightLabels.length)));
    opts.rightLabels.forEach((lbl, idx) => {
      ctx.fillText(lbl, W - 76, startY + idx * stepY);
    });
  }

  // Regulatory compliance box near bottom silkscreen
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.42)';
  ctx.lineWidth = 2;
  ctx.strokeRect(W * 0.35, H - 56, W * 0.3, 28);
  ctx.font = '700 13px monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(248, 250, 252, 0.72)';
  ctx.fillText('CE · FCC · Pb-FREE', W * 0.5, H - 37);

  const colorMap = new THREE.CanvasTexture(cCol);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(cBump);
  bumpMap.anisotropy = 4;

  const roughnessMap = new THREE.CanvasTexture(cRough);
  roughnessMap.anisotropy = 4;

  return { colorMap, bumpMap, roughnessMap };
}

export function createHighResBreadboardTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  // Matte cream-white injection-molded ABS body
  ctx.fillStyle = '#F3F5F8';
  ctx.fillRect(0, 0, c.width, c.height);

  // Subtle molded outer rim + screw-mold pin marks
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, c.width - 8, c.height - 8);

  // Crisp power bus rails (+ Red / - Blue)
  ctx.strokeStyle = '#DC2626';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(42, 24);
  ctx.lineTo(982, 24);
  ctx.moveTo(42, 446);
  ctx.lineTo(982, 446);
  ctx.stroke();

  ctx.strokeStyle = '#2563EB';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(42, 70);
  ctx.lineTo(982, 70);
  ctx.moveTo(42, 488);
  ctx.lineTo(982, 488);
  ctx.stroke();

  ctx.font = '800 18px monospace';
  ctx.fillStyle = '#DC2626';
  ctx.fillText('+', 16, 30);
  ctx.fillText('+', 16, 452);
  ctx.fillStyle = '#2563EB';
  ctx.fillText('-', 16, 76);
  ctx.fillText('-', 16, 493);

  // Column index silkscreen 1..25
  ctx.fillStyle = '#64748B';
  ctx.font = '700 13px monospace';
  ctx.textAlign = 'center';
  for (let col = 0; col < 25; col += 4) {
    const px = 64 + col * 37.5;
    ctx.fillText(String(col + 1), px + 4, 88);
    ctx.fillText(String(col + 1), px + 4, 434);
  }

  // Row lettering a-e & f-j
  ctx.textAlign = 'left';
  ['a', 'b', 'c', 'd', 'e'].forEach((ch, idx) => {
    ctx.fillText(ch, 20, 108 + idx * 26);
  });
  ['f', 'g', 'h', 'i', 'j'].forEach((ch, idx) => {
    ctx.fillText(ch, 20, 304 + idx * 26);
  });

  // Recessed shaded center DIP valley
  const ravGrad = ctx.createLinearGradient(0, 234, 0, 278);
  ravGrad.addColorStop(0, '#BCC6D4');
  ravGrad.addColorStop(0.25, '#DCE3EC');
  ravGrad.addColorStop(0.75, '#E2E8F0');
  ravGrad.addColorStop(1, '#F8FAFC');
  ctx.fillStyle = ravGrad;
  ctx.fillRect(30, 234, c.width - 60, 44);
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 2;
  ctx.strokeRect(30, 234, c.width - 60, 44);

  // Chamfered 2.54mm square tie-point wells with tiny inner nickel spring fork
  const drawSocket = (hx: number, hy: number) => {
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(hx - 2, hy - 2, 13, 13);
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(hx, hy, 9, 9);
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(hx + 2, hy + 2, 2.5, 5);
    ctx.fillRect(hx + 5.5, hy + 2, 1.5, 5);
  };

  for (let col = 0; col < 25; col++) {
    const px = 60 + col * 37.5;
    if (col % 6 !== 5) {
      drawSocket(px, 42);
      drawSocket(px, 462);
    }
    for (let r = 0; r < 5; r++) {
      drawSocket(px, 98 + r * 26);
      drawSocket(px, 294 + r * 26);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createSolarPanelTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 384;
  const ctx = c.getContext('2d')!;

  // White polymer backsheet peeking between monocrystalline diamond corners
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(0, 0, c.width, c.height);

  const cols = 4;
  const rows = 3;
  const cellW = c.width / cols;
  const cellH = c.height / rows;

  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const x = col * cellW + 5;
      const y = r * cellH + 5;
      const w = cellW - 10;
      const h = cellH - 10;

      const grad = ctx.createLinearGradient(x, y, x + w, y + h);
      grad.addColorStop(0, '#072448');
      grad.addColorStop(0.5, '#0C3A6B');
      grad.addColorStop(1, '#092B52');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 10);
      ctx.fill();

      // Fine silver collector fingers
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.35)';
      ctx.lineWidth = 1;
      for (let fy = y + 8; fy < y + h - 4; fy += 8) {
        ctx.beginPath();
        ctx.moveTo(x + 3, fy);
        ctx.lineTo(x + w - 3, fy);
        ctx.stroke();
      }
      // Twin thick silver solder busbars
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(x + w * 0.32, y + 2, 3, h - 4);
      ctx.fillRect(x + w * 0.68, y + 2, 3, h - 4);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createLcd16x2ScreenTexture(lineText: string, isActive: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = isActive ? '#84CC16' : '#3F6212';
  ctx.fillRect(0, 0, c.width, c.height);

  // Subtle internal glass shadow edge
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, c.width - 8, c.height - 8);

  // 16×2 subtle 5x7 dot-matrix character cell grid
  ctx.fillStyle = isActive ? 'rgba(15, 23, 42, 0.08)' : 'rgba(15, 23, 42, 0.14)';
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 16; col++) {
      ctx.fillRect(26 + col * 29, 28 + row * 72, 23, 54);
    }
  }

  ctx.fillStyle = isActive ? '#0F172A' : '#1E293B';
  ctx.font = '800 40px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText((lineText || (isActive ? 'CIRCUITCRAFT' : 'READY')).slice(0, 16), 256, 62);
  ctx.font = '700 24px monospace';
  ctx.fillText(isActive ? 'I2C 0x27 ACTIVE' : '5V BACKLIGHT', 256, 134);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
