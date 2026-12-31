import { useEffect } from 'react';
import { setDock, useUi, WIDE } from '@/store/ui';

const isTyping = () => {
  const a = document.activeElement as HTMLElement | null;
  return !!a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable);
};

/** Ctrl K or / for the box at the top, T for the daily to-do, Escape to close it. */
export function useShortcuts() {
  useEffect(() => {
    const press = (e: KeyboardEvent) => {
      const { dialog, dock } = useUi.getState();
      if (dialog) return;
      const key = e.key.toLowerCase();
      const hasModifier = e.ctrlKey || e.metaKey || e.altKey;
      const focusBox = () => {
        e.preventDefault();
        document.getElementById('quick-input')?.focus();
      };
      if (key === 'escape' && innerWidth < WIDE && dock) setDock(false);
      else if ((e.ctrlKey || e.metaKey) && key === 'k') focusBox();
      else if (key === '/' && !isTyping()) focusBox();
      else if (key === 't' && !hasModifier && !isTyping()) {
        e.preventDefault();
        setDock(!dock, true);
      }
    };
    document.addEventListener('keydown', press);
    return () => document.removeEventListener('keydown', press);
  }, []);
}
