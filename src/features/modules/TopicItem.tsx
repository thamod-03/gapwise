import { useState, type FormEvent } from 'react';
import type { Topic } from '../../db/db';
import { useSubmit } from '../../lib/useSubmit';
import { deleteTopic, renameTopic, setTopicDone } from './moduleStore';

export function TopicItem({ topic }: { topic: Topic }) {
  const [draft, setDraft] = useState<string | null>(null);
  const { error, submit } = useSubmit();
  // Shows a tick at once. It lasts until storage hands back a newer copy of the topic.
  const [tick, setTick] = useState<{ on: Topic; done: boolean } | null>(null);
  const done = tick?.on === topic ? tick.done : topic.done;

  async function handleTick(next: boolean) {
    setTick({ on: topic, done: next });
    if (!(await submit(() => setTopicDone(topic.id, next)))) setTick(null);
  }

  async function handleRename(event: FormEvent) {
    event.preventDefault();
    if (await submit(() => renameTopic(topic, draft ?? ''))) setDraft(null);
  }

  if (draft !== null) {
    return (
      <li>
        <form onSubmit={(event) => void handleRename(event)}>
          <input
            aria-label="Topic name"
            value={draft}
            maxLength={120}
            autoComplete="off"
            autoFocus
            onChange={(event) => setDraft(event.target.value)}
          />
          {error && <p role="alert">{error}</p>}
          <div className="actions">
            <button type="submit">Save</button>
            <button type="button" className="quiet" onClick={() => setDraft(null)}>
              Cancel
            </button>
            <button
              type="button"
              className="quiet"
              onClick={() => void submit(() => deleteTopic(topic.id))}
            >
              Delete topic
            </button>
          </div>
        </form>
      </li>
    );
  }

  return (
    <li>
      <div className="topic">
        <label>
          <input
            type="checkbox"
            checked={done}
            onChange={(event) => void handleTick(event.target.checked)}
          />
          <span>{topic.name}</span>
        </label>
        <button
          type="button"
          className="quiet"
          aria-label={`Edit ${topic.name}`}
          onClick={() => setDraft(topic.name)}
        >
          Edit
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
    </li>
  );
}
