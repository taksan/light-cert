import type { Exam, Quiz } from './types';

function isQuiz(x: unknown): x is Quiz {
  const q = x as Quiz;
  return !!q && typeof q.id === 'string' && !!q.exam?.id && Array.isArray(q.questions) && q.questions.length > 0
    && q.questions.every((n) => Array.isArray(n.options) && n.correct?.every((c) => n.options.some((o) => o.id === c)));
}

const modules = import.meta.glob<Quiz>('../data/*.json', { eager: true, import: 'default' });

export const quizzes: Quiz[] = Object.entries(modules).flatMap(([path, q]) => {
  if (isQuiz(q)) return [q];
  console.warn(`Skipping invalid quiz file: ${path}`);
  return [];
});

export const quizById = (id: string) => quizzes.find((q) => q.id === id);

export interface ExamGroup { exam: Exam; quizzes: Quiz[] }
export const exams: ExamGroup[] = Object.values(
  quizzes.reduce<Record<string, ExamGroup>>((acc, q) => {
    (acc[q.exam.id] ??= { exam: q.exam, quizzes: [] }).quizzes.push(q);
    return acc;
  }, {}),
).sort((a, b) => a.exam.name.localeCompare(b.exam.name));

export const examById = (id: string) => exams.find((e) => e.exam.id === id);
