/* Yönetici Kontrol Merkezi (/admin.html) — Baskı Hesap */

const $ = (s) => document.querySelector(s);

function tl(n) {
  if (n == null || isNaN(n)) return '—';
  return Number(n).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' TL';
}

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function tarih(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
}

function sayi(n) {
  if (n == null || isNaN(n)) return '—';
  return Number(n).toLocaleString('tr-TR');
}

let tumSiteler = [];
let yoneticiYetkili = false;

/* ======================================================================
   🔐 Yönetici Oturumu ve Sekme Gezinmesi
   ====================================================================== */

function girisEkraniGoster(goster, anahtarTanimli = true) {
  const girisEl = $('#adminGirisAlani');
  const icerikEl = $('#adminIcerik');
  const cikisBtn = $('#adminCikisBtn');
  if (girisEl) girisEl.hidden = !goster;
  if (icerikEl) icerikEl.hidden = goster;
  if (cikisBtn) cikisBtn.hidden = goster || !anahtarTanimli;
}

function sekmeSec(ad) {
  document.querySelectorAll('[data-admin-sekme]').forEach(btn => {
    const aktif = btn.dataset.adminSekme === ad;
    btn.classList.toggle('aktif', aktif);
    btn.setAttribute('aria-selected', aktif ? 'true' : 'false');
  });
  document.querySelectorAll('[data-admin-panel]').forEach(panel => {
    panel.hidden = panel.dataset.adminPanel !== ad;
  });
  try { sessionStorage.setItem('eun_admin_sekme', ad); } catch { /* kapalı */ }
}

document.querySelectorAll('[data-admin-sekme]').forEach(btn => {
  btn.addEventListener('click', () => {
    sekmeSec(btn.dataset.adminSekme);
    if (btn.dataset.adminSekme === 'ziyaret' && yoneticiYetkili) {
      ziyaretcileriYukle();
    }
  });
});

$('#kpiZiyaretKart')?.addEventListener('click', () => {
  sekmeSec('ziyaret');
  if (yoneticiYetkili) ziyaretcileriYukle();
});

const kpiAfiliyeKart = $('#kpiAfiliyeKart');
kpiAfiliyeKart?.addEventListener('click', () => {
  window.location.href = '/admin-afiliye.html';
});
kpiAfiliyeKart?.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    window.location.href = '/admin-afiliye.html';
  }
});

try {
  const hashSekme = (location.hash || '').replace('#', '').trim();
  const kayitliSekme = sessionStorage.getItem('eun_admin_sekme');
  const ilkSekme = (hashSekme && document.querySelector(`[data-admin-panel="${hashSekme}"]`))
    ? hashSekme
    : kayitliSekme;
  if (ilkSekme && document.querySelector(`[data-admin-panel="${ilkSekme}"]`)) {
    sekmeSec(ilkSekme);
  }
} catch { /* kapalı */ }

async function adminPaneliBaslat() {
  if (yoneticiYetkili) return;
  yoneticiYetkili = true;
  document.dispatchEvent(new CustomEvent('admin:yetkili'));
  await Promise.all([
    siteleriYukle(),
    ozetYukle(),
    ziyaretcileriYukle(),
    ayarlariYukle(),
    gorevDurumuYukle(),
    kredileriYukle(false),
    kuponlariYukle(),
    firsatDurumuYukle(),
    discordDurumuYukle(),
    dbBakimDurumYukle(),
    radarDurumuYukle(),
    katalogSyncYukle(),
    sponsorYukle(),
    dogrulanmisYukle(),
    saglikYukle(),
  ]);
}

async function oturumKontrol() {
  try {
    const res = await fetch('/api/admin/oturum', { cache: 'no-store' });
    const d = await res.json();
    const uyari = $('#adminYerelUyari');
    if (uyari) uyari.hidden = Boolean(d.anahtarTanimli);
    if (d.yetkili) {
      girisEkraniGoster(false, Boolean(d.anahtarTanimli));
      await adminPaneliBaslat();
    } else {
      girisEkraniGoster(true, Boolean(d.anahtarTanimli));
      if (!d.anahtarTanimli && !d.yerel) {
        const hataEl = $('#adminGirisHata');
        if (hataEl) hataEl.textContent = 'ADMIN_ANAHTARI tanımlanmadığı için dış ağdan erişim kapalı.';
      }
      setTimeout(() => $('#adminAnahtarInput')?.focus(), 50);
    }
  } catch (e) {
    const hataEl = $('#adminGirisHata');
    if (hataEl) hataEl.textContent = 'Oturum kontrol edilemedi: ' + e.message;
  }
}

$('#adminGirisForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const hataEl = $('#adminGirisHata');
  const btn = $('#adminGirisBtn');
  const anahtar = $('#adminAnahtarInput')?.value || '';
  if (hataEl) hataEl.textContent = '';
  if (btn) btn.disabled = true;
  try {
    const res = await fetch('/api/admin/giris', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ anahtar }),
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(d.hata || 'Giriş başarısız');
    if ($('#adminAnahtarInput')) $('#adminAnahtarInput').value = '';
    girisEkraniGoster(false, Boolean(d.anahtarTanimli));
    await adminPaneliBaslat();
  } catch (err) {
    if (hataEl) hataEl.textContent = '❌ ' + err.message;
  } finally {
    if (btn) btn.disabled = false;
  }
});

$('#adminCikisBtn')?.addEventListener('click', async () => {
  try { await fetch('/api/admin/cikis', { method: 'POST' }); } catch { /* yoksay */ }
  yoneticiYetkili = false;
  girisEkraniGoster(true, true);
  setTimeout(() => $('#adminAnahtarInput')?.focus(), 50);
});

async function siteleriYukle() {
  try {
    const res = await fetch('/api/durum?market=all');
    if (!res.ok) return;
    const d = await res.json();
    tumSiteler = Array.isArray(d.siteler) ? d.siteler : [];
    const dl = $('#adminSitelerDatalist');
    if (dl) {
      dl.innerHTML = tumSiteler.map(s => `<option value="${esc(s.id)}">${esc(s.ad)}</option>`).join('');
    }
  } catch { /* yoksay */ }
}

async function ozetYukle() {
  try {
    const res = await fetch('/api/admin/ozet', { cache: 'no-store' });
    if (!res.ok) return;
    const d = await res.json();
    const z = d.ziyaret || {};
    const gercek = z.gercekTekil ?? z.tekil ?? 0;
    const gercekSayfa = z.gercekSayfa ?? z.sayfa ?? 0;
    if ($('#kpiZiyaret')) $('#kpiZiyaret').textContent = `${sayi(gercek)} kişi`;
    if ($('#kpiZiyaretAlt')) {
      const aktif = z.aktifSon15Dk ? ` · 🟢 ${sayi(z.aktifSon15Dk)} aktif` : '';
      $('#kpiZiyaretAlt').textContent = `${sayi(gercekSayfa)} sayfa · ${sayi(z.tiklama ?? 0)} tık${aktif}`;
    }
    const s = d.saglikOzet || {};
    if ($('#kpiSaglik')) $('#kpiSaglik').textContent = `${s.ok ?? 0}/${s.toplam ?? 0}`;
    if ($('#kpiSaglikAlt')) $('#kpiSaglikAlt').textContent = s.hata ? `${s.hata} hatalı · ${s.bos || 0} boş` : 'Tüm mağazalar sağlıklı';
    const af = d.afiliye || {};
    if ($('#kpiAfiliye')) $('#kpiAfiliye').textContent = af.durum === 'aktif' ? 'Aktif' : (af.etkin ? 'Eksik' : 'Kapalı');
    if ($('#kpiAfiliyeAlt')) {
      const komEk = af.komisyonlu30g ? ` (${sayi(af.komisyonlu30g)} kom.)` : '';
      $('#kpiAfiliyeAlt').textContent = `Son 30g: ${sayi(af.tiklama30g)} tıklama${komEk} · Rapor`;
    }
    const sp = d.sponsor || {};
    if ($('#kpiSponsor')) $('#kpiSponsor').textContent = `${sp.aktif ?? 0} aktif · ${d.dogrulanmisSayisi ?? 0} tik`;
    if ($('#kpiSponsorAlt')) $('#kpiSponsorAlt').textContent = `${sayi(sp.gosterim)} göst. · ${sayi(sp.tiklama)} tık`;
    if ($('#kpiOtonom')) $('#kpiOtonom').textContent = `${d.radar?.etkin ? 'Radar ON' : 'Radar OFF'} · ${d.firsat?.etkin ? 'Fırsat ON' : 'Fırsat OFF'}`;
    if ($('#kpiOtonomAlt')) $('#kpiOtonomAlt').textContent = `${d.radar?.katalogSayisi ?? 0} katalog · bugün ${d.firsat?.bugun ?? 0} fırsat`;
    if ($('#kpiDb')) $('#kpiDb').textContent = `${d.dbMb ?? '—'} MB`;
    if ($('#kpiDbAlt')) $('#kpiDbAlt').textContent = `WAL: ${d.walMb ?? '—'} MB · ${d.takipSayisi ?? 0} takip`;
  } catch { /* yoksay */ }
}

/* ======================================================================
   ⭐ Sponsorlu Vitrin & ☑️ Doğrulanmış Mağazalar Yönetimi
   ====================================================================== */

function spMesaji(metin, ok = true) {
  const el = $('#spMesaj');
  if (!el) return;
  el.className = 'durum-mesaji ' + (ok ? 'ok' : 'hata');
  el.textContent = metin;
}

async function sponsorYukle() {
  const alan = $('#sponsorTabloAlani');
  if (!alan) return;
  try {
    const res = await fetch('/api/admin/sponsor-rapor', { cache: 'no-store' });
    const d = await res.json();
    if (!res.ok) throw new Error(d.hata || 'Okunamadı');
    const liste = d.kampanyalar || [];
    if (!liste.length) {
      alan.innerHTML = '<p class="alt-not" style="padding:12px">Henüz sponsor kampanya yok.</p>';
      return;
    }
    alan.innerHTML = `<table class="admin-tablo">
      <thead>
        <tr>
          <th>Marka / Kampanya</th>
          <th>Fiyat</th>
          <th>Gösterim</th>
          <th>Tıklama</th>
          <th>CTR</th>
          <th>Durum</th>
          <th>İşlem</th>
        </tr>
      </thead>
      <tbody>
        ${liste.map(k => {
          const durumHap = k.yayinda
            ? '<span class="admin-durum-hap yesil">Yayında</span>'
            : '<span class="admin-durum-hap gri">Pasif / Süresi doldu</span>';
          const ctr = k.ctr != null ? '%' + String(k.ctr).replace('.', ',') : '—';
          return `<tr>
            <td><b>${esc(k.marka)}</b><br><small>${esc(k.baslik)}</small></td>
            <td><b>${tl(k.kampanyaFiyat)}</b>${k.eskiFiyat ? `<br><small><s>${tl(k.eskiFiyat)}</s></small>` : ''}</td>
            <td>${sayi(k.gosterimSayisi)}</td>
            <td>${sayi(k.tiklamaSayisi)}</td>
            <td>${ctr}</td>
            <td>${durumHap}</td>
            <td><button type="button" class="admin-mini-btn tehlike" data-sp-sil="${esc(k.id)}">Sil</button></td>
          </tr>`;
        }).join('')}
      </tbody>
    </table>`;
  } catch (e) {
    alan.innerHTML = `<p class="alt-not" style="padding:12px">Yüklenemedi: ${esc(e.message)}</p>`;
  }
}

$('#sponsorTabloAlani')?.addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-sp-sil]');
  if (!btn) return;
  const id = btn.dataset.spSil;
  if (!confirm('Bu sponsor kampanyayı silmek istiyor musunuz?')) return;
  btn.disabled = true;
  try {
    const res = await fetch('/api/admin/sponsor-vitrin/' + encodeURIComponent(id), { method: 'DELETE' });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(d.hata || 'Silinemedi');
    spMesaji('✅ Kampanya silindi.');
    await Promise.all([sponsorYukle(), ozetYukle()]);
  } catch (err) {
    spMesaji('❌ ' + err.message, false);
    btn.disabled = false;
  }
});

$('#spKaydetBtn')?.addEventListener('click', async () => {
  const btn = $('#spKaydetBtn');
  const marka = $('#spMarka')?.value.trim() || '';
  const baslik = $('#spBaslik')?.value.trim() || '';
  const kampanyaFiyat = Number($('#spKampanyaFiyat')?.value);
  const eskiFiyatVal = $('#spEskiFiyat')?.value;
  const eskiFiyat = eskiFiyatVal ? Number(eskiFiyatVal) : null;
  const yonlendirmeUrl = $('#spYonlendirmeUrl')?.value.trim() || '';
  const gorselUrl = $('#spGorselUrl')?.value.trim() || null;
  const rozetMetni = $('#spRozetMetni')?.value.trim() || 'HAFTANIN SPONSORLU FIRSATI';
  const aciklama = $('#spAciklama')?.value.trim() || '';
  const gun = Math.max(1, parseInt($('#spBitisGun')?.value, 10) || 14);

  if (!marka || !baslik || !(kampanyaFiyat > 0) || !yonlendirmeUrl) {
    spMesaji('❌ Marka, başlık, kampanya fiyatı ve hedef URL zorunludur.', false);
    return;
  }
  const simdi = Date.now();
  const payload = {
    marka,
    baslik,
    aciklama,
    kampanyaFiyat,
    eskiFiyat,
    yonlendirmeUrl,
    gorselUrl,
    rozetMetni,
    baslangicTarihi: new Date(simdi - 60000).toISOString(),
    bitisTarihi: new Date(simdi + gun * 24 * 3600 * 1000).toISOString(),
    aktif: true,
  };
  if (btn) btn.disabled = true;
  try {
    const res = await fetch('/api/admin/sponsor-vitrin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(d.hata || 'Kaydedilemedi');
    for (const id of ['#spMarka', '#spBaslik', '#spKampanyaFiyat', '#spEskiFiyat', '#spYonlendirmeUrl', '#spGorselUrl', '#spAciklama']) {
      if ($(id)) $(id).value = '';
    }
    spMesaji('✅ Sponsor kampanya yayınlandı.');
    await Promise.all([sponsorYukle(), ozetYukle()]);
  } catch (err) {
    spMesaji('❌ ' + err.message, false);
  } finally {
    if (btn) btn.disabled = false;
  }
});

function dmMesaji(metin, ok = true) {
  const el = $('#dmMesaj');
  if (!el) return;
  el.className = 'durum-mesaji ' + (ok ? 'ok' : 'hata');
  el.textContent = metin;
}

async function dogrulanmisYukle() {
  const alan = $('#dogrulanmisListe');
  if (!alan) return;
  try {
    const res = await fetch('/api/dogrulanmis-magazalar', { cache: 'no-store' });
    const d = await res.json();
    const liste = d.magazalar || [];
    if (!liste.length) {
      alan.innerHTML = '<p class="alt-not" style="padding:12px">Henüz doğrulanmış mağaza yok.</p>';
      return;
    }
    alan.innerHTML = `<table class="admin-tablo">
      <thead><tr><th>Mağaza (Site ID)</th><th>Rozet Metni</th><th>İşlem</th></tr></thead>
      <tbody>
        ${liste.map(m => `<tr>
          <td><b>${esc(m.siteId)}</b></td>
          <td>☑️ ${esc(m.rozetMetni)}</td>
          <td><button type="button" class="admin-mini-btn tehlike" data-dm-sil="${esc(m.siteId)}">Kaldır</button></td>
        </tr>`).join('')}
      </tbody>
    </table>`;
  } catch (e) {
    alan.innerHTML = `<p class="alt-not" style="padding:12px">Yüklenemedi: ${esc(e.message)}</p>`;
  }
}

$('#dogrulanmisListe')?.addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-dm-sil]');
  if (!btn) return;
  const siteId = btn.dataset.dmSil;
  btn.disabled = true;
  try {
    const res = await fetch('/api/admin/dogrulanmis-magaza/' + encodeURIComponent(siteId), { method: 'DELETE' });
    if (!res.ok) throw new Error('Kaldırılamadı');
    dmMesaji('✅ Rozet kaldırıldı.');
    await Promise.all([dogrulanmisYukle(), ozetYukle()]);
  } catch (err) {
    dmMesaji('❌ ' + err.message, false);
    btn.disabled = false;
  }
});

$('#dmEkleBtn')?.addEventListener('click', async () => {
  const siteId = ($('#dmSiteId')?.value || '').trim().toLowerCase();
  const rozetMetni = ($('#dmRozetMetni')?.value || '').trim() || 'Resmi Yetkili Satıcı';
  if (!siteId) return dmMesaji('❌ Site ID seçin veya yazın.', false);
  try {
    const res = await fetch('/api/admin/dogrulanmis-magaza', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ siteId, rozetMetni, aktif: true }),
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(d.hata || 'Kaydedilemedi');
    if ($('#dmSiteId')) $('#dmSiteId').value = '';
    dmMesaji('✅ Mavi tik kaydedildi.');
    await Promise.all([dogrulanmisYukle(), ozetYukle()]);
  } catch (err) {
    dmMesaji('❌ ' + err.message, false);
  }
});

/* ======================================================================
   🏥 Mağaza Adaptör Sağlığı
   ====================================================================== */

let saglikVeri = null;
let saglikSadeceHatali = false;
let saglikPollTimer = null;

function saglikDurumKodu(d) {
  return d?.durum || d?.status || 'bilinmiyor';
}

function saglikSureMetni(d) {
  const arama = Number.isFinite(d?.aramaMs) ? d.aramaMs : null;
  const urun = Number.isFinite(d?.urunMs) ? d.urunMs : null;
  if (arama != null && urun != null) return `${arama + urun} ms`;
  if (arama != null) return `${arama} ms`;
  if (d?.durationMs != null) return `${d.durationMs} ms`;
  return '—';
}

function saglikCiz() {
  const izgara = $('#saglikIzgara');
  const ozetEl = $('#saglikOzetSatiri');
  if (!izgara || !saglikVeri) return;
  const durumlar = saglikVeri.siteDurumlari || {};
  const liste = tumSiteler.length
    ? tumSiteler.map(s => ({ id: s.id, ad: s.ad, d: durumlar[s.id] || null }))
    : Object.entries(durumlar).map(([id, d]) => ({ id, ad: id, d }));

  const okSay = liste.filter(x => saglikDurumKodu(x.d) === 'ok').length;
  const bosSay = liste.filter(x => {
    const st = saglikDurumKodu(x.d);
    return st === 'bos_sonuc' || st === 'empty';
  }).length;
  const hataSay = liste.filter(x => {
    const st = saglikDurumKodu(x.d);
    return st !== 'ok' && st !== 'bos_sonuc' && st !== 'empty' && st !== 'bilinmiyor';
  }).length;
  const bilinmeyenSay = liste.length - okSay - bosSay - hataSay;

  if (ozetEl) {
    ozetEl.innerHTML =
      `Toplam <b>${liste.length}</b> mağaza · ` +
      `<span style="color:#047857;font-weight:700">🟢 ${okSay} sağlıklı</span> · ` +
      `<span style="color:#be123c;font-weight:700">🔴 ${hataSay} hatalı</span> · ` +
      `⚪ ${bosSay} sonuçsuz` +
      (bilinmeyenSay ? ` · ❓ ${bilinmeyenSay} taranmamış` : '') +
      (saglikVeri.sonKontrol ? ` · Son kontrol: <b>${tarih(saglikVeri.sonKontrol)}</b>` : '');
  }

  // Hatalı mağazalar her zaman en üstte görünsün
  const siraOncelik = (d) => {
    const st = saglikDurumKodu(d);
    if (st !== 'ok' && st !== 'bos_sonuc' && st !== 'empty' && st !== 'bilinmiyor') return 0;
    if (st === 'bos_sonuc' || st === 'empty') return 1;
    if (st === 'bilinmiyor') return 2;
    return 3;
  };
  const sirali = [...liste].sort((a, b) => (siraOncelik(a.d) - siraOncelik(b.d)) || a.ad.localeCompare(b.ad, 'tr'));

  const gosterilen = saglikSadeceHatali
    ? sirali.filter(x => saglikDurumKodu(x.d) !== 'ok')
    : sirali;
  if (!gosterilen.length) {
    izgara.innerHTML = '<p class="alt-not">Gösterilecek hatalı mağaza yok — tümü sağlıklı!</p>';
    return;
  }
  izgara.innerHTML = gosterilen.map(({ id, ad, d }) => {
    const st = saglikDurumKodu(d);
    const etiket = d?.etiket || (st === 'ok' ? 'aktif' : st);
    const sinif = st === 'ok' ? 'yesil' : (st === 'bos_sonuc' || st === 'empty' || st === 'bilinmiyor' ? 'gri' : 'kirmizi');
    const ms = saglikSureMetni(d);
    const hataMetni = d?.hata || d?.error || d?.reason || '';
    const fiyatNot = st === 'ok' && d?.ornekFiyat != null ? ` · ${tl(d.ornekFiyat)}` : '';
    const zamanNot = d?.kontrolTs ? ` · ${tarih(d.kontrolTs)}` : '';
    return `<div class="admin-saglik-oge${sinif === 'kirmizi' ? ' hatali' : ''}" title="${esc(hataMetni || etiket)}">
      <div class="admin-saglik-ust">
        <span><b>${esc(ad)}</b><br><small>${esc(id)} · ${ms}${fiyatNot}${zamanNot}</small></span>
        <span class="admin-durum-hap ${sinif}">${esc(etiket)}</span>
      </div>
      ${hataMetni ? `<div class="admin-saglik-hata">${esc(hataMetni)}</div>` : ''}
      ${sinif !== 'yesil' ? `<div class="admin-saglik-aksiyon"><button type="button" class="admin-mini-btn" data-saglik-tek="${esc(id)}">🔄 Tekrar yokla</button></div>` : ''}
    </div>`;
  }).join('');
}

function saglikIlerlemeYaz(veri) {
  const el = $('#saglikMesaj');
  if (!el || !veri?.calisiyor) return;
  const il = veri.ilerleme;
  el.className = 'durum-mesaji';
  el.textContent = il
    ? `🩺 Kontrol sürüyor: ${il.biten}/${il.toplam} mağaza (🟢 ${il.aktif} · 🔴 ${il.sorunlu}${il.sonSite ? ' · son: ' + il.sonSite : ''})…`
    : '🩺 Sağlık kontrolü arka planda çalışıyor…';
}

function saglikIzleBaslat(kullaniciBaslatti = false) {
  if (saglikPollTimer) return;
  const btn = $('#saglikKontrolBtn');
  if (btn) btn.disabled = true;
  saglikPollTimer = setInterval(async () => {
    const ok = await saglikYukle(false);
    if (!ok) return;
    if (saglikVeri?.calisiyor) {
      saglikIlerlemeYaz(saglikVeri);
      return;
    }
    clearInterval(saglikPollTimer);
    saglikPollTimer = null;
    if (btn) btn.disabled = false;
    await ozetYukle();
    const el = $('#saglikMesaj');
    if (el) {
      const son = saglikVeri?.sonSonuc;
      const oz = son?.ozet || {};
      const sureSn = son?.sureMs != null ? Math.round(son.sureMs / 1000) : null;
      const aktif = oz.aktif ?? saglikVeri?.aktif ?? 0;
      const sorunlu = oz.sorunlu ?? saglikVeri?.incelenecek ?? 0;
      const sonucsuz = oz.sonucsuz ?? saglikVeri?.sonucsuz ?? 0;
      el.className = 'durum-mesaji ' + (sorunlu > 0 ? 'hata' : 'ok');
      el.textContent = (kullaniciBaslatti ? '✅ Kontrol tamamlandı' : 'ℹ️ Son sağlık kontrolü tamamlandı')
        + (sureSn != null ? ` (${sureSn} sn)` : '')
        + `: 🟢 ${aktif} sağlıklı · 🔴 ${sorunlu} hatalı · ⚪ ${sonucsuz} sonuçsuz.`;
    }
  }, 2500);
}

async function saglikYukle(izlemeyiBaslat = true) {
  try {
    const res = await fetch('/api/health', { cache: 'no-store' });
    if (!res.ok) return false;
    saglikVeri = await res.json();
    saglikCiz();
    if (izlemeyiBaslat && saglikVeri?.calisiyor) {
      saglikIlerlemeYaz(saglikVeri);
      saglikIzleBaslat(false);
    }
    return true;
  } catch { return false; }
}

$('#saglikHataFiltreBtn')?.addEventListener('click', () => {
  saglikSadeceHatali = !saglikSadeceHatali;
  const btn = $('#saglikHataFiltreBtn');
  if (btn) btn.textContent = saglikSadeceHatali ? '📋 Tüm mağazaları göster' : '⚠️ Sadece hatalıları göster';
  saglikCiz();
});

$('#saglikIzgara')?.addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-saglik-tek]');
  if (!btn) return;
  const siteId = btn.dataset.saglikTek;
  const el = $('#saglikMesaj');
  btn.disabled = true;
  btn.textContent = 'Yoklanıyor…';
  if (el) { el.className = 'durum-mesaji'; el.textContent = `🩺 ${siteId} tekil sağlık kontrolü yapılıyor…`; }
  try {
    const res = await fetch('/api/health/check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ siteIds: [siteId], bildir: false }),
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(d.hata || 'Kontrol başarısız');
    const r = (d.sonuclar || [])[0];
    if (el) {
      el.className = 'durum-mesaji ' + (r?.durum === 'ok' ? 'ok' : 'hata');
      el.textContent = r?.durum === 'ok'
        ? `✅ ${r.siteName || siteId} sağlıklı (${r.aramaMs ?? '?'} ms).`
        : `⚠️ ${r?.siteName || siteId}: ${r?.hata || r?.durum || 'hata'}`;
    }
    await Promise.all([saglikYukle(false), ozetYukle()]);
  } catch (err) {
    if (el) { el.className = 'durum-mesaji hata'; el.textContent = '❌ ' + err.message; }
    btn.disabled = false;
    btn.textContent = '🔄 Tekrar yokla';
  }
});

$('#saglikKontrolBtn')?.addEventListener('click', async () => {
  const btn = $('#saglikKontrolBtn');
  const el = $('#saglikMesaj');
  if (btn) btn.disabled = true;
  if (el) { el.className = 'durum-mesaji'; el.textContent = '🩺 Sağlık kontrolü başlatılıyor…'; }
  try {
    const res = await fetch('/api/health/check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bildir: false, arkaplan: true }),
    });
    const d = await res.json().catch(() => ({}));
    if (res.status === 429) {
      if (el) { el.className = 'durum-mesaji'; el.textContent = '🩺 Sağlık kontrolü zaten çalışıyor — canlı ilerleme izleniyor…'; }
      saglikIzleBaslat(true);
      return;
    }
    if (!res.ok) throw new Error(d.hata || 'Sağlık kontrolü başlatılamadı');
    saglikIzleBaslat(true);
  } catch (err) {
    if (el) { el.className = 'durum-mesaji hata'; el.textContent = '❌ ' + err.message; }
    if (btn) btn.disabled = false;
  }
});

/* ======================================================================
   📢 WhatsApp Fırsat Kanalı (2026-11-05)
   ====================================================================== */

function waKanalMetaGorunumu() {
  const saglayici = $('#waKanalProvider')?.value || 'webhook';
  const metaAlan = $('#waKanalMetaAlan');
  if (metaAlan) metaAlan.hidden = saglayici !== 'meta';
  const etiket = $('#waKanalApiUrlEtiket');
  if (etiket) {
    etiket.textContent = saglayici === 'meta'
      ? 'Phone Number ID (alternatif alan)'
      : 'API / Instance URL';
  }
}

let waKanalTimer = null;
let waKanalKaydediliyor = false;

function waKanalMesaji(metin, tur = '') {
  const el = $('#waKanalMesaj');
  if (!el) return;
  el.textContent = metin;
  el.className = 'durum-mesaji' + (tur ? ' ' + tur : '');
  if (tur === 'ok') setTimeout(() => { if (el.textContent === metin) el.textContent = ''; }, 3500);
}

function waKanalFormDegeri() {
  return {
    firsatKanalEnabled: $('#waKanalEnabled')?.checked === true,
    provider: $('#waKanalProvider')?.value || 'webhook',
    channelId: $('#waKanalChannelId')?.value.trim() || '',
    apiUrl: $('#waKanalApiUrl')?.value.trim() || '',
    phoneNumberId: $('#waKanalPhoneId')?.value.trim() || '',
    apiVersion: $('#waKanalApiVersion')?.value.trim() || 'v21.0',
    resimliGonder: $('#waKanalResimli')?.checked !== false,
    davetUrl: $('#waKanalDavetUrl')?.value.trim() || '',
    token: $('#waKanalToken')?.value.trim() || undefined,
  };
}

async function waKanalAyarlariniKaydet() {
  if (waKanalKaydediliyor) return;
  waKanalKaydediliyor = true;
  try {
    const govde = waKanalFormDegeri();
    if (!govde.token) delete govde.token;
    const res = await fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ whatsapp: govde }),
    });
    const veri = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(veri.hata || 'Kaydedilemedi');
    const w = veri.whatsapp || {};
    if ($('#waKanalEnabled')) $('#waKanalEnabled').checked = !!w.firsatKanalEnabled;
    if ($('#waKanalProvider') && w.provider) $('#waKanalProvider').value = w.provider;
    if ($('#waKanalToken')) $('#waKanalToken').value = '';
    waKanalMetaGorunumu();
    waKanalMesaji(w.firsatKanalEnabled ? '✅ Kaydedildi — WhatsApp kanalı AÇIK' : '✅ Kaydedildi — kapalı', 'ok');
  } catch (e) {
    waKanalMesaji('⚠️ ' + String(e.message || e).slice(0, 120), 'hata');
  } finally {
    waKanalKaydediliyor = false;
  }
}

function waKanalKaydetGecikmeli() {
  clearTimeout(waKanalTimer);
  waKanalTimer = setTimeout(waKanalAyarlariniKaydet, 500);
}

(function waKanalOlaylari() {
  const alanlar = ['#waKanalEnabled', '#waKanalProvider', '#waKanalChannelId',
    '#waKanalApiUrl', '#waKanalToken', '#waKanalPhoneId',
    '#waKanalApiVersion', '#waKanalResimli', '#waKanalDavetUrl'];
  for (const sel of alanlar) {
    const el = $(sel);
    if (!el) continue;
    if (el.type === 'checkbox' || el.tagName === 'SELECT') {
      el.addEventListener('change', () => {
        waKanalMetaGorunumu();
        waKanalAyarlariniKaydet();
      });
    } else {
      el.addEventListener('input', waKanalKaydetGecikmeli);
    }
  }

  $('#waKanalKaydetBtn')?.addEventListener('click', waKanalAyarlariniKaydet);

  $('#waKanalTestBtn')?.addEventListener('click', async () => {
    const btn = $('#waKanalTestBtn');
    if (btn) btn.disabled = true;
    waKanalMesaji('Kaydedilip test mesajı gönderiliyor…');
    try {
      await waKanalAyarlariniKaydet();
      const res = await fetch('/api/alarm/test-whatsapp-kanal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kuru: false }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok || !d.ok) throw new Error(d.hata || 'Gönderilemedi');
      waKanalMesaji(`✅ Test gönderildi (${d.saglayici} · ${d.yontem})`, 'ok');
      const onizle = $('#waKanalOnizleme');
      if (onizle && d.kart?.metin) {
        onizle.textContent = d.kart.metin;
        onizle.hidden = false;
      }
    } catch (e) {
      waKanalMesaji('❌ ' + String(e.message || e).slice(0, 180), 'hata');
    } finally {
      if (btn) btn.disabled = false;
    }
  });

  $('#waKanalOnizleBtn')?.addEventListener('click', async () => {
    const onizle = $('#waKanalOnizleme');
    try {
      await waKanalAyarlariniKaydet();
      const res = await fetch('/api/alarm/test-whatsapp-kanal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kuru: true }),
      });
      const d = await res.json().catch(() => ({}));
      if (onizle && d.kart?.metin) {
        onizle.textContent = d.kart.metin;
        onizle.hidden = false;
      }
      if (!res.ok) throw new Error(d.hata || 'Ayarları kontrol edin');
      waKanalMesaji('👁️ Mesaj önizlemesi hazır (gönderilmedi).', 'ok');
    } catch (e) {
      waKanalMesaji('⚠️ ' + String(e.message || e).slice(0, 160), 'hata');
    }
  });
})();

/* ======================================================================
   ⚙️ Genel Ayarlar (SMTP / Botlar / Fırsat / Radar)
   ====================================================================== */

async function ayarlariYukle() {
  try {
    const res = await fetch('/api/settings');
    if (!res.ok) throw new Error('Ayarlar okunamadı');
    const s = await res.json();
    if ($('#alarmEmail')) $('#alarmEmail').value = s.alarmEmail || '';
    if ($('#smtpHost')) $('#smtpHost').value = s.smtp?.host || '';
    if ($('#smtpPort')) $('#smtpPort').value = s.smtp?.port || 587;
    if ($('#smtpUser')) $('#smtpUser').value = s.smtp?.user || '';
    if ($('#smtpFrom')) $('#smtpFrom').value = s.smtp?.from || '';
    if ($('#smtpSecure')) $('#smtpSecure').checked = !!s.smtp?.secure;
    if ($('#telegramEnabled')) $('#telegramEnabled').checked = !!s.telegram?.enabled;
    if ($('#telegramBotToken')) $('#telegramBotToken').value = s.telegram?.botToken || '';
    if ($('#telegramChatId')) $('#telegramChatId').value = s.telegram?.chatId || '';
    if ($('#whatsappEnabled')) $('#whatsappEnabled').checked = !!s.whatsapp?.enabled;
    if ($('#whatsappWebhookUrl')) $('#whatsappWebhookUrl').value = s.whatsapp?.webhookUrl || '';
    if ($('#whatsappPhone')) $('#whatsappPhone').value = s.whatsapp?.phone || '';
    if ($('#waKanalEnabled')) $('#waKanalEnabled').checked = !!s.whatsapp?.firsatKanalEnabled;
    if ($('#waKanalProvider')) $('#waKanalProvider').value = s.whatsapp?.provider || 'webhook';
    if ($('#waKanalChannelId')) $('#waKanalChannelId').value = s.whatsapp?.channelId || '';
    if ($('#waKanalApiUrl')) $('#waKanalApiUrl').value = s.whatsapp?.apiUrl || '';
    if ($('#waKanalToken')) $('#waKanalToken').value = '';
    if ($('#waKanalPhoneId')) $('#waKanalPhoneId').value = s.whatsapp?.phoneNumberId || '';
    if ($('#waKanalApiVersion')) $('#waKanalApiVersion').value = s.whatsapp?.apiVersion || 'v21.0';
    if ($('#waKanalResimli')) $('#waKanalResimli').checked = s.whatsapp?.resimliGonder !== false;
    waKanalMetaGorunumu();
    if ($('#firsatEnabled')) $('#firsatEnabled').checked = !!s.firsat?.enabled;
    if ($('#firsatKanal')) $('#firsatKanal').value = s.firsat?.kanal || '';
    if ($('#firsatDavetUrl')) $('#firsatDavetUrl').value = s.firsat?.davetUrl || '';
    if ($('#waKanalDavetUrl')) $('#waKanalDavetUrl').value = s.whatsapp?.davetUrl || '';
    if ($('#firsatMinIndirim')) $('#firsatMinIndirim').value = s.firsat?.minIndirim ?? 15;
    if ($('#firsatGunlukMax')) $('#firsatGunlukMax').value = s.firsat?.gunlukMax ?? 12;
    if ($('#firsatSaatAraligi')) $('#firsatSaatAraligi').value = s.firsat?.saatAraligi ?? 2;
    if ($('#radarEnabled')) $('#radarEnabled').checked = !!s.radar?.enabled;
    if ($('#radarSaatAraligi')) $('#radarSaatAraligi').value = s.radar?.saatAraligi ?? 4;
    if ($('#radarChatId')) $('#radarChatId').value = s.radar?.chatId || '';
  } catch (e) {
    mesaj('Ayarlar yüklenemedi: ' + e.message, false);
  }
}

function mesaj(text, ok = true) {
  const el = $('#kaydetMesaj');
  if (!el) return;
  el.className = 'durum-mesaji ' + (ok ? 'ok' : 'hata');
  el.textContent = text;
  setTimeout(() => { el.textContent = ''; }, 6000);
}

$('#kaydetBtn')?.addEventListener('click', async () => {
  const body = {
    alarmEmail: $('#alarmEmail')?.value.trim() || '',
    smtp: {
      host: $('#smtpHost')?.value.trim() || '',
      port: parseInt($('#smtpPort')?.value, 10) || 587,
      user: $('#smtpUser')?.value.trim() || '',
      from: $('#smtpFrom')?.value.trim() || '',
      secure: $('#smtpSecure')?.checked || false,
      pass: $('#smtpPass')?.value || undefined,
    },
    telegram: {
      enabled: $('#telegramEnabled')?.checked || false,
      botToken: $('#telegramBotToken')?.value.trim() || '',
      chatId: $('#telegramChatId')?.value.trim() || '',
    },
    whatsapp: {
      enabled: $('#whatsappEnabled')?.checked || false,
      webhookUrl: $('#whatsappWebhookUrl')?.value.trim() || '',
      phone: $('#whatsappPhone')?.value.trim() || '',
      firsatKanalEnabled: $('#waKanalEnabled')?.checked || false,
      provider: $('#waKanalProvider')?.value || 'webhook',
      channelId: $('#waKanalChannelId')?.value.trim() || '',
      apiUrl: $('#waKanalApiUrl')?.value.trim() || '',
      phoneNumberId: $('#waKanalPhoneId')?.value.trim() || '',
      apiVersion: $('#waKanalApiVersion')?.value.trim() || 'v21.0',
      resimliGonder: $('#waKanalResimli')?.checked !== false,
      token: $('#waKanalToken')?.value.trim() || undefined,
    },
    firsat: {
      enabled: $('#firsatEnabled')?.checked || false,
      kanal: $('#firsatKanal')?.value.trim() || '',
      davetUrl: $('#firsatDavetUrl')?.value.trim() || '',
      minIndirim: parseInt($('#firsatMinIndirim')?.value, 10) || 15,
      gunlukMax: parseInt($('#firsatGunlukMax')?.value, 10) || 12,
      saatAraligi: parseInt($('#firsatSaatAraligi')?.value, 10) || 2,
    },
    radar: {
      enabled: $('#radarEnabled')?.checked || false,
      saatAraligi: parseInt($('#radarSaatAraligi')?.value, 10) || 4,
      chatId: $('#radarChatId')?.value.trim() || '',
    },
  };
  if (!body.smtp.pass) delete body.smtp.pass;
  try {
    const res = await fetch('/api/settings', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error((await res.json()).hata || 'Kaydedilemedi');
    if ($('#smtpPass')) $('#smtpPass').value = '';
    mesaj('Ayarlar kaydedildi.');
    firsatDurumuYukle();
    discordDurumuYukle();
    ozetYukle();
  } catch (e) {
    mesaj(e.message, false);
  }
});

/* ======================================================================
   🤖 İndirim Botu Görevi
   ====================================================================== */

async function gorevDurumuYukle() {
  const el = $('#gorevDurumu');
  if (!el) return;
  try {
    const res = await fetch('/api/gorev');
    const g = await res.json();
    const saatler = (g.saatler || ['09:00', '12:00', '15:00', '18:00', '21:00']).join(', ');
    el.innerHTML =
      `Kontrol saatleri (günde ${(g.saatler || []).length || 5} kez): <b>${esc(saatler)}</b> · ` +
      `Sonraki kontrol: <b>${g.sonrakiCalisma ? new Date(g.sonrakiCalisma).toLocaleString('tr-TR') : '—'}</b> · ` +
      `Son çalışma: <b>${g.sonCalisma ? new Date(g.sonCalisma).toLocaleString('tr-TR') : 'henüz yapılmadı'}</b>` +
      (g.calisiyor ? ' · <b>şu an çalışıyor…</b>' : '');
  } catch { /* sessizce geç */ }
}

$('#calistirBtn')?.addEventListener('click', async () => {
  const el = $('#calismaSonuc');
  const btn = $('#calistirBtn');
  if (!btn || !el) return;
  btn.disabled = true;
  btn.textContent = 'Kontroller çalışıyor…';
  el.className = 'durum-mesaji';
  el.textContent = 'Siteler kontrol ediliyor (aynı anda en fazla 3 istek)…';
  try {
    const res = await fetch('/api/alarm/calistir', { method: 'POST' });
    const r = await res.json();
    if (!res.ok) throw new Error(r.hata || 'Kontrol başarısız');
    const satirlar = (r.sonuclar || []).map(s => {
      const kontroller = (s.kontroller || []).map(k =>
        `${esc(k.site)}: ${k.durum === 'ok' ? tl(k.fiyat) : 'kontrol edilemedi' + (k.fiyat != null ? ' (son bilinen: ' + tl(k.fiyat) + ')' : '')}`
      ).join(' · ');
      const bildirim = (s.bildirimler || []).length
        ? ' | ' + s.bildirimler.map(b => `${b.tur === 'hedef' ? 'hedef alarmı' : 'en ucuz değişti'} → ${b.gonderildi ? 'e-posta gönderildi' : 'gönderilemedi (' + esc(b.hata || '') + ')'}`).join(', ')
        : '';
      return `• ${esc(s.urun.slice(0, 70))} → ${kontroller}${bildirim}`;
    }).join('<br>');
    el.className = 'durum-mesaji ok';
    el.innerHTML = `Kontrol tamam (${((r.sureMs || 0) / 1000).toFixed(0)} sn, ${r.urunSayisi} ürün):<br>${satirlar}`;
    gorevDurumuYukle();
  } catch (e) {
    el.className = 'durum-mesaji hata';
    el.textContent = e.message;
  } finally {
    btn.disabled = false;
    btn.textContent = 'Kontrolleri şimdi çalıştır';
  }
});

$('#testEmailBtn')?.addEventListener('click', async () => {
  const el = $('#calismaSonuc');
  const btn = $('#testEmailBtn');
  if (!btn || !el) return;
  btn.disabled = true;
  try {
    const res = await fetch('/api/alarm/test-email', { method: 'POST' });
    const r = await res.json();
    if (!res.ok) throw new Error(r.hata || 'Gönderilemedi');
    el.className = 'durum-mesaji ok';
    el.textContent = 'Test e-postası gönderildi: ' + r.konu;
  } catch (e) {
    el.className = 'durum-mesaji hata';
    el.textContent = 'Test e-postası gönderilemedi: ' + e.message;
  } finally {
    btn.disabled = false;
  }
});

/* ======================================================================
   💳 Kazıma Sağlayıcı Kredileri & 🎟️ Kupon Toplayıcı
   ====================================================================== */

const KREDI_DURUM_METNI = {
  hazir: ['Hazır', 'iyi'],
  tukendi: ['Kredi tükendi', 'kotu'],
  anahtar_yok: ['Anahtar yok', 'notr'],
  sorgulanamadi: ['Sorgulanamadı', 'notr'],
};

async function kredileriYukle(taze = false) {
  const alan = $('#krediPanosu');
  const btn = $('#krediYenileBtn');
  if (!alan) return;
  if (taze && btn) { btn.disabled = true; btn.textContent = 'Sorgulanıyor…'; }
  try {
    const res = await fetch('/api/kredi' + (taze ? '?taze=1' : ''));
    const r = await res.json();
    if (!res.ok) throw new Error(r.hata || 'Sorgulanamadı');
    if ($('#krediSonGuncelleme')) $('#krediSonGuncelleme').textContent = 'Son güncelleme: ' + tarih(r.sonGuncelleme);
    alan.innerHTML = (r.saglayicilar || []).map(s => {
      const [durumMetni, durumSinif] = KREDI_DURUM_METNI[s.durum] || [s.durum, 'notr'];
      const rolSinif = s.yerel || s.rol === 'Birincil' ? 'iyi' : (s.rol === 'Pasif yedek' ? 'notr' : 'mavi');
      const bar = !s.yerel && s.yuzde != null
        ? `<div class="kredi-cubuk-dis" role="img" aria-label="kullanım %${s.yuzde}">
             <div class="kredi-cubuk ${s.yuzde >= 95 || s.durum === 'tukendi' ? 'kotu' : (s.yuzde >= 70 ? 'uyari' : '')}" style="width:${Math.max(s.yuzde, 2)}%"></div>
           </div>`
        : '';
      const kullanim = s.yerel
        ? 'Ücretsiz — kredi harcamaz'
        : s.limit != null
        ? `${sayi(s.kullanilan)} / ${sayi(s.limit)} kredi (${s.yuzde}%)`
        : `Bu ay ${sayi(s.kullanilan)} başarılı istek${s.limit == null && s.kalan == null ? ' (plan sınırı bildirilmiyor)' : ''}`;
      const kalanSatiri = !s.yerel && s.kalan != null ? `<b>${sayi(s.kalan)}</b> kredi kaldı` : '';
      const yenilenmeSatiri = !s.yerel && s.yenilenme
        ? `Yenilenme: <b>${tarih(s.yenilenme)}</b>` : '';
      const ayrinti = [kalanSatiri, yenilenmeSatiri].filter(Boolean).join(' · ') || '&nbsp;';
      return `<div class="kredi-ogesi">
        <div class="kredi-ust">
          <div class="kredi-baslik">
            <b>${esc(s.ad)}</b>
            <span class="rozet ${rolSinif}">${esc(s.rol)}</span>
            <span class="rozet ${durumSinif}">${esc(durumMetni)}</span>
          </div>
          <div class="kredi-metin">${kullanim}</div>
        </div>
        ${bar}
        <div class="kredi-alt">${ayrinti}</div>
        ${s.aciklama ? `<div class="kredi-not">${esc(s.aciklama)}</div>` : ''}
        ${s.not ? `<div class="kredi-not">${esc(s.not)}</div>` : ''}
        ${s.geciciNot ? `<div class="kredi-not">${esc(s.geciciNot)}</div>` : ''}
        ${s.hata ? `<div class="kredi-not kotu">${esc(s.hata)}</div>` : ''}
      </div>`;
    }).join('');
  } catch (e) {
    alan.innerHTML = '<p class="alt-not">Kredi bilgisi alınamadı: ' + esc(e.message) + '</p>';
  } finally {
    if (taze && btn) { btn.disabled = false; btn.textContent = 'Kredileri yenile'; }
  }
}

$('#krediYenileBtn')?.addEventListener('click', () => kredileriYukle(true));

const KAPSAM_ADI = {
  site: 'site geneli', kategori: 'kategori', uyelik: 'üyelere özel',
  uygulama: 'uygulamaya özel', kart: 'karta özel', belirsiz: 'kapsam belirsiz',
};

async function kuponlariYukle() {
  const alan = $('#kuponPanosu');
  if (!alan) return;
  try {
    const res = await fetch('/api/kuponlar');
    const r = await res.json();
    if (!res.ok) throw new Error(r.hata || 'Alınamadı');
    const toplam = (r.siteler || []).reduce((s, x) => s + x.kampanyalar.length, 0);
    if ($('#kuponSonGuncelleme')) {
      $('#kuponSonGuncelleme').textContent = r.sonGuncelleme
        ? 'Son toplama: ' + tarih(r.sonGuncelleme) + ' · ' + toplam + ' kampanya'
        : 'Henüz toplanmadı';
    }
    if (!toplam) {
      alan.innerHTML = '<p class="alt-not">Henüz kampanya toplanmadı. "Kuponları şimdi topla" ile başlatabilirsin.</p>';
      return;
    }
    alan.innerHTML = (r.siteler || []).filter(s => s.kampanyalar.length).map(s => {
      const satirlar = s.kampanyalar.map(k => {
        const ind = k.indirim.tip === 'yuzde' ? '%' + k.indirim.deger : sayi(k.indirim.deger) + ' TL';
        const etiketler = [KAPSAM_ADI[k.kapsam] || k.kapsam];
        if (k.kategori) etiketler.push(k.kategori);
        if (k.minSepet) etiketler.push(sayi(k.minSepet) + ' TL üzeri');
        if (k.kodu) etiketler.push('kod: ' + k.kodu);
        const uygulanir = k.kapsam === 'site' && !k.kodu;
        return `<li class="${uygulanir ? 'iyi' : ''}"><b>${esc(ind)}</b> — ${esc(k.metin)}
          <span class="kupon-etiket">${esc(etiketler.join(' · '))}</span></li>`;
      }).join('');
      return `<div class="kredi-ogesi">
        <div class="kredi-ust"><div class="kredi-baslik"><b>${esc(s.ad)}</b>
          <span class="rozet mavi">${s.kampanyalar.length} kampanya</span></div>
          <div class="kredi-metin">${s.sonGuncelleme ? tarih(s.sonGuncelleme) : '—'}</div></div>
        <ul class="kupon-liste">${satirlar}</ul>
        ${s.hata ? `<div class="kredi-not">${esc(s.hata)}</div>` : ''}
      </div>`;
    }).join('');
  } catch (e) {
    alan.innerHTML = '<p class="alt-not">Kuponlar alınamadı: ' + esc(e.message) + '</p>';
  }
}

$('#kuponToplaBtn')?.addEventListener('click', async () => {
  const btn = $('#kuponToplaBtn');
  if (!btn) return;
  btn.disabled = true;
  btn.textContent = 'Toplanıyor… (1-2 dakika)';
  try {
    const res = await fetch('/api/kuponlar/topla', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    const r = await res.json();
    if (!res.ok || r.ok === false) throw new Error(r.hata || 'Toplama başarısız');
    await kuponlariYukle();
  } catch (e) {
    if ($('#kuponSonGuncelleme')) $('#kuponSonGuncelleme').textContent = 'Toplama hatası: ' + e.message;
  } finally {
    btn.disabled = false;
    btn.textContent = 'Kuponları şimdi topla';
  }
});

/* ======================================================================
   📢 Otonom Fırsat Kanalı & Telegram/WhatsApp Testleri
   ====================================================================== */

async function firsatDurumuYukle() {
  const el = $('#firsatDurum');
  if (!el) return;
  try {
    const res = await fetch('/api/firsat/durum');
    const d = await res.json();
    const a = d.ayar || {};
    const son = (d.son || []).find(x => x.durum === 'gonderildi');
    const yp = d.yayinPlani || null;
    const ap = yp?.aktifPencere || null;
    const pencereBilgi = yp && ap
      ? `<br>🕒 Yayın penceresi (<b>${esc(yp.saatMetni || '')} TR</b>): <b>${esc(ap.etiket || '')}</b> — ${esc(ap.neAtilir || '')}`
        + ` · Spam kotası: <b>${yp.bugunKanal ?? 0}/${yp.gunlukKanalMax ?? 8}</b>`
        + (yp.kalanCooldownDk > 0 ? ` · Sonraki yayın: <b>${yp.kalanCooldownDk} dk</b> sonra` : ' · Yayın beklemesi: <b>Hazır</b>')
        + ` · 20:00 Borsa özeti: <b>${yp.ozetGonderildiBugun ? '✅ Atıldı' : '⏳ Bekliyor'}</b>`
      : '';
    el.innerHTML =
      `Bugün paylaşılan: <b>${d.bugun ?? 0}</b> / ${a.gunlukMax ?? 12} · ` +
      `Toplam: <b>${d.toplam ?? 0}</b> · ` +
      `Durum: ${a.enabled ? '<span style="color:#10b981;font-weight:700">🟢 Açık (Aktif)</span>' : '<span style="color:#64748b;font-weight:700">⚪ Kapalı</span>'}` +
      (d.sonCalisma ? ` · Son çalışma: ${new Date(d.sonCalisma).toLocaleString('tr-TR')}` : '') +
      pencereBilgi +
      (son ? `<br>Son paylaşım: ${esc(son.urun || '')} — %${esc(String(son.indirim ?? ''))} (${esc(son.site || '')})` : '');
  } catch (e) {
    el.textContent = 'Fırsat durumu okunamadı: ' + e.message;
  }
}

let firsatKaydetTimer = null;
let firsatKaydediliyor = false;

function firsatKaydetMesaji(metin, tur = '') {
  const el = $('#firsatKaydetMesaj');
  if (!el) return;
  el.textContent = metin;
  el.className = 'durum-mesaji' + (tur ? ' ' + tur : '');
  if (tur === 'ok') setTimeout(() => { if (el.textContent === metin) el.textContent = ''; }, 3500);
}

function firsatFormDegeri() {
  const sinirla = (sel, varsayilan, min, max) => {
    const n = parseInt($(sel)?.value, 10);
    if (!Number.isFinite(n)) return varsayilan;
    return Math.min(max, Math.max(min, n));
  };
  return {
    enabled: $('#firsatEnabled')?.checked === true,
    kanal: $('#firsatKanal')?.value.trim() || '',
    davetUrl: $('#firsatDavetUrl')?.value.trim() || '',
    minIndirim: sinirla('#firsatMinIndirim', 15, 1, 95),
    gunlukMax: sinirla('#firsatGunlukMax', 12, 1, 100),
    saatAraligi: sinirla('#firsatSaatAraligi', 2, 1, 24),
  };
}

async function firsatAyarlariniKaydet() {
  if (firsatKaydediliyor) return;
  firsatKaydediliyor = true;
  firsatKaydetMesaji('Kaydediliyor…');
  try {
    const res = await fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ firsat: firsatFormDegeri() }),
    });
    const veri = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(veri.hata || 'Kaydedilemedi');
    const f = veri.firsat || {};
    if ($('#firsatEnabled')) $('#firsatEnabled').checked = !!f.enabled;
    if ($('#firsatMinIndirim') && f.minIndirim != null) $('#firsatMinIndirim').value = f.minIndirim;
    if ($('#firsatGunlukMax') && f.gunlukMax != null) $('#firsatGunlukMax').value = f.gunlukMax;
    if ($('#firsatSaatAraligi') && f.saatAraligi != null) $('#firsatSaatAraligi').value = f.saatAraligi;
    firsatKaydetMesaji(f.enabled ? '✅ Kaydedildi — kanal paylaşımı AÇIK' : '✅ Kaydedildi — kanal paylaşımı kapalı', 'ok');
    firsatDurumuYukle();
    discordDurumuYukle();
    ozetYukle();
  } catch (e) {
    firsatKaydetMesaji('❌ ' + e.message, 'hata');
  } finally {
    firsatKaydediliyor = false;
  }
}

function firsatKaydetGecikmeli() {
  clearTimeout(firsatKaydetTimer);
  firsatKaydetMesaji('Kaydediliyor…');
  firsatKaydetTimer = setTimeout(firsatAyarlariniKaydet, 500);
}

$('#firsatEnabled')?.addEventListener('change', () => {
  clearTimeout(firsatKaydetTimer);
  firsatAyarlariniKaydet();
});
for (const sel of ['#firsatKanal', '#firsatDavetUrl', '#firsatMinIndirim', '#firsatGunlukMax', '#firsatSaatAraligi']) {
  $(sel)?.addEventListener('input', firsatKaydetGecikmeli);
  $(sel)?.addEventListener('change', firsatKaydetGecikmeli);
}
window.addEventListener('pagehide', () => {
  if (!firsatKaydetTimer) return;
  clearTimeout(firsatKaydetTimer);
  firsatKaydetTimer = null;
  try {
    const veri = JSON.stringify({ firsat: firsatFormDegeri() });
    fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: veri,
      keepalive: true,
    });
  } catch { /* yoksay */ }
});

/* ======================================================================
   🎮 Discord Global Fırsat & Borsa Kartı Kanalı (US / EU)
   ====================================================================== */
function discordMesaji(metin, tur = '') {
  const el = $('#discordKaydetMesaj');
  if (!el) return;
  el.textContent = metin;
  el.className = 'durum-mesaji' + (tur ? ' ' + tur : '');
}

function discordFormDegeri() {
  const govde = {
    enabled: $('#discordEnabled')?.checked === true,
    davetUrl: $('#discordDavetUrl')?.value.trim() || '',
    market: $('#discordMarket')?.value || 'us',
    minIndirim: Number($('#discordMinIndirim')?.value) || 15,
    gunlukMax: Number($('#discordGunlukMax')?.value) || 6,
    saatAraligi: Number($('#discordSaatAraligi')?.value) || 3,
  };
  const ana = $('#discordWebhookUrl')?.value.trim();
  const borsa = $('#discordBorsaWebhookUrl')?.value.trim();
  const kamp = $('#discordKampanyaWebhookUrl')?.value.trim();
  if (ana) govde.webhookUrl = ana;
  if (borsa) govde.borsaWebhookUrl = borsa;
  if (kamp) govde.kampanyaWebhookUrl = kamp;
  return govde;
}

async function discordDurumuYukle() {
  const el = $('#discordDurum');
  if (!el) return;
  try {
    const res = await fetch('/api/discord/durum');
    if (!res.ok) return;
    const d = await res.json();
    const a = d.ayar || {};
    if ($('#discordEnabled')) $('#discordEnabled').checked = !!a.enabled;
    if ($('#discordMarket') && a.market) $('#discordMarket').value = a.market;
    if ($('#discordMinIndirim') && a.minIndirim != null) $('#discordMinIndirim').value = a.minIndirim;
    if ($('#discordGunlukMax') && a.gunlukMax != null) $('#discordGunlukMax').value = a.gunlukMax;
    if ($('#discordSaatAraligi') && a.saatAraligi != null) $('#discordSaatAraligi').value = a.saatAraligi;
    if ($('#discordDavetUrl') && document.activeElement !== $('#discordDavetUrl')) {
      $('#discordDavetUrl').value = a.davetUrl || '';
    }
    const hint = $('#discordWebhookHint');
    if (hint) {
      hint.textContent = d.webhookKayitli
        ? `✅ Kayıtlı ana webhook: ${a.webhookMaskeli}` + (d.borsaWebhookKayitli ? ' · Borsa özel ✓' : '') + (d.kampanyaWebhookKayitli ? ' · Kampanya özel ✓' : '')
        : '⚠️ Henüz Discord Webhook URL kaydedilmedi (Discord Kanal Ayarları → Entegrasyonlar → Webhook).';
    }
    const yp = d.yayinPlani || {};
    const ap = yp.aktifPencere || {};
    const son = (d.son || [])[0];
    el.innerHTML =
      `Bugün paylaşılan: <b>${d.bugun ?? 0}</b> / ${a.gunlukMax ?? 6} · ` +
      `Toplam: <b>${d.toplam ?? 0}</b> · ` +
      `Durum: ${a.enabled ? '<span style="color:#10b981;font-weight:700">🟢 Açık</span>' : '<span style="color:#64748b;font-weight:700">⚪ Kapalı</span>'}` +
      (ap.etiket ? `<br>🕒 Pencere (<b>${esc(yp.saatMetni || '')} ET</b>): <b>${esc(ap.etiket)}</b> — ${esc(ap.neAtilir || '')}`
        + (yp.kalanCooldownDk > 0 ? ` · Sonraki yayın: <b>${yp.kalanCooldownDk} dk</b> sonra` : ' · Yayın beklemesi: <b>Hazır</b>') : '') +
      (son ? `<br>Son işlem: [${esc(son.tip || '')}] ${esc(son.baslik || '')}` : '');
  } catch { /* sessiz */ }
}

async function discordAyarlariniKaydet() {
  discordMesaji('Kaydediliyor…');
  try {
    const res = await fetch('/api/discord/ayar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(discordFormDegeri()),
    });
    const veri = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(veri.hata || 'Kaydedilemedi');
    if ($('#discordWebhookUrl')) $('#discordWebhookUrl').value = '';
    if ($('#discordBorsaWebhookUrl')) $('#discordBorsaWebhookUrl').value = '';
    if ($('#discordKampanyaWebhookUrl')) $('#discordKampanyaWebhookUrl').value = '';
    discordMesaji(veri.ayar?.enabled ? '✅ Kaydedildi — Discord kanalı AÇIK' : '✅ Discord ayarları kaydedildi', 'ok');
    discordDurumuYukle();
  } catch (e) {
    discordMesaji('❌ ' + String(e.message || e).slice(0, 140), 'hata');
  }
}

$('#discordKaydetBtn')?.addEventListener('click', discordAyarlariniKaydet);
$('#discordEnabled')?.addEventListener('change', discordAyarlariniKaydet);

$('#discordTestBtn')?.addEventListener('click', async () => {
  const btn = $('#discordTestBtn');
  btn.disabled = true;
  discordMesaji('Test mesajı gönderiliyor…');
  try {
    await discordAyarlariniKaydet();
    const res = await fetch('/api/discord/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    const veri = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(veri.hata || 'Test gönderilemedi');
    discordMesaji('✅ Discord sunucuna test mesajı gönderildi!', 'ok');
  } catch (e) {
    discordMesaji('❌ ' + String(e.message || e).slice(0, 160), 'hata');
  } finally {
    btn.disabled = false;
  }
});

$('#discordCalistirBtn')?.addEventListener('click', async () => {
  const btn = $('#discordCalistirBtn');
  btn.disabled = true;
  discordMesaji('Global fırsat taranıyor ve gönderiliyor…');
  try {
    const res = await fetch('/api/discord/calistir', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ saatKuraliAtla: true }),
    });
    const veri = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(veri.hata || 'Çalıştırılamadı');
    discordMesaji(
      veri.gonderilen > 0
        ? `✅ Paylaşıldı (${veri.tip}): ${String(veri.baslik || '').slice(0, 70)}`
        : `ℹ️ Paylaşılmadı: ${veri.neden || 'uygun yeni aday yok'}`,
      veri.gonderilen > 0 ? 'ok' : '',
    );
    discordDurumuYukle();
  } catch (e) {
    discordMesaji('❌ ' + String(e.message || e).slice(0, 160), 'hata');
  } finally {
    btn.disabled = false;
  }
});

$('#firsatKaydetBtn')?.addEventListener('click', firsatAyarlariniKaydet);

$('#firsatTestBtn')?.addEventListener('click', async () => {
  const el = $('#firsatTestMesaj');
  if (!el) return;
  el.className = 'durum-mesaji';
  el.textContent = 'Önce ayarlar kaydediliyor…';
  const btn = $('#firsatTestBtn');
  if (btn) btn.disabled = true;
  try {
    await firsatAyarlariniKaydet();
    el.textContent = 'Test paylaşımı Telegram kanalına iletiliyor…';
    const res = await fetch('/api/firsat/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kanal: $('#firsatKanal')?.value.trim() || '',
        botToken: $('#telegramBotToken')?.value.trim() || undefined,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.hata || 'Test paylaşımı gönderilemedi');
    el.className = 'durum-mesaji ok';
    el.textContent = `✅ Test paylaşımı iletildi (${data.yontem}${data.gercekFirsat ? ', gerçek fırsat' : ', bağlantı testi'}).`;
    firsatDurumuYukle();
  } catch (e) {
    el.className = 'durum-mesaji hata';
    el.textContent = '❌ ' + e.message;
  } finally {
    if (btn) btn.disabled = false;
  }
});

$('#firsatCalistirBtn')?.addEventListener('click', async () => {
  const el = $('#firsatTestMesaj');
  const btn = $('#firsatCalistirBtn');
  if (btn) btn.disabled = true;
  if (el) { el.className = 'durum-mesaji'; el.textContent = 'Fırsatlar taranıyor…'; }
  try {
    await firsatAyarlariniKaydet();
    const res = await fetch('/api/firsat/calistir', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ gonder: true }),
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(d.hata || 'Tarama hatası');
    if (el) {
      el.className = 'durum-mesaji ok';
      el.textContent = `✅ Fırsat taraması tamam: ${d.gonderilen ?? 0} paylaşım gönderildi.`;
    }
    firsatDurumuYukle();
    discordDurumuYukle();
    ozetYukle();
  } catch (e) {
    if (el) { el.className = 'durum-mesaji hata'; el.textContent = '❌ ' + e.message; }
  } finally {
    if (btn) btn.disabled = false;
  }
});

$('#telegramTestBtn')?.addEventListener('click', async () => {
  const btn = $('#telegramTestBtn');
  const el = $('#telegramTestMesaj');
  const eskiMetin = btn ? btn.textContent : '';
  const eskiSinif = btn ? btn.className : '';

  if (btn) {
    btn.disabled = true;
    btn.textContent = '⏳ Gönderiliyor...';
  }
  el.className = 'durum-mesaji';
  el.textContent = '';

  const botToken = $('#telegramBotToken')?.value.trim();
  const chatId = $('#telegramChatId')?.value.trim();

  try {
    const res = await fetch('/api/alarm/test-telegram', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ botToken, chatId }),
    });
    const text = await res.text();
    let data;
    try { data = JSON.parse(text); } catch {
      throw new Error('Sunucu yanıtı: ' + text.slice(0, 120));
    }
    if (!res.ok) throw new Error(data.hata || 'Telegram hatası');

    if (btn) {
      btn.textContent = '✓ Test İletildi!';
      btn.classList.add('btn-kopyalandi');
    }
    const botEki = data?.bot?.username ? ` · 🤖 @${data.bot.username}` : '';
    el.className = 'durum-mesaji';
    el.innerHTML = `<span class="telegram-test-basarili">`
      + `✅ <b>Telegram botunuz başarıyla doğrulandı!</b><br>`
      + `Test mesajı uygulamanıza iletildi${esc(botEki)}.`
      + (data?.tarih ? `<br><span class="ipucu">🕒 ${esc(data.tarih)}</span>` : '')
      + '</span>';
  } catch (e) {
    el.className = 'durum-mesaji';
    el.innerHTML = `<span class="telegram-test-hata">`
      + `❌ <b>Telegram Hatası:</b> ${esc(String(e.message || e).slice(0, 220))}`
      + '</span>';
  } finally {
    if (btn) {
      setTimeout(() => {
        btn.disabled = false;
        btn.textContent = eskiMetin;
        btn.className = eskiSinif;
      }, 3000);
    }
  }
});

$('#whatsappTestBtn')?.addEventListener('click', async () => {
  const el = $('#whatsappTestMesaj');
  el.className = 'durum-mesaji';
  el.textContent = 'Gönderiliyor...';

  const webhookUrl = $('#whatsappWebhookUrl')?.value.trim();
  const phone = $('#whatsappPhone')?.value.trim();

  try {
    const res = await fetch('/api/alarm/test-whatsapp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ webhookUrl, phone }),
    });
    const text = await res.text();
    let data;
    try { data = JSON.parse(text); } catch {
      throw new Error('Sunucu yanıtı: ' + text.slice(0, 120));
    }
    if (!res.ok) throw new Error(data.hata || 'WhatsApp hatası');
    el.className = 'durum-mesaji ok';
    el.textContent = '✅ WhatsApp test mesajı başarıyla iletildi!';
  } catch (e) {
    el.className = 'durum-mesaji hata';
    el.textContent = '❌ ' + e.message;
  }
});

/* ======================================================================
   🧹 Veritabanı / Önbellek / Log Bakımı (2026-11-01)
   ====================================================================== */

function bakimTarih(iso) {
  if (!iso) return '—';
  try { return new Date(iso).toLocaleString('tr-TR'); } catch { return '—'; }
}

async function dbBakimDurumYukle() {
  const el = $('#dbBakimDurum');
  if (!el) return;
  try {
    const res = await fetch('/api/db/bakim');
    const d = await res.json();
    if (!res.ok) throw new Error(d.hata || 'Okunamadı');
    const b = d.boyutlar || {};
    el.innerHTML =
      `Veritabanı: <b>${b.dbMb ?? '—'} MB</b> · WAL: <b>${b.walMb ?? '—'} MB</b>`
      + ` · Önbellek: <b>${Number(d.saklama?.onbellekGun ?? 30)} gün</b> saklanır<br>`
      + `Son bakım: <b>${bakimTarih(d.sonCalisma)}</b>`
      + (d.sureMs ? ` · ${d.sureMs} ms` : '')
      + (d.temizlenenDosya ? ` · ${d.temizlenenDosya} dosya / ${d.kazanilanMb} MB` : '')
      + (d.calisiyor ? ' · <i>şu anda çalışıyor…</i>' : '');
  } catch (e) {
    el.textContent = 'Bakım durumu okunamadı: ' + e.message;
  }
}

async function dbBakimCalistirVeGoster(kuru) {
  const el = $('#dbBakimSonuc');
  const btn = kuru ? $('#dbBakimKuruBtn') : $('#dbBakimBtn');
  if (!el || !btn) return;
  el.className = 'durum-mesaji';
  el.textContent = kuru ? 'Taranıyor (silme yapılmaz)…' : 'Bakım çalışıyor… (büyük önbellekte birkaç saniye)';
  btn.disabled = true;
  try {
    const res = await fetch('/api/db/bakim', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kuru: !!kuru }),
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(d.hata || 'Bakım başarısız');
    const cp = d.walCheckpoint || {};
    el.className = 'durum-mesaji ' + (d.hatalar?.length ? 'hata' : 'ok');
    el.innerHTML =
      `${d.ok ? '✅' : '⚠️'} <b>${d.kuru ? 'Tarama' : 'Bakım'} tamamlandı</b> (${d.sureMs} ms)<br>`
      + `WAL: ${d.db?.once?.walMb ?? '—'} → <b>${d.db?.sonra?.walMb ?? '—'} MB</b>`
      + ` (busy=${cp.busy ?? 0}, checkpointed=${cp.checkpointed ?? 0})<br>`
      + `Önbellek: <b>${d.temizlenenOnbellekDosyaSayisi}</b> dosya silindi, `
      + `<b>${d.kazanilanDiskMb} MB</b> kazanıldı`
      + (d.onbellek ? ` · ${d.onbellek.tarandi} tarandı, ${d.onbellek.atlanan} korundu` : '') + '<br>'
      + `Snapshot: ${d.silinenSnapshotSayisi} · Fırsat: ${d.silinenFirsatSayisi} · `
      + `İş: ${d.silinenJobSayisi} · Sağlık: ${d.silinenSaglikSayisi} kayıt silindi`
      + (d.log?.rotasyon?.dondu ? `<br>Log rotasyonu: ${d.log.rotasyon.dosya}` : '')
      + (d.hatalar?.length ? `<br>⚠️ ${d.hatalar.map(esc).join(' · ')}` : '');
    dbBakimDurumYukle();
    ozetYukle();
  } catch (e) {
    el.className = 'durum-mesaji hata';
    el.textContent = '❌ ' + e.message;
  } finally {
    btn.disabled = false;
  }
}

$('#dbBakimBtn')?.addEventListener('click', () => dbBakimCalistirVeGoster(false));
$('#dbBakimKuruBtn')?.addEventListener('click', () => dbBakimCalistirVeGoster(true));

$('#logRotateBtn')?.addEventListener('click', async () => {
  const el = $('#dbBakimSonuc');
  try {
    const res = await fetch('/api/log/rotate', { method: 'POST' });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(d.hata || 'Log döndürülemedi');
    if (el) { el.className = 'durum-mesaji ok'; el.textContent = d.dondu ? `✅ Log döndürüldü: ${d.dosya}` : 'ℹ️ Log boyutu henüz eşik altında.'; }
  } catch (e) {
    if (el) { el.className = 'durum-mesaji hata'; el.textContent = '❌ ' + e.message; }
  }
});

$('#logCleanupBtn')?.addEventListener('click', async () => {
  const el = $('#dbBakimSonuc');
  try {
    const res = await fetch('/api/log/cleanup', { method: 'POST' });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(d.hata || 'Log temizlenemedi');
    if (el) { el.className = 'durum-mesaji ok'; el.textContent = `✅ Eski log arşivleri temizlendi (${d.silinen ?? 0} dosya).`; }
  } catch (e) {
    if (el) { el.className = 'durum-mesaji hata'; el.textContent = '❌ ' + e.message; }
  }
});

/* ======================================================================
   🎯 Otonom Fiyat Radarı (2026-11-02)
   ====================================================================== */

let radarKaydetTimer = null;
let radarKaydediliyor = false;
let radarPollTimer = null;
let radarKatalog = [];

function radarMesaj(secici, metin, tur = '') {
  const el = $(secici);
  if (!el) return;
  el.textContent = metin;
  el.className = 'durum-mesaji' + (tur ? ' ' + tur : '');
}

function radarFormDegeri() {
  const n = parseInt($('#radarSaatAraligi')?.value, 10);
  let chat = $('#radarChatId')?.value.trim() || '';
  if (chat && !/^[-0-9]/.test(chat) && !chat.startsWith('@')) {
    chat = '@' + chat;
  }
  return {
    enabled: $('#radarEnabled')?.checked === true,
    saatAraligi: Number.isFinite(n) ? Math.min(24, Math.max(1, n)) : 4,
    chatId: chat,
  };
}

async function radarAyarlariniKaydet() {
  if (radarKaydediliyor) return;
  radarKaydediliyor = true;
  radarMesaj('#radarKaydetMesaj', 'Kaydediliyor…');
  try {
    const res = await fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ radar: radarFormDegeri() }),
    });
    const veri = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(veri.hata || 'Kaydedilemedi');
    const r = veri.radar || {};
    if ($('#radarEnabled')) $('#radarEnabled').checked = !!r.enabled;
    if ($('#radarSaatAraligi') && r.saatAraligi != null) $('#radarSaatAraligi').value = r.saatAraligi;
    if ($('#radarChatId') && typeof r.chatId === 'string') $('#radarChatId').value = r.chatId;
    radarMesaj('#radarKaydetMesaj',
      r.enabled ? '✅ Kaydedildi — otonom radar AÇIK' : '✅ Kaydedildi — radar kapalı', 'ok');
    setTimeout(() => {
      const el = $('#radarKaydetMesaj');
      if (el && el.textContent.startsWith('✅')) el.textContent = '';
    }, 3500);
    radarDurumuYukle();
    ozetYukle();
  } catch (e) {
    radarMesaj('#radarKaydetMesaj', '❌ ' + e.message, 'hata');
  } finally {
    radarKaydediliyor = false;
  }
}

function radarKaydetGecikmeli() {
  clearTimeout(radarKaydetTimer);
  radarMesaj('#radarKaydetMesaj', 'Kaydediliyor…');
  radarKaydetTimer = setTimeout(radarAyarlariniKaydet, 500);
}

$('#radarKaydetBtn')?.addEventListener('click', radarAyarlariniKaydet);
$('#radarEnabled')?.addEventListener('change', () => {
  clearTimeout(radarKaydetTimer);
  radarAyarlariniKaydet();
});
for (const sel of ['#radarSaatAraligi', '#radarChatId']) {
  $(sel)?.addEventListener('input', radarKaydetGecikmeli);
  $(sel)?.addEventListener('change', radarKaydetGecikmeli);
}
window.addEventListener('pagehide', () => {
  if (!radarKaydetTimer) return;
  clearTimeout(radarKaydetTimer);
  radarKaydetTimer = null;
  try {
    fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ radar: radarFormDegeri() }),
      keepalive: true,
    });
  } catch { /* yoksay */ }
});

function radarKategoriEtiket(k) {
  if (k === 'filament') return '🧵 Filament';
  if (k === 'yazici') return '🖨️ Yazıcı';
  return '📦 Diğer';
}

function radarKatalogCiz() {
  const liste = $('#radarKatalogListe');
  const sayiEl = $('#radarKatalogSayisi');
  if (!liste) return;
  if (sayiEl) sayiEl.textContent = `(${radarKatalog.length} ürün)`;
  if (!radarKatalog.length) {
    liste.innerHTML = '<li><span class="radar-urun-sorgu">Katalog boş — aşağıdan ürün ekleyin.</span></li>';
    return;
  }
  liste.innerHTML = radarKatalog.map(k => `
    <li>
      <span>
        <span class="radar-urun-ad">${esc(k.ad)}</span>
        <span class="radar-kategori-rozet">${radarKategoriEtiket(k.kategori)}</span>
        ${k.sorgu && k.sorgu !== k.ad ? `<span class="radar-urun-sorgu">Arama: ${esc(k.sorgu)}</span>` : ''}
        ${k.url ? `<span class="radar-urun-sorgu">Sabit link: ${esc(k.url)}</span>` : ''}
      </span>
      <button type="button" data-radar-sil="${Number(k.id)}" aria-label="${esc(k.ad)} ürününü katalogdan çıkar">Çıkar</button>
    </li>
  `).join('');
}

$('#radarKatalogListe')?.addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-radar-sil]');
  if (!btn) return;
  const id = Number(btn.dataset.radarSil);
  if (!Number.isFinite(id)) return;
  btn.disabled = true;
  try {
    const res = await fetch('/api/radar/katalog/' + id, { method: 'DELETE' });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(d.hata || 'Silinemedi');
    radarMesaj('#radarKatalogMesaj', '✅ Ürün katalogdan çıkarıldı.', 'ok');
    radarDurumuYukle();
    ozetYukle();
  } catch (err) {
    radarMesaj('#radarKatalogMesaj', '❌ ' + err.message, 'hata');
    btn.disabled = false;
  }
});

$('#radarEkleBtn')?.addEventListener('click', async () => {
  const ad = $('#radarYeniAd')?.value.trim() || '';
  const sorgu = $('#radarYeniSorgu')?.value.trim() || '';
  const kategori = $('#radarYeniKategori')?.value || 'genel';
  const url = String($('#radarYeniUrl')?.value || '').trim();
  if (ad.length < 2) {
    radarMesaj('#radarKatalogMesaj', '❌ Ürün adı en az 2 karakter olmalı.', 'hata');
    return;
  }
  const btn = $('#radarEkleBtn');
  if (btn) btn.disabled = true;
  try {
    const res = await fetch('/api/radar/katalog', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ad, sorgu: sorgu || ad, kategori, url: url || null }),
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(d.hata || 'Eklenemedi');
    if ($('#radarYeniAd')) $('#radarYeniAd').value = '';
    if ($('#radarYeniSorgu')) $('#radarYeniSorgu').value = '';
    if ($('#radarYeniUrl')) $('#radarYeniUrl').value = '';
    if ($('#radarYeniKategori')) $('#radarYeniKategori').value = 'filament';
    if (d.aktif === false) {
      radarMesaj('#radarKatalogMesaj',
        `⚠️ "${d.ad}" pasif eklendi — kanonik URL girilmedi. Ürün taranmaz, borsada görünmez.`, 'hata');
    } else {
      radarMesaj('#radarKatalogMesaj', `✅ "${d.ad}" kataloğa eklendi.`, 'ok');
    }
    radarDurumuYukle();
    ozetYukle();
  } catch (err) {
    radarMesaj('#radarKatalogMesaj', '❌ ' + err.message, 'hata');
  } finally {
    if (btn) btn.disabled = false;
  }
});

$('#radarSifirlaBtn')?.addEventListener('click', async () => {
  if (!confirm('Katalog varsayılan ürünlere dönecek. Eklediğiniz ürünler ve kayıtlı radar durumları silinir. Devam?')) return;
  const btn = $('#radarSifirlaBtn');
  if (btn) btn.disabled = true;
  try {
    const res = await fetch('/api/radar/katalog/sifirla', { method: 'POST' });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(d.hata || 'Sıfırlanamadı');
    radarMesaj('#radarKatalogMesaj', '✅ Varsayılan katalog yüklendi.', 'ok');
    radarDurumuYukle();
    ozetYukle();
  } catch (err) {
    radarMesaj('#radarKatalogMesaj', '❌ ' + err.message, 'hata');
  } finally {
    if (btn) btn.disabled = false;
  }
});

function radarDurumCiz(d) {
  const el = $('#radarDurum');
  if (!el) return;
  const ayar = d.ayar || {};
  const rapor = d.sonRapor || {};
  const durumlar = Array.isArray(d.durumlar) ? d.durumlar.filter(x => x.stokta).slice(0, 3) : [];
  el.innerHTML =
    `${ayar.enabled
      ? '<span style="color:#10b981;font-weight:700">🟢 Açık (otomatik tarama aktif)</span>'
      : '<span style="color:#64748b;font-weight:700">⚪ Kapalı (yalnızca elle çalışır)</span>'}`
    + ` · Her <b>${ayar.saatAraligi ?? 4} saatte</b> bir tarama`
    + (d.sonCalisma ? ` · Son tur: <b>${new Date(d.sonCalisma).toLocaleString('tr-TR')}</b>` : ' · Henüz tur çalışmadı')
    + (rapor.taranan != null
      ? `<br>Son tur: ${rapor.taranan} ürün tarandı, ${rapor.stoktaBulunan ?? 0} stokta, ${rapor.gonderilen ?? 0} bildirim`
        + (rapor.hataSayisi ? ` · ⚠️ ${rapor.hataSayisi} hata` : '')
        + (rapor.sureMs ? ` · ${Math.round(rapor.sureMs / 1000)} sn` : '')
      : '')
    + (durumlar.length
      ? '<br>Stoktaki en ucuz: ' + durumlar.map(x =>
        `${esc(x.ad)} → <b>${tl(x.fiyat)}</b> (${esc(x.site || '—')})`).join(' · ')
      : '');
}

async function radarDurumuYukle() {
  try {
    const res = await fetch('/api/radar/durum');
    const d = await res.json();
    radarKatalog = Array.isArray(d.katalog) ? d.katalog : [];
    radarKatalogCiz();
    radarDurumCiz(d);
    seoTerfiAdaylariYukle();
    return d;
  } catch (e) {
    const el = $('#radarDurum');
    if (el) el.textContent = 'Radar durumu okunamadı: ' + e.message;
    return null;
  }
}

/* ======================================================================
   🗂️ Mağaza katalog indeksi (2026-11-17)
   ====================================================================== */

let katalogPollTimer = null;

function katalogDurumCiz(d) {
  if (!d) return;
  const db = d.db || {};
  if ($('#katalogToplam')) $('#katalogToplam').textContent = sayi(db.toplam || 0);
  if ($('#katalogFiyatli')) $('#katalogFiyatli').textContent = sayi(db.fiyatli || 0);
  if ($('#katalogStokta')) $('#katalogStokta').textContent = sayi(db.stokta || 0);
  if ($('#katalogHedef')) $('#katalogHedef').textContent = sayi(d.hedefSayisi || 0);
  if ($('#katalogSonBitis')) {
    $('#katalogSonBitis').textContent = d.sonBitis ? tarih(new Date(d.sonBitis).toISOString()) : '—';
  }

  const durumEl = $('#katalogSyncDurum');
  if (durumEl) {
    if (d.calisiyor) {
      durumEl.textContent = '⏳ Senkron sürüyor… (başlangıç: '
        + (d.sonBaslangic ? tarih(new Date(d.sonBaslangic).toISOString()) : '—') + ')';
    } else if (d.sonRapor) {
      const r = d.sonRapor;
      durumEl.textContent = `Son tur: ${sayi(r.toplamYazilan)} ürün yazıldı · `
        + `${sayi(r.toplamCekilen)} kayıt çekildi · `
        + `${(r.hatalar || []).length} hata · ${Math.round((d.sonSureMs || 0) / 1000)} sn`
        + (d.hata ? ` — ${d.hata}` : '');
    } else {
      durumEl.textContent = d.hata ? ('⚠️ ' + d.hata) : 'Henüz senkron çalışmadı.';
    }
  }

  const listeEl = $('#katalogSiteListe');
  if (listeEl) {
    const siteler = Array.isArray(db.siteler) ? db.siteler : [];
    listeEl.innerHTML = siteler.length
      ? siteler.map(s => `<li class="radar-katalog-oge">
          <span class="radar-katalog-ad">${esc(s.siteId)}</span>
          <span class="alt-not">${sayi(s.adet)} ürün · ${sayi(s.fiyatli)} fiyatlı
            ${s.enSonTs ? '· ' + tarih(new Date(s.enSonTs).toISOString()) : ''}</span>
        </li>`).join('')
      : '<li class="alt-not">İndekste henüz ürün yok.</li>';
  }

  const btn = $('#katalogSyncBtn');
  if (btn) {
    btn.disabled = !!d.calisiyor;
    btn.textContent = d.calisiyor ? '⏳ Senkron sürüyor…' : '🔄 Şimdi Senkronize Et';
  }
}

async function katalogSyncYukle() {
  try {
    const res = await fetch('/api/admin/katalog-sync', { cache: 'no-store' });
    const d = await res.json();
    if (!res.ok) throw new Error(d.hata || `Sunucu hatası (${res.status})`);
    katalogDurumCiz(d);
    // Çalışıyorsa bitene kadar izle.
    if (d.calisiyor) katalogPollBaslat();
    return d;
  } catch (e) {
    const el = $('#katalogSyncDurum');
    if (el) el.textContent = 'Katalog durumu okunamadı: ' + e.message;
    return null;
  }
}

function katalogPollDurdur() {
  if (katalogPollTimer) clearInterval(katalogPollTimer);
  katalogPollTimer = null;
}

function katalogPollBaslat() {
  katalogPollDurdur();
  katalogPollTimer = setInterval(async () => {
    let d = null;
    try {
      const res = await fetch('/api/admin/katalog-sync', { cache: 'no-store' });
      d = await res.json();
    } catch { return; }
    katalogDurumCiz(d);
    if (!d || !d.calisiyor) {
      katalogPollDurdur();
      const mesaj = $('#katalogSyncMesaj');
      if (mesaj && d?.sonRapor) {
        mesaj.className = 'durum-mesaji ok';
        mesaj.textContent = `✅ Bitti — ${sayi(d.sonRapor.toplamYazilan)} ürün indekslendi.`;
        setTimeout(() => { mesaj.textContent = ''; }, 6000);
      }
    }
  }, 2500);
}

document.addEventListener('admin:yetkili', () => {
  const btn = $('#katalogSyncBtn');
  if (btn && !btn.dataset.bagli) {
    btn.dataset.bagli = '1';
    btn.addEventListener('click', async () => {
      const mesaj = $('#katalogSyncMesaj');
      btn.disabled = true;
      btn.textContent = '⏳ Başlatılıyor…';
      try {
        const res = await fetch('/api/admin/katalog-sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({}),
        });
        const d = await res.json();
        if (!res.ok) throw new Error(d.hata || `Sunucu hatası (${res.status})`);
        if (mesaj) {
          mesaj.className = 'durum-mesaji';
          mesaj.textContent = d.zatenCalisiyor
            ? '⏳ Zaten bir senkron çalışıyor.'
            : `⏳ Senkron başlatıldı (${sayi(d.hedefSayisi)} hedef).`;
        }
        katalogPollBaslat();
      } catch (e) {
        if (mesaj) { mesaj.className = 'durum-mesaji hata'; mesaj.textContent = 'Başlatılamadı: ' + e.message; }
        btn.disabled = false;
        btn.textContent = '🔄 Şimdi Senkronize Et';
      }
    });
  }

  const araBtn = $('#katalogAramaBtn');
  if (araBtn && !araBtn.dataset.bagli) {
    araBtn.dataset.bagli = '1';
    araBtn.addEventListener('click', async () => {
      const q = String($('#katalogAramaQ')?.value || '').trim();
      const sonucEl = $('#katalogAramaSonuc');
      if (!q) { if (sonucEl) sonucEl.textContent = 'Bir kelime yazın.'; return; }
      const ttl = Number($('#katalogAramaTtl')?.value);
      if (sonucEl) sonucEl.textContent = 'Aranıyor…';
      try {
        const url = '/api/admin/katalog-ara?q=' + encodeURIComponent(q)
          + (Number.isFinite(ttl) ? '&ttlDk=' + ttl : '');
        const res = await fetch(url, { cache: 'no-store' });
        const d = await res.json();
        if (!res.ok) throw new Error(d.hata || `Sunucu hatası (${res.status})`);
        if (!d.adet) { if (sonucEl) sonucEl.textContent = 'Eşleşme yok.'; return; }
        if (sonucEl) {
          sonucEl.innerHTML = `<b>${d.adet}</b> sonuç: ` + d.sonuclar.slice(0, 5).map(s =>
            `${esc(s.siteId)} — ${esc(String(s.baslik).slice(0, 40))} (${s.fiyat != null ? tl(s.fiyat) : 'fiyat yok'})`
          ).join(' · ');
        }
      } catch (e) {
        if (sonucEl) sonucEl.textContent = 'Arama başarısız: ' + e.message;
      }
    });
  }

  /* ---------------------------------------------------------------- */
  /* 🔁 Fiyat hasadı paneli (2026-11-28)                               */
  /* ---------------------------------------------------------------- */

  const hasatBtn = $('#hasatBtn');
  if (hasatBtn && !hasatBtn.dataset.bagli) {
    hasatBtn.dataset.bagli = '1';
    hasatBtn.addEventListener('click', async () => {
      const mesaj = $('#hasatMesaj');
      const limit = Number($('#hasatLimit')?.value) || 300;
      const site = String($('#hasatSite')?.value || '').trim();
      hasatBtn.disabled = true;
      hasatBtn.textContent = '⏳ Başlatılıyor…';
      try {
        const govde = { limit };
        if (site) govde.siteler = [site];
        const res = await fetch('/api/admin/katalog-hasat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(govde),
        });
        const d = await res.json();
        if (!res.ok) throw new Error(d.hata || `Sunucu hatası (${res.status})`);
        if (mesaj) {
          mesaj.className = 'durum-mesaji';
          mesaj.textContent = d.zatenCalisiyor
            ? '⏳ Zaten bir hasat çalışıyor.'
            : `⏳ Hasat başlatıldı (${sayi(d.bekleyen)} aday, tur başına ${sayi(d.limit)} sayfa).`;
        }
        hasatPollBaslat();
      } catch (e) {
        if (mesaj) { mesaj.className = 'durum-mesaji hata'; mesaj.textContent = 'Başlatılamadı: ' + e.message; }
        hasatBtn.disabled = false;
        hasatBtn.textContent = '🔁 Hasadı Başlat';
      }
    });
  }
});

/* ======================================================================
   🔁 Fiyat hasadı — durum çizimi ve polling
   ====================================================================== */

let hasatPollTimer = null;

function hasatDurumCiz(d) {
  if (!d) return;
  const defter = d.defter || {};
  if ($('#hasatBulunan')) $('#hasatBulunan').textContent = sayi(defter.fiyat || 0);
  if ($('#hasatBekleyen')) $('#hasatBekleyen').textContent = sayi(d.bekleyen || 0);
  if ($('#hasatSonBitis')) {
    $('#hasatSonBitis').textContent = d.sonBitis ? tarih(new Date(d.sonBitis).toISOString()) : '—';
  }

  const durumEl = $('#hasatDurum');
  if (durumEl) {
    if (d.calisiyor) {
      const r = d.sonRapor;
      durumEl.textContent = '⏳ Hasat sürüyor…'
        + (r ? ` (${sayi(r.denenen)} denendi, ${sayi(r.fiyat)} fiyat bulundu)` : '');
    } else if (d.sonRapor) {
      const r = d.sonRapor;
      durumEl.textContent = `Son tur: ${sayi(r.denenen)} sayfa denendi · `
        + `${sayi(r.fiyat)} fiyat · ${sayi(r.fiyatsiz)} fiyatsız · `
        + `${sayi(r.yok)} yok · ${sayi(r.hata)} hata · `
        + `${Math.round((d.sonSureMs || 0) / 1000)} sn`;
    } else {
      durumEl.textContent = 'Henüz hasat çalışmadı.';
    }
  }

  // Mağaza bazlı "fiyatsız ürün" listesi
  const listeEl = $('#hasatSiteListe');
  if (listeEl) {
    const siteler = Array.isArray(d.siteler) ? d.siteler : [];
    listeEl.innerHTML = siteler.length
      ? siteler.map(s => `<li class="radar-katalog-oge">
          <span class="radar-katalog-ad">${esc(s.ad || s.siteId)}</span>
          <span class="alt-not">${sayi(s.fiyatsiz)} fiyatsız / ${sayi(s.toplam)} ürün</span>
        </li>`).join('')
      : '<li class="alt-not">Fiyatsız ürünü olan mağaza yok.</li>';
  }

  // Mağaza seçimini doldur (bir kez)
  const secEl = $('#hasatSite');
  if (secEl && secEl.options.length <= 1 && Array.isArray(d.siteler) && d.siteler.length) {
    for (const s of d.siteler) {
      const opt = document.createElement('option');
      opt.value = s.siteId;
      opt.textContent = `${s.ad || s.siteId} (${sayi(s.fiyatsiz)})`;
      secEl.appendChild(opt);
    }
  }

  if ($('#hasatBtn')) {
    $('#hasatBtn').disabled = !!d.calisiyor;
    $('#hasatBtn').textContent = d.calisiyor ? '⏳ Hasat sürüyor…' : '🔁 Hasadı Başlat';
  }
}

async function hasatDurumYukle() {
  try {
    const res = await fetch('/api/admin/katalog-hasat', { cache: 'no-store' });
    const d = await res.json();
    if (!res.ok) throw new Error(d.hata || `Sunucu hatası (${res.status})`);
    hasatDurumCiz(d);
    if (d.calisiyor) hasatPollBaslat();
    return d;
  } catch (e) {
    const el = $('#hasatDurum');
    if (el) el.textContent = 'Hasat durumu okunamadı: ' + e.message;
    return null;
  }
}

function hasatPollDurdur() {
  if (hasatPollTimer) clearInterval(hasatPollTimer);
  hasatPollTimer = null;
}

function hasatPollBaslat() {
  hasatPollDurdur();
  hasatPollTimer = setInterval(async () => {
    let d = null;
    try {
      const res = await fetch('/api/admin/katalog-hasat', { cache: 'no-store' });
      d = await res.json();
    } catch { return; }
    hasatDurumCiz(d);
    if (!d || !d.calisiyor) {
      hasatPollDurdur();
      const mesaj = $('#hasatMesaj');
      if (mesaj && d?.sonRapor) {
        mesaj.className = 'durum-mesaji ok';
        mesaj.textContent = `✅ Bitti — ${sayi(d.sonRapor.fiyat)} fiyat bulundu.`;
        setTimeout(() => { mesaj.textContent = ''; }, 6000);
      }
    }
  }, 3000);
}

document.addEventListener('admin:yetkili', () => {
  if (!document.querySelector('#hasatBtn') || document.querySelector('#hasatBtn').dataset.yuklendi) return;
  const b = document.querySelector('#hasatBtn');
  b.dataset.yuklendi = '1';
  hasatDurumYukle();
});

function radarPollDurdur() {
  if (radarPollTimer) clearInterval(radarPollTimer);
  radarPollTimer = null;
}

function radarPollBaslat() {
  radarPollDurdur();
  const el = $('#radarCalistirMesaj');
  const btn = $('#radarCalistirBtn');
  let bitenTur = 0;
  radarPollTimer = setInterval(async () => {
    let d = null;
    try {
      const res = await fetch('/api/radar/durum');
      d = await res.json();
    } catch { return; }

    radarKatalog = Array.isArray(d.katalog) ? d.katalog : radarKatalog;
    radarKatalogCiz();
    radarDurumCiz(d);

    const il = d.ilerleme || {};
    if (il.calisiyor) {
      const oran = il.toplam ? Math.round((il.tamamlanan / il.toplam) * 100) : 0;
      if (el) {
        el.className = 'durum-mesaji';
        el.innerHTML = `⏳ Taranıyor: <b>${il.tamamlanan}/${il.toplam}</b>`
          + (il.sonUrun ? ` — ${esc(il.sonUrun)}` : '')
          + `<div class="radar-ilerleme" aria-hidden="true"><span style="width:${oran}%"></span></div>`;
      }
      return;
    }

    bitenTur++;
    if (bitenTur > 1) return;
    radarPollDurdur();
    if (btn) btn.disabled = false;
    const r = d.sonRapor || {};
    if (el) {
      el.className = 'durum-mesaji ok';
      el.innerHTML = `✅ Tarama tamamlandı — <b>${r.taranan ?? 0}</b> ürün tarandı, `
        + `<b>${r.stoktaBulunan ?? 0}</b> ürün stokta bulundu, `
        + `<b>${r.gonderilen ?? 0}</b> Telegram bildirimi gönderildi`
        + (r.hataSayisi ? ` · ⚠️ ${r.hataSayisi} hata` : '') + '.';
    }
    radarDurumuYukle();
  }, 3000);
}

$('#radarCalistirBtn')?.addEventListener('click', async () => {
  const btn = $('#radarCalistirBtn');
  const el = $('#radarCalistirMesaj');
  if (!el) return;

  const sohbet = $('#radarChatId')?.value.trim()
    || $('#telegramChatId')?.value.trim()
    || $('#firsatKanal')?.value.trim()
    || '';
  const gonder = !!sohbet;

  if (!radarKatalog.length) {
    radarMesaj('#radarCalistirMesaj', '❌ Katalog boş — önce ürün ekleyin.', 'hata');
    return;
  }

  try { await radarAyarlariniKaydet(); } catch { /* hata mesajı yazıldı */ }

  if (btn) btn.disabled = true;
  el.className = 'durum-mesaji';
  el.innerHTML = gonder
    ? `⏳ ${radarKatalog.length} ürün sırayla taranıyor (ürünler arası 2 sn). Bu işlem birkaç dakika sürebilir…`
    : `⏳ ${radarKatalog.length} ürün taranıyor. <b>Bildirim sohbeti tanımlı olmadığı için Telegram'a mesaj gönderilmeyecek</b> — sonuçlar yalnızca burada gösterilir.`;
  try {
    const res = await fetch('/api/radar/calistir', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ gonder, zorla: true }),
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(d.hata || 'Tarama başlatılamadı');
    if (d.basladi === false) {
      if (btn) btn.disabled = false;
      radarMesaj('#radarCalistirMesaj', '⚠️ ' + (d.neden || 'Tarama zaten çalışıyor.'), 'hata');
      radarPollBaslat();
      return;
    }
    radarPollBaslat();
  } catch (e) {
    if (btn) btn.disabled = false;
    radarMesaj('#radarCalistirMesaj', '❌ ' + e.message, 'hata');
  }
});

/* ======================================================================
   ✨ Kullanıcı aramalarından SEO / Radar kataloğu terfisi
   ====================================================================== */
let seoTerfiAdaylar = [];

function seoTerfiListeCiz() {
  const ul = $('#seoTerfiListe');
  const sayi = $('#seoTerfiSayisi');
  if (!ul) return;
  if (sayi) sayi.textContent = `(${seoTerfiAdaylar.length} aday)`;
  if (!seoTerfiAdaylar.length) {
    ul.innerHTML = '<li><span class="radar-urun-sorgu">Şu an eşiği (≥3 stoklu mağaza) geçen yeni terfi adayı yok.</span></li>';
    return;
  }
  ul.innerHTML = seoTerfiAdaylar.map((a, idx) => `
    <li>
      <span>
        <span class="radar-urun-ad">${esc(a.ad)}</span>
        <span class="radar-kategori-rozet">${radarKategoriEtiket(a.kategori)}</span>
        <span class="radar-urun-sorgu">
          🟢 <b>${a.stokluSayi}</b> mağazada stoklu · En ucuz: <b>${tl(a.enUcuzFiyat)}</b> (${esc(a.enUcuzSite || '—')})
          · <a href="${esc(a.url)}" target="_blank" rel="noopener">Kaynak ↗</a>
        </span>
      </span>
      <span style="display:flex; gap:6px; flex-wrap:wrap">
        <button type="button" class="ikincil-btn" data-terfi-onayla="${idx}">➕ Kataloğa Terfi Et</button>
        <button type="button" data-terfi-reddet="${idx}">Gizle</button>
      </span>
    </li>
  `).join('');
}

async function seoTerfiAdaylariYukle() {
  const ul = $('#seoTerfiListe');
  if (!ul) return;
  try {
    const res = await fetch('/api/admin/seo-adaylar');
    const d = await res.json().catch(() => ({}));
    if (!res.ok) return;
    seoTerfiAdaylar = Array.isArray(d.adaylar) ? d.adaylar : [];
    seoTerfiListeCiz();
  } catch { /* sessiz geç */ }
}

$('#seoTerfiYenileBtn')?.addEventListener('click', () => { seoTerfiAdaylariYukle(); });

$('#seoTerfiListe')?.addEventListener('click', async (e) => {
  const terfiBtn = e.target.closest('[data-terfi-onayla]');
  const redBtn = e.target.closest('[data-terfi-reddet]');
  if (!terfiBtn && !redBtn) return;

  const idx = Number((terfiBtn || redBtn).dataset[terfiBtn ? 'terfiOnayla' : 'terfiReddet']);
  const aday = seoTerfiAdaylar[idx];
  if (!aday) return;

  const mesajEl = $('#seoTerfiMesaj');
  if (terfiBtn) terfiBtn.disabled = true;
  if (redBtn) redBtn.disabled = true;

  try {
    if (terfiBtn) {
      const res = await fetch('/api/admin/seo-adaylar/terfi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ad: aday.ad,
          sorgu: aday.sorgu,
          url: aday.url,
          kategori: aday.kategori,
          anahtar: aday.anahtar,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.hata || 'Terfi başarısız');
      seoTerfiAdaylar.splice(idx, 1);
      seoTerfiListeCiz();
      if (mesajEl) {
        mesajEl.className = 'durum-mesaji ok';
        mesajEl.innerHTML = `✅ "<b>${esc(aday.ad)}</b>" kataloğa terfi ettirildi → <a href="${esc(d.urunYolu)}" target="_blank" rel="noopener">${esc(d.urunYolu)} ↗</a>`;
      }
      radarDurumuYukle();
      ozetYukle();
    } else {
      const res = await fetch('/api/admin/seo-adaylar/reddet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ad: aday.ad, anahtar: aday.anahtar }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.hata || 'Gizlenemedi');
      seoTerfiAdaylar.splice(idx, 1);
      seoTerfiListeCiz();
      if (mesajEl) {
        mesajEl.className = 'durum-mesaji';
        mesajEl.textContent = `ℹ️ "${aday.ad}" listeden gizlendi.`;
      }
    }
  } catch (err) {
    if (mesajEl) {
      mesajEl.className = 'durum-mesaji hata';
      mesajEl.textContent = '❌ ' + err.message;
    }
    if (terfiBtn) terfiBtn.disabled = false;
    if (redBtn) redBtn.disabled = false;
  }
});

/* ======================================================================
   👥 Günlük Ziyaretçi & Davranış Analizi
   ====================================================================== */

let sonZiyaretRapor = null;
let aktifZiyaretSegment = 'tumu';

const ULKE_ADLARI = {
  TR: '🇹🇷 Türkiye',
  DE: '🇩🇪 Almanya',
  US: '🇺🇸 ABD',
  NL: '🇳🇱 Hollanda',
  GB: '🇬🇧 İngiltere',
  FR: '🇫🇷 Fransa',
  JP: '🇯🇵 Japonya',
  AZ: '🇦🇿 Azerbaycan',
  CY: '🇨🇾 Kıbrıs',
  AT: '🇦🇹 Avusturya',
  CH: '🇨🇭 İsviçre',
  BE: '🇧🇪 Belçika',
  IT: '🇮🇹 İtalya',
  ES: '🇪🇸 İspanya',
  CA: '🇨🇦 Kanada',
  RU: '🇷🇺 Rusya',
  UA: '🇺🇦 Ukrayna',
  PL: '🇵🇱 Polonya',
  SE: '🇸🇪 İsveç',
  BG: '🇧🇬 Bulgaristan',
  GR: '🇬🇷 Yunanistan',
  SG: '🇸🇬 Singapur',
  IE: '🇮🇪 İrlanda',
  FI: '🇫🇮 Finlandiya',
};

function ulkeEtiket(kod) {
  const k = String(kod || '').trim().toUpperCase();
  if (!k || k === '—') return '🌐 Bilinmiyor';
  return ULKE_ADLARI[k] || `🌍 ${k}`;
}

function kaynakEtiket(k) {
  const s = String(k || '').trim();
  if (!s || s === 'Doğrudan') return 'Doğrudan / Yer İmi';
  if (s === 'Google') return 'Google Araması';
  return s;
}

function deltaRozet(bugun, dun) {
  const b = Number(bugun) || 0;
  const d = Number(dun) || 0;
  if (d === 0 && b === 0) return '';
  if (d === 0) return '<span class="admin-delta artis">Dün: 0</span>';
  const fark = b - d;
  const yuzde = Math.round((Math.abs(fark) / d) * 100);
  if (fark > 0) return `<span class="admin-delta artis" title="Bir önceki gün: ${d}">+%${yuzde} ↑</span>`;
  if (fark < 0) return `<span class="admin-delta dusus" title="Bir önceki gün: ${d}">-%${yuzde} ↓</span>`;
  return `<span class="admin-delta sabit" title="Bir önceki gün: ${d}">Dünle aynı</span>`;
}

function vidRenkStil(vid) {
  let h = 0;
  const s = String(vid || '');
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360;
  return `--vid-h:${h};`;
}

function kendiVidBul() {
  const m = document.cookie.match(/(?:^|;\s*)bh_vid=(Z-[A-Z0-9]{6,12})/i);
  if (m) return m[1].toUpperCase();
  try {
    const ls = localStorage.getItem('bh_vid');
    if (ls && /^Z-[A-Z0-9]{6,12}$/i.test(ls)) return ls.toUpperCase();
  } catch { /* kapalı */ }
  return '';
}

function saatDk(ts) {
  if (!ts) return '—';
  return new Date(Number(ts)).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
}

function saatDkSn(ts) {
  if (!ts) return '—';
  return new Date(Number(ts)).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function sureMetin(sn) {
  const n = Math.max(0, Number(sn) || 0);
  if (n < 3) return 'Kısa bakış';
  if (n < 60) return `${n} sn`;
  const dk = Math.floor(n / 60);
  const kalan = n % 60;
  if (dk < 60) return kalan ? `${dk} dk ${kalan} sn` : `${dk} dk`;
  const sa = Math.floor(dk / 60);
  return `${sa} sa ${dk % 60} dk`;
}

function cihazIkon(cihaz) {
  if (cihaz === 'Mobil') return '📱';
  if (cihaz === 'Tablet') return '📲';
  if (cihaz === 'Bot') return '🤖';
  return '💻';
}

function olayTurEtiket(tur) {
  switch (tur) {
    case 'magaza': return 'Mağaza';
    case 'buton': return 'Buton';
    case 'arama': return 'Arama';
    case 'tiklama': return 'Link';
    case 'sayfa': return 'Sayfa';
    default: return tur || 'Olay';
  }
}

function yolOkunakliAd(yol, tamYol = null) {
  const p = String(yol || '/');
  const temiz = p.replace(/^\/(en|fr|ja)(?=\/|$)/, '') || '/';
  const dilOnEk = p !== temiz ? `(${p.slice(1, 3).toUpperCase()}) ` : '';
  const slugCoz = (s) => decodeURIComponent(String(s || '')).replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase()).trim();

  let temel = '';
  if (temiz === '/') temel = 'Ana Sayfa';
  else if (temiz === '/borsa' || temiz === '/market') temel = 'Canlı Borsa';
  else if (temiz === '/maliyet' || temiz === '/maliyet.html') temel = 'Maliyet Hesaplayıcı';
  else if (temiz === '/sepet' || temiz === '/sepet.html') temel = 'Akıllı Sepet';
  else if (temiz === '/slicer' || temiz === '/slicer.html') temel = 'Slicer Profil & Süre';
  else if (temiz === '/ayarlar' || temiz === '/ayarlar.html') temel = 'Ayarlar';
  else if (temiz === '/urunler' || temiz === '/products') temel = 'Ürün Kataloğu';
  else if (temiz === '/piyasa-endeksi' || temiz === '/market-index') temel = 'Piyasa Endeksi';
  else if (temiz === '/rehber' || temiz === '/guides') temel = 'Rehberler';
  else if (temiz.startsWith('/urun/')) temel = `Ürün: ${slugCoz(temiz.slice(6))}`;
  else if (temiz.startsWith('/products/')) temel = `Ürün: ${slugCoz(temiz.slice(10))}`;
  else if (temiz.startsWith('/kategori/')) temel = `Kategori: ${slugCoz(temiz.slice(10))}`;
  else if (temiz.startsWith('/category/')) temel = `Kategori: ${slugCoz(temiz.slice(10))}`;
  else if (temiz.startsWith('/karsilastir/')) temel = `Düello: ${slugCoz(temiz.slice(13))}`;
  else if (temiz.startsWith('/rehber/')) temel = `Rehber: ${slugCoz(temiz.slice(8))}`;
  else if (temiz.startsWith('/blog/')) temel = `Blog: ${slugCoz(temiz.slice(6))}`;
  else temel = temiz;

  let ek = '';
  if (tamYol && tamYol.includes('?')) {
    try {
      const qs = new URLSearchParams(tamYol.split('?')[1]);
      const q = qs.get('q') || qs.get('url');
      const kat = qs.get('kategori') || qs.get('category');
      if (q) ek = ` [Arama: ${q.slice(0, 32)}]`;
      else if (kat) ek = ` [${kat}]`;
    } catch { /* yoksay */ }
  }
  return `${dilOnEk}${temel}${ek}`;
}

function olayCumlesi(o) {
  const yer = yolOkunakliAd(o.yol, o.tamYol);
  if (o.tur === 'sayfa') return `<b>${esc(yer)}</b> sayfasını açtı`;
  if (o.tur === 'arama') return `🔍 <b>"${esc(o.etiket || o.hedef || '—')}"</b> araması yaptı <span class="alt-not" style="margin:0">(${esc(yer)})</span>`;
  if (o.tur === 'magaza') {
    const ad = o.etiket || o.siteId || o.hedef || 'Mağaza';
    return `🛒 <b>${esc(ad)}</b> mağaza linkine tıkladı <span class="alt-not" style="margin:0">(${esc(yer)})</span>`;
  }
  if (o.tur === 'buton') return `🔘 <b>${esc(o.etiket || o.hedef || 'Buton')}</b> butonuna bastı <span class="alt-not" style="margin:0">(${esc(yer)})</span>`;
  return `🔗 <b>${esc(o.etiket || o.hedef || 'Bağlantı')}</b> bağlantısına tıkladı <span class="alt-not" style="margin:0">(${esc(yer)})</span>`;
}

function kisaGunEtiket(gunStr) {
  if (!gunStr || !/^\d{4}-\d{2}-\d{2}$/.test(gunStr)) return gunStr || '';
  const [, ay, gun] = gunStr.split('-');
  return `${gun}.${ay}`;
}

function barListesiHtml(ogeler, renkSinif = '', bosMesaj = 'Bu gün için kayıt bulunamadı.') {
  if (!ogeler.length) return `<p class="alt-not">${esc(bosMesaj)}</p>`;
  const maks = Math.max(1, ...ogeler.map(o => Number(o.deger) || 0));
  return `<div class="admin-bar-liste">${ogeler.map(o => {
    const oran = Math.max(4, Math.round(((Number(o.deger) || 0) / maks) * 100));
    return `
      <div class="admin-bar-satir">
        <div class="admin-bar-ust">
          <span class="admin-bar-ad" title="${esc(o.baslik || o.ad)}">${o.onEk ? `${o.onEk} ` : ''}${esc(o.ad)}</span>
          <span class="admin-bar-sayi">${esc(o.sagMetin)}</span>
        </div>
        <div class="admin-bar-iz"><div class="admin-bar-dolgu ${renkSinif}" style="width:${oran}%"></div></div>
      </div>`;
  }).join('')}</div>`;
}

function segmentUyarMi(z, seg) {
  if (seg === 'magaza') return Number(z.magazaTiklama || 0) > 0;
  if (seg === 'arama') return Number(z.aramaSayisi || 0) > 0;
  if (seg === 'tekrar') return Boolean(z.tekrarGelen);
  if (seg === 'aktif') return Boolean(z.aktifSimdi);
  return true;
}

function segmentSayilariGuncelle(tum) {
  const bar = $('#ziyaretSegmentBar');
  if (!bar) return;
  const etiketler = {
    tumu: `Tümü (${tum.length})`,
    magaza: `🛒 Mağazaya Gidenler (${tum.filter(z => z.magazaTiklama > 0).length})`,
    arama: `🔍 Arama Yapanlar (${tum.filter(z => z.aramaSayisi > 0).length})`,
    tekrar: `🔁 Tekrar Gelenler (${tum.filter(z => z.tekrarGelen).length})`,
    aktif: `🟢 Şu An Aktif (${tum.filter(z => z.aktifSimdi).length})`,
  };
  bar.querySelectorAll('[data-segment]').forEach((btn) => {
    const seg = btn.dataset.segment;
    if (etiketler[seg]) btn.textContent = etiketler[seg];
    btn.classList.toggle('aktif', seg === aktifZiyaretSegment);
  });
}

function ziyaretciTablosuCiz() {
  const alan = $('#ziyaretciTabloAlani');
  const sayac = $('#ziyaretListeSayac');
  if (!alan || !sonZiyaretRapor) return;

  const q = String($('#ziyaretAraInput')?.value || '').trim().toLocaleLowerCase('tr-TR');
  const tum = sonZiyaretRapor.ziyaretciler || [];
  segmentSayilariGuncelle(tum);

  const liste = tum.filter((z) => {
    if (!segmentUyarMi(z, aktifZiyaretSegment)) return false;
    if (!q) return true;
    const metin = [
      z.ziyaretciId, z.ipMask, z.ulke, ulkeEtiket(z.ulke), z.cihaz, z.isletim, z.tarayici,
      z.kaynak, kaynakEtiket(z.kaynak), z.utmKaynak || '', z.ilkYol, z.sonYol, z.ilkTamYol || '', z.sonTamYol || '',
      yolOkunakliAd(z.ilkYol, z.ilkTamYol), yolOkunakliAd(z.sonYol, z.sonTamYol),
      ...(z.sonTiklamalar || []).map(t => `${t.etiket || ''} ${t.siteId || ''} ${t.hedef || ''}`),
    ].join(' ').toLocaleLowerCase('tr-TR');
    return metin.includes(q);
  });

  if (sayac) {
    sayac.textContent = (q || aktifZiyaretSegment !== 'tumu')
      ? `${liste.length} / ${tum.length} ziyaretçi`
      : `${tum.length} tekil ziyaretçi`;
  }

  if (!liste.length) {
    alan.innerHTML = `<p class="alt-not">${q || aktifZiyaretSegment !== 'tumu'
      ? 'Seçili filtre veya arama ile eşleşen ziyaretçi bulunamadı.'
      : 'Bu gün için henüz kayıtlı gerçek ziyaretçi yok.'}</p>`;
    return;
  }

  const satirlar = liste.map((z, idx) => {
    const kisiNo = idx + 1;
    const toplamHareket = Number(z.sayfaSayisi || 0) + Number(z.tiklamaSayisi || 0);
    const ilkAd = yolOkunakliAd(z.ilkYol, z.ilkTamYol);
    const sonAd = yolOkunakliAd(z.sonYol, z.sonTamYol);
    const rotaHtml = ilkAd === sonAd
      ? `<span class="admin-yol-kod" title="${esc(z.ilkTamYol || z.ilkYol)}">${esc(ilkAd)}</span>`
      : `<span class="admin-yol-kod" title="${esc(z.ilkTamYol || z.ilkYol)}">${esc(ilkAd)}</span> → <span class="admin-yol-kod" title="${esc(z.sonTamYol || z.sonYol)}">${esc(sonAd)}</span>`;

    const durumRozet = z.botMu
      ? '<span class="admin-bot-rozet">🤖 Bilinen Bot</span>'
      : (z.jsDogrulandi
          ? `<span class="admin-dogrulama-rozet ok" title="Gerçek tarayıcı oturumu doğrulandı${z.ekran ? ' (Ekran: ' + z.ekran + ')' : ''}">✓ Gerçek Ziyaretçi</span>`
          : '<span class="admin-dogrulama-rozet supheli" title="Sayfa gerçek tarayıcıda çalıştırılmadan sadece ham HTML çekildi (önizleme veya bot şüphesi)">⚠️ Otomatik / Ön İzleme</span>');
    const tekrarRozet = z.tekrarGelen ? '<span class="admin-dogrulama-rozet tekrar" title="Önceki günlerde de sitenizi ziyaret etmişti">🔁 Tekrar Gelen</span>' : '';
    const aktifRozet = z.aktifSimdi ? '<span class="admin-dogrulama-rozet ok" title="Son 15 dakika içinde aktifti">🟢 Aktif</span>' : '';
    const kendiRozet = z.kendiMi ? '<span class="admin-dogrulama-rozet siz" title="Bu sizin kendi tarayıcınız">👤 Siz</span>' : '';

    const kaydirmaHtml = z.maksKaydirma > 0
      ? `<div class="admin-okuma-bar" title="Sayfanın en fazla %${z.maksKaydirma} kadarı aşağı kaydırıldı"><span class="admin-okuma-iz"><span class="admin-okuma-dolgu" style="width:${z.maksKaydirma}%"></span></span> %${z.maksKaydirma} okudu</div>`
      : '';

    const tikHtml = (z.sonTiklamalar || []).length
      ? `<div class="admin-tik-liste">${z.sonTiklamalar.map(t =>
          `<span class="admin-tik-etiket tur-${esc(t.tur)}" title="${esc(olayTurEtiket(t.tur) + ': ' + (t.etiket || t.hedef || ''))}">${esc(olayTurEtiket(t.tur))}: ${esc(t.etiket || t.siteId || t.hedef || '—')}</span>`
        ).join('')}</div>`
      : '<span class="alt-not" style="margin:0">Sadece inceledi</span>';

    return `
      <tr data-vid-satir="${esc(z.ziyaretciId)}">
        <td>
          <div>
            <span class="admin-kisi-no">#${kisiNo}</span>
            <span class="admin-vid-rozet" style="${vidRenkStil(z.ziyaretciId)}">${esc(z.ziyaretciId)}</span>
            <span class="admin-ulke-rozet">${esc(ulkeEtiket(z.ulke))}</span>
            ${kendiRozet}${aktifRozet}${tekrarRozet}${durumRozet}
          </div>
          <div class="admin-ziyaret-meta">${esc(z.ipMask || '—')} · ${esc((z.dil || 'tr').toUpperCase())}${z.ekran ? ` · 🖥️ ${esc(z.ekran)}` : ''}${z.utmKaynak ? ` · 🎯 ${esc(z.utmKaynak)}` : ''}</div>
        </td>
        <td>
          <div>${cihazIkon(z.cihaz)} <b>${esc(z.cihaz || 'Masaüstü')}</b></div>
          <div class="admin-ziyaret-meta">${esc(z.isletim || 'Diğer')} · ${esc(z.tarayici || 'Diğer')}</div>
        </td>
        <td>
          <div><b>${esc(kaynakEtiket(z.kaynak))}</b></div>
          <div class="admin-ziyaret-meta">${rotaHtml}</div>
        </td>
        <td style="white-space:nowrap">
          <div><b>${saatDk(z.ilkTs)}</b> – ${saatDk(z.sonTs)}</div>
          <div class="admin-ziyaret-meta">⏱️ ${esc(sureMetin(z.sureSn))}</div>
          ${kaydirmaHtml}
        </td>
        <td style="white-space:nowrap">
          <div><b>${sayi(z.sayfaSayisi)}</b> sayfa · <b>${sayi(z.tiklamaSayisi)}</b> tık</div>
          <div class="admin-ziyaret-meta">${z.magazaTiklama ? `🛒 ${sayi(z.magazaTiklama)} mağaza` : ''}${z.magazaTiklama && z.aramaSayisi ? ' · ' : ''}${z.aramaSayisi ? `🔍 ${sayi(z.aramaSayisi)} arama` : (!z.magazaTiklama ? '—' : '')}</div>
        </td>
        <td>${tikHtml}</td>
        <td style="white-space:nowrap">
          <button type="button" class="admin-mini-btn" data-ziyaret-detay="${esc(z.ziyaretciId)}">📜 Yolculuğu Aç (${sayi(toplamHareket)})</button>
        </td>
      </tr>`;
  }).join('');

  alan.innerHTML = `
    <div class="admin-ziyaret-tablo-kap">
      <table class="admin-ziyaret-tablo">
        <thead>
          <tr>
            <th>Kişi / Ülke / Durum</th>
            <th>Cihaz &amp; Tarayıcı</th>
            <th>Nereden Geldi &amp; Gezdiği Sayfa</th>
            <th>Saat, Kalış &amp; Okuma</th>
            <th>Etkileşim</th>
            <th>Son Tıklamaları</th>
            <th>Detay</th>
          </tr>
        </thead>
        <tbody>${satirlar}</tbody>
      </table>
    </div>`;
}

function gununOzetiMetni(d) {
  const oz = d.ozet || {};
  const h = d.huni || {};
  const gunEtiket = kisaGunEtiket(d.seciliGun) + '.' + String(d.seciliGun || '').slice(0, 4);
  if (!oz.tekilZiyaretci) {
    const gizliNot = oz.jsYokSayisi > 0 && d.filtreler?.sadeceJs
      ? ` (${sayi(oz.jsYokSayisi)} adet otomatik/önizleme isteği filtrelendi)`
      : '';
    return `<b>${esc(gunEtiket)} özeti:</b> Bu gün için kayıtlı gerçek ziyaretçi bulunmuyor${esc(gizliNot)}.`;
  }
  const tekrarMetin = h.tekrarGelenSayisi > 0 ? ` (${sayi(h.tekrarGelenSayisi)}'i önceki günlerden tekrar gelen)` : '';
  const sureBolum = h.ortSureSn > 0 ? `ortalama <b>${esc(sureMetin(h.ortSureSn))}</b> sitede kaldı` : 'sayfaları inceledi';
  const okumaBolum = h.ortKaydirma > 0 ? ` ve sayfaların ort. <b>%${h.ortKaydirma}</b>'ini okudu` : '';
  const donusumOran = Math.round(((h.magazaGiden || 0) / Math.max(1, oz.tekilZiyaretci)) * 100);
  const magazaMetin = oz.magazaTiklama > 0
    ? ` <b>${sayi(h.magazaGiden)}</b> kişi toplam <b>${sayi(oz.magazaTiklama)}</b> kez mağaza linkine tıkladı (<b>%${donusumOran}</b> mağaza dönüşümü).`
    : ' Henüz dış mağaza bağlantısına tıklama yapılmadı.';
  const topMag = d.enCokMagazalar?.[0]?.magaza ? ` En çok ilgi gören mağaza: <b>${esc(d.enCokMagazalar[0].magaza)}</b>.` : '';
  const topAra = d.enCokAramalar?.[0]?.sorgu ? ` En çok aranan: <b>"${esc(d.enCokAramalar[0].sorgu)}"</b>.` : '';
  return `💡 <b>${esc(gunEtiket)} özeti:</b> Siteye <b>${sayi(oz.tekilZiyaretci)}</b> ziyaretçi geldi${tekrarMetin}; ${sureBolum}${okumaBolum}.${magazaMetin}${topMag}${topAra}`;
}

function ziyaretRaporuCiz(d) {
  sonZiyaretRapor = d;
  const gunInput = $('#ziyaretGunInput');
  if (gunInput && d.seciliGun) gunInput.value = d.seciliGun;
  if ($('#ziyaretSonGuncelleme')) {
    $('#ziyaretSonGuncelleme').textContent = `Güncellendi: ${saatDkSn(Date.now())}`;
  }

  const oz = d.ozet || {};
  const dun = d.dunOzet || {};
  const h = d.huni || {};

  // Günün sade özeti
  const ozetBanner = $('#ziyaretGununOzeti');
  if (ozetBanner) {
    ozetBanner.hidden = false;
    ozetBanner.innerHTML = gununOzetiMetni(d);
  }

  const donusumOran = oz.tekilZiyaretci > 0 ? Math.round(((oz.donusumluZiyaretci || 0) / oz.tekilZiyaretci) * 100) : 0;
  const aktifMetin = d.seciliGun === d.bugun && oz.aktifSon15Dk > 0 ? `🟢 ${sayi(oz.aktifSon15Dk)} şu an aktif · ` : '';
  const yeniTekrar = `${sayi(h.yeniSayisi ?? 0)} yeni · ${sayi(h.tekrarGelenSayisi ?? 0)} tekrar`;
  const gizliUyari = d.filtreler?.sadeceJs && oz.jsYokSayisi > 0 ? ` · ${sayi(oz.jsYokSayisi)} şüpheli gizlendi` : '';

  const ozetKap = $('#ziyaretOzetKartlar');
  if (ozetKap) {
    ozetKap.innerHTML = `
      <div class="admin-ziyaret-stat">
        <span class="etiket">${d.filtreler?.sadeceJs ? 'Gerçek Ziyaretçi' : 'Tekil Ziyaretçi'}</span>
        <strong class="deger">${sayi(oz.tekilZiyaretci)}${deltaRozet(oz.tekilZiyaretci, dun.tekil)}</strong>
        <small class="alt">${esc(aktifMetin + yeniTekrar + gizliUyari)}</small>
      </div>
      <div class="admin-ziyaret-stat">
        <span class="etiket">Ortalama Kalış &amp; Okuma</span>
        <strong class="deger">${esc(h.ortSureSn > 0 ? sureMetin(h.ortSureSn) : '—')}</strong>
        <small class="alt">${h.ortKaydirma > 0 ? `Ort. %${h.ortKaydirma} okuma · ` : ''}Hemen çıkma oranı: %${h.hemenCikmaOrani ?? 0}</small>
      </div>
      <div class="admin-ziyaret-stat">
        <span class="etiket">Sayfa &amp; Etkileşim</span>
        <strong class="deger">${sayi(oz.sayfaGoruntuleme)} / ${sayi(oz.tiklama)}${deltaRozet(oz.tiklama, dun.tiklama)}</strong>
        <small class="alt">${sayi(oz.aramaSayisi)} arama · ${sayi(oz.butonTiklama)} buton · ${sayi(oz.linkTiklama)} link</small>
      </div>
      <div class="admin-ziyaret-stat">
        <span class="etiket">Mağazalara Gidiş</span>
        <strong class="deger">${sayi(oz.magazaTiklama)}${deltaRozet(oz.magazaTiklama, dun.magaza)}</strong>
        <small class="alt">Ziyaretçilerin %${donusumOran}'i mağazaya gitti · Bot: ${sayi(oz.botZiyaretci)}</small>
      </div>`;
  }

  // Dönüşüm hunisi
  const huniKap = $('#ziyaretHuniKap');
  if (huniKap) {
    const baz = Math.max(1, Number(h.giren) || 0);
    const oran = (n) => h.giren > 0 ? Math.round((Number(n || 0) / baz) * 100) : 0;
    const adimlar = [
      { no: '1. Siteye Girdi', sayi: h.giren || 0, yuzde: h.giren > 0 ? 100 : 0, alt: 'Seçili gündeki tekil kişiler', renk: '' },
      { no: '2. Sayfayı İnceledi', sayi: h.inceleyen || 0, yuzde: oran(h.inceleyen), alt: '≥15 sn kaldı, ≥%40 okudu veya ≥2 sayfa', renk: '' },
      { no: '3. Etkileşime Geçti', sayi: h.etkilesen || 0, yuzde: oran(h.etkilesen), alt: 'Arama yaptı, filtre veya link tıkladı', renk: 'mor' },
      { no: '4. Mağazaya Gitti', sayi: h.magazaGiden || 0, yuzde: oran(h.magazaGiden), alt: 'Dış mağaza linkine tıklayan kişi', renk: 'yesil' },
    ];
    huniKap.innerHTML = adimlar.map(a => `
      <div class="admin-huni-adim">
        <div class="admin-huni-ust"><span>${esc(a.no)}</span><span>%${a.yuzde}</span></div>
        <div class="admin-huni-deger">${sayi(a.sayi)} kişi</div>
        <div class="admin-bar-iz"><div class="admin-bar-dolgu ${a.renk}" style="width:${Math.max(a.sayi > 0 ? 6 : 0, a.yuzde)}%"></div></div>
        <div class="admin-huni-alt">${esc(a.alt)}</div>
      </div>`).join('');
  }

  // 24 saatlik dağılım grafiği
  const saatKap = $('#ziyaretSaatlikKap');
  const saatler = Array.isArray(d.saatlikDagilim) ? d.saatlikDagilim : [];
  if (saatKap) {
    const maksSaat = Math.max(1, ...saatler.map(s => Number(s.tekil) || 0));
    saatKap.innerHTML = saatler.map((s) => {
      const n = Number(s.tekil) || 0;
      const yukseklik = n > 0 ? Math.max(8, Math.round((n / maksSaat) * 64)) : 3;
      const simdiMi = d.seciliGun === d.bugun && Number(d.simdiSaat) === Number(s.saat);
      const etiketGoster = s.saat % 3 === 0 ? String(s.saat).padStart(2, '0') : '';
      const unvan = `${s.etiket} — ${n} tekil ziyaretçi, ${s.sayfa} sayfa, ${s.tiklama} tıklama`;
      return `
        <div class="admin-saat-sutun${simdiMi ? ' simdi' : ''}" title="${esc(unvan)}">
          <span class="admin-saat-sayi">${n > 0 ? sayi(n) : ''}</span>
          <span class="admin-saat-cubuk-kap"><span class="admin-saat-cubuk${n === 0 ? ' sifir' : ''}" style="height:${yukseklik}px"></span></span>
          <span class="admin-saat-etiket">${etiketGoster}</span>
        </div>`;
    }).join('');
  }

  // 14 günlük trend çubuk grafiği (seçili filtreyle tutarlı değer)
  const trendKap = $('#ziyaretTrendKap');
  const trend = Array.isArray(d.gunlukTrend) ? d.gunlukTrend : [];
  if (trendKap) {
    const degerAl = (t) => Number(d.filtreler?.sadeceJs ? t.jsTekil : t.tekilZiyaretci) || 0;
    const maks = Math.max(1, ...trend.map(degerAl));
    trendKap.innerHTML = trend.map((t) => {
      const n = degerAl(t);
      const yukseklik = n > 0 ? Math.max(8, Math.round((n / maks) * 64)) : 4;
      const secili = t.gun === d.seciliGun ? ' secili' : '';
      const unvan = `${t.gun} — ${t.jsTekil ?? 0} gerçek ziyaretçi (${t.tekilZiyaretci} toplam), ${t.sayfaGoruntuleme} sayfa, ${t.tiklama} tıklama${t.bot ? `, ${t.bot} bot` : ''}`;
      return `
        <button type="button" class="admin-trend-gun${secili}" data-trend-gun="${esc(t.gun)}" title="${esc(unvan)}">
          <span class="admin-trend-sayi">${sayi(n)}</span>
          <span class="admin-trend-cubuk-kap"><span class="admin-trend-cubuk${n === 0 ? ' sifir' : ''}" style="height:${yukseklik}px"></span></span>
          <span class="admin-trend-tarih">${esc(kisaGunEtiket(t.gun))}</span>
        </button>`;
    }).join('');
  }

  // Ayırt edici ziyaretçi listesi
  ziyaretciTablosuCiz();

  // Hangi mağazalara gidildi?
  const magAlan = $('#ziyaretMagazaAlani');
  if (magAlan) {
    const topMag = Math.max(1, (d.enCokMagazalar || []).reduce((s, x) => s + Number(x.adet || 0), 0));
    const ogeler = (d.enCokMagazalar || []).map(x => ({
      ad: x.magaza || 'Mağaza',
      baslik: `${x.magaza}${x.ornekUrun ? ' — Örnek: ' + x.ornekUrun : ''}`,
      deger: x.adet,
      sagMetin: `${sayi(x.adet)} gidiş (%${Math.round((Number(x.adet) / topMag) * 100)}) · ${sayi(x.tekil)} kişi`,
    }));
    magAlan.innerHTML = barListesiHtml(ogeler, 'yesil', 'Bu gün henüz mağaza tıklaması yapılmadı.');
  }

  // Ziyaretçiler ne aradı?
  const araAlan = $('#ziyaretAramaAlani');
  if (araAlan) {
    const ogeler = (d.enCokAramalar || []).map(x => ({
      ad: x.sorgu || '—',
      baslik: x.sorgu || '—',
      deger: x.adet,
      sagMetin: `${sayi(x.adet)} kez · ${sayi(x.tekil)} kişi`,
    }));
    araAlan.innerHTML = barListesiHtml(ogeler, 'mor', 'Bu gün henüz ürün araması yapılmadı.');
  }

  // En çok incelenen sayfalar
  const sayfaAlan = $('#ziyaretSayfaAlani');
  if (sayfaAlan) {
    const sayfaOgeler = (d.enCokSayfalar || []).map(x => ({
      ad: `${yolOkunakliAd(x.yol)} (${x.yol})`,
      baslik: x.yol || '/',
      deger: x.goruntuleme,
      sagMetin: `${sayi(x.goruntuleme)} gör. · ${sayi(x.tekil)} kişi`,
    }));
    sayfaAlan.innerHTML = barListesiHtml(sayfaOgeler, '', 'Bu gün henüz sayfa ziyareti yok.');
  }

  // En çok tıklanan kart & butonlar
  const tikAlan = $('#ziyaretTiklananAlani');
  if (tikAlan) {
    const filtreli = (d.enCokTiklananlar || []).filter(x => x.tur !== 'magaza' && x.tur !== 'arama');
    const liste = filtreli.length ? filtreli : (d.enCokTiklananlar || []);
    const topTik = Math.max(1, liste.reduce((s, x) => s + Number(x.adet || 0), 0));
    const tikOgeler = liste.map(x => {
      const pay = Math.round((Number(x.adet) / topTik) * 100);
      return {
        onEk: `<span class="admin-olay-tur ${esc(x.tur)}">${esc(olayTurEtiket(x.tur))}</span>`,
        ad: x.ad || x.hedef || '—',
        baslik: `${olayTurEtiket(x.tur)}: ${x.ad || ''}${x.hedef ? ' (' + x.hedef + ')' : ''}`,
        deger: x.adet,
        sagMetin: `${sayi(x.adet)} tık (%${pay}) · ${sayi(x.tekil)} kişi`,
      };
    });
    tikAlan.innerHTML = barListesiHtml(tikOgeler, '', 'Bu gün henüz buton/link tıklaması yok.');
  }

  // Nereden geldiler & kitle profili
  const kaynakAlan = $('#ziyaretKaynakAlani');
  if (kaynakAlan) {
    const toplamKisi = Math.max(1, Number(oz.tekilZiyaretci) || 1);
    const yuzde = (n) => oz.tekilZiyaretci > 0 ? ` (%${Math.round((Number(n) / toplamKisi) * 100)})` : '';
    const kaynakOgeler = (d.kaynaklar || []).map(x => ({
      ad: kaynakEtiket(x.kaynak),
      deger: x.tekil,
      sagMetin: `${sayi(x.tekil)} kişi${yuzde(x.tekil)}`,
    }));
    const sadakatOgeler = oz.tekilZiyaretci > 0 ? [
      { ad: '🆕 İlk Kez Gelenler', deger: h.yeniSayisi || 0, sagMetin: `${sayi(h.yeniSayisi || 0)} kişi${yuzde(h.yeniSayisi || 0)}` },
      { ad: '🔁 Tekrar Gelenler', deger: h.tekrarGelenSayisi || 0, sagMetin: `${sayi(h.tekrarGelenSayisi || 0)} kişi${yuzde(h.tekrarGelenSayisi || 0)}` },
    ] : [];
    const cihazOgeler = (d.cihazlar || []).map(x => ({
      ad: `${cihazIkon(x.cihaz)} ${x.cihaz || 'Diğer'}`,
      deger: x.tekil,
      sagMetin: `${sayi(x.tekil)} kişi${yuzde(x.tekil)}`,
    }));
    const ulkeOgeler = (d.ulkeler || []).map(x => ({
      ad: ulkeEtiket(x.ulke),
      deger: x.tekil,
      sagMetin: `${sayi(x.tekil)} kişi${yuzde(x.tekil)}`,
    }));
    kaynakAlan.innerHTML = `
      <div class="admin-kaynak-alt-baslik">Trafik Kanalı</div>
      ${barListesiHtml(kaynakOgeler, 'mor')}
      <div class="admin-kaynak-alt-baslik">Yeni vs Tekrar Gelen</div>
      ${barListesiHtml(sadakatOgeler, 'yesil')}
      <div class="admin-kaynak-alt-baslik">Cihaz Türü</div>
      ${barListesiHtml(cihazOgeler, '')}
      <div class="admin-kaynak-alt-baslik">Ülke</div>
      ${barListesiHtml(ulkeOgeler, 'yesil')}
    `;
  }

  // Canlı hareket akışı
  const akisAlan = $('#ziyaretCanliAkisAlani');
  const akisSayac = $('#ziyaretAkisSayac');
  const akis = Array.isArray(d.canliAkis) ? d.canliAkis : [];
  if (akisSayac) akisSayac.textContent = akis.length ? `${akis.length} son hareket` : '';
  if (akisAlan) {
    if (!akis.length) {
      akisAlan.innerHTML = '<p class="alt-not">Seçili gün için henüz kayıtlı hareket yok.</p>';
    } else {
      akisAlan.innerHTML = `<ol class="admin-canli-akis">${akis.map((o) => `
        <li class="admin-canli-oge">
          <span class="admin-olay-saat">${saatDkSn(o.ts)}</span>
          <span class="admin-vid-rozet" style="${vidRenkStil(o.ziyaretciId)}">${esc(o.ziyaretciId)}</span>
          ${o.kendiMi ? '<span class="admin-dogrulama-rozet siz">Siz</span>' : ''}
          <span class="admin-olay-tur ${esc(o.tur)}">${esc(olayTurEtiket(o.tur))}</span>
          <span class="admin-canli-kim">${esc(ulkeEtiket(o.ulke))} · ${esc(o.tarayici || o.cihaz || '—')}</span>
          <span>${olayCumlesi(o)}</span>
        </li>
      `).join('')}</ol>`;
    }
  }
}

function ziyaretCsvIndir() {
  if (!sonZiyaretRapor) return;
  const liste = sonZiyaretRapor.ziyaretciler || [];
  const csvHucre = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const satirlar = [
    ['Tarih', 'Ziyaretçi Kodu', 'Durum', 'Tekrar Gelen', 'Ülke', 'IP Aralığı', 'Cihaz', 'İşletim Sistemi', 'Tarayıcı', 'Ekran', 'Kaynak', 'UTM', 'İlk Sayfa', 'Son Sayfa', 'İlk Saat', 'Son Saat', 'Kalış (sn)', 'Okuma (%)', 'Sayfa', 'Tıklama', 'Mağaza', 'Arama', 'Son Tıklamalar'].map(csvHucre).join(';'),
    ...liste.map(z => [
      sonZiyaretRapor.seciliGun,
      z.ziyaretciId,
      z.botMu ? 'Bot' : (z.jsDogrulandi ? 'Gerçek Ziyaretçi' : 'Otomatik / Ön İzleme'),
      z.tekrarGelen ? 'Evet' : 'Hayır',
      z.ulke || '',
      z.ipMask || '',
      z.cihaz || '',
      z.isletim || '',
      z.tarayici || '',
      z.ekran || '',
      kaynakEtiket(z.kaynak),
      z.utmKaynak || '',
      z.ilkTamYol || z.ilkYol || '',
      z.sonTamYol || z.sonYol || '',
      saatDkSn(z.ilkTs),
      saatDkSn(z.sonTs),
      z.sureSn || 0,
      z.maksKaydirma || 0,
      z.sayfaSayisi || 0,
      z.tiklamaSayisi || 0,
      z.magazaTiklama || 0,
      z.aramaSayisi || 0,
      (z.sonTiklamalar || []).map(t => `${olayTurEtiket(t.tur)}: ${t.etiket || ''}`).join(' | '),
    ].map(csvHucre).join(';')),
  ];
  const blob = new Blob(['\uFEFF' + satirlar.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `baskihesap-ziyaretciler-${sonZiyaretRapor.seciliGun || 'rapor'}.csv`;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

async function ziyaretcileriYukle(seciliGun = null) {
  try {
    const gun = seciliGun || $('#ziyaretGunInput')?.value || '';
    const bot = $('#ziyaretBotGoster')?.checked ? '1' : '0';
    const js = $('#ziyaretSadeceJs')?.checked ? '1' : '0';
    const kendiHaric = $('#ziyaretKendiHaric')?.checked ? '1' : '0';
    const kendiVid = kendiVidBul();
    const qs = new URLSearchParams({ gunSayisi: '14', bot, js, kendiHaric });
    if (gun) qs.set('gun', gun);
    if (kendiVid) qs.set('kendiVid', kendiVid);
    const res = await fetch('/api/admin/ziyaretciler?' + qs.toString(), { cache: 'no-store' });
    if (!res.ok) return;
    const d = await res.json();
    ziyaretRaporuCiz(d);
  } catch { /* yoksay */ }
}

$('#ziyaretBugunBtn')?.addEventListener('click', () => {
  const bugun = sonZiyaretRapor?.bugun || new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul' }).format(new Date());
  if ($('#ziyaretGunInput')) $('#ziyaretGunInput').value = bugun;
  ziyaretcileriYukle(bugun);
});
$('#ziyaretDunBtn')?.addEventListener('click', () => {
  const dun = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul' }).format(new Date(Date.now() - 86400000));
  if ($('#ziyaretGunInput')) $('#ziyaretGunInput').value = dun;
  ziyaretcileriYukle(dun);
});
$('#ziyaretGunInput')?.addEventListener('change', () => ziyaretcileriYukle());
$('#ziyaretBotGoster')?.addEventListener('change', () => ziyaretcileriYukle());
$('#ziyaretSadeceJs')?.addEventListener('change', () => ziyaretcileriYukle());
$('#ziyaretKendiHaric')?.addEventListener('change', () => ziyaretcileriYukle());
$('#ziyaretYenileBtn')?.addEventListener('click', () => {
  ziyaretcileriYukle();
  ozetYukle();
});
$('#ziyaretCsvBtn')?.addEventListener('click', () => ziyaretCsvIndir());
$('#ziyaretAraInput')?.addEventListener('input', () => ziyaretciTablosuCiz());
$('#ziyaretSegmentBar')?.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-segment]');
  if (!btn) return;
  aktifZiyaretSegment = btn.dataset.segment || 'tumu';
  ziyaretciTablosuCiz();
});

$('#ziyaretTrendKap')?.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-trend-gun]');
  if (!btn) return;
  const gun = btn.dataset.trendGun;
  if ($('#ziyaretGunInput')) $('#ziyaretGunInput').value = gun;
  ziyaretcileriYukle(gun);
});

$('#ziyaretciTabloAlani')?.addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-ziyaret-detay]');
  if (!btn) return;
  const vid = btn.dataset.ziyaretDetay;
  const anaSatir = btn.closest('tr');
  if (!anaSatir || !vid) return;

  const mevcutDetay = anaSatir.nextElementSibling;
  if (mevcutDetay && mevcutDetay.classList.contains('admin-detay-satir')) {
    mevcutDetay.remove();
    return;
  }

  const detayTr = document.createElement('tr');
  detayTr.className = 'admin-detay-satir';
  detayTr.innerHTML = `<td colspan="7"><span class="alt-not">Yolculuk yükleniyor…</span></td>`;
  anaSatir.after(detayTr);

  try {
    const gun = sonZiyaretRapor?.seciliGun || $('#ziyaretGunInput')?.value || '';
    const res = await fetch(`/api/admin/ziyaretciler/${encodeURIComponent(vid)}?gun=${encodeURIComponent(gun)}`, { cache: 'no-store' });
    if (!res.ok) throw new Error('Detay alınamadı');
    const d = await res.json();
    const olaylar = Array.isArray(d.olaylar) ? d.olaylar : [];
    if (!olaylar.length) {
      detayTr.innerHTML = `<td colspan="7"><span class="alt-not">Bu ziyaretçi için ayrıntılı hareket kaydı bulunamadı.</span></td>`;
      return;
    }
    const ogeHtml = olaylar.map((o) => `
      <li class="admin-olay-oge">
        <span class="admin-olay-saat">${saatDkSn(o.ts)}</span>
        <span class="admin-olay-tur ${esc(o.tur)}">${esc(olayTurEtiket(o.tur))}</span>
        <span>${olayCumlesi(o)}</span>
      </li>`).join('');
    detayTr.innerHTML = `
      <td colspan="7">
        <div><strong>🧭 ${esc(vid)} Kronolojik Hareket Dökümü (${olaylar.length} olay)</strong></div>
        <ol class="admin-olay-akis">${ogeHtml}</ol>
      </td>`;
  } catch (err) {
    detayTr.innerHTML = `<td colspan="7"><span class="durum-mesaji hata">❌ ${esc(err.message)}</span></td>`;
  }
});

oturumKontrol();
