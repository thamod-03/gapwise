import { nextDays, toDateKey } from '../lib/dates';

interface UpcomingDaysProps {
  today: Date;
  /** YYYY-MM-DD dates that have an exam. */
  examDates: string[];
}

export function UpcomingDays({ today, examDates }: UpcomingDaysProps) {
  return (
    <section className="card">
      <h2>Next two weeks</h2>
      <ol className="days">
        {nextDays(today, 14).map((day, index) => {
          const key = toDateKey(day);
          const hasExam = examDates.includes(key);
          return (
            <li
              key={key}
              className={hasExam ? 'exam' : undefined}
              aria-current={index === 0 ? 'date' : undefined}
            >
              <time dateTime={key}>
                <span>{day.toLocaleDateString('en-GB', { weekday: 'short' })}</span>
                <strong>{day.getDate()}</strong>
              </time>
              {hasExam && <span>Exam</span>}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
