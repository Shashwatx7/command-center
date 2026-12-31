import type { ReactNode } from 'react';
import { AnimatedList, AnimatedRow } from '@/components/shared/animated-list';
import { Dots } from '@/components/shared/dots';
import { Due } from '@/components/shared/due';
import { Empty, SectionHeader } from '@/components/shared/headings';
import { StartPanel } from '@/components/shared/start-panel';
import { WebLink } from '@/components/shared/web-link';
import { Button } from '@/components/ui/button';
import { PIPELINES } from '@/lib/constants';
import { useToday } from '@/lib/clock';
import { daysBetween, formatDate, plural } from '@/lib/dates';
import { all, byDue } from '@/lib/items';
import type { Aim, Post, WithId } from '@/lib/types';
import { advancePost, reuseArticles } from '@/store/actions';
import { useItems } from '@/store/planner';
import { openEdit, openForm } from '@/store/ui';
import { WorkHeader } from './work-header';

interface PipelineProps {
  page: string;
  channel: string;
  addLabel: string;
  /** shown between the tabs and the stages */
  intro?: ReactNode;
  empty: ReactNode;
}

/** One kind of work moving through its stages: articles, reels or LFX contributions. */
function Pipeline({ page, channel, addLabel, intro, empty }: PipelineProps) {
  const posts = all(useItems(), 'post').filter((p) => p.channel === channel);
  const stages = PIPELINES[channel];
  const final = stages.at(-1);
  const inStage = (stage: string) => posts.filter((p) => p.stage === stage);
  return (
    <>
      <WorkHeader current={page}>
        <Button variant="primary" onClick={() => openForm('post', { channel })}>
          {addLabel}
        </Button>
      </WorkHeader>
      {intro}
      {!posts.length && empty}
      {posts.length > 0 && (
        <ol className="steps">
          {stages.map((s) => (
            <li key={s} className={inStage(s).length ? 'has' : undefined}>
              {s}
              <b>{inStage(s).length}</b>
            </li>
          ))}
        </ol>
      )}
      {stages.map((stage, i) => {
        const list = inStage(stage).sort((a, b) =>
          stage === final ? (b.doneAt || '').localeCompare(a.doneAt || '') : byDue(a, b),
        );
        if (!list.length) return null;
        return (
          <section key={stage} className="mb-7">
            <SectionHeader title={stage} />
            <AnimatedList>
              {list.map((p) => (
                <PostRow
                  key={p.id}
                  post={p}
                  next={stages[i + 1]}
                  isLastStep={stages[i + 1] === final}
                />
              ))}
            </AnimatedList>
          </section>
        );
      })}
    </>
  );
}

function PostRow({
  post: p,
  next,
  isLastStep,
}: {
  post: WithId<Post>;
  next?: string;
  isLastStep: boolean;
}) {
  return (
    <AnimatedRow className="row">
      <Button variant="row" onClick={() => openEdit('post', p.id)}>
        {p.title}
        <small>
          <Dots>
            {!next && p.doneAt ? formatDate(p.doneAt) : p.due && <Due date={p.due} />}
            {Number(p.pay) > 0 && `${p.pay} earned`}
            {p.notes?.slice(0, 90)}
          </Dots>
        </small>
      </Button>
      <WebLink href={p.url} />
      {next && (
        <Button onClick={() => advancePost(p.id)}>
          {isLastStep ? 'Mark' : 'Move to'} {next.toLowerCase()}
        </Button>
      )}
    </AnimatedRow>
  );
}

export const WritingPage = () => (
  <Pipeline
    page="writing"
    channel="Writing"
    addLabel="New article"
    empty={<Empty>Add an article idea to start.</Empty>}
  />
);

export function InstagramPage() {
  const hasArticles = all(useItems(), 'post').some(
    (p) => p.channel === 'Writing' && p.stage === 'Published',
  );
  return (
    <Pipeline
      page="instagram"
      channel="Instagram"
      addLabel="New reel"
      empty={
        <StartPanel
          title="Plan your first reel"
          text="Reels on software and AI, each moving from idea to script, recording, editing and published. Your published guides already have a tested example and a result to show, so they make good first reels."
        >
          <Button variant="primary" onClick={() => openForm('post', { channel: 'Instagram' })}>
            Add a reel idea
          </Button>
          {hasArticles && <Button onClick={reuseArticles}>Use my guides as reel ideas</Button>}
        </StartPanel>
      }
    />
  );
}

export function LfxPage() {
  const aim = all(useItems(), 'aim').find((a) => a.for === 'lfx');
  return (
    <Pipeline
      page="lfx"
      channel="LFX"
      addLabel="Add contribution"
      intro={<LfxTarget aim={aim} />}
      empty={<Empty>Add an issue you want to work on, a pull request, or your application.</Empty>}
    />
  );
}

function LfxTarget({ aim }: { aim?: WithId<Aim> }) {
  const day = useToday();
  let deadline = 'No application deadline yet';
  if (aim?.due) {
    const n = daysBetween(day, aim.due);
    const lead =
      n < 0 ? 'Applications closed ' : n === 0 ? 'Apply today, ' : `${plural(n, 'day')} left, `;
    deadline = lead + formatDate(aim.due);
  }
  return (
    <div className="facts one">
      <div>
        LFX Mentorship
        <b>{aim?.title || 'Not set'}</b>
        {deadline}
        {aim?.notes && <p className="pre">{aim.notes}</p>}
      </div>
      <Button onClick={() => (aim ? openEdit('aim', aim.id) : openForm('aim', { for: 'lfx' }))}>
        Edit
      </Button>
    </div>
  );
}
