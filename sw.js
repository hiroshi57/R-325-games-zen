// 簡易オフラインキャッシュ
const CACHE = "pocket-games-v1";
const ASSETS = [
  "./index.html",
  "./config.js",
  "./manifest.json",
  "./icon.svg",
  "./merge2048.html",
  "./fruit-merge.html",
  "./flap.html",
  "./snake.html",
  "./block-drop.html",
  "./match3.html",
  "./idle-clicker.html",
  "./breakout.html",
  "./mines.html",
  "./stack-tower.html"
];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});
self.addEventListener("fetch", (e) => {
  e.respondWith(
    caches.match(e.request).then((hit) => hit || fetch(e.request).catch(() => caches.match("./index.html")))
  );
});
