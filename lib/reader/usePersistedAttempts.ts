'use client';

import { useCallback, useSyncExternalStore } from 'react';

const EMPTY_ATTEMPTS: Record<string, number> = {};
const listeners = new Set<() => void>();
const snapshotCache = new Map<string, { raw: string | null; parsed: Record<string, number> }>();

function emitChange() {
  for (const l of listeners) l();
}

function subscribe(callback: () => void): () => void {
  listeners.add(callback);
  const onStorage = () => callback();
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', onStorage);
  }
  return () => {
    listeners.delete(callback);
    if (typeof window !== 'undefined') {
      window.removeEventListener('storage', onStorage);
    }
  };
}

function getClientSnapshot(storageKey: string): Record<string, number> {
  if (typeof window === 'undefined') return EMPTY_ATTEMPTS;
  try {
    const raw = window.localStorage.getItem(storageKey);
    const cached = snapshotCache.get(storageKey);
    if (cached && cached.raw === raw) {
      return cached.parsed;
    }
    if (!raw) {
      snapshotCache.set(storageKey, { raw: null, parsed: EMPTY_ATTEMPTS });
      return EMPTY_ATTEMPTS;
    }
    const parsed = JSON.parse(raw) as Record<string, number>;
    const valid = parsed && typeof parsed === 'object' ? parsed : EMPTY_ATTEMPTS;
    snapshotCache.set(storageKey, { raw, parsed: valid });
    return valid;
  } catch {
    return EMPTY_ATTEMPTS;
  }
}

function getServerSnapshot(): Record<string, number> {
  return EMPTY_ATTEMPTS;
}

/**
 * SSR-safe, React 19 compliant hook that persists MCQ attempts per chapter
 * in localStorage without triggering cascading setState-in-effect renders.
 */
export function usePersistedAttempts(storageKey: string) {
  const attempts = useSyncExternalStore(
    subscribe,
    () => getClientSnapshot(storageKey),
    getServerSnapshot
  );

  const writeAttempts = useCallback(
    (next: Record<string, number>) => {
      if (typeof window === 'undefined') return;
      try {
        const serialized = JSON.stringify(next);
        window.localStorage.setItem(storageKey, serialized);
        snapshotCache.set(storageKey, { raw: serialized, parsed: next });
        emitChange();
      } catch {
        // ignore quota errors
      }
    },
    [storageKey]
  );

  const selectOption = useCallback(
    (qId: string, optionIdx: number) => {
      const current = getClientSnapshot(storageKey);
      writeAttempts({ ...current, [qId]: optionIdx });
    },
    [storageKey, writeAttempts]
  );

  const retryQuestion = useCallback(
    (qId: string) => {
      const current = getClientSnapshot(storageKey);
      if (!(qId in current)) return;
      const next = { ...current };
      delete next[qId];
      writeAttempts(next);
    },
    [storageKey, writeAttempts]
  );

  const resetAll = useCallback(() => {
    writeAttempts({});
  }, [writeAttempts]);

  return { attempts, selectOption, retryQuestion, resetAll, setAll: writeAttempts };
}
