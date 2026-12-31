import { useLiveQuery } from 'dexie-react-hooks';
import { Link } from 'react-router';
import { InstallHelp } from '../../components/InstallHelp';
import { Page } from '../../components/Page';
import { UpcomingDays } from '../../components/UpcomingDays';
import { toDateKey } from '../../lib/dates';
import { useToday } from '../../lib/useToday';
import { getSchedule } from '../exams/examStore';
import { describeExam } from '../exams/examText';
import { listModules } from '../modules/moduleStore';

export function TodayPage() {
  const today = useToday();
  const modules = useLiveQuery(listModules);
  const schedule = useLiveQuery(getSchedule);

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
      {modules && (
        <section>
          <h2>No study plan yet</h2>
          {weakest ? (
            <p>
              Daily plans are the next feature to be built. Until then, start with{' '}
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
