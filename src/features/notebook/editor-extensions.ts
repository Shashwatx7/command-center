import { textblockTypeInputRule } from '@tiptap/core';
import { Heading } from '@tiptap/extension-heading';
import Highlight from '@tiptap/extension-highlight';
import { TaskItem, TaskList } from '@tiptap/extension-list';
import Subscript from '@tiptap/extension-subscript';
import Superscript from '@tiptap/extension-superscript';
import { TableKit } from '@tiptap/extension-table';
import { Placeholder } from '@tiptap/extensions';
import StarterKit from '@tiptap/starter-kit';
import { isWebLink } from '@/lib/utils';

/** Pages have two sizes of heading: "# " makes the larger one, "## " the smaller one. */
const PageHeading = Heading.extend({
  addInputRules() {
    return [
      { find: /^#\s$/, level: 2 },
      { find: /^##\s$/, level: 3 },
    ].map(({ find, level }) =>
      textblockTypeInputRule({ find, type: this.type, getAttributes: { level } }),
    );
  },
}).configure({ levels: [2, 3] });

/** Checklists are saved as <ul class="chk"> with <li data-done>, as they always have been. */
const Checklist = TaskList.extend({
  parseHTML: () => [{ tag: 'ul.chk', priority: 60 }],
  renderHTML: () => ['ul', { class: 'chk' }, 0],
});

const ChecklistItem = TaskItem.extend({
  addAttributes: () => ({
    checked: {
      default: false,
      keepOnSplit: false,
      parseHTML: (el: HTMLElement) => el.hasAttribute('data-done'),
      renderHTML: (a: { checked?: boolean }) => (a.checked ? { 'data-done': '' } : {}),
    },
  }),
  parseHTML: () => [
    {
      tag: 'li',
      priority: 60,
      getAttrs: (el: HTMLElement) => (el.parentElement?.matches('ul.chk') ? null : false),
    },
  ],
  renderHTML: ({ HTMLAttributes }) => ['li', HTMLAttributes, 0],
  // the box is drawn with CSS; see toggleCheckAt for clicks
  addNodeView: () => null,
  addKeyboardShortcuts() {
    return {
      ...this.parent?.(),
      'Mod-Enter': ({ editor }) =>
        editor.isActive('taskItem') &&
        editor.commands.updateAttributes('taskItem', {
          checked: !editor.getAttributes('taskItem').checked,
        }),
    };
  },
}).configure({ nested: true });

export const pageExtensions = [
  StarterKit.configure({
    heading: false,
    codeBlock: { enableTabIndentation: true, tabSize: 2 },
    link: {
      openOnClick: false,
      autolink: false,
      isAllowedUri: (url) => isWebLink(url),
    },
  }),
  PageHeading,
  Highlight,
  Subscript,
  Superscript,
  Checklist,
  ChecklistItem,
  TableKit.configure({ table: { resizable: false } }),
  Placeholder.configure({ placeholder: 'Start writing. It saves as you type.' }),
];
