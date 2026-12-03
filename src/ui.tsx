import { useEffect, useId, useRef, type ReactNode, type InputHTMLAttributes, type TextareaHTMLAttributes, type SelectHTMLAttributes, type ButtonHTMLAttributes } from 'react';
import { createPortal } from 'react-dom';
import {
  Activity, Archive, ArrowRight, BookOpen, Briefcase, CalendarDays, Check, ChevronDown, Circle,
  CircleDot, Droplets, Dumbbell, FileText, Flame, Folder, Goal, GraduationCap, Heart, Home,
  Inbox, Layers, Lightbulb, ListTodo, Menu, Moon, MoreHorizontal, Orbit, Pencil, Pin, Plus,
  Search, Settings, Sparkles, Target, TrendingUp, Wallet, X, Zap,
} from 'lucide-react';
import { cx } from './core';

export const iconMap = {
  activity: Activity, archive: Archive, 'book-open': BookOpen, briefcase: Briefcase,
  calendar: CalendarDays, 'calendar-days': CalendarDays, check: Check, circle: Circle,
  droplets: Droplets, dumbbell: Dumbbell, 'file-text': FileText, flame: Flame, folder: Folder,
  goal: Goal, 'graduation-cap': GraduationCap, heart: Heart, home: Home, inbox: Inbox,
  layers: Layers, lightbulb: Lightbulb, 'list-todo': ListTodo, menu: Menu, moon: Moon,
  orbit: Orbit, pencil: Pencil, pin: Pin, plus: Plus, search: Search, settings: Settings,
  sparkles: Sparkles, target: Target, 'trending-up': TrendingUp, wallet: Wallet, x: X, zap: Zap,
} as const;

export type IconName = keyof typeof iconMap;

export function DynIcon({ name, size = 18, className }: { name: string | null; size?: number; className?: string }) {
  const Cmp = iconMap[(name ?? 'circle') as IconName] ?? CircleDot;
  return <Cmp size={size} className={className} aria-hidden />;
}

export function Button({
  variant = 'secondary', size = 'md', icon, children, className, ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md';
  icon?: ReactNode;
}) {
  return (
    <button className={cx('btn', `btn-${variant}`, `btn-${size}`, className)} {...rest}>
      {icon}
      {children}
    </button>
  );
}

export function IconButton({ label, children, className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button className={cx('icon-btn', className)} aria-label={label} title={label} {...rest}>
      {children}
    </button>
  );
}

export function Card({ children, className, as: Tag = 'div' }: { children: ReactNode; className?: string; as?: 'div' | 'section' | 'article' }) {
  return <Tag className={cx('card', className)}>{children}</Tag>;
}

export function PageHeader({ eyebrow, title, subtitle, actions, dataTour }: { eyebrow?: string; title: string; subtitle?: string; actions?: ReactNode; dataTour?: string }) {
  return (
    <header className="page-header" data-tour={dataTour}>
      <div>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h1>{title}</h1>
        {subtitle && <p className="page-subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </header>
  );
}

export function SectionHeader({ title, hint, action }: { title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="section-header">
      <div>
        <h2>{title}</h2>
        {hint && <span>{hint}</span>}
      </div>
      {action}
    </div>
  );
}

export function Field({ label, hint, error, htmlFor, children }: { label: string; hint?: string; error?: string; htmlFor?: string; children: ReactNode }) {
  return (
    <label className="field" htmlFor={htmlFor}>
      <span className="field-label">{label}</span>
      {children}
      {error ? <span className="field-error">{error}</span> : hint ? <span className="field-hint">{hint}</span> : null}
    </label>
  );
}

export function Input({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cx('input', className)} {...rest} />;
}

export function Textarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cx('input textarea', className)} {...rest} />;
}

export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className="select-wrap">
      <select className={cx('input select', className)} {...rest}>{children}</select>
      <ChevronDown size={14} aria-hidden />
    </span>
  );
}

export function SearchBox({ value, onChange, placeholder = 'Buscar…', autoFocus }: { value: string; onChange: (v: string) => void; placeholder?: string; autoFocus?: boolean }) {
  return (
    <div className="search-box">
      <Search size={15} aria-hidden />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} autoFocus={autoFocus} aria-label={placeholder} />
    </div>
  );
}

export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'violet' | 'green' | 'amber' | 'red' | 'blue' }) {
  return <span className={cx('badge', `badge-${tone}`)}>{children}</span>;
}

export function Progress({ value, tone = 'violet', label }: { value: number; tone?: 'violet' | 'green' | 'amber'; label?: string }) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div className={cx('progress', `progress-${tone}`)} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(clamped)} aria-label={label ?? 'Progresso'}>
      <span style={{ width: `${clamped}%` }} />
    </div>
  );
}

export function EmptyState({ icon = 'sparkles', title, description, action }: { icon?: string; title: string; description: string; action?: ReactNode }) {
  return (
    <div className="empty-state">
      <div className="empty-icon"><DynIcon name={icon} size={22} /></div>
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}

export function Modal({ open, onClose, title, description, children, footer, wide }: {
  open: boolean; onClose: () => void; title: string; description?: string;
  children: ReactNode; footer?: ReactNode; wide?: boolean;
}) {
  const titleId = useId();
  const ref = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  const restoreFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => { onCloseRef.current = onClose; }, [onClose]);

  useEffect(() => {
    if (!open) return;
    restoreFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onCloseRef.current(); };
    document.addEventListener('keydown', onKey);

    // Focus only when the dialog opens. Re-running this on every parent render
    // steals focus from number/date fields while the user is typing.
    const frame = window.requestAnimationFrame(() => {
      const active = document.activeElement;
      if (ref.current && active instanceof HTMLElement && ref.current.contains(active)) return;
      const first = ref.current?.querySelector<HTMLElement>(
        'input:not([type="hidden"]):not([disabled]), textarea:not([disabled]), select:not([disabled]), button:not([disabled])',
      );
      first?.focus();
    });

    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener('keydown', onKey);
      restoreFocusRef.current?.focus?.();
    };
  }, [open]);

  if (!open) return null;
  return createPortal(
    <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={cx('modal', wide && 'modal-wide')} role="dialog" aria-modal="true" aria-labelledby={titleId} ref={ref}>
        <div className="modal-head">
          <div>
            <h2 id={titleId}>{title}</h2>
            {description && <p>{description}</p>}
          </div>
          <IconButton label="Fechar" onClick={onClose}><X size={18} /></IconButton>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: string; count?: number }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="tabs" role="tablist">
      {tabs.map((tab) => (
        <button key={tab.id} role="tab" aria-selected={value === tab.id} className={cx('tab', value === tab.id && 'active')} onClick={() => onChange(tab.id)}>
          {tab.label}
          {typeof tab.count === 'number' && <span className="tab-count">{tab.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function StatCard({ label, value, hint, icon, tone = 'violet' }: { label: string; value: string; hint?: string; icon: string; tone?: 'violet' | 'green' | 'amber' | 'blue' }) {
  return (
    <div className={cx('stat-card', `stat-${tone}`)}>
      <div className="stat-top">
        <span className="stat-label">{label}</span>
        <span className="stat-icon"><DynIcon name={icon} size={16} /></span>
      </div>
      <strong className="stat-value">{value}</strong>
      {hint && <span className="stat-hint">{hint}</span>}
    </div>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} className={cx('toggle', checked && 'on')} onClick={() => onChange(!checked)}>
      <span />
    </button>
  );
}

export function Separator() {
  return <div className="separator" />;
}

export function MoreButton({ label, onClick }: { label: string; onClick: () => void }) {
  return <IconButton label={label} onClick={onClick}><MoreHorizontal size={16} /></IconButton>;
}

export function ArrowCta({ children, onClick }: { children: ReactNode; onClick?: () => void }) {
  return (
    <button className="arrow-cta" onClick={onClick}>
      {children}<ArrowRight size={15} aria-hidden />
    </button>
  );
}
