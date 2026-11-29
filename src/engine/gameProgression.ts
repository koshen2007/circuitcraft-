import type { BoardFamilyFilter, CircuitMission, MasteryTier } from '../types/hardware';

export interface MasteryTierMeta {
  id: MasteryTier;
  badge: string;
  title: { hinglish: string; en: string };
  subtitle: { hinglish: string; en: string };
  accent: string;
}

export const MASTERY_TIERS: MasteryTierMeta[] = [
  {
    id: 'super-beginner',
    badge: 'TIER 1',
    title: { hinglish: 'Super Beginner (Bilkul Zero Se)', en: 'Super Beginner (Start Here)' },
    subtitle: {
      hinglish: 'LED + 220Ω Resistor safety, Push Buttons, Buzzer aur pehla C++ / MicroPython code!',
      en: 'LED + 220Ω resistor safety, buttons, buzzers, and your very first C++ / Python lines.',
    },
    accent: 'emerald',
  },
  {
    id: 'builder',
    badge: 'TIER 2',
    title: { hinglish: 'Builder (Transistors, Sensors & Logic)', en: 'Builder (Transistors & Sensors)' },
    subtitle: {
      hinglish: 'NPN/PNP Transistors (BC547/BC557), Ultrasonic/IR sensors, Relays aur `if` coding logic!',
      en: 'NPN & PNP transistors, ultrasonic/IR sensors, relays, 7-segment displays, and conditional code.',
    },
    accent: 'sky',
  },
  {
    id: 'pro',
    badge: 'TIER 3',
    title: { hinglish: 'Pro Engineer (MOSFETs, PWM & Robotics)', en: 'Pro Engineer (MOSFETs & Robotics)' },
    subtitle: {
      hinglish: 'IRLZ44N MOSFET, TIP122 Darlington, L298N RC Car, ESP32-CAM aur high-current PWM control.',
      en: 'Power MOSFETs, TIP122 Darlington fans, L298N RC cars, and ESP32-CAM wireless security.',
    },
    accent: 'amber',
  },
  {
    id: 'master',
    badge: 'TIER 4',
    title: { hinglish: 'Master Architect (AI Edge, Drones & PC)', en: 'Master Architect (AI, Drones & PC)' },
    subtitle: {
      hinglish: 'ESP32-S3 AI Vision, 30A BLDC Drone Flight, NVIDIA Jetson Orin Nano & Gaming AM5 ATX builds!',
      en: 'ESP32-S3 AI smart doors, 3S LiPo quadcopter ESCs, Jetson Orin AI cooling, and Gaming AM5 PCs.',
    },
    accent: 'violet',
  },
];

export const BOARD_FAMILY_FILTERS: Array<{
  id: BoardFamilyFilter;
  label: { hinglish: string; en: string };
}> = [
  { id: 'all', label: { hinglish: 'Sabhi Boards', en: 'All Boards' } },
  { id: 'esp', label: { hinglish: 'ESP32 / S3 / C6 / CAM', en: 'ESP32 Family' } },
  { id: 'arduino', label: { hinglish: 'Arduino Uno R4', en: 'Arduino' } },
  { id: 'raspberry', label: { hinglish: 'Raspberry Pi 5 & Pico 2 W', en: 'Raspberry Pi' } },
  { id: 'stm32', label: { hinglish: 'STM32 ARM', en: 'STM32 ARM' } },
  { id: 'ai-pc', label: { hinglish: 'Jetson AI & PC Mobo', en: 'Jetson & PC' } },
];

export function getMissionMasteryTier(mission: CircuitMission): MasteryTier {
  if (mission.masteryTier) return mission.masteryTier;
  const id = mission.id.toLowerCase();
  if (id.includes('drone') || id.includes('esp32s3-ai') || id.includes('jetson') || id.includes('gaming-am5')) {
    return 'master';
  }
  if (id.includes('rc-car') || id.includes('cooling-fan') || id.includes('stm32') || id.includes('cam')) {
    return 'pro';
  }
  if (
    id.includes('transistor') ||
    id.includes('night-light') ||
    id.includes('ultrasonic') ||
    id.includes('relay') ||
    id.includes('7seg') ||
    id.includes('ir-lamp')
  ) {
    return 'builder';
  }
  return 'super-beginner';
}

export function getBoardFamilyKey(boardId: string): Exclude<BoardFamilyFilter, 'all'> {
  const id = boardId.toLowerCase();
  if (id.startsWith('esp')) return 'esp';
  if (id.startsWith('arduino')) return 'arduino';
  if (id.startsWith('raspberry')) return 'raspberry';
  if (id.startsWith('stm32')) return 'stm32';
  return 'ai-pc';
}

export function getMissionSkills(mission: CircuitMission): { hardware: string; coding: string } {
  if (mission.hardwareSkill && mission.codingSkill) {
    return { hardware: mission.hardwareSkill, coding: mission.codingSkill };
  }
  const id = mission.id.toLowerCase();
  if (id.includes('transistor-motor')) return { hardware: 'BC547 NPN + Flyback Diode', coding: 'C++ GPIO Switch' };
  if (id.includes('pnp')) return { hardware: 'BC557 PNP High-Side', coding: 'C++ Active-LOW' };
  if (id.includes('ultrasonic')) return { hardware: 'HC-SR04 + Piezo Alarm', coding: 'C++ if Distance' };
  if (id.includes('relay')) return { hardware: '5V Relay + High Load', coding: 'Python GPIO' };
  if (id.includes('night-light')) return { hardware: 'LDR Sensor + Voltage', coding: 'C++ Analog Read' };
  if (id.includes('atx') || id.includes('am5')) return { hardware: 'F_PANEL + 12V Fan', coding: 'BIOS / Power Guide' };
  if (id.includes('drone')) return { hardware: '30A ESC + 3S LiPo + BLDC', coding: 'C++ Servo PWM' };
  if (id.includes('rc-car')) return { hardware: 'L298N H-Bridge + RF', coding: 'C++ Motor Dir' };
  if (id.includes('cooling-fan')) return { hardware: 'TIP122 Darlington + DHT11', coding: 'C++ Temp Logic' };
  if (id.includes('esp32s3-ai')) return { hardware: 'PIR + I2C LCD + Relay', coding: 'C++ AI Trigger' };
  if (id.includes('cam')) return { hardware: 'OV2640 Flash + PIR', coding: 'C++ Cam Alert' };
  if (id.includes('7seg')) return { hardware: 'Breadboard Bus + 7-Seg', coding: 'C++ Counter' };
  if (id.includes('ir-lamp')) return { hardware: 'IR Remote + Smart Lamp', coding: 'C++ IR Decode' };
  if (id.includes('pico2w')) return { hardware: 'Button + 220Ω LED', coding: 'MicroPython Pin' };
  if (id.includes('stm32')) return { hardware: 'IRLZ44N MOSFET Driver', coding: 'Embedded C PWM' };
  if (id.includes('jetson')) return { hardware: 'Edge AI Fan + Buzzer', coding: 'Python AI Thermal' };
  return { hardware: '220Ω Resistor + LED', coding: `${mission.codeLanguage}` };
}

export function filterCampaignLevels(
  missions: CircuitMission[],
  boardFamily: BoardFamilyFilter,
  tier: 'all' | MasteryTier,
): CircuitMission[] {
  const tierOrder: Record<MasteryTier, number> = {
    'super-beginner': 0,
    builder: 1,
    pro: 2,
    master: 3,
  };
  return missions
    .filter((m) => (boardFamily === 'all' ? true : getBoardFamilyKey(m.boardId) === boardFamily))
    .filter((m) => (tier === 'all' ? true : getMissionMasteryTier(m) === tier))
    .sort((a, b) => {
      const td = tierOrder[getMissionMasteryTier(a)] - tierOrder[getMissionMasteryTier(b)];
      return td !== 0 ? td : a.level - b.level;
    });
}

export interface PlayerRankInfo {
  rankTitle: { hinglish: string; en: string };
  levelNum: number;
  nextRankXp: number;
  progressPct: number;
}

export function computePlayerRank(totalXp: number): PlayerRankInfo {
  if (totalXp >= 1500) {
    return {
      rankTitle: { hinglish: 'Master Hardware Architect', en: 'Master Hardware Architect' },
      levelNum: 4,
      nextRankXp: 2500,
      progressPct: 100,
    };
  }
  if (totalXp >= 800) {
    return {
      rankTitle: { hinglish: 'Pro Circuit Engineer', en: 'Pro Circuit Engineer' },
      levelNum: 3,
      nextRankXp: 1500,
      progressPct: Math.min(100, Math.round(((totalXp - 800) / 700) * 100)),
    };
  }
  if (totalXp >= 300) {
    return {
      rankTitle: { hinglish: 'Transistor & Sensor Builder', en: 'Transistor & Sensor Builder' },
      levelNum: 2,
      nextRankXp: 800,
      progressPct: Math.min(100, Math.round(((totalXp - 300) / 500) * 100)),
    };
  }
  return {
    rankTitle: { hinglish: 'Super Beginner Maker', en: 'Super Beginner Maker' },
    levelNum: 1,
    nextRankXp: 300,
    progressPct: Math.min(100, Math.round((totalXp / 300) * 100)),
  };
}
