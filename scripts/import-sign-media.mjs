#!/usr/bin/env node
/**
 * إشارة — استيراد صور إشارات حقيقية من مصدر موثّق إلى التطبيق.
 *
 * بناخد مجلد فيه فيديو أو صور لكل إشارة (اسم الفولدر/الملف = الكلمة)، بنطابقها
 * مع كلمات القاموس العربي، بنطلّع فريم واضح لكل إشارة، بنحفظه في
 * public/media/signs/<id>.jpg، وبنسجّل المصدر والترخيص في data/media-config.json
 * تحت verified — فالبلاسهولدر يختفي للكلمات اللي بقى ليها صورة حقيقية بس.
 *
 * التشغيل:
 *   node scripts/import-sign-media.mjs --src <مجلد> [--mode frame|image] \
 *     --credit-name "..." --credit-url "..." --license "CC BY 4.0" \
 *     --license-url "..." --verified-by "..." [--dataset "..."] [--dry]
 */
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import fs from "node:fs/promises";
import path from "node:path";

const run = promisify(execFile);
const ROOT = process.cwd();
const DATA = path.join(ROOT, "data");
const SIGNS = path.join(ROOT, "public", "media", "signs");

const args = process.argv.slice(2);
const opt = (name, fallback = "") => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const flag = (name) => args.includes(`--${name}`);

const SRC = opt("src");
const MODE = opt("mode", "frame");
const DRY = flag("dry");
if (!SRC) {
  console.error("لازم --src <مجلد المصدر>");
  process.exit(1);
}

const CREDIT = {
  creditName: opt("credit-name"),
  creditUrl: opt("credit-url"),
  license: opt("license"),
  licenseUrl: opt("license-url"),
  dataset: opt("dataset"),
  verifiedBy: opt("verified-by"),
};

function normalize(text) {
  return String(text)
    .replace(/[\u064B-\u0652\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/^ال/, "")
    .toLowerCase();
}

async function listMedia(dir) {
  const out = [];
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await listMedia(full)));
    else if (/\.(mp4|mov|avi|mkv|webm|jpg|jpeg|png)$/i.test(entry.name)) out.push(full);
  }
  return out;
}

/** فريم «لحظة الإشارة»: بنقارن ٣ لحظات بلقطة البداية ونختار الأكتر حركة (الإيد اتحركت) */
async function bestFrame(video, outJpg) {
  const probe = await run("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", video]);
  const duration = parseFloat(probe.stdout.trim()) || 0;
  const at = (p) => Math.max(0.1, duration * p);
  const grab = async (t, tag) => {
    const tmp = `/tmp/fr-${Date.now()}-${tag}.png`;
    await run("ffmpeg", ["-v", "error", "-y", "-ss", String(t), "-i", video, "-frames:v", "1", "-vf", "scale=480:-1", tmp]);
    return tmp;
  };
  const base = await grab(at(0.05), "base");
  let best = { score: -1, file: base };
  for (const [p, tag] of [[0.45, "a"], [0.6, "b"], [0.75, "c"]]) {
    const cand = await grab(at(p), tag);
    const diff = await run("ffmpeg", [
      "-v", "error", "-i", base, "-i", cand,
      "-filter_complex", "blend=all_mode=difference,signalstats,metadata=print",
      "-f", "null", "-",
    ]);
    const m = /YAVG=([\d.]+)/.exec(`${diff.stderr}${diff.stdout}`);
    const score = m ? parseFloat(m[1]) : 0;
    if (score > best.score) best = { score, file: cand };
  }
  await run("ffmpeg", ["-v", "error", "-y", "-i", best.file, "-vf", "scale=720:-1", "-q:v", "3", outJpg]);
  return best.score;
}

async function main() {
  const dictionary = JSON.parse(await fs.readFile(path.join(DATA, "dictionary.json"), "utf8"));
  const mediaConfig = JSON.parse(await fs.readFile(path.join(DATA, "media-config.json"), "utf8"));
  await fs.mkdir(SIGNS, { recursive: true });

  const byKey = new Map();
  for (const entry of dictionary) {
    for (const key of [entry.id, entry.word, ...(entry.aliases ?? [])]) {
      const n = normalize(key);
      if (n && !byKey.has(n)) byKey.set(n, entry);
    }
  }

  const files = await listMedia(SRC);
  const groups = new Map();
  const unmatched = [];

  for (const file of files) {
    const rel = path.relative(SRC, file);
    const stem = path.basename(file).replace(/\.[^.]+$/, "");
    const folder = path.dirname(rel).split(path.sep).filter(Boolean).pop();
    let entry = null;
    for (const cand of [folder, stem].filter(Boolean)) {
      const cleaned = String(cand).replace(/[_\-.]+/g, " ").replace(/\s*\d+$/, "").trim();
      entry = byKey.get(normalize(cleaned)) ?? null;
      if (entry) break;
    }
    if (!entry) {
      unmatched.push(rel);
      continue;
    }
    if (!groups.has(entry.id)) groups.set(entry.id, { entry, file });
  }

  const imported = [];
  for (const [id, { entry, file }] of groups) {
    const target = path.join(SIGNS, `${id}.jpg`);
    if (DRY) {
      imported.push({ id, word: entry.word, file });
      continue;
    }
    if (MODE === "frame" && /\.(mp4|mov|avi|mkv|webm)$/i.test(file)) await bestFrame(file, target);
    else await run("ffmpeg", ["-v", "error", "-y", "-i", file, "-vf", "scale=720:-1", "-q:v", "3", target]);

    mediaConfig.verified[id] = {
      image: `media/signs/${id}.jpg`,
      alt: `صورة توضيحية لإشارة «${entry.word}» بلغة الإشارة المصرية`,
      verifiedBy: CREDIT.verifiedBy,
      verifiedAt: new Date().toISOString().slice(0, 10),
      sourceUrl: CREDIT.creditUrl,
      dataset: CREDIT.dataset,
      credit: `${CREDIT.creditName} — ${CREDIT.dataset} — ${CREDIT.license} — ${CREDIT.licenseUrl}`,
      license: CREDIT.license,
      licenseUrl: CREDIT.licenseUrl,
      dialect: "مصري",
      note: MODE === "frame" ? "فريم مستخرج من فيديو المصدر." : "فريم من سلسلة صور المصدر.",
    };
    imported.push({ id, word: entry.word, file, bytes: (await fs.stat(target)).size });
  }

  if (!DRY) await fs.writeFile(path.join(DATA, "media-config.json"), JSON.stringify(mediaConfig, null, 2) + "\n", "utf8");

  console.log(`المصدر: ${SRC}`);
  console.log(`اتطابق: ${groups.size} إشارة من ${dictionary.length} كلمة`);
  console.log(`ملفات بلا تطابق: ${unmatched.length}`);
  if (unmatched.length) console.log(unmatched.slice(0, 15).join("\n"));
  for (const r of imported) console.log(`  ${r.id}  ${r.word}  <- ${path.basename(r.file)}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
