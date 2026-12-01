import React, { useState } from 'react';
import { Check, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Play, Zap } from 'lucide-react';
import { getUI, pickLangText } from '../data/translations';
import type {
  AssemblyStep,
  BoardSpec,
  CircuitMission,
  LanguageCode,
  PlacedComponent,
  SimulationResult,
} from '../types/hardware';

interface GuidePanelProps {
  lang: LanguageCode;
  board: BoardSpec;
  mission: CircuitMission | null;
  steps: AssemblyStep[];
  activeStepIndex: number;
  simulation: SimulationResult;
  components: PlacedComponent[];
  onSelectStep: (idx: number) => void;
  onWireStep: (step: AssemblyStep) => void;
}

export const GuidePanel: React.FC<GuidePanelProps> = React.memo(({
  lang,
  board,
  mission,
  steps,
  activeStepIndex,
  simulation,
  components,
  onSelectStep,
  onWireStep,
}) => {
  const ui = getUI(lang);
  const [showWhy, setShowWhy] = useState(false);

  const currentStep = steps[activeStepIndex];
  const isCurrentWired = currentStep ? simulation.completedStepIds.includes(currentStep.id) : false;
  const pct = steps.length > 0 ? Math.round((simulation.completedStepIds.length / steps.length) * 100) : 0;

  return (
    <div className="flex flex-col gap-4 p-4 pb-14 lg:overflow-y-auto lg:h-full text-[#0F2143] dark:text-[#EAE6DD]">
      {/* Mission / Board Header + Progress */}
      <div className="space-y-2 pb-3 border-b border-[#E8E0D1] dark:border-[#20242F]">
        <div className="flex items-center justify-between gap-2 text-xs text-[#4D5E78] dark:text-[#9BA4B5] font-mono tabular-nums">
          <span>{mission ? `Level ${mission.level} · +${mission.xp} XP` : board.shortName}</span>
          {steps.length > 0 && (
            <span className="font-semibold text-[#0F2143] dark:text-[#7EB0FF]">
              {simulation.completedStepIds.length}/{steps.length} wired
            </span>
          )}
        </div>

        <h2 className="text-base font-bold text-[#0F2143] dark:text-[#F5F2EB] leading-snug">
          {mission ? pickLangText(mission.title, lang) : board.name}
        </h2>

        {steps.length > 0 && (
          <div className="h-1.5 w-full rounded-full bg-[#EAE2D3] dark:bg-[#1B1F2A] overflow-hidden">
            <div
              className="h-full bg-[#0F2143] dark:bg-[#5294FF] rounded-full transition-[width] duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        )}
      </div>

      {/* Completion callout */}
      {simulation.allStepsCompleted && simulation.isRunning && !simulation.shortCircuit && (
        <div className="px-3.5 py-2.5 rounded-xl bg-[#E7F6EF] dark:bg-[#0E2E22] border border-[#9FD9BE] dark:border-[#1E6A4C] flex items-center gap-2 text-xs font-semibold text-[#0A6344] dark:text-[#6EE7B7]">
          <Check className="w-4 h-4 shrink-0" />
          <span>{ui.missionCompleteTitle}</span>
        </div>
      )}

      {/* Active Wiring Step Card */}
      {currentStep && (
        <div className="p-4 rounded-xl cc-paper-card border border-[#DDD4C4] dark:border-[#252B38] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-mono font-semibold text-[#B86022] dark:text-[#E59A4B] tabular-nums">
              {ui.stepOf} {activeStepIndex + 1} / {steps.length}
            </span>
            {isCurrentWired && (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0E7D56] dark:text-[#26C485]">
                <Check className="w-3.5 h-3.5" />
                {ui.completedLabel}
              </span>
            )}
          </div>

          <h3 className="text-sm font-semibold text-[#0F2143] dark:text-[#F5F2EB] leading-snug">
            {pickLangText(currentStep.title, lang)}
          </h3>

          {/* Pin A -> Pin B Connection */}
          <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white dark:bg-[#090B0E] border border-[#E2D9C8] dark:border-[#232833] font-mono text-xs text-[#0F2143] dark:text-[#EAE6DD]">
            <span className="truncate">
              {currentStep.from.nodeId === 'board'
                ? board.shortName
                : (components.find((c) => c.instanceId === currentStep.from.nodeId)?.label ??
                    currentStep.from.nodeId)}
              .<strong className="text-[#1E56C5] dark:text-[#6EA6FF]">{currentStep.from.pinId}</strong>
            </span>
            <span className="text-[#B86022] dark:text-[#E59A4B] font-bold">→</span>
            <span className="truncate">
              {currentStep.to.nodeId === 'board'
                ? board.shortName
                : (components.find((c) => c.instanceId === currentStep.to.nodeId)?.label ??
                    currentStep.to.nodeId)}
              .<strong className="text-[#0E7D56] dark:text-[#26C485]">{currentStep.to.pinId}</strong>
            </span>
          </div>

          {/* Collapsible "Why?" info */}
          <button
            type="button"
            onClick={() => setShowWhy((v) => !v)}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#4D5E78] dark:text-[#9BA4B5] hover:text-[#0F2143] dark:hover:text-[#F5F2EB]"
          >
            {showWhy ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            {ui.whyMatters}
          </button>
          {showWhy && (
            <p className="text-xs text-[#334460] dark:text-[#C5CDDB] leading-relaxed bg-white dark:bg-[#0B0D12] p-3 rounded-lg border border-[#E5DEC9] dark:border-[#232833]">
              {pickLangText(currentStep.whyItMatters, lang)}
            </p>
          )}

          {/* Step Action Controls */}
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E5DEC9] dark:border-[#232833]">
            <button
              type="button"
              disabled={isCurrentWired}
              onClick={() => onWireStep(currentStep)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap ${
                isCurrentWired
                  ? 'bg-[#E7F6EF] dark:bg-[#0F2E22] text-[#0E7D56] dark:text-[#26C485] cursor-default'
                  : 'bg-[#0F2143] hover:bg-[#17305F] text-[#FAF7F0] dark:bg-[#5294FF] dark:hover:bg-[#6EA6FF] dark:text-[#07080A] font-bold'
              }`}
            >
              {isCurrentWired ? <Check className="w-3.5 h-3.5" /> : <Zap className="w-3.5 h-3.5" />}
              {isCurrentWired ? ui.completedLabel : ui.wireThisStep}
            </button>

            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label={ui.prevStep}
                disabled={activeStepIndex === 0}
                onClick={() => {
                  setShowWhy(false);
                  onSelectStep(activeStepIndex - 1);
                }}
                className="p-1.5 rounded-lg border border-[#DDD4C4] dark:border-[#262C38] bg-white dark:bg-[#12151D] text-[#3B4B66] dark:text-[#C8D0DF] hover:border-[#0F2143] dark:hover:border-[#5294FF] disabled:opacity-35"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label={ui.nextStep}
                disabled={activeStepIndex >= steps.length - 1}
                onClick={() => {
                  setShowWhy(false);
                  onSelectStep(activeStepIndex + 1);
                }}
                className="p-1.5 rounded-lg border border-[#DDD4C4] dark:border-[#262C38] bg-white dark:bg-[#12151D] text-[#3B4B66] dark:text-[#C8D0DF] hover:border-[#0F2143] dark:hover:border-[#5294FF] disabled:opacity-35"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Clean Step Index List */}
      {steps.length > 0 && (
        <div className="space-y-1">
          {steps.map((s, idx) => {
            const done = simulation.completedStepIds.includes(s.id);
            const active = idx === activeStepIndex;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setShowWhy(false);
                  onSelectStep(idx);
                }}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-xs transition-colors ${
                  active
                    ? 'bg-[#0F2143]/8 dark:bg-[#5294FF]/14 text-[#0F2143] dark:text-[#F5F2EB] font-semibold border border-[#0F2143]/25 dark:border-[#5294FF]/40'
                    : 'hover:bg-[#F5F0E6] dark:hover:bg-[#151822] text-[#3B4B66] dark:text-[#B8C0D0] border border-transparent'
                }`}
              >
                <span className="font-mono text-[11px] tabular-nums w-5 shrink-0 text-[#6B7A94] dark:text-[#788296]">
                  {done ? <Check className="w-3.5 h-3.5 text-[#0E7D56] dark:text-[#26C485]" /> : `0${idx + 1}`}
                </span>
                <span className="truncate flex-1">{pickLangText(s.title, lang)}</span>
                {active && !done && <Play className="w-3 h-3 text-[#B86022] dark:text-[#E59A4B] shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
});
GuidePanel.displayName = 'GuidePanel';

interface PinoutPanelProps {
  board: BoardSpec;
  activeGpioPins: string[];
  onToggleGpio: (pinId: string) => void;
}

const PIN_ROLE_TEXT: Record<string, string> = {
  power: 'text-[#C53045] dark:text-[#F87171]',
  gnd: 'text-[#4D5E78] dark:text-[#9BA4B5]',
  pwm: 'text-[#B86022] dark:text-[#E59A4B]',
  i2c: 'text-[#6D3EC4] dark:text-[#C084FC]',
  uart: 'text-[#0E7490] dark:text-[#22D3EE]',
  analog: 'text-[#0E7D56] dark:text-[#26C485]',
  gpio: 'text-[#1E56C5] dark:text-[#6EA6FF]',
};

/**
 * Dedicated top-level Pinout & Board Specs inspector (replaces redundant nested subtabs).
 */
export const PinoutPanel: React.FC<PinoutPanelProps> = React.memo(({ board, activeGpioPins, onToggleGpio }) => {
  return (
    <div
      data-testid="pinout-inspector"
      className="flex flex-col gap-3.5 p-4 lg:overflow-y-auto lg:h-full text-[#0F2143] dark:text-[#EAE6DD]"
    >
      <div className="space-y-1 pb-3 border-b border-[#E8E0D1] dark:border-[#20242F]">
        <div className="text-xs font-mono text-[#4D5E78] dark:text-[#9BA4B5] tabular-nums">
          {board.mcu} · {board.voltage} · {board.pins.length} pins
        </div>
        <h2 className="text-base font-bold text-[#0F2143] dark:text-[#F5F2EB]">{board.name}</h2>
      </div>

      <div className="divide-y divide-[#EDE6D8] dark:divide-[#1E232E] border-t border-b border-[#EDE6D8] dark:border-[#1E232E]">
        {board.pins.map((pin) => {
          const isHigh = activeGpioPins.includes(pin.id);
          const isToggleable = pin.role === 'gpio' || pin.role === 'pwm';
          return (
            <div key={pin.id} className="flex items-center justify-between gap-2 py-2.5 text-xs">
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className={`font-mono text-xs font-bold shrink-0 w-14 ${
                    PIN_ROLE_TEXT[pin.role] ?? 'text-[#0F2143] dark:text-[#EAE6DD]'
                  }`}
                >
                  {pin.label}
                </span>
                <span className="text-[#4D5E78] dark:text-[#9BA4B5] truncate">
                  {pin.description ?? pin.role.toUpperCase()}
                </span>
              </div>
              {isToggleable && (
                <button
                  type="button"
                  onClick={() => onToggleGpio(pin.id)}
                  className={`px-2.5 py-1 rounded-md font-mono text-[10px] font-semibold shrink-0 border ${
                    isHigh
                      ? 'bg-[#0F2143] text-[#FAF7F0] border-[#0F2143] dark:bg-[#5294FF] dark:text-[#07080A] dark:border-[#5294FF]'
                      : 'bg-[#FAF7F1] dark:bg-[#13161E] text-[#4D5E78] dark:text-[#C8D0DF] border-[#DDD4C4] dark:border-[#262C38] hover:border-[#0F2143] dark:hover:border-[#5294FF]'
                  }`}
                >
                  {isHigh ? 'HIGH' : 'LOW'}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
});
PinoutPanel.displayName = 'PinoutPanel';
