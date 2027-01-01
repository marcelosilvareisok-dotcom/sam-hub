/* HUB — service worker (PWA + offline)
   Guarda a casca do site e as caixinhas já vistas, para abrir e navegar
   no que já carregou mesmo sem internet.
   NÃO guarda dados privados (login, painel, membros, sugestões):
   isso sempre vem da rede e precisa de internet. */
const VERSION = 'sam-hub-v23';
const SHELL_CACHE = `${VERSION}-shell`;
const RUNTIME_CACHE = `${VERSION}-runtime`;
const DATA_CACHE = `${VERSION}-data`;

const PRECACHE = [
  '/',
  '/termos',
  '/por-dentro',
  '/offline.html',
  '/manifest.webmanifest',
  '/icons/hub-icon-192-v2.png',
  '/icons/hub-icon-512-v2.png',
  '/icons/hub-maskable-512-v2.png',
  '/icons/hub-apple-touch-v2.png',
  '/icons/hub-splash-v3.png',
  '/hub-share-v3.png',
  '/favicon-v2.ico',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

async function networkFirst(request, cacheName, fallbackUrl) {
  const cache = await caches.open(cacheName);
  try {
    const response = await fetch(request);
    if (response && response.ok) cache.put(request, response.clone());
    return response;
  } catch (err) {
    const cached = await cache.match(request, { ignoreSearch: true });
    if (cached) return cached;
    if (fallbackUrl) {
      const fallback = await caches.match(fallbackUrl);
      if (fallback) return fallback;
    }
    throw err;
  }
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response && (response.ok || response.type === 'opaque')) {
    cache.put(request, response.clone());
  }
  return response;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return; // login, sugestões etc.: sempre rede

  const url = new URL(request.url);
  const sameOrigin = url.origin === self.location.origin;

  // Caixinhas já vistas: rede primeiro, cópia guardada sem internet.
  if (sameOrigin && url.pathname === '/api/boxes') {
    event.respondWith(networkFirst(request, DATA_CACHE));
    return;
  }

  // Outras APIs (auth, painel, membros, sugestões): nunca guardar.
  if (sameOrigin && url.pathname.startsWith('/api/')) return;

  // Navegação entre páginas: rede primeiro; sem internet, a página
  // guardada ou o aviso offline elegante.
  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request, SHELL_CACHE, '/offline.html'));
    return;
  }

  // Arquivos do site (JS/CSS/ícones/imagens) e fontes: cache primeiro.
  const isStatic = sameOrigin && (
    url.pathname.startsWith('/_next/static/') ||
    url.pathname.startsWith('/icons/') ||
    /\.(?:css|js|png|jpg|jpeg|webp|svg|ico|woff2?)$/.test(url.pathname)
  );
  const isFont = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (isStatic || isFont) {
    event.respondWith(cacheFirst(request, RUNTIME_CACHE));
  }
});
