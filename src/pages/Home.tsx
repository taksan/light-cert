import { useState } from 'react';
import { Badge, Button, Card, EmptyState } from '../components/ui';
import { usePageTitle } from '../layout/AppShell';
import { exams, type ExamGroup } from '../lib/quizzes';
import { examStatus } from '../lib/progress';
import { plural } from '../lib/format';
import { toggleCompleted, toggleRegistered, useAppState } from '../lib/store';
import s from './pages.module.css';

function ExamCard({ g }: Readonly<{ g: ExamGroup }>) {
  const state = useAppState();
  const status = examStatus(state, g);
  const registered = state.registered.includes(g.exam.id);
  const done = status === 'completed';
  const badge = { completed: ['positive', 'Completed'], in_progress: ['primary', 'In progress'], not_started: ['default', 'Not started'] } as const;
  const [intent, label] = badge[status];
  const footer = (
    <>
      <Button variant="primary" to={`/exam/${g.exam.id}`}>Open</Button>
      {registered && <Button onClick={() => toggleCompleted(g.exam.id)}>{done ? 'Reopen' : 'Mark complete'}</Button>}
      <Button variant="ghost" onClick={() => toggleRegistered(g.exam.id)}>{registered ? 'Unregister' : 'Register'}</Button>
    </>
  );
  return (
    <Card interactive title={g.exam.name} subtitle={`${g.exam.provider} · ${plural(g.quizzes.length, 'quiz', 'quizzes')}`} footer={footer}>
      {registered && <div><Badge intent={intent}>{label}</Badge></div>}
    </Card>
  );
}

export function Home() {
  usePageTitle('Certevolve');
  const state = useAppState();
  const [tab, setTab] = useState<'mine' | 'others'>('mine');
  if (!exams.length) {
    return <EmptyState title="No exams yet." text="Add a quiz JSON file to src/data and rebuild." />;
  }
  const mine = exams.filter((g) => state.registered.includes(g.exam.id));
  const studying = mine.filter((g) => !state.completed.includes(g.exam.id));
  const completed = mine.filter((g) => state.completed.includes(g.exam.id));
  const others = exams.filter((g) => !state.registered.includes(g.exam.id));
  const hide = (t: typeof tab) => (tab === t ? '' : s.hiddenSmall);

  return (
    <div className={s.stack}>
      <div className={s.pills}>
        <button type="button" className={s.pill} aria-pressed={tab === 'mine'} onClick={() => setTab('mine')}>My certifications ({mine.length})</button>
        <button type="button" className={s.pill} aria-pressed={tab === 'others'} onClick={() => setTab('others')}>Others ({others.length})</button>
      </div>
      <section className={`${s.stack} ${hide('mine')}`} aria-label="My certifications">
        <h2>Studying</h2>
        {studying.length
          ? <div className={s.grid}>{studying.map((g) => <ExamCard key={g.exam.id} g={g} />)}</div>
          : <p className={s.muted}>Nothing in focus yet. Add a certification from Others, start one, or reopen a completed one.</p>}
        {completed.length > 0 && (
          <details>
            <summary><strong>Completed ({completed.length})</strong></summary>
            <div className={s.grid} style={{ marginTop: 'var(--space-md)' }}>
              {completed.map((g) => <ExamCard key={g.exam.id} g={g} />)}
            </div>
          </details>
        )}
      </section>
      <section className={`${s.stack} ${hide('others')}`} aria-label="Others">
        <h2>Others</h2>
        {others.length
          ? <div className={s.grid}>{others.map((g) => <ExamCard key={g.exam.id} g={g} />)}</div>
          : <p className={s.muted}>You've registered every certification.</p>}
      </section>
    </div>
  );
}
