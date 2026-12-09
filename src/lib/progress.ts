import type { DayActivity, LearnerState } from "@/types";
import { addDaysKey, dateKey } from "@/lib/utils";

export const emptyDay = (): DayActivity => ({
  minutes: 0,
  lessons: 0,
  words: 0,
  quizCorrect: 0,
  quizTotal: 0,
  practice: 0,
});

export function touchActivity(state: LearnerState, patch: Partial<DayActivity>, now: Date = new Date()): LearnerState {
  const key = dateKey(now);
  const existing = state.activity[key] ?? emptyDay();
  const day: DayActivity = {
    minutes: existing.minutes + (patch.minutes ?? 0),
    lessons: existing.lessons + (patch.lessons ?? 0),
    words: existing.words + (patch.words ?? 0),
    quizCorrect: existing.quizCorrect + (patch.quizCorrect ?? 0),
    quizTotal: existing.quizTotal + (patch.quizTotal ?? 0),
    practice: existing.practice + (patch.practice ?? 0),
  };

  const last = state.streak.lastActiveDate;
  let current = state.streak.current;
  let longest = state.streak.longest;
  const isNewDay = last !== key;
  if (isNewDay) {
    current = last === addDaysKey(-1, now) ? Math.max(1, current + 1) : 1;
    longest = Math.max(longest, current);
  }

  const nightIncrement = isNewDay && now.getHours() < 4 ? 1 : 0;

  return {
    ...state,
    activity: { ...state.activity, [key]: day },
    streak: { current, longest, lastActiveDate: key },
    counters: { ...state.counters, night: state.counters.night + nightIncrement },
  };
}

export function todayActivity(state: LearnerState, now: Date = new Date()): DayActivity {
  return state.activity[dateKey(now)] ?? emptyDay();
}

export function lastNDays(state: LearnerState, n: number, now: Date = new Date()): Array<{ date: string; day: DayActivity }> {
  const out: Array<{ date: string; day: DayActivity }> = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const key = dateKey(d);
    out.push({ date: key, day: state.activity[key] ?? emptyDay() });
  }
  return out;
}

export function totalMinutes(state: LearnerState): number {
  return Object.values(state.activity).reduce((sum, d) => sum + d.minutes, 0);
}

export function totalQuiz(state: LearnerState): { correct: number; total: number } {
  return Object.values(state.activity).reduce(
    (acc, d) => ({ correct: acc.correct + d.quizCorrect, total: acc.total + d.quizTotal }),
    { correct: 0, total: 0 },
  );
}
