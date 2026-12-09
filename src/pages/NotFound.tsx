import { EmptyState, Button } from '../components/ui';
import { usePageTitle } from '../layout/AppShell';

export function NotFound() {
  usePageTitle('Not found');
  return <EmptyState title="We can't find that page." text="The link may be old, or the quiz may have been removed."
    action={<Button variant="primary" to="/">Go to Home</Button>} />;
}
