import { all, get } from '@/lib/items';
import type { Item, Items, Slot, WithId } from '@/lib/types';
import { getItems, newId, putItem } from '@/store/planner';
import { toast } from '@/store/ui';
import { groupSlots, periodsFor, type Period } from './semester';

export type Side = 'before' | 'after';

/** The periods a class covers, and the free-to-merge ones just before and after it. */
export function blockOf(items: Items, slot: WithId<Slot>) {
  const periods = periodsFor(all(items, 'slot'));
  const [{ from, to }] = groupSlots([slot], periods);
  const teaching = (p?: Period) => (p && !p.isLunch ? p : undefined);
  return {
    covers: periods.slice(from, to + 1).filter((p) => !p.isLunch),
    before: teaching(periods[from - 1]),
    after: teaching(periods[to + 1]),
  };
}

type Changes = [id: string, item: Item | null][];

/** Stretches a class over the next period. The same subject's class there becomes part of it. */
export function mergeChanges(items: Items, id: string, side: Side): Changes {
  const slot = get(items, 'slot', id);
  const added = slot && blockOf(items, slot)[side];
  if (!added) return [];
  const taken = all(items, 'slot').filter(
    (s) =>
      s.id !== id &&
      s.course === slot.course &&
      Number(s.wd) === Number(slot.wd) &&
      blockOf(items, s).covers.some((p) => p.start === added.start),
  );
  const parts = [added, ...taken.map((s) => ({ start: s.start, end: s.end || added.end }))];
  const merged: Slot =
    side === 'before'
      ? { ...slot, start: parts.map((p) => p.start).sort()[0] }
      : {
          ...slot,
          end: parts
            .map((p) => p.end)
            .sort()
            .at(-1),
        };
  return [[id, merged], ...taken.map((s): [string, null] => [s.id, null])];
}

/** Turns a long class into one class for each period it covers. */
export function splitChanges(items: Items, id: string): Changes {
  const slot = get(items, 'slot', id);
  const covers = slot ? blockOf(items, slot).covers : [];
  if (!slot || covers.length < 2) return [];
  return covers.map(({ start, end }, i) => [i ? newId('slot') : id, { ...slot, start, end }]);
}

/** Saves the changes and offers to undo them. `before` is how things were. */
export function applyBlock(before: Items, changes: Changes, text: string) {
  if (!changes.length || !changes.every(([id, item]) => putItem(id, item))) return;
  toast(text, () => changes.forEach(([id]) => putItem(id, before[id] ?? null)));
}

export const mergeBlock = (before: Items, id: string, side: Side) =>
  applyBlock(before, mergeChanges(getItems(), id, side), 'Merged into one block');

export const splitBlock = (before: Items, id: string) =>
  applyBlock(before, splitChanges(getItems(), id), 'Split into separate classes');
