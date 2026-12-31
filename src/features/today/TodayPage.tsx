import { useLiveQuery } from 'dexie-react-hooks';
import { BellRing, CalendarDays, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router';
import { InstallHelp } from '../../components/InstallHelp';
import { Page } from '../../components/Page';
import { RowLink } from '../../components/RowLink';
import { UpcomingDays } from '../../components/UpcomingDays';
import { toDateKey } from '../../lib/dates';
import { useToday } from '../../lib/useToday';
import type { NamedExam } from '../exams/examStore';
import { countdown, describeDate } from '../exams/examText';
import { listModules } from '../modules/moduleStore';
import { getPlan, type CurrentPlan } from '../plan/planStore';
import { SessionItem } from './SessionItem';

function NextExam({ exam, today }: { exam: NamedExam; today: Date }) {
  return (
    <Link to={`/modules/${exam.moduleId}`} className="hero">
      <h2>Next exam</h2>
      <strong>{countdown(exam.date, today)}</strong>
      <span>{exam.name}</span>
      <span>
        {describeDate(exam)}
        {!exam.confirmed && ' (tentative)'}
      </span>
    </Link>
  );
}

function TodaySessions({ plan, date }: { plan: CurrentPlan; date: string }) {
  const sessions = plan.today;
  const doneCount = sessions.filter((session) => session.doneId).length;

  return (
    <section>
      <div className="head">
        <h2>Today&apos;s sessions</h2>
        {sessions.length > 0 && (
          <p id="progress">
            {doneCount === sessions.length
              ? `All ${sessions.length} done for today`
              : `${doneCount} of ${sessions.length} done`}
          </p>
        )}
      </div>
      {sessions.length > 0 ? (
        <>
          <progress aria-labelledby="progress" max={sessions.length} value={doneCount} />
          <ol className="stack">
            {sessions.map((session, slot) => (
              <SessionItem
                key={slot}
                session={session}
                slot={slot}
                date={date}
                colour={plan.colours[session.moduleId]}
              />
            ))}
          </ol>
          <p className="hint">
            {plan.settings.sessionMinutes} minutes each, with a short break after.
            Anything you miss moves to a later day.
          </p>
        </>
      ) : (
        <p>Nothing planned today.</p>
      )}
    </section>
  );
}

export function TodayPage() {
  const today = useToday();
  const modules = useLiveQuery(listModules);
  const plan = useLiveQuery(() => getPlan(today), [today]);

  const above = today.toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  // Everything appears together, so nothing jumps while it loads.
  if (!modules || !plan) return <Page title="Today" above={above} />;

  const date = toDateKey(today);
  const weakest = modules[0];
  const { exams } = plan;
  const nextExam = exams.find((exam) => exam.date >= date);

  return (
    <Page title="Today" above={above}>
      {nextExam && <NextExam exam={nextExam} today={today} />}
      {!nextExam && (
        <section className="card">
          <h2>{weakest ? 'Add an exam date' : 'Plan your exams'}</h2>
          {weakest ? (
            <>
              <p>
                Your plan is built from exam dates, even rough ones. Until then, start
                with <Link to={`/modules/${weakest.id}`}>{weakest.name}</Link>, where your
                confidence is lowest.
              </p>
              <Link to="/exams" className="button">
                Add exam dates
              </Link>
            </>
          ) : (
            <>
              <p>Add your modules and exam dates, and get a study plan for every day.</p>
              <Link to="/modules" className="button">
                Add your modules
              </Link>
            </>
          )}
        </section>
      )}
      {plan.days.length > 0 && <TodaySessions plan={plan} date={date} />}
      <UpcomingDays today={today} examDates={exams.map((exam) => exam.date)} />
      <div className="stack">
        {plan.days.length > 0 && (
          <>
            <RowLink
              to="/plan"
              icon={CalendarDays}
              title="Full plan"
              detail="Every day up to your last exam"
            />
            <RowLink
              to="/calendar"
              icon={BellRing}
              title="Reminders"
              detail="Add alerts to your calendar"
            />
          </>
        )}
        <RowLink
          to="/backup"
          icon={ShieldCheck}
          title="Back up or restore"
          detail="Your data is saved only on this device"
        />
      </div>
      <InstallHelp />
    </Page>
  );
}
