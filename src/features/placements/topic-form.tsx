import type { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { TOPIC_STATUS } from '@/lib/constants';
import { get } from '@/lib/items';
import { getItems, patchItem, useItems } from '@/store/planner';
import { closeDialog, toast } from '@/store/ui';
import { changeTopics, isDoneStatus, topicStatus } from './topics';

export function TopicForm({ track, topic }: { track: string; topic: string }) {
  const topics = get(useItems(), 'track', track)?.topics ?? [];
  const index = topics.findIndex((x) => x.t === topic);
  const x = topics[index];
  if (!x) return null;

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const text = (k: string) => String(data.get(k)).trim();
    const t = text('title');
    const st = text('st');
    if (!t) return toast('Give it a name first.');
    const isTaken = topics.some((o, i) => i !== index && o.t.toLowerCase() === t.toLowerCase());
    if (isTaken) return toast('That topic is already on the list.');
    const saved = changeTopics(track, topic, (l, i) =>
      l.with(i, { ...l[i], t, st, d: isDoneStatus(st), url: text('url'), n: text('n') }),
    );
    if (saved) closeDialog();
  };

  const remove = () => {
    const was = get(getItems(), 'track', track)?.topics;
    if (!changeTopics(track, topic, (l, i) => l.toSpliced(i, 1))) return;
    closeDialog();
    toast(`Deleted "${topic}"`, () => patchItem<'track'>(track, { topics: was }));
  };

  const move = (by: number) =>
    changeTopics(track, topic, (l, i) => {
      const moved = l[i];
      return l.toSpliced(i, 1).toSpliced(i + by, 0, moved);
    });

  return (
    <form onSubmit={submit}>
      <Field name="title" label="Topic" type="text" value={x.t} required wide />
      <Field name="st" label="Status" type={TOPIC_STATUS} value={topicStatus(x)} />
      <Field name="url" label="Link" type="url" value={x.url} />
      <Field name="n" label="Notes" type="area" value={x.n} />
      <div className="foot">
        <Button variant="danger" onClick={remove}>
          Delete
        </Button>
        <Button disabled={index === 0} onClick={() => move(-1)}>
          Move up
        </Button>
        <Button disabled={index === topics.length - 1} onClick={() => move(1)}>
          Move down
        </Button>
        <Button onClick={closeDialog}>Cancel</Button>
        <Button variant="primary" type="submit">
          Save
        </Button>
      </div>
    </form>
  );
}
