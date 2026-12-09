import type { Exam, Quiz } from './types';

export interface ExamGroup { exam: Exam; quizzes: Quiz[] }

export function isQuiz(x: unknown): x is Quiz {
  const q = x as Quiz;
  return !!q && typeof q.id === 'string' && !!q.exam?.id && Array.isArray(q.questions) && q.questions.length > 0
    && q.questions.every((n) => Array.isArray(n.options) && n.correct?.every((c) => n.options.some((o) => o.id === c)));
}

const SAFE_FILE = /^[\w.-]+\.json$/;

async function getJson(url: string, signal?: AbortSignal): Promise<unknown> {
  // no-cache = always revalidate (cheap 304s), so a new deploy shows up on the next visit.
  const res = await fetch(url, { cache: 'no-cache', signal });
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return res.json();
}

/** Loads public/quizzes/index.json and every quiz it lists. Individual bad files are counted, not fatal. */
export async function loadCatalog(signal?: AbortSignal): Promise<{ quizzes: Quiz[]; failed: number }> {
  const base = `${import.meta.env.BASE_URL}quizzes/`;
  const index = (await getJson(`${base}index.json`, signal)) as { quizzes?: unknown };
  const files = Array.isArray(index?.quizzes) ? index.quizzes.filter((f): f is string => typeof f === 'string' && SAFE_FILE.test(f)) : [];
  const results = await Promise.allSettled(files.map(async (f) => {
    const q = await getJson(`${base}${f}`, signal);
    if (!isQuiz(q)) throw new Error(`${f}: invalid quiz`);
    return q;
  }));
  const quizzes = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
  const failed = results.length - quizzes.length;
  if (failed) console.warn(`${failed} quiz file(s) could not be loaded`);
  if (!quizzes.length) throw new Error('No quizzes available');
  return { quizzes, failed };
}

export function groupExams(quizzes: Quiz[]): ExamGroup[] {
  return Object.values(
    quizzes.reduce<Record<string, ExamGroup>>((acc, q) => {
      (acc[q.exam.id] ??= { exam: q.exam, quizzes: [] }).quizzes.push(q);
      return acc;
    }, {}),
  ).sort((a, b) => a.exam.name.localeCompare(b.exam.name, 'pt-BR'));
}
