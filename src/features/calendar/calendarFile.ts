import { fromDateKey, nextDays, toDateKey } from '../../lib/dates';
import type { NamedExam } from '../exams/examStore';
import type { PlanDay } from '../plan/planner';
import { groupSessions } from '../plan/planText';

/** Exam lengths are not known, so study on an exam day starts this long after it begins. */
const HOURS_AFTER_EXAM_STARTS = 3;

export interface CalendarSource {
  exams: NamedExam[];
  days: PlanDay[];
  /** When study starts on a normal day, as HH:MM. */
  startTime: string;
  now: Date;
}

const pad = (value: number) => String(value).padStart(2, '0');

const dateStamp = (date: Date) => toDateKey(date).replaceAll('-', '');

/** Local time without a zone, so events stay at the time shown in the app. */
const localStamp = (date: Date) =>
  `${dateStamp(date)}T${pad(date.getHours())}${pad(date.getMinutes())}00`;

const utcStamp = (date: Date) =>
  `${date.toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`;

const escapeText = (text: string) =>
  text.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');

/** Calendar files allow 75 bytes per line. Longer lines continue after a space. */
function fold(line: string): string {
  const encoder = new TextEncoder();
  const parts = [''];
  let bytes = 0;
  for (const character of line) {
    const size = encoder.encode(character).length;
    if (bytes + size > 74) {
      parts.push('');
      bytes = 0;
    }
    parts[parts.length - 1] += character;
    bytes += size;
  }
  return parts.join('\r\n ');
}

function at(date: string, time: string, extraHours = 0): Date {
  const [hours = 0, minutes = 0] = time.split(':').map(Number);
  const result = fromDateKey(date);
  result.setHours(hours + extraHours, minutes);
  return result;
}

interface CalendarEvent {
  uid: string;
  title: string;
  notes: string;
  when: string[];
  tentative?: boolean;
  /** How long before the start to alert, such as -PT10M. */
  alerts: string[];
}

function examEvent({ moduleId, name, date, time, confirmed }: NamedExam): CalendarEvent {
  const start = fromDateKey(date);
  return {
    uid: `exam-${moduleId}@gapwise`,
    title: `Exam: ${name}${confirmed ? '' : ' (tentative)'}`,
    notes: time
      ? 'Check your timetable for the end time and place.'
      : 'Time not known yet.',
    when: time
      ? [`DTSTART:${localStamp(at(date, time))}`]
      : [
          `DTSTART;VALUE=DATE:${dateStamp(start)}`,
          `DTEND;VALUE=DATE:${dateStamp(nextDays(start, 2)[1]!)}`,
        ],
    tentative: !confirmed,
    // All-day events start at midnight, so 15 hours before is 9 the previous morning.
    alerts: time ? ['-P1D', '-PT2H'] : ['-PT15H'],
  };
}

/** One block per study day, or null when it cannot be placed or has already begun. */
function studyEvent(day: PlanDay, source: CalendarSource): CalendarEvent | null {
  if (day.sessions.length === 0) return null;
  const examTimes = source.exams
    .filter((exam) => exam.date === day.date)
    .map((exam) => exam.time);
  if (examTimes.includes('')) return null;

  const start = [
    at(day.date, source.startTime),
    ...examTimes.map((time) => at(day.date, time, HOURS_AFTER_EXAM_STARTS)),
  ].reduce((latest, next) => (next > latest ? next : latest));
  if (start <= source.now) return null;

  const end = new Date(start.getTime() + day.hours * 3_600_000);
  const count = day.sessions.length;
  return {
    uid: `study-${day.date}@gapwise`,
    title: `Study: ${count} ${count === 1 ? 'session' : 'sessions'}`,
    notes: [
      ...groupSessions(day.sessions).map(
        (group) => `${group.name}: ${group.work.join('; ')}`,
      ),
      'Open Gapwise for the latest list.',
    ].join('\n'),
    when: [`DTSTART:${localStamp(start)}`, `DTEND:${localStamp(end)}`],
    alerts: ['-PT10M'],
  };
}

function writeEvent(event: CalendarEvent, now: Date): string[] {
  const title = escapeText(event.title);
  return [
    'BEGIN:VEVENT',
    `UID:${event.uid}`,
    `DTSTAMP:${utcStamp(now)}`,
    // Later files count as newer versions of the same events.
    `SEQUENCE:${Math.floor(now.getTime() / 60_000)}`,
    ...event.when,
    `SUMMARY:${title}`,
    `DESCRIPTION:${escapeText(event.notes)}`,
    `STATUS:${event.tentative ? 'TENTATIVE' : 'CONFIRMED'}`,
    ...event.alerts.flatMap((alert) => [
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${title}`,
      `TRIGGER:${alert}`,
      'END:VALARM',
    ]),
    'END:VEVENT',
  ];
}

/** An iCalendar file with the exams still to come and, if asked, a study block per day. */
export function calendarFile(source: CalendarSource, includeStudy: boolean): string {
  const { exams, days, now } = source;
  const events = [
    ...exams.filter((exam) => exam.date >= toDateKey(now)).map(examEvent),
    ...(includeStudy ? days.flatMap((day) => studyEvent(day, source) ?? []) : []),
  ];
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Gapwise//Study planner//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Gapwise',
    ...events.flatMap((event) => writeEvent(event, now)),
    'END:VCALENDAR',
  ];
  return lines.map((line) => `${fold(line)}\r\n`).join('');
}
