import { get, pagesOf, sectionsOf } from '@/lib/items';
import { goTo } from '@/lib/router';
import { readLocal } from '@/lib/storage';
import type { Items } from '@/lib/types';
import { addItem, getItems, patchItem } from '@/store/planner';
import { openForm } from '@/store/ui';

/** Works out what to show: the page asked for, or the one last open in that section. */
export function chooseWhatToShow(items: Items, id: string) {
  const sections = sectionsOf(items);
  const asked = get(items, 'page', id);
  const find = (s: string) => sections.find((x) => x.id === s);
  const section =
    find(asked ? asked.section : id) ?? find(readLocal('cc-sec', '')) ?? sections[0] ?? null;
  const pages = section ? pagesOf(items, section.id) : [];
  const lastOpen = readLocal<Record<string, string>>('cc-page', {})[section?.id ?? ''];
  const page = asked ?? pages.find((p) => p.id === lastOpen) ?? pages[0] ?? null;
  return { sections, section, page, isAsked: !!asked };
}

/** Puts a page before another one, or at the end of a section, and renumbers that section. */
export function placePage(id: string, section: string, before?: string) {
  const items = getItems();
  const page = get(items, 'page', id);
  if (!page) return;
  const list = pagesOf(items, section).filter((p) => p.id !== id);
  const i = before ? list.findIndex((p) => p.id === before) : -1;
  list.splice(i < 0 ? list.length : i, 0, page);
  list.forEach((p, order) => {
    if (p.order !== order || p.section !== section) patchItem<'page'>(p.id, { order, section });
  });
}

export function addPage(section?: string) {
  if (!section) return openForm('section');
  const id = addItem('page', {
    title: '',
    html: '',
    section,
    order: Date.now(),
    made: new Date().toISOString(),
    edited: Date.now(),
  });
  if (!id) return;
  goTo(`page-${id}`);
  setTimeout(() => document.getElementById('nb-title')?.focus(), 80);
}
