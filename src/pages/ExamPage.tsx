import { useParams } from 'react-router-dom';
import { Badge, Button, Card, DomainBars, EmptyState } from '../components/ui';
import { usePageTitle } from '../layout/AppShell';
import { useCatalog } from '../components/catalog';
import { bestPercent, examStatus, quizStatus } from '../lib/progress';
import { plural } from '../lib/format';
import { toggleCompleted, toggleRegistered, useAppState } from '../lib/store';
import s from './pages.module.css';

export function ExamPage() {
  const { examById } = useCatalog();
  const { examId = '' } = useParams();
  const g = examById(examId);
  const state = useAppState();
  usePageTitle(g?.exam.name ?? 'Não encontrada', g?.exam.provider);
  if (!g) return <EmptyState title="Não encontramos essa certificação." text="Ela pode ter sido removida." action={<Button variant="primary" to="/">Ir para o início</Button>} />;

  const status = examStatus(state, g);
  const registered = state.registered.includes(g.exam.id);
  const coverage = g.quizzes.flatMap((q) => q.questions).reduce<Record<string, number>>((acc, q) => ({ ...acc, [q.domain]: (acc[q.domain] ?? 0) + 1 }), {});
  const label = { completed: 'Concluída', in_progress: 'Em andamento', not_started: 'Não iniciada' }[status];
  const intent = { completed: 'positive', in_progress: 'primary', not_started: 'default' }[status] as 'positive' | 'primary' | 'default';

  return (
    <div className={s.stack}>
      <div className={s.row}>
        <Badge intent={intent}>{label}</Badge>
        <div className={s.inline}>
          {registered && <Button onClick={() => toggleCompleted(g.exam.id)}>{status === 'completed' ? 'Reabrir' : 'Marcar como concluída'}</Button>}
          <Button variant="ghost" onClick={() => toggleRegistered(g.exam.id)}>{registered ? 'Remover' : 'Adicionar'}</Button>
        </div>
      </div>
      <Card title="Simulados">
        <ul className={s.list}>
          {g.quizzes.map((q) => {
            const st = quizStatus(state, q);
            const best = bestPercent(state, q);
            return (
              <li className={s.listRow} key={q.id}>
                <div className={s.listMain}>
                  <strong>{q.title}</strong>
                  <span className={s.muted}>{plural(q.questions.length, 'questão', 'questões')} · {q.durationMinutes} min</span>
                </div>
                <div className={s.inline}>
                  {st === 'in_progress' && <Badge intent="warning">Em andamento</Badge>}
                  {st === 'not_started' && <Badge>Não iniciado</Badge>}
                  {best !== null && <Badge intent={best >= q.passingScore ? 'positive' : 'default'}>Melhor {best}%</Badge>}
                  <Button variant="primary" size="sm" to={`/quiz/${q.id}`}>Abrir</Button>
                </div>
              </li>
            );
          })}
        </ul>
      </Card>
      <Card title="Cobertura por domínio" subtitle="Questões por domínio em todos os simulados.">
        <ul className={s.list}>
          {Object.entries(coverage).map(([d, n]) => (
            <li key={d} className={s.row}><span>{d}</span><span className={s.muted}>{plural(n, 'questão', 'questões')}</span></li>
          ))}
        </ul>
      </Card>
      <OverallProgress examId={g.exam.id} />
    </div>
  );
}

function OverallProgress({ examId }: Readonly<{ examId: string }>) {
  const { examById } = useCatalog();
  const state = useAppState();
  const g = examById(examId);
  if (!g) return null;
  const rows = g.quizzes.map((q) => {
    const best = bestPercent(state, q);
    return { domain: q.title, correct: best === null ? 0 : Math.round((best / 100) * q.questions.length), total: q.questions.length };
  });
  if (rows.every((r) => r.correct === 0)) return null;
  return <Card title="Melhor resultado por simulado"><DomainBars rows={rows} /></Card>;
}
