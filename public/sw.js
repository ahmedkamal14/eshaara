/* إشارة — service worker
   بيخزّن التطبيق وقت التثبيت (كل الصفحات لو ملف precache.json موجود، وإلا
   الشاشات الأساسية) عشان النسخة المثبّتة تفتح وتشتغل من غير إنترنت.
   تقدم المتعلم مش هنا: هو في IndexedDB (src/lib/storage.ts). */

const VERSION = "eshaara-v2";
const SHELL = `${VERSION}-shell`;
const RUNTIME = `${VERSION}-runtime`;
const SCOPE_PATH = new URL(self.registration.scope).pathname.replace(/\/$/, "");
const ROOT = `${SCOPE_PATH}/`;

// الشاشات الأساسية — بتتخزن دايمًا، حتى لو ملف القائمة مش موجود
const CORE = [
  `${ROOT}`,
  `${ROOT}learn/`,
  `${ROOT}dictionary/`,
  `${ROOT}practice/`,
  `${ROOT}progress/`,
  `${ROOT}achievements/`,
  `${ROOT}settings/`,
  `${ROOT}manifest.webmanifest`,
  `${ROOT}icon.svg`,
  `${ROOT}icons/icon-192.png`,
  `${ROOT}icons/icon-512.png`,
  `${ROOT}icons/maskable-512.png`,
];

async function precache() {
  const cache = await caches.open(SHELL);

  // قائمة كل الصفحات بتتولد وقت البناء الستاتيك (scripts/precache-manifest.mjs)
  let list = [];
  try {
    const res = await fetch(`${ROOT}precache.json`, { cache: "no-store" });
    if (res.ok) list = await res.json();
  } catch {
    /* مفيش قائمة: بنكمل بالأساسيات */
  }
  const urls = Array.from(new Set([...CORE, ...(Array.isArray(list) ? list : [])]));
  await Promise.all(urls.map((url) => cache.add(url).catch(() => undefined)));
}

self.addEventListener("install", (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(RUNTIME).then((cache) => cache.put(request, copy)).catch(() => undefined);
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request, { ignoreSearch: true });
          if (cached) return cached;
          const shell = await caches.match(ROOT);
          return shell || Response.error();
        }),
    );
    return;
  }

  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then((cached) => {
      const network = fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(RUNTIME).then((cache) => cache.put(request, copy)).catch(() => undefined);
          }
          return response;
        })
        .catch(() => cached || Response.error());
      return cached || network;
    }),
  );
});
