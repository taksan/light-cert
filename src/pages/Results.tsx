import { useParams } from 'react-router-dom';
import { Alert, Badge, Button, Card, DomainBars, EmptyState } from '../components/ui';
import { usePageTitle } from '../layout/AppShell';
import { useCatalog } from '../components/catalog';
import { scoreAttempt } from '../lib/scoring';
import { formatDuration } from '../lib/format';
import { useAppState } from '../lib/store';
import s from './pages.module.css';

export function Results() {
  const { quizById } = useCatalog();
  const { id = '' } = useParams();
  const attempt = useAppState().attempts[id];
  const quiz = attempt ? quizById(attempt.quizId) : undefined;
  usePageTitle('Resultado', quiz?.title);
  if (!attempt || !quiz) return <EmptyState title="Não encontramos essa tentativa." text="Ela pode ter sido descartada." action={<Button variant="primary" to="/history">Ir para o histórico</Button>} />;
  if (attempt.status !== 'finished') return <EmptyState title="Esta tentativa não foi concluída." text="Continue de onde parou." action={<Button variant="primary" to={`/attempt/${id}`}>Continuar simulado</Button>} />;

  const sc = scoreAttempt(quiz, attempt);
  const practice = attempt.mode === 'practice';
  return (
    <div className={s.stack}>
      {attempt.timedOut && <Alert intent="warning" title="O tempo acabou.">As respostas dadas até aqui foram enviadas.</Alert>}
      {sc.unanswered > 0 && !attempt.timedOut && <Alert intent="warning" title="Tentativa incompleta.">Questões sem resposta: {sc.unanswered}. Elas contam como erradas.</Alert>}
      {practice && <Alert>O treino não conta para a sua prontidão.</Alert>}
      <Card footer={<><Button variant="primary" to={`/attempt/${id}/review`}>Revisar respostas</Button><Button to={`/quiz/${quiz.id}/start`}>Tentar de novo</Button><Button variant="ghost" to={`/quiz/${quiz.id}`}>Voltar ao simulado</Button></>}>
        <div className={s.score}>
          <span className={s.big}>{sc.percent}%</span>
          {!practice && <Badge intent={sc.passed ? 'positive' : 'danger'}>{sc.passed ? '✓ Aprovado' : '✕ Reprovado'}</Badge>}
          <span className={s.muted}>{sc.correct} de {sc.total} corretas · aprovação com {quiz.passingScore}%</span>
        </div>
        <p className={s.muted}>Tempo gasto: {formatDuration(attempt.elapsedMs)}{practice ? ' · Treino' : ''}</p>
      </Card>
      <Card title="Por domínio"><DomainBars rows={sc.domains} /></Card>
    </div>
  );
}
