/**
 * 🔍 Arama önerileri (typeahead v2 — canlı katalog fiyatlı) — 2026-12-10
 *
 * Kaynaklar (hepsi YEREL, ağ isteği yok):
 *  1) Popüler 3D yazıcı / filament / reçine modelleri (bölgeye duyarlı + canlı fiyatla zenginleştirilmiş)
 *  2) Canlı 44.500+ ürünlük yerel katalog indeksi (`katalog_urunleri` — gerçek fiyat, mağaza, ₺/kg, görsel)
 *  3) Kayıtlı arama geçmişi (`history`), takip edilen ürünler (`tracked`) ve taranmış başlıklar (`snapshot`)
 *
 * Performans:
 *  • Katalog ve dinamik kaynaklar önceden tokenize edilip bellekte önbelleklenir.
 *  • Sorgu sırasında yalnızca bellek içi dizi puanlanır → ısınmış ortalama < 3 ms.
 *
 * DÜRÜSTLÜK: öneri metinleri ve fiyatlar uydurulmaz; yalnızca gerçek katalog,
 * geçmiş/takip kayıtları veya tanımlı popüler 3D ürün listesinden gelir.
 */
import { getHistory, getTracked, dbBaglantisi } from './store.js';
import {
  detectSite, adapterById, adapterMarket, marketSiteIds, taramaMarketSiteIds, normalizeMarket, PAZARLAR,
} from './sites/index.js';
import { temizBaslik, kelimeEsAnlamlari, tamGenislikFold } from './katalogSync.js';
import { yazimDuzelt, butceCikar } from './urunArama.js';
import { bolgeDisiEtiketMi } from './pipeline.js';
import { birimFiyatHesapla } from './birimFiyat.js';
import { parcaMi } from './util.js';

/** Gerçek, yaygın 3D baskı ürün adları (TR varsayılan statik öneri havuzu). */
export const POPULER_URUNLER = Object.freeze([
  // 3D yazıcılar (FDM) — adlar ÜRÜN TÜRÜYLE yazılır: typeahead satırı tek başına
  // anlaşılır olsun ve kategori ikonu (🖨️) doğru çıksın.
  'Bambu Lab P1S 3D Yazıcı',
  'Bambu Lab A1 Mini 3D Yazıcı',
  'Bambu Lab A1 3D Yazıcı',
  'Bambu Lab A1 Combo 3D Yazıcı',
  'Bambu Lab P2S Combo 3D Yazıcı',
  'Bambu Lab A2L Combo 3D Yazıcı',
  'Bambu Lab X1-Carbon 3D Yazıcı',
  'Bambu Lab H2D 3D Yazıcı',
  'Creality K1 Max 3D Yazıcı',
  'Creality K1C 3D Yazıcı',
  'Creality K2 Plus Combo 3D Yazıcı',
  'Creality Ender 3 V3 3D Yazıcı',
  'Anycubic Kobra 2 3D Yazıcı',
  'Anycubic Kobra 2 Pro 3D Yazıcı',
  'Anycubic Kobra S1 Combo 3D Yazıcı',
  'Elegoo Neptune 4 Pro 3D Yazıcı',
  'Elegoo Centauri Carbon 3D Yazıcı',
  'Prusa MK4S 3D Yazıcı',
  'Qidi Plus 4 3D Yazıcı',
  'Flashforge Adventurer 5M Pro 3D Yazıcı',
  // Reçine yazıcılar
  'Elegoo Saturn 4 Ultra 16K 3D Yazıcı',
  'Elegoo Saturn 4 Ultra 3D Yazıcı',
  'Elegoo Mars 5 Ultra 3D Yazıcı',
  'Anycubic Photon Mono M7 Pro 3D Yazıcı',
  // Filamentler — marka + seri + renk + gramaj
  'eSun PLA+ Beyaz 1kg',
  'eSun PLA+ Siyah 1kg',
  'eSun ePLA-HS High Speed Siyah 1kg',
  'eSun PETG 1kg',
  'eSun TPU 95A 1kg',
  'Porima xPLA Filament 1kg',
  'Porima PLA Filament Beyaz 1kg',
  'Porima PLA Filament Siyah 1kg',
  'Porima PLA Filament Ten 1kg',
  'Porima Eco PLA Filament 1kg',
  'Porima PLA Premium Filament 1kg',
  'Porima PETG Filament 1kg',
  'Porima ABS Filament 1kg',
  'Porima Hyper PLA+ Filament 1kg',
  'Porima Silk PLA Filament 1kg',
  'Microzey PLA Filament 1kg',
  'Bambu Lab PLA Basic 1kg',
  'Polymaker PolyTerra PLA 1kg',
  'Polymaker PolyLite PETG 1kg',
  'Sunlu PLA+ 1kg',
  'Sunlu PETG 1kg',
  'Kingroon PETG 1kg',
  'Overture PETG 1kg',
  'Creality Hyper PLA 1kg',
  'Anycubic PLA 1kg',
  'Devil Design PLA 1kg',
  'Filamentum PLA Extrafill 1kg',
  // Kategoriler
  'PLA Filament 1kg',
  'PETG Filament 1kg',
  'TPU Filament 1kg',
  'ABS Filament 1kg',
  'Karbon Fiber Filament 1kg',
  'Reçine',
  // Reçine markaları
  'Anycubic Water Washable Reçine',
  'Elegoo Standard Reçine',
  'Siraya Tech Blu Reçine',
  // Ekipman / aksesuar
  'Sunlu Filament Kurutucu',
]);

/** Bölgesel (US / EU / FR / JP) popüler öneriler. */
const BOLGE_POPULER_URUNLER = Object.freeze({
  us: [
    'Bambu Lab P1S 3D Printer',
    'Bambu Lab A1 Mini 3D Printer',
    'Bambu Lab A1 Combo 3D Printer',
    'Elegoo Centauri Carbon 3D Printer',
    'Elegoo Saturn 4 Ultra 16K',
    'Creality K2 Plus Combo',
    'Qidi Plus 4 3D Printer',
    'Polymaker PolyLite PLA 1kg',
    'Polymaker PolyLite PETG 1kg',
    'Polymaker Panchroma Matte PLA',
    'eSun PLA+ Black 1kg',
    'Elegoo Rapid PLA+ 1kg',
    'Elegoo Rapid PETG 1kg',
    'Sunlu PETG 1kg',
    'Kingroon PLA+ 1kg',
    'Overture PETG 1kg',
    'Hatchbox PLA 1kg',
    'PETG Filament 1kg',
    'PLA Filament 1kg',
    'TPU 95A Filament',
    '3D Resin 1kg',
    'Sunlu Filament Dryer S4',
  ],
  eu: [
    'Bambu Lab P1S 3D Printer',
    'Bambu Lab A1 Combo 3D Printer',
    'Prusa MK4S 3D Printer',
    'Elegoo Saturn 4 Ultra 16K',
    'Creality K1C 3D Printer',
    'Polymaker PolyLite PETG 1kg',
    'Prusament PETG 1kg',
    'Redline PLA 1kg',
    'AzureFilm PETG 1kg',
    'DasFilament PLA 1kg',
    'eSun PLA+ Black 1kg',
    'Elegoo Rapid PLA+ 1kg',
    'Sunlu PETG 1kg',
    'PETG Filament 1kg',
    'PLA Filament 1kg',
    'TPU Filament 1kg',
    '3D Resin 1kg',
  ],
  fr: [
    'Bambu Lab P1S Imprimante 3D',
    'Bambu Lab A1 Combo Imprimante 3D',
    'Elegoo Saturn 4 Ultra 16K',
    'Creality K1C Imprimante 3D',
    'Arianeplast PLA 1kg',
    'Polymaker PolyLite PLA 1kg',
    'Rosa3D PLA 1kg',
    'eSun PLA+ Noir 1kg',
    'Elegoo Rapid PETG 1kg',
    'Sunlu PETG 1kg',
    'Filament PLA 1kg',
    'Filament PETG 1kg',
    'Filament TPU 1kg',
    'Résine 3D 1kg',
  ],
  jp: [
    'Bambu Lab P1S 3Dプリンター',
    'Bambu Lab A1 Mini 3Dプリンター',
    'Elegoo Saturn 4 Ultra 16K',
    'Creality K1C 3Dプリンター',
    'Polymaker PolyLite PLA 1kg',
    'Polymaker PETG フィラメント',
    'Elegoo Rapid PLA+ 1kg',
    'Elegoo PETG',
    'eSun PLA+ 1kg',
    'PLA フィラメント 1kg',
    'PETG フィラメント 1kg',
    'TPU フィラメント 1kg',
    '3D レジン 1kg',
  ],
  ru: [
    'Bambu Lab P1S 3D-принтер',
    'Bambu Lab A1 Mini 3D-принтер',
    'Elegoo Saturn 4 Ultra 16K',
    'Creality K1C 3D-принтер',
    'Polymaker PolyLite PLA 1кг',
    'eSun PLA+ Чёрный 1кг',
    'PETG пластик 1кг',
    'PLA пластик 1кг',
    'ABS пластик 1кг',
    'TPU пластик 1кг',
    'Фотополимерная смола 1кг',
    'Сопло 0.4 мм',
  ],
  it: [
    'Bambu Lab P1S Stampante 3D',
    'Bambu Lab A1 Mini Stampante 3D',
    'Elegoo Saturn 4 Ultra 16K',
    'Creality K1C Stampante 3D',
    'Polymaker PolyLite PLA 1kg',
    'eSun PLA+ Nero 1kg',
    'Filamento PETG 1kg',
    'Filamento PLA 1kg',
    'Filamento ABS 1kg',
    'Filamento TPU 1kg',
    'Resina UV 1kg',
    'Ugello 0.4 mm',
  ],
  cn: [
    '拓竹 Bambu Lab P1S 3D打印机',
    '拓竹 Bambu Lab A1 Mini 3D打印机',
    'ELEGOO Saturn 4 Ultra 16K 光固化',
    '创想三维 Creality K1C 3D打印机',
    'Polymaker PolyLite PLA 1kg',
    'eSun 易生 PLA+ 黑色 1kg',
    'PETG 耗材 1kg',
    'PLA 耗材 1kg',
    'ABS 耗材 1kg',
    'TPU 柔性耗材 1kg',
    '光敏树脂 1kg',
    '0.4mm 喷嘴',
  ],
});

/** Pazara göre yerelleştirilmiş typeahead etiketleri (non-TR'de sıfır Türkçe sızıntısı). */
const ONERI_ETIKET = Object.freeze({
  tr: {
    populer: 'Popüler',
    katalog: 'Canlı katalog',
    gecmis: 'Son arama',
    takip: 'Takipte',
    tarama: 'Taranmış',
    magaza: (n) => `${n} mağaza`,
  },
  us: {
    populer: 'Popular',
    katalog: 'Live catalog',
    gecmis: 'Recent',
    takip: 'Tracked',
    tarama: 'Scanned',
    magaza: (n) => `${n} stores`,
  },
  eu: {
    populer: 'Popular',
    katalog: 'Live catalog',
    gecmis: 'Recent',
    takip: 'Tracked',
    tarama: 'Scanned',
    magaza: (n) => `${n} stores`,
  },
  fr: {
    populer: 'Populaire',
    katalog: 'Catalogue',
    gecmis: 'Récent',
    takip: 'Suivi',
    tarama: 'Analysé',
    magaza: (n) => `${n} boutiques`,
  },
  jp: {
    populer: '人気',
    katalog: 'カタログ',
    gecmis: '履歴',
    takip: '追跡中',
    tarama: '解析済',
    magaza: (n) => `${n}店舗`,
  },
  ru: {
    populer: 'Популярное',
    katalog: 'Каталог',
    gecmis: 'Недавние',
    takip: 'Отслеживается',
    tarama: 'Проверено',
    magaza: (n) => `${n} маг.`,
  },
  it: {
    populer: 'Popolari',
    katalog: 'Catalogo',
    gecmis: 'Recenti',
    takip: 'Seguito',
    tarama: 'Verificato',
    magaza: (n) => `${n} negozi`,
  },
  cn: {
    populer: '热门',
    katalog: '商品目录',
    gecmis: '最近搜索',
    takip: '已关注',
    tarama: '已扫描',
    magaza: (n) => `${n}家店铺`,
  },
});

function etiketlerGetir(market) {
  return ONERI_ETIKET[normalizeMarket(market)] || ONERI_ETIKET.us;
}

const DINAMIK_ONBELLEK_MS = 60 * 1000;
const KATALOG_ONBELLEK_MS = 180 * 1000;
const KATALOG_MAX_KAYIT = 2600;

let dinamikOnbellek = { ts: 0, kayitlar: [] };
const katalogOnbellek = new Map(); // market -> { ts, kayitlar, populerZengin }

/** Türkçe küçük harfe çevirir (İ→i, I→ı) + tam genişlik Japonca karakterleri katlar. */
export function kucult(s) {
  return tamGenislikFold(String(s ?? ''))
    .replace(/İ/g, 'i')
    .replace(/I/g, 'ı')
    .toLocaleLowerCase('tr-TR')
    .trim();
}

/** Çok dilli (TR/EN/FR/JA) katlanmış küçük harf (aksan + tam genişlik + CJK boşlukları). */
function katlaOneri(s) {
  return kucult(s)
    .replace(/ı/g, 'i').replace(/ş/g, 's').replace(/ğ/g, 'g')
    .replace(/[üùû]/g, 'u').replace(/[öô]/g, 'o').replace(/ç/g, 'c')
    .replace(/[éèêë]/g, 'e').replace(/[àâä]/g, 'a').replace(/[îï]/g, 'i')
    .replace(/ÿ/g, 'y').replace(/œ/g, 'oe').replace(/æ/g, 'ae').replace(/ñ/g, 'n')
    .replace(/(\d),(\d)/g, '$1.$2')
    .replace(/([a-z0-9])\+(?=[^a-z0-9]|$)/g, '$1 plus')
    .replace(/([a-z0-9])([\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}])/gu, '$1 $2')
    .replace(/([\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}])([a-z0-9])/gu, '$1 $2');
}

/** Karşılaştırma için sadeleştirir: boşluk/noktalama ve aksan farklarını atar. */
function sadeleştir(s) {
  return katlaOneri(s).replace(/[\s\-_+/.,()]+/g, '');
}

/** Levenshtein mesafesi (küçük dizeler; yazım hatası toleransı için). */
export function mesafe(a, b) {
  const s = String(a || '');
  const t = String(b || '');
  if (!s.length) return t.length;
  if (!t.length) return s.length;
  let onceki = Array.from({ length: t.length + 1 }, (_, i) => i);
  for (let i = 1; i <= s.length; i++) {
    const simdiki = [i];
    for (let j = 1; j <= t.length; j++) {
      const maliyet = s[i - 1] === t[j - 1] ? 0 : 1;
      simdiki[j] = Math.min(simdiki[j - 1] + 1, onceki[j] + 1, onceki[j - 1] + maliyet);
    }
    onceki = simdiki;
  }
  return onceki[t.length];
}

/** Metni bir kez önceden işleyip hızlı arama nesnesi üretir. */
function hazirlaAday(kayit) {
  const m = kucult(kayit.metin);
  const ms = sadeleştir(kayit.metin);
  const kat = katlaOneri(kayit.metin);
  const kelimeler = m.split(/[\s\-_+/.,()]+/).filter(Boolean);
  const katKelimeler = kat.split(/[^\p{L}\p{N}.]+/u).filter(Boolean);
  const kategori = kayit.kategori || kategoriBul(kayit.metin);
  return {
    ...kayit,
    kategori,
    ikon: kayit.ikon || kategoriIkon(kategori),
    _m: m,
    _ms: ms,
    _kat: kat,
    _kelimeler: kelimeler,
    _katKelimeler: katKelimeler,
  };
}

/** Sorguyu bir kez önceden işler (tüm adaylar üzerinde tekrar kullanmak için). */
function hazirlaSorgu(sorgu) {
  const q = kucult(sorgu);
  const qs = sadeleştir(sorgu);
  const qKat = katlaOneri(sorgu);
  const qKatKelimeler = qKat.split(/[^\p{L}\p{N}.]+/u).filter(w => w.length >= 2 || /^[\p{Script=Han}]$/u.test(w));
  const gruplar = qKatKelimeler.map(w => ({
    asil: w,
    varyantlar: kelimeEsAnlamlari(w).map(v => katlaOneri(v).trim()).filter(Boolean),
  }));
  return { q, qs, qKat, qKatKelimeler, gruplar };
}

/**
 * Önceden hazırlanmış aday + sorgu ikilisini puanlar.
 * Tek kelimeli sorgularda eski puan bandı (100/80/60/55/54/50/45/25) korunur;
 * çok kelimeli sorgularda ("porima siyah", "bambu combo", "esun pla plus")
 * her kelimenin bağımsız + eş anlamlı eşleşmesi 78..38 arasında puanlanır.
 */
function puanlaHazir(aday, sq, { yazimHatasi = true } = {}) {
  const { q, qs, gruplar } = sq;
  if (!q) return 0;
  const m = aday._m;
  if (m === q) return 100;
  if (m.startsWith(q)) return 80;

  const kelimeler = aday._kelimeler;
  if (kelimeler.some((k) => k.startsWith(q))) return 60;

  // Çok kelimeli sorgu desteği (ör. "porima siyah", "bambu combo", "esun gri", "esun pla plus")
  if (gruplar.length >= 2) {
    const katKelimeler = aday._katKelimeler;
    let baslangicEslesen = 0;
    let esAnlamEslesen = 0;
    let yazimEslesen = 0;
    let ilkKelimeBas = false;

    for (let i = 0; i < gruplar.length; i++) {
      const { asil, varyantlar } = gruplar[i];
      if (katKelimeler.some(k => k.startsWith(asil))) {
        baslangicEslesen++;
        if (i === 0 && katKelimeler[0]?.startsWith(asil)) ilkKelimeBas = true;
        continue;
      }
      if (varyantlar.length > 1 && varyantlar.some(v => katKelimeler.some(k => k.startsWith(v)) || aday._kat.includes(v))) {
        esAnlamEslesen++;
        continue;
      }
      if (aday._kat.includes(asil)) {
        esAnlamEslesen++;
        continue;
      }
      if (yazimHatasi && asil.length >= 4) {
        let yakin = false;
        for (const k of katKelimeler) {
          if (Math.abs(k.length - asil.length) > 2 && k.length < asil.length) continue;
          const parca = k.length >= asil.length ? k.slice(0, asil.length) : k;
          if (mesafe(asil, parca) <= 1) { yakin = true; break; }
        }
        if (yakin) yazimEslesen++;
      }
    }

    const toplamEslesen = baslangicEslesen + esAnlamEslesen + yazimEslesen;
    if (toplamEslesen === gruplar.length) {
      if (yazimEslesen === 0 && esAnlamEslesen === 0) return ilkKelimeBas ? 78 : 74;
      if (yazimEslesen === 0) return ilkKelimeBas ? 70 : 66;
      return 57;
    }
    if (gruplar.length >= 3 && toplamEslesen >= gruplar.length - 1) {
      return 38;
    }
  }

  // Tek kelime (veya kısa sorgu) yazım hatası toleransı ("ban" → "Bambu Lab P1S")
  if (yazimHatasi && q.length >= 3 && gruplar.length <= 1) {
    let enIyi = 0;
    for (const k of kelimeler) {
      if (k.length < q.length) continue;
      const d = mesafe(q, k.slice(0, q.length));
      if (d === 1) enIyi = Math.max(enIyi, q.length >= 6 ? 55 : 54);
      else if (d === 2 && q.length >= 6) enIyi = Math.max(enIyi, 50);
    }
    if (enIyi) return enIyi;
  }

  // Tek kelimede eş anlamlı eşleşme (ör. "resin" → "Reçine", "black" → "Siyah")
  if (gruplar.length === 1 && gruplar[0].varyantlar.length > 1) {
    const diger = gruplar[0].varyantlar.slice(1);
    if (diger.some(v => aday._katKelimeler.some(k => k.startsWith(v)))) {
      return 52;
    }
  }

  if (m.includes(q)) return 45;
  if (qs && aday._ms.includes(qs)) return 25;
  return 0;
}

/**
 * Sorgu–aday puanı. Yüksek puan önce gelir.
 * 100 tam eşleşme · 80 baştan · 78/74 çok kelimeli · 60 kelime başı
 * · 55/54 yazım hatası · 52 eş anlamlı · 45 içerir · 25 sadeleşmiş içerir
 */
export function puanla(metin, sorgu) {
  if (!metin || !sorgu) return 0;
  const aday = hazirlaAday({ metin: String(metin) });
  const sq = hazirlaSorgu(sorgu);
  let p = puanlaHazir(aday, sq);
  if (!p) {
    const duz = yazimDuzelt(sorgu);
    if (duz && duz.toLowerCase() !== String(sorgu).trim().toLowerCase()) {
      p = Math.min(72, puanlaHazir(aday, hazirlaSorgu(duz)));
    }
  }
  return p;
}

const PARA_SEMBOL = { TRY: '₺', USD: '$', EUR: '€', JPY: '¥', RUB: '₽' };

function birimMetniUret(baslik, fiyat, paraBirimi) {
  if (!(Number(fiyat) > 0)) return null;
  const b = birimFiyatHesapla(baslik, Number(fiyat));
  if (!b || !(b.birimFiyat > 0)) return null;
  const para = String(paraBirimi || 'TRY').toUpperCase();
  const sembol = PARA_SEMBOL[para] || '₺';
  let yuvarlak;
  if (para === 'JPY') yuvarlak = Math.round(b.birimFiyat).toLocaleString('ja-JP');
  else if (para === 'RUB') yuvarlak = Math.round(b.birimFiyat).toLocaleString('ru-RU');
  else if (para === 'TRY') yuvarlak = Math.round(b.birimFiyat).toLocaleString('tr-TR');
  else yuvarlak = b.birimFiyat.toFixed(2);
  return para === 'RUB' ? `${yuvarlak} ${sembol}/${b.birim}` : `${sembol}${yuvarlak}/${b.birim}`;
}

/** Dinamik kayıtları (geçmiş + takip + snapshot) TTL'li önbellekle toplar. */
function dinamikKayitlar() {
  const simdi = Date.now();
  if (simdi - dinamikOnbellek.ts < DINAMIK_ONBELLEK_MS && dinamikOnbellek.kayitlar.length) {
    return dinamikOnbellek.kayitlar;
  }
  const kayitlar = [];
  const gorulen = new Set();

  const ekle = (metin, tur, url, etiket, ek = {}) => {
    const m = String(metin || '').trim();
    if (m.length < 2) return;
    const anahtar = kucult(m);
    if (gorulen.has(anahtar)) return;
    gorulen.add(anahtar);
    kayitlar.push(hazirlaAday({
      metin: m.slice(0, 120),
      tur,
      url: url || null,
      etiket,
      ...ek,
    }));
  };

  try {
    for (const h of getHistory()) {
      if (h?.urun) {
        const fiyat = Number(h.enUcuzFiyat) > 0 ? Number(h.enUcuzFiyat) : null;
        const mkt = h.market ? normalizeMarket(h.market) : null;
        const para = mkt ? (PAZARLAR[mkt]?.currency || 'TRY') : 'TRY';
        ekle(h.urun, 'gecmis', h.url || null, 'Son arama', {
          fiyat,
          paraBirimi: para,
          market: mkt,
          site: h.enUcuzSite || null,
          birimMetni: fiyat ? birimMetniUret(h.urun, fiyat, para) : null,
        });
      }
    }
  } catch { /* tablo yoksa yoksay */ }

  try {
    for (const t of getTracked()) {
      if (!t?.urun) continue;
      const url = Array.isArray(t.urunler) && t.urunler[0]?.url ? t.urunler[0].url : null;
      ekle(t.urun, 'takip', url, 'Takipte');
    }
  } catch { /* tablo yoksa yoksay */ }

  try {
    const db = dbBaglantisi();
    const satirlar = db.prepare(`
      SELECT urun, anahtar FROM snapshot
      WHERE urun IS NOT NULL AND length(urun) > 3
      ORDER BY ts DESC LIMIT 350
    `).all();
    for (const s of satirlar) ekle(s.urun, 'tarama', null, 'Taranmış');
  } catch { /* tablo yoksa yoksay */ }

  dinamikOnbellek = { ts: simdi, kayitlar };
  return kayitlar;
}

/**
 * Canlı fiyatlı `katalog_urunleri` önbelleğini pazar bazlı tekilleştirip belleğe alır.
 * 3 dakikada bir güncellenir; sorgu anında 0 disk erişimi → < 3 ms typeahead.
 */
function katalogOneriHavuzu(market) {
  const m = normalizeMarket(market || 'tr');
  const simdi = Date.now();
  const mevcut = katalogOnbellek.get(m);
  if (mevcut && (simdi - mevcut.ts < KATALOG_ONBELLEK_MS)) {
    return mevcut;
  }

  const paraBirimi = PAZARLAR[m]?.currency || 'TRY';
  const etiketler = etiketlerGetir(m);
  // FR ve EU aynı EUR kataloğunu paylaşır (38+ mağaza, 8.600+ ürün)
  const izinliSiteler = taramaMarketSiteIds(m);
  const kayitlar = [];
  const gruplar = new Map(); // temizAnahtar -> özet

  try {
    const db = dbBaglantisi();
    const siteListesi = [...izinliSiteler];
    let sql = `
      SELECT siteId, urunUrl, baslik, temizBaslik, marka, fiyat, stokta, gorselUrl, paraBirimi
      FROM katalog_urunleri
      WHERE fiyat IS NOT NULL AND fiyat > 0
        AND (stokta IS NULL OR stokta != 0)
        AND (paraBirimi IS NULL OR paraBirimi = ?)
    `;
    const args = [paraBirimi];
    if (siteListesi.length > 0) {
      const ph = siteListesi.map(() => '?').join(',');
      if (m === 'tr') {
        sql += ` AND (siteId IN (${ph}) OR paraBirimi = 'TRY')`;
      } else {
        sql += ` AND siteId IN (${ph})`;
      }
      args.push(...siteListesi);
    }
    sql += ' ORDER BY fiyat ASC LIMIT 7500';
    const satirlar = db.prepare(sql).all(...args);

    for (const s of satirlar) {
      let baslik = String(s.baslik || '').replace(/\s+/g, ' ').trim();
      const marka = String(s.marka || '').replace(/\s+/g, ' ').trim();
      if (marka.length >= 2 && marka.length <= 28 && !baslik.toLowerCase().includes(marka.toLowerCase())) {
        baslik = `${marka} ${baslik}`;
      }
      if (baslik.length < 4 || baslik.length > 140) continue;
      if (m !== 'tr' && !izinliSiteler.has(s.siteId)) continue;
      if (m !== 'tr' && bolgeDisiEtiketMi(baslik, m)) continue;
      const fiyat = Number(s.fiyat);
      if (!Number.isFinite(fiyat) || fiyat <= 0) continue;

      const anahtar = sadeleştir(s.temizBaslik || baslik);
      if (!anahtar) continue;
      const varOlan = gruplar.get(anahtar);
      if (varOlan) {
        varOlan._siteler.add(s.siteId);
        if (fiyat < varOlan.fiyat) {
          varOlan.fiyat = fiyat;
          varOlan.siteId = s.siteId;
          varOlan.site = adapterById(s.siteId)?.name || s.siteId;
          varOlan.url = s.urunUrl;
          if (s.gorselUrl) varOlan.gorsel = s.gorselUrl;
        }
        continue;
      }

      const adapter = adapterById(s.siteId);
      gruplar.set(anahtar, {
        metin: baslik.slice(0, 110),
        tur: 'katalog',
        etiket: etiketler.katalog,
        url: s.urunUrl || null,
        fiyat,
        paraBirimi: s.paraBirimi || paraBirimi,
        siteId: s.siteId,
        site: adapter?.name || s.siteId,
        gorsel: s.gorselUrl || null,
        _siteler: new Set([s.siteId]),
      });
    }
  } catch { /* katalog tablosu henüz boşsa sessiz devam */ }

  // Öncelik: çok mağazalı ürünler önce, ardından makul fiyatlı çeşitlilik (numune/ikinci el en sona)
  const IKINCI_EL_ONERI_RE = /\b(pre[-\s]?owned|refurbished|renewed|open[-\s]?box|second[-\s]?hand|used\b|reconditionn[ée]|d['’]?occasion|b[-\s]?ware)\b|(中古|訳あり)/i;
  const NUMUNE_DISLAMA_RE = /\b(sample|swatch|numune|[ée]chantillon|mini\s*spool|coil\b|50\s*g\b|100\s*g\b|200\s*g\b|250\s*g\b)\b|(サンプル|お試し|50g|100g|200g|250g)/i;
  const sirali = [...gruplar.values()].sort((a, b) => {
    const aKusur = (IKINCI_EL_ONERI_RE.test(a.metin) || NUMUNE_DISLAMA_RE.test(a.metin)) ? 1 : 0;
    const bKusur = (IKINCI_EL_ONERI_RE.test(b.metin) || NUMUNE_DISLAMA_RE.test(b.metin)) ? 1 : 0;
    if (aKusur !== bKusur) return aKusur - bKusur;
    return (b._siteler.size - a._siteler.size) || (a.fiyat - b.fiyat);
  });
  for (const g of sirali.slice(0, KATALOG_MAX_KAYIT)) {
    const magazaSayisi = g._siteler.size;
    const birimMetni = birimMetniUret(g.metin, g.fiyat, g.paraBirimi);
    kayitlar.push(hazirlaAday({
      metin: g.metin,
      tur: 'katalog',
      etiket: magazaSayisi > 1 ? etiketler.magaza(magazaSayisi) : (g.site || etiketler.katalog),
      url: g.url,
      fiyat: g.fiyat,
      paraBirimi: g.paraBirimi,
      siteId: g.siteId,
      site: g.site,
      magazaSayisi,
      birimMetni,
      gorsel: g.gorsel,
      _ikinciEl: IKINCI_EL_ONERI_RE.test(g.metin),
      _numune: NUMUNE_DISLAMA_RE.test(g.metin),
    }));
  }

  // Popüler öneri listesini gerçek katalog dip fiyatıyla zenginleştir (0 ms/sorgu)
  const YAZICI_MIN_FIYAT = { TRY: 7500, USD: 149, EUR: 149, JPY: 20000, RUB: 15000 };
  const FILAMENT_MIN_FIYAT = { TRY: 250, USD: 8, EUR: 8, JPY: 1200, RUB: 500 };
  const AYIRT_EDICI = ['mini', 'combo', 'pro', 'max', 'ultra', 'plus', '16k', 'xpla', 'eco', 'silk', 'matte', 'hyper', 'rapid', 'hs'];

  const hamPopuler = m === 'tr' ? POPULER_URUNLER : (BOLGE_POPULER_URUNLER[m] || POPULER_URUNLER);
  const populerZengin = hamPopuler.map((ad) => {
    const baz = hazirlaAday({
      metin: ad,
      tur: 'populer',
      url: null,
      etiket: etiketler.populer,
      paraBirimi,
    });
    const cekirdek = temizBaslik(ad)
      .split(' ')
      .filter(w => w.length >= 2 && !['3d', 'yazici', 'printer', 'imprimante', 'プリンター', 'プリンタ', 'filament', 'フィラメント', '1kg'].includes(w));
    const minFiyat = baz.kategori === 'yazici'
      ? (YAZICI_MIN_FIYAT[paraBirimi] || 7500)
      : (baz.kategori === 'filament' ? (FILAMENT_MIN_FIYAT[paraBirimi] || 250) : 1);
    const birKgBekliyor = /\b1\s*kg\b/i.test(ad);

    if (cekirdek.length >= 1 && kayitlar.length > 0) {
      let enUcuz = null;
      const siteler = new Set();
      for (let i = 0; i < kayitlar.length; i++) {
        const k = kayitlar[i];
        if (k.kategori === 'parca') continue;
        if (k._ikinciEl || k._numune) continue;
        if (baz.kategori !== 'genel' && k.kategori !== baz.kategori) continue;
        if (baz.kategori === 'yazici' && !YAZICI_GUCLU_RE.test(k.metin)) continue;
        if (birKgBekliyor && NUMUNE_DISLAMA_RE.test(k.metin)) continue;
        if (!(k.fiyat >= minFiyat)) continue;

        let uydu = true;
        for (const t of cekirdek) {
          const v = kelimeEsAnlamlari(t).map(x => katlaOneri(x).trim()).filter(Boolean);
          if (!v.some(alt => k._katKelimeler.includes(alt))) { uydu = false; break; }
        }
        if (!uydu) continue;

        // Yazıcılarda A1 ↔ A1 Mini, A1 ↔ A1 Combo, Saturn 4 ↔ Saturn 4 Ultra 16K çakışmasın
        if (baz.kategori === 'yazici') {
          let modelFarkli = false;
          for (const oz of AYIRT_EDICI) {
            if (baz._katKelimeler.includes(oz) !== k._katKelimeler.includes(oz)) {
              modelFarkli = true;
              break;
            }
          }
          if (modelFarkli) continue;
        }

        if (k.siteId) siteler.add(k.siteId);
        if (!enUcuz || k.fiyat < enUcuz.fiyat) enUcuz = k;
      }
      if (enUcuz) {
        baz.fiyat = enUcuz.fiyat;
        baz.paraBirimi = enUcuz.paraBirimi;
        baz.site = enUcuz.site;
        baz.magazaSayisi = Math.max(siteler.size, enUcuz.magazaSayisi || 1);
        baz.birimMetni = enUcuz.birimMetni || null;
        baz.gorsel = enUcuz.gorsel || null;
      }
    }
    return baz;
  });

  const paket = { ts: simdi, kayitlar, populerZengin };
  katalogOnbellek.set(m, paket);
  return paket;
}

/** Test/kapanış için önbelleği temizler. */
export function oneriOnbelleginiTemizle() {
  dinamikOnbellek = { ts: 0, kayitlar: [] };
  katalogOnbellek.clear();
}

const YAZICI_RE = /(3d\s*yaz[ıi]c[ıi]|yaz[ıi]c[ıi]|printer|imprimante|プリンター|プリンタ|bambu\s*lab\s*(a1|a2l|p1|p2s|x1|h2d)|creality\s*(k1|k2|ender|halot|hi)|elegoo\s*(saturn|mars|neptune|centauri)|anycubic\s*(kobra|photon)|prusa\s*mk|artillery|sovol|qidi|flashforge|ender\s*\d)/i;
const FILAMENT_RE = /(filament|pla\+?|xpla|epla|hpla|petg|tpu|abs|asa|re[çc]ine|resin|r[ée]sine|フィラメント|レジン|polyterra|polylite|panchroma|polycarbonate|nylon|karbon\s*fiber)/i;
const YAZICI_GUCLU_RE = /(3d\s*yaz[ıi]c[ıi]|\byaz[ıi]c[ıi]\b|\bprinter\b|\bimprimante\b|プリンター|プリンタ)/i;
const PARCA_ONERI_RE = /\b(nozzle|nozul|buse|hotend|extruder|silicone\s*sock|silikon\s*(?:çorap|corap|kılıf)|cutter|lever|sensor|rear\s*cover|front\s*cover|bottom\s*cover|cover\b|antenna|coupler|heatbed|ptfe|connector|build\s*plate|cool\s*plate|pei\s*(?:plate|tabla|sheet)?|plateau|\btabla\b|thermistor|heater|fan\b|ventilateur|belt|courroie|kay[ıi][şs]|glue|yap[ıi][şs]t[ıi]r[ıi]c[ıi]|scraper|racleur|spatula|screw|vida|gear|di[şs]li|mainboard|anakart|cable|kablo|fep\b|nfep|acf\s*film|wiper|mount|bracket|holder|tutucu|hub\b|buffer|feeder|tube\b|spring|yay\b|wheel|teker|bearing|rulman|stepper|motor\b|upgrade\s*kit|enclosure|camera|kamera|power\s*supply|chassis|glass\s*door|printer\s*frame|\bframe\b|gantry|toolhead|footpad|body\s*kit|frame\s*kit|yedek\s*par[çc]a|print\s*core|screen\s*protector|protection\s*d['’]?[ée]cran|kit\s*de\s*remplacement|pi[èe]ce\s*d[ée]tach[ée]e)\b|(ノズル|ビルドプレート|エクストルーダー|交換用|用部品|シリーズ用|プリンター用|空気清浄機|プリンタースタンド|保証プラン|保護フィルム|ブラシ|スクレーパー)/i;

/**
 * Ürün adından kategori çıkarır (uydurma değil; yalnızca metin sınıflandırması).
 * @returns {'yazici'|'filament'|'parca'|'genel'}
 */
export function kategoriBul(metin) {
  const s = String(metin || '');
  if (parcaMi(s) || PARCA_ONERI_RE.test(s)) return 'parca';
  if (YAZICI_GUCLU_RE.test(s)) return 'yazici';
  if (FILAMENT_RE.test(s)) return 'filament';
  if (YAZICI_RE.test(s)) return 'yazici';
  return 'genel';
}

/** Kategori → emoji (typeahead satır ikonu). */
function kategoriIkon(kategori) {
  if (kategori === 'yazici') return '🖨️';
  if (kategori === 'filament') return '🧵';
  if (kategori === 'parca') return '🔧';
  return '📦';
}

/** Yazım hatası varsa kullanıcıya sunulacak "Bunu mu demek istediniz?" metnini döner. */
export function yazimOnerisiGetir(sorgu) {
  const ham = String(sorgu || '').trim();
  if (ham.length < 3 || /^https?:\/\//i.test(ham)) return null;
  const duz = yazimDuzelt(ham);
  if (duz && kucult(duz) !== kucult(ham)) return duz;
  return null;
}

/** Çıktı nesnesinden iç önbellek alanlarını temizler. */
function temizCikti(kayit) {
  return {
    metin: kayit.metin,
    tur: kayit.tur,
    url: kayit.url || null,
    etiket: kayit.etiket,
    kategori: kayit.kategori,
    ikon: kayit.ikon,
    fiyat: kayit.fiyat ?? null,
    paraBirimi: kayit.paraBirimi || null,
    site: kayit.site || null,
    magazaSayisi: kayit.magazaSayisi || null,
    birimMetni: kayit.birimMetni || null,
    gorsel: kayit.gorsel || null,
  };
}

/**
 * Sorguya uygun önerileri döndürür (popüler + geçmiş/takip + canlı katalog).
 *
 * @param {string} sorgu
 * @param {{limit?:number, bosSorguPopuler?:boolean, market?:string}} [opts]
 */
export function onerileriGetir(sorgu, opts = {}) {
  const hamQ = String(sorgu || '').trim().slice(0, 80);
  const limit = Math.max(1, Math.min(Number(opts.limit) || 8, 20));
  const hedefMarket = opts.market ? normalizeMarket(opts.market) : 'tr';
  const etiketler = etiketlerGetir(hedefMarket);

  const { populerZengin, kayitlar: katalogKayitlari } = katalogOneriHavuzu(hedefMarket);

  // Boş sorgu: popüler listeyi (canlı fiyatlarıyla) döndür
  if (!hamQ) {
    return opts.bosSorguPopuler === false
      ? []
      : populerZengin.slice(0, limit).map(temizCikti);
  }

  // Satır içi bütçe desteği: "PETG under $20" / "PLA sous 20€" / "PLA 2500円以下"
  const butce = butceCikar(hamQ);
  const q = (butce.maxFiyat != null && butce.temizSorgu.length >= 2) ? butce.temizSorgu : hamQ;
  const maxFiyat = butce.maxFiyat;

  const dinamik = dinamikKayitlar()
    .filter((k) => {
      if (k.market && k.market !== hedefMarket) return false;
      if (!k.url) return true;
      const adpt = detectSite(k.url);
      return adpt ? adapterMarket(adpt) === hedefMarket : hedefMarket === 'tr';
    })
    .map((k) => ({
      ...k,
      etiket: k.tur === 'gecmis' ? etiketler.gecmis
        : (k.tur === 'takip' ? etiketler.takip
        : (k.tur === 'tarama' ? etiketler.tarama : k.etiket)),
    }));

  const duzQ = yazimDuzelt(q);
  const sq = hazirlaSorgu(q);
  const sqDuz = (duzQ && kucult(duzQ) !== kucult(q)) ? hazirlaSorgu(duzQ) : null;
  const sorguParcaMi = parcaMi(q) || PARCA_ONERI_RE.test(q);
  const ikinciElIstendi = /\b(pre[-\s]?owned|refurbished|used|occasion)\b|(中古)/i.test(q);
  const numuneIstendi = /\b(sample|coil|50\s*g|100\s*g|200\s*g|250\s*g)\b|(サンプル)/i.test(q);

  const puanli = [];
  const gorulen = new Map(); // sadeleştirilmiş metin -> puanlı kayıt

  const degerlendir = (aday, sira, yazimHatasi, tabanEk = 0) => {
    if (maxFiyat != null) {
      if (aday.fiyat == null || Number(aday.fiyat) > maxFiyat) return;
      if (!ikinciElIstendi && aday._ikinciEl) return;
      if (!numuneIstendi && aday._numune) return;
    }
    let p = puanlaHazir(aday, sq, { yazimHatasi });
    if (sqDuz) {
      const pDuz = Math.min(79, puanlaHazir(aday, sqDuz, { yazimHatasi: false }));
      if (pDuz > p) p = pDuz;
    }
    if (!p) return;

    // Popüler katalog başlangıç eşleşmesinde öncelik ("bamb" → Bambu Lab P1S ilk sırada).
    // Kullanıcı yedek parça / ikinci el / numune aramıyorsa bunlar geriye düşer.
    let ekPuan = tabanEk;
    if (!sorguParcaMi && aday.kategori === 'parca') {
      ekPuan -= 18;
    }
    if (!ikinciElIstendi && aday._ikinciEl) ekPuan -= 14;
    if (!numuneIstendi && aday._numune) ekPuan -= 14;
    if (p >= 60) {
      if (aday.tur === 'takip') ekPuan += 8;
      else if (aday.tur === 'populer') ekPuan += 7;
      else if (aday.tur === 'gecmis') ekPuan += 5;
      else if (aday.tur === 'katalog' && aday.magazaSayisi >= 2) ekPuan += 3;
      else if (aday.tur === 'katalog' && aday.fiyat != null) ekPuan += 1;
    }

    const toplamPuan = p + ekPuan;
    const anahtar = aday._ms;
    const mevcut = gorulen.get(anahtar);
    if (mevcut) {
      if (toplamPuan > mevcut._puan) {
        mevcut._puan = toplamPuan;
        mevcut.tur = aday.tur;
        mevcut.etiket = aday.etiket;
        mevcut.metin = aday.metin;
        mevcut.ikon = aday.ikon;
        mevcut.kategori = aday.kategori;
      }
      // Fiyat/mağaza/birim verisi eksikse diğer kaynaktan tamamla
      if (mevcut.fiyat == null && aday.fiyat != null) {
        mevcut.fiyat = aday.fiyat;
        mevcut.paraBirimi = aday.paraBirimi;
        mevcut.site = aday.site;
      }
      if (!mevcut.magazaSayisi && aday.magazaSayisi) mevcut.magazaSayisi = aday.magazaSayisi;
      if (!mevcut.birimMetni && aday.birimMetni) mevcut.birimMetni = aday.birimMetni;
      if (!mevcut.gorsel && aday.gorsel) mevcut.gorsel = aday.gorsel;
      return;
    }
    const kayit = { ...temizCikti(aday), _puan: toplamPuan, _sira: sira };
    gorulen.set(anahtar, kayit);
    puanli.push(kayit);
  };

  let sira = 0;
  for (let i = 0; i < populerZengin.length; i++) {
    degerlendir(populerZengin[i], sira++, true, 0);
  }
  for (let i = 0; i < dinamik.length; i++) {
    degerlendir(dinamik[i], sira++, true, 0);
  }
  // Katalogda önce hızlı (Levenshtein'sız) geçiş — ~2600 kayıtta < 1 ms
  for (let i = 0; i < katalogKayitlari.length; i++) {
    degerlendir(katalogKayitlari[i], sira++, false, 0);
  }
  // Çok az sonuç varsa katalogda yazım hatası toleranslı 2. geçiş
  if (puanli.length < limit && sq.q.length >= 3) {
    for (let i = 0; i < katalogKayitlari.length; i++) {
      if (gorulen.has(katalogKayitlari[i]._ms)) continue;
      degerlendir(katalogKayitlari[i], sira++, true, -2);
    }
  }

  puanli.sort((a, b) =>
    (b._puan - a._puan)
    || (maxFiyat != null ? ((a.fiyat || Infinity) - (b.fiyat || Infinity)) : 0)
    || (a._sira - b._sira)
    || a.metin.localeCompare(b.metin, hedefMarket === 'jp' ? 'ja' : (hedefMarket === 'fr' ? 'fr' : (hedefMarket === 'ru' ? 'ru' : (hedefMarket === 'it' ? 'it' : (hedefMarket === 'cn' ? 'zh-CN' : 'tr')))))
  );
  return puanli.slice(0, limit).map(({ _puan, _sira, ...k }) => k);
}
