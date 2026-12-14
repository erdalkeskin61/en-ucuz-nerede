/**
 * Filament Renk & Doku Eşleştirici — İstemci Etkileşimleri
 * - Tarayıcı içi HTML5 Canvas fotoğraf damlalığı (5x5 piksel gürültü süzgeci + baskın 6 ton)
 * - Dokuya duyarlı canlı SVG makara önizlemesi
 * - 4'lü AMS / çok renkli baskı paleti + Akıllı Sepet (localStorage) aktarımı
 */
(function () {
  'use strict';

  const ORTAM = window.__RENK_ORTAM__ || {
    dil: 'tr',
    market: 'tr',
    paraBirimi: 'TRY',
    anaYol: '/',
    sepetYol: '/sepet.html',
    dokular: {},
  };

  const amsAnahtari = () => `eun_ams_palet_${ORTAM.market}_v1`;
  const sepetAnahtari = () => (ORTAM.market === 'tr' ? 'eun_sepet_v1' : `eun_sepet_${ORTAM.market}_v1`);
  const sepetSonucAnahtari = () => (ORTAM.market === 'tr' ? 'eun_sepet_sonuc_v1' : `eun_sepet_sonuc_${ORTAM.market}_v1`);

  const el = {
    makara: document.getElementById('rkMakaraOnizleme'),
    renkSecici: document.getElementById('rkRenkSecici'),
    hexGirdi: document.getElementById('rkHexGirdi'),
    yakinTonAd: document.getElementById('rkYakinTonAd'),
    hazirPalet: document.getElementById('rkHazirPalet'),
    malzemeFiltre: document.getElementById('rkMalzemeFiltre'),
    dokuFiltre: document.getElementById('rkDokuFiltre'),
    siralamaSec: document.getElementById('rkSiralamaSec'),
    bolgeSecici: document.getElementById('rkBolgeSecici'),
    sonucSayac: document.getElementById('rkSonucSayac'),
    dokuUyari: document.getElementById('rkDokuUyari'),
    sonucListesi: document.getElementById('rkSonucListesi'),
    canliAraLink: document.getElementById('rkCanliAraLink'),
    paylasBtn: document.getElementById('rkPaylasBtn'),
    paylasMetin: document.getElementById('rkPaylasMetin'),
    fotoBirak: document.getElementById('rkFotoBirakAlani'),
    fotoDosya: document.getElementById('rkFotoDosya'),
    fotoBos: document.getElementById('rkFotoBosDurum'),
    fotoSecBtn: document.getElementById('rkFotoSecBtn'),
    fotoTemizleBtn: document.getElementById('rkFotoTemizleBtn'),
    tuvalSar: document.getElementById('rkTuvalSar'),
    tuval: document.getElementById('rkFotoTuval'),
    buyutec: document.getElementById('rkBuyutec'),
    buyutecRenk: document.getElementById('rkBuyutecRenk'),
    buyutecHex: document.getElementById('rkBuyutecHex'),
    baskinAlan: document.getElementById('rkBaskinAlan'),
    baskinListe: document.getElementById('rkBaskinListe'),
    amsSlotlar: document.getElementById('rkAmsSlotlar'),
    amsToplam: document.getElementById('rkAmsToplam'),
    amsTemizleBtn: document.getElementById('rkAmsTemizleBtn'),
    amsSepetBtn: document.getElementById('rkAmsSepetBtn'),
  };

  if (!el.sonucListesi || !el.hexGirdi) return;

  const durum = {
    hex: hexTemizle(el.hexGirdi.value) || '#556246',
    malzeme: aktifVeriDegeri(el.malzemeFiltre, 'malzeme') || 'tumu',
    doku: aktifVeriDegeri(el.dokuFiltre, 'doku') || 'tumu',
    dokuElleSecildi: false,
    siralama: el.siralamaSec ? el.siralamaSec.value : 'fiyat',
    sonSonuclar: [],
    istekSayac: 0,
    aktifAbort: null,
    zamanlayici: null,
    ams: amsOku(),
  };

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function hexTemizle(girdi) {
    const s = String(girdi || '').trim().replace(/^#/, '');
    if (/^[0-9a-fA-F]{3}$/.test(s)) {
      return ('#' + s[0] + s[0] + s[1] + s[1] + s[2] + s[2]).toUpperCase();
    }
    if (/^[0-9a-fA-F]{6}$/.test(s)) {
      return ('#' + s).toUpperCase();
    }
    return null;
  }

  function rgbDenHex(r, g, b) {
    const k = (v) => Math.max(0, Math.min(255, Math.round(v)));
    return '#' + [k(r), k(g), k(b)].map((x) => x.toString(16).padStart(2, '0')).join('').toUpperCase();
  }

  function paraBicimle(tutar, birim) {
    const pb = birim || ORTAM.paraBirimi || 'TRY';
    if (typeof window.formatPara === 'function') {
      return window.formatPara(tutar, pb);
    }
    const yerel = ORTAM.dil === 'tr' ? 'tr-TR' : (ORTAM.dil === 'fr' ? 'fr-FR' : (ORTAM.dil === 'ja' ? 'ja-JP' : (ORTAM.dil === 'ru' ? 'ru-RU' : (ORTAM.dil === 'it' ? 'it-IT' : (ORTAM.dil === 'cn' ? 'zh-CN' : 'en-US')))));
    return Number(tutar || 0).toLocaleString(yerel, {
      style: 'currency',
      currency: pb,
      maximumFractionDigits: (pb === 'JPY' || pb === 'RUB') ? 0 : 2,
    });
  }

  function aktifVeriDegeri(kapsayici, anahtar) {
    if (!kapsayici) return '';
    const secili = kapsayici.querySelector('.etkin');
    return secili ? secili.dataset[anahtar] : '';
  }

  function urlSenkronla() {
    try {
      const p = new URLSearchParams();
      p.set('hex', durum.hex.slice(1));
      if (ORTAM.dil === 'en' && ORTAM.market === 'eu') p.set('market', 'eu');
      if (durum.malzeme !== 'tumu') p.set('malzeme', durum.malzeme);
      if (durum.doku !== 'tumu') p.set('doku', durum.doku);
      if (durum.siralama !== 'fiyat') p.set('siralama', durum.siralama);
      const yeni = `${location.pathname}?${p.toString()}`;
      history.replaceState(null, '', yeni);
    } catch { /* sessiz */ }
  }

  function onizlemeGuncelle() {
    if (el.makara) {
      el.makara.style.setProperty('--hedef-renk', durum.hex);
      el.makara.dataset.doku = durum.doku;
    }
    if (el.renkSecici && el.renkSecici.value.toUpperCase() !== durum.hex) {
      el.renkSecici.value = durum.hex;
    }
    if (document.activeElement !== el.hexGirdi) {
      el.hexGirdi.value = durum.hex;
    }
    if (el.hazirPalet) {
      el.hazirPalet.querySelectorAll('.rk-palet-dugme').forEach((btn) => {
        const esit = (btn.dataset.hex || '').toUpperCase() === durum.hex;
        btn.classList.toggle('etkin', esit);
        btn.setAttribute('aria-pressed', esit ? 'true' : 'false');
      });
    }
  }

  function kartHtmlUret(u) {
    const kademeEtiket = u.tonKademesi === 0
      ? ORTAM.tamTonRozet
      : (u.tonKademesi <= 2 ? ORTAM.yakinTonRozet : ORTAM.komsuTonRozet);
    const kademeSinif = u.tonKademesi === 0 ? 'tam' : (u.tonKademesi <= 2 ? 'yakin' : 'komsu');
    const kargoEtiket = u.kargoUcret > 0
      ? `+${paraBicimle(u.kargoUcret, u.paraBirimi)} ${ORTAM.kargoDahilEtiket}`
      : ORTAM.ucretsizKargo;
    const dokuAd = (ORTAM.dokular && ORTAM.dokular[u.doku]) || u.doku;
    const birimNot = u.birimKgFiyat
      ? `<span class="rk-kart-birim">${esc(paraBicimle(u.birimKgFiyat, u.paraBirimi))}/kg</span>`
      : '';
    const kuponNot = u.kuponKodu
      ? `<span class="rk-kart-kupon">${esc(ORTAM.kuponEtiket)}: <b>${esc(u.kuponKodu)}</b></span>`
      : '';

    return `<article class="rk-urun-kart" data-ton-hex="${esc(u.tonHex)}">
      <div class="rk-urun-sol">
        <span class="rk-ton-numune" style="--numune:${esc(u.tonHex)}" aria-hidden="true"></span>
        <div class="rk-urun-bilgi">
          <div class="rk-urun-ust">
            <span class="rk-magaza-ad">${esc(u.site)}</span>
            <span class="rk-uyum-etiket rk-uyum-${kademeSinif}">${esc(kademeEtiket)} · %${Number(u.uyumYuzde) || 0} (ΔE ${Number(u.deltaE) || 0})</span>
            <span class="rk-malzeme-etiket">${esc(String(u.malzeme || '').toUpperCase())} · ${esc(dokuAd)}</span>
          </div>
          <h3 class="rk-urun-baslik"><a href="${esc(u.url)}" target="_blank" rel="noopener sponsored nofollow" data-afiliye-site="${esc(u.siteId)}">${esc(u.baslik)}</a></h3>
          <div class="rk-urun-alt">
            <span class="rk-ton-adi">${esc(u.tonAd)} (${esc(u.tonHex)})</span>
            <span class="rk-kargo-not">${esc(kargoEtiket)}</span>
            ${birimNot}${kuponNot}
          </div>
        </div>
      </div>
      <div class="rk-urun-sag">
        <div class="rk-fiyat-kutu">
          <span class="rk-toplam-fiyat">${esc(paraBicimle(u.toplamFiyat, u.paraBirimi))}</span>
        </div>
        <div class="rk-eylem-kutu">
          <button type="button" class="rk-ikincil-btn rk-ams-ekle-btn"
                  data-baslik="${esc(u.baslik)}"
                  data-url="${esc(u.hamUrl || u.url)}"
                  data-magaza="${esc(u.site)}"
                  data-fiyat="${Number(u.toplamFiyat) || 0}"
                  data-hex="${esc(u.tonHex)}"
                  data-ton="${esc(u.tonAd)}">${esc(ORTAM.amsSabitleBtn)}</button>
          <a class="rk-birincil-btn" href="${esc(u.url)}" target="_blank" rel="noopener sponsored nofollow" data-afiliye-site="${esc(u.siteId)}">${esc(ORTAM.magazayaGit)}</a>
        </div>
      </div>
    </article>`;
  }

  async function eslestirmeGetir({ gecikmeMs = 0 } = {}) {
    clearTimeout(durum.zamanlayici);
    if (gecikmeMs > 0) {
      durum.zamanlayici = setTimeout(() => eslestirmeGetir({ gecikmeMs: 0 }), gecikmeMs);
      return;
    }

    urlSenkronla();
    if (durum.aktifAbort) durum.aktifAbort.abort();
    const abort = new AbortController();
    durum.aktifAbort = abort;
    const istekNo = ++durum.istekSayac;

    el.sonucListesi.classList.add('yukleniyor');
    try {
      const qs = new URLSearchParams({
        hex: durum.hex,
        malzeme: durum.malzeme,
        doku: durum.doku,
        siralama: durum.siralama,
        dil: ORTAM.dil,
        market: ORTAM.market,
        limit: '36',
      });
      const yanit = await fetch(`/api/renk-eslestir?${qs.toString()}`, {
        signal: abort.signal,
        credentials: 'same-origin',
      });
      const veri = await yanit.json();
      if (istekNo !== durum.istekSayac || !veri || !veri.ok) return;

      durum.sonSonuclar = Array.isArray(veri.sonuclar) ? veri.sonuclar : [];
      if (el.yakinTonAd && veri.yakinTon) {
        el.yakinTonAd.textContent = `${veri.yakinTon.ad} (${veri.yakinTon.hex})`;
      }
      if (el.sonucSayac && Array.isArray(ORTAM.sonucSayacSablon)) {
        el.sonucSayac.textContent = ORTAM.sonucSayacSablon[0]
          .replace('__ADET__', String(veri.toplamEslesen || 0))
          .replace('__MAGAZA__', String(veri.eslesenMagazaSayisi || 0));
      }
      if (el.dokuUyari) {
        el.dokuUyari.hidden = !veri.dokuGevsetildi;
      }
      const canliHref = `${ORTAM.anaYol}?q=${encodeURIComponent(veri.canliAramaSorgusu || 'PLA filament')}`;
      if (el.canliAraLink) el.canliAraLink.href = canliHref;

      if (durum.sonSonuclar.length > 0) {
        el.sonucListesi.innerHTML = durum.sonSonuclar.map(kartHtmlUret).join('');
      } else {
        el.sonucListesi.innerHTML = `<div class="rk-bos-kutu">
          <p>${esc(ORTAM.bosDurum)}</p>
          <a class="rk-birincil-btn" href="${esc(canliHref)}">${esc(ORTAM.canliAraBtn)}</a>
        </div>`;
      }
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    } finally {
      if (istekNo === durum.istekSayac) {
        el.sonucListesi.classList.remove('yukleniyor');
      }
    }
  }

  /* ================= 1) Renk, Palet & Filtre Dinleyicileri ================= */

  function otoDokuSifirlaGerekirse() {
    if (!durum.dokuElleSecildi && durum.doku !== 'tumu' && el.dokuFiltre) {
      durum.doku = 'tumu';
      cipSecimiGuncelle(el.dokuFiltre, 'doku', 'tumu');
    }
  }

  if (el.renkSecici) {
    el.renkSecici.addEventListener('input', () => {
      const h = hexTemizle(el.renkSecici.value);
      if (!h) return;
      durum.hex = h;
      el.hexGirdi.value = h;
      otoDokuSifirlaGerekirse();
      onizlemeGuncelle();
      eslestirmeGetir({ gecikmeMs: 90 });
    });
  }

  el.hexGirdi.addEventListener('input', () => {
    const h = hexTemizle(el.hexGirdi.value);
    if (!h) return;
    durum.hex = h;
    otoDokuSifirlaGerekirse();
    onizlemeGuncelle();
    eslestirmeGetir({ gecikmeMs: 140 });
  });

  el.hexGirdi.addEventListener('blur', () => {
    el.hexGirdi.value = durum.hex;
  });

  if (el.hazirPalet) {
    el.hazirPalet.addEventListener('click', (e) => {
      const btn = e.target.closest('.rk-palet-dugme');
      if (!btn) return;
      const h = hexTemizle(btn.dataset.hex);
      if (!h) return;
      durum.hex = h;
      el.hexGirdi.value = h;
      const onerilenDoku = btn.dataset.doku;
      if (onerilenDoku && el.dokuFiltre && !durum.dokuElleSecildi) {
        durum.doku = onerilenDoku;
        cipSecimiGuncelle(el.dokuFiltre, 'doku', onerilenDoku);
      }
      onizlemeGuncelle();
      eslestirmeGetir({ gecikmeMs: 0 });
    });
  }

  function cipSecimiGuncelle(kapsayici, veriAdi, yeniDeger) {
    if (!kapsayici) return;
    kapsayici.querySelectorAll('.rk-filtre-cip').forEach((btn) => {
      const etkin = btn.dataset[veriAdi] === yeniDeger;
      btn.classList.toggle('etkin', etkin);
      btn.setAttribute('aria-pressed', etkin ? 'true' : 'false');
    });
  }

  if (el.malzemeFiltre) {
    el.malzemeFiltre.addEventListener('click', (e) => {
      const btn = e.target.closest('.rk-filtre-cip');
      if (!btn || !btn.dataset.malzeme) return;
      durum.malzeme = btn.dataset.malzeme;
      cipSecimiGuncelle(el.malzemeFiltre, 'malzeme', durum.malzeme);
      eslestirmeGetir({ gecikmeMs: 0 });
    });
  }

  if (el.dokuFiltre) {
    el.dokuFiltre.addEventListener('click', (e) => {
      const btn = e.target.closest('.rk-filtre-cip');
      if (!btn || !btn.dataset.doku) return;
      durum.doku = btn.dataset.doku;
      durum.dokuElleSecildi = durum.doku !== 'tumu';
      cipSecimiGuncelle(el.dokuFiltre, 'doku', durum.doku);
      onizlemeGuncelle();
      eslestirmeGetir({ gecikmeMs: 0 });
    });
  }

  if (el.siralamaSec) {
    el.siralamaSec.addEventListener('change', () => {
      durum.siralama = el.siralamaSec.value === 'ton' ? 'ton' : 'fiyat';
      eslestirmeGetir({ gecikmeMs: 0 });
    });
  }

  if (el.bolgeSecici) {
    el.bolgeSecici.addEventListener('click', (e) => {
      const btn = e.target.closest('.bolge-pazar-btn');
      if (!btn) return;
      const yeniMarket = btn.dataset.bolgeMarket === 'eu' ? 'eu' : 'us';
      if (yeniMarket === ORTAM.market) return;
      ORTAM.market = yeniMarket;
      ORTAM.paraBirimi = yeniMarket === 'eu' ? 'EUR' : 'USD';
      el.bolgeSecici.querySelectorAll('.bolge-pazar-btn').forEach((b) => {
        const aktif = b.dataset.bolgeMarket === yeniMarket;
        b.classList.toggle('aktif', aktif);
        b.setAttribute('aria-pressed', aktif ? 'true' : 'false');
      });
      durum.ams = amsOku();
      amsCiz();
      eslestirmeGetir({ gecikmeMs: 0 });
    });
  }

  if (el.paylasBtn) {
    el.paylasBtn.addEventListener('click', async () => {
      urlSenkronla();
      try {
        await navigator.clipboard.writeText(location.href);
        if (el.paylasMetin) {
          el.paylasMetin.textContent = ORTAM.paylasildi;
          setTimeout(() => { el.paylasMetin.textContent = ORTAM.paylasBtn; }, 1800);
        }
      } catch { /* sessiz */ }
    });
  }

  /* ================= 2) Fotoğraf Damlalığı (HTML5 Canvas) ================= */

  const ctx = el.tuval ? el.tuval.getContext('2d', { willReadFrequently: true }) : null;

  function gorselYukleDosyadan(dosya) {
    if (!dosya || !ctx || !/^image\//i.test(dosya.type)) return;
    const url = URL.createObjectURL(dosya);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const maksGen = 720;
      const maksYuk = 540;
      let w = img.naturalWidth || img.width;
      let h = img.naturalHeight || img.height;
      if (w > maksGen) { h = Math.round((h * maksGen) / w); w = maksGen; }
      if (h > maksYuk) { w = Math.round((w * maksYuk) / h); h = maksYuk; }
      el.tuval.width = Math.max(1, w);
      el.tuval.height = Math.max(1, h);
      ctx.drawImage(img, 0, 0, el.tuval.width, el.tuval.height);

      el.fotoBos.hidden = true;
      el.tuvalSar.hidden = false;
      if (el.fotoTemizleBtn) el.fotoTemizleBtn.hidden = false;

      const baskinlar = baskinRenkleriCikar(img);
      baskinCiz(baskinlar);
      if (baskinlar.length > 0) {
        durum.hex = baskinlar[0];
        el.hexGirdi.value = durum.hex;
        otoDokuSifirlaGerekirse();
        onizlemeGuncelle();
        eslestirmeGetir({ gecikmeMs: 0 });
      }
    };
    img.onerror = () => URL.revokeObjectURL(url);
    img.src = url;
  }

  function baskinRenkleriCikar(img) {
    const mini = document.createElement('canvas');
    mini.width = 48;
    mini.height = 48;
    const mctx = mini.getContext('2d');
    if (!mctx) return [];
    mctx.drawImage(img, 0, 0, 48, 48);
    const { data } = mctx.getImageData(0, 0, 48, 48);
    const kovalar = new Map();

    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 140) continue;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const anahtar = `${r >> 5}-${g >> 5}-${b >> 5}`;
      const mevcut = kovalar.get(anahtar);
      if (mevcut) {
        mevcut.sayi++;
        mevcut.r += r;
        mevcut.g += g;
        mevcut.b += b;
      } else {
        kovalar.set(anahtar, { sayi: 1, r, g, b });
      }
    }

    const sirali = [...kovalar.values()]
      .sort((a, b) => b.sayi - a.sayi)
      .map((k) => ({
        r: Math.round(k.r / k.sayi),
        g: Math.round(k.g / k.sayi),
        b: Math.round(k.b / k.sayi),
      }));

    const secilen = [];
    for (const aday of sirali) {
      const cokYakin = secilen.some((s) => Math.hypot(s.r - aday.r, s.g - aday.g, s.b - aday.b) < 42);
      if (!cokYakin) secilen.push(aday);
      if (secilen.length >= 6) break;
    }
    return secilen.map((c) => rgbDenHex(c.r, c.g, c.b));
  }

  function baskinCiz(hexListesi) {
    if (!el.baskinAlan || !el.baskinListe) return;
    if (!hexListesi.length) {
      el.baskinAlan.hidden = true;
      el.baskinListe.innerHTML = '';
      return;
    }
    el.baskinAlan.hidden = false;
    el.baskinListe.innerHTML = hexListesi.map((h) => (
      `<button type="button" class="rk-baskin-cip" data-hex="${esc(h)}">
        <span class="rk-baskin-nokta" style="background:${esc(h)}" aria-hidden="true"></span>
        <span>${esc(h)}</span>
      </button>`
    )).join('');
  }

  function tuvaldenRenkOku(clientX, clientY) {
    if (!ctx || !el.tuval || el.tuvalSar.hidden) return null;
    const rect = el.tuval.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const oranX = el.tuval.width / rect.width;
    const oranY = el.tuval.height / rect.height;
    const cx = Math.max(0, Math.min(el.tuval.width - 1, Math.round((clientX - rect.left) * oranX)));
    const cy = Math.max(0, Math.min(el.tuval.height - 1, Math.round((clientY - rect.top) * oranY)));

    const rYari = 2;
    const x0 = Math.max(0, cx - rYari);
    const y0 = Math.max(0, cy - rYari);
    const w = Math.min(el.tuval.width - x0, rYari * 2 + 1);
    const h = Math.min(el.tuval.height - y0, rYari * 2 + 1);
    const veri = ctx.getImageData(x0, y0, w, h).data;

    let tr = 0, tg = 0, tb = 0, adet = 0;
    for (let i = 0; i < veri.length; i += 4) {
      if (veri[i + 3] < 64) continue;
      tr += veri[i];
      tg += veri[i + 1];
      tb += veri[i + 2];
      adet++;
    }
    if (!adet) return null;
    return {
      hex: rgbDenHex(tr / adet, tg / adet, tb / adet),
      kutuX: clientX - rect.left,
      kutuY: clientY - rect.top,
      kutuGen: rect.width,
      kutuYuk: rect.height,
    };
  }

  function buyutecGoster(ornek) {
    if (!el.buyutec || !ornek) return;
    el.buyutec.hidden = false;
    el.buyutecRenk.style.background = ornek.hex;
    el.buyutecHex.textContent = ornek.hex;
    const sol = Math.max(8, Math.min(ornek.kutuGen - 116, ornek.kutuX + 12));
    const ust = Math.max(8, Math.min(ornek.kutuYuk - 38, ornek.kutuY - 38));
    el.buyutec.style.left = `${sol}px`;
    el.buyutec.style.top = `${ust}px`;
  }

  if (el.fotoSecBtn && el.fotoDosya) {
    el.fotoSecBtn.addEventListener('click', () => el.fotoDosya.click());
    el.fotoDosya.addEventListener('change', () => {
      if (el.fotoDosya.files && el.fotoDosya.files[0]) {
        gorselYukleDosyadan(el.fotoDosya.files[0]);
      }
    });
  }

  if (el.fotoTemizleBtn) {
    el.fotoTemizleBtn.addEventListener('click', () => {
      el.tuvalSar.hidden = true;
      el.fotoBos.hidden = false;
      el.fotoTemizleBtn.hidden = true;
      if (el.baskinAlan) el.baskinAlan.hidden = true;
      if (el.fotoDosya) el.fotoDosya.value = '';
    });
  }

  if (el.fotoBirak) {
    ['dragenter', 'dragover'].forEach((olay) => {
      el.fotoBirak.addEventListener(olay, (e) => {
        e.preventDefault();
        el.fotoBirak.classList.add('surukleniyor');
      });
    });
    ['dragleave', 'drop'].forEach((olay) => {
      el.fotoBirak.addEventListener(olay, (e) => {
        e.preventDefault();
        el.fotoBirak.classList.remove('surukleniyor');
      });
    });
    el.fotoBirak.addEventListener('drop', (e) => {
      const dosya = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (dosya) gorselYukleDosyadan(dosya);
    });
  }

  window.addEventListener('paste', (e) => {
    const kalemler = e.clipboardData && e.clipboardData.items;
    if (!kalemler) return;
    for (let i = 0; i < kalemler.length; i++) {
      if (kalemler[i].type && kalemler[i].type.startsWith('image/')) {
        const dosya = kalemler[i].getAsFile();
        if (dosya) gorselYukleDosyadan(dosya);
        break;
      }
    }
  });

  if (el.tuvalSar) {
    let basili = false;
    const uygula = (e, hemenAra) => {
      const ornek = tuvaldenRenkOku(e.clientX, e.clientY);
      if (!ornek) return;
      buyutecGoster(ornek);
      if (hemenAra) {
        durum.hex = ornek.hex;
        el.hexGirdi.value = durum.hex;
        otoDokuSifirlaGerekirse();
        onizlemeGuncelle();
        eslestirmeGetir({ gecikmeMs: basili ? 110 : 0 });
      }
    };
    el.tuvalSar.addEventListener('pointerdown', (e) => {
      basili = true;
      uygula(e, true);
    });
    el.tuvalSar.addEventListener('pointermove', (e) => {
      uygula(e, basili);
    });
    window.addEventListener('pointerup', () => { basili = false; });
    el.tuvalSar.addEventListener('pointerleave', () => {
      if (el.buyutec && !basili) el.buyutec.hidden = true;
    });
  }

  if (el.baskinListe) {
    el.baskinListe.addEventListener('click', (e) => {
      const btn = e.target.closest('.rk-baskin-cip');
      if (!btn) return;
      const h = hexTemizle(btn.dataset.hex);
      if (!h) return;
      durum.hex = h;
      el.hexGirdi.value = h;
      otoDokuSifirlaGerekirse();
      onizlemeGuncelle();
      eslestirmeGetir({ gecikmeMs: 0 });
    });
  }

  /* ================= 3) 4'lü AMS Paleti & Akıllı Sepet Aktarımı ================= */

  function amsOku() {
    try {
      const ham = JSON.parse(localStorage.getItem(amsAnahtari()) || '[]');
      if (Array.isArray(ham) && ham.length === 4) return ham;
    } catch { /* boş */ }
    return [null, null, null, null];
  }

  function amsKaydet() {
    try {
      localStorage.setItem(amsAnahtari(), JSON.stringify(durum.ams));
    } catch { /* kapalı */ }
  }

  function amsCiz() {
    if (!el.amsSlotlar) return;
    let doluSayisi = 0;
    let toplamTutar = 0;

    el.amsSlotlar.querySelectorAll('.rk-ams-slot').forEach((kutu) => {
      const idx = Number(kutu.dataset.slot);
      const kayit = durum.ams[idx];
      const silBtn = kutu.querySelector('.rk-slot-sil');
      const numune = kutu.querySelector('.rk-slot-numune');
      const metin = kutu.querySelector('.rk-slot-metin');
      let fiyatEl = kutu.querySelector('.rk-slot-fiyat');

      if (kayit && kayit.url) {
        doluSayisi++;
        toplamTutar += Number(kayit.fiyat) || 0;
        kutu.classList.remove('bos');
        kutu.classList.add('dolu');
        if (silBtn) silBtn.hidden = false;
        if (numune) numune.style.background = kayit.hex || '#888888';
        if (metin) metin.textContent = `${kayit.ton || kayit.hex} · ${kayit.magaza}`;
        if (!fiyatEl) {
          fiyatEl = document.createElement('span');
          fiyatEl.className = 'rk-slot-fiyat';
          kutu.appendChild(fiyatEl);
        }
        fiyatEl.textContent = paraBicimle(kayit.fiyat);
      } else {
        kutu.classList.add('bos');
        kutu.classList.remove('dolu');
        if (silBtn) silBtn.hidden = true;
        if (numune) numune.style.background = 'transparent';
        if (metin) metin.textContent = ORTAM.amsSlotBos;
        if (fiyatEl) fiyatEl.remove();
      }
    });

    if (el.amsSepetBtn) el.amsSepetBtn.disabled = doluSayisi === 0;
    if (el.amsTemizleBtn) el.amsTemizleBtn.hidden = doluSayisi === 0;
    if (el.amsToplam) {
      el.amsToplam.hidden = doluSayisi === 0;
      el.amsToplam.textContent = doluSayisi > 0 ? `${doluSayisi}/4 · ${paraBicimle(toplamTutar)}` : '';
    }
  }

  function amsSlotaYaz(slotIdx, veri) {
    if (slotIdx < 0 || slotIdx > 3 || !veri || !veri.url) return;
    durum.ams[slotIdx] = {
      hex: veri.hex || durum.hex,
      ton: veri.ton || '',
      baslik: veri.baslik || '',
      magaza: veri.magaza || '',
      fiyat: Number(veri.fiyat) || 0,
      url: veri.url,
    };
    amsKaydet();
    amsCiz();
  }

  function ilkSonucKaydi() {
    if (durum.sonSonuclar.length > 0) {
      const u = durum.sonSonuclar[0];
      return {
        hex: u.tonHex || durum.hex,
        ton: u.tonAd,
        baslik: u.baslik,
        magaza: u.site,
        fiyat: u.toplamFiyat,
        url: u.hamUrl || u.url,
      };
    }
    const ilkKartBtn = el.sonucListesi.querySelector('.rk-ams-ekle-btn');
    if (!ilkKartBtn) return null;
    return {
      hex: ilkKartBtn.dataset.hex || durum.hex,
      ton: ilkKartBtn.dataset.ton || '',
      baslik: ilkKartBtn.dataset.baslik || '',
      magaza: ilkKartBtn.dataset.magaza || '',
      fiyat: Number(ilkKartBtn.dataset.fiyat) || 0,
      url: ilkKartBtn.dataset.url || '',
    };
  }

  if (el.amsSlotlar) {
    el.amsSlotlar.addEventListener('click', (e) => {
      const sil = e.target.closest('[data-slot-sil]');
      if (sil) {
        const idx = Number(sil.dataset.slotSil);
        durum.ams[idx] = null;
        amsKaydet();
        amsCiz();
        return;
      }
      const ata = e.target.closest('[data-slot-ata]');
      if (ata) {
        const idx = Number(ata.dataset.slotAta);
        const mevcut = durum.ams[idx];
        if (mevcut && mevcut.hex) {
          durum.hex = mevcut.hex;
          el.hexGirdi.value = durum.hex;
          onizlemeGuncelle();
          eslestirmeGetir({ gecikmeMs: 0 });
          return;
        }
        const aday = ilkSonucKaydi();
        if (aday) amsSlotaYaz(idx, aday);
      }
    });
  }

  el.sonucListesi.addEventListener('click', (e) => {
    const btn = e.target.closest('.rk-ams-ekle-btn');
    if (!btn) return;
    let hedefIdx = durum.ams.findIndex((x) => !x);
    if (hedefIdx === -1) hedefIdx = 3;
    amsSlotaYaz(hedefIdx, {
      hex: btn.dataset.hex || durum.hex,
      ton: btn.dataset.ton || '',
      baslik: btn.dataset.baslik || '',
      magaza: btn.dataset.magaza || '',
      fiyat: Number(btn.dataset.fiyat) || 0,
      url: btn.dataset.url || '',
    });
  });

  if (el.amsTemizleBtn) {
    el.amsTemizleBtn.addEventListener('click', () => {
      durum.ams = [null, null, null, null];
      amsKaydet();
      amsCiz();
    });
  }

  if (el.amsSepetBtn) {
    el.amsSepetBtn.addEventListener('click', () => {
      const dolular = durum.ams.filter((x) => x && x.url);
      if (!dolular.length) return;
      try {
        let mevcut = [];
        try { mevcut = JSON.parse(localStorage.getItem(sepetAnahtari()) || '[]'); } catch { mevcut = []; }
        if (!Array.isArray(mevcut)) mevcut = [];
        const gorulen = new Set(mevcut.map((x) => String(x?.url || '').toLowerCase()));
        for (const k of dolular) {
          const kucuk = String(k.url).toLowerCase();
          if (gorulen.has(kucuk) || mevcut.length >= 10) continue;
          gorulen.add(kucuk);
          mevcut.push({
            id: 'ams_' + Date.now().toString(36) + '_' + mevcut.length,
            ad: k.baslik || `${k.ton} Filament`,
            url: k.url,
            tur: 'url',
            adet: 1,
          });
        }
        localStorage.setItem(sepetAnahtari(), JSON.stringify(mevcut));
        localStorage.removeItem(sepetSonucAnahtari());
      } catch { /* kapalı */ }
      location.href = (ORTAM.dil === 'en' && ORTAM.market === 'eu') ? '/fr/panier' : (ORTAM.sepetYol || '/sepet.html');
    });
  }

  onizlemeGuncelle();
  amsCiz();
})();
