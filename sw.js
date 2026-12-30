// Cotejos GNP — funcionamiento sin conexión.
// Guarda la app en el dispositivo para abrirla sin internet.
// Los documentos se procesan en el equipo: nunca se suben ni se guardan.
const CACHE = 'cotejos-gnp-v5';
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
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== 'cotejos-compartidos').map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  // Documentos compartidos hacia la app desde el menú Compartir del sistema:
  // se guardan un momento en el dispositivo y la app los acomoda al abrir.
  if (event.request.method === 'POST' && new URL(event.request.url).pathname.endsWith('/compartir')) {
    event.respondWith((async () => {
      try {
        const datos = await event.request.formData();
        const archivos = datos.getAll('archivos').filter((a) => a && a.size > 0);
        const cache = await caches.open('cotejos-compartidos');
        for (let i = 0; i < archivos.length; i++) {
          const a = archivos[i];
          await cache.put('./compartido-' + i, new Response(a, {
            headers: {
              'x-nombre': encodeURIComponent(a.name || ('documento-' + (i + 1))),
              'x-tipo': a.type || ''
            }
          }));
        }
      } catch (e) { /* la app abre de todos modos */ }
      return Response.redirect(new URL('./?compartido=1', self.location.href).href, 303);
    })());
    return;
  }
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
