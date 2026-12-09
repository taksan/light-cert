import { useState } from 'react';
import { Badge, Button, Card, EmptyState } from '../components/ui';
import { usePageTitle } from '../layout/AppShell';
import type { ExamGroup } from '../lib/quizzes';
import { useCatalog } from '../components/catalog';
import { examStatus } from '../lib/progress';
import { plural } from '../lib/format';
import { toggleCompleted, toggleRegistered, useAppState } from '../lib/store';
import s from './pages.module.css';

function ExamCard({ g }: Readonly<{ g: ExamGroup }>) {
  const state = useAppState();
  const status = examStatus(state, g);
  const registered = state.registered.includes(g.exam.id);
  const done = status === 'completed';
  const badge = { completed: ['positive', 'Concluída'], in_progress: ['primary', 'Em andamento'], not_started: ['default', 'Não iniciada'] } as const;
  const [intent, label] = badge[status];
  const footer = (
    <>
      <Button variant="primary" to={`/exam/${g.exam.id}`}>Abrir</Button>
      {registered && <Button onClick={() => toggleCompleted(g.exam.id)}>{done ? 'Reabrir' : 'Marcar como concluída'}</Button>}
      <Button variant="ghost" onClick={() => toggleRegistered(g.exam.id)}>{registered ? 'Remover' : 'Adicionar'}</Button>
    </>
  );
  return (
    <Card interactive title={g.exam.name} subtitle={`${g.exam.provider} · ${plural(g.quizzes.length, 'simulado', 'simulados')}`} footer={footer}>
      {registered && <div><Badge intent={intent}>{label}</Badge></div>}
    </Card>
  );
}

export function Home() {
  const { exams } = useCatalog();
  usePageTitle('Certevolve');
  const state = useAppState();
  const [tab, setTab] = useState<'mine' | 'others'>('mine');
  if (!exams.length) {
    return <EmptyState title="Nenhuma certificação ainda." text="Adicione um arquivo JSON de simulado em public/quizzes e gere o build novamente." />;
  }
  const mine = exams.filter((g) => state.registered.includes(g.exam.id));
  const studying = mine.filter((g) => !state.completed.includes(g.exam.id));
  const completed = mine.filter((g) => state.completed.includes(g.exam.id));
  const others = exams.filter((g) => !state.registered.includes(g.exam.id));
  const hide = (t: typeof tab) => (tab === t ? '' : s.hiddenSmall);

  return (
    <div className={s.stack}>
      <div className={s.pills}>
        <button type="button" className={s.pill} aria-pressed={tab === 'mine'} onClick={() => setTab('mine')}>Minhas certificações ({mine.length})</button>
        <button type="button" className={s.pill} aria-pressed={tab === 'others'} onClick={() => setTab('others')}>Outras ({others.length})</button>
      </div>
      <section className={`${s.stack} ${hide('mine')}`} aria-label="Minhas certificações">
        <h2>Estudando</h2>
        {studying.length
          ? <div className={s.grid}>{studying.map((g) => <ExamCard key={g.exam.id} g={g} />)}</div>
          : <p className={s.muted}>Nada em foco por enquanto. Adicione uma certificação em Outras, comece uma ou reabra uma concluída.</p>}
        {completed.length > 0 && (
          <details>
            <summary><strong>Concluídas ({completed.length})</strong></summary>
            <div className={s.grid} style={{ marginTop: 'var(--space-md)' }}>
              {completed.map((g) => <ExamCard key={g.exam.id} g={g} />)}
            </div>
          </details>
        )}
      </section>
      <section className={`${s.stack} ${hide('others')}`} aria-label="Outras">
        <h2>Outras</h2>
        {others.length
          ? <div className={s.grid}>{others.map((g) => <ExamCard key={g.exam.id} g={g} />)}</div>
          : <p className={s.muted}>Você já adicionou todas as certificações.</p>}
      </section>
    </div>
  );
}
