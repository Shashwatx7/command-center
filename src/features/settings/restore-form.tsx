import type { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { plural } from '@/lib/dates';
import type { Item } from '@/lib/types';
import { getItems, putItem } from '@/store/planner';
import { closeDialog, toast } from '@/store/ui';
import { fromBackup } from './backup';

export function RestoreForm() {
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    let pairs: [string, Item][];
    try {
      pairs = fromBackup(String(new FormData(e.currentTarget).get('backup')));
    } catch {
      return toast('That is not a backup from this page.');
    }
    // details the backup does not mention are kept
    const merge = (id: string, item: Item) => ({ ...getItems()[id], ...item }) as Item;
    if (!pairs.every(([id, item]) => putItem(id, merge(id, item)))) return;
    closeDialog();
    toast(`Restored ${plural(pairs.length, 'item')}`);
  };
  return (
    <form onSubmit={submit}>
      <label className="wide">
        Paste your backup
        <textarea name="backup" required />
      </label>
      <p className="wide small">
        Items in the backup replace the same items here. Anything newer stays.
      </p>
      <div className="foot">
        <Button onClick={closeDialog}>Cancel</Button>
        <Button variant="primary" type="submit">
          Restore
        </Button>
      </div>
    </form>
  );
}
