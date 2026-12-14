/**
 * Tema degistirici (2026-10-30)
 *
 * AyDinlik / karanlik tema arasinda gecis yapar, tercihi localStorage'da tutar.
 * Ilk boyamadan once <head> icindeki kucuk betik ayni anahtari okuyarak beyaz
 * parlama (FOUC) olusmasini engeller.
 *
 * Not: Bazi WebView/gomulu motorlar `data-theme` degisince devralinan CSS
 * degiskenlerini aninda yeniden hesaplamaz. Bu yuzden stil dosyasi yeniden
 * baglanarak zorunlu restyle yapilir (yalnizca tema degisiminde, maliyeti yok).
 */
(function temaBaslat() {
  // Savunma katmanı: sunucu şablonunda betik özniteliği değişse bile URL önekine (/en, /fr, /ja, /ru, /it)
  // göre BASKI_HESAP_ORTAM her zaman kendi ülkesinin pazar ve para biriminde başlasın.
  if (typeof window !== 'undefined' && !window.BASKI_HESAP_ORTAM && typeof location !== 'undefined') {
    const p = String(location.pathname || '');
    if (p === '/en' || p.startsWith('/en/')) {
      window.BASKI_HESAP_ORTAM = { dil: 'en', market: 'us', currency: 'USD', yerel: 'en-US', tabanYol: '/en', maliyetYolu: '/en/cost-calculator', sepetYolu: '/en/basket' };
    } else if (p === '/fr' || p.startsWith('/fr/')) {
      window.BASKI_HESAP_ORTAM = { dil: 'fr', market: 'fr', currency: 'EUR', yerel: 'fr-FR', tabanYol: '/fr', maliyetYolu: '/fr/calculateur-cout', sepetYolu: '/fr/panier' };
    } else if (p === '/ja' || p.startsWith('/ja/')) {
      window.BASKI_HESAP_ORTAM = { dil: 'ja', market: 'jp', currency: 'JPY', yerel: 'ja-JP', tabanYol: '/ja', maliyetYolu: '/ja/cost-calculator', sepetYolu: '/ja/basket' };
    } else if (p === '/ru' || p.startsWith('/ru/')) {
      window.BASKI_HESAP_ORTAM = { dil: 'ru', market: 'ru', currency: 'RUB', yerel: 'ru-RU', tabanYol: '/ru', maliyetYolu: '/ru/cost-calculator', sepetYolu: '/ru/basket' };
    } else if (p === '/it' || p.startsWith('/it/')) {
      window.BASKI_HESAP_ORTAM = { dil: 'it', market: 'it', currency: 'EUR', yerel: 'it-IT', tabanYol: '/it', maliyetYolu: '/it/cost-calculator', sepetYolu: '/it/basket' };
    } else if (p === '/cn' || p.startsWith('/cn/')) {
      window.BASKI_HESAP_ORTAM = { dil: 'cn', market: 'cn', currency: 'CNY', yerel: 'zh-CN', tabanYol: '/cn', maliyetYolu: '/cn/cost-calculator', sepetYolu: '/cn/basket' };
    }
  }

  const kok = document.documentElement;
  const dugme = document.getElementById('temaDegistir');
  if (!dugme) return;

  const simdiki = () => (kok.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');

  /**
   * Zorunlu yeniden hesaplama.
   *
   * Bazı gömülü motorlarda `data-theme` değişince devralınan CSS değişkenleri
   * aynı görev içinde yeniden çözülmüyor. Senkron görünürlük değişimi tam bir
   * restyle tetikler; aynı görevde geri alındığı için ekranda titreme olmaz.
   */
  const restyle = () => {
    const govde = document.body;
    if (!govde) return;
    const onceki = govde.style.display;
    govde.style.display = 'none';
    void govde.offsetHeight; // reflow
    govde.style.display = onceki;
  };

  const TEMA_METNI = {
    tr: {
      dark: 'Aydınlık temaya geç',
      light: 'Karanlık temaya geç',
      aria: 'Karanlık / aydınlık temayı değiştir',
    },
    en: {
      dark: 'Switch to light theme',
      light: 'Switch to dark theme',
      aria: 'Toggle dark / light theme',
    },
    fr: {
      dark: 'Passer au thème clair',
      light: 'Passer au thème sombre',
      aria: 'Changer de thème clair / sombre',
    },
    ja: {
      dark: 'ライトテーマに切替',
      light: 'ダークテーマに切替',
      aria: 'ライト／ダークテーマ切替',
    },
    ru: {
      dark: 'Переключить на светлую тему',
      light: 'Переключить на тёмную тему',
      aria: 'Переключить светлую / тёмную тему',
    },
    it: {
      dark: 'Passa al tema chiaro',
      light: 'Passa al tema scuro',
      aria: 'Cambia tema chiaro / scuro',
    },
    cn: {
      dark: '切换到浅色主题',
      light: '切换到深色主题',
      aria: '切换深色 / 浅色主题',
    },
  };

  const sayfaDili = () => {
    const ham = (window.BASKI_HESAP_ORTAM?.dil || kok.getAttribute('lang') || 'tr').toLowerCase().slice(0, 2);
    const d = ham === 'zh' ? 'cn' : ham;
    return TEMA_METNI[d] ? d : 'tr';
  };

  const uygula = (tema, yenile = true) => {
    kok.setAttribute('data-theme', tema);
    kok.style.colorScheme = tema === 'dark' ? 'dark' : 'light';
    // Mobil tarayıcı çubuğu rengi de temaya uysun.
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', tema === 'dark' ? '#0B0F17' : '#1E40AF');
    dugme.setAttribute('aria-pressed', tema === 'dark' ? 'true' : 'false');
    const metin = TEMA_METNI[sayfaDili()];
    dugme.title = tema === 'dark' ? metin.dark : metin.light;
    dugme.setAttribute('aria-label', metin.aria);
    try { localStorage.setItem('tema', tema); } catch { /* kapali */ }
    if (yenile) restyle();
    window.dispatchEvent(new CustomEvent('tema:degisti', { detail: { tema } }));
  };

  uygula(simdiki(), false);
  dugme.addEventListener('click', () => {
    uygula(simdiki() === 'dark' ? 'light' : 'dark');
  });

  // Mobil (<=860px) tek satır üst bar için menü çekmece düğmesi
  try {
    const ustKap = document.querySelector?.('.ustbar .kap');
    const anaMenu = ustKap?.querySelector?.('.menu');
    if (ustKap && anaMenu && !document.getElementById('menuAcBtn')) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'menuAcBtn';
      btn.className = 'menu-ac';
      const menuLbl = { tr: 'Gezinme menüsü', en: 'Navigation menu', fr: 'Menu de navigation', ja: 'ナビゲーション', ru: 'Меню навигации', it: 'Menu di navigazione', cn: '导航菜单' }[sayfaDili()] || 'Menü';
      btn.setAttribute('aria-label', menuLbl);
      btn.setAttribute('aria-expanded', 'false');
      btn.innerHTML = '<svg class="svg-ik" viewBox="0 0 24 24" aria-hidden="true"><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="18" y2="18"/></svg>';
      const dilSecici = ustKap.querySelector('.dil-secici');
      ustKap.insertBefore(btn, dilSecici || dugme);
      const toggle = (acik) => {
        const durum = typeof acik === 'boolean' ? acik : !anaMenu.classList.contains('acik');
        anaMenu.classList.toggle('acik', durum);
        btn.setAttribute('aria-expanded', durum ? 'true' : 'false');
      };
      btn.addEventListener('click', () => toggle());
      document.addEventListener('click', (e) => {
        if (anaMenu.classList.contains('acik') && !ustKap.contains(e.target)) toggle(false);
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && anaMenu.classList.contains('acik')) toggle(false);
      });
    }
  } catch { /* eski tarayici */ }

  try {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
      if (localStorage.getItem('tema')) return;
      uygula(e.matches ? 'dark' : 'light');
    });
  } catch { /* eski tarayici */ }

  document.addEventListener('click', (e) => {
    const dilLink = e.target.closest?.('details.dil-secici a[hreflang]');
    if (dilLink) {
      const hamSecilen = (dilLink.getAttribute('hreflang') || '').toLowerCase().slice(0, 2);
      const secilen = hamSecilen === 'zh' ? 'cn' : hamSecilen;
      if (/^(tr|en|fr|ja|ru|it|cn)$/.test(secilen)) {
        document.cookie = `bh_lang=${secilen}; path=/; max-age=31536000; SameSite=Lax`;
      }
    }
    document.querySelectorAll('details.dil-secici[open]').forEach((d) => {
      if (!d.contains(e.target)) d.removeAttribute('open');
    });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('details.dil-secici[open]').forEach((d) => d.removeAttribute('open'));
    }
  });
})();

/**
 * 👥 Hafif ziyaretçi & tıklama izleyici (2026-12-05).
 * Admin sayfaları hariç tüm sayfalarda anonim `Z-XXXXXX` kimliğiyle tıklamaları
 * `POST /api/izleme` ucuna sendBeacon ile (sayfayı yavaşlatmadan) iletir.
 */
(function ziyaretciIzle() {
  try {
    const yol = String(location.pathname || '/');
    if (yol.startsWith('/admin') || yol.startsWith('/widget')) return;

    const vidOku = () => {
      const m = document.cookie.match(/(?:^|;\s*)bh_vid=(Z-[A-Z0-9]{6,12})/i);
      if (m) {
        const kod = m[1].toUpperCase();
        try { localStorage.setItem('bh_vid', kod); } catch { /* kapalı */ }
        return kod;
      }
      try {
        const ls = localStorage.getItem('bh_vid');
        if (ls && /^Z-[A-Z0-9]{6,12}$/i.test(ls)) {
          const kod = ls.toUpperCase();
          document.cookie = `bh_vid=${kod}; path=/; max-age=15552000; SameSite=Lax`;
          return kod;
        }
      } catch { /* kapalı */ }
      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      let kod = 'Z-';
      const arr = new Uint8Array(6);
      (window.crypto || { getRandomValues: (a) => a.forEach((_, i) => { a[i] = Math.floor(Math.random() * 256); }) }).getRandomValues(arr);
      for (let i = 0; i < arr.length; i++) kod += chars[arr[i] % chars.length];
      document.cookie = `bh_vid=${kod}; path=/; max-age=15552000; SameSite=Lax`;
      try { localStorage.setItem('bh_vid', kod); } catch { /* kapalı */ }
      return kod;
    };

    const vid = vidOku();
    const dil = (document.documentElement.getAttribute('lang') || 'tr').toLowerCase().slice(0, 2);
    const ekran = (window.screen?.width && window.screen?.height)
      ? `${Math.round(window.screen.width)}x${Math.round(window.screen.height)}`
      : '';
    const tamYol = `${location.pathname || '/'}${location.search || ''}`.slice(0, 220);

    const metinTemizle = (s, max = 90) => String(s || '')
      .replace(/\s+/g, ' ')
      .replace(/[₺€$¥]\s*[\d.,]+/g, '')
      .replace(/[-+]?%\s*\d+\s*(?:DÜŞÜŞ|MAĞAZA FARKI|İNDİRİM)?/gi, '')
      .trim()
      .slice(0, max);

    const gonder = (veri) => {
      const govde = JSON.stringify({
        vid,
        yol: String(location.pathname || '/'),
        tamYol,
        ekran,
        dil,
        ref: document.referrer || '',
        ...veri,
      });
      if (navigator.sendBeacon) {
        const ok = navigator.sendBeacon('/api/izleme', new Blob([govde], { type: 'text/plain;charset=UTF-8' }));
        if (ok) return;
      }
      fetch('/api/izleme', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: govde,
        keepalive: true,
        credentials: 'same-origin',
      }).catch(() => {});
    };

    gonder({ tur: 'sayfa' });

    let sonTikAnahtar = '';
    let sonTikTs = 0;

    document.addEventListener('click', (e) => {
      const el = e.target?.closest?.('a, button, [role="tab"]');
      if (!el || el.id === 'temaDegistir') return;

      const tag = el.tagName.toLowerCase();
      const href = tag === 'a' ? (el.getAttribute('href') || '') : '';
      let siteId = el.getAttribute('data-afiliye-site') || '';

      let disLink = false;
      let disHost = '';
      if (href && /^https?:\/\//i.test(href)) {
        try {
          const u = new URL(href);
          disLink = u.origin !== location.origin;
          disHost = u.hostname.replace(/^www\./i, '');
        } catch { disLink = false; }
      }
      if (!siteId && disHost) {
        siteId = disHost.split('.')[0];
      }
      const magazaMi = Boolean(el.getAttribute('data-afiliye-site')) || disLink || href.startsWith('/yonlendir') || href.startsWith('/api/sponsor/tikla/');
      const hizliAramaMi = Boolean(el.closest?.('.hizli-arama'));
      const tur = magazaMi
        ? 'magaza'
        : (hizliAramaMi ? 'arama' : (tag === 'button' || el.getAttribute('role') === 'tab' ? 'buton' : 'tiklama'));

      let etiket = '';
      const vitrinAd = el.querySelector?.('.vitrin-urun, .seo-mini-ad, .urun-ad');
      const vitrinMag = el.querySelector?.('.vitrin-magaza, .seo-urun-etiket');
      if (vitrinAd) {
        etiket = `${metinTemizle(vitrinAd.textContent, 65)}${vitrinMag ? ' — ' + metinTemizle(vitrinMag.textContent, 30) : ''}`;
      } else if (magazaMi) {
        const kart = el.closest?.('tr, .offer-card, .sonuc-kart, .seo-urun-kart, .seo-teklif-satir, .vitrin-kart, main');
        const urunBaslik = kart?.querySelector?.('.urun-ad, .seo-mini-ad, .vitrin-urun, h1')?.textContent
          || document.querySelector('h1')?.textContent
          || '';
        const magAd = kart?.querySelector?.('.site-ad, .magaza-ad, .seo-teklif-site, .vitrin-magaza')?.textContent
          || siteId
          || disHost
          || '';
        const temizUrun = metinTemizle(urunBaslik, 55);
        const temizMag = metinTemizle(magAd, 30);
        etiket = temizMag && temizUrun ? `${temizMag} — ${temizUrun}` : (temizMag || temizUrun || metinTemizle(el.textContent, 70));
      } else {
        const icBaslik = el.getAttribute('data-etiket') || el.getAttribute('aria-label') || el.getAttribute('title');
        etiket = icBaslik
          ? metinTemizle(icBaslik, 90)
          : metinTemizle(el.textContent || el.querySelector?.('img')?.getAttribute('alt') || '', 80);
      }

      const hedef = href || el.id || el.getAttribute('data-vitrin-kategori') || el.getAttribute('data-vitrin-sirala') || el.getAttribute('data-sablon') || '';
      if (!etiket && !hedef) return;

      const simdi = Date.now();
      const anahtar = `${tur}|${etiket}|${hedef}`;
      if (anahtar === sonTikAnahtar && (simdi - sonTikTs) < 400) return;
      sonTikAnahtar = anahtar;
      sonTikTs = simdi;

      gonder({ tur, etiket, hedef: String(hedef).slice(0, 240), siteId: siteId || undefined });

      // SEO / rehber / maliyet / sepet gibi app.js yüklemeyen sayfalarda da affiliate tıklamasını kalıcı kaydet.
      const hamAffSite = (el.getAttribute('data-afiliye-site') || '').trim().toLowerCase();
      if (hamAffSite) {
        const onceki = window.__bhSonAffTik;
        if (!onceki || onceki.site !== hamAffSite || (simdi - onceki.ts) > 800) {
          window.__bhSonAffTik = { site: hamAffSite, ts: simdi };
          try {
            let anahtar = '';
            try { anahtar = localStorage.getItem('erisim_anahtari') || ''; } catch { /* yok say */ }
            const affYol = '/api/afiliye/tikla' + (anahtar ? '?anahtar=' + encodeURIComponent(anahtar) : '');
            const affGovde = JSON.stringify({
              site: hamAffSite,
              vid,
              urun: etiket || undefined,
              hedef: String(hedef).slice(0, 320) || undefined,
              yol: String(location.pathname || '/'),
              tamYol,
              ref: document.referrer || '',
              ekran,
              dil,
            });
            if (navigator.sendBeacon) {
              navigator.sendBeacon(affYol, new Blob([affGovde], { type: 'text/plain;charset=UTF-8' }));
            } else {
              fetch(affYol, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: affGovde, keepalive: true, credentials: 'same-origin' }).catch(() => {});
            }
          } catch { /* yok say */ }
        }
      }
    }, { capture: true, passive: true });

    document.addEventListener('submit', (e) => {
      const form = e.target;
      if (!form || !form.querySelector) return;
      const inp = form.querySelector('input[type="search"], input[name="url"], input#urlInput, input#urunAramaInput');
      const metin = String(inp?.value || '').trim();
      if (metin.length >= 2) {
        gonder({ tur: 'arama', etiket: metin.slice(0, 110), hedef: /^https?:\/\//i.test(metin) ? 'link-analiz' : 'arama' });
      }
    }, { capture: true, passive: true });

    // Gerçek okuma süresi + kaydırma derinliği (%) ölçümü — sekmeden ayrılınca tek beacon
    let aktifBasla = document.visibilityState === 'hidden' ? 0 : Date.now();
    let birikenMs = 0;
    let maksKaydirma = 0;
    let cikisGonderildi = false;

    const kaydirmaOlc = () => {
      try {
        const doc = document.documentElement;
        const toplam = Math.max(doc.scrollHeight || 0, document.body?.scrollHeight || 0);
        const gorunen = window.innerHeight || doc.clientHeight || 0;
        if (toplam <= gorunen + 20) {
          maksKaydirma = Math.max(maksKaydirma, 100);
          return;
        }
        const yuzde = Math.min(100, Math.round(((window.scrollY + gorunen) / toplam) * 100));
        if (yuzde > maksKaydirma) maksKaydirma = yuzde;
      } catch { /* yoksay */ }
    };

    window.addEventListener('scroll', kaydirmaOlc, { passive: true });
    setTimeout(kaydirmaOlc, 1200);

    const cikisBildir = () => {
      if (cikisGonderildi) return;
      if (aktifBasla) {
        birikenMs += Math.max(0, Date.now() - aktifBasla);
        aktifBasla = 0;
      }
      kaydirmaOlc();
      const sureSn = Math.min(1800, Math.round(birikenMs / 1000));
      if (sureSn < 2 && maksKaydirma < 10) return;
      cikisGonderildi = true;
      gonder({ tur: 'cikis', sureSn, kaydirma: maksKaydirma });
    };

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        cikisBildir();
      } else {
        cikisGonderildi = false;
        birikenMs = 0;
        aktifBasla = Date.now();
      }
    });
    window.addEventListener('pagehide', cikisBildir);
  } catch { /* izleme hatası sayfayı etkilemez */ }
})();
