import { useLiveQuery } from 'dexie-react-hooks';
import { useRef, useState } from 'react';
import { Link } from 'react-router';
import { Page } from '../../components/Page';
import { toDateKey } from '../../lib/dates';
import { keepStorage } from '../../lib/keepStorage';
import { saveFile } from '../../lib/saveFile';
import { useSubmit } from '../../lib/useSubmit';
import { createBackup, parseBackup, restoreBackup, type Backup } from './backup';

const contents = ({ modules, topics }: Backup) =>
  `${modules.length} ${modules.length === 1 ? 'module' : 'modules'} and ` +
  `${topics.length} ${topics.length === 1 ? 'topic' : 'topics'}`;

export function BackupPage() {
  // Kept ready, so the file can be shared the moment the button is tapped.
  const current = useLiveQuery(createBackup);
  const fileInput = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState('');
  const { error, submit } = useSubmit();

  function save(backup: Backup) {
    setMessage('');
    const now = new Date();
    const file = new File(
      [JSON.stringify({ ...backup, savedAt: now.toISOString() }, null, 2)],
      `gapwise-backup-${toDateKey(now)}.json`,
      { type: 'application/json' },
    );
    void submit(async () => {
      if (await saveFile(file)) setMessage(`Backup made with ${contents(backup)}.`);
    });
  }

  function restore(file: File, existing: Backup) {
    setMessage('');
    void submit(async () => {
      const backup = parseBackup(await file.text());
      const made = new Date(backup.savedAt).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
      const question =
        `Restore ${contents(backup)} from ${made}? ` +
        `This replaces the ${contents(existing)} on this device and cannot be undone.`;
      if (!window.confirm(question)) return;
      await restoreBackup(backup);
      keepStorage();
      setMessage(`Restored ${contents(backup)}.`);
    });
  }

  return (
    <Page title="Backup" above={<Link to="/">Today</Link>}>
      {current && (
        <>
          <section>
            <h2>Make a backup</h2>
            <p>
              Saves your modules, topics, exams, study hours and progress to a file. On an
              iPhone, choose Save to Files and pick iCloud Drive, so it is safe even if
              you lose the phone.
            </p>
            <div className="actions">
              <button
                type="button"
                disabled={current.modules.length === 0}
                onClick={() => save(current)}
              >
                Make a backup
              </button>
            </div>
          </section>
          <section>
            <h2>Restore a backup</h2>
            <p>
              Replaces everything on this device with what is in the file. You can also
              use this to move your plan to another device.
            </p>
            <input
              ref={fileInput}
              type="file"
              accept=".json,application/json"
              aria-label="Backup file"
              hidden
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) restore(file, current);
                // Lets the same file be chosen again.
                event.target.value = '';
              }}
            />
            <div className="actions">
              <button type="button" onClick={() => fileInput.current?.click()}>
                Choose a backup file
              </button>
            </div>
          </section>
          <div role="status">{message}</div>
          {error && <p role="alert">{error}</p>}
        </>
      )}
    </Page>
  );
}
