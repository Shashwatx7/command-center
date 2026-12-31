import { beforeEach, describe, expect, it } from 'vitest';
import { parseQuickAdd } from '@/lib/quick-add';
import { at } from './helpers';

describe('quick add', () => {
  beforeEach(() => at('2027-01-13')); // a Wednesday

  it.each([
    ['lab report fri !high', 'lab report', '2027-01-15', 'High'],
    ['!low read chapter 4', 'read chapter 4', '', 'Low'],
    ['call home today', 'call home', '2027-01-13', 'Normal'],
    ['submit form by tomorrow', 'submit form', '2027-01-14', 'Normal'],
    ['quiz on wednesday', 'quiz', '2027-01-20', 'Normal'],
    ['viva 5 feb', 'viva', '2027-02-05', 'Normal'],
    ['renew card 2 january', 'renew card', '2028-01-02', 'Normal'],
  ])('reads "%s"', (text, title, due, priority) => {
    expect(parseQuickAdd(text)).toMatchObject({ title, due, priority });
  });

  it('leaves text alone when it only looks like a date', () => {
    expect(parseQuickAdd('party 31 feb')).toMatchObject({ title: 'party 31 feb', due: '' });
    expect(parseQuickAdd('watch friday the movie')).toMatchObject({ due: '' });
    expect(parseQuickAdd('today')).toMatchObject({ title: 'today', due: '' });
  });
});
