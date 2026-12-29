const SHELL = 'idk-shell-v1';
const API = 'idk-api-v1';
const API_PATTERNS = [
  /\/api\/tickets\/mine/,
  /\/api\/events\/public/,
  /^.*\/api\/events\/[0-9a-f-]{36}$/,
  /\/api\/events\/[0-9a-f-]{36}\/availability/,
];

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== SHELL && k !== API).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (!url.pathname.startsWith('/api/')) return;
  if (!API_PATTERNS.some((p) => p.test(url.pathname))) return;

  e.respondWith(
    fetch(req)
      .then((resp) => {
        if (resp.ok) {
          const clone = resp.clone();
          caches.open(API).then((c) => c.put(req, clone));
        }
        return resp;
      })
      .catch(() =>
        caches.match(req).then(
          (cached) =>
            cached ||
            new Response('{"error":"offline"}', { status: 503, headers: { 'Content-Type': 'application/json' } })
        )
      )
  );
});
