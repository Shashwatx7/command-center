import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { SettingsActions } from '@/features/settings/settings-actions';
import { BlockButtons } from '@/features/timetable/block-buttons';
import { get, pagesOf, sectionsOf, settingsOf } from '@/lib/items';
import { goTo } from '@/lib/router';
import { reorder } from '@/store/actions';
import { getItems, removeItem, useItems } from '@/store/planner';
import { closeDialog, toast } from '@/store/ui';
import { FORMS, type Values } from './definitions';
import { findProblem, saveForm, type FormTarget } from './save-form';

/** Where to go after deleting something that had its own page. */
const AFTER_DELETE: Record<string, string> = {
  project: 'work',
  course: 'subjects',
  section: 'notebook',
  page: 'notebook',
};

function startValues({ kind, id, preset }: FormTarget): Values {
  const items = getItems();
  const saved = kind === 'settings' ? settingsOf(items) : id ? items[id] : {};
  const values = { ...FORMS[kind].defaults, ...saved, ...preset } as Values;
  const track = kind === 'track' && get(items, 'track', id);
  if (track) values.list = track.topics.map((x) => x.t).join('\n');
  return values;
}

/** The add and edit form for every kind of item, built from the definitions. */
export function ItemForm(target: FormTarget) {
  const { kind, id } = target;
  const items = useItems();
  const [values, setValues] = useState(() => startValues(target));
  const fields = FORMS[kind].fields(values, items).filter((x) => !(id && x.onlyNew));

  const save = (form: HTMLFormElement): boolean => {
    const data = Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, String(v).trim()]));
    const problem = findProblem(kind, data);
    if (problem) toast(problem);
    if (problem || !saveForm(target, data)) return false;
    closeDialog();
    return true;
  };

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    save(e.currentTarget);
  };

  const remove = () => {
    closeDialog();
    removeItem(id!);
    if (AFTER_DELETE[kind]) goTo(AFTER_DELETE[kind]);
  };

  return (
    <form
      onSubmit={submit}
      // the choices in some fields depend on another field, such as the stages of a channel
      onChange={(e) => {
        const x = e.target as unknown as HTMLSelectElement;
        if (x.tagName === 'SELECT') setValues((v) => ({ ...v, [x.name]: x.value }));
      }}
    >
      {fields.map((x) => (
        <Field
          key={`${x.name}:${Array.isArray(x.type) ? x.type.join() : ''}`}
          name={x.name}
          label={x.label}
          type={x.type}
          required={x.required}
          value={values[x.name]}
          wide={x.name === 'title'}
        />
      ))}
      {id && kind === 'slot' && <BlockButtons id={id} onSave={save} />}
      <div className="foot">
        {id && kind !== 'settings' && (
          <Button variant="danger" onClick={remove}>
            Delete
          </Button>
        )}
        {id && (kind === 'section' || kind === 'page') && <MoveButtons kind={kind} id={id} />}
        {kind === 'settings' && <SettingsActions />}
        <Button onClick={closeDialog}>Cancel</Button>
        <Button variant="primary" type="submit">
          Save
        </Button>
      </div>
    </form>
  );
}

function MoveButtons({ kind, id }: { kind: 'section' | 'page'; id: string }) {
  const move = (by: number) => {
    const items = getItems();
    const page = get(items, 'page', id);
    reorder(page ? pagesOf(items, page.section) : sectionsOf(items), id, by);
  };
  const [back, forward] = kind === 'page' ? ['up', 'down'] : ['left', 'right'];
  return (
    <>
      <Button onClick={() => move(-1)}>Move {back}</Button>
      <Button onClick={() => move(1)}>Move {forward}</Button>
    </>
  );
}
