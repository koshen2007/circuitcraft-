import React, { useState } from 'react';
import {
  CheckCircle2,
  Code2,
  Eye,
  GraduationCap,
  Lightbulb,
  Play,
  RotateCcw,
  Terminal,
  Trophy,
} from 'lucide-react';
import { pickLangText } from '../data/translations';
import { BEGINNER_CODE_LESSONS, explainCodeLine } from '../engine/codeCurriculum';
import { CODE_CHALLENGES, QUICK_CODE_BLOCKS, runHardwareCode } from '../engine/codeRunner';
import type { BoardSpec, CodeLangId, CodeRunResult, LanguageCode } from '../types/hardware';
import type { UIStrings } from '../data/translations';

interface CodeLabPanelProps {
  board: BoardSpec;
  lang: LanguageCode;
  ui: UIStrings;
  completedCodeIds: string[];
  isCodeLoopRunning?: boolean;
  onStopCodeLoop?: () => void;
  onOpenFullAcademy?: () => void;
  onApplyCodeResult: (result: CodeRunResult, challengeId: string, xpReward: number) => void;
}

const LANG_OPTIONS: Array<{ id: CodeLangId; label: string }> = [
  { id: 'cpp', label: 'C++' },
  { id: 'c', label: 'C' },
  { id: 'python', label: 'Python' },
];

export const CodeLabPanel: React.FC<CodeLabPanelProps> = ({
  board,
  lang,
  ui,
  completedCodeIds,
  isCodeLoopRunning = false,
  onStopCodeLoop,
  onOpenFullAcademy,
  onApplyCodeResult,
}) => {
  const hi = lang === 'hinglish' || lang === 'hi' || lang === 'ur';
  const [mode, setMode] = useState<'learn' | 'practice'>('practice');
  const [codeLang, setCodeLang] = useState<CodeLangId>('cpp');
  const [challengeIdx, setChallengeIdx] = useState(0);
  const [lessonIdx, setLessonIdx] = useState(0);
  const [pickedBlank, setPickedBlank] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [xrayMode, setXrayMode] = useState(false);
  const [selectedLineIdx, setSelectedLineIdx] = useState<number>(0);
  const [codeByKey, setCodeByKey] = useState<Record<string, string>>({});
  const [lastRun, setLastRun] = useState<CodeRunResult | null>(null);

  const challenge = CODE_CHALLENGES[challengeIdx] ?? CODE_CHALLENGES[0];
  const lesson = BEGINNER_CODE_LESSONS[lessonIdx] ?? BEGINNER_CODE_LESSONS[0];
  const editorKey = `${challenge.id}:${codeLang}`;
  const currentCode = codeByKey[editorKey] ?? challenge.starterCode[codeLang];
  const isCompleted = completedCodeIds.includes(challenge.id);
  const codeLines = currentCode.split('\n');

  const handleCodeChange = (next: string) => {
    setCodeByKey((prev) => ({ ...prev, [editorKey]: next }));
  };

  const handleInsertBlock = (snippet: string) => {
    const trimmed = currentCode.trimEnd();
    const next = trimmed ? `${trimmed}\n\n${snippet}\n` : `${snippet}\n`;
    handleCodeChange(next);
  };

  const handleResetStarter = () => {
    handleCodeChange(challenge.starterCode[codeLang]);
    setLastRun(null);
  };

  const handleRun = () => {
    const result = runHardwareCode(codeLang, currentCode, board, challenge, lang);
    setLastRun(result);
    onApplyCodeResult(result, challenge.id, challenge.xp);
  };

  const handleRunLesson = () => {
    const snippet = lesson.runnableCode[codeLang];
    const result = runHardwareCode(codeLang, snippet, board, undefined, lang);
    setLastRun(result);
    onApplyCodeResult(result, lesson.id, 50);
  };

  return (
    <div className="lg:h-full lg:overflow-y-auto p-4 space-y-4 text-[#0F2143] dark:text-[#EAE6DD]">
      {/* Mode Switcher */}
      <div className="flex items-center justify-between gap-2">
        <div className="grid grid-cols-2 gap-1 p-1 rounded-lg border border-[#DDD4C4] dark:border-[#232833] bg-[#EFE8DB] dark:bg-[#0B0D12] flex-1">
          <button
            type="button"
            data-testid="code-mode-learn"
            onClick={() => setMode('learn')}
            className={`inline-flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${
              mode === 'learn'
                ? 'bg-[#0F2143] text-[#FAF7F0] dark:bg-[#5294FF] dark:text-[#07080A]'
                : 'text-[#4D5E78] dark:text-[#9BA4B5] hover:text-[#0F2143] dark:hover:text-white'
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5" />
            {hi ? 'Learn Basics' : 'Learn'}
          </button>
          <button
            type="button"
            data-testid="code-mode-practice"
            onClick={() => setMode('practice')}
            className={`inline-flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${
              mode === 'practice'
                ? 'bg-[#0F2143] text-[#FAF7F0] dark:bg-[#5294FF] dark:text-[#07080A]'
                : 'text-[#4D5E78] dark:text-[#9BA4B5] hover:text-[#0F2143] dark:hover:text-white'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            {hi ? 'Practice' : 'Practice'}
          </button>
        </div>

        {onOpenFullAcademy && (
          <button
            type="button"
            onClick={onOpenFullAcademy}
            className="px-2.5 py-1.5 rounded-lg border border-[#DDD4C4] dark:border-[#262C38] bg-[#FAF7F1] dark:bg-[#13161E] hover:border-[#0F2143] dark:hover:border-[#5294FF] text-[11px] font-semibold text-[#0F2143] dark:text-[#7EB0FF] whitespace-nowrap"
          >
            {hi ? 'No-Code Studio' : 'Full Studio'}
          </button>
        )}
      </div>

      {/* C / C++ / Python Switcher + X-Ray */}
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex rounded-lg border border-[#DDD4C4] dark:border-[#232833] bg-[#FAF7F1] dark:bg-[#0B0D12] p-0.5">
          {LANG_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                setCodeLang(opt.id);
                setPickedBlank(null);
                setLastRun(null);
              }}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                codeLang === opt.id
                  ? 'bg-white dark:bg-[#222836] text-[#0F2143] dark:text-[#F5F2EB] shadow-2xs'
                  : 'text-[#4D5E78] dark:text-[#8E98AA] hover:text-[#0F2143] dark:hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {mode === 'practice' && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-testid="code-xray-toggle"
              onClick={() => setXrayMode((v) => !v)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors ${
                xrayMode
                  ? 'bg-[#0F2143] border-[#0F2143] text-[#FAF7F0] dark:bg-[#5294FF]/20 dark:border-[#5294FF]/60 dark:text-[#7EB0FF]'
                  : 'border-[#DDD4C4] dark:border-[#232833] bg-[#FAF7F1] dark:bg-[#11141B] text-[#4D5E78] dark:text-[#9BA4B5] hover:text-[#0F2143] dark:hover:text-white'
              }`}
            >
              <Eye className="w-3 h-3" />
              Line X-Ray
            </button>
            <button
              type="button"
              onClick={handleResetStarter}
              aria-label="Reset starter code"
              className="p-1.5 rounded-md border border-[#DDD4C4] dark:border-[#232833] text-[#4D5E78] dark:text-[#9BA4B5] hover:text-[#0F2143] dark:hover:text-white"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* MODE 1: BEGINNER LEARN */}
      {mode === 'learn' ? (
        <div className="space-y-3">
          <div className="grid grid-cols-4 gap-1.5">
            {BEGINNER_CODE_LESSONS.map((les, idx) => (
              <button
                key={les.id}
                type="button"
                onClick={() => {
                  setLessonIdx(idx);
                  setPickedBlank(null);
                }}
                className={`py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                  idx === lessonIdx
                    ? 'bg-[#0F2143] text-[#FAF7F0] border-[#0F2143] dark:bg-[#5294FF] dark:text-[#07080A] dark:border-[#5294FF]'
                    : 'bg-[#FAF7F1] dark:bg-[#11141B] text-[#3B4B66] dark:text-[#C5CDDB] border-[#DDD4C4] dark:border-[#232833] hover:border-[#0F2143]'
                }`}
              >
                L{les.lessonNum}
              </button>
            ))}
          </div>

          <div className="rounded-xl border border-[#DDD4C4] dark:border-[#232833] cc-paper-card p-3.5 space-y-2">
            <h4 className="text-xs font-bold text-[#0F2143] dark:text-[#F5F2EB]">
              {hi ? lesson.title.hinglish : lesson.title.en}
            </h4>
            <p className="text-xs text-[#334460] dark:text-[#C5CDDB] leading-relaxed">
              {hi ? lesson.conceptSummary.hinglish : lesson.conceptSummary.en}
            </p>
            <p className="text-[11px] text-[#9A4E1A] dark:text-[#E59A4B] bg-[#FDF5EB] dark:bg-[#241A10] border border-[#EED3B3] dark:border-[#4A3219] rounded-lg px-2.5 py-1.5">
              {hi ? lesson.realLifeExample.hinglish : lesson.realLifeExample.en}
            </p>
          </div>

          <div className="space-y-2">
            <p className="text-[11px] font-semibold text-[#1E56C5] dark:text-[#7EB0FF]">
              {hi ? lesson.prompt.hinglish : lesson.prompt.en}
            </p>
            <pre className="p-3 rounded-xl bg-[#0F2143] dark:bg-[#08090C] border border-[#1E3563] dark:border-[#232833] font-mono text-xs text-[#F5F2EB] overflow-x-auto">
              <code>
                {lesson.template[codeLang].replace('___', pickedBlank ? `[${pickedBlank}]` : '[ ? ]')}
              </code>
            </pre>
            <div className="flex flex-wrap gap-1.5">
              {lesson.choices[codeLang].map((c) => {
                const picked = pickedBlank === c;
                const correct = c === lesson.correctAnswer[codeLang];
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setPickedBlank(c)}
                    className={`px-2.5 py-1.5 rounded-lg font-mono text-xs font-semibold border transition-colors ${
                      picked
                        ? correct
                          ? 'bg-[#0E7D56] text-white border-[#0E7D56] dark:bg-[#26C485] dark:text-[#07080A]'
                          : 'bg-[#FDF2F4] dark:bg-[#2D1218] text-[#C53045] dark:text-[#F88392] border-[#C53045]'
                        : 'bg-white dark:bg-[#13161E] border-[#DDD4C4] dark:border-[#262C38] text-[#0F2143] dark:text-[#EAE6DD] hover:border-[#0F2143] dark:hover:border-[#5294FF]'
                    }`}
                  >
                    {c}
                  </button>
                );
              })}
            </div>
            {pickedBlank && (
              <div
                className={`rounded-lg border px-3 py-2 text-xs ${
                  pickedBlank === lesson.correctAnswer[codeLang]
                    ? 'bg-[#E7F6EF] dark:bg-[#0F2E22] border-[#9FD9BE] dark:border-[#1E6A4C] text-[#0A6344] dark:text-[#6EE7B7]'
                    : 'bg-[#FDF2F4] dark:bg-[#2D1218] border-[#E5B8BF] dark:border-[#5C2430] text-[#B32438] dark:text-[#F88392]'
                }`}
              >
                {pickedBlank === lesson.correctAnswer[codeLang]
                  ? hi
                    ? lesson.explanationOnSuccess.hinglish
                    : lesson.explanationOnSuccess.en
                  : hi
                    ? 'Dobara try karo — hint dekho!'
                    : 'Try another keyword!'}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleRunLesson}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#0E7D56] hover:bg-[#0B6646] dark:bg-[#26C485] dark:hover:bg-[#38D497] text-white dark:text-[#07080A] text-xs font-bold"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            {`Test on Live ${board.shortName}`}
          </button>
        </div>
      ) : (
        /* MODE 2: PRACTICE & RUN */
        <>
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-[#4D5E78] dark:text-[#9BA4B5] flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5 text-[#B86022] dark:text-[#E59A4B]" />
                {ui.codeChallengeTitle}
              </span>
              <span className="text-xs font-mono font-semibold text-[#B86022] dark:text-[#E59A4B] tabular-nums">
                +{challenge.xp} XP
              </span>
            </div>

            <div className="grid grid-cols-5 gap-1.5">
              {CODE_CHALLENGES.map((ch, idx) => {
                const done = completedCodeIds.includes(ch.id);
                const active = idx === challengeIdx;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => {
                      setChallengeIdx(idx);
                      setShowHint(false);
                      setLastRun(null);
                    }}
                    className={`px-2 py-1.5 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1 transition-colors ${
                      active
                        ? 'bg-[#0F2143] text-[#FAF7F0] border-[#0F2143] dark:bg-[#5294FF] dark:text-[#07080A] dark:border-[#5294FF]'
                        : done
                          ? 'bg-[#E7F6EF] dark:bg-[#0F2E22] text-[#0E7D56] dark:text-[#6EE7B7] border-[#9FD9BE] dark:border-[#1E6A4C]'
                          : 'bg-[#FAF7F1] dark:bg-[#11141B] text-[#3B4B66] dark:text-[#C5CDDB] border-[#DDD4C4] dark:border-[#232833] hover:border-[#0F2143]'
                    }`}
                  >
                    <span>L{ch.level}</span>
                    {done && <CheckCircle2 className="w-3 h-3" />}
                  </button>
                );
              })}
            </div>

            <div className="rounded-xl border border-[#DDD4C4] dark:border-[#232833] cc-paper-card p-3 space-y-1.5">
              <div className="flex items-start justify-between gap-2">
                <h4 className="text-xs font-bold text-[#0F2143] dark:text-[#F5F2EB]">
                  {pickLangText(challenge.title, lang)}
                </h4>
                {isCompleted && (
                  <span className="text-[11px] font-semibold text-[#0E7D56] dark:text-[#26C485] shrink-0">
                    ✓ {ui.completedLabel}
                  </span>
                )}
              </div>
              <p className="text-xs text-[#4D5E78] dark:text-[#9BA4B5] leading-relaxed">
                {pickLangText(challenge.goal, lang)}
              </p>
              <button
                type="button"
                onClick={() => setShowHint((h) => !h)}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1E56C5] dark:text-[#7EB0FF] hover:underline"
              >
                <Lightbulb className="w-3 h-3" />
                {showHint ? 'Hide Hint' : 'Beginner Hint'}
              </button>
              {showHint && (
                <p className="text-xs text-[#0F2143] dark:text-[#DCE8FF] bg-white dark:bg-[#0D1320] border border-[#C6D5F0] dark:border-[#263654] rounded-md px-2.5 py-1.5">
                  {pickLangText(challenge.hint, lang)}
                </p>
              )}
            </div>
          </div>

          {/* Quick Blocks */}
          <div className="flex flex-wrap gap-1.5">
            {QUICK_CODE_BLOCKS.map((blk) => (
              <button
                key={blk.id}
                type="button"
                onClick={() => handleInsertBlock(blk.snippets[codeLang])}
                title={blk.description}
                className="px-2.5 py-1 rounded-md border border-[#DDD4C4] dark:border-[#232833] bg-[#FAF7F1] dark:bg-[#11141B] hover:border-[#0F2143] dark:hover:border-[#5294FF] text-[11px] font-medium text-[#2A3B59] dark:text-[#C5CDDB] transition-colors"
              >
                + {blk.label}
              </button>
            ))}
          </div>

          {/* Navy Blueprint / Obsidian Pitch-Black Code Editor */}
          <div className="rounded-xl overflow-hidden border border-[#1E3563] dark:border-[#232833] bg-[#0F2143] dark:bg-[#08090C]">
            <div className="flex items-center justify-between px-3 py-1.5 bg-[#0A1730] dark:bg-[#11141B] border-b border-[#1E3563] dark:border-[#232833] text-[11px] font-mono text-[#B8C7E0] dark:text-[#9BA4B5]">
              <span className="flex items-center gap-1.5">
                <Code2 className="w-3.5 h-3.5 text-[#7EB0FF]" />
                {board.shortName} · {LANG_OPTIONS.find((l) => l.id === codeLang)?.label}
              </span>
              <span>{xrayMode ? 'Click any line' : `${codeLines.length} lines`}</span>
            </div>

            {xrayMode ? (
              <div data-testid="code-xray-lines" className="p-2 font-mono text-xs space-y-0.5">
                {codeLines.map((line, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setSelectedLineIdx(i)}
                    className={`w-full text-left flex items-start gap-2.5 px-2 py-1 rounded transition-colors ${
                      i === selectedLineIdx
                        ? 'bg-[#5294FF]/25 text-white ring-1 ring-[#5294FF]/50'
                        : 'text-[#DCE5F5] hover:bg-white/5'
                    }`}
                  >
                    <span className="text-[#7E92B5] w-4 text-right shrink-0">{i + 1}</span>
                    <span className="whitespace-pre-wrap break-all">{line || ' '}</span>
                  </button>
                ))}
                <div
                  data-testid="code-xray-explanation"
                  className="mt-2 p-2.5 rounded-lg bg-[#162D59] dark:bg-[#131824] border border-[#2C4B86] dark:border-[#28334A] text-[11px] font-sans text-[#F5F2EB] leading-relaxed"
                >
                  <strong className="text-[#7EB0FF]">Line {selectedLineIdx + 1}: </strong>
                  {explainCodeLine(codeLines[selectedLineIdx] ?? '', lang)}
                </div>
              </div>
            ) : (
              <textarea
                data-testid="code-lab-editor"
                value={currentCode}
                onChange={(e) => handleCodeChange(e.target.value)}
                spellCheck={false}
                rows={7}
                className="w-full min-h-[144px] bg-[#0F2143] dark:bg-[#08090C] text-[#F5F2EB] font-mono text-xs leading-relaxed p-3 outline-none resize-y block"
              />
            )}
          </div>

          {/* Run Code CTA */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="run-code-btn"
              onClick={handleRun}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#0E7D56] hover:bg-[#0B6646] dark:bg-[#26C485] dark:hover:bg-[#38D497] text-white dark:text-[#07080A] text-xs font-bold"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              {ui.runCodeBtn} ({board.shortName})
            </button>
            {isCodeLoopRunning && onStopCodeLoop && (
              <button
                type="button"
                onClick={onStopCodeLoop}
                className="px-3 py-2.5 rounded-lg bg-[#C53045] hover:bg-[#AE273A] text-white text-xs font-semibold whitespace-nowrap"
              >
                Stop Loop
              </button>
            )}
          </div>
        </>
      )}

      {/* Serial Monitor & Feedback */}
      {lastRun && (
        <div className="space-y-2">
          {lastRun.challengeFeedback && (
            <div
              data-testid="code-challenge-feedback"
              className={`rounded-lg border px-3 py-2 text-xs font-medium ${
                lastRun.passedChallenge
                  ? 'bg-[#E7F6EF] dark:bg-[#0F2E22] border-[#9FD9BE] dark:border-[#1E6A4C] text-[#0A6344] dark:text-[#6EE7B7]'
                  : lastRun.errors.length > 0
                    ? 'bg-[#FDF2F4] dark:bg-[#2D1218] border-[#E5B8BF] dark:border-[#5C2430] text-[#B32438] dark:text-[#F88392]'
                    : 'bg-[#FDF5EB] dark:bg-[#241A10] border-[#EED3B3] dark:border-[#4A3219] text-[#9A4E1A] dark:text-[#E59A4B]'
              }`}
            >
              {lastRun.challengeFeedback}
            </div>
          )}

          <div className="rounded-lg border border-[#1E3563] dark:border-[#232833] bg-[#0F2143] dark:bg-[#08090C] overflow-hidden">
            <div className="flex items-center justify-between px-3 py-1.5 bg-[#0A1730] dark:bg-[#11141B] border-b border-[#1E3563] dark:border-[#232833] text-[11px] font-mono text-[#B8C7E0]">
              <span className="flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5 text-[#38D497]" />
                {ui.serialConsoleTitle}
              </span>
              {lastRun.highPins.length > 0 && (
                <span className="text-[#38D497]">HIGH: {lastRun.highPins.join(', ')}</span>
              )}
            </div>
            <div
              data-testid="serial-monitor-output"
              className="p-3 font-mono text-xs space-y-1 max-h-36 overflow-y-auto"
            >
              {lastRun.errors.map((err, i) => (
                <div key={i} className="text-[#F88392]">
                  ! {err}
                </div>
              ))}
              {lastRun.logs.length > 0 ? (
                lastRun.logs.map((line, i) => (
                  <div key={i} className="text-[#6EE7B7]">
                    &gt; {line}
                  </div>
                ))
              ) : (
                lastRun.errors.length === 0 && (
                  <div className="text-[#9BA4B5]">&gt; Program executed cleanly.</div>
                )
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
