import { Button } from '@/components/ui/button';
import { countClass } from '@/store/actions';

export function ClassCounter({ course, className }: { course: string; className?: string }) {
  return (
    <div className={`btns ${className ?? ''}`}>
      <Button onClick={() => countClass(course, true)}>Went</Button>
      <Button onClick={() => countClass(course, false)}>Missed</Button>
    </div>
  );
}
