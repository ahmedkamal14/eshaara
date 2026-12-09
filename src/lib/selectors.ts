import { dictionary, lessons, lessonsOfLevel, levels, entryById, categoryById, categories } from "@/lib/data";
import { dueWordIds } from "@/lib/srs";
import { lastNDays, todayActivity, totalMinutes, totalQuiz } from "@/lib/progress";
import type { LearnerState, Lesson } from "@/types";
import { dateKey, pct } from "@/lib/utils";

export function completedLessons(state: LearnerState): number {
  return Object.values(state.lessons).filter((l) => l.status === "completed").length;
}

export function levelStats(state: LearnerState, levelId: string) {
  const ls = lessonsOfLevel(levelId);
  const done = ls.filter((l) => state.lessons[l.id]?.status === "completed").length;
  return { total: ls.length, done, percent: pct(done, ls.length) };
}

export function overallProgress(state: LearnerState): number {
  return pct(completedLessons(state), lessons.length);
}

export function continueLesson(state: LearnerState): Lesson {
  const inProgress = lessons.filter((l) => state.lessons[l.id]?.status === "in_progress");
  if (inProgress.length) {
    const sorted = inProgress.sort(
      (a, b) => new Date(state.lessons[b.id].openedAt).getTime() - new Date(state.lessons[a.id].openedAt).getTime(),
    );
    return sorted[0];
  }
  const next = lessons.find((l) => state.lessons[l.id]?.status !== "completed");
  return next ?? lessons[lessons.length - 1];
}

export function nextIncompleteLesson(state: LearnerState): Lesson | undefined {
  return lessons.find((l) => state.lessons[l.id]?.status !== "completed");
}

export function streakStatus(state: LearnerState): { current: number; longest: number; activeToday: boolean } {
  return {
    current: state.streak.current,
    longest: state.streak.longest,
    activeToday: state.streak.lastActiveDate === dateKey(),
  };
}

export function todayStats(state: LearnerState) {
  const day = todayActivity(state);
  return {
    ...day,
    goal: state.profile.dailyGoalMinutes,
    percent: pct(day.minutes, state.profile.dailyGoalMinutes),
  };
}

export function reviewDue(state: LearnerState): number {
  return dueWordIds(state).length;
}

export function learnedWordCount(state: LearnerState): number {
  return Object.keys(state.words).length;
}

export function xpLevel(xp: number): { level: number; intoLevel: number; needed: number; percent: number } {
  const perLevel = 200;
  const level = Math.floor(xp / perLevel) + 1;
  const intoLevel = xp % perLevel;
  return { level, intoLevel, needed: perLevel, percent: pct(intoLevel, perLevel) };
}

export function weekly(state: LearnerState) {
  return lastNDays(state, 7).map((d) => ({
    key: d.date,
    label: new Date(`${d.date}T00:00:00`).toLocaleDateString("ar-EG", { weekday: "short" }),
    minutes: d.day.minutes,
    lessons: d.day.lessons,
    practice: d.day.practice,
  }));
}

export function monthly(state: LearnerState) {
  return lastNDays(state, 30).map((d) => ({
    key: d.date,
    label: new Date(`${d.date}T00:00:00`).toLocaleDateString("ar-EG", { day: "numeric", month: "short" }),
    minutes: d.day.minutes,
  }));
}

export function accuracySeries(state: LearnerState) {
  return lastNDays(state, 14)
    .filter((d) => d.day.quizTotal > 0)
    .map((d) => ({
      key: d.date,
      label: new Date(`${d.date}T00:00:00`).toLocaleDateString("ar-EG", { day: "numeric", month: "short" }),
      accuracy: pct(d.day.quizCorrect, d.day.quizTotal),
    }));
}

export function accuracy(state: LearnerState): number {
  const t = totalQuiz(state);
  return pct(t.correct, t.total);
}

export function heatmap(state: LearnerState, weeks = 17) {
  const days = lastNDays(state, weeks * 7);
  return days.map((d) => ({ date: d.date, minutes: d.day.minutes, lessons: d.day.lessons }));
}

export function categoryStrength(state: LearnerState) {
  const rows = categories.map((cat) => {
    const entries = dictionary.filter((e) => e.category === cat.id);
    const learned = entries.filter((e) => state.words[e.id]).length;
    const correct = entries.reduce((sum, e) => sum + (state.words[e.id]?.correct ?? 0), 0);
    const wrong = entries.reduce((sum, e) => sum + (state.words[e.id]?.wrong ?? 0), 0);
    const mistakes = entries.reduce((sum, e) => sum + (state.mistakes[e.id]?.count ?? 0), 0);
    const total = correct + wrong + mistakes;
    return {
      id: cat.id,
      title: cat.title,
      learned,
      total: entries.length,
      accuracy: total ? pct(correct, total) : 0,
      attempts: total,
    };
  });
  return rows;
}

export function strongestCategory(state: LearnerState) {
  return categoryStrength(state)
    .filter((c) => c.attempts > 0)
    .sort((a, b) => b.accuracy - a.accuracy)[0];
}

export function weakestCategory(state: LearnerState) {
  return categoryStrength(state)
    .filter((c) => c.attempts > 0)
    .sort((a, b) => a.accuracy - b.accuracy)[0];
}

export function categoryOfWord(wordId: string) {
  const entry = entryById.get(wordId);
  return entry ? categoryById.get(entry.category) : undefined;
}

export function totals(state: LearnerState) {
  return {
    lessonsDone: completedLessons(state),
    lessonsTotal: lessons.length,
    words: learnedWordCount(state),
    wordsTotal: dictionary.length,
    minutes: totalMinutes(state),
    xp: state.xp,
    streak: state.streak.current,
    longest: state.streak.longest,
    accuracy: accuracy(state),
    levelsDone: levels.filter((lv) => levelStats(state, lv.id).percent === 100).length,
  };
}
