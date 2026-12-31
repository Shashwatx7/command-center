import { PIPELINES, PROJECT_PLANS } from '@/lib/constants';
import { today } from '@/lib/dates';
import { get } from '@/lib/items';
import { goTo } from '@/lib/router';
import type { Item, Topic } from '@/lib/types';
import { addSteps } from '@/store/actions';
import { addItem, getItems, patchItem, putItem } from '@/store/planner';
import type { FormKind } from './definitions';

export interface FormTarget {
  kind: FormKind;
  id?: string;
  preset: Record<string, string>;
}

type Fields = Record<string, string>;

/** What is wrong with a form, in words for the person filling it in. */
export function findProblem(kind: FormKind, o: Fields): string | null {
  if ('title' in o && !o.title) return 'Give it a name first.';
  if (kind === 'slot' && o.end && o.end <= o.start) return 'The class must end after it starts.';
  if (kind === 'mark' && !(Number(o.max) > 0)) return '"Out of" must be more than zero.';
  if (kind === 'course' && Number(o.attended) > Number(o.held))
    return 'Classes attended cannot be more than classes held.';
  return null;
}

/** One topic per line. Topics that were already there keep their status, link and notes. */
export function topicsFromText(text: string, had: Topic[] = []): Topic[] {
  const known = new Map(had.map((x) => [x.t, x]));
  const names = text
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean);
  return [...new Set(names)].map((t) => known.get(t) ?? { t, d: false });
}

/** Fills in what the form does not ask for. */
function complete({ kind, id, preset }: FormTarget, fields: Fields): Record<string, unknown> {
  const items = getItems();
  const o: Record<string, unknown> = { ...fields };
  switch (kind) {
    case 'track':
      delete o.list;
      o.topics = topicsFromText(fields.list, get(items, 'track', id)?.topics);
      if (!id) Object.assign(o, { group: preset.group || 'prep', order: Date.now() });
      break;
    case 'post': {
      const stages = PIPELINES[fields.channel];
      if (!stages.includes(fields.stage)) o.stage = stages[0];
      o.doneAt = o.stage === stages.at(-1) ? get(items, 'post', id)?.doneAt || today() : '';
      break;
    }
    case 'section':
      if (!id) o.order = Date.now();
      break;
    case 'page':
      if (get(items, 'page', id)?.section !== fields.section) o.order = Date.now();
      break;
    case 'task':
      if (!fields.project && !fields.course && !fields.due) o.due = today();
      o.doneAt = fields.lane === 'Done' ? get(items, 'task', id)?.doneAt || today() : '';
      break;
  }
  return o;
}

/** Saves a form that has no problems. Returns false when it could not be saved. */
export function saveForm(target: FormTarget, fields: Fields): boolean {
  const { kind, id, preset } = target;
  const { steps, ...rest } = fields;
  if (kind === 'settings')
    return putItem('settings', { ...getItems().settings, ...rest, kind: 'settings' } as Item);

  const o = complete(target, rest);
  if (id) return patchItem(id, o);

  const added = addItem(kind, { ...preset, ...o } as never);
  if (!added) return false;
  if (kind === 'project') {
    if (steps === 'yes') addSteps(added, PROJECT_PLANS[rest.type], rest.due);
    goTo(`project-${added}`);
  }
  if (kind === 'course') goTo(`subject-${added}`);
  if (kind === 'section') goTo(`section-${added}`);
  return true;
}
