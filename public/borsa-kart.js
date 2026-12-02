(() => {
  'use strict';

  const TEMA_PALETLERI = {
    krem: {
      zemin: '#F6F2EA',
      kart: '#ECE6DA',
      ustSerit: '#DC2626',
      baslik1: '#14161A',
      baslik2: '#DC2626',
      altMetin: '#4B5563',
      cubukZemin: '#DDD6C9',
      cubukIlk: '#DC2626',
      cubukDiger: '#1F2937',
      degerIlk: '#DC2626',
      degerDiger: '#14161A',
      cizgi: '#E2DDD3',
      altBant: '#14161A',
      altBantYazi: '#FFFFFF',
    },
    koyu: {
      zemin: '#0F172A',
      kart: '#1E293B',
      ustSerit: '#10B981',
      baslik1: '#F8FAFC',
      baslik2: '#34D399',
      altMetin: '#94A3B8',
      cubukZemin: '#1E293B',
      cubukIlk: '#10B981',
      cubukDiger: '#38BDF8',
      degerIlk: '#34D399',
      degerDiger: '#F1F5F9',
      cizgi: '#334155',
      altBant: '#020617',
      altBantYazi: '#F8FAFC',
    },
    kobalt: {
      zemin: '#F8FAFC',
      kart: '#EFF6FF',
      ustSerit: '#1E40AF',
      baslik1: '#0F172A',
      baslik2: '#1E40AF',
      altMetin: '#475569',
      cubukZemin: '#DCE5F2',
      cubukIlk: '#1E40AF',
      cubukDiger: '#0F172A',
      degerIlk: '#1E40AF',
      degerDiger: '#0F172A',
      cizgi: '#CBD5E1',
      altBant: '#0F172A',
      altBantYazi: '#FFFFFF',
    },
  };

  const PAZAR_AYARLARI = {
    tr: { market: 'tr', locale: 'tr-TR', currency: 'TRY', varsayilanUrl: 'baskihesap.tech/borsa', tamUrl: 'https://baskihesap.tech/borsa' },
    us: { market: 'us', locale: 'en-US', currency: 'USD', varsayilanUrl: 'baskihesap.tech/en', tamUrl: 'https://baskihesap.tech/en' },
    fr: { market: 'fr', locale: 'fr-FR', currency: 'EUR', varsayilanUrl: 'baskihesap.tech/fr', tamUrl: 'https://baskihesap.tech/fr' },
    eu: { market: 'eu', locale: 'de-DE', currency: 'EUR', varsayilanUrl: 'baskihesap.tech/en', tamUrl: 'https://baskihesap.tech/en' },
  };

  let aktifSablon = 'en_ucuz_filament';
  let vitrinVeri = { ok: false, urunler: [], toplam: 0, guncelleme: null };
  let mevcutAdaylar = [];
  let seciliAnahtarlar = new Set();

  const el = (id) => document.getElementById(id);

  function paraBicimle(tutar, pazarKod = el('bkPazar').value) {
    const p = PAZAR_AYARLARI[pazarKod] || PAZAR_AYARLARI.tr;
    const n = Number(tutar);
    if (!Number.isFinite(n)) return '—';
    try {
      return new Intl.NumberFormat(p.locale, {
        style: 'currency',
        currency: vitrinVeri.paraBirimi || p.currency,
        maximumFractionDigits: n >= 1000 ? 0 : 2,
      }).format(n);
    } catch {
      return `${n.toFixed(0)} ${p.currency}`;
    }
  }

  function bugunTarihi(pazarKod) {
    const p = PAZAR_AYARLARI[pazarKod] || PAZAR_AYARLARI.tr;
    return new Date().toLocaleDateString(p.locale, { day: '2-digit', month: 'long', year: 'numeric' });
  }

  function urunAnahtari(u, idx) {
    return String(u.id || u.url || u.ad || idx);
  }

  function dussusYuzde(u) {
    const deg = Number(u.degisim);
    if (Number.isFinite(deg) && deg < 0) return Math.abs(deg);
    const ind = Number(u.indirimYuzde);
    return Number.isFinite(ind) && ind > 0 ? ind : 0;
  }

  function adaylariHazirla(sablon, urunler) {
    const stoklu = (urunler || []).filter((u) => u && Number(u.fiyat) > 0 && u.stokta !== false);
    if (sablon === 'en_ucuz_filament') {
      return stoklu
        .filter((u) => u.kategori === 'filament')
        .sort((a, b) => Number(a.fiyat) - Number(b.fiyat));
    }
    if (sablon === 'yazici_borsasi') {
      return stoklu
        .filter((u) => u.kategori === 'yazici')
        .sort((a, b) => (dussusYuzde(b) - dussusYuzde(a)) || (Number(a.fiyat) - Number(b.fiyat)));
    }
    if (sablon === 'fark_radari') {
      return stoklu
        .filter((u) => Number(u.tasarruf) > 0 || Number(u.indirimYuzde) > 0)
        .sort((a, b) => (Number(b.indirimYuzde || 0) - Number(a.indirimYuzde || 0)) || (Number(b.tasarruf || 0) - Number(a.tasarruf || 0)));
    }
    if (sablon === 'maliyet_borsa') {
      return stoklu
        .filter((u) => u.kategori === 'filament')
        .sort((a, b) => Number(a.fiyat) - Number(b.fiyat));
    }
    return [...stoklu].sort((a, b) => {
      const skorA = dussusYuzde(a) + (a.dip ? 15 : 0) + (a.gercekFirsat ? 25 : 0);
      const skorB = dussusYuzde(b) + (b.dip ? 15 : 0) + (b.gercekFirsat ? 25 : 0);
      return skorB - skorA || Number(a.fiyat) - Number(b.fiyat);
    });
  }

  function sablonVarsayilanMetinleri(sablon, adaylar) {
    const pazarKod = el('bkPazar').value;
    const tarih = bugunTarihi(pazarKod);
    const toplam = vitrinVeri.toplam || adaylar.length || 0;
    const ilk = adaylar[0];

    if (pazarKod !== 'tr') {
      const enBasliklar = {
        en_ucuz_filament: ['CHEAPEST 1 KG FILAMENTS', 'IN STOCK TODAY'],
        dip_fiyatlar: ['LIVE FILAMENT &', '3D PRINTER BOARD'],
        yazici_borsasi: ['3D PRINTER MARKET', 'LOWEST LIVE OFFERS'],
        fark_radari: ['SAME SPOOL, DIFFERENT STORE', 'LIVE PRICE SPREAD'],
        maliyet_borsa: ['WHERE DOES A 50 g PLA', 'PRINT COST ACTUALLY GO?'],
      }[sablon] || ['LIVE 3D PRINTING', 'PRICE BOARD'];
      return {
        b1: enBasliklar[0],
        b2: enBasliklar[1],
        alt: `${tarih} · ${toplam} live tracked offers · Real stock & shipping`,
        vurgu: ilk
          ? `Cheapest today: ${ilk.ad} — ${paraBicimle(ilk.fiyat, pazarKod)} (${ilk.site})`
          : 'Live market tracking updated every hour — free, no sign-up',
      };
    }

    if (sablon === 'en_ucuz_filament') {
      return {
        b1: 'BUGÜN EN UCUZ',
        b2: '1 KG FİLAMENTLER',
        alt: `${tarih} · Canlı Filament & 3D Yazıcı Borsası (${toplam} kayıt)`,
        vurgu: ilk
          ? `Bugünün en uygun 1 kg makarası: ${paraBicimle(ilk.fiyat)} (${ilk.site})`
          : 'Etiket değil, stokta olan gerçek fiyatlarla günlük karşılaştırma',
      };
    }
    if (sablon === 'yazici_borsasi') {
      return {
        b1: '3D YAZICI BORSASI',
        b2: 'BUGÜNÜN DİP FİYATLARI',
        alt: `${tarih} · Stokta olan mağazalardan anlık fiyat taraması`,
        vurgu: ilk
          ? `Öne çıkan yazıcı: ${ilk.ad} — ${paraBicimle(ilk.fiyat)} (${ilk.site})`
          : 'Almadan önce canlı borsadan stoklu en ucuz mağazayı kontrol et',
      };
    }
    if (sablon === 'fark_radari') {
      return {
        b1: 'AYNI ÜRÜNE FAZLA ÖDEME',
        b2: 'MAĞAZA FARKI RADARI',
        alt: `${tarih} · Stoktaki mağazalar arası gerçek fiyat makası`,
        vurgu: ilk && Number(ilk.tasarruf) > 0
          ? `${ilk.ad}: Doğru mağazada ${paraBicimle(ilk.tasarruf)} daha ucuza geliyor`
          : 'Sahte indirim değil — mağazalar arası net fiyat farkı',
      };
    }
    if (sablon === 'maliyet_borsa') {
      return {
        b1: '50 g PLA PARÇANIN',
        b2: 'MALİYETİ NEREYE GİDİYOR?',
        alt: ilk
          ? `Örnek: 50 g · 3 sa 6 dk · 120 W · %10 fire · Bugünün en ucuz PLA'sı ${paraBicimle(ilk.fiyat)}/kg`
          : 'Örnek: PLA · 50 g · 3 sa 6 dk · 120 W yazıcı · %10 fire',
        vurgu: ilk
          ? `Elektrik değil; malzeme (%50+) ve süre belirler · En ucuz PLA: ${paraBicimle(ilk.fiyat)} (${ilk.site})`
          : 'Elektrik değil; filament gramajı ve baskı süresi maliyeti belirler',
      };
    }
    return {
      b1: 'CANLI FİLAMENT &',
      b2: '3D YAZICI BORSASI',
      alt: `${tarih} · Otonom radarın bugün yakaladığı stoklu dip fiyatlar`,
      vurgu: ilk
        ? `Günün öne çıkanı: ${ilk.ad} — ${paraBicimle(ilk.fiyat)} (${ilk.site})`
        : 'Stoklu ve kargo dahil gerçek dip fiyatları her gün buradan takip et',
    };
  }

  function maliyetSatirlariOlustur(enUcuzPlaFiyat) {
    const kgFiyat = Number(enUcuzPlaFiyat) > 100 ? Number(enUcuzPlaFiyat) : 575;
    const malzeme = (kgFiyat / 1000) * 50; // 50 g PLA
    const amortisman = 12.4; // ~4 TL/sa * 3.1 saat
    const fire = (malzeme + amortisman) * 0.1;
    const elektrik = 0.12 * 3.1 * 2.6; // 120W * 3.1 saat * ~2.6 TL/kWh
    const toplam = malzeme + amortisman + fire + elektrik;
    const yuzde = (x) => Math.round((x / toplam) * 1000) / 10;
    return [
      { baslik: 'Malzeme (50 g PLA)', alt: `Canlı borsadaki en ucuz 1 kg referans: ${paraBicimle(kgFiyat)}`, sag: `%${yuzde(malzeme)} · ${paraBicimle(malzeme)}`, oran: malzeme / toplam, vurgu: true },
      { baslik: 'Amortisman + bakım', alt: '3 sa 6 dk yazıcı yıpranması & nozül/tabla payı', sag: `%${yuzde(amortisman)} · ${paraBicimle(amortisman)}`, oran: amortisman / toplam, vurgu: false },
      { baslik: 'Fire payı (%10)', alt: 'Baskı hatası, destek & purge toleransı', sag: `%${yuzde(fire)} · ${paraBicimle(fire)}`, oran: fire / toplam, vurgu: false },
      { baslik: 'Elektrik tüketimi', alt: '120 W ortalama çekim × 3,1 saat', sag: `%${yuzde(elektrik)} · ${paraBicimle(elektrik)}`, oran: elektrik / toplam, vurgu: false },
    ];
  }

  function kartSatirlariniOlustur() {
    const pazarKod = el('bkPazar').value;
    if (aktifSablon === 'maliyet_borsa') {
      const enUcuz = mevcutAdaylar[0];
      return maliyetSatirlariOlustur(enUcuz?.fiyat);
    }

    const secilenler = mevcutAdaylar.filter((u, i) => seciliAnahtarlar.has(urunAnahtari(u, i))).slice(0, 5);
    if (!secilenler.length) return [];

    if (aktifSablon === 'en_ucuz_filament' || aktifSablon === 'yazici_borsasi') {
      const minF = Math.min(...secilenler.map((u) => Number(u.fiyat)));
      const maxF = Math.max(...secilenler.map((u) => Number(u.fiyat)));
      return secilenler.map((u, idx) => {
        const fiyat = Number(u.fiyat);
        const dus = dussusYuzde(u);
        const oran = maxF === minF
          ? 0.92 - idx * 0.1
          : Math.max(0.28, 1 - ((fiyat - minF) / (maxF - minF)) * 0.65);
        const kargoBilgi = u.kargo && u.kargo !== 'Kargo bilinmiyor' ? ` · ${u.kargo}` : '';
        const ekBilgi = dus > 0 ? ` · %${Math.round(dus)} düşüş` : '';
        return {
          baslik: u.ad,
          alt: `${u.site}${kargoBilgi}${ekBilgi}`,
          sag: paraBicimle(fiyat, pazarKod),
          oran,
          vurgu: idx === 0 || !!u.dip,
        };
      });
    }

    const maxDeger = Math.max(10, ...secilenler.map((u) => dussusYuzde(u)));
    return secilenler.map((u, idx) => {
      const dus = dussusYuzde(u);
      const tasarruf = Number(u.tasarruf);
      const sag = aktifSablon === 'fark_radari' && tasarruf > 0
        ? `-${paraBicimle(tasarruf, pazarKod)} (%${Math.round(dus)})`
        : `${paraBicimle(u.fiyat, pazarKod)}${dus > 0 ? ` · %${Math.round(dus)}↓` : ''}`;
      return {
        baslik: u.ad,
        alt: `${u.site}${u.kargo && u.kargo !== 'Kargo bilinmiyor' ? ' · ' + u.kargo : ''}`,
        sag,
        oran: dus > 0 ? Math.max(0.22, Math.min(1, dus / maxDeger)) : Math.max(0.3, 0.85 - idx * 0.12),
        vurgu: idx === 0 || dus >= 25,
      };
    });
  }

  function yuvarlakDikdortgen(ctx, x, y, w, h, r) {
    const yaricap = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + yaricap, y);
    ctx.lineTo(x + w - yaricap, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + yaricap);
    ctx.lineTo(x + w, y + h - yaricap);
    ctx.quadraticCurveTo(x + w, y + h, x + w - yaricap, y + h);
    ctx.lineTo(x + yaricap, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - yaricap);
    ctx.lineTo(x, y + yaricap);
    ctx.quadraticCurveTo(x, y, x + yaricap, y);
    ctx.closePath();
  }

  function sigdirMetin(ctx, metin, maxGenislik) {
    const s = String(metin || '').trim();
    if (ctx.measureText(s).width <= maxGenislik) return s;
    let kes = s;
    while (kes.length > 6 && ctx.measureText(kes + '…').width > maxGenislik) {
      kes = kes.slice(0, -1);
    }
    return kes.trimEnd() + '…';
  }

  function kartCiz() {
    const canvas = el('bkCanvas');
    const [W, H] = String(el('bkBoyut').value || '1080x1350').split('x').map(Number);
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    const p = TEMA_PALETLERI[el('bkTema').value] || TEMA_PALETLERI.krem;
    const satirlar = kartSatirlariniOlustur();
    const padX = 76;
    const icerikW = W - padX * 2;

    // Arka plan
    ctx.fillStyle = p.zemin;
    ctx.fillRect(0, 0, W, H);

    // Üst vurgu şeridi
    ctx.fillStyle = p.ustSerit;
    ctx.fillRect(0, 0, W, 18);

    // Üst sağ canlı rozet
    ctx.textBaseline = 'middle';
    ctx.font = '700 22px Inter, system-ui, sans-serif';
    ctx.fillStyle = p.altMetin;
    ctx.textAlign = 'left';
    ctx.fillText('BASKI HESAP · CANLI BORSA', padX, 66);

    // Başlık 1 + Başlık 2
    const baslik1 = el('bkBaslik1').value || 'CANLI FİLAMENT &';
    const baslik2 = el('bkBaslik2').value || '3D YAZICI BORSASI';
    const altBaslik = el('bkAltBaslik').value || '';
    const altVurgu = el('bkAltVurgu').value || '';
    const altUrl = el('bkAltUrl').value || 'baskihesap.tech/borsa';

    ctx.textAlign = 'center';
    ctx.font = `900 ${H > 1100 ? 64 : 56}px Inter, system-ui, sans-serif`;
    ctx.fillStyle = p.baslik1;
    ctx.fillText(sigdirMetin(ctx, baslik1, icerikW), W / 2, H > 1100 ? 156 : 138);

    ctx.font = `900 ${H > 1100 ? 64 : 56}px Inter, system-ui, sans-serif`;
    ctx.fillStyle = p.baslik2;
    ctx.fillText(sigdirMetin(ctx, baslik2, icerikW), W / 2, H > 1100 ? 232 : 204);

    ctx.font = '600 24px Inter, system-ui, sans-serif';
    ctx.fillStyle = p.altMetin;
    ctx.fillText(sigdirMetin(ctx, altBaslik, icerikW), W / 2, H > 1100 ? 298 : 262);

    // Ayırıcı çizgi
    const baslangicY = H > 1100 ? 344 : 298;
    ctx.fillStyle = p.cizgi;
    ctx.fillRect(padX, baslangicY, icerikW, 2);

    // Satırlar
    const altBantH = 88;
    const altAlanY = H - altBantH - (H > 1100 ? 124 : 104);
    const listeAlanH = altAlanY - (baslangicY + 34);
    const adet = Math.max(1, satirlar.length);
    const satirAralik = Math.min(H > 1100 ? 154 : 122, listeAlanH / adet);

    satirlar.forEach((s, idx) => {
      const y = baslangicY + 42 + idx * satirAralik;
      ctx.textBaseline = 'alphabetic';

      // Sağ metrik (fiyat / % düşüş)
      ctx.textAlign = 'right';
      ctx.font = `900 ${H > 1100 ? 38 : 34}px Inter, system-ui, sans-serif`;
      ctx.fillStyle = s.vurgu ? p.degerIlk : p.degerDiger;
      const sagW = Math.min(340, ctx.measureText(s.sag).width + 18);
      ctx.fillText(s.sag, W - padX, y + 34);

      // Sol ürün adı
      ctx.textAlign = 'left';
      ctx.font = `800 ${H > 1100 ? 32 : 28}px Inter, system-ui, sans-serif`;
      ctx.fillStyle = p.baslik1;
      ctx.fillText(sigdirMetin(ctx, s.baslik, icerikW - sagW), padX, y + 32);

      // Alt küçük mağaza/detay satırı
      ctx.font = '500 21px Inter, system-ui, sans-serif';
      ctx.fillStyle = p.altMetin;
      ctx.fillText(sigdirMetin(ctx, s.alt, icerikW), padX, y + 66);

      // Yatay oran çubuğu
      const barY = y + 84;
      const barH = H > 1100 ? 22 : 18;
      ctx.fillStyle = p.cubukZemin;
      yuvarlakDikdortgen(ctx, padX, barY, icerikW, barH, barH / 2);
      ctx.fill();

      const dolulukW = Math.max(barH * 2, Math.round(icerikW * Math.max(0.08, Math.min(1, s.oran))));
      ctx.fillStyle = s.vurgu ? p.cubukIlk : p.cubukDiger;
      yuvarlakDikdortgen(ctx, padX, barY, dolulukW, barH, barH / 2);
      ctx.fill();
    });

    // Alt vurgu cümlesi
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 ${H > 1100 ? 30 : 27}px Inter, system-ui, sans-serif`;
    ctx.fillStyle = p.baslik1;
    ctx.fillText(sigdirMetin(ctx, altVurgu, icerikW), W / 2, H - altBantH - 68);

    ctx.font = '600 22px Inter, system-ui, sans-serif';
    ctx.fillStyle = p.altMetin;
    ctx.fillText('Stoklu gerçek fiyatlar her gün güncellenir · Ücretsiz karşılaştır', W / 2, H - altBantH - 28);

    // Koyu alt adres bandı
    ctx.fillStyle = p.altBant;
    ctx.fillRect(0, H - altBantH, W, altBantH);
    ctx.font = '900 34px Inter, system-ui, sans-serif';
    ctx.fillStyle = p.altBantYazi;
    ctx.fillText(altUrl, W / 2, H - altBantH / 2 + 2);

    metinleriGuncelle(satirlar);
  }

  function metinleriGuncelle(satirlar) {
    const pazarKod = el('bkPazar').value;
    const p = PAZAR_AYARLARI[pazarKod] || PAZAR_AYARLARI.tr;
    const tamUrl = p.tamUrl;
    const toplam = vitrinVeri.toplam || mevcutAdaylar.length || 0;

    if (pazarKod !== 'tr') {
      const liste = satirlar.map((s) => `• ${s.baslik}: ${s.sag}`).join('\n');
      el('bkMetinGrup').value =
        `📊 Today's Live Filament & 3D Printer Price Check:\n\n${liste}\n\nAll prices are live in-stock checks across ${toplam} tracked listings.\n👉 Full live board & store links in the first comment!`;
      el('bkMetinYorum').value = `🔗 Live stock & price board (no sign-up): ${tamUrl}`;
      el('bkMetinDirekt').value =
        `📊 Live Filament & 3D Printer Board (${bugunTarihi(pazarKod)})\n\n${liste}\n\n👉 Track live drops & compare stores: ${tamUrl}`;
      return;
    }

    const satirMetin = satirlar
      .map((s) => `• ${s.baslik} → ${s.sag}${s.alt ? ` (${s.alt.split(' · ')[0]})` : ''}`)
      .join('\n');

    let kanca = '📊 Bugün Canlı Filament & 3D Yazıcı Borsası güncellendi 👇';
    if (aktifSablon === 'maliyet_borsa') {
      kanca = 'Bir parçanın maliyetini hesaplarken elektrik faturasından korkmaya gerek yok; asıl kalem filament gramajı ve yazıcı süresi 👇';
    } else if (aktifSablon === 'en_ucuz_filament') {
      kanca = '🧵 Aynı 1 kg makaraya mağazasına göre yüzlerce TL fazla ödemeyin — bugünün stoklu en ucuz filamentleri:';
    } else if (aktifSablon === 'yazici_borsasi') {
      kanca = '🖨️ 3D yazıcı alacaklar için bugünün stoklu canlı mağaza fiyatları (kargo & sahte indirim elenmiş):';
    } else if (aktifSablon === 'fark_radari') {
      kanca = '🔍 Aynı ürün, aynı gün — sadece doğru mağazayı seçerek ne kadar fark ediyor?';
    }

    el('bkMetinGrup').value =
      `${kanca}\n\n${satirMetin}\n\n`
      + `Toplam ${toplam} takip edilen ürün arasında stoklu ve kargo dahil canlı verilerden çekildi.\n`
      + `Sürekli güncel borsa tablosu ve mağaza linklerini ilk yoruma bıraktım 👇`;

    el('bkMetinYorum').value =
      `Canlı Filament & 3D Yazıcı Borsası (ücretsiz, üyelik yok): ${tamUrl}`;

    el('bkMetinDirekt').value =
      `${kanca}\n\n${satirMetin}\n\n`
      + `👉 Tüm canlı fiyatları gör ve kıyasla: ${tamUrl}`;
  }

  function satirSeciciCiz() {
    const kap = el('bkSatirSecici');
    const sayac = el('bkSatirSayac');
    if (aktifSablon === 'maliyet_borsa') {
      kap.innerHTML = '<p class="alt-not" style="margin:0">Bu şablon günün en ucuz canlı PLA fiyatını otomatik alıp 50 g baskı maliyet dağılımını hesaplar.</p>';
      sayac.textContent = '';
      return;
    }
    const liste = mevcutAdaylar.slice(0, 14);
    if (!liste.length) {
      kap.innerHTML = '<p class="alt-not" style="margin:0">Bu kategori için canlı borsa verisi bulunamadı.</p>';
      sayac.textContent = '(0 seçili)';
      return;
    }
    const pazarKod = el('bkPazar').value;
    sayac.textContent = `(${seciliAnahtarlar.size}/5 seçili)`;
    kap.innerHTML = '';
    liste.forEach((u, idx) => {
      const k = urunAnahtari(u, idx);
      const etiket = document.createElement('label');
      etiket.className = 'bk-satir-oge';

      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = seciliAnahtarlar.has(k);
      cb.addEventListener('change', () => {
        if (cb.checked) {
          if (seciliAnahtarlar.size >= 5) {
            const ilk = seciliAnahtarlar.values().next().value;
            seciliAnahtarlar.delete(ilk);
          }
          seciliAnahtarlar.add(k);
        } else {
          seciliAnahtarlar.delete(k);
        }
        satirSeciciCiz();
        kartCiz();
      });

      const ad = document.createElement('span');
      ad.className = 'bk-satir-ad';
      ad.textContent = `${u.ad} (${u.site})`;

      const deg = document.createElement('span');
      deg.className = 'bk-satir-deger';
      const dus = dussusYuzde(u);
      deg.textContent = dus > 0 ? `${paraBicimle(u.fiyat, pazarKod)} · %${Math.round(dus)}` : paraBicimle(u.fiyat, pazarKod);

      etiket.append(cb, ad, deg);
      kap.appendChild(etiket);
    });
  }

  function sablonaGec(sablon, { metniDoldur = true } = {}) {
    aktifSablon = sablon;
    document.querySelectorAll('#bkSablonListesi .bk-sablon-btn').forEach((b) => {
      b.classList.toggle('aktif', b.dataset.sablon === sablon);
    });
    mevcutAdaylar = adaylariHazirla(sablon, vitrinVeri.urunler || []);
    seciliAnahtarlar = new Set(mevcutAdaylar.slice(0, 5).map((u, i) => urunAnahtari(u, i)));
    if (metniDoldur) {
      const m = sablonVarsayilanMetinleri(sablon, mevcutAdaylar);
      el('bkBaslik1').value = m.b1;
      el('bkBaslik2').value = m.b2;
      el('bkAltBaslik').value = m.alt;
      el('bkAltVurgu').value = m.vurgu;
    }
    satirSeciciCiz();
    kartCiz();
  }

  async function veriyiYukle() {
    const pazarKod = el('bkPazar').value;
    const p = PAZAR_AYARLARI[pazarKod] || PAZAR_AYARLARI.tr;
    el('bkAltUrl').value = p.varsayilanUrl;
    el('bkDurum').textContent = 'Canlı borsa verisi çekiliyor…';
    try {
      const res = await fetch(`/api/vitrin?limit=48&market=${encodeURIComponent(p.market)}`);
      const veri = await res.json();
      if (!res.ok || !veri.ok) throw new Error(veri.hata || `HTTP ${res.status}`);
      vitrinVeri = veri;
      const tarih = veri.guncelleme ? new Date(veri.guncelleme).toLocaleString('tr-TR') : 'şimdi';
      el('bkDurum').textContent = `✅ Canlı veri yüklendi: ${(veri.urunler || []).length} ürün · Son güncelleme: ${tarih}`;
      sablonaGec(aktifSablon, { metniDoldur: true });
    } catch (e) {
      el('bkDurum').textContent = `⚠️ Canlı veri alınamadı: ${e.message || e}`;
      sablonaGec(aktifSablon, { metniDoldur: true });
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('#bkSablonListesi .bk-sablon-btn').forEach((btn) => {
      btn.addEventListener('click', () => sablonaGec(btn.dataset.sablon, { metniDoldur: true }));
    });

    ['bkBoyut', 'bkTema', 'bkBaslik1', 'bkBaslik2', 'bkAltBaslik', 'bkAltVurgu', 'bkAltUrl'].forEach((id) => {
      el(id)?.addEventListener('input', kartCiz);
      el(id)?.addEventListener('change', kartCiz);
    });

    el('bkPazar')?.addEventListener('change', veriyiYukle);
    el('bkVeriYenileBtn')?.addEventListener('click', veriyiYukle);

    el('bkIndirBtn')?.addEventListener('click', () => {
      const canvas = el('bkCanvas');
      const tarih = new Date().toISOString().slice(0, 10);
      canvas.toBlob((blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `baskihesap-${aktifSablon}-${tarih}.png`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
      }, 'image/png');
    });

    el('bkGorselKopyalaBtn')?.addEventListener('click', () => {
      const btn = el('bkGorselKopyalaBtn');
      const canvas = el('bkCanvas');
      if (!navigator.clipboard || typeof ClipboardItem !== 'function') {
        el('bkDurum').textContent = '⚠️ Tarayıcı pano görsel kopyalamayı desteklemiyor — "PNG İndir" butonunu kullanın.';
        return;
      }
      canvas.toBlob(async (blob) => {
        if (!blob) return;
        try {
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
          const eski = btn.textContent;
          btn.textContent = '✓ Kopyalandı!';
          setTimeout(() => { btn.textContent = eski; }, 2200);
        } catch {
          el('bkDurum').textContent = '⚠️ Panoya izin verilmedi — "PNG İndir" butonunu kullanın.';
        }
      }, 'image/png');
    });

    document.querySelectorAll('[data-kopyala]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const hedef = el(btn.dataset.kopyala);
        if (!hedef) return;
        try {
          await navigator.clipboard.writeText(hedef.value);
          const eski = btn.textContent;
          btn.textContent = '✓ Kopyalandı';
          setTimeout(() => { btn.textContent = eski; }, 1800);
        } catch {
          hedef.select();
        }
      });
    });

    veriyiYukle();
  });
})();
