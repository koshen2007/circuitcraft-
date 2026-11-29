import * as THREE from 'three';
import type { BoardSpec } from '../types/hardware';
import { getBoardAnatomy } from '../data/boardAnatomy';
import { canRunBackgroundThumbnailWork } from './hero3dPerf';
import { buildCompleteRealisticBoard, disposeObjectTree } from './pcb3dBuilder';

/**
 * Zero-Stutter Offscreen Real 3D Isometric Board Thumbnail Renderer.
 * - Strictly yields whenever the user is orbiting 3D, dragging, scrolling, or moving the pointer.
 * - Uses lightweight 3-point studio lighting (no heavy PMREM dual-context compile stall).
 * - Encodes asynchronously via canvas.toBlob() -> ObjectURL instead of synchronous toDataURL() GPU stalls.
 * - Auto-disposes the offscreen WebGL context once the queue completes so zero extra VRAM is held.
 */

const thumbnailCache = new Map<string, string>();
const listeners = new Map<string, Set<(url: string) => void>>();
const renderQueue: BoardSpec[] = [];
let queueScheduled = false;
let encodingInFlight = false;
let activityTrackingInit = false;
let lastUserActivityMs = 0;
let hero3DInteracting = false;
let disposeTimerId = 0;

let sharedRenderer: THREE.WebGLRenderer | null = null;
let sharedScene: THREE.Scene | null = null;
let sharedCamera: THREE.PerspectiveCamera | null = null;
let sharedBoardHolder: THREE.Group | null = null;

/**
 * Mobile GPUs suffer severe compositor freezes & context thrashing when a second offscreen
 * WebGL context runs alongside the interactive Hero 3D stage. On mobile/coarse-pointer devices,
 * BoardThumbnail renders an instant, crisp miniature PCB SVG instead.
 */
export function shouldSkipOffscreen3DThumbnails(): boolean {
  if (typeof window === 'undefined') return true;
  const narrow = window.innerWidth < 768;
  const coarse =
    typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  return narrow || coarse;
}

/**
 * Called by Hero3DBoardShowcase whenever the user is orbiting, zooming, or running a camera transition
 * so background thumbnail generation never competes for GPU or main-thread time.
 */
export function setHero3DInteracting(active: boolean): void {
  hero3DInteracting = active;
  if (active) {
    lastUserActivityMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
  }
}

function initActivityTracker(): void {
  if (activityTrackingInit || typeof window === 'undefined') return;
  activityTrackingInit = true;
  const markActive = () => {
    lastUserActivityMs = performance.now();
  };
  window.addEventListener('pointerdown', markActive, { passive: true, capture: true });
  window.addEventListener('pointermove', markActive, { passive: true, capture: true });
  window.addEventListener('wheel', markActive, { passive: true, capture: true });
  window.addEventListener('scroll', markActive, { passive: true, capture: true });
  window.addEventListener('touchstart', markActive, { passive: true, capture: true });
  window.addEventListener('touchmove', markActive, { passive: true, capture: true });
  window.addEventListener('keydown', markActive, { passive: true, capture: true });
}

function scheduleIdle(cb: () => void, delayMs = 120): void {
  if (typeof window === 'undefined') return;
  const ric = (window as unknown as {
    requestIdleCallback?: (fn: () => void, opts?: { timeout: number }) => number;
  }).requestIdleCallback;
  window.setTimeout(() => {
    if (typeof ric === 'function') {
      ric(() => cb(), { timeout: 600 });
    } else {
      cb();
    }
  }, delayMs);
}

function disposeOffscreenStudio(): void {
  if (!sharedRenderer) return;
  if (sharedBoardHolder) {
    while (sharedBoardHolder.children.length > 0) {
      const child = sharedBoardHolder.children[0];
      sharedBoardHolder.remove(child);
      disposeObjectTree(child);
    }
  }
  sharedRenderer.dispose();
  try {
    sharedRenderer.forceContextLoss();
  } catch {
    // ignore
  }
  sharedRenderer = null;
  sharedScene = null;
  sharedCamera = null;
  sharedBoardHolder = null;
}

function scheduleAutoDispose(): void {
  if (typeof window === 'undefined') return;
  if (disposeTimerId) window.clearTimeout(disposeTimerId);
  disposeTimerId = window.setTimeout(() => {
    disposeTimerId = 0;
    if (renderQueue.length === 0 && !encodingInFlight) {
      disposeOffscreenStudio();
    }
  }, 1800);
}

function ensureOffscreenStudio(): boolean {
  if (disposeTimerId && typeof window !== 'undefined') {
    window.clearTimeout(disposeTimerId);
    disposeTimerId = 0;
  }
  if (sharedRenderer && sharedScene && sharedCamera && sharedBoardHolder) {
    return true;
  }
  if (typeof document === 'undefined') return false;

  try {
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
      powerPreference: 'low-power',
    });
    renderer.setPixelRatio(1);
    renderer.setSize(192, 140);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();

    // Crisp 3-point studio lights tuned for rich PCB color & metallic legibility without white glare
    const hemi = new THREE.HemisphereLight(0xfffdf8, 0x3b4a62, 1.05);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff7ea, 1.62);
    key.position.set(5.6, 8.8, 5.2);
    scene.add(key);

    const rim = new THREE.DirectionalLight(0xd4e5ff, 0.78);
    rim.position.set(-5.8, 5.2, -5.2);
    scene.add(rim);

    const camera = new THREE.PerspectiveCamera(28, 200 / 146, 0.1, 60);
    const holder = new THREE.Group();
    scene.add(holder);

    sharedRenderer = renderer;
    sharedScene = scene;
    sharedCamera = camera;
    sharedBoardHolder = holder;
    return true;
  } catch {
    return false;
  }
}

function renderSingleBoardSnapshotAsync(board: BoardSpec, onDone: (url: string | null) => void): void {
  if (!ensureOffscreenStudio()) {
    onDone(null);
    return;
  }
  if (!sharedRenderer || !sharedScene || !sharedCamera || !sharedBoardHolder) {
    onDone(null);
    return;
  }

  while (sharedBoardHolder.children.length > 0) {
    const child = sharedBoardHolder.children[0];
    sharedBoardHolder.remove(child);
    disposeObjectTree(child);
  }

  const profile = getBoardAnatomy(board);
  const { root } = buildCompleteRealisticBoard(profile, {
    includeFootprints: false,
    includeContactShadow: true,
    detailLevel: 'thumbnail',
  });
  sharedBoardHolder.add(root);

  const span = Math.max(profile.pcbW, profile.pcbD * 1.18);
  const dist = span * 1.42;
  sharedCamera.position.set(-dist * 0.64, dist * 0.84, dist * 0.86);
  sharedCamera.lookAt(0, 0.14, 0);
  sharedCamera.updateProjectionMatrix();

  sharedRenderer.render(sharedScene, sharedCamera);

  const cleanupBoard = () => {
    if (!sharedBoardHolder) return;
    while (sharedBoardHolder.children.length > 0) {
      const child = sharedBoardHolder.children[0];
      sharedBoardHolder.remove(child);
      disposeObjectTree(child);
    }
  };

  const domCanvas = sharedRenderer.domElement;
  if (typeof domCanvas.toBlob === 'function') {
    domCanvas.toBlob(
      (blob) => {
        cleanupBoard();
        if (blob) {
          onDone(URL.createObjectURL(blob));
        } else {
          onDone(null);
        }
      },
      'image/png',
    );
  } else {
    let dataUrl: string | null = null;
    try {
      dataUrl = domCanvas.toDataURL('image/png');
    } catch {
      dataUrl = null;
    }
    cleanupBoard();
    onDone(dataUrl);
  }
}

function flushNextQueuedBoard(): void {
  queueScheduled = false;
  if (encodingInFlight) return;
  if (renderQueue.length === 0) {
    scheduleAutoDispose();
    return;
  }

  const canRun = canRunBackgroundThumbnailWork({
    nowMs: performance.now(),
    lastUserActivityMs,
    isHero3DInteracting: hero3DInteracting,
    isDocumentHidden: typeof document !== 'undefined' && document.hidden,
    quietWindowMs: 550,
  });

  if (!canRun) {
    queueScheduled = true;
    scheduleIdle(flushNextQueuedBoard, 240);
    return;
  }

  const nextBoard = renderQueue.shift();
  if (!nextBoard) return;

  if (thumbnailCache.has(nextBoard.id)) {
    if (renderQueue.length > 0) {
      queueScheduled = true;
      scheduleIdle(flushNextQueuedBoard, 80);
    } else {
      scheduleAutoDispose();
    }
    return;
  }

  encodingInFlight = true;
  renderSingleBoardSnapshotAsync(nextBoard, (url) => {
    encodingInFlight = false;
    if (url) {
      thumbnailCache.set(nextBoard.id, url);
      const subs = listeners.get(nextBoard.id);
      if (subs) {
        subs.forEach((cb) => cb(url));
        listeners.delete(nextBoard.id);
      }
    }

    if (renderQueue.length > 0) {
      queueScheduled = true;
      scheduleIdle(flushNextQueuedBoard, 180);
    } else {
      scheduleAutoDispose();
    }
  });
}

export function getCachedBoard3DThumbnail(boardId: string): string | null {
  return thumbnailCache.get(boardId) ?? null;
}

export function requestBoard3DThumbnail(
  board: BoardSpec,
  onReady: (url: string) => void,
): () => void {
  if (shouldSkipOffscreen3DThumbnails()) {
    return () => {};
  }
  const cached = thumbnailCache.get(board.id);
  if (cached) {
    onReady(cached);
    return () => {};
  }

  initActivityTracker();

  let subs = listeners.get(board.id);
  if (!subs) {
    subs = new Set();
    listeners.set(board.id, subs);
  }
  subs.add(onReady);

  if (!renderQueue.some((b) => b.id === board.id)) {
    renderQueue.push(board);
  }

  if (!queueScheduled && !encodingInFlight && typeof window !== 'undefined') {
    queueScheduled = true;
    scheduleIdle(flushNextQueuedBoard, 100);
  }

  return () => {
    const cur = listeners.get(board.id);
    if (cur) {
      cur.delete(onReady);
      if (cur.size === 0) listeners.delete(board.id);
    }
  };
}
