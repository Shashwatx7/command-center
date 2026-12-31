import { Editor } from '@tiptap/core';
import { afterEach, describe, expect, it } from 'vitest';
import { pageExtensions } from '@/features/notebook/editor-extensions';
import { toEditorHtml, toSavedHtml } from '@/lib/html';

let editor: Editor;
const load = (saved: string) => {
  editor = new Editor({
    element: document.body.appendChild(document.createElement('div')),
    extensions: pageExtensions,
    content: toEditorHtml(saved),
  });
  return editor;
};
/** Opens a saved page and saves it again. Item text gains a <p>, which looks and reads the same. */
const roundTrip = (saved: string) =>
  toSavedHtml(load(saved).getHTML()).replace(/<(li|td)([^>]*)><p>(.*?)<\/p>/g, '<$1$2>$3');
const type = (text: string) => {
  for (const c of text) {
    const { from, to } = editor.state.selection;
    const handled = editor.view.someProp('handleTextInput', (f) =>
      f(editor.view, from, to, c, () => editor.state.tr.insertText(c, from, to)),
    );
    if (!handled) editor.view.dispatch(editor.state.tr.insertText(c, from, to));
  }
};
const press = (key: string, more: KeyboardEventInit = {}) =>
  editor.view.someProp('handleKeyDown', (f) =>
    f(editor.view, new KeyboardEvent('keydown', { key, ...more })),
  );

afterEach(() => editor.destroy());

describe('pages written before the new editor', () => {
  it.each([
    ['text styles', '<p><b>a</b> <i>b</i> <u>c</u> <s>d</s> <mark>e</mark> <code>f</code></p>'],
    ['small text', '<p>H<sub>2</sub>O x<sup>2</sup></p>'],
    ['headings', '<h2>a</h2><h3>b</h3><p>c</p>'],
    ['links', '<p><a href="https://shashwatx.dev">site</a></p>'],
    ['lists', '<ul><li>a<ul><li>b</li></ul></li></ul><ol><li>c</li></ol><p>d</p>'],
    ['checklists', '<ul class="chk"><li data-done="">a</li><li>b</li></ul><p>c</p>'],
    [
      'a checklist inside another',
      '<ul class="chk"><li>a<ul class="chk"><li data-done="">b</li></ul></li></ul><p>c</p>',
    ],
    ['tables', '<table><tbody><tr><td>a</td><td>b</td></tr></tbody></table><p>c</p>'],
    ['blank lines', '<p>a</p><p><br></p><p>b<br>c</p>'],
    ['a line and a quote', '<p>a</p><hr><blockquote><p>b</p></blockquote><p>c</p>'],
  ])('keeps %s', (_, saved) => {
    const normal = (h: string) =>
      h.replace(/<(\/?)strong>/g, '<$1b>').replace(/<(\/?)em>/g, '<$1i>');
    expect(normal(roundTrip(saved))).toBe(saved);
  });

  it('keeps line breaks in code', () => {
    expect(roundTrip('<pre>a<br>  b</pre><p>c</p>')).toContain('a\n  b');
  });

  it('keeps the text of lists nested the way browsers used to do it', () => {
    load('<ul><li>a</li><ul><li>b</li></ul></ul>');
    expect(editor.getText().split(/\s+/).filter(Boolean)).toEqual(['a', 'b']);
  });
});

describe('typing', () => {
  it.each([
    ['# ', 'heading', { level: 2 }],
    ['## ', 'heading', { level: 3 }],
    ['- ', 'bulletList', {}],
    ['1. ', 'orderedList', {}],
    ['[] ', 'taskList', {}],
    ['> ', 'blockquote', {}],
  ])('"%s" formats the line', (keys, name, attrs) => {
    load('');
    type(keys);
    expect(editor.isActive(name, attrs)).toBe(true);
    type('hello');
    expect(editor.getText().trim()).toBe('hello');
  });

  it('starts a new checklist item without a tick', () => {
    load('<ul class="chk"><li data-done="">a</li></ul>');
    editor.commands.focus(3);
    editor.commands.setTextSelection(4);
    press('Enter');
    type('b');
    const items = editor.view.dom.querySelectorAll('ul.chk > li');
    expect([...items].map((li) => li.hasAttribute('data-done'))).toEqual([true, false]);
  });
});
