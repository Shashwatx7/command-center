import { useEffect, useRef, useState } from 'react';

interface LiveNotesProps {
  label: string;
  value: string;
  placeholder: string;
  onChange: (text: string) => void;
  className?: string;
}

/** A text area that saves as you type. While you are in it, changes from elsewhere wait. */
export function LiveNotes({ label, value, placeholder, onChange, className }: LiveNotesProps) {
  const [text, setText] = useState(value);
  const focused = useRef(false);
  useEffect(() => {
    if (!focused.current) setText(value);
  }, [value]);
  return (
    <textarea
      aria-label={label}
      className={className}
      value={text}
      placeholder={placeholder}
      onFocus={() => (focused.current = true)}
      onBlur={() => {
        focused.current = false;
        setText(value);
      }}
      onChange={(e) => {
        setText(e.target.value);
        onChange(e.target.value);
      }}
    />
  );
}
