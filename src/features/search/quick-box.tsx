import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Button } from '@/components/ui/button';
import { relativeDay, today } from '@/lib/dates';
import { parseQuickAdd } from '@/lib/quick-add';
import type { Item, WithId } from '@/lib/types';
import { quickAdd } from '@/store/actions';
import { useItems } from '@/store/planner';
import { openEdit, showDay } from '@/store/ui';
import { kindLabel, routeOf, searchItems } from './search';

/** One box for both: Enter adds a to-do, and matches from the whole planner show below. */
export function QuickBox() {
  const items = useItems();
  const [text, setText] = useState('');
  const [isOpen, setOpen] = useState(false);
  const box = useRef<HTMLFormElement>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const away = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('click', away);
    return () => document.removeEventListener('click', away);
  }, []);

  const choose = (o: WithId<Item>) => {
    setText('');
    setOpen(false);
    const date = o.kind === 'event' ? o.date : o.kind === 'task' ? (o.due ?? '') : '';
    if (o.kind === 'event' || (o.kind === 'task' && date > today())) showDay(date);
    // these have a page of their own; the rest open in a dialog over the page they live on
    if (!['project', 'course', 'page', 'section'].includes(o.kind))
      setTimeout(() => openEdit(o.kind, o.id), 60);
  };

  /** Up and down move between the box and the matches. */
  const arrows = (e: KeyboardEvent) => {
    if (e.key === 'Escape') setOpen(false);
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const stops = [input.current!, ...box.current!.querySelectorAll<HTMLElement>('.hits a')];
    const i = stops.indexOf(document.activeElement as HTMLElement);
    const next = stops[i + (e.key === 'ArrowDown' ? 1 : -1)];
    if (i < 0 || !next) return;
    e.preventDefault();
    next.focus();
  };

  const isShown = isOpen && text.trim().length > 1;
  const draft = isShown ? parseQuickAdd(text) : null;
  return (
    <form
      className="quick"
      autoComplete="off"
      ref={box}
      onKeyDown={arrows}
      onSubmit={(e) => {
        e.preventDefault();
        if (!quickAdd(text)) return input.current?.focus();
        setText('');
        setOpen(false);
      }}
    >
      <input
        id="quick-input"
        ref={input}
        aria-label="Add a to-do or search"
        placeholder="Add a to-do or search. Try: lab report fri !high"
        value={text}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setText(e.target.value);
          setOpen(true);
        }}
      />
      <kbd>Ctrl K</kbd>
      <Button variant="primary" type="submit">
        Add to-do
      </Button>
      {draft && (
        <div className="hits">
          <p>
            Press Enter to add this to your to-do for{' '}
            {draft.due ? relativeDay(draft.due).toLowerCase() : 'today'}
            {draft.priority !== 'Normal' && `, ${draft.priority.toLowerCase()} priority`}
          </p>
          {searchItems(items, text).map((o) => (
            <a key={o.id} href={`#${routeOf(items, o)}`} onClick={() => choose(o)}>
              <span>
                {('title' in o && o.title) || (o.kind === 'page' ? 'Untitled page' : 'Untitled')}
              </span>
              <span className="dim">{kindLabel(items, o)}</span>
            </a>
          ))}
        </div>
      )}
    </form>
  );
}
