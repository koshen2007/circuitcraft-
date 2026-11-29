/**
 * Pure state machine for the interactive 3D Board Quiz ("Find the part")
 * and 3D Board Teardown / Reassembly ("Assemble it").
 * Kept 100% framework-free for deterministic unit testing via node:test.
 */

export interface QuizState {
  partIds: string[];
  currentIndex: number;
  firstTryCount: number;
  wrongClicksOnCurrent: number;
  hintVisible: boolean;
  lastFeedback: 'idle' | 'correct' | 'wrong';
  lastClickedPartId: string | null;
  completed: boolean;
}

export function createQuizState(partIds: string[]): QuizState {
  const unique = Array.from(new Set(partIds));
  return {
    partIds: unique,
    currentIndex: 0,
    firstTryCount: 0,
    wrongClicksOnCurrent: 0,
    hintVisible: false,
    lastFeedback: 'idle',
    lastClickedPartId: null,
    completed: unique.length === 0,
  };
}

export function getActiveQuizTargetId(state: QuizState): string | null {
  if (state.completed || state.currentIndex >= state.partIds.length) return null;
  return state.partIds[state.currentIndex];
}

export function submitQuizClick(state: QuizState, clickedPartId: string): QuizState {
  if (state.completed) return state;
  const targetId = getActiveQuizTargetId(state);
  if (!targetId) return { ...state, completed: true };

  if (clickedPartId === targetId) {
    const earnedFirstTry = state.wrongClicksOnCurrent === 0 && !state.hintVisible ? 1 : 0;
    const nextIndex = state.currentIndex + 1;
    const done = nextIndex >= state.partIds.length;
    return {
      ...state,
      currentIndex: nextIndex,
      firstTryCount: state.firstTryCount + earnedFirstTry,
      wrongClicksOnCurrent: 0,
      hintVisible: false,
      lastFeedback: 'correct',
      lastClickedPartId: clickedPartId,
      completed: done,
    };
  }

  return {
    ...state,
    wrongClicksOnCurrent: state.wrongClicksOnCurrent + 1,
    lastFeedback: 'wrong',
    lastClickedPartId: clickedPartId,
  };
}

export function revealQuizHint(state: QuizState): QuizState {
  if (state.completed) return state;
  return { ...state, hintVisible: true };
}

export function skipQuizPart(state: QuizState): QuizState {
  if (state.completed) return state;
  const nextIndex = state.currentIndex + 1;
  return {
    ...state,
    currentIndex: nextIndex,
    wrongClicksOnCurrent: 0,
    hintVisible: false,
    lastFeedback: 'idle',
    lastClickedPartId: null,
    completed: nextIndex >= state.partIds.length,
  };
}

export interface AssemblyState {
  allPartIds: string[];
  placedPartIds: string[];
  selectedTrayPartId: string | null;
  wrongFootprintId: string | null;
  mistakes: number;
  completed: boolean;
}

export function createAssemblyState(partIds: string[]): AssemblyState {
  const unique = Array.from(new Set(partIds));
  return {
    allPartIds: unique,
    placedPartIds: [],
    selectedTrayPartId: unique[0] ?? null,
    wrongFootprintId: null,
    mistakes: 0,
    completed: unique.length === 0,
  };
}

export function selectTrayPart(state: AssemblyState, partId: string): AssemblyState {
  if (state.placedPartIds.includes(partId) || !state.allPartIds.includes(partId)) {
    return state;
  }
  return {
    ...state,
    selectedTrayPartId: partId,
    wrongFootprintId: null,
  };
}

export function placePartOnFootprint(state: AssemblyState, footprintPartId: string): AssemblyState {
  if (state.completed || !state.selectedTrayPartId) return state;
  if (state.placedPartIds.includes(footprintPartId)) return state;

  if (state.selectedTrayPartId === footprintPartId) {
    const nextPlaced = [...state.placedPartIds, footprintPartId];
    const remaining = state.allPartIds.filter((id) => !nextPlaced.includes(id));
    return {
      ...state,
      placedPartIds: nextPlaced,
      selectedTrayPartId: remaining[0] ?? null,
      wrongFootprintId: null,
      completed: remaining.length === 0,
    };
  }

  return {
    ...state,
    wrongFootprintId: footprintPartId,
    mistakes: state.mistakes + 1,
  };
}

export function getAssemblyProgress(state: AssemblyState): {
  placed: number;
  total: number;
  percent: number;
} {
  const total = state.allPartIds.length;
  const placed = state.placedPartIds.length;
  const percent = total === 0 ? 100 : Math.round((placed / total) * 100);
  return { placed, total, percent };
}
