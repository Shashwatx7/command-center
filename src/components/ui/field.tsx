import { useId } from 'react';
import { cn } from '@/lib/utils';

export type Option = string | [value: string, label: string];
export type FieldType = 'text' | 'date' | 'time' | 'number' | 'url' | 'area' | Option[];

interface FieldProps {
  name: string;
  label: string;
  type: FieldType;
  value?: string | number;
  required?: boolean;
  wide?: boolean;
}

/** A labelled input, text area or drop-down, chosen by `type`. */
export function Field({ name, label, type, value, required, wide }: FieldProps) {
  const id = useId();
  const shared = { id, name, required };
  const initial = value == null ? '' : String(value);
  return (
    <label htmlFor={id} className={cn((wide || type === 'area') && 'wide')}>
      {label}
      {Array.isArray(type) ? (
        <select {...shared} defaultValue={pick(type, initial)}>
          {type.map((o) => {
            const [v, text] = Array.isArray(o) ? o : [o, o];
            return (
              <option key={v} value={v}>
                {text}
              </option>
            );
          })}
        </select>
      ) : type === 'area' ? (
        <textarea {...shared} defaultValue={initial} />
      ) : (
        <input
          {...shared}
          type={type}
          defaultValue={initial}
          {...(type === 'number' && { min: 0, step: 'any' })}
          {...(type === 'url' && { placeholder: 'https://' })}
        />
      )}
    </label>
  );
}

/** Falls back to the first option when the saved value is no longer offered. */
function pick(options: Option[], value: string): string {
  const values = options.map((o) => (Array.isArray(o) ? o[0] : o));
  return values.includes(value) ? value : (values[0] ?? '');
}
