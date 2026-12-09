import { afterEach, describe, expect, it, vi } from 'vitest';
import { groupExams, loadCatalog } from './quizzes';

const quiz = (id: string, examId = 'e1') => ({
  id, title: id, description: '', exam: { id: examId, name: examId, provider: 'P' },
  passingScore: 70, durationMinutes: 5, domains: ['A'],
  questions: [{ id: 'q1', domain: 'A', text: 't', explanation: 'x', correct: ['a'], options: [{ id: 'a', text: '1' }, { id: 'b', text: '2' }] }],
});

function stubFetch(files: Record<string, unknown | number>) {
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    const hit = Object.entries(files).find(([name]) => url.endsWith(name));
    if (!hit) return new Response('', { status: 404 });
    const [, body] = hit;
    return typeof body === 'number' ? new Response('', { status: body }) : new Response(JSON.stringify(body));
  }));
}

describe('loadCatalog', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('loads every quiz listed in the manifest', async () => {
    stubFetch({ 'index.json': { quizzes: ['a.json', 'b.json'] }, 'a.json': quiz('a'), 'b.json': quiz('b', 'e2') });
    const { quizzes, failed } = await loadCatalog();
    expect(quizzes.map((q) => q.id)).toEqual(['a', 'b']);
    expect(failed).toBe(0);
    expect(groupExams(quizzes).map((g) => g.exam.id)).toEqual(['e1', 'e2']);
  });

  it('counts missing and invalid files without failing the whole load', async () => {
    stubFetch({ 'index.json': { quizzes: ['a.json', 'gone.json', 'bad.json'] }, 'a.json': quiz('a'), 'bad.json': { id: 'x' } });
    const { quizzes, failed } = await loadCatalog();
    expect(quizzes).toHaveLength(1);
    expect(failed).toBe(2);
  });

  it('ignores manifest entries that are not plain file names', async () => {
    stubFetch({ 'index.json': { quizzes: ['../secret.json', 'a.json'] }, 'a.json': quiz('a') });
    const { quizzes, failed } = await loadCatalog();
    expect(quizzes).toHaveLength(1);
    expect(failed).toBe(0);
  });

  it('rejects when the manifest cannot be loaded or nothing is usable', async () => {
    stubFetch({ 'index.json': 500 });
    await expect(loadCatalog()).rejects.toThrow();
    stubFetch({ 'index.json': { quizzes: ['gone.json'] } });
    await expect(loadCatalog()).rejects.toThrow();
  });
});
