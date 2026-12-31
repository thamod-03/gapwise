import { useLiveQuery } from 'dexie-react-hooks';
import { Link } from 'react-router';
import { InstallHelp } from '../../components/InstallHelp';
import { Page } from '../../components/Page';
import { UpcomingDays } from '../../components/UpcomingDays';
import { toDateKey } from '../../lib/dates';
import { useToday } from '../../lib/useToday';
import { getSchedule } from '../exams/examStore';
import { describeExam } from '../exams/examText';
import { getPlan } from '../plan/planStore';
import { listModules } from '../modules/moduleStore';
import { SessionItem } from './SessionItem';

export function TodayPage() {
  const today = useToday();
  const modules = useLiveQuery(listModules);
  const schedule = useLiveQuery(getSchedule);

  const plan = useLiveQuery(() => getPlan(today), [today]);

  const hasPlan = plan !== undefined && plan.days.length > 0;
  const sessions = plan?.today ?? [];
  const doneCount = sessions.filter((session) => session.doneId).length;
  const weakest = modules?.[0];
  const exams = schedule?.exams ?? [];
  const nextExam = exams.find((exam) => exam.date >= toDateKey(today));

  return (
    <Page
      title={today.toLocaleDateString('en-GB', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
      })}
    >
      <UpcomingDays today={today} examDates={exams.map((exam) => exam.date)} />
      {weakest && schedule && (
        <section>
          <h2>Next exam</h2>
          {nextExam ? (
            <p>
              <Link to={`/modules/${nextExam.moduleId}`}>{nextExam.name}</Link>,{' '}
              {describeExam(nextExam, today)}
            </p>
          ) : (
            <p>
              No exams coming up. <Link to="/exams">Add your exam dates</Link>, even rough
              ones.
            </p>
          )}
        </section>
      )}
      {modules && plan && (
        <section>
          <h2>{hasPlan ? "Today's sessions" : 'No study plan yet'}</h2>
          {hasPlan ? (
            <>
              {sessions.length > 0 ? (
                <>
                  <p id="progress">
                    {doneCount === sessions.length
                      ? `All ${sessions.length} done for today`
                      : `${doneCount} of ${sessions.length} done`}
                  </p>
                  <progress
                    aria-labelledby="progress"
                    max={sessions.length}
                    value={doneCount}
                  />
                  <ol className="sessions">
                    {sessions.map((session, slot) => (
                      <SessionItem
                        key={slot}
                        session={session}
                        slot={slot}
                        date={toDateKey(today)}
                      />
                    ))}
                  </ol>
                </>
              ) : (
                <p>Nothing planned today.</p>
              )}
              <p className="hint">
                {sessions.length > 0 &&
                  `${plan.settings.sessionMinutes} minutes each, with a short break after. Anything you miss moves to a later day. `}
                <Link to="/plan">See the full plan</Link>
              </p>
            </>
          ) : weakest ? (
            <p>
              The plan needs an exam date. Until then, start with{' '}
              <Link to={`/modules/${weakest.id}`}>{weakest.name}</Link>, where your
              confidence is lowest.
            </p>
          ) : (
            <p>
              Start by <Link to="/modules">adding your modules</Link>.
            </p>
          )}
        </section>
      )}
      <section>
        <h2>Keep your data safe</h2>
        <p>
          Everything is saved only on this device.{' '}
          <Link to="/backup">Back up or restore</Link>
        </p>
      </section>
      <InstallHelp />
    </Page>
  );
}
