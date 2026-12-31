import { today } from '@/lib/dates';
import { htmlToText } from '@/lib/html';
import { get, isRetired } from '@/lib/items';
import type { Item, Items, WithId } from '@/lib/types';

/** The page an item lives on, as a hash without the #. Empty for things that have no page. */
export function routeOf(items: Items, o: WithId<Item>): string {
  switch (o.kind) {
    case 'page':
    case 'section':
    case 'project':
      return `${o.kind}-${o.id}`;
    case 'course':
      return `subject-${o.id}`;
    case 'mat':
      return `subject-${o.course}`;
    case 'task':
      if (get(items, 'project', o.project)) return `project-${o.project}`;
      if (get(items, 'course', o.course)) return `subject-${o.course}`;
      return (o.due ?? '') > today() ? 'calendar' : 'today';
    case 'event':
      return 'calendar';
    case 'app':
      return 'applications';
    case 'habit':
      return 'today';
    case 'track':
      return 'placements';
    case 'post':
      return { Writing: 'writing', Instagram: 'instagram' }[o.channel] ?? 'lfx';
    default:
      return '';
  }
}

export function kindLabel(items: Items, o: Item): string {
  switch (o.kind) {
    case 'app':
      return 'application';
    case 'course':
      return 'subject';
    case 'mat':
      return 'content';
    case 'track':
      return 'topics';
    case 'post':
      return o.channel;
    case 'habit':
      return 'daily to-do';
    case 'task':
      return get(items, 'project', o.project) ? 'step' : 'to-do';
    default:
      return o.kind;
  }
}

const SEARCHED = ['title', 'body', 'summary', 'notes', 'log', 'role', 'code'] as const;

export function searchItems(items: Items, query: string, limit = 7): WithId<Item>[] {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  return Object.entries(items)
    .map(([id, o]) => ({ ...o, id }))
    .filter((o) => !isRetired(o) && routeOf(items, o))
    .filter((o) => {
      const fields = o as unknown as Record<string, unknown>;
      const text = SEARCHED.map((k) => (typeof fields[k] === 'string' ? fields[k] : '')).join(' ');
      return `${text} ${o.kind === 'page' ? htmlToText(o.html) : ''}`.toLowerCase().includes(q);
    })
    .slice(0, limit);
}
