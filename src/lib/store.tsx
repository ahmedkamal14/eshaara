"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { LearnerLevel, LearnerState, Settings, Notification } from "@/types";
import { getStorage, type StateStorage } from "@/lib/storage";
import { touchActivity } from "@/lib/progress";
import { findNewAchievements } from "@/lib/achievements";
import { newSrs, reviewSrs } from "@/lib/srs";
import { findEntryByWord, lessonById } from "@/lib/data";
import { dateKey, uid } from "@/lib/utils";

const STATE_VERSION = 1;

export function createDefaultState(): LearnerState {
  return {
    version: STATE_VERSION,
    profile: { name: "", level: "beginner", dailyGoalMinutes: 10, createdAt: new Date().toISOString(), onboarded: false },
    settings: {
      fontScale: 1,
      highContrast: false,
      reducedMotion: false,
      notifyDaily: true,
      notifyReview: true,
      notifyAchievements: true,
    },
    lessons: {},
    quizzes: {},
    words: {},
    favorites: [],
    notes: {},
    srs: {},
    xp: 0,
    streak: { current: 0, longest: 0, lastActiveDate: "" },
    activity: {},
    mistakes: {},
    achievements: {},
    notifications: [],
    counters: { searches: 0, reviews: 0, night: 0, practice: 0 },
    challenge: { date: "", done: [] },
    cameraConsent: false,
    recentWords: [],
  };
}

function migrate(raw: unknown): LearnerState {
  const base = createDefaultState();
  if (!raw || typeof raw !== "object") return base;
  const incoming = raw as Partial<LearnerState>;
  return {
    ...base,
    ...incoming,
    version: STATE_VERSION,
    profile: { ...base.profile, ...(incoming.profile ?? {}) },
    settings: { ...base.settings, ...(incoming.settings ?? {}) },
    streak: { ...base.streak, ...(incoming.streak ?? {}) },
    counters: { ...base.counters, ...(incoming.counters ?? {}) },
    challenge: { ...base.challenge, ...(incoming.challenge ?? {}) },
    lessons: incoming.lessons ?? {},
    quizzes: incoming.quizzes ?? {},
    words: incoming.words ?? {},
    favorites: incoming.favorites ?? [],
    notes: incoming.notes ?? {},
    srs: incoming.srs ?? {},
    activity: incoming.activity ?? {},
    mistakes: incoming.mistakes ?? {},
    achievements: incoming.achievements ?? {},
    notifications: incoming.notifications ?? [],
    recentWords: incoming.recentWords ?? [],
  };
}

type Store = {
  state: LearnerState;
  ready: boolean;
  storageLabel: string;
  savedAt: string | null;
  actions: {
    updateProfile: (patch: Partial<LearnerState["profile"]>) => void;
    updateSettings: (patch: Partial<Settings>) => void;
    openLesson: (lessonId: string) => void;
    completeLesson: (lessonId: string, minutesSpent: number) => void;
    setPracticeDone: (lessonId: string, index: number, done: boolean) => void;
    saveNote: (key: string, text: string) => void;
    toggleFavorite: (wordId: string) => void;
    learnWord: (wordId: string, source: string) => void;
    recordQuiz: (lessonId: string, correct: number, total: number, minutes: number) => void;
    recordPractice: (wordId: string, correct: boolean) => void;
    recordSearch: () => void;
    recordReviewSession: (count: number) => void;
    markNotificationsRead: () => void;
    completeChallenge: (id: string) => void;
    setCameraConsent: (value: boolean) => void;
    reset: () => void;
    importState: (json: string) => boolean;
    exportState: () => string;
  };
};

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<LearnerState>(createDefaultState);
  const [ready, setReady] = useState(false);
  const [storageLabel, setStorageLabel] = useState("بنجهز التخزين…");
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const stateRef = useRef(state);
  const storageRef = useRef<StateStorage | null>(null);
  const queueRef = useRef<Promise<void>>(Promise.resolve());
  // لحد ما الحالة المحفوظة تتحمّل، أي commit هيستبدل بيانات المتعلم بحالة فاضية.
  // عشان كده بنمنع الكتابة قبل الجاهزية، والشاشات بتعمل re-run للـ effect بعدها.
  const hydratedRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const storage = await getStorage();
      storageRef.current = storage;
      const loaded = await storage.load();
      if (cancelled) return;
      const next = migrate(loaded);
      stateRef.current = next;
      setState(next);
      setStorageLabel(storage.describe());
      hydratedRef.current = true;
      setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const persist = useCallback((next: LearnerState) => {
    queueRef.current = queueRef.current
      .then(async () => {
        const storage = storageRef.current ?? (await getStorage());
        storageRef.current = storage;
        await storage.save(next);
        setSavedAt(new Date().toISOString());
      })
      .catch(() => {
        /* storage failure is surfaced through savedAt staying stale */
      });
  }, []);

  const commit = useCallback(
    (mutator: (s: LearnerState) => LearnerState) => {
      if (!hydratedRef.current) return;
      const draft = mutator(stateRef.current);
      const newly = findNewAchievements(draft);
      let next = draft;
      if (newly.length) {
        const achievementsMap = { ...next.achievements };
        const notifications = [...next.notifications];
        let bonus = 0;
        for (const a of newly) {
          achievementsMap[a.id] = new Date().toISOString();
          bonus += a.xp;
          notifications.unshift({
            id: uid("ntf"),
            title: `إنجاز جديد: ${a.title}`,
            body: a.description,
            kind: "achievement",
            at: new Date().toISOString(),
            read: false,
          });
        }
        next = { ...next, achievements: achievementsMap, notifications, xp: next.xp + bonus };
      }
      stateRef.current = next;
      setState(next);
      persist(next);
    },
    [persist],
  );

  // Surface review reminders once per day, after the state is loaded.
  useEffect(() => {
    if (!ready) return;
    const s = stateRef.current;
    const dueCount = Object.values(s.srs).filter((r) => new Date(r.dueAt).getTime() <= Date.now()).length;
    if (dueCount === 0 || !s.settings.notifyReview) return;
    const todayKey = `review-${dateKey()}`;
    if (s.notifications.some((n) => n.id === todayKey)) return;
    commit((cur) => ({
      ...cur,
      notifications: [
        {
          id: todayKey,
          title: "مستنيك إشارات محتاجة مراجعة",
          body: `عندك ${dueCount} إشارة جاهزة للمراجعة النهارده.`,
          kind: "review" as const,
          at: new Date().toISOString(),
          read: false,
        },
        ...cur.notifications,
      ].slice(0, 40),
    }));
  }, [ready, commit]);

  const actions = useMemo<Store["actions"]>(
    () => ({
      updateProfile: (patch) =>
        commit((s) => ({ ...s, profile: { ...s.profile, ...patch } })),

      updateSettings: (patch) => commit((s) => ({ ...s, settings: { ...s.settings, ...patch } })),

      openLesson: (lessonId) =>
        commit((s) => {
          const existing = s.lessons[lessonId];
          return {
            ...s,
            lessons: {
              ...s.lessons,
              [lessonId]: {
                status: existing?.status ?? "in_progress",
                openedAt: new Date().toISOString(),
                completedAt: existing?.completedAt,
                practiceDone: existing?.practiceDone ?? [],
              },
            },
          };
        }),

      completeLesson: (lessonId, minutesSpent) =>
        commit((s) => {
          const existing = s.lessons[lessonId];
          if (existing?.status === "completed") return s;
          const minutes = Math.max(1, Math.round(minutesSpent));
          let next: LearnerState = {
            ...s,
            lessons: {
              ...s.lessons,
              [lessonId]: {
                status: "completed",
                openedAt: existing?.openedAt ?? new Date().toISOString(),
                completedAt: new Date().toISOString(),
                practiceDone: existing?.practiceDone ?? [],
              },
            },
            xp: s.xp + 20,
          };
          next = touchActivity(next, { lessons: 1, minutes });
          const lesson = lessonById.get(lessonId);
          let addedWords = 0;
          if (lesson) {
            const words = { ...next.words };
            const srs = { ...next.srs };
            for (const v of lesson.vocab) {
              const entry = findEntryByWord(v.word);
              const key = entry?.id ?? `word:${v.word}`;
              if (!words[key]) {
                words[key] = { learnedAt: new Date().toISOString(), source: `lesson:${lessonId}`, correct: 0, wrong: 0 };
                srs[key] = newSrs();
                addedWords += 1;
              }
            }
            next = { ...next, words, srs };
          }
          if (addedWords) next = touchActivity(next, { words: addedWords });
          return next;
        }),

      setPracticeDone: (lessonId, index, done) =>
        commit((s) => {
          const existing = s.lessons[lessonId] ?? {
            status: "in_progress" as const,
            openedAt: new Date().toISOString(),
            practiceDone: [],
          };
          const set = new Set(existing.practiceDone);
          if (done) set.add(index);
          else set.delete(index);
          return { ...s, lessons: { ...s.lessons, [lessonId]: { ...existing, practiceDone: Array.from(set).sort() } } };
        }),

      saveNote: (key, text) => commit((s) => ({ ...s, notes: { ...s.notes, [key]: text } })),

      toggleFavorite: (wordId) =>
        commit((s) => ({
          ...s,
          favorites: s.favorites.includes(wordId) ? s.favorites.filter((f) => f !== wordId) : [wordId, ...s.favorites],
        })),

      learnWord: (wordId, source) =>
        commit((s) => {
          if (s.words[wordId]) {
            return {
              ...s,
              recentWords: [wordId, ...s.recentWords.filter((w) => w !== wordId)].slice(0, 12),
            };
          }
          let next: LearnerState = {
            ...s,
            words: { ...s.words, [wordId]: { learnedAt: new Date().toISOString(), source, correct: 0, wrong: 0 } },
            srs: { ...s.srs, [wordId]: newSrs() },
            xp: s.xp + 5,
            recentWords: [wordId, ...s.recentWords.filter((w) => w !== wordId)].slice(0, 12),
          };
          next = touchActivity(next, { words: 1, minutes: 1 });
          return next;
        }),

      recordQuiz: (lessonId, correct, total, minutes) =>
        commit((s) => {
          const existing = s.quizzes[lessonId];
          const score = total ? Math.round((correct / total) * 100) : 0;
          let next: LearnerState = {
            ...s,
            quizzes: {
              ...s.quizzes,
              [lessonId]: {
                attempts: (existing?.attempts ?? 0) + 1,
                bestScore: Math.max(existing?.bestScore ?? 0, score),
                lastScore: score,
                lastTotal: total,
                lastAt: new Date().toISOString(),
              },
            },
            xp: s.xp + correct * 5,
          };
          next = touchActivity(next, { quizCorrect: correct, quizTotal: total, minutes });
          return next;
        }),

      recordPractice: (wordId, correct) =>
        commit((s) => {
          const existing = s.words[wordId] ?? {
            learnedAt: new Date().toISOString(),
            source: "practice",
            correct: 0,
            wrong: 0,
          };
          const words = {
            ...s.words,
            [wordId]: { ...existing, correct: existing.correct + (correct ? 1 : 0), wrong: existing.wrong + (correct ? 0 : 1) },
          };
          const mistakes = { ...s.mistakes };
          if (!correct) {
            mistakes[wordId] = { count: (mistakes[wordId]?.count ?? 0) + 1, lastAt: new Date().toISOString() };
          } else if (mistakes[wordId]) {
            const left = mistakes[wordId].count - 1;
            if (left <= 0) delete mistakes[wordId];
            else mistakes[wordId] = { ...mistakes[wordId], count: left };
          }
          let next: LearnerState = {
            ...s,
            words,
            mistakes,
            srs: { ...s.srs, [wordId]: reviewSrs(s.srs[wordId], correct) },
            xp: s.xp + (correct ? 3 : 1),
          };
          next = touchActivity(next, { practice: 1, quizCorrect: correct ? 1 : 0, quizTotal: 1, minutes: 1 });
          return next;
        }),

      recordSearch: () =>
        commit((s) => {
          const next = touchActivity(s, { minutes: 1 });
          return { ...next, counters: { ...next.counters, searches: next.counters.searches + 1 } };
        }),

      recordReviewSession: (count) =>
        commit((s) => {
          const next = touchActivity(s, { minutes: Math.max(1, Math.round(count / 2)), practice: count });
          return { ...next, counters: { ...next.counters, reviews: next.counters.reviews + 1 }, xp: next.xp + count * 2 };
        }),

      markNotificationsRead: () =>
        commit((s) => ({ ...s, notifications: s.notifications.map((n) => ({ ...n, read: true })) })),

      completeChallenge: (id) =>
        commit((s) => {
          const todayKey = dateKey();
          const done = s.challenge.date === todayKey ? s.challenge.done : [];
          if (done.includes(id)) return s;
          const next = touchActivity(s, { minutes: 2 });
          return { ...next, challenge: { date: todayKey, done: [...done, id] }, xp: next.xp + 10 };
        }),

      setCameraConsent: (value) => commit((s) => ({ ...s, cameraConsent: value })),

      reset: () => {
        const fresh = createDefaultState();
        stateRef.current = fresh;
        setState(fresh);
        void (async () => {
          const storage = storageRef.current ?? (await getStorage());
          await storage.clear();
          await storage.save(fresh);
        })();
      },

      importState: (json) => {
        try {
          const parsed = JSON.parse(json);
          const next = migrate(parsed);
          stateRef.current = next;
          setState(next);
          persist(next);
          return true;
        } catch {
          return false;
        }
      },

      exportState: () => JSON.stringify(stateRef.current, null, 2),
    }),
    [commit, persist],
  );

  const value = useMemo<Store>(() => ({ state, ready, storageLabel, savedAt, actions }), [state, ready, storageLabel, savedAt, actions]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}

export function useNotifications(): Notification[] {
  return useStore().state.notifications;
}
