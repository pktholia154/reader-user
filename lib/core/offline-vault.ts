'use client';

import type { PublicBookDto, PublicChapterDto, CanonicalChapterPayload } from '../contract/types';
import { generateUuidV7 } from './gamification';

const DB_NAME = 'megaread_offline_v1';
const DB_VERSION = 1;
const PACKS_STORE = 'book_packs';
const QUEUE_STORE = 'sync_queue';

export interface OfflineBookPack {
  bookId: string;
  bookSlug: string;
  title: string;
  author: string;
  language: string;
  categorySlug: string;
  manifestVersion: number;
  downloadedAt: string;
  sizeBytes: number;
  chapters: Array<{
    meta: PublicChapterDto;
    payload?: CanonicalChapterPayload;
  }>;
}

export interface OfflineSyncMutation {
  idempotencyKey: string; // UUIDv7
  schemaVersion: number;
  type: 'progress' | 'bookmark' | 'annotation' | 'attempt';
  payload: Record<string, unknown>;
  createdAt: string;
  status: 'pending' | 'synced';
}

function openVaultDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(PACKS_STORE)) {
        db.createObjectStore(PACKS_STORE, { keyPath: 'bookId' });
      }
      if (!db.objectStoreNames.contains(QUEUE_STORE)) {
        db.createObjectStore(QUEUE_STORE, { keyPath: 'idempotencyKey' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveOfflineBookPack(
  book: PublicBookDto,
  chapters: PublicChapterDto[]
): Promise<OfflineBookPack> {
  const pack: OfflineBookPack = {
    bookId: book.id,
    bookSlug: book.slug,
    title: book.title,
    author: book.author,
    language: book.language,
    categorySlug: book.categorySlug,
    manifestVersion: book.manifestVersion,
    downloadedAt: new Date().toISOString(),
    sizeBytes: new TextEncoder().encode(JSON.stringify({ book, chapters })).length + chapters.length * 14500,
    chapters: chapters.map((meta) => ({ meta })),
  };

  try {
    if (navigator.storage && typeof navigator.storage.persist === 'function') {
      await navigator.storage.persist();
    }
    const db = await openVaultDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(PACKS_STORE, 'readwrite');
      tx.objectStore(PACKS_STORE).put(pack);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Fallback to localStorage if IndexedDB blocked in private mode
    try {
      const prev = JSON.parse(localStorage.getItem('mr:offline_packs') || '[]') as OfflineBookPack[];
      const next = [...prev.filter((p) => p.bookId !== pack.bookId), pack];
      localStorage.setItem('mr:offline_packs', JSON.stringify(next));
    } catch {
      // ignore quota error
    }
  }
  return pack;
}

export async function listOfflineBookPacks(): Promise<OfflineBookPack[]> {
  try {
    const db = await openVaultDb();
    return await new Promise<OfflineBookPack[]>((resolve, reject) => {
      const tx = db.transaction(PACKS_STORE, 'readonly');
      const req = tx.objectStore(PACKS_STORE).getAll();
      req.onsuccess = () => resolve((req.result as OfflineBookPack[]) || []);
      req.onerror = () => reject(req.error);
    });
  } catch {
    try {
      return JSON.parse(localStorage.getItem('mr:offline_packs') || '[]') as OfflineBookPack[];
    } catch {
      return [];
    }
  }
}

export async function deleteOfflineBookPack(bookId: string): Promise<void> {
  try {
    const db = await openVaultDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(PACKS_STORE, 'readwrite');
      tx.objectStore(PACKS_STORE).delete(bookId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    try {
      const prev = JSON.parse(localStorage.getItem('mr:offline_packs') || '[]') as OfflineBookPack[];
      localStorage.setItem(
        'mr:offline_packs',
        JSON.stringify(prev.filter((p) => p.bookId !== bookId))
      );
    } catch {
      // ignore
    }
  }
}

export async function enqueueSyncMutation(
  type: OfflineSyncMutation['type'],
  payload: Record<string, unknown>
): Promise<OfflineSyncMutation> {
  const item: OfflineSyncMutation = {
    idempotencyKey: generateUuidV7(),
    schemaVersion: 2,
    type,
    payload,
    createdAt: new Date().toISOString(),
    status: 'pending',
  };
  try {
    const db = await openVaultDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(QUEUE_STORE, 'readwrite');
      tx.objectStore(QUEUE_STORE).put(item);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // non-fatal
  }
  return item;
}

export async function listSyncQueue(): Promise<OfflineSyncMutation[]> {
  try {
    const db = await openVaultDb();
    return await new Promise<OfflineSyncMutation[]>((resolve, reject) => {
      const tx = db.transaction(QUEUE_STORE, 'readonly');
      const req = tx.objectStore(QUEUE_STORE).getAll();
      req.onsuccess = () => resolve((req.result as OfflineSyncMutation[]) || []);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function getStorageQuotaEstimate(): Promise<{ usageBytes: number; quotaBytes: number }> {
  if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
    try {
      const est = await navigator.storage.estimate();
      return {
        usageBytes: est.usage || 0,
        quotaBytes: est.quota || 50 * 1024 * 1024,
      };
    } catch {
      // fall through
    }
  }
  return { usageBytes: 0, quotaBytes: 50 * 1024 * 1024 };
}
