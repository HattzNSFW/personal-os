import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { newBase } from '../src/core';
import { db } from '../src/db';
import { applyAiActions, parseAiResponse } from '../src/lib/aiActions';
import { softDelete } from '../src/repo';

describe('ações da IA', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
  });

  it('interpreta a resposta protocolada e ignora ações inválidas', () => {
    const parsed = parseAiResponse('{"reply":"Pronto.", "actions":[{"type":"task.create","title":"Estudar"},{"type":"task.create"}]}');
    expect(parsed.reply).toBe('Pronto.');
    expect(parsed.actions).toHaveLength(1);
    expect(parsed.invalidActions).toBe(1);
  });

  it('mantém respostas antigas em texto como apenas texto', () => {
    const parsed = parseAiResponse('Você tem 3 tarefas pendentes.');
    expect(parsed.reply).toContain('3 tarefas');
    expect(parsed.actions).toEqual([]);
  });

  it('cria e atualiza tarefas e matérias no banco local', async () => {
    const results = await applyAiActions(
      [
        { type: 'task.create', title: 'Revisar prova' },
        { type: 'study.subject.create', name: 'Biologia', targetMinutesPerWeek: 120 },
        { type: 'study.session.create', subject: 'Biologia', minutes: 45, date: '2026-12-02' },
      ],
      { confirm: () => true },
    );
    expect(results.every((r) => r.ok)).toBe(true);
    expect((await db.tasks.filter((task) => task.title === 'Revisar prova').toArray()).length).toBe(1);
    const subject = (await db.studySubjects.filter((item) => item.name === 'Biologia').toArray())[0];
    expect(subject?.targetMinutesPerWeek).toBe(120);
    expect(await db.studySessions.where('subjectId').equals(subject!.id).count()).toBe(1);

    const update = await applyAiActions(
      [{ type: 'study.subject.update', subject: 'Biologia', changes: { name: 'Bio', targetMinutesPerWeek: 180 } }],
      { confirm: () => true },
    );
    expect(update[0]?.ok).toBe(true);
    expect((await db.studySubjects.filter((item) => item.name === 'Bio').toArray()).length).toBe(1);
  });

  it('não transforma números inválidos em zero', async () => {
    const results = await applyAiActions(
      [{ type: 'task.create', title: 'Tarefa sem estimativa', estimateMinutes: 'abc' }],
      { confirm: () => true },
    );
    expect(results[0]?.ok).toBe(true);
    const task = (await db.tasks.filter((item) => item.title === 'Tarefa sem estimativa').toArray())[0];
    expect(task?.estimateMinutes).toBeNull();
  });

  it('restaura um check-in que estava na lixeira em vez de duplicar', async () => {
    const habit = { ...newBase(), name: 'Água', icon: null, color: null, areaId: null, cadence: 'daily' as const, targetPerPeriod: 7, startDateKey: '2026-01-01', archivedAt: null };
    await db.habits.add(habit);

    await applyAiActions([{ type: 'habit.checkin', habit: 'Água', dateKey: '2026-12-03' }], { confirm: () => true });
    const entry = await db.habitEntries.where('[habitId+dateKey]').equals([habit.id, '2026-12-03']).first();
    expect(entry).toBeDefined();
    await softDelete(db.habitEntries, entry!.id, 'habitEntry');

    const results = await applyAiActions([{ type: 'habit.checkin', habit: 'Água', dateKey: '2026-12-03' }], { confirm: () => true });
    expect(results[0]?.ok).toBe(true);
    expect((await db.habitEntries.get(entry!.id))?.deletedAt).toBeNull();
    expect(await db.habitEntries.where('habitId').equals(habit.id).count()).toBe(1);
  });

  it('cria, edita e exclui páginas com ações validadas', async () => {
    await applyAiActions([{ type: 'page.create', title: 'Rascunho', content: 'Conteúdo inicial' }], { confirm: () => true });
    const created = (await db.pages.filter((page) => page.title === 'Rascunho').toArray())[0];
    expect(created).toBeDefined();

    const update = await applyAiActions([{ type: 'page.update', page: 'Rascunho', changes: { title: 'Plano final' } }], { confirm: () => true });
    expect(update[0]?.ok).toBe(true);
    expect((await db.pages.get(created!.id))?.title).toBe('Plano final');

    const remove = await applyAiActions([{ type: 'page.delete', page: 'Plano final' }], { confirm: () => true });
    expect(remove[0]?.ok).toBe(true);
    expect((await db.pages.get(created!.id))?.deletedAt).not.toBeNull();
    expect((await db.blocks.where('pageId').equals(created!.id).toArray()).every((block) => block.deletedAt !== null)).toBe(true);
  });

  it('exclui uma matéria e suas sessões com confirmação', async () => {
    await applyAiActions(
      [{ type: 'study.subject.create', name: 'História' }],
      { confirm: () => true },
    );
    const subject = (await db.studySubjects.filter((item) => item.name === 'História').toArray())[0];
    expect(subject).toBeDefined();
    await db.studySessions.add({
      id: 's1', createdAt: 1, updatedAt: 1, rev: 1, deletedAt: null, deviceId: 'test',
      subjectId: subject!.id, startAt: Date.now(), minutes: 30, topic: null, notes: null,
    });
    const results = await applyAiActions(
      [{ type: 'study.subject.delete', subject: 'História' }],
      { confirm: () => true },
    );
    expect(results[0]?.ok).toBe(true);
    expect((await db.studySubjects.get(subject!.id))?.deletedAt).not.toBeNull();
    expect((await db.studySessions.get('s1'))?.deletedAt).not.toBeNull();
  });
});
