import { useLiveQuery } from 'dexie-react-hooks';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Page } from '../../components/Page';
import { db } from '../../db/db';
import { toneClass } from '../../lib/colours';
import { useToday } from '../../lib/useToday';
import { useSubmit } from '../../lib/useSubmit';
import { describeExam } from '../exams/examText';
import { ModuleForm } from './ModuleForm';
import { addTopics, deleteModule, listTopics, updateModule } from './moduleStore';
import { TopicItem } from './TopicItem';

function AddTopics({ moduleId }: { moduleId: string }) {
  const [text, setText] = useState('');
  const { error, submit } = useSubmit();

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (await submit(() => addTopics(moduleId, text))) setText('');
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)}>
      <label htmlFor="new-topics">Add topics, one per line</label>
      <textarea
        id="new-topics"
        rows={4}
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      {error && <p role="alert">{error}</p>}
      <div className="actions">
        <button type="submit">Add topics</button>
      </div>
    </form>
  );
}

export function ModulePage() {
  const { moduleId = '' } = useParams();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const { error, submit } = useSubmit();
  // undefined while loading, null when there is no such module
  const module = useLiveQuery(
    async () => (await db.modules.get(moduleId)) ?? null,
    [moduleId],
  );
  const topics = useLiveQuery(() => listTopics(moduleId), [moduleId]);

  const exam = useLiveQuery(
    async () => (await db.exams.get(moduleId)) ?? null,
    [moduleId],
  );
  const today = useToday();

  const back = { to: '/modules', label: 'All modules' };
  if (module === null) return <Page title="Module not found" back={back} />;
  if (!module || !topics || exam === undefined) return null;

  async function handleDelete() {
    if (
      !window.confirm(
        `Delete ${module?.name} and everything in it? This cannot be undone.`,
      )
    ) {
      return;
    }
    if (await submit(() => deleteModule(moduleId))) {
      await navigate('/modules', { replace: true });
    }
  }

  return (
    <Page title={module.name} back={back} tone={toneClass(module.colour)}>
      <section className="card">
        {editing ? (
          <ModuleForm
            initial={module}
            submitLabel="Save"
            onSave={async ({ name, confidence }) => {
              await updateModule(moduleId, { name, confidence });
              setEditing(false);
            }}
            onCancel={() => setEditing(false)}
          />
        ) : (
          <>
            <p>Confidence {module.confidence} of 5</p>
            <p>
              {exam ? `Exam ${describeExam(exam, today)}. ` : 'No exam date yet. '}
              <Link to="/exams">{exam ? 'Change' : 'Add one'}</Link>
            </p>
            {error && <p role="alert">{error}</p>}
            <div className="actions">
              <button type="button" onClick={() => setEditing(true)}>
                Edit module
              </button>
              <button type="button" className="quiet" onClick={() => void handleDelete()}>
                Delete module
              </button>
            </div>
          </>
        )}
      </section>
      <section>
        <div className="head">
          <h2>Topics</h2>
          {topics.length > 0 && (
            <p>
              {topics.filter((topic) => topic.done).length} of {topics.length} done
            </p>
          )}
        </div>
        {topics.length > 0 && (
          <>
            <ul className="card topics">
              {topics.map((topic) => (
                <TopicItem key={topic.id} topic={topic} />
              ))}
            </ul>
          </>
        )}
      </section>
      <section className="card">
        <AddTopics moduleId={moduleId} />
      </section>
    </Page>
  );
}
