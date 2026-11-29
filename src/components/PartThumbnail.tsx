import React, { useEffect, useId, useRef, useState } from 'react';
import type { BoardSpec, ComponentTypeId, LanguageCode } from '../types/hardware';
import {
  getCachedBoard3DThumbnail,
  requestBoard3DThumbnail,
} from '../engine/boardThumbnailRenderer';

const VISUAL_HINTS: Record<ComponentTypeId, { en: string; hinglish: string }> = {
  'transistor-npn': { en: '3-pin black D-shape switch', hinglish: '3-pin kala chhota switch (TO-92)' },
  'transistor-pnp': { en: '3-pin indigo high-side BJT', hinglish: '3-pin high-side PNP switch' },
  'mosfet-n': { en: 'Silver-tab power switch', hinglish: 'Metal tab wala heavy MOSFET' },
  'mosfet-p': { en: 'Silver-tab high-side MOSFET', hinglish: 'Metal tab battery switch' },
  'transistor-darlington': { en: 'Metal-tab 1000x gain driver', hinglish: 'Metal tab fan/motor driver' },
  'transistor-igbt': { en: 'Heavy-duty EV power switch', hinglish: 'High-voltage heavy IGBT' },
  'transistor-jfet': { en: '3-pin green audio transistor', hinglish: 'Audio/sensor low-noise JFET' },
  diode: { en: 'Black tube with silver ring', hinglish: 'Silver patti wala 1-way diode' },
  'led-red': { en: '5mm glowing red bulb', hinglish: 'Laal chhoti 2-leg LED light' },
  'led-green': { en: '5mm glowing green bulb', hinglish: 'Hari chhoti 2-leg LED light' },
  'led-blue': { en: '5mm glowing blue bulb', hinglish: 'Neeli chhoti 2-leg LED light' },
  'battery-9v': { en: 'Gold-top 9V block battery', hinglish: 'Golden-black 9V dabba battery' },
  'battery-liion': { en: 'Blue round 3.7V cell', hinglish: 'Neela gol 18650 rechargeable cell' },
  'battery-lipo-3s': { en: 'Yellow/black drone power pack', hinglish: 'Drone wali 11.1V LiPo battery' },
  'battery-aa-pack': { en: '4×AA black RC battery box', hinglish: '4 cell wala 6V RC battery box' },
  'solar-panel': { en: 'Blue solar cell grid plate', hinglish: 'Dhoop se bijli banane wala panel' },
  'bldc-motor': { en: 'Red drone motor + propeller', hinglish: 'Drone ki pankhi + brushless motor' },
  'esc-30a': { en: 'Drone speed controller brick', hinglish: 'Drone motor speed controller' },
  mpu6050: { en: 'Blue 6-axis balance chip', hinglish: 'Drone balance / tilt sensor' },
  'l298n-driver': { en: 'Red board + silver heatsink', hinglish: 'Laal heatsink wala RC motor driver' },
  'tt-gear-motor': { en: 'Yellow gear + black RC wheel', hinglish: 'Peela gearbox + RC car ka pahiya' },
  'rf-receiver': { en: 'Teal wireless Bluetooth RX', hinglish: 'Remote / Bluetooth signal chip' },
  joystick: { en: 'Black thumb control stick', hinglish: 'Angoothe se ghumne wala joystick' },
  'cooling-fan': { en: 'Square 5-blade exhaust fan', hinglish: '5 pankhi wala chhota cooling fan' },
  'dc-motor': { en: 'Round silver motor + blade', hinglish: 'Gol silver DC motor' },
  servo: { en: 'Blue box + white rotating arm', hinglish: 'Angle par ghumne wali servo motor' },
  buzzer: { en: 'Round black beep speaker', hinglish: 'Beep awaz karne wala kala buzzer' },
  relay: { en: 'Blue cube appliance switch', hinglish: 'Neela box heavy switch (Relay)' },
  'resistor-220': { en: 'Red-Red-Brown color stripes', hinglish: 'LED bachane wala 220Ω resistor' },
  'resistor-1k': { en: 'Brown-Black-Red stripes', hinglish: 'Transistor base 1kΩ resistor' },
  'resistor-10k': { en: 'Brown-Black-Orange stripes', hinglish: 'Button pull-up 10kΩ resistor' },
  button: { en: 'Square silver tactile switch', hinglish: 'Dabane wala laal push button' },
  potentiometer: { en: 'Round turning volume knob', hinglish: 'Ghumane wala regulator knob' },
  ultrasonic: { en: 'Blue board + twin silver eyes', hinglish: '2 silver aankhon wala distance sensor' },
  dht11: { en: 'Sky-blue grid temp cube', hinglish: 'Neela jaali wala garmi sensor' },
  ldr: { en: 'Orange zig-zag light disc', hinglish: 'Roshni pehchanne wala sensor' },
  'pir-sensor': { en: 'White dome motion detector', hinglish: 'Safed gol motion sensor' },
  'gas-sensor': { en: 'Silver mesh smoke detector', hinglish: 'Jaali wala gas/dhuaan sensor' },
  'ir-sensor': { en: 'Twin LED line/obstacle eye', hinglish: '2 LED wala line/obstacle sensor' },
  'soil-sensor': { en: 'Two golden soil fork prongs', hinglish: 'Mitti me lagne wala 2-prong sensor' },
  oled: { en: 'Mini 0.96" dark pixel screen', hinglish: 'Chhoti neeli-kali OLED screen' },
  'lcd-16x2': { en: 'Green 16×2 backlit LCD screen', hinglish: 'Hari light wali 16×2 LCD screen' },
  'seven-segment': { en: 'Glowing red digital number', hinglish: 'Laal digital 0-9 number display' },
  'ir-remote': { en: 'Black dome TV remote sensor', hinglish: 'TV remote pakadne wala sensor' },
  'ac-bulb': { en: 'Glowing glass lamp bulb', hinglish: 'Smart home wala peela lamp bulb' },
  'breadboard-rail': { en: '5-hole shared power/GND rail', hinglish: '5-hole breadboard wire splitter' },
};

export function getPartVisualHint(typeId: ComponentTypeId, lang: LanguageCode): string {
  const entry = VISUAL_HINTS[typeId];
  if (!entry) return '';
  const useHinglish =
    lang === 'hinglish' || lang === 'hi' || lang === 'mr' || lang === 'gu' || lang === 'ur';
  return useHinglish ? entry.hinglish : entry.en;
}

interface PartThumbnailProps {
  typeId: ComponentTypeId;
  size?: number;
  className?: string;
}

/**
 * Tactile 3D-shaded realistic hardware component thumbnails with metallic gradients,
 * specular epoxy highlights, brushed aluminum tabs, chamfered leads & grounded drop shadows.
 */
export const PartThumbnail: React.FC<PartThumbnailProps> = React.memo(({ typeId, size = 54, className = '' }) => {
  const uid = useId().replace(/:/g, '');
  const gMetal = `${uid}-metal`;
  const gMetalH = `${uid}-metal-h`;
  const gLead = `${uid}-lead`;
  const gEpoxy = `${uid}-epoxy`;
  const gGold = `${uid}-gold`;
  const gCopper = `${uid}-copper`;
  const gPcbBlue = `${uid}-pcb-blue`;
  const gPcbRed = `${uid}-pcb-red`;
  const gPcbGreen = `${uid}-pcb-green`;

  const renderPartSvg = () => {
    switch (typeId) {
      case 'transistor-npn':
      case 'transistor-pnp':
      case 'transistor-jfet': {
        const topColor =
          typeId === 'transistor-pnp' ? '#4338CA' : typeId === 'transistor-jfet' ? '#047857' : '#334155';
        const botColor =
          typeId === 'transistor-pnp' ? '#1E1B4B' : typeId === 'transistor-jfet' ? '#022C22' : '#090D16';
        const code = typeId === 'transistor-pnp' ? 'BC557' : typeId === 'transistor-jfet' ? '2N5457' : 'BC547';
        const sub = typeId === 'transistor-pnp' ? 'PNP' : typeId === 'transistor-jfet' ? 'JFET' : 'NPN';
        const gradId = `${uid}-to92`;
        return (
          <g>
            <defs>
              <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor={topColor} />
                <stop offset="48%" stopColor={botColor} />
                <stop offset="100%" stopColor="#05070B" />
              </linearGradient>
            </defs>
            {/* Three realistic metallic tinned leads with specular gleam */}
            <path d="M 22 41 L 16 61" stroke={`url(#${gLead})`} strokeWidth={3.2} strokeLinecap="round" />
            <path d="M 32 41 L 32 62" stroke={`url(#${gLead})`} strokeWidth={3.2} strokeLinecap="round" />
            <path d="M 42 41 L 48 61" stroke={`url(#${gLead})`} strokeWidth={3.2} strokeLinecap="round" />
            {/* Side bevel rim of molded TO-92 D-package */}
            <path
              d="M 14.5 41.5 L 14.5 19.5 C 14.5 7, 49.5 7, 49.5 19.5 L 49.5 41.5 Z"
              fill="#05070B"
            />
            <path
              d="M 16 40.5 L 16 20 C 16 9.5, 48 9.5, 48 20 L 48 40.5 Z"
              fill={`url(#${gradId})`}
              stroke="rgba(255,255,255,0.16)"
              strokeWidth={0.8}
            />
            {/* Top curved specular rim */}
            <ellipse cx={32} cy={14.5} rx={12.5} ry={3.8} fill="rgba(255,255,255,0.22)" />
            {/* Flat front face bevel */}
            <rect x={18} y={20} width={28} height={19} rx={2} fill="rgba(0,0,0,0.22)" />
            <text x={32} y={29.5} textAnchor="middle" fill="#E2E8F0" fontSize={7.2} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
              {code}
            </text>
            <text x={32} y={37} textAnchor="middle" fill="#94A3B8" fontSize={5.8} fontFamily="IBM Plex Mono, monospace" fontWeight={600}>
              {sub}
            </text>
          </g>
        );
      }

      case 'mosfet-n':
      case 'mosfet-p':
      case 'transistor-darlington':
      case 'transistor-igbt': {
        const label =
          typeId === 'mosfet-n'
            ? 'IRFZ44'
            : typeId === 'mosfet-p'
              ? 'IRF954'
              : typeId === 'transistor-darlington'
                ? 'TIP122'
                : 'IGBT';
        const sub =
          typeId === 'mosfet-n'
            ? 'N-CH'
            : typeId === 'mosfet-p'
              ? 'P-CH'
              : typeId === 'transistor-darlington'
                ? 'DARL'
                : '600V';
        return (
          <g>
            {/* 3 stepped TO-220 tinned copper legs with upper shoulders */}
            {[18, 30.2, 42.4].map((lx) => (
              <g key={lx}>
                <rect x={lx - 0.6} y={44} width={4.8} height={5.5} rx={0.6} fill={`url(#${gMetal})`} />
                <rect x={lx} y={49} width={3.6} height={13} rx={0.8} fill={`url(#${gLead})`} stroke="#334155" strokeWidth={0.45} />
              </g>
            ))}
            {/* Brushed Aluminum Heatsink Tab with chamfered top corners & drilled screw bore */}
            <path
              d="M 18 5 L 46 5 L 49 8 L 49 22 L 15 22 L 15 8 Z"
              fill={`url(#${gMetalH})`}
              stroke="#475569"
              strokeWidth={1.1}
            />
            {/* Brushed hairline groove */}
            <line x1={17} y1={9} x2={47} y2={9} stroke="rgba(255,255,255,0.45)" strokeWidth={0.7} />
            {/* Counter-sunk screw mounting hole */}
            <circle cx={32} cy={13.5} r={5} fill="#64748B" />
            <circle cx={32} cy={13.5} r={3.8} fill="#1E293B" stroke="#E2E8F0" strokeWidth={0.6} />
            {/* Molded Black Matte TO-220 Epoxy Body with top bevel */}
            <rect x={13.5} y={20.5} width={37} height={24.5} rx={2.2} fill={`url(#${gEpoxy})`} stroke="#020617" strokeWidth={1.2} />
            <rect x={14.5} y={21.5} width={35} height={3} rx={1} fill="rgba(255,255,255,0.12)" />
            {/* Molded side notches */}
            <circle cx={14} cy={31} r={1.8} fill="#090D16" />
            <circle cx={50} cy={31} r={1.8} fill="#090D16" />
            <text x={32} y={32.5} textAnchor="middle" fill="#E2E8F0" fontSize={7.2} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
              {label}
            </text>
            <text x={32} y={40.5} textAnchor="middle" fill="#94A3B8" fontSize={5.5} fontFamily="IBM Plex Mono, monospace" fontWeight={600}>
              {sub}
            </text>
          </g>
        );
      }

      case 'led-red':
      case 'led-green':
      case 'led-blue': {
        const hi = typeId === 'led-red' ? '#FF8A8A' : typeId === 'led-green' ? '#6EE7B7' : '#93C5FD';
        const mid = typeId === 'led-red' ? '#EF4444' : typeId === 'led-green' ? '#10B981' : '#2563EB';
        const deep = typeId === 'led-red' ? '#7F1D1D' : typeId === 'led-green' ? '#064E3B' : '#1E3A8A';
        const ledGrad = `${uid}-led`;
        return (
          <g>
            <defs>
              <radialGradient id={ledGrad} cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor={hi} />
                <stop offset="45%" stopColor={mid} />
                <stop offset="100%" stopColor={deep} />
              </radialGradient>
            </defs>
            {/* Longer Anode (+) leg left, shorter Cathode (-) leg right */}
            <line x1={26} y1={38} x2={26} y2={62} stroke={`url(#${gLead})`} strokeWidth={3} strokeLinecap="round" />
            <line x1={38} y1={38} x2={38} y2={55} stroke={`url(#${gLead})`} strokeWidth={3} strokeLinecap="round" />
            {/* Flared translucent acrylic base collar */}
            <rect x={16.5} y={33} width={31} height={6.5} rx={2.8} fill={deep} stroke="rgba(255,255,255,0.2)" strokeWidth={0.7} />
            {/* Glossy 5mm hemisphere epoxy dome */}
            <path d="M 19.5 34 L 19.5 21 A 12.5 12.5 0 0 1 44.5 21 L 44.5 34 Z" fill={`url(#${ledGrad})`} stroke={deep} strokeWidth={0.9} />
            {/* Internal metallic cathode anvil silhouette inside translucent dome */}
            <path d="M 26 33 L 26 24 L 30 24 L 30 33 M 34 33 L 34 21 L 39 24 L 39 33" fill="rgba(15,23,42,0.34)" />
            {/* Crisp curved glass specular streak */}
            <path d="M 23.5 27 Q 23 16 30 13.5" fill="none" stroke="rgba(255,255,255,0.72)" strokeWidth={2.5} strokeLinecap="round" />
            <circle cx={24.5} cy={30.5} r={1.2} fill="rgba(255,255,255,0.55)" />
          </g>
        );
      }

      case 'resistor-220':
      case 'resistor-1k':
      case 'resistor-10k': {
        const bands =
          typeId === 'resistor-220'
            ? ['#DC2626', '#DC2626', '#78350F', '#D4AF37']
            : typeId === 'resistor-1k'
              ? ['#78350F', '#0F172A', '#DC2626', '#D4AF37']
              : ['#78350F', '#0F172A', '#EA580C', '#D4AF37'];
        const resGrad = `${uid}-res`;
        return (
          <g transform="rotate(-28 32 32)">
            <defs>
              <linearGradient id={resGrad} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FEF3C7" />
                <stop offset="35%" stopColor="#E6C38A" />
                <stop offset="78%" stopColor="#B8894B" />
                <stop offset="100%" stopColor="#7C5425" />
              </linearGradient>
            </defs>
            {/* Shiny tinned copper axial wire */}
            <line x1={2} y1={32} x2={62} y2={32} stroke={`url(#${gMetal})`} strokeWidth={3.4} strokeLinecap="round" />
            {/* Authentic dumbbell/peanut ceramic resistor contour */}
            <path
              d="M 14 23 C 14 19.5, 22 19.5, 24 22 L 40 22 C 42 19.5, 50 19.5, 50 23 L 50 41 C 50 44.5, 42 44.5, 40 42 L 24 42 C 22 44.5, 14 44.5, 14 41 Z"
              fill={`url(#${resGrad})`}
              stroke="#6B441B"
              strokeWidth={1.1}
            />
            {bands.map((c, idx) => (
              <rect key={idx} x={19.5 + idx * 7.2} y={idx === 0 || idx === 3 ? 21 : 22.2} width={3.6} height={idx === 0 || idx === 3 ? 22 : 19.6} rx={0.6} fill={c} />
            ))}
            {/* Glossy ceramic cylindrical highlight */}
            <rect x={16} y={24} width={32} height={3.5} rx={1.7} fill="rgba(255,255,255,0.34)" />
          </g>
        );
      }

      case 'diode': {
        const diodeGrad = `${uid}-diode`;
        return (
          <g transform="rotate(-28 32 32)">
            <defs>
              <linearGradient id={diodeGrad} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#475569" />
                <stop offset="28%" stopColor="#1E293B" />
                <stop offset="76%" stopColor="#0B0F19" />
                <stop offset="100%" stopColor="#020617" />
              </linearGradient>
            </defs>
            <line x1={2} y1={32} x2={62} y2={32} stroke={`url(#${gMetal})`} strokeWidth={3.4} strokeLinecap="round" />
            <rect x={14} y={20.5} width={36} height={23} rx={3.2} fill={`url(#${diodeGrad})`} stroke="#020617" strokeWidth={1.1} />
            {/* Metallic silver cathode band */}
            <rect x={39.5} y={21} width={6.2} height={22} fill={`url(#${gMetal})`} />
            {/* Specular cylindrical top sheen */}
            <rect x={15.5} y={23} width={33} height={3.2} rx={1.5} fill="rgba(255,255,255,0.22)" />
            <text x={27} y={35} textAnchor="middle" fill="#94A3B8" fontSize={5.4} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
              1N4007
            </text>
          </g>
        );
      }

      case 'battery-9v': {
        return (
          <g>
            <rect x={19} y={5} width={8.5} height={7} rx={1.6} fill={`url(#${gMetalH})`} stroke="#475569" strokeWidth={0.9} />
            <rect x={36.5} y={5} width={8.5} height={7} rx={1.6} fill={`url(#${gMetalH})`} stroke="#475569" strokeWidth={0.9} />
            <rect x={13.5} y={11.5} width={37} height={47} rx={4.5} fill={`url(#${gEpoxy})`} stroke="#020617" strokeWidth={1.2} />
            <rect x={14.5} y={12.5} width={35} height={16.5} rx={3.5} fill={`url(#${gCopper})`} />
            <rect x={16.5} y={13} width={4.5} height={44} rx={2} fill="rgba(255,255,255,0.14)" />
            <text x={32} y={24} textAnchor="middle" fill="#FFFFFF" fontSize={9.5} fontFamily="IBM Plex Mono, monospace" fontWeight={800}>
              9V
            </text>
            <text x={32} y={43} textAnchor="middle" fill="#FDE68A" fontSize={7.8} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
              + / -
            </text>
          </g>
        );
      }

      case 'battery-liion': {
        return (
          <g transform="rotate(-22 32 32)">
            <rect x={5} y={26} width={6} height={12} rx={1.5} fill={`url(#${gMetal})`} stroke="#475569" strokeWidth={0.9} />
            <rect x={11} y={17.5} width={47} height={29} rx={6} fill={`url(#${gPcbBlue})`} stroke="#1E3A8A" strokeWidth={1.3} />
            <rect x={14} y={20.5} width={41} height={5.5} rx={2.5} fill="rgba(255,255,255,0.28)" />
            <text x={34.5} y={37.5} textAnchor="middle" fill="#FFFFFF" fontSize={8.2} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
              18650
            </text>
          </g>
        );
      }

      case 'battery-lipo-3s': {
        return (
          <g>
            <path d="M 46 22 Q 56 14 58 24" fill="none" stroke="#DC2626" strokeWidth={2.5} />
            <path d="M 46 28 Q 56 20 58 30" fill="none" stroke="#0F172A" strokeWidth={2.5} />
            <rect x={53.5} y={21} width={7.5} height={11} rx={1.6} fill={`url(#${gGold})`} stroke="#854D0E" strokeWidth={0.9} />
            <rect x={5.5} y={15.5} width={45} height={35} rx={4.5} fill={`url(#${gEpoxy})`} stroke="#020617" strokeWidth={1.3} />
            <rect x={9} y={19.5} width={38} height={13} rx={2} fill={`url(#${gGold})`} />
            <text x={28} y={28.5} textAnchor="middle" fill="#0F172A" fontSize={7.5} fontFamily="IBM Plex Mono, monospace" fontWeight={800}>
              3S LiPo
            </text>
            <text x={28} y={44} textAnchor="middle" fill="#CBD5E1" fontSize={7.2} fontFamily="IBM Plex Mono, monospace">
              11.1V
            </text>
          </g>
        );
      }

      case 'battery-aa-pack': {
        return (
          <g>
            <rect x={7.5} y={13.5} width={49} height={39} rx={4.5} fill={`url(#${gEpoxy})`} stroke="#334155" strokeWidth={1.2} />
            {[12, 23, 34, 45].map((bx) => (
              <g key={bx}>
                <rect x={bx} y={18} width={8} height={30} rx={1.5} fill="#334155" stroke="#64748B" strokeWidth={0.7} />
                <rect x={bx} y={18} width={8} height={8.5} rx={1} fill={`url(#${gCopper})`} />
                <rect x={bx + 1.2} y={19} width={1.6} height={27} fill="rgba(255,255,255,0.18)" />
              </g>
            ))}
          </g>
        );
      }

      case 'solar-panel': {
        return (
          <g>
            <rect x={5.5} y={11.5} width={53} height={41} rx={3.5} fill={`url(#${gMetalH})`} stroke="#475569" strokeWidth={1.2} />
            <rect x={8} y={14} width={48} height={36} rx={2} fill={`url(#${gPcbBlue})`} />
            {[20, 32, 44].map((gx) => (
              <line key={gx} x1={gx} y1={14} x2={gx} y2={50} stroke="rgba(186,230,253,0.75)" strokeWidth={1} />
            ))}
            {[26, 38].map((gy) => (
              <line key={gy} x1={8} y1={gy} x2={56} y2={gy} stroke="rgba(186,230,253,0.75)" strokeWidth={1} />
            ))}
            <path d="M 8 14 L 34 14 L 18 50 L 8 50 Z" fill="rgba(255,255,255,0.12)" />
          </g>
        );
      }

      case 'bldc-motor': {
        return (
          <g>
            <circle cx={32} cy={34} r={24} fill="none" stroke="rgba(148,163,184,0.5)" strokeWidth={1.2} strokeDasharray="3 2" />
            <circle cx={32} cy={34} r={13.5} fill={`url(#${gPcbRed})`} stroke="#7F1D1D" strokeWidth={1.4} />
            <rect x={5} y={30} width={54} height={8} rx={4} fill={`url(#${gEpoxy})`} stroke="#475569" strokeWidth={0.8} />
            <rect x={28} y={10} width={8} height={48} rx={4} fill={`url(#${gPcbBlue})`} opacity={0.92} />
            <circle cx={32} cy={34} r={5.2} fill={`url(#${gMetalH})`} stroke="#1E293B" strokeWidth={1.2} />
          </g>
        );
      }

      case 'esc-30a': {
        return (
          <g>
            <line x1={5} y1={24} x2={16} y2={24} stroke="#DC2626" strokeWidth={3.2} strokeLinecap="round" />
            <line x1={5} y1={38} x2={16} y2={38} stroke="#0F172A" strokeWidth={3.2} strokeLinecap="round" />
            <line x1={48} y1={22} x2={59} y2={22} stroke="#0284C7" strokeWidth={2.5} strokeLinecap="round" />
            <line x1={48} y1={32} x2={59} y2={32} stroke="#EAB308" strokeWidth={2.5} strokeLinecap="round" />
            <line x1={48} y1={42} x2={59} y2={42} stroke="#10B981" strokeWidth={2.5} strokeLinecap="round" />
            <rect x={14} y={14} width={36} height={36} rx={4} fill={`url(#${gEpoxy})`} stroke="#334155" strokeWidth={1.2} />
            <rect x={17} y={18} width={30} height={12} rx={2} fill={`url(#${gCopper})`} />
            <text x={32} y={27} textAnchor="middle" fill="#FFFFFF" fontSize={7.8} fontFamily="IBM Plex Mono, monospace" fontWeight={800}>
              30A
            </text>
            <text x={32} y={42} textAnchor="middle" fill="#38BDF8" fontSize={7.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
              ESC
            </text>
          </g>
        );
      }

      case 'mpu6050': {
        return (
          <g>
            <rect x={8} y={14} width={48} height={36} rx={4} fill={`url(#${gPcbBlue})`} stroke="#1E3A8A" strokeWidth={1.4} />
            <rect x={23} y={22} width={18} height={18} rx={2} fill={`url(#${gEpoxy})`} stroke="#93C5FD" strokeWidth={1} />
            <path d="M 32 17 L 32 22 M 42 31 L 48 31" stroke="#FDE047" strokeWidth={1.6} strokeLinecap="round" />
            {[16, 26, 38, 48].map((px) => (
              <circle key={px} cx={px} cy={46} r={2.4} fill={`url(#${gGold})`} stroke="#78350F" strokeWidth={0.5} />
            ))}
          </g>
        );
      }

      case 'l298n-driver': {
        return (
          <g>
            <rect x={7.5} y={14} width={49} height={40} rx={4} fill={`url(#${gPcbRed})`} stroke="#7F1D1D" strokeWidth={1.4} />
            <rect x={18} y={9.5} width={28} height={21} rx={2} fill={`url(#${gMetalH})`} stroke="#475569" strokeWidth={1.1} />
            {[23, 28, 33, 38, 43].map((hx) => (
              <line key={hx} x1={hx} y1={10.5} x2={hx} y2={29.5} stroke="#334155" strokeWidth={1.3} />
            ))}
            <rect x={10} y={38} width={14} height={12} rx={1.5} fill={`url(#${gPcbBlue})`} stroke="#1E3A8A" />
            <rect x={40} y={38} width={14} height={12} rx={1.5} fill={`url(#${gPcbBlue})`} stroke="#1E3A8A" />
          </g>
        );
      }

      case 'tt-gear-motor': {
        return (
          <g>
            <rect x={5.5} y={24} width={25} height={18} rx={3} fill={`url(#${gGold})`} stroke="#A16207" strokeWidth={1.2} />
            <circle cx={42} cy={33} r={18} fill={`url(#${gEpoxy})`} stroke="#334155" strokeWidth={1.5} />
            <circle cx={42} cy={33} r={11.5} fill={`url(#${gGold})`} stroke="#A16207" strokeWidth={1} />
            <line x1={32} y1={33} x2={52} y2={33} stroke="#0F172A" strokeWidth={2.5} />
            <line x1={42} y1={23} x2={42} y2={43} stroke="#0F172A" strokeWidth={2.5} />
            <circle cx={42} cy={33} r={3.5} fill={`url(#${gMetalH})`} />
          </g>
        );
      }

      case 'rf-receiver': {
        return (
          <g>
            <rect x={7.5} y={14} width={49} height={36} rx={4} fill={`url(#${gPcbGreen})`} stroke="#064E3B" strokeWidth={1.4} />
            <rect x={13.5} y={19.5} width={21} height={17} rx={2} fill={`url(#${gMetalH})`} stroke="#475569" strokeWidth={1} />
            <path d="M 39 36 L 39 22 L 45 22 L 45 34 L 51 34 L 51 22" fill="none" stroke={`url(#${gGold})`} strokeWidth={2.2} />
          </g>
        );
      }

      case 'joystick': {
        return (
          <g>
            <rect x={9.5} y={12} width={45} height={42} rx={5} fill={`url(#${gEpoxy})`} stroke="#334155" strokeWidth={1.2} />
            <circle cx={32} cy={33} r={16} fill="#05070B" stroke="#475569" strokeWidth={1.3} />
            <circle cx={32} cy={31} r={10.5} fill={`url(#${gEpoxy})`} stroke="#94A3B8" strokeWidth={1.3} />
            <circle cx={30} cy={28} r={4} fill="rgba(255,255,255,0.18)" />
          </g>
        );
      }

      case 'cooling-fan': {
        return (
          <g>
            <rect x={8} y={8} width={48} height={48} rx={7} fill={`url(#${gEpoxy})`} stroke="#334155" strokeWidth={1.3} />
            <circle cx={32} cy={32} r={19.5} fill="#05070B" stroke="#475569" strokeWidth={1.2} />
            {[0, 72, 144, 216, 288].map((deg) => (
              <path
                key={deg}
                d="M 32 32 L 26.5 15.5 Q 35 13.5 38.5 22 Z"
                fill="#38BDF8"
                opacity={0.9}
                transform={`rotate(${deg} 32 32)`}
              />
            ))}
            <circle cx={32} cy={32} r={5.8} fill={`url(#${gMetalH})`} stroke="#0F172A" strokeWidth={1.2} />
          </g>
        );
      }

      case 'dc-motor': {
        return (
          <g>
            <circle cx={32} cy={34} r={20} fill={`url(#${gMetalH})`} stroke="#475569" strokeWidth={1.5} />
            <circle cx={32} cy={34} r={14} fill="#CBD5E1" stroke="#94A3B8" strokeWidth={0.9} />
            <rect x={28} y={17} width={8} height={34} rx={3} fill={`url(#${gPcbBlue})`} />
            <rect x={15} y={30} width={34} height={8} rx={3} fill={`url(#${gPcbBlue})`} />
            <circle cx={32} cy={34} r={4.5} fill={`url(#${gEpoxy})`} />
          </g>
        );
      }

      case 'servo': {
        return (
          <g>
            <rect x={9.5} y={20} width={45} height={28} rx={4} fill={`url(#${gPcbBlue})`} stroke="#0369A1" strokeWidth={1.4} />
            <circle cx={40} cy={34} r={9.5} fill="#E0F2FE" stroke="#0369A1" strokeWidth={1.1} />
            <g transform="translate(40, 34) rotate(-35)">
              <rect x={-3.5} y={-18} width={7} height={22} rx={3.5} fill="#F8FAFC" stroke="#334155" strokeWidth={1.1} />
              <circle cx={0} cy={0} r={2.6} fill={`url(#${gMetal})`} stroke="#1E293B" strokeWidth={0.7} />
            </g>
          </g>
        );
      }

      case 'buzzer': {
        return (
          <g>
            <line x1={24} y1={45} x2={24} y2={60} stroke={`url(#${gLead})`} strokeWidth={2.8} strokeLinecap="round" />
            <line x1={40} y1={45} x2={40} y2={60} stroke={`url(#${gLead})`} strokeWidth={2.8} strokeLinecap="round" />
            <circle cx={32} cy={29} r={19.5} fill={`url(#${gEpoxy})`} stroke="#334155" strokeWidth={1.4} />
            <circle cx={32} cy={29} r={6.5} fill="#020617" stroke="#64748B" strokeWidth={1.2} />
            <circle cx={32} cy={29} r={3} fill={`url(#${gGold})`} />
            <text x={20} y={22} fill="#E2E8F0" fontSize={10} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>+</text>
          </g>
        );
      }

      case 'relay': {
        return (
          <g>
            <rect x={6} y={14} width={52} height={36} rx={4} fill={`url(#${gEpoxy})`} stroke="#334155" strokeWidth={1.2} />
            <rect x={10.5} y={18.5} width={31} height={27} rx={2.5} fill={`url(#${gPcbBlue})`} stroke="#38BDF8" strokeWidth={1} />
            <rect x={45} y={19} width={9.5} height={26} rx={1.5} fill={`url(#${gPcbGreen})`} stroke="#14532D" strokeWidth={0.9} />
            <text x={26} y={35} textAnchor="middle" fill="#FFFFFF" fontSize={7.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
              5V DC
            </text>
          </g>
        );
      }

      case 'button': {
        return (
          <g>
            <line x1={18} y1={47} x2={18} y2={59} stroke={`url(#${gLead})`} strokeWidth={3} strokeLinecap="round" />
            <line x1={46} y1={47} x2={46} y2={59} stroke={`url(#${gLead})`} strokeWidth={3} strokeLinecap="round" />
            <rect x={12} y={14} width={40} height={34} rx={5} fill={`url(#${gMetalH})`} stroke="#475569" strokeWidth={1.3} />
            <circle cx={18} cy={20} r={2.2} fill="#1E293B" />
            <circle cx={46} cy={20} r={2.2} fill="#1E293B" />
            <circle cx={18} cy={42} r={2.2} fill="#1E293B" />
            <circle cx={46} cy={42} r={2.2} fill="#1E293B" />
            <circle cx={32} cy={31} r={11} fill={`url(#${gPcbRed})`} stroke="#7F1D1D" strokeWidth={1.4} />
            <ellipse cx={28.5} cy={26.5} rx={3.8} ry={2.4} fill="rgba(255,255,255,0.52)" />
          </g>
        );
      }

      case 'potentiometer': {
        return (
          <g>
            {[20, 32, 44].map((px) => (
              <line key={px} x1={px} y1={45} x2={px} y2={60} stroke={`url(#${gLead})`} strokeWidth={2.6} strokeLinecap="round" />
            ))}
            <rect x={13.5} y={12} width={37} height={34} rx={6} fill={`url(#${gPcbBlue})`} stroke="#1E3A8A" strokeWidth={1.4} />
            <circle cx={32} cy={29} r={13} fill={`url(#${gMetalH})`} stroke="#475569" strokeWidth={1.3} />
            <line x1={32} y1={29} x2={40} y2={21} stroke="#0F172A" strokeWidth={3} strokeLinecap="round" />
          </g>
        );
      }

      case 'ultrasonic': {
        return (
          <g>
            {[20, 28, 36, 44].map((px) => (
              <line key={px} x1={px} y1={45} x2={px} y2={58} stroke={`url(#${gLead})`} strokeWidth={2.3} strokeLinecap="round" />
            ))}
            <rect x={4.5} y={14} width={55} height={32} rx={4} fill={`url(#${gPcbBlue})`} stroke="#1E3A8A" strokeWidth={1.4} />
            <circle cx={19} cy={30} r={11.2} fill={`url(#${gMetalH})`} stroke="#475569" strokeWidth={1.4} />
            <circle cx={19} cy={30} r={6.8} fill="#1E293B" stroke="#94A3B8" strokeWidth={0.7} strokeDasharray="2 1.5" />
            <circle cx={45} cy={30} r={11.2} fill={`url(#${gMetalH})`} stroke="#475569" strokeWidth={1.4} />
            <circle cx={45} cy={30} r={6.8} fill="#1E293B" stroke="#94A3B8" strokeWidth={0.7} strokeDasharray="2 1.5" />
            <rect x={28} y={16} width={8} height={5} rx={2} fill={`url(#${gMetalH})`} />
          </g>
        );
      }

      case 'dht11': {
        return (
          <g>
            {[22, 32, 42].map((px) => (
              <line key={px} x1={px} y1={47} x2={px} y2={60} stroke={`url(#${gLead})`} strokeWidth={2.5} strokeLinecap="round" />
            ))}
            <rect x={14} y={10} width={36} height={38} rx={4} fill="#0EA5E9" stroke="#0369A1" strokeWidth={1.4} />
            <rect x={16} y={12} width={32} height={4} rx={1.5} fill="rgba(255,255,255,0.28)" />
            {[18, 26, 34, 42].map((gx) => (
              <line key={gx} x1={gx} y1={17} x2={gx} y2={39} stroke="#0369A1" strokeWidth={1.4} />
            ))}
            {[21, 29, 37].map((gy) => (
              <line key={gy} x1={17} y1={gy} x2={47} y2={gy} stroke="#0369A1" strokeWidth={1.4} />
            ))}
          </g>
        );
      }

      case 'ldr': {
        return (
          <g>
            <line x1={24} y1={45} x2={24} y2={60} stroke={`url(#${gLead})`} strokeWidth={2.6} strokeLinecap="round" />
            <line x1={40} y1={45} x2={40} y2={60} stroke={`url(#${gLead})`} strokeWidth={2.6} strokeLinecap="round" />
            <circle cx={32} cy={28} r={18} fill={`url(#${gCopper})`} stroke="#78350F" strokeWidth={1.5} />
            <path
              d="M 19 22 Q 32 18 45 22 M 19 28 Q 32 24 45 28 M 19 34 Q 32 30 45 34"
              stroke="#991B1B"
              strokeWidth={2.3}
              fill="none"
            />
            <ellipse cx={27} cy={19} rx={6} ry={2.5} fill="rgba(255,255,255,0.38)" />
          </g>
        );
      }

      case 'pir-sensor': {
        return (
          <g>
            <rect x={10} y={12} width={44} height={40} rx={5} fill={`url(#${gPcbGreen})`} stroke="#14532D" strokeWidth={1.4} />
            <circle cx={32} cy={32} r={16.5} fill="#F8FAFC" stroke="#94A3B8" strokeWidth={1.4} />
            <circle cx={32} cy={32} r={10.5} fill="none" stroke="#CBD5E1" strokeWidth={1.2} strokeDasharray="3 2" />
            <circle cx={32} cy={32} r={4.2} fill="#E2E8F0" />
          </g>
        );
      }

      case 'gas-sensor': {
        return (
          <g>
            <rect x={10} y={12} width={44} height={40} rx={5} fill={`url(#${gPcbBlue})`} stroke="#1E3A8A" strokeWidth={1.4} />
            <circle cx={32} cy={32} r={15.5} fill={`url(#${gMetalH})`} stroke="#475569" strokeWidth={1.4} />
            <circle cx={32} cy={32} r={10.5} fill="#64748B" stroke="#E2E8F0" strokeWidth={0.9} strokeDasharray="2 2" />
          </g>
        );
      }

      case 'ir-sensor': {
        return (
          <g>
            <rect x={8} y={16} width={48} height={32} rx={4} fill={`url(#${gPcbBlue})`} stroke="#1E3A8A" strokeWidth={1.4} />
            <circle cx={21} cy={28} r={6.5} fill="#F8FAFC" stroke="#64748B" strokeWidth={1.2} />
            <circle cx={43} cy={28} r={6.5} fill={`url(#${gEpoxy})`} stroke="#64748B" strokeWidth={1.2} />
            <rect x={28} y={35} width={8} height={8} rx={1} fill="#38BDF8" />
          </g>
        );
      }

      case 'soil-sensor': {
        return (
          <g>
            <rect x={14} y={10} width={36} height={14} rx={3} fill={`url(#${gEpoxy})`} stroke="#475569" strokeWidth={1.2} />
            <path d="M 18 24 L 18 54 L 26 58 L 28 24 Z" fill={`url(#${gGold})`} stroke="#92400E" strokeWidth={1.2} />
            <path d="M 36 24 L 38 58 L 46 54 L 46 24 Z" fill={`url(#${gGold})`} stroke="#92400E" strokeWidth={1.2} />
          </g>
        );
      }

      case 'oled': {
        return (
          <g>
            <rect x={6} y={12} width={52} height={40} rx={4} fill={`url(#${gPcbBlue})`} stroke="#1E293B" strokeWidth={1.4} />
            <rect x={10.5} y={17.5} width={43} height={29} rx={2} fill="#020617" stroke="#475569" strokeWidth={1} />
            <line x1={16} y1={26} x2={44} y2={26} stroke="#38BDF8" strokeWidth={2.2} strokeLinecap="round" />
            <line x1={16} y1={34} x2={36} y2={34} stroke="#34D399" strokeWidth={2} strokeLinecap="round" />
            <path d="M 11 18 L 26 18 L 15 46 L 11 46 Z" fill="rgba(255,255,255,0.09)" />
          </g>
        );
      }

      case 'lcd-16x2': {
        return (
          <g>
            <rect x={4} y={14} width={56} height={36} rx={4} fill={`url(#${gPcbGreen})`} stroke="#14532D" strokeWidth={1.4} />
            <rect x={8.5} y={18.5} width={47} height={25} rx={2} fill="#84CC16" stroke="#1E293B" strokeWidth={1.6} />
            <text x={32} y={29.5} textAnchor="middle" fill="#1A2E05" fontSize={7.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
              16x2 LCD
            </text>
            <text x={32} y={38.5} textAnchor="middle" fill="#1A2E05" fontSize={6.5} fontFamily="IBM Plex Mono, monospace">
              READY
            </text>
          </g>
        );
      }

      case 'seven-segment': {
        return (
          <g>
            <rect x={16} y={8} width={32} height={48} rx={4} fill={`url(#${gEpoxy})`} stroke="#334155" strokeWidth={1.3} />
            <rect x={21} y={13} width={22} height={38} rx={2} fill="#05070B" />
            <text x={32} y={42} textAnchor="middle" fill="#EF4444" fontSize={28} fontFamily="monospace" fontWeight={700}>
              8
            </text>
          </g>
        );
      }

      case 'ir-remote': {
        return (
          <g>
            <rect x={16} y={14} width={32} height={30} rx={4} fill={`url(#${gEpoxy})`} stroke="#475569" strokeWidth={1.3} />
            <circle cx={32} cy={29} r={9} fill="#020617" stroke="#64748B" strokeWidth={1.3} />
            <path d="M 22 10 Q 32 4 42 10" fill="none" stroke="#EF4444" strokeWidth={1.8} strokeLinecap="round" />
            <line x1={24} y1={44} x2={24} y2={56} stroke={`url(#${gLead})`} strokeWidth={2.4} />
            <line x1={32} y1={44} x2={32} y2={56} stroke={`url(#${gLead})`} strokeWidth={2.4} />
            <line x1={40} y1={44} x2={40} y2={56} stroke={`url(#${gLead})`} strokeWidth={2.4} />
          </g>
        );
      }

      case 'ac-bulb': {
        return (
          <g>
            <circle cx={32} cy={25} r={16} fill="#FEF08A" stroke="#CA8A04" strokeWidth={1.4} />
            <path d="M 27 26 Q 32 18 37 26" fill="none" stroke="#B45309" strokeWidth={1.8} />
            <ellipse cx={26} cy={18} rx={4} ry={2.4} fill="rgba(255,255,255,0.65)" />
            <rect x={25} y={40} width={14} height={10} rx={2} fill={`url(#${gMetalH})`} stroke="#475569" strokeWidth={1.1} />
            <rect x={27} y={50} width={10} height={4} rx={1} fill="#334155" />
          </g>
        );
      }

      case 'breadboard-rail': {
        return (
          <g>
            <rect x={6} y={18} width={52} height={28} rx={4} fill="#F8FAFC" stroke="#94A3B8" strokeWidth={1.4} />
            <line x1={12} y1={24} x2={52} y2={24} stroke="#DC2626" strokeWidth={2} />
            {[14, 23, 32, 41, 50].map((cx) => (
              <rect key={cx} x={cx - 2.5} y={30} width={5} height={8} rx={1} fill="#0F172A" />
            ))}
          </g>
        );
      }

      default:
        return <rect x={12} y={12} width={40} height={40} rx={6} fill={`url(#${gEpoxy})`} />;
    }
  };

  return (
    <div
      style={{ width: size, height: size }}
      className={`shrink-0 rounded-xl bg-gradient-to-b from-[#FAF7F1] to-[#EFE8DA] dark:from-[#161B25] dark:to-[#0C0E14] border border-[#DDD4C4] dark:border-[#232836] flex items-center justify-center p-1 ${className}`}
    >
      <svg viewBox="0 0 64 64" className="w-full h-full overflow-visible" aria-hidden="true">
        <defs>
          <linearGradient id={gMetal} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F8FAFC" />
            <stop offset="45%" stopColor="#CBD5E1" />
            <stop offset="100%" stopColor="#64748B" />
          </linearGradient>
          <linearGradient id={gMetalH} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F1F5F9" />
            <stop offset="48%" stopColor="#CBD5E1" />
            <stop offset="100%" stopColor="#64748B" />
          </linearGradient>
          <linearGradient id={gLead} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#64748B" />
            <stop offset="50%" stopColor="#E2E8F0" />
            <stop offset="100%" stopColor="#475569" />
          </linearGradient>
          <linearGradient id={gEpoxy} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#334155" />
            <stop offset="45%" stopColor="#161B26" />
            <stop offset="100%" stopColor="#07090F" />
          </linearGradient>
          <linearGradient id={gGold} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="50%" stopColor="#EAB308" />
            <stop offset="100%" stopColor="#A16207" />
          </linearGradient>
          <linearGradient id={gCopper} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FBBF24" />
            <stop offset="55%" stopColor="#D97706" />
            <stop offset="100%" stopColor="#92400E" />
          </linearGradient>
          <linearGradient id={gPcbBlue} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#2563EB" />
            <stop offset="100%" stopColor="#1E3A8A" />
          </linearGradient>
          <linearGradient id={gPcbRed} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#DC2626" />
            <stop offset="100%" stopColor="#7F1D1D" />
          </linearGradient>
          <linearGradient id={gPcbGreen} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#16A34A" />
            <stop offset="100%" stopColor="#065F46" />
          </linearGradient>
        </defs>
        {renderPartSvg()}
      </svg>
    </div>
  );
});
PartThumbnail.displayName = 'PartThumbnail';

interface BoardThumbnailProps {
  board: BoardSpec;
  size?: number;
  frameless?: boolean;
}

/**
 * Real Offscreen 3D Isometric Studio Board Thumbnail.
 * Displays an authentic 3D-rendered PNG of the actual PCB model (with clearcoat solder mask,
 * metallic USB shell, chips, headers, and soft contact shadow) instead of a flat 2D icon.
 */
export const BoardThumbnail: React.FC<BoardThumbnailProps> = React.memo(({
  board,
  size = 52,
  frameless = false,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [imgUrl, setImgUrl] = useState<string | null>(() => getCachedBoard3DThumbnail(board.id));
  const [isNearViewport, setIsNearViewport] = useState<boolean>(() => Boolean(getCachedBoard3DThumbnail(board.id)));

  useEffect(() => {
    const cached = getCachedBoard3DThumbnail(board.id);
    if (cached) {
      setImgUrl(cached);
      setIsNearViewport(true);
      return;
    }
    setImgUrl(null);
    if (isNearViewport) return;

    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setIsNearViewport(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setIsNearViewport(true);
          observer.disconnect();
        }
      },
      { rootMargin: '140px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [board.id, isNearViewport]);

  useEffect(() => {
    if (!isNearViewport) return;
    const cached = getCachedBoard3DThumbnail(board.id);
    if (cached) {
      setImgUrl(cached);
      return;
    }
    return requestBoard3DThumbnail(board, (url) => {
      setImgUrl(url);
    });
  }, [board, isNearViewport]);

  const widthPx = Math.round(size * 1.38);

  return (
    <div
      ref={containerRef}
      style={{ width: widthPx, height: size }}
      className={
        frameless
          ? 'shrink-0 flex items-center justify-center overflow-visible'
          : 'shrink-0 rounded-xl bg-gradient-to-b from-[#FAF7F1] to-[#EFE8DA] dark:from-[#141822] dark:to-[#0A0C12] border border-[#DDD4C4] dark:border-[#232836] flex items-center justify-center p-0.5 overflow-hidden'
      }
    >
      {imgUrl ? (
        <img
          src={imgUrl}
          alt={board.shortName}
          draggable={false}
          decoding="async"
          className="w-full h-full object-contain select-none"
        />
      ) : (
        <svg
          viewBox="0 0 96 68"
          className="w-full h-full select-none drop-shadow-[0_3px_5px_rgba(15,23,42,0.22)]"
          aria-hidden="true"
        >
          {/* PCB FR4 substrate with realistic rounded corners & subtle bevel */}
          <rect x="8" y="8" width="80" height="52" rx="6" fill={board.pcbColor} />
          <rect
            x="9.5"
            y="9.5"
            width="77"
            height="49"
            rx="5"
            fill="none"
            stroke="rgba(255,255,255,0.24)"
            strokeWidth="1.2"
          />
          {/* Top & bottom black female pin header strips */}
          <rect x="24" y="11" width="48" height="5.5" rx="1.2" fill="#181D26" />
          <rect x="26" y="51.5" width="44" height="5.5" rx="1.2" fill="#181D26" />
          {/* Header gold sockets */}
          <line
            x1="27"
            y1="13.8"
            x2="69"
            y2="13.8"
            stroke="#D4AF37"
            strokeWidth="1.6"
            strokeDasharray="2.5 2.5"
          />
          <line
            x1="29"
            y1="54.2"
            x2="67"
            y2="54.2"
            stroke="#D4AF37"
            strokeWidth="1.6"
            strokeDasharray="2.5 2.5"
          />
          {/* Metallic USB-C / USB port on left edge */}
          <rect x="4" y="24" width="14" height="20" rx="2.5" fill="#CBD5E1" stroke="#64748B" strokeWidth="1" />
          <rect x="6" y="28" width="7" height="12" rx="1" fill="#94A3B8" />
          {/* Main MCU / SoC Silicon Package */}
          <rect x="40" y="23" width="22" height="22" rx="2.5" fill="#1E2430" stroke="#475569" strokeWidth="1" />
          <circle cx="44" cy="27" r="1.4" fill="#94A3B8" />
          {/* RF shield / secondary crystal */}
          <rect x="68" y="24" width="14" height="16" rx="2" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="0.9" />
          {/* Corner gold mounting pads */}
          <circle cx="14.5" cy="14.5" r="2.6" fill="#D4AF37" />
          <circle cx="14.5" cy="14.5" r="1.3" fill="#1E293B" />
          <circle cx="81.5" cy="14.5" r="2.6" fill="#D4AF37" />
          <circle cx="81.5" cy="14.5" r="1.3" fill="#1E293B" />
          <circle cx="14.5" cy="53.5" r="2.6" fill="#D4AF37" />
          <circle cx="14.5" cy="53.5" r="1.3" fill="#1E293B" />
          <circle cx="81.5" cy="53.5" r="2.6" fill="#D4AF37" />
          <circle cx="81.5" cy="53.5" r="1.3" fill="#1E293B" />
          {/* Status power LED */}
          <circle cx="28" cy="34" r="2" fill="#22C55E" />
        </svg>
      )}
    </div>
  );
});
BoardThumbnail.displayName = 'BoardThumbnail';
