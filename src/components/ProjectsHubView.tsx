import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Code2,
  Cpu,
  Eye,
  Gamepad2,
  Layers,
  Play,
  Trophy,
  Wrench,
} from 'lucide-react';
import { getBoardById } from '../data/boards';
import { pickLangText } from '../data/translations';
import {
  BOARD_FAMILY_FILTERS,
  MASTERY_TIERS,
  computePlayerRank,
  filterCampaignLevels,
  getMissionMasteryTier,
  getMissionSkills,
} from '../engine/gameProgression';
import { buildBillOfMaterials } from '../engine/projectStorage';
import type {
  BoardFamilyFilter,
  BoardSpec,
  CircuitMission,
  LanguageCode,
  MasteryTier,
} from '../types/hardware';
import type { UIStrings } from '../data/translations';

interface ProjectsHubViewProps {
  missions: CircuitMission[];
  customBoards: BoardSpec[];
  completedMissionIds: string[];
  totalXp: number;
  lang: LanguageCode;
  ui: UIStrings;
  onLaunchMission: (mission: CircuitMission, prewired?: boolean) => void;
  onOpenTeardown: (boardId: string) => void;
}

const TIER_STYLES: Record<
  MasteryTier,
  { border: string; badge: string; dot: string; heading: string }
> = {
  'super-beginner': {
    border: 'border-emerald-500/35',
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
    dot: 'bg-emerald-400',
    heading: 'text-emerald-300',
  },
  builder: {
    border: 'border-sky-500/35',
    badge: 'bg-sky-500/15 text-sky-300 border-sky-500/40',
    dot: 'bg-sky-400',
    heading: 'text-sky-300',
  },
  pro: {
    border: 'border-amber-500/35',
    badge: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
    dot: 'bg-amber-400',
    heading: 'text-amber-300',
  },
  master: {
    border: 'border-violet-500/35',
    badge: 'bg-violet-500/15 text-violet-300 border-violet-500/40',
    dot: 'bg-violet-400',
    heading: 'text-violet-300',
  },
};

export const ProjectsHubView: React.FC<ProjectsHubViewProps> = ({
  missions,
  customBoards,
  completedMissionIds,
  totalXp,
  lang,
  ui,
  onLaunchMission,
  onOpenTeardown,
}) => {
  const isHi = lang === 'hinglish' || lang === 'hi' || lang === 'ur';
  const [boardFamily, setBoardFamily] = useState<BoardFamilyFilter>('all');
  const [selectedTier, setSelectedTier] = useState<'all' | MasteryTier>('all');

  const rank = useMemo(() => computePlayerRank(totalXp), [totalXp]);

  const filteredMissions = useMemo(
    () => filterCampaignLevels(missions, boardFamily, selectedTier),
    [missions, boardFamily, selectedTier],
  );

  const groupedByTier = useMemo(() => {
    return MASTERY_TIERS.map((tierMeta) => ({
      meta: tierMeta,
      items: filteredMissions.filter((m) => getMissionMasteryTier(m) === tierMeta.id),
    })).filter((group) => group.items.length > 0);
  }, [filteredMissions]);

  return (
    <div
      data-testid="projects-hub-view"
      className="max-w-[1440px] mx-auto w-full px-4 sm:px-6 pt-6 pb-20 space-y-6"
    >
      {/* Campaign Hero + Player Rank XP Card */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div className="space-y-1.5 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-sky-400">
            <Gamepad2 className="w-4 h-4" />
            <span>
              {isHi
                ? 'GAME CAMPAIGN · SUPER BEGINNER SE MASTER LEVEL TAK'
                : 'GAME CAMPAIGN · SUPER BEGINNER TO MASTER ROADMAP'}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-50 tracking-tight font-[Outfit]">
            {isHi
              ? 'Hardware, Transistors & Coding Levels Khelo aur Seekho'
              : 'Master Circuits, Transistors & Coding Level by Level'}
          </h1>
          <p className="text-sm text-slate-400 leading-relaxed">
            {isHi
              ? 'Apna board chuno (ESP32, Arduino Uno R4, Raspberry Pi 5, Pico 2 W, STM32 ya Jetson AI) — Tier 1 se Tier 4 tak khud wire karke aur code chala kar XP jeeto!'
              : 'Pick your board family and play through 4 mastery tiers — wire components yourself in Play Mode or inspect a live Demo first.'}
          </p>
        </div>

        {/* Player Rank & XP Progression */}
        <div className="w-full lg:w-80 rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-2.5 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/35 flex items-center justify-center">
                <Trophy className="w-4 h-4 text-amber-400" />
              </div>
              <div>
                <div className="text-[11px] font-mono text-amber-400">
                  RANK {rank.levelNum} · {totalXp} XP
                </div>
                <div className="text-xs font-bold text-slate-100">
                  {isHi ? rank.rankTitle.hinglish : rank.rankTitle.en}
                </div>
              </div>
            </div>
            <span className="text-xs font-mono text-slate-400 tabular-nums">
              {completedMissionIds.length}/{missions.length}
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-slate-950 overflow-hidden border border-slate-800">
            <div
              className="h-full bg-gradient-to-r from-emerald-400 via-sky-400 to-violet-400 transition-all duration-300"
              style={{ width: `${Math.max(8, rank.progressPct)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Board Family Filter Bar + Tier Filter Bar */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {BOARD_FAMILY_FILTERS.map((bf) => (
            <button
              key={bf.id}
              type="button"
              data-testid={`campaign-board-${bf.id}`}
              onClick={() => setBoardFamily(bf.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap ${
                boardFamily === bf.id
                  ? 'bg-sky-500 text-slate-950 border-sky-400'
                  : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700 hover:text-white'
              }`}
            >
              {isHi ? bf.label.hinglish : bf.label.en}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            data-testid="campaign-tier-all"
            onClick={() => setSelectedTier('all')}
            className={`px-3 py-1 rounded-lg text-[11px] font-mono font-semibold border transition-colors ${
              selectedTier === 'all'
                ? 'bg-slate-100 text-slate-950 border-slate-100'
                : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            {isHi ? `All Tiers (${filteredMissions.length})` : `All Tiers (${filteredMissions.length})`}
          </button>
          {MASTERY_TIERS.map((tier) => {
            const st = TIER_STYLES[tier.id];
            const active = selectedTier === tier.id;
            return (
              <button
                key={tier.id}
                type="button"
                data-testid={`campaign-tier-${tier.id}`}
                onClick={() => setSelectedTier(tier.id)}
                className={`px-3 py-1 rounded-lg text-[11px] font-mono font-semibold border transition-colors ${
                  active
                    ? st.badge
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {tier.badge} · {isHi ? tier.title.hinglish.split(' (')[0] : tier.title.en.split(' (')[0]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Grouped Tier Progression Roadmap */}
      <div className="space-y-8">
        {groupedByTier.map(({ meta, items }) => {
          const st = TIER_STYLES[meta.id];
          const tierDone = items.filter((m) => completedMissionIds.includes(m.id)).length;

          return (
            <section key={meta.id} data-testid={`tier-section-${meta.id}`} className="space-y-4">
              {/* Tier Header */}
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-2 border-b border-slate-800/80">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border text-[10px] font-mono font-bold ${st.badge}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                      {meta.badge}
                    </span>
                    <h2 className="text-base sm:text-lg font-bold text-slate-100 font-[Outfit]">
                      {isHi ? meta.title.hinglish : meta.title.en}
                    </h2>
                  </div>
                  <p className="text-xs text-slate-400">
                    {isHi ? meta.subtitle.hinglish : meta.subtitle.en}
                  </p>
                </div>
                <span className="text-xs font-mono text-slate-400 shrink-0 tabular-nums">
                  {tierDone}/{items.length} {isHi ? 'completed' : 'cleared'}
                </span>
              </div>

              {/* Level Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {items.map((mission) => {
                  const board = getBoardById(mission.boardId, customBoards);
                  const done = completedMissionIds.includes(mission.id);
                  const bom = buildBillOfMaterials(board, mission.components, mission.targetWires);
                  const skills = getMissionSkills(mission);

                  return (
                    <div
                      key={mission.id}
                      data-testid={`project-card-${mission.id}`}
                      className={`flex flex-col justify-between p-4 sm:p-5 rounded-2xl bg-slate-900/95 border transition-colors ${
                        done ? 'border-emerald-500/50' : `${st.border} hover:border-slate-600`
                      }`}
                    >
                      <div className="space-y-3">
                        {/* Top Metadata Row */}
                        <div className="flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums">
                          <span className="inline-flex items-center gap-1.5 text-sky-300 font-semibold">
                            <Cpu className="w-3.5 h-3.5" />
                            {board.shortName}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-amber-400">+{mission.xp} XP</span>
                            {done && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                          </div>
                        </div>

                        {/* Title & Subtitle */}
                        <div className="space-y-1">
                          <h3 className="text-sm sm:text-base font-bold text-slate-50 leading-snug">
                            {pickLangText(mission.title, lang)}
                          </h3>
                          <p className="text-xs text-slate-400 leading-relaxed line-clamp-2">
                            {pickLangText(mission.subtitle, lang)}
                          </p>
                        </div>

                        {/* Dual Skill Chips (Hardware + Programming) */}
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-950 border border-slate-800 text-[11px] text-slate-300">
                            <Wrench className="w-3 h-3 text-amber-400 shrink-0" />
                            {skills.hardware}
                          </span>
                          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-950 border border-slate-800 text-[11px] text-sky-300">
                            <Code2 className="w-3 h-3 text-sky-400 shrink-0" />
                            {skills.coding}
                          </span>
                        </div>

                        <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400 font-mono tabular-nums">
                          <span>
                            {mission.steps.length} {isHi ? 'wiring steps' : 'steps'} · {mission.components.length} parts
                          </span>
                          <span>~₹{bom.totalInr}</span>
                        </div>
                      </div>

                      {/* Play (Build Yourself) + Demo + X-Ray */}
                      <div className="mt-4 flex items-center gap-1.5">
                        <button
                          type="button"
                          data-testid={`play-level-${mission.id}`}
                          onClick={() => onLaunchMission(mission, false)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold whitespace-nowrap transition-colors"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          {isHi ? 'Khud Banao' : 'Play Level'}
                        </button>
                        <button
                          type="button"
                          data-testid={`launch-project-${mission.id}`}
                          onClick={() => onLaunchMission(mission, true)}
                          title={isHi ? 'Ready-wired Demo dekho' : 'Watch pre-wired live demo'}
                          className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-medium whitespace-nowrap"
                        >
                          <Eye className="w-3.5 h-3.5 text-emerald-400" />
                          Demo
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenTeardown(board.id)}
                          title={isHi ? 'Board ko Tod Ke Dekho' : 'X-Ray Teardown Board'}
                          className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-medium whitespace-nowrap"
                        >
                          <Layers className="w-3.5 h-3.5 text-sky-400" />
                          X-Ray
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}

        {groupedByTier.length === 0 && (
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center space-y-2">
            <p className="text-sm text-slate-300 font-semibold">
              {isHi ? 'Is filter me koi level nahi mila.' : 'No levels match this combination yet.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setBoardFamily('all');
                setSelectedTier('all');
              }}
              className="px-4 py-2 rounded-xl bg-sky-500 text-slate-950 text-xs font-bold"
            >
              {isHi ? 'Sabhi Levels Dikhao' : 'Show All Levels'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
