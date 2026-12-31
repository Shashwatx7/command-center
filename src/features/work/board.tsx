import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { useState, type FormEvent } from 'react';
import { burst } from '@/components/effects/burst';
import { Due } from '@/components/shared/due';
import { Button } from '@/components/ui/button';
import { LANES } from '@/lib/constants';
import { isOpen } from '@/lib/items';
import { parseQuickAdd } from '@/lib/quick-add';
import type { Task, WithId } from '@/lib/types';
import { cn } from '@/lib/utils';
import { moveTask } from '@/store/actions';
import { addItem } from '@/store/planner';
import { openEdit } from '@/store/ui';

const NEXT_ACTION = ['Start', 'Finish', 'Reopen'];

/** To do, Doing and Done. Steps move by dragging or with the button on each card. */
export function Board({ project, steps }: { project: string; steps: WithId<Task>[] }) {
  const [dragged, setDragged] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const stop = () => {
    setDragged(null);
    setOver(null);
  };
  return (
    <LayoutGroup id={project}>
      <div className="board">
        {LANES.map((lane, i) => {
          const cards = steps.filter((t) => (t.lane || LANES[0]) === lane);
          return (
            <section
              key={lane}
              className={cn('lane', over === lane && 'over')}
              onDragOver={(e) => {
                if (!dragged) return;
                e.preventDefault();
                setOver(lane);
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (dragged) moveTask(dragged, lane);
                stop();
              }}
            >
              <h3>
                {lane}
                <span className="dim">{cards.length}</span>
              </h3>
              <AnimatePresence initial={false} mode="popLayout">
                {cards.map((t) => (
                  // the same layoutId in every lane makes the card fly from one to the next
                  <motion.div
                    key={t.id}
                    layoutId={t.id}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.12 } }}
                    transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                  >
                    <div
                      className={cn('card', dragged === t.id && 'opacity-40')}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData('text/plain', t.id);
                        setDragged(t.id);
                      }}
                      onDragEnd={stop}
                    >
                      <Button variant="row" onClick={() => openEdit('task', t.id)}>
                        {t.title}
                        {t.due && isOpen(t) && (
                          <>
                            <br />
                            <small className="small">
                              <Due date={t.due} />
                            </small>
                          </>
                        )}
                      </Button>
                      <Button
                        className="go"
                        onClick={(e) => {
                          if (i === 1) burst(e.currentTarget, 14);
                          moveTask(t.id, LANES[(i + 1) % LANES.length]);
                        }}
                      >
                        {NEXT_ACTION[i]}
                      </Button>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
              {i === 0 && <AddStep project={project} />}
            </section>
          );
        })}
      </div>
    </LayoutGroup>
  );
}

function AddStep({ project }: { project: string }) {
  const [text, setText] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const o = parseQuickAdd(text);
    if (o.title && addItem('task', { ...o, project, order: Date.now() })) setText('');
  };
  return (
    <form onSubmit={submit}>
      <input
        aria-label="New step"
        placeholder="Add a step"
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <Button type="submit">Add</Button>
    </form>
  );
}
