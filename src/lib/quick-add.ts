import { addDays, today, toIso, WEEKDAYS, type IsoDate } from './dates';

export interface QuickAdd {
  title: string;
  due: IsoDate;
  priority: string;
  lane: string;
  project: string;
  course: string;
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const PRIORITY = /(^|\s)!(high|low)\b/i;
const DATE = new RegExp(`\\s(?:on |by )?(\\d{1,2}) (${MONTHS.join('|')})[a-z]*\\s*$`, 'i');
const RELATIVE = /\s(?:on |by )?(today|tomorrow|tmrw)\s*$/i;
const WEEKDAY =
  /\s(?:on |by )?(sun|mon|tue|wed|thu|fri|sat)(day|sday|nesday|rsday|urday|s|rs|r)?\s*$/i;

/** Next time this day and month comes round, or '' when there is no such date. */
function nextDate(d: number, month: number): IsoDate {
  const year = new Date().getFullYear();
  const date = new Date(year, month, d);
  if (date.getMonth() !== month) return '';
  return toIso(date) < today() ? toIso(new Date(year + 1, month, d)) : toIso(date);
}

/** Reads "lab report fri !high" into a title, a due date and a priority. */
export function parseQuickAdd(text: string): QuickAdd {
  let title = text;
  let priority = 'Normal';
  let due = '';

  title = title.replace(PRIORITY, (_, __, p: string) => {
    priority = p[0].toUpperCase() + p.slice(1).toLowerCase();
    return ' ';
  });
  title = title.replace(DATE, (all, d: string, m: string) => {
    due = nextDate(Number(d), MONTHS.indexOf(m.toLowerCase()));
    return due ? ' ' : all;
  });
  if (!due)
    title = title.replace(RELATIVE, (_, w: string) => {
      due = addDays(today(), /^today/i.test(w) ? 0 : 1);
      return ' ';
    });
  if (!due)
    title = title.replace(WEEKDAY, (_, w: string) => {
      const n = WEEKDAYS.findIndex((x) => x.toLowerCase() === w.toLowerCase());
      due = addDays(today(), (n - new Date().getDay() + 7) % 7 || 7);
      return ' ';
    });

  return {
    title: title.replace(/\s+/g, ' ').trim(),
    due,
    priority,
    lane: 'To do',
    project: '',
    course: '',
  };
}
