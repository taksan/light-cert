import { useSyncExternalStore } from 'react';
import { exams } from './quizzes';
import type { AppState, Attempt, Mode, Quiz } from './types';

const KEY = 'certevolve.state';
const empty: AppState = { version: 1, registered: [], completed: [], lastMode: 'practice', attempts: {} };

let storageOk = true;
const listeners = new Set<() => void>();

/** Certifications that ship with the app start registered, once; unregistering afterwards sticks. */
function withDefaults(s: AppState): AppState {
  if (s.seeded) return s;
  const ids = exams.map((g) => g.exam.id);
  return { ...s, seeded: true, registered: [...new Set([...s.registered, ...ids])] };
}

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw);
      if (p?.version === 1) return withDefaults({ ...empty, ...p });
    }
  } catch {
    storageOk = false;
  }
  return withDefaults({ ...empty });
}

let state = load();
const emit = () => listeners.forEach((l) => l());

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    storageOk = true;
  } catch {
    storageOk = false;
  }
}

export function update(fn: (s: AppState) => AppState) {
  state = fn(state);
  persist();
  emit();
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === KEY) { state = load(); emit(); }
  });
}

const subscribe = (l: () => void) => { listeners.add(l); return () => listeners.delete(l); };
export const useAppState = () => useSyncExternalStore(subscribe, () => state);
export const useStorageOk = () => useSyncExternalStore(subscribe, () => storageOk);
export const getState = () => state;

const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

export const toggleRegistered = (examId: string) =>
  update((s) => ({
    ...s,
    registered: toggle(s.registered, examId),
    completed: s.completed.filter((x) => x !== examId),
  }));

export const toggleCompleted = (examId: string) =>
  update((s) => ({ ...s, completed: toggle(s.completed, examId) }));

export function startAttempt(quiz: Quiz, mode: Mode): string {
  const id = crypto.randomUUID();
  const now = Date.now();
  const attempt: Attempt = {
    id, quizId: quiz.id, mode, status: 'in_progress', startedAt: now,
    order: quiz.questions.map((q) => q.id), answers: {}, checked: {}, marked: {},
    index: 0, elapsedMs: 0, resumedAt: now, durationMs: quiz.durationMinutes * 60_000,
  };
  update((s) => ({
    ...s, lastMode: mode,
    registered: s.registered.includes(quiz.exam.id) ? s.registered : [...s.registered, quiz.exam.id],
    attempts: { ...s.attempts, [id]: attempt },
  }));
  return id;
}

export const patchAttempt = (id: string, fn: (a: Attempt) => Attempt) =>
  update((s) => (s.attempts[id] ? { ...s, attempts: { ...s.attempts, [id]: fn(s.attempts[id]) } } : s));

export const discardAttempt = (id: string) =>
  update((s) => {
    const { [id]: _gone, ...rest } = s.attempts;
    return { ...s, attempts: rest };
  });

/** Elapsed active time, including the running segment. */
export const elapsedOf = (a: Attempt, now = Date.now()) =>
  a.elapsedMs + (a.resumedAt ? now - a.resumedAt : 0);

export const pauseAttempt = (id: string) =>
  patchAttempt(id, (a) => a.status !== 'in_progress' ? a : { ...a, status: 'paused', elapsedMs: elapsedOf(a), resumedAt: null });

export const resumeAttempt = (id: string) =>
  patchAttempt(id, (a) => a.status !== 'paused' ? a : { ...a, status: 'in_progress', resumedAt: Date.now() });

export const finishAttempt = (id: string, timedOut = false) =>
  patchAttempt(id, (a) => a.status === 'finished' ? a : {
    ...a, status: 'finished', elapsedMs: Math.min(elapsedOf(a), a.durationMs), resumedAt: null,
    finishedAt: Date.now(), timedOut,
  });

export function exportData(): string {
  return JSON.stringify({ app: 'certevolve', exportedAt: new Date().toISOString(), data: state }, null, 2);
}

export function importData(text: string): { ok: true; attempts: number } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(text);
    const d = parsed?.app === 'certevolve' ? parsed.data : null;
    if (d?.version !== 1 || typeof d.attempts !== 'object') throw new Error('shape');
    const incoming = d.attempts as Record<string, Attempt>;
    const valid = Object.values(incoming).filter((a) => a?.id && a.quizId && Array.isArray(a.order));
    update((s) => ({
      ...s,
      registered: [...new Set([...s.registered, ...(d.registered ?? [])])],
      completed: [...new Set([...s.completed, ...(d.completed ?? [])])],
      attempts: { ...s.attempts, ...Object.fromEntries(valid.map((a) => [a.id, a])) },
    }));
    return { ok: true, attempts: valid.length };
  } catch {
    return { ok: false, error: 'Este não é um arquivo exportado pelo Certevolve.' };
  }
}
