import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { storage } from '../../firebase.config';

/**
 * Uploads an image to Firebase Storage and returns the download URL.
 * @param {string} uri - Local file URI from expo-image-picker
 * @param {string} chatId - Used to namespace storage path
 * @param {string} senderId - Used to namespace storage path
 * @param {function} onProgress - Called with 0-100 progress value
 */
export async function uploadChatImage(uri, chatId, senderId, onProgress) {
  const filename = `${Date.now()}_${senderId}.jpg`;
  const storagePath = `chats/${chatId}/images/${filename}`;
  const storageRef = ref(storage, storagePath);

  const response = await fetch(uri);
  const blob = await response.blob();

  return new Promise((resolve, reject) => {
    const uploadTask = uploadBytesResumable(storageRef, blob);

    uploadTask.on(
      'state_changed',
      (snapshot) => {
        const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
        if (onProgress) onProgress(Math.round(progress));
      },
      (error) => reject(error),
      async () => {
        const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
        resolve(downloadURL);
      }
    );
  });
}

/**
 * Uploads a user profile avatar.
 */
export async function uploadProfileAvatar(uri, uid) {
  const storagePath = `avatars/${uid}/profile.jpg`;
  const storageRef = ref(storage, storagePath);

  const response = await fetch(uri);
  const blob = await response.blob();

  await uploadBytesResumable(storageRef, blob);
  return getDownloadURL(storageRef);
}
