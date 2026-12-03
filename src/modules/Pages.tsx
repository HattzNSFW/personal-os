import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Pin, Plus, Search, Star } from 'lucide-react';
import { formatDate, dateKey } from '../core';
import { db, type Page, type PageKind } from '../db';
import { createEntity, updateEntity } from '../repo';
import { useUi } from '../store';
import {
  Badge, Button, Card, EmptyState, Field, IconButton, Input, Modal, PageHeader, SearchBox, Select, DynIcon,
} from '../ui';

const kindLabel: Record<PageKind, string> = { doc: 'Documento', note: 'Nota', dashboard: 'Dashboard' };

export default function Pages() {
  const navigate = useNavigate();
  const notify = useUi((s) => s.notify);
  const [query, setQuery] = useState('');
  const [areaFilter, setAreaFilter] = useState('all');
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [areaId, setAreaId] = useState('');
  const [kind, setKind] = useState<PageKind>('doc');

  const pages = useLiveQuery(() => db.pages.filter((p) => p.deletedAt === null && p.archivedAt === null).toArray(), [], [] as Page[]);
  const areas = useLiveQuery(() => db.areas.filter((a) => a.deletedAt === null).sortBy('orderIndex'), [], []);

  const filtered = useMemo(() => (pages ?? [])
    .filter((p) => (areaFilter === 'all' || p.areaId === areaFilter))
    .filter((p) => !query.trim() || p.title.toLowerCase().includes(query.toLowerCase()) || (p.description ?? '').toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => Number(b.isFavorite) - Number(a.isFavorite) || b.updatedAt - a.updatedAt), [pages, areaFilter, query]);

  async function create() {
    const clean = title.trim();
    if (!clean) { notify('Informe um título para a página.', 'error'); return; }
    const page = await createEntity(db.pages, {
      areaId: areaId || null, parentPageId: null, kind, title: clean, icon: 'file-text', description: null,
      orderIndex: String(Date.now()), isFavorite: false, isPinned: false, archivedAt: null, blockCount: 0,
    }, 'page');
    setOpen(false);
    setTitle('');
    notify('Página criada.', 'success');
    navigate(`/pages/${page.id}`);
  }

  async function toggleFavorite(page: Page) {
    await updateEntity(db.pages, page.id, { isFavorite: !page.isFavorite }, 'page');
  }

  return (
    <div>
      <PageHeader
        eyebrow="Organizar"
        title="Páginas"
        subtitle="Documentos, notas e dashboards. A mesma estrutura de blocos, sem duplicar dados."
        actions={<Button variant="primary" icon={<Plus size={15} />} onClick={() => setOpen(true)}>Nova página</Button>}
        dataTour="pages"
      />

      <div className="toolbar">
        <SearchBox value={query} onChange={setQuery} placeholder="Buscar páginas…" />
        <div style={{ width: 190 }}>
          <Select value={areaFilter} onChange={(e) => setAreaFilter(e.target.value)} aria-label="Filtrar por área">
            <option value="all">Todas as áreas</option>
            {(areas ?? []).map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </Select>
        </div>
        <span className="tiny" style={{ marginLeft: 'auto' }}>{filtered.length} página(s)</span>
      </div>

      {filtered.length === 0 ? (
        <Card><EmptyState icon="file-text" title="Nenhuma página encontrada" description="Crie uma página para começar a organizar ideias, projetos e referências." action={<Button variant="primary" size="sm" icon={<Plus size={14} />} onClick={() => setOpen(true)}>Criar página</Button>} /></Card>
      ) : (
        <div className="grid-3">
          {filtered.map((page) => {
            const area = (areas ?? []).find((a) => a.id === page.areaId);
            return (
              <Card key={page.id} className="project-card">
                <div className="spread">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div className="result-icon"><DynIcon name={page.icon ?? 'file-text'} size={15} /></div>
                    <Badge tone="neutral">{kindLabel[page.kind]}</Badge>
                  </div>
                  <div style={{ display: 'flex', gap: 2 }}>
                    <IconButton label={page.isFavorite ? 'Remover dos favoritos' : 'Favoritar'} onClick={() => toggleFavorite(page)}>
                      <Star size={14} fill={page.isFavorite ? 'currentColor' : 'none'} style={{ color: page.isFavorite ? 'var(--amber)' : undefined }} />
                    </IconButton>
                  </div>
                </div>
                <button style={{ background: 'transparent', border: 0, textAlign: 'left', padding: 0 }} onClick={() => navigate(`/pages/${page.id}`)}>
                  <h3 style={{ display: 'flex', alignItems: 'center', gap: 6 }}>{page.title || 'Sem título'} {page.isPinned && <Pin size={11} />}</h3>
                  <p>{page.description || 'Sem descrição. Abra para editar os blocos.'}</p>
                </button>
                <div className="project-meta">
                  <span>{area?.name ?? 'Sem área'}</span>
                  <span>{formatDate(dateKey(new Date(page.updatedAt)))} · {page.blockCount} bloco(s)</span>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <div className="section-header">
        <h2>Favoritos e recentes</h2>
        <span>acesso rápido</span>
      </div>
      <Card>
        {(pages ?? []).filter((p) => p.isFavorite || p.isPinned).slice(0, 6).map((page) => (
          <button key={page.id} className="list-row" style={{ width: '100%', background: 'transparent', border: 0, borderTop: '1px solid var(--border-1)', textAlign: 'left' }} onClick={() => navigate(`/pages/${page.id}`)}>
            <div className="result-icon"><DynIcon name={page.icon ?? 'file-text'} size={15} /></div>
            <div className="row-main"><div className="row-title">{page.title}</div><div className="row-sub">{page.description}</div></div>
            <span className="tiny">{formatDate(dateKey(new Date(page.updatedAt)))}</span>
          </button>
        ))}
        {(pages ?? []).filter((p) => p.isFavorite || p.isPinned).length === 0 && (
          <div className="tiny" style={{ padding: 16 }}>Favorites páginas para encontrá-las aqui. <Search size={12} /> use a busca global com Ctrl/Cmd+K.</div>
        )}
      </Card>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Nova página"
        description="Escolha um título e uma área. Você pode mover depois."
        footer={<><Button variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button><Button variant="primary" onClick={create} icon={<Plus size={14} />}>Criar página</Button></>}
      >
        <Field label="Título" htmlFor="page-title">
          <Input id="page-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex.: Planejamento do trimestre" autoFocus onKeyDown={(e) => { if (e.key === 'Enter') void create(); }} />
        </Field>
        <div className="grid-2">
          <Field label="Área">
            <Select value={areaId} onChange={(e) => setAreaId(e.target.value)}>
              <option value="">Sem área</option>
              {(areas ?? []).map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </Select>
          </Field>
          <Field label="Tipo">
            <Select value={kind} onChange={(e) => setKind(e.target.value as PageKind)}>
              <option value="doc">Documento</option>
              <option value="note">Nota</option>
              <option value="dashboard">Dashboard</option>
            </Select>
          </Field>
        </div>
      </Modal>
    </div>
  );
}
