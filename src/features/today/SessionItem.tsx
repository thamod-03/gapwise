import { useRef, useState } from 'react';
import { toneClass } from '../../lib/colours';
import { useSubmit } from '../../lib/useSubmit';
import type { TodaySession } from '../plan/doneSessions';
import { tickSession, untickSession } from '../plan/planStore';
import { describeSession } from '../plan/planText';

interface SessionItemProps {
  session: TodaySession;
  slot: number;
  /** Today as YYYY-MM-DD. */
  date: string;
  colour?: number;
}

export function SessionItem({ session, slot, date, colour }: SessionItemProps) {
  const { error, submit } = useSubmit();
  const saving = useRef(false);
  // Shows a tick at once. It lasts until storage hands back a newer copy of the session.
  const [tick, setTick] = useState<{ on: TodaySession; done: boolean } | null>(null);
  const done = tick?.on === session ? tick.done : session.doneId !== undefined;

  async function handleTick(next: boolean) {
    // A second tap before the first is saved would record the session twice.
    if (saving.current) return;
    saving.current = true;
    setTick({ on: session, done: next });
    const { doneId } = session;
    const saved = await submit(() =>
      doneId ? untickSession(doneId) : tickSession(date, slot, session),
    );
    if (!saved) setTick(null);
    saving.current = false;
  }

  return (
    <li className={`session tinted ${toneClass(colour)}`}>
      <label>
        <span>
          <strong>{describeSession(session)}</strong>
          <small>{session.name}</small>
        </span>
        <input
          type="checkbox"
          checked={done}
          onChange={(event) => void handleTick(event.target.checked)}
        />
      </label>
      {error && <p role="alert">{error}</p>}
    </li>
  );
}
