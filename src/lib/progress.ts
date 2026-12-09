import { scoreAttempt } from './scoring';
import { quizById } from './quizzes';
import type { AppState, Attempt, Quiz } from './types';
import type { ExamGroup } from './quizzes';

export const attemptsFor = (s: AppState, quizId: string) =>
  Object.values(s.attempts).filter((a) => a.quizId === quizId).sort((a, b) => b.startedAt - a.startedAt);

export const finishedFor = (s: AppState, quizId: string, includePractice = true) =>
  attemptsFor(s, quizId).filter((a) => a.status === 'finished' && (includePractice || a.mode === 'drill'));

export const inProgressFor = (s: AppState, quizId: string): Attempt | undefined =>
  attemptsFor(s, quizId).find((a) => a.status !== 'finished');

export function bestPercent(s: AppState, quiz: Quiz): number | null {
  const all = finishedFor(s, quiz.id).map((a) => scoreAttempt(quiz, a).percent);
  return all.length ? Math.max(...all) : null;
}

export type QuizStatus = 'not_started' | 'in_progress' | 'done';
export function quizStatus(s: AppState, quiz: Quiz): QuizStatus {
  if (inProgressFor(s, quiz.id)) return 'in_progress';
  return finishedFor(s, quiz.id).length ? 'done' : 'not_started';
}

export type ExamStatus = 'not_started' | 'in_progress' | 'completed';
export function examStatus(s: AppState, g: ExamGroup): ExamStatus {
  if (s.completed.includes(g.exam.id)) return 'completed';
  return g.quizzes.some((q) => quizStatus(s, q) !== 'not_started') ? 'in_progress' : 'not_started';
}

export const attemptQuiz = (a: Attempt) => quizById(a.quizId);
