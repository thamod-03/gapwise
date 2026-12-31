import { describe, expect, it } from 'vitest';
import { nextDays, toDateKey } from './dates';

describe('toDateKey', () => {
  it('uses the local date at both ends of the day', () => {
    expect(toDateKey(new Date(2027, 0, 5, 0, 5))).toBe('2027-01-05');
    expect(toDateKey(new Date(2027, 0, 5, 23, 55))).toBe('2027-01-05');
  });
});

describe('nextDays', () => {
  it('starts today and crosses the year end', () => {
    const days = nextDays(new Date(2026, 11, 30, 18), 4).map(toDateKey);
    expect(days).toEqual(['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02']);
  });

  it('includes 29 February in a leap year', () => {
    const days = nextDays(new Date(2028, 1, 28), 3).map(toDateKey);
    expect(days).toEqual(['2028-02-28', '2028-02-29', '2028-03-01']);
  });
});
