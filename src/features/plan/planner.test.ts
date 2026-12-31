import { describe, expect, it } from 'vitest';
import { buildPlan, type PlanDay, type PlanModule, type StudyTime } from './planner';

const today = '2026-12-31';
const time: StudyTime = { hoursPerDay: 6, sessionMinutes: 50, dayHours: {} };

const exam = (name: string, examDate: string, extra: Partial<PlanModule> = {}) => ({
  id: name,
  name,
  confidence: 3,
  examDate,
  hasTopics: true,
  topicsLeft: [],
  sessionsDone: 0,
  ...extra,
});

const topics = (...list: string[]) => list.map((name) => ({ id: name, name }));

const names = (day?: PlanDay) => day?.sessions.map((session) => session.name);
const sessionsFor = (plan: PlanDay[], name: string) =>
  plan.flatMap((day) => day.sessions).filter((session) => session.name === name);

describe('buildPlan', () => {
  it('is empty without an upcoming exam', () => {
    expect(buildPlan([], time, today)).toEqual([]);
    expect(buildPlan([exam('A', '2026-12-30')], time, today)).toEqual([]);
  });

  it('covers today to the last exam, with half a day on exam days', () => {
    const plan = buildPlan(
      [exam('A', '2027-01-02'), exam('B', '2027-01-04')],
      time,
      today,
    );

    expect(plan.map((day) => [day.date, day.sessions.length])).toEqual([
      ['2026-12-31', 6],
      ['2027-01-01', 6],
      ['2027-01-02', 3],
      ['2027-01-03', 6],
      ['2027-01-04', 0],
    ]);
    expect(plan[2]?.exams).toEqual(['A']);
  });

  it('keeps the day before an exam for that module', () => {
    const weak = exam('B', '2027-01-09', { confidence: 1 });
    const plan = buildPlan(
      [exam('A', '2027-01-04', { confidence: 5 }), weak],
      time,
      today,
    );
    const before = plan.find((day) => day.date === '2027-01-03');

    expect(new Set(names(before))).toEqual(new Set(['A']));
    expect(before?.sessions[0]?.task).toBe('revise');
  });

  it('shares the day before when two exams are on one day', () => {
    const plan = buildPlan(
      [exam('A', '2027-01-01'), exam('B', '2027-01-01')],
      time,
      today,
    );
    expect(names(plan[0])).toEqual(['A', 'A', 'A', 'B', 'B', 'B']);
  });

  it('gives weaker modules more time', () => {
    const plan = buildPlan(
      [
        exam('Strong', '2027-01-10', { confidence: 5 }),
        exam('Weak', '2027-01-10', { confidence: 1 }),
      ],
      time,
      today,
    );
    const weak = sessionsFor(plan, 'Weak').length;
    expect(weak).toBeGreaterThan(3 * sessionsFor(plan, 'Strong').length);
  });

  it('puts the closer exam first when both are equally weak', () => {
    const plan = buildPlan(
      [exam('Soon', '2027-01-04'), exam('Late', '2027-01-08')],
      time,
      today,
    );
    const early = plan.slice(0, 3).flatMap((day) => names(day)!);

    expect(early.filter((name) => name === 'Soon').length).toBeGreaterThan(
      early.length / 2,
    );
  });

  it('makes up for sessions missed on earlier days', () => {
    const plan = buildPlan(
      [
        exam('Kept up', '2027-01-06', { sessionsDone: 10 }),
        exam('Missed', '2027-01-06', { sessionsDone: 2 }),
      ],
      time,
      today,
    );
    const extra =
      sessionsFor(plan, 'Missed').length - sessionsFor(plan, 'Kept up').length;
    expect(extra).toBe(8);
  });

  it('plans topics once each, in order, and keeps the last day for revision', () => {
    const topicsLeft = topics('1', '2', '3', '4');
    const plan = buildPlan([exam('A', '2027-01-02', { topicsLeft })], time, today);

    expect(plan[0]?.sessions.flatMap((session) => session.topics)).toEqual(topicsLeft);
    expect(plan[1]?.sessions.every((session) => session.topics.length === 0)).toBe(true);
  });

  it('spreads topics evenly when there are more than sessions', () => {
    const topicsLeft = topics(...Array.from({ length: 20 }, (_, i) => `T${i}`));
    const plan = buildPlan([exam('A', '2027-01-02', { topicsLeft })], time, today);
    const sizes = sessionsFor(plan, 'A').map((session) => session.topics.length);

    expect(sizes).toHaveLength(12);
    expect(Math.max(...sizes) - Math.min(...sizes)).toBeLessThanOrEqual(1);
  });

  it('uses the hours set for one day, including on an exam day', () => {
    const dayHours = { '2026-12-31': 0, '2027-01-01': 2, '2027-01-02': 6 };
    const plan = buildPlan(
      [exam('A', '2027-01-02'), exam('B', '2027-01-04')],
      { ...time, dayHours },
      today,
    );
    expect(plan.map((day) => day.sessions.length)).toEqual([0, 2, 6, 6, 0]);
  });

  it('fits sessions and their breaks into the hours', () => {
    const count = (sessionMinutes: number) =>
      buildPlan([exam('A', '2027-01-01')], { ...time, sessionMinutes }, today)[0]!
        .sessions.length;
    expect([count(25), count(50), count(90)]).toEqual([12, 6, 3]);
  });

  it('holds its rules for many different timetables', () => {
    let seed = 7;
    const random = (max: number) => (seed = (seed * 48271) % 2147483647) % max;

    for (let round = 0; round < 300; round++) {
      const modules = Array.from({ length: 1 + random(7) }, (_, i) =>
        exam(`M${i}`, `2027-01-${String(1 + random(20)).padStart(2, '0')}`, {
          confidence: 1 + random(5),
          topicsLeft: topics(
            ...Array.from({ length: random(15) }, (_, t) => `M${i}-${t}`),
          ),
        }),
      );
      const plan = buildPlan(modules, time, today);

      for (const module of modules) {
        const before = plan.filter((day) => day.date < module.examDate);
        const planned = sessionsFor(before, module.name);
        // Every module gets time, every topic is planned once, and nothing comes too late.
        expect(planned.length).toBeGreaterThan(0);
        expect(planned.flatMap((session) => session.topics)).toEqual(module.topicsLeft);
        expect(planned).toHaveLength(sessionsFor(plan, module.name).length);
      }
    }
  });
});
