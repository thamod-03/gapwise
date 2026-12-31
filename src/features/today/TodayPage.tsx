import { useLiveQuery } from 'dexie-react-hooks';
import { Link } from 'react-router';
import { InstallHelp } from '../../components/InstallHelp';
import { Page } from '../../components/Page';
import { UpcomingDays } from '../../components/UpcomingDays';
import { useToday } from '../../lib/useToday';
import { listModules } from '../modules/moduleStore';

export function TodayPage() {
  const today = useToday();
  const modules = useLiveQuery(listModules);
  const weakest = modules?.[0];

  return (
    <Page
      title={today.toLocaleDateString('en-GB', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
      })}
    >
      <UpcomingDays today={today} />
      {modules && (
        <section>
          <h2>No study plan yet</h2>
          {weakest ? (
            <p>
              Exam dates come next, and the plan is built from them. Until then, start
              with <Link to={`/modules/${weakest.id}`}>{weakest.name}</Link>, where your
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
