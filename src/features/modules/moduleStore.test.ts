import { describe, expect, it } from 'vitest';
import { db } from '../../db/db';
import {
  addModule,
  addTopics,
  deleteModule,
  deleteTopic,
  listModules,
  listTopics,
  renameTopic,
  setTopicDone,
  updateModule,
} from './moduleStore';

const topicNames = async (moduleId: string) =>
  (await listTopics(moduleId)).map((topic) => topic.name);

describe('modules', () => {
  it('lists the least confident first, then by name', async () => {
    await addModule({ name: 'Networks', confidence: 4 });
    await addModule({ name: 'Statistics', confidence: 2 });
    await addModule({ name: 'Databases', confidence: 2 });

    const names = (await listModules()).map((module) => module.name);
    expect(names).toEqual(['Databases', 'Statistics', 'Networks']);
  });

  it('trims names and rejects blank or repeated ones', async () => {
    await addModule({ name: '  Networks ', confidence: 3 });

    expect((await listModules())[0]?.name).toBe('Networks');
    await expect(addModule({ name: '  ', confidence: 3 })).rejects.toThrow('Enter');
    await expect(addModule({ name: 'NETWORKS', confidence: 3 })).rejects.toThrow(
      'already',
    );
  });

  it('lets a module keep its own name when edited, but not take another', async () => {
    const id = await addModule({ name: 'Networks', confidence: 3 });
    await addModule({ name: 'Databases', confidence: 3 });

    await updateModule(id, { name: 'networks', confidence: 5 });
    expect(await db.modules.get(id)).toMatchObject({ name: 'networks', confidence: 5 });
    await expect(
      updateModule(id, { name: 'Databases', confidence: 5 }),
    ).rejects.toThrow();
  });

  it('deletes only its own topics with it', async () => {
    const gone = await addModule({ name: 'Networks', confidence: 3 });
    const kept = await addModule({ name: 'Databases', confidence: 3 });
    await addTopics(gone, 'Routing');
    await addTopics(kept, 'Joins');
    await deleteModule(gone);

    expect(await db.modules.count()).toBe(1);
    expect((await db.topics.toArray()).map((topic) => topic.name)).toEqual(['Joins']);
  });
});

describe('topics', () => {
  it('adds one per line in order, skipping blanks and repeats', async () => {
    const id = await addModule({ name: 'Databases', confidence: 3 });
    await addTopics(id, 'SQL\r\n\n  Joins \nsql');
    await addTopics(id, 'joins\nIndexes');

    expect(await topicNames(id)).toEqual(['SQL', 'Joins', 'Indexes']);
  });

  it('explains when there is nothing to add', async () => {
    const id = await addModule({ name: 'Databases', confidence: 3 });
    await addTopics(id, 'SQL');

    await expect(addTopics(id, ' \n ')).rejects.toThrow('Enter at least one topic');
    await expect(addTopics(id, 'SQL')).rejects.toThrow('already listed');
  });

  it('keeps the order after deleting, and counts what is left', async () => {
    const id = await addModule({ name: 'Databases', confidence: 3 });
    await addTopics(id, 'SQL\nJoins\nIndexes');
    const [sql, joins] = await listTopics(id);
    await deleteTopic(sql!.id);
    await setTopicDone(joins!.id, true);
    await addTopics(id, 'Transactions');

    expect(await topicNames(id)).toEqual(['Joins', 'Indexes', 'Transactions']);
    expect((await listModules())[0]).toMatchObject({ topicCount: 3, topicsLeft: 2 });
  });

  it('renames, but not to a name in the same module', async () => {
    const id = await addModule({ name: 'Databases', confidence: 3 });
    await addTopics(id, 'SQL\nJoins');
    const [sql] = await listTopics(id);

    await expect(renameTopic(sql!, 'joins')).rejects.toThrow('already');
    await renameTopic(sql!, 'SQL basics');
    expect(await topicNames(id)).toEqual(['SQL basics', 'Joins']);
  });
});
