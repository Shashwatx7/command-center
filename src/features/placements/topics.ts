import { TOPIC_STATUS } from '@/lib/constants';
import { get } from '@/lib/items';
import type { Topic } from '@/lib/types';
import { getItems, patchItem } from '@/store/planner';
import { toast } from '@/store/ui';

const [NOT_STARTED, LEARNING, DONE, AGAIN] = TOPIC_STATUS;

export function topicStatus(x: Topic): string {
  if (x.d) return x.st === AGAIN ? AGAIN : DONE;
  return x.st === LEARNING ? LEARNING : NOT_STARTED;
}
export const isDoneStatus = (s: string) => s === DONE || s === AGAIN;
/** Only these say something the tick does not already show. */
export const isNotableStatus = (s: string) => s === LEARNING || s === AGAIN;

const BULLET = /^\s*(?:[-*•]|\d+[.)])\s+/;

/** Adds topics that are not on the list yet; a pasted list can have bullets or numbers. */
export function addTopics(trackId: string, names: string[]): boolean {
  const track = get(getItems(), 'track', trackId);
  if (!track) return false;
  const known = new Set(track.topics.map((x) => x.t.toLowerCase()));
  const fresh: Topic[] = [];
  for (const raw of names) {
    const t = raw.replace(BULLET, '').trim().slice(0, 200);
    if (!t || known.has(t.toLowerCase())) continue;
    known.add(t.toLowerCase());
    fresh.push({ t, d: false });
  }
  if (!fresh.length) {
    toast('That topic is already on the list.');
    return false;
  }
  const was = track.topics;
  if (!patchItem<'track'>(trackId, { topics: [...was, ...fresh] })) return false;
  if (fresh.length > 1)
    toast(`Added ${fresh.length} topics`, () => patchItem<'track'>(trackId, { topics: was }));
  return true;
}

/** Topics have no id, so they are found by name in case the list changed on another device. */
export function changeTopics(
  trackId: string,
  name: string,
  change: (topics: Topic[], index: number) => Topic[],
): boolean {
  const topics = get(getItems(), 'track', trackId)?.topics ?? [];
  const i = topics.findIndex((x) => x.t === name);
  if (i < 0) {
    toast('That topic changed somewhere else. Open it again.');
    return false;
  }
  return patchItem<'track'>(trackId, { topics: change([...topics], i) });
}
