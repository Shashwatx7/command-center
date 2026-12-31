import { motion } from 'motion/react';
import { useState, type FormEvent } from 'react';
import { AnimatedList, AnimatedRow } from '@/components/shared/animated-list';
import { Empty } from '@/components/shared/headings';
import { TaskRow } from '@/components/shared/task-row';
import { Tick } from '@/components/shared/tick';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { addDaily, toggleHabit } from '@/store/actions';
import { openEdit, setDock } from '@/store/ui';
import { useDaily } from './use-daily';

/** The daily to-do, beside every page. */
export function Dock() {
  const { day, tasks, habits, done, total } = useDaily();
  const isClear = total > 0 && done === total;
  let status = `${done} of ${total} done`;
  if (!total) status = 'Resets each day';
  else if (isClear) status = 'All done for today';

  return (
    <aside id="dock" className={cn('dock-panel', isClear && 'clear')} aria-label="Daily to-do">
      <div className="dtop">
        <svg viewBox="0 0 44 44" aria-hidden="true">
          <circle cx="22" cy="22" r="18" />
          <motion.circle
            className="dock-ring"
            cx="22"
            cy="22"
            r="18"
            pathLength={100}
            initial={false}
            animate={{ strokeDasharray: `${total ? (100 * done) / total : 0} 100` }}
            transition={{ type: 'spring', stiffness: 110, damping: 18 }}
          />
        </svg>
        <div>
          <h2>Daily to-do</h2>
          <span className="small">{status}</span>
        </div>
        <Button variant="text" onClick={() => setDock(false, true)}>
          Hide
        </Button>
      </div>
      <AddDaily />
      <div className="dock-list">
        {tasks.length ? (
          <AnimatedList>
            {tasks.map((t) => (
              <TaskRow key={t.id} task={t} />
            ))}
          </AnimatedList>
        ) : (
          <Empty>Nothing on today’s list. Add the first thing above.</Empty>
        )}
        {habits.length > 0 && (
          <>
            <h3>Every day</h3>
            <AnimatedList>
              {habits.map((h) => (
                <AnimatedRow key={h.id} className={cn('row', h.days?.[day] && 'done')}>
                  <Tick
                    label={`Done today: ${h.title}`}
                    checked={!!h.days?.[day]}
                    onChange={() => toggleHabit(h.id, day)}
                  />
                  <Button variant="row" onClick={() => openEdit('habit', h.id)}>
                    <span className="tt">{h.title}</span>
                  </Button>
                </AnimatedRow>
              ))}
            </AnimatedList>
          </>
        )}
      </div>
    </aside>
  );
}

function AddDaily() {
  const [text, setText] = useState('');
  const [repeats, setRepeats] = useState(false);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!addDaily(text, repeats)) return document.getElementById('dock-input')?.focus();
    setText('');
    setRepeats(false);
  };
  return (
    <form className="dock-form" autoComplete="off" onSubmit={submit}>
      <input
        id="dock-input"
        aria-label="New to-do for today"
        placeholder="What needs doing today?"
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <Button variant="primary" type="submit">
        Add
      </Button>
      <label className="rep">
        <input type="checkbox" checked={repeats} onChange={(e) => setRepeats(e.target.checked)} />
        Repeat every day
      </label>
    </form>
  );
}
