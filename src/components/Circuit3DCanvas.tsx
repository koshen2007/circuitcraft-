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
import { disposeObjectTree } from '../engine/pcb3dBuilder';
import {
  createBeveledBoxGeo,
  createWorkbenchMaterials,
} from '../engine/workbench3dMaterials';
import { buildWorkbenchBoard3d } from '../engine/workbenchBoard3d';
import {
  buildRealisticBreadboard3d,
  buildWorkbenchComponent3d,
  type AnimatedRotor,
} from '../engine/workbenchParts3d';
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
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.35));
    let lastW = Math.max(200, Math.round(container.clientWidth || 860));
    let lastH = Math.max(200, Math.round(container.clientHeight || 480));
    renderer.setSize(lastW, lastH, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.96;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.autoUpdate = false;
    if (!isSoftwareGl) {
      renderer.shadowMap.type = THREE.PCFShadowMap;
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
      disposeObjectTree(group);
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

      const mats = createWorkbenchMaterials(curBoard.pcbColor);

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

      // 1. PHOTOREALISTIC BEVELED 3D MICROCONTROLLER / ATX MOTHERBOARD
      const bW = curBoard.width * SCALE;
      const bD = curBoard.height * SCALE;
      const bCenter = toWorld(BOARD_X + curBoard.width / 2, BOARD_Y + curBoard.height / 2, 0.14);

      const {
        boardGroup,
        pinWorldMap,
        disposableTextures: boardTextures,
      } = buildWorkbenchBoard3d({
        board: curBoard,
        bW,
        bD,
        bCenter,
        boardX: BOARD_X,
        boardY: BOARD_Y,
        scale: SCALE,
        toWorld,
        mats,
        isSoftwareGl,
        isSimRunning: curSim.isRunning,
        activePins: curHigh,
      });
      disposableTextures.push(...boardTextures);
      circuitGroup.add(boardGroup);
      addCallout(curBoard.shortName, new THREE.Vector3(bCenter.x, 1.55, bCenter.z - bD * 0.48), '#0284C7');

      // 1B. REALISTIC WHITE MB-102 PROTOTYPING BREADBOARD UNDER PARTS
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

        circuitGroup.add(
          buildRealisticBreadboard3d(bbW, bbD, bbCenter, mats, disposableTextures, isSoftwareGl),
        );
      }

      // 2. BUILD PHOTOREALISTIC 3D COMPONENTS & SCULPTED PROPS (CAR / MOTORS / DISPLAYS)
      for (const comp of curComps) {
        const spec = getComponentSpec(comp.typeId);
        const st = curSim.componentStates[comp.instanceId];
        const cW = Math.max(1.2, spec.width * SCALE);
        const cD = Math.max(1.0, spec.height * SCALE);
        const center = toWorld(comp.x + spec.width / 2, comp.y + spec.height / 2, 0.17);

        const compGroup = buildWorkbenchComponent3d({
          comp,
          spec,
          simState: st,
          center,
          cW,
          cD,
          scale: SCALE,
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
        });
        circuitGroup.add(compGroup);
      }

      // 3. 3D ELEVATED JUMPER WIRES + BEVELED DUPONT CRIMP HOUSINGS
      const dupontGeo = createBeveledBoxGeo(0.145, 0.34, 0.145, 0.02, 0.008, 2);
      const collarGeo = new THREE.CylinderGeometry(0.056, 0.068, 0.08, 10);
      for (let i = 0; i < curWires.length; i++) {
        const w = curWires[i];
        const a = pinWorldMap.get(`${w.from.nodeId}:${w.from.pinId}`);
        const b = pinWorldMap.get(`${w.to.nodeId}:${w.to.pinId}`);
        if (!a || !b) continue;

        for (const endPt of [a, b]) {
          const sleeve = new THREE.Mesh(dupontGeo, mats.blackHeaderMat);
          sleeve.position.set(endPt.x, endPt.y + 0.07, endPt.z);
          sleeve.castShadow = !isSoftwareGl;
          circuitGroup.add(sleeve);

          const bootCollar = new THREE.Mesh(collarGeo, mats.darkMetalMat);
          bootCollar.position.set(endPt.x, endPt.y + 0.25, endPt.z);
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
