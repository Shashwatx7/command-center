import { Button } from '@/components/ui/button';
import { get } from '@/lib/items';
import type { Items } from '@/lib/types';
import { getItems, useItems } from '@/store/planner';
import { blockOf, mergeBlock, splitBlock } from './block-length';

interface BlockButtonsProps {
  id: string;
  /** saves what is typed in the form and closes it; false when something is wrong */
  onSave: (form: HTMLFormElement) => boolean;
}

/** Makes a class longer or splits it, for labs that take more than one period. */
export function BlockButtons({ id, onSave }: BlockButtonsProps) {
  const items = useItems();
  const slot = get(items, 'slot', id);
  if (!slot) return null;
  const { covers, before, after } = blockOf(items, slot);
  const act = (form: HTMLFormElement | null, change: (had: Items) => void) => {
    const had = getItems();
    if (form && onSave(form)) change(had);
  };
  return (
    <div className="wide block-length" role="group" aria-label="Block length">
      <span>Block length</span>
      {before && (
        <Button onClick={(e) => act(e.currentTarget.form, (had) => mergeBlock(had, id, 'before'))}>
          Merge with {before.start}
        </Button>
      )}
      {after && (
        <Button onClick={(e) => act(e.currentTarget.form, (had) => mergeBlock(had, id, 'after'))}>
          Merge with {after.start}
        </Button>
      )}
      {covers.length > 1 && (
        <Button onClick={(e) => act(e.currentTarget.form, (had) => splitBlock(had, id))}>
          Split into {covers.length}
        </Button>
      )}
    </div>
  );
}
