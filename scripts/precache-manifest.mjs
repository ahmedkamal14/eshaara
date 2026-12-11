#!/usr/bin/env node
/**
 * بعد كل static export: بنكتب out/precache.json بقائمة كل صفحات التطبيق،
 * والـ service worker بيستخدمها عشان يخزّن التطبيق كله وقت التثبيت،
 * فالنسخة المثبّتة تفتح من غير إنترنت حتى لصفحة عمرها ما اتفتحت.
 *
 * لو البناء مش static export (زي Vercel اللي بيشغّل `next build` عادي)
 * مفيش مجلد out، فبنتخطى التوليد بدل ما البناء يفشل.
 */
import { existsSync } from "node:fs";
import { readdir, writeFile } from "node:fs/promises";
import path from "node:path";

const OUT = path.join(process.cwd(), "out");
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

async function walk(dir, acc = []) {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      await walk(full, acc);
    } else if (e.name.endsWith(".html")) {
      const rel = path.relative(OUT, full).split(path.sep).join("/");
      if (rel === "index.html") acc.push(`${BASE}/`);
      else if (rel === "404.html" || rel.startsWith("404/")) continue;
      else acc.push(`${BASE}/${rel.replace(/index\.html$/, "")}`);
    }
  }
  return acc;
}

async function main() {
  if (!existsSync(OUT)) {
    console.log(
      "precache.json: متخطى — مفيش مجلد out (البناء مش static export)، الملف الموجود في public/ هيفضل زي ما هو.",
    );
    return;
  }

  const routes = (await walk(OUT)).sort();
  const signsDir = path.join(process.cwd(), "public", "media", "signs");
  const signs = (await readdir(signsDir).catch(() => []))
    .filter((f) => /\.(jpg|jpeg|png|webp)$/i.test(f))
    .sort()
    .map((f) => `${BASE}/media/signs/${f}`);
  const assets = [`${BASE}/manifest.webmanifest`, `${BASE}/icon.svg`,
    `${BASE}/icons/icon-192.png`, `${BASE}/icons/icon-512.png`, `${BASE}/icons/maskable-512.png`];
  const list = [...routes, ...assets, ...signs];
  const body = JSON.stringify(list, null, 2);
  await writeFile(path.join(OUT, "precache.json"), body, "utf8");
  await writeFile(path.join(process.cwd(), "public", "precache.json"), body, "utf8");
  console.log(`precache.json: ${routes.length} صفحات + ${assets.length} أصول + ${signs.length} صورة إشارة`);
}

await main();
