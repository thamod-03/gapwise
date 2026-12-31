import ICAL from 'ical.js';
import { describe, expect, it } from 'vitest';
import type { NamedExam } from '../exams/examStore';
import type { PlanDay } from '../plan/planner';
import { calendarFile } from './calendarFile';

const exam = (name: string, date: string, time = '', confirmed = true): NamedExam => ({
  moduleId: name,
  name,
  colour: 0,
  date,
  time,
  confirmed,
});

const day = (date: string, hours = 6): PlanDay => ({
  date,
  hours,
  exams: [],
  sessions: [{ moduleId: 'm', name: 'Networks', task: 'practice', topics: [] }],
});

const now = new Date(2026, 11, 31, 10);

function make(
  exams: NamedExam[],
  days: PlanDay[] = [],
  startTime = '09:00',
  study = true,
) {
  return calendarFile({ exams, days, startTime, now }, study);
}

/** Reads the file back with a separate calendar library. */
function read(file: string) {
  return new ICAL.Component(ICAL.parse(file))
    .getAllSubcomponents('vevent')
    .map((event) => ({
      title: event.getFirstPropertyValue('summary'),
      notes: event.getFirstPropertyValue('description'),
      status: event.getFirstPropertyValue('status'),
      start: String(event.getFirstPropertyValue('dtstart')),
      end: String(event.getFirstPropertyValue('dtend')),
      alerts: event
        .getAllSubcomponents('valarm')
        .map((alarm) => String(alarm.getFirstPropertyValue('trigger'))),
    }));
}

describe('calendarFile', () => {
  it('writes exams with and without a time', () => {
    const events = read(
      make([
        exam('Networks', '2027-01-05', '09:00'),
        exam('Maths', '2027-01-31', '', false),
      ]),
    );
    expect(events).toMatchObject([
      {
        title: 'Exam: Networks',
        status: 'CONFIRMED',
        start: '2027-01-05T09:00:00',
        alerts: ['-P1D', '-PT2H'],
      },
      {
        title: 'Exam: Maths (tentative)',
        status: 'TENTATIVE',
        start: '2027-01-31',
        end: '2027-02-01',
        alerts: ['-PT15H'],
      },
    ]);
  });

  it('writes a study block a day, even past midnight', () => {
    const [block] = read(make([], [day('2027-01-01')], '20:30'));
    expect(block).toMatchObject({
      title: 'Study: 1 session',
      start: '2027-01-01T20:30:00',
      end: '2027-01-02T02:30:00',
      alerts: ['-PT10M'],
    });
    expect(block?.notes).toContain('Networks: Past papers and weak spots');
  });

  it('moves study after an exam, and leaves it out when the exam has no time', () => {
    const days = [day('2027-01-05', 3), day('2027-01-06', 3), day('2027-01-07', 3)];
    const exams = [
      exam('A', '2027-01-05', '13:00'),
      exam('B', '2027-01-06', '09:00'),
      exam('C', '2027-01-07'),
    ];
    const study = read(make(exams, days, '15:00')).filter((event) =>
      String(event.title).startsWith('Study'),
    );
    expect(study.map((event) => event.start)).toEqual([
      '2027-01-05T16:00:00',
      '2027-01-06T15:00:00',
    ]);
  });

  it('leaves out finished exams, days off and a block that has begun', () => {
    const dayOff = { ...day('2027-01-01'), sessions: [] };
    const days = [day('2026-12-31'), dayOff];
    expect(read(make([exam('Old', '2026-12-30')], days, '09:00'))).toEqual([]);
    expect(read(make([], days, '18:00'))).toHaveLength(1);
  });

  it('can hold only exams', () => {
    const file = make([exam('A', '2027-01-05')], [day('2027-01-01')], '09:00', false);
    expect(read(file).map((event) => event.title)).toEqual(['Exam: A']);
  });

  it('keeps awkward names intact and lines short enough', () => {
    const name = `Maths; logic, sets \\ proofs ${'ගණිතය '.repeat(20).trim()} 📐`;
    const file = make([exam(name, '2027-01-05')]);

    expect(read(file)[0]?.title).toBe(`Exam: ${name}`);
    const sizes = file.split('\r\n').map((line) => new TextEncoder().encode(line).length);
    expect(Math.max(...sizes)).toBeLessThanOrEqual(75);
  });
});
