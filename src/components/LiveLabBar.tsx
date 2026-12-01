import React from 'react';
import { Repeat, Square } from 'lucide-react';
import { getComponentSpec } from '../data/components';
import type { BoardSpec, PlacedComponent } from '../types/hardware';

interface LiveLabBarProps {
  board: BoardSpec;
  components: PlacedComponent[];
  activeGpioPins: string[];
  codeLoopLabel: string | null;
  onStopCodeLoop: () => void;
  onToggleGpio: (pinId: string) => void;
  onUpdateControl: (instanceId: string, val: number) => void;
}

/**
 * Compact 1-row Live Controls Bar mounted beneath the 2D/3D stage.
 */
export const LiveLabBar: React.FC<LiveLabBarProps> = React.memo(({
  board,
  components,
  activeGpioPins,
  codeLoopLabel,
  onStopCodeLoop,
  onToggleGpio,
  onUpdateControl,
}) => {
  const interactiveParts = components.filter((c) => Boolean(getComponentSpec(c.typeId).interactiveControl));
  const quickGpios = board.pins.filter((p) => p.role === 'gpio' || p.role === 'pwm').slice(0, 6);

  return (
    <div
      data-testid="live-lab-bar"
      className="flex flex-wrap items-center justify-between gap-2.5 px-3.5 sm:px-4 py-2.5 border-t border-[#E5DEC9] dark:border-[#232833] bg-[#FAF7F1] dark:bg-[#0C0E13] text-xs"
    >
      <div className="flex flex-wrap items-center gap-3 flex-1 min-w-0">
        {interactiveParts.length > 0 ? (
          interactiveParts.slice(0, 2).map((comp) => {
            const ctrl = getComponentSpec(comp.typeId).interactiveControl;
            if (!ctrl) return null;

            if (ctrl.kind === 'toggle') {
              const on = comp.controlValue > 0;
              return (
                <div key={comp.instanceId} className="inline-flex items-center gap-2">
                  <span className="font-medium text-[#2A3B59] dark:text-[#D7DCE6] whitespace-nowrap">
                    {comp.label}
                  </span>
                  <button
                    type="button"
                    onClick={() => onUpdateControl(comp.instanceId, on ? 0 : 1)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap border ${
                      on
                        ? 'bg-[#0E7D56] text-white border-[#0E7D56] dark:bg-[#26C485] dark:text-[#07080A] dark:border-[#26C485]'
                        : 'bg-white dark:bg-[#141720] border-[#DDD4C4] dark:border-[#282E3D] text-[#3B4B66] dark:text-[#C8D0DF] hover:border-[#0F2143] dark:hover:border-[#4B556B]'
                    }`}
                  >
                    {on ? 'ON' : 'OFF'}
                  </button>
                </div>
              );
            }

            return (
              <div key={comp.instanceId} className="flex items-center gap-2.5 min-w-[180px] max-w-[260px] flex-1">
                <label
                  htmlFor={`live-bar-${comp.instanceId}`}
                  className="font-medium text-[#2A3B59] dark:text-[#D7DCE6] whitespace-nowrap shrink-0"
                >
                  {ctrl.label}:
                </label>
                <input
                  id={`live-bar-${comp.instanceId}`}
                  data-testid={`live-slider-${comp.typeId}`}
                  type="range"
                  min={ctrl.min ?? 0}
                  max={ctrl.max ?? 100}
                  value={comp.controlValue}
                  onChange={(e) => onUpdateControl(comp.instanceId, Number(e.target.value))}
                  className="w-full accent-[#0F2143] dark:accent-[#5294FF] cursor-pointer"
                />
                <span className="font-mono font-semibold text-[#0F2143] dark:text-[#7EB0FF] tabular-nums whitespace-nowrap shrink-0">
                  {comp.controlValue}
                  {ctrl.unit ? ` ${ctrl.unit}` : ''}
                </span>
              </div>
            );
          })
        ) : (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-[#4D5E78] dark:text-[#8E98AA] mr-1">
              Quick GPIO
            </span>
            {quickGpios.map((pin) => {
              const high = activeGpioPins.includes(pin.id);
              return (
                <button
                  key={pin.id}
                  type="button"
                  onClick={() => onToggleGpio(pin.id)}
                  className={`px-2 py-1 rounded-md font-mono text-[11px] font-semibold border whitespace-nowrap ${
                    high
                      ? 'bg-[#0F2143] text-[#FAF7F0] border-[#0F2143] dark:bg-[#5294FF] dark:text-[#07080A] dark:border-[#5294FF]'
                      : 'bg-white dark:bg-[#13161E] text-[#3B4B66] dark:text-[#C8D0DF] border-[#DDD4C4] dark:border-[#242A37] hover:border-[#0F2143] dark:hover:border-[#5294FF]'
                  }`}
                >
                  {pin.label} {high ? '1' : '0'}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {codeLoopLabel && (
        <div className="flex items-center gap-2 shrink-0">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold text-[#0E7D56] dark:text-[#26C485]">
            <Repeat className="w-3.5 h-3.5" />
            Loop: {codeLoopLabel}
          </span>
          <button
            type="button"
            data-testid="stop-code-loop-btn"
            onClick={onStopCodeLoop}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#C53045] hover:bg-[#AE273A] text-white text-[11px] font-semibold whitespace-nowrap"
          >
            <Square className="w-3 h-3" />
            Stop Loop
          </button>
        </div>
      )}
    </div>
  );
});
LiveLabBar.displayName = 'LiveLabBar';
