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
    tr: { market: 'tr', dil: 'tr', locale: 'tr-TR', currency: 'TRY', varsayilanUrl: 'baskihesap.tech/borsa', tamUrl: 'https://baskihesap.tech/borsa', magazaSayi: '81 MAĞAZA', varsayilanKg: 575, amortisman: 12.4, kwhBirim: 2.6 },
    us: { market: 'us', dil: 'en', locale: 'en-US', currency: 'USD', varsayilanUrl: 'baskihesap.tech/en', tamUrl: 'https://baskihesap.tech/en', magazaSayi: '42+ STORES', varsayilanKg: 18, amortisman: 0.45, kwhBirim: 0.16 },
    fr: { market: 'fr', dil: 'fr', locale: 'fr-FR', currency: 'EUR', varsayilanUrl: 'baskihesap.tech/fr', tamUrl: 'https://baskihesap.tech/fr', magazaSayi: '23+ BOUTIQUES', varsayilanKg: 18, amortisman: 0.42, kwhBirim: 0.25 },
    eu: { market: 'eu', dil: 'en', locale: 'de-DE', currency: 'EUR', varsayilanUrl: 'baskihesap.tech/en', tamUrl: 'https://baskihesap.tech/en', magazaSayi: '15+ EU STORES', varsayilanKg: 18, amortisman: 0.42, kwhBirim: 0.25 },
    jp: { market: 'jp', dil: 'ja', locale: 'ja-JP', currency: 'JPY', varsayilanUrl: 'baskihesap.tech/ja', tamUrl: 'https://baskihesap.tech/ja', magazaSayi: '12+ ストア', varsayilanKg: 2600, amortisman: 65, kwhBirim: 31 },
  };

  const DIZELER = {
    tr: {
      ustRozet: 'BASKI HESAP · CANLI BORSA',
      urunBirim: (n) => `${n} ÜRÜN`,
      kpi1: 'TARANAN MAĞAZA',
      kpi2: '#1 EN AVANTAJLI',
      kpi3: 'EN YÜKSEK MAĞAZA FARKI',
      kpi3Dusus: 'EN YÜKSEK GERÇEK DÜŞÜŞ',
      canliStok: 'CANLI STOK',
      stokluDip: 'STOKLU DİP',
      enDip: (d) => `EN DİP · -%${d}`,
      dusus: (d) => `-%${d} DÜŞÜŞ`,
      farkKisa: (d) => `%${d} MAĞAZA FARKI`,
      fark: (para, d) => `${para} FARK (${d ? `%${d}` : 'STOKLU'})`,
      pct: (d) => `-%${d}`,
      farkPct: (d) => `%${d} fark`,
      altSlogan: 'STOKLU · KARGO DAHİL · ÜCRETSİZ →',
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
      kpi3: 'TOP STORE SPREAD',
      kpi3Dusus: 'TOP REAL DROP TODAY',
      canliStok: 'IN STOCK',
      stokluDip: 'LOWEST SEEN',
      enDip: (d) => `LOWEST · -${d}%`,
      dusus: (d) => `-${d}% DROP`,
      farkKisa: (d) => `${d}% STORE SPREAD`,
      fark: (para, d) => `SAVE ${para} (${d ? `${d}%` : 'IN STOCK'})`,
      pct: (d) => `-${d}%`,
      farkPct: (d) => `${d}% spread`,
      altSlogan: 'IN STOCK · SHIPPING INCLUDED · FREE →',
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
      kpi3: 'ÉCART MAX BOUTIQUES',
      kpi3Dusus: 'PLUS FORTE BAISSE RÉELLE',
      canliStok: 'EN STOCK',
      stokluDip: 'PRIX PLANCHER',
      enDip: (d) => `PLANCHER · -${d} %`,
      dusus: (d) => `-${d} % BAISSE`,
      farkKisa: (d) => `ÉCART ${d} %`,
      fark: (para, d) => `ÉCONOMIE ${para} (${d ? `${d} %` : 'EN STOCK'})`,
      pct: (d) => `-${d} %`,
      farkPct: (d) => `écart ${d} %`,
      altSlogan: 'EN STOCK · LIVRAISON INCLUSE · GRATUIT →',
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
      kpi3: '最大店舗価格差',
      kpi3Dusus: '本日の実値下がり率',
      canliStok: '在庫あり',
      stokluDip: '最安値更新',
      enDip: (d) => `最安 · -${d}%`,
      dusus: (d) => `-${d}% 値下がり`,
      farkKisa: (d) => `店舗差 ${d}%`,
      fark: (para, d) => `${para} 差 (${d ? `${d}%` : '在庫あり'})`,
      pct: (d) => `-${d}%`,
      farkPct: (d) => `店舗差 ${d}%`,
      altSlogan: '在庫あり · 送料込み · 無料比較 →',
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
  let mevcutAdaylar = [];
  let seciliAnahtarlar = new Set();
  let altVurguManuel = false;

  const el = (id) => document.getElementById(id);
  const pazarAyar = (pazarKod = el('bkPazar').value) => PAZAR_AYARLARI[pazarKod] || PAZAR_AYARLARI.tr;
  const dilKopya = (pazarKod = el('bkPazar').value) => DIZELER[pazarAyar(pazarKod).dil] || DIZELER.en;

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

  /** Stokta olan mağazalar arasındaki gerçek fiyat makası (%) — "düşüş" değildir. */
  function magazaFarkYuzde(u) {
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
      + (Number(u.tasarruf) > 0 ? 6 : 0)
      + kuponBonus;
    return baz > 0 ? baz + anaKatBonus : 0;
  }

  function adaylariHazirla(sablon, urunler) {
    const stoklu = (urunler || []).filter((u) => u && Number(u.fiyat) > 0 && u.stokta !== false);
    const siralama = el('bkSatirSirala')?.value || 'sablon';
    let sonuc;
    if (sablon === 'en_ucuz_filament' || sablon === 'maliyet_borsa') {
      sonuc = stoklu.filter(gercekMakaraMi);
      if (siralama === 'firsat') {
        sonuc.sort((a, b) => (firsatGucu(b) - firsatGucu(a)) || (etkinFiyat(a) - etkinFiyat(b)));
      } else {
        sonuc.sort((a, b) => etkinFiyat(a) - etkinFiyat(b));
      }
      return sonuc;
    }
    if (sablon === 'yazici_borsasi') {
      sonuc = stoklu.filter((u) => u.kategori === 'yazici');
      if (siralama === 'ucuz') {
        sonuc.sort((a, b) => etkinFiyat(a) - etkinFiyat(b));
      } else if (siralama === 'firsat') {
        sonuc.sort((a, b) => (firsatGucu(b) - firsatGucu(a)) || (etkinFiyat(a) - etkinFiyat(b)));
      } else {
        sonuc.sort((a, b) => (firsatGucu(b) - firsatGucu(a)) || (etkinFiyat(a) - etkinFiyat(b)));
      }
      return sonuc;
    }
    if (sablon === 'fark_radari') {
      sonuc = stoklu.filter((u) => Number(u.tasarruf) > 0 && magazaFarkYuzde(u) >= 3);
      if (siralama === 'ucuz') {
        sonuc.sort((a, b) => etkinFiyat(a) - etkinFiyat(b));
      } else {
        sonuc.sort((a, b) => (Number(b.tasarruf || 0) - Number(a.tasarruf || 0)) || (magazaFarkYuzde(b) - magazaFarkYuzde(a)));
      }
      return sonuc;
    }
    sonuc = [...stoklu];
    if (siralama === 'ucuz') {
      sonuc.sort((a, b) => etkinFiyat(a) - etkinFiyat(b));
    } else {
      const firsatlilar = sonuc.filter((u) => firsatGucu(u) > 0);
      if (firsatlilar.length >= 5) sonuc = firsatlilar;
      sonuc.sort((a, b) => (firsatGucu(b) - firsatGucu(a)) || (etkinFiyat(a) - etkinFiyat(b)));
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
          ? `#1 Today: ${kisaAd(ilk.ad, 24)} → ${paraBicimle(ilkFiyat, pazarKod)} (${ilkSite}${ilkEk})`
          : 'Live market tracking updated daily — free, no sign-up',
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
          ? `#1 du jour : ${kisaAd(ilk.ad, 22)} → ${paraBicimle(ilkFiyat, pazarKod)} (${ilkSite}${ilkEk})`
          : 'Suivi quotidien gratuit des prix en stock — sans inscription',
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
          ? `本日の最安: ${kisaAd(ilk.ad, 20)} → ${paraBicimle(ilkFiyat, pazarKod)} (${ilkSite}${ilkEk})`
          : '毎日更新のリアルタイム価格比較 — 登録不要・無料',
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
      return {
        b1: 'MAĞAZA FARKI RADARI',
        b2: 'AYNI ÜRÜNE FAZLA ÖDEME',
        alt: `${tarih} · Aynı stoklu üründe mağazalar arası gerçek fiyat makası`,
        vurgu: ilk && Number(ilk.tasarruf) > 0
          ? `${kisaAd(ilk.ad, 24)}: Doğru mağazada ${paraBicimle(ilk.tasarruf, pazarKod)} daha ucuz`
          : 'Sahte indirim değil — mağazalar arası net fiyat farkı',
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
      const tasarruf = Number(u.tasarruf);
      const kargo = u.kargo && !/bilinmiyor|unknown|inconnue|不明/i.test(u.kargo) ? ` · ${u.kargo}` : '';
      const magazaEtiket = kupon?.host || u.site;
      const sag = paraBicimle(fiyat, pazarKod);
      const eskiFiyat = kupon && fiyat < normalFiyat ? paraBicimle(normalFiyat, pazarKod) : '';
      let rozet = '';
      if (kupon) {
        rozet = k.kuponRozet(kupon.kodu, kupon.yuzde);
      } else if (aktifSablon === 'fark_radari' && tasarruf > 0 && farkPct >= 3) {
        rozet = k.fark(paraBicimle(tasarruf, pazarKod), farkPct);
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
        alt: `${magazaEtiket}${kargo}`,
        sag,
        eskiFiyat,
        kupon,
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
    const dikey = H > 1100;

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

    // 2. Üst canlı borsa durum barı (dile göre tam uyumlu)
    const toplam = vitrinVeri.toplam || mevcutAdaylar.length || 0;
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
    const baslik1 = el('bkBaslik1').value || k.ustRozet;
    const baslik2 = el('bkBaslik2').value || '';
    const altBaslik = el('bkAltBaslik').value || '';
    const altVurgu = el('bkAltVurgu').value || '';
    const altUrl = el('bkAltUrl').value || pa.varsayilanUrl;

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

    // 4. Mini Borsa KPI Şeridi (3 kutu — dile tam uyumlu)
    const kpiY = dikey ? 266 : 234;
    const kpiH = dikey ? 74 : 62;
    const kpiGap = 14;
    const kpiW = (icerikW - kpiGap * 2) / 3;
    const maxDus = Math.max(0, ...mevcutAdaylar.slice(0, 12).map((u) => gercekDususYuzde(u)));
    const maxFark = Math.max(0, ...mevcutAdaylar.slice(0, 12).map((u) => magazaFarkYuzde(u)));
    const enUcuzF = satirlar[0]?.sag || '—';
    const gosterDususKpi = aktifSablon !== 'fark_radari' && maxDus > 0;
    const kpiVeri = [
      { etiket: k.kpi1, deger: pa.magazaSayi },
      { etiket: k.kpi2, deger: enUcuzF },
      {
        etiket: gosterDususKpi ? k.kpi3Dusus : k.kpi3,
        deger: gosterDususKpi ? k.pct(maxDus) : (maxFark > 0 ? `%${maxFark}` : k.canliStok),
      },
    ];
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
    const altBantH = 92;
    const listeBasY = kpiY + kpiH + (dikey ? 22 : 16);
    const listeBitY = H - altBantH - (dikey ? 86 : 70);
    const kartAdet = Math.max(1, satirlar.length);
    const kartGap = dikey ? 14 : 10;
    const kartH = Math.min(dikey ? 142 : 104, (listeBitY - listeBasY - kartGap * (kartAdet - 1)) / kartAdet);

    satirlar.forEach((s, idx) => {
      const cy = listeBasY + idx * (kartH + kartGap);
      const birinci = idx === 0;

      ctx.fillStyle = birinci ? p.kartBirinci : p.kart;
      ctx.strokeStyle = birinci ? p.kartBirinciKenar : p.kartKenar;
      ctx.lineWidth = birinci ? 2.5 : 1.5;
      yuvarlakDikdortgen(ctx, padX, cy, icerikW, kartH, 14);
      ctx.fill();
      ctx.stroke();

      const siraBoy = dikey ? 46 : 38;
      const siraX = padX + 18;
      const siraY = cy + (kartH - siraBoy) / 2;
      ctx.fillStyle = birinci ? p.siraBirinciBg : p.siraBg;
      yuvarlakDikdortgen(ctx, siraX, siraY, siraBoy, siraBoy, 10);
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `900 ${dikey ? 22 : 18}px Inter, system-ui, sans-serif`;
      ctx.fillStyle = birinci ? p.siraBirinciYazi : p.siraYazi;
      ctx.fillText(`#${idx + 1}`, siraX + siraBoy / 2, siraY + siraBoy / 2 + 1);

      const sagX = W - padX - 20;
      const fiyatY = cy + (dikey ? 48 : 38);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'alphabetic';
      ctx.font = `900 ${dikey ? 34 : 28}px Inter, system-ui, sans-serif`;
      const sagW = ctx.measureText(s.sag).width;
      ctx.fillStyle = birinci ? p.fiyatBirinci : p.fiyatYazi;
      ctx.fillText(s.sag, sagX, fiyatY);

      let sagUstSolSinir = sagX - sagW - 18;
      if (s.eskiFiyat) {
        ctx.font = `600 ${dikey ? 19 : 16}px Inter, system-ui, sans-serif`;
        const eskiW = ctx.measureText(s.eskiFiyat).width;
        const eskiSagX = sagX - sagW - 10;
        ctx.fillStyle = p.altMetin;
        ctx.fillText(s.eskiFiyat, eskiSagX, fiyatY - 1);
        ctx.strokeStyle = p.altMetin;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(eskiSagX - eskiW - 2, fiyatY - (dikey ? 7 : 6));
        ctx.lineTo(eskiSagX + 2, fiyatY - (dikey ? 7 : 6));
        ctx.stroke();
        sagUstSolSinir = eskiSagX - eskiW - 18;
      }

      ctx.font = `800 ${dikey ? 16 : 14}px Inter, system-ui, sans-serif`;
      const rozetW = Math.min(310, Math.max(96, Math.ceil(ctx.measureText(s.rozet).width) + 24));
      const rozetH = dikey ? 28 : 24;
      const rozetX = sagX - rozetW;
      const rozetY = cy + kartH - rozetH - (dikey ? 18 : 13);
      ctx.fillStyle = s.uyari ? p.deltaUyariBg : p.deltaBg;
      yuvarlakDikdortgen(ctx, rozetX, rozetY, rozetW, rozetH, rozetH / 2);
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = s.uyari ? p.deltaUyariYazi : p.deltaYazi;
      ctx.fillText(sigdirMetin(ctx, s.rozet, rozetW - 10), rozetX + rozetW / 2, rozetY + rozetH / 2 + 1);

      const sparkW = dikey ? 92 : 76;
      if (s.seri && kartH >= 96) {
        sparklineCiz(ctx, s.seri, rozetX - sparkW - 14, rozetY - 6, sparkW, rozetH + 6, p.sparkCizgi, p.sparkAlt);
      }

      const metinX = siraX + siraBoy + 16;
      const maxAltW = Math.max(200, rozetX - (s.seri ? sparkW + 28 : 18) - metinX);
      const maxBaslikW = Math.max(200, Math.min(maxAltW, sagUstSolSinir - metinX));
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.font = `800 ${dikey ? 25 : 22}px Inter, system-ui, sans-serif`;
      ctx.fillStyle = p.baslik1;
      ctx.fillText(sigdirMetin(ctx, s.baslik, maxBaslikW), metinX, cy + (dikey ? 46 : 38));

      ctx.font = `600 ${dikey ? 18 : 16}px Inter, system-ui, sans-serif`;
      ctx.fillStyle = p.altMetin;
      ctx.fillText(sigdirMetin(ctx, s.alt, maxAltW), metinX, cy + kartH - (dikey ? 22 : 16));
    });

    // 6. Alt özet cümlesi
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 ${dikey ? 23 : 20}px Inter, system-ui, sans-serif`;
    ctx.fillStyle = p.baslik1;
    ctx.fillText(sigdirMetin(ctx, altVurgu, icerikW), W / 2, H - altBantH - (dikey ? 46 : 36));

    // 7. İmza Alt URL Bandı (dile tam uyumlu)
    ctx.fillStyle = p.altBant;
    ctx.fillRect(0, H - altBantH, W, altBantH);
    ctx.fillStyle = p.altBantCizgi;
    ctx.fillRect(0, H - altBantH, W, 4);

    ctx.textAlign = 'left';
    ctx.font = '900 32px Inter, system-ui, sans-serif';
    ctx.fillStyle = p.altBantYazi;
    ctx.fillText(sigdirMetin(ctx, altUrl, icerikW * 0.48), padX, H - altBantH / 2 + 2);

    ctx.textAlign = 'right';
    ctx.font = '700 19px Inter, system-ui, sans-serif';
    ctx.fillStyle = p.altBantVurgu;
    ctx.fillText(sigdirMetin(ctx, k.altSlogan, icerikW * 0.50), W - padX, H - altBantH / 2 + 2);

    metinleriGuncelle(satirlar);
  }

  function metinleriGuncelle(satirlar) {
    const pazarKod = el('bkPazar').value;
    const p = pazarAyar(pazarKod);
    const tamUrl = p.tamUrl;
    const toplam = vitrinVeri.toplam || mevcutAdaylar.length || 0;
    const kuponluSatir = satirlar.find((s) => s.kupon);
    const satirFormatla = (s, i, normalEtiket) => {
      const magaza = s.alt.split(' · ')[0];
      const fiyatEk = s.eskiFiyat ? ` (${normalEtiket}: ${s.eskiFiyat})` : '';
      return `${i + 1}. ${s.baslik} → ${s.sag}${fiyatEk} (${s.rozet} · ${magaza})`;
    };

    if (p.dil === 'en') {
      const liste = satirlar.map((s, i) => satirFormatla(s, i, 'reg.')).join('\n');
      const kuponNotu = kuponluSatir
        ? `\n🎁 First order at https://shop.polymaker.com/ — ${kuponluSatir.kupon.yuzde}% OFF with code ${kuponluSatir.kupon.kodu}`
        : '';
      el('bkMetinGrup').value =
        `📊 Today's Live Filament & 3D Printer Board (${bugunTarihi(pazarKod)}):\n\n${liste}\n\n`
        + `Checked across ${toplam} live tracked listings with real stock & shipping.${kuponNotu}\n👉 Full live board & store links in the first comment!`;
      el('bkMetinYorum').value =
        `🔗 Live stock & price board (free, no sign-up): ${tamUrl}`
        + (kuponluSatir ? `\n🎁 Polymaker 1st order ${kuponluSatir.kupon.yuzde}% OFF code: ${kuponluSatir.kupon.kodu} → https://shop.polymaker.com/` : '');
      el('bkMetinDirekt').value =
        `📊 Live Filament & 3D Printer Board (${bugunTarihi(pazarKod)})\n\n${liste}${kuponNotu ? `\n${kuponNotu}` : ''}\n\n👉 Track live drops & compare stores: ${tamUrl}`;
      return;
    }

    if (p.dil === 'fr') {
      const liste = satirlar.map((s, i) => satirFormatla(s, i, 'normal')).join('\n');
      const kuponNotu = kuponluSatir
        ? `\n🎁 1re commande sur https://shop.polymaker.com/ : -${kuponluSatir.kupon.yuzde}% avec le code ${kuponluSatir.kupon.kodu}`
        : '';
      el('bkMetinGrup').value =
        `📊 Bourse Filaments & Imprimantes 3D en direct (${bugunTarihi(pazarKod)}) :\n\n${liste}\n\n`
        + `Relevé en temps réel sur ${toplam} offres en stock (livraison comprise).${kuponNotu}\n👉 Tableau complet et liens boutiques en premier commentaire 👇`;
      el('bkMetinYorum').value =
        `🔗 Bourse des prix en direct (gratuit, sans inscription) : ${tamUrl}`
        + (kuponluSatir ? `\n🎁 Offre 1re commande -${kuponluSatir.kupon.yuzde}% (code ${kuponluSatir.kupon.kodu}) : https://shop.polymaker.com/` : '');
      el('bkMetinDirekt').value =
        `📊 Bourse Filaments & Imprimantes 3D (${bugunTarihi(pazarKod)})\n\n${liste}${kuponNotu ? `\n${kuponNotu}` : ''}\n\n👉 Comparer les prix en direct : ${tamUrl}`;
      return;
    }

    if (p.dil === 'ja') {
      const liste = satirlar.map((s, i) => satirFormatla(s, i, '通常')).join('\n');
      const kuponNotu = kuponluSatir
        ? `\n🎁 https://shop.polymaker.com/ 初回注文限定：コード ${kuponluSatir.kupon.kodu} で ${kuponluSatir.kupon.yuzde}% OFF`
        : '';
      el('bkMetinGrup').value =
        `📊 本日のフィラメント＆3Dプリンター価格相場（${bugunTarihi(pazarKod)}）：\n\n${liste}\n\n`
        + `追跡中の ${toplam} 件から在庫あり＆送料込みの最安値を抽出しました。${kuponNotu}\n👉 全リストとストアリンクは最初のコメントに掲載しています 👇`;
      el('bkMetinYorum').value =
        `🔗 リアルタイム価格比較ボード（無料・登録不要）: ${tamUrl}`
        + (kuponluSatir ? `\n🎁 初回 ${kuponluSatir.kupon.yuzde}% OFF クーポン (${kuponluSatir.kupon.kodu}): https://shop.polymaker.com/` : '');
      el('bkMetinDirekt').value =
        `📊 フィラメント＆3Dプリンター価格相場（${bugunTarihi(pazarKod)}）\n\n${liste}${kuponNotu ? `\n${kuponNotu}` : ''}\n\n👉 全ストアの価格を比較: ${tamUrl}`;
      return;
    }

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

    el('bkMetinGrup').value =
      `${kanca}\n\n${satirMetin}\n\n`
      + `Toplam ${toplam} takip edilen ürün arasında stoklu ve kargo dahil canlı taramadan çekildi.${trKuponNotu}\n`
      + `Canlı borsa ekranını ve mağaza linklerini ilk yoruma bıraktım 👇`;

    el('bkMetinYorum').value =
      `Canlı Filament & 3D Yazıcı Borsası (ücretsiz, üyelik yok): ${tamUrl}`
      + (kuponluSatir ? `\n🎁 İlk sipariş %${kuponluSatir.kupon.yuzde} indirim kodu: ${kuponluSatir.kupon.kodu} → https://shop.polymaker.com/` : '');

    el('bkMetinDirekt').value =
      `${kanca}\n\n${satirMetin}${trKuponNotu ? `\n${trKuponNotu}` : ''}\n\n`
      + `👉 Canlı borsada tüm fiyatları gör: ${tamUrl}`;
  }

  function satirSeciciCiz() {
    const kap = el('bkSatirSecici');
    const sayac = el('bkSatirSayac');
    const pazarKod = el('bkPazar').value;
    const k = dilKopya(pazarKod);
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
      ad.textContent = `${u.ad} (${kupon?.host || u.site})`;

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
        const anahtar = `${u.kategori || ''}|${String(u.ad || '').toLocaleLowerCase('tr-TR').replace(/[^a-z0-9çğıöşü]+/g, ' ').trim()}`;
        const mevcut = map.get(anahtar);
        if (!mevcut) {
          map.set(anahtar, { ...u });
          continue;
        }
        const yeniUcuz = etkinFiyat(u) < etkinFiyat(mevcut);
        const birlesik = yeniUcuz ? { ...u } : { ...mevcut };
        birlesik.dip = Boolean(mevcut.dip || u.dip);
        birlesik.gercekFirsat = Boolean(mevcut.gercekFirsat || u.gercekFirsat);
        birlesik.kupon = birlesik.kupon || u.kupon || mevcut.kupon || null;
        if ((Number(u.tasarruf) || 0) > (Number(birlesik.tasarruf) || 0)) birlesik.tasarruf = u.tasarruf;
        if ((Number(u.indirimYuzde) || 0) > (Number(birlesik.indirimYuzde) || 0)) birlesik.indirimYuzde = u.indirimYuzde;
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
      ];
      const yanitlar = await Promise.all(istekler);
      const veri = havuzlariBirlestir(yanitlar);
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
