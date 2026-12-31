// Service worker do Minha Grana.
// Guarda uma cópia do app (só a página, nunca os seus dados) para abrir rápido e com internet fraca.
// Tenta a internet primeiro, para as atualizações chegarem na hora, e usa a cópia só se a rede falhar.
const CACHE = 'minha-grana-v1';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icones/icon-192.png', 'icones/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

// Apaga só as cópias antigas deste app: outros apps no mesmo endereço (ex.: Meu Treino) têm as deles.
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('minha-grana-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const isApp = url.origin === self.location.origin;
  const isLib = ['cdn.jsdelivr.net', 'cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com'].includes(url.hostname);
  if (!isApp && !isLib) return; // Supabase: direto na rede, sem cópia.
  e.respondWith(
    fetch(req)
      .then(res => {
        if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
        return res;
      })
      .catch(() => caches.open(CACHE).then(c => c.match(req, { ignoreSearch: true }).then(r => r || (req.mode === 'navigate' ? c.match('index.html') : undefined))))
      .then(r => r || Response.error())
  );
});
