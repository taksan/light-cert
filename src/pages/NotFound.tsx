import { EmptyState, Button } from '../components/ui';
import { usePageTitle } from '../layout/AppShell';

export function NotFound() {
  usePageTitle('Não encontrada');
  return <EmptyState title="Não encontramos essa página." text="O link pode estar antigo ou o simulado pode ter sido removido."
    action={<Button variant="primary" to="/">Ir para o início</Button>} />;
}
