import { CompanionDef, PackDefinition, PromptItem, RarityTier } from '../types/game';
import { applyAnswerExpansions } from './answerExpansions';
import { EXPANSIONS_GEO_POP } from './answerExpansionsGeoPop';
import { EXPANSIONS_PRESSURE_POP } from './answerExpansionsPressurePop';
import { EXPANSIONS_SCI_FOOD } from './answerExpansionsSciFood';
import { EXPANSIONS_SPORTS_WORDS } from './answerExpansionsSportsWords';
import { PRESSURE_POP_PROMPTS } from './promptsPressurePop';
import { PROMPTS_GEO_POP } from './promptsGeoPop';
import { PROMPTS_GEO_POP_EXTRA } from './promptsGeoPopExtra';
import { PROMPTS_SCI_FOOD } from './promptsSciFood';
import { PROMPTS_SCI_FOOD_EXTRA } from './promptsSciFoodExtra';
import { PROMPTS_SPORTS_WORDS } from './promptsSportsWords';
import { PROMPTS_SPORTS_WORDS_EXTRA } from './promptsSportsWordsExtra';

export const CORE_PROMPTS: PromptItem[] = applyAnswerExpansions(
  [
    ...PROMPTS_GEO_POP,
    ...PROMPTS_GEO_POP_EXTRA,
    ...PROMPTS_SCI_FOOD,
    ...PROMPTS_SCI_FOOD_EXTRA,
    ...PROMPTS_SPORTS_WORDS,
    ...PROMPTS_SPORTS_WORDS_EXTRA,
  ],
  {
    ...EXPANSIONS_GEO_POP,
    ...EXPANSIONS_SCI_FOOD,
    ...EXPANSIONS_SPORTS_WORDS,
  }
);

export const EXPANDED_PRESSURE_POP_PROMPTS: PromptItem[] = applyAnswerExpansions(
  PRESSURE_POP_PROMPTS,
  EXPANSIONS_PRESSURE_POP
);

export interface TierMeta {
  id: RarityTier;
  label: string;
  points: number;
  meters: number;
  description: string;
  colorText: string;
  colorBg: string;
  colorBorder: string;
  blockEmoji: string;
}

export const TIER_META: Record<RarityTier, TierMeta> = {
  miss: {
    id: 'miss',
    label: 'Miss',
    points: 0,
    meters: 0,
    description: 'Clock ran out before a valid answer was locked in.',
    colorText: 'text-rose-300',
    colorBg: 'bg-rose-950/50',
    colorBorder: 'border-rose-500/30',
    blockEmoji: '🟥',
  },
  driftwood: {
    id: 'driftwood',
    label: 'Driftwood',
    points: 10,
    meters: 100,
    description: 'The surface-level reflex answer almost everyone thinks of first.',
    colorText: 'text-slate-300',
    colorBg: 'bg-slate-800/70',
    colorBorder: 'border-slate-500/30',
    blockEmoji: '⬜',
  },
  mirage: {
    id: 'mirage',
    label: 'Mirage Trap',
    points: 15,
    meters: 150,
    description: 'The Trap Tier: a famously "clever" answer that way too many divers pick on purpose.',
    colorText: 'text-amber-300',
    colorBg: 'bg-amber-950/50',
    colorBorder: 'border-amber-400/40',
    blockEmoji: '🟧',
  },
  current: {
    id: 'current',
    label: 'Current',
    points: 30,
    meters: 300,
    description: 'A dependable second-wave answer below the obvious surface.',
    colorText: 'text-cyan-300',
    colorBg: 'bg-cyan-950/50',
    colorBorder: 'border-cyan-400/35',
    blockEmoji: '🟦',
  },
  twilight: {
    id: 'twilight',
    label: 'Twilight',
    points: 60,
    meters: 600,
    description: 'A genuinely sharp, uncommon pick as daylight fades.',
    colorText: 'text-teal-200',
    colorBg: 'bg-teal-950/60',
    colorBorder: 'border-teal-400/40',
    blockEmoji: '🟩',
  },
  midnight: {
    id: 'midnight',
    label: 'Midnight',
    points: 85,
    meters: 850,
    description: 'Deep specialist knowledge retrieved far below the thermocline.',
    colorText: 'text-indigo-200',
    colorBg: 'bg-indigo-950/60',
    colorBorder: 'border-indigo-400/45',
    blockEmoji: '🟪',
  },
  abyssal_gem: {
    id: 'abyssal_gem',
    label: 'Abyssal Gem',
    points: 100,
    meters: 1000,
    description: 'Crown-jewel obscurity on the ocean floor—maximum depth achieved.',
    colorText: 'text-emerald-200',
    colorBg: 'bg-emerald-950/65',
    colorBorder: 'border-emerald-300/60',
    blockEmoji: '💎',
  },
};

export interface OceanZone {
  name: string;
  minMeters: number;
  maxMeters: number;
  bgHex: string;
  accentHex: string;
  description: string;
}

export const OCEAN_ZONES: OceanZone[] = [
  {
    name: 'Sunlight Zone',
    minMeters: 0,
    maxMeters: 1400,
    bgHex: '#061826',
    accentHex: '#38bdf8',
    description: 'Warm epipelagic waters where surface answers float.',
  },
  {
    name: 'Twilight Zone',
    minMeters: 1401,
    maxMeters: 2800,
    bgHex: '#051320',
    accentHex: '#2dd4bf',
    description: 'Fading blue light—sharp, uncommon picks take hold.',
  },
  {
    name: 'Midnight Zone',
    minMeters: 2801,
    maxMeters: 4200,
    bgHex: '#040e1a',
    accentHex: '#818cf8',
    description: 'Pitch darkness lit only by bioluminescent specialist finds.',
  },
  {
    name: 'Abyssal Zone',
    minMeters: 4201,
    maxMeters: 5600,
    bgHex: '#030914',
    accentHex: '#34d399',
    description: 'Crushing pressure over the abyssal plain.',
  },
  {
    name: 'Hadal Trench',
    minMeters: 5601,
    maxMeters: 7000,
    bgHex: '#02060d',
    accentHex: '#6ee7b7',
    description: 'The deepest oceanic trench—reserved for true Abyssal Legends.',
  },
];

export function getOceanZoneForMeters(meters: number): OceanZone {
  return (
    OCEAN_ZONES.find((z) => meters >= z.minMeters && meters <= z.maxMeters) ??
    OCEAN_ZONES[OCEAN_ZONES.length - 1]
  );
}

export interface RankBadge {
  title: string;
  minPoints: number;
  maxPoints: number;
  subtitle: string;
}

export const RANK_BADGES: RankBadge[] = [
  {
    title: 'Surface Drifter',
    minPoints: 0,
    maxPoints: 150,
    subtitle: 'Staying buoyant near the sunlit waves.',
  },
  {
    title: 'Current Rider',
    minPoints: 151,
    maxPoints: 250,
    subtitle: 'Catching steady mid-water currents below the obvious.',
  },
  {
    title: 'Twilight Diver',
    minPoints: 251,
    maxPoints: 350,
    subtitle: 'Navigating the dim mesopelagic waters with poise.',
  },
  {
    title: 'Midnight Specialist',
    minPoints: 351,
    maxPoints: 449,
    subtitle: 'Pulling rare specimens out of total darkness.',
  },
  {
    title: 'Abyssal Legend',
    minPoints: 450,
    maxPoints: 700,
    subtitle: 'Master of the Hadal trench and crown-jewel trivia.',
  },
];

export function getRankForScore(points: number): RankBadge {
  return (
    RANK_BADGES.find((r) => points >= r.minPoints && points <= r.maxPoints) ??
    RANK_BADGES[RANK_BADGES.length - 1]
  );
}

export const THEMED_PACKS: PackDefinition[] = [
  {
    id: 'pack-atlas-borders',
    title: 'Atlas & Borders',
    subtitle: 'Landlocked kingdoms, capitals, coastlines, and world currencies.',
    categoryFilter: ['Geography'],
  },
  {
    id: 'pack-silver-screen',
    title: 'Silver Screen & Arcade',
    subtitle: 'Oscar winners, Pixar classics, sitcoms, superheroes, and Smash fighters.',
    categoryFilter: ['Pop Culture'],
  },
  {
    id: 'pack-words-lexicon',
    title: 'Words & Lexicon',
    subtitle: 'Palindromes, collective nouns, phonetic codes, Greek letters, and blends.',
    categoryFilter: ['Words & Lexicon'],
  },
  {
    id: 'pack-science-creatures',
    title: 'Science & Cosmos',
    subtitle: 'Elements, bones, planetary moons, constellations, and deep minerals.',
    categoryFilter: ['Science & Nature'],
  },
  {
    id: 'pack-food-drink',
    title: 'Galley & Pantry',
    subtitle: 'World cheeses, pasta shapes, herbs, fruits, and traditional breads.',
    categoryFilter: ['Food & Drink'],
  },
  {
    id: 'pack-arena-games',
    title: 'Arena & Tabletop',
    subtitle: 'Olympic disciplines, NBA franchises, track events, and classic board games.',
    categoryFilter: ['Sports & Games'],
  },
];

export const COMPANIONS: CompanionDef[] = [
  {
    id: 'nautilus_drone',
    name: 'Nautilus Drone',
    role: 'Standard Scout Vessel',
    unlockRequirementLabel: 'Unlocked by default',
    requiredMeters: 0,
    description: 'Compact brass-and-glass starter submersible equipped with wide-beam sonar.',
  },
  {
    id: 'biolum_jelly',
    name: 'Bioluminescent Jelly',
    role: 'Mesopelagic Escort',
    unlockRequirementLabel: 'Descend 3,500 m total',
    requiredMeters: 3500,
    description: 'A translucent cyan medusa drifting beside your hull through fading twilight.',
  },
  {
    id: 'angler_scout',
    name: 'Angler Scout',
    role: 'Midnight Beacon',
    unlockRequirementLabel: 'Descend 10,000 m total or 3-day streak',
    requiredMeters: 10000,
    requiredStreak: 3,
    description: 'Armored bathy-probe sporting an amber lure to illuminate hidden Midnight picks.',
  },
  {
    id: 'bathyscaphe_mk2',
    name: 'Bathyscaphe Mk-II',
    role: 'Abyssal Cruiser',
    unlockRequirementLabel: 'Descend 25,000 m total',
    requiredMeters: 25000,
    description: 'Reinforced titanium pressure sphere built for sustained 6,000-meter descents.',
  },
  {
    id: 'void_leviathan',
    name: 'Void Leviathan',
    role: 'Hadal Sovereign',
    unlockRequirementLabel: 'Descend 50,000 m total or 7-day streak',
    requiredMeters: 50000,
    requiredStreak: 7,
    description: 'An ancient emerald-lit deep-trench companion reserved for seasoned legends.',
  },
];
