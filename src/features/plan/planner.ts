import { fromDateKey, nextDays, toDateKey } from '../../lib/dates';

export interface PlanTopic {
  id: string;
  name: string;
}

export interface PlanModule {
  id: string;
  name: string;
  confidence: number;
  /** YYYY-MM-DD */
  examDate: string;
  hasTopics: boolean;
  topicsLeft: PlanTopic[];
  /** Sessions finished before today. */
  sessionsDone: number;
}

export interface StudyTime {
  hoursPerDay: number;
  sessionMinutes: number;
  /** Hours for single days, by YYYY-MM-DD, replacing the usual hours. */
  dayHours: Record<string, number>;
}

export interface Session {
  moduleId: string;
  name: string;
  /** What to do when no topics are listed. */
  task: 'notes' | 'practice' | 'revise';
  topics: PlanTopic[];
}

export interface PlanDay {
  date: string;
  hours: number;
  exams: string[];
  sessions: Session[];
}

/** Breaks count towards study hours, so 6 hours holds six 50-minute sessions. */
const breakMinutes = (sessionMinutes: number) => Math.round(sessionMinutes / 5);

const nextDate = (date: string) => toDateKey(nextDays(fromDateKey(date), 2)[1]!);

/** Splits items over `count` groups in order, with sizes differing by at most one. */
function spread<T>(items: T[], count: number): T[][] {
  return Array.from({ length: count }, (_, i) =>
    items.slice(
      Math.floor((i * items.length) / count),
      Math.floor(((i + 1) * items.length) / count),
    ),
  );
}

/**
 * Plans every day from `today` to the last exam.
 *
 * Time is shared out by weakness (confidence 1 counts five times as much as 5), working
 * backwards from the last day. Late days can only go to late exams, so those modules get
 * their share there, which leaves the early days to the exams that come first. Sessions
 * already finished count towards a module's share, so missed ones are made up later.
 */
export function buildPlan(
  allModules: PlanModule[],
  { hoursPerDay, sessionMinutes, dayHours }: StudyTime,
  today: string,
): PlanDay[] {
  const modules = allModules
    .filter((module) => module.examDate >= today)
    .sort((a, b) => a.examDate.localeCompare(b.examDate) || a.name.localeCompare(b.name));
  const lastDate = modules.at(-1)?.examDate;
  if (!lastDate) return [];

  const days: PlanDay[] = [];
  for (let date = today; date <= lastDate; date = nextDate(date)) {
    const exams = modules.filter((module) => module.examDate === date);
    // An exam takes up part of the day, so plan half unless told otherwise.
    const usual = exams.length > 0 ? hoursPerDay / 2 : hoursPerDay;
    days.push({
      date,
      hours: dayHours[date] ?? usual,
      exams: exams.map((module) => module.name),
      sessions: [],
    });
  }

  const given = new Map(modules.map((module) => [module.id, module.sessionsDone]));
  const claim = (module: PlanModule) =>
    (6 - module.confidence) / (given.get(module.id)! + 1);

  for (const day of days.toReversed()) {
    const tomorrow = nextDate(day.date);
    const examTomorrow = modules.filter((module) => module.examDate === tomorrow);
    const candidates =
      examTomorrow.length > 0
        ? examTomorrow
        : modules.filter((module) => module.examDate > day.date);
    if (candidates.length === 0) continue;

    const slots = Math.floor(
      (day.hours * 60) / (sessionMinutes + breakMinutes(sessionMinutes)),
    );
    const picked = new Map<PlanModule, number>();
    for (let slot = 0; slot < slots; slot++) {
      const module = candidates.reduce((best, next) =>
        claim(next) > claim(best) ? next : best,
      );
      given.set(module.id, given.get(module.id)! + 1);
      picked.set(module, (picked.get(module) ?? 0) + 1);
    }

    // One module at a time, soonest exam first.
    for (const module of candidates) {
      for (let i = 0; i < (picked.get(module) ?? 0); i++) {
        day.sessions.push({
          moduleId: module.id,
          name: module.name,
          task: !module.hasTopics
            ? 'notes'
            : examTomorrow.length > 0
              ? 'revise'
              : 'practice',
          topics: [],
        });
      }
    }
  }

  for (const { id, topicsLeft } of modules) {
    const own = days.flatMap((day) => day.sessions).filter((s) => s.moduleId === id);
    const learning = own.filter((session) => session.task !== 'revise');
    // Keep the day before free for revision unless there are too many topics left.
    const usable = learning.length >= topicsLeft.length ? learning : own;
    const groups = spread(topicsLeft, Math.min(usable.length, topicsLeft.length));
    groups.forEach((topics, index) => {
      usable[index]!.topics = topics;
    });
  }

  return days;
}
