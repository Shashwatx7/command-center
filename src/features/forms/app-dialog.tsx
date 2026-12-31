import { useEffect, useState } from 'react';
import { Dialog } from '@/components/ui/dialog';
import { TopicForm } from '@/features/placements/topic-form';
import { RestoreForm } from '@/features/settings/restore-form';
import { useItems } from '@/store/planner';
import { closeDialog, useUi, type DialogState } from '@/store/ui';
import { FORMS, type FormKind } from './definitions';
import { ItemForm } from './item-form';

function titleOf(d: DialogState): string {
  if (d.type === 'restore') return 'Restore a backup';
  if (d.type === 'topic') return 'Edit topic';
  if (d.kind === 'settings') return 'Settings';
  return `${d.id ? 'Edit' : 'New'} ${FORMS[d.kind as FormKind].noun}`;
}

/** Shows whichever form is open. */
export function AppDialog() {
  const dialog = useUi((s) => s.dialog);
  const items = useItems();
  // keep the last form on screen while the dialog fades out
  const [shown, setShown] = useState(dialog);
  // every opening gets a fresh form, even while the last one is still fading out
  const [opening, setOpening] = useState(0);
  if (dialog && dialog !== shown) {
    setShown(dialog);
    setOpening(opening + 1);
  }

  const isGone = dialog?.type === 'form' && !!dialog.id && !items[dialog.id];
  useEffect(() => {
    if (isGone) closeDialog();
  }, [isGone]);

  const d = dialog ?? shown;
  if (!d) return null;
  return (
    <Dialog open={!!dialog && !isGone} onClose={closeDialog} title={titleOf(d)}>
      {d.type === 'restore' && <RestoreForm />}
      {d.type === 'topic' && <TopicForm key={d.topic} track={d.track} topic={d.topic} />}
      {d.type === 'form' && (
        <ItemForm key={opening} kind={d.kind as FormKind} id={d.id} preset={d.preset} />
      )}
    </Dialog>
  );
}
