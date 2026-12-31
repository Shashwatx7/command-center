import { create } from 'zustand';
import { plural, today } from '@/lib/dates';
import { isRetired, withNewNames } from '@/lib/items';
import { writeLocal } from '@/lib/storage';
import type { Item, ItemOf, Items, Kind } from '@/lib/types';
import { toast } from './ui';

export type Phase = 'opening' | 'unreachable' | 'signed-out' | 'loading' | 'ready' | 'lost';

interface PlannerState {
  items: Items;
  phase: Phase;
  notice: string;
}

export interface Backend {
  set(id: string, item: Item): void;
  delete(id: string): void;
}

export const usePlanner = create<PlannerState>(() => ({ items: {}, phase: 'opening', notice: '' }));
export const useItems = () => usePlanner((s) => s.items);
export const getItems = () => usePlanner.getState().items;

/** What is waiting to be written: an item, or null to delete it. */
const pending = new Map<string, Item | null>();
const timers = new Map<string, ReturnType<typeof setTimeout>>();
const beforeFlush = new Set<() => void>();
const SLOW_SAVE_MS = 600;
let backend: Backend | null = null;

export const setNotice = (notice: string) => usePlanner.setState({ notice });

/** Used when no Firebase project is set up: everything stays in this browser. */
export function connectLocal(saved: [string, Item][]) {
  backend = {
    set: () => writeLocal('cc-items', Object.entries(getItems())),
    delete: () => writeLocal('cc-items', Object.entries(getItems())),
  };
  usePlanner.setState({
    items: Object.fromEntries(saved),
    phase: 'ready',
    notice: 'Saving in this browser only.',
  });
}

export function connect(b: Backend) {
  backend = b;
  usePlanner.setState({ phase: 'loading', notice: '' });
}

export function disconnect(notice: string) {
  usePlanner.setState({ phase: 'lost', notice });
}

/** Takes in what the database holds, without undoing changes that are still on their way out. */
export function receive(docs: readonly (readonly [string, Item])[], complete: boolean) {
  const { items } = usePlanner.getState();
  const next: Record<string, Item> = complete ? {} : { ...items };
  for (const [id, item] of docs) if (!pending.has(id)) next[id] = withNewNames(item);
  for (const [id, item] of pending) {
    if (item) next[id] = item;
    else delete next[id];
  }
  usePlanner.setState(complete ? { items: next, phase: 'ready', notice: '' } : { items: next });
}

function flush(id: string) {
  clearTimeout(timers.get(id));
  timers.delete(id);
  const item = pending.get(id);
  if (item === undefined || !backend) return;
  pending.delete(id);
  if (item) backend.set(id, item);
  else backend.delete(id);
}

/** Runs before everything is written out, for editors that hold unsaved text. */
export function onBeforeFlush(f: () => void) {
  beforeFlush.add(f);
  return () => void beforeFlush.delete(f);
}

export function flushAll() {
  beforeFlush.forEach((f) => f());
  [...pending.keys()].forEach(flush);
}

export const newId = (kind: string) =>
  kind + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/** Saves an item, or deletes it when `item` is null. `slow` waits for a pause in typing. */
export function putItem(id: string, item: Item | null, slow = false): boolean {
  const { items, phase } = usePlanner.getState();
  if (phase !== 'ready') {
    toast('Still loading your data. Try again in a moment.');
    return false;
  }
  const next = { ...items };
  let value: Item | null = null;
  if (item) {
    // drops the id added for display, and anything undefined, which cannot be saved
    value = JSON.parse(JSON.stringify({ ...item, id: undefined })) as Item;
    next[id] = value;
  } else delete next[id];
  pending.set(id, value);
  usePlanner.setState({ items: next });
  clearTimeout(timers.get(id));
  if (slow)
    timers.set(
      id,
      setTimeout(() => flush(id), SLOW_SAVE_MS),
    );
  else flush(id);
  return true;
}

export function patchItem<K extends Kind>(
  id: string,
  change: Partial<Omit<ItemOf<K>, 'kind'>>,
  slow = false,
): boolean {
  const cur = getItems()[id];
  return !!cur && putItem(id, { ...cur, ...change } as Item, slow);
}

export function addItem<K extends Kind>(kind: K, fields: Omit<ItemOf<K>, 'kind'>): string | null {
  const id = newId(kind);
  return putItem(id, { kind, created: today(), ...fields } as unknown as Item) ? id : null;
}

/** Things that belong to an item and go when it goes. */
function belongings(id: string, items: Items): string[] {
  const owner = items[id];
  return Object.entries(items)
    .filter(([, o]) => {
      if (owner.kind === 'project') return o.kind === 'task' && o.project === id;
      if (owner.kind === 'section') return o.kind === 'page' && o.section === id;
      if (owner.kind === 'course')
        return (o.kind === 'slot' || o.kind === 'mat' || o.kind === 'mark') && o.course === id;
      return false;
    })
    .map(([i]) => i);
}

export function removeItem(id: string) {
  const items = getItems();
  const item = items[id];
  if (!item) return;
  const gone = [id, ...belongings(id, items)];
  const old = gone.map((i) => [i, items[i]] as const);
  if (!putItem(id, null)) return;
  gone.slice(1).forEach((i) => putItem(i, null));

  const name = ('title' in item && item.title) || (item.kind === 'page' ? 'Untitled page' : 'item');
  const pages =
    item.kind === 'section' && gone.length > 1 ? ` and ${plural(gone.length - 1, 'page')}` : '';
  toast(`Deleted "${name}"${pages}`, () => old.forEach(([i, v]) => putItem(i, v)));
}

export const activeItems = (): [string, Item][] =>
  Object.entries(getItems()).filter(([, o]) => !isRetired(o));

if (typeof window !== 'undefined') {
  addEventListener('pagehide', flushAll);
  document.addEventListener('visibilitychange', () => document.hidden && flushAll());
}
