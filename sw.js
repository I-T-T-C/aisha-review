// يحفظ التطبيق كاملًا ليعمل دون إنترنت. غيّر رقم الإصدار عند تعديل أي ملف.
const CACHE = 'aisha-v2';
const FILES = ['./', 'index.html', 'app.css', 'data.js', 'art.js', 'app.js', 'baloo.woff2', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-maskable.png'];
// كل ملف يُنزَّل حتى 4 مرات، حتى لا يفسد انقطاع لحظي في الشبكة حفظ التطبيق
const grab = async (c, f, n = 1) => {
  try {
    const r = await fetch(new Request(f, { cache: 'reload' }));
    if (!r.ok) throw new Error(f + ' ' + r.status);
    await c.put(f, r);
  } catch (e) {
    if (n >= 4) throw e;
    await new Promise(r => setTimeout(r, n * 1200));
    return grab(c, f, n + 1);
  }
};
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(f => grab(c, f)))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('aisha-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request)));
});
