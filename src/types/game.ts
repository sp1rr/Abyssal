export type RarityTier =
  | 'miss'
  | 'driftwood'
  | 'mirage'
  | 'current'
  | 'twilight'
  | 'midnight'
  | 'abyssal_gem';

export type PromptCategory =
  | 'Geography'
  | 'Pop Culture'
  | 'Science & Nature'
  | 'Food & Drink'
  | 'Sports & Games'
  | 'Words & Lexicon';

export interface PromptAnswer {
  canonical: string;
  aliases?: string[];
  tier: Exclude<RarityTier, 'miss'>;
  pickRate: number; // simulated global pick percentage (e.g. 42.5 or 0.4)
  quip?: string; // custom witty flavor quip (especially for Abyssal Gems and Mirage traps)
}

export interface PromptItem {
  id: string;
  category: PromptCategory;
  prompt: string;
  constraintNote?: string;
  answers: PromptAnswer[];
}

export interface PackDefinition {
  id: string;
  title: string;
  subtitle: string;
  categoryFilter?: PromptCategory[];
  promptIds?: string[];
  isCustom?: boolean;
  prompts?: PromptItem[];
}

export interface RoundResult {
  roundIndex: number;
  promptId: string;
  promptText: string;
  category: PromptCategory;
  userInput: string;
  matchedCanonical: string | null;
  tier: RarityTier;
  points: number;
  meters: number;
  wasTypoCorrected: boolean;
  quip?: string;
  timeRemainingSec: number;
}

export type GameMode = 'daily' | 'archive' | 'endless' | 'pack' | 'pressure_pop';

export interface ActiveRunState {
  runId: string;
  mode: 'daily' | 'archive' | 'endless' | 'pack';
  dateKey?: string;
  endlessNumber?: number;
  packId?: string;
  packTitle?: string;
  seed: number;
  promptIds: string[];
  currentRoundIndex: number;
  results: RoundResult[];
  totalPoints: number;
  totalMeters: number;
  zenMode: boolean;
  startedAt: string;
  completedAt?: string;
}

export interface EndlessRunSummary {
  runNumber: number;
  runId: string;
  seed: number;
  promptIds: string[];
  bestScore: number;
  lastScore: number;
  attempts: number;
  completed: boolean;
  inProgressState?: ActiveRunState;
  updatedAt: string;
}

export interface TierCounts {
  miss: number;
  driftwood: number;
  mirage: number;
  current: number;
  twilight: number;
  midnight: number;
  abyssal_gem: number;
}

export type CompanionId =
  | 'nautilus_drone'
  | 'biolum_jelly'
  | 'angler_scout'
  | 'bathyscaphe_mk2'
  | 'void_leviathan';

export interface CompanionDef {
  id: CompanionId;
  name: string;
  role: string;
  unlockRequirementLabel: string;
  requiredMeters?: number;
  requiredStreak?: number;
  description: string;
}

export interface UserSettings {
  soundEnabled: boolean;
  zenMode: boolean;
  equippedCompanion: CompanionId;
}

export interface UserProgress {
  dailyCompletions: Record<string, ActiveRunState>; // keyed by YYYY-MM-DD
  archiveCompletions: Record<string, ActiveRunState>; // keyed by YYYY-MM-DD
  endlessRuns: Record<number, EndlessRunSummary>;
  nextEndlessNumber: number;
  packBestScores: Record<string, number>;
  currentDailyStreak: number;
  bestDailyStreak: number;
  lastDailyCompletedDate: string | null;
  totalRunsCompleted: number;
  totalMetersDescended: number;
  bestRunScore: number;
  tierCounts: TierCounts;
  customPacks: PackDefinition[];
  settings: UserSettings;
}

export type BotDifficulty = 'surface' | 'twilight' | 'abyssal';

export interface PressurePlayer {
  id: string;
  name: string;
  isBot: boolean;
  botDifficulty?: BotDifficulty;
  hearts: number;
  maxHearts: number;
  heartCharge: number; // 0 to 100; reaching 100 restores 1 lost heart
  eliminated: boolean;
  lastAnswer?: {
    text: string;
    tier: Exclude<RarityTier, 'miss'>;
  };
}

export type NavDestination =
  | 'home'
  | 'daily'
  | 'endless'
  | 'packs'
  | 'pressure_pop'
  | 'archive';
