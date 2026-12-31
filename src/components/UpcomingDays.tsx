import { nextDays, toDateKey } from '../lib/dates';

export function UpcomingDays({ today }: { today: Date }) {
  return (
    <section>
      <h2>Next two weeks</h2>
      <ol className="days">
        {nextDays(today, 14).map((day, index) => (
          <li key={toDateKey(day)} aria-current={index === 0 ? 'date' : undefined}>
            <time dateTime={toDateKey(day)}>
              <span>{day.toLocaleDateString('en-GB', { weekday: 'short' })}</span>
              <strong>{day.getDate()}</strong>
            </time>
          </li>
        ))}
      </ol>
    </section>
  );
}
