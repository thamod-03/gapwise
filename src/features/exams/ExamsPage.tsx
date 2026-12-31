import { useLiveQuery } from 'dexie-react-hooks';
import { Link } from 'react-router';
import { Page } from '../../components/Page';
import { toDateKey } from '../../lib/dates';
import { useToday } from '../../lib/useToday';
import { ExamItem } from './ExamItem';
import { getSchedule } from './examStore';
import { describeGap } from './examText';

export function ExamsPage() {
  const today = useToday();
  const schedule = useLiveQuery(getSchedule);
  if (!schedule) return <Page title="Exams" />;

  const { exams, undated } = schedule;
  const todayKey = toDateKey(today);
  const upcoming = exams.filter((exam) => exam.date >= todayKey);
  const finished = exams.filter((exam) => exam.date < todayKey);

  return (
    <Page title="Exams">
      {exams.length + undated.length === 0 && (
        <p>
          <Link to="/modules">Add your modules</Link> first, then give each one an exam
          date.
        </p>
      )}
      {upcoming.length > 0 && (
        <section>
          <h2>Coming up</h2>
          <ol className="stack exams">
            {upcoming.map((exam, index) => {
              const next = upcoming[index + 1];
              return (
                <li key={exam.moduleId}>
                  <ExamItem {...exam} exam={exam} today={today} />
                  {next && <p className="gap">{describeGap(exam.date, next.date)}</p>}
                </li>
              );
            })}
          </ol>
        </section>
      )}
      {undated.length > 0 && (
        <section>
          <h2>Needs a date</h2>
          <ul className="stack exams">
            {undated.map((module) => (
              <li key={module.id}>
                <ExamItem
                  moduleId={module.id}
                  name={module.name}
                  colour={module.colour}
                  today={today}
                />
              </li>
            ))}
          </ul>
        </section>
      )}
      {finished.length > 0 && (
        <section>
          <h2>Finished</h2>
          <ul className="stack exams">
            {finished.map((exam) => (
              <li key={exam.moduleId}>
                <ExamItem {...exam} exam={exam} today={today} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </Page>
  );
}
