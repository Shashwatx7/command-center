import { EditorContent, type Editor } from '@tiptap/react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { plural } from '@/lib/dates';
import type { Page, WithId } from '@/lib/types';
import { cn, joinDots } from '@/lib/utils';
import { openEdit } from '@/store/ui';
import { LinkDialog } from './link-dialog';
import { ContextBar, Toolbar } from './toolbar';
import { useEditorValue } from './use-editor-value';
import { focusNearest, usePageEditor, type SaveState } from './use-page-editor';

const NOTES: Record<SaveState, string> = {
  saved: 'Saved',
  saving: 'Saving',
  full: 'This page is full. Move some of it to a new page to keep saving.',
};

interface PagePaperProps {
  page: WithId<Page>;
  toolsHidden: boolean;
  onToggleTools: () => void;
}

export function PagePaper({ page, toolsHidden, onToggleTools }: PagePaperProps) {
  const { editor, title, changeTitle, state, save } = usePageEditor(page);
  const [isLinking, setLinking] = useState(false);
  const paper = (page.paper || 'Plain').toLowerCase();
  return (
    <article
      className={cn(
        'nb-paper paper',
        paper === 'lines' && 'paper-lines',
        paper === 'grid' && 'paper-grid',
        toolsHidden && 'bare',
      )}
      onMouseDown={(e) => {
        // only the blank paper itself, not the title, the buttons or the text
        const isBlank = e.target === e.currentTarget || (e.target as Element).matches('.nb-body');
        if (!editor || e.button !== 0 || !isBlank) return;
        e.preventDefault();
        focusNearest(editor, e.clientX, e.clientY);
      }}
    >
      <a className="nback" href={`#section-${page.section}`}>
        All pages
      </a>
      <div className="ntop">
        <input
          id="nb-title"
          className="nb-title"
          aria-label="Page title"
          placeholder="Untitled page"
          maxLength={200}
          value={title}
          onChange={(e) => changeTitle(e.target.value)}
          onBlur={save}
          onKeyDown={(e) => {
            if (e.key !== 'Enter') return;
            e.preventDefault();
            editor?.commands.focus();
          }}
        />
        <Button aria-expanded={!toolsHidden} onClick={onToggleTools}>
          {toolsHidden ? 'Show tools' : 'Hide tools'}
        </Button>
        <Button
          onClick={() => {
            save();
            openEdit('page', page.id);
          }}
        >
          Options
        </Button>
      </div>
      {editor && (
        <>
          <PageFacts page={page} editor={editor} state={state} />
          <Toolbar editor={editor} onLink={() => setLinking(true)} />
        </>
      )}
      <EditorContent editor={editor} className="nb-body" />
      {editor && (
        <>
          <ContextBar editor={editor} />
          <LinkDialog editor={editor} open={isLinking} onClose={() => setLinking(false)} />
        </>
      )}
    </article>
  );
}

interface PageFactsProps {
  page: Page;
  editor: Editor;
  state: SaveState;
}

function PageFacts({ page, editor, state }: PageFactsProps) {
  const words = useEditorValue(editor, (e) => e.getText().split(/\s+/).filter(Boolean).length, 0);
  const made = new Date(page.made || page.created || page.edited || 0).toLocaleString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    ...(page.made && { hour: 'numeric', minute: '2-digit' }),
  });
  return <p className="small nb-meta">{joinDots(made, plural(words, 'word'), NOTES[state])}</p>;
}
