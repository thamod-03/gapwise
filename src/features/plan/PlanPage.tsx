import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { Link } from 'react-router';
import { Page } from '../../components/Page';
import { toneClass } from '../../lib/colours';
import { fromDateKey } from '../../lib/dates';
import { useSubmit } from '../../lib/useSubmit';
import { useToday } from '../../lib/useToday';
import type { PlanDay } from './planner';
import { getPlan, saveDayHours, saveStudyTime } from './planStore';
import { groupSessions } from './planText';

const hourChoices = Array.from({ length: 24 }, (_, i) => (i + 1) / 2);
const sessionChoices = [25, 50, 90];
const daysShownAtFirst = 14;

const hoursLabel = (hours: number) => (hours === 1 ? '1 hour' : `${hours} hours`);

const hourOptions = hourChoices.map((hours) => (
  <option key={hours} value={hours}>
    {hoursLabel(hours)}
  </option>
));

interface DayPlanProps {
  day: PlanDay;
  /** Whether this day has its own hours. */
  custom: boolean;
  colours: Record<string, number>;
}

function DayPlan({ day, custom, colours }: DayPlanProps) {
  const { error, submit } = useSubmit();
  const formatDate = (weekday: 'short' | 'long') =>
    fromDateKey(day.date).toLocaleDateString('en-GB', {
      weekday,
      day: 'numeric',
      month: 'long',
    });

  return (
    <li className="card">
      <div className="head">
        <h3>{formatDate('short')}</h3>
        <select
          aria-label={`Study time on ${formatDate('long')}`}
          value={custom ? day.hours : 'usual'}
          onChange={(event) => {
            const { value } = event.target;
            const hours = value === 'usual' ? null : Number(value);
            void submit(() => saveDayHours(day.date, hours));
          }}
        >
          <option value="usual">
            {custom ? 'Usual hours' : `Usual, ${day.hours} h`}
          </option>
          <option value={0}>Day off</option>
          {hourOptions}
        </select>
      </div>
      {error && <p role="alert">{error}</p>}
      {day.exams.map((name) => (
        <p key={name} className="exam-today">
          Exam: {name}
        </p>
      ))}
      {groupSessions(day.sessions).map((group) => (
        <p
          key={group.moduleId}
          className={`tinted ${toneClass(colours[group.moduleId])}`}
        >
          <strong>
            {group.name}, {group.count} {group.count === 1 ? 'session' : 'sessions'}
          </strong>
          <small>{group.work.join('; ')}</small>
        </p>
      ))}
      {day.sessions.length === 0 && <p>No study planned</p>}
    </li>
  );
}

export function PlanPage() {
  const today = useToday();
  const plan = useLiveQuery(() => getPlan(today), [today]);
  const [showAll, setShowAll] = useState(false);
  const { error, submit } = useSubmit();
  if (!plan) return <Page title="Plan" />;

  const { days, settings, undated, tooFull } = plan;
  const shown = showAll ? days : days.slice(0, daysShownAtFirst);

  return (
    <Page title="Plan">
      <section className="card">
        <h2>Your study time</h2>
        <div className="pair">
          <label>
            Normal day
            <select
              value={settings.hoursPerDay}
              onChange={(event) => {
                const hoursPerDay = Number(event.target.value);
                void submit(() => saveStudyTime({ hoursPerDay }));
              }}
            >
              {hourOptions}
            </select>
          </label>
          <label>
            Session length
            <select
              value={settings.sessionMinutes}
              onChange={(event) => {
                const sessionMinutes = Number(event.target.value);
                void submit(() => saveStudyTime({ sessionMinutes }));
              }}
            >
              {sessionChoices.map((minutes) => (
                <option key={minutes} value={minutes}>
                  {minutes} minutes
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="hint">
          Hours include short breaks. Exam days are planned at half.{' '}
          {days.length > 0 && <Link to="/calendar">Get reminders in your calendar</Link>}
        </p>
        {error && <p role="alert">{error}</p>}
      </section>
      {tooFull.length > 0 && (
        <p className="warning">
          Not enough time to cover every topic in {tooFull.join(', ')} before the exam.
          Add study hours, or tick off topics you can skip.
        </p>
      )}
      {undated.length > 0 && (
        <p>
          Not in the plan yet: {undated.join(', ')}.{' '}
          <Link to="/exams">Add exam dates</Link> to include them.
        </p>
      )}
      {days.length > 0 ? (
        <section>
          <h2>Day by day</h2>
          <ol className="stack plan">
            {shown.map((day) => (
              <DayPlan
                key={day.date}
                day={day}
                custom={day.date in settings.dayHours}
                colours={plan.colours}
              />
            ))}
          </ol>
          {shown.length < days.length && (
            <div className="actions">
              <button type="button" onClick={() => setShowAll(true)}>
                Show all {days.length} days
              </button>
            </div>
          )}
        </section>
      ) : (
        undated.length === 0 && (
          <p>
            <Link to="/modules">Add your modules</Link> and their exam dates to get a
            plan.
          </p>
        )
      )}
    </Page>
  );
}
