/**
 * Pure adaptive performance governor for the 3D Hero Stage and background thumbnail queue.
 * Keeps camera orbit/zoom silky-smooth at 60fps across laptops, integrated GPUs, and mobile devices
 * by automatically dialing down WebGL pixel ratio if sustained frame times exceed budget.
 */

export interface AdaptiveDprState {
  currentDpr: number;
  maxDpr: number;
  minDpr: number;
  slowFrameStreak: number;
  fastFrameStreak: number;
}

export function createAdaptiveDprState(devicePixelRatio: number, isSoftwareGl: boolean): AdaptiveDprState {
  if (isSoftwareGl) {
    return {
      currentDpr: 1,
      maxDpr: 1,
      minDpr: 1,
      slowFrameStreak: 0,
      fastFrameStreak: 0,
    };
  }
  const capped = Math.max(1, Math.min(devicePixelRatio || 1, 1.5));
  return {
    currentDpr: capped,
    maxDpr: capped,
    minDpr: 0.85,
    slowFrameStreak: 0,
    fastFrameStreak: 0,
  };
}

/**
 * Feeds a measured render frame duration (ms) into the governor.
 * Steps DPR down quickly when frames exceed 26ms (< ~38fps) during interaction,
 * and gently recovers only after sustained sub-15ms headroom.
 */
export function stepAdaptiveDpr(
  state: AdaptiveDprState,
  frameMs: number,
): { nextState: AdaptiveDprState; dprChanged: boolean } {
  if (state.maxDpr <= state.minDpr) {
    return { nextState: state, dprChanged: false };
  }

  // Ignore abnormal pauses (e.g., tab switch or first frame after idle)
  if (frameMs <= 0 || frameMs > 250) {
    return { nextState: state, dprChanged: false };
  }

  if (frameMs > 26) {
    const slowStreak = state.slowFrameStreak + 1;
    if (slowStreak >= 3 && state.currentDpr > state.minDpr) {
      const lowered = Number(Math.max(state.minDpr, state.currentDpr - 0.25).toFixed(2));
      return {
        nextState: {
          ...state,
          currentDpr: lowered,
          slowFrameStreak: 0,
          fastFrameStreak: 0,
        },
        dprChanged: lowered !== state.currentDpr,
      };
    }
    return {
      nextState: { ...state, slowFrameStreak: slowStreak, fastFrameStreak: 0 },
      dprChanged: false,
    };
  }

  if (frameMs < 14 && state.currentDpr < state.maxDpr) {
    const fastStreak = state.fastFrameStreak + 1;
    if (fastStreak >= 45) {
      const raised = Number(Math.min(state.maxDpr, state.currentDpr + 0.15).toFixed(2));
      return {
        nextState: {
          ...state,
          currentDpr: raised,
          slowFrameStreak: 0,
          fastFrameStreak: 0,
        },
        dprChanged: raised !== state.currentDpr,
      };
    }
    return {
      nextState: { ...state, slowFrameStreak: 0, fastFrameStreak: fastStreak },
      dprChanged: false,
    };
  }

  return {
    nextState: { ...state, slowFrameStreak: 0, fastFrameStreak: 0 },
    dprChanged: false,
  };
}

/**
 * Determines whether background offscreen 3D thumbnail rendering is safe to run
 * without competing with active user orbiting, dragging, or scrolling.
 */
export function canRunBackgroundThumbnailWork(params: {
  nowMs: number;
  lastUserActivityMs: number;
  isHero3DInteracting: boolean;
  isDocumentHidden: boolean;
  quietWindowMs?: number;
}): boolean {
  if (params.isDocumentHidden) return false;
  if (params.isHero3DInteracting) return false;
  const quiet = params.quietWindowMs ?? 800;
  return params.nowMs - params.lastUserActivityMs >= quiet;
}
