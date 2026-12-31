import { db, type StudySettings } from '../../db/db';
import { toDateKey } from '../../lib/dates';
import { getSchedule } from '../exams/examStore';
import { buildPlan, type PlanDay, type StudyTime } from './planner';

const defaults: StudySettings = {
  id: 'study',
  hoursPerDay: 6,
  sessionMinutes: 50,
  dayHours: {},
};

export interface CurrentPlan {
  days: PlanDay[];
  settings: StudyTime;
  /** Names of modules left out because they have no exam date. */
  undated: string[];
}

const readSettings = async () => (await db.settings.get('study')) ?? defaults;

export function getPlan(today: Date): Promise<CurrentPlan> {
  return db.transaction('r', db.modules, db.topics, db.exams, db.settings, async () => {
    const [{ exams, undated }, modules, topics, settings] = await Promise.all([
      getSchedule(),
      db.modules.toArray(),
      db.topics.orderBy('position').toArray(),
      readSettings(),
    ]);
    const planModules = exams.map((exam) => {
      const own = topics.filter((topic) => topic.moduleId === exam.moduleId);
      return {
        id: exam.moduleId,
        name: exam.name,
        confidence: modules.find(({ id }) => id === exam.moduleId)!.confidence,
        examDate: exam.date,
        hasTopics: own.length > 0,
        topicsLeft: own.filter((topic) => !topic.done).map((topic) => topic.name),
      };
    });
    return {
      days: buildPlan(planModules, settings, toDateKey(today)),
      settings,
      undated: undated.map((module) => module.name),
    };
  });
}

export function saveStudyTime(
  changes: Partial<Pick<StudyTime, 'hoursPerDay' | 'sessionMinutes'>>,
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
