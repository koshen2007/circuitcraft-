import express from 'express';
import { GoogleGenAI, Type } from '@google/genai';
import {
  buildFallbackBotReply,
  buildFallbackCustomBoard,
  fetchFallbackHardwareSearch,
} from './hardwareFallback.ts';

export const MODEL = process.env.GEMINI_MODEL?.trim() || 'gemini-4-hydrogen';
const FALLBACK_PUBLIC_MODEL = 'gemini-2.5-flash';

export function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (
    !apiKey ||
    apiKey === 'MY_GEMINI_API_KEY' ||
    apiKey.startsWith('PASTE_') ||
    apiKey.startsWith('YOUR_') ||
    apiKey.length < 16
  ) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function generateWithModelFallback(
  ai: GoogleGenAI,
  params: Omit<Parameters<GoogleGenAI['models']['generateContent']>[0], 'model'>,
) {
  try {
    return await ai.models.generateContent({ model: MODEL, ...params });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    const shouldRetryPublic =
      MODEL !== FALLBACK_PUBLIC_MODEL && /404|not found|unsupported|not supported/i.test(msg);
    if (!shouldRetryPublic) throw err;
    return await ai.models.generateContent({ model: FALLBACK_PUBLIC_MODEL, ...params });
  }
}

const VALID_COMPONENT_TYPES = [
  'led-red',
  'led-green',
  'led-blue',
  'resistor-220',
  'resistor-1k',
  'resistor-10k',
  'transistor-npn',
  'transistor-pnp',
  'mosfet-n',
  'mosfet-p',
  'transistor-darlington',
  'transistor-igbt',
  'transistor-jfet',
  'diode',
  'button',
  'potentiometer',
  'battery-9v',
  'battery-liion',
  'battery-lipo-3s',
  'battery-aa-pack',
  'solar-panel',
  'dc-motor',
  'cooling-fan',
  'servo',
  'buzzer',
  'relay',
  'bldc-motor',
  'esc-30a',
  'mpu6050',
  'l298n-driver',
  'tt-gear-motor',
  'rf-receiver',
  'joystick',
  'ultrasonic',
  'dht11',
  'ldr',
  'pir-sensor',
  'gas-sensor',
  'ir-sensor',
  'soil-sensor',
  'oled',
  'lcd-16x2',
  'seven-segment',
  'ir-remote',
  'ac-bulb',
  'breadboard-rail',
] as const;

const COMPONENT_PIN_REFERENCE = `
Available component typeIds and their exact pinIds:
- transistor-npn: C, B, E
- transistor-pnp: E, B, C
- mosfet-n: G, D, S
- mosfet-p: G, D, S
- transistor-darlington (TIP122): B, C, E
- transistor-igbt: G, C, E
- transistor-jfet: D, S, G
- diode: A, K
- led-red, led-green, led-blue: A (+), K (-)
- resistor-220, resistor-1k, resistor-10k: T1, T2
- button: IN, OUT
- potentiometer: VCC, SIG, GND
- battery-9v, battery-liion, battery-lipo-3s, battery-aa-pack, solar-panel: POS, NEG
- dc-motor: M+, M-
- cooling-fan: POS, NEG
- servo: VCC, PWM, GND
- buzzer: SIG, GND
- relay: VCC, IN, GND
- bldc-motor (Drone Propeller): PWR, GND
- esc-30a (Drone ESC): BAT+, PWM, OUT, GND
- mpu6050 (Drone Gyro): VCC, GND, SCL, SDA
- l298n-driver (RC Car Driver): VCC, IN1, OUT1, GND
- tt-gear-motor (RC Wheel): M+, M-
- rf-receiver (RC Remote): VCC, CH1, GND
- joystick: VCC, VRX, GND
- ultrasonic: VCC, TRIG, ECHO, GND
- dht11: VCC, DATA, GND
- ldr, pir-sensor, ir-sensor: VCC, OUT, GND
- gas-sensor, soil-sensor: VCC, AO, GND
- oled: GND, VCC, SCL, SDA
- lcd-16x2: GND, VCC, SDA, SCL
- seven-segment: VCC, GND
- ir-remote: OUT, GND, VCC
- ac-bulb: L, N
- breadboard-rail: P1, P2, P3, P4, P5
`;

const BOARD_CATALOG_REFERENCE = `
Built-in boardIds and their key pinIds:
- esp32-devkit: 3V3, GND1, D15, D2, D4, RX2, TX2, D5, D18, D19, VIN, GND2, D13, D12, D14, D27, D26, D25, D22, D21
- esp32-s3-ai: 3V3, GND1, D4, D5, D6, D7, D15, D16, D17, D18, VIN, GND2, D13, D12, D11, D10, D9, D8, D48, D2
- esp32-cam: 5V, GND1, D12, D13, D15, D14, D2, 3V3, GND2, D4, D16, U0R, U0T, D0
- esp32-c3-mini: D5, D6, D7, D8, D9, D10, D20, 5V, GND1, 3V3, D4, D3, D2, GND2
- esp32-c6-matter: 3V3, GND1, D0, D1, D2, D4, D5, D6, 5V, GND2, D13, D18, D19, D20, D8, D7
- arduino-uno: 3V3, 5V, GND1, VIN, A0, A1, A4, A5, GND2, D13, D11, D10, D9, D8, D6, D4, D2
- arduino-nano: D13, 3V3, A0, A1, A4, A5, 5V, GND1, D12, D9, D6, D5, D4, D3, D2, GND2
- arduino-mega: 5V, 3V3, GND1, A0, A1, A2, SDA, SCL, GND2, D13, D9, D8, D5, D4, D2, D22, D24
- esp8266-nodemcu: A0, 3V3, GND1, VIN, D0, D5, D6, D1, D2, D3, D4, D7, D8, GND2
- raspberry-pi-4: 3V3, GPIO2, GPIO3, GPIO4, GND1, GPIO17, GPIO27, GPIO22, 5V, GND2, GPIO14, GPIO15, GPIO18, GPIO23, GPIO24, GPIO25
- raspberry-pi-pico: GP0, GP1, GND1, GP2, GP3, GP4, GP5, GP15, VBUS, 3V3, GND2, GP28, GP27, GP26, GP16, GP14
- jetson-orin-nano: 3V3, SDA, SCL, GND1, GPIO17, GPIO27, GPIO22, 5V, GND2, TXD, RXD, PWM0, PWM1, GPIO24
- stm32-bluepill: 3V3, GND1, PC13, PA0, PA1, PA8, PA9, PA10, 5V, GND2, PB6, PB7, PB8, PB9, PB12, PB13
- pc-atx-motherboard: 5VSB, 12V_FAN, FAN_PWM, GND1, USB_5V, USB_GND, PWR_LED+, PWR_LED-, PWR_SW+, PWR_SW-, SPKR+, SPKR-
- gaming-atx-mobo: 12V_CPU, CPU_PWM, 5V_ARGB, ARGB_D, GND1, USB_5V, PWR_LED+, PWR_LED-, PWR_SW+, PWR_SW-, SPKR+, GND2
`;

function extractGroundingSources(
  response: { candidates?: Array<{ groundingMetadata?: { groundingChunks?: Array<{ web?: { uri?: string; title?: string } }> } }> },
): Array<{ title: string; uri: string }> {
  const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
  const seen = new Set<string>();
  const sources: Array<{ title: string; uri: string }> = [];
  for (const chunk of chunks) {
    const uri = chunk?.web?.uri?.trim();
    if (!uri || !/^https?:\/\//i.test(uri) || seen.has(uri)) continue;
    seen.add(uri);
    let title = chunk?.web?.title?.trim() || '';
    if (!title) {
      try {
        title = new URL(uri).hostname.replace(/^www\./, '');
      } catch {
        title = uri;
      }
    }
    sources.push({ title: title.slice(0, 120), uri });
    if (sources.length >= 6) break;
  }
  return sources;
}

/** Creates the Express application hosting CircuitCraft's `/api/*` endpoints. */
export function createApiApp(): express.Express {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      model: MODEL,
      geminiConfigured: Boolean(createGeminiClient()),
    });
  });

  // Live Google Search Grounded Hardware Datasheet, Price & Spec Lookup
  app.post('/api/search/hardware', async (req, res) => {
    const { query, languageName = 'Hinglish', boardName = '' } = req.body ?? {};
    if (!query || typeof query !== 'string' || !query.trim()) {
      res.status(400).json({ error: 'Please enter a hardware search query.' });
      return;
    }

    const ai = createGeminiClient();
    if (!ai) {
      const fallback = await fetchFallbackHardwareSearch(query.trim(), languageName, boardName);
      res.json(fallback);
      return;
    }

    try {
      const response = await generateWithModelFallback(ai, {
        contents: `Hardware search query: "${query.trim()}"${boardName ? `\nActive workbench board: ${boardName}` : ''}`,
        config: {
          systemInstruction: `You are CircuitCraft Hardware Search, powered by live Google Search grounding.
Respond in ${languageName}.
Give crisp, up-to-date, accurate hardware datasheet facts, pinout highlights, typical India/global price range when relevant, and practical safety tips (voltage levels, resistors, power draw).
Use short scannable bullet points (4–7 lines max). Keep it genuinely useful for makers, students, and robotics engineers.`,
          tools: [{ googleSearch: {} }],
        },
      });

      const answer = (response.text ?? '').trim();
      const sources = extractGroundingSources(response);
      res.json({
        answer: answer || 'No search summary returned. Try refining your hardware query.',
        sources,
        mode: 'gemini',
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unexpected server error';
      res.status(500).json({ error: `Web Search error: ${msg}` });
    }
  });

  // Multilingual Hardware Mentor Bot + Structured Circuit Blueprint Generator + Optional Web Search Grounding
  app.post('/api/bot/chat', async (req, res) => {
    const {
      message,
      languageName = 'Hinglish',
      boardId = 'esp32-devkit',
      boardName = 'ESP32 DevKit V1',
      boardPins = [],
      useWebSearch = false,
    } = req.body ?? {};

    if (!message || typeof message !== 'string' || !message.trim()) {
      res.status(400).json({ error: 'Please enter a question or circuit idea.' });
      return;
    }

    const ai = createGeminiClient();
    if (!ai) {
      const fallback = await buildFallbackBotReply({
        message: message.trim(),
        languageName,
        boardId,
        boardName,
        useWebSearch: Boolean(useWebSearch),
      });
      res.json(fallback);
      return;
    }

    if (useWebSearch) {
      try {
        const response = await generateWithModelFallback(ai, {
          contents: `User live web question: "${message.trim()}"
Current workbench board: ${boardName} (id: ${boardId})`,
          config: {
            systemInstruction: `You are CircuitCraft Buddy with live Google Search enabled.
Write your entire answer in ${languageName}.
Give verified, current hardware facts, datasheet numbers, prices, or firmware updates in 4–6 clear beginner-friendly bullet points. Always mention safe voltage/resistor rules where relevant.`,
            tools: [{ googleSearch: {} }],
          },
        });

        const sources = extractGroundingSources(response);
        res.json({
          reply: (response.text ?? '').trim() || 'Could not retrieve live web details right now.',
          sources,
        });
        return;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Unexpected server error';
        res.status(500).json({ error: `Live Web Mentor error: ${msg}` });
        return;
      }
    }

    try {
      const response = await generateWithModelFallback(ai, {
        contents: `User question/request: "${message.trim()}"
Current workbench board: ${boardName} (id: ${boardId})
Current board pins: ${Array.isArray(boardPins) ? boardPins.join(', ') : ''}`,
        config: {
          systemInstruction: `You are CircuitCraft Buddy, a warm, super-simple electronics & coding mentor teaching absolute beginners (like a helpful senior friend!).
CRITICAL LANGUAGE RULE: Write your entire "reply" and all blueprint text ("title", "subtitle", step "title", "instruction", "whyItMatters") in ${languageName}.
STYLE RULE: Explain things like you're talking to a total beginner — short 3-5 bullet points, real-life analogies (e.g., Resistor = speed breaker, Transistor = electronic tap/switch, Ground = return pipe), zero scary jargon! If the user asks about C, C++, or Python code, break each line down in simple words. Always mention safety (220Ω resistor for LEDs, 1kΩ base resistor + transistor for motors, 3.3V vs 5V logic).

If the user asks to build, wire, design, or connect a circuit/project, set includeBlueprint=true and populate "blueprint" using ONLY valid boardIds, valid component typeIds, and exact pinIds listed below so the user can load and simulate it immediately!
Place component x coordinates between 340 and 710 and y coordinates between 60 and 300 with at least 135px spacing so parts do not overlap.
If the user only asks a pure conceptual or coding question (without wanting a new circuit loaded), set includeBlueprint=false.

${BOARD_CATALOG_REFERENCE}
${COMPONENT_PIN_REFERENCE}`,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: {
                type: Type.STRING,
                description: 'Clear, helpful response in the requested language with practical step-by-step electronics advice.',
              },
              includeBlueprint: {
                type: Type.BOOLEAN,
                description: 'True when returning a loadable interactive circuit blueprint.',
              },
              blueprint: {
                type: Type.OBJECT,
                properties: {
                  boardId: { type: Type.STRING },
                  title: { type: Type.STRING },
                  subtitle: { type: Type.STRING },
                  codeLanguage: { type: Type.STRING },
                  codeSnippet: { type: Type.STRING },
                  activeGpioPins: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  components: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        instanceId: { type: Type.STRING },
                        typeId: { type: Type.STRING },
                        label: { type: Type.STRING },
                        x: { type: Type.NUMBER },
                        y: { type: Type.NUMBER },
                        controlValue: { type: Type.NUMBER },
                      },
                      required: ['instanceId', 'typeId', 'label', 'x', 'y'],
                    },
                  },
                  wires: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        fromNodeId: { type: Type.STRING },
                        fromPinId: { type: Type.STRING },
                        toNodeId: { type: Type.STRING },
                        toPinId: { type: Type.STRING },
                        color: { type: Type.STRING },
                      },
                      required: ['fromNodeId', 'fromPinId', 'toNodeId', 'toPinId', 'color'],
                    },
                  },
                  steps: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        title: { type: Type.STRING },
                        instruction: { type: Type.STRING },
                        whyItMatters: { type: Type.STRING },
                        fromNodeId: { type: Type.STRING },
                        fromPinId: { type: Type.STRING },
                        toNodeId: { type: Type.STRING },
                        toPinId: { type: Type.STRING },
                        wireColor: { type: Type.STRING },
                      },
                      required: [
                        'title',
                        'instruction',
                        'whyItMatters',
                        'fromNodeId',
                        'fromPinId',
                        'toNodeId',
                        'toPinId',
                        'wireColor',
                      ],
                    },
                  },
                },
                required: [
                  'boardId',
                  'title',
                  'subtitle',
                  'components',
                  'wires',
                  'steps',
                  'codeLanguage',
                  'codeSnippet',
                  'activeGpioPins',
                ],
              },
            },
            required: ['reply', 'includeBlueprint'],
          },
        },
      });

      const raw = (response.text ?? '{}').trim();
      const parsed = JSON.parse(raw);

      // Sanitize blueprint component typeIds so unknown types never crash SVG rendering
      if (parsed.includeBlueprint && parsed.blueprint?.components) {
        const validSet = new Set<string>(VALID_COMPONENT_TYPES);
        parsed.blueprint.components = parsed.blueprint.components.filter((c: { typeId: string }) =>
          validSet.has(c.typeId),
        );
        if (!parsed.blueprint.components.length) {
          parsed.includeBlueprint = false;
        }
      }

      res.json({
        reply: parsed.reply ?? 'Sorry, I could not generate an answer. Please try again.',
        blueprint: parsed.includeBlueprint ? parsed.blueprint : undefined,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unexpected server error';
      res.status(500).json({ error: `AI Mentor error: ${msg}` });
    }
  });

  // Dynamic Board / Motherboard Lookup for ANY board name the user types
  app.post('/api/bot/lookup-board', async (req, res) => {
    const { query, languageName = 'Hinglish' } = req.body ?? {};
    if (!query || typeof query !== 'string' || !query.trim()) {
      res.status(400).json({ error: 'Board name is required.' });
      return;
    }

    const ai = createGeminiClient();
    if (!ai) {
      res.json({
        board: buildFallbackCustomBoard(query.trim(), languageName),
        mode: 'template-fallback',
      });
      return;
    }

    try {
      const response = await generateWithModelFallback(ai, {
        contents: `Generate an accurate, practical pinout specification for this hardware board or motherboard: "${query.trim()}"`,
        config: {
          systemInstruction: `You are an electronics hardware database generator.
Given any microcontroller, single-board computer, or PC motherboard name (e.g., ESP32-S3, Teensy 4.1, Arduino Leonardo, Jetson Nano, Micro:bit, BeagleBone Black, ASUS B650 ATX), return its real hardware specifications and 16 key header pins (8 on leftPins, 8 on rightPins) including at least one power pin (role="power"), two ground pins (role="gnd"), and real GPIO/PWM/I2C/Analog/header pins.
Write the "summary" field in ${languageName}.
Choose an authentic dark PCB hex color for pcbColor (e.g., "#18181B", "#006D77", "#166534", "#1E3A8A", "#7F1D1D", "#0F172A").`,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              shortName: { type: Type.STRING },
              family: { type: Type.STRING },
              category: { type: Type.STRING, description: 'One of: microcontroller, sbc, motherboard' },
              voltage: { type: Type.STRING },
              logicVoltage: { type: Type.NUMBER },
              mcu: { type: Type.STRING },
              clock: { type: Type.STRING },
              connectivity: { type: Type.STRING },
              pcbColor: { type: Type.STRING },
              summary: { type: Type.STRING },
              leftPins: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    label: { type: Type.STRING },
                    role: { type: Type.STRING, description: 'power, gnd, gpio, analog, pwm, i2c, spi, uart' },
                    description: { type: Type.STRING },
                  },
                  required: ['id', 'label', 'role', 'description'],
                },
              },
              rightPins: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    label: { type: Type.STRING },
                    role: { type: Type.STRING, description: 'power, gnd, gpio, analog, pwm, i2c, spi, uart' },
                    description: { type: Type.STRING },
                  },
                  required: ['id', 'label', 'role', 'description'],
                },
              },
            },
            required: [
              'name',
              'shortName',
              'family',
              'category',
              'voltage',
              'logicVoltage',
              'mcu',
              'clock',
              'connectivity',
              'pcbColor',
              'summary',
              'leftPins',
              'rightPins',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      const safeId =
        'custom-' +
        String(parsed.shortName || query)
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '') +
        '-' +
        Date.now().toString(36);

      const width = parsed.category === 'motherboard' || parsed.category === 'sbc' ? 248 : 186;
      const height = 320;
      const leftRaw = Array.isArray(parsed.leftPins) ? parsed.leftPins.slice(0, 8) : [];
      const rightRaw = Array.isArray(parsed.rightPins) ? parsed.rightPins.slice(0, 8) : [];

      const validRoles = new Set(['power', 'gnd', 'gpio', 'analog', 'pwm', 'i2c', 'spi', 'uart']);
      const normalizeRole = (r: string) => (validRoles.has(r) ? r : 'gpio');

      const pins = [
        ...leftRaw.map((p: { id: string; label: string; role: string; description: string }, idx: number) => ({
          id: p.id || `L${idx + 1}`,
          label: (p.label || p.id || `L${idx + 1}`).slice(0, 8),
          role: normalizeRole(p.role),
          x: 16,
          y: 78 + idx * 30,
          description: p.description || p.label,
        })),
        ...rightRaw.map((p: { id: string; label: string; role: string; description: string }, idx: number) => ({
          id: p.id || `R${idx + 1}`,
          label: (p.label || p.id || `R${idx + 1}`).slice(0, 8),
          role: normalizeRole(p.role),
          x: width - 16,
          y: 78 + idx * 30,
          description: p.description || p.label,
        })),
      ];

      res.json({
        board: {
          id: safeId,
          name: parsed.name || query.trim(),
          shortName: (parsed.shortName || query.trim()).slice(0, 16),
          family: parsed.family || 'Custom Hardware',
          category: ['microcontroller', 'sbc', 'motherboard'].includes(parsed.category)
            ? parsed.category
            : 'microcontroller',
          voltage: parsed.voltage || '3.3V / 5V',
          logicVoltage: Number(parsed.logicVoltage) || 3.3,
          mcu: parsed.mcu || 'Custom Processor',
          clock: parsed.clock || '100 MHz',
          connectivity: parsed.connectivity || 'GPIO · I2C · SPI',
          pcbColor: /^#[0-9a-fA-F]{6}$/.test(parsed.pcbColor || '') ? parsed.pcbColor : '#1E293B',
          pcbAccent: '#38BDF8',
          width,
          height,
          aliases: [query.toLowerCase().trim(), String(parsed.name || '').toLowerCase()],
          summary: {
            en: parsed.summary || `Interactive board pinout for ${parsed.name || query}.`,
            hinglish: parsed.summary || `${parsed.name || query} ka interactive pinout aur wiring board.`,
          },
          pins,
          isCustom: true,
        },
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unexpected server error';
      res.status(500).json({ error: `Board lookup failed: ${msg}` });
    }
  });

  return app;
}
