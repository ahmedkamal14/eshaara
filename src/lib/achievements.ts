import { achievements, lessons, levels, lessonsOfLevel } from "@/lib/data";
import type { AchievementDef, LearnerState } from "@/types";

export function metrics(state: LearnerState) {
  const lessonsCompleted = Object.values(state.lessons).filter((l) => l.status === "completed").length;
  const wordsLearned = Object.keys(state.words).length;
  const quizzesCompleted = Object.values(state.quizzes).filter((q) => q.attempts > 0).length;
  const bestScore = Object.values(state.quizzes).reduce((max, q) => Math.max(max, q.bestScore), 0);
  const levelsCompleted = levels.filter((level) => {
    const ls = lessonsOfLevel(level.id);
    return ls.length > 0 && ls.every((l) => state.lessons[l.id]?.status === "completed");
  }).length;
  return {
    lessons_completed: lessonsCompleted,
    words_learned: wordsLearned,
    quizzes_completed: quizzesCompleted,
    quiz_score: bestScore,
    level_completed: levelsCompleted,
    streak: state.streak.current,
    dictionary_searches: state.counters.searches,
    reviews_completed: state.counters.reviews,
    night_sessions: state.counters.night,
    total_lessons: lessons.length,
  };
}

export function achievementProgress(def: AchievementDef, state: LearnerState): { current: number; target: number; percent: number } {
  const m = metrics(state) as Record<string, number>;
  const current = m[def.condition.type] ?? 0;
  const target = def.condition.count;
  return { current, target, percent: Math.min(100, Math.round((current / target) * 100)) };
}

export function unlockedAchievements(state: LearnerState): AchievementDef[] {
  return achievements.filter((a) => state.achievements[a.id]);
}

export function nextAchievement(state: LearnerState): AchievementDef | undefined {
  return achievements
    .filter((a) => !state.achievements[a.id])
    .sort((a, b) => achievementProgress(b, state).percent - achievementProgress(a, state).percent)[0];
}

export function findNewAchievements(state: LearnerState): AchievementDef[] {
  return achievements.filter((a) => {
    if (state.achievements[a.id]) return false;
    const { current, target } = achievementProgress(a, state);
    return current >= target;
  });
}
