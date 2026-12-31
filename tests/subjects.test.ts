import { describe, expect, it } from 'vitest';
import { attendanceOf, marksOf, notesOf, toggleMark } from '@/features/subjects/attendance';
import { gradeSummary, weightedMarks } from '@/features/subjects/grades';
import type { Course, Mark, Settings } from '@/lib/types';
import { course } from './helpers';

const c = (more: object) => course(more) as Course;

describe('attendance', () => {
  it('says how many classes can be missed', () => {
    expect(attendanceOf(c({ attended: 9, held: 10 }), 75)).toMatchObject({
      percent: 90,
      isBad: false,
      advice: 'You can miss 2 more',
    });
    expect(attendanceOf(c({ attended: 3, held: 4 }), 75).advice).toBe(
      'You cannot miss the next one',
    );
  });

  it('says how many are needed to recover', () => {
    const a = attendanceOf(c({ attended: 1, held: 4 }), 75);
    expect(a).toMatchObject({ isBad: true, advice: 'Attend the next 8 to reach 75%' });
    expect((1 + 8) / (4 + 8)).toBe(0.75);
  });

  it('does not count notes as classes', () => {
    const a = attendanceOf(c({ log: 'Papa: approve appendix' }), 75);
    expect(a).toMatchObject({ held: 0, percent: null });
  });

  it('keeps notes when a class is marked, and clears a mark chosen twice', () => {
    const before = c({ log: 'Bring the data book' });
    const after = { ...before, ...toggleMark(before, '2027-01-12_s1', 'p') };
    expect(notesOf(after)).toBe('Bring the data book');
    expect(attendanceOf(after, 75)).toMatchObject({ held: 1, present: 1 });
    expect(marksOf({ ...after, ...toggleMark(after, '2027-01-12_s1', 'p') })).toEqual({});
  });

  it('repairs notes that the first version mixed with marks', () => {
    const mixed = c({ log: Object.assign({}, 'Note', { '2027-01-12_s1': 'a' }) });
    expect(notesOf(mixed)).toBe('Note');
    expect(marksOf(mixed)).toEqual({ '2027-01-12_s1': 'a' });
  });
});

describe('grades', () => {
  const settings = { kind: 'settings', cg: '7', credits: '100', target: '7.5' } as Settings;

  it('works out SGPA, CGPA and what the target needs', () => {
    const g = gradeSummary(
      [c({ credits: '4', grade: '9' }), c({ credits: '2', grade: '6' })],
      settings,
    );
    expect(g.sgpa).toBe(8);
    expect(g.cgpa).toBeCloseTo((700 + 48) / 106);
    expect(g.needed).toBeCloseTo((7.5 * 106 - 700) / 6);
  });

  it('leaves subjects without a grade out of the SGPA', () => {
    const g = gradeSummary(
      [c({ credits: '4', grade: '9' }), c({ credits: '4', grade: '' })],
      settings,
    );
    expect(g).toMatchObject({ sgpa: 9, graded: 1 });
  });

  it('adds up weighted marks', () => {
    const marks = [
      { got: '15', max: '20', weight: '20' },
      { got: '5', max: '10', weight: '' },
    ] as Mark[];
    expect(weightedMarks(marks)).toEqual({ got: 15, max: 20 });
  });
});
