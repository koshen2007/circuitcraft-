import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Cpu,
  Layers,
  Lightbulb,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { getBoardTeardownHotspots } from '../data/teardownData';
import type { BoardSpec, LanguageCode, TeardownHotspot, TeardownLayerId } from '../types/hardware';

interface BoardTeardownViewProps {
  boards: BoardSpec[];
  activeBoard: BoardSpec;
  lang: LanguageCode;
  onSelectBoard: (boardId: string) => void;
  onLaunchInWorkbench: (boardId: string) => void;
  onAskBuddy: (question: string) => void;
}

const LAYER_META: Array<{
  id: TeardownLayerId;
  label: string;
  hiLabel: string;
  zIndex: number;
  baseOffset: number;
  color: string;
}> = [
  { id: 'shield', label: 'Layer 4 · Shield & Ports', hiLabel: 'Layer 4 · Cover, Lens & Ports', zIndex: 40, baseOffset: -115, color: '#F59E0B' },
  { id: 'silicon', label: 'Layer 3 · Silicon Brain', hiLabel: 'Layer 3 · Asli CPU / AI Chip', zIndex: 30, baseOffset: -38, color: '#38BDF8' },
  { id: 'traces', label: 'Layer 2 · Copper Traces', hiLabel: 'Layer 2 · Andar ki Copper Wiring', zIndex: 20, baseOffset: 38, color: '#10B981' },
  { id: 'base', label: 'Layer 1 · FR-4 Base & Pins', hiLabel: 'Layer 1 · PCB Base & Gold Pins', zIndex: 10, baseOffset: 112, color: '#F43F5E' },
];

export const BoardTeardownView: React.FC<BoardTeardownViewProps> = ({
  boards,
  activeBoard,
  lang,
  onSelectBoard,
  onLaunchInWorkbench,
  onAskBuddy,
}) => {
  const isHi = lang === 'hinglish' || lang === 'hi' || lang === 'ur';
  const [explodePct, setExplodePct] = useState<number>(72);
  const [focusedLayer, setFocusedLayer] = useState<TeardownLayerId | 'all'>('all');

  const hotspots = useMemo(() => getBoardTeardownHotspots(activeBoard), [activeBoard]);
  const [selectedHotspotId, setSelectedHotspotId] = useState<string>(hotspots[0]?.id ?? '');

  const activeHotspot: TeardownHotspot =
    hotspots.find((h) => h.id === selectedHotspotId) ?? hotspots[0];

  const handleBoardChange = (id: string) => {
    onSelectBoard(id);
    const nextBoard = boards.find((b) => b.id === id) ?? activeBoard;
    const nextHotspots = getBoardTeardownHotspots(nextBoard);
    setSelectedHotspotId(nextHotspots[0]?.id ?? '');
    setFocusedLayer('all');
  };

  const explodeFactor = explodePct / 100;

  return (
    <div data-testid="teardown-view" className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <div className="text-xs font-mono text-sky-400">
            {isHi ? 'X-Ray Hardware Dissection Lab · Tod Ke Dekho' : 'Interactive 4-Layer X-Ray Hardware Teardown'}
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-50 tracking-tight">
            {isHi
              ? `${activeBoard.name} ko Tod Ke Andar Dekho`
              : `Inside ${activeBoard.name}`}
          </h1>
          <p className="text-sm text-slate-400 leading-relaxed">
            {isHi
              ? 'Slider khicho aur dekho ki real motherboard ya ESP32 ke andar kaunsi chips, copper tracks aur safety parts chhupe hote hain. Kisi bhi part par click karke simple bhasha me samjho!'
              : 'Slide to explode the board into its 4 physical layers and click any internal chip, antenna, or copper trace to understand what it does.'}
          </p>
        </div>

        {/* Board Picker + Launch Action */}
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            data-testid="teardown-board-select"
            value={activeBoard.id}
            onChange={(e) => handleBoardChange(e.target.value)}
            aria-label="Choose board to tear down"
            className="px-3.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm font-medium text-slate-100 focus:border-sky-500 outline-none"
          >
            {boards.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => onLaunchInWorkbench(activeBoard.id)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-sm font-semibold whitespace-nowrap shrink-0"
          >
            <Play className="w-4 h-4 fill-current" />
            {isHi ? 'Lab Me Simulate Karo' : 'Simulate Board'}
          </button>
        </div>
      </div>

      {/* Main Split Stage: Left Interactive 4-Layer X-Ray Stage + Right Beginner Anatomy Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Stage (7 cols) */}
        <div className="lg:col-span-7 rounded-2xl bg-slate-900/90 border border-slate-800 overflow-hidden flex flex-col">
          {/* Controls Strip */}
          <div className="px-4 py-3 border-b border-slate-800 bg-slate-950/60 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 flex-1 min-w-[220px]">
              <Layers className="w-4 h-4 text-sky-400 shrink-0" />
              <label className="text-xs font-medium text-slate-300 whitespace-nowrap">
                {isHi ? 'Todne ka Level:' : 'Explode:'}
              </label>
              <input
                data-testid="teardown-explode-slider"
                type="range"
                min={0}
                max={100}
                value={explodePct}
                onChange={(e) => setExplodePct(Number(e.target.value))}
                className="flex-1 accent-sky-400 h-1.5 cursor-pointer"
              />
              <span className="text-xs font-mono font-semibold text-sky-400 tabular-nums w-9 text-right">
                {explodePct}%
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                data-testid="teardown-toggle-btn"
                onClick={() => setExplodePct((p) => (p > 20 ? 0 : 88))}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-100 whitespace-nowrap"
              >
                {explodePct > 20
                  ? isHi ? 'Wapas Jodo (0%)' : 'Assemble (0%)'
                  : isHi ? 'Pura Tod Do (88%)' : 'Explode Layers'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setExplodePct(72);
                  setFocusedLayer('all');
                }}
                title="Reset X-Ray View"
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Interactive 3D-Perspective Isometric Stack */}
          <div className="relative h-[460px] sm:h-[520px] workbench-grid flex items-center justify-center overflow-hidden select-none px-4">
            <div className="relative w-[260px] sm:w-[320px] h-[220px] sm:h-[250px]" style={{ perspective: '1000px' }}>
              {LAYER_META.map((layer) => {
                const isDimmed = focusedLayer !== 'all' && focusedLayer !== layer.id;
                const yShift = Math.round(layer.baseOffset * explodeFactor);
                const layerHotspots = hotspots.filter((h) => h.layer === layer.id);

                return (
                  <div
                    key={layer.id}
                    onClick={() => setFocusedLayer((prev) => (prev === layer.id ? 'all' : layer.id))}
                    style={{
                      zIndex: layer.zIndex,
                      transform: `translateY(${yShift}px) rotateX(54deg) rotateZ(-28deg)`,
                      opacity: isDimmed ? 0.18 : 1,
                      transition: 'transform 320ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease',
                    }}
                    className="absolute inset-0 rounded-2xl cursor-pointer border"
                  >
                    {/* Layer Visual Body */}
                    {layer.id === 'base' && (
                      <div
                        className="w-full h-full rounded-2xl border-2 border-slate-500/70 shadow-2xl relative overflow-hidden"
                        style={{ backgroundColor: activeBoard.pcbColor }}
                      >
                        {/* Gold edge header pins */}
                        <div className="absolute left-2.5 top-4 bottom-4 flex flex-col justify-between">
                          {Array.from({ length: 8 }).map((_, i) => (
                            <span key={i} className="w-2.5 h-2.5 rounded-xs bg-amber-400 border border-amber-900 block" />
                          ))}
                        </div>
                        <div className="absolute right-2.5 top-4 bottom-4 flex flex-col justify-between">
                          {Array.from({ length: 8 }).map((_, i) => (
                            <span key={i} className="w-2.5 h-2.5 rounded-xs bg-amber-400 border border-amber-900 block" />
                          ))}
                        </div>
                        <div className="absolute inset-0 flex items-center justify-center">
                          <span className="text-[11px] font-mono font-bold text-slate-300/80 tracking-wider">
                            FR-4 SUBSTRATE · {activeBoard.shortName}
                          </span>
                        </div>
                      </div>
                    )}

                    {layer.id === 'traces' && (
                      <div className="w-full h-full rounded-2xl bg-emerald-950/75 border-2 border-emerald-400/60 shadow-xl relative overflow-hidden">
                        <svg viewBox="0 0 300 220" className="w-full h-full opacity-90">
                          <g stroke="#34D399" strokeWidth="2" fill="none" strokeLinecap="round">
                            <path d="M 24 40 L 95 40 L 130 75 L 175 75" />
                            <path d="M 24 80 L 82 80 L 115 110 L 185 110" />
                            <path d="M 24 140 L 90 140 L 128 170 L 210 170" />
                            <path d="M 276 55 L 215 55 L 185 88" stroke="#38BDF8" />
                            <path d="M 276 120 L 210 120 L 180 148" stroke="#38BDF8" />
                            <path d="M 276 175 L 220 175 L 195 148" stroke="#F59E0B" />
                          </g>
                          {[95, 130, 175, 115, 210, 185].map((vx, i) => (
                            <circle key={i} cx={vx} cy={40 + i * 24} r={3.5} fill="#FACC15" stroke="#064E3B" strokeWidth={1.2} />
                          ))}
                        </svg>
                      </div>
                    )}

                    {layer.id === 'silicon' && (
                      <div className="w-full h-full rounded-2xl bg-slate-900/80 border-2 border-sky-400/60 shadow-xl relative flex items-center justify-center">
                        {/* Glowing Silicon Die */}
                        <div className="w-24 h-24 rounded-lg bg-slate-950 border-2 border-sky-400/80 flex flex-col items-center justify-center p-2 shadow-lg">
                          <Cpu className="w-7 h-7 text-sky-400 mb-1" />
                          <span className="text-[9px] font-mono font-bold text-sky-200 text-center leading-tight">
                            {activeBoard.mcu.slice(0, 16)}
                          </span>
                          <span className="text-[8px] font-mono text-slate-400 mt-0.5">{activeBoard.clock}</span>
                        </div>
                        {/* Voltage regulator & crystal */}
                        <div className="absolute left-7 bottom-7 w-10 h-6 rounded bg-slate-800 border border-slate-500 flex items-center justify-center text-[7px] font-mono text-amber-300">
                          3.3V REG
                        </div>
                        <div className="absolute right-7 top-7 w-10 h-6 rounded-full bg-slate-300 border border-slate-600 flex items-center justify-center text-[7px] font-mono font-bold text-slate-900">
                          XTAL
                        </div>
                      </div>
                    )}

                    {layer.id === 'shield' && (
                      <div className="w-full h-full rounded-2xl bg-slate-800/75 border-2 border-amber-400/60 shadow-xl relative flex items-center justify-center">
                        {activeBoard.id === 'esp32-cam' ? (
                          <div className="flex items-center gap-4">
                            <div className="w-16 h-16 rounded-full bg-slate-950 border-4 border-slate-500 flex items-center justify-center">
                              <div className="w-7 h-7 rounded-full bg-sky-950 border-2 border-sky-400" />
                            </div>
                            <div className="w-6 h-6 rounded bg-amber-300 border border-amber-600" />
                          </div>
                        ) : activeBoard.category === 'motherboard' || activeBoard.id === 'jetson-orin-nano' ? (
                          <div className="w-40 h-24 rounded-lg bg-slate-900 border border-amber-400/70 p-2 flex flex-col justify-between">
                            {Array.from({ length: 6 }).map((_, i) => (
                              <div key={i} className="h-1.5 rounded bg-slate-600/80" />
                            ))}
                          </div>
                        ) : (
                          <div className="w-28 h-24 rounded-lg bg-gradient-to-br from-slate-200 to-slate-400 border-2 border-slate-500 flex flex-col items-center justify-center text-slate-900">
                            <Shield className="w-5 h-5 mb-1" />
                            <span className="text-[9px] font-mono font-bold">RF SHIELD CAN</span>
                            <span className="text-[7px] font-mono">2.4GHz Wi-Fi</span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Layer Side Tag */}
                    <div
                      className="absolute -right-2 -top-3 px-2 py-0.5 rounded bg-slate-950/95 border border-slate-700 text-[10px] font-mono font-semibold text-slate-200 whitespace-nowrap"
                      style={{ borderColor: layer.color }}
                    >
                      {layer.id.toUpperCase()}
                    </div>

                    {/* Interactive Hotspot Markers on this layer */}
                    {layerHotspots.map((hs) => {
                      const isSelected = activeHotspot?.id === hs.id;
                      return (
                        <button
                          key={hs.id}
                          type="button"
                          data-testid={`teardown-hotspot-${hs.id}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedHotspotId(hs.id);
                          }}
                          style={{ left: `${hs.xPct}%`, top: `${hs.yPct}%` }}
                          className={`absolute -translate-x-1/2 -translate-y-1/2 w-7 h-7 rounded-full border-2 flex items-center justify-center text-[11px] font-bold shadow-lg transition-transform ${
                            isSelected
                              ? 'bg-sky-400 text-slate-950 border-white scale-125'
                              : 'bg-slate-950/90 text-white border-amber-400 hover:scale-110'
                          }`}
                          title={hs.name}
                        >
                          +
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>

            {/* Bottom Layer Isolate Filter */}
            <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-center gap-1.5">
              <button
                type="button"
                onClick={() => setFocusedLayer('all')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors ${
                  focusedLayer === 'all'
                    ? 'bg-sky-500 text-slate-950 border-sky-400'
                    : 'bg-slate-900/90 text-slate-300 border-slate-700 hover:text-white'
                }`}
              >
                {isHi ? 'Sabhi 4 Layers' : 'All 4 Layers'}
              </button>
              {LAYER_META.map((layer) => (
                <button
                  key={layer.id}
                  type="button"
                  onClick={() => setFocusedLayer(layer.id)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors ${
                    focusedLayer === layer.id
                      ? 'bg-slate-100 text-slate-950 border-white'
                      : 'bg-slate-900/90 text-slate-300 border-slate-700 hover:text-white'
                  }`}
                >
                  {layer.label.split(' · ')[1]}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Anatomy Explanation Deck (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          {/* Clickable Parts List */}
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Wrench className="w-3.5 h-3.5 text-sky-400" />
                {isHi ? 'Andar ke Parts (Click karke padho)' : 'Internal Hardware Parts'}
              </span>
              <span className="text-xs font-mono text-slate-500 tabular-nums">{hotspots.length} parts</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-1.5">
              {hotspots.map((hs, idx) => {
                const selected = activeHotspot?.id === hs.id;
                return (
                  <button
                    key={hs.id}
                    type="button"
                    onClick={() => {
                      setSelectedHotspotId(hs.id);
                      setFocusedLayer(hs.layer);
                    }}
                    className={`w-full text-left px-3 py-2.5 rounded-xl border transition-colors flex items-center justify-between gap-2 ${
                      selected
                        ? 'bg-sky-500/15 border-sky-500/60 text-slate-50'
                        : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">
                        {idx + 1}. {hs.name}
                      </div>
                      <div className="text-[11px] text-slate-400">{hs.roleBadge}</div>
                    </div>
                    <span className="text-[10px] font-mono text-slate-400 shrink-0">
                      {hs.layer.toUpperCase()}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Part Beginner Deep-Dive Card */}
          {activeHotspot && (
            <div
              data-testid="teardown-detail-card"
              className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4"
            >
              <div className="space-y-1">
                <div className="text-xs font-mono text-sky-400">{activeHotspot.roleBadge}</div>
                <h2 className="text-lg font-bold text-slate-50">{activeHotspot.name}</h2>
              </div>

              <div className="space-y-3 text-sm leading-relaxed">
                <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3.5 space-y-1">
                  <div className="text-xs font-semibold text-sky-400">
                    {isHi ? 'Yeh kya hota hai?' : 'What is this part?'}
                  </div>
                  <p className="text-xs sm:text-sm text-slate-200">
                    {isHi ? activeHotspot.whatIsIt.hinglish : activeHotspot.whatIsIt.en}
                  </p>
                </div>

                <div className="rounded-xl bg-emerald-950/30 border border-emerald-800/50 p-3.5 space-y-1">
                  <div className="text-xs font-semibold text-emerald-400 flex items-center gap-1.5">
                    <Lightbulb className="w-3.5 h-3.5" />
                    {isHi ? 'Asli zindagi ka Example' : 'Real-Life Analogy'}
                  </div>
                  <p className="text-xs sm:text-sm text-emerald-100/90">
                    {isHi ? activeHotspot.realLifeAnalogy.hinglish : activeHotspot.realLifeAnalogy.en}
                  </p>
                </div>

                <div className="rounded-xl bg-amber-950/30 border border-amber-800/50 p-3.5 space-y-1">
                  <div className="text-xs font-semibold text-amber-400 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    {isHi ? 'Agar yeh kharab ho jaye toh?' : 'What happens if it fails?'}
                  </div>
                  <p className="text-xs sm:text-sm text-amber-100/90">
                    {isHi ? activeHotspot.ifBroken.hinglish : activeHotspot.ifBroken.en}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  onAskBuddy(
                    isHi
                      ? `${activeBoard.shortName} ke andar "${activeHotspot.name}" kaise kaam karta hai? Aur bhi simple bhasha me samjhao!`
                      : `Explain how "${activeHotspot.name}" inside ${activeBoard.shortName} works in super simple beginner terms.`,
                  )
                }
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-sky-300"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {isHi ? 'AI Buddy se aur simple me samjho' : 'Ask AI Buddy to Explain Simply'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
