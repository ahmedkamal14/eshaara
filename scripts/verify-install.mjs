#!/usr/bin/env node
/**
 * إشارة — تحقق من التثبيت والاشتغال من غير إنترنت.
 *  1. manifest كامل (display standalone، ألوان، أيقونات 192/512/maskable).
 *  2. الأيقونات موجودة ومقاسها صح.
 *  3. زر التثبيت: بيظهر لما المتصفح يعلن beforeinstallprompt، وبينده الـ prompt.
 *  4. أوفلاين حقيقي: بنعمل درس، بنفصل الشبكة، بنعمل reload، وبنفتح درس تاني
 *     عمره ما اتفتح قبل كده — والاتنين لازم يشتغلوا والتقدم يفضل موجود.
 *
 * التشغيل: npm run build:site && node scripts/precache-manifest.mjs && node scripts/verify-install.mjs
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import fsp from "node:fs/promises";
import { chromium } from "playwright-core";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "out");
const SHOTS = path.join(ROOT, "screenshots");
const PORT = Number(process.env.VERIFY_PORT || 4322);
const ORIGIN = `http://127.0.0.1:${PORT}`;
const PROFILE = "/tmp/eshaara-install-profile";
const CHROME = process.env.CHROME_PATH || "/usr/bin/google-chrome";
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8" };

const results = [];
const record = (name, ok, detail = "") => {
  results.push({ name, ok, detail });
  console.log(`${ok ? "✅" : "❌"} ${name}${detail ? ` — ${detail}` : ""}`);
};

function serve() {
  return new Promise((resolve) => {
    const server = http.createServer(async (req, res) => {
      const url = new URL(req.url, ORIGIN);
      let file = path.join(OUT, decodeURIComponent(url.pathname));
      if (!file.startsWith(OUT)) return res.writeHead(403).end();
      let st = await fsp.stat(file).catch(() => null);
      if (st?.isDirectory()) {
        file = path.join(file, "index.html");
        st = await fsp.stat(file).catch(() => null);
      }
      if (!st) return res.writeHead(404).end("nf");
      res.writeHead(200, { "content-type": MIME[path.extname(file)] || "application/octet-stream" });
      fs.createReadStream(file).pipe(res);
    });
    server.listen(PORT, "127.0.0.1", () => resolve(server));
  });
}

async function main() {
  await fsp.mkdir(SHOTS, { recursive: true });
  await fsp.rm(PROFILE, { recursive: true, force: true });
  const server = await serve();

  const ctx = await chromium.launchPersistentContext(PROFILE, {
    executablePath: CHROME,
    headless: true,
    viewport: { width: 390, height: 844 },
    locale: "ar-EG",
  });
  const page = ctx.pages()[0] ?? (await ctx.newPage());
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text().slice(0, 160)));

  await page.goto(`${ORIGIN}/`, { waitUntil: "networkidle" });

  // ---- ١) المانيفست ----
  const manifest = await page.evaluate(async (origin) => {
    const res = await fetch(`${origin}/manifest.webmanifest`);
    return res.json();
  }, ORIGIN);
  record("manifest: display standalone", manifest.display === "standalone", manifest.display);
  record("manifest: name + short_name", Boolean(manifest.name) && Boolean(manifest.short_name), `${manifest.short_name}`);
  record("manifest: start_url + scope", Boolean(manifest.start_url) && Boolean(manifest.scope), `${manifest.start_url} / ${manifest.scope}`);
  record("manifest: ألوان theme + background", Boolean(manifest.theme_color) && Boolean(manifest.background_color), `${manifest.theme_color} / ${manifest.background_color}`);
  const sizes = (manifest.icons ?? []).map((i) => `${i.sizes}:${i.purpose ?? "any"}`);
  record("manifest: 192 و 512 و maskable", sizes.some((s) => s.startsWith("192x192")) && sizes.some((s) => s.startsWith("512x512")) && sizes.some((s) => s.includes("maskable")), sizes.join(", "));

  // ---- ٢) الأيقونات موجودة فعلًا بالمقاس الصح ----
  for (const [file, expected] of [["icons/icon-192.png", 192], ["icons/icon-512.png", 512], ["icons/maskable-512.png", 512]]) {
    const dims = await page.evaluate(async ({ origin, file }) => {
      const res = await fetch(`${origin}/${file}`);
      if (!res.ok) return null;
      const blob = await res.blob();
      const bmp = await createImageBitmap(blob);
      return { w: bmp.width, h: bmp.height, type: blob.type };
    }, { origin: ORIGIN, file });
    record(`أيقونة ${file}`, dims?.w === expected && dims?.h === expected, dims ? `${dims.w}x${dims.h} ${dims.type}` : "مش موجودة");
  }

  // ---- ٣) زر التثبيت ----
  await page
    .locator('[data-testid="install-button"]')
    .first()
    .waitFor({ timeout: 5000 })
    .catch(() => undefined);
  const beforeCount = await page.locator('[data-testid="install-button"]').count();
  await page.evaluate(() => {
    window.__prompted = false;
    const evt = new Event("beforeinstallprompt");
    evt.prompt = async () => {
      window.__prompted = true;
    };
    evt.userChoice = Promise.resolve({ outcome: "accepted" });
    window.dispatchEvent(evt);
  });
  await page.waitForTimeout(300);
  const afterCount = await page.locator('[data-testid="install-button"]').count();
  // معلوماتي: كروم مش دايمًا بيعلن beforeinstallprompt في جلسة اختبار جديدة
  // (بيعتمد على معايير تفاعل). الفحص الحاسم هو اللي بعده: بعد الإعلان الزر بيظهر.
  record(
    "حالة زر التثبيت قبل الإعلان",
    true,
    beforeCount ? "ظاهر (كروم أعلن إن التطبيق قابل للتثبيت)" : "مخفي (كروم ما أعلنش في الجلسة دي)",
  );
  record("زر التثبيت بيظهر مع beforeinstallprompt", afterCount === 1, `count=${afterCount}`);
  if (afterCount) {
    await page.locator('[data-testid="install-button"]').click();
    await page.waitForTimeout(300);
    const prompted = await page.evaluate(() => window.__prompted === true);
    record("الضغط بينده prompt الأصلي", prompted);
    await page.screenshot({ path: path.join(SHOTS, "install-button.png") });
  }

  // ---- ٤) أوفلاين ----
  await page.goto(`${ORIGIN}/learn/l1-1-3/`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /علّم الدرس كمكتمل/ }).first().click();
  await page.waitForTimeout(700);

  const swReady = await page.evaluate(() => navigator.serviceWorker.ready.then(() => true).catch(() => false));
  record("service worker اتسجل وجاهز", Boolean(swReady));
  const cached = await page.evaluate(async () => {
    const keys = await caches.keys();
    const shell = keys.find((k) => k.includes("shell"));
    if (!shell) return { shell: null, count: 0 };
    const c = await caches.open(shell);
    const reqs = await c.keys();
    return { shell, count: reqs.length };
  });
  record("التطبيق اتخزن بالكامل في الكاش", cached.count > 60, `${cached.shell}: ${cached.count} عنصر`);

  await ctx.setOffline(true);
  // إعادة تحميل قوية للرئيسية من غير نت
  await page.goto(`${ORIGIN}/`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1500);
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1500);
  const offlineHome = await page.locator("body").innerText();
  record("أوفلاين: الصفحة الرئيسية بتفتح", offlineHome.includes("إشارة") && !offlineHome.includes("Application error"));
  record(
    "أوفلاين: التقدم لسه ظاهر في الرئيسية",
    offlineHome.includes("دروس خلصتها") && !offlineHome.includes("من 57\n0") && /1\s*من\s*57|من 57/.test(offlineHome),
    offlineHome.slice(0, 80).replace(/\n/g, " | "),
  );
  await page.screenshot({ path: path.join(SHOTS, "offline-home.png") });

  // درس عمره ما اتفتح قبل كده (مش في كاش الجلسة، جاي من precache)
  const fresh = await page.goto(`${ORIGIN}/learn/l2-1-1/`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1000);
  const offlineLesson = await page.locator("body").innerText();
  record("أوفلاين: درس جديد بيفتح", offlineResponseOk(fresh) && offlineLesson.includes("أهداف الدرس"), `status=${fresh?.status()}`);
  await page.screenshot({ path: path.join(SHOTS, "offline-lesson.png") });

  await page.goto(`${ORIGIN}/learn/l1-1-3/`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(900);
  const offlineDone = await page.locator("body").innerText();
  record("أوفلاين: الدرس المكتمل لسه مكتمل", offlineDone.includes("الدرس مكتمل"));

  await page.goto(`${ORIGIN}/dictionary/`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(700);
  const offlineDict = await page.locator("body").innerText();
  record("أوفلاين: القاموس بيفتح", offlineDict.includes("القاموس"));

  await ctx.setOffline(false);
  record("مفيش أخطاء كونسول", errors.length === 0, errors.slice(0, 2).join(" | "));
  await ctx.close();
  server.close();

  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} نجحت.`);
  process.exit(failed.length ? 1 : 0);
}

function offlineResponseOk(res) {
  // الصفحة اللي جاية من service worker بترجع status 200 عادي
  return !res || res.status() === 200;
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
