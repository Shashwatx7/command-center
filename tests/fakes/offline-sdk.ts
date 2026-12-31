/**
 * Stand-in for src/lib/cloud/sdk.ts used by `npm run dev:offline`: the real Firestore library,
 * never connected, with a made-up account. Nothing you do there reaches the real database.
 * From the browser console: `FAIL = 'auth/popup-blocked'` makes sign-in fail, `STUCK = true` makes
 * sign-out behave as if changes had not been sent.
 */
import type { Auth, NextOrObserver, User } from 'firebase/auth';
import * as F from 'firebase/firestore';

export { initializeApp } from 'firebase/app';
export {
  clearIndexedDbPersistence,
  collection,
  deleteDoc,
  doc,
  persistentLocalCache,
  persistentMultipleTabManager,
  setDoc,
  terminate,
} from 'firebase/firestore';

declare global {
  interface Window {
    FAIL?: string;
    STUCK?: boolean;
  }
}

const KEY = 'fake-user';
let notify: (u: User | null) => void = () => {};
const current = () => (localStorage.getItem(KEY) ? ({ uid: 'tester' } as User) : null);

export const getAuth = () => ({}) as Auth;
export class GoogleAuthProvider {}
export const onAuthStateChanged = (_: Auth, f: NextOrObserver<User | null>) => {
  notify = f as typeof notify;
  setTimeout(() => notify(current()), 50);
};
export const signInWithPopup = async () => {
  if (window.FAIL) throw Object.assign(new Error('fake'), { code: window.FAIL });
  localStorage.setItem(KEY, '1');
  notify(current());
};
export const signOut = async () => {
  localStorage.removeItem(KEY);
  notify(null);
};

export const initializeFirestore: typeof F.initializeFirestore = (app, settings) => {
  const db = F.initializeFirestore(app, settings);
  void F.disableNetwork(db);
  return db;
};
export const waitForPendingWrites = () =>
  window.STUCK ? new Promise<void>(() => {}) : Promise.resolve();
/** Offline, an empty copy would look like "nothing has arrived yet", so report it as complete. */
export const onSnapshot = (
  c: F.CollectionReference,
  o: F.SnapshotListenOptions,
  ok: (s: { docs: F.QueryDocumentSnapshot[]; empty: boolean; metadata: object }) => void,
  bad: (e: F.FirestoreError) => void,
) =>
  F.onSnapshot(
    c,
    o,
    (s) => ok({ docs: s.docs, empty: s.empty, metadata: { fromCache: false } }),
    bad,
  );
