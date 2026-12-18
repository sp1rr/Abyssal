import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Calendar, Flame, Layers, Play, Sparkles } from 'lucide-react';
import { CORE_PROMPTS, getOceanZoneForMeters, getRankForScore } from './data/catalog';
import { CompanionArtwork } from './components/CompanionArtwork';
import { DescentGame } from './components/DescentGame';
import { Header } from './components/Header';
import { HowToPlayModal, LogbookModal, PackStudioModal } from './components/Modals';
import { ArchiveView, EndlessView, PacksView } from './components/ModeViews';
import { PressurePop } from './components/PressurePop';
import { SonarLog } from './components/SonarLog';
import {
  ActiveRunState,
  CompanionDef,
  CompanionId,
  NavDestination,
  PackDefinition,
  PromptItem,
  UserProgress,
} from './types/game';
import { soundFX } from './utils/audio';
import {
  formatReadableDate,
  getDailyNumber,
  getLocalDateKey,
  hashString,
  pickPromptsDeterministically,
} from './utils/seeding';
import {
  getAllPrompts,
  getPromptMap,
  getPromptsForPack,
  loadProgress,
  recordCompletedRun,
  saveEndlessInProgress,
  saveProgress,
} from './utils/storage';

export default function App() {
  const [progress, setProgress] = useState<UserProgress>(() => loadProgress());
  const [activeNav, setActiveNav] = useState<NavDestination>('home');
  const [activeRun, setActiveRun] = useState<ActiveRunState | null>(null);
  const [completedSonarRun, setCompletedSonarRun] = useState<ActiveRunState | null>(null);
  const [newlyUnlockedCompanions, setNewlyUnlockedCompanions] = useState<CompanionDef[]>([]);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [logbookOpen, setLogbookOpen] = useState(false);
  const [howToPlayOpen, setHowToPlayOpen] = useState(false);
  const [packStudioOpen, setPackStudioOpen] = useState(false);

  // Keep Web Audio synced with persisted user settings
  useEffect(() => {
    soundFX.setEnabled(progress.settings.soundEnabled);
  }, [progress.settings.soundEnabled]);

  // Persist progress whenever it updates
  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  const allPrompts = useMemo(() => getAllPrompts(progress), [progress]);
  const promptMap = useMemo(() => getPromptMap(progress), [progress]);
  const todayKey = getLocalDateKey();
  const todayDailyCompleted = progress.dailyCompletions[todayKey];
  const todayDailyNumber = getDailyNumber(todayKey);

  // Background ocean gradient smoothly deepens as active dive meters increase
  const activeMeters = activeRun?.totalMeters ?? completedSonarRun?.totalMeters ?? 0;
  const activeZone = getOceanZoneForMeters(activeMeters);

  const updateProgress = (updater: (prev: UserProgress) => UserProgress) => {
    setProgress((prev) => updater(prev));
  };

  const handleToggleSound = () => {
    updateProgress((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        soundEnabled: !prev.settings.soundEnabled,
      },
    }));
  };

  const handleToggleZenMode = () => {
    updateProgress((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        zenMode: !prev.settings.zenMode,
      },
    }));
  };

  const handleEquipCompanion = (id: CompanionId) => {
    updateProgress((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        equippedCompanion: id,
      },
    }));
  };

  /* --------------------------- Launchers per Mode --------------------------- */

  const startDailyDescent = () => {
    const existing = progress.dailyCompletions[todayKey];
    if (existing) {
      setActiveRun(null);
      setCompletedSonarRun(existing);
      setNewlyUnlockedCompanions([]);
      setActiveNav('daily');
      return;
    }

    const seed = hashString(`abyssal-daily-${todayKey}`);
    const selected = pickPromptsDeterministically(CORE_PROMPTS, seed, 7);
    const run: ActiveRunState = {
      runId: `daily-${todayKey}`,
      mode: 'daily',
      dateKey: todayKey,
      seed,
      promptIds: selected.map((p) => p.id),
      currentRoundIndex: 0,
      results: [],
      totalPoints: 0,
      totalMeters: 0,
      zenMode: progress.settings.zenMode,
      startedAt: new Date().toISOString(),
    };
    setCompletedSonarRun(null);
    setNewlyUnlockedCompanions([]);
    setActiveRun(run);
    setActiveNav('daily');
  };

  const startArchiveDate = (dateKey: string) => {
    const seed = hashString(`abyssal-daily-${dateKey}`);
    const selected = pickPromptsDeterministically(CORE_PROMPTS, seed, 7);
    const run: ActiveRunState = {
      runId: `archive-${dateKey}-${Date.now()}`,
      mode: 'archive',
      dateKey,
      seed,
      promptIds: selected.map((p) => p.id),
      currentRoundIndex: 0,
      results: [],
      totalPoints: 0,
      totalMeters: 0,
      zenMode: progress.settings.zenMode,
      startedAt: new Date().toISOString(),
    };
    setCompletedSonarRun(null);
    setNewlyUnlockedCompanions([]);
    setActiveRun(run);
    setActiveNav('archive');
  };

  const viewArchiveSonarLog = (dateKey: string) => {
    const log = progress.archiveCompletions[dateKey] ?? progress.dailyCompletions[dateKey];
    if (!log) return;
    setActiveRun(null);
    setCompletedSonarRun(log);
    setNewlyUnlockedCompanions([]);
    setActiveNav('archive');
  };

  const startNewEndless = () => {
    const runNumber = progress.nextEndlessNumber;
    const seed = hashString(`abyssal-endless-${runNumber}-${Date.now()}`);
    const recentEndlessPromptIds = new Set<string>();
    const recentRuns = Object.values(progress.endlessRuns)
      .sort((a, b) => b.runNumber - a.runNumber)
      .slice(0, 3);
    for (const r of recentRuns) {
      for (const id of r.promptIds) {
        recentEndlessPromptIds.add(id);
      }
    }
    const freshPool = allPrompts.filter((p) => !recentEndlessPromptIds.has(p.id));
    const sourcePool = freshPool.length >= 7 ? freshPool : allPrompts;
    const selected = pickPromptsDeterministically(sourcePool, seed, 7);
    const run: ActiveRunState = {
      runId: `endless-${runNumber}`,
      mode: 'endless',
      endlessNumber: runNumber,
      seed,
      promptIds: selected.map((p) => p.id),
      currentRoundIndex: 0,
      results: [],
      totalPoints: 0,
      totalMeters: 0,
      zenMode: progress.settings.zenMode,
      startedAt: new Date().toISOString(),
    };
    updateProgress((prev) => saveEndlessInProgress(prev, run));
    setCompletedSonarRun(null);
    setNewlyUnlockedCompanions([]);
    setActiveRun(run);
    setActiveNav('endless');
  };

  const resumeEndless = (runNumber: number) => {
    const summary = progress.endlessRuns[runNumber];
    if (!summary?.inProgressState) return;
    setCompletedSonarRun(null);
    setNewlyUnlockedCompanions([]);
    setActiveRun(summary.inProgressState);
    setActiveNav('endless');
  };

  const replayEndless = (runNumber: number) => {
    const summary = progress.endlessRuns[runNumber];
    if (!summary) return;
    const run: ActiveRunState = {
      runId: `endless-${runNumber}-replay-${Date.now()}`,
      mode: 'endless',
      endlessNumber: runNumber,
      seed: summary.seed,
      promptIds: summary.promptIds,
      currentRoundIndex: 0,
      results: [],
      totalPoints: 0,
      totalMeters: 0,
      zenMode: progress.settings.zenMode,
      startedAt: new Date().toISOString(),
    };
    updateProgress((prev) => saveEndlessInProgress(prev, run));
    setCompletedSonarRun(null);
    setNewlyUnlockedCompanions([]);
    setActiveRun(run);
    setActiveNav('endless');
  };

  const startPack = (pack: PackDefinition) => {
    const packPrompts = getPromptsForPack(pack, progress);
    if (packPrompts.length === 0) return;
    const seed = hashString(`abyssal-pack-${pack.id}-${Date.now()}`);
    const selected = pickPromptsDeterministically(packPrompts, seed, Math.min(7, packPrompts.length));
    const run: ActiveRunState = {
      runId: `pack-${pack.id}-${Date.now()}`,
      mode: 'pack',
      packId: pack.id,
      packTitle: pack.title,
      seed,
      promptIds: selected.map((p) => p.id),
      currentRoundIndex: 0,
      results: [],
      totalPoints: 0,
      totalMeters: 0,
      zenMode: progress.settings.zenMode,
      startedAt: new Date().toISOString(),
    };
    setCompletedSonarRun(null);
    setNewlyUnlockedCompanions([]);
    setActiveRun(run);
    setActiveNav('packs');
  };

  const handleNavigate = (dest: NavDestination) => {
    setActiveRun(null);
    setCompletedSonarRun(null);
    setNewlyUnlockedCompanions([]);
    if (dest === 'daily') {
      startDailyDescent();
      return;
    }
    setActiveNav(dest);
  };

  const handleUpdateRunProgress = (updatedRun: ActiveRunState) => {
    setActiveRun(updatedRun);
    if (updatedRun.mode === 'endless') {
      updateProgress((prev) => saveEndlessInProgress(prev, updatedRun));
    }
  };

  const handleFinishRun = (completed: ActiveRunState) => {
    let unlockedNow: CompanionDef[] = [];
    setProgress((prev) => {
      const res = recordCompletedRun(prev, completed);
      unlockedNow = res.newlyUnlocked;
      return res.next;
    });
    setActiveRun(null);
    setCompletedSonarRun(completed);
    setNewlyUnlockedCompanions(unlockedNow);
  };

  const activeRunPrompts: PromptItem[] = useMemo(() => {
    if (!activeRun) return [];
    return activeRun.promptIds
      .map((id) => promptMap.get(id))
      .filter((p): p is PromptItem => Boolean(p));
  }, [activeRun, promptMap]);

  return (
    <div
      className="min-h-screen flex flex-col transition-colors duration-1000"
      style={{
        background: `radial-gradient(circle at 50% 0%, rgba(14, 58, 92, 0.35), transparent 65%), ${activeZone.bgHex}`,
      }}
    >
      <Header
        activeNav={activeNav}
        isPlayingGame={Boolean(activeRun || completedSonarRun)}
        drawerOpen={drawerOpen}
        soundEnabled={progress.settings.soundEnabled}
        zenMode={progress.settings.zenMode}
        onNavigate={handleNavigate}
        onToggleDrawer={setDrawerOpen}
        onOpenLogbook={() => setLogbookOpen(true)}
        onOpenHowToPlay={() => setHowToPlayOpen(true)}
        onOpenPackStudio={() => setPackStudioOpen(true)}
        onToggleSound={handleToggleSound}
        onToggleZenMode={handleToggleZenMode}
      />

      <main className="flex-1">
        {/* Active Gameplay */}
        {activeRun && activeRunPrompts.length > 0 ? (
          <DescentGame
            key={activeRun.runId}
            initialRun={activeRun}
            prompts={activeRunPrompts}
            companionId={progress.settings.equippedCompanion}
            soundEnabled={progress.settings.soundEnabled}
            onToggleSound={handleToggleSound}
            onUpdateProgressRun={handleUpdateRunProgress}
            onFinishRun={handleFinishRun}
            onExitRun={() => {
              setActiveRun(null);
              setActiveNav('home');
            }}
          />
        ) : completedSonarRun ? (
          <SonarLog
            run={completedSonarRun}
            promptMap={promptMap}
            newlyUnlockedCompanions={newlyUnlockedCompanions}
            onPlayAgain={
              completedSonarRun.mode === 'endless' && completedSonarRun.endlessNumber !== undefined
                ? () => replayEndless(completedSonarRun.endlessNumber!)
                : completedSonarRun.mode === 'archive' && completedSonarRun.dateKey
                  ? () => startArchiveDate(completedSonarRun.dateKey!)
                  : undefined
            }
            onBackHome={() => {
              setCompletedSonarRun(null);
              setActiveNav('home');
            }}
          />
        ) : activeNav === 'pressure_pop' ? (
          <PressurePop
            allPrompts={allPrompts}
            onBackHome={() => setActiveNav('home')}
          />
        ) : activeNav === 'archive' ? (
          <ArchiveView
            progress={progress}
            onStartArchiveDate={startArchiveDate}
            onViewArchiveSonarLog={viewArchiveSonarLog}
          />
        ) : activeNav === 'endless' ? (
          <EndlessView
            progress={progress}
            onStartNewEndless={startNewEndless}
            onResumeEndless={resumeEndless}
            onReplayEndless={replayEndless}
            onToggleZenMode={handleToggleZenMode}
          />
        ) : activeNav === 'packs' ? (
          <PacksView
            progress={progress}
            onStartPack={startPack}
            onOpenPackStudio={() => setPackStudioOpen(true)}
          />
        ) : (
          /* HARBOR HOME HUB */
          <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 sm:py-14 space-y-12">
            {/* Hero Section */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              <div className="lg:col-span-8 rounded-xl border border-cyan-500/25 bg-slate-900/70 p-7 sm:p-10 flex flex-col justify-between gap-8">
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-cyan-300">
                    <span>Deep-Sea Reverse Trivia</span>
                    <span className="text-slate-600" aria-hidden="true">·</span>
                    <span className="text-slate-300">Daily Dive #{todayDailyNumber}</span>
                    <span className="text-slate-600" aria-hidden="true">·</span>
                    <span className="text-slate-400">{formatReadableDate(todayKey)}</span>
                  </div>

                  <h1 className="font-display text-4xl sm:text-5xl font-bold text-white tracking-tight leading-tight max-w-2xl">
                    Skip the obvious answers to reach the ocean floor.
                  </h1>

                  <p className="text-base text-slate-300 max-w-xl leading-relaxed">
                    Every valid answer sends your bathysphere deeper—up to 1,000 meters per prompt for rare
                    Abyssal Gems. Dodge crowded Mirage traps across 7 open-ended rounds.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={startDailyDescent}
                    className="inline-flex items-center gap-2.5 rounded-lg bg-cyan-400 px-6 py-3.5 text-sm font-semibold text-slate-950 hover:bg-cyan-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Play className="w-4 h-4" />
                    <span>
                      {todayDailyCompleted ? 'View Today’s Sonar Log' : 'Start Daily Descent'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setHowToPlayOpen(true)}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-950/70 px-5 py-3.5 text-sm font-medium text-slate-200 hover:border-cyan-400/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Rules & Scoring Tiers</span>
                  </button>
                </div>
              </div>

              {/* Right Companion & Streak Status Card */}
              <div className="lg:col-span-4 rounded-xl border border-slate-800 bg-slate-900/60 p-7 flex flex-col justify-between gap-6">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="text-xs text-slate-400">Active Submersible</div>
                    <div className="font-display text-lg font-bold text-white mt-0.5">
                      {progress.settings.equippedCompanion === 'nautilus_drone'
                        ? 'Nautilus Drone'
                        : progress.settings.equippedCompanion === 'biolum_jelly'
                          ? 'Bioluminescent Jelly'
                          : progress.settings.equippedCompanion === 'angler_scout'
                            ? 'Angler Scout'
                            : progress.settings.equippedCompanion === 'bathyscaphe_mk2'
                              ? 'Bathyscaphe Mk-II'
                              : 'Void Leviathan'}
                    </div>
                  </div>
                  <CompanionArtwork
                    id={progress.settings.equippedCompanion}
                    size={60}
                    className="animate-float-gentle"
                  />
                </div>

                <div className="space-y-3 border-t border-slate-800/90 pt-5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-400 flex items-center gap-2">
                      <Flame className="w-4 h-4 text-amber-400" />
                      Daily Streak
                    </span>
                    <span className="font-mono font-bold text-white tabular-nums">
                      {progress.currentDailyStreak} day{progress.currentDailyStreak === 1 ? '' : 's'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-400">Best Run Depth</span>
                    <span className="font-mono font-bold text-cyan-200 tabular-nums">
                      {(progress.bestRunScore * 10).toLocaleString()} m
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-400">Best Rank</span>
                    <span className="font-medium text-emerald-300">
                      {progress.bestRunScore > 0 ? getRankForScore(progress.bestRunScore).title : 'Unranked'}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setLogbookOpen(true)}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-slate-700/80 bg-slate-950/70 px-4 py-2.5 text-xs font-semibold text-slate-200 hover:border-cyan-400/50 transition-colors cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5 text-cyan-300" />
                  <span>Open Logbook & Buddies</span>
                </button>
              </div>
            </section>

            {/* Secondary Modes Strip (4-column KPI/Mode row) */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <button
                type="button"
                onClick={() => setActiveNav('endless')}
                className="text-left rounded-xl border border-slate-800 bg-slate-900/60 p-6 hover:border-cyan-400/45 transition-colors flex flex-col justify-between gap-4 cursor-pointer"
              >
                <div className="space-y-2">
                  <div className="text-xs font-medium text-cyan-300">Unlimited Dives</div>
                  <h2 className="font-display text-xl font-bold text-white">Endless Expedition</h2>
                  <p className="text-sm text-slate-400 leading-relaxed">
                    Play numbered 7-round runs with mid-dive resume and replay high scores.
                  </p>
                </div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-200">
                  <span>Dive #{progress.nextEndlessNumber}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveNav('pressure_pop')}
                className="text-left rounded-xl border border-slate-800 bg-slate-900/60 p-6 hover:border-rose-400/45 transition-colors flex flex-col justify-between gap-4 cursor-pointer"
              >
                <div className="space-y-2">
                  <div className="text-xs font-medium text-rose-300">Party & Bot Arena</div>
                  <h2 className="font-display text-xl font-bold text-white">Pressure Pop</h2>
                  <p className="text-sm text-slate-400 leading-relaxed">
                    Pass a hidden-fuse sea mine in Pass & Play (2–6) or Solo vs. AI Bots.
                  </p>
                </div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-200">
                  <span>Enter Arena</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveNav('packs')}
                className="text-left rounded-xl border border-slate-800 bg-slate-900/60 p-6 hover:border-teal-400/45 transition-colors flex flex-col justify-between gap-4 cursor-pointer"
              >
                <div className="space-y-2">
                  <div className="text-xs font-medium text-teal-300">6 Curated Decks</div>
                  <h2 className="font-display text-xl font-bold text-white">Themed Packs</h2>
                  <p className="text-sm text-slate-400 leading-relaxed">
                    Focused topic dives plus JSON custom decks via Pack Studio.
                  </p>
                </div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-200">
                  <Layers className="w-3.5 h-3.5" />
                  <span>Browse Decks</span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveNav('archive')}
                className="text-left rounded-xl border border-slate-800 bg-slate-900/60 p-6 hover:border-indigo-400/45 transition-colors flex flex-col justify-between gap-4 cursor-pointer"
              >
                <div className="space-y-2">
                  <div className="text-xs font-medium text-indigo-300">Past 14 Days</div>
                  <h2 className="font-display text-xl font-bold text-white">Daily Archive</h2>
                  <p className="text-sm text-slate-400 leading-relaxed">
                    Catch up on missed daily seeds and inspect past Specimen Archives.
                  </p>
                </div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-200">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>View 14-Day Log</span>
                </div>
              </button>
            </section>

            {/* Quiet Feature Strip */}
            <section className="border-t border-slate-800/80 pt-8 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-400">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-300" />
                <span>
                  {allPrompts.length} verified multi-tier prompts ·{' '}
                  {allPrompts.reduce((sum, p) => sum + p.answers.length, 0).toLocaleString()} total curated answers with fuzzy typo tolerance
                </span>
              </div>
              <button
                type="button"
                onClick={() => setPackStudioOpen(true)}
                className="text-cyan-300 hover:text-cyan-200 font-medium cursor-pointer"
              >
                Import Custom Pack JSON →
              </button>
            </section>
          </div>
        )}
      </main>

      {/* Modals */}
      {logbookOpen && (
        <LogbookModal
          progress={progress}
          onEquipCompanion={handleEquipCompanion}
          onClose={() => setLogbookOpen(false)}
        />
      )}

      {howToPlayOpen && <HowToPlayModal onClose={() => setHowToPlayOpen(false)} />}

      {packStudioOpen && (
        <PackStudioModal
          customPacks={progress.customPacks}
          onImportPack={(newPack) =>
            updateProgress((prev) => ({
              ...prev,
              customPacks: [newPack, ...prev.customPacks],
            }))
          }
          onDeleteCustomPack={(packId) =>
            updateProgress((prev) => ({
              ...prev,
              customPacks: prev.customPacks.filter((p) => p.id !== packId),
            }))
          }
          onClose={() => setPackStudioOpen(false)}
        />
      )}
    </div>
  );
}
