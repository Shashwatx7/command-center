import type { Item } from '../types';
import { connect, disconnect, flushAll, receive, setNotice, usePlanner } from '@/store/planner';
import { toast } from '@/store/ui';
import { firebaseConfig } from './config';

type Sdk = typeof import('@/lib/cloud/sdk');

const SIGN_IN_ERRORS: Record<string, string> = {
  'auth/popup-blocked':
    'Your browser blocked the sign-in window. Allow pop-ups for this site, then try again.',
  'auth/unauthorized-domain': 'This web address is not on the allowed list in Firebase yet.',
  'auth/network-request-failed': 'No connection. Check your internet and try again.',
};
const LOST =
  'The connection to your data was lost. Reload the page to continue. Recent changes may not be saved.';

const codeOf = (e: unknown) => (e as { code?: string } | null)?.code ?? '';

let sdk: Sdk;
let auth: ReturnType<Sdk['getAuth']>;
let db: ReturnType<Sdk['initializeFirestore']>;
let started = false;
let watching = false;

export async function startSession(): Promise<void> {
  if (started) return;
  started = true;
  try {
    sdk = await import('@/lib/cloud/sdk');
    const app = sdk.initializeApp(firebaseConfig);
    auth = sdk.getAuth(app);
    db = sdk.initializeFirestore(app, {
      localCache: sdk.persistentLocalCache({ tabManager: sdk.persistentMultipleTabManager() }),
    });
  } catch (e) {
    console.error(e);
    usePlanner.setState({ phase: 'unreachable' });
    return;
  }
  sdk.onAuthStateChanged(auth, (user) => {
    if (user) watch(user.uid);
    else if (!watching) usePlanner.setState({ phase: 'signed-out' });
  });
}

/** Each item is one document holding JSON text, under users/<id>/items. */
function watch(uid: string) {
  if (watching) return;
  watching = true;
  const items = sdk.collection(db, 'users', uid, 'items');

  const lost = (e: unknown) => {
    console.error(e);
    toast(
      codeOf(e) === 'resource-exhausted'
        ? 'The free daily limit is used up. Your change will not be saved until tomorrow.'
        : 'That change could not be saved. Reload the page and make it again.',
    );
  };
  // Firestore keeps writes on this device and sends them when it can, so nothing waits for the server
  connect({
    set: (id, item) =>
      void sdk.setDoc(sdk.doc(items, id), { json: JSON.stringify(item) }).catch(lost),
    delete: (id) => void sdk.deleteDoc(sdk.doc(items, id)).catch(lost),
  });

  const slow = setTimeout(
    () => setNotice('Your data is taking a while to load. Still trying.'),
    10_000,
  );
  const seen = new Map<string, { json: string; item: Item }>();
  const read = (id: string, json: string) => {
    const known = seen.get(id);
    if (known?.json === json) return known.item;
    const item = JSON.parse(json) as Item;
    seen.set(id, { json, item });
    return item;
  };

  sdk.onSnapshot(
    items,
    { includeMetadataChanges: true },
    (s) => {
      const docs = s.docs.map((d) => [d.id, read(d.id, d.data().json as string)] as const);
      // an empty answer from this device's own copy only means nothing has arrived yet
      const complete = !(s.metadata.fromCache && s.empty);
      if (complete) clearTimeout(slow);
      receive(docs, complete);
    },
    (e) => {
      console.error(e);
      clearTimeout(slow);
      disconnect(LOST);
    },
  );
}

export async function signIn(): Promise<void> {
  try {
    await sdk.signInWithPopup(auth, new sdk.GoogleAuthProvider());
  } catch (e) {
    const code = codeOf(e);
    if (/popup-closed|cancelled-popup/.test(code)) return;
    toast(SIGN_IN_ERRORS[code] ?? 'Sign-in did not work. Try again.');
  }
}

/** Signing out also clears the copy on this device, so first wait until everything is online. */
export async function signOut(): Promise<void> {
  flushAll();
  const sent = await Promise.race([
    sdk.waitForPendingWrites(db).then(() => true),
    new Promise<boolean>((r) => setTimeout(() => r(false), 6000)),
  ]);
  if (!sent) {
    toast('Some changes have not been saved online yet. Connect to the internet, then sign out.');
    return;
  }
  await sdk.signOut(auth);
  try {
    await sdk.terminate(db);
    await sdk.clearIndexedDbPersistence(db);
  } catch {
    /* another tab still has it open */
  }
  location.reload();
}
