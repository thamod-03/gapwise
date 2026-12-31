import { describe, expect, it } from 'vitest';
import { db } from '../../db/db';
import { saveExam } from '../exams/examStore';
import {
  addModule,
  addTopics,
  deleteModule,
  listTopics,
  setTopicDone,
} from '../modules/moduleStore';
import { getPlan, saveDayHours, tickSession, untickSession } from './planStore';
import { describeSession } from './planText';

const date = '2026-12-31';
const now = new Date(2026, 11, 31, 10);
const tomorrow = new Date(2027, 0, 1, 10);

async function setUp(topics: string, examDate = '2027-01-03') {
  const id = await addModule({ name: 'Networks', confidence: 3 });
  if (topics) await addTopics(id, topics);
  await saveExam(id, { date: examDate, time: '', confirmed: true }, date);
  return id;
}

const work = async (at = now) =>
  (await getPlan(at)).today.map(
    (session) => `${session.doneId ? 'x ' : ''}${describeSession(session)}`,
  );

async function tick(slot: number, at = now) {
  const day = at === now ? date : '2027-01-01';
  await tickSession(day, slot, (await getPlan(at)).today[slot]!);
}

describe('ticking sessions', () => {
  it('leaves the rest of the plan as it was, whatever the order', async () => {
    // More topics than sessions, so some sessions hold two.
    await setUp(Array.from({ length: 22 }, (_, i) => `T${i}`).join('\n'));
    const listBefore = await work();
    const laterBefore = (await getPlan(now)).days.slice(1);

    for (const slot of [4, 0, 2]) await tick(slot);

    expect(await work()).toEqual(
      listBefore.map((text, slot) => ([0, 2, 4].includes(slot) ? `x ${text}` : text)),
    );
    expect((await getPlan(now)).days.slice(1)).toEqual(laterBefore);
  });

  it('ticks the one chosen among identical sessions', async () => {
    await setUp('');
    await tick(3);
    const done = (await getPlan(now)).today.map(
      (session) => session.doneId !== undefined,
    );
    expect(done).toEqual([false, false, false, true, false, false]);
  });

  it('ticks the topics too, and unticking undoes both', async () => {
    const id = await setUp('Routing\nSwitching');
    await tick(0);
    expect((await listTopics(id)).map((topic) => topic.done)).toEqual([true, false]);

    await untickSession((await getPlan(now)).today[0]!.doneId!);
    expect((await listTopics(id)).map((topic) => topic.done)).toEqual([false, false]);
    expect(await db.doneSessions.count()).toBe(0);
  });
});

describe('the next day', () => {
  it('plans missed topics again and leaves out finished ones', async () => {
    await setUp('Routing\nSwitching\nWireless');
    await tick(1);
    expect((await work(tomorrow)).slice(0, 2)).toEqual(['Routing', 'Wireless']);
  });

  it('plans a topic again if it was unticked on its module', async () => {
    const id = await setUp('Routing');
    await tick(0);
    await setTopicDone((await listTopics(id))[0]!.id, false);
    expect((await work(tomorrow))[0]).toBe('Routing');
  });
});

describe('when the plan changes after a tick', () => {
  it('keeps finished sessions within the new hours', async () => {
    await setUp('Routing\nSwitching');
    await tick(0);
    await tick(5);
    await saveDayHours(date, 3);

    const list = await work();
    expect(list).toHaveLength(3);
    expect(list.filter((text) => text.startsWith('x '))).toHaveLength(2);
    expect(list).toContain('Switching');
  });

  it('still shows finished work on a day turned into a day off', async () => {
    await setUp('Routing');
    await tick(0);
    await saveDayHours(date, 0);
    expect(await work()).toEqual(['x Routing']);
  });
});

it('deletes finished sessions with their module', async () => {
  const id = await setUp('Routing');
  await tick(0);
  await deleteModule(id);
  expect(await db.doneSessions.count()).toBe(0);
});

it('warns when topics do not fit before the exam', async () => {
  await setUp('Routing', '2027-01-01');
  expect((await getPlan(now)).tooFull).toEqual([]);
  await saveDayHours(date, 0);
  expect((await getPlan(now)).tooFull).toEqual(['Networks']);
});
