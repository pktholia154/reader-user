export const FIREBASE_DATABASE_ID =
  process.env.NEXT_PUBLIC_FIREBASE_DATABASE_ID ||
  'ai-studio-9c66fc58-2215-4488-9bbd-6c9a27a2483e';

export const firebaseConfig = {
  apiKey:
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY ||
    'AIzaSyCxSeIX08oAAQqPdtwVKgImWvD2IsRpZXI',
  authDomain:
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ||
    'mega-read.firebaseapp.com',
  projectId:
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'mega-read',
  storageBucket:
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ||
    'mega-read.firebasestorage.app',
  messagingSenderId:
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ||
    '476449571999',
  appId:
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID ||
    '1:476449571999:web:4ffaa7bc5eba411b320eaa',
};

export function getFirestoreRestBaseUrl(): string {
  return `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/${encodeURIComponent(FIREBASE_DATABASE_ID)}/documents`;
}

export function getStorageObjectUrl(storagePath: string): string {
  const cleanPath = storagePath.replace(/^\/+/, '');
  return `https://firebasestorage.googleapis.com/v0/b/${firebaseConfig.storageBucket}/o/${encodeURIComponent(cleanPath)}?alt=media`;
}
