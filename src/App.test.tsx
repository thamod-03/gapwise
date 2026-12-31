import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { db } from './db/db';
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

  it('shows today and the next two weeks', () => {
    fakeClock(new Date(2026, 11, 31, 10));
    open();

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Thursday');
    expect(screen.getAllByRole('listitem')).toHaveLength(14);
  });

  it('moves to the new day when left open past midnight', () => {
    fakeClock(new Date(2026, 11, 31, 23, 59, 30));
    open();
    act(() => vi.advanceTimersByTime(60_000));

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('1 January');
  });

  it('hides the install steps once installed', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    open();

    expect(screen.queryByText('Put Gapwise on your phone')).not.toBeInTheDocument();
  });

  it('points to the least confident module', async () => {
    await addModule({ name: 'Networks', confidence: 4 });
    await addModule({ name: 'Statistics', confidence: 1 });
    open();

    expect(await screen.findByRole('link', { name: 'Statistics' })).toBeVisible();
  });
});

describe('Modules', () => {
  it('adds a module and clears the form for the next one', async () => {
    open('/modules');
    fireEvent.change(screen.getByLabelText('Module name'), {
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
    fireEvent.change(screen.getByLabelText('Module name'), {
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
