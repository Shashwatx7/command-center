/** Dates are kept as plain `YYYY-MM-DD` text in local time, so they never shift with the time zone. */
export type IsoDate = string;

const pad = (n: number) => String(n).padStart(2, '0');

export const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const WEEKDAYS_LONG = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];
/** Weekday numbers in the order a week is shown, Monday first. */
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

export const toIso = (d: Date): IsoDate =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const toDate = (s: IsoDate): Date => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const today = (): IsoDate => toIso(new Date());

export const addDays = (s: IsoDate, n: number): IsoDate => {
  const d = toDate(s);
  d.setDate(d.getDate() + n);
  return toIso(d);
};

/** Whole days from `a` to `b`. */
export const daysBetween = (a: IsoDate, b: IsoDate): number =>
  Math.round((toDate(b).getTime() - toDate(a).getTime()) / 864e5);

export const formatDate = (s: IsoDate): string =>
  toDate(s).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });

export const plural = (n: number, word: string): string => `${n} ${word}${n === 1 ? '' : 's'}`;

/** "Today", "Tomorrow", "3 days late", "Friday" or "Mon, 11 Jan". */
export const relativeDay = (s?: IsoDate): string => {
  if (!s) return '';
  const g = daysBetween(today(), s);
  if (g === 0) return 'Today';
  if (g === 1) return 'Tomorrow';
  if (g === -1) return 'Yesterday';
  if (g < 0) return `${-g} days late`;
  return g < 7 ? toDate(s).toLocaleDateString('en-IN', { weekday: 'long' }) : formatDate(s);
};

/** Minutes since midnight for `HH:MM`. */
export const toMinutes = (t?: string): number => {
  const [h, m] = (t || '0:0').split(':');
  return Number(h) * 60 + Number(m);
};

export const toClock = (m: number): string => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;

export const minuteOfDay = (d = new Date()): number => d.getHours() * 60 + d.getMinutes();
