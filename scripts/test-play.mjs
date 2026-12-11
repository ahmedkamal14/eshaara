// اختبار: الإشارة لما المتصفح يرفض التشغيل التلقائي (زي iOS Low Power Mode)
// بنحاكي الرفض بإن play() يترفض لحد أول دوسة من المستخدم، والفيديوهات الجديدة تتوقف.
import { chromium } from "playwright-core";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";

const ROOT = path.resolve("out");
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".mp4": "video/mp4", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".webp": "image/webp", ".txt": "text/plain", ".ico": "image/x-icon" };
const server = http.createServer((req, res) => {
  const clean = decodeURIComponent(req.url.split("?")[0]);
  let file = path.join(ROOT, clean);
  try {
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, "index.html");
    if (!fs.existsSync(file)) file = path.join(ROOT, "404.html");
    const body = fs.readFileSync(file);
    res.writeHead(file.endsWith("404.html") ? 404 : 200, { "content-type": MIME[path.extname(file)] || "application/octet-stream" });
    res.end(body);
  } catch (e) { res.writeHead(500); res.end("err"); }
});
await new Promise((r) => server.listen(4321, "127.0.0.1", r));

const OUT = "screenshots";
const BASE = "http://127.0.0.1:4321";
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome", headless: true });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });

await ctx.addInitScript(() => {
  window.__blocked = 0;
  let allowed = false;
  const mark = () => { allowed = true; };
  window.addEventListener("pointerdown", mark, true);
  window.addEventListener("keydown", mark, true);
  const orig = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    if (allowed) return orig.call(this);
    window.__blocked++;
    return Promise.reject(new DOMException("blocked", "NotAllowedError"));
  };
  const kill = (n) => {
    if (!n || !n.querySelectorAll) return;
    const vids = n.tagName === "VIDEO" ? [n] : Array.from(n.querySelectorAll("video"));
    for (const v of vids) { v.autoplay = false; try { v.pause(); } catch (e) {} }
  };
  const start = () => {
    kill(document.documentElement);
    new MutationObserver((muts) => {
      for (const m of muts) for (const n of m.addedNodes) kill(n);
    }).observe(document.documentElement, { childList: true, subtree: true });
  };
  if (document.documentElement) start();
  else document.addEventListener("readystatechange", start, { once: true });
});

const page = await ctx.newPage();
const probe = () =>
  page.evaluate(() => {
    const fig = document.querySelector("figure");
    const v = fig ? fig.querySelector("video") : null;
    return {
      fig: !!fig,
      hasVideo: !!v,
      paused: v ? v.paused : null,
      t: v ? Number(v.currentTime.toFixed(2)) : null,
      overlay: !!(fig && fig.querySelector('[role="button"][aria-label="شغّل الإشارة"]')),
      hint: !!(fig && Array.from(fig.querySelectorAll("span")).some((s) => s.textContent === "دوس على الصورة عشان تشوف الحركة")),
    };
  });

const out = { blocked: null, afterTapImage: null, sheetOpenAfterImageTap: null, sheetOpenAfterTitleTap: null, sheetPaused: null, sheetAfterTap: null, lessonBlocked: null, lessonAfterTap: null };

await page.goto(`${BASE}/dictionary`, { waitUntil: "networkidle" });
await page.locator('input[type="search"], input').first().fill("ألف");
await page.waitForTimeout(2600);
out.blocked = await probe();
console.log("blocked", JSON.stringify(out.blocked));
await page.screenshot({ path: `${OUT}/autoplay-blocked.png` });

const fig = page.locator("figure").first();
await fig.scrollIntoViewIfNeeded();
await page.waitForTimeout(300);
await fig.click({ position: { x: 100, y: 80 } });
await page.waitForTimeout(900);
out.afterTapImage = await probe();
console.log("afterTapImage", JSON.stringify(out.afterTapImage));
out.sheetOpenAfterImageTap = await page.evaluate(() => !!document.querySelector('[role="dialog"]'));
await page.screenshot({ path: `${OUT}/autoplay-tap-played.png` });

// دوسة على العنوان لازم تفتح كارت الكلمة
const card = page.locator("button").filter({ has: page.locator("figure") }).first();
await card.locator("span.text-sm").first().scrollIntoViewIfNeeded();
await page.waitForTimeout(200);
await card.locator("span.text-sm").first().click();
await page.waitForTimeout(900);
out.sheetOpenAfterTitleTap = await page.evaluate(() => !!document.querySelector('[role="dialog"]'));
console.log("sheetOpenAfterTitleTap", out.sheetOpenAfterTitleTap);

// في الكارت: نوقف الحلقة عمدًا ونتأكد إن الزرار بيرجع، والدوسة بتشغّل من غير ما تقفل الكارت
out.sheetPaused = await page.evaluate(() => {
  const d = document.querySelector('[role="dialog"]');
  const v = d ? d.querySelector("video") : null;
  if (v) v.pause();
  return { hasVideo: !!v };
});
await page.waitForTimeout(900);
out.sheetPaused = { ...out.sheetPaused, ...(await page.evaluate(() => {
  const d = document.querySelector('[role="dialog"]');
  const v = d ? d.querySelector("video") : null;
  return {
    paused: v ? v.paused : null,
    overlay: !!(d && d.querySelector('[role="button"][aria-label="شغّل الإشارة"]')),
    hint: !!(d && Array.from(d.querySelectorAll("span")).some((s) => s.textContent === "دوس على الصورة عشان تشوف الحركة")),
  };
})) };
await page.screenshot({ path: `${OUT}/autoplay-sheet.png` });
console.log("sheetPaused", JSON.stringify(out.sheetPaused));

await page.evaluate(() => {
  const d = document.querySelector('[role="dialog"]');
  const v = d ? d.querySelector("video") : null;
  if (v) v.play().catch(() => {});
});
await page.waitForTimeout(200);
const dv = page.locator('[role="dialog"] .sign-loop').first();
if (await dv.count()) await dv.click({ position: { x: 60, y: 40 } });
await page.waitForTimeout(900);
out.sheetAfterTap = await page.evaluate(() => {
  const d = document.querySelector('[role="dialog"]');
  const v = d ? d.querySelector("video") : null;
  return { stillOpen: !!d, playing: v ? !v.paused : null };
});

// صفحة الدرس: دخول مباشر (من غير دوسة) = تشغيل تلقائي مرفوض
await page.goto(`${BASE}/learn/l5-2-1/`, { waitUntil: "networkidle" });
await page.evaluate(() => { window.__allowed = false; });
await page.waitForTimeout(2600);
out.lessonBlocked = await probe();
console.log("lessonBlocked", JSON.stringify(out.lessonBlocked));
await page.screenshot({ path: `${OUT}/autoplay-lesson.png` });
const lfig = page.locator("figure").first();
if (await lfig.count()) {
  await lfig.scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  await lfig.click({ position: { x: 100, y: 80 } });
  await page.waitForTimeout(900);
  out.lessonAfterTap = await probe();
console.log("lessonAfterTap", JSON.stringify(out.lessonAfterTap));
}

console.log(JSON.stringify(out, null, 1));
await browser.close();
server.close();
