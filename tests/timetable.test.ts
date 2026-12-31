import { describe, expect, it } from 'vitest';
import {
  countClasses,
  groupSlots,
  nextClass,
  periodsFor,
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

describe('the week in periods', () => {
  const place = (...times: [string, string, string][]) => {
    const day = times.map(([id, start, end]) => ({ ...slot({ start, end }), id }));
    const periods = periodsFor(day as WithId<Slot>[]);
    return groupSlots(day as WithId<Slot>[], periods).map((g) => ({
      rows: `${periods[g.from].start}-${periods[g.to].end}`,
      columns: g.columns,
      ids: g.slots.map((p) => p.slot.id + p.column).join(' '),
    }));
  };

  it('stacks two classes in the same period', () => {
    expect(place(['a', '16:05', '17:00'], ['b', '16:05', '17:00'])).toEqual([
      { rows: '16:05-17:00', columns: 1, ids: 'a0 b0' },
    ]);
  });

  it('stretches a lab over its periods and puts clashes beside it', () => {
    expect(
      place(['lab', '11:05', '13:00'], ['x', '12:05', '13:00'], ['y', '14:00', '14:55']),
    ).toEqual([
      { rows: '11:05-13:00', columns: 2, ids: 'lab0 x1' },
      { rows: '14:00-14:55', columns: 1, ids: 'y0' },
    ]);
  });

  it('keeps classes at other times', () => {
    expect(place(['a', '09:00', '10:00'])[0].rows).toBe('09:00-09:55');
    expect(place(['a', '10:55', '11:05'])[0].rows).toBe('11:05-12:00');
    expect(place(['a', '07:30', '08:00'])[0].rows).toBe('07:00-08:00');
    expect(place(['a', '20:00', '21:00'])[0].rows).toBe('20:00-21:00');
    expect(place(['a', '23:00', '23:59'])[0].rows).toBe('23:00-23:59');
  });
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
