import type { BoardSpec } from '../types/hardware';

/**
 * Thumbnail state & hero interaction coordination.
 * BoardThumbnail renders ultra-crisp, zero-VRAM vector PCB artwork directly so background
 * offscreen WebGL contexts never compete with or stall the Hero 3D WebGL stage.
 */

const thumbnailCache = new Map<string, string>();

export function shouldSkipOffscreen3DThumbnails(): boolean {
  return true;
}

export function setHero3DInteracting(_active: boolean): void {
  // Hero 3D keeps exclusive GPU priority with zero background WebGL context contention.
}

export function getCachedBoard3DThumbnail(boardId: string): string | null {
  return thumbnailCache.get(boardId) ?? null;
}

export function requestBoard3DThumbnail(
  _board: BoardSpec,
  _onReady: (url: string) => void,
): () => void {
  return () => {};
}
