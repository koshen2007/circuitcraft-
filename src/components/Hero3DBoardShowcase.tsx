import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  FlaskConical,
  HelpCircle,
  Layers,
  Minus,
  Plus,
  RotateCw,
  SkipForward,
  Sparkles,
  Tag,
  X,
} from 'lucide-react';
import type { BoardSpec, LanguageCode } from '../types/hardware';
import type { AppTheme } from '../engine/theme';
import {
  getBoardAnatomy,
  pickEditorialText,
  type BoardAnatomyPart,
} from '../data/boardAnatomy';
import { getEditorialUI } from '../data/translations';
import {
  createAssemblyState,
  createQuizState,
  getActiveQuizTargetId,
  getAssemblyProgress,
  placePartOnFootprint,
  revealQuizHint,
  selectTrayPart,
  skipQuizPart,
  submitQuizClick,
  type AssemblyState,
  type QuizState,
} from '../engine/boardQuizEngine';
import { setHero3DInteracting } from '../engine/boardThumbnailRenderer';
import { createAdaptiveDprState, stepAdaptiveDpr } from '../engine/hero3dPerf';
import {
  buildCompleteRealisticBoard,
  buildRealisticWorkbenchProps,
  disposeObjectTree,
} from '../engine/pcb3dBuilder';
import { soundEngine } from '../engine/soundEngine';
import { BoardThumbnail } from './PartThumbnail';
import { RenderPreviewModal, type RenderCaptureData } from './RenderPreviewModal';

export type HeroStageMode = 'explore' | 'quiz' | 'assemble';
type CameraPreset = 'iso' | 'top' | 'bottom' | 'front';

interface Hero3DBoardShowcaseProps {
  boards: BoardSpec[];
  activeBoard: BoardSpec;
  theme: AppTheme;
  lang: LanguageCode;
  mode: HeroStageMode;
  selectedPartId: string | null;
  onSelectBoard: (board: BoardSpec) => void;
  onSelectPart: (partId: string | null) => void;
  onModeChange: (mode: HeroStageMode) => void;
  onOpenWorkbench: () => void;
  onCelebrate: (title: string, subtitle: string, xp: number) => void;
}

interface ProjectedPin {
  id: string;
  label: string;
  x: number;
  y: number;
  visible: boolean;
}

function probeSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const info = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /swiftshader|llvmpipe|softpipe|software|mesa|virgl|basic render/i.test(info);
  } catch {
    return false;
  }
}

function detectMobileViewport(): boolean {
  if (typeof window === 'undefined') return false;
  const narrow = window.innerWidth < 768;
  const coarse =
    typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  return narrow || coarse;
}

function createMatTexture(isDark: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    if (isDark) {
      // Pitch-black obsidian ESD cutting mat with crisp micro-dotted texture
      ctx.fillStyle = '#0D1017';
      ctx.fillRect(0, 0, 512, 512);
      ctx.fillStyle = 'rgba(245, 242, 235, 0.14)';
      for (let x = 16; x < 512; x += 32) {
        for (let y = 16; y < 512; y += 32) {
          ctx.beginPath();
          ctx.arc(x, y, 1.25, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.strokeStyle = 'rgba(82, 148, 255, 0.1)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i <= 512; i += 128) {
        ctx.moveTo(i, 0);
        ctx.lineTo(i, 512);
        ctx.moveTo(0, i);
        ctx.lineTo(512, i);
      }
      ctx.stroke();
    } else {
      // Crisp matte slate-navy ESD cutting mat for high PCB contrast in studio light
      ctx.fillStyle = '#2B3647';
      ctx.fillRect(0, 0, 512, 512);
      ctx.strokeStyle = 'rgba(244, 239, 230, 0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i <= 512; i += 64) {
        ctx.moveTo(i, 0);
        ctx.lineTo(i, 512);
        ctx.moveTo(0, i);
        ctx.lineTo(512, i);
      }
      ctx.stroke();
      ctx.strokeStyle = 'rgba(244, 239, 230, 0.28)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i <= 512; i += 256) {
        ctx.moveTo(i, 0);
        ctx.lineTo(i, 512);
        ctx.moveTo(0, i);
        ctx.lineTo(512, i);
      }
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 3.5);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export const Hero3DBoardShowcase: React.FC<Hero3DBoardShowcaseProps> = React.memo(({
  boards,
  activeBoard,
  theme,
  lang,
  mode,
  selectedPartId,
  onSelectBoard,
  onSelectPart,
  onModeChange,
  onOpenWorkbench,
  onCelebrate,
}) => {
  const ed = getEditorialUI(lang);
  const profile = useMemo(() => getBoardAnatomy(activeBoard), [activeBoard]);
  const boardIndex = useMemo(
    () => Math.max(0, boards.findIndex((b) => b.id === activeBoard.id)),
    [boards, activeBoard.id],
  );
  const carouselRef = useRef<HTMLDivElement | null>(null);
  const [boardFilter, setBoardFilter] = useState<'all' | 'arduino' | 'esp' | 'pi-ai' | 'mobo'>('all');

  const filteredBoards = useMemo(() => {
    if (boardFilter === 'all') return boards;
    return boards.filter((b) => {
      if (boardFilter === 'arduino') return b.family === 'Arduino';
      if (boardFilter === 'esp') return b.family.startsWith('Espressif');
      if (boardFilter === 'pi-ai')
        return b.family === 'Raspberry Pi' || b.family === 'STMicroelectronics' || b.family === 'NVIDIA AI';
      return b.category === 'motherboard';
    });
  }, [boards, boardFilter]);

  const scrollCarouselBy = useCallback((deltaPx: number) => {
    carouselRef.current?.scrollBy({ left: deltaPx, behavior: 'smooth' });
  }, []);

  const [cameraPreset, setCameraPreset] = useState<CameraPreset | null>('iso');
  const [autoRotate, setAutoRotate] = useState<boolean>(false);
  const [showLabels, setShowLabels] = useState<boolean>(false);
  const [hoveredPartId, setHoveredPartId] = useState<string | null>(null);
  const [projectedPins, setProjectedPins] = useState<ProjectedPin[]>([]);
  const [renderCapture, setRenderCapture] = useState<RenderCaptureData | null>(null);

  const [quizState, setQuizState] = useState<QuizState>(() =>
    createQuizState(profile.parts.map((p) => p.id)),
  );
  const [assemblyState, setAssemblyState] = useState<AssemblyState>(() => {
    const assemblable = profile.parts.filter((p) => p.assemblable !== false).map((p) => p.id);
    return createAssemblyState(assemblable);
  });

  useEffect(() => {
    setQuizState(createQuizState(profile.parts.map((p) => p.id)));
    const assemblable = profile.parts.filter((p) => p.assemblable !== false).map((p) => p.id);
    setAssemblyState(createAssemblyState(assemblable));
    setHoveredPartId(null);
  }, [profile]);

  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const boardRootRef = useRef<THREE.Group | null>(null);
  const matMeshRef = useRef<THREE.Mesh | null>(null);
  const propsGroupRef = useRef<THREE.Group | null>(null);
  const contactShadowRef = useRef<THREE.Object3D | null>(null);
  const bottomFillRef = useRef<THREE.DirectionalLight | null>(null);
  const perfDegradedRef = useRef<boolean>(false);
  const partGroupsRef = useRef<Map<string, THREE.Group>>(new Map());
  const footprintGroupsRef = useRef<Map<string, THREE.Mesh>>(new Map());
  const hitProxiesRef = useRef<THREE.Mesh[]>([]);
  const highlightBoxRef = useRef<THREE.LineSegments | null>(null);
  const isSoftwareGlRef = useRef<boolean>(false);
  const isMobileGpuRef = useRef<boolean>(false);
  const isOrbitingRef = useRef<boolean>(false);
  const isInViewRef = useRef<boolean>(true);
  const scrollPausedUntilRef = useRef<number>(0);
  const requestRenderRef = useRef<() => void>(() => {});
  const cameraGoalRef = useRef<{
    pos: THREE.Vector3;
    target: THREE.Vector3;
    startedAtMs: number;
  } | null>(null);

  const latestRef = useRef({
    profile,
    mode,
    selectedPartId,
    hoveredPartId,
    showLabels,
    autoRotate,
    quizState,
    assemblyState,
    onSelectPart,
    onCelebrate,
    ed,
  });
  latestRef.current = {
    profile,
    mode,
    selectedPartId,
    hoveredPartId,
    showLabels,
    autoRotate,
    quizState,
    assemblyState,
    onSelectPart,
    onCelebrate,
    ed,
  };

  const applyCameraPreset = useCallback((preset: CameraPreset) => {
    setCameraPreset(preset);
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;

    // Pull camera back proportionally on narrow portrait mobile screens so the entire PCB fits cleanly
    const aspect = cam.aspect || 1;
    const portraitScale = aspect < 1 ? Math.min(1.85, 1.14 / Math.max(aspect, 0.46)) : 1;

    const presets: Record<CameraPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
      iso: {
        pos: [-3.9 * portraitScale, 5.0 * portraitScale, 6.1 * portraitScale],
        target: [aspect < 1 ? 0 : 0.35, 0.25, 0],
      },
      top: {
        pos: [0, 8.6 * portraitScale, 0.01],
        target: [0, 0.1, 0],
      },
      bottom: {
        pos: [0, -8.8 * portraitScale, 3.8 * portraitScale],
        target: [0, 0.05, 0],
      },
      front: {
        pos: [0, 1.7 * portraitScale, 7.6 * portraitScale],
        target: [0, 0.25, 0],
      },
    };

    const goal = presets[preset];
    if (isSoftwareGlRef.current) {
      cam.position.set(...goal.pos);
      ctrl.target.set(...goal.target);
      ctrl.update();
      cameraGoalRef.current = null;
    } else {
      cameraGoalRef.current = {
        pos: new THREE.Vector3(...goal.pos),
        target: new THREE.Vector3(...goal.target),
        startedAtMs: performance.now(),
      };
    }
    requestRenderRef.current();
  }, []);

  const nudgeZoom = useCallback((factor: number) => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    setCameraPreset(null);
    const basePos = cameraGoalRef.current ? cameraGoalRef.current.pos.clone() : cam.position.clone();
    const baseTarget = cameraGoalRef.current ? cameraGoalRef.current.target.clone() : ctrl.target.clone();
    const offset = basePos.sub(baseTarget);
    const nextLen = THREE.MathUtils.clamp(offset.length() * factor, ctrl.minDistance, ctrl.maxDistance);
    offset.setLength(nextLen);
    const nextPos = baseTarget.clone().add(offset);
    if (isSoftwareGlRef.current) {
      cam.position.copy(nextPos);
      ctrl.update();
      cameraGoalRef.current = null;
    } else {
      cameraGoalRef.current = {
        pos: nextPos,
        target: baseTarget,
        startedAtMs: performance.now(),
      };
    }
    requestRenderRef.current();
  }, []);

  const focusCameraOnPart = useCallback((part: BoardAnatomyPart) => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    const target = new THREE.Vector3(part.x, 0.24 + part.h * 0.45, part.z);
    const pos = new THREE.Vector3(part.x - 1.85, 2.3 + part.h * 0.6, part.z + 2.45);

    if (isSoftwareGlRef.current) {
      cam.position.copy(pos);
      ctrl.target.copy(target);
      ctrl.update();
      cameraGoalRef.current = null;
    } else {
      cameraGoalRef.current = { pos, target, startedAtMs: performance.now() };
    }
    requestRenderRef.current();
  }, []);

  useEffect(() => {
    if (!selectedPartId) return;
    const part = profile.parts.find((p) => p.id === selectedPartId);
    if (part) focusCameraOnPart(part);
  }, [selectedPartId, profile.parts, focusCameraOnPart]);

  const updateProjectedPins = useCallback(() => {
    const { showLabels: labelsOn, profile: curProfile } = latestRef.current;
    const cam = cameraRef.current;
    const mount = mountRef.current;
    if (!labelsOn || !cam || !mount) {
      setProjectedPins([]);
      return;
    }
    const width = mount.clientWidth || 1;
    const height = mount.clientHeight || 1;
    const next: ProjectedPin[] = curProfile.parts.map((p) => {
      const vec = new THREE.Vector3(p.x, 0.18 + p.h, p.z);
      vec.project(cam);
      const visible = vec.z >= -1 && vec.z <= 1;
      return {
        id: p.id,
        label: p.shortLabel,
        x: (vec.x * 0.5 + 0.5) * width,
        y: (-vec.y * 0.5 + 0.5) * height,
        visible,
      };
    });
    setProjectedPins(next);
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 1280;
    const height = container.clientHeight || 620;

    const isSw = probeSoftwareWebGL();
    const isMobile = detectMobileViewport();
    isSoftwareGlRef.current = isSw;
    isMobileGpuRef.current = isMobile;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSw && !isMobile,
        alpha: false,
        stencil: false,
        powerPreference: isMobile ? 'default' : 'high-performance',
      });
    } catch {
      return;
    }

    // Lock crisp DPR at startup so framebuffers don't thrash; adaptive governor only scales down if GPU lags.
    const fixedDpr = isSw || isMobile ? 1 : Math.min(window.devicePixelRatio || 1, 1.25);
    let dprState = createAdaptiveDprState(fixedDpr, isSw);
    renderer.setPixelRatio(fixedDpr);
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.96;
    // Static shadow map: baked ONCE per board/theme/assembly update — disabled on mobile/software WebGL!
    renderer.shadowMap.enabled = !isSw && !isMobile;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xeae3d5);
    scene.fog = new THREE.Fog(0xeae3d5, 16, 36);
    sceneRef.current = scene;

    // Realistic PBR studio reflections (RoomEnvironment) balanced so silkscreen never glares white
    let envTarget: THREE.WebGLRenderTarget | null = null;
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      envTarget = pmrem.fromScene(roomEnv, 0.04);
      scene.environment = envTarget.texture;
      scene.environmentIntensity = 0.62;
      roomEnv.dispose();
      pmrem.dispose();
    } catch {
      // safe fallback
    }

    const aspect = width / height;
    const portraitScale = aspect < 1 ? Math.min(1.85, 1.14 / Math.max(aspect, 0.46)) : 1;
    const camera = new THREE.PerspectiveCamera(33, aspect, 0.1, 100);
    camera.position.set(-3.9 * portraitScale, 5.0 * portraitScale, 6.1 * portraitScale);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(aspect < 1 ? 0 : 0.35, 0.25, 0);
    controls.enableDamping = !isSw;
    controls.dampingFactor = 0.085;
    controls.rotateSpeed = 0.78;
    // Keep normal wheel scrolling free so page scroll never gets hijacked; Ctrl+Wheel / buttons handle zoom!
    controls.enableZoom = false;
    controls.minDistance = 2.4;
    controls.maxDistance = 18.5;
    controls.minPolarAngle = 0.04;
    controls.maxPolarAngle = Math.PI * 0.90;
    controls.update();
    controlsRef.current = controls;

    // Warm 3/4 Cross-Key + Cool Hemisphere Fill + Rim + Underside Fill Studio Lighting Rig
    const hemi = new THREE.HemisphereLight(0xfffdf8, 0x3b4859, 0.72);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff6e8, 1.32);
    keyLight.position.set(5.8, 10.5, 4.8);
    if (!isSw && !isMobile) {
      keyLight.castShadow = true;
      // Tight ±5.4 frustum baked once per board gives crisp shadows with zero per-frame shadow pass!
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 2.5;
      keyLight.shadow.camera.far = 22;
      keyLight.shadow.camera.left = -5.4;
      keyLight.shadow.camera.right = 5.4;
      keyLight.shadow.camera.top = 5.4;
      keyLight.shadow.camera.bottom = -5.4;
      keyLight.shadow.bias = -0.0004;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xd4e4ff, 0.54);
    rimLight.position.set(-6.5, 5.2, -5.0);
    scene.add(rimLight);

    // Gentle upward bounce light boosted automatically when inspecting PCB underside
    const bottomFill = new THREE.DirectionalLight(0xf5f8ff, 0.85);
    bottomFill.position.set(0.8, -7.2, 2.4);
    scene.add(bottomFill);
    bottomFillRef.current = bottomFill;

    // Bounded matte ESD cutting mat slab on the studio surface (instead of endless grey fog plane)
    const matGeo = new THREE.BoxGeometry(15.2, 0.08, 10.2);
    const matMat = new THREE.MeshStandardMaterial({
      roughness: 0.86,
      metalness: 0.04,
    });
    const matMesh = new THREE.Mesh(matGeo, matMat);
    matMesh.position.y = -0.044;
    matMesh.receiveShadow = true;
    scene.add(matMesh);
    matMeshRef.current = matMesh;

    const boardRoot = new THREE.Group();
    scene.add(boardRoot);
    boardRootRef.current = boardRoot;

    const highlightEdges = new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1));
    const highlightMat = new THREE.LineBasicMaterial({
      color: 0xe67e22,
      transparent: true,
      opacity: 0.95,
    });
    const highlightBox = new THREE.LineSegments(highlightEdges, highlightMat);
    highlightBox.visible = false;
    scene.add(highlightBox);
    highlightBoxRef.current = highlightBox;

    let rafId = 0;
    let loopRunning = false;
    let needsRender = false;
    let destroyed = false;
    let isUpdatingControls = false;
    let lastFrameMs = performance.now();
    let lastPinProjectMs = 0;
    let settleFramesLeft = 0;
    const prevCamPos = new THREE.Vector3();
    const prevTarget = new THREE.Vector3();

    const drawFrame = () => {
      rafId = 0;
      if (destroyed || !isInViewRef.current) {
        loopRunning = false;
        setHero3DInteracting(false);
        return;
      }

      const now = performance.now();
      // Yield GPU completely while the user is actively scrolling the page on mobile/desktop
      if (now < scrollPausedUntilRef.current && !isOrbitingRef.current && !cameraGoalRef.current) {
        loopRunning = false;
        setHero3DInteracting(false);
        return;
      }

      needsRender = false;
      const rawDeltaMs = now - lastFrameMs;
      const dt = Math.min(0.05, Math.max(0.001, rawDeltaMs / 1000));
      lastFrameMs = now;

      let cameraMoving = false;
      const goal = cameraGoalRef.current;
      if (goal) {
        const elapsedMs = now - goal.startedAtMs;
        const lambda = 9.0;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, goal.pos.x, lambda, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, goal.pos.y, lambda, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, goal.pos.z, lambda, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, goal.target.x, lambda, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, goal.target.y, lambda, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, goal.target.z, lambda, dt);
        if (
          elapsedMs > 950 ||
          (camera.position.distanceToSquared(goal.pos) < 0.001 &&
            controls.target.distanceToSquared(goal.target) < 0.001)
        ) {
          camera.position.copy(goal.pos);
          controls.target.copy(goal.target);
          cameraGoalRef.current = null;
        } else {
          cameraMoving = true;
        }
      }

      const autoRotating = Boolean(latestRef.current.autoRotate && !isSw && !goal);
      if (autoRotating) {
        controls.autoRotate = true;
        controls.autoRotateSpeed = 1.4;
      } else {
        controls.autoRotate = false;
      }

      prevCamPos.copy(camera.position);
      prevTarget.copy(controls.target);
      isUpdatingControls = true;
      try {
        controls.update();
      } finally {
        isUpdatingControls = false;
      }

      // Cleanly hide desk mat, bench props & ground shadow when inspecting PCB underside; boost underside light!
      const viewingTop = camera.position.y >= 0.02;
      matMesh.visible = viewingTop;
      if (propsGroupRef.current && !perfDegradedRef.current) {
        propsGroupRef.current.visible = viewingTop;
      }
      if (contactShadowRef.current) {
        contactShadowRef.current.visible = viewingTop;
      }
      if (bottomFillRef.current) {
        bottomFillRef.current.intensity = viewingTop ? 0.85 : 1.48;
      }

      const dampedDeltaSq =
        camera.position.distanceToSquared(prevCamPos) +
        controls.target.distanceToSquared(prevTarget);

      if (settleFramesLeft > 0) settleFramesLeft -= 1;

      const renderT0 = performance.now();
      renderer.render(scene, camera);
      const renderMs = performance.now() - renderT0;

      if (isOrbitingRef.current || Boolean(goal)) {
        const { nextState, dprChanged } = stepAdaptiveDpr(dprState, renderMs);
        dprState = nextState;
        if (dprChanged && !perfDegradedRef.current) {
          perfDegradedRef.current = true;
          renderer.shadowMap.enabled = false;
          scene.environmentIntensity = 0.28;
          if (propsGroupRef.current) propsGroupRef.current.visible = false;
        }
      }

      (window as unknown as {
        __HERO3D_STATS__?: {
          drawCalls: number;
          triangles: number;
          hitProxies: number;
          dpr: number;
          cameraY: number;
          matVisible: boolean;
        };
      }).__HERO3D_STATS__ = {
        drawCalls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
        hitProxies: hitProxiesRef.current.length,
        dpr: dprState.currentDpr,
        cameraY: Number(camera.position.y.toFixed(2)),
        matVisible: matMesh.visible,
      };

      // Only project 2D DOM pins when labels are actually enabled, throttled to ~18Hz during drag
      if (latestRef.current.showLabels && (!isOrbitingRef.current || now - lastPinProjectMs > 55)) {
        lastPinProjectMs = now;
        updateProjectedPins();
      }

      const needsNext =
        needsRender ||
        cameraMoving ||
        autoRotating ||
        isOrbitingRef.current ||
        dampedDeltaSq > 1e-6 ||
        settleFramesLeft > 0;

      if (needsNext && isInViewRef.current && !destroyed) {
        rafId = requestAnimationFrame(drawFrame);
      } else {
        loopRunning = false;
        setHero3DInteracting(false);
      }
    };

    const requestRender = (extraSettleFrames = 0) => {
      if (destroyed) return;
      if (extraSettleFrames > 0) {
        settleFramesLeft = Math.max(settleFramesLeft, extraSettleFrames);
      }
      needsRender = true;
      if (!isInViewRef.current || loopRunning) return;
      loopRunning = true;
      lastFrameMs = performance.now();
      rafId = requestAnimationFrame(drawFrame);
    };
    requestRenderRef.current = () => requestRender(0);

    // Pause WebGL immediately during page scroll so mobile/desktop browser compositors scroll at locked 60fps
    const onWindowScroll = () => {
      scrollPausedUntilRef.current = performance.now() + 140;
    };
    window.addEventListener('scroll', onWindowScroll, { passive: true });

    // Pause WebGL automatically when Hero 3D scrolls off-screen so Workbench/Lesson/Compare get 100% GPU
    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          const vis = entries[0]?.isIntersecting ?? true;
          isInViewRef.current = vis;
          if (vis) requestRender(4);
          else setHero3DInteracting(false);
        },
        { threshold: 0.02 },
      );
      observer.observe(container);
    }

    const onControlsChange = () => {
      // Never spawn duplicate rAF loops from synchronous controls.update() inside drawFrame!
      if (!isUpdatingControls) {
        requestRender(0);
      }
    };
    const onControlsStart = () => {
      cameraGoalRef.current = null;
      setCameraPreset(null);
      isOrbitingRef.current = true;
      setHero3DInteracting(true);
      requestRender(16);
    };
    const onControlsEnd = () => {
      isOrbitingRef.current = false;
      requestRender(24);
    };
    controls.addEventListener('change', onControlsChange);
    controls.addEventListener('start', onControlsStart);
    controls.addEventListener('end', onControlsEnd);

    // Zoom ONLY when Ctrl/Cmd is held (including trackpad pinch), leaving normal scroll free!
    const onCanvasWheel = (ev: WheelEvent) => {
      if (!ev.ctrlKey && !ev.metaKey) return;
      ev.preventDefault();
      cameraGoalRef.current = null;
      setCameraPreset(null);
      const factor = ev.deltaY > 0 ? 1.12 : 0.89;
      const offset = camera.position.clone().sub(controls.target);
      const nextLen = THREE.MathUtils.clamp(offset.length() * factor, controls.minDistance, controls.maxDistance);
      offset.setLength(nextLen);
      camera.position.copy(controls.target).add(offset);
      requestRender(8);
    };
    renderer.domElement.addEventListener('wheel', onCanvasWheel, { passive: false });

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };
    let lastHoverTime = 0;

    // O(1) Raycasting: intersects ONLY ~12 lightweight bounding boxes instead of 500+ high-poly meshes!
    const getHitPartId = (ev: PointerEvent): { partId: string | null; isFootprint: boolean } => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return { partId: null, isFootprint: false };
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      const { mode: curMode } = latestRef.current;
      if (curMode === 'assemble') {
        const footprints = Array.from(footprintGroupsRef.current.values()).filter((m) => m.visible);
        const fpHits = raycaster.intersectObjects(footprints, false);
        if (fpHits.length > 0) {
          return { partId: String(fpHits[0].object.userData.footprintPartId || ''), isFootprint: true };
        }
      }

      const proxies = hitProxiesRef.current.filter((p) => p.visible);
      const hits = raycaster.intersectObjects(proxies, false);
      if (hits.length > 0 && hits[0].object.userData?.partId) {
        return { partId: String(hits[0].object.userData.partId), isFootprint: false };
      }
      return { partId: null, isFootprint: false };
    };

    const onPointerDown = (ev: PointerEvent) => {
      pointerDownPos = { x: ev.clientX, y: ev.clientY };
    };

    const onPointerMove = (ev: PointerEvent) => {
      // Never raycast while actively orbiting/panning — zero hover overhead during drag!
      if (isOrbitingRef.current || ev.buttons !== 0) return;
      const now = performance.now();
      if (now - lastHoverTime < 60) return;
      lastHoverTime = now;
      const hit = getHitPartId(ev);
      if (hit.partId !== latestRef.current.hoveredPartId) {
        setHoveredPartId(hit.partId);
        renderer.domElement.style.cursor = hit.partId ? 'pointer' : 'grab';
      }
    };

    const onPointerUp = (ev: PointerEvent) => {
      const dist = Math.hypot(ev.clientX - pointerDownPos.x, ev.clientY - pointerDownPos.y);
      if (dist > 7) return;
      const hit = getHitPartId(ev);
      if (!hit.partId) return;

      const cur = latestRef.current;
      if (cur.mode === 'quiz') {
        const nextQuiz = submitQuizClick(cur.quizState, hit.partId);
        setQuizState(nextQuiz);
        if (nextQuiz.lastFeedback === 'correct') {
          soundEngine.playWireSnap();
          if (nextQuiz.completed) {
            soundEngine.playSuccessChime();
            cur.onCelebrate(
              cur.ed.quizCompleteTitle,
              `${nextQuiz.firstTryCount} / ${nextQuiz.partIds.length}`,
              120,
            );
          }
        } else {
          soundEngine.playUiClick();
        }
        return;
      }

      if (cur.mode === 'assemble' && hit.isFootprint) {
        const prevPlaced = cur.assemblyState.placedPartIds.length;
        const nextAsm = placePartOnFootprint(cur.assemblyState, hit.partId);
        setAssemblyState(nextAsm);
        if (nextAsm.placedPartIds.length > prevPlaced) {
          soundEngine.playSolderSnap();
          if (nextAsm.completed) {
            soundEngine.playSuccessChime();
            cur.onCelebrate(cur.ed.assembleCompleteTitle, cur.profile.silkTitle, 150);
          }
        } else {
          soundEngine.playUiClick();
        }
        return;
      }

      if (cur.mode === 'explore') {
        soundEngine.playUiClick();
        cur.onSelectPart(hit.partId);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      const w = container.clientWidth || 1280;
      const h = container.clientHeight || 620;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender(2);
    };
    window.addEventListener('resize', onResize);

    requestRender(4);

    return () => {
      destroyed = true;
      setHero3DInteracting(false);
      cancelAnimationFrame(rafId);
      observer?.disconnect();
      window.removeEventListener('scroll', onWindowScroll);
      window.removeEventListener('resize', onResize);
      controls.removeEventListener('change', onControlsChange);
      controls.removeEventListener('start', onControlsStart);
      controls.removeEventListener('end', onControlsEnd);
      renderer.domElement.removeEventListener('wheel', onCanvasWheel);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      if (boardRootRef.current) {
        disposeObjectTree(boardRootRef.current);
      }
      if (propsGroupRef.current) {
        disposeObjectTree(propsGroupRef.current);
      }
      disposeObjectTree(matMesh);
      highlightEdges.dispose();
      highlightMat.dispose();
      envTarget?.dispose();
      controls.dispose();
      renderer.dispose();
      container.innerHTML = '';
    };
  }, [updateProjectedPins]);

  // Update Mat Texture, Horizon Fog & Sculpted Desk Props on theme switch
  useEffect(() => {
    const scene = sceneRef.current;
    const matMesh = matMeshRef.current;
    if (!scene || !matMesh) return;
    const isDark = theme === 'dark';

    const bgHex = isDark ? 0x07080a : 0xeae3d5;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.Fog(bgHex, 16, 36);

    const mat = matMesh.material as THREE.MeshStandardMaterial;
    if (mat.map) mat.map.dispose();
    mat.map = createMatTexture(isDark);
    mat.needsUpdate = true;

    if (propsGroupRef.current) {
      scene.remove(propsGroupRef.current);
      disposeObjectTree(propsGroupRef.current);
      propsGroupRef.current = null;
    }
    // Skip peripheral desk props clutter on mobile/degraded GPUs to keep draw calls ultra-low & scroll fluid
    if (!isMobileGpuRef.current && !perfDegradedRef.current) {
      const nextProps = buildRealisticWorkbenchProps(isDark);
      scene.add(nextProps);
      propsGroupRef.current = nextProps;
    }

    if (rendererRef.current && rendererRef.current.shadowMap.enabled) {
      rendererRef.current.shadowMap.needsUpdate = true;
    }
    requestRenderRef.current();
  }, [theme]);

  // Rebuild Photorealistic 3D Board Geometry whenever activeBoard changes (with clean GPU disposal!)
  useEffect(() => {
    const boardRoot = boardRootRef.current;
    if (!boardRoot) return;

    while (boardRoot.children.length > 0) {
      const old = boardRoot.children[0];
      boardRoot.remove(old);
      disposeObjectTree(old);
    }
    partGroupsRef.current.clear();
    footprintGroupsRef.current.clear();
    hitProxiesRef.current = [];
    contactShadowRef.current = null;

    const built = buildCompleteRealisticBoard(profile, {
      includeFootprints: true,
      includeContactShadow: true,
      includeHitProxies: true,
      detailLevel: isMobileGpuRef.current ? 'thumbnail' : 'hero',
    });
    boardRoot.add(built.root);
    partGroupsRef.current = built.partGroups;
    footprintGroupsRef.current = built.footprintMeshes;
    hitProxiesRef.current = built.hitProxies;
    contactShadowRef.current = built.root.children.find((c) => c.userData?.isContactShadow) ?? null;

    // Pre-compile GPU shaders + bake static shadow map ONCE for this board!
    if (rendererRef.current) {
      if (rendererRef.current.shadowMap.enabled) {
        rendererRef.current.shadowMap.needsUpdate = true;
      }
      if (!isSoftwareGlRef.current && sceneRef.current && cameraRef.current) {
        rendererRef.current.compile(sceneRef.current, cameraRef.current);
      }
    }

    applyCameraPreset('iso');
    requestRenderRef.current();
  }, [profile, applyCameraPreset]);

  // Sync Part Visibility, O(1) HitProxies, and Assembly Footprints
  useEffect(() => {
    const proxyById = new Map<string, THREE.Mesh>();
    for (const pr of hitProxiesRef.current) {
      if (pr.userData?.partId) proxyById.set(String(pr.userData.partId), pr);
    }

    for (const part of profile.parts) {
      const group = partGroupsRef.current.get(part.id);
      const fp = footprintGroupsRef.current.get(part.id);
      const proxy = proxyById.get(part.id);
      if (!group) continue;

      if (mode === 'assemble' && part.assemblable !== false) {
        const isPlaced = assemblyState.placedPartIds.includes(part.id);
        group.visible = isPlaced;
        if (proxy) proxy.visible = isPlaced;
        if (fp) {
          fp.visible = !isPlaced;
          const isTarget = assemblyState.selectedTrayPartId === part.id;
          const isWrong = assemblyState.wrongFootprintId === part.id;
          const mat = fp.material as THREE.MeshStandardMaterial;
          if (isWrong) {
            mat.color.setHex(0xc53045);
            mat.emissive.setHex(0xc53045);
            mat.emissiveIntensity = 0.9;
          } else if (isTarget) {
            mat.color.setHex(0x26c485);
            mat.emissive.setHex(0x0e7d56);
            mat.emissiveIntensity = 0.85;
          } else {
            mat.color.setHex(0xe59a4b);
            mat.emissive.setHex(0xb86022);
            mat.emissiveIntensity = 0.45;
          }
        }
      } else {
        group.visible = true;
        if (proxy) proxy.visible = true;
        if (fp) fp.visible = false;
      }
    }

    if (rendererRef.current && rendererRef.current.shadowMap.enabled && mode === 'assemble') {
      rendererRef.current.shadowMap.needsUpdate = true;
    }

    requestRenderRef.current();
  }, [profile.parts, mode, assemblyState]);

  // Update selection/hover bounding highlight box cleanly without touching footprints or shadowMaps
  useEffect(() => {
    const highlightBox = highlightBoxRef.current;
    const highlightTargetId =
      mode === 'explore' ? hoveredPartId || selectedPartId : hoveredPartId;
    const targetPart = highlightTargetId
      ? profile.parts.find((p) => p.id === highlightTargetId)
      : null;

    if (highlightBox && targetPart) {
      highlightBox.visible = true;
      highlightBox.scale.set(targetPart.w + 0.14, targetPart.h + 0.12, targetPart.d + 0.14);
      highlightBox.position.set(targetPart.x, 0.11 + (targetPart.h + 0.08) / 2, targetPart.z);
    } else if (highlightBox) {
      highlightBox.visible = false;
    }
    requestRenderRef.current();
  }, [profile.parts, mode, hoveredPartId, selectedPartId]);

  useEffect(() => {
    if (showLabels) updateProjectedPins();
    else setProjectedPins([]);
    requestRenderRef.current();
  }, [showLabels, autoRotate, updateProjectedPins]);

  const selectedPartIndex = useMemo(
    () => (selectedPartId ? profile.parts.findIndex((p) => p.id === selectedPartId) : -1),
    [profile.parts, selectedPartId],
  );
  const selectedPart = selectedPartIndex >= 0 ? profile.parts[selectedPartIndex] : null;
  const hoveredPart = hoveredPartId ? profile.parts.find((p) => p.id === hoveredPartId) : null;

  const stepSelectedPart = (delta: number) => {
    if (profile.parts.length === 0) return;
    soundEngine.playUiClick();
    const nextIdx =
      selectedPartIndex < 0
        ? 0
        : (selectedPartIndex + delta + profile.parts.length) % profile.parts.length;
    onSelectPart(profile.parts[nextIdx].id);
  };

  const activeQuizTargetId = getActiveQuizTargetId(quizState);
  const activeQuizPart = activeQuizTargetId
    ? profile.parts.find((p) => p.id === activeQuizTargetId) ?? null
    : null;
  const assemblyProgress = getAssemblyProgress(assemblyState);

  const handleStartQuiz = () => {
    soundEngine.playUiClick();
    onSelectPart(null);
    setQuizState(createQuizState(profile.parts.map((p) => p.id)));
    onModeChange(mode === 'quiz' ? 'explore' : 'quiz');
    applyCameraPreset('iso');
  };

  const handleStartAssemble = () => {
    soundEngine.playUiClick();
    onSelectPart(null);
    const assemblable = profile.parts.filter((p) => p.assemblable !== false).map((p) => p.id);
    setAssemblyState(createAssemblyState(assemblable));
    onModeChange(mode === 'assemble' ? 'explore' : 'assemble');
    applyCameraPreset('top');
  };

  const handleAutoPlaceNext = () => {
    if (!assemblyState.selectedTrayPartId) return;
    const nextAsm = placePartOnFootprint(assemblyState, assemblyState.selectedTrayPartId);
    setAssemblyState(nextAsm);
    soundEngine.playSolderSnap();
    if (nextAsm.completed) {
      soundEngine.playSuccessChime();
      onCelebrate(ed.assembleCompleteTitle, profile.silkTitle, 150);
    }
  };

  const handleExport3DRender = useCallback(() => {
    const renderer = rendererRef.current;
    const scene = sceneRef.current;
    const camera = cameraRef.current;
    if (!renderer || !scene || !camera) return;
    soundEngine.playUiClick();
    if (renderer.shadowMap.enabled) {
      renderer.shadowMap.needsUpdate = true;
    }
    // Synchronous render + immediate toDataURL readback guarantees a crisp, non-blank PNG even with preserveDrawingBuffer: false
    renderer.render(scene, camera);
    try {
      const dataUrl = renderer.domElement.toDataURL('image/png');
      setRenderCapture({
        dataUrl,
        filename: `${activeBoard.id}-3d-render.png`,
        title: `${activeBoard.name} — 3D Studio Render`,
        width: renderer.domElement.width,
        height: renderer.domElement.height,
      });
    } catch {
      // ignore if canvas readback restricted
    }
  }, [activeBoard.id, activeBoard.name]);

  return (
    <section
      id="boards"
      data-testid="hero-3d-section"
      className="scroll-mt-14 relative w-full overflow-hidden border-b border-[#DDD4C4] dark:border-[#1E232E]"
    >
      {/* Full-Bleed Interactive 3D Stage */}
      <div className="relative w-full h-[60vh] min-h-[450px] sm:h-[72vh] sm:min-h-[530px] max-h-[740px] select-none bg-[#EAE3D5] dark:bg-[#07080A]">
        <div ref={mountRef} data-testid="hero-3d-canvas" className="absolute inset-0 w-full h-full" />

        {/* Projected 3D Labels Overlay */}
        {showLabels && mode === 'explore' && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden z-10">
            {projectedPins.map(
              (pin) =>
                pin.visible && (
                  <button
                    key={pin.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playUiClick();
                      onSelectPart(pin.id);
                    }}
                    style={{
                      transform: `translate(${Math.round(pin.x)}px, ${Math.round(pin.y)}px) translate(-50%, -100%)`,
                    }}
                    className={`pointer-events-auto absolute top-0 left-0 px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold border shadow-sm transition-colors ${
                      selectedPartId === pin.id
                        ? 'bg-[#0F2143] text-[#FAF7F1] border-[#0F2143] dark:bg-[#5294FF] dark:text-[#07080A] dark:border-[#5294FF]'
                        : 'bg-[#FAF7F1]/95 text-[#0F2143] border-[#C6BAA6] hover:bg-white dark:bg-[#0E1015]/95 dark:text-[#F5F2EB] dark:border-[#323949]'
                    }`}
                  >
                    {pin.label}
                  </button>
                ),
            )}
          </div>
        )}

        {/* Hover Hint Pill / Subtle Interactive Cue */}
        {mode === 'explore' && (
          <div className="pointer-events-none hidden md:flex items-center gap-2 absolute top-5 right-5 z-20 px-3 py-1.5 rounded-full bg-[#FAF7F1]/95 dark:bg-[#0E1015]/95 border border-[#C6BAA6] dark:border-[#323949] text-xs font-medium text-[#0F2143] dark:text-[#F5F2EB] shadow-sm">
            {hoveredPart ? (
              <>
                <span className="font-semibold">{hoveredPart.name}</span>
                <span className="text-[#4D5E78] dark:text-[#9BA4B5]">— {ed.clickForDetails}</span>
              </>
            ) : (
              <span className="text-[#4D5E78] dark:text-[#9BA4B5]">
                {ed.dragToRotate} · {ed.clickForDetails}
              </span>
            )}
          </div>
        )}

        {/* TOP-LEFT FLOATING EDITORIAL STACK */}
        <div className="absolute top-3 left-3 sm:top-6 sm:left-6 z-20 flex flex-col gap-2.5 sm:gap-3 w-[min(340px,calc(100%-1.5rem))] pointer-events-none">
          {/* Card 1: Active Board Card */}
          <div className="pointer-events-auto rounded-2xl sm:rounded-3xl bg-[#F7F3EA]/96 dark:bg-[#0E1015]/95 border border-[#DDD4C4] dark:border-[#252B37] px-4 py-3 sm:px-5 sm:py-4 shadow-[0_12px_32px_rgba(15,33,67,0.12)] dark:shadow-[0_12px_36px_rgba(0,0,0,0.65)]">
            <div className="flex items-center justify-between text-[10px] font-mono font-semibold uppercase tracking-[0.14em] text-[#4D5E78] dark:text-[#9BA4B5] mb-1">
              <span>
                {profile.maker} · {profile.year}
              </span>
              <span className="tabular-nums">
                {String(boardIndex + 1).padStart(2, '0')} / {String(boards.length).padStart(2, '0')}
              </span>
            </div>

            <h1
              data-testid="hero-board-title"
              className="font-serif text-[21px] sm:text-[30px] leading-[1.12] font-medium tracking-tight text-[#0F2143] dark:text-[#F5F2EB]"
            >
              {activeBoard.name.replace(/\s*\([^)]*\)/g, '')}
            </h1>

            {!selectedPart && mode === 'explore' && (
              <>
                <p className="mt-1.5 sm:mt-2 text-[12px] sm:text-[13px] leading-relaxed text-[#4D5E78] dark:text-[#A5AEBE] line-clamp-2 sm:line-clamp-none">
                  {pickEditorialText(profile.tagline, lang)}
                </p>

                <div className="mt-3 sm:mt-4 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    data-testid="hero-open-workbench-btn"
                    onClick={onOpenWorkbench}
                    className="inline-flex items-center gap-1.5 sm:gap-2 px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-full bg-[#0F2143] hover:bg-[#17305F] dark:bg-[#F5F2EB] dark:hover:bg-white text-[#FAF7F1] dark:text-[#07080A] text-xs font-semibold shadow-xs"
                  >
                    <FlaskConical className="w-3.5 h-3.5" />
                    <span>{ed.openWorkbench}</span>
                  </button>

                  <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-full bg-[#EFE8DB] dark:bg-[#171B24] border border-[#DDD4C4] dark:border-[#282E3B] text-[11px] font-medium text-[#4D5E78] dark:text-[#B5BECD]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#0E7D56] dark:bg-[#26C485]" />
                    {profile.difficulty}
                  </span>
                </div>
              </>
            )}
          </div>

          {/* Card 2A: Part Inspector Card */}
          {mode === 'explore' && selectedPart && (
            <div
              data-testid="hero-part-inspector"
              className="pointer-events-auto rounded-3xl bg-[#F7F3EA]/96 dark:bg-[#0E1015]/96 border border-[#DDD4C4] dark:border-[#252B37] px-5 py-4 shadow-[0_14px_34px_rgba(15,33,67,0.14)] dark:shadow-[0_14px_36px_rgba(0,0,0,0.7)]"
            >
              <div className="flex items-center justify-between text-[10px] font-mono font-semibold uppercase tracking-[0.14em] text-[#4D5E78] dark:text-[#9BA4B5]">
                <span>{ed.partLabel}</span>
                <div className="flex items-center gap-2.5">
                  <span className="tabular-nums">
                    {String(selectedPartIndex + 1).padStart(2, '0')} /{' '}
                    {String(profile.parts.length).padStart(2, '0')}
                  </span>
                  <button
                    type="button"
                    data-testid="hero-close-part-btn"
                    onClick={() => {
                      soundEngine.playUiClick();
                      onSelectPart(null);
                      applyCameraPreset('iso');
                    }}
                    aria-label="Close part details"
                    className="p-0.5 rounded-md text-[#4D5E78] dark:text-[#9BA4B5] hover:text-[#0F2143] dark:hover:text-[#F5F2EB]"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <h2 className="mt-2 font-serif text-[22px] leading-snug font-semibold text-[#0F2143] dark:text-[#F5F2EB]">
                {selectedPart.name}
              </h2>

              <p className="mt-2 text-[13px] leading-relaxed text-[#344663] dark:text-[#B5BECD]">
                {pickEditorialText(selectedPart.description, lang)}
              </p>

              <div className="mt-4 pt-3 border-t border-[#E2D9C9] dark:border-[#232833] flex items-center justify-between gap-3">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    data-testid="hero-part-prev-btn"
                    onClick={() => stepSelectedPart(-1)}
                    aria-label="Previous part"
                    className="w-8 h-8 rounded-full border border-[#C6BAA6] dark:border-[#323949] bg-white/80 dark:bg-[#151821] hover:bg-white dark:hover:bg-[#1D222E] flex items-center justify-center text-[#0F2143] dark:text-[#F5F2EB]"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    data-testid="hero-part-next-btn"
                    onClick={() => stepSelectedPart(1)}
                    aria-label="Next part"
                    className="w-8 h-8 rounded-full border border-[#C6BAA6] dark:border-[#323949] bg-white/80 dark:bg-[#151821] hover:bg-white dark:hover:bg-[#1D222E] flex items-center justify-center text-[#0F2143] dark:text-[#F5F2EB]"
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <span className="text-[11px] leading-tight text-right text-[#62738E] dark:text-[#848E9F]">
                  {ed.dragToRotate}
                  <br />
                  {ed.pinchToZoom}
                </span>
              </div>
            </div>
          )}

          {/* Card 2B: Find-the-Part Quiz HUD */}
          {mode === 'quiz' && (
            <div
              data-testid="hero-quiz-hud"
              className="pointer-events-auto rounded-3xl bg-[#F7F3EA]/96 dark:bg-[#0E1015]/96 border border-[#DDD4C4] dark:border-[#252B37] px-5 py-4 shadow-lg"
            >
              <div className="flex items-center justify-between text-[10px] font-mono font-semibold uppercase tracking-[0.14em] text-[#1E56C5] dark:text-[#5294FF]">
                <span>
                  {ed.findPartBtn.toUpperCase()} ·{' '}
                  {Math.min(quizState.currentIndex + 1, quizState.partIds.length)} /{' '}
                  {quizState.partIds.length}
                </span>
                <button
                  type="button"
                  onClick={() => onModeChange('explore')}
                  aria-label="Exit quiz"
                  className="text-[#4D5E78] dark:text-[#9BA4B5] hover:text-[#0F2143] dark:hover:text-[#F5F2EB]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {quizState.completed ? (
                <div className="mt-2.5 space-y-2.5">
                  <div className="flex items-center gap-2 text-[#0E7D56] dark:text-[#26C485]">
                    <CheckCircle2 className="w-5 h-5" />
                    <h2 className="font-serif text-xl font-semibold">{ed.quizCompleteTitle}</h2>
                  </div>
                  <p className="text-xs text-[#344663] dark:text-[#B5BECD]">
                    {quizState.firstTryCount} / {quizState.partIds.length}
                  </p>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setQuizState(createQuizState(profile.parts.map((p) => p.id)))}
                      className="px-3.5 py-2 rounded-full bg-[#0F2143] dark:bg-[#5294FF] text-[#FAF7F1] dark:text-[#07080A] text-xs font-semibold"
                    >
                      {ed.quizPlayAgain}
                    </button>
                    <button
                      type="button"
                      onClick={() => onModeChange('explore')}
                      className="px-3.5 py-2 rounded-full border border-[#C6BAA6] dark:border-[#323949] text-xs font-semibold text-[#0F2143] dark:text-[#F5F2EB]"
                    >
                      {ed.backToBoard}
                    </button>
                  </div>
                </div>
              ) : activeQuizPart ? (
                <div className="mt-2">
                  <p className="text-xs text-[#4D5E78] dark:text-[#9BA4B5]">{ed.quizPrompt}</p>
                  <h2 className="mt-1 font-serif text-xl font-semibold text-[#0F2143] dark:text-[#F5F2EB]">
                    {activeQuizPart.name}
                  </h2>

                  {quizState.lastFeedback === 'wrong' && (
                    <p className="mt-2 text-xs font-medium text-[#C53045] dark:text-[#F25769]">
                      {ed.quizWrong}
                    </p>
                  )}

                  {quizState.hintVisible && (
                    <p className="mt-2 px-3 py-2 rounded-xl bg-[#EFE8DB] dark:bg-[#171B24] text-xs text-[#0F2143] dark:text-[#F5F2EB]">
                      <span className="font-semibold">{ed.quizHint}:</span>{' '}
                      {pickEditorialText(activeQuizPart.quizHint, lang)}
                    </p>
                  )}

                  <div className="mt-3.5 flex items-center gap-2">
                    <button
                      type="button"
                      data-testid="quiz-hint-btn"
                      onClick={() => setQuizState((s) => revealQuizHint(s))}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#C6BAA6] dark:border-[#323949] bg-white dark:bg-[#151821] text-xs font-semibold text-[#0F2143] dark:text-[#F5F2EB]"
                    >
                      <HelpCircle className="w-3.5 h-3.5" />
                      <span>{ed.quizHint}</span>
                    </button>
                    <button
                      type="button"
                      data-testid="quiz-skip-btn"
                      onClick={() => setQuizState((s) => skipQuizPart(s))}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#C6BAA6] dark:border-[#323949] bg-white dark:bg-[#151821] text-xs font-semibold text-[#4D5E78] dark:text-[#9BA4B5]"
                    >
                      <SkipForward className="w-3.5 h-3.5" />
                      <span>{ed.quizSkip}</span>
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          )}

          {/* Card 2C: Assemble-It Teardown & Solder Tray HUD */}
          {mode === 'assemble' && (
            <div
              data-testid="hero-assemble-hud"
              className="pointer-events-auto rounded-3xl bg-[#F7F3EA]/96 dark:bg-[#0E1015]/96 border border-[#DDD4C4] dark:border-[#252B37] px-5 py-4 shadow-lg"
            >
              <div className="flex items-center justify-between text-[10px] font-mono font-semibold uppercase tracking-[0.14em] text-[#0E7D56] dark:text-[#26C485]">
                <span>
                  {ed.assembleBtn.toUpperCase()} · {assemblyProgress.placed} / {assemblyProgress.total} ({assemblyProgress.percent}%)
                </span>
                <button
                  type="button"
                  onClick={() => onModeChange('explore')}
                  aria-label="Exit assembly"
                  className="text-[#4D5E78] dark:text-[#9BA4B5] hover:text-[#0F2143] dark:hover:text-[#F5F2EB]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {assemblyState.completed ? (
                <div className="mt-2.5 space-y-2.5">
                  <h2 className="font-serif text-xl font-semibold text-[#0F2143] dark:text-[#F5F2EB]">
                    {ed.assembleCompleteTitle}
                  </h2>
                  <p className="text-xs text-[#344663] dark:text-[#B5BECD]">
                    {assemblyProgress.placed} / {assemblyProgress.total}
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const assemblable = profile.parts
                          .filter((p) => p.assemblable !== false)
                          .map((p) => p.id);
                        setAssemblyState(createAssemblyState(assemblable));
                      }}
                      className="px-3.5 py-2 rounded-full bg-[#0F2143] dark:bg-[#26C485] text-[#FAF7F1] dark:text-[#07080A] text-xs font-semibold"
                    >
                      {ed.assembleAgain}
                    </button>
                    <button
                      type="button"
                      onClick={() => onModeChange('explore')}
                      className="px-3.5 py-2 rounded-full border border-[#C6BAA6] dark:border-[#323949] text-xs font-semibold text-[#0F2143] dark:text-[#F5F2EB]"
                    >
                      {ed.doneLabel}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-2">
                  <p className="text-xs text-[#4D5E78] dark:text-[#9BA4B5]">{ed.assemblePrompt}</p>

                  <div className="mt-2.5 flex flex-wrap gap-1.5 max-h-[124px] overflow-y-auto pr-1">
                    {assemblyState.allPartIds.map((pid) => {
                      const part = profile.parts.find((p) => p.id === pid);
                      if (!part) return null;
                      const isPlaced = assemblyState.placedPartIds.includes(pid);
                      const isPicked = assemblyState.selectedTrayPartId === pid;
                      return (
                        <button
                          key={pid}
                          type="button"
                          disabled={isPlaced}
                          onClick={() => {
                            soundEngine.playUiClick();
                            setAssemblyState((s) => selectTrayPart(s, pid));
                          }}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                            isPlaced
                              ? 'bg-[#E5F4EE] dark:bg-[#0E281E] text-[#0E7D56] dark:text-[#26C485] border-[#B6E2CF] dark:border-[#1E4B39] line-through opacity-75'
                              : isPicked
                                ? 'bg-[#0F2143] dark:bg-[#26C485] text-[#FAF7F1] dark:text-[#07080A] border-[#0F2143] dark:border-[#26C485]'
                                : 'bg-white dark:bg-[#151821] text-[#0F2143] dark:text-[#F5F2EB] border-[#C6BAA6] dark:border-[#323949]'
                          }`}
                        >
                          {part.shortLabel}
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-[#E2D9C9] dark:border-[#232833] flex items-center justify-between gap-2">
                    <button
                      type="button"
                      data-testid="assemble-auto-place-btn"
                      onClick={handleAutoPlaceNext}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#0E7D56] hover:bg-[#0B6646] dark:bg-[#26C485] text-white dark:text-[#07080A] text-xs font-semibold"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{ed.assembleSnap}</span>
                    </button>
                    {assemblyState.wrongFootprintId && (
                      <span className="text-[11px] font-medium text-[#C53045] dark:text-[#F25769]">
                        {ed.assembleWrongPad}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* FLOATING BOTTOM-CENTER CAMERA & INTERACTION PILL DOCK */}
        <div className="absolute bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 z-20 w-[calc(100%-1.25rem)] sm:w-auto max-w-[calc(100%-1.25rem)]">
          <div className="flex flex-wrap sm:flex-nowrap items-center justify-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-2xl sm:rounded-full bg-[#F7F3EA]/96 dark:bg-[#0E1015]/96 border border-[#DDD4C4] dark:border-[#2A303E] shadow-[0_10px_28px_rgba(15,33,67,0.16)] dark:shadow-[0_10px_32px_rgba(0,0,0,0.7)]">
            {(
              [
                { id: 'iso', label: ed.camIso },
                { id: 'top', label: ed.camTop },
                { id: 'bottom', label: ed.camBottom },
                { id: 'front', label: ed.camFront },
              ] as Array<{ id: CameraPreset; label: string }>
            ).map((preset) => (
              <button
                key={preset.id}
                type="button"
                data-testid={`hero-cam-${preset.id}`}
                onClick={() => {
                  soundEngine.playUiClick();
                  applyCameraPreset(preset.id);
                }}
                className={`px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-full text-[11px] sm:text-xs font-medium whitespace-nowrap ${
                  cameraPreset === preset.id
                    ? 'bg-[#E5EEF9] dark:bg-[#1B2A47] text-[#0F2143] dark:text-[#86B4FF] font-semibold'
                    : 'text-[#4D5E78] dark:text-[#9BA4B5] hover:text-[#0F2143] dark:hover:text-[#F5F2EB]'
                }`}
              >
                {preset.label}
              </button>
            ))}

            <div className="hidden sm:block h-4 w-px bg-[#D7CEBE] dark:bg-[#272D3B] mx-0.5 shrink-0" />

            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                nudgeZoom(1.16);
              }}
              title="Zoom Out (or Ctrl + Scroll)"
              aria-label="Zoom out"
              className="p-1.5 rounded-full text-[#4D5E78] dark:text-[#9BA4B5] hover:text-[#0F2143] dark:hover:text-[#F5F2EB]"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                nudgeZoom(0.84);
              }}
              title="Zoom In (or Ctrl + Scroll)"
              aria-label="Zoom in"
              className="p-1.5 rounded-full text-[#4D5E78] dark:text-[#9BA4B5] hover:text-[#0F2143] dark:hover:text-[#F5F2EB]"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>

            <div className="hidden sm:block h-4 w-px bg-[#D7CEBE] dark:bg-[#272D3B] mx-0.5 shrink-0" />

            <button
              type="button"
              data-testid="hero-rotate-toggle"
              onClick={() => {
                soundEngine.playUiClick();
                setAutoRotate((v) => !v);
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap ${
                autoRotate
                  ? 'bg-[#DCE8F8] dark:bg-[#1A2D4F] text-[#0F2143] dark:text-[#7BB0FF] font-semibold'
                  : 'text-[#4D5E78] dark:text-[#9BA4B5] hover:text-[#0F2143] dark:hover:text-[#F5F2EB]'
              }`}
            >
              <RotateCw className={`w-3.5 h-3.5 ${autoRotate ? 'animate-spin' : ''}`} />
              <span>{ed.rotateBtn}</span>
            </button>

            <button
              type="button"
              data-testid="hero-labels-toggle"
              onClick={() => {
                soundEngine.playUiClick();
                setShowLabels((v) => !v);
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap ${
                showLabels
                  ? 'bg-[#DCE8F8] dark:bg-[#1A2D4F] text-[#0F2143] dark:text-[#7BB0FF] font-semibold'
                  : 'text-[#4D5E78] dark:text-[#9BA4B5] hover:text-[#0F2143] dark:hover:text-[#F5F2EB]'
              }`}
            >
              <Tag className="w-3.5 h-3.5" />
              <span>{ed.labelsBtn}</span>
            </button>

            <button
              type="button"
              data-testid="hero-render-png-btn"
              onClick={handleExport3DRender}
              title="Export 3D Studio Render (PNG)"
              aria-label="Export 3D Studio Render PNG"
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap text-[#4D5E78] dark:text-[#9BA4B5] hover:text-[#0F2143] dark:hover:text-[#F5F2EB]"
            >
              <Camera className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Render PNG</span>
            </button>

            <div className="hidden sm:block h-4 w-px bg-[#D7CEBE] dark:bg-[#272D3B] mx-0.5 shrink-0" />

            <button
              type="button"
              data-testid="hero-quiz-btn"
              onClick={handleStartQuiz}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border ${
                mode === 'quiz'
                  ? 'bg-[#1E56C5] text-white border-[#1E56C5] dark:bg-[#5294FF] dark:text-[#07080A] dark:border-[#5294FF]'
                  : 'bg-white/85 dark:bg-[#151922] text-[#0F2143] dark:text-[#F5F2EB] border-[#C6BAA6] dark:border-[#323949] hover:bg-white dark:hover:bg-[#1D2330]'
              }`}
            >
              <Crosshair className="w-3.5 h-3.5" />
              <span>{ed.findPartBtn}</span>
            </button>

            <button
              type="button"
              data-testid="hero-assemble-btn"
              onClick={handleStartAssemble}
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shadow-xs ${
                mode === 'assemble'
                  ? 'bg-[#0E7D56] text-white dark:bg-[#26C485] dark:text-[#07080A]'
                  : 'bg-[#0F2143] hover:bg-[#17305F] dark:bg-[#26C485] dark:hover:bg-[#35D494] text-[#FAF7F1] dark:text-[#07080A]'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>{ed.assembleBtn}</span>
            </button>
          </div>
        </div>
      </div>

      {/* BELOW-HERO HORIZONTAL BOARD CAROUSEL DOCK WITH FAMILY FILTERS + ARROWS */}
      <div className="bg-[#FAF7F1] dark:bg-[#07080A] py-4 sm:py-5 px-4 sm:px-6 border-t border-[#E6DEC9] dark:border-[#1B202B]">
        <div className="max-w-[1280px] mx-auto min-w-0 space-y-3">
          {/* Compact Category Filter Strip + Quick Prev/Next Controls */}
          <div className="flex items-center justify-between gap-2 min-w-0">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar max-w-full pb-0.5">
              {(
                [
                  { id: 'all', label: `All (${boards.length})` },
                  { id: 'arduino', label: 'Arduino' },
                  { id: 'esp', label: 'ESP32 / Wi-Fi' },
                  { id: 'pi-ai', label: 'Raspberry Pi · AI' },
                  { id: 'mobo', label: 'PC ATX' },
                ] as const
              ).map((chip) => {
                const active = boardFilter === chip.id;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playUiClick();
                      setBoardFilter(chip.id);
                    }}
                    className={`px-3 py-1 rounded-full text-[11px] font-semibold border transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#0F2143] text-[#FAF7F1] border-[#0F2143] dark:bg-[#5294FF] dark:text-[#07080A] dark:border-[#5294FF]'
                        : 'bg-white dark:bg-[#0E1015] text-[#4D5E78] dark:text-[#9BA4B5] border-[#DDD4C4] dark:border-[#232833] hover:text-[#0F2143] dark:hover:text-[#F5F2EB]'
                    }`}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>

            <div className="hidden sm:flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => scrollCarouselBy(-320)}
                aria-label="Scroll boards left"
                className="w-7 h-7 rounded-full border border-[#DDD4C4] dark:border-[#282F3D] bg-white dark:bg-[#0E1015] hover:bg-[#EFE8DB] dark:hover:bg-[#171C27] flex items-center justify-center text-[#0F2143] dark:text-[#F5F2EB]"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollCarouselBy(320)}
                aria-label="Scroll boards right"
                className="w-7 h-7 rounded-full border border-[#DDD4C4] dark:border-[#282F3D] bg-white dark:bg-[#0E1015] hover:bg-[#EFE8DB] dark:hover:bg-[#171C27] flex items-center justify-center text-[#0F2143] dark:text-[#F5F2EB]"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div
            ref={carouselRef}
            data-testid="hero-board-carousel"
            className="flex items-stretch gap-2 overflow-x-auto no-scrollbar scroll-smooth p-2 pr-14 sm:pr-4 rounded-3xl bg-[#F5F0E6] dark:bg-[#0E1015] border border-[#DDD4C4] dark:border-[#232833] shadow-[0_6px_22px_rgba(15,33,67,0.06)] dark:shadow-none"
          >
            {filteredBoards.map((board) => {
              const isSelected = board.id === activeBoard.id;
              return (
                <button
                  key={board.id}
                  type="button"
                  data-testid={`board-carousel-item-${board.id}`}
                  onClick={() => {
                    soundEngine.playUiClick();
                    onSelectBoard(board);
                  }}
                  className={`group relative shrink-0 w-[134px] sm:w-[148px] flex flex-col items-center justify-between gap-1.5 px-3 pt-2.5 pb-3.5 rounded-2xl border text-center transition-all ${
                    isSelected
                      ? 'bg-white dark:bg-[#151923] border-[#C6BAA6] dark:border-[#3A4356] shadow-sm text-[#0F2143] dark:text-[#F5F2EB]'
                      : 'bg-transparent border-transparent hover:bg-white/60 dark:hover:bg-[#131720] text-[#4D5E78] dark:text-[#9BA4B5] hover:text-[#0F2143] dark:hover:text-[#F5F2EB]'
                  }`}
                >
                  <div className="h-[62px] flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
                    <BoardThumbnail board={board} size={58} frameless />
                  </div>
                  <span className="text-[12px] font-semibold leading-tight line-clamp-2">
                    {board.shortName}
                  </span>
                  {isSelected && (
                    <span className="absolute bottom-1.5 left-1/2 -translate-x-1/2 w-6 h-[2.5px] rounded-full bg-[#0F2143] dark:bg-[#5294FF]" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <RenderPreviewModal capture={renderCapture} onClose={() => setRenderCapture(null)} />
    </section>
  );
});
Hero3DBoardShowcase.displayName = 'Hero3DBoardShowcase';
