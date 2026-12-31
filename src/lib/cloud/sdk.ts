/** The only file that touches the Firebase packages, so tests can swap it (see tests/fakes). */
export { initializeApp } from 'firebase/app';
export {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
export {
  clearIndexedDbPersistence,
  collection,
  deleteDoc,
  doc,
  initializeFirestore,
  onSnapshot,
  persistentLocalCache,
  persistentMultipleTabManager,
  setDoc,
  terminate,
  waitForPendingWrites,
} from 'firebase/firestore';
