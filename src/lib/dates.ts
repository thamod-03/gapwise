/** Local calendar date as YYYY-MM-DD. toISOString() would give the UTC date instead. */
export function toDateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/** `count` consecutive local days, starting with the day `from` falls on. */
export function nextDays(from: Date, count: number): Date[] {
  return Array.from(
    { length: count },
    (_, i) => new Date(from.getFullYear(), from.getMonth(), from.getDate() + i),
  );
}

/** Midnight local time on a YYYY-MM-DD date. */
export function fromDateKey(key: string): Date {
  const [year = 0, month = 1, day = 1] = key.split('-').map(Number);
  return new Date(year, month - 1, day);
}

/** Calendar days from one YYYY-MM-DD date to another, unaffected by clock changes. */
export function daysBetween(from: string, to: string): number {
  return (Date.parse(to) - Date.parse(from)) / 86_400_000;
}
