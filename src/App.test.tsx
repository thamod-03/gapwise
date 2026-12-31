import { act, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { App } from './App';

describe('App', () => {
  it('shows today and the next two weeks', () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 31, 10) });
    render(<App />);

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Thursday');
    expect(screen.getAllByRole('listitem')).toHaveLength(14);
  });

  it('moves to the new day when left open past midnight', () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 31, 23, 59, 30) });
    render(<App />);
    act(() => vi.advanceTimersByTime(60_000));

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('1 January');
  });

  it('hides the install steps once installed', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    render(<App />);

    expect(screen.queryByText('Put Gapwise on your phone')).not.toBeInTheDocument();
  });
});
