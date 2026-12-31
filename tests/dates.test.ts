import { describe, expect, it } from 'vitest';
import { monthDays } from '@/features/calendar/month';
import { addDays, daysBetween, relativeDay, toClock, toMinutes } from '@/lib/dates';
import { at } from './helpers';

describe('dates', () => {
  it('crosses months and leap days', () => {
    expect(addDays('2027-01-31', 1)).toBe('2027-02-01');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(daysBetween('2026-12-31', '2027-01-11')).toBe(11);
  });

  it('describes days in words', () => {
    at('2027-01-13'); // a Wednesday
    expect(relativeDay('2027-01-13')).toBe('Today');
    expect(relativeDay('2027-01-14')).toBe('Tomorrow');
    expect(relativeDay('2027-01-12')).toBe('Yesterday');
    expect(relativeDay('2027-01-10')).toBe('3 days late');
    expect(relativeDay('2027-01-17')).toBe('Sunday');
    expect(relativeDay('')).toBe('');
  });

  it('reads and writes clock times', () => {
    expect(toMinutes('09:30')).toBe(570);
    expect(toClock(570)).toBe('09:30');
  });

  it('fills a month with whole weeks from Monday', () => {
    const days = monthDays('2027-01');
    expect(days[0]).toBe('2026-12-28');
    expect(days.at(-1)).toBe('2027-01-31');
    expect(days.length % 7).toBe(0);
  });
});
