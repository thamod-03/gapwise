import type { Exam } from '../../db/db';
import { daysBetween, fromDateKey, toDateKey } from '../../lib/dates';

export function countdown(date: string, today: Date): string {
  const days = daysBetween(toDateKey(today), date);
  if (days < 0) return 'finished';
  if (days === 0) return 'today';
  return days === 1 ? 'tomorrow' : `in ${days} days`;
}

/** Such as "Tuesday 5 January at 09:00". */
export function describeDate({ date, time }: Exam): string {
  const day = fromDateKey(date).toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  return `${day}${time && ` at ${time}`}`;
}

/** Such as "Tuesday 5 January at 09:00, in 5 days (tentative)". */
export function describeExam(exam: Exam, today: Date): string {
  const when = `${describeDate(exam)}, ${countdown(exam.date, today)}`;
  return exam.confirmed ? when : `${when} (tentative)`;
}

/** The study time between one exam and the next. */
export function describeGap(previous: string, next: string): string {
  const days = daysBetween(previous, next);
  if (days === 0) return 'Same day';
  if (days === 1) return 'No free days between';
  return days === 2 ? '1 free day between' : `${days - 1} free days between`;
}
