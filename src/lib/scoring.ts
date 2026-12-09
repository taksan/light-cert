import type { Attempt, Question, Quiz } from './types';

export const isCorrect = (q: Question, picked: string[] = []) =>
  picked.length === q.correct.length && q.correct.every((c) => picked.includes(c));

export interface DomainScore { domain: string; correct: number; total: number }
export interface Score {
  correct: number; total: number; answered: number; unanswered: number; percent: number; passed: boolean;
  domains: DomainScore[];
}

export function scoreAttempt(quiz: Quiz, attempt: Attempt): Score {
  const total = quiz.questions.length;
  const domains = quiz.domains.map((d) => ({ domain: d, correct: 0, total: 0 }));
  let correct = 0;
  let answered = 0;
  for (const q of quiz.questions) {
    const picked = attempt.answers[q.id] ?? [];
    const row = domains.find((d) => d.domain === q.domain);
    if (row) row.total += 1;
    if (picked.length) answered += 1;
    if (isCorrect(q, picked)) {
      correct += 1;
      if (row) row.correct += 1;
    }
  }
  const percent = Math.round((correct / total) * 100);
  return { correct, total, answered, unanswered: total - answered, percent, passed: percent >= quiz.passingScore, domains };
}

export type QState = 'unanswered' | 'selected' | 'correct' | 'incorrect';
export function questionState(q: Question, a: Attempt): QState {
  const picked = a.answers[q.id] ?? [];
  if (!picked.length) return 'unanswered';
  if (a.mode === 'practice' && a.checked[q.id]) return isCorrect(q, picked) ? 'correct' : 'incorrect';
  return 'selected';
}
