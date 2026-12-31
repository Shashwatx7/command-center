import { useRef } from 'react';
import { SlidingMark } from '@/components/effects/sliding-mark';

export interface Tab {
  page: string;
  label: string;
  count: number;
}

export function Tabs({ tabs, current, label }: { tabs: Tab[]; current: string; label: string }) {
  const ref = useRef<HTMLElement>(null);
  return (
    <nav className="tabs relative" aria-label={label} ref={ref}>
      {tabs.map((t) => (
        <a key={t.page} href={`#${t.page}`} aria-current={t.page === current ? 'page' : undefined}>
          {t.label}
          <span>{t.count}</span>
        </a>
      ))}
      <SlidingMark within={ref} active={current} name={label} variant="line" />
    </nav>
  );
}
