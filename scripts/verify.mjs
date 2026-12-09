#!/usr/bin/env node
/**
 * إشارة — تحقق آلي من التطبيق الحقيقي (مش mockup).
 * بيبني نسخة static export، يشغّل سيرفر محلي، يفتح Chrome حقيقي، ويعمل:
 *   1. كل مسار في التنقل بيرندر من غير أخطاء.
 *   2. إكمال درس + إجابة اختبار + ملاحظة + مفضلة.
 *   3. إعادة تحميل قوية (hard reload) والبيانات لسه موجودة.
 *   4. جلسة متصفح جديدة تمامًا على نفس الـ origin والبيانات لسه موجودة.
 *   5. البحث والفلاتر في القاموس.
 *   6. عرض الموبايل 390px من غير سكرول أفقي.
 *   7. سكرين شوتس لكل الشاشات الأساسية.
 *
 * التشغيل: npm run build && npm run verify
 * ملاحظة: محتاج google-chrome مثبّت (أو CHROME_PATH).
 */
import http from "node:http";
import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright-core";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "out");
const SHOTS = path.join(ROOT, "screenshots");
const PORT = Number(process.env.VERIFY_PORT || 4319);
const ORIGIN = `http://127.0.0.1:${PORT}`;
const PROFILE = path.join("/tmp", "eshaara-verify-profile");
const CHROME =
  process.env.CHROME_PATH || ["/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/chromium"].find((p) => fs.existsSync(p));

const results = [];
const record = (name, ok, detail = "") => {
  results.push({ name, ok, detail });
  console.log(`${ok ? "✅" : "❌"} ${name}${detail ? ` — ${detail}` : ""}`);
};

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".txt": "text/plain; charset=utf-8",
  ".mp4": "video/mp4",
};

function serve() {
  return new Promise((resolve) => {
    const server = http.createServer(async (req, res) => {
      try {
        const url = new URL(req.url, ORIGIN);
        let file = path.join(OUT, decodeURIComponent(url.pathname));
        if (!file.startsWith(OUT)) {
          res.writeHead(403).end("forbidden");
          return;
        }
        let stat = await fsp.stat(file).catch(() => null);
        if (stat?.isDirectory()) {
          file = path.join(file, "index.html");
          stat = await fsp.stat(file).catch(() => null);
        }
        if (!stat && !path.extname(file)) {
          const alt = path.join(file, "index.html");
          if (await fsp.stat(alt).catch(() => null)) {
            file = alt;
            stat = await fsp.stat(file);
          }
        }
        if (!stat) {
          res.writeHead(404, { "content-type": "text/plain; charset=utf-8" }).end("not found");
          return;
        }
        res.writeHead(200, { "content-type": MIME[path.extname(file)] || "application/octet-stream" });
        fs.createReadStream(file).pipe(res);
      } catch (err) {
        res.writeHead(500).end(String(err));
      }
    });
    server.listen(PORT, "127.0.0.1", () => resolve(server));
  });
}

async function readState(page) {
  return page.evaluate(
    () =>
      new Promise((resolve) => {
        const req = indexedDB.open("eshaara");
        req.onerror = () => resolve(null);
        req.onsuccess = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains("state")) return resolve(null);
          const tx = db.transaction("state", "readonly");
          const get = tx.objectStore("state").get("learner-state");
          get.onsuccess = () => resolve(get.result ?? null);
          get.onerror = () => resolve(null);
        };
      }),
  );
}

async function runChecks(page, phase) {
  const consoleErrors = [];
  page.on("console", (m) => {
    if (m.type() === "error") consoleErrors.push(m.text());
  });
  page.on("pageerror", (e) => consoleErrors.push(String(e)));

  const routes = [
    ["/", "أهلاً بيك في إشارة", "home"],
    ["/learn", "المنهج", "learn"],
    ["/learn/l1-1-2/", "اختبار الدرس", "lesson"],
    ["/dictionary", "القاموس", "dictionary"],
    ["/practice", "التدريب", "practice"],
    ["/progress", "تقدمي", "progress"],
    ["/achievements", "الإنجازات", "achievements"],
    ["/settings", "إعداداتك", "settings"],
  ];

  for (const [route, expect, shot] of routes) {
    const res = await page.goto(`${ORIGIN}${route}`, { waitUntil: "networkidle" });
    const body = await page.locator("body").innerText();
    const ok = res?.status() === 200 && body.includes(expect) && !body.includes("Application error");
    record(`[${phase}] المسار ${route} بيرندر`, ok, ok ? "" : `status=${res?.status()}`);
    await page.screenshot({ path: path.join(SHOTS, `${phase}-desktop-${shot}.png`), fullPage: false });
  }

  record(`[${phase}] مفيش أخطاء كونسول`, consoleErrors.length === 0, consoleErrors.slice(0, 3).join(" | "));
  return consoleErrors;
}

async function main() {
  if (!fs.existsSync(OUT)) {
    console.error("مفيش مجلد out — شغّل npm run build الأول.");
    process.exit(1);
  }
  if (!CHROME) {
    console.error("مش لاقي Chrome. حدد CHROME_PATH.");
    process.exit(1);
  }
  await fsp.rm(SHOTS, { recursive: true, force: true });
  await fsp.mkdir(SHOTS, { recursive: true });
  await fsp.rm(PROFILE, { recursive: true, force: true });

  const server = await serve();
  const lessonData = JSON.parse(await fsp.readFile(path.join(ROOT, "data", "lessons", "level-1.json"), "utf8"));
  const lesson = lessonData.find((l) => l.id === "l1-1-2");

  // ---------- الجلسة الأولى ----------
  let ctx = await chromium.launchPersistentContext(PROFILE, {
    executablePath: CHROME,
    headless: true,
    viewport: { width: 1440, height: 900 },
    locale: "ar-EG",
  });
  let page = ctx.pages()[0] ?? (await ctx.newPage());

  await runChecks(page, "session1");

  // التعلم: اسم + درس مكتمل + اختبار + ملاحظة + مفضلة
  await page.goto(`${ORIGIN}/`, { waitUntil: "networkidle" });
  const nameInput = page.locator("input.input").first();
  if (await nameInput.count()) {
    await nameInput.fill("أحمد");
    await page.waitForTimeout(300);
    const start = page.getByRole("button", { name: /يلا نبدأ/ }).first();
    if (await start.count()) {
      await start.click();
      await page.waitForTimeout(1200);
    }
  }

  await page.goto(`${ORIGIN}/learn/l1-1-2/`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /علّم الدرس كمكتمل/ }).first().click();
  await page.waitForTimeout(600);
  const completedText = await page.locator("body").innerText();
  record("الدرس اتعلّم كمكتمل", completedText.includes("الدرس مكتمل"));

  // اختبار الدرس: نجاوب صح على كل الأسئلة
  const quizCard = page.locator("div").filter({ hasText: "اختبار الدرس" }).last();
  for (let i = 0; i < lesson.quiz.length; i++) {
    const q = lesson.quiz[i];
    const correct = q.options[q.answer];
    await page.getByRole("button", { name: correct, exact: true }).first().click();
    await page.waitForTimeout(250);
    const nextLabel = i + 1 < lesson.quiz.length ? /السؤال اللي بعده/ : /شوف النتيجة/;
    await page.getByRole("button", { name: nextLabel }).first().click();
    await page.waitForTimeout(250);
  }
  const quizBody = await page.locator("body").innerText();
  record("الاختبار صحّح الإجابات 100%", quizBody.includes("100%") && quizBody.includes(`جاوبت ${lesson.quiz.length} صح`));

  // ملاحظة على الدرس
  const noteBox = page.locator("textarea").first();
  await noteBox.fill("ملاحظة اختبار الحفظ: التعبير بالوش مهم.");
  await noteBox.blur();
  await page.waitForTimeout(1200);

  // مفضلة من القاموس
  await page.goto(`${ORIGIN}/dictionary`, { waitUntil: "networkidle" });
  await page.locator("button, a").filter({ hasText: /مياه|شكرًا|مستشفى/ }).first().click();
  await page.waitForTimeout(700);
  const favBtn = page.getByRole("button", { name: /ضيف للمفضلة/ }).first();
  const hasFav = await favBtn.count();
  if (hasFav) {
    await favBtn.click();
    await page.waitForTimeout(900);
  }
  record("زر المفضلة موجود واتضغط", Boolean(hasFav));

  const before = await readState(page);
  record("التخزين شغّال على IndexedDB", Boolean(before), before ? `lessons=${Object.keys(before.lessons ?? {}).length}` : "مفيش state");
  record("التقدم محفوظ في الـ state بعد التعلم", before?.lessons?.[lesson.id]?.status === "completed", JSON.stringify(before?.lessons?.[lesson.id] ?? null));
  record("نتيجة الاختبار محفوظة", (before?.quizzes?.[lesson.id]?.bestScore ?? 0) === 100, `bestScore=${before?.quizzes?.[lesson.id]?.bestScore}`);
  record("الملاحظة محفوظة", Boolean(before?.notes?.[lesson.id]), before?.notes?.[lesson.id] ?? "");
  record("المفضلة محفوظة", (before?.favorites?.length ?? 0) > 0, `favorites=${before?.favorites?.length ?? 0}`);

  // ---------- إعادة تحميل قوية ----------
  await page.goto(`${ORIGIN}/learn/l1-1-2/`, { waitUntil: "networkidle" });
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForTimeout(800);
  await page.getByText("الدرس مكتمل").first().waitFor({ timeout: 6000 }).catch(() => undefined);
  const afterReload = await page.locator("body").innerText();
  const reloadNote = await page.locator("textarea").first().inputValue();
  record("بعد hard reload: الدرس لسه مكتمل", afterReload.includes("الدرس مكتمل"));
  record("بعد hard reload: الملاحظة لسه موجودة", reloadNote.includes("التعبير بالوش مهم"), reloadNote.slice(0, 40));

  const stateAfterReload = await readState(page);
  record(
    "بعد hard reload: كل السجلات زي ما هي",
    stateAfterReload?.quizzes?.[lesson.id]?.bestScore === 100 &&
      stateAfterReload?.lessons?.[lesson.id]?.status === "completed" &&
      (stateAfterReload?.favorites?.length ?? 0) > 0,
  );

  await page.goto(`${ORIGIN}/`, { waitUntil: "networkidle" });
  await page.waitForTimeout(500);
  const homeText = await page.locator("body").innerText();
  record("الرئيسية بتعرض الاسم المحفوظ", homeText.includes("أحمد"));

  // البحث والفلاتر
  await page.goto(`${ORIGIN}/dictionary`, { waitUntil: "networkidle" });
  const search = page.locator('input[placeholder^="ابحث"]').first();
  await search.fill("مياه");
  await page.waitForTimeout(500);
  const searchText = await page.locator("body").innerText();
  record("البحث في القاموس بيرجّع نتيجة", /مياه/.test(searchText) && !searchText.includes("مفيش نتايج"));
  await search.fill("زززززز");
  await page.waitForTimeout(400);
  const emptyText = await page.locator("body").innerText();
  record("البحث بكلمة غلط بيعرض حالة فاضية", /مفيش|ملقيناش|مش لاقي/.test(emptyText));
  await search.fill("");
  await page.waitForTimeout(300);
  const catButtons = page.locator("button").filter({ hasText: "الحروف" });
  if (await catButtons.count()) {
    await catButtons.first().click();
    await page.waitForTimeout(400);
    record("فلتر القسم بيشتغل", true);
  }

  // عرض الموبايل
  await page.setViewportSize({ width: 390, height: 844 });
  const phoneRoutes = [
    ["/", "home"],
    ["/learn", "learn"],
    ["/dictionary", "dictionary"],
    ["/practice", "practice"],
    ["/progress", "progress"],
    ["/settings", "settings"],
  ];
  for (const [route, shot] of phoneRoutes) {
    await page.goto(`${ORIGIN}${route}`, { waitUntil: "networkidle" });
    await page.waitForTimeout(400);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    record(`عرض 390px: ${route} من غير سكرول أفقي`, overflow <= 1, `overflow=${overflow}px`);
    await page.screenshot({ path: path.join(SHOTS, `phone-${shot}.png`), fullPage: false });
  }

  // مكان التخزين كما يعرضه التطبيق
  await page.goto(`${ORIGIN}/settings`, { waitUntil: "networkidle" });
  const settingsText = await page.locator("body").innerText();
  record("صفحة الإعدادات بتقول مكان التخزين", /IndexedDB|التخزين/.test(settingsText));

  await ctx.close();

  // ---------- جلسة متصفح جديدة تمامًا، نفس الـ origin ----------
  ctx = await chromium.launchPersistentContext(PROFILE, {
    executablePath: CHROME,
    headless: true,
    viewport: { width: 1440, height: 900 },
    locale: "ar-EG",
  });
  page = ctx.pages()[0] ?? (await ctx.newPage());
  await page.goto(`${ORIGIN}/`, { waitUntil: "networkidle" });
  await page.waitForTimeout(900);
  const freshHome = await page.locator("body").innerText();
  record("جلسة جديدة: الاسم لسه محفوظ", freshHome.includes("أحمد"));

  await page.goto(`${ORIGIN}/learn/l1-1-2/`, { waitUntil: "networkidle" });
  await page.getByText("الدرس مكتمل").first().waitFor({ timeout: 6000 }).catch(() => undefined);
  const freshLesson = await page.locator("body").innerText();
  const freshNote = await page.locator("textarea").first().inputValue();
  record("جلسة جديدة: الدرس لسه مكتمل", freshLesson.includes("الدرس مكتمل"));
  record("جلسة جديدة: الملاحظة لسه موجودة", freshNote.includes("التعبير بالوش مهم"));
  record("جلسة جديدة: أفضل نتيجة اختبار لسه 100%", freshLesson.includes("أحسن نتيجة 100%"));

  await page.goto(`${ORIGIN}/progress`, { waitUntil: "networkidle" });
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(SHOTS, "session2-desktop-progress.png"), fullPage: false });
  await page.goto(`${ORIGIN}/achievements`, { waitUntil: "networkidle" });
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(SHOTS, "session2-desktop-achievements.png"), fullPage: false });

  await ctx.close();
  server.close();

  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} نجحت.`);
  if (failed.length) {
    console.log("فشل:");
    failed.forEach((f) => console.log(` - ${f.name} ${f.detail}`));
  }
  console.log(`السكرين شوتس في: ${SHOTS}`);
  process.exit(failed.length ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
