import React from 'react';
import { getComponentSpec } from '../data/components';
import { getRotatedLabelY, normalizeRotation } from '../engine/componentTransform';
import type { ComponentSimState, PinRef, PlacedComponent } from '../types/hardware';

interface SvgComponentGraphicProps {
  component: PlacedComponent;
  simState?: ComponentSimState;
  isSelected: boolean;
  selectedPin: PinRef | null;
  highlightedPinIds: readonly string[];
  hideLabel?: boolean;
  onSelectComponent: (instanceId: string) => void;
  onStartDrag: (instanceId: string, e: React.PointerEvent<SVGGElement>) => void;
  onPinClick: (ref: PinRef) => void;
  onPinHover: (info: string | null) => void;
  onToggleButton?: (instanceId: string) => void;
}

export const SvgComponentGraphic: React.FC<SvgComponentGraphicProps> = React.memo(({
  component,
  simState,
  isSelected,
  selectedPin,
  highlightedPinIds,
  hideLabel = false,
  onSelectComponent,
  onStartDrag,
  onPinClick,
  onPinHover,
  onToggleButton,
}) => {
  const spec = getComponentSpec(component.typeId);
  const active = Boolean(simState?.active);
  const overcurrent = Boolean(simState?.overcurrent);
  const rotation = normalizeRotation(component.rotation);
  const cx = spec.width / 2;
  const cy = spec.height / 2;
  const rotateTransform = rotation !== 0 ? `rotate(${rotation}, ${cx}, ${cy})` : undefined;
  const labelY = getRotatedLabelY(spec, rotation);

  const renderBody = () => {
    switch (component.typeId) {
      case 'transistor-npn': {
        return (
          <g>
            {/* Realistic metallic legs with slight sheen */}
            <line x1={20} y1={44} x2={20} y2={84} stroke="#CBD5E1" strokeWidth={2.8} strokeLinecap="round" />
            <line x1={52} y1={44} x2={52} y2={84} stroke="#CBD5E1" strokeWidth={2.8} strokeLinecap="round" />
            <line x1={84} y1={44} x2={84} y2={84} stroke="#CBD5E1" strokeWidth={2.8} strokeLinecap="round" />
            {/* Cast shadow + TO-92 D-shaped molded black epoxy body */}
            <path d="M 26 48 L 26 24 C 26 12, 82 12, 82 24 L 82 48 Z" fill="rgba(2,6,23,0.45)" />
            <path
              d="M 24 46 L 24 22 C 24 10, 80 10, 80 22 L 80 46 Z"
              fill="#0F172A"
              stroke={active ? '#10B981' : '#64748B'}
              strokeWidth={active ? 2 : 1.5}
            />
            {/* Top specular epoxy highlight */}
            <path d="M 30 20 C 36 14, 68 14, 74 20" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth={1.6} strokeLinecap="round" />
            <text
              x={52}
              y={29}
              textAnchor="middle"
              fill="#F8FAFC"
              fontSize={9}
              fontFamily="IBM Plex Mono, monospace"
              fontWeight={700}
            >
              BC547
            </text>
            <text
              x={52}
              y={41}
              textAnchor="middle"
              fill={active ? '#34D399' : '#94A3B8'}
              fontSize={7.5}
              fontFamily="IBM Plex Mono, monospace"
              fontWeight={600}
            >
              {active ? 'NPN ON' : 'NPN'}
            </text>
          </g>
        );
      }

      case 'mosfet-n': {
        return (
          <g>
            {/* Three heavy-gauge silver TO-220 leads */}
            <line x1={20} y1={50} x2={20} y2={84} stroke="#CBD5E1" strokeWidth={3} strokeLinecap="round" />
            <line x1={52} y1={50} x2={52} y2={84} stroke="#CBD5E1" strokeWidth={3} strokeLinecap="round" />
            <line x1={84} y1={50} x2={84} y2={84} stroke="#CBD5E1" strokeWidth={3} strokeLinecap="round" />
            {/* Brushed Aluminum TO-220 Heatsink Tab with screw hole */}
            <rect x={28} y={5} width={48} height={15} rx={2} fill="#CBD5E1" stroke="#475569" strokeWidth={1.2} />
            <rect x={30} y={7} width={44} height={4} fill="#F8FAFC" opacity={0.55} />
            <circle cx={52} cy={12.5} r={3.8} fill="#0F172A" stroke="#64748B" strokeWidth={1} />
            {/* Molded Black Epoxy TO-220 Body */}
            <rect
              x={26}
              y={20}
              width={52}
              height={32}
              rx={3}
              fill="#090D16"
              stroke={active ? '#10B981' : '#64748B'}
              strokeWidth={active ? 2 : 1.5}
            />
            <line x1={29} y1={23} x2={75} y2={23} stroke="rgba(255,255,255,0.18)" strokeWidth={1.2} />
            <text
              x={52}
              y={35}
              textAnchor="middle"
              fill="#F8FAFC"
              fontSize={8}
              fontFamily="IBM Plex Mono, monospace"
              fontWeight={700}
            >
              IRLZ44N
            </text>
            <text
              x={52}
              y={46}
              textAnchor="middle"
              fill={active ? '#34D399' : '#38BDF8'}
              fontSize={6.5}
              fontFamily="IBM Plex Mono, monospace"
              fontWeight={600}
            >
              {active ? 'MOSFET ON' : 'N-MOS'}
            </text>
          </g>
        );
      }

      case 'resistor-220':
      case 'resistor-1k':
      case 'resistor-10k': {
        const bands =
          component.typeId === 'resistor-220'
            ? ['#DC2626', '#DC2626', '#78350F', '#EAB308']
            : component.typeId === 'resistor-1k'
              ? ['#78350F', '#0F172A', '#DC2626', '#EAB308']
              : ['#78350F', '#0F172A', '#EA580C', '#EAB308'];
        return (
          <g>
            {/* Soft workbench drop shadow under body & axial leads */}
            <path
              d="M 24 18 C 24 13.5, 34 13.5, 37 16.5 L 71 16.5 C 74 13.5, 84 13.5, 84 18 L 84 37.5 C 84 42, 74 42, 71 39 L 37 39 C 34 42, 24 42, 24 37.5 Z"
              fill="rgba(15, 23, 42, 0.22)"
            />
            <line x1={10} y1={27} x2={98} y2={27} stroke="rgba(15,23,42,0.24)" strokeWidth={3.6} strokeLinecap="round" />
            {/* Tinned copper axial leads with metallic specular highlight */}
            <line x1={10} y1={25} x2={98} y2={25} stroke="#94A3B8" strokeWidth={3.4} strokeLinecap="round" />
            <line x1={11} y1={24.6} x2={97} y2={24.6} stroke="#E2E8F0" strokeWidth={2.0} strokeLinecap="round" />
            <line x1={12} y1={23.9} x2={96} y2={23.9} stroke="#FFFFFF" strokeWidth={0.8} opacity={0.85} strokeLinecap="round" />
            {/* Realistic dumbbell/peanut ceramic carbon-film body */}
            <path
              d="M 24 15 C 24 10.5, 34 10.5, 37 13.5 L 71 13.5 C 74 10.5, 84 10.5, 84 15 L 84 35 C 84 39.5, 74 39.5, 71 36.5 L 37 36.5 C 34 39.5, 24 39.5, 24 35 Z"
              fill="#E5C185"
              stroke={active ? '#10B981' : '#92400E'}
              strokeWidth={1.5}
            />
            {/* Cylindrical lower ambient occlusion shadow */}
            <path
              d="M 25 29.5 L 83 29.5 L 83 35 C 83 38.5, 74 38.5, 71 35.8 L 37 35.8 C 34 38.5, 25 38.5, 25 35 Z"
              fill="rgba(120, 53, 15, 0.28)"
            />
            {bands.map((bColor, idx) => (
              <g key={idx}>
                <rect
                  x={31.5 + idx * 12.4}
                  y={idx === 0 || idx === 3 ? 12.2 : 13.9}
                  width={5.6}
                  height={idx === 0 || idx === 3 ? 25.6 : 22.2}
                  rx={0.9}
                  fill={bColor}
                />
                {idx === 3 && (
                  <rect x={32.3 + idx * 12.4} y={14.8} width={2.2} height={7} rx={0.6} fill="#FEF08A" opacity={0.65} />
                )}
              </g>
            ))}
            {/* Glossy ceramic cylindrical reflection highlight */}
            <rect x={28} y={15.2} width={52} height={4.1} rx={2} fill="#FFFFFF" opacity={0.46} />
          </g>
        );
      }

      case 'diode': {
        return (
          <g>
            <line x1={10} y1={27} x2={92} y2={27} stroke="#CBD5E1" strokeWidth={3.2} strokeLinecap="round" />
            <rect
              x={26}
              y={14}
              width={50}
              height={26}
              rx={4.5}
              fill="#0F172A"
              stroke={active ? '#A855F7' : '#64748B'}
              strokeWidth={1.6}
            />
            {/* Silver cathode band */}
            <rect x={63} y={15} width={7} height={24} fill="#E2E8F0" />
            <rect x={28} y={16} width={46} height={3.5} rx={1.5} fill="#FFFFFF" opacity={0.2} />
            <text
              x={44}
              y={30}
              textAnchor="middle"
              fill="#E2E8F0"
              fontSize={7.5}
              fontFamily="IBM Plex Mono, monospace"
              fontWeight={600}
            >
              1N4007
            </text>
          </g>
        );
      }

      case 'led-red':
      case 'led-green':
      case 'led-blue': {
        const baseColor = spec.color ?? '#EF4444';
        return (
          <g>
            {/* Radiant double glow halo when active */}
            {active && (
              <>
                <circle cx={36} cy={28} r={31} fill={overcurrent ? '#F97316' : baseColor} opacity={0.22} />
                <circle cx={36} cy={28} r={20} fill={overcurrent ? '#F97316' : baseColor} opacity={0.38} />
              </>
            )}
            {/* Tinned silver anode (+) and cathode (-) leads */}
            <line x1={24} y1={48} x2={24} y2={76} stroke="#94A3B8" strokeWidth={2.9} strokeLinecap="round" />
            <line x1={23.5} y1={48} x2={23.5} y2={76} stroke="#F8FAFC" strokeWidth={0.9} opacity={0.75} />
            <line x1={48} y1={48} x2={48} y2={76} stroke="#94A3B8" strokeWidth={2.9} strokeLinecap="round" />
            <line x1={47.5} y1={48} x2={47.5} y2={76} stroke="#F8FAFC" strokeWidth={0.9} opacity={0.75} />
            {/* Cast shadow under flared epoxy collar */}
            <rect x={15} y={46.5} width={42} height={6} rx={2.8} fill="rgba(15, 23, 42, 0.24)" />
            {/* Realistic Flared Epoxy Rim + Layered Glass Dome */}
            <rect x={15} y={44} width={42} height={6.2} rx={2.5} fill={baseColor} opacity={active ? 0.96 : 0.78} stroke="rgba(15,23,42,0.28)" strokeWidth={0.8} />
            <path
              d="M 18 46 L 18 28 A 18 18 0 0 1 54 28 L 54 46 Z"
              fill={active ? baseColor : `${baseColor}66`}
              stroke={overcurrent ? '#DC2626' : baseColor}
              strokeWidth={1.7}
            />
            {/* Inner dome depth rim */}
            <path d="M 21 44 L 21 28 A 15 15 0 0 1 51 28 L 51 44" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth={1.2} />
            {/* Detailed Internal Anode Post + Cathode Reflector Anvil Cup + Bond Wire */}
            <path d="M 26.5 45 L 26.5 32 L 33 27 L 34.5 27 L 34.5 45 Z" fill="rgba(15,23,42,0.42)" />
            <path d="M 41 45 L 41 29.5 L 45.5 29.5 L 45.5 45 Z" fill="rgba(15,23,42,0.42)" />
            <path d="M 33 28 Q 37 22, 42 30" fill="none" stroke="rgba(254, 240, 138, 0.65)" strokeWidth={0.85} />
            {/* Double Glossy Epoxy Lens Specular Reflections */}
            <ellipse cx={26.5} cy={22.5} rx={3.6} ry={7.8} transform="rotate(-14 26.5 22.5)" fill="#FFFFFF" opacity={active ? 0.82 : 0.52} />
            <circle cx={46} cy={22} r={2.1} fill="#FFFFFF" opacity={active ? 0.48 : 0.25} />
            {overcurrent && (
              <text
                x={36}
                y={10}
                textAnchor="middle"
                fill="#F87171"
                fontSize={8.5}
                fontFamily="IBM Plex Mono, monospace"
                fontWeight={700}
              >
                ! 220Ω
              </text>
            )}
          </g>
        );
      }

      case 'dc-motor': {
        return (
          <g>
            <line x1={28} y1={60} x2={28} y2={88} stroke="#DC2626" strokeWidth={2.5} />
            <line x1={80} y1={60} x2={80} y2={88} stroke="#475569" strokeWidth={2.5} />
            {/* Motor metal housing */}
            <circle
              cx={54}
              cy={36}
              r={28}
              fill="#E2E8F0"
              stroke={active ? '#059669' : '#475569'}
              strokeWidth={2.2}
            />
            <circle cx={54} cy={36} r={20} fill="#CBD5E1" stroke="#94A3B8" strokeWidth={1} />
            {/* Rotor blade */}
            <g className={active ? 'motor-spinning' : ''}>
              <rect x={49} y={14} width={10} height={44} rx={4} fill={active ? '#0284C7' : '#64748B'} />
              <rect x={32} y={31} width={44} height={10} rx={4} fill={active ? '#0284C7' : '#64748B'} />
              <circle cx={54} cy={36} r={6} fill="#0F172A" />
            </g>
            <text
              x={54}
              y={74}
              textAnchor="middle"
              fill={active ? '#059669' : '#64748B'}
              fontSize={8}
              fontFamily="IBM Plex Mono, monospace"
              fontWeight={600}
            >
              {active ? 'SPINNING' : 'DC 5V'}
            </text>
          </g>
        );
      }

      case 'servo': {
        const angle = simState?.outputValue ?? 45;
        return (
          <g>
            <line x1={24} y1={60} x2={24} y2={86} stroke="#DC2626" strokeWidth={2.4} />
            <line x1={56} y1={60} x2={56} y2={86} stroke="#F59E0B" strokeWidth={2.4} />
            <line x1={88} y1={60} x2={88} y2={86} stroke="#334155" strokeWidth={2.4} />
            <rect
              x={16}
              y={16}
              width={80}
              height={46}
              rx={5}
              fill="#0284C7"
              stroke="#0369A1"
              strokeWidth={1.6}
            />
            <circle cx={72} cy={38} r={14} fill="#E0F2FE" stroke="#0369A1" strokeWidth={1.4} />
            {/* Servo horn rotating by angle */}
            <g transform={`translate(72, 38) rotate(${angle - 90})`}>
              <rect x={-4} y={-22} width={8} height={26} rx={4} fill="#FFFFFF" stroke="#0F172A" strokeWidth={1.2} />
              <circle cx={0} cy={0} r={3.5} fill="#0F172A" />
            </g>
            <text
              x={38}
              y={35}
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize={8.5}
              fontFamily="IBM Plex Mono, monospace"
              fontWeight={600}
            >
              SG90
            </text>
            <text
              x={38}
              y={48}
              textAnchor="middle"
              fill="#BAE6FD"
              fontSize={8}
              fontFamily="IBM Plex Mono, monospace"
            >
              {active ? `${angle}°` : 'IDLE'}
            </text>
          </g>
        );
      }

      case 'buzzer': {
        return (
          <g>
            <line x1={24} y1={52} x2={24} y2={76} stroke="#94A3B8" strokeWidth={2.9} strokeLinecap="round" />
            <line x1={60} y1={52} x2={60} y2={76} stroke="#94A3B8" strokeWidth={2.9} strokeLinecap="round" />
            {active && (
              <>
                <circle cx={42} cy={32} r={28} fill="none" stroke="#F59E0B" strokeWidth={1.8} opacity={0.72} />
                <circle cx={42} cy={32} r={34} fill="none" stroke="#F59E0B" strokeWidth={1.2} opacity={0.42} />
              </>
            )}
            {/* Cast workbench shadow */}
            <circle cx={42} cy={35} r={22.5} fill="rgba(15, 23, 42, 0.3)" />
            {/* Matte-black injection-molded piezo cylinder housing */}
            <circle
              cx={42}
              cy={32}
              r={22}
              fill="#141A24"
              stroke={active ? '#F59E0B' : '#334155'}
              strokeWidth={2}
            />
            {/* Top bevel chamfer highlight arc */}
            <path d="M 24 24 A 20 20 0 0 1 56 19" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth={1.6} strokeLinecap="round" />
            <circle cx={42} cy={32} r={17} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth={1.1} />
            {/* Recessed soundhole aperture exposing gleaming gold brass piezo element */}
            <circle cx={42} cy={32} r={7.6} fill="#05070B" stroke="#475569" strokeWidth={1.3} />
            <circle cx={42} cy={32} r={4.2} fill="#EAB308" opacity={0.92} />
            <circle cx={40.6} cy={30.6} r={1.4} fill="#FEF08A" opacity={0.85} />
            <text x={28} y={24} textAnchor="middle" fill="#F1F5F9" fontSize={9.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>+</text>
            <text
              x={42}
              y={47.5}
              textAnchor="middle"
              fill={active ? '#FCD34D' : '#94A3B8'}
              fontSize={6.5}
              fontFamily="IBM Plex Mono, monospace"
              fontWeight={700}
            >
              {active ? 'BEEP!' : 'PIEZO'}
            </text>
          </g>
        );
      }

      case 'relay': {
        return (
          <g>
            <line x1={24} y1={62} x2={24} y2={88} stroke="#DC2626" strokeWidth={2.4} />
            <line x1={59} y1={62} x2={59} y2={88} stroke="#0284C7" strokeWidth={2.4} />
            <line x1={94} y1={62} x2={94} y2={88} stroke="#334155" strokeWidth={2.4} />
            <rect x={8} y={10} width={102} height={54} rx={5} fill="#0F172A" stroke="#334155" strokeWidth={1.5} />
            <rect
              x={16}
              y={16}
              width={62}
              height={42}
              rx={3}
              fill="#0284C7"
              stroke="#38BDF8"
              strokeWidth={1.2}
            />
            <text
              x={47}
              y={35}
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize={8.5}
              fontFamily="IBM Plex Mono, monospace"
              fontWeight={600}
            >
              5V RELAY
            </text>
            <text
              x={47}
              y={48}
              textAnchor="middle"
              fill="#E0F2FE"
              fontSize={7.5}
              fontFamily="IBM Plex Mono, monospace"
            >
              {active ? 'CLOSED' : 'OPEN'}
            </text>
            {/* Status LED on relay module */}
            <circle cx={94} cy={36} r={5.5} fill={active ? '#10B981' : '#334155'} stroke="#94A3B8" />
          </g>
        );
      }

      case 'ultrasonic': {
        return (
          <g>
            {/* Cast shadow beneath cobalt-blue HC-SR04 PCB */}
            <rect x={8} y={13} width={120} height={56} rx={6} fill="rgba(15, 23, 42, 0.24)" />
            {/* Soldered cobalt-blue PCB + white silkscreen frame + gold corner mounting rings */}
            <rect x={6} y={10} width={120} height={56} rx={6} fill="#1D4ED8" stroke="#1E3A8A" strokeWidth={1.6} />
            <rect x={9.5} y={13.5} width={113} height={49} rx={4} fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth={0.8} />
            {[
              [12, 16],
              [120, 16],
              [12, 60],
              [120, 60],
            ].map(([mx, my], idx) => (
              <g key={idx}>
                <circle cx={mx} cy={my} r={2.8} fill="#EAB308" />
                <circle cx={mx} cy={my} r={1.3} fill="#0F172A" />
              </g>
            ))}
            {/* Silkscreen T / R channel markings */}
            <text x={15} y={54} fill="#E2E8F0" fontSize={6.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>T</text>
            <text x={113} y={54} fill="#E2E8F0" fontSize={6.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>R</text>
            {/* Left & Right brushed aluminum ultrasonic transducers with realistic acoustic honeycomb mesh */}
            {[38, 94].map((tx) => (
              <g key={tx}>
                <circle cx={tx} cy={39.5} r={19.5} fill="rgba(15, 23, 42, 0.3)" />
                <circle cx={tx} cy={38} r={19.5} fill="#CBD5E1" stroke="#475569" strokeWidth={1.8} />
                <circle cx={tx} cy={38} r={16.2} fill="#94A3B8" stroke="#F8FAFC" strokeWidth={1} />
                <circle cx={tx} cy={38} r={12.4} fill="#0F172A" stroke="#CBD5E1" strokeWidth={0.9} />
                {/* Fine crossed acoustic mesh lines */}
                <line x1={tx - 9.5} y1={38} x2={tx + 9.5} y2={38} stroke="rgba(203,213,225,0.34)" strokeWidth={0.8} />
                <line x1={tx} y1={28.5} x2={tx} y2={47.5} stroke="rgba(203,213,225,0.34)" strokeWidth={0.8} />
                <line x1={tx - 7} y1={31} x2={tx + 7} y2={45} stroke="rgba(203,213,225,0.28)" strokeWidth={0.8} />
                <line x1={tx - 7} y1={45} x2={tx + 7} y2={31} stroke="rgba(203,213,225,0.28)" strokeWidth={0.8} />
                <circle cx={tx} cy={38} r={4.2} fill="#475569" stroke="#94A3B8" strokeWidth={0.7} />
                {/* Machined aluminum rim reflection */}
                <path d={`M ${tx - 15} ${32} A 17 17 0 0 1 ${tx + 12} ${24}`} fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth={1.2} strokeLinecap="round" />
              </g>
            ))}
            {/* Silver 4.000 MHz quartz crystal between eyes + live distance badge */}
            <rect x={57} y={50.5} width={18} height={7.2} rx={3.6} fill="#E2E8F0" stroke="#64748B" strokeWidth={0.8} />
            <line x1={60} y1={52.4} x2={72} y2={52.4} stroke="#FFFFFF" strokeWidth={0.9} opacity={0.85} />
            <rect x={52.5} y={14.5} width={27} height={15} rx={3} fill="#0F172A" stroke="#334155" strokeWidth={0.9} />
            <text
              x={66}
              y={24.8}
              textAnchor="middle"
              fill={active ? '#FBBF24' : '#38BDF8'}
              fontSize={7.5}
              fontFamily="IBM Plex Mono, monospace"
              fontWeight={700}
            >
              {component.controlValue}cm
            </text>
            {[20, 50, 82, 112].map((px) => (
              <g key={px}>
                <line x1={px} y1={66} x2={px} y2={80} stroke="#94A3B8" strokeWidth={2.8} strokeLinecap="round" />
                <line x1={px - 0.5} y1={66} x2={px - 0.5} y2={80} stroke="#F8FAFC" strokeWidth={0.8} opacity={0.7} />
              </g>
            ))}
          </g>
        );
      }

      case 'dht11': {
        return (
          <g>
            <rect x={16} y={10} width={68} height={56} rx={5} fill="#0EA5E9" stroke="#0369A1" strokeWidth={1.6} />
            <rect x={24} y={18} width={52} height={24} rx={2} fill="#0284C7" stroke="#BAE6FD" strokeWidth={1} />
            <text
              x={50}
              y={34}
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize={10}
              fontFamily="IBM Plex Mono, monospace"
              fontWeight={700}
            >
              {component.controlValue}°C
            </text>
            <text
              x={50}
              y={56}
              textAnchor="middle"
              fill="#E0F2FE"
              fontSize={8}
              fontFamily="IBM Plex Mono, monospace"
            >
              DHT11
            </text>
            {[22, 50, 78].map((px) => (
              <line key={px} x1={px} y1={66} x2={px} y2={84} stroke="#94A3B8" strokeWidth={2.4} />
            ))}
          </g>
        );
      }

      case 'ldr': {
        const isDark = component.controlValue < 40;
        return (
          <g>
            <rect x={12} y={10} width={80} height={52} rx={5} fill="#1E293B" stroke="#475569" strokeWidth={1.5} />
            <circle cx={40} cy={36} r={14} fill="#F59E0B" stroke="#B45309" strokeWidth={1.6} />
            <path d="M 31 32 Q 40 28 49 32 M 31 38 Q 40 34 49 38 M 31 44 Q 40 40 49 44" stroke="#991B1B" strokeWidth={1.8} fill="none" />
            <text
              x={72}
              y={32}
              textAnchor="middle"
              fill={isDark ? '#38BDF8' : '#FDE047'}
              fontSize={8}
              fontFamily="IBM Plex Mono, monospace"
              fontWeight={600}
            >
              {component.controlValue}%
            </text>
            <text
              x={72}
              y={45}
              textAnchor="middle"
              fill="#CBD5E1"
              fontSize={7}
              fontFamily="IBM Plex Mono, monospace"
            >
              {isDark ? 'DARK' : 'LIGHT'}
            </text>
            {[22, 52, 82].map((px) => (
              <line key={px} x1={px} y1={62} x2={px} y2={78} stroke="#94A3B8" strokeWidth={2.4} />
            ))}
          </g>
        );
      }

      case 'oled': {
        return (
          <g>
            <rect x={6} y={8} width={120} height={62} rx={6} fill="#1E3A8A" stroke="#1E293B" strokeWidth={1.6} />
            <rect x={14} y={16} width={104} height={44} rx={3} fill="#020617" stroke="#334155" strokeWidth={1.2} />
            <text
              x={66}
              y={34}
              textAnchor="middle"
              fill={active ? '#38BDF8' : '#334155'}
              fontSize={9}
              fontFamily="IBM Plex Mono, monospace"
              fontWeight={600}
            >
              {active ? simState?.displayText ?? 'READY' : 'OLED OFF'}
            </text>
            <text
              x={66}
              y={50}
              textAnchor="middle"
              fill={active ? '#34D399' : '#334155'}
              fontSize={7.5}
              fontFamily="IBM Plex Mono, monospace"
            >
              {active ? 'I2C 0x3C LIVE' : '128x64 I2C'}
            </text>
            {[20, 50, 82, 112].map((px) => (
              <line key={px} x1={px} y1={70} x2={px} y2={86} stroke="#94A3B8" strokeWidth={2.4} />
            ))}
          </g>
        );
      }

      case 'button': {
        const pressed = component.controlValue > 0;
        return (
          <g
            onDoubleClick={(e) => {
              e.stopPropagation();
              onToggleButton?.(component.instanceId);
            }}
          >
            <line x1={20} y1={52} x2={20} y2={68} stroke="#94A3B8" strokeWidth={2.5} />
            <line x1={66} y1={52} x2={66} y2={68} stroke="#94A3B8" strokeWidth={2.5} />
            <rect x={14} y={10} width={58} height={44} rx={6} fill="#CBD5E1" stroke="#475569" strokeWidth={1.6} />
            <circle
              cx={43}
              cy={32}
              r={14}
              fill={pressed ? '#059669' : '#334155'}
              stroke="#0F172A"
              strokeWidth={1.6}
            />
            <text
              x={43}
              y={35}
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize={7.5}
              fontFamily="IBM Plex Mono, monospace"
              fontWeight={700}
            >
              {pressed ? 'ON' : 'OFF'}
            </text>
          </g>
        );
      }

      case 'potentiometer': {
        const deg = -130 + (component.controlValue / 100) * 260;
        return (
          <g>
            {[20, 48, 76].map((px) => (
              <line key={px} x1={px} y1={62} x2={px} y2={84} stroke="#94A3B8" strokeWidth={2.4} />
            ))}
            <rect x={16} y={10} width={64} height={54} rx={8} fill="#1E293B" stroke="#475569" strokeWidth={1.5} />
            <circle cx={48} cy={37} r={18} fill="#CBD5E1" stroke="#64748B" strokeWidth={1.6} />
            <g transform={`translate(48, 37) rotate(${deg})`}>
              <line x1={0} y1={0} x2={0} y2={-14} stroke="#0F172A" strokeWidth={3} strokeLinecap="round" />
            </g>
          </g>
        );
      }

      case 'transistor-pnp': {
        return (
          <g>
            <path
              d="M 24 46 L 24 22 C 24 10, 80 10, 80 22 L 80 46 Z"
              fill="#312E81"
              stroke={active ? '#10B981' : '#6366F1'}
              strokeWidth={active ? 2 : 1.5}
            />
            <text x={52} y={29} textAnchor="middle" fill="#F8FAFC" fontSize={9} fontFamily="IBM Plex Mono, monospace" fontWeight={600}>
              BC557
            </text>
            <text x={52} y={41} textAnchor="middle" fill={active ? '#34D399' : '#C7D2FE'} fontSize={7.5} fontFamily="IBM Plex Mono, monospace">
              {active ? 'PNP ON' : 'PNP'}
            </text>
            <line x1={20} y1={46} x2={20} y2={84} stroke="#94A3B8" strokeWidth={2.5} />
            <line x1={52} y1={46} x2={52} y2={84} stroke="#94A3B8" strokeWidth={2.5} />
            <line x1={84} y1={46} x2={84} y2={84} stroke="#94A3B8" strokeWidth={2.5} />
          </g>
        );
      }

      case 'mosfet-p':
      case 'transistor-darlington':
      case 'transistor-igbt': {
        const chipLabel =
          component.typeId === 'mosfet-p'
            ? 'IRF9540'
            : component.typeId === 'transistor-darlington'
              ? 'TIP122'
              : 'IGBT-20U';
        const subLabel =
          component.typeId === 'mosfet-p'
            ? active ? 'P-MOS ON' : 'P-MOS'
            : component.typeId === 'transistor-darlington'
              ? active ? '1000x ON' : 'DARLING'
              : active ? 'IGBT ON' : 'HV IGBT';
        const bodyFill =
          component.typeId === 'mosfet-p'
            ? '#1E1B4B'
            : component.typeId === 'transistor-darlington'
              ? '#1C1917'
              : '#0F172A';
        return (
          <g>
            {/* Three stepped heavy-gauge TO-220 silver leads */}
            <line x1={20} y1={50} x2={20} y2={84} stroke="#CBD5E1" strokeWidth={3} strokeLinecap="round" />
            <line x1={52} y1={50} x2={52} y2={84} stroke="#CBD5E1" strokeWidth={3} strokeLinecap="round" />
            <line x1={84} y1={50} x2={84} y2={84} stroke="#CBD5E1" strokeWidth={3} strokeLinecap="round" />
            {/* Brushed Aluminum TO-220 Heatsink Tab with chamfered sheen & countersunk bore */}
            <rect x={28} y={5} width={48} height={15} rx={2} fill="#CBD5E1" stroke="#475569" strokeWidth={1.2} />
            <rect x={30} y={7} width={44} height={4} fill="#F8FAFC" opacity={0.55} />
            <circle cx={52} cy={12.5} r={4.2} fill="#64748B" />
            <circle cx={52} cy={12.5} r={3.2} fill="#0F172A" stroke="#E2E8F0" strokeWidth={0.8} />
            <rect
              x={24}
              y={20}
              width={56}
              height={32}
              rx={3}
              fill={bodyFill}
              stroke={active ? '#10B981' : '#64748B'}
              strokeWidth={active ? 2 : 1.5}
            />
            <line x1={27} y1={23} x2={77} y2={23} stroke="rgba(255,255,255,0.18)" strokeWidth={1.2} />
            <text x={52} y={35} textAnchor="middle" fill="#F8FAFC" fontSize={8} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
              {chipLabel}
            </text>
            <text x={52} y={46} textAnchor="middle" fill={active ? '#34D399' : '#94A3B8'} fontSize={6.8} fontFamily="IBM Plex Mono, monospace" fontWeight={600}>
              {subLabel}
            </text>
          </g>
        );
      }

      case 'transistor-jfet': {
        return (
          <g>
            <path
              d="M 24 46 L 24 22 C 24 10, 80 10, 80 22 L 80 46 Z"
              fill="#064E3B"
              stroke={active ? '#34D399' : '#10B981'}
              strokeWidth={active ? 2 : 1.5}
            />
            <text x={52} y={29} textAnchor="middle" fill="#ECFDF5" fontSize={8.5} fontFamily="IBM Plex Mono, monospace" fontWeight={600}>
              2N5457
            </text>
            <text x={52} y={41} textAnchor="middle" fill={active ? '#6EE7B7' : '#A7F3D0'} fontSize={7.2} fontFamily="IBM Plex Mono, monospace">
              {active ? 'JFET ON' : 'N-JFET'}
            </text>
            <line x1={20} y1={46} x2={20} y2={84} stroke="#94A3B8" strokeWidth={2.5} />
            <line x1={52} y1={46} x2={52} y2={84} stroke="#94A3B8" strokeWidth={2.5} />
            <line x1={84} y1={46} x2={84} y2={84} stroke="#94A3B8" strokeWidth={2.5} />
          </g>
        );
      }

      case 'battery-9v': {
        return (
          <g>
            <line x1={28} y1={66} x2={28} y2={84} stroke="#DC2626" strokeWidth={2.6} />
            <line x1={64} y1={66} x2={64} y2={84} stroke="#334155" strokeWidth={2.6} />
            <rect x={24} y={6} width={14} height={7} rx={1.5} fill="#CBD5E1" stroke="#475569" />
            <rect x={54} y={6} width={14} height={7} rx={1.5} fill="#CBD5E1" stroke="#475569" />
            <rect x={16} y={13} width={60} height={54} rx={5} fill="#0F172A" stroke={active ? '#F59E0B' : '#475569'} strokeWidth={1.8} />
            <rect x={16} y={13} width={60} height={18} rx={4} fill="#D97706" />
            <text x={46} y={25} textAnchor="middle" fill="#FFFFFF" fontSize={9.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
              9V DC
            </text>
            <text x={46} y={45} textAnchor="middle" fill="#F8FAFC" fontSize={8} fontFamily="IBM Plex Mono, monospace" fontWeight={600}>
              ALKALINE
            </text>
            <text x={46} y={58} textAnchor="middle" fill="#FCD34D" fontSize={7.5} fontFamily="IBM Plex Mono, monospace">
              + / -
            </text>
          </g>
        );
      }

      case 'battery-liion': {
        return (
          <g>
            <line x1={16} y1={38} x2={16} y2={54} stroke="#DC2626" strokeWidth={2.5} />
            <line x1={96} y1={38} x2={96} y2={54} stroke="#334155" strokeWidth={2.5} />
            <rect x={6} y={17} width={6} height={16} rx={1.5} fill="#CBD5E1" stroke="#475569" />
            <rect x={12} y={10} width={92} height={30} rx={8} fill="#2563EB" stroke={active ? '#38BDF8' : '#1E3A8A'} strokeWidth={1.8} />
            <text x={58} y={24} textAnchor="middle" fill="#FFFFFF" fontSize={8.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
              18650 3.7V
            </text>
            <text x={58} y={35} textAnchor="middle" fill="#DBEAFE" fontSize={7} fontFamily="IBM Plex Mono, monospace">
              LI-ION 2600mAh
            </text>
          </g>
        );
      }

      case 'battery-lipo-3s': {
        return (
          <g>
            <line x1={28} y1={52} x2={28} y2={68} stroke="#DC2626" strokeWidth={2.8} />
            <line x1={90} y1={52} x2={90} y2={68} stroke="#1E293B" strokeWidth={2.8} />
            <rect x={10} y={10} width={98} height={44} rx={6} fill="#1E293B" stroke={active ? '#F59E0B' : '#475569'} strokeWidth={2} />
            <rect x={16} y={15} width={86} height={14} rx={2} fill="#EAB308" />
            <text x={59} y={25} textAnchor="middle" fill="#0F172A" fontSize={8.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
              3S LiPo 11.1V
            </text>
            <text x={59} y={44} textAnchor="middle" fill="#E2E8F0" fontSize={7.5} fontFamily="IBM Plex Mono, monospace">
              2200mAh 35C DRONE
            </text>
          </g>
        );
      }

      case 'battery-aa-pack': {
        return (
          <g>
            <line x1={26} y1={52} x2={26} y2={68} stroke="#DC2626" strokeWidth={2.6} />
            <line x1={88} y1={52} x2={88} y2={68} stroke="#334155" strokeWidth={2.6} />
            <rect x={10} y={10} width={94} height={44} rx={5} fill="#0F172A" stroke="#475569" strokeWidth={1.6} />
            {[16, 38, 60, 82].map((bx) => (
              <g key={bx}>
                <rect x={bx} y={14} width={16} height={36} rx={2} fill="#334155" stroke="#64748B" />
                <rect x={bx} y={14} width={16} height={9} rx={1} fill="#D97706" />
              </g>
            ))}
            <text x={57} y={45} textAnchor="middle" fill="#F8FAFC" fontSize={7.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
              4xAA 6V RC
            </text>
          </g>
        );
      }

      case 'solar-panel': {
        return (
          <g>
            <line x1={28} y1={60} x2={28} y2={76} stroke="#DC2626" strokeWidth={2.4} />
            <line x1={88} y1={60} x2={88} y2={76} stroke="#334155" strokeWidth={2.4} />
            <rect x={8} y={8} width={100} height={54} rx={4} fill="#0C4A6E" stroke={active ? '#F59E0B' : '#38BDF8'} strokeWidth={1.8} />
            {[28, 48, 68, 88].map((gx) => (
              <line key={gx} x1={gx} y1={10} x2={gx} y2={60} stroke="#38BDF8" strokeWidth={0.8} opacity={0.6} />
            ))}
            {[26, 44].map((gy) => (
              <line key={gy} x1={10} y1={gy} x2={106} y2={gy} stroke="#38BDF8" strokeWidth={0.8} opacity={0.6} />
            ))}
            <text x={58} y={40} textAnchor="middle" fill="#FEF08A" fontSize={9} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
              SUN {component.controlValue}%
            </text>
          </g>
        );
      }

      case 'cooling-fan': {
        return (
          <g>
            <line x1={28} y1={66} x2={28} y2={90} stroke="#DC2626" strokeWidth={2.4} />
            <line x1={80} y1={66} x2={80} y2={90} stroke="#334155" strokeWidth={2.4} />
            <rect x={16} y={4} width={76} height={62} rx={8} fill="#1E293B" stroke={active ? '#0EA5E9' : '#475569'} strokeWidth={2} />
            <circle cx={54} cy={31} r={22} fill="#0F172A" stroke="#334155" strokeWidth={1.5} />
            <g className={active ? 'motor-spinning' : ''}>
              {[0, 72, 144, 216, 288].map((deg) => (
                <path
                  key={deg}
                  d="M 54 31 L 49 13 Q 57 11 60 19 Z"
                  fill={active ? '#38BDF8' : '#64748B'}
                  transform={`rotate(${deg} 54 31)`}
                />
              ))}
              <circle cx={54} cy={31} r={6} fill="#E2E8F0" stroke="#0F172A" strokeWidth={1.4} />
            </g>
            <text x={54} y={62} textAnchor="middle" fill={active ? '#38BDF8' : '#94A3B8'} fontSize={7.2} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
              {active ? `${simState?.outputValue ?? 2400} RPM` : 'FAN IDLE'}
            </text>
          </g>
        );
      }

      case 'bldc-motor': {
        return (
          <g>
            <line x1={28} y1={66} x2={28} y2={90} stroke="#0284C7" strokeWidth={2.6} />
            <line x1={86} y1={66} x2={86} y2={90} stroke="#334155" strokeWidth={2.6} />
            {/* Rotor guard ring */}
            <circle cx={57} cy={38} r={30} fill="none" stroke={active ? '#0EA5E9' : '#94A3B8'} strokeWidth={1.6} strokeDasharray="4 3" />
            {/* Metallic gold/red brushless bell */}
            <circle cx={57} cy={38} r={16} fill="#DC2626" stroke="#991B1B" strokeWidth={1.8} />
            {/* 2-blade drone propeller */}
            <g className={active ? 'motor-spinning' : ''}>
              <rect x={19} y={33} width={76} height={10} rx={5} fill={active ? '#0F172A' : '#475569'} />
              <rect x={52} y={10} width={10} height={56} rx={5} fill={active ? '#0284C7' : '#64748B'} opacity={0.85} />
              <circle cx={57} cy={38} r={6} fill="#F8FAFC" stroke="#0F172A" strokeWidth={1.4} />
            </g>
            <text x={57} y={79} textAnchor="middle" fill={active ? '#059669' : '#64748B'} fontSize={7.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
              {active ? `${simState?.outputValue ?? 14000} RPM` : '2200KV'}
            </text>
          </g>
        );
      }

      case 'esc-30a': {
        return (
          <g>
            {[18, 50, 82, 106].map((px) => (
              <line key={px} x1={px} y1={62} x2={px} y2={82} stroke="#94A3B8" strokeWidth={2.4} />
            ))}
            <rect x={10} y={10} width={100} height={54} rx={5} fill="#0F172A" stroke={active ? '#F59E0B' : '#475569'} strokeWidth={1.8} />
            <rect x={16} y={15} width={88} height={18} rx={2} fill="#B45309" />
            <text x={60} y={27} textAnchor="middle" fill="#FFFFFF" fontSize={8.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
              30A BLDC ESC
            </text>
            <text x={60} y={48} textAnchor="middle" fill={active ? '#34D399' : '#94A3B8'} fontSize={8} fontFamily="IBM Plex Mono, monospace" fontWeight={600}>
              {active ? `THR ${component.controlValue}%` : 'READY'}
            </text>
          </g>
        );
      }

      case 'mpu6050': {
        return (
          <g>
            {[18, 46, 74, 102].map((px) => (
              <line key={px} x1={px} y1={60} x2={px} y2={78} stroke="#94A3B8" strokeWidth={2.4} />
            ))}
            <rect x={10} y={10} width={98} height={52} rx={5} fill="#1D4ED8" stroke="#1E3A8A" strokeWidth={1.6} />
            <rect x={44} y={22} width={30} height={24} rx={2} fill="#0F172A" stroke="#93C5FD" />
            <text x={59} y={37} textAnchor="middle" fill="#38BDF8" fontSize={7.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
              {component.controlValue}°
            </text>
            <text x={59} y={56} textAnchor="middle" fill="#DBEAFE" fontSize={7} fontFamily="IBM Plex Mono, monospace">
              MPU6050 6-AXIS
            </text>
          </g>
        );
      }

      case 'l298n-driver': {
        return (
          <g>
            {[20, 50, 82, 110].map((px) => (
              <line key={px} x1={px} y1={66} x2={px} y2={88} stroke="#94A3B8" strokeWidth={2.5} />
            ))}
            <rect x={8} y={10} width={112} height={58} rx={5} fill="#B91C1C" stroke="#7F1D1D" strokeWidth={1.8} />
            {/* Aluminum heatsink */}
            <rect x={36} y={14} width={56} height={24} rx={2} fill="#CBD5E1" stroke="#475569" />
            {[46, 56, 66, 76, 86].map((hx) => (
              <line key={hx} x1={hx} y1={14} x2={hx} y2={38} stroke="#64748B" strokeWidth={1.2} />
            ))}
            <text x={64} y={54} textAnchor="middle" fill="#FFFFFF" fontSize={8.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
              L298N {active ? 'FWD' : 'H-BR'}
            </text>
            <circle cx={104} cy={24} r={4.5} fill={active ? '#10B981' : '#334155'} stroke="#FFFFFF" />
          </g>
        );
      }

      case 'tt-gear-motor': {
        return (
          <g>
            <line x1={30} y1={66} x2={30} y2={86} stroke="#D97706" strokeWidth={2.5} />
            <line x1={86} y1={66} x2={86} y2={86} stroke="#334155" strokeWidth={2.5} />
            {/* Yellow TT gearbox */}
            <rect x={14} y={24} width={44} height={30} rx={4} fill="#FACC15" stroke="#A16207" strokeWidth={1.6} />
            {/* Rubber tire + hub wheel */}
            <circle cx={78} cy={38} r={26} fill="#0F172A" stroke={active ? '#10B981' : '#475569'} strokeWidth={2} />
            <g className={active ? 'motor-spinning' : ''}>
              <circle cx={78} cy={38} r={17} fill="#EAB308" stroke="#A16207" strokeWidth={1.4} />
              <line x1={63} y1={38} x2={93} y2={38} stroke="#0F172A" strokeWidth={3} />
              <line x1={78} y1={23} x2={78} y2={53} stroke="#0F172A" strokeWidth={3} />
              <circle cx={78} cy={38} r={5} fill="#0F172A" />
            </g>
            <text x={36} y={42} textAnchor="middle" fill="#713F12" fontSize={7.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
              {active ? 'DRIVE' : 'TT'}
            </text>
          </g>
        );
      }

      case 'rf-receiver': {
        const on = component.controlValue > 0;
        return (
          <g
            onDoubleClick={(e) => {
              e.stopPropagation();
              onToggleButton?.(component.instanceId);
            }}
          >
            {[22, 59, 96].map((px) => (
              <line key={px} x1={px} y1={60} x2={px} y2={78} stroke="#94A3B8" strokeWidth={2.4} />
            ))}
            <rect x={10} y={12} width={98} height={50} rx={5} fill="#0F766E" stroke="#115E59" strokeWidth={1.6} />
            <rect x={18} y={18} width={34} height={22} rx={2} fill="#CBD5E1" stroke="#475569" />
            <text x={78} y={32} textAnchor="middle" fill={on ? '#6EE7B7' : '#CBD5E1'} fontSize={8} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
              {on ? 'RC ON' : 'RC OFF'}
            </text>
            <text x={59} y={53} textAnchor="middle" fill="#CCFBF1" fontSize={7.2} fontFamily="IBM Plex Mono, monospace">
              HC-05 / 2.4G RX
            </text>
          </g>
        );
      }

      case 'joystick': {
        const shiftX = ((component.controlValue - 50) / 50) * 10;
        return (
          <g>
            {[20, 52, 84].map((px) => (
              <line key={px} x1={px} y1={64} x2={px} y2={84} stroke="#94A3B8" strokeWidth={2.4} />
            ))}
            <rect x={14} y={10} width={76} height={56} rx={6} fill="#1E293B" stroke="#475569" strokeWidth={1.6} />
            <circle cx={52} cy={38} r={20} fill="#0F172A" stroke="#64748B" />
            <circle cx={52 + shiftX} cy={38} r={12} fill="#334155" stroke="#94A3B8" strokeWidth={1.8} />
            <circle cx={52 + shiftX} cy={38} r={5} fill="#0EA5E9" />
          </g>
        );
      }

      case 'pir-sensor': {
        const hit = component.controlValue > 0;
        return (
          <g>
            {[22, 53, 84].map((px) => (
              <line key={px} x1={px} y1={62} x2={px} y2={80} stroke="#94A3B8" strokeWidth={2.4} />
            ))}
            <rect x={12} y={10} width={82} height={54} rx={6} fill="#15803D" stroke="#166534" strokeWidth={1.6} />
            <circle cx={53} cy={37} r={20} fill="#F8FAFC" stroke={hit ? '#F59E0B' : '#CBD5E1'} strokeWidth={2} />
            <circle cx={53} cy={37} r={12} fill="none" stroke="#94A3B8" strokeDasharray="3 2" />
            <text x={53} y={40} textAnchor="middle" fill={hit ? '#D97706' : '#475569'} fontSize={7.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
              {hit ? 'PIR!' : 'IDLE'}
            </text>
          </g>
        );
      }

      case 'gas-sensor': {
        const alarm = component.controlValue >= 400;
        return (
          <g>
            {[22, 52, 82].map((px) => (
              <line key={px} x1={px} y1={62} x2={px} y2={80} stroke="#94A3B8" strokeWidth={2.4} />
            ))}
            <rect x={12} y={10} width={80} height={54} rx={6} fill="#1E3A8A" stroke="#1E40AF" strokeWidth={1.6} />
            <circle cx={52} cy={36} r={18} fill="#CBD5E1" stroke={alarm ? '#EF4444' : '#64748B'} strokeWidth={2} />
            <text x={52} y={39} textAnchor="middle" fill={alarm ? '#DC2626' : '#0F172A'} fontSize={7.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
              {component.controlValue}
            </text>
          </g>
        );
      }

      case 'ir-sensor': {
        const det = component.controlValue > 0;
        return (
          <g>
            {[22, 52, 82].map((px) => (
              <line key={px} x1={px} y1={58} x2={px} y2={76} stroke="#94A3B8" strokeWidth={2.4} />
            ))}
            <rect x={12} y={12} width={80} height={48} rx={5} fill="#1E293B" stroke="#475569" strokeWidth={1.6} />
            <circle cx={34} cy={28} r={7} fill="#E2E8F0" stroke="#64748B" />
            <circle cx={70} cy={28} r={7} fill="#0F172A" stroke="#64748B" />
            <text x={52} y={50} textAnchor="middle" fill={det ? '#34D399' : '#94A3B8'} fontSize={7.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
              {det ? 'IR HIT' : 'IR CLR'}
            </text>
          </g>
        );
      }

      case 'soil-sensor': {
        const dry = component.controlValue < 40;
        return (
          <g>
            {[22, 51, 80].map((px) => (
              <line key={px} x1={px} y1={62} x2={px} y2={82} stroke="#94A3B8" strokeWidth={2.4} />
            ))}
            <rect x={16} y={10} width={70} height={54} rx={5} fill="#78350F" stroke="#92400E" strokeWidth={1.6} />
            <rect x={28} y={16} width={12} height={32} rx={2} fill="#F59E0B" />
            <rect x={62} y={16} width={12} height={32} rx={2} fill="#F59E0B" />
            <text x={51} y={58} textAnchor="middle" fill={dry ? '#FDE047' : '#6EE7B7'} fontSize={7.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
              {component.controlValue}% {dry ? 'DRY' : 'WET'}
            </text>
          </g>
        );
      }

      case 'lcd-16x2': {
        return (
          <g>
            <rect x={4} y={6} width={144} height={66} rx={6} fill="#166534" stroke="#14532D" strokeWidth={1.8} />
            <rect
              x={12}
              y={14}
              width={128}
              height={46}
              rx={3}
              fill={active ? '#A3E635' : '#4D7C0F'}
              stroke="#1A2E05"
              strokeWidth={1.4}
            />
            <text
              x={76}
              y={33}
              textAnchor="middle"
              fill={active ? '#0F172A' : '#ECFCCB'}
              fontSize={10.5}
              fontFamily="IBM Plex Mono, monospace"
              fontWeight={700}
            >
              {active ? (simState?.displayText ?? 'CIRCUITCRAFT') : '16x2 LCD'}
            </text>
            <text
              x={76}
              y={49}
              textAnchor="middle"
              fill={active ? '#1E293B' : '#BEF264'}
              fontSize={8}
              fontFamily="IBM Plex Mono, monospace"
            >
              {active ? 'I2C LIVE OK' : 'CONNECT I2C'}
            </text>
            {[22, 58, 94, 130].map((px) => (
              <line key={px} x1={px} y1={72} x2={px} y2={84} stroke="#94A3B8" strokeWidth={2.4} />
            ))}
          </g>
        );
      }

      case 'seven-segment': {
        const digit = active ? (simState?.displayText ?? String(component.controlValue)) : '-';
        return (
          <g>
            <rect x={14} y={6} width={60} height={70} rx={6} fill="#1E293B" stroke="#0F172A" strokeWidth={1.8} />
            <rect x={21} y={13} width={46} height={56} rx={3} fill="#090D16" stroke="#334155" strokeWidth={1.1} />
            <text
              x={44}
              y={53}
              textAnchor="middle"
              fill={active ? '#EF4444' : '#334155'}
              fontSize={34}
              fontFamily="IBM Plex Mono, monospace"
              fontWeight={700}
            >
              {digit}
            </text>
            <circle cx={60} cy={61} r={2.5} fill={active ? '#EF4444' : '#334155'} />
            <line x1={24} y1={76} x2={24} y2={88} stroke="#94A3B8" strokeWidth={2.4} />
            <line x1={64} y1={76} x2={64} y2={88} stroke="#94A3B8" strokeWidth={2.4} />
          </g>
        );
      }

      case 'ir-remote': {
        return (
          <g>
            <rect x={10} y={10} width={88} height={56} rx={6} fill="#0F172A" stroke="#334155" strokeWidth={1.6} />
            <circle cx={34} cy={38} r={14} fill="#1E293B" stroke={active ? '#EF4444' : '#475569'} strokeWidth={1.8} />
            <circle cx={34} cy={38} r={6} fill={active ? '#EF4444' : '#020617'} />
            <text
              x={72}
              y={34}
              textAnchor="middle"
              fill="#F8FAFC"
              fontSize={8.5}
              fontFamily="IBM Plex Mono, monospace"
              fontWeight={700}
            >
              IR RX
            </text>
            <text
              x={72}
              y={48}
              textAnchor="middle"
              fill={active ? '#34D399' : '#94A3B8'}
              fontSize={7.5}
              fontFamily="IBM Plex Mono, monospace"
            >
              {active ? 'SIGNAL' : '38kHz'}
            </text>
            {[22, 54, 86].map((px) => (
              <line key={px} x1={px} y1={66} x2={px} y2={80} stroke="#94A3B8" strokeWidth={2.4} />
            ))}
          </g>
        );
      }

      case 'ac-bulb': {
        return (
          <g>
            {active && (
              <circle cx={47} cy={34} r={34} fill="rgba(250, 204, 21, 0.28)" />
            )}
            <circle
              cx={47}
              cy={34}
              r={24}
              fill={active ? '#FEF08A' : '#E2E8F0'}
              stroke={active ? '#CA8A04' : '#64748B'}
              strokeWidth={2}
            />
            <path
              d="M 38 38 Q 47 22 56 38"
              fill="none"
              stroke={active ? '#EA580C' : '#64748B'}
              strokeWidth={2.2}
              strokeLinecap="round"
            />
            <rect x={36} y={56} width={22} height={15} rx={3} fill="#94A3B8" stroke="#475569" strokeWidth={1.4} />
            <line x1={28} y1={71} x2={28} y2={90} stroke="#DC2626" strokeWidth={2.5} />
            <line x1={66} y1={71} x2={66} y2={90} stroke="#1E293B" strokeWidth={2.5} />
          </g>
        );
      }

      case 'breadboard-rail': {
        return (
          <g>
            <rect
              x={6}
              y={10}
              width={124}
              height={42}
              rx={6}
              fill="#F8FAFC"
              stroke={active ? '#0284C7' : '#64748B'}
              strokeWidth={1.8}
            />
            <line
              x1={16}
              y1={20}
              x2={120}
              y2={20}
              stroke={simState?.displayText === '+V BUS' ? '#EF4444' : '#0284C7'}
              strokeWidth={2.6}
              strokeLinecap="round"
            />
            <text
              x={68}
              y={38}
              textAnchor="middle"
              fill="#334155"
              fontSize={8.5}
              fontFamily="IBM Plex Mono, monospace"
              fontWeight={700}
            >
              {simState?.displayText ?? '5-PIN BUS STRIP'}
            </text>
          </g>
        );
      }

      default:
        return (
          <rect
            x={8}
            y={8}
            width={spec.width - 16}
            height={spec.height - 24}
            rx={6}
            fill="#1E293B"
            stroke="#475569"
          />
        );
    }
  };

  return (
    <g
      data-testid={`component-${component.instanceId}`}
      data-rotation={rotation}
      transform={`translate(${component.x}, ${component.y})`}
      className="select-none"
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => {
        onSelectComponent(component.instanceId);
        onStartDrag(component.instanceId, e);
      }}
    >
      {/* Rotated selection frame, component body, and interactive pin pads */}
      <g transform={rotateTransform}>
        {/* Subtle selection frame */}
        {isSelected && (
          <rect
            x={-4}
            y={-4}
            width={spec.width + 8}
            height={spec.height + 8}
            rx={10}
            fill="rgba(56, 189, 248, 0.08)"
            stroke="#38BDF8"
            strokeWidth={1.6}
            strokeDasharray="4 3"
          />
        )}

        {/* Body graphic */}
        <g className="cursor-grab active:cursor-grabbing">{renderBody()}</g>

        {/* Interactive Pin Pads */}
        {spec.pins.map((pin) => {
          const isPinSelected =
            selectedPin?.nodeId === component.instanceId && selectedPin.pinId === pin.id;
          const isHighlighted = highlightedPinIds.includes(pin.id);

          return (
            <g
              key={pin.id}
              transform={`translate(${pin.x}, ${pin.y})`}
              className="cursor-pointer"
              role="button"
              tabIndex={0}
              aria-label={`${component.label} pin ${pin.label}`}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onPinClick({ nodeId: component.instanceId, pinId: pin.id });
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onPinClick({ nodeId: component.instanceId, pinId: pin.id });
                }
              }}
              onMouseEnter={() =>
                onPinHover(`${component.label} · ${pin.label}${pin.description ? ` — ${pin.description}` : ''}`)
              }
              onMouseLeave={() => onPinHover(null)}
            >
              {isHighlighted && (
                <circle
                  cx={0}
                  cy={0}
                  r={11.5}
                  fill="none"
                  stroke="#38BDF8"
                  strokeWidth={2.5}
                  className="pin-guide-ring"
                />
              )}
              {isPinSelected && (
                <circle cx={0} cy={0} r={10.5} fill="rgba(56, 189, 248, 0.25)" stroke="#38BDF8" strokeWidth={2} />
              )}
              <circle
                cx={0}
                cy={0}
                r={5.8}
                fill={isPinSelected ? '#1E56C5' : '#D97706'}
                stroke="var(--cc-svg-pad-stroke)"
                strokeWidth={1.4}
              />
              <text
                x={0}
                y={-9}
                transform={rotation !== 0 ? `rotate(${-rotation})` : undefined}
                textAnchor="middle"
                fill="var(--cc-svg-pin-fill)"
                stroke="var(--cc-svg-pin-stroke)"
                strokeWidth={3.2}
                strokeLinejoin="round"
                paintOrder="stroke"
                fontSize={8.5}
                fontFamily="IBM Plex Mono, monospace"
                fontWeight={600}
              >
                {pin.label}
              </text>
            </g>
          );
        })}
      </g>

      {/* Upright component label placed cleanly below rotated body and pins (when not rendered in top overlay) */}
      {!hideLabel && (
        <text
          x={cx}
          y={labelY}
          textAnchor="middle"
          fill="var(--cc-svg-label-fill)"
          stroke="var(--cc-svg-label-stroke)"
          strokeWidth={3.5}
          strokeLinejoin="round"
          paintOrder="stroke"
          fontSize={10}
          fontFamily="Plus Jakarta Sans, sans-serif"
          fontWeight={600}
        >
          {component.label}
        </text>
      )}
    </g>
  );
});
SvgComponentGraphic.displayName = 'SvgComponentGraphic';
