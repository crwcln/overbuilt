/* Makes Overbuilt open without internet. It tries the newest version first and falls back to the saved copy.
   It never touches /api or other websites, so nothing private is stored here. */
const V = 'overbuilt-v6', SHELL = ['/', '/index.html', '/app.js', '/plan.js', '/torque.js', '/track.js', '/account.js', '/config.js', '/vendor/firebase.js', '/saira.woff2', '/saira-italic.woff2', '/manifest.webmanifest', '/icons/icon-192.png'], BIG = /^\/(model|icons)\/|\.woff2$/;
addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' }))))); skipWaiting(); });
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== V && n.startsWith('overbuilt-')).map(n => caches.delete(n)))).then(() => clients.claim())));
addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/') || r.headers.has('authorization')) return;
  const key = r.mode === 'navigate' ? '/index.html' : u.pathname, keep = async a => { if (a.ok && a.type === 'basic') await (await caches.open(V)).put(key, a.clone()); return a; }, saved = () => caches.match(key, { cacheName: V });
  if (BIG.test(u.pathname)) return e.respondWith(saved().then(a => a || fetch(r).then(keep)));
  e.respondWith((async () => { const net = fetch(r).then(keep); net.catch(() => {}); const old = await saved(); if (!old) return net; return Promise.race([net.catch(() => old), new Promise(ok => setTimeout(ok, 3500, old))]); })());
});
