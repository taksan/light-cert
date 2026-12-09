import { beforeEach, describe, expect, it, vi } from 'vitest';

const KEY = 'certevolve.state';

async function freshStore() {
  vi.resetModules();
  return import('./store');
}

describe('default registration', () => {
  beforeEach(() => localStorage.clear());

  it('registers the built-in certification for a first-time visitor', async () => {
    const store = await freshStore();
    expect(store.getState().registered).toContain('concurso-publico-de-design');
  });

  it('registers it for older saved state that never had the defaults applied', async () => {
    localStorage.setItem(KEY, JSON.stringify({ version: 1, registered: [], completed: [], lastMode: 'drill', attempts: {} }));
    const store = await freshStore();
    expect(store.getState().registered).toContain('concurso-publico-de-design');
    expect(store.getState().lastMode).toBe('drill');
  });

  it('keeps it unregistered after the user unregisters', async () => {
    const first = await freshStore();
    first.toggleRegistered('concurso-publico-de-design');
    expect(first.getState().registered).not.toContain('concurso-publico-de-design');
    const reloaded = await freshStore();
    expect(reloaded.getState().registered).not.toContain('concurso-publico-de-design');
  });
});
