import {
  addDays,
  daysBetween,
  formatDate,
  minuteOfDay,
  relativeDay,
  toClock,
  toDate,
  today,
  toMinutes,
  type IsoDate,
} from '@/lib/dates';
import { all, get } from '@/lib/items';
import type { Items, Slot, Term, WithId } from '@/lib/types';

export const termOf = (items: Items): Term | undefined => items.term as Term | undefined;

/** Name of the exam period a date falls in, or ''. */
export const examOn = (items: Items, d: IsoDate): string =>
  Object.entries(termOf(items)?.exams ?? {}).find(([, days]) => days.includes(d))?.[0] ?? '';

/** The weekday whose timetable replaces the normal one on this date, if any. */
export const swapOn = (items: Items, d: IsoDate): number | undefined => termOf(items)?.swaps?.[d];

/** Which weekday's timetable runs on a date, or null when there are no classes. */
export function weekdayOn(items: Items, d: IsoDate): number | null {
  const t = termOf(items);
  if (!t) return toDate(d).getDay();
  if (d < t.start || d > t.end || t.off[d] || examOn(items, d)) return null;
  return swapOn(items, d) ?? toDate(d).getDay();
}

export function whyNoClasses(items: Items, d: IsoDate): string {
  const t = termOf(items);
  if (!t) return '';
  const named = t.off[d] || examOn(items, d);
  if (named) return named;
  if (d < t.start) return `The semester starts ${formatDate(t.start)}`;
  return d > t.end ? `Teaching ended ${formatDate(t.end)}` : '';
}

/** Every teaching day. Saturdays and Sundays teach only when they stand in for a weekday. */
export function teachingDays(items: Items): IsoDate[] {
  const t = termOf(items);
  const days: IsoDate[] = [];
  if (t)
    for (let d = t.start; d <= t.end; d = addDays(d, 1)) {
      const w = weekdayOn(items, d);
      if (w !== null && w > 0 && w < 6) days.push(d);
    }
  return days;
}

const mondayIndex = (wd: string | number) => (Number(wd) + 6) % 7;

export const slotsOf = (items: Items, course: string): WithId<Slot>[] =>
  all(items, 'slot')
    .filter((s) => s.course === course)
    .sort((a, b) => mondayIndex(a.wd) - mondayIndex(b.wd) || a.start.localeCompare(b.start));

/** A class without an end time is taken to last an hour. */
export const endOf = (s: Slot): number => (s.end ? toMinutes(s.end) : toMinutes(s.start) + 60);

/** How many classes a subject has this semester, and how many are still to come. */
export function countClasses(items: Items, course: string): { total: number; left: number } | null {
  const t = termOf(items);
  const slots = slotsOf(items, course);
  if (!t || !slots.length) return null;
  let total = 0;
  let left = 0;
  for (let d = t.start; d <= t.end; d = addDays(d, 1)) {
    const w = weekdayOn(items, d);
    const n = w === null ? 0 : slots.filter((s) => Number(s.wd) === w).length;
    total += n;
    if (d >= today()) left += n;
  }
  return { total, left };
}

export interface NextClass {
  slot: WithId<Slot>;
  isLive: boolean;
  text: string;
}

/** The class on now or the next one, for one subject or for all of them. */
export function nextClass(items: Items, course?: string): NextClass | null {
  const minute = minuteOfDay();
  const slots = course
    ? slotsOf(items, course)
    : all(items, 'slot').filter((s) => get(items, 'course', s.course));
  if (!slots.length) return null;

  const t = termOf(items);
  const reach = t && today() < t.start ? daysBetween(today(), t.start) + 8 : 30;
  for (let i = 0; i < reach; i++) {
    const d = addDays(today(), i);
    const w = weekdayOn(items, d);
    if (w === null) continue;
    const slot = slots
      .filter((s) => Number(s.wd) === w && (i > 0 || endOf(s) > minute))
      .sort((a, b) => a.start.localeCompare(b.start))[0];
    if (!slot) continue;
    const isLive = i === 0 && toMinutes(slot.start) <= minute;
    const text = isLive ? `Now, until ${toClock(endOf(slot))}` : `${relativeDay(d)} ${slot.start}`;
    return { slot, isLive, text };
  }
  return null;
}

/** One row of the week: a teaching period, or the lunch break. */
export interface Period {
  start: string;
  end: string;
  isLunch?: boolean;
}

/** The college's teaching periods. */
const PERIODS: Period[] = [
  { start: '08:00', end: '08:55' },
  { start: '09:00', end: '09:55' },
  { start: '10:00', end: '10:55' },
  { start: '11:05', end: '12:00' },
  { start: '12:05', end: '13:00' },
  { start: '13:00', end: '14:00', isLunch: true },
  { start: '14:00', end: '14:55' },
  { start: '15:00', end: '15:55' },
  { start: '16:05', end: '17:00' },
  { start: '17:05', end: '18:00' },
  { start: '18:05', end: '19:00' },
];

/** The rows to show: the college's periods, plus whole hours for classes earlier or later. */
export function periodsFor(slots: Slot[]): Period[] {
  const first = Math.min(8, ...slots.map((s) => Math.floor(toMinutes(s.start) / 60)));
  const last = Math.max(19, ...slots.map((s) => Math.ceil(endOf(s) / 60)));
  const hours = (from: number, to: number): Period[] =>
    Array.from({ length: to - from }, (_, i) => ({
      start: toClock((from + i) * 60),
      end: from + i === 23 ? '23:59' : toClock((from + i + 1) * 60),
    }));
  return [...hours(first, 8), ...PERIODS, ...hours(19, last)];
}

/** Classes that share rows. Classes in one single row stack; longer ones stand side by side. */
export interface SlotGroup {
  /** rows covered, the last one included */
  from: number;
  to: number;
  columns: number;
  slots: { slot: WithId<Slot>; from: number; to: number; column: number }[];
}

/** Puts one day's classes into the rows they cover. */
export function groupSlots(slots: WithId<Slot>[], periods: Period[]): SlotGroup[] {
  const placed = slots
    .map((slot) => {
      const covers = (p: Period) =>
        toMinutes(p.start) < endOf(slot) && toMinutes(p.end) > toMinutes(slot.start);
      const from = periods.findIndex(covers);
      // a class that fits between two periods goes with the later one
      const next = periods.findIndex((p) => toMinutes(p.start) >= toMinutes(slot.start));
      return from < 0
        ? { slot, from: Math.max(0, next), to: Math.max(0, next), column: 0 }
        : { slot, from, to: periods.findLastIndex(covers), column: 0 };
    })
    .sort((a, b) => a.from - b.from || a.slot.start.localeCompare(b.slot.start));

  const groups: SlotGroup[] = [];
  for (const p of placed) {
    const group = groups.at(-1);
    if (group && p.from <= group.to) {
      group.slots.push(p);
      group.to = Math.max(group.to, p.to);
    } else groups.push({ from: p.from, to: p.to, columns: 1, slots: [p] });
  }
  for (const group of groups) {
    if (group.from === group.to) continue;
    const lastRow: number[] = [];
    for (const p of group.slots) {
      const free = lastRow.findIndex((row) => row < p.from);
      p.column = free < 0 ? lastRow.length : free;
      lastRow[p.column] = p.to;
    }
    group.columns = lastRow.length;
  }
  return groups;
}
