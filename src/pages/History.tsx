import { useState } from 'react';
import { Badge, Button, Card, EmptyState, Modal, Sparkline } from '../components/ui';
import { usePageTitle } from '../layout/AppShell';
import { quizById } from '../lib/quizzes';
import { scoreAttempt } from '../lib/scoring';
import { formatDate } from '../lib/format';
import { discardAttempt, useAppState } from '../lib/store';
import type { Attempt } from '../lib/types';
import s from './pages.module.css';

export function History() {
  usePageTitle('Attempt history');
  const state = useAppState();
  const [discard, setDiscard] = useState<Attempt | null>(null);

  const byQuiz = Object.values(state.attempts).reduce<Record<string, Attempt[]>>((acc, a) => {
    (acc[a.quizId] ??= []).push(a);
    return acc;
  }, {});
  const groups = Object.entries(byQuiz).flatMap(([qid, list]) => {
    const quiz = quizById(qid);
    return quiz ? [{ quiz, list: list.sort((a, b) => b.startedAt - a.startedAt) }] : [];
  });

  if (!groups.length) {
    return <EmptyState title="No attempts yet." text="Your practice and drill attempts show up here." action={<Button variant="primary" to="/">Pick a quiz</Button>} />;
  }

  return (
    <div className={s.stack}>
      {groups.map(({ quiz, list }) => {
        const finished = list.filter((a) => a.status === 'finished');
        const scores = new Map(finished.map((a) => [a.id, scoreAttempt(quiz, a).percent]));
        const best = Math.max(0, ...scores.values());
        const latestId = finished[0]?.id;
        const trend = [...finished].reverse().map((a) => scores.get(a.id)!);
        return (
          <Card key={quiz.id} title={quiz.title} subtitle={quiz.exam.name}>
            <Sparkline values={trend} />
            <ul className={s.list}>
              {list.map((a) => (
                <li className={s.listRow} key={a.id}>
                  <div className={s.listMain}>
                    <strong>{a.status === 'finished' ? `${scores.get(a.id)}%` : 'In progress'}</strong>
                    <span className={s.muted}>{formatDate(a.finishedAt ?? a.startedAt)}</span>
                  </div>
                  <div className={s.inline}>
                    {a.mode === 'practice' && <Badge>Practice</Badge>}
                    {a.id === latestId && <Badge intent="info">Latest</Badge>}
                    {a.status === 'finished' && scores.get(a.id) === best && <Badge intent="positive">Best</Badge>}
                    {a.status === 'finished'
                      ? <><Button size="sm" to={`/attempt/${a.id}/results`}>Results</Button><Button size="sm" to={`/attempt/${a.id}/review`}>Review</Button></>
                      : <Button size="sm" variant="primary" to={`/attempt/${a.id}`}>Resume</Button>}
                    <Button size="sm" variant="ghost" onClick={() => setDiscard(a)} aria-label={`Discard attempt from ${formatDate(a.startedAt)}`}>Discard</Button>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        );
      })}
      {discard && (
        <Modal title="Discard this attempt?" onClose={() => setDiscard(null)}
          footer={<><Button onClick={() => setDiscard(null)}>Cancel</Button><Button variant="danger" onClick={() => { discardAttempt(discard.id); setDiscard(null); }}>Discard attempt</Button></>}>
          <p>This removes the attempt from {formatDate(discard.startedAt)} from this device. You can't undo it.</p>
        </Modal>
      )}
    </div>
  );
}
