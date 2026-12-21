/**
 * 🔗 Satış Ortaklığı (Affiliate) Tıklama Analitiği & Reklam Stratejisi Motoru — 2026-12-07
 *
 * Üç veri kaynağını MÜKERRER SAYMADAN birleştirir:
 *  1) `afiliye_tiklama` (SQLite, 400 gün saklama): tüm mağaza/ortak tıklamalarının
 *     zaman damgası, `Z-XXXXXX` anonim kimliği, maskeli IP, ülke, cihaz/tarayıcı,
 *     trafik kaynağı, UTM, tıklanan sayfa, ürün adı ve komisyon/kupon durumu.
 *  2) `ziyaretci_olay (tur = 'magaza')` + `ziyaretci_oturum` (SQLite): bu tablodan
 *     önce kaydedilmiş gerçek mağaza tıklamalarını ziyaretçi kimliğiyle kurtarır.
 *  3) `data/afiliye-tiklamalar.json` (eski özet sayaç): detaylı kayıt tutulmaya
 *     başlanmadan önceki günlerin adetlerini "eski özet kayıt" etiketiyle şeffafça
 *     ekler; ASLA sahte ziyaretçi kimliği üretmez.
 *
 * Gizlilik: Tam IP saklanmaz (`ipMaskele` ile `88.241.x.x`). Kişisel kimlik verisi yok.
 */
import { dbBaglantisi } from './store.js';
import {
  afiliyeAyarlari,
  afiliyeMi,
  aiModelPartnerLinkleri,
  AG_BILGILERI,
  PARTNER_KUPONLARI,
  SITE_AGLARI,
  tiklamaHamOku,
  bilinenPartnerSiteleri,
} from './afiliye.js';
import {
  ipMaskele,
  uaCoz,
  kaynakCoz,
  ziyaretciKimligiCoz,
  yerelGun,
  yerelSaat,
} from './ziyaretciAnalitik.js';

const GUN_MS = 24 * 60 * 60 * 1000;
const SAKLAMA_GUN = 400;
const HAFTA_GUNLERI = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

const SOSYAL_HARIC_RE = /^(?:github|facebook|fb|instagram|twitter|x|t|telegram|wa|whatsapp|youtube|youtu|reddit|linkedin|tiktok|discord|pinterest|mailto|tel|baskihesap|localhost|127|chrome|play|apps|goo|bit|schema|w3|fonts|google)$/i;
const SOSYAL_HOST_RE = /(?:^|\.)(?:facebook\.com|fb\.com|instagram\.com|twitter\.com|x\.com|t\.me|telegram\.me|wa\.me|whatsapp\.com|youtube\.com|youtu\.be|reddit\.com|linkedin\.com|tiktok\.com|discord\.gg|discord\.com|github\.com|baskihesap\.tech|google\.com)$/i;

const OZEL_MAGAZA_AD = Object.freeze({
  meshy: 'Meshy AI',
  hi3d: 'Hi3D',
  creality: 'Creality Resmî (Global)',
  polymaker_us: 'Polymaker (US)',
  overture_us: 'Overture 3D (US)',
  overture_fr: 'Overture 3D (FR)',
  sunlu_us: 'SUNLU (US)',
  sunlu_fr: 'SUNLU (FR)',
  protopasta: 'Proto-pasta (US)',
  elegoo_us: 'Elegoo (US)',
  elegoo_eu: 'Elegoo (EU)',
  elegoo_jp: 'Elegoo (JP)',
  flashforge_us: 'Flashforge (US)',
  flashforge_fr: 'Flashforge (FR)',
  flashforge_eu: 'Flashforge (EU)',
  sovol_us: 'Sovol 3D (US)',
  anycubic_us: 'Anycubic (US)',
  snapmaker_us: 'Snapmaker (US)',
  snapmaker_fr: 'Snapmaker (FR)',
  snapmaker_eu: 'Snapmaker (EU)',
  heygears_us: 'HeyGears (US)',
  longer_us: 'Longer 3D (US)',
  creality_us: 'Creality (US)',
  creality_fr: 'Creality (FR)',
  creality_eu: 'Creality (EU)',
  creality_jp: 'Creality (JP)',
  creality_ru: 'Creality (RU)',
  prusa_us: 'Prusa3D (US/Global)',
  prusa_fr: 'Prusa3D (FR)',
  prusa_ja: 'Prusa3D (JP)',
  trendyol: 'Trendyol',
  hepsiburada: 'Hepsiburada',
  amazon: 'Amazon TR',
  amazon_us: 'Amazon US',
  amazon_fr: 'Amazon FR',
  amazon_jp: 'Amazon JP',
  ebay_it: 'eBay (IT)',
  iiidmax: 'IIID Max',
  eryone_us: 'ERYONE (US)',
  eryone_fr: 'ERYONE (FR)',
  inslogic_us: 'Inslogic (US)',
  inslogic_jp: 'Inslogic (JP)',
  geeetech_us: 'Geeetech (US)',
  geeetech_fr: 'Geeetech (FR)',
  geeetech_eu: 'Geeetech (EU)',
  '3dprintersonlinestore_us': '3D Printers Online Store',
  sunstella_jp: 'サンステラ (Sunstella JP)',
  landu_us: 'LANDU 3D (US)',
  landu_fr: 'LANDU 3D (FR)',
  qidi_us: 'QIDI Tech (US)',
  qidi_fr: 'QIDI Tech (FR)',
  qidi_eu: 'QIDI Tech (EU)',
  qidi_jp: 'QIDI Tech (JP)',
  n11: 'n11',
  mediamarkt: 'MediaMarkt',
  vatan: 'Vatan Bilgisayar',
  pttavm: 'PttAVM',
  pazarama: 'Pazarama',
  teknosa: 'Teknosa',
});

const TR_BASVURU_ONERILERI = Object.freeze({
  trendyol: 'Trendyol Link Gelir Programı (%1,5 – %8)',
  hepsiburada: 'Hepsiburada İş Ortaklığı (%2 – %7)',
  amazon: 'Amazon Associates TR — `tag` (%3 – %11)',
  amazon_us: 'Amazon Associates US — `tag` (%1 – %4,5)',
  amazon_fr: 'Amazon Partenaires FR / OneLink (%1 – %5)',
  amazon_jp: 'Amazon Associates JP / OneLink (%2 – %5)',
  n11: 'Admitad / GelirOrtaklari (%1,5 – %6)',
  mediamarkt: 'Admitad / ReklamAction (%1,5 – %5)',
  teknosa: 'Admitad / GelirOrtaklari (%1,5 – %4)',
  vatan: 'GelirOrtaklari / ReklamAction (%1 – %3)',
  pazarama: 'GelirOrtaklari (%2 – %6)',
  pttavm: 'GelirOrtaklari / Admitad (%1,5 – %5)',
  hi3d: 'Hi3D doğrudan iş ortaklığı (IMPACT_HI3D_URL)',
});

const TR_HAFTAGUN_FMT = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Europe/Istanbul',
  weekday: 'short',
});

const HAFTA_HARITA = Object.freeze({
  Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6,
});

let semaHazir = false;
let sonTemizlikTs = 0;

function haftaGunuCoz(ts = Date.now()) {
  try {
    const k = TR_HAFTAGUN_FMT.format(new Date(ts));
    if (k in HAFTA_HARITA) return HAFTA_HARITA[k];
  } catch { /* fallback */ }
  const d = new Date(ts).getDay();
  return d === 0 ? 6 : d - 1;
}

function semaOlustur() {
  if (semaHazir) return;
  const db = dbBaglantisi();
  db.exec(`
    CREATE TABLE IF NOT EXISTS afiliye_tiklama (
      id             INTEGER PRIMARY KEY AUTOINCREMENT,
      gun            TEXT NOT NULL,
      saat           INTEGER NOT NULL,
      haftaGunu      INTEGER NOT NULL,
      ts             INTEGER NOT NULL,
      ziyaretciId    TEXT NOT NULL,
      ipMask         TEXT,
      ulke           TEXT,
      cihaz          TEXT,
      isletim        TEXT,
      tarayici       TEXT,
      dil            TEXT,
      ekran          TEXT,
      kaynak         TEXT,
      utmKaynak      TEXT,
      yol            TEXT NOT NULL,
      tamYol         TEXT,
      siteId         TEXT NOT NULL,
      magazaAd       TEXT,
      pazar          TEXT,
      agId           TEXT,
      komisyonluMu   INTEGER NOT NULL DEFAULT 0,
      kuponKodu      TEXT,
      urun           TEXT,
      hedef          TEXT,
      botMu          INTEGER NOT NULL DEFAULT 0
    );

    CREATE INDEX IF NOT EXISTS idx_at_gun_ts ON afiliye_tiklama(gun, ts DESC);
    CREATE INDEX IF NOT EXISTS idx_at_site_gun ON afiliye_tiklama(siteId, gun);
    CREATE INDEX IF NOT EXISTS idx_at_vid_gun ON afiliye_tiklama(ziyaretciId, gun);
  `);
  semaHazir = true;
}

function gercekIp(req) {
  return String(
    req?.headers?.['cf-connecting-ip']
    || req?.headers?.['x-forwarded-for']
    || req?.ip
    || req?.socket?.remoteAddress
    || '',
  ).split(',')[0].trim();
}

function yolTemizle(yol) {
  const s = String(yol || '/').trim();
  if (!s) return '/';
  try {
    const u = s.startsWith('http') ? new URL(s) : new URL(s, 'https://baskihesap.tech');
    return (u.pathname || '/').slice(0, 180);
  } catch {
    return s.split('?')[0].split('#')[0].slice(0, 180) || '/';
  }
}

function tamYolTemizle(tamYol, temizYol) {
  const s = String(tamYol || '').trim();
  if (!s) return temizYol;
  try {
    const u = s.startsWith('http') ? new URL(s) : new URL(s, 'https://baskihesap.tech');
    const secili = new URLSearchParams();
    for (const k of ['q', 'kategori', 'category', 'sirala', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content']) {
      const v = u.searchParams.get(k);
      if (v) secili.set(k, v.slice(0, 80));
    }
    const qs = secili.toString();
    return (qs ? `${temizYol}?${qs}` : temizYol).slice(0, 260);
  } catch {
    return temizYol;
  }
}

function utmCikar(tamYol, kaynakRef = '') {
  for (const aday of [tamYol, kaynakRef]) {
    try {
      if (!aday || !String(aday).includes('utm_')) continue;
      const u = String(aday).startsWith('http') ? new URL(aday) : new URL(aday, 'https://baskihesap.tech');
      const src = (u.searchParams.get('utm_source') || '').trim().slice(0, 40);
      const med = (u.searchParams.get('utm_medium') || '').trim().slice(0, 30);
      const cmp = (u.searchParams.get('utm_campaign') || '').trim().slice(0, 50);
      if (!src && !cmp && !med) continue;
      return [src, cmp || med].filter(Boolean).join(' / ').slice(0, 90);
    } catch { /* geç */ }
  }
  return null;
}

function ekranTemizle(ekran) {
  const s = String(ekran || '').trim();
  return /^\d{3,4}x\d{3,4}$/i.test(s) ? s.toLowerCase() : null;
}

function temizVid(v) {
  const s = String(v || '').trim().toUpperCase();
  return /^Z-[A-Z0-9]{6,12}$/.test(s) ? s : '';
}

function adapterHaritasi(adapters = []) {
  const map = new Map();
  for (const a of (adapters || [])) {
    if (a?.id) map.set(String(a.id).toLowerCase(), a);
  }
  return map;
}

function guzelMagazaAdi(siteId, adapter) {
  if (adapter?.name) return String(adapter.name);
  const k = String(siteId || '').toLowerCase();
  if (OZEL_MAGAZA_AD[k]) return OZEL_MAGAZA_AD[k];
  return k.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) || 'Bilinmiyor';
}

function pazarCoz(siteId, adapter) {
  const k = String(siteId || '').toLowerCase();
  if (k === 'meshy' || k === 'hi3d' || k === 'creality') return 'Global';
  if (k.endsWith('_us') || ['protopasta', 'iiidmax', '3dprintingusa', 'matterhackers', 'printedsolid'].includes(k)) return 'US';
  if (k.endsWith('_fr')) return 'FR';
  if (k.endsWith('_it')) return 'IT';
  if (k.endsWith('_eu')) return 'EU';
  if (k.endsWith('_jp') || k.endsWith('_ja')) return 'JP';
  if (k.endsWith('_ru')) return 'RU';
  if (k.endsWith('_cn')) return 'CN';
  const cur = String(adapter?.currency || '').toUpperCase();
  const mkt = String(adapter?.market || '').toUpperCase();
  if (mkt === 'US' || cur === 'USD') return 'US';
  if (mkt === 'FR') return 'FR';
  if (mkt === 'EU' || cur === 'EUR') return 'EU';
  if (mkt === 'JP' || cur === 'JPY') return 'JP';
  if (mkt === 'RU' || cur === 'RUB') return 'RU';
  if (mkt === 'IT') return 'IT';
  if (mkt === 'CN' || cur === 'CNY') return 'CN';
  return 'TR';
}

function pazarParaBirimi(pazar) {
  if (pazar === 'US' || pazar === 'Global') return 'USD';
  if (pazar === 'FR' || pazar === 'EU' || pazar === 'IT') return 'EUR';
  if (pazar === 'JP') return 'JPY';
  if (pazar === 'RU') return 'RUB';
  if (pazar === 'CN') return 'CNY';
  return 'TRY';
}

/**
 * Tek bir mağaza kimliği (`siteId`) için ad, pazar, aktif affiliate ağı,
 * komisyon oranı ve kupon bilgisini döndürür.
 */
export function magazaAffiliateMeta(siteId, ayarlar = null, adapterMap = null) {
  const k = String(siteId || '').trim().toLowerCase();
  const a = ayarlar || afiliyeAyarlari();
  const adp = adapterMap instanceof Map ? adapterMap.get(k) : null;
  const magazaAd = guzelMagazaAdi(k, adp);
  const pazar = pazarCoz(k, adp);
  const paraBirimi = pazarParaBirimi(pazar);
  const kupon = PARTNER_KUPONLARI[k] || null;
  const aiLink = aiModelPartnerLinkleri();

  let komisyonluMu = false;
  let agId = '';
  let agEtiket = 'Anlaşmasız';
  let komisyonAralik = '—';
  let tahminiKomisyonOran = 0;
  let tahminiSepet = paraBirimi === 'TRY' ? 1450 : (paraBirimi === 'JPY' ? 6500 : 48);

  if (k === 'meshy') {
    komisyonluMu = Boolean(aiLink.meshyAfiliye);
    agId = 'impact';
    agEtiket = komisyonluMu ? 'Impact.com' : 'Anlaşmasız';
    komisyonAralik = '%15 – %25 (abonelik)';
    tahminiKomisyonOran = komisyonluMu ? 0.18 : 0;
    tahminiSepet = 20;
  } else if (k === 'hi3d') {
    komisyonluMu = Boolean(aiLink.hi3dAfiliye);
    agId = komisyonluMu ? 'direct' : '';
    agEtiket = komisyonluMu ? 'Doğrudan Ortaklık' : 'Anlaşmasız';
    komisyonAralik = komisyonluMu ? '%10 – %20' : '—';
    tahminiKomisyonOran = komisyonluMu ? 0.12 : 0;
    tahminiSepet = 20;
  } else {
    const testUrl = k === 'polymaker_us'
      ? 'https://shop.polymaker.com/products/test'
      : `https://${k.replace(/[^a-z0-9]/g, '') || 'example'}.com/urun`;
    komisyonluMu = Boolean(a.etkin && afiliyeMi(k, testUrl));
    const siteKayit = a.siteSablon?.[k];
    const sablonStr = typeof siteKayit === 'string' ? siteKayit : (siteKayit?.sablon || '');
    const eslesenAg = a.siteAg?.[k] || SITE_AGLARI[k] || '';

    if (k === 'polymaker_us' && komisyonluMu) {
      agId = 'superfiliate';
      agEtiket = 'Superfiliate';
      komisyonAralik = '%5 (tüm satışlar)';
      tahminiKomisyonOran = 0.05;
      tahminiSepet = 44;
    } else if ((k === 'iiidmax' || k === 'eryone_us' || k === 'eryone_fr') && komisyonluMu) {
      agId = 'site_sablon';
      agEtiket = k === 'iiidmax' ? 'IIID Max Partner' : 'ERYONE Affiliate';
      komisyonAralik = '%5 (tüm satışlar)';
      tahminiKomisyonOran = 0.05;
      tahminiSepet = 55;
    } else if (komisyonluMu && /sjv\.io|pxf\.io|impact/i.test(sablonStr)) {
      agId = 'impact';
      agEtiket = 'Impact.com';
      komisyonAralik = '%3 – %8';
      tahminiKomisyonOran = 0.05;
      tahminiSepet = /(?:creality|elegoo|flashforge|sovol|snapmaker|heygears|longer|prusa)/.test(k) ? 240 : 55;
    } else if (komisyonluMu && /a_aid=/i.test(sablonStr)) {
      agId = 'site_sablon';
      agEtiket = 'Prusa Research Affiliate';
      komisyonAralik = '%3 – %6';
      tahminiKomisyonOran = 0.04;
      tahminiSepet = 240;
    } else if (komisyonluMu && (/campid=|mkrid=|mkcid=/i.test(sablonStr) || k.startsWith('ebay_'))) {
      agId = 'epn';
      agEtiket = 'eBay Partner Network';
      komisyonAralik = '%1,5 – %4';
      tahminiKomisyonOran = 0.03;
      tahminiSepet = 55;
    } else if (komisyonluMu && /shopa\.jp|affitch/i.test(sablonStr)) {
      agId = 'affitch';
      agEtiket = 'Affitch (shopa.jp)';
      komisyonAralik = '%4,00 (30 gün çerez)';
      tahminiKomisyonOran = 0.04;
      tahminiSepet = 6500;
    } else if (komisyonluMu && siteKayit) {
      agId = 'site_sablon';
      agEtiket = /tracking=/i.test(sablonStr)
        ? '3DPrintersOnlineStore Affiliate'
        : (/insaffiliate/i.test(sablonStr)
          ? 'Inslogic Affiliate'
          : (/12960071|landu/i.test(k + sablonStr)
            ? 'LANDU 3D Affiliate'
            : (/1296004[0-9]|qidi/i.test(k + sablonStr)
              ? 'QIDI Tech Affiliate'
              : (/sca_ref/i.test(sablonStr) ? 'SUNLU Affiliate' : 'Doğrudan Ortaklık'))));
      komisyonAralik = '%5 – %10';
      tahminiKomisyonOran = 0.06;
      if (paraBirimi !== 'JPY') {
        tahminiSepet = /3dprintersonlinestore/.test(k) ? 120 : (/qidi/.test(k) ? 240 : 45);
      } else if (/qidi/.test(k)) {
        tahminiSepet = 32000;
      }
    } else if (komisyonluMu && eslesenAg) {
      agId = eslesenAg;
      const bilgi = AG_BILGILERI[eslesenAg];
      agEtiket = bilgi?.ad?.split('(')[0]?.trim() || eslesenAg;
      komisyonAralik = bilgi?.komisyon || '%3 – %8';
      tahminiKomisyonOran = eslesenAg === 'impact' ? 0.05 : 0.04;
      if (eslesenAg === 'impact') tahminiSepet = 220;
    } else if (eslesenAg && AG_BILGILERI[eslesenAg]) {
      agId = eslesenAg;
      agEtiket = 'Eksik (Kurulum bekliyor)';
      komisyonAralik = AG_BILGILERI[eslesenAg].komisyon || '—';
      tahminiKomisyonOran = 0;
    }
  }

  const basvuruOneri = komisyonluMu
    ? null
    : (TR_BASVURU_ONERILERI[k]
      || (pazar === 'TR'
        ? 'Shopify Collabs / Doğrudan kupon veya GelirOrtaklari başvurusu'
        : 'Impact.com / ShareASale / Shopify Collabs başvurusu'));

  return {
    siteId: k,
    magazaAd,
    pazar,
    paraBirimi,
    agId,
    agEtiket,
    komisyonAralik,
    komisyonluMu,
    kuponKodu: kupon?.kodu || null,
    kuponYuzde: kupon?.yuzde || 0,
    tahminiKomisyonOran,
    tahminiSepet,
    basvuruOneri,
  };
}

/**
 * Bir satış ortaklığı / mağaza tıklamasını detaylı olarak SQLite `afiliye_tiklama` tablosuna yazar.
 * 2.5 sn içinde aynı ziyaretçi + site + hedef için çift yazımı engeller.
 */
export function afiliyeTiklamaKaydet(req, veri = {}, adapters = []) {
  try {
    semaOlustur();
    const siteId = String(veri.site || veri.siteId || '').trim().toLowerCase().slice(0, 40);
    if (!siteId || SOSYAL_HARIC_RE.test(siteId)) return null;

    const ts = Number.isFinite(Number(veri.ts)) && Number(veri.ts) > 0 ? Math.round(Number(veri.ts)) : Date.now();
    const gun = yerelGun(ts);
    const saat = yerelSaat(ts);
    const haftaGunu = haftaGunuCoz(ts);
    const { ziyaretciId, cerezden } = ziyaretciKimligiCoz(req, veri.vid);
    const ua = String(req?.headers?.['user-agent'] || '');
    const { cihaz, isletim, tarayici, botMu } = uaCoz(ua);
    const ipMask = ipMaskele(gercekIp(req));
    const ulke = String(req?.headers?.['cf-ipcountry'] || '').trim().toUpperCase().slice(0, 4)
      || (ipMask.includes('Yerel') ? 'TR' : '—');
    const dil = String(veri.dil || req?.headers?.['accept-language'] || 'tr').slice(0, 2).toLowerCase();
    const ekran = ekranTemizle(veri.ekran);
    const yol = yolTemizle(veri.yol || req?.headers?.referer || '/');
    const tamYol = tamYolTemizle(veri.tamYol || veri.yol || '/', yol);
    const hamRef = veri.ref || req?.headers?.referer || '';
    let kaynak = kaynakCoz(hamRef, req?.headers?.host || '');
    let utmKaynak = utmCikar(tamYol, hamRef);
    const urun = veri.urun || veri.etiket
      ? String(veri.urun || veri.etiket).trim().replace(/\s+/g, ' ').slice(0, 140)
      : null;
    const hedef = veri.hedef ? String(veri.hedef).trim().slice(0, 320) : null;

    const db = dbBaglantisi();

    // Oturumdan daha zengin kaynak/UTM/ekran bilgisini miras al (site içi gezintide referrer 'Site İçi' olur).
    try {
      const otr = db.prepare(`
        SELECT kaynak, utmKaynak, ekran, ulke FROM ziyaretci_oturum
        WHERE gun = ? AND ziyaretciId = ? LIMIT 1
      `).get(gun, ziyaretciId);
      if (otr) {
        if ((kaynak === 'Site İçi' || kaynak === 'Doğrudan') && otr.kaynak && otr.kaynak !== 'Doğrudan') {
          kaynak = otr.kaynak;
        }
        if (!utmKaynak && otr.utmKaynak) utmKaynak = otr.utmKaynak;
      }
    } catch { /* ziyaretci_oturum henüz oluşmamış olabilir */ }
    if (kaynak === 'Site İçi') kaynak = 'Doğrudan';

    // 2.5 sn içinde çift tetiklemeyi (app.js + tema.js veya çift tık) önle.
    const dup = db.prepare(`
      SELECT id FROM afiliye_tiklama
      WHERE gun = ? AND ziyaretciId = ? AND siteId = ? AND ABS(ts - ?) <= 2500
      LIMIT 1
    `).get(gun, ziyaretciId, siteId, ts);
    if (dup) {
      return { ziyaretciId, cerezden, tekrar: true, id: dup.id };
    }

    const adpMap = adapterHaritasi(adapters);
    const meta = magazaAffiliateMeta(siteId, afiliyeAyarlari(), adpMap);

    const sonuc = db.prepare(`
      INSERT INTO afiliye_tiklama (
        gun, saat, haftaGunu, ts, ziyaretciId, ipMask, ulke, cihaz, isletim, tarayici,
        dil, ekran, kaynak, utmKaynak, yol, tamYol, siteId, magazaAd, pazar, agId,
        komisyonluMu, kuponKodu, urun, hedef, botMu
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      gun, saat, haftaGunu, ts, ziyaretciId, ipMask, ulke, cihaz, isletim, tarayici,
      dil, ekran, kaynak, utmKaynak, yol, tamYol, meta.siteId, meta.magazaAd, meta.pazar, meta.agId || null,
      meta.komisyonluMu ? 1 : 0, meta.kuponKodu, urun, hedef, botMu ? 1 : 0,
    );

    if (ts - sonTemizlikTs > 12 * 3600000) {
      sonTemizlikTs = ts;
      eskiAfiliyeKayitlariniTemizle(SAKLAMA_GUN);
    }

    return {
      id: Number(sonuc?.lastInsertRowid || 0),
      ziyaretciId,
      cerezden,
      gun,
      siteId: meta.siteId,
      komisyonluMu: meta.komisyonluMu,
    };
  } catch {
    return null;
  }
}

export function eskiAfiliyeKayitlariniTemizle(gun = SAKLAMA_GUN) {
  try {
    semaOlustur();
    const esik = Date.now() - Math.max(7, Number(gun) || SAKLAMA_GUN) * GUN_MS;
    const db = dbBaglantisi();
    const r = db.prepare('DELETE FROM afiliye_tiklama WHERE ts < ?').run(esik);
    return Number(r?.changes || 0);
  } catch {
    return 0;
  }
}

function disMagazaOlayiGecerliMi(siteId, hedef, bilinenKume) {
  const s = String(siteId || '').trim().toLowerCase();
  if (s && bilinenKume.has(s)) return true;
  if (s && SOSYAL_HARIC_RE.test(s)) return false;
  if (hedef && /^https?:\/\//i.test(hedef)) {
    try {
      const h = new URL(hedef).hostname.replace(/^www\./i, '').toLowerCase();
      if (SOSYAL_HOST_RE.test(h)) return false;
    } catch { return false; }
  }
  return Boolean(s);
}

function siteIdNormalize(siteId, hedef, bilinenKume) {
  const s = String(siteId || '').trim().toLowerCase();
  if (s && bilinenKume.has(s)) return s;
  if (hedef && /^https?:\/\//i.test(hedef)) {
    try {
      const h = new URL(hedef).hostname.replace(/^www\./i, '').toLowerCase();
      if (/polymaker\.com/.test(h)) return 'polymaker_us';
      if (/meshy\.(ai|sjv\.io)/.test(h)) return 'meshy';
      if (/hi3d\.ai/.test(h)) return 'hi3d';
      if (/crealityofficialstore\.sjv\.io/.test(h)) return 'creality';
      if (/elegoo\.sjv\.io/.test(h)) return 'elegoo_us';
      if (/flashforge\.sjv\.io/.test(h)) return 'flashforge_us';
      if (/sovol3d\.sjv\.io/.test(h)) return 'sovol_us';
      if (/usanycubic3dcom\.sjv\.io/.test(h)) return 'anycubic_us';
      if (/snapmaker\.sjv\.io/.test(h)) return 'snapmaker_us';
      if (/heygears\.pxf\.io/.test(h)) return 'heygears_us';
      if (/longertechnologyhongkonglimited\.pxf\.io/.test(h)) return 'longer_us';
      if (/overture3d\.com/.test(h)) return 'overture_us';
      if (/sunlu\.com/.test(h)) return 'sunlu_us';
      if (/proto-pasta\.com/.test(h)) return 'protopasta';
      if (/prusa3d\.com/.test(h)) {
        if (/\/fr\//i.test(hedef)) return 'prusa_fr';
        if (/\/ja\//i.test(hedef)) return 'prusa_ja';
        return 'prusa_us';
      }
    } catch { /* geç */ }
  }
  return s;
}

/**
 * Verilen tarih aralığı (`ilkGun`..`sonGun`) için 3 veri kaynağını birleştirip
 * detaylı satırlar + eksik eski JSON özet satırlarını döndürür.
 */
function birlesikKayitlariTopla({ ilkGun, sonGun, botDahil = false, kendiVid = '', kendiHaric = false, adapters = [], ayarlar = null }) {
  semaOlustur();
  const db = dbBaglantisi();
  const a = ayarlar || afiliyeAyarlari();
  const adpMap = adapterHaritasi(adapters);
  const bilinenKume = new Set([...bilinenPartnerSiteleri(), ...adpMap.keys()]);
  const metaCache = new Map();
  const metaGetir = (sid) => {
    const k = String(sid || '').toLowerCase();
    if (!metaCache.has(k)) metaCache.set(k, magazaAffiliateMeta(k, a, adpMap));
    return metaCache.get(k);
  };

  // 1) `afiliye_tiklama` tablosu
  const atKosul = ['gun >= ?', 'gun <= ?'];
  const atPar = [ilkGun, sonGun];
  if (!botDahil) atKosul.push('botMu = 0');
  if (kendiHaric && kendiVid) {
    atKosul.push('ziyaretciId != ?');
    atPar.push(kendiVid);
  }
  const atHam = db.prepare(`
    SELECT id, gun, saat, haftaGunu, ts, ziyaretciId, ipMask, ulke, cihaz, isletim, tarayici,
           dil, ekran, kaynak, utmKaynak, yol, tamYol, siteId, urun, hedef, botMu
    FROM afiliye_tiklama
    WHERE ${atKosul.join(' AND ')}
    ORDER BY ts DESC
  `).all(...atPar);

  const detayli = [];
  const dedupIndex = new Map(); // `${gun}|${vid}|${siteId}` -> [ts, ...]
  const ekleDedup = (gun, vid, sid, ts) => {
    const k = `${gun}|${vid}|${sid}`;
    const arr = dedupIndex.get(k);
    if (arr) arr.push(ts);
    else dedupIndex.set(k, [ts]);
  };
  const varMiDedup = (gun, vid, sid, ts) => {
    const arr = dedupIndex.get(`${gun}|${vid}|${sid}`);
    if (!arr) return false;
    return arr.some((t) => Math.abs(t - ts) <= 5000);
  };

  for (const r of atHam) {
    const sid = siteIdNormalize(r.siteId, r.hedef, bilinenKume);
    const meta = metaGetir(sid);
    detayli.push({
      id: `at-${r.id}`,
      kayitTipi: 'detayli',
      kaynakTablo: 'afiliye_tiklama',
      gun: r.gun,
      saat: Number(r.saat ?? yerelSaat(r.ts)),
      haftaGunu: Number(r.haftaGunu ?? haftaGunuCoz(r.ts)),
      ts: Number(r.ts),
      ziyaretciId: r.ziyaretciId,
      kendiMi: Boolean(kendiVid && r.ziyaretciId === kendiVid),
      ipMask: r.ipMask || '—',
      ulke: r.ulke || '—',
      cihaz: r.cihaz || 'Bilinmiyor',
      isletim: r.isletim || 'Diğer',
      tarayici: r.tarayici || 'Diğer',
      dil: r.dil || '—',
      ekran: r.ekran || null,
      kaynak: r.kaynak || 'Doğrudan',
      utmKaynak: r.utmKaynak || null,
      yol: r.yol || '/',
      tamYol: r.tamYol || r.yol || '/',
      siteId: meta.siteId,
      magazaAd: meta.magazaAd,
      pazar: meta.pazar,
      paraBirimi: meta.paraBirimi,
      agEtiket: meta.agEtiket,
      komisyonAralik: meta.komisyonAralik,
      komisyonluMu: meta.komisyonluMu,
      kuponKodu: meta.kuponKodu,
      kuponYuzde: meta.kuponYuzde,
      urun: r.urun || null,
      hedef: r.hedef || null,
      botMu: Boolean(r.botMu),
      adet: 1,
    });
    ekleDedup(r.gun, r.ziyaretciId, meta.siteId, Number(r.ts));
  }

  // 2) `ziyaretci_olay` (`tur = 'magaza'`) geçmiş kayıtları birleştir (mükerrer hariç)
  try {
    const tabloVar = db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='ziyaretci_olay'").get();
    if (tabloVar) {
      const zoKosul = ["e.tur = 'magaza'", 'e.gun >= ?', 'e.gun <= ?'];
      const zoPar = [ilkGun, sonGun];
      if (!botDahil) zoKosul.push('e.botMu = 0');
      if (kendiHaric && kendiVid) {
        zoKosul.push('e.ziyaretciId != ?');
        zoPar.push(kendiVid);
      }
      const zoHam = db.prepare(`
        SELECT e.id, e.gun, e.ts, e.ziyaretciId, e.yol, e.tamYol, e.hedef, e.etiket, e.siteId, e.botMu,
               o.ipMask, o.ulke, o.cihaz, o.isletim, o.tarayici, o.dil, o.ekran, o.kaynak, o.utmKaynak,
               o.aktifSureSn, o.maksKaydirma
        FROM ziyaretci_olay e
        LEFT JOIN ziyaretci_oturum o ON o.gun = e.gun AND o.ziyaretciId = e.ziyaretciId
        WHERE ${zoKosul.join(' AND ')}
        ORDER BY e.ts DESC
      `).all(...zoPar);

      for (const r of zoHam) {
        const sid = siteIdNormalize(r.siteId, r.hedef, bilinenKume);
        if (!disMagazaOlayiGecerliMi(sid, r.hedef, bilinenKume)) continue;
        // Sponsor tıklamalarını ayrı tut (sponsorlu vitrin kendi raporunda)
        if (String(r.hedef || '').startsWith('/api/sponsor/tikla/')) continue;
        const ts = Number(r.ts);
        if (varMiDedup(r.gun, r.ziyaretciId, sid, ts)) continue;
        const meta = metaGetir(sid);
        detayli.push({
          id: `zo-${r.id}`,
          kayitTipi: 'detayli',
          kaynakTablo: 'ziyaretci_olay',
          gun: r.gun,
          saat: yerelSaat(ts),
          haftaGunu: haftaGunuCoz(ts),
          ts,
          ziyaretciId: r.ziyaretciId,
          kendiMi: Boolean(kendiVid && r.ziyaretciId === kendiVid),
          ipMask: r.ipMask || '—',
          ulke: r.ulke || '—',
          cihaz: r.cihaz || 'Bilinmiyor',
          isletim: r.isletim || 'Diğer',
          tarayici: r.tarayici || 'Diğer',
          dil: r.dil || '—',
          ekran: r.ekran || null,
          kaynak: r.kaynak || 'Doğrudan',
          utmKaynak: r.utmKaynak || null,
          yol: r.yol || '/',
          tamYol: r.tamYol || r.yol || '/',
          siteId: meta.siteId,
          magazaAd: meta.magazaAd,
          pazar: meta.pazar,
          paraBirimi: meta.paraBirimi,
          agEtiket: meta.agEtiket,
          komisyonAralik: meta.komisyonAralik,
          komisyonluMu: meta.komisyonluMu,
          kuponKodu: meta.kuponKodu,
          kuponYuzde: meta.kuponYuzde,
          urun: r.etiket || null,
          hedef: r.hedef || null,
          botMu: Boolean(r.botMu),
          aktifSureSn: Number(r.aktifSureSn || 0),
          maksKaydirma: Number(r.maksKaydirma || 0),
          adet: 1,
        });
        ekleDedup(r.gun, r.ziyaretciId, meta.siteId, ts);
      }
    }
  } catch { /* ziyaretci_olay opsiyonel */ }

  detayli.sort((x, y) => y.ts - x.ts);

  // Detaylı satırların (gun, siteId) HAM sayımı (kendi/bot filtresi uygulanmadan):
  // Böylece admin "kendi tıklamalarımı gizle" deyince gizlenen tık eski JSON farkı olarak geri dönmez.
  const gunSiteDetaySayim = new Map();
  for (const r of db.prepare(`
    SELECT gun, LOWER(siteId) AS sid, COUNT(*) AS c
    FROM afiliye_tiklama
    WHERE gun >= ? AND gun <= ?
    GROUP BY gun, LOWER(siteId)
  `).all(ilkGun, sonGun)) {
    gunSiteDetaySayim.set(`${r.gun}|${r.sid}`, Number(r.c || 0));
  }
  for (const d of detayli) {
    const k = `${d.gun}|${d.siteId}`;
    gunSiteDetaySayim.set(k, Math.max(gunSiteDetaySayim.get(k) || 0, 0));
  }
  const detayliGrup = new Map();
  for (const d of detayli) {
    const k = `${d.gun}|${d.siteId}`;
    detayliGrup.set(k, (detayliGrup.get(k) || 0) + 1);
  }
  for (const [k, c] of detayliGrup.entries()) {
    if (c > (gunSiteDetaySayim.get(k) || 0)) gunSiteDetaySayim.set(k, c);
  }

  // 3) Eski `data/afiliye-tiklamalar.json` günlük sayaçları (yalnızca detaylı kayıttan fazla olan fark)
  const eskiOzet = [];
  const hamJson = tiklamaHamOku();
  for (const [gun, siteler] of Object.entries(hamJson || {})) {
    if (gun < ilkGun || gun > sonGun || !siteler || typeof siteler !== 'object') continue;
    for (const [hamSite, hamAdet] of Object.entries(siteler)) {
      const adet = Number(hamAdet) || 0;
      if (adet <= 0) continue;
      const sid = String(hamSite || '').toLowerCase();
      const mevcutDetay = gunSiteDetaySayim.get(`${gun}|${sid}`) || 0;
      const fark = adet - mevcutDetay;
      if (fark <= 0) continue;
      const meta = metaGetir(sid);
      const gunOrtasiTs = Date.parse(`${gun}T12:00:00+03:00`) || Date.now();
      eskiOzet.push({
        id: `legacy-${gun}-${sid}`,
        kayitTipi: 'eski_ozet',
        kaynakTablo: 'afiliye-tiklamalar.json',
        gun,
        saat: null,
        haftaGunu: haftaGunuCoz(gunOrtasiTs),
        ts: gunOrtasiTs,
        ziyaretciId: null,
        kendiMi: false,
        ipMask: '—',
        ulke: '—',
        cihaz: 'Özet kayıt',
        isletim: '—',
        tarayici: '—',
        dil: '—',
        ekran: null,
        kaynak: 'Özet sayaç (eski)',
        utmKaynak: null,
        yol: '—',
        tamYol: '—',
        siteId: meta.siteId,
        magazaAd: meta.magazaAd,
        pazar: meta.pazar,
        paraBirimi: meta.paraBirimi,
        agEtiket: meta.agEtiket,
        komisyonAralik: meta.komisyonAralik,
        komisyonluMu: meta.komisyonluMu,
        kuponKodu: meta.kuponKodu,
        kuponYuzde: meta.kuponYuzde,
        urun: 'Kimlik kaydı öncesi günlük özet sayaç',
        hedef: null,
        botMu: false,
        adet: fark,
      });
    }
  }
  eskiOzet.sort((x, y) => (y.gun.localeCompare(x.gun)) || (y.adet - x.adet));

  return { detayli, eskiOzet, metaGetir };
}

/** Admin üst KPI şeridi (`/api/admin/ozet`) için hızlı 30 günlük birleşik özet. */
export function afiliyeBirlesikOzet30g(adapters = []) {
  try {
    const simdi = Date.now();
    const bugun = yerelGun(simdi);
    const ilkGun = yerelGun(simdi - 29 * GUN_MS);
    const { detayli, eskiOzet } = birlesikKayitlariTopla({ ilkGun, sonGun: bugun, adapters });
    let toplam = 0;
    let komisyonlu = 0;
    let bugunTik = 0;
    const tekil = new Set();
    for (const r of detayli) {
      toplam += 1;
      if (r.komisyonluMu) komisyonlu += 1;
      if (r.gun === bugun) bugunTik += 1;
      tekil.add(r.ziyaretciId);
    }
    for (const r of eskiOzet) {
      toplam += r.adet;
      if (r.komisyonluMu) komisyonlu += r.adet;
      if (r.gun === bugun) bugunTik += r.adet;
    }
    return {
      toplamTiklama: toplam,
      komisyonluTiklama: komisyonlu,
      bugunTiklama: bugunTik,
      tekilTiklayan: tekil.size,
      detayliTiklama: detayli.length,
    };
  } catch {
    return { toplamTiklama: 0, komisyonluTiklama: 0, bugunTiklama: 0, tekilTiklayan: 0, detayliTiklama: 0 };
  }
}

/**
 * Gerçek tıklama + ziyaretçi verisine göre öncelikli aksiyonlar, kanal planı,
 * 7 günlük takvim ve partner uyumluluk kurallarını üretir.
 */
export function reklamStratejisiUret({
  gunSayisi,
  ozet,
  magazalar,
  aktifOrtaklar,
  kaynaklar,
  utmKampanyalar,
  sayfalar,
  cihazlar,
  ulkeler,
}) {
  const toplam = ozet.toplamTiklama;
  const veriYeterliMi = ozet.detayliTiklama >= 30;
  const olgunluk = toplam === 0
    ? {
        seviye: 'baslangic',
        etiket: 'İlk Trafik Aşaması',
        aciklama: 'Seçili dönemde henüz tıklama kaydı yok. Önce ücretsiz organik kanallar ve UTM takipli ilk 50–100 tıklama ile hangi mağaza ve sayfanın kazandırdığını test edin.',
        veriYeterliMi: false,
      }
    : (toplam < 30
      ? {
          seviye: 'kesif',
          etiket: 'Veri Toplama & Keşif Aşaması',
          aciklama: `Son ${gunSayisi} günde ${toplam} tıklama kaydedildi (${ozet.detayliTiklama} tanesi ziyaretçi kimlikli). İstatistiksel kesinlik için ilk hedef UTM etiketli 100+ gerçek tıklama; büyük reklam bütçesi yerine düşük maliyetli test + organik dağıtım önerilir.`,
          veriYeterliMi: false,
        }
      : (toplam < 150
        ? {
            seviye: 'buyume',
            etiket: 'Büyüme & Optimizasyon Aşaması',
            aciklama: `Son ${gunSayisi} günde ${toplam} tıklama var. Kazanan mağaza, sayfa ve saat dilimleri netleşmeye başladı; en yüksek CTR veren 2 kanala ağırlık verin.`,
            veriYeterliMi: true,
          }
        : {
            seviye: 'olcek',
            etiket: 'Ölçekleme Aşaması',
            aciklama: `Son ${gunSayisi} günde ${toplam} tıklama ile güçlü veri tabanı oluştu. Yüksek komisyonlu global ortaklarda içerik ve kampanya frekansını artırabilirsiniz.`,
            veriYeterliMi: true,
          }));

  const aksiyonlar = [];

  // 1) Kaçan komisyon (anlaşmasız mağazalar)
  const kacanMagazalar = magazalar.filter((m) => !m.komisyonluMu && m.tiklama > 0);
  if (ozet.anlasmasizTiklama > 0 && kacanMagazalar.length > 0) {
    const kacanOran = toplam > 0 ? Math.round((ozet.anlasmasizTiklama / toplam) * 100) : 0;
    const ilk3 = kacanMagazalar.slice(0, 3);
    aksiyonlar.push({
      oncelik: kacanOran >= 60 ? 'KRİTİK' : 'YÜKSEK',
      kod: 'kacan_komisyon',
      baslik: `Tıklamaların %${kacanOran} oranı (${ozet.anlasmasizTiklama} tık) henüz komisyonsuz mağazalara gidiyor`,
      ozet: `En çok tıklanan anlaşmasız mağazalar: ${ilk3.map((m) => `${m.magazaAd} (${m.tiklama})`).join(', ')}. Bu mağazalar zaten trafik alıyor; ortaklık bağlandığı anda mevcut trafikten ek reklam harcamadan gelir oluşur.`,
      adimlar: ilk3.map((m) => `${m.magazaAd}: ${m.basvuruOneri}`),
      link: { metin: 'Ortaklık ayarlarını aç →', href: '/admin.html#gelir' },
    });
  }

  // 2) Polymaker ERDALKESKIN (%15 ilk sipariş indirimi) fırsatı
  const poly = aktifOrtaklar.find((o) => o.siteId === 'polymaker_us');
  if (poly) {
    aksiyonlar.push({
      oncelik: poly.tiklama === 0 ? 'YÜKSEK' : 'FIRSAT',
      kod: 'polymaker_promo',
      baslik: poly.tiklama === 0
        ? 'Polymaker %15 indirim kodunuz (ERDALKESKIN) henüz tıklama almadı'
        : `Polymaker (${poly.tiklama} tık) — ERDALKESKIN %15 koduyla dönüşümü artırın`,
      ozet: 'Kullanıcıya ilk siparişte %15 net indirim (%5 size komisyon) sunmak soğuk kitlede en hızlı dönüşen kancadır. US/Global filament paylaşımlarında kod mutlaka görünür olmalı.',
      adimlar: [
        'Borsa Kartı Stüdyosu’nda (/borsa-kart.html) US pazarını seçip "İlk sipariş kod indirimini uygula" açıkken haftada 2–3 kart paylaşın.',
        'YouTube Shorts / Reels / TikTok açıklamasına ve sabit yoruma shop.polymaker.com/ERDALKESKIN + %15 notu ekleyin.',
        'DİKKAT: Polymaker kuralı gereği Google Ads’te marka/link reklamı çıkmayın; organik video ve topluluk içeriği kullanın.',
      ],
      link: { metin: 'Borsa Kartı oluştur →', href: '/borsa-kart.html' },
    });
  }

  // 3) 0 tık alan USD/EUR aktif global ortaklar
  const sifirGlobal = aktifOrtaklar.filter((o) => o.pazar !== 'TR' && o.tiklama === 0);
  if (sifirGlobal.length > 0) {
    const ornekler = sifirGlobal.slice(0, 6).map((o) => o.magazaAd).join(', ');
    aksiyonlar.push({
      oncelik: ozet.komisyonluTiklama === 0 ? 'KRİTİK' : 'YÜKSEK',
      kod: 'global_aktif_ortaklar',
      baslik: `${sifirGlobal.length} aktif global ortağınız (USD/EUR) bu dönemde 0 tıklama aldı`,
      ozet: `Onaylı ve hazır bekleyen ortaklar: ${ornekler}${sifirGlobal.length > 6 ? ` (+${sifirGlobal.length - 6} mağaza)` : ''}. Tek bir 3D yazıcı satışı (~$250 × %5 = ~$12,5) onlarca TR filament tıklamasına eşdeğerdir.`,
      adimlar: [
        'Haftalık paylaşımların en az %50’sini İngilizce (/en, /en/cost-calculator, /en/guides/...) olarak global gruplara yönlendirin.',
        'Creality, Elegoo, Flashforge, Sovol ve Snapmaker karşılaştırma/düello sayfalarını ilgili Reddit/Facebook topluluklarında paylaşın.',
        'Meshy AI ortaklık linkini "Fotoğraftan STL üret → Baskı maliyetini hesapla" kısa videolarıyla destekleyin.',
      ],
      link: { metin: 'Global EN sayfayı gör →', href: '/en' },
    });
  }

  // 4) UTM kampanya takibi eksikliği
  if (ozet.detayliTiklama > 0 && utmKampanyalar.length === 0) {
    aksiyonlar.push({
      oncelik: 'ORTA',
      kod: 'utm_eksik',
      baslik: 'Paylaşımlarda UTM kampanya etiketi yok — hangi gönderi sattırıyor görünmüyor',
      ozet: 'Detaylı tıklamaların hiçbirinde utm_source / utm_campaign parametresi yakalanmadı. UTM kullanmadan hangi Facebook grubu, Reddit başlığı veya videonun kazandırdığını ölçemezsiniz.',
      adimlar: [
        'Aşağıdaki "UTM Link Oluşturucu" sekmesinden her kanal için hazır etiketli link kopyalayın.',
        'Örnek: /en/cost-calculator?utm_source=reddit&utm_campaign=r3dprinting-stl',
      ],
      link: { metin: 'UTM link oluştur →', href: '#sekme-utm' },
    });
  } else if (utmKampanyalar.length > 0) {
    const liderUtm = utmKampanyalar[0];
    aksiyonlar.push({
      oncelik: 'FIRSAT',
      kod: 'utm_lider',
      baslik: `En çok tıklama getiren kampanya: ${liderUtm.utm} (${liderUtm.tiklama} tık)`,
      ozet: `Bu kampanyadan gelen ${liderUtm.tiklama} tıklamanın ${liderUtm.komisyonlu} tanesi komisyonlu mağazalara yönlendi. Benzer başlık ve kancayı haftalık olarak tekrarlayın.`,
      adimlar: [
        `${liderUtm.utm} formatını farklı bir popüler model/filamentle yeniden üretin.`,
        'Düşük performanslı UTM kampanyalarının hedef sayfasını ana sayfa yerine /maliyet.html veya /borsa olarak A/B test edin.',
      ],
      link: null,
    });
  }

  // 5) En iyi sayfa / CTR optimizasyonu
  if (ozet.toplamZiyaretci >= 5) {
    const ctr = ozet.ctrYuzde;
    if (ctr < 8) {
      aksiyonlar.push({
        oncelik: 'YÜKSEK',
        kod: 'ctr_artir',
        baslik: `Ziyaretçiden mağaza tıklamasına dönüşüm oranı (CTR) %${ctr.toFixed(1)}`,
        ozet: `${ozet.toplamZiyaretci} gerçek ziyaretçiden ${ozet.tekilTiklayan} kişi mağaza bağlantısına tıkladı. Araç sayfalarında ("en ucuz filament" / "en ucuz yazıcı") çağrı butonlarını daha belirgin yapmak tıklamaları hızla artırır.`,
        adimlar: [
          'Reklamlarda ziyaretçiyi boş arama kutusuna değil, doğrudan hazır sonuçlu sayfalara (/borsa, /en/cost-calculator, popüler model araması) indirin.',
          'İlk siparişte indirim kodu olan ürünlerde (Polymaker ERDALKESKIN -%15) kancayı gönderi metnine yazın.',
        ],
        link: null,
      });
    } else if (sayfalar.length > 0) {
      const enIyiSayfa = sayfalar[0];
      aksiyonlar.push({
        oncelik: 'FIRSAT',
        kod: 'kazanan_sayfa',
        baslik: `En yüksek mağaza çıkışı "${enIyiSayfa.yol}" sayfasından (${enIyiSayfa.tiklama} tık)`,
        ozet: `Genel mağaza CTR oranınız %${ctr.toFixed(1)} ile sağlıklı. Reklam ve sosyal medya trafiğini öncelikle bu yüksek dönüşümlü sayfaya yönlendirin.`,
        adimlar: [
          `${enIyiSayfa.yol} sayfası için haftalık 2 yeni UTM bağlantılı paylaşım çıkın.`,
          'Sayfadaki en çok tıklanan markalar için ek indirim/kupon iş birliği talep edin.',
        ],
        link: null,
      });
    }
  }

  // 6) Cihaz dağılımı (Mobil vs Masaüstü)
  const mobil = cihazlar.find((c) => c.cihaz === 'Mobil');
  const masa = cihazlar.find((c) => c.cihaz === 'Masaüstü');
  if (mobil && mobil.tiklama > 0 && mobil.payYuzde >= 60) {
    aksiyonlar.push({
      oncelik: 'ORTA',
      kod: 'mobil_odak',
      baslik: `Tıklamaların %${mobil.payYuzde}'i mobilden geliyor — dikey içerik öncelikli`,
      ozet: 'Hedef kitleniz çoğunlukla telefondan mağazaya geçiyor. Reels / Shorts / TikTok (9:16) ve dikey Borsa Kartı formatı masaüstü banner’lara göre çok daha iyi dönüşür.',
      adimlar: [
        'Borsa Kartı Stüdyosu’nda 1080×1350 (dikey) boyutu tercih edin.',
        'Kısa, tek bakışta okunan fiyat farkı görselleri kullanın.',
      ],
      link: { metin: 'Dikey kart üret →', href: '/borsa-kart.html' },
    });
  } else if (masa && masa.tiklama > 0 && masa.payYuzde >= 65) {
    aksiyonlar.push({
      oncelik: 'ORTA',
      kod: 'masaustu_odak',
      baslik: `Tıklamaların %${masa.payYuzde}'i masaüstünden — STL araç & Reddit trafiği güçlü`,
      ozet: '3D yazıcı kullanıcıları slicer (Cura/Orca/Bambu Studio) kullanırken masaüstünde maliyet ve filament arıyor. Reddit, Printables ve YouTube yatay inceleme yorumları çok etkilidir.',
      adimlar: [
        'STL/3MF maliyet hesaplayıcıyı (/maliyet.html & /en/cost-calculator) Printables/MakerWorld açıklamalarına ekleyin.',
        'Yüksek sepetli 3D yazıcı karşılaştırmalarında masaüstü kullanıcıları daha kolay satın alır.',
      ],
      link: null,
    });
  }

  // En iyi saat metni
  const enIyiSaatStr = ozet.enIyiSaat
    ? `${String(ozet.enIyiSaat.saat).padStart(2, '0')}:00 – ${String((ozet.enIyiSaat.saat + 2) % 24).padStart(2, '0')}:00 (TSİ)`
    : '20:00 – 22:30 (TSİ) · Global: 17:00 – 21:00 (TSİ / US sabah-öğle)';

  const kaynakTik = (isimRe) => kaynaklar
    .filter((k) => isimRe.test(k.kaynak))
    .reduce((t, k) => t + k.tiklama, 0);

  // Kanal bazlı reklam & dağıtım planı (toplam bütçe payı = %100)
  const trPayi = ulkeler.find((u) => u.ulke === 'TR')?.tiklama || 0;
  const globalPayi = ulkeler.filter((u) => u.ulke !== 'TR' && u.ulke !== '—').reduce((t, u) => t + u.tiklama, 0);
  const globalAgirlik = globalPayi >= trPayi ? 1 : 0;

  const kanalPlani = [
    {
      kanal: 'Kısa Video (Reels · Shorts · TikTok)',
      tur: 'Organik + Mikro Boost',
      hedefPazar: 'Global (EN) + TR',
      oncelik: 'Yüksek',
      butcePayiYuzde: 30,
      eforPayiYuzde: 30,
      mevcutTiklama: kaynakTik(/instagram|youtube|tiktok/i),
      hedefSayfa: '/en/cost-calculator ve /maliyet.html',
      enIyiSaat: enIyiSaatStr,
      kanca: '"Bu figürü basmak gerçekten kaç TL/$ tutuyor?" + Polymaker ERDALKESKIN (%15 indirim) & Meshy AI → STL maliyet hesabı.',
      utm: { source: 'reels', medium: 'short_video', campaign: 'stl-maliyet-polymaker' },
      uyari: 'Polymaker kuralına %100 uygundur. Linki biyografiye ve sabit yoruma koyun.',
    },
    {
      kanal: 'Facebook Grupları + Canlı Borsa Kartı',
      tur: 'Organik',
      hedefPazar: 'TR + Global (EN/FR)',
      oncelik: 'Yüksek',
      butcePayiYuzde: 10,
      eforPayiYuzde: 25,
      mevcutTiklama: kaynakTik(/facebook/i),
      hedefSayfa: '/borsa ve /en',
      enIyiSaat: enIyiSaatStr,
      kanca: '/borsa-kart.html ile günlük stoklu dip fiyat PNG kartı + ilk yoruma canlı link ve ERDALKESKIN %15 kodu.',
      utm: { source: 'facebook', medium: 'group_post', campaign: 'gunluk-borsa-karti' },
      uyari: 'Linki gönderi gövdesine değil İLK YORUMA koyun (erişim 3–5× artar).',
    },
    {
      kanal: 'Reddit (r/3Dprinting · r/3dprintingdeals · r/3DYazici)',
      tur: 'Organik Topluluk',
      hedefPazar: 'Global (US/EU) + TR',
      oncelik: globalAgirlik ? 'Kritik' : 'Yüksek',
      butcePayiYuzde: 10,
      eforPayiYuzde: 20,
      mevcutTiklama: kaynakTik(/reddit/i),
      hedefSayfa: '/en/cost-calculator ve /en/guides/meshy-vs-hi3d-3d-printing-cost',
      enIyiSaat: '16:30 – 19:30 TSİ (US Doğu sabah saati)',
      kanca: 'Veri/araç paylaşımı: "Tarayıcıda çalışan ücretsiz STL/3MF maliyet hesaplayıcı + canlı stoklu makara takibi (kayıt yok)".',
      utm: { source: 'reddit', medium: 'community', campaign: 'en-tool-launch' },
      uyari: 'Doğrudan affiliate linki atmayın; kendi sitenizin karşılaştırma sayfasını paylaşın (9:1 kuralı).',
    },
    {
      kanal: 'Telegram & WhatsApp Fırsat Kanalı',
      tur: 'Retention / Tekrar Trafik',
      hedefPazar: 'TR + Global',
      oncelik: 'Orta',
      butcePayiYuzde: 5,
      eforPayiYuzde: 10,
      mevcutTiklama: kaynakTik(/telegram|whatsapp/i),
      hedefSayfa: '/borsa',
      enIyiSaat: '12:30 ve 20:30 TSİ',
      kanca: 'Otonom radarın yakaladığı %15+ gerçek fiyat düşüşleri (günde 2–4 seçkin fırsat, spam yok).',
      utm: { source: 'telegram', medium: 'channel', campaign: 'gunluk-firsat' },
      uyari: 'Sadece gerçek dip fiyatları paylaşın; her 4 gönderide 1 maliyet aracı hatırlatın.',
    },
    {
      kanal: 'SEO & Printables / MakerWorld / Blog Widget',
      tur: 'Kalıcı Organik',
      hedefPazar: 'Global (EN/FR/JP) + TR',
      oncelik: 'Yüksek',
      butcePayiYuzde: 15,
      eforPayiYuzde: 10,
      mevcutTiklama: kaynakTik(/google|bing|yandex|chatgpt|perplexity/i),
      hedefSayfa: '/widget · /en/cost-calculator · düello rehberleri',
      enIyiSaat: '7/24 arama niyeti',
      kanca: 'Model "Make" paylaşımlarında baskı maliyeti linki + 3D yazıcı bloglarına tek satırlık ücretsiz canlı fiyat widget’ı.',
      utm: { source: 'printables', medium: 'referral', campaign: 'make-cost-note' },
      uyari: 'Yıllarca ücretsiz, yüksek satın alma niyetli (sıcak) arama trafiği üretir.',
    },
    {
      kanal: 'Ücretli Test Reklamları (Meta / Arama — Kendi Aracınıza)',
      tur: 'Ücretli Test',
      hedefPazar: 'TR (ucuz CPC) & Global (yüksek gelir)',
      oncelik: veriYeterliMi ? 'Yüksek' : 'Düşük (önce organik)',
      butcePayiYuzde: 30,
      eforPayiYuzde: 5,
      mevcutTiklama: 0,
      hedefSayfa: '/maliyet.html ve /en/cost-calculator (ASLA direkt affiliate link değil!)',
      enIyiSaat: enIyiSaatStr,
      kanca: '"3D Baskı Maliyetini 2 Saniyede Hesapla — Ücretsiz Araç" reklamıyla sitenize çekip, içeride doğal affiliate teklifi sunun.',
      utm: { source: 'meta_ads', medium: 'cpc', campaign: 'maliyet-araci-test' },
      uyari: 'YASAK: Polymaker/marka adı üzerine Google Ads teklifi vermek ve doğrudan affiliate linkini reklama koymak yasaktır.',
    },
  ];

  // 7 günlük pratik yayın takvimi
  const haftalikTakvim = [
    { gun: 'Pazartesi', pazar: 'TR', kanal: 'Facebook Grupları + Telegram', saat: '20:30', icerik: 'Haftanın en ucuz stoklu 1 kg PLA/PETG Borsa Kartı (/borsa-kart.html) — link ilk yorumda.' },
    { gun: 'Salı', pazar: 'Global (EN)', kanal: 'Reddit + Facebook (EN)', saat: '17:30', icerik: 'US Filament Borsa Kartı — Polymaker ERDALKESKIN (%15 ilk sipariş indirimi) vurgulu.' },
    { gun: 'Çarşamba', pazar: 'TR + EN', kanal: 'Reels · Shorts · TikTok', saat: '19:30', icerik: '25 sn video: "Bu modeli basmak gerçekten ne kadar tutuyor?" (Meshy/STL → Maliyet Hesaplayıcı).' },
    { gun: 'Perşembe', pazar: 'Global (EN/FR)', kanal: 'Facebook + X / Reddit', saat: '18:00', icerik: 'Impact 3D Yazıcı karşılaştırması (Creality / Elegoo / Flashforge / Sovol / Snapmaker düello rehberi).' },
    { gun: 'Cuma', pazar: 'TR', kanal: 'Telegram + WhatsApp + FB', saat: '20:00', icerik: 'Hafta sonu baskı alışverişi: Mağaza Farkı Radarı (aynı üründe mağazalar arası en büyük makas).' },
    { gun: 'Cumartesi', pazar: 'Global (EN)', kanal: 'Reels · Shorts · TikTok', saat: '17:00', icerik: '15 sn video: "Stop overpaying for 1kg filament" + Polymaker %15 kod + SUNLU/Overture kıyas.' },
    { gun: 'Pazar', pazar: 'TR + Global', kanal: 'Analiz & Printables', saat: '15:00', icerik: 'Bu sayfadan haftalık tıklama & UTM raporunu incele + Printables/MakerWorld’e 1 baskı maliyeti notu ekle.' },
  ];

  const uyumlulukKurallari = [
    'Polymaker kuralı: Polymaker markasını taklit etmek veya affiliate linkiyle Google Ads reklamı yayınlamak yasaktır. Kendi ortaklık kodunuzu (ERDALKESKIN) kendi alışverişinizde kullanmayın.',
    'Reddit topluluk kuralı: Doğrudan affiliate/kısaltılmış link paylaşmayın; değer üreten kendi karşılaştırma veya maliyet hesaplayıcı sayfanızı paylaşın.',
    'Facebook erişim kuralı: Gönderi içine dış link koymayın; PNG borsa kartı + metin paylaşın, linki ilk yoruma bırakın.',
    'Şeffaflık (KVKK / FTC): Tüm ortaklık bağlantıları `rel="sponsored nofollow"` taşır; fiyat ve "en ucuz" sıralaması komisyondan bağımsızdır.',
  ];

  return {
    olgunluk,
    enIyiSaatStr,
    oncelikliAksiyonlar: aksiyonlar,
    kanalPlani,
    haftalikTakvim,
    uyumlulukKurallari,
  };
}

/**
 * `/admin-afiliye.html` sayfasının tüm verisini tek çağrıda döner.
 */
export function afiliyeDetayRaporu({
  gunSayisi = 30,
  seciliGun = null,
  site = null,
  pazar = 'tumu',
  durum = 'tumu',
  kaynak = null,
  arama = null,
  botDahil = false,
  kendiVid = null,
  kendiHaric = false,
  eskiOzetDahil = true,
  adapters = [],
} = {}) {
  semaOlustur();
  const db = dbBaglantisi();
  const simdi = Date.now();
  const bugun = yerelGun(simdi);
  const pencere = Math.max(1, Math.min(365, Number(gunSayisi) || 30));
  const temizKendi = temizVid(kendiVid);
  const ayarlar = afiliyeAyarlari();
  const adpMap = adapterHaritasi(adapters);

  const gunListesi = [];
  for (let i = pencere - 1; i >= 0; i--) {
    gunListesi.push(yerelGun(simdi - i * GUN_MS));
  }
  const ilkGun = gunListesi[0];
  const oncekiSonGun = yerelGun(simdi - pencere * GUN_MS);
  const oncekiIlkGun = yerelGun(simdi - (pencere * 2 - 1) * GUN_MS);

  const { detayli: hamDetayli, eskiOzet: hamEskiOzet } = birlesikKayitlariTopla({
    ilkGun,
    sonGun: bugun,
    botDahil,
    kendiVid: temizKendi,
    kendiHaric,
    adapters,
    ayarlar,
  });

  // Önceki dönem toplamı (trend karşılaştırması)
  const onceki = birlesikKayitlariTopla({
    ilkGun: oncekiIlkGun,
    sonGun: oncekiSonGun,
    botDahil,
    kendiVid: temizKendi,
    kendiHaric,
    adapters,
    ayarlar,
  });
  const oncekiToplam = onceki.detayli.length + (eskiOzetDahil ? onceki.eskiOzet.reduce((t, r) => t + r.adet, 0) : 0);

  // Filtre seçenekleri (filtresiz ham dönem verisinden)
  const mevcutMagazalarMap = new Map();
  const mevcutKaynaklarSet = new Set();
  for (const r of [...hamDetayli, ...hamEskiOzet]) {
    if (!mevcutMagazalarMap.has(r.siteId)) mevcutMagazalarMap.set(r.siteId, r.magazaAd);
    if (r.kayitTipi === 'detayli' && r.kaynak) mevcutKaynaklarSet.add(r.kaynak);
  }

  // Aktif filtreleri uygula
  const temizGun = /^\d{4}-\d{2}-\d{2}$/.test(String(seciliGun || '')) ? String(seciliGun) : null;
  const temizSite = site && site !== 'tumu' ? String(site).trim().toLowerCase() : null;
  const temizPazar = pazar && pazar !== 'tumu' ? String(pazar).trim() : null;
  const temizDurum = ['komisyonlu', 'anlasmasiz'].includes(durum) ? durum : 'tumu';
  const temizKaynak = kaynak && kaynak !== 'tumu' ? String(kaynak).trim() : null;
  const temizArama = arama ? String(arama).trim().toLocaleLowerCase('tr-TR') : '';

  const eslesir = (r, gunHaric = false) => {
    if (!gunHaric && temizGun && r.gun !== temizGun) return false;
    if (temizSite && r.siteId !== temizSite) return false;
    if (temizPazar) {
      if (temizPazar === 'GLOBAL_ALL') {
        if (r.pazar === 'TR') return false;
      } else if (r.pazar.toUpperCase() !== temizPazar.toUpperCase()) {
        return false;
      }
    }
    if (temizDurum === 'komisyonlu' && !r.komisyonluMu) return false;
    if (temizDurum === 'anlasmasiz' && r.komisyonluMu) return false;
    if (temizKaynak && r.kaynak !== temizKaynak) return false;
    if (temizArama) {
      const samanlik = [
        r.ziyaretciId, r.siteId, r.magazaAd, r.urun, r.yol, r.tamYol,
        r.kaynak, r.utmKaynak, r.ulke, r.ipMask, r.cihaz, r.tarayici, r.kuponKodu, r.hedef,
      ].filter(Boolean).join(' ').toLocaleLowerCase('tr-TR');
      if (!samanlik.includes(temizArama)) return false;
    }
    return true;
  };

  // Günlük trend her zaman seçili gün HARİÇ diğer filtrelere göre çizilir (böylece kullanıcı grafikten gün değiştirebilir!)
  const trendDetay = hamDetayli.filter((r) => eslesir(r, true));
  const trendEski = eskiOzetDahil ? hamEskiOzet.filter((r) => eslesir(r, true)) : [];

  const detayli = hamDetayli.filter((r) => eslesir(r, false));
  const eskiOzet = eskiOzetDahil ? hamEskiOzet.filter((r) => eslesir(r, false)) : [];

  // Ziyaretçi tabanı (CTR & geri dönen tespiti için `ziyaretci_oturum`)
  const gunZiyaretMap = new Map();
  const kaynakZiyaretMap = new Map();
  const sayfaZiyaretMap = new Map();
  let toplamZiyaretci = 0;
  const vidGunSayi = new Map();
  const vidOturumMeta = new Map();

  try {
    const varMi = db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='ziyaretci_oturum'").get();
    if (varMi) {
      const oKosul = ['gun >= ?', 'gun <= ?'];
      const oPar = [temizGun || ilkGun, temizGun || bugun];
      if (!botDahil) oKosul.push('botMu = 0');
      if (kendiHaric && temizKendi) {
        oKosul.push('ziyaretciId != ?');
        oPar.push(temizKendi);
      }

      const tot = db.prepare(`
        SELECT COUNT(DISTINCT ziyaretciId) AS c
        FROM ziyaretci_oturum
        WHERE ${oKosul.join(' AND ')}
      `).get(...oPar);
      toplamZiyaretci = Number(tot?.c || 0);

      for (const r of db.prepare(`
        SELECT kaynak, COUNT(DISTINCT ziyaretciId) AS c
        FROM ziyaretci_oturum
        WHERE ${oKosul.join(' AND ')}
        GROUP BY kaynak
      `).all(...oPar)) {
        kaynakZiyaretMap.set(r.kaynak || 'Doğrudan', Number(r.c || 0));
      }

      for (const r of db.prepare(`
        SELECT ilkYol AS yol, COUNT(DISTINCT ziyaretciId) AS c
        FROM ziyaretci_oturum
        WHERE ${oKosul.join(' AND ')}
        GROUP BY ilkYol
      `).all(...oPar)) {
        sayfaZiyaretMap.set(r.yol || '/', Number(r.c || 0));
      }

      // Trend grafiği için günlük tekil ziyaretçi
      const tKosul = ['gun >= ?', 'gun <= ?'];
      const tPar = [ilkGun, bugun];
      if (!botDahil) tKosul.push('botMu = 0');
      if (kendiHaric && temizKendi) { tKosul.push('ziyaretciId != ?'); tPar.push(temizKendi); }
      for (const r of db.prepare(`
        SELECT gun, COUNT(*) AS c FROM ziyaretci_oturum
        WHERE ${tKosul.join(' AND ')} GROUP BY gun
      `).all(...tPar)) {
        gunZiyaretMap.set(r.gun, Number(r.c || 0));
      }

      // Tıklayan ziyaretçilerin toplam aktif gün & oturum derinliği
      const vidler = [...new Set(detayli.map((r) => r.ziyaretciId))];
      if (vidler.length) {
        const ph = vidler.map(() => '?').join(',');
        for (const r of db.prepare(`
          SELECT ziyaretciId, COUNT(DISTINCT gun) AS gunSayi,
                 COALESCE(SUM(aktifSureSn), 0) AS aktifSureSn,
                 COALESCE(MAX(maksKaydirma), 0) AS maksKaydirma,
                 COALESCE(SUM(sayfaSayisi), 0) AS sayfaSayisi
          FROM ziyaretci_oturum
          WHERE ziyaretciId IN (${ph})
          GROUP BY ziyaretciId
        `).all(...vidler)) {
          vidGunSayi.set(r.ziyaretciId, Number(r.gunSayi || 1));
          vidOturumMeta.set(r.ziyaretciId, {
            aktifSureSn: Number(r.aktifSureSn || 0),
            maksKaydirma: Number(r.maksKaydirma || 0),
            sayfaSayisi: Number(r.sayfaSayisi || 0),
          });
        }
      }
    }
  } catch { /* ziyaretci_oturum opsiyonel */ }

  // `afiliye_tiklama` içinden de geri dönen gün sayısını birleştir
  const atVidGun = new Map();
  for (const r of hamDetayli) {
    if (!atVidGun.has(r.ziyaretciId)) atVidGun.set(r.ziyaretciId, new Set());
    atVidGun.get(r.ziyaretciId).add(r.gun);
  }
  for (const r of detayli) {
    const gSay = Math.max(vidGunSayi.get(r.ziyaretciId) || 0, atVidGun.get(r.ziyaretciId)?.size || 1);
    r.geriDonen = gSay > 1;
  }

  // Günlük trend dizisi
  const trendMap = new Map();
  for (const g of gunListesi) {
    trendMap.set(g, {
      gun: g,
      toplam: 0,
      komisyonlu: 0,
      anlasmasiz: 0,
      eskiOzet: 0,
      tekilSet: new Set(),
      ziyaretci: gunZiyaretMap.get(g) || 0,
    });
  }
  for (const r of trendDetay) {
    const b = trendMap.get(r.gun);
    if (!b) continue;
    b.toplam += 1;
    if (r.komisyonluMu) b.komisyonlu += 1;
    else b.anlasmasiz += 1;
    b.tekilSet.add(r.ziyaretciId);
  }
  for (const r of trendEski) {
    const b = trendMap.get(r.gun);
    if (!b) continue;
    b.toplam += r.adet;
    b.eskiOzet += r.adet;
    if (r.komisyonluMu) b.komisyonlu += r.adet;
    else b.anlasmasiz += r.adet;
  }
  const gunlukTrend = gunListesi.map((g) => {
    const b = trendMap.get(g);
    return {
      gun: b.gun,
      toplam: b.toplam,
      komisyonlu: b.komisyonlu,
      anlasmasiz: b.anlasmasiz,
      eskiOzet: b.eskiOzet,
      tekilTiklayan: b.tekilSet.size,
      ziyaretci: b.ziyaretci,
    };
  });

  // Saatlik dağılım + Haftanın günü + 7×24 ısı haritası (yalnızca zaman damgalı detaylı tıklamalardan)
  const saatlikDagilim = Array.from({ length: 24 }, (_, saat) => ({ saat, toplam: 0, komisyonlu: 0 }));
  const haftaGunuDagilim = HAFTA_GUNLERI.map((etiket, gunNo) => ({ gunNo, etiket, toplam: 0, komisyonlu: 0 }));
  const isiHaritasi = Array.from({ length: 7 }, () => Array(24).fill(0));

  const magazaMap = new Map();
  const kaynakMap = new Map();
  const utmMap = new Map();
  const sayfaMap = new Map();
  const ulkeMap = new Map();
  const cihazMap = new Map();
  const tarayiciMap = new Map();
  const urunMap = new Map();
  const vidMap = new Map();
  const gunGrupMap = new Map();

  const tekilTiklayanSet = new Set();
  let komisyonluTiklama = 0;
  let anlasmasizTiklama = 0;
  let eskiOzetTiklama = 0;
  let bugunTiklama = 0;

  const magazaKutu = (r) => {
    let m = magazaMap.get(r.siteId);
    if (!m) {
      const meta = magazaAffiliateMeta(r.siteId, ayarlar, adpMap);
      m = {
        ...meta,
        tiklama: 0,
        detayliTiklama: 0,
        eskiOzetTiklama: 0,
        tekilSet: new Set(),
        sonTikTs: 0,
      };
      magazaMap.set(r.siteId, m);
    }
    return m;
  };

  const gunGrupKutu = (gun) => {
    let gg = gunGrupMap.get(gun);
    if (!gg) {
      gg = {
        gun,
        toplam: 0,
        komisyonlu: 0,
        anlasmasiz: 0,
        eskiOzet: 0,
        tekilSet: new Set(),
        magazaSay: new Map(),
        kayitlar: [],
      };
      gunGrupMap.set(gun, gg);
    }
    return gg;
  };

  for (const r of detayli) {
    if (r.komisyonluMu) komisyonluTiklama += 1;
    else anlasmasizTiklama += 1;
    if (r.gun === bugun) bugunTiklama += 1;
    tekilTiklayanSet.add(r.ziyaretciId);

    const h = Math.max(0, Math.min(23, Number(r.saat) || 0));
    const wd = Math.max(0, Math.min(6, Number(r.haftaGunu) || 0));
    saatlikDagilim[h].toplam += 1;
    if (r.komisyonluMu) saatlikDagilim[h].komisyonlu += 1;
    haftaGunuDagilim[wd].toplam += 1;
    if (r.komisyonluMu) haftaGunuDagilim[wd].komisyonlu += 1;
    isiHaritasi[wd][h] += 1;

    // Mağaza
    const mk = magazaKutu(r);
    mk.tiklama += 1;
    mk.detayliTiklama += 1;
    mk.tekilSet.add(r.ziyaretciId);
    if (r.ts > mk.sonTikTs) mk.sonTikTs = r.ts;

    // Kaynak
    const kn = r.kaynak || 'Doğrudan';
    let kk = kaynakMap.get(kn);
    if (!kk) { kk = { kaynak: kn, tiklama: 0, komisyonlu: 0, tekilSet: new Set() }; kaynakMap.set(kn, kk); }
    kk.tiklama += 1;
    if (r.komisyonluMu) kk.komisyonlu += 1;
    kk.tekilSet.add(r.ziyaretciId);

    // UTM
    if (r.utmKaynak) {
      let uk = utmMap.get(r.utmKaynak);
      if (!uk) { uk = { utm: r.utmKaynak, tiklama: 0, komisyonlu: 0, tekilSet: new Set() }; utmMap.set(r.utmKaynak, uk); }
      uk.tiklama += 1;
      if (r.komisyonluMu) uk.komisyonlu += 1;
      uk.tekilSet.add(r.ziyaretciId);
    }

    // Sayfa
    const sy = r.yol || '/';
    let sk = sayfaMap.get(sy);
    if (!sk) { sk = { yol: sy, tiklama: 0, komisyonlu: 0, tekilSet: new Set() }; sayfaMap.set(sy, sk); }
    sk.tiklama += 1;
    if (r.komisyonluMu) sk.komisyonlu += 1;
    sk.tekilSet.add(r.ziyaretciId);

    // Ülke
    const ul = r.ulke || '—';
    let ulk = ulkeMap.get(ul);
    if (!ulk) { ulk = { ulke: ul, tiklama: 0, komisyonlu: 0, tekilSet: new Set() }; ulkeMap.set(ul, ulk); }
    ulk.tiklama += 1;
    if (r.komisyonluMu) ulk.komisyonlu += 1;
    ulk.tekilSet.add(r.ziyaretciId);

    // Cihaz & Tarayıcı
    cihazMap.set(r.cihaz || 'Bilinmiyor', (cihazMap.get(r.cihaz || 'Bilinmiyor') || 0) + 1);
    tarayiciMap.set(r.tarayici || 'Diğer', (tarayiciMap.get(r.tarayici || 'Diğer') || 0) + 1);

    // Ürün
    if (r.urun) {
      const uKey = `${r.siteId}|${r.urun}`;
      let up = urunMap.get(uKey);
      if (!up) {
        up = {
          urun: r.urun,
          siteId: r.siteId,
          magazaAd: r.magazaAd,
          komisyonluMu: r.komisyonluMu,
          kuponKodu: r.kuponKodu,
          tiklama: 0,
          sonTikTs: 0,
          hedef: r.hedef,
        };
        urunMap.set(uKey, up);
      }
      up.tiklama += 1;
      if (r.ts > up.sonTikTs) up.sonTikTs = r.ts;
    }

    // Ziyaretçi profili ("Sıcak Alıcılar")
    let vp = vidMap.get(r.ziyaretciId);
    if (!vp) {
      const om = vidOturumMeta.get(r.ziyaretciId);
      vp = {
        ziyaretciId: r.ziyaretciId,
        kendiMi: r.kendiMi,
        geriDonen: r.geriDonen,
        ipMask: r.ipMask,
        ulke: r.ulke,
        cihaz: r.cihaz,
        isletim: r.isletim,
        tarayici: r.tarayici,
        kaynak: r.kaynak,
        utmKaynak: r.utmKaynak,
        tiklama: 0,
        komisyonluTiklama: 0,
        magazaMap: new Map(),
        ilkGun: r.gun,
        sonGun: r.gun,
        sonTs: r.ts,
        aktifSureSn: om?.aktifSureSn || r.aktifSureSn || 0,
        maksKaydirma: om?.maksKaydirma || r.maksKaydirma || 0,
        sayfaSayisi: om?.sayfaSayisi || 0,
      };
      vidMap.set(r.ziyaretciId, vp);
    }
    vp.tiklama += 1;
    if (r.komisyonluMu) vp.komisyonluTiklama += 1;
    vp.magazaMap.set(r.magazaAd, (vp.magazaMap.get(r.magazaAd) || 0) + 1);
    if (r.gun < vp.ilkGun) vp.ilkGun = r.gun;
    if (r.gun > vp.sonGun) vp.sonGun = r.gun;
    if (r.ts > vp.sonTs) vp.sonTs = r.ts;
    if ((vp.kaynak === 'Doğrudan' || !vp.kaynak) && r.kaynak && r.kaynak !== 'Doğrudan') vp.kaynak = r.kaynak;
    if (!vp.utmKaynak && r.utmKaynak) vp.utmKaynak = r.utmKaynak;

    // Gün grubu
    const gg = gunGrupKutu(r.gun);
    gg.toplam += 1;
    if (r.komisyonluMu) gg.komisyonlu += 1;
    else gg.anlasmasiz += 1;
    gg.tekilSet.add(r.ziyaretciId);
    const ms = gg.magazaSay.get(r.siteId) || { siteId: r.siteId, magazaAd: r.magazaAd, adet: 0, komisyonluMu: r.komisyonluMu };
    ms.adet += 1;
    gg.magazaSay.set(r.siteId, ms);
    gg.kayitlar.push(r);
  }

  for (const r of eskiOzet) {
    eskiOzetTiklama += r.adet;
    if (r.komisyonluMu) komisyonluTiklama += r.adet;
    else anlasmasizTiklama += r.adet;
    if (r.gun === bugun) bugunTiklama += r.adet;

    const wd = Math.max(0, Math.min(6, Number(r.haftaGunu) || 0));
    haftaGunuDagilim[wd].toplam += r.adet;
    if (r.komisyonluMu) haftaGunuDagilim[wd].komisyonlu += r.adet;

    const mk = magazaKutu(r);
    mk.tiklama += r.adet;
    mk.eskiOzetTiklama += r.adet;
    if (r.ts > mk.sonTikTs) mk.sonTikTs = r.ts;

    const gg = gunGrupKutu(r.gun);
    gg.toplam += r.adet;
    gg.eskiOzet += r.adet;
    if (r.komisyonluMu) gg.komisyonlu += r.adet;
    else gg.anlasmasiz += r.adet;
    const ms = gg.magazaSay.get(r.siteId) || { siteId: r.siteId, magazaAd: r.magazaAd, adet: 0, komisyonluMu: r.komisyonluMu };
    ms.adet += r.adet;
    gg.magazaSay.set(r.siteId, ms);
    gg.kayitlar.push(r);
  }

  const toplamTiklama = detayli.length + eskiOzetTiklama;
  const magazalar = [...magazaMap.values()]
    .map((m) => ({
      siteId: m.siteId,
      magazaAd: m.magazaAd,
      pazar: m.pazar,
      paraBirimi: m.paraBirimi,
      agId: m.agId,
      agEtiket: m.agEtiket,
      komisyonAralik: m.komisyonAralik,
      komisyonluMu: m.komisyonluMu,
      kuponKodu: m.kuponKodu,
      kuponYuzde: m.kuponYuzde,
      tahminiKomisyonOran: m.tahminiKomisyonOran,
      tahminiSepet: m.tahminiSepet,
      basvuruOneri: m.basvuruOneri,
      tiklama: m.tiklama,
      detayliTiklama: m.detayliTiklama,
      eskiOzetTiklama: m.eskiOzetTiklama,
      tekilZiyaretci: m.tekilSet.size,
      payYuzde: toplamTiklama > 0 ? Math.round((m.tiklama / toplamTiklama) * 1000) / 10 : 0,
      sonTikTs: m.sonTikTs || null,
    }))
    .sort((a, b) => (b.tiklama - a.tiklama) || a.magazaAd.localeCompare(b.magazaAd, 'tr'));

  // Tüm aktif (komisyonlu) ortaklar envanteri — 0 tık alanlar dahil!
  const aktifOrtaklar = [];
  for (const sid of bilinenPartnerSiteleri()) {
    const meta = magazaAffiliateMeta(sid, ayarlar, adpMap);
    if (!meta.komisyonluMu) continue;
    const ist = magazaMap.get(sid);
    aktifOrtaklar.push({
      siteId: meta.siteId,
      magazaAd: meta.magazaAd,
      pazar: meta.pazar,
      paraBirimi: meta.paraBirimi,
      agEtiket: meta.agEtiket,
      komisyonAralik: meta.komisyonAralik,
      kuponKodu: meta.kuponKodu,
      kuponYuzde: meta.kuponYuzde,
      tahminiKomisyonOran: meta.tahminiKomisyonOran,
      tahminiSepet: meta.tahminiSepet,
      tiklama: ist?.tiklama || 0,
      tekilZiyaretci: ist?.tekilSet?.size || 0,
      sonTikTs: ist?.sonTikTs || null,
    });
  }
  aktifOrtaklar.sort((a, b) => (b.tiklama - a.tiklama) || (b.kuponYuzde - a.kuponYuzde) || a.magazaAd.localeCompare(b.magazaAd, 'tr'));

  const kaynaklar = [...kaynakMap.values()]
    .map((k) => {
      const z = kaynakZiyaretMap.get(k.kaynak) || 0;
      const tekil = k.tekilSet.size;
      return {
        kaynak: k.kaynak,
        tiklama: k.tiklama,
        komisyonlu: k.komisyonlu,
        tekilTiklayan: tekil,
        toplamZiyaretci: z,
        ctrYuzde: z > 0 ? Math.min(100, Math.round((tekil / z) * 1000) / 10) : null,
      };
    })
    .sort((a, b) => b.tiklama - a.tiklama);

  const utmKampanyalar = [...utmMap.values()]
    .map((u) => ({ utm: u.utm, tiklama: u.tiklama, komisyonlu: u.komisyonlu, tekilTiklayan: u.tekilSet.size }))
    .sort((a, b) => b.tiklama - a.tiklama)
    .slice(0, 20);

  const sayfalar = [...sayfaMap.values()]
    .map((s) => {
      const z = sayfaZiyaretMap.get(s.yol) || 0;
      const tekil = s.tekilSet.size;
      return {
        yol: s.yol,
        tiklama: s.tiklama,
        komisyonlu: s.komisyonlu,
        tekilTiklayan: tekil,
        toplamZiyaretci: z,
        ctrYuzde: z > 0 ? Math.min(100, Math.round((tekil / z) * 1000) / 10) : null,
      };
    })
    .sort((a, b) => b.tiklama - a.tiklama)
    .slice(0, 20);

  const ulkeler = [...ulkeMap.values()]
    .map((u) => ({ ulke: u.ulke, tiklama: u.tiklama, komisyonlu: u.komisyonlu, tekilTiklayan: u.tekilSet.size }))
    .sort((a, b) => b.tiklama - a.tiklama)
    .slice(0, 16);

  const detaySayi = detayli.length;
  const cihazlar = [...cihazMap.entries()]
    .map(([cihaz, tiklama]) => ({
      cihaz,
      tiklama,
      payYuzde: detaySayi > 0 ? Math.round((tiklama / detaySayi) * 100) : 0,
    }))
    .sort((a, b) => b.tiklama - a.tiklama);

  const tarayicilar = [...tarayiciMap.entries()]
    .map(([tarayici, tiklama]) => ({ tarayici, tiklama }))
    .sort((a, b) => b.tiklama - a.tiklama)
    .slice(0, 8);

  const urunler = [...urunMap.values()]
    .sort((a, b) => (b.tiklama - a.tiklama) || (b.sonTikTs - a.sonTikTs))
    .slice(0, 25);

  const ziyaretciProfilleri = [...vidMap.values()]
    .map((v) => ({
      ziyaretciId: v.ziyaretciId,
      kendiMi: v.kendiMi,
      geriDonen: v.geriDonen,
      ipMask: v.ipMask,
      ulke: v.ulke,
      cihaz: v.cihaz,
      isletim: v.isletim,
      tarayici: v.tarayici,
      kaynak: v.kaynak,
      utmKaynak: v.utmKaynak,
      tiklama: v.tiklama,
      komisyonluTiklama: v.komisyonluTiklama,
      farkliMagaza: v.magazaMap.size,
      magazalar: [...v.magazaMap.entries()].sort((a, b) => b[1] - a[1]).map(([ad, adet]) => ({ ad, adet })),
      ilkGun: v.ilkGun,
      sonGun: v.sonGun,
      sonTs: v.sonTs,
      aktifSureSn: v.aktifSureSn,
      maksKaydirma: v.maksKaydirma,
      sayfaSayisi: v.sayfaSayisi,
    }))
    .sort((a, b) => (b.tiklama - a.tiklama) || (b.farkliMagaza - a.farkliMagaza) || (b.sonTs - a.sonTs))
    .slice(0, 100);

  const gunGruplari = [...gunGrupMap.values()]
    .sort((a, b) => b.gun.localeCompare(a.gun))
    .map((gg) => ({
      gun: gg.gun,
      toplam: gg.toplam,
      komisyonlu: gg.komisyonlu,
      anlasmasiz: gg.anlasmasiz,
      eskiOzet: gg.eskiOzet,
      tekilSayi: gg.tekilSet.size,
      magazalar: [...gg.magazaSay.values()].sort((a, b) => b.adet - a.adet),
      kayitlar: gg.kayitlar.sort((a, b) => {
        if (a.kayitTipi !== b.kayitTipi) return a.kayitTipi === 'detayli' ? -1 : 1;
        return b.ts - a.ts;
      }),
    }));

  const enIyiGun = gunlukTrend.reduce((en, g) => (g.toplam > (en?.toplam || 0) ? g : en), null);
  const enIyiSaat = saatlikDagilim.reduce((en, s) => (s.toplam > (en?.toplam || 0) ? s : en), null);
  const degisimYuzde = oncekiToplam > 0
    ? Math.round(((toplamTiklama - oncekiToplam) / oncekiToplam) * 100)
    : (toplamTiklama > 0 ? null : 0);

  const ozet = {
    toplamTiklama,
    detayliTiklama: detayli.length,
    eskiOzetTiklama,
    komisyonluTiklama,
    komisyonluOran: toplamTiklama > 0 ? Math.round((komisyonluTiklama / toplamTiklama) * 1000) / 10 : 0,
    anlasmasizTiklama,
    tekilTiklayan: tekilTiklayanSet.size,
    toplamZiyaretci,
    ctrYuzde: toplamZiyaretci > 0 ? Math.min(100, Math.round((tekilTiklayanSet.size / toplamZiyaretci) * 1000) / 10) : 0,
    bugunTiklama,
    aktifOrtakSayisi: aktifOrtaklar.length,
    tiklananOrtakSayisi: aktifOrtaklar.filter((o) => o.tiklama > 0).length,
    oncekiToplam,
    degisimYuzde,
    enIyiGun: enIyiGun && enIyiGun.toplam > 0 ? { gun: enIyiGun.gun, toplam: enIyiGun.toplam } : null,
    enIyiSaat: enIyiSaat && enIyiSaat.toplam > 0 ? { saat: enIyiSaat.saat, toplam: enIyiSaat.toplam } : null,
    enCokMagaza: magazalar[0] ? { magazaAd: magazalar[0].magazaAd, siteId: magazalar[0].siteId, tiklama: magazalar[0].tiklama } : null,
    enCokKomisyonluMagaza: (() => {
      const m = magazalar.find((x) => x.komisyonluMu);
      return m ? { magazaAd: m.magazaAd, siteId: m.siteId, tiklama: m.tiklama } : null;
    })(),
    enCokKacanMagaza: (() => {
      const m = magazalar.find((x) => !x.komisyonluMu);
      return m ? { magazaAd: m.magazaAd, siteId: m.siteId, tiklama: m.tiklama } : null;
    })(),
  };

  // Şeffaf varsayımsal gelir senaryosu (gerçek satış değildir!)
  const varsayimDonusum = 0.025; // %2,5
  let komisyonluUsd = 0;
  let komisyonluTry = 0;
  let kacanPotansiyelTry = 0;
  for (const m of magazalar) {
    if (m.komisyonluMu) {
      const tutar = m.tiklama * varsayimDonusum * m.tahminiSepet * (m.tahminiKomisyonOran || 0.05);
      if (m.paraBirimi === 'TRY') komisyonluTry += tutar;
      else if (m.paraBirimi === 'EUR') komisyonluUsd += tutar * 1.08;
      else if (m.paraBirimi === 'JPY') komisyonluUsd += tutar / 150;
      else komisyonluUsd += tutar;
    } else {
      const sepetTry = m.paraBirimi === 'TRY' ? 1450 : 1800;
      kacanPotansiyelTry += m.tiklama * varsayimDonusum * sepetTry * 0.04;
    }
  }
  const gelirTahmini = {
    varsayimDonusumYuzde: 2.5,
    komisyonluUsd: Math.round(komisyonluUsd * 100) / 100,
    komisyonluTry: Math.round(komisyonluTry),
    kacanPotansiyelTry: Math.round(kacanPotansiyelTry),
    not: 'Bu tutar gerçek satış değildir; %2,5 dönüşüm varsayımıyla potansiyel senaryodur. Kesin kazanç Impact / Superfiliate / ağ panellerinde görünür.',
  };

  const strateji = reklamStratejisiUret({
    gunSayisi: pencere,
    ozet,
    magazalar,
    aktifOrtaklar,
    kaynaklar,
    utmKampanyalar,
    sayfalar,
    cihazlar,
    ulkeler,
  });

  // Birleşik kronolojik tıklama logu (maks 500 satır)
  const tiklamaLogu = [...detayli, ...eskiOzet]
    .sort((a, b) => (b.gun.localeCompare(a.gun)) || (b.ts - a.ts))
    .slice(0, 500);

  return {
    ok: true,
    olusturulma: new Date(simdi).toISOString(),
    bugun,
    ilkGun,
    gunSayisi: pencere,
    seciliGun: temizGun,
    kendiVid: temizKendi || null,
    filtreler: {
      site: temizSite || 'tumu',
      pazar: temizPazar || 'tumu',
      durum: temizDurum,
      kaynak: temizKaynak || 'tumu',
      arama: temizArama,
      botDahil: Boolean(botDahil),
      kendiHaric: Boolean(kendiHaric),
      eskiOzetDahil: Boolean(eskiOzetDahil),
    },
    filtreSecenekleri: {
      magazalar: [...mevcutMagazalarMap.entries()]
        .map(([siteId, magazaAd]) => ({ siteId, magazaAd }))
        .sort((a, b) => a.magazaAd.localeCompare(b.magazaAd, 'tr')),
      kaynaklar: [...mevcutKaynaklarSet].sort((a, b) => a.localeCompare(b, 'tr')),
    },
    ozet,
    gelirTahmini,
    gunlukTrend,
    saatlikDagilim,
    haftaGunuDagilim,
    isiHaritasi,
    magazalar,
    aktifOrtaklar,
    kaynaklar,
    utmKampanyalar,
    sayfalar,
    ulkeler,
    cihazlar,
    tarayicilar,
    urunler,
    ziyaretciProfilleri,
    gunGruplari,
    tiklamaLogu,
    strateji,
  };
}

function csvHucre(v) {
  let s = String(v ?? '').replace(/\r?\n/g, ' ');
  // Excel/Sheets formül enjeksiyonunu engelle (=, +, -, @)
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  if (/[",;]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

/** Raporun tıklama logunu Türkçe Excel uyumlu UTF-8 BOM + `;` ayraçlı CSV'ye çevirir. */
export function afiliyeCsvUret(rapor) {
  const baslik = [
    'Tarih',
    'Saat',
    'Kayıt Tipi',
    'Adet',
    'Ziyaretçi Kodu',
    'Maskeli IP',
    'Ülke',
    'Cihaz',
    'İşletim Sistemi',
    'Tarayıcı',
    'Trafik Kaynağı',
    'UTM Kampanya',
    'Tıklanan Sayfa',
    'Mağaza ID',
    'Mağaza Adı',
    'Pazar',
    'Affiliate Durumu',
    'Ağ',
    'Kupon Kodu',
    'Ürün / Etiket',
    'Hedef URL',
  ];
  const saatFmt = new Intl.DateTimeFormat('tr-TR', {
    timeZone: 'Europe/Istanbul',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  const satirlar = [baslik.map(csvHucre).join(';')];
  for (const r of (rapor?.tiklamaLogu || [])) {
    const saat = r.kayitTipi === 'detayli' ? saatFmt.format(new Date(r.ts)) : '—';
    satirlar.push([
      r.gun,
      saat,
      r.kayitTipi === 'detayli' ? 'Detaylı' : 'Eski özet',
      r.adet || 1,
      r.ziyaretciId || 'Eski özet',
      r.ipMask || '—',
      r.ulke || '—',
      r.cihaz || '—',
      r.isletim || '—',
      r.tarayici || '—',
      r.kaynak || '—',
      r.utmKaynak || '',
      r.yol || '—',
      r.siteId,
      r.magazaAd,
      r.pazar,
      r.komisyonluMu ? 'Komisyonlu' : 'Anlaşmasız',
      r.agEtiket || '—',
      r.kuponKodu || '',
      r.urun || '',
      r.hedef || '',
    ].map(csvHucre).join(';'));
  }
  return '\uFEFF' + satirlar.join('\r\n');
}
