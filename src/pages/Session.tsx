import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { Alert, Badge, Button, Card, Modal, Timer } from '../components/ui';
import { useCatalog } from '../components/catalog';
import { CatalogGate } from '../components/catalog';
import { isCorrect, questionState, type QState } from '../lib/scoring';
import { elapsedOf, finishAttempt, patchAttempt, pauseAttempt, resumeAttempt, useAppState } from '../lib/store';
import { plural } from '../lib/format';
import type { Attempt, Question, Quiz } from '../lib/types';
import s from './pages.module.css';

const STATE_LABEL: Record<QState, string> = {
  unanswered: 'sem resposta', selected: 'selecionada, não conferida', correct: 'conferida, correta', incorrect: 'conferida, incorreta',
};

function useNow(active: boolean) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, [active]);
  return now;
}

interface OptionsProps { q: Question; attempt: Attempt; locked: boolean; onPick: (optionId: string) => void }
function Options({ q, attempt, locked, onPick }: Readonly<OptionsProps>) {
  const picked = attempt.answers[q.id] ?? [];
  const multi = q.correct.length > 1;
  return (
    <fieldset className={s.options}>
      <legend className="visually-hidden">{q.text}</legend>
      {multi && <p className={s.muted}>Selecione {q.correct.length}.</p>}
      {q.options.map((o, i) => {
        const isPicked = picked.includes(o.id);
        const right = locked && q.correct.includes(o.id);
        const wrong = locked && isPicked && !q.correct.includes(o.id);
        const cls = [s.option, locked && s.locked, right && s.right, wrong && s.wrong].filter(Boolean).join(' ');
        return (
          <label key={o.id} className={cls}>
            <input type={multi ? 'checkbox' : 'radio'} name={q.id} checked={isPicked} disabled={locked} onChange={() => onPick(o.id)} />
            <span><span className={s.mono}>{i + 1}.</span> {o.text}</span>
            {right && <span className={s.optMark} style={{ color: 'var(--positive)' }}>✓ Correta</span>}
            {wrong && <span className={s.optMark} style={{ color: 'var(--danger)' }}>✕ Sua resposta</span>}
          </label>
        );
      })}
    </fieldset>
  );
}

interface NavProps { quiz: Quiz; attempt: Attempt; onGo: (i: number) => void }
function Navigator({ quiz, attempt, onGo }: Readonly<NavProps>) {
  const practice = attempt.mode === 'practice';
  return (
    <nav className={s.navigator} aria-label="Questões">
      <ol>
        {attempt.order.map((qid, i) => {
          const q = quiz.questions.find((x) => x.id === qid)!;
          const st = questionState(q, attempt);
          const marked = attempt.marked[qid];
          const label = `Questão ${i + 1}, ${practice ? STATE_LABEL[st] : st === 'unanswered' ? 'sem resposta' : 'respondida'}${marked ? ', marcada' : ''}`;
          return (
            <li key={qid}>
              <button type="button" className={`${s.cell} ${st !== 'unanswered' ? s[st] : ''}`} aria-label={label}
                aria-current={i === attempt.index ? 'true' : undefined} onClick={() => onGo(i)}>
                {i + 1}{marked && <span className={s.flag} aria-hidden="true">⚑</span>}
              </button>
            </li>
          );
        })}
      </ol>
      <div className={s.legend}>
        <span>{practice ? 'Selecionada, não conferida' : 'Respondida'} (laranja)</span>
        {practice && <><span>Conferida, correta (verde)</span><span>Conferida, incorreta (vermelho)</span></>}
        <span>⚑ Marcada</span>
      </div>
    </nav>
  );
}

export function Session() {
  return <CatalogGate standalone><SessionInner /></CatalogGate>;
}

function SessionInner() {
  const { quizById } = useCatalog();
  const { id = '' } = useParams();
  const state = useAppState();
  const nav = useNavigate();
  const attempt = state.attempts[id];
  const quiz = attempt ? quizById(attempt.quizId) : undefined;
  const [confirm, setConfirm] = useState(false);
  const running = attempt?.status === 'in_progress';
  const now = useNow(running && attempt?.mode === 'drill');
  const drill = attempt?.mode === 'drill';
  const remaining = attempt ? attempt.durationMs - elapsedOf(attempt, now) : 0;

  useEffect(() => { if (attempt) document.title = `${quiz?.title ?? 'Simulado'} · Certevolve`; }, [attempt, quiz]);

  const timedOut = !!attempt && drill && attempt.status !== 'finished' && remaining <= 0 && running;
  useEffect(() => { if (timedOut) finishAttempt(id, true); }, [timedOut, id]);

  useEffect(() => {
    if (!running) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [running]);

  const q = useMemo(() => attempt && quiz ? quiz.questions.find((x) => x.id === attempt.order[attempt.index]) : undefined, [attempt, quiz]);

  const pick = useCallback((optionId: string) => {
    if (!q) return;
    patchAttempt(id, (a) => {
      if (a.checked[q.id]) return a;
      const cur = a.answers[q.id] ?? [];
      let next: string[];
      if (q.correct.length === 1) next = [optionId];
      else next = cur.includes(optionId) ? cur.filter((x) => x !== optionId) : [...cur, optionId];
      return { ...a, answers: { ...a.answers, [q.id]: next } };
    });
  }, [id, q]);

  const go = useCallback((i: number) => patchAttempt(id, (a) => ({ ...a, index: Math.min(Math.max(i, 0), a.order.length - 1) })), [id]);
  const check = useCallback(() => q && patchAttempt(id, (a) => ({ ...a, checked: { ...a.checked, [q.id]: true } })), [id, q]);

  // Practice keyboard shortcuts: 1-9 choose, Enter check/next, arrows move.
  useEffect(() => {
    if (!attempt || !q || attempt.mode !== 'practice' || attempt.status === 'finished' || confirm) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.tagName === 'BUTTON' || t.tagName === 'A') return;
      const n = Number(e.key);
      if (n >= 1 && n <= q.options.length) pick(q.options[n - 1].id);
      else if (e.key === 'Enter') {
        if (!attempt.checked[q.id] && attempt.answers[q.id]?.length) check();
        else go(attempt.index + 1);
      } else if (e.key === 'ArrowRight') go(attempt.index + 1);
      else if (e.key === 'ArrowLeft') go(attempt.index - 1);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [attempt, q, confirm, pick, check, go]);

  if (!attempt || !quiz) return <Navigate to="/" replace />;
  if (attempt.status === 'finished') return <Navigate to={`/attempt/${id}/results`} replace />;
  if (!q) return <Navigate to="/" replace />;

  const picked = attempt.answers[q.id] ?? [];
  const practice = attempt.mode === 'practice';
  const checked = !!attempt.checked[q.id];
  const last = attempt.index === attempt.order.length - 1;
  const unanswered = attempt.order.filter((qid) => !(attempt.answers[qid]?.length)).length;
  const paused = attempt.status === 'paused';

  const finish = () => { finishAttempt(id); nav(`/attempt/${id}/results`, { replace: true }); };

  return (
    <div className={s.focus}>
      <header className={s.focusBar}>
        <div className={s.focusTitle}>
          <h1>{quiz.title}</h1>
          <span className={s.qnum}>Questão {attempt.index + 1} de {attempt.order.length}</span>
        </div>
        <div className={s.inline}>
          {paused && <Badge intent="warning">Pausado</Badge>}
          {drill && <Timer remainingMs={remaining} totalMs={attempt.durationMs} />}
          {drill && !paused && <Button size="sm" onClick={() => pauseAttempt(id)}>Pausar</Button>}
          <Button size="sm" variant="primary" onClick={() => setConfirm(true)}>Finalizar</Button>
          <Link to={`/quiz/${quiz.id}`} className={s.muted}>Sair</Link>
        </div>
      </header>
      <div className={s.focusBody}>
        {paused ? (
          <div className={s.paused}>
            <h2>Pausado</h2>
            <p className={s.muted}>O cronômetro está parado. Suas respostas estão salvas neste dispositivo.</p>
            <Button variant="primary" size="lg" onClick={() => resumeAttempt(id)}>Continuar</Button>
          </div>
        ) : (
          <>
            {practice && <Alert>O treino não conta para a sua prontidão.</Alert>}
            <Card>
              <p className={s.qtext}>{q.text}</p>
              <Options q={q} attempt={attempt} locked={practice && checked} onPick={pick} />
              {practice && checked && (
                <Alert intent={isCorrect(q, picked) ? 'positive' : 'danger'} title={isCorrect(q, picked) ? 'Correta.' : 'Incorreta.'}>
                  {q.explanation}
                </Alert>
              )}
              <div className={s.nav}>
                <Button disabled={attempt.index === 0} onClick={() => go(attempt.index - 1)}>Anterior</Button>
                <div className={s.inline}>
                  {drill && (
                    <Button variant="ghost" aria-pressed={!!attempt.marked[q.id]}
                      onClick={() => patchAttempt(id, (a) => ({ ...a, marked: { ...a.marked, [q.id]: !a.marked[q.id] } }))}>
                      {attempt.marked[q.id] ? 'Desmarcar' : 'Marcar para revisão'}
                    </Button>
                  )}
                  {practice && !checked && <Button variant="primary" disabled={!picked.length} onClick={check}>Conferir resposta</Button>}
                  {last
                    ? <Button variant="primary" onClick={() => setConfirm(true)}>Finalizar</Button>
                    : <Button variant={practice && !checked ? 'secondary' : 'primary'} onClick={() => go(attempt.index + 1)}>Próxima</Button>}
                </div>
              </div>
              {practice && <p className={s.shortcuts}><kbd>1</kbd>–<kbd>{q.options.length}</kbd> escolher · <kbd>Enter</kbd> conferir ou avançar · <kbd>←</kbd> <kbd>→</kbd> navegar</p>}
            </Card>
            <Card title="Questões"><Navigator quiz={quiz} attempt={attempt} onGo={go} /></Card>
          </>
        )}
      </div>
      {confirm && (
        <Modal title="Finalizar este simulado?" onClose={() => setConfirm(false)}
          footer={<><Button onClick={() => setConfirm(false)}>Continuar</Button><Button variant="primary" onClick={finish}>Finalizar simulado</Button></>}>
          <p>{unanswered ? `Você tem ${plural(unanswered, 'questão sem resposta', 'questões sem resposta')}. Elas contam como erradas.` : 'Você respondeu todas as questões.'}</p>
        </Modal>
      )}
    </div>
  );
}
