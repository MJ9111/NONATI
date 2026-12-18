/* NONATI — service worker: يخزّن ملفات اللعبة لتعمل دون إنترنت، ويسلّم التنبيهات المجدولة */
const CACHE = 'nonati-v4';
const NOTE_CACHE = 'nonati-notify';
const ASSETS = [
  './', './index.html', './manifest.webmanifest', './css/style.css',
  './js/config.js', './js/sprites.js', './js/audio.js', './js/engine.js', './js/storage.js',
  './js/scene.js', './js/minigames.js', './js/achievements.js', './js/notify.js', './js/share.js', './js/backup.js', './js/store.js',
  './js/ui.js', './js/main.js',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== NOTE_CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// الشبكة أولاً (لتصل التحديثات فوراً)، والنسخة المخزّنة عند انقطاع الإنترنت
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(hit => hit || caches.match('./index.html')))
  );
});

// ===== التنبيهات المجدولة =====
const SCHEDULE_URL = './__nonati_schedule.json';
async function readSchedule() {
  const c = await caches.open(NOTE_CACHE);
  const r = await c.match(SCHEDULE_URL);
  return r ? r.json() : [];
}
async function writeSchedule(list) {
  const c = await caches.open(NOTE_CACHE);
  await c.put(SCHEDULE_URL, new Response(JSON.stringify(list), { headers: { 'content-type': 'application/json' } }));
}
async function deliverDue() {
  const list = await readSchedule(), now = Date.now();
  const due = list.filter(n => n.at <= now), rest = list.filter(n => n.at > now);
  for (const n of due) {
    await self.registration.showNotification(n.title, { body: n.body, tag: n.tag, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', lang: 'ar', dir: 'rtl', renotify: true });
  }
  await writeSchedule(rest);
}
self.addEventListener('message', e => {
  if (e.data && e.data.type === 'schedule') e.waitUntil(writeSchedule(e.data.list || []));
});
self.addEventListener('periodicsync', e => {
  if (e.tag === 'nonati-check') e.waitUntil(deliverDue());
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    const open = list.find(c => 'focus' in c);
    return open ? open.focus() : self.clients.openWindow('./');
  }));
});
