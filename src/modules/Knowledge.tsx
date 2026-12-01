import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { FileText, ListTodo, Target } from 'lucide-react';
import { db } from '../db';
import { Button, Card, EmptyState, PageHeader, SearchBox } from '../ui';

type Hit = { id: string; kind: string; title: string; detail: string; to: string; icon: typeof FileText };

export default function Knowledge() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const pages = useLiveQuery(() => db.pages.filter((p) => p.deletedAt === null).toArray(), [], []);
  const tasks = useLiveQuery(() => db.tasks.filter((t) => t.deletedAt === null).toArray(), [], []);
  const projects = useLiveQuery(() => db.projects.filter((p) => p.deletedAt === null).toArray(), [], []);
  const goals = useLiveQuery(() => db.goals.filter((g) => g.deletedAt === null).toArray(), [], []);

  const hits = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [] as Hit[];
    const out: Hit[] = [];
    for (const p of pages ?? []) {
      const hay = `${p.title} ${p.description ?? ''}`.toLowerCase();
      if (hay.includes(q)) out.push({ id: p.id, kind: 'Página', title: p.title || 'Sem título', detail: p.description ?? 'Documento', to: `/pages/${p.id}`, icon: FileText });
    }
    for (const t of tasks ?? []) {
      if (`${t.title} ${t.description}`.toLowerCase().includes(q)) out.push({ id: t.id, kind: 'Tarefa', title: t.title, detail: t.status, to: '/tasks', icon: ListTodo });
    }
    for (const p of projects ?? []) {
      if (`${p.name} ${p.description}`.toLowerCase().includes(q)) out.push({ id: p.id, kind: 'Projeto', title: p.name, detail: p.status, to: '/projects', icon: Target });
    }
    for (const g of goals ?? []) {
      if (`${g.title} ${g.description}`.toLowerCase().includes(q)) out.push({ id: g.id, kind: 'Meta', title: g.title, detail: g.status, to: '/goals', icon: Target });
    }
    return out.slice(0, 40);
  }, [query, pages, tasks, projects, goals]);

  return (
    <div>
      <PageHeader eyebrow="Organizar" title="Conhecimento" subtitle="Busca local por páginas, tarefas, projetos e metas. Tudo fica no seu dispositivo." dataTour="knowledge" />
      <div style={{ marginBottom: 14 }}><Card className="card-pad">
        <SearchBox value={query} onChange={setQuery} placeholder="Buscar em todo o workspace…" autoFocus />
        <div className="tiny" style={{ marginTop: 8 }}>Dica: Ctrl/Cmd+K abre a busca rápida de qualquer tela.</div>
      </Card></div>

      {!query.trim() ? (
        <Card><EmptyState icon="search" title="Busque pelo que importa" description="Digite um termo para encontrar páginas, tarefas, projetos e metas." /></Card>
      ) : hits.length === 0 ? (
        <Card><EmptyState icon="search" title="Nada encontrado" description={`Nenhum resultado para "${query}". Tente outro termo.`} /></Card>
      ) : (
        <Card>
          <div className="section-header" style={{ padding: '14px 16px 0' }}><h2>Resultados</h2><span>{hits.length}</span></div>
          {hits.map((h) => {
            const Icon = h.icon;
            return (
              <button key={`${h.kind}-${h.id}`} className="result-row" style={{ width: '100%', background: 'transparent', border: 0, borderTop: '1px solid var(--border-1)', textAlign: 'left', cursor: 'pointer' }} onClick={() => navigate(h.to)}>
                <div className="result-icon"><Icon size={15} /></div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <h3>{h.title}</h3>
                  <p>{h.kind} · {h.detail}</p>
                </div>
                <Button variant="ghost" size="sm">Abrir</Button>
              </button>
            );
          })}
        </Card>
      )}
    </div>
  );
}
