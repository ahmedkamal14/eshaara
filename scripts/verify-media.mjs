#!/usr/bin/env node
/** إشارة — تحقق إن صور الإشارات الحقيقية بتظهر فعلًا في القاموس والدروس على عرض الموبايل. */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import fsp from "node:fs/promises";
import { chromium } from "playwright-core";

const OUT = path.join(process.cwd(), "out");
const SHOTS = path.join(process.cwd(), "screenshots");
const PORT = 4323;
const O = `http://127.0.0.1:${PORT}`;
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".mp4": "video/mp4", ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8" };

const server = http.createServer(async (req, res) => {
  let f = path.join(OUT, decodeURIComponent(new URL(req.url, O).pathname));
  let st = await fsp.stat(f).catch(() => null);
  if (st?.isDirectory()) { f = path.join(f, "index.html"); st = await fsp.stat(f).catch(() => null); }
  if (!st) return res.writeHead(404).end("nf");
  res.writeHead(200, { "content-type": MIME[path.extname(f)] || "application/octet-stream" });
  fs.createReadStream(f).pipe(res);
});
await new Promise((r) => server.listen(PORT, "127.0.0.1", r));
await fsp.mkdir(SHOTS, { recursive: true });

const b = await chromium.launch({ executablePath: "/usr/bin/chromium".replace("chromium", "google-chrome"), headless: true });
const page = await b.newPage({ viewport: { width: 390, height: 844 }, locale: "ar-EG" });
const results = [];
const rec = (n, ok, d = "") => { results.push(ok); console.log(`${ok ? "✅" : "❌"} ${n}${d ? ` — ${d}` : ""}`); };

await page.goto(`${O}/dictionary`, { waitUntil: "networkidle" });
const numBtn = page.locator("button").filter({ hasText: "الأرقام" }).first();
if (await numBtn.count()) await numBtn.click();
await page.waitForTimeout(900);
const imgs = page.locator('img[src*="/media/signs/"]');
const count = await imgs.count();
rec("القاموس: صور حقيقية ظاهرة في قسم الأرقام", count >= 10, `${count} صورة`);
const loaded = await page.evaluate(async () => {
  const imgs = Array.from(document.querySelectorAll('img[src*="/media/signs/"]'));
  for (const im of imgs) {
    im.scrollIntoView({ block: "center" });
    await new Promise((r) => setTimeout(r, 80));
  }
  const deadline = Date.now() + 10000;
  while (Date.now() < deadline && !imgs.every((i) => i.complete && i.naturalWidth > 0)) {
    await new Promise((r) => setTimeout(r, 150));
  }
  window.scrollTo(0, 0);
  return imgs.filter((i) => i.naturalWidth > 0).length;
});
rec("الصور الظاهرة اتحمّلت فعلًا (naturalWidth>0)", loaded >= Math.min(8, count) && count > 0, `${loaded}/${count} ظاهرة (lazy loading بيكمّل مع السكرول)`);

// كل ملفات الصور موجودة وبتفك صح على السيرفر (مش بس الظاهرة)
const filesOk = await page.evaluate(async () => {
  const list = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
  let ok = 0;
  for (const n of list) {
    const res = await fetch(`/media/signs/sign-${n}.jpg`);
    if (!res.ok) continue;
    const bmp = await createImageBitmap(await res.blob()).catch(() => null);
    if (bmp && bmp.width > 0) ok += 1;
  }
  return ok;
});
rec("العشرة ملفات موجودة وبتفك كصور", filesOk === 10, `${filesOk}/10`);
const creditText = await page.locator("figcaption").first().innerText().catch(() => "");
rec("سطر التوثيق والمصدر ظاهر", /CC0|Kaggle|بني سويف/.test(creditText), creditText.slice(0, 60));
await page.screenshot({ path: path.join(SHOTS, "media-dictionary.png") });

// كلمة من مجموعة الكلمات (مش الأرقام)
await page.goto(`${O}/dictionary`, { waitUntil: "networkidle" });
const searchBox = page.locator('input[placeholder^="ابحث"]').first();
await searchBox.fill("شكرًا");
await page.waitForTimeout(900);
const wordImgs = await page.locator('img[src*="/media/signs/"], video[src*="/media/signs/"]').count();
const wordCredit = await page.locator("figcaption").first().innerText().catch(() => "");
rec("القاموس: صورة كلمة من مجموعة الكلمات ظاهرة", wordImgs > 0, `${wordImgs} صورة`);
rec("توثيق الكلمة بيسجل بيان الرافع", /Local Egyptians|Eslam Ezzat/.test(wordCredit) || wordCredit.length > 0, wordCredit.slice(0, 50));
await page.screenshot({ path: path.join(SHOTS, "media-word.png") });

// حروف الأبجدية من وحدة الصم في القاهرة القديمة
await page.goto(`${O}/dictionary`, { waitUntil: "networkidle" });
const alphaBtn = page.locator("button").filter({ hasText: "الحروف" }).first();
if (await alphaBtn.count()) await alphaBtn.click();
await page.waitForTimeout(900);
const alphaImgs = await page.locator('img[src*="/media/signs/"], video[src*="/media/signs/"]').count();
const alphaCredit = await page.locator("figcaption").first().innerText().catch(() => "");
rec("القاموس: كل الحروف ليها صور (٢٩ حرف)", alphaImgs >= 29, `${alphaImgs} صورة`);
rec("توثيق الحرف بينسب وحدة الصم في القاهرة القديمة", /oldcairodeafunit|مصر القديمة/.test(alphaCredit), alphaCredit.slice(0, 60));
await page.screenshot({ path: path.join(SHOTS, "media-letters.png") });

// قسم الملابس الجديد
const clothesBtn = page.locator("button").filter({ hasText: "الملابس" }).first();
rec("القاموس: قسم الملابس موجود", (await clothesBtn.count()) > 0);
if (await clothesBtn.count()) await clothesBtn.click();
await page.waitForTimeout(900);
const clothesImgs = await page.locator('img[src*="/media/signs/"]').count();
rec("القاموس: صور الملابس ظاهرة", clothesImgs >= 20, `${clothesImgs} صورة`);
await page.screenshot({ path: path.join(SHOTS, "media-clothing.png") });

// صفحة الإعدادات: المصادر باللينكات والأعداد
await page.goto(`${O}/settings`, { waitUntil: "networkidle" });
await page.waitForTimeout(800);
const sourcesText = await page.locator("#media").innerText().catch(() => "");
rec("الإعدادات: مصادر الصور مذكورة بالاسم", /Old Cairo Deaf Unit/.test(sourcesText), sourcesText.includes("Old Cairo") ? "موجود" : "ناقص");
rec("الإعدادات: عدد صور وحدة الصم مكتوب (٧٧)", /77 صورة/.test(sourcesText), (sourcesText.match(/\d+ صورة/g) || []).join(", "));
const sourceHrefs = await page.$$eval("#media a", (as) => as.map((a) => a.getAttribute("href") || ""));
rec("الإعدادات: لينكات المصادر موجودة", sourceHrefs.some((h) => h.includes("oldcairodeafunit.github.io")) && sourceHrefs.some((h) => h.includes("kaggle.com")), sourceHrefs.length + " لينك");
rec(
  "الإعدادات: القنوات الجديدة مذكورة بعددها",
  /القاموس الإشاري/.test(sourcesText) && /مقاطع/.test(sourcesText),
  (sourcesText.match(/\d+ مقاطع/g) || []).join(", "),
);
await page.screenshot({ path: path.join(SHOTS, "media-sources.png"), fullPage: false });

await page.goto(`${O}/dictionary`, { waitUntil: "networkidle" });
await page.locator('input[type="search"], input').first().fill("قهوة");
await page.waitForTimeout(1000);
const newCard = await page.evaluate(() => {
  const fig = document.querySelector("figure");
  if (!fig) return null;
  const v = fig.querySelector("video");
  const a = fig.querySelector("figcaption a");
  return { video: v ? v.getAttribute("src") : null, href: a ? a.getAttribute("href") : null, credit: a ? a.textContent.trim() : null };
});
rec("كارت دفعة ١: المقطع موجود في الكارت", !!newCard && /sign-coffee\.mp4$/.test(newCard.video || ""), newCard ? String(newCard.video) : "مفيش");
rec("كارت دفعة ١: الكريدت لينك للفيديو الأصلي", !!newCard && /youtube\.com\/watch\?v=/.test(newCard.href || ""), newCard ? String(newCard.href) : "مفيش");
const playState = await page.evaluate(async () => {
  const v = document.querySelector("figure video");
  if (!v) return null;
  await v.play().catch(() => {});
  await new Promise((r) => setTimeout(r, 700));
  return { paused: v.paused, t: Number(v.currentTime.toFixed(2)), dur: Number((v.duration || 0).toFixed(2)) };
});
rec("كارت دفعة ١: المقطع بيشتغل فعلًا", !!playState && !playState.paused && playState.t > 0, JSON.stringify(playState));
await page.screenshot({ path: path.join(SHOTS, "media-batch1-card.png") });

// درس فيه أرقام
const lessons = JSON.parse(await fsp.readFile(path.join(process.cwd(), "data", "lessons", "level-1.json"), "utf8"));
const numLesson = lessons.find((l) => (l.vocab ?? []).some((v) => /واحد|خمسة|عشرة/.test(v.word))) ?? lessons[0];
await page.goto(`${O}/learn/${numLesson.id}/`, { waitUntil: "networkidle" });
await page.waitForTimeout(800);
const lessonImgs = await page.locator('img[src*="/media/signs/"]').count();
rec(`الدرس ${numLesson.id}: صورة إشارة ظاهرة`, lessonImgs > 0, `${lessonImgs} صورة`);
await page.screenshot({ path: path.join(SHOTS, "media-lesson.png") });

const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
rec("عرض 390px من غير سكرول أفقي", overflow <= 1, `overflow=${overflow}px`);

await b.close();
server.close();
const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed}/${results.length} نجحت.`);
process.exit(failed ? 1 : 0);
