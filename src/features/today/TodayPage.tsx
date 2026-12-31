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
import { describeSession } from '../plan/planText';
import { listModules } from '../modules/moduleStore';

export function TodayPage() {
  const today = useToday();
  const modules = useLiveQuery(listModules);
  const schedule = useLiveQuery(getSchedule);

  const plan = useLiveQuery(() => getPlan(today), [today]);

  const planToday = plan?.days[0];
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
          <h2>{planToday ? "Today's sessions" : 'No study plan yet'}</h2>
          {planToday ? (
            <>
              {planToday.sessions.length > 0 ? (
                <ol className="cards">
                  {planToday.sessions.map((session, index) => (
                    <li key={index}>
                      <Link to={`/modules/${session.moduleId}`}>
                        <strong>{session.name}</strong>
                        <span>{describeSession(session)}</span>
                      </Link>
                    </li>
                  ))}
                </ol>
              ) : (
                <p>Nothing planned today.</p>
              )}
              <p className="hint">
                {planToday.sessions.length > 0 &&
                  `${plan.settings.sessionMinutes} minutes each, with a short break after. `}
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
      <InstallHelp />
    </Page>
  );
}
