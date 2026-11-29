import React from 'react';
import { Keyboard, X } from 'lucide-react';
import type { LanguageCode } from '../types/hardware';

interface ShortcutsModalProps {
  open: boolean;
  lang: LanguageCode;
  onClose: () => void;
}

const SHORTCUTS: Array<{ keys: string[]; en: string; hi: string }> = [
  { keys: ['Ctrl / ⌘', 'K'], en: 'Open Hardware & Live Google Search', hi: 'Hardware aur Google Search kholein' },
  { keys: ['Ctrl / ⌘', 'Z'], en: 'Undo last part or wire edit', hi: 'Pichhla wire ya part badlaav Undo karein' },
  { keys: ['Ctrl / ⌘', 'Y'], en: 'Redo undone workbench edit', hi: 'Undo kiya gaya change Redo karein' },
  { keys: ['R'], en: 'Rotate selected component 90°', hi: 'Selected component 90° ghumayein' },
  { keys: ['Delete'], en: 'Remove selected component & its wires', hi: 'Selected part aur uske wires hatayein' },
  { keys: ['+', '-', '0'], en: 'Zoom in, zoom out, or reset 2D view', hi: '2D canvas zoom in / out / reset' },
  { keys: ['Esc'], en: 'Cancel active wiring or close modals', hi: 'Active wiring rokein ya modal band karein' },
  { keys: ['?'], en: 'Open this keyboard shortcuts guide', hi: 'Keyboard shortcuts guide kholein' },
];

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({ open, lang, onClose }) => {
  if (!open) return null;
  const isHi = lang === 'hinglish' || lang === 'hi' || lang === 'ur' || lang === 'mr' || lang === 'gu';

  return (
    <div
      data-testid="shortcuts-modal"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#0F2143]/45 dark:bg-black/75 flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-[#FAF7F1] dark:bg-[#0E1015] border border-[#DDD4C4] dark:border-[#262D3B] shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-3.5 bg-white dark:bg-[#131720] border-b border-[#E6DEC9] dark:border-[#212735] flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#0F2143] dark:text-[#F5F2EB]">
            <Keyboard className="w-4 h-4 text-[#1E56C5] dark:text-[#5294FF]" />
            <span>{isHi ? 'Keyboard Shortcuts' : 'Keyboard Shortcuts'}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shortcuts modal"
            className="p-1.5 rounded-lg text-[#4D5E78] dark:text-[#9BA4B5] hover:bg-[#EFE8DB] dark:hover:bg-[#1D2330]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 divide-y divide-[#ECE4D6] dark:divide-[#1E2432]">
          {SHORTCUTS.map((item) => (
            <div key={item.keys.join('+')} className="py-2.5 flex items-center justify-between gap-3">
              <span className="text-xs text-[#243656] dark:text-[#CBD3E0]">
                {isHi ? item.hi : item.en}
              </span>
              <div className="flex items-center gap-1 shrink-0">
                {item.keys.map((k) => (
                  <kbd
                    key={k}
                    className="px-2 py-0.5 rounded-md bg-white dark:bg-[#171C28] border border-[#D4C9B6] dark:border-[#2E3647] text-[10.5px] font-mono font-semibold text-[#0F2143] dark:text-[#EAE6DD]"
                  >
                    {k}
                  </kbd>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
