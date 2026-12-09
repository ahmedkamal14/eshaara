#!/usr/bin/env node
/**
 * إشارة — بذر المحتوى التعليمي في Supabase مباشرة (بدون SQL).
 * التشغيل:
 *   NEXT_PUBLIC_SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/seed-supabase.mjs
 * أو: node --env-file=.env.local scripts/seed-supabase.mjs
 *
 * المفتاح المستخدم هنا service_role وبيتخطى RLS، فمتشغّلوش في المتصفح أبدًا.
 * السكربت idempotent: upsert على نفس المعرّفات، فتشغيله تاني بيحدّث مش بيكرر.
 */
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!URL || !KEY) {
  console.error("لازم تحدد NEXT_PUBLIC_SUPABASE_URL و SUPABASE_SERVICE_ROLE_KEY.");
  process.exit(1);
}

const DATA = path.join(process.cwd(), "data");
const read = async (p) => JSON.parse(await readFile(path.join(DATA, p), "utf8"));

async function upsert(table, rows) {
  if (!rows.length) return;
  const res = await fetch(`${URL}/rest/v1/${table}?on_conflict=id`, {
    method: "POST",
    headers: {
      apikey: KEY,
      Authorization: `Bearer ${KEY}`,
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates,return=minimal",
    },
    body: JSON.stringify(rows),
  });
  if (!res.ok) throw new Error(`${table}: ${res.status} ${await res.text()}`);
  console.log(`✓ ${table}: ${rows.length}`);
}

async function main() {
  const levels = await read("levels.json");
  const modules = await read("modules.json");
  const categories = await read("categories.json");
  const dictionary = await read("dictionary.json");
  const achievements = await read("achievements.json");

  const files = (await readdir(path.join(DATA, "lessons"))).filter((f) => f.endsWith(".json")).sort();
  const lessons = [];
  for (const f of files) lessons.push(...(await read(path.join("lessons", f))));

  await upsert("learning_levels", levels.map((l) => ({
    id: l.id, order_index: l.order, title: l.title, subtitle: l.subtitle,
    description: l.description, color: l.color, icon: l.icon,
  })));

  await upsert("modules", modules.map((m) => ({
    id: m.id, level_id: m.levelId, order_index: m.order, title: m.title, description: m.description,
  })));

  await upsert("categories", categories.map((c, i) => ({
    id: c.id, title: c.title, icon: c.icon, color: c.color, order_index: i,
  })));

  await upsert("lessons", lessons.map((l) => ({
    id: l.id, level_id: l.levelId, module_id: l.moduleId, order_index: l.order, title: l.title,
    intro: l.intro, minutes: l.minutes, objectives: l.objectives ?? [], steps: l.steps ?? [],
    vocab: l.vocab ?? [], face_notes: l.faceNotes ?? [], mistakes: l.mistakes ?? [],
    examples: l.examples ?? [], related: l.related ?? [], practice: l.practice ?? [],
    revision: l.revision ?? [],
  })));

  const quiz = [];
  for (const l of lessons) {
    (l.quiz ?? []).forEach((qq, i) => {
      quiz.push({
        id: qq.id, lesson_id: l.id, order_index: i, kind: qq.type ?? "mcq",
        question: qq.question, options: qq.options ?? [], answer_index: qq.answer,
        explanation: qq.explanation,
      });
    });
  }
  await upsert("quiz_questions", quiz);

  await upsert("dictionary_entries", dictionary.map((e) => ({
    id: e.id, word: e.word, category_id: e.category, meaning: e.meaning,
    usage_example: e.usage, aliases: e.aliases ?? [], related: e.related ?? [],
  })));

  await upsert("achievements", achievements.map((a) => ({
    id: a.id, title: a.title, description: a.description, icon: a.icon,
    tier: a.tier, xp: a.xp, condition: a.condition,
  })));

  console.log("خلص البذر. المحتوى العام بس اتزرع، مفيش أي بيانات متعلم.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
