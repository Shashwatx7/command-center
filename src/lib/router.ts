import { useSyncExternalStore } from 'react';

/** Addresses look like #calendar or #project-<id>, so old bookmarks keep working. */
export const PAGES = [
  'today',
  'subjects',
  'timetable',
  'work',
  'writing',
  'instagram',
  'lfx',
  'notebook',
  'calendar',
  'placements',
  'applications',
] as const;
export type PageName = (typeof PAGES)[number] | 'project' | 'subject';

export interface Route {
  page: PageName;
  /** a project, a subject, or a notebook page or section */
  id?: string;
}

const RENAMED: Record<string, string> = {
  projects: 'work',
  opensource: 'lfx',
  youtube: 'instagram',
};

export function parseHash(hash: string): Route {
  const h = hash.replace(/^#/, '');
  const m = h.match(/^(project|subject|page|section)-(.+)$/);
  if (m) return { page: m[1] === 'project' || m[1] === 'subject' ? m[1] : 'notebook', id: m[2] };
  const name = RENAMED[h] ?? h;
  return { page: (PAGES as readonly string[]).includes(name) ? (name as PageName) : 'today' };
}

const subscribe = (f: () => void) => {
  addEventListener('hashchange', f);
  return () => removeEventListener('hashchange', f);
};
export const useHash = () => useSyncExternalStore(subscribe, () => location.hash);
export const goTo = (page: string) => void (location.hash = page);
