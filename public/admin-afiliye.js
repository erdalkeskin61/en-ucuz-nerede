/* Satış Ortaklığı Raporu & Reklam Stratejisi (/admin-afiliye.html) */
(function () {
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
  const sayi = (n) => (n == null || Number.isNaN(Number(n))) ? '—' : Number(n).toLocaleString('tr-TR');
  const guvenliUrl = (u) => /^https?:\/\//i.test(String(u || '').trim()) ? String(u).trim() : '';

  const HAFTA_GUNLERI = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
  const PAZAR_BAYRAK = { TR: '🇹🇷 TR', US: '🇺🇸 US', FR: '🇫🇷 FR', EU: '🇪🇺 EU', JP: '🇯🇵 JP', Global: '🌐 Global' };
  const ULKE_BAYRAK = {
    TR: '🇹🇷 Türkiye', US: '🇺🇸 ABD', DE: '🇩🇪 Almanya', FR: '🇫🇷 Fransa', GB: '🇬🇧 Birleşik Krallık',
    JP: '🇯🇵 Japonya', CA: '🇨🇦 Kanada', NL: '🇳🇱 Hollanda', AU: '🇦🇺 Avustralya', IT: '🇮🇹 İtalya',
    ES: '🇪🇸 İspanya', PL: '🇵🇱 Polonya', AZ: '🇦🇿 Azerbaycan', '—': '🌐 Belirsiz',
  };

  const durum = {
    yetkili: false,
    gunSayisi: 30,
    seciliGun: '',
    pazar: 'tumu',
    durumFiltre: 'tumu',
    site: 'tumu',
    kaynak: 'tumu',
    arama: '',
    botDahil: false,
    kendiHaric: false,
    eskiOzet: true,
    aktifSekme: 'ozet',
    kimMod: 'akis',
    rapor: null,
    trendChart: null,
    saatChart: null,
    aramaTimer: null,
  };

  function tarihKisa(gun) {
    if (!gun || !/^\d{4}-\d{2}-\d{2}$/.test(gun)) return gun || '—';
    const [y, m, d] = gun.split('-');
    return `${d}.${m}.${y}`;
  }

  function gunAy(gun) {
    if (!gun || !/^\d{4}-\d{2}-\d{2}$/.test(gun)) return gun || '';
    const [, m, d] = gun.split('-');
    return `${d}.${m}`;
  }

  function saatFormatla(ts) {
    if (!ts) return '—';
    try {
      return new Date(ts).toLocaleTimeString('tr-TR', {
        timeZone: 'Europe/Istanbul',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      });
    } catch {
      return '—';
    }
  }

  function tarihSaatFormatla(ts) {
    if (!ts) return '—';
    try {
      return new Date(ts).toLocaleString('tr-TR', {
        timeZone: 'Europe/Istanbul',
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '—';
    }
  }

  function sureFormatla(sn) {
    const s = Math.max(0, Math.round(Number(sn) || 0));
    if (s < 60) return `${s} sn`;
    const dk = Math.floor(s / 60);
    const k = s % 60;
    return k ? `${dk} dk ${k} sn` : `${dk} dk`;
  }

  function durumGoster(metin, tip = 'ok', ms = 3200) {
    const el = $('#afDurumBant');
    if (!el) return;
    el.textContent = metin;
    el.className = `af-durum-bant ${tip}`;
    el.hidden = false;
    clearTimeout(el.__t);
    if (ms > 0) el.__t = setTimeout(() => { el.hidden = true; }, ms);
  }

  async function panoyaKopyala(metin, mesaj) {
    try {
      await navigator.clipboard.writeText(metin);
      durumGoster(mesaj || '✅ Panoya kopyalandı.', 'ok');
    } catch {
      const ta = document.createElement('textarea');
      ta.value = metin;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      durumGoster(mesaj || '✅ Panoya kopyalandı.', 'ok');
    }
  }

  function temaRenkleri() {
    const koyu = document.documentElement.getAttribute('data-theme') === 'dark';
    return {
      yazi: koyu ? '#cbd5e1' : '#475569',
      izgara: koyu ? 'rgba(148, 163, 184, 0.14)' : 'rgba(15, 23, 42, 0.08)',
      komisyonlu: koyu ? '#34d399' : '#059669',
      anlasmasiz: koyu ? '#fbbf24' : '#d97706',
      ziyaretci: koyu ? '#60a5fa' : '#2563eb',
      saat: koyu ? '#818cf8' : '#3450d1',
    };
  }

  /* ======================================================================
     🔐 Yönetici Oturumu
     ====================================================================== */
  function girisEkrani(goster, anahtarTanimli = true) {
    $('#adminGirisAlani').hidden = !goster;
    $('#adminIcerik').hidden = goster;
    $('#adminCikisBtn').hidden = goster || !anahtarTanimli;
  }

  async function oturumKontrol() {
    try {
      const res = await fetch('/api/admin/oturum', { cache: 'no-store' });
      const d = await res.json();
      $('#adminYerelUyari').hidden = Boolean(d.anahtarTanimli);
      if (d.yetkili) {
        girisEkrani(false, Boolean(d.anahtarTanimli));
        durum.yetkili = true;
        await raporuYukle();
      } else {
        girisEkrani(true, Boolean(d.anahtarTanimli));
        if (!d.anahtarTanimli && !d.yerel) {
          $('#adminGirisHata').textContent = 'ADMIN_ANAHTARI tanımlanmadığı için dış ağdan erişim kapalı.';
        }
        setTimeout(() => $('#adminAnahtarInput')?.focus(), 50);
      }
    } catch (e) {
      $('#adminGirisHata').textContent = 'Oturum kontrol edilemedi: ' + e.message;
    }
  }

  /* ======================================================================
     🗂️ Sekme & Filtre Durumu
     ====================================================================== */
  function sekmeSec(ad) {
    durum.aktifSekme = ad;
    $$('[data-af-sekme]').forEach((b) => {
      const aktif = b.dataset.afSekme === ad;
      b.classList.toggle('aktif', aktif);
      b.setAttribute('aria-selected', aktif ? 'true' : 'false');
    });
    $$('[data-af-panel]').forEach((p) => {
      p.hidden = p.dataset.afPanel !== ad;
    });
    try { sessionStorage.setItem('eun_af_sekme', ad); } catch { /* kapalı */ }
  }

  function sorguParametreleri() {
    const qs = new URLSearchParams();
    qs.set('gunSayisi', String(durum.gunSayisi));
    if (durum.seciliGun) qs.set('gun', durum.seciliGun);
    if (durum.pazar !== 'tumu') qs.set('pazar', durum.pazar);
    if (durum.durumFiltre !== 'tumu') qs.set('durum', durum.durumFiltre);
    if (durum.site !== 'tumu') qs.set('site', durum.site);
    if (durum.kaynak !== 'tumu') qs.set('kaynak', durum.kaynak);
    if (durum.arama.trim()) qs.set('arama', durum.arama.trim());
    if (durum.botDahil) qs.set('bot', '1');
    if (durum.kendiHaric) qs.set('kendiHaric', '1');
    if (!durum.eskiOzet) qs.set('eskiOzet', '0');
    try {
      const lsVid = localStorage.getItem('bh_vid');
      if (lsVid && /^Z-[A-Z0-9]{6,12}$/i.test(lsVid)) qs.set('kendiVid', lsVid.toUpperCase());
    } catch { /* yok */ }
    return qs.toString();
  }

  async function raporuYukle() {
    if (!durum.yetkili) return;
    const btn = $('#afYenileBtn');
    if (btn) btn.disabled = true;
    try {
      const res = await fetch(`/api/admin/afiliye-rapor?${sorguParametreleri()}`, { cache: 'no-store' });
      const d = await res.json();
      if (res.status === 401 || res.status === 403) {
        durum.yetkili = false;
        girisEkrani(true, true);
        return;
      }
      if (!res.ok || !d.ok) throw new Error(d.hata || `HTTP ${res.status}`);
      durum.rapor = d;
      ekraniCiz(d);
    } catch (e) {
      durumGoster('❌ Rapor yüklenemedi: ' + e.message, 'hata', 6000);
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  /* ======================================================================
     🎨 Ekran Çizimi
     ====================================================================== */
  function filtreSecenekleriniGuncelle(d) {
    if (d.kendiVid) {
      $('#afKendiVidKod').textContent = `(${d.kendiVid})`;
    }
    const magSel = $('#afMagazaSelect');
    const seciliMag = durum.site;
    magSel.innerHTML = '<option value="tumu">Tüm mağazalar</option>' +
      (d.filtreSecenekleri?.magazalar || []).map((m) =>
        `<option value="${esc(m.siteId)}"${m.siteId === seciliMag ? ' selected' : ''}>${esc(m.magazaAd)} (${esc(m.siteId)})</option>`,
      ).join('');

    const kaySel = $('#afKaynakSelect');
    const seciliKay = durum.kaynak;
    kaySel.innerHTML = '<option value="tumu">Tüm kaynaklar</option>' +
      (d.filtreSecenekleri?.kaynaklar || []).map((k) =>
        `<option value="${esc(k)}"${k === seciliKay ? ' selected' : ''}>${esc(k)}</option>`,
      ).join('');

    $('#afGunInput').value = durum.seciliGun || '';
    $('#afGunTemizle').hidden = !durum.seciliGun;
  }

  function kpiCiz(d) {
    const o = d.ozet;
    const gunMetin = d.seciliGun
      ? `Seçili gün: ${tarihKisa(d.seciliGun)}`
      : `${tarihKisa(d.ilkGun)} – ${tarihKisa(d.bugun)} (son ${d.gunSayisi} gün)`;
    $('#afDonemAlt').textContent =
      `${gunMetin} · Son güncelleme: ${saatFormatla(Date.parse(d.olusturulma))} · ${o.aktifOrtakSayisi} aktif iş ortağı (${o.tiklananOrtakSayisi} tanesi tıklama aldı).`;

    let deltaHtml = '';
    if (!d.seciliGun && o.degisimYuzde !== null && o.oncekiToplam > 0) {
      const arti = o.degisimYuzde >= 0;
      deltaHtml = `<span class="af-delta ${arti ? 'arti' : 'eksi'}">${arti ? '+' : ''}${o.degisimYuzde}%</span>`;
    }
    $('#afKpiToplam').innerHTML = `${sayi(o.toplamTiklama)}${deltaHtml}`;
    $('#afKpiToplamAlt').textContent =
      `${sayi(o.detayliTiklama)} kimlikli`
      + (o.eskiOzetTiklama ? ` · ${sayi(o.eskiOzetTiklama)} eski özet` : '')
      + ` · Bugün: ${sayi(o.bugunTiklama)}`;

    $('#afKpiKomisyonlu').textContent = `${sayi(o.komisyonluTiklama)} (%${o.komisyonluOran})`;
    $('#afKpiKomisyonluAlt').textContent = o.enCokKomisyonluMagaza
      ? `Lider: ${o.enCokKomisyonluMagaza.magazaAd} (${o.enCokKomisyonluMagaza.tiklama})`
      : 'Henüz komisyonlu tıklama yok';

    const kacanOran = o.toplamTiklama > 0 ? Math.round((o.anlasmasizTiklama / o.toplamTiklama) * 1000) / 10 : 0;
    $('#afKpiKacan').textContent = `${sayi(o.anlasmasizTiklama)} (%${kacanOran})`;
    $('#afKpiKacanAlt').textContent = o.enCokKacanMagaza
      ? `İlk fırsat: ${o.enCokKacanMagaza.magazaAd} (${o.enCokKacanMagaza.tiklama})`
      : 'Kaçan tıklama yok 🎉';

    $('#afKpiTekil').textContent = `${sayi(o.tekilTiklayan)} kişi`;
    $('#afKpiTekilAlt').textContent = o.toplamZiyaretci > 0
      ? `${sayi(o.toplamZiyaretci)} ziyaretçide %${o.ctrYuzde} CTR`
      : 'Oturum verisi bekleniyor';

    $('#afKpiZaman').textContent = o.enIyiSaat
      ? `${String(o.enIyiSaat.saat).padStart(2, '0')}:00`
      : (o.enIyiGun ? gunAy(o.enIyiGun.gun) : '—');
    $('#afKpiZamanAlt').textContent = o.enIyiGun
      ? `Zirve gün: ${tarihKisa(o.enIyiGun.gun)} (${o.enIyiGun.toplam} tık)`
      : 'Veri biriktikçe belirlenir';

    const g = d.gelirTahmini;
    const parcalar = [];
    if (g.komisyonluUsd > 0) parcalar.push(`$${g.komisyonluUsd.toFixed(2)}`);
    if (g.komisyonluTry > 0) parcalar.push(`${sayi(g.komisyonluTry)} ₺`);
    $('#afKpiGelir').textContent = parcalar.length ? parcalar.join(' + ') : '$0,00';
    $('#afKpiGelirAlt').textContent = g.kacanPotansiyelTry > 0
      ? `Kaçan potansiyel: ~${sayi(g.kacanPotansiyelTry)} ₺ · Simüle et ↗`
      : `%${g.varsayimDonusumYuzde} dönüşüm · Simüle et ↗`;
  }

  function grafikleriCiz(d) {
    if (typeof window.Chart !== 'function') return;
    const r = temaRenkleri();

    // 1) Günlük Trend
    const trend = d.gunlukTrend || [];
    const aktifGunler = trend.filter((x) => x.toplam > 0).length;
    $('#afTrendBilgi').textContent = `${aktifGunler}/${trend.length} aktif gün`;

    if (durum.trendChart) durum.trendChart.destroy();
    durum.trendChart = new Chart($('#afTrendCanvas'), {
      type: 'bar',
      data: {
        labels: trend.map((x) => gunAy(x.gun)),
        datasets: [
          {
            label: 'Komisyonlu Tık',
            data: trend.map((x) => x.komisyonlu),
            backgroundColor: trend.map((x) => (durum.seciliGun && x.gun !== durum.seciliGun ? 'rgba(16,185,129,0.22)' : r.komisyonlu)),
            borderRadius: 4,
            stack: 'tik',
            yAxisID: 'y',
          },
          {
            label: 'Anlaşmasız Tık',
            data: trend.map((x) => x.anlasmasiz),
            backgroundColor: trend.map((x) => (durum.seciliGun && x.gun !== durum.seciliGun ? 'rgba(245,158,11,0.2)' : r.anlasmasiz)),
            borderRadius: 4,
            stack: 'tik',
            yAxisID: 'y',
          },
          {
            type: 'line',
            label: 'Tekil Ziyaretçi',
            data: trend.map((x) => x.ziyaretci),
            borderColor: r.ziyaretci,
            backgroundColor: r.ziyaretci,
            borderWidth: 2,
            pointRadius: trend.length > 45 ? 0 : 2.5,
            tension: 0.25,
            yAxisID: 'y1',
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        onClick: (_evt, elems) => {
          if (!elems?.length) return;
          const idx = elems[0].index;
          const tiklananGun = trend[idx]?.gun;
          if (!tiklananGun) return;
          durum.seciliGun = durum.seciliGun === tiklananGun ? '' : tiklananGun;
          raporuYukle();
        },
        plugins: {
          legend: { labels: { color: r.yazi, boxWidth: 12, font: { size: 11 } } },
          tooltip: {
            callbacks: {
              title: (items) => {
                const g = trend[items[0]?.dataIndex]?.gun;
                return g ? `${tarihKisa(g)} (filtrelemek için tıkla)` : '';
              },
            },
          },
        },
        scales: {
          x: {
            stacked: true,
            ticks: { color: r.yazi, maxTicksLimit: 12, font: { size: 11 } },
            grid: { display: false },
          },
          y: {
            stacked: true,
            beginAtZero: true,
            ticks: { color: r.yazi, precision: 0, font: { size: 11 } },
            grid: { color: r.izgara },
            title: { display: true, text: 'Tıklama', color: r.yazi, font: { size: 11 } },
          },
          y1: {
            position: 'right',
            beginAtZero: true,
            ticks: { color: r.ziyaretci, precision: 0, font: { size: 10.5 } },
            grid: { drawOnChartArea: false },
            title: { display: true, text: 'Ziyaretçi', color: r.ziyaretci, font: { size: 10.5 } },
          },
        },
      },
    });

    // 2) Saatlik Dağılım
    const saatlik = d.saatlikDagilim || [];
    if (durum.saatChart) durum.saatChart.destroy();
    durum.saatChart = new Chart($('#afSaatCanvas'), {
      type: 'bar',
      data: {
        labels: saatlik.map((x) => `${String(x.saat).padStart(2, '0')}`),
        datasets: [
          {
            label: 'Tıklama',
            data: saatlik.map((x) => x.toplam),
            backgroundColor: r.saat,
            borderRadius: 3,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { ticks: { color: r.yazi, maxTicksLimit: 8, font: { size: 10 } }, grid: { display: false } },
          y: { beginAtZero: true, ticks: { color: r.yazi, precision: 0, font: { size: 10 } }, grid: { color: r.izgara } },
        },
      },
    });

    // Haftanın günü mini şerit
    const hg = d.haftaGunuDagilim || [];
    const maxHg = Math.max(1, ...hg.map((x) => x.toplam));
    $('#afHaftaGunuBar').innerHTML = hg.map((x) => `
      <div class="af-hafta-kutu ${x.toplam > 0 && x.toplam === maxHg ? 'zirve' : ''}" title="${esc(x.etiket)}: ${x.toplam} tık (${x.komisyonlu} komisyonlu)">
        <span>${esc(x.etiket)}</span>
        <b>${sayi(x.toplam)}</b>
      </div>
    `).join('');
  }

  function isiHaritasiCiz(d) {
    const mat = d.isiHaritasi || [];
    let maks = 0;
    for (const row of mat) for (const v of row) if (v > maks) maks = v;
    if (maks === 0) {
      $('#afIsiHaritasi').innerHTML = '<p class="af-bos">Henüz saat damgalı detaylı tıklama yok. Yeni tıklamalar geldikçe 7×24 ısı haritası otomatik dolacaktır.</p>';
      return;
    }
    const seviye = (v) => {
      if (!v) return 'l0';
      const o = v / maks;
      if (o <= 0.25) return 'l1';
      if (o <= 0.5) return 'l2';
      if (o <= 0.78) return 'l3';
      return 'l4';
    };
    let html = '<div class="af-isi-tablo"><span></span>';
    for (let h = 0; h < 24; h++) html += `<span class="af-isi-saat">${String(h).padStart(2, '0')}</span>`;
    for (let g = 0; g < 7; g++) {
      html += `<span class="af-isi-gun">${HAFTA_GUNLERI[g]}</span>`;
      for (let h = 0; h < 24; h++) {
        const v = mat[g]?.[h] || 0;
        html += `<span class="af-isi-hucre ${seviye(v)}" title="${HAFTA_GUNLERI[g]} ${String(h).padStart(2, '0')}:00 – ${v} tık">${v > 0 ? v : ''}</span>`;
      }
    }
    html += '</div>';
    $('#afIsiHaritasi').innerHTML = html;
  }

  function magazaTabloCiz(d) {
    const liste = d.magazalar || [];
    if (!liste.length) {
      $('#afMagazaTablo').innerHTML = '<p class="af-bos">Seçili filtrelerde mağaza tıklaması bulunamadı.</p>';
      return;
    }
    $('#afMagazaTablo').innerHTML = `<table class="admin-tablo">
      <thead>
        <tr>
          <th>Mağaza</th>
          <th>Pazar</th>
          <th>Durum / Ağ</th>
          <th>Komisyon</th>
          <th>Kupon</th>
          <th>Tıklama</th>
          <th>Pay</th>
          <th>Tekil</th>
          <th>Son Tık</th>
          <th>Aksiyon</th>
        </tr>
      </thead>
      <tbody>
        ${liste.map((m) => `<tr>
          <td>
            <button type="button" class="af-mag-btn" data-filtre-site="${esc(m.siteId)}" title="Bu mağazaya filtrele">
              ${esc(m.magazaAd)}
            </button>
            <div class="alt-not" style="font-size:11px;margin:0"><code>${esc(m.siteId)}</code>${m.eskiOzetTiklama ? ` · ${m.eskiOzetTiklama} eski özet` : ''}</div>
          </td>
          <td><span class="af-rozet gri">${esc(PAZAR_BAYRAK[m.pazar] || m.pazar)}</span></td>
          <td>${m.komisyonluMu
            ? `<span class="af-rozet yesil">✅ ${esc(m.agEtiket)}</span>`
            : `<span class="af-rozet amber">⚠️ ${esc(m.agEtiket)}</span>`}</td>
          <td>${esc(m.komisyonAralik)}</td>
          <td>${m.kuponKodu ? `<span class="af-rozet kupon">🎁 ${esc(m.kuponKodu)} -%${m.kuponYuzde}</span>` : '<span class="alt-not">—</span>'}</td>
          <td><b>${sayi(m.tiklama)}</b></td>
          <td>
            <div class="af-pay-sar">
              <div class="af-pay-ray"><div class="af-pay-dolgu ${m.komisyonluMu ? 'yesil' : 'amber'}" style="width:${Math.min(100, m.payYuzde)}%"></div></div>
              <span style="font-size:11.5px;font-variant-numeric:tabular-nums">%${m.payYuzde}</span>
            </div>
          </td>
          <td>${m.tekilZiyaretci > 0 ? sayi(m.tekilZiyaretci) : '<span class="alt-not">—</span>'}</td>
          <td style="white-space:nowrap;font-size:12px">${m.sonTikTs ? tarihSaatFormatla(m.sonTikTs) : '—'}</td>
          <td style="font-size:12px">${m.komisyonluMu
            ? '<span class="alt-not">Aktif — trafiği artır</span>'
            : `<a href="/admin.html#gelir" style="color:var(--ana);font-weight:600;text-decoration:none" title="${esc(m.basvuruOneri)}">${esc(m.basvuruOneri)}</a>`}</td>
        </tr>`).join('')}
      </tbody>
    </table>`;
  }

  function kaynakVeSayfaCiz(d) {
    const kListe = d.kaynaklar || [];
    $('#afKaynakTablo').innerHTML = kListe.length
      ? `<table class="admin-tablo">
          <thead><tr><th>Kaynak</th><th>Tık</th><th>Komisyonlu</th><th>Ziyaretçi</th><th>CTR</th></tr></thead>
          <tbody>${kListe.map((k) => `<tr>
            <td><b>${esc(k.kaynak)}</b></td>
            <td><b>${sayi(k.tiklama)}</b></td>
            <td>${k.komisyonlu ? `<span class="af-rozet yesil">${sayi(k.komisyonlu)}</span>` : '0'}</td>
            <td>${k.toplamZiyaretci ? sayi(k.toplamZiyaretci) : '—'}</td>
            <td>${k.ctrYuzde != null ? `<b>%${k.ctrYuzde}</b>` : '—'}</td>
          </tr>`).join('')}</tbody>
        </table>`
      : '<p class="af-bos">Henüz kaynak bilgili detaylı tıklama yok.</p>';

    const utm = d.utmKampanyalar || [];
    $('#afUtmAlani').innerHTML = utm.length
      ? `<h3 style="font-size:13.5px;margin:0 0 6px">🏷️ UTM Kampanyaları</h3>
         <div style="display:flex;flex-wrap:wrap;gap:6px">
           ${utm.map((u) => `<span class="af-rozet mavi">${esc(u.utm)} · <b>${sayi(u.tiklama)}</b> tık (${u.komisyonlu} kom.)</span>`).join('')}
         </div>`
      : '<p class="alt-not" style="margin:0">💡 Henüz <code>utm_source / utm_campaign</code> etiketli tıklama yok. <b>UTM Link</b> sekmesinden hazır kampanya linkleri üretin.</p>';

    const sListe = d.sayfalar || [];
    $('#afSayfaTablo').innerHTML = sListe.length
      ? `<table class="admin-tablo">
          <thead><tr><th>Sayfa Yolu</th><th>Tık</th><th>Kom.</th><th>CTR</th></tr></thead>
          <tbody>${sListe.map((s) => `<tr>
            <td><code style="font-size:12px">${esc(s.yol)}</code></td>
            <td><b>${sayi(s.tiklama)}</b></td>
            <td>${s.komisyonlu ? `<span class="af-rozet yesil">${sayi(s.komisyonlu)}</span>` : '0'}</td>
            <td>${s.ctrYuzde != null ? `<b>%${s.ctrYuzde}</b>` : '—'}</td>
          </tr>`).join('')}</tbody>
        </table>`
      : '<p class="af-bos">Henüz sayfa bazlı detaylı tıklama yok.</p>';
  }

  function barListesiHtml(ogeler, emptyMsg, renkSinif = '') {
    if (!ogeler?.length) return `<p class="af-bos">${esc(emptyMsg)}</p>`;
    const max = Math.max(1, ...ogeler.map((x) => x.deger));
    return `<div class="af-bar-liste">${ogeler.map((x) => `
      <div class="af-bar-satir">
        <div class="af-bar-ust">
          <span title="${esc(x.etiket)}">${x.html || esc(x.etiket)}</span>
          <b>${esc(x.sag)}</b>
        </div>
        <div class="af-pay-ray"><div class="af-pay-dolgu ${x.sinif || renkSinif}" style="width:${Math.round((x.deger / max) * 100)}%"></div></div>
      </div>
    `).join('')}</div>`;
  }

  function dagilimlariCiz(d) {
    $('#afUlkeListe').innerHTML = barListesiHtml(
      (d.ulkeler || []).slice(0, 8).map((u) => ({
        etiket: ULKE_BAYRAK[u.ulke] || `🌐 ${u.ulke}`,
        deger: u.tiklama,
        sag: `${sayi(u.tiklama)} tık${u.komisyonlu ? ` (${u.komisyonlu} kom.)` : ''}`,
        sinif: u.ulke !== 'TR' && u.ulke !== '—' ? 'yesil' : '',
      })),
      'Ülke verisi yeni tıklamalarla oluşur.',
    );

    $('#afCihazListe').innerHTML = barListesiHtml(
      (d.cihazlar || []).map((c) => ({
        etiket: c.cihaz === 'Mobil' ? '📱 Mobil' : (c.cihaz === 'Masaüstü' ? '💻 Masaüstü' : (c.cihaz === 'Tablet' ? '📲 Tablet' : `🤖 ${c.cihaz}`)),
        deger: c.tiklama,
        sag: `${sayi(c.tiklama)} (%${c.payYuzde})`,
      })),
      'Cihaz verisi henüz yok.',
    );

    $('#afTarayiciListe').innerHTML = (d.tarayicilar || []).length
      ? `<div style="display:flex;flex-wrap:wrap;gap:5px">${d.tarayicilar.map((t) => `<span class="af-rozet gri">${esc(t.tarayici)}: ${sayi(t.tiklama)}</span>`).join('')}</div>`
      : '';

    $('#afUrunListe').innerHTML = barListesiHtml(
      (d.urunler || []).slice(0, 8).map((u) => {
        const href = guvenliUrl(u.hedef);
        const etiketHtml = href
          ? `<a class="af-urun-link" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(u.urun)}</a> <span class="alt-not">(${esc(u.magazaAd)})</span>`
          : `${esc(u.urun)} <span class="alt-not">(${esc(u.magazaAd)})</span>`;
        return {
          etiket: `${u.urun} (${u.magazaAd})`,
          html: etiketHtml,
          deger: u.tiklama,
          sag: `${sayi(u.tiklama)}×`,
          sinif: u.komisyonluMu ? 'yesil' : 'amber',
        };
      }),
      'Henüz ürün başlıklı tıklama yok.',
    );
  }

  function onizlemeleriCiz(d) {
    const son5 = (d.tiklamaLogu || []).slice(0, 6);
    $('#afSonTikOnizleme').innerHTML = son5.length
      ? son5.map((r) => `<div class="af-onizleme-satir">
          <div style="min-width:0;flex:1">
            <div>
              ${r.ziyaretciId
                ? `<button type="button" class="af-vid-btn" data-vid="${esc(r.ziyaretciId)}" data-gun="${esc(r.gun)}">${esc(r.ziyaretciId)}</button>`
                : '<span class="af-rozet gri">Eski özet</span>'}
              <b>${esc(r.magazaAd)}</b>
              ${r.komisyonluMu ? '<span class="af-rozet yesil">Kom.</span>' : '<span class="af-rozet amber">Anlaşmasız</span>'}
              ${r.adet > 1 ? `<span class="af-rozet mavi">${r.adet}×</span>` : ''}
            </div>
            <div class="alt-not" style="font-size:11.5px;margin:2px 0 0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">
              ${tarihKisa(r.gun)}${r.kayitTipi === 'detayli' ? ' · ' + saatFormatla(r.ts) + ' · ' + esc(r.ulke) + ' · ' + esc(r.kaynak) : ' · Kimlik kaydı öncesi günlük sayaç'}
            </div>
          </div>
        </div>`).join('')
      : '<p class="af-bos">Henüz tıklama kaydı yok.</p>';

    const aks3 = (d.strateji?.oncelikliAksiyonlar || []).slice(0, 3);
    $('#afStratejiOnizleme').innerHTML = aks3.length
      ? aks3.map((a) => `<div class="af-onizleme-satir" style="align-items:flex-start">
          <div>
            <span class="af-rozet ${oncelikSinif(a.oncelik)}">${esc(a.oncelik)}</span>
            <b style="margin-left:6px">${esc(a.baslik)}</b>
            <p class="alt-not" style="margin:3px 0 0;font-size:12px">${esc(a.ozet)}</p>
          </div>
        </div>`).join('')
      : '<p class="af-bos">Aksiyon önerisi hazırlanıyor…</p>';
  }

  function kimSatirHtml(r) {
    const detayMi = r.kayitTipi === 'detayli';
    const href = guvenliUrl(r.hedef);
    const urunHtml = detayMi
      ? (href
        ? `<a class="af-urun-link" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(r.urun || r.hedef)}</a>`
        : esc(r.urun || '—'))
      : '<span class="alt-not">Kimlik kaydı öncesi günlük özet sayaç</span>';

    const kimHtml = detayMi
      ? `<button type="button" class="af-vid-btn" data-vid="${esc(r.ziyaretciId)}" data-gun="${esc(r.gun)}" title="Oturum yolculuğunu incele">${esc(r.ziyaretciId)}</button>
         ${r.kendiMi ? '<span class="af-rozet mavi">SEN</span>' : ''}
         ${r.geriDonen ? '<span class="af-rozet yesil" title="Birden fazla gün ziyaret etti">GERİ DÖNEN</span>' : ''}
         ${r.botMu ? '<span class="af-rozet kirmizi">BOT</span>' : ''}`
      : `<span class="af-rozet gri">Eski özet (${r.adet}×)</span>`;

    return `<tr class="${detayMi ? '' : 'af-satir-eski'}">
      <td style="white-space:nowrap;font-variant-numeric:tabular-nums">
        <b>${tarihKisa(r.gun)}</b><br>
        <span class="alt-not" style="font-size:11.5px">${detayMi ? saatFormatla(r.ts) : 'Günlük toplam'}</span>
      </td>
      <td>${kimHtml}</td>
      <td style="font-size:12px;white-space:nowrap">
        ${detayMi
          ? `${esc(r.ulke)} · <code>${esc(r.ipMask)}</code><br><span class="alt-not">${esc(r.cihaz)} · ${esc(r.isletim)} · ${esc(r.tarayici)}</span>`
          : '<span class="alt-not">—</span>'}
      </td>
      <td style="font-size:12px">
        ${esc(r.kaynak)}
        ${r.utmKaynak ? `<br><span class="af-rozet mavi" style="margin-top:2px">${esc(r.utmKaynak)}</span>` : ''}
      </td>
      <td style="font-size:12px">${detayMi ? `<code>${esc(r.yol)}</code>` : '<span class="alt-not">—</span>'}</td>
      <td>
        <b>${esc(r.magazaAd)}</b>
        ${r.adet > 1 ? `<span class="af-rozet mavi">${r.adet} tık</span>` : ''}
        <div style="margin-top:2px;display:flex;gap:4px;flex-wrap:wrap">
          ${r.komisyonluMu
            ? `<span class="af-rozet yesil">${esc(r.agEtiket)}</span>`
            : '<span class="af-rozet amber">Anlaşmasız</span>'}
          ${r.kuponKodu ? `<span class="af-rozet kupon">${esc(r.kuponKodu)}</span>` : ''}
        </div>
      </td>
      <td style="font-size:12px;max-width:260px">${urunHtml}</td>
    </tr>`;
  }

  function kimTikladiCiz(d) {
    const eskiNot = $('#afEskiNot');
    if (d.ozet.eskiOzetTiklama > 0) {
      eskiNot.hidden = false;
      eskiNot.innerHTML = `ℹ️ Bu dönemde <b>${sayi(d.ozet.eskiOzetTiklama)} tıklama</b>, ziyaretçi kimlik kaydı devreye alınmadan önce sadece <i>tarih + mağaza + adet</i> olarak tutulan eski sayaçtan (<code>afiliye-tiklamalar.json</code>) gelmektedir. Sahte kimlik uydurulmaz; yeni tüm tıklamalar <code>Z-XXXXXX</code> kimliği, maskeli IP, ülke, cihaz, kaynak ve ürün adıyla kaydedilir.`;
    } else {
      eskiNot.hidden = true;
    }

    const kap = $('#afKimIcerik');
    if (durum.kimMod === 'akis') {
      const log = d.tiklamaLogu || [];
      if (!log.length) {
        kap.innerHTML = '<p class="af-bos">Seçili filtrelerde tıklama kaydı bulunamadı.</p>';
        return;
      }
      kap.innerHTML = `<div class="admin-tablo-sar"><table class="admin-tablo">
        <thead>
          <tr>
            <th>Tarih / Saat</th>
            <th>Kim (Ziyaretçi)</th>
            <th>Konum / IP / Cihaz</th>
            <th>Kaynak / UTM</th>
            <th>Sayfa</th>
            <th>Mağaza / Ortaklık</th>
            <th>Ürün / Hedef</th>
          </tr>
        </thead>
        <tbody>${log.map(kimSatirHtml).join('')}</tbody>
      </table></div>`;
      return;
    }

    if (durum.kimMod === 'gun') {
      const gruplar = d.gunGruplari || [];
      if (!gruplar.length) {
        kap.innerHTML = '<p class="af-bos">Seçili filtrelerde günlük kayıt yok.</p>';
        return;
      }
      kap.innerHTML = gruplar.map((g, i) => `
        <details class="af-gun-grup"${i < 3 ? ' open' : ''}>
          <summary>
            <div>
              <b>📅 ${tarihKisa(g.gun)}</b>
              <span class="alt-not" style="margin-left:8px">${sayi(g.toplam)} tıklama${g.tekilSayi ? ` · ${sayi(g.tekilSayi)} tekil ziyaretçi` : ''}</span>
            </div>
            <div class="af-gun-meta">
              ${g.komisyonlu ? `<span class="af-rozet yesil">✅ ${g.komisyonlu} komisyonlu</span>` : ''}
              ${g.anlasmasiz ? `<span class="af-rozet amber">⚠️ ${g.anlasmasiz} anlaşmasız</span>` : ''}
              ${g.magazalar.slice(0, 4).map((m) => `<span class="af-rozet gri">${esc(m.magazaAd)} ×${m.adet}</span>`).join('')}
              ${g.magazalar.length > 4 ? `<span class="af-rozet gri">+${g.magazalar.length - 4}</span>` : ''}
            </div>
          </summary>
          <div class="admin-tablo-sar">
            <table class="admin-tablo">
              <thead>
                <tr>
                  <th>Tarih / Saat</th><th>Kim</th><th>Konum / Cihaz</th><th>Kaynak</th><th>Sayfa</th><th>Mağaza</th><th>Ürün</th>
                </tr>
              </thead>
              <tbody>${g.kayitlar.map(kimSatirHtml).join('')}</tbody>
            </table>
          </div>
        </details>
      `).join('');
      return;
    }

    // Sıcak Alıcılar (ziyaretçi bazlı)
    const profiller = d.ziyaretciProfilleri || [];
    if (!profiller.length) {
      kap.innerHTML = '<p class="af-bos">Henüz ziyaretçi kimliğiyle eşleşmiş tıklama yok. Yeni tıklamalar geldikçe en aktif alıcı adayları burada listelenir.</p>';
      return;
    }
    kap.innerHTML = `<div class="admin-tablo-sar"><table class="admin-tablo">
      <thead>
        <tr>
          <th>Ziyaretçi</th>
          <th>Konum / Cihaz</th>
          <th>Kaynak / UTM</th>
          <th>Toplam Tık</th>
          <th>Komisyonlu</th>
          <th>Tıkladığı Mağazalar</th>
          <th>Etkileşim</th>
          <th>Son Tık</th>
        </tr>
      </thead>
      <tbody>
        ${profiller.map((v) => `<tr>
          <td>
            <button type="button" class="af-vid-btn" data-vid="${esc(v.ziyaretciId)}" data-gun="${esc(v.sonGun)}">${esc(v.ziyaretciId)}</button>
            ${v.kendiMi ? '<span class="af-rozet mavi">SEN</span>' : ''}
            ${v.geriDonen ? '<span class="af-rozet yesil">GERİ DÖNEN</span>' : ''}
            ${v.farkliMagaza >= 2 ? '<span class="af-rozet kupon">KIYASLIYOR</span>' : ''}
          </td>
          <td style="font-size:12px">${esc(v.ulke)} · <code>${esc(v.ipMask)}</code><br><span class="alt-not">${esc(v.cihaz)} · ${esc(v.isletim)} · ${esc(v.tarayici)}</span></td>
          <td style="font-size:12px">${esc(v.kaynak)}${v.utmKaynak ? `<br><span class="af-rozet mavi">${esc(v.utmKaynak)}</span>` : ''}</td>
          <td><b>${sayi(v.tiklama)}</b></td>
          <td>${v.komisyonluTiklama ? `<span class="af-rozet yesil">${sayi(v.komisyonluTiklama)}</span>` : '0'}</td>
          <td style="font-size:12px">${v.magazalar.map((m) => `<span class="af-rozet gri" style="margin:1px">${esc(m.ad)} ×${m.adet}</span>`).join(' ')}</td>
          <td style="font-size:12px">${v.aktifSureSn ? sureFormatla(v.aktifSureSn) : '—'}${v.maksKaydirma ? ` · %${v.maksKaydirma} okuma` : ''}</td>
          <td style="font-size:12px;white-space:nowrap">${tarihSaatFormatla(v.sonTs)}</td>
        </tr>`).join('')}
      </tbody>
    </table></div>`;
  }

  function oncelikSinif(o) {
    if (o === 'KRİTİK') return 'kirmizi';
    if (o === 'YÜKSEK') return 'amber';
    if (o === 'FIRSAT') return 'yesil';
    return 'mavi';
  }

  function stratejiCiz(d) {
    const s = d.strateji;
    if (!s) return;

    $('#afOlgunlukBant').innerHTML = `
      <strong>📌 ${esc(s.olgunluk.etiket)} · En İyi Paylaşım Penceresi: ${esc(s.enIyiSaatStr)}</strong>
      <p>${esc(s.olgunluk.aciklama)}</p>
    `;

    $('#afAksiyonGrid').innerHTML = (s.oncelikliAksiyonlar || []).map((a) => `
      <article class="af-aksiyon-kart">
        <div><span class="af-rozet ${oncelikSinif(a.oncelik)}">${esc(a.oncelik)}</span></div>
        <h3>${esc(a.baslik)}</h3>
        <p>${esc(a.ozet)}</p>
        ${a.adimlar?.length ? `<ul>${a.adimlar.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
        ${a.link
          ? (a.link.href === '#sekme-utm'
            ? `<button type="button" class="af-link-btn" style="align-self:flex-start;padding:0;margin-top:auto" data-af-git="araclar">${esc(a.link.metin)}</button>`
            : `<a class="af-aksiyon-link" href="${esc(a.link.href)}">${esc(a.link.metin)}</a>`)
          : ''}
      </article>
    `).join('');

    kanalTabloCiz(s.kanalPlani || []);

    $('#afTakvimGrid').innerHTML = (s.haftalikTakvim || []).map((t) => `
      <div class="af-takvim-kutu">
        <div class="af-takvim-ust">
          <b>${esc(t.gun)}</b>
          <span class="af-rozet ${t.pazar.includes('Global') ? 'yesil' : 'mavi'}">${esc(t.pazar)} · ${esc(t.saat)}</span>
        </div>
        <div class="af-takvim-kanal">${esc(t.kanal)}</div>
        <div>${esc(t.icerik)}</div>
      </div>
    `).join('');

    $('#afKuralListe').innerHTML = (s.uyumlulukKurallari || []).map((k) => `<li>${esc(k)}</li>`).join('');
  }

  function kanalTabloCiz(plan) {
    const tutar = Math.max(0, Number($('#afButceTutar')?.value) || 0);
    const birim = $('#afButceBirim')?.value || 'TRY';
    const birimYazi = (v) => {
      if (tutar <= 0) return '<span class="alt-not">Organik (0)</span>';
      if (birim === 'USD') return `<b>$${Math.round(v).toLocaleString('tr-TR')}</b>`;
      if (birim === 'EUR') return `<b>€${Math.round(v).toLocaleString('tr-TR')}</b>`;
      return `<b>${Math.round(v).toLocaleString('tr-TR')} ₺</b>`;
    };
    const origin = 'https://baskihesap.tech';
    $('#afKanalTablo').innerHTML = `<table class="admin-tablo af-kanal-tablo">
      <thead>
        <tr>
          <th>Kanal</th>
          <th>Pazar / Öncelik</th>
          <th>Tık</th>
          <th>Efor / Bütçe</th>
          <th>Önerilen Saat</th>
          <th>Kanca &amp; Kural</th>
          <th>Hazır UTM</th>
        </tr>
      </thead>
      <tbody>
        ${plan.map((k) => {
          const pay = tutar * (k.butcePayiYuzde / 100);
          const hedefYol = k.hedefPazar.startsWith('Global') ? '/en/cost-calculator' : '/borsa';
          const utmUrl = `${origin}${hedefYol}?utm_source=${encodeURIComponent(k.utm.source)}&utm_medium=${encodeURIComponent(k.utm.medium)}&utm_campaign=${encodeURIComponent(k.utm.campaign)}`;
          return `<tr>
            <td><b>${esc(k.kanal)}</b><div class="alt-not" style="font-size:11px;margin:0">${esc(k.tur)}</div></td>
            <td>
              <span class="af-rozet gri">${esc(k.hedefPazar)}</span>
              <div style="margin-top:4px"><span class="af-rozet ${k.oncelik.includes('Kritik') ? 'kirmizi' : (k.oncelik.includes('Yüksek') ? 'yesil' : 'amber')}">${esc(k.oncelik)}</span></div>
            </td>
            <td><b>${sayi(k.mevcutTiklama)}</b></td>
            <td style="white-space:nowrap">Efor: <b>%${k.eforPayiYuzde}</b><br>Bütçe (%${k.butcePayiYuzde}): ${birimYazi(pay)}</td>
            <td style="max-width:140px">${esc(k.enIyiSaat)}</td>
            <td style="max-width:260px">${esc(k.kanca)}<div class="alt-not" style="font-size:11px;margin-top:3px">⚠️ ${esc(k.uyari)}</div></td>
            <td style="white-space:nowrap"><button type="button" class="af-hap" data-kopyala="${esc(utmUrl)}">📋 Kopyala</button></td>
          </tr>`;
        }).join('')}
      </tbody>
    </table>`;
  }

  function simulatorGuncelle() {
    const d = durum.rapor;
    if (!d) return;
    const cr = (Number($('#afSimCr').value) || 2.5) / 100;
    const trSepet = Number($('#afSimTrSepet').value) || 1450;
    const usSepet = Number($('#afSimUsSepet').value) || 65;
    const carpan = Number($('#afSimCarpan').value) || 1;

    $('#afSimCrVal').textContent = `%${(cr * 100).toFixed(1).replace('.', ',')}`;
    $('#afSimTrSepetVal').textContent = `${sayi(trSepet)} TL`;
    $('#afSimUsSepetVal').textContent = `$${sayi(usSepet)}`;
    $('#afSimCarpanVal').textContent = carpan === 1 ? '1× (mevcut)' : `${carpan}× hedef`;

    let komUsd = 0;
    let komTry = 0;
    let kacanTry = 0;
    let komTik = 0;
    let kacanTik = 0;

    for (const m of (d.magazalar || [])) {
      const tik = m.tiklama * carpan;
      if (m.komisyonluMu) {
        komTik += tik;
        const oran = m.tahminiKomisyonOran || 0.05;
        if (m.paraBirimi === 'TRY') komTry += tik * cr * trSepet * oran;
        else komUsd += tik * cr * usSepet * oran;
      } else {
        kacanTik += tik;
        kacanTry += tik * cr * trSepet * 0.04;
      }
    }
    const olasiSatis = (komTik + kacanTik) * cr;

    $('#afSimSonuc').innerHTML = `
      <div class="af-sim-kutu">
        <span>Komisyonlu (Global)</span>
        <strong>$${komUsd.toFixed(2)}</strong>
        <small>${sayi(komTik)} aktif ortak tıklamasından</small>
      </div>
      <div class="af-sim-kutu">
        <span>Komisyonlu (TR)</span>
        <strong>${sayi(Math.round(komTry))} ₺</strong>
        <small>Ort. %4 komisyon varsayımı</small>
      </div>
      <div class="af-sim-kutu" style="border-left:3px solid #f59e0b">
        <span>Kaçan Potansiyel</span>
        <strong>~${sayi(Math.round(kacanTry))} ₺</strong>
        <small>${sayi(kacanTik)} anlaşmasız tıklama (%4)</small>
      </div>
      <div class="af-sim-kutu">
        <span>Tahmini Sipariş</span>
        <strong>${olasiSatis.toFixed(1).replace('.', ',')}</strong>
        <small>Toplam ${sayi(komTik + kacanTik)} tıklamada</small>
      </div>
    `;
  }

  function utmGuncelle() {
    const sayfa = $('#afUtmSayfa').value || '/';
    const src = ($('#afUtmSource').value || '').trim().toLowerCase().replace(/\s+/g, '_');
    const med = ($('#afUtmMedium').value || '').trim().toLowerCase().replace(/\s+/g, '_');
    const cmp = ($('#afUtmCampaign').value || '').trim().toLowerCase().replace(/\s+/g, '-');
    const qs = new URLSearchParams();
    if (src) qs.set('utm_source', src);
    if (med) qs.set('utm_medium', med);
    if (cmp) qs.set('utm_campaign', cmp);
    const full = `https://baskihesap.tech${sayfa}${qs.toString() ? '?' + qs.toString() : ''}`;
    $('#afUtmCikti').textContent = full;
  }

  function ortakEnvanterCiz(d) {
    const liste = d.aktifOrtaklar || [];
    if (!liste.length) {
      $('#afOrtakEnvanter').innerHTML = '<p class="af-bos">Aktif satış ortaklığı bulunamadı. Admin Paneli → Gelir sekmesinden ekleyebilirsiniz.</p>';
      return;
    }
    $('#afOrtakEnvanter').innerHTML = `<table class="admin-tablo">
      <thead>
        <tr>
          <th>Ortak Mağaza</th>
          <th>Pazar</th>
          <th>Ağ</th>
          <th>Komisyon</th>
          <th>Kupon Kodu</th>
          <th>Dönem Tık</th>
          <th>Durum</th>
        </tr>
      </thead>
      <tbody>
        ${liste.map((o) => `<tr>
          <td><b>${esc(o.magazaAd)}</b> <code style="font-size:11px">${esc(o.siteId)}</code></td>
          <td><span class="af-rozet gri">${esc(PAZAR_BAYRAK[o.pazar] || o.pazar)}</span></td>
          <td>${esc(o.agEtiket)}</td>
          <td>${esc(o.komisyonAralik)}</td>
          <td>${o.kuponKodu
            ? `<button type="button" class="af-rozet kupon" style="cursor:pointer" data-kopyala="${esc(o.kuponKodu)}" title="Kodu kopyala">🎁 ${esc(o.kuponKodu)} (-%${o.kuponYuzde}) 📋</button>`
            : '<span class="alt-not">—</span>'}</td>
          <td><b>${sayi(o.tiklama)}</b></td>
          <td>${o.tiklama > 0
            ? '<span class="af-rozet yesil">Trafik alıyor</span>'
            : '<span class="af-rozet amber">0 tık — tanıtılmalı</span>'}</td>
        </tr>`).join('')}
      </tbody>
    </table>`;
  }

  function ekraniCiz(d) {
    filtreSecenekleriniGuncelle(d);
    kpiCiz(d);
    grafikleriCiz(d);
    isiHaritasiCiz(d);
    magazaTabloCiz(d);
    kaynakVeSayfaCiz(d);
    dagilimlariCiz(d);
    onizlemeleriCiz(d);
    kimTikladiCiz(d);
    stratejiCiz(d);
    simulatorGuncelle();
    utmGuncelle();
    ortakEnvanterCiz(d);
  }

  /* ======================================================================
     🪪 Ziyaretçi Oturum Yolculuğu Modalı
     ====================================================================== */
  async function ziyaretciModalAc(vid, gun) {
    const modal = $('#afZiyaretciModal');
    const icerik = $('#afModalIcerik');
    $('#afModalBaslik').textContent = `🪪 ${vid} · ${tarihKisa(gun)}`;
    icerik.innerHTML = '<p class="alt-not">Oturum geçmişi yükleniyor…</p>';
    modal.hidden = false;
    try {
      const res = await fetch(`/api/admin/ziyaretciler/${encodeURIComponent(vid)}?gun=${encodeURIComponent(gun)}`, { cache: 'no-store' });
      const d = await res.json();
      if (!res.ok || !d.ok) throw new Error(d.hata || 'Kayıt bulunamadı');
      const o = d.oturum;
      const olaylar = d.olaylar || [];
      const affSatirlar = (durum.rapor?.tiklamaLogu || []).filter((x) => x.ziyaretciId === vid && x.gun === gun);

      let html = '';
      if (o) {
        html += `<div class="af-modal-meta">
          <span class="af-rozet mavi">${esc(o.ulke || '—')} · ${esc(o.ipMask || '—')}</span>
          <span class="af-rozet gri">${esc(o.cihaz || '—')} · ${esc(o.isletim || '—')} · ${esc(o.tarayici || '—')}</span>
          ${o.ekran ? `<span class="af-rozet gri">Ekran: ${esc(o.ekran)}</span>` : ''}
          <span class="af-rozet yesil">Kaynak: ${esc(o.kaynak || 'Doğrudan')}</span>
          ${o.utmKaynak ? `<span class="af-rozet kupon">UTM: ${esc(o.utmKaynak)}</span>` : ''}
          <span class="af-rozet gri">Aktif süre: ${sureFormatla(o.aktifSureSn || 0)}</span>
          <span class="af-rozet gri">Okuma: %${Number(o.maksKaydirma || 0)}</span>
        </div>`;
      } else {
        html += '<p class="alt-not">Bu tarihteki genel oturum kaydı 30 günlük temizlikle silinmiş veya yalnızca doğrudan yönlendirmeden (/widget/git · /yonlendir) oluşmuş olabilir.</p>';
      }

      if (olaylar.length) {
        const turEtiket = { sayfa: '📄 Sayfa', arama: '🔍 Arama', buton: '🔘 Buton', magaza: '🛒 Mağaza', tiklama: '👆 Tık' };
        html += `<h3 style="font-size:13.5px;margin:0 0 8px">Kronolojik Oturum Akışı (${olaylar.length} adım)</h3>
          <ul class="af-olay-liste">${olaylar.map((ev) => {
            const href = guvenliUrl(ev.hedef);
            return `<li class="${ev.tur === 'magaza' ? 'magaza' : ''}">
              <span class="af-olay-saat">${saatFormatla(ev.ts)}</span>
              <div style="min-width:0;flex:1">
                <b>${turEtiket[ev.tur] || esc(ev.tur)}</b> · <code>${esc(ev.tamYol || ev.yol || '/')}</code>
                ${ev.etiket ? `<div style="margin-top:2px">${esc(ev.etiket)}${ev.siteId ? ` <span class="af-rozet yesil">${esc(ev.siteId)}</span>` : ''}</div>` : ''}
                ${href ? `<div style="font-size:11.5px;margin-top:2px"><a class="af-urun-link" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(href.slice(0, 90))}</a></div>` : ''}
              </div>
            </li>`;
          }).join('')}</ul>`;
      } else if (affSatirlar.length) {
        html += `<h3 style="font-size:13.5px;margin:0 0 8px">Kaydedilen Ortaklık Tıklamaları (${affSatirlar.length})</h3>
          <ul class="af-olay-liste">${affSatirlar.map((r) => `<li class="magaza">
            <span class="af-olay-saat">${saatFormatla(r.ts)}</span>
            <div><b>${esc(r.magazaAd)}</b> · <code>${esc(r.yol)}</code><div>${esc(r.urun || r.hedef || '—')}</div></div>
          </li>`).join('')}</ul>`;
      } else {
        html += '<p class="af-bos">Bu güne ait adım kaydı bulunamadı.</p>';
      }
      icerik.innerHTML = html;
    } catch (e) {
      icerik.innerHTML = `<p class="af-bos">❌ Detay alınamadı: ${esc(e.message)}</p>`;
    }
  }

  function modalKapat() {
    $('#afZiyaretciModal').hidden = true;
  }

  /* ======================================================================
     📋 Markdown Rapor Üretimi
     ====================================================================== */
  function markdownRaporUret(d) {
    const o = d.ozet;
    const satirlar = [
      `# Baskı Hesap — Satış Ortaklığı & Reklam Stratejisi Raporu`,
      `- **Dönem:** ${d.seciliGun ? tarihKisa(d.seciliGun) : `${tarihKisa(d.ilkGun)} – ${tarihKisa(d.bugun)} (${d.gunSayisi} gün)`}`,
      `- **Toplam Tıklama:** ${o.toplamTiklama} (${o.detayliTiklama} kimlikli, ${o.eskiOzetTiklama} eski özet)`,
      `- **Komisyonlu (Aktif):** ${o.komisyonluTiklama} (%${o.komisyonluOran})`,
      `- **Anlaşmasız (Kaçan):** ${o.anlasmasizTiklama}`,
      `- **Tekil Tıklayan / Ziyaretçi:** ${o.tekilTiklayan} / ${o.toplamZiyaretci} (CTR: %${o.ctrYuzde})`,
      `- **En Güçlü Zaman:** ${d.strateji?.enIyiSaatStr || '—'}`,
      '',
      '## En Çok Tıklanan Mağazalar',
      '| Mağaza | Pazar | Durum | Tıklama | Pay |',
      '| :--- | :--- | :--- | ---: | ---: |',
      ...(d.magazalar || []).slice(0, 15).map((m) =>
        `| ${m.magazaAd} | ${m.pazar} | ${m.komisyonluMu ? 'Aktif (' + m.agEtiket + ')' : 'Anlaşmasız'} | ${m.tiklama} | %${m.payYuzde} |`),
      '',
      '## Gün Gün Tıklama Özeti',
      ...(d.gunGruplari || []).slice(0, 14).map((g) =>
        `- **${tarihKisa(g.gun)}:** ${g.toplam} tık (${g.komisyonlu} komisyonlu, ${g.tekilSayi} tekil) → ${g.magazalar.map((m) => `${m.magazaAd} ×${m.adet}`).join(', ')}`),
      '',
      '## Öncelikli Reklam & Gelir Aksiyonları',
      ...(d.strateji?.oncelikliAksiyonlar || []).map((a) =>
        `- **[${a.oncelik}] ${a.baslik}:** ${a.ozet}`),
    ];
    return satirlar.join('\n');
  }

  /* ======================================================================
     🤖 İsteğe Bağlı EVREN YZ Strateji Yorumu
     ====================================================================== */
  async function aiStratejiCalistir() {
    const btn = $('#afAiStratejiBtn');
    const kutu = $('#afAiSonucAlani');
    btn.disabled = true;
    const eski = btn.textContent;
    btn.textContent = '⏳ YZ analiz ediyor…';
    kutu.hidden = false;
    kutu.innerHTML = '<p class="alt-not" style="margin:0">Anonim toplu istatistikler EVREN YZ ile yorumlanıyor (kişisel veri / IP gönderilmez)…</p>';
    try {
      const res = await fetch('/api/admin/afiliye-strateji-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gunSayisi: durum.gunSayisi }),
      });
      const d = await res.json();
      if (!res.ok || !d.ok) throw new Error(d.hata || `HTTP ${res.status}`);
      kutu.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap">
          <span class="af-rozet mavi">🤖 YZ Strateji Notu · ${esc(d.model || 'EVREN')}</span>
          <button type="button" class="af-hap" id="afAiKopyalaBtn">📋 Metni Kopyala</button>
        </div>
        <pre>${esc(d.metin)}</pre>
      `;
      $('#afAiKopyalaBtn')?.addEventListener('click', () => panoyaKopyala(d.metin, '✅ YZ strateji notu kopyalandı.'));
    } catch (e) {
      kutu.innerHTML = `<p class="alt-not" style="margin:0">⚠️ YZ şu an yanıt veremedi (${esc(e.message)}). Aşağıdaki gerçek veriye dayalı otomatik strateji kartları her zaman çevrimdışı ve eksiksiz çalışır.</p>`;
    } finally {
      btn.disabled = false;
      btn.textContent = eski;
    }
  }

  /* ======================================================================
     ⚡ Olay Bağlantıları
     ====================================================================== */
  document.addEventListener('DOMContentLoaded', () => {
    // Kayıtlı sekme veya hash
    try {
      const hash = (location.hash || '').replace('#', '');
      const saved = sessionStorage.getItem('eun_af_sekme');
      const hedef = ['ozet', 'kim', 'strateji', 'araclar'].includes(hash) ? hash : saved;
      if (hedef && document.querySelector(`[data-af-panel="${hedef}"]`)) sekmeSec(hedef);
    } catch { /* yok */ }

    // Giriş / Çıkış
    $('#adminGirisForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const hata = $('#adminGirisHata');
      const btn = $('#adminGirisBtn');
      hata.textContent = '';
      btn.disabled = true;
      try {
        const res = await fetch('/api/admin/giris', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ anahtar: $('#adminAnahtarInput').value || '' }),
        });
        const d = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(d.hata || 'Giriş başarısız');
        $('#adminAnahtarInput').value = '';
        girisEkrani(false, Boolean(d.anahtarTanimli));
        durum.yetkili = true;
        await raporuYukle();
      } catch (err) {
        hata.textContent = '❌ ' + err.message;
      } finally {
        btn.disabled = false;
      }
    });

    $('#adminCikisBtn')?.addEventListener('click', async () => {
      await fetch('/api/admin/cikis', { method: 'POST' }).catch(() => {});
      durum.yetkili = false;
      girisEkrani(true, true);
    });

    // Sekmeler
    $$('[data-af-sekme]').forEach((b) => b.addEventListener('click', () => sekmeSec(b.dataset.afSekme)));
    $('#afKpiGelirKart')?.addEventListener('click', () => sekmeSec('araclar'));

    // Dönem hapları
    $$('[data-gun-sayi]').forEach((b) => {
      b.addEventListener('click', () => {
        $$('[data-gun-sayi]').forEach((x) => x.classList.remove('aktif'));
        b.classList.add('aktif');
        durum.gunSayisi = Number(b.dataset.gunSayi) || 30;
        durum.seciliGun = '';
        raporuYukle();
      });
    });

    $('#afGunInput')?.addEventListener('change', (e) => {
      durum.seciliGun = e.target.value || '';
      raporuYukle();
    });
    $('#afGunTemizle')?.addEventListener('click', () => {
      durum.seciliGun = '';
      raporuYukle();
    });
    $('#afPazarSelect')?.addEventListener('change', (e) => { durum.pazar = e.target.value; raporuYukle(); });
    $('#afDurumSelect')?.addEventListener('change', (e) => { durum.durumFiltre = e.target.value; raporuYukle(); });
    $('#afMagazaSelect')?.addEventListener('change', (e) => { durum.site = e.target.value; raporuYukle(); });
    $('#afKaynakSelect')?.addEventListener('change', (e) => { durum.kaynak = e.target.value; raporuYukle(); });
    $('#afAramaInput')?.addEventListener('input', (e) => {
      durum.arama = e.target.value || '';
      clearTimeout(durum.aramaTimer);
      durum.aramaTimer = setTimeout(raporuYukle, 280);
    });
    $('#afBotGizle')?.addEventListener('change', (e) => { durum.botDahil = !e.target.checked; raporuYukle(); });
    $('#afKendiHaric')?.addEventListener('change', (e) => { durum.kendiHaric = e.target.checked; raporuYukle(); });
    $('#afEskiOzet')?.addEventListener('change', (e) => { durum.eskiOzet = e.target.checked; raporuYukle(); });

    $('#afFiltreSifirla')?.addEventListener('click', () => {
      durum.gunSayisi = 30;
      durum.seciliGun = '';
      durum.pazar = 'tumu';
      durum.durumFiltre = 'tumu';
      durum.site = 'tumu';
      durum.kaynak = 'tumu';
      durum.arama = '';
      durum.botDahil = false;
      durum.kendiHaric = false;
      durum.eskiOzet = true;
      $$('[data-gun-sayi]').forEach((x) => x.classList.toggle('aktif', x.dataset.gunSayi === '30'));
      $('#afPazarSelect').value = 'tumu';
      $('#afDurumSelect').value = 'tumu';
      $('#afMagazaSelect').value = 'tumu';
      $('#afKaynakSelect').value = 'tumu';
      $('#afAramaInput').value = '';
      $('#afBotGizle').checked = true;
      $('#afKendiHaric').checked = false;
      $('#afEskiOzet').checked = true;
      raporuYukle();
    });

    // Kim tıkladı görünüm anahtarı
    $$('[data-kim-mod]').forEach((b) => {
      b.addEventListener('click', () => {
        $$('[data-kim-mod]').forEach((x) => x.classList.remove('aktif'));
        b.classList.add('aktif');
        durum.kimMod = b.dataset.kimMod;
        if (durum.rapor) kimTikladiCiz(durum.rapor);
      });
    });

    // Üst aksiyonlar
    $('#afYenileBtn')?.addEventListener('click', raporuYukle);
    $('#afCsvBtn')?.addEventListener('click', () => {
      window.location.href = `/api/admin/afiliye-rapor.csv?${sorguParametreleri()}`;
    });
    $('#afMdKopyalaBtn')?.addEventListener('click', () => {
      if (!durum.rapor) return;
      panoyaKopyala(markdownRaporUret(durum.rapor), '✅ Markdown rapor panoya kopyalandı.');
    });
    $('#afYazdirBtn')?.addEventListener('click', () => window.print());
    $('#afAiStratejiBtn')?.addEventListener('click', aiStratejiCalistir);

    // Bütçe girişi
    ['afButceTutar', 'afButceBirim'].forEach((id) => {
      $(`#${id}`)?.addEventListener('input', () => {
        if (durum.rapor?.strateji?.kanalPlani) kanalTabloCiz(durum.rapor.strateji.kanalPlani);
      });
    });

    // Simülatör
    ['afSimCr', 'afSimTrSepet', 'afSimUsSepet', 'afSimCarpan'].forEach((id) => {
      $(`#${id}`)?.addEventListener('input', simulatorGuncelle);
    });

    // UTM oluşturucu
    const UTM_SABLONLAR = {
      fb_tr: { sayfa: '/borsa', source: 'facebook', medium: 'group_post', campaign: 'tr-gunluk-borsa' },
      fb_poly: { sayfa: '/en', source: 'facebook', medium: 'group_post', campaign: 'polymaker-erdalkeskin-15' },
      reddit_en: { sayfa: '/en/cost-calculator', source: 'reddit', medium: 'community', campaign: 'r3dprinting-stl-calc' },
      reels: { sayfa: '/maliyet.html', source: 'reels', medium: 'short_video', campaign: 'baski-maliyet-kanca' },
      telegram: { sayfa: '/borsa', source: 'telegram', medium: 'channel', campaign: 'dip-fiyat-radari' },
    };
    $$('[data-utm-sablon]').forEach((b) => {
      b.addEventListener('click', () => {
        const s = UTM_SABLONLAR[b.dataset.utmSablon];
        if (!s) return;
        $('#afUtmSayfa').value = s.sayfa;
        $('#afUtmSource').value = s.source;
        $('#afUtmMedium').value = s.medium;
        $('#afUtmCampaign').value = s.campaign;
        utmGuncelle();
      });
    });
    ['afUtmSayfa', 'afUtmSource', 'afUtmMedium', 'afUtmCampaign'].forEach((id) => {
      $(`#${id}`)?.addEventListener('input', utmGuncelle);
      $(`#${id}`)?.addEventListener('change', utmGuncelle);
    });
    $('#afUtmKopyalaBtn')?.addEventListener('click', () => {
      panoyaKopyala($('#afUtmCikti').textContent, '✅ UTM reklam linki kopyalandı.');
    });

    // Delegasyon: Z-XXXXXX modal, mağaza filtreleme, sekme geçişi, kopyalama
    document.addEventListener('click', (e) => {
      const vidBtn = e.target.closest?.('[data-vid]');
      if (vidBtn) {
        ziyaretciModalAc(vidBtn.dataset.vid, vidBtn.dataset.gun);
        return;
      }
      const magBtn = e.target.closest?.('[data-filtre-site]');
      if (magBtn) {
        const sid = magBtn.dataset.filtreSite;
        durum.site = durum.site === sid ? 'tumu' : sid;
        raporuYukle();
        return;
      }
      const gitBtn = e.target.closest?.('[data-af-git]');
      if (gitBtn) {
        sekmeSec(gitBtn.dataset.afGit);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      const kopBtn = e.target.closest?.('[data-kopyala]');
      if (kopBtn) {
        panoyaKopyala(kopBtn.dataset.kopyala, '✅ Panoya kopyalandı.');
        return;
      }
      if (e.target.closest?.('[data-modal-kapat]')) {
        modalKapat();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !$('#afZiyaretciModal').hidden) modalKapat();
    });

    // Tema değişince grafikleri yeniden renklendir
    $('#temaDegistir')?.addEventListener('click', () => {
      setTimeout(() => { if (durum.rapor) grafikleriCiz(durum.rapor); }, 30);
    });

    utmGuncelle();
    oturumKontrol();
  });
})();
