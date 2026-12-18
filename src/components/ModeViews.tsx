import React from 'react';
import { Calendar, CheckCircle2, Layers, Play, RotateCcw } from 'lucide-react';
import { getRankForScore } from '../data/catalog';
import { PackDefinition, UserProgress } from '../types/game';
import { formatReadableDate, getDailyNumber, getPastDateKeys } from '../utils/seeding';
import { getAllAvailablePacks, getPromptsForPack } from '../utils/storage';

interface ArchiveViewProps {
  progress: UserProgress;
  onStartArchiveDate: (dateKey: string) => void;
  onViewArchiveSonarLog: (dateKey: string) => void;
}

export const ArchiveView: React.FC<ArchiveViewProps> = ({
  progress,
  onStartArchiveDate,
  onViewArchiveSonarLog,
}) => {
  const pastDates = getPastDateKeys(14);

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8 space-y-6">
      <div>
        <div className="text-xs font-medium text-cyan-300 mb-1">14-Day Trench Records</div>
        <h1 className="font-display text-3xl font-bold text-white">Daily Archive</h1>
        <p className="text-sm text-slate-300 mt-1.5">
          Replay past deterministic daily descents or inspect your completed Sonar Logs.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {pastDates.map((dateKey) => {
          const completed = progress.archiveCompletions[dateKey] ?? progress.dailyCompletions[dateKey];
          const diveNum = getDailyNumber(dateKey);
          const rank = completed ? getRankForScore(completed.totalPoints) : null;

          return (
            <div
              key={dateKey}
              className="rounded-xl border border-slate-800 bg-slate-900/65 p-5 flex items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <Calendar className="w-3.5 h-3.5 text-cyan-300" />
                  <span className="font-mono">Daily #{diveNum}</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatReadableDate(dateKey)}</span>
                </div>

                {completed ? (
                  <div className="flex items-center gap-2 text-sm font-semibold text-emerald-200">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>
                      {completed.totalMeters.toLocaleString()} m ({rank?.title})
                    </span>
                  </div>
                ) : (
                  <div className="text-sm font-medium text-slate-200">Uncharted Dive</div>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {completed && (
                  <button
                    type="button"
                    onClick={() => onViewArchiveSonarLog(dateKey)}
                    className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-medium text-slate-200 hover:border-cyan-400/50 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Sonar Log
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onStartArchiveDate(dateKey)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-400 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-300 transition-colors whitespace-nowrap cursor-pointer"
                >
                  {completed ? <RotateCcw className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{completed ? 'Replay' : 'Dive'}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface EndlessViewProps {
  progress: UserProgress;
  onStartNewEndless: () => void;
  onResumeEndless: (runNumber: number) => void;
  onReplayEndless: (runNumber: number) => void;
  onToggleZenMode: () => void;
}

export const EndlessView: React.FC<EndlessViewProps> = ({
  progress,
  onStartNewEndless,
  onResumeEndless,
  onReplayEndless,
  onToggleZenMode,
}) => {
  const runs = Object.values(progress.endlessRuns).sort((a, b) => b.runNumber - a.runNumber);

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8 space-y-8">
      <section className="rounded-xl border border-cyan-500/25 bg-slate-900/75 p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="text-xs font-medium text-cyan-300">Unlimited Numbered Expeditions</div>
          <h1 className="font-display text-3xl font-bold text-white">Endless Expedition</h1>
          <p className="text-sm text-slate-300 max-w-xl leading-relaxed">
            Launch unlimited 7-prompt dives. Mid-dive progress saves automatically so you can resume anytime,
            and replays record your personal best depth.
          </p>
          <div className="pt-1">
            <button
              type="button"
              onClick={onToggleZenMode}
              className="text-xs font-medium text-teal-300 hover:text-teal-200 underline underline-offset-4 cursor-pointer"
            >
              {progress.settings.zenMode
                ? 'Untimed Zen Mode Active (Click to switch to 25s Shot Clock)'
                : '25s Shot Clock Active (Click to enable Untimed Zen Mode)'}
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={onStartNewEndless}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-cyan-400 px-6 py-3.5 text-sm font-semibold text-slate-950 hover:bg-cyan-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Play className="w-4 h-4" />
          <span>Start Dive #{progress.nextEndlessNumber}</span>
        </button>
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-xl font-semibold text-white">Local Expedition Log</h2>

        {runs.length === 0 ? (
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-8 text-center text-sm text-slate-400">
            No Endless dives logged yet. Start Dive #{progress.nextEndlessNumber} above to chart your first expedition.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {runs.map((entry) => {
              const hasResume = Boolean(entry.inProgressState);
              const rank = entry.completed ? getRankForScore(entry.bestScore) : null;

              return (
                <div
                  key={entry.runNumber}
                  className="rounded-xl border border-slate-800 bg-slate-900/65 p-5 flex items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <span className="font-mono font-semibold text-cyan-300">
                        Endless #{entry.runNumber}
                      </span>
                      {hasResume && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-amber-300 font-semibold">
                            In Progress ({entry.inProgressState!.currentRoundIndex + 1}/{entry.promptIds.length})
                          </span>
                        </>
                      )}
                      {!hasResume && entry.completed && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{entry.attempts} attempt{entry.attempts > 1 ? 's' : ''}</span>
                        </>
                      )}
                    </div>

                    {entry.completed ? (
                      <div className="text-sm font-semibold text-white">
                        Best: {(entry.bestScore * 10).toLocaleString()} m{' '}
                        <span className="text-xs font-normal text-slate-400">
                          ({entry.bestScore} pts · {rank?.title})
                        </span>
                      </div>
                    ) : (
                      <div className="text-sm font-medium text-slate-200">
                        Current Depth: {(entry.inProgressState?.totalMeters ?? 0).toLocaleString()} m
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {hasResume ? (
                      <button
                        type="button"
                        onClick={() => onResumeEndless(entry.runNumber)}
                        className="rounded-lg bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        RESUME
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onReplayEndless(entry.runNumber)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-cyan-400/50 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Replay</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

interface PacksViewProps {
  progress: UserProgress;
  onStartPack: (pack: PackDefinition) => void;
  onOpenPackStudio: () => void;
}

export const PacksView: React.FC<PacksViewProps> = ({
  progress,
  onStartPack,
  onOpenPackStudio,
}) => {
  const packs = getAllAvailablePacks(progress);

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-cyan-300 mb-1">Curated Topic Decks</div>
          <h1 className="font-display text-3xl font-bold text-white">Themed Expeditions</h1>
          <p className="text-sm text-slate-300 mt-1.5">
            Dive into focused category decks or import your own custom packs via Pack Studio.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenPackStudio}
          className="inline-flex items-center gap-2 rounded-lg border border-cyan-500/40 bg-slate-900/80 px-4 py-2.5 text-xs font-semibold text-cyan-200 hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
        >
          <Layers className="w-4 h-4" />
          <span>Open Pack Studio</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {packs.map((pack) => {
          const packPrompts = getPromptsForPack(pack, progress);
          const bestPts = progress.packBestScores[pack.id];

          return (
            <div
              key={pack.id}
              className="rounded-xl border border-slate-800 bg-slate-900/70 p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <span>{packPrompts.length} Prompts</span>
                  {pack.isCustom && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-teal-300 font-medium">Custom Pack</span>
                    </>
                  )}
                </div>
                <h2 className="font-display text-xl font-bold text-white">{pack.title}</h2>
                <p className="text-sm text-slate-300 leading-relaxed">{pack.subtitle}</p>
              </div>

              <div className="pt-4 border-t border-slate-800/80 flex items-center justify-between gap-3">
                <div className="text-xs font-mono text-slate-400 tabular-nums">
                  {bestPts !== undefined ? `Best: ${(bestPts * 10).toLocaleString()} m` : 'Not attempted'}
                </div>

                <button
                  type="button"
                  onClick={() => onStartPack(pack)}
                  disabled={packPrompts.length === 0}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-300 disabled:opacity-40 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Dive Pack</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
