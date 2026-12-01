import { getComponentSpec } from '../data/components';
import type {
  BoardSpec,
  BomItem,
  ComponentTypeId,
  PlacedComponent,
  SavedCircuitProject,
  Wire,
} from '../types/hardware';

export const STORAGE_PROJECTS_KEY = 'circuitcraft_saved_projects_v1';
export const STORAGE_WORKBENCH_DRAFT_KEY = 'circuitcraft_workbench_draft_v1';

export interface WorkbenchDraftSnapshot {
  boardId: string;
  missionId: string | null;
  components: PlacedComponent[];
  wires: Wire[];
  activeGpioPins: string[];
  codeLanguage: string;
  codeSnippet: string;
  updatedAt: number;
}

export function loadWorkbenchDraft(
  storage?: Pick<Storage, 'getItem'>,
): WorkbenchDraftSnapshot | null {
  try {
    const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!store) return null;
    const raw = store.getItem(STORAGE_WORKBENCH_DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<WorkbenchDraftSnapshot>;
    if (!parsed || typeof parsed.boardId !== 'string' || !Array.isArray(parsed.components) || !Array.isArray(parsed.wires)) {
      return null;
    }
    return {
      boardId: parsed.boardId,
      missionId: typeof parsed.missionId === 'string' ? parsed.missionId : null,
      components: parsed.components,
      wires: parsed.wires,
      activeGpioPins: Array.isArray(parsed.activeGpioPins) ? parsed.activeGpioPins : [],
      codeLanguage: typeof parsed.codeLanguage === 'string' ? parsed.codeLanguage : 'Arduino C++',
      codeSnippet: typeof parsed.codeSnippet === 'string' ? parsed.codeSnippet : '',
      updatedAt: Number(parsed.updatedAt) || Date.now(),
    };
  } catch {
    return null;
  }
}

export function persistWorkbenchDraft(
  draft: WorkbenchDraftSnapshot,
  storage?: Pick<Storage, 'setItem'>,
): void {
  try {
    const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!store) return;
    store.setItem(STORAGE_WORKBENCH_DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // ignore storage quota errors
  }
}

export function parseImportedProjectJson(rawJson: string): SavedCircuitProject | null {
  try {
    const data = JSON.parse(rawJson) as Record<string, unknown>;
    if (!data || typeof data.boardId !== 'string' || !Array.isArray(data.components) || !Array.isArray(data.wires)) {
      return null;
    }
    return {
      id: `proj_imp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name:
        typeof data.missionTitle === 'string' && data.missionTitle.trim()
          ? data.missionTitle.trim().slice(0, 80)
          : typeof data.name === 'string' && data.name.trim()
            ? data.name.trim().slice(0, 80)
            : `${typeof data.boardName === 'string' ? data.boardName : data.boardId} Backup`,
      boardId: data.boardId,
      boardName: typeof data.boardName === 'string' ? data.boardName : data.boardId,
      components: data.components as PlacedComponent[],
      wires: data.wires as Wire[],
      activeGpioPins: Array.isArray(data.activeGpioPins)
        ? data.activeGpioPins.filter((p): p is string => typeof p === 'string')
        : [],
      codeLanguage: typeof data.codeLanguage === 'string' ? data.codeLanguage : 'Arduino C++',
      codeSnippet: typeof data.codeSnippet === 'string' ? data.codeSnippet : '',
      savedAt: Date.now(),
    };
  } catch {
    return null;
  }
}

const BOARD_PRICE_INR: Record<string, number> = {
  'esp32-devkit': 480,
  'esp32-s3-ai': 890,
  'esp32-cam': 680,
  'esp32-c3-mini': 360,
  'esp32-c6-matter': 780,
  'arduino-uno': 550,
  'arduino-nano': 320,
  'arduino-mega': 1250,
  'esp8266-nodemcu': 340,
  'raspberry-pi-4': 5800,
  'raspberry-pi-pico': 420,
  'jetson-orin-nano': 24500,
  'stm32-bluepill': 290,
  'pc-atx-motherboard': 8500,
  'gaming-atx-mobo': 16500,
};

const COMPONENT_PRICE_INR: Partial<Record<ComponentTypeId, number>> = {
  'led-red': 5,
  'led-green': 5,
  'led-blue': 8,
  'resistor-220': 2,
  'resistor-1k': 2,
  'resistor-10k': 2,
  'transistor-npn': 6,
  'transistor-pnp': 6,
  'mosfet-n': 35,
  'mosfet-p': 40,
  'transistor-darlington': 28,
  'transistor-igbt': 95,
  'transistor-jfet': 25,
  diode: 4,
  button: 8,
  potentiometer: 22,
  'battery-9v': 45,
  'battery-liion': 160,
  'battery-lipo-3s': 1450,
  'battery-aa-pack': 90,
  'solar-panel': 190,
  'dc-motor': 65,
  'cooling-fan': 120,
  servo: 140,
  buzzer: 25,
  relay: 95,
  'bldc-motor': 750,
  'esc-30a': 650,
  mpu6050: 185,
  'l298n-driver': 165,
  'tt-gear-motor': 135,
  'rf-receiver': 145,
  joystick: 85,
  ultrasonic: 110,
  dht11: 95,
  ldr: 18,
  'pir-sensor': 120,
  'gas-sensor': 140,
  'ir-sensor': 60,
  'soil-sensor': 85,
  oled: 290,
  'lcd-16x2': 240,
  'seven-segment': 30,
  'ir-remote': 115,
  'ac-bulb': 130,
  'breadboard-rail': 75,
};

export function buildBillOfMaterials(
  board: BoardSpec,
  components: PlacedComponent[],
  wires: Wire[],
): { items: BomItem[]; totalInr: number; totalUsd: number } {
  const items: BomItem[] = [];
  const boardInr = BOARD_PRICE_INR[board.id] ?? 499;
  items.push({
    name: board.name,
    category: 'Board',
    quantity: 1,
    unitPriceInr: boardInr,
    unitPriceUsd: Number((boardInr / 84).toFixed(2)),
  });

  const grouped = new Map<ComponentTypeId, number>();
  for (const c of components) {
    grouped.set(c.typeId, (grouped.get(c.typeId) ?? 0) + 1);
  }

  for (const [typeId, qty] of grouped.entries()) {
    const spec = getComponentSpec(typeId);
    const inr = COMPONENT_PRICE_INR[typeId] ?? 50;
    items.push({
      name: spec.name,
      category: spec.category,
      quantity: qty,
      unitPriceInr: inr,
      unitPriceUsd: Number((inr / 84).toFixed(2)),
    });
  }

  if (wires.length > 0) {
    items.push({
      name: 'Jumper Wires Pack (M-M / M-F)',
      category: 'Wiring',
      quantity: wires.length,
      unitPriceInr: 4,
      unitPriceUsd: 0.05,
    });
  }

  const totalInr = items.reduce((sum, i) => sum + i.unitPriceInr * i.quantity, 0);
  const totalUsd = Number(items.reduce((sum, i) => sum + i.unitPriceUsd * i.quantity, 0).toFixed(2));
  return { items, totalInr, totalUsd };
}

export function formatBomText(board: BoardSpec, components: PlacedComponent[], wires: Wire[]): string {
  const { items, totalInr, totalUsd } = buildBillOfMaterials(board, components, wires);
  const lines = [
    `CircuitCraft Parts List (BOM) — ${board.name}`,
    '-----------------------------------------',
    ...items.map((it) => `- ${it.quantity}x ${it.name} (~₹${it.unitPriceInr * it.quantity})`),
    '-----------------------------------------',
    `Estimated Total: ~₹${totalInr} (~$${totalUsd})`,
  ];
  return lines.join('\n');
}

export function loadSavedProjects(storage?: Pick<Storage, 'getItem'>): SavedCircuitProject[] {
  try {
    const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!store) return [];
    const raw = store.getItem(STORAGE_PROJECTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedCircuitProject[]) : [];
  } catch {
    return [];
  }
}

export function persistSavedProjects(
  projects: SavedCircuitProject[],
  storage?: Pick<Storage, 'setItem'>,
): void {
  try {
    const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!store) return;
    store.setItem(STORAGE_PROJECTS_KEY, JSON.stringify(projects.slice(0, 30)));
  } catch {
    // ignore storage quota errors
  }
}

export function createSavedProject(params: {
  name: string;
  board: BoardSpec;
  components: PlacedComponent[];
  wires: Wire[];
  activeGpioPins: string[];
  codeLanguage: string;
  codeSnippet: string;
}): SavedCircuitProject {
  return {
    id: `proj_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: params.name.trim() || `${params.board.shortName} Circuit`,
    boardId: params.board.id,
    boardName: params.board.name,
    components: params.components.map((c) => ({ ...c })),
    wires: params.wires.map((w) => ({ ...w, from: { ...w.from }, to: { ...w.to } })),
    activeGpioPins: [...params.activeGpioPins],
    codeLanguage: params.codeLanguage,
    codeSnippet: params.codeSnippet,
    savedAt: Date.now(),
  };
}
