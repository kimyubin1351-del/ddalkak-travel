// ============================================================
// 딸깍여행 V2.0 — Service Worker (오프라인 캐시)
// ------------------------------------------------------------
// 전략: 같은 출처(same-origin) GET 요청은 network-first,
//       네트워크가 없으면 캐시에서 응답합니다. (항상 최신 파일 우선)
//       외부 링크(네이버/카카오 지도 등)는 가로채지 않습니다.
// ============================================================

// r2: Pretendard 폰트 적용 + 한눈에 보기 UI 개편 (이전 캐시 무효화)
const CACHE_NAME = 'ddalkak-travel-v2.0-r2';

const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './config.js',
  './css/styles.css',
  './js/app.js',
  './js/data/sampleData.js',
  './js/services/dataProvider.js',
  './js/services/links.js',
  './js/services/planner.js',
  './js/services/scoring.js',
  './js/services/storage.js',
  './js/services/mapAdapter.js',
  './js/ui/components.js',
  './assets/hero.png',
  './assets/healing.png',
  './assets/gourmet.png',
  './assets/activity.png',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/apple-touch-icon.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(function (cache) { return cache.addAll(APP_SHELL); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE_NAME; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  const req = event.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(req).then(function (res) {
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(CACHE_NAME).then(function (cache) { cache.put(req, copy); }).catch(function () {});
      }
      return res;
    }).catch(function () {
      return caches.match(req, { ignoreSearch: true }).then(function (hit) {
        if (hit) return hit;
        if (req.mode === 'navigate') return caches.match('./index.html');
        return new Response('오프라인 상태입니다.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
      });
    })
  );
});
