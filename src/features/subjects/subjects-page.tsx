import { PageHeader, SectionHeader } from '@/components/shared/headings';
import { StartPanel } from '@/components/shared/start-panel';
import { AnimatedNumber } from '@/components/ui/animated-number';
import { Button } from '@/components/ui/button';
import { Meter } from '@/components/ui/meter';
import { nextClass } from '@/features/timetable/semester';
import { useMinute } from '@/lib/clock';
import { plural } from '@/lib/dates';
import { all, coursesOf, settingsOf } from '@/lib/items';
import type { Course, WithId } from '@/lib/types';
import { cn, joinCommas } from '@/lib/utils';
import { useItems } from '@/store/planner';
import { openForm } from '@/store/ui';
import { attendanceOf } from './attendance';
import { ClassCounter } from './class-counter';
import { gradeSummary } from './grades';
import { subjectType } from './subject-type';

export function SubjectsPage() {
  useMinute();
  const courses = coursesOf(useItems());
  const add = (label: string) => (
    <Button variant="primary" onClick={() => openForm('course')}>
      {label}
    </Button>
  );
  return (
    <>
      <PageHeader title="Subjects">{add('Add subject')}</PageHeader>
      {courses.length ? (
        <>
          <div className="card-grid subs">
            {courses.map((c) => (
              <SubjectCard key={c.id} course={c} />
            ))}
          </div>
          <Grades courses={courses} />
        </>
      ) : (
        <StartPanel
          title="Add this semester’s subjects"
          text="Each one gets its own page for content, class times, attendance, marks and exams."
        >
          {add('Add a subject')}
        </StartPanel>
      )}
    </>
  );
}

function SubjectCard({ course }: { course: WithId<Course> }) {
  const items = useItems();
  const a = attendanceOf(course, settingsOf(items).min);
  const next = nextClass(items, course.id);
  const contents = all(items, 'mat').filter((m) => m.course === course.id).length;
  return (
    <div className="proj">
      <div className="split small">
        <span className="tag">{subjectType(course)}</span>
        <span>{course.code}</span>
      </div>
      <h3>
        <a href={`#subject-${course.id}`}>{course.title}</a>
      </h3>
      <p className={next?.isLive ? undefined : 'dim'}>
        {next ? joinCommas(next.text, next.slot.room) : 'No class times yet'}
      </p>
      <Meter
        value={a.percent}
        isBad={a.isBad}
        label={`Attendance ${Math.round(a.percent ?? 0)}%`}
      />
      <span className={cn('small', a.isBad && 'late')}>
        {a.percent !== null && `${a.percent.toFixed(0)}% attendance. `}
        {a.advice}
      </span>
      <div className="split">
        <ClassCounter course={course.id} />
        <span className="small self-center">{plural(contents, 'item')}</span>
      </div>
    </div>
  );
}

function Grades({ courses }: { courses: Course[] }) {
  const s = settingsOf(useItems());
  const g = gradeSummary(courses, s);
  const minimum = Number(s.sgmin) || 0;
  const goal = Number(s.sgt) || minimum;
  const isBelow = g.sgpa !== null && g.sgpa < minimum;

  let needed = Number(s.target) ? 'Add CGPA' : 'No target';
  if (g.needed !== null) needed = g.needed > 10 ? 'Out of reach' : '';
  let room = '';
  if (g.sgpa !== null)
    room = isBelow ? ', you are below it' : `, ${(g.sgpa - minimum).toFixed(2)} to spare`;

  return (
    <section className="mt-8">
      <SectionHeader title="Grades this semester">
        <Button variant="text" onClick={() => openForm('settings')}>
          Set CGPA and target
        </Button>
      </SectionHeader>
      <div className="facts">
        <div>
          Expected SGPA
          <b>{g.sgpa === null ? 'Not set' : <AnimatedNumber value={g.sgpa} digits={2} />}</b>
          {g.sgpa === null
            ? 'Add credits and expected grades'
            : `from ${g.graded} of ${courses.length} subjects`}
        </div>
        {goal > 0 && (
          <div>
            SGPA goal<b>{goal}</b>
            {minimum > 0 && (
              <span className={isBelow ? 'late' : undefined}>
                Minimum {s.sgmin}
                {room}
              </span>
            )}
          </div>
        )}
        <div>
          Expected CGPA
          <b>{g.cgpa === null ? 'Not set' : <AnimatedNumber value={g.cgpa} digits={2} />}</b>
        </div>
        <div>
          SGPA needed for target
          <b className={(g.needed ?? 0) > 10 ? 'late' : undefined}>
            {needed || <AnimatedNumber value={Math.max(0, g.needed!)} digits={2} />}
          </b>
          {Number(s.target) > 0 && `Target CGPA ${s.target}`}
        </div>
      </div>
    </section>
  );
}
