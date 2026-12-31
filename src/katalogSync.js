/**
 * 🗂️ Mağaza Ürün Kataloğu Senkronizasyonu — 2026-11-17
 *
 * AMAÇ
 * ----
 * Kullanıcı "eSun PLA+" yazdığında 68 mağazayı tek tek HTTP/Chromium ile taramak
 * yerine, mağazaların **kendi yayınladığı kotasız beslemelerden** toplanan kalıcı
 * SQLite indeksinden (`katalog_urunleri`) milisaniyeler içinde aday bulmak.
 *
 * KAYNAKLAR (hepsi ücretsiz, API anahtarı yok)
 * -------------------------------------------
 *   1) **Shopify** → `/products.json?limit=250&page=N`
 *      Başlık, varyant fiyatı, stok, görsel, marka gelir. KDV dahildir.
 *   2) **WooCommerce Store API** → `/wp-json/wc/store/v1/products?per_page=100&page=N`
 *      `prices.price` minor unit + `currency_minor_unit` ile çevrilir; `is_in_stock`.
 *   3) **Ürün sitemap'i** → `/sitemap.xml` (index) → `*product*` alt sitemap'i
 *      Yalnızca URL + slug'dan türetilen başlık. **Fiyat YOK → fiyat NULL kalır.**
 *      (Uydurma fiyat yazmıyoruz; fiyat gerektiğinde ürün sayfasından okunur.)
 *   4) **Genel XML ürün beslemesi** (Google Merchant / RSS `g:` etiketleri)
 *      `g:price`, `g:availability`, `g:image_link`, `g:brand`.
 *
 * DÜRÜSTLÜK KURALLARI
 * -------------------
 *  • Fiyat yalnızca beslemede gerçekten varsa yazılır; yoksa `NULL`.
 *  • `guncellemeTs` = kaydın GERÇEK çekim zamanı (ms). Arayüz "X dk önce" der.
 *  • KDV: adaptörlerdeki kurallar aynen uygulanır — Shopify ve Türk mağaza
 *    beslemeleri KDV DAHİL fiyat yayımlar; Woo `prices.price` de satış fiyatıdır.
 *    KDV hariç fiyat yayımladığı bilinen siteler `kdvDahil:false` ile işaretlenir
 *    ve `kdvDahilFiyat()` uygulanır (sahte indirim üretmemek için).
 *  • Aynı ürün (siteId + urunUrl) tekildir; upsert edilir, kopya çoğalmaz.
 *
 * NAZİK MOD
 * ---------
 * Host başına istekler SIRALIDIR ve aralarında `KATALOG_HOST_ARASI_MS` (varsayılan
 * 900 ms) beklenir. Sayfa sayısı ve kayıt sayısı sınırlıdır; hedef siteler
 * yorulmaz. Senkron 6 saatte bir arka planda çalışır (env ile değiştirilir).
 */
import { dbBaglantisi } from './store.js';
import { adapterById, marketSiteIds, taramaMarketSiteIds, normalizeMarket, PAZARLAR } from './sites/index.js';
import { globalKatalogHedefleri } from './sites/global.js';
import { httpIste } from './impitIstemci.js';
import { fetchPage } from './scraper.js';
import { guvenliJsonAyristir } from './sites/plt-shopify.js';
import { ikasTumVaryantlariCoz } from './sites/plt-ikas.js';
import { craft3dKartlariAyikla, flexis3dKartlariAyikla } from './sites/kartAyikla.js';
import { titleSimilarity, toLowerTr, gercekMarkaBul, extractColors, decodeEntities, parseNum, absUrl } from './util.js';
import { kdvDahilFiyat, kdvOraniBul } from './kdv.js';

/* ================================================================== */
/* Ayarlar                                                            */
/* ================================================================== */

const sayiEnv = (ad, varsayilan) => {
  const n = Number(process.env[ad]);
  return Number.isFinite(n) && n > 0 ? n : varsayilan;
};

/** Arama sırasında "taze" sayılan kayıt yaşı (varsayılan 30 dk). */
export const KATALOG_TTL_MS = sayiEnv('KATALOG_TTL_DK', 30) * 60 * 1000;
/** Arka plan senkron aralığı (varsayılan 6 saat). */
export const KATALOG_SYNC_ARALIK_MS = sayiEnv('KATALOG_SYNC_SAAT', 6) * 60 * 60 * 1000;
/** Host başına istekler arası bekleme (nazik mod). */
export const HOST_ARASI_MS = sayiEnv('KATALOG_HOST_ARASI_MS', 900);
/** Shopify/Woo sayfa boyu ve azami sayfa sayısı. */
const SAYFA_BOYU = 250;
const AZAMI_SAYFA = 4;
/** Site başına azami kayıt (DB şişmesin). */
const AZAMI_KAYIT = sayiEnv('KATALOG_AZAMI_KAYIT', 8000);
/** Sitemap indirme üst sınırı (bayt) — 10 MB'lık dosyaları yine alırız ama daha büyüğünü atlarız. */
const AZAMI_BAYT = sayiEnv('KATALOG_AZAMI_BAYT', 14 * 1024 * 1024);
/** Bu yaştan eski kayıtlar temizlenir. */
const ESKIME_GUN = sayiEnv('KATALOG_ESKIME_GUN', 21);

/** Para birimi bilinmeyen mağazalarda güvenli varsayılan. */
const VARSAYILAN_PARA = process.env.KATALOG_PARA_BIRIMI || 'TRY';

/**
 * Senkron hedefleri.
 *
 * `tur`:
 *   shopify → /products.json
 *   woo     → /wp-json/wc/store/v1/products
 *   sitemap → /sitemap.xml index → *product* alt sitemap (fiyatsız)
 *   xml     → doğrudan ürün beslemesi URL'si (`besleme`)
 *
 * `kdvDahil:false` yalnızca KDV hariç yayın yaptığı BİLİNEN siteler içindir.
 * Şüphedeysen true bırak (KDV'yi ikinci kez eklemek fiyatı şişirir).
 */
export const KATALOG_HEDEFLERI = [
  // ---- Shopify & WooCommerce TR (tam veri: canlı fiyat + stok + görsel) ----
  { siteId: 'porima3d', tur: 'shopify', base: 'https://porima3d.com' },
  { siteId: 'rfturkiye', tur: 'shopify', base: 'https://rfturkiye.com' },
  { siteId: 'filamenthane', tur: 'shopify', base: 'https://filamenthane.com' },
  { siteId: '3dteknomarket', tur: 'shopify', base: 'https://3dteknomarket.com' },
  { siteId: '3dream', tur: 'shopify', base: 'https://store.3dream.com.tr' },
  { siteId: 'filamenteria', tur: 'shopify', base: 'https://www.filamenteria.com' },
  { siteId: 'bilgitoptan', tur: 'woo', base: 'https://bilgitoptan.com' },

  // ---- İkas TR (products.xml + __NEXT_DATA__ tüm renk/barkod/fiyat varyantları) ----
  // ---- Ticimax Katalog Sync (fixx3d İkas'tan Ticimax'a geçti) ----
  {
    siteId: 'fixx3d',
    tur: 'ticimax_kategoriler',
    base: 'https://www.fixx3d.com',
    kategoriler: ['filament', 'pla', '3d-yazici'],
    azamiSayfaKat: 4,
  },
  { siteId: 'robocombo', tur: 'ikas', base: 'https://www.robocombo.com' },
  // SAMM Market İkas'tan T-Soft'a geçti → sitemap taraması
  { siteId: 'samm', tur: 'sitemap', base: 'https://market.samm.com', cocukDeseni: /^https:\/\/market\.samm\.com\/[a-z0-9-]+-[a-z0-9-]+$/i },
  { siteId: 'tou3d', tur: 'ikas', base: 'https://tou3d.com' },
  { siteId: 'robomer', tur: 'ikas', base: 'https://robomer.com' },
  { siteId: 'makerpazar', tur: 'ikas', base: 'https://makerpazar.com' },
  { siteId: 'zzrobot3d', tur: 'ikas', base: 'https://zzrobot3d.com' },
  { siteId: 'filetto3d', tur: 'ikas', base: 'https://filetto3d.com' },
  { siteId: 'polimer3d', tur: 'ikas', base: 'https://polimer3d.com' },

  // ---- Sitemap (fiyatsız indeks: anında URL keşfi) ----
  { siteId: 'robotistan', tur: 'sitemap', base: 'https://www.robotistan.com', cocukDeseni: /product/i },
  { siteId: 'robolinkmarket', tur: 'sitemap', base: 'https://www.robolinkmarket.com', cocukDeseni: /\/sitemap\/product\.xml/i },
  { siteId: 'robo90', tur: 'sitemap', base: 'https://www.robo90.com', cocukDeseni: /\/sitemap\/product\.xml/i },
  { siteId: 'robitshop', tur: 'sitemap', base: 'https://www.robitshop.com', cocukDeseni: /product/i },
  { siteId: '3dcim', tur: 'sitemap', base: 'https://3dcim.com', cocukDeseni: /products\//i },
  { siteId: '3dhocasi', tur: 'sitemap', base: 'https://www.3dhocasi.com', cocukDeseni: /products\//i },
  { siteId: 'proff3d', tur: 'sitemap', base: 'https://proff3d.com', cocukDeseni: /products\//i },
  { siteId: 'kirpilab', tur: 'sitemap', base: 'https://kirpilab.com', cocukDeseni: /product/i },
  { siteId: 'efilament', tur: 'sitemap', base: 'https://efilament.com', cocukDeseni: /product/i },
  { siteId: 'matersan', tur: 'sitemap', base: 'https://matersan.com.tr', cocukDeseni: /product/i },
  // 2026-12-20: Robotizmo canlı fiyatlı kategori senkronu (sitemap yerine fiyatları da alır, CF yükünü azaltır)
  {
    siteId: 'robotizmo',
    tur: 'ticimax_kategoriler',
    base: 'https://www.robotizmo.net',
    kategoriler: ['filament-cesitleri', '3d-yazici-ve-filament', 'sla-uv-recine-resin'],
    azamiSayfaKat: 5,
  },
  // 2026-12-20: Flexis3D (GET kategori sayfaları ~343 ürünü fiyat + markayla tek seferde senkronlar)
  {
    siteId: 'flexis3d',
    tur: 'flexis3d_kategoriler',
    base: 'https://flexis3d.com',
    kategoriler: ['filamentler', '3d-yazicilar'],
  },
  { siteId: 'egiteklab', tur: 'sitemap', base: 'https://www.egiteklab.com', cocukDeseni: /products/i },
  // 2026-12-19: Craft 3D Online (/sitemap.xml eski alan adına ait olduğu için canlı kategoriler taranır)
  {
    siteId: 'craft3donline',
    tur: 'html_kategoriler',
    base: 'https://www.craft3donline.com.tr',
    kategoriler: ['kategori/filamentler', 'kategori/3d-yazicilar', 'kategori/yazici-yedek-parca-ve-sarf'],
  },
  // 2026-12-20: Yeni eklenen TR mağazaları
  { siteId: 'elas3d', tur: 'ikas', base: 'https://elas3d.com' },
  { siteId: 'fibromast', tur: 'ikas', base: 'https://fibromast.com' },
  { siteId: '3dprintermarketi', tur: 'woo', base: 'https://www.3dprintermarketi.com' },
  { siteId: 'primac', tur: 'sitemap', base: 'https://www.primac.com.tr', cocukDeseni: /urunler/i },
  // 2026-12-21: Yeni eklenen TR mağazaları
  { siteId: '3ddepom', tur: 'woo', base: 'https://3ddepom.com' },
  { siteId: 'alp3dprinter', tur: 'sitemap', base: 'https://alp3dprinter.com.tr', urunDeseni: /\/urun\//i },
  { siteId: 'pozitronlabs', tur: 'sitemap', base: 'https://pozitronlabs.com', cocukDeseni: /products/i },
  { siteId: '3dmanya', tur: 'sitemap', base: 'https://3dmanya.com', urunDeseni: /\/urun\//i },
  { siteId: '3dgamelab', tur: 'sitemap', base: 'https://www.3dgamelab.com.tr', cocukDeseni: /store-products/i },
  { siteId: 'blockandbricks', tur: 'sitemap', base: 'https://www.blockandbricks.com', cocukDeseni: /store-products/i },
  // 2026-12-31: Yeni eklenen TR mağazaları
  { siteId: 'filamenttr', tur: 'ikas', base: 'https://filamenttr.com' },
  { siteId: 'filatekmarket', tur: 'sitemap', base: 'https://www.filatekmarket.com', cocukDeseni: /products/i },
  { siteId: 'pastfilament', tur: 'sitemap', base: 'https://pastfilament.com', urunDeseni: /\/urun\//i },
  // 2026-12-31 (2. grup): Yeni eklenen TR mağazaları
  { siteId: 'aykon', tur: 'ikas', base: 'https://aykon.net' },
  { siteId: '3donno', tur: 'ikas', base: 'https://3donno.com' },
  { siteId: '3dprin', tur: 'ikas', base: 'https://3dprin.tr' },
  { siteId: 'filameta3d', tur: 'shopify', base: 'https://filameta3d.com' },
  { siteId: 'hepsiyazici', tur: 'sitemap', base: 'https://hepsiyazici.com', urunDeseni: /\/product\//i },
  { siteId: 'jumbum', tur: 'sitemap', base: 'https://www.jumbum.com.tr' },
  // 2026-12-31 (3. grup): Yeni eklenen TR mağazaları
  { siteId: '3dmakers', tur: 'woo', base: 'https://3dmakers.com.tr' },
  { siteId: 'birfigurum', tur: 'sitemap', base: 'https://www.birfigurum.com', cocukDeseni: /sitemap_product/i },
  { siteId: 'tulparmekanik', tur: 'xml', base: 'https://www.tulparmekanik.com/feeds/google-products.xml', besleme: 'https://www.tulparmekanik.com/feeds/google-products.xml' },
  { siteId: 'teknodiyar', tur: 'ikas', base: 'https://teknodiyar.com' },
  { siteId: 'robiduck', tur: 'sitemap', base: 'https://www.robiduck.com', cocukDeseni: /sitemap_product/i },
  { siteId: 'hobitronik', tur: 'sitemap', base: 'https://hobitronik.com', cocukDeseni: /\/sitemap\/products\//i },

  // ---- Global US / FR / EU / JP mağazaları (Shopify + WooCommerce Store API) ----
  ...globalKatalogHedefleri,
];

/**
 * Ortam değişkeniyle ek hedef tanımlama:
 *   KATALOG_EK_FEEDLERI="siteId|shopify|https://ornek.com;site2|xml|https://ornek.com/feed.xml"
 */
function ekHedefler() {
  const ham = String(process.env.KATALOG_EK_FEEDLERI || '').trim();
  if (!ham) return [];
  const gecerliTur = new Set(['shopify', 'woo', 'sitemap', 'xml', 'ikas']);
  return ham.split(';').map((parca) => {
    const [siteId, tur, url] = parca.split('|').map(s => String(s || '').trim());
    if (!siteId || !gecerliTur.has(tur) || !url) return null;
    if (!/^https?:\/\//i.test(url)) return null;
    if (tur === 'xml') return { siteId, tur, base: url, besleme: url };
    return { siteId, tur, base: url.replace(/\/+$/, '') };
  }).filter(Boolean);
}

export function katalogHedefleri() {
  return [...KATALOG_HEDEFLERI, ...ekHedefler()];
}

/* ================================================================== */
/* Yardımcılar                                                        */
/* ================================================================== */

const uyu = (ms) => new Promise(r => setTimeout(r, ms));

/** Japonca tam genişlik (full-width) ASCII karakterleri standart ASCII'ye indirger. */
export function tamGenislikFold(metin) {
  return String(metin || '')
    .replace(/[\uFF01-\uFF5E]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0))
    .replace(/\u3000/g, ' ');
}

/** Çok dilli (TR/EN/FR/EU/JA) arama normalizasyonu: indeks ve sorgu için tek biçim. */
export function temizBaslik(metin) {
  return toLowerTr(tamGenislikFold(metin))
    // Rusça `ё → е` + Türkçe / Avrupa aksan düzleştirme (résine→resine, écran→ecran)
    .replace(/[ёЁ]/g, 'е')
    .replace(/[ıİ]/g, 'i')
    .replace(/[şŞ]/g, 's').replace(/[ğĞ]/g, 'g')
    .replace(/[üÜùû]/g, 'u').replace(/[öÖô]/g, 'o').replace(/[çÇ]/g, 'c')
    .replace(/[éèêë]/g, 'e').replace(/[àâä]/g, 'a').replace(/[îï]/g, 'i')
    .replace(/[ÿ]/g, 'y').replace(/œ/g, 'oe').replace(/æ/g, 'ae')
    .replace(/ñ/g, 'n').replace(/ß/g, 'ss')
    // Avrupa ondalık virgülü ölçülerde noktaya çevrilir: "1,75 mm" → "1.75 mm", "0,5kg" → "0.5kg"
    .replace(/(\d),(\d)/g, '$1.$2')
    // "PLA+" ↔ "PLA Plus" aynı üründür (mağazalar iki yazımı karışık kullanıyor).
    .replace(/\+/g, ' plus ')
    // Latin/rakam ↔ Japonca CJK sınırlarına boşluk ekle ("PLAフィラメント" → "pla フィラメント")
    .replace(/([a-z0-9])([\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}])/gu, '$1 $2')
    .replace(/([\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}])([a-z0-9])/gu, '$1 $2')
    // `.` ölçü kimliğidir: "1.75mm" tek kelime kalmalı; Japonca/Unicode harfler korunur.
    .replace(/[^\p{L}\p{N}.]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** URL slug'ından okunabilir başlık: "esun-pla-1-kg" → "Esun Pla 1 Kg". */
export function baslikFromSlug(slug) {
  const s = String(slug || '')
    .replace(/\.(html?|php|aspx)$/i, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!s) return '';
  return s.split(' ').map(w => w.charAt(0).toLocaleUpperCase('tr-TR') + w.slice(1)).join(' ');
}

/** Fiyatı güvenli biçimde sayıya çevirir; geçersizse null (uydurma yok). */
function fiyatSayisi(deger) {
  if (deger == null) return null;
  if (typeof deger === 'number') return Number.isFinite(deger) && deger > 0 ? deger : null;
  const s = String(deger).replace(/[^\d.,-]/g, '').trim();
  if (!s) return null;
  // "1.234,56" (TR) veya "1234.56" (US) ayrımı: son ayırıcı ondalık kabul edilir.
  const sonVirgul = s.lastIndexOf(',');
  const sonNokta = s.lastIndexOf('.');
  let normalize = s;
  if (sonVirgul > sonNokta) normalize = s.replace(/\./g, '').replace(',', '.');
  else if (sonNokta > -1) normalize = s.replace(/,/g, '');
  const n = Number(normalize);
  return Number.isFinite(n) && n > 0 ? n : null;
}

/* ================================================================== */
/* Parser'lar (test için dışa açık)                                   */
/* ================================================================== */

/**
 * Shopify `/products.json` → katalog satırları.
 *
 * Fiyat seçimi: stokta olan varyantların EN DÜŞÜĞÜ; hiçbiri stokta değilse
 * tüm varyantların en düşüğü. `variants[0]` kullanmak yanlıştı (3kg varyantı
 * 1kg ürünün fiyatını gizliyordu — plt-shopify.js ile aynı ders).
 */
export function shopifyUrunleriCoz(json, hedef = {}) {
  const urunler = Array.isArray(json?.products) ? json.products : (Array.isArray(json) ? json : []);
  const siteId = hedef.siteId || json?.siteId || 'bilinmiyor';
  const base = String(hedef.base || '').replace(/\/+$/, '');
  const simdi = hedef.simdi || Date.now();
  const kdvDahil = hedef.kdvDahil !== false;
  const oran = hedef.kdvOrani || 20;

  const satirlar = [];
  for (const p of urunler) {
    const handle = String(p?.handle || '').trim();
    if (!handle || !p?.title) continue;
    const varyantlar = Array.isArray(p.variants) ? p.variants : [];
    const stoklu = varyantlar.filter(v => v && v.available !== false && v.price != null);
    const havuz = stoklu.length ? stoklu : varyantlar.filter(v => v && v.price != null);
    const fiyatlar = havuz
      .map(v => {
        // DİKKAT (2026-11-17): `/products.json` (REST) fiyatı **mağaza para
        // biriminde ondalık dize** döndürür ("28000.00" = 28.000 TL).
        // Buna karşın `/products/<handle>.js` (AJAX) kuruş döndürür ve
        // plt-shopify.js orada /100 yapar. İkisini karıştırmak fiyatı 100×
        // küçültüyordu → katalogda 400,32 TL ürün "4,00 TL" görünüyordu.
        return fiyatSayisi(v.price);
      })
      .filter(x => x != null);
    let fiyat = fiyatlar.length ? Math.min(...fiyatlar) : null;
    if (fiyat != null && !kdvDahil) fiyat = kdvDahilFiyat(fiyat, oran);

    const gorsel = Array.isArray(p.images) && p.images.length
      ? (typeof p.images[0] === 'string' ? p.images[0] : p.images[0]?.src || null)
      : (p.image?.src || null);

    const baslik = String(p.title).trim();
    const siteAd = hedef.siteName || adapterById(siteId)?.name || siteId;
    const temizMarka = gercekMarkaBul(p.vendor, baslik, siteId, siteAd);
    const ortakPara = hedef.paraBirimi || VARSAYILAN_PARA;
    satirlar.push({
      siteId,
      urunUrl: base + '/products/' + handle,
      baslik,
      temizBaslik: temizBaslik(baslik),
      marka: temizMarka,
      fiyat,
      stokta: varyantlar.length ? (varyantlar.some(v => v && v.available !== false) ? 1 : 0) : null,
      gorselUrl: gorsel,
      paraBirimi: ortakPara,
      kaynakTur: 'shopify',
      guncellemeTs: simdi,
    });

    // Çok renkli Shopify filament ilanlarını (ör. Bambu Lab, Polymaker, ELEGOO, SK本舗, Overture)
    // stoklu her renk varyantı için gerçek `?variant=<id>` fiyat/stok kaydıyla genişlet.
    const filamentUrunMu = /\b(pla|petg|abs|asa|tpu|filament|bobine)\b|フィラメント/i.test(baslik)
      && !/\b(printer|yazici|yazıcı|imprimante|dryer|kurutucu|sensor|sensör|nozzle|hotend|plate|cutter|buffer|bundle)\b|プリンタ|ドライヤー|センサー|カッター/i.test(baslik);
    if (filamentUrunMu && varyantlar.length > 1) {
      const jpRenkRe = /(ブラック|ホワイト|グレー|グレイ|レッド|ブルー|グリーン|イエロー|オレンジ|ピンク|パープル|ブラウン|ベージュ|ゴールド|シルバー|ネイビー|カーキ|オリーブ|ミント|ラベンダー|シアン|マゼンタ|クリア|ナチュラル|ブロンズ|カッパー|ワインレッド|アイボリー|黒|白|赤|青|緑|黄|茶|灰|紫|桃|紺|金|銀|透明)/;
      const renkVaryantHaritasi = new Map();
      for (const v of varyantlar) {
        if (!v || !v.id || v.available === false) continue;
        const vTitle = String(v.title || '').trim();
        if (!vTitle || /^default\s*title$/i.test(vTitle)) continue;
        const optionText = [v.option1, v.option2, v.option3, vTitle].filter(Boolean).join(' ');
        const renkEslesme = extractColors(optionText);
        const jpEslesme = optionText.match(jpRenkRe);
        if (!renkEslesme.length && !jpEslesme) continue;

        let vf = fiyatSayisi(v.price);
        if (vf == null || vf <= 0) continue;
        if (!kdvDahil) vf = kdvDahilFiyat(vf, oran);

        // Aynı rengin "Refill / Spool / 1kg" alt seçeneklerinde en ucuz stokluyu tut
        const ilkParca = String(v.option1 || vTitle.split('/')[0] || vTitle).trim().toLowerCase();
        const renkAnahtar = (renkEslesme[0] || jpEslesme[1] || '') + '::' + ilkParca.replace(/\s+/g, ' ');
        const onceki = renkVaryantHaritasi.get(renkAnahtar);
        if (!onceki || vf < onceki.fiyat) {
          renkVaryantHaritasi.set(renkAnahtar, {
            vId: v.id,
            vTitle,
            fiyat: vf,
            vGorsel: v.featured_image?.src || gorsel,
          });
        }
      }
      if (renkVaryantHaritasi.size >= 2) {
        let eklenen = 0;
        for (const item of renkVaryantHaritasi.values()) {
          const tamBaslik = `${baslik} — ${item.vTitle}`;
          satirlar.push({
            siteId,
            urunUrl: `${base}/products/${handle}?variant=${item.vId}`,
            baslik: tamBaslik,
            temizBaslik: temizBaslik(tamBaslik),
            marka: temizMarka,
            fiyat: item.fiyat,
            stokta: 1,
            gorselUrl: item.vGorsel,
            paraBirimi: ortakPara,
            kaynakTur: 'shopify',
            guncellemeTs: simdi,
          });
          if (++eklenen >= 28 || satirlar.length >= AZAMI_KAYIT) break;
        }
      }
    }
    if (satirlar.length >= AZAMI_KAYIT) break;
  }
  return satirlar;
}

/** WooCommerce Store API (`/wp-json/wc/store/v1/products`) → katalog satırları. */
export function wooUrunleriCoz(dizi, hedef = {}) {
  const urunler = Array.isArray(dizi) ? dizi : (Array.isArray(dizi?.products) ? dizi.products : []);
  const siteId = hedef.siteId || 'bilinmiyor';
  const simdi = hedef.simdi || Date.now();
  const kdvDahil = hedef.kdvDahil !== false;
  const oran = hedef.kdvOrani || 20;

  const satirlar = [];
  for (const p of urunler) {
    const url = String(p?.permalink || p?.link || '').trim();
    const baslik = String(p?.name || '').trim();
    if (!url || !baslik) continue;

    // Store API fiyatı "minor unit" (kuruş) ve `currency_minor_unit` ile gelir.
    const minor = Number.isFinite(Number(p?.prices?.currency_minor_unit))
      ? Number(p.prices.currency_minor_unit) : 2;
    let fiyat = fiyatSayisi(p?.prices?.price);
    if (fiyat != null) fiyat = fiyat / Math.pow(10, minor);
    if (fiyat != null && !kdvDahil) fiyat = kdvDahilFiyat(fiyat, oran);

    satirlar.push({
      siteId,
      urunUrl: url,
      baslik,
      temizBaslik: temizBaslik(baslik),
      marka: Array.isArray(p?.brands) && p.brands.length ? String(p.brands[0]?.name || p.brands[0]) : null,
      fiyat,
      stokta: typeof p?.is_in_stock === 'boolean' ? (p.is_in_stock ? 1 : 0) : null,
      gorselUrl: p?.images?.[0]?.src || p?.images?.[0]?.thumbnail || null,
      paraBirimi: p?.prices?.currency_code || VARSAYILAN_PARA,
      kaynakTur: 'woo',
      guncellemeTs: simdi,
    });
    if (satirlar.length >= AZAMI_KAYIT) break;
  }
  return satirlar;
}

/** Sitemap/I-RSS XML'inden `<loc>` (ve varsa `<lastmod>`) listesi. */
export function sitemapUrlCoz(xml) {
  const metin = String(xml || '');
  const kayitlar = [];
  const bloklar = metin.match(/<(?:url|sitemap)\b[\s\S]*?<\/(?:url|sitemap)>/gi) || [];
  for (const blok of bloklar) {
    const loc = blok.match(/<loc>\s*([^<]+?)\s*<\/loc>/i)?.[1];
    if (!loc) continue;
    const lastmod = blok.match(/<lastmod>\s*([^<]+?)\s*<\/lastmod>/i)?.[1] || null;
    kayitlar.push({ loc: loc.replace(/&amp;/g, '&').trim(), lastmod });
  }
  // <urlset> düz listelerde blok eşleşmesi tutmazsa düz <loc> taraması.
  if (!kayitlar.length) {
    for (const m of metin.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/gi)) {
      kayitlar.push({ loc: m[1].replace(/&amp;/g, '&').trim(), lastmod: null });
    }
  }
  return {
    indexMi: /<sitemapindex\b/i.test(metin),
    kayitlar,
  };
}

/**
 * Ürün sitemap'i → katalog satırları (FİYATSIZ).
 * Fiyat/stok beslemede yoksa NULL kalır — uydurma yapılmaz.
 */
export function sitemapUrunlerCoz(xml, hedef = {}) {
  const siteId = hedef.siteId || 'bilinmiyor';
  const simdi = hedef.simdi || Date.now();
  const urunDeseni = hedef.urunDeseni || null;
  const { kayitlar } = sitemapUrlCoz(xml);
  const satirlar = [];
  for (const k of kayitlar) {
    const url = k.loc;
    if (!/^https?:\/\//i.test(url)) continue;
    if (urunDeseni && !urunDeseni.test(url)) continue;
    let slug = '';
    try {
      const u = new URL(url);
      slug = decodeURIComponent(u.pathname.split('/').filter(Boolean).pop() || '');
    } catch { continue; }
    if (!slug) continue;
    // Ticimax/T-Soft ürün URL'lerinde son parça "-<id>" ile bitebilir: at.
    const temizSlug = slug.replace(/-\d{2,6}$/, '').replace(/\.html?$/i, '');
    const baslik = baslikFromSlug(temizSlug);
    if (!baslik || baslik.length < 5) continue;
    satirlar.push({
      siteId,
      urunUrl: url.split('?')[0],
      baslik,
      temizBaslik: temizBaslik(baslik),
      marka: null,
      fiyat: null,        // ⚠️ sitemap'te fiyat yok
      stokta: null,       // ⚠️ sitemap'te stok yok
      gorselUrl: null,
      paraBirimi: VARSAYILAN_PARA,
      kaynakTur: 'sitemap',
      guncellemeTs: simdi,
    });
    if (satirlar.length >= AZAMI_KAYIT) break;
  }
  return satirlar;
}

/**
 * Genel XML ürün beslemesi (Google Merchant RSS: `g:price`, `g:availability`).
 * Fiyat/para birimi gerçekten etikette varsa yazılır.
 */
export function xmlUrunleriCoz(xml, hedef = {}) {
  const metin = String(xml || '');
  const siteId = hedef.siteId || 'bilinmiyor';
  const simdi = hedef.simdi || Date.now();
  const kdvDahil = hedef.kdvDahil !== false;
  const oran = hedef.kdvOrani || (hedef.base ? kdvOraniBul(metin) : null) || 20;
  const kayitlar = metin.match(/<item\b[\s\S]*?<\/item>/gi)
    || metin.match(/<entry\b[\s\S]*?<\/entry>/gi)
    || [];
  const al = (blok, etiket) => {
    const m = blok.match(new RegExp('<(?:g:)?' + etiket + '>\\s*([\\s\\S]*?)\\s*</(?:g:)?' + etiket + '>', 'i'));
    return m ? m[1].replace(/<!\[CDATA\[|\]\]>/g, '').trim() : null;
  };

  const satirlar = [];
  for (const blok of kayitlar) {
    const baslik = al(blok, 'title');
    const url = al(blok, 'link') || al(blok, 'id');
    if (!baslik || !url || !/^https?:\/\//i.test(url)) continue;

    const hamFiyat = al(blok, 'price') || al(blok, 'sale_price');
    let fiyat = fiyatSayisi(hamFiyat);
    if (fiyat != null && !kdvDahil) fiyat = kdvDahilFiyat(fiyat, oran);
    const para = (String(hamFiyat || '').match(/\b(TRY|USD|EUR|GBP)\b/i)?.[1]
      || al(blok, 'currency') || VARSAYILAN_PARA).toUpperCase();

    const stok = String(al(blok, 'availability') || '').toLowerCase();
    const stokta = /in[\s_-]?stock|stokta/.test(stok) ? 1
      : (/out[\s_-]?of[\s_-]?stock|tükendi|tukendi/.test(stok) ? 0 : null);

    satirlar.push({
      siteId,
      urunUrl: url,
      baslik,
      temizBaslik: temizBaslik(baslik),
      marka: al(blok, 'brand'),
      fiyat,
      stokta,
      gorselUrl: al(blok, 'image_link') || al(blok, 'image') || null,
      paraBirimi: para,
      kaynakTur: 'xml',
      guncellemeTs: simdi,
    });
    if (satirlar.length >= AZAMI_KAYIT) break;
  }
  return satirlar;
}

/* ================================================================== */
/* SQLite yazma / okuma                                               */
/* ================================================================== */

let yazmaHazir = null;

function yazmaDeyimi(db) {
  if (yazmaHazir) return yazmaHazir;
  // ⚠️ 2026-11-28 KRİTİK DÜZELTME: sitemap beslemeleri fiyat YAYINLAMAZ
  // (fiyat = NULL). Düz `fiyat = excluded.fiyat` upsert'i, fiyat hasadıyla
  // (src/fiyatHasat.js) ürün sayfasından okunmuş GERÇEK fiyatı her senkron
  // turunda siliyordu → SEO sayfaları tekrar "tek teklif"e düşüyordu.
  // Artık: gelen satırda fiyat yoksa ve mevcut kayıt hasattan geldiyse
  // ('sayfa'), mevcut fiyat/stok/çekim zamanı KORUNUR.
  yazmaHazir = db.prepare(`
    INSERT INTO katalog_urunleri
      (siteId, urunUrl, baslik, temizBaslik, marka, fiyat, stokta,
       gorselUrl, paraBirimi, kaynakTur, guncellemeTs)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(siteId, urunUrl) DO UPDATE SET
      baslik = excluded.baslik,
      temizBaslik = excluded.temizBaslik,
      marka = excluded.marka,
      fiyat = CASE
        WHEN excluded.fiyat IS NULL AND katalog_urunleri.kaynakTur = 'sayfa'
          THEN katalog_urunleri.fiyat
        ELSE excluded.fiyat END,
      stokta = CASE
        WHEN excluded.fiyat IS NULL AND katalog_urunleri.kaynakTur = 'sayfa'
          THEN katalog_urunleri.stokta
        ELSE excluded.stokta END,
      gorselUrl = excluded.gorselUrl,
      paraBirimi = excluded.paraBirimi,
      kaynakTur = CASE
        WHEN excluded.fiyat IS NULL AND katalog_urunleri.kaynakTur = 'sayfa'
          THEN 'sayfa'
        ELSE excluded.kaynakTur END,
      guncellemeTs = CASE
        WHEN excluded.fiyat IS NULL AND katalog_urunleri.kaynakTur = 'sayfa'
          THEN katalog_urunleri.guncellemeTs
        ELSE excluded.guncellemeTs END
  `);
  return yazmaHazir;
}

/**
 * Satırları tek işlemde yazar (upsert). Kısmi hata tüm partiyi bozmaz:
 * satır satır denenir, hata sayısı raporlanır.
 *
 * @returns {{yazilan:number, hata:number}}
 */
export function katalogSatirlariYaz(satirlar) {
  const liste = Array.isArray(satirlar) ? satirlar : [];
  if (!liste.length) return { yazilan: 0, hata: 0 };
  const db = dbBaglantisi();
  const stmt = yazmaDeyimi(db);
  let yazilan = 0;
  let hata = 0;
  try {
    db.exec('BEGIN IMMEDIATE');
  } catch {
    // Kilit varsa (başka yazar) işlemsiz devam — yavaş ama güvenli.
  }
  for (const s of liste) {
    try {
      stmt.run(
        s.siteId, s.urunUrl, s.baslik, s.temizBaslik,
        s.marka ?? null, s.fiyat ?? null,
        s.stokta === null || s.stokta === undefined ? null : (s.stokta ? 1 : 0),
        s.gorselUrl ?? null, s.paraBirimi ?? null, s.kaynakTur || 'xml',
        s.guncellemeTs || Date.now(),
      );
      yazilan++;
    } catch {
      hata++;
    }
  }
  try { db.exec('COMMIT'); } catch { /* işlem başlamamış olabilir */ }
  return { yazilan, hata };
}

/** Eski kayıtları siler (varsayılan 21 gün). */
export function katalogEskileriTemizle(gun = ESKIME_GUN) {
  const esik = Date.now() - Math.max(1, Number(gun) || ESKIME_GUN) * 86400000;
  try {
    const r = dbBaglantisi().prepare('DELETE FROM katalog_urunleri WHERE guncellemeTs < ?').run(esik);
    return Number(r?.changes || 0);
  } catch {
    return 0;
  }
}

const ARAMA_STOPWORD = new Set([
  've', 'ile', 'icin', 'için', 'bir', 'the', 'and', 'for', 'adet', 'set',
  'yeni', 'orijinal', 'original', 'fiyat', 'ucuz', 'en', 'cok', 'çok',
  // EN / FR / JA bağlaç ve edatları
  'of', 'in', 'with', 'to', 'by', 'from', 'on', 'at', 'under', 'below', 'less', 'than', 'max', 'up',
  'de', 'du', 'des', 'la', 'le', 'les', 'au', 'aux', 'pour', 'avec', 'dans', 'par', 'sous', 'moins',
  '以下', '以内', '未満', 'まで', '用',
]);

/**
 * TR ↔ EN ↔ FR ↔ JA 3D baskı eş anlamlı kelime grupları.
 * Not: Fransızca aksanlı biçimler (`résine`, `écran`, `séchoir`) de gruba eklenir;
 * böylece eski SQLite satırlarında aksanlı kalan `temizBaslik` kayıtları da SQL'de yakalanır.
 */
const ESANLAM_GRUPLARI = [
  ['siyah', 'black', 'noir', 'noire', 'nero', 'nera', 'anthracite', 'antrasit', 'charcoal', 'черный', 'черная', 'черное', 'chernyy', 'chernaya', 'ブラック', '黒', '黒色', '黑色', '黑'],
  ['beyaz', 'white', 'blanc', 'blanche', 'bianco', 'bianca', 'ivory', 'bone', 'kemik', 'fildisi', 'белый', 'белая', 'белое', 'belyy', 'belaya', 'ホワイト', '白', '白色'],
  ['gri', 'gray', 'grey', 'gris', 'grise', 'grigio', 'grigia', 'graphite', 'grafit', 'slate', 'серый', 'серая', 'серое', 'seryy', 'seraya', 'グレー', 'グレイ', '灰色'],
  ['kirmizi', 'red', 'rouge', 'rosso', 'rossa', 'burgundy', 'bordo', 'crimson', 'maroon', 'ruby', 'vermilion', 'wine', 'visne', 'красный', 'красная', 'красное', 'krasnyy', 'krasnaya', 'レッド', '赤', '赤色', '红色', '红'],
  ['mavi', 'blue', 'bleu', 'bleue', 'blu', 'azzurro', 'navy', 'lacivert', 'turquoise', 'turkuaz', 'cyan', 'teal', 'aqua', 'cobalt', 'синий', 'синяя', 'синее', 'голубой', 'siniy', 'sinyaya', 'goluboy', 'ブルー', '青', '青色', '蓝色', '蓝'],
  ['yesil', 'green', 'vert', 'verte', 'verde', 'olive', 'mint', 'lime', 'emerald', 'sage', 'moss', 'matcha', 'jade', 'khaki', 'pistachio', 'zeytin', 'nane', 'zumrut', 'haki', 'fistik', 'nefti', 'filiz', 'зеленый', 'зеленая', 'зеленое', 'zelenyy', 'zelenaya', 'グリーン', '緑', '緑色', '绿色', '绿'],
  ['sari', 'yellow', 'jaune', 'giallo', 'gialla', 'mustard', 'hardal', 'amber', 'lemon', 'желтый', 'желтая', 'желтое', 'zheltyy', 'zheltaya', 'イエロー', '黄', '黄色'],
  ['turuncu', 'orange', 'arancione', 'coral', 'mercan', 'peach', 'seftali', 'salmon', 'somon', 'apricot', 'kayisi', 'оранжевый', 'оранжевая', 'oranzhevyy', 'オレンジ', '橙色'],
  ['mor', 'purple', 'violet', 'violette', 'viola', 'lavender', 'lavanta', 'lilac', 'lila', 'plum', 'grape', 'eflatun', 'фиолетовый', 'фиолетовая', 'сиреневый', 'fioletovyy', 'パープル', '紫', '紫色'],
  ['pembe', 'pink', 'rose', 'rosa', 'fuchsia', 'fusya', 'magenta', 'розовый', 'розовая', 'rozovyy', 'ピンク', '粉色'],
  ['kahverengi', 'brown', 'marron', 'brun', 'marrone', 'chocolate', 'cocoa', 'coffee', 'mocha', 'walnut', 'ceviz', 'chestnut', 'caramel', 'bronze', 'bronz', 'copper', 'bakir', 'beige', 'bej', 'cream', 'krem', 'sand', 'коричневый', 'коричневая', 'korichnevyy', 'ブラウン', '茶色', '棕色'],
  ['altin', 'gold', 'dore', 'doré', 'oro', 'золотой', 'золотая', 'zolotoy', 'ゴールド', '金色'],
  ['gumus', 'silver', 'argent', 'argento', 'серебристый', 'серебряный', 'serebristyy', 'シルバー', '银色'],
  ['seffaf', 'transparent', 'translucent', 'translucide', 'trasparente', 'clear', 'natural', 'naturel', 'прозрачный', 'прозрачная', 'prozrachnyy', 'натуральный', 'naturalnyy', 'クリア', '透明'],
  ['filament', 'filamento', 'филамент', 'пластик', 'plastik', 'нить', 'нити', 'フィラメント', 'bobine', '耗材', '线材'],
  ['recine', 'resin', 'resine', 'résine', 'resina', 'смола', 'фотополимерная', 'фотополимер', 'smola', 'レジン', '树脂', '樹脂', '光敏树脂', '光固化'],
  ['yazici', 'printer', 'imprimante', 'stampante', 'принтер', '3d-принтер', 'プリンター', 'プリンタ', '打印机', '列印機'],
  ['combo', 'kit', 'bundle', '套装'],
  ['mat', 'matte', 'opaco', 'матовый', 'матовая', 'マット'],
  ['ipek', 'silk', 'soie', 'seta', 'шелковый', 'шелк', 'シルク'],
  ['karbon', 'carbon', 'carbone', 'carbonio', 'карбон', 'углеволокно', 'カーボン'],
  ['kurutucu', 'dryer', 'kurutma', 'sechoir', 'séchoir', 'essiccatore', 'сушилка', 'сушка', '乾燥機'],
  ['nozul', 'nozzle', 'buse', 'ugello', 'сопло', 'нозл', 'ノズル'],
  ['tabla', 'plate', 'bed', 'plateau', 'piatto', 'платформа', 'стол', 'ビルドプレート'],
  ['tarayici', 'scanner', 'сканер', 'スキャナー'],
  ['esnek', 'flexible', 'souple', 'flessibile', 'гибкий', 'эластичный', 'フレキシブル'],
  ['hizli', 'speed', 'rapid', 'fast', 'rapide', 'rapido', 'быстрый', 'высокоскоростной', '高速'],
  ['ahsap', 'wood', 'bois', 'legno', 'дерево', 'древесный', 'ウッド'],
  ['mermer', 'marble', 'marbre', 'marmo', 'мрамор', 'мраморный', 'マーブル'],
  ['simli', 'glitter', 'sparkle', 'paillete', 'pailleté', 'блестки', 'глиттер', 'グリッター'],
  ['yikanabilir', 'lavable', 'washable', 'lavabile', 'водосмываемая', '水洗い'],
  ['ekran', 'screen', 'ecran', 'écran', 'schermo', 'экран', 'ディスプレイ'],
  ['1kg', '1 kg', '1кг', '1 кг', '1000g', '1000gr', '1000 g', '1000г', '1公斤'],
  ['500g', '500gr', '500 g', '500г', '0.5kg', '0.5 kg'],
  ['250g', '250gr', '250 g', '250г'],
  // Japonca katakana marka ↔ Latin marka
  ['bambu', 'バンブー'],
  ['elegoo', 'エレグー'],
  ['creality', 'クリアリティ'],
  ['anycubic', 'エニーキュービック'],
  ['polymaker', 'ポリメーカー'],
  ['flashforge', 'フラッシュフォージ'],
];

const ESANLAM_HARITASI = new Map();
for (const grup of ESANLAM_GRUPLARI) {
  for (const k of grup) {
    const anahtar = temizBaslik(k) || k;
    const mevcut = ESANLAM_HARITASI.get(anahtar) || new Set([anahtar]);
    for (const d of grup) mevcut.add(d);
    ESANLAM_HARITASI.set(anahtar, mevcut);
  }
}

/** Tek bir normalize kelime için eş anlamlı listesini (kendisi ilk sırada) döner. */
export function kelimeEsAnlamlari(kelime) {
  const k = temizBaslik(kelime);
  if (!k) return [];
  const kume = ESANLAM_HARITASI.get(k);
  if (!kume) return [k];
  return [k, ...[...kume].filter(x => x !== k)];
}

/** Sorguyu anlamlı kelimelere ayırır (TR/EN/FR/JA sadeleştirilmiş). */
export function sorguKelimeleri(sorgu) {
  return temizBaslik(sorgu)
    .split(' ')
    .filter(w => (w.length >= 2 || /^[\p{Script=Han}]$/u.test(w)) && !ARAMA_STOPWORD.has(w))
    // Saf sayılar bütçe ya da adet olabilir ("1200", "3") → ürün kelimesi değil.
    // Ölçüler ("1.75", "1kg") korunur: bunlar ürün kimliğinin parçasıdır.
    .filter(w => !/^\d+$/.test(w))
    .filter((w, i, a) => a.indexOf(w) === i);
}

/**
 * Katalog indeksinde arama — AĞ İSTEĞİ YOK.
 *
 * @param {string} sorgu
 * @param {{ttlMs?:number, limit?:number, siteId?:string, tumKayitlar?:boolean, sadecePazar?:boolean}} [opts]
 *   `ttlMs: 0` → tazelik filtresi kapalı (teşhis/panel için tüm kayıtlar).
 * @returns {Array<object>} en iyi eşleşmeler (fiyatı olanlar önce)
 */
export function katalogUrunleriAra(sorgu, opts = {}) {
  const kelimeler = sorguKelimeleri(sorgu);
  if (!kelimeler.length) return [];
  const limit = Math.max(1, Math.min(800, Number(opts.limit) || 12));
  const ttl = Number.isFinite(opts.ttlMs) ? opts.ttlMs : KATALOG_TTL_MS;
  const esik = ttl > 0 ? Date.now() - ttl : 0;

  try {
    const db = dbBaglantisi();
    const etkinMarket = opts.market ? normalizeMarket(opts.market) : null;
    // FR ve EU aynı EUR pazarını paylaşır: sadecePazar:true verilmedikçe 38+ EUR mağazası birlikte taranır.
    const pazarFiltresi = (!opts.siteId && etkinMarket)
      ? (opts.sadecePazar === true ? marketSiteIds(etkinMarket) : taramaMarketSiteIds(etkinMarket))
      : null;
    const beklenenPara = (!opts.siteId && etkinMarket) ? PAZARLAR[etkinMarket]?.currency : null;
    const kelimeGruplari = kelimeler.map(w => ({
      asil: w,
      varyantlar: opts.esAnlam === false ? [w] : kelimeEsAnlamlari(w),
    }));
    const kosullar = [];
    const parametreler = [];
    // Başlıkta marka geçmese bile (örn. shop.polymaker.com → baslik:"PolyLite PETG", marka:"Polymaker")
    // marka sütunu aramaya dahil edilir. Ayrıca başlıkta renk yazmayan filamentler için çözülen
    // görsel renk önbelleği (`gorsel_renk_onbellek`) de aranır.
    const tamAramaAlani = "(k.temizBaslik || ' ' || lower(COALESCE(k.marka, '')) || CASE WHEN COALESCE(gr.guven, 0) >= 0.50 THEN (' ' || lower(COALESCE(gr.renkAilesi, '') || ' ' || REPLACE(COALESCE(gr.tonKod, ''), '_', ' '))) ELSE '' END)";
    for (const { varyantlar } of kelimeGruplari) {
      if (opts.kelimeSiniri === true) {
        // Tam kelime / varyant sınırı: "pla" araması "build plate", "replacement", "labs" ile dolmasın.
        // CJK / aksanlı (non-ASCII) terimlerde mevcut DB satırlarında boşluksuz yazım ("3dプリンター")
        // bulunabileceği için SQL ön-elemesinde `%v%` kullanılır; kesin doğrulama JS katmanında yapılır.
        const altKosullar = [];
        for (const v of varyantlar) {
          if (/[^\x00-\x7F]/.test(v)) {
            altKosullar.push(`${tamAramaAlani} LIKE ?`);
            parametreler.push(`%${v}%`);
          } else {
            altKosullar.push(`(
              (' ' || ${tamAramaAlani} || ' ') LIKE ?
              OR (' ' || ${tamAramaAlani} || ' ') LIKE ?
              OR (' ' || ${tamAramaAlani} || ' ') LIKE ?
              OR (' ' || ${tamAramaAlani} || ' ') LIKE ?
            )`);
            parametreler.push(`% ${v} %`, `% ${v}+%`, `% ${v}-%`, `% ${v}/%`);
          }
        }
        kosullar.push(`(${altKosullar.join(' OR ')})`);
      } else if (varyantlar.length === 1) {
        kosullar.push(`${tamAramaAlani} LIKE ?`);
        parametreler.push('%' + varyantlar[0] + '%');
      } else {
        kosullar.push(`(${varyantlar.map(() => `${tamAramaAlani} LIKE ?`).join(' OR ')})`);
        for (const v of varyantlar) parametreler.push('%' + v + '%');
      }
    }
    let sql = `SELECT k.siteId, k.urunUrl, k.baslik, k.temizBaslik, k.marka, k.fiyat, k.stokta,
                      k.gorselUrl, k.paraBirimi, k.kaynakTur, k.guncellemeTs,
                      gr.renkAilesi AS gorselRenkAilesi, gr.tonKod AS gorselTonKod, gr.guven AS gorselGuven
               FROM katalog_urunleri k
               LEFT JOIN gorsel_renk_onbellek gr ON gr.gorselUrl = k.gorselUrl
               WHERE k.guncellemeTs >= ?`;
    const args = [esik];
    if (opts.siteId) {
      sql += ' AND k.siteId = ?';
      args.push(String(opts.siteId));
    } else if (pazarFiltresi && pazarFiltresi.size > 0) {
      const siteListesi = [...pazarFiltresi];
      const ph = siteListesi.map(() => '?').join(',');
      if (etkinMarket === 'tr') {
        sql += ` AND (k.siteId IN (${ph}) OR k.paraBirimi = 'TRY')`;
      } else {
        sql += ` AND k.siteId IN (${ph})`;
      }
      args.push(...siteListesi);
    } else if (pazarFiltresi && pazarFiltresi.size === 0 && etkinMarket !== 'tr') {
      return [];
    }
    const kabulParalari = !opts.siteId && etkinMarket === 'cn'
      ? ['CNY', 'USD', 'TWD']
      : (beklenenPara ? [beklenenPara] : []);
    const kabulParaKumesi = kabulParalari.length ? new Set(kabulParalari) : null;
    if (kabulParalari.length) {
      sql += ` AND (k.paraBirimi IS NULL OR k.paraBirimi IN (${kabulParalari.map(() => '?').join(',')}))`;
      args.push(...kabulParalari);
    }
    if (opts.stokta === true) {
      sql += ' AND (k.stokta IS NULL OR k.stokta != 0)';
    }
    sql += ' AND ' + kosullar.join(' AND ');
    args.push(...parametreler);
    const perSiteLimit = Number(opts.perSiteLimit) > 0 ? Math.min(25, Math.floor(Number(opts.perSiteLimit))) : 0;
    const sqlLimit = Math.max(400, Math.min(5000, limit * (opts.kelimeSiniri ? 25 : 15)));
    let satirlar;
    if (perSiteLimit > 0) {
      const wrappedSql = `SELECT siteId, urunUrl, baslik, temizBaslik, marka, fiyat, stokta,
                                 gorselUrl, paraBirimi, kaynakTur, guncellemeTs,
                                 gorselRenkAilesi, gorselTonKod, gorselGuven
                          FROM (
                            SELECT siteId, urunUrl, baslik, temizBaslik, marka, fiyat, stokta,
                                   gorselUrl, paraBirimi, kaynakTur, guncellemeTs,
                                   gorselRenkAilesi, gorselTonKod, gorselGuven,
                                   ROW_NUMBER() OVER (
                                     PARTITION BY siteId
                                     ORDER BY CASE WHEN stokta = 1 THEN 0 WHEN stokta IS NULL THEN 1 ELSE 2 END,
                                              (fiyat IS NOT NULL AND fiyat > 0) DESC,
                                              COALESCE(fiyat, 999999999) ASC,
                                              guncellemeTs DESC
                                   ) AS rn
                            FROM (${sql})
                          )
                          WHERE rn <= ?
                          LIMIT ?`;
      satirlar = db.prepare(wrappedSql).all(...args, perSiteLimit, sqlLimit);
    } else {
      sql += ` ORDER BY CASE WHEN k.stokta = 1 THEN 0 WHEN k.stokta IS NULL THEN 1 ELSE 2 END,
                        (k.fiyat IS NOT NULL AND k.fiyat > 0) DESC,
                        k.guncellemeTs DESC
               LIMIT ?`;
      args.push(sqlLimit);
      satirlar = db.prepare(sql).all(...args);
    }
    const pazarSatirlari = pazarFiltresi
      ? satirlar.filter(s => (pazarFiltresi.has(s.siteId) || (!adapterById(s.siteId) && etkinMarket === 'tr'))
        && (!kabulParaKumesi || !s.paraBirimi || kabulParaKumesi.has(s.paraBirimi)))
      : satirlar;
    const simdi = Date.now();
    const puanli = pazarSatirlari.map((s) => {
      // Ham başlığı canlı temizBaslik()'ten de geçir: eski DB satırlarındaki aksan/CJK yapışmaları anında çözülsün.
      const gorselRenk = (Number(s.gorselGuven) >= 0.50 && s.gorselRenkAilesi) ? s.gorselRenkAilesi : null;
      const gorselMetin = gorselRenk
        ? ` ${temizBaslik(gorselRenk)} ${temizBaslik(String(s.gorselTonKod || '').replace(/_/g, ' '))}`
        : '';
      const ad = `${temizBaslik(s.baslik || '')} ${temizBaslik(s.marka || '')} ${String(s.temizBaslik || '')}${gorselMetin}`.trim();
      let eslesen = 0;
      let tamEslesen = 0;
      for (const { asil, varyantlar } of kelimeGruplari) {
        if (ad.includes(asil)) {
          eslesen++;
          tamEslesen++;
        } else if (varyantlar.some(v => ad.includes(temizBaslik(v) || v))) {
          eslesen++;
        }
      }
      const kapsam = eslesen / kelimeGruplari.length;
      const tamBonus = (tamEslesen / kelimeGruplari.length) * 0.04;
      // Fiyatı olan kayıt daha değerli (doğrudan kıyas üretir).
      const fiyatPuani = s.fiyat != null ? 0.25 : 0;
      return {
        ...s,
        gorselRenk,
        skor: kapsam + tamBonus + fiyatPuani,
        kapsam,
        yasMs: simdi - Number(s.guncellemeTs || 0),
      };
    }).filter(s => s.kapsam >= 0.99); // tüm anlamlı kelimeler (veya eş anlamlıları) geçmeli

    puanli.sort((a, b) => (b.skor - a.skor)
      || ((a.fiyat == null ? 1 : 0) - (b.fiyat == null ? 1 : 0))
      || ((a.fiyat || Infinity) - (b.fiyat || Infinity)));
    return puanli.slice(0, limit);
  } catch {
    return [];
  }
}

const AKILLI_GENEL_KELIMELER = new Set([
  '3d', 'filament', 'printer', 'imprimante', 'yazici', '1kg', '1.75', '1.75mm',
  '2.85mm', 'spool', 'bobine', 'pack', 'kit', 'pro', 'plus', 'series',
  'フィラメント', 'プリンター', 'プリンタ',
]);

/**
 * 🎯 Ağırlıklı Akıllı Katalog Arama (BM25 / IDF benzeri token ağırlıklandırma) — 2026-12-11
 *
 * Tekil SKU araması 0 sonuç verdiğinde (ör. "Bambu Lab P1S AMS Combo",
 * "Polymaker PolyLite PLA Pro", "Creality K1 Max EU", "Elegoo Saturn 4 Ultra 16K"),
 * katı AND araması yerine ayırt edici model/marka tokenlarına yüksek ağırlık
 * vererek pazardaki en alakalı stoklu ürünleri bulur.
 */
export function katalogAkilliArama(sorgu, opts = {}) {
  const kelimeler = sorguKelimeleri(sorgu);
  if (!kelimeler.length) return [];
  const etkinMarket = normalizeMarket(opts.market || 'us');
  const limit = Math.max(1, Math.min(200, Number(opts.limit) || 40));
  const ttl = Number.isFinite(opts.ttlMs) ? opts.ttlMs : (14 * 86400000);
  const esik = ttl > 0 ? Date.now() - ttl : 0;

  try {
    const db = dbBaglantisi();
    const pazarFiltresi = opts.sadecePazar === true
      ? marketSiteIds(etkinMarket)
      : taramaMarketSiteIds(etkinMarket);
    if (!pazarFiltresi.size) return [];
    const beklenenPara = PAZARLAR[etkinMarket]?.currency || null;

    // Her token için özgüllük ağırlığı (model kodları ve özel marka/seri adları daha ağır)
    const gruplar = kelimeler.map((w) => {
      const varyantlar = kelimeEsAnlamlari(w);
      let agirlik = 1.6;
      if (AKILLI_GENEL_KELIMELER.has(w)) agirlik = 0.7;
      else if (/[a-z]\d|\d[a-z]/i.test(w)) agirlik = 2.8; // p1s, k1c, a1, k2, mk4s, 16k, 95a
      else if (w.length >= 6) agirlik = 2.2;
      else if (w.length >= 4) agirlik = 1.8;
      return { asil: w, varyantlar, agirlik };
    });
    const toplamAgirlik = gruplar.reduce((t, g) => t + g.agirlik, 0) || 1;
    const cekirdekGruplar = [...gruplar].sort((a, b) => b.agirlik - a.agirlik).slice(0, 4);

    // SQL ön-elemesi: en ayırt edici 4 token (ve eş anlamlıları) + görsel renk önbelleği
    const tamAramaAlani = "(k.temizBaslik || ' ' || lower(COALESCE(k.marka, '')) || CASE WHEN COALESCE(gr.guven, 0) >= 0.50 THEN (' ' || lower(COALESCE(gr.renkAilesi, '') || ' ' || REPLACE(COALESCE(gr.tonKod, ''), '_', ' '))) ELSE '' END)";
    const orKosullar = [];
    const orParams = [];
    for (const g of cekirdekGruplar) {
      for (const v of g.varyantlar.slice(0, 4)) {
        orKosullar.push(`${tamAramaAlani} LIKE ?`);
        orParams.push(`%${v}%`);
      }
    }
    if (!orKosullar.length) return [];

    const siteListesi = [...pazarFiltresi];
    const ph = siteListesi.map(() => '?').join(',');
    let sql = `
      SELECT k.siteId, k.urunUrl, k.baslik, k.temizBaslik, k.marka, k.fiyat, k.stokta,
             k.gorselUrl, k.paraBirimi, k.kaynakTur, k.guncellemeTs,
             gr.renkAilesi AS gorselRenkAilesi, gr.tonKod AS gorselTonKod, gr.guven AS gorselGuven
      FROM katalog_urunleri k
      LEFT JOIN gorsel_renk_onbellek gr ON gr.gorselUrl = k.gorselUrl
      WHERE k.guncellemeTs >= ?
        AND k.siteId IN (${ph})
        AND k.fiyat IS NOT NULL AND k.fiyat > 0
    `;
    const args = [esik, ...siteListesi];
    const kabulParalari = !opts.siteId && etkinMarket === 'cn'
      ? ['CNY', 'USD', 'TWD']
      : (beklenenPara ? [beklenenPara] : []);
    const kabulParaKumesi = kabulParalari.length ? new Set(kabulParalari) : null;
    if (kabulParalari.length) {
      sql += ` AND (k.paraBirimi IS NULL OR k.paraBirimi IN (${kabulParalari.map(() => '?').join(',')}))`;
      args.push(...kabulParalari);
    }
    if (opts.stokta !== false) {
      sql += ' AND (k.stokta IS NULL OR k.stokta != 0)';
    }
    sql += ` AND (${orKosullar.join(' OR ')}) ORDER BY CASE WHEN k.stokta = 1 THEN 0 ELSE 1 END, k.fiyat ASC LIMIT 1800`;
    args.push(...orParams);

    const satirlar = db.prepare(sql).all(...args);
    if (!satirlar.length) return [];

    const tamSorguTemiz = temizBaslik(sorgu);
    const minKapsam = Number.isFinite(opts.minKapsam) ? opts.minKapsam : (gruplar.length <= 2 ? 0.65 : 0.55);
    const simdi = Date.now();
    const puanli = [];

    for (const s of satirlar) {
      const gorselRenk = (Number(s.gorselGuven) >= 0.50 && s.gorselRenkAilesi) ? s.gorselRenkAilesi : null;
      const gorselMetin = gorselRenk
        ? ` ${temizBaslik(gorselRenk)} ${temizBaslik(String(s.gorselTonKod || '').replace(/_/g, ' '))}`
        : '';
      const normAd = `${temizBaslik(s.baslik || '')} ${temizBaslik(s.marka || '')}${gorselMetin}`.trim();
      const tokenSet = new Set(normAd.split(' ').filter(Boolean));
      let kazanilanAgirlik = 0;
      let tamTokenSayisi = 0;
      let ozelEslesen = 0;

      for (const g of gruplar) {
        if (tokenSet.has(g.asil)) {
          kazanilanAgirlik += g.agirlik;
          tamTokenSayisi++;
          if (g.agirlik >= 1.8) ozelEslesen++;
        } else if (g.varyantlar.some(v => {
          const tv = temizBaslik(v) || v;
          return tokenSet.has(tv) || (tv.length >= 3 && normAd.includes(tv));
        })) {
          kazanilanAgirlik += g.agirlik * 0.92;
          if (g.agirlik >= 1.8) ozelEslesen++;
        } else if (g.asil.length >= 4 && [...tokenSet].some(t => t.startsWith(g.asil))) {
          kazanilanAgirlik += g.agirlik * 0.72;
          if (g.agirlik >= 1.8) ozelEslesen++;
        }
      }

      const agirlikliKapsam = kazanilanAgirlik / toplamAgirlik;
      if (agirlikliKapsam < minKapsam) continue;
      // Ayırt edici (yüksek ağırlıklı) tokenlar varsa en az biri eşleşmeli (gürültüyü önler)
      const ozelVar = gruplar.some(g => g.agirlik >= 1.8);
      if (ozelVar && ozelEslesen === 0) continue;

      const ifadeBonusu = tamSorguTemiz.length >= 4 && normAd.includes(tamSorguTemiz) ? 0.25 : 0;
      const tamOranBonusu = (tamTokenSayisi / gruplar.length) * 0.15;
      const stokBonusu = s.stokta === 1 ? 0.06 : 0;
      const alakaSkoru = agirlikliKapsam + ifadeBonusu + tamOranBonusu + stokBonusu;

      puanli.push({
        ...s,
        skor: alakaSkoru,
        kapsam: agirlikliKapsam,
        yasMs: simdi - Number(s.guncellemeTs || 0),
      });
    }

    puanli.sort((a, b) =>
      (b.skor - a.skor)
      || ((a.stokta === 0 ? 1 : 0) - (b.stokta === 0 ? 1 : 0))
      || ((a.fiyat || Infinity) - (b.fiyat || Infinity))
    );
    return puanli.slice(0, limit);
  } catch {
    return [];
  }
}

/**
 * Belirli bir mağazada kaynak ürünle eşleşen taze katalog kaydı.
 * Pipeline'da "mağazayı hiç aramadan" kısayol üretmek için kullanılır.
 *
 * Eşleşme kanıtı: temiz başlık kelime kapsamı ≥ 0.75 VE başlık benzerliği
 * ≥ 0.55. Fiyat/stok beslemeden geldiği gibi döner (NULL olabilir).
 */
export function katalogSiteAdayi(siteId, kaynak, opts = {}) {
  const baslik = typeof kaynak === 'string' ? kaynak : kaynak?.title;
  if (!siteId || !baslik) return null;
  const adapter = adapterById(siteId);
  const siteAdiKelimeleri = new Set(temizBaslik(adapter?.name || '').split(' '));
  const kelimeler = sorguKelimeleri(baslik).filter((w) => {
    // Mağaza adı başlığa önek olarak eklenmiş olabilir ("Filamenthane Snapmaker
    // U1 3D Yazıcı"). Bu kelimeler eşleşme kanıtı SAYILMAZ; kısa/ürün terimleri
    // ("3d", "pla") asla atılmaz.
    if (w.length >= 5 && siteAdiKelimeleri.has(w)) return false;
    return true;
  });
  if (!kelimeler.length) return null;
  const ttl = Number.isFinite(opts.ttlMs) ? opts.ttlMs : KATALOG_TTL_MS;
  if (!(ttl > 0)) return null;
  const esik = Date.now() - ttl;

  try {
    const db = dbBaglantisi();
    // SQL ön elemesi: en uzun 3 kelimeden HERHANGİ BİRİ (OR).
    // Neden AND değil: başlıkta katalogda olmayan bir kelime (mağaza öneki,
    // varyant adı) olabilir. Tam kelime kapsamı aşağıda JS'te uygulanır.
    const anahtar = [...kelimeler].sort((a, b) => b.length - a.length).slice(0, 3);
    const kosullar = anahtar.map(() => 'temizBaslik LIKE ?');
    const satirlar = db.prepare(`
      SELECT siteId, urunUrl, baslik, temizBaslik, marka, fiyat, stokta,
             gorselUrl, paraBirimi, kaynakTur, guncellemeTs
      FROM katalog_urunleri
      WHERE siteId = ? AND guncellemeTs >= ? AND (${kosullar.join(' OR ')})
      ORDER BY guncellemeTs DESC
      LIMIT 200
    `).all(siteId, esik, ...anahtar.map(w => '%' + w + '%'));

    const simdi = Date.now();
    let enIyi = null;
    for (const s of satirlar) {
      const ad = String(s.temizBaslik || '');
      let eslesen = 0;
      for (const w of kelimeler) if (ad.includes(w)) eslesen++;
      const kapsam = eslesen / kelimeler.length;
      // Varyant başlıkları: kaynak "Snapmaker U1 3D Yazıcı - 4 Kafa", katalog
      // "Snapmaker U1 3D Yazıcı". Saf benzerlik cezalandırıyordu; katalog adı
      // kaynak adının içinde geçiyorsa (≥8 karakter) güçlü kanıt sayılır.
      // Nihai varyant doğrulaması yine `matchProducts` ile yapılır.
      const kaynakTemiz = temizBaslik(baslik);
      const kapsama = ad.length >= 8 && kaynakTemiz.includes(ad) ? 0.9 : 0;
      const benzerlik = Math.max(titleSimilarity(baslik, s.baslik), kapsama);
      if (kapsam < 0.75 || benzerlik < 0.55) continue;
      const puan = kapsam + benzerlik;
      if (!enIyi || puan > enIyi.puan) {
        enIyi = { ...s, kapsam, benzerlik, puan, yasMs: simdi - Number(s.guncellemeTs || 0) };
      }
    }
    return enIyi;
  } catch {
    return null;
  }
}

// ⚠️ Not: fonksiyon adı ASCII tutulur; Türkçe tanımlayıcı bazı araç
// zincirlerinde/transpiler'larda sorun çıkarır.

/* ================================================================== */
/* Besleme çekme                                                      */
/* ================================================================== */

/**
 * Kotasız besleme çekimi.
 *
 * ⚠️ 2026-11-17 düzeltmesi: `AbortSignal.timeout()` GÖVDE okunurken de iptal
 * ediyordu. Büyük sitemap'lerde (robotistan ürün sitemap'i ~10 MB) başlıklar
 * geldikten sonra gövde okuması yarıda kesiliyor ve
 * "Error reading response stream: TimedOut" alınıyordu. Artık iptal sinyali
 * YOK; yalnızca istek düzeyinde cömert bir `timeout` veriliyor.
 */
async function beslemeCek(url, { timeoutMs = 60000, tarayiciYedek = false, siteId = null } = {}) {
  const t0 = Date.now();
  const { response, katman, ms } = await httpIste(url, {
    redirect: 'follow',
    headers: {
      'Accept': 'application/json, application/xml, text/xml;q=0.9, */*;q=0.8',
      'Accept-Language': 'tr-TR,tr;q=0.9,en;q=0.8',
    },
    timeout: timeoutMs,
  });
  if ((response.status === 403 || response.status === 429) && tarayiciYedek) {
    try {
      const rTarayici = await fetchPage(url, { site: siteId || 'katalog', purpose: 'katalog', fresh: true });
      const govdeT = String(rTarayici?.body || '');
      if (govdeT.length > 2 && !/human-signals-library|__cf_chl/i.test(govdeT)) {
        return {
          durum: 200,
          govde: govdeT,
          katman: 'tarayici',
          ms: Date.now() - t0,
          boyut: govdeT.length,
          toplamMs: Date.now() - t0,
        };
      }
    } catch {}
  }
  const boyut = Number(response.headers.get('content-length') || 0);
  if (boyut > AZAMI_BAYT) {
    throw new Error(`yanıt çok büyük (${Math.round(boyut / 1048576)} MB > ${Math.round(AZAMI_BAYT / 1048576)} MB)`);
  }
  const govde = await response.text();
  if (govde.length > AZAMI_BAYT) {
    throw new Error(`yanıt çok büyük (${Math.round(govde.length / 1048576)} MB)`);
  }
  return { durum: response.status, govde, katman, ms, boyut: govde.length, toplamMs: Date.now() - t0 };
}

/** JSON yanıtı güvenle ayrıştırır (`<pre>` Chromium sarmalaması dahil). */
function jsonCoz(govde, baglam) {
  return guvenliJsonAyristir(govde, baglam);
}

/**
 * Bir hedefi senkronize eder; yazılan satır sayısını ve hataları döndürür.
 */
async function hedefSenkronize(hedef, { onProgress = null } = {}) {
  const adapter = adapterById(hedef.siteId);
  const rapor = {
    siteId: hedef.siteId,
    siteName: adapter?.name || hedef.siteId,
    tur: hedef.tur,
    sayfa: 0,
    cekilen: 0,
    yazilan: 0,
    hata: null,
    sureMs: 0,
    istekMs: [],
    katman: null,
  };
  const t0 = Date.now();
  const satirlar = [];
  const simdi = Date.now();

  try {
    if (hedef.tur === 'shopify') {
      for (let sayfa = 1; sayfa <= AZAMI_SAYFA; sayfa++) {
        const url = `${hedef.base}/products.json?limit=${SAYFA_BOYU}&page=${sayfa}`;
        const r = await beslemeCek(url, { tarayiciYedek: true, siteId: hedef.siteId });
        if (r.durum !== 200) throw new Error(`Shopify HTTP ${r.durum}`);
        const json = jsonCoz(r.govde, 'Shopify products.json');
        const urunler = Array.isArray(json?.products) ? json.products : [];
        rapor.sayfa++;
        rapor.istekMs.push(r.ms);
        rapor.katman = r.katman;
        if (!urunler.length) break;
        const parti = shopifyUrunleriCoz({ products: urunler }, {
          siteId: hedef.siteId, base: hedef.base, simdi,
          kdvDahil: hedef.kdvDahil !== false, kdvOrani: hedef.kdvOrani,
          paraBirimi: hedef.paraBirimi,
        });
        satirlar.push(...parti);
        rapor.cekilen += urunler.length;
        if (urunler.length < SAYFA_BOYU) break;
        if (satirlar.length >= AZAMI_KAYIT) break;
        await uyu(HOST_ARASI_MS);
      }
    } else if (hedef.tur === 'woo') {
      for (let sayfa = 1; sayfa <= AZAMI_SAYFA; sayfa++) {
        const url = `${hedef.base}/wp-json/wc/store/v1/products?per_page=100&page=${sayfa}`;
        const r = await beslemeCek(url);
        if (r.durum !== 200) throw new Error(`WooCommerce HTTP ${r.durum}`);
        const dizi = jsonCoz(r.govde, 'WooCommerce Store API');
        rapor.sayfa++;
        rapor.istekMs.push(r.ms);
        rapor.katman = r.katman;
        if (!Array.isArray(dizi) || !dizi.length) break;
        const parti = wooUrunleriCoz(dizi, {
          siteId: hedef.siteId, simdi,
          kdvDahil: hedef.kdvDahil !== false, kdvOrani: hedef.kdvOrani,
        });
        satirlar.push(...parti);
        rapor.cekilen += dizi.length;
        if (dizi.length < 100) break;
        if (satirlar.length >= AZAMI_KAYIT) break;
        await uyu(HOST_ARASI_MS);
      }
    } else if (hedef.tur === 'sitemap') {
      const sitemapYolu = hedef.sitemapYolu || '/sitemap.xml';
      const kok = await beslemeCek(hedef.base + sitemapYolu);
      if (kok.durum !== 200) throw new Error(`Sitemap HTTP ${kok.durum}`);
      rapor.sayfa++;
      rapor.istekMs.push(kok.ms);
      rapor.katman = kok.katman;
      const cozum = sitemapUrlCoz(kok.govde);

      let urunSitemaplari = [];
      if (cozum.indexMi) {
        const desen = hedef.cocukDeseni || /product|urun/i;
        urunSitemaplari = cozum.kayitlar
          .map(k => k.loc)
          .filter(u => desen.test(u))
          .slice(0, 4);
      } else {
        urunSitemaplari = [hedef.base + sitemapYolu];
      }
      if (!urunSitemaplari.length) {
        throw new Error('Sitemap index içinde ürün sitemap\'i bulunamadı');
      }

      for (const u of urunSitemaplari) {
        const r = await beslemeCek(u);
        rapor.sayfa++;
        rapor.istekMs.push(r.ms);
        if (r.durum !== 200) continue;
        const parti = sitemapUrunlerCoz(r.govde, {
          siteId: hedef.siteId, simdi, urunDeseni: hedef.urunDeseni || null,
        });
        satirlar.push(...parti);
        rapor.cekilen += parti.length;
        if (satirlar.length >= AZAMI_KAYIT) break;
        await uyu(HOST_ARASI_MS);
      }
    } else if (hedef.tur === 'ikas') {
      let urunUrlleri = [];
      let ilkR = await beslemeCek(`${hedef.base}/products.xml`);
      if (ilkR.durum === 200) {
        rapor.sayfa++;
        rapor.istekMs.push(ilkR.ms);
        rapor.katman = ilkR.katman;
        urunUrlleri = sitemapUrlCoz(ilkR.govde).kayitlar.map(k => k.loc);
      } else {
        const kok = await beslemeCek(`${hedef.base}/sitemap.xml`);
        if (kok.durum !== 200) throw new Error(`İkas sitemap HTTP ${kok.durum}`);
        rapor.sayfa++;
        rapor.istekMs.push(kok.ms);
        rapor.katman = kok.katman;
        const cozum = sitemapUrlCoz(kok.govde);
        const altlar = cozum.indexMi
          ? cozum.kayitlar.map(k => k.loc).filter(u => /product/i.test(u)).slice(0, 3)
          : [`${hedef.base}/sitemap.xml`];
        for (const u of altlar) {
          const rAlt = await beslemeCek(u);
          if (rAlt.durum === 200) urunUrlleri.push(...sitemapUrlCoz(rAlt.govde).kayitlar.map(k => k.loc));
        }
      }
      // Filament / reçine / ana 3D yazıcıları EN ÖNE sırala (hotend/nozzle/kablo gibi yedek parçalar geride kalsın)
      const filamentYaziciRe = /filament|(?<![a-z])(?:pla|petg|abs|tpu|asa)(?![a-z])|recine|resin|3d-yazici|yazici|printer/i;
      const yedekParcaRe = /hotend|nozzle|nozle|termistor|kablo|anakart|fan-|kayis|belt|kabin|cover|tabla|plate|sensor|ekstruder|extruder|motor|vida|yay/i;
      const markaRe = /bambu|creality|elegoo|anycubic|esun|porima|sunlu|polymaker|ender|prusa|qidi|flashforge|phrozen/i;
      const oncelikPuani = (u) => {
        let s = 0;
        if (filamentYaziciRe.test(u) && !yedekParcaRe.test(u)) s += 100;
        else if (filamentYaziciRe.test(u)) s += 40;
        if (markaRe.test(u)) s += 20;
        if (yedekParcaRe.test(u)) s -= 50;
        return s;
      };
      const benzersiz = [...new Set(urunUrlleri.filter(Boolean))];
      benzersiz.sort((a, b) => oncelikPuani(b) - oncelikPuani(a));
      const azamiUrun = Math.min(Number(hedef.azamiUrun) || 280, benzersiz.length);
      const seciliUrller = benzersiz.slice(0, azamiUrun);
      const ESZAMAN = 4;
      for (let i = 0; i < seciliUrller.length; i += ESZAMAN) {
        const grup = seciliUrller.slice(i, i + ESZAMAN);
        const sonuclar = await Promise.all(grup.map(async (uUrl) => {
          try {
            const rUrun = await beslemeCek(uUrl, { timeoutMs: 12000 });
            if (rUrun.durum !== 200) return [];
            const cozum = ikasTumVaryantlariCoz(rUrun.govde, uUrl);
            if (!cozum?.variants?.length) return [];
            rapor.cekilen++;
            return cozum.variants.map((v) => ({
              siteId: hedef.siteId,
              urunUrl: v.url,
              baslik: v.baslik,
              temizBaslik: temizBaslik(v.baslik),
              marka: v.marka || null,
              fiyat: v.fiyat,
              stokta: v.stokta,
              gorselUrl: v.gorselUrl || null,
              paraBirimi: v.fiyat != null ? (hedef.paraBirimi || 'TRY') : null,
              kaynakTur: 'ikas',
              guncellemeTs: simdi,
            }));
          } catch {
            return [];
          }
        }));
        for (const p of sonuclar) satirlar.push(...p);
        if (satirlar.length >= AZAMI_KAYIT) break;
        await uyu(90);
      }
    } else if (hedef.tur === 'xml') {
      const r = await beslemeCek(hedef.besleme || hedef.base);
      if (r.durum !== 200) throw new Error(`XML besleme HTTP ${r.durum}`);
      rapor.sayfa++;
      rapor.istekMs.push(r.ms);
      rapor.katman = r.katman;
      const parti = xmlUrunleriCoz(r.govde, {
        siteId: hedef.siteId, base: hedef.base, simdi,
        kdvDahil: hedef.kdvDahil !== false, kdvOrani: hedef.kdvOrani,
      });
      satirlar.push(...parti);
      rapor.cekilen += parti.length;
    } else if (hedef.tur === 'html_kategoriler') {
      const ziyaretEdilen = new Set();
      const gorulenUrun = new Set();
      const kuyruk = (hedef.kategoriler || []).map(k => `${hedef.base}/${String(k).replace(/^\/+/, '')}`);
      for (let i = 0; i < kuyruk.length && i < 30; i++) {
        const sayfaUrl = kuyruk[i];
        if (ziyaretEdilen.has(sayfaUrl)) continue;
        ziyaretEdilen.add(sayfaUrl);
        const r = await beslemeCek(sayfaUrl, { timeoutMs: 12000 });
        if (r.durum !== 200) continue;
        rapor.sayfa++;
        rapor.istekMs.push(r.ms);
        rapor.katman = r.katman;

        // İlk kategori sayfalarındaki /N sayfalama bağlantılarını kuyruğa ekle
        const sayfalar = [...String(r.govde || '').matchAll(/href=["'](kategori\/[^"']+\/\d+)["']/gi)]
          .map(m => `${hedef.base}/${m[1].replace(/^\/+/, '')}`);
        for (const su of sayfalar) {
          if (!ziyaretEdilen.has(su) && !kuyruk.includes(su)) kuyruk.push(su);
        }

        const kartlar = craft3dKartlariAyikla(r.govde, hedef.base);
        for (const k of kartlar) {
          if (gorulenUrun.has(k.url)) continue;
          gorulenUrun.add(k.url);
          satirlar.push({
            siteId: hedef.siteId,
            urunUrl: k.url,
            baslik: k.title,
            temizBaslik: temizBaslik(k.title),
            marka: gercekMarkaBul(null, k.title) || null,
            fiyat: k.sellingPrice,
            stokta: 1,
            gorselUrl: k.image || null,
            paraBirimi: 'TRY',
            kaynakTur: 'kategori',
            guncellemeTs: simdi,
          });
          rapor.cekilen++;
        }
        if (satirlar.length >= AZAMI_KAYIT) break;
        await uyu(180);
      }
    } else if (hedef.tur === 'flexis3d_kategoriler') {
      const gorulenUrun = new Set();
      for (const kat of (hedef.kategoriler || [])) {
        const sayfaUrl = `${hedef.base}/${String(kat).replace(/^\/+/, '')}`;
        const r = await beslemeCek(sayfaUrl, { tarayiciYedek: true, siteId: hedef.siteId, timeoutMs: 14000 });
        if (r.durum !== 200) continue;
        rapor.sayfa++;
        rapor.istekMs.push(r.ms);
        rapor.katman = r.katman;
        for (const k of flexis3dKartlariAyikla(r.govde, hedef.base)) {
          if (gorulenUrun.has(k.url) || !(k.price > 0)) continue;
          gorulenUrun.add(k.url);
          satirlar.push({
            siteId: hedef.siteId,
            urunUrl: k.url,
            baslik: k.title,
            temizBaslik: temizBaslik(k.title),
            marka: k.brand || gercekMarkaBul(null, k.title) || null,
            fiyat: k.price,
            stokta: k.inStock ? 1 : 0,
            gorselUrl: k.image || null,
            paraBirimi: 'TRY',
            kaynakTur: 'kategori',
            guncellemeTs: simdi,
          });
          rapor.cekilen++;
        }
        await uyu(250);
      }
    } else if (hedef.tur === 'ticimax_kategoriler') {
      const gorulenUrun = new Set();
      const azamiSayfaKat = Math.max(1, Number(hedef.azamiSayfaKat) || 5);
      for (const kat of (hedef.kategoriler || [])) {
        const katTemiz = String(kat).replace(/^\/+/, '');
        for (let sayfa = 1; sayfa <= azamiSayfaKat; sayfa++) {
          const sayfaUrl = sayfa === 1 ? `${hedef.base}/${katTemiz}` : `${hedef.base}/${katTemiz}?sayfa=${sayfa}`;
          const r = await beslemeCek(sayfaUrl, { tarayiciYedek: true, siteId: hedef.siteId, timeoutMs: 14000 });
          if (r.durum !== 200 || !r.govde) break;
          rapor.sayfa++;
          rapor.istekMs.push(r.ms);
          rapor.katman = r.katman;

          let yeniEklenen = 0;
          for (const blok of String(r.govde).split('<div class="productItem').slice(1)) {
            const adEsles = blok.match(/<div class=["']productName detailUrl["'][^>]*>\s*<a[^>]*title=["']([^"']{4,220})["'][^>]*href=['"]([^'"]+)['"]/i)
              || blok.match(/<div class=["']productName detailUrl["'][^>]*>\s*<a[^>]*href=['"]([^'"]+)['"][^>]*title=["']([^"']{4,220})["']/i);
            if (!adEsles) continue;
            const hrefIlk = /href=['"]/i.test(adEsles[0].slice(0, adEsles[0].indexOf(adEsles[1])));
            const baslikHam = hrefIlk ? adEsles[2] : adEsles[1];
            const hrefHam = hrefIlk ? adEsles[1] : adEsles[2];
            const urunUrl = absUrl(hedef.base, hrefHam);
            if (!urunUrl || urunUrl.includes('{{') || urunUrl.includes('}}') || gorulenUrun.has(urunUrl)) continue;
            const baslik = decodeEntities(baslikHam).replace(/\s+/g, ' ').trim();
            if (!baslik) continue;

            const fiyatHam = blok.match(/discountPriceSpan["'][^>]*>\s*(?:₺|TRY|TL)?\s*([\d.,]+)/i)?.[1];
            const fiyat = fiyatHam ? parseNum(fiyatHam) : null;
            if (!(fiyat > 0)) continue;

            const markaHam = blok.match(/<div class=["']productMarka["'][^>]*>([^<]+)<\/div>/i)?.[1];
            const marka = markaHam ? decodeEntities(markaHam).trim() : (gercekMarkaBul(null, baslik) || null);
            const gorselHam = blok.match(/data-original=['"]([^'"]+)['"]/i)?.[1]
              || blok.match(/<img[^>]+src=['"](https?:\/\/[^'"]+)['"]/i)?.[1]
              || '';
            const stokta = /urunListeSpanSepeteEkle|btnAddToCart/i.test(blok) && !/t[üu]kendi|stokta\s*yok/i.test(blok) ? 1 : 0;

            gorulenUrun.add(urunUrl);
            satirlar.push({
              siteId: hedef.siteId,
              urunUrl,
              baslik,
              temizBaslik: temizBaslik(baslik),
              marka,
              fiyat,
              stokta,
              gorselUrl: gorselHam ? absUrl(hedef.base, gorselHam) : null,
              paraBirimi: 'TRY',
              kaynakTur: 'kategori',
              guncellemeTs: simdi,
            });
            rapor.cekilen++;
            yeniEklenen++;
          }
          if (yeniEklenen === 0 || satirlar.length >= AZAMI_KAYIT) break;
          await uyu(HOST_ARASI_MS);
        }
        if (satirlar.length >= AZAMI_KAYIT) break;
      }
    } else {
      throw new Error('Bilinmeyen besleme türü: ' + hedef.tur);
    }

    // Tek işlemde yaz.
    const sonuc = katalogSatirlariYaz(satirlar.slice(0, AZAMI_KAYIT));
    rapor.yazilan = sonuc.yazilan;
    if (sonuc.hata) rapor.hata = `${sonuc.hata} satır yazılamadı`;
  } catch (e) {
    rapor.hata = String(e?.message || e).slice(0, 220);
  }

  rapor.sureMs = Date.now() - t0;
  if (onProgress) onProgress(rapor);
  return rapor;
}

/* ================================================================== */
/* Senkron durumu & çalıştırıcı                                       */
/* ================================================================== */

const durum = {
  calisiyor: false,
  sonBaslangic: null,
  sonBitis: null,
  sonSureMs: null,
  sonRapor: null,       // { hedefler: [...], toplamYazilan, toplamCekilen, hatalar }
  hata: null,
  baslatan: null,
  aralikMs: KATALOG_SYNC_ARALIK_MS,
};

let zamanlayici = null;
let devamEdiyor = null;

/** Panel için katalog senkron durumu + DB sayımları. */
export function katalogSyncDurumu() {
  let sayim = { toplam: 0, fiyatli: 0, stokta: 0 };
  let siteler = [];
  let enSonTs = null;
  try {
    const db = dbBaglantisi();
    const t = db.prepare(`
      SELECT COUNT(*) AS toplam,
             SUM(CASE WHEN fiyat IS NOT NULL THEN 1 ELSE 0 END) AS fiyatli,
             SUM(CASE WHEN stokta = 1 THEN 1 ELSE 0 END) AS stokta,
             MAX(guncellemeTs) AS enSonTs
      FROM katalog_urunleri
    `).get();
    sayim = {
      toplam: Number(t?.toplam || 0),
      fiyatli: Number(t?.fiyatli || 0),
      stokta: Number(t?.stokta || 0),
    };
    enSonTs = t?.enSonTs ? Number(t.enSonTs) : null;
    siteler = db.prepare(`
      SELECT siteId,
             COUNT(*) AS adet,
             SUM(CASE WHEN fiyat IS NOT NULL THEN 1 ELSE 0 END) AS fiyatli,
             MAX(guncellemeTs) AS enSonTs
      FROM katalog_urunleri
      GROUP BY siteId
      ORDER BY adet DESC
    `).all().map(s => ({
      siteId: s.siteId,
      adet: Number(s.adet || 0),
      fiyatli: Number(s.fiyatli || 0),
      enSonTs: s.enSonTs ? Number(s.enSonTs) : null,
    }));
  } catch { /* tablo henüz yoksa boş sayım */ }

  return {
    ...durum,
    db: { ...sayim, enSonTs, siteler },
    ttlMs: KATALOG_TTL_MS,
    hedefSayisi: katalogHedefleri().length,
    hedefler: katalogHedefleri().map(h => ({
      siteId: h.siteId, tur: h.tur, base: h.base,
      kdvDahil: h.kdvDahil !== false,
    })),
  };
}

/**
 * Tüm (veya seçili) hedefleri senkronize eder. Eşzamanlı çalışmaz.
 *
 * @param {{siteler?:string[], zorla?:boolean, onProgress?:Function, kaynak?:string}} [opts]
 */
export function katalogSenkronizeEt(opts = {}) {
  if (devamEdiyor) return devamEdiyor; // zaten çalışıyor → aynı sözü döndür

  const hedefler = (() => {
    const tumu = katalogHedefleri();
    if (Array.isArray(opts.siteler) && opts.siteler.length) {
      return tumu.filter(h => opts.siteler.includes(h.siteId));
    }
    return tumu;
  })();

  durum.calisiyor = true;
  durum.sonBaslangic = Date.now();
  durum.hata = null;
  durum.baslatan = opts.kaynak || 'manuel';

  devamEdiyor = (async () => {
    const raporlar = [];
    for (const hedef of hedefler) {
      const rapor = await hedefSenkronize(hedef, { onProgress: opts.onProgress });
      raporlar.push(rapor);
      if (rapor.hata) {
        console.warn(`[katalogSync] ${hedef.siteId} (${hedef.tur}): ${rapor.hata}`);
      } else {
        console.log(`[katalogSync] ${hedef.siteId} (${hedef.tur}): ${rapor.yazilan} ürün, ${rapor.sureMs} ms`);
      }
      // Hedefler arasında da nazik bekleme (aynı host olmasa da toplam yük düşük kalsın).
      await uyu(Math.max(150, Math.round(HOST_ARASI_MS / 3)));
    }

    // Eski kayıt temizliği (site başına güncelleme yapıldı; eskiyenler silinir).
    const silinen = katalogEskileriTemizle(ESKIME_GUN);

    const toplamYazilan = raporlar.reduce((s, r) => s + r.yazilan, 0);
    const toplamCekilen = raporlar.reduce((s, r) => s + r.cekilen, 0);
    const hatalar = raporlar.filter(r => r.hata).map(r => ({ siteId: r.siteId, hata: r.hata }));

    durum.calisiyor = false;
    durum.sonBitis = Date.now();
    durum.sonSureMs = durum.sonBitis - durum.sonBaslangic;
    durum.sonRapor = {
      hedefler: raporlar,
      toplamYazilan,
      toplamCekilen,
      hatalar,
      silinen,
      kaynak: durum.baslatan,
    };
    durum.hata = hatalar.length === raporlar.length && raporlar.length
      ? 'Tüm hedefler başarısız'
      : (hatalar.length ? `${hatalar.length} hedef başarısız` : null);

    console.log(`[katalogSync] tamamlandı: ${toplamYazilan} ürün yazıldı, `
      + `${toplamCekilen} kayıt çekildi, ${hatalar.length} hata, ${Math.round(durum.sonSureMs / 1000)} sn`);
    devamEdiyor = null;
    return durum.sonRapor;
  })();

  return devamEdiyor;
}

/** Arka plan senkronizasyonunu başlatır (varsayılan 6 saat). */
export function katalogSenkronBaslat({ aralikMs = KATALOG_SYNC_ARALIK_MS, ilkGecikmeMs = 20000 } = {}) {
  if (process.env.KATALOG_SYNC === '0') {
    console.log('[katalogSync] KATALOG_SYNC=0 → arka plan senkronizasyonu kapalı.');
    return null;
  }
  if (zamanlayici) return zamanlayici;
  durum.aralikMs = aralikMs;

  const calistir = () => {
    katalogSenkronizeEt({ kaynak: 'zamanlayici' }).catch((e) => {
      durum.hata = String(e?.message || e);
      durum.calisiyor = false;
      devamEdiyor = null;
    });
  };

  // Uygulama açılışını yavaşlatmamak için ilk tur gecikmeli.
  const ilk = setTimeout(calistir, Math.max(1000, ilkGecikmeMs));
  ilk.unref?.();
  zamanlayici = setInterval(calistir, Math.max(60000, aralikMs));
  zamanlayici.unref?.();
  console.log(`[katalogSync] arka plan senkronu açık (her ${Math.round(aralikMs / 3600000)} saat).`);
  return zamanlayici;
}

export function katalogSenkronDurdur() {
  if (zamanlayici) clearInterval(zamanlayici);
  zamanlayici = null;
}
