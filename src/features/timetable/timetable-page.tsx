import { motion } from 'motion/react';
import { useEffect, useRef, type CSSProperties } from 'react';
import { PageHeader } from '@/components/shared/headings';
import { StartPanel } from '@/components/shared/start-panel';
import { Button } from '@/components/ui/button';
import { subjectType } from '@/features/subjects/subject-type';
import { useMinute } from '@/lib/clock';
import { minuteOfDay, toClock, today, toMinutes, WEEK_ORDER, WEEKDAYS } from '@/lib/dates';
import { all, get } from '@/lib/items';
import type { Course, Slot, WithId } from '@/lib/types';
import { cn, joinCommas } from '@/lib/utils';
import { useItems } from '@/store/planner';
import { openEdit, openForm } from '@/store/ui';
import { endOf, nextClass, placeSlots, weekdayOn } from './semester';
import { SemesterMap } from './semester-map';

const HOUR_PX = 58;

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
          'Click any empty hour to put a class there.'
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
  // at least 8:00 to 18:00, and wider when a class falls outside
  const first = Math.min(8, ...slots.map((s) => Math.floor(toMinutes(s.start) / 60)));
  const last = Math.max(18, ...slots.map((s) => Math.ceil(endOf(s) / 60)));
  const hours = Array.from({ length: last - first }, (_, i) => first + i);
  const activeDay = weekdayOn(items, today());
  const minute = minuteOfDay();
  const offset = (m: number) => ((m - first * 60) / 60) * HOUR_PX;

  // on a phone the week is wider than the screen, so start at today
  useEffect(() => {
    const el = scroller.current;
    const head = el?.querySelector<HTMLElement>('h3.on');
    if (el) el.scrollLeft = (head?.offsetLeft ?? 0) - 72;
  }, []);

  return (
    <div className="scroll" ref={scroller}>
      <div
        className="tt-grid"
        style={{ '--n': days.length, '--h': `${HOUR_PX}px` } as CSSProperties}
      >
        <span />
        {days.map((d) => (
          <h3 key={d} className={d === activeDay ? 'on' : undefined}>
            {WEEKDAYS[d]}
          </h3>
        ))}
        <div className="tt-hrs">
          {hours.map((h) => (
            <span key={h}>{toClock(h * 60)}</span>
          ))}
        </div>
        {days.map((d) => (
          <div className="tt-day" key={d}>
            {hours.map((h) => (
              <button
                type="button"
                key={h}
                className="hr"
                aria-label={`Add class, ${WEEKDAYS[d]} ${toClock(h * 60)}`}
                onClick={() =>
                  openForm('slot', {
                    wd: String(d),
                    start: toClock(h * 60),
                    end: h === 23 ? '23:59' : toClock((h + 1) * 60),
                  })
                }
              />
            ))}
            {placeSlots(slots.filter((s) => Number(s.wd) === d)).map((p) => (
              <ClassBlock
                key={p.slot.id}
                slot={p.slot}
                course={get(items, 'course', p.slot.course)!}
                style={{
                  top: offset(toMinutes(p.slot.start)) + 2,
                  height: Math.max(
                    28,
                    ((endOf(p.slot) - toMinutes(p.slot.start)) / 60) * HOUR_PX - 4,
                  ),
                  left: `calc(${(100 * p.column) / p.columns}% + 3px)`,
                  width: `calc(${100 / p.columns}% - 6px)`,
                }}
              />
            ))}
            {d === activeDay && minute > first * 60 && minute < last * 60 && (
              <motion.i
                className="nowline"
                style={{ top: offset(minute), originX: 0 }}
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.7, delay: 0.35, ease: [0.2, 0.8, 0.2, 1] }}
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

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
      <b>{course.title}</b>
      <span>{joinCommas(slot.what, slot.room)}</span>
    </button>
  );
}
