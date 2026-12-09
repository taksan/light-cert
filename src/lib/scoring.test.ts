import { describe, expect, it } from 'vitest';
import { scoreAttempt } from './scoring';
import type { Attempt, Quiz } from './types';

const quiz: Quiz = {
  id: 'x', title: 'X', description: '', exam: { id: 'e', name: 'E', provider: 'P' },
  passingScore: 50, durationMinutes: 5, domains: ['A', 'B'],
  questions: [
    { id: 'q1', domain: 'A', text: '', explanation: '', correct: ['a'], options: [{ id: 'a', text: '' }, { id: 'b', text: '' }] },
    { id: 'q2', domain: 'B', text: '', explanation: '', correct: ['a', 'b'], options: [{ id: 'a', text: '' }, { id: 'b', text: '' }, { id: 'c', text: '' }] },
  ],
};
const attempt = (answers: Attempt['answers']): Attempt => ({
  id: '1', quizId: 'x', mode: 'drill', status: 'finished', startedAt: 0, order: ['q1', 'q2'],
  answers, checked: {}, marked: {}, index: 0, elapsedMs: 0, resumedAt: null, durationMs: 1000,
});

describe('scoreAttempt', () => {
  it('requires the exact set for multi-answer questions', () => {
    const s = scoreAttempt(quiz, attempt({ q1: ['a'], q2: ['a'] }));
    expect(s.correct).toBe(1);
    expect(s.percent).toBe(50);
    expect(s.passed).toBe(true);
  });
  it('counts unanswered and per-domain results', () => {
    const s = scoreAttempt(quiz, attempt({ q2: ['b', 'a'] }));
    expect(s.unanswered).toBe(1);
    expect(s.domains.find((d) => d.domain === 'B')?.correct).toBe(1);
  });
});
