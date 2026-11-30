import type { BoardSpec, CircuitMission } from '../types/hardware';

export const SITE_ORIGIN = 'https://circuitcraft-self.vercel.app';
export const GOOGLE_SITE_VERIFICATION = 'DgxnpGYB1BcJr64GU4e01hGAJCxKC-DAD6kkAcV2LeY';

export type RouteSectionId = 'workbench' | 'lesson' | 'quiz' | 'compare' | 'faq';

export type CircuitCraftRoute =
  | { kind: 'home' }
  | { kind: 'board'; boardId: string }
  | { kind: 'project'; missionId: string }
  | { kind: 'section'; section: RouteSectionId };

export interface SeoFaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface SeoDocumentMeta {
  title: string;
  description: string;
  canonicalUrl: string;
  keywords: string;
}

const VALID_SECTIONS = new Set<RouteSectionId>(['workbench', 'lesson', 'quiz', 'compare', 'faq']);

/**
 * Shared FAQ source of truth rendered visibly in the UI and serialized
 * into FAQPage JSON-LD structured data during build-time prerendering.
 */
export const SEO_FAQS: readonly SeoFaqItem[] = [
  {
    id: 'what-is-circuitcraft',
    question: 'What is CircuitCraft (Circuit Craft) and is it free to use?',
    answer:
      'CircuitCraft (also searched as Circuit Craft) is a free browser-based 3D hardware workbench, pinout inspector, and real-time circuit simulator. You can inspect realistic 3D microcontrollers, wire sensors and transistors on the 2D/3D bench, and run Arduino C++, Embedded C, or Python code without installing any software.',
  },
  {
    id: 'supported-boards',
    question: 'Which microcontrollers, SBCs, and motherboards are supported in CircuitCraft?',
    answer:
      'CircuitCraft includes 15 interactive boards out of the box: Arduino Uno R4 WiFi, Arduino Nano USB-C, Arduino Mega 2560, ESP32-WROOM-32E, ESP32-S3 AI, ESP32-CAM, ESP32-C3 Mini, ESP32-C6 Matter, ESP8266 NodeMCU, Raspberry Pi 5, Raspberry Pi Pico 2 W, STM32F4 Black Pill, NVIDIA Jetson Orin Nano, PC ATX Motherboard, and Gaming AM5/DDR5 ATX Motherboard.',
  },
  {
    id: 'safety-simulation',
    question: 'Does CircuitCraft detect short circuits and LED overcurrent mistakes?',
    answer:
      'Yes. The built-in electrical topology solver verifies power and ground rails, flags 5V-to-GND short circuits with diagnostic fix hints, warns when an LED lacks a 220-ohm current-limiting resistor, and checks 3.3V vs 5V logic compatibility on ESP32 and Raspberry Pi pins.',
  },
  {
    id: 'interactive-3d-learning',
    question: 'How do the 3D PCB Teardown, Find-the-Part Quiz, and guided missions work?',
    answer:
      'Every board opens in a full interactive 3D studio where you can orbit, inspect USB-C, voltage regulators, GPIO headers, and MCUs, test your knowledge in the Find-the-Part quiz, or snap components back onto footprints in Assemble It mode before wiring 16+ real-world missions.',
  },
  {
    id: 'multilingual-learning',
    question: 'Can I learn electronics on CircuitCraft in Hinglish, Hindi, or English?',
    answer:
      'Yes. CircuitCraft supports 12 languages led by Hinglish, English, and Hindi, plus regional Indian and global languages. Switch the language selector in the top bar at any time to translate wiring steps, safety explanations, quizzes, and AI Mentor guidance.',
  },
  {
    id: 'cloud-save-and-export',
    question: 'How do I save circuits, generate a Bill of Materials (BOM), or install offline?',
    answer:
      'Sign in with Google Cloud Sync to save custom projects and mission XP across devices, export full circuit blueprints with an automatic Bill of Materials (BOM) JSON summary, or install CircuitCraft as a Progressive Web App (PWA) directly on Android, Windows, or macOS.',
  },
] as const;

export function getBoardPath(boardId: string): string {
  return `/boards/${encodeURIComponent(boardId)}`;
}

export function getProjectPath(missionId: string): string {
  return `/projects/${encodeURIComponent(missionId)}`;
}

export function getCanonicalUrl(path: string): string {
  const clean = !path || path === '/' || path === '/index.html' ? '/' : path.replace(/\/+$/, '');
  return `${SITE_ORIGIN}${clean}`;
}

export function parseRoutePath(pathname: string): CircuitCraftRoute {
  const trimmed = (pathname || '/').replace(/\/+$/, '') || '/';
  if (trimmed === '/' || trimmed === '/index.html') {
    return { kind: 'home' };
  }

  const boardMatch = /^\/boards\/([^/]+)$/i.exec(trimmed);
  if (boardMatch) {
    return { kind: 'board', boardId: decodeURIComponent(boardMatch[1]) };
  }

  const projectMatch = /^\/projects\/([^/]+)$/i.exec(trimmed);
  if (projectMatch) {
    return { kind: 'project', missionId: decodeURIComponent(projectMatch[1]) };
  }

  const sectionCandidate = trimmed.slice(1).toLowerCase() as RouteSectionId;
  if (VALID_SECTIONS.has(sectionCandidate)) {
    return { kind: 'section', section: sectionCandidate };
  }

  return { kind: 'home' };
}

export function buildSeoDocumentMeta(
  route: CircuitCraftRoute,
  boards: readonly BoardSpec[],
  missions: readonly CircuitMission[],
): SeoDocumentMeta {
  const baseKeywords =
    'CircuitCraft, Circuit Craft, circuit craft simulator, online circuit simulator, 3D PCB viewer, arduino simulator, esp32 simulator, raspberry pi pinout, electronics learning workbench';

  if (route.kind === 'board') {
    const board = boards.find((b) => b.id === route.boardId);
    if (board) {
      return {
        title: `${board.name} — 3D PCB, Pinout & Circuit Simulator | CircuitCraft`,
        description: `${board.summary.en} Inspect ${board.pins.length} pins (${board.voltage}), ${board.mcu} specs, 3D teardown, and interactive wiring on CircuitCraft (Circuit Craft).`,
        canonicalUrl: getCanonicalUrl(getBoardPath(board.id)),
        keywords: `${board.name}, ${board.shortName} pinout, ${board.aliases.join(', ')}, ${baseKeywords}`,
      };
    }
  }

  if (route.kind === 'project') {
    const mission = missions.find((m) => m.id === route.missionId);
    if (mission) {
      const board = boards.find((b) => b.id === mission.boardId);
      const boardLabel = board ? board.shortName : mission.boardId;
      return {
        title: `${mission.title.en} (${boardLabel}) — Interactive Circuit & Code | CircuitCraft`,
        description: `${mission.subtitle.en} Follow ${mission.steps.length} interactive wiring steps and live ${mission.codeLanguage} code simulation on CircuitCraft.`,
        canonicalUrl: getCanonicalUrl(getProjectPath(mission.id)),
        keywords: `${mission.title.en}, ${boardLabel} project, circuit wiring guide, ${baseKeywords}`,
      };
    }
  }

  if (route.kind === 'section') {
    const sectionTitles: Record<RouteSectionId, { title: string; description: string }> = {
      compare: {
        title: 'Compare 15 Arduino, ESP32, Raspberry Pi & ATX Boards | CircuitCraft',
        description:
          'Side-by-side hardware comparison of 15 boards on CircuitCraft: clock speeds, logic voltages, GPIO pins, connectivity, and MCU specs.',
      },
      workbench: {
        title: 'Online Breadboard & 2D/3D Circuit Workbench | CircuitCraft',
        description:
          'Wire resistors, transistors, sensors, servos, displays, and microcontrollers with live short-circuit diagnostics on CircuitCraft (Circuit Craft).',
      },
      quiz: {
        title: 'PCB Find-the-Part Quiz & 3D Board Assembly Lab | CircuitCraft',
        description:
          'Test your hardware knowledge by locating ICs, USB-C ports, regulators, and headers directly on interactive 3D circuit boards.',
      },
      lesson: {
        title: 'Beginner Electronics & Pinout Lessons (Hinglish & English) | CircuitCraft',
        description:
          'Learn microcontroller pinouts, 3.3V vs 5V logic rules, and safe transistor motor driving with interactive visual lessons on CircuitCraft.',
      },
      faq: {
        title: 'Frequently Asked Questions — CircuitCraft (Circuit Craft) Hardware Lab',
        description:
          'Answers to common questions about CircuitCraft online circuit simulation, supported boards, Hinglish support, and saving blueprints.',
      },
    };
    const meta = sectionTitles[route.section];
    return {
      title: meta.title,
      description: meta.description,
      canonicalUrl: getCanonicalUrl(`/${route.section}`),
      keywords: baseKeywords,
    };
  }

  return {
    title: 'CircuitCraft (Circuit Craft) — 3D PCB Workbench & Online Circuit Simulator',
    description:
      'CircuitCraft (Circuit Craft) is a free interactive 3D hardware lab and online circuit simulator for Arduino Uno R4, ESP32, Raspberry Pi 5, STM32, sensors, and C/C++/Python code.',
    canonicalUrl: getCanonicalUrl('/'),
    keywords: baseKeywords,
  };
}
