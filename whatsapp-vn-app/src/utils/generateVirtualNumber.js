import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../../firebase.config';

const CHARSET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // excludes ambiguous chars I, O, 0, 1

function generateCandidate() {
  let result = 'VN-';
  for (let i = 0; i < 6; i++) {
    result += CHARSET[Math.floor(Math.random() * CHARSET.length)];
  }
  return result;
}

/**
 * Generates a unique virtual number guaranteed not to collide with existing ones.
 * Retries up to 10 times before throwing.
 */
export async function generateUniqueVirtualNumber() {
  const usersRef = collection(db, 'users');

  for (let attempt = 0; attempt < 10; attempt++) {
    const candidate = generateCandidate();
    const q = query(usersRef, where('virtualNumber', '==', candidate));
    const snapshot = await getDocs(q);

    if (snapshot.empty) {
      return candidate;
    }
  }

  throw new Error('Failed to generate a unique virtual number after 10 attempts.');
}
