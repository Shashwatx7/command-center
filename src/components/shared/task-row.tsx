import { Button } from '@/components/ui/button';
import { isOpen, sourceOf } from '@/lib/items';
import type { Task, WithId } from '@/lib/types';
import { cn } from '@/lib/utils';
import { moveTask } from '@/store/actions';
import { useItems } from '@/store/planner';
import { openEdit } from '@/store/ui';
import { AnimatedList, AnimatedRow } from './animated-list';
import { Dots } from './dots';
import { Due } from './due';
import { Empty } from './headings';
import { Tick } from './tick';

export function TaskRow({ task }: { task: WithId<Task> }) {
  const items = useItems();
  const open = isOpen(task);
  return (
    <AnimatedRow className={cn('row', !open && 'done')}>
      <Tick
        label={`Done: ${task.title}`}
        checked={!open}
        onChange={(on) => moveTask(task.id, on ? 'Done' : 'To do')}
      />
      <Button variant="row" onClick={() => openEdit('task', task.id)}>
        <span className="tt">{task.title}</span>
        <small>
          <Dots>
            {task.priority === 'High' && <span className="hi">High priority</span>}
            {open && task.due && <Due date={task.due} />}
            {sourceOf(items, task)}
          </Dots>
        </small>
      </Button>
    </AnimatedRow>
  );
}

export function TaskList({ tasks, empty }: { tasks: WithId<Task>[]; empty: string }) {
  if (!tasks.length) return <Empty>{empty}</Empty>;
  return (
    <AnimatedList>
      {tasks.map((t) => (
        <TaskRow key={t.id} task={t} />
      ))}
    </AnimatedList>
  );
}
