import { chromium } from "playwright-core";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";

const ROOT = path.resolve("out");
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".mp4": "video/mp4", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".webp": "image/webp", ".txt": "text/plain", ".ico": "image/x-icon", ".webmanifest": "application/manifest+json" };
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
await new Promise((r) => server.listen(4322, "127.0.0.1", r));

const words = JSON.parse(process.argv[2] || "[]");
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome", headless: true });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
const BASE = "http://127.0.0.1:4322";
await page.addInitScript(() => {
  const css = 'nav[aria-label="التنقل السفلي"]{display:none !important}';
  document.addEventListener("DOMContentLoaded", () => {
    const s = document.createElement("style");
    s.textContent = css;
    document.head.appendChild(s);
  });
});

for (const w of words) {
  await page.goto(`${BASE}/dictionary`, { waitUntil: "networkidle" });
  const input = page.locator('input[type="search"], input').first();
  await input.fill(w.word);
  await page.waitForTimeout(900);
  const fig = page.locator("figure").first();
  if (!(await fig.count())) { console.log("MISS", w.word); continue; }
  await fig.scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);
  const info = await page.evaluate(() => {
    const fig = document.querySelector("figure");
    const a = fig.querySelector("figcaption a");
    const v = fig.querySelector("video");
    const img = fig.querySelector("img");
    return {
      credit: (fig.querySelector("figcaption") || {}).innerText || "",
      href: a ? a.getAttribute("href") : null,
      video: v ? v.getAttribute("src") : null,
      poster: img ? img.getAttribute("src") : null,
      box: fig.getBoundingClientRect().toJSON(),
    };
  });
  console.log(w.id, JSON.stringify(info));
  await fig.screenshot({ path: `screenshots/b1/${w.id}.png` });
}

await page.goto(`${BASE}/settings`, { waitUntil: "networkidle" });
await page.waitForTimeout(600);
const media = page.locator("#media");
if (await media.count()) {
  await media.scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  await media.screenshot({ path: "screenshots/b1/settings-sources.png" });
  console.log("SOURCES", await page.evaluate(() => {
    const card = document.querySelector("#media");
    return Array.from(card.querySelectorAll("li")).map((li) => li.innerText.replace(/\n/g, " | "));
  }));
}

await page.goto(`${BASE}/dictionary`, { waitUntil: "networkidle" });
await page.locator('input[type="search"], input').first().fill("قهوة");
await page.waitForTimeout(800);
const card = page.locator("button").filter({ has: page.locator("figure") }).first();
await page.evaluate(() => {
  const c = Array.from(document.querySelectorAll("button")).find((b) => b.querySelector("figure"));
  if (c) c.scrollIntoView({ block: "center" });
});
await page.waitForTimeout(300);
await card.locator("span.text-sm").first().click({ force: true });
await page.waitForTimeout(1200);
const dlg = page.locator('[role="dialog"]').first();
if (await dlg.count()) await dlg.screenshot({ path: "screenshots/b1/word-sheet.png" });

await browser.close();
server.close();
console.log("done");
