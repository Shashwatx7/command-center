import { useEffect, useRef, type CSSProperties } from 'react';
import { Empty, SectionHeader } from '@/components/shared/headings';
import { AnimatedNumber } from '@/components/ui/animated-number';
import { useToday } from '@/lib/clock';
import {
  addDays,
  daysBetween,
  formatDate,
  plural,
  toDate,
  WEEKDAYS,
  WEEKDAYS_LONG,
  type IsoDate,
} from '@/lib/dates';
import type { Items, Term } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useItems } from '@/store/planner';
import { examOn, swapOn, teachingDays, termOf } from './semester';

const span = (days: IsoDate[]) => `${formatDate(days[0])} to ${formatDate(days.at(-1)!)}`;

export function SemesterMap() {
  const items = useItems();
  const day = useToday();
  const t = termOf(items);
  if (!t) return null;

  const teaching = teachingDays(items);
  const finished = teaching.filter((x) => x < day).length;
  const exams = Object.entries(t.exams);
  const last =
    exams
      .flatMap(([, days]) => days)
      .sort()
      .at(-1) || t.end;

  let state = `Day ${Math.min(teaching.length, teaching.filter((x) => x <= day).length)} of ${teaching.length}`;
  if (day < t.start) state = `Starts in ${plural(daysBetween(day, t.start), 'day')}`;
  else if (day > last) state = 'Finished';
  else if (day > t.end) state = 'Teaching finished';

  const daysOff = Object.entries(t.off)
    .filter(([x]) => x >= day)
    .sort(([a], [b]) => a.localeCompare(b));
  const swaps = Object.entries(t.swaps ?? {}).sort(([a], [b]) => a.localeCompare(b));

  return (
    <section className="mt-9">
      <SectionHeader title={t.title} />
      <div className="facts">
        <div>
          Semester<b>{state}</b>
          {formatDate(t.start)} to {formatDate(t.end)}
        </div>
        <div>
          Teaching days left
          <b>
            <AnimatedNumber value={teaching.length - finished} />
          </b>
          of {teaching.length}
        </div>
        {exams.map(([name, days]) => {
          let label = plural(daysBetween(day, days[0]), 'day');
          if (day > days.at(-1)!) label = 'Done';
          else if (day >= days[0]) label = 'On now';
          return (
            <div key={name}>
              {name}
              <b>{label}</b>
              {span(days)}
            </div>
          );
        })}
      </div>
      <Grid items={items} term={t} last={last} teaching={new Set(teaching)} day={day} />
      <div className="key">
        {[
          ['past', 'Finished'],
          ['on', 'Classes'],
          ['on sw', 'Saturday classes'],
          ['ex', 'Exams'],
          ['off', 'Holiday or no classes'],
        ].map(([tone, label]) => (
          <span key={label}>
            <i className={tone} />
            {label}
          </span>
        ))}
      </div>
      <div className="cols mt-7">
        <div>
          <section>
            <SectionHeader title="Holidays and days off" />
            {!daysOff.length && <Empty>None left.</Empty>}
            {daysOff.map(([x, name]) => (
              <div className="row" key={x}>
                <div className="grow">{name}</div>
                <span className="dim">{formatDate(x)}</span>
              </div>
            ))}
          </section>
        </div>
        <div>
          <section>
            <SectionHeader title="Saturday classes" />
            {swaps.map(([x, w]) => (
              <div className="row" key={x}>
                <div className="grow">{WEEKDAYS_LONG[w]}’s timetable</div>
                <span className="dim">{formatDate(x)}</span>
              </div>
            ))}
          </section>
        </div>
      </div>
    </section>
  );
}

interface GridProps {
  items: Items;
  term: Term;
  last: IsoDate;
  teaching: ReadonlySet<IsoDate>;
  day: IsoDate;
}

/** One square per day: weeks across, Monday to Saturday down. */
function Grid({ items, term: t, last, teaching, day }: GridProps) {
  const wrap = useRef<HTMLDivElement>(null);
  const monday = addDays(t.start, -((toDate(t.start).getDay() + 6) % 7));
  const weeks = Array.from({ length: Math.ceil((daysBetween(monday, last) + 1) / 7) }, (_, i) => i);

  useEffect(() => {
    const el = wrap.current;
    const now = el?.querySelector<HTMLElement>('i.now');
    if (el) el.scrollLeft = now ? now.offsetLeft - el.offsetLeft - 120 : 0;
  }, []);

  const lastWeek = addDays(monday, (weeks.length - 1) * 7);

  const monthLabel = (w: number) => {
    const first = Array.from({ length: 7 }, (_, i) => addDays(monday, w * 7 + i)).find(
      (x) => x.endsWith('-01') || (w === 0 && x === t.start),
    );
    return first ? toDate(first).toLocaleDateString('en-IN', { month: 'short' }) : '';
  };

  const cell = (x: IsoDate) => {
    const isOutside = x < t.start || x > last;
    const swap = swapOn(items, x);
    const exam = examOn(items, x);
    let tone = 'none';
    if (!isOutside) {
      if (t.off[x]) tone = 'off';
      else if (exam) tone = 'ex';
      else if (teaching.has(x)) tone = x < day ? 'past' : 'on';
    }
    const what =
      t.off[x] ||
      exam ||
      (swap != null && `${WEEKDAYS_LONG[swap]}’s timetable`) ||
      (tone === 'none' ? 'no classes' : 'classes');
    return (
      <i
        key={x}
        className={cn(tone, x === day && 'now', swap != null && 'sw', x >= lastWeek && 'edge')}
        title={`${formatDate(x)}: ${what}`}
      >
        {!isOutside && Number(x.slice(8))}
      </i>
    );
  };

  return (
    <div className="semwrap" ref={wrap} tabIndex={0} role="group" aria-label="Semester dates">
      <div
        className="sem"
        role="img"
        aria-label={`Teaching days, holidays and exams from ${formatDate(t.start)} to ${formatDate(last)}`}
        style={{ '--w': weeks.length } as CSSProperties}
      >
        <b />
        {weeks.map((w) => (
          <span key={w}>{monthLabel(w)}</span>
        ))}
        {[0, 1, 2, 3, 4, 5].flatMap((row) => [
          <b key={`d${row}`}>{WEEKDAYS[row + 1]}</b>,
          ...weeks.map((w) => cell(addDays(monday, w * 7 + row))),
        ])}
      </div>
    </div>
  );
}
