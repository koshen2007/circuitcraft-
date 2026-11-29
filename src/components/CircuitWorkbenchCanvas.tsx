import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Hand, Maximize, RotateCcw, RotateCw, Zap } from 'lucide-react';
import { getComponentSpec } from '../data/components';
import { getRotatedLabelY, normalizeRotation } from '../engine/componentTransform';
import {
  analyzeBreadboardPowerRails,
  type PowerRailKind,
} from '../engine/powerRailsAnalyzer';
import {
  arePinListsEqual,
  buildWirePath,
  computePinPositionMap,
  computeRenderedWires,
  EMPTY_STRING_ARRAY,
} from '../engine/workbenchScheduler';
import type {
  AssemblyStep,
  BoardSpec,
  PinRef,
  PlacedComponent,
  SimulationResult,
  Wire,
  WireStyle,
} from '../types/hardware';
import {
  BreadboardPowerRailsSvgLayer,
  PowerRailsConnectivityBar,
  type RailFocusMode,
} from './BreadboardPowerRailsLayer';
import { SvgBoardGraphic } from './SvgBoardGraphic';
import { SvgComponentGraphic } from './SvgComponentGraphic';

interface CircuitWorkbenchCanvasProps {
  board: BoardSpec;
  components: PlacedComponent[];
  wires: Wire[];
  simulation: SimulationResult;
  activeGpioPins: string[];
  selectedComponentId: string | null;
  pendingPin: PinRef | null;
  activeStep?: AssemblyStep | null;
  wireStyle: WireStyle;
  zoom: number;
  onZoomChange: (nextZoom: number) => void;
  isExpanded: boolean;
  wiringIdleHint: string;
  wiringActiveHint: string;
  cancelLabel: string;
  onPinClick: (ref: PinRef) => void;
  onCancelWiring: () => void;
  onDeleteWire: (wireId: string) => void;
  onSelectComponent: (instanceId: string | null) => void;
  onMoveComponent: (instanceId: string, x: number, y: number) => void;
  onRotateComponent: (instanceId: string, deltaDeg?: number) => void;
  onToggleButton: (instanceId: string) => void;
}

interface MemoizedWireItemProps {
  wire: Wire;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  pathD: string;
  isEnergized: boolean;
  onDeleteWire: (wireId: string) => void;
  onHoverWire: (info: string | null) => void;
}

const MemoizedWireItem: React.FC<MemoizedWireItemProps> = React.memo(
  ({ wire, x1, y1, x2, y2, pathD, isEnergized, onDeleteWire, onHoverWire }) => {
    const handleClick = useCallback(
      (e: React.MouseEvent<SVGGElement>) => {
        e.stopPropagation();
        onDeleteWire(wire.id);
      },
      [onDeleteWire, wire.id],
    );

    const handleKeyDown = useCallback(
      (e: React.KeyboardEvent<SVGGElement>) => {
        if (e.key === 'Enter' || e.key === 'Backspace' || e.key === 'Delete') {
          e.preventDefault();
          onDeleteWire(wire.id);
        }
      },
      [onDeleteWire, wire.id],
    );

    const handleMouseEnter = useCallback(() => {
      onHoverWire(`Wire: ${wire.from.pinId} -> ${wire.to.pinId} (Click to remove)`);
    }, [onHoverWire, wire.from.pinId, wire.to.pinId]);

    const handleMouseLeave = useCallback(() => {
      onHoverWire(null);
    }, [onHoverWire]);

    return (
      <g
        className="cursor-pointer group"
        role="button"
        tabIndex={0}
        aria-label={`Remove wire from ${wire.from.pinId} to ${wire.to.pinId}`}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        {/* Generous invisible hit area for clicking to remove */}
        <path d={pathD} fill="none" stroke="transparent" strokeWidth={13} />
        {/* Soft cast workbench shadow beneath elevated jumper wire */}
        <path
          d={pathD}
          transform="translate(0, 2.2)"
          fill="none"
          stroke="rgba(15, 23, 42, 0.19)"
          strokeWidth={4.4}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="pointer-events-none"
        />
        {/* Insulated PVC jumper wire outer jacket */}
        <path
          d={pathD}
          fill="none"
          stroke={wire.color}
          strokeWidth={4}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="transition-opacity group-hover:opacity-75"
        />
        {/* Crisp top specular highlight along curved PVC insulation */}
        <path
          d={pathD}
          transform="translate(0, -0.7)"
          fill="none"
          stroke="rgba(255, 255, 255, 0.30)"
          strokeWidth={1.15}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="pointer-events-none"
        />
        {isEnergized && (
          <path
            d={pathD}
            fill="none"
            stroke="#FFFFFF"
            strokeWidth={1.7}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="wire-flow-active pointer-events-none"
          />
        )}
        {/* Realistic black DuPont square pin connector boots with gold crimp collar */}
        {[
          { x: x1, y: y1 },
          { x: x2, y: y2 },
        ].map((pt, idx) => (
          <g key={idx} transform={`translate(${pt.x}, ${pt.y})`} className="pointer-events-none">
            <rect x={-4.6} y={-4.6} width={9.2} height={9.2} rx={2.2} fill="#0F172A" stroke="#334155" strokeWidth={0.9} />
            <circle cx={0} cy={0} r={2.3} fill={wire.color} stroke="#EAB308" strokeWidth={0.9} />
          </g>
        ))}
      </g>
    );
  },
);
MemoizedWireItem.displayName = 'MemoizedWireItem';

const MemoizedComponentLabelsLayer: React.FC<{ components: PlacedComponent[] }> = React.memo(
  ({ components }) => (
    <g className="pointer-events-none">
      {components.map((comp) => {
        const spec = getComponentSpec(comp.typeId);
        const rotation = normalizeRotation(comp.rotation);
        const cx = comp.x + spec.width / 2;
        // Place ultrasonic label cleanly ABOVE its PCB because all 4 wires exit directly downward
        const placeAbove = comp.typeId === 'ultrasonic' && rotation === 0;
        const labelY = placeAbove ? comp.y - 2 : comp.y + getRotatedLabelY(spec, rotation);
        const badgeW = Math.max(58, comp.label.length * 6.2 + 14);
        return (
          <g key={`lbl-${comp.instanceId}`} transform={`translate(${cx}, ${labelY})`}>
            <rect
              x={-badgeW / 2}
              y={-11.5}
              width={badgeW}
              height={15}
              rx={4.5}
              fill="var(--cc-svg-label-stroke)"
              fillOpacity={0.92}
              stroke="rgba(148, 163, 184, 0.35)"
              strokeWidth={0.85}
            />
            <text
              x={0}
              y={-0.5}
              textAnchor="middle"
              fill="var(--cc-svg-label-fill)"
              fontSize={9.5}
              fontFamily="Plus Jakarta Sans, sans-serif"
              fontWeight={700}
            >
              {comp.label}
            </text>
          </g>
        );
      })}
    </g>
  ),
);
MemoizedComponentLabelsLayer.displayName = 'MemoizedComponentLabelsLayer';

const CANVAS_W = 860;
const CANVAS_H = 478;
const BOARD_X = 44;
const BOARD_Y = 34;
const MIN_ZOOM = 0.7;
const MAX_ZOOM = 2.4;

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function arePinRefsEqual(a: PinRef | null, b: PinRef | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return a.nodeId === b.nodeId && a.pinId === b.pinId;
}

function areCanvasPropsEqual(
  prev: Readonly<CircuitWorkbenchCanvasProps>,
  next: Readonly<CircuitWorkbenchCanvasProps>,
): boolean {
  return (
    prev.board === next.board &&
    prev.components === next.components &&
    prev.wires === next.wires &&
    prev.simulation === next.simulation &&
    arePinListsEqual(prev.activeGpioPins, next.activeGpioPins) &&
    prev.selectedComponentId === next.selectedComponentId &&
    arePinRefsEqual(prev.pendingPin, next.pendingPin) &&
    (prev.activeStep?.id ?? null) === (next.activeStep?.id ?? null) &&
    prev.wireStyle === next.wireStyle &&
    prev.zoom === next.zoom &&
    prev.isExpanded === next.isExpanded &&
    prev.wiringIdleHint === next.wiringIdleHint &&
    prev.wiringActiveHint === next.wiringActiveHint &&
    prev.cancelLabel === next.cancelLabel &&
    prev.onZoomChange === next.onZoomChange &&
    prev.onPinClick === next.onPinClick &&
    prev.onCancelWiring === next.onCancelWiring &&
    prev.onDeleteWire === next.onDeleteWire &&
    prev.onSelectComponent === next.onSelectComponent &&
    prev.onMoveComponent === next.onMoveComponent &&
    prev.onRotateComponent === next.onRotateComponent &&
    prev.onToggleButton === next.onToggleButton
  );
}

const CircuitWorkbenchCanvasInner: React.FC<CircuitWorkbenchCanvasProps> = ({
  board,
  components,
  wires,
  simulation,
  activeGpioPins,
  selectedComponentId,
  pendingPin,
  activeStep,
  wireStyle,
  zoom,
  onZoomChange,
  isExpanded,
  wiringIdleHint,
  wiringActiveHint,
  cancelLabel,
  onPinClick,
  onCancelWiring,
  onDeleteWire,
  onSelectComponent,
  onMoveComponent,
  onRotateComponent,
  onToggleButton,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const svgRectRef = useRef<DOMRect | null>(null);
  const [hoverInfo, setHoverInfo] = useState<string | null>(null);
  const [cursorPt, setCursorPt] = useState<{ x: number; y: number } | null>(null);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [panMode, setPanMode] = useState(false);
  const [gestureLock, setGestureLock] = useState(false);
  const [showPowerRails, setShowPowerRails] = useState(true);
  const [railFocusMode, setRailFocusMode] = useState<RailFocusMode>('both');

  // Active pointer tracking for 2-finger pinch zoom & smooth panning
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStartRef = useRef<{
    dist: number;
    zoom: number;
    midX: number;
    midY: number;
    panX: number;
    panY: number;
  } | null>(null);
  const panDragRef = useRef<{
    pointerId: number;
    startClientX: number;
    startClientY: number;
    startPanX: number;
    startPanY: number;
  } | null>(null);
  const compDragRef = useRef<{
    instanceId: string;
    offsetX: number;
    offsetY: number;
  } | null>(null);

  // Unified requestAnimationFrame batch queues for all continuous canvas mutations
  const pendingDragMoveRef = useRef<{ instanceId: string; x: number; y: number } | null>(null);
  const pendingCursorPtRef = useRef<{ x: number; y: number } | null>(null);
  const pendingPanRef = useRef<{ x: number; y: number } | null>(null);
  const pendingZoomRef = useRef<number | null>(null);
  const pointerRafRef = useRef<number>(0);

  // Latest-value refs so memoized child handlers keep rock-solid referential identity
  const zoomRef = useRef(zoom);
  const panRef = useRef(pan);
  const panModeRef = useRef(panMode);
  const componentsRef = useRef(components);
  const boardRef = useRef(board);
  const pendingPinRef = useRef(pendingPin);
  const selectedComponentIdRef = useRef(selectedComponentId);
  const onMoveComponentRef = useRef(onMoveComponent);
  const onZoomChangeRef = useRef(onZoomChange);

  zoomRef.current = zoom;
  panRef.current = pan;
  panModeRef.current = panMode;
  componentsRef.current = components;
  boardRef.current = board;
  pendingPinRef.current = pendingPin;
  selectedComponentIdRef.current = selectedComponentId;
  onMoveComponentRef.current = onMoveComponent;
  onZoomChangeRef.current = onZoomChange;

  // Compute zoomed & panned viewBox cleanly clamped to keep the workbench reachable
  const viewBoxW = CANVAS_W / zoom;
  const viewBoxH = CANVAS_H / zoom;
  const maxPanX = Math.max(120, Math.abs(CANVAS_W - viewBoxW) * 0.65);
  const maxPanY = Math.max(80, Math.abs(CANVAS_H - viewBoxH) * 0.65);
  const clampedPanX = clamp(pan.x, -maxPanX, maxPanX);
  const clampedPanY = clamp(pan.y, -maxPanY, maxPanY);
  const viewBoxX = (CANVAS_W - viewBoxW) / 2 - clampedPanX;
  const viewBoxY = (CANVAS_H - viewBoxH) / 2 - clampedPanY;

  const viewBoxRef = useRef({ x: viewBoxX, y: viewBoxY, w: viewBoxW, h: viewBoxH });
  viewBoxRef.current = { x: viewBoxX, y: viewBoxY, w: viewBoxW, h: viewBoxH };

  const refreshSvgRect = useCallback(() => {
    const svg = svgRef.current;
    if (svg) {
      svgRectRef.current = svg.getBoundingClientRect();
    }
  }, []);

  // Keep cached SVG bounding rect synchronized on resize/scroll without per-move reflows
  useEffect(() => {
    refreshSvgRect();
    const svg = svgRef.current;
    if (!svg) return;
    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(refreshSvgRect);
      observer.observe(svg);
    }
    window.addEventListener('resize', refreshSvgRect, { passive: true });
    window.addEventListener('scroll', refreshSvgRect, { passive: true });
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', refreshSvgRect);
      window.removeEventListener('scroll', refreshSvgRect);
    };
  }, [refreshSvgRect, isExpanded]);

  useEffect(() => {
    return () => {
      if (pointerRafRef.current) cancelAnimationFrame(pointerRafRef.current);
    };
  }, []);

  // Clear rubber-band cursor coordinate when wiring ends
  useEffect(() => {
    if (!pendingPin) {
      pendingCursorPtRef.current = null;
      setCursorPt(null);
    }
  }, [pendingPin]);

  // Reset pan cleanly when zoom resets to 1x
  useEffect(() => {
    if (Math.abs(zoom - 1) < 0.01 && (pan.x !== 0 || pan.y !== 0)) {
      setPan({ x: 0, y: 0 });
    }
  }, [zoom, pan.x, pan.y]);

  const schedulePointerFlush = useCallback(() => {
    if (pointerRafRef.current) return;
    pointerRafRef.current = requestAnimationFrame(() => {
      pointerRafRef.current = 0;

      if (pendingZoomRef.current !== null) {
        const nextZoom = pendingZoomRef.current;
        pendingZoomRef.current = null;
        onZoomChangeRef.current(nextZoom);
      }
      if (pendingPanRef.current) {
        const nextPan = pendingPanRef.current;
        pendingPanRef.current = null;
        setPan(nextPan);
      }
      if (pendingCursorPtRef.current) {
        const nextCursor = pendingCursorPtRef.current;
        pendingCursorPtRef.current = null;
        setCursorPt(nextCursor);
      }
      if (pendingDragMoveRef.current) {
        const mv = pendingDragMoveRef.current;
        pendingDragMoveRef.current = null;
        onMoveComponentRef.current(mv.instanceId, mv.x, mv.y);
      }
    });
  }, []);

  // PC Ctrl/Cmd + Wheel smooth zoom (normal wheel scrolls the page freely!)
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const handleWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const factor = e.deltaY > 0 ? 0.9 : 1.12;
      const next = Number(clamp(zoomRef.current * factor, MIN_ZOOM, MAX_ZOOM).toFixed(2));
      pendingZoomRef.current = next;
      schedulePointerFlush();
    };
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [schedulePointerFlush]);

  // Memoized pin lookup map (recomputes only when board or components change)
  const pinPositionMap = useMemo(
    () => computePinPositionMap(board, components, BOARD_X, BOARD_Y),
    [board, components],
  );

  // Memoized wire SVG paths (moving rubber-band cursor, hovering, or toggling sim never rebuilds paths!)
  const renderedWires = useMemo(
    () => computeRenderedWires(wires, pinPositionMap, wireStyle),
    [wires, pinPositionMap, wireStyle],
  );

  // Memoized breadboard 5V/GND power rails connectivity report
  const powerRailsReport = useMemo(
    () =>
      analyzeBreadboardPowerRails({
        board,
        components,
        wires,
        simulation,
      }),
    [board, components, wires, simulation],
  );

  // O(1) lookup set for energized wires during active simulation
  const activeWireSet = useMemo(
    () => (simulation.isRunning ? new Set(simulation.activeWireIds) : null),
    [simulation.isRunning, simulation.activeWireIds],
  );

  const selectedComp = useMemo(
    () => (selectedComponentId ? components.find((c) => c.instanceId === selectedComponentId) ?? null : null),
    [components, selectedComponentId],
  );

  const toSvgCoords = useCallback((clientX: number, clientY: number) => {
    let rect = svgRectRef.current;
    if (!rect || rect.width === 0 || rect.height === 0) {
      const svg = svgRef.current;
      if (!svg) return { x: 0, y: 0 };
      rect = svg.getBoundingClientRect();
      svgRectRef.current = rect;
    }
    const vb = viewBoxRef.current;
    return {
      x: vb.x + ((clientX - rect.left) / Math.max(1, rect.width)) * vb.w,
      y: vb.y + ((clientY - rect.top) / Math.max(1, rect.height)) * vb.h,
    };
  }, []);

  // Stable drag initiator so React.memo on SvgComponentGraphic is NEVER invalidated!
  const handleStartDrag = useCallback(
    (instanceId: string, e: React.PointerEvent<SVGGElement>) => {
      if (panModeRef.current || activePointersRef.current.size >= 1) return;
      const comp = componentsRef.current.find((c) => c.instanceId === instanceId);
      if (!comp) return;
      refreshSvgRect();
      const pt = toSvgCoords(e.clientX, e.clientY);
      compDragRef.current = {
        instanceId,
        offsetX: pt.x - comp.x,
        offsetY: pt.y - comp.y,
      };
      setGestureLock(true);
    },
    [refreshSvgRect, toSvgCoords],
  );

  const handleSvgPointerDown = useCallback(
    (e: React.PointerEvent<SVGSVGElement>) => {
      refreshSvgRect();
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

      // 2-Finger Pinch-to-Zoom & 2-Finger Pan activation
      if (activePointersRef.current.size === 2) {
        compDragRef.current = null;
        panDragRef.current = null;
        const pts = Array.from(activePointersRef.current.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        pinchStartRef.current = {
          dist: Math.max(12, dist),
          zoom: zoomRef.current,
          midX: (pts[0].x + pts[1].x) / 2,
          midY: (pts[0].y + pts[1].y) / 2,
          panX: panRef.current.x,
          panY: panRef.current.y,
        };
        setGestureLock(true);
        return;
      }

      // Middle-click drag OR explicit Pan mode drag
      if (e.button === 1 || panModeRef.current) {
        e.preventDefault();
        panDragRef.current = {
          pointerId: e.pointerId,
          startClientX: e.clientX,
          startClientY: e.clientY,
          startPanX: panRef.current.x,
          startPanY: panRef.current.y,
        };
        setGestureLock(true);
      }
    },
    [refreshSvgRect],
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<SVGSVGElement>) => {
      if (activePointersRef.current.has(e.pointerId)) {
        activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }

      // Active 2-finger pinch zoom + pan (rAF-batched, zero layout thrashing)
      if (activePointersRef.current.size >= 2 && pinchStartRef.current) {
        const pts = Array.from(activePointersRef.current.values()).slice(0, 2);
        const currDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const currMidX = (pts[0].x + pts[1].x) / 2;
        const currMidY = (pts[0].y + pts[1].y) / 2;
        const ratio = currDist / pinchStartRef.current.dist;
        const nextZoom = Number(clamp(pinchStartRef.current.zoom * ratio, MIN_ZOOM, MAX_ZOOM).toFixed(2));
        const rect = svgRectRef.current;
        const rectW = Math.max(1, rect?.width ?? CANVAS_W);
        const rectH = Math.max(1, rect?.height ?? CANVAS_H);
        const scaleX = (CANVAS_W / nextZoom) / rectW;
        const scaleY = (CANVAS_H / nextZoom) / rectH;
        const dx = (currMidX - pinchStartRef.current.midX) * scaleX;
        const dy = (currMidY - pinchStartRef.current.midY) * scaleY;
        pendingZoomRef.current = nextZoom;
        pendingPanRef.current = {
          x: pinchStartRef.current.panX + dx,
          y: pinchStartRef.current.panY + dy,
        };
        schedulePointerFlush();
        return;
      }

      // Active pan drag (rAF-batched, cached rect)
      if (panDragRef.current && panDragRef.current.pointerId === e.pointerId) {
        const rect = svgRectRef.current;
        const rectW = Math.max(1, rect?.width ?? CANVAS_W);
        const rectH = Math.max(1, rect?.height ?? CANVAS_H);
        const vb = viewBoxRef.current;
        const dx = ((e.clientX - panDragRef.current.startClientX) / rectW) * vb.w;
        const dy = ((e.clientY - panDragRef.current.startClientY) / rectH) * vb.h;
        pendingPanRef.current = {
          x: panDragRef.current.startPanX + dx,
          y: panDragRef.current.startPanY + dy,
        };
        schedulePointerFlush();
        return;
      }

      if (!pendingPinRef.current && !compDragRef.current) return;

      const pt = toSvgCoords(e.clientX, e.clientY);
      if (pendingPinRef.current) {
        pendingCursorPtRef.current = pt;
      }
      if (compDragRef.current) {
        const { instanceId, offsetX, offsetY } = compDragRef.current;
        const nextX = Math.max(
          boardRef.current.width + 62,
          Math.min(CANVAS_W - 120, Math.round(pt.x - offsetX)),
        );
        const nextY = Math.max(24, Math.min(326, Math.round(pt.y - offsetY)));
        pendingDragMoveRef.current = { instanceId, x: nextX, y: nextY };
      }
      schedulePointerFlush();
    },
    [schedulePointerFlush, toSvgCoords],
  );

  const handlePointerUp = useCallback((e?: React.PointerEvent<SVGSVGElement>) => {
    if (e) {
      activePointersRef.current.delete(e.pointerId);
    } else {
      activePointersRef.current.clear();
    }
    if (activePointersRef.current.size < 2) {
      pinchStartRef.current = null;
    }
    if (!e || panDragRef.current?.pointerId === e.pointerId) {
      panDragRef.current = null;
    }
    compDragRef.current = null;
    if (activePointersRef.current.size === 0) {
      setGestureLock(false);
    }
  }, []);

  const handlePointerLeave = useCallback(() => {
    handlePointerUp();
  }, [handlePointerUp]);

  const handleSvgClick = useCallback(() => {
    if (!panModeRef.current) onSelectComponent(null);
  }, [onSelectComponent]);

  const handleResetView = useCallback(() => {
    onZoomChangeRef.current(1);
    setPan({ x: 0, y: 0 });
    setPanMode(false);
  }, []);

  const handleStopPropagation = useCallback((e: React.SyntheticEvent) => {
    e.stopPropagation();
  }, []);

  const handleRotateSelectedCcw = useCallback(() => {
    const id = selectedComponentIdRef.current;
    if (id) onRotateComponent(id, -90);
  }, [onRotateComponent]);

  const handleRotateSelectedCw = useCallback(() => {
    const id = selectedComponentIdRef.current;
    if (id) onRotateComponent(id, 90);
  }, [onRotateComponent]);

  const handleTogglePanMode = useCallback(() => {
    setPanMode((v) => !v);
  }, []);

  const handleHoverInfo = useCallback((info: string | null) => {
    setHoverInfo(info);
  }, []);

  const handleTogglePowerRails = useCallback(() => {
    setShowPowerRails((v) => !v);
  }, []);

  const handleFocusRail = useCallback((rail: PowerRailKind) => {
    setShowPowerRails(true);
    setRailFocusMode((prev) => (prev === rail ? 'both' : rail));
  }, []);

  // Memoized per-node highlighted pins so unchanged components always receive EMPTY_STRING_ARRAY
  const highlightedBoardPins = useMemo<readonly string[]>(() => {
    if (!activeStep) return EMPTY_STRING_ARRAY;
    const list: string[] = [];
    if (activeStep.from.nodeId === 'board') list.push(activeStep.from.pinId);
    if (activeStep.to.nodeId === 'board') list.push(activeStep.to.pinId);
    return list.length > 0 ? list : EMPTY_STRING_ARRAY;
  }, [activeStep]);

  const highlightedCompPinsMap = useMemo(() => {
    const map = new Map<string, string[]>();
    if (!activeStep) return map;
    if (activeStep.from.nodeId !== 'board') {
      const arr = map.get(activeStep.from.nodeId) ?? [];
      arr.push(activeStep.from.pinId);
      map.set(activeStep.from.nodeId, arr);
    }
    if (activeStep.to.nodeId !== 'board') {
      const arr = map.get(activeStep.to.nodeId) ?? [];
      arr.push(activeStep.to.pinId);
      map.set(activeStep.to.nodeId, arr);
    }
    return map;
  }, [activeStep]);

  const boardSelectedPin = pendingPin?.nodeId === 'board' ? pendingPin : null;
  const pendingOrigin = pendingPin ? pinPositionMap.get(`${pendingPin.nodeId}:${pendingPin.pinId}`) : null;
  const isViewMoved = Math.abs(zoom - 1) > 0.01 || Math.abs(pan.x) > 1 || Math.abs(pan.y) > 1;

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Main interactive SVG circuit drafting stage */}
      <div
        ref={stageRef}
        className={`relative flex-1 min-h-[360px] lg:min-h-0 workbench-grid overflow-hidden ${
          isExpanded ? 'min-h-[520px]' : ''
        }`}
      >
        {/* Selected Component Rotation Action Bar */}
        {selectedComp && (
          <div
            data-testid="selected-component-bar"
            onPointerDown={handleStopPropagation}
            onClick={handleStopPropagation}
            className="absolute top-3 left-3 z-10 flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/95 dark:bg-[#0E1015]/95 border border-[#C6BAA6] dark:border-[#2B3140] shadow-sm"
          >
            <span className="text-[11px] font-semibold text-[#0F2143] dark:text-[#F5F2EB] max-w-[132px] truncate">
              {selectedComp.label}
            </span>
            <span
              data-testid="selected-component-angle"
              className="px-1.5 py-0.5 rounded-md bg-[#F4EFE6] dark:bg-[#181C25] text-[10px] font-mono font-bold text-[#1E56C5] dark:text-[#5294FF] tabular-nums"
            >
              {normalizeRotation(selectedComp.rotation)}°
            </span>
            <button
              type="button"
              data-testid="canvas-rotate-ccw-btn"
              onClick={handleRotateSelectedCcw}
              title="Rotate -90° Counter-Clockwise (Shift+R)"
              aria-label={`Rotate ${selectedComp.label} counter-clockwise`}
              className="p-1 rounded-lg text-[#4D5E78] dark:text-[#9BA4B5] hover:bg-[#EFE8DB] dark:hover:bg-[#1B202C] hover:text-[#0F2143] dark:hover:text-[#F5F2EB]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              data-testid="canvas-rotate-cw-btn"
              onClick={handleRotateSelectedCw}
              title="Rotate +90° Clockwise (R)"
              aria-label={`Rotate ${selectedComp.label} clockwise`}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0F2143] hover:bg-[#17305F] dark:bg-[#5294FF] dark:hover:bg-[#6BA4FF] text-[#FAF7F1] dark:text-[#07080A] text-[11px] font-semibold"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>Rotate</span>
              <span className="hidden sm:inline text-[10px] font-mono opacity-80">(R)</span>
            </button>
          </div>
        )}

        {/* Top-right Power Rails / Pan / Fit View floating controls */}
        <div className="absolute top-3 right-3 z-10 flex items-center gap-1 p-1 rounded-xl bg-white/95 dark:bg-[#0E1015]/95 border border-[#DDD4C4] dark:border-[#232833] shadow-xs">
          <button
            type="button"
            data-testid="power-rails-toggle"
            aria-pressed={showPowerRails}
            onClick={handleTogglePowerRails}
            title="Show/Hide Breadboard 5V & GND Power Rails"
            aria-label="Toggle Breadboard Power Rails Visualization"
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold ${
              showPowerRails
                ? 'bg-[#FEF2F2] text-[#C53045] dark:bg-[#2A1215] dark:text-[#F87171]'
                : 'text-[#4D5E78] dark:text-[#9BA4B5] hover:bg-[#F4EFE6] dark:hover:bg-[#181C25] hover:text-[#0F2143] dark:hover:text-[#F5F2EB]'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Power Rails</span>
          </button>
          <button
            type="button"
            data-testid="2d-pan-toggle"
            onClick={handleTogglePanMode}
            title="Pan Canvas (Drag to Move View)"
            aria-label="Toggle 2D Pan Mode"
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold ${
              panMode
                ? 'bg-[#0F2143] text-[#FAF7F1] dark:bg-[#5294FF] dark:text-[#07080A]'
                : 'text-[#4D5E78] dark:text-[#9BA4B5] hover:bg-[#F4EFE6] dark:hover:bg-[#181C25] hover:text-[#0F2143] dark:hover:text-[#F5F2EB]'
            }`}
          >
            <Hand className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{panMode ? 'Panning' : 'Pan'}</span>
          </button>
          {isViewMoved && (
            <button
              type="button"
              data-testid="2d-fit-btn"
              onClick={handleResetView}
              title="Fit View (Reset Zoom & Pan)"
              aria-label="Fit 2D View"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-[#0F2143] dark:text-[#F5F2EB] hover:bg-[#F4EFE6] dark:hover:bg-[#181C25]"
            >
              <Maximize className="w-3.5 h-3.5" />
              <span>Fit</span>
            </button>
          )}
        </div>

        {/* Minimal Floating Bottom-Left Live Pin / Wiring Caption */}
        <div className="absolute bottom-3 left-3 z-10 flex items-center gap-2 max-w-[calc(100%-1.5rem)] pointer-events-none">
          <div className="pointer-events-auto inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-white/92 dark:bg-[#0E1015]/92 border border-[#DDD4C4] dark:border-[#232833] text-[11px] shadow-xs min-w-0">
            {pendingPin ? (
              <>
                <span className="text-[#1E56C5] dark:text-[#5294FF] font-semibold truncate">
                  {wiringActiveHint} ({pendingPin.pinId})
                </span>
                <button
                  type="button"
                  onClick={onCancelWiring}
                  className="px-2 py-0.5 rounded bg-[#0F2143] dark:bg-[#232833] text-[#FAF7F1] text-[10px] font-semibold whitespace-nowrap shrink-0"
                >
                  {cancelLabel}
                </button>
              </>
            ) : hoverInfo ? (
              <span className="font-mono text-[#0F2143] dark:text-[#F5F2EB] truncate">{hoverInfo}</span>
            ) : (
              <span className="text-[#4D5E78] dark:text-[#9BA4B5] truncate">{wiringIdleHint}</span>
            )}
          </div>
        </div>

        <svg
          ref={svgRef}
          data-testid="circuit-canvas"
          viewBox={`${viewBoxX} ${viewBoxY} ${viewBoxW} ${viewBoxH}`}
          className={`w-full h-full block ${
            panMode ? 'cursor-grab active:cursor-grabbing touch-none' : gestureLock ? 'touch-none' : 'touch-pan-y'
          }`}
          onPointerDown={handleSvgPointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onPointerLeave={handlePointerLeave}
          onClick={handleSvgClick}
        >
          {/* Memoized Board graphic */}
          <SvgBoardGraphic
            board={board}
            x={BOARD_X}
            y={BOARD_Y}
            isRunning={simulation.isRunning}
            activeGpioPins={activeGpioPins}
            selectedPin={boardSelectedPin}
            highlightedPinIds={highlightedBoardPins}
            onPinClick={onPinClick}
            onPinHover={handleHoverInfo}
          />

          {/* Memoized Placed electronic components */}
          {components.map((comp) => (
            <SvgComponentGraphic
              key={comp.instanceId}
              component={comp}
              simState={simulation.componentStates[comp.instanceId]}
              isSelected={selectedComponentId === comp.instanceId}
              selectedPin={pendingPin?.nodeId === comp.instanceId ? pendingPin : null}
              highlightedPinIds={highlightedCompPinsMap.get(comp.instanceId) ?? EMPTY_STRING_ARRAY}
              hideLabel
              onSelectComponent={onSelectComponent}
              onStartDrag={handleStartDrag}
              onPinClick={onPinClick}
              onPinHover={handleHoverInfo}
              onToggleButton={onToggleButton}
            />
          ))}

          {/* Breadboard 5V & GND Power Rails Visualization Layer */}
          {showPowerRails && (
            <BreadboardPowerRailsSvgLayer
              boardWidth={board.width}
              boardX={BOARD_X}
              report={powerRailsReport}
              pinPositionMap={pinPositionMap}
              focusMode={railFocusMode}
              onSelectComponent={onSelectComponent}
              onHoverInfo={handleHoverInfo}
            />
          )}

          {/* Memoized Routed Jumper Wires */}
          <g>
            {renderedWires.map(({ wire, x1, y1, x2, y2, pathD }) => (
              <MemoizedWireItem
                key={wire.id}
                wire={wire}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                pathD={pathD}
                isEnergized={Boolean(activeWireSet?.has(wire.id))}
                onDeleteWire={onDeleteWire}
                onHoverWire={handleHoverInfo}
              />
            ))}
          </g>

          {/* Memoized Top-layer Component Name Badges */}
          <MemoizedComponentLabelsLayer components={components} />

          {/* Live rubber-band wire while routing */}
          {pendingOrigin && cursorPt && (
            <path
              d={buildWirePath(pendingOrigin.x, pendingOrigin.y, cursorPt.x, cursorPt.y, 0, wireStyle)}
              fill="none"
              stroke="#0284C7"
              strokeWidth={2.5}
              strokeDasharray="6 4"
              className="pointer-events-none"
            />
          )}
        </svg>
      </div>

      {/* Explicit 5V & GND Breadboard Rail Connectivity Strip */}
      {showPowerRails && (
        <PowerRailsConnectivityBar
          report={powerRailsReport}
          focusMode={railFocusMode}
          onFocusRail={handleFocusRail}
          onSelectComponent={onSelectComponent}
        />
      )}
    </div>
  );
};

export const CircuitWorkbenchCanvas = React.memo(
  CircuitWorkbenchCanvasInner,
  areCanvasPropsEqual,
);
CircuitWorkbenchCanvas.displayName = 'CircuitWorkbenchCanvas';
