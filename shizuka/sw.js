/* sw.js — 静家 を電波のない所でも開けるように。
   記録はすべて端末内（localStorage）。SW はアプリの殻だけをキャッシュします。 */
const CACHE = "shizuka-v2";
const ASSETS = [
  "./",
  "./index.html",
  "./css/zen.css",
  "./js/store.js",
  "./js/parser.js",
  "./js/voice.js",
  "./js/app.js",
  "./manifest.webmanifest",
  "./icons/icon.svg",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const { request } = e;
  if (request.method !== "GET") return;
  // ネット優先・失敗したらキャッシュ（更新を取りこぼさない）。フォントも含めて控えめにキャッシュ。
  e.respondWith(
    fetch(request)
      .then((res) => {
        const copy = res.clone();
        if (res.ok && (request.url.startsWith(self.location.origin) || request.url.includes("fonts.g"))) {
          caches.open(CACHE).then((c) => c.put(request, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(request).then((hit) => hit || caches.match("./index.html")))
  );
});
