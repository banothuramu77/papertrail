/** Working-day arithmetic on YYYY-MM-DD dates. Monday to Friday; public holidays are ignored. */

const DAY_MS = 24 * 60 * 60 * 1000;

function addCalendarDays(date: string, days: number): string {
  return new Date(Date.parse(date) + days * DAY_MS).toISOString().slice(0, 10);
}

function isWorkingDay(date: string): boolean {
  const weekday = new Date(date).getUTCDay();
  return weekday !== 0 && weekday !== 6;
}

/** The nth working day after `date`. Day 1 is the first working day after it, never `date` itself. */
export function addWorkingDays(date: string, days: number): string {
  let result = date;
  for (let counted = 0; counted < days; ) {
    result = addCalendarDays(result, 1);
    if (isWorkingDay(result)) counted++;
  }
  return result;
}

/** Working days after `from`, up to and including `to`. Negative when `to` is before `from`. */
export function workingDaysBetween(from: string, to: string): number {
  if (to < from) return -workingDaysBetween(to, from);
  let count = 0;
  for (let day = from; day < to; ) {
    day = addCalendarDays(day, 1);
    if (isWorkingDay(day)) count++;
  }
  return count;
}
