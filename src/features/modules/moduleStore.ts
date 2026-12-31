import { db, type Module, type Topic } from '../../db/db';
import { nextColour } from '../../lib/colours';
import { InputError } from '../../lib/errors';

export type ModuleDetails = Pick<Module, 'name' | 'confidence'>;
export type ModuleSummary = Module & { topicCount: number; topicsLeft: number };

const sameName = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

async function checkModuleName(rawName: string, ownId?: string): Promise<string> {
  const name = rawName.trim();
  if (!name) throw new InputError('Enter a module name.');
  const modules = await db.modules.toArray();
  if (modules.some((module) => module.id !== ownId && sameName(module.name, name))) {
    throw new InputError(`You already have a module called ${name}.`);
  }
  return name;
}

/** All modules, least confident first. */
export function listModules(): Promise<ModuleSummary[]> {
  return db.transaction('r', db.modules, db.topics, async () => {
    const [modules, topics] = await Promise.all([
      db.modules.toArray(),
      db.topics.toArray(),
    ]);
    return modules
      .map((module) => {
        const own = topics.filter((topic) => topic.moduleId === module.id);
        return {
          ...module,
          topicCount: own.length,
          topicsLeft: own.filter((topic) => !topic.done).length,
        };
      })
      .sort((a, b) => a.confidence - b.confidence || a.name.localeCompare(b.name));
  });
}

export function addModule(details: ModuleDetails): Promise<string> {
  return db.transaction('rw', db.modules, async () => {
    const name = await checkModuleName(details.name);
    const colour = nextColour(
      (await db.modules.toArray()).map((module) => module.colour),
    );
    return db.modules.add({
      id: crypto.randomUUID(),
      name,
      confidence: details.confidence,
      colour,
    });
  });
}

export function updateModule(id: string, details: ModuleDetails): Promise<void> {
  return db.transaction('rw', db.modules, async () => {
    const name = await checkModuleName(details.name, id);
    await db.modules.update(id, { name, confidence: details.confidence });
  });
}

export function deleteModule(id: string): Promise<void> {
  const tables = [db.modules, db.topics, db.exams, db.doneSessions];
  return db.transaction('rw', tables, async () => {
    await db.topics.where({ moduleId: id }).delete();
    await db.doneSessions.where({ moduleId: id }).delete();
    await db.exams.delete(id);
    await db.modules.delete(id);
  });
}

export function listTopics(moduleId: string): Promise<Topic[]> {
  return db.topics.where({ moduleId }).sortBy('position');
}

/** Adds one topic per line, leaving out blank lines and names the module already has. */
export function addTopics(moduleId: string, text: string): Promise<void> {
  return db.transaction('rw', db.modules, db.topics, async () => {
    if (!(await db.modules.get(moduleId))) return;
    const existing = await listTopics(moduleId);
    const added: Topic[] = [];
    let position = (existing.at(-1)?.position ?? -1) + 1;

    for (const line of text.split('\n')) {
      const name = line.trim();
      if (!name || [...existing, ...added].some((topic) => sameName(topic.name, name))) {
        continue;
      }
      added.push({
        id: crypto.randomUUID(),
        moduleId,
        name,
        done: false,
        position: position++,
      });
    }

    if (added.length === 0) {
      throw new InputError(
        text.trim() ? 'Those topics are already listed.' : 'Enter at least one topic.',
      );
    }
    await db.topics.bulkAdd(added);
  });
}

export function renameTopic(topic: Topic, rawName: string): Promise<void> {
  return db.transaction('rw', db.topics, async () => {
    const name = rawName.trim();
    if (!name) throw new InputError('Enter a topic name.');
    const others = await listTopics(topic.moduleId);
    if (others.some((other) => other.id !== topic.id && sameName(other.name, name))) {
      throw new InputError(`This module already has a topic called ${name}.`);
    }
    await db.topics.update(topic.id, { name });
  });
}

export async function setTopicDone(id: string, done: boolean): Promise<void> {
  await db.topics.update(id, { done });
}

export async function deleteTopic(id: string): Promise<void> {
  await db.topics.delete(id);
}
