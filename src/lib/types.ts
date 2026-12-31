import type { IsoDate } from './dates';

/**
 * Everything in the planner is an "item". Number fields typed into forms are stored as text,
 * because that is how the data has been saved since the first version.
 */
type NumberText = string | number;

/** present or absent */
export type AttendanceMark = 'p' | 'a';

interface Base {
  created?: IsoDate;
}

export interface Project extends Base {
  kind: 'project';
  title: string;
  summary?: string;
  type?: string;
  status?: string;
  due?: IsoDate;
  course?: string;
  repo?: string;
  demo?: string;
  tech?: string;
  resume?: string;
  log?: string;
}
export interface Task extends Base {
  kind: 'task';
  title: string;
  lane?: string;
  project?: string;
  course?: string;
  due?: IsoDate;
  priority?: string;
  order?: number;
  doneAt?: IsoDate;
  notes?: string;
}
export interface PlannerEvent extends Base {
  kind: 'event';
  title: string;
  type?: string;
  date: IsoDate;
  time?: string;
  course?: string;
  notes?: string;
}
export interface Application extends Base {
  kind: 'app';
  title: string;
  role?: string;
  stage?: string;
  due?: IsoDate;
  link?: string;
  notes?: string;
}
export interface Habit extends Base {
  kind: 'habit';
  title: string;
  days?: Record<IsoDate, boolean>;
}
export interface Course extends Base {
  kind: 'course';
  title: string;
  type?: string;
  code?: string;
  teacher?: string;
  credits?: NumberText;
  grade?: NumberText;
  attended?: NumberText;
  held?: NumberText;
  order?: number;
  /** attendance marked on Today, keyed by `date_slotId` */
  marks?: Record<string, AttendanceMark>;
  /** quick notes; older data kept attendance marks here too, see features/subjects/attendance */
  log?: string | Record<string, string>;
  notes?: string;
  syllabus?: string;
  /** how the marks are split */
  scheme?: string;
}
export interface Slot extends Base {
  kind: 'slot';
  course: string;
  what?: string;
  wd: NumberText;
  room?: string;
  start: string;
  end?: string;
}
export interface Material extends Base {
  kind: 'mat';
  title: string;
  type?: string;
  course: string;
  url?: string;
  body?: string;
}
export interface Mark extends Base {
  kind: 'mark';
  title: string;
  course: string;
  weight?: NumberText;
  got: NumberText;
  max: NumberText;
}
export interface Post extends Base {
  kind: 'post';
  title: string;
  channel: string;
  stage: string;
  due?: IsoDate;
  url?: string;
  pay?: NumberText;
  notes?: string;
  doneAt?: IsoDate;
}
export interface Aim extends Base {
  kind: 'aim';
  title: string;
  for?: string;
  due?: IsoDate;
  notes?: string;
}
export interface Section extends Base {
  kind: 'section';
  title: string;
  order?: number;
}
export interface Page extends Base {
  kind: 'page';
  title: string;
  html: string;
  section: string;
  order?: number;
  made?: string;
  edited?: number;
  paper?: string;
  sub?: string;
}
export interface Topic {
  t: string;
  d?: boolean;
  st?: string;
  url?: string;
  n?: string;
}
export interface Track extends Base {
  kind: 'track';
  title: string;
  topics: Topic[];
  group?: string;
  order?: number;
}
export interface Term extends Base {
  kind: 'term';
  title: string;
  start: IsoDate;
  end: IsoDate;
  off: Record<IsoDate, string>;
  exams: Record<string, IsoDate[]>;
  swaps?: Record<IsoDate, number>;
}
export interface Settings extends Base {
  kind: 'settings';
  name?: string;
  min?: NumberText;
  cg?: NumberText;
  credits?: NumberText;
  target?: NumberText;
  sgt?: NumberText;
  sgmin?: NumberText;
}

export type Item =
  | Project
  | Task
  | PlannerEvent
  | Application
  | Habit
  | Course
  | Slot
  | Material
  | Mark
  | Post
  | Aim
  | Section
  | Page
  | Track
  | Term
  | Settings;

export type Kind = Item['kind'];
export type ItemOf<K extends Kind> = Extract<Item, { kind: K }>;
export type WithId<T> = T & { id: string };
export type Items = Readonly<Record<string, Item>>;
