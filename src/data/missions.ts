import type { CircuitMission } from '../types/hardware';

export const BUILTIN_MISSIONS: CircuitMission[] = [
  {
    id: 'mission-esp32-transistor-motor',
    level: 1,
    xp: 180,
    difficulty: 'beginner',
    boardId: 'esp32-devkit',
    title: {
      hinglish: 'ESP32 + NPN Transistor DC Motor Driver',
      en: 'ESP32 + NPN Transistor DC Motor Driver',
      hi: 'ESP32 + NPN ट्रांजिस्टर DC मोटर ड्राइवर',
    },
    subtitle: {
      hinglish: 'BC547 Transistor aur 1kΩ Resistor use karke ESP32 se safely 5V DC motor chalana seekho.',
      en: 'Use a BC547 NPN transistor, 1kΩ base resistor, and 1N4007 flyback diode to safely drive a 5V DC motor from ESP32.',
      hi: 'BC547 ट्रांजिस्टर और रेसिस्टर से ESP32 द्वारा सुरक्षित मोटर चलाना सीखें।',
    },
    activeGpioPins: ['D13'],
    components: [
      { instanceId: 'r_base', typeId: 'resistor-1k', label: 'R1 (1kΩ Base)', x: 350, y: 120, controlValue: 0 },
      { instanceId: 'q_npn', typeId: 'transistor-npn', label: 'Q1 (BC547 NPN)', x: 515, y: 240, controlValue: 0 },
      { instanceId: 'm_dc', typeId: 'dc-motor', label: 'M1 (5V Motor)', x: 670, y: 80, controlValue: 0 },
      { instanceId: 'd_fly', typeId: 'diode', label: 'D1 (1N4007)', x: 672, y: 245, controlValue: 0 },
    ],
    targetWires: [
      { id: 'w1', from: { nodeId: 'board', pinId: 'D13' }, to: { nodeId: 'r_base', pinId: 'T1' }, color: '#0284C7' },
      { id: 'w2', from: { nodeId: 'r_base', pinId: 'T2' }, to: { nodeId: 'q_npn', pinId: 'B' }, color: '#0EA5E9' },
      { id: 'w3', from: { nodeId: 'q_npn', pinId: 'E' }, to: { nodeId: 'board', pinId: 'GND2' }, color: '#1E293B' },
      { id: 'w4', from: { nodeId: 'board', pinId: 'VIN' }, to: { nodeId: 'm_dc', pinId: 'M+' }, color: '#DC2626' },
      { id: 'w5', from: { nodeId: 'm_dc', pinId: 'M-' }, to: { nodeId: 'q_npn', pinId: 'C' }, color: '#D97706' },
      { id: 'w6', from: { nodeId: 'd_fly', pinId: 'K' }, to: { nodeId: 'm_dc', pinId: 'M+' }, color: '#7C3AED' },
      { id: 'w7', from: { nodeId: 'd_fly', pinId: 'A' }, to: { nodeId: 'm_dc', pinId: 'M-' }, color: '#7C3AED' },
    ],
    steps: [
      {
        id: 'step-1',
        title: {
          hinglish: 'GPIO D13 ko 1kΩ Resistor se jodo',
          en: 'Connect ESP32 D13 to 1kΩ Base Resistor',
          hi: 'ESP32 D13 को 1kΩ रेसिस्टर से जोड़ें',
        },
        instruction: {
          hinglish: 'ESP32 ke right header par D13 pin par click karo aur R1 (1kΩ) ke Terminal 1 se jodo.',
          en: 'Click pin D13 on the ESP32 right header and connect it to Terminal 1 of the 1kΩ resistor.',
          hi: 'ESP32 के D13 पिन को 1kΩ रेसिस्टर के टर्मिनल 1 से जोड़ें।',
        },
        whyItMatters: {
          hinglish: 'ESP32 ka GPIO pin sirf ~12-40mA current de sakta hai. 1kΩ resistor transistor ke Base current ko safe rakhta hai.',
          en: 'The 1kΩ resistor limits Base current to ~2.6mA so the ESP32 GPIO pin is never overloaded.',
          hi: '1kΩ रेसिस्टर ट्रांजिस्टर के बेस करंट को सुरक्षित सीमा में रखता है।',
        },
        from: { nodeId: 'board', pinId: 'D13' },
        to: { nodeId: 'r_base', pinId: 'T1' },
        wireColor: '#0284C7',
      },
      {
        id: 'step-2',
        title: {
          hinglish: 'Resistor ka doosra end Transistor Base (B) par lagao',
          en: 'Wire Resistor Terminal 2 to Transistor Base (B)',
          hi: 'रेसिस्टर टर्मिनल 2 को ट्रांजिस्टर Base (B) से जोड़ें',
        },
        instruction: {
          hinglish: 'R1 ke Terminal 2 ko BC547 NPN Transistor ke middle pin B (Base) se connect karo.',
          en: 'Connect R1 Terminal 2 to the center B (Base) pin of Q1 (BC547 NPN).',
          hi: 'रेसिस्टर के दूसरे सिरे को ट्रांजिस्टर के बीच वाले पिन B (Base) से जोड़ें।',
        },
        whyItMatters: {
          hinglish: 'Base pin ek trigger ki tarah kaam karta hai — jab D13 HIGH hoga, transistor ON ho jayega.',
          en: 'The Base acts as the control trigger — bringing it HIGH switches the Collector-Emitter channel ON.',
          hi: 'Base पिन स्विच ट्रिगर की तरह काम करता है।',
        },
        from: { nodeId: 'r_base', pinId: 'T2' },
        to: { nodeId: 'q_npn', pinId: 'B' },
        wireColor: '#0EA5E9',
      },
      {
        id: 'step-3',
        title: {
          hinglish: 'Transistor Emitter (E) ko GND se jodo',
          en: 'Connect Transistor Emitter (E) to GND',
          hi: 'ट्रांजिस्टर Emitter (E) को GND से जोड़ें',
        },
        instruction: {
          hinglish: 'BC547 ke E (Emit) pin ko ESP32 ke GND (right header) pin se black wire se connect karo.',
          en: 'Connect Q1 pin E (Emitter) to ESP32 GND on the right header.',
          hi: 'BC547 के E पिन को ESP32 के GND से जोड़ें।',
        },
        whyItMatters: {
          hinglish: 'Common Ground ke bina current return path complete nahi hota aur transistor switch nahi karega.',
          en: 'Emitter-to-GND establishes the common return path for both the base trigger and motor load current.',
          hi: 'कॉमन ग्राउंड के बिना करंट का रास्ता पूरा नहीं होता।',
        },
        from: { nodeId: 'q_npn', pinId: 'E' },
        to: { nodeId: 'board', pinId: 'GND2' },
        wireColor: '#1E293B',
      },
      {
        id: 'step-4',
        title: {
          hinglish: 'Motor Positive (M+) ko 5V Power se jodo',
          en: 'Power DC Motor Positive (M+) from 5V Rail',
          hi: 'DC मोटर के M+ को 5V पावर से जोड़ें',
        },
        instruction: {
          hinglish: 'ESP32 ke 5V (VIN) pin ko DC Motor ke M+ pin se red wire se connect karo.',
          en: 'Route a red power wire from ESP32 5V (VIN) to DC Motor M+.',
          hi: 'ESP32 के 5V पिन को मोटर के M+ से लाल तार द्वारा जोड़ें।',
        },
        whyItMatters: {
          hinglish: 'Motor ko seedha 5V power rail se current milta hai, GPIO pin par koi heavy load nahi padta.',
          en: 'Supplying the motor directly from the 5V rail keeps heavy motor current off the ESP32 logic chip.',
          hi: 'मोटर को सीधे 5V रेल से पावर मिलती है जिससे माइक्रोकंट्रोलर सुरक्षित रहता है।',
        },
        from: { nodeId: 'board', pinId: 'VIN' },
        to: { nodeId: 'm_dc', pinId: 'M+' },
        wireColor: '#DC2626',
      },
      {
        id: 'step-5',
        title: {
          hinglish: 'Motor Negative (M-) ko Transistor Collector (C) se jodo',
          en: 'Connect Motor Negative (M-) to Collector (C)',
          hi: 'मोटर के M- को ट्रांजिस्टर Collector (C) से जोड़ें',
        },
        instruction: {
          hinglish: 'DC Motor ke M- pin ko BC547 ke C (Col) pin se jodo.',
          en: 'Connect DC Motor pin M- to Q1 pin C (Collector).',
          hi: 'मोटर के M- पिन को ट्रांजिस्टर के C पिन से जोड़ें।',
        },
        whyItMatters: {
          hinglish: 'Is low-side switching setup me jab transistor ON hoga toh motor ka circuit GND se complete hoke ghumne lagega!',
          en: 'In low-side switching, turning Q1 ON sinks motor current from Collector to Emitter (GND), spinning the shaft.',
          hi: 'ट्रांजिस्टर चालू होते ही मोटर का सर्किट पूरा होकर मोटर घूमने लगेगी।',
        },
        from: { nodeId: 'm_dc', pinId: 'M-' },
        to: { nodeId: 'q_npn', pinId: 'C' },
        wireColor: '#D97706',
      },
      {
        id: 'step-6',
        title: {
          hinglish: 'Flyback Diode (1N4007) protection lagao',
          en: 'Add 1N4007 Flyback Diode across Motor',
          hi: 'मोटर पर 1N4007 फ्लाईबैक डायोड जोड़ें',
        },
        instruction: {
          hinglish: 'Diode ke K (Silver Band) ko M+ se aur A (Anode) ko M- se reverse direction me connect karo.',
          en: 'Connect Diode Cathode (K) to M+ and Anode (A) to M- (reverse-biased across motor terminals).',
          hi: 'डायोड के K को M+ और A को M- से जोड़ें ताकि बैक-वोल्टेज सुरक्षित रहे।',
        },
        whyItMatters: {
          hinglish: 'Jab motor achanak band hoti hai toh inductive voltage spike aata hai — yeh diode us spike ko safely absorb kar leta hai.',
          en: 'Spinning motors generate reverse inductive voltage spikes on shutdown; the flyback diode protects your transistor and ESP32.',
          hi: 'मोटर बंद होने पर बनने वाले हाई-वोल्टेज झटके से ट्रांजिस्टर की रक्षा करता है।',
        },
        from: { nodeId: 'd_fly', pinId: 'K' },
        to: { nodeId: 'm_dc', pinId: 'M+' },
        wireColor: '#7C3AED',
      },
    ],
    codeLanguage: 'Arduino C++',
    codeSnippet: `// ESP32 Transistor DC Motor Driver
const int MOTOR_BASE_PIN = 13;

void setup() {
  pinMode(MOTOR_BASE_PIN, OUTPUT);
}

void loop() {
  digitalWrite(MOTOR_BASE_PIN, HIGH); // Turn Transistor ON -> Motor Spins
  delay(2000);
  digitalWrite(MOTOR_BASE_PIN, LOW);  // Turn Transistor OFF -> Motor Stops
  delay(1500);
}`,
  },
  {
    id: 'mission-esp32-led-blink',
    level: 2,
    xp: 100,
    difficulty: 'beginner',
    boardId: 'esp32-devkit',
    title: {
      hinglish: 'ESP32 First LED + 220Ω Resistor Circuit',
      en: 'ESP32 Safe LED Blink Circuit',
      hi: 'ESP32 सुरक्षित LED ब्लिंक सर्किट',
    },
    subtitle: {
      hinglish: 'Beginner classic! Bina LED jalaye 220Ω resistor ke saath GPIO D2 par LED control karo.',
      en: 'Master basic current limiting by wiring a 220Ω resistor in series with a 5mm Red LED on GPIO D2.',
      hi: '220Ω रेसिस्टर के साथ सुरक्षित LED सर्किट बनाना सीखें।',
    },
    activeGpioPins: ['D2'],
    components: [
      { instanceId: 'r_led', typeId: 'resistor-220', label: 'R1 (220Ω)', x: 380, y: 150, controlValue: 0 },
      { instanceId: 'led1', typeId: 'led-red', label: 'D1 (Red LED)', x: 590, y: 135, controlValue: 0 },
    ],
    targetWires: [
      { id: 'w1', from: { nodeId: 'board', pinId: 'D2' }, to: { nodeId: 'r_led', pinId: 'T1' }, color: '#0284C7' },
      { id: 'w2', from: { nodeId: 'r_led', pinId: 'T2' }, to: { nodeId: 'led1', pinId: 'A' }, color: '#DC2626' },
      { id: 'w3', from: { nodeId: 'led1', pinId: 'K' }, to: { nodeId: 'board', pinId: 'GND1' }, color: '#1E293B' },
    ],
    steps: [
      {
        id: 'step-1',
        title: {
          hinglish: 'ESP32 D2 ko 220Ω Resistor se jodo',
          en: 'Connect ESP32 GPIO D2 to 220Ω Resistor',
          hi: 'ESP32 D2 को 220Ω रेसिस्टर से जोड़ें',
        },
        instruction: {
          hinglish: 'Left side par D2 pin ko R1 (220Ω) ke Terminal 1 se jodo.',
          en: 'Click pin D2 on the left header and route it to R1 Terminal 1.',
          hi: 'बाईं तरफ के D2 पिन को R1 टर्मिनल 1 से जोड़ें।',
        },
        whyItMatters: {
          hinglish: 'Resistor current ko ~6-15mA par limit karta hai taaki LED aur GPIO pin dono safe rahein.',
          en: 'Without a series resistor, an LED draws excessive current and burns out immediately.',
          hi: 'रेसिस्टर के बिना LED में अधिक करंट जाने से वह जल सकती है।',
        },
        from: { nodeId: 'board', pinId: 'D2' },
        to: { nodeId: 'r_led', pinId: 'T1' },
        wireColor: '#0284C7',
      },
      {
        id: 'step-2',
        title: {
          hinglish: 'Resistor ko LED ke Anode (+) se jodo',
          en: 'Wire Resistor Terminal 2 to LED Anode (+)',
          hi: 'रेसिस्टर को LED के Anode (+) से जोड़ें',
        },
        instruction: {
          hinglish: 'R1 Terminal 2 ko Red LED ke + (Anode) pin se connect karo.',
          en: 'Connect R1 Terminal 2 to the + (Anode) pin of the Red LED.',
          hi: 'R1 टर्मिनल 2 को लाल LED के + पिन से जोड़ें।',
        },
        whyItMatters: {
          hinglish: 'LED polarized hoti hai — positive voltage hamesha Anode (+) par aana chahiye.',
          en: 'LEDs are diodes and only illuminate when positive voltage enters the Anode (+).',
          hi: 'LED में करंट केवल Anode (+) से Cathode (-) की ओर बहता है।',
        },
        from: { nodeId: 'r_led', pinId: 'T2' },
        to: { nodeId: 'led1', pinId: 'A' },
        wireColor: '#DC2626',
      },
      {
        id: 'step-3',
        title: {
          hinglish: 'LED Cathode (-) ko GND se complete karo',
          en: 'Return LED Cathode (-) to GND',
          hi: 'LED के Cathode (-) को GND से जोड़ें',
        },
        instruction: {
          hinglish: 'Red LED ke - (Cathode) pin ko ESP32 ke GND pin se black wire se jodo.',
          en: 'Connect the LED - (Cathode) pin back to ESP32 GND.',
          hi: 'LED के - पिन को ESP32 के GND से जोड़ें।',
        },
        whyItMatters: {
          hinglish: 'GND connection ke baad closed loop ban jata hai aur simulation chalate hi LED glow karegi!',
          en: 'Connecting Cathode to Ground completes the electrical loop so current flows and lights the LED.',
          hi: 'GND जुड़ते ही सर्किट पूरा हो जाता है और LED जल उठती है।',
        },
        from: { nodeId: 'led1', pinId: 'K' },
        to: { nodeId: 'board', pinId: 'GND1' },
        wireColor: '#1E293B',
      },
    ],
    codeLanguage: 'Arduino C++',
    codeSnippet: `// ESP32 Safe LED Blink
const int LED_PIN = 2;

void setup() {
  pinMode(LED_PIN, OUTPUT);
}

void loop() {
  digitalWrite(LED_PIN, HIGH);
  delay(500);
  digitalWrite(LED_PIN, LOW);
  delay(500);
}`,
  },
  {
    id: 'mission-arduino-ultrasonic-alarm',
    level: 3,
    xp: 200,
    difficulty: 'intermediate',
    boardId: 'arduino-uno',
    title: {
      hinglish: 'Arduino Uno Ultrasonic Distance Alarm',
      en: 'Arduino Uno Ultrasonic Distance Alarm',
      hi: 'Arduino Uno अल्ट्रासोनिक दूरी अलार्म',
    },
    subtitle: {
      hinglish: 'HC-SR04 sensor se distance napo — jaise hi koi object 25cm se paas aaye, Buzzer aur Warning LED baj uthe!',
      en: 'Wire an HC-SR04 distance sensor, buzzer, and warning LED. Drag the distance slider below 25 cm to trigger the alarm.',
      hi: 'HC-SR04 सेंसर से दूरी मापें — 25cm से पास आने पर बज़र और LED अलार्म चालू हो जाएगा।',
    },
    activeGpioPins: ['D9', 'D8', 'D6'],
    components: [
      { instanceId: 'us1', typeId: 'ultrasonic', label: 'HC-SR04 Sensor', x: 375, y: 62, controlValue: 18 },
      { instanceId: 'buz1', typeId: 'buzzer', label: 'Alarm Buzzer', x: 605, y: 80, controlValue: 0 },
      { instanceId: 'r_warn', typeId: 'resistor-220', label: 'R1 (220Ω)', x: 405, y: 248, controlValue: 0 },
      { instanceId: 'led_warn', typeId: 'led-red', label: 'Alert LED', x: 610, y: 235, controlValue: 0 },
    ],
    targetWires: [
      { id: 'w1', from: { nodeId: 'board', pinId: '5V' }, to: { nodeId: 'us1', pinId: 'VCC' }, color: '#DC2626' },
      { id: 'w2', from: { nodeId: 'us1', pinId: 'GND' }, to: { nodeId: 'board', pinId: 'GND2' }, color: '#1E293B' },
      { id: 'w3', from: { nodeId: 'board', pinId: 'D9' }, to: { nodeId: 'us1', pinId: 'TRIG' }, color: '#0284C7' },
      { id: 'w4', from: { nodeId: 'board', pinId: 'D8' }, to: { nodeId: 'us1', pinId: 'ECHO' }, color: '#059669' },
      { id: 'w5', from: { nodeId: 'board', pinId: 'D6' }, to: { nodeId: 'buz1', pinId: 'SIG' }, color: '#D97706' },
      { id: 'w6', from: { nodeId: 'buz1', pinId: 'GND' }, to: { nodeId: 'board', pinId: 'GND2' }, color: '#1E293B' },
      { id: 'w7', from: { nodeId: 'board', pinId: 'D6' }, to: { nodeId: 'r_warn', pinId: 'T1' }, color: '#D97706' },
      { id: 'w8', from: { nodeId: 'r_warn', pinId: 'T2' }, to: { nodeId: 'led_warn', pinId: 'A' }, color: '#EF4444' },
      { id: 'w9', from: { nodeId: 'led_warn', pinId: 'K' }, to: { nodeId: 'board', pinId: 'GND1' }, color: '#1E293B' },
    ],
    steps: [
      {
        id: 'step-1',
        title: { hinglish: 'HC-SR04 ko 5V aur GND Power do', en: 'Power HC-SR04 with 5V and GND', hi: 'HC-SR04 को 5V पावर दें' },
        instruction: { hinglish: 'Arduino Uno ke 5V pin ko HC-SR04 ke VCC pin se red wire se connect karo.', en: 'Connect Arduino 5V to HC-SR04 VCC.', hi: 'Arduino के 5V को सेंसर के VCC से जोड़ें।' },
        whyItMatters: { hinglish: 'HC-SR04 ke ultrasonic transducers ko 5V supply chahiye accurate echo ke liye.', en: 'The HC-SR04 requires stable 5V power for clean ultrasonic pulses.', hi: 'सटीक दूरी मापने के लिए 5V पावर ज़रूरी है।' },
        from: { nodeId: 'board', pinId: '5V' },
        to: { nodeId: 'us1', pinId: 'VCC' },
        wireColor: '#DC2626',
      },
      {
        id: 'step-2',
        title: { hinglish: 'HC-SR04 GND connect karo', en: 'Ground the HC-SR04', hi: 'HC-SR04 को GND से जोड़ें' },
        instruction: { hinglish: 'HC-SR04 ke GND pin ko Arduino ke GND (right top) se jodo.', en: 'Connect HC-SR04 GND to Arduino GND.', hi: 'सेंसर के GND को Arduino के GND से जोड़ें।' },
        whyItMatters: { hinglish: 'Ground reference ke bina ECHO pulses Arduino nahi padh payega.', en: 'Shared ground keeps the ECHO digital pulse voltage reference accurate.', hi: 'सही सिग्नल रीडिंग के लिए कॉमन ग्राउंड आवश्यक है।' },
        from: { nodeId: 'us1', pinId: 'GND' },
        to: { nodeId: 'board', pinId: 'GND2' },
        wireColor: '#1E293B',
      },
      {
        id: 'step-3',
        title: { hinglish: 'TRIG pin ko D9 se jodo', en: 'Wire TRIG to Arduino D9', hi: 'TRIG पिन को D9 से जोड़ें' },
        instruction: { hinglish: 'Arduino D9~ ko HC-SR04 ke TRIG pin se connect karo.', en: 'Connect Arduino D9~ to HC-SR04 TRIG.', hi: 'Arduino D9 को TRIG से जोड़ें।' },
        whyItMatters: { hinglish: 'D9 10-microsecond pulse bhej kar sensor ko sound wave fire karne ka command deta hai.', en: 'TRIG receives a 10µs trigger pulse from D9 to emit a 40kHz sonar burst.', hi: 'TRIG पिन अल्ट्रासोनिक तरंग भेजने का संकेत देता है।' },
        from: { nodeId: 'board', pinId: 'D9' },
        to: { nodeId: 'us1', pinId: 'TRIG' },
        wireColor: '#0284C7',
      },
      {
        id: 'step-4',
        title: { hinglish: 'ECHO pin ko D8 se jodo', en: 'Wire ECHO to Arduino D8', hi: 'ECHO पिन को D8 से जोड़ें' },
        instruction: { hinglish: 'Arduino D8 ko HC-SR04 ke ECHO pin se jodo.', en: 'Connect Arduino D8 to HC-SR04 ECHO.', hi: 'Arduino D8 को ECHO से जोड़ें।' },
        whyItMatters: { hinglish: 'Echo wave wapas aane ka time measure karke Arduino exact cm distance nikalta hai.', en: 'Arduino measures ECHO pulse width to calculate distance in centimeters.', hi: 'वापस आने वाले सिग्नल के समय से दूरी की गणना होती है।' },
        from: { nodeId: 'board', pinId: 'D8' },
        to: { nodeId: 'us1', pinId: 'ECHO' },
        wireColor: '#059669',
      },
      {
        id: 'step-5',
        title: { hinglish: 'Alarm Buzzer ko D6 aur GND par lagao', en: 'Connect Alarm Buzzer to D6', hi: 'अलार्म बज़र को D6 से जोड़ें' },
        instruction: { hinglish: 'Arduino D6~ ko Buzzer ke + (SIG) pin se jodo, aur Buzzer ke - pin ko GND se.', en: 'Connect Arduino D6~ to Buzzer + and Buzzer - to GND.', hi: 'D6 को बज़र के + पिन से जोड़ें।' },
        whyItMatters: { hinglish: 'Object 25cm se paas aate hi D6 HIGH hoga aur buzzer beep karega!', en: 'When distance drops under 25 cm, D6 drives the buzzer immediately.', hi: '25cm से कम दूरी पर बज़र बजने लगेगा।' },
        from: { nodeId: 'board', pinId: 'D6' },
        to: { nodeId: 'buz1', pinId: 'SIG' },
        wireColor: '#D97706',
      },
    ],
    codeLanguage: 'Arduino C++',
    codeSnippet: `// Arduino Uno Ultrasonic Distance Alarm
const int TRIG = 9, ECHO = 8, ALARM = 6;

void setup() {
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  pinMode(ALARM, OUTPUT);
}

void loop() {
  digitalWrite(TRIG, LOW); delayMicroseconds(2);
  digitalWrite(TRIG, HIGH); delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  long cm = pulseIn(ECHO, HIGH) * 0.034 / 2;
  digitalWrite(ALARM, cm < 25 ? HIGH : LOW);
  delay(100);
}`,
  },
  {
    id: 'mission-nano-night-lamp',
    level: 4,
    xp: 220,
    difficulty: 'intermediate',
    boardId: 'arduino-nano',
    title: {
      hinglish: 'Auto Night Lamp (LDR + BC547 Transistor)',
      en: 'Auto Night Streetlight (LDR + Transistor)',
      hi: 'ऑटो नाइट लैंप (LDR + ट्रांजिस्टर)',
    },
    subtitle: {
      hinglish: 'Jaise hi shaam/andhera ho (Light < 40%), Arduino Nano + BC547 Transistor apne aap Green LED street lamp ON kar dega!',
      en: 'Combine an LDR light sensor with an Arduino Nano and BC547 transistor switch to automatically illuminate a lamp in the dark.',
      hi: 'अंधेरा होते ही LDR सेंसर और ट्रांजिस्टर अपने आप स्ट्रीट लाइट चालू कर देंगे।',
    },
    activeGpioPins: ['D4'],
    components: [
      { instanceId: 'ldr1', typeId: 'ldr', label: 'LDR Light Sensor', x: 325, y: 65, controlValue: 20 },
      { instanceId: 'r_b', typeId: 'resistor-1k', label: 'R1 (1kΩ Base)', x: 325, y: 215, controlValue: 0 },
      { instanceId: 'q1', typeId: 'transistor-npn', label: 'Q1 (BC547)', x: 495, y: 245, controlValue: 0 },
      { instanceId: 'r_l', typeId: 'resistor-220', label: 'R2 (220Ω)', x: 520, y: 90, controlValue: 0 },
      { instanceId: 'led_g', typeId: 'led-green', label: 'Street LED', x: 690, y: 80, controlValue: 0 },
    ],
    targetWires: [
      { id: 'w1', from: { nodeId: 'board', pinId: '5V' }, to: { nodeId: 'ldr1', pinId: 'VCC' }, color: '#DC2626' },
      { id: 'w2', from: { nodeId: 'ldr1', pinId: 'GND' }, to: { nodeId: 'board', pinId: 'GND1' }, color: '#1E293B' },
      { id: 'w3', from: { nodeId: 'ldr1', pinId: 'OUT' }, to: { nodeId: 'board', pinId: 'A0' }, color: '#059669' },
      { id: 'w4', from: { nodeId: 'board', pinId: 'D4' }, to: { nodeId: 'r_b', pinId: 'T1' }, color: '#0284C7' },
      { id: 'w5', from: { nodeId: 'r_b', pinId: 'T2' }, to: { nodeId: 'q1', pinId: 'B' }, color: '#0EA5E9' },
      { id: 'w6', from: { nodeId: 'q1', pinId: 'E' }, to: { nodeId: 'board', pinId: 'GND2' }, color: '#1E293B' },
      { id: 'w7', from: { nodeId: 'board', pinId: '5V' }, to: { nodeId: 'r_l', pinId: 'T1' }, color: '#DC2626' },
      { id: 'w8', from: { nodeId: 'r_l', pinId: 'T2' }, to: { nodeId: 'led_g', pinId: 'A' }, color: '#10B981' },
      { id: 'w9', from: { nodeId: 'led_g', pinId: 'K' }, to: { nodeId: 'q1', pinId: 'C' }, color: '#D97706' },
    ],
    steps: [
      {
        id: 'step-1',
        title: { hinglish: 'LDR Sensor ko 5V aur A0 se jodo', en: 'Power LDR and connect OUT to A0', hi: 'LDR सेंसर को 5V और A0 से जोड़ें' },
        instruction: { hinglish: 'Arduino Nano ke 5V pin ko LDR VCC se, aur LDR OUT ko A0 analog pin se jodo.', en: 'Connect Nano 5V to LDR VCC, and LDR OUT to analog pin A0.', hi: 'Nano के 5V को LDR VCC और OUT को A0 से जोड़ें।' },
        whyItMatters: { hinglish: 'A0 pin ambient roshni ka smooth analog level (0-1023) read karta hai.', en: 'Analog pin A0 measures continuous brightness levels from the LDR module.', hi: 'A0 पिन रोशनी की मात्रा को मापता है।' },
        from: { nodeId: 'ldr1', pinId: 'OUT' },
        to: { nodeId: 'board', pinId: 'A0' },
        wireColor: '#059669',
      },
      {
        id: 'step-2',
        title: { hinglish: 'D4 se 1kΩ Resistor aur Transistor Base jodo', en: 'Drive BC547 Base from D4 via 1kΩ', hi: 'D4 से 1kΩ द्वारा ट्रांजिस्टर बेस जोड़ें' },
        instruction: { hinglish: 'Nano D4 -> R1 (1kΩ) -> BC547 Base (B), aur Emitter (E) ko GND se connect karo.', en: 'Connect D4 to R1 T1, R1 T2 to Q1 Base (B), and Q1 Emitter (E) to GND.', hi: 'D4 को रेसिस्टर के ज़रिये BC547 के Base से जोड़ें।' },
        whyItMatters: { hinglish: 'Transistor use karne se aap baad me ek LED ki jagah poori 12V LED strip bhi chala sakte ho!', en: 'Switching through BC547 lets the same logic pin scale up to high-power LED strips.', hi: 'ट्रांजिस्टर से आप बड़ी लाइट स्ट्रिप भी सुरक्षित चला सकते हैं।' },
        from: { nodeId: 'board', pinId: 'D4' },
        to: { nodeId: 'r_b', pinId: 'T1' },
        wireColor: '#0284C7',
      },
      {
        id: 'step-3',
        title: { hinglish: 'Street LED ko 220Ω aur Collector (C) se jodo', en: 'Wire Street LED to Collector (C)', hi: 'LED को 220Ω और Collector (C) से जोड़ें' },
        instruction: { hinglish: '5V -> R2 (220Ω) -> Green LED (+) aur LED (-) ko BC547 ke Collector (C) se connect karo.', en: 'Route 5V through R2 (220Ω) into Green LED (+), then connect LED (-) to Q1 Collector (C).', hi: '5V से 220Ω और LED को ट्रांजिस्टर के C पिन से जोड़ें।' },
        whyItMatters: { hinglish: 'Simulation me LDR slider ko 40% se neeche lao aur dekho night lamp turant ON ho jayega!', en: 'Slide Ambient Light below 40% while running to see the streetlight turn ON automatically.', hi: 'सिमुलेशन में रोशनी कम करते ही लाइट अपने आप जल जाएगी।' },
        from: { nodeId: 'led_g', pinId: 'K' },
        to: { nodeId: 'q1', pinId: 'C' },
        wireColor: '#D97706',
      },
    ],
    codeLanguage: 'Arduino C++',
    codeSnippet: `// Arduino Nano Auto Night Lamp (LDR + BC547)
const int LDR_PIN = A0;
const int TRANSISTOR_PIN = 4;

void setup() {
  pinMode(TRANSISTOR_PIN, OUTPUT);
}

void loop() {
  int lightLevel = analogRead(LDR_PIN);
  digitalWrite(TRANSISTOR_PIN, lightLevel < 400 ? HIGH : LOW);
  delay(200);
}`,
  },
  {
    id: 'mission-nodemcu-relay-oled',
    level: 5,
    xp: 250,
    difficulty: 'advanced',
    boardId: 'esp8266-nodemcu',
    title: {
      hinglish: 'NodeMCU Smart Home Relay + OLED Display',
      en: 'NodeMCU Smart Home Relay & I2C OLED',
      hi: 'NodeMCU स्मार्ट होम रिले और OLED डिस्प्ले',
    },
    subtitle: {
      hinglish: 'Push Button dabao -> NodeMCU 5V Relay ko switch kare aur OLED screen par live Relay status dikhaye.',
      en: 'Wire a push button, 5V relay module, and I2C OLED screen on ESP8266 NodeMCU for smart home appliance control.',
      hi: 'पुश बटन से 5V रिले और OLED डिस्प्ले को नियंत्रित करना सीखें।',
    },
    activeGpioPins: ['D5', 'D1', 'D2'],
    components: [
      { instanceId: 'btn1', typeId: 'button', label: 'Wall Switch', x: 355, y: 248, controlValue: 1 },
      { instanceId: 'rel1', typeId: 'relay', label: '5V Smart Relay', x: 580, y: 235, controlValue: 0 },
      { instanceId: 'oled1', typeId: 'oled', label: 'Status OLED', x: 525, y: 62, controlValue: 0 },
    ],
    targetWires: [
      { id: 'w1', from: { nodeId: 'board', pinId: '3V3' }, to: { nodeId: 'oled1', pinId: 'VCC' }, color: '#DC2626' },
      { id: 'w2', from: { nodeId: 'oled1', pinId: 'GND' }, to: { nodeId: 'board', pinId: 'GND2' }, color: '#1E293B' },
      { id: 'w3', from: { nodeId: 'board', pinId: 'D1' }, to: { nodeId: 'oled1', pinId: 'SCL' }, color: '#0284C7' },
      { id: 'w4', from: { nodeId: 'board', pinId: 'D2' }, to: { nodeId: 'oled1', pinId: 'SDA' }, color: '#059669' },
      { id: 'w5', from: { nodeId: 'board', pinId: 'VIN' }, to: { nodeId: 'rel1', pinId: 'VCC' }, color: '#DC2626' },
      { id: 'w6', from: { nodeId: 'rel1', pinId: 'GND' }, to: { nodeId: 'board', pinId: 'GND2' }, color: '#1E293B' },
      { id: 'w7', from: { nodeId: 'board', pinId: 'D5' }, to: { nodeId: 'btn1', pinId: 'IN' }, color: '#D97706' },
      { id: 'w8', from: { nodeId: 'btn1', pinId: 'OUT' }, to: { nodeId: 'rel1', pinId: 'IN' }, color: '#F59E0B' },
    ],
    steps: [
      {
        id: 'step-1',
        title: { hinglish: 'OLED I2C Display jodo (3V3, GND, D1/SCL, D2/SDA)', en: 'Connect I2C OLED to D1 (SCL) & D2 (SDA)', hi: 'OLED डिस्प्ले को D1/SCL और D2/SDA से जोड़ें' },
        instruction: { hinglish: 'NodeMCU D1/SCL ko OLED SCL se aur D2/SDA ko OLED SDA se jodo, saath hi 3V3 aur GND lagao.', en: 'Wire D1 to OLED SCL, D2 to OLED SDA, plus 3V3 and GND.', hi: 'D1 को SCL और D2 को SDA से जोड़ें।' },
        whyItMatters: { hinglish: 'I2C bus par sirf 2 signal wires se poora OLED graphic display chal jata hai.', en: 'I2C lets the microcontroller drive a full 128×64 display using only two GPIO pins.', hi: 'I2C से केवल 2 तारों में पूरा डिस्प्ले चलता है।' },
        from: { nodeId: 'board', pinId: 'D1' },
        to: { nodeId: 'oled1', pinId: 'SCL' },
        wireColor: '#0284C7',
      },
      {
        id: 'step-2',
        title: { hinglish: '5V Relay Module ko Power do', en: 'Power the 5V Relay Module', hi: '5V रिले मॉड्यूल को पावर दें' },
        instruction: { hinglish: 'NodeMCU VU/5V pin ko Relay VCC se aur Relay GND ko board GND se connect karo.', en: 'Connect NodeMCU VU/5V to Relay VCC and Relay GND to board GND.', hi: 'VU/5V को रिले के VCC और GND को ग्राउंड से जोड़ें।' },
        whyItMatters: { hinglish: 'Relay ke andar ka electromagnetic coil 5V par smoothly click karta hai.', en: 'The relay electromagnet coil needs 5V to snap its mechanical contacts cleanly.', hi: 'रिले के कॉइल को काम करने के लिए 5V पावर चाहिए।' },
        from: { nodeId: 'board', pinId: 'VIN' },
        to: { nodeId: 'rel1', pinId: 'VCC' },
        wireColor: '#DC2626',
      },
      {
        id: 'step-3',
        title: { hinglish: 'Push Button ke zariye Relay IN trigger karo', en: 'Route D5 through Push Button to Relay IN', hi: 'पुश बटन के ज़रिये रिले IN को जोड़ें' },
        instruction: { hinglish: 'NodeMCU D5 -> Push Button IN, aur Push Button OUT -> Relay IN connect karo.', en: 'Connect D5 to Push Button IN, and Push Button OUT to Relay IN.', hi: 'D5 को बटन IN से और बटन OUT को रिले IN से जोड़ें।' },
        whyItMatters: { hinglish: 'Button toggle karte hi Relay click hoga aur OLED par live status dikhega!', en: 'Pressing the button triggers the relay coil and updates live status on the OLED.', hi: 'बटन दबाते ही रिले चालू होगा और OLED पर स्टेटस दिखेगा।' },
        from: { nodeId: 'btn1', pinId: 'OUT' },
        to: { nodeId: 'rel1', pinId: 'IN' },
        wireColor: '#F59E0B',
      },
    ],
    codeLanguage: 'Arduino C++',
    codeSnippet: `// NodeMCU Smart Relay + I2C OLED
#include <Wire.h>
const int RELAY_PIN = D5;

void setup() {
  Wire.begin(D2, D1); // SDA=D2, SCL=D1
  pinMode(RELAY_PIN, OUTPUT);
  digitalWrite(RELAY_PIN, HIGH);
}

void loop() {
  // Toggle via Wi-Fi or local switch
}`,
  },
  {
    id: 'mission-rpi-weather-servo',
    level: 6,
    xp: 240,
    difficulty: 'advanced',
    boardId: 'raspberry-pi-4',
    title: {
      hinglish: 'Raspberry Pi Weather Station (DHT11 + SG90 Servo)',
      en: 'Raspberry Pi Climate Gauge (DHT11 + Servo)',
      hi: 'रास्पबेरी पाई वेदर स्टेशन (DHT11 + सर्वो)',
    },
    subtitle: {
      hinglish: 'DHT11 temperature slider badhao aur dekho Raspberry Pi ka SG90 Servo arm + OLED live temperature dikhata hai.',
      en: 'Read temperature from a DHT11 sensor on Raspberry Pi GPIO4 and move an SG90 Servo dial + OLED readout in Python.',
      hi: 'DHT11 तापमान के अनुसार SG90 सर्वो और OLED स्क्रीन को लाइव कंट्रोल करें।',
    },
    activeGpioPins: ['GPIO18', 'GPIO4', 'GPIO2', 'GPIO3'],
    components: [
      { instanceId: 'dht1', typeId: 'dht11', label: 'DHT11 Temp', x: 385, y: 74, controlValue: 34 },
      { instanceId: 'srv1', typeId: 'servo', label: 'SG90 Gauge Servo', x: 605, y: 242, controlValue: 0 },
      { instanceId: 'oled_pi', typeId: 'oled', label: 'Climate OLED', x: 585, y: 70, controlValue: 0 },
    ],
    targetWires: [
      { id: 'w1', from: { nodeId: 'board', pinId: '3V3' }, to: { nodeId: 'dht1', pinId: 'VCC' }, color: '#DC2626' },
      { id: 'w2', from: { nodeId: 'dht1', pinId: 'GND' }, to: { nodeId: 'board', pinId: 'GND1' }, color: '#1E293B' },
      { id: 'w3', from: { nodeId: 'dht1', pinId: 'DATA' }, to: { nodeId: 'board', pinId: 'GPIO4' }, color: '#059669' },
      { id: 'w4', from: { nodeId: 'board', pinId: '5V' }, to: { nodeId: 'srv1', pinId: 'VCC' }, color: '#DC2626' },
      { id: 'w5', from: { nodeId: 'srv1', pinId: 'GND' }, to: { nodeId: 'board', pinId: 'GND2' }, color: '#1E293B' },
      { id: 'w6', from: { nodeId: 'board', pinId: 'GPIO18' }, to: { nodeId: 'srv1', pinId: 'PWM' }, color: '#D97706' },
      { id: 'w7', from: { nodeId: 'board', pinId: '3V3' }, to: { nodeId: 'oled_pi', pinId: 'VCC' }, color: '#DC2626' },
      { id: 'w8', from: { nodeId: 'oled_pi', pinId: 'GND' }, to: { nodeId: 'board', pinId: 'GND2' }, color: '#1E293B' },
      { id: 'w9', from: { nodeId: 'board', pinId: 'GPIO3' }, to: { nodeId: 'oled_pi', pinId: 'SCL' }, color: '#0284C7' },
      { id: 'w10', from: { nodeId: 'board', pinId: 'GPIO2' }, to: { nodeId: 'oled_pi', pinId: 'SDA' }, color: '#0EA5E9' },
    ],
    steps: [
      {
        id: 'step-1',
        title: { hinglish: 'DHT11 Sensor ko 3.3V aur GPIO4 se jodo', en: 'Connect DHT11 to 3.3V and GPIO4', hi: 'DHT11 को 3.3V और GPIO4 से जोड़ें' },
        instruction: { hinglish: 'Raspberry Pi 3V3 -> DHT11 VCC, GND -> GND, aur DHT11 DATA -> GP4 connect karo.', en: 'Wire 3V3 to DHT11 VCC, GND to GND, and DATA to GP4.', hi: '3V3 को VCC, GND को ग्राउंड और DATA को GP4 से जोड़ें।' },
        whyItMatters: { hinglish: 'Raspberry Pi ke GPIO pins 3.3V tolerant hain — sensors ko 3.3V par chalane se Pi safe rehta hai.', en: 'Raspberry Pi GPIOs are strictly 3.3V tolerant; powering DHT11 at 3.3V keeps signal levels safe.', hi: 'रास्पबेरी पाई के GPIO केवल 3.3V सुरक्षित हैं।' },
        from: { nodeId: 'dht1', pinId: 'DATA' },
        to: { nodeId: 'board', pinId: 'GPIO4' },
        wireColor: '#059669',
      },
      {
        id: 'step-2',
        title: { hinglish: 'SG90 Servo ko 5V aur Hardware PWM GP18 se jodo', en: 'Connect SG90 Servo to 5V and GP18~ PWM', hi: 'SG90 सर्वो को 5V और GP18 PWM से जोड़ें' },
        instruction: { hinglish: 'Pi 5V -> Servo VCC, Pi GND -> Servo GND, aur Pi GP18~ -> Servo PWM wire karo.', en: 'Route 5V to Servo VCC, GND to GND, and GP18~ (Hardware PWM) to Servo PWM.', hi: '5V को सर्वो VCC और GP18 को PWM से जोड़ें।' },
        whyItMatters: { hinglish: 'GPIO18 Raspberry Pi ka dedicated hardware PWM pin hai jo servo ko bina jitter ke rotate karta hai.', en: 'GPIO18 provides jitter-free hardware PWM pulses for smooth servo positioning.', hi: 'GPIO18 हार्डवेयर PWM पिन है जो सर्वो को स्थिर घुमाता है।' },
        from: { nodeId: 'board', pinId: 'GPIO18' },
        to: { nodeId: 'srv1', pinId: 'PWM' },
        wireColor: '#D97706',
      },
      {
        id: 'step-3',
        title: { hinglish: 'OLED I2C ko SDA (GP2) aur SCL (GP3) par lagao', en: 'Wire I2C OLED to SDA & SCL', hi: 'OLED को SDA और SCL से जोड़ें' },
        instruction: { hinglish: 'Pi SDA -> OLED SDA, Pi SCL -> OLED SCL, plus 3V3 aur GND connect karo.', en: 'Connect Pi SDA and SCL to the OLED along with 3V3 and GND.', hi: 'Pi के SDA, SCL, 3V3 और GND को OLED से जोड़ें।' },
        whyItMatters: { hinglish: 'Simulation me DHT11 temperature badhate hi Servo arm rotate hoga aur OLED live °C dikhayega!', en: 'Adjust the DHT11 temperature slider during simulation to drive both the servo dial and OLED readout.', hi: 'तापमान बदलने पर सर्वो और OLED दोनों लाइव अपडेट होंगे।' },
        from: { nodeId: 'board', pinId: 'GPIO3' },
        to: { nodeId: 'oled_pi', pinId: 'SCL' },
        wireColor: '#0284C7',
      },
    ],
    codeLanguage: 'MicroPython',
    codeSnippet: `# Raspberry Pi Python Climate Gauge (DHT11 + SG90 Servo)
import time, board, adafruit_dht, RPi.GPIO as GPIO

dht = adafruit_dht.DHT11(board.D4)
GPIO.setmode(GPIO.BCM)
GPIO.setup(18, GPIO.OUT)
servo = GPIO.PWM(18, 50)
servo.start(7.5)

while True:
    temp = dht.temperature
    angle = max(0, min(180, (temp - 10) * 4.5))
    servo.ChangeDutyCycle(2.5 + (angle / 18.0))
    time.sleep(1.5)`,
  },
  {
    id: 'mission-atx-front-panel',
    level: 7,
    xp: 150,
    difficulty: 'beginner',
    boardId: 'pc-atx-motherboard',
    title: {
      hinglish: 'PC ATX Motherboard Front-Panel (F_PANEL) Assembly',
      en: 'PC ATX Motherboard Front-Panel Wiring',
      hi: 'PC ATX मदरबोर्ड फ्रंट-पैनल वायरिंग',
    },
    subtitle: {
      hinglish: 'Desktop PC build karte waqt sabse confusing cheez — Motherboard ke F_PANEL pins par Power Switch, Power LED aur POST Speaker sahi lagana seekho.',
      en: 'Master desktop PC assembly by wiring the Power Button, Power LED (with polarity), and BIOS POST Speaker to the ATX F_PANEL header.',
      hi: 'कंप्यूटर मदरबोर्ड के F_PANEL पर पावर बटन, पावर LED और स्पीकर जोड़ना सीखें।',
    },
    activeGpioPins: ['PWR_LED+', 'PWR_SW+', 'SPKR+'],
    components: [
      { instanceId: 'case_pwr', typeId: 'button', label: 'Case Power Button', x: 420, y: 180, controlValue: 1 },
      { instanceId: 'r_pled', typeId: 'resistor-220', label: 'Internal 220Ω', x: 410, y: 65, controlValue: 0 },
      { instanceId: 'case_led', typeId: 'led-blue', label: 'Case Power LED', x: 620, y: 55, controlValue: 0 },
      { instanceId: 'post_spkr', typeId: 'buzzer', label: 'POST Beep Speaker', x: 615, y: 245, controlValue: 0 },
    ],
    targetWires: [
      { id: 'w1', from: { nodeId: 'board', pinId: 'PWR_LED+' }, to: { nodeId: 'r_pled', pinId: 'T1' }, color: '#0284C7' },
      { id: 'w2', from: { nodeId: 'r_pled', pinId: 'T2' }, to: { nodeId: 'case_led', pinId: 'A' }, color: '#3B82F6' },
      { id: 'w3', from: { nodeId: 'case_led', pinId: 'K' }, to: { nodeId: 'board', pinId: 'PWR_LED-' }, color: '#1E293B' },
      { id: 'w4', from: { nodeId: 'board', pinId: 'PWR_SW+' }, to: { nodeId: 'case_pwr', pinId: 'IN' }, color: '#059669' },
      { id: 'w5', from: { nodeId: 'case_pwr', pinId: 'OUT' }, to: { nodeId: 'board', pinId: 'PWR_SW-' }, color: '#1E293B' },
      { id: 'w6', from: { nodeId: 'board', pinId: 'SPKR+' }, to: { nodeId: 'post_spkr', pinId: 'SIG' }, color: '#D97706' },
      { id: 'w7', from: { nodeId: 'post_spkr', pinId: 'GND' }, to: { nodeId: 'board', pinId: 'SPKR-' }, color: '#1E293B' },
    ],
    steps: [
      {
        id: 'step-1',
        title: { hinglish: 'Power LED (+ aur -) polarity check karke lagao', en: 'Connect Power LED (+ and -) to PLED header', hi: 'पावर LED को PLED+ और PLED- से जोड़ें' },
        instruction: { hinglish: 'Motherboard PLED+ -> R1 -> Blue LED (+), aur Blue LED (-) -> PLED- connect karo.', en: 'Connect PLED+ through the limiter to Blue LED (+), and return LED (-) to PLED-.', hi: 'PLED+ को LED + और LED - को PLED- से जोड़ें।' },
        whyItMatters: { hinglish: 'Power LED polarized hoti hai — ulta lagane par PC start hoga par cabinet light nahi jalegi.', en: 'Power LEDs are polarity-sensitive; reversing + and - prevents the case light from turning on.', hi: 'LED की सही दिशा (+ और -) ज़रूरी होती है।' },
        from: { nodeId: 'board', pinId: 'PWR_LED+' },
        to: { nodeId: 'r_pled', pinId: 'T1' },
        wireColor: '#0284C7',
      },
      {
        id: 'step-2',
        title: { hinglish: 'Case Power Switch ko PWRSW+ aur PWRSW- par jodo', en: 'Wire Case Power Button to PWRSW header', hi: 'पावर बटन को PWRSW पिन से जोड़ें' },
        instruction: { hinglish: 'PWRSW+ ko Case Power Button IN se aur Button OUT ko PWRSW- se connect karo.', en: 'Connect PWRSW+ to Button IN and Button OUT to PWRSW-.', hi: 'PWRSW+ और PWRSW- को पावर बटन से जोड़ें।' },
        whyItMatters: { hinglish: 'Power switch non-polarized hota hai — button dabate hi dono pins short hoke PSU ko boot signal bhejte hain.', en: 'The power switch momentarily bridges PWRSW+ to GND, signaling the motherboard chipset to power on the ATX PSU.', hi: 'पावर बटन दबाने पर मदरबोर्ड को बूट सिग्नल मिलता है।' },
        from: { nodeId: 'board', pinId: 'PWR_SW+' },
        to: { nodeId: 'case_pwr', pinId: 'IN' },
        wireColor: '#059669',
      },
      {
        id: 'step-3',
        title: { hinglish: 'BIOS POST Beep Speaker jodo', en: 'Connect BIOS POST Speaker to SPK header', hi: 'POST बीप स्पीकर जोड़ें' },
        instruction: { hinglish: 'SPK+ ko Speaker (+) se aur SPK- ko Speaker (-) se connect karo.', en: 'Connect SPK+ to Speaker (+) and SPK- to Speaker (-).', hi: 'SPK+ को स्पीकर + और SPK- को स्पीकर - से जोड़ें।' },
        whyItMatters: { hinglish: 'PC boot hone par 1 short beep batati hai ki CPU, RAM aur GPU sab healthy hain!', en: 'A single short POST beep confirms CPU, RAM, and GPU initialized cleanly.', hi: 'एक छोटी बीप बताती है कि कंप्यूटर का हार्डवेयर सही काम कर रहा है।' },
        from: { nodeId: 'board', pinId: 'SPKR+' },
        to: { nodeId: 'post_spkr', pinId: 'SIG' },
        wireColor: '#D97706',
      },
    ],
    codeLanguage: 'BIOS / Hardware Guide',
    codeSnippet: `ATX F_PANEL Quick Reference (9-Pin Standard):
[1] PLED+ (Power LED Positive)   [2] PLED- (Power LED Negative)
[3] PWRSW+ (Power Switch)        [4] PWRSW- (Ground)
[5] HDD_LED+ (Drive Activity)    [6] HDD_LED-
[7] RESET+ (Reset Switch)        [8] RESET- (Ground)
[9] Key / No Pin                 SPK Header: +5V | NC | NC | SPK-`,
  },
  {
    id: 'mission-esp32-quadcopter-drone',
    level: 8,
    xp: 280,
    difficulty: 'advanced',
    boardId: 'esp32-devkit',
    title: {
      hinglish: 'Quadcopter Drone Propulsion (3S LiPo + 30A ESC + BLDC + Gyro)',
      en: 'Drone Propulsion & Gyro Stabilizer (3S LiPo + ESC + BLDC)',
      hi: 'ड्रोन मोटर + 3S LiPo + 30A ESC + गायरो सिस्टम',
    },
    subtitle: {
      hinglish: 'Apna drone system banao! 3S 11.1V LiPo battery ko 30A ESC aur 2200KV BLDC propeller se jodo, aur MPU6050 Gyro se balance monitor karo.',
      en: 'Wire a 3S 11.1V LiPo pack, 30A Brushless ESC, 2200KV drone motor + propeller, and MPU6050 6-axis gyro to ESP32.',
      hi: '3S LiPo बैटरी, 30A ESC, ब्रशलेस मोटर और MPU6050 गायरो से ड्रोन सेटअप बनाएँ।',
    },
    activeGpioPins: ['D15', 'D22', 'D21'],
    components: [
      { instanceId: 'bat_lipo', typeId: 'battery-lipo-3s', label: '3S LiPo 11.1V', x: 345, y: 268, controlValue: 0 },
      { instanceId: 'esc1', typeId: 'esc-30a', label: '30A Brushless ESC', x: 525, y: 245, controlValue: 75 },
      { instanceId: 'bldc1', typeId: 'bldc-motor', label: '2200KV Drone Prop', x: 690, y: 80, controlValue: 0 },
      { instanceId: 'gyro1', typeId: 'mpu6050', label: 'MPU6050 6-Axis', x: 375, y: 65, controlValue: 6 },
    ],
    targetWires: [
      { id: 'dw1', from: { nodeId: 'bat_lipo', pinId: 'POS' }, to: { nodeId: 'esc1', pinId: 'BAT+' }, color: '#DC2626' },
      { id: 'dw2', from: { nodeId: 'bat_lipo', pinId: 'NEG' }, to: { nodeId: 'esc1', pinId: 'GND' }, color: '#1E293B' },
      { id: 'dw3', from: { nodeId: 'esc1', pinId: 'GND' }, to: { nodeId: 'board', pinId: 'GND2' }, color: '#1E293B' },
      { id: 'dw4', from: { nodeId: 'board', pinId: 'D15' }, to: { nodeId: 'esc1', pinId: 'PWM' }, color: '#D97706' },
      { id: 'dw5', from: { nodeId: 'esc1', pinId: 'OUT' }, to: { nodeId: 'bldc1', pinId: 'PWR' }, color: '#0284C7' },
      { id: 'dw6', from: { nodeId: 'bldc1', pinId: 'GND' }, to: { nodeId: 'esc1', pinId: 'GND' }, color: '#1E293B' },
      { id: 'dw7', from: { nodeId: 'board', pinId: '3V3' }, to: { nodeId: 'gyro1', pinId: 'VCC' }, color: '#DC2626' },
      { id: 'dw8', from: { nodeId: 'gyro1', pinId: 'GND' }, to: { nodeId: 'board', pinId: 'GND1' }, color: '#1E293B' },
      { id: 'dw9', from: { nodeId: 'board', pinId: 'D22' }, to: { nodeId: 'gyro1', pinId: 'SCL' }, color: '#7C3AED' },
      { id: 'dw10', from: { nodeId: 'board', pinId: 'D21' }, to: { nodeId: 'gyro1', pinId: 'SDA' }, color: '#059669' },
    ],
    steps: [
      {
        id: 'drone-1',
        title: { hinglish: '3S LiPo Battery ko 30A ESC se jodo', en: 'Connect 3S LiPo 11.1V to 30A ESC', hi: '3S LiPo बैटरी को 30A ESC से जोड़ें' },
        instruction: { hinglish: '3S LiPo ke +11.1V ko ESC BAT+ se aur LiPo GND ko ESC GND se connect karo.', en: 'Connect 3S LiPo +11.1V to ESC BAT+ and GND to ESC GND.', hi: 'LiPo +11.1V को ESC BAT+ से जोड़ें।' },
        whyItMatters: { hinglish: 'Drone motors 20A+ current leti hain — LiPo seedha ESC ko power deta hai, ESP32 ko nahi.', en: 'Brushless motors draw 20A+; the 3S LiPo supplies heavy current straight into the 30A ESC.', hi: 'ड्रोन मोटर को हाई करंट सीधे LiPo से ESC द्वारा मिलता है।' },
        from: { nodeId: 'bat_lipo', pinId: 'POS' },
        to: { nodeId: 'esc1', pinId: 'BAT+' },
        wireColor: '#DC2626',
      },
      {
        id: 'drone-2',
        title: { hinglish: 'ESP32 PWM D15 ko ESC Throttle par lagao', en: 'Route ESP32 D15 PWM to ESC Throttle', hi: 'ESP32 D15 को ESC PWM से जोड़ें' },
        instruction: { hinglish: 'ESP32 D15 ko ESC PWM pin se aur ESC GND ko ESP32 GND se jodo.', en: 'Connect ESP32 D15 to ESC PWM and share Common GND.', hi: 'ESP32 D15 को ESC के PWM से जोड़ें।' },
        whyItMatters: { hinglish: '50Hz–400Hz PWM pulses ESC ko batate hain ki propeller kitni speed par ghumana hai.', en: 'PWM pulses command exact propeller RPM from 0% to 100% throttle.', hi: 'PWM सिग्नल प्रोपेलर की गति नियंत्रित करता है।' },
        from: { nodeId: 'board', pinId: 'D15' },
        to: { nodeId: 'esc1', pinId: 'PWM' },
        wireColor: '#D97706',
      },
      {
        id: 'drone-3',
        title: { hinglish: 'ESC Output ko 2200KV Drone Motor se jodo', en: 'Wire ESC Output to 2200KV BLDC Motor', hi: 'ESC को ड्रोन मोटर से जोड़ें' },
        instruction: { hinglish: 'ESC OUT ko BLDC Motor ESC+ se connect karo aur 3D Lab me spinning propeller dekho!', en: 'Connect ESC OUT to BLDC Motor ESC+ and switch to 3D Lab to watch the rotor spin!', hi: 'ESC OUT को BLDC मोटर से जोड़ें और 3D व्यू में देखें।' },
        whyItMatters: { hinglish: 'ESC DC battery power ko 3-phase brushless pulses me badalkar propeller ghumata hai.', en: 'The ESC synthesizes 3-phase commutation to spin the brushless drone rotor.', hi: 'ESC ब्रशलेस मोटर को तेज़ रफ़्तार से घुमाता है।' },
        from: { nodeId: 'esc1', pinId: 'OUT' },
        to: { nodeId: 'bldc1', pinId: 'PWR' },
        wireColor: '#0284C7',
      },
    ],
    codeLanguage: 'Arduino C++',
    codeSnippet: `// ESP32 Drone ESC Throttle & MPU6050 Stabilizer
const int ESC_PWM_PIN = 15;
int throttle = 75;

void setup() {
  pinMode(ESC_PWM_PIN, OUTPUT);
  Serial.begin(115200);
}

void loop() {
  digitalWrite(ESC_PWM_PIN, HIGH);
  Serial.println("DRONE ARMED: 75% THROTTLE");
}`,
  },
  {
    id: 'mission-rc-car-l298n',
    level: 9,
    xp: 260,
    difficulty: 'intermediate',
    boardId: 'arduino-uno',
    title: {
      hinglish: 'Remote Control (RC) Car Drive (L298N + 6V Battery + Wireless RX)',
      en: 'Remote Control (RC) Car Drive System',
      hi: 'रिमोट कंट्रोल (RC) कार ड्राइव सिस्टम',
    },
    subtitle: {
      hinglish: '4×AA 6V Battery, L298N H-Bridge Driver, TT Gear Motor Wheel aur Bluetooth RC Remote Receiver se apni RC car banao!',
      en: 'Build a wireless RC car drive train using a 4×AA 6V battery pack, L298N motor driver, TT geared wheel, and RC receiver.',
      hi: '6V बैटरी, L298N ड्राइवर, गियर मोटर और RC रिसीवर से रिमोट कंट्रोल कार बनाएँ।',
    },
    activeGpioPins: ['D9', 'D8'],
    components: [
      { instanceId: 'bat_aa', typeId: 'battery-aa-pack', label: '4xAA 6V Pack', x: 350, y: 270, controlValue: 0 },
      { instanceId: 'l298', typeId: 'l298n-driver', label: 'L298N H-Bridge', x: 525, y: 245, controlValue: 0 },
      { instanceId: 'wheel1', typeId: 'tt-gear-motor', label: 'RC Drive Wheel', x: 695, y: 92, controlValue: 0 },
      { instanceId: 'rc_rx', typeId: 'rf-receiver', label: 'Bluetooth RC RX', x: 380, y: 65, controlValue: 1 },
    ],
    targetWires: [
      { id: 'rc1', from: { nodeId: 'bat_aa', pinId: 'POS' }, to: { nodeId: 'l298', pinId: 'VCC' }, color: '#DC2626' },
      { id: 'rc2', from: { nodeId: 'bat_aa', pinId: 'NEG' }, to: { nodeId: 'l298', pinId: 'GND' }, color: '#1E293B' },
      { id: 'rc3', from: { nodeId: 'l298', pinId: 'GND' }, to: { nodeId: 'board', pinId: 'GND2' }, color: '#1E293B' },
      { id: 'rc4', from: { nodeId: 'board', pinId: 'D9' }, to: { nodeId: 'l298', pinId: 'IN1' }, color: '#0284C7' },
      { id: 'rc5', from: { nodeId: 'l298', pinId: 'OUT1' }, to: { nodeId: 'wheel1', pinId: 'M+' }, color: '#D97706' },
      { id: 'rc6', from: { nodeId: 'wheel1', pinId: 'M-' }, to: { nodeId: 'l298', pinId: 'GND' }, color: '#1E293B' },
      { id: 'rc7', from: { nodeId: 'board', pinId: '5V' }, to: { nodeId: 'rc_rx', pinId: 'VCC' }, color: '#DC2626' },
      { id: 'rc8', from: { nodeId: 'rc_rx', pinId: 'GND' }, to: { nodeId: 'board', pinId: 'GND1' }, color: '#1E293B' },
      { id: 'rc9', from: { nodeId: 'rc_rx', pinId: 'CH1' }, to: { nodeId: 'board', pinId: 'D8' }, color: '#059669' },
    ],
    steps: [
      {
        id: 'rc-s1',
        title: { hinglish: '4×AA 6V Battery ko L298N 12V/VCC se jodo', en: 'Power L298N Driver from 4×AA 6V Pack', hi: '6V बैटरी को L298N से जोड़ें' },
        instruction: { hinglish: '4×AA Pack ke +6V ko L298N 12V pin se aur GND ko common ground se connect karo.', en: 'Connect 4×AA +6V to L298N 12V and tie grounds together.', hi: 'बैटरी +6V को L298N के 12V पिन से जोड़ें।' },
        whyItMatters: { hinglish: 'Alag battery pack motors ko full torque deta hai bina Arduino ko reset kiye.', en: 'Dedicated battery power gives high wheel torque without browning out the Arduino.', hi: 'अलग बैटरी से पहियों को पूरा टॉर्क मिलता है।' },
        from: { nodeId: 'bat_aa', pinId: 'POS' },
        to: { nodeId: 'l298', pinId: 'VCC' },
        wireColor: '#DC2626',
      },
      {
        id: 'rc-s2',
        title: { hinglish: 'Arduino D9 se L298N IN1 aur RC Wheel jodo', en: 'Connect Arduino D9 to L298N IN1 & Wheel', hi: 'Arduino D9 को L298N IN1 से जोड़ें' },
        instruction: { hinglish: 'Arduino D9~ ko L298N IN1 se aur L298N OUT+ ko RC Drive Wheel M+ se connect karo.', en: 'Wire D9~ to L298N IN1 and L298N OUT+ to RC Wheel M+.', hi: 'D9 को IN1 और OUT+ को पहिये की मोटर से जोड़ें।' },
        whyItMatters: { hinglish: 'L298N ke andar H-bridge transistors hote hain jo Arduino ke 5V logic se 2A motor wheels chalate hain!', en: 'The L298N internal H-bridge amplifies Arduino 5V logic into bidirectional 2A wheel drive.', hi: 'L298N छोटे सिग्नल को हाई-पावर मोटर ड्राइव में बदलता है।' },
        from: { nodeId: 'board', pinId: 'D9' },
        to: { nodeId: 'l298', pinId: 'IN1' },
        wireColor: '#0284C7',
      },
      {
        id: 'rc-s3',
        title: { hinglish: 'Wireless RC Receiver ko D8 se connect karo', en: 'Wire Wireless RC Receiver to D8', hi: 'RC रिसीवर को D8 से जोड़ें' },
        instruction: { hinglish: 'Bluetooth RC RX ke TX/CH pin ko Arduino D8 se jodo, phir RC Drive toggle karke test karo!', en: 'Connect RC Receiver TX/CH to D8 and toggle RC Drive Signal while simulating.', hi: 'RC रिसीवर के सिग्नल पिन को D8 से जोड़ें।' },
        whyItMatters: { hinglish: 'Remote receiver command aate hi Arduino wheels ko forward/stop control karta hai.', en: 'Wireless remote signals let Arduino engage or brake the L298N drive train.', hi: 'रिमोट सिग्नल मिलते ही कार के पहिये घूमने लगते हैं।' },
        from: { nodeId: 'rc_rx', pinId: 'CH1' },
        to: { nodeId: 'board', pinId: 'D8' },
        wireColor: '#059669',
      },
    ],
    codeLanguage: 'Arduino C++',
    codeSnippet: `// Arduino RC Car (L298N + Bluetooth Receiver)
const int MOTOR_IN1 = 9;
const int RC_SIGNAL = 8;

void setup() {
  pinMode(MOTOR_IN1, OUTPUT);
  pinMode(RC_SIGNAL, INPUT);
}

void loop() {
  digitalWrite(MOTOR_IN1, HIGH); // Drive Forward
  Serial.println("RC CAR: FORWARD");
}`,
  },
  {
    id: 'mission-smart-cooling-fan',
    level: 10,
    xp: 230,
    difficulty: 'intermediate',
    boardId: 'esp32-devkit',
    title: {
      hinglish: 'Smart Auto Cooling Fan (9V Battery + TIP122 Darlington + DHT11)',
      en: 'Smart Thermal Cooling Fan (TIP122 Darlington + 9V Battery)',
      hi: 'स्मार्ट कूलिंग फैन (TIP122 ट्रांजिस्टर + 9V बैटरी)',
    },
    subtitle: {
      hinglish: 'Temperature 30°C se upar jaate hi ESP32 TIP122 Darlington power transistor ko ON karega aur 9V Cooling Fan chal padega!',
      en: 'Drive a high-airflow cooling fan from a 9V battery switched by a TIP122 Darlington transistor and DHT11 temp sensor.',
      hi: 'तापमान 30°C से ऊपर जाने पर TIP122 ट्रांजिस्टर अपने आप 9V कूलिंग फैन चला देगा।',
    },
    activeGpioPins: ['D13'],
    components: [
      { instanceId: 'dht_fan', typeId: 'dht11', label: 'DHT11 Temp', x: 350, y: 65, controlValue: 34 },
      { instanceId: 'r_tip', typeId: 'resistor-1k', label: 'R1 (1kΩ)', x: 355, y: 205, controlValue: 0 },
      { instanceId: 'q_tip', typeId: 'transistor-darlington', label: 'Q1 (TIP122)', x: 515, y: 252, controlValue: 0 },
      { instanceId: 'bat_9', typeId: 'battery-9v', label: '9V Battery', x: 690, y: 252, controlValue: 0 },
      { instanceId: 'fan1', typeId: 'cooling-fan', label: 'Cooling Fan', x: 660, y: 72, controlValue: 0 },
    ],
    targetWires: [
      { id: 'fn1', from: { nodeId: 'board', pinId: '3V3' }, to: { nodeId: 'dht_fan', pinId: 'VCC' }, color: '#DC2626' },
      { id: 'fn2', from: { nodeId: 'dht_fan', pinId: 'GND' }, to: { nodeId: 'board', pinId: 'GND1' }, color: '#1E293B' },
      { id: 'fn3', from: { nodeId: 'dht_fan', pinId: 'DATA' }, to: { nodeId: 'board', pinId: 'D4' }, color: '#059669' },
      { id: 'fn4', from: { nodeId: 'board', pinId: 'D13' }, to: { nodeId: 'r_tip', pinId: 'T1' }, color: '#0284C7' },
      { id: 'fn5', from: { nodeId: 'r_tip', pinId: 'T2' }, to: { nodeId: 'q_tip', pinId: 'B' }, color: '#0EA5E9' },
      { id: 'fn6', from: { nodeId: 'q_tip', pinId: 'E' }, to: { nodeId: 'board', pinId: 'GND2' }, color: '#1E293B' },
      { id: 'fn7', from: { nodeId: 'bat_9', pinId: 'NEG' }, to: { nodeId: 'q_tip', pinId: 'E' }, color: '#1E293B' },
      { id: 'fn8', from: { nodeId: 'bat_9', pinId: 'POS' }, to: { nodeId: 'fan1', pinId: 'POS' }, color: '#DC2626' },
      { id: 'fn9', from: { nodeId: 'fan1', pinId: 'NEG' }, to: { nodeId: 'q_tip', pinId: 'C' }, color: '#D97706' },
    ],
    steps: [
      {
        id: 'fan-1',
        title: { hinglish: 'TIP122 Darlington Base ko D13 se jodo', en: 'Connect ESP32 D13 via 1kΩ to TIP122 Base', hi: 'D13 को 1kΩ से TIP122 Base पर जोड़ें' },
        instruction: { hinglish: 'D13 -> R1 (1kΩ) -> Q1 (TIP122) Base (B), aur Emitter (E) ko common GND se jodo.', en: 'Route D13 through 1kΩ to TIP122 Base (B) and connect Emitter (E) to GND.', hi: 'D13 को 1kΩ से TIP122 के Base से जोड़ें।' },
        whyItMatters: { hinglish: 'TIP122 Darlington transistor 1000x current amplify karta hai, isliye ESP32 aasani se 9V/12V fan chala sakta hai.', en: 'A TIP122 Darlington provides 1000x current gain to switch 9V/12V cooling fans cleanly.', hi: 'TIP122 छोटे करंट से 9V/12V फैन चला सकता है।' },
        from: { nodeId: 'board', pinId: 'D13' },
        to: { nodeId: 'r_tip', pinId: 'T1' },
        wireColor: '#0284C7',
      },
      {
        id: 'fan-2',
        title: { hinglish: '9V Battery aur Cooling Fan ko Collector (C) se jodo', en: 'Wire 9V Battery & Cooling Fan to Collector', hi: '9V बैटरी और कूलिंग फैन को Collector से जोड़ें' },
        instruction: { hinglish: '9V Battery +9V -> Fan+, Fan- -> TIP122 Collector (C), aur Battery GND -> Common GND.', en: 'Connect 9V+ to Fan+, Fan- to TIP122 Collector (C), and tie 9V GND to board GND.', hi: '9V+ को Fan+ और Fan- को TIP122 Collector से जोड़ें।' },
        whyItMatters: { hinglish: 'Temperature 30°C se upar jaate hi Fan tezi se ghumega — 3D Lab me blades dekho!', en: 'When DHT11 rises above 30°C, the 9V fan spins up automatically.', hi: '30°C से ऊपर जाते ही कूलिंग फैन चालू हो जाएगा।' },
        from: { nodeId: 'bat_9', pinId: 'POS' },
        to: { nodeId: 'fan1', pinId: 'POS' },
        wireColor: '#DC2626',
      },
    ],
    codeLanguage: 'Arduino C++',
    codeSnippet: `// Smart Cooling Fan (DHT11 + TIP122 Darlington)
const int FAN_PIN = 13;

void setup() {
  pinMode(FAN_PIN, OUTPUT);
}

void loop() {
  if (temp > 30) {
    digitalWrite(FAN_PIN, HIGH);
    Serial.println("COOLING FAN ON");
  }
}`,
  },
  {
    id: 'mission-esp32s3-ai-smart-door',
    level: 10,
    xp: 260,
    difficulty: 'intermediate',
    category: 'ai',
    boardId: 'esp32-s3-ai',
    title: {
      hinglish: 'ESP32-S3 AI Smart Door + 16×2 LCD Display',
      en: 'ESP32-S3 AI Vision Smart Door & LCD',
      hi: 'ESP32-S3 AI स्मार्ट डोर और 16×2 LCD',
    },
    subtitle: {
      hinglish: 'ESP32-S3 AI board + PIR Motion Sensor + 5V Relay + Lamp Bulb + 16×2 LCD — koi aate hi light aur door lock automatic ON!',
      en: 'Build an AI-ready smart entrance using ESP32-S3, PIR motion detection, 5V relay, lamp bulb, and live 16×2 I2C LCD.',
    },
    activeGpioPins: ['D13', 'D6'],
    components: [
      { instanceId: 'pir_ai', typeId: 'pir-sensor', label: 'PIR Motion', x: 350, y: 65, controlValue: 1 },
      { instanceId: 'lcd_ai', typeId: 'lcd-16x2', label: '16×2 I2C LCD', x: 540, y: 58, controlValue: 0 },
      { instanceId: 'rel_ai', typeId: 'relay', label: '5V Relay', x: 360, y: 235, controlValue: 0 },
      { instanceId: 'bulb_ai', typeId: 'ac-bulb', label: 'Entry Lamp', x: 585, y: 230, controlValue: 0 },
    ],
    targetWires: [
      { id: 'ai1', from: { nodeId: 'board', pinId: 'VIN' }, to: { nodeId: 'pir_ai', pinId: 'VCC' }, color: '#DC2626' },
      { id: 'ai2', from: { nodeId: 'pir_ai', pinId: 'GND' }, to: { nodeId: 'board', pinId: 'GND1' }, color: '#1E293B' },
      { id: 'ai3', from: { nodeId: 'pir_ai', pinId: 'OUT' }, to: { nodeId: 'board', pinId: 'D7' }, color: '#059669' },
      { id: 'ai4', from: { nodeId: 'board', pinId: 'VIN' }, to: { nodeId: 'lcd_ai', pinId: 'VCC' }, color: '#DC2626' },
      { id: 'ai5', from: { nodeId: 'lcd_ai', pinId: 'GND' }, to: { nodeId: 'board', pinId: 'GND2' }, color: '#1E293B' },
      { id: 'ai6', from: { nodeId: 'board', pinId: 'D8' }, to: { nodeId: 'lcd_ai', pinId: 'SDA' }, color: '#0284C7' },
      { id: 'ai7', from: { nodeId: 'board', pinId: 'D9' }, to: { nodeId: 'lcd_ai', pinId: 'SCL' }, color: '#7C3AED' },
      { id: 'ai8', from: { nodeId: 'board', pinId: 'VIN' }, to: { nodeId: 'rel_ai', pinId: 'VCC' }, color: '#DC2626' },
      { id: 'ai9', from: { nodeId: 'rel_ai', pinId: 'GND' }, to: { nodeId: 'board', pinId: 'GND2' }, color: '#1E293B' },
      { id: 'ai10', from: { nodeId: 'board', pinId: 'D6' }, to: { nodeId: 'rel_ai', pinId: 'IN' }, color: '#D97706' },
      { id: 'ai11', from: { nodeId: 'board', pinId: 'D13' }, to: { nodeId: 'bulb_ai', pinId: 'L' }, color: '#F59E0B' },
      { id: 'ai12', from: { nodeId: 'bulb_ai', pinId: 'N' }, to: { nodeId: 'board', pinId: 'GND2' }, color: '#1E293B' },
    ],
    steps: [
      {
        id: 'ai-step-1',
        title: { hinglish: 'PIR Motion Sensor ko ESP32-S3 se jodo', en: 'Connect PIR Motion Sensor to ESP32-S3' },
        instruction: { hinglish: 'PIR VCC -> 5V, GND -> GND, aur OUT -> IO7 pin par lagao.', en: 'Wire PIR VCC to 5V, GND to GND, and OUT signal to IO7.' },
        whyItMatters: { hinglish: 'PIR sensor insaan ke aate hi ESP32-S3 AI core ko wake-up signal bhejta hai.', en: 'PIR wakes up the ESP32-S3 AI vision pipeline only when motion appears, saving power.' },
        from: { nodeId: 'pir_ai', pinId: 'OUT' },
        to: { nodeId: 'board', pinId: 'D7' },
        wireColor: '#059669',
      },
      {
        id: 'ai-step-2',
        title: { hinglish: '16×2 LCD I2C Display wire karo (SDA/SCL)', en: 'Wire 16×2 I2C LCD Display' },
        instruction: { hinglish: 'LCD SDA -> IO8 aur SCL -> IO9 par jodo taaki live status dikhe.', en: 'Connect LCD SDA to IO8 and SCL to IO9 for live status readout.' },
        whyItMatters: { hinglish: 'I2C bus sirf 2 wires me puri 16×2 screen drive kar leta hai!', en: 'I2C drives all 32 LCD characters over just two wires.' },
        from: { nodeId: 'board', pinId: 'D8' },
        to: { nodeId: 'lcd_ai', pinId: 'SDA' },
        wireColor: '#0284C7',
      },
      {
        id: 'ai-step-3',
        title: { hinglish: 'Relay aur Smart Entry Lamp jodo', en: 'Connect Relay & Entry Lamp Bulb' },
        instruction: { hinglish: 'IO6 -> Relay IN aur IO13 -> Entry Lamp L/+ par lagakar test karo.', en: 'Connect IO6 to Relay IN and IO13 to the Lamp live terminal.' },
        whyItMatters: { hinglish: 'Relay ESP32 ke 3.3V logic ko high-power smart home lights se safely isolate karta hai.', en: 'The relay isolates the 3.3V ESP32-S3 from heavy home lighting loads.' },
        from: { nodeId: 'board', pinId: 'D6' },
        to: { nodeId: 'rel_ai', pinId: 'IN' },
        wireColor: '#D97706',
      },
    ],
    codeLanguage: 'Arduino C++',
    codeSnippet: `// ESP32-S3 AI Smart Door + 16x2 LCD
const int RELAY_PIN = 6;
const int LAMP_PIN = 13;

void setup() {
  pinMode(RELAY_PIN, OUTPUT);
  pinMode(LAMP_PIN, OUTPUT);
  digitalWrite(RELAY_PIN, HIGH);
  digitalWrite(LAMP_PIN, HIGH);
  Serial.println("AI FACE VERIFIED -> DOOR UNLOCKED");
}`,
  },
  {
    id: 'mission-esp32cam-security',
    level: 11,
    xp: 240,
    difficulty: 'beginner',
    category: 'ai',
    boardId: 'esp32-cam',
    title: {
      hinglish: 'ESP32-CAM Wi-Fi Security Camera & Alarm',
      en: 'ESP32-CAM Wi-Fi Security Alert System',
      hi: 'ESP32-CAM वाई-फाई सिक्योरिटी कैमरा अलार्म',
    },
    subtitle: {
      hinglish: 'Motion detect hote hi ESP32-CAM ka Flash ON karo, photo click karo aur Piezo Buzzer alarm bajao!',
      en: 'Trigger the ESP32-CAM flash LED, status indicator, and piezo buzzer alarm the moment PIR motion is detected.',
    },
    activeGpioPins: ['D4', 'D2'],
    components: [
      { instanceId: 'pir_cam', typeId: 'pir-sensor', label: 'PIR Intruder', x: 355, y: 78, controlValue: 1 },
      { instanceId: 'buz_cam', typeId: 'buzzer', label: 'Alert Buzzer', x: 560, y: 80, controlValue: 0 },
      { instanceId: 'r_cam', typeId: 'resistor-220', label: '220Ω Res', x: 385, y: 238, controlValue: 0 },
      { instanceId: 'led_cam', typeId: 'led-blue', label: 'Wi-Fi Stream LED', x: 570, y: 222, controlValue: 0 },
    ],
    targetWires: [
      { id: 'cm1', from: { nodeId: 'board', pinId: '5V' }, to: { nodeId: 'pir_cam', pinId: 'VCC' }, color: '#DC2626' },
      { id: 'cm2', from: { nodeId: 'pir_cam', pinId: 'GND' }, to: { nodeId: 'board', pinId: 'GND1' }, color: '#1E293B' },
      { id: 'cm3', from: { nodeId: 'pir_cam', pinId: 'OUT' }, to: { nodeId: 'board', pinId: 'D14' }, color: '#059669' },
      { id: 'cm4', from: { nodeId: 'board', pinId: 'D2' }, to: { nodeId: 'buz_cam', pinId: 'SIG' }, color: '#D97706' },
      { id: 'cm5', from: { nodeId: 'buz_cam', pinId: 'GND' }, to: { nodeId: 'board', pinId: 'GND2' }, color: '#1E293B' },
      { id: 'cm6', from: { nodeId: 'board', pinId: 'D4' }, to: { nodeId: 'r_cam', pinId: 'T1' }, color: '#0284C7' },
      { id: 'cm7', from: { nodeId: 'r_cam', pinId: 'T2' }, to: { nodeId: 'led_cam', pinId: 'A' }, color: '#0EA5E9' },
      { id: 'cm8', from: { nodeId: 'led_cam', pinId: 'K' }, to: { nodeId: 'board', pinId: 'GND2' }, color: '#1E293B' },
    ],
    steps: [
      {
        id: 'cam-s1',
        title: { hinglish: 'PIR Intruder Sensor ko IO14 par lagao', en: 'Connect PIR Sensor OUT to IO14' },
        instruction: { hinglish: 'PIR OUT pin ko ESP32-CAM ke IO14 se jodo.', en: 'Wire PIR OUT to ESP32-CAM IO14.' },
        whyItMatters: { hinglish: 'Motion milte hi camera snapshot lekar phone par alert bhejta hai.', en: 'Motion wakes the camera to capture a JPEG frame immediately.' },
        from: { nodeId: 'pir_cam', pinId: 'OUT' },
        to: { nodeId: 'board', pinId: 'D14' },
        wireColor: '#059669',
      },
      {
        id: 'cam-s2',
        title: { hinglish: 'Buzzer Alarm ko IO2 par connect karo', en: 'Wire Alert Buzzer to IO2' },
        instruction: { hinglish: 'ESP32-CAM IO2 -> Buzzer (+) aur Buzzer (-) -> GND.', en: 'Connect IO2 to Buzzer (+) and return (-) to GND.' },
        whyItMatters: { hinglish: 'Simulation chalate hi real audio beep sunai degi!', en: 'Triggers live audio beep feedback inside the simulator!' },
        from: { nodeId: 'board', pinId: 'D2' },
        to: { nodeId: 'buz_cam', pinId: 'SIG' },
        wireColor: '#D97706',
      },
    ],
    codeLanguage: 'Arduino C++',
    codeSnippet: `// ESP32-CAM Motion Capture & Flash Alert
void setup() {
  pinMode(4, OUTPUT); // Flash LED
  pinMode(2, OUTPUT); // Buzzer
  digitalWrite(4, HIGH);
  digitalWrite(2, HIGH);
  Serial.println("ESP32-CAM PHOTO CAPTURED!");
}`,
  },
  {
    id: 'mission-breadboard-7seg',
    level: 12,
    xp: 210,
    difficulty: 'beginner',
    category: 'beginner',
    boardId: 'arduino-uno',
    title: {
      hinglish: 'Breadboard Bus + 7-Segment Digital Counter',
      en: 'Breadboard Power Bus & 7-Segment Counter',
      hi: 'ब्रेडबोर्ड बस और 7-सेगमेंट डिजिटल काउंटर',
    },
    subtitle: {
      hinglish: 'Asli Breadboard 5-Pin Bus Strip use karke ek 5V pin se 7-Segment Digit aur LED ek saath chalana seekho!',
      en: 'Learn real breadboard rail distribution — split one 5V pin across a 7-segment display and status LED.',
    },
    activeGpioPins: ['D13'],
    components: [
      { instanceId: 'bus_1', typeId: 'breadboard-rail', label: '5V Bus Strip', x: 360, y: 90, controlValue: 0 },
      { instanceId: 'seg_1', typeId: 'seven-segment', label: '7-Seg Counter', x: 580, y: 74, controlValue: 7 },
      { instanceId: 'r_bb', typeId: 'resistor-220', label: '220Ω Safe', x: 375, y: 245, controlValue: 0 },
      { instanceId: 'led_bb', typeId: 'led-green', label: 'Power LED', x: 580, y: 230, controlValue: 0 },
    ],
    targetWires: [
      { id: 'bb1', from: { nodeId: 'board', pinId: 'D13' }, to: { nodeId: 'bus_1', pinId: 'P1' }, color: '#DC2626' },
      { id: 'bb2', from: { nodeId: 'bus_1', pinId: 'P2' }, to: { nodeId: 'seg_1', pinId: 'VCC' }, color: '#EA580C' },
      { id: 'bb3', from: { nodeId: 'seg_1', pinId: 'GND' }, to: { nodeId: 'board', pinId: 'GND2' }, color: '#1E293B' },
      { id: 'bb4', from: { nodeId: 'bus_1', pinId: 'P4' }, to: { nodeId: 'r_bb', pinId: 'T1' }, color: '#16A34A' },
      { id: 'bb5', from: { nodeId: 'r_bb', pinId: 'T2' }, to: { nodeId: 'led_bb', pinId: 'A' }, color: '#16A34A' },
      { id: 'bb6', from: { nodeId: 'led_bb', pinId: 'K' }, to: { nodeId: 'board', pinId: 'GND2' }, color: '#1E293B' },
    ],
    steps: [
      {
        id: 'bb-s1',
        title: { hinglish: 'Arduino D13 ko Breadboard Bus Pin 1 me daalo', en: 'Feed Arduino D13 into Breadboard Bus Pin 1' },
        instruction: { hinglish: 'D13 se ek wire Bus Strip ke hole 1 me lagao — ab saare 5 holes live ho gaye!', en: 'Connect D13 to Bus Strip Pin 1 — all 5 holes share the signal!' },
        whyItMatters: { hinglish: 'Asli breadboard me 5 holes andar se copper patti se jude hote hain.', en: 'Real breadboard rows internally connect 5 tie-points with one copper clip.' },
        from: { nodeId: 'board', pinId: 'D13' },
        to: { nodeId: 'bus_1', pinId: 'P1' },
        wireColor: '#DC2626',
      },
      {
        id: 'bb-s2',
        title: { hinglish: 'Bus Strip se 7-Segment aur LED dono power karo', en: 'Power Both 7-Segment & LED from the Bus' },
        instruction: { hinglish: 'Bus Pin 2 -> 7-Segment IN, aur Bus Pin 4 -> 220Ω -> Green LED!', en: 'Tap Pin 2 to the 7-Segment display and Pin 4 via 220Ω to the LED.' },
        whyItMatters: { hinglish: 'Neeche Live Slider se digit 0–9 badal kar real-time test kar sakte ho.', en: 'Drag the live slider below the canvas to change digits 0–9 live!' },
        from: { nodeId: 'bus_1', pinId: 'P2' },
        to: { nodeId: 'seg_1', pinId: 'VCC' },
        wireColor: '#EA580C',
      },
    ],
    codeLanguage: 'Arduino C++',
    codeSnippet: `// Breadboard Bus + 7-Segment Counter
void setup() {
  pinMode(13, OUTPUT);
  digitalWrite(13, HIGH);
  Serial.println("COUNTER ACTIVE: DIGIT 7");
}`,
  },
  {
    id: 'mission-esp32c6-ir-lamp',
    level: 13,
    xp: 250,
    difficulty: 'intermediate',
    category: 'smarthome',
    boardId: 'esp32-c6-matter',
    title: {
      hinglish: 'ESP32-C6 Wi-Fi 6 + IR Remote Smart Room Lamp',
      en: 'ESP32-C6 Matter + IR Remote Smart Lamp',
      hi: 'ESP32-C6 वाई-फाई 6 और IR रिमोट स्मार्ट लैंप',
    },
    subtitle: {
      hinglish: 'TV remote ya Wi-Fi 6 / Matter se ghar ka bulb control karo — ESP32-C6 + IR Receiver + 5V Relay + Lamp Bulb.',
      en: 'Control a room lamp with both an IR remote receiver and Wi-Fi 6 / Matter on the next-gen ESP32-C6.',
    },
    activeGpioPins: ['D13'],
    components: [
      { instanceId: 'ir_c6', typeId: 'ir-remote', label: 'IR Receiver', x: 355, y: 78, controlValue: 1 },
      { instanceId: 'rel_c6', typeId: 'relay', label: '5V Relay', x: 365, y: 236, controlValue: 0 },
      { instanceId: 'bulb_c6', typeId: 'ac-bulb', label: 'Smart Room Bulb', x: 585, y: 150, controlValue: 0 },
    ],
    targetWires: [
      { id: 'ir1', from: { nodeId: 'board', pinId: '3V3' }, to: { nodeId: 'ir_c6', pinId: 'VCC' }, color: '#DC2626' },
      { id: 'ir2', from: { nodeId: 'ir_c6', pinId: 'GND' }, to: { nodeId: 'board', pinId: 'GND1' }, color: '#1E293B' },
      { id: 'ir3', from: { nodeId: 'ir_c6', pinId: 'OUT' }, to: { nodeId: 'board', pinId: 'D0' }, color: '#059669' },
      { id: 'ir4', from: { nodeId: 'board', pinId: '5V' }, to: { nodeId: 'rel_c6', pinId: 'VCC' }, color: '#DC2626' },
      { id: 'ir5', from: { nodeId: 'rel_c6', pinId: 'GND' }, to: { nodeId: 'board', pinId: 'GND2' }, color: '#1E293B' },
      { id: 'ir6', from: { nodeId: 'board', pinId: 'D13' }, to: { nodeId: 'rel_c6', pinId: 'IN' }, color: '#D97706' },
      { id: 'ir7', from: { nodeId: 'board', pinId: 'D13' }, to: { nodeId: 'bulb_c6', pinId: 'L' }, color: '#F59E0B' },
      { id: 'ir8', from: { nodeId: 'bulb_c6', pinId: 'N' }, to: { nodeId: 'board', pinId: 'GND2' }, color: '#1E293B' },
    ],
    steps: [
      {
        id: 'ir-s1',
        title: { hinglish: 'IR Remote Receiver ko IO0 par connect karo', en: 'Connect IR Receiver OUT to IO0' },
        instruction: { hinglish: 'IR Receiver OUT -> IO0, VCC -> 3V3, aur GND -> GND.', en: 'Wire IR Receiver OUT to IO0, VCC to 3V3, and GND to GND.' },
        whyItMatters: { hinglish: '38kHz TSOP receiver TV remote ke invisible infrared pulses decode karta hai.', en: 'Decodes 38kHz infrared signals from any standard TV remote.' },
        from: { nodeId: 'ir_c6', pinId: 'OUT' },
        to: { nodeId: 'board', pinId: 'D0' },
        wireColor: '#059669',
      },
      {
        id: 'ir-s2',
        title: { hinglish: 'Relay aur Smart Bulb ko IO13 se jodo', en: 'Wire Relay & Smart Bulb to IO13' },
        instruction: { hinglish: 'IO13 se Relay IN aur Smart Bulb L/+ connect karke Simulation chalao!', en: 'Connect IO13 to Relay IN and Smart Bulb L/+ then run simulation.' },
        whyItMatters: { hinglish: 'Ek button dabate hi bulb ON/OFF hota hai — 3D Lab me warm glow dekho!', en: 'Switches the glowing room bulb live in both 2D & 3D.' },
        from: { nodeId: 'board', pinId: 'D13' },
        to: { nodeId: 'rel_c6', pinId: 'IN' },
        wireColor: '#D97706',
      },
    ],
    codeLanguage: 'Arduino C++',
    codeSnippet: `// ESP32-C6 Wi-Fi 6 + IR Remote Smart Lamp
void setup() {
  pinMode(13, OUTPUT);
  digitalWrite(13, HIGH);
  Serial.println("IR REMOTE -> LAMP ON");
}`,
  },
  {
    id: 'mission-esp32c3-first-led',
    level: 1,
    xp: 120,
    difficulty: 'beginner',
    masteryTier: 'super-beginner',
    hardwareSkill: '220Ω Resistor + LED Safety',
    codingSkill: 'C++ digitalWrite(HIGH)',
    category: 'beginner',
    boardId: 'esp32-c3-mini',
    title: {
      hinglish: 'Level 01: ESP32-C3 Pehla LED Blink (Zero Se Start)',
      en: 'Level 01: ESP32-C3 First LED & 220Ω Safety',
      hi: 'लेवल 01: ESP32-C3 पहला LED ब्लिंक सर्किट',
    },
    subtitle: {
      hinglish: 'Bilkul zero se shuru karo! Sirf 3 wires jodkar 220Ω Resistor se LED ko safely jalana aur pehla C++ code chalana seekho.',
      en: 'Start from absolute zero — wire 3 jumpers with a 220Ω safety resistor and blink your first LED on ESP32-C3 RISC-V.',
    },
    activeGpioPins: ['D2'],
    components: [
      { instanceId: 'r_c3', typeId: 'resistor-220', label: 'R1 (220Ω Safe)', x: 355, y: 128, controlValue: 0 },
      { instanceId: 'led_c3', typeId: 'led-green', label: 'LED1 (Green)', x: 545, y: 112, controlValue: 0 },
    ],
    targetWires: [
      { id: 'c3w1', from: { nodeId: 'board', pinId: 'D2' }, to: { nodeId: 'r_c3', pinId: 'T1' }, color: '#38BDF8' },
      { id: 'c3w2', from: { nodeId: 'r_c3', pinId: 'T2' }, to: { nodeId: 'led_c3', pinId: 'A' }, color: '#10B981' },
      { id: 'c3w3', from: { nodeId: 'led_c3', pinId: 'K' }, to: { nodeId: 'board', pinId: 'GND2' }, color: '#475569' },
    ],
    steps: [
      {
        id: 'c3-s1',
        title: { hinglish: 'IO2 Pin ko 220Ω Resistor se jodo', en: 'Connect IO2 to 220Ω Resistor' },
        instruction: { hinglish: 'ESP32-C3 ke IO2 pin ko R1 (220Ω) ke Terminal 1 se jodo.', en: 'Wire ESP32-C3 IO2 to R1 Terminal 1.' },
        whyItMatters: { hinglish: '220Ω resistor current ko limit karta hai taaki LED aur ESP32 dono safe rahein!', en: 'The 220Ω resistor limits LED current so neither the LED nor the GPIO pin burns out.' },
        from: { nodeId: 'board', pinId: 'D2' },
        to: { nodeId: 'r_c3', pinId: 'T1' },
        wireColor: '#38BDF8',
      },
      {
        id: 'c3-s2',
        title: { hinglish: 'Resistor ko LED Anode (+) se jodo', en: 'Connect Resistor to LED Anode (+)' },
        instruction: { hinglish: 'R1 Terminal 2 ko Green LED ke + (Anode) pin se jodo.', en: 'Wire R1 Terminal 2 to LED Anode (+).' },
        whyItMatters: { hinglish: 'LED me current sirf + (Anode) se - (Cathode) ki taraf behta hai.', en: 'LEDs are polarized diodes — current flows from Anode (+) to Cathode (-).' },
        from: { nodeId: 'r_c3', pinId: 'T2' },
        to: { nodeId: 'led_c3', pinId: 'A' },
        wireColor: '#10B981',
      },
      {
        id: 'c3-s3',
        title: { hinglish: 'LED Cathode (-) ko GND par complete karo', en: 'Return LED Cathode (-) to GND' },
        instruction: { hinglish: 'LED ke - (K) pin ko ESP32-C3 ke GND se jodo aur Simulation chalao!', en: 'Connect LED Cathode (-) to GND and run the simulation!' },
        whyItMatters: { hinglish: 'GND return wire judte hi circuit loop complete hota hai aur LED chamak uthti hai!', en: 'Closing the return loop to GND lets current flow and illuminates the LED.' },
        from: { nodeId: 'led_c3', pinId: 'K' },
        to: { nodeId: 'board', pinId: 'GND2' },
        wireColor: '#475569',
      },
    ],
    codeLanguage: 'Arduino C++',
    codeSnippet: `// Level 01: ESP32-C3 First Blink
void setup() {
  pinMode(2, OUTPUT);
}
void loop() {
  digitalWrite(2, HIGH);
  Serial.println("ESP32-C3 LED ON!");
  delay(600);
  digitalWrite(2, LOW);
  delay(600);
}`,
  },
  {
    id: 'mission-pico2w-micropython-led',
    level: 2,
    xp: 150,
    difficulty: 'beginner',
    masteryTier: 'super-beginner',
    hardwareSkill: 'Tactile Button + 220Ω LED',
    codingSkill: 'MicroPython Pin.OUT',
    category: 'beginner',
    boardId: 'raspberry-pi-pico',
    title: {
      hinglish: 'Level 02: Raspberry Pi Pico 2 W MicroPython Button & LED',
      en: 'Level 02: Raspberry Pi Pico 2 W MicroPython LED & Button',
      hi: 'लेवल 02: Raspberry Pi Pico 2 W माइक्रोपायथन LED और बटन',
    },
    subtitle: {
      hinglish: 'Latest RP2350 Pico 2 W par Push Button aur 220Ω LED wire karo aur sabse aasaan MicroPython code chalao!',
      en: 'Wire a tactile push button and 220Ω LED on the latest Raspberry Pi Pico 2 W (RP2350) and run beginner MicroPython.',
    },
    activeGpioPins: ['GP15'],
    components: [
      { instanceId: 'btn_pico', typeId: 'button', label: 'Start Button', x: 345, y: 80, controlValue: 1 },
      { instanceId: 'r_pico', typeId: 'resistor-220', label: 'R1 (220Ω)', x: 350, y: 225, controlValue: 0 },
      { instanceId: 'led_pico', typeId: 'led-blue', label: 'Wi-Fi Blue LED', x: 550, y: 205, controlValue: 0 },
    ],
    targetWires: [
      { id: 'pk1', from: { nodeId: 'board', pinId: '3V3' }, to: { nodeId: 'btn_pico', pinId: 'P1' }, color: '#DC2626' },
      { id: 'pk2', from: { nodeId: 'btn_pico', pinId: 'P2' }, to: { nodeId: 'board', pinId: 'GP2' }, color: '#F59E0B' },
      { id: 'pk3', from: { nodeId: 'board', pinId: 'GP15' }, to: { nodeId: 'r_pico', pinId: 'T1' }, color: '#38BDF8' },
      { id: 'pk4', from: { nodeId: 'r_pico', pinId: 'T2' }, to: { nodeId: 'led_pico', pinId: 'A' }, color: '#0EA5E9' },
      { id: 'pk5', from: { nodeId: 'led_pico', pinId: 'K' }, to: { nodeId: 'board', pinId: 'GND2' }, color: '#475569' },
    ],
    steps: [
      {
        id: 'pk-s1',
        title: { hinglish: 'Push Button ko 3V3 aur GP2 se jodo', en: 'Wire Push Button between 3V3 and GP2' },
        instruction: { hinglish: 'Pico 2 W 3V3 -> Button P1 aur Button P2 -> GP2 pin par connect karo.', en: 'Connect 3V3 to Button P1 and Button P2 to GP2.' },
        whyItMatters: { hinglish: 'Button dabate hi GP2 par 3.3V HIGH signal jata hai jise Python padh sakta hai.', en: 'Pressing the button feeds a 3.3V HIGH digital input signal into GP2.' },
        from: { nodeId: 'btn_pico', pinId: 'P2' },
        to: { nodeId: 'board', pinId: 'GP2' },
        wireColor: '#F59E0B',
      },
      {
        id: 'pk-s2',
        title: { hinglish: 'GP15 -> 220Ω Resistor -> Blue LED -> GND', en: 'Wire GP15 -> 220Ω -> Blue LED -> GND' },
        instruction: { hinglish: 'GP15 ko 220Ω resistor se hote hue Blue LED (+) aur (-) ko GND par jodo.', en: 'Route GP15 through R1 (220Ω) to Blue LED Anode (+) and return Cathode (-) to GND.' },
        whyItMatters: { hinglish: 'MicroPython me sirf 2 lines likh kar GP15 LED control ho jati hai!', en: 'MicroPython controls GP15 cleanly in just two lines of readable code.' },
        from: { nodeId: 'board', pinId: 'GP15' },
        to: { nodeId: 'r_pico', pinId: 'T1' },
        wireColor: '#38BDF8',
      },
    ],
    codeLanguage: 'MicroPython',
    codeSnippet: `# Level 02: Raspberry Pi Pico 2 W (RP2350)
from machine import Pin
import time

led = Pin(15, Pin.OUT)
led.value(1)
print("PICO 2 W LED ON!")`,
  },
  {
    id: 'mission-esp32-pnp-transistor-led',
    level: 6,
    xp: 220,
    difficulty: 'intermediate',
    masteryTier: 'builder',
    hardwareSkill: 'BC557 PNP High-Side Transistor',
    codingSkill: 'C++ Active-LOW Control',
    category: 'beginner',
    boardId: 'esp32-devkit',
    title: {
      hinglish: 'Level 06: ESP32 + PNP Transistor (BC557) High-Side Switch',
      en: 'Level 06: ESP32 + BC557 PNP High-Side Transistor',
      hi: 'लेवल 06: ESP32 + BC557 PNP हाई-साइड ट्रांजिस्टर स्विच',
    },
    subtitle: {
      hinglish: 'NPN ke baad PNP Transistor (BC557) seekho! Dekho kaise Base LOW (0V) hone par PNP high-side power switch ON karta hai.',
      en: 'Master the difference between NPN and PNP transistors — drive a high-side BC557 PNP switch from ESP32 USB-C.',
    },
    activeGpioPins: [],
    components: [
      { instanceId: 'q_pnp1', typeId: 'transistor-pnp', label: 'Q1 (BC557 PNP)', x: 375, y: 90, controlValue: 0 },
      { instanceId: 'r_pnp1', typeId: 'resistor-220', label: 'R1 (220Ω Load)', x: 550, y: 125, controlValue: 0 },
      { instanceId: 'led_pnp1', typeId: 'led-green', label: 'Power LED', x: 565, y: 230, controlValue: 0 },
    ],
    targetWires: [
      { id: 'pnp1', from: { nodeId: 'board', pinId: 'VIN' }, to: { nodeId: 'q_pnp1', pinId: 'E' }, color: '#DC2626' },
      { id: 'pnp2', from: { nodeId: 'board', pinId: 'D12' }, to: { nodeId: 'q_pnp1', pinId: 'B' }, color: '#38BDF8' },
      { id: 'pnp3', from: { nodeId: 'q_pnp1', pinId: 'C' }, to: { nodeId: 'r_pnp1', pinId: 'T1' }, color: '#10B981' },
      { id: 'pnp4', from: { nodeId: 'r_pnp1', pinId: 'T2' }, to: { nodeId: 'led_pnp1', pinId: 'A' }, color: '#10B981' },
      { id: 'pnp5', from: { nodeId: 'led_pnp1', pinId: 'K' }, to: { nodeId: 'board', pinId: 'GND2' }, color: '#475569' },
    ],
    steps: [
      {
        id: 'pnp-s1',
        title: { hinglish: 'PNP Emitter (E) ko 5V Power se jodo', en: 'Connect PNP Emitter (E) to 5V Rail' },
        instruction: { hinglish: 'ESP32 5V (VIN) ko BC557 PNP ke E (Emitter) pin par red wire se lagao.', en: 'Wire ESP32 5V (VIN) to Q1 Emitter (E).' },
        whyItMatters: { hinglish: 'NPN me Emitter GND par hota hai, lekin PNP high-side switch me Emitter +5V supply par lagta hai!', en: 'Unlike NPN low-side switches, a PNP transistor places Emitter on +V to switch the supply side.' },
        from: { nodeId: 'board', pinId: 'VIN' },
        to: { nodeId: 'q_pnp1', pinId: 'E' },
        wireColor: '#DC2626',
      },
      {
        id: 'pnp-s2',
        title: { hinglish: 'GPIO D12 ko PNP Base (B) par jodo', en: 'Connect GPIO D12 to PNP Base (B)' },
        instruction: { hinglish: 'ESP32 D12 ko BC557 Base (B) se jodo (D12 LOW = ON!).', en: 'Connect ESP32 D12 to Q1 Base (B). Pulling D12 LOW turns PNP ON!' },
        whyItMatters: { hinglish: 'PNP transistor active-LOW hota hai — Base 0V hote hi Collector se +5V output milta hai!', en: 'PNP conducts when Base is pulled LOW relative to Emitter — a crucial real-world hardware pattern.' },
        from: { nodeId: 'board', pinId: 'D12' },
        to: { nodeId: 'q_pnp1', pinId: 'B' },
        wireColor: '#38BDF8',
      },
      {
        id: 'pnp-s3',
        title: { hinglish: 'Collector (C) -> 220Ω -> LED -> GND', en: 'Route Collector (C) -> 220Ω -> LED -> GND' },
        instruction: { hinglish: 'Q1 Collector (C) ko 220Ω resistor aur Green LED se hote hue GND se jodo.', en: 'Connect Collector (C) through R1 and LED to GND.' },
        whyItMatters: { hinglish: 'Ab neeche GPIO bar me D12 ko 0/1 toggle karke dekho kaise PNP opposite logic se switch hota hai!', en: 'Toggle D12 between 0 and 1 in the live GPIO bar to see active-LOW PNP switching in action!' },
        from: { nodeId: 'q_pnp1', pinId: 'C' },
        to: { nodeId: 'r_pnp1', pinId: 'T1' },
        wireColor: '#10B981',
      },
    ],
    codeLanguage: 'Arduino C++',
    codeSnippet: `// Level 06: BC557 PNP High-Side Switch (Active-LOW)
const int PNP_BASE = 12;
void setup() {
  pinMode(PNP_BASE, OUTPUT);
  digitalWrite(PNP_BASE, LOW); // LOW turns PNP ON!
  Serial.println("PNP HIGH-SIDE SWITCH ON");
}`,
  },
  {
    id: 'mission-stm32-mosfet-motor',
    level: 13,
    xp: 280,
    difficulty: 'intermediate',
    masteryTier: 'pro',
    hardwareSkill: 'IRLZ44N Power MOSFET + Diode',
    codingSkill: 'Embedded C PWM Timer',
    category: 'robotics',
    boardId: 'stm32-bluepill',
    title: {
      hinglish: 'Level 13: STM32F4 ARM + IRLZ44N Power MOSFET Motor Drive',
      en: 'Level 13: STM32F4 ARM + IRLZ44N Power MOSFET Driver',
      hi: 'लेवल 13: STM32F4 ARM + IRLZ44N पावर MOSFET मोटर ड्राइवर',
    },
    subtitle: {
      hinglish: 'Heavy motors ke liye BJT Transistor ki jagah Logic-Level IRLZ44N N-MOSFET aur 100MHz STM32F4 PWM seekho!',
      en: 'Upgrade from BJT transistors to a logic-level IRLZ44N N-MOSFET driven by STM32F4 hardware PWM in Embedded C.',
    },
    activeGpioPins: ['PA8'],
    components: [
      { instanceId: 'r_gate', typeId: 'resistor-220', label: 'R1 (220Ω Gate)', x: 350, y: 120, controlValue: 0 },
      { instanceId: 'q_mos', typeId: 'mosfet-n', label: 'Q1 (IRLZ44N)', x: 505, y: 235, controlValue: 0 },
      { instanceId: 'm_stm', typeId: 'dc-motor', label: 'High-Torque Motor', x: 660, y: 80, controlValue: 0 },
      { instanceId: 'd_stm', typeId: 'diode', label: '1N4007 Flyback', x: 660, y: 245, controlValue: 0 },
    ],
    targetWires: [
      { id: 'st1', from: { nodeId: 'board', pinId: 'PA8' }, to: { nodeId: 'r_gate', pinId: 'T1' }, color: '#38BDF8' },
      { id: 'st2', from: { nodeId: 'r_gate', pinId: 'T2' }, to: { nodeId: 'q_mos', pinId: 'G' }, color: '#0EA5E9' },
      { id: 'st3', from: { nodeId: 'q_mos', pinId: 'S' }, to: { nodeId: 'board', pinId: 'GND2' }, color: '#475569' },
      { id: 'st4', from: { nodeId: 'board', pinId: '5V' }, to: { nodeId: 'm_stm', pinId: 'M+' }, color: '#DC2626' },
      { id: 'st5', from: { nodeId: 'm_stm', pinId: 'M-' }, to: { nodeId: 'q_mos', pinId: 'D' }, color: '#F59E0B' },
      { id: 'st6', from: { nodeId: 'd_stm', pinId: 'K' }, to: { nodeId: 'm_stm', pinId: 'M+' }, color: '#A855F7' },
      { id: 'st7', from: { nodeId: 'd_stm', pinId: 'A' }, to: { nodeId: 'm_stm', pinId: 'M-' }, color: '#A855F7' },
    ],
    steps: [
      {
        id: 'st-s1',
        title: { hinglish: 'STM32 PA8 PWM ko 220Ω Gate Resistor se MOSFET Gate (G) par jodo', en: 'Route STM32 PA8 PWM to MOSFET Gate (G)' },
        instruction: { hinglish: 'PA8 -> R1 (220Ω) -> IRLZ44N Gate (G) aur Source (S) -> GND.', en: 'Wire PA8 through 220Ω to IRLZ44N Gate (G), and Source (S) to GND.' },
        whyItMatters: { hinglish: 'MOSFET voltage-controlled switch hai jo bina garam hue 40A tak motor current handle kar sakta hai!', en: 'Logic-level MOSFETs switch tens of amps with ultra-low Rds(on) resistance and minimal heat.' },
        from: { nodeId: 'board', pinId: 'PA8' },
        to: { nodeId: 'r_gate', pinId: 'T1' },
        wireColor: '#38BDF8',
      },
      {
        id: 'st-s2',
        title: { hinglish: 'Motor aur Flyback Diode ko MOSFET Drain (D) se jodo', en: 'Wire Motor & Flyback Diode to Drain (D)' },
        instruction: { hinglish: '5V -> Motor M+, Motor M- -> IRLZ44N Drain (D), aur Diode across Motor.', en: 'Connect 5V to Motor M+, Motor M- to MOSFET Drain (D), and 1N4007 across the motor.' },
        whyItMatters: { hinglish: 'Industrial drones aur EV controllers isi MOSFET low-side PWM topology par chalte hain!', en: 'Real-world robotics and EV controllers rely on this exact low-side MOSFET PWM stage.' },
        from: { nodeId: 'm_stm', pinId: 'M-' },
        to: { nodeId: 'q_mos', pinId: 'D' },
        wireColor: '#F59E0B',
      },
    ],
    codeLanguage: 'Arduino C++',
    codeSnippet: `// Level 13: STM32F4 MOSFET PWM Driver (Embedded C)
int main() {
  pwm_set(8, 220);
  printf("STM32 MOSFET PWM 86%% -> MOTOR SPINNING\\n");
  return 0;
}`,
  },
  {
    id: 'mission-jetson-orin-ai-cooling',
    level: 14,
    xp: 340,
    difficulty: 'advanced',
    masteryTier: 'master',
    hardwareSkill: 'Edge AI Cooling Fan + MOSFET + Buzzer',
    codingSkill: 'Python Edge AI Thermal',
    category: 'ai',
    boardId: 'jetson-orin-nano',
    title: {
      hinglish: 'Level 14: NVIDIA Jetson Orin Nano Edge AI Cooling & Alert',
      en: 'Level 14: NVIDIA Jetson Orin Nano Edge AI Thermal Control',
      hi: 'लेवल 14: NVIDIA Jetson Orin Nano AI कूलिंग और अलर्ट',
    },
    subtitle: {
      hinglish: '40 TOPS AI GPU board par Python thermal control! Temperature badhte hi MOSFET se 9V Cooling Fan aur Buzzer trigger karo.',
      en: 'Master Edge AI hardware integration on Jetson Orin Nano — drive a 9V cooling fan via IRLZ44N MOSFET and alert buzzer in Python.',
    },
    activeGpioPins: ['PWM0', 'GPIO17'],
    components: [
      { instanceId: 'dht_jet', typeId: 'dht11', label: 'GPU Temp Sensor', x: 355, y: 60, controlValue: 42 },
      { instanceId: 'bat_jet', typeId: 'battery-9v', label: '9V Fan Pack', x: 545, y: 55, controlValue: 0 },
      { instanceId: 'q_jet', typeId: 'mosfet-n', label: 'IRLZ44N Gate', x: 385, y: 235, controlValue: 0 },
      { instanceId: 'fan_jet', typeId: 'cooling-fan', label: 'GPU Cooling Fan', x: 560, y: 185, controlValue: 0 },
      { instanceId: 'buz_jet', typeId: 'buzzer', label: 'AI Alert Buzzer', x: 705, y: 235, controlValue: 0 },
    ],
    targetWires: [
      { id: 'jt1', from: { nodeId: 'board', pinId: '3V3' }, to: { nodeId: 'dht_jet', pinId: 'VCC' }, color: '#DC2626' },
      { id: 'jt2', from: { nodeId: 'dht_jet', pinId: 'GND' }, to: { nodeId: 'board', pinId: 'GND1' }, color: '#475569' },
      { id: 'jt3', from: { nodeId: 'dht_jet', pinId: 'DATA' }, to: { nodeId: 'board', pinId: 'GPIO27' }, color: '#10B981' },
      { id: 'jt4', from: { nodeId: 'board', pinId: 'PWM0' }, to: { nodeId: 'q_jet', pinId: 'G' }, color: '#38BDF8' },
      { id: 'jt5', from: { nodeId: 'q_jet', pinId: 'S' }, to: { nodeId: 'board', pinId: 'GND2' }, color: '#475569' },
      { id: 'jt6', from: { nodeId: 'bat_jet', pinId: 'POS' }, to: { nodeId: 'fan_jet', pinId: 'POS' }, color: '#DC2626' },
      { id: 'jt7', from: { nodeId: 'fan_jet', pinId: 'NEG' }, to: { nodeId: 'q_jet', pinId: 'D' }, color: '#F59E0B' },
      { id: 'jt8', from: { nodeId: 'bat_jet', pinId: 'NEG' }, to: { nodeId: 'board', pinId: 'GND2' }, color: '#475569' },
      { id: 'jt9', from: { nodeId: 'board', pinId: 'GPIO17' }, to: { nodeId: 'buz_jet', pinId: 'SIG' }, color: '#A855F7' },
      { id: 'jt10', from: { nodeId: 'buz_jet', pinId: 'GND' }, to: { nodeId: 'board', pinId: 'GND1' }, color: '#475569' },
    ],
    steps: [
      {
        id: 'jt-s1',
        title: { hinglish: 'Jetson PWM0 ko IRLZ44N MOSFET Gate se jodo', en: 'Connect Jetson PWM0 to MOSFET Gate' },
        instruction: { hinglish: 'Jetson PWM0 -> IRLZ44N Gate (G) aur Source (S) -> Common GND.', en: 'Wire PWM0 to IRLZ44N Gate (G) and tie Source (S) to GND.' },
        whyItMatters: { hinglish: 'Jetson GPIO sirf 3.3V/2mA deta hai — MOSFET high-power cooling fan ko safely isolate karta hai.', en: 'Jetson 3.3V GPIO pins require a MOSFET stage to safely switch external 9V/12V cooling fans.' },
        from: { nodeId: 'board', pinId: 'PWM0' },
        to: { nodeId: 'q_jet', pinId: 'G' },
        wireColor: '#38BDF8',
      },
      {
        id: 'jt-s2',
        title: { hinglish: '9V Battery aur GPU Cooling Fan ko Drain (D) se jodo', en: 'Power 9V GPU Fan through MOSFET Drain' },
        instruction: { hinglish: '9V+ -> Fan+, Fan- -> MOSFET Drain (D), aur 9V- -> Common GND.', en: 'Route 9V+ to Fan+, Fan- to MOSFET Drain (D), and 9V- to Common GND.' },
        whyItMatters: { hinglish: 'GPU inference load par temperature 30°C cross karte hi cooling fan full speed spin karega!', en: 'Automatically cools the 40 TOPS GPU whenever thermal load exceeds threshold.' },
        from: { nodeId: 'bat_jet', pinId: 'POS' },
        to: { nodeId: 'fan_jet', pinId: 'POS' },
        wireColor: '#DC2626',
      },
    ],
    codeLanguage: 'MicroPython',
    codeSnippet: `# Level 14: Jetson Orin Nano Edge AI Thermal Controller
temp = 42
if temp > 35:
    GPIO.output(17, 1)
    pwm_write(32, 240)
    print("JETSON GPU HOT -> COOLING FAN MAX!")`,
  },
  {
    id: 'mission-gaming-am5-pc-build',
    level: 15,
    xp: 350,
    difficulty: 'advanced',
    masteryTier: 'master',
    hardwareSkill: 'AM5 F_PANEL + 12V CPU Fan + POST',
    codingSkill: 'BIOS / PC Hardware Master',
    category: 'hardware',
    boardId: 'gaming-atx-mobo',
    title: {
      hinglish: 'Level 15: Gaming PC AM5 DDR5 Motherboard Master Assembly',
      en: 'Level 15: Gaming AM5 DDR5 Motherboard Power & Cooling Build',
      hi: 'लेवल 15: गेमिंग PC AM5 DDR5 मदरबोर्ड मास्टर असेंबली',
    },
    subtitle: {
      hinglish: 'Asli Gaming PC Motherboard ke F_PANEL Power Button, Power LED, 12V CPU Cooler Fan aur BIOS POST Buzzer ki complete wiring seekho!',
      en: 'Wire a modern AM5 DDR5 Gaming Motherboard: F_PANEL Power Switch, Power LED, 12V CPU Cooling Fan, and BIOS POST Beeper.',
    },
    activeGpioPins: ['PWR_LED+', 'SPKR+'],
    components: [
      { instanceId: 'btn_am5', typeId: 'button', label: 'Case Power SW', x: 375, y: 65, controlValue: 1 },
      { instanceId: 'r_am5', typeId: 'resistor-220', label: '220Ω PLED', x: 380, y: 185, controlValue: 0 },
      { instanceId: 'led_am5', typeId: 'led-blue', label: 'Case Power LED', x: 560, y: 170, controlValue: 0 },
      { instanceId: 'fan_am5', typeId: 'cooling-fan', label: '12V CPU Cooler', x: 560, y: 55, controlValue: 0 },
      { instanceId: 'buz_am5', typeId: 'buzzer', label: 'POST Speaker', x: 560, y: 270, controlValue: 0 },
    ],
    targetWires: [
      { id: 'am1', from: { nodeId: 'board', pinId: 'PWR_SW+' }, to: { nodeId: 'btn_am5', pinId: 'P1' }, color: '#38BDF8' },
      { id: 'am2', from: { nodeId: 'btn_am5', pinId: 'P2' }, to: { nodeId: 'board', pinId: 'PWR_SW-' }, color: '#475569' },
      { id: 'am3', from: { nodeId: 'board', pinId: '12V_CPU' }, to: { nodeId: 'fan_am5', pinId: 'POS' }, color: '#DC2626' },
      { id: 'am4', from: { nodeId: 'fan_am5', pinId: 'NEG' }, to: { nodeId: 'board', pinId: 'GND1' }, color: '#475569' },
      { id: 'am5', from: { nodeId: 'board', pinId: 'PWR_LED+' }, to: { nodeId: 'r_am5', pinId: 'T1' }, color: '#0EA5E9' },
      { id: 'am6', from: { nodeId: 'r_am5', pinId: 'T2' }, to: { nodeId: 'led_am5', pinId: 'A' }, color: '#0EA5E9' },
      { id: 'am7', from: { nodeId: 'led_am5', pinId: 'K' }, to: { nodeId: 'board', pinId: 'PWR_LED-' }, color: '#475569' },
      { id: 'am8', from: { nodeId: 'board', pinId: 'SPKR+' }, to: { nodeId: 'buz_am5', pinId: 'SIG' }, color: '#F59E0B' },
      { id: 'am9', from: { nodeId: 'buz_am5', pinId: 'GND' }, to: { nodeId: 'board', pinId: 'GND2' }, color: '#475569' },
    ],
    steps: [
      {
        id: 'am-s1',
        title: { hinglish: '12V CPU Cooler Fan ko 12V_FAN aur GND se jodo', en: 'Connect 12V CPU Cooler Fan Header' },
        instruction: { hinglish: 'Gaming Motherboard 12V_FAN -> CPU Cooler (+), aur Cooler (-) -> GND.', en: 'Wire 12V_FAN to CPU Cooler (+) and return (-) to GND.' },
        whyItMatters: { hinglish: 'Bina CPU_FAN connected hue Gaming PC BIOS overheat protection se boot rok deta hai!', en: 'Modern AM5 BIOS requires CPU_FAN cooling on boot to protect the processor.' },
        from: { nodeId: 'board', pinId: '12V_CPU' },
        to: { nodeId: 'fan_am5', pinId: 'POS' },
        wireColor: '#DC2626',
      },
      {
        id: 'am-s2',
        title: { hinglish: 'F_PANEL Power Switch, Power LED aur POST Speaker lagao', en: 'Wire F_PANEL Power SW, LED & POST Speaker' },
        instruction: { hinglish: 'PWRSW+ -> Power Button, PLED+ -> 220Ω -> Power LED, aur BEEP+ -> POST Speaker.', en: 'Connect PWRSW+, PLED+ through 220Ω to Power LED, and BEEP+ to the POST Speaker.' },
        whyItMatters: { hinglish: 'Ek single short beep ka matlab hota hai CPU, DDR5 RAM aur GPU sab 100% pass (POST OK)!', en: 'A single clean POST beep confirms CPU, DDR5 memory, and PCIe GPU initialized cleanly!' },
        from: { nodeId: 'board', pinId: 'PWR_SW+' },
        to: { nodeId: 'btn_am5', pinId: 'P1' },
        wireColor: '#38BDF8',
      },
    ],
    codeLanguage: 'BIOS / Hardware Guide',
    codeSnippet: `// Gaming AM5 DDR5 Motherboard POST Checklist
// 1. 12V_FAN -> CPU Cooler spins immediately
// 2. PWRSW+ / PWRSW- -> Momentary power-on trigger
// 3. PLED+ / PLED- -> Blue case power indicator
// 4. BEEP+ -> Single short beep = BIOS POST PASS!`,
  },
];
