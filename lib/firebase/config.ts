export const FIREBASE_DATABASE_ID =
  process.env.NEXT_PUBLIC_FIREBASE_DATABASE_ID || 'graspo1';

export const firebaseConfig = {
  apiKey:
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY ||
    'AIzaSyAoG-k_5sxAatq4CF_7t3jmoKNUkQSWyBA',
  authDomain:
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ||
    'graspo-85b59.firebaseapp.com',
  projectId:
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'graspo-85b59',
  storageBucket:
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ||
    'graspo-85b59.firebasestorage.app',
  messagingSenderId:
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ||
    '531538584775',
  appId:
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID ||
    '1:531538584775:web:e1d9f31f45a86eb8b20ae2',
};

export function getFirestoreRestBaseUrl(): string {
  return `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/${encodeURIComponent(FIREBASE_DATABASE_ID)}/documents`;
}

export function getStorageObjectUrl(storagePath: string): string {
  const cleanPath = storagePath.replace(/^\/+/, '');
  return `https://firebasestorage.googleapis.com/v0/b/${firebaseConfig.storageBucket}/o/${encodeURIComponent(cleanPath)}?alt=media`;
}
