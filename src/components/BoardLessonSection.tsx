import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  Copy,
  Play,
} from 'lucide-react';
import type { BoardSpec, LanguageCode } from '../types/hardware';
import { getBoardAnatomy, pickEditorialText } from '../data/boardAnatomy';
import { getEditorialUI, getUI } from '../data/translations';
import { soundEngine } from '../engine/soundEngine';

interface BoardLessonSectionProps {
  board: BoardSpec;
  lang: LanguageCode;
  onInspectPartIn3D: (partId: string) => void;
  onLoadCodeToWorkbench: (code: string, language: string) => void;
  onLaunchMissionId: (missionId?: string) => void;
}

const PIN_ROLE_META: Record<string, { label: string; dot: string; text: string }> = {
  power: { label: 'Power (3.3V / 5V / 12V)', dot: 'bg-[#C53045] dark:bg-[#F25769]', text: 'text-[#C53045] dark:text-[#F25769]' },
  gnd: { label: 'Ground (GND 0V)', dot: 'bg-[#334155] dark:bg-[#94A3B8]', text: 'text-[#334155] dark:text-[#94A3B8]' },
  gpio: { label: 'Digital I/O', dot: 'bg-[#1E56C5] dark:bg-[#5294FF]', text: 'text-[#1E56C5] dark:text-[#5294FF]' },
  pwm: { label: 'PWM (~)', dot: 'bg-[#B86022] dark:bg-[#E59A4B]', text: 'text-[#B86022] dark:text-[#E59A4B]' },
  analog: { label: 'Analog ADC', dot: 'bg-[#0E7D56] dark:bg-[#26C485]', text: 'text-[#0E7D56] dark:text-[#26C485]' },
  i2c: { label: 'I2C (SDA / SCL)', dot: 'bg-[#7C3AED] dark:bg-[#A78BFA]', text: 'text-[#7C3AED] dark:text-[#A78BFA]' },
  spi: { label: 'SPI Bus', dot: 'bg-[#0891B2] dark:bg-[#22D3EE]', text: 'text-[#0891B2] dark:text-[#22D3EE]' },
  uart: { label: 'UART Serial', dot: 'bg-[#0F766E] dark:bg-[#2DD4BF]', text: 'text-[#0F766E] dark:text-[#2DD4BF]' },
};

export const BoardLessonSection: React.FC<BoardLessonSectionProps> = ({
  board,
  lang,
  onInspectPartIn3D,
  onLoadCodeToWorkbench,
  onLaunchMissionId,
}) => {
  const ed = getEditorialUI(lang);
  const ui = getUI(lang);
  const profile = getBoardAnatomy(board);
  const [copied, setCopied] = useState(false);

  const handleCopyCode = () => {
    soundEngine.playUiClick();
    navigator.clipboard?.writeText(profile.firstCode.code).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const cleanName = board.name.replace(/\s*\([^)]*\)/g, '');

  return (
    <section
      id="lesson"
      data-testid="lesson-section"
      className="scroll-mt-16 py-20 sm:py-24 px-4 sm:px-6 border-t border-[#DDD4C4] dark:border-[#1E232E]"
    >
      <div className="max-w-[1040px] mx-auto">
        {/* Chapter Header */}
        <div className="pb-10 border-b border-[#DDD4C4] dark:border-[#1E232E]">
          <p className="text-[11px] font-mono font-semibold uppercase tracking-[0.16em] text-[#4D5E78] dark:text-[#9BA4B5]">
            {ed.lessonEyebrow}
          </p>
          <h2 className="mt-3 font-serif text-3xl sm:text-[42px] leading-[1.12] font-medium tracking-tight text-[#0F2143] dark:text-[#F5F2EB]">
            {cleanName}:{' '}
            <span className="text-[#4D5E78] dark:text-[#9BA4B5] font-normal">
              {ed.lessonWhatToKnow}
            </span>
          </h2>
        </div>

        {/* 1. In Short */}
        <div className="py-10 border-b border-[#E6DEC9] dark:border-[#1C212C] grid grid-cols-1 md:grid-cols-12 gap-6">
          <div className="md:col-span-4">
            <h3 className="text-xs font-mono font-semibold uppercase tracking-[0.14em] text-[#4D5E78] dark:text-[#9BA4B5]">
              {ed.lessonInShort}
            </h3>
          </div>
          <div className="md:col-span-8">
            <p className="text-[16px] leading-[1.7] text-[#1D2F50] dark:text-[#E6E2D9]">
              {pickEditorialText(profile.inShort, lang)}
            </p>
          </div>
        </div>

        {/* 2. Specs Datasheet */}
        <div className="py-10 border-b border-[#E6DEC9] dark:border-[#1C212C] grid grid-cols-1 md:grid-cols-12 gap-6">
          <div className="md:col-span-4">
            <h3 className="text-xs font-mono font-semibold uppercase tracking-[0.14em] text-[#4D5E78] dark:text-[#9BA4B5]">
              {ed.lessonSpecs}
            </h3>
            <p className="mt-2 text-xs text-[#62738E] dark:text-[#848E9F]">
              {ed.lessonSpecsSub}
            </p>
          </div>
          <div className="md:col-span-8">
            <dl className="divide-y divide-[#E6DEC9] dark:divide-[#1C212C] border-t border-b border-[#E6DEC9] dark:border-[#1C212C]">
              {profile.specs.map((spec) => (
                <div key={spec.label} className="py-3 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4 items-baseline">
                  <dt className="sm:col-span-4 text-xs font-mono text-[#4D5E78] dark:text-[#9BA4B5]">
                    {spec.label}
                  </dt>
                  <dd className="sm:col-span-8 text-[14px] font-medium text-[#0F2143] dark:text-[#F5F2EB] tabular-nums">
                    {spec.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        {/* 3. What's on the board (Interactive! Clicking any part flies the 3D Hero camera straight to it) */}
        <div className="py-10 border-b border-[#E6DEC9] dark:border-[#1C212C] grid grid-cols-1 md:grid-cols-12 gap-6">
          <div className="md:col-span-4">
            <h3 className="text-xs font-mono font-semibold uppercase tracking-[0.14em] text-[#4D5E78] dark:text-[#9BA4B5]">
              {ed.lessonWhatsOnBoard}
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#62738E] dark:text-[#848E9F]">
              {ed.lessonWhatsOnBoardSub}
            </p>
          </div>
          <div className="md:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5">
            {profile.parts.map((part, idx) => (
              <button
                key={part.id}
                type="button"
                data-testid={`lesson-part-${part.id}`}
                onClick={() => {
                  soundEngine.playUiClick();
                  onInspectPartIn3D(part.id);
                }}
                className="group text-left flex items-start gap-3 pb-4 border-b border-[#EAE2D3] dark:border-[#1A1F2A] hover:border-[#0F2143] dark:hover:border-[#5294FF] transition-colors"
              >
                <span className="mt-0.5 text-[11px] font-mono font-semibold text-[#1E56C5] dark:text-[#5294FF] tabular-nums shrink-0 w-5">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[14px] font-semibold text-[#0F2143] dark:text-[#F5F2EB] group-hover:text-[#1E56C5] dark:group-hover:text-[#5294FF]">
                      {part.name}
                    </span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-[#7A8BA6] dark:text-[#6B768B] group-hover:text-[#1E56C5] dark:group-hover:text-[#5294FF] shrink-0" />
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#4D5E78] dark:text-[#9BA4B5] line-clamp-2">
                    {pickEditorialText(part.description, lang)}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* 4. Strengths & Pitfalls */}
        <div className="py-10 border-b border-[#E6DEC9] dark:border-[#1C212C] grid grid-cols-1 md:grid-cols-12 gap-6">
          <div className="md:col-span-4">
            <h3 className="text-xs font-mono font-semibold uppercase tracking-[0.14em] text-[#4D5E78] dark:text-[#9BA4B5]">
              {ed.lessonStrengthsTitle}
            </h3>
          </div>
          <div className="md:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-8">
            <div>
              <p className="text-[11px] font-mono font-semibold uppercase tracking-[0.12em] text-[#0E7D56] dark:text-[#26C485] mb-3">
                {ed.lessonStrengths}
              </p>
              <ul className="space-y-3">
                {profile.strengths.map((item, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-[13.5px] leading-relaxed text-[#1D2F50] dark:text-[#DCD8CE]">
                    <Check className="w-4 h-4 text-[#0E7D56] dark:text-[#26C485] shrink-0 mt-0.5" />
                    <span>{pickEditorialText(item, lang)}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="text-[11px] font-mono font-semibold uppercase tracking-[0.12em] text-[#B86022] dark:text-[#E59A4B] mb-3">
                {ed.lessonWatchOut}
              </p>
              <ul className="space-y-3">
                {profile.watchOut.map((item, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-[13.5px] leading-relaxed text-[#1D2F50] dark:text-[#DCD8CE]">
                    <AlertTriangle className="w-4 h-4 text-[#B86022] dark:text-[#E59A4B] shrink-0 mt-0.5" />
                    <span>{pickEditorialText(item, lang)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* 5. Interactive Pinout Reference */}
        <div className="py-10 border-b border-[#E6DEC9] dark:border-[#1C212C] grid grid-cols-1 md:grid-cols-12 gap-6">
          <div className="md:col-span-4">
            <h3 className="text-xs font-mono font-semibold uppercase tracking-[0.14em] text-[#4D5E78] dark:text-[#9BA4B5]">
              {ed.lessonPinout}
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#62738E] dark:text-[#848E9F]">
              {ed.lessonPinoutSub}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {Object.entries(PIN_ROLE_META).map(([role, meta]) => {
                if (!board.pins.some((p) => p.role === role)) return null;
                return (
                  <span
                    key={role}
                    className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#4D5E78] dark:text-[#9BA4B5]"
                  >
                    <span className={`w-2 h-2 rounded-full ${meta.dot}`} />
                    {meta.label}
                  </span>
                );
              })}
            </div>
          </div>
          <div className="md:col-span-8">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {board.pins.map((pin) => {
                const meta = PIN_ROLE_META[pin.role] ?? PIN_ROLE_META.gpio;
                return (
                  <div
                    key={pin.id}
                    className="px-3 py-2 rounded-xl bg-white dark:bg-[#0E1015] border border-[#E2D9C9] dark:border-[#1E232E] flex items-start gap-2"
                  >
                    <span className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${meta.dot}`} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-xs font-semibold text-[#0F2143] dark:text-[#F5F2EB]">
                          {pin.label}
                        </span>
                        {pin.voltage !== undefined && (
                          <span className="text-[10px] font-mono text-[#62738E] dark:text-[#848E9F]">
                            {pin.voltage}V
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[#4D5E78] dark:text-[#9BA4B5] truncate" title={pin.description}>
                        {pin.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* 6. First Code */}
        <div className="py-10 border-b border-[#E6DEC9] dark:border-[#1C212C] grid grid-cols-1 md:grid-cols-12 gap-6">
          <div className="md:col-span-4">
            <h3 className="text-xs font-mono font-semibold uppercase tracking-[0.14em] text-[#4D5E78] dark:text-[#9BA4B5]">
              {ed.lessonFirstCode}
            </h3>
            <p className="mt-2 text-sm font-semibold text-[#0F2143] dark:text-[#F5F2EB]">
              {profile.firstCode.title}
            </p>
            <p className="mt-1 text-xs text-[#62738E] dark:text-[#848E9F]">
              {profile.firstCode.language}
            </p>
          </div>
          <div className="md:col-span-8">
            <div className="rounded-2xl overflow-hidden border border-[#1E355E] dark:border-[#232833] bg-[#0B1730] dark:bg-[#0B0D12] text-[#F5F2EB]">
              <div className="px-4 py-2.5 border-b border-[#1A2D52] dark:border-[#1B202C] flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono text-[#9BB0D4] dark:text-[#8A94A6]">
                  {profile.firstCode.language}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#15284B] hover:bg-[#1E3663] dark:bg-[#181C25] dark:hover:bg-[#232936] text-[11px] font-medium text-[#E6ECF7]"
                  >
                    {copied ? <Check className="w-3 h-3 text-[#26C485]" /> : <Copy className="w-3 h-3" />}
                    <span>{copied ? ui.copied : ui.copyCode}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playUiClick();
                      onLoadCodeToWorkbench(profile.firstCode.code, profile.firstCode.language);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#26C485] hover:bg-[#32D494] text-[#07080A] text-[11px] font-semibold"
                  >
                    <Play className="w-3 h-3 fill-current" />
                    <span>{ed.lessonTryWorkbench}</span>
                  </button>
                </div>
              </div>
              <pre className="p-4 text-[13px] leading-relaxed font-mono overflow-x-auto text-[#EBF1FB]">
                <code>{profile.firstCode.code}</code>
              </pre>
            </div>
          </div>
        </div>

        {/* 7. Where it shines */}
        <div className="py-10 border-b border-[#E6DEC9] dark:border-[#1C212C] grid grid-cols-1 md:grid-cols-12 gap-6">
          <div className="md:col-span-4">
            <h3 className="text-xs font-mono font-semibold uppercase tracking-[0.14em] text-[#4D5E78] dark:text-[#9BA4B5]">
              {ed.lessonWhereShines}
            </h3>
          </div>
          <div className="md:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-6">
            {profile.whereItShines.map((proj, idx) => (
              <div key={proj.title} className="flex flex-col justify-between gap-2">
                <div>
                  <span className="text-[11px] font-mono text-[#1E56C5] dark:text-[#5294FF] font-semibold">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <h4 className="mt-1 text-[15px] font-semibold text-[#0F2143] dark:text-[#F5F2EB]">
                    {proj.title}
                  </h4>
                  <p className="mt-1 text-xs leading-relaxed text-[#4D5E78] dark:text-[#9BA4B5]">
                    {pickEditorialText(proj.detail, lang)}
                  </p>
                </div>
                {proj.missionId && (
                  <button
                    type="button"
                    onClick={() => onLaunchMissionId(proj.missionId)}
                    className="self-start inline-flex items-center gap-1 text-xs font-semibold text-[#1E56C5] dark:text-[#5294FF] hover:underline"
                  >
                    <span>{ed.lessonOpenMission}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* 8. Facts Pull-Quotes */}
        <div className="pt-10 grid grid-cols-1 md:grid-cols-12 gap-6">
          <div className="md:col-span-4">
            <h3 className="text-xs font-mono font-semibold uppercase tracking-[0.14em] text-[#4D5E78] dark:text-[#9BA4B5]">
              {ed.lessonGoodToKnow}
            </h3>
          </div>
          <div className="md:col-span-8 divide-y divide-[#E6DEC9] dark:divide-[#1C212C]">
            {profile.facts.map((fact, idx) => (
              <p
                key={idx}
                className={`${idx === 0 ? 'pb-5' : 'py-5'} font-serif text-[19px] leading-[1.55] text-[#0F2143] dark:text-[#F5F2EB]`}
              >
                “{pickEditorialText(fact, lang)}”
              </p>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
