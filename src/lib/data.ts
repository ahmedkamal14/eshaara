import levelsJson from "@data/levels.json";
import modulesJson from "@data/modules.json";
import categoriesJson from "@data/categories.json";
import achievementsJson from "@data/achievements.json";
import challengesJson from "@data/challenges.json";
import dictionaryJson from "@data/dictionary.json";
import mediaConfigJson from "@data/media-config.json";
import level1 from "@data/lessons/level-1.json";
import level2 from "@data/lessons/level-2.json";
import level3 from "@data/lessons/level-3.json";
import level4 from "@data/lessons/level-4.json";
import level5 from "@data/lessons/level-5.json";
import level6 from "@data/lessons/level-6.json";
import type {
  AchievementDef,
  Category,
  ChallengeDef,
  DictionaryEntry,
  Lesson,
  Level,
  MediaConfig,
  Module,
} from "@/types";
import { normalizeArabic } from "@/lib/utils";

export const levels = levelsJson as unknown as Level[];
export const modules = modulesJson as unknown as Module[];
export const categories = categoriesJson as unknown as Category[];
export const achievements = achievementsJson as unknown as AchievementDef[];
export const challenges = challengesJson as unknown as ChallengeDef[];
export const dictionary = dictionaryJson as unknown as DictionaryEntry[];
export const mediaConfig = mediaConfigJson as unknown as MediaConfig;

export const lessons: Lesson[] = [
  ...(level1 as unknown as Lesson[]),
  ...(level2 as unknown as Lesson[]),
  ...(level3 as unknown as Lesson[]),
  ...(level4 as unknown as Lesson[]),
  ...(level5 as unknown as Lesson[]),
  ...(level6 as unknown as Lesson[]),
].sort((a, b) => a.levelId.localeCompare(b.levelId) || a.moduleId.localeCompare(b.moduleId) || a.order - b.order);

export const lessonById = new Map(lessons.map((l) => [l.id, l]));
export const moduleById = new Map(modules.map((m) => [m.id, m]));
export const levelById = new Map(levels.map((l) => [l.id, l]));
export const entryById = new Map(dictionary.map((e) => [e.id, e]));
export const categoryById = new Map(categories.map((c) => [c.id, c]));

export const entryByNormalizedWord = new Map<string, DictionaryEntry>();
for (const entry of dictionary) {
  entryByNormalizedWord.set(normalizeArabic(entry.word), entry);
  for (const alias of entry.aliases) entryByNormalizedWord.set(normalizeArabic(alias), entry);
}

export function findEntryByWord(word: string): DictionaryEntry | undefined {
  return entryByNormalizedWord.get(normalizeArabic(word));
}

export function lessonsOfModule(moduleId: string): Lesson[] {
  return lessons.filter((l) => l.moduleId === moduleId).sort((a, b) => a.order - b.order);
}

export function modulesOfLevel(levelId: string): Module[] {
  return modules.filter((m) => m.levelId === levelId).sort((a, b) => a.order - b.order);
}

export function lessonsOfLevel(levelId: string): Lesson[] {
  return lessons.filter((l) => l.levelId === levelId);
}

export function lessonsOfLevelInOrder(levelId: string): Lesson[] {
  return modulesOfLevel(levelId).flatMap((m) => lessonsOfModule(m.id));
}

export function nextLessonAfter(lessonId: string): Lesson | undefined {
  const current = lessonById.get(lessonId);
  const levelOrder = lessonsOfLevelInOrder(current?.levelId ?? "");
  const idx = levelOrder.findIndex((l) => l.id === lessonId);
  if (idx >= 0 && idx < levelOrder.length - 1) return levelOrder[idx + 1];
  const allIdx = lessons.findIndex((l) => l.id === lessonId);
  return allIdx >= 0 ? lessons[allIdx + 1] : undefined;
}

export function prevLessonBefore(lessonId: string): Lesson | undefined {
  const current = lessonById.get(lessonId);
  const levelOrder = lessonsOfLevelInOrder(current?.levelId ?? "");
  const idx = levelOrder.findIndex((l) => l.id === lessonId);
  if (idx > 0) return levelOrder[idx - 1];
  return undefined;
}

export function lessonIndexLabel(lesson: Lesson): string {
  const mod = moduleById.get(lesson.moduleId);
  const siblings = lessonsOfModule(lesson.moduleId);
  const idx = siblings.findIndex((l) => l.id === lesson.id) + 1;
  return `${mod?.title ?? ""} · درس ${idx} من ${siblings.length}`;
}

export function searchDictionary(query: string, category?: string): DictionaryEntry[] {
  const q = normalizeArabic(query);
  let list = dictionary;
  if (category && category !== "all") list = list.filter((e) => e.category === category);
  if (!q) return list;
  return list
    .map((entry) => {
      const word = normalizeArabic(entry.word);
      const aliases = entry.aliases.map(normalizeArabic);
      const haystack = normalizeArabic(`${entry.word} ${entry.aliases.join(" ")} ${entry.meaning} ${entry.usage}`);
      let score = 0;
      if (word === q) score = 100;
      else if (word.startsWith(q)) score = 80;
      else if (aliases.some((a) => a.startsWith(q))) score = 70;
      else if (word.includes(q)) score = 50;
      else if (haystack.includes(q)) score = 20;
      return { entry, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.entry.word.localeCompare(b.entry.word))
    .map((x) => x.entry);
}

export const TOTAL_LESSONS = lessons.length;
export const TOTAL_WORDS = dictionary.length;
