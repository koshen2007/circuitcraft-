import { getComponentSpec } from '../data/components';
import type {
  BoardSpec,
  ComponentSimState,
  LanguageCode,
  PlacedComponent,
  SimulationResult,
  Wire,
} from '../types/hardware';

export type ConsoleSeverity = 'error' | 'warning' | 'success' | 'info';

export interface ConsoleLogEntry {
  id: string;
  timestamp: string;
  severity: ConsoleSeverity;
  code: string;
  title: string;
  detail: string;
  hint?: string;
  componentId?: string;
}

export interface SimulationConsoleLabels {
  title: string;
  subtitleRunning: string;
  subtitleStandby: string;
  filterAll: string;
  filterErrors: string;
  filterWarnings: string;
  filterEvents: string;
  clearBtn: string;
  collapseBtn: string;
  expandBtn: string;
  emptyStandby: string;
  emptyFiltered: string;
  healthyBadge: string;
  fixPrefix: string;
  errorsUnit: string;
  warningsUnit: string;
}

type LangPack = Record<'hinglish' | 'en' | 'hi' | 'es' | 'fr' | 'ar', string>;

function pickConsoleLang(lang: LanguageCode, pack: LangPack): string {
  if (lang === 'hinglish') return pack.hinglish;
  if (lang === 'hi' || lang === 'mr' || lang === 'gu' || lang === 'bn' || lang === 'ta' || lang === 'te' || lang === 'ur') {
    return lang === 'hi' ? pack.hi : pack.hinglish;
  }
  if (lang === 'es') return pack.es;
  if (lang === 'fr') return pack.fr;
  if (lang === 'ar') return pack.ar;
  return pack.en;
}

export function formatConsoleTime(date = new Date()): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

export function getSimulationConsoleLabels(lang: LanguageCode): SimulationConsoleLabels {
  return {
    title: pickConsoleLang(lang, {
      hinglish: 'Simulation Console',
      en: 'Simulation Console',
      hi: 'सिमुलेशन कंसोल',
      es: 'Consola de Simulación',
      fr: 'Console de Simulation',
      ar: 'وحدة تحكم المحاكاة',
    }),
    subtitleRunning: pickConsoleLang(lang, {
      hinglish: 'Live electrical diagnostics & component state',
      en: 'Live electrical diagnostics & component state',
      hi: 'लाइव इलेक्ट्रिकल डायग्नोस्टिक्स और पार्ट्स की स्थिति',
      es: 'Diagnóstico eléctrico y estado en tiempo real',
      fr: 'Diagnostics électriques et état en temps réel',
      ar: 'التشخيص الكهربائي المباشر وحالة المكونات',
    }),
    subtitleStandby: pickConsoleLang(lang, {
      hinglish: 'Standby — circuit check karne ke liye Run dabao',
      en: 'Standby — press Run to inspect live electrical flow',
      hi: 'स्टैंडबाय — लाइव सर्किट जाँचने के लिए Run दबाएँ',
      es: 'En espera — pulsa Ejecutar para inspeccionar el circuito',
      fr: 'En veille — lancez la simulation pour inspecter le circuit',
      ar: 'في وضع الاستعداد — اضغط تشغيل لفحص الدائرة',
    }),
    filterAll: pickConsoleLang(lang, {
      hinglish: 'All',
      en: 'All',
      hi: 'सभी',
      es: 'Todo',
      fr: 'Tout',
      ar: 'الكل',
    }),
    filterErrors: pickConsoleLang(lang, {
      hinglish: 'Errors',
      en: 'Errors',
      hi: 'त्रुटियाँ',
      es: 'Errores',
      fr: 'Erreurs',
      ar: 'أخطاء',
    }),
    filterWarnings: pickConsoleLang(lang, {
      hinglish: 'Warnings',
      en: 'Warnings',
      hi: 'चेतावनी',
      es: 'Avisos',
      fr: 'Alertes',
      ar: 'تحذيرات',
    }),
    filterEvents: pickConsoleLang(lang, {
      hinglish: 'Events',
      en: 'Events',
      hi: 'इवेंट्स',
      es: 'Eventos',
      fr: 'Événements',
      ar: 'الأحداث',
    }),
    clearBtn: pickConsoleLang(lang, {
      hinglish: 'Clear',
      en: 'Clear',
      hi: 'साफ़ करें',
      es: 'Limpiar',
      fr: 'Effacer',
      ar: 'مسح',
    }),
    collapseBtn: pickConsoleLang(lang, {
      hinglish: 'Hide',
      en: 'Hide',
      hi: 'छुपाएँ',
      es: 'Ocultar',
      fr: 'Masquer',
      ar: 'إخفاء',
    }),
    expandBtn: pickConsoleLang(lang, {
      hinglish: 'Show',
      en: 'Show',
      hi: 'दिखाएँ',
      es: 'Mostrar',
      fr: 'Afficher',
      ar: 'إظهار',
    }),
    emptyStandby: pickConsoleLang(lang, {
      hinglish: 'Run Simulation dabate hi yahaan electrical errors, voltage warnings aur live part updates dikhenge.',
      en: 'Press Run Simulation to see electrical errors, voltage warnings, and real-time component changes here.',
      hi: 'इलेक्ट्रिकल त्रुटियाँ, वोल्टेज चेतावनी और लाइव कंपोनेंट बदलाव देखने के लिए सिमुलेशन चलाएँ।',
      es: 'Pulsa Ejecutar Simulación para ver errores eléctricos, avisos de voltaje y cambios en tiempo real.',
      fr: 'Lancez la simulation pour afficher les erreurs électriques, alertes de tension et changements d’état.',
      ar: 'اضغط تشغيل المحاكاة لعرض الأخطاء الكهربائية وتحذيرات الجهد وتغيرات المكونات.',
    }),
    emptyFiltered: pickConsoleLang(lang, {
      hinglish: 'Is filter me abhi koi log entry nahi hai.',
      en: 'No log entries match this filter yet.',
      hi: 'इस फ़िल्टर में अभी कोई लॉग नहीं है।',
      es: 'No hay registros para este filtro.',
      fr: 'Aucune entrée ne correspond à ce filtre.',
      ar: 'لا توجد سجلات مطابقة لهذا الفلتر.',
    }),
    healthyBadge: pickConsoleLang(lang, {
      hinglish: 'Healthy',
      en: 'Healthy',
      hi: 'स्वस्थ',
      es: 'Correcto',
      fr: 'Sain',
      ar: 'سليم',
    }),
    fixPrefix: pickConsoleLang(lang, {
      hinglish: 'Fix:',
      en: 'Fix:',
      hi: 'समाधान:',
      es: 'Solución:',
      fr: 'Correctif :',
      ar: 'الحل:',
    }),
    errorsUnit: pickConsoleLang(lang, {
      hinglish: 'err',
      en: 'err',
      hi: 'त्रुटि',
      es: 'err',
      fr: 'err',
      ar: 'خطأ',
    }),
    warningsUnit: pickConsoleLang(lang, {
      hinglish: 'warn',
      en: 'warn',
      hi: 'चेतावनी',
      es: 'aviso',
      fr: 'alerte',
      ar: 'تحذير',
    }),
  };
}

function getConnectedPinIds(instanceId: string, wires: Wire[]): Set<string> {
  const connected = new Set<string>();
  for (const w of wires) {
    if (w.from.nodeId === instanceId) connected.add(w.from.pinId);
    if (w.to.nodeId === instanceId) connected.add(w.to.pinId);
  }
  return connected;
}

function isPassiveOrSource(typeId: PlacedComponent['typeId']): boolean {
  return (
    typeId.startsWith('resistor-') ||
    typeId === 'diode' ||
    typeId === 'button' ||
    typeId === 'potentiometer' ||
    typeId === 'breadboard-rail' ||
    typeId.startsWith('battery-') ||
    typeId === 'solar-panel' ||
    typeId === 'ir-remote'
  );
}

function isFiveVoltModule(typeId: PlacedComponent['typeId']): boolean {
  return typeId === 'ultrasonic' || typeId === 'relay' || typeId === 'servo' || typeId === 'gas-sensor';
}

export interface AnalyzeIssuesInput {
  board: BoardSpec;
  components: PlacedComponent[];
  wires: Wire[];
  simulation: SimulationResult;
  lang: LanguageCode;
  timestamp: string;
}

/**
 * Pure diagnostic inspector that converts electrical state & wiring topology into
 * clear, beginner-friendly error and warning entries in the selected language.
 */
export function analyzeCircuitConsoleIssues(input: AnalyzeIssuesInput): ConsoleLogEntry[] {
  const { board, components, wires, simulation, lang, timestamp } = input;
  const entries: ConsoleLogEntry[] = [];

  // 1. Short Circuit (highest priority — even if simulation auto-halted)
  if (simulation.shortCircuit) {
    entries.push({
      id: `issue-SHORT_CIRCUIT`,
      timestamp,
      severity: 'error',
      code: 'SHORT_CIRCUIT',
      title: pickConsoleLang(lang, {
        hinglish: 'Short Circuit Detected — Power Cut!',
        en: 'Short Circuit Detected — Power Cut!',
        hi: 'शॉर्ट सर्किट मिला — पावर बंद!',
        es: 'Cortocircuito detectado — ¡Energía cortada!',
        fr: 'Court-circuit détecté — Alimentation coupée !',
        ar: 'تم اكتشاف قصر كهربائي — تم فصل الطاقة!',
      }),
      detail: pickConsoleLang(lang, {
        hinglish: '5V / 3.3V / Battery (+) seedha GND (-) se jud gaya hai. Bina resistance ke current seedha ground me jaakar board ko damage kar sakta hai.',
        en: 'A power rail (5V / 3.3V / Battery +) is connected directly to GND (-). Without a load or resistor, excessive current can damage the board.',
        hi: 'पावर रेल (5V / 3.3V / बैटरी +) सीधे GND (-) से जुड़ी है। बिना रेजिस्टर के अत्यधिक करंट बोर्ड को नुकसान पहुँचा सकता है।',
        es: 'Una línea de alimentación está conectada directamente a GND. Sin resistencia, la corriente excesiva puede dañar la placa.',
        fr: 'Un rail d’alimentation est relié directement à GND. Sans résistance, le courant excessif peut endommager la carte.',
        ar: 'خط الطاقة متصل مباشرة بالأرضي GND مما قد يتلف اللوحة.',
      }),
      hint: pickConsoleLang(lang, {
        hinglish: 'Power aur GND ko seedha jodne wala jumper wire click karke hatao, phir component + resistor ke through jodo.',
        en: 'Click and remove the jumper wire linking VCC directly to GND, then route power through your component and a resistor.',
        hi: 'VCC और GND को सीधे जोड़ने वाला तार हटाएँ और कंपोनेंट व रेजिस्टर के माध्यम से जोड़ें।',
        es: 'Elimina el cable que une VCC directamente con GND y conecta a través de tu componente.',
        fr: 'Supprimez le fil reliant directement VCC à GND et passez par un composant avec résistance.',
        ar: 'احذف السلك الذي يربط VCC مباشرة بـ GND ثم مرر الطاقة عبر المكون والمقاومة.',
      }),
    });
  }

  if (!simulation.isRunning) {
    return entries;
  }

  // 2. Zero wires connected while running
  if (wires.length === 0) {
    entries.push({
      id: 'issue-NO_WIRES',
      timestamp,
      severity: 'warning',
      code: 'NO_WIRES',
      title: pickConsoleLang(lang, {
        hinglish: 'Koi Wire Connected Nahi Hai',
        en: 'No Wires Connected Yet',
        hi: 'अभी कोई तार नहीं जुड़ा है',
        es: 'Aún no hay cables conectados',
        fr: 'Aucun fil connecté',
        ar: 'لا توجد أسلاك متصلة بعد',
      }),
      detail: pickConsoleLang(lang, {
        hinglish: `${board.shortName} on hai (${board.voltage}), lekin kisi bhi component tak current nahi pahunch raha.`,
        en: `${board.shortName} is powered (${board.voltage}), but no jumper wires are carrying power or signals to your components.`,
        hi: `${board.shortName} चालू है (${board.voltage}), लेकिन अभी किसी कंपोनेंट तक करंट नहीं जा रहा।`,
        es: `${board.shortName} está encendida (${board.voltage}), pero no hay cables conectados a los componentes.`,
        fr: `${board.shortName} est alimentée (${board.voltage}), mais aucun fil ne relie vos composants.`,
        ar: `اللوحة ${board.shortName} تعمل (${board.voltage}) ولكن لا توجد أسلاك موصلة بالمكونات.`,
      }),
      hint: pickConsoleLang(lang, {
        hinglish: 'Pins par click karke wires jodo ya toolbar ka "Auto-Wire" button use karo.',
        en: 'Click any two pins to draw a jumper wire, or use the Auto-Wire button in the toolbar.',
        hi: 'तार जोड़ने के लिए किसी भी दो पिन पर क्लिक करें या टूलबार में Auto-Wire दबाएँ।',
        es: 'Haz clic en dos pines para cablear o usa el botón Auto-Wire.',
        fr: 'Cliquez sur deux broches pour câbler ou utilisez Auto-Wire.',
        ar: 'انقر على أي دبوسين للتوصيل أو استخدم زر التوصيل التلقائي.',
      }),
    });
    return entries;
  }

  // 3. Map simulator diagnostics (overcurrent, motor direct GPIO, I2C, solar, ESC)
  const seenCodes = new Set<string>();
  for (const diag of simulation.diagnostics) {
    if (diag.code === 'SHORT_CIRCUIT' || diag.code === 'CIRCUIT_OK' || diag.code === 'NO_WIRES') {
      continue;
    }

    if (diag.code === 'LED_OVERCURRENT') {
      const overLed = components.find((c) => simulation.componentStates[c.instanceId]?.overcurrent);
      const ledLabel = overLed?.label ?? 'LED';
      const key = `LED_OVERCURRENT-${overLed?.instanceId ?? 'any'}`;
      if (seenCodes.has(key)) continue;
      seenCodes.add(key);
      entries.push({
        id: `issue-${key}`,
        timestamp,
        severity: 'warning',
        code: 'LED_OVERCURRENT',
        componentId: overLed?.instanceId,
        title: pickConsoleLang(lang, {
          hinglish: `Voltage / Current Warning: ${ledLabel} bina Resistor ke!`,
          en: `Overcurrent Warning: ${ledLabel} Missing Series Resistor`,
          hi: `ओवरकरंट चेतावनी: ${ledLabel} बिना रेजिस्टर के जुड़ा है!`,
          es: `Aviso de sobrecorriente: ${ledLabel} sin resistencia`,
          fr: `Alerte surintensité : ${ledLabel} sans résistance`,
          ar: `تحذير تيار زائد: ${ledLabel} بدون مقاومة`,
        }),
        detail: pickConsoleLang(lang, {
          hinglish: `${ledLabel} par seedha ${board.logicVoltage}V aa raha hai. Real circuit me bina 220Ω resistor ke LED zyada current kheench kar jal jaati hai.`,
          en: `${ledLabel} is receiving ${board.logicVoltage}V directly without current limiting. On real hardware, excess current (>30 mA) will burn out the LED.`,
          hi: `${ledLabel} को सीधे ${board.logicVoltage}V मिल रहा है। असली हार्डवेयर में 220Ω रेजिस्टर के बिना LED जल सकती है।`,
          es: `${ledLabel} recibe ${board.logicVoltage}V directamente. Sin una resistencia de 220Ω, el LED puede quemarse.`,
          fr: `${ledLabel} reçoit ${board.logicVoltage}V directement. Sans résistance de 220Ω, la LED risque de griller.`,
          ar: `يتلقى ${ledLabel} جهد ${board.logicVoltage}V مباشرة بدون مقاومة 220Ω مما قد يحرقه.`,
        }),
        hint: pickConsoleLang(lang, {
          hinglish: 'GPIO/5V aur LED ke Anode (+) ke beech ek 220Ω resistor series me lagao.',
          en: 'Place a 220Ω resistor in series between the GPIO/power pin and the LED anode (+).',
          hi: 'GPIO/5V और LED के एनोड (+) के बीच 220Ω रेजिस्टर सीरीज में लगाएँ।',
          es: 'Coloca una resistencia de 220Ω en serie entre el pin GPIO y el ánodo (+) del LED.',
          fr: 'Ajoutez une résistance de 220Ω en série entre la broche GPIO et l’anode (+) de la LED.',
          ar: 'ضع مقاومة 220Ω على التوالي بين منفذ GPIO والطرف الموجب (+) للـ LED.',
        }),
      });
    } else if (diag.code === 'MOTOR_DIRECT_GPIO') {
      if (seenCodes.has('MOTOR_DIRECT_GPIO')) continue;
      seenCodes.add('MOTOR_DIRECT_GPIO');
      entries.push({
        id: 'issue-MOTOR_DIRECT_GPIO',
        timestamp,
        severity: 'warning',
        code: 'MOTOR_DIRECT_GPIO',
        title: pickConsoleLang(lang, {
          hinglish: 'GPIO Overload Warning: Motor ko Transistor Driver chahiye',
          en: 'GPIO Current Warning: Motor Wired Directly to Logic Pin',
          hi: 'GPIO ओवरलोड चेतावनी: मोटर को ट्रांजिस्टर ड्राइवर चाहिए',
          es: 'Aviso GPIO: El motor necesita un transistor o driver',
          fr: 'Alerte GPIO : Le moteur nécessite un transistor / driver',
          ar: 'تحذير منفذ GPIO: المحرك يحتاج إلى ترانزستور أو مشغل',
        }),
        detail: pickConsoleLang(lang, {
          hinglish: `${board.shortName} ka GPIO pin sirf ~20–40 mA de sakta hai, jabki DC motor 200 mA+ kheenchti hai.`,
          en: `${board.shortName} GPIO pins safely supply ~20–40 mA, while DC motors draw 200 mA+ and create inductive spikes.`,
          hi: `${board.shortName} का GPIO पिन केवल ~20–40 mA दे सकता है, जबकि DC मोटर 200 mA+ खींचती है।`,
          es: `Un pin GPIO solo entrega ~20–40 mA, mientras un motor DC consume más de 200 mA.`,
          fr: `Une broche GPIO ne fournit que ~20–40 mA alors qu’un moteur consomme plus de 200 mA.`,
          ar: `منفذ GPIO يعطي فقط 20-40 مللي أمبير بينما المحرك يسحب أكثر من 200 مللي أمبير.`,
        }),
        hint: pickConsoleLang(lang, {
          hinglish: 'Motor ko 5V/Battery se power do aur NPN Transistor, N-MOSFET ya L298N driver ke through switch karo.',
          en: 'Power the motor from 5V or a battery and switch it through an NPN transistor, N-MOSFET, or L298N driver.',
          hi: 'मोटर को 5V/बैटरी से पावर दें और NPN ट्रांजिस्टर, N-MOSFET या L298N ड्राइवर से नियंत्रित करें।',
          es: 'Alimenta el motor desde 5V/batería y contrólalo con un transistor NPN, MOSFET o driver L298N.',
          fr: 'Alimentez le moteur en 5V/batterie et pilotez-le via un transistor NPN, MOSFET ou L298N.',
          ar: 'غذّ المحرك من 5V أو بطارية وتحكم به عبر ترانزستور NPN أو MOSFET أو مشغل L298N.',
        }),
      });
    } else if (diag.code === 'I2C_MISSING_LINES') {
      if (seenCodes.has('I2C_MISSING_LINES')) continue;
      seenCodes.add('I2C_MISSING_LINES');
      entries.push({
        id: 'issue-I2C_MISSING_LINES',
        timestamp,
        severity: 'warning',
        code: 'I2C_MISSING_LINES',
        title: pickConsoleLang(lang, {
          hinglish: 'I2C Bus Incomplete (SDA / SCL Missing)',
          en: 'I2C Display Missing SDA / SCL Data Lines',
          hi: 'I2C बस अधूरी है (SDA / SCL तार बाकी हैं)',
          es: 'Bus I2C incompleto (falta SDA o SCL)',
          fr: 'Bus I2C incomplet (SDA / SCL manquants)',
          ar: 'ناقل I2C غير مكتمل (ينقص SDA أو SCL)',
        }),
        detail: pickConsoleLang(lang, {
          hinglish: 'Display ko power mil rahi hai, lekin data dikhane ke liye dono SDA aur SCL pins board se judne chahiye.',
          en: 'Your I2C display has power, but it cannot receive pixels or text until both SDA and SCL lines are wired.',
          hi: 'डिस्प्ले को पावर मिल रही है, लेकिन डेटा दिखाने के लिए SDA और SCL दोनों जुड़े होने चाहिए।',
          es: 'La pantalla tiene energía pero necesita las líneas SDA y SCL para mostrar datos.',
          fr: 'L’écran est alimenté mais requiert les lignes SDA et SCL pour afficher des données.',
          ar: 'الشاشة تعمل بالطاقة لكنها تحتاج توصيل SDA و SCL لعرض البيانات.',
        }),
        hint: pickConsoleLang(lang, {
          hinglish: 'Display ke SDA ko board ke SDA/A4 se aur SCL ko SCL/A5 se jodo.',
          en: 'Connect display SDA to board SDA (or A4) and SCL to board SCL (or A5).',
          hi: 'डिस्प्ले के SDA को बोर्ड के SDA/A4 से और SCL को SCL/A5 से जोड़ें।',
          es: 'Conecta SDA con SDA/A4 y SCL con SCL/A5 en la placa.',
          fr: 'Reliez SDA à SDA/A4 et SCL à SCL/A5 sur la carte.',
          ar: 'صل SDA بـ SDA/A4 و SCL بـ SCL/A5 على اللوحة.',
        }),
      });
    } else if (diag.code === 'SOLAR_LOW_SUN') {
      entries.push({
        id: 'issue-SOLAR_LOW_SUN',
        timestamp,
        severity: 'warning',
        code: 'SOLAR_LOW_SUN',
        title: pickConsoleLang(lang, {
          hinglish: 'Solar Panel Sunlight Low (<20%)',
          en: 'Low Solar Irradiance (<20%)',
          hi: 'सोलर पैनल पर धूप कम है (<20%)',
          es: 'Luz solar baja (<20%)',
          fr: 'Ensoleillement faible (<20%)',
          ar: 'إضاءة اللوح الشمسي منخفضة (<20%)',
        }),
        detail: pickConsoleLang(lang, {
          hinglish: 'Solar output voltage load chalane ke liye kam hai. Neeche slider se Sunlight % badhao.',
          en: 'Solar output voltage is too low to drive loads. Raise the Sunlight slider beneath the canvas.',
          hi: 'लोड चलाने के लिए सोलर वोल्टेज कम है। नीचे स्लाइडर से धूप बढ़ाएँ।',
          es: 'El voltaje solar es demasiado bajo. Sube el control de luz solar.',
          fr: 'La tension solaire est trop faible. Augmentez le curseur d’ensoleillement.',
          ar: 'جهد اللوح الشمسي منخفض جداً. ارفع شريط ضوء الشمس.',
        }),
      });
    } else if (diag.code === 'ESC_ZERO_THROTTLE') {
      entries.push({
        id: 'issue-ESC_ZERO_THROTTLE',
        timestamp,
        severity: 'info',
        code: 'ESC_ZERO_THROTTLE',
        title: pickConsoleLang(lang, {
          hinglish: 'ESC Armed — Throttle 0% par hai',
          en: 'ESC Armed at 0% Throttle',
          hi: 'ESC तैयार है — थ्रॉटल 0% पर है',
          es: 'ESC armado al 0% de aceleración',
          fr: 'ESC armé à 0% de gaz',
          ar: 'وحدة ESC جاهزة عند 0% سرعة',
        }),
        detail: pickConsoleLang(lang, {
          hinglish: 'Brushless motor ghumane ke liye neeche Throttle slider ko 15% se upar badhao.',
          en: 'Raise the Throttle slider above 15% to spin up the brushless motor.',
          hi: 'ब्रशलेस मोटर चलाने के लिए थ्रॉटल स्लाइडर को 15% से ऊपर बढ़ाएँ।',
          es: 'Sube el deslizador de aceleración por encima del 15% para girar el motor.',
          fr: 'Montez le curseur de gaz au-dessus de 15% pour faire tourner le moteur.',
          ar: 'ارفع شريط السرعة فوق 15% لتدوير المحرك.',
        }),
      });
    }
  }

  // 4. Beginner-friendly per-component electrical wiring diagnostics (Why isn't my part turning on?)
  for (const comp of components) {
    if (isPassiveOrSource(comp.typeId)) continue;
    const state = simulation.componentStates[comp.instanceId];
    if (!state || state.powered) continue;

    const spec = getComponentSpec(comp.typeId);
    const connectedPins = getConnectedPinIds(comp.instanceId, wires);

    if (connectedPins.size === 0) {
      entries.push({
        id: `issue-UNWIRED-${comp.instanceId}`,
        timestamp,
        severity: 'error',
        code: 'COMPONENT_UNWIRED',
        componentId: comp.instanceId,
        title: pickConsoleLang(lang, {
          hinglish: `${comp.label} connected nahi hai`,
          en: `${comp.label} is not wired`,
          hi: `${comp.label} किसी तार से जुड़ा नहीं है`,
          es: `${comp.label} no está conectado`,
          fr: `${comp.label} n’est pas câblé`,
          ar: `${comp.label} غير موصل بأي سلك`,
        }),
        detail: pickConsoleLang(lang, {
          hinglish: `${comp.label} par koi bhi jumper wire nahi laga hai, isliye yeh on nahi ho raha.`,
          en: `${comp.label} has no jumper wires attached, so current cannot reach it.`,
          hi: `${comp.label} पर कोई जम्पर तार नहीं लगा है, इसलिए यह चालू नहीं हो रहा।`,
          es: `${comp.label} no tiene cables conectados, por lo que no recibe corriente.`,
          fr: `${comp.label} n’a aucun fil branché et ne peut pas fonctionner.`,
          ar: `لا توجد أسلاك متصلة بـ ${comp.label} لذا لا يصله تيار.`,
        }),
        hint: pickConsoleLang(lang, {
          hinglish: `Iske power/signal aur GND pins ko ${board.shortName} se jodo.`,
          en: `Connect its power/signal and GND pins to ${board.shortName}.`,
          hi: `इसके पावर/सिग्नल और GND पिन को ${board.shortName} से जोड़ें।`,
          es: `Conecta sus pines de energía/señal y GND a ${board.shortName}.`,
          fr: `Reliez ses broches alimentation/signal et GND à ${board.shortName}.`,
          ar: `صل أطراف الطاقة/الإشارة و GND بـ ${board.shortName}.`,
        }),
      });
      continue;
    }

    const gndPin = spec.pins.find((p) => p.role === 'gnd');
    const powerOrSigPin = spec.pins.find(
      (p) => p.role === 'power' || p.role === 'signal' || p.role === 'pwm' || p.role === 'gpio',
    );

    if (gndPin && !connectedPins.has(gndPin.id)) {
      entries.push({
        id: `issue-NO_GND-${comp.instanceId}`,
        timestamp,
        severity: 'error',
        code: 'MISSING_GND',
        componentId: comp.instanceId,
        title: pickConsoleLang(lang, {
          hinglish: `${comp.label}: GND (${gndPin.label}) missing hai!`,
          en: `${comp.label}: Missing GND (${gndPin.label}) connection`,
          hi: `${comp.label}: GND (${gndPin.label}) तार नहीं जुड़ा है!`,
          es: `${comp.label}: Falta conexión a GND (${gndPin.label})`,
          fr: `${comp.label} : Connexion GND (${gndPin.label}) manquante`,
          ar: `${comp.label}: ينقص توصيل الأرضي GND (${gndPin.label})`,
        }),
        detail: pickConsoleLang(lang, {
          hinglish: `Current ko circuit poora karne ke liye return path (GND) chahiye. ${comp.label} ka "${gndPin.label}" pin khali hai.`,
          en: `Electricity needs a closed loop back to Ground. Pin "${gndPin.label}" on ${comp.label} is unconnected, so no current can flow.`,
          hi: `करंट को सर्किट पूरा करने के लिए GND वापसी रास्ता चाहिए। ${comp.label} का "${gndPin.label}" पिन खाली है।`,
          es: `La corriente necesita un retorno a tierra. El pin "${gndPin.label}" de ${comp.label} no está conectado.`,
          fr: `Le courant a besoin d’un retour vers la masse. La broche "${gndPin.label}" de ${comp.label} est libre.`,
          ar: `يحتاج التيار إلى مسار عودة للأرضي. الطرف "${gndPin.label}" غير متصل.`,
        }),
        hint: pickConsoleLang(lang, {
          hinglish: `${comp.label} ke "${gndPin.label}" pin ko ${board.shortName} ke kisi bhi GND pin se jodo.`,
          en: `Wire "${gndPin.label}" on ${comp.label} to any GND pin on ${board.shortName}.`,
          hi: `${comp.label} के "${gndPin.label}" पिन को ${board.shortName} के किसी भी GND पिन से जोड़ें।`,
          es: `Conecta "${gndPin.label}" de ${comp.label} a cualquier pin GND de ${board.shortName}.`,
          fr: `Connectez "${gndPin.label}" de ${comp.label} à une broche GND de ${board.shortName}.`,
          ar: `صل "${gndPin.label}" في ${comp.label} بأي دبوس GND في ${board.shortName}.`,
        }),
      });
    } else if (powerOrSigPin && !connectedPins.has(powerOrSigPin.id)) {
      entries.push({
        id: `issue-NO_PWR-${comp.instanceId}`,
        timestamp,
        severity: 'error',
        code: 'MISSING_POWER',
        componentId: comp.instanceId,
        title: pickConsoleLang(lang, {
          hinglish: `${comp.label}: Power/Signal (${powerOrSigPin.label}) missing hai!`,
          en: `${comp.label}: Missing Power/Signal (${powerOrSigPin.label})`,
          hi: `${comp.label}: पावर/सिग्नल (${powerOrSigPin.label}) नहीं जुड़ा है!`,
          es: `${comp.label}: Falta alimentación o señal (${powerOrSigPin.label})`,
          fr: `${comp.label} : Alimentation / signal (${powerOrSigPin.label}) manquant`,
          ar: `${comp.label}: ينقص توصيل الطاقة أو الإشارة (${powerOrSigPin.label})`,
        }),
        detail: pickConsoleLang(lang, {
          hinglish: `${comp.label} ko positive voltage ya control signal nahi mil raha kyunki "${powerOrSigPin.label}" pin unconnected hai.`,
          en: `${comp.label} has no positive supply or signal input because pin "${powerOrSigPin.label}" is unconnected.`,
          hi: `"${powerOrSigPin.label}" पिन न जुड़े होने के कारण ${comp.label} को वोल्टेज या सिग्नल नहीं मिल रहा।`,
          es: `${comp.label} no recibe voltaje ni señal porque "${powerOrSigPin.label}" está desconectado.`,
          fr: `${comp.label} ne reçoit ni tension ni signal car "${powerOrSigPin.label}" est débranché.`,
          ar: `لا يصل جهد أو إشارة إلى ${comp.label} لأن "${powerOrSigPin.label}" غير موصل.`,
        }),
        hint: pickConsoleLang(lang, {
          hinglish: `"${powerOrSigPin.label}" ko ${board.shortName} ke 5V / 3.3V ya active GPIO pin se jodo.`,
          en: `Connect "${powerOrSigPin.label}" to 5V / 3.3V or an active GPIO output on ${board.shortName}.`,
          hi: `"${powerOrSigPin.label}" को ${board.shortName} के 5V / 3.3V या सक्रिय GPIO पिन से जोड़ें।`,
          es: `Conecta "${powerOrSigPin.label}" a 5V / 3.3V o a un pin GPIO activo.`,
          fr: `Reliez "${powerOrSigPin.label}" au 5V / 3.3V ou à une broche GPIO active.`,
          ar: `صل "${powerOrSigPin.label}" بـ 5V / 3.3V أو منفذ GPIO نشط.`,
        }),
      });
    } else {
      entries.push({
        id: `issue-NO_SIGNAL-${comp.instanceId}`,
        timestamp,
        severity: 'warning',
        code: 'WAITING_FOR_SIGNAL',
        componentId: comp.instanceId,
        title: pickConsoleLang(lang, {
          hinglish: `${comp.label}: Wired hai, par abhi OFF / LOW hai`,
          en: `${comp.label}: Wired, waiting for HIGH signal or closed switch`,
          hi: `${comp.label}: जुड़ा है, लेकिन अभी सिग्नल LOW या स्विच बंद है`,
          es: `${comp.label}: Cableado, esperando señal HIGH o interruptor`,
          fr: `${comp.label} : Câblé, en attente d’un signal HIGH`,
          ar: `${comp.label}: موصل، بانتظار إشارة HIGH أو تشغيل المفتاح`,
        }),
        detail: pickConsoleLang(lang, {
          hinglish: `${comp.label} ke wires lage hain, lekin iska controlling GPIO pin LOW (0V) par hai ya beech ka button/transistor band hai.`,
          en: `${comp.label} is wired, but its driving GPIO pin is currently LOW (0V) or a switch/transistor in its path is open.`,
          hi: `${comp.label} के तार लगे हैं, लेकिन इसका GPIO पिन LOW (0V) पर है या बीच का स्विच बंद है।`,
          es: `${comp.label} está cableado, pero su GPIO está en LOW (0V) o un interruptor está abierto.`,
          fr: `${comp.label} est câblé mais sa broche GPIO est à LOW (0V) ou un interrupteur est ouvert.`,
          ar: `المكون موصل لكن منفذ GPIO منخفض (0V) أو المفتاح مفتوح.`,
        }),
        hint: pickConsoleLang(lang, {
          hinglish: 'Neeche Live Bar me GPIO pin ko HIGH (1) karo ya sensor/button trigger karo.',
          en: 'Toggle its GPIO pin HIGH (1) in the Live Bar below, or trigger the controlling sensor/button.',
          hi: 'नीचे लाइव बार में GPIO पिन को HIGH (1) करें या बटन/सेंसर दबाएँ।',
          es: 'Activa el pin GPIO a HIGH (1) en la barra inferior o pulsa el botón.',
          fr: 'Passez la broche GPIO à HIGH (1) ci-dessous ou activez le capteur/bouton.',
          ar: 'فعّل منفذ GPIO إلى HIGH (1) في الشريط السفلي أو اضغط المفتاح.',
        }),
      });
    }
  }

  // 5. Logic Voltage Advisory (3.3V board paired with 5V sensor/actuator)
  if (board.logicVoltage <= 3.3) {
    const fiveVoltPart = components.find(
      (c) => isFiveVoltModule(c.typeId) && getConnectedPinIds(c.instanceId, wires).size > 0,
    );
    if (fiveVoltPart) {
      entries.push({
        id: `issue-VOLTAGE_3V3-${fiveVoltPart.instanceId}`,
        timestamp,
        severity: 'warning',
        code: 'LOGIC_VOLTAGE_3V3',
        componentId: fiveVoltPart.instanceId,
        title: pickConsoleLang(lang, {
          hinglish: `3.3V Logic Note: ${board.shortName} + ${fiveVoltPart.label}`,
          en: `3.3V Logic Voltage Note: ${board.shortName} + ${fiveVoltPart.label}`,
          hi: `3.3V लॉजिक चेतावनी: ${board.shortName} + ${fiveVoltPart.label}`,
          es: `Aviso de lógica 3.3V: ${board.shortName} + ${fiveVoltPart.label}`,
          fr: `Note logique 3.3V : ${board.shortName} + ${fiveVoltPart.label}`,
          ar: `ملاحظة جهد 3.3V: ${board.shortName} + ${fiveVoltPart.label}`,
        }),
        detail: pickConsoleLang(lang, {
          hinglish: `${board.shortName} ke GPIO pins 3.3V logic par kaam karte hain, jabki ${fiveVoltPart.label} 5V module hai. Real hardware par 5V signal seedha 3.3V pin me mat bhejo.`,
          en: `${board.shortName} uses 3.3V GPIO logic, whereas ${fiveVoltPart.label} is typically a 5V module. Avoid feeding 5V echo/return signals directly into 3.3V pins on real hardware.`,
          hi: `${board.shortName} के GPIO पिन 3.3V लॉजिक पर चलते हैं जबकि ${fiveVoltPart.label} 5V मॉड्यूल है। असली बोर्ड पर 5V सिग्नल सीधे 3.3V पिन में न भेजें।`,
          es: `${board.shortName} usa lógica de 3.3V mientras ${fiveVoltPart.label} opera a 5V. Usa un divisor de voltaje en hardware real.`,
          fr: `${board.shortName} utilise une logique 3.3V alors que ${fiveVoltPart.label} fonctionne en 5V. Utilisez un pont diviseur sur matériel réel.`,
          ar: `تعمل منافذ ${board.shortName} بجهد 3.3V بينما ${fiveVoltPart.label} يعمل بجهد 5V. استخدم مقسم جهد على اللوحة الحقيقية.`,
        }),
        hint: pickConsoleLang(lang, {
          hinglish: 'Real circuit me ECHO/Signal return pin par 1kΩ + 2kΩ voltage divider ya logic level shifter lagao.',
          en: 'On real hardware, use a 1kΩ/2kΩ voltage divider or a bidirectional 3.3V↔5V logic level shifter.',
          hi: 'असली सर्किट में 1kΩ/2kΩ वोल्टेज डिवाइडर या लॉजिक लेवल शिफ्टर का उपयोग करें।',
          es: 'En hardware real usa un divisor de voltaje 1kΩ/2kΩ o un conversor de nivel lógico.',
          fr: 'Sur matériel réel, utilisez un pont diviseur 1kΩ/2kΩ ou un convertisseur de niveau logique.',
          ar: 'استخدم مقسم جهد 1kΩ/2kΩ أو محول مستوى منطقي في الدائرة الحقيقية.',
        }),
      });
    }
  }

  return entries;
}

function describeComponentStateChange(
  comp: PlacedComponent,
  nextState: ComponentSimState,
  lang: LanguageCode,
): { title: string; detail: string; severity: ConsoleSeverity } {
  const reading = nextState.displayText ? ` (${nextState.displayText})` : '';
  if (nextState.active) {
    return {
      severity: 'success',
      title: pickConsoleLang(lang, {
        hinglish: `${comp.label} ACTIVE${reading}`,
        en: `${comp.label} ACTIVE${reading}`,
        hi: `${comp.label} सक्रिय${reading}`,
        es: `${comp.label} ACTIVO${reading}`,
        fr: `${comp.label} ACTIF${reading}`,
        ar: `${comp.label} نشط${reading}`,
      }),
      detail: pickConsoleLang(lang, {
        hinglish: `${comp.label} ko sahi power & signal mil raha hai aur yeh kaam kar raha hai${reading}.`,
        en: `${comp.label} is powered and operating normally${reading}.`,
        hi: `${comp.label} को सही पावर और सिग्नल मिल रहा है और यह काम कर रहा है${reading}।`,
        es: `${comp.label} recibe energía y funciona con normalidad${reading}.`,
        fr: `${comp.label} est alimenté et fonctionne normalement${reading}.`,
        ar: `يعمل ${comp.label} بشكل طبيعي مع طاقة وإشارة صحيحة${reading}.`,
      }),
    };
  }

  if (nextState.powered) {
    return {
      severity: 'info',
      title: pickConsoleLang(lang, {
        hinglish: `${comp.label} Standby${reading}`,
        en: `${comp.label} Standby${reading}`,
        hi: `${comp.label} स्टैंडबाय${reading}`,
        es: `${comp.label} En espera${reading}`,
        fr: `${comp.label} En veille${reading}`,
        ar: `${comp.label} استعداد${reading}`,
      }),
      detail: pickConsoleLang(lang, {
        hinglish: `${comp.label} powered hai par abhi trigger/threshold ke bahar hai${reading}.`,
        en: `${comp.label} is powered on but currently idle / below trigger threshold${reading}.`,
        hi: `${comp.label} में पावर है लेकिन अभी यह निष्क्रिय/सीमा से बाहर है${reading}।`,
        es: `${comp.label} tiene energía pero está inactivo${reading}.`,
        fr: `${comp.label} est alimenté mais actuellement au repos${reading}.`,
        ar: `${comp.label} موصل بالطاقة ولكنه غير مفعل حالياً${reading}.`,
      }),
    };
  }

  return {
    severity: 'info',
    title: pickConsoleLang(lang, {
      hinglish: `${comp.label} OFF`,
      en: `${comp.label} OFF`,
      hi: `${comp.label} बंद (OFF)`,
      es: `${comp.label} APAGADO`,
      fr: `${comp.label} ÉTEINT`,
      ar: `${comp.label} متوقف`,
    }),
    detail: pickConsoleLang(lang, {
      hinglish: `${comp.label} ab off ho gaya hai (current band).`,
      en: `${comp.label} turned off (no current flowing).`,
      hi: `${comp.label} अब बंद हो गया है।`,
      es: `${comp.label} se apagó (sin flujo de corriente).`,
      fr: `${comp.label} s’est éteint (aucun courant).`,
      ar: `توقف ${comp.label} (لا يوجد تدفق للتيار).`,
    }),
  };
}

export interface DiffConsoleEventsInput {
  prevSim: SimulationResult | null;
  nextSim: SimulationResult;
  prevIssueKeys: Set<string>;
  board: BoardSpec;
  components: PlacedComponent[];
  wires: Wire[];
  lang: LanguageCode;
  timestamp: string;
  seqStart: number;
}

export interface DiffConsoleEventsOutput {
  newEntries: ConsoleLogEntry[];
  nextIssueKeys: Set<string>;
  activeIssues: ConsoleLogEntry[];
}

/**
 * Pure event differ that generates real-time console log entries whenever:
 * - Simulation starts or stops
 * - Electrical errors or voltage warnings appear or get resolved
 * - Any placed component changes state (ON/OFF/RPM/distance/angle)
 */
export function diffSimulationConsoleEvents(
  input: DiffConsoleEventsInput,
): DiffConsoleEventsOutput {
  const { prevSim, nextSim, prevIssueKeys, board, components, wires, lang, timestamp } = input;
  let seq = input.seqStart;
  const nextId = (prefix: string) => `${prefix}-${seq++}`;
  const newEntries: ConsoleLogEntry[] = [];

  const activeIssues = analyzeCircuitConsoleIssues({
    board,
    components,
    wires,
    simulation: nextSim,
    lang,
    timestamp,
  });
  const nextIssueKeys = new Set(activeIssues.map((i) => i.id));

  const wasRunning = prevSim?.isRunning ?? false;
  const isNowRunning = nextSim.isRunning;

  // 1. Simulation Start / Stop transitions
  if (!wasRunning && isNowRunning) {
    const rails = nextSim.poweredRails.length > 0 ? nextSim.poweredRails.join(', ') : board.voltage;
    newEntries.push({
      id: nextId('ev-start'),
      timestamp,
      severity: 'info',
      code: 'SIM_STARTED',
      title: pickConsoleLang(lang, {
        hinglish: `Simulation Started — ${board.shortName} (${board.logicVoltage}V Logic)`,
        en: `Simulation Started — ${board.shortName} (${board.logicVoltage}V Logic)`,
        hi: `सिमुलेशन शुरू — ${board.shortName} (${board.logicVoltage}V लॉजिक)`,
        es: `Simulación iniciada — ${board.shortName} (${board.logicVoltage}V)`,
        fr: `Simulation démarrée — ${board.shortName} (${board.logicVoltage}V)`,
        ar: `بدأت المحاكاة — ${board.shortName} (${board.logicVoltage}V)`,
      }),
      detail: pickConsoleLang(lang, {
        hinglish: `Active power rails: ${rails} · ${wires.length} wires · ${components.length} parts checked.`,
        en: `Active power rails: ${rails} · ${wires.length} wires · ${components.length} parts checked.`,
        hi: `सक्रिय पावर रेल: ${rails} · ${wires.length} तार · ${components.length} पार्ट्स जाँचे गए।`,
        es: `Líneas activas: ${rails} · ${wires.length} cables · ${components.length} piezas verificadas.`,
        fr: `Rails actifs : ${rails} · ${wires.length} fils · ${components.length} composants vérifiés.`,
        ar: `خطوط الطاقة النشطة: ${rails} · ${wires.length} سلك · ${components.length} مكون.`,
      }),
    });
  } else if (wasRunning && !isNowRunning && !nextSim.shortCircuit) {
    newEntries.push({
      id: nextId('ev-stop'),
      timestamp,
      severity: 'info',
      code: 'SIM_STOPPED',
      title: pickConsoleLang(lang, {
        hinglish: 'Simulation Stopped',
        en: 'Simulation Stopped',
        hi: 'सिमुलेशन रोका गया',
        es: 'Simulación detenida',
        fr: 'Simulation arrêtée',
        ar: 'تم إيقاف المحاكاة',
      }),
      detail: pickConsoleLang(lang, {
        hinglish: `${board.shortName} ki power rail off kar di gayi hai.`,
        en: `Power rails on ${board.shortName} have been de-energized.`,
        hi: `${board.shortName} की पावर रेल बंद कर दी गई है।`,
        es: `Se ha desconectado la alimentación de ${board.shortName}.`,
        fr: `Les rails d’alimentation de ${board.shortName} sont coupés.`,
        ar: `تم فصل الطاقة عن لوحة ${board.shortName}.`,
      }),
    });
  }

  // 2. Newly detected errors & voltage warnings
  for (const issue of activeIssues) {
    if (!prevIssueKeys.has(issue.id)) {
      newEntries.push({
        ...issue,
        id: nextId(issue.code),
      });
    }
  }

  // 3. Previously active short-circuit or overcurrent fault resolved!
  if (isNowRunning && prevIssueKeys.size > 0) {
    if (prevIssueKeys.has('issue-SHORT_CIRCUIT') && !nextIssueKeys.has('issue-SHORT_CIRCUIT')) {
      newEntries.push({
        id: nextId('ev-short-fixed'),
        timestamp,
        severity: 'success',
        code: 'SHORT_CLEARED',
        title: pickConsoleLang(lang, {
          hinglish: 'Short Circuit Clear Ho Gaya!',
          en: 'Short Circuit Cleared',
          hi: 'शॉर्ट सर्किट ठीक हो गया!',
          es: 'Cortocircuito solucionado',
          fr: 'Court-circuit résolu',
          ar: 'تم إصلاح القصر الكهربائي',
        }),
        detail: pickConsoleLang(lang, {
          hinglish: 'Power rails ab safe hain aur circuit dobara run kar raha hai.',
          en: 'Power rails are safe again and current flow has been restored.',
          hi: 'पावर रेल अब सुरक्षित हैं और करंट फिर से बह रहा है।',
          es: 'Las líneas de energía son seguras nuevamente.',
          fr: 'Les rails d’alimentation sont de nouveau sûrs.',
          ar: 'خطوط الطاقة آمنة الآن وعاد تدفق التيار.',
        }),
      });
    }
  }

  // 4. Real-time component state changes while running
  if (isNowRunning) {
    const justStarted = !wasRunning;
    for (const comp of components) {
      if (isPassiveOrSource(comp.typeId)) continue;
      const nextSt = nextSim.componentStates[comp.instanceId];
      const prevSt = prevSim?.componentStates[comp.instanceId];
      if (!nextSt) continue;

      const activeChanged = prevSt ? prevSt.active !== nextSt.active : nextSt.active;
      const readingChanged =
        prevSt &&
        nextSt.powered &&
        (prevSt.displayText !== nextSt.displayText ||
          (prevSt.outputValue !== undefined &&
            nextSt.outputValue !== undefined &&
            Math.abs(prevSt.outputValue - nextSt.outputValue) >= 1));

      if ((justStarted && nextSt.active) || (!justStarted && (activeChanged || readingChanged))) {
        const desc = describeComponentStateChange(comp, nextSt, lang);
        newEntries.push({
          id: nextId(`comp-${comp.instanceId}`),
          timestamp,
          severity: desc.severity,
          code: nextSt.active ? 'COMPONENT_ACTIVE' : 'COMPONENT_STATE',
          componentId: comp.instanceId,
          title: desc.title,
          detail: desc.detail,
        });
      }
    }

    // 5. Healthy circuit confirmation when simulation starts cleanly with zero errors/warnings
    const hasProblems = activeIssues.some((i) => i.severity === 'error' || i.severity === 'warning');
    const anyActive = Object.values(nextSim.componentStates).some((s) => s.active);
    if (justStarted && !hasProblems && anyActive) {
      newEntries.push({
        id: nextId('ev-healthy'),
        timestamp,
        severity: 'success',
        code: 'CIRCUIT_HEALTHY',
        title: pickConsoleLang(lang, {
          hinglish: 'Circuit Healthy — Sab Connections Safe Hain!',
          en: 'Circuit Healthy — All Voltages & Paths Valid',
          hi: 'सर्किट स्वस्थ है — सभी कनेक्शन सुरक्षित हैं!',
          es: 'Circuito correcto — Voltajes y conexiones válidos',
          fr: 'Circuit sain — Tensions et connexions valides',
          ar: 'الدائرة سليمة — جميع الجهود والتوصيلات صحيحة',
        }),
        detail: pickConsoleLang(lang, {
          hinglish: `Koi electrical error ya overcurrent nahi mila. ${nextSim.activeWireIds.length} active wire paths normal current chala rahe hain.`,
          en: `Zero electrical errors or overcurrent warnings. ${nextSim.activeWireIds.length} active wire paths are conducting safely.`,
          hi: `कोई इलेक्ट्रिकल त्रुटि या ओवरकरंट नहीं मिला। ${nextSim.activeWireIds.length} सक्रिय तार सुरक्षित करंट चला रहे हैं।`,
          es: `Cero errores eléctricos. ${nextSim.activeWireIds.length} rutas de cable conducen de forma segura.`,
          fr: `Aucune erreur électrique. ${nextSim.activeWireIds.length} chemins de fil conduisent en toute sécurité.`,
          ar: `لا توجد أخطاء كهربائية. ${nextSim.activeWireIds.length} مساراً نشطاً يعمل بأمان.`,
        }),
      });
    }
  }

  return {
    newEntries,
    nextIssueKeys,
    activeIssues,
  };
}
