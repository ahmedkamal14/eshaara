#!/usr/bin/env node
/** سكرين شوت لكارت الإشارة المتحركة على عرض موبايل 390px */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "out");
const SHOTS = path.join(ROOT, "screenshots");
const PORT = 4377;
const CHROME = ["/usr/bin/google-chrome", "/usr/bin/chromium"].find((p) => fs.existsSync(p));

const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".jpg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml", ".mp4": "video/mp4", ".webmanifest": "application/manifest+json", ".ico": "image/x-icon", ".woff2": "font/woff2" };

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split("?")[0]);
  let file = path.join(OUT, p);
  if (!file.startsWith(OUT)) { res.writeHead(403); return res.end(); }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, "index.html");
  if (!fs.existsSync(file)) { res.writeHead(404); return res.end("not found"); }
  res.writeHead(200, { "content-type": MIME[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});

await new Promise((r) => server.listen(PORT, "127.0.0.1", r));
const browser = await chromium.launch({ executablePath: CHROME, args: ["--no-sandbox", "--autoplay-policy=no-user-gesture-required"] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: "ar-EG" });
const page = await ctx.newPage();
await page.goto(`http://127.0.0.1:${PORT}/dictionary/`, { waitUntil: "networkidle" });
await page.fill('input.input', "ألف");
await page.waitForTimeout(1200);

const card = page.locator("video").first();
const hasVideo = (await page.locator("video").count()) > 0;
let playing = false, t1 = 0, t2 = 0;
if (hasVideo) {
  t1 = await page.evaluate(() => { const v = document.querySelector("video"); return v ? v.currentTime : -1; });
  await page.waitForTimeout(900);
  t2 = await page.evaluate(() => { const v = document.querySelector("video"); return v ? v.currentTime : -1; });
  playing = t2 > t1;
}
await page.evaluate(() => { const v = document.querySelector("video"); if (v) { v.currentTime = 0.35; } });
await page.waitForTimeout(140);
await page.locator("figure").first().scrollIntoViewIfNeeded();
await page.waitForTimeout(700);
await page.evaluate(() => { const v = document.querySelector("video"); if (v) { v.currentTime = 0.35; } });
await page.waitForTimeout(120);
await page.screenshot({ path: path.join(SHOTS, "sign-loop-card.png"), fullPage: false });
const box = await page.locator("figure").first().boundingBox();
if (box) {
  await page.screenshot({ path: path.join(SHOTS, "sign-loop-card-crop.png"), clip: { x: Math.max(0, box.x - 4), y: Math.max(0, box.y - 4), width: Math.min(390 - box.x + 4, box.width + 8), height: box.height + 8 } });
}

// open the word sheet (detail)
const firstCardBtn = page.locator("button").filter({ has: page.locator("figure") }).first();
try { await firstCardBtn.click({ timeout: 4000 }); } catch { }
await page.waitForTimeout(1200);
await page.screenshot({ path: path.join(SHOTS, "sign-loop-detail.png"), fullPage: false });

const info = await page.evaluate(() => {
  const v = document.querySelector("video");
  if (!v) return null;
  return { src: v.currentSrc || v.src, w: v.videoWidth, h: v.videoHeight, paused: v.paused, loop: v.loop, muted: v.muted, dur: v.duration };
});
console.log(JSON.stringify({ hasVideo, t1, t2, playing, info }, null, 1));
await browser.close();
server.close();
