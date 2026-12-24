/**
 * The only file that talks to the Firebase SDK. It is loaded on demand, so the
 * landing page does not wait for it. The values below identify the project and
 * are safe to ship to browsers: access is controlled by firestore.rules.
 * Google Analytics is deliberately not switched on.
 */
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { initializeFirestore } from 'firebase/firestore';

export {
  createUserWithEmailAndPassword,
  deleteUser,
  GoogleAuthProvider,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
export { deleteDoc, doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';

const app = initializeApp({
  apiKey: 'AIzaSyAfZIdyA58O51xPqOwx8f9QR8mx2O4hAH8',
  authDomain: 'intellectspots.firebaseapp.com',
  projectId: 'intellectspots',
  storageBucket: 'intellectspots.firebasestorage.app',
  messagingSenderId: '679797340027',
  appId: '1:679797340027:web:b9318208038ec4452a6fde',
});

export const auth = getAuth(app);
export const db = initializeFirestore(app, { ignoreUndefinedProperties: true });
