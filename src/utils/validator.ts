import { PromptAnswer, PromptItem } from '../types/game';

export interface ValidationResult {
  valid: boolean;
  answer?: PromptAnswer;
  wasTypoCorrected: boolean;
  reason?: string;
}

export function normalizeAnswerText(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Strip leading articles ("the", "a", "an") if followed by another token
  const stripped = cleaned.replace(/^(the|a|an)\s+(.+)$/, '$2').trim();
  return stripped;
}

export function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const prev = new Array<number>(n + 1);
  const curr = new Array<number>(n + 1);

  for (let j = 0; j <= n; j++) {
    prev[j] = j;
  }

  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + cost
      );
    }
    for (let j = 0; j <= n; j++) {
      prev[j] = curr[j];
    }
  }

  return prev[n];
}

function getMaxTypoTolerance(normalizedTarget: string): number {
  const len = normalizedTarget.replace(/\s/g, '').length;
  if (len <= 3) return 0;
  if (len <= 6) return 1;
  return 2;
}

export function validateGuess(rawInput: string, prompt: PromptItem): ValidationResult {
  const normalizedInput = normalizeAnswerText(rawInput);

  if (!normalizedInput) {
    return {
      valid: false,
      wasTypoCorrected: false,
      reason: 'Enter an answer before submitting.',
    };
  }

  // 1. Exact match pass (canonical or alias)
  for (const ans of prompt.answers) {
    const candidates = [ans.canonical, ...(ans.aliases ?? [])];
    for (const candidate of candidates) {
      if (normalizeAnswerText(candidate) === normalizedInput) {
        return {
          valid: true,
          answer: ans,
          wasTypoCorrected: false,
        };
      }
    }
  }

  // 2. Fuzzy Levenshtein typo-tolerance pass
  let bestMatch: { answer: PromptAnswer; dist: number } | null = null;

  for (const ans of prompt.answers) {
    const candidates = [ans.canonical, ...(ans.aliases ?? [])];
    for (const candidate of candidates) {
      const normCand = normalizeAnswerText(candidate);
      const maxTol = getMaxTypoTolerance(normCand);
      if (maxTol === 0) continue;

      if (Math.abs(normCand.length - normalizedInput.length) > maxTol) {
        continue;
      }

      const dist = levenshteinDistance(normalizedInput, normCand);
      if (dist <= maxTol) {
        if (!bestMatch || dist < bestMatch.dist) {
          bestMatch = { answer: ans, dist };
        }
      }
    }
  }

  if (bestMatch) {
    return {
      valid: true,
      answer: bestMatch.answer,
      wasTypoCorrected: true,
    };
  }

  return {
    valid: false,
    wasTypoCorrected: false,
    reason: 'Not recognized in this trench — try another answer.',
  };
}
