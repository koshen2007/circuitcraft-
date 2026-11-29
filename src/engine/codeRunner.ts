import type {
  BoardSpec,
  CodeChallenge,
  CodeLangId,
  CodeRunResult,
  CodeTimelineFrame,
  LanguageCode,
} from '../types/hardware';

export interface QuickCodeBlock {
  id: string;
  label: string;
  description: string;
  snippets: Record<CodeLangId, string>;
}

export const QUICK_CODE_BLOCKS: QuickCodeBlock[] = [
  {
    id: 'pin-high',
    label: 'Turn Pin HIGH (ON)',
    description: 'Set a GPIO output pin ON to light an LED or switch a transistor',
    snippets: {
      cpp: 'digitalWrite(18, HIGH);\nSerial.println("Pin 18 ON!");',
      c: 'gpio_write(18, 1);\nprintf("Pin 18 ON!\\n");',
      python: 'pin18 = Pin(18, Pin.OUT)\npin18.value(1)\nprint("Pin 18 ON!")',
    },
  },
  {
    id: 'pin-pwm',
    label: 'PWM Speed (Motor/Drone)',
    description: 'Drive a brushless ESC, fan, or motor with PWM speed',
    snippets: {
      cpp: 'analogWrite(18, 200);\nSerial.println("Throttle 78%");',
      c: 'pwm_set(18, 200);\nprintf("Throttle 78%%\\n");',
      python: 'pwm_write(18, 200)\nprint("Throttle 78%")',
    },
  },
  {
    id: 'loop-blink',
    label: 'For Loop (Repeat 3x)',
    description: 'Repeat hardware actions with a beginner-friendly loop',
    snippets: {
      cpp: 'for (int i = 1; i <= 3; i++) {\n  digitalWrite(13, HIGH);\n  Serial.println("Blink pulse!");\n}',
      c: 'for (int i = 1; i <= 3; i++) {\n  gpio_write(13, 1);\n  printf("Blink pulse!\\n");\n}',
      python: 'for i in range(3):\n    GPIO.output(13, 1)\n    print("Blink pulse!")',
    },
  },
  {
    id: 'sensor-if',
    label: 'If Sensor > Limit',
    description: 'Automatic Smart Fan / Alarm decision logic',
    snippets: {
      cpp: 'int temp = 36;\nif (temp > 30) {\n  digitalWrite(18, HIGH);\n  Serial.println("COOLING FAN ON");\n}',
      c: 'int temp = 36;\nif (temp > 30) {\n  gpio_write(18, 1);\n  printf("COOLING FAN ON\\n");\n}',
      python: 'temp = 36\nif temp > 30:\n    GPIO.output(18, 1)\n    print("COOLING FAN ON")',
    },
  },
  {
    id: 'live-blink',
    label: 'Live Blink (delay)',
    description: 'Blink LED or pulse motor ON/OFF continuously in real time!',
    snippets: {
      cpp: 'void loop() {\n  digitalWrite(13, HIGH);\n  delay(600);\n  digitalWrite(13, LOW);\n  delay(600);\n}',
      c: 'while (1) {\n  gpio_write(13, 1);\n  delay_ms(600);\n  gpio_write(13, 0);\n  delay_ms(600);\n}',
      python: 'while True:\n    GPIO.output(13, 1)\n    time.sleep(0.6)\n    GPIO.output(13, 0)\n    time.sleep(0.6)',
    },
  },
];

export const CODE_CHALLENGES: CodeChallenge[] = [
  {
    id: 'code-ch-1-hello-pin',
    level: 1,
    xp: 100,
    title: {
      hinglish: 'Level 1: Pehla LED & GPIO ON Karo',
      en: 'Level 1: First LED & GPIO Output',
    },
    goal: {
      hinglish: 'Apne code me GPIO 13 (ya GPIO 18) ko HIGH karo aur Serial Monitor par "LED ON" print karo.',
      en: 'Drive pin 13 (or 18) HIGH and print "LED ON" to the Serial Monitor.',
    },
    hint: {
      hinglish: 'C++ me digitalWrite(13, HIGH), C me gpio_write(13, 1), ya Python me GPIO.output(13, 1) use karo!',
      en: 'Use digitalWrite(13, HIGH) in C++, gpio_write(13, 1) in C, or GPIO.output(13, 1) in Python.',
    },
    expectedHighPins: ['13', '18'],
    expectedPrintContains: 'LED',
    starterCode: {
      cpp: `// Arduino / ESP32 C++ Starter
void setup() {
  pinMode(13, OUTPUT);
  digitalWrite(13, HIGH);
  Serial.println("LED ON - Ready!");
}`,
      c: `// Embedded C (AVR / STM32) Starter
#include <stdio.h>
int main() {
  gpio_init(13, OUTPUT);
  gpio_write(13, 1);
  printf("LED ON - Ready!\\n");
  return 0;
}`,
      python: `# MicroPython / Raspberry Pi Python Starter
from machine import Pin
led = Pin(13, Pin.OUT)
led.value(1)
print("LED ON - Ready!")`,
    },
  },
  {
    id: 'code-ch-2-transistor-fan',
    level: 2,
    xp: 150,
    title: {
      hinglish: 'Level 2: Smart Temperature Fan (If Condition)',
      en: 'Level 2: Smart Cooling Fan (If Condition)',
    },
    goal: {
      hinglish: 'Ek `if` condition likho jo temp > 30 hone par GPIO 18 (Transistor Base) ko HIGH kare aur "FAN" print kare.',
      en: 'Write an `if` condition that sets GPIO 18 HIGH when temp > 30 and prints "FAN".',
    },
    hint: {
      hinglish: '`temp = 35` set karke `if (temp > 30)` ke andar pin 18 ON aur print("FAN ON") likho.',
      en: 'Set temp = 35, check if temp > 30, drive pin 18 HIGH, and log "FAN ON".',
    },
    expectedHighPins: ['18', '5'],
    expectedPrintContains: 'FAN',
    requireCondition: true,
    starterCode: {
      cpp: `// Smart Fan Controller (C++)
int temp = 35;
void loop() {
  if (temp > 30) {
    digitalWrite(18, HIGH);
    Serial.println("TEMP HIGH -> FAN ON");
  }
}`,
      c: `// Smart Fan Controller (Embedded C)
#include <stdio.h>
int main() {
  int temp = 35;
  if (temp > 30) {
    gpio_write(18, 1);
    printf("TEMP HIGH -> FAN ON\\n");
  }
  return 0;
}`,
      python: `# Smart Fan Controller (Python)
temp = 35
if temp > 30:
    GPIO.output(18, 1)
    print("TEMP HIGH -> FAN ON")`,
    },
  },
  {
    id: 'code-ch-3-drone-throttle',
    level: 3,
    xp: 200,
    title: {
      hinglish: 'Level 3: Drone 30A ESC Throttle Ramp (Loop)',
      en: 'Level 3: Drone ESC Throttle Ramp (Loop)',
    },
    goal: {
      hinglish: 'Ek `for` loop chalao jo GPIO 18 par PWM speed bheje aur "DRONE" ya "THROTTLE" print kare.',
      en: 'Use a `for` loop to send PWM throttle to pin 18 and print "DRONE" or "THROTTLE".',
    },
    hint: {
      hinglish: '`for` loop ke andar analogWrite(18, 200) / pwm_write(18, 200) aur print("DRONE THROTTLE") likho.',
      en: 'Inside a `for` loop, call analogWrite(18, 200) or pwm_write(18, 200) and print "DRONE".',
    },
    expectedHighPins: ['18', '19'],
    expectedPrintContains: 'DRONE',
    requireLoop: true,
    starterCode: {
      cpp: `// Quadcopter ESC Ramp (C++)
void setup() {
  for (int i = 1; i <= 3; i++) {
    analogWrite(18, 210);
    Serial.println("DRONE THROTTLE UP!");
  }
}`,
      c: `// Quadcopter ESC Ramp (C)
#include <stdio.h>
int main() {
  for (int i = 1; i <= 3; i++) {
    pwm_set(18, 210);
    printf("DRONE THROTTLE UP!\\n");
  }
  return 0;
}`,
      python: `# Quadcopter ESC Ramp (Python)
for step in range(3):
    pwm_write(18, 210)
    print("DRONE THROTTLE UP!")`,
    },
  },
  {
    id: 'code-ch-4-rc-car',
    level: 4,
    xp: 220,
    title: {
      hinglish: 'Level 4: RC Car L298N Forward Drive',
      en: 'Level 4: RC Car L298N Forward Drive',
    },
    goal: {
      hinglish: 'RC Car ke L298N driver ke liye pin 5 (ya 18) HIGH karo aur "RC CAR" print karo.',
      en: 'Set L298N motor pin 5 (or 18) HIGH and print "RC CAR" in Serial Monitor.',
    },
    hint: {
      hinglish: 'digitalWrite(5, HIGH) ya GPIO.output(5, 1) ke saath print("RC CAR FORWARD") chalao.',
      en: 'Drive pin 5 HIGH and output "RC CAR FORWARD".',
    },
    expectedHighPins: ['5', '18'],
    expectedPrintContains: 'RC',
    starterCode: {
      cpp: `// RC Car L298N Drive (C++)
void setup() {
  pinMode(5, OUTPUT);
  digitalWrite(5, HIGH);
  Serial.println("RC CAR FORWARD!");
}`,
      c: `// RC Car L298N Drive (C)
#include <stdio.h>
int main() {
  gpio_write(5, 1);
  printf("RC CAR FORWARD!\\n");
  return 0;
}`,
      python: `# RC Car L298N Drive (Python)
GPIO.output(5, 1)
print("RC CAR FORWARD!")`,
    },
  },
  {
    id: 'code-ch-5-live-blink',
    level: 5,
    xp: 250,
    title: {
      hinglish: 'Level 5: Real-Time LED Blink Loop (delay)',
      en: 'Level 5: Real-Time LED Blink Loop (delay)',
    },
    goal: {
      hinglish: 'Pin 13 ko HIGH aur LOW karke delay(500) / time.sleep(0.5) lagao — board live blink karega!',
      en: 'Toggle pin 13 HIGH and LOW with delay(500) / time.sleep(0.5) to animate live blinking!',
    },
    hint: {
      hinglish: 'digitalWrite(13, HIGH); delay(600); digitalWrite(13, LOW); delay(600); likho aur Run karo!',
      en: 'Write digitalWrite(13, HIGH), delay(600), digitalWrite(13, LOW), delay(600) and click Run!',
    },
    expectedHighPins: ['13'],
    expectedPrintContains: 'BLINK',
    starterCode: {
      cpp: `// Live Blink Loop (C++)
void loop() {
  digitalWrite(13, HIGH);
  Serial.println("BLINK ON");
  delay(650);
  digitalWrite(13, LOW);
  delay(650);
}`,
      c: `// Live Blink Loop (Embedded C)
#include <stdio.h>
int main() {
  gpio_write(13, 1);
  printf("BLINK ON\\n");
  delay_ms(650);
  gpio_write(13, 0);
  delay_ms(650);
  return 0;
}`,
      python: `# Live Blink Loop (Python)
import time
GPIO.output(13, 1)
print("BLINK ON")
time.sleep(0.65)
GPIO.output(13, 0)
time.sleep(0.65)`,
    },
  },
];

/**
 * Maps a numeric or named pin token in user code (e.g. "13", "D13", "18", "GPIO18", "GP15")
 * to an actual pin ID present on the active board.
 */
export function resolveBoardPinId(rawToken: string, board: BoardSpec): string {
  const cleaned = rawToken.trim().replace(/^["']|["']$/g, '').toUpperCase();
  // Exact ID match
  const exact = board.pins.find((p) => p.id.toUpperCase() === cleaned || p.label.toUpperCase() === cleaned);
  if (exact) return exact.id;

  // Match by trailing numeric index (e.g. "18" -> "GPIO18" or "D18" or "GP18", "13" -> "D13")
  const digits = cleaned.replace(/[^0-9]/g, '');
  if (digits) {
    const byDigit = board.pins.find((p) => {
      if (p.role === 'power' || p.role === 'gnd') return false;
      const pidDigits = p.id.replace(/[^0-9]/g, '');
      return pidDigits === digits;
    });
    if (byDigit) return byDigit.id;
  }

  // Fallback: first usable GPIO/PWM pin on the board so beginners always see hardware react
  const fallback = board.pins.find((p) => p.role === 'gpio' || p.role === 'pwm');
  return fallback ? fallback.id : cleaned;
}

/**
 * Pure deterministic code interpreter for beginner C, C++, and Python hardware sketches.
 * Parses variable assignments, simple `if (var > val)` checks, `for` loop counts,
 * GPIO digital/PWM writes, and print/Serial.println statements cleanly without eval().
 */
export function runHardwareCode(
  lang: CodeLangId,
  code: string,
  board: BoardSpec,
  challenge?: CodeChallenge,
  uiLang: LanguageCode = 'hinglish',
): CodeRunResult {
  const errors: string[] = [];
  const logs: string[] = [];
  const highSet = new Set<string>();
  const lowSet = new Set<string>();
  const everHighSet = new Set<string>();
  const rawHighTokens = new Set<string>();
  const pwmValues: Record<string, number> = {};
  const timeline: CodeTimelineFrame[] = [];

  const trimmed = code.trim();
  if (!trimmed) {
    return {
      success: false,
      logs: [],
      highPins: [],
      lowPins: [],
      pwmValues: {},
      errors: [
        uiLang === 'hinglish'
          ? 'Code editor khaali hai! Upar se koi Quick Block click karo ya code likho.'
          : 'Code editor is empty. Write code or click a Quick Block above.',
      ],
      passedChallenge: false,
      challengeFeedback: '',
    };
  }

  // Basic syntax sanity check (balanced parentheses & braces for C/C++)
  const openParens = (code.match(/\(/g) || []).length;
  const closeParens = (code.match(/\)/g) || []).length;
  if (openParens !== closeParens) {
    errors.push(`Syntax Error: Unbalanced parentheses '(' (${openParens}) vs ')' (${closeParens}).`);
  }
  if (lang === 'c' || lang === 'cpp') {
    const openBraces = (code.match(/\{/g) || []).length;
    const closeBraces = (code.match(/\}/g) || []).length;
    if (openBraces !== closeBraces) {
      errors.push(`Syntax Error: Unbalanced braces '{' (${openBraces}) vs '}' (${closeBraces}).`);
    }
  }

  if (errors.length > 0) {
    return {
      success: false,
      logs,
      highPins: [],
      lowPins: [],
      pwmValues,
      errors,
      passedChallenge: false,
      challengeFeedback: errors[0],
    };
  }

  // Track simple numeric variables & Python Pin objects (e.g. led = Pin(13, Pin.OUT))
  const numericVars: Record<string, number> = {};
  const pinVars: Record<string, string> = {};

  const lines = code.split(/\r?\n/);
  let hasLoop = false;
  let hasCondition = false;
  let activeConditionResult = true;
  let conditionIndent = -1;
  let inCIfBlock = false;
  let repeatCount = 1;

  for (const rawLine of lines) {
    const indent = rawLine.search(/\S/);
    const line = rawLine.replace(/\/\/.*$/, '').replace(/#.*$/, '').trim();
    if (!line) continue;

    // Close Python if-block if indentation returned
    if (lang === 'python' && conditionIndent >= 0 && indent <= conditionIndent) {
      activeConditionResult = true;
      conditionIndent = -1;
    }

    // Close C/C++ if-block or for-block on '}'
    if ((lang === 'c' || lang === 'cpp') && line === '}') {
      if (inCIfBlock) {
        activeConditionResult = true;
        inCIfBlock = false;
      }
      repeatCount = 1;
      continue;
    }

    // Detect numeric variable declarations: `int temp = 35;` or `temp = 35`
    const varMatch = line.match(/^(?:(?:int|float|const\s+int|let|var)\s+)?([a-zA-Z_]\w*)\s*=\s*(-?\d+(?:\.\d+)?)\s*;?$/);
    if (varMatch) {
      numericVars[varMatch[1]] = Number(varMatch[2]);
      continue;
    }

    // Detect Python Pin constructor: `led = Pin(13, Pin.OUT)`
    const pyPinMatch = line.match(/^([a-zA-Z_]\w*)\s*=\s*Pin\s*\(\s*([A-Za-z0-9_"']+)\s*,/);
    if (pyPinMatch) {
      pinVars[pyPinMatch[1]] = pyPinMatch[2].replace(/["']/g, '');
      continue;
    }

    // Detect `for` loops
    const pyForMatch = line.match(/^for\s+\w+\s+in\s+range\s*\(\s*(\d+)\s*\)\s*:/);
    if (pyForMatch) {
      hasLoop = true;
      repeatCount = Math.min(6, Math.max(1, Number(pyForMatch[1])));
      continue;
    }
    const cForMatch = line.match(/^for\s*\([^;]*;\s*\w+\s*<=?\s*(\d+)\s*;/);
    if (cForMatch) {
      hasLoop = true;
      repeatCount = Math.min(6, Math.max(1, Number(cForMatch[1])));
      continue;
    }

    // Detect `if` conditions: `if (temp > 30)` or `if temp > 30:`
    const ifMatch = line.match(/^if\s*\(?\s*([a-zA-Z_]\w*)\s*(>=|<=|>|<|==|!=)\s*(-?\d+(?:\.\d+)?)\s*\)?\s*[:{]?/);
    if (ifMatch) {
      hasCondition = true;
      const lhs = numericVars[ifMatch[1]] ?? 0;
      const op = ifMatch[2];
      const rhs = Number(ifMatch[3]);
      if (op === '>') activeConditionResult = lhs > rhs;
      else if (op === '>=') activeConditionResult = lhs >= rhs;
      else if (op === '<') activeConditionResult = lhs < rhs;
      else if (op === '<=') activeConditionResult = lhs <= rhs;
      else if (op === '==') activeConditionResult = lhs === rhs;
      else if (op === '!=') activeConditionResult = lhs !== rhs;

      if (lang === 'python') {
        conditionIndent = indent;
      } else {
        inCIfBlock = true;
      }
      continue;
    }

    if (!activeConditionResult) continue;

    // 1. C++ digitalWrite(pin, HIGH/LOW) or C gpio_write(pin, 1/0) or Python GPIO.output(pin, 1/0)
    const digMatch = line.match(
      /(?:digitalWrite|gpio_write|GPIO\.output)\s*\(\s*([A-Za-z0-9_"']+)\s*,\s*(HIGH|LOW|1|0|True|False)\s*\)/i,
    );
    if (digMatch) {
      const rawPin = digMatch[1].replace(/["']/g, '');
      const val = digMatch[2].toUpperCase();
      const boardPin = resolveBoardPinId(rawPin, board);
      if (val === 'HIGH' || val === '1' || val === 'TRUE') {
        highSet.add(boardPin);
        everHighSet.add(boardPin);
        lowSet.delete(boardPin);
        rawHighTokens.add(rawPin.replace(/[^0-9]/g, '') || rawPin.toUpperCase());
        rawHighTokens.add(boardPin.toUpperCase());
      } else {
        lowSet.add(boardPin);
        highSet.delete(boardPin);
      }
    }

    // 2. Python Pin object: `led.value(1)` or `led.on()` / `led.off()`
    const pyObjMatch = line.match(/^([a-zA-Z_]\w*)\.(value|on|off)\s*\(\s*(1|0|True|False)?\s*\)/i);
    if (pyObjMatch && pinVars[pyObjMatch[1]]) {
      const rawPin = pinVars[pyObjMatch[1]];
      const method = pyObjMatch[2].toLowerCase();
      const arg = (pyObjMatch[3] ?? '').toUpperCase();
      const isHigh = method === 'on' || (method === 'value' && (arg === '1' || arg === 'TRUE'));
      const boardPin = resolveBoardPinId(rawPin, board);
      if (isHigh) {
        highSet.add(boardPin);
        everHighSet.add(boardPin);
        lowSet.delete(boardPin);
        rawHighTokens.add(rawPin.replace(/[^0-9]/g, '') || rawPin.toUpperCase());
        rawHighTokens.add(boardPin.toUpperCase());
      } else {
        lowSet.add(boardPin);
        highSet.delete(boardPin);
      }
    }

    // 3. PWM write: analogWrite(pin, 200) / pwm_set(pin, 200) / pwm_write(pin, 200)
    const pwmMatch = line.match(/(?:analogWrite|pwm_set|pwm_write|ledcWrite)\s*\(\s*([A-Za-z0-9_"']+)\s*,\s*(\d+)\s*\)/i);
    if (pwmMatch) {
      const rawPin = pwmMatch[1].replace(/["']/g, '');
      const duty = Math.max(0, Math.min(255, Number(pwmMatch[2])));
      const boardPin = resolveBoardPinId(rawPin, board);
      pwmValues[boardPin] = duty;
      if (duty > 0) {
        highSet.add(boardPin);
        everHighSet.add(boardPin);
        lowSet.delete(boardPin);
        rawHighTokens.add(rawPin.replace(/[^0-9]/g, '') || rawPin.toUpperCase());
        rawHighTokens.add(boardPin.toUpperCase());
      } else {
        lowSet.add(boardPin);
        highSet.delete(boardPin);
      }
    }

    // 4. Console / Serial output: Serial.println("..."), printf("..."), print("...")
    const printMatch = line.match(/(?:Serial\.println|Serial\.print|printf|print)\s*\(\s*["']([^"']*)["']\s*\)/);
    if (printMatch) {
      const msg = printMatch[1].replace(/\\n/g, '').replace(/%%/g, '%');
      for (let r = 0; r < repeatCount; r++) {
        logs.push(repeatCount > 1 ? `[#${r + 1}] ${msg}` : msg);
      }
    }

    // 5. Real-time loop timing: delay(500), delay_ms(500), time.sleep(0.5), sleep(0.5)
    const delayMsMatch = line.match(/(?:delay|delay_ms)\s*\(\s*(\d+(?:\.\d+)?)\s*\)/i);
    const sleepSecMatch = line.match(/(?:time\.sleep|sleep)\s*\(\s*(\d+(?:\.\d+)?)\s*\)/i);
    if (delayMsMatch || sleepSecMatch) {
      const rawMs = delayMsMatch ? Number(delayMsMatch[1]) : Number(sleepSecMatch![1]) * 1000;
      const clampedMs = Math.max(220, Math.min(2500, Math.round(rawMs || 500)));
      const snapHigh = Array.from(highSet);
      const snapLow = Array.from(lowSet);
      timeline.push({
        highPins: snapHigh,
        lowPins: snapLow,
        pwmValues: { ...pwmValues },
        delayMs: clampedMs,
        label: snapHigh.length > 0 ? `${snapHigh.join(', ')} ON` : 'ALL LOW',
      });
    }
  }

  const highPins = Array.from(highSet);
  const lowPins = Array.from(lowSet);
  const effectiveChallengeHigh = Array.from(everHighSet);

  if (logs.length === 0 && effectiveChallengeHigh.length > 0) {
    logs.push(`[${lang.toUpperCase()}] Applied HIGH to ${effectiveChallengeHigh.join(', ')} on ${board.shortName}.`);
  }

  // Evaluate challenge completion if a coding challenge is active
  let passedChallenge = false;
  let challengeFeedback = '';

  if (challenge) {
    const missing: string[] = [];

    if (challenge.expectedHighPins && challenge.expectedHighPins.length > 0) {
      const pinMatched =
        effectiveChallengeHigh.length > 0 &&
        challenge.expectedHighPins.some(
          (exp) =>
            rawHighTokens.has(exp.toUpperCase()) ||
            effectiveChallengeHigh.some((hp) => hp.toUpperCase().includes(exp.toUpperCase())),
        );
      if (!pinMatched) {
        missing.push(
          uiLang === 'hinglish'
            ? `Pin ${challenge.expectedHighPins[0]} ko HIGH karo`
            : `Drive pin ${challenge.expectedHighPins[0]} HIGH`,
        );
      }
    }

    if (challenge.expectedPrintContains) {
      const needle = challenge.expectedPrintContains.toUpperCase();
      const printed = logs.some((l) => l.toUpperCase().includes(needle));
      if (!printed) {
        missing.push(
          uiLang === 'hinglish'
            ? `Serial Monitor me "${challenge.expectedPrintContains}" print karo`
            : `Print "${challenge.expectedPrintContains}" to Serial Monitor`,
        );
      }
    }

    if (challenge.requireLoop && !hasLoop) {
      missing.push(uiLang === 'hinglish' ? 'Ek `for` loop add karo' : 'Include a `for` loop');
    }

    if (challenge.requireCondition && !hasCondition) {
      missing.push(uiLang === 'hinglish' ? 'Ek `if` condition add karo' : 'Include an `if` condition');
    }

    if (missing.length === 0) {
      passedChallenge = true;
      challengeFeedback =
        uiLang === 'hinglish'
          ? `Shaandar! Challenge Pass (+${challenge.xp} XP) — ${board.shortName} pins live update ho gaye!`
          : `Awesome! Challenge Passed (+${challenge.xp} XP) — ${board.shortName} pins updated live!`;
    } else {
      challengeFeedback =
        uiLang === 'hinglish'
          ? `Abhi baaki hai: ${missing.join(' · ')}`
          : `Still needed: ${missing.join(' · ')}`;
    }
  }

  return {
    success: true,
    logs,
    highPins: timeline.length > 1 ? timeline[0].highPins : highPins,
    lowPins: timeline.length > 1 ? timeline[0].lowPins : lowPins,
    pwmValues,
    timeline: timeline.length > 1 ? timeline : undefined,
    errors: [],
    passedChallenge,
    challengeFeedback,
  };
}
