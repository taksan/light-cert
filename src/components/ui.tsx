import { useEffect, useId, useRef, type ReactNode, type ButtonHTMLAttributes } from 'react';
import { Link } from 'react-router-dom';
import { formatDuration } from '../lib/format';
import s from './ui.module.css';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';
type ButtonProps = Readonly<ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size; to?: string }>;

export function Button({ variant = 'secondary', size = 'md', to, className, children, ...rest }: ButtonProps) {
  const cls = [s.btn, s[variant], s[size], className].filter(Boolean).join(' ');
  if (to) return <Link to={to} className={cls}>{children}</Link>;
  return <button type="button" className={cls} {...rest}>{children}</button>;
}

type Intent = 'default' | 'primary' | 'positive' | 'warning' | 'danger' | 'info';
export function Badge({ intent = 'default', children }: Readonly<{ intent?: Intent; children: ReactNode }>) {
  const cls = intent === 'default' ? s.badge : `${s.badge} ${s[`b-${intent}`]}`;
  return <span className={cls}>{children}</span>;
}

type AlertIntent = 'info' | 'positive' | 'warning' | 'danger';
interface AlertProps { intent?: AlertIntent; title?: string; actions?: ReactNode; children?: ReactNode }
export function Alert({ intent = 'info', title, actions, children }: Readonly<AlertProps>) {
  const cls = intent === 'info' ? s.alert : `${s.alert} ${s[`a-${intent}`]}`;
  const body = (
    <>
      <div className={s.alertBody}>
        {title && <strong className={s.alertTitle}>{title}</strong>}
        {children && <span>{children}</span>}
      </div>
      {actions && <div className={s.alertActions}>{actions}</div>}
    </>
  );
  return intent === 'danger' || intent === 'warning'
    ? <div role="alert" className={cls}>{body}</div>
    : <output className={cls}>{body}</output>;
}

interface CardProps { title?: string; subtitle?: string; footer?: ReactNode; interactive?: boolean; children?: ReactNode }
export function Card({ title, subtitle, footer, interactive, children }: Readonly<CardProps>) {
  return (
    <section className={`${s.card} ${interactive ? s.interactive : ''}`}>
      {(title || subtitle) && (
        <header className={s.cardHead}>
          {title && <h2>{title}</h2>}
          {subtitle && <p className={s.cardSub}>{subtitle}</p>}
        </header>
      )}
      {children}
      {footer && <footer className={s.cardFoot}>{footer}</footer>}
    </section>
  );
}

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])';

function useDialog(onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    const el = ref.current;
    el?.querySelector<HTMLElement>(FOCUSABLE)?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); onClose(); return; }
      if (e.key !== 'Tab' || !el) return;
      const items = [...el.querySelectorAll<HTMLElement>(FOCUSABLE)];
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); prev?.focus(); };
  }, [onClose]);
  return ref;
}

interface ModalProps { title: string; onClose: () => void; footer?: ReactNode; children?: ReactNode }
export function Modal({ title, onClose, footer, children }: Readonly<ModalProps>) {
  const id = useId();
  const ref = useDialog(onClose);
  return (
    <div className={s.scrim} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} className={s.modal} role="dialog" aria-modal="true" aria-labelledby={id}>
        <h2 id={id}>{title}</h2>
        {children}
        {footer && <div className={s.modalFoot}>{footer}</div>}
      </div>
    </div>
  );
}

export function Drawer({ title, onClose, children }: Readonly<{ title: string; onClose: () => void; children?: ReactNode }>) {
  const id = useId();
  const ref = useDialog(onClose);
  return (
    <div className={`${s.scrim} ${s.drawerScrim}`} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} className={s.drawer} role="dialog" aria-modal="true" aria-labelledby={id}>
        <h2 id={id} className="visually-hidden">{title}</h2>
        {children}
      </div>
    </div>
  );
}

export function Skeleton({ height = 16, width = '100%' }: Readonly<{ height?: number; width?: string }>) {
  return <div className={s.skeleton} style={{ height, width }} aria-hidden="true" />;
}

export function EmptyState({ title, text, action }: Readonly<{ title: string; text: string; action?: ReactNode }>) {
  return <div className={s.empty}><h2>{title}</h2><p>{text}</p>{action}</div>;
}

export function Timer({ remainingMs, totalMs }: Readonly<{ remainingMs: number; totalMs: number }>) {
  let tone = '';
  if (remainingMs <= 60_000) tone = s['t-critical'];
  else if (remainingMs <= totalMs * 0.2) tone = s['t-low'];
  return <span role="timer" aria-label="Tempo restante" className={`${s.timer} ${tone}`}>{formatDuration(remainingMs)}</span>;
}

export function DomainBars({ rows }: Readonly<{ rows: { domain: string; correct: number; total: number }[] }>) {
  return (
    <div className={s.bars}>
      {rows.map((r) => {
        const pct = r.total ? Math.round((r.correct / r.total) * 100) : 0;
        const tone = pct >= 70 ? s.good : pct < 40 ? s.bad : '';
        return (
          <div className={s.bar} key={r.domain}>
            <div className={s.barHead}><span>{r.domain}</span><span>{r.correct}/{r.total} · {pct}%</span></div>
            <div className={s.track} role="img" aria-label={`${r.domain}: ${pct}%`}>
              <div className={`${s.fill} ${tone}`} style={{ width: `${pct}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function Sparkline({ values }: Readonly<{ values: number[] }>) {
  if (values.length < 2) return null;
  const w = 80, h = 24;
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * w},${h - 2 - (v / 100) * (h - 4)}`).join(' ');
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`Tendência: ${values.join('%, ')}%`}>
      <polyline points={pts} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}
