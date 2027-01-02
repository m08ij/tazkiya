// يفتح المنصة فورًا ويُبقي الدروس متاحة بلا إنترنت. رقم النسخة يأتي من index.html.
const V = new URL(location).searchParams.get('v'), SHELL = 'tz-' + V, FONTS = 'tz-fonts', CARDS = 'tz-cards';
const FILES = ['./', 'icon.svg', 'icons/192.png', 'manifest.webmanifest', 'data/cards.json', ...['css/app.css', 'js/course.js', 'js/ayat.js', 'js/art.js', 'js/app.js', 'js/extra.js', 'js/daily.js', 'js/class.js', 'js/vendor/supabase.js'].map(f => f + '?v=' + V)];
addEventListener('install', e => e.waitUntil(caches.open(SHELL).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('tz-') && k !== SHELL && k !== FONTS && k !== CARDS).map(k => caches.delete(k)))).then(() => clients.claim())));
const keep = (name, req, res) => { if (res.ok) { const c = res.clone(); caches.open(name).then(x => x.put(req, c)).catch(() => {}); } return res; };
addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET') return;
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) { e.respondWith(caches.match(r).then(h => h || fetch(r).then(x => keep(FONTS, r, x)))); return; }
  // البطاقات: المحفوظة أولًا ثم تُحدَّث في الخلفية، ويبقى آخر أربعين منها
  if (u.hostname === 'lh3.googleusercontent.com' && r.destination === 'image') { e.respondWith(caches.open(CARDS).then(async c => { const h = await c.match(r), net = fetch(r).then(async x => { if (x.ok) { await c.delete(r); await c.put(r, x.clone()); const ks = await c.keys(); for (const k of ks.slice(0, Math.max(0, ks.length - 40))) await c.delete(k); } return x; }); if (h) { e.waitUntil(net.catch(() => {})); return h; } return net; })); return; }
  if (u.origin !== location.origin || !u.pathname.startsWith(new URL(registration.scope).pathname)) return;
  // الصفحة من الشبكة أولًا ليصل كل تحديث، ومن المخزن إن انقطعت أو أبطأت
  if (r.mode === 'navigate') { const net = fetch(r).then(x => keep(SHELL, './', x)); net.catch(() => {}); e.respondWith(Promise.race([net, new Promise((_, no) => setTimeout(no, 4000))]).catch(() => caches.match('./').then(h => h || net))); return; }
  if (/\/cards\/\w+\.webp$/.test(u.pathname)) { e.respondWith(caches.match(r).then(h => h || fetch(r).then(x => keep(CARDS, r, x)))); return; }
  e.respondWith(caches.match(r).then(h => h || fetch(r)));
});
