import { WEEKDAYS_LONG, type IsoDate } from '@/lib/dates';
import { all, isOpen, isUnfinishedPost, sourceOf } from '@/lib/items';
import type { Items, Kind } from '@/lib/types';
import { joinCommas } from '@/lib/utils';
import { examOn, swapOn, termOf } from '@/features/timetable/semester';

export interface AgendaEntry {
  /** missing for things that come from the semester dates, which cannot be opened */
  id?: string;
  kind?: Kind;
  title: string;
  detail: string;
  tone?: 'strong' | 'off';
}

/** Everything that falls on a date, from every part of the planner. */
export function agendaFor(items: Items, d: IsoDate): AgendaEntry[] {
  const t = termOf(items);
  const list: AgendaEntry[] = [];
  const exam = examOn(items, d);
  const swap = swapOn(items, d);
  if (t?.off[d]) list.push({ title: t.off[d], detail: 'No classes', tone: 'off' });
  if (exam) list.push({ title: exam, detail: 'Exam period', tone: 'strong' });
  if (swap != null)
    list.push({ title: `${WEEKDAYS_LONG[swap]}’s timetable`, detail: 'Compensatory classes' });
  if (t?.start === d) list.push({ title: 'Semester starts', detail: t.title });
  if (t?.end === d) list.push({ title: 'Last teaching day', detail: t.title });

  const add = <K extends Kind>(
    kind: K,
    detail: (o: ReturnType<typeof all<K>>[number]) => string,
    keep: (o: ReturnType<typeof all<K>>[number]) => boolean,
    isStrong: (o: ReturnType<typeof all<K>>[number]) => boolean = () => false,
  ) => {
    for (const o of all(items, kind))
      if (keep(o))
        list.push({
          id: o.id,
          kind,
          title: (o as { title: string }).title,
          detail: detail(o),
          tone: isStrong(o) ? 'strong' : undefined,
        });
  };

  const events = all(items, 'event')
    .filter((e) => e.date === d)
    .sort((a, b) => (a.time || '').localeCompare(b.time || ''));
  for (const e of events)
    list.push({
      id: e.id,
      kind: 'event',
      title: e.title,
      detail: joinCommas(e.type, e.time),
      tone: e.type === 'Exam' || e.type === 'Quiz' ? 'strong' : undefined,
    });

  const always = () => true;
  add(
    'project',
    () => 'Project deadline',
    (p) => p.due === d && p.status !== 'Done',
    always,
  );
  add(
    'aim',
    () => 'Deadline',
    (a) => a.due === d,
    always,
  );
  add(
    'post',
    (p) => `${p.channel}, ${p.stage}`,
    (p) => p.due === d && isUnfinishedPost(p),
  );
  add(
    'app',
    (a) => a.stage || 'Application',
    (a) => a.due === d && a.stage !== 'Closed',
    always,
  );
  add(
    'task',
    (x) => sourceOf(items, x) || 'Task',
    (x) => x.due === d && isOpen(x),
  );
  return list;
}
