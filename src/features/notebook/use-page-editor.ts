import { useEditor, type Editor } from '@tiptap/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { cleanHtml, toEditorHtml, toSavedHtml } from '@/lib/html';
import type { Page, WithId } from '@/lib/types';
import { onBeforeFlush, patchItem } from '@/store/planner';
import { toast } from '@/store/ui';
import { pageExtensions } from './editor-extensions';

const SAVE_AFTER_MS = 500;
const MAX_LENGTH = 200_000;
const CHECK_BOX_PX = 32;
/** Room kept around the caret, so the bar at the top never covers it. */
const CARET_ROOM = { top: 90, bottom: 90, left: 0, right: 0 };

export type SaveState = 'saved' | 'saving' | 'full';

const htmlOf = (editor: Editor) => (editor.isEmpty ? '' : toSavedHtml(editor.getHTML()));

/** Ticks or clears a checklist item when its box, left of the text, is clicked. */
function toggleCheckAt(editor: Editor, e: MouseEvent): boolean {
  const li = (e.target as Element).closest?.('ul.chk > li');
  if (!li || e.clientX - li.getBoundingClientRect().left >= CHECK_BOX_PX) return false;
  const { view } = editor;
  const $pos = view.state.doc.resolve(view.posAtDOM(li, 0));
  for (let d = $pos.depth; d > 0; d--) {
    const node = $pos.node(d);
    if (node.type.name !== 'taskItem') continue;
    view.dispatch(view.state.tr.setNodeAttribute($pos.before(d), 'checked', !node.attrs.checked));
    return true;
  }
  return false;
}

/** Puts the caret in the text nearest to a click on the blank paper around it. */
export function focusNearest(editor: Editor, x: number, y: number) {
  const box = editor.view.dom.getBoundingClientRect();
  const left = Math.min(Math.max(x, box.left + 1), box.right - 1);
  const at =
    y < box.bottom ? editor.view.posAtCoords({ left, top: Math.max(y, box.top + 1) }) : null;
  editor.commands.focus(at?.pos ?? 'end');
}

/** The editor for one page: loads it, saves it shortly after typing stops, and picks up changes made elsewhere. */
export function usePageEditor(page: WithId<Page>) {
  const { id } = page;
  const [title, setTitle] = useState(page.title);
  const [state, setState] = useState<SaveState>('saved');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  /** what was last loaded or saved, to tell real edits from the editor's own tidying */
  const known = useRef({ title: page.title, html: '', edited: page.edited ?? 0 });
  const draft = useRef(page.title);
  const isDirty = useRef(false);
  const editorRef = useRef<Editor | null>(null);

  const save = useCallback(() => {
    clearTimeout(timer.current);
    const editor = editorRef.current;
    if (!isDirty.current || !editor || editor.isDestroyed) return;
    const html = htmlOf(editor);
    if (html.length > MAX_LENGTH) return setState('full');
    isDirty.current = false;
    const next = { title: draft.current.trim().slice(0, 200), html, edited: Date.now() };
    const isSame = next.title === known.current.title && html === known.current.html;
    if (!isSame && patchItem<'page'>(id, next)) known.current = next;
    setState('saved');
  }, [id]);

  const touch = useCallback(() => {
    isDirty.current = true;
    setState('saving');
    clearTimeout(timer.current);
    timer.current = setTimeout(save, SAVE_AFTER_MS);
  }, [save]);

  const editor = useEditor({
    extensions: pageExtensions,
    content: toEditorHtml(page.html || ''),
    editorProps: {
      scrollThreshold: CARET_ROOM,
      scrollMargin: CARET_ROOM,
      attributes: {
        class: 'nb-editor',
        role: 'textbox',
        'aria-multiline': 'true',
        'aria-label': 'Page text',
      },
      // text copied inside a page keeps its own markers; anything else is cleaned first
      transformPastedHTML: (html) =>
        html.includes('data-pm-slice') ? html : toEditorHtml(cleanHtml(html)),
      handlePaste: (_, e) => {
        const data = e.clipboardData;
        if (!data?.files.length || data.getData('text/html') || data.getData('text/plain'))
          return false;
        toast('Pages hold text, lists, tables and links. Pictures can’t be added yet.');
        return true;
      },
      handleDOMEvents: {
        click: (_, e) => !!editorRef.current && toggleCheckAt(editorRef.current, e),
      },
    },
    onCreate: ({ editor }) => {
      editorRef.current = editor;
      known.current.html = htmlOf(editor);
    },
    onUpdate: touch,
    onBlur: save,
  });

  // save before leaving the page, closing the tab or signing out
  useEffect(() => {
    const off = onBeforeFlush(save);
    return () => {
      off();
      save();
    };
  }, [save]);

  // a newer version from another device replaces this one, unless there is unsaved typing here
  useEffect(() => {
    if (!editor || isDirty.current || (page.edited ?? 0) <= known.current.edited) return;
    editor.commands.setContent(toEditorHtml(page.html || ''), { emitUpdate: false });
    draft.current = page.title;
    setTitle(page.title);
    known.current = { title: page.title, html: htmlOf(editor), edited: page.edited ?? 0 };
  }, [editor, page]);

  const changeTitle = (t: string) => {
    draft.current = t;
    setTitle(t);
    touch();
  };

  return { editor, title, changeTitle, state, save };
}
