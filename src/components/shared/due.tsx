import { relativeDay, today } from '@/lib/dates';

export function Due({ date }: { date?: string }) {
  if (!date) return null;
  return <span className={date < today() ? 'late' : undefined}>{relativeDay(date)}</span>;
}
