import type { CodeLangId, LanguageCode } from '../types/hardware';

export interface CodeBlankExercise {
  id: string;
  lessonNum: number;
  title: { hinglish: string; en: string };
  conceptSummary: { hinglish: string; en: string };
  realLifeExample: { hinglish: string; en: string };
  prompt: { hinglish: string; en: string };
  /** Code template with `___` placeholder for the missing keyword */
  template: Record<CodeLangId, string>;
  correctAnswer: Record<CodeLangId, string>;
  choices: Record<CodeLangId, string[]>;
  explanationOnSuccess: { hinglish: string; en: string };
  /** Full runnable snippet unlocked when the user tests it on the live board */
  runnableCode: Record<CodeLangId, string>;
}

export const BEGINNER_CODE_LESSONS: CodeBlankExercise[] = [
  {
    id: 'lesson-1-variables',
    lessonNum: 1,
    title: {
      hinglish: 'Lesson 1: Variable & Print (Data Store Karna)',
      en: 'Lesson 1: Variables & Print Output',
    },
    conceptSummary: {
      hinglish: 'Variable ek labeled dabba (box) hota hai jisme hum sensor ki value ya number store karte hain (jaise temp = 35).',
      en: 'A variable is a labeled container storing numbers or sensor readings in memory (like temp = 35).',
    },
    realLifeExample: {
      hinglish: 'Jaise kitchen me "Chini" likhe dabbe me sugar rakhte hain, waise hi `temp` dabbe me 35°C rakha hai!',
      en: 'Like a labeled jar in a kitchen — the label is `temp` and the value inside is `35`.',
    },
    prompt: {
      hinglish: 'Khali jagah (`___`) bharo taaki Serial Monitor par message print ho sake:',
      en: 'Fill in the blank (`___`) so the board prints a message to the Serial Monitor:',
    },
    template: {
      cpp: 'int temp = 35;\n___("TEMP READY!");',
      c: 'int temp = 35;\n___("TEMP READY!\\n");',
      python: 'temp = 35\n___("TEMP READY!")',
    },
    correctAnswer: {
      cpp: 'Serial.println',
      c: 'printf',
      python: 'print',
    },
    choices: {
      cpp: ['Serial.println', 'delay', 'pinMode', 'if'],
      c: ['printf', 'for', 'delay_ms', 'return'],
      python: ['print', 'sleep', 'while', 'Pin'],
    },
    explanationOnSuccess: {
      hinglish: 'Shabaash! Ab board screen par apni baat likh sakta hai — debugging ka sabse pehla tool!',
      en: 'Awesome! Your board can now talk back to you through the Serial Monitor.',
    },
    runnableCode: {
      cpp: 'void setup() {\n  int temp = 35;\n  digitalWrite(13, HIGH);\n  Serial.println("LED ON - Temp 35C!");\n}',
      c: 'int main() {\n  int temp = 35;\n  gpio_write(13, 1);\n  printf("LED ON - Temp 35C!\\n");\n}',
      python: 'temp = 35\nGPIO.output(13, 1)\nprint("LED ON - Temp 35C!")',
    },
  },
  {
    id: 'lesson-2-gpio',
    lessonNum: 2,
    title: {
      hinglish: 'Lesson 2: Pin ON / OFF Karna (HIGH & LOW)',
      en: 'Lesson 2: Switching Pins HIGH & LOW',
    },
    conceptSummary: {
      hinglish: 'Hardware me sirf 2 states hoti hain: HIGH (1 = Bijli ON / 3.3V-5V) aur LOW (0 = Bijli OFF / 0V).',
      en: 'Digital pins have two states: HIGH (1 = Voltage ON) and LOW (0 = Voltage OFF).',
    },
    realLifeExample: {
      hinglish: 'Bilkul kamre ke light switch jaisa — HIGH matlab switch ON, LOW matlab switch OFF!',
      en: 'Exactly like a wall light switch — HIGH flips power ON, LOW turns it OFF.',
    },
    prompt: {
      hinglish: 'Pin 13 par LED ya Transistor ko ON karne ke liye sahi value chuno:',
      en: 'Pick the right state to turn Pin 13 ON:',
    },
    template: {
      cpp: 'pinMode(13, OUTPUT);\ndigitalWrite(13, ___);',
      c: 'gpio_init(13, OUTPUT);\ngpio_write(13, ___);',
      python: 'led = Pin(13, Pin.OUT)\nled.value(___)',
    },
    correctAnswer: {
      cpp: 'HIGH',
      c: '1',
      python: '1',
    },
    choices: {
      cpp: ['HIGH', 'LOW', 'INPUT', '0'],
      c: ['1', '0', 'INPUT', 'false'],
      python: ['1', '0', 'False', 'None'],
    },
    explanationOnSuccess: {
      hinglish: 'Perfect! Pin 13 par ab 3.3V/5V voltage chala gaya — transistor ya LED turant ON ho jayega!',
      en: 'Spot on! Pin 13 now outputs logic voltage to drive an LED or transistor base.',
    },
    runnableCode: {
      cpp: 'void setup() {\n  pinMode(13, OUTPUT);\n  digitalWrite(13, HIGH);\n  Serial.println("PIN 13 HIGH -> LED ON");\n}',
      c: 'int main() {\n  gpio_init(13, OUTPUT);\n  gpio_write(13, 1);\n  printf("PIN 13 HIGH -> LED ON\\n");\n}',
      python: 'from machine import Pin\nled = Pin(13, Pin.OUT)\nled.value(1)\nprint("PIN 13 HIGH -> LED ON")',
    },
  },
  {
    id: 'lesson-3-if',
    lessonNum: 3,
    title: {
      hinglish: 'Lesson 3: IF Condition (Smart Faisla Lena)',
      en: 'Lesson 3: IF Decisions (Smart Sensors)',
    },
    conceptSummary: {
      hinglish: '`if` se board khud soch sakta hai! Jaise: AGAR temperature 30°C se zyada ho, TABHI cooling fan chalao.',
      en: '`if` lets your circuit make decisions automatically — e.g., ONLY spin the fan when temperature exceeds 30°C.',
    },
    realLifeExample: {
      hinglish: 'Jaise "AGAR baarish ho rahi hai -> chhata kholo". Electronics me yahi smart automation hai!',
      en: 'Just like "IF it rains -> open umbrella". That single rule powers all smart devices.',
    },
    prompt: {
      hinglish: 'Condition check karne wala keyword chuno:',
      en: 'Choose the decision keyword that checks if `temp > 30`:',
    },
    template: {
      cpp: 'int temp = 36;\n___ (temp > 30) {\n  digitalWrite(18, HIGH);\n}',
      c: 'int temp = 36;\n___ (temp > 30) {\n  gpio_write(18, 1);\n}',
      python: 'temp = 36\n___ temp > 30:\n    GPIO.output(18, 1)',
    },
    correctAnswer: {
      cpp: 'if',
      c: 'if',
      python: 'if',
    },
    choices: {
      cpp: ['if', 'delay', 'int', 'void'],
      c: ['if', 'printf', 'return', 'int'],
      python: ['if', 'print', 'range', 'def'],
    },
    explanationOnSuccess: {
      hinglish: 'Zabardast! Ab aapka board temperature sensor padh kar khud smart fan ON/OFF kar sakta hai!',
      en: 'Brilliant! Your board can now read sensors and switch cooling fans automatically.',
    },
    runnableCode: {
      cpp: 'int temp = 36;\nvoid loop() {\n  if (temp > 30) {\n    digitalWrite(18, HIGH);\n    Serial.println("HOT -> FAN ON");\n  }\n}',
      c: 'int main() {\n  int temp = 36;\n  if (temp > 30) {\n    gpio_write(18, 1);\n    printf("HOT -> FAN ON\\n");\n  }\n}',
      python: 'temp = 36\nif temp > 30:\n    GPIO.output(18, 1)\n    print("HOT -> FAN ON")',
    },
  },
  {
    id: 'lesson-4-loops',
    lessonNum: 4,
    title: {
      hinglish: 'Lesson 4: Loops & Delay (Live Blinking)',
      en: 'Lesson 4: Loops & Delay (Real-Time Blink)',
    },
    conceptSummary: {
      hinglish: 'Loop ek hi kaam baar-baar karta hai, aur `delay` / `time.sleep` beech me rukne ka time deta hai taaki aankhon ko blinking dikhe!',
      en: 'Loops repeat actions automatically, and `delay` / `time.sleep` pauses between steps so you can see LEDs blink in real time.',
    },
    realLifeExample: {
      hinglish: 'Gaadi ka indicator: ON -> 0.5 sec ruko -> OFF -> 0.5 sec ruko -> baar-baar repeat!',
      en: 'Like a car turn signal: ON -> wait 0.5s -> OFF -> wait 0.5s -> repeat forever!',
    },
    prompt: {
      hinglish: 'ON aur OFF ke beech rukne (pause) wala function chuno:',
      en: 'Choose the pause function that waits between ON and OFF:',
    },
    template: {
      cpp: 'digitalWrite(13, HIGH);\n___(600);\ndigitalWrite(13, LOW);',
      c: 'gpio_write(13, 1);\n___(600);\ngpio_write(13, 0);',
      python: 'GPIO.output(13, 1)\ntime.___(0.6)\nGPIO.output(13, 0)',
    },
    correctAnswer: {
      cpp: 'delay',
      c: 'delay_ms',
      python: 'sleep',
    },
    choices: {
      cpp: ['delay', 'pinMode', 'Serial', 'for'],
      c: ['delay_ms', 'printf', 'if', 'main'],
      python: ['sleep', 'print', 'range', 'input'],
    },
    explanationOnSuccess: {
      hinglish: 'Beast mode! Neeche "Test on Board" dabao aur 2D/3D workbench me live blinking dekho!',
      en: 'You nailed it! Hit "Test on Board" to watch real-time blinking in the 2D & 3D lab!',
    },
    runnableCode: {
      cpp: 'void loop() {\n  digitalWrite(13, HIGH);\n  Serial.println("BLINK ON");\n  delay(600);\n  digitalWrite(13, LOW);\n  delay(600);\n}',
      c: 'while (1) {\n  gpio_write(13, 1);\n  printf("BLINK ON\\n");\n  delay_ms(600);\n  gpio_write(13, 0);\n  delay_ms(600);\n}',
      python: 'while True:\n    GPIO.output(13, 1)\n    print("BLINK ON")\n    time.sleep(0.6)\n    GPIO.output(13, 0)\n    time.sleep(0.6)',
    },
  },
];

/**
 * Pure line-by-line X-Ray explainer: click ANY line of C, C++, or Python code
 * and get a dead-simple beginner explanation in Hinglish or English.
 */
export function explainCodeLine(line: string, lang: LanguageCode): string {
  const trimmed = line.trim();
  const hi = lang === 'hinglish' || lang === 'hi' || lang === 'ur';

  if (!trimmed || trimmed.startsWith('//') || trimmed.startsWith('#')) {
    return hi
      ? 'Yeh Comment hai — sirf insaan ke padhne ke liye note hota hai, board is line ko ignore karta hai.'
      : 'This is a Comment — a human note ignored by the board when executing.';
  }
  if (/pinMode|gpio_init|Pin\(/i.test(trimmed)) {
    return hi
      ? 'Board ko batata hai ki yeh pin OUTPUT (bijli bhejne) ya INPUT (sensor padhne) ke liye set karni hai.'
      : 'Configures the GPIO pin direction as an OUTPUT (drive loads) or INPUT (read sensors).';
  }
  if (/digitalWrite|gpio_write|GPIO\.output|\.value\(/i.test(trimmed)) {
    const isOff = /LOW|,\s*0|\(0\)/i.test(trimmed);
    return hi
      ? isOff
        ? 'Is pin par voltage 0V (LOW / OFF) kar deta hai — LED ya motor band ho jayegi.'
        : 'Is pin par voltage HIGH (ON) bhejta hai — LED jalegi ya transistor switch ON ho jayega!'
      : isOff
        ? 'Sets this pin to 0V (LOW / OFF), turning connected loads off.'
        : 'Drives this pin HIGH (3.3V/5V), powering LEDs or triggering a transistor switch.';
  }
  if (/analogWrite|pwm_set|pwm_write/i.test(trimmed)) {
    return hi
      ? 'PWM speed control! 0 se 255 ke beech value dekar motor, cooling fan ya drone ESC ki speed kam-zyada kar sakte ho.'
      : 'Sends a PWM duty cycle (0–255) to smoothly control motor speed, LED brightness, or drone throttle.';
  }
  if (/delay|sleep/i.test(trimmed)) {
    return hi
      ? 'Board ko thodi der rukne (wait) ko bolta hai — jaise `delay(600)` matlab 0.6 second wait karo!'
      : 'Pauses program execution for a set duration (e.g. `delay(600)` = 0.6 seconds).';
  }
  if (/Serial\.print|printf|print\(/i.test(trimmed)) {
    return hi
      ? 'Serial Monitor screen par text ya sensor reading print karta hai taaki aap check kar sako kya ho raha hai.'
      : 'Prints live text or sensor readings to the Serial Monitor for instant debugging.';
  }
  if (/^if\b/.test(trimmed)) {
    return hi
      ? 'Smart decision rule: AGAR bracket ke andar ki baat sach (true) hui, tabhi neeche ka code chalega!'
      : 'Conditional branch: runs the block inside ONLY when the comparison is true.';
  }
  if (/^for\b|^while\b/.test(trimmed)) {
    return hi
      ? 'Loop hai — iske andar ka code baar-baar repeat hota hai bina same line 10 baar likhe!'
      : 'Loop block — automatically repeats the indented statements multiple times.';
  }
  if (/^from\s+\w+\s+import|^import\s+\w+|^#include/.test(trimmed)) {
    return hi
      ? 'Library load kar raha hai — board ko Pin control aur timing tools dene ka pehla step!'
      : 'Imports a built-in hardware library so your code can control GPIO pins and timing.';
  }
  if (/void setup|void loop|int main/.test(trimmed)) {
    return hi
      ? 'Program ka main darwaza! `setup()` / `main()` start par chalta hai aur `loop()` baar-baar repeat hota hai!'
      : 'Program entry point! `setup()` / `main()` starts execution and `loop()` repeats continuously.';
  }
  if (/^return\b/.test(trimmed)) {
    return hi
      ? 'Program ko safaltapurvak (cleanly) khatam karne ka signal bhejta hai.'
      : 'Cleanly finishes the C `main()` function and returns status 0 (success).';
  }
  if (/^(int|float|const)\b|^\w+\s*=\s*\d+/.test(trimmed)) {
    return hi
      ? 'Ek Variable bana raha hai — number ya pin number ko naam dekar memory me save karta hai.'
      : 'Declares a variable storing a number, threshold, or pin ID in memory.';
  }
  return hi
    ? 'Code block structure line — brackets `{}` ya indentation batata hai kaunsi lines ek group me hain.'
    : 'Structural syntax organizing which lines belong together inside a function, loop, or condition.';
}

export type VisualBlockKind =
  | 'pin-on'
  | 'pin-off'
  | 'wait-600'
  | 'print-hello'
  | 'pwm-fan'
  | 'if-hot-fan'
  | 'beep-alarm';

export interface VisualBlockDef {
  kind: VisualBlockKind;
  label: { hinglish: string; en: string };
  simpleMeaning: { hinglish: string; en: string };
  accent: string;
}

export const VISUAL_BLOCK_PALETTE: VisualBlockDef[] = [
  {
    kind: 'pin-on',
    label: { hinglish: 'Pin 13 ON karo (LED Jalao)', en: 'Turn Pin 13 ON (LED ON)' },
    simpleMeaning: { hinglish: 'Pin 13 par bijli bhejta hai', en: 'Sends voltage to Pin 13' },
    accent: 'emerald',
  },
  {
    kind: 'wait-600',
    label: { hinglish: '0.6 Second Ruko (Wait)', en: 'Wait 0.6 Seconds (Pause)' },
    simpleMeaning: { hinglish: 'Agle step se pehle thoda rukta hai', en: 'Pauses before next action' },
    accent: 'amber',
  },
  {
    kind: 'pin-off',
    label: { hinglish: 'Pin 13 OFF karo (LED Band)', en: 'Turn Pin 13 OFF (LED OFF)' },
    simpleMeaning: { hinglish: 'Pin 13 ki bijli band karta hai', en: 'Cuts power on Pin 13' },
    accent: 'slate',
  },
  {
    kind: 'print-hello',
    label: { hinglish: 'Screen par Message Likho', en: 'Print Message to Monitor' },
    simpleMeaning: { hinglish: 'Serial Monitor par "READY!" dikhata hai', en: 'Prints "READY!" on Serial Monitor' },
    accent: 'sky',
  },
  {
    kind: 'pwm-fan',
    label: { hinglish: 'Fan / Motor Speed 80% Chalao', en: 'Spin Fan / Motor at 80%' },
    simpleMeaning: { hinglish: 'Pin 9 par PWM speed bhejta hai', en: 'Sends PWM speed signal on Pin 9' },
    accent: 'indigo',
  },
  {
    kind: 'if-hot-fan',
    label: { hinglish: 'Agar Garmi > 30°C -> Fan ON', en: 'IF Temp > 30°C -> Turn Fan ON' },
    simpleMeaning: { hinglish: 'Smart sensor decision rule', en: 'Automatic temperature trigger' },
    accent: 'rose',
  },
  {
    kind: 'beep-alarm',
    label: { hinglish: 'Buzzer Alarm ON (Pin 8)', en: 'Sound Buzzer Alarm (Pin 8)' },
    simpleMeaning: { hinglish: 'Pin 8 par buzzer bajata hai', en: 'Triggers piezo buzzer on Pin 8' },
    accent: 'orange',
  },
];

export interface VisualRecipePreset {
  id: string;
  name: { hinglish: string; en: string };
  blocks: VisualBlockKind[];
}

export const VISUAL_RECIPE_PRESETS: VisualRecipePreset[] = [
  {
    id: 'blink',
    name: { hinglish: 'LED Blinker', en: 'LED Blinker' },
    blocks: ['pin-on', 'wait-600', 'pin-off', 'wait-600'],
  },
  {
    id: 'smart-fan',
    name: { hinglish: 'Smart Auto Fan', en: 'Smart Auto Fan' },
    blocks: ['print-hello', 'if-hot-fan', 'pwm-fan'],
  },
  {
    id: 'alarm',
    name: { hinglish: 'Security Beep', en: 'Security Beep' },
    blocks: ['print-hello', 'beep-alarm', 'wait-600', 'pin-on'],
  },
];

/**
 * Pure deterministic compiler: turns beginner no-code visual blocks into clean,
 * runnable Embedded C, Arduino C++, or Python code!
 */
export function compileVisualBlocksToCode(
  blocks: VisualBlockKind[],
  codeLang: CodeLangId,
): string {
  const safeBlocks: VisualBlockKind[] = blocks.length > 0 ? blocks : ['pin-on', 'print-hello'];

  if (codeLang === 'python') {
    const lines: string[] = [
      'from machine import Pin',
      'import time',
      '',
    ];
    for (const blk of safeBlocks) {
      if (blk === 'pin-on') lines.push('GPIO.output(13, 1)');
      else if (blk === 'pin-off') lines.push('GPIO.output(13, 0)');
      else if (blk === 'wait-600') lines.push('time.sleep(0.6)');
      else if (blk === 'print-hello') lines.push('print("CIRCUIT READY!")');
      else if (blk === 'pwm-fan') lines.push('pwm_write(9, 200)');
      else if (blk === 'if-hot-fan') {
        lines.push('temp = 35');
        lines.push('if temp > 30:');
        lines.push('    GPIO.output(18, 1)');
        lines.push('    print("HOT -> FAN ON")');
      } else if (blk === 'beep-alarm') {
        lines.push('GPIO.output(8, 1)');
        lines.push('print("ALARM BEEP!")');
      }
    }
    return lines.join('\n');
  }

  if (codeLang === 'c') {
    const body: string[] = [];
    for (const blk of safeBlocks) {
      if (blk === 'pin-on') body.push('  gpio_write(13, 1);');
      else if (blk === 'pin-off') body.push('  gpio_write(13, 0);');
      else if (blk === 'wait-600') body.push('  delay_ms(600);');
      else if (blk === 'print-hello') body.push('  printf("CIRCUIT READY!\\n");');
      else if (blk === 'pwm-fan') body.push('  pwm_set(9, 200);');
      else if (blk === 'if-hot-fan') {
        body.push('  int temp = 35;');
        body.push('  if (temp > 30) {');
        body.push('    gpio_write(18, 1);');
        body.push('    printf("HOT -> FAN ON\\n");');
        body.push('  }');
      } else if (blk === 'beep-alarm') {
        body.push('  gpio_write(8, 1);');
        body.push('  printf("ALARM BEEP!\\n");');
      }
    }
    return ['int main() {', ...body, '  return 0;', '}'].join('\n');
  }

  // Arduino C++
  const body: string[] = [];
  for (const blk of safeBlocks) {
    if (blk === 'pin-on') body.push('  digitalWrite(13, HIGH);');
    else if (blk === 'pin-off') body.push('  digitalWrite(13, LOW);');
    else if (blk === 'wait-600') body.push('  delay(600);');
    else if (blk === 'print-hello') body.push('  Serial.println("CIRCUIT READY!");');
    else if (blk === 'pwm-fan') body.push('  analogWrite(9, 200);');
    else if (blk === 'if-hot-fan') {
      body.push('  int temp = 35;');
      body.push('  if (temp > 30) {');
      body.push('    digitalWrite(18, HIGH);');
      body.push('    Serial.println("HOT -> FAN ON");');
      body.push('  }');
    } else if (blk === 'beep-alarm') {
      body.push('  digitalWrite(8, HIGH);');
      body.push('  Serial.println("ALARM BEEP!");');
    }
  }
  return ['void loop() {', ...body, '}'].join('\n');
}

export interface CodeDictionaryItem {
  term: string;
  cSyntax: string;
  pySyntax: string;
  meaning: { hinglish: string; en: string };
}

export const BEGINNER_CODE_DICTIONARY: CodeDictionaryItem[] = [
  {
    term: 'Variable (Dabba)',
    cSyntax: 'int speed = 200;',
    pySyntax: 'speed = 200',
    meaning: {
      hinglish: 'Number ya sensor value store karne ka labeled box.',
      en: 'A named container that stores a number or sensor reading.',
    },
  },
  {
    term: 'Pin ON / OFF',
    cSyntax: 'digitalWrite(13, HIGH);',
    pySyntax: 'GPIO.output(13, 1)',
    meaning: {
      hinglish: 'Kisi pin par bijli (HIGH = 1) bhejna ya band (LOW = 0) karna.',
      en: 'Switches voltage ON (HIGH / 1) or OFF (LOW / 0) on a pin.',
    },
  },
  {
    term: 'Delay / Sleep',
    cSyntax: 'delay(500);',
    pySyntax: 'time.sleep(0.5)',
    meaning: {
      hinglish: 'Board ko thodi der rukne ko bolna (1000ms = 1 second).',
      en: 'Pauses the board for a set time (1000ms = 1 second).',
    },
  },
  {
    term: 'IF Condition',
    cSyntax: 'if (temp > 30) { ... }',
    pySyntax: 'if temp > 30:',
    meaning: {
      hinglish: 'Agar condition sahi ho tabhi andar ka kaam chalega.',
      en: 'Runs the actions inside only when a rule is true.',
    },
  },
  {
    term: 'Loop (Repeat)',
    cSyntax: 'while (1) { ... }',
    pySyntax: 'while True:',
    meaning: {
      hinglish: 'Ek hi kaam ko baar-baar chalate rehna (jaise blinking).',
      en: 'Repeats the same block of actions continuously.',
    },
  },
  {
    term: 'Print (Screen)',
    cSyntax: 'printf("Hi\\n");',
    pySyntax: 'print("Hi")',
    meaning: {
      hinglish: 'Serial Monitor screen par message ya sensor number dikhana.',
      en: 'Displays text or live numbers in the Serial Monitor.',
    },
  },
];

