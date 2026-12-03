import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { newBase } from '../src/core';
import { db } from '../src/db';
import { clearAreaReferences, clearGoalReferences, clearProjectReferences } from '../src/lib/relations';

describe('referências entre registros', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
  });

  it('remove a área de tarefas, projetos, metas, páginas, hábitos, matérias e eventos', async () => {
    const area = { ...newBase(), name: 'Trabalho', icon: null, color: null, description: null, orderIndex: '001000', archivedAt: null };
    await db.areas.add(area);
    const task = { ...newBase(), title: 'Tarefa', description: '', status: 'todo' as const, priority: 'none' as const, dueDateKey: null, startDateKey: null, completedAt: null, projectId: null, areaId: area.id, goalId: null, parentTaskId: null, orderIndex: '001000', estimateMinutes: null };
    await db.tasks.add(task);
    const project = { ...newBase(), name: 'Projeto', description: '', status: 'active' as const, priority: 'medium' as const, areaId: area.id, goalId: null, startDateKey: null, dueDateKey: null, progressMode: 'tasks' as const, manualProgress: null, orderIndex: '001000' };
    await db.projects.add(project);
    const goal = { ...newBase(), title: 'Meta', description: '', category: null, status: 'active' as const, areaId: area.id, dueDateKey: null, progressMode: 'manual' as const, targetValue: null, currentValue: null, unit: null, orderIndex: '001000' };
    await db.goals.add(goal);
    const page = { ...newBase(), areaId: area.id, parentPageId: null, kind: 'doc' as const, title: 'Página', icon: null, description: null, orderIndex: '001000', isFavorite: false, isPinned: false, archivedAt: null, blockCount: 0 };
    await db.pages.add(page);
    const habit = { ...newBase(), name: 'Hábito', icon: null, color: null, areaId: area.id, cadence: 'daily' as const, targetPerPeriod: 7, startDateKey: '2026-01-01', archivedAt: null };
    await db.habits.add(habit);
    const subject = { ...newBase(), name: 'Matéria', color: null, areaId: area.id, targetMinutesPerWeek: null, archivedAt: null };
    await db.studySubjects.add(subject);
    const event = { ...newBase(), title: 'Evento', description: '', dateKey: '2026-01-01', startTime: null, endTime: null, allDay: true, areaId: area.id, location: null };
    await db.events.add(event);

    expect(await clearAreaReferences(area.id)).toBe(7);

    expect((await db.tasks.get(task.id))?.areaId).toBeNull();
    expect((await db.projects.get(project.id))?.areaId).toBeNull();
    expect((await db.goals.get(goal.id))?.areaId).toBeNull();
    expect((await db.pages.get(page.id))?.areaId).toBeNull();
    expect((await db.habits.get(habit.id))?.areaId).toBeNull();
    expect((await db.studySubjects.get(subject.id))?.areaId).toBeNull();
    expect((await db.events.get(event.id))?.areaId).toBeNull();
  });

  it('remove a meta de tarefas e projetos vinculados', async () => {
    const task = { ...newBase(), title: 'Tarefa', description: '', status: 'todo' as const, priority: 'none' as const, dueDateKey: null, startDateKey: null, completedAt: null, projectId: null, areaId: null, goalId: 'goal-1', parentTaskId: null, orderIndex: '001000', estimateMinutes: null };
    await db.tasks.add(task);
    const project = { ...newBase(), name: 'Projeto', description: '', status: 'active' as const, priority: 'medium' as const, areaId: null, goalId: 'goal-1', startDateKey: null, dueDateKey: null, progressMode: 'tasks' as const, manualProgress: null, orderIndex: '001000' };
    await db.projects.add(project);

    expect(await clearGoalReferences('goal-1')).toBe(2);
    expect((await db.tasks.get(task.id))?.goalId).toBeNull();
    expect((await db.projects.get(project.id))?.goalId).toBeNull();
  });

  it('remove o projeto das tarefas vinculadas', async () => {
    const task = { ...newBase(), title: 'Tarefa', description: '', status: 'todo' as const, priority: 'none' as const, dueDateKey: null, startDateKey: null, completedAt: null, projectId: 'project-1', areaId: null, goalId: null, parentTaskId: null, orderIndex: '001000', estimateMinutes: null };
    await db.tasks.add(task);

    expect(await clearProjectReferences('project-1')).toBe(1);
    expect((await db.tasks.get(task.id))?.projectId).toBeNull();
  });
});
