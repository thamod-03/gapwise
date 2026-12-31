import { Dexie, type EntityTable } from 'dexie';

export type Confidence = 1 | 2 | 3 | 4 | 5;

export interface Module {
  id: string;
  name: string;
  confidence: Confidence;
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

export const db = new Dexie('gapwise') as Dexie & {
  modules: EntityTable<Module, 'id'>;
  topics: EntityTable<Topic, 'id'>;
  exams: EntityTable<Exam, 'moduleId'>;
};

// People have real data in this database. To change it, add a version; never edit an old one.
db.version(1).stores({
  modules: 'id',
  topics: 'id, moduleId',
});

db.version(2).stores({
  exams: 'moduleId',
});
