/** Fixed "today" for every preview, so server and browser agree. */
export const TODAY = new Date(2026, 11, 23, 10, 30);

/** A date `days` away from TODAY, at an optional hour. */
export function day(days: number, hour = 9, minute = 0): Date {
  const d = new Date(TODAY);
  d.setDate(d.getDate() + days);
  d.setHours(hour, minute, 0, 0);
  return d;
}
