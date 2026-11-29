import React, { useCallback, useMemo } from 'react';
import {
  assignRailSockets,
  type BreadboardPowerRailsReport,
  type PowerRailKind,
  type RailConnectionNode,
} from '../engine/powerRailsAnalyzer';
import type { PinPoint } from '../engine/workbenchScheduler';

export type RailFocusMode = 'both' | '5v' | 'gnd';

interface BreadboardPowerRailsSvgLayerProps {
  boardWidth: number;
  boardX: number;
  report: BreadboardPowerRailsReport;
  pinPositionMap: ReadonlyMap<string, PinPoint>;
  focusMode: RailFocusMode;
  onSelectComponent: (instanceId: string | null) => void;
  onHoverInfo: (info: string | null) => void;
}

const RAIL_TOP_Y = 386;
const RAIL_HEIGHT = 76;
const V5_BUS_Y = 407;
const GND_BUS_Y = 441;
const RAIL_END_X = 842;

/** Builds 20 realistic breadboard tie-point socket X coordinates in 4 groups of 5 holes. */
function buildBreadboardSocketXs(startX: number, endX: number): number[] {
  const usableLeft = startX + 54;
  const usableRight = endX - 18;
  const totalSpan = Math.max(200, usableRight - usableLeft);
  // 4 groups of 5 sockets with slightly wider group gaps like a physical breadboard
  const groupCount = 4;
  const holesPerGroup = 5;
  const groupGapUnits = 1.65;
  const totalUnits = groupCount * (holesPerGroup - 1) + (groupCount - 1) * groupGapUnits;
  const step = totalSpan / totalUnits;

  const xs: number[] = [];
  let cursor = usableLeft;
  for (let g = 0; g < groupCount; g += 1) {
    for (let h = 0; h < holesPerGroup; h += 1) {
      xs.push(Number(cursor.toFixed(1)));
      if (h < holesPerGroup - 1) cursor += step;
    }
    cursor += step * groupGapUnits;
  }
  return xs;
}

function buildSteppedTracePath(
  socketX: number,
  socketY: number,
  pinX: number,
  pinY: number,
  laneY: number,
): string {
  // Smooth, readable right-angle PCB/breadboard tap trace with clean chamfered corner
  if (Math.abs(socketX - pinX) < 3) {
    return `M ${socketX} ${socketY} L ${pinX} ${pinY}`;
  }
  return `M ${socketX} ${socketY} L ${socketX} ${laneY} L ${pinX} ${laneY} L ${pinX} ${pinY}`;
}

interface SocketTapProps {
  node: RailConnectionNode;
  socketX: number;
  socketY: number;
  pinPt: PinPoint;
  laneY: number;
  isEnergized: boolean;
  isShorted: boolean;
  dimmed: boolean;
  onSelectComponent: (instanceId: string | null) => void;
  onHoverInfo: (info: string | null) => void;
}

const RailSocketTap: React.FC<SocketTapProps> = React.memo(
  ({
    node,
    socketX,
    socketY,
    pinPt,
    laneY,
    isEnergized,
    isShorted,
    dimmed,
    onSelectComponent,
    onHoverInfo,
  }) => {
    const is5V = node.rail === '5v';
    const strokeColor = isShorted ? '#F59E0B' : is5V ? '#DC2626' : '#2563EB';
    const ringFill = isShorted ? '#FEF3C7' : is5V ? '#FEE2E2' : '#DBEAFE';

    const handleClick = useCallback(
      (e: React.MouseEvent<SVGGElement>) => {
        e.stopPropagation();
        onSelectComponent(node.instanceId);
      },
      [node.instanceId, onSelectComponent],
    );

    const handleMouseEnter = useCallback(() => {
      const railName = is5V ? `+${node.voltageLabel} Power Rail` : 'GND (0V) Ground Rail';
      const status = isShorted ? 'SHORT CIRCUIT' : isEnergized ? 'LIVE' : 'STANDBY';
      onHoverInfo(`${railName} (${status}) -> ${node.componentLabel} · ${node.pinLabel}`);
    }, [is5V, isEnergized, isShorted, node.componentLabel, node.pinLabel, node.voltageLabel, onHoverInfo]);

    const handleMouseLeave = useCallback(() => {
      onHoverInfo(null);
    }, [onHoverInfo]);

    const pathD = buildSteppedTracePath(socketX, socketY, pinPt.x, pinPt.y, laneY);
    const traceOpacity = dimmed ? 0.14 : isEnergized || isShorted ? 0.82 : 0.48;

    return (
      <g
        data-testid={`rail-trace-${node.rail}-${node.instanceId}`}
        className="cursor-pointer"
        onClick={handleClick}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        {/* Soft highlight halo behind the connectivity guide trace */}
        <path
          d={pathD}
          fill="none"
          stroke={strokeColor}
          strokeWidth={isEnergized ? 3.8 : 2.4}
          strokeOpacity={dimmed ? 0.04 : 0.14}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Crisp breadboard-to-pin connectivity guide line */}
        <path
          d={pathD}
          fill="none"
          stroke={strokeColor}
          strokeWidth={1.65}
          strokeOpacity={traceOpacity}
          strokeDasharray={isEnergized ? '5 4' : '3 3'}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={isEnergized && !dimmed ? 'wire-flow-active' : undefined}
        />

        {/* Component Pin Rail Halo Ring (explicitly flags which component pin is on +5V or GND) */}
        <circle
          cx={pinPt.x}
          cy={pinPt.y}
          r={8.2}
          fill={ringFill}
          fillOpacity={dimmed ? 0.08 : 0.25}
          stroke={strokeColor}
          strokeWidth={1.5}
          strokeOpacity={dimmed ? 0.2 : 0.92}
        />

        {/* Lit breadboard tie-point plug socket */}
        <g transform={`translate(${socketX}, ${socketY})`} opacity={dimmed ? 0.3 : 1}>
          <rect
            x={-5.2}
            y={-5.2}
            width={10.4}
            height={10.4}
            rx={2.2}
            fill={strokeColor}
            stroke="#FFFFFF"
            strokeWidth={1}
          />
          <circle cx={0} cy={0} r={2.2} fill="#FEF08A" />
        </g>
      </g>
    );
  },
);
RailSocketTap.displayName = 'RailSocketTap';

/**
 * Memoized SVG Breadboard Power Rails Visualization.
 * Renders a realistic solderless breadboard +5V / GND dual power rail strip along the
 * bottom of the workbench with explicit board feed traces and socket-to-component pin
 * connectivity lines.
 */
export const BreadboardPowerRailsSvgLayer: React.FC<BreadboardPowerRailsSvgLayerProps> = React.memo(
  ({ boardWidth, boardX, report, pinPositionMap, focusMode, onSelectComponent, onHoverInfo }) => {
    const railStartX = Math.max(308, boardX + boardWidth + 16);
    const railWidth = Math.max(260, RAIL_END_X - railStartX);

    const socketXs = useMemo(
      () => buildBreadboardSocketXs(railStartX, RAIL_END_X),
      [railStartX],
    );

    const v5Dimmed = focusMode === 'gnd';
    const gndDimmed = focusMode === '5v';

    // Map connected component pins to closest non-colliding breadboard sockets
    const v5Taps = useMemo(() => {
      const resolved = report.v5Rail.connectedNodes
        .map((node) => ({ node, pt: pinPositionMap.get(node.pinKey) }))
        .filter((item): item is { node: RailConnectionNode; pt: PinPoint } => Boolean(item.pt));
      const socketIndices = assignRailSockets(
        resolved.map((r) => r.pt.x),
        socketXs,
      );
      return resolved.map((item, idx) => ({
        ...item,
        socketIdx: socketIndices[idx],
        socketX: socketXs[socketIndices[idx]] ?? socketXs[0],
      }));
    }, [report.v5Rail.connectedNodes, pinPositionMap, socketXs]);

    const gndTaps = useMemo(() => {
      const resolved = report.gndRail.connectedNodes
        .map((node) => ({ node, pt: pinPositionMap.get(node.pinKey) }))
        .filter((item): item is { node: RailConnectionNode; pt: PinPoint } => Boolean(item.pt));
      const socketIndices = assignRailSockets(
        resolved.map((r) => r.pt.x),
        socketXs,
      );
      return resolved.map((item, idx) => ({
        ...item,
        socketIdx: socketIndices[idx],
        socketX: socketXs[socketIndices[idx]] ?? socketXs[0],
      }));
    }, [report.gndRail.connectedNodes, pinPositionMap, socketXs]);

    const v5BoardFeedPts = useMemo(
      () =>
        report.v5Rail.sourceBoardPinIds
          .map((id) => pinPositionMap.get(`board:${id}`))
          .filter((pt): pt is PinPoint => Boolean(pt)),
      [report.v5Rail.sourceBoardPinIds, pinPositionMap],
    );

    const gndBoardFeedPts = useMemo(
      () =>
        report.gndRail.sourceBoardPinIds
          .map((id) => pinPositionMap.get(`board:${id}`))
          .filter((pt): pt is PinPoint => Boolean(pt)),
      [report.gndRail.sourceBoardPinIds, pinPositionMap],
    );

    const v5SocketSet = useMemo(() => new Set(v5Taps.map((t) => t.socketIdx)), [v5Taps]);
    const gndSocketSet = useMemo(() => new Set(gndTaps.map((t) => t.socketIdx)), [gndTaps]);

    const v5Color = report.v5Rail.isShorted ? '#F59E0B' : '#DC2626';
    const gndColor = report.gndRail.isShorted ? '#F59E0B' : '#2563EB';
    const busLineStartX = railStartX + 46;
    const busLineEndX = RAIL_END_X - 12;

    return (
      <g data-testid="breadboard-power-rails">
        {/* Board -> Breadboard Rail Feed Lines (explicitly ties microcontroller 5V/GND to rails) */}
        <g className="pointer-events-none">
          {v5BoardFeedPts.map((pt, idx) => {
            const isRightHeader = pt.x >= boardX + boardWidth / 2;
            const d = isRightHeader
              ? `M ${pt.x} ${pt.y} L ${railStartX - 10} ${pt.y} L ${railStartX - 10} ${V5_BUS_Y} L ${railStartX + 4} ${V5_BUS_Y}`
              : `M ${pt.x} ${pt.y} L ${boardX - 10} ${pt.y} L ${boardX - 10} ${V5_BUS_Y - 12} L ${railStartX - 14} ${V5_BUS_Y - 12} L ${railStartX - 14} ${V5_BUS_Y} L ${railStartX + 4} ${V5_BUS_Y}`;
            const active = report.v5Rail.wiredBoardPinIds.length > 0;
            return (
              <path
                key={`v5-feed-${idx}`}
                d={d}
                fill="none"
                stroke={v5Color}
                strokeWidth={active ? 1.8 : 1.2}
                strokeOpacity={v5Dimmed ? 0.12 : active ? 0.72 : 0.28}
                strokeDasharray={report.v5Rail.isEnergized && active ? '5 4' : '3 4'}
                strokeLinecap="round"
                strokeLinejoin="round"
                className={report.v5Rail.isEnergized && active && !v5Dimmed ? 'wire-flow-active' : undefined}
              />
            );
          })}

          {gndBoardFeedPts.map((pt, idx) => {
            const isRightHeader = pt.x >= boardX + boardWidth / 2;
            const d = isRightHeader
              ? `M ${pt.x} ${pt.y} L ${railStartX - 6} ${pt.y} L ${railStartX - 6} ${GND_BUS_Y} L ${railStartX + 4} ${GND_BUS_Y}`
              : `M ${pt.x} ${pt.y} L ${boardX - 16} ${pt.y} L ${boardX - 16} ${GND_BUS_Y} L ${railStartX + 4} ${GND_BUS_Y}`;
            const active = report.gndRail.wiredBoardPinIds.length > 0;
            return (
              <path
                key={`gnd-feed-${idx}`}
                d={d}
                fill="none"
                stroke={gndColor}
                strokeWidth={active ? 1.8 : 1.2}
                strokeOpacity={gndDimmed ? 0.12 : active ? 0.72 : 0.28}
                strokeDasharray={report.gndRail.isEnergized && active ? '5 4' : '3 4'}
                strokeLinecap="round"
                strokeLinejoin="round"
                className={report.gndRail.isEnergized && active && !gndDimmed ? 'wire-flow-active' : undefined}
              />
            );
          })}
        </g>

        {/* Solderless Breadboard Power Rail Housing */}
        <g>
          {/* Subtle grounded shadow */}
          <rect
            x={railStartX}
            y={RAIL_TOP_Y + 2}
            width={railWidth}
            height={RAIL_HEIGHT}
            rx={8}
            fill="rgba(15, 23, 42, 0.12)"
          />
          {/* Molded ABS breadboard power rail body */}
          <rect
            x={railStartX}
            y={RAIL_TOP_Y}
            width={railWidth}
            height={RAIL_HEIGHT}
            rx={8}
            fill="var(--cc-rail-bg)"
            stroke="var(--cc-rail-border)"
            strokeWidth={1.3}
          />
          {/* Center plastic divider groove between +5V and GND buses */}
          <line
            x1={railStartX + 8}
            y1={RAIL_TOP_Y + RAIL_HEIGHT / 2}
            x2={RAIL_END_X - 8}
            y2={RAIL_TOP_Y + RAIL_HEIGHT / 2}
            stroke="var(--cc-rail-border)"
            strokeWidth={1}
            strokeDasharray="4 3"
          />

          {/* +5V Rail Silkscreen Stripe & Polarity Label */}
          <g opacity={v5Dimmed ? 0.35 : 1}>
            <rect
              x={railStartX + 6}
              y={V5_BUS_Y - 12}
              width={36}
              height={24}
              rx={5}
              fill={report.v5Rail.isShorted ? '#F59E0B' : '#DC2626'}
              fillOpacity={report.v5Rail.isEnergized ? 0.18 : 0.1}
              stroke={v5Color}
              strokeWidth={1}
            />
            <text
              x={railStartX + 24}
              y={V5_BUS_Y - 1}
              textAnchor="middle"
              fill={v5Color}
              fontSize={9.5}
              fontFamily="IBM Plex Mono, monospace"
              fontWeight={700}
            >
              {report.v5Rail.label}
            </text>
            <text
              x={railStartX + 24}
              y={V5_BUS_Y + 9}
              textAnchor="middle"
              fill={v5Color}
              fontSize={7.2}
              fontFamily="IBM Plex Mono, monospace"
              fontWeight={600}
              opacity={0.85}
            >
              {report.v5Rail.isShorted ? 'SHORT' : report.v5Rail.isEnergized ? 'LIVE' : 'BUS'}
            </text>

            {/* Continuous crimson breadboard rail trace above holes */}
            <line
              x1={busLineStartX}
              y1={V5_BUS_Y - 9}
              x2={busLineEndX}
              y2={V5_BUS_Y - 9}
              stroke={v5Color}
              strokeWidth={report.v5Rail.isEnergized ? 2.4 : 1.7}
              strokeLinecap="round"
            />
            {report.v5Rail.isEnergized && !report.v5Rail.isShorted && (
              <line
                x1={busLineStartX}
                y1={V5_BUS_Y - 9}
                x2={busLineEndX}
                y2={V5_BUS_Y - 9}
                stroke="#FCA5A5"
                strokeWidth={1.3}
                strokeLinecap="round"
                className="wire-flow-active"
              />
            )}

            {/* 20 Metallic Breadboard Tie-Point Sockets (+5V) */}
            {socketXs.map((sx, i) => (
              <rect
                key={`v5-hole-${i}`}
                x={sx - 3.6}
                y={V5_BUS_Y - 3.6}
                width={7.2}
                height={7.2}
                rx={1.5}
                fill={v5SocketSet.has(i) ? v5Color : 'var(--cc-rail-hole)'}
                stroke={v5SocketSet.has(i) ? '#FFFFFF' : 'var(--cc-rail-hole-stroke)'}
                strokeWidth={0.85}
              />
            ))}
          </g>

          {/* GND (0V) Rail Silkscreen Stripe & Polarity Label */}
          <g opacity={gndDimmed ? 0.35 : 1}>
            <rect
              x={railStartX + 6}
              y={GND_BUS_Y - 12}
              width={36}
              height={24}
              rx={5}
              fill={report.gndRail.isShorted ? '#F59E0B' : '#2563EB'}
              fillOpacity={report.gndRail.isEnergized ? 0.16 : 0.09}
              stroke={gndColor}
              strokeWidth={1}
            />
            <text
              x={railStartX + 24}
              y={GND_BUS_Y - 1}
              textAnchor="middle"
              fill={gndColor}
              fontSize={9.2}
              fontFamily="IBM Plex Mono, monospace"
              fontWeight={700}
            >
              GND
            </text>
            <text
              x={railStartX + 24}
              y={GND_BUS_Y + 9}
              textAnchor="middle"
              fill={gndColor}
              fontSize={7.2}
              fontFamily="IBM Plex Mono, monospace"
              fontWeight={600}
              opacity={0.85}
            >
              {report.gndRail.isShorted ? 'SHORT' : '0V −'}
            </text>

            {/* Continuous cobalt breadboard ground rail trace below holes */}
            <line
              x1={busLineStartX}
              y1={GND_BUS_Y + 9}
              x2={busLineEndX}
              y2={GND_BUS_Y + 9}
              stroke={gndColor}
              strokeWidth={report.gndRail.isEnergized ? 2.4 : 1.7}
              strokeLinecap="round"
            />
            {report.gndRail.isEnergized && !report.gndRail.isShorted && (
              <line
                x1={busLineStartX}
                y1={GND_BUS_Y + 9}
                x2={busLineEndX}
                y2={GND_BUS_Y + 9}
                stroke="#93C5FD"
                strokeWidth={1.3}
                strokeLinecap="round"
                className="wire-flow-active"
              />
            )}

            {/* 20 Metallic Breadboard Tie-Point Sockets (GND) */}
            {socketXs.map((sx, i) => (
              <rect
                key={`gnd-hole-${i}`}
                x={sx - 3.6}
                y={GND_BUS_Y - 3.6}
                width={7.2}
                height={7.2}
                rx={1.5}
                fill={gndSocketSet.has(i) ? gndColor : 'var(--cc-rail-hole)'}
                stroke={gndSocketSet.has(i) ? '#FFFFFF' : 'var(--cc-rail-hole-stroke)'}
                strokeWidth={0.85}
              />
            ))}
          </g>
        </g>

        {/* Component Pin Connectivity Traces (5V Rail -> Connected Component Pins) */}
        {v5Taps.map((tap, idx) => (
          <RailSocketTap
            key={`v5-tap-${tap.node.pinKey}`}
            node={tap.node}
            socketX={tap.socketX}
            socketY={V5_BUS_Y}
            pinPt={tap.pt}
            laneY={RAIL_TOP_Y - 10 - (idx % 3) * 6}
            isEnergized={report.v5Rail.isEnergized}
            isShorted={report.v5Rail.isShorted}
            dimmed={v5Dimmed}
            onSelectComponent={onSelectComponent}
            onHoverInfo={onHoverInfo}
          />
        ))}

        {/* Component Pin Connectivity Traces (GND Rail -> Connected Component Pins) */}
        {gndTaps.map((tap, idx) => (
          <RailSocketTap
            key={`gnd-tap-${tap.node.pinKey}`}
            node={tap.node}
            socketX={tap.socketX}
            socketY={GND_BUS_Y}
            pinPt={tap.pt}
            laneY={RAIL_TOP_Y - 14 - ((idx + 1) % 3) * 6}
            isEnergized={report.gndRail.isEnergized}
            isShorted={report.gndRail.isShorted}
            dimmed={gndDimmed}
            onSelectComponent={onSelectComponent}
            onHoverInfo={onHoverInfo}
          />
        ))}
      </g>
    );
  },
);
BreadboardPowerRailsSvgLayer.displayName = 'BreadboardPowerRailsSvgLayer';

interface RailComponentLinkProps {
  node: RailConnectionNode;
  onSelectComponent: (instanceId: string | null) => void;
}

const RailComponentLink: React.FC<RailComponentLinkProps> = React.memo(
  ({ node, onSelectComponent }) => {
    const handleClick = useCallback(() => {
      onSelectComponent(node.instanceId);
    }, [node.instanceId, onSelectComponent]);

    return (
      <button
        type="button"
        data-testid={`power-rail-link-${node.rail}-${node.instanceId}`}
        onClick={handleClick}
        className="text-[11px] font-medium text-[#0F2143] dark:text-[#F5F2EB] hover:underline whitespace-nowrap shrink-0"
      >
        {node.componentLabel}
        <span className="ml-1 font-mono text-[10px] text-[#5B6B84] dark:text-[#8E98AA]">
          ({node.pinLabel})
        </span>
      </button>
    );
  },
);
RailComponentLink.displayName = 'RailComponentLink';

interface PowerRailsConnectivityBarProps {
  report: BreadboardPowerRailsReport;
  focusMode: RailFocusMode;
  onFocusRail: (rail: PowerRailKind) => void;
  onSelectComponent: (instanceId: string | null) => void;
}

/**
 * Slim single-row Power Rail Connectivity strip directly under the drafting SVG.
 * Explicitly lists connected components for both +5V and GND rails with interactive
 * focus filtering and one-click component selection.
 */
export const PowerRailsConnectivityBar: React.FC<PowerRailsConnectivityBarProps> = React.memo(
  ({ report, focusMode, onFocusRail, onSelectComponent }) => {
    const handleFocus5V = useCallback(() => {
      onFocusRail('5v');
    }, [onFocusRail]);

    const handleFocusGnd = useCallback(() => {
      onFocusRail('gnd');
    }, [onFocusRail]);

    const v5StatusText = report.v5Rail.isShorted
      ? 'SHORT'
      : report.v5Rail.isEnergized
        ? 'LIVE'
        : 'STANDBY';
    const gndStatusText = report.gndRail.isShorted
      ? 'SHORT'
      : report.gndRail.isEnergized
        ? '0V'
        : 'STANDBY';

    return (
      <div
        data-testid="power-rails-bar"
        className="shrink-0 border-t border-[#E6DEC9] dark:border-[#1F2430] bg-[#FAF7F1] dark:bg-[#0B0D13] px-3 py-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs"
      >
        {/* +5V Rail Group */}
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          <button
            type="button"
            data-testid="power-rail-focus-5v"
            aria-pressed={focusMode === '5v'}
            onClick={handleFocus5V}
            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md font-mono text-[10.5px] font-bold whitespace-nowrap shrink-0 border transition-colors ${
              focusMode === '5v'
                ? 'bg-[#DC2626] text-white border-[#DC2626]'
                : report.v5Rail.isShorted
                  ? 'bg-[#FEF3C7] dark:bg-[#2E210A] text-[#B45309] dark:text-[#FBBF24] border-[#F59E0B]'
                  : 'bg-[#FEF2F2] dark:bg-[#2A1215] text-[#C53045] dark:text-[#F87171] border-[#F4C4CE] dark:border-[#5C232A] hover:border-[#DC2626]'
            }`}
          >
            <span>{report.v5Rail.label}</span>
            <span className="opacity-75">·</span>
            <span>{v5StatusText}</span>
            <span className="tabular-nums opacity-85">({report.v5Rail.connectedNodes.length})</span>
          </button>

          {report.v5Rail.connectedNodes.length === 0 ? (
            <span className="text-[11px] text-[#6B7A94] dark:text-[#7E8798] whitespace-nowrap">
              No 5V load wired
            </span>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5">
              {report.v5Rail.connectedNodes.map((node, idx) => (
                <React.Fragment key={node.pinKey}>
                  {idx > 0 && (
                    <span aria-hidden="true" className="text-[#94A3B8] dark:text-[#4B5563]">
                      ·
                    </span>
                  )}
                  <RailComponentLink node={node} onSelectComponent={onSelectComponent} />
                </React.Fragment>
              ))}
            </div>
          )}
        </div>

        <span aria-hidden="true" className="hidden sm:inline-block h-3.5 w-px bg-[#DDD4C4] dark:bg-[#232833] shrink-0" />

        {/* GND Rail Group */}
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          <button
            type="button"
            data-testid="power-rail-focus-gnd"
            aria-pressed={focusMode === 'gnd'}
            onClick={handleFocusGnd}
            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md font-mono text-[10.5px] font-bold whitespace-nowrap shrink-0 border transition-colors ${
              focusMode === 'gnd'
                ? 'bg-[#2563EB] text-white border-[#2563EB]'
                : report.gndRail.isShorted
                  ? 'bg-[#FEF3C7] dark:bg-[#2E210A] text-[#B45309] dark:text-[#FBBF24] border-[#F59E0B]'
                  : 'bg-[#EFF6FF] dark:bg-[#111E36] text-[#1D4ED8] dark:text-[#60A5FA] border-[#BFDBFE] dark:border-[#243B64] hover:border-[#2563EB]'
            }`}
          >
            <span>GND</span>
            <span className="opacity-75">·</span>
            <span>{gndStatusText}</span>
            <span className="tabular-nums opacity-85">({report.gndRail.connectedNodes.length})</span>
          </button>

          {report.gndRail.connectedNodes.length === 0 ? (
            <span className="text-[11px] text-[#6B7A94] dark:text-[#7E8798] whitespace-nowrap">
              No GND return wired
            </span>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5">
              {report.gndRail.connectedNodes.map((node, idx) => (
                <React.Fragment key={node.pinKey}>
                  {idx > 0 && (
                    <span aria-hidden="true" className="text-[#94A3B8] dark:text-[#4B5563]">
                      ·
                    </span>
                  )}
                  <RailComponentLink node={node} onSelectComponent={onSelectComponent} />
                </React.Fragment>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  },
);
PowerRailsConnectivityBar.displayName = 'PowerRailsConnectivityBar';
