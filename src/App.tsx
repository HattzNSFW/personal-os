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
import { getSetting, recordUsage, setSetting } from './repo';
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

const tourSteps = [
  { to: '/', title: 'Dashboard', body: 'Seu ponto de partida: visão do dia, captura rápida, métricas e atalhos para o que importa.' },
  { to: '/pages', title: 'Páginas', body: 'Crie páginas e notas com blocos. Ideal para documentação pessoal, ideias e rotinas.' },
  { to: '/databases', title: 'Databases', body: 'Organize informações em tabelas simples com propriedades e registros.' },
  { to: '/tasks', title: 'Tarefas', body: 'Capture, priorize e acompanhe tarefas por status, prazo, projeto e área.' },
  { to: '/projects', title: 'Projetos', body: 'Agrupe tarefas e acompanhe progresso de iniciativas maiores.' },
  { to: '/goals', title: 'Metas', body: 'Defina objetivos, prazos e acompanhe evolução ao longo do tempo.' },
  { to: '/habits', title: 'Hábitos', body: 'Registre check-ins diários/semanais e construa consistência.' },
  { to: '/calendar', title: 'Calendário', body: 'Veja eventos e prazos em uma grade mensal para planejar sua semana.' },
  { to: '/finance', title: 'Finanças', body: 'Registre contas, categorias e lançamentos. Os valores começam zerados para você preencher.' },
  { to: '/studies', title: 'Estudos', body: 'Cadastre matérias, metas de minutos e sessões de estudo.' },
  { to: '/knowledge', title: 'Conhecimento', body: 'Busque rapidamente em páginas, tarefas, projetos e metas.' },
  { to: '/intelligence', title: 'Inteligência', body: 'Relatórios semanais locais, achados e recomendações com base no seu uso.' },
  { to: '/ai', title: 'Assistente IA', body: 'Modo local por padrão. Se quiser IA externa, configure um proxy seguro nas Configurações.' },
  { to: '/settings', title: 'Configurações', body: 'Backup/import, reset local, observador, relatórios e integração IA. Seus dados ficam neste dispositivo.' },
];

function Tour() {
  const open = useUi((s) => s.tourOpen);
  const close = useUi((s) => s.closeTour);
  const navigate = useNavigate();
  const [step, setStep] = useState(0);

  useEffect(() => { if (open) setStep(0); }, [open]);
  useEffect(() => {
    if (!open) return;
    const s = tourSteps[step];
    if (s) navigate(s.to);
  }, [open, step, navigate]);

  if (!open) return null;
  const current = tourSteps[step];
  const last = step === tourSteps.length - 1;

  async function finish() {
    await setSetting('tourCompleted', true).catch(() => undefined);
    close();
  }

  return (
    <div className="tour-backdrop" role="dialog" aria-modal="true" aria-label="Tour do Personal OS">
      <div className="tour-card card">
        <div className="tour-progress"><span style={{ width: `${((step + 1) / tourSteps.length) * 100}%` }} /></div>
        <div className="eyebrow">Tour guiado</div>
        <h2 className="tour-title">{current?.title}</h2>
        <p className="tour-body">{current?.body}</p>
        <div className="tour-meta">Área {step + 1} de {tourSteps.length}</div>
        <div className="tour-actions">
          <button className="btn btn-ghost btn-sm" onClick={() => void finish()}>Pular tour</button>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-secondary btn-sm" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>Anterior</button>
            {last ? (
              <button className="btn btn-primary btn-sm" onClick={() => void finish()}>Concluir</button>
            ) : (
              <button className="btn btn-primary btn-sm" onClick={() => setStep((s) => Math.min(tourSteps.length - 1, s + 1))}>Próximo</button>
            )}
          </div>
        </div>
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
      .then(async () => {
        if (cancelled) return;
        setReady(true);
        const done = await getSetting<boolean>('tourCompleted', false).catch(() => false);
        if (!done && !cancelled) window.setTimeout(() => useUi.getState().openTour(), 350);
      })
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
      <Tour />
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
