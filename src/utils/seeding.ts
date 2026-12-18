import { PromptItem } from '../types/game';

export function hashString(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return function () {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getPreviousDateKey(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() - 1);
  return getLocalDateKey(dt);
}

export function getPastDateKeys(days = 14): string[] {
  const keys: string[] = [];
  const today = new Date();
  for (let i = 1; i <= days; i++) {
    const dt = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    keys.push(getLocalDateKey(dt));
  }
  return keys;
}

export function formatReadableDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function getDailyNumber(dateKey: string): number {
  // Deterministic dive number relative to a fixed epoch
  const [y, m, d] = dateKey.split('-').map(Number);
  const target = Date.UTC(y, m - 1, d);
  const epoch = Date.UTC(2026, 0, 1);
  const diffDays = Math.floor((target - epoch) / (1000 * 60 * 60 * 24));
  return Math.max(1, diffDays + 1);
}

export function pickPromptsDeterministically(
  pool: PromptItem[],
  seed: number,
  count = 7
): PromptItem[] {
  if (pool.length <= count) {
    const copy = [...pool];
    const rng = mulberry32(seed);
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  const rng = mulberry32(seed);
  const shuffled = [...pool];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  // Spread across categories first so a 7-round run feels well-balanced
  const selected: PromptItem[] = [];
  const usedIds = new Set<string>();
  const usedCategories = new Set<string>();

  for (const item of shuffled) {
    if (selected.length >= count) break;
    if (!usedCategories.has(item.category)) {
      selected.push(item);
      usedIds.add(item.id);
      usedCategories.add(item.category);
    }
  }

  for (const item of shuffled) {
    if (selected.length >= count) break;
    if (!usedIds.has(item.id)) {
      selected.push(item);
      usedIds.add(item.id);
    }
  }

  // Final deterministic shuffle of the selected 7 prompts
  for (let i = selected.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [selected[i], selected[j]] = [selected[j], selected[i]];
  }

  return selected;
}

export interface DistributionCurvePoint {
  score: number;
  density: number;
}

export interface ScoreDistributionStats {
  points: DistributionCurvePoint[];
  mean: number;
  percentile: number;
}

function erf(x: number): number {
  // Abramowitz and Stegun approximation
  const sign = x >= 0 ? 1 : -1;
  const absX = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * absX);
  const y =
    1 -
    (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t +
      0.254829592) *
      t) *
      Math.exp(-absX * absX);
  return sign * y;
}

export function getSimulatedDistribution(
  seed: number,
  playerScore: number,
  maxPossibleScore = 700
): ScoreDistributionStats {
  const rng = mulberry32(seed ^ 0x9e3779b9);
  const scaleFactor = maxPossibleScore / 700;
  const mean = (255 + (rng() - 0.5) * 45) * scaleFactor;
  const stdDev = (95 + (rng() - 0.5) * 14) * scaleFactor;

  const points: DistributionCurvePoint[] = [];
  const steps = 35;
  for (let i = 0; i <= steps; i++) {
    const score = (i / steps) * maxPossibleScore;
    const z = (score - mean) / stdDev;
    // Slight right skew typical of trivia runs
    const skew = 1 + 0.14 * Math.tanh(z);
    const rawDensity = Math.exp(-0.5 * z * z) * skew;
    points.push({ score, density: rawDensity });
  }

  // Normalize max density to 1
  const maxD = Math.max(...points.map((p) => p.density), 0.001);
  for (const pt of points) {
    pt.density = pt.density / maxD;
  }

  const zPlayer = (playerScore - mean) / stdDev;
  const cdf = 0.5 * (1 + erf(zPlayer / Math.SQRT2));
  const percentile = Math.max(1, Math.min(99, Math.round(cdf * 100)));

  return {
    points,
    mean: Math.round(mean),
    percentile,
  };
}
