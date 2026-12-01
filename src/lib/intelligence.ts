import { dateKey, isoWeek, now, parseDateKey, type EntityBase } from '../core';
import { db, type Finding, type Recommendation, type ReportMetrics, type Task, type Project } from '../db';
import { getSetting, recordUsage } from '../repo';

function inRange(ts: number, start: number, end: number): boolean {
  return ts >= start && ts <= end;
}

function active<T extends EntityBase>(rows: T[]): T[] {
  return rows.filter((r) => r.deletedAt === null);
}

export async function computeMetrics(periodStart: string, periodEnd: string): Promise<ReportMetrics> {
  const start = parseDateKey(periodStart).getTime();
  const end = parseDateKey(periodEnd).getTime() + 86399999;
  const today = dateKey();

  const [tasks, projects, goals, habits, entries, transactions, sessions, pages] = await Promise.all([
    db.tasks.toArray(), db.projects.toArray(), db.goals.toArray(), db.habits.toArray(),
    db.habitEntries.toArray(), db.financeTransactions.toArray(), db.studySessions.toArray(), db.pages.toArray(),
  ]);

  const liveTasks = active(tasks);
  const openTasks = liveTasks.filter((t) => !['done', 'cancelled'].includes(t.status));
  const completed = liveTasks.filter((t) => t.completedAt !== null && inRange(t.completedAt, start, end));
  const overdue = openTasks.filter((t) => t.dueDateKey !== null && t.dueDateKey < today);
  const liveProjects = active(projects);
  const activeProjects = liveProjects.filter((p) => p.status === 'active');
  const stale = activeProjects.filter((p) => p.updatedAt < now() - 21 * 86400000);
  const liveGoals = active(goals).filter((g) => g.status === 'active');
  const liveHabits = active(habits).filter((h) => h.archivedAt === null);
  const periodEntries = entries.filter((e) => e.dateKey >= periodStart && e.dateKey <= periodEnd);
  const periodTransactions = transactions.filter((t) => active([t]).length > 0 && t.dateKey >= periodStart && t.dateKey <= periodEnd);
  const periodSessions = sessions.filter((s) => inRange(s.startAt, start, end));
  const createdPages = active(pages).filter((p) => inRange(p.createdAt, start, end));

  return {
    tasksOpen: openTasks.length,
    tasksCompleted: completed.length,
    tasksOverdue: overdue.length,
    projectsActive: activeProjects.length,
    projectsStale: stale.length,
    goalsActive: liveGoals.length,
    habitsActive: liveHabits.length,
    habitCheckIns: periodEntries.length,
    financeExpenseMinor: periodTransactions.filter((t) => t.kind === 'expense').reduce((sum, t) => sum + t.amountMinor, 0),
    studyMinutes: periodSessions.reduce((sum, s) => sum + s.minutes, 0),
    pagesCreated: createdPages.length,
    sampleSize: liveTasks.length + liveProjects.length + liveGoals.length + liveHabits.length,
  };
}

export function analyze(metrics: ReportMetrics, tasks: Task[], projects: Project[], lastBackupAt: number): Finding[] {
  const findings: Finding[] = [];
  const today = dateKey();

  if (metrics.tasksOverdue >= 2) {
    findings.push({
      ruleId: 'overdue-cluster',
      severity: metrics.tasksOverdue >= 5 ? 'warning' : 'attention',
      title: `${metrics.tasksOverdue} tarefas vencidas`,
      detail: 'Tarefas com data no passado e ainda abertas. Vale reagendar, dividir ou arquivar o que perdeu sentido.',
      evidence: [{ metric: 'tarefas vencidas', value: metrics.tasksOverdue, window: 'hoje', sampleSize: metrics.tasksOpen, threshold: '≥ 2' }],
    });
  }

  const inbox = tasks.filter((t) => t.deletedAt === null && t.status === 'inbox');
  if (inbox.length >= 2) {
    findings.push({
      ruleId: 'inbox-backlog',
      severity: 'info',
      title: `${inbox.length} capturas no inbox`,
      detail: 'Itens ainda não classificados. Uma revisão curta transforma captura em decisão.',
      evidence: [{ metric: 'itens no inbox', value: inbox.length, window: 'agora', sampleSize: tasks.length, threshold: '≥ 2' }],
    });
  }

  const stale = projects.filter((p) => p.deletedAt === null && p.status === 'active' && p.updatedAt < now() - 21 * 86400000);
  if (stale.length > 0) {
    findings.push({
      ruleId: 'stale-project',
      severity: 'attention',
      title: `${stale.length} projeto(s) ativo(s) sem atualização`,
      detail: 'Projetos ativos há mais de 21 dias sem movimento. Considere pausar, redefinir o próximo passo ou encerrar.',
      evidence: [{ metric: 'dias sem atualização', value: '> 21', window: '21 dias', sampleSize: metrics.projectsActive, threshold: '≥ 1 projeto' }],
    });
  }

  if (lastBackupAt === 0) {
    findings.push({
      ruleId: 'backup-stale',
      severity: 'warning',
      title: 'Nenhum backup exportado',
      detail: 'Os dados vivem no IndexedDB deste navegador. Exporte um backup para não depender de uma única cópia.',
      evidence: [{ metric: 'último backup', value: 'nunca', window: 'desde o início', sampleSize: 1, threshold: '> 14 dias' }],
    });
  } else if (lastBackupAt < now() - 14 * 86400000) {
    const days = Math.floor((now() - lastBackupAt) / 86400000);
    findings.push({
      ruleId: 'backup-stale',
      severity: 'attention',
      title: `Backup há ${days} dias`,
      detail: 'Uma exportação recente reduz o risco de perda total se o navegador limpar os dados.',
      evidence: [{ metric: 'dias desde o backup', value: days, window: 'desde o último export', sampleSize: 1, threshold: '> 14 dias' }],
    });
  }

  const tasksWithoutProject = tasks.filter((t) => t.deletedAt === null && !['done', 'cancelled'].includes(t.status) && !t.projectId);
  if (tasks.length >= 10 && tasksWithoutProject.length / Math.max(1, metrics.tasksOpen) > 0.5) {
    findings.push({
      ruleId: 'metadata-gaps',
      severity: 'info',
      title: 'Muitas tarefas soltas',
      detail: 'Mais da metade das tarefas abertas não está ligada a um projeto. Isso dificulta enxergar progresso.',
      evidence: [{ metric: 'tarefas sem projeto', value: `${Math.round((tasksWithoutProject.length / Math.max(1, metrics.tasksOpen)) * 100)}%`, window: 'agora', sampleSize: metrics.tasksOpen, threshold: '> 50%' }],
    });
  }

  if (metrics.tasksCompleted === 0) {
    findings.push({
      ruleId: 'no-completions',
      severity: 'info',
      title: 'Nenhuma tarefa concluída no período',
      detail: 'Sem conclusões registradas. Se a semana foi de planejamento, tudo bem — o dado é informativo, não uma cobrança.',
      evidence: [{ metric: 'tarefas concluídas', value: 0, window: 'período', sampleSize: metrics.sampleSize, threshold: '= 0' }],
    });
  }

  if (metrics.tasksOverdue > 0 && metrics.tasksOpen > 0) {
    const oldest = tasks.filter((t) => t.deletedAt === null && !['done', 'cancelled'].includes(t.status) && t.dueDateKey && t.dueDateKey < today).sort((a, b) => (a.dueDateKey ?? '').localeCompare(b.dueDateKey ?? ''))[0];
    if (oldest?.dueDateKey) {
      const days = Math.round((parseDateKey(today).getTime() - parseDateKey(oldest.dueDateKey).getTime()) / 86400000);
      if (days >= 7) {
        findings.push({
          ruleId: 'oldest-overdue',
          severity: 'attention',
          title: 'Tarefa vencida há mais de uma semana',
          detail: `"${oldest.title}" está vencida há ${days} dias. Reagende ou encerre para manter a lista confiável.`,
          evidence: [{ metric: 'dias de atraso', value: days, window: 'até hoje', sampleSize: 1, threshold: '≥ 7' }],
        });
      }
    }
  }

  return findings;
}

export function organizationIndex(metrics: ReportMetrics, pagesWithArea: number, totalPages: number): { score: number; components: { key: string; label: string; score: number; weight: number }[] } {
  const coverage = totalPages === 0 ? 100 : Math.round((pagesWithArea / totalPages) * 100);
  const freshness = metrics.projectsActive === 0 ? 100 : Math.round(((metrics.projectsActive - metrics.projectsStale) / metrics.projectsActive) * 100);
  const backlog = metrics.tasksOpen === 0 ? 100 : Math.max(0, 100 - Math.round((metrics.tasksOverdue / metrics.tasksOpen) * 100));
  const components = [
    { key: 'coverage', label: 'Cobertura estrutural', score: coverage, weight: 30 },
    { key: 'freshness', label: 'Atualidade dos projetos', score: freshness, weight: 25 },
    { key: 'backlog', label: 'Saúde do backlog', score: backlog, weight: 25 },
    { key: 'habits', label: 'Consistência de rotinas', score: metrics.habitsActive === 0 ? 100 : Math.min(100, Math.round((metrics.habitCheckIns / Math.max(1, metrics.habitsActive * 7)) * 100)), weight: 20 },
  ];
  const score = Math.round(components.reduce((sum, c) => sum + (c.score * c.weight) / 100, 0));
  return { score, components };
}

export function narrativeFor(metrics: ReportMetrics, findings: Finding[], periodStart: string, periodEnd: string): string {
  const lines: string[] = [];
  lines.push(`Período de ${periodStart.split('-').reverse().join('/')} a ${periodEnd.split('-').reverse().join('/')}.`);
  lines.push(`${metrics.tasksCompleted} tarefa(s) concluída(s), ${metrics.tasksOpen} aberta(s) e ${metrics.tasksOverdue} vencida(s).`);
  if (metrics.projectsActive > 0) lines.push(`${metrics.projectsActive} projeto(s) ativo(s); ${metrics.projectsStale} sem atualização há mais de 21 dias.`);
  if (metrics.habitsActive > 0) lines.push(`${metrics.habitCheckIns} check-in(s) de hábito no período.`);
  if (metrics.studyMinutes > 0) lines.push(`${metrics.studyMinutes} minuto(s) de estudo registrados.`);
  if (metrics.financeExpenseMinor > 0) lines.push(`Despesas registradas: ${(metrics.financeExpenseMinor / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}.`);
  lines.push(findings.length === 0 ? 'Nenhum ponto de atenção com os limiares atuais.' : `${findings.length} ponto(s) de atenção encontrados com os limiares atuais.`);
  lines.push('Análise local e determinística. Sem IA, sem envio de conteúdo. Números não são julgamento de produtividade.');
  return lines.join('\n');
}

export async function generateWeeklyReport(force = false): Promise<string> {
  const week = isoWeek(new Date());
  const periodEnd = dateKey();
  const periodStart = week.start;
  const existing = await db.reports.where('periodId').equals(week.id).first();
  if (existing && !force) return existing.id;

  const [metrics, tasks, projects, lastBackupAt] = await Promise.all([
    computeMetrics(periodStart, periodEnd),
    db.tasks.toArray(),
    db.projects.toArray(),
    getSetting<number>('lastBackupAt', 0),
  ]);
  const findings = analyze(metrics, tasks, projects, lastBackupAt);
  const narrative = narrativeFor(metrics, findings, periodStart, periodEnd);
  const base = existing ?? {
    id: crypto.randomUUID(), createdAt: now(), updatedAt: now(), rev: 1, deletedAt: null,
    deviceId: 'local', periodId: week.id, periodStart, periodEnd, generatedAt: now(),
    status: 'local' as const, metrics, findings, narrative,
  };
  const report = {
    ...base,
    periodStart,
    periodEnd,
    generatedAt: now(),
    updatedAt: now(),
    rev: base.rev + (existing ? 1 : 0),
    metrics,
    findings,
    narrative,
    status: 'local' as const,
  };
  await db.reports.put(report);

  if (!existing) {
    const recs: Recommendation[] = [];
    if (findings.some((f) => f.ruleId === 'backup-stale')) {
      recs.push({
        id: crypto.randomUUID(), createdAt: now(), updatedAt: now(), rev: 1, deletedAt: null, deviceId: 'local',
        reportId: report.id, title: 'Criar uma rotina de backup', problem: 'Existe apenas uma cópia dos dados, no navegador.',
        evidence: 'Nenhum backup exportado ou último export há mais de 14 dias.',
        rationale: 'Uma exportação periódica protege contra limpeza de storage, troca de navegador e falha local.',
        impact: 'high', difficulty: 'low', status: 'pending',
      });
    }
    if (metrics.tasksOverdue > 0) {
      recs.push({
        id: crypto.randomUUID(), createdAt: now(), updatedAt: now(), rev: 1, deletedAt: null, deviceId: 'local',
        reportId: report.id, title: 'Reduzir tarefas vencidas com uma revisão de 15 minutos', problem: `${metrics.tasksOverdue} tarefa(s) vencida(s) tornam a lista menos confiável.`,
        evidence: 'Tarefas abertas com data anterior a hoje.',
        rationale: 'Reagendar, dividir ou encerrar reduz ruído e melhora a decisão sobre o que fazer agora.',
        impact: 'medium', difficulty: 'low', status: 'pending',
      });
    }
    if (recs.length > 0) await db.recommendations.bulkAdd(recs);
    await recordUsage('report.generated', week.id);
  }
  return report.id;
}

export async function ensureWeeklyReport(): Promise<void> {
  const enabled = await getSetting<boolean>('reportsEnabled', true);
  if (!enabled) return;
  try {
    await generateWeeklyReport(false);
  } catch {
    // relatório é enriquecimento; falha não deve impedir o app de abrir
  }
}
