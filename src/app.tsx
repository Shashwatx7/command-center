import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useSpotlight } from '@/components/effects/use-spotlight';
import { Dock } from '@/components/layout/dock';
import { ErrorBoundary } from '@/components/layout/error-boundary';
import { Gate } from '@/components/layout/gate';
import { Sidebar } from '@/components/layout/sidebar';
import { Toaster } from '@/components/layout/toaster';
import { TopBar } from '@/components/layout/top-bar';
import { useShortcuts } from '@/components/layout/use-shortcuts';
import { TooltipProvider } from '@/components/ui/tooltip';
import { CalendarPage } from '@/features/calendar/calendar-page';
import { AppDialog } from '@/features/forms/app-dialog';
import { ApplicationsPage } from '@/features/placements/applications-page';
import { PlacementsPage } from '@/features/placements/placements-page';
import { SubjectPage } from '@/features/subjects/subject-page';
import { SubjectsPage } from '@/features/subjects/subjects-page';
import { TimetablePage } from '@/features/timetable/timetable-page';
import { TodayPage } from '@/features/today/today-page';
import { InstagramPage, LfxPage, WritingPage } from '@/features/work/pipeline';
import { ProjectPage } from '@/features/work/project-page';
import { ProjectsPage } from '@/features/work/projects-page';
import { get } from '@/lib/items';
import { parseHash, useHash, type Route } from '@/lib/router';
import type { Items } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useItems, usePlanner } from '@/store/planner';
import { closeDialog, setDock, useUi, WIDE } from '@/store/ui';

// the editor is the heaviest part, so it loads only when the notebook is opened
const NotebookPage = lazy(() => import('@/features/notebook/notebook-page'));

/** Long enough for the last row to finish coming in. */
const ENTER_MS = 1500;

function pageFor({ page, id = '' }: Route) {
  switch (page) {
    case 'today':
      return <TodayPage />;
    case 'subjects':
      return <SubjectsPage />;
    case 'subject':
      return <SubjectPage id={id} />;
    case 'timetable':
      return <TimetablePage />;
    case 'work':
      return <ProjectsPage />;
    case 'project':
      return <ProjectPage id={id} />;
    case 'writing':
      return <WritingPage />;
    case 'instagram':
      return <InstagramPage />;
    case 'lfx':
      return <LfxPage />;
    case 'notebook':
      return <NotebookPage id={id} />;
    case 'calendar':
      return <CalendarPage />;
    case 'placements':
      return <PlacementsPage />;
    case 'applications':
      return <ApplicationsPage />;
  }
}

/** The sidebar link a page belongs under. */
function sidebarPage({ page, id }: Route, items: Items): string {
  switch (page) {
    case 'project':
      return get(items, 'course', get(items, 'project', id)?.course) ? 'subjects' : 'work';
    case 'subject':
      return 'subjects';
    case 'writing':
    case 'instagram':
    case 'lfx':
      return 'work';
    case 'applications':
      return 'placements';
    default:
      return page;
  }
}

export function App() {
  const phase = usePlanner((s) => s.phase);
  const isOut = phase === 'opening' || phase === 'unreachable' || phase === 'signed-out';
  return (
    <MotionConfig reducedMotion="user">
      <TooltipProvider delayDuration={250}>
        {isOut ? <Gate phase={phase} /> : <Planner />}
        <Toaster />
      </TooltipProvider>
    </MotionConfig>
  );
}

function Planner() {
  const hash = useHash();
  const route = parseHash(hash);
  const items = useItems();
  const phase = usePlanner((s) => s.phase);
  const notice = usePlanner((s) => s.notice);
  const dock = useUi((s) => s.dock);
  const hasData = phase === 'ready' || Object.keys(items).length > 0;
  useSpotlight();
  useShortcuts();

  useEffect(() => {
    closeDialog();
    if (innerWidth < WIDE) setDock(false);
    scrollTo(0, 0);
  }, [hash]);

  // the notebook stays in place between its pages, so the lists and the editor do not start over
  const pageKey = route.page === 'notebook' ? 'notebook' : `${route.page}-${route.id ?? ''}`;
  return (
    <div className={cn('app', dock && 'dock')}>
      <Sidebar current={sidebarPage(route, items)} />
      <div>
        <TopBar />
        <AnimatePresence>
          {notice && (
            <motion.p
              className="notice"
              role="status"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
            >
              {notice}
            </motion.p>
          )}
        </AnimatePresence>
        {hasData ? (
          <PageFrame key={pageKey}>
            <ErrorBoundary address={hash}>
              <Suspense fallback={<p className="empty">Opening your notebook…</p>}>
                {pageFor(route)}
              </Suspense>
            </ErrorBoundary>
          </PageFrame>
        ) : (
          <main>
            <p className="empty">Opening your planner…</p>
          </main>
        )}
      </div>
      <Dock />
      <AppDialog />
    </div>
  );
}

/** Lets a page's cards and rows come in one after another when it opens, and only then. */
function PageFrame({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const [isEntering, setEntering] = useState(true);
  useLayoutEffect(() => {
    ref.current
      ?.querySelectorAll<HTMLElement>('.proj,.card,.row,.track')
      .forEach((el, i) => el.style.setProperty('--i', String(Math.min(i, 24))));
    const t = setTimeout(() => setEntering(false), ENTER_MS);
    return () => clearTimeout(t);
  }, []);
  return (
    <main ref={ref} tabIndex={-1} className={isEntering ? 'enter' : undefined}>
      {children}
    </main>
  );
}
