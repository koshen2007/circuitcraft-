import * as THREE from 'three';
import type { BoardAnatomyPart, BoardLessonProfile } from '../data/boardAnatomy';

/**
 * Shared Photorealistic PBR 3D Hardware Builder (Instanced & GPU-Optimized).
 * Used by both Hero3DBoardShowcase (interactive 3D stage) and boardThumbnailRenderer
 * (real offscreen 3D studio snapshots for the carousel & compare table).
 *
 * Uses THREE.InstancedMesh for all repeated sub-parts (LED matrix pads/domes,
 * QFP/DIP gull-wing leads, header sockets/pins, 0603 SMD passives, heatsink fins,
 * and solder coils) to cut draw calls by ~10x while elevating macro realism.
 */

export type BoardDetailLevel = 'hero' | 'thumbnail';

const _dummy = new THREE.Object3D();

/**
 * Safely disposes all geometries, materials, and owned CanvasTextures in an Object3D subtree
 * without double-disposing shared resources.
 */
export function disposeObjectTree(root: THREE.Object3D): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      geometries.add(mesh.geometry);
    }
    const mat = mesh.material;
    if (Array.isArray(mat)) {
      for (const m of mat) {
        if (m) materials.add(m);
      }
    } else if (mat) {
      materials.add(mat);
    }
  });

  materials.forEach((m) => {
    const std = m as THREE.MeshPhysicalMaterial;
    if (std.map) textures.add(std.map);
    if (std.bumpMap) textures.add(std.bumpMap);
    if (std.roughnessMap) textures.add(std.roughnessMap);
    if (std.normalMap) textures.add(std.normalMap);
    if (std.emissiveMap) textures.add(std.emissiveMap);
    m.dispose();
  });

  textures.forEach((t) => t.dispose());
  geometries.forEach((g) => g.dispose());
}

function createRoundedRectShape(w: number, d: number, r: number): THREE.Shape {
  const hw = w / 2;
  const hd = d / 2;
  const rad = Math.min(r, hw * 0.45, hd * 0.45);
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

function createBeveledBoxGeo(
  w: number,
  h: number,
  d: number,
  cornerRadius: number,
  bevel: number,
  detail: BoardDetailLevel = 'hero',
): THREE.BufferGeometry {
  const b = Math.min(bevel, h * 0.25, w * 0.15, d * 0.15);
  const innerW = Math.max(0.02, w - b * 2);
  const innerD = Math.max(0.02, d - b * 2);
  const innerH = Math.max(0.01, h - b * 2);
  const shape = createRoundedRectShape(innerW, innerD, Math.max(0.005, cornerRadius - b));
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerH,
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: detail === 'thumbnail' ? 1 : 2,
    curveSegments: detail === 'thumbnail' ? 4 : 7,
  });
  geo.rotateX(-Math.PI / 2);
  geo.center();
  geo.translate(0, h / 2, 0);
  return geo;
}

function createStadiumCanGeo(
  w: number,
  h: number,
  d: number,
  bevel = 0.025,
  detail: BoardDetailLevel = 'hero',
): THREE.BufferGeometry {
  const rad = Math.min(w, d) * 0.46;
  return createBeveledBoxGeo(w, h, d, rad, bevel, detail);
}

function appendRoundedRectPath(
  target: THREE.Path,
  w: number,
  h: number,
  r: number,
  clockwise = false,
): void {
  const hw = w / 2;
  const hh = h / 2;
  const rad = Math.min(r, hw * 0.48, hh * 0.48);
  if (clockwise) {
    target.moveTo(-hw + rad, -hh);
    target.lineTo(-hw + rad, -hh);
    target.quadraticCurveTo(-hw, -hh, -hw, -hh + rad);
    target.lineTo(-hw, hh - rad);
    target.quadraticCurveTo(-hw, hh, -hw + rad, hh);
    target.lineTo(hw - rad, hh);
    target.quadraticCurveTo(hw, hh, hw, hh - rad);
    target.lineTo(hw, -hh + rad);
    target.quadraticCurveTo(hw, -hh, hw - rad, -hh);
    target.lineTo(-hw + rad, -hh);
  } else {
    target.moveTo(-hw + rad, -hh);
    target.lineTo(hw - rad, -hh);
    target.quadraticCurveTo(hw, -hh, hw, -hh + rad);
    target.lineTo(hw, hh - rad);
    target.quadraticCurveTo(hw, hh, hw - rad, hh);
    target.lineTo(-hw + rad, hh);
    target.quadraticCurveTo(-hw, hh, -hw, hh - rad);
    target.lineTo(-hw, -hh + rad);
    target.quadraticCurveTo(-hw, -hh, -hw + rad, -hh);
  }
}

/** Creates a genuine hollow extruded USB-C/B stainless shell with open front bore along -X. */
function createHollowPortShellGeo(
  lengthX: number,
  outerH: number,
  outerD: number,
  wall: number,
  cornerR: number,
  bevel: number,
  detail: BoardDetailLevel = 'hero',
): THREE.BufferGeometry {
  const outer = new THREE.Shape();
  appendRoundedRectPath(outer, outerD, outerH, cornerR, false);

  const innerD = Math.max(0.06, outerD - wall * 2);
  const innerH = Math.max(0.04, outerH - wall * 2);
  const innerR = Math.max(0.015, cornerR - wall);
  const hole = new THREE.Path();
  appendRoundedRectPath(hole, innerD, innerH, innerR, true);
  outer.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(outer, {
    depth: Math.max(0.04, lengthX),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: detail === 'thumbnail' ? 1 : 2,
    curveSegments: detail === 'thumbnail' ? 6 : 12,
  });
  geo.translate(0, 0, -lengthX / 2);
  geo.rotateY(Math.PI / 2);
  geo.translate(0, outerH / 2, 0);
  return geo;
}

/** Creates a hollow cylindrical ring collar (for DC Barrel Jack front shroud) open along X. */
function createHollowCylinderCollarGeo(
  depthX: number,
  outerR: number,
  innerR: number,
  bevel = 0.01,
  detail: BoardDetailLevel = 'hero',
): THREE.BufferGeometry {
  const ring = new THREE.Shape();
  ring.absarc(0, 0, outerR, 0, Math.PI * 2, false);
  const bore = new THREE.Path();
  bore.absarc(0, 0, Math.min(innerR, outerR * 0.85), 0, Math.PI * 2, true);
  ring.holes.push(bore);

  const geo = new THREE.ExtrudeGeometry(ring, {
    depth: depthX,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.8,
    bevelSegments: detail === 'thumbnail' ? 1 : 2,
    curveSegments: detail === 'thumbnail' ? 10 : 20,
  });
  geo.translate(0, 0, -depthX / 2);
  geo.rotateY(Math.PI / 2);
  return geo;
}

export interface PcbTextureSet {
  colorMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture | null;
  roughnessMap: THREE.CanvasTexture | null;
}

export function createRealisticPcbMaps(
  profile: BoardLessonProfile,
  detail: BoardDetailLevel = 'hero',
): PcbTextureSet {
  const isThumb = detail === 'thumbnail';
  const W = isThumb ? 384 : 1024;
  const H = isThumb ? 288 : 768;
  const sc = isThumb ? 0.375 : 1;

  const cCanvas = document.createElement('canvas');
  cCanvas.width = W;
  cCanvas.height = H;
  const ctx = cCanvas.getContext('2d')!;

  const bCanvas = isThumb ? null : document.createElement('canvas');
  if (bCanvas) {
    bCanvas.width = W;
    bCanvas.height = H;
  }
  const btx = bCanvas ? bCanvas.getContext('2d') : null;

  const rCanvas = isThumb ? null : document.createElement('canvas');
  if (rCanvas) {
    rCanvas.width = W;
    rCanvas.height = H;
  }
  const rtx = rCanvas ? rCanvas.getContext('2d') : null;

  ctx.save();
  btx?.save();
  rtx?.save();
  if (isThumb) {
    ctx.scale(sc, sc);
  }

  const LW = 1024;
  const LH = 768;

  // Base solder mask with subtle radial studio patina gradient
  const maskGrad = ctx.createLinearGradient(0, 0, LW, LH);
  maskGrad.addColorStop(0, profile.pcbColor);
  maskGrad.addColorStop(0.55, profile.pcbColor);
  maskGrad.addColorStop(1, profile.pcbColor);
  ctx.fillStyle = maskGrad;
  ctx.fillRect(0, 0, LW, LH);

  if (btx) {
    btx.fillStyle = '#6E6E6E';
    btx.fillRect(0, 0, LW, LH);
  }

  // Authentic semi-gloss FR4 soldermask base roughness (~0.46 -> rgb 118) with matte copper zones
  if (rtx) {
    rtx.fillStyle = '#787878';
    rtx.fillRect(0, 0, LW, LH);
  }

  // Subtle FR4 fiberglass micro-weave + copper ground-plane thermal-relief zones
  if (!isThumb) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.022)';
    ctx.fillRect(56, 122, LW - 112, LH - 244);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.026)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x < LW; x += 14) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, LH);
    }
    for (let y = 0; y < LH; y += 14) {
      ctx.moveTo(0, y);
      ctx.lineTo(LW, y);
    }
    ctx.stroke();

    // Fine diagonal ground-plane isolation moat lines
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.12)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(56, 122, LW - 112, LH - 244);
  }

  // Routed 45-degree PCB copper traces fanning out organically from central MCU to headers & peripherals
  const drawTrace = (pts: Array<[number, number]>, width = 3.2) => {
    const strokeOn = (c: CanvasRenderingContext2D, style: string, lw: number) => {
      c.strokeStyle = style;
      c.lineWidth = lw;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
      c.stroke();
    };
    strokeOn(ctx, 'rgba(255, 255, 255, 0.16)', width);
    if (btx) strokeOn(btx, '#CFCFCF', width + 1.4);
    if (rtx) strokeOn(rtx, '#383838', width);
  };

  // Fan-out differential traces toward top digital header (16 traces)
  for (let i = 0; i < 16; i++) {
    const targetX = 165 + i * 48;
    const fanX = 480 + (i - 7.5) * 20;
    drawTrace(
      [
        [fanX, 390],
        [fanX + (targetX > fanX ? 28 : -28), 330],
        [targetX, 175],
        [targetX, 92],
      ],
      3.0,
    );
  }
  // Fan-out traces toward bottom power & analog headers (12 traces)
  for (let i = 0; i < 12; i++) {
    const targetX = 220 + i * 54;
    const fanX = 480 + (i - 5.5) * 24;
    drawTrace(
      [
        [fanX, 465],
        [fanX + (targetX > fanX ? 24 : -24), 520],
        [targetX, 608],
        [targetX, 686],
      ],
      3.0,
    );
  }
  // Horizontal USB / SPI / Qwiic bus pairs
  for (let r = 0; r < 6; r++) {
    const y = 215 + r * 52;
    drawTrace(
      [
        [108, y],
        [250 + r * 18, y],
        [295 + r * 18, y + 28],
        [740, y + 28],
        [790, y],
        [925, y],
      ],
      2.6,
    );
  }

  // ENIG gold vias with dark drill centers
  const drawVia = (vx: number, vy: number, outerR = 6.5, drillR = 2.8) => {
    ctx.beginPath();
    ctx.arc(vx, vy, outerR, 0, Math.PI * 2);
    ctx.fillStyle = '#DFBA5E';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(vx, vy, drillR, 0, Math.PI * 2);
    ctx.fillStyle = '#14181F';
    ctx.fill();

    if (btx) {
      btx.beginPath();
      btx.arc(vx, vy, outerR, 0, Math.PI * 2);
      btx.fillStyle = '#EAEAEA';
      btx.fill();
      btx.beginPath();
      btx.arc(vx, vy, drillR, 0, Math.PI * 2);
      btx.fillStyle = '#181818';
      btx.fill();
    }

    if (rtx) {
      rtx.beginPath();
      rtx.arc(vx, vy, outerR, 0, Math.PI * 2);
      rtx.fillStyle = '#222222';
      rtx.fill();
    }
  };

  const viaCoords: Array<[number, number]> = [
    [140, 145], [210, 155], [295, 138], [385, 150], [490, 142], [610, 148], [735, 145], [840, 155],
    [155, 615], [245, 622], [355, 610], [470, 625], [585, 615], [695, 620], [805, 612],
    [125, 310], [125, 455], [900, 290], [900, 480], [435, 295], [585, 475], [320, 490], [670, 270],
    [255, 355], [765, 365], [510, 240], [510, 520],
  ];
  for (const [vx, vy] of viaCoords) drawVia(vx, vy);

  // Crisp silkscreen perimeter border + optical fiducial marks
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.78)';
  ctx.lineWidth = 3;
  ctx.strokeRect(18, 18, LW - 36, LH - 36);
  if (rtx) {
    rtx.strokeStyle = '#C8C8C8';
    rtx.lineWidth = 4;
    rtx.strokeRect(18, 18, LW - 36, LH - 36);
  }

  // Optical alignment fiducials (classic gold dot in circular mask clearance)
  const fiducials: Array<[number, number]> = [
    [110, 108],
    [LW - 110, LH - 108],
  ];
  for (const [fx, fy] of fiducials) {
    ctx.beginPath();
    ctx.arc(fx, fy, 11, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(fx, fy, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = '#E8C66A';
    ctx.fill();
  }

  // Silkscreen component courtyards & corner brackets around each part footprint!
  if (!isThumb) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.lineWidth = 2;
    for (const part of profile.parts) {
      const cx = ((part.x / profile.pcbW) + 0.5) * LW;
      const cy = ((part.z / profile.pcbD) + 0.5) * LH;
      const pw = (part.w / profile.pcbW) * LW + 14;
      const pd = (part.d / profile.pcbD) * LH + 14;
      const x0 = cx - pw / 2;
      const y0 = cy - pd / 2;
      const tick = Math.min(14, pw * 0.2, pd * 0.2);

      // 4 crisp corner courtyard L-brackets
      ctx.beginPath();
      ctx.moveTo(x0, y0 + tick); ctx.lineTo(x0, y0); ctx.lineTo(x0 + tick, y0);
      ctx.moveTo(x0 + pw - tick, y0); ctx.lineTo(x0 + pw, y0); ctx.lineTo(x0 + pw, y0 + tick);
      ctx.moveTo(x0, y0 + pd - tick); ctx.lineTo(x0, y0 + pd); ctx.lineTo(x0 + tick, y0 + pd);
      ctx.moveTo(x0 + pw - tick, y0 + pd); ctx.lineTo(x0 + pw, y0 + pd); ctx.lineTo(x0 + pw, y0 + pd - tick);
      ctx.stroke();
    }
  }

  // 4 Gold-plated ENIG Mounting Holes with annular rings & ground stitching vias
  const holes: Array<[number, number]> = [
    [54, 54],
    [LW - 54, 54],
    [54, LH - 54],
    [LW - 54, LH - 54],
  ];
  for (const [hx, hy] of holes) {
    ctx.beginPath();
    ctx.arc(hx, hy, 28, 0, Math.PI * 2);
    ctx.fillStyle = '#C9A23F';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(hx, hy, 24, 0, Math.PI * 2);
    ctx.fillStyle = '#ECD07A';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(hx, hy, 14, 0, Math.PI * 2);
    ctx.fillStyle = '#12161D';
    ctx.fill();

    for (let a = 0; a < 8; a++) {
      const ang = (a / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(hx + Math.cos(ang) * 19, hy + Math.sin(ang) * 19, 1.9, 0, Math.PI * 2);
      ctx.fillStyle = '#7A5F1D';
      ctx.fill();
    }

    if (btx) {
      btx.beginPath();
      btx.arc(hx, hy, 25, 0, Math.PI * 2);
      btx.fillStyle = '#F2F2F2';
      btx.fill();
      btx.beginPath();
      btx.arc(hx, hy, 14, 0, Math.PI * 2);
      btx.fillStyle = '#101010';
      btx.fill();
    }

    if (rtx) {
      rtx.beginPath();
      rtx.arc(hx, hy, 25, 0, Math.PI * 2);
      rtx.fillStyle = '#1E1E1E';
      rtx.fill();
    }
  }

  // Crisp industrial white silkscreen typography auto-placed in the clearest open PCB lane
  const isBoxFree = (cx: number, cy: number, halfW: number, halfH: number) =>
    !profile.parts.some((p) => {
      const px = ((p.x / profile.pcbW) + 0.5) * LW;
      const py = ((p.z / profile.pcbD) + 0.5) * LH;
      const phw = ((p.w / profile.pcbW) * LW) / 2 + 12;
      const phd = ((p.d / profile.pcbD) * LH) / 2 + 12;
      return Math.abs(cx - px) < halfW + phw && Math.abs(cy - py) < halfH + phd;
    });

  const titleCandidates: Array<[number, number, number]> =
    profile.boardId === 'arduino-uno'
      ? [[308, 408, 27]]
      : [
          [535, 345, 44],
          [512, 235, 28],
          [512, 545, 28],
          [320, 412, 26],
          [690, 412, 26],
          [295, 240, 24],
        ];
  const pickedTitle =
    titleCandidates.find(([tx, ty, ts]) => isBoxFree(tx, ty + 6, ts * 2.9, ts * 0.95)) ??
    (profile.boardId === 'arduino-uno' ? [308, 408, 27] : [295, 565, 24]);
  const [titleX, titleY, titleSize] = pickedTitle;

  // Decorative silkscreen badge frame behind primary board legend on hero boards
  ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
  ctx.font = `800 ${titleSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(profile.silkTitle, titleX, titleY);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.font = '600 16px "IBM Plex Mono", monospace';
  ctx.fillText(profile.silkSub, titleX, titleY + 28);

  // Classic Arduino-inspired silkscreen infinity/plus-minus badge
  if (profile.boardId === 'arduino-uno') {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(titleX - 16, titleY - 40, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(titleX + 16, titleY - 40, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = '700 14px monospace';
    ctx.fillText('−', titleX - 16, titleY - 36);
    ctx.fillText('+', titleX + 16, titleY - 36);
  }

  // Authentic PCB silkscreen reference designators & polarity markings (cleanly positioned inside header rims)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.84)';
  ctx.font = '700 13px "IBM Plex Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('DIGITAL (PWM~)', 395, 138);
  ctx.fillText('POWER', 260, 626);
  ctx.fillText('ANALOG IN', 645, 626);
  ctx.font = '600 12px "IBM Plex Mono", monospace';
  ctx.fillText('U1 · RA4M1', 590, 588);
  ctx.fillText('Y1 · 16M', 370, 466);
  ctx.fillText('C1 +', 284, 594);
  ctx.fillText('C2 +', 352, 594);
  ctx.fillText('RESET', 180, 152);
  ctx.fillText('TX', 485, 232);
  ctx.fillText('RX', 485, 256);
  ctx.fillText('ON', 835, 195);
  ctx.fillText('ICSP', 855, 412);
  ctx.fillText('QWIIC', 842, 294);
  ctx.fillText('REV 4.2 · ROHS', 142, 742);

  // Crisp pin silkscreen labels printed INSET from header edge so they are readable right beside the sockets!
  ctx.textAlign = 'center';
  ctx.font = '600 13px "IBM Plex Mono", monospace';
  const topLabels = ['SCL', 'SDA', 'AREF', 'GND', '13', '12', '~11', '~10', '~9', '8', '7', '~6', '~5', '4', '~3', '2', 'TX1', 'RX0'];
  const botLabels = ['IOREF', 'RST', '3.3V', '5V', 'GND', 'GND', 'VIN', 'A0', 'A1', 'A2', 'A3', 'A4', 'A5'];
  topLabels.forEach((lbl, i) => {
    const px = 148 + i * 44;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.fillText(lbl, px, 114);
    drawVia(px, 78, 7.2, 3.0);
  });
  botLabels.forEach((lbl, i) => {
    const px = 215 + i * 52;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.fillText(lbl, px, 650);
    drawVia(px, 694, 7.2, 3.0);
  });

  // Silkscreen roughness matte pass on text zone so overhead specular doesn't wash out lettering
  if (rtx) {
    rtx.fillStyle = '#C8C8C8';
    rtx.fillRect(titleX - 150, titleY - 60, 300, 110);
  }

  ctx.restore();
  btx?.restore();
  rtx?.restore();

  const aniso = isThumb ? 1 : 4;
  const colorMap = new THREE.CanvasTexture(cCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.anisotropy = aniso;

  let bumpMap: THREE.CanvasTexture | null = null;
  if (bCanvas) {
    bumpMap = new THREE.CanvasTexture(bCanvas);
    bumpMap.anisotropy = aniso;
  }

  let roughnessMap: THREE.CanvasTexture | null = null;
  if (rCanvas) {
    roughnessMap = new THREE.CanvasTexture(rCanvas);
    roughnessMap.anisotropy = aniso;
  }

  return { colorMap, bumpMap, roughnessMap };
}

function createBrushedMetalTexture(
  baseHex = '#D2D8E0',
  label?: string,
  labelColor = '#252C36',
  subLabel?: string,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 256, 128);
  grad.addColorStop(0, baseHex);
  grad.addColorStop(0.45, '#E7ECF2');
  grad.addColorStop(0.65, '#CFD6DF');
  grad.addColorStop(1, baseHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);

  // Fine anisotropic brushed streaks
  for (let y = 0; y < 128; y += 2) {
    const alpha = y % 4 === 0 ? 0.055 : 0.028;
    ctx.fillStyle = y % 6 === 0 ? `rgba(255,255,255,${alpha})` : `rgba(15,23,42,${alpha})`;
    ctx.fillRect(0, y, 256, 1);
  }

  // Subtle laser-etched perimeter recess line
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.14)';
  ctx.lineWidth = 2;
  ctx.strokeRect(8, 8, 240, 112);

  if (label) {
    ctx.fillStyle = labelColor;
    ctx.font = '700 28px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label.slice(0, 13), 128, subLabel ? 52 : 66);
  }
  if (subLabel) {
    ctx.fillStyle = 'rgba(37, 44, 54, 0.72)';
    ctx.font = '600 16px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(subLabel.slice(0, 16), 128, 88);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createChipEpoxyTexture(marking: string, subText?: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Matte molded epoxy resin background with subtle studio sheen
  const epoxyGrad = ctx.createLinearGradient(0, 0, 256, 256);
  epoxyGrad.addColorStop(0, '#1C2029');
  epoxyGrad.addColorStop(0.5, '#161920');
  epoxyGrad.addColorStop(1, '#12151B');
  ctx.fillStyle = epoxyGrad;
  ctx.fillRect(0, 0, 256, 256);

  // Chamfered border highlight
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.lineWidth = 4;
  ctx.strokeRect(6, 6, 244, 244);

  // Pin 1 deep circular mold dimple (bottom-left)
  ctx.beginPath();
  ctx.arc(38, 218, 12, 0, Math.PI * 2);
  ctx.fillStyle = '#0B0D12';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.15)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Subtle injection-mold ejector pin circles (top-right & bottom-right)
  for (const [ex, ey] of [[218, 38], [218, 218]]) {
    ctx.beginPath();
    ctx.arc(ex, ey, 14, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // Manufacturer micro-badge + laser-etched chip code + lot/date code
  ctx.fillStyle = 'rgba(205, 213, 224, 0.55)';
  ctx.font = '700 13px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ARM · SILICON', 128, 74);

  ctx.fillStyle = '#D6DEE8';
  ctx.font = '700 28px "IBM Plex Mono", monospace';
  ctx.fillText(marking.slice(0, 12), 128, 118);

  if (subText) {
    ctx.fillStyle = '#8F99AB';
    ctx.font = '600 17px "IBM Plex Mono", monospace';
    ctx.fillText(subText, 128, 156);
  }

  ctx.fillStyle = '#6A7385';
  ctx.font = '500 13px "IBM Plex Mono", monospace';
  ctx.fillText('LOT 2438 · TWN', 128, 188);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createCapTopTexture(capVal = '47', voltVal = '25V'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Radial spun aluminum sheen
  const rad = ctx.createRadialGradient(116, 112, 10, 128, 128, 128);
  rad.addColorStop(0, '#EFF3F8');
  rad.addColorStop(0.7, '#CFD7E0');
  rad.addColorStop(1, '#9BA5B3');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, 256, 256);

  // Iconic stamped K-vent / X-score safety relief lines on aluminum top!
  ctx.save();
  ctx.beginPath();
  ctx.arc(128, 128, 116, 0, Math.PI * 2);
  ctx.clip();

  // Dark recessed score grooves
  ctx.strokeStyle = 'rgba(20, 26, 36, 0.24)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(42, 42); ctx.lineTo(214, 214);
  ctx.moveTo(214, 42); ctx.lineTo(42, 214);
  ctx.stroke();

  // Bright metallic bevel highlight beside score grooves
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(45, 40); ctx.lineTo(217, 212);
  ctx.moveTo(217, 44); ctx.lineTo(45, 216);
  ctx.stroke();

  // Iconic black polarity crescent on top third
  ctx.fillStyle = '#151820';
  ctx.fillRect(0, 0, 256, 72);
  ctx.restore();

  // Crisp dark stamped capacitance & voltage markings
  ctx.fillStyle = '#19202B';
  ctx.font = '700 44px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(capVal, 128, 145);
  ctx.font = '600 36px "IBM Plex Mono", monospace';
  ctx.fillText(voltVal, 128, 194);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createDeskEdgeTexture(isDark: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  if (isDark) {
    // Machined dark anodized aluminum edge rail
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, '#1B202C');
    grad.addColorStop(0.5, '#131720');
    grad.addColorStop(1, '#0E1118');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 128);
    for (let y = 0; y < 128; y += 2) {
      ctx.fillStyle = y % 4 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.08)';
      ctx.fillRect(0, y, 512, 1);
    }
  } else {
    // Warm natural oak butcher-block wood grain!
    const grad = ctx.createLinearGradient(0, 0, 512, 128);
    grad.addColorStop(0, '#DEC7A2');
    grad.addColorStop(0.5, '#D4B88E');
    grad.addColorStop(1, '#DFC8A4');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 128);

    // Subtle organic horizontal wood grain fibers
    for (let i = 0; i < 42; i++) {
      const y = (i / 42) * 128;
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(122, 84, 42, 0.14)' : 'rgba(150, 108, 60, 0.08)';
      ctx.lineWidth = 1 + (i % 3);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(
        160, y + Math.sin(i * 0.9) * 4,
        340, y - Math.cos(i * 0.7) * 4,
        512, y + Math.sin(i * 1.1) * 2,
      );
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  tex.anisotropy = 4;
  return tex;
}

export interface SharedPartMaterials {
  brushedSteel: THREE.MeshStandardMaterial;
  chromeMetal: THREE.MeshStandardMaterial;
  solderTin: THREE.MeshStandardMaterial;
  darkAnodized: THREE.MeshStandardMaterial;
  matteEpoxy: THREE.MeshStandardMaterial;
  glossyPlastic: THREE.MeshStandardMaterial;
  goldPin: THREE.MeshStandardMaterial;
  ceramicTan: THREE.MeshStandardMaterial;
  redPlunger: THREE.MeshStandardMaterial;
  darkSocketHole: THREE.MeshStandardMaterial;
}

export function createSharedPartMaterials(): SharedPartMaterials {
  return {
    brushedSteel: new THREE.MeshStandardMaterial({
      color: 0xc4ccd6,
      metalness: 0.78,
      roughness: 0.31,
    }),
    chromeMetal: new THREE.MeshStandardMaterial({
      color: 0xe6ebf2,
      metalness: 0.94,
      roughness: 0.14,
    }),
    solderTin: new THREE.MeshStandardMaterial({
      color: 0xc8d0db,
      metalness: 0.92,
      roughness: 0.18,
    }),
    darkAnodized: new THREE.MeshStandardMaterial({
      color: 0x222731,
      metalness: 0.72,
      roughness: 0.32,
    }),
    matteEpoxy: new THREE.MeshStandardMaterial({
      color: 0x161921,
      metalness: 0.08,
      roughness: 0.54,
    }),
    glossyPlastic: new THREE.MeshStandardMaterial({
      color: 0x151820,
      metalness: 0.06,
      roughness: 0.32,
    }),
    goldPin: new THREE.MeshStandardMaterial({
      color: 0xebbf4d,
      metalness: 0.94,
      roughness: 0.17,
    }),
    ceramicTan: new THREE.MeshStandardMaterial({
      color: 0xc79c65,
      metalness: 0.06,
      roughness: 0.38,
    }),
    redPlunger: new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      metalness: 0.06,
      roughness: 0.2,
    }),
    darkSocketHole: new THREE.MeshStandardMaterial({
      color: 0x050608,
      roughness: 0.92,
      metalness: 0.02,
    }),
  };
}

export function buildRealisticPartGroup(
  part: BoardAnatomyPart,
  mats: SharedPartMaterials,
  detail: BoardDetailLevel = 'hero',
): THREE.Group {
  const isThumb = detail === 'thumbnail';
  const group = new THREE.Group();
  group.name = `part:${part.id}`;
  group.userData = { partId: part.id };

  const add = (mesh: THREE.Object3D, castShadow = true, receiveShadow = true) => {
    mesh.userData = { partId: part.id };
    if ((mesh as THREE.Mesh).isMesh) {
      mesh.castShadow = !isThumb && castShadow;
      mesh.receiveShadow = !isThumb && receiveShadow;
    }
    group.add(mesh);
  };

  const addSolderFillet = (x: number, z: number, r = 0.055) => {
    if (isThumb) return;
    const fillet = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 0.45, r, 0.035, 10),
      mats.solderTin,
    );
    fillet.position.set(x, 0.017, z);
    add(fillet, false, true);
  };

  switch (part.kind) {
    case 'usb-c':
    case 'usb-b': {
      const isC = part.kind === 'usb-c';
      const wall = isC ? 0.042 : 0.055;
      const cornerR = isC ? Math.min(part.h * 0.46, 0.145) : 0.045;

      // True hollow extruded stainless steel shell (genuine open oval cavity facing -X edge!)
      const shellGeo = createHollowPortShellGeo(
        part.w,
        part.h,
        part.d,
        wall,
        cornerR,
        0.014,
        detail,
      );
      const shell = new THREE.Mesh(shellGeo, mats.brushedSteel);
      add(shell, true, true);

      // Rolled stainless front mouth lip collar wrapping smoothly around the port opening
      const collar = new THREE.Mesh(
        createHollowPortShellGeo(
          0.048,
          part.h * 1.04,
          part.d * 1.03,
          wall * 0.92,
          cornerR,
          0.012,
          detail,
        ),
        mats.chromeMetal,
      );
      collar.position.set(-part.w / 2 + 0.014, -part.h * 0.02, 0);
      add(collar, true, true);

      // Solid metal rear back-plate & black rear pin-holder block
      const backPlate = new THREE.Mesh(
        createBeveledBoxGeo(0.036, part.h * 0.96, part.d * 0.96, cornerR * 0.85, 0.008, detail),
        mats.brushedSteel,
      );
      backPlate.position.set(part.w / 2 - 0.022, part.h * 0.02, 0);
      add(backPlate, false, true);

      if (!isThumb) {
        // Subtle stamped sheet-metal spring crimp ribs on top (hairline stainless indents, not dark boxes!)
        [-part.d * 0.24, part.d * 0.24].forEach((cz) => {
          const crimp = new THREE.Mesh(
            new THREE.BoxGeometry(part.w * 0.28, 0.005, 0.028),
            mats.solderTin,
          );
          crimp.position.set(0.02, part.h + 0.001, cz);
          add(crimp, false, false);
        });
        const seam = new THREE.Mesh(
          new THREE.BoxGeometry(part.w * 0.78, 0.003, 0.008),
          mats.darkAnodized,
        );
        seam.position.set(0.04, part.h + 0.001, 0);
        add(seam, false, false);
      }

      // Deep dark interior chamber behind opening + recessed back plug stop
      const innerBack = new THREE.Mesh(
        new THREE.BoxGeometry(part.w * 0.38, Math.max(0.05, part.h - wall * 2.1), Math.max(0.1, part.d - wall * 2.1)),
        mats.darkSocketHole,
      );
      innerBack.position.set(part.w * 0.24, part.h * 0.5, 0);
      add(innerBack, false, false);

      // Authentic center Type-C contact tongue suspended in the middle of the dark tunnel + gold pin rails
      const tongueMat = new THREE.MeshStandardMaterial({
        color: isC ? 0x161922 : 0xf4efe6,
        roughness: 0.34,
      });
      const tongue = new THREE.Mesh(
        createBeveledBoxGeo(part.w * 0.74, part.h * 0.14, part.d * 0.58, 0.015, 0.005, detail),
        tongueMat,
      );
      tongue.position.set(-part.w * 0.06, part.h * 0.43, 0);
      add(tongue, false, false);

      if (!isThumb) {
        const pinCountUsb = isC ? 8 : 4;
        const usbPinGeo = new THREE.BoxGeometry(part.w * 0.54, 0.012, 0.022);
        const usbPinsInst = new THREE.InstancedMesh(usbPinGeo, mats.goldPin, pinCountUsb);
        for (let i = 0; i < pinCountUsb; i++) {
          const pz = -part.d * 0.23 + (i / (pinCountUsb - 1)) * (part.d * 0.46);
          _dummy.position.set(-part.w * 0.08, part.h * 0.5 + 0.012, pz);
          _dummy.rotation.set(0, 0, 0);
          _dummy.scale.set(1, 1, 1);
          _dummy.updateMatrix();
          usbPinsInst.setMatrixAt(i, _dummy.matrix);
        }
        usbPinsInst.instanceMatrix.needsUpdate = true;
        usbPinsInst.computeBoundingSphere();
        add(usbPinsInst, false, false);
      }

      // 4 stainless shield anchor tabs seated into wet solder fillets
      [-part.d / 2 - 0.016, part.d / 2 + 0.016].forEach((sz) => {
        [-part.w * 0.24, part.w * 0.22].forEach((sx) => {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.026), mats.brushedSteel);
          leg.position.set(sx, 0.04, sz);
          add(leg, false, true);
          addSolderFillet(sx, sz, 0.068);
        });
      });
      break;
    }

    case 'barrel-jack': {
      // Satin glass-filled PBT black molded body (zero clunky metal top sticker!)
      const body = new THREE.Mesh(
        createBeveledBoxGeo(part.w, part.h, part.d, 0.045, 0.022, detail),
        mats.matteEpoxy,
      );
      add(body, true, true);

      // Subtle molded PBT top recessed groove (realistic PJ-002A spring channel)
      if (!isThumb) {
        const moldChannel = new THREE.Mesh(
          new THREE.BoxGeometry(part.w * 0.58, 0.008, part.d * 0.22),
          mats.darkSocketHole,
        );
        moldChannel.position.set(0.05, part.h - 0.002, 0);
        add(moldChannel, false, false);
      }

      // Front circular stepped shroud collar (true hollow ring wall framing the dark bore!)
      const outerR = part.d * 0.36;
      const boreR = part.d * 0.255;
      const frontRing = new THREE.Mesh(
        createHollowCylinderCollarGeo(0.11, outerR, boreR, 0.014, detail),
        mats.glossyPlastic,
      );
      frontRing.position.set(-part.w / 2 - 0.035, part.h * 0.52, 0);
      add(frontRing, true, true);

      // Deep dark barrel cavity inside the circular collar
      const bore = new THREE.Mesh(
        new THREE.CylinderGeometry(boreR * 0.96, boreR * 0.96, 0.14, 20),
        mats.darkSocketHole,
      );
      bore.rotation.z = Math.PI / 2;
      bore.position.set(-part.w / 2 + 0.02, part.h * 0.52, 0);
      add(bore, false, false);

      // Gleaming central positive chrome pin + spherical tip + subtle brass side leaf spring
      const centerPin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.058, 0.058, 0.24, 16),
        mats.chromeMetal,
      );
      centerPin.rotation.z = Math.PI / 2;
      centerPin.position.set(-part.w / 2 + 0.03, part.h * 0.52, 0);
      add(centerPin, false, false);

      const pinDome = new THREE.Mesh(
        new THREE.SphereGeometry(0.058, 14, 10),
        mats.chromeMetal,
      );
      pinDome.position.set(-part.w / 2 - 0.088, part.h * 0.52, 0);
      add(pinDome, false, false);

      // Flat silver solder anchor tabs (bottom-left/right + rear center lug)
      [-part.d / 2 - 0.014, part.d / 2 + 0.014].forEach((sz) => {
        const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.1, 0.026), mats.brushedSteel);
        bracket.position.set(0.06, 0.05, sz);
        add(bracket, false, true);
        addSolderFillet(0.06, sz, 0.072);
      });
      const rearLug = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.1, 0.16), mats.brushedSteel);
      rearLug.position.set(part.w / 2 + 0.012, 0.05, 0);
      add(rearLug, false, true);
      addSolderFillet(part.w / 2 + 0.012, 0, 0.065);
      break;
    }

    case 'rf-shield': {
      const flange = new THREE.Mesh(
        createBeveledBoxGeo(part.w * 1.02, 0.035, part.d * 1.02, 0.05, 0.008, detail),
        mats.solderTin,
      );
      add(flange, false, true);

      const shieldBody = new THREE.Mesh(
        createBeveledBoxGeo(part.w * 0.96, part.h, part.d * 0.96, 0.06, 0.025, detail),
        mats.brushedSteel,
      );
      shieldBody.position.y = 0.02;
      add(shieldBody, true, true);

      if (part.marking) {
        const topTex = createBrushedMetalTexture('#CFD6DF', part.marking, '#232B38', 'Wi-Fi / BLE 5');
        const plate = new THREE.Mesh(
          new THREE.PlaneGeometry(part.w * 0.86, part.d * 0.8),
          new THREE.MeshStandardMaterial({
            map: topTex,
            metalness: 0.78,
            roughness: 0.26,
            polygonOffset: true,
            polygonOffsetFactor: -1,
          }),
        );
        plate.rotation.x = -Math.PI / 2;
        plate.position.y = part.h + 0.024;
        add(plate, false, true);
      }

      // Gold PCB meander Wi-Fi antenna trace (instanced into 1 draw call!)
      const antBase = new THREE.Mesh(
        new THREE.BoxGeometry(part.w * 0.28, 0.012, part.d * 0.88),
        mats.matteEpoxy,
      );
      antBase.position.set(-part.w * 0.62, 0.006, 0);
      add(antBase, false, true);

      const traceGeo = new THREE.BoxGeometry(part.w * 0.22, 0.016, 0.032);
      const tracesInst = new THREE.InstancedMesh(traceGeo, mats.goldPin, 4);
      for (let i = 0; i < 4; i++) {
        const zOff = -part.d * 0.32 + i * (part.d * 0.21);
        _dummy.position.set(-part.w * 0.62, 0.012, zOff);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        tracesInst.setMatrixAt(i, _dummy.matrix);
      }
      tracesInst.instanceMatrix.needsUpdate = true;
      tracesInst.computeBoundingSphere();
      add(tracesInst, false, true);
      break;
    }

    case 'mcu-qfp':
    case 'mcu-dip': {
      const bodyW = part.w * 0.78;
      const bodyD = part.d * 0.78;
      const pkgH = part.kind === 'mcu-qfp' ? Math.min(part.h * 0.72, 0.11) : part.h;
      const body = new THREE.Mesh(
        createBeveledBoxGeo(bodyW, pkgH, bodyD, 0.028, 0.016, detail),
        mats.matteEpoxy,
      );
      body.position.y = 0.022;
      add(body, true, true);

      const topTex = createChipEpoxyTexture(
        part.marking || 'MCU',
        part.kind === 'mcu-dip' ? '28-PDIP · 16MHz' : '64-LQFP ARM',
      );
      const topPlate = new THREE.Mesh(
        new THREE.PlaneGeometry(bodyW * 0.88, bodyD * 0.88),
        new THREE.MeshStandardMaterial({
          map: topTex,
          roughness: 0.52,
          metalness: 0.08,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        }),
      );
      topPlate.rotation.x = -Math.PI / 2;
      topPlate.position.y = pkgH + 0.024;
      add(topPlate, false, true);

      // High-density gull-wing leads (12 per side for QFP-64 authenticity!) via 3 InstancedMeshes
      const leadsPerSide = part.kind === 'mcu-dip' ? 12 : 12;
      const leadSpecs: Array<{ x: number; z: number; dirX: number; dirZ: number }> = [];
      for (let i = 0; i < leadsPerSide; i++) {
        const offset = -bodyW * 0.43 + (i / (leadsPerSide - 1)) * bodyW * 0.86;
        leadSpecs.push({ x: offset, z: bodyD / 2 + 0.036, dirX: 0, dirZ: 1 });
        leadSpecs.push({ x: offset, z: -bodyD / 2 - 0.036, dirX: 0, dirZ: -1 });
      }
      if (part.kind === 'mcu-qfp') {
        for (let i = 0; i < leadsPerSide; i++) {
          const offset = -bodyD * 0.43 + (i / (leadsPerSide - 1)) * bodyD * 0.86;
          leadSpecs.push({ x: bodyW / 2 + 0.036, z: offset, dirX: 1, dirZ: 0 });
          leadSpecs.push({ x: -bodyW / 2 - 0.036, z: offset, dirX: -1, dirZ: 0 });
        }
      }

      const count = leadSpecs.length;
      const kneeGeo = new THREE.BoxGeometry(0.026, pkgH * 0.58, 0.026);
      const footGeo = new THREE.BoxGeometry(0.026, 0.018, 0.085);
      const padGeo = new THREE.BoxGeometry(0.034, 0.008, 0.105);

      const kneesInst = new THREE.InstancedMesh(kneeGeo, mats.chromeMetal, count);
      const feetInst = new THREE.InstancedMesh(footGeo, mats.chromeMetal, count);
      const padsInst = !isThumb ? new THREE.InstancedMesh(padGeo, mats.solderTin, count) : null;

      for (let i = 0; i < count; i++) {
        const { x, z, dirX, dirZ } = leadSpecs[i];
        const rotY = dirX !== 0 ? Math.PI / 2 : 0;

        _dummy.position.set(x - dirX * 0.028, pkgH * 0.34, z - dirZ * 0.028);
        _dummy.rotation.set(0, rotY, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        kneesInst.setMatrixAt(i, _dummy.matrix);

        _dummy.position.set(x + dirX * 0.018, 0.012, z + dirZ * 0.018);
        _dummy.updateMatrix();
        feetInst.setMatrixAt(i, _dummy.matrix);

        if (padsInst) {
          _dummy.position.set(x + dirX * 0.024, 0.004, z + dirZ * 0.024);
          _dummy.updateMatrix();
          padsInst.setMatrixAt(i, _dummy.matrix);
        }
      }

      kneesInst.instanceMatrix.needsUpdate = true;
      kneesInst.computeBoundingSphere();
      feetInst.instanceMatrix.needsUpdate = true;
      feetInst.computeBoundingSphere();
      add(kneesInst, false, true);
      add(feetInst, false, true);
      if (padsInst) {
        padsInst.instanceMatrix.needsUpdate = true;
        padsInst.computeBoundingSphere();
        add(padsInst, false, false);
      }
      break;
    }

    case 'crystal': {
      // Dark ceramic insulator wafer beneath the HC-49S stainless crystal can
      if (!isThumb) {
        const wafer = new THREE.Mesh(
          createStadiumCanGeo(part.w * 1.07, 0.016, part.d * 1.07, 0.004, detail),
          mats.matteEpoxy,
        );
        add(wafer, false, true);
      }

      const flange = new THREE.Mesh(
        createStadiumCanGeo(part.w * 1.04, 0.042, part.d * 1.04, 0.01, detail),
        mats.chromeMetal,
      );
      flange.position.y = isThumb ? 0 : 0.014;
      add(flange, true, true);

      const can = new THREE.Mesh(
        createStadiumCanGeo(part.w * 0.88, part.h, part.d * 0.82, 0.03, detail),
        mats.brushedSteel,
      );
      can.position.y = isThumb ? 0.032 : 0.044;
      add(can, true, true);

      const labelTex = createBrushedMetalTexture('#DCE2EA', part.marking || '16.000', '#27303D', 'MHz');
      const decal = new THREE.Mesh(
        new THREE.PlaneGeometry(part.w * 0.68, part.d * 0.54),
        new THREE.MeshStandardMaterial({
          map: labelTex,
          metalness: 0.8,
          roughness: 0.22,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        }),
      );
      decal.rotation.x = -Math.PI / 2;
      decal.position.y = part.h + (isThumb ? 0.034 : 0.046);
      add(decal, false, true);

      addSolderFillet(-part.w * 0.52, 0, 0.05);
      addSolderFillet(part.w * 0.52, 0, 0.05);
      break;
    }

    case 'capacitor': {
      const r = Math.min(part.w * 0.225, part.d * 0.44);
      const capTopTex = createCapTopTexture('47', '25V');
      const capTopMat = new THREE.MeshStandardMaterial({
        map: capTopTex,
        metalness: 0.72,
        roughness: 0.24,
      });

      const lathePts = [
        new THREE.Vector2(0.001, 0),
        new THREE.Vector2(r * 0.96, 0),
        new THREE.Vector2(r, 0.04),
        new THREE.Vector2(r, part.h * 0.18),
        new THREE.Vector2(r * 0.91, part.h * 0.22),
        new THREE.Vector2(r, part.h * 0.27),
        new THREE.Vector2(r, part.h * 0.93),
        new THREE.Vector2(r * 0.91, part.h),
        new THREE.Vector2(0.001, part.h),
      ];
      const canGeo = new THREE.LatheGeometry(lathePts, isThumb ? 16 : 24);
      const seatGeo = createBeveledBoxGeo(r * 2.15, 0.055, r * 2.15, 0.04, 0.01, detail);
      const topDiscGeo = new THREE.CircleGeometry(r * 0.9, isThumb ? 16 : 24);
      const tabGeo = new THREE.BoxGeometry(0.08, 0.025, 0.09);

      [-part.w * 0.26, part.w * 0.26].forEach((cx) => {
        const seat = new THREE.Mesh(seatGeo, mats.matteEpoxy);
        seat.position.set(cx, 0, 0);
        add(seat, true, true);

        if (!isThumb) {
          [-r * 1.15, r * 1.15].forEach((tx) => {
            const tab = new THREE.Mesh(tabGeo, mats.solderTin);
            tab.position.set(cx + tx, 0.012, 0);
            add(tab, false, false);
          });
        }

        const cyl = new THREE.Mesh(canGeo, mats.brushedSteel);
        cyl.position.set(cx, 0.045, 0);
        add(cyl, true, true);

        const topDisc = new THREE.Mesh(topDiscGeo, capTopMat);
        topDisc.rotation.x = -Math.PI / 2;
        topDisc.position.set(cx, part.h + 0.048, 0);
        add(topDisc, false, true);
      });
      break;
    }

    case 'regulator': {
      const tab = new THREE.Mesh(
        createBeveledBoxGeo(part.w * 0.66, 0.045, part.d * 0.36, 0.02, 0.008, detail),
        mats.chromeMetal,
      );
      tab.position.set(0, 0, -part.d * 0.34);
      add(tab, false, true);

      const body = new THREE.Mesh(
        createBeveledBoxGeo(part.w, part.h, part.d * 0.62, 0.03, 0.018, detail),
        mats.matteEpoxy,
      );
      body.position.set(0, 0.015, part.d * 0.04);
      add(body, true, true);

      const regTex = createChipEpoxyTexture(part.marking || '1117-5V', 'LDO REG');
      const topDecal = new THREE.Mesh(
        new THREE.PlaneGeometry(part.w * 0.82, part.d * 0.48),
        new THREE.MeshStandardMaterial({
          map: regTex,
          roughness: 0.55,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        }),
      );
      topDecal.rotation.x = -Math.PI / 2;
      topDecal.position.set(0, part.h + 0.018, part.d * 0.04);
      add(topDecal, false, true);

      const legGeo = new THREE.BoxGeometry(0.055, 0.032, 0.14);
      [-part.w * 0.32, 0, part.w * 0.32].forEach((lx) => {
        const leg = new THREE.Mesh(legGeo, mats.chromeMetal);
        leg.position.set(lx, 0.018, part.d * 0.42);
        add(leg, false, true);
        addSolderFillet(lx, part.d * 0.48, 0.04);
      });
      break;
    }

    case 'header-female': {
      const strip = new THREE.Mesh(
        createBeveledBoxGeo(part.w, part.h, part.d, 0.025, 0.014, detail),
        mats.glossyPlastic,
      );
      add(strip, true, true);

      // Instanced chamfered socket rims + dark sockets + subtle internal gold contact glint (3 draw calls total!)
      const holesCount = Math.max(6, Math.round(part.w * 4.4));
      const rimGeo = new THREE.BoxGeometry(0.1, 0.012, 0.1);
      const holeGeo = new THREE.BoxGeometry(0.068, 0.016, 0.068);
      const contactGeo = new THREE.BoxGeometry(0.026, 0.018, 0.026);

      const rimsInst = new THREE.InstancedMesh(rimGeo, mats.darkAnodized, holesCount);
      const holesInst = new THREE.InstancedMesh(holeGeo, mats.darkSocketHole, holesCount);
      const contactsInst = !isThumb ? new THREE.InstancedMesh(contactGeo, mats.goldPin, holesCount) : null;

      for (let i = 0; i < holesCount; i++) {
        const px = -part.w / 2 + 0.13 + (i / (holesCount - 1)) * (part.w - 0.26);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(1, 1, 1);

        _dummy.position.set(px, part.h + 0.002, 0);
        _dummy.updateMatrix();
        rimsInst.setMatrixAt(i, _dummy.matrix);

        _dummy.position.set(px, part.h + 0.006, 0);
        _dummy.updateMatrix();
        holesInst.setMatrixAt(i, _dummy.matrix);

        if (contactsInst) {
          _dummy.position.set(px + 0.014, part.h + 0.007, 0);
          _dummy.updateMatrix();
          contactsInst.setMatrixAt(i, _dummy.matrix);
        }
      }

      rimsInst.instanceMatrix.needsUpdate = true;
      rimsInst.computeBoundingSphere();
      holesInst.instanceMatrix.needsUpdate = true;
      holesInst.computeBoundingSphere();
      add(rimsInst, false, false);
      add(holesInst, false, false);
      if (contactsInst) {
        contactsInst.instanceMatrix.needsUpdate = true;
        contactsInst.computeBoundingSphere();
        add(contactsInst, false, false);
      }
      break;
    }

    case 'header-male': {
      const base = new THREE.Mesh(
        createBeveledBoxGeo(part.w, 0.11, part.d, 0.02, 0.01, detail),
        mats.glossyPlastic,
      );
      add(base, true, true);

      // Instanced gold pin shafts + pyramid tips (2 draw calls instead of 60+!)
      const pinCount = Math.max(6, Math.round(part.w * 4.1));
      const rows = part.d > 0.26 ? [-0.085, 0.085] : [0];
      const total = pinCount * rows.length;

      const shaftGeo = new THREE.BoxGeometry(0.04, part.h - 0.04, 0.04);
      const tipGeo = new THREE.ConeGeometry(0.028, 0.045, 4);
      const shaftsInst = new THREE.InstancedMesh(shaftGeo, mats.goldPin, total);
      const tipsInst = new THREE.InstancedMesh(tipGeo, mats.goldPin, total);

      let idx = 0;
      for (const rz of rows) {
        for (let i = 0; i < pinCount; i++) {
          const px = -part.w / 2 + 0.11 + (i / (pinCount - 1)) * (part.w - 0.22);

          _dummy.position.set(px, (part.h - 0.04) / 2 + 0.02, rz);
          _dummy.rotation.set(0, 0, 0);
          _dummy.scale.set(1, 1, 1);
          _dummy.updateMatrix();
          shaftsInst.setMatrixAt(idx, _dummy.matrix);

          _dummy.position.set(px, part.h, rz);
          _dummy.rotation.set(0, Math.PI / 4, 0);
          _dummy.updateMatrix();
          tipsInst.setMatrixAt(idx, _dummy.matrix);
          idx++;
        }
      }

      shaftsInst.instanceMatrix.needsUpdate = true;
      shaftsInst.computeBoundingSphere();
      tipsInst.instanceMatrix.needsUpdate = true;
      tipsInst.computeBoundingSphere();
      add(shaftsInst, true, true);
      add(tipsInst, false, false);
      break;
    }

    case 'reset-btn': {
      const subBase = new THREE.Mesh(
        createBeveledBoxGeo(part.w * 0.95, 0.06, part.d * 0.95, 0.03, 0.008, detail),
        new THREE.MeshStandardMaterial({ color: 0xe6e1d5, roughness: 0.48 }),
      );
      add(subBase, true, true);

      const cap = new THREE.Mesh(
        createBeveledBoxGeo(part.w, 0.055, part.d, 0.03, 0.008, detail),
        mats.brushedSteel,
      );
      cap.position.y = 0.055;
      add(cap, true, true);

      // 4 corner rivets + 4 SMD gull-wing legs (instanced!)
      const rx = part.w * 0.34;
      const rz = part.d * 0.34;
      const corners: Array<[number, number]> = [[-rx, -rz], [rx, -rz], [-rx, rz], [rx, rz]];
      const rivetsInst = new THREE.InstancedMesh(
        new THREE.CylinderGeometry(0.025, 0.025, 0.02, 8),
        mats.matteEpoxy,
        4,
      );
      const legsInst = !isThumb
        ? new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, 0.022, 0.045), mats.chromeMetal, 4)
        : null;

      corners.forEach(([cx, cz], i) => {
        _dummy.position.set(cx, 0.115, cz);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        rivetsInst.setMatrixAt(i, _dummy.matrix);

        if (legsInst) {
          _dummy.position.set(cx > 0 ? part.w * 0.54 : -part.w * 0.54, 0.012, cz);
          _dummy.updateMatrix();
          legsInst.setMatrixAt(i, _dummy.matrix);
        }
      });
      rivetsInst.instanceMatrix.needsUpdate = true;
      rivetsInst.computeBoundingSphere();
      add(rivetsInst, false, false);
      if (legsInst) {
        legsInst.instanceMatrix.needsUpdate = true;
        legsInst.computeBoundingSphere();
        add(legsInst, false, true);
      }

      const plunger = new THREE.Mesh(
        new THREE.CylinderGeometry(part.w * 0.25, part.w * 0.28, part.h * 0.72, 18),
        mats.redPlunger,
      );
      plunger.position.y = 0.1 + part.h * 0.34;
      add(plunger, true, true);
      break;
    }

    case 'led-smd': {
      const ledColor = part.color || '#22C55E';
      const ceramic = new THREE.Mesh(
        new THREE.BoxGeometry(part.w * 0.82, 0.04, part.d * 0.85),
        new THREE.MeshStandardMaterial({ color: 0xf1eee6, roughness: 0.4 }),
      );
      ceramic.position.y = 0.02;
      add(ceramic, false, true);

      const endCapGeo = new THREE.BoxGeometry(part.w * 0.22, 0.048, part.d * 0.92);
      [-part.w * 0.42, part.w * 0.42].forEach((sx) => {
        const endCap = new THREE.Mesh(endCapGeo, mats.solderTin);
        endCap.position.set(sx, 0.024, 0);
        add(endCap, false, false);
      });

      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(Math.min(part.w, part.d) * 0.36, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
        new THREE.MeshStandardMaterial({
          color: ledColor,
          emissive: ledColor,
          emissiveIntensity: 1.8,
          roughness: 0.14,
          metalness: 0.08,
        }),
      );
      dome.position.y = 0.036;
      add(dome, false, false);
      break;
    }

    case 'led-matrix': {
      // Uno R4 WiFi 12×8 SMD LED Matrix — ONLY 4 DRAW CALLS TOTAL (down from 193!)
      const substrate = new THREE.Mesh(
        createBeveledBoxGeo(part.w, 0.045, part.d, 0.04, 0.01, detail),
        mats.matteEpoxy,
      );
      add(substrate, true, true);

      const dotMatOn = new THREE.MeshStandardMaterial({
        color: 0xff3b3b,
        emissive: 0xff2626,
        emissiveIntensity: 1.75,
        roughness: 0.14,
        metalness: 0.08,
      });
      const dotMatOff = new THREE.MeshStandardMaterial({
        color: 0x421518,
        roughness: 0.22,
        metalness: 0.15,
      });

      const cols = 12;
      const rows = 8;
      const litCoords: Array<[number, number]> = [];
      const offCoords: Array<[number, number]> = [];
      const allCoords: Array<[number, number]> = [];

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const px = -part.w * 0.44 + (c / (cols - 1)) * part.w * 0.88;
          const pz = -part.d * 0.41 + (r / (rows - 1)) * part.d * 0.82;
          allCoords.push([px, pz]);

          const isLit =
            (r === 1 && (c === 3 || c === 4 || c === 7 || c === 8)) ||
            (r === 2 && ((c >= 2 && c <= 5) || (c >= 6 && c <= 9))) ||
            (r === 3 && c >= 2 && c <= 9) ||
            (r === 4 && c >= 3 && c <= 8) ||
            (r === 5 && c >= 4 && c <= 7) ||
            (r === 6 && (c === 5 || c === 6));

          if (isLit) litCoords.push([px, pz]);
          else offCoords.push([px, pz]);
        }
      }

      const padGeo = new THREE.BoxGeometry(0.095, 0.014, 0.042);
      const domeGeo = new THREE.SphereGeometry(0.025, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.58);

      const padsInst = new THREE.InstancedMesh(padGeo, mats.solderTin, allCoords.length);
      allCoords.forEach(([px, pz], i) => {
        _dummy.position.set(px, 0.048, pz);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        padsInst.setMatrixAt(i, _dummy.matrix);
      });
      padsInst.instanceMatrix.needsUpdate = true;
      padsInst.computeBoundingSphere();
      add(padsInst, false, false);

      const litInst = new THREE.InstancedMesh(domeGeo, dotMatOn, litCoords.length);
      litCoords.forEach(([px, pz], i) => {
        _dummy.position.set(px, 0.054, pz);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        litInst.setMatrixAt(i, _dummy.matrix);
      });
      litInst.instanceMatrix.needsUpdate = true;
      litInst.computeBoundingSphere();
      add(litInst, false, false);

      const offInst = new THREE.InstancedMesh(domeGeo, dotMatOff, offCoords.length);
      offCoords.forEach(([px, pz], i) => {
        _dummy.position.set(px, 0.054, pz);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        offInst.setMatrixAt(i, _dummy.matrix);
      });
      offInst.instanceMatrix.needsUpdate = true;
      offInst.computeBoundingSphere();
      add(offInst, false, false);
      break;
    }

    case 'camera-lens': {
      const base = new THREE.Mesh(
        createBeveledBoxGeo(part.w, 0.18, part.d, 0.05, 0.015, detail),
        mats.glossyPlastic,
      );
      add(base, true, true);

      const br = part.w * 0.36;
      const barrelPts = [
        new THREE.Vector2(br, 0.16),
        new THREE.Vector2(br, part.h * 0.52),
        new THREE.Vector2(br * 0.88, part.h * 0.56),
        new THREE.Vector2(br * 0.88, part.h * 0.94),
        new THREE.Vector2(br * 0.72, part.h),
        new THREE.Vector2(br * 0.58, part.h * 0.88),
      ];
      const barrel = new THREE.Mesh(new THREE.LatheGeometry(barrelPts, isThumb ? 18 : 26), mats.darkAnodized);
      add(barrel, true, true);

      const glass = new THREE.Mesh(
        new THREE.SphereGeometry(br * 0.56, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.35),
        new THREE.MeshStandardMaterial({
          color: 0x0e2a66,
          metalness: 0.35,
          roughness: 0.06,
        }),
      );
      glass.position.y = part.h * 0.62;
      add(glass, false, false);
      break;
    }

    case 'heatsink': {
      const base = new THREE.Mesh(
        createBeveledBoxGeo(part.w, part.h * 0.3, part.d, 0.04, 0.015, detail),
        mats.darkAnodized,
      );
      add(base, true, true);

      // Instanced heatsink fins (1 draw call instead of 9!)
      const fins = 9;
      const finGeo = createBeveledBoxGeo(part.w * 0.045, part.h * 0.75, part.d * 0.96, 0.012, 0.006, detail);
      const finsInst = new THREE.InstancedMesh(finGeo, mats.darkAnodized, fins);
      for (let i = 0; i < fins; i++) {
        const fx = -part.w * 0.45 + (i / (fins - 1)) * part.w * 0.9;
        _dummy.position.set(fx, part.h * 0.25, 0);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        finsInst.setMatrixAt(i, _dummy.matrix);
      }
      finsInst.instanceMatrix.needsUpdate = true;
      finsInst.computeBoundingSphere();
      add(finsInst, true, true);
      break;
    }

    case 'ram-slots': {
      const slotGeo = createBeveledBoxGeo(0.14, part.h, part.d, 0.02, 0.01, detail);
      const clipGeo = new THREE.BoxGeometry(0.16, part.h * 1.12, 0.09);
      const clipsInst = new THREE.InstancedMesh(clipGeo, mats.brushedSteel, 8);
      let cIdx = 0;
      for (let i = 0; i < 4; i++) {
        const sx = -part.w * 0.38 + (i / 3) * part.w * 0.76;
        const slot = new THREE.Mesh(slotGeo, i % 2 === 0 ? mats.glossyPlastic : mats.darkAnodized);
        slot.position.set(sx, 0, 0);
        add(slot, true, true);
        [-part.d * 0.48, part.d * 0.48].forEach((cz) => {
          _dummy.position.set(sx, part.h * 0.56, cz);
          _dummy.rotation.set(0, 0, 0);
          _dummy.scale.set(1, 1, 1);
          _dummy.updateMatrix();
          clipsInst.setMatrixAt(cIdx++, _dummy.matrix);
        });
      }
      clipsInst.instanceMatrix.needsUpdate = true;
      clipsInst.computeBoundingSphere();
      add(clipsInst, false, true);
      break;
    }

    case 'pcie-slot': {
      const armor = new THREE.Mesh(
        createBeveledBoxGeo(part.w, part.h, part.d, 0.025, 0.014, detail),
        mats.brushedSteel,
      );
      add(armor, true, true);
      const slit = new THREE.Mesh(
        new THREE.BoxGeometry(part.w * 0.92, 0.04, part.d * 0.38),
        mats.darkSocketHole,
      );
      slit.position.y = part.h;
      add(slit, false, false);
      break;
    }

    case 'cpu-socket': {
      const frame = new THREE.Mesh(
        createBeveledBoxGeo(part.w, part.h, part.d, 0.05, 0.02, detail),
        mats.brushedSteel,
      );
      add(frame, true, true);
      const core = new THREE.Mesh(
        createBeveledBoxGeo(part.w * 0.74, part.h * 0.75, part.d * 0.74, 0.03, 0.01, detail),
        mats.goldPin,
      );
      core.position.y = part.h * 0.35;
      add(core, false, true);
      break;
    }

    case 'ethernet': {
      const blockCount = 3;
      const segD = part.d / blockCount - 0.1;
      const portGeo = createBeveledBoxGeo(part.w, part.h, segD, 0.04, 0.018, detail);
      const openGeo = new THREE.BoxGeometry(0.1, part.h * 0.65, segD * 0.74);
      for (let i = 0; i < blockCount; i++) {
        const cz = -part.d / 2 + segD / 2 + i * (segD + 0.14);
        const port = new THREE.Mesh(portGeo, mats.brushedSteel);
        port.position.set(0, 0, cz);
        add(port, true, true);
        const opening = new THREE.Mesh(openGeo, mats.darkSocketHole);
        opening.position.set(part.w / 2 - 0.03, part.h * 0.5, cz);
        add(opening, false, false);
      }
      break;
    }

    case 'hdmi':
    case 'sd-slot':
    default: {
      const box = new THREE.Mesh(
        createBeveledBoxGeo(part.w, part.h, part.d, 0.035, 0.015, detail),
        mats.brushedSteel,
      );
      add(box, true, true);
      const slot = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, part.h * 0.42, part.d * 0.78),
        mats.darkSocketHole,
      );
      slot.position.set(-part.w / 2 + 0.02, part.h * 0.5, 0);
      add(slot, false, false);
      break;
    }
  }

  group.position.set(part.x, 0.11, part.z);
  if (part.rotY) group.rotation.y = part.rotY;
  return group;
}

/**
 * Instanced SMD micro-components (0603 ceramic caps, 0603 black resistors, solder end-caps,
 * and a 2×3 gold ICSP header) — rendered in ONLY 4–5 total draw calls!
 */
function buildBoardMicroDetails(
  profile: BoardLessonProfile,
  mats: SharedPartMaterials,
  detail: BoardDetailLevel = 'hero',
): THREE.Group {
  const isThumb = detail === 'thumbnail';
  const details = new THREE.Group();
  details.name = 'pcb-micro-details';

  const isOccupied = (x: number, z: number, pad = 0.22): boolean => {
    if (Math.abs(x) > profile.pcbW / 2 - 0.32 || Math.abs(z) > profile.pcbD / 2 - 0.35) {
      return true;
    }
    return profile.parts.some(
      (p) => Math.abs(x - p.x) < p.w / 2 + pad && Math.abs(z - p.z) < p.d / 2 + pad,
    );
  };

  // 2x3 gold ICSP pin header (1 plastic base + 1 instanced mesh for 6 gold pins)
  const icspCandidates: Array<[number, number]> = [
    [profile.pcbW * 0.38, 0.15],
    [-profile.pcbW * 0.25, -profile.pcbD * 0.25],
  ];
  for (const [ix, iz] of icspCandidates) {
    if (!isOccupied(ix, iz, 0.26)) {
      const icsp = new THREE.Group();
      const plastic = new THREE.Mesh(
        createBeveledBoxGeo(0.28, 0.09, 0.42, 0.02, 0.008, detail),
        mats.glossyPlastic,
      );
      plastic.castShadow = !isThumb;
      icsp.add(plastic);

      const pinsInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.036, 0.38, 0.036), mats.goldPin, 6);
      let idx = 0;
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 3; c++) {
          _dummy.position.set(-0.065 + r * 0.13, 0.19, -0.13 + c * 0.13);
          _dummy.rotation.set(0, 0, 0);
          _dummy.scale.set(1, 1, 1);
          _dummy.updateMatrix();
          pinsInst.setMatrixAt(idx++, _dummy.matrix);
        }
      }
      pinsInst.instanceMatrix.needsUpdate = true;
      pinsInst.computeBoundingSphere();
      pinsInst.castShadow = !isThumb;
      icsp.add(pinsInst);
      icsp.position.set(ix, 0.11, iz);
      details.add(icsp);
      break;
    }
  }

  // 4-pin Qwiic / STEMMA QT JST-SH connector (ivory shroud + side anchor tabs + 4 micro gold pins)
  const qwiicCandidates: Array<[number, number]> = [
    [profile.pcbW * 0.41, -profile.pcbD * 0.06],
    [profile.pcbW * 0.36, -profile.pcbD * 0.16],
  ];
  for (const [qx, qz] of qwiicCandidates) {
    if (!isThumb && !isOccupied(qx, qz, 0.18)) {
      const qwiic = new THREE.Group();
      const ivoryMat = new THREE.MeshStandardMaterial({ color: 0xf2ede2, roughness: 0.38, metalness: 0.04 });
      const shroud = new THREE.Mesh(createBeveledBoxGeo(0.24, 0.12, 0.34, 0.02, 0.008, detail), ivoryMat);
      qwiic.add(shroud);
      const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.072, 0.24), mats.darkSocketHole);
      mouth.position.set(0.09, 0.06, 0);
      qwiic.add(mouth);
      const qPins = new THREE.InstancedMesh(new THREE.BoxGeometry(0.09, 0.016, 0.018), mats.goldPin, 4);
      for (let i = 0; i < 4; i++) {
        _dummy.position.set(0.06, 0.056, -0.078 + i * 0.052);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        qPins.setMatrixAt(i, _dummy.matrix);
      }
      qPins.instanceMatrix.needsUpdate = true;
      qPins.computeBoundingSphere();
      qwiic.add(qPins);
      [-0.18, 0.18].forEach((tz) => {
        const ear = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.04, 0.045), mats.solderTin);
        ear.position.set(0, 0.02, tz);
        qwiic.add(ear);
      });
      qwiic.position.set(qx, 0.11, qz);
      details.add(qwiic);
      break;
    }
  }

  // Compact Ferrite Shielded SMD Power Inductor (100) near buck regulator
  const chokeCandidates: Array<[number, number]> = [
    [-profile.pcbW * 0.25, 0.04],
    [-profile.pcbW * 0.2, 0.18],
  ];
  for (const [cx, cz] of chokeCandidates) {
    if (!isThumb && !isOccupied(cx, cz, 0.16)) {
      const choke = new THREE.Group();
      const ferriteMat = new THREE.MeshStandardMaterial({ color: 0x262a34, roughness: 0.48, metalness: 0.22 });
      const block = new THREE.Mesh(createBeveledBoxGeo(0.28, 0.13, 0.28, 0.025, 0.01, detail), ferriteMat);
      choke.add(block);
      [-0.135, 0.135].forEach((sx) => {
        const pad = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, 0.18), mats.solderTin);
        pad.position.set(sx, 0.022, 0);
        choke.add(pad);
      });
      choke.position.set(cx, 0.11, cz);
      details.add(choke);
      break;
    }
  }

  if (isThumb) {
    return details;
  }

  // Collect up to 24 SMD 0603 passives into 3 InstancedMeshes (3 draw calls instead of 72!)
  const resistors: Array<{ x: number; z: number; rotY: number }> = [];
  const caps: Array<{ x: number; z: number; rotY: number }> = [];

  const gridStepX = 0.48;
  const gridStepZ = 0.44;
  let placedCount = 0;

  for (let gx = -profile.pcbW * 0.38; gx <= profile.pcbW * 0.38; gx += gridStepX) {
    for (let gz = -profile.pcbD * 0.34; gz <= profile.pcbD * 0.34; gz += gridStepZ) {
      if (placedCount >= 24) break;
      const jx = gx + (((placedCount * 19) % 7) - 3) * 0.022;
      const jz = gz + (((placedCount * 31) % 7) - 3) * 0.022;
      if (isOccupied(jx, jz, 0.18)) continue;

      const rotY = placedCount % 3 === 0 ? Math.PI / 2 : 0;
      if (placedCount % 2 === 0) {
        resistors.push({ x: jx, z: jz, rotY });
      } else {
        caps.push({ x: jx, z: jz, rotY });
      }
      placedCount += 1;
    }
  }

  const totalEndCaps = (resistors.length + caps.length) * 2;
  if (resistors.length > 0) {
    const resInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.12, 0.036, 0.065),
      mats.matteEpoxy,
      resistors.length,
    );
    resistors.forEach((item, i) => {
      _dummy.position.set(item.x, 0.11 + 0.018, item.z);
      _dummy.rotation.set(0, item.rotY, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      resInst.setMatrixAt(i, _dummy.matrix);
    });
    resInst.instanceMatrix.needsUpdate = true;
    resInst.computeBoundingSphere();
    details.add(resInst);
  }

  if (caps.length > 0) {
    const capInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.11, 0.055, 0.07),
      mats.ceramicTan,
      caps.length,
    );
    caps.forEach((item, i) => {
      _dummy.position.set(item.x, 0.11 + 0.028, item.z);
      _dummy.rotation.set(0, item.rotY, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      capInst.setMatrixAt(i, _dummy.matrix);
    });
    capInst.instanceMatrix.needsUpdate = true;
    capInst.computeBoundingSphere();
    details.add(capInst);
  }

  if (totalEndCaps > 0) {
    const endInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.032, 0.056, 0.074),
      mats.solderTin,
      totalEndCaps,
    );
    let eIdx = 0;
    const pushEndCaps = (item: { x: number; z: number; rotY: number }, yOff: number) => {
      const cos = Math.cos(item.rotY);
      const sin = Math.sin(item.rotY);
      for (const side of [-0.052, 0.052]) {
        _dummy.position.set(item.x + cos * side, 0.11 + yOff, item.z - sin * side);
        _dummy.rotation.set(0, item.rotY, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        endInst.setMatrixAt(eIdx++, _dummy.matrix);
      }
    };
    resistors.forEach((r) => pushEndCaps(r, 0.018));
    caps.forEach((c) => pushEndCaps(c, 0.028));
    endInst.instanceMatrix.needsUpdate = true;
    endInst.computeBoundingSphere();
    details.add(endInst);
  }

  return details;
}

export interface BuiltBoardResult {
  root: THREE.Group;
  partGroups: Map<string, THREE.Group>;
  footprintMeshes: Map<string, THREE.Mesh>;
  hitProxies: THREE.Mesh[];
}

/**
 * Builds a complete, factory-detailed photorealistic 3D circuit board with:
 * - Chamfered rounded-corner FR4 PCB substrate with lacquered solder mask, copper bump & roughness maps
 * - All clickable/assemblable multi-part PBR hardware components (instanced for ultra-low draw calls!)
 * - Invisible O(1) bounding-box hitProxies for zero-stutter hover & click raycasting
 * - Instanced micro-populated SMD passives & gold ICSP header
 * - Subtle grounded contact shadow underneath the PCB
 */
function createRealisticPcbBottomMap(
  profile: BoardLessonProfile,
  detail: BoardDetailLevel = 'hero',
): THREE.CanvasTexture {
  const isThumb = detail === 'thumbnail';
  const W = isThumb ? 256 : 512;
  const H = isThumb ? 192 : 384;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const sc = W / 512;
  ctx.scale(sc, sc);

  // Solder-mask base matching board color (slightly deeper underside tone)
  ctx.fillStyle = profile.pcbColor;
  ctx.fillRect(0, 0, 512, 384);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
  ctx.fillRect(0, 0, 512, 384);

  // Underside copper ground-plane hatch & routed return traces
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.11)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 12; i++) {
    const x = 68 + i * 34;
    ctx.beginPath();
    ctx.moveTo(x, 42);
    ctx.lineTo(x, 120 + (i % 3) * 28);
    ctx.lineTo(x + (i % 2 === 0 ? 18 : -18), 160 + (i % 3) * 28);
    ctx.lineTo(x + (i % 2 === 0 ? 18 : -18), 342);
    ctx.stroke();
  }

  // Through-hole header solder joints along top & bottom rows
  const drawSolderRow = (y: number, count: number, startX: number, step: number) => {
    for (let i = 0; i < count; i++) {
      const px = startX + i * step;
      ctx.fillStyle = '#D4AF37';
      ctx.beginPath();
      ctx.arc(px, y, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#C9D2DC';
      ctx.beginPath();
      ctx.arc(px, y, 3.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4B5563';
      ctx.beginPath();
      ctx.arc(px, y, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  drawSolderRow(36, 16, 92, 22);
  drawSolderRow(348, 14, 114, 22);

  // Corner mounting holes (gold ring + dark drill bore)
  const corners: Array<[number, number]> = [
    [32, 34],
    [480, 34],
    [32, 350],
    [480, 350],
  ];
  for (const [cx, cy] of corners) {
    ctx.fillStyle = '#D4AF37';
    ctx.beginPath();
    ctx.arc(cx, cy, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#18202B';
    ctx.beginPath();
    ctx.arc(cx, cy, 7.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crisp white underside silkscreen legend
  ctx.fillStyle = 'rgba(248, 250, 252, 0.88)';
  ctx.font = 'bold 18px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(profile.silkTitle.toUpperCase(), 256, 178);
  ctx.font = '600 11px monospace';
  ctx.fillStyle = 'rgba(248, 250, 252, 0.68)';
  ctx.fillText(`${profile.maker.toUpperCase()}  ·  BACK PCB LAYER`, 256, 202);
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.45)';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(164, 222, 184, 34);
  ctx.font = 'bold 12px monospace';
  ctx.fillText('CE   FCC   RoHS   Pb-FREE', 256, 244);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = isThumb ? 2 : 4;
  return tex;
}

export function buildCompleteRealisticBoard(
  profile: BoardLessonProfile,
  options?: {
    includeFootprints?: boolean;
    includeContactShadow?: boolean;
    includeHitProxies?: boolean;
    detailLevel?: BoardDetailLevel;
  },
): BuiltBoardResult {
  const detail: BoardDetailLevel = options?.detailLevel ?? 'hero';
  const isThumb = detail === 'thumbnail';
  const shouldBuildHitProxies = options?.includeHitProxies ?? !isThumb;
  const root = new THREE.Group();
  const partGroups = new Map<string, THREE.Group>();
  const footprintMeshes = new Map<string, THREE.Mesh>();
  const hitProxies: THREE.Mesh[] = [];
  const mats = createSharedPartMaterials();

  // 1. Soft grounded contact shadow plane right beneath PCB
  if (options?.includeContactShadow !== false) {
    const shCanvas = document.createElement('canvas');
    shCanvas.width = 128;
    shCanvas.height = 128;
    const sctx = shCanvas.getContext('2d')!;
    const grad = sctx.createRadialGradient(64, 64, 18, 64, 64, 62);
    grad.addColorStop(0, 'rgba(6, 10, 18, 0.48)');
    grad.addColorStop(0.7, 'rgba(6, 10, 18, 0.22)');
    grad.addColorStop(1, 'rgba(6, 10, 18, 0.0)');
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, 128, 128);
    const shTex = new THREE.CanvasTexture(shCanvas);
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(profile.pcbW * 1.24, profile.pcbD * 1.24),
      new THREE.MeshBasicMaterial({
        map: shTex,
        transparent: true,
        depthWrite: false,
      }),
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.002;
    shadowPlane.userData = { isContactShadow: true };
    root.add(shadowPlane);
  }

  // 2. Rounded chamfered FR4 PCB body
  const pcbGeo = createBeveledBoxGeo(profile.pcbW, 0.11, profile.pcbD, 0.14, 0.015, detail);
  const fr4EdgeMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(profile.pcbColor).lerp(new THREE.Color('#7a7254'), 0.42),
    roughness: 0.62,
    metalness: 0.08,
  });
  const pcbBody = new THREE.Mesh(pcbGeo, fr4EdgeMat);
  pcbBody.castShadow = !isThumb;
  pcbBody.receiveShadow = !isThumb;
  root.add(pcbBody);

  // Satin-lacquered solder-mask top surface using MeshPhysicalMaterial clearcoat for realistic optical depth
  const { colorMap, bumpMap, roughnessMap } = createRealisticPcbMaps(profile, detail);
  const topSurfaceMat = isThumb
    ? new THREE.MeshStandardMaterial({
        map: colorMap,
        roughness: 0.56,
        metalness: 0.08,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    : new THREE.MeshPhysicalMaterial({
        map: colorMap,
        bumpMap,
        bumpScale: 0.016,
        roughnessMap,
        // roughness multiplies roughnessMap.g in Three.js, so keep scalar at 1.0 to honor exact map values
        roughness: 1.0,
        metalness: 0.09,
        clearcoat: 0.34,
        clearcoatRoughness: 0.28,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      });
  const topPlate = new THREE.Mesh(
    new THREE.PlaneGeometry(profile.pcbW - 0.03, profile.pcbD - 0.03),
    topSurfaceMat,
  );
  topPlate.rotation.x = -Math.PI / 2;
  topPlate.position.y = 0.111;
  topPlate.receiveShadow = !isThumb;
  root.add(topPlate);

  // Drilled ENIG gold plated through-hole sleeves on the 4 corner mounting holes
  if (!isThumb) {
    const holeX = (54 / 1024 - 0.5) * (profile.pcbW - 0.03);
    const holeZ = (54 / 768 - 0.5) * (profile.pcbD - 0.03);
    const sleeveGeo = new THREE.CylinderGeometry(0.115, 0.115, 0.114, 14, 1, true);
    const holeSleeves = new THREE.InstancedMesh(sleeveGeo, mats.goldPin, 4);
    const holeCoords: Array<[number, number]> = [
      [holeX, holeZ],
      [-holeX, holeZ],
      [holeX, -holeZ],
      [-holeX, -holeZ],
    ];
    holeCoords.forEach(([hx, hz], idx) => {
      _dummy.position.set(hx, 0.055, hz);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      holeSleeves.setMatrixAt(idx, _dummy.matrix);
    });
    holeSleeves.instanceMatrix.needsUpdate = true;
    holeSleeves.computeBoundingSphere();
    root.add(holeSleeves);
  }

  // Authentic underside PCB solder-mask & through-hole solder joints plate (visible in Bottom view!)
  const bottomMap = createRealisticPcbBottomMap(profile, detail);
  const bottomPlate = new THREE.Mesh(
    new THREE.PlaneGeometry(profile.pcbW - 0.04, profile.pcbD - 0.04),
    new THREE.MeshStandardMaterial({
      map: bottomMap,
      roughness: 0.54,
      metalness: 0.12,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  bottomPlate.rotation.x = Math.PI / 2;
  bottomPlate.position.y = -0.001;
  root.add(bottomPlate);

  // Real 3D underside through-hole solder fillets & protruding pin tails (2 instanced draw calls)
  if (!isThumb) {
    const topPinCount = 16;
    const botPinCount = 14;
    const totalSolder = topPinCount + botPinCount;
    const padConeGeo = new THREE.CylinderGeometry(0.018, 0.042, 0.024, 8);
    const tailPinGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.036, 6);
    const solderConesInst = new THREE.InstancedMesh(padConeGeo, mats.solderTin, totalSolder);
    const tailPinsInst = new THREE.InstancedMesh(tailPinGeo, mats.goldPin, totalSolder);

    const mapBottomX = (cx: number) => (cx / 512 - 0.5) * (profile.pcbW - 0.04);
    const mapBottomZ = (cy: number) => (0.5 - cy / 384) * (profile.pcbD - 0.04);
    const zTop = mapBottomZ(36);
    const zBot = mapBottomZ(348);
    let sIdx = 0;
    for (let i = 0; i < topPinCount; i++) {
      const px = mapBottomX(92 + i * 22);
      _dummy.position.set(px, -0.012, zTop);
      _dummy.rotation.set(Math.PI, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      solderConesInst.setMatrixAt(sIdx, _dummy.matrix);

      _dummy.position.set(px, -0.022, zTop);
      _dummy.rotation.set(0, 0, 0);
      _dummy.updateMatrix();
      tailPinsInst.setMatrixAt(sIdx, _dummy.matrix);
      sIdx += 1;
    }
    for (let i = 0; i < botPinCount; i++) {
      const px = mapBottomX(114 + i * 22);
      _dummy.position.set(px, -0.012, zBot);
      _dummy.rotation.set(Math.PI, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      solderConesInst.setMatrixAt(sIdx, _dummy.matrix);

      _dummy.position.set(px, -0.022, zBot);
      _dummy.rotation.set(0, 0, 0);
      _dummy.updateMatrix();
      tailPinsInst.setMatrixAt(sIdx, _dummy.matrix);
      sIdx += 1;
    }
    solderConesInst.instanceMatrix.needsUpdate = true;
    solderConesInst.computeBoundingSphere();
    tailPinsInst.instanceMatrix.needsUpdate = true;
    tailPinsInst.computeBoundingSphere();
    root.add(solderConesInst, tailPinsInst);
  }

  // 3. Factory-populated SMD micro-details
  root.add(buildBoardMicroDetails(profile, mats, detail));

  // Shared invisible material for O(1) hit proxies (never rendered by GPU!)
  const hitProxyMat = new THREE.MeshBasicMaterial({
    colorWrite: false,
    depthWrite: false,
    transparent: true,
    opacity: 0,
  });

  // 4. Every interactive hardware part + lightweight O(1) hitProxy + optional assembly footprint
  for (const part of profile.parts) {
    const partGroup = buildRealisticPartGroup(part, mats, detail);
    root.add(partGroup);
    partGroups.set(part.id, partGroup);

    if (shouldBuildHitProxies) {
      const proxy = new THREE.Mesh(
        new THREE.BoxGeometry(part.w + 0.08, Math.max(0.16, part.h + 0.06), part.d + 0.08),
        hitProxyMat,
      );
      proxy.position.set(part.x, 0.11 + Math.max(0.16, part.h + 0.06) / 2, part.z);
      if (part.rotY) proxy.rotation.y = part.rotY;
      proxy.userData = { partId: part.id };
      proxy.renderOrder = -1;
      root.add(proxy);
      hitProxies.push(proxy);
    }

    if (options?.includeFootprints && part.assemblable !== false) {
      const fpGeo = new THREE.BoxGeometry(part.w + 0.08, 0.025, part.d + 0.08);
      const fpMat = new THREE.MeshStandardMaterial({
        color: 0xe59a4b,
        emissive: 0xd97706,
        emissiveIntensity: 0.65,
        transparent: true,
        opacity: 0.72,
        roughness: 0.35,
      });
      const fpMesh = new THREE.Mesh(fpGeo, fpMat);
      fpMesh.position.set(part.x, 0.125, part.z);
      fpMesh.visible = false;
      fpMesh.userData = { footprintPartId: part.id };
      root.add(fpMesh);
      footprintMeshes.set(part.id, fpMesh);
    }
  }

  return { root, partGroups, footprintMeshes, hitProxies };
}

/**
 * Builds sculpted photorealistic studio desk props around the board:
 * - Natural oak wood-grain desk rail (light) / brushed dark aluminum rail (dark)
 * - Hemispherical glossy 5mm Red LED with flared rim & twin metal legs
 * - Peanut/dumbbell-shaped carbon-film axial resistors via LatheGeometry
 * - Classic orange-tan ceramic disc capacitor (104) with twin leads
 * - 2.54mm DuPont male jumper lead at bottom-right
 * - Beveled USB-C plug with instanced strain relief & sweeping TubeGeometry cable
 * - Ergonomic contoured multimeter test probes with stainless needle tips
 * - Wound metallic solder wire spool (instanced coils!) + curling wire tail
 */
export function buildRealisticWorkbenchProps(isDark: boolean): THREE.Group {
  const props = new THREE.Group();
  const mats = createSharedPartMaterials();

  const cableMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0x1e2430 : 0xf4efe4,
    roughness: 0.44,
    metalness: 0.04,
  });
  const redProbeMat = new THREE.MeshStandardMaterial({
    color: 0xc52a3f,
    roughness: 0.3,
    metalness: 0.06,
  });
  const blackProbeMat = new THREE.MeshStandardMaterial({
    color: 0x191d26,
    roughness: 0.38,
    metalness: 0.06,
  });

  // 1. Warm oak wood-grain desk edge (light) or brushed dark aluminum bench rail (dark)
  const deskTex = createDeskEdgeTexture(isDark);
  const deskEdge = new THREE.Mesh(
    createBeveledBoxGeo(26, 0.22, 2.3, 0.08, 0.03),
    new THREE.MeshStandardMaterial({
      map: deskTex,
      roughness: isDark ? 0.46 : 0.72,
      metalness: isDark ? 0.42 : 0.03,
    }),
  );
  deskEdge.position.set(-2.4, -0.04, -6.5);
  deskEdge.rotation.y = 0.07;
  deskEdge.receiveShadow = true;
  props.add(deskEdge);

  // 2. Sculpted USB-C Plug with beveled molding, strain relief & sweeping TubeGeometry cord
  const usbGroup = new THREE.Group();
  const plugBody = new THREE.Mesh(
    createBeveledBoxGeo(1.18, 0.32, 0.64, 0.14, 0.05),
    cableMat,
  );
  plugBody.position.y = -0.16;
  plugBody.castShadow = true;

  const plugTip = new THREE.Mesh(
    createBeveledBoxGeo(0.46, 0.18, 0.42, 0.085, 0.02),
    mats.chromeMetal,
  );
  plugTip.position.set(0.76, -0.09, 0);

  // Instanced flexible strain-relief rings (1 draw call!)
  const ribGeo = new THREE.CylinderGeometry(0.21, 0.21, 0.11, 16);
  const ribsInst = new THREE.InstancedMesh(ribGeo, cableMat, 4);
  for (let i = 0; i < 4; i++) {
    const s = 1 - i * 0.085;
    _dummy.position.set(-0.68 - i * 0.14, 0, 0);
    _dummy.rotation.set(0, 0, Math.PI / 2);
    _dummy.scale.set(s, 1, s);
    _dummy.updateMatrix();
    ribsInst.setMatrixAt(i, _dummy.matrix);
  }
  ribsInst.instanceMatrix.needsUpdate = true;
  ribsInst.computeBoundingSphere();
  usbGroup.add(ribsInst);

  const cableCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.15, 0, 0),
    new THREE.Vector3(-2.3, -0.03, 0.28),
    new THREE.Vector3(-3.8, -0.05, 0.95),
    new THREE.Vector3(-5.6, -0.05, 1.85),
  ]);
  const cord = new THREE.Mesh(new THREE.TubeGeometry(cableCurve, 24, 0.115, 12, false), cableMat);
  cord.castShadow = true;

  usbGroup.add(plugBody, plugTip, cord);
  usbGroup.position.set(-3.9, 0.18, 3.6);
  usbGroup.rotation.y = 0.52;
  props.add(usbGroup);

  // 3. Photorealistic 5mm Red LED (LatheGeometry with flared flange + hemisphere dome + glossy clearcoat)
  const ledGroup = new THREE.Group();
  const ledProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(0.27, 0),
    new THREE.Vector2(0.27, 0.065),
    new THREE.Vector2(0.225, 0.075),
    new THREE.Vector2(0.22, 0.36),
  ];
  for (let i = 1; i <= 10; i++) {
    const ang = (i / 10) * (Math.PI / 2);
    ledProfile.push(new THREE.Vector2(Math.cos(ang) * 0.22, 0.36 + Math.sin(ang) * 0.22));
  }
  const ledGlass = new THREE.Mesh(
    new THREE.LatheGeometry(ledProfile, 24),
    new THREE.MeshPhysicalMaterial({
      color: 0xe11d48,
      emissive: 0x450512,
      emissiveIntensity: 0.25,
      roughness: 0.08,
      metalness: 0.02,
      clearcoat: 0.9,
      clearcoatRoughness: 0.08,
      transparent: true,
      opacity: 0.84,
    }),
  );
  ledGlass.rotation.z = Math.PI / 2;
  ledGlass.castShadow = true;

  // Internal metallic LED reflector anvil & post visible inside the ruby dome!
  const internalAnvil = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.06, 0.14),
    mats.chromeMetal,
  );
  internalAnvil.position.set(-0.22, 0.01, -0.02);

  const legGeo = new THREE.CylinderGeometry(0.022, 0.022, 1.08, 8);
  const anodeLeg = new THREE.Mesh(legGeo, mats.chromeMetal);
  anodeLeg.rotation.z = Math.PI / 2;
  anodeLeg.position.set(0.56, -0.02, 0.07);
  const cathodeLeg = new THREE.Mesh(legGeo, mats.chromeMetal);
  cathodeLeg.rotation.z = Math.PI / 2;
  cathodeLeg.scale.set(1, 0.84, 1);
  cathodeLeg.position.set(0.47, -0.02, -0.07);

  ledGroup.add(ledGlass, internalAnvil, anodeLeg, cathodeLeg);
  ledGroup.position.set(-4.05, 0.24, 1.38);
  ledGroup.rotation.y = 0.44;
  props.add(ledGroup);

  // 4. Dumbbell/Peanut-shaped Axial Resistors (shared geometry!)
  const sharedResWireGeo = new THREE.CylinderGeometry(0.02, 0.02, 2.3, 8);
  const rPts = [
    new THREE.Vector2(0.02, -0.34),
    new THREE.Vector2(0.115, -0.31),
    new THREE.Vector2(0.132, -0.24),
    new THREE.Vector2(0.128, -0.17),
    new THREE.Vector2(0.104, -0.12),
    new THREE.Vector2(0.104, 0.12),
    new THREE.Vector2(0.128, 0.17),
    new THREE.Vector2(0.132, 0.24),
    new THREE.Vector2(0.115, 0.31),
    new THREE.Vector2(0.02, 0.34),
  ];
  const sharedResBodyGeo = new THREE.LatheGeometry(rPts, 18);
  const sharedOuterBandGeo = new THREE.CylinderGeometry(0.133, 0.133, 0.052, 18);
  const sharedInnerBandGeo = new THREE.CylinderGeometry(0.107, 0.107, 0.052, 18);

  const makeRealisticResistor = (
    x: number,
    z: number,
    rotY: number,
    bodyHex: number,
    bandColors: number[],
  ) => {
    const rGroup = new THREE.Group();
    const wire = new THREE.Mesh(sharedResWireGeo, mats.chromeMetal);
    wire.rotation.z = Math.PI / 2;

    const body = new THREE.Mesh(
      sharedResBodyGeo,
      new THREE.MeshStandardMaterial({
        color: bodyHex,
        roughness: 0.24,
        metalness: 0.08,
      }),
    );
    body.rotation.z = Math.PI / 2;
    body.castShadow = true;
    rGroup.add(wire, body);

    const bandPositions = [-0.21, -0.07, 0.06, 0.21];
    bandPositions.forEach((bx, idx) => {
      const band = new THREE.Mesh(
        idx === 0 || idx === 3 ? sharedOuterBandGeo : sharedInnerBandGeo,
        new THREE.MeshStandardMaterial({
          color: bandColors[idx],
          roughness: 0.32,
          metalness: idx === 3 ? 0.65 : 0.05,
        }),
      );
      band.rotation.z = Math.PI / 2;
      band.position.x = bx;
      rGroup.add(band);
    });

    rGroup.position.set(x, 0.13, z);
    rGroup.rotation.y = rotY;
    return rGroup;
  };
  props.add(makeRealisticResistor(-5.1, 2.55, 0.6, 0xdcb985, [0xb91c1c, 0xb91c1c, 0x854d0e, 0xd4af37]));
  props.add(makeRealisticResistor(-6.4, 2.02, 0.14, 0x7cb4d4, [0x854d0e, 0x111827, 0xea580c, 0xd4af37]));

  // 4B. Classic Orange-Tan Ceramic Disc Capacitor ("104") resting on the bench!
  const discGroup = new THREE.Group();
  const discMat = new THREE.MeshStandardMaterial({
    color: 0xd9822b,
    roughness: 0.24,
    metalness: 0.08,
  });
  const disc = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), discMat);
  disc.scale.set(1, 0.38, 1);
  disc.castShadow = true;
  const dLeg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.68, 8), mats.chromeMetal);
  dLeg1.rotation.z = Math.PI / 2;
  dLeg1.position.set(0.45, -0.01, 0.065);
  const dLeg2 = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.68, 8), mats.chromeMetal);
  dLeg2.rotation.z = Math.PI / 2;
  dLeg2.position.set(0.45, -0.01, -0.065);
  discGroup.add(disc, dLeg1, dLeg2);
  discGroup.position.set(-5.75, 0.095, 3.65);
  discGroup.rotation.y = -0.35;
  props.add(discGroup);

  // 4C. Authentic 2.54mm DuPont Jumper Wire Tip resting at bottom-right!
  const dupontGroup = new THREE.Group();
  const dupontBody = new THREE.Mesh(
    createBeveledBoxGeo(0.74, 0.18, 0.18, 0.02, 0.01),
    mats.glossyPlastic,
  );
  dupontBody.position.set(0, 0, 0);
  dupontBody.castShadow = true;
  const dupontPin = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.036, 0.036), mats.chromeMetal);
  dupontPin.position.set(-0.52, 0.09, 0);
  const dupontCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.36, 0.09, 0),
    new THREE.Vector3(1.15, 0.08, -0.18),
    new THREE.Vector3(2.2, 0.06, -0.65),
  ]);
  const dupontWire = new THREE.Mesh(new THREE.TubeGeometry(dupontCurve, 16, 0.055, 8, false), cableMat);
  dupontWire.castShadow = true;
  dupontGroup.add(dupontBody, dupontPin, dupontWire);
  dupontGroup.position.set(4.9, 0.02, 2.35);
  dupontGroup.rotation.y = -0.22;
  props.add(dupontGroup);

  // 5. Ergonomic Contoured Multimeter Probes via shared LatheGeometry
  const probePts = [
    new THREE.Vector2(0.06, -1.75),
    new THREE.Vector2(0.17, -1.2),
    new THREE.Vector2(0.22, -0.6),
    new THREE.Vector2(0.32, -0.42),
    new THREE.Vector2(0.32, -0.32),
    new THREE.Vector2(0.24, -0.22),
    new THREE.Vector2(0.26, 1.15),
    new THREE.Vector2(0.2, 1.55),
    new THREE.Vector2(0.14, 1.85),
  ];
  const sharedProbeHandleGeo = new THREE.LatheGeometry(probePts, 18);
  const sharedProbeTipGeo = new THREE.ConeGeometry(0.055, 0.92, 12);

  const makeRealisticProbe = (mat: THREE.Material, x: number, z: number, rotY: number) => {
    const pGroup = new THREE.Group();
    const handle = new THREE.Mesh(sharedProbeHandleGeo, mat);
    handle.rotation.z = Math.PI / 2;
    handle.castShadow = true;

    // Machined brushed steel chuck ferrule + silicone grip rib + flexible cord tail
    const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.115, 0.24, 16), mats.brushedSteel);
    ferrule.rotation.z = Math.PI / 2;
    ferrule.position.x = -1.78;

    const tip = new THREE.Mesh(sharedProbeTipGeo, mats.chromeMetal);
    tip.rotation.z = Math.PI / 2;
    tip.position.x = -2.28;
    tip.castShadow = true;

    const guardRing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.036, 8, 20), mat);
    guardRing.rotation.y = Math.PI / 2;
    guardRing.position.x = -0.37;

    pGroup.add(handle, ferrule, guardRing, tip);
    pGroup.position.set(x, 0.3, z);
    pGroup.rotation.y = rotY;
    return pGroup;
  };
  props.add(makeRealisticProbe(redProbeMat, 5.15, -2.32, -0.45));
  props.add(makeRealisticProbe(blackProbeMat, 5.7, -3.14, -0.52));

  // 6. Solder Wire Spool with 22 tightly packed coiled metallic wire strands + top label decal
  const spool = new THREE.Group();
  const flangeMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0x1a1f29 : 0xede6d8,
    roughness: 0.38,
    metalness: 0.05,
  });
  const flangeGeo = new THREE.CylinderGeometry(1.38, 1.42, 0.16, 32);
  const botFlange = new THREE.Mesh(flangeGeo, flangeMat);
  botFlange.position.y = 0.08;
  botFlange.castShadow = true;
  const topFlange = new THREE.Mesh(flangeGeo, flangeMat);
  topFlange.position.y = 1.66;
  topFlange.castShadow = true;
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 1.54, 24), mats.solderTin);
  core.position.y = 0.88;
  spool.add(botFlange, core, topFlange);

  // Subtle recessed center spindle bore on top flange
  const spindleHole = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.04, 20), mats.darkSocketHole);
  spindleHole.position.y = 1.735;
  spool.add(spindleHole);

  const coilCount = 22;
  const coilGeo = new THREE.TorusGeometry(0.955, 0.037, 8, 32);
  const coilsInst = new THREE.InstancedMesh(coilGeo, mats.chromeMetal, coilCount);
  for (let i = 0; i < coilCount; i++) {
    _dummy.position.set(0, 0.2 + i * 0.064, 0);
    _dummy.rotation.set(Math.PI / 2, 0, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    coilsInst.setMatrixAt(i, _dummy.matrix);
  }
  coilsInst.instanceMatrix.needsUpdate = true;
  coilsInst.computeBoundingSphere();
  spool.add(coilsInst);

  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.92, 0.32, 0.18),
    new THREE.Vector3(1.55, 0.12, 0.65),
    new THREE.Vector3(2.35, 0.05, 0.92),
    new THREE.Vector3(3.1, 0.04, 0.55),
  ]);
  const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 20, 0.032, 8, false), mats.chromeMetal);
  spool.add(tail);

  spool.position.set(-0.55, 0, -4.9);
  props.add(spool);

  return props;
}
