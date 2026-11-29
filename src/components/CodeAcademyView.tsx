import React, { useMemo, useState } from 'react';
import {
  Blocks,
  BookOpen,
  CheckCircle2,
  Code2,
  Lightbulb,
  MessageSquare,
  Play,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  BEGINNER_CODE_DICTIONARY,
  BEGINNER_CODE_LESSONS,
  compileVisualBlocksToCode,
  explainCodeLine,
  VISUAL_BLOCK_PALETTE,
  VISUAL_RECIPE_PRESETS,
} from '../engine/codeCurriculum';
import type { VisualBlockKind } from '../engine/codeCurriculum';
import { runHardwareCode } from '../engine/codeRunner';
import type { BoardSpec, CodeLangId, CodeRunResult, LanguageCode } from '../types/hardware';

interface CodeAcademyViewProps {
  lang: LanguageCode;
  board: BoardSpec;
  completedLessonIds: string[];
  onCompleteLesson: (lessonId: string) => void;
  onRunGeneratedCode: (result: CodeRunResult, codeLang: CodeLangId, code: string) => void;
  onAskBuddy: (question: string) => void;
}

const LANG_TABS: Array<{ id: CodeLangId; label: string; hint: string }> = [
  { id: 'c', label: 'C Language', hint: 'Embedded C (.c)' },
  { id: 'cpp', label: 'Arduino C++', hint: 'Arduino / ESP (.ino)' },
  { id: 'python', label: 'Python', hint: 'Raspberry Pi / MicroPython (.py)' },
];

const ACCENT_RING: Record<string, string> = {
  emerald: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20',
  amber: 'border-amber-500/40 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20',
  slate: 'border-slate-600/60 bg-slate-800/80 text-slate-200 hover:bg-slate-700/80',
  sky: 'border-sky-500/40 bg-sky-500/10 text-sky-200 hover:bg-sky-500/20',
  indigo: 'border-indigo-500/40 bg-indigo-500/10 text-indigo-200 hover:bg-indigo-500/20',
  rose: 'border-rose-500/40 bg-rose-500/10 text-rose-200 hover:bg-rose-500/20',
  orange: 'border-orange-500/40 bg-orange-500/10 text-orange-200 hover:bg-orange-500/20',
};

export const CodeAcademyView: React.FC<CodeAcademyViewProps> = ({
  lang,
  board,
  completedLessonIds,
  onCompleteLesson,
  onRunGeneratedCode,
  onAskBuddy,
}) => {
  const hi = lang === 'hinglish' || lang === 'hi' || lang === 'ur';
  const [section, setSection] = useState<'blocks' | 'lessons' | 'dictionary'>('blocks');
  const [codeLang, setCodeLang] = useState<CodeLangId>('c');

  // Visual No-Code Block Builder state
  const [blocks, setBlocks] = useState<VisualBlockKind[]>(['pin-on', 'wait-600', 'pin-off', 'wait-600']);
  const [selectedCodeLine, setSelectedCodeLine] = useState<number>(0);

  // Step-by-Step Interactive Lessons state
  const [lessonIdx, setLessonIdx] = useState<number>(0);
  const [pickedChoice, setPickedChoice] = useState<string | null>(null);

  const generatedCode = useMemo(() => compileVisualBlocksToCode(blocks, codeLang), [blocks, codeLang]);
  const generatedLines = useMemo(() => generatedCode.split('\n'), [generatedCode]);
  const activeLesson = BEGINNER_CODE_LESSONS[lessonIdx] ?? BEGINNER_CODE_LESSONS[0];
  const isLessonAnsweredCorrect = pickedChoice === activeLesson.correctAnswer[codeLang];

  const handleRunBlocksOnBoard = () => {
    const res = runHardwareCode(codeLang, generatedCode, board, undefined, lang);
    onRunGeneratedCode(res, codeLang, generatedCode);
  };

  const handlePickLessonChoice = (choice: string) => {
    setPickedChoice(choice);
    if (choice === activeLesson.correctAnswer[codeLang]) {
      onCompleteLesson(activeLesson.id);
    }
  };

  const handleRunLessonOnBoard = () => {
    const snippet = activeLesson.runnableCode[codeLang];
    const res = runHardwareCode(codeLang, snippet, board, undefined, lang);
    onRunGeneratedCode(res, codeLang, snippet);
  };

  return (
    <div data-testid="code-academy-view" className="max-w-6xl mx-auto w-full px-4 sm:px-6 pt-6 pb-20 space-y-6">
      {/* Header Row */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-800 pb-5">
        <div className="space-y-1.5">
          <div className="text-xs font-mono uppercase tracking-wider text-sky-400">
            {hi ? 'ZERO SE HERO · BINA CODING AAYE SEEKHO' : 'ZERO-TO-HERO · BEGINNER CODING STUDIO'}
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-50 font-[Outfit]">
            {hi ? 'C, C++ aur Python Aasani Se Seekho' : 'Learn C, Arduino C++ & Python From Zero'}
          </h1>
          <p className="text-sm text-slate-400 max-w-2xl">
            {hi
              ? 'Bilkul coding nahi aati? Koi tension nahi! Bas visual buttons dabao — app khud C/Python code likhega aur har line ka simple matlab samjhayega.'
              : 'Never written a line of code? Tap simple visual blocks to auto-write real C, C++, or Python, read every line in plain language, and run it on your live board.'}
          </p>
        </div>

        {/* Language Switcher: C / C++ / Python */}
        <div className="inline-flex rounded-xl border border-slate-800 bg-slate-900 p-1 self-start shrink-0">
          {LANG_TABS.map((lt) => (
            <button
              key={lt.id}
              type="button"
              data-testid={`academy-lang-${lt.id}`}
              onClick={() => {
                setCodeLang(lt.id);
                setPickedChoice(null);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                codeLang === lt.id
                  ? 'bg-sky-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {lt.label}
            </button>
          ))}
        </div>
      </div>

      {/* 3 Simple Mode Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          data-testid="academy-tab-blocks"
          onClick={() => setSection('blocks')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border transition-colors ${
            section === 'blocks'
              ? 'bg-sky-500/15 border-sky-400/60 text-sky-300'
              : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
          }`}
        >
          <Blocks className="w-4 h-4" />
          {hi ? '1. Bina Code Banaye Seekho (Visual Blocks)' : '1. No-Code Visual Builder'}
        </button>

        <button
          type="button"
          data-testid="academy-tab-lessons"
          onClick={() => setSection('lessons')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border transition-colors ${
            section === 'lessons'
              ? 'bg-emerald-500/15 border-emerald-400/60 text-emerald-300'
              : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          {hi ? '2. Step-by-Step Mini Lessons' : '2. Interactive Lessons'} ({completedLessonIds.length}/
          {BEGINNER_CODE_LESSONS.length})
        </button>

        <button
          type="button"
          data-testid="academy-tab-dictionary"
          onClick={() => setSection('dictionary')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border transition-colors ${
            section === 'dictionary'
              ? 'bg-amber-500/15 border-amber-400/60 text-amber-300'
              : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          {hi ? '3. Basic Shabd Kosh (Cheat Sheet)' : '3. Beginner Cheat Sheet'}
        </button>
      </div>

      {/* SECTION 1: NO-CODE VISUAL BLOCK BUILDER -> LIVE C / C++ / PYTHON */}
      {section === 'blocks' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left 5 Cols: Tap Blocks + Quick Presets */}
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-100">
                  {hi ? 'Step A: Action Blocks Dabao' : 'Step A: Tap Action Blocks'}
                </h2>
                <span className="text-[11px] text-slate-400 font-mono">
                  {hi ? 'Tap to Add' : '1-Tap Add'}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2">
                {VISUAL_BLOCK_PALETTE.map((blk) => (
                  <button
                    key={blk.kind}
                    type="button"
                    data-testid={`visual-block-${blk.kind}`}
                    onClick={() => setBlocks((prev) => [...prev, blk.kind])}
                    className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-left transition-colors ${
                      ACCENT_RING[blk.accent] ?? ACCENT_RING.sky
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">{hi ? blk.label.hinglish : blk.label.en}</div>
                      <div className="text-[11px] opacity-80 truncate">
                        {hi ? blk.simpleMeaning.hinglish : blk.simpleMeaning.en}
                      </div>
                    </div>
                    <Plus className="w-4 h-4 shrink-0" />
                  </button>
                ))}
              </div>
            </div>

            {/* Ready-made 1-Click Recipes */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 space-y-2.5">
              <div className="text-xs font-semibold text-slate-300">
                {hi ? 'Ya 1-Click Ready Recipe Try Karo:' : 'Or Load a 1-Click Recipe:'}
              </div>
              <div className="flex flex-wrap gap-2">
                {VISUAL_RECIPE_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setBlocks([...preset.blocks]);
                      setSelectedCodeLine(0);
                    }}
                    className="px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-800 hover:border-sky-400 hover:text-sky-300 text-xs font-medium text-slate-200 transition-colors"
                  >
                    {hi ? preset.name.hinglish : preset.name.en}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right 7 Cols: Your Sequence + Live Auto-Generated Code + Line-by-Line Meaning */}
          <div className="lg:col-span-7 space-y-4">
            {/* Sequence Queue */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-100">
                  {hi ? `Step B: Tumhara Program (${blocks.length} Steps)` : `Step B: Your Visual Sequence (${blocks.length} Steps)`}
                </h2>
                {blocks.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setBlocks([])}
                    className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-rose-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    {hi ? 'Clear' : 'Clear'}
                  </button>
                )}
              </div>

              {blocks.length === 0 ? (
                <p className="text-xs text-slate-400 py-3 text-center border border-dashed border-slate-800 rounded-xl">
                  {hi
                    ? 'Left side se koi bhi block dabao — code yahan apne aap ban jayega!'
                    : 'Tap any block on the left — real code will appear automatically below!'}
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {blocks.map((bKind, idx) => {
                    const def = VISUAL_BLOCK_PALETTE.find((p) => p.kind === bKind);
                    return (
                      <button
                        key={`${bKind}-${idx}`}
                        type="button"
                        onClick={() => setBlocks((prev) => prev.filter((_, i) => i !== idx))}
                        title={hi ? 'Hatane ke liye click karo' : 'Click to remove'}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-700 bg-slate-950 text-xs text-slate-200 hover:border-rose-500/70 hover:text-rose-300"
                      >
                        <span className="font-mono text-[10px] text-sky-400">{idx + 1}.</span>
                        <span>{def ? (hi ? def.label.hinglish : def.label.en) : bKind}</span>
                        <span className="text-slate-500 ml-0.5">×</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Auto-Generated Interactive X-Ray Code */}
            <div className="rounded-2xl border border-slate-800 bg-slate-950 overflow-hidden">
              <div className="flex items-center justify-between gap-2 px-4 py-2.5 bg-slate-900 border-b border-slate-800">
                <div className="flex items-center gap-2 text-xs font-mono text-slate-300">
                  <Code2 className="w-4 h-4 text-sky-400" />
                  <span>
                    {hi ? 'Auto-Bana Hua' : 'Auto-Generated'}{' '}
                    {LANG_TABS.find((t) => t.id === codeLang)?.label}
                  </span>
                </div>
                <span className="text-[11px] text-sky-400">
                  {hi ? 'Kisi bhi line par click karo' : 'Click any line to understand'}
                </span>
              </div>

              <div data-testid="academy-generated-code" className="p-3 font-mono text-xs space-y-0.5">
                {generatedLines.map((line, idx) => {
                  const active = idx === selectedCodeLine;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSelectedCodeLine(idx)}
                      className={`w-full text-left flex items-start gap-3 px-2.5 py-1 rounded-md transition-colors ${
                        active
                          ? 'bg-sky-500/20 text-sky-100 ring-1 ring-sky-500/50'
                          : 'text-slate-300 hover:bg-slate-900'
                      }`}
                    >
                      <span className="text-slate-500 select-none w-5 text-right shrink-0">{idx + 1}</span>
                      <span className="whitespace-pre-wrap break-all">{line || ' '}</span>
                    </button>
                  );
                })}
              </div>

              {/* Plain-Language Meaning of Clicked Line */}
              <div
                data-testid="academy-line-explanation"
                className="px-4 py-3 bg-sky-950/50 border-t border-sky-900/60 flex items-start gap-2.5"
              >
                <Lightbulb className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div className="text-xs space-y-0.5">
                  <div className="font-semibold text-sky-300">
                    {hi ? `Line ${selectedCodeLine + 1} ka simple matlab:` : `Line ${selectedCodeLine + 1} explained:`}
                  </div>
                  <p className="text-slate-200 leading-relaxed">
                    {explainCodeLine(generatedLines[selectedCodeLine] ?? '', lang)}
                  </p>
                </div>
              </div>
            </div>

            {/* Bottom Actions: Run on Live Board + Ask AI Buddy */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                data-testid="academy-run-board-btn"
                onClick={handleRunBlocksOnBoard}
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-bold transition-colors"
              >
                <Play className="w-4 h-4 fill-current" />
                {hi ? `Live ${board.shortName} Board Par Chalao` : `Run Live on ${board.shortName}`}
              </button>
              <button
                type="button"
                onClick={() =>
                  onAskBuddy(
                    hi
                      ? `Mujhe bilkul ${codeLang.toUpperCase()} nahi aati. Is code ko bilkul bacho ki tarah samjhao:\n${generatedCode}`
                      : `I am a total beginner in ${codeLang.toUpperCase()}. Explain this code in simple everyday terms:\n${generatedCode}`,
                  )
                }
                className="inline-flex items-center gap-2 px-4 py-3 rounded-xl border border-slate-700 bg-slate-900 hover:border-sky-400 text-slate-200 text-xs font-semibold transition-colors"
              >
                <MessageSquare className="w-4 h-4 text-sky-400" />
                {hi ? 'AI Dost Se Samjho' : 'Ask AI Buddy'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: STEP-BY-STEP INTERACTIVE ZERO-TO-HERO LESSONS */}
      {section === 'lessons' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Lesson Selector List */}
          <div className="lg:col-span-4 space-y-2">
            {BEGINNER_CODE_LESSONS.map((les, idx) => {
              const done = completedLessonIds.includes(les.id);
              const active = idx === lessonIdx;
              return (
                <button
                  key={les.id}
                  type="button"
                  data-testid={`lesson-select-${les.lessonNum}`}
                  onClick={() => {
                    setLessonIdx(idx);
                    setPickedChoice(null);
                  }}
                  className={`w-full text-left p-3.5 rounded-xl border transition-colors flex items-start justify-between gap-2 ${
                    active
                      ? 'bg-sky-500/15 border-sky-400/70 text-slate-50'
                      : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="text-[11px] font-mono text-sky-400">STEP 0{les.lessonNum}</div>
                    <div className="text-xs font-semibold leading-snug">
                      {hi ? les.title.hinglish : les.title.en}
                    </div>
                  </div>
                  {done && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />}
                </button>
              );
            })}
          </div>

          {/* Active Lesson Workspace */}
          <div className="lg:col-span-8 rounded-2xl border border-slate-800 bg-slate-900/90 p-5 space-y-5">
            <div className="space-y-2">
              <h2 className="text-lg font-bold text-slate-50">
                {hi ? activeLesson.title.hinglish : activeLesson.title.en}
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                {hi ? activeLesson.conceptSummary.hinglish : activeLesson.conceptSummary.en}
              </p>
              <div className="px-3.5 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex items-start gap-2">
                <Lightbulb className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>{hi ? activeLesson.realLifeExample.hinglish : activeLesson.realLifeExample.en}</span>
              </div>
            </div>

            {/* Fill in the Blank Challenge */}
            <div className="space-y-3">
              <div className="text-xs font-semibold text-sky-300">
                {hi ? activeLesson.prompt.hinglish : activeLesson.prompt.en}
              </div>

              <pre className="p-4 rounded-xl bg-slate-950 border border-slate-800 font-mono text-sm text-sky-100 overflow-x-auto leading-relaxed">
                <code>
                  {activeLesson.template[codeLang].replace(
                    '___',
                    pickedChoice ? `[ ${pickedChoice} ]` : '[  ?  ]',
                  )}
                </code>
              </pre>

              {/* Tap Choices */}
              <div className="flex flex-wrap gap-2">
                {activeLesson.choices[codeLang].map((ch) => {
                  const isPicked = pickedChoice === ch;
                  const isRight = ch === activeLesson.correctAnswer[codeLang];
                  return (
                    <button
                      key={ch}
                      type="button"
                      data-testid={`lesson-choice-${ch}`}
                      onClick={() => handlePickLessonChoice(ch)}
                      className={`px-4 py-2 rounded-xl font-mono text-xs font-bold border transition-colors ${
                        isPicked
                          ? isRight
                            ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                            : 'bg-rose-500/20 text-rose-200 border-rose-500'
                          : 'bg-slate-950 text-slate-200 border-slate-700 hover:border-sky-400 hover:text-sky-300'
                      }`}
                    >
                      {ch}
                    </button>
                  );
                })}
              </div>

              {pickedChoice && (
                <div
                  data-testid="lesson-feedback"
                  className={`p-3.5 rounded-xl border text-xs leading-relaxed ${
                    isLessonAnsweredCorrect
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                      : 'bg-rose-500/15 border-rose-500/40 text-rose-200'
                  }`}
                >
                  {isLessonAnsweredCorrect
                    ? hi
                      ? activeLesson.explanationOnSuccess.hinglish
                      : activeLesson.explanationOnSuccess.en
                    : hi
                      ? 'Koi baat nahi! Dobara try karo — upar diye hue example ko dekho.'
                      : 'Close! Try another keyword chip above.'}
                </div>
              )}
            </div>

            {/* Live Run Button */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={handleRunLessonOnBoard}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold transition-colors"
              >
                <Play className="w-4 h-4 fill-current" />
                {hi ? `Is Lesson Ko Live ${board.shortName} Par Test Karo` : `Test Lesson Live on ${board.shortName}`}
              </button>

              {lessonIdx < BEGINNER_CODE_LESSONS.length - 1 && (
                <button
                  type="button"
                  onClick={() => {
                    setLessonIdx((i) => i + 1);
                    setPickedChoice(null);
                  }}
                  className="px-4 py-2.5 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200"
                >
                  {hi ? 'Agla Lesson ->' : 'Next Lesson ->'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SECTION 3: BEGINNER DICTIONARY / CHEAT SHEET */}
      {section === 'dictionary' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {BEGINNER_CODE_DICTIONARY.map((item) => (
            <div
              key={item.term}
              className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 space-y-3"
            >
              <h3 className="text-sm font-bold text-slate-100">{item.term}</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                {hi ? item.meaning.hinglish : item.meaning.en}
              </p>
              <div className="space-y-1.5 pt-2 border-t border-slate-800 font-mono text-[11px]">
                <div className="flex items-center justify-between gap-2 bg-slate-950 px-2.5 py-1.5 rounded-lg border border-slate-800">
                  <span className="text-slate-500">C / C++</span>
                  <span className="text-sky-300 truncate">{item.cSyntax}</span>
                </div>
                <div className="flex items-center justify-between gap-2 bg-slate-950 px-2.5 py-1.5 rounded-lg border border-slate-800">
                  <span className="text-slate-500">Python</span>
                  <span className="text-emerald-300 truncate">{item.pySyntax}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
