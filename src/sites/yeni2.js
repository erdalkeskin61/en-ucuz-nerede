/**
 * Üçüncü parti siteler (2026-10-25) — kullanıcı isteğiyle eklenen 15 site.
 *
 * Platform eşleşmesi canlı ölçümle doğrulandı:
 *  - IdeaSoft klasik: 3dmarketim (arama /tumu-c-0?k= çalışıyor)
 *  - Ticimax: ventatek, umr3d  (/Arama?kelime=, kart: productName detailUrl)
 *  - İkas: fixx3d, robocombo  (arama istemci tarafında → render gerekir)
 *  - Özel platformlar: plt-genel.js ile yapılandırma
 *
 * idefix.com EKLENMEDİ: F5/Shape bot koruması tüm aramalara HTTP 511 döndürüyor
 * ve robots.txt arama yollarını yasaklıyor (Disallow: /search?*, *Search?q).
 * Dürüst davranış: koruma aşılmaya çalışılmaz, site listeye alınmaz.
 */
import { genelSite } from './plt-genel.js';
import { ikasSite } from './plt-ikas.js';
import { ticimaxSite } from './plt-ticimax.js';
import { filamentVaktiSite } from './plt-filamentvakti.js';
import { ideasoftKlasikSite } from './plt-ideasoft-klasik.js';
import { ideasoftQukaSite } from './plt-ideasoft-quka.js';
import { shopifySite } from './plt-shopify.js';
import { prestashopSite } from './plt-prestashop.js';
import { platinmarketSite } from './plt-platinmarket.js';
import { tsoftSite } from './plt-tsoft.js';
import { wooSite } from './plt-woocommerce.js';

let _usdTryCache = { rate: null, ts: 0 };
/** USD → TRY canlı kuru (6 saat önbellekli; yalnız USD listeleyen yerel mağazalar için). */
async function usdTryKuruAl() {
  if (_usdTryCache.rate && Date.now() - _usdTryCache.ts < 6 * 3600_000) return _usdTryCache.rate;
  try {
    const r = await fetch('https://open.er-api.com/v6/latest/USD', { signal: AbortSignal.timeout(5000) });
    if (r.ok) {
      const j = await r.json();
      const rate = Number(j?.rates?.TRY);
      if (Number.isFinite(rate) && rate > 10) {
        _usdTryCache = { rate, ts: Date.now() };
        return rate;
      }
    }
  } catch { /* canlı kur alınamazsa null döner */ }
  return _usdTryCache.rate;
}
import { fetchPage } from '../scraper.js';
import { kargoCikar } from '../kargo.js';
import { dominantColor, decodeEntities, parseNum, absUrl, findJsonLdProduct, gercekMarkaBul } from '../util.js';
import { extractSelfHealingPrice, extractSelfHealingImage, extractSelfHealingBrand } from '../selfHealingParser.js';
import { craft3dKartlariAyikla, flexis3dKartlariAyikla } from './kartAyikla.js';

export { craft3dKartlariAyikla, flexis3dKartlariAyikla };

/** EN biçimli sayıları ("2,669.08" / "895.79") güvenle çözer, TR biçimine düşer. */
function enSayi(ham) {
  const s = String(ham || '').replace(/[^\d.,]/g, '').trim();
  if (!s) return null;
  if (/^\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?$/.test(s) || /^\d+\.\d{1,2}$/.test(s)) {
    const n = Number(s.replace(/,/g, ''));
    return Number.isFinite(n) && n > 0 ? n : null;
  }
  return parseNum(s);
}

/** `index.php?pagename=search&q=` altyapısını kullanan Türk e-ticaret siteleri (Turbexa3D, Robomil). */
function kobiV3Site({ id, name, hosts, base }) {
  return {
    id,
    name,
    hosts,
    isProductUrl(url) {
      const p = url.pathname;
      if (/^\/(index\.php|arama|sepet|account|giris|kayit|hizmet|hakkimizda|iletisim|blog|odeme)/i.test(p)) return false;
      return /^\/[a-z0-9-]+-[a-z0-9]+/i.test(p) && p.length > 10;
    },
    searchUrl(q) {
      return `${base}/index.php?pagename=search&q=${encodeURIComponent(q)}`;
    },
    async searchProducts(query, ctx) {
      const r = await fetchPage(this.searchUrl(query), { site: this.id, purpose: 'arama' });
      ctx.spend += r.requestsSpent;
      const html = r.body || '';
      const gorulen = new Map();
      const bloklar = html.split(/<div class="col-12 urun\b/i).slice(1);
      for (const ham of bloklar) {
        const b = ham.slice(0, 2800);
        const linkM = b.match(/<a[^>]+href="([^"]+)"[^>]*class="[^"]*urun-title[^"]*"[^>]*>([\s\S]{3,200}?)<\/a>/i)
          || b.match(/class="[^"]*urun-title[^"]*"[^>]*href="([^"]+)"[^>]*>([\s\S]{3,200}?)<\/a>/i);
        if (!linkM) continue;
        const url = absUrl(base, linkM[1]);
        if (gorulen.has(url)) continue;
        const title = decodeEntities(linkM[2].replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
        if (!title || title.length < 4) continue;
        const fiyatM = b.match(/class="[^"]*urun-fiyat\b[^"]*"[^>]*>[\s\S]{0,80}?([\d.,]+)/i);
        const markaM = b.match(/class="[^"]*urunler-brands-name[^"]*"[^>]*>([^<]{2,50})</i);
        gorulen.set(url, {
          title,
          url,
          price: fiyatM ? enSayi(fiyatM[1]) : null,
          brand: markaM ? decodeEntities(markaM[1]).trim() : null,
        });
      }
      return [...gorulen.values()].slice(0, 30);
    },
    async getProduct(url, ctx, opts = {}) {
      const r = await fetchPage(url, { site: this.id, purpose: 'urun', fresh: !!opts.fresh });
      ctx.spend += r.requestsSpent;
      const html = r.body || '';
      const h1 = html.match(/<h1[^>]*>([\s\S]{3,220}?)<\/h1>/i)?.[1]
        || html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']{3,200})["']/i)?.[1] || '';
      const title = decodeEntities(h1.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
      const alan = html.match(/id="fiyat_alani"[\s\S]{0,600}/i)?.[0] || '';
      const hamFiyat = alan.match(/class="[^"]*urun-detay-fiyat2[^"]*"[^>]*>[\s\S]{0,80}?([\d.,]+)/i)?.[1]
        || alan.match(/class="[^"]*urun-detay-fiyat1[^"]*"[^>]*>[\s\S]{0,80}?([\d.,]+)/i)?.[1];
      const sellingPrice = hamFiyat ? enSayi(hamFiyat) : (extractSelfHealingPrice(html)?.fiyat || null);
      if (!title || !(sellingPrice > 0)) return null;
      const listHam = alan.match(/class="[^"]*urun-detay-fiyat1[^"]*"[^>]*>[\s\S]{0,80}?([\d.,]+)/i)?.[1];
      const listPrice = listHam ? enSayi(listHam) : null;
      const formBlok = html.match(/<form[^>]+id="orderForms"[\s\S]{0,2000}?<\/form>/i)?.[0] || html.slice(0, 8000);
      const inStock = /value="Sepete Ekle"|Sepete Ekle/i.test(formBlok) && !/Stokta Yok|Tükendi/i.test(formBlok);
      const image = absUrl(base, html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)?.[1] || extractSelfHealingImage(html) || '') || null;
      const brand = extractSelfHealingBrand(html) || null;
      return {
        site: this.id,
        siteName: this.name,
        url,
        title,
        brand,
        modelCode: null,
        barcode: null,
        color: dominantColor(title),
        listPrice: listPrice && listPrice > sellingPrice ? listPrice : null,
        sellingPrice,
        currency: 'TRY',
        inStock,
        seller: null,
        image,
        campaigns: [],
        shipping: kargoCikar(html, this.id),
      };
    },
  };
}

/** Efortek e-ticaret altyapısı (`/kategori?ara=...`, `/urun/...`, `.fiyat-son`) — BigBang3D. */
function efortekSite({ id, name, hosts, base }) {
  return {
    id,
    name,
    hosts,
    isProductUrl(url) {
      const p = url.pathname;
      return p.startsWith('/urun/') && !p.startsWith('/urun/git/') && p.length > 7;
    },
    searchUrl(q) {
      return `${base}/kategori?ara=${encodeURIComponent(q)}`;
    },
    async searchProducts(query, ctx) {
      const r = await fetchPage(this.searchUrl(query), { site: this.id, purpose: 'arama', signal: ctx?.signal });
      if (ctx) ctx.spend += r.requestsSpent;
      const html = String(r.body || '');
      const gorulen = new Map();
      const bloklar = html.split(/<div class="col-12">\s*<div class="foto">/i).slice(1);
      for (const b of bloklar) {
        const linkM = b.match(/<div class="baslik[^"]*">\s*<a[^>]+href="([^"]+)"[^>]*>([\s\S]{3,220}?)<\/a>/i)
          || b.match(/<a[^>]+href="(\/urun\/[^"]+)"[^>]*>[\s\S]{0,400}?alt="([^"]{3,220})"/i);
        if (!linkM) continue;
        const url = absUrl(base, linkM[1]);
        if (!url || gorulen.has(url)) continue;
        const title = decodeEntities(linkM[2].replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
        if (!title || title.length < 4) continue;
        const fiyatM = b.match(/class="[^"]*indirimli-fiyat[^"]*"[^>]*>\s*([\d.,]+)\s*(?:TL|₺)/i);
        gorulen.set(url, {
          title,
          url,
          price: fiyatM ? parseNum(fiyatM[1]) : null,
        });
      }
      return [...gorulen.values()].slice(0, 30);
    },
    async getProduct(url, ctx, opts = {}) {
      const r = await fetchPage(url, { site: this.id, purpose: 'urun', fresh: !!opts.fresh, signal: ctx?.signal });
      if (ctx) ctx.spend += r.requestsSpent;
      const html = String(r.body || '');
      const h1 = html.match(/<h1[^>]*>([\s\S]{3,220}?)<\/h1>/i)?.[1]
        || html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']{3,200})["']/i)?.[1] || '';
      const title = decodeEntities(h1.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
      const hamFiyat = html.match(/class="[^"]*fiyat-son[^"]*"[^>]*>[\s\S]{0,120}?([\d.,]+)\s*(?:TL|₺)/i)?.[1]
        || html.match(/class="[^"]*indirimli-fiyat[^"]*"[^>]*>\s*([\d.,]+)\s*(?:TL|₺)/i)?.[1];
      const sellingPrice = hamFiyat ? parseNum(hamFiyat) : (extractSelfHealingPrice(html)?.fiyat || null);
      if (!title || !(sellingPrice > 0)) return null;
      const listHam = html.match(/class="[^"]*eski-fiyat[^"]*"[^>]*>\s*([\d.,]+)\s*(?:TL|₺)/i)?.[1]
        || html.match(/<del[^>]*>\s*([\d.,]+)\s*(?:TL|₺)/i)?.[1];
      const listPrice = listHam ? parseNum(listHam) : null;
      const temiz = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ');
      const inStock = /class="[^"]*sepete-ekle-detay|>\s*Sepete Ekle\s*<\/a>/i.test(temiz)
        && !/Gelince Haber Ver|Stokta Yok|Tükendi|Temin Edilemiyor/i.test(temiz);
      const image = absUrl(base, html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)?.[1] || extractSelfHealingImage(html) || '') || null;
      const markaHam = html.match(/Marka:\s*<\/span>\s*<span[^>]*>\s*<a[^>]*>([^<]{2,60})<\/a>/i)?.[1];
      const brand = markaHam ? decodeEntities(markaHam).trim() : (extractSelfHealingBrand(html) || null);
      return {
        site: this.id,
        siteName: this.name,
        url,
        title,
        brand,
        modelCode: null,
        barcode: null,
        color: dominantColor(title),
        listPrice: listPrice && listPrice > sellingPrice ? listPrice : null,
        sellingPrice,
        currency: 'TRY',
        inStock,
        seller: null,
        image,
        campaigns: [],
        shipping: kargoCikar(html, this.id),
      };
    },
  };
}

export const yeniSiteler2 = [
  // ---- Yeni Eklenen Siteler (2026-10-26) ----
  ticimaxSite({
    id: 'artyteknoloji', name: 'Arty Teknoloji',
    hosts: ['artyteknoloji.com', 'www.artyteknoloji.com'], base: 'https://www.artyteknoloji.com',
    aramaYolu: '/Arama?kelime=',
  }),
  shopifySite({
    id: 'filamenthane', name: 'Filamenthane',
    hosts: ['filamenthane.com', 'www.filamenthane.com'], base: 'https://filamenthane.com',
  }),
  ikasSite({
    id: 'tou3d', name: 'TOU3D',
    hosts: ['tou3d.com', 'www.tou3d.com'], base: 'https://tou3d.com',
  }),
  filamentVaktiSite({
    id: 'filamentvakti', name: 'Filament Vakti',
    hosts: ['filamentvakti.com', 'www.filamentvakti.com'], base: 'https://www.filamentvakti.com',
  }),
  ikasSite({
    id: 'robomer', name: 'Robomer',
    hosts: ['robomer.com', 'www.robomer.com'], base: 'https://robomer.com',
  }),

  // ---- T-Soft yeni tema (3DMarketim T-Soft'a geçti: /arama?q= + JSON-LD @graph) ----
  tsoftSite({
    id: '3dmarketim', name: '3DMarketim',
    hosts: ['3dmarketim.com', 'www.3dmarketim.com'], base: 'https://3dmarketim.com',
    tema: 'url',
  }),

  // ---- Ticimax (kart: productName detailUrl + discountPriceSpan) ----
  ticimaxSite({
    id: 'ventatek', name: 'Ventatek',
    hosts: ['ventatek.com', 'www.ventatek.com'], base: 'https://www.ventatek.com',
    aramaYolu: '/Arama?kelime=',
  }),
  ticimaxSite({
    id: 'umr3d', name: 'UMR3D',
    hosts: ['umr3d.com', 'www.umr3d.com'], base: 'https://www.umr3d.com',
    aramaYolu: '/Arama?kelime=',
  }),

  // ---- Ticimax (fixx3d.com İkas'tan Ticimax'a geçti; Robocombo İkas'ta) ----
  ticimaxSite({
    id: 'fixx3d', name: 'FIXX3D',
    hosts: ['fixx3d.com', 'www.fixx3d.com'], base: 'https://www.fixx3d.com',
    aramaYolu: '/Arama?kelime=',
  }),
  ikasSite({
    id: 'robocombo', name: 'Robocombo',
    hosts: ['robocombo.com', 'www.robocombo.com'], base: 'https://www.robocombo.com',
    render: true,
  }),

  // ---- Porima 3D (Shopify, 2026-11-03) ----
  // Üreticinin kendi mağazası: 36 varyantlı filament ürünleri (18 renk × 1kg/3kg).
  // Shopify adaptörü varyant-farkındadır (kaynak renk+ağırlığa göre seçer).
  shopifySite({
    id: 'porima3d', name: 'Porima 3D',
    hosts: ['porima3d.com', 'www.porima3d.com'], base: 'https://porima3d.com',
  }),
  // ---- RFTürkiye / Recycling Fabrik (Shopify, 2026-11-23) ----
  shopifySite({
    id: 'rfturkiye', name: 'RFTürkiye',
    hosts: ['rfturkiye.com', 'www.rfturkiye.com'], base: 'https://rfturkiye.com',
  }),

  // ---- Özel platformlar (genel adaptör) ----

  // Mikron3D — arama /?search=, kart: h3.product-name a + ins.new-price
  genelSite({
    id: 'mikron3d', name: 'Mikron3D',
    hosts: ['mikron3d.com', 'www.mikron3d.com'], base: 'https://www.mikron3d.com',
    aramaYolu: '/?search=',
    urunYolu: /-\d+-d\.html$/,
    kart: {
      baglanti: /<h3 class="product-name">\s*<a href="([^"]+)"/i,
      baslik: /<a href="[^"]+"[^>]*>([\s\S]{3,200}?)<\/a>/i,
      fiyat: [/<ins class="new-price">\s*([\d.,]+)\s*(?:TL|₺)/i, /class="new-price[^"]*"[^>]*>\s*([\d.,]+)/i],
      pencere: 1600,
    },
    urun: {
      fiyat: [/<ins class="new-price[^"]*"[^>]*>\s*([\d.,]+)/i, /class="new-price product-detail-price"[^>]*>\s*([\d.,]+)/i],
      baslik: [/<h1[^>]*>([\s\S]{3,200}?)<\/h1>/i],
      marka: [/<div class="product-brand[^"]*"[^>]*>[\s\S]{0,120}?<a[^>]*>([^<]{2,50})</i],
    },
  }),

  // ileri3d — arama /kategori?ara=, kart: .baslik a + span.indirimli-fiyat
  genelSite({
    id: 'ileri3d', name: 'ileri3d',
    hosts: ['ileri3d.com', 'www.ileri3d.com'], base: 'https://www.ileri3d.com',
    aramaYolu: '/kategori?ara=',
    urunYolu: /^\/urun\//,
    kart: {
      baglanti: /<div class="baslik[^"]*"><a[^>]+href="(\/urun\/[^"]+)"/i,
      baslik: /<a[^>]*>([\s\S]{3,200}?)<\/a>/i,
      fiyat: [/class="indirimli-fiyat[^"]*"[^>]*>\s*([\d.,]+)/i, /class="fiyat-son[^"]*"[^>]*>\s*([\d.,]+)/i],
      pencere: 2200,
    },
    urun: {
      fiyat: [/class="fiyat-son[^"]*"[^>]*>\s*([\d.,]+)/i, /class="indirimli-fiyat[^"]*"[^>]*>\s*([\d.,]+)/i],
      baslik: [/<h1[^>]*>([\s\S]{3,200}?)<\/h1>/i],
      marka: [/class="marka[^"]*"[^>]*>\s*<a[^>]*>([^<]{2,50})</i],
    },
  }),

  // 3D Printer Ankara — arama /urunler?q=, Next.js kart: g-product-card__title + __price
  genelSite({
    id: '3dprinterankara', name: '3D Printer Ankara',
    hosts: ['3dprinterankara.com', 'www.3dprinterankara.com'], base: 'https://3dprinterankara.com',
    aramaYolu: '/urunler?q=',
    urunYolu: /^\/urun\//,
    kart: {
      baglanti: /<h3 class="g-product-card__title"><a href="([^"]+)"/i,
      baslik: /<a href="[^"]+"[^>]*>([\s\S]{3,200}?)<\/a>/i,
      fiyat: [/class="g-product-card__price">\s*₺?\s*([\d.,]+)/i],
      pencere: 1800,
    },
    urun: {
      fiyat: [/class="g-pdp__price"[^>]*>\s*₺?\s*([\d.,]+)/i],
      baslik: [/<h1[^>]*>([\s\S]{3,200}?)<\/h1>/i],
    },
  }),

  // 3DCopyCenter — arama /?act=arama&str=, kart: div.urunlerim > a[title] + span.yfiyat
  genelSite({
    id: '3dcopycenter', name: '3DCopyCenter',
    hosts: ['3dcopycenter.com.tr', 'www.3dcopycenter.com.tr'], base: 'https://www.3dcopycenter.com.tr',
    aramaYolu: '/?act=arama&str=',
    urunYolu: /^\/[a-z0-9-]{10,}$/,
    kart: {
      baglanti: /<div class="urunlerim">\s*<a href="([^"]+)" title="/i,
      baslik: /title="([^"]{5,200})"/i,
      // yfiyat = indirimli (satış) fiyat; efiyat = üstü çizili liste fiyatı
      fiyat: [/<span class="yfiyat">\s*([\d.,]+)\s*(?:TL|₺)/i, /<span class="efiyat">\s*([\d.,]+)/i],
      pencere: 900,
    },
    urun: {
      fiyat: [/<span id="shopPHPUrunFiyatYTL">([\d.,]+)/i, /<p class="sfiyati">[\s\S]{0,80}?([\d.,]+)/i, /class="sfiyati"[^>]*>\s*([\d.,]+)/i],
      baslik: [/<h1[^>]*>([\s\S]{3,200}?)<\/h1>/i],
      eskiFiyat: [/<p class="pfiyati">\s*([\d.,]+)/i],
      marka: [/<strong>Marka:<\/strong>[\s\S]{0,200}?<a[^>]*>([^<]{2,50})</i],
    },
  }),

  // Antalya 3D Market — arama /ara?q=, kart: h3.product-title a + span.current-price
  genelSite({
    id: 'antalya3dmarket', name: 'Antalya 3D Market',
    hosts: ['antalya3dmarket.com', 'www.antalya3dmarket.com'], base: 'https://antalya3dmarket.com',
    aramaYolu: '/ara?q=',
    urunYolu: /^\/urun\//,
    kart: {
      baglanti: /<h3 class="product-title"><a href="([^"]+)"/i,
      baslik: /<a href="[^"]+"[^>]*>([\s\S]{3,200}?)<\/a>/i,
      fiyat: [/class="current-price"[^>]*>\s*([\d.,]+)/i],
      pencere: 2500,
    },
    urun: {
      fiyat: [/class="pd-price-current[^"]*"[^>]*>\s*([\d.,]+)/i],
      baslik: [/<h1[^>]*>([\s\S]{3,200}?)<\/h1>/i],
      eskiFiyat: [/class="pd-price-old"[^>]*>\s*([\d.,]+)/i],
    },
  }),

  // Tekno Bilsem — WooCommerce, arama /?s=...&post_type=product
  genelSite({
    id: 'teknobilsem', name: 'Tekno Bilsem',
    hosts: ['teknobilsem.com', 'www.teknobilsem.com'], base: 'https://teknobilsem.com',
    aramaYolu: '/?s=',
    aramaSonek: '&post_type=product',
    urunYolu: /^\/urun\//,
    urunHaric: /\/(sepet|cart|hesabim|account|iletisim|contact|blog|product-category|wishlist|compare)/i,
    kart: {
      // sayfa sonundaki &post_type=product kartları ürünle sınırlar (blog yazıları gelmesin)
      baglanti: /<h3 class="wd-entities-title"><a href="([^"]+)"/i,
      baslik: /<a href="[^"]+"[^>]*>([\s\S]{3,200}?)<\/a>/i,
      fiyat: [
        /<div class="wrapp-product-price">[\s\S]{0,500}?<\/span>\s*([\d.,]+)/i,
        /class="woocommerce-Price-amount amount">[\s\S]{0,200}?<\/span>\s*([\d.,]+)/i,
      ],
      pencere: 1400,
    },
    urun: {
      // DİKKAT: sayfadaki ilk woocommerce fiyatı SEPET toplamıdır (0,00).
      // Bu yüzden yalnızca ürün özetindeki `<p class="price">` hedeflenir.
      fiyat: [
        /<p class="price"[^>]*>[\s\S]{0,500}?<\/span>\s*([\d.,]+)/i,
        /<h1 class="product_title[^"]*"[\s\S]{0,1200}?<\/span>\s*([\d.,]+)/i,
      ],
      baslik: [/<h1[^>]*>([\s\S]{3,200}?)<\/h1>/i],
      eskiFiyat: [/<del[^>]*>[\s\S]{0,300}?<\/span>\s*([\d.,]+)/i],
    },
  }),

  // Print3D — arama /arama?k=, kart: a.p3d-title + span.p3d-new-price
  genelSite({
    id: 'print3d', name: 'Print3D',
    hosts: ['print3d.com.tr', 'www.print3d.com.tr'], base: 'https://www.print3d.com.tr',
    aramaYolu: '/arama?k=',
    urunYolu: /^\/[a-z0-9][a-z0-9.\-]{6,}$/,
    urunHaric: /\/(sepet|cart|hesabim|account|iletisim|contact|blog|hakkimizda|kargo|iade|sss|siparis|uye|giris|kategori|marka)/i,
    kart: {
      baglanti: /<a href="([^"]+)" class="p3d-title"/i,
      baslik: /<a href="[^"]+"[^>]*title="([^"]{5,200})"/i,
      fiyat: [/class="p3d-new-price">\s*([\d.,]+)/i, /class="sale-price[^"]*"[^>]*>\s*([\d.,]+)/i],
      pencere: 1200,
    },
    urun: {
      fiyat: [/class="sale-price[^"]*"[^>]*>\s*([\d.,]+)/i, /class="p3d-new-price">\s*([\d.,]+)/i],
      baslik: [/<h1[^>]*>([\s\S]{3,200}?)<\/h1>/i],
      eskiFiyat: [/class="list-price[^"]*"[^>]*>\s*([\d.,]+)/i, /class="p3d-old-price">\s*([\d.,]+)/i],
      marka: [/class="p3d-brand[^"]*"[^>]*>\s*([^<]{2,50})</i],
    },
  }),

  // Maker Fabrika — arama /arama?k=, kart: div.title + div.sale-price
  genelSite({
    id: 'makerfabrika', name: 'Maker Fabrika',
    hosts: ['makerfabrika.com', 'www.makerfabrika.com'], base: 'https://www.makerfabrika.com',
    aramaYolu: '/arama?k=',
    urunYolu: /^\/[a-z0-9][a-z0-9-]{5,}$/,
    urunHaric: /\/(sepet|cart|hesabim|account|iletisim|contact|blog|hakkimizda|kargo|iade|sss|siparis|uye|giris|kategori|marka)/i,
    kart: {
      baglanti: /<a href="([^"]+)"[^>]*>\s*<div class="product-reviews">/i,
      baslik: /<div class="title">\s*([\s\S]{3,200}?)\s*<\/div>/i,
      fiyat: [/class="sale-price[^"]*"[^>]*>\s*([\d.,]+)/i, /class="list-price[^"]*"[^>]*>\s*([\d.,]+)/i],
      pencere: 1600,
    },
    urun: {
      fiyat: [/class="sale-price sale-variant-price[^"]*"[^>]*>\s*([\d.,]+)/i, /class="sale-price[^"]*"[^>]*>\s*([\d.,]+)/i],
      baslik: [/<h1[^>]*>([\s\S]{3,200}?)<\/h1>/i],
      eskiFiyat: [/class="list-price[^"]*"[^>]*>\s*([\d.,]+)/i],
      marka: [/<div class="brand">\s*([^<]{2,50})</i, /class="value">([^<]{2,50})</i],
    },
  }),

  // Pusula3D — arama /arama?k=, kart: a.c-p-i-link + div.title + div.sale-price
  genelSite({
    id: 'pusula3d', name: 'Pusula3D',
    hosts: ['pusula3d.com', 'www.pusula3d.com'], base: 'https://www.pusula3d.com',
    aramaYolu: '/arama?k=',
    urunYolu: /^\/[a-z0-9][a-z0-9-]{5,}$/,
    urunHaric: /\/(sepet|cart|hesabim|account|iletisim|contact|blog|hakkimizda|kargo|iade|sss|siparis|uye|giris|kategori|marka)/i,
    kart: {
      baglanti: /<a href="([^"]+)" class="c-p-i-link"/i,
      baslik: /class="c-p-i-link"[^>]*title="([^"]{5,200})"/i,
      fiyat: [/class="sale-price[^"]*"[^>]*>\s*([\d.,]+)/i, /class="list-price[^"]*"[^>]*>\s*([\d.,]+)/i],
      pencere: 1800,
    },
    urun: {
      fiyat: [/class="sale-price sale-variant-price[^"]*"[^>]*>\s*([\d.,]+)/i, /class="sale-price[^"]*"[^>]*>\s*([\d.,]+)/i],
      baslik: [/<h1[^>]*>([\s\S]{3,200}?)<\/h1>/i],
      eskiFiyat: [/class="list-price[^"]*"[^>]*>\s*([\d.,]+)/i],
    },
  }),

  // ---- Yeni Eklenen 3D / Filament Mağazaları (2026-11-13) ----
  ticimaxSite({
    id: 'kirpilab', name: 'Kirpilab',
    hosts: ['kirpilab.com', 'www.kirpilab.com'], base: 'https://kirpilab.com',
    aramaYolu: '/Arama?kelime=',
  }),
  ticimaxSite({
    id: 'efilament', name: 'eFilament',
    hosts: ['efilament.com', 'www.efilament.com'], base: 'https://efilament.com',
    aramaYolu: '/Arama?kelime=',
  }),
  prestashopSite({
    id: '3dteknobiz', name: '3D Teknobiz',
    hosts: ['3dteknobiz.com', 'www.3dteknobiz.com'], base: 'https://3dteknobiz.com',
  }),
  ikasSite({
    id: 'makerpazar', name: 'Makerpazar',
    hosts: ['makerpazar.com', 'www.makerpazar.com'], base: 'https://makerpazar.com',
    render: true,
  }),
  ikasSite({
    id: 'zzrobot3d', name: 'ZZRobot3D',
    hosts: ['zzrobot3d.com', 'www.zzrobot3d.com'], base: 'https://zzrobot3d.com',
    render: true,
  }),
  genelSite({
    id: 'sermenkreatif', name: 'Sermen Kreatif',
    hosts: ['sermenkreatif.com', 'www.sermenkreatif.com'], base: 'https://sermenkreatif.com',
    aramaYolu: '/urunler?q=',
    urunYolu: /^\/urun\//,
    urunHaric: /\/(sepet|hesabim|iletisim|kategori|urunler|hakkimizda|kargo|iade|gizlilik|kvkk)/i,
    kart: {
      baglanti: /<h3[^>]*>\s*<a[^>]+href="(\/urun\/[^"?]+)"/i,
      baslik: /<a[^>]+href="\/urun\/[^"]+"[^>]*>([\s\S]{3,200}?)<\/a>/i,
      fiyat: [/^(?:(?!<\/article>)[\s\S]){0,2800}?class="num[^>]*>\s*₺?\s*([\d.,]+)/i],
      pencere: 2800,
    },
    urun: {
      fiyat: [/₺\s*([\d.,]+)\s*KDV dahil/i, /class="num[^>]*>\s*₺?\s*([\d.,]+)/i],
      baslik: [/<h1[^>]*>([\s\S]{3,200}?)<\/h1>/i],
    },
  }),
  // MetaTechTR — T-Soft (store.metatechtr.com arama SSR + KDV hariç JSON-LD → KDV dahil hesaplanır)
  tsoftSite({
    id: 'metatechtr', name: 'MetaTechTR',
    hosts: ['metatechtr.com', 'www.metatechtr.com', 'store.metatechtr.com'],
    base: 'https://store.metatechtr.com',
    tema: 'baslik',
    kdvDahil: true,
  }),

  // ---- Yeni Eklenen Türkiye Mağazaları + Kargo Kuralları (2026-11-29) ----
  genelSite({
    id: 'egcteknoloji', name: 'EGC Teknoloji',
    hosts: ['egcteknoloji.com', 'www.egcteknoloji.com'], base: 'https://www.egcteknoloji.com',
    aramaYolu: '/Catalog?q=',
    urunHaric: /^\/(Catalog|sepet|hesabim|hakkimizda|iletisim|kargo|blog|assets|storefront-v2|fonts|lib|3d-yazici-tarayici|3d-yazici-parcalari|arac-gerec|diger|elektronik|filament|hizmetler|lazer-gravur-kesim|mekanik|recine)/i,
    kart: {
      baglanti: /class="product-card__media-link"\s+href="(\/[^"?#]+)"/i,
      baslik: /aria-label="([^"]{3,200})"/i,
      fiyat: /class="price-block__current">\s*([\d.,]+)/i,
      pencere: 2600,
    },
    urun: {
      fiyat: [/data-product-price[^>]*>\s*([\d.,]+)/i, /class="price-block__current"[^>]*>\s*([\d.,]+)/i],
      baslik: [/<h1[^>]*id="product-title"[^>]*>([\s\S]{3,200}?)<\/h1>/i, /<h1[^>]*>([\s\S]{3,200}?)<\/h1>/i],
      marka: [/class="product-info__brand"[^>]*>([^<]{2,60})</i],
      modelKodu: [/data-product-sku>([^<]{2,50})</i],
    },
    stokYok: (html) => /class="product-stock-line\s+is-unavailable"/i.test(html),
  }),
  shopifySite({
    id: '3dream', name: '3Dream',
    hosts: ['store.3dream.com.tr'], base: 'https://store.3dream.com.tr',
  }),
  ticimaxSite({
    id: 'hobimekatronik', name: 'Hobi Mekatronik',
    hosts: ['hobimekatronik.com', 'www.hobimekatronik.com'], base: 'https://www.hobimekatronik.com',
    aramaYolu: '/Arama?kelime=',
  }),
  ikasSite({
    id: 'filetto3d', name: 'Filetto3D',
    hosts: ['filetto3d.com', 'www.filetto3d.com'], base: 'https://filetto3d.com',
    render: true,
  }),
  ikasSite({
    id: 'polimer3d', name: 'Polimer 3D',
    hosts: ['polimer3d.com', 'www.polimer3d.com'], base: 'https://polimer3d.com',
    render: true,
  }),
  ideasoftQukaSite({
    id: 'bizimhangar', name: 'BizimHangar',
    hosts: ['bizimhangar.com', 'www.bizimhangar.com'], base: 'https://www.bizimhangar.com',
  }),
  ideasoftKlasikSite({
    id: '3eksen', name: '3Eksen',
    hosts: ['3eksen.com', 'www.3eksen.com'], base: 'https://www.3eksen.com',
    aramaYolu: '/arama/',
  }),
  wooSite({
    id: 'bilgitoptan', name: 'Bilgi Toptan',
    hosts: ['bilgitoptan.com', 'www.bilgitoptan.com'], base: 'https://bilgitoptan.com',
    market: 'tr', currency: 'TRY',
  }),
  kobiV3Site({
    id: 'turbexa3d', name: 'Turbexa3D',
    hosts: ['turbexa3d.com', 'www.turbexa3d.com'], base: 'https://www.turbexa3d.com',
  }),
  kobiV3Site({
    id: 'robomil', name: 'Robomil',
    hosts: ['robomil.com.tr', 'www.robomil.com.tr'], base: 'https://www.robomil.com.tr',
  }),
  {
    id: 'flexis3d',
    name: 'Flexis3D',
    hosts: ['flexis3d.com', 'www.flexis3d.com'],
    isProductUrl(url) {
      const p = url.pathname.replace(/\/+$/, '') || '/';
      if (/^\/(ara|sepet|hesabim|hakkimizda|iletisim|kargo|blog|upload|assets|fdm-3d-yazicilar|sla-3d-yazicilar|dlp-3d-yazicilar|3d-yazicilar|filamentler)/i.test(p)) return false;
      return /^\/[a-z0-9-]+$/i.test(p) && p.length > 6;
    },
    searchUrl(q) {
      return `https://flexis3d.com/ara?kelime=${encodeURIComponent(q)}`;
    },
    async searchProducts(query, ctx, opts = {}) {
      let kartlar = [];
      // 1) POST /ara dene (hızlı başarısız ol: bazı sunucu IP'lerinde IIS POST bağlantısı düşebiliyor)
      try {
        const r = await fetchPage('https://flexis3d.com/ara', {
          site: this.id,
          purpose: 'arama',
          method: 'POST',
          timeoutMs: 8000,
          fresh: !!opts.fresh,
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            'Referer': 'https://flexis3d.com/',
          },
          body: `kelime=${encodeURIComponent(query)}`,
        });
        ctx.spend += r.requestsSpent;
        if (r?.status === 200 && r.body) {
          kartlar = flexis3dKartlariAyikla(r.body, 'https://flexis3d.com');
        }
      } catch {
        kartlar = [];
      }

      // 2) POST başarısızsa veya marka adı (Esun/BETA/Polyture) yalnız logoda kaldığı için
      //    0 döndüyse GET kategori sayfalarından (önbellekli + proxy uyumlu) süz
      if (!kartlar.length) {
        const katYollar = /\b(yazici|printer|ender|kobra|neptune|bambu|k1|p1s|a1|saturn|mars|centauri)\b/i.test(String(query || ''))
          ? ['https://flexis3d.com/3d-yazicilar', 'https://flexis3d.com/filamentler']
          : ['https://flexis3d.com/filamentler'];
        const havuz = [];
        for (const ku of katYollar) {
          try {
            const rk = await fetchPage(ku, { site: this.id, purpose: 'arama_kat', timeoutMs: 12000 });
            ctx.spend += rk.requestsSpent;
            if (rk?.status === 200 && rk.body) {
              havuz.push(...flexis3dKartlariAyikla(rk.body, 'https://flexis3d.com'));
            }
          } catch { /* diğer kategori veya temiz boş sonuç */ }
        }
        const qKelimeler = String(query || '')
          .toLowerCase()
          .replace(/ı/g, 'i').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's').replace(/ö/g, 'o').replace(/ç/g, 'c')
          .replace(/1\.75\s*mm|1\s*kg/gi, ' ')
          .split(/[^a-z0-9+]+/)
          .filter(w => w.length >= 2);
        if (havuz.length && qKelimeler.length) {
          kartlar = havuz
            .map((k) => {
              const txt = `${k.brand || ''} ${k.title}`
                .toLowerCase()
                .replace(/ı/g, 'i').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's').replace(/ö/g, 'o').replace(/ç/g, 'c');
              const eslesen = qKelimeler.filter(w => txt.includes(w)).length;
              return { k, eslesen };
            })
            .filter(x => x.eslesen === qKelimeler.length || (qKelimeler.length >= 3 && x.eslesen >= qKelimeler.length - 1))
            .sort((a, b) => b.eslesen - a.eslesen)
            .map(x => x.k);
        }
      }
      return kartlar.slice(0, 30);
    },
    async getProduct(url, ctx, opts = {}) {
      const r = await fetchPage(url, { site: this.id, purpose: 'urun', fresh: !!opts.fresh });
      ctx.spend += r.requestsSpent;
      const html = r.body || '';
      const h1 = html.match(/<h1[^>]*>([\s\S]{3,220}?)<\/h1>/i)?.[1] || '';
      const title = decodeEntities(h1.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
      const blok = html.match(/<div class="sepetle">[\s\S]{0,900}/i)?.[0] || '';
      const sellingHam = blok.match(/<div class="fiyat">[\s\S]{0,220}?<b>\s*([\d.,]+)\s*(?:TL|₺)/i)?.[1];
      const sellingPrice = sellingHam ? parseNum(sellingHam) : (extractSelfHealingPrice(html, null, this.name)?.fiyat || null);
      if (!title || !(sellingPrice > 0)) {
        throw new Error('Flexis3D ürün verisi sayfada bulunamadı.');
      }
      const listHam = blok.match(/<span class="oldprice">\s*([\d.,]+)\s*(?:TL|₺)/i)?.[1];
      const listPrice = listHam ? parseNum(listHam) : null;
      const inStock = /id="pbasket"[^>]*>[\s\S]{0,120}?Sepete/i.test(blok) && !/Tükendi|Stokta Yok/i.test(blok);
      const image = absUrl('https://flexis3d.com', html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)?.[1] || extractSelfHealingImage(html) || '') || null;
      return {
        site: this.id,
        siteName: this.name,
        url,
        title,
        brand: extractSelfHealingBrand(html) || null,
        modelCode: null,
        barcode: null,
        color: dominantColor(title),
        listPrice: listPrice && listPrice > sellingPrice ? listPrice : null,
        sellingPrice,
        currency: 'TRY',
        inStock,
        seller: null,
        image,
        campaigns: [],
        shipping: kargoCikar(html, this.id),
      };
    },
  },
  // ---- Kullanıcı isteğiyle eklenen mağazalar (2026-12-08) ----
  ticimaxSite({
    id: '3dhocasi', name: '3D Hocası',
    hosts: ['3dhocasi.com', 'www.3dhocasi.com'], base: 'https://www.3dhocasi.com',
    aramaYolu: '/Arama?kelime=',
  }),
  shopifySite({
    id: 'filamenteria', name: 'Filamenteria',
    hosts: ['filamenteria.com', 'www.filamenteria.com'], base: 'https://www.filamenteria.com',
  }),
  efortekSite({
    id: 'bigbang3d', name: 'BigBang3D',
    hosts: ['bigbang3d.com', 'www.bigbang3d.com'], base: 'https://www.bigbang3d.com',
  }),
  tsoftSite({
    id: 'robottr', name: 'RobotTR',
    hosts: ['robottr.com.tr', 'www.robottr.com.tr'], base: 'https://www.robottr.com.tr',
    tema: 'url',
  }),
  ticimaxSite({
    id: 'proff3d', name: 'Proff 3D',
    hosts: ['proff3d.com', 'www.proff3d.com'], base: 'https://proff3d.com',
    aramaYolu: '/Arama?kelime=',
  }),
  ideasoftQukaSite({
    id: 'egiteklab', name: 'EgitekLab',
    hosts: ['egiteklab.com', 'www.egiteklab.com'], base: 'https://www.egiteklab.com',
  }),
  {
    id: 'craft3donline',
    name: 'Craft 3D Online',
    hosts: ['craft3donline.com.tr', 'www.craft3donline.com.tr'],
    matchesUrl: (u) => {
      const p = u.pathname.toLowerCase();
      return p.startsWith('/urun/') && !/\/siparis|\/sepet|\/giris/i.test(p);
    },
    async searchProducts(query, ctx, opts = {}) {
      const base = 'https://www.craft3donline.com.tr';
      const r = await fetchPage(`${base}/ara`, {
        site: this.id,
        purpose: 'arama',
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: 'ara=' + encodeURIComponent(query),
        fresh: !!opts?.fresh,
      });
      ctx.spend += r.requestsSpent;
      if (r.status >= 400 || !r.body) return [];
      return craft3dKartlariAyikla(r.body, base).map((k) => ({
        title: k.title,
        url: k.url,
        sellingPrice: k.sellingPrice,
        listPrice: k.listPrice,
        currency: 'TRY',
        color: dominantColor(k.title),
        image: k.image,
      }));
    },
    async getProduct(url, ctx, opts = {}) {
      const base = 'https://www.craft3donline.com.tr';
      const r = await fetchPage(url, {
        site: this.id,
        purpose: 'urun',
        maxAgeMs: opts?.fresh ? 0 : undefined,
      });
      ctx.spend += r.requestsSpent;
      const html = r.body;
      if (r.status >= 400 || !html) throw new Error(`HTTP ${r.status}`);

      const ld = findJsonLdProduct(html);
      const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1]?.replace(/<[^>]+>/g, '');
      const title = decodeEntities((ld?.name || h1 || '').trim());
      if (!title) throw new Error('Craft 3D Online ürün başlığı bulunamadı.');

      const guncelHam = html.match(/id=["']guncel_fiyat["'][^>]*>([\s\S]*?)<\/span>/i)?.[1];
      const ldOffer = Array.isArray(ld?.offers) ? ld.offers[0] : ld?.offers;
      const sellingPrice = parseNum(guncelHam)
        || parseNum(ldOffer?.price ?? ldOffer?.lowPrice)
        || extractSelfHealingPrice(html);
      if (!(sellingPrice > 0)) {
        throw new Error('Craft 3D Online ürün fiyatı bulunamadı (stokta olmayabilir).');
      }

      const eskiHam = html.match(/class=["'][^"']*product-price[^"']*["'][\s\S]{0,500}?class=["'][^"']*old-price[^"']*["'][^>]*>([\s\S]*?)<\/span>/i)?.[1];
      const parsedOld = eskiHam ? parseNum(eskiHam) : null;
      const listPrice = parsedOld && parsedOld > sellingPrice ? parsedOld : null;

      const stokMetni = html.match(/Stok Durumu\s*:\s*<\/span>\s*<strong[^>]*>([\s\S]*?)<\/strong>/i)?.[1] || '';
      const tukendi = /stokta\s*yok|t[üu]kendi|temin\s*edilemiyor/i.test(stokMetni)
        || (!/id=["']ekle["']/.test(html) && /stokta\s*yok|t[üu]kendi/i.test(html));
      const inStock = !tukendi;

      const rawBrand = ld?.brand?.name ? decodeEntities(String(ld.brand.name)).trim() : null;
      const shBrand = extractSelfHealingBrand(html);
      const kendiAdiMi = (b) => !b || /craft\s*3d|craft3donline|azezhobi/i.test(b);
      const brand = (!kendiAdiMi(rawBrand) ? rawBrand : (!kendiAdiMi(shBrand) ? shBrand : null))
        || gercekMarkaBul(null, title)
        || null;

      const ldImg = Array.isArray(ld?.image) ? ld.image[0] : ld?.image;
      const ogImg = html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)?.[1];
      const image = absUrl(base, ldImg || ogImg || extractSelfHealingImage(html) || '') || null;

      return {
        site: this.id,
        siteName: this.name,
        url,
        title,
        brand,
        modelCode: ld?.sku || null,
        barcode: ld?.gtin13 || ld?.gtin || null,
        color: dominantColor(title),
        listPrice,
        sellingPrice,
        currency: 'TRY',
        inStock,
        seller: null,
        image,
        campaigns: [],
        shipping: kargoCikar(html, this.id),
      };
    },
  },
  // 2026-12-20: Kullanıcı tarafından eklenen 8 yeni TR 3D / Filament mağazası
  ikasSite({
    id: 'elas3d',
    name: 'ELAS 3D',
    hosts: ['elas3d.com', 'www.elas3d.com'],
    base: 'https://elas3d.com',
  }),
  ikasSite({
    id: 'fibromast',
    name: 'Fibromast',
    hosts: ['fibromast.com', 'www.fibromast.com'],
    base: 'https://fibromast.com',
  }),
  wooSite({
    id: '3dprintermarketi',
    name: '3D Printer Marketi',
    hosts: ['3dprintermarketi.com', 'www.3dprintermarketi.com'],
    base: 'https://www.3dprintermarketi.com',
    market: 'tr',
    currency: 'TRY',
  }),
  tsoftSite({
    id: 'microzey',
    name: 'MicroZey',
    hosts: ['microzey.com', 'www.microzey.com'],
    base: 'https://microzey.com',
  }),
  tsoftSite({
    id: 'robotsepeti',
    name: 'Robot Sepeti',
    hosts: ['robotsepeti.com', 'www.robotsepeti.com'],
    base: 'https://www.robotsepeti.com',
  }),
  ticimaxSite({
    id: 'atlas3boyut',
    name: '3D Atlas',
    hosts: ['atlas3boyut.com', 'www.atlas3boyut.com'],
    base: 'https://atlas3boyut.com',
    aramaYolu: '/Arama?kelime=',
  }),
  kobiV3Site({
    id: 'primac',
    name: 'Primac',
    hosts: ['primac.com.tr', 'www.primac.com.tr'],
    base: 'https://www.primac.com.tr',
  }),
  {
    id: 'seninfabrikan',
    name: 'Senin Fabrikan',
    hosts: ['seninfabrikan.com', 'www.seninfabrikan.com'],
    isProductUrl(url) {
      const p = url.pathname.replace(/\/+$/, '') || '/';
      if (/^\/(arama|sepet|uyelik|hesabim|hakkimizda|iletisim|gizlilik-politikasi|iade-politikasi|autocomplete|redirect-query|exe)\b/i.test(p)) return false;
      const segs = p.split('/').filter(Boolean);
      return segs.length >= 5 && /^\/(uc-boyutlu-yazici|elektronik|robotik|hobi|maker)\//i.test(p);
    },
    searchUrl(q) {
      return `https://seninfabrikan.com/arama/${encodeURIComponent(q)}`;
    },
    async searchProducts(query, ctx, opts = {}) {
      const base = 'https://seninfabrikan.com';
      const r = await fetchPage(`${base}/autocomplete/`, {
        site: this.id,
        purpose: 'arama',
        method: 'POST',
        fresh: !!opts?.fresh,
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
          'X-Requested-With': 'XMLHttpRequest',
          'Referer': `${base}/`,
        },
        body: `keyword=${encodeURIComponent(query)}`,
      });
      ctx.spend += r.requestsSpent;
      if (r.status >= 400 || !r.body) return [];
      let contentHtml = '';
      try {
        const parsed = JSON.parse(r.body);
        contentHtml = String(parsed?.content || '');
      } catch {
        contentHtml = r.body;
      }
      if (!contentHtml) return [];
      const gorulen = new Map();
      const linkRe = /<li[^>]*>[\s\S]{0,400}?<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]{2,220}?)<\/a>/gi;
      for (const m of contentHtml.matchAll(linkRe)) {
        const href = String(m[1] || '').trim();
        if (!href || /^#|javascript:/i.test(href)) continue;
        const url = absUrl(base, href);
        if (gorulen.has(url)) continue;
        const title = decodeEntities(String(m[2] || '').replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
        if (!title || title.length < 4) continue;
        gorulen.set(url, {
          title,
          url,
          currency: 'TRY',
          color: dominantColor(title),
        });
      }
      return [...gorulen.values()].slice(0, 30);
    },
    async getProduct(url, ctx, opts = {}) {
      const base = 'https://seninfabrikan.com';
      const r = await fetchPage(url, { site: this.id, purpose: 'urun', fresh: !!opts?.fresh });
      ctx.spend += r.requestsSpent;
      const html = r.body || '';
      if (r.status >= 400 || !html) throw new Error(`HTTP ${r.status}`);

      const ld = findJsonLdProduct(html);
      const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1]?.replace(/<[^>]+>/g, '');
      const title = decodeEntities((ld?.name || h1 || '').replace(/\s+/g, ' ').trim());
      if (!title) throw new Error('Senin Fabrikan ürün başlığı bulunamadı.');

      const ldOffer = Array.isArray(ld?.offers) ? ld.offers[0] : ld?.offers;
      const sellingPrice = enSayi(ldOffer?.price ?? ldOffer?.lowPrice)
        || extractSelfHealingPrice(html)?.fiyat
        || null;
      if (!(sellingPrice > 0)) {
        throw new Error('Senin Fabrikan ürün fiyatı bulunamadı.');
      }

      const avail = String(ldOffer?.availability || '');
      const inStock = /InStock/i.test(avail)
        || (!/OutOfStock/i.test(avail) && /SEPETE EKLE/i.test(html) && !/Stokta Yok|Tükendi/i.test(html));

      const rawBrand = ld?.brand?.name ? decodeEntities(String(ld.brand.name)).trim() : null;
      const brand = (rawBrand && !/senin\s*fabrikan/i.test(rawBrand) ? rawBrand : null)
        || gercekMarkaBul(null, title)
        || null;

      const ldImg = Array.isArray(ld?.image) ? ld.image[0] : ld?.image;
      const ogImg = html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)?.[1];
      const image = absUrl(base, ldImg || ogImg || extractSelfHealingImage(html) || '') || null;

      return {
        site: this.id,
        siteName: this.name,
        url,
        title,
        brand,
        modelCode: ld?.sku || null,
        barcode: ld?.gtin13 || ld?.gtin || null,
        color: dominantColor(title),
        listPrice: null,
        sellingPrice,
        currency: 'TRY',
        inStock,
        seller: null,
        image,
        campaigns: [],
        shipping: kargoCikar(html, this.id),
      };
    },
  },
  // 2026-12-21: Kullanıcı tarafından eklenen 11 yeni TR 3D / Filament mağazası
  prestashopSite({
    id: '3dgrande',
    name: '3D Grande',
    hosts: ['3dgrande.com', 'www.3dgrande.com'],
    base: 'https://www.3dgrande.com',
    aramaYolu: '/tr/module/iqitsearch/searchiqit?s=',
    productUrlDeseni: /^\/tr\/(?!module\/|content\/|sepet|iletisim|marka|kategori)[a-z0-9-]+$/i,
  }),
  wooSite({
    id: '3ddepom',
    name: '3D Depom',
    hosts: ['3ddepom.com', 'www.3ddepom.com'],
    base: 'https://3ddepom.com',
    market: 'tr',
    currency: 'TRY',
  }),
  platinmarketSite({
    id: '3d3teknoloji',
    name: '3D3 Teknoloji',
    hosts: ['dukkan.3d3teknoloji.com'],
    base: 'https://dukkan.3d3teknoloji.com',
  }),
  ticimaxSite({
    id: '3boyutshop',
    name: '3Boyut Shop',
    hosts: ['3boyutshop.com', 'www.3boyutshop.com'],
    base: 'https://www.3boyutshop.com',
    aramaYolu: '/Arama?kelime=',
  }),
  (() => {
    const temel = ticimaxSite({
      id: 'pozitronlabs',
      name: 'Pozitron Labs',
      hosts: ['pozitronlabs.com', 'www.pozitronlabs.com'],
      base: 'https://www.pozitronlabs.com',
      aramaYolu: '/arama?kelime=',
    });
    const baseSearch = temel.searchProducts.bind(temel);
    return {
      ...temel,
      async searchProducts(query, ctx) {
        const ssr = await baseSearch(query, ctx);
        if (ssr.length) return ssr;
        // Pozitron Labs /arama kartları Handlebars ile istemcide kuruluyor → sitemap/products/0.xml yedek eşleşmesi
        const r = await fetchPage('https://pozitronlabs.com/sitemap/products/0.xml', { site: this.id, purpose: 'arama' });
        ctx.spend += r.requestsSpent;
        if (r.status >= 400 || !r.body) return [];
        const kelimeler = String(query || '')
          .toLocaleLowerCase('tr-TR')
          .normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
          .replace(/ı/g, 'i')
          .split(/\s+/)
          .filter(k => k.length >= 2);
        const eslesen = [];
        for (const m of r.body.matchAll(/<loc>(https?:\/\/[^<]+)<\/loc>/gi)) {
          const u = m[1].replace(/^https:\/\/pozitronlabs\.com/, 'https://www.pozitronlabs.com');
          const slug = u.split('/').filter(Boolean).pop() || '';
          const norm = slug.replace(/-/g, ' ');
          if (!kelimeler.length || kelimeler.every(k => norm.includes(k))) {
            const title = slug.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
            eslesen.push({ title, url: u });
          }
        }
        return eslesen.slice(0, 30);
      },
    };
  })(),
  ticimaxSite({
    id: 'makerslab3d',
    name: "Maker's Lab 3D",
    hosts: ['makerslab3d.com', 'www.makerslab3d.com'],
    base: 'https://www.makerslab3d.com',
    aramaYolu: '/Arama?kelime=',
  }),
  tsoftSite({
    id: 'toner',
    name: 'toner.com.tr',
    hosts: ['toner.com.tr', 'www.toner.com.tr'],
    base: 'https://www.toner.com.tr',
    tema: 'baslik',
  }),
  {
    id: 'alp3dprinter',
    name: 'Alp 3D Printer',
    hosts: ['alp3dprinter.com.tr', 'www.alp3dprinter.com.tr'],
    isProductUrl(url) {
      return /^\/urun\/[a-z0-9-]+$/i.test(url.pathname.replace(/\/+$/, ''));
    },
    searchUrl(q) {
      return `https://alp3dprinter.com.tr/urunler?q=${encodeURIComponent(q)}`;
    },
    async searchProducts(query, ctx, opts = {}) {
      const base = 'https://alp3dprinter.com.tr';
      const r = await fetchPage(`${base}/api/v1/storefront/products?q=${encodeURIComponent(query)}`, {
        site: this.id, purpose: 'arama', fresh: !!opts?.fresh,
      });
      ctx.spend += r.requestsSpent;
      if (r.status >= 400 || !r.body) return [];
      let dizi = [];
      try {
        const j = JSON.parse(r.body);
        dizi = Array.isArray(j?.data) ? j.data : [];
      } catch { return []; }
      const kur = await usdTryKuruAl();
      const sonuclar = [];
      for (const p of dizi.slice(0, 30)) {
        if (!p?.name || !p?.slug) continue;
        const rawP = Number(p.price);
        const cur = String(p.currency_code || p.product_currency_code || 'TRY').toUpperCase();
        let tlFiyat = null;
        if (Number.isFinite(rawP) && rawP > 0) {
          if (cur === 'TRY') tlFiyat = rawP;
          else if (cur === 'USD' && kur) tlFiyat = Math.round(rawP * kur * 100) / 100;
        }
        sonuclar.push({
          title: String(p.name).trim(),
          url: `${base}/urun/${p.slug}`,
          ...(tlFiyat ? { price: tlFiyat } : {}),
          brand: p.brand?.name || gercekMarkaBul(null, p.name) || null,
          color: dominantColor(p.name),
          image: p.cover?.url ? absUrl(base, p.cover.url) : null,
        });
      }
      return sonuclar;
    },
    async getProduct(url, ctx, opts = {}) {
      const base = 'https://alp3dprinter.com.tr';
      const slug = new URL(url).pathname.replace(/^\/urun\//i, '').replace(/\/+$/, '');
      const r = await fetchPage(`${base}/api/v1/storefront/products/${encodeURIComponent(slug)}`, {
        site: this.id, purpose: 'urun', fresh: !!opts?.fresh,
      });
      ctx.spend += r.requestsSpent;
      if (r.status >= 400 || !r.body) throw new Error(`HTTP ${r.status}`);
      const p = JSON.parse(r.body)?.data;
      if (!p?.name) throw new Error('Alp 3D Printer ürün verisi bulunamadı.');
      const rawP = Number(p.price);
      const cur = String(p.currency_code || p.product_currency_code || 'TRY').toUpperCase();
      let sellingPrice = null;
      if (Number.isFinite(rawP) && rawP > 0) {
        if (cur === 'TRY') sellingPrice = rawP;
        else if (cur === 'USD') {
          const kur = await usdTryKuruAl();
          if (kur) sellingPrice = Math.round(rawP * kur * 100) / 100;
        }
      }
      if (!(sellingPrice > 0)) throw new Error('Alp 3D Printer TL fiyat hesaplanamadı.');
      const rawCmp = Number(p.compare_at_price);
      let listPrice = null;
      if (Number.isFinite(rawCmp) && rawCmp > rawP) {
        const cmpCur = cur === 'USD' ? (await usdTryKuruAl()) : 1;
        if (cmpCur) listPrice = Math.round(rawCmp * cmpCur * 100) / 100;
      }
      return {
        site: this.id,
        siteName: this.name,
        url,
        title: String(p.name).trim(),
        brand: p.brand?.name || gercekMarkaBul(null, p.name) || null,
        modelCode: p.sku || null,
        barcode: null,
        color: dominantColor(p.name),
        listPrice,
        sellingPrice,
        currency: 'TRY',
        inStock: p.stock?.in_stock !== false && !p.ecommerce_sale_closed,
        seller: null,
        image: p.cover?.url ? absUrl(base, p.cover.url) : null,
        campaigns: [],
        shipping: kargoCikar('', this.id),
      };
    },
  },
  {
    id: 'smyrna3d',
    name: 'Smyrna 3D',
    hosts: ['smyrna3d.com', 'www.smyrna3d.com'],
    isProductUrl(url) {
      return /^\/urun\/[a-z0-9-]+/i.test(url.pathname);
    },
    searchUrl(q) {
      return `https://smyrna3d.com/ara?ara=${encodeURIComponent(q)}`;
    },
    async searchProducts(query, ctx, opts = {}) {
      const base = 'https://smyrna3d.com';
      const r = await fetchPage(`${base}/ara`, {
        site: this.id,
        purpose: 'arama',
        method: 'POST',
        fresh: !!opts?.fresh,
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `ara=${encodeURIComponent(query)}`,
      });
      ctx.spend += r.requestsSpent;
      if (r.status >= 400 || !r.body) return [];
      const gorulen = new Map();
      for (const blok of r.body.split(/class="product-wrap"/i).slice(1)) {
        const b = blok.slice(0, 2200);
        const hm = b.match(/<h4[^>]*class="[^"]*product-name[^"]*"[^>]*>\s*<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]{3,200}?)<\/a>/i)
          || b.match(/<a[^>]+href=["']([^"']*urun\/[^"']+)["'][^>]*>([^<]{4,200})<\/a>/i);
        if (!hm) continue;
        const url = absUrl(base, hm[1]);
        if (gorulen.has(url)) continue;
        const title = decodeEntities(hm[2].replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
        if (!title) continue;
        const fm = b.match(/class="[^"]*new-price[^"]*"[^>]*>([\s\S]{0,60}?[\d.,]+)/i)
          || b.match(/class="[^"]*product-price[^"]*"[^>]*>([\s\S]{0,80}?[\d.,]+)/i);
        const price = fm ? parseNum(fm[1]) : null;
        gorulen.set(url, { title, url, ...(price > 0 ? { price } : {}), color: dominantColor(title) });
      }
      return [...gorulen.values()].slice(0, 30);
    },
    async getProduct(url, ctx, opts = {}) {
      const base = 'https://smyrna3d.com';
      const r = await fetchPage(url, { site: this.id, purpose: 'urun', fresh: !!opts?.fresh });
      ctx.spend += r.requestsSpent;
      const html = r.body || '';
      if (r.status >= 400 || !html) throw new Error(`HTTP ${r.status}`);
      const detay = html.match(/class="product-details"[\s\S]{0,3500}/i)?.[0] || html;
      const title = decodeEntities((detay.match(/<h1[^>]*class="[^"]*product-title[^"]*"[^>]*>([\s\S]*?)<\/h1>/i)?.[1]
        || html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i)?.[1] || '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
      if (!title) throw new Error('Smyrna 3D ürün başlığı bulunamadı.');
      const yeniM = detay.match(/<ins[^>]+class="[^"]*new-price[^"]*"[^>]*data-guncel-fiyat=["']([\d.,]+)["']/i)?.[1]
        || detay.match(/class="[^"]*product-price[^"]*"[\s\S]{0,120}?>([\d.,]+)\s*TL/i)?.[1];
      const sellingPrice = parseNum(yeniM) || extractSelfHealingPrice(detay)?.fiyat || null;
      if (!(sellingPrice > 0)) throw new Error('Smyrna 3D ürün fiyatı bulunamadı.');
      const eskiM = detay.match(/<ins[^>]+class="[^"]*old-price[^"]*"[^>]*>[\s\S]{0,80}?([\d.,]+)\s*TL/i)?.[1];
      const parsedOld = parseNum(eskiM);
      const listPrice = parsedOld && parsedOld > sellingPrice ? parsedOld : null;
      const stokMetni = detay.match(/Stok Durumu:\s*<\/?[^>]*>\s*<span[^>]*>([\s\S]{1,40}?)<\/span>/i)?.[1]
        || detay.match(/Stok Durumu:\s*([^\n<]{1,40})/i)?.[1] || '';
      const inStock = !/stokta yok|tükendi|tükenmiştir/i.test(stokMetni) && (/mevcut|stokta/i.test(stokMetni) || !/stokta yok|tükendi/i.test(detay));
      const ogImg = html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)?.[1];
      return {
        site: this.id,
        siteName: this.name,
        url,
        title,
        brand: gercekMarkaBul(null, title) || null,
        modelCode: detay.match(/Stok Kodu:\s*<span[^>]*>([^<]{1,40})</i)?.[1]?.trim() || null,
        barcode: null,
        color: dominantColor(title),
        listPrice,
        sellingPrice,
        currency: 'TRY',
        inStock,
        seller: null,
        image: ogImg ? absUrl(base, ogImg) : null,
        campaigns: [],
        shipping: kargoCikar(html, this.id),
      };
    },
  },
  {
    id: 'myledteknoloji',
    name: 'MY LED Teknoloji',
    hosts: ['myledteknoloji.com', 'www.myledteknoloji.com'],
    isProductUrl(url) {
      return /^\/urun\/[a-z0-9-]+/i.test(url.pathname);
    },
    searchUrl(q) {
      return `https://myledteknoloji.com/arama?q=${encodeURIComponent(q)}`;
    },
    async searchProducts(query, ctx, opts = {}) {
      const base = 'https://myledteknoloji.com';
      const r = await fetchPage(this.searchUrl(query), { site: this.id, purpose: 'arama', fresh: !!opts?.fresh });
      ctx.spend += r.requestsSpent;
      if (r.status >= 400 || !r.body) return [];
      const gorulen = new Map();
      const re = /href="(\/urun\/[^"]+)"[^>]*class="card-name">([\s\S]{3,200}?)<\/a>[\s\S]{0,250}?class="card-price">([\s\S]{0,160}?)<\/strong>/gi;
      for (const m of r.body.matchAll(re)) {
        const url = absUrl(base, m[1]);
        if (gorulen.has(url)) continue;
        const title = decodeEntities(m[2].replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
        const cleanedPriceHtml = m[3].replace(/<s\b[^>]*>[\s\S]*?<\/s>/gi, ' ');
        const price = parseNum(cleanedPriceHtml);
        if (title) gorulen.set(url, { title, url, ...(price > 0 ? { price } : {}), color: dominantColor(title) });
      }
      return [...gorulen.values()].slice(0, 30);
    },
    async getProduct(url, ctx, opts = {}) {
      const base = 'https://myledteknoloji.com';
      const r = await fetchPage(url, { site: this.id, purpose: 'urun', fresh: !!opts?.fresh });
      ctx.spend += r.requestsSpent;
      const html = r.body || '';
      if (r.status >= 400 || !html) throw new Error(`HTTP ${r.status}`);
      const ld = findJsonLdProduct(html);
      const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1]?.replace(/<[^>]+>/g, '');
      const title = decodeEntities((ld?.name || h1 || '').replace(/\s+/g, ' ').trim());
      if (!title) throw new Error('MY LED Teknoloji ürün başlığı bulunamadı.');
      const ldOffer = Array.isArray(ld?.offers) ? ld.offers[0] : ld?.offers;
      const sellingPrice = enSayi(ldOffer?.price) || extractSelfHealingPrice(html)?.fiyat || null;
      if (!(sellingPrice > 0)) throw new Error('MY LED Teknoloji ürün fiyatı bulunamadı.');
      const oldM = html.match(/<s class="fiyat-eski">([\s\S]{1,40}?)<\/s>/i)?.[1];
      const parsedOld = parseNum(oldM);
      const listPrice = parsedOld && parsedOld > sellingPrice ? parsedOld : null;
      const inStock = /InStock/i.test(String(ldOffer?.availability || '')) || !/OutOfStock|Stokta Yok|Tükendi/i.test(html);
      const ldImg = Array.isArray(ld?.image) ? ld.image[0] : ld?.image;
      const rawBrand = ld?.brand?.name ? decodeEntities(String(ld.brand.name)).trim() : null;
      return {
        site: this.id,
        siteName: this.name,
        url,
        title,
        brand: (rawBrand && !/my\s*led/i.test(rawBrand) ? rawBrand : null) || gercekMarkaBul(null, title) || null,
        modelCode: ld?.sku || null,
        barcode: ld?.gtin13 || ld?.gtin || null,
        color: dominantColor(title),
        listPrice,
        sellingPrice,
        currency: 'TRY',
        inStock,
        seller: null,
        image: ldImg ? absUrl(base, ldImg) : null,
        campaigns: [],
        shipping: kargoCikar(html, this.id),
      };
    },
  },
  {
    id: '3dmanya',
    name: '3DMANYA',
    hosts: ['3dmanya.com', 'www.3dmanya.com'],
    isProductUrl(url) {
      return /^\/urun\/[a-z0-9-]+/i.test(url.pathname);
    },
    searchUrl(q) {
      return `https://3dmanya.com/urunler?ara=${encodeURIComponent(q)}`;
    },
    async searchProducts(query, ctx, opts = {}) {
      const base = 'https://3dmanya.com';
      const r = await fetchPage(this.searchUrl(query), { site: this.id, purpose: 'arama', fresh: !!opts?.fresh });
      ctx.spend += r.requestsSpent;
      if (r.status >= 400 || !r.body) return [];
      const html = String(r.body);
      const gorulen = new Map();
      const re = /href="(\/urun\/[^"]+)"[^>]*>([^<]{4,200})<\/a><\/h3>[\s\S]{0,240}?>([\d.,]+)\s*TL</gi;
      for (const m of html.matchAll(re)) {
        const url = absUrl(base, m[1]);
        if (gorulen.has(url)) continue;
        const title = decodeEntities(m[2]).replace(/\s+/g, ' ').trim();
        const price = parseNum(m[3]);
        if (!title) continue;
        const kart = html.slice(Math.max(0, m.index - 1800), m.index + 600);
        const encImg = kart.match(/\/_next\/image\?url=([^&"']+)/i)?.[1];
        const rawImg = encImg ? decodeURIComponent(encImg) : (kart.match(/https:\/\/gorsel\.3dmanya\.com\/[^"'\s]+/i)?.[0] || null);
        const tukendi = /Tükendi|Stokta\s*Yok/i.test(kart);
        gorulen.set(url, {
          title,
          url,
          ...(price > 0 ? { price } : {}),
          brand: gercekMarkaBul(null, title) || null,
          color: dominantColor(title),
          ...(rawImg ? { image: rawImg } : {}),
          inStock: !tukendi,
        });
      }
      return [...gorulen.values()]
        .sort((a, b) => (a.inStock === false ? 1 : 0) - (b.inStock === false ? 1 : 0))
        .slice(0, 30);
    },
    async getProduct(url, ctx, opts = {}) {
      const base = 'https://3dmanya.com';
      const r = await fetchPage(url, { site: this.id, purpose: 'urun', fresh: !!opts?.fresh });
      ctx.spend += r.requestsSpent;
      const html = r.body || '';
      if (r.status >= 400 || !html) throw new Error(`HTTP ${r.status}`);
      const ld = findJsonLdProduct(html);
      const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1]?.replace(/<[^>]+>/g, '');
      const title = decodeEntities((ld?.name || h1 || '').replace(/\s+/g, ' ').trim());
      if (!title) throw new Error('3DMANYA ürün başlığı bulunamadı.');
      const ldOffer = Array.isArray(ld?.offers) ? ld.offers[0] : ld?.offers;
      const metaFiyat = html.match(/fiyatı\s*([\d.,]+)\s*TL/i)?.[1];
      const sellingPrice = enSayi(ldOffer?.price ?? ldOffer?.lowPrice) || parseNum(metaFiyat) || extractSelfHealingPrice(html)?.fiyat || null;
      if (!(sellingPrice > 0)) throw new Error('3DMANYA ürün fiyatı bulunamadı.');
      const inStock = /InStock/i.test(String(ldOffer?.availability || '')) || !/OutOfStock|Stokta Yok|Tükendi/i.test(html);
      const ldImg = Array.isArray(ld?.image) ? ld.image[0] : ld?.image;
      const rawBrand = ld?.brand?.name ? decodeEntities(String(ld.brand.name)).trim() : null;
      return {
        site: this.id,
        siteName: this.name,
        url,
        title,
        brand: (rawBrand && !/3dmanya/i.test(rawBrand) ? rawBrand : null) || gercekMarkaBul(null, title) || null,
        modelCode: ld?.sku || ldOffer?.sku || null,
        barcode: ld?.gtin13 || ld?.gtin || null,
        color: dominantColor(title),
        listPrice: null,
        sellingPrice,
        currency: 'TRY',
        inStock,
        seller: null,
        image: ldImg ? absUrl(base, ldImg) : null,
        campaigns: [],
        shipping: kargoCikar(html, this.id),
      };
    },
  },
  // 2026-12-29: Wix Stores tabanlı 3D baskı & LED kit mağazaları (sitemap aramalı + SSR JSON-LD ürün)
  ...(() => {
    const trFold = (s) => String(s || '')
      .replace(/İ/g, 'i').replace(/I/g, 'i').replace(/ı/g, 'i')
      .replace(/Ğ/gi, 'g').replace(/ğ/gi, 'g')
      .replace(/Ü/gi, 'u').replace(/ü/gi, 'u')
      .replace(/Ş/gi, 's').replace(/ş/gi, 's')
      .replace(/Ö/gi, 'o').replace(/ö/gi, 'o')
      .replace(/Ç/gi, 'c').replace(/ç/gi, 'c')
      .toLowerCase();
    const wixSite = ({ id, name, hosts, base }) => ({
      id,
      name,
      hosts,
      isProductUrl(url) {
        return /^\/product-page\/[^/]+/i.test(url.pathname);
      },
      searchUrl(q) {
        return `${base}/search-results?q=${encodeURIComponent(q)}`;
      },
      async searchProducts(query, ctx, opts = {}) {
        const r = await fetchPage(`${base}/store-products-sitemap.xml`, { site: this.id, purpose: 'arama', fresh: !!opts?.fresh });
        ctx.spend += r.requestsSpent;
        if (r.status >= 400 || !r.body) return [];
        const kelimeler = trFold(query).split(/[^a-z0-9]+/).filter(w => w.length >= 2);
        const adaylar = [];
        const gorulen = new Set();
        for (const m of r.body.matchAll(/<loc>(https?:\/\/[^<]+)<\/loc>/gi)) {
          const rawUrl = String(m[1] || '').trim();
          if (!/\/product-page\//i.test(rawUrl) || gorulen.has(rawUrl)) continue;
          gorulen.add(rawUrl);
          let cozulmus = rawUrl;
          try { cozulmus = decodeURIComponent(rawUrl); } catch {}
          const slug = (cozulmus.split('/product-page/')[1] || '').split(/[?#]/)[0];
          const okunur = slug.replace(/-+/g, ' ').trim();
          const norm = trFold(okunur);
          const eslesmeSay = kelimeler.filter(k => norm.includes(k)).length;
          if (!kelimeler.length || eslesmeSay > 0) {
            const title = okunur.replace(/\b\w/g, c => c.toLocaleUpperCase('tr-TR'));
            adaylar.push({
              title,
              url: rawUrl,
              eslesme: eslesmeSay,
              color: dominantColor(okunur),
            });
          }
        }
        adaylar.sort((a, b) => b.eslesme - a.eslesme);
        return adaylar.slice(0, 30).map(({ eslesme, ...rest }) => rest);
      },
      async getProduct(url, ctx, opts = {}) {
        // Wix filesusr preview URL gelirse ana alan adına normalize et
        let hedef = String(url || '');
        try {
          const u = new URL(hedef);
          if (u.hostname.endsWith('.filesusr.com')) {
            const slug = u.pathname.replace(/^\/+/, '');
            hedef = slug.startsWith('product-page/') ? `${base}/${slug}` : `${base}/product-page/${slug}`;
          }
        } catch {}
        const r = await fetchPage(hedef, { site: this.id, purpose: 'urun', fresh: !!opts?.fresh });
        ctx.spend += r.requestsSpent;
        const html = r.body || '';
        if (r.status >= 400 || !html) throw new Error(`HTTP ${r.status}`);
        const ld = findJsonLdProduct(html);
        const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1]?.replace(/<[^>]+>/g, '');
        const title = decodeEntities((ld?.name || h1 || '').replace(/\s+/g, ' ').trim());
        if (!title) throw new Error(`${name} ürün başlığı bulunamadı.`);
        const ldOffer = Array.isArray(ld?.offers) ? ld.offers[0] : ld?.offers;
        const sellingPrice = enSayi(ldOffer?.price ?? ldOffer?.lowPrice) || extractSelfHealingPrice(html)?.fiyat || null;
        if (!(sellingPrice > 0)) throw new Error(`${name} ürün fiyatı bulunamadı.`);
        const avail = String(ldOffer?.availability || '');
        const inStock = /InStock/i.test(avail) || (!/OutOfStock|Stokta Yok|Tükendi/i.test(avail + ' ' + html.slice(0, 20000)));
        const rawImg = Array.isArray(ld?.image) ? ld.image[0] : ld?.image;
        const imgUrl = (typeof rawImg === 'string' ? rawImg : (rawImg?.contentUrl || rawImg?.url))
          || html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)?.[1]
          || extractSelfHealingImage(html)
          || null;
        const rawBrand = ld?.brand?.name ? decodeEntities(String(ld.brand.name)).trim() : null;
        return {
          site: this.id,
          siteName: this.name,
          url: hedef,
          title,
          brand: (rawBrand && !/3dgamelab|blockandbricks/i.test(rawBrand) ? rawBrand : null) || gercekMarkaBul(null, title) || null,
          modelCode: ld?.sku || null,
          barcode: ld?.gtin13 || ld?.gtin || null,
          color: dominantColor(title),
          listPrice: null,
          sellingPrice,
          currency: String(ldOffer?.priceCurrency || 'TRY').toUpperCase(),
          inStock,
          seller: null,
          image: imgUrl ? absUrl(base, imgUrl) : null,
          campaigns: [],
          shipping: kargoCikar(html, this.id),
        };
      },
    });
    return [
      wixSite({
        id: '3dgamelab',
        name: '3DGameLab',
        hosts: ['3dgamelab.com.tr', 'www.3dgamelab.com.tr'],
        base: 'https://www.3dgamelab.com.tr',
      }),
      wixSite({
        id: 'blockandbricks',
        name: 'Block & Bricks',
        hosts: ['blockandbricks.com', 'www.blockandbricks.com', 'www-blockandbricks-com.filesusr.com'],
        base: 'https://www.blockandbricks.com',
      }),
    ];
  })(),
  // 2026-12-31: Kullanıcı tarafından eklenen 5 yeni TR 3D / Filament mağazası (3dhocasi zaten eklidir)
  ideasoftKlasikSite({
    id: 'elektronikport',
    name: 'Elektronikport',
    hosts: ['elektronikport.com', 'www.elektronikport.com'],
    base: 'https://www.elektronikport.com',
    aramaYolu: '/arama/',
  }),
  ideasoftQukaSite({
    id: 'filatekmarket',
    name: 'Filatek Market',
    hosts: ['filatekmarket.com', 'www.filatekmarket.com'],
    base: 'https://www.filatekmarket.com',
  }),
  ikasSite({
    id: 'filamenttr',
    name: 'FilamentTR',
    hosts: ['filamenttr.com', 'www.filamenttr.com'],
    base: 'https://filamenttr.com',
  }),
  (() => {
    const base = 'https://3dmalzemem.com.tr';
    const trFold = (s) => String(s || '')
      .replace(/İ/g, 'i').replace(/I/g, 'i').replace(/ı/g, 'i')
      .replace(/Ğ/gi, 'g').replace(/ğ/gi, 'g')
      .replace(/Ü/gi, 'u').replace(/ü/gi, 'u')
      .replace(/Ş/gi, 's').replace(/ş/gi, 's')
      .replace(/Ö/gi, 'o').replace(/ö/gi, 'o')
      .replace(/Ç/gi, 'c').replace(/ç/gi, 'c')
      .toLowerCase();
    let _katalogCache = { items: null, ts: 0 };
    const katalogYukle = async (ctx, fresh = false) => {
      if (!fresh && _katalogCache.items && Date.now() - _katalogCache.ts < 30 * 60_000) {
        return _katalogCache.items;
      }
      const rh = await fetchPage(`${base}/`, { site: '3dmalzemem', purpose: 'arama', fresh });
      if (ctx) ctx.spend += rh.requestsSpent;
      const jsYol = String(rh.body || '').match(/assets\/search-products-[^"']+\.js(?:\?[^"']*)?/i)?.[0] || 'assets/search-products-v209.js?v=209';
      const rj = await fetchPage(`${base}/${jsYol.replace(/^\/+/, '')}`, { site: '3dmalzemem', purpose: 'arama', fresh });
      if (ctx) ctx.spend += rj.requestsSpent;
      const m = String(rj.body || '').match(/window\.__3DM_SEARCH_PRODUCTS\s*=\s*(\[[\s\S]*\])\s*;?/);
      if (!m) return [];
      let arr = [];
      try { arr = JSON.parse(m[1]); } catch { return []; }
      _katalogCache = { items: arr, ts: Date.now() };
      return arr;
    };
    return {
      id: '3dmalzemem',
      name: '3D Malzemem',
      hosts: ['3dmalzemem.com.tr', 'www.3dmalzemem.com.tr'],
      isProductUrl(url) {
        return /^\/urun-[a-z0-9-]+\.html$/i.test(url.pathname);
      },
      searchUrl(q) {
        return `${base}/arama.html?q=${encodeURIComponent(q)}`;
      },
      async searchProducts(query, ctx, opts = {}) {
        const arr = await katalogYukle(ctx, !!opts?.fresh);
        const tokens = trFold(query).split(/[^a-z0-9+]+/).filter(w => w.length >= 2);
        const eslesen = arr
          .map((item) => {
            const hay = trFold(`${item.name || ''} ${item.meta || ''}`);
            const hit = tokens.length ? tokens.filter(t => hay.includes(t)).length : 1;
            return { item, hit };
          })
          .filter(x => !tokens.length || x.hit === tokens.length || (tokens.length >= 2 && x.hit >= tokens.length - 1))
          .sort((a, b) => b.hit - a.hit);
        const havuz = eslesen.length ? eslesen.map(x => x.item) : [];
        return havuz.slice(0, 30).map((item) => {
          const price = parseNum(item.price);
          const title = decodeEntities(String(item.name || '').trim());
          return {
            title,
            url: absUrl(base, String(item.url || '').replace(/^\/+/, '/')),
            ...(price > 0 ? { price } : {}),
            brand: gercekMarkaBul(null, title) || null,
            color: dominantColor(title),
            image: item.img ? absUrl(base, item.img) : null,
          };
        }).filter(x => x.title && x.url);
      },
      async getProduct(url, ctx, opts = {}) {
        const r = await fetchPage(url, { site: this.id, purpose: 'urun', fresh: !!opts?.fresh });
        ctx.spend += r.requestsSpent;
        const html = r.body || '';
        if (r.status >= 400 || !html) throw new Error(`HTTP ${r.status}`);
        const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1]?.replace(/<[^>]+>/g, ' ');
        const title = decodeEntities(String(h1 || '').replace(/\s+/g, ' ').trim());
        if (!title) throw new Error('3D Malzemem ürün başlığı bulunamadı.');
        const pBlok = html.match(/<div[^>]+class=["'][^"']*price-block[^"']*["'][^>]*>([\s\S]{0,600})/i)?.[1] || '';
        const pHam = pBlok.match(/class=["']price["'][^>]*>\s*([\d.,]+)\s*(?:TL|₺)/i)?.[1];
        const oHam = pBlok.match(/class=["']old["'][^>]*>\s*([\d.,]+)\s*(?:TL|₺)/i)?.[1];
        const sellingPrice = parseNum(pHam) || extractSelfHealingPrice(html)?.fiyat || null;
        if (!(sellingPrice > 0)) throw new Error('3D Malzemem ürün fiyatı bulunamadı.');
        const listPrice = parseNum(oHam);
        const sku = html.match(/Ürün Kodu:\s*([A-Za-z0-9_-]+)/i)?.[1] || null;
        const stokBlok = html.match(/<div[^>]+class=["'][^"']*stock[^"']*["'][^>]*>([\s\S]{0,160}?)<\/div>/i)?.[1] || '';
        const inStock = !/stokta yok|tükendi|kalmadı/i.test(stokBlok);
        const rawImg = html.match(/<img[^>]+src=["'](uploads\/products\/[^"']+)["']/i)?.[1]
          || html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)?.[1]
          || extractSelfHealingImage(html)
          || null;
        return {
          site: this.id,
          siteName: this.name,
          url,
          title,
          brand: gercekMarkaBul(null, title) || null,
          modelCode: sku,
          barcode: null,
          color: dominantColor(title),
          listPrice: listPrice && listPrice > sellingPrice ? listPrice : null,
          sellingPrice,
          currency: 'TRY',
          inStock,
          seller: null,
          image: rawImg ? absUrl(base, rawImg) : null,
          campaigns: [],
          shipping: kargoCikar(html, this.id),
        };
      },
    };
  })(),
  (() => {
    const base = 'https://pastfilament.com';
    return {
      id: 'pastfilament',
      name: 'Past Filament',
      hosts: ['pastfilament.com', 'www.pastfilament.com'],
      isProductUrl(url) {
        return /^\/urun\/[a-z0-9-]+/i.test(url.pathname);
      },
      searchUrl(q) {
        return `${base}/arama?q=${encodeURIComponent(q)}`;
      },
      async searchProducts(query, ctx, opts = {}) {
        const r = await fetchPage(this.searchUrl(query), { site: this.id, purpose: 'arama', fresh: !!opts?.fresh });
        ctx.spend += r.requestsSpent;
        if (r.status >= 400 || !r.body) return [];
        const gorulen = new Map();
        for (const blok of String(r.body).split(/<article[^>]+class="[^"]*card[^"]*"[^>]*>/i).slice(1)) {
          const kart = blok.split(/<\/article>/i)[0] || '';
          const linkM = kart.match(/<h3[^>]*>\s*<a[^>]+href="(\/urun\/[^"]+)"[^>]*>([\s\S]{3,220}?)<\/a>/i)
            || kart.match(/<a[^>]+href="(\/urun\/[^"]+)"[^>]*>/i);
          if (!linkM) continue;
          const url = absUrl(base, linkM[1]);
          if (!url || gorulen.has(url)) continue;
          const title = decodeEntities(String(linkM[2] || '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
          if (!title) continue;
          const pM = kart.match(/class="price"[^>]*>\s*([\d.,]+)\s*(?:₺|TL)/i);
          const price = pM ? parseNum(pM[1]) : null;
          gorulen.set(url, { title, url, ...(price > 0 ? { price } : {}), color: dominantColor(title) });
        }
        return [...gorulen.values()].slice(0, 30);
      },
      async getProduct(url, ctx, opts = {}) {
        const r = await fetchPage(url, { site: this.id, purpose: 'urun', fresh: !!opts?.fresh });
        ctx.spend += r.requestsSpent;
        const html = r.body || '';
        if (r.status >= 400 || !html) throw new Error(`HTTP ${r.status}`);
        const ld = findJsonLdProduct(html);
        const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1]?.replace(/<[^>]+>/g, ' ');
        const title = decodeEntities(String(h1 || ld?.name || '').replace(/\s+/g, ' ').trim());
        if (!title) throw new Error('Past Filament ürün başlığı bulunamadı.');
        const ldOffer = Array.isArray(ld?.offers) ? ld.offers[0] : ld?.offers;
        const sellingPrice = enSayi(ldOffer?.price ?? ldOffer?.lowPrice) || extractSelfHealingPrice(html)?.fiyat || null;
        if (!(sellingPrice > 0)) throw new Error('Past Filament ürün fiyatı bulunamadı.');
        const avail = String(ldOffer?.availability || '');
        const inStock = /InStock/i.test(avail) || (!/OutOfStock/i.test(avail) && !/Tükendi|Stokta yok/i.test(html.slice(0, 40000)));
        const rawImg = Array.isArray(ld?.image) ? ld.image[0] : ld?.image;
        const imgUrl = (typeof rawImg === 'string' ? rawImg : rawImg?.url)
          || html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)?.[1]
          || extractSelfHealingImage(html)
          || null;
        const rawBrand = ld?.brand?.name ? decodeEntities(String(ld.brand.name)).trim() : null;
        return {
          site: this.id,
          siteName: this.name,
          url,
          title,
          brand: (rawBrand && !/past\s*filament/i.test(rawBrand) ? rawBrand : null) || gercekMarkaBul(null, title) || null,
          modelCode: ld?.sku || null,
          barcode: ld?.gtin13 || ld?.gtin || null,
          color: dominantColor(title),
          listPrice: null,
          sellingPrice,
          currency: String(ldOffer?.priceCurrency || 'TRY').toUpperCase(),
          inStock,
          seller: null,
          image: imgUrl ? absUrl(base, imgUrl) : null,
          campaigns: [],
          shipping: kargoCikar(html, this.id),
        };
      },
    };
  })(),
  // 2026-12-31 (2. grup): Kullanıcı tarafından eklenen 9 yeni TR 3D / Filament / Elektronik mağazası (3ddepom zaten eklidir)
  ideasoftKlasikSite({
    id: 'f1depo',
    name: 'F1Depo',
    hosts: ['f1depo.com', 'www.f1depo.com'],
    base: 'https://www.f1depo.com',
    aramaYolu: '/arama/',
  }),
  ideasoftKlasikSite({
    id: 'kartalotomasyon',
    name: 'Kartal Otomasyon',
    hosts: ['kartalotomasyon.com.tr', 'www.kartalotomasyon.com.tr'],
    base: 'https://www.kartalotomasyon.com.tr',
    aramaYolu: '/arama/',
  }),
  ikasSite({
    id: 'aykon',
    name: 'Aykon Bilişim',
    hosts: ['aykon.net', 'www.aykon.net'],
    base: 'https://aykon.net',
  }),
  ikasSite({
    id: '3donno',
    name: '3DONNO',
    hosts: ['3donno.com', 'www.3donno.com'],
    base: 'https://3donno.com',
  }),
  ikasSite({
    id: '3dprin',
    name: '3DPrin.TR',
    hosts: ['3dprin.tr', 'www.3dprin.tr'],
    base: 'https://3dprin.tr',
  }),
  shopifySite({
    id: 'filameta3d',
    name: 'FilaMeta3D',
    hosts: ['filameta3d.com', 'www.filameta3d.com'],
    base: 'https://filameta3d.com',
  }),
  platinmarketSite({
    id: 'komponentci',
    name: 'Komponentci',
    hosts: ['komponentci.net', 'www.komponentci.net'],
    base: 'https://www.komponentci.net',
  }),
  // Hepsi Yazıcı (/search?query=... + .store-product-box + JSON-LD Product)
  (() => {
    const base = 'https://hepsiyazici.com';
    return {
      id: 'hepsiyazici',
      name: 'Hepsi Yazıcı',
      hosts: ['hepsiyazici.com', 'www.hepsiyazici.com'],
      isProductUrl(url) {
        return /^\/product\/[a-z0-9-]+/i.test(url.pathname);
      },
      searchUrl(q) {
        return `${base}/search?query=${encodeURIComponent(q)}`;
      },
      async searchProducts(query, ctx, opts = {}) {
        const r = await fetchPage(this.searchUrl(query), { site: this.id, purpose: 'arama', fresh: !!opts?.fresh });
        ctx.spend += r.requestsSpent;
        if (r.status >= 400 || !r.body) return [];
        const gorulen = new Map();
        for (const blok of String(r.body).split(/class="[^"]*\bsocial-product-box\b[^"]*"/i).slice(1)) {
          const kart = blok.slice(0, 2800);
          const linkM = kart.match(/<a[^>]+href="(https?:\/\/hepsiyazici\.com\/product\/[^"?#]+|\/product\/[^"?#]+)"/i);
          if (!linkM) continue;
          const url = absUrl(base, linkM[1]);
          if (!url || gorulen.has(url)) continue;
          const altM = kart.match(/<img[^>]+alt="([^"]{3,220})"/i);
          const titleM = kart.match(/<h[2-5][^>]*>([\s\S]{3,220}?)<\/h[2-5]>/i);
          const title = decodeEntities((titleM?.[1] || altM?.[1] || '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
          const slugTitle = url.split('/').pop().replace(/-/g, ' ');
          const sonBaslik = title.length >= 4 ? title : slugTitle;
          const pM = kart.match(/([\d.]+,\d{2})\s*(?:₺|TL)/i) || kart.match(/([\d.,]+)\s*(?:₺|TL)/i);
          const price = pM ? parseNum(pM[1]) : null;
          gorulen.set(url, { title: sonBaslik, url, ...(price > 0 ? { price } : {}), color: dominantColor(sonBaslik) });
        }
        return [...gorulen.values()].slice(0, 30);
      },
      async getProduct(url, ctx, opts = {}) {
        const r = await fetchPage(url, { site: this.id, purpose: 'urun', fresh: !!opts?.fresh });
        ctx.spend += r.requestsSpent;
        const html = r.body || '';
        if (r.status >= 400 || !html) throw new Error(`HTTP ${r.status}`);
        const ld = findJsonLdProduct(html);
        const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1]?.replace(/<[^>]+>/g, ' ');
        const title = decodeEntities(String(ld?.name || h1 || '').replace(/\s+/g, ' ').trim());
        if (!title) throw new Error('Hepsi Yazıcı ürün başlığı bulunamadı.');
        const ldOffer = Array.isArray(ld?.offers) ? ld.offers[0] : ld?.offers;
        const sellingPrice = enSayi(ldOffer?.price ?? ldOffer?.lowPrice) || extractSelfHealingPrice(html)?.fiyat || null;
        if (!(sellingPrice > 0)) throw new Error('Hepsi Yazıcı ürün fiyatı bulunamadı.');
        const avail = String(ldOffer?.availability || '');
        const inStock = /InStock/i.test(avail) || !/OutOfStock|Stokta Yok|Tükendi/i.test(avail);
        const rawImg = Array.isArray(ld?.image) ? ld.image[0] : ld?.image;
        const imgUrl = (typeof rawImg === 'string' ? rawImg : rawImg?.url)
          || html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)?.[1]
          || extractSelfHealingImage(html)
          || null;
        const rawBrand = ld?.brand?.name ? decodeEntities(String(ld.brand.name)).trim() : null;
        return {
          site: this.id,
          siteName: this.name,
          url,
          title,
          brand: (rawBrand && !/hepsiyazici/i.test(rawBrand) ? rawBrand : null) || gercekMarkaBul(null, title) || null,
          modelCode: ld?.sku || ld?.mpn || null,
          barcode: ld?.gtin13 || ld?.gtin || null,
          color: dominantColor(title),
          listPrice: null,
          sellingPrice,
          currency: String(ldOffer?.priceCurrency || 'TRY').toUpperCase(),
          inStock,
          seller: null,
          image: imgUrl ? absUrl(base, imgUrl) : null,
          campaigns: [],
          shipping: kargoCikar(html, this.id),
        };
      },
    };
  })(),
  // Jumbum (OpenCart Journal3 — /index.php?route=product/search&search= + .product-thumb + JSON-LD)
  (() => {
    const base = 'https://www.jumbum.com.tr';
    return {
      id: 'jumbum',
      name: 'Jumbum',
      hosts: ['jumbum.com.tr', 'www.jumbum.com.tr'],
      isProductUrl(url) {
        const p = url.pathname;
        if (/^\/(index\.php|image|catalog|arama|sepet|account|checkout|blog|iletisim)/i.test(p)) return false;
        return p.length > 4 && p.split('/').filter(Boolean).length === 1;
      },
      searchUrl(q) {
        return `${base}/index.php?route=product/search&search=${encodeURIComponent(q)}`;
      },
      async searchProducts(query, ctx, opts = {}) {
        const r = await fetchPage(this.searchUrl(query), { site: this.id, purpose: 'arama', fresh: !!opts?.fresh });
        ctx.spend += r.requestsSpent;
        if (r.status >= 400 || !r.body) return [];
        const gorulen = new Map();
        for (const blok of String(r.body).split(/class="product-thumb"/i).slice(1)) {
          const kart = blok.slice(0, 3200);
          const nameM = kart.match(/<div[^>]+class="name"[^>]*>\s*<a[^>]+href="([^"]+)"[^>]*>([\s\S]{3,220}?)<\/a>/i);
          if (!nameM) continue;
          const url = absUrl(base, nameM[1]).split('?')[0];
          if (!url || gorulen.has(url)) continue;
          const title = decodeEntities(nameM[2].replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
          if (!title) continue;
          const pM = kart.match(/class="price-(?:new|normal)"[^>]*>\s*([\d.,]+)\s*(?:TL|₺)/i);
          const price = pM ? parseNum(pM[1]) : null;
          const bM = kart.match(/stats-label">Marka:<\/span>\s*<span><a[^>]*>([^<]{2,50})<\/a>/i);
          gorulen.set(url, {
            title,
            url,
            ...(price > 0 ? { price } : {}),
            brand: bM ? decodeEntities(bM[1]).trim() : (gercekMarkaBul(null, title) || null),
            color: dominantColor(title),
          });
        }
        return [...gorulen.values()].slice(0, 30);
      },
      async getProduct(url, ctx, opts = {}) {
        const r = await fetchPage(url, { site: this.id, purpose: 'urun', fresh: !!opts?.fresh });
        ctx.spend += r.requestsSpent;
        const html = r.body || '';
        if (r.status >= 400 || !html) throw new Error(`HTTP ${r.status}`);
        const ld = findJsonLdProduct(html);
        const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1]?.replace(/<[^>]+>/g, ' ');
        const title = decodeEntities(String(ld?.name || h1 || '').replace(/\s+/g, ' ').trim());
        if (!title) throw new Error('Jumbum ürün başlığı bulunamadı.');
        const ldOffer = Array.isArray(ld?.offers) ? ld.offers[0] : ld?.offers;
        const sellingPrice = enSayi(ldOffer?.price ?? ldOffer?.lowPrice) || extractSelfHealingPrice(html)?.fiyat || null;
        if (!(sellingPrice > 0)) throw new Error('Jumbum ürün fiyatı bulunamadı.');
        const avail = String(ldOffer?.availability || '');
        const inStock = /InStock/i.test(avail) || !/OutOfStock|Stokta Yok|Tükendi/i.test(avail);
        const rawImg = Array.isArray(ld?.image) ? ld.image[0] : ld?.image;
        const imgUrl = (typeof rawImg === 'string' ? rawImg : rawImg?.url)
          || html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)?.[1]
          || extractSelfHealingImage(html)
          || null;
        const rawBrand = ld?.brand?.name ? decodeEntities(String(ld.brand.name)).trim() : null;
        return {
          site: this.id,
          siteName: this.name,
          url: String(url).split('?')[0],
          title,
          brand: (rawBrand && !/jumbum/i.test(rawBrand) ? rawBrand : null) || gercekMarkaBul(null, title) || null,
          modelCode: ld?.sku || ld?.model || null,
          barcode: ld?.gtin13 || ld?.gtin || null,
          color: dominantColor(title),
          listPrice: null,
          sellingPrice,
          currency: String(ldOffer?.priceCurrency || 'TRY').toUpperCase(),
          inStock,
          seller: null,
          image: imgUrl ? absUrl(base, imgUrl) : null,
          campaigns: [],
          shipping: kargoCikar(html, this.id),
        };
      },
    };
  })(),
  // 2026-12-31 (3. grup): Kullanıcı tarafından eklenen 6 yeni TR 3D / Filament / Elektronik mağazası
  wooSite({
    id: '3dmakers',
    name: '3D Makers',
    hosts: ['3dmakers.com.tr', 'www.3dmakers.com.tr'],
    base: 'https://3dmakers.com.tr',
  }),
  ideasoftKlasikSite({
    id: 'birfigurum',
    name: 'Birfigurum',
    hosts: ['birfigurum.com', 'www.birfigurum.com'],
    base: 'https://www.birfigurum.com',
    aramaYolu: '/arama/',
  }),
  ideasoftKlasikSite({
    id: 'robiduck',
    name: 'Robiduck',
    hosts: ['robiduck.com', 'www.robiduck.com'],
    base: 'https://www.robiduck.com',
    aramaYolu: '/arama/',
  }),
  ikasSite({
    id: 'teknodiyar',
    name: 'Teknodiyar',
    hosts: ['teknodiyar.com', 'www.teknodiyar.com'],
    base: 'https://teknodiyar.com',
  }),
  // Tulpar Mekanik (Next.js App Router — /search?q= + /product/<slug> JSON-LD Product)
  (() => {
    const base = 'https://www.tulparmekanik.com';
    return {
      id: 'tulparmekanik',
      name: 'Tulpar Mekanik',
      hosts: ['tulparmekanik.com', 'www.tulparmekanik.com'],
      isProductUrl(url) {
        return /^\/product\/[a-z0-9-]+/i.test(url.pathname);
      },
      searchUrl(q) {
        return `${base}/search?q=${encodeURIComponent(q)}`;
      },
      async searchProducts(query, ctx, opts = {}) {
        const r = await fetchPage(this.searchUrl(query), { site: this.id, purpose: 'arama', fresh: !!opts?.fresh });
        ctx.spend += r.requestsSpent;
        if (r.status >= 400 || !r.body) return [];
        const gorulen = new Map();
        const html = String(r.body);
        const re = /<a[^>]+href="(\/product\/[^"?#]+)"[^>]*>\s*<h3[^>]*>([\s\S]{3,240}?)<\/h3>/gi;
        const eslesmeler = [...html.matchAll(re)];
        for (let i = 0; i < eslesmeler.length; i++) {
          const m = eslesmeler[i];
          const url = absUrl(base, m[1]);
          if (!url || gorulen.has(url)) continue;
          const title = decodeEntities(m[2].replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
          if (!title) continue;
          const bitis = eslesmeler[i + 1] ? eslesmeler[i + 1].index : Math.min(html.length, m.index + 18000);
          const onKart = html.slice(Math.max(0, m.index - 2200), m.index);
          const kart = html.slice(m.index, bitis);
          const pM = kart.match(/>([\d.]+(?:,\d{1,2})?)\s*(?:<!--\s*-->\s*)?<span[^>]*>\s*TL\s*<\/span>/i)
            || kart.match(/>([\d.]+(?:,\d{2})?)\s*(?:TL|₺)/i);
          const price = pM ? parseNum(pM[1]) : null;
          const imgM = onKart.match(/src="(\/api\/upload-image\/[^"]+|\/uploads\/[^"]+)"/i);
          const stoktaYok = />\s*(?:Tükendi|Stokta\s*yok)\s*</i.test(onKart + kart);
          const stoktaVar = />\s*Stokta\s*var\s*</i.test(onKart + kart);
          gorulen.set(url, {
            title,
            url,
            ...(price > 0 ? { price } : {}),
            brand: gercekMarkaBul(null, title) || null,
            color: dominantColor(title),
            ...(imgM ? { image: absUrl(base, imgM[1]) } : {}),
            ...(stoktaYok ? { inStock: false } : (stoktaVar ? { inStock: true } : {})),
          });
        }
        return [...gorulen.values()]
          .sort((a, b) => (a.inStock === false ? 1 : 0) - (b.inStock === false ? 1 : 0))
          .slice(0, 30);
      },
      async getProduct(url, ctx, opts = {}) {
        const r = await fetchPage(url, { site: this.id, purpose: 'urun', fresh: !!opts?.fresh });
        ctx.spend += r.requestsSpent;
        const html = r.body || '';
        if (r.status >= 400 || !html) throw new Error(`HTTP ${r.status}`);
        const ld = findJsonLdProduct(html);
        const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1]?.replace(/<[^>]+>/g, ' ');
        const title = decodeEntities(String(ld?.name || h1 || '').replace(/\s+/g, ' ').trim());
        if (!title) throw new Error('Tulpar Mekanik ürün başlığı bulunamadı.');
        const ldOffer = Array.isArray(ld?.offers) ? ld.offers[0] : ld?.offers;
        const sellingPrice = enSayi(ldOffer?.price ?? ldOffer?.lowPrice) || extractSelfHealingPrice(html)?.fiyat || null;
        if (!(sellingPrice > 0)) throw new Error('Tulpar Mekanik ürün fiyatı bulunamadı.');
        const avail = String(ldOffer?.availability || '');
        const inStock = /InStock/i.test(avail) || !/OutOfStock|SoldOut|Tükendi|Stokta Yok/i.test(avail);
        const rawImg = Array.isArray(ld?.image) ? ld.image[0] : ld?.image;
        const imgUrl = (typeof rawImg === 'string' ? rawImg : rawImg?.url)
          || html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)?.[1]
          || extractSelfHealingImage(html)
          || null;
        const rawBrand = ld?.brand?.name ? decodeEntities(String(ld.brand.name)).trim() : null;
        return {
          site: this.id,
          siteName: this.name,
          url: String(url).split('?')[0],
          title,
          brand: (rawBrand && !/tulpar\s*mekanik/i.test(rawBrand) ? rawBrand : null) || gercekMarkaBul(null, title) || null,
          modelCode: ld?.sku || ld?.mpn || null,
          barcode: ld?.gtin13 || ld?.gtin || null,
          color: dominantColor(title),
          listPrice: null,
          sellingPrice,
          currency: String(ldOffer?.priceCurrency || 'TRY').toUpperCase(),
          inStock,
          seller: null,
          image: imgUrl ? absUrl(base, imgUrl) : null,
          campaigns: [],
          shipping: kargoCikar(html, this.id),
        };
      },
    };
  })(),
  // Hobitronik (Wesiva — /search?q= + .ecom-product-card + JSON-LD @graph Product)
  (() => {
    const base = 'https://hobitronik.com';
    return {
      id: 'hobitronik',
      name: 'Hobitronik',
      hosts: ['hobitronik.com', 'www.hobitronik.com'],
      isProductUrl(url) {
        const p = url.pathname;
        if (/^\/(search|account|cart|checkout|payment|order-tracking|currency-switch|assets|sitemap|blog|iletisim|hakkimizda|llms\.txt)/i.test(p)) return false;
        return p.length > 4 && p.split('/').filter(Boolean).length === 1;
      },
      searchUrl(q) {
        return `${base}/search?q=${encodeURIComponent(q)}`;
      },
      async searchProducts(query, ctx, opts = {}) {
        const r = await fetchPage(this.searchUrl(query), { site: this.id, purpose: 'arama', fresh: !!opts?.fresh });
        ctx.spend += r.requestsSpent;
        if (r.status >= 400 || !r.body) return [];
        const gorulen = new Map();
        for (const blok of String(r.body).split(/<div class="ecom-product-card\b/i).slice(1)) {
          const kart = blok.slice(0, 6000);
          const linkM = kart.match(/<div class="ecom-product-title">\s*<a[^>]+href="([^"]+)"[^>]*>([\s\S]{3,240}?)<\/a>/i);
          if (!linkM) continue;
          const url = absUrl(base, linkM[1]).split('?')[0];
          if (!url || gorulen.has(url)) continue;
          const title = decodeEntities(linkM[2].replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
          if (!title) continue;
          const pM = kart.match(/class="ecom-product-price"[^>]*>\s*([\d.,]+)\s*(?:TL|₺)/i);
          const price = pM ? parseNum(pM[1]) : null;
          const imgM = kart.match(/<img[^>]+src="([^"]+\/assets\/uploads\/[^"]+)"/i);
          const stoktaYok = /Tükendi|Stokta\s*Yok/i.test(kart) && !/Sepete\s*Ekle/i.test(kart);
          gorulen.set(url, {
            title,
            url,
            ...(price > 0 ? { price } : {}),
            brand: gercekMarkaBul(null, title) || null,
            color: dominantColor(title),
            ...(imgM ? { image: absUrl(base, imgM[1]) } : {}),
            inStock: !stoktaYok,
          });
        }
        return [...gorulen.values()]
          .sort((a, b) => (a.inStock === false ? 1 : 0) - (b.inStock === false ? 1 : 0))
          .slice(0, 30);
      },
      async getProduct(url, ctx, opts = {}) {
        const r = await fetchPage(url, { site: this.id, purpose: 'urun', fresh: !!opts?.fresh });
        ctx.spend += r.requestsSpent;
        const html = r.body || '';
        if (r.status >= 400 || !html) throw new Error(`HTTP ${r.status}`);
        const ld = findJsonLdProduct(html);
        const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1]?.replace(/<[^>]+>/g, ' ');
        const title = decodeEntities(String(ld?.name || h1 || '').replace(/\s+/g, ' ').trim());
        if (!title) throw new Error('Hobitronik ürün başlığı bulunamadı.');
        const ldOffer = Array.isArray(ld?.offers) ? ld.offers[0] : ld?.offers;
        const sellingPrice = enSayi(ldOffer?.price ?? ldOffer?.lowPrice) || extractSelfHealingPrice(html)?.fiyat || null;
        if (!(sellingPrice > 0)) throw new Error('Hobitronik ürün fiyatı bulunamadı.');
        const avail = String(ldOffer?.availability || '');
        const inStock = /InStock/i.test(avail) || !/OutOfStock|SoldOut|Tükendi|Stokta Yok/i.test(avail);
        const rawImg = Array.isArray(ld?.image) ? ld.image[0] : ld?.image;
        const imgUrl = (typeof rawImg === 'string' ? rawImg : rawImg?.url)
          || html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)?.[1]
          || extractSelfHealingImage(html)
          || null;
        const rawBrand = ld?.brand?.name ? decodeEntities(String(ld.brand.name)).trim() : null;
        return {
          site: this.id,
          siteName: this.name,
          url: String(url).split('?')[0],
          title,
          brand: (rawBrand && !/hobitronik/i.test(rawBrand) ? rawBrand : null) || gercekMarkaBul(null, title) || null,
          modelCode: ld?.sku || ld?.mpn || null,
          barcode: ld?.gtin13 || ld?.gtin || null,
          color: dominantColor(title),
          listPrice: null,
          sellingPrice,
          currency: String(ldOffer?.priceCurrency || 'TRY').toUpperCase(),
          inStock,
          seller: null,
          image: imgUrl ? absUrl(base, imgUrl) : null,
          campaigns: [],
          shipping: kargoCikar(html, this.id),
        };
      },
    };
  })(),
];
