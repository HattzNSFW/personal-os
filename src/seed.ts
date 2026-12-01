import { addDays, dateKey, isoWeek, newBase, now } from './core';
import { db } from './db';

export async function ensureSeed(): Promise<void> {
  const count = await db.workspaces.count();
  if (count > 0) return;

  const workspace = { ...newBase(), name: 'Meu Personal OS', icon: 'orbit', onboardingCompletedAt: now() };

  const areas = [
    { ...newBase(), name: 'Pessoal', icon: 'home', color: 'violet', description: 'Vida, rotina e projetos pessoais', orderIndex: '001000', archivedAt: null },
    { ...newBase(), name: 'Trabalho', icon: 'briefcase', color: 'blue', description: 'Entregas, carreira e foco', orderIndex: '002000', archivedAt: null },
    { ...newBase(), name: 'Estudos', icon: 'book-open', color: 'teal', description: 'Aprendizado contínuo', orderIndex: '003000', archivedAt: null },
    { ...newBase(), name: 'Finanças', icon: 'wallet', color: 'amber', description: 'Dinheiro e planejamento', orderIndex: '004000', archivedAt: null },
  ];
  const [personal, work, studies, finance] = areas;

  const pages = [
    {
      ...newBase(), areaId: personal?.id ?? null, parentPageId: null, kind: 'doc' as const,
      title: 'Comece aqui', icon: 'sparkles', description: 'Visão geral do seu novo espaço',
      orderIndex: '001000', isFavorite: true, isPinned: true, archivedAt: null, blockCount: 7,
    },
    {
      ...newBase(), areaId: work?.id ?? null, parentPageId: null, kind: 'note' as const,
      title: 'Rotina semanal', icon: 'calendar-days', description: 'Como a semana funciona',
      orderIndex: '002000', isFavorite: true, isPinned: false, archivedAt: null, blockCount: 4,
    },
    {
      ...newBase(), areaId: studies?.id ?? null, parentPageId: null, kind: 'note' as const,
      title: 'Ideias soltas', icon: 'lightbulb', description: 'Captura rápida de pensamentos',
      orderIndex: '003000', isFavorite: false, isPinned: false, archivedAt: null, blockCount: 3,
    },
  ];
  const [welcome, routine, ideas] = pages;

  const block = (pageId: string, orderIndex: string, type: 'paragraph' | 'heading' | 'checklist' | 'callout' | 'quote' | 'divider', data: Record<string, unknown>) => ({
    ...newBase(), pageId, parentBlockId: null, type, orderIndex, data, collapsed: false,
  });
  const blocks = welcome && routine && ideas ? [
    block(welcome.id, '001000', 'heading', { text: 'Bem-vindo ao seu Personal OS', level: 1 }),
    block(welcome.id, '002000', 'paragraph', { text: 'Este é um workspace local-first: seus dados vivem neste navegador. Organize páginas, execute tarefas e acompanhe sua evolução sem depender de conta ou servidor.' }),
    block(welcome.id, '003000', 'callout', { text: 'Comece pequeno: capture o que está na cabeça, escolha três prioridades para hoje e registre um hábito.', tone: 'info' }),
    block(welcome.id, '004000', 'heading', { text: 'Primeiros passos', level: 2 }),
    block(welcome.id, '005000', 'checklist', { text: 'Criar uma página para o seu projeto atual', checked: false }),
    block(welcome.id, '006000', 'checklist', { text: 'Adicionar as tarefas da semana', checked: false }),
    block(welcome.id, '007000', 'checklist', { text: 'Fazer o primeiro check-in de hábito', checked: false }),
    block(routine.id, '001000', 'heading', { text: 'Ritual da semana', level: 1 }),
    block(routine.id, '002000', 'paragraph', { text: 'Segunda: revisar prioridades. Quarta: checar progresso. Sexta: fechar pendências e planejar a próxima semana.' }),
    block(routine.id, '003000', 'quote', { text: 'Clareza vem de decisões pequenas e repetidas.' }),
    block(routine.id, '004000', 'divider', {}),
    block(ideas.id, '001000', 'paragraph', { text: 'Use esta nota como rascunho. Tudo aqui pode virar tarefa, projeto ou página.' }),
    block(ideas.id, '002000', 'checklist', { text: 'Ideia: revisar assinaturas mensais', checked: false }),
    block(ideas.id, '003000', 'checklist', { text: 'Ideia: montar playlist de foco', checked: false }),
  ] : [];

  const projects = [
    {
      ...newBase(), name: 'Lançamento do portfólio', description: 'Site pessoal com estudos de caso e contato.',
      status: 'active' as const, priority: 'high' as const, areaId: work?.id ?? null, goalId: null,
      startDateKey: addDays(dateKey(), -12), dueDateKey: addDays(dateKey(), 18), progressMode: 'tasks' as const,
      manualProgress: null, orderIndex: '001000',
    },
    {
      ...newBase(), name: 'Reorganização pessoal', description: 'Reduzir ruído, definir rotinas e organizar arquivos.',
      status: 'active' as const, priority: 'medium' as const, areaId: personal?.id ?? null, goalId: null,
      startDateKey: addDays(dateKey(), -20), dueDateKey: addDays(dateKey(), 30), progressMode: 'tasks' as const,
      manualProgress: null, orderIndex: '002000',
    },
    {
      ...newBase(), name: 'Curso de TypeScript avançado', description: 'Tipos, generics e arquitetura de projetos.',
      status: 'planned' as const, priority: 'low' as const, areaId: studies?.id ?? null, goalId: null,
      startDateKey: null, dueDateKey: addDays(dateKey(), 60), progressMode: 'manual' as const,
      manualProgress: 0, orderIndex: '003000',
    },
  ];

  const goals = [
    {
      ...newBase(), title: 'Publicar o portfólio', description: 'Ter uma versão pública com três estudos de caso.',
      category: 'Carreira', status: 'active' as const, areaId: work?.id ?? null, dueDateKey: addDays(dateKey(), 45),
      progressMode: 'projects' as const, targetValue: 100, currentValue: 35, unit: '%', orderIndex: '001000',
    },
    {
      ...newBase(), title: 'Ler 12 livros no ano', description: 'Ritmo sustentável, sem meta de velocidade.',
      category: 'Aprendizado', status: 'active' as const, areaId: studies?.id ?? null, dueDateKey: addDays(dateKey(), 120),
      progressMode: 'manual' as const, targetValue: 12, currentValue: 4, unit: 'livros', orderIndex: '002000',
    },
    {
      ...newBase(), title: 'Reserva de emergência', description: 'Seis meses de despesas essenciais.',
      category: 'Finanças', status: 'active' as const, areaId: finance?.id ?? null, dueDateKey: null,
      progressMode: 'manual' as const, targetValue: 3000000, currentValue: 750000, unit: 'centavos', orderIndex: '003000',
    },
  ];

  const tasks = [
    {
      ...newBase(), title: 'Definir as três prioridades da semana', description: 'Revisar projetos ativos e escolher o que realmente importa.',
      status: 'todo' as const, priority: 'high' as const, dueDateKey: dateKey(), startDateKey: null, completedAt: null,
      projectId: projects[1]?.id ?? null, areaId: personal?.id ?? null, goalId: goals[1]?.id ?? null,
      parentTaskId: null, orderIndex: '001000', estimateMinutes: 25,
    },
    {
      ...newBase(), title: 'Escrever estudo de caso do projeto principal', description: 'Problema, processo, decisões e resultado.',
      status: 'doing' as const, priority: 'high' as const, dueDateKey: addDays(dateKey(), 2), startDateKey: null, completedAt: null,
      projectId: projects[0]?.id ?? null, areaId: work?.id ?? null, goalId: goals[0]?.id ?? null,
      parentTaskId: null, orderIndex: '002000', estimateMinutes: 90,
    },
    {
      ...newBase(), title: 'Organizar inbox de capturas', description: 'Classificar, converter em tarefa ou arquivar.',
      status: 'inbox' as const, priority: 'medium' as const, dueDateKey: addDays(dateKey(), 1), startDateKey: null, completedAt: null,
      projectId: null, areaId: personal?.id ?? null, goalId: null,
      parentTaskId: null, orderIndex: '003000', estimateMinutes: 20,
    },
    {
      ...newBase(), title: 'Revisar orçamento do mês', description: 'Conferir categorias e ajustar limites.',
      status: 'todo' as const, priority: 'medium' as const, dueDateKey: addDays(dateKey(), -1), startDateKey: null, completedAt: null,
      projectId: projects[1]?.id ?? null, areaId: finance?.id ?? null, goalId: goals[2]?.id ?? null,
      parentTaskId: null, orderIndex: '004000', estimateMinutes: 30,
    },
    {
      ...newBase(), title: 'Ler 20 páginas', description: '',
      status: 'done' as const, priority: 'low' as const, dueDateKey: dateKey(), startDateKey: null, completedAt: now() - 3600000,
      projectId: null, areaId: studies?.id ?? null, goalId: goals[1]?.id ?? null,
      parentTaskId: null, orderIndex: '005000', estimateMinutes: 25,
    },
    {
      ...newBase(), title: 'Sessão de foco: TypeScript', description: 'Generics e tipos condicionais.',
      status: 'done' as const, priority: 'medium' as const, dueDateKey: addDays(dateKey(), -1), startDateKey: null, completedAt: now() - 86400000,
      projectId: projects[2]?.id ?? null, areaId: studies?.id ?? null, goalId: null,
      parentTaskId: null, orderIndex: '006000', estimateMinutes: 50,
    },
  ];

  const habits = [
    { ...newBase(), name: 'Beber 2L de água', icon: 'droplets', color: 'blue', areaId: personal?.id ?? null, cadence: 'daily' as const, targetPerPeriod: 7, startDateKey: addDays(dateKey(), -30), archivedAt: null },
    { ...newBase(), name: 'Ler 20 minutos', icon: 'book-open', color: 'violet', areaId: studies?.id ?? null, cadence: 'daily' as const, targetPerPeriod: 7, startDateKey: addDays(dateKey(), -30), archivedAt: null },
    { ...newBase(), name: 'Exercício', icon: 'activity', color: 'green', areaId: personal?.id ?? null, cadence: 'weekly' as const, targetPerPeriod: 4, startDateKey: addDays(dateKey(), -30), archivedAt: null },
  ];

  const habitEntries = habits.flatMap((habit, hi) =>
    Array.from({ length: 7 }, (_, i) => i).flatMap((i) => {
      const key = addDays(dateKey(), -i);
      const hit = (i + hi) % 3 !== 0;
      return hit ? [{
        ...newBase(), habitId: habit.id, dateKey: key, value: 1, note: null,
      }] : [];
    }),
  );

  const events = [
    { ...newBase(), title: 'Planejamento semanal', description: 'Revisar prioridades e agenda.', dateKey: dateKey(), startTime: '09:00', endTime: '09:45', allDay: false, areaId: personal?.id ?? null, location: 'Mesa de trabalho' },
    { ...newBase(), title: 'Consulta médica', description: '', dateKey: addDays(dateKey(), 2), startTime: '15:00', endTime: '16:00', allDay: false, areaId: personal?.id ?? null, location: null },
    { ...newBase(), title: 'Bloco de estudo focado', description: 'TypeScript + revisão de notas.', dateKey: addDays(dateKey(), 1), startTime: '19:00', endTime: '20:30', allDay: false, areaId: studies?.id ?? null, location: null },
  ];

  const accounts = [
    { ...newBase(), name: 'Conta principal', type: 'checking' as const, currency: 'BRL', openingBalanceMinor: 245000, archivedAt: null },
    { ...newBase(), name: 'Carteira', type: 'cash' as const, currency: 'BRL', openingBalanceMinor: 18000, archivedAt: null },
  ];
  const categories = [
    { ...newBase(), name: 'Salário', kind: 'income' as const, color: 'green' },
    { ...newBase(), name: 'Moradia', kind: 'expense' as const, color: 'violet' },
    { ...newBase(), name: 'Alimentação', kind: 'expense' as const, color: 'amber' },
    { ...newBase(), name: 'Transporte', kind: 'expense' as const, color: 'blue' },
    { ...newBase(), name: 'Lazer', kind: 'expense' as const, color: 'pink' },
    { ...newBase(), name: 'Saúde', kind: 'expense' as const, color: 'teal' },
  ];
  const month = dateKey().slice(0, 7);
  const financeTransactions = [
    { ...newBase(), accountId: accounts[0]?.id ?? '', categoryId: categories[0]?.id ?? null, kind: 'income' as const, amountMinor: 650000, currency: 'BRL', dateKey: `${month}-05`, description: 'Salário', tags: [] },
    { ...newBase(), accountId: accounts[0]?.id ?? '', categoryId: categories[1]?.id ?? null, kind: 'expense' as const, amountMinor: 180000, currency: 'BRL', dateKey: `${month}-07`, description: 'Aluguel', tags: ['fixo'] },
    { ...newBase(), accountId: accounts[0]?.id ?? '', categoryId: categories[2]?.id ?? null, kind: 'expense' as const, amountMinor: 42650, currency: 'BRL', dateKey: `${month}-12`, description: 'Mercado da semana', tags: [] },
    { ...newBase(), accountId: accounts[1]?.id ?? '', categoryId: categories[2]?.id ?? null, kind: 'expense' as const, amountMinor: 3200, currency: 'BRL', dateKey: dateKey(), description: 'Café', tags: [] },
    { ...newBase(), accountId: accounts[0]?.id ?? '', categoryId: categories[3]?.id ?? null, kind: 'expense' as const, amountMinor: 12000, currency: 'BRL', dateKey: `${month}-10`, description: 'Transporte', tags: [] },
    { ...newBase(), accountId: accounts[0]?.id ?? '', categoryId: categories[4]?.id ?? null, kind: 'expense' as const, amountMinor: 8900, currency: 'BRL', dateKey: `${month}-14`, description: 'Cinema', tags: [] },
  ];

  const subjects = [
    { ...newBase(), name: 'TypeScript', color: 'blue', areaId: studies?.id ?? null, targetMinutesPerWeek: 300, archivedAt: null },
    { ...newBase(), name: 'Design de Interfaces', color: 'violet', areaId: studies?.id ?? null, targetMinutesPerWeek: 240, archivedAt: null },
    { ...newBase(), name: 'Inglês', color: 'teal', areaId: studies?.id ?? null, targetMinutesPerWeek: 180, archivedAt: null },
  ];
  const studySessions = [
    { ...newBase(), subjectId: subjects[0]?.id ?? '', startAt: now() - 86400000, minutes: 50, topic: 'Generics', notes: null },
    { ...newBase(), subjectId: subjects[1]?.id ?? '', startAt: now() - 2 * 86400000, minutes: 35, topic: 'Hierarquia tipográfica', notes: null },
    { ...newBase(), subjectId: subjects[0]?.id ?? '', startAt: now() - 3 * 86400000, minutes: 45, topic: 'Tipos condicionais', notes: null },
    { ...newBase(), subjectId: subjects[2]?.id ?? '', startAt: now() - 4 * 86400000, minutes: 30, topic: 'Listening', notes: null },
  ];

  const week = isoWeek();
  const settings = [
    { key: 'theme', value: 'dark' },
    { key: 'aiProxyUrl', value: '' },
    { key: 'observerEnabled', value: true },
    { key: 'lastBackupAt', value: 0 },
    { key: 'reportsEnabled', value: true },
    { key: 'onboardingCompleted', value: true },
    { key: 'weeklyReference', value: week.id },
  ];

  await db.transaction(
    'rw',
    [db.workspaces, db.areas, db.pages, db.blocks, db.projects, db.goals, db.tasks, db.habits, db.habitEntries,
      db.events, db.financeAccounts, db.financeCategories, db.financeTransactions, db.studySubjects, db.studySessions,
      db.notifications, db.settings],
    async () => {
      await db.workspaces.add(workspace);
      await db.areas.bulkAdd(areas);
      await db.pages.bulkAdd(pages);
      await db.blocks.bulkAdd(blocks);
      await db.projects.bulkAdd(projects);
      await db.goals.bulkAdd(goals);
      await db.tasks.bulkAdd(tasks);
      await db.habits.bulkAdd(habits);
      await db.habitEntries.bulkAdd(habitEntries);
      await db.events.bulkAdd(events);
      await db.financeAccounts.bulkAdd(accounts);
      await db.financeCategories.bulkAdd(categories);
      await db.financeTransactions.bulkAdd(financeTransactions);
      await db.studySubjects.bulkAdd(subjects);
      await db.studySessions.bulkAdd(studySessions);
      await db.settings.bulkPut(settings);
      await db.notifications.add({
        ...newBase(),
        category: 'update',
        title: 'Seu Personal OS está pronto',
        body: 'Dados de exemplo foram criados para você explorar. Tudo fica neste navegador.',
        readAt: null,
        link: '/pages',
        dedupeKey: 'welcome-v1',
      });
    },
  );
}
