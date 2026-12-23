'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
  collection,
  getDocs,
  limit,
  query,
  deleteDoc,
} from 'firebase/firestore';
import type {
  ChapterProgressState,
  FontChoice,
  MistakeBankItem,
  ReaderAnnotation,
  ReaderBookmark,
  ReaderProfileState,
  ThemeMode,
} from '@/lib/contract/types';
import {
  getFirebaseAuth,
  getFirebaseDb,
  signInWithGoogle,
  signOutReader,
  testConnection,
} from '@/lib/firebase/client';
import { handleFirestoreError, OperationType } from '@/lib/firebase/errors';
import { calculateLevelAndRank, sm2NextSchedule } from '@/lib/core/gamification';
import { enqueueSyncMutation } from '@/lib/core/offline-vault';

const STORAGE_KEY = 'mr:reader_profile_v2';
const LEGACY_STORAGE_KEY = 'mr:reader_profile_v1';

const DEFAULT_PROFILE: ReaderProfileState = {
  displayName: 'Guest Reader',
  alias: 'Reader',
  locale: 'en',
  themePref: 'light',
  fontPref: 'sans',
  fontScale: 17,
  measureCh: 68,
  dailyGoalMins: 20,
  xp: 0,
  streakCurrent: 0,
  streakLongest: 0,
  streakLastDate: '',
  freezeTokens: 0,
  optInLeaderboard: false,
  plan: 'free',
  chaptersCompleted: {},
  bookmarks: [],
  annotations: [],
  mistakeBank: [],
  studyDays: {},
  mistakesClearedTotal: 0,
  languagesRead: [],
};

interface ReaderContextValue {
  user: User | null;
  authReady: boolean;
  profile: ReaderProfileState;
  levelProgress: ReturnType<typeof calculateLevelAndRank>;
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  setFontPref: (font: FontChoice) => void;
  setFontScale: (scale: number) => void;
  setMeasureCh: (measure: number) => void;
  updatePreferences: (patch: Partial<Pick<ReaderProfileState, 'displayName' | 'alias' | 'dailyGoalMins' | 'optInLeaderboard' | 'locale'>>) => Promise<void>;
  toggleBookmark: (item: Omit<ReaderBookmark, 'id' | 'createdAt'>) => Promise<boolean>;
  isBookmarked: (bookSlug: string, chapterSlug?: string) => boolean;
  addAnnotation: (item: Omit<ReaderAnnotation, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  deleteAnnotation: (id: string) => Promise<void>;
  recordChapterComplete: (params: {
    bookId: string;
    bookSlug: string;
    paddedNum: string;
    chapterSlug: string;
    language: string;
    readSeconds: number;
  }) => Promise<number>;
  recordQuizResult: (params: {
    bookId: string;
    bookSlug: string;
    bookTitle: string;
    paddedNum: string;
    chapterSlug: string;
    chapterTitle: string;
    accuracyPct: number;
    xpAwarded: number;
    missedItems: Array<{
      questionId: string;
      prompt: string;
      options: string[];
      correctIndex: number;
      explanation: string;
      topic: string;
      diff: 'easy' | 'medium' | 'hard';
    }>;
  }) => Promise<void>;
  reviewMistakeCard: (id: string, quality: number) => Promise<number>;
  signInGoogle: () => Promise<void>;
  logOut: () => Promise<void>;
  resetLocalAccount: () => Promise<void>;
}

const ReaderContext = createContext<ReaderContextValue | null>(null);

function applyThemeToDocument(mode: ThemeMode) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.setAttribute('data-mr-theme', mode);
  if (mode === 'dark') {
    root.classList.add('dark');
    root.style.colorScheme = 'dark';
  } else {
    root.classList.remove('dark');
    root.style.colorScheme = 'light';
  }
  const metaColor = document.querySelector('meta[name="theme-color"]');
  const bgMap: Record<ThemeMode, string> = {
    light: '#FFFFFF',
    sepia: '#F6F0E4',
    dark: '#0B1120',
  };
  if (metaColor) {
    metaColor.setAttribute('content', bgMap[mode]);
  }
  try {
    localStorage.setItem('mr:theme', mode);
  } catch {
    // ignore storage errors
  }

  // Broadcast theme tokens to any sandboxed HTML5 simulation iframes
  const styles = getComputedStyle(root);
  const tokens = {
    bg: styles.getPropertyValue('--mr-bg').trim(),
    surface: styles.getPropertyValue('--mr-surface').trim(),
    surface2: styles.getPropertyValue('--mr-surface-2').trim(),
    border: styles.getPropertyValue('--mr-border').trim(),
    fg: styles.getPropertyValue('--mr-fg').trim(),
    muted: styles.getPropertyValue('--mr-muted').trim(),
    accent: styles.getPropertyValue('--mr-accent').trim(),
    accent2: styles.getPropertyValue('--mr-accent-2').trim(),
  };
  window.dispatchEvent(new CustomEvent('mr:themechange', { detail: { theme: mode, tokens } }));
}

export function ReaderProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<ReaderProfileState>(DEFAULT_PROFILE);

  // Hydrate local profile and theme on mount
  useEffect(() => {
    try {
      // Purge legacy pre-live demo profile if present
      localStorage.removeItem(LEGACY_STORAGE_KEY);
      const savedTheme = localStorage.getItem('mr:theme') as ThemeMode | null;
      const savedRaw = localStorage.getItem(STORAGE_KEY);
      if (savedRaw) {
        const parsed = JSON.parse(savedRaw) as Partial<ReaderProfileState>;
        const merged: ReaderProfileState = {
          ...DEFAULT_PROFILE,
          ...parsed,
          themePref: savedTheme || parsed.themePref || 'light',
        };
        applyThemeToDocument(merged.themePref);
        queueMicrotask(() => setProfile(merged));
      } else if (savedTheme && ['light', 'sepia', 'dark'].includes(savedTheme)) {
        applyThemeToDocument(savedTheme);
        queueMicrotask(() => setProfile((p) => ({ ...p, themePref: savedTheme })));
      } else {
        const prefersDark =
          typeof window !== 'undefined' &&
          window.matchMedia('(prefers-color-scheme: dark)').matches;
        const initial: ThemeMode = prefersDark ? 'dark' : 'light';
        applyThemeToDocument(initial);
        queueMicrotask(() => setProfile((p) => ({ ...p, themePref: initial })));
      }
    } catch {
      // keep defaults
    }
  }, []);

  // Persist profile locally on state change
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // ignore quota error
    }
  }, [profile]);

  // Subscribe to Firebase Auth & test connection against mega-read database
  useEffect(() => {
    if (typeof window === 'undefined') return;
    void testConnection();
    const auth = getFirebaseAuth();
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) return;

      // Sync user doc + bookmarks from existing mega-read Firestore database
      try {
        const db = getFirebaseDb();
        const userRef = doc(db, 'users', nextUser.uid);
        const snap = await getDoc(userRef);
        if (snap.exists()) {
          const data = snap.data();
          setProfile((prev) => ({
            ...prev,
            uid: nextUser.uid,
            email: nextUser.email || prev.email,
            displayName: String(data.displayName || nextUser.displayName || prev.displayName),
            alias: String(data.alias || prev.alias),
            xp: typeof data.xp === 'number' ? Math.max(prev.xp, data.xp) : prev.xp,
            streakCurrent:
              typeof data.streakCurrent === 'number' ? data.streakCurrent : prev.streakCurrent,
            dailyGoalMins:
              typeof data.dailyGoalMins === 'number' ? data.dailyGoalMins : prev.dailyGoalMins,
            optInLeaderboard:
              typeof data.optInLeaderboard === 'boolean'
                ? data.optInLeaderboard
                : prev.optInLeaderboard,
          }));
        } else {
          await setDoc(
            userRef,
            {
              displayName: (nextUser.displayName || 'Scholar').slice(0, 80),
              alias: (nextUser.displayName || 'Scholar').replace(/\s+/g, '_').slice(0, 32),
              locale: profile.locale,
              themePref: profile.themePref,
              dailyGoalMins: profile.dailyGoalMins,
              xp: profile.xp,
              streakCurrent: profile.streakCurrent,
              streakLongest: profile.streakLongest,
              freezeTokens: profile.freezeTokens,
              optInLeaderboard: profile.optInLeaderboard,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          );
        }

        // Load user subcollections (bounded with limit(50))
        const [bmSnap, annSnap, mbSnap] = await Promise.all([
          getDocs(query(collection(db, 'users', nextUser.uid, 'bookmarks'), limit(50))),
          getDocs(query(collection(db, 'users', nextUser.uid, 'annotations'), limit(50))),
          getDocs(query(collection(db, 'users', nextUser.uid, 'mistakeBank'), limit(50))),
        ]);
        const remoteBms = bmSnap.docs.map((d) => ({
          ...(d.data() as Omit<ReaderBookmark, 'id'>),
          id: d.id,
        }));
        const remoteAnns = annSnap.docs.map((d) => ({
          ...(d.data() as Omit<ReaderAnnotation, 'id'>),
          id: d.id,
        }));
        const remoteMistakes = mbSnap.docs.map((d) => ({
          ...(d.data() as Omit<MistakeBankItem, 'id'>),
          id: d.id,
        }));
        setProfile((prev) => ({
          ...prev,
          bookmarks: remoteBms.length > 0 ? remoteBms : prev.bookmarks,
          annotations: remoteAnns.length > 0 ? remoteAnns : prev.annotations,
          mistakeBank: remoteMistakes.length > 0 ? remoteMistakes : prev.mistakeBank,
        }));
      } catch (error) {
        // Keep app usable even if user rules on existing mega-read DB restrict writes
        console.warn('Firestore user profile sync note:', error instanceof Error ? error.message : String(error));
      }
    });
    return () => unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setTheme = useCallback((theme: ThemeMode) => {
    setProfile((prev) => ({ ...prev, themePref: theme }));
    applyThemeToDocument(theme);
  }, []);

  const setFontPref = useCallback((fontPref: FontChoice) => {
    setProfile((prev) => ({ ...prev, fontPref }));
  }, []);

  const setFontScale = useCallback((scale: number) => {
    const clamped = Math.max(15, Math.min(22, scale));
    setProfile((prev) => ({ ...prev, fontScale: clamped }));
  }, []);

  const setMeasureCh = useCallback((measure: number) => {
    const clamped = Math.max(56, Math.min(74, measure));
    setProfile((prev) => ({ ...prev, measureCh: clamped }));
  }, []);

  const updatePreferences = useCallback(
    async (
      patch: Partial<
        Pick<
          ReaderProfileState,
          'displayName' | 'alias' | 'dailyGoalMins' | 'optInLeaderboard' | 'locale'
        >
      >
    ) => {
      setProfile((prev) => ({ ...prev, ...patch }));
      if (user) {
        try {
          const db = getFirebaseDb();
          await setDoc(
            doc(db, 'users', user.uid),
            { ...patch, updatedAt: serverTimestamp() },
            { merge: true }
          );
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`, getFirebaseAuth());
        }
      }
    },
    [user]
  );

  const isBookmarked = useCallback(
    (bookSlug: string, chapterSlug?: string) => {
      return profile.bookmarks.some(
        (b) =>
          b.bookSlug === bookSlug &&
          (chapterSlug ? b.chapterSlug === chapterSlug : b.type === 'book')
      );
    },
    [profile.bookmarks]
  );

  const toggleBookmark = useCallback(
    async (item: Omit<ReaderBookmark, 'id' | 'createdAt'>): Promise<boolean> => {
      const existing = profile.bookmarks.find(
        (b) =>
          b.bookSlug === item.bookSlug &&
          (item.chapterSlug ? b.chapterSlug === item.chapterSlug : b.type === 'book')
      );

      if (existing) {
        setProfile((prev) => ({
          ...prev,
          bookmarks: prev.bookmarks.filter((b) => b.id !== existing.id),
        }));
        if (user) {
          try {
            await deleteDoc(doc(getFirebaseDb(), 'users', user.uid, 'bookmarks', existing.id));
          } catch {
            // graceful local fallback
          }
        }
        return false;
      }

      const nextBm: ReaderBookmark = {
        ...item,
        id: `bm_${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      setProfile((prev) => ({
        ...prev,
        bookmarks: [nextBm, ...prev.bookmarks],
      }));
      void enqueueSyncMutation('bookmark', { action: 'add', bookmark: nextBm });
      if (user) {
        try {
          await setDoc(
            doc(getFirebaseDb(), 'users', user.uid, 'bookmarks', nextBm.id),
            nextBm
          );
        } catch {
          // graceful local fallback
        }
      }
      return true;
    },
    [profile.bookmarks, user]
  );

  const addAnnotation = useCallback(
    async (item: Omit<ReaderAnnotation, 'id' | 'createdAt' | 'updatedAt'>) => {
      const now = new Date().toISOString();
      const nextAnn: ReaderAnnotation = {
        ...item,
        quoteText: item.quoteText.slice(0, 600),
        noteMarkdown: item.noteMarkdown.slice(0, 4000),
        id: `ann_${Date.now()}`,
        createdAt: now,
        updatedAt: now,
      };
      setProfile((prev) => ({
        ...prev,
        annotations: [nextAnn, ...prev.annotations],
      }));
      void enqueueSyncMutation('annotation', { annotation: nextAnn });
      if (user) {
        try {
          await setDoc(
            doc(getFirebaseDb(), 'users', user.uid, 'annotations', nextAnn.id),
            nextAnn
          );
        } catch {
          // graceful fallback
        }
      }
    },
    [user]
  );

  const deleteAnnotation = useCallback(
    async (id: string) => {
      setProfile((prev) => ({
        ...prev,
        annotations: prev.annotations.filter((a) => a.id !== id),
      }));
      if (user) {
        try {
          await deleteDoc(doc(getFirebaseDb(), 'users', user.uid, 'annotations', id));
        } catch {
          // ignore
        }
      }
    },
    [user]
  );

  const recordChapterComplete = useCallback(
    async (params: {
      bookId: string;
      bookSlug: string;
      paddedNum: string;
      chapterSlug: string;
      language: string;
      readSeconds: number;
    }): Promise<number> => {
      const key = `${params.bookId}_${params.paddedNum}`;
      const alreadyDone = Boolean(profile.chaptersCompleted[key]?.section1Completed);
      const earnedXp = alreadyDone ? 10 : 50;
      const today = new Date().toISOString().slice(0, 10);

      setProfile((prev) => {
        const existing = prev.chaptersCompleted[key];
        const nextLangs = prev.languagesRead.includes(params.language)
          ? prev.languagesRead
          : [...prev.languagesRead, params.language];
        return {
          ...prev,
          xp: prev.xp + earnedXp,
          streakLastDate: today,
          languagesRead: nextLangs,
          studyDays: {
            ...prev.studyDays,
            [today]: (prev.studyDays[today] || 0) + Math.max(5, Math.round(params.readSeconds / 60)),
          },
          chaptersCompleted: {
            ...prev.chaptersCompleted,
            [key]: {
              key,
              bookId: params.bookId,
              bookSlug: params.bookSlug,
              paddedNum: params.paddedNum,
              chapterSlug: params.chapterSlug,
              section1Completed: true,
              bestScore: existing?.bestScore || 0,
              attemptsCount: existing?.attemptsCount || 0,
              readSeconds: Math.max(existing?.readSeconds || 0, params.readSeconds),
              lastScrollPct: 100,
              completedAt: existing?.completedAt || new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
          },
        };
      });

      void enqueueSyncMutation('progress', params);
      return earnedXp;
    },
    [profile.chaptersCompleted]
  );

  const recordQuizResult = useCallback(
    async (params: {
      bookId: string;
      bookSlug: string;
      bookTitle: string;
      paddedNum: string;
      chapterSlug: string;
      chapterTitle: string;
      accuracyPct: number;
      xpAwarded: number;
      missedItems: Array<{
        questionId: string;
        prompt: string;
        options: string[];
        correctIndex: number;
        explanation: string;
        topic: string;
        diff: 'easy' | 'medium' | 'hard';
      }>;
    }) => {
      const key = `${params.bookId}_${params.paddedNum}`;
      const today = new Date().toISOString().slice(0, 10);

      setProfile((prev) => {
        const existing = prev.chaptersCompleted[key];
        const nextMistakes = [...prev.mistakeBank];

        for (const m of params.missedItems) {
          const mId = `${params.bookId}_${params.paddedNum}_${m.questionId}`;
          const idx = nextMistakes.findIndex((x) => x.id === mId);
          if (idx >= 0) {
            nextMistakes[idx] = {
              ...nextMistakes[idx],
              wrongCount: nextMistakes[idx].wrongCount + 1,
              consecutiveCorrect: 0,
              intervalDays: 1,
              nextReviewAt: new Date().toISOString(),
            };
          } else {
            nextMistakes.unshift({
              id: mId,
              bookId: params.bookId,
              bookSlug: params.bookSlug,
              bookTitle: params.bookTitle,
              paddedNum: params.paddedNum,
              chapterSlug: params.chapterSlug,
              chapterTitle: params.chapterTitle,
              questionId: m.questionId,
              prompt: m.prompt,
              options: m.options,
              correctIndex: m.correctIndex,
              explanation: m.explanation,
              topic: m.topic,
              diff: m.diff,
              wrongCount: 1,
              consecutiveCorrect: 0,
              nextReviewAt: new Date().toISOString(),
              easeFactor: 2.5,
              intervalDays: 1,
            });
          }
        }

        return {
          ...prev,
          xp: prev.xp + params.xpAwarded,
          streakLastDate: today,
          studyDays: {
            ...prev.studyDays,
            [today]: (prev.studyDays[today] || 0) + 12,
          },
          mistakeBank: nextMistakes,
          chaptersCompleted: {
            ...prev.chaptersCompleted,
            [key]: {
              key,
              bookId: params.bookId,
              bookSlug: params.bookSlug,
              paddedNum: params.paddedNum,
              chapterSlug: params.chapterSlug,
              section1Completed: existing?.section1Completed || true,
              bestScore: Math.max(existing?.bestScore || 0, params.accuracyPct),
              attemptsCount: (existing?.attemptsCount || 0) + 1,
              readSeconds: existing?.readSeconds || 300,
              lastScrollPct: 100,
              completedAt: existing?.completedAt || new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
          },
        };
      });

      void enqueueSyncMutation('attempt', {
        bookId: params.bookId,
        paddedNum: params.paddedNum,
        accuracyPct: params.accuracyPct,
      });
    },
    []
  );

  const reviewMistakeCard = useCallback(
    async (id: string, quality: number): Promise<number> => {
      let gained = 0;
      setProfile((prev) => {
        const card = prev.mistakeBank.find((m) => m.id === id);
        if (!card) return prev;
        const nextSched = sm2NextSchedule(card, quality);
        gained = nextSched.clearedXp;
        const updatedBank = prev.mistakeBank.map((m) =>
          m.id === id
            ? {
                ...m,
                easeFactor: nextSched.easeFactor,
                intervalDays: nextSched.intervalDays,
                consecutiveCorrect: nextSched.consecutiveCorrect,
                nextReviewAt: nextSched.nextReviewAt,
              }
            : m
        );
        return {
          ...prev,
          xp: prev.xp + gained,
          mistakesClearedTotal: prev.mistakesClearedTotal + (gained > 0 ? 1 : 0),
          mistakeBank: updatedBank,
        };
      });
      return gained;
    },
    []
  );

  const signInGoogle = useCallback(async () => {
    await signInWithGoogle();
  }, []);

  const logOut = useCallback(async () => {
    await signOutReader();
  }, []);

  const resetLocalAccount = useCallback(async () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    if (user) {
      await signOutReader();
    }
    setProfile(DEFAULT_PROFILE);
  }, [user]);

  const levelProgress = useMemo(() => calculateLevelAndRank(profile.xp), [profile.xp]);

  const value = useMemo<ReaderContextValue>(
    () => ({
      user,
      authReady,
      profile,
      levelProgress,
      theme: profile.themePref,
      setTheme,
      setFontPref,
      setFontScale,
      setMeasureCh,
      updatePreferences,
      toggleBookmark,
      isBookmarked,
      addAnnotation,
      deleteAnnotation,
      recordChapterComplete,
      recordQuizResult,
      reviewMistakeCard,
      signInGoogle,
      logOut,
      resetLocalAccount,
    }),
    [
      user,
      authReady,
      profile,
      levelProgress,
      setTheme,
      setFontPref,
      setFontScale,
      setMeasureCh,
      updatePreferences,
      toggleBookmark,
      isBookmarked,
      addAnnotation,
      deleteAnnotation,
      recordChapterComplete,
      recordQuizResult,
      reviewMistakeCard,
      signInGoogle,
      logOut,
      resetLocalAccount,
    ]
  );

  return <ReaderContext.Provider value={value}>{children}</ReaderContext.Provider>;
}

export function useReader() {
  const ctx = useContext(ReaderContext);
  if (!ctx) {
    throw new Error('useReader must be used within ReaderProvider');
  }
  return ctx;
}
