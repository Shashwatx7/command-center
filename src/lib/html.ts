import { isWebLink } from './utils';

const ALLOWED = new Set(
  'P DIV BR B STRONG I EM U S STRIKE DEL H2 H3 UL OL LI BLOCKQUOTE PRE CODE A MARK TABLE TBODY THEAD TR TD TH HR SUB SUP'.split(
    ' ',
  ),
);
const DROPPED = new Set(
  'SCRIPT STYLE IFRAME OBJECT EMBED TEMPLATE TITLE META LINK NOSCRIPT BUTTON INPUT SELECT TEXTAREA'.split(
    ' ',
  ),
);
const INLINE = /^(SPAN|FONT|B|STRONG|I|EM|U|S|STRIKE|DEL|A|CODE|SUB|SUP)$/;
/** How the first version of the notebook marked highlighted text while editing. */
const OLD_HIGHLIGHT = 'rgb(212, 212, 216)';

/** The parsed document is inert: scripts do not run and images do not load. */
const parseBody = (html: string) => new DOMParser().parseFromString(html, 'text/html').body;

function wrapContents(el: Element, tag: string) {
  const w = el.ownerDocument.createElement(tag);
  w.append(...el.childNodes);
  el.append(w);
}

function cleanChildren(node: Node) {
  for (const c of [...node.childNodes]) {
    if (c.nodeType === Node.TEXT_NODE) continue;
    if (c.nodeType === Node.ELEMENT_NODE) cleanElement(c as Element);
    else c.parentNode?.removeChild(c);
  }
}

function cleanElement(c: Element) {
  const tag = c.tagName.toUpperCase();
  if (c.namespaceURI !== 'http://www.w3.org/1999/xhtml' || DROPPED.has(tag)) return c.remove();
  cleanChildren(c);

  const { fontWeight, fontStyle, textDecoration, backgroundColor } = (c as HTMLElement).style;
  if (tag === 'SPAN') {
    if (fontWeight === 'bold' || Number(fontWeight) >= 600) wrapContents(c, 'b');
    if (fontStyle === 'italic') wrapContents(c, 'i');
    if (textDecoration.includes('underline')) wrapContents(c, 'u');
    if (textDecoration.includes('line-through')) wrapContents(c, 's');
  }
  if (INLINE.test(tag) && backgroundColor === OLD_HIGHLIGHT) wrapContents(c, 'mark');
  if (tag === 'P' && !c.childNodes.length) return c.remove();
  if (/^H[14-6]$/.test(tag)) {
    const h = c.ownerDocument.createElement(tag === 'H1' ? 'h2' : 'h3');
    h.append(...c.childNodes);
    return c.replaceWith(h);
  }
  // Google Docs wraps everything it copies in <b style="font-weight:normal">
  const notBold = tag === 'B' && (fontWeight === 'normal' || fontWeight === '400');
  if (!ALLOWED.has(tag) || notBold) return c.replaceWith(...c.childNodes);

  const href = tag === 'A' ? c.getAttribute('href') : null;
  const isChecklist = tag === 'UL' && c.classList.contains('chk');
  const isDone = tag === 'LI' && c.hasAttribute('data-done');
  for (const a of [...c.attributes]) c.removeAttribute(a.name);
  if (isWebLink(href)) c.setAttribute('href', href);
  if (isChecklist) c.className = 'chk';
  if (isDone) c.setAttribute('data-done', '');
}

/**
 * Keeps only simple text formatting and drops every attribute except safe links and ticks,
 * so nothing pasted into a page can run or load anything.
 */
export function cleanHtml(html: string): string {
  const body = parseBody(html);
  cleanChildren(body);
  return body.innerHTML;
}

/** Saved page → editor. Line breaks that only held a line open would show up as an extra line. */
export function toEditorHtml(saved: string): string {
  const body = parseBody(cleanHtml(saved));
  body.querySelectorAll('pre br').forEach((br) => br.replaceWith('\n'));
  body.querySelectorAll('br').forEach((br) => {
    const block = br.closest('p,li,td,th,h2,h3,div,blockquote');
    if (block && block.lastChild === br) br.remove();
  });
  return body.innerHTML;
}

/** Editor → saved page. Keeps blank lines, drops the empty ones at the end. */
export function toSavedHtml(editorHtml: string): string {
  const body = parseBody(editorHtml);
  while (
    body.lastElementChild?.tagName === 'P' &&
    !body.lastElementChild.childNodes.length &&
    body.children.length > 1
  )
    body.lastElementChild.remove();
  body.querySelectorAll('p').forEach((p) => {
    if (!p.childNodes.length) p.append(document.createElement('br'));
  });
  return cleanHtml(body.innerHTML);
}

/** Plain text for search and previews. */
export const htmlToText = (html?: string): string =>
  (html || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
