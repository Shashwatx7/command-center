import { describe, expect, it, vi } from 'vitest';
import { saveForm, topicsFromText, findProblem } from '@/features/forms/save-form';
import { addTopics } from '@/features/placements/topics';
import { placePage } from '@/features/notebook/pages';
import { searchItems, routeOf } from '@/features/search/search';
import { fromBackup, toBackup } from '@/features/settings/backup';
import { all, pagesOf } from '@/lib/items';
import { parseHash } from '@/lib/router';
import type { Item } from '@/lib/types';
import { advancePost, moveTask } from '@/store/actions';
import { getItems, patchItem, putItem, receive, removeItem, usePlanner } from '@/store/planner';
import { useUi } from '@/store/ui';
import { at, course, open, slot } from './helpers';

const task = (more = {}) => ({ kind: 'task', title: 'a', lane: 'To do', ...more });

describe('saving', () => {
  it('writes without the display id or empty fields', () => {
    const written = open();
    putItem('t1', { ...task(), id: 't1', due: undefined } as unknown as Item);
    expect(written.get('t1')).toEqual(task());
  });

  it('waits for a pause in typing', () => {
    const written = open({ p1: { kind: 'project', title: 'Rig' } });
    vi.useFakeTimers();
    patchItem<'project'>('p1', { log: 'a' }, true);
    patchItem<'project'>('p1', { log: 'ab' }, true);
    expect(written.size).toBe(0);
    vi.advanceTimersByTime(700);
    expect(written.get('p1')).toMatchObject({ log: 'ab' });
  });

  it('does not let older data undo typing that is still being saved', () => {
    open({ p1: { kind: 'project', title: 'Rig', log: 'old' } });
    vi.useFakeTimers();
    patchItem<'project'>('p1', { log: 'new' }, true);
    receive([['p1', { kind: 'project', title: 'Rig', log: 'old' }]], true);
    expect(getItems().p1).toMatchObject({ log: 'new' });
  });

  it('removes what was deleted elsewhere, but only when the answer is complete', () => {
    open({ t1: task(), t2: task() });
    receive([], false);
    expect(Object.keys(getItems())).toHaveLength(2);
    receive([['t1', task() as Item]], true);
    expect(Object.keys(getItems())).toEqual(['t1']);
  });

  it('refuses changes until the data has loaded', () => {
    open();
    usePlanner.setState({ phase: 'loading' });
    expect(putItem('t1', task() as Item)).toBe(false);
    expect(useUi.getState().toast?.text).toMatch(/Still loading/);
  });

  it('deletes a subject with its classes and brings them all back', () => {
    const written = open({ c1: course(), s1: slot(), s2: slot({ course: 'c2' }) });
    removeItem('c1');
    expect(Object.keys(getItems())).toEqual(['s2']);
    expect(written.get('s1')).toBeNull();
    useUi.getState().toast?.undo?.();
    expect(Object.keys(getItems()).sort()).toEqual(['c1', 's1', 's2']);
  });
});

describe('changes with rules', () => {
  it('stamps the day a to-do was finished', () => {
    at('2027-01-13');
    open({ t1: task() });
    moveTask('t1', 'Done');
    expect(getItems().t1).toMatchObject({ lane: 'Done', doneAt: '2027-01-13' });
    moveTask('t1', 'To do');
    expect(getItems().t1).toMatchObject({ doneAt: '' });
  });

  it('moves an article on and can take it back', () => {
    at('2027-01-13');
    open({ x: { kind: 'post', title: 'Guide', channel: 'Writing', stage: 'Editing' } });
    advancePost('x');
    expect(getItems().x).toMatchObject({ stage: 'Published', doneAt: '2027-01-13' });
    useUi.getState().toast?.undo?.();
    expect(getItems().x).toMatchObject({ stage: 'Editing', doneAt: '' });
  });

  it('spreads the usual steps up to the deadline', () => {
    at('2027-01-01');
    open();
    const fields = { title: 'Rig', type: 'Hackathon', due: '2027-01-11', steps: 'yes' };
    expect(saveForm({ kind: 'project', preset: {} }, fields)).toBe(true);
    const steps = all(getItems(), 'task');
    expect(steps).toHaveLength(7);
    expect(steps.at(-1)?.due).toBe('2027-01-11');
    expect(all(getItems(), 'project')[0]).not.toHaveProperty('steps');
  });

  it('explains what is wrong with a form', () => {
    expect(findProblem('slot', { start: '10:00', end: '09:00' })).toMatch(/end after/);
    expect(findProblem('course', { title: 'a', attended: '5', held: '4' })).toMatch(/more than/);
    expect(findProblem('task', { title: 'a' })).toBeNull();
  });

  it('keeps the progress of topics that stay on a list', () => {
    const had = [{ t: 'Beams', d: true, n: 'done twice' }];
    expect(topicsFromText('Beams\n\nGears\nGears', had)).toEqual([
      had[0],
      { t: 'Gears', d: false },
    ]);
  });

  it('adds a pasted list of topics once each', () => {
    open({ k: { kind: 'track', title: 'Core', topics: [{ t: 'Beams' }] } });
    addTopics('k', ['1. beams', '- Gears', '• Welds', '']);
    expect(all(getItems(), 'track')[0].topics.map((x) => x.t)).toEqual(['Beams', 'Gears', 'Welds']);
  });

  it('moves a notebook page before another one', () => {
    const page = (order: number, section = 's') => ({
      kind: 'page',
      title: '',
      html: '',
      section,
      order,
    });
    open({ a: page(0), b: page(1), c: page(0, 'z') });
    placePage('c', 's', 'b');
    expect(pagesOf(getItems(), 's').map((p) => p.id)).toEqual(['a', 'c', 'b']);
  });
});

describe('backup', () => {
  it('gives back what it saved, without the parts that were removed', () => {
    const items = {
      t1: task(),
      d1: { kind: 'track', title: 'DSA', group: 'dsa', topics: [] },
      q1: { kind: 'prob', title: 'Watermelon' },
    } as unknown as Record<string, Item>;
    expect(fromBackup(toBackup(items))).toEqual([['t1', task()]]);
  });

  it('refuses anything else', () => {
    for (const bad of ['', '{}', '[]', '[["a",{"kind":"goal"}]]', '[["bad id!",{"kind":"task"}]]'])
      expect(() => fromBackup(bad)).toThrow();
  });
});

describe('work saved under YouTube', () => {
  const old = { kind: 'post', title: 'AI tools', channel: 'YouTube', stage: 'Script' };

  it('shows under Instagram, from the database and from a backup', () => {
    open({ x: old });
    expect(getItems().x).toMatchObject({ channel: 'Instagram', stage: 'Script' });
    expect(routeOf(getItems(), { ...getItems().x, id: 'x' })).toBe('instagram');
    expect(fromBackup(JSON.stringify([['x', old]]))[0][1]).toMatchObject({ channel: 'Instagram' });
    expect(parseHash('#youtube')).toEqual({ page: 'instagram' });
  });
});

describe('finding things', () => {
  it('searches the text of notebook pages and links to the right place', () => {
    open({
      p: { kind: 'page', title: 'Lecture 3', html: '<p>Von <b>Mises</b> stress</p>', section: 's' },
      t: task({ title: 'Read about stress', due: '2020-01-01' }),
    });
    const found = searchItems(getItems(), 'stress');
    expect(found.map((o) => routeOf(getItems(), o))).toEqual(['page-p', 'today']);
    expect(searchItems(getItems(), 's')).toEqual([]);
  });

  it('understands old and new addresses', () => {
    expect(parseHash('#page-abc')).toEqual({ page: 'notebook', id: 'abc' });
    expect(parseHash('#project-x-1')).toEqual({ page: 'project', id: 'x-1' });
    expect(parseHash('#opensource')).toEqual({ page: 'lfx' });
    expect(parseHash('#goals')).toEqual({ page: 'today' });
    expect(parseHash('')).toEqual({ page: 'today' });
  });
});
