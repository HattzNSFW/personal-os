import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Clock, Plus, Trash2 } from 'lucide-react';
import { formatDate, formatMinutes } from '../core';
import { db, type StudySubject } from '../db';
import { createEntity, softDelete } from '../repo';
import { useUi } from '../store';
import { Button, Card, EmptyState, Field, Input, Modal, PageHeader, Progress, Select } from '../ui';

export default function Studies() {
  const notify = useUi((s) => s.notify);
  const subjects = useLiveQuery(() => db.studySubjects.filter((s) => s.deletedAt === null && s.archivedAt === null).toArray(), [], [] as StudySubject[]);
  const sessions = useLiveQuery(() => db.studySessions.filter((s) => s.deletedAt === null).reverse().sortBy('startAt'), [], []);
  const [openSubject, setOpenSubject] = useState(false);
  const [openSession, setOpenSession] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [name, setName] = useState('');
  const [target, setTarget] = useState('180');
  const [draft, setDraft] = useState({ subjectId: '', minutes: '30', topic: '', date: new Date().toISOString().slice(0, 10) });

  const weekAgo = Date.now() - 7 * 86400000;
  const weekMinutes = (sessions ?? []).filter((s) => s.startAt >= weekAgo).reduce((sum, s) => sum + s.minutes, 0);

  const bySubject = useMemo(() => (subjects ?? []).map((s) => {
    const mins = (sessions ?? []).filter((x) => x.subjectId === s.id && x.startAt >= weekAgo).reduce((sum, x) => sum + x.minutes, 0);
    return { subject: s, mins };
  }), [subjects, sessions]);

  async function saveSubject() {
    const n = name.trim();
    if (!n) return;
    await createEntity(db.studySubjects, { name: n, color: 'violet', areaId: null, targetMinutesPerWeek: Number(target) || null, archivedAt: null }, 'studySubject');
    setName(''); setTarget('180'); setOpenSubject(false);
    notify('Matéria criada.', 'success');
  }

  async function saveSession() {
    const minutes = Math.max(1, Number(draft.minutes) || 0);
    if (!draft.subjectId || minutes <= 0) return;
    await createEntity(db.studySessions, { subjectId: draft.subjectId, startAt: new Date(`${draft.date}T12:00:00`).getTime(), minutes, topic: draft.topic.trim() || null, notes: null }, 'studySession');
    setOpenSession(false);
    setDraft({ subjectId: '', minutes: '30', topic: '', date: new Date().toISOString().slice(0, 10) });
    notify('Sessão registrada.', 'success');
  }

  async function removeSession(id: string) {
    if (!window.confirm('Excluir esta sessão?')) return;
    await softDelete(db.studySessions, id, 'studySession');
    setEditing(null); setOpenSession(false);
    notify('Sessão excluída.', 'success');
  }
  function openEdit(s: any) {
    setEditing(s);
    setDraft({ subjectId: s.subjectId, minutes: String(s.minutes), date: new Date(s.startAt).toISOString().slice(0,10), topic: s.topic ?? '' });
    setOpenSession(true);
  }

  return (
    <div>
      <PageHeader
        eyebrow="Vida"
        title="Estudos"
        subtitle="Matérias, sessões e tempo real de estudo. Sem gamificação vazia - só clareza."
        actions={<><Button variant="secondary" onClick={() => setOpenSubject(true)}>Nova matéria</Button><Button variant="primary" icon={<Plus size={15} />} onClick={() => { setDraft((d) => ({ ...d, subjectId: subjects?.[0]?.id ?? '' })); setOpenSession(true); }}>Registrar sessão</Button></>}
        dataTour="studies"
      />

      <div className="stat-grid" style={{ marginBottom: 14 }}>
        <Card className="stat-card stat-violet"><div className="stat-top"><span className="stat-label">Esta semana</span></div><strong className="stat-value">{formatMinutes(weekMinutes)}</strong><span className="stat-hint">últimos 7 dias</span></Card>
        <Card className="stat-card stat-blue"><div className="stat-top"><span className="stat-label">Matérias</span></div><strong className="stat-value">{(subjects ?? []).length}</strong><span className="stat-hint">ativas</span></Card>
        <Card className="stat-card stat-green"><div className="stat-top"><span className="stat-label">Sessões</span></div><strong className="stat-value">{(sessions ?? []).length}</strong><span className="stat-hint">total registrado</span></Card>
        <Card className="stat-card stat-amber"><div className="stat-top"><span className="stat-label">Média por sessão</span></div><strong className="stat-value">{(sessions ?? []).length ? formatMinutes(Math.round((sessions ?? []).reduce((s, x) => s + x.minutes, 0) / (sessions ?? []).length)) : '—'}</strong></Card>
      </div>

      <div className="grid-2">
        <Card className="card-pad">
          <div className="section-header"><h2>Matérias</h2><span>progresso semanal</span></div>
          {bySubject.length === 0 ? <EmptyState icon="graduation-cap" title="Nenhuma matéria" description="Crie uma matéria e registre sessões para acompanhar seu tempo." action={<Button size="sm" onClick={() => setOpenSubject(true)}>Criar matéria</Button>} /> : bySubject.map(({ subject, mins }) => {
            const goal = subject.targetMinutesPerWeek ?? 0;
            const pct = goal > 0 ? Math.min(100, Math.round((mins / goal) * 100)) : 0;
            return (
              <div key={subject.id} style={{ padding: '10px 0', borderTop: '1px solid var(--border-1)' }}>
                <div className="spread" style={{ marginBottom: 6 }}><span style={{ fontSize: 13.5, fontWeight: 550 }}>{subject.name}</span><span className="tiny">{formatMinutes(mins)}{goal ? ` / ${formatMinutes(goal)}` : ''}</span></div>
                {goal > 0 && <Progress value={pct} label={subject.name} />}
              </div>
            );
          })}
        </Card>

        <Card>
          <div className="section-header" style={{ padding: '14px 16px 0' }}><h2>Sessões recentes</h2><span>{(sessions ?? []).length}</span></div>
          {(sessions ?? []).length === 0 ? <EmptyState title="Sem sessões" description="Registre o que você estudou. O tempo real vale mais que o planejado." /> : (
            <div className="list">{(sessions ?? []).slice(0, 12).map((s) => {
              const subject = (subjects ?? []).find((x) => x.id === s.subjectId);
              return (
                <div className="list-row" key={s.id} onClick={() => openEdit(s)} style={{cursor:"pointer"}}>
                  <div className="result-icon"><Clock size={14} /></div>
                  <div className="row-main">
                    <div className="row-title">{subject?.name ?? 'Matéria'}</div>
                    <div className="row-sub"><span>{formatDate(new Date(s.startAt).toISOString().slice(0, 10))}</span>{s.topic && <span>· {s.topic}</span>}</div>
                  </div>
                  <span className="mono" style={{ fontSize: 12.5 }}>{formatMinutes(s.minutes)}</span>
                  <button className="icon-btn" aria-label="Excluir sessão" onClick={(e) => { e.stopPropagation(); removeSession(s.id); }}><Trash2 size={14} /></button>
                </div>
              );
            })}</div>
          )}
        </Card>
      </div>

      <Modal open={openSubject} onClose={() => setOpenSubject(false)} title="Nova matéria" footer={<><Button variant="ghost" onClick={() => setOpenSubject(false)}>Cancelar</Button><Button variant="primary" onClick={saveSubject}>Criar</Button></>}>
        <Field label="Nome"><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: TypeScript" autoFocus /></Field>
        <Field label="Meta semanal (minutos)"><Input type="number" min={0} value={target} onChange={(e) => setTarget(e.target.value)} /></Field>
      </Modal>

      <Modal open={openSession} onClose={() => setOpenSession(false)} title={editing ? "Editar sessão" : "Registrar sessão"} footer={<div className="spread"><div>{editing && <Button variant="danger" onClick={() => removeSession(editing.id)}>Excluir</Button>}</div><div className="row"><Button variant="ghost" onClick={() => { setOpenSession(false); setEditing(null); }}>Cancelar</Button><Button variant="primary" onClick={saveSession}>Salvar</Button></div></div>}>
        <Field label="Matéria"><Select value={draft.subjectId} onChange={(e) => setDraft({ ...draft, subjectId: e.target.value })}><option value="">Selecione</option>{(subjects ?? []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select></Field>
        <div className="grid-2">
          <Field label="Data"><Input type="date" value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} /></Field>
          <Field label="Minutos"><Input type="number" min={1} value={draft.minutes} onChange={(e) => setDraft({ ...draft, minutes: e.target.value })} /></Field>
        </div>
        <Field label="Tópico (opcional)"><Input value={draft.topic} onChange={(e) => setDraft({ ...draft, topic: e.target.value })} placeholder="O que foi estudado?" /></Field>
      </Modal>
    </div>
  );
}
