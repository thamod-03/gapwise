import type { Session } from './planner';

const tasks: Record<Session['task'], string> = {
  notes: 'Work through your notes',
  practice: 'Past papers and weak spots',
  revise: 'Revise everything, then a past paper',
};

export function describeSession({ topics, task }: Session): string {
  return topics.length > 0 ? topics.map((topic) => topic.name).join(', ') : tasks[task];
}

export interface SessionGroup {
  moduleId: string;
  name: string;
  count: number;
  /** What the sessions cover, without repeats. */
  work: string[];
}

/** Joins a day's sessions on the same module, for a shorter list. */
export function groupSessions(sessions: Session[]): SessionGroup[] {
  const groups = new Map<string, SessionGroup>();
  for (const session of sessions) {
    const { moduleId, name } = session;
    const group = groups.get(moduleId) ?? { moduleId, name, count: 0, work: [] };
    const work = describeSession(session);
    group.count++;
    if (!group.work.includes(work)) group.work.push(work);
    groups.set(moduleId, group);
  }
  return [...groups.values()];
}
