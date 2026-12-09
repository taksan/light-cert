import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Alert, Button, Skeleton } from './ui';
import { groupExams, loadCatalog, type ExamGroup } from '../lib/quizzes';
import { registerDefaults } from '../lib/store';
import type { Quiz } from '../lib/types';

type State =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; quizzes: Quiz[]; exams: ExamGroup[]; failed: number };

const StateCtx = createContext<{ state: State; reload: () => void }>({ state: { status: 'loading' }, reload: () => {} });

export interface Catalog {
  quizzes: Quiz[]; exams: ExamGroup[];
  quizById: (id: string) => Quiz | undefined;
  examById: (id: string) => ExamGroup | undefined;
}
const ReadyCtx = createContext<Catalog | null>(null);

/** Quiz data for pages. Only usable under <CatalogGate>, which guarantees it has loaded. */
export function useCatalog(): Catalog {
  const c = useContext(ReadyCtx);
  if (!c) throw new Error('useCatalog must be used inside <CatalogGate>');
  return c;
}

export function CatalogProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [state, setState] = useState<State>({ status: 'loading' });
  const [round, setRound] = useState(0);

  useEffect(() => {
    const ctrl = new AbortController();
    loadCatalog(ctrl.signal)
      .then(({ quizzes, failed }) => {
        if (ctrl.signal.aborted) return;
        const exams = groupExams(quizzes);
        registerDefaults(exams.map((g) => g.exam.id));
        setState({ status: 'ready', quizzes, exams, failed });
      })
      .catch(() => {
        // Keep showing what we already have if a refresh fails.
        if (!ctrl.signal.aborted) setState((prev) => (prev.status === 'ready' ? prev : { status: 'error' }));
      });
    return () => ctrl.abort();
  }, [round]);

  const reload = useCallback(() => {
    setState((prev) => (prev.status === 'ready' ? prev : { status: 'loading' }));
    setRound((n) => n + 1);
  }, []);

  const value = useMemo(() => ({ state, reload }), [state, reload]);
  return <StateCtx.Provider value={value}>{children}</StateCtx.Provider>;
}

function Loading() {
  return (
    <div aria-busy="true" style={{ display: 'grid', gap: 'var(--space-md)' }}>
      <span role="status" className="visually-hidden">Carregando simulados…</span>
      <Skeleton height={32} width="40%" />
      <Skeleton height={120} />
      <Skeleton height={120} />
      <Skeleton height={120} />
    </div>
  );
}

const STANDALONE: React.CSSProperties = { maxWidth: 880, margin: '0 auto', padding: 'var(--space-lg)' };

/** Waits for the quiz catalog. `standalone` is for pages without the app shell (focus mode). */
export function CatalogGate({ children, standalone }: Readonly<{ children: ReactNode; standalone?: boolean }>) {
  const { state, reload } = useContext(StateCtx);
  const ready = useMemo<Catalog | null>(() => {
    if (state.status !== 'ready') return null;
    return {
      quizzes: state.quizzes, exams: state.exams,
      quizById: (id) => state.quizzes.find((q) => q.id === id),
      examById: (id) => state.exams.find((e) => e.exam.id === id),
    };
  }, [state]);

  const frame = (node: ReactNode) => (standalone ? <div style={STANDALONE}>{node}</div> : node);
  if (state.status === 'loading') return frame(<Loading />);
  if (state.status === 'error' || !ready) {
    return frame(
      <Alert intent="danger" title="Não foi possível carregar os simulados."
        actions={<Button size="sm" onClick={reload}>Tentar de novo</Button>}>
        Verifique sua conexão e tente de novo.
      </Alert>,
    );
  }
  return (
    <ReadyCtx.Provider value={ready}>
      {!standalone && state.status === 'ready' && state.failed > 0 && (
        <Alert intent="warning" title="Alguns simulados não carregaram."
          actions={<Button size="sm" onClick={reload}>Tentar de novo</Button>}>
          Você está vendo só os que foram carregados.
        </Alert>
      )}
      {children}
    </ReadyCtx.Provider>
  );
}
