import { vi } from 'vitest';
import type { Item, Items } from '@/lib/types';
import { connect, flushAll, receive, usePlanner } from '@/store/planner';
import { useUi } from '@/store/ui';

/** Sets the clock: `at('2027-01-13')` is noon, `at('2027-01-13', '09:30')` a given time. */
export function at(date: string, time = '12:00') {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.setSystemTime(new Date(`${date}T${time}:00`));
}

/** Fills the planner with items and records what gets written to the database. */
export function open(items: Record<string, unknown> = {}) {
  // typing left over from the test before would otherwise count as unsaved
  flushAll();
  const written = new Map<string, Item | null>();
  useUi.setState({ dialog: null, toast: null });
  connect({
    set: (id, item) => void written.set(id, item),
    delete: (id) => void written.set(id, null),
  });
  usePlanner.setState({ items: {} });
  receive(Object.entries(items) as [string, Item][], true);
  return written;
}

export const asItems = (items: Record<string, unknown>) => items as Items;

export const course = (more: object = {}) => ({ kind: 'course', title: 'Machine Design', ...more });
export const slot = (more: object = {}) => ({
  kind: 'slot',
  course: 'c1',
  wd: '1',
  start: '09:00',
  end: '10:00',
  ...more,
});
/** Teaching from Mon 11 Jan to Fri 29 Jan 2027, with a holiday, an exam and a Saturday swap. */
export const term = {
  kind: 'term',
  title: 'Spring',
  start: '2027-01-11',
  end: '2027-01-29',
  off: { '2027-01-26': 'Republic Day' },
  exams: { 'Mid-term exams': ['2027-01-20', '2027-01-21'] },
  swaps: { '2027-01-23': 1 },
};
