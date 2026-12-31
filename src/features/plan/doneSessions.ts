import type { DoneSession } from '../../db/db';
import type { Session } from './planner';

/** A session on today's list. It has a `doneId` once ticked. */
export type TodaySession = Session & { doneId?: string };

const sameWork = (planned: Session, done: DoneSession) =>
  planned.moduleId === done.moduleId &&
  planned.topics.map((topic) => topic.id).join() === done.topicIds.join();

/**
 * Marks which of today's planned sessions are done.
 *
 * If the plan changed after something was ticked, such as new hours or exam dates, that
 * finished session is kept at the top and takes the place of one still to do.
 */
export function markDone(
  planned: Session[],
  done: DoneSession[],
  describe: (done: DoneSession) => Session,
): TodaySession[] {
  const list: TodaySession[] = planned.map((session) => ({ ...session }));
  const extra: DoneSession[] = [];

  for (const entry of done) {
    const free = (session?: TodaySession) =>
      session && !session.doneId && sameWork(session, entry);
    const match = free(list[entry.slot]) ? list[entry.slot] : list.find(free);
    if (match) match.doneId = entry.id;
    else extra.push(entry);
  }

  for (const entry of extra) {
    // Give up time on the same module first, and sessions without topics before others.
    const toDo = list.filter((session) => !session.doneId).toReversed();
    const same = toDo.filter((session) => session.moduleId === entry.moduleId);
    const replaced =
      same.find((session) => session.topics.length === 0) ??
      same[0] ??
      toDo.find((session) => session.topics.length === 0) ??
      toDo[0];
    if (replaced) list.splice(list.indexOf(replaced), 1);
  }

  return [...extra.map((entry) => ({ ...describe(entry), doneId: entry.id })), ...list];
}
