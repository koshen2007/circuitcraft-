import React from 'react';
import { Crosshair, Layers } from 'lucide-react';
import type { BoardSpec, LanguageCode } from '../types/hardware';
import { getEditorialUI } from '../data/translations';
import { soundEngine } from '../engine/soundEngine';

interface QuizAssemblySectionProps {
  board: BoardSpec;
  lang: LanguageCode;
  onStartQuiz: () => void;
  onStartAssemble: () => void;
}

export const QuizAssemblySection: React.FC<QuizAssemblySectionProps> = React.memo(({
  board,
  lang,
  onStartQuiz,
  onStartAssemble,
}) => {
  const ed = getEditorialUI(lang);
  const cleanName = board.name.replace(/\s*\([^)]*\)/g, '');

  return (
    <section
      id="quiz"
      data-testid="quiz-assembly-section"
      className="scroll-mt-16 py-14 sm:py-16 px-4 sm:px-6 border-t border-[#DDD4C4] dark:border-[#1E232E] bg-[#EFE8DB]/45 dark:bg-[#0A0C10]"
    >
      <div className="max-w-[1160px] mx-auto">
        <div className="max-w-2xl">
          <p className="text-[11px] font-mono font-semibold uppercase tracking-[0.16em] text-[#4D5E78] dark:text-[#9BA4B5]">
            {ed.quizEyebrow}
          </p>
          <h2 className="mt-3 font-serif text-3xl sm:text-[42px] leading-[1.12] font-medium tracking-tight text-[#0F2143] dark:text-[#F5F2EB]">
            {ed.quizHeading}
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-[#4D5E78] dark:text-[#9BA4B5]">
            {ed.quizSub}
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Card 1: Find the Part Quiz */}
          <div className="rounded-3xl bg-white dark:bg-[#0E1015] border border-[#DDD4C4] dark:border-[#232833] p-6 sm:p-7 flex flex-col justify-between shadow-[0_8px_24px_rgba(15,33,67,0.05)] dark:shadow-none">
            <div>
              <div className="flex items-center justify-between text-[11px] font-mono font-semibold uppercase tracking-[0.14em] text-[#1E56C5] dark:text-[#5294FF]">
                <span>{ed.quizCardTag}</span>
                <Crosshair className="w-4 h-4" />
              </div>

              <h3 className="mt-3 font-serif text-[24px] leading-snug font-medium text-[#0F2143] dark:text-[#F5F2EB]">
                {ed.quizCardTitle}
              </h3>

              <p className="mt-2.5 text-sm leading-relaxed text-[#4D5E78] dark:text-[#9BA4B5]">
                {ed.quizCardDesc}
              </p>

              <ol className="mt-5 space-y-2.5 text-sm text-[#1D2F50] dark:text-[#DCD8CE]">
                <li className="flex items-baseline gap-3">
                  <span className="font-mono text-xs font-semibold text-[#1E56C5] dark:text-[#5294FF]">1</span>
                  <span>{ed.quizStep1}</span>
                </li>
                <li className="flex items-baseline gap-3">
                  <span className="font-mono text-xs font-semibold text-[#1E56C5] dark:text-[#5294FF]">2</span>
                  <span>{ed.quizStep2}</span>
                </li>
                <li className="flex items-baseline gap-3">
                  <span className="font-mono text-xs font-semibold text-[#1E56C5] dark:text-[#5294FF]">3</span>
                  <span>{ed.quizStep3}</span>
                </li>
              </ol>
            </div>

            <div className="mt-7">
              <button
                type="button"
                data-testid="section-start-quiz-btn"
                onClick={() => {
                  soundEngine.playUiClick();
                  onStartQuiz();
                }}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-full bg-[#0F2143] hover:bg-[#17305F] dark:bg-[#5294FF] dark:hover:bg-[#6BA4FF] text-[#FAF7F1] dark:text-[#07080A] text-xs font-semibold"
              >
                <Crosshair className="w-4 h-4 shrink-0" />
                <span className="truncate">
                  {ed.quizStartPrefix} — {cleanName}
                </span>
              </button>
            </div>
          </div>

          {/* Card 2: Assemble it */}
          <div className="rounded-3xl bg-white dark:bg-[#0E1015] border border-[#DDD4C4] dark:border-[#232833] p-6 sm:p-7 flex flex-col justify-between shadow-[0_8px_24px_rgba(15,33,67,0.05)] dark:shadow-none">
            <div>
              <div className="flex items-center justify-between text-[11px] font-mono font-semibold uppercase tracking-[0.14em] text-[#0E7D56] dark:text-[#26C485]">
                <span>{ed.asmCardTag}</span>
                <Layers className="w-4 h-4" />
              </div>

              <h3 className="mt-3 font-serif text-[24px] leading-snug font-medium text-[#0F2143] dark:text-[#F5F2EB]">
                {ed.asmCardTitle}
              </h3>

              <p className="mt-2.5 text-sm leading-relaxed text-[#4D5E78] dark:text-[#9BA4B5]">
                {ed.asmCardDesc}
              </p>

              <ol className="mt-5 space-y-2.5 text-sm text-[#1D2F50] dark:text-[#DCD8CE]">
                <li className="flex items-baseline gap-3">
                  <span className="font-mono text-xs font-semibold text-[#0E7D56] dark:text-[#26C485]">1</span>
                  <span>{ed.asmStep1}</span>
                </li>
                <li className="flex items-baseline gap-3">
                  <span className="font-mono text-xs font-semibold text-[#0E7D56] dark:text-[#26C485]">2</span>
                  <span>{ed.asmStep2}</span>
                </li>
                <li className="flex items-baseline gap-3">
                  <span className="font-mono text-xs font-semibold text-[#0E7D56] dark:text-[#26C485]">3</span>
                  <span>{ed.asmStep3}</span>
                </li>
              </ol>
            </div>

            <div className="mt-7">
              <button
                type="button"
                data-testid="section-start-assemble-btn"
                onClick={() => {
                  soundEngine.playUiClick();
                  onStartAssemble();
                }}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-full bg-[#0E7D56] hover:bg-[#0B6646] dark:bg-[#26C485] dark:hover:bg-[#35D494] text-white dark:text-[#07080A] text-xs font-semibold"
              >
                <Layers className="w-4 h-4 shrink-0" />
                <span className="truncate">
                  {ed.asmStartPrefix} — {cleanName}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
});
QuizAssemblySection.displayName = 'QuizAssemblySection';
