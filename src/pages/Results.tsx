import { useParams } from 'react-router-dom';
import { Alert, Badge, Button, Card, DomainBars, EmptyState } from '../components/ui';
import { usePageTitle } from '../layout/AppShell';
import { quizById } from '../lib/quizzes';
import { scoreAttempt } from '../lib/scoring';
import { formatDuration, plural } from '../lib/format';
import { useAppState } from '../lib/store';
import s from './pages.module.css';

export function Results() {
  const { id = '' } = useParams();
  const attempt = useAppState().attempts[id];
  const quiz = attempt ? quizById(attempt.quizId) : undefined;
  usePageTitle('Results', quiz?.title);
  if (!attempt || !quiz) return <EmptyState title="We can't find that attempt." text="It may have been discarded." action={<Button variant="primary" to="/history">Go to History</Button>} />;
  if (attempt.status !== 'finished') return <EmptyState title="This attempt isn't finished." text="Pick up where you left off." action={<Button variant="primary" to={`/attempt/${id}`}>Resume quiz</Button>} />;

  const sc = scoreAttempt(quiz, attempt);
  const practice = attempt.mode === 'practice';
  return (
    <div className={s.stack}>
      {attempt.timedOut && <Alert intent="warning" title="Time's up.">Your answers so far were submitted.</Alert>}
      {sc.unanswered > 0 && !attempt.timedOut && <Alert intent="warning" title="Incomplete attempt.">{plural(sc.unanswered, 'question')} left unanswered and counted as incorrect.</Alert>}
      {practice && <Alert>Practice does not count toward readiness.</Alert>}
      <Card footer={<><Button variant="primary" to={`/attempt/${id}/review`}>Review answers</Button><Button to={`/quiz/${quiz.id}/start`}>Try again</Button><Button variant="ghost" to={`/quiz/${quiz.id}`}>Back to quiz</Button></>}>
        <div className={s.score}>
          <span className={s.big}>{sc.percent}%</span>
          {!practice && <Badge intent={sc.passed ? 'positive' : 'danger'}>{sc.passed ? '✓ Passed' : '✕ Not passed'}</Badge>}
          <span className={s.muted}>{sc.correct} of {sc.total} correct · pass at {quiz.passingScore}%</span>
        </div>
        <p className={s.muted}>Time taken {formatDuration(attempt.elapsedMs)}{practice ? ' · Practice' : ''}</p>
      </Card>
      <Card title="By domain"><DomainBars rows={sc.domains} /></Card>
    </div>
  );
}
