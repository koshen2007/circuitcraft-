import React, { useMemo } from 'react';
import type { BoardSpec, PinDef, PinRef } from '../types/hardware';

interface SvgBoardGraphicProps {
  board: BoardSpec;
  x: number;
  y: number;
  isRunning: boolean;
  activeGpioPins: readonly string[];
  selectedPin: PinRef | null;
  highlightedPinIds: readonly string[];
  onPinClick: (ref: PinRef) => void;
  onPinHover: (info: string | null) => void;
}

const PIN_ROLE_COLORS: Record<string, string> = {
  power: '#EF4444',
  gnd: '#334155',
  gpio: '#0EA5E9',
  pwm: '#F59E0B',
  analog: '#10B981',
  i2c: '#8B5CF6',
  spi: '#EC4899',
  uart: '#06B6D4',
};

export const SvgBoardGraphic: React.FC<SvgBoardGraphicProps> = React.memo(({
  board,
  x,
  y,
  isRunning,
  activeGpioPins,
  selectedPin,
  highlightedPinIds,
  onPinClick,
  onPinHover,
}) => {
  const isLeftPin = (p: PinDef) => p.x < board.width / 2;
  const gradPrefix = `pcb-${board.id.replace(/[^a-z0-9]/gi, '')}`;

  const { leftPins, rightPins, leftStripTop, leftStripBottom, rightStripTop, rightStripBottom } =
    useMemo(() => {
      const left = board.pins.filter((p) => p.x < board.width / 2);
      const right = board.pins.filter((p) => p.x >= board.width / 2);
      return {
        leftPins: left,
        rightPins: right,
        leftStripTop: left.length > 0 ? Math.min(...left.map((p) => p.y)) - 11 : 0,
        leftStripBottom: left.length > 0 ? Math.max(...left.map((p) => p.y)) + 11 : 0,
        rightStripTop: right.length > 0 ? Math.min(...right.map((p) => p.y)) - 11 : 0,
        rightStripBottom: right.length > 0 ? Math.max(...right.map((p) => p.y)) + 11 : 0,
      };
    }, [board]);

  const activeGpioSet = useMemo(() => new Set(activeGpioPins), [activeGpioPins]);
  const highlightedPinSet = useMemo(() => new Set(highlightedPinIds), [highlightedPinIds]);

  const isD13High =
    isRunning &&
    (activeGpioSet.has('D13') ||
      activeGpioSet.has('D2') ||
      activeGpioSet.has('PC13') ||
      activeGpioSet.has('GP15'));

  const renderAuthenticHardware = () => {
    const w = board.width;
    const h = board.height;
    const cx = w / 2;

    // 1. ARDUINO UNO R4 WiFi (USB-C + 12x8 LED Matrix + ESP32-S3) & ARDUINO MEGA 2560
    if (board.id === 'arduino-uno' || board.id === 'arduino-mega') {
      const isMega = board.id === 'arduino-mega';
      // 8x6 miniature heart / wave pattern on Uno R4 WiFi 12x8 SMD LED Matrix
      const heartPixels = new Set([
        '1-1', '2-1', '5-1', '6-1',
        '0-2', '1-2', '2-2', '3-2', '4-2', '5-2', '6-2', '7-2',
        '1-3', '2-3', '3-3', '4-3', '5-3', '6-3',
        '2-4', '3-4', '4-4', '5-4',
        '3-5', '4-5',
      ]);
      return (
        <g>
          {/* Realistic Copper Trace Fan-Out */}
          <g stroke="rgba(255,255,255,0.13)" strokeWidth={1.1} fill="none">
            <path d={`M ${cx - 88} 104 L ${cx - 54} 104 L ${cx - 40} 118`} />
            <path d={`M ${cx - 88} 136 L ${cx - 52} 136 L ${cx - 38} 150`} />
            <path d={`M ${cx + 88} 114 L ${cx + 56} 114 L ${cx + 42} 128`} />
            <path d={`M ${cx + 88} 168 L ${cx + 54} 168 L ${cx + 40} 182`} />
            <path d={`M ${cx + 88} 218 L ${cx + 52} 218 L ${cx + 38} 232`} />
          </g>

          {/* Modern Brushed USB-C Port (Uno R4 WiFi) or USB-B (Mega) */}
          <g transform="translate(42, -10)">
            <rect x={0} y={0} width={isMega ? 46 : 36} height={isMega ? 52 : 34} rx={isMega ? 3 : 6} fill={`url(#${gradPrefix}-metal)`} stroke="#334155" strokeWidth={1.4} />
            <rect x={6} y={4} width={isMega ? 34 : 24} height={isMega ? 14 : 9} rx={isMega ? 2 : 4} fill="#1E293B" stroke="#475569" strokeWidth={0.9} />
            <line x1={10} y1={8.5} x2={isMega ? 36 : 26} y2={8.5} stroke="#94A3B8" strokeWidth={1.4} />
            <text x={isMega ? 23 : 18} y={isMega ? 44 : 26} textAnchor="middle" fill="#0F172A" fontSize={6.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
              {isMega ? 'USB-B' : 'USB-C'}
            </text>
          </g>

          {/* Realistic Black DC Barrel Power Jack (6-24V) */}
          <g transform={`translate(${w - 82}, -8)`}>
            <rect x={0} y={0} width={34} height={46} rx={3} fill="#0F172A" stroke="#475569" strokeWidth={1.4} />
            <rect x={5} y={4} width={24} height={9} rx={1.5} fill="#1E293B" />
            <circle cx={17} cy={26} r={7.2} fill="#1E293B" stroke="#64748B" strokeWidth={1.2} />
            <circle cx={17} cy={26} r={2.4} fill="#E2E8F0" />
            <text x={17} y={42} textAnchor="middle" fill="#94A3B8" fontSize={5.8} fontFamily="IBM Plex Mono, monospace">
              6-24V
            </text>
          </g>

          {/* White / Red Tactile RESET Switch */}
          <g transform={`translate(${cx + 12}, 18)`}>
            <rect x={-10} y={-10} width={20} height={20} rx={3} fill="#E2E8F0" stroke="#334155" strokeWidth={1.1} />
            <circle cx={0} cy={0} r={5.6} fill={isMega ? '#EF4444' : '#F8FAFC'} stroke="#475569" strokeWidth={1.2} />
            <text x={0} y={19} textAnchor="middle" fill="#E2E8F0" fontSize={5.8} fontFamily="IBM Plex Mono, monospace" fontWeight={600}>
              RESET
            </text>
          </g>

          {/* Status SMD LEDs: ON, L, TX, RX */}
          <g transform={`translate(${cx - 46}, 46)`}>
            {[
              { label: 'ON', on: isRunning, color: '#10B981' },
              { label: 'L', on: isD13High, color: '#F59E0B' },
              { label: 'TX', on: false, color: '#38BDF8' },
              { label: 'RX', on: false, color: '#38BDF8' },
            ].map((led, i) => (
              <g key={led.label} transform={`translate(${i * 22}, 0)`}>
                <rect x={0} y={0} width={8.5} height={5} rx={1.4} fill={led.on ? led.color : '#1E293B'} stroke="#CBD5E1" strokeWidth={0.7} />
                {led.on && <circle cx={4.2} cy={2.5} r={6.5} fill={led.color} opacity={0.32} />}
                <text x={4.2} y={12} textAnchor="middle" fill="#E2E8F0" fontSize={5.6} fontFamily="IBM Plex Mono, monospace" fontWeight={600}>
                  {led.label}
                </text>
              </g>
            ))}
          </g>

          {isMega ? (
            <g transform={`translate(${cx - 34}, 144)`}>
              {Array.from({ length: 10 }).map((_, i) => (
                <g key={i} stroke="#CBD5E1" strokeWidth={1.4}>
                  <line x1={8 + i * 5.8} y1={-5} x2={8 + i * 5.8} y2={0} />
                  <line x1={8 + i * 5.8} y1={68} x2={8 + i * 5.8} y2={73} />
                  <line x1={-5} y1={8 + i * 5.8} x2={0} y2={8 + i * 5.8} />
                  <line x1={68} y1={8 + i * 5.8} x2={73} y2={8 + i * 5.8} />
                </g>
              ))}
              <rect x={0} y={0} width={68} height={68} rx={3} fill={`url(#${gradPrefix}-ic)`} stroke="#475569" strokeWidth={1.3} />
              <circle cx={10} cy={10} r={2.5} fill="#64748B" />
              <text x={34} y={32} textAnchor="middle" fill="#F8FAFC" fontSize={7.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
                ATMEGA
              </text>
              <text x={34} y={44} textAnchor="middle" fill="#94A3B8" fontSize={7} fontFamily="IBM Plex Mono, monospace">
                2560-16AU
              </text>
            </g>
          ) : (
            <g>
              {/* Authentic 12x8 Red SMD LED Matrix (Flagship Arduino Uno R4 WiFi feature!) */}
              <g transform={`translate(${cx - 46}, 82)`}>
                <rect x={0} y={0} width={92} height={62} rx={4} fill="#083344" stroke="rgba(255,255,255,0.28)" strokeWidth={1.1} />
                {Array.from({ length: 8 }).map((_, col) =>
                  Array.from({ length: 6 }).map((__, row) => {
                    const lit = isRunning && heartPixels.has(`${col}-${row}`);
                    return (
                      <g key={`${col}-${row}`}>
                        {lit && <circle cx={10 + col * 10.3} cy={9 + row * 8.8} r={4.4} fill="#EF4444" opacity={0.35} />}
                        <rect
                          x={7.5 + col * 10.3}
                          y={7 + row * 8.8}
                          width={5}
                          height={3.6}
                          rx={0.9}
                          fill={lit ? '#FF4D4D' : '#164E63'}
                          stroke={lit ? '#FECACA' : '#0E7490'}
                          strokeWidth={0.5}
                        />
                      </g>
                    );
                  }),
                )}
                <text x={46} y={72} textAnchor="middle" fill="#BAE6FD" fontSize={5.8} fontFamily="IBM Plex Mono, monospace" fontWeight={600}>
                  12×8 LED MATRIX
                </text>
              </g>

              {/* Onboard ESP32-S3-MINI Wi-Fi Metal Shield (left-lower) */}
              <g transform={`translate(${cx - 52}, 168)`}>
                <rect x={0} y={0} width={44} height={46} rx={2.5} fill={`url(#${gradPrefix}-metal)`} stroke="#475569" strokeWidth={1.2} />
                <rect x={3} y={3} width={38} height={40} rx={1.5} fill="none" stroke="rgba(15,23,42,0.18)" strokeWidth={0.8} />
                <text x={22} y={20} textAnchor="middle" fill="#0F172A" fontSize={6.2} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
                  ESP32-S3
                </text>
                <text x={22} y={30} textAnchor="middle" fill="#0369A1" fontSize={5.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
                  Wi-Fi/BLE
                </text>
                <circle cx={22} cy={38} r={1.6} fill="#334155" />
              </g>

              {/* Renesas RA4M1 32-bit ARM Cortex-M4 QFP-64 Chip (right-lower) */}
              <g transform={`translate(${cx + 8}, 168)`}>
                {Array.from({ length: 7 }).map((_, i) => (
                  <g key={i} stroke="#CBD5E1" strokeWidth={1.2}>
                    <line x1={6 + i * 5.2} y1={-4} x2={6 + i * 5.2} y2={0} />
                    <line x1={6 + i * 5.2} y1={44} x2={6 + i * 5.2} y2={48} />
                    <line x1={-4} y1={6 + i * 5.2} x2={0} y2={6 + i * 5.2} />
                    <line x1={44} y1={6 + i * 5.2} x2={48} y2={6 + i * 5.2} />
                  </g>
                ))}
                <rect x={0} y={0} width={44} height={44} rx={3} fill={`url(#${gradPrefix}-ic)`} stroke="#64748B" strokeWidth={1.2} />
                <circle cx={7} cy={7} r={1.8} fill="#94A3B8" />
                <text x={22} y={21} textAnchor="middle" fill="#F8FAFC" fontSize={6.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
                  RA4M1
                </text>
                <text x={22} y={31} textAnchor="middle" fill="#7DD3FC" fontSize={5.4} fontFamily="IBM Plex Mono, monospace">
                  ARM 32-BIT
                </text>
              </g>

              {/* White Qwiic / STEMMA QT I2C Connector */}
              <g transform={`translate(${cx + 12}, 232)`}>
                <rect x={0} y={0} width={28} height={14} rx={2} fill="#F8FAFC" stroke="#475569" strokeWidth={1} />
                {[6, 11, 16, 21].map((px) => (
                  <rect key={px} x={px} y={3} width={2.2} height={8} fill="#F59E0B" />
                ))}
                <text x={14} y={22} textAnchor="middle" fill="#E2E8F0" fontSize={5.2} fontFamily="IBM Plex Mono, monospace">
                  QWIIC
                </text>
              </g>
            </g>
          )}

          {/* 6-Pin Gold ICSP Header Block */}
          <g transform={`translate(${cx - 42}, ${h - 44})`}>
            <rect x={0} y={0} width={28} height={18} rx={2} fill="#0F172A" stroke="#475569" strokeWidth={1} />
            {[6, 14, 22].map((px) =>
              [5, 13].map((py) => (
                <circle key={`${px}-${py}`} cx={px} cy={py} r={1.9} fill={`url(#${gradPrefix}-gold)`} stroke="#78350F" strokeWidth={0.5} />
              )),
            )}
            <text x={14} y={26} textAnchor="middle" fill="#CBD5E1" fontSize={5.5} fontFamily="IBM Plex Mono, monospace">
              ICSP
            </text>
          </g>

          {/* Authentic White Silkscreen Board Branding */}
          <text
            x={cx}
            y={73}
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize={11.5}
            fontFamily="Outfit, sans-serif"
            fontWeight={800}
            letterSpacing="0.06em"
          >
            {isMega ? 'MEGA 2560' : 'UNO R4 WiFi'}
          </text>
        </g>
      );
    }

    // 2. ESP32 DEVKIT & ESP8266 NODEMCU
    if (board.id === 'esp32-devkit' || board.id === 'esp8266-nodemcu') {
      const isEsp32 = board.id === 'esp32-devkit';
      return (
        <g>
          {/* Exposed Gold PCB Meander Wi-Fi Antenna at top */}
          <g transform={`translate(${cx - 34}, 8)`}>
            <rect x={0} y={0} width={68} height={22} rx={2} fill="#09090B" stroke="#3F3F46" strokeWidth={0.8} />
            <path
              d="M 8 18 L 8 6 L 17 6 L 17 16 L 26 16 L 26 6 L 35 6 L 35 16 L 44 16 L 44 6 L 53 6 L 53 16 L 60 16"
              fill="none"
              stroke="#F59E0B"
              strokeWidth={2.4}
              strokeLinecap="square"
              strokeLinejoin="miter"
            />
          </g>

          {/* Brushed Metallic ESP-WROOM-32 / ESP-12E RF Shield */}
          <g transform={`translate(${cx - 38}, 30)`}>
            <rect x={0} y={0} width={76} height={66} rx={3} fill={`url(#${gradPrefix}-metal)`} stroke="#475569" strokeWidth={1.4} />
            <rect x={4} y={4} width={68} height={58} rx={1.5} fill="none" stroke="rgba(15,23,42,0.16)" strokeWidth={1} />
            <text x={38} y={24} textAnchor="middle" fill="#0F172A" fontSize={8.2} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
              {isEsp32 ? 'ESP-WROOM-32' : 'ESP-12E'}
            </text>
            <text x={38} y={37} textAnchor="middle" fill="#334155" fontSize={6.5} fontFamily="IBM Plex Mono, monospace" fontWeight={600}>
              {isEsp32 ? 'Wi-Fi + BLE' : 'Wi-Fi 802.11'}
            </text>
            {/* Tiny Wi-Fi waves icon */}
            <path d="M 31 48 Q 38 42 45 48" fill="none" stroke="#475569" strokeWidth={1.2} />
            <path d="M 34 52 Q 38 48 42 52" fill="none" stroke="#475569" strokeWidth={1.2} />
            <circle cx={38} cy={55} r={1.4} fill="#0F172A" />
          </g>

          {/* AMS1117 3.3V Voltage Regulator */}
          <g transform={`translate(${cx - 24}, 124)`}>
            <rect x={0} y={0} width={16} height={24} rx={1.5} fill="#0F172A" stroke="#475569" strokeWidth={1} />
            <rect x={-3} y={5} width={4} height={14} fill="#CBD5E1" />
            <text x={8} y={14} textAnchor="middle" fill="#94A3B8" fontSize={4.8} fontFamily="IBM Plex Mono, monospace" transform="rotate(-90 8 14)">
              1117
            </text>
          </g>

          {/* CP2102 Square USB-to-UART Bridge Chip */}
          <g transform={`translate(${cx + 2}, 152)`}>
            <rect x={0} y={0} width={26} height={26} rx={2} fill="#0F172A" stroke="#64748B" strokeWidth={1.1} />
            <circle cx={5} cy={5} r={1.4} fill="#94A3B8" />
            <text x={13} y={15} textAnchor="middle" fill="#CBD5E1" fontSize={5.2} fontFamily="IBM Plex Mono, monospace" fontWeight={600}>
              CP2102
            </text>
          </g>

          {/* Power Red LED + Blue GPIO2 LED */}
          <g transform={`translate(${cx - 22}, 212)`}>
            <rect x={0} y={0} width={8} height={5} rx={1} fill={isRunning ? '#EF4444' : '#450A0A'} stroke="#94A3B8" strokeWidth={0.6} />
            {isRunning && <circle cx={4} cy={2.5} r={6} fill="#EF4444" opacity={0.3} />}
            <text x={4} y={12} textAnchor="middle" fill="#94A3B8" fontSize={5.5} fontFamily="IBM Plex Mono, monospace">PWR</text>

            <rect x={28} y={0} width={8} height={5} rx={1} fill={isD13High ? '#38BDF8' : '#1E293B'} stroke="#94A3B8" strokeWidth={0.6} />
            {isD13High && <circle cx={32} cy={2.5} r={6} fill="#38BDF8" opacity={0.35} />}
            <text x={32} y={12} textAnchor="middle" fill="#94A3B8" fontSize={5.5} fontFamily="IBM Plex Mono, monospace">D2</text>
          </g>

          {/* EN & BOOT Tactile Buttons */}
          {[
            { dx: -34, label: 'EN' },
            { dx: 18, label: 'BOOT' },
          ].map((btn) => (
            <g key={btn.label} transform={`translate(${cx + btn.dx}, ${h - 46})`}>
              <rect x={0} y={0} width={16} height={18} rx={2} fill="#CBD5E1" stroke="#475569" strokeWidth={1} />
              <rect x={4} y={4} width={8} height={10} rx={1.5} fill="#1E293B" />
              <text x={8} y={26} textAnchor="middle" fill="#CBD5E1" fontSize={5.5} fontFamily="IBM Plex Mono, monospace">
                {btn.label}
              </text>
            </g>
          ))}

          {/* Modern USB-C Metallic Port at Bottom */}
          <g transform={`translate(${cx - 18}, ${h - 19})`}>
            <rect x={0} y={0} width={36} height={23} rx={5.5} fill={`url(#${gradPrefix}-metal)`} stroke="#334155" strokeWidth={1.3} />
            <rect x={6} y={14} width={24} height={5.5} rx={2.5} fill="#0F172A" />
            <line x1={9} y1={16.8} x2={27} y2={16.8} stroke="#94A3B8" strokeWidth={1.2} />
            <text x={18} y={10} textAnchor="middle" fill="#0F172A" fontSize={5.8} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
              USB-C
            </text>
          </g>

          {/* Micro SMD Capacitor & Copper Traces */}
          <g stroke="rgba(245,158,11,0.22)" strokeWidth={1} fill="none">
            <path d={`M ${cx - 32} 135 L ${cx - 16} 135 L ${cx - 16} 195`} />
            <path d={`M ${cx + 32} 145 L ${cx + 16} 145 L ${cx + 16} 195`} />
          </g>

          <text x={cx} y={114} textAnchor="middle" fill="#F8FAFC" fontSize={10} fontFamily="Outfit, sans-serif" fontWeight={700}>
            {isEsp32 ? 'ESP32-32E' : board.shortName}
          </text>
        </g>
      );
    }

    // 3. RASPBERRY PI 5 (8GB · BCM2712 + RP1 + PCIe 2.0 + Active Cooler)
    if (board.id === 'raspberry-pi-4') {
      return (
        <g>
          {/* Metallic Port Cages along top edge: USB 3.0 + USB 2.0 + Gigabit Ethernet */}
          <g transform="translate(34, -8)">
            <rect x={0} y={0} width={44} height={40} rx={2.5} fill={`url(#${gradPrefix}-metal)`} stroke="#334155" strokeWidth={1.4} />
            <rect x={7} y={4} width={30} height={7} fill="#2563EB" />
            <text x={22} y={28} textAnchor="middle" fill="#0F172A" fontSize={6.3} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
              USB 3.0
            </text>

            <rect x={54} y={0} width={44} height={40} rx={2.5} fill={`url(#${gradPrefix}-metal)`} stroke="#334155" strokeWidth={1.4} />
            <rect x={61} y={4} width={30} height={7} fill="#1E293B" />
            <text x={76} y={28} textAnchor="middle" fill="#0F172A" fontSize={6.3} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
              USB 2.0
            </text>

            <rect x={108} y={0} width={54} height={42} rx={2.5} fill={`url(#${gradPrefix}-metal)`} stroke="#334155" strokeWidth={1.4} />
            <rect x={116} y={4} width={38} height={10} fill="#475569" />
            <text x={135} y={29} textAnchor="middle" fill="#0F172A" fontSize={6.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
              GbE LAN
            </text>
          </g>

          {/* BCM2712 Brushed Aluminum Heatspreader */}
          <g transform={`translate(${cx - 34}, 78)`}>
            <rect x={0} y={0} width={64} height={62} rx={4} fill={`url(#${gradPrefix}-metal)`} stroke="#475569" strokeWidth={1.5} />
            <rect x={5} y={5} width={54} height={52} rx={2} fill="none" stroke="#94A3B8" strokeWidth={1} />
            <text x={32} y={29} textAnchor="middle" fill="#0F172A" fontSize={7.8} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
              BCM2712
            </text>
            <text x={32} y={41} textAnchor="middle" fill="#334155" fontSize={6.2} fontFamily="IBM Plex Mono, monospace" fontWeight={600}>
              2.4GHz A76
            </text>
          </g>

          {/* Dedicated Raspberry Pi RP1 I/O Controller Chip */}
          <g transform={`translate(${cx + 36}, 86)`}>
            <rect x={0} y={0} width={34} height={34} rx={2.5} fill={`url(#${gradPrefix}-ic)`} stroke="#64748B" strokeWidth={1.1} />
            <text x={17} y={19} textAnchor="middle" fill="#F8FAFC" fontSize={6.8} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
              RP1
            </text>
            <text x={17} y={28} textAnchor="middle" fill="#94A3B8" fontSize={4.8} fontFamily="IBM Plex Mono, monospace">
              I/O
            </text>
          </g>

          {/* PCIe 2.0 FPC Ribbon Connector (Pi 5 signature!) */}
          <g transform={`translate(${cx - 66}, 92)`}>
            <rect x={0} y={0} width={22} height={44} rx={2} fill="#F8FAFC" stroke="#334155" strokeWidth={1.1} />
            <rect x={4} y={6} width={14} height={32} fill="#1E293B" />
            <text x={11} y={54} textAnchor="middle" fill="#FEF08A" fontSize={5.4} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
              PCIe 2.0
            </text>
          </g>

          {/* LPDDR4X 8GB RAM Package */}
          <rect x={cx - 32} y={154} width={60} height={30} rx={2.5} fill={`url(#${gradPrefix}-ic)`} stroke="#475569" strokeWidth={1.2} />
          <text x={cx - 2} y={172} textAnchor="middle" fill="#E2E8F0" fontSize={6.6} fontFamily="IBM Plex Mono, monospace" fontWeight={600}>
            LPDDR4X 8GB
          </text>

          {/* Wi-Fi RF Shield + Dual MIPI CSI/DSI Camera Slots */}
          <rect x={cx - 52} y={198} width={38} height={34} rx={2} fill={`url(#${gradPrefix}-metal)`} stroke="#475569" strokeWidth={1.1} />
          <text x={cx - 33} y={218} textAnchor="middle" fill="#1E293B" fontSize={6.2} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
            Wi-Fi 5
          </text>

          <g transform={`translate(${cx - 4}, 198)`}>
            <rect x={0} y={0} width={52} height={11} rx={1.5} fill="#F8FAFC" stroke="#334155" strokeWidth={0.9} />
            <rect x={3} y={3} width={46} height={5} fill="#1E293B" />
            <rect x={0} y={16} width={52} height={11} rx={1.5} fill="#F8FAFC" stroke="#334155" strokeWidth={0.9} />
            <rect x={3} y={19} width={46} height={5} fill="#1E293B" />
            <text x={26} y={36} textAnchor="middle" fill="#DCFCE7" fontSize={5.5} fontFamily="IBM Plex Mono, monospace">
              2× CAM / DISP
            </text>
          </g>

          {/* USB-C 5V/5A PD + Dual Micro-HDMI + Power Button at Bottom */}
          <g transform={`translate(${cx - 54}, ${h - 16})`}>
            <rect x={0} y={0} width={30} height={18} rx={4} fill={`url(#${gradPrefix}-metal)`} stroke="#334155" strokeWidth={1.1} />
            <text x={15} y={11} textAnchor="middle" fill="#0F172A" fontSize={5.2} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
              USB-C
            </text>
          </g>
          <rect x={cx - 14} y={h - 13} width={24} height={14} rx={1.5} fill={`url(#${gradPrefix}-metal)`} stroke="#334155" strokeWidth={1.1} />
          <rect x={cx + 18} y={h - 13} width={24} height={14} rx={1.5} fill={`url(#${gradPrefix}-metal)`} stroke="#334155" strokeWidth={1.1} />

          <text x={cx} y={62} textAnchor="middle" fill="#FFFFFF" fontSize={11} fontFamily="Outfit, sans-serif" fontWeight={800}>
            Raspberry Pi 5
          </text>
        </g>
      );
    }

    // 4. ARDUINO NANO USB-C, RASPBERRY PI PICO 2 W (RP2350), STM32F4 BLACK PILL
    if (board.id === 'arduino-nano' || board.id === 'raspberry-pi-pico' || board.id === 'stm32-bluepill') {
      const isPico = board.id === 'raspberry-pi-pico';
      const isStm = board.id === 'stm32-bluepill';
      return (
        <g>
          {/* Modern Metallic USB-C Port at Top */}
          <g transform={`translate(${cx - 18}, -7)`}>
            <rect x={0} y={0} width={36} height={24} rx={5.5} fill={`url(#${gradPrefix}-metal)`} stroke="#334155" strokeWidth={1.3} />
            <rect x={6} y={3} width={24} height={6} rx={2.5} fill="#0F172A" />
            <line x1={9} y1={6} x2={27} y2={6} stroke="#94A3B8" strokeWidth={1.1} />
            <text x={18} y={18} textAnchor="middle" fill="#0F172A" fontSize={5.8} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
              USB-C
            </text>
          </g>

          {/* Tactile Reset / BOOTSEL Button */}
          <g transform={`translate(${cx}, 42)`}>
            <rect x={-11} y={-8} width={22} height={16} rx={2.5} fill="#E2E8F0" stroke="#475569" strokeWidth={1} />
            <circle cx={0} cy={0} r={4.5} fill={isPico ? '#FFFFFF' : '#334155'} stroke="#0F172A" strokeWidth={0.9} />
            <text x={0} y={17} textAnchor="middle" fill="#E2E8F0" fontSize={5.2} fontFamily="IBM Plex Mono, monospace">
              {isPico ? 'BOOTSEL' : isStm ? 'NRST' : 'RST'}
            </text>
          </g>

          {/* Main MCU Silicon Package */}
          <g transform={`translate(${cx}, 136) rotate(${isPico ? 0 : 45})`}>
            <rect x={-22} y={-22} width={44} height={44} rx={3} fill={`url(#${gradPrefix}-ic)`} stroke="#64748B" strokeWidth={1.3} />
            {Array.from({ length: 6 }).map((_, i) => (
              <g key={i} stroke="#CBD5E1" strokeWidth={1.2}>
                <line x1={-15 + i * 6} y1={-26} x2={-15 + i * 6} y2={-22} />
                <line x1={-15 + i * 6} y1={22} x2={-15 + i * 6} y2={26} />
                <line x1={-26} y1={-15 + i * 6} x2={-22} y2={-15 + i * 6} />
                <line x1={22} y1={-15 + i * 6} x2={26} y2={-15 + i * 6} />
              </g>
            ))}
            <text x={0} y={3} textAnchor="middle" fill="#F8FAFC" fontSize={6.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700} transform={isPico ? undefined : 'rotate(-45)'}>
              {isPico ? 'RP2350' : isStm ? 'STM32F4' : 'NANO'}
            </text>
          </g>

          {/* Pico 2 W CYW43439 Wi-Fi Metallic Shield + Triangle PCB Antenna */}
          {isPico && (
            <g transform={`translate(${cx - 24}, 194)`}>
              <rect x={0} y={0} width={48} height={42} rx={2.5} fill={`url(#${gradPrefix}-metal)`} stroke="#475569" strokeWidth={1.2} />
              <text x={24} y={19} textAnchor="middle" fill="#0F172A" fontSize={6} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
                CYW43439
              </text>
              <text x={24} y={30} textAnchor="middle" fill="#15803D" fontSize={5.4} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
                Wi-Fi + BLE
              </text>
              {/* Signature Pico W Gold Triangle Antenna */}
              <polygon points="8,48 40,48 24,68" fill="none" stroke={`url(#${gradPrefix}-gold)`} strokeWidth={2} />
            </g>
          )}

          {/* STM32F4 Black Pill Micro-Switches + Gold Crystal */}
          {isStm && (
            <g transform={`translate(${cx - 20}, 200)`}>
              <rect x={0} y={0} width={40} height={14} rx={2} fill="#1E293B" stroke="#FACC15" strokeWidth={1} />
              <text x={20} y={9.5} textAnchor="middle" fill="#FEF08A" fontSize={5.6} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
                100MHz M4
              </text>
              <rect x={6} y={24} width={28} height={10} rx={4} fill={`url(#${gradPrefix}-gold)`} stroke="#78350F" strokeWidth={0.9} />
            </g>
          )}

          {!isPico && !isStm && (
            <rect x={cx - 14} y={222} width={28} height={10} rx={5} fill={`url(#${gradPrefix}-metal)`} stroke="#475569" strokeWidth={1} />
          )}

          <text x={cx} y={82} textAnchor="middle" fill="#FFFFFF" fontSize={9.8} fontFamily="Outfit, sans-serif" fontWeight={800}>
            {board.shortName}
          </text>
        </g>
      );
    }

    // 5. STANDARD PC ATX MOTHERBOARD (Check Gaming ATX separately below!)
    if (board.category === 'motherboard' && board.id !== 'gaming-atx-mobo') {
      return (
        <g>
          {/* Brushed VRM Heatsinks (Top + Left) */}
          <rect x={cx - 44} y={26} width={88} height={18} rx={3} fill={`url(#${gradPrefix}-metal)`} stroke="#475569" strokeWidth={1.2} />
          {Array.from({ length: 8 }).map((_, i) => (
            <line key={i} x1={cx - 36 + i * 10} y1={28} x2={cx - 36 + i * 10} y2={42} stroke="#475569" strokeWidth={1} />
          ))}

          {/* Realistic LGA CPU Socket + Retention Latch */}
          <g transform={`translate(${cx - 44}, 54)`}>
            <rect x={0} y={0} width={88} height={82} rx={5} fill="#1E293B" stroke="#94A3B8" strokeWidth={1.6} />
            <rect x={10} y={10} width={68} height={62} rx={3} fill={`url(#${gradPrefix}-metal)`} stroke="#475569" strokeWidth={1.2} />
            <rect x={18} y={18} width={52} height={46} rx={2} fill="#334155" stroke="#64748B" strokeWidth={1} />
            {/* Retention lever */}
            <line x1={84} y1={8} x2={84} y2={74} stroke="#CBD5E1" strokeWidth={2.5} strokeLinecap="round" />
            <text x={44} y={39} textAnchor="middle" fill="#F8FAFC" fontSize={8.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
              LGA CPU
            </text>
            <text x={44} y={51} textAnchor="middle" fill="#38BDF8" fontSize={6.5} fontFamily="IBM Plex Mono, monospace">
              SOCKET
            </text>
          </g>

          {/* 4x DDR5 DIMM Memory Slots */}
          <g transform={`translate(${cx - 48}, 148)`}>
            {[0, 1, 2, 3].map((i) => (
              <rect
                key={i}
                x={i * 25}
                y={0}
                width={18}
                height={10}
                rx={1.5}
                fill="#1E293B"
                stroke={i % 2 === 0 ? '#38BDF8' : '#64748B'}
                strokeWidth={1.2}
              />
            ))}
            <text x={48} y={22} textAnchor="middle" fill="#94A3B8" fontSize={7.2} fontFamily="IBM Plex Mono, monospace" fontWeight={600}>
              DDR5 DIMM · M.2 NVMe
            </text>
          </g>

          {/* Steel-Armored PCIe x16 GPU Slot */}
          <g transform={`translate(${cx - 52}, 182)`}>
            <rect x={0} y={0} width={104} height={16} rx={2} fill={`url(#${gradPrefix}-metal)`} stroke="#475569" strokeWidth={1.3} />
            <rect x={6} y={5} width={92} height={6} rx={1} fill="#0F172A" />
          </g>

          {/* Silver CR2032 3V CMOS Coin Battery */}
          <g transform={`translate(${cx - 26}, 230)`}>
            <circle cx={0} cy={0} r={16} fill="#0F172A" stroke="#64748B" strokeWidth={1.4} />
            <circle cx={0} cy={0} r={12.5} fill={`url(#${gradPrefix}-metal)`} stroke="#475569" strokeWidth={1} />
            <text x={0} y={-2} textAnchor="middle" fill="#0F172A" fontSize={6} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
              CR2032
            </text>
            <text x={0} y={6} textAnchor="middle" fill="#334155" fontSize={6} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
              +3V
            </text>
          </g>

          {/* Ribbed Chipset Heatsink */}
          <g transform={`translate(${cx + 4}, 212)`}>
            <rect x={0} y={0} width={48} height={38} rx={4} fill="#1E293B" stroke="#38BDF8" strokeWidth={1.2} />
            {[8, 16, 24, 32, 40].map((lx) => (
              <line key={lx} x1={lx} y1={4} x2={lx} y2={34} stroke="#334155" strokeWidth={1.5} />
            ))}
            <text x={24} y={22} textAnchor="middle" fill="#E0F2FE" fontSize={7.2} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
              CHIPSET
            </text>
          </g>

          <text x={cx} y={272} textAnchor="middle" fill="#FFFFFF" fontSize={10.5} fontFamily="Outfit, sans-serif" fontWeight={700}>
            {board.shortName}
          </text>
        </g>
      );
    }

    // 5B. ESP32-S3 AI / ESP32-C6 / ESP32-C3 MINI (Next-Gen Espressif AI & RISC-V Boards)
    if (board.id === 'esp32-s3-ai' || board.id === 'esp32-c6-matter' || board.id === 'esp32-c3-mini') {
      const isS3 = board.id === 'esp32-s3-ai';
      const isC6 = board.id === 'esp32-c6-matter';
      const isC3 = board.id === 'esp32-c3-mini';
      return (
        <g>
          {/* Antenna: Ceramic chip antenna on C3, Gold Meander on S3/C6 */}
          {isC3 ? (
            <g transform={`translate(${cx - 18}, 10)`}>
              <rect x={0} y={0} width={36} height={14} rx={2} fill="#DC2626" stroke="#FCA5A5" strokeWidth={1} />
              <text x={18} y={9.5} textAnchor="middle" fill="#FFFFFF" fontSize={5.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
                2.4G ANT
              </text>
            </g>
          ) : (
            <g transform={`translate(${cx - 34}, 8)`}>
              <rect x={0} y={0} width={68} height={22} rx={2} fill="#09090B" stroke="#3F3F46" strokeWidth={0.8} />
              <path
                d="M 8 18 L 8 6 L 17 6 L 17 16 L 26 16 L 26 6 L 35 6 L 35 16 L 44 16 L 44 6 L 53 6 L 53 16 L 60 16"
                fill="none"
                stroke="#F59E0B"
                strokeWidth={2.4}
                strokeLinecap="square"
              />
            </g>
          )}

          {/* Metallic RF Shield / AI NPU Package */}
          <g transform={`translate(${cx - (isC3 ? 28 : 40)}, ${isC3 ? 34 : 32})`}>
            <rect
              x={0}
              y={0}
              width={isC3 ? 56 : 80}
              height={isC3 ? 54 : 74}
              rx={3}
              fill={`url(#${gradPrefix}-metal)`}
              stroke="#475569"
              strokeWidth={1.4}
            />
            <rect
              x={4}
              y={4}
              width={isC3 ? 48 : 72}
              height={isC3 ? 46 : 66}
              rx={1.5}
              fill="none"
              stroke="rgba(15,23,42,0.18)"
              strokeWidth={1}
            />
            <text
              x={isC3 ? 28 : 40}
              y={24}
              textAnchor="middle"
              fill="#0F172A"
              fontSize={isC3 ? 7.2 : 8.2}
              fontFamily="IBM Plex Mono, monospace"
              fontWeight={700}
            >
              {isS3 ? 'ESP32-S3-AI' : isC6 ? 'ESP32-C6' : 'ESP32-C3'}
            </text>
            <text
              x={isC3 ? 28 : 40}
              y={37}
              textAnchor="middle"
              fill="#0284C7"
              fontSize={6.3}
              fontFamily="IBM Plex Mono, monospace"
              fontWeight={700}
            >
              {isS3 ? 'AI NPU · 8MB' : isC6 ? 'Wi-Fi 6 · Zigbee' : 'RISC-V BLE5'}
            </text>
            <text
              x={isC3 ? 28 : 40}
              y={49}
              textAnchor="middle"
              fill="#334155"
              fontSize={5.8}
              fontFamily="IBM Plex Mono, monospace"
            >
              {isS3 ? 'Wi-Fi + BLE 5' : isC6 ? 'Matter Thread' : '160MHz'}
            </text>
          </g>

          {/* Addressable WS2812 RGB NeoPixel LED */}
          <g transform={`translate(${cx - 8}, ${isC3 ? 112 : 132})`}>
            <rect x={0} y={0} width={16} height={16} rx={2.5} fill="#F8FAFC" stroke="#475569" strokeWidth={1.1} />
            <circle
              cx={8}
              cy={8}
              r={5}
              fill={isRunning ? (isS3 ? '#38BDF8' : isC6 ? '#34D399' : '#A78BFA') : '#64748B'}
            />
            {isRunning && (
              <circle
                cx={8}
                cy={8}
                r={11}
                fill={isS3 ? '#38BDF8' : isC6 ? '#34D399' : '#A78BFA'}
                opacity={0.32}
              />
            )}
            <text x={8} y={24} textAnchor="middle" fill="#CBD5E1" fontSize={5.8} fontFamily="IBM Plex Mono, monospace">
              RGB LED
            </text>
          </g>

          {/* Subtle Copper Bus Traces */}
          <g stroke="rgba(56,189,248,0.22)" strokeWidth={1.1} fill="none">
            <path d={`M ${cx - 34} 170 L ${cx - 12} 170 L ${cx - 12} 215`} />
            <path d={`M ${cx + 34} 170 L ${cx + 12} 170 L ${cx + 12} 215`} />
          </g>

          {/* USB-C Port(s) at Bottom (Dual USB-C on S3 & C6!) */}
          {isC3 ? (
            <g transform={`translate(${cx - 16}, ${h - 18})`}>
              <rect x={0} y={0} width={32} height={22} rx={4} fill={`url(#${gradPrefix}-metal)`} stroke="#334155" strokeWidth={1.3} />
              <text x={16} y={13} textAnchor="middle" fill="#0F172A" fontSize={5.8} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
                USB-C
              </text>
            </g>
          ) : (
            <g>
              <g transform={`translate(${cx - 36}, ${h - 18})`}>
                <rect x={0} y={0} width={28} height={22} rx={4} fill={`url(#${gradPrefix}-metal)`} stroke="#334155" strokeWidth={1.3} />
                <text x={14} y={13} textAnchor="middle" fill="#0F172A" fontSize={5.2} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
                  USB
                </text>
              </g>
              <g transform={`translate(${cx + 8}, ${h - 18})`}>
                <rect x={0} y={0} width={28} height={22} rx={4} fill={`url(#${gradPrefix}-metal)`} stroke="#334155" strokeWidth={1.3} />
                <text x={14} y={13} textAnchor="middle" fill="#0F172A" fontSize={5.2} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
                  UART
                </text>
              </g>
            </g>
          )}
        </g>
      );
    }

    // 5C. ESP32-CAM (OV2640 Camera Lens + Flash LED + MicroSD Card Slot)
    if (board.id === 'esp32-cam') {
      const flashOn = isRunning && activeGpioPins.includes('D4');
      return (
        <g>
          {/* Gold Meander Wi-Fi Antenna at top */}
          <g transform={`translate(${cx - 32}, 8)`}>
            <rect x={0} y={0} width={64} height={18} rx={2} fill="#09090B" stroke="#3F3F46" strokeWidth={0.8} />
            <path d="M 6 14 L 6 5 L 15 5 L 15 13 L 24 13 L 24 5 L 33 5 L 33 13 L 42 13 L 42 5 L 51 5 L 51 13 L 58 13" fill="none" stroke="#F59E0B" strokeWidth={2.2} />
          </g>

          {/* Realistic OV2640 Camera Module + Dark Glass Lens */}
          <g transform={`translate(${cx - 28}, 42)`}>
            <rect x={0} y={0} width={56} height={56} rx={6} fill="#09090B" stroke="#475569" strokeWidth={1.6} />
            <circle cx={28} cy={28} r={21} fill="#1E293B" stroke="#64748B" strokeWidth={1.5} />
            <circle cx={28} cy={28} r={14} fill="#020617" stroke="#38BDF8" strokeWidth={1.2} />
            <circle cx={28} cy={28} r={7.5} fill="#0F172A" stroke="#1E3A8A" strokeWidth={1.2} />
            {/* Optical glass specular highlight */}
            <circle cx={24} cy={24} r={2.8} fill="#7DD3FC" opacity={0.75} />
            <circle cx={32} cy={31} r={1.4} fill="#A78BFA" opacity={0.6} />
            <text x={28} y={66} textAnchor="middle" fill="#F8FAFC" fontSize={6.8} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
              OV2640 2MP
            </text>
          </g>

          {/* High-Brightness SMD Flash LED */}
          <g transform={`translate(${cx + 34}, 42)`}>
            <rect x={0} y={0} width={16} height={16} rx={3} fill="#FEF08A" stroke="#CA8A04" strokeWidth={1.3} />
            <circle cx={8} cy={8} r={4.5} fill={flashOn ? '#FFFFFF' : '#EAB308'} />
            {flashOn && <circle cx={8} cy={8} r={14} fill="#FEF08A" opacity={0.45} />}
            <text x={8} y={24} textAnchor="middle" fill="#FDE047" fontSize={5.5} fontFamily="IBM Plex Mono, monospace">
              FLASH
            </text>
          </g>

          {/* Silver MicroSD Card Reader Cage */}
          <g transform={`translate(${cx - 34}, 148)`}>
            <rect x={0} y={0} width={68} height={64} rx={3} fill={`url(#${gradPrefix}-metal)`} stroke="#475569" strokeWidth={1.4} />
            <rect x={10} y={10} width={48} height={44} rx={2} fill="none" stroke="rgba(15,23,42,0.22)" strokeWidth={1.1} />
            <text x={34} y={32} textAnchor="middle" fill="#0F172A" fontSize={7.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
              MicroSD
            </text>
            <text x={34} y={44} textAnchor="middle" fill="#334155" fontSize={6} fontFamily="IBM Plex Mono, monospace">
              CARD SLOT
            </text>
          </g>

          <text x={cx} y={242} textAnchor="middle" fill="#F8FAFC" fontSize={10.5} fontFamily="Outfit, sans-serif" fontWeight={800}>
            ESP32-CAM
          </text>
          <text x={cx} y={256} textAnchor="middle" fill="#94A3B8" fontSize={6.8} fontFamily="IBM Plex Mono, monospace">
            Wi-Fi · AI Vision
          </text>
        </g>
      );
    }

    // 5D. NVIDIA JETSON ORIN NANO (Finned Black Aluminum Heatsink + Dual CSI + GPU Badge)
    if (board.id === 'jetson-orin-nano') {
      return (
        <g>
          {/* Massive Black Anodized Finned GPU Heatsink */}
          <g transform={`translate(${cx - 64}, 32)`}>
            <rect x={0} y={0} width={128} height={116} rx={6} fill="#09090B" stroke="#475569" strokeWidth={1.6} />
            {Array.from({ length: 11 }).map((_, i) => (
              <line
                key={i}
                x1={8}
                y1={10 + i * 9.6}
                x2={120}
                y2={10 + i * 9.6}
                stroke="#334155"
                strokeWidth={2.2}
              />
            ))}
            {/* Center Fan Hub + NVIDIA Green Ring */}
            <circle cx={64} cy={58} r={32} fill="#0F172A" stroke="#84CC16" strokeWidth={1.8} />
            <circle cx={64} cy={58} r={12} fill="#1E293B" stroke="#84CC16" strokeWidth={1.2} />
            <text x={64} y={56} textAnchor="middle" fill="#ECFCCB" fontSize={6.8} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
              ORIN
            </text>
            <text x={64} y={66} textAnchor="middle" fill="#84CC16" fontSize={5.8} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
              40 TOPS
            </text>
          </g>

          {/* Dual MIPI CSI Camera Ribbon Connectors */}
          {[cx - 48, cx + 10].map((rx, idx) => (
            <g key={idx} transform={`translate(${rx}, 168)`}>
              <rect x={0} y={0} width={38} height={18} rx={2} fill="#1E293B" stroke="#94A3B8" strokeWidth={1.1} />
              <rect x={4} y={5} width={30} height={8} fill="#020617" />
              <text x={19} y={28} textAnchor="middle" fill="#CBD5E1" fontSize={6.2} fontFamily="IBM Plex Mono, monospace">
                CAM{idx} CSI
              </text>
            </g>
          ))}

          {/* DisplayPort / Gigabit / USB 3.2 Stack at Bottom */}
          <g transform={`translate(${cx - 58}, ${h - 56})`}>
            <rect x={0} y={0} width={36} height={36} rx={3} fill={`url(#${gradPrefix}-metal)`} stroke="#475569" strokeWidth={1.2} />
            <text x={18} y={21} textAnchor="middle" fill="#0F172A" fontSize={6.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
              GbE
            </text>
            <rect x={42} y={0} width={32} height={36} rx={3} fill={`url(#${gradPrefix}-metal)`} stroke="#475569" strokeWidth={1.2} />
            <text x={58} y={21} textAnchor="middle" fill="#0F172A" fontSize={6.2} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
              USB3
            </text>
            <rect x={80} y={0} width={36} height={36} rx={3} fill={`url(#${gradPrefix}-metal)`} stroke="#475569" strokeWidth={1.2} />
            <text x={98} y={21} textAnchor="middle" fill="#0F172A" fontSize={6.2} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
              DP/AI
            </text>
          </g>

          <text x={cx} y={224} textAnchor="middle" fill="#ECFCCB" fontSize={11} fontFamily="Outfit, sans-serif" fontWeight={800}>
            JETSON ORIN NANO
          </text>
        </g>
      );
    }

    // 5E. GAMING PC MOTHERBOARD (AM5 / DDR5 FULL ATX)
    if (board.id === 'gaming-atx-mobo') {
      return (
        <g>
          {/* VRM Top Anodized Heatsink with Copper Accent */}
          <rect x={cx - 48} y={14} width={96} height={20} rx={3} fill="#1E293B" stroke="#F97316" strokeWidth={1.2} />
          <text x={cx} y={27} textAnchor="middle" fill="#FDBA74" fontSize={6.2} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
            16-PHASE VRM HEATSINK
          </text>

          {/* Precision AM5 / LGA CPU Socket with Retention Bracket */}
          <g transform={`translate(${cx - 50}, 44)`}>
            <rect x={0} y={0} width={60} height={66} rx={4} fill={`url(#${gradPrefix}-metal)`} stroke="#475569" strokeWidth={1.4} />
            <rect x={6} y={6} width={48} height={54} rx={3} fill="#0F172A" stroke="#F97316" strokeWidth={1.2} />
            <text x={30} y={31} textAnchor="middle" fill="#F8FAFC" fontSize={7.2} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
              AM5 CPU
            </text>
            <text x={30} y={42} textAnchor="middle" fill="#FB923C" fontSize={6} fontFamily="IBM Plex Mono, monospace">
              SOCKET
            </text>
          </g>

          {/* 4× Vertical DDR5 RAM DIMM Slots */}
          <g transform={`translate(${cx + 16}, 44)`}>
            {[0, 1, 2, 3].map((i) => (
              <rect
                key={i}
                x={i * 8.5}
                y={0}
                width={5.5}
                height={66}
                rx={1.5}
                fill="#1E293B"
                stroke={i % 2 === 1 ? '#F97316' : '#64748B'}
                strokeWidth={1.1}
              />
            ))}
            <text x={15.5} y={77} textAnchor="middle" fill="#94A3B8" fontSize={5.8} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
              4×DDR5
            </text>
          </g>

          {/* M.2 NVMe PCIe 5.0 Heatsink Shield */}
          <g transform={`translate(${cx - 50}, 130)`}>
            <rect x={0} y={0} width={100} height={20} rx={3} fill="#1E293B" stroke="#64748B" strokeWidth={1.2} />
            <text x={50} y={13} textAnchor="middle" fill="#E2E8F0" fontSize={6.2} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
              M.2 NVMe PCIe 5.0
            </text>
          </g>

          {/* Dual Steel-Armored PCIe x16 GPU Slots */}
          {[162, 188].map((py, idx) => (
            <g key={idx} transform={`translate(${cx - 50}, ${py})`}>
              <rect x={0} y={0} width={100} height={15} rx={2} fill={`url(#${gradPrefix}-metal)`} stroke="#475569" strokeWidth={1.3} />
              <rect x={6} y={4.5} width={88} height={6} rx={1} fill="#09090B" />
            </g>
          ))}

          {/* CR2032 Silver CMOS Battery + X670E Chipset Armor */}
          <g transform={`translate(${cx - 28}, 238)`}>
            <circle cx={0} cy={0} r={14.5} fill="#0F172A" stroke="#64748B" strokeWidth={1.3} />
            <circle cx={0} cy={0} r={11} fill={`url(#${gradPrefix}-metal)`} stroke="#475569" strokeWidth={1} />
            <text x={0} y={2} textAnchor="middle" fill="#0F172A" fontSize={5.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
              CMOS
            </text>
          </g>
          <g transform={`translate(${cx + 2}, 222)`}>
            <rect x={0} y={0} width={48} height={34} rx={4} fill="#1E293B" stroke="#F97316" strokeWidth={1.3} />
            <text x={24} y={20} textAnchor="middle" fill="#FED7AA" fontSize={7} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
              X670E
            </text>
          </g>

          <text x={cx} y={286} textAnchor="middle" fill="#FFFFFF" fontSize={10} fontFamily="Outfit, sans-serif" fontWeight={800}>
            GAMING ATX
          </text>
        </g>
      );
    }

    // 6. FALLBACK / AI-GENERATED CUSTOM BOARDS
    return (
      <g>
        <rect x={cx - 22} y={-5} width={44} height={24} rx={3} fill={`url(#${gradPrefix}-metal)`} stroke="#334155" strokeWidth={1.3} />
        <text x={cx} y={10} textAnchor="middle" fill="#0F172A" fontSize={7.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
          USB
        </text>
        <rect x={cx - 28} y={h / 2 - 36} width={56} height={68} rx={4} fill="#0F172A" stroke="#475569" strokeWidth={1.4} />
        <circle cx={cx - 18} cy={h / 2 - 26} r={2.5} fill="#64748B" />
        <text x={cx} y={h / 2 + 2} textAnchor="middle" fill="#E2E8F0" fontSize={7.5} fontFamily="IBM Plex Mono, monospace" fontWeight={600}>
          MCU
        </text>
        <text x={cx} y={56} textAnchor="middle" fill="#FFFFFF" fontSize={11} fontFamily="Outfit, sans-serif" fontWeight={700}>
          {board.shortName}
        </text>
      </g>
    );
  };

  return (
    <g transform={`translate(${x}, ${y})`}>
      <defs>
        <linearGradient id={`${gradPrefix}-metal`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F8FAFC" />
          <stop offset="35%" stopColor="#CBD5E1" />
          <stop offset="72%" stopColor="#94A3B8" />
          <stop offset="100%" stopColor="#E2E8F0" />
        </linearGradient>
        <linearGradient id={`${gradPrefix}-gold`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="50%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        <linearGradient id={`${gradPrefix}-ic`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1E293B" />
          <stop offset="45%" stopColor="#0F172A" />
          <stop offset="100%" stopColor="#020617" />
        </linearGradient>
        <linearGradient id={`${gradPrefix}-sheen`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.14" />
          <stop offset="42%" stopColor="#FFFFFF" stopOpacity="0.02" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.22" />
        </linearGradient>
      </defs>

      {/* Crisp realistic board drop shadow */}
      <rect x={6} y={9} width={board.width} height={board.height} rx={12} fill="rgba(2, 6, 23, 0.52)" />

      {/* Main PCB substrate with dark bevel edge */}
      <rect
        x={0}
        y={0}
        width={board.width}
        height={board.height}
        rx={10}
        fill={board.pcbColor}
        stroke="#334155"
        strokeWidth={1.8}
      />

      {/* Subtle realistic specular fiberglass sheen overlay */}
      <rect
        x={1}
        y={1}
        width={board.width - 2}
        height={board.height - 2}
        rx={9}
        fill={`url(#${gradPrefix}-sheen)`}
        pointerEvents="none"
      />

      {/* Inner silkscreen outline */}
      <rect
        x={6}
        y={6}
        width={board.width - 12}
        height={board.height - 12}
        rx={6}
        fill="none"
        stroke="rgba(255,255,255,0.18)"
        strokeWidth={1}
      />

      {/* Copper-ringed Mounting Holes */}
      {[
        [13, 13],
        [board.width - 13, 13],
        [13, board.height - 13],
        [board.width - 13, board.height - 13],
      ].map(([cx, cy], idx) => (
        <g key={idx}>
          <circle cx={cx} cy={cy} r={5.6} fill="#F59E0B" stroke="#78350F" strokeWidth={0.8} />
          <circle cx={cx} cy={cy} r={3} fill="#E2E8F0" />
        </g>
      ))}

      {/* Black Female Pin-Header Strips behind Left & Right Pin Columns */}
      {leftPins.length > 0 && (
        <rect
          x={leftPins[0].x - 9}
          y={leftStripTop}
          width={18}
          height={Math.max(22, leftStripBottom - leftStripTop)}
          rx={3}
          fill="#0F172A"
          stroke="#334155"
          strokeWidth={1.2}
        />
      )}
      {rightPins.length > 0 && (
        <rect
          x={rightPins[0].x - 9}
          y={rightStripTop}
          width={18}
          height={Math.max(22, rightStripBottom - rightStripTop)}
          rx={3}
          fill="#0F172A"
          stroke="#334155"
          strokeWidth={1.2}
        />
      )}

      {/* Authentic Board-Specific Hardware Elements */}
      {renderAuthenticHardware()}

      {/* Power Status Indicator on non-Uno/ESP boards */}
      {board.id !== 'arduino-uno' && board.id !== 'arduino-mega' && !board.id.startsWith('esp') && (
        <g transform={`translate(${board.width / 2 - 20}, ${board.height - 32})`}>
          <circle
            cx={6}
            cy={6}
            r={4}
            fill={isRunning ? '#10B981' : '#334155'}
            stroke="#94A3B8"
            strokeWidth={1}
          />
          {isRunning && <circle cx={6} cy={6} r={8} fill="#10B981" opacity={0.28} />}
          <text x={14} y={9} fill="#E2E8F0" fontSize={7.5} fontFamily="IBM Plex Mono, monospace" fontWeight={600}>
            {isRunning ? 'PWR ON' : 'PWR'}
          </text>
        </g>
      )}

      {/* Interactive Gold Pin Headers */}
      {board.pins.map((pin) => {
        const left = isLeftPin(pin);
        const isSelected = selectedPin?.nodeId === 'board' && selectedPin.pinId === pin.id;
        const isHighlighted = highlightedPinSet.has(pin.id);
        const isHighGpio = isRunning && activeGpioSet.has(pin.id);
        const roleColor = PIN_ROLE_COLORS[pin.role] ?? '#0EA5E9';

        return (
          <g
            key={pin.id}
            transform={`translate(${pin.x}, ${pin.y})`}
            className="cursor-pointer"
            role="button"
            tabIndex={0}
            aria-label={`${board.shortName} pin ${pin.label} (${pin.description ?? pin.role})`}
            onClick={(e) => {
              e.stopPropagation();
              onPinClick({ nodeId: 'board', pinId: pin.id });
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onPinClick({ nodeId: 'board', pinId: pin.id });
              }
            }}
            onMouseEnter={() =>
              onPinHover(`${board.shortName} · ${pin.label}${pin.description ? ` — ${pin.description}` : ''}`)
            }
            onMouseLeave={() => onPinHover(null)}
          >
            {isHighlighted && (
              <circle
                cx={0}
                cy={0}
                r={12}
                fill="none"
                stroke="#0284C7"
                strokeWidth={2.5}
                className="pin-guide-ring"
              />
            )}

            {isSelected && (
              <circle cx={0} cy={0} r={11} fill="rgba(2, 132, 199, 0.25)" stroke="#38BDF8" strokeWidth={2} />
            )}

            {/* Realistic square female socket + gold contact pad */}
            <rect
              x={-6}
              y={-6}
              width={12}
              height={12}
              rx={2.5}
              fill={isSelected ? '#38BDF8' : isHighGpio ? '#34D399' : '#F59E0B'}
              stroke="#0F172A"
              strokeWidth={1.3}
            />
            <rect x={-2.6} y={-2.6} width={5.2} height={5.2} rx={1} fill={roleColor} />

            {/* Crisp silkscreen pin label */}
            <text
              x={left ? 13 : -13}
              y={3.5}
              textAnchor={left ? 'start' : 'end'}
              fill="#F8FAFC"
              fontSize={8.8}
              fontFamily="IBM Plex Mono, monospace"
              fontWeight={600}
            >
              {pin.label}
            </text>
          </g>
        );
      })}
    </g>
  );
});
SvgBoardGraphic.displayName = 'SvgBoardGraphic';
