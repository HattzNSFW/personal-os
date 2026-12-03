import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Download, RotateCcw, Save, Trash2, Upload } from 'lucide-react';
import { DEFAULT_GROK_PROXY_URL } from '../config';
import { downloadText, now } from '../core';
import { db } from '../db';
import { getSetting, setSetting } from '../repo';
import { AI_BRAIN_VERSION, GROK_BRAIN, startTourDemo } from '../seed';
import { useUi } from '../store';
import { Button, Card, Field, Input, PageHeader, Toggle } from '../ui';

const tabs = [
  { id: 'workspace', label: 'Workspace' },
  { id: 'ai', label: 'IA' },
  { id: 'data', label: 'Dados & backup' },
  { id: 'about', label: 'Sobre' },
] as const;
type Tab = typeof tabs[number]['id'];

export default function SettingsPage() {
  const notify = useUi((s) => s.notify);
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedTab = searchParams.get('tab');
  const tab: Tab = tabs.some((item) => item.id === requestedTab) ? requestedTab as Tab : 'workspace';
  const setTab = (next: Tab) => setSearchParams(next === 'workspace' ? {} : { tab: next }, { replace: true });
  const [workspaceName, setWorkspaceName] = useState('Meu Personal OS');
  const [proxyUrl, setProxyUrl] = useState(DEFAULT_GROK_PROXY_URL);
  const [aiBrain, setAiBrain] = useState('');
  const [observerEnabled, setObserverEnabled] = useState(true);
  const [reportsEnabled, setReportsEnabled] = useState(true);
  const [lastBackupAt, setLastBackupAt] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    getSetting<string>('workspaceName', 'Meu Personal OS').then(setWorkspaceName).catch(() => undefined);
    getSetting<string>('aiProxyUrl', DEFAULT_GROK_PROXY_URL).then((value) => setProxyUrl(value || DEFAULT_GROK_PROXY_URL)).catch(() => undefined);
    getSetting<string>('aiBrain', GROK_BRAIN).then((value) => setAiBrain(value || GROK_BRAIN)).catch(() => undefined);
    getSetting<boolean>('observerEnabled', true).then(setObserverEnabled).catch(() => undefined);
    getSetting<boolean>('reportsEnabled', true).then(setReportsEnabled).catch(() => undefined);
    getSetting<number>('lastBackupAt', 0).then(setLastBackupAt).catch(() => undefined);
  }, []);

  async function saveWorkspace() {
    await setSetting('workspaceName', workspaceName.trim() || 'Meu Personal OS');
    const ws = await db.workspaces.toCollection().first();
    if (ws) await db.workspaces.update(ws.id, { name: workspaceName.trim() || 'Meu Personal OS', updatedAt: now() } as any);
    notify('Workspace salvo.', 'success');
  }

  async function saveAi() {
    await setSetting('aiProxyUrl', proxyUrl.trim());
    await setSetting('aiProvider', 'auto');
    await setSetting('aiBrain', aiBrain.trim() || GROK_BRAIN);
    await setSetting('aiBrainVersion', AI_BRAIN_VERSION);
    notify('Configurações de IA salvas.', 'success');
  }

  async function saveFlags() {
    await setSetting('observerEnabled', observerEnabled);
    await setSetting('reportsEnabled', reportsEnabled);
    notify('Preferências salvas.', 'success');
  }

  async function exportBackup() {
    const tables = ['workspaces','areas','pages','blocks','tasks','projects','goals','habits','habitEntries','events','financeAccounts','financeCategories','financeTransactions','budgets','studySubjects','studySessions','focusSessions','tags','entityTags','entityLinks','files','databases','dbRecords','templates','automations','settings','usageEvents','reports','recommendations','aiConversations','aiMessages','notifications','lifeEvents','changeLog'] as const;
    const data: Record<string, unknown[]> = {};
    for (const t of tables) data[t] = await (db as any)[t].toArray();
    const payload = { format: 'personal-os-backup-v1', exportedAt: new Date().toISOString(), data };
    downloadText(`personal-os-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(payload, null, 2));
    const ts = now();
    await setSetting('lastBackupAt', ts);
    setLastBackupAt(ts);
    notify('Backup exportado.', 'success');
  }

  async function importBackup(file: File) {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as { format?: string; data?: Record<string, unknown[]> };
      if (parsed.format !== 'personal-os-backup-v1' || !parsed.data) throw new Error('Formato inválido.');
      if (!window.confirm('Importar vai substituir os dados locais atuais. Continuar?')) return;
      const tables = Object.keys(parsed.data);
      await db.transaction('rw', db.tables, async () => {
        for (const t of db.tables) await t.clear();
        for (const name of tables) {
          const table = (db as any)[name];
          const rows = parsed.data?.[name];
          if (table && Array.isArray(rows) && rows.length > 0) await table.bulkPut(rows);
        }
      });
      notify('Backup importado. Recarregando…', 'success');
      setTimeout(() => window.location.reload(), 600);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Falha ao importar backup.', 'error');
    }
  }

  async function resetAll() {
    if (!window.confirm('Isso apaga todos os dados locais deste navegador. Tem certeza?')) return;
    if (!window.confirm('Última confirmação: todos os dados serão removidos.')) return;
    await db.delete();
    window.location.reload();
  }

  return (
    <div>
      <PageHeader eyebrow="Sistema" title="Configurações" subtitle="Controle do workspace, privacidade, backup e integrações opcionais." dataTour="settings" />

      <div className="settings-grid">
        <div className="settings-nav">
          {tabs.map((t) => <button key={t.id} className={tab === t.id ? 'active' : ''} onClick={() => setTab(t.id)}>{t.label}</button>)}
        </div>

        <div className="stack">
          {tab === 'workspace' && (
            <Card className="settings-card">
              <h2>Workspace</h2>
              <Field label="Nome do workspace"><Input value={workspaceName} onChange={(e) => setWorkspaceName(e.target.value)} /></Field>
              <div className="setting-row">
                <div><h3>Observador de uso</h3><p>Registra eventos locais de uso (abrir módulo, gerar relatório) para melhorar recomendações. Nada sai do dispositivo.</p></div>
                <Toggle checked={observerEnabled} onChange={setObserverEnabled} label="Observador de uso" />
              </div>
              <div className="setting-row">
                <div><h3>Relatórios semanais</h3><p>Gera automaticamente um relatório local quando você abre o app em uma nova semana.</p></div>
                <Toggle checked={reportsEnabled} onChange={setReportsEnabled} label="Relatórios semanais" />
              </div>
              <div className="setting-row">
                <div><h3>Tour guiado</h3><p>Abre o tour com dados de exemplo isolados. Ao concluir ou pular, os exemplos são removidos e seus dados anteriores são restaurados.</p></div>
                <Button variant="secondary" onClick={async () => { await startTourDemo(); useUi.getState().openTour(); }}>Iniciar tour</Button>
              </div>
              <div className="row"><Button variant="primary" icon={<Save size={14} />} onClick={async () => { await saveWorkspace(); await saveFlags(); }}>Salvar</Button></div>
            </Card>
          )}

          {tab === 'ai' && (
            <Card className="settings-card">
              <h2>Assistente de IA</h2>
              <p className="tiny">O provedor <strong>gratuito</strong> (Groq) vem ativado por padrão. Grok/xAI é opcional e pago; se você cadastrar <code>GROK_API_KEY</code> no Worker, ele passa a ser preferido automaticamente. Nenhuma chave fica no frontend. O app envia somente a mensagem e um resumo contextual limitado quando você pressiona Enviar.</p>
              <Field label="URL do proxy de IA" hint="Endpoint do proxy seguro. O Worker escolhe o provedor e injeta a chave no servidor.">
                <Input value={proxyUrl} onChange={(e) => setProxyUrl(e.target.value)} placeholder="https://seu-worker.exemplo.workers.dev" />
              </Field>
              <Field label="Brain do assistente (instruções do sistema)" hint="Define como a IA deve agir dentro do Personal OS. Enviado como system/instrução ao proxy. O protocolo técnico de ações é anexado automaticamente.">
                <textarea className="input textarea" style={{ minHeight: 180 }} value={aiBrain} onChange={(e) => setAiBrain(e.target.value)} />
              </Field>
              <div className="ai-note">Contrato do Worker: recebe <code>{`{ prompt, context, system, messages }`}</code> e responde <code>{`{ text, provider }`}</code> (ou formato OpenAI-compatible). Nunca exponha chaves no cliente. A IA pode propor ações; a aplicação valida antes de alterar o IndexedDB e pede confirmação em exclusões.</div>
              <div className="row">
                <Button variant="ghost" icon={<RotateCcw size={14} />} onClick={() => { setAiBrain(GROK_BRAIN); notify('Brain padrão restaurado no editor. Salve para aplicar.', 'info'); }}>Restaurar Brain padrão</Button>
                <Button variant="primary" icon={<Save size={14} />} onClick={saveAi}>Salvar IA</Button>
              </div>
            </Card>
          )}

          {tab === 'data' && (
            <Card className="settings-card">
              <h2>Dados e backup</h2>
              <p className="tiny">Seus dados ficam no IndexedDB deste navegador. Exporte backups regularmente — storage do navegador pode ser limpo.</p>
              <div className="setting-row">
                <div><h3>Exportar backup</h3><p>Gera um arquivo JSON com todas as tabelas. {lastBackupAt ? `Último backup: ${new Date(lastBackupAt).toLocaleString('pt-BR')}.` : 'Nenhum backup exportado ainda.'}</p></div>
                <Button variant="secondary" icon={<Download size={14} />} onClick={exportBackup}>Exportar</Button>
              </div>
              <div className="setting-row">
                <div><h3>Importar backup</h3><p>Substitui os dados locais pelo arquivo selecionado. Use com cuidado.</p></div>
                <div>
                  <input ref={fileRef} type="file" accept="application/json" style={{ display: 'none' }} onChange={(e) => { const f = e.target.files?.[0]; if (f) void importBackup(f); e.target.value = ''; }} />
                  <Button variant="secondary" icon={<Upload size={14} />} onClick={() => fileRef.current?.click()}>Importar</Button>
                </div>
              </div>
              <div className="setting-row">
                <div><h3>Resetar dados locais</h3><p>Apaga o banco local deste navegador. Faça backup antes.</p></div>
                <Button variant="danger" icon={<Trash2 size={14} />} onClick={resetAll}>Resetar</Button>
              </div>
            </Card>
          )}

          {tab === 'about' && (
            <Card className="settings-card">
              <h2>Sobre</h2>
              <p className="muted">Personal OS é um workspace pessoal local-first. Ele roda no navegador, salva no IndexedDB e pode ser publicado como site estático.</p>
              <div className="setting-row"><div><h3>Versão</h3><p>1.0.0</p></div></div>
              <div className="setting-row"><div><h3>Armazenamento</h3><p>IndexedDB (Dexie). Sem servidor obrigatório. Sem conta.</p></div></div>
              <div className="setting-row"><div><h3>Limitações honestas</h3><p>GitHub Pages é estático: sem sync em background, sem push com app fechado, sem segredos server-side no frontend. IA externa exige proxy.</p></div></div>
              <div className="row"><Button variant="secondary" icon={<RotateCcw size={14} />} onClick={() => { localStorage.clear(); notify('Cache local do navegador limpo (IndexedDB preservado).', 'success'); }}>Limpar cache local</Button></div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
