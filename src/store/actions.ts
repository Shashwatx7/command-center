import { PIPELINES } from '@/lib/constants';
import { addDays, daysBetween, relativeDay, today, type IsoDate } from '@/lib/dates';
import { all, get } from '@/lib/items';
import { parseQuickAdd } from '@/lib/quick-add';
import { addItem, getItems, patchItem, putItem } from './planner';
import { toast } from './ui';

/** Things the planner does that touch more than one field. */

export function moveTask(id: string, lane: string) {
  const t = get(getItems(), 'task', id);
  if (t && t.lane !== lane) patchItem<'task'>(id, { lane, doneAt: lane === 'Done' ? today() : '' });
}

export function toggleHabit(id: string, day: IsoDate) {
  const h = get(getItems(), 'habit', id);
  if (!h) return;
  const days = { ...h.days };
  if (days[day]) delete days[day];
  else days[day] = true;
  patchItem<'habit'>(id, { days });
}

/** Adds from the box at the top. Returns false when there was nothing to add. */
export function quickAdd(text: string): boolean {
  const o = parseQuickAdd(text);
  if (!o.title) return false;
  const due = o.due || today();
  const id = addItem('task', { ...o, due });
  if (!id) return false;
  toast(`Added "${o.title}" for ${relativeDay(due).toLowerCase()}`, () => putItem(id, null));
  return true;
}

/** Adds from the daily to-do panel. */
export function addDaily(text: string, repeats: boolean): boolean {
  const o = parseQuickAdd(text);
  if (!o.title) return false;
  if (repeats) return !!addItem('habit', { title: o.title });
  if (!addItem('task', { ...o, due: o.due || today() })) return false;
  if (o.due > today()) toast(`Saved for ${relativeDay(o.due).toLowerCase()}`);
  return true;
}

/** Adds the usual steps to a project, spread evenly up to its deadline. */
export function addSteps(project: string, steps: [title: string, share: number][], end?: IsoDate) {
  const span = end ? Math.max(0, daysBetween(today(), end)) : 0;
  steps.forEach(([title, share], i) =>
    addItem('task', {
      title,
      project,
      lane: 'To do',
      priority: 'Normal',
      order: i,
      due: end ? addDays(today(), Math.round(span * share)) : '',
    }),
  );
}

export function advancePost(id: string) {
  const p = get(getItems(), 'post', id);
  const stages = p && PIPELINES[p.channel];
  const next = stages?.[stages.indexOf(p!.stage) + 1];
  if (!p || !next) return;
  const was = { stage: p.stage, doneAt: p.doneAt || '' };
  if (patchItem<'post'>(id, { stage: next, doneAt: next === stages.at(-1) ? today() : '' }))
    toast(`"${p.title}" moved to ${next.toLowerCase()}`, () => patchItem<'post'>(id, was));
}

/** Starts a reel idea from every published article. */
export function reuseArticles() {
  all(getItems(), 'post')
    .filter((p) => p.channel === 'Writing' && p.stage === 'Published')
    .forEach((p) =>
      addItem('post', {
        title: p.title,
        channel: 'Instagram',
        stage: 'Idea',
        due: '',
        url: '',
        notes: `Based on ${p.url || 'the article'}`,
      }),
    );
}

export function countClass(id: string, went: boolean) {
  const c = get(getItems(), 'course', id);
  if (!c) return;
  const was = { attended: c.attended || 0, held: c.held || 0 };
  const now = { attended: Number(was.attended) + Number(went), held: Number(was.held) + 1 };
  if (patchItem<'course'>(id, now))
    toast(`${c.title}: ${went ? 'attended' : 'missed'} one class`, () =>
      patchItem<'course'>(id, was),
    );
}

/** Moves an item one place in its list and renumbers the list. */
export function reorder(list: { id: string; order?: number }[], id: string, by: number) {
  const next = [...list];
  const i = next.findIndex((x) => x.id === id);
  const j = i + by;
  if (i < 0 || !next[j]) return;
  [next[i], next[j]] = [next[j], next[i]];
  next.forEach((x, order) => x.order !== order && patchItem<'track'>(x.id, { order }));
}
