import React, { useMemo, useState } from 'react';
import { ArrowRight, Layers, Search, Sparkles } from 'lucide-react';
import { getUI, LANGUAGES, pickLangText } from '../data/translations';
import { searchBoards } from '../engine/boardSearch';
import { BoardThumbnail } from './PartThumbnail';
import type { BoardSpec, LanguageCode } from '../types/hardware';

interface BoardsDirectoryProps {
  lang: LanguageCode;
  boards: BoardSpec[];
  activeBoardId: string;
  onSelectBoard: (board: BoardSpec) => void;
  onOpenTeardown?: (board: BoardSpec) => void;
  onAddCustomBoard: (board: BoardSpec) => void;
}

export const BoardsDirectory: React.FC<BoardsDirectoryProps> = ({
  lang,
  boards,
  activeBoardId,
  onSelectBoard,
  onOpenTeardown,
  onAddCustomBoard,
}) => {
  const ui = getUI(lang);
  const hi = lang === 'hinglish' || lang === 'hi' || lang === 'ur';
  const [query, setQuery] = useState('');
  const [catFilter, setCatFilter] = useState<'all' | 'microcontroller' | 'sbc' | 'motherboard'>('all');
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const matches = searchBoards(boards, query);
    if (catFilter === 'all') return matches;
    return matches.filter((b) => b.category === catFilter);
  }, [boards, query, catFilter]);

  const handleGenerateCustomBoard = async () => {
    const trimmed = query.trim();
    if (!trimmed || generating) return;
    setGenerating(true);
    setGenError(null);

    const langObj = LANGUAGES.find((l) => l.code === lang) ?? LANGUAGES[0];

    try {
      const res = await fetch('/api/bot/lookup-board', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: trimmed,
          languageName: langObj.promptName,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.board) {
        setGenError(data.error || 'Could not generate board specification.');
        return;
      }
      onAddCustomBoard(data.board as BoardSpec);
      onSelectBoard(data.board as BoardSpec);
      setQuery('');
    } catch (err: unknown) {
      setGenError(err instanceof Error ? err.message : 'Network error generating board.');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div data-testid="boards-directory-view" className="max-w-6xl mx-auto w-full px-4 sm:px-6 py-7 space-y-6">
      {/* Header & Search */}
      <div className="space-y-1.5 max-w-3xl">
        <div className="text-xs font-mono uppercase tracking-wider text-sky-400">
          {boards.length} {hi ? 'REAL HARDWARE BOARDS & MOTHERBOARDS' : 'AUTHENTIC BOARDS & MOTHERBOARDS'}
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-50 font-[Outfit]">
          {ui.boardsDirectoryTitle}
        </h1>
        <p className="text-sm text-slate-400 leading-relaxed">{ui.boardsDirectorySub}</p>
      </div>

      {/* Search + Category Filter Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setGenError(null);
            }}
            placeholder={ui.searchBoardPlaceholder}
            aria-label={ui.searchBoardPlaceholder}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-800 bg-slate-900 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-900 border border-slate-800 rounded-xl self-start">
          {[
            { id: 'all' as const, label: ui.allCategories },
            { id: 'microcontroller' as const, label: 'Arduino / ESP / AI' },
            { id: 'sbc' as const, label: 'RPi / Jetson' },
            { id: 'motherboard' as const, label: 'PC Motherboard' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCatFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                catFilter === tab.id
                  ? 'bg-sky-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* AI Dynamic Board Lookup Prompt */}
      {query.trim().length >= 2 && filtered.length === 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-sky-950/40 border border-sky-500/40">
          <div className="space-y-0.5">
            <p className="text-sm font-semibold text-slate-100">
              {hi
                ? `"${query.trim()}" ka exact interactive pinout chahiye?`
                : `Need an interactive pinout for "${query.trim()}"?`}
            </p>
            <p className="text-xs text-slate-400">
              {hi
                ? 'Teensy 4.1, ESP32-P4, Orange Pi ya koi bhi Gaming Motherboard — turant workbench par bana sakte ho.'
                : 'Generate real voltage rails, GPIO/header pins, and specifications for any unlisted board.'}
            </p>
          </div>
          <button
            type="button"
            disabled={generating}
            onClick={handleGenerateCustomBoard}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 text-xs font-bold transition-colors whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {generating ? ui.customBoardLoading : ui.askAiCustomBoard}
          </button>
        </div>
      )}

      {genError && (
        <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs text-rose-200">
          {genError}
        </div>
      )}

      {/* Boards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((board) => {
          const isActive = board.id === activeBoardId;
          return (
            <div
              key={board.id}
              className={`flex flex-col justify-between p-5 rounded-2xl bg-slate-900/90 border transition-colors ${
                isActive ? 'border-sky-400/70 ring-1 ring-sky-400/30' : 'border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs text-slate-400 font-mono">
                  <span>{board.family}</span>
                  <span>{board.pins.length} pins</span>
                </div>

                <div className="flex items-center gap-3">
                  <BoardThumbnail board={board} />
                  <div className="min-w-0">
                    <h2 className="text-base font-semibold text-slate-100 truncate">{board.name}</h2>
                    <p className="text-xs font-mono text-sky-400 truncate">{board.voltage}</p>
                  </div>
                </div>

                <p className="text-xs text-slate-400 leading-relaxed">
                  {pickLangText(board.summary, lang)}
                </p>

                <div className="pt-2.5 border-t border-slate-800 space-y-1 text-xs text-slate-400">
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Processor</span>
                    <span className="font-mono text-slate-200 truncate">{board.mcu}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Interfaces</span>
                    <span className="font-mono text-slate-200 truncate">{board.connectivity}</span>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSelectBoard(board)}
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors ${
                    isActive
                      ? 'bg-sky-500 text-slate-950 hover:bg-sky-400'
                      : 'bg-slate-800 text-slate-100 hover:bg-sky-500 hover:text-slate-950'
                  }`}
                >
                  <span>{ui.useBoard}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                {onOpenTeardown && (
                  <button
                    type="button"
                    onClick={() => onOpenTeardown(board)}
                    title={hi ? 'Tod Ke Dekho (X-Ray)' : 'Open X-Ray Teardown'}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-700 bg-slate-950 hover:border-sky-400 hover:text-sky-300 text-slate-300 text-xs font-semibold transition-colors whitespace-nowrap"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>X-Ray</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer AI board generator when matches exist */}
      {query.trim().length >= 2 && filtered.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-slate-800">
          <p className="text-xs text-slate-400">
            {hi
              ? `"${query.trim()}" ka koi aur model chahiye? AI se turant pinout banao.`
              : `Looking for a specific variant of "${query.trim()}" not listed above?`}
          </p>
          <button
            type="button"
            disabled={generating}
            onClick={handleGenerateCustomBoard}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-700 bg-slate-900 hover:border-sky-400 text-slate-200 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5 text-sky-400" />
            {generating ? ui.customBoardLoading : ui.askAiCustomBoard}
          </button>
        </div>
      )}
    </div>
  );
};
