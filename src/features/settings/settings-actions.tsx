import { Button } from '@/components/ui/button';
import { signOut } from '@/lib/cloud/session';
import { firebaseConfig } from '@/lib/cloud/config';
import { getItems } from '@/store/planner';
import { closeDialog, openDialog, toast } from '@/store/ui';
import { toBackup } from './backup';

async function copyBackup() {
  try {
    await navigator.clipboard.writeText(toBackup(getItems()));
    toast('Backup copied. Paste it into a file and keep it safe.');
    closeDialog();
  } catch {
    toast('The browser blocked copying. Click the page and try again.');
  }
}

export function SettingsActions() {
  return (
    <>
      <Button onClick={() => void copyBackup()}>Copy a backup</Button>
      <Button onClick={() => openDialog({ type: 'restore' })}>Restore a backup</Button>
      {firebaseConfig.apiKey && <Button onClick={() => void signOut()}>Sign out</Button>}
    </>
  );
}
