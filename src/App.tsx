import { useEffect, useState } from 'react';
import { HashRouter, NavLink, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  BookOpen, Boxes, BrainCircuit, CalendarDays, CheckCircle2, ChevronRight, Command, FileText,
  Goal, GraduationCap, LayoutDashboard, ListTodo, Menu, Plus, Search, Settings, Sparkles, Target,
  Wallet, X, Zap,
} from 'lucide-react';
import { cx, dateKey } from './core';
import { db } from './db';
import { ensureSeed } from './seed';
import { ensureWeeklyReport } from './lib/intelligence';
import { getSetting, recordUsage } from './repo';
import { useUi } from './store';
import { DynIcon, IconButton } from './ui';
import Dashboard from './modules/Dashboard';
import Pages from './modules/Pages';
import PageEditor from './modules/PageEditor';
import Databases from './modules/Databases';
import Tasks from './modules/Tasks';
import Projects from './modules/Projects';
import Goals from './modules/Goals';
import Habits from './modules/Habits';
import CalendarPage from './modules/CalendarPage';
import Finance from './modules/Finance';
import Studies from './modules/Studies';
import Knowledge from './modules/Knowledge';
import Intelligence from './modules/Intelligence';
import AiPage from './modules/AiPage';
import SettingsPage from './modules/SettingsPage';

const nav = [
  { group: 'Visão geral', items: [{ to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true }] },
  {
    group: 'Organizar',
    items: [
      { to: '/pages', label: 'Páginas', icon: FileText },
      { to: '/databases', label: 'Databases', icon: Boxes },
      { to: '/knowledge', label: 'Conhecimento', icon: BookOpen },
    ],
  },
  {
    group: 'Executar',
    items: [
      { to: '/tasks', label: 'Tarefas', icon: ListTodo, badge: 'tasks' as const },
      { to: '/projects', label: 'Projetos', icon: Target },
      { to: '/goals', label: 'Metas', icon: Goal },
      { to: '/habits', label: 'Hábitos', icon: CheckCircle2, badge: 'habits' as const },
      { to: '/calendar', label: 'Calendário', icon: CalendarDays },
    ],
  },
  {
    group: 'Vida',
    items: [
      { to: '/finance', label: 'Finanças', icon: Wallet },
      { to: '/studies', label: 'Estudos', icon: GraduationCap },
    ],
  },
  {
    group: 'Sistema',
    items: [
      { to: '/intelligence', label: 'Inteligência', icon: BrainCircuit },
      { to: '/ai', label: 'Assistente IA', icon: Sparkles },
      { to: '/settings', label: 'Configurações', icon: Settings },
    ],
  },
];

const routeTitles: Record<string, string> = {
  '': 'Dashboard', pages: 'Páginas', databases: 'Databases', tasks: 'Tarefas', projects: 'Projetos',
  goals: 'Metas', habits: 'Hábitos', calendar: 'Calendário', finance: 'Finanças', studies: 'Estudos',
  knowledge: 'Conhecimento', intelligence: 'Inteligência', ai: 'Assistente IA', settings: 'Configurações',
};

function Splash({ error }: { error?: string }) {
  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24 }}>
      <div style={{ textAlign: 'center', maxWidth: 440 }}>
        <div style={{ width: 46, height: 46, borderRadius: 13, background: 'linear-gradient(145deg,#8b7cf6,#5b4bd6)', display: 'grid', placeItems: 'center', margin: '0 auto 16px', color: '#fff' }}>
          <Zap size={22} />
        </div>
        <h1 style={{ fontSize: 20, fontWeight: 600, letterSpacing: '-0.02em' }}>Personal OS</h1>
        <p style={{ color: 'var(--text-2)', fontSize: 13, marginTop: 6 }}>
          {error ?? 'Preparando seu workspace local…'}
        </p>
        {error && <p style={{ color: 'var(--text-3)', fontSize: 12, marginTop: 12 }}>Se estiver em navegação privada, o IndexedDB pode estar bloqueado.</p>}
      </div>
    </div>
  );
}

function Palette() {
  const open = useUi((s) => s.paletteOpen);
  const setOpen = useUi((s) => s.setPalette);
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const pages = useLiveQuery(() => db.pages.filter((p) => p.deletedAt === null).toArray(), [], []);

  const staticCmds = [
    ...nav.flatMap((g) => g.items.map((i) => ({ label: i.label, hint: g.group, to: i.to }))),
    { label: 'Nova tarefa', hint: 'Ação', to: '/tasks?new=1' },
    { label: 'Novo evento', hint: 'Ação', to: '/calendar?new=1' },
    { label: 'Exportar backup', hint: 'Ação', to: '/settings?tab=data' },
  ];
  const results = query.trim()
    ? [
        ...staticCmds.filter((c) => c.label.toLowerCase().includes(query.toLowerCase())).map((c) => ({ ...c, icon: 'sparkles' })),
        ...(pages ?? []).filter((p) => p.title.toLowerCase().includes(query.toLowerCase())).map((p) => ({ label: p.title, hint: 'Página', to: `/pages/${p.id}`, icon: p.icon ?? 'file-text' })),
      ].slice(0, 12)
    : staticCmds.slice(0, 10).map((c) => ({ ...c, icon: 'sparkles' }));

  useEffect(() => {
    if (open) { setQuery(''); setIndex(0); }
  }, [open]);

  if (!open) return null;

  const go = (to: string) => {
    setOpen(false);
    navigate(to);
  };

  return (
    <div className="palette-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
      <div className="palette" role="dialog" aria-modal="true" aria-label="Command palette">
        <div className="palette-input">
          <Search size={17} />
          <input
            autoFocus
            value={query}
            placeholder="Buscar páginas ou ir para…"
            onChange={(e) => { setQuery(e.target.value); setIndex(0); }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setOpen(false);
              if (e.key === 'ArrowDown') { e.preventDefault(); setIndex((i) => Math.min(i + 1, results.length - 1)); }
              if (e.key === 'ArrowUp') { e.preventDefault(); setIndex((i) => Math.max(i - 1, 0)); }
              if (e.key === 'Enter' && results[index]) go(results[index].to);
            }}
          />
          <span className="kbd" style={{ fontSize: 10, color: 'var(--text-3)', border: '1px solid var(--border-1)', borderRadius: 4, padding: '1px 5px' }}>esc</span>
        </div>
        <div className="palette-list">
          {results.length === 0 && <div className="palette-empty">Nada encontrado. Tente outro termo.</div>}
          {results.map((r, i) => (
            <button key={`${r.to}-${r.label}`} className={cx('palette-item', i === index && 'active')} onMouseEnter={() => setIndex(i)} onClick={() => go(r.to)}>
              <DynIcon name={r.icon} size={16} />
              <span>{r.label}</span>
              <span style={{ marginLeft: 'auto', fontSize: 11, color: 'var(--text-3)' }}>{r.hint}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function Shell() {
  const location = useLocation();
  const navigate = useNavigate();
  const { sidebarOpen, setSidebar, toast, clearToast } = useUi();
  const [ready, setReady] = useState(false);
  const [bootError, setBootError] = useState<string>();
  const [observer, setObserver] = useState(true);
  const workspace = useLiveQuery(() => db.workspaces.toCollection().first(), []);
  const openTasks = useLiveQuery(() => db.tasks.filter((t) => t.deletedAt === null && !['done', 'cancelled'].includes(t.status)).count(), [], 0);
  const habits = useLiveQuery(() => db.habits.filter((h) => h.deletedAt === null && h.archivedAt === null).count(), [], 0);
  const today = dateKey();
  const habitsDone = useLiveQuery(() => db.habitEntries.where('dateKey').equals(today).count(), [today], 0);

  useEffect(() => {
    let cancelled = false;
    ensureSeed()
      .then(() => ensureWeeklyReport())
      .then(() => { if (!cancelled) setReady(true); })
      .catch((err: unknown) => { if (!cancelled) setBootError(err instanceof Error ? err.message : 'Falha ao abrir o banco local.'); });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    getSetting<boolean>('observerEnabled', true).then(setObserver).catch(() => undefined);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        useUi.getState().setPalette(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!ready || !observer) return;
    const timer = window.setTimeout(() => {
      recordUsage('module.open', location.pathname).catch(() => undefined);
    }, 900);
    return () => window.clearTimeout(timer);
  }, [location.pathname, ready, observer]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(clearToast, 3600);
    return () => window.clearTimeout(timer);
  }, [toast, clearToast]);

  useEffect(() => { setSidebar(false); }, [location.pathname, setSidebar]);

  if (!ready && !bootError) return <Splash />;
  if (bootError) return <Splash error={bootError} />;

  const segments = location.pathname.split('/').filter(Boolean);
  const current = segments[0] ?? '';
  const title = routeTitles[current] ?? 'Personal OS';

  return (
    <div className="app-shell">
      {sidebarOpen && <div className="sidebar-backdrop" onClick={() => setSidebar(false)} />}
      <aside className={cx('sidebar', sidebarOpen && 'open')} aria-label="Navegação principal">
        <div className="brand">
          <div className="brand-mark"><Zap size={18} /></div>
          <div>
            <span className="brand-name">{workspace?.name ?? 'Personal OS'}</span>
            <span className="brand-sub">local-first</span>
          </div>
          <IconButton label="Fechar menu" className="menu-toggle" onClick={() => setSidebar(false)} style={{ marginLeft: 'auto', display: 'none' }}><X size={17} /></IconButton>
        </div>
        <div className="sidebar-scroll">
          {nav.map((group) => (
            <div className="nav-group" key={group.group}>
              <div className="nav-label">{group.group}</div>
              {group.items.map((item) => {
                const badge = 'badge' in item ? item.badge : null;
                const count = badge === 'tasks' ? openTasks : badge === 'habits' ? Math.max(0, habits - habitsDone) : null;
                const Icon = item.icon;
                return (
                  <NavLink key={item.to} to={item.to} end={'end' in item ? item.end : false} className={({ isActive }) => cx('nav-item', isActive && 'active')}>
                    <Icon size={16} />
                    <span>{item.label}</span>
                    {count !== null && count > 0 && <span className="nav-count">{count}</span>}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </div>
        <div className="sidebar-foot">
          <button className="nav-item" style={{ width: '100%', background: 'transparent' }} onClick={() => useUi.getState().setPalette(true)}>
            <Command size={16} /><span>Busca rápida</span><span className="nav-count">⌘K</span>
          </button>
          <div className="user-row">
            <div className="user-avatar">EU</div>
            <div className="user-meta"><strong>Workspace pessoal</strong><span>Dados neste dispositivo</span></div>
          </div>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <IconButton label="Abrir menu" className="menu-toggle" onClick={() => setSidebar(true)}><Menu size={18} /></IconButton>
          <div className="crumbs">
            <span>Personal OS</span><ChevronRight size={13} /><strong>{title}</strong>
          </div>
          <div className="top-actions">
            <button className="search-box" onClick={() => useUi.getState().setPalette(true)} style={{ cursor: 'pointer', textAlign: 'left' }}>
              <Search size={15} /><span style={{ fontSize: 12.5 }}>Buscar…</span>
              <span style={{ marginLeft: 'auto', fontSize: 10, color: 'var(--text-3)' }}>⌘K</span>
            </button>
            <button className="btn btn-primary btn-sm" onClick={() => navigate('/tasks?new=1')}><Plus size={14} />Nova tarefa</button>
          </div>
        </header>
        <main className="content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/pages" element={<Pages />} />
            <Route path="/pages/:pageId" element={<PageEditor />} />
            <Route path="/databases" element={<Databases />} />
            <Route path="/tasks" element={<Tasks />} />
            <Route path="/projects" element={<Projects />} />
            <Route path="/goals" element={<Goals />} />
            <Route path="/habits" element={<Habits />} />
            <Route path="/calendar" element={<CalendarPage />} />
            <Route path="/finance" element={<Finance />} />
            <Route path="/studies" element={<Studies />} />
            <Route path="/knowledge" element={<Knowledge />} />
            <Route path="/intelligence" element={<Intelligence />} />
            <Route path="/ai" element={<AiPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>

      <Palette />
      {toast && (
        <div className={cx('toast', toast.tone)} role="status">
          <DynIcon name={toast.tone === 'error' ? 'x' : 'check'} size={15} />
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <HashRouter>
      <Shell />
    </HashRouter>
  );
}
