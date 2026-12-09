import { beforeEach, describe, expect, it, vi } from 'vitest';

const KEY = 'certevolve.state';
const EXAM = 'concurso-publico-de-design';

async function freshStore() {
  vi.resetModules();
  return import('./store');
}

describe('registerDefaults', () => {
  beforeEach(() => localStorage.clear());

  it('registers the built-in certification for a first-time visitor', async () => {
    const store = await freshStore();
    expect(store.getState().registered).toEqual([]);
    store.registerDefaults([EXAM]);
    expect(store.getState().registered).toContain(EXAM);
  });

  it('registers it for older saved state that never had the defaults applied', async () => {
    localStorage.setItem(KEY, JSON.stringify({ version: 1, registered: [], completed: [], lastMode: 'drill', attempts: {} }));
    const store = await freshStore();
    store.registerDefaults([EXAM]);
    expect(store.getState().registered).toContain(EXAM);
    expect(store.getState().lastMode).toBe('drill');
  });

  it('keeps it unregistered after the user unregisters', async () => {
    const first = await freshStore();
    first.registerDefaults([EXAM]);
    first.toggleRegistered(EXAM);
    expect(first.getState().registered).not.toContain(EXAM);
    const reloaded = await freshStore();
    reloaded.registerDefaults([EXAM]);
    expect(reloaded.getState().registered).not.toContain(EXAM);
  });

  it('does nothing when the catalog is empty, so it can still apply later', async () => {
    const store = await freshStore();
    store.registerDefaults([]);
    expect(store.getState().seeded).toBeUndefined();
    store.registerDefaults([EXAM]);
    expect(store.getState().registered).toContain(EXAM);
  });
});
