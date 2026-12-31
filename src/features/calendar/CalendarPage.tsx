import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { Link } from 'react-router';
import { Page } from '../../components/Page';
import { saveFile } from '../../lib/saveFile';
import { useSubmit } from '../../lib/useSubmit';
import { useToday } from '../../lib/useToday';
import { getPlan, saveStudyTime, type CurrentPlan } from '../plan/planStore';
import { calendarFile } from './calendarFile';

function CalendarExport({ plan }: { plan: CurrentPlan }) {
  const [startTime, setStartTime] = useState(plan.settings.startTime);
  const [message, setMessage] = useState('');
  const { error, submit } = useSubmit();

  function changeStart(value: string) {
    // Empty while the time is being typed.
    if (!value) return;
    setStartTime(value);
    void submit(() => saveStudyTime({ startTime: value }));
  }

  function save(includeStudy: boolean) {
    setMessage('');
    const { exams, days } = plan;
    const text = calendarFile({ exams, days, startTime, now: new Date() }, includeStudy);
    const name = includeStudy ? 'gapwise-exams-and-study.ics' : 'gapwise-exams.ics';
    void submit(async () => {
      if (await saveFile(new File([text], name, { type: 'text/calendar' }))) {
        setMessage('Calendar file made. Open it to add the events.');
      }
    });
  }

  return (
    <>
      <section className="card">
        <h2>Make a calendar file</h2>
        <p>It has alerts before each exam and before each day&apos;s study.</p>
        <div className="field">
          <label htmlFor="start-time">Start studying at</label>
          <input
            id="start-time"
            type="time"
            value={startTime}
            onChange={(event) => changeStart(event.target.value)}
          />
        </div>
        <div className="actions">
          <button type="button" onClick={() => save(true)}>
            Exams and study time
          </button>
          <button type="button" className="quiet" onClick={() => save(false)}>
            Exams only
          </button>
        </div>
        <div role="status">{message}</div>
        {error && <p role="alert">{error}</p>}
      </section>
      <section className="card">
        <h2>Add it to your calendar</h2>
        <dl>
          <dt>iPhone</dt>
          <dd>Share the file to Mail, send it to yourself, then open the attachment.</dd>
          <dt>Android and laptop</dt>
          <dd>Open the file, or import it in your calendar&apos;s settings.</dd>
          <dt>When your plan changes</dt>
          <dd>
            Events already added do not update. Keep them in a separate calendar, so you
            can delete it and add a new file.
          </dd>
          <dt>Exam days</dt>
          <dd>
            Study starts at least 3 hours after the exam begins. It is left out when the
            exam has no time yet.
          </dd>
        </dl>
      </section>
    </>
  );
}

export function CalendarPage() {
  const today = useToday();
  const plan = useLiveQuery(() => getPlan(today), [today]);

  return (
    <Page title="Reminders" back={{ to: '/plan', label: 'Plan' }}>
      {plan &&
        (plan.days.length > 0 ? (
          <CalendarExport plan={plan} />
        ) : (
          <p>
            <Link to="/exams">Add an exam date</Link> first, so there is something to
            remind you about.
          </p>
        ))}
    </Page>
  );
}
