// Lets the bird guide open without internet. Pictures are stored by guia.js, which can show progress.
const PAGINA = 'aves-pagina-v1';
const ARQUIVOS = ['./', 'guia.css', 'guia.js', 'aves.json', 'manifest.webmanifest'];

self.addEventListener('install', e => e.waitUntil(
  caches.open(PAGINA).then(c => c.addAll(ARQUIVOS.map(a => new Request(a, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('aves-pagina-') && k !== PAGINA).map(k => caches.delete(k)))).then(() => self.clients.claim())));

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), raiz = new URL('./', self.location).pathname;
  if (e.request.method !== 'GET' || u.origin !== self.location.origin || !u.pathname.startsWith(raiz)) return;
  const nome = u.pathname.slice(raiz.length);
  if (nome.startsWith('img/')) {
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
  } else if (nome.startsWith('fotos/')) {   // photos are kept once somebody has looked at them
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(n => { if (n.ok) { const c = n.clone(); e.waitUntil(caches.open('aves-fotos').then(x => x.put(e.request, c))); } return n; })));
  } else if (ARQUIVOS.includes(nome || './')) {
    // open at once from the saved copy and refresh it in the background, so a weak signal never blocks the page
    const chave = new URL(nome || './', self.location).href;
    const rede = fetch(chave, { cache: 'no-cache' }).then(async r => { if (r.ok) await (await caches.open(PAGINA)).put(chave, r.clone()); return r; });
    e.waitUntil(rede.catch(() => {}));
    e.respondWith(caches.open(PAGINA).then(c => c.match(chave)).then(r => r || rede));
  }
});
