import { NotFound, PageHeader, SectionHeader } from '@/components/shared/headings';
import { LiveNotes } from '@/components/shared/live-notes';
import { WebLink } from '@/components/shared/web-link';
import { Button } from '@/components/ui/button';
import { Meter } from '@/components/ui/meter';
import { useToday } from '@/lib/clock';
import { daysBetween, plural, relativeDay } from '@/lib/dates';
import { all, get, projectHealth } from '@/lib/items';
import { isWebLink } from '@/lib/utils';
import { patchItem, useItems } from '@/store/planner';
import { openEdit } from '@/store/ui';
import { Board } from './board';

export function ProjectPage({ id }: { id: string }) {
  const items = useItems();
  const day = useToday();
  const p = get(items, 'project', id);
  if (!p) return <NotFound what="Project" back="work" label="See my work" />;

  const h = projectHealth(items, p);
  const course = get(items, 'course', p.course);
  const steps = all(items, 'task')
    .filter((t) => t.project === id)
    .sort((a, b) => (a.due || '9').localeCompare(b.due || '9') || (a.order || 0) - (b.order || 0));
  const daysLeft = p.due ? daysBetween(day, p.due) : 0;

  return (
    <>
      <p>
        {course ? (
          <a href={`#subject-${course.id}`}>{course.title}</a>
        ) : (
          <a href="#work">My work</a>
        )}
      </p>
      <PageHeader title={p.title}>
        <Button onClick={() => openEdit('project', id)}>Edit project</Button>
      </PageHeader>
      {p.summary && <p className="max-w-[70ch] wrap-anywhere whitespace-pre-wrap">{p.summary}</p>}
      <div className="facts">
        <div>
          Progress
          <b>
            {h.done} of {h.total}
          </b>
          <Meter value={h.percent} isBad={h.isBad} label={`${h.percent}% done`} />
        </div>
        <div>
          Status<b className={h.isBad ? 'late' : undefined}>{h.label}</b>
        </div>
        <div>
          Deadline<b>{p.due ? relativeDay(p.due) : 'Not set'}</b>
          {daysLeft >= 7 && `${plural(daysLeft, 'day')} left`}
        </div>
        {(isWebLink(p.repo) || isWebLink(p.demo)) && (
          <div>
            Links
            <div className="links">
              <WebLink href={p.repo}>Code</WebLink>
              <WebLink href={p.demo}>Demo or report</WebLink>
            </div>
          </div>
        )}
        {p.tech && (
          <div>
            Built with
            <br />
            <span className="text-ink">{p.tech}</span>
          </div>
        )}
      </div>
      <Board project={id} steps={steps} />
      <SectionHeader title="Project notes" />
      <LiveNotes
        key={id}
        label="Project notes"
        className="mt-3 min-h-[180px]"
        placeholder="Decisions, references, bugs, questions for your guide"
        value={p.log ?? ''}
        onChange={(log) => patchItem<'project'>(id, { log }, true)}
      />
    </>
  );
}
