import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Alert, Button, Card, EmptyState } from '../components/ui';
import { Icon } from '../components/Icon';
import { usePageTitle } from '../layout/AppShell';
import { quizById } from '../lib/quizzes';
import { inProgressFor } from '../lib/progress';
import { discardAttempt, startAttempt, useAppState } from '../lib/store';
import type { Mode } from '../lib/types';
import s from './pages.module.css';

const MODES: { id: Mode; title: string; blurb: string; features: string[] }[] = [
  { id: 'practice', title: 'Practice', blurb: 'Best for learning.', features: ['No timer', 'Check each answer and read the explanation', 'Does not count toward readiness'] },
  { id: 'drill', title: 'Drill', blurb: 'Best for exam simulation.', features: ['Timed for the whole quiz', 'No feedback until you submit', 'Pause when you need a break'] },
];

export function StartQuiz() {
  const { id = '' } = useParams();
  const quiz = quizById(id);
  const state = useAppState();
  const nav = useNavigate();
  const [mode, setMode] = useState<Mode>(state.lastMode);
  usePageTitle('Start quiz', quiz?.title);
  if (!quiz) return <EmptyState title="We can't find that quiz." text="It may have been removed." action={<Button variant="primary" to="/">Go to Home</Button>} />;
  const resumable = inProgressFor(state, quiz.id);

  const start = () => {
    if (resumable) discardAttempt(resumable.id);
    nav(`/attempt/${startAttempt(quiz, mode)}`);
  };

  return (
    <div className={s.stack}>
      {resumable && (
        <Alert intent="warning" title="You have a quiz in progress."
          actions={<Button size="sm" to={`/attempt/${resumable.id}`}>Resume</Button>}>
          Starting a new one discards it.
        </Alert>
      )}
      <Card title="How do you want to take it?">
        <fieldset className={s.modes}>
          <legend className="visually-hidden">Mode</legend>
          {MODES.map((m) => (
            <label className={s.mode} key={m.id}>
              <input type="radio" name="mode" value={m.id} checked={mode === m.id} onChange={() => setMode(m.id)} aria-describedby={`${m.id}-f`} />
              <span className={s.modeTitle}>{m.title}<span className={s.check}><Icon name="check" /></span></span>
              <span className={s.muted}>{m.blurb}</span>
              <ul className={s.features} id={`${m.id}-f`}>{m.features.map((f) => <li key={f}>{f}</li>)}</ul>
            </label>
          ))}
        </fieldset>
        <div className={s.inline}>
          <Button variant="primary" size="lg" onClick={start}>Start {mode === 'drill' ? 'drill' : 'practice'}</Button>
          <Button variant="ghost" to={`/quiz/${quiz.id}`}>Cancel</Button>
        </div>
      </Card>
    </div>
  );
}
