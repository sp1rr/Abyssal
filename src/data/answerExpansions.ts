import { PromptAnswer, PromptItem } from '../types/game';
import { normalizeAnswerText } from '../utils/validator';

/**
 * Merges expansion answer lists into prompts while skipping any candidate
 * whose normalized canonical name already exists as a canonical answer or alias,
 * and dropping conflicting aliases so every answer remains unambiguous.
 */
export function applyAnswerExpansions(
  prompts: PromptItem[],
  expansions: Record<string, PromptAnswer[]>
): PromptItem[] {
  return prompts.map((prompt) => {
    const extra = expansions[prompt.id];
    if (!extra || extra.length === 0) return prompt;

    const seenNorms = new Set<string>();
    for (const ans of prompt.answers) {
      seenNorms.add(normalizeAnswerText(ans.canonical));
      if (ans.aliases) {
        for (const alias of ans.aliases) {
          seenNorms.add(normalizeAnswerText(alias));
        }
      }
    }

    const merged: PromptAnswer[] = [...prompt.answers];

    for (const candidate of extra) {
      const normCanon = normalizeAnswerText(candidate.canonical);
      if (!normCanon || seenNorms.has(normCanon)) {
        continue;
      }

      const uniqueAliases = (candidate.aliases ?? []).filter((alias) => {
        const normAlias = normalizeAnswerText(alias);
        return normAlias && normAlias !== normCanon && !seenNorms.has(normAlias);
      });

      seenNorms.add(normCanon);
      for (const alias of uniqueAliases) {
        seenNorms.add(normalizeAnswerText(alias));
      }

      merged.push(
        uniqueAliases.length > 0
          ? { ...candidate, aliases: uniqueAliases }
          : { ...candidate, aliases: undefined }
      );
    }

    return {
      ...prompt,
      answers: merged,
    };
  });
}
