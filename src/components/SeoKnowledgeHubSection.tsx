import React, { useState } from 'react';
import { ArrowUpRight, ChevronDown, Cpu, FlaskConical, HelpCircle, Sparkles } from 'lucide-react';
import type { BoardSpec, CircuitMission, LanguageCode } from '../types/hardware';
import { pickLangText } from '../data/translations';
import { getBoardPath, getProjectPath, SEO_FAQS } from '../engine/seoRoutes';

interface SeoKnowledgeHubSectionProps {
  boards: BoardSpec[];
  missions: CircuitMission[];
  activeBoardId: string;
  activeMissionId: string | null;
  lang: LanguageCode;
  onOpenBoard: (board: BoardSpec) => void;
  onOpenMission: (mission: CircuitMission) => void;
}

export const SeoKnowledgeHubSection: React.FC<SeoKnowledgeHubSectionProps> = React.memo(({
  boards,
  missions,
  activeBoardId,
  activeMissionId,
  lang,
  onOpenBoard,
  onOpenMission,
}) => {
  const [openFaqId, setOpenFaqId] = useState<string>(SEO_FAQS[0]?.id ?? '');
  const isHi = lang === 'hinglish' || lang === 'hi' || lang === 'ur' || lang === 'mr' || lang === 'gu';

  return (
    <section
      id="faq"
      data-testid="seo-hub-section"
      className="scroll-mt-16 py-14 sm:py-16 px-4 sm:px-6 border-t border-[#DDD4C4] dark:border-[#1E232E] bg-[#F7F3EA]/55 dark:bg-[#090B10]"
    >
      <div className="max-w-[1160px] mx-auto min-w-0 space-y-12">
        {/* Editorial Platform Authority Block */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 min-w-0">
            <p className="text-[11px] font-mono font-semibold uppercase tracking-[0.16em] text-[#4D5E78] dark:text-[#9BA4B5] inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#1E56C5] dark:text-[#5294FF]" />
              <span>05 — DIRECTORY &amp; FAQ · CIRCUIT CRAFT</span>
            </p>
            <h2 className="mt-3 font-serif text-3xl sm:text-[40px] leading-[1.12] font-medium tracking-tight text-[#0F2143] dark:text-[#F5F2EB]">
              {isHi
                ? 'CircuitCraft (Circuit Craft): Hardware & 3D PCB Workbench'
                : 'About CircuitCraft (Circuit Craft): Online 3D Hardware Lab'}
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#344663] dark:text-[#A5AEBE]">
              {isHi
                ? 'CircuitCraft (Circuit Craft) ek free browser-based 3D PCB aur circuit simulator hai jahan students, makers aur engineers bina hardware kharide Arduino Uno R4 WiFi, ESP32, Raspberry Pi 5, STM32F4, transistors aur sensors ko practically wire aur simulate kar sakte hain.'
                : 'CircuitCraft (also styled Circuit Craft) brings realistic 3D board teardowns, live pinout inspection, electrical circuit simulation, and C / C++ / Python hardware coding into one fast browser studio — zero downloads or expensive hardware kits needed.'}
            </p>
            <div className="mt-6 grid grid-cols-3 gap-3">
              <div className="rounded-2xl bg-white dark:bg-[#0E1015] border border-[#DDD4C4] dark:border-[#232833] p-3.5">
                <div className="font-serif text-2xl font-semibold text-[#0F2143] dark:text-[#F5F2EB]">
                  {boards.length}
                </div>
                <div className="mt-0.5 text-[11px] font-mono text-[#62738E] dark:text-[#8E98AA]">
                  3D Boards
                </div>
              </div>
              <div className="rounded-2xl bg-white dark:bg-[#0E1015] border border-[#DDD4C4] dark:border-[#232833] p-3.5">
                <div className="font-serif text-2xl font-semibold text-[#0F2143] dark:text-[#F5F2EB]">
                  {missions.length}+
                </div>
                <div className="mt-0.5 text-[11px] font-mono text-[#62738E] dark:text-[#8E98AA]">
                  Live Missions
                </div>
              </div>
              <div className="rounded-2xl bg-white dark:bg-[#0E1015] border border-[#DDD4C4] dark:border-[#232833] p-3.5">
                <div className="font-serif text-2xl font-semibold text-[#0F2143] dark:text-[#F5F2EB]">
                  12
                </div>
                <div className="mt-0.5 text-[11px] font-mono text-[#62738E] dark:text-[#8E98AA]">
                  Languages
                </div>
              </div>
            </div>
          </div>

          {/* Crawl-Friendly Internal Directory Links */}
          <div className="lg:col-span-7 min-w-0 space-y-6">
            <div className="rounded-3xl bg-white dark:bg-[#0E1015] border border-[#DDD4C4] dark:border-[#232833] p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#EFE8DB] dark:border-[#1E232E]">
                <h3 className="inline-flex items-center gap-2 text-xs font-mono font-semibold uppercase tracking-[0.14em] text-[#0F2143] dark:text-[#F5F2EB]">
                  <Cpu className="w-4 h-4 text-[#1E56C5] dark:text-[#5294FF]" />
                  <span>{isHi ? 'Supported Boards & Pinouts' : '3D Boards & Pinout Pages'}</span>
                </h3>
                <span className="text-[11px] font-mono text-[#62738E] dark:text-[#8E98AA]">
                  {boards.length} boards
                </span>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {boards.map((board) => {
                  const href = getBoardPath(board.id);
                  const isActive = board.id === activeBoardId;
                  return (
                    <a
                      key={board.id}
                      href={href}
                      onClick={(e) => {
                        e.preventDefault();
                        onOpenBoard(board);
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                        isActive
                          ? 'bg-[#0F2143] text-[#FAF7F1] border-[#0F2143] dark:bg-[#5294FF] dark:text-[#07080A] dark:border-[#5294FF] font-semibold'
                          : 'bg-[#FAF7F1] dark:bg-[#131722] text-[#2B3E5E] dark:text-[#CBD3E0] border-[#DDD4C4] dark:border-[#242B3A] hover:border-[#1E56C5] dark:hover:border-[#5294FF] hover:text-[#0F2143] dark:hover:text-white'
                      }`}
                    >
                      <span>{board.shortName}</span>
                      <ArrowUpRight className="w-3 h-3 opacity-65" />
                    </a>
                  );
                })}
              </div>
            </div>

            <div className="rounded-3xl bg-white dark:bg-[#0E1015] border border-[#DDD4C4] dark:border-[#232833] p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#EFE8DB] dark:border-[#1E232E]">
                <h3 className="inline-flex items-center gap-2 text-xs font-mono font-semibold uppercase tracking-[0.14em] text-[#0F2143] dark:text-[#F5F2EB]">
                  <FlaskConical className="w-4 h-4 text-[#0E7D56] dark:text-[#26C485]" />
                  <span>{isHi ? 'Guided Circuit Projects' : 'Guided Circuit & Wiring Guides'}</span>
                </h3>
                <span className="text-[11px] font-mono text-[#62738E] dark:text-[#8E98AA]">
                  {missions.length} projects
                </span>
              </div>
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
                {missions.map((mission) => {
                  const href = getProjectPath(mission.id);
                  const isActive = mission.id === activeMissionId;
                  return (
                    <a
                      key={mission.id}
                      href={href}
                      onClick={(e) => {
                        e.preventDefault();
                        onOpenMission(mission);
                      }}
                      className={`group min-w-0 flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl text-xs border transition-colors ${
                        isActive
                          ? 'bg-[#EEF4FC] dark:bg-[#16233B] text-[#0F2143] dark:text-[#86B4FF] border-[#93B4F5] dark:border-[#305496] font-semibold'
                          : 'bg-[#FAF7F1]/80 dark:bg-[#131722] text-[#2B3E5E] dark:text-[#CBD3E0] border-[#E6DEC9] dark:border-[#222836] hover:border-[#1E56C5] dark:hover:border-[#5294FF]'
                      }`}
                    >
                      <span className="truncate">{pickLangText(mission.title, lang)}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 shrink-0 opacity-60 group-hover:opacity-100" />
                    </a>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Interactive FAQ Accordion (Synced cleanly with FAQPage JSON-LD) */}
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <p className="text-[11px] font-mono font-semibold uppercase tracking-[0.16em] text-[#4D5E78] dark:text-[#9BA4B5] inline-flex items-center gap-1.5">
                <HelpCircle className="w-3.5 h-3.5 text-[#1E56C5] dark:text-[#5294FF]" />
                <span>Frequently Asked Questions</span>
              </p>
              <h2 className="mt-2 font-serif text-2xl sm:text-3xl font-medium tracking-tight text-[#0F2143] dark:text-[#F5F2EB]">
                {isHi
                  ? 'CircuitCraft ke baare me common sawaal'
                  : 'Everything you need to know about CircuitCraft'}
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {SEO_FAQS.map((faq) => {
              const isOpen = openFaqId === faq.id;
              return (
                <div
                  key={faq.id}
                  className="rounded-2xl bg-white dark:bg-[#0E1015] border border-[#DDD4C4] dark:border-[#232833] overflow-hidden"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqId((cur) => (cur === faq.id ? '' : faq.id))}
                    className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left"
                  >
                    <h3 className="text-sm font-semibold text-[#0F2143] dark:text-[#F5F2EB] leading-snug">
                      {faq.question}
                    </h3>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 text-[#4D5E78] dark:text-[#9BA4B5] transition-transform ${
                        isOpen ? 'rotate-180 text-[#1E56C5] dark:text-[#5294FF]' : ''
                      }`}
                    />
                  </button>
                  <div className={`${isOpen ? 'block' : 'hidden'} px-5 pb-4 text-xs sm:text-[13px] leading-relaxed text-[#4D5E78] dark:text-[#A5AEBE]`}>
                    {faq.answer}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
});
SeoKnowledgeHubSection.displayName = 'SeoKnowledgeHubSection';
