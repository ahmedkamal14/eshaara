import { chromium } from "playwright-core";
const mark = (scale, bg) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 192 192" width="100%" height="100%">
  <rect width="192" height="192" fill="${bg}"/>
  <g transform="translate(96 96) scale(${scale}) translate(-96 -96)">
    <circle cx="96" cy="96" r="58" fill="#6D4BD0" opacity="0.55"/>
    <path d="M70 128c-8-10-12-21-12-32 0-21 17-38 38-38s38 17 38 38c0 11-4 22-12 32" fill="none" stroke="#FBF8F2" stroke-width="12" stroke-linecap="round"/>
    <path d="M78 100c0-10 8-18 18-18s18 8 18 18" fill="none" stroke="#FFD25E" stroke-width="10" stroke-linecap="round"/>
    <circle cx="96" cy="122" r="9" fill="#7EE0C1"/>
  </g>
</svg>`;
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", headless: true });
async function shot(size, scale, file) {
  const p = await b.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
  await p.setContent(`<body style="margin:0;width:${size}px;height:${size}px;overflow:hidden">${mark(scale, "#4C2DA6")}</body>`);
  await p.screenshot({ path: file });
  await p.close();
}
await shot(192, 1, "public/icons/icon-192.png");
await shot(512, 1, "public/icons/icon-512.png");
await shot(512, 0.68, "public/icons/maskable-512.png");
await shot(180, 1, "public/icons/apple-touch-icon.png");
await b.close();
console.log("icons written");
