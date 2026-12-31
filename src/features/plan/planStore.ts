import { db, type DoneSession, type StudySettings } from '../../db/db';
import { toDateKey } from '../../lib/dates';
import { getSchedule, type NamedExam } from '../exams/examStore';
import { markDone, type TodaySession } from './doneSessions';
import { buildPlan, type PlanDay, type Session } from './planner';

const defaults: Required<StudySettings> = {
  id: 'study',
  hoursPerDay: 6,
  sessionMinutes: 50,
  dayHours: {},
  startTime: '09:00',
};

export interface CurrentPlan {
  /** From today to the last exam. */
  days: PlanDay[];
  /** Today's sessions, with the finished ones marked. */
  today: TodaySession[];
  settings: Required<StudySettings>;
  exams: NamedExam[];
  /** Each module's colour, by module id. */
  colours: Record<string, number>;
  /** Names of modules left out because they have no exam date. */
  undated: string[];
  /** Names of modules with topics that no longer fit before the exam. */
  tooFull: string[];
}

const readSettings = async () => ({
  ...defaults,
  ...(await db.settings.get('study')),
});

export function getPlan(now: Date): Promise<CurrentPlan> {
  const today = toDateKey(now);
  const tables = [db.modules, db.topics, db.exams, db.settings, db.doneSessions];

  return db.transaction('r', tables, async () => {
    const [{ exams, undated }, modules, topics, settings, done] = await Promise.all([
      getSchedule(),
      db.modules.toArray(),
      db.topics.orderBy('position').toArray(),
      readSettings(),
      db.doneSessions.toArray(),
    ]);
    const doneToday = done.filter((session) => session.date === today);
    const topicsToday = new Set(doneToday.flatMap((session) => session.topicIds));

    const planModules = exams.map(({ moduleId, name, date }) => {
      const own = topics.filter((topic) => topic.moduleId === moduleId);
      return {
        id: moduleId,
        name,
        confidence: modules.find(({ id }) => id === moduleId)!.confidence,
        examDate: date,
        hasTopics: own.length > 0,
        // Plan as if today had just begun, so ticking a session does not move the others.
        topicsLeft: own.filter((topic) => !topic.done || topicsToday.has(topic.id)),
        sessionsDone: done.filter((s) => s.moduleId === moduleId && s.date < today)
          .length,
      };
    });

    const days = buildPlan(planModules, settings, today);
    const planned = new Set(
      days.flatMap((day) =>
        day.sessions.flatMap((s) => s.topics.map((topic) => topic.id)),
      ),
    );
    const describe = ({ moduleId, task, topicIds }: DoneSession): Session => ({
      moduleId,
      name: modules.find(({ id }) => id === moduleId)?.name ?? '',
      task,
      topics: topics.filter((topic) => topicIds.includes(topic.id)),
    });

    return {
      days,
      today: markDone(days[0]?.sessions ?? [], doneToday, describe),
      settings,
      exams,
      colours: Object.fromEntries(modules.map(({ id, colour }) => [id, colour])),
      undated: undated.map((module) => module.name),
      tooFull: planModules
        .filter(
          ({ examDate, topicsLeft }) =>
            examDate >= today && topicsLeft.some((topic) => !planned.has(topic.id)),
        )
        .map((module) => module.name),
    };
  });
}

const setTopics = (ids: string[], done: boolean) =>
  db.topics.where('id').anyOf(ids).modify({ done });

/** Records a finished session and ticks its topics. */
export function tickSession(date: string, slot: number, session: Session): Promise<void> {
  return db.transaction('rw', db.modules, db.topics, db.doneSessions, async () => {
    const { moduleId, task } = session;
    if (!(await db.modules.get(moduleId))) return;
    const topicIds = session.topics.map((topic) => topic.id);
    await db.doneSessions.add({
      id: crypto.randomUUID(),
      date,
      moduleId,
      topicIds,
      task,
      slot,
    });
    await setTopics(topicIds, true);
  });
}

/** Undoes a tick, including on its topics. */
export function untickSession(id: string): Promise<void> {
  return db.transaction('rw', db.topics, db.doneSessions, async () => {
    const session = await db.doneSessions.get(id);
    if (!session) return;
    await db.doneSessions.delete(id);
    await setTopics(session.topicIds, false);
  });
}

export function saveStudyTime(
  changes: Partial<Pick<StudySettings, 'hoursPerDay' | 'sessionMinutes' | 'startTime'>>,
): Promise<void> {
  return db.transaction('rw', db.settings, async () => {
    await db.settings.put({ ...(await readSettings()), ...changes });
  });
}

/** Sets the hours for one day, or goes back to the usual hours when `hours` is null. */
export function saveDayHours(date: string, hours: number | null): Promise<void> {
  return db.transaction('rw', db.settings, async () => {
    const settings = await readSettings();
    const dayHours = { ...settings.dayHours };
    if (hours === null) delete dayHours[date];
    else dayHours[date] = hours;
    await db.settings.put({ ...settings, dayHours });
  });
}
