import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Cpu,
  ExternalLink,
  FlaskConical,
  Globe,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import { COMPONENT_CATALOG } from '../data/components';
import { LANGUAGES, pickLangText } from '../data/translations';
import type {
  BoardSpec,
  CircuitMission,
  ComponentTypeId,
  LanguageCode,
  WebSearchSource,
} from '../types/hardware';

interface HardwareSearchModalProps {
  open: boolean;
  boards: BoardSpec[];
  missions: CircuitMission[];
  activeBoard: BoardSpec;
  lang: LanguageCode;
  onClose: () => void;
  onSelectBoard: (board: BoardSpec) => void;
  onAddCustomBoard?: (board: BoardSpec) => void;
  onAddComponent: (typeId: ComponentTypeId) => void;
  onLaunchMission: (mission: CircuitMission) => void;
}

const STARTER_WEB_QUERIES = [
  'ESP32-S3 latest pinout, specs & India price',
  'Arduino Uno R4 WiFi vs ESP32 DevKit comparison',
  'Raspberry Pi 5 power supply 5V 5A requirements',
  'Best beginner robotics sensors & HC-SR04 wiring tips',
];

export const HardwareSearchModal: React.FC<HardwareSearchModalProps> = ({
  open,
  boards,
  missions,
  activeBoard,
  lang,
  onClose,
  onSelectBoard,
  onAddCustomBoard,
  onAddComponent,
  onLaunchMission,
}) => {
  const isHi = lang === 'hinglish' || lang === 'hi' || lang === 'ur' || lang === 'mr' || lang === 'gu';
  const langMeta = LANGUAGES.find((l) => l.code === lang) ?? LANGUAGES[0];
  const [query, setQuery] = useState('');
  const [webLoading, setWebLoading] = useState(false);
  const [webError, setWebError] = useState<string | null>(null);
  const [webAnswer, setWebAnswer] = useState<string | null>(null);
  const [webSources, setWebSources] = useState<WebSearchSource[]>([]);
  const [webMode, setWebMode] = useState<'gemini' | 'web-fallback' | null>(null);
  const [lastWebQuery, setLastWebQuery] = useState<string>('');
  const [boardGenLoading, setBoardGenLoading] = useState(false);
  const [boardGenError, setBoardGenError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => inputRef.current?.focus(), 40);
    return () => window.clearTimeout(t);
  }, [open]);

  const trimmed = query.trim().toLowerCase();

  const matchedBoards = useMemo(() => {
    if (!trimmed) return boards.slice(0, 5);
    return boards
      .filter(
        (b) =>
          b.name.toLowerCase().includes(trimmed) ||
          b.shortName.toLowerCase().includes(trimmed) ||
          b.mcu.toLowerCase().includes(trimmed) ||
          b.family.toLowerCase().includes(trimmed) ||
          b.aliases.some((a) => a.toLowerCase().includes(trimmed)),
      )
      .slice(0, 6);
  }, [boards, trimmed]);

  const matchedComponents = useMemo(() => {
    if (!trimmed) return COMPONENT_CATALOG.slice(0, 6);
    return COMPONENT_CATALOG.filter(
      (c) =>
        c.name.toLowerCase().includes(trimmed) ||
        c.shortName.toLowerCase().includes(trimmed) ||
        c.category.toLowerCase().includes(trimmed) ||
        c.summary.en.toLowerCase().includes(trimmed),
    ).slice(0, 8);
  }, [trimmed]);

  const matchedMissions = useMemo(() => {
    if (!trimmed) return missions.slice(0, 4);
    return missions
      .filter((m) => {
        const title = pickLangText(m.title, lang).toLowerCase();
        const titleEn = m.title.en.toLowerCase();
        return (
          title.includes(trimmed) ||
          titleEn.includes(trimmed) ||
          m.boardId.toLowerCase().includes(trimmed) ||
          (m.hardwareSkill || '').toLowerCase().includes(trimmed)
        );
      })
      .slice(0, 6);
  }, [missions, trimmed, lang]);

  const runLiveWebSearch = async (overrideQuery?: string) => {
    const q = (overrideQuery ?? query).trim();
    if (!q || webLoading) return;
    if (overrideQuery) setQuery(overrideQuery);
    setWebLoading(true);
    setWebError(null);
    setLastWebQuery(q);
    try {
      const res = await fetch('/api/search/hardware', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: q,
          languageName: langMeta.promptName,
          boardName: activeBoard.name,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setWebError(data.error || 'Live Google Search unavailable right now.');
        setWebAnswer(null);
        setWebSources([]);
        setWebMode(null);
        return;
      }
      setWebAnswer(String(data.answer || ''));
      setWebSources(Array.isArray(data.sources) ? data.sources : []);
      setWebMode(data.mode === 'gemini' ? 'gemini' : 'web-fallback');
    } catch {
      setWebError(
        isHi
          ? 'Network error — live Google Search abhi connect nahi ho paaya.'
          : 'Network error — could not reach live Google Search right now.',
      );
      setWebMode(null);
    } finally {
      setWebLoading(false);
    }
  };

  const handleGenerateCustomBoard = async () => {
    const q = query.trim();
    if (!q || boardGenLoading || !onAddCustomBoard) return;
    setBoardGenLoading(true);
    setBoardGenError(null);
    try {
      const res = await fetch('/api/bot/lookup-board', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: q,
          languageName: langMeta.promptName,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.board) {
        setBoardGenError(data.error || 'Could not generate board pinout.');
        return;
      }
      onAddCustomBoard(data.board as BoardSpec);
      onClose();
    } catch {
      setBoardGenError(
        isHi ? 'Network error — custom board generate nahi ho paaya.' : 'Network error generating custom board.',
      );
    } finally {
      setBoardGenLoading(false);
    }
  };

  if (!open) return null;

  const hasLocalHits =
    matchedBoards.length > 0 || matchedComponents.length > 0 || matchedMissions.length > 0;

  return (
    <div
      data-testid="hardware-search-modal"
      className="fixed inset-0 z-50 bg-[#07080A]/70 flex items-start justify-center p-3 sm:p-6 pt-12 sm:pt-16"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[82vh] rounded-3xl bg-[#FAF7F1] dark:bg-[#0D1017] border border-[#C6BAA6] dark:border-[#283042] shadow-2xl shadow-[#0F2143]/25 dark:shadow-black/80 flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Command Search Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runLiveWebSearch();
          }}
          className="px-4 py-3.5 bg-white dark:bg-[#111520] border-b border-[#E2D9C9] dark:border-[#1F2533] flex items-center gap-2.5"
        >
          <Search className="w-4 h-4 text-[#1E56C5] dark:text-[#5294FF] shrink-0" />
          <input
            ref={inputRef}
            data-testid="hardware-search-input"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isHi
                ? 'Boards, parts, missions search karo ya Google par datasheet/price dekho...'
                : 'Search boards, parts, missions, or ask Google Search for live datasheets & prices...'
            }
            className="flex-1 min-w-0 bg-transparent text-sm text-[#0F2143] dark:text-[#F5F2EB] placeholder:text-[#6B7A94] dark:placeholder:text-[#768299] outline-none"
          />
          <button
            type="submit"
            data-testid="hardware-web-search-btn"
            disabled={webLoading || !query.trim()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#0F2143] hover:bg-[#17305F] dark:bg-[#5294FF] dark:hover:bg-[#6DA5FF] disabled:opacity-40 text-[#FAF7F1] dark:text-[#07080A] text-xs font-semibold shrink-0"
          >
            {webLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Globe className="w-3.5 h-3.5" />}
            <span>{isHi ? 'Google Search' : 'Web Search'}</span>
          </button>
          <button
            type="button"
            data-testid="hardware-search-close"
            onClick={onClose}
            aria-label="Close search"
            className="p-1.5 rounded-full hover:bg-[#EFE8DB] dark:hover:bg-[#1C2230] text-[#4D5E78] dark:text-[#9BA4B5]"
          >
            <X className="w-4 h-4" />
          </button>
        </form>

        {/* Scrollable Results Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
          {/* Live Google Search Grounded Result Panel */}
          <div
            data-testid="hardware-web-results"
            className="rounded-2xl bg-white dark:bg-[#111520] border border-[#DDD4C4] dark:border-[#242B3A] p-4"
          >
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <div className="flex items-center gap-2 text-[11px] font-mono font-semibold uppercase tracking-[0.12em] text-[#1E56C5] dark:text-[#7EB0FF]">
                <Globe className="w-3.5 h-3.5" />
                <span>{isHi ? 'Live Google Hardware Search (Datasheets & Prices)' : 'Live Google Search Grounding (Datasheets & Prices)'}</span>
              </div>
              {lastWebQuery && !webLoading && (
                <span className="text-[10px] font-mono text-[#62738E] dark:text-[#848E9F] truncate max-w-[200px]">
                  “{lastWebQuery}”
                </span>
              )}
            </div>

            {webLoading && (
              <div className="flex items-center gap-2 text-xs text-[#4D5E78] dark:text-[#9BA4B5] py-2">
                <Loader2 className="w-4 h-4 animate-spin text-[#1E56C5] dark:text-[#5294FF]" />
                <span>
                  {isHi
                    ? 'Google Search se live specs aur datasheet la rahe hain...'
                    : 'Searching live Google datasheets and hardware references...'}
                </span>
              </div>
            )}

            {webError && (
              <div className="text-xs text-[#C53045] dark:text-[#F25769] bg-[#FDF2F4] dark:bg-[#2A1219] border border-[#F3C6CE] dark:border-[#4C1D29] rounded-xl px-3 py-2">
                {webError}
              </div>
            )}

            {webAnswer && !webLoading && (
              <div className="space-y-3">
                {webMode === 'web-fallback' && (
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#EEF4FC] dark:bg-[#172642] text-[10px] font-mono text-[#1E56C5] dark:text-[#7EB0FF]">
                    <Sparkles className="w-3 h-3" />
                    <span>
                      {isHi
                        ? 'Live Web + Lab Lookup active (Full Gemini AI ke liye GEMINI_API_KEY add karein)'
                        : 'Live Web + Lab Lookup active (add GEMINI_API_KEY for full Gemini Grounding)'}
                    </span>
                  </div>
                )}
                <div className="text-xs leading-relaxed text-[#1D2F50] dark:text-[#E2E6EF] whitespace-pre-line">
                  {webAnswer}
                </div>
                {webSources.length > 0 && (
                  <div className="pt-2.5 border-t border-[#ECE4D6] dark:border-[#1E2432]">
                    <div className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#62738E] dark:text-[#8A94A8] mb-1.5">
                      {isHi ? 'Verified Web Sources' : 'Verified Google Sources'}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {webSources.map((src) => (
                        <a
                          key={src.uri}
                          href={src.uri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F5F0E6] dark:bg-[#171C29] border border-[#DDD4C4] dark:border-[#2C3547] text-[11px] font-medium text-[#1E56C5] dark:text-[#7EB0FF] hover:underline max-w-[260px]"
                        >
                          <ExternalLink className="w-3 h-3 shrink-0" />
                          <span className="truncate">{src.title}</span>
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {!webAnswer && !webLoading && !webError && (
              <div className="space-y-2">
                <p className="text-xs text-[#4D5E78] dark:text-[#9BA4B5]">
                  {isHi
                    ? 'Kisi bhi board, IC ya sensor ka latest datasheet, pinout ya price check karne ke liye niche click karo ya upar search dabao:'
                    : 'Click a quick hardware lookup or press Web Search above to fetch live datasheets with clickable web citations:'}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {STARTER_WEB_QUERIES.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => void runLiveWebSearch(q)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#FAF7F1] dark:bg-[#161B27] hover:border-[#1E56C5] dark:hover:border-[#5294FF] border border-[#DDD4C4] dark:border-[#273044] text-[11px] font-medium text-[#0F2143] dark:text-[#E6E2D9]"
                    >
                      <Sparkles className="w-3 h-3 text-[#B86022] dark:text-[#E59A4B] shrink-0" />
                      <span>{q}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* AI Custom Board Generator when searching any unlisted microcontroller/SBC/motherboard */}
          {onAddCustomBoard && query.trim().length >= 2 && (
            <div className="rounded-2xl bg-[#EEF4FC]/70 dark:bg-[#121B2E] border border-[#C6D8F6] dark:border-[#243659] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#0F2143] dark:text-[#F5F2EB]">
                  {isHi
                    ? `"${query.trim()}" ko custom interactive board bana kar kholna hai?`
                    : `Create an interactive board & pinout for "${query.trim()}"?`}
                </div>
                <p className="text-[11px] text-[#4D5E78] dark:text-[#9BA4B5] mt-0.5">
                  {isHi
                    ? 'Teensy 4.1, Micro:bit, Orange Pi ya koi bhi Motherboard — AI se 16-pin layout turant load karein.'
                    : 'Generate 16 mapped pins, voltage levels, and add it straight to your workbench.'}
                </p>
                {boardGenError && (
                  <p className="text-[11px] text-[#C53045] dark:text-[#F25769] mt-1">{boardGenError}</p>
                )}
              </div>
              <button
                type="button"
                data-testid="search-generate-board-btn"
                disabled={boardGenLoading}
                onClick={() => void handleGenerateCustomBoard()}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-full bg-[#1E56C5] hover:bg-[#1746A5] dark:bg-[#5294FF] dark:hover:bg-[#6CA6FF] disabled:opacity-50 text-white dark:text-[#07080A] text-xs font-semibold shrink-0"
              >
                {boardGenLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>
                  {boardGenLoading
                    ? isHi
                      ? 'Ban raha hai...'
                      : 'Generating...'
                    : isHi
                      ? 'AI se Board Banao'
                      : 'Generate Custom Board'}
                </span>
              </button>
            </div>
          )}

          {/* Local Instant Results */}
          {!hasLocalHits ? (
            <div className="text-center py-6 text-xs text-[#62738E] dark:text-[#8A94A8]">
              {isHi
                ? `Local lab me "${query}" nahi mila — upar "Google Search" dabakar live web datasheet dekho!`
                : `No local match for "${query}" — press "Web Search" above to look it up on Google!`}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Matched Boards */}
              {matchedBoards.length > 0 && (
                <div>
                  <div className="flex items-center gap-1.5 text-[10px] font-mono font-semibold uppercase tracking-[0.14em] text-[#4D5E78] dark:text-[#9BA4B5] mb-2">
                    <Cpu className="w-3.5 h-3.5" />
                    <span>{isHi ? `Boards (${matchedBoards.length})` : `Boards (${matchedBoards.length})`}</span>
                  </div>
                  <div className="space-y-1.5">
                    {matchedBoards.map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        data-testid={`search-board-${b.id}`}
                        onClick={() => {
                          onSelectBoard(b);
                          onClose();
                        }}
                        className="w-full text-left px-3 py-2.5 rounded-xl bg-white dark:bg-[#111520] hover:border-[#0F2143] dark:hover:border-[#5294FF] border border-[#DDD4C4] dark:border-[#242B3A] flex items-center justify-between gap-2 transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#0F2143] dark:text-[#F5F2EB] truncate">
                            {b.name}
                          </div>
                          <div className="text-[10px] font-mono text-[#62738E] dark:text-[#8A94A8] truncate">
                            {b.mcu} · {b.voltage}
                          </div>
                        </div>
                        <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-md bg-[#EEF4FC] dark:bg-[#172642] text-[#1E56C5] dark:text-[#7EB0FF] shrink-0">
                          3D View
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Matched Missions */}
              {matchedMissions.length > 0 && (
                <div>
                  <div className="flex items-center gap-1.5 text-[10px] font-mono font-semibold uppercase tracking-[0.14em] text-[#4D5E78] dark:text-[#9BA4B5] mb-2">
                    <FlaskConical className="w-3.5 h-3.5" />
                    <span>{isHi ? `Guided Missions (${matchedMissions.length})` : `Missions (${matchedMissions.length})`}</span>
                  </div>
                  <div className="space-y-1.5">
                    {matchedMissions.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          onLaunchMission(m);
                          onClose();
                        }}
                        className="w-full text-left px-3 py-2.5 rounded-xl bg-white dark:bg-[#111520] hover:border-[#0E7D56] dark:hover:border-[#26C485] border border-[#DDD4C4] dark:border-[#242B3A] flex items-center justify-between gap-2 transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#0F2143] dark:text-[#F5F2EB] truncate">
                            {pickLangText(m.title, lang)}
                          </div>
                          <div className="text-[10px] font-mono text-[#62738E] dark:text-[#8A94A8] truncate">
                            LVL {m.level} · +{m.xp} XP
                          </div>
                        </div>
                        <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-md bg-[#E5F4EE] dark:bg-[#112A20] text-[#0E7D56] dark:text-[#26C485] shrink-0">
                          Load
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Matched Workbench Components */}
          {matchedComponents.length > 0 && (
            <div>
              <div className="flex items-center gap-1.5 text-[10px] font-mono font-semibold uppercase tracking-[0.14em] text-[#4D5E78] dark:text-[#9BA4B5] mb-2">
                <Wrench className="w-3.5 h-3.5" />
                <span>{isHi ? `Workbench Parts (${matchedComponents.length})` : `Workbench Parts (${matchedComponents.length})`}</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {matchedComponents.map((c) => (
                  <button
                    key={c.typeId}
                    type="button"
                    onClick={() => {
                      onAddComponent(c.typeId);
                      onClose();
                    }}
                    className="px-3 py-2 rounded-xl bg-white dark:bg-[#111520] hover:border-[#0F2143] dark:hover:border-[#5294FF] border border-[#DDD4C4] dark:border-[#242B3A] text-left transition-colors"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-semibold text-[#0F2143] dark:text-[#F5F2EB] truncate">
                        {c.shortName}
                      </span>
                      <Plus className="w-3.5 h-3.5 text-[#1E56C5] dark:text-[#5294FF] shrink-0" />
                    </div>
                    <div className="mt-0.5 text-[10px] font-mono text-[#62738E] dark:text-[#8A94A8] truncate">
                      {c.category}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
