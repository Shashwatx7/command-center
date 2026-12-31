import type { Editor } from '@tiptap/react';
import type { ReactNode } from 'react';
import { Tooltip } from '@/components/ui/tooltip';
import { useEditorValue } from './use-editor-value';

const ICONS = {
  undo: 'M8 5L4 9l4 4M4 9h10a5 5 0 0 1 0 10h-3',
  redo: 'M16 5l4 4-4 4M20 9H10a5 5 0 0 0 0 10h3',
  bullets: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',
  numbers: 'M10 6h10M10 12h10M10 18h10M4 4h1v4M4 8h2M4 14h2l-2 4h2',
  checks: 'M3 6l2 2 3-4M3 16l2 2 3-4M12 7h9M12 17h9',
  left: 'M4 5h16M11 10h9M11 14h9M4 19h16M7 9l-3 3 3 3',
  right: 'M4 5h16M11 10h9M11 14h9M4 19h16M4 9l3 3-3 3',
  link: 'M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1',
  table: 'M4 5h16v14H4zM4 10h16M4 14.500h16M12 5v14',
  line: 'M4 12h16',
};

const Icon = ({ name }: { name: keyof typeof ICONS }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={ICONS[name]} />
  </svg>
);

const STYLES = [
  ['p', 'Normal'],
  ['h2', 'Heading'],
  ['h3', 'Subheading'],
  ['blockquote', 'Quote'],
  ['pre', 'Code'],
];

function currentStyle(editor: Editor): string {
  if (editor.isActive('heading', { level: 2 })) return 'h2';
  if (editor.isActive('heading', { level: 3 })) return 'h3';
  if (editor.isActive('blockquote')) return 'blockquote';
  return editor.isActive('codeBlock') ? 'pre' : 'p';
}

function setStyle(editor: Editor, style: string) {
  if (editor.isActive('blockquote')) editor.chain().focus().lift('blockquote').run();
  const chain = editor.chain().focus();
  if (style === 'h2') chain.setHeading({ level: 2 }).run();
  else if (style === 'h3') chain.setHeading({ level: 3 }).run();
  else if (style === 'pre') chain.setCodeBlock().run();
  else if (style === 'blockquote') chain.setParagraph().setBlockquote().run();
  else chain.setParagraph().run();
}

const readStyles = (e: Editor) => ({
  style: currentStyle(e),
  bold: e.isActive('bold'),
  italic: e.isActive('italic'),
  underline: e.isActive('underline'),
  strike: e.isActive('strike'),
  highlight: e.isActive('highlight'),
  bullets: e.isActive('bulletList'),
  numbers: e.isActive('orderedList'),
  checks: e.isActive('taskList'),
  link: e.isActive('link'),
});
const NO_STYLES: ReturnType<typeof readStyles> = {
  style: 'p',
  bold: false,
  italic: false,
  underline: false,
  strike: false,
  highlight: false,
  bullets: false,
  numbers: false,
  checks: false,
  link: false,
};

/** The list item the caret is in: plain and checklist items move in and out the same way. */
const itemType = (editor: Editor) => (editor.isActive('taskItem') ? 'taskItem' : 'listItem');

export function Toolbar({ editor, onLink }: { editor: Editor; onLink: () => void }) {
  const on = useEditorValue(editor, readStyles, NO_STYLES);
  const run = () => editor.chain().focus();
  return (
    <div className="ntool" role="toolbar" aria-label="Formatting">
      <Tool label="Undo" onClick={() => run().undo().run()}>
        <Icon name="undo" />
      </Tool>
      <Tool label="Redo" onClick={() => run().redo().run()}>
        <Icon name="redo" />
      </Tool>
      <label className="nst" title="Text style">
        <span aria-hidden="true">Aa</span>
        <select
          aria-label="Text style"
          value={on.style}
          onChange={(e) => setStyle(editor, e.target.value)}
        >
          {STYLES.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <Tool label="Bold" isOn={on.bold} onClick={() => run().toggleBold().run()}>
        <b>B</b>
      </Tool>
      <Tool label="Italic" isOn={on.italic} onClick={() => run().toggleItalic().run()}>
        <i>I</i>
      </Tool>
      <Tool label="Underline" isOn={on.underline} onClick={() => run().toggleUnderline().run()}>
        <u>U</u>
      </Tool>
      <Tool label="Strikethrough" isOn={on.strike} onClick={() => run().toggleStrike().run()}>
        <s>S</s>
      </Tool>
      <Tool label="Highlight" isOn={on.highlight} onClick={() => run().toggleHighlight().run()}>
        <span className="hl">A</span>
      </Tool>
      <Tool label="Bullet list" isOn={on.bullets} onClick={() => run().toggleBulletList().run()}>
        <Icon name="bullets" />
      </Tool>
      <Tool label="Numbered list" isOn={on.numbers} onClick={() => run().toggleOrderedList().run()}>
        <Icon name="numbers" />
      </Tool>
      <Tool label="Checklist" isOn={on.checks} onClick={() => run().toggleTaskList().run()}>
        <Icon name="checks" />
      </Tool>
      <Tool label="Move left" onClick={() => run().liftListItem(itemType(editor)).run()}>
        <Icon name="left" />
      </Tool>
      <Tool label="Move right" onClick={() => run().sinkListItem(itemType(editor)).run()}>
        <Icon name="right" />
      </Tool>
      <Tool label="Link" isOn={on.link} onClick={onLink}>
        <Icon name="link" />
      </Tool>
      <Tool
        label="Table"
        onClick={() =>
          editor.isActive('table') ||
          run().insertTable({ rows: 3, cols: 3, withHeaderRow: false }).run()
        }
      >
        <Icon name="table" />
      </Tool>
      <Tool label="Line" onClick={() => run().setHorizontalRule().run()}>
        <Icon name="line" />
      </Tool>
    </div>
  );
}

interface ToolProps {
  label: string;
  isOn?: boolean;
  onClick: () => void;
  children: ReactNode;
}

function Tool({ label, isOn, onClick, children }: ToolProps) {
  return (
    <Tooltip label={label}>
      <button
        type="button"
        aria-label={label}
        aria-pressed={isOn}
        // keeps the caret and the selection in the text
        onMouseDown={(e) => e.preventDefault()}
        onClick={onClick}
      >
        {children}
      </button>
    </Tooltip>
  );
}

const readContext = (e: Editor) => ({
  inTable: e.isActive('table'),
  href: e.isActive('link') ? String(e.getAttributes('link').href ?? '') : '',
});

/** Extra buttons that appear only inside a table or a link. */
export function ContextBar({ editor }: { editor: Editor }) {
  const { inTable, href } = useEditorValue(editor, readContext, { inTable: false, href: '' });
  if (!inTable && !href) return null;
  const run = () => editor.chain().focus();
  /** Removing the only row or column removes the table. */
  const removeOr = (part: 'row' | 'column') => {
    const removed = part === 'row' ? run().deleteRow().run() : run().deleteColumn().run();
    if (!removed) run().deleteTable().run();
  };
  const actions: [string, () => void][] = inTable
    ? [
        ['Add row', () => run().addRowAfter().run()],
        ['Add column', () => run().addColumnAfter().run()],
        ['Delete row', () => removeOr('row')],
        ['Delete column', () => removeOr('column')],
      ]
    : [['Remove link', () => run().extendMarkRange('link').unsetLink().run()]];
  return (
    <div className="nctx">
      {!inTable && (
        <a className="p-2" href={href} target="_blank" rel="noopener">
          Open link
        </a>
      )}
      {actions.map(([label, act]) => (
        <button key={label} type="button" onMouseDown={(e) => e.preventDefault()} onClick={act}>
          {label}
        </button>
      ))}
    </div>
  );
}
