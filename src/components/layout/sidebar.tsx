import { useEffect, useRef } from 'react';
import { SlidingMark } from '@/components/effects/sliding-mark';
import { Button } from '@/components/ui/button';
import { useClock } from '@/lib/clock';
import { openForm } from '@/store/ui';

const LINKS = [
  { page: 'today', label: 'Today', icon: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z' },
  { page: 'subjects', label: 'Subjects', icon: 'M2 9l10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5' },
  { page: 'timetable', label: 'Timetable', icon: 'M3 5h18v15H3zM3 10h18M9 10v10M15 10v10M9 15h12' },
  { page: 'work', label: 'My work', icon: 'M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z' },
  {
    page: 'notebook',
    label: 'My notebook',
    icon: 'M5 3h14v18H5zM9 3v18M12.500 8h3.500M12.500 12h3.500',
  },
  { page: 'calendar', label: 'Calendar', icon: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4' },
  { page: 'placements', label: 'Placements', icon: 'M3 8h18v12H3zM8 8V4h8v4M3 13h18' },
];

function Clock() {
  return <time className="clock">{useClock()}</time>;
}

export function Sidebar({ current }: { current: string }) {
  const nav = useRef<HTMLElement>(null);
  // on a phone the links scroll sideways, so bring the current one into view
  useEffect(() => {
    const el = nav.current;
    const a = el?.querySelector<HTMLElement>('[aria-current]');
    if (el && a)
      el.scrollTo({
        left: a.offsetLeft - (el.clientWidth - a.offsetWidth) / 2,
        behavior: 'smooth',
      });
  }, [current]);

  return (
    <header className="sidebar">
      <a className="brand" href="#today">
        Command center
      </a>
      <Clock />
      <nav className="nav" aria-label="Sections" ref={nav}>
        <SlidingMark within={nav} active={current} name="nav" variant="pill" />
        {LINKS.map(({ page, label, icon }) => (
          <a key={page} href={`#${page}`} aria-current={page === current ? 'page' : undefined}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={icon} />
            </svg>
            {label}
          </a>
        ))}
      </nav>
      <a className="me" href="https://shashwatx.dev" target="_blank" rel="noopener">
        shashwatx.dev
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M7 17L17 7M9 7h8v8" />
        </svg>
      </a>
      <Button onClick={() => openForm('settings')}>Settings</Button>
    </header>
  );
}
