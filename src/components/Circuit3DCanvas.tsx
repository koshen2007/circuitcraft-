import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Hand,
  Minus,
  Plus,
  RotateCcw,
  RotateCw,
  Tag,
} from 'lucide-react';
import { getComponentSpec } from '../data/components';
import { getRotatedPinOffset, normalizeRotation } from '../engine/componentTransform';
import type { BoardSpec, PlacedComponent, SimulationResult, Wire } from '../types/hardware';
import { RenderPreviewModal, type RenderCaptureData } from './RenderPreviewModal';

interface Circuit3DCanvasProps {
  board: BoardSpec;
  components: PlacedComponent[];
  wires: Wire[];
  simulation: SimulationResult;
  activeGpioPins: string[];
  isExpanded: boolean;
}

const BOARD_X = 44;
const BOARD_Y = 42;
const CANVAS_CX = 430;
const CANVAS_CY = 212;
const SCALE = 0.022;

function toWorld(px: number, py: number, yHeight = 0): THREE.Vector3 {
  return new THREE.Vector3((px - CANVAS_CX) * SCALE, yHeight, (py - CANVAS_CY) * SCALE);
}

function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = String(
      (dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)) ?? '',
    );
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
  } catch {
    return true;
  }
}

function createWorkbenchTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, c.width, c.height);

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.10)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= c.width; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, c.height);
    ctx.stroke();
  }
  for (let y = 0; y <= c.height; y += 24) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(c.width, y);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.18)';
  ctx.lineWidth = 1.5;
  for (let x = 0; x <= c.width; x += 96) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, c.height);
    ctx.stroke();
  }
  for (let y = 0; y <= c.height; y += 96) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(c.width, y);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.36)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(18, 18, c.width - 36, c.height - 36);

  ctx.fillStyle = 'rgba(148, 163, 184, 0.72)';
  ctx.font = '700 16px monospace';
  ctx.fillText('CIRCUITCRAFT 3D LAB · ANTI-STATIC DARK ESD MAT · 10mm', 34, 44);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createBreadboardTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  // Matte off-white injection-molded ABS body
  ctx.fillStyle = '#F2F4F7';
  ctx.fillRect(0, 0, c.width, c.height);

  // Subtle molded outer perimeter bevel
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, c.width - 4, c.height - 4);

  // Power rails (red + / blue -)
  ctx.strokeStyle = '#DC2626';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(22, 13);
  ctx.lineTo(490, 13);
  ctx.moveTo(22, 223);
  ctx.lineTo(490, 223);
  ctx.stroke();

  ctx.strokeStyle = '#2563EB';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(22, 35);
  ctx.lineTo(490, 35);
  ctx.moveTo(22, 243);
  ctx.lineTo(490, 243);
  ctx.stroke();

  // Subtle +/- rail silkscreen marks
  ctx.font = '700 11px monospace';
  ctx.fillStyle = '#DC2626';
  ctx.fillText('+', 10, 17);
  ctx.fillText('+', 10, 227);
  ctx.fillStyle = '#2563EB';
  ctx.fillText('-', 10, 39);
  ctx.fillText('-', 10, 246);

  // Recessed center DIP ravine with shaded bevel
  const ravGrad = ctx.createLinearGradient(0, 118, 0, 138);
  ravGrad.addColorStop(0, '#CBD5E1');
  ravGrad.addColorStop(0.25, '#E2E8F0');
  ravGrad.addColorStop(0.75, '#E2E8F0');
  ravGrad.addColorStop(1, '#F8FAFC');
  ctx.fillStyle = ravGrad;
  ctx.fillRect(14, 118, 484, 20);
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 1;
  ctx.strokeRect(14, 118, 484, 20);

  // Crisp square chamfered tie-point sockets with subtle spring-clip glint
  const drawHole = (hx: number, hy: number) => {
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(hx - 1, hy - 1, 7, 7);
    ctx.fillStyle = '#111827';
    ctx.fillRect(hx, hy, 5, 5);
    ctx.fillStyle = '#475569';
    ctx.fillRect(hx + 1, hy + 1, 1.5, 3);
  };

  for (let col = 0; col < 24; col++) {
    const px = 28 + col * 19.5;
    drawHole(px, 21);
    for (let r = 0; r < 5; r++) {
      drawHole(px, 47 + r * 13.5);
    }
    for (let r = 0; r < 5; r++) {
      drawHole(px, 145 + r * 13.5);
    }
    drawHole(px, 230);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createArduinoSilkscreenTexture(isMega: boolean, pcbColor: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 640;
  const ctx = c.getContext('2d')!;

  // Rich solder-mask teal base
  ctx.fillStyle = pcbColor || '#0D5E68';
  ctx.fillRect(0, 0, c.width, c.height);

  // Subtle darker copper ground-plane pours & diagonal trace buses
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 14; i++) {
    const y = 135 + i * 32;
    ctx.beginPath();
    ctx.moveTo(68, y);
    ctx.lineTo(138, y);
    ctx.lineTo(165, y + 18);
    ctx.lineTo(350, y + 18);
    ctx.lineTo(382, y);
    ctx.lineTo(445, y);
    ctx.stroke();
  }

  // Crisp perimeter white silkscreen border
  ctx.strokeStyle = 'rgba(241, 245, 249, 0.45)';
  ctx.lineWidth = 3;
  ctx.strokeRect(12, 12, c.width - 24, c.height - 24);

  // Gold plated mounting pad rings at 4 corners
  for (const [mx, my] of [
    [32, 34],
    [480, 34],
    [32, 606],
    [480, 606],
  ]) {
    ctx.fillStyle = '#D97706';
    ctx.beginPath();
    ctx.arc(mx, my, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(mx, my, 7.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Board identity silkscreen
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '800 32px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(isMega ? 'MEGA 2560' : 'UNO R4 WiFi', 256, 172);

  ctx.font = '700 13px monospace';
  ctx.fillStyle = 'rgba(241, 245, 249, 0.85)';
  ctx.fillText(isMega ? 'ATMEGA2560 · 54 I/O' : 'RENESAS RA4M1 + ESP32-S3', 256, 196);

  if (!isMega) {
    ctx.font = '700 11px monospace';
    ctx.fillStyle = 'rgba(241, 245, 249, 0.78)';
    ctx.fillText('12×8 LED MATRIX', 256, 336);
    ctx.fillText('QWIIC', 256, 520);
  }

  // Header legends left (POWER / ANALOG) & right (DIGITAL PWM~)
  ctx.font = '700 13px monospace';
  ctx.fillStyle = '#F8FAFC';
  ctx.textAlign = 'left';
  ['3.3V', '5V', 'GND', 'VIN', 'A0', 'A1', 'A4', 'A5'].forEach((lbl, idx) => {
    ctx.fillText(lbl, 68, 224 + idx * 48);
  });

  ctx.textAlign = 'right';
  ['GND', 'D13', 'D11~', 'D10~', 'D9~', 'D8', 'D6~', 'D4', 'D2'].forEach((lbl, idx) => {
    ctx.fillText(lbl, 444, 194 + idx * 48);
  });

  // Status LED legends
  ctx.textAlign = 'center';
  ctx.font = '700 11px monospace';
  ctx.fillText('ON', 148, 140);
  ctx.fillText('L', 208, 140);
  ctx.fillText('TX', 260, 140);
  ctx.fillText('RX', 308, 140);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createUltrasonicPcbTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 200;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#1D4ED8';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, c.width - 16, c.height - 16);

  // Corner mounting pads
  for (const [cx, cy] of [
    [24, 24],
    [488, 24],
    [24, 176],
    [488, 176],
  ]) {
    ctx.fillStyle = '#EAB308';
    ctx.beginPath();
    ctx.arc(cx, cy, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#F8FAFC';
  ctx.font = '800 22px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('HC-SR04', 256, 36);
  ctx.font = '700 18px monospace';
  ctx.fillText('T', 46, 152);
  ctx.fillText('R', 466, 152);
  ctx.font = '700 15px monospace';
  ctx.fillText('VCC   TRIG   ECHO   GND', 256, 184);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createTransducerMeshTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, 128, 128);

  // Fine aluminum acoustic grille screen
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 2.2;
  for (let i = -128; i < 256; i += 10) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 128, 128);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i + 128, 0);
    ctx.lineTo(i, 128);
    ctx.stroke();
  }

  // Inner metallic cone glint + dark perimeter rim
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 58);
  grad.addColorStop(0, 'rgba(226, 232, 240, 0.55)');
  grad.addColorStop(0.32, 'rgba(148, 163, 184, 0.2)');
  grad.addColorStop(0.85, 'rgba(15, 23, 42, 0.45)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0.92)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createLabelTexture(text: string, subtext: string, bg: string, fg = '#F8FAFC'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 120);
  ctx.fillStyle = fg;
  ctx.font = '700 32px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(text.slice(0, 12), 128, 56);
  ctx.fillStyle = '#38BDF8';
  ctx.font = '600 22px monospace';
  ctx.fillText(subtext.slice(0, 14), 128, 96);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCalloutSpriteTexture(label: string, accent = '#38BDF8'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 320;
  c.height = 76;
  const ctx = c.getContext('2d')!;

  ctx.clearRect(0, 0, c.width, c.height);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.roundRect(10, 10, 300, 56, 12);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(34, 38, 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 24px monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label.slice(0, 17), 54, 39);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface AnimatedRotor {
  obj: THREE.Object3D;
  axis: 'x' | 'y' | 'z';
  speed: number;
}

interface PulseBead {
  mesh: THREE.Mesh;
  curve: THREE.CatmullRomCurve3;
  offset: number;
  speed: number;
}

interface CameraGoal {
  pos: THREE.Vector3;
  target: THREE.Vector3;
  startPos: THREE.Vector3;
  startTarget: THREE.Vector3;
  startTime: number;
  durationMs: number;
}

export const Circuit3DCanvas: React.FC<Circuit3DCanvasProps> = ({
  board,
  components,
  wires,
  simulation,
  activeGpioPins,
  isExpanded,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [dockOpen, setDockOpen] = useState(() => (typeof window !== 'undefined' ? window.innerWidth >= 640 : true));
  const [wireArch, setWireArch] = useState(1.1);
  const [showLabels, setShowLabels] = useState(false);
  const [touchOrbit, setTouchOrbit] = useState(false);
  const [cameraPreset, setCameraPreset] = useState<'iso' | 'top' | 'closeup'>('iso');
  const [renderCapture, setRenderCapture] = useState<RenderCaptureData | null>(null);

  const sceneDataRef = useRef({
    board,
    components,
    wires,
    simulation,
    activeGpioPins,
    wireArch,
    showLabels,
    touchOrbit,
  });
  sceneDataRef.current = {
    board,
    components,
    wires,
    simulation,
    activeGpioPins,
    wireArch,
    showLabels,
    touchOrbit,
  };

  const rebuildSceneRef = useRef<(() => void) | null>(null);
  const applyPresetRef = useRef<((p: 'iso' | 'top' | 'closeup') => void) | null>(null);
  const nudgeZoomRef = useRef<((factor: number) => void) | null>(null);
  const nudgeRotateRef = useRef<((angleRad: number) => void) | null>(null);
  const syncInteractionRef = useRef<(() => void) | null>(null);
  const exportRenderRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
      stencil: false,
    });
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.75));
    let lastW = Math.max(200, Math.round(container.clientWidth || 860));
    let lastH = Math.max(200, Math.round(container.clientHeight || 480));
    renderer.setSize(lastW, lastH, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.96;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.autoUpdate = false;
    if (!isSoftwareGl) {
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }

    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    // Allow smooth vertical page scrolling by default on touch screens until user activates Touch Orbit
    canvas.style.touchAction = sceneDataRef.current.touchOrbit ? 'none' : 'pan-y';

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0C1324');
    scene.fog = new THREE.FogExp2('#0C1324', 0.015);

    // Studio IBL environment (identical on GPU and Software GL)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.56;
    roomEnv.dispose();

    const camera = new THREE.PerspectiveCamera(38, lastW / lastH, 0.25, 110);
    camera.position.set(0.4, 10.6, 13.4);

    const controls = new OrbitControls(camera, canvas);
    controls.target.set(0.0, 0.2, 1.05);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.085;
    controls.rotateSpeed = 0.72;
    controls.panSpeed = 0.75;
    // IMPORTANT: Keep wheel zoom off by default so normal page scrolling NEVER gets hijacked!
    // Users zoom smoothly via + / - buttons, Ctrl+Wheel, or Touch Orbit pinch.
    controls.enableZoom = false;
    controls.minDistance = 4.8;
    controls.maxDistance = 26;
    controls.maxPolarAngle = Math.PI * 0.46;
    controls.update();

    // Bright studio technical lighting rig (identical intensities on GPU and SwiftShader)
    const hemi = new THREE.HemisphereLight('#FFFFFF', '#94A3B8', 1.15);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#FFFBF5', 1.85);
    keyLight.position.set(9, 16, 10);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 38;
      keyLight.shadow.camera.left = -15;
      keyLight.shadow.camera.right = 15;
      keyLight.shadow.camera.top = 11;
      keyLight.shadow.camera.bottom = -11;
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#BAE6FD', 0.75);
    rimLight.position.set(-10, 9, -8);
    scene.add(rimLight);

    // Bright Light-Technical ESD Workbench Tabletop
    const benchTex = createWorkbenchTexture();
    const benchGeo = new THREE.BoxGeometry(23.5, 0.42, 13.4);
    const benchMat = new THREE.MeshStandardMaterial({
      map: benchTex,
      roughness: 0.78,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: 2,
      polygonOffsetUnits: 2,
    });
    const benchMesh = new THREE.Mesh(benchGeo, benchMat);
    benchMesh.position.set(0, -0.21, 0);
    benchMesh.receiveShadow = !isSoftwareGl;
    scene.add(benchMesh);

    const trimGeo = new THREE.BoxGeometry(23.7, 0.46, 0.2);
    const trimMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.35, metalness: 0.72 });
    const frontTrim = new THREE.Mesh(trimGeo, trimMat);
    frontTrim.position.set(0, -0.21, 6.75);
    scene.add(frontTrim);

    // Dynamic circuit container group
    const circuitGroup = new THREE.Group();
    scene.add(circuitGroup);

    const rotors: AnimatedRotor[] = [];
    const pulseBeads: PulseBead[] = [];
    const disposableTextures: THREE.Texture[] = [];

    const disposeGroup = (group: THREE.Group) => {
      group.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) {
            m.material.forEach((mt) => mt.dispose());
          } else {
            m.material?.dispose();
          }
        } else if ((obj as THREE.LineSegments).isLineSegments) {
          const ls = obj as THREE.LineSegments;
          ls.geometry?.dispose();
          if (Array.isArray(ls.material)) {
            ls.material.forEach((mt) => mt.dispose());
          } else {
            ls.material?.dispose();
          }
        } else if ((obj as THREE.Sprite).isSprite) {
          const sp = obj as THREE.Sprite;
          sp.material?.dispose();
        }
      });
      while (group.children.length > 0) {
        group.remove(group.children[0]);
      }
      disposableTextures.forEach((t) => t.dispose());
      disposableTextures.length = 0;
      rotors.length = 0;
      pulseBeads.length = 0;
    };

    // Synchronize frame completion cleanly for software WebGL
    const gl = renderer.getContext();
    const isWebGL2 = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
    const afterDraw = (cb: () => void) => {
      if (isSoftwareGl && isWebGL2) {
        const gl2 = gl as WebGL2RenderingContext;
        const sync = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
        if (sync) {
          gl2.flush();
          const poll = () => {
            if (disposed) {
              gl2.deleteSync(sync);
              return;
            }
            const status = gl2.clientWaitSync(sync, 0, 0);
            if (status === gl2.TIMEOUT_EXPIRED) {
              setTimeout(poll, 4);
              return;
            }
            gl2.deleteSync(sync);
            cb();
          };
          setTimeout(poll, 0);
          return;
        }
      }
      cb();
    };

    // ================================================================
    // UNIFIED SINGLE RENDER SCHEDULER (Zero double-render, zero flicker!)
    // ================================================================
    let disposed = false;
    let isInView = true;
    let loopRunning = false;
    let needsRender = false;
    let rafId = 0;
    let timerId = 0;
    let isPointerDragging = false;
    let settleFramesLeft = 0;
    let cameraGoal: CameraGoal | null = null;
    let lastTickMs = performance.now();

    const prevCamPos = new THREE.Vector3();
    const prevTarget = new THREE.Vector3();

    const drawFrameNow = () => {
      if (disposed || !isInView) return;
      renderer.render(scene, camera);
      (window as unknown as { __CIRCUIT3D_READY__?: boolean }).__CIRCUIT3D_READY__ = true;
    };

    const scheduleNextFrame = () => {
      if (disposed || !isInView) {
        loopRunning = false;
        return;
      }
      if (isSoftwareGl) {
        timerId = window.setTimeout(tick, 85);
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    const wakeLoop = (extraSettleFrames = 36) => {
      if (disposed || !isInView) return;
      needsRender = true;
      settleFramesLeft = Math.max(settleFramesLeft, isSoftwareGl ? 1 : extraSettleFrames);
      if (!loopRunning) {
        loopRunning = true;
        lastTickMs = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          const vis = entries[0]?.isIntersecting ?? true;
          isInView = vis;
          if (vis) wakeLoop(8);
        },
        { threshold: 0.02 },
      );
      observer.observe(container);
    }

    const tick = () => {
      if (disposed || !isInView) {
        loopRunning = false;
        return;
      }
      needsRender = false;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTickMs) / 1000));
      lastTickMs = now;

      // 1. Smooth animated camera transition (Iso / Top / Close-Up / Zoom / Rotate buttons)
      let cameraMoving = false;
      if (cameraGoal) {
        const rawT = Math.min(1, (now - cameraGoal.startTime) / cameraGoal.durationMs);
        // Ease-out cubic for silky camera glide
        const t = 1 - Math.pow(1 - rawT, 3);
        camera.position.lerpVectors(cameraGoal.startPos, cameraGoal.pos, t);
        controls.target.lerpVectors(cameraGoal.startTarget, cameraGoal.target, t);
        if (rawT >= 1) {
          cameraGoal = null;
        } else {
          cameraMoving = true;
        }
      }

      // 2. Smooth OrbitControls damping
      prevCamPos.copy(camera.position);
      prevTarget.copy(controls.target);
      controls.update();
      const dampedDelta =
        camera.position.distanceToSquared(prevCamPos) + controls.target.distanceToSquared(prevTarget);

      // 3. Active simulation rotor & current-pulse animations
      const simAnimating =
        sceneDataRef.current.simulation.isRunning && (rotors.length > 0 || pulseBeads.length > 0);
      if (simAnimating) {
        for (const r of rotors) {
          r.obj.rotation[r.axis] += r.speed * dt;
        }
        for (const pb of pulseBeads) {
          pb.offset = (pb.offset + pb.speed * dt) % 1;
          const pt = pb.curve.getPointAt(pb.offset);
          pb.mesh.position.copy(pt);
        }
      }

      drawFrameNow();

      const stillSettling =
        !isSoftwareGl && (isPointerDragging || cameraMoving || dampedDelta > 1e-7 || settleFramesLeft > 0);
      if (settleFramesLeft > 0) settleFramesLeft -= 1;

      afterDraw(() => {
        if (disposed) {
          loopRunning = false;
          return;
        }
        const liveSim =
          sceneDataRef.current.simulation.isRunning && (rotors.length > 0 || pulseBeads.length > 0);
        if (needsRender || liveSim || stillSettling || cameraMoving) {
          scheduleNextFrame();
        } else {
          loopRunning = false;
        }
      });
    };

    // Smart Scroll-Safe Input Handling:
    // - Mouse drag orbits immediately
    // - Touch swipe scrolls the page smoothly UNLESS user enables "3D Touch Orbit"
    // - Ctrl/Cmd + Wheel zooms 3D smoothly while normal Wheel scrolls the page cleanly!
    const syncInteractionMode = () => {
      const touchOn = sceneDataRef.current.touchOrbit;
      canvas.style.touchAction = touchOn ? 'none' : 'pan-y';
      controls.enableZoom = touchOn;
    };
    syncInteractionRef.current = syncInteractionMode;

    const onPointerDown = (e: PointerEvent) => {
      cameraGoal = null;
      if (e.pointerType === 'touch' && !sceneDataRef.current.touchOrbit) {
        // Let browser handle smooth vertical page scrolling without OrbitControls hijacking
        controls.enabled = false;
        return;
      }
      controls.enabled = true;
      isPointerDragging = true;
      wakeLoop(45);
    };

    const onPointerUp = () => {
      isPointerDragging = false;
      if (!sceneDataRef.current.touchOrbit) {
        // Re-enable for subsequent mouse interaction
        controls.enabled = true;
      }
      wakeLoop(40);
    };

    const onWheel = (e: WheelEvent) => {
      // Only zoom 3D when Ctrl/Cmd is held (pinch-to-zoom on trackpad also sets ctrlKey=true!)
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      cameraGoal = null;
      const factor = e.deltaY > 0 ? 1.12 : 0.89;
      const offset = camera.position.clone().sub(controls.target);
      const nextLen = THREE.MathUtils.clamp(offset.length() * factor, controls.minDistance, controls.maxDistance);
      offset.setLength(nextLen);
      camera.position.copy(controls.target).add(offset);
      wakeLoop(25);
    };

    canvas.addEventListener('pointerdown', onPointerDown, { capture: true });
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    canvas.addEventListener('wheel', onWheel, { passive: false });

    const onControlsStart = () => {
      cameraGoal = null;
      isPointerDragging = true;
      wakeLoop(45);
    };
    const onControlsEnd = () => {
      isPointerDragging = false;
      wakeLoop(45);
    };
    controls.addEventListener('start', onControlsStart);
    controls.addEventListener('end', onControlsEnd);

    const startCameraGlide = (targetPos: THREE.Vector3, targetLook: THREE.Vector3, durationMs = 340) => {
      if (isSoftwareGl) {
        camera.position.copy(targetPos);
        controls.target.copy(targetLook);
        controls.update();
        drawFrameNow();
        return;
      }
      cameraGoal = {
        pos: targetPos.clone(),
        target: targetLook.clone(),
        startPos: camera.position.clone(),
        startTarget: controls.target.clone(),
        startTime: performance.now(),
        durationMs,
      };
      wakeLoop(40);
    };

    const applyPreset = (preset: 'iso' | 'top' | 'closeup') => {
      if (preset === 'top') {
        startCameraGlide(new THREE.Vector3(0.2, 15.8, 2.8), new THREE.Vector3(0.0, 0.0, 0.9));
      } else if (preset === 'closeup') {
        startCameraGlide(new THREE.Vector3(2.2, 5.8, 8.6), new THREE.Vector3(0.8, 0.4, 1.0));
      } else {
        startCameraGlide(new THREE.Vector3(0.4, 10.6, 13.4), new THREE.Vector3(0.0, 0.2, 1.05));
      }
    };

    const nudgeZoom = (factor: number) => {
      const basePos = cameraGoal ? cameraGoal.pos.clone() : camera.position.clone();
      const baseTarget = cameraGoal ? cameraGoal.target.clone() : controls.target.clone();
      const offset = basePos.sub(baseTarget);
      const nextLen = THREE.MathUtils.clamp(offset.length() * factor, controls.minDistance, controls.maxDistance);
      offset.setLength(nextLen);
      startCameraGlide(baseTarget.clone().add(offset), baseTarget, 220);
    };

    const nudgeRotate = (angleRad: number) => {
      const basePos = cameraGoal ? cameraGoal.pos.clone() : camera.position.clone();
      const baseTarget = cameraGoal ? cameraGoal.target.clone() : controls.target.clone();
      const offset = basePos.sub(baseTarget);
      offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), angleRad);
      startCameraGlide(baseTarget.clone().add(offset), baseTarget, 260);
    };

    // ================================================================
    // REBUILD 3D CIRCUIT HARDWARE (Zero Z-Fighting Materials!)
    // ================================================================
    const rebuildCircuit = () => {
      disposeGroup(circuitGroup);
      const {
        board: curBoard,
        components: curComps,
        wires: curWires,
        simulation: curSim,
        activeGpioPins: curHigh,
        wireArch: curArch,
        showLabels: curShowLabels,
      } = sceneDataRef.current;

      const pinWorldMap = new Map<string, THREE.Vector3>();
      // Photorealistic PBR hardware materials (no cartoon black wireframe outlines)
      const polyOpt = { polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 };
      const goldMat = new THREE.MeshStandardMaterial({ color: '#EAB308', metalness: 0.9, roughness: 0.2, ...polyOpt });
      const metalMat = new THREE.MeshStandardMaterial({ color: '#DDE4EE', metalness: 0.88, roughness: 0.2, ...polyOpt });
      const brushedAlumMat = new THREE.MeshStandardMaterial({ color: '#CFD8E3', metalness: 0.86, roughness: 0.28, ...polyOpt });
      const darkMetal = new THREE.MeshStandardMaterial({ color: '#3B4554', metalness: 0.78, roughness: 0.34, ...polyOpt });
      const darkPlastic = new THREE.MeshStandardMaterial({ color: '#181E28', roughness: 0.46, metalness: 0.08, ...polyOpt });
      const blackHeaderMat = new THREE.MeshStandardMaterial({ color: '#11161F', roughness: 0.56, metalness: 0.06, ...polyOpt });

      // Disabled cartoon CAD edge lines so real PBR shading and studio highlights shine cleanly
      const addCadEdges = (_mesh: THREE.Mesh) => {
        /* intentional no-op for photorealistic hardware shading */
      };

      const addCallout = (text: string, pos: THREE.Vector3, accent = '#0284C7') => {
        if (!curShowLabels) return;
        const tex = createCalloutSpriteTexture(text, accent);
        disposableTextures.push(tex);
        const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
        const sprite = new THREE.Sprite(mat);
        sprite.position.copy(pos);
        sprite.scale.set(1.88, 0.44, 1);
        sprite.renderOrder = 10;
        circuitGroup.add(sprite);
      };

      // 1. REALISTIC BOARD-SPECIFIC 3D MICROCONTROLLER / MOTHERBOARD
      const bW = curBoard.width * SCALE;
      const bD = curBoard.height * SCALE;
      const bCenter = toWorld(BOARD_X + curBoard.width / 2, BOARD_Y + curBoard.height / 2, 0.14);

      const boardGroup = new THREE.Group();
      boardGroup.position.copy(bCenter);

      const pcbSideMat = new THREE.MeshStandardMaterial({
        color: '#2B3A35',
        roughness: 0.62,
        metalness: 0.06,
        ...polyOpt,
      });
      const isArduinoBoard = curBoard.id === 'arduino-uno' || curBoard.id === 'arduino-mega';
      let pcbTopMat: THREE.MeshStandardMaterial;
      if (isArduinoBoard) {
        const silkTex = createArduinoSilkscreenTexture(curBoard.id === 'arduino-mega', curBoard.pcbColor);
        disposableTextures.push(silkTex);
        pcbTopMat = new THREE.MeshStandardMaterial({
          map: silkTex,
          roughness: 0.38,
          metalness: 0.12,
          ...polyOpt,
        });
      } else {
        pcbTopMat = new THREE.MeshStandardMaterial({
          color: curBoard.pcbColor,
          roughness: 0.42,
          metalness: 0.1,
          ...polyOpt,
        });
      }
      const pcbMesh = new THREE.Mesh(new THREE.BoxGeometry(bW, 0.16, bD), [
        pcbSideMat,
        pcbSideMat,
        pcbTopMat,
        pcbSideMat,
        pcbSideMat,
        pcbSideMat,
      ]);
      pcbMesh.castShadow = !isSoftwareGl;
      pcbMesh.receiveShadow = !isSoftwareGl;
      boardGroup.add(pcbMesh);

      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.14, 12), goldMat);
          post.position.set(sx * (bW * 0.44), -0.07, sz * (bD * 0.44));
          boardGroup.add(post);
        }
      }

      const leftPins = curBoard.pins.filter((p) => p.x < curBoard.width / 2);
      const rightPins = curBoard.pins.filter((p) => p.x >= curBoard.width / 2);
      const addHeaderStrip = (pinsList: typeof curBoard.pins) => {
        if (pinsList.length === 0) return;
        const minY = Math.min(...pinsList.map((p) => p.y));
        const maxY = Math.max(...pinsList.map((p) => p.y));
        const avgX = pinsList[0].x;
        const stripLen = Math.max(0.5, (maxY - minY + 20) * SCALE);
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, stripLen), blackHeaderMat);
        strip.position.set(
          (avgX - curBoard.width / 2) * SCALE,
          0.25,
          ((minY + maxY) / 2 - curBoard.height / 2) * SCALE,
        );
        strip.castShadow = !isSoftwareGl;
        boardGroup.add(strip);
      };
      addHeaderStrip(leftPins);
      addHeaderStrip(rightPins);

      const isD13Active =
        curSim.isRunning &&
        (curHigh.includes('D13') || curHigh.includes('D2') || curHigh.includes('PC13') || curHigh.includes('GP15'));

      if (curBoard.id === 'arduino-uno' || curBoard.id === 'arduino-mega') {
        const isMega = curBoard.id === 'arduino-mega';

        if (!isMega) {
          // Authentic Arduino Uno R4 WiFi: Low-profile Metallic USB-C Port (not bulky legacy USB-B!)
          const usbcShell = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.28, 0.68), brushedAlumMat);
          usbcShell.position.set(-bW * 0.24, 0.22, -bD * 0.46);
          usbcShell.castShadow = !isSoftwareGl;
          boardGroup.add(usbcShell);
          const usbcCavity = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.06), darkPlastic);
          usbcCavity.position.set(-bW * 0.24, 0.22, -bD * 0.46 - 0.33);
          boardGroup.add(usbcCavity);
          const usbcTongue = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.045, 0.1), blackHeaderMat);
          usbcTongue.position.set(-bW * 0.24, 0.22, -bD * 0.46 - 0.31);
          boardGroup.add(usbcTongue);
        } else {
          // Mega 2560 metallic USB-B housing
          const usbBody = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.78, 1.25), brushedAlumMat);
          usbBody.position.set(-bW * 0.22, 0.48, -bD * 0.45);
          usbBody.castShadow = !isSoftwareGl;
          boardGroup.add(usbBody);
          const usbSlot = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.48, 0.08), darkPlastic);
          usbSlot.position.set(-bW * 0.22, 0.49, -bD * 0.45 - 0.63);
          boardGroup.add(usbSlot);
        }

        // Matte-black DC Barrel Jack (6-24V) with silver center pin
        const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.66, 1.08), darkPlastic);
        barrel.position.set(bW * 0.24, 0.41, -bD * 0.43);
        barrel.castShadow = !isSoftwareGl;
        boardGroup.add(barrel);
        const barrelHole = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 16), darkMetal);
        barrelHole.rotation.x = Math.PI / 2;
        barrelHole.position.set(bW * 0.24, 0.42, -bD * 0.43 - 0.54);
        boardGroup.add(barrelHole);
        const barrelPin = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.22, 10), metalMat);
        barrelPin.rotation.x = Math.PI / 2;
        barrelPin.position.set(bW * 0.24, 0.42, -bD * 0.43 - 0.48);
        boardGroup.add(barrelPin);

        // Tactile Reset Pushbutton (silver housing + crisp white/coral actuator)
        const rstBase = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.42), brushedAlumMat);
        rstBase.position.set(bW * 0.02, 0.15, -bD * 0.4);
        boardGroup.add(rstBase);
        const rstCap = new THREE.Mesh(
          new THREE.CylinderGeometry(0.13, 0.13, 0.12, 14),
          new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.35, ...polyOpt }),
        );
        rstCap.position.set(bW * 0.02, 0.26, -bD * 0.4);
        boardGroup.add(rstCap);

        // Two SMD aluminum electrolytic capacitors near power section
        for (const cz of [-bD * 0.26, -bD * 0.15]) {
          const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.42, 16), brushedAlumMat);
          cap.position.set(bW * 0.25, 0.29, cz);
          cap.castShadow = !isSoftwareGl;
          boardGroup.add(cap);
          const capStripe = new THREE.Mesh(
            new THREE.CylinderGeometry(0.205, 0.205, 0.08, 16, 1, false, 0, Math.PI * 0.8),
            darkPlastic,
          );
          capStripe.position.set(bW * 0.25, 0.47, cz);
          boardGroup.add(capStripe);
        }

        if (!isMega) {
          // 12×8 Red Programmable LED Matrix (Uno R4 WiFi signature feature!)
          const matW = bW * 0.46;
          const matD = bD * 0.2;
          const matrixSub = new THREE.Mesh(new THREE.BoxGeometry(matW, 0.05, matD), darkPlastic);
          matrixSub.position.set(0, 0.105, -bD * 0.06);
          boardGroup.add(matrixSub);

          const dotGeo = new THREE.BoxGeometry(0.068, 0.036, 0.058);
          const dotOnMat = new THREE.MeshStandardMaterial({
            color: '#FF3B3B',
            emissive: '#FF1F1F',
            emissiveIntensity: 1.85,
            roughness: 0.15,
          });
          const dotOffMat = new THREE.MeshStandardMaterial({
            color: '#4C181C',
            roughness: 0.28,
            metalness: 0.15,
          });
          const dummy = new THREE.Object3D();
          const litCoords: Array<[number, number]> = [];
          const offCoords: Array<[number, number]> = [];
          for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 12; c++) {
              const px = -matW * 0.43 + (c / 11) * matW * 0.86;
              const pz = -bD * 0.06 - matD * 0.4 + (r / 7) * matD * 0.8;
              const isHeart =
                (r === 1 && (c === 3 || c === 4 || c === 7 || c === 8)) ||
                (r === 2 && c >= 2 && c <= 9) ||
                (r === 3 && c >= 2 && c <= 9) ||
                (r === 4 && c >= 3 && c <= 8) ||
                (r === 5 && c >= 4 && c <= 7) ||
                (r === 6 && (c === 5 || c === 6));
              if (curSim.isRunning && isHeart) litCoords.push([px, pz]);
              else offCoords.push([px, pz]);
            }
          }
          if (litCoords.length > 0) {
            const litInst = new THREE.InstancedMesh(dotGeo, dotOnMat, litCoords.length);
            litCoords.forEach(([px, pz], idx) => {
              dummy.position.set(px, 0.142, pz);
              dummy.updateMatrix();
              litInst.setMatrixAt(idx, dummy.matrix);
            });
            litInst.instanceMatrix.needsUpdate = true;
            boardGroup.add(litInst);
          }
          if (offCoords.length > 0) {
            const offInst = new THREE.InstancedMesh(dotGeo, dotOffMat, offCoords.length);
            offCoords.forEach(([px, pz], idx) => {
              dummy.position.set(px, 0.138, pz);
              dummy.updateMatrix();
              offInst.setMatrixAt(idx, dummy.matrix);
            });
            offInst.instanceMatrix.needsUpdate = true;
            boardGroup.add(offInst);
          }

          // Brushed-silver ESP32-S3-MINI RF Shield Can (lower-left)
          const espTex = createLabelTexture('ESP32-S3', 'Wi-Fi / BLE', '#CBD5E1', '#1E293B');
          disposableTextures.push(espTex);
          const espCan = new THREE.Mesh(
            new THREE.BoxGeometry(1.12, 0.2, 1.32),
            new THREE.MeshStandardMaterial({ map: espTex, metalness: 0.78, roughness: 0.26, ...polyOpt }),
          );
          espCan.position.set(-bW * 0.16, 0.18, bD * 0.18);
          espCan.castShadow = !isSoftwareGl;
          boardGroup.add(espCan);

          // Square LQFP-64 Renesas RA4M1 ARM 32-bit MCU (lower-right) with 4-side gull-wing leads
          const chipTex = createLabelTexture('RA4M1', 'ARM 32-BIT', '#111827', '#E2E8F0');
          disposableTextures.push(chipTex);
          const ra4m1 = new THREE.Mesh(
            new THREE.BoxGeometry(1.08, 0.15, 1.08),
            new THREE.MeshStandardMaterial({ map: chipTex, roughness: 0.42, metalness: 0.15, ...polyOpt }),
          );
          ra4m1.position.set(bW * 0.15, 0.155, bD * 0.18);
          ra4m1.castShadow = !isSoftwareGl;
          boardGroup.add(ra4m1);

          // Fine 4-side gull-wing IC leads
          const leadStripX = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.04, 0.88), metalMat);
          leadStripX.position.set(bW * 0.15, 0.1, bD * 0.18);
          const leadStripZ = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.04, 1.24), metalMat);
          leadStripZ.position.set(bW * 0.15, 0.1, bD * 0.18);
          boardGroup.add(leadStripX, leadStripZ);

          // White Qwiic 4-pin JST-SH connector
          const qwiic = new THREE.Mesh(
            new THREE.BoxGeometry(0.56, 0.16, 0.34),
            new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.38, ...polyOpt }),
          );
          qwiic.position.set(bW * 0.1, 0.16, bD * 0.35);
          boardGroup.add(qwiic);
        } else {
          // Arduino Mega ATmega2560 QFP square MCU
          const chipTex = createLabelTexture('ATmega2560', 'MEGA 2560', '#111827', '#E2E8F0');
          disposableTextures.push(chipTex);
          const chipMesh = new THREE.Mesh(
            new THREE.BoxGeometry(1.55, 0.16, 1.55),
            new THREE.MeshStandardMaterial({ map: chipTex, roughness: 0.44, metalness: 0.15, ...polyOpt }),
          );
          chipMesh.position.set(0, 0.16, 0.62);
          chipMesh.castShadow = !isSoftwareGl;
          boardGroup.add(chipMesh);
        }

        // 6-pin Gold ICSP Header
        const icspBase = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.13, 0.36), blackHeaderMat);
        icspBase.position.set(-bW * 0.14, 0.145, bD * 0.41);
        boardGroup.add(icspBase);
        for (const ix of [-0.16, 0, 0.16]) {
          for (const iz of [-0.08, 0.08]) {
            const p = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.26, 8), goldMat);
            p.position.set(-bW * 0.14 + ix, 0.25, bD * 0.41 + iz);
            boardGroup.add(p);
          }
        }

        // SMD Power ON & D13 L Indicator LEDs
        const onLed = new THREE.Mesh(
          new THREE.BoxGeometry(0.16, 0.08, 0.1),
          new THREE.MeshStandardMaterial({
            color: curSim.isRunning ? '#10B981' : '#263240',
            emissive: curSim.isRunning ? '#10B981' : '#000000',
            emissiveIntensity: curSim.isRunning ? 2.1 : 0,
            roughness: 0.2,
          }),
        );
        onLed.position.set(-bW * 0.21, 0.12, -bD * 0.25);
        boardGroup.add(onLed);

        const lLed = new THREE.Mesh(
          new THREE.BoxGeometry(0.16, 0.08, 0.1),
          new THREE.MeshStandardMaterial({
            color: isD13Active ? '#F59E0B' : '#263240',
            emissive: isD13Active ? '#F59E0B' : '#000000',
            emissiveIntensity: isD13Active ? 2.2 : 0,
            roughness: 0.2,
          }),
        );
        lLed.position.set(-bW * 0.09, 0.12, -bD * 0.25);
        boardGroup.add(lLed);
      } else if (curBoard.id === 'esp32-devkit' || curBoard.id === 'esp8266-nodemcu') {
        const isEsp32 = curBoard.id === 'esp32-devkit';
        for (let a = 0; a < 5; a++) {
          const bar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.48), goldMat);
          bar.position.set(-0.62 + a * 0.31, 0.105, -bD * 0.42);
          boardGroup.add(bar);
        }

        const rfTex = createLabelTexture(isEsp32 ? 'ESP-WROOM-32' : 'ESP-12E', 'Wi-Fi / RF', '#CBD5E1', '#0F172A');
        disposableTextures.push(rfTex);
        const rfCan = new THREE.Mesh(
          new THREE.BoxGeometry(bW * 0.56, 0.34, 1.75),
          new THREE.MeshStandardMaterial({ map: rfTex, metalness: 0.72, roughness: 0.28, ...polyOpt }),
        );
        rfCan.position.set(0, 0.26, -bD * 0.24);
        rfCan.castShadow = !isSoftwareGl;
        addCadEdges(rfCan);
        boardGroup.add(rfCan);

        const cpChip = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.14, 0.58), darkPlastic);
        cpChip.position.set(0.18, 0.16, 0.42);
        addCadEdges(cpChip);
        boardGroup.add(cpChip);

        const regChip = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.55), darkPlastic);
        regChip.position.set(-0.48, 0.18, 0.2);
        boardGroup.add(regChip);

        for (const bx of [-0.62, 0.62]) {
          const sw = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.36), metalMat);
          sw.position.set(bx, 0.18, bD * 0.34);
          boardGroup.add(sw);
        }

        const mUsb = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.32, 0.58), metalMat);
        mUsb.position.set(0, 0.25, bD * 0.46);
        addCadEdges(mUsb);
        boardGroup.add(mUsb);

        const pwrLed = new THREE.Mesh(
          new THREE.BoxGeometry(0.18, 0.1, 0.12),
          new THREE.MeshStandardMaterial({
            color: curSim.isRunning ? '#EF4444' : '#450A0A',
            emissive: curSim.isRunning ? '#EF4444' : '#000000',
            emissiveIntensity: curSim.isRunning ? 2.0 : 0,
          }),
        );
        pwrLed.position.set(-0.35, 0.14, bD * 0.22);
        boardGroup.add(pwrLed);
      } else if (curBoard.id === 'esp32-cam') {
        // ESP32-CAM: OV2640 optical lens barrel + Flash LED + MicroSD metal cage + RF shield
        const sdCage = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.22, 1.4), metalMat);
        sdCage.position.set(0, 0.2, -bD * 0.28);
        addCadEdges(sdCage);
        boardGroup.add(sdCage);

        const camBase = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.35, 1.15), darkPlastic);
        camBase.position.set(0, 0.28, 0.35);
        addCadEdges(camBase);
        boardGroup.add(camBase);

        const lensBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.56, 20), darkMetal);
        lensBarrel.position.set(0, 0.64, 0.35);
        lensBarrel.castShadow = !isSoftwareGl;
        boardGroup.add(lensBarrel);

        const glassLens = new THREE.Mesh(
          new THREE.CylinderGeometry(0.24, 0.24, 0.08, 18),
          new THREE.MeshStandardMaterial({ color: '#0EA5E9', metalness: 0.9, roughness: 0.1 }),
        );
        glassLens.position.set(0, 0.93, 0.35);
        boardGroup.add(glassLens);

        const flashOn = curSim.isRunning && (curHigh.includes('GPIO4') || curHigh.includes('D4'));
        const flashLed = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, 0.12, 0.32),
          new THREE.MeshStandardMaterial({
            color: flashOn ? '#FEF08A' : '#FDE047',
            emissive: flashOn ? '#FACC15' : '#000000',
            emissiveIntensity: flashOn ? 2.5 : 0,
          }),
        );
        flashLed.position.set(bW * 0.24, 0.16, -bD * 0.05);
        boardGroup.add(flashLed);
      } else if (
        curBoard.id === 'esp32-s3-ai' ||
        curBoard.id === 'esp32-c6-matter' ||
        curBoard.id === 'esp32-c3-mini'
      ) {
        const isC3 = curBoard.id === 'esp32-c3-mini';
        const isC6 = curBoard.id === 'esp32-c6-matter';
        // Ceramic / PCB Wi-Fi antenna bar
        const ant = new THREE.Mesh(
          new THREE.BoxGeometry(isC3 ? 0.8 : 1.35, 0.12, 0.35),
          new THREE.MeshStandardMaterial({ color: isC3 ? '#DC2626' : '#F59E0B', roughness: 0.3, metalness: 0.5 }),
        );
        ant.position.set(0, 0.14, -bD * 0.42);
        boardGroup.add(ant);

        const rfTex = createLabelTexture(
          isC3 ? 'ESP32-C3' : isC6 ? 'ESP32-C6' : 'ESP32-S3 AI',
          isC6 ? 'WiFi6/Matter' : isC3 ? 'RISC-V' : 'AI + WiFi',
          '#CBD5E1',
          '#0F172A',
        );
        disposableTextures.push(rfTex);
        const rfCan = new THREE.Mesh(
          new THREE.BoxGeometry(bW * 0.56, 0.32, isC3 ? 1.25 : 1.85),
          new THREE.MeshStandardMaterial({ map: rfTex, metalness: 0.78, roughness: 0.24, ...polyOpt }),
        );
        rfCan.position.set(0, 0.25, -bD * 0.18);
        rfCan.castShadow = !isSoftwareGl;
        addCadEdges(rfCan);
        boardGroup.add(rfCan);

        // Dual USB-C (S3 & C6) or Single USB-C (C3)
        const usbOffsets = isC3 ? [0] : [-0.46, 0.46];
        for (const ux of usbOffsets) {
          const usbc = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.24, 0.55), metalMat);
          usbc.position.set(ux, 0.22, bD * 0.46);
          addCadEdges(usbc);
          boardGroup.add(usbc);
        }

        // Addressable RGB WS2812 LED
        const rgbLed = new THREE.Mesh(
          new THREE.BoxGeometry(0.28, 0.12, 0.28),
          new THREE.MeshStandardMaterial({
            color: curSim.isRunning ? '#38BDF8' : '#334155',
            emissive: curSim.isRunning ? '#0EA5E9' : '#000000',
            emissiveIntensity: curSim.isRunning ? 2.2 : 0,
          }),
        );
        rgbLed.position.set(0, 0.15, bD * 0.2);
        boardGroup.add(rgbLed);
      } else if (curBoard.id === 'jetson-orin-nano') {
        // NVIDIA Jetson Orin Nano: large black finned aluminum AI heatsink + dual CSI + USB3 cages
        const heatsinkBase = new THREE.Mesh(new THREE.BoxGeometry(bW * 0.62, 0.58, bD * 0.5), darkPlastic);
        heatsinkBase.position.set(0, 0.38, -0.2);
        heatsinkBase.castShadow = !isSoftwareGl;
        addCadEdges(heatsinkBase);
        boardGroup.add(heatsinkBase);

        for (let fi = 0; fi < 7; fi++) {
          const fin = new THREE.Mesh(new THREE.BoxGeometry(bW * 0.6, 0.22, 0.08), darkMetal);
          fin.position.set(0, 0.72, -0.2 - bD * 0.2 + fi * 0.32);
          boardGroup.add(fin);
        }

        for (const ux of [-1.1, 0.0, 1.1]) {
          const cage = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.85, 0.95), metalMat);
          cage.position.set(ux, 0.52, -bD * 0.42);
          addCadEdges(cage);
          boardGroup.add(cage);
        }
      } else if (curBoard.id === 'raspberry-pi-4') {
        for (const [px, pw, col] of [
          [-1.35, 1.12, '#CBD5E1'],
          [-0.02, 0.92, '#2563EB'],
          [1.18, 0.92, '#1E293B'],
        ] as const) {
          const cage = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.95, 1.05), metalMat);
          cage.position.set(px, 0.56, -bD * 0.42);
          cage.castShadow = !isSoftwareGl;
          addCadEdges(cage);
          boardGroup.add(cage);
          const tab = new THREE.Mesh(
            new THREE.BoxGeometry(pw * 0.72, 0.18, 0.08),
            new THREE.MeshStandardMaterial({ color: col }),
          );
          tab.position.set(px, 0.58, -bD * 0.42 - 0.55);
          boardGroup.add(tab);
        }

        const socTex = createLabelTexture('BCM2711', 'ARM QUAD', '#CBD5E1', '#0F172A');
        disposableTextures.push(socTex);
        const soc = new THREE.Mesh(
          new THREE.BoxGeometry(1.38, 0.24, 1.38),
          new THREE.MeshStandardMaterial({ map: socTex, metalness: 0.75, roughness: 0.25, ...polyOpt }),
        );
        soc.position.set(0, 0.21, -0.35);
        addCadEdges(soc);
        boardGroup.add(soc);

        const ram = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.16, 0.72), darkPlastic);
        ram.position.set(0, 0.17, 0.98);
        addCadEdges(ram);
        boardGroup.add(ram);
      } else if (curBoard.category === 'motherboard') {
        const isGaming = curBoard.id === 'gaming-atx-mobo';
        const vrm = new THREE.Mesh(
          new THREE.BoxGeometry(2.2, 0.56, 0.48),
          isGaming ? darkMetal : metalMat,
        );
        vrm.position.set(0, 0.36, -bD * 0.37);
        addCadEdges(vrm);
        boardGroup.add(vrm);

        if (isGaming) {
          const ioShroud = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.65, 2.2), darkPlastic);
          ioShroud.position.set(-bW * 0.34, 0.41, -bD * 0.18);
          addCadEdges(ioShroud);
          boardGroup.add(ioShroud);
        }

        const cpuSocket = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.24, 1.75), metalMat);
        cpuSocket.position.set(0, 0.21, -bD * 0.16);
        addCadEdges(cpuSocket);
        boardGroup.add(cpuSocket);

        const cpuLid = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.12, 1.15), darkMetal);
        cpuLid.position.set(0, 0.38, -bD * 0.16);
        boardGroup.add(cpuLid);

        for (let d = 0; d < 4; d++) {
          const slot = new THREE.Mesh(
            new THREE.BoxGeometry(0.24, 0.34, 1.65),
            d % 2 === 0
              ? new THREE.MeshStandardMaterial({ color: isGaming ? '#38BDF8' : '#0284C7', roughness: 0.4, ...polyOpt })
              : darkPlastic,
          );
          slot.position.set(-0.9 + d * 0.6, 0.26, 0.72);
          boardGroup.add(slot);
        }

        const pcie = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.32, 0.36), metalMat);
        pcie.position.set(0, 0.25, 1.95);
        addCadEdges(pcie);
        boardGroup.add(pcie);

        if (isGaming) {
          const pcie2 = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.3, 0.34), metalMat);
          pcie2.position.set(0, 0.24, 2.55);
          addCadEdges(pcie2);
          boardGroup.add(pcie2);
        }

        const cmos = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.16, 18), metalMat);
        cmos.position.set(-0.8, 0.17, isGaming ? 3.05 : 2.55);
        boardGroup.add(cmos);
      } else {
        const usbMesh = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.32, 0.58), metalMat);
        usbMesh.position.set(0, 0.25, -bD * 0.46);
        addCadEdges(usbMesh);
        boardGroup.add(usbMesh);

        const boardTex = createLabelTexture(curBoard.shortName, curBoard.voltage.split('·')[0].trim(), '#0F172A');
        disposableTextures.push(boardTex);
        const mcuMesh = new THREE.Mesh(
          new THREE.BoxGeometry(bW * 0.52, 0.2, bW * 0.52),
          new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.4, metalness: 0.2, ...polyOpt }),
        );
        mcuMesh.position.set(0, 0.19, -0.1);
        if (curBoard.id === 'arduino-nano' || curBoard.id === 'stm32-bluepill') {
          mcuMesh.rotation.y = Math.PI / 4;
        }
        addCadEdges(mcuMesh);
        boardGroup.add(mcuMesh);
      }

      circuitGroup.add(boardGroup);
      addCallout(curBoard.shortName, new THREE.Vector3(bCenter.x, 1.55, bCenter.z - bD * 0.48), '#0284C7');

      for (const pin of curBoard.pins) {
        const wp = toWorld(BOARD_X + pin.x, BOARD_Y + pin.y, 0.35);
        pinWorldMap.set(`board:${pin.id}`, new THREE.Vector3(wp.x, 0.53, wp.z));

        const isHigh = curSim.isRunning && (curHigh.includes(pin.id) || pin.role === 'power');
        const pinMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(0.055, 0.055, 0.28, 8),
          isHigh
            ? new THREE.MeshStandardMaterial({
                color: '#FBBF24',
                emissive: '#F59E0B',
                emissiveIntensity: 0.9,
                metalness: 0.75,
                roughness: 0.2,
              })
            : goldMat,
        );
        pinMesh.position.copy(wp);
        circuitGroup.add(pinMesh);
      }

      // 1B. REALISTIC WHITE MINI PROTOTYPING BREADBOARD UNDER PARTS
      let breadboardFrontZ = 2.6;
      if (curComps.length > 0) {
        const xs = curComps.map((c) => c.x + getComponentSpec(c.typeId).width / 2);
        const ys = curComps.map((c) => c.y + getComponentSpec(c.typeId).height / 2);
        const minX = Math.min(...xs);
        const maxX = Math.max(...xs);
        const minY = Math.min(...ys);
        const maxY = Math.max(...ys);

        const bbW = Math.min(10.8, Math.max(4.6, (maxX - minX + 170) * SCALE));
        const bbD = Math.min(8.4, Math.max(3.8, (maxY - minY + 150) * SCALE));
        const bbCenter = toWorld((minX + maxX) / 2, (minY + maxY) / 2, 0.085);
        const minClearX = bCenter.x + bW / 2 + bbW / 2 + 0.65;
        if (bbCenter.x < minClearX) {
          bbCenter.x = minClearX;
        }
        breadboardFrontZ = bbCenter.z + bbD / 2;

        const bbTex = createBreadboardTexture();
        disposableTextures.push(bbTex);
        const bbSideMat = new THREE.MeshStandardMaterial({ color: '#DDE3EC', roughness: 0.48, metalness: 0.04, ...polyOpt });
        const bbTopMat = new THREE.MeshStandardMaterial({ map: bbTex, roughness: 0.44, metalness: 0.03, ...polyOpt });
        const bbMesh = new THREE.Mesh(new THREE.BoxGeometry(bbW, 0.22, bbD), [
          bbSideMat,
          bbSideMat,
          bbTopMat,
          bbSideMat,
          bbSideMat,
          bbSideMat,
        ]);
        bbMesh.position.set(bbCenter.x, 0.11, bbCenter.z);
        bbMesh.receiveShadow = !isSoftwareGl;
        bbMesh.castShadow = !isSoftwareGl;
        circuitGroup.add(bbMesh);

        // Subtle recessed center ravine channel trim
        const ravineBar = new THREE.Mesh(
          new THREE.BoxGeometry(bbW * 0.94, 0.015, 0.28),
          new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.65 }),
        );
        ravineBar.position.set(bbCenter.x, 0.215, bbCenter.z);
        circuitGroup.add(ravineBar);
      }

      // 2. BUILD ULTRA-REALISTIC 3D COMPOSITE COMPONENTS
      for (const comp of curComps) {
        const spec = getComponentSpec(comp.typeId);
        const st = curSim.componentStates[comp.instanceId];
        const isActive = Boolean(st?.active);
        const cW = Math.max(1.2, spec.width * SCALE);
        const cD = Math.max(1.0, spec.height * SCALE);
        const center = toWorld(comp.x + spec.width / 2, comp.y + spec.height / 2, 0.17);

        const group = new THREE.Group();
        group.position.copy(center);
        const rotDeg = normalizeRotation(comp.rotation);
        group.rotation.y = -((rotDeg * Math.PI) / 180);

        for (const p of spec.pins) {
          const rotPin = getRotatedPinOffset(p.x, p.y, spec.width, spec.height, rotDeg);
          const pw = toWorld(comp.x + rotPin.x, comp.y + rotPin.y, 0.45);
          pinWorldMap.set(`${comp.instanceId}:${p.id}`, pw);
          const unrotPw = toWorld(comp.x + p.x, comp.y + p.y, 0.45);
          const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 8), goldMat);
          stud.position.set(unrotPw.x - center.x, 0.15, unrotPw.z - center.z);
          group.add(stud);
        }

        if (comp.typeId === 'bldc-motor') {
          const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.82, 0.16, 18), darkPlastic);
          mount.position.y = 0.09;
          group.add(mount);

          const bellMat = new THREE.MeshStandardMaterial({ color: '#DC2626', metalness: 0.78, roughness: 0.25, ...polyOpt });
          const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.62, 20), bellMat);
          bell.position.y = 0.48;
          bell.castShadow = !isSoftwareGl;
          group.add(bell);

          const rotorGroup = new THREE.Group();
          rotorGroup.position.y = 0.85;
          const hub = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.28, 12), metalMat);
          hub.position.y = 0.12;
          rotorGroup.add(hub);

          const bladeMat = new THREE.MeshStandardMaterial({
            color: isActive ? '#0EA5E9' : '#1E293B',
            roughness: 0.35,
            metalness: 0.2,
          });
          const blade1 = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.05, 0.28), bladeMat);
          const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 2.35), bladeMat);
          blade1.castShadow = !isSoftwareGl;
          blade2.castShadow = !isSoftwareGl;
          rotorGroup.add(blade1, blade2);
          group.add(rotorGroup);
          if (isActive) rotors.push({ obj: rotorGroup, axis: 'y', speed: 15 });
        } else if (comp.typeId === 'cooling-fan') {
          const frame = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.42, 1.75), darkPlastic);
          frame.position.y = 0.22;
          frame.castShadow = !isSoftwareGl;
          addCadEdges(frame);
          group.add(frame);

          const ring = new THREE.Mesh(
            new THREE.TorusGeometry(0.74, 0.09, 10, 24),
            new THREE.MeshStandardMaterial({
              color: isActive ? '#38BDF8' : '#475569',
              emissive: isActive ? '#0284C7' : '#000000',
              emissiveIntensity: isActive ? 0.6 : 0,
            }),
          );
          ring.rotation.x = Math.PI / 2;
          ring.position.y = 0.46;
          group.add(ring);

          const impeller = new THREE.Group();
          impeller.position.y = 0.36;
          impeller.add(new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.22, 16), metalMat));
          const bladeMat = new THREE.MeshStandardMaterial({ color: isActive ? '#38BDF8' : '#64748B', roughness: 0.35 });
          for (let i = 0; i < 5; i++) {
            const b = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.62), bladeMat);
            const a = (i / 5) * Math.PI * 2;
            b.position.set(Math.sin(a) * 0.4, 0, Math.cos(a) * 0.4);
            b.rotation.y = a;
            b.rotation.z = 0.35;
            impeller.add(b);
          }
          group.add(impeller);
          if (isActive) rotors.push({ obj: impeller, axis: 'y', speed: 11 });
        } else if (comp.typeId === 'tt-gear-motor') {
          const gearMat = new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.38, ...polyOpt });
          const gearbox = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.56, 0.72), gearMat);
          gearbox.position.set(-0.35, 0.34, 0);
          gearbox.castShadow = !isSoftwareGl;
          addCadEdges(gearbox);
          group.add(gearbox);

          const wheelGroup = new THREE.Group();
          wheelGroup.position.set(0.65, 0.58, 0);
          const tire = new THREE.Mesh(
            new THREE.CylinderGeometry(0.58, 0.58, 0.36, 22),
            new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.85 }),
          );
          tire.rotation.z = Math.PI / 2;
          tire.castShadow = !isSoftwareGl;
          const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.4, 14), gearMat);
          rim.rotation.z = Math.PI / 2;
          const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.43, 0.64, 0.1), darkPlastic);
          wheelGroup.add(tire, rim, spoke);
          group.add(wheelGroup);
          if (isActive) rotors.push({ obj: wheelGroup, axis: 'x', speed: 8.5 });
        } else if (comp.typeId === 'dc-motor') {
          const can = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.78, 20), metalMat);
          can.position.y = 0.42;
          can.castShadow = !isSoftwareGl;
          group.add(can);
          const rotor = new THREE.Group();
          rotor.position.y = 0.88;
          rotor.add(
            new THREE.Mesh(
              new THREE.BoxGeometry(1.45, 0.08, 0.24),
              new THREE.MeshStandardMaterial({ color: isActive ? '#0284C7' : '#64748B', roughness: 0.35 }),
            ),
          );
          group.add(rotor);
          if (isActive) rotors.push({ obj: rotor, axis: 'y', speed: 12 });
        } else if (comp.typeId === 'servo') {
          const body = new THREE.Mesh(
            new THREE.BoxGeometry(1.5, 0.78, 0.85),
            new THREE.MeshStandardMaterial({ color: '#0284C7', roughness: 0.38, ...polyOpt }),
          );
          body.position.y = 0.41;
          body.castShadow = !isSoftwareGl;
          addCadEdges(body);
          group.add(body);
          const angleDeg = st?.outputValue ?? 45;
          const horn = new THREE.Group();
          horn.position.set(0.35, 0.87, 0);
          horn.rotation.y = -((angleDeg - 90) * Math.PI) / 180;
          const arm = new THREE.Mesh(
            new THREE.BoxGeometry(0.95, 0.1, 0.24),
            new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.3, ...polyOpt }),
          );
          arm.position.x = 0.34;
          addCadEdges(arm);
          horn.add(arm);
          group.add(horn);
        } else if (comp.typeId.startsWith('led-')) {
          const ledCol = spec.color ?? '#EF4444';
          // Bent silver anode/cathode leads seated into breadboard sockets
          for (const lx of [-0.18, 0.18]) {
            const lead = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.34, 8), metalMat);
            lead.position.set(lx, 0.17, 0);
            group.add(lead);
          }

          // Internal metallic reflector anvil & post visible inside translucent epoxy
          const anvil = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.22, 0.04), metalMat);
          anvil.position.set(-0.07, 0.44, 0);
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.04), metalMat);
          post.position.set(0.08, 0.45, 0);
          group.add(anvil, post);

          // Authentic 5mm LatheGeometry epoxy lens with flared base flange + hemispherical dome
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
          const domeMat = new THREE.MeshStandardMaterial({
            color: ledCol,
            emissive: isActive ? ledCol : '#2A080C',
            emissiveIntensity: isActive ? 2.2 : 0.14,
            roughness: 0.11,
            metalness: 0.06,
            transparent: true,
            opacity: isActive ? 0.94 : 0.76,
          });
          const ledLens = new THREE.Mesh(new THREE.LatheGeometry(ledProfile, 22), domeMat);
          ledLens.position.y = 0.28;
          ledLens.castShadow = !isSoftwareGl;
          group.add(ledLens);

          if (isActive) {
            const halo = new THREE.Mesh(
              new THREE.SphereGeometry(0.66, 16, 14),
              new THREE.MeshBasicMaterial({ color: ledCol, transparent: true, opacity: 0.24, depthWrite: false }),
            );
            halo.position.y = 0.62;
            group.add(halo);
          }
        } else if (comp.typeId === 'button') {
          const pressed = comp.controlValue > 0;
          const base = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.26, 1.18), darkPlastic);
          base.position.y = 0.15;
          addCadEdges(base);
          group.add(base);

          const plate = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.08, 1.12), metalMat);
          plate.position.y = 0.33;
          addCadEdges(plate);
          group.add(plate);

          const plunger = new THREE.Mesh(
            new THREE.CylinderGeometry(0.36, 0.38, pressed ? 0.16 : 0.34, 18),
            new THREE.MeshStandardMaterial({
              color: pressed ? '#10B981' : '#EF4444',
              roughness: 0.3,
            }),
          );
          plunger.position.y = pressed ? 0.44 : 0.54;
          group.add(plunger);
        } else if (comp.typeId === 'ultrasonic') {
          const usPcbTex = createUltrasonicPcbTexture();
          const usMeshTex = createTransducerMeshTexture();
          disposableTextures.push(usPcbTex, usMeshTex);

          const usSideMat = new THREE.MeshStandardMaterial({ color: '#1E3A8A', roughness: 0.48, ...polyOpt });
          const usFrontMat = new THREE.MeshStandardMaterial({ map: usPcbTex, roughness: 0.38, metalness: 0.1, ...polyOpt });
          const pcb = new THREE.Mesh(new THREE.BoxGeometry(2.65, 1.04, 0.16), [
            usSideMat,
            usSideMat,
            usSideMat,
            usSideMat,
            usFrontMat,
            usSideMat,
          ]);
          pcb.position.set(0, 0.62, -0.14);
          pcb.castShadow = !isSoftwareGl;
          group.add(pcb);

          // Oval metallic 4.000 MHz quartz crystal oscillator between transducers
          const xtal = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.44, 14), brushedAlumMat);
          xtal.rotation.z = Math.PI / 2;
          xtal.position.set(0, 0.96, 0.04);
          group.add(xtal);

          // Dual brushed-aluminum ultrasonic transducer barrels with metallic honeycomb grille
          const grilleMat = new THREE.MeshStandardMaterial({
            map: usMeshTex,
            metalness: 0.55,
            roughness: 0.38,
          });
          for (const sx of [-0.7, 0.7]) {
            const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.42, 0.54, 24), brushedAlumMat);
            barrel.rotation.x = Math.PI / 2;
            barrel.position.set(sx, 0.58, 0.21);
            barrel.castShadow = !isSoftwareGl;
            group.add(barrel);

            const lipRing = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.032, 10, 24), metalMat);
            lipRing.position.set(sx, 0.58, 0.48);
            group.add(lipRing);

            const meshDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.04, 22), grilleMat);
            meshDisc.rotation.x = Math.PI / 2;
            meshDisc.position.set(sx, 0.58, 0.465);
            group.add(meshDisc);

            const acousticCore = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), darkMetal);
            acousticCore.rotation.x = Math.PI / 2;
            acousticCore.position.set(sx, 0.58, 0.465);
            group.add(acousticCore);
          }

          // Interactive 3D Red Obstacle Car placed cleanly off the front edge of the breadboard!
          const distCm = Math.max(5, Math.min(100, comp.controlValue));
          const targetWorldZ = Math.max(center.z + 2.35, breadboardFrontZ + 1.25) + (distCm / 100) * 1.45;
          const carOffsetZ = targetWorldZ - center.z;
          const carGroup = new THREE.Group();
          carGroup.position.set(0, -0.15, carOffsetZ);

          const carBodyMat = new THREE.MeshStandardMaterial({
            color: '#DC2626',
            roughness: 0.28,
            metalness: 0.22,
            ...polyOpt,
          });
          const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.36, 1.88), carBodyMat);
          chassis.position.y = 0.32;
          chassis.castShadow = !isSoftwareGl;
          carGroup.add(chassis);

          const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.34, 0.96), carBodyMat);
          cabin.position.set(0, 0.66, -0.05);
          carGroup.add(cabin);

          const glassMat = new THREE.MeshStandardMaterial({ color: '#BAE6FD', roughness: 0.12, metalness: 0.45 });
          const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.22, 0.05), glassMat);
          frontGlass.position.set(0, 0.66, -0.54);
          const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.22, 0.05), glassMat);
          rearGlass.position.set(0, 0.66, 0.44);
          carGroup.add(frontGlass, rearGlass);

          for (const wx of [-0.58, 0.58]) {
            for (const wz of [-0.54, 0.54]) {
              const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.16, 16), darkPlastic);
              wheel.rotation.z = Math.PI / 2;
              wheel.position.set(wx, 0.22, wz);
              carGroup.add(wheel);
              const hubcap = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.17, 12), brushedAlumMat);
              hubcap.rotation.z = Math.PI / 2;
              hubcap.position.set(wx, 0.22, wz);
              carGroup.add(hubcap);
            }
          }
          group.add(carGroup);

          // Acoustic wave arcs placed cleanly PAST the front edge of the breadboard so they NEVER clip resistors!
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
            const tab = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.95, 0.1), metalMat);
            tab.position.set(0, 0.72, -0.22);
            addCadEdges(tab);
            const resin = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.68, 0.34), darkPlastic);
            resin.position.set(0, 0.48, 0.02);
            resin.castShadow = !isSoftwareGl;
            addCadEdges(resin);
            group.add(tab, resin);
          } else {
            const cyl = new THREE.Mesh(
              new THREE.CylinderGeometry(0.38, 0.38, 0.65, 16, 1, false, 0, Math.PI * 1.4),
              new THREE.MeshStandardMaterial({
                color:
                  comp.typeId === 'transistor-pnp'
                    ? '#312E81'
                    : comp.typeId === 'transistor-jfet'
                      ? '#065F46'
                      : '#1E293B',
                roughness: 0.45,
              }),
            );
            cyl.position.y = 0.48;
            cyl.castShadow = !isSoftwareGl;
            group.add(cyl);
          }
          if (isActive) {
            const indicator = new THREE.Mesh(
              new THREE.TorusGeometry(0.52, 0.045, 8, 20),
              new THREE.MeshStandardMaterial({ color: '#10B981', emissive: '#10B981', emissiveIntensity: 1.5 }),
            );
            indicator.rotation.x = Math.PI / 2;
            indicator.position.y = 0.09;
            group.add(indicator);
          }
        } else if (comp.typeId.startsWith('battery-') || comp.typeId === 'solar-panel') {
          if (comp.typeId === 'battery-liion') {
            const cell = new THREE.Mesh(
              new THREE.CylinderGeometry(0.36, 0.36, 1.85, 20),
              new THREE.MeshStandardMaterial({ color: '#2563EB', roughness: 0.32, metalness: 0.25 }),
            );
            cell.rotation.z = Math.PI / 2;
            cell.position.y = 0.38;
            cell.castShadow = !isSoftwareGl;
            group.add(cell);
          } else if (comp.typeId === 'solar-panel') {
            const panel = new THREE.Mesh(
              new THREE.BoxGeometry(2.1, 0.14, 1.4),
              new THREE.MeshStandardMaterial({ color: '#0C4A6E', roughness: 0.22, metalness: 0.5, ...polyOpt }),
            );
            panel.position.y = 0.34;
            panel.rotation.x = 0.2;
            panel.castShadow = !isSoftwareGl;
            addCadEdges(panel);
            group.add(panel);
          } else {
            const tex = createLabelTexture(
              spec.shortName,
              st?.displayText ?? `${spec.voltageOut ?? 9}V DC`,
              comp.typeId === 'battery-lipo-3s' ? '#1E293B' : '#0F172A',
              '#FACC15',
            );
            disposableTextures.push(tex);
            const pack = new THREE.Mesh(
              new THREE.BoxGeometry(cW * 0.82, 0.72, cD * 0.76),
              new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42, ...polyOpt }),
            );
            pack.position.y = 0.39;
            pack.castShadow = !isSoftwareGl;
            addCadEdges(pack);
            group.add(pack);
          }
        } else if (comp.typeId.startsWith('resistor-') || comp.typeId === 'diode') {
          const isDiode = comp.typeId === 'diode';
          // Continuous tinned-copper axial lead bent cleanly at 90° down into breadboard tie-points
          const leadSpan = Math.max(0.82, cW * 0.42);
          const leadPts = [
            new THREE.Vector3(-leadSpan, 0.04, 0),
            new THREE.Vector3(-leadSpan, 0.34, 0),
            new THREE.Vector3(leadSpan, 0.34, 0),
            new THREE.Vector3(leadSpan, 0.04, 0),
          ];
          const leadCurve = new THREE.CatmullRomCurve3(leadPts, false, 'catmullrom', 0.14);
          const leadMesh = new THREE.Mesh(new THREE.TubeGeometry(leadCurve, 22, 0.032, 8, false), metalMat);
          group.add(leadMesh);

          if (isDiode) {
            const diodeBody = new THREE.Mesh(
              new THREE.CylinderGeometry(0.18, 0.18, 0.96, 18),
              new THREE.MeshStandardMaterial({ color: '#141923', roughness: 0.36, metalness: 0.08 }),
            );
            diodeBody.rotation.z = Math.PI / 2;
            diodeBody.position.y = 0.34;
            diodeBody.castShadow = !isSoftwareGl;
            group.add(diodeBody);

            const cathodeBand = new THREE.Mesh(
              new THREE.CylinderGeometry(0.184, 0.184, 0.16, 18),
              metalMat,
            );
            cathodeBand.rotation.z = Math.PI / 2;
            cathodeBand.position.set(0.28, 0.34, 0);
            group.add(cathodeBand);
          } else {
            // Contoured axial carbon-film resistor peanut body (LatheGeometry)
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
              new THREE.MeshStandardMaterial({
                color: '#DFBE86',
                roughness: 0.34,
                metalness: 0.04,
              }),
            );
            resBody.rotation.z = Math.PI / 2;
            resBody.position.y = 0.34;
            resBody.castShadow = !isSoftwareGl;
            group.add(resBody);

            // Accurate glossy EIA 4-band color rings (220Ω = Red-Red-Brown-Gold, 1kΩ = Brn-Blk-Red-Gold, 10kΩ = Brn-Blk-Org-Gold)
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
                new THREE.MeshStandardMaterial({
                  color: col,
                  roughness: isGold ? 0.22 : 0.28,
                  metalness: isGold ? 0.85 : 0.08,
                }),
              );
              band.rotation.z = Math.PI / 2;
              band.position.set(bandPositions[bIdx], 0.34, 0);
              group.add(band);
            });
          }
        } else if (comp.typeId === 'buzzer') {
          // Authentic round matte-black cylindrical Piezo Buzzer with recessed brass diaphragm!
          const buzBody = new THREE.Mesh(
            new THREE.CylinderGeometry(0.68, 0.7, 0.62, 28),
            new THREE.MeshStandardMaterial({ color: '#141922', roughness: 0.42, metalness: 0.08, ...polyOpt }),
          );
          buzBody.position.y = 0.38;
          buzBody.castShadow = !isSoftwareGl;
          group.add(buzBody);

          // Chamfered upper acoustic rim ring
          const topRim = new THREE.Mesh(
            new THREE.TorusGeometry(0.65, 0.045, 10, 28),
            new THREE.MeshStandardMaterial({ color: '#242C3A', roughness: 0.36, metalness: 0.12 }),
          );
          topRim.rotation.x = Math.PI / 2;
          topRim.position.y = 0.68;
          group.add(topRim);

          // Recessed black central acoustic aperture + inner golden brass piezo disc
          const soundHole = new THREE.Mesh(
            new THREE.CylinderGeometry(0.22, 0.22, 0.06, 20),
            new THREE.MeshStandardMaterial({ color: '#05070B', roughness: 0.8 }),
          );
          soundHole.position.y = 0.675;
          group.add(soundHole);

          const brassDisc = new THREE.Mesh(
            new THREE.CylinderGeometry(0.14, 0.14, 0.04, 18),
            goldMat,
          );
          brassDisc.position.y = 0.69;
          group.add(brassDisc);

          // Embossed white '+' polarity marker near anode side
          const plusMat = new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.4 });
          const plusH = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, 0.04), plusMat);
          plusH.position.set(-0.36, 0.7, -0.18);
          const plusV = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.02, 0.18), plusMat);
          plusV.position.set(-0.36, 0.7, -0.18);
          group.add(plusH, plusV);

          // Active acoustic pulse rings hovering above soundhole when sounding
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
          const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.42, 16), metalMat);
          base.position.y = 0.24;
          group.add(base);
          const bulbMat = new THREE.MeshStandardMaterial({
            color: isActive ? '#FEF08A' : '#E2E8F0',
            emissive: isActive ? '#FACC15' : '#000000',
            emissiveIntensity: isActive ? 2.2 : 0,
            roughness: 0.2,
            transparent: true,
            opacity: 0.92,
          });
          const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.56, 20, 16), bulbMat);
          bulb.position.y = 0.88;
          group.add(bulb);
          if (isActive) {
            const halo = new THREE.Mesh(
              new THREE.SphereGeometry(0.84, 16, 12),
              new THREE.MeshBasicMaterial({ color: '#FDE047', transparent: true, opacity: 0.24, depthWrite: false }),
            );
            halo.position.y = 0.88;
            group.add(halo);
          }
        } else if (comp.typeId === 'lcd-16x2') {
          const tex = createLabelTexture(
            st?.displayText ?? '16x2 LCD',
            isActive ? 'I2C LIVE' : 'STANDBY',
            isActive ? '#84CC16' : '#3F6212',
            '#0F172A',
          );
          disposableTextures.push(tex);
          const pcb = new THREE.Mesh(
            new THREE.BoxGeometry(cW * 0.9, 0.22, cD * 0.78),
            new THREE.MeshStandardMaterial({ color: '#166534', roughness: 0.48, ...polyOpt }),
          );
          pcb.position.y = 0.16;
          addCadEdges(pcb);
          group.add(pcb);
          const screen = new THREE.Mesh(
            new THREE.BoxGeometry(cW * 0.78, 0.24, cD * 0.56),
            new THREE.MeshStandardMaterial({ map: tex, roughness: 0.3, ...polyOpt }),
          );
          screen.position.y = 0.36;
          addCadEdges(screen);
          group.add(screen);
        } else if (comp.typeId === 'seven-segment') {
          const tex = createLabelTexture(
            isActive ? (st?.displayText ?? '8') : '-',
            '7-SEG',
            '#090D16',
            isActive ? '#EF4444' : '#475569',
          );
          disposableTextures.push(tex);
          const segBox = new THREE.Mesh(
            new THREE.BoxGeometry(1.15, 0.48, 1.45),
            new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35, ...polyOpt }),
          );
          segBox.position.y = 0.28;
          addCadEdges(segBox);
          group.add(segBox);
        } else if (comp.typeId === 'breadboard-rail') {
          const rail = new THREE.Mesh(
            new THREE.BoxGeometry(cW * 0.9, 0.22, 0.72),
            new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.5, ...polyOpt }),
          );
          rail.position.y = 0.15;
          addCadEdges(rail);
          group.add(rail);
          const stripe = new THREE.Mesh(
            new THREE.BoxGeometry(cW * 0.82, 0.04, 0.1),
            new THREE.MeshStandardMaterial({ color: st?.displayText === '+V BUS' ? '#EF4444' : '#0284C7' }),
          );
          stripe.position.set(0, 0.275, -0.18);
          group.add(stripe);
        } else {
          const modColor =
            comp.typeId === 'l298n-driver'
              ? '#B91C1C'
              : comp.typeId === 'esc-30a'
                ? '#B45309'
                : comp.typeId === 'mpu6050' || comp.typeId === 'oled'
                  ? '#1D4ED8'
                  : comp.typeId === 'rf-receiver' || comp.typeId === 'ir-remote'
                    ? '#0F766E'
                    : comp.typeId === 'dht11'
                      ? '#0284C7'
                      : '#1E293B';

          const tex = createLabelTexture(
            spec.shortName,
            st?.displayText ?? (isActive ? 'ACTIVE' : 'READY'),
            modColor,
            '#F8FAFC',
          );
          disposableTextures.push(tex);
          const moduleBox = new THREE.Mesh(
            new THREE.BoxGeometry(cW * 0.85, 0.48, cD * 0.74),
            new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42, ...polyOpt }),
          );
          moduleBox.position.y = 0.27;
          moduleBox.castShadow = !isSoftwareGl;
          addCadEdges(moduleBox);
          group.add(moduleBox);

          if (comp.typeId === 'l298n-driver') {
            for (let f = -2; f <= 2; f++) {
              const fin = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.55, 0.82), metalMat);
              fin.position.set(f * 0.22, 0.78, -0.15);
              addCadEdges(fin);
              group.add(fin);
            }
          }
        }

        circuitGroup.add(group);
        addCallout(
          comp.typeId === 'ultrasonic' ? 'HC-SR04' : spec.shortName,
          new THREE.Vector3(center.x, 1.38, center.z - 0.35),
          isActive ? '#10B981' : '#334155',
        );
      }

      // 3. 3D ELEVATED JUMPER WIRES + BLACK DUPONT CRIMP HOUSINGS
      for (let i = 0; i < curWires.length; i++) {
        const w = curWires[i];
        const a = pinWorldMap.get(`${w.from.nodeId}:${w.from.pinId}`);
        const b = pinWorldMap.get(`${w.to.nodeId}:${w.to.pinId}`);
        if (!a || !b) continue;

        for (const endPt of [a, b]) {
          // Glossy black DuPont female/male square crimp boot + metallic pin collar
          const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.36, 0.15), blackHeaderMat);
          sleeve.position.set(endPt.x, endPt.y + 0.08, endPt.z);
          sleeve.castShadow = !isSoftwareGl;
          circuitGroup.add(sleeve);

          const bootCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.068, 0.08, 10), darkMetal);
          bootCollar.position.set(endPt.x, endPt.y + 0.27, endPt.z);
          circuitGroup.add(bootCollar);
        }

        const start = new THREE.Vector3(a.x, a.y + 0.27, a.z);
        const end = new THREE.Vector3(b.x, b.y + 0.27, b.z);
        const dist = start.distanceTo(end);
        const archHeight = Math.min(2.6, Math.max(0.65, dist * 0.24)) * curArch + (i % 3) * 0.18;
        const p1 = start.clone().lerp(end, 0.25);
        p1.y = Math.max(start.y, end.y) + archHeight;
        const p2 = start.clone().lerp(end, 0.75);
        p2.y = Math.max(start.y, end.y) + archHeight;

        const curve = new THREE.CatmullRomCurve3([start, p1, p2, end]);
        const tubeGeo = new THREE.TubeGeometry(curve, 28, 0.052, 10, false);
        const isEnergized = curSim.isRunning && curSim.activeWireIds.includes(w.id);
        const tubeMat = new THREE.MeshStandardMaterial({
          color: w.color,
          roughness: 0.3,
          metalness: 0.08,
          emissive: isEnergized ? w.color : '#000000',
          emissiveIntensity: isEnergized ? 0.34 : 0,
        });
        const tube = new THREE.Mesh(tubeGeo, tubeMat);
        tube.castShadow = !isSoftwareGl;
        circuitGroup.add(tube);

        if (isEnergized) {
          const bead = new THREE.Mesh(
            new THREE.SphereGeometry(0.095, 10, 10),
            new THREE.MeshBasicMaterial({ color: '#FFFFFF' }),
          );
          bead.position.copy(start);
          circuitGroup.add(bead);
          pulseBeads.push({
            mesh: bead,
            curve,
            offset: (i * 0.17) % 1,
            speed: 0.55,
          });
        }
      }

      // Bake static shadow map ONCE per circuit change & render rebuilt hardware immediately
      if (renderer.shadowMap.enabled) {
        renderer.shadowMap.needsUpdate = true;
      }
      drawFrameNow();
      if (curSim.isRunning && (rotors.length > 0 || pulseBeads.length > 0)) {
        wakeLoop(4);
      }
    };

    const exportRenderPng = () => {
      if (disposed) return;
      if (renderer.shadowMap.enabled) {
        renderer.shadowMap.needsUpdate = true;
      }
      renderer.render(scene, camera);
      try {
        const dataUrl = canvas.toDataURL('image/png');
        const curBoard = sceneDataRef.current.board;
        setRenderCapture({
          dataUrl,
          filename: `${curBoard.id}-circuit-3d-render.png`,
          title: `${curBoard.name} — 3D Circuit Workbench Render`,
          width: canvas.width,
          height: canvas.height,
        });
      } catch {
        // ignore if canvas readback restricted
      }
    };

    rebuildSceneRef.current = rebuildCircuit;
    applyPresetRef.current = applyPreset;
    nudgeZoomRef.current = nudgeZoom;
    nudgeRotateRef.current = nudgeRotate;
    exportRenderRef.current = exportRenderPng;

    const onResize = () => {
      if (!container || disposed) return;
      const w = Math.max(200, Math.round(container.clientWidth));
      const h = Math.max(200, Math.round(container.clientHeight));
      // Ignore duplicate/sub-pixel ResizeObserver fires to prevent WebGL buffer-clear flicker!
      if (w === lastW && h === lastH) return;
      lastW = w;
      lastH = h;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      drawFrameNow();
    };
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);

    rebuildCircuit();

    return () => {
      disposed = true;
      (window as unknown as { __CIRCUIT3D_READY__?: boolean }).__CIRCUIT3D_READY__ = false;
      resizeObserver.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown, { capture: true });
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('wheel', onWheel);
      controls.removeEventListener('start', onControlsStart);
      controls.removeEventListener('end', onControlsEnd);
      observer?.disconnect();
      if (timerId) clearTimeout(timerId);
      if (rafId) cancelAnimationFrame(rafId);
      disposeGroup(circuitGroup);
      benchGeo.dispose();
      benchMat.dispose();
      benchTex.dispose();
      trimGeo.dispose();
      trimMat.dispose();
      envTarget.dispose();
      pmrem.dispose();
      controls.dispose();
      renderer.dispose();
    };
  }, []);

  useEffect(() => {
    rebuildSceneRef.current?.();
  }, [board, components, wires, simulation, activeGpioPins, wireArch, showLabels]);

  useEffect(() => {
    syncInteractionRef.current?.();
  }, [touchOrbit]);

  const handleSelectPreset = (p: 'iso' | 'top' | 'closeup') => {
    setCameraPreset(p);
    applyPresetRef.current?.(p);
  };

  return (
    <div
      data-testid="circuit-3d-stage"
      className={`relative flex-1 bg-[#0C1324] overflow-hidden select-none ${
        isExpanded ? 'min-h-[540px] lg:min-h-[650px]' : 'min-h-[420px] lg:min-h-[470px]'
      }`}
    >
      {/* Isolated WebGL mount container */}
      <div ref={mountRef} className="w-full h-full absolute inset-0" />

      {/* Top-right Quick Smooth Zoom & Rotate Pill-Free Control Strip (solid dark, zero backdrop-filter) */}
      <div className="absolute top-3 right-3 z-10 flex items-center gap-1 p-1 rounded-lg bg-slate-900 border border-slate-700 shadow-sm">
        <button
          type="button"
          onClick={() => nudgeRotateRef.current?.(-Math.PI / 6)}
          title="Rotate Left"
          aria-label="Rotate 3D Left"
          className="p-1.5 rounded-md text-slate-200 hover:bg-slate-800"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => nudgeRotateRef.current?.(Math.PI / 6)}
          title="Rotate Right"
          aria-label="Rotate 3D Right"
          className="p-1.5 rounded-md text-slate-200 hover:bg-slate-800"
        >
          <RotateCw className="w-3.5 h-3.5" />
        </button>
        <div className="w-px h-4 bg-slate-700" />
        <button
          type="button"
          onClick={() => nudgeZoomRef.current?.(0.84)}
          title="Zoom In"
          aria-label="Zoom 3D In"
          className="p-1.5 rounded-md text-slate-200 hover:bg-slate-800"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => nudgeZoomRef.current?.(1.18)}
          title="Zoom Out"
          aria-label="Zoom 3D Out"
          className="p-1.5 rounded-md text-slate-200 hover:bg-slate-800"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <div className="w-px h-4 bg-slate-700" />
        <button
          type="button"
          onClick={() => exportRenderRef.current?.()}
          title="Capture 3D Studio PNG Render"
          aria-label="Capture 3D Studio PNG Render"
          className="p-1.5 rounded-md text-sky-300 hover:bg-slate-800"
        >
          <Camera className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Top-left Scroll-Safe / 3D Orbit & Wheel Toggle */}
      <div className="absolute top-3 left-3 z-10">
        <button
          type="button"
          onClick={() => setTouchOrbit((v) => !v)}
          data-testid="touch-orbit-toggle"
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold shadow-sm ${
            touchOrbit
              ? 'bg-sky-500 border-sky-400 text-slate-950 hover:bg-sky-400'
              : 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800'
          }`}
        >
          <Hand className="w-3.5 h-3.5" />
          <span className="lg:hidden">{touchOrbit ? '3D Orbit Active' : 'Scroll Safe · Tap to Orbit'}</span>
          <span className="hidden lg:inline">{touchOrbit ? '3D Wheel Zoom: ON' : 'Page Scroll: Safe'}</span>
        </button>
      </div>

      {/* Compact solid bottom-left Camera & Labels Dock (zero backdrop-filter over WebGL) */}
      <div className="absolute bottom-3 left-3 z-10 flex flex-col items-start gap-1.5 max-w-[calc(100%-1.5rem)]">
        <button
          type="button"
          onClick={() => setDockOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-[11px] font-semibold text-slate-200 hover:bg-slate-800 shadow-xs"
        >
          <span>3D Camera & Labels</span>
          {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
        </button>

        {dockOpen && (
          <div className="flex flex-wrap items-center gap-2 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200 shadow-sm">
            <div className="flex items-center gap-1">
              {(['iso', 'top', 'closeup'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => handleSelectPreset(p)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium ${
                    cameraPreset === p
                      ? 'bg-sky-500 text-slate-950 font-semibold'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {p === 'iso' ? 'Iso' : p === 'top' ? 'Top' : 'Close-Up'}
                </button>
              ))}
            </div>

            <div className="h-4 w-px bg-slate-700 hidden sm:block" />

            <button
              type="button"
              onClick={() => setShowLabels((v) => !v)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium ${
                showLabels ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
              }`}
            >
              <Tag className="w-3 h-3" />
              Labels {showLabels ? 'ON' : 'OFF'}
            </button>

            <div className="h-4 w-px bg-slate-700 hidden sm:block" />

            <label className="flex items-center gap-2 text-[11px] text-slate-300">
              <span>Wire Arch</span>
              <input
                type="range"
                min={0.5}
                max={1.9}
                step={0.1}
                value={wireArch}
                onChange={(e) => setWireArch(Number(e.target.value))}
                className="w-20 accent-sky-400"
              />
            </label>

            <div className="h-4 w-px bg-slate-700 hidden sm:block" />

            <button
              type="button"
              data-testid="workbench-3d-render-btn"
              onClick={() => exportRenderRef.current?.()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-sky-500 hover:bg-sky-400 text-slate-950 text-[11px] font-semibold"
            >
              <Camera className="w-3 h-3" />
              <span>Render 3D PNG</span>
            </button>
          </div>
        )}
      </div>

      {/* Minimal orbit hint bottom-right when dock is collapsed so it never overlaps Render 3D PNG */}
      {!dockOpen && (
        <div className="hidden sm:block absolute bottom-3 right-3 z-10 px-2.5 py-1 rounded-md bg-slate-900 border border-slate-700 text-[11px] font-mono text-slate-300 shadow-xs pointer-events-none">
          Drag: Orbit · Ctrl+Scroll: Zoom
        </div>
      )}

      <RenderPreviewModal capture={renderCapture} onClose={() => setRenderCapture(null)} />
    </div>
  );
};
