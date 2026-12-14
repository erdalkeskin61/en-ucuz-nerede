/**
 * 🧩 Slicer Öneri API'si (2026-11-06)
 *
 * AMAÇ: Cura / Bambu Studio / OrcaSlicer / PrusaSlicer eklentileri, dilimleme
 * bittiğinde "bu baskı kaç gram, en ucuz makara hangisi" sorusunu saniyeler
 * içinde yanıtlayabilsin. Kullanıcı web sitesine gitmek zorunda kalmaz.
 *
 * UÇ: `GET /api/embed/oner?malzeme=PLA&gramaj=340&renk=Siyah&kaynak=cura`
 *
 * DÜRÜSTLÜK:
 *  - Yalnızca `radar_durum` içindeki GERÇEK stoklu filamentler kullanılır.
 *  - İstenen malzeme/renk bulunamazsa fiyat UYDURULMAZ; `status:'bulunamadi'`
 *    ve açıklayıcı `bildirimMetni` döner (slicer tarafı sessizce hiçbir şey
 *    göstermez veya "alternatif yok" der).
 *  - Malzeme ailesi katı eşleşir: PLA sorgusu PETG/ABS/TPU/PLA-CF makarası
 *    önermez (bunlar farklı malzemedir, fiyatları kıyaslanamaz).
 *
 * PERFORMANS: 60 sn'lik bellek içi önbellek + tek SQL sorgusu. Hedef < 50 ms.
 */
import { dbBaglantisi } from './store.js';
import { afiliyeLink, afiliyeAyarlari } from './afiliye.js';
import { beslemeFilamentAdaylari } from './baskiApi.js';
import { config } from './config.js';
import { slugYap } from './widget.js';
import { adapterById, adapterMarket, adapterCurrency, normalizeMarket, PAZARLAR } from './sites/index.js';
import { formatPara, formatTL } from './util.js';

/* ------------------------------------------------------------------ */
/* Yardımcılar                                                         */
/* ------------------------------------------------------------------ */

/** Türkçe katlama (malzeme/renk karşılaştırması için). */
function katla(s) {
  return String(s || '')
    .toLocaleLowerCase('tr-TR')
    .replace(/[ıİ]/g, 'i').replace(/[şŞ]/g, 's').replace(/[ğĞ]/g, 'g')
    .replace(/[üÜ]/g, 'u').replace(/[öÖ]/g, 'o').replace(/[çÇ]/g, 'c');
}

const sayi = (x) => {
  const n = Number(x);
  return Number.isFinite(n) && n > 0 ? n : null;
};
const yuvarla = (x, b = 2) => Math.round(Number(x) * 10 ** b) / 10 ** b;

/**
 * Metinden MALZEME AİLESİ çıkarır.
 *
 * Sıra önemlidir: PLA-CF, PLA'dan ÖNCE kontrol edilir (karbon fiber katkılı
 * makara düz PLA fiyatıyla kıyaslanamaz — 2 kat pahalıdır).
 *
 * @param {string} metin
 * @returns {'PLA'|'PLA-CF'|'PETG'|'ABS'|'ASA'|'TPU'|'PA'|'PC'|'RESIN'|null}
 */
export function malzemeAilesi(metin) {
  const t = katla(metin);
  if (!t) return null;
  if (/pla[\s-]*cf|karbon\s*fiber|carbon\s*fiber/.test(t)) return 'PLA-CF';
  if (/petg/.test(t)) return 'PETG';
  if (/\basa\b/.test(t)) return 'ASA';
  if (/\babs\b/.test(t)) return 'ABS';
  if (/tpu|esnek|flexible/.test(t)) return 'TPU';
  if (/naylon|nylon|\bpa\b|\bpa6\b|\bpa12\b/.test(t)) return 'PA';
  if (/\bpc\b|policarbonat|polycarbonate/.test(t)) return 'PC';
  if (/recine|resin/.test(t)) return 'RESIN';
  if (/pla/.test(t)) return 'PLA'; // pla, pla+, xpla, epla, hyper pla
  return null;
}

/** Sorgu malzemesini normalize eder (kullanıcı "PLA+" yazsa da aile PLA). */
export function malzemeNormalize(ham) {
  const a = malzemeAilesi(ham);
  if (a) return a;
  const s = String(ham || '').toUpperCase().trim();
  return s || 'PLA';
}

/** Renk niyetini normalize eder; eşleşme esnek (siyah ↔ black). */
const RENK_ESLEME = {
  siyah: ['siyah', 'black', 'karbon'],
  beyaz: ['beyaz', 'white', 'kemik', 'ivory'],
  gri: ['gri', 'grey', 'gray', 'gumus', 'silver', 'antrasit', 'acik gri', 'koyu gri'],
  kirmizi: ['kirmizi', 'red', 'crimson'],
  mavi: ['mavi', 'blue', 'lacivert', 'navy', 'cyan', 'sky'],
  yesil: ['yesil', 'green', 'nane', 'mint'],
  sari: ['sari', 'yellow'],
  turuncu: ['turuncu', 'orange', 'vibrant orange', 'peach'],
  mor: ['mor', 'purple', 'violet', 'lila', 'lavender'],
  pembe: ['pembe', 'pink', 'magenta', 'rose'],
  kahverengi: ['kahverengi', 'brown', 'wood', 'ahsap', 'bronze', 'bronz'],
  bej: ['bej', 'beige', 'krem', 'cream', 'ten', 'latte'],
  altin: ['altin', 'gold'],
  seffaf: ['seffaf', 'transparan', 'clear', 'natural', 'naturel'],
};

/** Renk adını katlar ve eş anlamlılarını döndürür. */
export function renkEsleme(renk) {
  const k = katla(renk).trim();
  if (!k) return null;
  for (const [, esler] of Object.entries(RENK_ESLEME)) {
    if (esler.some(e => k === e || k.includes(e) || e.includes(k))) return esler;
  }
  return [k];
}

/* ------------------------------------------------------------------ */
/* En ucuz filament bulma                                             */
/* ------------------------------------------------------------------ */

/**
 * Radar durumundaki STOKLU filamentlerden, istenen malzeme (ve varsa renk)
 * için en ucuz ₺/kg'yi döndürür.
 *
 * @param {{malzeme?:string, renk?:string, limit?:number}} [opts]
 * @returns {{ok:boolean, neden?:string, urun?:object, alternatifler?:number}}
 */
export function slicerFilamentBul(opts = {}) {
  const istenenAile = malzemeNormalize(opts.malzeme);
  const renkler = renkEsleme(opts.renk);
  const hedefMarket = normalizeMarket(opts.market || 'tr');
  const varsayilanPara = PAZARLAR[hedefMarket]?.currency || 'TRY';

  let satirlar = [];
  try {
    satirlar = dbBaglantisi().prepare(`
      SELECT katalog_id, urun, site, site_id, fiyat, stokta, ts, veri
      FROM radar_durum WHERE stokta = 1 ORDER BY fiyat ASC
    `).all();
  } catch {
    return { ok: false, neden: 'Veritabanı okunamadı.' };
  }

  const adaylar = [];
  const gorulen = new Set();

  for (const r of satirlar) {
    let d = null;
    try { d = JSON.parse(r.veri); } catch { continue; }
    if (!d || typeof d !== 'object') continue;
    if (String(d.kategori || '').toLowerCase() !== 'filament') continue;

    const sid = d.site_id || d.siteId || r.site_id || null;
    const adpt = sid ? adapterById(sid) : null;
    const rowMarket = normalizeMarket(d.market || (adpt ? adapterMarket(adpt) : 'tr'));
    if (rowMarket !== hedefMarket) continue;

    const fiyat = sayi(r.fiyat);
    if (!fiyat) continue;

    const ad = String(d.ad || r.urun || '').trim();
    if (!ad) continue;

    // Malzeme ailesi: başlık + ilan + kayıtlı hammadde alanı birlikte değerlendirilir.
    const aile = malzemeAilesi(`${ad} ${d.urun || ''}`)
      || malzemeAilesi(d.malzeme || '');
    if (!aile || aile !== istenenAile) continue;

    // ₺/kg ve gerçek makara gramajı: karttan ya da başlıktaki gramajdan türetilir.
    let makaraGram = sayi(d.makaraGram);
    if (!makaraGram) {
      const m = /(\d+(?:[.,]\d+)?)\s*(kg|gr|g)\b/i.exec(String(d.urun || ad));
      if (m) {
        const miktar = parseFloat(String(m[1]).replace(',', '.'));
        const gram = m[2].toLowerCase() === 'kg' ? miktar * 1000 : miktar;
        if (gram >= 100) makaraGram = gram;
      }
    }
    let tlKg = sayi(d.birimFiyat);
    if (!tlKg && makaraGram >= 100) {
      tlKg = fiyat / (makaraGram / 1000);
    }
    if (!tlKg || tlKg <= 0) continue;
    if (!makaraGram || makaraGram < 100) makaraGram = 1000;

    // Tekil ürün adı (aynı ürün farklı mağazalarda olabilir → en ucuz zaten ilk).
    const anahtar = katla(ad);
    if (gorulen.has(anahtar)) continue;
    gorulen.add(anahtar);

    const url = d.afiliyeUrl || d.hamUrl || null;
    if (!url) continue;

    // Renk uyumu (yalnızca renk istendiyse ve aday renk taşıyorsa ceza/eleme)
    const baslikKucuk = katla(`${ad} ${d.urun || ''}`);
    const renkUyum = renkler
      ? renkler.some(x => baslikKucuk.includes(x))
      : null;

    adaylar.push({
      katalogId: Number(r.katalog_id),
      ad,
      ilan: d.urun || null,
      site: d.site || null,
      siteId: sid,
      market: rowMarket,
      paraBirimi: d.paraBirimi || (adpt ? adapterCurrency(adpt) : varsayilanPara),
      fiyat: yuvarla(fiyat, 2),      // gerçek makara fiyatı
      tlKg: yuvarla(tlKg, 2),
      makaraGram: Math.round(makaraGram),
      stok: true,
      url,
      aile,
      renkUyum,
      ts: Number(r.ts) || null,
    });
  }

  const renkTamBulundu = renkler ? adaylar.some(a => a.renkUyum === true) : true;
  if (!adaylar.length || (renkler && !renkTamBulundu)) {
    const beslemeAdaylari = beslemeFilamentAdaylari({ market: hedefMarket, gorulen });
    for (const item of beslemeAdaylari) {
      const aile = malzemeAilesi(item.ad);
      if (!aile || aile !== istenenAile) continue;
      const baslikKucuk = katla(item.ad);
      const renkUyum = renkler
        ? renkler.some(x => baslikKucuk.includes(x))
        : null;
      adaylar.push({
        ...item,
        aile,
        renkUyum,
      });
    }
  }

  if (!adaylar.length) {
    return {
      ok: false,
      neden: `Stokta ${istenenAile} filament bulunamadı.`,
      aile: istenenAile,
    };
  }

  // Sıralama: renk uyumu → ₺/kg artan.
  adaylar.sort((a, b) => {
    if (renkler) {
      const ra = a.renkUyum === true ? 0 : 1;
      const rb = b.renkUyum === true ? 0 : 1;
      if (ra !== rb) return ra - rb;
    }
    return a.tlKg - b.tlKg;
  });

  const enIyi = adaylar[0];
  const enIyiMagaza = katla(enIyi.siteId || enIyi.site || '');
  const alternatifMagazalar = new Set(
    adaylar
      .slice(1)
      .map(a => katla(a.siteId || a.site || ''))
      .filter(s => s && s !== enIyiMagaza),
  ).size;
  return {
    ok: true,
    urun: enIyi,
    adaylar: adaylar.slice(0, 4),
    alternatifler: adaylar.length - 1,
    alternatifMagazalar,
    renkBulundu: renkler ? enIyi.renkUyum === true : null,
  };
}

/* ------------------------------------------------------------------ */
/* Öneri hesabı                                                       */
/* ------------------------------------------------------------------ */

/** 60 sn bellek içi önbellek (cache-control ile uyumlu). */
const ONERI_CACHE = new Map();
const ONERI_TTL_MS = 60 * 1000;

/**
 * Slicer için tam öneri yükü.
 *
 * @param {{malzeme?:string, gramaj?:number, renk?:string, kaynak?:string,
 *          tabanUrl?:string, simdi?:number}} [girdi]
 */
export function slicerOneri(girdi = {}) {
  const malzeme = malzemeNormalize(girdi.malzeme);
  const gramajHam = Number(girdi.gramaj);
  const gramaj = Number.isFinite(gramajHam) && gramajHam > 0
    ? yuvarla(gramajHam, 2)
    : null;
  const renk = String(girdi.renk || '').trim() || null;
  const kaynak = String(girdi.kaynak || '').trim().toLowerCase() || null;
  const market = normalizeMarket(girdi.market || 'tr');
  const varsayilanPara = PAZARLAR[market]?.currency || 'TRY';
  const taban = String(girdi.tabanUrl || config.publicUrl || '').replace(/\/+$/, '');

  const temel = {
    talep: { malzeme, gramaj, renk, kaynak, market },
  };

  if (!gramaj) {
    return {
      status: 'hata',
      ...temel,
      hata: 'gramaj parametresi gerekli (ör. gramaj=340)',
      enUcuz: null,
      bildirimMetni: 'Gramaj bilgisi olmadan filament ihtiyacı hesaplanamaz.',
    };
  }

  const bulunan = slicerFilamentBul({ malzeme, renk, market });
  if (!bulunan.ok) {
    return {
      status: 'bulunamadi',
      ...temel,
      hata: bulunan.neden,
      enUcuz: null,
      bildirimMetni: market === 'us'
        ? `This print needs ${gramaj} g ${malzeme}, but no stocked ${malzeme} filament was found.`
        : market === 'fr'
          ? `Cette impression nécessite ${gramaj} g de ${malzeme}, mais aucune bobine en stock n'a été trouvée.`
          : market === 'jp'
            ? `この造形には ${gramaj} g の ${malzeme} が必要ですが、在庫のあるフィラメントが見つかりません。`
            : market === 'ru'
              ? `Для этой печати требуется ${gramaj} г ${malzeme}, но катушки в наличии не найдены.`
              : market === 'it'
                ? `Questa stampa richiede ${gramaj} g di ${malzeme}, ma non è stata trovata alcuna bobina disponibile.`
                : market === 'cn'
                  ? `本次打印需要 ${gramaj} g ${malzeme}，但当前暂无现货耗材报价。`
                  : `Bu baskı ${gramaj} g ${malzeme} gerektiriyor, ancak stokta ${malzeme} filament bulunamadı.`,
    };
  }

  const sureDkHam = Number(girdi.sureDk);
  const sureDk = Number.isFinite(sureDkHam) && sureDkHam > 0 ? Math.round(sureDkHam) : null;

  const adayNesnesi = (item) => {
    const makaraGram = Number(item.makaraGram) >= 100 ? Number(item.makaraGram) : 1000;
    const parcaBasiMaliyet = yuvarla((gramaj / 1000) * item.tlKg, 2);
    const makaradanCikanAdet = Math.max(1, Math.floor(makaraGram / gramaj));
    const kalanGramaj = yuvarla(makaraGram - (gramaj % makaraGram), 1);

    let yonlendirmeLinki = item.url || null;
    if (taban && item.katalogId != null) {
      const parametreler = new URLSearchParams();
      parametreler.set('urunId', String(item.katalogId));
      if (kaynak) parametreler.set('kaynak', kaynak);
      if (renk) parametreler.set('renk', renk);
      yonlendirmeLinki = `${taban}/yonlendir?${parametreler.toString()}`;
    }
    const slug = slugYap(item.ad);
    const urunOnEk = market === 'us' ? '/en' : (market === 'fr' ? '/fr' : (market === 'jp' ? '/ja' : (market === 'ru' ? '/ru' : (market === 'it' ? '/it' : (market === 'cn' ? '/cn' : '')))));
    const karsilastirmaUrl = slug
      ? (taban ? `${taban}${urunOnEk}/urun/${slug}` : `${urunOnEk}/urun/${slug}`)
      : null;

    return {
      urunAdi: item.ad,
      ilan: item.ilan,
      magaza: item.site,
      siteId: item.siteId,
      market: item.market || market,
      paraBirimi: item.paraBirimi || varsayilanPara,
      fiyat: item.fiyat,
      tlKg: item.tlKg,
      makaraGram,
      parcaBasiMaliyet,
      makaradanCikanAdet,
      kalanGramaj,
      stok: true,
      renkUyum: renk ? item.renkUyum === true : null,
      yonlendirmeLinki,
      karsilastirmaUrl,
      hamLink: item.url,
      guncelleme: item.ts,
    };
  };

  const u = bulunan.urun;
  const enUcuz = adayNesnesi(u);
  const enIyiAlternatifler = (bulunan.adaylar || [u]).map(adayNesnesi);
  const maliyetParam = new URLSearchParams({ gramaj: String(gramaj), tlKg: String(u.tlKg) });
  if (sureDk) maliyetParam.set('sure', String(yuvarla(sureDk / 60, 2)));
  const maliyetYol = market === 'us'
    ? '/en/cost-calculator'
    : (market === 'fr' ? '/fr/calculateur-cout' : (market === 'jp' ? '/ja/cost-calculator' : (market === 'ru' ? '/ru/cost-calculator' : (market === 'it' ? '/it/cost-calculator' : (market === 'cn' ? '/cn/cost-calculator' : '/maliyet.html')))));
  const maliyetUrl = `${taban || ''}${maliyetYol}?${maliyetParam.toString()}`;
  const sepetYol = market === 'us'
    ? '/en/basket'
    : (market === 'fr' ? '/fr/panier' : (market === 'jp' ? '/ja/basket' : (market === 'ru' ? '/ru/basket' : (market === 'it' ? '/it/basket' : (market === 'cn' ? '/cn/basket' : '/sepet.html')))));
  const sepetUrl = `${taban || ''}${sepetYol}?ekle=${encodeURIComponent(u.ad)}`;

  // Baskı süresi (sureDk) biliniyorsa gerçek bölgesel tarife üzerinden tahmini elektrik payı (~120 W)
  const KWH_VARSAYILAN = { tr: 3.1, us: 0.16, fr: 0.25, jp: 31, ru: 6.0, it: 0.28, cn: 0.6 };
  const elektrikTahmini = sureDk
    ? yuvarla((sureDk / 60) * 0.12 * (KWH_VARSAYILAN[market] || 3.1), 2)
    : null;
  const toplamBaskiMaliyeti = elektrikTahmini != null
    ? yuvarla(enUcuz.parcaBasiMaliyet + elektrikTahmini, 2)
    : null;

  const renkNotu = renk
    ? (bulunan.renkBulundu ? `${renk} ` : `${renk} (muadil renk) `)
    : '';
  const fPara = (val) => ((enUcuz.paraBirimi && enUcuz.paraBirimi !== 'TRY')
    ? formatPara(val, enUcuz.paraBirimi)
    : formatTL(val));
  const bildirimMetni = market === 'us'
    ? `This print needs ${gramaj} g ${renk ? renk + ' ' : ''}${malzeme}. Cheapest at ${u.site}: ${fPara(u.fiyat)} (${fPara(enUcuz.parcaBasiMaliyet)} per part).`
    : market === 'fr'
      ? `Cette impression nécessite ${gramaj} g de ${malzeme}${renk ? ' (' + renk + ')' : ''}. Moins cher chez ${u.site} : ${fPara(u.fiyat)} (${fPara(enUcuz.parcaBasiMaliyet)} / pièce).`
      : market === 'jp'
        ? `この造形には ${gramaj} g の ${malzeme}${renk ? '（' + renk + '）' : ''} が必要です。最安値 ${u.site}: ${fPara(u.fiyat)}（1個あたり ${fPara(enUcuz.parcaBasiMaliyet)}）。`
        : market === 'ru'
          ? `Для печати требуется ${gramaj} г ${malzeme}${renk ? ' (' + renk + ')' : ''}. Выгоднее всего в ${u.site}: ${fPara(u.fiyat)} (${fPara(enUcuz.parcaBasiMaliyet)} за деталь).`
          : market === 'it'
            ? `Questa stampa richiede ${gramaj} g di ${malzeme}${renk ? ' (' + renk + ')' : ''}. Più economico da ${u.site}: ${fPara(u.fiyat)} (${fPara(enUcuz.parcaBasiMaliyet)} / pezzo).`
            : market === 'cn'
              ? `本次打印需要 ${gramaj} g ${malzeme}${renk ? '（' + renk + '）' : ''}。最低价店铺 ${u.site}：${fPara(u.fiyat)}（单件成本 ${fPara(enUcuz.parcaBasiMaliyet)}）。`
              : `Bu baskı ${gramaj} g ${renkNotu}${malzeme} gerektiriyor. `
          + `En ucuz alternatif ₺${u.fiyat.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} `
          + `ile ${u.site} mağazasında! (Parça maliyeti: ₺${enUcuz.parcaBasiMaliyet.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })})`;

  return {
    status: 'success',
    ...temel,
    enUcuz,
    enIyiAlternatifler,
    maliyetUrl,
    sepetUrl,
    elektrikTahmini,
    toplamBaskiMaliyeti,
    alternatifSayisi: bulunan.alternatifler || 0,
    alternatifMagazaSayisi: bulunan.alternatifMagazalar || 0,
    bildirimMetni,
  };
}

/**
 * Önbellekli öneri (60 sn).
 * Anahtar: malzeme|gramaj|renk|kaynak
 */
export function slicerOneriOnbellekli(girdi = {}) {
  const malzeme = malzemeNormalize(girdi.malzeme);
  const gramaj = Number(girdi.gramaj) > 0 ? Number(girdi.gramaj) : null;
  const renk = String(girdi.renk || '').trim() || '';
  const kaynak = String(girdi.kaynak || '').trim().toLowerCase();
  const sureDk = Number(girdi.sureDk) > 0 ? Math.round(Number(girdi.sureDk)) : '';
  const market = normalizeMarket(girdi.market || 'tr');
  const tabanKey = String(girdi.tabanUrl || '').trim().replace(/\/+$/, '');
  const anahtar = `${market}|${malzeme}|${gramaj ?? ''}|${katla(renk)}|${kaynak}|${sureDk}|${tabanKey}`;
  const simdi = Number.isFinite(girdi.simdi) ? girdi.simdi : Date.now();

  const kayit = ONERI_CACHE.get(anahtar);
  if (kayit && simdi - kayit.ts < ONERI_TTL_MS) {
    return { ...kayit.veri, onbellek: true };
  }

  const veri = slicerOneri({ ...girdi, tabanUrl: girdi.tabanUrl });
  ONERI_CACHE.set(anahtar, { ts: simdi, veri });
  if (ONERI_CACHE.size > 500) {
    const ilk = ONERI_CACHE.keys().next().value;
    ONERI_CACHE.delete(ilk);
  }
  return veri;
}

/** Test/teşhis: önbelleği temizler. */
export function slicerOnbellekTemizle() {
  ONERI_CACHE.clear();
}

/* ------------------------------------------------------------------ */
/* Express bağlama                                                    */
/* ------------------------------------------------------------------ */

/** CORS başlıkları — slicer'lar tarayıcı dışından ve tarayıcıdan çağırabilir. */
function corsBasliklari(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Max-Age', '86400');
}

/** Express uçlarını bağlar. */
export function slicerApiBagla(app) {
  // Preflight (tarayıcı tabanlı eklentiler için)
  app.options('/api/embed/oner', (req, res) => {
    corsBasliklari(res);
    res.status(204).end();
  });

  app.get('/api/embed/oner', (req, res) => {
    try {
      corsBasliklari(res);
      const envPublic = String(process.env.PUBLIC_URL || '').trim().replace(/\/+$/, '');
      const istekHost = req.get('host');
      const istekProto = (req.get('x-forwarded-proto') || req.protocol || 'http').split(',')[0].trim();
      const tabanUrl = envPublic || (istekHost ? `${istekProto}://${istekHost}` : config.publicUrl);
      const veri = slicerOneriOnbellekli({
        malzeme: req.query.malzeme,
        gramaj: req.query.gramaj,
        renk: req.query.renk,
        kaynak: req.query.kaynak,
        sureDk: req.query.sureDk,
        market: req.query.market,
        tabanUrl,
      });
      // 60 sn tarayıcı önbelleği (spec) + biraz bayat kullanım payı.
      res.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=120');
      // Gramaj eksikse 400 ver — sessizce "0 TL" dönmek yanıltıcı olurdu.
      if (veri.status === 'hata') return res.status(400).json(veri);
      res.json(veri);
    } catch (e) {
      corsBasliklari(res);
      res.status(500).json({
        status: 'hata',
        hata: String(e.message || e).slice(0, 200),
        enUcuz: null,
        bildirimMetni: 'Öneri alınamadı.',
      });
    }
  });
}
