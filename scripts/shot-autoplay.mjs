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
    res.writeHead(file.endsWith("404.html") ? 404 : 200, { "content-type": MIME[path.extname(file)] || "application/octet-stream" });
    res.end(fs.readFileSync(file));
  } catch (e) { res.writeHead(500); res.end("err"); }
});
await new Promise((r) => server.listen(4321, "127.0.0.1", r));

const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome", headless: true });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await ctx.addInitScript(() => {
  let allowed = false;
  window.addEventListener("pointerdown", () => { allowed = true; }, true);
  const orig = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    if (allowed) return orig.call(this);
    return Promise.reject(new DOMException("blocked", "NotAllowedError"));
  };
  const kill = (n) => {
    if (!n || !n.querySelectorAll) return;
    const vids = n.tagName === "VIDEO" ? [n] : Array.from(n.querySelectorAll("video"));
    for (const v of vids) { v.autoplay = false; try { v.pause(); } catch (e) {} }
  };
  const start = () => {
    kill(document.documentElement);
    new MutationObserver((muts) => { for (const m of muts) for (const n of m.addedNodes) kill(n); }).observe(document.documentElement, { childList: true, subtree: true });
  };
  if (document.documentElement) start(); else document.addEventListener("readystatechange", start, { once: true });
});
const page = await ctx.newPage();
const BASE = "http://127.0.0.1:4321";

await page.goto(`${BASE}/dictionary`, { waitUntil: "networkidle" });
await page.locator('input[type="search"], input').first().fill("ألف");
await page.waitForTimeout(2600);
const fig = page.locator("figure").first();
await fig.scrollIntoViewIfNeeded();
await page.waitForTimeout(600);
await fig.screenshot({ path: "screenshots/autoplay-blocked-card.png" });

const card = page.locator("button").filter({ has: page.locator("figure") }).first();
await card.screenshot({ path: "screenshots/autoplay-blocked-card-full.png" });

await fig.click({ position: { x: 100, y: 80 } });
await page.waitForTimeout(1000);
await fig.screenshot({ path: "screenshots/autoplay-playing-card.png" });

// كارت الكلمة
await page.evaluate(() => {
  const c = Array.from(document.querySelectorAll("button")).find((b) => b.querySelector("figure"));
  if (c) c.scrollIntoView({ block: "center" });
});
await page.waitForTimeout(400);
await card.locator("span.text-sm").first().click({ force: true });
await page.waitForTimeout(900);
await page.evaluate(() => { const v = document.querySelector('[role="dialog"] video'); if (v) v.pause(); });
await page.waitForTimeout(900);
const dlg = page.locator('[role="dialog"]').first();
if (await dlg.count()) await dlg.screenshot({ path: "screenshots/autoplay-sheet-blocked.png" });

// درس
await page.goto(`${BASE}/learn/l5-2-1/`, { waitUntil: "networkidle" });
await page.waitForTimeout(2600);
const lfig = page.locator("figure").first();
if (await lfig.count()) {
  await lfig.scrollIntoViewIfNeeded();
  await page.waitForTimeout(600);
  await lfig.screenshot({ path: "screenshots/autoplay-lesson-card.png" });
}
await browser.close();
server.close();
console.log("shots done");
