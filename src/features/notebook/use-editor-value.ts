import type { Editor } from '@tiptap/react';
import { useCallback, useSyncExternalStore } from 'react';

/**
 * Reads something from the editor and re-renders when it changes. While pages are switched the old
 * editor is already closed (its schema is gone) for a moment; `fallback` covers that.
 */
export function useEditorValue<T>(editor: Editor, read: (editor: Editor) => T, fallback: T): T {
  const subscribe = useCallback(
    (onChange: () => void) => {
      editor.on('transaction', onChange);
      return () => void editor.off('transaction', onChange);
    },
    [editor],
  );
  // every change makes a new state object, so this is enough to know when to read again
  useSyncExternalStore(subscribe, () => editor.state);
  return (editor.schema as unknown) ? read(editor) : fallback;
}
