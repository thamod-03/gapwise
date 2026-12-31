import { describe, expect, it } from 'vitest';
import { db } from '../../db/db';
import { addModule, deleteModule } from '../modules/moduleStore';
import { deleteExam, getSchedule, saveExam } from './examStore';
import { describeExam, describeGap } from './examText';

const today = '2026-12-31';
const newModule = (name: string) => addModule({ name, confidence: 3 });

describe('schedule', () => {
  it('orders by date, then time with unknown times last, and lists undated modules', async () => {
    const [a, b, c, d] = await Promise.all(['A', 'B', 'C', 'D'].map(newModule));
    await newModule('E');
    await saveExam(a!, { date: '2027-01-06', time: '', confirmed: false }, today);
    await saveExam(b!, { date: '2027-01-06', time: '13:00', confirmed: false }, today);
    await saveExam(c!, { date: '2027-01-06', time: '09:00', confirmed: true }, today);
    await saveExam(d!, { date: '2027-01-04', time: '', confirmed: false }, today);

    const { exams, undated } = await getSchedule();
    expect(exams.map((exam) => exam.name)).toEqual(['D', 'C', 'B', 'A']);
    expect(undated.map((module) => module.name)).toEqual(['E']);
  });

  it('replaces the date when it changes, and can remove it', async () => {
    const id = await newModule('Networks');
    await saveExam(id, { date: '2027-01-06', time: '', confirmed: false }, today);
    await saveExam(id, { date: '2027-01-08', time: '09:00', confirmed: true }, today);
    expect((await getSchedule()).exams).toMatchObject([
      { date: '2027-01-08', time: '09:00', confirmed: true },
    ]);

    await deleteExam(id);
    expect((await getSchedule()).undated).toHaveLength(1);
  });

  it('needs a date that has not passed, and allows today', async () => {
    const id = await newModule('Networks');
    const save = (date: string) =>
      saveExam(id, { date, time: '', confirmed: false }, today);

    await expect(save('')).rejects.toThrow('Choose a date');
    await expect(save('2026-01-06')).rejects.toThrow('passed');
    await expect(save('9999-01-06')).rejects.toThrow('years away');
    await save(today);
    expect(await db.exams.count()).toBe(1);
  });

  it('deletes the exam with its module', async () => {
    const id = await newModule('Networks');
    await saveExam(id, { date: '2027-01-06', time: '', confirmed: false }, today);
    await deleteModule(id);

    expect(await db.exams.count()).toBe(0);
  });
});

describe('text', () => {
  // Late evening, to catch counting by hours instead of calendar days.
  const now = new Date(2026, 11, 31, 23, 30);
  const exam = { moduleId: 'm', date: '2027-01-05', time: '09:00', confirmed: true };

  it('describes when an exam is', () => {
    expect(describeExam(exam, now)).toBe('Tuesday 5 January at 09:00, in 5 days');
    expect(describeExam({ ...exam, date: '2027-01-01', time: '' }, now)).toBe(
      'Friday 1 January, tomorrow',
    );
    expect(describeExam({ ...exam, date: '2026-12-31' }, now)).toContain(', today');
    expect(describeExam({ ...exam, confirmed: false }, now)).toContain('(tentative)');
  });

  it.each([
    ['2027-01-05', 'Same day'],
    ['2027-01-06', 'No free days between'],
    ['2027-01-07', '1 free day between'],
    ['2027-01-09', '3 free days between'],
  ])('describes the gap from 5 January to %s', (next, text) => {
    expect(describeGap('2027-01-05', next)).toBe(text);
  });

  it('counts whole days across a clock change', () => {
    expect(describeGap('2027-03-27', '2027-03-29')).toBe('1 free day between');
  });
});
