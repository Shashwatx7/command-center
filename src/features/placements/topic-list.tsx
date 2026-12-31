import { motion } from 'motion/react';
import { useId, useState } from 'react';
import { Tick } from '@/components/shared/tick';
import { WebLink } from '@/components/shared/web-link';
import { Button } from '@/components/ui/button';
import { Meter } from '@/components/ui/meter';
import type { Topic, Track, WithId } from '@/lib/types';
import { cn, joinDots } from '@/lib/utils';
import { reorder } from '@/store/actions';
import { patchItem } from '@/store/planner';
import { openDialog, openEdit } from '@/store/ui';
import { addTopics, isNotableStatus, topicStatus } from './topics';

interface TopicListProps {
  track: WithId<Track>;
  all: WithId<Track>[];
  isOpen: boolean;
  onToggle: () => void;
}

export function TopicList({ track, all, isOpen, onToggle }: TopicListProps) {
  const { topics } = track;
  const done = topics.filter((x) => x.d).length;
  const percent = topics.length ? (100 * done) / topics.length : 0;
  const index = all.findIndex((t) => t.id === track.id);
  return (
    <motion.div layout="position" className="track">
      <div className="thead">
        <Button variant="row" aria-expanded={isOpen} onClick={onToggle}>
          {track.title}
        </Button>
        <span className="dim">
          {done}/{topics.length}
        </span>
        <Button variant="text" onClick={() => openEdit('track', track.id)}>
          Edit
        </Button>
      </div>
      <Meter value={percent} label={`${Math.round(percent)}%`} />
      {isOpen && (
        <>
          <ul className="topics">
            {topics.map((x, i) => (
              <TopicRow key={x.t} track={track} topic={x} index={i} />
            ))}
          </ul>
          <AddTopic track={track} />
          {all.length > 1 && (
            <div className="mv">
              <Button
                variant="text"
                disabled={index === 0}
                onClick={() => reorder(all, track.id, -1)}
              >
                Move up
              </Button>
              <Button
                variant="text"
                disabled={index === all.length - 1}
                onClick={() => reorder(all, track.id, 1)}
              >
                Move down
              </Button>
            </div>
          )}
        </>
      )}
    </motion.div>
  );
}

interface TopicRowProps {
  track: WithId<Track>;
  topic: Topic;
  index: number;
}

function TopicRow({ track, topic, index }: TopicRowProps) {
  const status = topicStatus(topic);
  const detail = joinDots(isNotableStatus(status) && status, topic.n?.slice(0, 60));
  return (
    <li className={cn(topic.d && 'done')}>
      <Tick
        label={`Done: ${topic.t}`}
        checked={!!topic.d}
        onChange={(d) =>
          patchItem<'track'>(track.id, {
            topics: track.topics.with(index, { ...topic, d, st: '' }),
          })
        }
      />
      <Button
        variant="row"
        onClick={() => openDialog({ type: 'topic', track: track.id, topic: topic.t })}
      >
        <span className="tt">{topic.t}</span>
        {detail && <small>{detail}</small>}
      </Button>
      <WebLink href={topic.url} />
    </li>
  );
}

function AddTopic({ track }: { track: WithId<Track> }) {
  const id = useId();
  const [text, setText] = useState('');
  return (
    <form
      className="addt"
      onSubmit={(e) => {
        e.preventDefault();
        if (text.trim() && addTopics(track.id, [text])) setText('');
        document.getElementById(id)?.focus();
      }}
    >
      <input
        id={id}
        aria-label={`Add a topic to ${track.title}`}
        placeholder="Add a topic, or paste a list"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onPaste={(e) => {
          const pasted = e.clipboardData.getData('text');
          if (!pasted.trim().includes('\n')) return;
          e.preventDefault();
          addTopics(track.id, pasted.split('\n'));
        }}
      />
      <Button type="submit">Add</Button>
    </form>
  );
}
