import { useParams } from 'react-router-dom';
import { Badge, Button, Card, EmptyState } from '../components/ui';
import { usePageTitle } from '../layout/AppShell';
import { useCatalog } from '../components/catalog';
import { bestPercent, finishedFor, inProgressFor } from '../lib/progress';
import { formatDate, plural } from '../lib/format';
import { scoreAttempt } from '../lib/scoring';
import { useAppState } from '../lib/store';
import s from './pages.module.css';

export function QuizOverview() {
  const { quizById } = useCatalog();
  const { id = '' } = useParams();
  const quiz = quizById(id);
  const state = useAppState();
  usePageTitle(quiz?.title ?? 'Não encontrado', quiz ? `${quiz.exam.name} · ${quiz.exam.provider}` : undefined);
  if (!quiz) return <EmptyState title="Não encontramos esse simulado." text="Ele pode ter sido removido." action={<Button variant="primary" to="/">Ir para o início</Button>} />;

  const resumable = inProgressFor(state, quiz.id);
  const finished = finishedFor(state, quiz.id);
  const best = bestPercent(state, quiz);
  const perDomain = quiz.domains.map((d) => ({ d, n: quiz.questions.filter((q) => q.domain === d).length }));

  return (
    <div className={s.stack}>
      <Card title={quiz.title} subtitle={quiz.description}
        footer={resumable
          ? <><Button variant="primary" to={`/attempt/${resumable.id}`}>Continuar simulado</Button><Button to={`/quiz/${quiz.id}/start`}>Começar um novo</Button></>
          : <Button variant="primary" to={`/quiz/${quiz.id}/start`}>Iniciar simulado</Button>}>
        <div className={s.inline}>
          <Badge>{plural(quiz.questions.length, 'questão', 'questões')}</Badge>
          <Badge>{quiz.durationMinutes} min na prova</Badge>
          <Badge>Aprovação com {quiz.passingScore}%</Badge>
          {resumable && <Badge intent="warning">Em andamento</Badge>}
          {best !== null && <Badge intent={best >= quiz.passingScore ? 'positive' : 'default'}>Melhor {best}%</Badge>}
        </div>
      </Card>
      <Card title="Domínios">
        <ul className={s.list}>
          {perDomain.map(({ d, n }) => <li key={d} className={s.row}><span>{d}</span><span className={s.muted}>{plural(n, 'questão', 'questões')}</span></li>)}
        </ul>
      </Card>
      <Card title="Tentativas" footer={finished.length ? <Button to="/history" size="sm">Ver todo o histórico</Button> : undefined}>
        {finished.length === 0 ? <p className={s.muted}>Nenhuma tentativa concluída ainda.</p> : (
          <ul className={s.list}>
            {finished.slice(0, 3).map((a) => {
              const sc = scoreAttempt(quiz, a);
              return (
                <li className={s.listRow} key={a.id}>
                  <div className={s.listMain}><strong>{sc.percent}%</strong><span className={s.muted}>{formatDate(a.finishedAt ?? a.startedAt)}</span></div>
                  <div className={s.inline}>
                    {a.mode === 'practice' && <Badge>Treino</Badge>}
                    <Button size="sm" to={`/attempt/${a.id}/results`}>Resultado</Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
