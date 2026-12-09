import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { Alert, Drawer } from '../components/ui';
import { Icon, type IconName } from '../components/Icon';
import { CatalogGate } from '../components/catalog';
import { useStorageOk } from '../lib/store';
import s from './shell.module.css';

interface Title { title: string; context?: string }
const TitleCtx = createContext<(t: Title) => void>(() => {});

/** Sets the Topbar title (and the browser tab title) for the current page. */
export function usePageTitle(title: string, context?: string) {
  const set = useContext(TitleCtx);
  useEffect(() => {
    set({ title, context });
    document.title = context ? `${title} · ${context}` : `${title} · Certevolve`;
  }, [set, title, context]);
}

const NAV = [
  { to: '/', label: 'Início', icon: 'home' as IconName, end: true },
  { to: '/history', label: 'Histórico', icon: 'clock' as IconName },
  { to: '/data', label: 'Meus dados', icon: 'database' as IconName },
];
const COLLAPSE_KEY = 'certevolve.sidebarCollapsed';

function NavItems({ collapsed, onPick }: Readonly<{ collapsed?: boolean; onPick?: () => void }>) {
  return (
    <nav className={s.nav} aria-label="Principal">
      {NAV.map((n) => (
        <NavLink key={n.to} to={n.to} end={n.end} onClick={onPick} aria-label={collapsed ? n.label : undefined}
          className={({ isActive }) => `${s.item} ${isActive ? s.active : ''}`}>
          <Icon name={n.icon} />
          {!collapsed && <span>{n.label}</span>}
        </NavLink>
      ))}
    </nav>
  );
}

const Logo = ({ collapsed }: Readonly<{ collapsed?: boolean }>) => (
  <NavLink to="/" className={s.logo} aria-label="Início do Certevolve">
    <span className={s.mark} aria-hidden="true">●</span>{!collapsed && <span>Certevolve</span>}
  </NavLink>
);

function readCollapsed() {
  try { return localStorage.getItem(COLLAPSE_KEY) === '1'; } catch { return false; }
}

export function AppShell({ children }: Readonly<{ children?: ReactNode }>) {
  const [t, setT] = useState<Title>({ title: 'Certevolve' });
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const [open, setOpen] = useState(false);
  const storageOk = useStorageOk();
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);

  const toggle = () => {
    const next = !collapsed;
    setCollapsed(next);
    try { localStorage.setItem(COLLAPSE_KEY, next ? '1' : '0'); } catch { /* ignore */ }
  };

  return (
    <TitleCtx.Provider value={setT}>
      <div className={s.root}>
        <aside className={`${s.sidebar} ${s.desktopOnly} ${collapsed ? s.collapsed : ''}`}>
          <Logo collapsed={collapsed} />
          <NavItems collapsed={collapsed} />
          <div className={s.spacer} />
          <button type="button" className={s.toggle} onClick={toggle} aria-pressed={collapsed}
            aria-label={collapsed ? 'Expandir barra lateral' : 'Recolher barra lateral'}>
            <Icon name="sidebar" />
            {!collapsed && <span>Recolher</span>}
          </button>
        </aside>
        {open && (
          <Drawer title="Menu" onClose={() => setOpen(false)}>
            <div className={s.drawerNav}><Logo /><NavItems onPick={() => setOpen(false)} /></div>
          </Drawer>
        )}
        <div className={s.main}>
          <header className={s.topbar}>
            <button type="button" className={s.menuBtn} aria-label="Abrir menu" onClick={() => setOpen(true)}>
              <Icon name="menu" size={22} />
            </button>
            <div className={s.titles}>
              <h1>{t.title}</h1>
              {t.context && <span className={s.context}>{t.context}</span>}
            </div>
          </header>
          <main className={s.content}>
            {!storageOk && (
              <div className={s.banners}>
                <Alert intent="warning" title="Não foi possível salvar seu progresso neste dispositivo.">
                  O navegador está bloqueando o armazenamento local. Você pode continuar, mas seus resultados serão perdidos ao fechar esta aba.
                </Alert>
              </div>
            )}
            <CatalogGate>{children ?? <Outlet />}</CatalogGate>
          </main>
        </div>
      </div>
    </TitleCtx.Provider>
  );
}
