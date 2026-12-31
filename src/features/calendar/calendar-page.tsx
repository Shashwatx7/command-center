import { AnimatePresence, motion } from 'motion/react';
import { AgendaRow } from '@/components/shared/agenda-row';
import { Empty, PageHeader, SectionHeader } from '@/components/shared/headings';
import { Button } from '@/components/ui/button';
import { useToday } from '@/lib/clock';
import { formatDate, plural, toDate, toIso, WEEK_ORDER, WEEKDAYS, type IsoDate } from '@/lib/dates';
import { cn } from '@/lib/utils';
import { useItems } from '@/store/planner';
import { openForm, showDay, useUi } from '@/store/ui';
import { agendaFor } from './agenda';
import { monthDays } from './month';

export function CalendarPage() {
  const items = useItems();
  const now = useToday();
  const { month, day } = useUi();
  const entries = agendaFor(items, day);

  const turn = (by: number) => {
    const d = toDate(`${month}-01`);
    d.setMonth(d.getMonth() + by);
    const first = toIso(d);
    showDay(first.slice(0, 7) === now.slice(0, 7) ? now : first);
  };

  return (
    <>
      <PageHeader
        title={toDate(`${month}-01`).toLocaleDateString('en-IN', {
          month: 'long',
          year: 'numeric',
        })}
      >
        <Button onClick={() => turn(-1)}>Previous</Button>
        <Button onClick={() => showDay(now)}>Today</Button>
        <Button onClick={() => turn(1)}>Next</Button>
        <Button variant="primary" onClick={() => openForm('event', { date: day })}>
          Add event
        </Button>
      </PageHeader>
      <div className="cal">
        {WEEK_ORDER.map((i) => (
          <b key={i}>{WEEKDAYS[i]}</b>
        ))}
        {monthDays(month).map((d, i) => (
          <Day
            // the whole month is replaced when it turns, so the squares ripple in again
            key={d + month}
            date={d}
            index={i}
            isOutside={!d.startsWith(month)}
            isToday={d === now}
            isChosen={d === day}
          />
        ))}
      </div>
      <section className="mt-7">
        <SectionHeader title={formatDate(day)} />
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={day}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, transition: { duration: 0.08 } }}
            transition={{ duration: 0.22 }}
          >
            {entries.length ? (
              <ul>
                {entries.map((e, i) => (
                  <AgendaRow key={e.id ?? i} entry={e} />
                ))}
              </ul>
            ) : (
              <Empty>Nothing on this day.</Empty>
            )}
          </motion.div>
        </AnimatePresence>
      </section>
    </>
  );
}

interface DayProps {
  date: IsoDate;
  index: number;
  isOutside: boolean;
  isToday: boolean;
  isChosen: boolean;
}

const TONES = { strong: 'x', off: 'o' };

function Day({ date, index, isOutside, isToday, isChosen }: DayProps) {
  const entries = agendaFor(useItems(), date);
  return (
    <motion.button
      type="button"
      className={cn('day', isOutside && 'out', isToday && 'now', isChosen && 'sel')}
      aria-label={`${formatDate(date)}, ${plural(entries.length, 'item')}`}
      aria-pressed={isChosen}
      onClick={() => showDay(date)}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3, delay: ((index % 7) + Math.floor(index / 7)) * 0.025 }}
    >
      <span className="n">{Number(date.slice(8))}</span>
      {entries.slice(0, 3).map((e, i) => (
        <span key={i} className={cn('e', e.tone && TONES[e.tone])}>
          {e.title}
        </span>
      ))}
      {entries.length > 3 && <span className="small">{entries.length - 3} more</span>}
      <span className="c">{entries.length || ''}</span>
    </motion.button>
  );
}
