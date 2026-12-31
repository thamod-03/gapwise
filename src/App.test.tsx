import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { db } from './db/db';
import { createBackup } from './features/backup/backup';
import { saveExam } from './features/exams/examStore';
import { addModule, addTopics } from './features/modules/moduleStore';

function open(path = '/') {
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

describe('Today', () => {
  // Only the clock is faked: faking every timer would also stop the database.
  const fakeClock = (now: Date) =>
    vi.useFakeTimers({ now, toFake: ['Date', 'setInterval', 'clearInterval'] });

  it('shows today and the next two weeks', async () => {
    fakeClock(new Date(2026, 11, 31, 10));
    open();

    expect(screen.getByText('Thursday 31 December')).toBeVisible();
    expect(await screen.findAllByRole('listitem')).toHaveLength(14);
  });

  it('moves to the new day when left open past midnight', () => {
    fakeClock(new Date(2026, 11, 31, 23, 59, 30));
    open();
    act(() => vi.advanceTimersByTime(60_000));

    expect(screen.getByText('Friday 1 January')).toBeVisible();
  });

  it('hides the install steps once installed', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    open();

    await screen.findByRole('heading', { name: 'Next two weeks' });
    expect(screen.queryByText('Put Gapwise on your phone')).not.toBeInTheDocument();
  });

  it('points to the least confident module', async () => {
    await addModule({ name: 'Networks', confidence: 4 });
    await addModule({ name: 'Statistics', confidence: 1 });
    open();

    expect(await screen.findByRole('link', { name: 'Statistics' })).toBeVisible();
  });
});

describe('Exams', () => {
  const now = new Date(2026, 11, 31, 10);
  const fakeDate = () => vi.useFakeTimers({ now, toFake: ['Date'] });

  it('adds a tentative date, then confirms it', async () => {
    fakeDate();
    await addModule({ name: 'Networks', confidence: 3 });
    open('/exams');
    fireEvent.click(await screen.findByRole('button', { name: 'Add Networks date' }));
    fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2027-01-05' } });
    click('Save');
    expect(
      await screen.findByText('Tuesday 5 January, in 5 days (tentative)'),
    ).toBeVisible();

    click('Change Networks date');
    fireEvent.click(screen.getByLabelText('Date is confirmed'));
    click('Save');
    expect(await screen.findByText('Tuesday 5 January, in 5 days')).toBeVisible();
  });

  it('shows gaps between upcoming exams and keeps finished ones apart', async () => {
    fakeDate();
    for (const [name, date] of [
      ['Networks', '2027-01-05'],
      ['Databases', '2027-01-08'],
      ['Statistics', '2026-12-29'],
    ] as const) {
      const id = await addModule({ name, confidence: 3 });
      await saveExam(id, { date, time: '', confirmed: true }, '2026-12-01');
    }
    open('/exams');

    expect(await screen.findByText('2 free days between')).toBeVisible();
    expect(screen.getAllByText(/free day/)).toHaveLength(1);
    expect(screen.getByRole('heading', { name: 'Finished' })).toBeVisible();
  });

  it('shows the next exam and marks its day on Today', async () => {
    fakeDate();
    const id = await addModule({ name: 'Networks', confidence: 3 });
    await saveExam(id, { date: '2027-01-05', time: '', confirmed: true }, '2026-12-31');
    open();

    const hero = await screen.findByRole('link', { name: /Next exam/ });
    expect(hero).toHaveTextContent('in 5 daysNetworksTuesday 5 January');
    expect(screen.getByText('Exam').closest('li')).toHaveTextContent('Tue5');
  });
});

describe('Plan', () => {
  const now = new Date(2026, 11, 31, 10);

  it('shows sessions on Today and lets hours be changed for one day', async () => {
    vi.useFakeTimers({ now, toFake: ['Date'] });
    const id = await addModule({ name: 'Networks', confidence: 3 });
    await addTopics(id, 'Routing');
    await saveExam(id, { date: '2027-01-02', time: '', confirmed: false }, '2026-12-31');
    open();
    expect(await screen.findAllByRole('checkbox', { name: /Networks/ })).toHaveLength(6);
    expect(screen.getByText('Routing')).toBeVisible();

    fireEvent.click(screen.getByRole('link', { name: 'Plan' }));
    const hours = await screen.findByLabelText('Study time on Thursday 31 December');
    fireEvent.change(hours, { target: { value: '0' } });
    expect(await screen.findByText('No study planned')).toBeVisible();
    fireEvent.change(hours, { target: { value: 'usual' } });
    expect(await screen.findAllByText('Networks, 6 sessions')).toHaveLength(2);
  });

  it('ticks sessions off and counts them', async () => {
    vi.useFakeTimers({ now, toFake: ['Date'] });
    const id = await addModule({ name: 'Networks', confidence: 3 });
    await saveExam(id, { date: '2027-01-01', time: '', confirmed: false }, '2026-12-31');
    open();
    const boxes = await screen.findAllByRole('checkbox', { name: /Networks/ });
    expect(screen.getByText('0 of 6 done')).toBeVisible();

    // A double tap must not record the session twice.
    fireEvent.click(boxes[0]!);
    fireEvent.click(boxes[0]!);
    expect(await screen.findByText('1 of 6 done')).toBeVisible();
    expect(await db.doneSessions.count()).toBe(1);

    fireEvent.click(boxes[0]!);
    expect(await screen.findByText('0 of 6 done')).toBeVisible();
    for (const box of boxes) fireEvent.click(box);
    expect(await screen.findByText('All 6 done for today')).toBeVisible();
  });

  it('changes the normal hours and says which modules are left out', async () => {
    vi.useFakeTimers({ now, toFake: ['Date'] });
    const id = await addModule({ name: 'Networks', confidence: 3 });
    await addModule({ name: 'Statistics', confidence: 3 });
    await saveExam(id, { date: '2027-01-01', time: '', confirmed: false }, '2026-12-31');
    open('/plan');
    expect(await screen.findByText(/Not in the plan yet: Statistics/)).toBeVisible();

    fireEvent.change(screen.getByLabelText('Normal day'), { target: { value: '3' } });
    expect(await screen.findByText('Networks, 3 sessions')).toBeVisible();
  });
});

describe('Reminders', () => {
  it('makes a file with the chosen start time', async () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 31, 10), toFake: ['Date'] });
    const id = await addModule({ name: 'Networks', confidence: 3 });
    await saveExam(id, { date: '2027-01-02', time: '', confirmed: true }, '2026-12-31');
    const files: Blob[] = [];
    URL.createObjectURL = (file) => files.push(file as Blob).toString();
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockReturnValue();

    open('/calendar');
    fireEvent.change(await screen.findByLabelText('Start studying at'), {
      target: { value: '18:30' },
    });
    click('Exams and study time');
    expect(await screen.findByText(/Calendar file made/)).toBeVisible();
    expect(await files[0]!.text()).toContain('DTSTART:20270101T183000');
    vi.restoreAllMocks();
  });
});

describe('Backup', () => {
  const choose = (text: string) =>
    fireEvent.change(screen.getByLabelText('Backup file'), {
      target: { files: [new File([text], 'backup.json')] },
    });

  it('restores only after asking', async () => {
    await addModule({ name: 'Networks', confidence: 3 });
    const backup = JSON.stringify(await createBackup());
    await addModule({ name: 'Statistics', confidence: 3 });
    const confirm = vi.fn((question: string) => question === '');
    vi.stubGlobal('confirm', confirm);
    open('/backup');
    await screen.findByLabelText('Backup file');

    choose(backup);
    await vi.waitFor(() => expect(confirm).toHaveBeenCalledOnce());
    expect(confirm.mock.calls[0]![0]).toContain('replaces the 2 modules');
    expect(await db.modules.count()).toBe(2);

    confirm.mockReturnValue(true);
    choose(backup);
    expect(await screen.findByText('Restored 1 module and 0 topics.')).toBeVisible();
    expect(await db.modules.count()).toBe(1);
  });

  it('explains a file it cannot read', async () => {
    open('/backup');
    await screen.findByLabelText('Backup file');
    choose('holiday photos');
    expect(await screen.findByRole('alert')).toHaveTextContent('not a Gapwise backup');
  });
});

describe('Modules', () => {
  it('adds a module and clears the form for the next one', async () => {
    open('/modules');
    fireEvent.change(await screen.findByLabelText('Module name'), {
      target: { value: 'Networks' },
    });
    fireEvent.click(screen.getByRole('radio', { name: '2' }));
    click('Add module');

    const card = await screen.findByRole('link', { name: /Networks/ });
    expect(card).toHaveTextContent('Confidence 2 of 5, no topics yet');
    expect(screen.getByLabelText('Module name')).toHaveValue('');
    expect(screen.getByRole('radio', { name: '3' })).toBeChecked();
  });

  it('explains a rejected name and keeps what was typed', async () => {
    await addModule({ name: 'Networks', confidence: 3 });
    open('/modules');
    fireEvent.change(await screen.findByLabelText('Module name'), {
      target: { value: 'networks' },
    });
    click('Add module');

    expect(await screen.findByRole('alert')).toHaveTextContent('already');
    expect(screen.getByLabelText('Module name')).toHaveValue('networks');
  });

  it('says so when a module does not exist', async () => {
    open('/modules/missing');
    expect(await screen.findByText('Module not found')).toBeVisible();
  });
});

describe('Module', () => {
  it('edits the name and confidence', async () => {
    const id = await addModule({ name: 'Networks', confidence: 3 });
    open(`/modules/${id}`);
    fireEvent.click(await screen.findByRole('button', { name: 'Edit module' }));
    fireEvent.change(screen.getByLabelText('Module name'), {
      target: { value: 'Networking' },
    });
    fireEvent.click(screen.getByRole('radio', { name: '5' }));
    click('Save');

    expect(await screen.findByRole('heading', { name: 'Networking' })).toBeVisible();
    expect(await screen.findByText('Confidence 5 of 5')).toBeVisible();
  });

  it('adds, ticks off, renames and deletes topics', async () => {
    const id = await addModule({ name: 'Databases', confidence: 3 });
    open(`/modules/${id}`);
    const box = await screen.findByLabelText('Add topics, one per line');
    fireEvent.change(box, { target: { value: 'SQL\nJoins' } });
    click('Add topics');

    fireEvent.click(await screen.findByRole('checkbox', { name: 'SQL' }));
    expect(await screen.findByText('1 of 2 done')).toBeVisible();

    click('Edit SQL');
    fireEvent.change(screen.getByLabelText('Topic name'), {
      target: { value: 'SQL basics' },
    });
    click('Save');
    expect(await screen.findByRole('checkbox', { name: 'SQL basics' })).toBeChecked();

    click('Edit Joins');
    click('Delete topic');
    expect(await screen.findByText('1 of 1 done')).toBeVisible();
  });

  it('asks before deleting', async () => {
    const id = await addModule({ name: 'Databases', confidence: 3 });
    await addTopics(id, 'SQL');
    const confirm = vi.fn(() => false);
    vi.stubGlobal('confirm', confirm);
    open(`/modules/${id}`);

    fireEvent.click(await screen.findByRole('button', { name: 'Delete module' }));
    expect(confirm).toHaveBeenCalledOnce();
    expect(await db.modules.count()).toBe(1);

    confirm.mockReturnValue(true);
    click('Delete module');
    expect(await screen.findByRole('heading', { name: 'Modules' })).toBeVisible();
    expect(within(screen.getByRole('main')).queryByText('Databases')).toBeNull();
    expect(await db.topics.count()).toBe(0);
  });
});
