import { dateKey, newBase } from './core';
import { db, type Block, type Habit } from './db';

export async function ensureSeed(): Promise<void> {
  const count = await db.workspaces.count();
  if (count > 0) return;

  const workspace = { ...newBase(), name: 'Meu Personal OS', icon: 'orbit', onboardingCompletedAt: null };

  const areas = [
    { ...newBase(), name: 'Pessoal', icon: 'home', color: 'violet', description: 'Vida, rotina e projetos pessoais', orderIndex: '001000', archivedAt: null },
    { ...newBase(), name: 'Trabalho', icon: 'briefcase', color: 'blue', description: 'Entregas, carreira e foco', orderIndex: '002000', archivedAt: null },
    { ...newBase(), name: 'Estudos', icon: 'book-open', color: 'teal', description: 'Aprendizado contínuo', orderIndex: '003000', archivedAt: null },
    { ...newBase(), name: 'Finanças', icon: 'wallet', color: 'amber', description: 'Dinheiro e planejamento', orderIndex: '004000', archivedAt: null },
  ];
  const [personal, studies] = [areas[0], areas[2]];

  const page = {
    ...newBase(), areaId: personal?.id ?? null, parentPageId: null, kind: 'doc' as const,
    title: 'Comece aqui', icon: 'sparkles', description: 'Seu ponto de partida',
    orderIndex: '001000', isFavorite: false, isPinned: true, archivedAt: null, blockCount: 3,
  };
  const blocks: Block[] = [
    { ...newBase(), pageId: page.id, parentBlockId: null, type: 'heading', orderIndex: '001000', data: { text: 'Bem-vindo ao seu Personal OS', level: 1 }, collapsed: false },
    { ...newBase(), pageId: page.id, parentBlockId: null, type: 'paragraph', orderIndex: '002000', data: { text: 'Este espaço já vem com as áreas e estruturas principais. Adicione suas próprias tarefas, projetos, metas, hábitos e registros quando quiser.' }, collapsed: false },
    { ...newBase(), pageId: page.id, parentBlockId: null, type: 'callout', orderIndex: '003000', data: { text: 'Dica: use a busca rápida (⌘K) para navegar e o botão “Nova tarefa” para capturar algo rapidamente.', tone: 'info' }, collapsed: false },
  ];

  const financeCategories = [
    { ...newBase(), name: 'Salário', kind: 'income' as const, color: 'green' },
    { ...newBase(), name: 'Freelance', kind: 'income' as const, color: 'teal' },
    { ...newBase(), name: 'Moradia', kind: 'expense' as const, color: 'violet' },
    { ...newBase(), name: 'Alimentação', kind: 'expense' as const, color: 'amber' },
    { ...newBase(), name: 'Transporte', kind: 'expense' as const, color: 'blue' },
    { ...newBase(), name: 'Saúde', kind: 'expense' as const, color: 'pink' },
    { ...newBase(), name: 'Lazer', kind: 'expense' as const, color: 'red' },
  ];

  const financeAccounts = [
    { ...newBase(), name: 'Conta principal', type: 'checking' as const, currency: 'BRL', openingBalanceMinor: 0, archivedAt: null },
    { ...newBase(), name: 'Carteira', type: 'cash' as const, currency: 'BRL', openingBalanceMinor: 0, archivedAt: null },
  ];

  const studySubjects = [
    { ...newBase(), name: 'Matéria 1', color: 'blue', areaId: studies?.id ?? null, targetMinutesPerWeek: 120, archivedAt: null },
    { ...newBase(), name: 'Matéria 2', color: 'violet', areaId: studies?.id ?? null, targetMinutesPerWeek: 120, archivedAt: null },
  ];

  const habits: Habit[] = [
    { ...newBase(), name: 'Hábito diário', icon: 'check-circle-2', color: 'violet', areaId: personal?.id ?? null, cadence: 'daily', targetPerPeriod: 7, startDateKey: dateKey(), archivedAt: null },
    { ...newBase(), name: 'Hábito semanal', icon: 'activity', color: 'green', areaId: personal?.id ?? null, cadence: 'weekly', targetPerPeriod: 3, startDateKey: dateKey(), archivedAt: null },
  ];

  const settings = [
    { key: 'theme', value: 'dark' },
    { key: 'aiProxyUrl', value: '' },
    { key: 'observerEnabled', value: true },
    { key: 'lastBackupAt', value: 0 },
    { key: 'reportsEnabled', value: true },
    { key: 'onboardingCompleted', value: true },
    { key: 'tourCompleted', value: false },
  ];

  await db.transaction(
    'rw',
    [db.workspaces, db.areas, db.pages, db.blocks, db.financeAccounts, db.financeCategories, db.studySubjects, db.habits, db.settings],
    async () => {
      await db.workspaces.add(workspace);
      await db.areas.bulkAdd(areas);
      await db.pages.add(page);
      await db.blocks.bulkAdd(blocks);
      await db.financeAccounts.bulkAdd(financeAccounts);
      await db.financeCategories.bulkAdd(financeCategories);
      await db.studySubjects.bulkAdd(studySubjects);
      await db.habits.bulkAdd(habits);
      await db.settings.bulkPut(settings);
    },
  );
}
