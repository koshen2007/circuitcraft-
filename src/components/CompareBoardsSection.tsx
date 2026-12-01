import React, { useMemo, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { BoardSpec, LanguageCode } from '../types/hardware';
import { getEditorialUI } from '../data/translations';
import { soundEngine } from '../engine/soundEngine';
import { BoardThumbnail } from './PartThumbnail';

interface CompareBoardsSectionProps {
  boards: BoardSpec[];
  activeBoardId: string;
  lang: LanguageCode;
  onSelectBoard: (board: BoardSpec) => void;
}

type FamilyFilter = 'all' | 'arduino' | 'esp' | 'pi-ai' | 'mobo';

export const CompareBoardsSection: React.FC<CompareBoardsSectionProps> = React.memo(({
  boards,
  activeBoardId,
  lang,
  onSelectBoard,
}) => {
  const ed = getEditorialUI(lang);
  const [familyFilter, setFamilyFilter] = useState<FamilyFilter>('all');

  const filteredBoards = useMemo(() => {
    if (familyFilter === 'all') return boards;
    return boards.filter((b) => {
      if (familyFilter === 'arduino') return b.family === 'Arduino';
      if (familyFilter === 'esp') return b.family.startsWith('Espressif');
      if (familyFilter === 'pi-ai')
        return b.family === 'Raspberry Pi' || b.family === 'STMicroelectronics' || b.family === 'NVIDIA AI';
      return b.category === 'motherboard';
    });
  }, [boards, familyFilter]);

  return (
    <section
      id="compare"
      data-testid="compare-section"
      className="scroll-mt-16 py-14 sm:py-16 px-4 sm:px-6 border-t border-[#DDD4C4] dark:border-[#1E232E]"
    >
      <div className="max-w-[1160px] mx-auto min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6">
          <div>
            <p className="text-[11px] font-mono font-semibold uppercase tracking-[0.16em] text-[#4D5E78] dark:text-[#9BA4B5]">
              {ed.compareEyebrow}
            </p>
            <h2 className="mt-2.5 font-serif text-3xl sm:text-[40px] leading-[1.12] font-medium tracking-tight text-[#0F2143] dark:text-[#F5F2EB]">
              {ed.compareHeading}
            </h2>
          </div>
          <p className="text-sm text-[#4D5E78] dark:text-[#9BA4B5] max-w-sm">
            {ed.compareSub}
          </p>
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5 pb-5">
          {(
            [
              { id: 'all', label: `All Boards (${boards.length})` },
              { id: 'arduino', label: 'Arduino' },
              { id: 'esp', label: 'ESP32 / Wi-Fi' },
              { id: 'pi-ai', label: 'Raspberry Pi · STM32 · AI' },
              { id: 'mobo', label: 'PC Motherboards' },
            ] as const
          ).map((f) => {
            const active = familyFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  setFamilyFilter(f.id);
                }}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                  active
                    ? 'bg-[#0F2143] text-[#FAF7F1] border-[#0F2143] dark:bg-[#5294FF] dark:text-[#07080A] dark:border-[#5294FF]'
                    : 'bg-white dark:bg-[#0E1015] text-[#4D5E78] dark:text-[#9BA4B5] border-[#DDD4C4] dark:border-[#232833] hover:text-[#0F2143] dark:hover:text-[#F5F2EB]'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>

        <div className="rounded-3xl bg-white dark:bg-[#0E1015] border border-[#DDD4C4] dark:border-[#232833] overflow-hidden shadow-[0_8px_24px_rgba(15,33,67,0.04)] dark:shadow-none">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E6DEC9] dark:border-[#1F2430] bg-[#FAF7F1] dark:bg-[#12151D] text-[10px] font-mono font-semibold uppercase tracking-[0.14em] text-[#4D5E78] dark:text-[#9BA4B5]">
                  <th className="py-3.5 pl-5 pr-4">{ed.colBoard}</th>
                  <th className="py-3.5 px-4">{ed.colMcu}</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">{ed.colClock}</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">{ed.colLogic}</th>
                  <th className="py-3.5 px-4">{ed.colConnectivity}</th>
                  <th className="py-3.5 pl-4 pr-5 text-right whitespace-nowrap">{ed.colPins}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE8DB] dark:divide-[#1A1F2A]">
                {filteredBoards.map((board) => {
                  const isActive = board.id === activeBoardId;
                  return (
                    <tr
                      key={board.id}
                      data-testid={`compare-row-${board.id}`}
                      onClick={() => {
                        soundEngine.playUiClick();
                        onSelectBoard(board);
                      }}
                      className={`group cursor-pointer transition-colors ${
                        isActive
                          ? 'bg-[#EEF4FC] dark:bg-[#152036]'
                          : 'hover:bg-[#FAF7F1] dark:hover:bg-[#141821]'
                      }`}
                    >
                      <td className="py-3 pl-5 pr-4">
                        <div className="flex items-center gap-3.5 min-w-[260px]">
                          <div className="shrink-0 flex items-center justify-center w-[56px] h-[42px]">
                            <BoardThumbnail board={board} size={46} frameless />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-[13.5px] font-semibold whitespace-nowrap text-[#0F2143] dark:text-[#F5F2EB] group-hover:text-[#1E56C5] dark:group-hover:text-[#5294FF]">
                                {board.shortName}
                              </span>
                              {isActive && (
                                <span className="whitespace-nowrap shrink-0 text-[9.5px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-[#0F2143] text-[#FAF7F1] dark:bg-[#5294FF] dark:text-[#07080A]">
                                  {ed.onBenchBadge}
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-[#62738E] dark:text-[#848E9F]">
                              {board.family}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#2B3E5E] dark:text-[#CBD3E0] min-w-[180px]">
                        {board.mcu}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-mono text-[#0F2143] dark:text-[#F5F2EB] whitespace-nowrap tabular-nums">
                        {board.clock}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-mono text-[#0F2143] dark:text-[#F5F2EB] whitespace-nowrap tabular-nums">
                        {board.logicVoltage}V
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#4D5E78] dark:text-[#9BA4B5] min-w-[190px]">
                        {board.connectivity}
                      </td>
                      <td className="py-3.5 pl-4 pr-5 text-right whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-[#0F2143] dark:text-[#F5F2EB] tabular-nums">
                          {board.pins.length}
                          <ArrowUpRight className="w-3.5 h-3.5 text-[#7A8BA6] dark:text-[#6B768B] group-hover:text-[#1E56C5] dark:group-hover:text-[#5294FF]" />
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
});
CompareBoardsSection.displayName = 'CompareBoardsSection';
