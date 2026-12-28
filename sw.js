/* Service worker ASTRA Formazione – © 2026 dr. Jonathan D'Eugenio */
const V = 'astra-v44';
const BASE = ['./', './index.html', './manifest.webmanifest', './assets/app.css', './assets/app.js', './assets/data.js', './assets/listino.js', './assets/foto.js', './fonts/Inter-400.woff2', './fonts/Inter-600.woff2', './fonts/InterTight-800.woff2',
  './loghi/astra_logo.svg', './loghi/aifos_logo.svg', './loghi/jd_logo_petrolio.svg', './app/icon-192.png', './app/qr-app.svg'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(BASE)).then(() => self.skipWaiting())); });
/* le pagine aperte si ricaricano solo quando si passa da una versione precedente, non alla prima visita */
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => k.filter(x => x.startsWith('astra-') && x !== V)).then(v => Promise.all(v.map(x => caches.delete(x))).then(() => self.clients.claim()).then(() => v.length ? self.clients.matchAll({ type: 'window' }) : [])).then(cs => cs.forEach(c => c.navigate(c.url).catch(() => {})))); });
/* conserva la risposta per l'uso senza rete: la copia va fatta subito, prima che la pagina la legga */
const tieni = (e, r, res) => { if (res.ok && res.status !== 206) { const copia = res.clone(); const p = caches.open(V).then(c => c.put(r, copia)).catch(() => {}); try { e.waitUntil(p); } catch (x) {} } return res; };
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== location.origin) return;
  if (/\.(jpg|png|svg|webp|woff2)$/.test(u.pathname)) {
    e.respondWith(caches.open(V).then(c => c.match(r).then(m => m || fetch(r).then(res => { if (res.ok) c.put(r, res.clone()); return res; }))));
  } else {
    e.respondWith(fetch(r).then(res => tieni(e, r, res)).catch(() => caches.match(r).then(m => m || caches.match(r, { ignoreSearch: true })).then(m => m || (r.mode === 'navigate' ? caches.match('./index.html') : Response.error()))));
  }
});
