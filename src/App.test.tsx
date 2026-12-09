import { readFileSync } from 'node:fs';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

// Serve the real files from public/quizzes, like the deployed site does.
function stubRealFiles(fail = false) {
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    if (fail) return new Response('', { status: 500 });
    const name = String(url).split('quizzes/')[1];
    try {
      return new Response(readFileSync(`public/quizzes/${name}`, 'utf8'));
    } catch {
      return new Response('', { status: 404 });
    }
  }));
}

let root: Root;
let host: HTMLDivElement;

async function mount() {
  vi.resetModules();
  const { App } = await import('./App');
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  await act(async () => root.render(<HashRouter><App /></HashRouter>));
}
const text = () => host.textContent ?? '';

describe('App with runtime-loaded quizzes', () => {
  beforeEach(() => { localStorage.clear(); window.location.hash = '#/'; });
  afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.unstubAllGlobals(); });

  it('shows the certification under "Minhas certificações" once loaded', async () => {
    stubRealFiles();
    await mount();
    await vi.waitFor(() => expect(text()).toContain('Concurso Público de Design'));
    expect(text()).toContain('Estudando');
    expect(text()).toContain('Minhas certificações (1)');
    expect(text()).toContain('12 simulados');
  });

  it('opens the certification and lists the numbered quizzes', async () => {
    stubRealFiles();
    window.location.hash = '#/exam/concurso-publico-de-design';
    await mount();
    await vi.waitFor(() => expect(text()).toContain('Acessibilidade, direitos autorais e ética #1'));
    expect(text()).toContain('25 questões');
  });

  it('shows an error with a retry when the quizzes cannot be loaded', async () => {
    stubRealFiles(true);
    await mount();
    await vi.waitFor(() => expect(text()).toContain('Não foi possível carregar os simulados.'));
    expect(text()).toContain('Tentar de novo');
  });
});
