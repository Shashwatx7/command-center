import type { AttendanceMark, Course } from '@/lib/types';

const MARK_KEY = /^\d{4}-\d\d-\d\d_/;
const isMark = (v: unknown): v is AttendanceMark => v === 'p' || v === 'a';

/**
 * The first version saved notes and attendance marks in the same `log` field. Marking a class then
 * turned the notes into numbered letters. These two read both the old and the new shape.
 */
export function marksOf(c: Course): Record<string, AttendanceMark> {
  const old =
    c.log && typeof c.log === 'object'
      ? Object.entries(c.log).filter(([k, v]) => MARK_KEY.test(k) && isMark(v))
      : [];
  return { ...(Object.fromEntries(old) as Record<string, AttendanceMark>), ...c.marks };
}

export function notesOf(c: Course): string {
  if (!c.log) return '';
  if (typeof c.log === 'string') return c.log;
  return Object.entries(c.log)
    .filter(([k]) => /^\d+$/.test(k))
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([, letter]) => letter)
    .join('');
}

/** The change that marks one class, or clears the mark when it is chosen again. */
export function toggleMark(c: Course, key: string, value: AttendanceMark) {
  const marks = marksOf(c);
  if (marks[key] === value) delete marks[key];
  else marks[key] = value;
  return { marks, log: notesOf(c) };
}

export interface Attendance {
  present: number;
  held: number;
  /** null until a class has been marked */
  percent: number | null;
  isBad: boolean;
  advice: string;
}

export function attendanceOf(c: Course, minimum: string | number): Attendance {
  const marks = Object.values(marksOf(c));
  const present = (Number(c.attended) || 0) + marks.filter((x) => x === 'p').length;
  const held = (Number(c.held) || 0) + marks.length;
  const min = Math.min(100, Number(minimum) || 0) / 100;
  if (!held) return { present, held, percent: null, isBad: false, advice: 'No classes marked yet' };

  // the tiny margin stops rounding from turning exactly 75% into just under 75%
  const percent = (100 * present) / held;
  if (present < min * held - 1e-9) {
    const need = Math.ceil((min * held - present) / (1 - min) - 1e-9);
    const advice = min < 1 ? `Attend the next ${need} to reach ${minimum}%` : 'Below your minimum';
    return { present, held, percent, isBad: true, advice };
  }
  const spare = min ? Math.floor(present / min - held + 1e-9) : Infinity;
  let advice = 'You cannot miss the next one';
  if (spare === Infinity) advice = 'No minimum set';
  else if (spare) advice = `You can miss ${spare} more`;
  return { present, held, percent, isBad: false, advice };
}
