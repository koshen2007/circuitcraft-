import React, { useState } from 'react';
import { Bot, Cpu, Send, Wrench } from 'lucide-react';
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
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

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
          text: data.reply,
          blueprint: data.blueprint,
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
    <div className="flex flex-col min-h-[380px] lg:h-full text-slate-200">
      {/* Chat thread */}
      <div className="flex-1 lg:overflow-y-auto p-3.5 sm:p-4 space-y-3.5">
        {messages.length === 0 && (
          <div className="space-y-3.5">
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                <Bot className="w-4 h-4 text-sky-400" />
                <span>{ui.botTitle}</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                {lang === 'hinglish'
                  ? `Koi bhi project bolo (jaise "Arduino Traffic Light" ya "ESP32-S3 Smart Fan") — main simple language me wiring aur live circuit bana dunga!`
                  : `Ask for any circuit (e.g. "Arduino Traffic Light" or "ESP32-S3 Smart Fan") to generate a live build.`}
              </p>
            </div>

            <div className="space-y-1.5">
              {ui.botQuickPrompts.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendPrompt(q)}
                  className="w-full text-left px-3 py-2 rounded-lg border border-slate-800 bg-slate-950 hover:border-sky-500/50 hover:text-sky-200 text-xs text-slate-300 transition-colors"
                >
                  {q}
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
                  ? 'bg-sky-500 text-slate-950 font-medium'
                  : msg.error
                    ? 'bg-rose-500/15 border border-rose-500/40 text-rose-200'
                    : 'bg-slate-950 border border-slate-800 text-slate-200'
              }`}
            >
              {msg.text}
            </div>

            {msg.blueprint && (
              <div className="w-full p-3.5 rounded-xl bg-sky-950/50 border border-sky-500/40 space-y-2.5">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-100">
                    <Cpu className="w-3.5 h-3.5 text-sky-400" />
                    <span>{msg.blueprint.title}</span>
                  </div>
                  <p className="text-[11px] text-slate-400">{msg.blueprint.subtitle}</p>
                </div>
                <div className="text-[11px] font-mono text-slate-400">
                  {msg.blueprint.components.length} parts · {msg.blueprint.wires.length} wires ·{' '}
                  {msg.blueprint.steps.length} steps
                </div>
                <button
                  type="button"
                  onClick={() => onLoadBlueprint(msg.blueprint!)}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold transition-colors"
                >
                  <Wrench className="w-3.5 h-3.5" />
                  {ui.botLoadCircuit}
                </button>
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="px-3.5 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-400">
            {ui.botThinking}
          </div>
        )}
      </div>

      {/* Prompt Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendPrompt(input);
        }}
        className="p-3 border-t border-slate-800 bg-slate-900 flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={ui.botPlaceholder}
          aria-label={ui.botPlaceholder}
          disabled={loading}
          className="flex-1 px-3 py-2 rounded-lg border border-slate-700 bg-slate-950 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 text-xs font-bold transition-colors whitespace-nowrap"
        >
          <Send className="w-3.5 h-3.5" />
          {ui.botSend}
        </button>
      </form>
    </div>
  );
};
