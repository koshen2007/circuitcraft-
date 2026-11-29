import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  ExternalLink,
  Globe,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
  Wrench,
  X,
} from 'lucide-react';
import { getEditorialUI, getUI, LANGUAGES } from '../data/translations';
import { RichInlineText } from './RichInlineText';
import type { BoardSpec, BotBlueprintPayload, BotMessage, LanguageCode } from '../types/hardware';

const SPEECH_LOCALE: Record<LanguageCode, string> = {
  hinglish: 'en-IN',
  en: 'en-US',
  hi: 'hi-IN',
  bn: 'bn-IN',
  ta: 'ta-IN',
  te: 'te-IN',
  mr: 'mr-IN',
  gu: 'gu-IN',
  ur: 'ur-PK',
  es: 'es-ES',
  fr: 'fr-FR',
  ar: 'ar-SA',
};

interface FloatingAiBuddyProps {
  board: BoardSpec;
  lang: LanguageCode;
  isOpen: boolean;
  hideTrigger?: boolean;
  messages: BotMessage[];
  queuedPrompt?: string | null;
  onConsumeQueuedPrompt?: () => void;
  onToggleOpen: (open: boolean) => void;
  onAppendMessage: (msg: BotMessage) => void;
  onLoadBlueprint: (bp: BotBlueprintPayload) => void;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function buildSmartLocalFallback(question: string, board: BoardSpec, lang: LanguageCode): string {
  const isHi = lang === 'hinglish' || lang === 'hi' || lang === 'ur';
  const q = question.toLowerCase();

  if (q.includes('transistor') || q.includes('mosfet')) {
    return isHi
      ? `Simple bhasha me Transistor ek electronic "paani ka nal (tap)" hai:\n• Base (B) pin par ${board.shortName} ka chhota signal aata hai (hamesha 1kΩ resistor lagakar).\n• Emitter (E) ko GND se jodte hain.\n• Collector (C) se heavy Motor ya Cooling Fan chalta hai taaki aapka ${board.shortName} safe rahe!`
      : `Think of a Transistor as an electronic switch:\n• Base (B) gets a tiny trigger signal from ${board.shortName} via a 1kΩ resistor.\n• Emitter (E) goes to GND.\n• Collector (C) safely drives heavy loads like motors or fans.`;
  }
  if (q.includes('code') || q.includes('python') || q.includes('c++') || q.includes('c ')) {
    return isHi
      ? `Coding bilkul aasaan hai! Sirf 3 basic rules yaad rakho:\n1. Variable = dabba (` + '`int temp = 35;`' + `)\n2. Pin ON/OFF = ` + '`digitalWrite(13, HIGH)`' + ` (C++) ya ` + '`GPIO.output(13, 1)`' + ` (Python)\n3. Decision = ` + '`if (temp > 30)`' + ` -> Fan ON!\nCode Lab me "Learn" tab kholkar line-by-line click karke practice karo!`
      : `Coding hardware comes down to 3 simple blocks:\n1. Variables store numbers (` + '`temp = 35`' + `)\n2. Outputs switch pins (` + '`digitalWrite(13, HIGH)`' + ` or ` + '`GPIO.output(13, 1)`' + `)\n3. ` + '`if`' + ` conditions make smart sensor decisions.\nOpen the Code Lab "Learn" tab to practice interactively!`;
  }
  return isHi
    ? `${board.name} ke liye simple beginner guide:\n• Logic Voltage: ${board.voltage} (${board.logicVoltage}V safe limit).\n• Sabse pehle Power (+V) aur GND wires check karo — GND common hona zaroori hai.\n• LED ke saath 220Ω resistor aur Motor ke saath Transistor + Diode zaroor lagao.\n• "Auto-Wire" ya "X-Ray Teardown" dabakar board ko andar se samajh sakte ho!`
    : `Quick beginner guide for ${board.name}:\n• Logic level: ${board.voltage}.\n• Always connect a common GND return wire first.\n• Use a 220Ω resistor with LEDs and a transistor with motors.\n• Try the X-Ray Teardown tab to explore every chip inside this board!`;
}

export const FloatingAiBuddy: React.FC<FloatingAiBuddyProps> = ({
  board,
  lang,
  isOpen,
  hideTrigger = false,
  messages,
  queuedPrompt,
  onConsumeQueuedPrompt,
  onToggleOpen,
  onAppendMessage,
  onLoadBlueprint,
}) => {
  const isHi = lang === 'hinglish' || lang === 'hi' || lang === 'ur' || lang === 'mr' || lang === 'gu';
  const ui = getUI(lang);
  const ed = getEditorialUI(lang);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [speakReplies, setSpeakReplies] = useState(false);
  const [useWebSearch, setUseWebSearch] = useState(false);
  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const sendRef = useRef<(text?: string) => void>(() => {});

  useEffect(() => {
    if (isOpen && queuedPrompt && queuedPrompt.trim()) {
      const promptToSend = queuedPrompt.trim();
      onConsumeQueuedPrompt?.();
      sendRef.current(promptToSend);
    }
  }, [isOpen, queuedPrompt, onConsumeQueuedPrompt]);

  const langMeta = LANGUAGES.find((l) => l.code === lang) ?? LANGUAGES[0];

  const speakText = (text: string) => {
    if (!speakReplies || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text.replace(/[*`#•]/g, ' '));
      utter.lang = SPEECH_LOCALE[lang] ?? 'en-IN';
      utter.rate = 1.02;
      window.speechSynthesis.speak(utter);
    } catch {
      // ignore TTS errors
    }
  };

  const sendMessage = async (textOverride?: string) => {
    const query = (textOverride ?? input).trim();
    if (!query || isLoading) return;
    setInput('');

    onAppendMessage({
      id: `buddy-u-${Date.now()}`,
      role: 'user',
      text: query,
    });
    setIsLoading(true);

    try {
      const res = await fetch('/api/bot/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: query,
          languageName: langMeta.promptName,
          boardId: board.id,
          boardName: board.name,
          boardPins: board.pins.map((p) => `${p.id} (${p.label})`),
          useWebSearch,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const fallback = buildSmartLocalFallback(query, board, lang);
        onAppendMessage({
          id: `buddy-a-${Date.now()}`,
          role: 'assistant',
          text: fallback,
        });
        speakText(fallback);
        return;
      }
      const replyText = String(data.reply ?? '');
      onAppendMessage({
        id: `buddy-a-${Date.now()}`,
        role: 'assistant',
        text: replyText,
        blueprint: data.blueprint,
        sources: Array.isArray(data.sources) ? data.sources : undefined,
      });
      speakText(replyText);
    } catch {
      const fallback = buildSmartLocalFallback(query, board, lang);
      onAppendMessage({
        id: `buddy-a-${Date.now()}`,
        role: 'assistant',
        text: fallback,
      });
      speakText(fallback);
    } finally {
      setIsLoading(false);
    }
  };
  sendRef.current = sendMessage;

  const toggleVoiceInput = () => {
    if (isListening) {
      recRef.current?.stop();
      setIsListening(false);
      return;
    }
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Rec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Rec) {
      setInput(isHi ? 'Transistor kaise kaam karta hai simple me batao?' : 'How does a transistor work?');
      return;
    }
    try {
      const rec = new Rec();
      rec.lang = SPEECH_LOCALE[lang] ?? 'hi-IN';
      rec.interimResults = false;
      rec.onresult = (ev) => {
        const transcript = ev.results?.[0]?.[0]?.transcript ?? '';
        if (transcript) {
          setInput(transcript);
          void sendMessage(transcript);
        }
      };
      rec.onerror = () => setIsListening(false);
      rec.onend = () => setIsListening(false);
      recRef.current = rec;
      setIsListening(true);
      rec.start();
    } catch {
      setIsListening(false);
    }
  };

  const quickChips = ui.botQuickPrompts.slice(0, 3);

  return (
    <>
      {/* Sleek Floating AI Tutor Trigger */}
      {!isOpen && !hideTrigger && (
        <button
          type="button"
          data-testid="floating-buddy-btn"
          onClick={() => onToggleOpen(true)}
          aria-label={ed.aiTutorBtn}
          className="fixed bottom-16 md:bottom-5 right-3.5 md:right-5 z-40 inline-flex items-center gap-2 px-3.5 sm:px-4 py-2.5 rounded-full bg-[#0F2143] hover:bg-[#17305F] dark:bg-[#F5F2EB] dark:hover:bg-white text-[#FAF7F0] dark:text-[#07080A] font-bold text-xs shadow-lg shadow-[#0F2143]/25 dark:shadow-black/60 border border-[#243E70] dark:border-[#3A4252]"
        >
          <Bot className="w-4 h-4" />
          <span className="sm:hidden">AI</span>
          <span className="hidden sm:inline">{ed.aiTutorBtn}</span>
        </button>
      )}

      {/* Slide-Over AI Tutor Drawer */}
      {isOpen && (
        <div
          data-testid="floating-buddy-drawer"
          className="fixed bottom-16 md:bottom-5 right-3 sm:right-5 z-50 w-[calc(100vw-24px)] sm:w-[390px] max-h-[72vh] rounded-2xl bg-white dark:bg-[#0E1015] border border-[#C6BAA6] dark:border-[#2B3345] shadow-2xl shadow-[#0F2143]/20 dark:shadow-black/70 flex flex-col overflow-hidden"
        >
          {/* Drawer Header */}
          <div className="px-4 py-3 bg-[#0F2143] dark:bg-[#12151E] border-b border-[#1E3563] dark:border-[#232833] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-white/15 dark:bg-[#5294FF]/20 flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4 text-[#FAF7F0] dark:text-[#7EB0FF]" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#FAF7F0] truncate">{ui.botTitle}</div>
                <div className="text-[10px] text-[#B8C7E0] dark:text-[#9BA4B5] truncate">
                  {board.shortName} · {langMeta.nativeName}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                data-testid="buddy-web-search-toggle"
                onClick={() => setUseWebSearch((v) => !v)}
                title={isHi ? 'Live Google Search ON/OFF' : 'Toggle Live Google Search'}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[10px] font-semibold transition-colors ${
                  useWebSearch
                    ? 'bg-[#26C485] border-[#26C485] text-[#07080A]'
                    : 'bg-white/10 border-white/15 text-[#B8C7E0] hover:text-white'
                }`}
              >
                <Globe className="w-3 h-3" />
                <span>{useWebSearch ? 'Web ON' : 'Web'}</span>
              </button>
              <button
                type="button"
                onClick={() => setSpeakReplies((s) => !s)}
                title={speakReplies ? 'Mute Voice Replies' : 'Read Replies Aloud'}
                className={`p-1.5 rounded-lg border text-xs ${
                  speakReplies
                    ? 'bg-white/20 border-white/30 text-white'
                    : 'bg-white/10 border-white/15 text-[#B8C7E0] hover:text-white'
                }`}
              >
                {speakReplies ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                data-testid="close-buddy-btn"
                onClick={() => onToggleOpen(false)}
                aria-label="Close AI Buddy"
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[#FAF7F0]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5 min-h-[220px] bg-[#FAF7F1] dark:bg-[#0A0C10]">
            {messages.length === 0 ? (
              <div className="space-y-3">
                <div className="rounded-xl bg-white dark:bg-[#12151E] border border-[#DDD4C4] dark:border-[#232833] p-3 text-xs text-[#2A3B59] dark:text-[#D7DCE6] leading-relaxed">
                  {isHi
                    ? 'Namaste! Kuch bhi samajh na aaye toh mic dabakar bolo ya type karo — main bilkul aasaan bhasha me step-by-step samjhaunga.'
                    : 'Ask anything by typing or using the mic — I will break down any board, wire, or line of code in plain language.'}
                </div>
                <div className="space-y-1.5">
                  {quickChips.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => void sendMessage(chip)}
                      className="w-full text-left px-3 py-2 rounded-xl bg-white dark:bg-[#12151E] hover:border-[#0F2143] dark:hover:border-[#5294FF] border border-[#DDD4C4] dark:border-[#232833] text-xs text-[#0F2143] dark:text-[#EAE6DD] flex items-center gap-2"
                    >
                      <Sparkles className="w-3.5 h-3.5 shrink-0 text-[#B86022] dark:text-[#E59A4B]" />
                      <span>{chip}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div key={msg.id} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                  <div
                    className={`max-w-[90%] rounded-xl px-3 py-2 text-xs leading-relaxed whitespace-pre-line ${
                      msg.role === 'user'
                        ? 'bg-[#0F2143] dark:bg-[#5294FF] text-[#FAF7F0] dark:text-[#07080A] font-medium'
                        : 'bg-white dark:bg-[#13161F] border border-[#DDD4C4] dark:border-[#232833] text-[#0F2143] dark:text-[#EAE6DD]'
                    }`}
                  >
                    <RichInlineText text={msg.text} />
                  </div>
                  {msg.sources && msg.sources.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1.5 max-w-[92%]">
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
                    <button
                      type="button"
                      onClick={() => {
                        onLoadBlueprint(msg.blueprint!);
                        onToggleOpen(false);
                      }}
                      className="mt-1.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0E7D56] hover:bg-[#0B6646] dark:bg-[#26C485] text-white dark:text-[#07080A] text-xs font-bold"
                    >
                      <Wrench className="w-3.5 h-3.5" />
                      {ui.botLoadCircuit}
                    </button>
                  )}
                </div>
              ))
            )}
            {isLoading && (
              <div className="text-xs text-[#4D5E78] dark:text-[#9BA4B5] font-mono">
                {ui.botThinking}
              </div>
            )}
          </div>

          {/* Input Bar + Voice Mic */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage();
            }}
            className="p-2.5 bg-white dark:bg-[#0E1015] border-t border-[#E5DEC9] dark:border-[#232833] flex items-center gap-1.5"
          >
            <button
              type="button"
              onClick={toggleVoiceInput}
              title={isHi ? 'Bol ke poocho (Voice)' : 'Voice input'}
              className={`p-2 rounded-lg border shrink-0 ${
                isListening
                  ? 'bg-[#C53045] text-white border-[#C53045]'
                  : 'bg-[#FAF7F1] dark:bg-[#151822] border-[#DDD4C4] dark:border-[#262C38] text-[#3B4B66] dark:text-[#C8D0DF] hover:border-[#0F2143]'
              }`}
            >
              {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>
            <input
              data-testid="floating-buddy-input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={ui.botPlaceholder}
              className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-[#FAF7F1] dark:bg-[#13161E] border border-[#DDD4C4] dark:border-[#262C38] text-xs text-[#0F2143] dark:text-[#F5F2EB] placeholder:text-[#7A879C] dark:placeholder:text-[#667085] outline-none focus:border-[#0F2143] dark:focus:border-[#5294FF]"
            />
            <button
              type="submit"
              disabled={isLoading || !input.trim()}
              className="p-2 rounded-lg bg-[#0F2143] hover:bg-[#17305F] dark:bg-[#5294FF] dark:hover:bg-[#6EA6FF] disabled:opacity-40 text-[#FAF7F0] dark:text-[#07080A] shrink-0"
              aria-label="Send"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
};
