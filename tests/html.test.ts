import { describe, expect, it } from 'vitest';
import { cleanHtml, htmlToText, toEditorHtml, toSavedHtml } from '@/lib/html';

describe('cleaning pasted pages', () => {
  it('removes anything that could run or load', () => {
    const out = cleanHtml(
      '<p onclick="x()">Hi<script>x()</script><img src=x onerror=x()><iframe src=x></iframe></p>' +
        '<svg onload=x()></svg><math><mtext></mtext></math><style>p{}</style>',
    );
    expect(out).toBe('<p>Hi</p>');
  });

  it('keeps web links and drops other kinds', () => {
    expect(cleanHtml('<a href="https://a.com" target=x>a</a>')).toBe(
      '<a href="https://a.com">a</a>',
    );
    expect(cleanHtml('<a href="javascript:x()">a</a>')).toBe('<a>a</a>');
  });

  it('turns styled spans into simple formatting', () => {
    expect(cleanHtml('<span style="font-weight:700;font-style:italic">a</span>')).toBe(
      '<i><b>a</b></i>',
    );
    expect(cleanHtml('<b style="font-weight:normal"><p>a</p></b>')).toBe('<p>a</p>');
    expect(cleanHtml('<h1>a</h1><h5>b</h5>')).toBe('<h2>a</h2><h3>b</h3>');
  });

  it('keeps checklists, ticks and highlights', () => {
    const saved = '<ul class="chk"><li data-done="">a</li></ul><p><mark>b</mark></p>';
    expect(cleanHtml(saved)).toBe(saved);
    expect(cleanHtml('<span style="background-color: rgb(212, 212, 216)">b</span>')).toBe(
      '<mark>b</mark>',
    );
  });
});

describe('between saved pages and the editor', () => {
  it('does not turn a blank line into two', () => {
    expect(toEditorHtml('<p>a</p><p><br></p><p>b<br></p>')).toBe('<p>a</p><p></p><p>b</p>');
    expect(toEditorHtml('<p>a<br>b</p>')).toBe('<p>a<br>b</p>');
    expect(toEditorHtml('<pre>a<br>b</pre>')).toBe('<pre>a\nb</pre>');
  });

  it('keeps blank lines in the middle and drops them at the end', () => {
    expect(toSavedHtml('<p>a</p><p></p><p>b</p><p></p><p></p>')).toBe(
      '<p>a</p><p><br></p><p>b</p>',
    );
  });

  it('makes plain text for search', () => {
    expect(htmlToText('<p>a &amp; b</p><p>c&nbsp;d</p>')).toBe('a & b c d');
  });
});
