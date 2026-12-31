import type { FieldType, Option } from '@/components/ui/field';
import {
  APPLICATION_STAGES,
  LANES,
  MATERIAL_KINDS,
  PAPERS,
  PIPELINES,
  PROJECT_PLANS,
  PROJECT_STATUS,
} from '@/lib/constants';
import { WEEK_ORDER, WEEKDAYS } from '@/lib/dates';
import { all, get, sectionsOf } from '@/lib/items';
import type { Items, Kind } from '@/lib/types';
import { subjectType } from '@/features/subjects/subject-type';

export type Values = Record<string, string | number | undefined>;

export interface FieldDef {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  /** only asked when adding, never when editing */
  onlyNew?: boolean;
}

export interface FormDef {
  /** used in "New …" and "Edit …" */
  noun: string;
  fields: (values: Values, items: Items) => FieldDef[];
  defaults?: Values;
}

const f = (
  name: string,
  label: string,
  type: FieldType,
  more: Partial<FieldDef> = {},
): FieldDef => ({ name, label, type, ...more });
const required = { required: true };

const courseOptions = (items: Items): Option[] => all(items, 'course').map((c) => [c.id, c.title]);
const projectOptions = (items: Items): Option[] =>
  all(items, 'project').map((p) => [p.id, p.title]);
const orNone = (options: Option[]): Option[] => [['', 'None'], ...options];

export type FormKind = Exclude<Kind, 'term'>;

export const FORMS: Record<FormKind, FormDef> = {
  project: {
    noun: 'project',
    defaults: { status: 'Active' },
    fields: (_, items) => [
      f('title', 'Project name', 'text', required),
      f('summary', 'What will it do, and for whom?', 'area'),
      f('type', 'Kind of project', Object.keys(PROJECT_PLANS)),
      f('status', 'Status', PROJECT_STATUS),
      f('due', 'Deadline', 'date'),
      f('course', 'Subject', orNone(courseOptions(items))),
      f(
        'steps',
        'Starting steps',
        [
          ['yes', 'Add the usual steps'],
          ['no', 'Start empty'],
        ],
        { onlyNew: true },
      ),
      f('repo', 'Code link', 'url'),
      f('demo', 'Demo or report link', 'url'),
      f('tech', 'Built with', 'text'),
      f('resume', 'On your resume?', ['No', 'Yes']),
    ],
  },
  post: {
    noun: 'item',
    defaults: { channel: 'Writing' },
    fields: (v) => [
      f('title', 'Title', 'text', required),
      f('channel', 'Where', Object.keys(PIPELINES)),
      f('stage', 'Stage', PIPELINES[v.channel ?? ''] ?? PIPELINES.Writing),
      f('due', 'Target date', 'date'),
      f('url', 'Link', 'url'),
      f('pay', 'Amount earned', 'number'),
      f(
        'notes',
        v.channel === 'Instagram' ? 'Hook, script or caption' : 'Notes or outline',
        'area',
      ),
    ],
  },
  aim: {
    noun: 'target',
    fields: () => [
      f('title', 'What you are aiming for', 'text', required),
      f('due', 'Application deadline', 'date'),
      f('notes', 'Notes', 'area'),
    ],
  },
  section: { noun: 'section', fields: () => [f('title', 'Section name', 'text', required)] },
  page: {
    noun: 'page',
    fields: (_, items) => [
      f(
        'section',
        'Section',
        sectionsOf(items).map((s) => [s.id, s.title]),
      ),
      f('paper', 'Paper', PAPERS),
      f('sub', 'Subpage of the page above?', ['No', 'Yes']),
    ],
  },
  track: {
    noun: 'topic list',
    fields: () => [f('title', 'Name', 'text', required), f('list', 'Topics, one per line', 'area')],
  },
  task: {
    noun: 'to-do',
    fields: (_, items) => [
      f('title', 'To-do', 'text', required),
      f('due', 'Due', 'date'),
      f('priority', 'Priority', ['Normal', 'High', 'Low']),
      f('lane', 'Status', LANES),
      f('project', 'Project', orNone(projectOptions(items))),
      f('course', 'Subject', orNone(courseOptions(items))),
      f('notes', 'Details', 'area'),
    ],
  },
  event: {
    noun: 'event',
    fields: (_, items) => [
      f('title', 'Event', 'text', required),
      f('type', 'Kind', ['Exam', 'Quiz', 'Event', 'Holiday']),
      f('date', 'Date', 'date', required),
      f('time', 'Time', 'time'),
      f('course', 'Subject', orNone(courseOptions(items))),
      f('notes', 'Syllabus, place or details', 'area'),
    ],
  },
  course: {
    noun: 'subject',
    defaults: { type: 'Classroom' },
    fields: () => [
      f('title', 'Subject name', 'text', required),
      f('type', 'Type of subject', Object.keys(MATERIAL_KINDS)),
      f('code', 'Subject code', 'text'),
      f('teacher', 'Professor', 'text'),
      f('credits', 'Credits', 'number'),
      f('grade', 'Expected grade points', [
        ['', 'Not set'],
        '10',
        '9',
        '8',
        '7',
        '6',
        '5',
        '4',
        '0',
      ]),
      f('attended', 'Classes attended so far', 'number'),
      f('held', 'Classes held so far', 'number'),
    ],
  },
  slot: {
    noun: 'class',
    fields: (_, items) => [
      f('course', 'Subject', courseOptions(items), required),
      f('what', 'Kind of class', ['Lecture', 'Tutorial', 'Lab', 'Project meeting']),
      f(
        'wd',
        'Day',
        WEEK_ORDER.map((n) => [String(n), WEEKDAYS[n]]),
      ),
      f('room', 'Room', 'text'),
      f('start', 'Starts', 'time', required),
      f('end', 'Ends', 'time'),
    ],
  },
  mat: {
    noun: 'content',
    fields: (v, items) => [
      f('title', 'Title', 'text', required),
      f('type', 'Kind', MATERIAL_KINDS[subjectType(get(items, 'course', String(v.course ?? '')))]),
      f('course', 'Subject', courseOptions(items), required),
      f('url', 'Link to the file or page', 'url'),
      f('body', 'Notes', 'area'),
    ],
  },
  mark: {
    noun: 'marks',
    fields: (_, items) => [
      f('title', 'Test or component', 'text', required),
      f('course', 'Subject', courseOptions(items), required),
      f('weight', 'Weight in final grade, %', 'number'),
      f('got', 'Marks you got', 'number', required),
      f('max', 'Out of', 'number', required),
    ],
  },
  app: {
    noun: 'application',
    fields: () => [
      f('title', 'Company', 'text', required),
      f('role', 'Role', 'text'),
      f('stage', 'Stage', APPLICATION_STAGES),
      f('due', 'Next date', 'date'),
      f('link', 'Link', 'url'),
      f('notes', 'Rounds, contacts, preparation', 'area'),
    ],
  },
  habit: { noun: 'daily to-do', fields: () => [f('title', 'To-do', 'text', required)] },
  settings: {
    noun: 'settings',
    fields: () => [
      f('name', 'Your name', 'text'),
      f('min', 'Minimum attendance %', 'number'),
      f('cg', 'CGPA before this semester', 'number'),
      f('credits', 'Credits completed before this semester', 'number'),
      f('target', 'Target CGPA', 'number'),
      f('sgt', 'Target SGPA', 'number'),
      f('sgmin', 'Minimum SGPA', 'number'),
    ],
  },
};
