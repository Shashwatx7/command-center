import { isFinalStage } from './constants';
import { today, type IsoDate } from './dates';
import type {
  Course,
  Item,
  ItemOf,
  Items,
  Kind,
  Page,
  Project,
  Settings,
  Task,
  WithId,
} from './types';

/** DSA tracking was removed. Old items for it may still be saved; they are ignored everywhere. */
export function isRetired(o: Item): boolean {
  const old = o as { kind: string; group?: string; for?: string };
  return old.kind === 'prob' || old.kind === 'sync' || old.group === 'dsa' || old.for === 'dsa';
}

export const all = <K extends Kind>(items: Items, kind: K): WithId<ItemOf<K>>[] =>
  Object.entries(items)
    .filter(([, o]) => o.kind === kind && !isRetired(o))
    .map(([id, o]) => ({ ...(o as ItemOf<K>), id }));

/** One item, or null when it is missing or is another kind of thing. */
export function get<K extends Kind>(
  items: Items,
  kind: K,
  id: string | undefined,
): WithId<ItemOf<K>> | null {
  const o = id ? items[id] : undefined;
  return o?.kind === kind ? { ...(o as ItemOf<K>), id: id! } : null;
}

export type FullSettings = Settings & { name: string; min: string | number };
export const settingsOf = (items: Items): FullSettings => ({
  name: 'Shashwat',
  min: 75,
  ...(items.settings as Settings | undefined),
  kind: 'settings',
});

export const isOpen = (t: Task) => t.lane !== 'Done';

type Sortable = { due?: IsoDate; priority?: string; order?: number };
/** Earliest date first, then high priority, then the order they were added. Undated goes last. */
export const byDue = (a: Sortable, b: Sortable): number =>
  (a.due || '9').localeCompare(b.due || '9') ||
  Number(b.priority === 'High') - Number(a.priority === 'High') ||
  (a.order || 0) - (b.order || 0);

export const byOrder = (a: { order?: number }, b: { order?: number }) =>
  (a.order ?? 0) - (b.order ?? 0);

/** The project or subject a to-do belongs to. */
export const sourceOf = (items: Items, t: Task): string =>
  get(items, 'project', t.project)?.title || get(items, 'course', t.course)?.title || '';

export const coursesOf = (items: Items): WithId<Course>[] =>
  all(items, 'course').sort(
    (a, b) => (a.order ?? 99) - (b.order ?? 99) || (a.created || '').localeCompare(b.created || ''),
  );

export const sectionsOf = (items: Items) => all(items, 'section').sort(byOrder);
export const pagesOf = (items: Items, section: string): WithId<Page>[] =>
  all(items, 'page')
    .filter((p) => p.section === section)
    .sort(byOrder);
export const tracksOf = (items: Items) =>
  all(items, 'track').sort((a, b) => (a.order ?? 99) - (b.order ?? 99));

/** Open to-dos for today: due by now or already started, unless their project is paused. */
export const todaysTasks = (items: Items, d = today()): WithId<Task>[] =>
  openTasks(items).filter((t) => (t.due && t.due <= d) || t.lane === 'Doing');

export const openTasks = (items: Items): WithId<Task>[] =>
  all(items, 'task')
    .filter((t) => isOpen(t) && get(items, 'project', t.project)?.status !== 'Paused')
    .sort(byDue);

export interface ProjectHealth {
  total: number;
  done: number;
  percent: number;
  isBad: boolean;
  label: string;
}

export function projectHealth(items: Items, p: WithId<Project>): ProjectHealth {
  const steps = all(items, 'task').filter((t) => t.project === p.id);
  const done = steps.filter((t) => !isOpen(t)).length;
  const late = steps.filter((t) => isOpen(t) && t.due && t.due < today()).length;
  const isOver = p.status !== 'Done' && !!p.due && p.due < today();
  const percent = steps.length
    ? Math.round((100 * done) / steps.length)
    : p.status === 'Done'
      ? 100
      : 0;

  let label = 'No steps yet';
  if (p.status !== 'Active') label = p.status || 'Idea';
  else if (isOver) label = 'Past deadline';
  else if (late) label = `${late} step${late === 1 ? '' : 's'} late`;
  else if (steps.length) label = done === steps.length ? 'All steps done' : 'On track';

  return {
    total: steps.length,
    done,
    percent,
    isBad: p.status !== 'Done' && (isOver || late > 0),
    label,
  };
}

export const isUnfinishedPost = (p: ItemOf<'post'>) => !isFinalStage(p.channel, p.stage);

/** Projects that are not coursework. Those live on their subject's page. */
export const ownProjects = (items: Items) =>
  all(items, 'project').filter((p) => !get(items, 'course', p.course));

/** YouTube became Instagram, so anything saved under the old name moves over. */
export const withNewNames = (o: Item): Item =>
  o.kind === 'post' && o.channel === 'YouTube' ? { ...o, channel: 'Instagram' } : o;
