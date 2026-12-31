import { MATERIAL_KINDS } from '@/lib/constants';
import type { Course } from '@/lib/types';

export const subjectType = (c?: Course | null): string =>
  c?.type && MATERIAL_KINDS[c.type] ? c.type : 'Classroom';
