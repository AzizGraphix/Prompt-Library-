import {
  collection,
  doc,
  query,
  where,
  orderBy,
  limit,
  addDoc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  onSnapshot,
  serverTimestamp,
  arrayUnion,
  increment,
} from 'firebase/firestore';
import { db } from '../../firebase.config';

// ─── Chat Resolution ────────────────────────────────────────────────────────

/**
 * Look up a user by their Virtual Number.
 */
export async function findUserByVirtualNumber(virtualNumber) {
  const q = query(
    collection(db, 'users'),
    where('virtualNumber', '==', virtualNumber.trim().toUpperCase())
  );
  const snap = await getDocs(q);
  if (snap.empty) return null;
  const docSnap = snap.docs[0];
  return { id: docSnap.id, ...docSnap.data() };
}

/**
 * Get or create a 1:1 chat between two users.
 * chatId is deterministic: sorted UIDs joined by '_'.
 */
export async function getOrCreateChat(myUid, theirUid) {
  const chatId = [myUid, theirUid].sort().join('_');
  const chatRef = doc(db, 'chats', chatId);
  const chatSnap = await getDoc(chatRef);

  if (!chatSnap.exists()) {
    await setDoc(chatRef, {
      participants: [myUid, theirUid],
      lastMessage: null,
      lastMessageText: '',
      lastMessageTime: null,
      [`unreadCount_${myUid}`]: 0,
      [`unreadCount_${theirUid}`]: 0,
      createdAt: serverTimestamp(),
    });
  }

  return chatId;
}

// ─── Chat List ───────────────────────────────────────────────────────────────

/**
 * Subscribe to the authenticated user's chat list.
 * Calls onUpdate(chats[]) whenever the list changes.
 */
export function subscribeToChatList(myUid, onUpdate) {
  const q = query(
    collection(db, 'chats'),
    where('participants', 'array-contains', myUid),
    orderBy('lastMessageTime', 'desc')
  );

  return onSnapshot(q, (snapshot) => {
    const chats = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    onUpdate(chats);
  });
}

// ─── Messages ────────────────────────────────────────────────────────────────

/**
 * Subscribe to messages in a chat room.
 */
export function subscribeToMessages(chatId, onUpdate) {
  const q = query(
    collection(db, 'chats', chatId, 'messages'),
    orderBy('timestamp', 'asc'),
    limit(200)
  );

  return onSnapshot(q, (snapshot) => {
    const messages = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    onUpdate(messages);
  });
}

/**
 * Send a text message.
 */
export async function sendTextMessage(chatId, senderId, text) {
  const msgRef = await addDoc(collection(db, 'chats', chatId, 'messages'), {
    type: 'text',
    text: text.trim(),
    imageURL: null,
    senderId,
    timestamp: serverTimestamp(),
    status: 'sent',
  });

  await updateDoc(doc(db, 'chats', chatId), {
    lastMessage: { type: 'text', text: text.trim() },
    lastMessageText: text.trim(),
    lastMessageTime: serverTimestamp(),
    [`unreadCount_${_otherParticipant(chatId, senderId)}`]: increment(1),
  });

  // Transition status to 'delivered' immediately (optimistic)
  await updateDoc(doc(db, 'chats', chatId, 'messages', msgRef.id), {
    status: 'delivered',
  });

  return msgRef.id;
}

/**
 * Send an image message.
 */
export async function sendImageMessage(chatId, senderId, imageURL) {
  const msgRef = await addDoc(collection(db, 'chats', chatId, 'messages'), {
    type: 'image',
    text: null,
    imageURL,
    senderId,
    timestamp: serverTimestamp(),
    status: 'sent',
  });

  await updateDoc(doc(db, 'chats', chatId), {
    lastMessage: { type: 'image', text: '📷 Photo' },
    lastMessageText: '📷 Photo',
    lastMessageTime: serverTimestamp(),
    [`unreadCount_${_otherParticipant(chatId, senderId)}`]: increment(1),
  });

  await updateDoc(doc(db, 'chats', chatId, 'messages', msgRef.id), {
    status: 'delivered',
  });

  return msgRef.id;
}

/**
 * Mark all messages in a chat as 'read' for the current user.
 */
export async function markMessagesAsRead(chatId, myUid) {
  const q = query(
    collection(db, 'chats', chatId, 'messages'),
    where('status', 'in', ['sent', 'delivered']),
    where('senderId', '!=', myUid)
  );
  const snap = await getDocs(q);

  const updates = snap.docs.map((d) =>
    updateDoc(doc(db, 'chats', chatId, 'messages', d.id), { status: 'read' })
  );

  await Promise.all([
    ...updates,
    updateDoc(doc(db, 'chats', chatId), { [`unreadCount_${myUid}`]: 0 }),
  ]);
}

// ─── Typing Indicator ────────────────────────────────────────────────────────

export async function setTypingStatus(chatId, uid, isTyping) {
  await updateDoc(doc(db, 'chats', chatId), {
    [`typing_${uid}`]: isTyping,
  });
}

// ─── Private Helpers ─────────────────────────────────────────────────────────

function _otherParticipant(chatId, myUid) {
  const [a, b] = chatId.split('_');
  return a === myUid ? b : a;
}
