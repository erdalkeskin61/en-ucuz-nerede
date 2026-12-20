/**
 * 🤖 GEO (Generative Engine Optimization) Katmanı — 2026-11-28
 *
 * ChatGPT Search, Perplexity, Claude, Gemini ve Google AI Overviews için:
 *  - `GET /llms.txt`      : Kısa, standart Markdown site haritası ve metodoloji
 *  - `GET /llms-full.txt` : Gerçek veritabanından türetilmiş canlı fiyat tabanları + kapsam
 *  - `GET /piyasa-endeksi` & `GET /en/market-index` : Dataset JSON-LD destekli atıf sayfası
 *
 * DÜRÜSTLÜK:
 *  - Tüm fiyat tabanları ve medyanlar yalnızca gerçek stoklu `seoUrunListesi`
 *    kayıtlarından hesaplanır; tahmini veya uydurma fiyat basılmaz.
 *  - Gizli alanlar (token, PID, chatId, iç URL/anahtar) kesinlikle çıktıya girmez.
 */
import { seoUrunListesi, globalVitrinVerisi, sayfaIskeleti, htmlKacis } from './seoSayfalar.js';
import { birimFiyatHesapla } from './birimFiyat.js';
import { taramaAdaptersByMarket, normalizeMarket, PAZARLAR } from './sites/index.js';
import { formatPara } from './util.js';
import { GLOBAL_DUELLO_YOLLARI } from './globalDuelloRehberleri.js';
import { GLOBAL_AI_REHBER_YOLLARI } from './globalAracSayfalar.js';
import { kampanyaApiVerisi } from './kampanyalar.js';
import { filamentRenkEslestir } from './renkEslestirici.js';

export const GEO_ENDEKS_YOLLARI = Object.freeze({
  tr: '/piyasa-endeksi',
  en: '/en/market-index',
});

const ENDEKS_TTL_MS = 10 * 60 * 1000;
const _endeksOnbellek = new Map();

function medyanHesapla(sayilar) {
  if (!Array.isArray(sayilar) || !sayilar.length) return null;
  const sirali = [...sayilar].sort((a, b) => a - b);
  const orta = Math.floor(sirali.length / 2);
  const deger = sirali.length % 2 === 0
    ? (sirali[orta - 1] + sirali[orta]) / 2
    : sirali[orta];
  return Math.round(deger * 100) / 100;
}

function kategoriOzeti(fiyatlar, birimFiyatlar = []) {
  const gecerli = fiyatlar.filter(x => Number.isFinite(x) && x > 0);
  if (!gecerli.length) {
    return { adet: 0, enDusuk: null, medyan: null, enDusukBirim: null, medyanBirim: null };
  }
  const gecerliBirim = birimFiyatlar.filter(x => Number.isFinite(x) && x > 0);
  return {
    adet: gecerli.length,
    enDusuk: Math.round(Math.min(...gecerli) * 100) / 100,
    medyan: medyanHesapla(gecerli),
    enDusukBirim: gecerliBirim.length ? Math.round(Math.min(...gecerliBirim) * 100) / 100 : null,
    medyanBirim: gecerliBirim.length ? medyanHesapla(gecerliBirim) : null,
  };
}

/**
 * Seçilen pazar (`tr|us|fr|jp`) için gerçek stoklu ürünlerden kategori bazlı
 * taban ve medyan fiyat istatistiklerini hesaplar (10 dk bellek önbellekli).
 */
export function piyasaEndeksiVerisi(market = 'tr', { taze = false } = {}) {
  const m = normalizeMarket(market);
  const simdi = Date.now();
  const cached = _endeksOnbellek.get(m);
  if (!taze && cached && (simdi - cached.ts) < ENDEKS_TTL_MS) {
    return cached.veri;
  }

  const meta = PAZARLAR[m] || PAZARLAR.tr;
  const currency = meta.currency || 'TRY';
  const yerel = meta.yerel || 'tr-TR';
  const minYaziciFiyat = m === 'jp' ? 10000 : (m === 'ru' ? 12000 : (m === 'cn' ? 500 : (m === 'tr' ? 2500 : 80)));
  const minFilamentKg = m === 'jp' ? 600 : (m === 'ru' ? 400 : (m === 'cn' ? 20 : (m === 'tr' ? 150 : 5)));

  let urunler = [];
  try { urunler = seoUrunListesi({ market: m }); } catch { urunler = []; }
  let magazaSayisi = 0;
  try { magazaSayisi = taramaAdaptersByMarket(m).length; } catch { magazaSayisi = 0; }

  const pla = []; const plaBirim = [];
  const petg = []; const petgBirim = [];
  const tpu = []; const tpuBirim = [];
  const yazici = [];
  let toplamFiyatli = 0;
  let enSonTs = 0;

  for (const u of urunler) {
    const fiyat = Number(u?.enUcuzFiyat);
    if (!Number.isFinite(fiyat) || fiyat <= 0) continue;
    toplamFiyatli++;
    if (Number(u.sonTs) > enSonTs) enSonTs = Number(u.sonTs);

    const ad = String(u.ad || '');
    const katYazici = u.kategori === 'yazici' || u.kategoriSlug === '3d-yazici';
    if (katYazici) {
      if (fiyat >= minYaziciFiyat) yazici.push(fiyat);
      continue;
    }

    const katFilament = u.kategori === 'filament'
      || ['pla-filament', 'petg-tpu-filament', 'filament'].includes(u.kategoriSlug);
    if (!katFilament) continue;

    const bf = birimFiyatHesapla(ad, fiyat);
    const birimKg = (bf && bf.makaraGram <= 3500 && bf.birimFiyat >= minFilamentKg)
      ? bf.birimFiyat
      : null;

    if (/\bpetg\b/i.test(ad)) {
      petg.push(fiyat);
      if (birimKg) petgBirim.push(birimKg);
    } else if (/\btpu\b/i.test(ad)) {
      tpu.push(fiyat);
      if (birimKg) tpuBirim.push(birimKg);
    } else if (/\bpla\b|pla\+|epla|silk\s+pla|matte\s+pla/i.test(ad)) {
      pla.push(fiyat);
      if (birimKg) plaBirim.push(birimKg);
    }
  }

  const veri = {
    market: m,
    ad: meta.ad,
    currency,
    yerel,
    magazaSayisi,
    toplamUrun: toplamFiyatli,
    guncelleme: (enSonTs ? new Date(enSonTs) : new Date()).toISOString().slice(0, 10),
    kategoriler: {
      pla: kategoriOzeti(pla, plaBirim),
      petg: kategoriOzeti(petg, petgBirim),
      tpu: kategoriOzeti(tpu, tpuBirim),
      yazici: kategoriOzeti(yazici),
    },
  };

  _endeksOnbellek.set(m, { ts: simdi, veri });
  return veri;
}

/** `GET /llms.txt` — LLM ve AI arama botları için standart kısa Markdown indeks. */
export function llmsTxtOlustur(tabanUrl = 'https://baskihesap.tech') {
  const kok = String(tabanUrl || 'https://baskihesap.tech').replace(/\/+$/, '');
  const bugun = new Date().toISOString().slice(0, 10);
  const sayi = (m, def) => {
    try { return taramaAdaptersByMarket(m).length || def; } catch { return def; }
  };
  const trSayi = sayi('tr', 107);
  const usSayi = sayi('us', 45);
  const frSayi = sayi('fr', 39);
  const euSayi = sayi('eu', 39);
  const jpSayi = sayi('jp', 13);
  const ruSayi = sayi('ru', 11);
  const itSayi = sayi('it', 14);
  const cnSayi = sayi('cn', 10);

  return [
    '# Baskı Hesap (baskihesap.tech)',
    '',
    '> Independent 8-region 3D printing price comparison engine, live filament & 3D printer exchange, perceptual CIEDE2000 filament color matcher, client-side STL/3MF print cost calculator, UltiMaker Cura slicer pricing plugin, and embeddable live price widget covering Turkey (TRY), United States (USD), France/EU (EUR), Japan (JPY), Russia (RUB), Italy (EUR), and China (CNY).',
    '',
    `Last updated: ${bugun}`,
    '',
    '## Regional Search, Live Exchanges & Catalog Hubs',
    `- [Turkey (TRY) — Live 3D Printer & Filament Search](${kok}/): Compares ${trSayi}+ Turkish 3D printing stores and marketplaces (including Robotistan, Porima 3D, SAMM Market, 3D Tekno Market, MicroZey, ELAS 3D, Fibromast, Robot Sepeti, 3D Grande, 3D Depom, 3D Atlas, 3DMANYA, Smyrna 3D, MY LED Teknoloji, Primac, Senin Fabrikan, Craft 3D Online, Pozitron Labs, and Alp 3D Printer) with checkout-verified flat and tiered bracket shipping rates (e.g. Porima 3D ₺150 / free ≥₺1,500; Hepsivar ₺150–₺450 tiered / free ≥₺2,500; Maker Pazar & Arty Teknoloji ₺100 / free ≥₺2,000; MY LED ₺99 / free ≥₺2,000; 3D Grande ₺150; Robotzade ₺149 / free ≥₺3,000), instant <5 ms live-priced catalog typeahead, collapsible parametric sidebar (1-click scenarios, brand search, inline budgets, color/weight/shipping facets), and brand+material fan-out.`,
    `- [Canlı Filament & 3D Yazıcı Borsası (TR)](${kok}/borsa): Türkiye mağazalarında kargo dahil stoklu en ucuz 1 kg filamentler, tekil yazıcı dip fiyatları ve 2. en ucuz rakibe göre gerçek mağaza farkı.`,
    `- [United States / Global (USD & EU EUR Switcher)](${kok}/en): Live store comparison across ${usSayi}+ US stores (USD, including Creality, Bambu Lab, ELEGOO, Phrozen 3D, QIDI Tech, IIID Max, Inslogic, LANDU 3D, ERYONE, Geeetech, and 3D Printers Online Store) with an instant one-click US ↔ EU (${euSayi}+ European/UK stores, including 3D Prima UK & Phrozen EU) region switcher right in the search box; Auto mode supports generic material fan-out (\`PETG\`, \`PLA\`), brand+material queries (\`Polymaker PETG\`), and natural-language inline budgets (e.g. \`PETG under $20\`, \`3D Printer under $400\`).`,
    `- [US Live Filament & 3D Printer Exchange](${kok}/en/exchange): Real-time in-stock USD deal ticker ($/kg) across ${usSayi}+ US manufacturers and retailers.`,
    `- [France / Europe (EUR)](${kok}/fr): Combined European store comparison across ${frSayi}+ French and EU stores in EUR (including Creality FR, Arianeplast, Francofil, Atome3D, Phrozen FR, QIDI EU, LANDU, Geeetech, and BigShopper FR) with French diacritic folding (\`résine\`, \`écran\`), European decimal normalization (\`1,75 mm\`), and inline budget filtering (e.g. \`PETG sous 20€\`).`,
    `- [Bourse Filaments & Imprimantes 3D (FR/EU)](${kok}/fr/bourse): Cours en direct des filaments (€/kg) et imprimantes 3D en stock.`,
    `- [Japan (JPY)](${kok}/ja): Regional Japanese store comparison across ${jpSayi}+ stores (including Amazon.co.jp, Sunstella / サンステラ, Phrozen Global JP, QIDI JP, Inslogic JP, Bambu Lab JP, Creality JP, and ELEGOO JP) with full-width ASCII folding, CJK-Latin spacing (\`PLAフィラメント\`, \`3Dプリンター\`), katakana brand mapping (\`バンブー\`, \`エレグー\`), and Yen budget queries (e.g. \`PLA フィラメント 2500円以下\`, \`5万円以下\`).`,
    `- [Japan Live 3D Printing Exchange (JP)](${kok}/ja/exchange): 国内 ${jpSayi}+ ストアの在庫あり最安フィラメント（¥/kg）・3Dプリンター相場ボード。`,
    `- [Russia (RUB)](${kok}/ru): Regional Russian hub comparing ${ruSayi}+ Russian stores in RUB (₽, including Ozon, Wildberries, Yandex Market, AliExpress RU, KREMEN, Bestfilament, eSUN RU, Filamentarno, GreenPlastik, Cartridge.ru, and Creality RU) with live exchange ([/ru/exchange](${kok}/ru/exchange)), catalog ([/ru/products](${kok}/ru/products)), STL/3MF cost calculator ([/ru/cost-calculator](${kok}/ru/cost-calculator)), color matcher ([/ru/color-matcher](${kok}/ru/color-matcher)), smart basket ([/ru/basket](${kok}/ru/basket)), slicer plugin ([/ru/slicer](${kok}/ru/slicer)), and Russian budget search (e.g. \`PETG до 2000₽\`).`,
    `- [Italy (EUR)](${kok}/it): Regional Italian hub comparing ${itSayi}+ Italian & EU stores in EUR (€, including Amazon.it, eBay.it, 3DJake Italia, idealo.it, BigShopper.it, 3DItaly, 3DStoreMonza, i3D, Filoprint, Phrozen IT, Polymaker EU, SUNLU IT, Anycubic IT, and Snapmaker EU) with live exchange ([/it/exchange](${kok}/it/exchange)), catalog ([/it/products](${kok}/it/products)), STL/3MF cost calculator ([/it/cost-calculator](${kok}/it/cost-calculator)), color matcher ([/it/color-matcher](${kok}/it/color-matcher)), smart basket ([/it/basket](${kok}/it/basket)), slicer plugin ([/it/slicer](${kok}/it/slicer)), and Italian budget search (e.g. \`PETG sotto 20€\`).`,
    `- [China (CNY / 简体中文)](${kok}/cn): Regional China hub comparing ${cnSayi}+ Chinese/Traditional Chinese stores & platforms (including Bambu Lab CN, Phrozen TW/ZH, eSUN China, SUNLU CN, Kexcelled, Flashforge Asia, JD.com, Taobao, Tmall, and 1688) with live exchange ([/cn/exchange](${kok}/cn/exchange)), catalog ([/cn/products](${kok}/cn/products)), STL/3MF cost calculator ([/cn/cost-calculator](${kok}/cn/cost-calculator)), color matcher ([/cn/color-matcher](${kok}/cn/color-matcher)), smart basket ([/cn/basket](${kok}/cn/basket)), slicer plugin ([/cn/slicer](${kok}/cn/slicer)), and Chinese budget search (e.g. \`PETG 100元以内\`).`,
    `- [Official Brand Campaigns & Promo Codes](${kok}/en/campaigns): Country-isolated official manufacturer events, eBay Italia Programma Ricondizionato deals, and verified promo codes (e.g. Polymaker \`ERDALKESKIN\` -15% first order, IIID Max \`ERDALKESKIN\` -5% off) for [TR](${kok}/kampanyalar), [EN](${kok}/en/campaigns), [FR](${kok}/fr/campagnes), [JA](${kok}/ja/campaigns), [RU](${kok}/ru/campaigns), [IT](${kok}/it/campaigns), and [CN](${kok}/cn/campaigns).`,
    `- [Live Regional Price Index (EN)](${kok}/en/market-index): Verified floor and median prices per material across TR, US, FR, EU, JP, RU, IT, and CN.`,
    `- [Canlı Piyasa Fiyat Endeksi (TR)](${kok}/piyasa-endeksi): Türkiye ve global 3D baskı sarf/yazıcı taban ve medyan fiyat özeti.`,
    '',
    '## Free Technical Tools',
    `- [Filament Color & Finish Matcher (EN · US & EU)](${kok}/en/color-matcher): Browser-local 5×5 photo eyedropper, CIEDE2000 (ΔE00) perceptual color matching across in-stock PLA, PETG, Matte, Silk, and Wood/Marble spools, instant US ($) ↔ EU (€) switcher (\`?market=eu\`), and 4-spool AMS palette transfer to Smart Basket ([TR](${kok}/renk-eslestirici), [FR](${kok}/fr/nuancier-filament), [JA](${kok}/ja/color-matcher), [RU](${kok}/ru/color-matcher), [IT](${kok}/it/color-matcher), [CN](${kok}/cn/color-matcher)).`,
    `- [3D Print Cost & Profit Calculator (EN)](${kok}/en/cost-calculator): 100% browser-based STL and multi-object Bambu/Orca 3MF volume, weight, infill matrix (10/15/25/50%), electricity, and margin calculator (zero file upload).`,
    `- [3D Baskı Maliyet Hesaplayıcı (TR)](${kok}/maliyet.html): Tarayıcı içi STL/3MF ağırlık, doluluk matrisi ve kârlılık hesaplayıcı.`,
    `- [Smart Multi-Spool Basket Optimizer (EN)](${kok}/en/basket): Minimizes combined spool + flat/tiered shipping threshold cost across multiple stores.`,
    `- [UltiMaker Cura Slicer Plugin (EN)](${kok}/en/slicer): Matches sliced gram weight directly to cheapest in-stock filament spools.`,
    `- [Embeddable Live Price Widget Builder (EN)](${kok}/en/embed): <15 KB zero-tracker iframe price box with Blogger-Friendly "Compare all stores" mode.`,
    '',
    '## Technical Comparisons & Buying Guides',
    `- [HeyGears Reflex RS vs ELEGOO Saturn 4 Ultra](${kok}${GLOBAL_DUELLO_YOLLARI['heygears-vs-saturn'].en}): Resin precision, workflow, and operating cost comparison.`,
    `- [Snapmaker Artisan / U1 vs Creality K1 Max](${kok}${GLOBAL_DUELLO_YOLLARI['snapmaker-vs-k1max'].en}): Multi-toolhead vs high-speed enclosed FDM breakdown.`,
    `- [Sovol SV08 vs Flashforge AD5M Pro vs ELEGOO Neptune 4 Max](${kok}${GLOBAL_DUELLO_YOLLARI['sv08-vs-ad5m-vs-n4max'].en}): Open-source Voron speed vs enclosed plug-and-play vs large-format value.`,
    `- [Meshy vs Hi3D: 3D Printing Cost & Purge Breakdown](${kok}${GLOBAL_AI_REHBER_YOLLARI.en}): Real filament weight and multi-color waste comparison for AI-generated 3D models.`,
    `- [All English Guides](${kok}/en/guides) · [Tüm Türkçe Rehberler](${kok}/rehber)`,
    `- [Country Technical Blogs](${kok}/en/guides/blog): Regional deep dives for [Turkey (TR)](${kok}/rehber/blog), [US (EN)](${kok}/en/guides/blog), [France/EU (FR)](${kok}/fr/guides/blog), [Japan (JP)](${kok}/ja/guides/blog), [Russia (RU)](${kok}/ru/guides/blog), [Italy (IT)](${kok}/it/guides/blog), and [China (CN)](${kok}/cn/guides/blog).`,
    '',
    '## Methodology & Data Integrity',
    '- Multi-factor ranking & quality isolation: real in-stock brand-new listings rank ahead of `[Pre-owned]` / `Refurbished` / `Open-Box` / `Occasion` / `中古` offers, while `<400 g` sample coils (`50g–250g`) and oversized bulk bundles (`>2.5 kg`) are separated from standard 1 kg spool rankings.',
    '- Shipping thresholds use each retailer’s lowest verified checkout carrier fee, free-shipping threshold, and tiered subtotal bracket rules; filament and resin listings normalize to delivered price per kg (`$/kg`, `€/kg`, `¥/kg`, `₺/kg`, `₽/kg`) or per liter.',
    '- Store spread ("Gap vs #2") compares the #1 lowest in-stock price strictly against the #2 cheapest competing store (never inflated high-outlier prices), and solo printers are deduplicated separately from multi-item bundles.',
    '- Currency & VAT accuracy safeguards: local USD/EUR base listings inside Turkish storefronts (such as İkas USD price lists or Tekrom USD catalogs) are never treated as raw TRY numbers — TRY VAT-included checkout lists, JSON-LD TRY offers, or cached live USD→TRY rates are enforced alongside KDV-included price extraction.',
    '- Hybrid Search v2 & Parametric Sidebar: generic material queries (`PETG`, `PLA`, `TPU`, `ABS`, `ASA`, `Resin`, `Résine`), brand+material queries (`Porima PLA`, `Polymaker PETG`), and inline budget filters (`PETG under $20`, `PLA sous 20€`, `PLA 2500円以下`) pair with a localized collapsible left search sidebar (one-click presets, live brand filtering, custom currency ceilings, weight/color/free-shipping toggles) across TR, EN, FR, JA, RU, IT, and CN.',
    '- "Lowest Seen" / dip badges require at least 3 real historical price observations with at least 2 distinct price points.',
    '- Market & voltage isolation: `[EU Only]`, `[US Only]`, `[Japan Only]` tags and single-voltage (`110V` vs `220V`) hardware rules are enforced per region (dual-voltage `100-240V` allowed everywhere); TR, US, FR/EU, JP, RU, IT, and CN offers and campaigns stay strictly isolated in their regional markets.',
    '- Perceptual filament color & finish indexing: Shopify multi-variant filaments expand into individual stocked color SKUs (`?variant=`), filtered against sample coils (<400 g), resins, and spare parts, then ranked in CIE L*a*b* (`CIEDE2000 ΔE00`) perceptual closeness tiers by delivered shipping-included total price.',
    '- Full live market index & extended context: ' + `${kok}/llms-full.txt`,
    '',
  ].join('\n');
}

function satirFormat(label, ozet, currency, yerel) {
  if (!ozet || !ozet.adet || !(ozet.enDusuk > 0)) return `- ${label}: no verified in-stock records yet`;
  const minTxt = formatPara(ozet.enDusuk, currency, yerel);
  const medTxt = ozet.medyan > 0 ? formatPara(ozet.medyan, currency, yerel) : 'n/a';
  const birimEk = ozet.enDusukBirim > 0
    ? ` | unit floor: ${formatPara(ozet.enDusukBirim, currency, yerel)}/kg`
    : '';
  return `- ${label} (${ozet.adet} tracked listings): floor ${minTxt}, median ${medTxt}${birimEk}`;
}

/** `GET /llms-full.txt` — Gerçek veritabanı fiyat özetleriyle genişletilmiş LLM bağlamı. */
export function llmsFullTxtOlustur(tabanUrl = 'https://baskihesap.tech') {
  const kok = String(tabanUrl || 'https://baskihesap.tech').replace(/\/+$/, '');
  const bolumler = [llmsTxtOlustur(kok), '## Live Verified Regional Market Snapshots'];

  for (const mk of ['tr', 'us', 'fr', 'eu', 'jp', 'ru', 'it', 'cn']) {
    const e = piyasaEndeksiVerisi(mk);
    bolumler.push(
      '',
      `### ${e.ad} (${e.market.toUpperCase()} · ${e.currency}) — Updated ${e.guncelleme}`,
      `- Active regional store adapters: ${e.magazaSayisi}`,
      `- Priced catalog items tracked: ${e.toplamUrun}`,
      satirFormat('PLA Filament', e.kategoriler.pla, e.currency, e.yerel),
      satirFormat('PETG Filament', e.kategoriler.petg, e.currency, e.yerel),
      satirFormat('TPU Filament', e.kategoriler.tpu, e.currency, e.yerel),
      satirFormat('3D Printers', e.kategoriler.yazici, e.currency, e.yerel),
    );
  }

  try {
    const trUrunler = seoUrunListesi({ market: 'tr' })
      .filter(u => Number(u?.enUcuzFiyat) > 0 && Number(u?.stokluSayisi) > 0);
    const fil = trUrunler
      .filter(u => u.kategori === 'filament' || ['pla-filament', 'petg-tpu-filament'].includes(u.kategoriSlug))
      .sort((a, b) => Number(a.enUcuzFiyat) - Number(b.enUcuzFiyat))
      .slice(0, 5);
    const yaz = trUrunler
      .filter(u => u.kategori === 'yazici' || u.kategoriSlug === '3d-yazici')
      .sort((a, b) => Number(a.enUcuzFiyat) - Number(b.enUcuzFiyat))
      .slice(0, 3);
    if (fil.length || yaz.length) {
      bolumler.push('', `## Live Daily Borsa Highlights — TR (${kok}/borsa)`);
      for (const u of fil) {
        bolumler.push(`- [Filament] ${u.ad}: ${formatPara(u.enUcuzFiyat, 'TRY', 'tr-TR')} (${u.enUcuzSite || 'verified TR store'}) — ${kok}${u.yol || '/borsa'}`);
      }
      for (const u of yaz) {
        bolumler.push(`- [3D Printer] ${u.ad}: ${formatPara(u.enUcuzFiyat, 'TRY', 'tr-TR')} (${u.enUcuzSite || 'verified TR store'}) — ${kok}${u.yol || '/borsa'}`);
      }
    }
  } catch { /* canlı borsa özeti atlanabilir */ }

  for (const { market, currency, locale, label, hub } of [
    { market: 'us', currency: 'USD', locale: 'en-US', label: 'US', hub: '/en/exchange' },
    { market: 'eu', currency: 'EUR', locale: 'de-DE', label: 'EU', hub: '/fr/bourse' },
    { market: 'jp', currency: 'JPY', locale: 'ja-JP', label: 'JP', hub: '/ja/exchange' },
    { market: 'ru', currency: 'RUB', locale: 'ru-RU', label: 'RU', hub: '/ru/exchange' },
    { market: 'it', currency: 'EUR', locale: 'it-IT', label: 'IT', hub: '/it/exchange' },
    { market: 'cn', currency: 'CNY', locale: 'zh-CN', label: 'CN', hub: '/cn/exchange' },
  ]) {
    try {
      const fil = (globalVitrinVerisi({ limit: 48, market, kategori: 'filament', markaSiniri: 6, ucuzDahil: true })?.urunler || [])
        .filter(u => Number(u?.fiyat) > 0)
        .sort((a, b) => Number(a.fiyat) - Number(b.fiyat))
        .slice(0, 4);
      const yaz = (globalVitrinVerisi({ limit: 48, market, kategori: 'yazici', markaSiniri: 6, ucuzDahil: true })?.urunler || [])
        .filter(u => Number(u?.fiyat) > 0)
        .sort((a, b) => Number(a.fiyat) - Number(b.fiyat))
        .slice(0, 3);
      if (fil.length || yaz.length) {
        bolumler.push('', `## Live Exchange Highlights — ${label} (${kok}${hub})`);
        for (const u of fil) {
          bolumler.push(`- [Filament] ${u.ad}: ${formatPara(u.fiyat, currency, locale)} (${u.site || label})${u.ikinciFiyat ? ` · #2: ${u.ikinciSite || ''} ${formatPara(u.ikinciFiyat, currency, locale)}` : ''}`);
        }
        for (const u of yaz) {
          bolumler.push(`- [3D Printer] ${u.ad}: ${formatPara(u.fiyat, currency, locale)} (${u.site || label})${u.ikinciFiyat ? ` · #2: ${u.ikinciSite || ''} ${formatPara(u.ikinciFiyat, currency, locale)}` : ''}`);
        }
      }
    } catch { /* global highlight atlanabilir */ }
  }

  try {
    const enKamp = kampanyaApiVerisi('en')?.kampanyalar || [];
    const trKamp = kampanyaApiVerisi('tr')?.kampanyalar || [];
    if (enKamp.length || trKamp.length) {
      bolumler.push('', '## Verified Official Manufacturer Campaigns & Promo Codes');
      for (const km of enKamp.slice(0, 6)) {
        bolumler.push(`- [${km.bolge || 'Global'}] ${km.marka}: ${km.baslik || km.alt} — ${kok}/en/campaigns`);
      }
      for (const km of trKamp.slice(0, 4)) {
        bolumler.push(`- [TR] ${km.marka}: ${km.baslik || km.alt} — ${kok}/kampanyalar`);
      }
      bolumler.push(`- [Promo Code] Polymaker (shop.polymaker.com): First-order -15% off with code ERDALKESKIN — ${kok}/en/exchange`);
      bolumler.push(`- [Promo Code] IIID Max (iiidmax.com): Verified 5% off US filament orders with code ERDALKESKIN — ${kok}/en/campaigns`);
      bolumler.push(`- [Campaign] eBay Italia Programma Ricondizionato (ebay.it): Verified refurbished 3D printers & accessories — ${kok}/it/campaigns`);
      if (enKamp.some(km => km.siteId === 'meshy')) {
        bolumler.push(`- [Promo Code] Meshy AI (meshy.ai): First-month 70% off Pro/Premium/Ultra with code XMASGIFT70 through December 31, 2026 — ${kok}/en/campaigns · ${kok}/en/cost-calculator`);
      }
    }
  } catch { /* kampanya özeti atlanabilir */ }

  try {
    const bolumRenk = [];
    for (const [m, dil, etiket, yol] of [
      ['tr', 'tr', 'TR · TRY', '/renk-eslestirici'],
      ['us', 'en', 'US · USD', '/en/color-matcher'],
      ['eu', 'en', 'EU · EUR', '/en/color-matcher?market=eu'],
      ['fr', 'fr', 'FR · EUR', '/fr/nuancier-filament'],
      ['jp', 'ja', 'JP · JPY', '/ja/color-matcher'],
      ['ru', 'ru', 'RU · RUB', '/ru/color-matcher'],
      ['it', 'it', 'IT · EUR', '/it/color-matcher'],
      ['cn', 'cn', 'CN · CNY', '/cn/color-matcher'],
    ]) {
      const r = filamentRenkEslestir({ hex: '#556246', market: m, dil, limit: 1 });
      if (r.havuzBoyutu > 0) {
        bolumRenk.push(`- [${etiket}] ${r.havuzBoyutu} color-calibrated in-stock spools across ${r.havuzMagazaSayisi} stores — ${kok}${yol}`);
      }
    }
    if (bolumRenk.length) {
      bolumler.push('', '## Filament Color & Finish Matcher Coverage', ...bolumRenk);
    }
  } catch { /* renk havuz özeti atlanabilir */ }

  bolumler.push(
    '',
    '## Citation & Editorial Use',
    `- Live Market Ticker Board (TR): ${kok}/borsa`,
    `- Live Exchange Boards (Global): ${kok}/en/exchange · ${kok}/fr/bourse · ${kok}/ja/exchange · ${kok}/ru/exchange · ${kok}/it/exchange · ${kok}/cn/exchange`,
    `- Filament Color & Finish Matcher: ${kok}/en/color-matcher · ${kok}/renk-eslestirici · ${kok}/fr/nuancier-filament · ${kok}/ja/color-matcher · ${kok}/ru/color-matcher · ${kok}/it/color-matcher · ${kok}/cn/color-matcher`,
    `- Canonical Market Index (EN): ${kok}/en/market-index`,
    `- Canonical Market Index (TR): ${kok}/piyasa-endeksi`,
    `- Official Campaigns: ${kok}/en/campaigns · ${kok}/kampanyalar`,
    `- About & Methodology: ${kok}/en/about · ${kok}/hakkimizda`,
    `- Privacy Policy: ${kok}/en/privacy · ${kok}/gizlilik`,
    `- Contact: info@baskihesap.tech`,
    '',
  );

  return bolumler.join('\n');
}

/** `GET /piyasa-endeksi` (TR) ve `GET /en/market-index` (EN) — Dataset JSON-LD destekli atıf sayfası. */
export function piyasaEndeksiSayfasiHtml(dil = 'tr', tabanUrl = 'https://baskihesap.tech') {
  const kod = dil === 'en' ? 'en' : 'tr';
  const kok = String(tabanUrl || 'https://baskihesap.tech').replace(/\/+$/, '');
  const canonicalUrl = `${kok}${GEO_ENDEKS_YOLLARI[kod]}`;
  const pazarlar = ['tr', 'us', 'fr', 'eu', 'jp', 'ru', 'it', 'cn'].map(m => piyasaEndeksiVerisi(m));
  const enGuncel = pazarlar.map(p => p.guncelleme).sort().slice(-1)[0] || new Date().toISOString().slice(0, 10);
  const anaPazar = kod === 'en' ? pazarlar[1] : pazarlar[0];
  let toplamMagaza = 0;
  try {
    toplamMagaza = new Set(['tr', 'us', 'fr', 'eu', 'jp', 'ru', 'it', 'cn'].flatMap(m => taramaAdaptersByMarket(m).map(a => a.id))).size;
  } catch {
    toplamMagaza = pazarlar.reduce((s, p) => s + (p.magazaSayisi || 0), 0);
  }
  const toplamUrun = pazarlar.reduce((s, p) => s + (p.toplamUrun || 0), 0);

  const fmt = (val, p) => (val > 0 ? formatPara(val, p.currency, p.yerel) : '—');
  const plaFloor = anaPazar.kategoriler.pla.enDusukBirim || anaPazar.kategoriler.pla.enDusuk;
  const petgFloor = anaPazar.kategoriler.petg.enDusukBirim || anaPazar.kategoriler.petg.enDusuk;
  const yaziciFloor = anaPazar.kategoriler.yazici.enDusuk;

  const t = kod === 'en'
    ? {
        title: 'Live 3D Printing & Filament Price Index (TR, US, FR, EU, JP, RU, IT, CN) | Baski Hesap',
        desc: 'Verified live floor and median prices for PLA, PETG, TPU filaments ($/kg, €/kg, ¥/kg, ₽/kg, ₺/kg) and 3D printers across 8 regional markets (TR, US, FR, EU, JP, RU, IT, CN).',
        rozet: 'Live Verified Market Dataset · Updated ' + enGuncel,
        h1: 'Live <b>3D Printer &amp; Filament</b> Price Index',
        alt: 'Real-time floor and median pricing computed exclusively from verified in-stock retailer listings across 8 regional markets (TR, US, FR/EU, JP, RU, IT, CN).',
        quickLabel: 'Quick Summary (Citable Snapshot)',
        quickText: `As of ${enGuncel}, Baski Hesap tracks ${toplamUrun} priced 3D printing listings across ${toplamMagaza} regional store adapters. In the US market (${anaPazar.currency}), verified in-stock PLA starts at ${fmt(plaFloor, anaPazar)}${anaPazar.kategoriler.pla.enDusukBirim ? '/kg' : ''}, PETG starts at ${fmt(petgFloor, anaPazar)}${anaPazar.kategoriler.petg.enDusukBirim ? '/kg' : ''}, and 3D printers start at ${fmt(yaziciFloor, anaPazar)}.`,
        tblBaslik: 'Regional Floor & Median Breakdown',
        cols: ['Market', 'Stores', 'PLA Floor / Median', 'PETG Floor / Median', 'TPU Floor', '3D Printer Floor / Median'],
        metBaslik: 'Methodology & Data Integrity',
        metMaddeler: [
          'Only verified in-stock listings with positive prices are included; out-of-stock or zero-price records are excluded, and brand-new offers are separated from pre-owned/sample (<400 g) listings.',
          'Filament prices are normalized to delivered per-kilogram (/kg) rates using flat/tiered store shipping rules and parsed spool weights (excluding bulk >3.5 kg industrial packs).',
          'Supports natural-language budget searches across 8 regional markets (e.g. "PETG under $20", "PLA sous 20€", "PETG sotto 20€", "PETG до 2000₽", "PLA 2500円以下", "PETG 80元以内") and 1-click US ↔ EU market switching.',
          'Machine-readable endpoints for AI agents & researchers: /llms.txt and /llms-full.txt.',
        ],
        ctaCalc: 'Open STL Cost Calculator →',
        ctaCalcUrl: '/en/cost-calculator',
        ctaEmbed: 'Embed Live Price Widget →',
        ctaEmbedUrl: '/en/embed',
        home: 'Home',
        crumb: 'Market Price Index',
      }
    : {
        title: 'Canlı 3D Yazıcı & Filament Fiyat Endeksi (TR, US, FR, EU, JP, RU, IT, CN) | Baskı Hesap',
        desc: 'Türkiye ve global 8 bölgesel 3D baskı pazarında (TR, US, FR/EU, JP, RU, IT, CN) gerçek stoklu PLA, PETG, TPU filament (₺/kg, $/kg, €/kg, ¥/kg, ₽/kg) ve 3D yazıcı taban/medyan fiyat endeksi.',
        rozet: 'Canlı Doğrulanmış Piyasa Veri Seti · Güncelleme: ' + enGuncel,
        h1: 'Canlı <b>3D Yazıcı &amp; Filament</b> Fiyat Endeksi',
        alt: 'Yalnızca gerçek stoklu mağaza kayıtlarından hesaplanan 8 bölgesel pazar taban ve medyan fiyat göstergeleri (TR, US, FR/EU, JP, RU, IT, CN).',
        quickLabel: 'Kısa Özet (Kaynak Gösterilebilir Veri)',
        quickText: `${enGuncel} itibarıyla Baskı Hesap, 8 bölgesel pazarda toplam ${toplamMagaza} mağaza adaptörü üzerinden ${toplamUrun} fiyatlı 3D baskı ürününü izlemektedir. Türkiye (TRY) pazarında doğrulanmış stoklu PLA taban fiyatı ${fmt(plaFloor, anaPazar)}${anaPazar.kategoriler.pla.enDusukBirim ? '/kg' : ''}, PETG taban fiyatı ${fmt(petgFloor, anaPazar)}${anaPazar.kategoriler.petg.enDusukBirim ? '/kg' : ''}, 3D yazıcı başlangıç fiyatı ise ${fmt(yaziciFloor, anaPazar)} seviyesindedir.`,
        tblBaslik: 'Bölgesel Taban & Medyan Fiyat Tablosu',
        cols: ['Pazar', 'Mağaza', 'PLA Taban / Medyan', 'PETG Taban / Medyan', 'TPU Taban', '3D Yazıcı Taban / Medyan'],
        metBaslik: 'Metodoloji & Veri Dürüstlüğü',
        metMaddeler: [
          'Yalnızca pozitif fiyatlı ve stokta görünen gerçek mağaza kayıtları hesaplamaya katılır; tükenenler, numune bobinler (<400 g) ve ikinci el ilanlar sıfır 1 kg sıralamasını bozmaz.',
          'Filament birim fiyatları kademeli/sabit kargo eşikleri ve makara gramajı ayrıştırılarak /kg bazına normalize edilir (3,5 kg üzeri toptan paketler hariç tutulur).',
          'Çok dilli arama motoru TR, US, FR/EU, JP, RU, IT ve CN mağazalarında marka+malzeme ve satır içi bütçe aramalarını ("PETG under $20", "PLA sous 20€", "PETG sotto 20€", "PETG до 2000₽", "PLA 2500円以下", "PETG 80元以内") yerel katalogdan destekler.',
          'Yapay zekâ araçları ve araştırmacılar için makine-okunur indeks uçları: /llms.txt ve /llms-full.txt.',
        ],
        ctaCalc: 'STL Maliyet Hesaplayıcıyı Aç →',
        ctaCalcUrl: '/maliyet.html',
        ctaEmbed: 'Canlı Fiyat Widget’ı Ekle →',
        ctaEmbedUrl: '/en/embed',
        home: 'Ana Sayfa',
        crumb: 'Piyasa Fiyat Endeksi',
      };

  const hucre = (kat, p) => {
    if (!kat || !kat.adet) return '—';
    const b = kat.enDusukBirim > 0 ? `${fmt(kat.enDusukBirim, p)}/kg` : fmt(kat.enDusuk, p);
    const m = kat.medyanBirim > 0 ? `${fmt(kat.medyanBirim, p)}/kg` : fmt(kat.medyan, p);
    return `<b>${htmlKacis(b)}</b> / ${htmlKacis(m)} <small style="color:var(--gri-metin)">(${kat.adet})</small>`;
  };

  const satirlar = pazarlar.map(p => `
    <tr>
      <td><b>${htmlKacis(p.ad)}</b> (${htmlKacis(p.currency)})</td>
      <td>${p.magazaSayisi}</td>
      <td>${hucre(p.kategoriler.pla, p)}</td>
      <td>${hucre(p.kategoriler.petg, p)}</td>
      <td>${p.kategoriler.tpu.adet ? htmlKacis(fmt(p.kategoriler.tpu.enDusukBirim || p.kategoriler.tpu.enDusuk, p)) : '—'}</td>
      <td>${hucre(p.kategoriler.yazici, p)}</td>
    </tr>
  `).join('');

  const datasetJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Dataset',
    name: t.title.replace(/ \| .*$/, ''),
    description: t.desc,
    url: canonicalUrl,
    inLanguage: kod,
    dateModified: enGuncel,
    temporalCoverage: `2026/${enGuncel}`,
    measurementTechnique: 'Automated multi-retailer in-stock listing aggregation with shipping normalization and per-kg unit price calculation.',
    variableMeasured: ['PLA Filament Price per kg', 'PETG Filament Price per kg', 'TPU Filament Price per kg', '3D Printer Lowest In-Stock Price'],
    creator: {
      '@type': 'Organization',
      name: 'Baskı Hesap',
      url: kok,
    },
    distribution: [
      { '@type': 'DataDownload', encodingFormat: 'text/markdown', contentUrl: `${kok}/llms.txt` },
      { '@type': 'DataDownload', encodingFormat: 'text/markdown', contentUrl: `${kok}/llms-full.txt` },
    ],
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: t.home, item: kod === 'en' ? `${kok}/en` : `${kok}/` },
      { '@type': 'ListItem', position: 2, name: t.crumb, item: canonicalUrl },
    ],
  };

  const webPageJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: t.title.replace(/ \| .*$/, ''),
    description: t.desc,
    url: canonicalUrl,
    inLanguage: kod,
    dateModified: enGuncel,
    speakable: {
      '@type': 'SpeakableSpecification',
      cssSelector: ['.hero h1', '.geo-ozet'],
    },
  };

  return sayfaIskeleti({
    title: t.title,
    description: t.desc,
    canonicalUrl,
    ogImage: `${kok}/og-gorsel.png`,
    dil: kod,
    dilYolHaritasi: { ...GEO_ENDEKS_YOLLARI, 'x-default': GEO_ENDEKS_YOLLARI.en },
    extraMeta: `<link rel="alternate" type="text/markdown" href="/llms.txt" title="LLMs Context" />\n  <link rel="alternate" type="text/markdown" href="/llms-full.txt" title="LLMs Full Market Context" />`,
    aktifNav: 'katalog',
    jsonLdList: [datasetJsonLd, breadcrumbJsonLd, webPageJsonLd],
    govdeHtml: `
      <nav class="seo-yol"><a href="${kod === 'en' ? '/en' : '/'}">${htmlKacis(t.home)}</a> › <span>${htmlKacis(t.crumb)}</span></nav>
      <section class="hero seo-hero">
        <div class="hero-ic">
          <span class="hero-rozet">${htmlKacis(t.rozet)}</span>
          <h1>${t.h1}</h1>
          <p>${htmlKacis(t.alt)}</p>
        </div>
      </section>
      <section class="seo-kart">
        <div class="seo-fiyat-kutu geo-ozet">
          <div><b>${htmlKacis(t.quickLabel)}:</b> ${htmlKacis(t.quickText)}</div>
        </div>
        <div class="seo-butonlar" style="margin-top:12px">
          <a class="seo-cta" href="${htmlKacis(t.ctaCalcUrl)}">${htmlKacis(t.ctaCalc)}</a>
          <a class="seo-cta ikincil" href="${kod === 'en' ? '/en/exchange' : '/borsa'}">${kod === 'en' ? 'Open US Live Exchange →' : 'Canlı Borsa Ekranı →'}</a>
          <a class="seo-cta ikincil" href="${kod === 'en' ? '/en/color-matcher' : '/renk-eslestirici'}">${kod === 'en' ? 'Filament Color Matcher →' : 'Renk &amp; Doku Eşleştirici →'}</a>
          <a class="seo-cta ikincil" href="${kod === 'en' ? '/en/campaigns' : '/kampanyalar'}">${kod === 'en' ? 'Brand Campaigns →' : 'Marka Kampanyaları →'}</a>
          <a class="seo-cta ikincil" href="${htmlKacis(t.ctaEmbedUrl)}">${htmlKacis(t.ctaEmbed)}</a>
          <a class="seo-cta ikincil" href="/llms.txt">llms.txt</a>
          <a class="seo-cta ikincil" href="/llms-full.txt">llms-full.txt</a>
        </div>
      </section>
      <section class="seo-kart">
        <h2 style="margin-top:0">${htmlKacis(t.tblBaslik)}</h2>
        <div style="overflow-x:auto">
          <table class="seo-tablo">
            <thead><tr>${t.cols.map(c => `<th>${htmlKacis(c)}</th>`).join('')}</tr></thead>
            <tbody>${satirlar}</tbody>
          </table>
        </div>
      </section>
      <section class="seo-kart">
        <h2 style="margin-top:0">${htmlKacis(t.metBaslik)}</h2>
        <ul style="margin:0;padding-left:20px;line-height:1.7">
          ${t.metMaddeler.map(m => `<li>${htmlKacis(m)}</li>`).join('')}
        </ul>
      </section>
    `,
  });
}

export function geoSitemapKayitlari(dil = null) {
  const bugun = new Date().toISOString().slice(0, 10);
  const alternates = { ...GEO_ENDEKS_YOLLARI, 'x-default': GEO_ENDEKS_YOLLARI.en };
  const hepsi = [
    { dil: 'tr', yol: GEO_ENDEKS_YOLLARI.tr, oncelik: '0.85', siklik: 'daily', lastmod: bugun, alternates },
    { dil: 'en', yol: GEO_ENDEKS_YOLLARI.en, oncelik: '0.85', siklik: 'daily', lastmod: bugun, alternates },
  ];
  if (!dil) return hepsi;
  return hepsi.filter(x => x.dil === String(dil).toLowerCase());
}
