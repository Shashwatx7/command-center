import { Button } from '@/components/ui/button';
import type { AgendaEntry } from '@/features/calendar/agenda';
import { openEdit } from '@/store/ui';

export function AgendaRow({ entry }: { entry: AgendaEntry }) {
  const text = (
    <>
      {entry.title}
      <small>{entry.detail}</small>
    </>
  );
  return (
    <li className="row">
      {entry.id && entry.kind ? (
        <Button variant="row" onClick={() => openEdit(entry.kind!, entry.id!)}>
          {text}
        </Button>
      ) : (
        <div className="grow">{text}</div>
      )}
    </li>
  );
}
