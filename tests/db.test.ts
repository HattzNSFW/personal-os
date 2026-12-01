import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import Dexie from 'dexie';

describe('db smoke', () => {
  beforeEach(async () => {
    await Dexie.delete('personal-os-test');
  });

  it('cria e lê registros no IndexedDB fake', async () => {
    const db = new Dexie('personal-os-test');
    db.version(1).stores({ items: 'id, name' });
    await db.table('items').add({ id: '1', name: 'Teste' });
    const row = await db.table('items').get('1');
    expect(row?.name).toBe('Teste');
    db.close();
  });
});
