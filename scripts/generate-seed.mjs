#!/usr/bin/env node
/**
 * إشارة — مولّد ملف البذور (seed) لـ Supabase.
 * بيقرأ كل ملفات data/ ويطلع supabase/seed.sql جاهز للتنفيذ.
 * التشغيل: npm run seed:sql
 * الناتج idempotent: كل insert فيه on conflict do update، فتقدر تشغله كذا مرة.
 */
import { readFile, writeFile, readdir } from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const DATA = path.join(ROOT, "data");
const OUT = path.join(ROOT, "supabase", "seed.sql");

const read = async (p) => JSON.parse(await readFile(path.join(DATA, p), "utf8"));
const q = (v) => {
  if (v === null || v === undefined) return "null";
  if (typeof v === "number") return String(v);
  if (typeof v === "boolean") return v ? "true" : "false";
  if (typeof v === "object") return `'${JSON.stringify(v).replace(/'/g, "''")}'::jsonb`;
  return `'${String(v).replace(/'/g, "''")}'`;
};

async function main() {
  const levels = await read("levels.json");
  const modules = await read("modules.json");
  const categories = await read("categories.json");
  const dictionary = await read("dictionary.json");
  const achievements = await read("achievements.json");

  const lessonFiles = (await readdir(path.join(DATA, "lessons"))).filter((f) => f.endsWith(".json")).sort();
  const lessons = [];
  for (const f of lessonFiles) lessons.push(...(await read(path.join("lessons", f))));

  const L = [];
  L.push("-- إشارة — seed.sql (مولّد آليًا من data/ — ما تعدّلوش بإيدك)");
  L.push("-- التشغيل: supabase db reset أو الصق الملف في SQL Editor، أو npm run seed:supabase");
  L.push("begin;", "");

  L.push("-- المستويات");
  for (const l of levels)
    L.push(`insert into public.learning_levels (id, order_index, title, subtitle, description, color, icon) values (${q(l.id)}, ${q(l.order)}, ${q(l.title)}, ${q(l.subtitle)}, ${q(l.description)}, ${q(l.color)}, ${q(l.icon)}) on conflict (id) do update set order_index = excluded.order_index, title = excluded.title, subtitle = excluded.subtitle, description = excluded.description, color = excluded.color, icon = excluded.icon;`);

  L.push("\n-- الوحدات");
  for (const m of modules)
    L.push(`insert into public.modules (id, level_id, order_index, title, description) values (${q(m.id)}, ${q(m.levelId)}, ${q(m.order)}, ${q(m.title)}, ${q(m.description)}) on conflict (id) do update set level_id = excluded.level_id, order_index = excluded.order_index, title = excluded.title, description = excluded.description;`);

  L.push("\n-- أقسام القاموس");
  categories.forEach((c, i) =>
    L.push(`insert into public.categories (id, title, icon, color, order_index) values (${q(c.id)}, ${q(c.title)}, ${q(c.icon)}, ${q(c.color)}, ${i}) on conflict (id) do update set title = excluded.title, icon = excluded.icon, color = excluded.color, order_index = excluded.order_index;`),
  );

  L.push("\n-- الدروس");
  for (const l of lessons)
    L.push(`insert into public.lessons (id, level_id, module_id, order_index, title, intro, minutes, objectives, steps, vocab, face_notes, mistakes, examples, related, practice, revision) values (${q(l.id)}, ${q(l.levelId)}, ${q(l.moduleId)}, ${q(l.order)}, ${q(l.title)}, ${q(l.intro)}, ${q(l.minutes)}, ${q(l.objectives ?? [])}, ${q(l.steps ?? [])}, ${q(l.vocab ?? [])}, ${q(l.faceNotes ?? [])}, ${q(l.mistakes ?? [])}, ${q(l.examples ?? [])}, ${q(l.related ?? [])}, ${q(l.practice ?? [])}, ${q(l.revision ?? [])}) on conflict (id) do update set level_id = excluded.level_id, module_id = excluded.module_id, order_index = excluded.order_index, title = excluded.title, intro = excluded.intro, minutes = excluded.minutes, objectives = excluded.objectives, steps = excluded.steps, vocab = excluded.vocab, face_notes = excluded.face_notes, mistakes = excluded.mistakes, examples = excluded.examples, related = excluded.related, practice = excluded.practice, revision = excluded.revision;`);

  L.push("\n-- أسئلة الاختبارات");
  for (const l of lessons)
    (l.quiz ?? []).forEach((qq, i) =>
      L.push(`insert into public.quiz_questions (id, lesson_id, order_index, kind, question, options, answer_index, explanation) values (${q(qq.id)}, ${q(l.id)}, ${i}, ${q(qq.type ?? "mcq")}, ${q(qq.question)}, ${q(qq.options ?? [])}, ${q(qq.answer)}, ${q(qq.explanation)}) on conflict (id) do update set lesson_id = excluded.lesson_id, order_index = excluded.order_index, kind = excluded.kind, question = excluded.question, options = excluded.options, answer_index = excluded.answer_index, explanation = excluded.explanation;`),
    );

  L.push("\n-- القاموس");
  for (const e of dictionary)
    L.push(`insert into public.dictionary_entries (id, word, category_id, meaning, usage_example, aliases, related) values (${q(e.id)}, ${q(e.word)}, ${q(e.category)}, ${q(e.meaning)}, ${q(e.usage)}, ${q(e.aliases ?? [])}, ${q(e.related ?? [])}) on conflict (id) do update set word = excluded.word, category_id = excluded.category_id, meaning = excluded.meaning, usage_example = excluded.usage_example, aliases = excluded.aliases, related = excluded.related;`);

  L.push("\n-- الإنجازات");
  for (const a of achievements)
    L.push(`insert into public.achievements (id, title, description, icon, tier, xp, condition) values (${q(a.id)}, ${q(a.title)}, ${q(a.description)}, ${q(a.icon)}, ${q(a.tier)}, ${q(a.xp)}, ${q(a.condition)}) on conflict (id) do update set title = excluded.title, description = excluded.description, icon = excluded.icon, tier = excluded.tier, xp = excluded.xp, condition = excluded.condition;`);

  L.push("", "commit;", "");

  await writeFile(OUT, L.join("\n"), "utf8");
  console.log(
    `seed.sql جاهز: ${levels.length} مستويات، ${modules.length} وحدات، ${lessons.length} درس، ${lessons.reduce((s, l) => s + (l.quiz?.length ?? 0), 0)} سؤال، ${dictionary.length} كلمة، ${achievements.length} إنجاز.`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
