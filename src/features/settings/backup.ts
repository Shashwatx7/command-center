import { isRetired, withNewNames } from '@/lib/items';
import type { Item, Items, Kind } from '@/lib/types';

const KINDS: ReadonlySet<string> = new Set<Kind>([
  'project',
  'task',
  'event',
  'app',
  'habit',
  'course',
  'slot',
  'mat',
  'mark',
  'post',
  'aim',
  'section',
  'page',
  'track',
  'term',
  'settings',
]);

/** A backup is the list of [id, item] pairs as text. */
export const toBackup = (items: Items): string =>
  JSON.stringify(Object.entries(items).filter(([, o]) => !isRetired(o)));

/** Reads a backup, skipping anything this planner does not know. Throws when nothing is usable. */
export function fromBackup(text: string): [string, Item][] {
  const parsed: unknown = JSON.parse(text);
  if (!Array.isArray(parsed)) throw new Error('not a list');
  const usable = parsed.filter(
    (x): x is [string, Item] =>
      Array.isArray(x) &&
      typeof x[0] === 'string' &&
      /^[\w-]{1,80}$/.test(x[0]) &&
      KINDS.has((x[1] as Item | undefined)?.kind ?? '') &&
      !isRetired(x[1] as Item),
  );
  if (!usable.length) throw new Error('nothing to restore');
  return usable.map(([id, item]) => [id, withNewNames(item)]);
}
