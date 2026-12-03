// Basit çevrimdışı destek. Yalnızca bu sitenin kendi dosyalarını önbelleğe alır.
// Sürüm değişince eski önbellek silinir.
const SURUM = 'kemirgen-anatomi-v5';

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((adlar) => Promise.all(adlar.filter((a) => a !== SURUM).map((a) => caches.delete(a))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const istek = e.request;
  if (istek.method !== 'GET' || new URL(istek.url).origin !== self.location.origin) return;

  // Sayfalar ve 3D modeller (adları sabit): önce ağ (güncel içerik), çevrimdışıysa önbellek.
  const modelMi = new URL(istek.url).pathname.includes('/modeller/');
  if (istek.mode === 'navigate' || modelMi) {
    e.respondWith(
      fetch(istek)
        .then((yanit) => {
          const kopya = yanit.clone();
          caches.open(SURUM).then((c) => c.put(istek, kopya));
          return yanit;
        })
        .catch(() =>
          caches
            .match(istek)
            .then((y) => y || (modelMi ? Response.error() : caches.match(self.registration.scope))),
        ),
    );
    return;
  }

  // Derlenmiş dosyalar (adları içerik özetli): önce önbellek.
  e.respondWith(
    caches.match(istek).then(
      (y) =>
        y ||
        fetch(istek).then((yanit) => {
          if (yanit.ok) {
            const kopya = yanit.clone();
            caches.open(SURUM).then((c) => c.put(istek, kopya));
          }
          return yanit;
        }),
    ),
  );
});
