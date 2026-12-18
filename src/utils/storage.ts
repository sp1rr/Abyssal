import { COMPANIONS, CORE_PROMPTS, THEMED_PACKS } from '../data/catalog';
import {
  ActiveRunState,
  CompanionDef,
  PackDefinition,
  PromptItem,
  UserProgress,
} from '../types/game';
import { getLocalDateKey, getPreviousDateKey } from './seeding';

const STORAGE_KEY = 'abyssal_dive_progress_v1';

export function getDefaultProgress(): UserProgress {
  return {
    dailyCompletions: {},
    archiveCompletions: {},
    endlessRuns: {},
    nextEndlessNumber: 1,
    packBestScores: {},
    currentDailyStreak: 0,
    bestDailyStreak: 0,
    lastDailyCompletedDate: null,
    totalRunsCompleted: 0,
    totalMetersDescended: 0,
    bestRunScore: 0,
    tierCounts: {
      miss: 0,
      driftwood: 0,
      mirage: 0,
      current: 0,
      twilight: 0,
      midnight: 0,
      abyssal_gem: 0,
    },
    customPacks: [],
    settings: {
      soundEnabled: true,
      zenMode: false,
      equippedCompanion: 'nautilus_drone',
    },
  };
}

export function loadProgress(): UserProgress {
  const defaults = getDefaultProgress();
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<UserProgress>;
    return {
      ...defaults,
      ...parsed,
      tierCounts: {
        ...defaults.tierCounts,
        ...(parsed.tierCounts ?? {}),
      },
      settings: {
        ...defaults.settings,
        ...(parsed.settings ?? {}),
      },
      customPacks: Array.isArray(parsed.customPacks) ? parsed.customPacks : [],
    };
  } catch {
    return defaults;
  }
}

export function saveProgress(progress: UserProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function isCompanionUnlocked(comp: CompanionDef, progress: UserProgress): boolean {
  if ((comp.requiredMeters ?? 0) === 0 && !comp.requiredStreak) return true;
  if (comp.requiredMeters !== undefined && progress.totalMetersDescended >= comp.requiredMeters) {
    return true;
  }
  if (comp.requiredStreak !== undefined && progress.bestDailyStreak >= comp.requiredStreak) {
    return true;
  }
  return false;
}

export function getAllUnlockedCompanions(progress: UserProgress): CompanionDef[] {
  return COMPANIONS.filter((c) => isCompanionUnlocked(c, progress));
}

export function getAllPrompts(progress: UserProgress): PromptItem[] {
  const customPrompts: PromptItem[] = [];
  for (const pack of progress.customPacks) {
    if (pack.prompts) {
      customPrompts.push(...pack.prompts);
    }
  }
  return [...CORE_PROMPTS, ...customPrompts];
}

export function getPromptMap(progress: UserProgress): Map<string, PromptItem> {
  const map = new Map<string, PromptItem>();
  for (const p of getAllPrompts(progress)) {
    map.set(p.id, p);
  }
  return map;
}

export function getPromptsForPack(pack: PackDefinition, progress: UserProgress): PromptItem[] {
  if (pack.isCustom && pack.prompts) {
    return pack.prompts;
  }

  const primary = pack.categoryFilter?.length
    ? CORE_PROMPTS.filter((p) => pack.categoryFilter!.includes(p.category))
    : [];

  // Built-in packs have 5 category prompts; add 2 curated thematic crossover prompts so every expedition is a full 7-round 7,000m dive
  if (primary.length > 0 && primary.length < 7) {
    const crossoverMap: Record<string, string[]> = {
      'pack-atlas-borders': ['sport-olympic', 'food-breads'],
      'pack-silver-screen': ['word-portmanteaus', 'sport-board-games'],
      'pack-words-lexicon': ['sci-constellations', 'pop-best-picture'],
      'pack-science-creatures': ['food-fruits', 'geo-landlocked-nations'],
      'pack-food-drink': ['geo-mediterranean', 'sci-gems-minerals'],
      'pack-arena-games': ['word-nato-phonetic', 'pop-smash-fighters'],
    };

    const extraIds = crossoverMap[pack.id] ?? [];
    const extras = extraIds
      .map((id) => CORE_PROMPTS.find((p) => p.id === id))
      .filter((p): p is PromptItem => Boolean(p));

    const combined = [...primary];
    for (const ex of extras) {
      if (combined.length < 7 && !combined.some((c) => c.id === ex.id)) {
        combined.push(ex);
      }
    }
    return combined;
  }

  return primary;
}

export function getAllAvailablePacks(progress: UserProgress): PackDefinition[] {
  return [...THEMED_PACKS, ...progress.customPacks];
}

export function recordCompletedRun(
  prev: UserProgress,
  completedRun: ActiveRunState
): { next: UserProgress; newlyUnlocked: CompanionDef[] } {
  const beforeUnlocked = new Set(getAllUnlockedCompanions(prev).map((c) => c.id));
  const nextTierCounts = { ...prev.tierCounts };

  for (const r of completedRun.results) {
    nextTierCounts[r.tier] = (nextTierCounts[r.tier] ?? 0) + 1;
  }

  let currentDailyStreak = prev.currentDailyStreak;
  let bestDailyStreak = prev.bestDailyStreak;
  let lastDailyCompletedDate = prev.lastDailyCompletedDate;

  const dailyCompletions = { ...prev.dailyCompletions };
  const archiveCompletions = { ...prev.archiveCompletions };
  const endlessRuns = { ...prev.endlessRuns };
  const packBestScores = { ...prev.packBestScores };
  let nextEndlessNumber = prev.nextEndlessNumber;

  let isFirstTimeScoringThisDaily = true;

  if (completedRun.mode === 'daily' && completedRun.dateKey) {
    if (dailyCompletions[completedRun.dateKey]) {
      isFirstTimeScoringThisDaily = false;
    }
    dailyCompletions[completedRun.dateKey] = completedRun;

    const todayKey = getLocalDateKey();
    if (completedRun.dateKey === todayKey && lastDailyCompletedDate !== todayKey) {
      const yesterdayKey = getPreviousDateKey(todayKey);
      if (lastDailyCompletedDate === yesterdayKey) {
        currentDailyStreak += 1;
      } else {
        currentDailyStreak = 1;
      }
      bestDailyStreak = Math.max(bestDailyStreak, currentDailyStreak);
      lastDailyCompletedDate = todayKey;
    }
  } else if (completedRun.mode === 'archive' && completedRun.dateKey) {
    const existing = archiveCompletions[completedRun.dateKey];
    if (!existing || completedRun.totalPoints >= existing.totalPoints) {
      archiveCompletions[completedRun.dateKey] = completedRun;
    }
  } else if (completedRun.mode === 'endless' && completedRun.endlessNumber !== undefined) {
    const num = completedRun.endlessNumber;
    const prevSummary = endlessRuns[num];
    endlessRuns[num] = {
      runNumber: num,
      runId: completedRun.runId,
      seed: completedRun.seed,
      promptIds: completedRun.promptIds,
      bestScore: Math.max(prevSummary?.bestScore ?? 0, completedRun.totalPoints),
      lastScore: completedRun.totalPoints,
      attempts: (prevSummary?.attempts ?? 0) + 1,
      completed: true,
      inProgressState: undefined,
      updatedAt: new Date().toISOString(),
    };
    if (num >= nextEndlessNumber) {
      nextEndlessNumber = num + 1;
    }
  } else if (completedRun.mode === 'pack' && completedRun.packId) {
    packBestScores[completedRun.packId] = Math.max(
      packBestScores[completedRun.packId] ?? 0,
      completedRun.totalPoints
    );
  }

  const next: UserProgress = {
    ...prev,
    dailyCompletions,
    archiveCompletions,
    endlessRuns,
    nextEndlessNumber,
    packBestScores,
    currentDailyStreak,
    bestDailyStreak,
    lastDailyCompletedDate,
    totalRunsCompleted:
      isFirstTimeScoringThisDaily ? prev.totalRunsCompleted + 1 : prev.totalRunsCompleted,
    totalMetersDescended:
      isFirstTimeScoringThisDaily
        ? prev.totalMetersDescended + completedRun.totalMeters
        : prev.totalMetersDescended,
    bestRunScore: Math.max(prev.bestRunScore, completedRun.totalPoints),
    tierCounts: nextTierCounts,
  };

  const newlyUnlocked = getAllUnlockedCompanions(next).filter(
    (c) => !beforeUnlocked.has(c.id)
  );

  return { next, newlyUnlocked };
}

export function saveEndlessInProgress(
  prev: UserProgress,
  runState: ActiveRunState
): UserProgress {
  if (runState.mode !== 'endless' || runState.endlessNumber === undefined) {
    return prev;
  }
  const num = runState.endlessNumber;
  const existing = prev.endlessRuns[num];
  return {
    ...prev,
    endlessRuns: {
      ...prev.endlessRuns,
      [num]: {
        runNumber: num,
        runId: runState.runId,
        seed: runState.seed,
        promptIds: runState.promptIds,
        bestScore: existing?.bestScore ?? 0,
        lastScore: existing?.lastScore ?? 0,
        attempts: existing?.attempts ?? 0,
        completed: existing?.completed ?? false,
        inProgressState: runState,
        updatedAt: new Date().toISOString(),
      },
    },
    nextEndlessNumber: Math.max(prev.nextEndlessNumber, num + 1),
  };
}
