import { Dexie, type EntityTable } from 'dexie';
import { fillColours } from '../lib/colours';

export type Confidence = 1 | 2 | 3 | 4 | 5;

export interface Module {
  id: string;
  name: string;
  confidence: Confidence;
  /** Which of the app's module colours it uses, from 0. */
  colour: number;
}

export interface Topic {
  id: string;
  moduleId: string;
  name: string;
  done: boolean;
  /** Order within the module, lowest first. */
  position: number;
}

/** A module has at most one exam. */
export interface Exam {
  moduleId: string;
  /** Local date as YYYY-MM-DD. */
  date: string;
  /** 24-hour HH:MM, or empty when not known yet. */
  time: string;
  confirmed: boolean;
}

/** One row, saved the first time a setting is changed. */
export interface StudySettings {
  id: 'study';
  hoursPerDay: number;
  sessionMinutes: number;
  /** Hours for single days, by YYYY-MM-DD. */
  dayHours: Record<string, number>;
  /** When study starts, as HH:MM. Missing in rows saved before calendar export. */
  startTime?: string;
}

/** A study session the person ticked off. */
export interface DoneSession {
  id: string;
  /** Local date as YYYY-MM-DD. */
  date: string;
  moduleId: string;
  /** Topics it covered. Empty for past papers, revision and notes. */
  topicIds: string[];
  task: 'notes' | 'practice' | 'revise';
  /** Its place on that day's list, to tell similar sessions apart. */
  slot: number;
}

export const db = new Dexie('gapwise') as Dexie & {
  modules: EntityTable<Module, 'id'>;
  topics: EntityTable<Topic, 'id'>;
  exams: EntityTable<Exam, 'moduleId'>;
  settings: EntityTable<StudySettings, 'id'>;
  doneSessions: EntityTable<DoneSession, 'id'>;
};

// People have real data in this database. To change it, add a version; never edit an old one.
db.version(1).stores({
  modules: 'id',
  topics: 'id, moduleId',
});

db.version(2).stores({
  exams: 'moduleId',
});

db.version(3).stores({
  topics: 'id, moduleId, position',
  settings: 'id',
});

db.version(4).stores({
  doneSessions: 'id, date, moduleId',
});

// Gives modules saved before colours existed one each.
db.version(5).upgrade(async (transaction) => {
  const modules = transaction.table<Module>('modules');
  await modules.bulkPut(fillColours(await modules.toArray()));
});
