#!/usr/bin/env node
/** سكرين شوت لكارتين من القاموس: حرف من وحدة الصم، وكلمة من Mendeley */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "out");
const SHOTS = path.join(ROOT, "screenshots");
const PORT = 4378;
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
const out = {};
for (const [term, name] of [["ألف", "letter"], ["دكتور", "mendeley"]]) {
  await page.goto(`http://127.0.0.1:${PORT}/dictionary/`, { waitUntil: "networkidle" });
  await page.fill("input.input", term);
  await page.waitForTimeout(1300);
  await page.evaluate(() => { const v = document.querySelector("video"); if (v) v.currentTime = 0.45; });
  await page.waitForTimeout(150);
  const fig = page.locator("figure").first();
  await fig.scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  await page.evaluate(() => { const v = document.querySelector("video"); if (v) v.currentTime = 0.45; });
  await page.waitForTimeout(120);
  const box = await fig.boundingBox();
  if (box) {
    await page.screenshot({ path: path.join(SHOTS, `loop-card-${name}.png`), clip: { x: Math.max(0, box.x - 4), y: Math.max(0, box.y - 4), width: Math.min(390 - box.x + 4, box.width + 8), height: box.height + 8 } });
  }
  out[name] = await page.evaluate(() => {
    const v = document.querySelector("video");
    return v ? { src: v.currentSrc.split("/").pop(), w: v.videoWidth, h: v.videoHeight, paused: v.paused, dur: Math.round(v.duration * 100) / 100 } : null;
  });
}
console.log(JSON.stringify(out, null, 1));
await browser.close();
server.close();
