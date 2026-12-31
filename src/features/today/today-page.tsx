import { HeroArt } from '@/components/effects/hero-art';
import { AgendaRow } from '@/components/shared/agenda-row';
import { DecodedText } from '@/components/effects/decoded-text';
import { Empty, SectionHeader } from '@/components/shared/headings';
import { StartPanel } from '@/components/shared/start-panel';
import { TaskList } from '@/components/shared/task-row';
import { Button } from '@/components/ui/button';
import { Meter } from '@/components/ui/meter';
import { agendaFor } from '@/features/calendar/agenda';
import { marksOf, toggleMark } from '@/features/subjects/attendance';
import { swapOn, weekdayOn, whyNoClasses } from '@/features/timetable/semester';
import { addDays, plural, relativeDay, WEEKDAYS_LONG, type IsoDate } from '@/lib/dates';
import { useToday } from '@/lib/clock';
import { all, byDue, get, openTasks, projectHealth, settingsOf, todaysTasks } from '@/lib/items';
import type { AttendanceMark, Items } from '@/lib/types';
import { joinCommas } from '@/lib/utils';
import { patchItem, useItems } from '@/store/planner';
import { openForm } from '@/store/ui';

export function TodayPage() {
  const items = useItems();
  const day = useToday();
  const isEmpty = !Object.values(items).some((o) => o.kind !== 'settings');
  return (
    <>
      <Hero items={items} day={day} isEmpty={isEmpty} />
      {isEmpty ? (
        <StartPanel
          title="Set it up in a few minutes"
          text="Add what you have now. Everything you enter with a date shows up here and on the calendar."
        >
          <Button variant="primary" onClick={() => openForm('project')}>
            Add a project
          </Button>
          <Button onClick={() => openForm('course')}>Add a subject</Button>
          <Button onClick={() => openForm('event')}>Add an exam</Button>
          <Button onClick={() => openForm('app')}>Add an application</Button>
        </StartPanel>
      ) : (
        <div className="cols">
          <div>
            <section className="dupe">
              <SectionHeader title="Do today">
                <Button variant="text" onClick={() => openForm('task')}>
                  Add to-do
                </Button>
              </SectionHeader>
              <TaskList
                tasks={todaysTasks(items, day)}
                empty="Nothing on today’s list. Add something above, or pick a step from a project."
              />
            </section>
            <ActiveProjects items={items} />
          </div>
          <div>
            <ClassesToday items={items} day={day} />
            <NextSevenDays items={items} day={day} />
          </div>
        </div>
      )}
    </>
  );
}

function advice(items: Items, day: IsoDate, isEmpty: boolean): string {
  if (isEmpty) return 'Start by adding the project you most need to finish.';
  const late = openTasks(items).filter((t) => t.due && t.due < day).length;
  if (late)
    return `${plural(late, 'task')} ${late === 1 ? 'is' : 'are'} late. Clear ${late === 1 ? 'it' : 'those'} first.`;
  const first = todaysTasks(items, day)[0];
  return first
    ? `Start with "${first.title}".`
    : 'Nothing is due today. Good time to move a project forward.';
}

function Hero({ items, day, isEmpty }: { items: Items; day: IsoDate; isEmpty: boolean }) {
  const now = new Date();
  const h = now.getHours();
  const part = h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening';
  const { name } = settingsOf(items);
  return (
    <section className="hero">
      <HeroArt />
      <div>
        <p>{now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        <h1>
          <DecodedText text={`Good ${part}${name ? `, ${name}` : ''}`} />
        </h1>
        <p>{advice(items, day, isEmpty)}</p>
      </div>
    </section>
  );
}

function ActiveProjects({ items }: { items: Items }) {
  const tasks = openTasks(items);
  const active = all(items, 'project')
    .filter((p) => p.status === 'Active')
    .sort(byDue);
  return (
    <section>
      <SectionHeader title="Active projects">
        <a href="#work">My work</a>
      </SectionHeader>
      {!active.length && (
        <>
          <Empty>No active projects.</Empty>
          <Button onClick={() => openForm('project')}>Add a project</Button>
        </>
      )}
      {active.slice(0, 5).map((p) => {
        const health = projectHealth(items, p);
        const next = tasks.find((t) => t.project === p.id);
        return (
          <div className="row" key={p.id}>
            <div className="grow">
              <a href={`#project-${p.id}`}>{p.title}</a>
              <small>{next ? `Next: ${next.title}` : health.label}</small>
            </div>
            <div className="w-[110px]">
              <Meter
                value={health.percent}
                isBad={health.isBad}
                label={`${health.percent}% done`}
              />
              <small className={health.isBad ? 'late' : undefined}>
                {joinCommas(`${health.percent}%`, relativeDay(p.due))}
              </small>
            </div>
          </div>
        );
      })}
    </section>
  );
}

const MARKS: [AttendanceMark, string][] = [
  ['p', 'Went'],
  ['a', 'Missed'],
];

function ClassesToday({ items, day }: { items: Items; day: IsoDate }) {
  const swap = swapOn(items, day);
  const reason = whyNoClasses(items, day);
  const slots = all(items, 'slot')
    .filter((s) => Number(s.wd) === weekdayOn(items, day) && get(items, 'course', s.course))
    .sort((a, b) => a.start.localeCompare(b.start));
  return (
    <section>
      <SectionHeader title="Classes today">
        <a href="#timetable">Timetable</a>
      </SectionHeader>
      {swap != null && (
        <Empty>Compensatory day: {WEEKDAYS_LONG[swap]}’s timetable runs today.</Empty>
      )}
      {!slots.length && (
        <Empty>
          {reason ? `${reason}. No classes today.` : 'No classes on your timetable today.'}
        </Empty>
      )}
      {slots.map((s) => {
        const c = get(items, 'course', s.course)!;
        const key = `${day}_${s.id}`;
        return (
          <div className="row" key={s.id}>
            <div className="grow">
              <a href={`#subject-${c.id}`}>{c.title}</a>
              <small>{joinCommas(s.start + (s.end ? ` to ${s.end}` : ''), s.room)}</small>
            </div>
            <div className="dots w-auto">
              {MARKS.map(([mark, label]) => (
                <Button
                  key={mark}
                  className="w-auto px-2.5"
                  aria-pressed={marksOf(c)[key] === mark}
                  onClick={() => patchItem<'course'>(c.id, toggleMark(c, key, mark))}
                >
                  {label}
                </Button>
              ))}
            </div>
          </div>
        );
      })}
    </section>
  );
}

function NextSevenDays({ items, day }: { items: Items; day: IsoDate }) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(day, i + 1))
    .map((d) => ({ d, entries: agendaFor(items, d) }))
    .filter((x) => x.entries.length);
  return (
    <section>
      <SectionHeader title="Next 7 days">
        <Button variant="text" onClick={() => openForm('event')}>
          Add event
        </Button>
      </SectionHeader>
      {!days.length && <Empty>Nothing scheduled this week.</Empty>}
      {days.map(({ d, entries }) => (
        <div key={d}>
          <h3 className="pt-3">{relativeDay(d)}</h3>
          <ul>
            {entries.map((e, i) => (
              <AgendaRow key={e.id ?? i} entry={e} />
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
