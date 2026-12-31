import { useState, type ReactNode } from 'react';
import { AgendaRow } from '@/components/shared/agenda-row';
import { AnimatedList, AnimatedRow } from '@/components/shared/animated-list';
import { Empty, NotFound, PageHeader, SectionHeader } from '@/components/shared/headings';
import { LiveNotes } from '@/components/shared/live-notes';
import { TaskList } from '@/components/shared/task-row';
import { WebLink } from '@/components/shared/web-link';
import { Button } from '@/components/ui/button';
import { Chips } from '@/components/ui/chips';
import { Meter } from '@/components/ui/meter';
import { countClasses, nextClass, slotsOf } from '@/features/timetable/semester';
import { useMinute, useToday } from '@/lib/clock';
import { MATERIAL_KINDS } from '@/lib/constants';
import { plural, relativeDay, WEEKDAYS } from '@/lib/dates';
import { all, byDue, get, isOpen, projectHealth, settingsOf } from '@/lib/items';
import type { Course, Items, Kind, WithId } from '@/lib/types';
import { joinCommas, joinDots } from '@/lib/utils';
import { patchItem, useItems } from '@/store/planner';
import { openEdit, openForm } from '@/store/ui';
import { attendanceOf, marksOf, notesOf } from './attendance';
import { ClassCounter } from './class-counter';
import { weightedMarks } from './grades';
import { subjectType } from './subject-type';

interface PartProps {
  course: WithId<Course>;
  items: Items;
}

export function SubjectPage({ id }: { id: string }) {
  useMinute();
  const items = useItems();
  const course = get(items, 'course', id);
  if (!course) return <NotFound what="Subject" back="subjects" label="See all subjects" />;

  const type = subjectType(course);
  const mainKind = MATERIAL_KINDS[type][0];
  const hasProjects = all(items, 'project').some((p) => p.course === id);
  const part = { course, items };
  const tasks = all(items, 'task')
    .filter((t) => t.course === id && isOpen(t))
    .sort(byDue);

  return (
    <>
      <p>
        <a href="#subjects">All subjects</a>
      </p>
      <PageHeader title={course.title}>
        <Button onClick={() => openEdit('course', id)}>Edit subject</Button>
        <Button variant="primary" onClick={() => openForm('mat', { course: id, type: mainKind })}>
          Add {mainKind.toLowerCase()}
        </Button>
      </PageHeader>
      <p className="dim">
        <span className="tag">{type}</span>{' '}
        {joinDots(
          course.code,
          course.teacher,
          !!Number(course.credits) && plural(Number(course.credits), 'credit'),
        )}
      </p>
      <Facts {...part} />
      <div className="cols">
        <div>
          {type === 'Project' && <Projects {...part} />}
          <Contents {...part} />
          {type !== 'Project' && hasProjects && <Projects {...part} />}
          <section>
            <SectionHeader title="To do">
              <AddTo course={id} kind="task" label="Add to-do" />
            </SectionHeader>
            <TaskList tasks={tasks} empty="Nothing to do for this subject." />
          </section>
        </div>
        <div>
          <ClassTimes {...part} />
          <Dates {...part} />
          <Marks {...part} />
        </div>
      </div>
      <section className="mt-8">
        <SectionHeader title="Quick notes" />
        <LiveNotes
          key={id}
          label="Quick notes"
          className="mt-3 min-h-[150px]"
          placeholder="Grading policy, important topics, doubts to ask"
          value={notesOf(course)}
          onChange={(log) => patchItem<'course'>(id, { log, marks: marksOf(course) }, true)}
        />
      </section>
    </>
  );
}

function AddTo({ course, kind, label }: { course: string; kind: Kind; label: string }) {
  return (
    <Button variant="text" onClick={() => openForm(kind, { course })}>
      {label}
    </Button>
  );
}

function Fact({
  label,
  value,
  tone,
  children,
}: {
  label: string;
  value: string;
  tone?: string;
  children?: ReactNode;
}) {
  return (
    <div>
      {label}
      <b className={tone}>{value}</b>
      {children}
    </div>
  );
}

function Facts({ course, items }: PartProps) {
  const next = nextClass(items, course.id);
  const a = attendanceOf(course, settingsOf(items).min);
  const classes = countClasses(items, course.id);
  const m = weightedMarks(all(items, 'mark').filter((x) => x.course === course.id));
  return (
    <div className="facts">
      <Fact label="Next class" value={next?.text ?? 'Not set'}>
        {next && joinCommas(next.slot.what, next.slot.room)}
      </Fact>
      <Fact
        label="Attendance"
        value={a.percent === null ? 'Not started' : `${a.percent.toFixed(0)}%`}
        tone={a.isBad ? 'late' : undefined}
      >
        {a.advice}
        <ClassCounter course={course.id} className="mt-2 justify-start" />
      </Fact>
      {classes && (
        <Fact label="Classes this semester" value={String(classes.total)}>
          {classes.left} still to come
        </Fact>
      )}
      <Fact
        label="Marks so far"
        value={m.max ? `${Number(m.got.toFixed(1))} of ${Number(m.max.toFixed(1))}` : 'None yet'}
      >
        {m.max > 0 && 'weighted, out of 100 for the course'}
      </Fact>
    </div>
  );
}

function Projects({ course, items }: PartProps) {
  const projects = all(items, 'project').filter((p) => p.course === course.id);
  return (
    <section>
      <SectionHeader title="Projects">
        <AddTo course={course.id} kind="project" label="Add project" />
      </SectionHeader>
      {!projects.length && (
        <Empty>Add the project for this subject to get its board, steps and deadline.</Empty>
      )}
      {projects.map((p) => {
        const h = projectHealth(items, p);
        return (
          <div className="row" key={p.id}>
            <div className="grow">
              <a href={`#project-${p.id}`}>{p.title}</a>
              <small>{joinCommas(h.label, p.due && `due ${relativeDay(p.due)}`)}</small>
            </div>
            <div className="w-[110px]">
              <Meter value={h.percent} isBad={h.isBad} label={`${h.percent}% done`} />
            </div>
          </div>
        );
      })}
    </section>
  );
}

function Contents({ course, items }: PartProps) {
  const [chosen, setChosen] = useState('');
  const type = subjectType(course);
  const list = all(items, 'mat')
    .filter((x) => x.course === course.id)
    .sort((a, b) => (b.created || '').localeCompare(a.created || '') || b.id.localeCompare(a.id));
  const kinds = [...new Set(list.map((x) => x.type ?? ''))];
  const kind = kinds.includes(chosen) ? chosen : '';
  return (
    <section>
      <SectionHeader title={type === 'Lab only' ? 'Experiments and content' : 'Content'}>
        <AddTo course={course.id} kind="mat" label="Add content" />
      </SectionHeader>
      {!list.length && (
        <>
          <Empty>Nothing here yet. Start with one of these:</Empty>
          <div className="chips pt-0">
            {MATERIAL_KINDS[type].map((k) => (
              <Button key={k} onClick={() => openForm('mat', { course: course.id, type: k })}>
                {k}
              </Button>
            ))}
          </div>
        </>
      )}
      {kinds.length > 1 && (
        <Chips
          value={kind}
          onChange={setChosen}
          options={['', ...kinds].map((k) => ({ value: k, label: k || 'All' }))}
        />
      )}
      <AnimatedList>
        {list
          .filter((x) => !kind || x.type === kind)
          .map((x) => (
            <AnimatedRow className="row" key={x.id}>
              <Button variant="row" onClick={() => openEdit('mat', x.id)}>
                {x.title}
                <small>{joinDots(x.type, x.body?.slice(0, 80))}</small>
              </Button>
              <WebLink href={x.url} />
            </AnimatedRow>
          ))}
      </AnimatedList>
    </section>
  );
}

function ClassTimes({ course, items }: PartProps) {
  const slots = slotsOf(items, course.id);
  return (
    <section>
      <SectionHeader title="Class times">
        <AddTo course={course.id} kind="slot" label="Add class" />
      </SectionHeader>
      {slots.length ? (
        <div className="pt-2.5">
          {slots.map((s) => (
            <Button key={s.id} className="slot" onClick={() => openEdit('slot', s.id)}>
              <b>
                {WEEKDAYS[Number(s.wd)]} {s.start}
                {s.end && ` to ${s.end}`}
              </b>
              <br />
              <span className="small">{joinCommas(s.what, s.room)}</span>
            </Button>
          ))}
        </div>
      ) : (
        <Empty>No class times yet. They also appear on your timetable.</Empty>
      )}
    </section>
  );
}

function Dates({ course, items }: PartProps) {
  const day = useToday();
  const events = all(items, 'event')
    .filter((e) => e.course === course.id && e.date >= day)
    .sort((a, b) => a.date.localeCompare(b.date));
  return (
    <section>
      <SectionHeader title="Exams and dates">
        <AddTo course={course.id} kind="event" label="Add date" />
      </SectionHeader>
      {!events.length && <Empty>No upcoming exams.</Empty>}
      <ul>
        {events.map((e) => (
          <AgendaRow
            key={e.id}
            entry={{
              id: e.id,
              kind: 'event',
              title: e.title,
              detail: joinCommas(e.type, relativeDay(e.date), e.time),
            }}
          />
        ))}
      </ul>
    </section>
  );
}

function Marks({ course, items }: PartProps) {
  const marks = all(items, 'mark').filter((m) => m.course === course.id);
  return (
    <section>
      <SectionHeader title="Marks">
        <AddTo course={course.id} kind="mark" label="Add marks" />
      </SectionHeader>
      {!marks.length && <Empty>Add quiz, mid-term and end-term marks as you get them.</Empty>}
      {marks.map((m) => (
        <div className="row" key={m.id}>
          <Button variant="row" onClick={() => openEdit('mark', m.id)}>
            {m.title}
            <small>{Number(m.weight) ? `${m.weight}% of the grade` : 'No weight set'}</small>
          </Button>
          <b>
            {m.got}/{m.max}
          </b>
        </div>
      ))}
    </section>
  );
}
