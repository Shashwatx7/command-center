import { StrictMode } from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '@/app';
import { PAGES } from '@/lib/router';
import { getItems, usePlanner } from '@/store/planner';
import { all } from '@/lib/items';
import { course, open, slot, term } from './helpers';

const go = (hash: string) =>
  act(() => {
    location.hash = hash;
    dispatchEvent(new HashChangeEvent('hashchange'));
  });

beforeEach(() => {
  location.hash = '';
});

describe('the app', () => {
  it('asks to sign in', () => {
    usePlanner.setState({ phase: 'signed-out' });
    render(<App />, { wrapper: StrictMode });
    expect(screen.getByRole('button', { name: 'Sign in with Google' })).toBeInTheDocument();
  });

  it.each([...PAGES, 'project-p1', 'subject-c1', 'page-n1', 'project-gone', 'subject-gone'])(
    'opens #%s with and without data',
    async (hash) => {
      open();
      render(<App />, { wrapper: StrictMode });
      go(hash);
      await waitFor(() => expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1));
      act(() => {
        open({
          term,
          c1: course({ credits: '4', grade: '9', type: 'Project' }),
          s1: slot(),
          p1: { kind: 'project', title: 'Rig', status: 'Active', course: 'c1', due: '2027-02-01' },
          t1: { kind: 'task', title: 'Buy bolts', lane: 'To do', project: 'p1', due: '2026-01-01' },
          m1: { kind: 'mat', title: 'Brief', type: 'Brief', course: 'c1' },
          k1: { kind: 'mark', title: 'Quiz', course: 'c1', got: '8', max: '10', weight: '10' },
          x1: { kind: 'post', title: 'Guide', channel: 'Writing', stage: 'Idea' },
          a1: { kind: 'app', title: 'Acme', stage: 'Applied' },
          l1: { kind: 'track', title: 'Core', topics: [{ t: 'Beams', d: true }] },
          h1: { kind: 'habit', title: 'Read' },
          z1: { kind: 'section', title: 'Notes', order: 0 },
          n1: { kind: 'page', title: 'Lecture', html: '<p>Hi</p>', section: 'z1' },
        });
      });
      await waitFor(() => expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1));
      expect(screen.queryByText('This page could not be shown')).not.toBeInTheDocument();
    },
  );

  it('puts the caret in the page text when the blank paper around it is pressed', async () => {
    open({
      z1: { kind: 'section', title: 'Notes', order: 0 },
      n1: { kind: 'page', title: 'Lecture', html: '<p>Hi</p>', section: 'z1' },
    });
    render(<App />, { wrapper: StrictMode });
    go('page-n1');
    const text = await screen.findByRole('textbox', { name: 'Page text' });
    for (const blank of ['.nb-body', '.nb-paper']) {
      act(() => screen.getByRole('textbox', { name: 'Page title' }).focus());
      fireEvent.mouseDown(document.querySelector(blank)!, { clientY: 500 });
      await waitFor(() => expect(text).toHaveFocus());
    }
  });

  it('adds a to-do from the box at the top and ticks it off', async () => {
    open({ c1: course() });
    render(<App />, { wrapper: StrictMode });
    const user = userEvent.setup();
    await user.type(screen.getByLabelText('Add a to-do or search'), 'lab report today{Enter}');
    expect(all(getItems(), 'task')[0]).toMatchObject({ title: 'lab report', lane: 'To do' });
    const dock = screen.getByRole('complementary', { name: 'Daily to-do', hidden: true });
    await user.click(within(dock).getByLabelText('Done: lab report'));
    expect(all(getItems(), 'task')[0].lane).toBe('Done');
    expect(within(dock).getByText('All done for today')).toBeInTheDocument();
  });

  it('adds a subject with the form and opens its page', async () => {
    open();
    render(<App />, { wrapper: StrictMode });
    go('subjects');
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Add a subject' }));
    const dialog = await screen.findByRole('dialog', { name: 'New subject' });
    await user.type(within(dialog).getByLabelText('Subject name'), 'Heat Transfer');
    await user.selectOptions(within(dialog).getByLabelText('Type of subject'), 'Lab only');
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));
    expect(all(getItems(), 'course')[0]).toMatchObject({
      title: 'Heat Transfer',
      type: 'Lab only',
    });
    expect(location.hash).toMatch(/^#subject-course/);
  });

  it('offers the stages of the chosen channel', async () => {
    open();
    render(<App />, { wrapper: StrictMode });
    go('writing');
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'New article' }));
    const dialog = await screen.findByRole('dialog', { name: 'New item' });
    await user.selectOptions(within(dialog).getByLabelText('Where'), 'Instagram');
    const stages = within(dialog).getByLabelText('Stage');
    expect(within(stages).getByRole('option', { name: 'Recording' })).toBeInTheDocument();
  });
});
