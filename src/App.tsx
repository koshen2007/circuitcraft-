/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUp,
  Blocks,
  BookOpen,
  Box,
  Check,
  ChevronDown,
  Cloud,
  Compass,
  Cpu,
  Download,
  FlaskConical,
  FolderOpen,
  Gamepad2,
  Globe,
  Keyboard,
  LogIn,
  LogOut,
  Maximize2,
  Minimize2,
  Moon,
  Play,
  Redo2,
  Search,
  Square,
  Sun,
  Table2,
  Trash2,
  Undo2,
  Volume2,
  VolumeX,
  Wand2,
  X,
} from 'lucide-react';
import { BoardLessonSection } from './components/BoardLessonSection';
import { CelebrationOverlay } from './components/CelebrationOverlay';
import { CircuitWorkbenchCanvas } from './components/CircuitWorkbenchCanvas';
import { CodeLabPanel } from './components/CodeLabPanel';
import { CompareBoardsSection } from './components/CompareBoardsSection';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FloatingAiBuddy } from './components/FloatingAiBuddy';
import { GuidePanel, PinoutPanel } from './components/GuidePanel';
import { Hero3DBoardShowcase, type HeroStageMode } from './components/Hero3DBoardShowcase';
import { LiveLabBar } from './components/LiveLabBar';
import { PartsPanel } from './components/PartsPanel';
import { QuizAssemblySection } from './components/QuizAssemblySection';
import { SeoKnowledgeHubSection } from './components/SeoKnowledgeHubSection';
import { ShortcutsModal } from './components/ShortcutsModal';
import { SimulationConsole } from './components/SimulationConsole';

import type { AuthModalMode } from './components/AuthModal';
const AuthModal = lazy(() =>
  import('./components/AuthModal').then((m) => ({ default: m.AuthModal })),
);
const Circuit3DCanvas = lazy(() =>
  import('./components/Circuit3DCanvas').then((m) => ({ default: m.Circuit3DCanvas })),
);
const CodeAcademyView = lazy(() =>
  import('./components/CodeAcademyView').then((m) => ({ default: m.CodeAcademyView })),
);
const ProjectsHubView = lazy(() =>
  import('./components/ProjectsHubView').then((m) => ({ default: m.ProjectsHubView })),
);
const HardwareSearchModal = lazy(() =>
  import('./components/HardwareSearchModal').then((m) => ({ default: m.HardwareSearchModal })),
);
const SavedProjectsModal = lazy(() =>
  import('./components/SavedProjectsModal').then((m) => ({ default: m.SavedProjectsModal })),
);
const MentorBotPanel = lazy(() =>
  import('./components/MentorBotPanel').then((m) => ({ default: m.MentorBotPanel })),
);
import { BUILTIN_BOARDS, getBoardById } from './data/boards';
import { getComponentSpec } from './data/components';
import { BUILTIN_MISSIONS } from './data/missions';
import { getEditorialUI, getUI, LANGUAGES, pickLangText } from './data/translations';
import { wireMatchesPins } from './engine/circuitSimulator';
import { useCircuitSimulationWorker } from './hooks/useCircuitSimulationWorker';
import type { CelebrationEvent, CelebrationKind } from './engine/celebrationParticles';
import { mergeSavedProjects, mergeUserCloudProgress } from './engine/cloudSync';
import { rotateComponentAngle } from './engine/componentTransform';
import {
  applyHistoryRedo,
  applyHistoryUndo,
  createEmptyHistoryStack,
  recordHistorySnapshot,
  type WorkbenchHistoryStack,
} from './engine/workbenchHistory';
import { CODE_CHALLENGES } from './engine/codeRunner';
import {
  createSavedProject,
  loadSavedProjects,
  loadWorkbenchDraft,
  persistSavedProjects,
  persistWorkbenchDraft,
} from './engine/projectStorage';
import { soundEngine } from './engine/soundEngine';
import {
  deleteUserCloudProject,
  fetchUserCloudProfile,
  fetchUserCloudProjects,
  getInitialCloudUser,
  isSupabaseConfigured,
  onCloudAuthStateChange,
  saveUserCloudProfile,
  saveUserCloudProject,
  signOutCloudUser,
  subscribeUserCloudProfile,
  subscribeUserCloudProjects,
  type CloudAuthUser,
} from './supabase';
import {
  applyThemeToDocument,
  resolveInitialTheme,
  THEME_STORAGE_KEY,
  toggleAppTheme,
  type AppTheme,
} from './engine/theme';
import {
  advanceTimelineClock,
  applyTimelineFramePins,
  createTimelineClock,
  haveElectricalComponentPropsChanged,
} from './engine/workbenchScheduler';
import {
  buildSeoDocumentMeta,
  getBoardPath,
  getProjectPath,
  parseRoutePath,
  type CircuitCraftRoute,
} from './engine/seoRoutes';
import type {
  AssemblyStep,
  BoardSpec,
  BotBlueprintPayload,
  BotMessage,
  CircuitMission,
  CodeLangId,
  CodeRunResult,
  CodeTimelineFrame,
  ComponentTypeId,
  LanguageCode,
  PinRef,
  PlacedComponent,
  SavedCircuitProject,
  Wire,
  WireStyle,
} from './types/hardware';

type SectionId = 'boards' | 'workbench' | 'lesson' | 'quiz' | 'compare' | 'faq';
type DeckTab = 'steps' | 'code' | 'pins' | 'ai';
type StageViewMode = '2d' | '3d';

interface StarterBoardState {
  boardId: string;
  mission: CircuitMission | null;
  components: PlacedComponent[];
  wires: Wire[];
  steps: AssemblyStep[];
  activeGpioPins: string[];
  codeLanguage: string;
  codeSnippet: string;
  isRunning: boolean;
}

function buildStarterCircuitForBoard(board: BoardSpec): StarterBoardState {
  const firstGpio = board.pins.find((p) => p.role === 'gpio' || p.role === 'pwm') ?? board.pins[0];
  const firstGnd = board.pins.find((p) => p.role === 'gnd') ?? board.pins[board.pins.length - 1];
  return {
    boardId: board.id,
    mission: null,
    components: [
      { instanceId: 'r_start', typeId: 'resistor-220', label: 'R1 (220Ω)', x: 390, y: 145, controlValue: 0 },
      { instanceId: 'led_start', typeId: 'led-green', label: 'Status LED', x: 600, y: 130, controlValue: 0 },
    ],
    wires: [
      { id: 'sw1', from: { nodeId: 'board', pinId: firstGpio.id }, to: { nodeId: 'r_start', pinId: 'T1' }, color: '#1E56C5' },
      { id: 'sw2', from: { nodeId: 'r_start', pinId: 'T2' }, to: { nodeId: 'led_start', pinId: 'A' }, color: '#0E7D56' },
      { id: 'sw3', from: { nodeId: 'led_start', pinId: 'K' }, to: { nodeId: 'board', pinId: firstGnd.id }, color: '#475569' },
    ],
    steps: [
      {
        id: 'custom-s1',
        title: {
          hinglish: `${board.shortName} ${firstGpio.label} ko 220Ω Resistor se jodo`,
          en: `Connect ${board.shortName} ${firstGpio.label} to 220Ω Resistor`,
        },
        instruction: {
          hinglish: `${board.shortName} ke ${firstGpio.label} pin ko R1 Terminal 1 se connect karo.`,
          en: `Connect pin ${firstGpio.label} to Terminal 1 of the 220Ω current-limiting resistor.`,
        },
        whyItMatters: {
          hinglish: 'Har microcontroller ke GPIO par 220Ω resistor LED ko burnout se bachata hai.',
          en: 'A 220Ω resistor protects both the LED and the microcontroller GPIO driver.',
        },
        from: { nodeId: 'board', pinId: firstGpio.id },
        to: { nodeId: 'r_start', pinId: 'T1' },
        wireColor: '#1E56C5',
      },
      {
        id: 'custom-s2',
        title: {
          hinglish: 'LED ko GND se complete karo',
          en: 'Complete LED Cathode (-) to GND',
        },
        instruction: {
          hinglish: `Status LED ke - (Cathode) pin ko ${board.shortName} ke ${firstGnd.label} se jodo.`,
          en: `Connect LED Cathode (-) to ${board.shortName} ${firstGnd.label}.`,
        },
        whyItMatters: {
          hinglish: 'Ground return path complete hone par simulation me LED turant ON ho jayegi.',
          en: 'Closing the return path to GND allows current to flow during simulation.',
        },
        from: { nodeId: 'led_start', pinId: 'K' },
        to: { nodeId: 'board', pinId: firstGnd.id },
        wireColor: '#475569',
      },
    ],
    activeGpioPins: [firstGpio.id],
    codeLanguage: 'Arduino C++',
    codeSnippet: `// ${board.name} Starter Output\nvoid setup() {\n  // Configure ${firstGpio.label} as OUTPUT\n}\nvoid loop() {\n  // Toggle HIGH / LOW every 500ms\n}`,
    isRunning: false,
  };
}

function resolveInitialWorkbenchFromPath(
  pathname: string,
  extraBoards: BoardSpec[] = [],
): {
  route: CircuitCraftRoute;
  state: StarterBoardState;
} {
  const route = parseRoutePath(pathname);
  const allCandidateBoards = [...BUILTIN_BOARDS, ...extraBoards];
  const defaultMission = BUILTIN_MISSIONS.find((m) => m.boardId === 'arduino-uno') ?? BUILTIN_MISSIONS[0];

  if (route.kind === 'project') {
    const matchedMission = BUILTIN_MISSIONS.find((m) => m.id === route.missionId);
    if (matchedMission) {
      return {
        route,
        state: {
          boardId: matchedMission.boardId,
          mission: matchedMission,
          components: matchedMission.components.map((c) => ({ ...c })),
          wires: matchedMission.targetWires.map((w) => ({ ...w })),
          steps: matchedMission.steps,
          activeGpioPins: [...matchedMission.activeGpioPins],
          codeLanguage: matchedMission.codeLanguage,
          codeSnippet: matchedMission.codeSnippet,
          isRunning: true,
        },
      };
    }
  }

  if (route.kind === 'board') {
    const matchedBoard = allCandidateBoards.find((b) => b.id === route.boardId);
    if (matchedBoard) {
      const boardMission = BUILTIN_MISSIONS.find((m) => m.boardId === matchedBoard.id);
      if (boardMission) {
        return {
          route,
          state: {
            boardId: boardMission.boardId,
            mission: boardMission,
            components: boardMission.components.map((c) => ({ ...c })),
            wires: boardMission.targetWires.map((w) => ({ ...w })),
            steps: boardMission.steps,
            activeGpioPins: [...boardMission.activeGpioPins],
            codeLanguage: boardMission.codeLanguage,
            codeSnippet: boardMission.codeSnippet,
            isRunning: false,
          },
        };
      }
      return { route, state: buildStarterCircuitForBoard(matchedBoard) };
    }
  }

  if (route.kind === 'home') {
    const draft = loadWorkbenchDraft();
    if (draft) {
      const draftMission = draft.missionId
        ? BUILTIN_MISSIONS.find((m) => m.id === draft.missionId) ?? null
        : null;
      const draftBoard = allCandidateBoards.find((b) => b.id === draft.boardId);
      if (draftBoard) {
        return {
          route,
          state: {
            boardId: draftBoard.id,
            mission: draftMission,
            components: draft.components,
            wires: draft.wires,
            steps: draftMission?.steps ?? [],
            activeGpioPins: draft.activeGpioPins,
            codeLanguage: draft.codeLanguage,
            codeSnippet: draft.codeSnippet,
            isRunning: false,
          },
        };
      }
    }
  }

  return {
    route,
    state: {
      boardId: defaultMission.boardId,
      mission: defaultMission,
      components: defaultMission.components,
      wires: defaultMission.targetWires,
      steps: defaultMission.steps,
      activeGpioPins: defaultMission.activeGpioPins,
      codeLanguage: defaultMission.codeLanguage,
      codeSnippet: defaultMission.codeSnippet,
      isRunning: false,
    },
  };
}

const STORAGE_XP_KEY = 'circuitcraft_completed_missions_v1';
const STORAGE_CODE_XP_KEY = 'circuitcraft_completed_code_v1';
const STORAGE_LANG_KEY = 'circuitcraft_lang_v1';
const STORAGE_CUSTOM_BOARDS_KEY = 'circuitcraft_custom_boards_v1';

function inferWireColor(board: BoardSpec, from: PinRef, to: PinRef): string {
  const checkPin = (ref: PinRef): string | null => {
    if (ref.nodeId === 'board') {
      const bp = board.pins.find((p) => p.id === ref.pinId);
      if (bp?.role === 'power') return '#C53045';
      if (bp?.role === 'gnd') return '#475569';
      if (bp?.role === 'i2c') return '#7C3AED';
      if (bp?.role === 'pwm') return '#B86022';
      if (bp?.role === 'analog') return '#0E7D56';
    }
    const lower = ref.pinId.toLowerCase();
    if (lower.includes('gnd') || lower === 'e' || lower === 'k' || lower === 's' || lower === 'neg') {
      return '#475569';
    }
    if (
      lower.includes('vcc') ||
      lower.includes('5v') ||
      lower.includes('3v3') ||
      lower === 'm+' ||
      lower === 'pos' ||
      lower === 'bat+'
    ) {
      return '#C53045';
    }
    return null;
  };
  return checkPin(from) ?? checkPin(to) ?? '#1E56C5';
}

export default function App() {
  const [theme, setTheme] = useState<AppTheme>(() => {
    try {
      return resolveInitialTheme(localStorage.getItem(THEME_STORAGE_KEY));
    } catch {
      return 'light';
    }
  });

  useEffect(() => {
    applyThemeToDocument(theme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const [lang, setLang] = useState<LanguageCode>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_LANG_KEY) as LanguageCode | null;
      if (saved && LANGUAGES.some((l) => l.code === saved)) return saved;
    } catch {
      // ignore
    }
    return 'hinglish';
  });

  const [customBoards, setCustomBoards] = useState<BoardSpec[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_CUSTOM_BOARDS_KEY);
      if (raw) return JSON.parse(raw) as BoardSpec[];
    } catch {
      // ignore
    }
    return [];
  });

  const [completedMissionIds, setCompletedMissionIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_XP_KEY);
      if (raw) return JSON.parse(raw) as string[];
    } catch {
      // ignore
    }
    return [];
  });

  const [completedCodeIds, setCompletedCodeIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_CODE_XP_KEY);
      if (raw) return JSON.parse(raw) as string[];
    } catch {
      // ignore
    }
    return [];
  });

  // Hero 3D, Search & Supabase Cloud Auth state
  const [activeSection, setActiveSection] = useState<SectionId>('boards');
  const [heroMode, setHeroMode] = useState<HeroStageMode>('explore');
  const [selectedHeroPartId, setSelectedHeroPartId] = useState<string | null>(null);
  const [langMenuOpen, setLangMenuOpen] = useState<boolean>(false);
  const langMenuRef = useRef<HTMLDivElement | null>(null);
  const [searchModalOpen, setSearchModalOpen] = useState<boolean>(false);
  const [cloudUser, setCloudUser] = useState<CloudAuthUser | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [authModalMode, setAuthModalMode] = useState<AuthModalMode>('signin');
  const [authError, setAuthError] = useState<string | null>(null);
  const [cloudSynced, setCloudSynced] = useState<boolean>(false);
  const [cloudSyncingNow, setCloudSyncingNow] = useState<boolean>(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState<boolean>(false);
  const accountMenuRef = useRef<HTMLDivElement | null>(null);
  const cloudHydratedRef = useRef<boolean>(false);
  const applyingCloudRef = useRef<boolean>(false);

  // Workbench state
  const [deckTab, setDeckTab] = useState<DeckTab>('steps');
  const [stageViewMode, setStageViewMode] = useState<StageViewMode>('2d');
  const [isStageExpanded, setIsStageExpanded] = useState<boolean>(false);
  const [wireStyle] = useState<WireStyle>('curved');
  const [canvasZoom, setCanvasZoom] = useState<number>(1);
  const [missionPickerOpen, setMissionPickerOpen] = useState<boolean>(false);
  const [projectsModalOpen, setProjectsModalOpen] = useState<boolean>(false);
  const [codeStudioModalOpen, setCodeStudioModalOpen] = useState<boolean>(false);

  // Resolve initial route (/boards/<id>, /projects/<id>, /compare, etc.) so Google deep-links open ready
  const initialResolved = useMemo(
    () =>
      resolveInitialWorkbenchFromPath(
        typeof window !== 'undefined' ? window.location.pathname : '/',
        customBoards,
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const [activeRoute, setActiveRoute] = useState<CircuitCraftRoute>(initialResolved.route);

  const [activeMission, setActiveMission] = useState<CircuitMission | null>(
    initialResolved.state.mission,
  );
  const [activeBoardId, setActiveBoardId] = useState<string>(initialResolved.state.boardId);
  const [components, setComponents] = useState<PlacedComponent[]>(
    initialResolved.state.components,
  );
  const [wires, setWires] = useState<Wire[]>(initialResolved.state.wires);
  const [steps, setSteps] = useState<AssemblyStep[]>(initialResolved.state.steps);
  const [activeStepIndex, setActiveStepIndex] = useState<number>(0);
  const [activeGpioPins, setActiveGpioPins] = useState<string[]>(
    initialResolved.state.activeGpioPins,
  );
  const [codeLanguage, setCodeLanguage] = useState<string>(initialResolved.state.codeLanguage);
  const [codeSnippet, setCodeSnippet] = useState<string>(initialResolved.state.codeSnippet);

  const [isRunning, setIsRunning] = useState<boolean>(initialResolved.state.isRunning);
  const [isSoundMuted, setIsSoundMuted] = useState<boolean>(false);
  const [savedModalOpen, setSavedModalOpen] = useState<boolean>(false);
  const [shortcutsModalOpen, setShortcutsModalOpen] = useState<boolean>(false);
  const [savedProjects, setSavedProjects] = useState<SavedCircuitProject[]>(() => loadSavedProjects());
  const [historyStack, setHistoryStack] = useState<WorkbenchHistoryStack>(() =>
    createEmptyHistoryStack(),
  );
  const [codeTimeline, setCodeTimeline] = useState<CodeTimelineFrame[] | null>(null);
  const [pendingPin, setPendingPin] = useState<PinRef | null>(null);
  const [selectedComponentId, setSelectedComponentId] = useState<string | null>(null);
  const [botMessages, setBotMessages] = useState<BotMessage[]>([]);
  const [buddyOpen, setBuddyOpen] = useState<boolean>(false);
  const [queuedBuddyPrompt, setQueuedBuddyPrompt] = useState<string | null>(null);
  const [celebration, setCelebration] = useState<CelebrationEvent | null>(null);
  const celebrationSeqRef = useRef<number>(0);
  const prevMissionCompleteRef = useRef<boolean>(false);
  const suppressNextMissionCelebrationRef = useRef<boolean>(false);

  // Ordered boards list (Arduino Uno first, then ESP32, Nano, Mega, Pi 5, Pico 2 W, STM32, AI boards, Motherboards)
  const allBoards = useMemo(() => {
    const unoFirst = [...BUILTIN_BOARDS].sort((a, b) => {
      if (a.id === 'arduino-uno') return -1;
      if (b.id === 'arduino-uno') return 1;
      return 0;
    });
    return [...unoFirst, ...customBoards];
  }, [customBoards]);

  const activeBoard = useMemo(
    () => getBoardById(activeBoardId, customBoards),
    [activeBoardId, customBoards],
  );
  const ui = getUI(lang);
  const ed = getEditorialUI(lang);
  const activeLangMeta = useMemo(
    () => LANGUAGES.find((l) => l.code === lang) ?? LANGUAGES[0],
    [lang],
  );
  const isHi = lang === 'hinglish' || lang === 'hi' || lang === 'ur' || lang === 'mr' || lang === 'gu';

  // Persist user preferences
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_LANG_KEY, lang);
    } catch {
      // ignore
    }
  }, [lang]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_XP_KEY, JSON.stringify(completedMissionIds));
    } catch {
      // ignore
    }
  }, [completedMissionIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CODE_XP_KEY, JSON.stringify(completedCodeIds));
    } catch {
      // ignore
    }
  }, [completedCodeIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CUSTOM_BOARDS_KEY, JSON.stringify(customBoards));
    } catch {
      // ignore
    }
  }, [customBoards]);

  useEffect(() => {
    persistSavedProjects(savedProjects);
  }, [savedProjects]);

  const draftMountedRef = useRef(false);
  useEffect(() => {
    if (!draftMountedRef.current) {
      draftMountedRef.current = true;
      return;
    }
    const timer = window.setTimeout(() => {
      persistWorkbenchDraft({
        boardId: activeBoardId,
        missionId: activeMission?.id ?? null,
        components,
        wires,
        activeGpioPins,
        codeLanguage,
        codeSnippet,
        updatedAt: Date.now(),
      });
    }, 250);
    return () => window.clearTimeout(timer);
  }, [activeBoardId, activeMission?.id, components, wires, activeGpioPins, codeLanguage, codeSnippet]);

  useEffect(() => {
    soundEngine.setMuted(isSoundMuted);
  }, [isSoundMuted]);

  // Keep latest local progress in a ref for clean first-login cloud merge
  const localProgressRef = useRef({
    completedMissionIds,
    completedCodeIds,
    lang,
    theme,
    savedProjects,
  });
  localProgressRef.current = {
    completedMissionIds,
    completedCodeIds,
    lang,
    theme,
    savedProjects,
  };

  // Subscribe to Supabase Auth state and restore persistent session
  useEffect(() => {
    let mounted = true;
    void getInitialCloudUser()
      .then((user) => {
        if (!mounted) return;
        setCloudUser(user);
        setAuthReady(true);
      })
      .catch(() => {
        if (mounted) setAuthReady(true);
      });

    const unsub = onCloudAuthStateChange((user, event) => {
      if (!mounted) return;
      setCloudUser(user);
      setAuthReady(true);
      if (event === 'PASSWORD_RECOVERY') {
        setAuthModalMode('recovery');
        setAuthModalOpen(true);
      }
      if (user) {
        setAuthError(null);
      } else {
        cloudHydratedRef.current = false;
        setCloudSynced(false);
      }
    });

    return () => {
      mounted = false;
      unsub();
    };
  }, []);

  // Hydrate & permanently sync user data + saved circuits with Supabase Postgres once signed in
  useEffect(() => {
    if (!authReady || !cloudUser) return;
    let cancelled = false;
    let unsubProfile: (() => void) | null = null;
    let unsubProjects: (() => void) | null = null;

    const syncOnSignIn = async () => {
      try {
        const snap = localProgressRef.current;
        const remoteProfile = await fetchUserCloudProfile(cloudUser.uid);
        const mergedProfile = mergeUserCloudProgress(
          {
            completedMissionIds: snap.completedMissionIds,
            completedCodeIds: snap.completedCodeIds,
            bestArcadeScore: 0,
            bestArcadeWave: 0,
            preferredLang: snap.lang,
            preferredTheme: snap.theme,
          },
          remoteProfile,
          {
            uid: cloudUser.uid,
            displayName: cloudUser.displayName || 'Hardware Maker',
            photoURL: cloudUser.photoURL || '',
          },
        );

        await saveUserCloudProfile(mergedProfile);
        if (cancelled) return;

        applyingCloudRef.current = true;
        setCompletedMissionIds(mergedProfile.completedMissionIds);
        setCompletedCodeIds(mergedProfile.completedCodeIds);
        setLang(mergedProfile.preferredLang);
        setTheme(mergedProfile.preferredTheme);
        window.setTimeout(() => {
          applyingCloudRef.current = false;
        }, 120);

        const remoteProjects = await fetchUserCloudProjects(cloudUser.uid);
        if (cancelled) return;
        const remoteIds = new Set(remoteProjects.map((p) => p.id));
        const mergedProjects = mergeSavedProjects(snap.savedProjects, remoteProjects);
        setSavedProjects(mergedProjects);

        // Push any local-only saved circuits into Supabase permanently
        for (const localProj of snap.savedProjects) {
          if (!remoteIds.has(localProj.id)) {
            await saveUserCloudProject(cloudUser.uid, localProj);
          }
        }
        if (cancelled) return;

        cloudHydratedRef.current = true;
        setCloudSynced(true);

        unsubProfile = subscribeUserCloudProfile(cloudUser.uid, (prof) => {
          if (!prof || cancelled) return;
          applyingCloudRef.current = true;
          setCompletedMissionIds((prev) =>
            prev.length === prof.completedMissionIds.length &&
            prev.every((v, i) => v === prof.completedMissionIds[i])
              ? prev
              : prof.completedMissionIds,
          );
          setCompletedCodeIds((prev) =>
            prev.length === prof.completedCodeIds.length &&
            prev.every((v, i) => v === prof.completedCodeIds[i])
              ? prev
              : prof.completedCodeIds,
          );
          window.setTimeout(() => {
            applyingCloudRef.current = false;
          }, 80);
        });

        unsubProjects = subscribeUserCloudProjects(cloudUser.uid, (projs) => {
          if (cancelled) return;
          setSavedProjects((prev) => mergeSavedProjects(prev, projs));
        });
      } catch (err) {
        console.error('Supabase Cloud sync failed:', err);
        if (!cancelled) {
          setAuthError(
            isHi
              ? 'Cloud sync me temporary error aaya — local save safely active hai.'
              : 'Temporary cloud sync error — local auto-save remains safely active.',
          );
        }
      }
    };

    void syncOnSignIn();
    return () => {
      cancelled = true;
      unsubProfile?.();
      unsubProjects?.();
    };
  }, [authReady, cloudUser, isHi]);

  // Debounced automatic Supabase profile persistence whenever signed-in user makes progress
  useEffect(() => {
    if (!authReady || !cloudUser || !cloudHydratedRef.current || applyingCloudRef.current) return;
    const t = window.setTimeout(() => {
      void saveUserCloudProfile({
        uid: cloudUser.uid,
        displayName: cloudUser.displayName || 'Hardware Maker',
        photoURL: cloudUser.photoURL || '',
        preferredLang: lang,
        preferredTheme: theme,
        completedMissionIds,
        completedCodeIds,
        bestArcadeScore: 0,
        bestArcadeWave: 0,
      }).catch((err) => {
        console.error('Auto cloud profile save error:', err);
      });
    }, 650);
    return () => window.clearTimeout(t);
  }, [
    authReady,
    cloudUser,
    lang,
    theme,
    completedMissionIds,
    completedCodeIds,
  ]);

  const handleOpenAuthModal = () => {
    soundEngine.playUiClick();
    if (!isSupabaseConfigured) {
      setAuthError(
        isHi
          ? 'Supabase Cloud configure hona baaki hai. Tab tak local save active hai.'
          : 'Supabase Cloud keys are not configured yet. Local auto-save stays active.',
      );
      return;
    }
    setAuthError(null);
    setAuthModalMode('signin');
    setAuthModalOpen(true);
  };

  const handleSyncNow = async () => {
    if (!cloudUser || cloudSyncingNow) return;
    setCloudSyncingNow(true);
    soundEngine.playUiClick();
    try {
      await saveUserCloudProfile({
        uid: cloudUser.uid,
        displayName: cloudUser.displayName || 'Hardware Maker',
        photoURL: cloudUser.photoURL || '',
        preferredLang: lang,
        preferredTheme: theme,
        completedMissionIds,
        completedCodeIds,
        bestArcadeScore: 0,
        bestArcadeWave: 0,
      });
      for (const proj of savedProjects) {
        await saveUserCloudProject(cloudUser.uid, proj);
      }
      setCloudSynced(true);
      setAuthError(null);
    } catch (err) {
      console.error('Manual cloud sync error:', err);
    } finally {
      setCloudSyncingNow(false);
    }
  };

  const handleSignOut = async () => {
    setAccountMenuOpen(false);
    soundEngine.playUiClick();
    try {
      await signOutCloudUser();
    } catch (err) {
      console.error('Sign out failed:', err);
    }
  };

  useEffect(() => {
    if (!langMenuOpen && !accountMenuOpen && !authError) return;
    const onPointerDown = (ev: MouseEvent) => {
      if (langMenuOpen && langMenuRef.current && !langMenuRef.current.contains(ev.target as Node)) {
        setLangMenuOpen(false);
      }
      if (accountMenuRef.current && !accountMenuRef.current.contains(ev.target as Node)) {
        if (accountMenuOpen) setAccountMenuOpen(false);
        if (authError) setAuthError(null);
      }
    };
    window.addEventListener('mousedown', onPointerDown);
    return () => window.removeEventListener('mousedown', onPointerDown);
  }, [langMenuOpen, accountMenuOpen, authError]);

  // Keep document title, description, and canonical link synced for crawlers & deep-link sharing
  useEffect(() => {
    const meta = buildSeoDocumentMeta(activeRoute, allBoards, BUILTIN_MISSIONS);
    document.title = meta.title;
    const descEl = document.querySelector('meta[name="description"]');
    if (descEl) descEl.setAttribute('content', meta.description);
    const canonEl = document.querySelector('link[rel="canonical"]');
    if (canonEl) canonEl.setAttribute('href', meta.canonicalUrl);
  }, [activeRoute, allBoards]);

  const navigateRouteUrl = useCallback((path: string, nextRoute: CircuitCraftRoute) => {
    setActiveRoute(nextRoute);
    try {
      if (window.location.pathname !== path) {
        window.history.pushState(null, '', path);
      }
    } catch {
      // ignore history errors in sandboxed frames
    }
  }, []);

  // Track active editorial section for top nav underline
  useEffect(() => {
    const sectionIds: SectionId[] = ['boards', 'workbench', 'lesson', 'quiz', 'compare', 'faq'];
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible?.target?.id) {
          setActiveSection(visible.target.id as SectionId);
        }
      },
      { rootMargin: '-18% 0px -65% 0px', threshold: [0.05, 0.2, 0.45] },
    );

    sectionIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  const scrollToSection = useCallback((id: SectionId) => {
    setActiveSection(id);
    if (id === 'boards') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const el = document.getElementById(id);
    if (el) {
      const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY - 58);
      window.scrollTo({ top, behavior: 'smooth' });
    }
  }, []);

  // Auto-scroll when arriving on a deep-link route (/projects/<id>, /compare, /quiz, /workbench, /faq)
  useEffect(() => {
    if (initialResolved.route.kind === 'project') {
      const id = window.setTimeout(() => scrollToSection('workbench'), 120);
      return () => window.clearTimeout(id);
    }
    if (initialResolved.route.kind === 'section') {
      const targetSection = initialResolved.route.section;
      const id = window.setTimeout(() => scrollToSection(targetSection), 120);
      return () => window.clearTimeout(id);
    }
  }, [initialResolved.route, scrollToSection]);

  // Support browser back/forward navigation across board & project URLs
  useEffect(() => {
    const onPopState = () => {
      const resolved = resolveInitialWorkbenchFromPath(window.location.pathname);
      setActiveRoute(resolved.route);
      setActiveMission(resolved.state.mission);
      setActiveBoardId(resolved.state.boardId);
      setComponents(resolved.state.components);
      setWires(resolved.state.wires);
      setSteps(resolved.state.steps);
      setActiveStepIndex(0);
      setActiveGpioPins(resolved.state.activeGpioPins);
      setCodeLanguage(resolved.state.codeLanguage);
      setCodeSnippet(resolved.state.codeSnippet);
      setIsRunning(resolved.state.isRunning);
      if (resolved.route.kind === 'project') {
        scrollToSection('workbench');
      } else if (resolved.route.kind === 'section') {
        scrollToSection(resolved.route.section);
      } else {
        scrollToSection('boards');
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [scrollToSection]);

  // Decouple electrical component topology from layout coordinates (x, y, rotation)
  // so dragging or rotating parts on the canvas triggers ZERO circuit simulation recalculations.
  const electricalComponentsRef = useRef<PlacedComponent[]>(components);
  if (haveElectricalComponentPropsChanged(electricalComponentsRef.current, components)) {
    electricalComponentsRef.current = components;
  }
  const electricalComponents = electricalComponentsRef.current;

  // Offload evaluateCircuit into a dedicated Web Worker with adaptive debounce/throttle
  // so wire/component/slider edits never block main-thread UI rendering.
  const simulation = useCircuitSimulationWorker(
    {
      board: activeBoard,
      components: electricalComponents,
      wires,
      isRunning,
      activeGpioPins,
      steps,
    },
    { debounceMs: 45, maxWaitMs: 95 },
  );

  const activeStep = useMemo(() => steps[activeStepIndex] ?? null, [steps, activeStepIndex]);

  const handleSelectComponent = useCallback((instanceId: string | null) => {
    setSelectedComponentId(instanceId);
  }, []);

  const handleConsoleSelectComponent = useCallback((instanceId: string) => {
    setSelectedComponentId(instanceId);
  }, []);

  const handleCanvasZoomChange = useCallback((nextZoom: number) => {
    setCanvasZoom(nextZoom);
  }, []);

  const handleStopCodeLoop = useCallback(() => {
    setCodeTimeline(null);
  }, []);

  const hasActiveBuzzer = useMemo(
    () =>
      simulation.isRunning &&
      !simulation.shortCircuit &&
      electricalComponents.some(
        (c) => c.typeId === 'buzzer' && simulation.componentStates[c.instanceId]?.active,
      ),
    [simulation, electricalComponents],
  );

  useEffect(() => {
    soundEngine.setBuzzerState(hasActiveBuzzer);
    return () => soundEngine.setBuzzerState(false);
  }, [hasActiveBuzzer]);

  useEffect(() => {
    if (simulation.isRunning && simulation.shortCircuit) {
      soundEngine.playShortCircuitAlert();
    }
  }, [simulation.isRunning, simulation.shortCircuit]);

  // Steady 60fps requestAnimationFrame simulation timeline scheduler (zero setTimeout drift)
  useEffect(() => {
    if (!codeTimeline || codeTimeline.length < 2 || !isRunning) return;

    let rafId = 0;
    let lastTimestamp: number | null = null;
    let clock = createTimelineClock();

    const tick = (now: number) => {
      if (document.hidden) {
        lastTimestamp = null;
        rafId = requestAnimationFrame(tick);
        return;
      }

      const dtMs = lastTimestamp === null ? 0 : now - lastTimestamp;
      lastTimestamp = now;

      const step = advanceTimelineClock(clock, dtMs, codeTimeline);
      clock = step.nextState;

      if (step.changed && step.activeFrame) {
        const frame = step.activeFrame;
        setActiveGpioPins((prev) => applyTimelineFramePins(prev, frame));
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [codeTimeline, isRunning]);

  const workbenchSnapRef = useRef({ components, wires, historyStack });
  workbenchSnapRef.current = { components, wires, historyStack };

  const pushUndoSnapshot = useCallback(() => {
    const { components: c, wires: w } = workbenchSnapRef.current;
    setHistoryStack((stack) => recordHistorySnapshot(stack, { components: c, wires: w }));
  }, []);

  const resetUndoHistory = useCallback(() => {
    setHistoryStack(createEmptyHistoryStack());
  }, []);

  const handleUndo = useCallback(() => {
    const { components: c, wires: w, historyStack: s } = workbenchSnapRef.current;
    const { nextStack, restored } = applyHistoryUndo(s, { components: c, wires: w });
    if (!restored) return;
    soundEngine.playUiClick();
    setHistoryStack(nextStack);
    setComponents(restored.components);
    setWires(restored.wires);
    setPendingPin(null);
  }, []);

  const handleRedo = useCallback(() => {
    const { components: c, wires: w, historyStack: s } = workbenchSnapRef.current;
    const { nextStack, restored } = applyHistoryRedo(s, { components: c, wires: w });
    if (!restored) return;
    soundEngine.playUiClick();
    setHistoryStack(nextStack);
    setComponents(restored.components);
    setWires(restored.wires);
    setPendingPin(null);
  }, []);

  // Keyboard shortcuts (Escape, Ctrl+K Search, Ctrl+Z Undo, Ctrl+Y Redo, R Rotate, Delete, +/- zoom, ? Shortcuts)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (e.key === 'Escape') {
        setPendingPin(null);
        setSavedModalOpen(false);
        setProjectsModalOpen(false);
        setCodeStudioModalOpen(false);
        setShortcutsModalOpen(false);
        setMissionPickerOpen(false);
        setLangMenuOpen(false);
        setAccountMenuOpen(false);
        setSearchModalOpen(false);
        setBuddyOpen(false);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchModalOpen((v) => !v);
        return;
      }
      if (inEditable) return;
      if (e.key === '?') {
        e.preventDefault();
        setShortcutsModalOpen((v) => !v);
      } else if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleRedo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleUndo();
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedComponentId) {
        e.preventDefault();
        pushUndoSnapshot();
        soundEngine.playUiClick();
        setComponents((prev) => prev.filter((c) => c.instanceId !== selectedComponentId));
        setWires((prev) =>
          prev.filter(
            (w) => w.from.nodeId !== selectedComponentId && w.to.nodeId !== selectedComponentId,
          ),
        );
        setSelectedComponentId(null);
      } else if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key.toLowerCase() === 'r' && selectedComponentId) {
        e.preventDefault();
        pushUndoSnapshot();
        const delta = e.shiftKey ? -90 : 90;
        soundEngine.playUiClick();
        setComponents((prev) =>
          prev.map((c) =>
            c.instanceId === selectedComponentId
              ? { ...c, rotation: rotateComponentAngle(c.rotation, delta) }
              : c,
          ),
        );
      } else if (stageViewMode === '2d' && (e.key === '+' || e.key === '=')) {
        setCanvasZoom((z) => Math.min(2.4, Number((z + 0.15).toFixed(2))));
      } else if (stageViewMode === '2d' && e.key === '-') {
        setCanvasZoom((z) => Math.max(0.7, Number((z - 0.15).toFixed(2))));
      } else if (stageViewMode === '2d' && e.key === '0') {
        setCanvasZoom(1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stageViewMode, selectedComponentId, handleUndo, handleRedo, pushUndoSnapshot]);

  const triggerCelebration = useCallback(
    (kind: CelebrationKind, title: string, subtitle: string, xp: number) => {
      celebrationSeqRef.current += 1;
      setCelebration({
        id: celebrationSeqRef.current,
        kind,
        title,
        subtitle,
        xp,
      });
    },
    [],
  );

  const handleCelebrationComplete = useCallback((eventId: number) => {
    setCelebration((cur) => (cur && cur.id === eventId ? null : cur));
  }, []);

  // Mission completion confetti trigger
  useEffect(() => {
    const isCompleteNow = Boolean(
      activeMission &&
        simulation.isRunning &&
        simulation.allStepsCompleted &&
        !simulation.shortCircuit,
    );

    if (isCompleteNow && !prevMissionCompleteRef.current && activeMission) {
      if (suppressNextMissionCelebrationRef.current) {
        suppressNextMissionCelebrationRef.current = false;
      } else {
        soundEngine.playSuccessChime();
        triggerCelebration(
          'mission',
          'Mission Complete!',
          pickLangText(activeMission.title, lang),
          activeMission.xp,
        );
      }
      if (!completedMissionIds.includes(activeMission.id)) {
        setCompletedMissionIds((prev) =>
          prev.includes(activeMission.id) ? prev : [...prev, activeMission.id],
        );
      }
    }

    prevMissionCompleteRef.current = isCompleteNow;
  }, [
    activeMission,
    simulation.isRunning,
    simulation.allStepsCompleted,
    simulation.shortCircuit,
    completedMissionIds,
    lang,
    triggerCelebration,
  ]);

  const totalXp = useMemo(() => {
    const missionXp = BUILTIN_MISSIONS.reduce(
      (sum, m) => (completedMissionIds.includes(m.id) ? sum + m.xp : sum),
      0,
    );
    const codeXp = CODE_CHALLENGES.reduce(
      (sum, ch) => (completedCodeIds.includes(ch.id) ? sum + ch.xp : sum),
      0,
    );
    const lessonXp = completedCodeIds.filter((id) => id.startsWith('lesson-')).length * 50;
    return missionXp + codeXp + lessonXp;
  }, [completedMissionIds, completedCodeIds]);

  const handleAskBuddy = (question: string) => {
    setQueuedBuddyPrompt(question);
    setBuddyOpen(true);
  };

  const wiringContextRef = useRef({
    activeBoard,
    wires,
    steps,
    activeStepIndex,
    pendingPin,
  });
  wiringContextRef.current = {
    activeBoard,
    wires,
    steps,
    activeStepIndex,
    pendingPin,
  };

  const handlePinClick = useCallback((ref: PinRef) => {
    const {
      activeBoard: curBoard,
      wires: curWires,
      steps: curSteps,
      activeStepIndex: curStepIdx,
      pendingPin: curPending,
    } = wiringContextRef.current;

    if (!curPending) {
      setPendingPin(ref);
      return;
    }
    if (curPending.nodeId === ref.nodeId && curPending.pinId === ref.pinId) {
      setPendingPin(null);
      return;
    }

    const duplicate = curWires.some((w) => wireMatchesPins(w, curPending, ref));
    if (!duplicate) {
      pushUndoSnapshot();
      const nextWire: Wire = {
        id: `wire-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        from: curPending,
        to: ref,
        color: inferWireColor(curBoard, curPending, ref),
      };
      setWires((prev) => [...prev, nextWire]);
      soundEngine.playWireSnap();

      const curStep = curSteps[curStepIdx];
      if (curStep && wireMatchesPins(nextWire, curStep.from, curStep.to) && curStepIdx < curSteps.length - 1) {
        setActiveStepIndex(curStepIdx + 1);
      }
    }
    setPendingPin(null);
  }, [pushUndoSnapshot]);

  const handleCancelWiring = useCallback(() => {
    setPendingPin(null);
  }, []);

  const handleDeleteWire = useCallback(
    (wireId: string) => {
      pushUndoSnapshot();
      setWires((prev) => prev.filter((w) => w.id !== wireId));
    },
    [pushUndoSnapshot],
  );

  const handleWireStep = (step: AssemblyStep) => {
    const exists = wires.some((w) => wireMatchesPins(w, step.from, step.to));
    if (!exists) {
      pushUndoSnapshot();
      setWires((prev) => [
        ...prev,
        {
          id: `step-wire-${step.id}-${Date.now()}`,
          from: step.from,
          to: step.to,
          color: step.wireColor,
        },
      ]);
      soundEngine.playWireSnap();
    }
    if (activeStepIndex < steps.length - 1) {
      setActiveStepIndex(activeStepIndex + 1);
    }
  };

  const handleAutoWire = () => {
    setCodeTimeline(null);
    suppressNextMissionCelebrationRef.current = false;
    soundEngine.playWireSnap();
    if (activeMission) {
      pushUndoSnapshot();
      setComponents(activeMission.components);
      setWires(activeMission.targetWires);
      setActiveGpioPins(activeMission.activeGpioPins);
      setIsRunning(true);
      setPendingPin(null);
      return;
    }
    if (steps.length > 0) {
      pushUndoSnapshot();
      const built: Wire[] = steps.map((s, idx) => ({
        id: `auto-${idx}-${Date.now()}`,
        from: s.from,
        to: s.to,
        color: s.wireColor,
      }));
      setWires(built);
      setIsRunning(true);
    }
  };

  const handleLaunchMission = (mission: CircuitMission, prewired = false) => {
    resetUndoHistory();
    setCodeTimeline(null);
    prevMissionCompleteRef.current = false;
    suppressNextMissionCelebrationRef.current = prewired;
    setCelebration(null);
    setActiveMission(mission);
    setActiveBoardId(mission.boardId);
    setSelectedHeroPartId(null);
    setHeroMode('explore');
    setComponents(mission.components.map((c) => ({ ...c })));
    setWires(prewired ? mission.targetWires.map((w) => ({ ...w })) : []);
    setSteps(mission.steps);
    setActiveStepIndex(0);
    setActiveGpioPins([...mission.activeGpioPins]);
    setCodeLanguage(mission.codeLanguage);
    setCodeSnippet(mission.codeSnippet);
    setIsRunning(prewired);
    setPendingPin(null);
    setSelectedComponentId(null);
    setDeckTab('steps');
    setMissionPickerOpen(false);
    setProjectsModalOpen(false);
  };

  const handleSelectBoard = (board: BoardSpec, scrollTarget?: SectionId) => {
    setSelectedHeroPartId(null);
    setHeroMode('explore');
    const matchingMission = BUILTIN_MISSIONS.find((m) => m.boardId === board.id);
    if (matchingMission) {
      handleLaunchMission(matchingMission, true);
    } else {
      const starter = buildStarterCircuitForBoard(board);
      setActiveMission(null);
      setActiveBoardId(starter.boardId);
      setComponents(starter.components);
      setWires(starter.wires);
      setSteps(starter.steps);
      setActiveStepIndex(0);
      setActiveGpioPins(starter.activeGpioPins);
      setCodeLanguage(starter.codeLanguage);
      setCodeSnippet(starter.codeSnippet);
      setIsRunning(false);
      setPendingPin(null);
      setSelectedComponentId(null);
      setDeckTab('steps');
    }
    if (scrollTarget) {
      scrollToSection(scrollTarget);
    }
  };

  const handleLaunchMissionRef = useRef(handleLaunchMission);
  handleLaunchMissionRef.current = handleLaunchMission;

  const handleSelectBoardRef = useRef(handleSelectBoard);
  handleSelectBoardRef.current = handleSelectBoard;

  const handleOpenSeoBoard = useCallback(
    (board: BoardSpec) => {
      navigateRouteUrl(getBoardPath(board.id), { kind: 'board', boardId: board.id });
      handleSelectBoardRef.current(board, 'boards');
    },
    [navigateRouteUrl],
  );

  const handleOpenSeoMission = useCallback(
    (mission: CircuitMission) => {
      navigateRouteUrl(getProjectPath(mission.id), { kind: 'project', missionId: mission.id });
      handleLaunchMissionRef.current(mission, true);
      scrollToSection('workbench');
    },
    [navigateRouteUrl, scrollToSection],
  );

  const handleHeroSelectBoard = useCallback((b: BoardSpec) => {
    handleSelectBoardRef.current(b);
  }, []);

  const handleHeroOpenWorkbench = useCallback(() => {
    scrollToSection('workbench');
  }, [scrollToSection]);

  const handleHeroCelebrate = useCallback(
    (title: string, subtitle: string, xp: number) => {
      triggerCelebration('mission', title, subtitle, xp);
    },
    [triggerCelebration],
  );

  const handleAddComponent = useCallback(
    (typeId: ComponentTypeId) => {
      pushUndoSnapshot();
      const spec = getComponentSpec(typeId);
      const newId = `${typeId.replace(/-/g, '_')}_${Date.now().toString(36).slice(-4)}`;
      setComponents((prev) => {
        const count = prev.length;
        const x = 355 + (count % 3) * 145;
        const y = 68 + Math.floor(count / 3) * 135;
        const newComp: PlacedComponent = {
          instanceId: newId,
          typeId,
          label: `${spec.shortName} ${count + 1}`,
          x: Math.min(710, x),
          y: Math.min(315, y),
          rotation: 0,
          controlValue: spec.interactiveControl?.defaultValue ?? 0,
        };
        return [...prev, newComp];
      });
      setSelectedComponentId(newId);
    },
    [pushUndoSnapshot],
  );

  const handleRemoveComponent = useCallback(
    (instanceId: string) => {
      pushUndoSnapshot();
      setComponents((prev) => prev.filter((c) => c.instanceId !== instanceId));
      setWires((prev) => prev.filter((w) => w.from.nodeId !== instanceId && w.to.nodeId !== instanceId));
      setSelectedComponentId((cur) => (cur === instanceId ? null : cur));
    },
    [pushUndoSnapshot],
  );

  const handleMoveComponent = useCallback((instanceId: string, x: number, y: number) => {
    setComponents((prev) =>
      prev.map((c) => (c.instanceId === instanceId ? (c.x === x && c.y === y ? c : { ...c, x, y }) : c)),
    );
  }, []);

  const handleRotateComponent = useCallback(
    (instanceId: string, deltaDeg = 90) => {
      pushUndoSnapshot();
      soundEngine.playUiClick();
      setComponents((prev) =>
        prev.map((c) =>
          c.instanceId === instanceId
            ? { ...c, rotation: rotateComponentAngle(c.rotation, deltaDeg) }
            : c,
        ),
      );
    },
    [pushUndoSnapshot],
  );

  const handleUpdateControl = useCallback((instanceId: string, controlValue: number) => {
    setComponents((prev) =>
      prev.map((c) => (c.instanceId === instanceId ? { ...c, controlValue } : c)),
    );
  }, []);

  const handleToggleButton = useCallback((instanceId: string) => {
    soundEngine.playUiClick();
    setComponents((prev) =>
      prev.map((c) =>
        c.instanceId === instanceId ? { ...c, controlValue: c.controlValue > 0 ? 0 : 1 } : c,
      ),
    );
  }, []);

  const handleToggleGpio = useCallback((pinId: string) => {
    setCodeTimeline(null);
    soundEngine.playUiClick();
    setActiveGpioPins((prev) =>
      prev.includes(pinId) ? prev.filter((p) => p !== pinId) : [...prev, pinId],
    );
  }, []);

  const handleApplyCodeResult = (result: CodeRunResult, challengeId: string, xpReward?: number) => {
    if (!result.success) return;
    if (result.timeline && result.timeline.length > 1) {
      setCodeTimeline([...result.timeline]);
    } else {
      setCodeTimeline(null);
      if (result.highPins.length > 0 || result.lowPins.length > 0) {
        setActiveGpioPins((prev) => {
          const next = new Set(prev);
          for (const p of result.highPins) next.add(p);
          for (const p of result.lowPins) next.delete(p);
          return Array.from(next);
        });
      }
    }
    setIsRunning(true);
    if (result.passedChallenge) {
      soundEngine.playSuccessChime();
      const matched = CODE_CHALLENGES.find((c) => c.id === challengeId);
      const reward = xpReward ?? matched?.xp ?? 100;
      const challengeSubtitle = matched
        ? pickLangText(matched.title, lang)
        : isHi
          ? 'Code simulation par smoothly chal gaya!'
          : 'Code executed and passed on hardware!';
      triggerCelebration('code', 'Code Challenge Passed!', challengeSubtitle, reward);
      if (!completedCodeIds.includes(challengeId)) {
        setCompletedCodeIds((prev) => [...prev, challengeId]);
      }
    } else {
      soundEngine.playUiClick();
    }
  };

  const handleRunFromAcademy = (result: CodeRunResult, cLang: CodeLangId, code: string) => {
    setCodeLanguage(cLang === 'python' ? 'Python' : cLang === 'c' ? 'Embedded C' : 'Arduino C++');
    setCodeSnippet(code);
    handleApplyCodeResult(result, 'academy-run');
    setCodeStudioModalOpen(false);
    setDeckTab('code');
    scrollToSection('workbench');
  };

  const handleSaveCurrentProject = (name: string) => {
    soundEngine.playUiClick();
    const project = createSavedProject({
      name,
      board: activeBoard,
      components,
      wires,
      activeGpioPins,
      codeLanguage,
      codeSnippet,
    });
    setSavedProjects((prev) => [project, ...prev]);
    if (cloudUser) {
      void saveUserCloudProject(cloudUser.uid, project).catch((err) => {
        console.error('Failed to save project to Supabase:', err);
      });
    }
  };

  const handleDeleteSavedProject = (id: string) => {
    setSavedProjects((prev) => prev.filter((p) => p.id !== id));
    if (cloudUser) {
      void deleteUserCloudProject(cloudUser.uid, id).catch((err) => {
        console.error('Failed to delete project from Supabase:', err);
      });
    }
  };

  const handleExportCircuitJson = useCallback(() => {
    soundEngine.playUiClick();
    const payload = {
      exportedAt: new Date().toISOString(),
      boardId: activeBoard.id,
      boardName: activeBoard.name,
      missionTitle: activeMission ? pickLangText(activeMission.title, lang) : null,
      activeGpioPins,
      codeLanguage,
      codeSnippet,
      components,
      wires,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `circuitcraft-${activeBoard.id}-${Date.now().toString(36)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [activeBoard, activeMission, lang, activeGpioPins, codeLanguage, codeSnippet, components, wires]);

  const handleLoadSavedProject = (project: SavedCircuitProject) => {
    resetUndoHistory();
    setCodeTimeline(null);
    setActiveMission(null);
    setActiveBoardId(project.boardId);
    setComponents(project.components.map((c) => ({ ...c })));
    setWires(project.wires.map((w) => ({ ...w, from: { ...w.from }, to: { ...w.to } })));
    setSteps([]);
    setActiveStepIndex(0);
    setActiveGpioPins([...project.activeGpioPins]);
    setCodeLanguage(project.codeLanguage);
    setCodeSnippet(project.codeSnippet);
    setIsRunning(true);
    setPendingPin(null);
    setSelectedComponentId(null);
    soundEngine.playWireSnap();
    scrollToSection('workbench');
  };

  const handleAddCustomBoard = useCallback((board: BoardSpec) => {
    resetUndoHistory();
    setCustomBoards((prev) => [board, ...prev.filter((b) => b.id !== board.id)]);
    setActiveBoardId(board.id);
    setActiveMission(null);
    setCodeTimeline(null);
    setWires([]);
    setComponents([]);
    setSteps([]);
    setActiveStepIndex(0);
    setActiveGpioPins([]);
    setSelectedHeroPartId(null);
    setHeroMode('explore');
    soundEngine.playSuccessChime();
    scrollToSection('workbench');
  }, []);

  const handleLoadBotBlueprint = (bp: BotBlueprintPayload) => {
    resetUndoHistory();
    const resolvedBoard = getBoardById(bp.boardId, customBoards);
    setActiveMission(null);
    setActiveBoardId(resolvedBoard.id);

    const nextComponents: PlacedComponent[] = bp.components.map((c, idx) => {
      const spec = getComponentSpec(c.typeId);
      return {
        instanceId: c.instanceId || `bot_c_${idx}`,
        typeId: c.typeId,
        label: c.label || spec.shortName,
        x: Math.max(335, Math.min(720, Math.round(c.x || 360 + (idx % 3) * 145))),
        y: Math.max(52, Math.min(310, Math.round(c.y || 75 + Math.floor(idx / 3) * 140))),
        controlValue: c.controlValue ?? spec.interactiveControl?.defaultValue ?? 0,
      };
    });

    const nextWires: Wire[] = bp.wires.map((w, idx) => ({
      id: `bot-w-${idx}-${Date.now()}`,
      from: { nodeId: w.fromNodeId, pinId: w.fromPinId },
      to: { nodeId: w.toNodeId, pinId: w.toPinId },
      color: w.color || '#1E56C5',
    }));

    const nextSteps: AssemblyStep[] = bp.steps.map((s, idx) => ({
      id: `bot-step-${idx}`,
      title: { en: s.title, hinglish: s.title, [lang]: s.title },
      instruction: { en: s.instruction, hinglish: s.instruction, [lang]: s.instruction },
      whyItMatters: { en: s.whyItMatters, hinglish: s.whyItMatters, [lang]: s.whyItMatters },
      from: { nodeId: s.fromNodeId, pinId: s.fromPinId },
      to: { nodeId: s.toNodeId, pinId: s.toPinId },
      wireColor: s.wireColor || '#1E56C5',
    }));

    setComponents(nextComponents);
    setWires(nextWires);
    setSteps(nextSteps);
    setActiveStepIndex(0);
    setActiveGpioPins(bp.activeGpioPins ?? []);
    setCodeLanguage(bp.codeLanguage || 'Arduino C++');
    setCodeSnippet(bp.codeSnippet || '');
    setIsRunning(true);
    setPendingPin(null);
    setSelectedComponentId(null);
    setDeckTab('steps');
    setBuddyOpen(false);
    scrollToSection('workbench');
  };

  const handleToggleTheme = () => {
    soundEngine.playUiClick();
    setTheme((prev) => toggleAppTheme(prev));
  };

  const handleInspectPartIn3D = useCallback(
    (partId: string) => {
      setHeroMode('explore');
      setSelectedHeroPartId(partId);
      scrollToSection('boards');
    },
    [scrollToSection],
  );

  const handleLoadCodeToWorkbench = useCallback(
    (code: string, language: string) => {
      setCodeSnippet(code);
      setCodeLanguage(language);
      setDeckTab('code');
      scrollToSection('workbench');
    },
    [scrollToSection],
  );

  const handleLaunchMissionId = useCallback(
    (missionId?: string) => {
      const found = BUILTIN_MISSIONS.find((m) => m.id === missionId);
      if (found) {
        handleLaunchMissionRef.current(found, false);
        scrollToSection('workbench');
      }
    },
    [scrollToSection],
  );

  const handleStartQuizFromSection = useCallback(() => {
    setSelectedHeroPartId(null);
    setHeroMode('quiz');
    scrollToSection('boards');
  }, [scrollToSection]);

  const handleStartAssembleFromSection = useCallback(() => {
    setSelectedHeroPartId(null);
    setHeroMode('assemble');
    scrollToSection('boards');
  }, [scrollToSection]);

  const handleSelectBoardFromCompare = useCallback(
    (b: BoardSpec) => {
      handleSelectBoardRef.current(b, 'boards');
    },
    [],
  );

  const handleConsumeQueuedPrompt = useCallback(() => {
    setQueuedBuddyPrompt(null);
  }, []);

  const handleAppendBuddyMessage = useCallback((msg: BotMessage) => {
    setBotMessages((prev) => [...prev, msg]);
  }, []);

  const boardMissions = useMemo(
    () => BUILTIN_MISSIONS.filter((m) => m.boardId === activeBoard.id),
    [activeBoard.id],
  );

  return (
    <div className="min-h-screen flex flex-col cc-shell-texture text-[#0F2143] dark:text-[#F5F2EB]">
      {/* STRICT 3-ZONE STICKY EDITORIAL HEADER (No backdrop-blur over WebGL canvas to avoid per-pixel GPU readback) */}
      <header className="sticky top-0 z-40 h-14 bg-[#F7F3EA]/98 dark:bg-[#07080A]/98 border-b border-[#E2D9C9] dark:border-[#1B202B]">
        <div className="max-w-[1440px] mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          {/* Zone 1: Brand Icon + Editorial Serif Wordmark */}
          <button
            type="button"
            onClick={() => scrollToSection('boards')}
            className="inline-flex items-center gap-2.5 text-[#0F2143] dark:text-[#F5F2EB] shrink-0"
          >
            <span className="w-7 h-7 rounded-lg bg-[#0F2143] dark:bg-[#171C27] text-[#FAF7F1] dark:text-[#5294FF] flex items-center justify-center border border-[#0F2143] dark:border-[#2A3244]">
              <Cpu className="w-4 h-4" />
            </span>
            <span className="font-serif text-[19px] font-semibold tracking-tight">
              CircuitCraft
            </span>
          </button>

          {/* Zone 2: Clean Single-Line Anchor Navigation with Active Bottom Rule */}
          <nav aria-label="Primary sections" className="hidden md:flex items-center gap-5 lg:gap-7 h-full">
            {(
              [
                { id: 'boards' as const, label: ed.navBoards },
                { id: 'workbench' as const, label: ed.navWorkbench },
                { id: 'lesson' as const, label: ed.navLesson },
                { id: 'quiz' as const, label: ed.navQuiz },
                { id: 'compare' as const, label: ed.navCompare },
                { id: 'faq' as const, label: 'FAQ' },
              ] as Array<{ id: SectionId; label: string }>
            ).map((item) => {
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-testid={`nav-${item.id}`}
                  onClick={() => {
                    soundEngine.playUiClick();
                    scrollToSection(item.id);
                  }}
                  className={`relative h-full inline-flex items-center text-[13.5px] whitespace-nowrap transition-colors ${
                    active
                      ? 'font-semibold text-[#0F2143] dark:text-[#F5F2EB]'
                      : 'font-medium text-[#4D5E78] dark:text-[#8E98AA] hover:text-[#0F2143] dark:hover:text-[#F5F2EB]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#0F2143] dark:bg-[#5294FF]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Smart Search + Google Cloud Sync + 12-Language Picker + Theme Toggle */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              data-testid="header-search-btn"
              onClick={() => {
                soundEngine.playUiClick();
                setSearchModalOpen(true);
              }}
              aria-label="Search boards, parts, and live Google datasheets"
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full text-xs font-medium bg-white/90 dark:bg-[#11141C] text-[#0F2143] dark:text-[#F5F2EB] border border-[#DDD4C4] dark:border-[#262C3A] hover:bg-white dark:hover:bg-[#181C27]"
            >
              <Search className="w-3.5 h-3.5 text-[#1E56C5] dark:text-[#5294FF]" />
              <span className="hidden lg:inline">{isHi ? 'Search' : 'Search'}</span>
              <kbd className="hidden xl:inline px-1.5 py-0.5 rounded bg-[#EFE8DB] dark:bg-[#1A202D] text-[10px] font-mono text-[#4D5E78] dark:text-[#9BA4B5]">
                ⌘K
              </kbd>
            </button>

            <div ref={accountMenuRef} className="relative">
              {cloudUser ? (
                <button
                  type="button"
                  data-testid="header-auth-btn"
                  onClick={() => {
                    soundEngine.playUiClick();
                    setAccountMenuOpen((v) => !v);
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#E5F4EE] dark:bg-[#112A20] text-[#0E7D56] dark:text-[#26C485] border border-[#B6E2CF] dark:border-[#1E4B39]"
                >
                  {cloudUser.photoURL ? (
                    <img
                      src={cloudUser.photoURL}
                      alt={cloudUser.displayName || 'User'}
                      referrerPolicy="no-referrer"
                      className="w-5 h-5 rounded-full object-cover"
                    />
                  ) : (
                    <span className="w-5 h-5 rounded-full bg-[#0E7D56] text-white text-[10px] flex items-center justify-center">
                      {(cloudUser.displayName || 'U').slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  <span className="hidden sm:inline max-w-[84px] truncate">
                    {(cloudUser.displayName || 'Synced').split(' ')[0]}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  data-testid="header-auth-btn"
                  onClick={handleOpenAuthModal}
                  className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full text-xs font-semibold bg-[#0F2143] hover:bg-[#17305F] dark:bg-[#5294FF] dark:hover:bg-[#6CA6FF] text-[#FAF7F1] dark:text-[#07080A]"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{isHi ? 'Cloud Login' : 'Sign In'}</span>
                </button>
              )}

              {accountMenuOpen && cloudUser && (
                <div
                  data-testid="header-account-menu"
                  className="absolute right-0 top-full mt-2 w-[260px] z-50 rounded-2xl bg-white dark:bg-[#0E1015] border border-[#DDD4C4] dark:border-[#262C3A] shadow-2xl p-3 space-y-2.5"
                >
                  <div className="pb-2 border-b border-[#EFE8DB] dark:border-[#1E232E]">
                    <div className="text-xs font-semibold text-[#0F2143] dark:text-[#F5F2EB] truncate">
                      {cloudUser.displayName || 'Hardware Maker'}
                    </div>
                    {cloudUser.email && (
                      <div className="text-[10px] text-[#62738E] dark:text-[#8A94A8] truncate">
                        {cloudUser.email}
                      </div>
                    )}
                    <div className="mt-1 inline-flex items-center gap-1 text-[10px] font-mono text-[#0E7D56] dark:text-[#26C485]">
                      <Cloud className="w-3 h-3" />
                      <span>
                        {cloudSyncingNow
                          ? 'Syncing Now...'
                          : cloudSynced
                            ? 'Supabase Cloud Active'
                            : 'Syncing to Cloud...'}
                      </span>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 text-center">
                    <div className="rounded-xl bg-[#FAF7F1] dark:bg-[#141822] px-2 py-1.5">
                      <div className="text-[10px] font-mono text-[#62738E] dark:text-[#8A94A8]">XP</div>
                      <div className="text-xs font-mono font-bold text-[#0F2143] dark:text-[#F5F2EB]">
                        {totalXp}
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#FAF7F1] dark:bg-[#141822] px-2 py-1.5">
                      <div className="text-[10px] font-mono text-[#62738E] dark:text-[#8A94A8]">SAVED</div>
                      <div className="text-xs font-mono font-bold text-[#0F2143] dark:text-[#F5F2EB]">
                        {savedProjects.length}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={cloudSyncingNow}
                    onClick={() => void handleSyncNow()}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EBF2FE] dark:bg-[#15243E] hover:bg-[#DCE9FD] dark:hover:bg-[#1D3152] text-xs font-semibold text-[#1E56C5] dark:text-[#5294FF] disabled:opacity-60"
                  >
                    <Cloud className="w-3.5 h-3.5" />
                    <span>{cloudSyncingNow ? 'Syncing...' : isHi ? 'Sync Cloud Now' : 'Sync Cloud Now'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSignOut()}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#FAF7F1] dark:bg-[#161B26] hover:bg-[#EFE8DB] dark:hover:bg-[#1F2636] text-xs font-semibold text-[#C53045] dark:text-[#F25769]"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>{isHi ? 'Sign Out' : 'Sign Out'}</span>
                  </button>
                </div>
              )}

              {authError && !cloudUser && (
                <div
                  data-testid="header-auth-error"
                  className="absolute right-0 top-full mt-2 w-[300px] z-50 rounded-2xl bg-white dark:bg-[#0E1015] border border-[#F3C6CE] dark:border-[#4C1D29] shadow-2xl p-3 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[11px] font-semibold text-[#C53045] dark:text-[#F25769]">
                      {isHi ? 'Cloud Login Notice' : 'Cloud Login Notice'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setAuthError(null)}
                      className="text-[#62738E] hover:text-[#0F2143] dark:hover:text-white"
                      aria-label="Dismiss auth notice"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-[11px] leading-relaxed text-[#344663] dark:text-[#B5BECD]">
                    {authError}
                  </p>
                </div>
              )}
            </div>

            <div ref={langMenuRef} className="relative">
              <button
                type="button"
                data-testid="header-lang-btn"
                onClick={() => {
                  soundEngine.playUiClick();
                  setLangMenuOpen((v) => !v);
                }}
                aria-expanded={langMenuOpen}
                aria-label={ed.chooseLanguage}
                className="inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 rounded-full text-xs font-medium bg-white/90 dark:bg-[#11141C] text-[#0F2143] dark:text-[#F5F2EB] border border-[#DDD4C4] dark:border-[#262C3A] hover:bg-white dark:hover:bg-[#181C27]"
              >
                <Globe className="w-3.5 h-3.5 text-[#1E56C5] dark:text-[#5294FF] shrink-0" />
                <span className="max-w-[58px] sm:max-w-[96px] truncate">{activeLangMeta.label}</span>
                <ChevronDown className={`w-3 h-3 text-[#62738E] dark:text-[#8E98AA] shrink-0 transition-transform ${langMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              {langMenuOpen && (
                <div
                  data-testid="header-lang-menu"
                  className="absolute right-0 top-full mt-2 w-[290px] sm:w-[320px] z-50 rounded-2xl bg-white dark:bg-[#0E1015] border border-[#DDD4C4] dark:border-[#262C3A] shadow-2xl shadow-[#0F2143]/15 dark:shadow-black/75 p-2"
                >
                  <div className="px-2.5 py-1.5 border-b border-[#EFE8DB] dark:border-[#1E232E] flex items-center justify-between">
                    <span className="text-[10px] font-mono font-semibold uppercase tracking-[0.14em] text-[#4D5E78] dark:text-[#9BA4B5]">
                      {ed.chooseLanguage} ({LANGUAGES.length})
                    </span>
                    <span className="text-[10px] font-mono text-[#1E56C5] dark:text-[#5294FF]">
                      {activeLangMeta.code.toUpperCase()}
                    </span>
                  </div>
                  <div className="mt-1.5 grid grid-cols-2 gap-1 max-h-[300px] overflow-y-auto">
                    {LANGUAGES.map((item) => {
                      const active = item.code === lang;
                      return (
                        <button
                          key={item.code}
                          type="button"
                          data-testid={`lang-option-${item.code}`}
                          onClick={() => {
                            soundEngine.playUiClick();
                            setLang(item.code);
                            setLangMenuOpen(false);
                          }}
                          className={`flex items-center justify-between gap-1.5 px-2.5 py-2 rounded-xl text-left transition-colors ${
                            active
                              ? 'bg-[#EEF4FC] dark:bg-[#172642] text-[#0F2143] dark:text-[#86B4FF] font-semibold'
                              : 'hover:bg-[#FAF7F1] dark:hover:bg-[#161A24] text-[#0F2143] dark:text-[#E6E2D9]'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-xs leading-tight truncate">{item.label}</div>
                            <div className="text-[10px] text-[#62738E] dark:text-[#848E9F] truncate">
                              {item.nativeName}
                            </div>
                          </div>
                          {active && <Check className="w-3.5 h-3.5 text-[#1E56C5] dark:text-[#5294FF] shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              data-testid="theme-toggle-btn"
              onClick={handleToggleTheme}
              aria-label={theme === 'light' ? 'Switch to Pitch Black dark theme' : 'Switch to Cream & Navy light theme'}
              className="inline-flex items-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-full text-xs font-medium bg-white/90 dark:bg-[#11141C] text-[#0F2143] dark:text-[#F5F2EB] border border-[#DDD4C4] dark:border-[#262C3A] hover:bg-white dark:hover:bg-[#181C27] shrink-0"
            >
              {theme === 'light' ? (
                <>
                  <Moon className="w-3.5 h-3.5 text-[#0F2143]" />
                  <span className="hidden sm:inline">{ed.themeDark}</span>
                </>
              ) : (
                <>
                  <Sun className="w-3.5 h-3.5 text-[#E59A4B]" />
                  <span className="hidden sm:inline">{ed.themeLight}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 min-w-0">
        {/* HERO: FULL-BLEED INTERACTIVE 3D BOARD STAGE + BOARD CAROUSEL DOCK */}
        <ErrorBoundary fallbackTitle="3D Showcase paused on this device">
          <Hero3DBoardShowcase
          boards={allBoards}
          activeBoard={activeBoard}
          theme={theme}
          lang={lang}
          mode={heroMode}
          selectedPartId={selectedHeroPartId}
          onSelectBoard={handleHeroSelectBoard}
          onSelectPart={setSelectedHeroPartId}
          onModeChange={setHeroMode}
          onOpenWorkbench={handleHeroOpenWorkbench}
          onCelebrate={handleHeroCelebrate}
        />
        </ErrorBoundary>

        {/* SECTION 01 — WORKBENCH ("Wire it up on the workbench") */}
        <section
          id="workbench"
          data-testid="workbench-section"
          className="scroll-mt-16 py-14 sm:py-16 px-4 sm:px-6"
        >
          <div className="max-w-[1400px] mx-auto">
            {/* Editorial 2-Column Section Intro */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end pb-7">
              <div className="lg:col-span-6">
                <p className="text-[11px] font-mono font-semibold uppercase tracking-[0.16em] text-[#4D5E78] dark:text-[#9BA4B5]">
                  {ed.wbEyebrow}
                </p>
                <h2 className="mt-2.5 font-serif text-3xl sm:text-[40px] leading-[1.12] font-medium tracking-tight text-[#0F2143] dark:text-[#F5F2EB]">
                  {ed.wbHeading}
                </h2>
                <p className="mt-2.5 text-[15px] leading-relaxed text-[#4D5E78] dark:text-[#9BA4B5] max-w-xl">
                  {ed.wbSub}
                </p>
              </div>

              <div className="lg:col-span-6 grid grid-cols-3 gap-5 pt-2 lg:pt-0">
                <div>
                  <p className="text-xs font-semibold text-[#0F2143] dark:text-[#F5F2EB]">
                    {ed.wbPillar1Title}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#4D5E78] dark:text-[#9BA4B5]">
                    {ed.wbPillar1Body}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#0F2143] dark:text-[#F5F2EB]">
                    {ed.wbPillar2Title}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#4D5E78] dark:text-[#9BA4B5]">
                    {ed.wbPillar2Body}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#0F2143] dark:text-[#F5F2EB]">
                    {ed.wbPillar3Title}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#4D5E78] dark:text-[#9BA4B5]">
                    {ed.wbPillar3Body}
                  </p>
                </div>
              </div>
            </div>

            {/* WORKBENCH STUDIO FRAME */}
            <div
              className={`rounded-3xl bg-white dark:bg-[#0E1015] border border-[#DDD4C4] dark:border-[#232833] shadow-[0_14px_38px_rgba(15,33,67,0.07)] dark:shadow-[0_18px_46px_rgba(0,0,0,0.65)] overflow-hidden flex flex-col ${
                isStageExpanded ? 'fixed inset-3 sm:inset-5 z-50' : ''
              }`}
            >
              {/* Single Clean Workbench Toolbar */}
              <div className="relative px-3.5 py-2.5 bg-[#FAF7F1] dark:bg-[#12151D] border-b border-[#E6DEC9] dark:border-[#1F2430] flex flex-wrap items-center justify-between gap-2">
                {/* Left: Missions Dropdown + Active Mission Info */}
                <div className="flex items-center gap-2 min-w-0">
                  <div className="relative">
                    <button
                      type="button"
                      data-testid="workbench-missions-btn"
                      onClick={() => setMissionPickerOpen((v) => !v)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white dark:bg-[#181C25] border border-[#C6BAA6] dark:border-[#323949] text-xs font-semibold text-[#0F2143] dark:text-[#F5F2EB] hover:bg-[#F4EFE6] dark:hover:bg-[#1F2533]"
                    >
                      <span>{ed.missionsBtn}</span>
                      <ChevronDown className="w-3.5 h-3.5 text-[#4D5E78] dark:text-[#9BA4B5]" />
                    </button>

                    {missionPickerOpen && (
                      <div className="absolute left-0 top-full mt-2 w-[310px] z-30 rounded-2xl bg-white dark:bg-[#10131A] border border-[#DDD4C4] dark:border-[#2B3140] shadow-xl p-2 space-y-1">
                        <div className="px-2.5 py-1.5 flex items-center justify-between">
                          <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-[#4D5E78] dark:text-[#9BA4B5]">
                            {activeBoard.shortName} {ed.missionsBtn}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setMissionPickerOpen(false);
                              setProjectsModalOpen(true);
                            }}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1E56C5] dark:text-[#5294FF] hover:underline"
                          >
                            <Gamepad2 className="w-3 h-3" />
                            {ed.allLevelsBtn} ({BUILTIN_MISSIONS.length})
                          </button>
                        </div>
                        {(boardMissions.length > 0 ? boardMissions : BUILTIN_MISSIONS.slice(0, 6)).map(
                          (mission) => {
                            const isCur = activeMission?.id === mission.id;
                            return (
                              <button
                                key={mission.id}
                                type="button"
                                onClick={() => handleLaunchMission(mission, false)}
                                className={`w-full text-left px-3 py-2 rounded-xl text-xs transition-colors ${
                                  isCur
                                    ? 'bg-[#EEF4FC] dark:bg-[#192845] text-[#0F2143] dark:text-[#86B4FF] font-semibold'
                                    : 'hover:bg-[#FAF7F1] dark:hover:bg-[#181C25] text-[#0F2143] dark:text-[#F5F2EB]'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="truncate">{pickLangText(mission.title, lang)}</span>
                                  <span className="text-[10px] font-mono text-[#62738E] dark:text-[#848E9F] shrink-0">
                                    +{mission.xp} XP
                                  </span>
                                </div>
                              </button>
                            );
                          },
                        )}
                      </div>
                    )}
                  </div>

                  <div className="hidden sm:flex items-center gap-2 min-w-0">
                    <span className="text-xs font-semibold text-[#0F2143] dark:text-[#F5F2EB] truncate max-w-[230px]">
                      {activeMission
                        ? pickLangText(activeMission.title, lang)
                        : `${activeBoard.shortName} Free Sandbox`}
                    </span>
                    <span className="text-[11px] font-mono text-[#62738E] dark:text-[#848E9F] whitespace-nowrap">
                      {activeBoard.shortName} · {wires.length} wires
                    </span>
                  </div>
                </div>

                {/* Right: Primary Simulation & Wiring Controls */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {/* Run / Stop Primary CTA */}
                  <button
                    type="button"
                    data-testid="run-sim-btn"
                    onClick={() => {
                      soundEngine.playUiClick();
                      setIsRunning((v) => !v);
                    }}
                    className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold shadow-xs ${
                      isRunning
                        ? 'bg-[#C53045] hover:bg-[#AB2438] text-white'
                        : 'bg-[#0E7D56] hover:bg-[#0B6646] dark:bg-[#26C485] dark:hover:bg-[#35D494] text-white dark:text-[#07080A]'
                    }`}
                  >
                    {isRunning ? (
                      <>
                        <Square className="w-3 h-3 fill-current" />
                        <span>{ui.stopSimulation}</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3 h-3 fill-current" />
                        <span>{ui.runSimulation}</span>
                      </>
                    )}
                  </button>

                  {/* Wire it for me */}
                  <button
                    type="button"
                    data-testid="auto-wire-btn"
                    onClick={handleAutoWire}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white dark:bg-[#181C25] border border-[#C6BAA6] dark:border-[#323949] text-xs font-medium text-[#0F2143] dark:text-[#F5F2EB] hover:bg-[#F4EFE6] dark:hover:bg-[#202634]"
                  >
                    <Wand2 className="w-3.5 h-3.5 text-[#1E56C5] dark:text-[#5294FF]" />
                    <span className="hidden md:inline">{ed.wireForMeBtn}</span>
                  </button>

                  {/* Undo / Redo / Clear Wires */}
                  <button
                    type="button"
                    data-testid="workbench-undo-btn"
                    onClick={handleUndo}
                    disabled={historyStack.past.length === 0}
                    title="Undo (Ctrl+Z)"
                    aria-label="Undo workbench edit"
                    className="p-1.5 rounded-full bg-white dark:bg-[#181C25] border border-[#DDD4C4] dark:border-[#2B3140] text-[#4D5E78] dark:text-[#9BA4B5] hover:text-[#0F2143] dark:hover:text-[#F5F2EB] disabled:opacity-40"
                  >
                    <Undo2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    data-testid="workbench-redo-btn"
                    onClick={handleRedo}
                    disabled={historyStack.future.length === 0}
                    title="Redo (Ctrl+Y)"
                    aria-label="Redo workbench edit"
                    className="p-1.5 rounded-full bg-white dark:bg-[#181C25] border border-[#DDD4C4] dark:border-[#2B3140] text-[#4D5E78] dark:text-[#9BA4B5] hover:text-[#0F2143] dark:hover:text-[#F5F2EB] disabled:opacity-40"
                  >
                    <Redo2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    data-testid="clear-wires-btn"
                    onClick={() => {
                      pushUndoSnapshot();
                      soundEngine.playUiClick();
                      setWires([]);
                      setPendingPin(null);
                    }}
                    disabled={wires.length === 0}
                    title={ed.removeWiresBtn}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white dark:bg-[#181C25] border border-[#DDD4C4] dark:border-[#2B3140] text-xs font-medium text-[#4D5E78] dark:text-[#9BA4B5] hover:text-[#C53045] dark:hover:text-[#F25769] disabled:opacity-40"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span className="hidden lg:inline">{ed.removeWiresBtn}</span>
                  </button>

                  {/* 2D / 3D Switch */}
                  <div className="inline-flex items-center p-0.5 rounded-full bg-[#EFE8DB] dark:bg-[#181C25] border border-[#DDD4C4] dark:border-[#2B3140]">
                    <button
                      type="button"
                      data-testid="stage-mode-2d"
                      onClick={() => setStageViewMode('2d')}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                        stageViewMode === '2d'
                          ? 'bg-[#0F2143] text-[#FAF7F1] dark:bg-[#5294FF] dark:text-[#07080A]'
                          : 'text-[#4D5E78] dark:text-[#9BA4B5]'
                      }`}
                    >
                      2D
                    </button>
                    <button
                      type="button"
                      data-testid="stage-mode-3d"
                      onClick={() => setStageViewMode('3d')}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                        stageViewMode === '3d'
                          ? 'bg-[#0F2143] text-[#FAF7F1] dark:bg-[#5294FF] dark:text-[#07080A]'
                          : 'text-[#4D5E78] dark:text-[#9BA4B5]'
                      }`}
                    >
                      <Box className="w-3 h-3" />
                      3D
                    </button>
                  </div>

                  {/* Save / BOM */}
                  <button
                    type="button"
                    data-testid="open-saved-btn"
                    onClick={() => setSavedModalOpen(true)}
                    title="Save project or view BOM"
                    className="p-1.5 rounded-full bg-white dark:bg-[#181C25] border border-[#DDD4C4] dark:border-[#2B3140] text-[#4D5E78] dark:text-[#9BA4B5] hover:text-[#0F2143] dark:hover:text-[#F5F2EB]"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                  </button>

                  {/* Export Circuit JSON */}
                  <button
                    type="button"
                    data-testid="export-circuit-btn"
                    onClick={handleExportCircuitJson}
                    title="Export Circuit JSON"
                    aria-label="Export circuit schematic as JSON"
                    className="p-1.5 rounded-full bg-white dark:bg-[#181C25] border border-[#DDD4C4] dark:border-[#2B3140] text-[#4D5E78] dark:text-[#9BA4B5] hover:text-[#0F2143] dark:hover:text-[#F5F2EB]"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>

                  {/* Keyboard Shortcuts */}
                  <button
                    type="button"
                    data-testid="shortcuts-btn"
                    onClick={() => {
                      soundEngine.playUiClick();
                      setShortcutsModalOpen(true);
                    }}
                    title="Keyboard Shortcuts (?)"
                    aria-label="Open keyboard shortcuts"
                    className="hidden sm:inline-flex p-1.5 rounded-full bg-white dark:bg-[#181C25] border border-[#DDD4C4] dark:border-[#2B3140] text-[#4D5E78] dark:text-[#9BA4B5] hover:text-[#0F2143] dark:hover:text-[#F5F2EB]"
                  >
                    <Keyboard className="w-3.5 h-3.5" />
                  </button>

                  {/* Sound On/Off */}
                  <button
                    type="button"
                    onClick={() => setIsSoundMuted((v) => !v)}
                    title={isSoundMuted ? 'Unmute sounds' : 'Mute sounds'}
                    aria-label="Toggle sound effects"
                    className="p-1.5 rounded-full bg-white dark:bg-[#181C25] border border-[#DDD4C4] dark:border-[#2B3140] text-[#4D5E78] dark:text-[#9BA4B5] hover:text-[#0F2143] dark:hover:text-[#F5F2EB]"
                  >
                    {isSoundMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                  </button>

                  {/* Expand / Full Screen */}
                  <button
                    type="button"
                    data-testid="expand-stage-btn"
                    onClick={() => setIsStageExpanded((v) => !v)}
                    title={isStageExpanded ? 'Exit full screen' : 'Full screen workbench'}
                    aria-label="Toggle full screen workbench"
                    className="p-1.5 rounded-full bg-white dark:bg-[#181C25] border border-[#DDD4C4] dark:border-[#2B3140] text-[#4D5E78] dark:text-[#9BA4B5] hover:text-[#0F2143] dark:hover:text-[#F5F2EB]"
                  >
                    {isStageExpanded ? (
                      <Minimize2 className="w-3.5 h-3.5" />
                    ) : (
                      <Maximize2 className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>

              {/* Short Circuit Safety Banner (only when a real fault occurs) */}
              {simulation.shortCircuit && (
                <div className="px-4 py-2 bg-[#FCECEF] dark:bg-[#2A1016] border-b border-[#F4C4CE] dark:border-[#5C1F2B] flex items-center gap-2 text-xs font-semibold text-[#C53045] dark:text-[#F25769]">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{ui.shortCircuitAlert}</span>
                </div>
              )}

              {/* 3-COLUMN STUDIO WORKBENCH GRID: Left Shelf | Center Drafting Stage | Right Editorial Deck */}
              <div
                className={`grid grid-cols-1 lg:grid-cols-12 xl:grid-cols-[270px_minmax(0,1fr)_330px] min-h-0 flex-1 ${
                  isStageExpanded ? 'lg:grid-rows-[minmax(0,1fr)] h-full' : 'lg:grid-rows-[730px] lg:h-[730px]'
                }`}
              >
                {/* Column 1: Left Scrollable Parts & Modules Shelf */}
                <aside className="lg:col-span-3 xl:col-span-1 min-h-0 lg:h-full border-b lg:border-b-0 lg:border-r border-[#E6DEC9] dark:border-[#1F2430] bg-[#FAF7F1] dark:bg-[#0B0D12] overflow-y-auto max-h-[260px] lg:max-h-none">
                  <PartsPanel
                    lang={lang}
                    selectedComponent={
                      components.find((c) => c.instanceId === selectedComponentId) ?? null
                    }
                    onAddComponent={handleAddComponent}
                    onRemoveComponent={handleRemoveComponent}
                    onRotateComponent={handleRotateComponent}
                    onUpdateControl={handleUpdateControl}
                  />
                </aside>

                {/* Column 2: Center Interactive 2D/3D Simulation Canvas */}
                <div className="lg:col-span-6 xl:col-span-1 min-h-[420px] lg:min-h-0 lg:h-full relative flex flex-col min-w-0 overflow-hidden bg-[#FAF7F1] dark:bg-[#07080A]">
                  {stageViewMode === '2d' ? (
                    <CircuitWorkbenchCanvas
                      board={activeBoard}
                      components={components}
                      wires={wires}
                      simulation={simulation}
                      pendingPin={pendingPin}
                      selectedComponentId={selectedComponentId}
                      activeGpioPins={activeGpioPins}
                      activeStep={activeStep}
                      wireStyle={wireStyle}
                      zoom={canvasZoom}
                      onZoomChange={handleCanvasZoomChange}
                      isExpanded={isStageExpanded}
                      wiringIdleHint={ui.wiringPromptIdle}
                      wiringActiveHint={ui.wiringPromptActive}
                      cancelLabel={ui.cancelWiring}
                      onPinClick={handlePinClick}
                      onCancelWiring={handleCancelWiring}
                      onDeleteWire={handleDeleteWire}
                      onSelectComponent={handleSelectComponent}
                      onMoveComponent={handleMoveComponent}
                      onRotateComponent={handleRotateComponent}
                      onToggleButton={handleToggleButton}
                    />
                  ) : (
                    <ErrorBoundary fallbackTitle="3D Workbench canvas interrupted">
                      <Suspense
                        fallback={
                          <div className="flex-1 flex items-center justify-center text-xs font-mono text-[#4D5E78] dark:text-[#9BA4B5]">
                            Loading 3D Workbench...
                          </div>
                        }
                      >
                        <Circuit3DCanvas
                          board={activeBoard}
                          components={components}
                          wires={wires}
                          simulation={simulation}
                          activeGpioPins={activeGpioPins}
                          isExpanded={isStageExpanded}
                        />
                      </Suspense>
                    </ErrorBoundary>
                  )}

                  {/* Celebratory Confetti Overlay on Mission / Code / Quiz / Assembly Success */}
                  <CelebrationOverlay event={celebration} onComplete={handleCelebrationComplete} />

                  {/* Live Sensor Sliders & Quick GPIO Bar directly under the canvas */}
                  <LiveLabBar
                    board={activeBoard}
                    components={components}
                    activeGpioPins={activeGpioPins}
                    codeLoopLabel={codeTimeline ? `${codeLanguage} Loop` : null}
                    onStopCodeLoop={handleStopCodeLoop}
                    onToggleGpio={handleToggleGpio}
                    onUpdateControl={handleUpdateControl}
                  />

                  {/* Real-Time Multilingual Simulation Console beneath the canvas */}
                  <SimulationConsole
                    board={activeBoard}
                    components={electricalComponents}
                    wires={wires}
                    simulation={simulation}
                    lang={lang}
                    onSelectComponent={handleConsoleSelectComponent}
                  />
                </div>

                {/* Column 3: Right Editorial Deck (Steps | Code | Pins) */}
                <aside className="lg:col-span-3 xl:col-span-1 min-h-[340px] lg:min-h-0 lg:h-full overflow-hidden border-t lg:border-t-0 lg:border-l border-[#E6DEC9] dark:border-[#1F2430] bg-white dark:bg-[#0E1015] flex flex-col">
                  {/* Crisp 3-Tab Underline Strip */}
                  <div className="px-3 pt-2.5 border-b border-[#E6DEC9] dark:border-[#1F2430] flex items-center justify-between gap-2 shrink-0">
                    <div className="flex items-center gap-4">
                      {(
                        [
                          { id: 'steps' as const, label: ed.tabSteps },
                          { id: 'code' as const, label: ed.tabCode },
                          { id: 'pins' as const, label: ed.tabPins },
                          { id: 'ai' as const, label: 'AI' },
                        ] as Array<{ id: DeckTab; label: string }>
                      ).map((tab) => {
                        const active = deckTab === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            data-testid={`deck-tab-${tab.id}`}
                            onClick={() => setDeckTab(tab.id)}
                            className={`relative pb-2.5 text-xs font-semibold transition-colors ${
                              active
                                ? 'text-[#0F2143] dark:text-[#F5F2EB]'
                                : 'text-[#62738E] dark:text-[#848E9F] hover:text-[#0F2143] dark:hover:text-[#F5F2EB]'
                            }`}
                          >
                            {tab.label}
                            {active && (
                              <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#0F2143] dark:bg-[#5294FF]" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      data-testid="open-nocode-studio-btn"
                      onClick={() => setCodeStudioModalOpen(true)}
                      className="mb-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EFE8DB] dark:bg-[#181C25] text-[10.5px] font-semibold text-[#0F2143] dark:text-[#5294FF] hover:bg-[#E5DCCB] dark:hover:bg-[#222836]"
                    >
                      <Blocks className="w-3 h-3" />
                      <span>{ed.learnCodeBtn}</span>
                    </button>
                  </div>

                  {/* Deck Content Body */}
                  <div className="flex-1 overflow-y-auto min-h-0">
                    {deckTab === 'steps' && (
                      <GuidePanel
                        lang={lang}
                        board={activeBoard}
                        mission={activeMission}
                        steps={steps}
                        activeStepIndex={activeStepIndex}
                        simulation={simulation}
                        components={components}
                        onSelectStep={setActiveStepIndex}
                        onWireStep={handleWireStep}
                      />
                    )}

                    {deckTab === 'code' && (
                      <CodeLabPanel
                        board={activeBoard}
                        lang={lang}
                        ui={ui}
                        completedCodeIds={completedCodeIds}
                        isCodeLoopRunning={Boolean(codeTimeline)}
                        onStopCodeLoop={() => setCodeTimeline(null)}
                        onOpenFullAcademy={() => setCodeStudioModalOpen(true)}
                        onApplyCodeResult={handleApplyCodeResult}
                      />
                    )}

                    {deckTab === 'pins' && (
                      <PinoutPanel
                        board={activeBoard}
                        activeGpioPins={activeGpioPins}
                        onToggleGpio={handleToggleGpio}
                      />
                    )}

                    {deckTab === 'ai' && (
                      <Suspense
                        fallback={
                          <div className="p-4 text-xs font-mono text-[#4D5E78] dark:text-[#9BA4B5]">
                            Loading AI Mentor...
                          </div>
                        }
                      >
                        <MentorBotPanel
                          lang={lang}
                          board={activeBoard}
                          messages={botMessages}
                          onAppendMessages={(msgs) => setBotMessages((prev) => [...prev, ...msgs])}
                          onLoadBlueprint={handleLoadBotBlueprint}
                        />
                      </Suspense>
                    )}
                  </div>
                </aside>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 02 — LESSON ("<Board>: what you need to know") */}
        <div className="cc-section-lazy">
          <BoardLessonSection
            board={activeBoard}
            lang={lang}
            onInspectPartIn3D={handleInspectPartIn3D}
            onLoadCodeToWorkbench={handleLoadCodeToWorkbench}
            onLaunchMissionId={handleLaunchMissionId}
          />
        </div>

        {/* SECTION 03 — QUIZ & ASSEMBLY ("Now try it with your own hands") */}
        <div className="cc-section-lazy">
          <QuizAssemblySection
            board={activeBoard}
            lang={lang}
            onStartQuiz={handleStartQuizFromSection}
            onStartAssemble={handleStartAssembleFromSection}
          />
        </div>

        {/* SECTION 04 — COMPARE ("All boards, side by side") */}
        <div className="cc-section-lazy">
          <CompareBoardsSection
            boards={allBoards}
            activeBoardId={activeBoard.id}
            lang={lang}
            onSelectBoard={handleSelectBoardFromCompare}
          />
        </div>

        {/* SECTION 05 — HARDWARE DIRECTORY & FAQ KNOWLEDGE HUB */}
        <div className="cc-section-lazy">
          <SeoKnowledgeHubSection
            boards={allBoards}
            missions={BUILTIN_MISSIONS}
            activeBoardId={activeBoard.id}
            activeMissionId={activeMission?.id ?? null}
            lang={lang}
            onOpenBoard={handleOpenSeoBoard}
            onOpenMission={handleOpenSeoMission}
          />
        </div>
      </main>

      {/* CLEAN EDITORIAL FOOTER */}
      <footer className="pt-10 pb-24 md:pb-10 px-4 sm:px-6 border-t border-[#DDD4C4] dark:border-[#1E232E] bg-[#FAF7F1] dark:bg-[#07080A]">
        <div className="max-w-[1160px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#4D5E78] dark:text-[#8E98AA]">
          <div className="flex items-center gap-2.5">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                navigateRouteUrl('/', { kind: 'home' });
                scrollToSection('boards');
              }}
              className="font-serif text-base font-semibold text-[#0F2143] dark:text-[#F5F2EB]"
            >
              CircuitCraft
            </a>
            <span>·</span>
            <span>
              {allBoards.length} boards · {BUILTIN_MISSIONS.length} guided missions · {totalXp} XP
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <a
              href="/workbench"
              onClick={(e) => {
                e.preventDefault();
                navigateRouteUrl('/workbench', { kind: 'section', section: 'workbench' });
                scrollToSection('workbench');
              }}
              className="hover:text-[#0F2143] dark:hover:text-[#F5F2EB] font-medium"
            >
              Workbench
            </a>
            <a
              href="/compare"
              onClick={(e) => {
                e.preventDefault();
                navigateRouteUrl('/compare', { kind: 'section', section: 'compare' });
                scrollToSection('compare');
              }}
              className="hover:text-[#0F2143] dark:hover:text-[#F5F2EB] font-medium"
            >
              Compare Boards
            </a>
            <a
              href="/faq"
              onClick={(e) => {
                e.preventDefault();
                navigateRouteUrl('/faq', { kind: 'section', section: 'faq' });
                scrollToSection('faq');
              }}
              className="hover:text-[#0F2143] dark:hover:text-[#F5F2EB] font-medium"
            >
              FAQ
            </a>
            <button
              type="button"
              onClick={() => setProjectsModalOpen(true)}
              className="hover:text-[#0F2143] dark:hover:text-[#F5F2EB] font-medium"
            >
              {ed.footerCampaign} ({BUILTIN_MISSIONS.length})
            </button>
            <button
              type="button"
              onClick={() => setCodeStudioModalOpen(true)}
              className="hover:text-[#0F2143] dark:hover:text-[#F5F2EB] font-medium"
            >
              {ed.footerNoCode}
            </button>
            <button
              type="button"
              onClick={() => setShortcutsModalOpen(true)}
              className="hover:text-[#0F2143] dark:hover:text-[#F5F2EB] font-medium"
            >
              Shortcuts (?)
            </button>
            <a
              href="/sitemap.xml"
              className="hover:text-[#0F2143] dark:hover:text-[#F5F2EB] font-medium"
            >
              Sitemap
            </a>
            <button
              type="button"
              onClick={() => scrollToSection('boards')}
              className="inline-flex items-center gap-1 font-semibold text-[#0F2143] dark:text-[#F5F2EB]"
            >
              <ArrowUp className="w-3.5 h-3.5" />
              {ed.footerTop}
            </button>
          </div>
        </div>
      </footer>

      {/* RESPONSIVE MOBILE BOTTOM NAVIGATION BAR */}
      <nav
        aria-label="Mobile section navigation"
        data-testid="mobile-bottom-nav"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#F7F3EA]/98 dark:bg-[#0B0D12]/98 border-t border-[#DDD4C4] dark:border-[#1E2430] px-2 py-1.5 flex items-center justify-around shadow-[0_-4px_20px_rgba(15,33,67,0.08)]"
      >
        {(
          [
            { id: 'boards' as const, label: ed.navBoards, Icon: Compass },
            { id: 'workbench' as const, label: ed.navWorkbench, Icon: FlaskConical },
            { id: 'lesson' as const, label: ed.navLesson, Icon: BookOpen },
            { id: 'quiz' as const, label: ed.navQuiz, Icon: Gamepad2 },
            { id: 'compare' as const, label: ed.navCompare, Icon: Table2 },
          ] as const
        ).map(({ id, label, Icon }) => {
          const active = activeSection === id;
          return (
            <button
              key={id}
              type="button"
              data-testid={`mobile-nav-${id}`}
              onClick={() => {
                soundEngine.playUiClick();
                scrollToSection(id);
              }}
              className={`flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl text-[10px] font-medium transition-colors ${
                active
                  ? 'text-[#0F2143] dark:text-[#5294FF] bg-[#EAE1D0]/70 dark:bg-[#17223B]/70 font-semibold'
                  : 'text-[#4D5E78] dark:text-[#8E98AA]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="truncate max-w-[62px]">{label}</span>
            </button>
          );
        })}
      </nav>

      {/* MODALS: Saved Projects / BOM, All 16+ Game Levels, No-Code Visual Studio */}
      {savedModalOpen && (
        <Suspense fallback={null}>
          <SavedProjectsModal
            open={savedModalOpen}
            board={activeBoard}
            components={components}
            wires={wires}
            savedProjects={savedProjects}
            lang={lang}
            onClose={() => setSavedModalOpen(false)}
            onSaveCurrent={handleSaveCurrentProject}
            onLoadProject={handleLoadSavedProject}
            onDeleteProject={handleDeleteSavedProject}
          />
        </Suspense>
      )}

      {searchModalOpen && (
        <Suspense fallback={null}>
          <HardwareSearchModal
            open={searchModalOpen}
            boards={allBoards}
            missions={BUILTIN_MISSIONS}
            activeBoard={activeBoard}
            lang={lang}
            onClose={() => setSearchModalOpen(false)}
            onSelectBoard={(b) => handleSelectBoard(b, 'boards')}
            onAddCustomBoard={handleAddCustomBoard}
            onAddComponent={(typeId) => {
              handleAddComponent(typeId);
              scrollToSection('workbench');
            }}
            onLaunchMission={(m) => {
              handleLaunchMission(m, false);
              scrollToSection('workbench');
            }}
          />
        </Suspense>
      )}

      {projectsModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#07080A]/75 flex items-center justify-center p-3 sm:p-6"
          onClick={() => setProjectsModalOpen(false)}
        >
          <div
            className="dark w-full max-w-6xl max-h-[88vh] rounded-3xl bg-[#0B0E15] text-slate-100 border border-[#232833] shadow-2xl overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-[#1E232E] flex items-center justify-between">
              <span className="font-serif text-lg font-semibold text-[#F5F2EB]">
                Hardware Campaign — All Levels
              </span>
              <button
                type="button"
                onClick={() => setProjectsModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              <Suspense
                fallback={
                  <div className="py-12 text-center text-xs font-mono text-slate-400">
                    Loading Campaign Levels...
                  </div>
                }
              >
                <ProjectsHubView
                  missions={BUILTIN_MISSIONS}
                  customBoards={customBoards}
                  completedMissionIds={completedMissionIds}
                  totalXp={totalXp}
                  lang={lang}
                  ui={ui}
                  onLaunchMission={(m, pre) => {
                    handleLaunchMission(m, pre);
                    scrollToSection('workbench');
                  }}
                  onOpenTeardown={(boardId) => {
                    const b = getBoardById(boardId, customBoards);
                    handleSelectBoard(b);
                    setProjectsModalOpen(false);
                    setHeroMode('assemble');
                    scrollToSection('boards');
                  }}
                />
              </Suspense>
            </div>
          </div>
        </div>
      )}

      {codeStudioModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#07080A]/75 flex items-center justify-center p-3 sm:p-6"
          onClick={() => setCodeStudioModalOpen(false)}
        >
          <div
            className="dark w-full max-w-6xl max-h-[88vh] rounded-3xl bg-[#0B0E15] text-slate-100 border border-[#232833] shadow-2xl overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-[#1E232E] flex items-center justify-between">
              <span className="font-serif text-lg font-semibold text-[#F5F2EB]">
                Zero-to-Hero Coding Studio (C · C++ · Python)
              </span>
              <button
                type="button"
                onClick={() => setCodeStudioModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <Suspense
                fallback={
                  <div className="py-12 text-center text-xs font-mono text-slate-400">
                    Loading Coding Studio...
                  </div>
                }
              >
                <CodeAcademyView
                  lang={lang}
                  board={activeBoard}
                  completedLessonIds={completedCodeIds}
                  onCompleteLesson={(lessonId) => {
                    if (!completedCodeIds.includes(lessonId)) {
                      setCompletedCodeIds((prev) => [...prev, lessonId]);
                      soundEngine.playSuccessChime();
                    }
                  }}
                  onRunGeneratedCode={handleRunFromAcademy}
                  onAskBuddy={(q) => {
                    setCodeStudioModalOpen(false);
                    handleAskBuddy(q);
                  }}
                />
              </Suspense>
            </div>
          </div>
        </div>
      )}

      {/* Keyboard Shortcuts Reference Modal */}
      <ShortcutsModal
        open={shortcutsModalOpen}
        lang={lang}
        onClose={() => setShortcutsModalOpen(false)}
      />

      {/* Supabase Cloud Account Sign-In / Sign-Up Modal */}
      {authModalOpen && (
        <Suspense fallback={null}>
          <AuthModal
            open={authModalOpen}
            initialMode={authModalMode}
            lang={lang}
            onClose={() => setAuthModalOpen(false)}
            onAuthenticated={() => setAuthError(null)}
          />
        </Suspense>
      )}

      {/* SLEEK FLOATING AI HARDWARE BUDDY (Dual-Theme: Navy/Cream Light + Obsidian Black Dark) */}
      <FloatingAiBuddy
        board={activeBoard}
        lang={lang}
        isOpen={buddyOpen}
        hideTrigger={activeSection === 'workbench' && deckTab === 'ai'}
        messages={botMessages}
        queuedPrompt={queuedBuddyPrompt}
        onConsumeQueuedPrompt={handleConsumeQueuedPrompt}
        onToggleOpen={setBuddyOpen}
        onAppendMessage={handleAppendBuddyMessage}
        onLoadBlueprint={handleLoadBotBlueprint}
      />
    </div>
  );
}
