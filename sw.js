// ============================================================================
// SemiLab — PWA Service Worker (Network-First + 오프라인 캐시 폴백)
// 새 파일 업로드 시 항상 최신 화면을 우선 표시하고, 인터넷이 끊겼을 때 캐시로 작동합니다.
// ============================================================================

const CACHE_NAME = 'semilab-pwa-v1';
const PRECACHE_ASSETS = [
  './',
  './index.html',
  './tycoon.html',
  './invest.html',
  './market.html',
  './valuechain.html',
  './tools.html',
  './circuit.html',
  './chips.html',
  './guide.html',
  './quiz.html',
  './research.html',
  './style.css',
  './app.js',
  './live.js',
  './tycoon.js',
  './invest.js',
  './market.js',
  './circuit.js',
  './chips.js',
  './live_market.json',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_ASSETS))
      .catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // 외부 API(환율·방문자 카운터 등)는 캐시하지 않고 네트워크 직접 호출
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(req)
      .then((networkResp) => {
        if (networkResp && networkResp.status === 200) {
          const respClone = networkResp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, respClone)).catch(() => {});
        }
        return networkResp;
      })
      .catch(() => caches.match(req).then((cached) => cached || caches.match('./index.html')))
  );
});
