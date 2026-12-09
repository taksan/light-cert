import { useParams } from 'react-router-dom';
import { Badge, Button, Card, DomainBars, EmptyState } from '../components/ui';
import { usePageTitle } from '../layout/AppShell';
import { examById } from '../lib/quizzes';
import { bestPercent, examStatus, quizStatus } from '../lib/progress';
import { plural } from '../lib/format';
import { toggleCompleted, toggleRegistered, useAppState } from '../lib/store';
import s from './pages.module.css';

export function ExamPage() {
  const { examId = '' } = useParams();
  const g = examById(examId);
  const state = useAppState();
  usePageTitle(g?.exam.name ?? 'Not found', g?.exam.provider);
  if (!g) return <EmptyState title="We can't find that certification." text="It may have been removed." action={<Button variant="primary" to="/">Go to Home</Button>} />;

  const status = examStatus(state, g);
  const registered = state.registered.includes(g.exam.id);
  const coverage = g.quizzes.flatMap((q) => q.questions).reduce<Record<string, number>>((acc, q) => ({ ...acc, [q.domain]: (acc[q.domain] ?? 0) + 1 }), {});
  const label = { completed: 'Completed', in_progress: 'In progress', not_started: 'Not started' }[status];
  const intent = { completed: 'positive', in_progress: 'primary', not_started: 'default' }[status] as 'positive' | 'primary' | 'default';

  return (
    <div className={s.stack}>
      <div className={s.row}>
        <Badge intent={intent}>{label}</Badge>
        <div className={s.inline}>
          {registered && <Button onClick={() => toggleCompleted(g.exam.id)}>{status === 'completed' ? 'Reopen' : 'Mark complete'}</Button>}
          <Button variant="ghost" onClick={() => toggleRegistered(g.exam.id)}>{registered ? 'Unregister' : 'Register'}</Button>
        </div>
      </div>
      <Card title="Quizzes">
        <ul className={s.list}>
          {g.quizzes.map((q) => {
            const st = quizStatus(state, q);
            const best = bestPercent(state, q);
            return (
              <li className={s.listRow} key={q.id}>
                <div className={s.listMain}>
                  <strong>{q.title}</strong>
                  <span className={s.muted}>{plural(q.questions.length, 'question')} · {q.durationMinutes} min</span>
                </div>
                <div className={s.inline}>
                  {st === 'in_progress' && <Badge intent="warning">In progress</Badge>}
                  {st === 'not_started' && <Badge>Not started</Badge>}
                  {best !== null && <Badge intent={best >= q.passingScore ? 'positive' : 'default'}>Best {best}%</Badge>}
                  <Button variant="primary" size="sm" to={`/quiz/${q.id}`}>Open</Button>
                </div>
              </li>
            );
          })}
        </ul>
      </Card>
      <Card title="Domain coverage" subtitle="Questions per domain across all quizzes.">
        <ul className={s.list}>
          {Object.entries(coverage).map(([d, n]) => (
            <li key={d} className={s.row}><span>{d}</span><span className={s.muted}>{plural(n, 'question')}</span></li>
          ))}
        </ul>
      </Card>
      <OverallProgress examId={g.exam.id} />
    </div>
  );
}

function OverallProgress({ examId }: Readonly<{ examId: string }>) {
  const state = useAppState();
  const g = examById(examId);
  if (!g) return null;
  const rows = g.quizzes.map((q) => {
    const best = bestPercent(state, q);
    return { domain: q.title, correct: best === null ? 0 : Math.round((best / 100) * q.questions.length), total: q.questions.length };
  });
  if (rows.every((r) => r.correct === 0)) return null;
  return <Card title="Best score per quiz"><DomainBars rows={rows} /></Card>;
}
