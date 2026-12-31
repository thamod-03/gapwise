import { useId, useState, type FormEvent } from 'react';
import { toneClass } from '../../lib/colours';
import { toDateKey } from '../../lib/dates';
import { useSubmit } from '../../lib/useSubmit';
import { deleteExam, saveExam, type ExamDetails, type NamedExam } from './examStore';
import { describeExam } from './examText';

const blank: ExamDetails = { date: '', time: '', confirmed: false };

interface ExamItemProps {
  moduleId: string;
  name: string;
  colour: number;
  exam?: NamedExam;
  today: Date;
}

/** One module's exam, with a form to set or change its date. */
export function ExamItem({ moduleId, name, colour, exam, today }: ExamItemProps) {
  const id = useId();
  const [draft, setDraft] = useState<ExamDetails | null>(null);
  const { error, submit } = useSubmit();
  const todayKey = toDateKey(today);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (draft && (await submit(() => saveExam(moduleId, draft, todayKey))))
      setDraft(null);
  }

  return (
    <div className={`tinted ${toneClass(colour)}`}>
      <strong>{name}</strong>
      <p>{exam ? describeExam(exam, today) : 'No date yet'}</p>
      {draft ? (
        <form aria-label={`${name} exam`} onSubmit={(event) => void handleSubmit(event)}>
          <div className="pair">
            <label htmlFor={`${id}-date`}>
              Date
              <input
                id={`${id}-date`}
                type="date"
                min={todayKey}
                value={draft.date}
                onChange={(event) => setDraft({ ...draft, date: event.target.value })}
              />
            </label>
            <label htmlFor={`${id}-time`}>
              Time, if known
              <input
                id={`${id}-time`}
                type="time"
                value={draft.time}
                onChange={(event) => setDraft({ ...draft, time: event.target.value })}
              />
            </label>
          </div>
          <label className="check">
            <input
              type="checkbox"
              checked={draft.confirmed}
              onChange={(event) =>
                setDraft({ ...draft, confirmed: event.target.checked })
              }
            />
            Date is confirmed
          </label>
          {error && <p role="alert">{error}</p>}
          <div className="actions">
            <button type="submit">Save</button>
            <button type="button" className="quiet" onClick={() => setDraft(null)}>
              Cancel
            </button>
            {exam && (
              <button
                type="button"
                className="quiet"
                onClick={() => void submit(() => deleteExam(moduleId))}
              >
                Remove date
              </button>
            )}
          </div>
        </form>
      ) : (
        <div className="actions">
          <button
            type="button"
            className={exam ? 'quiet' : undefined}
            aria-label={exam ? `Change ${name} date` : `Add ${name} date`}
            onClick={() => setDraft(exam ?? blank)}
          >
            {exam ? 'Change' : 'Add date'}
          </button>
        </div>
      )}
    </div>
  );
}
