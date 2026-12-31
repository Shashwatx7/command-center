import { useToday } from '@/lib/clock';
import { all, isOpen, todaysTasks } from '@/lib/items';
import { useItems } from '@/store/planner';

/** Everything on today's list: open to-dos, the ones finished today, and the repeating ones. */
export function useDaily() {
  const items = useItems();
  const day = useToday();
  const open = todaysTasks(items, day);
  const finished = all(items, 'task').filter((t) => !isOpen(t) && t.doneAt === day);
  const habits = all(items, 'habit');
  return {
    day,
    tasks: [...open, ...finished],
    habits,
    done: finished.length + habits.filter((h) => h.days?.[day]).length,
    total: open.length + finished.length + habits.length,
  };
}
