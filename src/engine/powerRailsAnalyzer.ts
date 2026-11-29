import { getComponentSpec } from '../data/components';
import type {
  BoardSpec,
  PinRef,
  PlacedComponent,
  SimulationResult,
  Wire,
} from '../types/hardware';

export type PowerRailKind = '5v' | 'gnd';

export interface RailConnectionNode {
  instanceId: string;
  componentLabel: string;
  pinId: string;
  pinLabel: string;
  pinKey: string;
  rail: PowerRailKind;
  voltageLabel: string;
  powered: boolean;
}

export interface BreadboardRailState {
  rail: PowerRailKind;
  label: string;
  voltageText: string;
  isEnergized: boolean;
  isShorted: boolean;
  /** Primary board pin(s) representing this rail (e.g. '5V' or 'GND1') */
  sourceBoardPinIds: string[];
  /** Board pins of this rail that actively have at least one wire attached */
  wiredBoardPinIds: string[];
  /** Every placed component pin electrically connected to this rail */
  connectedNodes: RailConnectionNode[];
  /** Deduplicated list of component instanceIds connected to this rail */
  connectedComponentIds: string[];
}

export interface BreadboardPowerRailsReport {
  v5Rail: BreadboardRailState;
  gndRail: BreadboardRailState;
  hasAnyConnections: boolean;
}

class UnionFind {
  private parent = new Map<string, string>();

  find(x: string): string {
    const p = this.parent.get(x);
    if (!p || p === x) {
      this.parent.set(x, x);
      return x;
    }
    const root = this.find(p);
    this.parent.set(x, root);
    return root;
  }

  union(a: string, b: string): void {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra !== rb) {
      this.parent.set(ra, rb);
    }
  }

  connected(a: string, b: string): boolean {
    return this.find(a) === this.find(b);
  }
}

function pinKey(ref: PinRef): string {
  return `${ref.nodeId}:${ref.pinId}`;
}

function isBatteryComponent(typeId: PlacedComponent['typeId']): boolean {
  return (
    typeId === 'battery-9v' ||
    typeId === 'battery-liion' ||
    typeId === 'battery-lipo-3s' ||
    typeId === 'battery-aa-pack' ||
    typeId === 'solar-panel'
  );
}

/**
 * Pure deterministic electrical analyzer for the workbench Breadboard Power Rails.
 * Computes exact copper-net connectivity from the board's 5V/Power and GND rails
 * (including multi-hop breadboard bus strips, pressed push buttons, and external batteries)
 * to every connected component pin.
 */
export function analyzeBreadboardPowerRails(params: {
  board: BoardSpec;
  components: readonly PlacedComponent[];
  wires: readonly Wire[];
  simulation: SimulationResult;
}): BreadboardPowerRailsReport {
  const { board, components, wires, simulation } = params;

  // Build copper netlist identically to circuitSimulator so rail visualization matches physics 1:1
  const copper = new UnionFind();
  const wiredPinKeys = new Set<string>();

  for (const wire of wires) {
    const a = pinKey(wire.from);
    const b = pinKey(wire.to);
    copper.union(a, b);
    wiredPinKeys.add(a);
    wiredPinKeys.add(b);
  }

  for (const comp of components) {
    if (comp.typeId === 'button' && comp.controlValue > 0) {
      copper.union(`${comp.instanceId}:IN`, `${comp.instanceId}:OUT`);
    } else if (comp.typeId === 'breadboard-rail') {
      const railPins = ['P1', 'P2', 'P3', 'P4', 'P5'];
      for (let i = 1; i < railPins.length; i += 1) {
        copper.union(`${comp.instanceId}:${railPins[0]}`, `${comp.instanceId}:${railPins[i]}`);
      }
    }
  }

  const boardPowerPins = board.pins.filter((p) => p.role === 'power');
  const boardGndPins = board.pins.filter((p) => p.role === 'gnd');

  // Identify canonical 5V power pins first, then fall back to any power pin (e.g. 3.3V-only board)
  const fiveVoltPins = boardPowerPins.filter(
    (p) => p.voltage === 5 || p.id.toUpperCase().includes('5V') || p.label.toUpperCase().includes('5V'),
  );
  const primaryPowerPins = fiveVoltPins.length > 0 ? fiveVoltPins : boardPowerPins;
  const primaryPowerVoltage = primaryPowerPins[0]?.voltage ?? 5;
  const primaryPowerLabel = primaryPowerVoltage === 5 ? '+5V' : `+${primaryPowerVoltage}V`;

  // All positive supply source pin keys (board power pins + active external batteries)
  const positiveSources: Array<{ key: string; voltageLabel: string; boardPinId?: string }> = [];
  for (const p of boardPowerPins) {
    const vLabel = p.voltage ? `${p.voltage}V` : p.label;
    positiveSources.push({ key: `board:${p.id}`, voltageLabel: vLabel, boardPinId: p.id });
  }

  const groundSources: Array<{ key: string; boardPinId?: string }> = [];
  for (const p of boardGndPins) {
    groundSources.push({ key: `board:${p.id}`, boardPinId: p.id });
  }

  for (const comp of components) {
    if (isBatteryComponent(comp.typeId)) {
      const spec = getComponentSpec(comp.typeId);
      const isSolar = comp.typeId === 'solar-panel';
      const activeSource = !isSolar || comp.controlValue >= 20;
      const volts = isSolar
        ? Number(((comp.controlValue / 100) * (spec.voltageOut ?? 6)).toFixed(1))
        : (spec.voltageOut ?? 9);
      if (activeSource) {
        positiveSources.push({ key: `${comp.instanceId}:POS`, voltageLabel: `${volts}V` });
      }
      groundSources.push({ key: `${comp.instanceId}:NEG` });
    }
  }

  const wiredPowerBoardPinIds = boardPowerPins
    .filter((p) => wiredPinKeys.has(`board:${p.id}`))
    .map((p) => p.id);
  const wiredGndBoardPinIds = boardGndPins
    .filter((p) => wiredPinKeys.has(`board:${p.id}`))
    .map((p) => p.id);

  // Detect copper short between any power source and any ground source (works even before Run is clicked)
  const copperShorted =
    simulation.shortCircuit ||
    positiveSources.some((ps) => groundSources.some((gs) => copper.connected(ps.key, gs.key)));

  const v5Nodes: RailConnectionNode[] = [];
  const gndNodes: RailConnectionNode[] = [];
  const v5CompSet = new Set<string>();
  const gndCompSet = new Set<string>();

  for (const comp of components) {
    // Skip pure power source batteries themselves from being listed as loads of their own rails
    if (isBatteryComponent(comp.typeId)) continue;
    // Skip standalone passive breadboard-rail strips so the list focuses on real electronic components
    if (comp.typeId === 'breadboard-rail') continue;

    const spec = getComponentSpec(comp.typeId);
    const compPowered = Boolean(simulation.componentStates[comp.instanceId]?.powered);

    for (const pin of spec.pins) {
      const key = `${comp.instanceId}:${pin.id}`;
      // Only consider pins that participate in at least one wire
      if (!wiredPinKeys.has(key)) continue;

      const matchedPositive = positiveSources.find((src) => copper.connected(key, src.key));
      if (matchedPositive) {
        v5Nodes.push({
          instanceId: comp.instanceId,
          componentLabel: comp.label,
          pinId: pin.id,
          pinLabel: pin.label,
          pinKey: key,
          rail: '5v',
          voltageLabel: matchedPositive.voltageLabel,
          powered: simulation.isRunning && !copperShorted && compPowered,
        });
        v5CompSet.add(comp.instanceId);
      }

      const matchedGnd = groundSources.some((src) => copper.connected(key, src.key));
      if (matchedGnd) {
        gndNodes.push({
          instanceId: comp.instanceId,
          componentLabel: comp.label,
          pinId: pin.id,
          pinLabel: pin.label,
          pinKey: key,
          rail: 'gnd',
          voltageLabel: '0V',
          powered: simulation.isRunning && !copperShorted && compPowered,
        });
        gndCompSet.add(comp.instanceId);
      }
    }
  }

  const isEnergized = simulation.isRunning && !copperShorted;

  return {
    v5Rail: {
      rail: '5v',
      label: primaryPowerLabel,
      voltageText: `${primaryPowerVoltage}V`,
      isEnergized,
      isShorted: copperShorted,
      sourceBoardPinIds:
        wiredPowerBoardPinIds.length > 0
          ? wiredPowerBoardPinIds
          : primaryPowerPins.slice(0, 1).map((p) => p.id),
      wiredBoardPinIds: wiredPowerBoardPinIds,
      connectedNodes: v5Nodes,
      connectedComponentIds: Array.from(v5CompSet),
    },
    gndRail: {
      rail: 'gnd',
      label: 'GND',
      voltageText: '0V',
      isEnergized,
      isShorted: copperShorted,
      sourceBoardPinIds:
        wiredGndBoardPinIds.length > 0
          ? wiredGndBoardPinIds
          : boardGndPins.slice(0, 1).map((p) => p.id),
      wiredBoardPinIds: wiredGndBoardPinIds,
      connectedNodes: gndNodes,
      connectedComponentIds: Array.from(gndCompSet),
    },
    hasAnyConnections: v5Nodes.length > 0 || gndNodes.length > 0,
  };
}

/**
 * Deterministically assigns each connected component pin's X position to the closest
 * unoccupied breadboard tie-point socket index, sorting left-to-right so rail traces
 * never cross or stack on the same socket.
 */
export function assignRailSockets(
  pinXs: readonly number[],
  socketXs: readonly number[],
): number[] {
  if (pinXs.length === 0 || socketXs.length === 0) return [];

  const indexed = pinXs.map((x, originalIndex) => ({ x, originalIndex }));
  indexed.sort((a, b) => a.x - b.x || a.originalIndex - b.originalIndex);

  const used = new Set<number>();
  const result = new Array<number>(pinXs.length).fill(0);

  for (const item of indexed) {
    let bestIdx = 0;
    let bestDist = Number.POSITIVE_INFINITY;
    for (let s = 0; s < socketXs.length; s += 1) {
      if (used.has(s)) continue;
      const dist = Math.abs(socketXs[s] - item.x);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = s;
      }
    }
    used.add(bestIdx);
    result[item.originalIndex] = bestIdx;
  }

  return result;
}
