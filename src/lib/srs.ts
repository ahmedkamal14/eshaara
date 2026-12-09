import type { LearnerState, SrsRecord } from "@/types";
import { dateKey, daysBetween } from "@/lib/utils";

/** 1 day, 3 days, 7 days, then wider. A wrong answer sends the word back to 1 day. */
export const SRS_INTERVALS = [1, 3, 7, 16, 35, 70, 140];

export function newSrs(now: Date = new Date()): SrsRecord {
  const due = new Date(now);
  due.setDate(due.getDate() + SRS_INTERVALS[0]);
  return { intervalDays: SRS_INTERVALS[0], dueAt: due.toISOString(), reps: 0, lapses: 0 };
}

export function reviewSrs(record: SrsRecord | undefined, correct: boolean, now: Date = new Date()): SrsRecord {
  const base = record ?? newSrs(now);
  if (!correct) {
    const due = new Date(now);
    due.setDate(due.getDate() + 1);
    return {
      ...base,
      intervalDays: 1,
      dueAt: due.toISOString(),
      lastReviewedAt: now.toISOString(),
      lapses: base.lapses + 1,
      reps: base.reps + 1,
    };
  }
  const currentIndex = SRS_INTERVALS.indexOf(base.intervalDays);
  const nextIndex = Math.min(SRS_INTERVALS.length - 1, currentIndex >= 0 ? currentIndex + 1 : 0);
  const intervalDays = SRS_INTERVALS[nextIndex];
  const due = new Date(now);
  due.setDate(due.getDate() + intervalDays);
  return {
    intervalDays,
    dueAt: due.toISOString(),
    lastReviewedAt: now.toISOString(),
    reps: base.reps + 1,
    lapses: base.lapses,
  };
}

export function isDue(record: SrsRecord, now: Date = new Date()): boolean {
  return new Date(record.dueAt).getTime() <= now.getTime();
}

export function dueWordIds(state: LearnerState, now: Date = new Date()): string[] {
  return Object.entries(state.srs)
    .filter(([, rec]) => isDue(rec, now))
    .map(([id]) => id);
}

export function nextDueDate(state: LearnerState): string | null {
  const dates = Object.values(state.srs).map((r) => r.dueAt);
  if (!dates.length) return null;
  return dates.sort()[0];
}

export function reviewLoadByDay(state: LearnerState, days = 14): Array<{ date: string; count: number }> {
  const today = new Date();
  const out: Array<{ date: string; count: number }> = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() + i);
    const key = dateKey(d);
    const count = Object.values(state.srs).filter((r) => dateKey(new Date(r.dueAt)) === key).length;
    out.push({ date: key, count });
  }
  return out;
}

export function daysUntil(iso: string): number {
  return daysBetween(dateKey(new Date()), dateKey(new Date(iso)));
}
