import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { Empty } from '@/components/shared/headings';
import { StartPanel } from '@/components/shared/start-panel';
import { Button } from '@/components/ui/button';
import { Chips } from '@/components/ui/chips';
import { Meter } from '@/components/ui/meter';
import { PROJECT_PLANS } from '@/lib/constants';
import { formatDate } from '@/lib/dates';
import { byDue, ownProjects, projectHealth } from '@/lib/items';
import { readLocal, writeLocal } from '@/lib/storage';
import type { Project, WithId } from '@/lib/types';
import { useItems } from '@/store/planner';
import { openForm } from '@/store/ui';
import { WorkHeader } from './work-header';

const FILTERS = [
  { value: 'All', label: 'All' },
  { value: 'Current', label: 'Current' },
  { value: 'Idea', label: 'Ideas' },
  { value: 'Done', label: 'Done' },
];
const ORDER = ['Active', 'Paused', 'Idea', 'Done'];
const rank = (p: Project) => ORDER.indexOf(p.status ?? '');

const matches = (p: Project, filter: string) =>
  filter === 'All' ||
  (filter === 'Current' ? p.status === 'Active' || p.status === 'Paused' : p.status === filter);

export function ProjectsPage() {
  const projects = ownProjects(useItems()).sort((a, b) => rank(a) - rank(b) || byDue(a, b));
  const [filter, setFilter] = useState(() => readLocal('cc-show2', 'All'));
  const shown = projects.filter((p) => matches(p, filter));
  return (
    <>
      <WorkHeader current="work">
        <Button variant="primary" onClick={() => openForm('project')}>
          New project
        </Button>
      </WorkHeader>
      {projects.length ? (
        <>
          <Chips
            className="pt-0 pb-[18px]"
            options={FILTERS}
            value={filter}
            onChange={(v) => {
              setFilter(v);
              writeLocal('cc-show2', v);
            }}
          />
          <div className="card-grid">
            <AnimatePresence initial={false} mode="popLayout">
              {shown.map((p) => (
                <motion.div
                  key={p.id}
                  className="grid"
                  layout
                  initial={{ opacity: 0, scale: 0.94 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.15 } }}
                  transition={{ type: 'spring', stiffness: 320, damping: 32 }}
                >
                  <ProjectCard project={p} />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
          {!shown.length && <Empty>No projects here.</Empty>}
        </>
      ) : (
        <StartPanel
          title="What do you want to make?"
          text="Pick the closest kind. You get the usual steps, spread evenly up to your deadline, and you can change all of them."
        >
          {Object.keys(PROJECT_PLANS).map((type) => (
            <Button key={type} onClick={() => openForm('project', { type })}>
              {type}
            </Button>
          ))}
        </StartPanel>
      )}
    </>
  );
}

function ProjectCard({ project: p }: { project: WithId<Project> }) {
  const h = projectHealth(useItems(), p);
  let state = h.label;
  if (!h.total) state = p.status === 'Done' ? 'Shipped' : 'No steps yet';
  return (
    <a className="proj" href={`#project-${p.id}`}>
      <div className="split small">
        <span className="tag">{p.status}</span>
        {p.resume === 'Yes' && <span>On resume</span>}
      </div>
      <h3>{p.title}</h3>
      <p className="dim">{(p.summary || p.type || '').slice(0, 140)}</p>
      {p.tech && <span className="small">{p.tech}</span>}
      <Meter value={h.percent} isBad={h.isBad} label={`${h.percent}% done`} />
      <div className="split small">
        <span className={h.isBad ? 'late' : undefined}>{state}</span>
        <span>{p.due && `Due ${formatDate(p.due)}`}</span>
      </div>
    </a>
  );
}
