/** Desteklenen sitelerin kayıt defteri. */
import trendyol from './trendyol.js';
import hepsiburada from './hepsiburada.js';
import amazon from './amazon.js';
import vatan from './vatan.js';
import mediamarkt from './mediamarkt.js';
import itopya from './itopya.js';
import pazarama from './pazarama.js';
import incehesap from './incehesap.js';
import { ucdSiteler } from './ucd.js';
import { yeniSiteler } from './yeni.js';
import { yeniSiteler2 } from './yeni2.js';
import { crealityGlobalSiteler } from './creality-global.js';
import { globalSiteler } from './global.js';
import { prusaGlobalSiteler } from './prusa3d.js';
import { amazonGlobalSiteler } from './amazon-global.js';
import { retailGlobalSiteler } from './retail-global.js';
import { regionalGlobalSiteler } from './regional-global.js';

export const adapters = [
  trendyol, hepsiburada, amazon, vatan, mediamarkt, itopya, pazarama, incehesap,
  ...ucdSiteler, ...yeniSiteler, ...yeniSiteler2, ...crealityGlobalSiteler, ...globalSiteler, ...prusaGlobalSiteler, ...amazonGlobalSiteler, ...retailGlobalSiteler, ...regionalGlobalSiteler,
];

/** Desteklenen bölgesel pazarlar (market) ve varsayılan para birimi/yerel ayarları. */
export const PAZARLAR = Object.freeze({
  tr: { id: 'tr', ad: 'Türkiye', dil: 'tr', currency: 'TRY', yerel: 'tr-TR' },
  us: { id: 'us', ad: 'Global / US', dil: 'en', currency: 'USD', yerel: 'en-US' },
  fr: { id: 'fr', ad: 'France', dil: 'fr', currency: 'EUR', yerel: 'fr-FR' },
  eu: { id: 'eu', ad: 'Europe', dil: 'en', currency: 'EUR', yerel: 'de-DE' },
  jp: { id: 'jp', ad: 'Japan', dil: 'ja', currency: 'JPY', yerel: 'ja-JP' },
  ru: { id: 'ru', ad: 'Россия', dil: 'ru', currency: 'RUB', yerel: 'ru-RU' },
  it: { id: 'it', ad: 'Italia', dil: 'it', currency: 'EUR', yerel: 'it-IT' },
  cn: { id: 'cn', ad: '中国', dil: 'cn', currency: 'CNY', yerel: 'zh-CN' },
});

/** Pazar/dil kodunu bilinen pazar anahtarına indirger (varsayılan 'tr'). */
export function normalizeMarket(market = 'tr') {
  const m = String(market || 'tr').trim().toLowerCase();
  if (m === 'en' || m === 'global') return 'us';
  if (m === 'ja') return 'jp';
  if (m === 'zh') return 'cn';
  return PAZARLAR[m] ? m : 'tr';
}

// Mevcut adaptörlere tek tek dokunmadan varsayılan market='tr' ve currency='TRY' ata.
for (const a of adapters) {
  if (!a.market) a.market = 'tr';
  if (!a.currency) a.currency = PAZARLAR[normalizeMarket(a.market)]?.currency || 'TRY';
}

export function adapterMarket(adapter) {
  return normalizeMarket(adapter?.market || 'tr');
}

export function adapterCurrency(adapter) {
  const m = adapterMarket(adapter);
  return String(adapter?.currency || PAZARLAR[m]?.currency || 'TRY').toUpperCase();
}

export function adaptersByMarket(market = 'tr', havuz = adapters) {
  const m = normalizeMarket(market);
  return havuz.filter(a => adapterMarket(a) === m);
}

/**
 * Bir pazarın canlı tarama mağaza havuzunu döndürür.
 * Fransa ('fr') ve Avrupa ('eu') aynı EUR pazarını paylaştığından aynı host'lu
 * kopyaları tekilleştirerek birlikte taranır (ör. AzureFilm, Elegoo EU, E3D Online).
 */
const CIN_DOGRUDAN_URETICI_IDLERI = new Set(['kingroon_us', 'biqu_us', 'sovol_us', 'sunlu_us']);

export function taramaAdaptersByMarket(market = 'tr', havuz = adapters) {
  const m = normalizeMarket(market);
  if (m === 'cn') {
    const birincil = adaptersByMarket('cn', havuz);
    const gorulenId = new Set(birincil.map(a => a.id));
    const cinUreticiler = havuz.filter(a => CIN_DOGRUDAN_URETICI_IDLERI.has(a.id) && !gorulenId.has(a.id));
    return [...birincil, ...cinUreticiler];
  }
  if (m !== 'fr' && m !== 'eu') return adaptersByMarket(m, havuz);
  const birincil = adaptersByMarket(m, havuz);
  const ikincil = adaptersByMarket(m === 'fr' ? 'eu' : 'fr', havuz);
  const gorulenHost = new Set(
    birincil.map(a => String(a.hosts?.[0] || a.id).toLowerCase().replace(/^www\./, '')),
  );
  const sonuc = [...birincil];
  for (const a of ikincil) {
    const h = String(a.hosts?.[0] || a.id).toLowerCase().replace(/^www\./, '');
    if (gorulenHost.has(h) && !a.id.startsWith('creality_')) continue;
    gorulenHost.add(h);
    sonuc.push(a);
  }
  return sonuc;
}

export function marketSiteIds(market = 'tr') {
  return new Set(adaptersByMarket(market).map(a => a.id));
}

/**
 * Canlı tarama + katalog arama havuzunun site ID kümesi.
 * `fr` ve `eu` aynı EUR pazarını paylaştığından 38+ EUR mağazasını birlikte tarar;
 * `marketSiteIds()` ise yalnızca birincil pazar sözleşmesini korur.
 */
export function taramaMarketSiteIds(market = 'tr') {
  return new Set(taramaAdaptersByMarket(market).map(a => a.id));
}

/** URL'nin hangi siteye ait olduğunu bulur. */
export function detectSite(url) {
  let u;
  try { u = new URL(url); } catch { return null; }
  const host = u.hostname.toLowerCase().replace(/^www\./, '');
  const adaylar = adapters.filter(a => a.hosts.some(h => h.toLowerCase().replace(/^www\./, '') === host));
  if (!adaylar.length) return null;
  return adaylar.find(a => typeof a.matchesUrl === 'function' && a.matchesUrl(u))
    || adaylar.find(a => typeof a.matchesUrl !== 'function')
    || adaylar[0];
}

export function adapterById(id) {
  return adapters.find(a => a.id === id) || null;
}

export const siteNames = Object.fromEntries(adapters.map(a => [a.id, a.name]));
