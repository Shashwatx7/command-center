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

export interface PlacedSlot {
  slot: WithId<Slot>;
  column: number;
  columns: number;
}

/** Puts one day's classes side by side when they overlap. */
export function placeSlots(slots: WithId<Slot>[]): PlacedSlot[] {
  const sorted = [...slots].sort((a, b) => a.start.localeCompare(b.start));
  const ends: number[] = [];
  const columns = sorted.map((s) => {
    const free = ends.findIndex((e) => e <= toMinutes(s.start));
    const i = free < 0 ? ends.length : free;
    ends[i] = endOf(s);
    return i;
  });
  return sorted.map((slot, i) => {
    const overlaps = sorted.some(
      (o) => o !== slot && toMinutes(o.start) < endOf(slot) && endOf(o) > toMinutes(slot.start),
    );
    return { slot, column: overlaps ? columns[i] : 0, columns: overlaps ? ends.length : 1 };
  });
}
