import type { Editor } from '@tiptap/react';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { toast } from '@/store/ui';
import { toAddress } from './address';

interface LinkDialogProps {
  editor: Editor;
  open: boolean;
  onClose: () => void;
}

export function LinkDialog({ editor, open, onClose }: LinkDialogProps) {
  const save = (text: string) => {
    const href = toAddress(text);
    if (!href) return toast('That link does not look right.');
    onClose();
    const chain = editor.chain().focus();
    if (editor.isActive('link')) chain.extendMarkRange('link').setLink({ href }).run();
    else if (editor.state.selection.empty)
      chain
        .insertContent([
          {
            type: 'text',
            text: href.replace(/^https?:\/\/(www\.)?/, ''),
            marks: [{ type: 'link', attrs: { href } }],
          },
          { type: 'text', text: ' ' },
        ])
        .run();
    else chain.setLink({ href }).run();
  };
  return (
    <Dialog open={open} onClose={onClose} title="Add a link">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save(String(new FormData(e.currentTarget).get('href')));
        }}
      >
        <label className="wide">
          Web address
          <input
            name="href"
            placeholder="https://"
            required
            defaultValue={(editor.getAttributes('link').href as string) ?? ''}
          />
        </label>
        <div className="foot">
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit">
            Save
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
