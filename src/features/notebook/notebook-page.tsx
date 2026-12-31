import { useEffect, useState, type DragEvent } from 'react';
import { motion } from 'motion/react';
import { Empty, PageHeader } from '@/components/shared/headings';
import { Button } from '@/components/ui/button';
import { htmlToText } from '@/lib/html';
import { get, pagesOf, sectionsOf } from '@/lib/items';
import { readLocal, writeLocal } from '@/lib/storage';
import type { Page, WithId } from '@/lib/types';
import { cn, joinDots } from '@/lib/utils';
import { useItems } from '@/store/planner';
import { openEdit, openForm } from '@/store/ui';
import { addPage, chooseWhatToShow, placePage } from './pages';
import { PagePaper } from './page-paper';

export default function NotebookPage({ id }: { id: string }) {
  const items = useItems();
  const { sections, section, page, isAsked } = chooseWhatToShow(items, id);
  const [toolsHidden, setToolsHidden] = useState(() => readLocal('cc-notools', false));
  const [dragged, setDragged] = useState('');
  const [over, setOver] = useState('');

  const sectionId = section?.id;
  const pageId = isAsked ? page?.id : undefined;
  useEffect(() => {
    if (!sectionId) return;
    writeLocal('cc-sec', sectionId);
    if (pageId) writeLocal('cc-page', { ...readLocal<object>('cc-page', {}), [sectionId]: pageId });
  }, [sectionId, pageId]);

  const toggleTools = () => {
    writeLocal('cc-notools', !toolsHidden);
    setToolsHidden(!toolsHidden);
  };

  const stop = () => {
    setDragged('');
    setOver('');
  };
  /** Makes a page or a section tab somewhere a dragged page can be dropped. */
  const dropOn = (target: string, place: () => void) => ({
    onDragOver: (e: DragEvent) => {
      if (!dragged || dragged === target) return;
      e.preventDefault();
      setOver(target);
    },
    onDragLeave: () => setOver(''),
    onDrop: (e: DragEvent) => {
      if (!dragged) return;
      e.preventDefault();
      place();
      stop();
    },
  });

  return (
    <>
      <PageHeader title="My notebook">
        <Button onClick={() => openForm('section')}>New section</Button>
        <Button variant="primary" onClick={() => addPage(sectionId)}>
          New page
        </Button>
      </PageHeader>
      <div className="nb" data-open={isAsked ? 'page' : 'list'}>
        <nav className="tabs nb-sections" aria-label="Sections">
          {sections.map((s) => (
            <a
              key={s.id}
              href={`#section-${s.id}`}
              aria-current={s.id === sectionId ? 'page' : undefined}
              className={cn(over === s.id && 'over')}
              {...dropOn(s.id, () => placePage(dragged, s.id))}
            >
              {s.title}
              <span>{pagesOf(items, s.id).length}</span>
            </a>
          ))}
          {sectionId && (
            <Button variant="text" onClick={() => openEdit('section', sectionId)}>
              Edit section
            </Button>
          )}
        </nav>
        <div className="nbg">
          <PageList
            section={sectionId}
            current={page?.id}
            over={over}
            linkProps={(p) => ({
              draggable: true,
              onDragStart: (e: DragEvent) => {
                e.dataTransfer.effectAllowed = 'move';
                setDragged(p.id);
              },
              onDragEnd: stop,
              ...dropOn(p.id, () => placePage(dragged, p.section, p.id)),
            })}
          />
          {page ? (
            <PagePaper
              key={page.id}
              page={page}
              toolsHidden={toolsHidden}
              onToggleTools={toggleTools}
            />
          ) : (
            <Blank section={sectionId} />
          )}
        </div>
      </div>
    </>
  );
}

function Blank({ section }: { section?: string }) {
  return (
    <article className="nb-paper">
      <div className="nbno">
        <h2>{section ? 'This section is empty' : 'Start your notebook'}</h2>
        <p className="dim">
          {section
            ? 'Add a page for a lecture, a topic or an idea.'
            : 'Make a section, such as a subject or a topic, then add pages to it.'}
        </p>
        <Button variant="primary" onClick={() => addPage(section)}>
          {section ? 'New page' : 'New section'}
        </Button>
      </div>
    </article>
  );
}

/** The start of a page's text, or the part around the search words. */
function snippet(html: string, q: string): string {
  const text = htmlToText(html);
  const i = q ? text.toLowerCase().indexOf(q) : -1;
  return (i > 20 ? `…${text.slice(i - 15)}` : text).slice(0, 60);
}

interface PageListProps {
  section?: string;
  current?: string;
  over: string;
  linkProps: (page: WithId<Page>) => object;
}

function PageList({ section, current, over, linkProps }: PageListProps) {
  const items = useItems();
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const pages = q
    ? sectionsOf(items)
        .flatMap((s) => pagesOf(items, s.id))
        .filter((p) => `${p.title} ${htmlToText(p.html)}`.toLowerCase().includes(q))
    : pagesOf(items, section ?? '');
  return (
    <div className="nbl">
      <input
        className="nb-search"
        type="search"
        aria-label="Search your notebook"
        placeholder="Search your notebook"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <motion.div className="nb-pages" layoutScroll>
        {!pages.length && (q || section) && (
          <Empty>{q ? 'No pages match.' : 'No pages yet.'}</Empty>
        )}
        <ul>
          {pages.map((p) => (
            <motion.li
              key={p.id}
              layout="position"
              transition={{ type: 'spring', stiffness: 400, damping: 34 }}
              className={cn(!q && p.sub === 'Yes' && 'sub')}
            >
              <a
                href={`#page-${p.id}`}
                aria-current={p.id === current ? 'page' : undefined}
                className={cn(over === p.id && 'over')}
                {...linkProps(p)}
              >
                {p.title || 'Untitled page'}
                <small>
                  {joinDots(q && get(items, 'section', p.section)?.title, snippet(p.html, q)) ||
                    'No text yet'}
                </small>
              </a>
            </motion.li>
          ))}
        </ul>
      </motion.div>
    </div>
  );
}
