import React, { useState } from 'react';
import { Bot, Cpu, ExternalLink, Globe, Send, Sparkles, Wrench } from 'lucide-react';
import { getUI, LANGUAGES } from '../data/translations';
import type { BoardSpec, BotBlueprintPayload, BotMessage, LanguageCode } from '../types/hardware';

interface MentorBotPanelProps {
  lang: LanguageCode;
  board: BoardSpec;
  messages: BotMessage[];
  onAppendMessages: (msgs: BotMessage[]) => void;
  onLoadBlueprint: (bp: BotBlueprintPayload) => void;
}

export const MentorBotPanel: React.FC<MentorBotPanelProps> = ({
  lang,
  board,
  messages,
  onAppendMessages,
  onLoadBlueprint,
}) => {
  const ui = getUI(lang);
  const isHi = lang === 'hinglish' || lang === 'hi' || lang === 'ur' || lang === 'mr' || lang === 'gu';
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [useWebSearch, setUseWebSearch] = useState(false);

  const sendPrompt = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || loading) return;

    const userMsg: BotMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };
    onAppendMessages([userMsg]);
    setInput('');
    setLoading(true);

    const langObj = LANGUAGES.find((l) => l.code === lang) ?? LANGUAGES[0];

    try {
      const res = await fetch('/api/bot/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          language: lang,
          languageName: langObj.promptName,
          boardId: board.id,
          boardName: board.name,
          boardPins: board.pins.map((p) => `${p.id} (${p.label})`),
          useWebSearch,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        onAppendMessages([
          {
            id: `e-${Date.now()}`,
            role: 'assistant',
            text: data.error || 'Could not reach Hardware Mentor Bot. Please try again.',
            error: true,
          },
        ]);
        return;
      }

      onAppendMessages([
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: String(data.reply ?? ''),
          blueprint: data.blueprint,
          sources: Array.isArray(data.sources) ? data.sources : undefined,
        },
      ]);
    } catch (err: unknown) {
      onAppendMessages([
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          text: err instanceof Error ? err.message : 'Network error connecting to mentor server.',
          error: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div data-testid="workbench-ai-panel" className="flex flex-col min-h-[380px] lg:h-full text-[#0F2143] dark:text-[#EAE6DD]">
      {/* Chat thread */}
      <div className="flex-1 lg:overflow-y-auto p-3.5 sm:p-4 space-y-3">
        {messages.length === 0 && (
          <div className="space-y-3">
            <div className="p-3.5 rounded-xl cc-paper-card border border-[#DDD4C4] dark:border-[#252B38] space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-[#0F2143] dark:text-[#F5F2EB]">
                  <Bot className="w-4 h-4 text-[#1E56C5] dark:text-[#5294FF]" />
                  <span>{ui.botTitle}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setUseWebSearch((v) => !v)}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border transition-colors ${
                    useWebSearch
                      ? 'bg-[#0E7D56] text-white border-[#0E7D56] dark:bg-[#26C485] dark:text-[#07080A] dark:border-[#26C485]'
                      : 'bg-white dark:bg-[#151822] text-[#4D5E78] dark:text-[#9BA4B5] border-[#DDD4C4] dark:border-[#2A3142]'
                  }`}
                >
                  <Globe className="w-3 h-3" />
                  <span>{useWebSearch ? 'Web ON' : 'Web'}</span>
                </button>
              </div>
              <p className="text-xs text-[#4D5E78] dark:text-[#9BA4B5] leading-relaxed">
                {isHi
                  ? `Koi bhi project bolo (jaise "LED blink", "Ultrasonic alarm", ya "Cooling fan") — main wiring, code aur live circuit bana dunga!`
                  : `Ask for any circuit (e.g. "LED blink", "Ultrasonic alarm", or "Cooling fan") to generate a live build.`}
              </p>
            </div>

            <div className="space-y-1.5">
              {ui.botQuickPrompts.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => void sendPrompt(q)}
                  className="w-full text-left px-3 py-2 rounded-xl border border-[#DDD4C4] dark:border-[#252B38] bg-[#FAF7F1] dark:bg-[#13161E] hover:border-[#0F2143] dark:hover:border-[#5294FF] text-xs text-[#0F2143] dark:text-[#E6E2D9] flex items-center gap-2 transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#B86022] dark:text-[#E59A4B] shrink-0" />
                  <span>{q}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col gap-2 ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[92%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                msg.role === 'user'
                  ? 'bg-[#0F2143] dark:bg-[#5294FF] text-[#FAF7F1] dark:text-[#07080A] font-medium'
                  : msg.error
                    ? 'bg-[#FDF2F4] dark:bg-[#2A1219] border border-[#F3C6CE] dark:border-[#4C1D29] text-[#C53045] dark:text-[#F25769]'
                    : 'bg-[#FAF7F1] dark:bg-[#13161E] border border-[#DDD4C4] dark:border-[#252B38] text-[#0F2143] dark:text-[#EAE6DD]'
              }`}
            >
              {msg.text}
            </div>

            {msg.sources && msg.sources.length > 0 && (
              <div className="flex flex-wrap gap-1.5 max-w-[94%]">
                {msg.sources.map((src) => (
                  <a
                    key={src.uri}
                    href={src.uri}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white dark:bg-[#151822] border border-[#DDD4C4] dark:border-[#2A3142] text-[10px] font-medium text-[#1E56C5] dark:text-[#7EB0FF] hover:underline max-w-[220px]"
                  >
                    <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                    <span className="truncate">{src.title}</span>
                  </a>
                ))}
              </div>
            )}

            {msg.blueprint && (
              <div className="w-full p-3 rounded-xl bg-[#EEF4FC] dark:bg-[#132038] border border-[#C6D8F6] dark:border-[#253B66] space-y-2">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0F2143] dark:text-[#F5F2EB]">
                    <Cpu className="w-3.5 h-3.5 text-[#1E56C5] dark:text-[#5294FF]" />
                    <span>{msg.blueprint.title}</span>
                  </div>
                  <p className="text-[11px] text-[#4D5E78] dark:text-[#9BA4B5]">{msg.blueprint.subtitle}</p>
                </div>
                <div className="text-[10.5px] font-mono text-[#4D5E78] dark:text-[#9BA4B5]">
                  {msg.blueprint.components.length} parts · {msg.blueprint.wires.length} wires ·{' '}
                  {msg.blueprint.steps.length} steps
                </div>
                <button
                  type="button"
                  onClick={() => onLoadBlueprint(msg.blueprint!)}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#0E7D56] hover:bg-[#0B6646] dark:bg-[#26C485] dark:hover:bg-[#35D494] text-white dark:text-[#07080A] text-xs font-bold transition-colors"
                >
                  <Wrench className="w-3.5 h-3.5" />
                  {ui.botLoadCircuit}
                </button>
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="px-3.5 py-2.5 rounded-lg bg-[#FAF7F1] dark:bg-[#13161E] border border-[#DDD4C4] dark:border-[#252B38] text-xs font-mono text-[#4D5E78] dark:text-[#9BA4B5]">
            {ui.botThinking}
          </div>
        )}
      </div>

      {/* Prompt Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendPrompt(input);
        }}
        className="p-3 border-t border-[#E6DEC9] dark:border-[#1F2430] bg-white dark:bg-[#0E1015] flex items-center gap-1.5"
      >
        <button
          type="button"
          onClick={() => setUseWebSearch((v) => !v)}
          title={isHi ? 'Live Web Search ON/OFF' : 'Toggle Web Search'}
          className={`p-2 rounded-lg border shrink-0 ${
            useWebSearch
              ? 'bg-[#0E7D56] text-white border-[#0E7D56] dark:bg-[#26C485] dark:text-[#07080A] dark:border-[#26C485]'
              : 'bg-[#FAF7F1] dark:bg-[#151822] border-[#DDD4C4] dark:border-[#262C38] text-[#4D5E78] dark:text-[#9BA4B5]'
          }`}
        >
          <Globe className="w-3.5 h-3.5" />
        </button>
        <input
          data-testid="workbench-ai-input"
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={ui.botPlaceholder}
          aria-label={ui.botPlaceholder}
          disabled={loading}
          className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-[#DDD4C4] dark:border-[#262C38] bg-[#FAF7F1] dark:bg-[#13161E] text-xs text-[#0F2143] dark:text-[#F5F2EB] placeholder:text-[#7A879C] dark:placeholder:text-[#667085] focus:outline-none focus:border-[#0F2143] dark:focus:border-[#5294FF]"
        />
        <button
          type="submit"
          data-testid="workbench-ai-send"
          disabled={loading || !input.trim()}
          className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-[#0F2143] hover:bg-[#17305F] dark:bg-[#5294FF] dark:hover:bg-[#6EA6FF] disabled:opacity-40 text-[#FAF7F1] dark:text-[#07080A] text-xs font-bold transition-colors shrink-0"
          aria-label={ui.botSend}
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );
};
