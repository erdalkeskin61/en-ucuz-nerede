(() => {
  'use strict';

  const TEMA_PALETLERI = {
    terminal: {
      zemin: '#090E1A',
      izgara: 'rgba(148, 163, 184, 0.08)',
      kart: '#111A2E',
      kartBirinci: '#0E2229',
      kartKenar: '#1E293B',
      kartBirinciKenar: '#10B981',
      rozetBg: 'rgba(16, 185, 129, 0.14)',
      rozetYazi: '#34D399',
      baslik1: '#F8FAFC',
      baslik2: '#34D399',
      altMetin: '#94A3B8',
      kpiBg: '#0F172A',
      kpiKenar: '#1E293B',
      fiyatYazi: '#F8FAFC',
      fiyatBirinci: '#34D399',
      sparkCizgi: '#34D399',
      sparkAlt: 'rgba(52, 211, 153, 0.14)',
      deltaBg: 'rgba(16, 185, 129, 0.16)',
      deltaYazi: '#6EE7B7',
      deltaUyariBg: 'rgba(245, 158, 11, 0.16)',
      deltaUyariYazi: '#FCD34D',
      siraBg: '#1E293B',
      siraYazi: '#E2E8F0',
      siraBirinciBg: '#10B981',
      siraBirinciYazi: '#052E16',
      altBant: '#040812',
      altBantCizgi: '#10B981',
      altBantYazi: '#FFFFFF',
      altBantVurgu: '#34D399',
    },
    blueprint: {
      zemin: '#F4F7FC',
      izgara: 'rgba(30, 64, 175, 0.07)',
      kart: '#FFFFFF',
      kartBirinci: '#EFF6FF',
      kartKenar: '#CBD5E1',
      kartBirinciKenar: '#1E40AF',
      rozetBg: '#DBEAFE',
      rozetYazi: '#1E40AF',
      baslik1: '#0F172A',
      baslik2: '#1E40AF',
      altMetin: '#475569',
      kpiBg: '#FFFFFF',
      kpiKenar: '#CBD5E1',
      fiyatYazi: '#0F172A',
      fiyatBirinci: '#1E40AF',
      sparkCizgi: '#1E40AF',
      sparkAlt: 'rgba(30, 64, 175, 0.10)',
      deltaBg: '#DCFCE7',
      deltaYazi: '#166534',
      deltaUyariBg: '#FEF3C7',
      deltaUyariYazi: '#92400E',
      siraBg: '#E2E8F0',
      siraYazi: '#0F172A',
      siraBirinciBg: '#1E40AF',
      siraBirinciYazi: '#FFFFFF',
      altBant: '#0F172A',
      altBantCizgi: '#3B82F6',
      altBantYazi: '#FFFFFF',
      altBantVurgu: '#60A5FA',
    },
    fis: {
      zemin: '#F8FAFC',
      izgara: 'rgba(15, 23, 42, 0.05)',
      kart: '#FFFFFF',
      kartBirinci: '#ECFDF5',
      kartKenar: '#0F172A',
      kartBirinciKenar: '#059669',
      rozetBg: '#0F172A',
      rozetYazi: '#34D399',
      baslik1: '#090D16',
      baslik2: '#059669',
      altMetin: '#334155',
      kpiBg: '#FFFFFF',
      kpiKenar: '#0F172A',
      fiyatYazi: '#090D16',
      fiyatBirinci: '#047857',
      sparkCizgi: '#059669',
      sparkAlt: 'rgba(5, 150, 105, 0.12)',
      deltaBg: '#D1FAE5',
      deltaYazi: '#065F46',
      deltaUyariBg: '#FEE2E2',
      deltaUyariYazi: '#991B1B',
      siraBg: '#0F172A',
      siraYazi: '#FFFFFF',
      siraBirinciBg: '#059669',
      siraBirinciYazi: '#FFFFFF',
      altBant: '#090D16',
      altBantCizgi: '#10B981',
      altBantYazi: '#FFFFFF',
      altBantVurgu: '#34D399',
    },
  };

  const PAZAR_AYARLARI = {
    tr: { market: 'tr', dil: 'tr', locale: 'tr-TR', currency: 'TRY', varsayilanUrl: 'baskihesap.tech/borsa', tamUrl: 'https://baskihesap.tech/borsa', kampanyaYol: '/kampanyalar', magazaSayi: '86 MAĞAZA', varsayilanKg: 575, amortisman: 12.4, kwhBirim: 2.6 },
    us: { market: 'us', dil: 'en', locale: 'en-US', currency: 'USD', varsayilanUrl: 'baskihesap.tech/en/exchange', tamUrl: 'https://baskihesap.tech/en/exchange', kampanyaYol: '/en/campaigns', magazaSayi: '42+ STORES', varsayilanKg: 18, amortisman: 0.45, kwhBirim: 0.16 },
    fr: { market: 'fr', dil: 'fr', locale: 'fr-FR', currency: 'EUR', varsayilanUrl: 'baskihesap.tech/fr/bourse', tamUrl: 'https://baskihesap.tech/fr/bourse', kampanyaYol: '/fr/campagnes', magazaSayi: '23+ BOUTIQUES', varsayilanKg: 18, amortisman: 0.42, kwhBirim: 0.25 },
    eu: { market: 'eu', dil: 'en', locale: 'de-DE', currency: 'EUR', varsayilanUrl: 'baskihesap.tech/en/exchange', tamUrl: 'https://baskihesap.tech/en/exchange', kampanyaYol: '/en/campaigns', magazaSayi: '15+ EU STORES', varsayilanKg: 18, amortisman: 0.42, kwhBirim: 0.25 },
    jp: { market: 'jp', dil: 'ja', locale: 'ja-JP', currency: 'JPY', varsayilanUrl: 'baskihesap.tech/ja/exchange', tamUrl: 'https://baskihesap.tech/ja/exchange', kampanyaYol: '/ja/campaigns', magazaSayi: '12+ ストア', varsayilanKg: 2600, amortisman: 65, kwhBirim: 31 },
  };

  const DIZELER = {
    tr: {
      ustRozet: 'BASKI HESAP · CANLI BORSA',
      urunBirim: (n) => `${n} ÜRÜN`,
      kpi1: 'TARANAN MAĞAZA',
      kpi2: '#1 EN AVANTAJLI',
      kpi3: '2. EN UCUZ İLE FARK',
      kpi3Dusus: 'EN YÜKSEK GERÇEK DÜŞÜŞ',
      canliStok: 'CANLI STOK',
      stokluDip: 'STOKLU DİP',
      enDip: (d) => `EN DİP · -%${d}`,
      dusus: (d) => `-%${d} DÜŞÜŞ`,
      farkKisa: (d) => `2.YE GÖRE -%${d}`,
      fark: (para, d) => `-${para}${d ? ` (%${d})` : ' AVANTAJ'}`,
      pct: (d) => `-%${d}`,
      farkPct: (d) => `2. ile -%${d}`,
      ikinciEk: (site, fiyat) => ` · 2. ${site ? `${site} ` : ''}${fiyat}`,
      altSlogan: 'STOKLU · KARGO DAHİL · ÜCRETSİZ →',
      altSloganCanli: 'STOKLU · CANLI FİYAT · ÜCRETSİZ →',
      pay: (y) => `%${y} PAY`,
      kuponRozet: (kodu, y) => `İLK SİPARİŞ -%${y} · ${kodu}`,
      kuponKisa: (kodu, y) => `🎁 -%${y} · ${kodu}`,
      maliyet: {
        fBas: 'Filament (50 g PLA)', fAlt: (kg) => `Canlı borsadaki en ucuz 1 kg referans: ${kg}`,
        aBas: 'Amortisman & Bakım', aAlt: '3 sa 6 dk makine aşınması + nozül / tabla',
        wBas: 'Fire & Destek Payı (%10)', wAlt: 'Başarısız baskı + purge + destek toleransı',
        eBas: 'Elektrik Tüketimi', eAlt: '120 W ortalama çekim × 3,1 saat',
      },
    },
    en: {
      ustRozet: 'BASKI HESAP · LIVE BOARD',
      urunBirim: (n) => `${n} LISTINGS`,
      kpi1: 'STORES TRACKED',
      kpi2: '#1 BEST OFFER',
      kpi3: 'GAP VS #2 STORE',
      kpi3Dusus: 'TOP REAL DROP TODAY',
      canliStok: 'IN STOCK',
      stokluDip: 'LOWEST SEEN',
      enDip: (d) => `LOWEST · -${d}%`,
      dusus: (d) => `-${d}% DROP`,
      farkKisa: (d) => `-${d}% VS #2`,
      fark: (para, d) => `-${para}${d ? ` (${d}%)` : ' VS #2'}`,
      pct: (d) => `-${d}%`,
      farkPct: (d) => `-${d}% vs #2`,
      ikinciEk: (site, fiyat) => ` · #2 ${site ? `${site} ` : ''}${fiyat}`,
      altSlogan: 'IN STOCK · SHIPPING INCLUDED · FREE →',
      altSloganCanli: 'IN STOCK · LIVE PRICES · FREE →',
      pay: (y) => `${y}% SHARE`,
      kuponRozet: (kodu, y) => `1ST ORDER -${y}% · ${kodu}`,
      kuponKisa: (kodu, y) => `🎁 -${y}% · ${kodu}`,
      maliyet: {
        fBas: 'Filament (50 g PLA)', fAlt: (kg) => `Cheapest live 1 kg spool reference: ${kg}`,
        aBas: 'Depreciation & Wear', aAlt: '3h 6m printer wear + nozzle / bed allowance',
        wBas: 'Waste & Support (10%)', wAlt: 'Failed print + purge + support buffer',
        eBas: 'Electricity Usage', eAlt: '120 W average draw × 3.1 hours',
      },
    },
    fr: {
      ustRozet: 'BASKI HESAP · BOURSE EN DIRECT',
      urunBirim: (n) => `${n} OFFRES`,
      kpi1: 'BOUTIQUES SUIVIES',
      kpi2: '#1 MEILLEURE OFFRE',
      kpi3: 'ÉCART VS 2E PRIX',
      kpi3Dusus: 'PLUS FORTE BAISSE RÉELLE',
      canliStok: 'EN STOCK',
      stokluDip: 'PRIX PLANCHER',
      enDip: (d) => `PLANCHER · -${d} %`,
      dusus: (d) => `-${d} % BAISSE`,
      farkKisa: (d) => `-${d} % VS 2E`,
      fark: (para, d) => `-${para}${d ? ` (${d} %)` : ' VS 2E'}`,
      pct: (d) => `-${d} %`,
      farkPct: (d) => `-${d} % vs 2e`,
      ikinciEk: (site, fiyat) => ` · 2e ${site ? `${site} ` : ''}${fiyat}`,
      altSlogan: 'EN STOCK · LIVRAISON INCLUSE · GRATUIT →',
      altSloganCanli: 'EN STOCK · PRIX EN DIRECT · GRATUIT →',
      pay: (y) => `${y} % PART`,
      kuponRozet: (kodu, y) => `1RE COMMANDE -${y}% · ${kodu}`,
      kuponKisa: (kodu, y) => `🎁 -${y}% · ${kodu}`,
      maliyet: {
        fBas: 'Filament (50 g PLA)', fAlt: (kg) => `Bobine 1 kg la moins chère du jour : ${kg}`,
        aBas: 'Amortissement & Entretien', aAlt: 'Usure machine 3 h 06 + buse / plateau',
        wBas: 'Rebut & Supports (10 %)', wAlt: 'Marge ratés + purge + supports',
        eBas: 'Électricité', eAlt: '120 W en moyenne × 3,1 heures',
      },
    },
    ja: {
      ustRozet: 'BASKI HESAP · リアルタイム相場',
      urunBirim: (n) => `${n} 件`,
      kpi1: '対象ストア',
      kpi2: '#1 最安値',
      kpi3: '2番手ストアとの差',
      kpi3Dusus: '本日の実値下がり率',
      canliStok: '在庫あり',
      stokluDip: '最安値更新',
      enDip: (d) => `最安 · -${d}%`,
      dusus: (d) => `-${d}% 値下がり`,
      farkKisa: (d) => `2位比 -${d}%`,
      fark: (para, d) => `-${para}${d ? ` (${d}%)` : ''}`,
      pct: (d) => `-${d}%`,
      farkPct: (d) => `2位比 -${d}%`,
      ikinciEk: (site, fiyat) => ` · 2位 ${site ? `${site} ` : ''}${fiyat}`,
      altSlogan: '在庫あり · 送料込み · 無料比較 →',
      altSloganCanli: '在庫あり · リアルタイム相場 · 無料 →',
      pay: (y) => `${y}% 比率`,
      kuponRozet: (kodu, y) => `初回 -${y}% · ${kodu}`,
      kuponKisa: (kodu, y) => `🎁 -${y}% · ${kodu}`,
      maliyet: {
        fBas: 'フィラメント (50 g PLA)', fAlt: (kg) => `本日の最安 1kg スプール基準: ${kg}`,
        aBas: '減価償却・メンテナンス', aAlt: '3時間6分の稼働摩耗 + ノズル/ビルドプレート',
        wBas: '失敗・サポート予備 (10%)', wAlt: '失敗プリント + パージ + サポート分',
        eBas: '電気代', eAlt: '平均 120 W × 3.1 時間',
      },
    },
  };

  let aktifSablon = 'en_ucuz_filament';
  let vitrinVeri = { ok: false, urunler: [], toplam: 0, guncelleme: null };
  let kampanyaVeri = { ok: false, aktifIndex: -1, kampanyalar: [] };
  const gorselOnbellek = new Map();
  let mevcutAdaylar = [];
  let seciliAnahtarlar = new Set();
  let altVurguManuel = false;

  const el = (id) => document.getElementById(id);
  const pazarAyar = (pazarKod = el('bkPazar').value) => PAZAR_AYARLARI[pazarKod] || PAZAR_AYARLARI.tr;
  const dilKopya = (pazarKod = el('bkPazar').value) => DIZELER[pazarAyar(pazarKod).dil] || DIZELER.en;

  function kampanyaListesi() {
    return Array.isArray(kampanyaVeri?.kampanyalar) ? kampanyaVeri.kampanyalar : [];
  }

  function kampanyaSayfaUrlAl(pazarKod = el('bkPazar').value) {
    return `https://baskihesap.tech${pazarAyar(pazarKod).kampanyaYol || '/kampanyalar'}`;
  }

  function kampanyaAktifSecim() {
    const liste = kampanyaListesi();
    if (!liste.length) return null;
    const secim = el('bkKampanyaSec')?.value || 'aktif';
    if (secim && secim !== 'aktif') {
      const bulunan = liste.find((x) => x.id === secim);
      if (bulunan) return bulunan;
    }
    const idx = Number(kampanyaVeri?.aktifIndex);
    return (idx >= 0 && liste[idx]) ? liste[idx] : liste[0];
  }

  function kampanyaEnjekteEtkinMi() {
    if (!kampanyaListesi().length) return false;
    if (aktifSablon === 'marka_kampanya') return true;
    return Boolean(el('bkKampanyaUygula')?.checked);
  }

  function kampanyaHedefLinki(k, pazarKod = el('bkPazar').value) {
    const tip = el('bkKampanyaLinkTip')?.value || 'site';
    if (tip === 'direkt' && k?.url) return k.url;
    return kampanyaSayfaUrlAl(pazarKod);
  }

  function kampanyaVurguMetni(altMetin = '') {
    const m = String(altMetin || '');
    const es = m.match(/(?:Up to\s+)?\$[\d,]+(?:\s*(?:Off|AUD))?/i)
      || m.match(/\d+\s*(?:Days|Surprises|%|€)/i);
    if (es) return es[0].toUpperCase();
    if (/noël/i.test(m)) return 'OFFRE NOËL';
    if (/セール|クリスマス/i.test(m)) return '公式セール';
    return 'OFFICIAL DEAL';
  }

  function kampanyaGorselGetir(src) {
    if (!src) return null;
    const cached = gorselOnbellek.get(src);
    if (cached) return cached;
    const img = new Image();
    img.onload = () => {
      if (aktifSablon === 'marka_kampanya') kartCiz();
    };
    img.src = src;
    gorselOnbellek.set(src, img);
    return img;
  }

  function kampanyaArayuzuGuncelle() {
    const liste = kampanyaListesi();
    const varMi = liste.length > 0;
    const kutu = el('bkKampanyaKutu');
    const sablonBtn = el('bkSablonKampanyaBtn');
    if (kutu) kutu.hidden = !varMi;
    if (sablonBtn) sablonBtn.hidden = !varMi;

    const sel = el('bkKampanyaSec');
    if (sel) {
      const onceki = sel.value;
      sel.innerHTML = '';
      if (varMi) {
        const idx = Number(kampanyaVeri?.aktifIndex);
        const aktif = (idx >= 0 && liste[idx]) ? liste[idx] : liste[0];
        const optAuto = document.createElement('option');
        optAuto.value = 'aktif';
        optAuto.textContent = `🔄 Aktif Slot: ${aktif.marka} (${aktif.bolge})`;
        sel.appendChild(optAuto);

        liste.forEach((k) => {
          const opt = document.createElement('option');
          opt.value = k.id;
          opt.textContent = `${k.marka} — ${k.alt.slice(0, 40)}`;
          sel.appendChild(opt);
        });
        if (onceki && [...sel.options].some((o) => o.value === onceki)) sel.value = onceki;
      }
    }

    if (!varMi && aktifSablon === 'marka_kampanya') {
      aktifSablon = 'en_ucuz_filament';
    }
  }

  function paraBicimle(tutar, pazarKod = el('bkPazar').value) {
    const p = pazarAyar(pazarKod);
    const n = Number(tutar);
    if (!Number.isFinite(n)) return '—';
    const cur = vitrinVeri.paraBirimi || p.currency;
    try {
      return new Intl.NumberFormat(p.locale, {
        style: 'currency',
        currency: cur,
        maximumFractionDigits: cur === 'JPY' || n >= 1000 ? 0 : 2,
      }).format(n);
    } catch {
      return `${n.toFixed(0)} ${cur}`;
    }
  }

  function bugunTarihi(pazarKod) {
    const p = pazarAyar(pazarKod);
    return new Date().toLocaleDateString(p.locale, { day: '2-digit', month: 'long', year: 'numeric' });
  }

  function urunAnahtari(u, idx) {
    return String(u.id || u.url || u.ad || idx);
  }

  function kisaAd(ad, limit = 30) {
    const s = String(ad || '').trim();
    return s.length <= limit ? s : s.slice(0, limit - 1).trimEnd() + '…';
  }

  /**
   * Gerçek tarihsel fiyat düşüşü (%): yalnızca temizlenmiş `seri` medyanına göre
   * en az %3 gerçek düşüş varsa döner. Tek günlük 70k/79k sıçramaları medyan ile
   * elenir ve TL cinsinden `degisim` ya da mağaza fiyat makası buraya karıştırılmaz.
   */
  function gercekDususYuzde(u) {
    const fiyat = Number(u?.fiyat);
    const hamSeri = Array.isArray(u?.seri)
      ? u.seri.map(Number).filter((x) => Number.isFinite(x) && x > 0)
      : [];
    if (!Number.isFinite(fiyat) || fiyat <= 0 || hamSeri.length < 3) return 0;

    let temiz = hamSeri;
    if (hamSeri.length >= 4) {
      const sirali = [...hamSeri].sort((a, b) => a - b);
      const med = sirali[Math.floor(sirali.length / 2)];
      const budanmis = hamSeri.filter((x) => x >= med * 0.45 && x <= med * 1.45);
      if (budanmis.length >= 3) temiz = budanmis;
    }

    const gecmis = temiz.length >= 4 ? temiz.slice(0, -1) : temiz;
    const gSirali = [...gecmis].sort((a, b) => a - b);
    const tarihiMedyan = gSirali[Math.floor(gSirali.length / 2)];
    if (!Number.isFinite(tarihiMedyan) || tarihiMedyan <= 0) return 0;
    if (fiyat >= tarihiMedyan * 0.97) return 0;

    const oran = Math.round(((tarihiMedyan - fiyat) / tarihiMedyan) * 100);
    return (oran >= 3 && oran <= 45) ? oran : 0;
  }

  /** En ucuz mağaza ile 2. en ucuz mağaza arasındaki gerçek fark (yüksek fiyattan şişirilmez). */
  function ikinciFarkTutari(u) {
    if (u?.ikinciFark != null) {
      const f = Number(u.ikinciFark);
      return Number.isFinite(f) && f > 0 ? f : 0;
    }
    const tasarruf = Number(u?.tasarruf);
    return Number.isFinite(tasarruf) && tasarruf > 0 ? tasarruf : 0;
  }

  /** En ucuz ile 2. en ucuz mağaza arasındaki gerçek fiyat makası (%). */
  function magazaFarkYuzde(u) {
    if (u?.ikinciFark != null) {
      const y = Number(u.ikinciFarkYuzde);
      if (Number.isFinite(y) && y >= 1 && y <= 45) return Math.round(y);
      const fiyat = Number(u?.fiyat);
      const ikinci = Number(u?.ikinciFiyat);
      if (Number.isFinite(ikinci) && ikinci > fiyat && fiyat > 0) {
        const g = Math.round(((ikinci - fiyat) / ikinci) * 100);
        return (g >= 1 && g <= 45) ? g : 0;
      }
      return 0;
    }
    const ind = Number(u?.indirimYuzde);
    if (Number.isFinite(ind) && ind >= 1 && ind <= 45) return Math.round(ind);
    const fiyat = Number(u?.fiyat);
    const tasarruf = Number(u?.tasarruf);
    if (Number.isFinite(tasarruf) && tasarruf > 0 && Number.isFinite(fiyat) && fiyat > 0) {
      const gercek = Math.round((tasarruf / (fiyat + tasarruf)) * 100);
      if (gercek >= 1 && gercek <= 45) return gercek;
    }
    return 0;
  }

  const FILAMENT_HARIC_RE = /\b(?:poşet|poset|saklama|kutu|bag|storage|vacuum|vakum|box|dryer|kurutucu|rack|raf|holder|tutucu|temizleyici|cleaner|sensör|sensor)\b/i;

  function gercekMakaraMi(u) {
    return u && u.kategori === 'filament' && !FILAMENT_HARIC_RE.test(String(u.ad || ''));
  }

  function kuponBilgisi(u) {
    if (!u) return null;
    const polymakerMi = u.siteId === 'polymaker_us' || /shop\.polymaker\.com|polymaker\.com/i.test(u.url || '');
    if (u.kupon && Number(u.kupon.yuzde) > 0) {
      return {
        kodu: String(u.kupon.kodu || 'ERDALKESKIN'),
        yuzde: Number(u.kupon.yuzde),
        host: polymakerMi ? 'shop.polymaker.com' : '',
      };
    }
    if (polymakerMi) {
      return { kodu: 'ERDALKESKIN', yuzde: 15, host: 'shop.polymaker.com' };
    }
    return null;
  }

  function kuponUygulaniyorMu() {
    const cb = el('bkKuponUygula');
    return cb ? Boolean(cb.checked) : true;
  }

  function etkinFiyat(u) {
    const baz = Number(u?.fiyat || 0);
    if (!(baz > 0)) return 0;
    const kupon = kuponUygulaniyorMu() ? kuponBilgisi(u) : null;
    if (!kupon || !(kupon.yuzde > 0 && kupon.yuzde < 100)) return baz;
    return Math.round(baz * (1 - kupon.yuzde / 100) * 100) / 100;
  }

  function firsatGucu(u) {
    const anaKatBonus = (u.kategori === 'yazici' || u.kategori === 'filament') ? 14 : 0;
    const kupon = kuponUygulaniyorMu() ? kuponBilgisi(u) : null;
    const kuponBonus = kupon ? kupon.yuzde * 2 : 0;
    const baz = gercekDususYuzde(u) * 3
      + (u.gercekFirsat ? 35 : 0)
      + (u.dip ? 24 : 0)
      + Math.min(20, magazaFarkYuzde(u) * 0.6)
      + (ikinciFarkTutari(u) > 0 ? 6 : 0)
      + kuponBonus;
    return baz > 0 ? baz + anaKatBonus : 0;
  }

  const KARGO_DAHIL_RE = /ücretsiz\s*kargo|kargo\s*bedava|kargo\s*dahil|free\s*shipping|livraison\s*gratuite|送料無料|\+[\d.,]+\s*(?:tl|₺|\$|€|¥)\s*kargo/i;
  const KARGO_BELIRSIZ_RE = /sepette|bilinmiyor|checkout|calcul[ée]e|会計時/i;

  function kargoDahilMi(u) {
    if (!u) return false;
    if (typeof u.kargoDahil === 'boolean') return u.kargoDahil;
    const s = String(u.kargo || '').trim();
    if (!s) return false;
    return KARGO_DAHIL_RE.test(s) && !KARGO_BELIRSIZ_RE.test(s);
  }

  function kargoluFiyatKarsilastir(a, b) {
    const ka = kargoDahilMi(a) ? 1 : 0;
    const kb = kargoDahilMi(b) ? 1 : 0;
    if (kb !== ka) return kb - ka;
    return etkinFiyat(a) - etkinFiyat(b);
  }

  function adaylariHazirla(sablon, urunler) {
    const stoklu = (urunler || []).filter((u) => u && Number(u.fiyat) > 0 && u.stokta !== false);
    const siralama = el('bkSatirSirala')?.value || 'sablon';
    let sonuc;
    if (sablon === 'en_ucuz_filament' || sablon === 'maliyet_borsa') {
      sonuc = stoklu.filter(gercekMakaraMi);
      if (siralama === 'firsat') {
        sonuc.sort((a, b) => (firsatGucu(b) - firsatGucu(a)) || kargoluFiyatKarsilastir(a, b));
      } else {
        sonuc.sort(kargoluFiyatKarsilastir);
      }
      return sonuc;
    }
    if (sablon === 'yazici_borsasi') {
      sonuc = stoklu.filter((u) => u.kategori === 'yazici');
      if (siralama === 'firsat') {
        sonuc.sort((a, b) => (firsatGucu(b) - firsatGucu(a)) || kargoluFiyatKarsilastir(a, b));
      } else {
        sonuc.sort(kargoluFiyatKarsilastir);
      }
      return sonuc;
    }
    if (sablon === 'fark_radari') {
      sonuc = stoklu.filter((u) => ikinciFarkTutari(u) > 0 && (magazaFarkYuzde(u) >= 1 || ikinciFarkTutari(u) >= 15));
      if (siralama === 'ucuz') {
        sonuc.sort(kargoluFiyatKarsilastir);
      } else {
        sonuc.sort((a, b) => (ikinciFarkTutari(b) - ikinciFarkTutari(a)) || (magazaFarkYuzde(b) - magazaFarkYuzde(a)));
      }
      return sonuc;
    }
    sonuc = [...stoklu];
    if (siralama === 'ucuz') {
      sonuc.sort(kargoluFiyatKarsilastir);
    } else {
      const firsatlilar = sonuc.filter((u) => firsatGucu(u) > 0);
      if (firsatlilar.length >= 5) sonuc = firsatlilar;
      sonuc.sort((a, b) => (firsatGucu(b) - firsatGucu(a)) || kargoluFiyatKarsilastir(a, b));
    }
    return sonuc;
  }

  function sablonVarsayilanMetinleri(sablon, adaylar) {
    const pazarKod = el('bkPazar').value;
    const p = pazarAyar(pazarKod);
    const tarih = bugunTarihi(pazarKod);
    const toplam = vitrinVeri.toplam || adaylar.length || 0;
    const ilk = adaylar[0];
    const ilkFiyat = ilk ? etkinFiyat(ilk) : 0;
    const ilkKupon = ilk && kuponUygulaniyorMu() ? kuponBilgisi(ilk) : null;
    const ilkSite = ilk ? (ilkKupon?.host || ilk.site) : '';
    const ilkEk = ilkKupon ? ` · ${ilkKupon.kodu} -${ilkKupon.yuzde}%` : '';
    const kamp = kampanyaAktifSecim();
    const kampEnjekte = sablon !== 'marka_kampanya' && kamp && Boolean(el('bkKampanyaUygula')?.checked);
    const kampBonusEk = kampEnjekte ? ` · 🎉 ${kisaAd(kamp.alt, 38)}` : '';

    if (sablon === 'marka_kampanya' && kamp) {
      const nKamp = kampanyaListesi().length;
      if (p.dil === 'en') {
        return {
          b1: 'OFFICIAL 3D BRAND PROMOS',
          b2: 'VERIFIED SEASONAL DEALS',
          alt: `${tarih} · ${nKamp} active regional brand offers · Verified official stores`,
          vurgu: `Featured: ${kamp.alt} → baskihesap.tech${p.kampanyaYol}`,
        };
      }
      if (p.dil === 'fr') {
        return {
          b1: 'PROMOS OFFICIELLES 3D',
          b2: 'OFFRES DE SAISON ACTIVES',
          alt: `${tarih} · ${nKamp} offres officielles vérifiées`,
          vurgu: `À la une : ${kamp.alt} → baskihesap.tech${p.kampanyaYol}`,
        };
      }
      if (p.dil === 'ja') {
        return {
          b1: '公式3Dプリンターセール',
          b2: 'メーカー開催中キャンペーン',
          alt: `${tarih} · 認証済み公式プロモ ${nKamp} 件`,
          vurgu: `注目: ${kamp.alt} → baskihesap.tech${p.kampanyaYol}`,
        };
      }
      return {
        b1: 'RESMÎ MARKA KAMPANYALARI',
        b2: 'GÜNCEL ÜLKE FIRSATLARI',
        alt: `${tarih} · ${nKamp} resmî marka fırsatı`,
        vurgu: `Öne çıkan: ${kamp.alt} → baskihesap.tech${p.kampanyaYol}`,
      };
    }

    if (p.dil === 'en') {
      const enBasliklar = {
        en_ucuz_filament: ['CHEAPEST 1 KG FILAMENTS', 'LIVE STOCK RADAR'],
        dip_fiyatlar: ['LIVE FILAMENT &', '3D PRINTER BOARD'],
        yazici_borsasi: ['3D PRINTER MARKET', 'VERIFIED LOWEST OFFERS'],
        fark_radari: ['SAME MODEL, DIFFERENT STORE', 'REAL PRICE SPREAD'],
        maliyet_borsa: ['50 g PLA PRINT COST', 'LIVE SPOOL BREAKDOWN'],
      }[sablon] || ['LIVE 3D PRINTING', 'PRICE BOARD'];
      return {
        b1: enBasliklar[0],
        b2: enBasliklar[1],
        alt: `${tarih} · ${toplam} live listings · Real stock & shipping included`,
        vurgu: ilk
          ? `#1 Today: ${kisaAd(ilk.ad, 24)} → ${paraBicimle(ilkFiyat, pazarKod)} (${ilkSite}${ilkEk})${kampBonusEk}`
          : `Live market tracking updated daily — free, no sign-up${kampBonusEk}`,
      };
    }

    if (p.dil === 'fr') {
      const frBasliklar = {
        en_ucuz_filament: ['FILAMENTS 1 KG MOINS CHERS', 'EN STOCK AUJOURD’HUI'],
        dip_fiyatlar: ['BOURSE FILAMENTS &', 'IMPRIMANTES 3D EN DIRECT'],
        yazici_borsasi: ['BOURSE IMPRIMANTES 3D', 'OFFRES EN STOCK VÉRIFIÉES'],
        fark_radari: ['MÊME PRODUIT, AUTRE BOUTIQUE', 'ÉCART DE PRIX RÉEL'],
        maliyet_borsa: ['COÛT D’UNE PIÈCE PLA 50 g', 'CALCUL SUR COURS DU JOUR'],
      }[sablon] || ['BOURSE IMPRESSION 3D', 'COURS EN DIRECT'];
      return {
        b1: frBasliklar[0],
        b2: frBasliklar[1],
        alt: `${tarih} · ${toplam} offres suivies · Stock réel & livraison incluse`,
        vurgu: ilk
          ? `#1 du jour : ${kisaAd(ilk.ad, 22)} → ${paraBicimle(ilkFiyat, pazarKod)} (${ilkSite}${ilkEk})${kampBonusEk}`
          : `Suivi quotidien gratuit des prix en stock — sans inscription${kampBonusEk}`,
      };
    }

    if (p.dil === 'ja') {
      const jaBasliklar = {
        en_ucuz_filament: ['本日最安 1KG フィラメント', 'リアルタイム在庫相場'],
        dip_fiyatlar: ['フィラメント & 3Dプリンター', 'リアルタイム価格ボード'],
        yazici_borsasi: ['3Dプリンター相場', '本日の最安在庫リスト'],
        fark_radari: ['同一製品・ショップ別比較', '価格差レーダー'],
        maliyet_borsa: ['50g PLA プリント原価', '本日の最安スプール計算'],
      }[sablon] || ['3Dプリント相場', 'リアルタイム価格'];
      return {
        b1: jaBasliklar[0],
        b2: jaBasliklar[1],
        alt: `${tarih} · ${toplam} 件追跡中 · 在庫あり＆送料込み比較`,
        vurgu: ilk
          ? `本日の最安: ${kisaAd(ilk.ad, 20)} → ${paraBicimle(ilkFiyat, pazarKod)} (${ilkSite}${ilkEk})${kampBonusEk}`
          : `毎日更新のリアルタイム価格比較 — 登録不要・無料${kampBonusEk}`,
      };
    }

    if (sablon === 'en_ucuz_filament') {
      return {
        b1: 'CANLI FİLAMENT BORSASI',
        b2: 'GÜNÜN EN UCUZ 1 KG MAKARALARI',
        alt: `${tarih} · Stokta olan mağazalardan anlık birim fiyat radarı`,
        vurgu: ilk
          ? `Bugünün en dip 1 kg fiyatı: ${paraBicimle(ilkFiyat, pazarKod)} (${ilkSite}${ilkEk})`
          : 'Etiket değil, stokta olan gerçek fiyatlarla günlük karşılaştırma',
      };
    }
    if (sablon === 'yazici_borsasi') {
      return {
        b1: '3D YAZICI BORSASI',
        b2: 'BUGÜNÜN STOKLU DİP FİYATLARI',
        alt: `${tarih} · Türkiye mağazalarından canlı yazıcı takibi`,
        vurgu: ilk
          ? `Günün öne çıkanı: ${kisaAd(ilk.ad, 24)} → ${paraBicimle(ilkFiyat, pazarKod)} (${ilkSite}${ilkEk})`
          : 'Almadan önce canlı borsadan stoklu en ucuz mağazayı kontrol et',
      };
    }
    if (sablon === 'fark_radari') {
      const ilkFark = ilk ? ikinciFarkTutari(ilk) : 0;
      return {
        b1: 'MAĞAZA FARKI RADARI',
        b2: 'AYNI ÜRÜNE FAZLA ÖDEME',
        alt: `${tarih} · 1. ve 2. en ucuz stoklu mağaza arasındaki gerçek fark`,
        vurgu: ilk && ilkFark > 0
          ? `${kisaAd(ilk.ad, 24)}: 2. en ucuzdan ${paraBicimle(ilkFark, pazarKod)} daha ucuz`
          : 'En yüksek değil — en yakın rakip mağazaya göre net fiyat farkı',
      };
    }
    if (sablon === 'maliyet_borsa') {
      return {
        b1: '50 g PLA BASKI MALİYETİ',
        b2: 'CANLI FİLAMENT BORSASI İLE HESAP',
        alt: ilk
          ? `Referans: 50 g · 3 sa 6 dk · 120 W · En ucuz PLA: ${paraBicimle(ilkFiyat, pazarKod)}/kg (${ilkSite}${ilkEk})`
          : 'Referans: PLA · 50 g · 3 sa 6 dk baskı · 120 W · %10 fire',
        vurgu: ilk
          ? `En büyük kalem filament & süre · Bugün en ucuz PLA: ${paraBicimle(ilkFiyat, pazarKod)}`
          : 'Elektrik değil; filament gramajı ve baskı süresi maliyeti belirler',
      };
    }
    return {
      b1: 'CANLI FİLAMENT &',
      b2: '3D YAZICI BORSASI',
      alt: `${tarih} · Otonom radarın yakaladığı gerçek stoklu dip fiyatlar`,
      vurgu: ilk
        ? `Günün dip fırsatı: ${kisaAd(ilk.ad, 24)} → ${paraBicimle(ilkFiyat, pazarKod)} (${ilkSite}${ilkEk})`
        : 'Stoklu ve kargo dahil gerçek dip fiyatları her gün buradan takip et',
    };
  }

  function maliyetSatirlariOlustur(enUcuzPlaFiyat) {
    const pazarKod = el('bkPazar').value;
    const p = pazarAyar(pazarKod);
    const k = dilKopya(pazarKod);
    const kgFiyat = Number(enUcuzPlaFiyat) > 0 ? Number(enUcuzPlaFiyat) : p.varsayilanKg;
    const malzeme = (kgFiyat / 1000) * 50;
    const amortisman = p.amortisman;
    const fire = (malzeme + amortisman) * 0.1;
    const elektrik = 0.12 * 3.1 * p.kwhBirim;
    const toplam = malzeme + amortisman + fire + elektrik;
    const yuzde = (x) => Math.round((x / toplam) * 1000) / 10;
    return [
      { baslik: k.maliyet.fBas, alt: k.maliyet.fAlt(paraBicimle(kgFiyat, pazarKod)), sag: paraBicimle(malzeme, pazarKod), rozet: k.pay(yuzde(malzeme)), seri: [48, 52, 55, 58, 57], vurgu: true },
      { baslik: k.maliyet.aBas, alt: k.maliyet.aAlt, sag: paraBicimle(amortisman, pazarKod), rozet: k.pay(yuzde(amortisman)), seri: [28, 29, 29, 29, 29], vurgu: false },
      { baslik: k.maliyet.wBas, alt: k.maliyet.wAlt, sag: paraBicimle(fire, pazarKod), rozet: k.pay(yuzde(fire)), seri: [9, 9, 10, 9, 9], vurgu: false },
      { baslik: k.maliyet.eBas, alt: k.maliyet.eAlt, sag: paraBicimle(elektrik, pazarKod), rozet: k.pay(yuzde(elektrik)), seri: [3, 3.2, 3.5, 3.4, 3.5], vurgu: false },
    ];
  }

  function secilenAdaylariGetir() {
    const secilen = mevcutAdaylar.filter((u, i) => seciliAnahtarlar.has(urunAnahtari(u, i))).slice(0, 5);
    if (aktifSablon === 'en_ucuz_filament' || aktifSablon === 'maliyet_borsa') {
      secilen.sort((a, b) => etkinFiyat(a) - etkinFiyat(b));
    }
    return secilen;
  }

  function altVurguSenkronizeEt() {
    if (altVurguManuel) return;
    const secilen = secilenAdaylariGetir();
    const kaynak = secilen.length ? secilen : mevcutAdaylar;
    el('bkAltVurgu').value = sablonVarsayilanMetinleri(aktifSablon, kaynak).vurgu;
  }

  function kartSatirlariniOlustur() {
    const pazarKod = el('bkPazar').value;
    const k = dilKopya(pazarKod);
    if (aktifSablon === 'marka_kampanya') {
      const liste = kampanyaListesi();
      const secili = kampanyaAktifSecim();
      const sirali = secili
        ? [secili, ...liste.filter((x) => x.id !== secili.id)].slice(0, 5)
        : liste.slice(0, 5);
      return sirali.map((km, idx) => ({
        baslik: km.alt.includes('—') ? km.alt.split('—').slice(1).join('—').trim() : km.alt,
        alt: `${km.marka} · ${km.bolge}`,
        magaza: km.marka,
        url: km.url || '',
        gorsel: km.gorsel || '',
        gorselImg: kampanyaGorselGetir(km.gorsel),
        sag: kampanyaVurguMetni(km.alt),
        eskiFiyat: '',
        kupon: null,
        rozet: `${String(km.marka || '').toUpperCase()} · ${km.bolge}`,
        uyari: false,
        seri: null,
        vurgu: idx === 0,
      }));
    }
    if (aktifSablon === 'maliyet_borsa') {
      return maliyetSatirlariOlustur(etkinFiyat(mevcutAdaylar[0]));
    }

    const secilenler = secilenAdaylariGetir();
    return secilenler.map((u, idx) => {
      const normalFiyat = Number(u.fiyat);
      const kupon = kuponUygulaniyorMu() ? kuponBilgisi(u) : null;
      const fiyat = kupon ? etkinFiyat(u) : normalFiyat;
      const gercekDus = gercekDususYuzde(u);
      const farkPct = magazaFarkYuzde(u);
      const gercekFark = ikinciFarkTutari(u);
      const kargo = u.kargo && !/bilinmiyor|unknown|inconnue|不明/i.test(u.kargo) ? ` · ${u.kargo}` : '';
      const ikinciEk = (gercekFark > 0 && Number(u.ikinciFiyat) > 0 && typeof k.ikinciEk === 'function')
        ? k.ikinciEk(u.ikinciSite || '', paraBicimle(u.ikinciFiyat, pazarKod))
        : '';
      const magazaEtiket = kupon?.host || u.site;
      const sag = paraBicimle(fiyat, pazarKod);
      const eskiFiyat = kupon && fiyat < normalFiyat ? paraBicimle(normalFiyat, pazarKod) : '';
      let rozet = '';
      if (kupon) {
        rozet = k.kuponRozet(kupon.kodu, kupon.yuzde);
      } else if (aktifSablon === 'fark_radari' && gercekFark > 0) {
        rozet = k.fark(paraBicimle(gercekFark, pazarKod), farkPct);
      } else if (u.dip && gercekDus > 0) {
        rozet = k.enDip(gercekDus);
      } else if (gercekDus > 0) {
        rozet = k.dusus(gercekDus);
      } else if (u.dip) {
        rozet = k.stokluDip;
      } else if (farkPct >= 3) {
        rozet = k.farkKisa(farkPct);
      } else {
        rozet = k.canliStok;
      }
      return {
        baslik: u.ad,
        alt: `${magazaEtiket}${kargo}${ikinciEk}`,
        magaza: magazaEtiket,
        url: u.url || '',
        sag,
        eskiFiyat,
        kupon,
        kargoDahil: kargoDahilMi(u),
        rozet,
        uyari: !kupon && (aktifSablon === 'fark_radari' || (gercekDus === 0 && !u.dip && farkPct >= 3)),
        seri: Array.isArray(u.seri) && u.seri.length >= 2 ? u.seri : null,
        vurgu: idx === 0 || !!u.dip || !!kupon,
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

  function sparklineCiz(ctx, seri, x, y, w, h, renk, dolgu) {
    if (!Array.isArray(seri) || seri.length < 2) return;
    const min = Math.min(...seri);
    const max = Math.max(...seri);
    const fark = max - min || 1;
    const noktalar = seri.map((v, i) => ({
      px: x + (i / (seri.length - 1)) * w,
      py: y + h - ((v - min) / fark) * (h - 6) - 3,
    }));
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(noktalar[0].px, y + h);
    noktalar.forEach((pt) => ctx.lineTo(pt.px, pt.py));
    ctx.lineTo(noktalar[noktalar.length - 1].px, y + h);
    ctx.closePath();
    ctx.fillStyle = dolgu;
    ctx.fill();

    ctx.beginPath();
    noktalar.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.px, pt.py) : ctx.lineTo(pt.px, pt.py)));
    ctx.strokeStyle = renk;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();

    const son = noktalar[noktalar.length - 1];
    ctx.beginPath();
    ctx.arc(son.px, son.py, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = renk;
    ctx.fill();
    ctx.restore();
  }

  function kartCiz() {
    const canvas = el('bkCanvas');
    const [W, H] = String(el('bkBoyut').value || '1080x1350').split('x').map(Number);
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    const p = TEMA_PALETLERI[el('bkTema').value] || TEMA_PALETLERI.terminal;
    const pazarKod = el('bkPazar').value;
    const pa = pazarAyar(pazarKod);
    const k = dilKopya(pazarKod);
    const satirlar = kartSatirlariniOlustur();
    const padX = 56;
    const icerikW = W - padX * 2;
    const yatay = W > H;
    const dikey = !yatay && H > 1100;

    // 1. Arka plan + teknik CAD koordinat ızgarası
    ctx.fillStyle = p.zemin;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = p.izgara;
    ctx.lineWidth = 1;
    const adim = 44;
    ctx.beginPath();
    for (let gx = 0; gx <= W; gx += adim) {
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, H);
    }
    for (let gy = 0; gy <= H; gy += adim) {
      ctx.moveTo(0, gy);
      ctx.lineTo(W, gy);
    }
    ctx.stroke();

    const toplam = vitrinVeri.toplam || mevcutAdaylar.length || 0;
    const baslik1 = el('bkBaslik1').value || k.ustRozet;
    const baslik2 = el('bkBaslik2').value || '';
    const altBaslik = el('bkAltBaslik').value || '';
    const altVurgu = el('bkAltVurgu').value || '';
    const altUrl = el('bkAltUrl').value || pa.varsayilanUrl;

    const maxDus = Math.max(0, ...mevcutAdaylar.slice(0, 12).map((u) => gercekDususYuzde(u)));
    const maxFark = Math.max(0, ...mevcutAdaylar.slice(0, 12).map((u) => magazaFarkYuzde(u)));
    const enUcuzF = satirlar[0]?.sag || '—';
    const gosterDususKpi = aktifSablon !== 'fark_radari' && maxDus > 0;
    const kpiVeri = [
      { etiket: k.kpi1, deger: pa.magazaSayi },
      { etiket: k.kpi2, deger: enUcuzF },
      {
        etiket: gosterDususKpi ? k.kpi3Dusus : k.kpi3,
        deger: gosterDususKpi ? k.pct(maxDus) : (maxFark > 0 ? (pa.dil === 'tr' ? `%${maxFark}` : `${maxFark}%`) : k.canliStok),
      },
    ];

    function tickerKartlariCiz(listeX, listeW, listeBasY, listeBitY, gap = 14) {
      const kartAdet = Math.max(1, satirlar.length);
      const kartH = Math.min(yatay ? 138 : (dikey ? 142 : 104), (listeBitY - listeBasY - gap * (kartAdet - 1)) / kartAdet);
      satirlar.forEach((s, idx) => {
        const cy = listeBasY + idx * (kartH + gap);
        const birinci = idx === 0;

        ctx.fillStyle = birinci ? p.kartBirinci : p.kart;
        ctx.strokeStyle = birinci ? p.kartBirinciKenar : p.kartKenar;
        ctx.lineWidth = birinci ? 2.5 : 1.5;
        yuvarlakDikdortgen(ctx, listeX, cy, listeW, kartH, 14);
        ctx.fill();
        ctx.stroke();

        const siraBoy = dikey || yatay ? 46 : 38;
        const siraX = listeX + 18;
        const siraY = cy + (kartH - siraBoy) / 2;
        ctx.fillStyle = birinci ? p.siraBirinciBg : p.siraBg;
        yuvarlakDikdortgen(ctx, siraX, siraY, siraBoy, siraBoy, 10);
        ctx.fill();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `900 ${dikey || yatay ? 22 : 18}px Inter, system-ui, sans-serif`;
        ctx.fillStyle = birinci ? p.siraBirinciYazi : p.siraYazi;
        ctx.fillText(`#${idx + 1}`, siraX + siraBoy / 2, siraY + siraBoy / 2 + 1);

        let thumbSonX = siraX + siraBoy;
        if (s.gorselImg && s.gorselImg.complete && s.gorselImg.naturalWidth > 0) {
          const thumbH = Math.max(40, kartH - 22);
          const thumbW = Math.min(148, Math.round(thumbH * 1.65));
          const thumbX = siraX + siraBoy + 12;
          const thumbY = cy + (kartH - thumbH) / 2;
          ctx.save();
          yuvarlakDikdortgen(ctx, thumbX, thumbY, thumbW, thumbH, 8);
          ctx.clip();
          const imgRatio = s.gorselImg.naturalWidth / s.gorselImg.naturalHeight;
          const boxRatio = thumbW / thumbH;
          if (imgRatio > boxRatio * 2.1) {
            ctx.fillStyle = p.kpiBg;
            ctx.fillRect(thumbX, thumbY, thumbW, thumbH);
            const dw = thumbW - 8;
            const dh = dw / imgRatio;
            ctx.drawImage(s.gorselImg, thumbX + 4, thumbY + (thumbH - dh) / 2, dw, dh);
          } else {
            const oran = Math.max(thumbW / s.gorselImg.naturalWidth, thumbH / s.gorselImg.naturalHeight);
            const dw = s.gorselImg.naturalWidth * oran;
            const dh = s.gorselImg.naturalHeight * oran;
            ctx.drawImage(s.gorselImg, thumbX + (thumbW - dw) / 2, thumbY + (thumbH - dh) / 2, dw, dh);
          }
          ctx.restore();
          thumbSonX = thumbX + thumbW;
        }

        const sagX = listeX + listeW - 20;
        const fiyatY = cy + (dikey || yatay ? 48 : 38);
        ctx.textAlign = 'right';
        ctx.textBaseline = 'alphabetic';
        const sagFont = s.gorsel ? (dikey || yatay ? 25 : 22) : (dikey || yatay ? 34 : 28);
        ctx.font = `900 ${sagFont}px Inter, system-ui, sans-serif`;
        const sagW = ctx.measureText(s.sag).width;
        ctx.fillStyle = birinci ? p.fiyatBirinci : p.fiyatYazi;
        ctx.fillText(s.sag, sagX, fiyatY);

        let sagUstSolSinir = sagX - sagW - 18;
        if (s.eskiFiyat) {
          ctx.font = `600 ${dikey || yatay ? 19 : 16}px Inter, system-ui, sans-serif`;
          const eskiW = ctx.measureText(s.eskiFiyat).width;
          const eskiSagX = sagX - sagW - 10;
          ctx.fillStyle = p.altMetin;
          ctx.fillText(s.eskiFiyat, eskiSagX, fiyatY - 1);
          ctx.strokeStyle = p.altMetin;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(eskiSagX - eskiW - 2, fiyatY - (dikey || yatay ? 7 : 6));
          ctx.lineTo(eskiSagX + 2, fiyatY - (dikey || yatay ? 7 : 6));
          ctx.stroke();
          sagUstSolSinir = eskiSagX - eskiW - 18;
        }

        ctx.font = `800 ${dikey || yatay ? 16 : 14}px Inter, system-ui, sans-serif`;
        const rozetW = Math.min(310, Math.max(96, Math.ceil(ctx.measureText(s.rozet).width) + 24));
        const rozetH = dikey || yatay ? 28 : 24;
        const rozetX = sagX - rozetW;
        const rozetY = cy + kartH - rozetH - (dikey || yatay ? 18 : 13);
        ctx.fillStyle = s.uyari ? p.deltaUyariBg : p.deltaBg;
        yuvarlakDikdortgen(ctx, rozetX, rozetY, rozetW, rozetH, rozetH / 2);
        ctx.fill();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = s.uyari ? p.deltaUyariYazi : p.deltaYazi;
        ctx.fillText(sigdirMetin(ctx, s.rozet, rozetW - 10), rozetX + rozetW / 2, rozetY + rozetH / 2 + 1);

        const sparkW = dikey || yatay ? 92 : 76;
        if (s.seri && kartH >= 96) {
          sparklineCiz(ctx, s.seri, rozetX - sparkW - 14, rozetY - 6, sparkW, rozetH + 6, p.sparkCizgi, p.sparkAlt);
        }

        const metinX = thumbSonX + 16;
        const maxAltW = Math.max(140, rozetX - (s.seri ? sparkW + 28 : 18) - metinX);
        const maxBaslikW = Math.max(140, Math.min(maxAltW, sagUstSolSinir - metinX));
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        ctx.font = `800 ${dikey || yatay ? 25 : 22}px Inter, system-ui, sans-serif`;
        ctx.fillStyle = p.baslik1;
        ctx.fillText(sigdirMetin(ctx, s.baslik, maxBaslikW), metinX, cy + (dikey || yatay ? 46 : 38));

        ctx.font = `600 ${dikey || yatay ? 18 : 16}px Inter, system-ui, sans-serif`;
        ctx.fillStyle = p.altMetin;
        ctx.fillText(sigdirMetin(ctx, s.alt, maxAltW), metinX, cy + kartH - (dikey || yatay ? 22 : 16));
      });
    }

    const altBantH = yatay ? 74 : 92;

    if (yatay) {
      // 16:9 Reddit / Discord / X Yatay Infografik Yerleşimi
      const solW = 540;
      const sagX = padX + solW + 42;
      const sagW = W - padX - sagX;

      ctx.textBaseline = 'middle';
      ctx.font = '800 17px Inter, system-ui, sans-serif';
      const ustRozetW = Math.ceil(ctx.measureText(k.ustRozet).width) + 54;
      ctx.fillStyle = p.rozetBg;
      yuvarlakDikdortgen(ctx, padX, 44, ustRozetW, 36, 18);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(padX + 20, 62, 6, 0, Math.PI * 2);
      ctx.fillStyle = p.baslik2;
      ctx.fill();

      ctx.textAlign = 'left';
      ctx.fillStyle = p.rozetYazi;
      ctx.fillText(k.ustRozet, padX + 35, 63);

      ctx.font = '700 17px Inter, system-ui, sans-serif';
      ctx.fillStyle = p.altMetin;
      ctx.fillText(`${bugunTarihi(pazarKod)} · ${k.urunBirim(toplam)}`, padX, 108);

      ctx.textBaseline = 'alphabetic';
      let b1Size = 40;
      ctx.font = `900 ${b1Size}px Inter, system-ui, sans-serif`;
      while (b1Size > 28 && ctx.measureText(baslik1).width > solW) {
        b1Size -= 2;
        ctx.font = `900 ${b1Size}px Inter, system-ui, sans-serif`;
      }
      ctx.fillStyle = p.baslik1;
      ctx.fillText(sigdirMetin(ctx, baslik1, solW), padX, 166);

      let b2Size = 38;
      ctx.font = `900 ${b2Size}px Inter, system-ui, sans-serif`;
      while (b2Size > 26 && ctx.measureText(baslik2).width > solW) {
        b2Size -= 2;
        ctx.font = `900 ${b2Size}px Inter, system-ui, sans-serif`;
      }
      ctx.fillStyle = p.baslik2;
      ctx.fillText(sigdirMetin(ctx, baslik2, solW), padX, 214);

      ctx.font = '500 18px Inter, system-ui, sans-serif';
      ctx.fillStyle = p.altMetin;
      const altKelimeler = String(altBaslik || '').split(/\s+/).filter(Boolean);
      let altS1 = '';
      let altS2 = '';
      for (const klm of altKelimeler) {
        const aday = altS1 ? `${altS1} ${klm}` : klm;
        if (!altS2 && ctx.measureText(aday).width <= solW) altS1 = aday;
        else altS2 = altS2 ? `${altS2} ${klm}` : klm;
      }
      if (altS2) {
        ctx.fillText(altS1, padX, 248);
        ctx.fillText(sigdirMetin(ctx, altS2, solW), padX, 272);
      } else {
        ctx.fillText(sigdirMetin(ctx, altS1 || altBaslik, solW), padX, 256);
      }

      // Dikey KPI şeritleri (sol sütun)
      const kpiBasY = 304;
      const kpiSatirH = 66;
      const kpiAra = 12;
      kpiVeri.forEach((kv, i) => {
        const ky = kpiBasY + i * (kpiSatirH + kpiAra);
        ctx.fillStyle = p.kpiBg;
        ctx.strokeStyle = p.kpiKenar;
        ctx.lineWidth = 1.5;
        yuvarlakDikdortgen(ctx, padX, ky, solW, kpiSatirH, 12);
        ctx.fill();
        ctx.stroke();

        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.font = '700 15px Inter, system-ui, sans-serif';
        ctx.fillStyle = p.altMetin;
        ctx.fillText(sigdirMetin(ctx, kv.etiket, solW * 0.52), padX + 18, ky + kpiSatirH / 2 + 1);

        ctx.textAlign = 'right';
        ctx.font = '900 24px Inter, system-ui, sans-serif';
        ctx.fillStyle = i === 1 ? p.baslik2 : p.baslik1;
        ctx.fillText(sigdirMetin(ctx, kv.deger, solW * 0.42), padX + solW - 18, ky + kpiSatirH / 2 + 1);
      });

      // Sol alt çıkarım kutusu
      const vurguY = kpiBasY + 3 * (kpiSatirH + kpiAra) + 18;
      const vurguH = Math.max(82, H - altBantH - 36 - vurguY);
      ctx.fillStyle = p.rozetBg;
      yuvarlakDikdortgen(ctx, padX, vurguY, solW, vurguH, 12);
      ctx.fill();
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = '700 19px Inter, system-ui, sans-serif';
      ctx.fillStyle = p.baslik1;
      const kelimeler = String(altVurgu || '').split(/\s+/).filter(Boolean);
      let s1 = '';
      let s2 = '';
      for (const klm of kelimeler) {
        const aday = s1 ? `${s1} ${klm}` : klm;
        if (!s2 && ctx.measureText(aday).width <= solW - 36) s1 = aday;
        else s2 = s2 ? `${s2} ${klm}` : klm;
      }
      if (s2) {
        ctx.fillText(s1, padX + 18, vurguY + vurguH / 2 - 14);
        ctx.fillStyle = p.baslik2;
        ctx.fillText(sigdirMetin(ctx, s2, solW - 36), padX + 18, vurguY + vurguH / 2 + 15);
      } else {
        ctx.fillText(sigdirMetin(ctx, s1 || altVurgu, solW - 36), padX + 18, vurguY + vurguH / 2);
      }

      // Sağ sütun: 5 Ticker Kartı
      tickerKartlariCiz(sagX, sagW, 44, H - altBantH - 34, 14);
    } else {
      // 2. Üst canlı borsa durum barı (dikey / kare)
      ctx.textBaseline = 'middle';
      ctx.font = '800 18px Inter, system-ui, sans-serif';
      const ustRozetW = Math.ceil(ctx.measureText(k.ustRozet).width) + 58;
      ctx.fillStyle = p.rozetBg;
      yuvarlakDikdortgen(ctx, padX, 40, ustRozetW, 38, 19);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(padX + 22, 59, 6, 0, Math.PI * 2);
      ctx.fillStyle = p.baslik2;
      ctx.fill();

      ctx.textAlign = 'left';
      ctx.fillStyle = p.rozetYazi;
      ctx.fillText(k.ustRozet, padX + 38, 60);

      ctx.textAlign = 'right';
      ctx.font = '700 19px Inter, system-ui, sans-serif';
      ctx.fillStyle = p.altMetin;
      ctx.fillText(`${bugunTarihi(pazarKod)} · ${k.urunBirim(toplam)}`, W - padX, 60);

      // 3. Başlık Bloğu
      ctx.textAlign = 'left';
      ctx.font = `900 ${dikey ? 52 : 44}px Inter, system-ui, sans-serif`;
      ctx.fillStyle = p.baslik1;
      ctx.fillText(sigdirMetin(ctx, baslik1, icerikW), padX, dikey ? 128 : 116);

      ctx.font = `900 ${dikey ? 48 : 40}px Inter, system-ui, sans-serif`;
      ctx.fillStyle = p.baslik2;
      ctx.fillText(sigdirMetin(ctx, baslik2, icerikW), padX, dikey ? 184 : 164);

      ctx.font = '500 21px Inter, system-ui, sans-serif';
      ctx.fillStyle = p.altMetin;
      ctx.fillText(sigdirMetin(ctx, altBaslik, icerikW), padX, dikey ? 232 : 206);

      // 4. Mini Borsa KPI Şeridi
      const kpiY = dikey ? 266 : 234;
      const kpiH = dikey ? 74 : 62;
      const kpiGap = 14;
      const kpiW = (icerikW - kpiGap * 2) / 3;
      kpiVeri.forEach((kv, i) => {
        const kx = padX + i * (kpiW + kpiGap);
        ctx.fillStyle = p.kpiBg;
        ctx.strokeStyle = p.kpiKenar;
        ctx.lineWidth = 1.5;
        yuvarlakDikdortgen(ctx, kx, kpiY, kpiW, kpiH, 12);
        ctx.fill();
        ctx.stroke();

        ctx.textAlign = 'left';
        ctx.font = '700 14px Inter, system-ui, sans-serif';
        ctx.fillStyle = p.altMetin;
        ctx.fillText(sigdirMetin(ctx, kv.etiket, kpiW - 24), kx + 14, kpiY + (dikey ? 23 : 19));

        ctx.font = `900 ${dikey ? 25 : 22}px Inter, system-ui, sans-serif`;
        ctx.fillStyle = i === 1 ? p.baslik2 : p.baslik1;
        ctx.fillText(sigdirMetin(ctx, kv.deger, kpiW - 24), kx + 14, kpiY + (dikey ? 52 : 44));
      });

      // 5. Borsa Ticker Kartları
      const listeBasY = kpiY + kpiH + (dikey ? 22 : 16);
      const listeBitY = H - altBantH - (dikey ? 86 : 70);
      tickerKartlariCiz(padX, icerikW, listeBasY, listeBitY, dikey ? 14 : 10);

      // 6. Alt özet cümlesi
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `700 ${dikey ? 23 : 20}px Inter, system-ui, sans-serif`;
      ctx.fillStyle = p.baslik1;
      ctx.fillText(sigdirMetin(ctx, altVurgu, icerikW), W / 2, H - altBantH - (dikey ? 46 : 36));
    }

    // 7. İmza Alt URL Bandı (dile tam uyumlu)
    ctx.fillStyle = p.altBant;
    ctx.fillRect(0, H - altBantH, W, altBantH);
    ctx.fillStyle = p.altBantCizgi;
    ctx.fillRect(0, H - altBantH, W, 4);

    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.font = `900 ${yatay ? 28 : 27}px Inter, system-ui, sans-serif`;
    ctx.fillStyle = p.altBantYazi;
    ctx.fillText(sigdirMetin(ctx, altUrl, icerikW * 0.56), padX, H - altBantH / 2 + 2);

    ctx.textAlign = 'right';
    ctx.font = `700 ${yatay ? 17 : 18}px Inter, system-ui, sans-serif`;
    ctx.fillStyle = p.altBantVurgu;
    const tumuKargoDahil = satirlar.length > 0 && satirlar.every((s) => s.kargoDahil !== false);
    ctx.fillText(sigdirMetin(ctx, tumuKargoDahil ? k.altSlogan : (k.altSloganCanli || k.altSlogan), icerikW * 0.42), W - padX, H - altBantH / 2 + 2);

    metinleriGuncelle(satirlar);
  }

  const PLATFORM_IPUCLARI = {
    reddit: {
      ipucu: 'Ban/Spam koruması aktif: Varsayılan Saf Modda gönderide 0 link & 0 kupon bulunur; link sorana Yorum Cevabı kutusunu atın.',
      boyut: '1600x900',
    },
    discord: {
      ipucu: 'Discord sunucularında embed şişirmeyen `<link>` biçimi kullanıldı (1600×900 önerilir).',
      boyut: '1600x900',
    },
    x: {
      ipucu: 'X / Bluesky / Threads için 280 karakter sınırına uyarlı özet hazırlandı (1600×900 önerilir).',
      boyut: '1600x900',
    },
    facebook: {
      ipucu: 'Facebook gruplarında erişimi düşürmemek için link ilk yoruma ayrıldı (1080×1350 önerilir).',
      boyut: '1080x1350',
    },
    telegram: {
      ipucu: 'Telegram ve WhatsApp kanal/grupları için tek tıkla yapıştırılabilir biçim (1080×1080 veya 1080×1350).',
      boyut: '1080x1080',
    },
  };

  function xSayacGuncelle() {
    const alan = el('bkMetinX');
    const sayac = el('bkXSayac');
    if (!alan || !sayac) return;
    const len = (alan.value || '').length;
    sayac.textContent = `${len}/280`;
    sayac.classList.toggle('asim', len > 280);
  }

  function redditMetinleriniDoldur({ satirlar, pazarKod, p, tarih, toplam, ilk, kuponluSatir, kampanyaMod = false }) {
    const mod = el('bkRedditMod')?.value || 'saf';
    const safMi = mod === 'saf';
    const tamUrl = p.tamUrl;
    const kampSayfa = kampanyaSayfaUrlAl(pazarKod);
    const mdTemiz = (txt) => String(txt || '').replace(/\|/g, '/').trim();
    const yorumUrl = kampanyaMod ? kampSayfa : tamUrl;

    const degerSet = (id, val) => {
      const node = el(id);
      if (node) node.value = val;
    };

    const kuponSatiri = (dilKod) => {
      if (!kuponluSatir) return '';
      if (dilKod === 'en') return `1st-order code \`${kuponluSatir.kupon.kodu}\` (-${kuponluSatir.kupon.yuzde}%) works on shop.polymaker.com.`;
      if (dilKod === 'fr') return `Le code 1re commande \`${kuponluSatir.kupon.kodu}\` (-${kuponluSatir.kupon.yuzde}%) fonctionne sur shop.polymaker.com.`;
      if (dilKod === 'ja') return `初回限定コード \`${kuponluSatir.kupon.kodu}\` で ${kuponluSatir.kupon.yuzde}% OFF (shop.polymaker.com).`;
      return `İlk sipariş kodu \`${kuponluSatir.kupon.kodu}\` (-%${kuponluSatir.kupon.yuzde}) shop.polymaker.com üzerinde geçerli.`;
    };

    if (kampanyaMod) {
      const kList = kampanyaListesi().slice(0, 5);
      const ilkK = kList[0];
      const baslikHarita = {
        en: `[Price & Promo Summary] Active regional 3D printing brand promos (${tarih})`,
        fr: `[Résumé Promos] Offres constructeurs 3D du moment (${tarih})`,
        ja: `[公式セールまとめ] 開催中3Dプリンターキャンペーン (${tarih})`,
        tr: `[Marka Kampanyaları] Güncel 3D yazıcı & filament kampanyaları (${tarih})`,
      };
      degerSet('bkMetinRedditBaslik', ilkK ? `${baslikHarita[p.dil] || baslikHarita.en} — ${kisaAd(ilkK.alt, 42)}` : (baslikHarita[p.dil] || baslikHarita.en));

      const basHarita = {
        en: ['| # | Brand | Region | Promotion |', '| :---: | :--- | :--- | :--- |'],
        fr: ['| # | Marque | Zone | Offre |', '| :---: | :--- | :--- | :--- |'],
        ja: ['| # | ブランド | 対象地域 | キャンペーン |', '| :---: | :--- | :--- | :--- |'],
        tr: ['| # | Marka | Bölge | Kampanya |', '| :---: | :--- | :--- | :--- |'],
      };
      const hdr = basHarita[p.dil] || basHarita.en;
      const tablo = [
        hdr[0],
        hdr[1],
        ...kList.map((km, i) => `| ${i + 1} | **${mdTemiz(km.marka)}** | ${mdTemiz(km.bolge)} | ${mdTemiz(km.alt)} |`),
      ].join('\n');

      const giris = {
        en: `Quick summary of verified official 3D brand events active right now (${tarih}):`,
        fr: `Aperçu des offres officielles 3D en cours (${tarih}) :`,
        ja: `現在開催中のメーカー公式セールまとめ（${tarih}）：`,
        tr: `Şu an aktif resmî marka kampanyalarının özeti (${tarih}):`,
      }[p.dil] || `Active brand promos (${tarih}):`;

      const soru = {
        en: 'Are any of these actually worth grabbing compared to local store deals right now?',
        fr: 'Est-ce que certaines de ces offres valent vraiment le coup face aux boutiques locales ?',
        ja: '今回の公式セールで狙い目のモデルはどれだと思いますか？',
        tr: 'Sizce şu an bunlardan gerçekten fiyat avantajı olan hangisi?',
      }[p.dil] || 'Worth grabbing?';

      degerSet('bkMetinReddit', safMi
        ? `${giris}\n\n${tablo}\n\n${soru}`
        : `${giris}\n\n${tablo}\n\nAll active campaign details & store comparison: ${kampSayfa}`);

      degerSet('bkMetinRedditYorum', {
        en: `I keep all active regional banners & live in-stock store comparisons updated here (free, no sign-up): ${yorumUrl}`,
        fr: `Toutes les offres officielles et le comparatif en stock sont ici (gratuit) : ${yorumUrl}`,
        ja: `公式キャンペーン一覧とリアルタイム価格比較はこちら（登録不要・無料）: ${yorumUrl}`,
        tr: `Tüm aktif kampanyaları ve stoklu mağaza karşılaştırmasını burada topluyorum: ${yorumUrl}`,
      }[p.dil]);
      return;
    }

    const temizMagaza = (s) => {
      const m = mdTemiz(s.magaza || s.alt.split(' · ')[0]);
      return safMi ? m.replace(/^shop\.polymaker\.com$/i, 'Polymaker') : m;
    };
    const temizSinyal = (s) => {
      if (!safMi) return mdTemiz(s.rozet);
      if (s.kupon) return p.dil === 'tr' ? 'STOKLU · İNDİRİMLİ' : 'IN STOCK · PROMO';
      return mdTemiz(s.rozet);
    };

    const konuHarita = {
      en: {
        en_ucuz_filament: 'Cheapest in-stock 1kg filaments',
        dip_fiyatlar: 'Biggest real price drops (filaments & printers)',
        yazici_borsasi: 'Lowest verified in-stock 3D printers',
        fark_radari: 'Same 3D printing item, real store price spread',
        maliyet_borsa: '50g PLA part cost breakdown using today’s cheapest live spool',
      },
      fr: {
        en_ucuz_filament: 'Filaments 1 kg en stock les moins chers',
        dip_fiyatlar: 'Baisses de prix réelles du jour',
        yazici_borsasi: 'Imprimantes 3D en stock au meilleur prix',
        fark_radari: 'Écarts de prix entre boutiques',
        maliyet_borsa: 'Coût réel d’une pièce PLA 50 g',
      },
      ja: {
        en_ucuz_filament: '在庫あり最安 1kg フィラメント相場',
        dip_fiyatlar: '本日の実値下がり製品',
        yazici_borsasi: '在庫あり最安 3D プリンター相場',
        fark_radari: '同一製品のストア価格差',
        maliyet_borsa: '50g PLA プリント原価計算',
      },
      tr: {
        en_ucuz_filament: 'Bugünün stoktaki en ucuz 1 kg filamentleri',
        dip_fiyatlar: 'Borsada bugün gerçek düşüş yaşayan ürünler',
        yazici_borsasi: 'Stoktaki en uygun 3D yazıcı fiyatları',
        fark_radari: 'Aynı üründe mağazalar arası güncel fiyat farkları',
        maliyet_borsa: '50 g PLA parça maliyeti — canlı makara hesabıyla',
      },
    };
    const etiket = konuHarita[p.dil]?.[aktifSablon] || konuHarita.en.dip_fiyatlar;
    const baslikOnek = safMi
      ? { en: '[Price Check]', fr: '[Relevé Prix]', ja: '[価格チェック]', tr: '[Canlı Fiyat Özeti]' }
      : { en: '[Live Stock Check]', fr: '[Cours en direct]', ja: '[リアルタイム相場]', tr: '[Canlı Stok Kontrolü]' };
    degerSet('bkMetinRedditBaslik',
      ilk
        ? `${baslikOnek[p.dil] || baslikOnek.en} ${etiket} (${tarih}) — ${kisaAd(ilk.baslik, 38)} (${ilk.sag})`
        : `${baslikOnek[p.dil] || baslikOnek.en} ${etiket} (${tarih})`);

    const tabloBas = {
      en: ['| # | Product | Store | Total Price | Signal |', '| :---: | :--- | :--- | ---: | :--- |'],
      fr: ['| # | Produit | Boutique | Prix TTC | Signal |', '| :---: | :--- | :--- | ---: | :--- |'],
      ja: ['| # | 製品 | ストア | 最安値(送料込) | 状況 |', '| :---: | :--- | :--- | ---: | :--- |'],
      tr: ['| # | Ürün | Mağaza | Kargo Dahil | Durum |', '| :---: | :--- | :--- | ---: | :--- |'],
    }[p.dil] || ['| # | Product | Store | Total Price | Signal |', '| :---: | :--- | :--- | ---: | :--- |'];

    const tablo = [
      tabloBas[0],
      tabloBas[1],
      ...satirlar.map((s, i) => `| ${i + 1} | **${mdTemiz(s.baslik)}** | ${temizMagaza(s)} | ${mdTemiz(s.sag)} | ${temizSinyal(s)} |`),
    ].join('\n');

    const ozetGiris = {
      en: `Snapshot from **${toplam} in-stock listings** across ${p.magazaSayi.toLowerCase()} today (shipping included):`,
      fr: `Relevé sur **${toplam} offres en stock** (${p.magazaSayi.toLowerCase()}, livraison incluse) :`,
      ja: `在庫あり **${toplam} 件**（送料込み）の比較スナップショット：`,
      tr: `**${p.magazaSayi.toLowerCase()}** arasından stoktaki **${toplam} listeleme** üzerinden bugünün özeti (kargo dahil):`,
    }[p.dil];

    const tartismaSorusu = {
      en: 'What stores or filament brands have been the best value in your area lately?',
      fr: 'Quelles boutiques ou marques offrent le meilleur rapport qualité/prix près de chez vous en ce moment ?',
      ja: '最近コスパが良いと感じるフィラメントやストアはどこですか？',
      tr: 'Siz son dönemde en uygun fiyatlı stokları hangi mağazalarda yakalıyorsunuz?',
    }[p.dil];

    const tekLinkSatiri = {
      en: `Full live comparison table & 30-day price charts (free, no login): ${tamUrl}`,
      fr: `Tableau comparatif en direct (gratuit, sans inscription) : ${tamUrl}`,
      ja: `リアルタイム比較ボード（無料・登録不要）: ${tamUrl}`,
      tr: `Canlı karşılaştırma tablosu ve 30 günlük grafikler (ücretsiz, üyeliksiz): ${tamUrl}`,
    }[p.dil];

    degerSet('bkMetinReddit', safMi
      ? `${ozetGiris}\n\n${tablo}\n\n${tartismaSorusu}`
      : `${ozetGiris}\n\n${tablo}\n\n${tekLinkSatiri}`);

    const kNot = kuponSatiri(p.dil);
    degerSet('bkMetinRedditYorum', `${tekLinkSatiri}${kNot ? `\n\n${kNot}` : ''}`);
  }

  function kampanyaMetinleriniUret({ satirlar, pazarKod, p, tarih, degerSet }) {
    const kList = kampanyaListesi();
    const aktif = kampanyaAktifSecim();
    const kampSayfa = kampanyaSayfaUrlAl(pazarKod);
    const linkTip = el('bkKampanyaLinkTip')?.value || 'site';
    const hedefLink = (km) => (linkTip === 'direkt' && km?.url ? km.url : kampSayfa);
    const baslikIlk = aktif ? aktif.alt : (satirlar[0]?.baslik || 'Official Promos');

    redditMetinleriniDoldur({ satirlar, pazarKod, p, tarih, toplam: 0, ilk: null, kuponluSatir: null, kampanyaMod: true });

    if (p.dil === 'en') {
      const liste = kList.slice(0, 5).map((km, i) => `${i + 1}. ${km.marka} (${km.bolge}) — ${km.alt}${linkTip === 'direkt' ? ` → ${km.url}` : ''}`).join('\n');
      const dcListe = kList.slice(0, 5).map((km, i) => `**${i + 1}. ${km.marka}** _(${km.bolge})_ — ${km.alt}\n   🔗 <${hedefLink(km)}>`).join('\n');
      degerSet('bkMetinDiscord', `🎉 **Official 3D Printing Brand Promos (${tarih})**\n\n${dcListe}\n\n📌 All active campaigns: <${kampSayfa}>`);
      let xMet = `🎉 Official 3D Printer & Filament Promos (${tarih}):\n• ${kisaAd(baslikIlk, 78)}\n\n🔗 ${hedefLink(aktif)}\n#3DPrinting #3DPrinter`;
      if (xMet.length > 280) xMet = `🎉 Official 3D Promos:\n• ${kisaAd(baslikIlk, 65)}\n\n🔗 ${kampSayfa}\n#3DPrinting #3DPrinter`;
      degerSet('bkMetinX', xMet);
      degerSet('bkMetinGrup', `🎉 Official 3D Brand Promos (${tarih}):\n\n${liste}\n\n👉 All campaign banners & store links in the first comment!`);
      degerSet('bkMetinYorum', `🔗 All official promos & live price check: ${hedefLink(aktif)}`);
      degerSet('bkMetinDirekt', `🎉 Official 3D Brand Promos (${tarih})\n\n${liste}\n\n👉 See all active offers: ${hedefLink(aktif)}`);
      degerSet('bkMetinTelegram', `🎉 **Official 3D Brand Promos (${tarih})**\n\n${liste}\n\n👉 ${hedefLink(aktif)}`);
      degerSet('bkMetinWhatsApp', `🎉 *Official 3D Brand Promos (${tarih})*\n\n${liste}\n\n👉 ${hedefLink(aktif)}`);
      xSayacGuncelle();
      return;
    }

    if (p.dil === 'fr') {
      const liste = kList.slice(0, 5).map((km, i) => `${i + 1}. ${km.marka} (${km.bolge}) — ${km.alt}`).join('\n');
      degerSet('bkMetinDiscord', `🎉 **Promos Officielles 3D (${tarih})**\n\n${kList.slice(0, 5).map((km, i) => `**${i + 1}. ${km.marka}** — ${km.alt} · <${hedefLink(km)}>`).join('\n')}`);
      degerSet('bkMetinX', `🎉 Promos Officielles 3D :\n• ${kisaAd(baslikIlk, 70)}\n\n🔗 ${hedefLink(aktif)}\n#Impression3D`);
      degerSet('bkMetinGrup', `🎉 Offres officielles 3D (${tarih}) :\n\n${liste}\n\n👉 Liens en premier commentaire 👇`);
      degerSet('bkMetinYorum', `🔗 Toutes les campagnes officielles : ${hedefLink(aktif)}`);
      degerSet('bkMetinDirekt', `🎉 Offres officielles 3D (${tarih})\n\n${liste}\n\n👉 ${hedefLink(aktif)}`);
      degerSet('bkMetinTelegram', `🎉 Promos Officielles 3D (${tarih})\n\n${liste}\n\n👉 ${hedefLink(aktif)}`);
      degerSet('bkMetinWhatsApp', `🎉 *Promos Officielles 3D (${tarih})*\n\n${liste}\n\n👉 ${hedefLink(aktif)}`);
      xSayacGuncelle();
      return;
    }

    if (p.dil === 'ja') {
      const liste = kList.slice(0, 5).map((km, i) => `${i + 1}. ${km.marka} (${km.bolge}) — ${km.alt}`).join('\n');
      degerSet('bkMetinDiscord', `🎉 **公式3Dプリンターキャンペーン (${tarih})**\n\n${kList.slice(0, 5).map((km, i) => `**${i + 1}. ${km.marka}** — ${km.alt} · <${hedefLink(km)}>`).join('\n')}`);
      degerSet('bkMetinX', `🎉 公式3Dプリンターセール：\n• ${kisaAd(baslikIlk, 55)}\n\n🔗 ${hedefLink(aktif)}\n#3Dプリンター`);
      degerSet('bkMetinGrup', `🎉 公式キャンペーン情報 (${tarih})：\n\n${liste}\n\n👉 詳細は最初のコメントへ 👇`);
      degerSet('bkMetinYorum', `🔗 公式キャンペーン一覧: ${hedefLink(aktif)}`);
      degerSet('bkMetinDirekt', `🎉 公式キャンペーン情報 (${tarih})\n\n${liste}\n\n👉 ${hedefLink(aktif)}`);
      degerSet('bkMetinTelegram', `🎉 公式キャンペーン (${tarih})\n\n${liste}\n\n👉 ${hedefLink(aktif)}`);
      degerSet('bkMetinWhatsApp', `🎉 *公式キャンペーン (${tarih})*\n\n${liste}\n\n👉 ${hedefLink(aktif)}`);
      xSayacGuncelle();
      return;
    }

    const trListe = kList.slice(0, 5).map((km, i) => `${i + 1}. ${km.marka} — ${km.alt}`).join('\n');
    degerSet('bkMetinDiscord', `🎉 **Resmî Marka Kampanyaları (${tarih})**\n\n${trListe}\n\n🔗 <${hedefLink(aktif)}>`);
    degerSet('bkMetinX', `🎉 Resmî 3D Baskı Kampanyaları:\n• ${kisaAd(baslikIlk, 65)}\n\n🔗 ${hedefLink(aktif)}\n#3DBaskı`);
    degerSet('bkMetinGrup', `🎉 Resmî Marka Kampanyaları (${tarih}):\n\n${trListe}\n\n👉 Linkler ilk yorumda 👇`);
    degerSet('bkMetinYorum', `🔗 Tüm resmî kampanyalar: ${hedefLink(aktif)}`);
    degerSet('bkMetinDirekt', `🎉 Resmî Marka Kampanyaları (${tarih})\n\n${trListe}\n\n👉 ${hedefLink(aktif)}`);
    degerSet('bkMetinTelegram', `🎉 Resmî Kampanyalar (${tarih})\n\n${trListe}\n\n👉 ${hedefLink(aktif)}`);
    degerSet('bkMetinWhatsApp', `🎉 *Resmî Kampanyalar (${tarih})*\n\n${trListe}\n\n👉 ${hedefLink(aktif)}`);
    xSayacGuncelle();
  }

  function kampanyaBonusuEkle({ pazarKod, p }) {
    if (aktifSablon === 'marka_kampanya' || !el('bkKampanyaUygula')?.checked) return;
    const km = kampanyaAktifSecim();
    if (!km) return;
    const siteUrl = kampanyaSayfaUrlAl(pazarKod);
    const hedefUrl = kampanyaHedefLinki(km, pazarKod);
    const ekle = (id, satir) => {
      const node = el(id);
      if (node && node.value) node.value += `\n${satir}`;
    };

    const etiketMap = {
      en: { reddit: 'Bonus Official Brand Promo:', diger: '🎉 Official Promo:' },
      fr: { reddit: 'Promo officielle du moment :', diger: '🎉 Offre officielle :' },
      ja: { reddit: '開催中の公式キャンペーン:', diger: '🎉 公式セール:' },
      tr: { reddit: 'Günün Resmî Marka Kampanyası:', diger: '🎉 Resmî Kampanya:' },
    };
    const lb = etiketMap[p.dil] || etiketMap.en;

    // Reddit gönderi gövdesine spam/ban tetikleyebilecek 2. harici linki EKLEME; yalnızca Yorum Cevabı kutusuna ekle.
    ekle('bkMetinRedditYorum', `${lb.diger} ${km.marka} — ${km.alt} (${siteUrl})`);
    ekle('bkMetinDiscord', `${lb.diger} **${km.marka}** — ${km.alt} → <${hedefUrl}>`);
    ekle('bkMetinYorum', `${lb.diger} ${km.alt} → ${hedefUrl}`);
    ekle('bkMetinDirekt', `${lb.diger} ${km.alt} → ${hedefUrl}`);
    ekle('bkMetinTelegram', `${lb.diger} ${km.alt} → ${hedefUrl}`);
    ekle('bkMetinWhatsApp', `${lb.diger} ${km.alt} → ${hedefUrl}`);

    const xNode = el('bkMetinX');
    if (xNode && xNode.value) {
      const xAday = `${xNode.value}\n🎉 ${kisaAd(km.alt, 45)}`;
      if (xAday.length <= 280) xNode.value = xAday;
    }
  }

  function metinleriGuncelle(satirlar) {
    const pazarKod = el('bkPazar').value;
    const p = pazarAyar(pazarKod);
    const tamUrl = p.tamUrl;
    const tarih = bugunTarihi(pazarKod);
    const toplam = vitrinVeri.toplam || mevcutAdaylar.length || 0;
    const kuponluSatir = satirlar.find((s) => s.kupon);
    const ilk = satirlar[0];
    const mdTemiz = (txt) => String(txt || '').replace(/\|/g, '/').trim();
    const satirFormatla = (s, i, normalEtiket) => {
      const magaza = s.magaza || s.alt.split(' · ')[0];
      const fiyatEk = s.eskiFiyat ? ` (${normalEtiket}: ${s.eskiFiyat})` : '';
      return `${i + 1}. ${s.baslik} → ${s.sag}${fiyatEk} (${s.rozet} · ${magaza})`;
    };

    const degerSet = (id, val) => {
      const node = el(id);
      if (node) node.value = val;
    };

    if (aktifSablon === 'marka_kampanya' && kampanyaListesi().length) {
      kampanyaMetinleriniUret({ satirlar, pazarKod, p, tarih, degerSet });
      return;
    }

    redditMetinleriniDoldur({ satirlar, pazarKod, p, tarih, toplam, ilk, kuponluSatir, kampanyaMod: false });

    if (p.dil === 'en') {
      const liste = satirlar.map((s, i) => satirFormatla(s, i, 'reg.')).join('\n');
      const kuponNotu = kuponluSatir
        ? `\n🎁 First order at https://shop.polymaker.com/ — ${kuponluSatir.kupon.yuzde}% OFF with code ${kuponluSatir.kupon.kodu}`
        : '';

      // Facebook
      degerSet('bkMetinGrup',
        `📊 Today's Live Filament & 3D Printer Board (${tarih}):\n\n${liste}\n\n`
        + `Checked across ${toplam} live tracked listings with real stock & shipping.${kuponNotu}\n👉 Full live board & store links in the first comment!`);
      degerSet('bkMetinYorum',
        `🔗 Live stock & price board (free, no sign-up): ${tamUrl}`
        + (kuponluSatir ? `\n🎁 Polymaker 1st order ${kuponluSatir.kupon.yuzde}% OFF code: ${kuponluSatir.kupon.kodu} → https://shop.polymaker.com/` : ''));
      degerSet('bkMetinDirekt',
        `📊 Live Filament & 3D Printer Board (${tarih})\n\n${liste}${kuponNotu ? `\n${kuponNotu}` : ''}\n\n👉 Track live drops & compare stores: ${tamUrl}`);

      // Discord
      const dcListe = satirlar.map((s, i) => `**${i + 1}.** ${s.baslik} — \`${s.sag}\` _(${s.rozet} · ${s.magaza || s.alt.split(' · ')[0]})_`).join('\n');
      degerSet('bkMetinDiscord',
        `📊 **Live Filament & 3D Printer Board (${tarih})**\n\n${dcListe}\n\n`
        + (kuponluSatir ? `🎁 **Promo:** Code \`${kuponluSatir.kupon.kodu}\` gives **${kuponluSatir.kupon.yuzde}% OFF** 1st order on <https://shop.polymaker.com/>\n` : '')
        + `✅ Only verified in-stock offers (shipping included) across ${toplam} tracked listings.\n`
        + `🔗 Full live board: <${tamUrl}>`);

      // X / Bluesky (280 char aware)
      const xHashtag = '#3DPrinting #3DPrinter #Filament';
      let xListe = satirlar.slice(0, 3).map((s) => `• ${kisaAd(s.baslik, 24)} → ${s.sag}`).join('\n');
      let xMetin = `📊 Live 3D Printing Deals (${tarih}):\n${xListe}\n\n🔗 ${tamUrl}\n${xHashtag}`;
      if (xMetin.length > 280) {
        xListe = satirlar.slice(0, 2).map((s) => `• ${kisaAd(s.baslik, 24)} → ${s.sag}`).join('\n');
        xMetin = `📊 Live 3D Printing Deals:\n${xListe}\n\n🔗 ${tamUrl}\n${xHashtag}`;
      }
      degerSet('bkMetinX', xMetin);

      // Telegram & WhatsApp
      degerSet('bkMetinTelegram',
        `📊 **Live 3D Printing Board (${tarih})**\n\n${liste}${kuponNotu ? `\n${kuponNotu}` : ''}\n\n👉 Compare all stores live: ${tamUrl}`);
      degerSet('bkMetinWhatsApp',
        `📊 *Live 3D Printing Board (${tarih})*\n\n${liste}${kuponNotu ? `\n${kuponNotu}` : ''}\n\n👉 Live board: ${tamUrl}`);

      kampanyaBonusuEkle({ pazarKod, p });
      xSayacGuncelle();
      return;
    }

    if (p.dil === 'fr') {
      const liste = satirlar.map((s, i) => satirFormatla(s, i, 'normal')).join('\n');
      const kuponNotu = kuponluSatir
        ? `\n🎁 1re commande sur https://shop.polymaker.com/ : -${kuponluSatir.kupon.yuzde}% avec le code ${kuponluSatir.kupon.kodu}`
        : '';

      degerSet('bkMetinGrup',
        `📊 Bourse Filaments & Imprimantes 3D en direct (${tarih}) :\n\n${liste}\n\n`
        + `Relevé en temps réel sur ${toplam} offres en stock (livraison comprise).${kuponNotu}\n👉 Tableau complet et liens boutiques en premier commentaire 👇`);
      degerSet('bkMetinYorum',
        `🔗 Bourse des prix en direct (gratuit, sans inscription) : ${tamUrl}`
        + (kuponluSatir ? `\n🎁 Offre 1re commande -${kuponluSatir.kupon.yuzde}% (code ${kuponluSatir.kupon.kodu}) : https://shop.polymaker.com/` : ''));
      degerSet('bkMetinDirekt',
        `📊 Bourse Filaments & Imprimantes 3D (${tarih})\n\n${liste}${kuponNotu ? `\n${kuponNotu}` : ''}\n\n👉 Comparer les prix en direct : ${tamUrl}`);

      const dcFr = satirlar.map((s, i) => `**${i + 1}.** ${s.baslik} — \`${s.sag}\` _(${s.rozet} · ${s.magaza || s.alt.split(' · ')[0]})_`).join('\n');
      degerSet('bkMetinDiscord',
        `📊 **Bourse Impression 3D (${tarih})**\n\n${dcFr}\n\n`
        + (kuponluSatir ? `🎁 Code \`${kuponluSatir.kupon.kodu}\` : **-${kuponluSatir.kupon.yuzde}%** sur <https://shop.polymaker.com/>\n` : '')
        + `🔗 Tableau complet : <${tamUrl}>`);

      let xFrListe = satirlar.slice(0, 3).map((s) => `• ${kisaAd(s.baslik, 24)} → ${s.sag}`).join('\n');
      let xFr = `📊 Bons plans Impression 3D (${tarih}) :\n${xFrListe}\n\n🔗 ${tamUrl}\n#Impression3D #Filament`;
      if (xFr.length > 280) {
        xFrListe = satirlar.slice(0, 2).map((s) => `• ${kisaAd(s.baslik, 24)} → ${s.sag}`).join('\n');
        xFr = `📊 Bons plans Impression 3D :\n${xFrListe}\n\n🔗 ${tamUrl}\n#Impression3D #Filament`;
      }
      degerSet('bkMetinX', xFr);
      degerSet('bkMetinTelegram', `📊 Bourse Impression 3D (${tarih})\n\n${liste}\n\n👉 ${tamUrl}`);
      degerSet('bkMetinWhatsApp', `📊 *Bourse Impression 3D (${tarih})*\n\n${liste}\n\n👉 ${tamUrl}`);

      kampanyaBonusuEkle({ pazarKod, p });
      xSayacGuncelle();
      return;
    }

    if (p.dil === 'ja') {
      const liste = satirlar.map((s, i) => satirFormatla(s, i, '通常')).join('\n');
      const kuponNotu = kuponluSatir
        ? `\n🎁 https://shop.polymaker.com/ 初回注文限定：コード ${kuponluSatir.kupon.kodu} で ${kuponluSatir.kupon.yuzde}% OFF`
        : '';

      degerSet('bkMetinGrup',
        `📊 本日のフィラメント＆3Dプリンター価格相場（${tarih}）：\n\n${liste}\n\n`
        + `追跡中の ${toplam} 件から在庫あり＆送料込みの最安値を抽出しました。${kuponNotu}\n👉 全リストとストアリンクは最初のコメントに掲載しています 👇`);
      degerSet('bkMetinYorum',
        `🔗 リアルタイム価格比較ボード（無料・登録不要）: ${tamUrl}`
        + (kuponluSatir ? `\n🎁 初回 ${kuponluSatir.kupon.yuzde}% OFF クーポン (${kuponluSatir.kupon.kodu}): https://shop.polymaker.com/` : ''));
      degerSet('bkMetinDirekt',
        `📊 フィラメント＆3Dプリンター価格相場（${tarih}）\n\n${liste}${kuponNotu ? `\n${kuponNotu}` : ''}\n\n👉 全ストアの価格を比較: ${tamUrl}`);

      const dcJa = satirlar.map((s, i) => `**${i + 1}.** ${s.baslik} — \`${s.sag}\` _(${s.rozet} · ${s.magaza || s.alt.split(' · ')[0]})_`).join('\n');
      degerSet('bkMetinDiscord', `📊 **本日の3Dプリント相場 (${tarih})**\n\n${dcJa}\n\n🔗 リアルタイム比較: <${tamUrl}>`);

      let xJaListe = satirlar.slice(0, 3).map((s) => `• ${kisaAd(s.baslik, 20)} → ${s.sag}`).join('\n');
      let xJa = `📊 本日の3Dプリント最安相場 (${tarih})\n${xJaListe}\n\n🔗 ${tamUrl}\n#3Dプリンター #フィラメント`;
      if (xJa.length > 280) {
        xJaListe = satirlar.slice(0, 2).map((s) => `• ${kisaAd(s.baslik, 20)} → ${s.sag}`).join('\n');
        xJa = `📊 本日の3Dプリント最安相場\n${xJaListe}\n\n🔗 ${tamUrl}\n#3Dプリンター #フィラメント`;
      }
      degerSet('bkMetinX', xJa);
      degerSet('bkMetinTelegram', `📊 本日の3Dプリント相場 (${tarih})\n\n${liste}\n\n👉 ${tamUrl}`);
      degerSet('bkMetinWhatsApp', `📊 *本日の3Dプリント相場 (${tarih})*\n\n${liste}\n\n👉 ${tamUrl}`);

      kampanyaBonusuEkle({ pazarKod, p });
      xSayacGuncelle();
      return;
    }

    // Türkçe (TR)
    const satirMetin = satirlar.map((s, i) => satirFormatla(s, i, 'normali')).join('\n');
    const trKuponNotu = kuponluSatir
      ? `\n🎁 https://shop.polymaker.com/ mağazasında ${kuponluSatir.kupon.kodu} koduyla ilk siparişte %${kuponluSatir.kupon.yuzde} indirim!`
      : '';

    let kanca = '📊 Canlı Filament & 3D Yazıcı Borsası — Günün Özeti 👇';
    if (aktifSablon === 'maliyet_borsa') {
      kanca = '🧮 Bir 3D baskı parçasının maliyeti gerçekten ne kadar tutuyor? Canlı günün PLA fiyatıyla hesapladık:';
    } else if (aktifSablon === 'en_ucuz_filament') {
      kanca = '🧵 Aynı 1 kg makaraya fazla ödemeyin — bugünün stoklu en ucuz filamentleri canlı borsada:';
    } else if (aktifSablon === 'yazici_borsasi') {
      kanca = '🖨️ Bugünün 3D Yazıcı Borsası: Stokta olan mağazalardaki en güncel fiyatlar:';
    } else if (aktifSablon === 'fark_radari') {
      kanca = '🔍 Aynı ürün, aynı gün — sadece doğru mağazayı seçerek ne kadar fark ediyor?';
    }

    degerSet('bkMetinGrup',
      `${kanca}\n\n${satirMetin}\n\n`
      + `Toplam ${toplam} takip edilen ürün arasında stoklu ve kargo dahil canlı taramadan çekildi.${trKuponNotu}\n`
      + `Canlı borsa ekranını ve mağaza linklerini ilk yoruma bıraktım 👇`);

    degerSet('bkMetinYorum',
      `Canlı Filament & 3D Yazıcı Borsası (ücretsiz, üyelik yok): ${tamUrl}`
      + (kuponluSatir ? `\n🎁 İlk sipariş %${kuponluSatir.kupon.yuzde} indirim kodu: ${kuponluSatir.kupon.kodu} → https://shop.polymaker.com/` : ''));

    degerSet('bkMetinDirekt',
      `${kanca}\n\n${satirMetin}${trKuponNotu ? `\n${trKuponNotu}` : ''}\n\n`
      + `👉 Canlı borsada tüm fiyatları gör: ${tamUrl}`);

    // Discord (TR)
    const dcTr = satirlar.map((s, i) => `**${i + 1}.** ${s.baslik} — \`${s.sag}\` _(${s.rozet} · ${s.magaza || s.alt.split(' · ')[0]})_`).join('\n');
    degerSet('bkMetinDiscord',
      `📊 **Canlı Filament & 3D Yazıcı Borsası (${tarih})**\n\n${dcTr}\n\n`
      + (kuponluSatir ? `🎁 **İlk Sipariş Kodu:** \`${kuponluSatir.kupon.kodu}\` ile <https://shop.polymaker.com/> üzerinde **%${kuponluSatir.kupon.yuzde} indirim**\n` : '')
      + `✅ Kargo dahil, yalnızca stoktaki teklifler (${toplam} takip edilen ürün).\n`
      + `🔗 Canlı borsa: <${tamUrl}>`);

    // X / Bluesky (TR)
    const xTrHashtag = '#3DBaskı #3DYazıcı #Filament';
    let xTrListe = satirlar.slice(0, 3).map((s) => `• ${kisaAd(s.baslik, 24)} → ${s.sag}`).join('\n');
    let xTr = `📊 Günün Canlı 3D Baskı Borsası (${tarih}):\n${xTrListe}\n\n🔗 ${tamUrl}\n${xTrHashtag}`;
    if (xTr.length > 280) {
      xTrListe = satirlar.slice(0, 2).map((s) => `• ${kisaAd(s.baslik, 24)} → ${s.sag}`).join('\n');
      xTr = `📊 Günün 3D Baskı Borsası:\n${xTrListe}\n\n🔗 ${tamUrl}\n${xTrHashtag}`;
    }
    degerSet('bkMetinX', xTr);

    // Telegram & WhatsApp (TR)
    degerSet('bkMetinTelegram',
      `${kanca}\n\n${satirMetin}${trKuponNotu ? `\n${trKuponNotu}` : ''}\n\n`
      + `📊 Canlı Borsa (86 mağaza, kargo dahil): ${tamUrl}`);
    degerSet('bkMetinWhatsApp',
      `*${kanca.replace(/\s*👇$/, '')}*\n\n${satirMetin}${trKuponNotu ? `\n${trKuponNotu}` : ''}\n\n`
      + `📊 Canlı Borsa: ${tamUrl}`);

    kampanyaBonusuEkle({ pazarKod, p });
    xSayacGuncelle();
  }

  function satirSeciciCiz() {
    const kap = el('bkSatirSecici');
    const sayac = el('bkSatirSayac');
    const pazarKod = el('bkPazar').value;
    const k = dilKopya(pazarKod);
    if (aktifSablon === 'marka_kampanya') {
      const n = kampanyaListesi().length;
      kap.innerHTML = `<p class="alt-not" style="margin:0">Bu şablon seçili ülkenin <b>${n} resmî marka kampanyasını</b> görsel önizlemeleriyle birlikte kart ve sosyal metne dönüştürür. Yukarıdaki kutudan öne çıkan kampanyayı seçebilirsiniz.</p>`;
      sayac.textContent = `(${n} kampanya)`;
      return;
    }
    if (aktifSablon === 'maliyet_borsa') {
      kap.innerHTML = '<p class="alt-not" style="margin:0">Bu şablon günün en ucuz canlı PLA fiyatını otomatik alıp 50 g baskı maliyet dağılımını hesaplar.</p>';
      sayac.textContent = '';
      return;
    }
    const aranan = String(el('bkSatirAra')?.value || '').trim().toLocaleLowerCase('tr-TR');
    const eslesenler = aranan
      ? mevcutAdaylar.filter((u) => `${u.ad || ''} ${u.site || ''}`.toLocaleLowerCase('tr-TR').includes(aranan))
      : mevcutAdaylar;
    const liste = eslesenler.slice(0, 80);
    if (!liste.length) {
      kap.innerHTML = `<p class="alt-not" style="margin:0">${aranan ? 'Aramayla eşleşen ürün bulunamadı.' : 'Bu kategori için canlı borsa verisi bulunamadı.'}</p>`;
      sayac.textContent = `(${seciliAnahtarlar.size}/5 seçili)`;
      return;
    }
    sayac.textContent = `(${seciliAnahtarlar.size}/5 seçili · ${eslesenler.length} ürün)`;
    kap.innerHTML = '';
    liste.forEach((u) => {
      const idx = mevcutAdaylar.indexOf(u);
      const key = urunAnahtari(u, idx >= 0 ? idx : 0);
      const etiket = document.createElement('label');
      etiket.className = 'bk-satir-oge';

      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = seciliAnahtarlar.has(key);
      cb.addEventListener('change', () => {
        if (cb.checked) {
          if (seciliAnahtarlar.size >= 5) {
            const ilk = seciliAnahtarlar.values().next().value;
            seciliAnahtarlar.delete(ilk);
          }
          seciliAnahtarlar.add(key);
        } else {
          seciliAnahtarlar.delete(key);
        }
        satirSeciciCiz();
        altVurguSenkronizeEt();
        kartCiz();
      });

      const kupon = kuponUygulaniyorMu() ? kuponBilgisi(u) : null;
      const guncelFiyat = kupon ? etkinFiyat(u) : Number(u.fiyat);

      const ad = document.createElement('span');
      ad.className = 'bk-satir-ad';
      const kargoEtiket = u.kargo ? ` · ${kargoDahilMi(u) ? u.kargo : `⚠ ${u.kargo}`}` : '';
      ad.textContent = `${u.ad} (${kupon?.host || u.site}${kargoEtiket})`;

      const gercekDus = gercekDususYuzde(u);
      const farkPct = magazaFarkYuzde(u);

      const deg = document.createElement('span');
      deg.className = 'bk-satir-deger';
      deg.textContent = paraBicimle(guncelFiyat, pazarKod);

      etiket.append(cb, ad);
      if (kupon) {
        const kb = document.createElement('span');
        kb.className = 'bk-satir-rozet kupon';
        kb.textContent = k.kuponKisa(kupon.kodu, kupon.yuzde);
        etiket.appendChild(kb);
      } else if (gercekDus > 0) {
        const rb = document.createElement('span');
        rb.className = 'bk-satir-rozet dip';
        rb.textContent = k.pct(gercekDus);
        etiket.appendChild(rb);
      } else if (u.dip || u.gercekFirsat) {
        const rb = document.createElement('span');
        rb.className = 'bk-satir-rozet dip';
        rb.textContent = k.stokluDip;
        etiket.appendChild(rb);
      } else if (farkPct >= 3) {
        const rb = document.createElement('span');
        rb.className = 'bk-satir-rozet fark';
        rb.textContent = k.farkPct(farkPct);
        etiket.appendChild(rb);
      }
      if (kupon && guncelFiyat < Number(u.fiyat)) {
        const eski = document.createElement('span');
        eski.className = 'bk-satir-eski';
        eski.textContent = paraBicimle(u.fiyat, pazarKod);
        etiket.appendChild(eski);
      }
      etiket.appendChild(deg);
      kap.appendChild(etiket);
    });
  }

  function sablonaGec(sablon, { metniDoldur = true } = {}) {
    aktifSablon = sablon;
    document.querySelectorAll('#bkSablonListesi .bk-sablon-btn').forEach((b) => {
      b.classList.toggle('aktif', b.dataset.sablon === sablon);
    });
    const p = pazarAyar(el('bkPazar').value);
    if (el('bkAltUrl')) {
      el('bkAltUrl').value = sablon === 'marka_kampanya'
        ? `baskihesap.tech${p.kampanyaYol || '/kampanyalar'}`
        : p.varsayilanUrl;
    }
    if (el('bkDiscordKanal')) {
      el('bkDiscordKanal').value = sablon === 'marka_kampanya' ? 'kampanya' : 'borsa';
    }
    mevcutAdaylar = adaylariHazirla(sablon, vitrinVeri.urunler || []);
    seciliAnahtarlar = new Set(mevcutAdaylar.slice(0, 5).map((u, i) => urunAnahtari(u, i)));
    if (metniDoldur) {
      altVurguManuel = false;
      const secilen = secilenAdaylariGetir();
      const m = sablonVarsayilanMetinleri(sablon, secilen.length ? secilen : mevcutAdaylar);
      el('bkBaslik1').value = m.b1;
      el('bkBaslik2').value = m.b2;
      el('bkAltBaslik').value = m.alt;
      el('bkAltVurgu').value = m.vurgu;
    } else {
      altVurguSenkronizeEt();
    }
    satirSeciciCiz();
    kartCiz();
  }

  function havuzlariBirlestir(yanitlar) {
    const map = new Map();
    let sonTarih = 0;
    let paraBirimi = null;
    for (const v of yanitlar) {
      if (!v || !v.ok) continue;
      if (!paraBirimi && v.paraBirimi) paraBirimi = v.paraBirimi;
      const ts = Date.parse(v.guncelleme || '') || 0;
      if (ts > sonTarih) sonTarih = ts;
      for (const u of (v.urunler || [])) {
        if (!u || !u.url || !(Number(u.fiyat) > 0) || u.stokta === false) continue;
        let temizAd = String(u.ad || '')
          .toLocaleLowerCase('tr-TR')
          .replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's')
          .replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ç/g, 'c')
          .replace(/[^a-z0-9]+/g, ' ').trim();
        if (u.kategori === 'yazici') {
          temizAd = temizAd
            .replace(/\b(?:3d\s*yazici|3d\s*printer|yazici|printer|recine|resin|fdm|msla|sla|lcd|yuksek\s*hizli|high\s*speed)\b/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
        }
        const anahtar = `${u.kategori || ''}|${temizAd}`;
        const mevcut = map.get(anahtar);
        if (!mevcut) {
          map.set(anahtar, { ...u });
          continue;
        }
        const uKargoOk = kargoDahilMi(u);
        const mKargoOk = kargoDahilMi(mevcut);
        const yeniUcuz = (uKargoOk !== mKargoOk)
          ? uKargoOk
          : (etkinFiyat(u) < etkinFiyat(mevcut));
        const pahali = yeniUcuz ? mevcut : u;
        const birlesik = yeniUcuz ? { ...u } : { ...mevcut };
        if (uKargoOk === mKargoOk && Number(pahali.fiyat) > Number(birlesik.fiyat) + 0.01 && (Number(pahali.fiyat) / Number(birlesik.fiyat)) <= 1.55) {
          if (!(Number(birlesik.ikinciFiyat) > 0) || Number(pahali.fiyat) < Number(birlesik.ikinciFiyat)) {
            birlesik.ikinciFiyat = Number(pahali.fiyat);
            birlesik.ikinciSite = pahali.site || birlesik.ikinciSite || null;
            birlesik.ikinciFark = Math.round((Number(pahali.fiyat) - Number(birlesik.fiyat)) * 100) / 100;
            birlesik.ikinciFarkYuzde = Math.round((birlesik.ikinciFark / Number(pahali.fiyat)) * 100);
          }
        }
        birlesik.dip = Boolean(mevcut.dip || u.dip);
        birlesik.gercekFirsat = Boolean(mevcut.gercekFirsat || u.gercekFirsat);
        birlesik.kupon = birlesik.kupon || u.kupon || mevcut.kupon || null;
        if ((Number(u.tasarruf) || 0) > (Number(birlesik.tasarruf) || 0)) birlesik.tasarruf = u.tasarruf;
        if ((Number(u.indirimYuzde) || 0) > (Number(birlesik.indirimYuzde) || 0)) birlesik.indirimYuzde = u.indirimYuzde;
        if (!(Number(birlesik.ikinciFark) > 0) && Number(u.ikinciFark) > 0) {
          birlesik.ikinciFiyat = u.ikinciFiyat;
          birlesik.ikinciSite = u.ikinciSite;
          birlesik.ikinciFark = u.ikinciFark;
          birlesik.ikinciFarkYuzde = u.ikinciFarkYuzde;
        }
        if (!birlesik.stokluSayisi || (Number(u.stokluSayisi) || 0) > Number(birlesik.stokluSayisi)) {
          birlesik.stokluSayisi = u.stokluSayisi || birlesik.stokluSayisi || null;
        }
        birlesik.seri = (u.seri?.length || 0) > (mevcut.seri?.length || 0) ? u.seri : mevcut.seri;
        map.set(anahtar, birlesik);
      }
    }
    const urunler = [...map.values()];
    const maxToplam = Math.max(urunler.length, ...yanitlar.map((v) => Number(v?.toplam) || 0));
    return {
      ok: urunler.length > 0,
      paraBirimi,
      guncelleme: sonTarih ? new Date(sonTarih).toISOString() : null,
      toplam: maxToplam,
      urunler,
    };
  }

  async function veriyiYukle({ dogrula = false } = {}) {
    const pazarKod = el('bkPazar').value;
    const p = pazarAyar(pazarKod);
    el('bkAltUrl').value = p.varsayilanUrl;
    el('bkDurum').textContent = dogrula
      ? 'Mağazalardan canlı stok & fiyat doğrulanıyor…'
      : 'Canlı borsa verisi çekiliyor…';
    try {
      const m = encodeURIComponent(p.market);
      const d = dogrula ? '&dogrula=1' : '';
      const istekler = [
        fetch(`/api/vitrin?limit=48&market=${m}${d}`).then((r) => (r.ok ? r.json() : null)),
        fetch(`/api/vitrin?limit=48&kategori=filament&market=${m}`).then((r) => (r.ok ? r.json() : null)),
        fetch(`/api/vitrin?limit=48&kategori=yazici&market=${m}`).then((r) => (r.ok ? r.json() : null)),
        fetch(`/api/kampanyalar?dil=${encodeURIComponent(p.dil)}`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
      ];
      const yanitlar = await Promise.all(istekler);
      kampanyaVeri = yanitlar[3] && yanitlar[3].ok
        ? yanitlar[3]
        : { ok: false, aktifIndex: -1, kampanyalar: [] };
      kampanyaArayuzuGuncelle();
      const veri = havuzlariBirlestir(yanitlar.slice(0, 3));
      if (!veri.ok) throw new Error(yanitlar[0]?.hata || 'Canlı vitrin verisi boş döndü');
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
      el(id)?.addEventListener('input', (e) => {
        if (id === 'bkAltVurgu' && e?.isTrusted) altVurguManuel = true;
        kartCiz();
      });
      el(id)?.addEventListener('change', kartCiz);
    });

    el('bkSatirAra')?.addEventListener('input', satirSeciciCiz);
    el('bkSatirSirala')?.addEventListener('change', () => sablonaGec(aktifSablon, { metniDoldur: true }));
    el('bkKuponUygula')?.addEventListener('change', () => sablonaGec(aktifSablon, { metniDoldur: true }));
    ['bkKampanyaUygula', 'bkKampanyaSec', 'bkKampanyaLinkTip'].forEach((id) => {
      el(id)?.addEventListener('change', () => {
        altVurguSenkronizeEt();
        if (aktifSablon === 'marka_kampanya') sablonaGec('marka_kampanya', { metniDoldur: true });
        else kartCiz();
      });
    });

    el('bkPazar')?.addEventListener('change', () => veriyiYukle({ dogrula: false }));
    el('bkVeriYenileBtn')?.addEventListener('click', () => veriyiYukle({ dogrula: true }));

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

    el('bkMetinX')?.addEventListener('input', xSayacGuncelle);
    el('bkRedditMod')?.addEventListener('change', kartCiz);

    el('bkDiscordGonderBtn')?.addEventListener('click', async () => {
      const btn = el('bkDiscordGonderBtn');
      const durum = el('bkDiscordGonderDurum');
      const canvas = el('bkCanvas');
      if (!btn || !canvas) return;
      btn.disabled = true;
      const eskiYazi = btn.textContent;
      btn.textContent = '⏳ Gönderiliyor…';
      try {
        const kanal = el('bkDiscordKanal')?.value || (aktifSablon === 'marka_kampanya' ? 'kampanya' : 'borsa');
        const tarih = new Date().toISOString().slice(0, 10);
        const pngBase64 = canvas.toDataURL('image/png');
        const content = el('bkMetinDiscord')?.value || '';
        const res = await fetch('/api/discord/kart-gonder', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            kanal,
            content,
            pngBase64,
            dosyaAdi: `baskihesap-${aktifSablon}-${tarih}.png`,
          }),
        });
        const veri = await res.json().catch(() => ({}));
        if (res.status === 401) {
          throw new Error('Önce /admin.html sayfasından yönetici girişi yapın.');
        }
        if (!res.ok) throw new Error(veri.hata || 'Discord gönderimi başarısız oldu.');
        if (durum) durum.textContent = '✅ PNG görsel ve metin kendi Discord kanalına başarıyla gönderildi!';
      } catch (e) {
        if (durum) durum.textContent = '❌ ' + String(e.message || e);
      } finally {
        btn.disabled = false;
        btn.textContent = eskiYazi;
      }
    });

    let aktifPlatform = 'reddit';
    const platformGec = (plat) => {
      aktifPlatform = PLATFORM_IPUCLARI[plat] ? plat : 'reddit';
      document.querySelectorAll('#bkPlatformSekmeler .bk-sekme').forEach((s) => {
        const secili = s.dataset.platform === aktifPlatform;
        s.classList.toggle('aktif', secili);
        s.setAttribute('aria-selected', secili ? 'true' : 'false');
      });
      document.querySelectorAll('.bk-platform-panel').forEach((pan) => {
        pan.classList.toggle('aktif', pan.dataset.panel === aktifPlatform);
      });
      const bilgi = PLATFORM_IPUCLARI[aktifPlatform];
      if (bilgi && el('bkPlatformIpucu')) el('bkPlatformIpucu').textContent = bilgi.ipucu;
    };

    document.querySelectorAll('#bkPlatformSekmeler .bk-sekme').forEach((btn) => {
      btn.addEventListener('click', () => platformGec(btn.dataset.platform));
    });

    el('bkOnerilenBoyutBtn')?.addEventListener('click', () => {
      const bilgi = PLATFORM_IPUCLARI[aktifPlatform];
      if (bilgi && el('bkBoyut')) {
        el('bkBoyut').value = bilgi.boyut;
        kartCiz();
      }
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
