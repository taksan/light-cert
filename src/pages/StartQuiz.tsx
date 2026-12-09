import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Alert, Button, Card, EmptyState } from '../components/ui';
import { Icon } from '../components/Icon';
import { usePageTitle } from '../layout/AppShell';
import { useCatalog } from '../components/catalog';
import { inProgressFor } from '../lib/progress';
import { discardAttempt, startAttempt, useAppState } from '../lib/store';
import type { Mode } from '../lib/types';
import s from './pages.module.css';

const MODES: { id: Mode; title: string; blurb: string; features: string[] }[] = [
  { id: 'practice', title: 'Treino', blurb: 'Ideal para aprender.', features: ['Sem cronômetro', 'Confira cada resposta e leia a explicação', 'Não conta para a sua prontidão'] },
  { id: 'drill', title: 'Prova', blurb: 'Ideal para simular a prova.', features: ['Cronometrada para o simulado inteiro', 'Sem feedback até você finalizar', 'Pause quando precisar de um intervalo'] },
];

export function StartQuiz() {
  const { quizById } = useCatalog();
  const { id = '' } = useParams();
  const quiz = quizById(id);
  const state = useAppState();
  const nav = useNavigate();
  const [mode, setMode] = useState<Mode>(state.lastMode);
  usePageTitle('Iniciar simulado', quiz?.title);
  if (!quiz) return <EmptyState title="Não encontramos esse simulado." text="Ele pode ter sido removido." action={<Button variant="primary" to="/">Ir para o início</Button>} />;
  const resumable = inProgressFor(state, quiz.id);

  const start = () => {
    if (resumable) discardAttempt(resumable.id);
    nav(`/attempt/${startAttempt(quiz, mode)}`);
  };

  return (
    <div className={s.stack}>
      {resumable && (
        <Alert intent="warning" title="Você tem um simulado em andamento."
          actions={<Button size="sm" to={`/attempt/${resumable.id}`}>Continuar</Button>}>
          Começar um novo descarta o atual.
        </Alert>
      )}
      <Card title="Como você quer fazer?">
        <fieldset className={s.modes}>
          <legend className="visually-hidden">Modo</legend>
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
          <Button variant="primary" size="lg" onClick={start}>Iniciar {mode === 'drill' ? 'prova' : 'treino'}</Button>
          <Button variant="ghost" to={`/quiz/${quiz.id}`}>Cancelar</Button>
        </div>
      </Card>
    </div>
  );
}
