import { useState } from 'react';
import { Empty } from '@/components/shared/headings';
import { Button } from '@/components/ui/button';
import { tracksOf } from '@/lib/items';
import { readLocal, writeLocal } from '@/lib/storage';
import { useItems } from '@/store/planner';
import { openForm } from '@/store/ui';
import { PlacementHeader } from './placement-tabs';
import { TopicList } from './topic-list';

export function PlacementsPage() {
  const tracks = tracksOf(useItems());
  const [closed, setClosed] = useState<string[]>(() => readLocal('cc-shut', []));
  const toggle = (id: string) => {
    const next = closed.includes(id) ? closed.filter((x) => x !== id) : [...closed, id];
    setClosed(next);
    writeLocal('cc-shut', next);
  };
  return (
    <>
      <PlacementHeader current="placements">
        <Button variant="primary" onClick={() => openForm('track')}>
          Add topic list
        </Button>
      </PlacementHeader>
      {tracks.length ? (
        <div className="tracks">
          {tracks.map((t) => (
            <TopicList
              key={t.id}
              track={t}
              all={tracks}
              isOpen={!closed.includes(t.id)}
              onToggle={() => toggle(t.id)}
            />
          ))}
        </div>
      ) : (
        <Empty>
          Add a topic list, such as a subject you want to prepare, then fill it with your own
          topics.
        </Empty>
      )}
    </>
  );
}
