import { describe, expect, it } from 'vitest';
import {
  countClasses,
  nextClass,
  placeSlots,
  teachingDays,
  weekdayOn,
  whyNoClasses,
} from '@/features/timetable/semester';
import { agendaFor } from '@/features/calendar/agenda';
import type { Slot, WithId } from '@/lib/types';
import { asItems, at, course, slot, term } from './helpers';

const items = asItems({ term, c1: course(), s1: slot({ room: 'LHC 101' }) });

describe('semester', () => {
  it('knows which timetable runs on a date', () => {
    expect(weekdayOn(items, '2027-01-11')).toBe(1);
    expect(weekdayOn(items, '2027-01-26')).toBeNull(); // holiday
    expect(weekdayOn(items, '2027-01-20')).toBeNull(); // exam
    expect(weekdayOn(items, '2027-01-23')).toBe(1); // Saturday running Monday's timetable
    expect(weekdayOn(items, '2027-01-10')).toBeNull(); // before it starts
    expect(whyNoClasses(items, '2027-01-26')).toBe('Republic Day');
  });

  it('counts teaching days and classes', () => {
    at('2027-01-19');
    // 15 weekdays, less a holiday and two exam days, plus the Saturday
    expect(teachingDays(items)).toHaveLength(13);
    // Mondays 11, 18 and 25, and Saturday 23
    expect(countClasses(items, 'c1')).toEqual({ total: 4, left: 2 });
  });
});

describe('next class', () => {
  it('finds the one on now', () => {
    at('2027-01-11', '09:20');
    expect(nextClass(items)).toMatchObject({ isLive: true, text: 'Now, until 10:00' });
  });

  it('moves on once it has ended', () => {
    at('2027-01-18', '10:00');
    expect(nextClass(items, 'c1')?.text).toBe('Saturday 09:00');
  });

  it('looks ahead to the start of the semester', () => {
    at('2026-12-31');
    expect(nextClass(items)?.text).toContain('11 Jan');
  });
});

it('puts overlapping classes side by side', () => {
  const day = [
    { ...slot({ start: '09:00', end: '11:00' }), id: 'a' },
    { ...slot({ start: '10:00', end: '11:00' }), id: 'b' },
    { ...slot({ start: '12:00', end: '13:00' }), id: 'c' },
  ] as WithId<Slot>[];
  expect(placeSlots(day).map((p) => [p.slot.id, p.column, p.columns])).toEqual([
    ['a', 0, 2],
    ['b', 1, 2],
    ['c', 0, 1],
  ]);
});

it('gathers a day from every part of the planner', () => {
  const day = agendaFor(
    asItems({
      term,
      e1: { kind: 'event', title: 'Quiz 1', type: 'Quiz', date: '2027-01-26', time: '10:00' },
      p1: { kind: 'project', title: 'Rig', status: 'Active', due: '2027-01-26' },
      p2: { kind: 'project', title: 'Old', status: 'Done', due: '2027-01-26' },
      t1: { kind: 'task', title: 'Buy bolts', lane: 'To do', project: 'p1', due: '2027-01-26' },
      x1: {
        kind: 'post',
        title: 'Guide',
        channel: 'Writing',
        stage: 'Published',
        due: '2027-01-26',
      },
    }),
    '2027-01-26',
  );
  expect(day.map((e) => `${e.title}: ${e.detail}`)).toEqual([
    'Republic Day: No classes',
    'Quiz 1: Quiz, 10:00',
    'Rig: Project deadline',
    'Buy bolts: Rig',
  ]);
});
