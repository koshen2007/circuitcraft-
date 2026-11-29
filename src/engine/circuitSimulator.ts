import { getComponentSpec } from '../data/components';
import type {
  AssemblyStep,
  BoardSpec,
  ComponentSimState,
  DiagnosticAlert,
  PinRef,
  PlacedComponent,
  SimulationResult,
  Wire,
} from '../types/hardware';

function pinKey(ref: PinRef): string {
  return `${ref.nodeId}:${ref.pinId}`;
}

export function wireMatchesPins(wire: Wire, a: PinRef, b: PinRef): boolean {
  const wf = pinKey(wire.from);
  const wt = pinKey(wire.to);
  const pa = pinKey(a);
  const pb = pinKey(b);
  return (wf === pa && wt === pb) || (wf === pb && wt === pa);
}

class DisjointSet {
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

export interface SimulationInput {
  board: BoardSpec;
  components: PlacedComponent[];
  wires: Wire[];
  isRunning: boolean;
  /** Which GPIO pins on the board are currently driven HIGH */
  activeGpioPins: string[];
  /** Optional assembly steps to track completion */
  steps?: AssemblyStep[];
}

function isBatteryType(typeId: PlacedComponent['typeId']): boolean {
  return (
    typeId === 'battery-9v' ||
    typeId === 'battery-liion' ||
    typeId === 'battery-lipo-3s' ||
    typeId === 'battery-aa-pack' ||
    typeId === 'solar-panel'
  );
}

/**
 * Pure deterministic electrical circuit simulator & mission verifier.
 * Evaluates board & external battery power rails, ground return paths, resistor protection,
 * all 7 transistor families (NPN, PNP, N-MOSFET, P-MOSFET, Darlington TIP122, IGBT, JFET),
 * Drone 30A ESC + BLDC motor + MPU6050, RC Car L298N + TT gear motor + RF Receiver + Joystick,
 * Cooling Fan, sensors (HC-SR04, LDR, DHT11, PIR, MQ-2, IR, Soil), and short-circuit faults.
 */
export function evaluateCircuit(input: SimulationInput): SimulationResult {
  const { board, components, wires, isRunning, activeGpioPins, steps = [] } = input;

  // Step completion check (works even before Run is pressed)
  const completedStepIds: string[] = [];
  for (const step of steps) {
    const isWired = wires.some((w) => wireMatchesPins(w, step.from, step.to));
    if (isWired) {
      completedStepIds.push(step.id);
    }
  }
  const allStepsCompleted = steps.length > 0 && completedStepIds.length === steps.length;

  const baseStates: Record<string, ComponentSimState> = {};
  for (const c of components) {
    baseStates[c.instanceId] = {
      instanceId: c.instanceId,
      powered: false,
      active: false,
      overcurrent: false,
    };
  }

  if (!isRunning) {
    return {
      isRunning: false,
      shortCircuit: false,
      poweredRails: [],
      activeWireIds: [],
      componentStates: baseStates,
      diagnostics: [],
      completedStepIds,
      allStepsCompleted,
    };
  }

  // 1. Build direct copper netlist (wires + pressed push buttons)
  const copper = new DisjointSet();
  for (const w of wires) {
    copper.union(pinKey(w.from), pinKey(w.to));
  }
  for (const comp of components) {
    if (comp.typeId === 'button' && comp.controlValue > 0) {
      copper.union(`${comp.instanceId}:IN`, `${comp.instanceId}:OUT`);
    } else if (comp.typeId === 'breadboard-rail') {
      // Real breadboard 5-hole bus strip: all 5 pins share a single electrical copper node
      const railPins = ['P1', 'P2', 'P3', 'P4', 'P5'];
      for (let i = 1; i < railPins.length; i++) {
        copper.union(`${comp.instanceId}:${railPins[0]}`, `${comp.instanceId}:${railPins[i]}`);
      }
    }
  }

  const powerPins = board.pins.filter((p) => p.role === 'power').map((p) => `board:${p.id}`);
  const gndPins = board.pins.filter((p) => p.role === 'gnd').map((p) => `board:${p.id}`);
  const highGpioSet = new Set(activeGpioPins.map((p) => `board:${p}`));
  const poweredRailLabels = board.pins.filter((p) => p.role === 'power').map((p) => p.label);

  // Register external batteries & solar panels as valid power/ground sources
  for (const comp of components) {
    if (isBatteryType(comp.typeId)) {
      const spec = getComponentSpec(comp.typeId);
      const isSolar = comp.typeId === 'solar-panel';
      const producingPower = !isSolar || comp.controlValue >= 20;
      const volts = isSolar
        ? Number(((comp.controlValue / 100) * (spec.voltageOut ?? 6)).toFixed(1))
        : (spec.voltageOut ?? 9);

      if (producingPower) {
        powerPins.push(`${comp.instanceId}:POS`);
        poweredRailLabels.push(`${comp.label} (${volts}V)`);
      }
      gndPins.push(`${comp.instanceId}:NEG`);

      baseStates[comp.instanceId] = {
        instanceId: comp.instanceId,
        powered: producingPower,
        active: producingPower,
        overcurrent: false,
        outputValue: volts,
        displayText: isSolar
          ? producingPower
            ? `${volts}V SUN`
            : 'LOW SUN'
          : `${volts}V DC`,
      };
    }
  }

  // Helper to check direct copper connection to a set of pins
  const isCopperConnectedToAny = (nodePin: string, targets: string[]): boolean =>
    targets.some((t) => copper.connected(nodePin, t));

  const hasWireOnPin = (instanceId: string, pinId: string): boolean =>
    wires.some(
      (w) =>
        (w.from.nodeId === instanceId && w.from.pinId === pinId) ||
        (w.to.nodeId === instanceId && w.to.pinId === pinId),
    );

  // Detect hard short-circuit (any power pin directly copper-connected to any GND pin)
  let shortCircuit = false;
  for (const pp of powerPins) {
    if (isCopperConnectedToAny(pp, gndPins)) {
      shortCircuit = true;
      break;
    }
  }

  const diagnostics: DiagnosticAlert[] = [];
  if (shortCircuit) {
    diagnostics.push({
      severity: 'error',
      code: 'SHORT_CIRCUIT',
      message: 'Short circuit detected: Power rail is directly shorted to GND without a load.',
    });
    return {
      isRunning: true,
      shortCircuit: true,
      poweredRails: [],
      activeWireIds: [],
      componentStates: baseStates,
      diagnostics,
      completedStepIds,
      allStepsCompleted,
    };
  }

  // References to smart sensors / input controllers
  const ultrasonic = components.find((c) => c.typeId === 'ultrasonic');
  const ldr = components.find((c) => c.typeId === 'ldr');
  const dht11 = components.find((c) => c.typeId === 'dht11');
  const pot = components.find((c) => c.typeId === 'potentiometer');
  const rfReceiver = components.find((c) => c.typeId === 'rf-receiver');
  const joystick = components.find((c) => c.typeId === 'joystick');

  let sensorAllowsAlarm = true;
  let sensorAllowsNightLamp = true;
  let currentTempC: number | undefined;
  let rfAllowsDrive = true;
  let mpuTiltDeg: number | undefined;

  // Evaluate sensors & input modules first
  for (const comp of components) {
    if (comp.typeId === 'ultrasonic') {
      const hasV = isCopperConnectedToAny(`${comp.instanceId}:VCC`, powerPins);
      const hasG = isCopperConnectedToAny(`${comp.instanceId}:GND`, gndPins);
      const hasTrig = hasWireOnPin(comp.instanceId, 'TRIG');
      const powered = hasV && hasG;
      const triggered = powered && hasTrig && comp.controlValue < 25;
      baseStates[comp.instanceId] = {
        instanceId: comp.instanceId,
        powered,
        active: triggered,
        overcurrent: false,
        outputValue: comp.controlValue,
        displayText: `${comp.controlValue} cm`,
      };
      sensorAllowsAlarm = triggered;
    } else if (comp.typeId === 'ldr') {
      const hasV = isCopperConnectedToAny(`${comp.instanceId}:VCC`, powerPins);
      const hasG = isCopperConnectedToAny(`${comp.instanceId}:GND`, gndPins);
      const powered = hasV && hasG;
      const isDark = powered && comp.controlValue < 40;
      baseStates[comp.instanceId] = {
        instanceId: comp.instanceId,
        powered,
        active: isDark,
        overcurrent: false,
        outputValue: comp.controlValue,
        displayText: isDark ? 'DARK' : 'BRIGHT',
      };
      sensorAllowsNightLamp = isDark;
    } else if (comp.typeId === 'dht11') {
      const hasV = isCopperConnectedToAny(`${comp.instanceId}:VCC`, powerPins);
      const hasG = isCopperConnectedToAny(`${comp.instanceId}:GND`, gndPins);
      const powered = hasV && hasG;
      currentTempC = powered ? comp.controlValue : undefined;
      baseStates[comp.instanceId] = {
        instanceId: comp.instanceId,
        powered,
        active: powered,
        overcurrent: false,
        outputValue: comp.controlValue,
        displayText: `${comp.controlValue}°C`,
      };
    } else if (comp.typeId === 'potentiometer') {
      const hasV = isCopperConnectedToAny(`${comp.instanceId}:VCC`, powerPins);
      const hasG = isCopperConnectedToAny(`${comp.instanceId}:GND`, gndPins);
      baseStates[comp.instanceId] = {
        instanceId: comp.instanceId,
        powered: hasV && hasG,
        active: hasV && hasG,
        overcurrent: false,
        outputValue: comp.controlValue,
        displayText: `${comp.controlValue}%`,
      };
    } else if (comp.typeId === 'button') {
      baseStates[comp.instanceId] = {
        instanceId: comp.instanceId,
        powered: true,
        active: comp.controlValue > 0,
        overcurrent: false,
      };
    } else if (comp.typeId === 'mpu6050') {
      const hasV = isCopperConnectedToAny(`${comp.instanceId}:VCC`, powerPins);
      const hasG = isCopperConnectedToAny(`${comp.instanceId}:GND`, gndPins);
      const hasI2c = hasWireOnPin(comp.instanceId, 'SCL') || hasWireOnPin(comp.instanceId, 'SDA');
      const active = hasV && hasG && hasI2c;
      mpuTiltDeg = active ? comp.controlValue : undefined;
      baseStates[comp.instanceId] = {
        instanceId: comp.instanceId,
        powered: hasV && hasG,
        active,
        overcurrent: false,
        outputValue: comp.controlValue,
        displayText: active ? `${comp.controlValue >= 0 ? '+' : ''}${comp.controlValue}° GYRO` : 'NO I2C',
      };
    } else if (comp.typeId === 'rf-receiver') {
      const hasV = isCopperConnectedToAny(`${comp.instanceId}:VCC`, powerPins);
      const hasG = isCopperConnectedToAny(`${comp.instanceId}:GND`, gndPins);
      const powered = hasV && hasG;
      const active = powered && comp.controlValue > 0;
      rfAllowsDrive = active;
      baseStates[comp.instanceId] = {
        instanceId: comp.instanceId,
        powered,
        active,
        overcurrent: false,
        outputValue: comp.controlValue,
        displayText: active ? 'RC LINK ON' : powered ? 'RC IDLE' : 'NO PWR',
      };
    } else if (comp.typeId === 'joystick') {
      const hasV = isCopperConnectedToAny(`${comp.instanceId}:VCC`, powerPins);
      const hasG = isCopperConnectedToAny(`${comp.instanceId}:GND`, gndPins);
      const powered = hasV && hasG;
      baseStates[comp.instanceId] = {
        instanceId: comp.instanceId,
        powered,
        active: powered,
        overcurrent: false,
        outputValue: comp.controlValue,
        displayText: powered ? `X: ${comp.controlValue}%` : 'OFF',
      };
    } else if (comp.typeId === 'pir-sensor') {
      const hasV = isCopperConnectedToAny(`${comp.instanceId}:VCC`, powerPins);
      const hasG = isCopperConnectedToAny(`${comp.instanceId}:GND`, gndPins);
      const powered = hasV && hasG;
      const active = powered && comp.controlValue > 0;
      baseStates[comp.instanceId] = {
        instanceId: comp.instanceId,
        powered,
        active,
        overcurrent: false,
        outputValue: comp.controlValue,
        displayText: active ? 'MOTION!' : powered ? 'CLEAR' : 'OFF',
      };
    } else if (comp.typeId === 'gas-sensor') {
      const hasV = isCopperConnectedToAny(`${comp.instanceId}:VCC`, powerPins);
      const hasG = isCopperConnectedToAny(`${comp.instanceId}:GND`, gndPins);
      const powered = hasV && hasG;
      const alarm = powered && comp.controlValue >= 400;
      baseStates[comp.instanceId] = {
        instanceId: comp.instanceId,
        powered,
        active: alarm,
        overcurrent: false,
        outputValue: comp.controlValue,
        displayText: powered ? `${comp.controlValue} PPM` : 'OFF',
      };
    } else if (comp.typeId === 'ir-sensor') {
      const hasV = isCopperConnectedToAny(`${comp.instanceId}:VCC`, powerPins);
      const hasG = isCopperConnectedToAny(`${comp.instanceId}:GND`, gndPins);
      const powered = hasV && hasG;
      const active = powered && comp.controlValue > 0;
      baseStates[comp.instanceId] = {
        instanceId: comp.instanceId,
        powered,
        active,
        overcurrent: false,
        outputValue: comp.controlValue,
        displayText: active ? 'DETECTED' : powered ? 'CLEAR' : 'OFF',
      };
    } else if (comp.typeId === 'soil-sensor') {
      const hasV = isCopperConnectedToAny(`${comp.instanceId}:VCC`, powerPins);
      const hasG = isCopperConnectedToAny(`${comp.instanceId}:GND`, gndPins);
      const powered = hasV && hasG;
      const dry = powered && comp.controlValue < 40;
      baseStates[comp.instanceId] = {
        instanceId: comp.instanceId,
        powered,
        active: dry,
        overcurrent: false,
        outputValue: comp.controlValue,
        displayText: powered ? (dry ? `DRY ${comp.controlValue}%` : `WET ${comp.controlValue}%`) : 'OFF',
      };
    } else if (comp.typeId === 'ir-remote') {
      const hasV = isCopperConnectedToAny(`${comp.instanceId}:VCC`, powerPins);
      const hasG = isCopperConnectedToAny(`${comp.instanceId}:GND`, gndPins);
      const powered = hasV && hasG;
      const active = powered && comp.controlValue > 0;
      baseStates[comp.instanceId] = {
        instanceId: comp.instanceId,
        powered,
        active,
        overcurrent: false,
        outputValue: comp.controlValue,
        displayText: active ? 'IR CMD ON' : powered ? 'IR READY' : 'OFF',
      };
    }
  }

  // Determine effective HIGH source pins (power rails + active GPIOs + triggered sensor outputs)
  const effectiveHighSources: string[] = [...powerPins];
  for (const gpio of highGpioSet) {
    let enabled = true;
    if (ultrasonic && !sensorAllowsAlarm && (gpio === 'board:D6' || gpio === 'board:D13')) {
      enabled = false;
    }
    if (ldr && !sensorAllowsNightLamp && gpio === 'board:D4') {
      enabled = false;
    }
    if (rfReceiver && !rfAllowsDrive && (gpio === 'board:D9' || gpio === 'board:D5' || gpio === 'board:D18' || gpio === 'board:GPIO18')) {
      enabled = false;
    }
    if (
      dht11 &&
      currentTempC !== undefined &&
      currentTempC < 30 &&
      components.some((c) => c.typeId === 'cooling-fan') &&
      (gpio === 'board:D13' || gpio === 'board:D18' || gpio === 'board:GPIO18')
    ) {
      enabled = false;
    }
    if (enabled) {
      effectiveHighSources.push(gpio);
    }
  }

  // Active sensor output pins also act as HIGH logic triggers when wired directly
  for (const comp of components) {
    const st = baseStates[comp.instanceId];
    if (!st?.active) continue;
    if (comp.typeId === 'pir-sensor' || comp.typeId === 'ir-sensor' || comp.typeId === 'ldr') {
      effectiveHighSources.push(`${comp.instanceId}:OUT`);
    } else if (comp.typeId === 'gas-sensor' || comp.typeId === 'soil-sensor') {
      effectiveHighSources.push(`${comp.instanceId}:AO`);
    } else if (comp.typeId === 'rf-receiver') {
      effectiveHighSources.push(`${comp.instanceId}:CH1`);
    }
  }

  // 2. Build resistive netlist (bridges resistors across T1 <-> T2) so current can pass through series resistors
  const resistive = new DisjointSet();
  for (const w of wires) {
    resistive.union(pinKey(w.from), pinKey(w.to));
  }
  for (const comp of components) {
    if (comp.typeId === 'button' && comp.controlValue > 0) {
      resistive.union(`${comp.instanceId}:IN`, `${comp.instanceId}:OUT`);
    } else if (comp.typeId === 'breadboard-rail') {
      const railPins = ['P1', 'P2', 'P3', 'P4', 'P5'];
      for (let i = 1; i < railPins.length; i++) {
        resistive.union(`${comp.instanceId}:${railPins[0]}`, `${comp.instanceId}:${railPins[i]}`);
      }
    }
    if (comp.typeId.startsWith('resistor-')) {
      resistive.union(`${comp.instanceId}:T1`, `${comp.instanceId}:T2`);
    }
  }

  const hasHighViaResistorOrDirect = (nodePin: string): boolean =>
    effectiveHighSources.some((src) => resistive.connected(nodePin, src));

  const hasDirectHighWithoutResistor = (nodePin: string): boolean =>
    effectiveHighSources.some((src) => copper.connected(nodePin, src));

  const hasGndDirectOrResistor = (nodePin: string): boolean =>
    gndPins.some((g) => resistive.connected(nodePin, g));

  // 3. Evaluate all 7 Transistor types + Drone 30A ESC + RC L298N Driver
  const activeGroundSinks: string[] = [...gndPins];

  for (const comp of components) {
    if (comp.typeId === 'transistor-npn' || comp.typeId === 'transistor-darlington') {
      const baseHigh = hasHighViaResistorOrDirect(`${comp.instanceId}:B`);
      const emitterGnd = hasGndDirectOrResistor(`${comp.instanceId}:E`);
      const baseDirectNoRes = hasDirectHighWithoutResistor(`${comp.instanceId}:B`);
      const active = baseHigh && emitterGnd;
      baseStates[comp.instanceId] = {
        instanceId: comp.instanceId,
        powered: emitterGnd,
        active,
        overcurrent: active && baseDirectNoRes,
        displayText: active ? (comp.typeId === 'transistor-darlington' ? '1000x ON' : 'SWITCH ON') : 'OFF',
      };
      if (active) {
        activeGroundSinks.push(`${comp.instanceId}:C`);
        resistive.union(`${comp.instanceId}:C`, `${comp.instanceId}:E`);
      }
      if (active && baseDirectNoRes) {
        diagnostics.push({
          severity: 'warning',
          code: 'TRANSISTOR_NO_BASE_RESISTOR',
          message: `${comp.label}: Add a 1kΩ resistor on the Base (B) pin to protect the GPIO pin.`,
        });
      }
    } else if (comp.typeId === 'transistor-pnp') {
      // High-side PNP switch: Emitter on +V, Base pulled LOW (GND or not HIGH while wired)
      const emitterHigh = hasHighViaResistorOrDirect(`${comp.instanceId}:E`);
      const baseWired = hasWireOnPin(comp.instanceId, 'B');
      const baseHigh = hasHighViaResistorOrDirect(`${comp.instanceId}:B`);
      const baseLow = hasGndDirectOrResistor(`${comp.instanceId}:B`) || (baseWired && !baseHigh);
      const active = emitterHigh && baseLow;
      baseStates[comp.instanceId] = {
        instanceId: comp.instanceId,
        powered: emitterHigh,
        active,
        overcurrent: false,
        displayText: active ? 'PNP ON' : 'OFF',
      };
      if (active) {
        effectiveHighSources.push(`${comp.instanceId}:C`);
        resistive.union(`${comp.instanceId}:C`, `${comp.instanceId}:E`);
      }
    } else if (comp.typeId === 'mosfet-n') {
      const gateHigh = hasHighViaResistorOrDirect(`${comp.instanceId}:G`);
      const sourceGnd = hasGndDirectOrResistor(`${comp.instanceId}:S`);
      const active = gateHigh && sourceGnd;
      baseStates[comp.instanceId] = {
        instanceId: comp.instanceId,
        powered: sourceGnd,
        active,
        overcurrent: false,
        displayText: active ? 'GATE ON' : 'OFF',
      };
      if (active) {
        activeGroundSinks.push(`${comp.instanceId}:D`);
        resistive.union(`${comp.instanceId}:D`, `${comp.instanceId}:S`);
      }
    } else if (comp.typeId === 'mosfet-p') {
      // High-side P-MOSFET: Source on +V, Gate LOW
      const sourceHigh = hasHighViaResistorOrDirect(`${comp.instanceId}:S`);
      const gateWired = hasWireOnPin(comp.instanceId, 'G');
      const gateHigh = hasHighViaResistorOrDirect(`${comp.instanceId}:G`);
      const gateLow = hasGndDirectOrResistor(`${comp.instanceId}:G`) || (gateWired && !gateHigh);
      const active = sourceHigh && gateLow;
      baseStates[comp.instanceId] = {
        instanceId: comp.instanceId,
        powered: sourceHigh,
        active,
        overcurrent: false,
        displayText: active ? 'P-MOS ON' : 'OFF',
      };
      if (active) {
        effectiveHighSources.push(`${comp.instanceId}:D`);
        resistive.union(`${comp.instanceId}:D`, `${comp.instanceId}:S`);
      }
    } else if (comp.typeId === 'transistor-igbt') {
      const gateHigh = hasHighViaResistorOrDirect(`${comp.instanceId}:G`);
      const emitterGnd = hasGndDirectOrResistor(`${comp.instanceId}:E`);
      const active = gateHigh && emitterGnd;
      baseStates[comp.instanceId] = {
        instanceId: comp.instanceId,
        powered: emitterGnd,
        active,
        overcurrent: false,
        displayText: active ? 'IGBT ON' : 'OFF',
      };
      if (active) {
        activeGroundSinks.push(`${comp.instanceId}:C`);
        resistive.union(`${comp.instanceId}:C`, `${comp.instanceId}:E`);
      }
    } else if (comp.typeId === 'transistor-jfet') {
      // Depletion-mode N-JFET conducts Drain->Source when Source is grounded and Gate is biased
      const sourceGnd = hasGndDirectOrResistor(`${comp.instanceId}:S`);
      const gateWired = hasWireOnPin(comp.instanceId, 'G');
      const active = sourceGnd && (gateWired || hasWireOnPin(comp.instanceId, 'D'));
      baseStates[comp.instanceId] = {
        instanceId: comp.instanceId,
        powered: sourceGnd,
        active,
        overcurrent: false,
        displayText: active ? 'AMP ON' : 'OFF',
      };
      if (active) {
        activeGroundSinks.push(`${comp.instanceId}:D`);
        resistive.union(`${comp.instanceId}:D`, `${comp.instanceId}:S`);
      }
    } else if (comp.typeId === 'esc-30a') {
      // Drone 30A ESC converts Battery + PWM throttle into motor power on OUT
      const hasBat = hasHighViaResistorOrDirect(`${comp.instanceId}:BAT+`);
      const hasGnd = hasGndDirectOrResistor(`${comp.instanceId}:GND`);
      const hasPwm = hasHighViaResistorOrDirect(`${comp.instanceId}:PWM`);
      const throttle = comp.controlValue;
      const active = hasBat && hasGnd && hasPwm && throttle > 0;
      baseStates[comp.instanceId] = {
        instanceId: comp.instanceId,
        powered: hasBat && hasGnd,
        active,
        overcurrent: false,
        outputValue: active ? throttle : 0,
        displayText: active ? `${throttle}% THR` : hasBat && hasGnd ? 'ARMED 0%' : 'NO PWR',
      };
      if (active) {
        effectiveHighSources.push(`${comp.instanceId}:OUT`);
      }
    } else if (comp.typeId === 'l298n-driver') {
      // RC Car L298N H-Bridge converts Battery + IN1 logic into high-torque OUT1 drive
      const hasVcc = hasHighViaResistorOrDirect(`${comp.instanceId}:VCC`);
      const hasGnd = hasGndDirectOrResistor(`${comp.instanceId}:GND`);
      const hasIn1 = hasHighViaResistorOrDirect(`${comp.instanceId}:IN1`);
      const active = hasVcc && hasGnd && hasIn1;
      baseStates[comp.instanceId] = {
        instanceId: comp.instanceId,
        powered: hasVcc && hasGnd,
        active,
        overcurrent: false,
        displayText: active ? 'DRIVE FWD' : hasVcc && hasGnd ? 'BRAKE' : 'NO PWR',
      };
      if (active) {
        effectiveHighSources.push(`${comp.instanceId}:OUT1`);
      }
    }
  }

  const reachesGroundSink = (nodePin: string): boolean =>
    activeGroundSinks.some((g) => resistive.connected(nodePin, g));

  const reachesDirectGroundOnly = (nodePin: string): boolean =>
    gndPins.some((g) => copper.connected(nodePin, g));

  // Find active ESC throttle if present so BLDC motor shows dynamic RPM
  const activeEsc = components.find((c) => c.typeId === 'esc-30a' && baseStates[c.instanceId]?.active);

  // 4. Evaluate Actuators, LEDs, Motors, Fans, Drone BLDC, RC Wheel, Buzzers, Relays, Servos, Resistors, Diodes
  let relayActive = false;
  for (const comp of components) {
    if (comp.typeId.startsWith('led-')) {
      const anodeHigh = hasHighViaResistorOrDirect(`${comp.instanceId}:A`);
      const cathodeGnd = reachesGroundSink(`${comp.instanceId}:K`);
      const powered = anodeHigh && cathodeGnd;
      const anodeDirect = hasDirectHighWithoutResistor(`${comp.instanceId}:A`);
      const cathodeDirect = reachesDirectGroundOnly(`${comp.instanceId}:K`);
      const overcurrent = powered && anodeDirect && cathodeDirect;
      baseStates[comp.instanceId] = {
        instanceId: comp.instanceId,
        powered,
        active: powered,
        overcurrent,
        displayText: overcurrent ? 'NO RESISTOR!' : powered ? 'LIT' : 'OFF',
      };
      if (overcurrent) {
        diagnostics.push({
          severity: 'warning',
          code: 'LED_OVERCURRENT',
          message: `${comp.label}: Connected without a 220Ω resistor! Add a resistor in series to avoid burnout.`,
        });
      }
    } else if (comp.typeId === 'dc-motor') {
      const posHigh = hasHighViaResistorOrDirect(`${comp.instanceId}:M+`);
      const negSink = reachesGroundSink(`${comp.instanceId}:M-`);
      const active = posHigh && negSink;
      const drivenByGpioDirectly =
        active &&
        Array.from(highGpioSet).some((g) => copper.connected(`${comp.instanceId}:M+`, g));

      baseStates[comp.instanceId] = {
        instanceId: comp.instanceId,
        powered: active,
        active,
        overcurrent: drivenByGpioDirectly,
        outputValue: active ? 1800 : 0,
        displayText: active ? '1800 RPM' : 'STOPPED',
      };
      if (drivenByGpioDirectly) {
        diagnostics.push({
          severity: 'warning',
          code: 'MOTOR_DIRECT_GPIO',
          message: `${comp.label}: Drive DC motors from 5V via an NPN Transistor, not directly from a GPIO pin.`,
        });
      }
    } else if (comp.typeId === 'cooling-fan') {
      const posHigh = hasHighViaResistorOrDirect(`${comp.instanceId}:POS`);
      const negSink = reachesGroundSink(`${comp.instanceId}:NEG`);
      const active = posHigh && negSink;
      const rpm = active ? (currentTempC ? Math.min(3600, Math.max(1200, currentTempC * 75)) : 2400) : 0;
      baseStates[comp.instanceId] = {
        instanceId: comp.instanceId,
        powered: active,
        active,
        overcurrent: false,
        outputValue: rpm,
        displayText: active ? `${rpm} RPM` : 'IDLE',
      };
    } else if (comp.typeId === 'bldc-motor') {
      const pwrHigh = hasHighViaResistorOrDirect(`${comp.instanceId}:PWR`);
      const gndOk = reachesGroundSink(`${comp.instanceId}:GND`);
      const active = pwrHigh && gndOk;
      const throttlePct = activeEsc ? activeEsc.controlValue : 75;
      const rpm = active ? Math.round((throttlePct / 100) * 18500) : 0;
      baseStates[comp.instanceId] = {
        instanceId: comp.instanceId,
        powered: active,
        active,
        overcurrent: false,
        outputValue: rpm,
        displayText: active ? `${rpm} RPM` : 'STOPPED',
      };
    } else if (comp.typeId === 'tt-gear-motor') {
      const mPos = hasHighViaResistorOrDirect(`${comp.instanceId}:M+`);
      const mNeg = reachesGroundSink(`${comp.instanceId}:M-`);
      const active = mPos && mNeg;
      const rpm = active ? 220 : 0;
      baseStates[comp.instanceId] = {
        instanceId: comp.instanceId,
        powered: active,
        active,
        overcurrent: false,
        outputValue: rpm,
        displayText: active ? '220 RPM FWD' : 'STOPPED',
      };
    } else if (comp.typeId === 'buzzer') {
      const sigHigh = hasHighViaResistorOrDirect(`${comp.instanceId}:SIG`);
      const gndOk = reachesGroundSink(`${comp.instanceId}:GND`);
      const active = sigHigh && gndOk;
      baseStates[comp.instanceId] = {
        instanceId: comp.instanceId,
        powered: active,
        active,
        overcurrent: false,
        displayText: active ? 'BEEP!' : 'SILENT',
      };
    } else if (comp.typeId === 'relay') {
      const hasV = isCopperConnectedToAny(`${comp.instanceId}:VCC`, powerPins);
      const hasG = reachesGroundSink(`${comp.instanceId}:GND`);
      const hasTrigger = hasHighViaResistorOrDirect(`${comp.instanceId}:IN`);
      const active = hasV && hasG && hasTrigger;
      relayActive = relayActive || active;
      baseStates[comp.instanceId] = {
        instanceId: comp.instanceId,
        powered: hasV && hasG,
        active,
        overcurrent: false,
        displayText: active ? 'RELAY ON' : 'RELAY OFF',
      };
    } else if (comp.typeId === 'servo') {
      const hasV = isCopperConnectedToAny(`${comp.instanceId}:VCC`, powerPins);
      const hasG = reachesGroundSink(`${comp.instanceId}:GND`);
      const hasPwm = hasHighViaResistorOrDirect(`${comp.instanceId}:PWM`);
      const active = hasV && hasG && hasPwm;
      let angle = 90;
      if (joystick) {
        angle = Math.round((joystick.controlValue / 100) * 180);
      } else if (currentTempC !== undefined) {
        angle = Math.max(0, Math.min(180, Math.round((currentTempC - 10) * 4.5)));
      } else if (pot) {
        angle = Math.round((pot.controlValue / 100) * 180);
      }
      baseStates[comp.instanceId] = {
        instanceId: comp.instanceId,
        powered: hasV && hasG,
        active,
        overcurrent: false,
        outputValue: active ? angle : 0,
        displayText: active ? `${angle}°` : 'IDLE',
      };
    } else if (comp.typeId === 'resistor-220' || comp.typeId === 'resistor-1k' || comp.typeId === 'resistor-10k') {
      const active =
        hasHighViaResistorOrDirect(`${comp.instanceId}:T1`) &&
        reachesGroundSink(`${comp.instanceId}:T2`);
      const revActive =
        hasHighViaResistorOrDirect(`${comp.instanceId}:T2`) &&
        reachesGroundSink(`${comp.instanceId}:T1`);
      baseStates[comp.instanceId] = {
        instanceId: comp.instanceId,
        powered: active || revActive,
        active: active || revActive,
        overcurrent: false,
      };
    } else if (comp.typeId === 'diode') {
      const hasA = hasWireOnPin(comp.instanceId, 'A');
      const hasK = hasWireOnPin(comp.instanceId, 'K');
      baseStates[comp.instanceId] = {
        instanceId: comp.instanceId,
        powered: hasA && hasK,
        active: hasA && hasK,
        overcurrent: false,
        displayText: hasA && hasK ? 'GUARD' : 'OPEN',
      };
    } else if (comp.typeId === 'ac-bulb') {
      const highSide = hasHighViaResistorOrDirect(`${comp.instanceId}:L`);
      const lowSide = reachesGroundSink(`${comp.instanceId}:N`);
      const active = highSide && lowSide;
      baseStates[comp.instanceId] = {
        instanceId: comp.instanceId,
        powered: active,
        active,
        overcurrent: false,
        displayText: active ? 'BULB ON' : 'OFF',
      };
    } else if (comp.typeId === 'seven-segment') {
      const highSide = hasHighViaResistorOrDirect(`${comp.instanceId}:VCC`);
      const lowSide = reachesGroundSink(`${comp.instanceId}:GND`);
      const active = highSide && lowSide;
      baseStates[comp.instanceId] = {
        instanceId: comp.instanceId,
        powered: active,
        active,
        overcurrent: false,
        outputValue: comp.controlValue,
        displayText: active ? String(Math.max(0, Math.min(9, Math.round(comp.controlValue)))) : '-',
      };
    } else if (comp.typeId === 'breadboard-rail') {
      const isPowerBus = isCopperConnectedToAny(`${comp.instanceId}:P1`, effectiveHighSources);
      const isGndBus = isCopperConnectedToAny(`${comp.instanceId}:P1`, gndPins);
      baseStates[comp.instanceId] = {
        instanceId: comp.instanceId,
        powered: isPowerBus || isGndBus,
        active: isPowerBus || isGndBus,
        overcurrent: false,
        displayText: isPowerBus ? '+V BUS' : isGndBus ? 'GND BUS' : 'BUS',
      };
    }
  }

  // Evaluate OLED & 16x2 LCD displays last so they can reflect live sensor / drone / RC / relay telemetry
  for (const comp of components) {
    if (comp.typeId === 'oled' || comp.typeId === 'lcd-16x2') {
      const hasV = isCopperConnectedToAny(`${comp.instanceId}:VCC`, powerPins);
      const hasG = reachesGroundSink(`${comp.instanceId}:GND`);
      const hasScl = hasWireOnPin(comp.instanceId, 'SCL');
      const hasSda = hasWireOnPin(comp.instanceId, 'SDA');
      const active = hasV && hasG && hasScl && hasSda;
      let screenText = `${board.shortName} OK`;
      if (mpuTiltDeg !== undefined) {
        screenText = `PITCH: ${mpuTiltDeg}°`;
      } else if (dht11 && currentTempC !== undefined) {
        screenText = `TEMP: ${currentTempC}C`;
      } else if (components.some((c) => c.typeId === 'relay')) {
        screenText = relayActive ? 'RELAY: ON' : 'RELAY: OFF';
      } else if (ultrasonic) {
        screenText = `DIST: ${ultrasonic.controlValue}cm`;
      }
      baseStates[comp.instanceId] = {
        instanceId: comp.instanceId,
        powered: hasV && hasG,
        active,
        overcurrent: false,
        displayText: active ? screenText : 'NO I2C',
      };
    }
  }

  // Identify energized wires for current-flow animation
  const activeWireIds: string[] = [];
  for (const w of wires) {
    const fKey = pinKey(w.from);
    const tKey = pinKey(w.to);
    const fromActive =
      hasHighViaResistorOrDirect(fKey) ||
      (w.from.nodeId !== 'board' && baseStates[w.from.nodeId]?.active);
    const toActive =
      hasHighViaResistorOrDirect(tKey) ||
      (w.to.nodeId !== 'board' && baseStates[w.to.nodeId]?.active);
    if (fromActive || toActive) {
      activeWireIds.push(w.id);
    }
  }

  // Emit healthy confirmation if active components exist and no warnings/errors
  const activeOutputCount = Object.values(baseStates).filter((s) => s.active).length;
  if (diagnostics.length === 0 && activeOutputCount > 0) {
    diagnostics.push({
      severity: 'ok',
      code: 'CIRCUIT_HEALTHY',
      message: `${activeOutputCount} active component${activeOutputCount > 1 ? 's' : ''} powered safely within ${board.logicVoltage}V logic limits.`,
    });
  }

  return {
    isRunning: true,
    shortCircuit: false,
    poweredRails: poweredRailLabels,
    activeWireIds,
    componentStates: baseStates,
    diagnostics,
    completedStepIds,
    allStepsCompleted,
  };
}
