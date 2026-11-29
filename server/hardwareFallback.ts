import { BUILTIN_BOARDS } from '../src/data/boards.ts';
import { COMPONENT_CATALOG } from '../src/data/components.ts';
import { BUILTIN_MISSIONS } from '../src/data/missions.ts';
import type { BoardSpec, BotBlueprintPayload, CircuitMission } from '../src/types/hardware.ts';

function isHinglishOrIndic(languageName: string): boolean {
  const lower = languageName.toLowerCase();
  return (
    lower.includes('hinglish') ||
    lower.includes('hindi') ||
    lower.includes('urdu') ||
    lower.includes('marathi') ||
    lower.includes('gujarati') ||
    lower.includes('bengali')
  );
}

interface WikiSearchHit {
  title: string;
  snippet: string;
}

async function fetchWikipediaSummary(query: string): Promise<{
  title: string;
  extract: string;
  url: string;
} | null> {
  try {
    const searchUrl =
      'https://en.wikipedia.org/w/api.php?action=query&list=search&srlimit=3&format=json&origin=*&srsearch=' +
      encodeURIComponent(query);
    const searchRes = await fetch(searchUrl, {
      signal: AbortSignal.timeout(3500),
      headers: { 'User-Agent': 'CircuitCraft-Hardware-Lab/1.0' },
    });
    if (!searchRes.ok) return null;
    const searchJson = (await searchRes.json()) as {
      query?: { search?: WikiSearchHit[] };
    };
    const topHit = searchJson?.query?.search?.[0];
    if (!topHit?.title) return null;

    const summaryUrl =
      'https://en.wikipedia.org/api/rest_v1/page/summary/' +
      encodeURIComponent(topHit.title.replace(/ /g, '_'));
    const sumRes = await fetch(summaryUrl, {
      signal: AbortSignal.timeout(3500),
      headers: { 'User-Agent': 'CircuitCraft-Hardware-Lab/1.0' },
    });
    if (!sumRes.ok) {
      const cleanSnippet = topHit.snippet.replace(/<[^>]+>/g, '').trim();
      if (!cleanSnippet) return null;
      return {
        title: topHit.title,
        extract: cleanSnippet,
        url: `https://en.wikipedia.org/wiki/${encodeURIComponent(topHit.title.replace(/ /g, '_'))}`,
      };
    }
    const sumJson = (await sumRes.json()) as {
      title?: string;
      extract?: string;
      content_urls?: { desktop?: { page?: string } };
    };
    const extract = (sumJson.extract ?? '').trim();
    if (!extract) return null;
    return {
      title: sumJson.title || topHit.title,
      extract,
      url:
        sumJson.content_urls?.desktop?.page ||
        `https://en.wikipedia.org/wiki/${encodeURIComponent(topHit.title.replace(/ /g, '_'))}`,
    };
  } catch {
    return null;
  }
}

function findMatchingBoards(query: string): BoardSpec[] {
  const tokens = query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 2);
  if (tokens.length === 0) return [];
  return BUILTIN_BOARDS.map((b) => {
    const haystack = `${b.name} ${b.shortName} ${b.mcu} ${b.family} ${b.aliases.join(' ')}`.toLowerCase();
    const score = tokens.reduce((acc, tok) => (haystack.includes(tok) ? acc + 1 : acc), 0);
    return { b, score };
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.b);
}

function findMatchingComponents(query: string) {
  const tokens = query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 2);
  if (tokens.length === 0) return [];
  return COMPONENT_CATALOG.map((c) => {
    const haystack = `${c.name} ${c.shortName} ${c.typeId} ${c.category} ${c.summary.en}`.toLowerCase();
    const score = tokens.reduce((acc, tok) => (haystack.includes(tok) ? acc + 1 : acc), 0);
    return { c, score };
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.c);
}

/** Performs live web + verified local datasheet lookup when GEMINI_API_KEY is not configured. */
export async function fetchFallbackHardwareSearch(
  query: string,
  languageName: string,
  boardName: string,
): Promise<{
  answer: string;
  sources: Array<{ title: string; uri: string }>;
  mode: 'web-fallback';
}> {
  const hi = isHinglishOrIndic(languageName);
  const matchedBoards = findMatchingBoards(query);
  const matchedParts = findMatchingComponents(query);
  const wiki = await fetchWikipediaSummary(query);

  const lines: string[] = [];

  if (matchedBoards.length > 0) {
    const b = matchedBoards[0];
    lines.push(
      hi
        ? `• **${b.name}** (${b.mcu}, ${b.clock}): ${b.voltage} — Logic level ${b.logicVoltage}V.`
        : `• **${b.name}** (${b.mcu}, ${b.clock}): ${b.voltage} — ${b.logicVoltage}V logic.`,
    );
    lines.push(
      hi
        ? `• **Connectivity & Pins:** ${b.connectivity} (${b.pins.length} mapped header pins in CircuitCraft).`
        : `• **Connectivity & Pins:** ${b.connectivity} (${b.pins.length} mapped header pins).`,
    );
    lines.push(`• **Summary:** ${hi ? b.summary.hinglish : b.summary.en}`);
  }

  if (matchedParts.length > 0) {
    const c = matchedParts[0];
    const pinList = c.pins.map((p) => p.label).join(', ');
    lines.push(
      hi
        ? `• **${c.name} (${c.category}):** Pins: ${pinList}. ${c.summary.hinglish}`
        : `• **${c.name} (${c.category}):** Pins: ${pinList}. ${c.summary.en}`,
    );
  }

  if (wiki) {
    const shortExtract =
      wiki.extract.length > 340 ? wiki.extract.slice(0, 337).trimEnd() + '...' : wiki.extract;
    lines.push(`• **Web Reference (${wiki.title}):** ${shortExtract}`);
  }

  if (lines.length === 0) {
    lines.push(
      hi
        ? `• **"${query}"** ke liye direct datasheet / Google links niche diye hain${boardName ? ` (Active board: ${boardName})` : ''}.`
        : `• Direct datasheet and web search links for **"${query}"** are listed below${boardName ? ` (Active board: ${boardName})` : ''}.`,
    );
  }

  lines.push(
    hi
      ? `• **Safety Tip:** Hamesha common GND connect karein, LEDs ke saath 220Ω resistor aur 3.3V boards (ESP32/Pico) par 5V signals check karke lagayein.`
      : `• **Safety Tip:** Always share a common GND, use a 220Ω series resistor for LEDs, and verify 3.3V vs 5V logic compatibility.`,
  );

  const sources: Array<{ title: string; uri: string }> = [];
  if (wiki) {
    sources.push({ title: `Wikipedia: ${wiki.title}`, uri: wiki.url });
  }
  sources.push({
    title: `Google Search: ${query.slice(0, 42)}`,
    uri: `https://www.google.com/search?q=${encodeURIComponent(`${query} datasheet pinout specs`)}`,
  });
  sources.push({
    title: `AllDatasheet: ${query.slice(0, 36)}`,
    uri: `https://www.alldatasheet.com/view.jsp?Searchword=${encodeURIComponent(query)}`,
  });

  return {
    answer: lines.join('\n'),
    sources,
    mode: 'web-fallback',
  };
}

function missionToBlueprint(mission: CircuitMission, hi: boolean): BotBlueprintPayload {
  return {
    boardId: mission.boardId,
    title: hi ? mission.title.hinglish : mission.title.en,
    subtitle: hi ? mission.subtitle.hinglish : mission.subtitle.en,
    components: mission.components.map((c) => ({
      instanceId: c.instanceId,
      typeId: c.typeId,
      label: c.label,
      x: c.x,
      y: c.y,
      controlValue: c.controlValue,
    })),
    wires: mission.targetWires.map((w) => ({
      fromNodeId: w.from.nodeId,
      fromPinId: w.from.pinId,
      toNodeId: w.to.nodeId,
      toPinId: w.to.pinId,
      color: w.color,
    })),
    steps: mission.steps.map((s) => ({
      title: hi ? s.title.hinglish : s.title.en,
      instruction: hi ? s.instruction.hinglish : s.instruction.en,
      whyItMatters: hi ? s.whyItMatters.hinglish : s.whyItMatters.en,
      fromNodeId: s.from.nodeId,
      fromPinId: s.from.pinId,
      toNodeId: s.to.nodeId,
      toPinId: s.to.pinId,
      wireColor: s.wireColor,
    })),
    codeLanguage: mission.codeLanguage,
    codeSnippet: mission.codeSnippet,
    activeGpioPins: [...mission.activeGpioPins],
  };
}

function findBestMissionForPrompt(prompt: string, boardId: string): CircuitMission | null {
  const lower = prompt.toLowerCase();
  const tokens = lower.split(/[^a-z0-9]+/).filter((t) => t.length >= 2);
  let best: { mission: CircuitMission; score: number } | null = null;

  for (const m of BUILTIN_MISSIONS) {
    const haystack = [
      m.title.en,
      m.title.hinglish,
      m.subtitle.en,
      m.subtitle.hinglish,
      m.hardwareSkill || '',
      m.boardId,
      ...m.components.map((c) => `${c.typeId} ${c.label}`),
    ]
      .join(' ')
      .toLowerCase();

    let score = 0;
    for (const tok of tokens) {
      if (haystack.includes(tok)) score += 2;
    }
    if (m.boardId === boardId && score > 0) score += 2;
    if (score > (best?.score ?? 0)) {
      best = { mission: m, score };
    }
  }
  return best && best.score >= 2 ? best.mission : null;
}

/** Smart hardware mentor & blueprint assistant fallback when GEMINI_API_KEY is not set. */
export async function buildFallbackBotReply(params: {
  message: string;
  languageName: string;
  boardId: string;
  boardName: string;
  useWebSearch?: boolean;
}): Promise<{
  reply: string;
  blueprint?: BotBlueprintPayload;
  sources?: Array<{ title: string; uri: string }>;
  mode: 'web-fallback';
}> {
  const hi = isHinglishOrIndic(params.languageName);
  if (params.useWebSearch) {
    const web = await fetchFallbackHardwareSearch(
      params.message,
      params.languageName,
      params.boardName,
    );
    return {
      reply: web.answer,
      sources: web.sources,
      mode: 'web-fallback',
    };
  }

  const q = params.message.toLowerCase();
  const wantsBuild =
    /build|wire|circuit|connect|make|design|banao|jodo|lagao|load|blink|alarm|fan|drone|car|servo|sensor|led|relay|oled|lcd|motor/i.test(
      q,
    );

  const matchedMission = findBestMissionForPrompt(params.message, params.boardId);
  if (wantsBuild && matchedMission) {
    const bp = missionToBlueprint(matchedMission, hi);
    const reply = hi
      ? `Main **${bp.title}** circuit ready kar diya hai (${bp.components.length} parts, ${bp.wires.length} wires)!\n• Niche **"${bp.steps.length} steps"** follow karke wire kar sakte ho ya **"Workbench par Load Karo"** dabao.\n• Safety rule: LED ke saath 220Ω resistor aur motor/fan ke saath transistor + common GND zaroor check karein.`
      : `I prepared the **${bp.title}** interactive circuit (${bp.components.length} parts, ${bp.wires.length} wires)!\n• Click **"Load Circuit on Workbench"** below to simulate it immediately.\n• Always keep GND common and use proper current-limiting resistors.`;
    return { reply, blueprint: bp, mode: 'web-fallback' };
  }

  const matchedParts = findMatchingComponents(params.message);
  if (matchedParts.length > 0) {
    const part = matchedParts[0];
    const pinSummary = part.pins.map((p) => `${p.label} (${p.role})`).join(', ');
    const reply = hi
      ? `**${part.name}** ke baare me simple guide:\n• **Kaam:** ${part.summary.hinglish}\n• **Pins:** ${pinSummary}\n• **Tip (${params.boardName}):** Hamesha pehle GND common jodo aur voltage rating check karo.`
      : `Quick guide for **${part.name}**:\n• **Role:** ${part.summary.en}\n• **Pins:** ${pinSummary}\n• **Tip (${params.boardName}):** Always share a common GND and verify voltage compatibility.`;
    return { reply, mode: 'web-fallback' };
  }

  const matchedBoards = findMatchingBoards(params.message);
  if (matchedBoards.length > 0) {
    const b = matchedBoards[0];
    const reply = hi
      ? `**${b.name}** (${b.mcu} @ ${b.clock}):\n• **Logic Voltage:** ${b.voltage} (${b.logicVoltage}V)\n• **Interfaces:** ${b.connectivity}\n• ${b.summary.hinglish}`
      : `**${b.name}** (${b.mcu} @ ${b.clock}):\n• **Logic Voltage:** ${b.voltage} (${b.logicVoltage}V)\n• **Interfaces:** ${b.connectivity}\n• ${b.summary.en}`;
    return { reply, mode: 'web-fallback' };
  }

  if (q.includes('code') || q.includes('python') || q.includes('c++') || q.includes('blink')) {
    const reply = hi
      ? `Hardware coding bilkul simple hai (**${params.boardName}**):\n1. **Setup:** Pin ko output set karo (\`pinMode(13, OUTPUT)\` ya \`Pin(2, Pin.OUT)\`).\n2. **ON/OFF:** \`digitalWrite(13, HIGH)\` se power do, \`LOW\` se band karo.\n3. **Timing:** \`delay(500)\` ya \`time.sleep(0.5)\` se blink speed control hoti hai.\n• Code tab me **"Learn Code"** kholkar line-by-line practice kar sakte ho!`
      : `Hardware coding comes down to 3 building blocks (**${params.boardName}**):\n1. **Setup:** Configure a pin as output (\`pinMode(13, OUTPUT)\` or \`Pin(2, Pin.OUT)\`).\n2. **Control:** Drive HIGH/LOW with \`digitalWrite\` or \`.value()\`, or PWM for motor speed.\n3. **Loop & Timing:** Add \`delay()\` or \`time.sleep()\` and test live inside the **Code** tab!`;
    return { reply, mode: 'web-fallback' };
  }

  const fallbackMission =
    BUILTIN_MISSIONS.find((m) => m.boardId === params.boardId) ?? BUILTIN_MISSIONS[0];
  const reply = hi
    ? `**${params.boardName}** ke liye ready guide:\n• Kisi bhi circuit ko banane ke liye puchho (jaise *"LED blink circuit"*, *"Ultrasonic alarm"*, *"Cooling fan transistor"*, ya *"OLED sensor"*).\n• LED ke saath hamesha **220Ω resistor** aur motor ke saath **Transistor + Diode** lagao.\n• Live Google datasheet search ke liye upar **Web** toggle ON kar sakte ho!`
    : `Quick guide for **${params.boardName}**:\n• Ask me to build any circuit (e.g. *"LED blink circuit"*, *"Ultrasonic alarm"*, *"Cooling fan with transistor"*, or *"OLED sensor"*).\n• Always use a **220Ω resistor** with LEDs and a **transistor** for motors/fans.\n• Toggle **Web** above for live web hardware lookups.`;
  return {
    reply,
    blueprint: wantsBuild ? missionToBlueprint(fallbackMission, hi) : undefined,
    mode: 'web-fallback',
  };
}

/** Generates a practical 16-pin interactive board spec when GEMINI_API_KEY is not configured. */
export function buildFallbackCustomBoard(query: string, languageName: string): BoardSpec {
  const hi = isHinglishOrIndic(languageName);
  const trimmed = query.trim();
  const lower = trimmed.toLowerCase();

  const existing = findMatchingBoards(trimmed);
  if (existing.length > 0 && trimmed.length <= 24) {
    const base = existing[0];
    return {
      ...base,
      id: `custom-${base.id}-${Date.now().toString(36)}`,
      name: `${trimmed} (Lab Spec)`,
      shortName: trimmed.slice(0, 16),
      aliases: [lower, base.name.toLowerCase()],
      isCustom: true,
    };
  }

  const isMobo = /atx|motherboard|mobo|b650|b550|z790|x670|asus|msi|gigabyte|asrock|ryzen|intel/i.test(
    lower,
  );
  const isSbc = /pi|jetson|orange|radxa|rock|beagle|banana|sbc|linux/i.test(lower);
  const category: BoardSpec['category'] = isMobo
    ? 'motherboard'
    : isSbc
      ? 'sbc'
      : 'microcontroller';
  const is5v = /uno|mega|nano|leonardo|attiny|5v|atx|motherboard/i.test(lower);
  const logicVoltage = is5v ? 5 : 3.3;
  const voltage = isMobo ? '12V / 5VSB / 3.3V' : is5v ? '5V (7–12V VIN)' : '3.3V (5V USB)';
  const pcbColor = isMobo
    ? '#18181B'
    : isSbc
      ? '#166534'
      : lower.includes('arduino')
        ? '#006D77'
        : lower.includes('stm32')
          ? '#1E3A8A'
          : '#1E293B';

  const width = category === 'motherboard' || category === 'sbc' ? 248 : 186;
  const height = 320;

  const leftLabels: Array<{ id: string; label: string; role: BoardSpec['pins'][number]['role']; description: string }> = isMobo
    ? [
        { id: '5VSB', label: '5VSB', role: 'power', description: '5V Standby Rail' },
        { id: '12V_FAN', label: '12V_FAN', role: 'power', description: '12V Cooling Fan Supply' },
        { id: 'FAN_PWM', label: 'FAN_PWM', role: 'pwm', description: '4-pin PWM Fan Speed' },
        { id: 'GND1', label: 'GND1', role: 'gnd', description: 'Chassis Ground' },
        { id: 'USB_5V', label: 'USB_5V', role: 'power', description: 'Internal USB 5V Header' },
        { id: 'ARGB_D', label: 'ARGB_D', role: 'gpio', description: '5V Addressable RGB Data' },
        { id: 'SDA', label: 'SMB_SDA', role: 'i2c', description: 'SMBus / I2C Data' },
        { id: 'SCL', label: 'SMB_SCL', role: 'i2c', description: 'SMBus / I2C Clock' },
      ]
    : [
        { id: '3V3', label: '3V3', role: 'power', description: '3.3V Regulated Power' },
        { id: '5V', label: '5V', role: 'power', description: '5V USB / VBUS Power' },
        { id: 'GND1', label: 'GND1', role: 'gnd', description: 'Common Ground' },
        { id: 'D2', label: 'D2', role: 'gpio', description: 'Digital GPIO 2 / Boot' },
        { id: 'D4', label: 'D4', role: 'gpio', description: 'Digital GPIO 4' },
        { id: 'D5', label: 'D5', role: 'pwm', description: 'PWM Output Pin' },
        { id: 'A0', label: 'A0', role: 'analog', description: 'Analog ADC Input' },
        { id: 'A1', label: 'A1', role: 'analog', description: 'Analog ADC Input 1' },
      ];

  const rightLabels: Array<{ id: string; label: string; role: BoardSpec['pins'][number]['role']; description: string }> = isMobo
    ? [
        { id: 'PWR_SW+', label: 'PWR_SW+', role: 'gpio', description: 'Front Panel Power Switch +' },
        { id: 'PWR_LED+', label: 'PWR_LED+', role: 'gpio', description: 'Power Status LED +' },
        { id: 'RESET+', label: 'RESET+', role: 'gpio', description: 'Reset Switch +' },
        { id: 'GND2', label: 'GND2', role: 'gnd', description: 'Front Panel Ground' },
        { id: 'SPKR+', label: 'SPKR+', role: 'pwm', description: 'POST Buzzer Signal +' },
        { id: 'UART_TX', label: 'TX', role: 'uart', description: 'Debug UART TX' },
        { id: 'UART_RX', label: 'RX', role: 'uart', description: 'Debug UART RX' },
        { id: 'TPM_SPI', label: 'SPI_CS', role: 'spi', description: 'SPI Header Chip Select' },
      ]
    : [
        { id: 'D13', label: 'D13', role: 'gpio', description: 'Onboard LED / GPIO 13' },
        { id: 'D12', label: 'D12', role: 'spi', description: 'SPI MISO / GPIO 12' },
        { id: 'D11', label: 'D11', role: 'pwm', description: 'PWM / SPI MOSI' },
        { id: 'D9', label: 'D9', role: 'pwm', description: 'PWM Servo / Motor Control' },
        { id: 'SDA', label: 'SDA', role: 'i2c', description: 'I2C Data Line' },
        { id: 'SCL', label: 'SCL', role: 'i2c', description: 'I2C Clock Line' },
        { id: 'TX', label: 'TX', role: 'uart', description: 'UART Serial Transmit' },
        { id: 'GND2', label: 'GND2', role: 'gnd', description: 'Common Ground' },
      ];

  return {
    id: `custom-${lower.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'board'}-${Date.now().toString(36)}`,
    name: trimmed,
    shortName: trimmed.slice(0, 16),
    family: isMobo ? 'Custom ATX Motherboard' : isSbc ? 'Custom Single-Board PC' : 'Custom MCU Board',
    category,
    voltage,
    logicVoltage,
    mcu: isMobo ? 'Chipset Controller' : isSbc ? 'Quad-Core ARM SoC' : `${trimmed.slice(0, 14)} MCU`,
    clock: isMobo ? '3.5+ GHz' : isSbc ? '1.5–2.4 GHz' : '160 MHz',
    connectivity: isMobo ? 'PCIe · SATA · USB · FAN PWM' : 'GPIO · I2C · SPI · UART · PWM',
    pcbColor,
    pcbAccent: '#38BDF8',
    width,
    height,
    aliases: [lower],
    summary: {
      en: `Interactive ${trimmed} pinout generated with ${logicVoltage}V logic rails, I2C, PWM, and common GND headers.`,
      hinglish: `${trimmed} ka interactive pinout ready hai (${logicVoltage}V logic, I2C, PWM aur common GND pins ke saath).`,
    },
    pins: [
      ...leftLabels.map((p, idx) => ({ ...p, x: 16, y: 78 + idx * 30 })),
      ...rightLabels.map((p, idx) => ({ ...p, x: width - 16, y: 78 + idx * 30 })),
    ],
    isCustom: true,
  };
}

