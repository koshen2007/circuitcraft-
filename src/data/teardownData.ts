import type { BoardSpec, TeardownHotspot } from '../types/hardware';

/**
 * Returns authentic 4-layer X-Ray Teardown ("Tod Ke Dekho") hotspots for any board.
 * Every internal chip/layer has a super-simple Hinglish + English explanation and real-life analogy.
 */
export function getBoardTeardownHotspots(board: BoardSpec): TeardownHotspot[] {
  const id = board.id;

  // 1. ESP32-CAM (Camera + Flash + MicroSD + Wi-Fi)
  if (id === 'esp32-cam') {
    return [
      {
        id: 'cam-lens',
        layer: 'shield',
        name: 'OV2640 2MP Camera Sensor',
        roleBadge: 'AI Vision Eyes',
        xPct: 50,
        yPct: 30,
        accentColor: '#F59E0B',
        whatIsIt: {
          hinglish: 'Yeh board ki asli "Aankh" hai — 2 Megapixel digital camera lens jo live photo aur Wi-Fi video capture karta hai.',
          en: 'The optical eye of the board — a 2MP CMOS sensor capturing live JPEG frames for Wi-Fi streaming and face detection.',
        },
        realLifeAnalogy: {
          hinglish: 'Bilkul phone ke selfie camera jaisa, jo seedha ESP32 ke brain ko pixels bhejta hai.',
          en: 'Works just like a smartphone camera feeding raw frames straight into the microcontroller.',
        },
        ifBroken: {
          hinglish: 'Camera ribbon loose hone par "Camera init failed" error aata hai, lekin Wi-Fi phir bhi chalta rehta hai.',
          en: 'If disconnected, camera initialization fails while Wi-Fi and GPIO continue operating.',
        },
      },
      {
        id: 'cam-flash',
        layer: 'shield',
        name: 'High-Power SMD Flash LED (GPIO4)',
        roleBadge: 'Night Vision Torch',
        xPct: 76,
        yPct: 24,
        accentColor: '#FACC15',
        whatIsIt: {
          hinglish: 'Andhere me clear photo kheenchne ke liye ultra-bright white LED jo GPIO4 se control hoti hai.',
          en: 'High-luminance white SMD flash LED controlled by GPIO4 for low-light surveillance.',
        },
        realLifeAnalogy: {
          hinglish: 'Phone ki flashlight ki tarah — code se `digitalWrite(4, HIGH)` likhte hi chamak uthti hai.',
          en: 'Acts like a camera flash — turns on instantly when GPIO4 goes HIGH.',
        },
        ifBroken: {
          hinglish: 'Raat me photo dark aayegi, aur zada der ON rakhne par board garam ho sakta hai.',
          en: 'Night captures become dark; leaving it at 100% continuously draws extra current.',
        },
      },
      {
        id: 'cam-cpu',
        layer: 'silicon',
        name: 'ESP32-S Dual-Core + 4MB PSRAM',
        roleBadge: 'Brain + Image RAM',
        xPct: 50,
        yPct: 54,
        accentColor: '#38BDF8',
        whatIsIt: {
          hinglish: 'Board ka 240MHz dimaag aur extra PSRAM memory jo bade camera photos ko process aur Wi-Fi par stream karti hai.',
          en: 'Dual-core 240MHz processor paired with 4MB external PSRAM to buffer high-res camera frames.',
        },
        realLifeAnalogy: {
          hinglish: 'PSRAM ek badi working table hai jahan CPU photo ko rakh kar compress karta hai.',
          en: 'PSRAM is the large workbench where the CPU holds full camera frames before Wi-Fi streaming.',
        },
        ifBroken: {
          hinglish: 'Board boot nahi hoga aur serial monitor par koi output nahi aayega.',
          en: 'Without the silicon core or PSRAM, the board cannot boot or allocate video buffers.',
        },
      },
      {
        id: 'cam-sd',
        layer: 'traces',
        name: 'MicroSD Card Copper Bus',
        roleBadge: 'Local Storage',
        xPct: 50,
        yPct: 76,
        accentColor: '#10B981',
        whatIsIt: {
          hinglish: 'High-speed copper lines jo MicroSD card slot ko CPU se jodti hain taaki photos/videos save ho sakein.',
          en: 'High-speed SDMMC copper traces linking the MicroSD socket to the processor for offline recording.',
        },
        realLifeAnalogy: {
          hinglish: 'CCTV DVR ki hard disk jaisa — bina internet ke bhi video save kar leta hai.',
          en: 'Like a CCTV memory card storing clips even when Wi-Fi is offline.',
        },
        ifBroken: {
          hinglish: 'Photos save nahi hongi, sirf live Wi-Fi preview dikhega.',
          en: 'Local photo saving stops, though live streaming still works.',
        },
      },
      {
        id: 'cam-reg',
        layer: 'base',
        name: 'AMS1117 3.3V Regulator & FR-4 PCB',
        roleBadge: 'Power Safety',
        xPct: 26,
        yPct: 68,
        accentColor: '#F43F5E',
        whatIsIt: {
          hinglish: '5V supply ko safe 3.3V me badalne wala regulator aur 4-layer fiberglass PCB base.',
          en: 'Steps 5V input down to clean 3.3V for the camera and Wi-Fi radio across the rigid FR-4 fiberglass substrate.',
        },
        realLifeAnalogy: {
          hinglish: 'Paani ka pressure reducer — tez 5V ko smooth 3.3V banakar chip ko jalne se bachata hai.',
          en: 'A voltage pressure valve protecting delicate 3.3V silicon from 5V spikes.',
        },
        ifBroken: {
          hinglish: 'Brownout error aayega (board baar-baar restart hoga) ya chip jal sakti hai.',
          en: 'Causes brownout resets when Wi-Fi + camera surge current together.',
        },
      },
    ];
  }

  // 2. Gaming ATX / PC ATX Motherboard
  if (board.category === 'motherboard') {
    return [
      {
        id: 'mobo-vrm',
        layer: 'shield',
        name: 'Aluminum VRM & M.2 Heatsinks',
        roleBadge: 'Thermal Armor',
        xPct: 30,
        yPct: 24,
        accentColor: '#F97316',
        whatIsIt: {
          hinglish: 'Bhari anodized aluminum blocks jo CPU ke power circuits (VRM) aur fast NVMe SSD ki garmi bahar nikaalte hain.',
          en: 'Finned aluminum thermal armor dissipating heat from high-current CPU power stages and PCIe NVMe SSDs.',
        },
        realLifeAnalogy: {
          hinglish: 'Bike ke engine fins ki tarah — hawa lagte hi garmi turant thandi kar dete hain.',
          en: 'Just like motorcycle engine cooling fins pulling heat away into case airflow.',
        },
        ifBroken: {
          hinglish: 'Heavy gaming ya rendering me CPU slow (thermal throttle) ho jayega.',
          en: 'Power stages overheat under load, forcing the CPU to throttle speed.',
        },
      },
      {
        id: 'mobo-cpu',
        layer: 'silicon',
        name: 'CPU Socket (AM5 / LGA) + Chipset',
        roleBadge: 'Main Brain Socket',
        xPct: 46,
        yPct: 34,
        accentColor: '#38BDF8',
        whatIsIt: {
          hinglish: 'Hazaaron gold micro-pins wala CPU socket jahan Ryzen ya Intel processor baithta hai, aur neeche Southbridge Chipset jo USB/SATA control karta hai.',
          en: 'Precision multi-thousand pin CPU socket paired with the motherboard chipset managing USB, SATA, and PCIe lanes.',
        },
        realLifeAnalogy: {
          hinglish: 'CPU school ka Principal hai aur Chipset office manager jo sabhi departments (USB, SSD, Audio) ko coordinate karta hai.',
          en: 'The CPU is the executive brain while the chipset is the traffic controller for all ports.',
        },
        ifBroken: {
          hinglish: 'Ek bhi pin bend ho jaye toh PC boot nahi hoga (no display / POST beep error).',
          en: 'Bent socket pins prevent RAM channels or the entire PC from passing POST.',
        },
      },
      {
        id: 'mobo-ram',
        layer: 'silicon',
        name: '4× DDR5 RAM DIMM Slots & CMOS Battery',
        roleBadge: 'Ultra-Fast Memory',
        xPct: 76,
        yPct: 34,
        accentColor: '#A855F7',
        whatIsIt: {
          hinglish: 'Dual-Channel DDR5 RAM slots jahan running games/apps rehte hain, aur CR2032 silver coin battery jo PC band hone par bhi BIOS time & settings yaad rakhti hai.',
          en: 'High-frequency DDR5 memory channels plus the 3V CR2032 CMOS coin cell preserving BIOS configuration and clock.',
        },
        realLifeAnalogy: {
          hinglish: 'RAM aapka study desk hai (jitni badi desk, utni zyada books ek saath khol sakte ho).',
          en: 'RAM is your active workspace desk; the CMOS cell is the tiny backup watch battery.',
        },
        ifBroken: {
          hinglish: 'RAM loose hone par motherboard beep bajata hai; CMOS khatam hone par PC ki date/time reset ho jati hai.',
          en: 'Unseated RAM halts boot; a dead CMOS cell resets BIOS clock on every power loss.',
        },
      },
      {
        id: 'mobo-pcie',
        layer: 'traces',
        name: 'PCIe x16 High-Speed Copper Highways',
        roleBadge: 'GPU Data Lanes',
        xPct: 48,
        yPct: 68,
        accentColor: '#10B981',
        whatIsIt: {
          hinglish: '6-se-8 layer PCB ke andar zig-zag length-matched copper tracks jo Graphics Card (GPU) ko seedha CPU se 64 GB/s speed par jodte hain.',
          en: 'Impedance-controlled multi-layer copper highways carrying PCIe x16 data directly between GPU and CPU.',
        },
        realLifeAnalogy: {
          hinglish: '16-lane expressway jahan gaming graphics ka data bina traffic jam ke daudta hai.',
          en: 'A 16-lane express highway dedicated to moving 3D graphics data at gigabytes per second.',
        },
        ifBroken: {
          hinglish: 'Deep scratch aane par GPU detect nahi hoga ya screen flicker karegi.',
          en: 'Damaged PCB traces cause missing PCIe lanes or GPU detection failure.',
        },
      },
      {
        id: 'mobo-fpanel',
        layer: 'base',
        name: 'F_PANEL, 24-Pin ATX & PWM Fan Headers',
        roleBadge: 'Chassis I/O Base',
        xPct: 74,
        yPct: 82,
        accentColor: '#F43F5E',
        whatIsIt: {
          hinglish: 'Motherboard ke gold header pins jahan cabinet ka Power Button (PWR_SW), Power LED, Speaker aur 4-pin cooling fans lagte hain.',
          en: 'Through-hole gold pin headers connecting chassis power switches, status LEDs, POST buzzer, and PWM cooling fans.',
        },
        realLifeAnalogy: {
          hinglish: 'Car ka ignition key switch — PWR_SW ke 2 pins touch hote hi pura PC start ho jata hai!',
          en: 'Like a car ignition key — briefly bridging PWR_SW+ and PWR_SW- wakes up the power supply.',
        },
        ifBroken: {
          hinglish: 'Galat pin par lagane se cabinet ka power button ya LED kaam nahi karegi.',
          en: 'Miswired front-panel pins stop the case power button or LEDs from responding.',
        },
      },
    ];
  }

  // 3. Raspberry Pi / NVIDIA Jetson Orin Nano (SBC / Edge AI)
  if (board.category === 'sbc') {
    const isJetson = id === 'jetson-orin-nano';
    return [
      {
        id: 'sbc-heatsink',
        layer: 'shield',
        name: isJetson ? 'Anodized AI GPU Heatsink + Fan' : 'Metal USB / Ethernet Shield Stack',
        roleBadge: isJetson ? 'Active Cooling' : 'I/O Ports',
        xPct: 50,
        yPct: 26,
        accentColor: '#84CC16',
        whatIsIt: {
          hinglish: isJetson
            ? 'Bada black aluminum heatsink jo 1024-core NVIDIA AI GPU ko thanda rakhta hai jab AI models real-time me chalte hain.'
            : 'Metal shielding wale Gigabit Ethernet aur 4× USB ports jo keyboard, mouse aur camera ko noise-free data dete hain.',
          en: isJetson
            ? 'Heavy finned aluminum heatsink keeping the 1024-core Ampere AI GPU cool under deep-learning workloads.'
            : 'Shielded USB 3.0 and Gigabit Ethernet cages preventing electromagnetic interference.',
        },
        realLifeAnalogy: {
          hinglish: isJetson
            ? 'AC ka radiator — jitna fast AI calculate karega, utni tezi se garmi bahar fenkega.'
            : 'Computer ke gatekeepers jo external devices ko safely andar aane dete hain.',
          en: isJetson
            ? 'Like a car radiator shedding engine heat during highway sprints.'
            : 'Armored gateways protecting high-speed USB and network signals.',
        },
        ifBroken: {
          hinglish: 'Overheating hogi aur board safety ke liye speed half kar dega.',
          en: 'Thermal throttling slashes AI/CPU frame rates to prevent silicon damage.',
        },
      },
      {
        id: 'sbc-soc',
        layer: 'silicon',
        name: isJetson ? 'Orin Nano SoC (ARM + 40 TOPS GPU)' : 'Broadcom Quad-Core ARM SoC + LPDDR4',
        roleBadge: 'Linux + AI Brain',
        xPct: 50,
        yPct: 50,
        accentColor: '#38BDF8',
        whatIsIt: {
          hinglish: 'Pura computer ek hi silicon chip (SoC) me! Isme CPU, GPU aur RAM milkar Linux OS aur Python AI programs chalate hain.',
          en: 'Complete System-on-Chip integrating multi-core ARM CPU, GPU accelerator, and high-bandwidth LPDDR memory.',
        },
        realLifeAnalogy: {
          hinglish: 'Ek smartphone ka pura dimaag jo aapke robot ke andar fit ho sakta hai.',
          en: 'An entire desktop computer condensed onto a fingernail-sized silicon die.',
        },
        ifBroken: {
          hinglish: 'Board start nahi hoga aur green ACT light blink nahi karegi.',
          en: 'The board cannot boot Linux or execute Python scripts.',
        },
      },
      {
        id: 'sbc-csi',
        layer: 'traces',
        name: 'MIPI CSI Camera & High-Speed Copper Bus',
        roleBadge: 'Vision Lanes',
        xPct: 30,
        yPct: 70,
        accentColor: '#F59E0B',
        whatIsIt: {
          hinglish: 'Ultra-fast differential copper tracks jo camera ribbon se seedha GPU memory me 60fps video bhejte hain.',
          en: 'High-speed MIPI CSI differential copper traces streaming low-latency camera video straight to GPU.',
        },
        realLifeAnalogy: {
          hinglish: 'Aankh se dimaag tak jaane wali optic nerve!',
          en: 'The optic nerve wiring camera lenses directly into the visual cortex.',
        },
        ifBroken: {
          hinglish: 'Camera detect nahi hoga, halanki USB webcam phir bhi chal sakta hai.',
          en: 'Ribbon cameras stop responding while USB peripherals continue working.',
        },
      },
      {
        id: 'sbc-gpio',
        layer: 'base',
        name: '40-Pin 3.3V GPIO Header & PCB Power Plane',
        roleBadge: 'Hardware Bridge',
        xPct: 76,
        yPct: 64,
        accentColor: '#10B981',
        whatIsIt: {
          hinglish: '40 gold pins jo Python code ko real world ke sensors, motors, servos aur relays se jodte hain (STRICT 3.3V logic!).',
          en: '40-pin expansion header bridging Python software with physical motors, sensors, I2C displays, and PWM servos.',
        },
        realLifeAnalogy: {
          hinglish: 'Software ke haath-pair — bina GPIO ke computer sirf screen par soch sakta hai, motor nahi chala sakta.',
          en: 'The hands and nerves of the computer, letting Python touch physical electronics.',
        },
        ifBroken: {
          hinglish: 'Agar 5V seedha GPIO pin par laga diya toh pin permanently damage ho sakti hai!',
          en: 'Feeding 5V directly into a 3.3V GPIO pin can permanently damage the SoC I/O bank.',
        },
      },
    ];
  }

  // 4. Arduino Uno / Nano / Mega (AVR Family)
  if (board.family === 'Arduino') {
    return [
      {
        id: 'ard-usb',
        layer: 'shield',
        name: 'USB Connector + 7-12V Barrel Jack',
        roleBadge: 'Code & Power Entry',
        xPct: 34,
        yPct: 22,
        accentColor: '#38BDF8',
        whatIsIt: {
          hinglish: 'USB port se aap laptop ka C++ code upload karte ho aur 5V power milti hai; Barrel jack me 9V battery lagakar bina PC chala sakte ho.',
          en: 'USB port flashes your C++ sketches and powers the board at 5V; the barrel jack accepts 7–12V batteries.',
        },
        realLifeAnalogy: {
          hinglish: 'Charging port + Dimag me instructions bhejne ka gate.',
          en: 'Both the power cord and the direct programming cable to your computer.',
        },
        ifBroken: {
          hinglish: 'Code upload nahi hoga jab tak ICSP pins use na kiye jayein.',
          en: 'Laptop cannot detect the COM port until programmed via the 6-pin ICSP header.',
        },
      },
      {
        id: 'ard-mcu',
        layer: 'silicon',
        name: `${board.mcu} Microcontroller Chip`,
        roleBadge: 'Main Brain',
        xPct: 50,
        yPct: 58,
        accentColor: '#10B981',
        whatIsIt: {
          hinglish: 'Yeh kala IC chip hi asli Arduino hai! Aapka likha hua C/C++ code iske andar Flash memory me save hota hai aur har second 1.6 crore operations karta hai.',
          en: 'The actual microcontroller chip storing your compiled C/C++ program in Flash memory and toggling pins at 16 million cycles/sec.',
        },
        realLifeAnalogy: {
          hinglish: 'Ek super-fast robot chef jo aapki recipe (`setup()` aur `loop()`) ko bina thake follow karta hai.',
          en: 'A tireless tiny robot executing your `loop()` recipe line by line forever.',
        },
        ifBroken: {
          hinglish: 'Arduino Uno DIP version me aap is chip ko nikaal kar ₹150 me naya laga sakte ho!',
          en: 'On classic Uno R3 boards, this DIP-28 chip can actually be popped out and replaced.',
        },
      },
      {
        id: 'ard-xtal',
        layer: 'silicon',
        name: '16 MHz Quartz Crystal Oscillator',
        roleBadge: 'Heartbeat Clock',
        xPct: 30,
        yPct: 44,
        accentColor: '#F59E0B',
        whatIsIt: {
          hinglish: 'Silver capsule ke andar quartz crystal hota hai jo har second exact 16,000,000 baar vibrate karke CPU ko timing deta hai.',
          en: 'Precision quartz crystal vibrating 16 million times per second so `delay(1000)` is always exactly 1 second.',
        },
        realLifeAnalogy: {
          hinglish: 'Board ka Dil (Heartbeat) — isi ke beat par har line of code aage badhta hai.',
          en: 'The board’s metronome heartbeat keeping every timer and serial baud rate accurate.',
        },
        ifBroken: {
          hinglish: 'Code chalna band ho jayega ya timing bilkul galat ho jayegi.',
          en: 'The processor freezes completely without a valid clock oscillation.',
        },
      },
      {
        id: 'ard-traces',
        layer: 'traces',
        name: '5V / GND Copper Rails & ADC Paths',
        roleBadge: 'Copper Highways',
        xPct: 52,
        yPct: 76,
        accentColor: '#38BDF8',
        whatIsIt: {
          hinglish: 'Teal solder mask ke neeche patli copper wires jo chip ke har leg ko bahar ke black header pins (D2–D13, A0–A5) tak le jaati hain.',
          en: 'Etched copper traces beneath the green/teal solder mask routing chip legs to the accessible edge headers.',
        },
        realLifeAnalogy: {
          hinglish: 'Ghar ki deewar ke andar chhupi hui bijli ki wiring.',
          en: 'Concealed house wiring running inside the walls to every wall socket.',
        },
        ifBroken: {
          hinglish: 'Jis pin ka track katega sirf wahi pin dead ho jayegi.',
          en: 'Cutting a trace isolates that specific GPIO pin from the microcontroller.',
        },
      },
      {
        id: 'ard-reg',
        layer: 'base',
        name: '5V Voltage Regulator & Polyfuse',
        roleBadge: 'Short-Circuit Guard',
        xPct: 72,
        yPct: 32,
        accentColor: '#F43F5E',
        whatIsIt: {
          hinglish: '9V/12V battery ko safe 5V banata hai, aur resettable Polyfuse short-circuit hone par aapke laptop USB port ko bachata hai.',
          en: 'Linear 5V regulator plus a self-resetting 500mA polyfuse protecting your computer USB port from accidental shorts.',
        },
        realLifeAnalogy: {
          hinglish: 'Ghar ka MCB fuse — agar 5V aur GND galti se jud gaye toh khud trip hokar laptop bacha leta hai!',
          en: 'A miniature home circuit breaker that trips safely if 5V touches GND.',
        },
        ifBroken: {
          hinglish: 'Board garam ho jayega aur 5V rail stable nahi rahegi.',
          en: 'Voltage drops or fluctuates, causing erratic sensor readings and resets.',
        },
      },
    ];
  }

  // 5. Default / ESP32, ESP32-S3 AI, ESP32-C3, ESP32-C6, ESP8266, STM32 & Custom Boards
  const isAi = id === 'esp32-s3-ai';
  return [
    {
      id: 'esp-antenna',
      layer: 'shield',
      name: '2.4GHz Gold Meander Wi-Fi / BLE Antenna',
      roleBadge: 'Wireless Radio',
      xPct: 50,
      yPct: 16,
      accentColor: '#F59E0B',
      whatIsIt: {
        hinglish: 'Board ke top par jo gold zig-zag line dikhti hai, wahi Wi-Fi aur Bluetooth ka asli antenna hai! Iske neeche copper nahi hota taaki signal block na ho.',
        en: 'The gold zig-zag copper trace at the top is a tuned 2.4GHz PCB antenna transmitting Wi-Fi and Bluetooth waves.',
      },
      realLifeAnalogy: {
        hinglish: 'FM radio ya mobile tower ka miniature antenna jo seedha PCB par print kar diya gaya hai.',
        en: 'A precision-tuned wireless radio tower printed flat onto the fiberglass edge.',
      },
      ifBroken: {
        hinglish: 'Wi-Fi range bahut kam ho jayegi (sirf router ke paas hi chalega).',
        en: 'Covering it with metal or scratching it severely shrinks Wi-Fi and BLE range.',
      },
    },
    {
      id: 'esp-shield',
      layer: 'shield',
      name: isAi ? 'ESP32-S3 Metal RF Shield + RGB LED' : `${board.shortName} Metal RF Shield Can`,
      roleBadge: 'EMI Armor',
      xPct: 50,
      yPct: 36,
      accentColor: '#94A3B8',
      whatIsIt: {
        hinglish: 'Yeh chamakta silver dabba sirf decoration nahi hai! Iske andar asli Silicon chip, Flash memory aur Wi-Fi radio chhupa hota hai — metal cover bahar ke noise ko rokta hai.',
        en: 'Stamped metal Faraday shield protecting the inner processor, flash memory, and radio crystal from electromagnetic noise.',
      },
      realLifeAnalogy: {
        hinglish: 'Soundproof studio room — bahar ka shor andar ke Wi-Fi signal ko kharab nahi kar pata.',
        en: 'A soundproof studio cage blocking outside radio interference.',
      },
      ifBroken: {
        hinglish: 'Wi-Fi packets drop hone lagenge aur nearby motors se board hang ho sakta hai.',
        en: 'Radio stability degrades near motors, relays, or switching power supplies.',
      },
    },
    {
      id: 'esp-cpu',
      layer: 'silicon',
      name: isAi ? 'Xtensa LX7 AI Vector NPU + 8MB PSRAM' : `${board.mcu} Silicon Core`,
      roleBadge: isAi ? 'Edge AI Brain' : '240MHz Brain',
      xPct: 50,
      yPct: 48,
      accentColor: '#38BDF8',
      whatIsIt: {
        hinglish: isAi
          ? 'Metal cover hatate hi andar dikhta hai ESP32-S3 ka AI Silicon Brain! Isme special vector math unit hai jo voice commands aur face detection bina cloud ke kar leta hai.'
          : 'Metal shield ke andar chhupa hua micro-chip jisme CPU cores, RAM aur Wi-Fi transceiver sab ek chhote silicon square me bane hote hain.',
        en: isAi
          ? 'Under the metal shield sits the LX7 dual-core silicon with hardware neural-network vector acceleration and 8MB PSRAM.'
          : 'Beneath the RF can sits the monolithic silicon die housing the CPU cores, SRAM, Flash, and wireless transceiver.',
      },
      realLifeAnalogy: {
        hinglish: 'Arduino Uno se ~15x zyada tez dimaag — ek core Wi-Fi sambhalta hai aur doosra aapke sensors/motors!',
        en: 'Two independent worker brains — one manages Wi-Fi/BLE while the other runs your real-time sensors.',
      },
      ifBroken: {
        hinglish: 'Pura board dead ho jayega; static shock ya 5V GPIO par lagane se yeh jal sakta hai.',
        en: 'Applying over-voltage (>3.6V) directly to GPIO pins can burn internal silicon transistors.',
      },
    },
    {
      id: 'esp-uart',
      layer: 'traces',
      name: 'USB-to-UART Bridge & Copper Bus Traces',
      roleBadge: 'Code Translator',
      xPct: 60,
      yPct: 72,
      accentColor: '#10B981',
      whatIsIt: {
        hinglish: 'CP2102 / USB-C bridge chip jo aapke laptop ke USB signals ko translate karke board ke TX/RX copper tracks tak pahunchata hai.',
        en: 'USB-to-Serial translator chip and differential copper traces flashing your C++/Python code from laptop to board.',
      },
      realLifeAnalogy: {
        hinglish: 'Ek bilingual translator jo Laptop ki USB bhasha ko Microcontroller ki UART bhasha me badalta hai.',
        en: 'A live interpreter translating USB computer packets into microcontroller UART bytes.',
      },
      ifBroken: {
        hinglish: 'Laptop me COM port nahi dikhega aur naya code upload nahi ho payega.',
        en: 'The board powers up, but your PC won’t recognize it for code upload.',
      },
    },
    {
      id: 'esp-reg',
      layer: 'base',
      name: 'AMS1117 3.3V Voltage Regulator & Gold Pins',
      roleBadge: 'Power & Pins Base',
      xPct: 32,
      yPct: 66,
      accentColor: '#F43F5E',
      whatIsIt: {
        hinglish: 'USB ke 5V ko exact 3.3V me convert karta hai aur gold-plated header pins ke zariye breadboard/wires me power bhejta hai.',
        en: 'Low-dropout regulator converting 5V USB input into clean 3.3V logic power across the multi-layer FR-4 base.',
      },
      realLifeAnalogy: {
        hinglish: 'Voltage stabilizer jo chip ko hamesha safe 3.3V khurak deta hai.',
        en: 'A miniature voltage stabilizer ensuring clean 3.3V power even when USB voltage fluctuates.',
      },
      ifBroken: {
        hinglish: '3V3 pin par voltage zero ho jayega aur red PWR LED nahi jalegi.',
        en: 'The board loses 3.3V power completely and cannot turn on.',
      },
    },
  ];
}
