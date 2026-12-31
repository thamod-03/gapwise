import { describe, expect, it } from 'vitest';
import { db } from '../../db/db';
import { saveExam } from '../exams/examStore';
import { addModule, addTopics } from '../modules/moduleStore';
import { getPlan, saveDayHours, tickSession } from '../plan/planStore';
import { createBackup, parseBackup, restoreBackup } from './backup';

const today = '2026-12-31';
const now = new Date(2026, 11, 31, 10);

async function fillEverything() {
  const id = await addModule({ name: 'Networks', confidence: 2 });
  await addTopics(id, 'Routing\nSwitching');
  await saveExam(id, { date: '2027-01-05', time: '09:00', confirmed: true }, today);
  await saveDayHours('2027-01-01', 0);
  await tickSession(today, 0, (await getPlan(now)).today[0]!);
  return createBackup();
}

const parse = (value: unknown) => parseBackup(JSON.stringify(value));

describe('backup', () => {
  it('brings everything back after the data is lost', async () => {
    const backup = await fillEverything();
    const plan = await getPlan(now);
    await Promise.all(db.tables.map((table) => table.clear()));

    await restoreBackup(parse(backup));
    expect(await getPlan(now)).toEqual(plan);
    expect({ ...(await createBackup()), savedAt: backup.savedAt }).toEqual(backup);
  });

  it('covers every table in the database', async () => {
    const backup = await createBackup();
    expect(Object.keys(backup)).toEqual(
      expect.arrayContaining(db.tables.map((table) => table.name)),
    );
  });

  it('replaces what is there instead of mixing the two', async () => {
    const backup = await fillEverything();
    await addModule({ name: 'Added later', confidence: 3 });
    await restoreBackup(parse(backup));

    expect((await db.modules.toArray()).map((module) => module.name)).toEqual([
      'Networks',
    ]);
  });

  it('changes nothing when a restore fails partway', async () => {
    const backup = await fillEverything();
    const twice = { ...backup, topics: [...backup.topics, backup.topics[0]!] };
    await expect(restoreBackup(parse(twice))).rejects.toThrow();

    expect({ ...(await createBackup()), savedAt: backup.savedAt }).toEqual(backup);
  });
});

describe('parseBackup', () => {
  it.each(['', 'hello', '[]', 'null', '{"app":"other","format":1}'])(
    'refuses an unrelated file: %s',
    (fileText) => {
      expect(() => parseBackup(fileText)).toThrow('not a Gapwise backup');
    },
  );

  it('asks for an update when the backup is newer than the app', () => {
    expect(() => parse({ app: 'gapwise', format: 99 })).toThrow('newer version');
  });

  it('refuses damaged data', async () => {
    const good = await fillEverything();
    const [exam] = good.exams;
    const [settings] = good.settings;
    const damaged = [
      { ...good, modules: undefined },
      { ...good, modules: [{ ...good.modules[0], confidence: 9 }] },
      { ...good, modules: [null] },
      { ...good, exams: [{ ...exam, date: '9999-12-31' }] },
      { ...good, exams: [{ ...exam, time: '9am' }] },
      { ...good, settings: [{ ...settings, sessionMinutes: 0 }] },
      { ...good, settings: [{ ...settings, dayHours: { '2027-01-01': 'lots' } }] },
      { ...good, settings: [{ ...settings, startTime: '25:00' }] },
      { ...good, savedAt: 'yesterday' },
    ];
    for (const file of damaged) expect(() => parse(file)).toThrow('damaged');
  });

  it('reads backups made before the start time was a setting', async () => {
    const good = await fillEverything();
    const settings = { id: 'study', hoursPerDay: 4, sessionMinutes: 50, dayHours: {} };
    await restoreBackup(parse({ ...good, settings: [settings] }));
    expect((await getPlan(now)).settings).toEqual({ ...settings, startTime: '09:00' });
  });

  it('gives modules a colour when an older backup has none', async () => {
    const good = await fillEverything();
    const modules = ['a', 'b'].map((id) => ({ id, name: id, confidence: 3 }));
    await restoreBackup(parse({ ...good, modules }));
    expect((await db.modules.toArray()).map((module) => module.colour)).toEqual([0, 1]);
  });

  it('leaves out fields it does not know', async () => {
    const good = await fillEverything();
    const parsed = parse({ ...good, modules: [{ ...good.modules[0], extra: 1 }] });
    expect(parsed.modules).toEqual(good.modules);
  });
});
