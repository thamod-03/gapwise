import {
  db,
  type DoneSession,
  type Exam,
  type Module,
  type StudySettings,
  type Topic,
} from '../../db/db';
import { COLOUR_COUNT, fillColours } from '../../lib/colours';
import { InputError } from '../../lib/errors';

/** Raise this when the file's shape changes, and keep reading the older shapes. */
const FORMAT = 1;

export interface Backup {
  app: 'gapwise';
  format: number;
  /** When it was made, as an ISO timestamp. */
  savedAt: string;
  modules: Module[];
  topics: Topic[];
  exams: Exam[];
  settings: StudySettings[];
  doneSessions: DoneSession[];
}

const tables = [db.modules, db.topics, db.exams, db.settings, db.doneSessions];

export function createBackup(): Promise<Backup> {
  return db.transaction('r', tables, async () => ({
    app: 'gapwise' as const,
    format: FORMAT,
    savedAt: new Date().toISOString(),
    modules: await db.modules.toArray(),
    topics: await db.topics.toArray(),
    exams: await db.exams.toArray(),
    settings: await db.settings.toArray(),
    doneSessions: await db.doneSessions.toArray(),
  }));
}

/** Replaces everything on this device. If any part fails, nothing changes. */
export function restoreBackup(backup: Backup): Promise<void> {
  return db.transaction('rw', tables, async () => {
    await Promise.all(tables.map((table) => table.clear()));
    await db.modules.bulkAdd(fillColours(backup.modules));
    await db.topics.bulkAdd(backup.topics);
    await db.exams.bulkAdd(backup.exams);
    await db.settings.bulkAdd(backup.settings);
    await db.doneSessions.bulkAdd(backup.doneSessions);
  });
}

type Check = (value: unknown) => boolean;

const text: Check = (value) => typeof value === 'string';
const filled: Check = (value) => typeof value === 'string' && value.trim() !== '';
const flag: Check = (value) => typeof value === 'boolean';
const matches =
  (pattern: RegExp): Check =>
  (value) =>
    typeof value === 'string' && pattern.test(value);
const between =
  (min: number, max: number): Check =>
  (value) =>
    typeof value === 'number' && value >= min && value <= max;
const oneOf =
  (...allowed: unknown[]): Check =>
  (value) =>
    allowed.includes(value);
const listOf =
  (check: Check): Check =>
  (value) =>
    Array.isArray(value) && value.every(check);

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const optional =
  (check: Check): Check =>
  (value) =>
    value === undefined || check(value);

const clock = /^([01]\d|2[0-3]):[0-5]\d$/;
const date = matches(/^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/);

/** Every field of every table. Rows are rebuilt from these, so nothing else gets in. */
const fields = {
  modules: {
    id: filled,
    name: filled,
    confidence: oneOf(1, 2, 3, 4, 5),
    // Missing in backups made before modules had colours.
    colour: optional(oneOf(...Array(COLOUR_COUNT).keys())),
  },
  topics: {
    id: filled,
    moduleId: filled,
    name: filled,
    done: flag,
    position: between(0, 1e9),
  },
  exams: {
    moduleId: filled,
    date,
    time: (value: unknown) => value === '' || matches(clock)(value),
    confirmed: flag,
  },
  settings: {
    id: oneOf('study'),
    hoursPerDay: between(0.5, 24),
    sessionMinutes: between(5, 240),
    startTime: optional(matches(clock)),
    dayHours: (value: unknown) =>
      isObject(value) &&
      Object.entries(value).every(([day, hours]) => date(day) && between(0, 24)(hours)),
  },
  doneSessions: {
    id: filled,
    date,
    moduleId: filled,
    topicIds: listOf(text),
    task: oneOf('notes', 'practice', 'revise'),
    slot: between(0, 1000),
  },
} satisfies Record<string, Record<string, Check>>;

function readRows(rows: unknown, checks: Record<string, Check>): unknown[] | null {
  if (!Array.isArray(rows)) return null;
  const valid = rows.every(
    (row) =>
      isObject(row) &&
      Object.entries(checks).every(([field, check]) => check(row[field])),
  );
  if (!valid) return null;
  return rows.map((row) =>
    Object.fromEntries(
      Object.keys(checks)
        .filter((field) => row[field] !== undefined)
        .map((field) => [field, row[field]]),
    ),
  );
}

/** Reads a backup file's text, refusing anything that could break the app. */
export function parseBackup(fileText: string): Backup {
  let data: unknown;
  try {
    data = JSON.parse(fileText);
  } catch {
    data = null;
  }
  if (!isObject(data) || data.app !== 'gapwise' || typeof data.format !== 'number') {
    throw new InputError('That is not a Gapwise backup file.');
  }
  if (data.format > FORMAT) {
    throw new InputError(
      'That backup is from a newer version of Gapwise. Update the app, then try again.',
    );
  }

  const source = data;
  const rows = Object.entries(fields).map(
    ([table, checks]) => [table, readRows(source[table], checks)] as const,
  );
  const savedAt = source.savedAt;
  if (
    typeof savedAt !== 'string' ||
    Number.isNaN(Date.parse(savedAt)) ||
    rows.some(([, list]) => list === null)
  ) {
    throw new InputError('That backup file is damaged, so nothing was changed.');
  }
  return {
    app: 'gapwise',
    format: FORMAT,
    savedAt,
    ...Object.fromEntries(rows),
  } as Backup;
}
