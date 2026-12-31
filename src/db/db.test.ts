import { Dexie } from 'dexie';
import { expect, it } from 'vitest';
import { db } from './db';

it('keeps modules and topics saved before exams existed', async () => {
  await db.delete();
  const old = new Dexie('gapwise');
  old.version(1).stores({ modules: 'id', topics: 'id, moduleId' });
  await old.table('modules').add({ id: 'm1', name: 'Networks', confidence: 2 });
  await old
    .table('topics')
    .add({ id: 't1', moduleId: 'm1', name: 'Routing', done: true, position: 0 });
  await old.table('modules').add({ id: 'm2', name: 'Databases', confidence: 3 });
  old.close();

  await db.open();
  expect(await db.modules.get('m1')).toMatchObject({
    name: 'Networks',
    confidence: 2,
    colour: 0,
  });
  expect(await db.topics.get('t1')).toMatchObject({ name: 'Routing', done: true });
  expect((await db.modules.get('m2'))?.colour).toBe(1);
  expect(await db.exams.count()).toBe(0);
});
