import type { BoardSpec, LanguageCode } from '../types/hardware';

export type Part3DKind =
  | 'usb-b'
  | 'usb-c'
  | 'barrel-jack'
  | 'mcu-dip'
  | 'mcu-qfp'
  | 'rf-shield'
  | 'crystal'
  | 'capacitor'
  | 'regulator'
  | 'header-female'
  | 'header-male'
  | 'reset-btn'
  | 'led-smd'
  | 'led-matrix'
  | 'camera-lens'
  | 'heatsink'
  | 'ram-slots'
  | 'pcie-slot'
  | 'cpu-socket'
  | 'ethernet'
  | 'hdmi'
  | 'sd-slot';

export interface BoardAnatomyPart {
  id: string;
  name: string;
  shortLabel: string;
  kind: Part3DKind;
  /** 3D position on top of PCB (X = width, Z = depth, centered around 0,0) */
  x: number;
  z: number;
  /** 3D dimensions (width X, height Y, depth Z) */
  w: number;
  h: number;
  d: number;
  /** Optional Y rotation in radians */
  rotY?: number;
  /** Optional silkscreen marking on the chip or crystal */
  marking?: string;
  /** Optional accent color override */
  color?: string;
  description: { en: string; hinglish: string };
  quizHint: { en: string; hinglish: string };
  /** Whether this part participates in the interactive 3D Assemble-It teardown */
  assemblable?: boolean;
}

export interface BoardLessonProfile {
  boardId: string;
  maker: string;
  year: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  tagline: { en: string; hinglish: string };
  /** Three.js PCB dimensions */
  pcbW: number;
  pcbD: number;
  pcbColor: string;
  silkTitle: string;
  silkSub: string;
  inShort: { en: string; hinglish: string };
  specs: Array<{ label: string; value: string }>;
  strengths: Array<{ en: string; hinglish: string }>;
  watchOut: Array<{ en: string; hinglish: string }>;
  firstCode: {
    title: string;
    language: string;
    code: string;
  };
  whereItShines: Array<{
    title: string;
    detail: { en: string; hinglish: string };
    missionId?: string;
  }>;
  facts: Array<{ en: string; hinglish: string }>;
  parts: BoardAnatomyPart[];
}

export function pickEditorialText(
  text: Partial<Record<LanguageCode, string>> & { en: string; hinglish: string },
  lang: LanguageCode,
): string {
  if (text[lang]) return text[lang]!;
  if (lang === 'hinglish' || lang === 'hi' || lang === 'ur' || lang === 'mr' || lang === 'gu') {
    return text.hinglish;
  }
  return text.en;
}

const PROFILES: Record<string, BoardLessonProfile> = {
  'arduino-uno': {
    boardId: 'arduino-uno',
    maker: 'ARDUINO',
    year: '2023',
    difficulty: 'Beginner',
    tagline: {
      en: 'Where almost everyone starts — now with USB-C, 32-bit ARM & Wi-Fi',
      hinglish: 'Jahan se har koi hardware start karta hai — ab USB-C aur built-in Wi-Fi ke saath',
    },
    pcbW: 5.4,
    pcbD: 4.1,
    pcbColor: '#0E7B83',
    silkTitle: 'ARDUINO UNO',
    silkSub: 'R4 WiFi · 5V LOGIC',
    inShort: {
      en: 'The Arduino Uno R4 WiFi keeps the classic 5V pinout every tutorial uses, while upgrading the brain to a 32-bit Renesas RA4M1 ARM processor and adding an onboard ESP32-S3 Wi-Fi chip plus a programmable 12×8 LED matrix. Plug in USB-C, upload code in seconds, and wire sensors safely without worrying about 3.3V level shifting.',
      hinglish: 'Arduino Uno R4 WiFi classic 5V pinout rakhta hai jisse duniya ke saare beginner tutorials sidha kaam karte hain — saath me 32-bit ARM processor, onboard ESP32-S3 Wi-Fi aur 12×8 LED matrix milta hai. Bas USB-C lagao, code upload karo aur sensors bina level-shifter ke connect karo.',
    },
    specs: [
      { label: 'Microcontroller', value: 'Renesas RA4M1 (32-bit ARM Cortex-M4) + ESP32-S3' },
      { label: 'Clock Speed', value: '48 MHz (Main) · 240 MHz (Wi-Fi)' },
      { label: 'Logic Voltage', value: '5V Tolerant GPIO' },
      { label: 'Input Power', value: '5V USB-C or 6–24V Barrel Jack' },
      { label: 'Digital / PWM Pins', value: '14 Digital (6 PWM ~)' },
      { label: 'Analog Inputs', value: '6× 14-bit ADC + 12-bit DAC (A0)' },
      { label: 'Connectivity', value: 'Wi-Fi · BLE 5 · Qwiic I2C · CAN · UART' },
      { label: 'Onboard Extra', value: '96-LED (12×8) Red Matrix Display' },
    ],
    strengths: [
      { en: 'True 5V logic works directly with classic relays, LCDs, ultrasonic sensors, and servo motors.', hinglish: 'Asli 5V logic hone se relays, ultrasonic sensors, LCD aur servos sidha bina converter ke chalte hain.' },
      { en: 'Built-in 12×8 LED matrix lets you show icons, numbers, and animations with zero extra wires.', hinglish: 'Built-in 12×8 LED matrix par bina koi extra wire lagaye icons, text aur animations dikha sakte ho.' },
      { en: 'Wide 6–24V barrel jack regulator accepts 9V batteries or 12V adapters effortlessly.', hinglish: '6–24V barrel jack par 9V battery ya 12V adapter safely lagaya ja sakta hai.' },
    ],
    watchOut: [
      { en: 'Each GPIO pin sources around 8 mA — always use a 220Ω resistor with LEDs and a transistor for motors.', hinglish: 'Har GPIO pin ki current limit kam hoti hai — LED me 220Ω resistor aur motor me transistor zaroor lagao.' },
      { en: 'Do not feed more than 5V into any analog or digital input pin.', hinglish: 'Kisi bhi analog ya digital pin par 5V se zyada voltage mat dena.' },
    ],
    firstCode: {
      title: 'Blink & Serial Heartbeat',
      language: 'Arduino C++',
      code: `void setup() {
  pinMode(13, OUTPUT);
  Serial.begin(115200);
}

void loop() {
  digitalWrite(13, HIGH);
  Serial.println("LED ON — 5V HIGH");
  delay(500);
  digitalWrite(13, LOW);
  delay(500);
}`,
    },
    whereItShines: [
      { title: 'Smart Traffic Signal & LED Matrix', detail: { en: 'Build timed pedestrian lights and display countdown digits directly on the board.', hinglish: 'Traffic lights aur countdown display bina extra screen ke banao.' }, missionId: 'arduino-traffic-led' },
      { title: 'Ultrasonic Obstacle Radar', detail: { en: 'Measure distance in centimeters with HC-SR04 and trigger a buzzer alarm.', hinglish: 'HC-SR04 se distance naap kar smart parking alarm banao.' }, missionId: 'arduino-ultrasonic-radar' },
      { title: 'Servo Robotic Arm', detail: { en: 'Smooth PWM control of micro servos using potentiometer knobs.', hinglish: 'Potentiometer ghumakar robotic arm servo angle control karo.' }, missionId: 'arduino-servo-sweep' },
      { title: 'Wi-Fi Weather Station', detail: { en: 'Stream DHT22 temperature readings straight to your phone over local Wi-Fi.', hinglish: 'DHT22 temperature aur humidity sidha Wi-Fi par dekho.' } },
    ],
    facts: [
      { en: 'The Uno footprint has stayed mechanically identical since 2010 so thousands of shields snap right on.', hinglish: '2010 se Uno ka board size aur pin spacing same rakha gaya hai taaki purane aur naye saare shields fit ho sakein.' },
      { en: 'That tiny intentional gap between pin D7 and D8? It was a famous 2005 layout quirk kept forever for compatibility.', hinglish: 'Pin D7 aur D8 ke beech ka chhota sa non-standard gap 2005 ka famous layout quirk hai jo compatibility ke liye aaj bhi rakha jata hai.' },
    ],
    parts: [
      {
        id: 'usb-c',
        name: 'USB-C port',
        shortLabel: 'USB-C',
        kind: 'usb-c',
        x: -2.35, z: -0.95, w: 0.72, h: 0.34, d: 0.92,
        marking: 'USB-C',
        description: {
          en: 'Powers the board at 5V and carries both your uploaded sketches and live Serial Monitor messages back to the computer.',
          hinglish: 'Board ko 5V power deta hai aur computer se code upload karne + Serial Monitor data bhejne ka kaam karta hai.',
        },
        quizHint: { en: 'Silver rectangular connector on the left edge.', hinglish: 'Left kinare par silver rectangular port.' },
        assemblable: true,
      },
      {
        id: 'barrel-jack',
        name: 'DC barrel jack (6–24V)',
        shortLabel: 'Power Jack',
        kind: 'barrel-jack',
        x: -2.2, z: 1.25, w: 0.95, h: 0.62, d: 0.78,
        description: {
          en: 'Accepts an external 9V battery clip or 12V wall adapter when your project runs untethered from a computer.',
          hinglish: 'Bina laptop ke 9V battery ya 12V adapter se board chalane ke liye black power socket.',
        },
        quizHint: { en: 'Black boxy power socket at the bottom-left corner.', hinglish: 'Bottom-left corner par bada black power socket.' },
        assemblable: true,
      },
      {
        id: 'mcu-main',
        name: 'Renesas RA4M1 microcontroller',
        shortLabel: 'Main MCU',
        kind: 'mcu-qfp',
        x: 0.65, z: 0.55, w: 1.05, h: 0.16, d: 1.05,
        marking: 'RA4M1 ARM',
        description: {
          en: 'The 32-bit ARM Cortex-M4 brain of the board. It stores your compiled C++ sketch in flash memory and executes every digitalWrite() and analogRead().',
          hinglish: 'Board ka asli 32-bit ARM dimaag! Tumhara poora code iske andar save hota hai aur har pin ko yahi control karta hai.',
        },
        quizHint: { en: 'Square black chip with fine silver legs on all four sides.', hinglish: 'Chaaro taraf silver legs wali square black IC chip.' },
        assemblable: true,
      },
      {
        id: 'esp-wifi',
        name: 'ESP32-S3 Wi-Fi & BLE module',
        shortLabel: 'Wi-Fi RF',
        kind: 'rf-shield',
        x: -0.78, z: -0.65, w: 1.05, h: 0.24, d: 1.15,
        marking: 'ESP32-S3',
        description: {
          en: 'A secondary wireless co-processor hidden under a metal RF shield. It handles Wi-Fi, Bluetooth 5, and USB-to-Serial bridging.',
          hinglish: 'Metal shield ke andar chhupa Wi-Fi aur Bluetooth 5 co-processor jo wireless networking sambhalta hai.',
        },
        quizHint: { en: 'Brushed metal RF shield box near the USB port.', hinglish: 'USB port ke paas chamakta hua metal shield box.' },
        assemblable: true,
      },
      {
        id: 'led-matrix',
        name: '12×8 programmable LED matrix',
        shortLabel: 'LED Matrix',
        kind: 'led-matrix',
        x: 0.9, z: -0.82, w: 1.55, h: 0.12, d: 0.92,
        description: {
          en: '96 tiny red surface-mount LEDs wired in a Charlieplexed grid so you can draw scrolling text, meters, and animations straight on the PCB.',
          hinglish: '96 chhoti red LEDs ka grid jis par bina extra wire lagaye text, smileys aur live sensor graph chala sakte ho.',
        },
        quizHint: { en: 'Grid of tiny glowing red dots near the top-right.', hinglish: 'Top-right ke paas chhoti red LED dots ka grid.' },
        assemblable: true,
      },
      {
        id: 'crystal',
        name: '16 MHz quartz crystal',
        shortLabel: 'Crystal',
        kind: 'crystal',
        x: -0.62, z: 0.72, w: 0.56, h: 0.18, d: 0.28,
        marking: '16.000',
        description: {
          en: 'A precise metronome inside a metal can. Every delay(), millis(), and UART baud rate relies on its steady quartz ticks.',
          hinglish: 'Metal capsule ke andar quartz ghadi jo board ke delay(), millis() aur exact timing ko set rakhti hai.',
        },
        quizHint: { en: 'Small oval silver metal capsule stamped 16.000.', hinglish: 'Chhota oval silver metal can jis par 16.000 likha hai.' },
        assemblable: true,
      },
      {
        id: 'regulator',
        name: 'Buck voltage regulator',
        shortLabel: '5V Regulator',
        kind: 'regulator',
        x: -1.45, z: 0.52, w: 0.48, h: 0.2, d: 0.42,
        marking: '5V BUCK',
        description: {
          en: 'Steps down 6–24V from the barrel jack into a clean, cool 5.0V rail for the microcontroller and your breadboard.',
          hinglish: 'Barrel jack se aane wale 9V–24V ko safely smooth 5.0V me badalta hai taaki board na jale.',
        },
        quizHint: { en: 'Dark power IC next to the barrel jack and silver capacitors.', hinglish: 'Power jack aur silver capacitors ke paas chhoti power IC.' },
        assemblable: true,
      },
      {
        id: 'filter-caps',
        name: 'Electrolytic filter capacitors',
        shortLabel: 'Capacitors',
        kind: 'capacitor',
        x: -1.08, z: 1.38, w: 0.72, h: 0.44, d: 0.42,
        marking: '47µF',
        description: {
          en: 'Twin cylindrical reservoirs that smooth out voltage dips whenever motors, LEDs, or Wi-Fi bursts suddenly draw current.',
          hinglish: 'Do silver cylinders jo voltage ko steady rakhte hain jab Wi-Fi ya motor achanak zyada current khinchta hai.',
        },
        quizHint: { en: 'Pair of silver round cylinders next to the barrel jack.', hinglish: 'Barrel jack ke side me do gol silver cylinders.' },
        assemblable: true,
      },
      {
        id: 'digital-header',
        name: 'Digital & PWM pin headers (D0–D13)',
        shortLabel: 'Digital Pins',
        kind: 'header-female',
        x: 0.45, z: -1.78, w: 3.6, h: 0.46, d: 0.34,
        description: {
          en: '14 digital input/output sockets. Pins marked with a tilde (~) generate PWM signals to dim LEDs or steer servo motors.',
          hinglish: '14 digital sockets — jin pins par (~) laga hai unse LED brightness aur servo motor angle control kar sakte ho.',
        },
        quizHint: { en: 'Long black socket strip running along the top edge.', hinglish: 'Board ke upar kinare par lambi black pin patti.' },
        assemblable: false,
      },
      {
        id: 'analog-header',
        name: 'Power & Analog headers (A0–A5)',
        shortLabel: 'Power & A0–A5',
        kind: 'header-female',
        x: 0.75, z: 1.78, w: 3.2, h: 0.46, d: 0.34,
        description: {
          en: 'Provides 3.3V, 5V, GND rails and 6 precision analog inputs for reading knobs, temperature thermistors, and light sensors.',
          hinglish: '3.3V, 5V, GND aur 6 analog inputs (A0–A5) jahan potentiometers aur analog sensors lagte hain.',
        },
        quizHint: { en: 'Long black socket strip along the bottom edge.', hinglish: 'Board ke neeche kinare par lambi black pin patti.' },
        assemblable: false,
      },
      {
        id: 'reset-btn',
        name: 'Reset push button',
        shortLabel: 'Reset',
        kind: 'reset-btn',
        x: -2.02, z: -1.62, w: 0.34, h: 0.2, d: 0.34,
        description: {
          en: 'Restarts your program from setup() immediately. Double-tap it to enter firmware bootloader mode.',
          hinglish: 'Isko dabate hi code setup() se dobara start hota hai — double-press se bootloader mode khulta hai.',
        },
        quizHint: { en: 'Small tactile button near the top-left corner.', hinglish: 'Top-left corner ke paas chhota push button.' },
        assemblable: false,
      },
      {
        id: 'power-led',
        name: 'Power ON status LED',
        shortLabel: 'ON LED',
        kind: 'led-smd',
        x: 2.18, z: -1.25, w: 0.24, h: 0.12, d: 0.18,
        color: '#26C485',
        description: {
          en: 'Glows bright green whenever the 5V supply is healthy. If it dims or flickers, suspect a short circuit.',
          hinglish: 'Board ko sahi power milne par green jalti hai — agar yeh band ho jaye to short circuit check karo!',
        },
        quizHint: { en: 'Glowing emerald green dot near the right edge.', hinglish: 'Right edge ke paas chamakti hui green dot.' },
        assemblable: false,
      },
    ],
  },

  'esp32-devkit': {
    boardId: 'esp32-devkit',
    maker: 'ESPRESSIF',
    year: '2022',
    difficulty: 'Beginner',
    tagline: {
      en: 'The modern USB-C Wi-Fi & Bluetooth workhorse for IoT and robotics',
      hinglish: 'Smart home, Wi-Fi aur Bluetooth robotics ka #1 sabse popular USB-C board',
    },
    pcbW: 5.2,
    pcbD: 2.75,
    pcbColor: '#141923',
    silkTitle: 'ESP32-WROOM-32E',
    silkSub: 'DUAL-CORE 240MHz · Wi-Fi + BLE',
    inShort: {
      en: 'ESP32-WROOM-32E packs two 240 MHz CPU cores, Wi-Fi, Bluetooth Low Energy, touch-sensing pins, DACs, and PWM on almost every pin — all for the price of a coffee. It runs on 3.3V logic and programs cleanly with either Arduino C++ or MicroPython.',
      hinglish: 'ESP32-WROOM-32E me 240 MHz ke do CPU cores, built-in Wi-Fi, Bluetooth, touch pins aur PWM milta hai — woh bhi ekdam budget me! Yeh 3.3V logic par chalta hai aur C++ ya MicroPython dono se program hota hai.',
    },
    specs: [
      { label: 'Microcontroller', value: 'Xtensa LX6 Dual-Core (Rev 3)' },
      { label: 'Clock Speed', value: '240 MHz' },
      { label: 'Memory', value: '520 KB SRAM · 4 MB Flash' },
      { label: 'Logic Voltage', value: '3.3V (5V USB-C Input)' },
      { label: 'Wireless', value: '2.4 GHz Wi-Fi 802.11 b/g/n + BLE 5' },
      { label: 'Interfaces', value: '3× UART · 2× I2C · 4× SPI · 16× PWM · Touch' },
    ],
    strengths: [
      { en: 'Built-in Wi-Fi and Bluetooth — host web dashboards or control robots from your phone with zero extra modules.', hinglish: 'Built-in Wi-Fi aur Bluetooth se bina kisi extra module ke phone se control hone wale robots banao.' },
      { en: 'Dual-core 240 MHz speed handles real-time sensors on Core 1 while Wi-Fi runs smoothly on Core 0.', hinglish: '240 MHz dual-core se ek core Wi-Fi chalata hai aur doosra sensors bina lag ke read karta hai.' },
      { en: 'Works natively with Arduino C++, ESP-IDF, and beginner-friendly MicroPython.', hinglish: 'Arduino C++ aur beginner-friendly MicroPython dono me aasaani se code chalta hai.' },
    ],
    watchOut: [
      { en: 'Strictly 3.3V GPIO logic — never connect a 5V signal directly into an ESP32 input pin.', hinglish: 'Iski GPIO pins sirf 3.3V tolerate karti hain — 5V signal seedha input pin me mat dena.' },
      { en: 'ADC2 pins cannot be read while Wi-Fi is active; use ADC1 pins for analog sensors.', hinglish: 'Wi-Fi ON hone par ADC2 pins kaam nahi karti — analog sensors ke liye ADC1 pins use karo.' },
    ],
    firstCode: {
      title: 'Wi-Fi Ready LED Blink (GPIO 2)',
      language: 'Arduino C++',
      code: `const int LED_PIN = 2;

void setup() {
  pinMode(LED_PIN, OUTPUT);
  Serial.begin(115200);
  Serial.println("ESP32-WROOM Ready!");
}

void loop() {
  digitalWrite(LED_PIN, HIGH);
  delay(400);
  digitalWrite(LED_PIN, LOW);
  delay(400);
}`,
    },
    whereItShines: [
      { title: 'Wi-Fi Smart Relay Switch', detail: { en: 'Toggle room lights or appliances safely with an optocoupler relay.', hinglish: 'Phone se room lights aur fan control karne wala smart relay.' }, missionId: 'esp32-smart-relay' },
      { title: 'Transistor DC Motor Driver', detail: { en: 'Use an NPN transistor or MOSFET so 3.3V GPIO drives high-current motors.', hinglish: 'NPN transistor ya MOSFET laga kar 3.3V ESP32 se bada DC motor chalao.' }, missionId: 'esp32-transistor-motor' },
      { title: 'OLED Sensor Dashboard', detail: { en: 'Plot live temperature and humidity on a crisp 0.96" I2C OLED display.', hinglish: 'I2C OLED screen par live sensor dashboard dikhao.' } },
      { title: 'BLE Mobile Robot', detail: { en: 'Drive a 2-wheel rover over Bluetooth Low Energy with zero latency.', hinglish: 'Bluetooth se chalne wala fast rover robot banao.' } },
    ],
    facts: [
      { en: 'The squiggly gold trace at the far edge is a tuned 2.4 GHz PCB antenna — keep metal away from it for max Wi-Fi range.', hinglish: 'Board ke kinare par dikhne wali zig-zag gold line asli 2.4 GHz Wi-Fi antenna hai — iske paas metal mat rakho.' },
      { en: 'Capacitive touch pins let you turn plain aluminum foil or copper tape into touch buttons.', hinglish: 'Iske touch pins se tum simple aluminium foil ko bhi touch button bana sakte ho.' },
    ],
    parts: [
      {
        id: 'rf-module',
        name: 'ESP32-WROOM-32E RF Module',
        shortLabel: 'WROOM Shield',
        kind: 'rf-shield',
        x: 1.18, z: 0, w: 1.78, h: 0.28, d: 1.72,
        marking: 'ESP-WROOM-32',
        description: {
          en: 'Metal-shielded brain housing the dual-core Xtensa chip, 4MB flash memory, and 2.4 GHz Wi-Fi/BLE radio.',
          hinglish: 'Metal shield ke andar dual-core CPU, 4MB flash memory aur Wi-Fi + Bluetooth radio chip band hoti hai.',
        },
        quizHint: { en: 'Large brushed metal square shield on the right side.', hinglish: 'Right side me sabse bada chamakta metal box.' },
        assemblable: true,
      },
      {
        id: 'usb-c',
        name: 'USB-C Port',
        shortLabel: 'USB-C',
        kind: 'usb-c',
        x: -2.28, z: 0, w: 0.68, h: 0.28, d: 0.86,
        marking: 'USB-C',
        description: {
          en: 'Supplies 5V power and carries serial data to flash firmware from your computer.',
          hinglish: 'Computer se 5V power aur code upload karne ke liye modern USB-C port.',
        },
        quizHint: { en: 'Silver USB connector centered on the left edge.', hinglish: 'Left edge ke beech me silver USB-C connector.' },
        assemblable: true,
      },
      {
        id: 'uart-bridge',
        name: 'CP2102 USB-to-UART Bridge',
        shortLabel: 'CP2102',
        kind: 'mcu-qfp',
        x: -1.12, z: 0, w: 0.62, h: 0.14, d: 0.62,
        marking: 'CP2102',
        description: {
          en: 'Translates USB packets from your laptop into UART serial signals so the ESP32 can receive code.',
          hinglish: 'Laptop ke USB signal ko UART serial me badalta hai taaki ESP32 code samajh sake.',
        },
        quizHint: { en: 'Small square black IC sitting right behind the USB-C port.', hinglish: 'USB-C port ke theek peeche chhoti square black chip.' },
        assemblable: true,
      },
      {
        id: 'ams1117',
        name: 'AMS1117 3.3V Voltage Regulator',
        shortLabel: '3.3V Reg',
        kind: 'regulator',
        x: -1.28, z: 0.82, w: 0.56, h: 0.18, d: 0.42,
        marking: 'AMS1117 3.3',
        description: {
          en: 'Converts 5V from USB into a rock-steady 3.3V rail that powers the ESP32 silicon safely.',
          hinglish: 'USB ke 5V ko steady 3.3V me badalta hai jisse ESP32 chip safe rehti hai.',
        },
        quizHint: { en: 'Black 3-leg regulator chip near the bottom-left edge.', hinglish: 'Bottom-left ke paas 3-leg black voltage regulator.' },
        assemblable: true,
      },
      {
        id: 'boot-btn',
        name: 'BOOT (GPIO 0) Button',
        shortLabel: 'BOOT',
        kind: 'reset-btn',
        x: -1.92, z: 0.78, w: 0.32, h: 0.18, d: 0.32,
        description: {
          en: 'Hold this button while resetting if a stubborn sketch needs manual firmware flashing mode.',
          hinglish: 'Agar code upload na ho to is button ko dabakar rakho taaki board flash mode me chala jaye.',
        },
        quizHint: { en: 'Small tactile switch on the lower-left side of USB-C.', hinglish: 'USB-C ke neeche wala chhota push button.' },
        assemblable: true,
      },
      {
        id: 'en-btn',
        name: 'EN (Reset) Button',
        shortLabel: 'EN / RST',
        kind: 'reset-btn',
        x: -1.92, z: -0.78, w: 0.32, h: 0.18, d: 0.32,
        description: {
          en: 'Reboots the ESP32 immediately without unplugging the USB cable.',
          hinglish: 'USB nikale bina ESP32 ko turant restart karne ka button.',
        },
        quizHint: { en: 'Small tactile switch on the upper-left side of USB-C.', hinglish: 'USB-C ke upar wala chhota push button.' },
        assemblable: true,
      },
      {
        id: 'top-pins',
        name: 'Upper GPIO Pin Header',
        shortLabel: 'GPIO Bank A',
        kind: 'header-male',
        x: 0.1, z: -1.16, w: 4.1, h: 0.38, d: 0.24,
        description: {
          en: 'Gold-plated breadboard header carrying 3V3, GND, SPI, UART2, and PWM pins.',
          hinglish: 'Gold-plated breadboard pins jahan 3V3, GND, SPI aur PWM signals milte hain.',
        },
        quizHint: { en: 'Row of gold pins along the top edge.', hinglish: 'Upar kinare par gold pins ki lambi line.' },
        assemblable: false,
      },
      {
        id: 'bottom-pins',
        name: 'Lower GPIO & I2C Pin Header',
        shortLabel: 'GPIO Bank B',
        kind: 'header-male',
        x: 0.1, z: 1.16, w: 4.1, h: 0.38, d: 0.24,
        description: {
          en: 'Carries 5V VIN, I2C (SDA GPIO21 / SCL GPIO22), DACs, and analog ADC channels.',
          hinglish: '5V power, I2C (SDA/SCL), DAC aur analog sensor pins ki row.',
        },
        quizHint: { en: 'Row of gold pins along the bottom edge.', hinglish: 'Neeche kinare par gold pins ki lambi line.' },
        assemblable: false,
      },
      {
        id: 'led-blue',
        name: 'Onboard GPIO 2 Status LED',
        shortLabel: 'GPIO2 LED',
        kind: 'led-smd',
        x: -0.32, z: -0.68, w: 0.22, h: 0.12, d: 0.16,
        color: '#38BDF8',
        description: {
          en: 'Wired internally to GPIO 2 — perfect for your very first blink test without external parts.',
          hinglish: 'GPIO 2 se judi onboard blue LED — bina kisi extra wire ke first blink test ke liye!',
        },
        quizHint: { en: 'Tiny glowing blue LED beside the WROOM module.', hinglish: 'WROOM shield ke paas chamakti hui blue dot.' },
        assemblable: false,
      },
    ],
  },

  'raspberry-pi-4': {
    boardId: 'raspberry-pi-4',
    maker: 'RASPBERRY PI',
    year: '2024',
    difficulty: 'Intermediate',
    tagline: {
      en: 'A full quad-core Linux computer with 40 GPIO pins & PCIe',
      hinglish: 'Full Quad-Core Linux computer + 40 GPIO pins — Python, AI aur Camera Robotics ke liye',
    },
    pcbW: 5.5,
    pcbD: 3.75,
    pcbColor: '#196C3B',
    silkTitle: 'RASPBERRY PI 5',
    silkSub: 'BCM2712 · 8GB LPDDR4X · PCIe',
    inShort: {
      en: 'Unlike a microcontroller, Raspberry Pi 5 runs a complete 64-bit Linux operating system at 2.4 GHz with 8 GB RAM, dual 4K displays, PCIe NVMe storage, and a dedicated RP1 I/O controller for its 40-pin GPIO header. Write full Python apps, OpenCV vision, and web servers directly on the board.',
      hinglish: 'Microcontroller ke muqable Raspberry Pi 5 ek poora 64-bit Linux computer hai — 2.4 GHz quad-core CPU, 8GB RAM, dual 4K HDMI aur 40-pin GPIO ke saath! Is par Python, OpenCV AI vision aur web servers seedha chala sakte ho.',
    },
    specs: [
      { label: 'SoC', value: 'Broadcom BCM2712 Quad Cortex-A76' },
      { label: 'Clock & RAM', value: '2.4 GHz · 8 GB LPDDR4X' },
      { label: 'I/O Controller', value: 'Raspberry Pi RP1 Southbridge' },
      { label: 'GPIO Logic', value: '40-Pin Header · 3.3V Logic' },
      { label: 'Expansion', value: 'PCIe 2.0 x1 FPC · Dual CSI/DSI' },
      { label: 'Ports', value: 'Gigabit Ethernet · 2× USB 3.0 · 2× Micro-HDMI' },
    ],
    strengths: [
      { en: 'Runs full Python 3, OpenCV, Flask, and TensorFlow Lite natively on Linux.', hinglish: 'Full Python 3, OpenCV AI aur web servers bina kisi limit ke chalta hai.' },
      { en: 'Dedicated RP1 chip gives ultra-clean PWM, I2C, SPI, and UART timing on the 40-pin header.', hinglish: 'Alag RP1 I/O chip hone se GPIO, PWM aur I2C communication super fast hota hai.' },
    ],
    watchOut: [
      { en: 'Always shut down Linux cleanly before unplugging power so the microSD/NVMe filesystem stays healthy.', hinglish: 'Power nikalne se pehle Linux ko safely shutdown karo warna SD card corrupt ho sakta hai.' },
      { en: 'GPIO pins have NO analog inputs (no ADC) and are strictly 3.3V — never apply 5V to a GPIO pin.', hinglish: 'GPIO pins me analog input (ADC) nahi hota aur yeh sirf 3.3V safe hain.' },
    ],
    firstCode: {
      title: 'Python gpiozero Blink (GPIO 17)',
      language: 'Python (gpiozero)',
      code: `from gpiozero import LED
from time import sleep

led = LED(17)

while True:
    led.on()
    print("GPIO17 HIGH (3.3V)")
    sleep(0.5)
    led.off()
    sleep(0.5)`,
    },
    whereItShines: [
      { title: 'AI Object-Tracking Camera', detail: { en: 'Run OpenCV in Python and aim a pan-tilt servo rig toward faces.', hinglish: 'Python OpenCV se face track karke servo camera ghumao.' } },
      { title: 'Home Automation Hub', detail: { en: 'Coordinate ESP32 nodes over MQTT and serve a live web dashboard.', hinglish: 'Saare ESP32 sensors ko ek dashboard par control karo.' } },
      { title: 'Smart Weather Display', detail: { en: 'Read I2C sensors and output full HD telemetry over HDMI.', hinglish: 'I2C sensors padh kar HD screen par weather station banao.' } },
      { title: 'Desktop Coding Station', detail: { en: 'Plug in a keyboard, mouse, and monitor to code right on the Pi.', hinglish: 'Keyboard aur monitor laga kar mini Linux PC ki tarah use karo.' } },
    ],
    facts: [
      { en: 'Raspberry Pi 5 is the first flagship Pi with its own in-house silicon chip (RP1) and a real physical power button.', hinglish: 'Raspberry Pi 5 pehla flagship Pi hai jisme Raspberry Pi ki apni banayi RP1 chip aur asli power button hai.' },
    ],
    parts: [
      {
        id: 'bcm-soc',
        name: 'BCM2712 Quad-Core CPU',
        shortLabel: 'BCM2712 CPU',
        kind: 'rf-shield',
        x: -0.45, z: 0.12, w: 1.18, h: 0.2, d: 1.18,
        marking: 'BCM2712',
        description: {
          en: '2.4 GHz 64-bit quad-core ARM Cortex-A76 processor with silver heat spreader.',
          hinglish: '2.4 GHz quad-core 64-bit processor jo poora Linux OS aur Python AI chalata hai.',
        },
        quizHint: { en: 'Silver square processor heat spreader near the center.', hinglish: 'Board ke beech me silver square CPU.' },
        assemblable: true,
      },
      {
        id: 'rp1-io',
        name: 'RP1 I/O Controller Chip',
        shortLabel: 'RP1 Chip',
        kind: 'mcu-qfp',
        x: 0.92, z: 0.45, w: 0.85, h: 0.14, d: 0.85,
        marking: 'RP1 I/O',
        description: {
          en: 'Custom Raspberry Pi silicon managing USB 3.0, Ethernet, Camera lanes, and all 40 GPIO pins.',
          hinglish: 'Raspberry Pi ki special chip jo saare USB, Ethernet aur 40 GPIO pins ko control karti hai.',
        },
        quizHint: { en: 'Black square IC between the CPU and USB ports.', hinglish: 'CPU aur USB ports ke beech black square IC.' },
        assemblable: true,
      },
      {
        id: 'ram-chip',
        name: '8 GB LPDDR4X RAM',
        shortLabel: '8GB RAM',
        kind: 'mcu-dip',
        x: -0.45, z: -0.95, w: 0.92, h: 0.14, d: 0.62,
        marking: '8GB LPDDR4X',
        description: {
          en: 'High-speed system memory so desktop browsers, compilers, and AI models run smoothly.',
          hinglish: '8 GB high-speed RAM taaki Linux desktop aur AI models smooth chalein.',
        },
        quizHint: { en: 'Rectangular black memory chip right above the silver CPU.', hinglish: 'Silver CPU ke theek upar rectangular black RAM chip.' },
        assemblable: true,
      },
      {
        id: 'wifi-can',
        name: 'Dual-Band Wi-Fi & Bluetooth Module',
        shortLabel: 'Wi-Fi 5',
        kind: 'rf-shield',
        x: -1.85, z: -0.95, w: 0.88, h: 0.2, d: 0.72,
        marking: 'Wi-Fi / BT',
        description: {
          en: 'Shielded wireless module providing 2.4/5 GHz Wi-Fi and Bluetooth 5.0.',
          hinglish: '2.4/5 GHz Wi-Fi aur Bluetooth 5.0 wireless chip.',
        },
        quizHint: { en: 'Smaller metal RF shield in the top-left corner.', hinglish: 'Top-left corner me chhota metal RF shield.' },
        assemblable: true,
      },
      {
        id: 'ethernet',
        name: 'Gigabit Ethernet & USB 3.0 Ports',
        shortLabel: 'Ethernet / USB',
        kind: 'ethernet',
        x: 2.25, z: 0.0, w: 0.95, h: 0.86, d: 2.75,
        description: {
          en: 'High-speed wired Gigabit LAN plus two blue USB 3.0 and two USB 2.0 ports.',
          hinglish: 'Fast Gigabit internet port aur keyboard, camera, SSD ke liye 4 USB ports.',
        },
        quizHint: { en: 'Tall silver port stack along the entire right edge.', hinglish: 'Right edge par oonche silver Ethernet aur USB ports.' },
        assemblable: true,
      },
      {
        id: 'usb-c-pwr',
        name: 'USB-C 5V/5A Power Input',
        shortLabel: 'USB-C PD',
        kind: 'usb-c',
        x: -1.78, z: 1.56, w: 0.64, h: 0.26, d: 0.56,
        marking: '5V 5A',
        description: {
          en: 'Power Delivery input supplying up to 25W so both the CPU and USB peripherals stay stable.',
          hinglish: '25W USB-C power port jo board aur saare USB devices ko clean power deta hai.',
        },
        quizHint: { en: 'Silver USB-C port along the bottom-left edge.', hinglish: 'Bottom-left edge par silver USB-C power port.' },
        assemblable: true,
      },
      {
        id: 'gpio-40',
        name: '40-Pin GPIO Header',
        shortLabel: '40-Pin GPIO',
        kind: 'header-male',
        x: -0.1, z: -1.56, w: 3.45, h: 0.44, d: 0.36,
        description: {
          en: 'Two rows of 20 gold pins for I2C, SPI, UART, PWM, 3.3V, 5V, and GND hardware prototyping.',
          hinglish: '40 gold pins jahan sensors, motors, LEDs aur HAT expansion boards lagte hain.',
        },
        quizHint: { en: 'Double row of 40 gold pins along the top edge.', hinglish: 'Top edge par 40 gold pins ki double line.' },
        assemblable: false,
      },
      {
        id: 'hdmi-dual',
        name: 'Dual 4K Micro-HDMI Ports',
        shortLabel: '2× HDMI',
        kind: 'hdmi',
        x: -0.52, z: 1.58, w: 1.25, h: 0.24, d: 0.46,
        description: {
          en: 'Drive two 4K 60fps monitors simultaneously directly from the Raspberry Pi.',
          hinglish: 'Ek saath do 4K monitors connect karne ke liye micro-HDMI ports.',
        },
        quizHint: { en: 'Pair of compact silver video ports on the bottom edge.', hinglish: 'Bottom edge par do chhote video ports.' },
        assemblable: false,
      },
    ],
  },

  'raspberry-pi-pico': {
    boardId: 'raspberry-pi-pico',
    maker: 'RASPBERRY PI',
    year: '2024',
    difficulty: 'Beginner',
    tagline: {
      en: 'RP2350 dual-core microcontroller built for MicroPython & PIO',
      hinglish: 'MicroPython aur fast C++ seekhne ke liye sabse modern RP2350 Wi-Fi board',
    },
    pcbW: 5.0,
    pcbD: 2.35,
    pcbColor: '#157A3D',
    silkTitle: 'PICO 2 W',
    silkSub: 'RP2350 · 150MHz · Wi-Fi + BLE',
    inShort: {
      en: 'Raspberry Pi Pico 2 W combines the 150 MHz RP2350 dual-core processor with onboard Wi-Fi, Bluetooth 5.2, and 12 Programmable I/O (PIO) state machines. Drag-and-drop firmware over USB and code in crystal-clear MicroPython.',
      hinglish: 'Raspberry Pi Pico 2 W me 150 MHz RP2350 dual-core processor, built-in Wi-Fi, Bluetooth 5.2 aur PIO milta hai. USB lagao aur simple MicroPython me hardware control karo!',
    },
    specs: [
      { label: 'Microcontroller', value: 'RP2350 Dual ARM Cortex-M33 / RISC-V' },
      { label: 'Clock Speed', value: '150 MHz' },
      { label: 'Memory', value: '520 KB SRAM · 4 MB Flash' },
      { label: 'Logic Voltage', value: '3.3V Logic' },
      { label: 'Wireless', value: 'CYW43439 Wi-Fi + BLE 5.2' },
      { label: 'Special Feature', value: '12× Programmable I/O (PIO) State Machines' },
    ],
    strengths: [
      { en: 'Best-in-class MicroPython experience — write 5 lines of Python to blink LEDs and read sensors.', hinglish: 'Sirf 5 line Python code me LED blink, servo aur Wi-Fi chalana super easy hai.' },
      { en: 'Programmable I/O (PIO) lets you invent custom hardware protocols without slowing down the CPU.', hinglish: 'PIO hardware blocks se NeoPixel, VGA aur custom sensors bina CPU load ke chalte hain.' },
    ],
    watchOut: [
      { en: 'Only 3 analog ADC pins (GP26, GP27, GP28) at 3.3V max.', hinglish: 'Sirf 3 analog pins (GP26–28) hain aur max 3.3V hi de sakte ho.' },
    ],
    firstCode: {
      title: 'MicroPython Onboard LED Blink',
      language: 'MicroPython',
      code: `from machine import Pin
import time

led = Pin("LED", Pin.OUT)

while True:
    led.toggle()
    print("Pico 2 W heartbeat")
    time.sleep(0.5)`,
    },
    whereItShines: [
      { title: 'MicroPython First Blink', detail: { en: 'Learn Python GPIO without touching semicolons or compilers.', hinglish: 'Bina C++ syntax ke seedha Python me hardware control seekho.' }, missionId: 'pico-micropython-led' },
      { title: 'Custom USB Macro Keyboard', detail: { en: 'Act as a native USB HID keyboard for shortcuts and streaming.', hinglish: 'Apna khud ka shortcut USB keypad banao.' } },
      { title: 'Precision Servo & Stepper', detail: { en: 'Generate jitter-free PWM using hardware PIO channels.', hinglish: 'PIO se ultra-smooth robotics servo signals banao.' } },
      { title: 'Wireless Sensor Logger', detail: { en: 'Push live room temperature over Wi-Fi every minute.', hinglish: 'Wi-Fi par room temperature automatically log karo.' } },
    ],
    facts: [
      { en: 'Holding the BOOTSEL button while plugging in turns the Pico into a USB flash drive — drop a .uf2 file to install MicroPython.', hinglish: 'BOOTSEL button dabakar USB lagane par Pico pen-drive ban jata hai — bas .uf2 file paste karo aur ready!' },
    ],
    parts: [
      {
        id: 'rp2350',
        name: 'RP2350 Dual-Core MCU',
        shortLabel: 'RP2350',
        kind: 'mcu-qfp',
        x: -0.15, z: 0, w: 0.88, h: 0.14, d: 0.88,
        marking: 'RP2350',
        description: { en: 'Raspberry Pi custom 150 MHz dual-core chip with 12 PIO state machines.', hinglish: 'Raspberry Pi ki apni 150 MHz dual-core chip jo MicroPython aur C++ chalati hai.' },
        quizHint: { en: 'Square black microcontroller right in the middle of the green board.', hinglish: 'Green board ke theek beech me square black chip.' },
        assemblable: true,
      },
      {
        id: 'wifi-pico',
        name: 'CYW43439 Wi-Fi / BLE Shield',
        shortLabel: 'Wi-Fi Shield',
        kind: 'rf-shield',
        x: 1.48, z: 0, w: 1.15, h: 0.22, d: 1.12,
        marking: 'CYW43439',
        description: { en: 'Shielded Infineon wireless module giving Pico 2 W both Wi-Fi and Bluetooth 5.2.', hinglish: 'Metal shield ke andar Wi-Fi aur Bluetooth 5.2 wireless chip.' },
        quizHint: { en: 'Metal shield box on the right half of the board.', hinglish: 'Board ke right side me metal shield box.' },
        assemblable: true,
      },
      {
        id: 'usb-c',
        name: 'USB-C Port',
        shortLabel: 'USB-C',
        kind: 'usb-c',
        x: -2.22, z: 0, w: 0.62, h: 0.24, d: 0.78,
        marking: 'USB-C',
        description: { en: 'Powers the board and mounts it as a USB drive or MicroPython REPL.', hinglish: '5V power aur MicroPython code upload karne ka USB-C port.' },
        quizHint: { en: 'Silver USB connector on the far left edge.', hinglish: 'Left kinare par silver USB port.' },
        assemblable: true,
      },
      {
        id: 'bootsel',
        name: 'BOOTSEL Push Button',
        shortLabel: 'BOOTSEL',
        kind: 'reset-btn',
        x: -1.25, z: -0.45, w: 0.34, h: 0.18, d: 0.34,
        description: { en: 'Hold while connecting USB to enter drag-and-drop UF2 firmware mode.', hinglish: 'USB lagate waqt daba kar rakho taaki MicroPython firmware install ho sake.' },
        quizHint: { en: 'White tactile button between USB and the RP2350 chip.', hinglish: 'USB aur RP2350 chip ke beech chhota button.' },
        assemblable: true,
      },
      {
        id: 'pico-reg',
        name: 'Buck-Boost 3.3V Regulator',
        shortLabel: '3.3V Buck',
        kind: 'regulator',
        x: -1.25, z: 0.52, w: 0.44, h: 0.16, d: 0.38,
        marking: '3V3 SMPS',
        description: { en: 'High-efficiency switching regulator accepting 1.8V to 5.5V input.', hinglish: 'Battery ya USB se 1.8V–5.5V lekar clean 3.3V banata hai.' },
        quizHint: { en: 'Power regulator IC below the BOOTSEL button.', hinglish: 'BOOTSEL button ke neeche power regulator chip.' },
        assemblable: true,
      },
      {
        id: 'pico-headers-top',
        name: 'GPIO Header Bank A (GP0–GP15)',
        shortLabel: 'GP0–GP15',
        kind: 'header-male',
        x: 0.0, z: -0.98, w: 4.1, h: 0.36, d: 0.22,
        description: { en: '20 breadboard pins carrying UART, I2C, SPI, and PWM channels.', hinglish: '20 gold pins jahan UART, I2C, SPI aur PWM signals milte hain.' },
        quizHint: { en: 'Gold pin strip along the top edge.', hinglish: 'Top edge par lambi gold pins.' },
        assemblable: false,
      },
      {
        id: 'pico-headers-bot',
        name: 'Power & ADC Header Bank B',
        shortLabel: 'Power & ADC',
        kind: 'header-male',
        x: 0.0, z: 0.98, w: 4.1, h: 0.36, d: 0.22,
        description: { en: 'Carries VBUS (5V), 3V3, GND, and three 12-bit analog ADC inputs.', hinglish: '5V, 3.3V, GND aur 3 analog ADC inputs wali pin row.' },
        quizHint: { en: 'Gold pin strip along the bottom edge.', hinglish: 'Bottom edge par lambi gold pins.' },
        assemblable: false,
      },
    ],
  },
};

function buildGeneratedProfile(board: BoardSpec): BoardLessonProfile {
  const isMobo = board.category === 'motherboard';
  const isSbc = board.category === 'sbc';
  const isCamera = board.id.includes('cam');
  const isEsp = board.id.includes('esp');
  const isMega = board.id.includes('mega');
  const isNano = board.id.includes('nano') || board.id.includes('c3');

  const pcbW = isMobo ? 5.6 : isSbc ? 5.4 : isMega ? 5.8 : isNano ? 4.4 : 5.2;
  const pcbD = isMobo ? 4.4 : isSbc ? 3.8 : isMega ? 3.8 : isNano ? 2.1 : 2.85;

  const parts: BoardAnatomyPart[] = [];

  if (isMobo) {
    parts.push(
      {
        id: 'cpu-socket',
        name: 'CPU Socket & Retention Bracket',
        shortLabel: 'CPU Socket',
        kind: 'cpu-socket',
        x: -0.6, z: -0.75, w: 1.55, h: 0.24, d: 1.55,
        marking: 'CPU SOCKET',
        description: { en: 'Holds the main desktop processor with precision gold contact pads and cooler mounting holes.', hinglish: 'Desktop processor ko hold karne wala main CPU socket.' },
        quizHint: { en: 'Large square metal socket in the upper-middle area.', hinglish: 'Upar-beech me bada square metal CPU socket.' },
        assemblable: true,
      },
      {
        id: 'vrm-heatsink',
        name: 'VRM Power Delivery Heatsink',
        shortLabel: 'VRM Heatsink',
        kind: 'heatsink',
        x: -1.95, z: -0.75, w: 0.72, h: 0.56, d: 1.85,
        description: { en: 'Cools the high-current MOSFET power stages that step 12V down to ~1.2V for the CPU.', hinglish: '12V ko CPU ke liye smooth 1.2V me badalne wale MOSFETs ko thanda rakhta hai.' },
        quizHint: { en: 'Tall finned aluminum cooling block left of the CPU.', hinglish: 'CPU ke left side me finned metal heatsink.' },
        assemblable: true,
      },
      {
        id: 'ram-slots',
        name: 'DDR5 DIMM Memory Slots',
        shortLabel: 'DDR5 RAM',
        kind: 'ram-slots',
        x: 1.35, z: -0.75, w: 1.18, h: 0.36, d: 2.05,
        description: { en: 'High-speed dual-channel memory slots sitting right beside the CPU for minimal trace latency.', hinglish: 'Fast DDR5 RAM sticks lagane ke slots — CPU ke bilkul paas.' },
        quizHint: { en: 'Parallel vertical memory slots on the right side of the CPU.', hinglish: 'CPU ke right side me lambi vertical RAM slots.' },
        assemblable: true,
      },
      {
        id: 'pcie-x16',
        name: 'Armored PCIe x16 GPU Slot',
        shortLabel: 'PCIe x16',
        kind: 'pcie-slot',
        x: -0.45, z: 0.95, w: 2.65, h: 0.28, d: 0.36,
        description: { en: 'Steel-reinforced 16-lane bus delivering massive bandwidth to a discrete graphics card.', hinglish: 'Heavy Graphics Card (GPU) lagane wala steel-reinforced PCIe slot.' },
        quizHint: { en: 'Long horizontal steel-trimmed slot in the lower half.', hinglish: 'Neeche wale hisse me lamba horizontal GPU slot.' },
        assemblable: true,
      },
      {
        id: 'chipset-hs',
        name: 'PCH Chipset & M.2 Heatsink',
        shortLabel: 'Chipset',
        kind: 'heatsink',
        x: 1.65, z: 1.15, w: 1.15, h: 0.32, d: 1.1,
        marking: 'CHIPSET',
        description: { en: 'Routes USB, SATA, NVMe SSD, audio, and front-panel signals to the CPU.', hinglish: 'USB, SSD, audio aur F_PANEL signals ko manage karne wala chipset.' },
        quizHint: { en: 'Brushed heatsink block in the bottom-right corner.', hinglish: 'Bottom-right corner me square heatsink block.' },
        assemblable: true,
      },
      {
        id: 'f-panel',
        name: 'F_PANEL & Fan PWM Headers',
        shortLabel: 'F_PANEL',
        kind: 'header-male',
        x: 0.55, z: 1.92, w: 2.4, h: 0.36, d: 0.28,
        description: { en: 'Connects your PC case power button (PWR_SW), power LED, BIOS speaker, and PWM cooling fans.', hinglish: 'Cabinet ka Power Button, Power LED, BIOS buzzer aur cooling fans yahan lagte hain.' },
        quizHint: { en: 'Row of gold pins along the bottom edge.', hinglish: 'Bottom edge par gold header pins.' },
        assemblable: false,
      },
    );
  } else if (isSbc) {
    parts.push(
      {
        id: 'ai-heatsink',
        name: 'Main SoC & Thermal Heatsink',
        shortLabel: 'AI GPU / SoC',
        kind: 'heatsink',
        x: -0.35, z: 0.05, w: 2.05, h: 0.64, d: 1.85,
        marking: board.shortName,
        description: { en: 'High-efficiency finned heatsink cooling the main ARM CPU + GPU compute silicon.', hinglish: 'High-performance CPU + AI GPU ko thanda rakhne wala aluminum heatsink.' },
        quizHint: { en: 'Large black finned cooling block in the center.', hinglish: 'Center me bada black finned heatsink.' },
        assemblable: true,
      },
      {
        id: 'sbc-ports',
        name: 'Gigabit LAN & USB 3.2 Ports',
        shortLabel: 'LAN / USB',
        kind: 'ethernet',
        x: 2.2, z: 0, w: 0.9, h: 0.8, d: 2.6,
        description: { en: 'Wired Gigabit networking and high-speed USB ports for cameras, LiDAR, and keyboards.', hinglish: 'Camera, LiDAR aur network cable lagane ke fast USB aur LAN ports.' },
        quizHint: { en: 'Silver port stack on the right edge.', hinglish: 'Right kinare par silver ports.' },
        assemblable: true,
      },
      {
        id: 'barrel-pwr',
        name: 'High-Current DC Power Input',
        shortLabel: 'DC Power',
        kind: 'barrel-jack',
        x: -2.15, z: 1.15, w: 0.82, h: 0.52, d: 0.68,
        description: { en: 'Delivers steady power for heavy GPU inference and attached robotic sensors.', hinglish: 'Heavy AI processing aur sensors ke liye high-current DC power input.' },
        quizHint: { en: 'Black DC power jack in the bottom-left corner.', hinglish: 'Bottom-left me black power jack.' },
        assemblable: true,
      },
      {
        id: 'sbc-reg',
        name: 'Multi-Rail Power Management IC',
        shortLabel: 'PMIC',
        kind: 'mcu-qfp',
        x: -1.9, z: -0.55, w: 0.72, h: 0.16, d: 0.72,
        marking: 'PMIC',
        description: { en: 'Sequences core, memory, and 3.3V GPIO voltages cleanly during boot.', hinglish: 'CPU, RAM aur 3.3V GPIO ko sahi sequence me power dene wali chip.' },
        quizHint: { en: 'Square black IC left of the heatsink.', hinglish: 'Heatsink ke left side me square black IC.' },
        assemblable: true,
      },
      {
        id: 'gpio-40',
        name: '40-Pin 3.3V GPIO Header',
        shortLabel: '40-Pin GPIO',
        kind: 'header-male',
        x: 0.0, z: -1.58, w: 3.4, h: 0.42, d: 0.34,
        description: { en: 'Industry-standard 40-pin header for I2C, SPI, UART, and PWM robotics control.', hinglish: 'Robotics sensors aur servo motors ke liye 40-pin GPIO header.' },
        quizHint: { en: 'Double row of gold pins along the top edge.', hinglish: 'Top edge par gold pins ki double row.' },
        assemblable: false,
      },
    );
  } else {
    // Microcontrollers (Nano, Mega, ESP32-S3, ESP32-CAM, ESP32-C3, ESP32-C6, NodeMCU, STM32, Custom)
    parts.push(
      {
        id: 'usb-port',
        name: isMega ? 'USB-B Programming Port' : 'USB-C Programming Port',
        shortLabel: isMega ? 'USB-B' : 'USB-C',
        kind: isMega ? 'usb-b' : 'usb-c',
        x: -pcbW / 2 + 0.36, z: isMega ? -0.85 : 0,
        w: isMega ? 0.92 : 0.62, h: isMega ? 0.62 : 0.26, d: isMega ? 0.84 : 0.8,
        marking: isMega ? 'USB-B' : 'USB-C',
        description: { en: 'Connects to your PC for 5V power, code upload, and live Serial Monitor debugging.', hinglish: 'Computer se 5V power, code upload aur Serial Monitor ke liye USB port.' },
        quizHint: { en: 'Silver USB connector on the left edge.', hinglish: 'Left edge par silver USB connector.' },
        assemblable: true,
      },
      {
        id: 'main-brain',
        name: isEsp ? `${board.shortName} Wireless Module` : `${board.mcu} Processor`,
        shortLabel: isEsp ? 'RF Module' : 'Main MCU',
        kind: isEsp ? 'rf-shield' : 'mcu-qfp',
        x: isEsp ? 1.05 : 0.35, z: 0,
        w: isEsp ? 1.58 : 1.05, h: isEsp ? 0.26 : 0.16, d: isEsp ? 1.48 : 1.05,
        marking: board.shortName.slice(0, 10).toUpperCase(),
        description: { en: `The core silicon (${board.mcu}) running at ${board.clock} that executes your firmware and manages every pin.`, hinglish: `Board ka main dimaag (${board.mcu}, ${board.clock}) jo tumhara code chalata hai.` },
        quizHint: { en: isEsp ? 'Brushed metal RF shield box on the board.' : 'Main square black processor chip near the center.', hinglish: isEsp ? 'Board par bada silver metal RF shield.' : 'Center ke paas main square black IC.' },
        assemblable: true,
      },
    );

    if (isCamera) {
      parts.push(
        {
          id: 'ov2640-lens',
          name: 'OV2640 2MP Camera Lens',
          shortLabel: 'Camera Lens',
          kind: 'camera-lens',
          x: -0.78, z: 0, w: 0.85, h: 0.56, d: 0.85,
          description: { en: '2-megapixel color image sensor for Wi-Fi video streaming and edge AI face detection.', hinglish: '2MP lens jo live Wi-Fi video stream aur AI face detection karta hai.' },
          quizHint: { en: 'Dark cylindrical camera lens near the center-left.', hinglish: 'Center-left me gol camera lens.' },
          assemblable: true,
        },
        {
          id: 'sd-slot',
          name: 'MicroSD Card Slot',
          shortLabel: 'MicroSD',
          kind: 'sd-slot',
          x: -1.7, z: 0.72, w: 0.85, h: 0.18, d: 0.75,
          description: { en: 'Saves captured photos, timelapse videos, and AI logs directly onto a memory card.', hinglish: 'Photos aur sensor data memory card me save karne ka slot.' },
          quizHint: { en: 'Flat silver card tray near the lower-left.', hinglish: 'Lower-left me flat silver card slot.' },
          assemblable: true,
        },
      );
    } else {
      parts.push({
        id: 'crystal-osc',
        name: 'Quartz Timing Crystal',
        shortLabel: 'Crystal',
        kind: 'crystal',
        x: -0.78, z: -0.42, w: 0.52, h: 0.16, d: 0.26,
        marking: 'XTAL',
        description: { en: 'Keeps clock cycles, PWM frequency, and UART baud rates rock-steady.', hinglish: 'Clock speed, delay() aur serial communication ki exact timing set rakhta hai.' },
        quizHint: { en: 'Small oval silver metal crystal capsule.', hinglish: 'Chhota oval silver metal capsule.' },
        assemblable: true,
      });
    }

    parts.push(
      {
        id: 'vreg',
        name: `${board.logicVoltage}V Voltage Regulator`,
        shortLabel: `${board.logicVoltage}V Reg`,
        kind: 'regulator',
        x: -1.12, z: 0.55, w: 0.48, h: 0.18, d: 0.38,
        marking: `${board.logicVoltage}V`,
        description: { en: `Regulates incoming USB or VIN supply into a clean ${board.logicVoltage}V logic rail.`, hinglish: `Incoming power ko clean ${board.logicVoltage}V logic rail me convert karta hai.` },
        quizHint: { en: 'Black power regulator IC near the left edge.', hinglish: 'Left edge ke paas chhoti black regulator chip.' },
        assemblable: true,
      },
      {
        id: 'rst-btn',
        name: 'Reset Push Button',
        shortLabel: 'Reset',
        kind: 'reset-btn',
        x: -1.62, z: -0.58, w: 0.3, h: 0.18, d: 0.3,
        description: { en: 'Instantly restarts your running sketch without unplugging power.', hinglish: 'Power nikale bina program ko turant restart karta hai.' },
        quizHint: { en: 'Tiny tactile push button near the USB port.', hinglish: 'USB port ke paas chhota reset button.' },
        assemblable: true,
      },
      {
        id: 'header-a',
        name: 'Upper I/O Pin Header',
        shortLabel: 'Top Pins',
        kind: isMega ? 'header-female' : 'header-male',
        x: 0.15, z: -pcbD / 2 + 0.2, w: pcbW - 1.1, h: 0.38, d: 0.24,
        description: { en: `Primary ${board.logicVoltage}V digital, PWM, and communication header pins.`, hinglish: `${board.logicVoltage}V digital, PWM aur sensor communication pins.` },
        quizHint: { en: 'Pin header strip running along the top edge.', hinglish: 'Top edge par lambi pin header patti.' },
        assemblable: false,
      },
      {
        id: 'header-b',
        name: 'Lower Power & Sensor Header',
        shortLabel: 'Bottom Pins',
        kind: isMega ? 'header-female' : 'header-male',
        x: 0.15, z: pcbD / 2 - 0.2, w: pcbW - 1.1, h: 0.38, d: 0.24,
        description: { en: 'Power rails (3V3/5V/GND), analog ADC inputs, and I2C bus pins.', hinglish: 'Power rails (3V3/5V/GND), analog aur I2C pins.' },
        quizHint: { en: 'Pin header strip running along the bottom edge.', hinglish: 'Bottom edge par lambi pin header patti.' },
        assemblable: false,
      },
      {
        id: 'status-led',
        name: 'Onboard Status LED',
        shortLabel: 'Status LED',
        kind: 'led-smd',
        x: pcbW / 2 - 0.52, z: -pcbD / 2 + 0.56, w: 0.22, h: 0.12, d: 0.16,
        color: '#26C485',
        description: { en: 'Confirms healthy power delivery and responds to built-in LED sketches.', hinglish: 'Power OK aur onboard test blink dikhane wali SMD LED.' },
        quizHint: { en: 'Small glowing emerald indicator LED near the right edge.', hinglish: 'Right edge ke paas chamakti hui chhoti green LED.' },
        assemblable: false,
      },
    );
  }

  return {
    boardId: board.id,
    maker: board.family.toUpperCase(),
    year: isEsp || board.id.includes('gaming') ? '2024' : '2023',
    difficulty: isMobo || isSbc ? 'Intermediate' : 'Beginner',
    tagline: {
      en: board.summary.en.split('.')[0] || board.connectivity,
      hinglish: board.summary.hinglish.split('!')[0] || board.connectivity,
    },
    pcbW,
    pcbD,
    pcbColor: board.pcbColor,
    silkTitle: board.shortName.toUpperCase(),
    silkSub: `${board.clock} · ${board.logicVoltage}V`,
    inShort: {
      en: board.summary.en,
      hinglish: board.summary.hinglish,
    },
    specs: [
      { label: 'Processor / MCU', value: board.mcu },
      { label: 'Clock Speed', value: board.clock },
      { label: 'Voltage & Logic', value: board.voltage },
      { label: 'Connectivity', value: board.connectivity },
      { label: 'Exposed Pins', value: `${board.pins.length} interactive workbench pins` },
      { label: 'Category', value: board.category.toUpperCase() },
    ],
    strengths: [
      { en: `Designed around ${board.mcu} with ${board.connectivity}.`, hinglish: `${board.mcu} aur ${board.connectivity} ke saath modern hardware builds ke liye ready.` },
      { en: `Clean ${board.logicVoltage}V logic pins ready for instant simulation and step-by-step wiring.`, hinglish: `${board.logicVoltage}V pins par sensors, LEDs aur actuators safely test karo.` },
    ],
    watchOut: [
      { en: `Match external sensor logic to ${board.logicVoltage}V and never short power rails to GND.`, hinglish: `Sensors ko ${board.logicVoltage}V logic ke hisab se connect karo aur power ko GND se short mat hone do.` },
    ],
    firstCode: {
      title: `${board.shortName} Starter Sketch`,
      language: isSbc ? 'Python' : 'Arduino C++',
      code: isSbc
        ? `import time\n\nprint("${board.shortName} ready on ${board.clock}")\nwhile True:\n    print("GPIO heartbeat ON")\n    time.sleep(1)`
        : `// ${board.name}\nvoid setup() {\n  Serial.begin(115200);\n  Serial.println("${board.shortName} Ready!");\n}\n\nvoid loop() {\n  delay(500);\n}`,
    },
    whereItShines: [
      { title: 'Interactive Sensor Node', detail: { en: `Read live analog & digital sensors on ${board.shortName}.`, hinglish: `${board.shortName} par sensors jodkar live readings dekho.` } },
      { title: 'PWM Motor & Servo Control', detail: { en: 'Drive servos, fans, or transistor-switched DC loads.', hinglish: 'Servo, fan ya transistor motor driver control karo.' } },
      { title: 'Real-Time Serial Telemetry', detail: { en: 'Stream live pin voltages and diagnostics over Serial.', hinglish: 'Serial monitor par live diagnostics dekho.' } },
    ],
    facts: [
      { en: `${board.name} brings ${board.connectivity} together in a compact, workbench-ready layout.`, hinglish: `${board.name} me ${board.connectivity} ek compact workbench layout me milta hai.` },
    ],
    parts,
  };
}

export function getBoardAnatomy(board: BoardSpec): BoardLessonProfile {
  return PROFILES[board.id] ?? buildGeneratedProfile(board);
}
