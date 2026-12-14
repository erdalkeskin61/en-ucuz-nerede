/**
 * Service worker (PWA) — 2026-10-28.
 *
 * Amaç: uygulama kabuğunu zayıf bağlantıda hızlı açmak. Fiyat verisi ASLA
 * önbelleğe alınmaz (bayat fiyat yanıltıcı olur).
 *
 * Strateji (v2 — düzeltme):
 *  - HTML, JS, CSS, JSON: **network-first**. Önceki sürüm cache-first idi ve
 *    güncelleme yayınlandığında tarayıcı ESKİ app.js'i çalıştırmaya devam ediyordu
 *    (2026-10-28: yeni eklenen `sepetDevamEt` fonksiyonu "tanımsız" görünüyordu).
 *    Ağ varsa her zaman taze kod gelir; ağ yoksa önbellekten açılır (çevrimdışı çalışır).
 *  - Görseller/vendor kütüphanesi: cache-first (nadiren değişir, bant genişliği önemli).
 *  - `/api/*`: hiç önbelleklenmez.
 */
const SURUM = 'eun-v39';
const KABUK_DOSYALARI = [
  '/style.css',
  '/para.js',
  '/i18n-global.js',
  '/app.js',
  '/tarayici.js',
  '/erisim.js',
  '/tema.js',
  '/pwa-install.js',
  '/stl-hizli.js',
  '/stlParser.js',
  '/stlMaliyet.js',
  '/sepet.js',
  '/sepetHesap.js',
  '/manifest.json',
  '/logo-nav.png',
  '/logo.png',
  '/ikon-192.png',
  // Grafik kütüphanesi artık yerel (2026-10-28): CDN yok, çevrimdışı da çalışır.
  '/vendor/chart.umd.min.js',
];

/** Ağdan taze kod gelmesi gereken yollar (network-first). */
function tazeOlmali(pathname) {
  return pathname === '/' ||
    /\.(?:html|js|css|json)$/i.test(pathname) && !pathname.startsWith('/vendor/');
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SURUM)
      .then((cache) => cache.addAll(KABUK_DOSYALARI.map(u => new Request(u, { cache: 'reload' }))))
      .catch(() => { /* bir dosya yoksa kurulum yine de tamamlansın */ })
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((anahtarlar) => Promise.all(
        anahtarlar.filter(k => k !== SURUM).map(k => caches.delete(k)),
      ))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const istek = event.request;
  if (istek.method !== 'GET') return;

  const url = new URL(istek.url);
  if (url.origin !== self.location.origin) return;

  // API ve iş uçları: her zaman ağ (fiyat bayatlamasın)
  if (url.pathname.startsWith('/api/')) return;

  // Sayfa gezintisi (navigate): redirect: 'manual' ZORUNLU!
  // Aksi halde sunucunun 302 dil yönlendirmesi (`/` → `/en`) SW içinde izlenip
  // `redirected: true` döner ve Chrome `ERR_FAILED` ile sayfayı düşürür.
  if (istek.mode === 'navigate') {
    const agIstegi = new Request(istek.url, {
      cache: 'no-cache',
      credentials: istek.credentials,
      redirect: 'manual',
    });
    event.respondWith(
      fetch(agIstegi)
        .then((yanit) => {
          if (yanit && yanit.status === 200 && !yanit.redirected && yanit.type === 'basic') {
            const kopya = yanit.clone();
            caches.open(SURUM).then(c => c.put(istek, kopya)).catch(() => {});
          }
          return yanit;
        })
        .catch(() => caches.match(istek).then((r) => {
          if (r && !r.redirected) return r;
          return new Response(
            '<!doctype html><html lang="tr"><meta charset="utf-8"><title>Bağlantı geçici olarak kesildi — Baskı Hesap</title><body style="font-family:system-ui,sans-serif;padding:40px 20px;text-align:center;color:#0f172a"><h2>Bağlantı geçici olarak kesildi</h2><p>Sunucuya şu an erişilemedi. Lütfen sayfayı yenileyin.</p><button onclick="location.reload()" style="padding:10px 18px;border-radius:8px;border:1px solid #cbd5e1;cursor:pointer;font-weight:600">Sayfayı Yenile</button></body></html>',
            { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } },
          );
        })),
    );
    return;
  }

  // Kod/CSS/JSON: network-first (disk önbelleğinden eski dosya gelmesin; ETag doğrulaması zorunlu)
  if (tazeOlmali(url.pathname)) {
    const tazeIstek = new Request(istek.url, { cache: 'no-cache', credentials: istek.credentials });
    event.respondWith(
      fetch(tazeIstek)
        .then((yanit) => {
          if (yanit && yanit.status === 200 && !yanit.redirected) {
            const kopya = yanit.clone();
            caches.open(SURUM).then(c => c.put(istek, kopya)).catch(() => {});
          }
          return yanit;
        })
        .catch(() => caches.match(istek).then(r => r || new Response('', { status: 503 }))),
    );
    return;
  }

  // Görsel / vendor: cache-first + arka planda tazeleme
  event.respondWith(
    caches.match(istek).then((onbellek) => {
      const agdan = fetch(istek)
        .then((yanit) => {
          if (yanit && yanit.status === 200 && !yanit.redirected) {
            const kopya = yanit.clone();
            caches.open(SURUM).then(c => c.put(istek, kopya)).catch(() => {});
          }
          return yanit;
        })
        .catch(() => onbellek || new Response('', { status: 504 }));
      return onbellek || agdan;
    }),
  );
});

/* ================= 🔔 Web Push (2026-11-01) =================
 *
 * Sunucu `web-push` ile VAPID imzalı bildirim gönderir; burada yalnızca gösterim
 * ve tıklama yönetilir. Tıklamada açık bir sekme varsa ona odaklanılır, yoksa
 * bildirimin `data.url` adresi yeni sekmede açılır.
 */

self.addEventListener('push', (event) => {
  let veri = {};
  try {
    veri = event.data ? event.data.json() : {};
  } catch {
    veri = { title: 'Baskı Hesap', body: event.data ? event.data.text() : '' };
  }

  const baslik = String(veri.title || 'Baskı Hesap').slice(0, 120);
  const govde = String(veri.body || '').slice(0, 240);
  const url = String(veri.url || '/');

  event.waitUntil(
    self.registration.showNotification(baslik, {
      body: govde,
      icon: veri.icon || '/ikon-192.png',
      badge: veri.badge || '/ikon-192.png',
      tag: veri.tag || 'eun-fiyat',
      renotify: false,
      data: { url, ...(veri.data || {}) },
      vibrate: [80, 40, 80],
    }).catch(() => {
      // Görsel yüklenemezse ikonsuz göster (bildirim kaybolmasın).
      return self.registration.showNotification(baslik, { body: govde, data: { url }, tag: veri.tag || 'eun-fiyat' });
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const hedef = event.notification?.data?.url || '/';
  let hedefUrl;
  try {
    hedefUrl = new URL(hedef, self.location.origin);
  } catch {
    hedefUrl = new URL('/', self.location.origin);
  }
  // Güvenlik: yalnızca http(s) hedeflerine izin ver (javascript:/data: yok).
  if (!/^https?:$/.test(hedefUrl.protocol)) hedefUrl = new URL('/', self.location.origin);

  event.waitUntil((async () => {
    const ayniOrigin = hedefUrl.origin === self.location.origin;

    // 1) Uygulama sekmesi açıksa ona odaklan (aynı origin hedefte doğrudan
    //    ürün sayfasına götür). Mağaza dış linkiyse yeni sekmede açılır.
    if (ayniOrigin) {
      const istemciler = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const istemci of istemciler) {
        try {
          if (new URL(istemci.url).origin !== self.location.origin) continue;
          await istemci.focus();
          if ('navigate' in istemci) await istemci.navigate(hedefUrl.href);
          return;
        } catch { /* sonraki istemci */ }
      }
    }

    // 2) Açık sekme yoksa (veya hedef mağaza linkiyse) doğrudan aç.
    await self.clients.openWindow(hedefUrl.href);
  })());
});

// Push aboneliği tarayıcı tarafından yenilenirse sunucuya haber ver.
self.addEventListener('pushsubscriptionchange', (event) => {
  event.waitUntil((async () => {
    try {
      const yeni = await self.registration.pushManager.subscribe(event.oldSubscription?.options || { userVisibleOnly: true });
      await fetch('/api/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subscription: yeni.toJSON() }),
      });
    } catch { /* sessizce geç; kullanıcı yeniden açabilir */ }
  })());
});
