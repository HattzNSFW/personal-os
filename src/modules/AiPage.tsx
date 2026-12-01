import { useEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Send, Sparkles, Trash2 } from 'lucide-react';
import { formatDate, now } from '../core';
import { db } from '../db';
import { getSetting } from '../repo';
import { useUi } from '../store';
import { Button, Card, EmptyState, PageHeader } from '../ui';

type ChatMsg = { role: 'user' | 'assistant' | 'system'; content: string; at: number };

export default function AiPage() {
  const notify = useUi((s) => s.notify);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>(() => [{ role: 'system', content: 'Assistente local-first. Sem proxy configurado, ele responde com um resumo dos seus dados locais. Com proxy, pode enviar contexto mínimo para a IA.', at: Date.now() }]);
  const [proxyUrl, setProxyUrl] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const tasks = useLiveQuery(() => db.tasks.filter((t) => t.deletedAt === null).toArray(), [], []);
  const projects = useLiveQuery(() => db.projects.filter((p) => p.deletedAt === null).toArray(), [], []);
  const habits = useLiveQuery(() => db.habits.filter((h) => h.deletedAt === null && h.archivedAt === null).toArray(), [], []);
  const report = useLiveQuery(() => db.reports.orderBy('generatedAt').reverse().limit(1).first(), [], undefined);

  useEffect(() => { getSetting<string>('aiProxyUrl', '').then(setProxyUrl).catch(() => undefined); }, []);
  useEffect(() => { scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' }); }, [messages]);

  function localAnswer(q: string): string {
    const open = (tasks ?? []).filter((t) => !['done', 'cancelled'].includes(t.status));
    const overdue = open.filter((t) => t.dueDateKey && t.dueDateKey < formatDate(new Date().toISOString().slice(0, 10)));
    const activeProjects = (projects ?? []).filter((p) => p.status === 'active');
    const lines = [
      `Pergunta: "${q}"`,
      '',
      'Resumo local (sem enviar dados):',
      `- Tarefas abertas: ${open.length}${overdue.length ? ` (${overdue.length} vencidas)` : ''}`,
      `- Projetos ativos: ${activeProjects.length}`,
      `- Hábitos ativos: ${(habits ?? []).length}`,
      report ? `- Último relatório: ${report.periodId}, ${report.findings.length} achado(s)` : '- Sem relatório semanal gerado ainda.',
      '',
      'Sugestão segura: escolha uma tarefa vencida, defina o próximo passo concreto e conclua um bloco de 25 minutos. Se quiser respostas de IA externa, configure um proxy em Configurações > IA.',
    ];
    return lines.join('\n');
  }

  async function send() {
    const text = input.trim();
    if (!text || busy) return;
    const user: ChatMsg = { role: 'user', content: text, at: now() };
    setMessages((m) => [...m, user]);
    setInput('');
    setBusy(true);
    try {
      if (proxyUrl.trim()) {
        const context = {
          tasksOpen: (tasks ?? []).filter((t) => !['done', 'cancelled'].includes(t.status)).length,
          projectsActive: (projects ?? []).filter((p) => p.status === 'active').length,
          lastReport: report?.narrative ?? null,
        };
        const res = await fetch(proxyUrl.trim(), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt: text, context }),
        });
        if (!res.ok) throw new Error(`Proxy respondeu ${res.status}`);
        const data = await res.json() as { text?: string; message?: string };
        const answer = data.text ?? data.message ?? JSON.stringify(data, null, 2);
        setMessages((m) => [...m, { role: 'assistant', content: answer, at: now() }]);
      } else {
        await new Promise((r) => setTimeout(r, 250));
        setMessages((m) => [...m, { role: 'assistant', content: localAnswer(text), at: now() }]);
      }
    } catch (err) {
      setMessages((m) => [...m, { role: 'assistant', content: `Não consegui usar o proxy de IA: ${err instanceof Error ? err.message : 'erro desconhecido'}. Verifique a URL em Configurações.`, at: now() }]);
    } finally {
      setBusy(false);
    }
  }

  function clear() {
    setMessages([{ role: 'system', content: 'Conversa limpa. Os dados do workspace continuam salvos localmente.', at: now() }]);
    notify('Conversa limpa.', 'success');
  }

  return (
    <div>
      <PageHeader eyebrow="Sistema" title="Assistente IA" subtitle="Camada opcional. O app funciona sem IA; com proxy configurado, você pode pedir leituras e rascunhos com contexto mínimo." actions={<Button variant="ghost" icon={<Trash2 size={14} />} onClick={clear}>Limpar</Button>} dataTour="ai" />

      <div className="ai-note" style={{ marginBottom: 14 }}>
        <Sparkles size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
        {proxyUrl.trim() ? `Proxy configurado: ${proxyUrl.trim()}` : 'Modo local: sem proxy configurado. Respostas são geradas a partir do estado local, sem chamadas externas.'}
      </div>

      <Card className="chat">
        <div className="chat-scroll" ref={scrollRef}>
          {messages.length === 0 ? <EmptyState title="Converse com seu workspace" description="Pergunte sobre prioridades, gargalos ou próximos passos." /> : messages.map((m, i) => (
            <div key={i} className={`msg ${m.role}`}>{m.content}</div>
          ))}
        </div>
        <div className="chat-input">
          <textarea className="input textarea" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Pergunte algo… Ex.: O que devo priorizar hoje?" onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void send(); } }} />
          <Button variant="primary" onClick={() => void send()} disabled={busy || !input.trim()} icon={<Send size={14} />}>Enviar</Button>
        </div>
      </Card>
    </div>
  );
}
