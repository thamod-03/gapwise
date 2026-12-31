import { db, type Exam, type Module } from '../../db/db';
import { InputError } from '../../lib/errors';

export type ExamDetails = Omit<Exam, 'moduleId'>;
export type NamedExam = Exam & { name: string };

export interface Schedule {
  /** Earliest first. On one day, exams without a time come last. */
  exams: NamedExam[];
  undated: Module[];
}

export function getSchedule(): Promise<Schedule> {
  return db.transaction('r', db.modules, db.exams, async () => {
    const [modules, exams] = await Promise.all([
      db.modules.toArray(),
      db.exams.toArray(),
    ]);
    const byModule = new Map(exams.map((exam) => [exam.moduleId, exam]));
    const sortKey = (exam: Exam) => `${exam.date} ${exam.time || '99:99'}`;

    return {
      exams: modules
        .flatMap(({ id, name }) => {
          const exam = byModule.get(id);
          return exam ? [{ ...exam, name }] : [];
        })
        .sort(
          (a, b) => sortKey(a).localeCompare(sortKey(b)) || a.name.localeCompare(b.name),
        ),
      undated: modules
        .filter(({ id }) => !byModule.has(id))
        .sort((a, b) => a.name.localeCompare(b.name)),
    };
  });
}

/** Adds the module's exam, or replaces it. `today` is a YYYY-MM-DD date. */
export function saveExam(
  moduleId: string,
  { date, time, confirmed }: ExamDetails,
  today: string,
): Promise<void> {
  return db.transaction('rw', db.modules, db.exams, async () => {
    if (!date) throw new InputError('Choose a date. A rough one is fine.');
    if (date < today)
      throw new InputError('That date has passed. Check the day and year.');
    if (!(await db.modules.get(moduleId))) return;
    await db.exams.put({ moduleId, date, time, confirmed });
  });
}

export async function deleteExam(moduleId: string): Promise<void> {
  await db.exams.delete(moduleId);
}
