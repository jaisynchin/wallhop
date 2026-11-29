// Offline cache for 跳墙闯关. Bump VERSION when you upload a new index.html so phones pick it up.
// questions.js and files in shop/ (items.js, graphics) are fetched fresh whenever online, so editing them needs no VERSION bump.
const VERSION = 'wallhop-v23';
const CORE = ['./', './index.html', './manifest.webmanifest', './apple-180.png', './icon-192.png', './icon-512.png', './items.js', './maskable-512.png', './mat-concrete.png', './mat-cutstone.png', './mat-door.png', './mat-glass.png', './mat-gravel.png', './mat-marble.png', './mat-window.png', './plaid-icon.png', './plaid-shirt.png', './questions.js'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => Promise.all(CORE.map(u => c.add(u).catch(() => null)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // game page: network first (gets updates), fall back to cache when offline
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(r => { const copy = r.clone(); caches.open(VERSION).then(c => c.put('./index.html', copy)); return r; })
      .catch(() => caches.match('./index.html')));
    return;
  }
  // store items + pictures: network first so edits show up, cache when offline
  if (url.origin === location.origin && (url.pathname.includes('/shop/')||/(questions|items)\.js$|\.png$/.test(url.pathname))) {
    const plain = url.origin + url.pathname;
    e.respondWith(fetch(req, { cache: 'no-store' }).then(r => { if (r && r.ok) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(plain, copy)); } return r; })
      .catch(() => caches.match(plain, { ignoreSearch: true })));
    return;
  }
  // everything else (icons, Google Fonts): cache first, then network, and keep a copy
  if (url.origin === location.origin || /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
      if (r && (r.ok || r.type === 'opaque')) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return r;
    })));
  }
});
