import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { Badge, Button, Card, EmptyState } from '../components/ui';
import { usePageTitle } from '../layout/AppShell';
import { quizById } from '../lib/quizzes';
import { isCorrect } from '../lib/scoring';
import { useAppState } from '../lib/store';
import type { Question } from '../lib/types';
import s from './pages.module.css';

type Filter = 'all' | 'incorrect' | 'marked' | 'unanswered';
const FILTERS: [Filter, string][] = [['all', 'All'], ['incorrect', 'Incorrect'], ['marked', 'Marked'], ['unanswered', 'Unanswered']];

export function Review() {
  const { id = '' } = useParams();
  const attempt = useAppState().attempts[id];
  const quiz = attempt ? quizById(attempt.quizId) : undefined;
  const [filter, setFilter] = useState<Filter>('all');
  usePageTitle('Review', quiz?.title);
  if (!attempt || !quiz) return <EmptyState title="We can't find that attempt." text="It may have been discarded." action={<Button variant="primary" to="/history">Go to History</Button>} />;

  const questions = attempt.order.map((qid) => quiz.questions.find((q) => q.id === qid)!).filter(Boolean);
  const picked = (q: Question) => attempt.answers[q.id] ?? [];
  const match: Record<Filter, (q: Question) => boolean> = {
    all: () => true,
    incorrect: (q) => picked(q).length > 0 && !isCorrect(q, picked(q)),
    marked: (q) => !!attempt.marked[q.id],
    unanswered: (q) => picked(q).length === 0,
  };
  const shown = questions.filter(match[filter]);
  const text = (q: Question, ids: string[]) => q.options.filter((o) => ids.includes(o.id)).map((o) => o.text).join('; ');

  return (
    <div className={s.stack}>
      <div className={s.row}>
        <Button variant="ghost" to={`/attempt/${id}/results`}>← Back to results</Button>
      </div>
      <nav aria-label="Filter questions" className={s.pills}>
        {FILTERS.map(([f, label]) => (
          <button key={f} type="button" className={s.pill} aria-pressed={filter === f} onClick={() => setFilter(f)}>
            {label} ({questions.filter(match[f]).length})
          </button>
        ))}
      </nav>
      {shown.length === 0 && <p className={s.muted}>No questions match this filter.</p>}
      {shown.map((q) => {
        const n = attempt.order.indexOf(q.id) + 1;
        const ids = picked(q);
        const ok = isCorrect(q, ids);
        return (
          <Card key={q.id}>
            <div className={s.rq}>
              <div className={s.inline}>
                <span className={s.qnum}>Question {n}</span>
                <Badge intent={ok ? 'positive' : 'danger'}>{ids.length === 0 ? 'Unanswered' : ok ? '✓ Correct' : '✕ Incorrect'}</Badge>
                {attempt.marked[q.id] && <Badge intent="warning">Marked</Badge>}
              </div>
              <p className={s.qtext}>{q.text}</p>
              <div className={s.answerLine}>
                <span><strong>Your answer:</strong> {ids.length ? text(q, ids) : 'No answer'}</span>
                {!ok && <span><strong>Correct answer:</strong> {text(q, q.correct)}</span>}
              </div>
              <details><summary>Explanation</summary><p>{q.explanation}</p></details>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
