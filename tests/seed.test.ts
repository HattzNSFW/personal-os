import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../src/db';
import { ensureSeed, finishTourDemo, startTourDemo } from '../src/seed';

describe('workspace vazio e dados demonstrativos', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
  });

  it('inicia sem áreas ou registros pessoais', async () => {
    await ensureSeed();
    expect(await db.workspaces.count()).toBe(1);
    expect(await db.areas.count()).toBe(0);
    expect(await db.pages.count()).toBe(0);
    expect(await db.tasks.count()).toBe(0);
    expect(await db.projects.count()).toBe(0);
    expect(await db.goals.count()).toBe(0);
    expect(await db.financeTransactions.count()).toBe(0);
  });

  it('mostra exemplos somente durante o tour e restaura os dados anteriores', async () => {
    await ensureSeed();
    await db.tasks.add({
      id: 'real-task', createdAt: 1, updatedAt: 1, rev: 1, deletedAt: null, deviceId: 'test',
      title: 'Minha tarefa real', description: '', status: 'todo', priority: 'medium',
      dueDateKey: null, startDateKey: null, completedAt: null, projectId: null, areaId: null,
      goalId: null, parentTaskId: null, orderIndex: '001000', estimateMinutes: null,
    });

    await startTourDemo();
    expect(await db.areas.count()).toBeGreaterThan(0);
    expect(await db.tasks.count()).toBeGreaterThan(1);
    expect(await db.tasks.get('real-task')).toBeUndefined();

    await finishTourDemo();
    expect(await db.areas.count()).toBe(0);
    expect(await db.tasks.count()).toBe(1);
    expect((await db.tasks.get('real-task'))?.title).toBe('Minha tarefa real');
    expect(await db.settings.get('tourDemoActive')).toMatchObject({ value: false });
    expect(await db.settings.get('tourCompleted')).toMatchObject({ value: true });
  });
});
