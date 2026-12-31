import { expect, it } from 'vitest';
import { saveExam } from '../exams/examStore';
import { addModule, addTopics, listTopics, setTopicDone } from '../modules/moduleStore';
import { getPlan, saveDayHours, saveStudyTime } from './planStore';

const now = new Date(2026, 11, 31, 10);

it('follows changes to topics, exam dates and hours', async () => {
  const id = await addModule({ name: 'Networks', confidence: 3 });
  await addTopics(id, 'Routing\nSwitching');
  const setExam = (date: string) =>
    saveExam(id, { date, time: '', confirmed: false }, '2026-12-31');
  await setExam('2027-01-03');

  const [routing] = await listTopics(id);
  await setTopicDone(routing!.id, true);
  let plan = await getPlan(now);
  expect(plan.days.flatMap((day) => day.sessions).flatMap((s) => s.topics)).toMatchObject(
    [{ name: 'Switching' }],
  );

  await setExam('2027-01-06');
  await saveStudyTime({ hoursPerDay: 4 });
  await saveDayHours('2027-01-01', 0);
  plan = await getPlan(now);
  expect(plan.days.map((day) => day.sessions.length)).toEqual([4, 0, 4, 4, 4, 4, 0]);

  await saveDayHours('2027-01-01', null);
  expect((await getPlan(now)).days[1]?.sessions).toHaveLength(4);
});

it('starts at 6 hours a day and names modules without a date', async () => {
  await addModule({ name: 'Networks', confidence: 3 });
  const plan = await getPlan(now);

  expect(plan).toMatchObject({ days: [], undated: ['Networks'] });
  expect(plan.settings).toMatchObject({ hoursPerDay: 6, sessionMinutes: 50 });
});
