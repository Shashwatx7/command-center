import type { Course, Mark, Settings } from '@/lib/types';

export interface GradeSummary {
  graded: number;
  sgpa: number | null;
  cgpa: number | null;
  /** SGPA needed this semester to reach the target CGPA */
  needed: number | null;
}

export function gradeSummary(courses: Course[], s: Settings): GradeSummary {
  const graded = courses.filter((c) => c.grade !== '' && c.grade != null && Number(c.credits));
  const credits = graded.reduce((n, c) => n + Number(c.credits), 0);
  const points = graded.reduce((n, c) => n + Number(c.credits) * Number(c.grade), 0);
  const allCredits = courses.reduce((n, c) => n + (Number(c.credits) || 0), 0);
  const pastCredits = Number(s.credits) || 0;
  const pastCgpa = Number(s.cg) || 0;
  const target = Number(s.target) || 0;
  const hasPast = !!pastCredits && !!pastCgpa;

  return {
    graded: graded.length,
    sgpa: credits ? points / credits : null,
    cgpa: credits && hasPast ? (pastCgpa * pastCredits + points) / (pastCredits + credits) : null,
    needed:
      target && allCredits && hasPast
        ? (target * (pastCredits + allCredits) - pastCgpa * pastCredits) / allCredits
        : null,
  };
}

/** Weighted marks so far: points got, out of the weights that have been marked. */
export function weightedMarks(marks: Mark[]): { got: number; max: number } {
  const weighted = marks.filter((m) => Number(m.weight) > 0);
  return {
    max: weighted.reduce((n, m) => n + Number(m.weight), 0),
    got: weighted.reduce((n, m) => n + (Number(m.weight) * Number(m.got)) / Number(m.max), 0),
  };
}
