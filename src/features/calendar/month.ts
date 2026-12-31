import { addDays, daysBetween, toDate, toIso, type IsoDate } from '@/lib/dates';

/** Every date shown for a month, in full weeks starting on Monday. */
export function monthDays(month: string): IsoDate[] {
  const first = toDate(`${month}-01`);
  const start = addDays(toIso(first), -((first.getDay() + 6) % 7));
  const end = toIso(new Date(first.getFullYear(), first.getMonth() + 1, 0));
  const weeks = Math.ceil((daysBetween(start, end) + 1) / 7);
  return Array.from({ length: weeks * 7 }, (_, i) => addDays(start, i));
}
