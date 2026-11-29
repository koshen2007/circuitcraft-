export type LanguageCode =
  | 'hinglish'
  | 'en'
  | 'hi'
  | 'bn'
  | 'ta'
  | 'te'
  | 'mr'
  | 'gu'
  | 'ur'
  | 'es'
  | 'fr'
  | 'ar';

export interface LanguageOption {
  code: LanguageCode;
  label: string;
  nativeName: string;
  promptName: string;
}

export type PinRole =
  | 'power'
  | 'gnd'
  | 'gpio'
  | 'analog'
  | 'pwm'
  | 'i2c'
  | 'spi'
  | 'uart'
  | 'signal'
  | 'passive';

export interface PinDef {
  id: string;
  label: string;
  role: PinRole;
  /** X coordinate relative to board or component top-left */
  x: number;
  /** Y coordinate relative to board or component top-left */
  y: number;
  voltage?: number;
  description?: string;
}

export type BoardCategory = 'microcontroller' | 'sbc' | 'motherboard';

export interface BoardSpec {
  id: string;
  name: string;
  shortName: string;
  family: string;
  category: BoardCategory;
  voltage: string;
  logicVoltage: number;
  mcu: string;
  clock: string;
  connectivity: string;
  pcbColor: string;
  pcbAccent: string;
  width: number;
  height: number;
  aliases: string[];
  summary: Partial<Record<LanguageCode, string>> & { en: string; hinglish: string };
  pins: PinDef[];
  isCustom?: boolean;
}

export type ComponentCategory =
  | 'semiconductor'
  | 'passive'
  | 'power'
  | 'sensor'
  | 'actuator'
  | 'drone'
  | 'rc'
  | 'display';

export type ComponentTypeId =
  | 'led-red'
  | 'led-green'
  | 'led-blue'
  | 'resistor-220'
  | 'resistor-1k'
  | 'resistor-10k'
  | 'transistor-npn'
  | 'transistor-pnp'
  | 'mosfet-n'
  | 'mosfet-p'
  | 'transistor-darlington'
  | 'transistor-igbt'
  | 'transistor-jfet'
  | 'diode'
  | 'button'
  | 'potentiometer'
  | 'battery-9v'
  | 'battery-liion'
  | 'battery-lipo-3s'
  | 'battery-aa-pack'
  | 'solar-panel'
  | 'dc-motor'
  | 'cooling-fan'
  | 'servo'
  | 'buzzer'
  | 'relay'
  | 'bldc-motor'
  | 'esc-30a'
  | 'mpu6050'
  | 'l298n-driver'
  | 'tt-gear-motor'
  | 'rf-receiver'
  | 'joystick'
  | 'ultrasonic'
  | 'dht11'
  | 'ldr'
  | 'pir-sensor'
  | 'gas-sensor'
  | 'ir-sensor'
  | 'soil-sensor'
  | 'oled'
  | 'lcd-16x2'
  | 'seven-segment'
  | 'ir-remote'
  | 'ac-bulb'
  | 'breadboard-rail';

export type WireStyle = 'curved' | 'orthogonal' | 'straight';

export interface ComponentSpec {
  typeId: ComponentTypeId;
  name: string;
  shortName: string;
  category: ComponentCategory;
  width: number;
  height: number;
  resistanceOhms?: number;
  voltageOut?: number;
  color?: string;
  summary: Partial<Record<LanguageCode, string>> & { en: string; hinglish: string };
  pins: PinDef[];
  interactiveControl?: {
    kind: 'toggle' | 'slider';
    label: string;
    min?: number;
    max?: number;
    unit?: string;
    defaultValue: number;
  };
}

export interface PlacedComponent {
  instanceId: string;
  typeId: ComponentTypeId;
  label: string;
  x: number;
  y: number;
  /** Clockwise rotation angle in degrees (0, 90, 180, 270) */
  rotation?: number;
  /** Live interactive input value (e.g., button 0/1, distance cm, light %, temp C, throttle %) */
  controlValue: number;
}

export interface PinRef {
  /** 'board' or placed component instanceId */
  nodeId: string;
  pinId: string;
}

export interface Wire {
  id: string;
  from: PinRef;
  to: PinRef;
  color: string;
}

export interface AssemblyStep {
  id: string;
  title: Partial<Record<LanguageCode, string>> & { en: string; hinglish: string };
  instruction: Partial<Record<LanguageCode, string>> & { en: string; hinglish: string };
  whyItMatters: Partial<Record<LanguageCode, string>> & { en: string; hinglish: string };
  from: PinRef;
  to: PinRef;
  wireColor: string;
}

export type ProjectCategory = 'beginner' | 'smarthome' | 'ai' | 'robotics' | 'hardware';

export type MasteryTier = 'super-beginner' | 'builder' | 'pro' | 'master';

export type BoardFamilyFilter = 'all' | 'esp' | 'arduino' | 'raspberry' | 'stm32' | 'ai-pc';

export interface CircuitMission {
  id: string;
  level: number;
  xp: number;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  masteryTier?: MasteryTier;
  hardwareSkill?: string;
  codingSkill?: string;
  category?: ProjectCategory;
  boardId: string;
  title: Partial<Record<LanguageCode, string>> & { en: string; hinglish: string };
  subtitle: Partial<Record<LanguageCode, string>> & { en: string; hinglish: string };
  components: PlacedComponent[];
  targetWires: Wire[];
  steps: AssemblyStep[];
  codeLanguage: 'Arduino C++' | 'MicroPython' | 'BIOS / Hardware Guide';
  codeSnippet: string;
  activeGpioPins: string[];
}

export type TeardownLayerId = 'shield' | 'silicon' | 'traces' | 'base';

export interface TeardownHotspot {
  id: string;
  layer: TeardownLayerId;
  name: string;
  roleBadge: string;
  xPct: number;
  yPct: number;
  accentColor: string;
  whatIsIt: { hinglish: string; en: string };
  realLifeAnalogy: { hinglish: string; en: string };
  ifBroken: { hinglish: string; en: string };
}

export interface DiagnosticAlert {
  severity: 'ok' | 'warning' | 'error';
  code: string;
  message: string;
}

export interface ComponentSimState {
  instanceId: string;
  powered: boolean;
  active: boolean;
  overcurrent: boolean;
  outputValue?: number;
  displayText?: string;
}

export interface SimulationResult {
  isRunning: boolean;
  shortCircuit: boolean;
  poweredRails: string[];
  activeWireIds: string[];
  componentStates: Record<string, ComponentSimState>;
  diagnostics: DiagnosticAlert[];
  completedStepIds: string[];
  allStepsCompleted: boolean;
}

export type CodeLangId = 'cpp' | 'c' | 'python';

export interface CodeChallenge {
  id: string;
  level: number;
  xp: number;
  title: Partial<Record<LanguageCode, string>> & { en: string; hinglish: string };
  goal: Partial<Record<LanguageCode, string>> & { en: string; hinglish: string };
  hint: Partial<Record<LanguageCode, string>> & { en: string; hinglish: string };
  starterCode: Record<CodeLangId, string>;
  expectedHighPins?: string[];
  expectedPrintContains?: string;
  requireLoop?: boolean;
  requireCondition?: boolean;
}

export interface CodeTimelineFrame {
  highPins: string[];
  lowPins: string[];
  pwmValues: Record<string, number>;
  delayMs: number;
  label: string;
}

export interface CodeRunResult {
  success: boolean;
  logs: string[];
  highPins: string[];
  lowPins: string[];
  pwmValues: Record<string, number>;
  timeline?: CodeTimelineFrame[];
  errors: string[];
  passedChallenge: boolean;
  challengeFeedback: string;
}

export interface SavedCircuitProject {
  id: string;
  name: string;
  boardId: string;
  boardName: string;
  components: PlacedComponent[];
  wires: Wire[];
  activeGpioPins: string[];
  codeLanguage: string;
  codeSnippet: string;
  savedAt: number;
}

export interface BomItem {
  name: string;
  category: string;
  quantity: number;
  unitPriceInr: number;
  unitPriceUsd: number;
}

export interface BotBlueprintPayload {
  boardId: string;
  title: string;
  subtitle: string;
  components: Array<{
    instanceId: string;
    typeId: ComponentTypeId;
    label: string;
    x: number;
    y: number;
    controlValue?: number;
  }>;
  wires: Array<{
    fromNodeId: string;
    fromPinId: string;
    toNodeId: string;
    toPinId: string;
    color: string;
  }>;
  steps: Array<{
    title: string;
    instruction: string;
    whyItMatters: string;
    fromNodeId: string;
    fromPinId: string;
    toNodeId: string;
    toPinId: string;
    wireColor: string;
  }>;
  codeLanguage: 'Arduino C++' | 'MicroPython' | 'BIOS / Hardware Guide';
  codeSnippet: string;
  activeGpioPins: string[];
}

export interface WebSearchSource {
  title: string;
  uri: string;
}

export interface BotMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  blueprint?: BotBlueprintPayload;
  sources?: WebSearchSource[];
  error?: boolean;
}
