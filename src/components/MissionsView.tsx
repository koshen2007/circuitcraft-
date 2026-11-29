import React from 'react';
import { Check, Play, Trophy } from 'lucide-react';
import { getBoardById } from '../data/boards';
import { getUI, pickLangText } from '../data/translations';
import type { BoardSpec, CircuitMission, LanguageCode } from '../types/hardware';

interface MissionsViewProps {
  lang: LanguageCode;
  missions: CircuitMission[];
  customBoards: BoardSpec[];
  completedMissionIds: string[];
  totalXp: number;
  onLaunchMission: (mission: CircuitMission) => void;
}

export const MissionsView: React.FC<MissionsViewProps> = ({
  lang,
  missions,
  customBoards,
  completedMissionIds,
  totalXp,
  onLaunchMission,
}) => {
  const ui = getUI(lang);

  const diffLabel = (d: CircuitMission['difficulty']) =>
    d === 'beginner'
      ? ui.difficultyBeginner
      : d === 'intermediate'
        ? ui.difficultyIntermediate
        : ui.difficultyAdvanced;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            {ui.missionsTitle}
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">{ui.missionsSub}</p>
        </div>

        <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-white border border-slate-200 shrink-0">
          <Trophy className="w-5 h-5 text-amber-500" />
          <div className="font-mono text-sm tabular-nums">
            <span className="font-bold text-slate-900">{totalXp} {ui.xpLabel}</span>
            <span className="text-slate-400 mx-2">·</span>
            <span className="text-slate-600">
              {completedMissionIds.length}/{missions.length}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {missions.map((mission) => {
          const board = getBoardById(mission.boardId, customBoards);
          const done = completedMissionIds.includes(mission.id);

          return (
            <div
              key={mission.id}
              className="flex flex-col justify-between p-5 rounded-xl bg-white border border-slate-200 hover:border-slate-300 transition-colors"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 font-mono tabular-nums">
                  <span>
                    Level {mission.level} · {diffLabel(mission.difficulty)}
                  </span>
                  <span className="font-semibold text-sky-700">+{mission.xp} {ui.xpLabel}</span>
                </div>

                <h2 className="text-base font-semibold text-slate-900 leading-snug">
                  {pickLangText(mission.title, lang)}
                </h2>

                <p className="text-xs text-slate-600 leading-relaxed">
                  {pickLangText(mission.subtitle, lang)}
                </p>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 font-mono">
                  <span>{board.shortName}</span>
                  <span>
                    {mission.components.length} parts · {mission.steps.length} steps
                  </span>
                </div>
              </div>

              <div className="mt-5 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onLaunchMission(mission)}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-slate-900 hover:bg-sky-700 text-white text-xs font-semibold transition-colors"
                >
                  <Play className="w-3.5 h-3.5" />
                  {ui.launchMission}
                </button>
                {done && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-semibold text-emerald-700">
                    <Check className="w-4 h-4" />
                    {ui.completedLabel}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
