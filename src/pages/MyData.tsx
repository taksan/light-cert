import { useState, type ChangeEvent } from 'react';
import { Badge, Button, Card } from '../components/ui';
import { usePageTitle } from '../layout/AppShell';
import { exportData, importData } from '../lib/store';
import { plural } from '../lib/format';
import s from './pages.module.css';

interface Result { name: string; ok: boolean; text: string }

export function MyData() {
  usePageTitle('Meus dados');
  const [results, setResults] = useState<Result[]>([]);
  const [exportError, setExportError] = useState(false);

  const download = () => {
    try {
      const url = URL.createObjectURL(new Blob([exportData()], { type: 'application/json' }));
      const a = Object.assign(document.createElement('a'), { href: url, download: `certevolve-${new Date().toISOString().slice(0, 10)}.json` });
      a.click();
      URL.revokeObjectURL(url);
      setExportError(false);
    } catch {
      setExportError(true);
    }
  };

  const onFiles = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = [...(e.target.files ?? [])];
    const out: Result[] = [];
    for (const f of files) {
      const r = importData(await f.text());
      out.push(r.ok ? { name: f.name, ok: true, text: plural(r.attempts, 'tentativa importada', 'tentativas importadas') } : { name: f.name, ok: false, text: r.error });
    }
    setResults(out);
    e.target.value = '';
  };

  return (
    <div className={s.stack}>
      <Card title="Exportar" subtitle="Baixe suas tentativas, respostas, questões marcadas e certificações adicionadas em um único arquivo JSON."
        footer={<Button variant="primary" onClick={download}>Baixar meus dados</Button>}>
        {exportError && <p role="alert" className={s.muted}>Não foi possível exportar seus dados. Tente de novo.</p>}
      </Card>
      <Card title="Importar" subtitle="Adicione dados de uma exportação do Certevolve. As tentativas que já estão neste dispositivo são mantidas.">
        <div>
          <label htmlFor="import" className={s.muted}>Arquivos de exportação</label>
          <div><input id="import" type="file" accept="application/json,.json" multiple onChange={onFiles} /></div>
        </div>
        {results.length > 0 && (
          <ul className={s.list} aria-live="polite">
            {results.map((r) => (
              <li className={s.row} key={r.name}><span>{r.name}</span><Badge intent={r.ok ? 'positive' : 'danger'}>{r.ok ? '✓' : '✕'} {r.text}</Badge></li>
            ))}
          </ul>
        )}
      </Card>
      <p className={s.hint}>Tudo fica salvo apenas neste navegador. Limpar os dados do site apaga tudo, então exporte antes.</p>
    </div>
  );
}
