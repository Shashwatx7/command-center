import { motion } from 'motion/react';
import { Fragment, useEffect, useRef, type CSSProperties } from 'react';
import { PageHeader } from '@/components/shared/headings';
import { StartPanel } from '@/components/shared/start-panel';
import { Button } from '@/components/ui/button';
import { subjectType } from '@/features/subjects/subject-type';
import { useMinute } from '@/lib/clock';
import { minuteOfDay, today, toMinutes, WEEK_ORDER, WEEKDAYS } from '@/lib/dates';
import { all, get } from '@/lib/items';
import type { Course, Slot, WithId } from '@/lib/types';
import { cn, joinCommas } from '@/lib/utils';
import { useItems } from '@/store/planner';
import { openEdit, openForm } from '@/store/ui';
import { groupSlots, nextClass, periodsFor, weekdayOn, type Period } from './semester';
import { SemesterMap } from './semester-map';

const slotTone = (c: Course | null, s: Slot) => {
  if (subjectType(c) === 'Lab only' || s.what === 'Lab') return 'lab';
  return subjectType(c) === 'Project' || s.what === 'Project meeting' ? 'pro' : '';
};

export function TimetablePage() {
  useMinute();
  const items = useItems();
  if (!all(items, 'course').length)
    return (
      <>
        <PageHeader title="Timetable" />
        <StartPanel title="Add your subjects first" text="Then place their classes on the week.">
          <Button variant="primary" onClick={() => openForm('course')}>
            Add a subject
          </Button>
        </StartPanel>
      </>
    );

  const next = nextClass(items);
  return (
    <>
      <PageHeader title="Timetable">
        <Button variant="primary" onClick={() => openForm('slot')}>
          Add class
        </Button>
      </PageHeader>
      <p className="dim mb-4">
        {next ? (
          <>
            {next.isLive ? 'In class now' : 'Next class'}:{' '}
            <b className="text-ink">{get(items, 'course', next.slot.course)?.title}</b>,{' '}
            {joinCommas(next.text.replace(/^Now, /, ''), next.slot.room)}
          </>
        ) : (
          'Click any empty box to put a class there.'
        )}
      </p>
      <WeekGrid />
      <div className="key">
        <span>
          <i />
          Lecture or tutorial
        </span>
        <span>
          <i className="lab" />
          Lab
        </span>
        <span>
          <i className="pro" />
          Project
        </span>
      </div>
      <SemesterMap />
    </>
  );
}

function WeekGrid() {
  const items = useItems();
  const scroller = useRef<HTMLDivElement>(null);
  const slots = all(items, 'slot').filter((s) => get(items, 'course', s.course));
  const days = WEEK_ORDER.filter((d) => (d > 0 && d < 6) || slots.some((s) => Number(s.wd) === d));
  const periods = periodsFor(slots);
  const activeDay = weekdayOn(items, today());
  const minute = minuteOfDay();
  // between two periods the line waits at the top of the next one
  const nowRow = periods.findIndex((p) => toMinutes(p.end) > minute);
  const now = periods[nowRow];
  const hasStarted = minute > toMinutes(periods[0].start);

  // on a phone the week is wider than the screen, so start at today
  useEffect(() => {
    const el = scroller.current;
    const head = el?.querySelector<HTMLElement>('h3.on');
    if (el) el.scrollLeft = (head?.offsetLeft ?? 0) - 72;
  }, []);

  return (
    <div className="scroll" ref={scroller}>
      <div className="tt-grid" style={{ '--n': days.length } as CSSProperties}>
        <span className="tt-corner">Time</span>
        {days.map((d) => (
          <h3 key={d} className={d === activeDay ? 'on' : undefined}>
            {WEEKDAYS[d]}
          </h3>
        ))}
        {periods.map((p, row) => (
          <Fragment key={p.start}>
            <span className="tt-time" style={{ gridRow: row + 2 }}>
              <span>{p.start}</span>
              <span>–{p.end}</span>
            </span>
            {p.isLunch ? (
              <span className="tt-lunch" style={{ gridRow: row + 2 }}>
                Lunch
              </span>
            ) : (
              days.map((d, i) => (
                <button
                  type="button"
                  key={d}
                  className="hr"
                  style={{ gridArea: `${row + 2} / ${i + 2}` }}
                  aria-label={`Add class, ${WEEKDAYS[d]} ${p.start}`}
                  onClick={() => openForm('slot', { wd: String(d), start: p.start, end: p.end })}
                />
              ))
            )}
          </Fragment>
        ))}
        {days.map((d, i) =>
          groupSlots(
            slots.filter((s) => Number(s.wd) === d),
            periods,
          ).map((g) => (
            <div
              key={g.slots[0].slot.id}
              className={cn('tt-group', g.from === g.to && 'stack')}
              style={
                {
                  gridArea: `${g.from + 2} / ${i + 2} / ${g.to + 3}`,
                  '--c': g.columns,
                } as CSSProperties
              }
            >
              {g.slots.map((p) => (
                <ClassBlock
                  key={p.slot.id}
                  slot={p.slot}
                  course={get(items, 'course', p.slot.course)!}
                  style={{
                    gridArea: `${p.from - g.from + 1} / ${p.column + 1} / ${p.to - g.from + 2}`,
                  }}
                />
              ))}
            </div>
          )),
        )}
        {activeDay !== null && days.includes(activeDay) && now && hasStarted && (
          <div
            className="tt-now"
            style={{ gridArea: `${nowRow + 2} / ${days.indexOf(activeDay) + 2}` }}
          >
            <motion.i
              className="nowline"
              style={{ top: `${progress(now, minute)}%`, originX: 0 }}
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.7, delay: 0.35, ease: [0.2, 0.8, 0.2, 1] }}
            />
          </div>
        )}
      </div>
    </div>
  );
}

/** How far through a period a minute of the day is, from 0 to 100. */
const progress = (p: Period, minute: number) => {
  const start = toMinutes(p.start);
  return (100 * Math.max(0, minute - start)) / (toMinutes(p.end) - start);
};

interface ClassBlockProps {
  slot: WithId<Slot>;
  course: WithId<Course>;
  style: CSSProperties;
}

function ClassBlock({ slot, course, style }: ClassBlockProps) {
  return (
    <button
      type="button"
      className={cn('cls', slotTone(course, slot))}
      style={style}
      onClick={() => openEdit('slot', slot.id)}
    >
      <b>{course.code || course.title}</b>
      {course.code && <span>{course.title}</span>}
      <span>{joinCommas(slot.what, slot.room)}</span>
      {course.teacher && <span className="who">{course.teacher}</span>}
    </button>
  );
}
