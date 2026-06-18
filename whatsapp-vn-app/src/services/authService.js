import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth';
import {
  doc,
  setDoc,
  getDoc,
  updateDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { auth, db } from '../../firebase.config';
import { generateUniqueVirtualNumber } from '../utils/generateVirtualNumber';

/**
 * Register a new user. Creates Firebase Auth account, generates a unique
 * Virtual Number, and writes the user profile document to Firestore.
 */
export async function registerUser(email, password, displayName) {
  const credential = await createUserWithEmailAndPassword(auth, email, password);
  const { uid } = credential.user;

  const virtualNumber = await generateUniqueVirtualNumber();

  const userProfile = {
    uid,
    email,
    displayName: displayName.trim(),
    virtualNumber,
    photoURL: null,
    status: 'Hey there! I am using VN Chat.',
    isOnline: true,
    lastSeen: serverTimestamp(),
    createdAt: serverTimestamp(),
  };

  await setDoc(doc(db, 'users', uid), userProfile);

  return { user: credential.user, userProfile };
}

/**
 * Sign in an existing user.
 */
export async function loginUser(email, password) {
  const credential = await signInWithEmailAndPassword(auth, email, password);
  const profile = await fetchUserProfile(credential.user.uid);
  return { user: credential.user, userProfile: profile };
}

/**
 * Sign out and mark user as offline.
 */
export async function logoutUser(uid) {
  if (uid) {
    await updateDoc(doc(db, 'users', uid), {
      isOnline: false,
      lastSeen: serverTimestamp(),
    });
  }
  await signOut(auth);
}

/**
 * Fetch a user's Firestore profile document.
 */
export async function fetchUserProfile(uid) {
  const snap = await getDoc(doc(db, 'users', uid));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

/**
 * Subscribe to Firebase Auth state changes.
 * Returns the unsubscribe function.
 */
export function subscribeToAuthState(callback) {
  return onAuthStateChanged(auth, callback);
}

/**
 * Mark user as online/offline in Firestore.
 */
export async function setOnlineStatus(uid, isOnline) {
  await updateDoc(doc(db, 'users', uid), {
    isOnline,
    lastSeen: serverTimestamp(),
  });
}
