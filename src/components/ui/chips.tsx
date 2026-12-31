import { Button } from './button';
import { cn } from '@/lib/utils';

interface ChipsProps {
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
}

/** A row of buttons where one is on. */
export function Chips({ options, value, onChange, className }: ChipsProps) {
  return (
    <div className={cn('chips', className)}>
      {options.map((o) => (
        <Button key={o.value} aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </Button>
      ))}
    </div>
  );
}
