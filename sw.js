// Cotejos GNP — funcionamiento sin conexión.
// Guarda la app en el dispositivo para abrirla sin internet.
// Los documentos se procesan en el equipo: nunca se suben ni se guardan.
const CACHE = 'cotejos-gnp-v4';
const ARCHIVOS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192-v3.png',
  './icon-512-v3.png',
  './apple-touch-icon-v3.png',
  './favicon.ico'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(ARCHIVOS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then((guardado) => {
      const red = fetch(event.request)
        .then((respuesta) => {
          if (respuesta && respuesta.ok && new URL(event.request.url).origin === self.location.origin) {
            const copia = respuesta.clone();
            caches.open(CACHE).then((cache) => cache.put(event.request, copia));
          }
          return respuesta;
        })
        .catch(() => guardado);
      return guardado || red;
    })
  );
});
