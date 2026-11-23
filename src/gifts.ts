import { gifts, quizQuestions, tagLabels } from './data/content';
import type { Budget, GiftMatch, Member, QuizOption } from './types';

export type AnswersByMember = Record<Member, Record<string, string>>;

export function findOption(optionId: string): QuizOption | undefined {
  for (const q of quizQuestions) {
    const found = q.options.find((o) => o.id === optionId);
    if (found) return found;
  }
  return undefined;
}

/** Etiquetas de gustos agrupadas por importância: la pareja pesa más porque el regalo es para ella. */
function collectTags(answers: Record<string, string>, member: Member): Map<string, number> {
  const weight = member === 'pareja' ? 3 : 1;
  const tags = new Map<string, number>();
  for (const optionId of Object.values(answers)) {
    const option = findOption(optionId);
    if (!option) continue;
    for (const tag of option.tags) {
      tags.set(tag, (tags.get(tag) ?? 0) + weight);
    }
  }
  return tags;
}

export function labelForTag(tag: string): string {
  return tagLabels[tag] ?? tag.replace(/-/g, ' ');
}

/**
 * Motor de recomendaciones: cruza las respuestas de los dos con las etiquetas
 * del catálogo local. No llama a ninguna IA ni a ningún servidor.
 */
export function recommendGifts(
  answers: AnswersByMember,
  budget: Budget | null = null,
  limit = 8,
): GiftMatch[] {
  const own = collectTags(answers.yo, 'yo');
  const partner = collectTags(answers.pareja, 'pareja');

  const all = new Map<string, number>();
  for (const [tag, weight] of own) all.set(tag, (all.get(tag) ?? 0) + weight);
  for (const [tag, weight] of partner) all.set(tag, (all.get(tag) ?? 0) + weight);

  const matches: GiftMatch[] = [];

  for (const gift of gifts) {
    if (budget && gift.budget !== budget) continue;

    let score = 0;
    let bestTag: string | null = null;
    let bestWeight = 0;

    for (const tag of gift.tags) {
      const weight = all.get(tag) ?? 0;
      if (weight <= 0) continue;
      score += weight;
      if (weight > bestWeight) {
        bestWeight = weight;
        bestTag = tag;
      }
    }

    if (score <= 0) continue;

    const source = partner.get(bestTag ?? '') ? 'a tu pareja' : 'lo que habéis contestado';
    matches.push({
      gift,
      score,
      reason: `Porque a ${source} le gusta ${labelForTag(bestTag ?? '')}.`,
    });
  }

  return matches.sort((a, b) => b.score - a.score).slice(0, limit);
}

/** Aciertos del test: cuántas preguntas respondisteis igual. */
export function quizScore(answers: AnswersByMember): { hits: number; total: number } {
  let hits = 0;
  for (const q of quizQuestions) {
    const a = answers.yo[q.id];
    const b = answers.pareja[q.id];
    if (a && b && a === b) hits++;
  }
  return { hits, total: quizQuestions.length };
}

/** Preguntas que aún no han respondido ambos. */
export function pendingQuestions(answers: AnswersByMember): string[] {
  return quizQuestions.filter((q) => !answers.yo[q.id] || !answers.pareja[q.id]).map((q) => q.id);
}
