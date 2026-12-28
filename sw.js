/* Satzbuch service worker.
   Each version is cached as one complete set, so old and new files never mix.
   A new version is loaded fresh from the network (bypassing the HTTP cache) and
   the page reloads once when it takes over. */
const CACHE = 'satzbuch-v37';
const PICS = 'satzbuch-bilder-1', PICS_MAX = 260; // Übungsbilder und Videos (js/bilder.js): eigener Speicher, bleibt bei neuen Fassungen erhalten
const ASSETS = [
  './', 'index.html', 'styles.css', 'guides.js', 'catalog.js', 'js/anfang.js', 'js/core.js', 'js/pruefen.js', 'js/planrules.js', 'js/load.js', 'js/figure.js', 'js/bilder.js', 'js/training.js', 'js/ziele.js', 'js/nutrition.js', 'js/rezepte.js', 'js/essensplan.js', 'js/body.js', 'js/fragen.js', 'js/profile.js', 'js/onboard.js', 'js/account.js', 'js/chat.js', 'js/begriffe.js', 'js/home.js', 'js/nav.js', 'js/push.js', 'js/main.js',
  'vendor/zxing.min.js', 'data/bls.json', 'data/alltag.json', 'manifest.webmanifest',
  'icons/icon.svg', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('satzbuch-') && k !== CACHE && k !== PICS).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Product lookups always go to the network.
  if (url.hostname.endsWith('openfoodfacts.org')) return;

  // Exercise pictures and clips: kept after the first load, so they also work offline. Ranges (a video tag asking the server itself) pass through.
  if (url.origin === self.location.origin && url.pathname.includes('/satzbuch-bilder/')) {
    if (req.headers.has('range')) return;
    event.respondWith(caches.open(PICS).then(async (cache) => {
      const hit = await cache.match(req.url);
      if (hit) return hit;
      const res = await fetch(req.url);
      if (res.status === 200) cache.put(req.url, res.clone()).then(() => cache.keys()).then((l) => Promise.all(l.slice(0, Math.max(0, l.length - PICS_MAX)).map((k) => cache.delete(k)))).catch(() => { /* storage full */ });
      return res;
    }));
    return;
  }

  // App files: always from this version's cache; anything else from the network.
  if (url.origin === self.location.origin) {
    event.respondWith(caches.open(CACHE).then(async (cache) => {
      const key = req.mode === 'navigate' ? 'index.html' : req;
      const hit = await cache.match(key, { ignoreSearch: true });
      if (hit) return hit;
      try {
        // Not part of this version: ask the server, never a stale browser-cache copy.
        return await fetch(req.mode === 'navigate' ? req : new Request(req, { cache: 'no-cache' }));
      } catch (e) {
        return (await cache.match('index.html')) || Response.error();
      }
    }));
    return;
  }

  // Fonts: cache after the first load.
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(caches.open(CACHE).then(async (cache) => {
      const hit = await cache.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone());
      return res;
    }));
  }
});

/* Benachrichtigungen (js/push.js): {t: Titel, b: Text, v: Ansicht, k: Art}. Es muss immer etwas erscheinen,
   sonst nimmt das iPhone der App die Erlaubnis wieder weg. Gleiche Art ersetzt die alte Nachricht. */
self.addEventListener('push', (event) => {
  let d = {}; try { d = event.data.json() || {}; } catch (e) { /* ohne lesbaren Inhalt */ }
  event.waitUntil(self.registration.showNotification(d.t || 'Satzbuch', { body: d.b || 'Schau kurz in die App.', tag: d.k || 'satzbuch', renotify: true, icon: 'icons/icon-192.png', lang: 'de', data: { view: d.v || 'start' } }));
});
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const view = (event.notification.data || {}).view || 'start';
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    const open = list.find((c) => c.url.startsWith(self.registration.scope));
    if (!open) return self.clients.openWindow('./#' + view);
    open.postMessage({ type: 'oeffnen', view });
    return open.focus();
  }));
});
