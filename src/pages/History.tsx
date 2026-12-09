import { useState } from 'react';
import { Badge, Button, Card, EmptyState, Modal, Sparkline } from '../components/ui';
import { usePageTitle } from '../layout/AppShell';
import { useCatalog } from '../components/catalog';
import { scoreAttempt } from '../lib/scoring';
import { formatDate } from '../lib/format';
import { discardAttempt, useAppState } from '../lib/store';
import type { Attempt } from '../lib/types';
import s from './pages.module.css';

export function History() {
  const { quizById } = useCatalog();
  usePageTitle('Histórico de tentativas');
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
    return <EmptyState title="Nenhuma tentativa ainda." text="Suas tentativas de treino e prova aparecem aqui." action={<Button variant="primary" to="/">Escolher um simulado</Button>} />;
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
                    <strong>{a.status === 'finished' ? `${scores.get(a.id)}%` : 'Em andamento'}</strong>
                    <span className={s.muted}>{formatDate(a.finishedAt ?? a.startedAt)}</span>
                  </div>
                  <div className={s.inline}>
                    {a.mode === 'practice' && <Badge>Treino</Badge>}
                    {a.id === latestId && <Badge intent="info">Mais recente</Badge>}
                    {a.status === 'finished' && scores.get(a.id) === best && <Badge intent="positive">Melhor</Badge>}
                    {a.status === 'finished'
                      ? <><Button size="sm" to={`/attempt/${a.id}/results`}>Resultado</Button><Button size="sm" to={`/attempt/${a.id}/review`}>Revisão</Button></>
                      : <Button size="sm" variant="primary" to={`/attempt/${a.id}`}>Continuar</Button>}
                    <Button size="sm" variant="ghost" onClick={() => setDiscard(a)} aria-label={`Descartar tentativa de ${formatDate(a.startedAt)}`}>Descartar</Button>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        );
      })}
      {discard && (
        <Modal title="Descartar esta tentativa?" onClose={() => setDiscard(null)}
          footer={<><Button onClick={() => setDiscard(null)}>Cancelar</Button><Button variant="danger" onClick={() => { discardAttempt(discard.id); setDiscard(null); }}>Descartar tentativa</Button></>}>
          <p>Isso remove deste dispositivo a tentativa de {formatDate(discard.startedAt)}. Não é possível desfazer.</p>
        </Modal>
      )}
    </div>
  );
}
