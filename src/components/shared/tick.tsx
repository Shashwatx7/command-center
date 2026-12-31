import { burst } from '@/components/effects/burst';

interface TickProps {
  checked: boolean;
  label: string;
  onChange: (checked: boolean) => void;
}

export function Tick({ checked, label, onChange }: TickProps) {
  return (
    <input
      type="checkbox"
      className="tick"
      aria-label={label}
      checked={checked}
      onChange={(e) => {
        if (e.target.checked) burst(e.target);
        onChange(e.target.checked);
      }}
    />
  );
}
