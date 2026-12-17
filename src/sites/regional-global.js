/**
 * Bölgesel küresel adaptörler: Rusya (RUB) ve Çin (CNY).
 * Her adaptör resmi mağaza / pazaryeri yapısına göre gerçek HTTP + HTML/JSON-LD
 * ayrıştırması yapar; anti-bot/CAPTCHA veya fiyatsız vitrin sayfalarında fiyat
 * uydurmaz, açık hata veya stok-yok/vitrin durumu döndürür.
 */

import { fetchPage } from '../scraper.js';
import {
  decodeEntities,
  dominantColor,
  fiyatCikar,
  findJsonLdProduct,
  stripTags,
} from '../util.js';
import { kargoCikar } from '../kargo.js';
import { htmlEngelKontrol, perakendeciAdaptor, teklifBilgisi } from './retail-global.js';

function metaTag(html, prop) {
  const esc = prop.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = String(html || '').match(new RegExp(`<meta[^>]+(?:property|name)=["']${esc}["'][^>]+content=["']([^"']+)["']`, 'i'))
    || String(html || '').match(new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${esc}["']`, 'i'));
  return m ? decodeEntities(m[1]).trim() : null;
}

const BOT_DUVAR_RE = /showcaptcha|risk_handler|login\.taobao\.com|login\.tmall\.com|sec\.1688\.com|baxia|__cf_chl|verify\s*you\s*are\s*human|доступ\s*ограничен|подозрительная\s*активность|подтвердите,\s*что\s*вы\s*не\s*робот/i;

function mutlak(href, origin) {
  if (!href) return null;
  if (/^https?:\/\//i.test(href)) return href;
  if (href.startsWith('//')) return 'https:' + href;
  return origin + (href.startsWith('/') ? '' : '/') + href;
}

function engelKontrolGenis(html, finalUrl, ad) {
  htmlEngelKontrol(html, ad);
  if (BOT_DUVAR_RE.test(String(finalUrl || '')) || BOT_DUVAR_RE.test(String(html || '').slice(0, 6000))) {
    throw new Error(`${ad} bot koruması / CAPTCHA veya giriş duvarı döndürdü`);
  }
}

async function sayfaCek(url, { id, name, charset = 'utf-8', purpose = 'urun', fresh = false, ctx }) {
  if (charset && charset !== 'utf-8') {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(15000),
      headers: {
        'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        'accept-language': 'ru-RU,ru;q=0.9,en;q=0.8',
      },
    });
    if (!res.ok) throw new Error(`${name} HTTP ${res.status} döndürdü`);
    const buf = Buffer.from(await res.arrayBuffer());
    return { body: new TextDecoder(charset).decode(buf), finalUrl: res.url || url };
  }
  const r = await fetchPage(url, { site: id, purpose, fresh });
  if (ctx) ctx.spend = (ctx.spend || 0) + (r.requestsSpent || 0);
  return { body: r.body || '', finalUrl: r.url || url };
}

function fiyatHtmlOku(html, currency, fiyatReListe = []) {
  const ip = html.match(/itemprop=["']price["'][^>]*content=["']([^"']+)["']/i)
    || html.match(/content=["']([^"']+)["'][^>]*itemprop=["']price["']/i);
  if (ip) {
    const p = fiyatCikar(ip[1], currency);
    if (p != null && p > 0) return p;
  }
  const og = metaTag(html, 'product:price:amount') || metaTag(html, 'og:price:amount');
  if (og) {
    const p = fiyatCikar(og, currency);
    if (p != null && p > 0) return p;
  }
  for (const re of fiyatReListe) {
    const m = html.match(re);
    if (m) {
      const p = fiyatCikar(m[1] || m[0], currency);
      if (p != null && p > 0) return p;
    }
  }
  return null;
}

/** Ortak bölgesel HTML mağaza / pazaryeri adaptörü (RU Bitrix/Webasyst/Tilda ve CN portalları). */
function bolgeselHtmlAdaptor(cfg) {
  const {
    id,
    name,
    market,
    currency,
    origin,
    hosts,
    searchPath,
    productPathRe,
    linkRe,
    skipLinkRe,
    matchesUrl,
    charset = 'utf-8',
    fiyatReListe = [],
    defaultBrand = null,
    varsayilanKat = 'genel',
  } = cfg;

  return {
    id,
    name,
    market,
    currency,
    hosts,
    ...(matchesUrl ? { matchesUrl } : {}),

    isProductUrl(url) {
      return productPathRe.test(url.pathname) || (cfg.productHostRe ? cfg.productHostRe.test(url.hostname) : false);
    },

    searchUrl: cfg.searchUrl || ((q) => origin + searchPath.replace('{q}', encodeURIComponent(q))),

    async searchProducts(query, ctx) {
      const hedef = this.searchUrl(query);
      const { body: html, finalUrl } = await sayfaCek(hedef, { id, name, charset, purpose: 'arama', ctx });
      engelKontrolGenis(html, finalUrl, name);
      if (!linkRe) return [];
      const goruldu = new Set();
      const sonuclar = [];
      let m;
      const re = new RegExp(linkRe.source, linkRe.flags.includes('g') ? linkRe.flags : linkRe.flags + 'g');
      while ((m = re.exec(html))) {
        const rawHref = (m[1] || '').split('#')[0];
        if (!rawHref) continue;
        if (skipLinkRe && skipLinkRe.test(rawHref)) continue;
        const u = mutlak(rawHref, origin);
        if (!u || goruldu.has(u)) continue;
        goruldu.add(u);

        // Kart başlığı: yakındaki <a ...>...</a> metni / title / alt, yoksa okunabilir URL slug'ı
        let baslik = '';
        const openIdx = html.lastIndexOf('<a', m.index);
        const closeIdx = openIdx >= 0 ? html.indexOf('</a>', m.index) : -1;
        if (openIdx >= 0 && closeIdx > m.index && closeIdx - openIdx < 3200) {
          const anchorHtml = html.slice(openIdx, closeIdx + 4);
          const attrM = anchorHtml.match(/\b(?:title|aria-label|alt)=["']([^"']{3,200})["']/i);
          const icMetin = decodeEntities(stripTags(anchorHtml)).replace(/\s+/g, ' ').trim();
          baslik = (icMetin.length >= 4 && !/^(подробнее|купить|в\s*корзину|more|buy)$/i.test(icMetin))
            ? icMetin
            : decodeEntities(attrM?.[1] || '').trim();
        }
        if (!baslik || baslik.length < 3) {
          try {
            const parcalar = decodeURIComponent(new URL(u).pathname).split('/').filter(Boolean);
            const son = parcalar.findLast(p => !/^\d+$/.test(p) && !/^(catalog|tov|product)$/i.test(p)) || parcalar.at(-1) || '';
            baslik = son.replace(/\.(html?|php)$/i, '').replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim();
          } catch {}
        }
        if (!baslik || baslik.length < 2) continue;

        let kartFiyat = null;
        if (fiyatReListe.length) {
          const kartBlok = html.slice(Math.max(0, m.index - 150), m.index + 1500);
          for (const fre of fiyatReListe) {
            const fm = kartBlok.match(fre);
            if (fm) {
              const p = fiyatCikar(fm[1] || fm[0], currency);
              if (p != null && p > 0) { kartFiyat = p; break; }
            }
          }
        }

        sonuclar.push({
          title: baslik,
          url: u,
          price: kartFiyat,
          paraBirimi: currency,
          currency,
          ...(defaultBrand ? { brand: defaultBrand } : {}),
          titleHint: baslik,
          priceHint: kartFiyat,
          imageHint: null,
        });
        if (sonuclar.length >= 24) break;
      }
      return sonuclar;
    },

    async getProduct(url, ctx, opts = {}) {
      const { body: html, finalUrl } = await sayfaCek(url, { id, name, charset, purpose: 'urun', fresh: !!opts.fresh, ctx });
      engelKontrolGenis(html, finalUrl, name);

      const ld = findJsonLdProduct(html);
      const teklif = ld ? teklifBilgisi(ld, currency) : { sellingPrice: null, currency, inStock: true };

      let sellingPrice = teklif.sellingPrice;
      if (sellingPrice == null) {
        sellingPrice = fiyatHtmlOku(html, currency, fiyatReListe);
      }

      const title = decodeEntities(
        ld?.name
        || metaTag(html, 'og:title')
        || stripTags((html.match(/<h1[^>]*>([\s\S]{1,200}?)<\/h1>/i) || [])[1] || '')
        || stripTags((html.match(/<title[^>]*>([^<]+)<\/title>/i) || [])[1] || ''),
      ).trim() || null;

      let gorsel = ld?.image
        ? (Array.isArray(ld.image) ? ld.image[0] : (ld.image?.url || ld.image))
        : (metaTag(html, 'og:image') || null);
      if (typeof gorsel === 'string' && gorsel.startsWith('//')) gorsel = 'https:' + gorsel;

      const stokDisiBtn = /class=["'][^"']*(?:out-of-stock|unavailable|no-stock)[^"']*["'][^>]*>\s*(?:нет\s*в\s*наличии|out\s*of\s*stock|sold\s*out)/i.test(html)
        || /<meta[^>]+availability[^>]+content=["'][^"']*OutOfStock/i.test(html);
      const inStock = sellingPrice != null && teklif.inStock && !stokDisiBtn;

      return {
        site: id,
        siteName: name,
        market,
        url,
        title,
        brand: (typeof ld?.brand === 'string' ? ld.brand : ld?.brand?.name) || defaultBrand,
        modelCode: ld?.sku || ld?.mpn || null,
        barcode: ld?.gtin13 || ld?.gtin || null,
        color: dominantColor(title),
        listPrice: null,
        sellingPrice,
        currency: teklif.currency || currency,
        inStock,
        ...(sellingPrice == null ? { stockNote: 'Fiyat veya stok bilgisi mağazada bulunamadı' } : {}),
        seller: name,
        image: gorsel || null,
        campaigns: [],
        shipping: kargoCikar(html, id, { currency }),
        category: varsayilanKat,
      };
    },
  };
}

// ===========================================================================
// 🇨🇳 SUNLU China (sunlu.com/zh-cn — Nuxt SSR)
// ===========================================================================
const sunluCn = {
  id: 'sunlu_cn',
  name: 'SUNLU (CN)',
  market: 'cn',
  currency: 'CNY',
  hosts: ['sunlu.com', 'www.sunlu.com'],
  matchesUrl(u) {
    return /^\/zh-cn(?:\/|$)/i.test(u.pathname);
  },
  isProductUrl(url) {
    return /^\/zh-cn\/products\/[a-z0-9-]+/i.test(url.pathname);
  },
  searchUrl(q) {
    return `https://www.sunlu.com/zh-cn/search?q=${encodeURIComponent(q)}`;
  },
  async searchProducts(query, ctx) {
    const r = await fetchPage(this.searchUrl(query), { site: this.id, purpose: 'arama' });
    ctx.spend += r.requestsSpent || 0;
    const html = r.body || '';
    engelKontrolGenis(html, r.url, this.name);

    const slugBaslik = (u) => {
      try {
        const s = decodeURIComponent(new URL(u).pathname).split('/').filter(Boolean).pop() || '';
        return s.replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim() || 'SUNLU Product';
      } catch {
        return 'SUNLU Product';
      }
    };
    const goruldu = new Set();
    const out = [];
    for (const m of html.matchAll(/href=["']((?:https:\/\/www\.sunlu\.com)?\/zh-cn\/products\/[a-z0-9-]+)["']/gi)) {
      const u = mutlak(m[1], 'https://www.sunlu.com');
      if (u && !goruldu.has(u)) {
        goruldu.add(u);
        const bas = slugBaslik(u);
        out.push({ title: bas, url: u, price: null, paraBirimi: 'CNY', brand: 'SUNLU', titleHint: bas, priceHint: null, imageHint: null });
      }
      if (out.length >= 24) break;
    }

    // Nuxt SSR verisindeki slug adaylarını da tara (kartlar JS ile basıldığında yedek)
    if (out.length < 8) {
      const nuxtM = html.match(/<script[^>]*id="__NUXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
      if (nuxtM) {
        try {
          const arr = JSON.parse(nuxtM[1]);
          const qKelimeler = String(query || '').toLowerCase().split(/\s+/).filter(Boolean);
          for (const item of arr) {
            if (typeof item === 'string' && /^[a-z0-9]+-[a-z0-9-]{3,}$/.test(item)
              && !/banner|news|policy|privacy|terms|contact|about|icon|logo/i.test(item)
              && qKelimeler.some(k => item.includes(k))) {
              const u = `https://www.sunlu.com/zh-cn/products/${item}`;
              if (!goruldu.has(u)) {
                goruldu.add(u);
                const bas = slugBaslik(u);
                out.push({ title: bas, url: u, price: null, paraBirimi: 'CNY', brand: 'SUNLU', titleHint: bas, priceHint: null, imageHint: null });
                if (out.length >= 24) break;
              }
            }
          }
        } catch { /* Nuxt parse opsiyonel */ }
      }
    }
    return out;
  },
  async getProduct(url, ctx, opts = {}) {
    const r = await fetchPage(url, { site: this.id, purpose: 'urun', fresh: !!opts.fresh });
    ctx.spend += r.requestsSpent || 0;
    const html = r.body || '';
    engelKontrolGenis(html, r.url, this.name);

    const ld = findJsonLdProduct(html);
    const teklif = ld ? teklifBilgisi(ld, 'CNY') : { sellingPrice: null, currency: 'CNY', inStock: true };
    let sellingPrice = teklif.sellingPrice;
    if (sellingPrice == null) {
      sellingPrice = fiyatHtmlOku(html, 'CNY', [/¥\s*([\d,.]+)/, /￥\s*([\d,.]+)/, /([\d,.]+)\s*(?:元|RMB|CNY)/i]);
    }
    const title = decodeEntities(
      ld?.name || metaTag(html, 'og:title') || stripTags((html.match(/<title[^>]*>([^<]+)<\/title>/i) || [])[1] || ''),
    ).replace(/\s*\|\s*SUNLU.*$/i, '').trim() || null;
    const imgM = html.match(/https:\/\/media\.sunlu\.com\/prod\/[^"'\s]+\.(?:jpg|jpeg|png|webp)/i);

    return {
      site: this.id,
      siteName: this.name,
      market: this.market,
      url,
      title,
      brand: 'SUNLU',
      modelCode: ld?.sku || ld?.mpn || null,
      barcode: ld?.gtin13 || ld?.gtin || null,
      color: dominantColor(title),
      listPrice: null,
      sellingPrice,
      currency: teklif.currency || 'CNY',
      inStock: sellingPrice != null && teklif.inStock,
      ...(sellingPrice == null ? { stockNote: 'SUNLU CN vitrin sayfası (resmî satış Tmall/bayi üzerinden)' } : {}),
      seller: this.name,
      image: metaTag(html, 'og:image') || (imgM ? imgM[0] : null),
      campaigns: [],
      shipping: kargoCikar(html, this.id, { currency: 'CNY' }),
      category: 'filament',
    };
  },
};

// ===========================================================================
// 🇨🇳 Çin Adaptörleri (esunchina, bambulab_cn, 1688, taobao, jd, tmall)
// ===========================================================================
const cinSiteleri = [
  sunluCn,
  perakendeciAdaptor({
    id: 'esunchina_cn',
    name: 'eSUN China',
    market: 'cn',
    currency: 'CNY',
    origin: 'https://www.esunchina.net',
    hosts: ['esunchina.net', 'www.esunchina.net'],
    searchPath: '/?s={q}',
    productPathRe: /^\/[a-z0-9-]+-product\/?$/i,
    linkRe: /href=["']\s*((?:https:\/\/www\.esunchina\.net)?\/[a-z0-9-]+-product\/?)["']/gi,
    skipLinkRe: /\/(?:wp-|filaments|news|about)\b/i,
  }),
  bolgeselHtmlAdaptor({
    id: 'bambulab_cn',
    name: 'Bambu Lab (CN)',
    market: 'cn',
    currency: 'CNY',
    origin: 'https://bambulab.com',
    hosts: ['bambulab.com', 'www.bambulab.com', 'cn.store.bambulab.com'],
    matchesUrl: (u) => /bambulab\.com$/i.test(u.hostname) && (u.hostname.startsWith('cn.') || /^\/zh(?:\/|$)/i.test(u.pathname)),
    searchPath: '/zh/search?keyword={q}',
    productPathRe: /^\/zh\/(?:[a-z0-9-]+\/)*(?:a1|p1|x1|h2|filament|products)\b/i,
    linkRe: /href=["']((?:https:\/\/bambulab\.com)?\/zh\/(?:a1|p1|x1|h2|filament|products)[^"']*)["']/gi,
    defaultBrand: 'Bambu Lab',
  }),
  bolgeselHtmlAdaptor({
    id: 'alibaba1688_cn',
    name: '1688.com (Alibaba CN)',
    market: 'cn',
    currency: 'CNY',
    origin: 'https://s.1688.com',
    hosts: ['air.1688.com', 's.1688.com', 'detail.1688.com', 'www.1688.com', '1688.com'],
    searchPath: '/selloffer/offer_search.htm?keywords={q}',
    productPathRe: /\/offer\/\d+\.html/i,
    productHostRe: /^detail\.1688\.com$/i,
    linkRe: /href=["']((?:https?:)?\/\/detail\.1688\.com\/offer\/\d+\.html[^"']*)["']/gi,
  }),
  bolgeselHtmlAdaptor({
    id: 'taobao_cn',
    name: 'Taobao (CN)',
    market: 'cn',
    currency: 'CNY',
    origin: 'https://s.taobao.com',
    hosts: ['taobao.com', 'www.taobao.com', 's.taobao.com', 'item.taobao.com'],
    searchPath: '/search?q={q}',
    productPathRe: /\/item\.htm/i,
    productHostRe: /^item\.taobao\.com$/i,
    linkRe: /href=["']((?:https?:)?\/\/item\.taobao\.com\/item\.htm[^"']*)["']/gi,
  }),
  bolgeselHtmlAdaptor({
    id: 'jd_cn',
    name: 'JD.com (京东)',
    market: 'cn',
    currency: 'CNY',
    origin: 'https://search.jd.com',
    hosts: ['jd.com', 'www.jd.com', 'global.jd.com', 'search.jd.com', 'item.jd.com'],
    searchPath: '/Search?keyword={q}',
    productPathRe: /^\/\d+\.html$/i,
    productHostRe: /^item\.jd\.com$/i,
    linkRe: /href=["']((?:https?:)?\/\/item\.jd\.com\/\d+\.html[^"']*)["']/gi,
  }),
  bolgeselHtmlAdaptor({
    id: 'tmall_cn',
    name: 'Tmall (天猫)',
    market: 'cn',
    currency: 'CNY',
    origin: 'https://list.tmall.com',
    hosts: ['tmall.com', 'www.tmall.com', 'list.tmall.com', 'detail.tmall.com'],
    searchPath: '/search_product.htm?q={q}',
    productPathRe: /\/item\.htm/i,
    productHostRe: /^detail\.tmall\.com$/i,
    linkRe: /href=["']((?:https?:)?\/\/detail\.tmall\.com\/item\.htm[^"']*)["']/gi,
  }),
];

// ===========================================================================
// 🇷🇺 Rusya Adaptörleri (Bitrix, Webasyst, Tilda, CP1251, Pazaryerleri — RUB)
// ===========================================================================
const rusyaSiteleri = [
  bolgeselHtmlAdaptor({
    id: 'kremen_ru',
    name: 'KREMEN.ru',
    market: 'ru',
    currency: 'RUB',
    origin: 'https://kremen.ru',
    hosts: ['kremen.ru', 'www.kremen.ru'],
    searchPath: '/search/?q={q}',
    productPathRe: /^\/catalog\/3dpechat\/(?:[^/]+\/){2,}[^/]+\/?$/i,
    linkRe: /href=["']((?:https:\/\/kremen\.ru)?\/catalog\/3dpechat\/(?:[^/"']+\/){2,}[^/"']+\/?)["']/gi,
    skipLinkRe: /\/(?:filter|compare)\b/i,
    fiyatReListe: [/([\d\s\u00a0]{2,10})\s*(?:₽|руб\.?)/i],
  }),
  bolgeselHtmlAdaptor({
    id: 'esun_ru',
    name: 'eSUN Russia',
    market: 'ru',
    currency: 'RUB',
    origin: 'https://esun-3d.ru',
    hosts: ['esun-3d.ru', 'www.esun-3d.ru'],
    searchPath: '/catalog/?q={q}',
    productPathRe: /^\/catalog\/[a-z0-9_-]+\/\d+\/?$/i,
    linkRe: /href=["']((?:https:\/\/esun-3d\.ru)?\/catalog\/[a-z0-9_-]+\/\d+\/?(?:\?oid=\d+)?)["']/gi,
    skipLinkRe: /\/compare\b/i,
    defaultBrand: 'eSUN',
    fiyatReListe: [/<span[^>]*class=["']values_wrapper["'][^>]*>([\d\s\u00a0.,]+)\s*(?:₽|руб\.?|р\.)/i, /([\d\s\u00a0]{2,10})\s*(?:₽|руб\.?)/i],
  }),
  bolgeselHtmlAdaptor({
    id: 'bestfilament_ru',
    name: 'Bestfilament',
    market: 'ru',
    currency: 'RUB',
    origin: 'https://bestfilament.ru',
    hosts: ['bestfilament.ru', 'www.bestfilament.ru'],
    searchPath: '/search/?query={q}',
    productPathRe: /^\/[a-z0-9-]+-(?:\d+(?:\.\d+)?-[a-z0-9-]+|kg-[a-z0-9-]+)\/?$/i,
    linkRe: /href=["']((?:https:\/\/bestfilament\.ru)?\/[a-z0-9-]+-\d+(?:\.\d+)?-[a-z0-9-]+\/?)["']/gi,
    skipLinkRe: /\/(?:category|blog|oplata|dlya-|search)\b/i,
    defaultBrand: 'Bestfilament',
    fiyatReListe: [/data-price=["'](\d+(?:\.\d+)?)["']/i, /([\d\s\u00a0]{2,10})\s*(?:₽|руб\.?)/i],
  }),
  bolgeselHtmlAdaptor({
    id: 'cartridge_ru',
    name: 'CARTRIDGE.RU',
    market: 'ru',
    currency: 'RUB',
    origin: 'https://cartridge.ru',
    hosts: ['cartridge.ru', 'www.cartridge.ru'],
    searchPath: '/catalog/search.php?q={q}',
    productPathRe: /^\/catalog\/(?:[^/]+\/){2,}[^/]+\/?$/i,
    linkRe: /href=["']((?:https:\/\/cartridge\.ru)?\/catalog\/[^"']*plastik[^"']*\/[a-z0-9_-]+\/?)["']/gi,
    skipLinkRe: /\/(?:filter|compare)\b/i,
    fiyatReListe: [/([\d\s\u00a0]{2,10})\s*(?:₽|руб\.?|р\.)/i],
  }),
  bolgeselHtmlAdaptor({
    id: 'greenplastik_ru',
    name: 'Green PLAST',
    market: 'ru',
    currency: 'RUB',
    origin: 'https://greenplastik.ru',
    hosts: ['greenplastik.ru', 'www.greenplastik.ru'],
    searchPath: '/{q}',
    productPathRe: /^\/(?:pla|petg|abs|tpu|tproduct)\b/i,
    linkRe: /href=["']((?:https:\/\/greenplastik\.ru)?\/(?:pla|petg|abs|tpu|tproduct)[^"']*)["']/gi,
    defaultBrand: 'Green PLAST',
    fiyatReListe: [/([\d\s\u00a0]{2,10})\s*(?:₽|руб\.?)/i],
    searchUrl(q) {
      const m = String(q || '').toLowerCase().match(/\b(pla|petg|abs|tpu)\b/);
      return m ? `https://greenplastik.ru/${m[1]}` : 'https://greenplastik.ru/pla';
    },
  }),
  bolgeselHtmlAdaptor({
    id: 'filamentarno_ru',
    name: 'Filamentarno!',
    market: 'ru',
    currency: 'RUB',
    origin: 'https://filamentarno.ru',
    hosts: ['filamentarno.ru', 'www.filamentarno.ru'],
    charset: 'windows-1251',
    searchPath: '/catalog.html?search={q}',
    productPathRe: /^\/(?:tov_|product_|catalog\/)[^/]+\.html$/i,
    linkRe: /href=["']((?:https:\/\/filamentarno\.ru)?\/?(?:tov_|product_|catalog\/)[^"']+\.html)["']/gi,
    skipLinkRe: /catalog\.html$/i,
    defaultBrand: 'Filamentarno',
    fiyatReListe: [/([\d\s\u00a0]{2,10})\s*(?:₽|руб\.?)/i],
  }),
  bolgeselHtmlAdaptor({
    id: 'aliexpress_ru',
    name: 'AliExpress (RU)',
    market: 'ru',
    currency: 'RUB',
    origin: 'https://aliexpress.ru',
    hosts: ['aliexpress.ru', 'www.aliexpress.ru', 'm.aliexpress.ru'],
    searchPath: '/wholesale?SearchText={q}',
    productPathRe: /^\/item\/\d+\.html/i,
    linkRe: /href=["']((?:https:\/\/aliexpress\.ru)?\/item\/\d+\.html[^"']*)["']/gi,
    fiyatReListe: [/([\d\s\u00a0]{2,10})\s*(?:₽|руб\.?)/i],
  }),
  bolgeselHtmlAdaptor({
    id: 'ozon_ru',
    name: 'Ozon (RU)',
    market: 'ru',
    currency: 'RUB',
    origin: 'https://www.ozon.ru',
    hosts: ['ozon.ru', 'www.ozon.ru'],
    searchPath: '/search/?text={q}',
    productPathRe: /^\/product\/[^/]+/i,
    linkRe: /href=["']((?:https:\/\/www\.ozon\.ru)?\/product\/[^"'?]+)/gi,
    fiyatReListe: [/([\d\s\u00a0]{2,10})\s*(?:₽|руб\.?)/i],
  }),
  bolgeselHtmlAdaptor({
    id: 'wildberries_ru',
    name: 'Wildberries (RU)',
    market: 'ru',
    currency: 'RUB',
    origin: 'https://www.wildberries.ru',
    hosts: ['wildberries.ru', 'www.wildberries.ru'],
    searchPath: '/catalog/0/search.aspx?search={q}',
    productPathRe: /^\/catalog\/\d+\/detail\.aspx/i,
    linkRe: /href=["']((?:https:\/\/www\.wildberries\.ru)?\/catalog\/\d+\/detail\.aspx[^"']*)/gi,
    fiyatReListe: [/([\d\s\u00a0]{2,10})\s*(?:₽|руб\.?)/i],
  }),
  bolgeselHtmlAdaptor({
    id: 'yandex_market_ru',
    name: 'Яндекс Маркет',
    market: 'ru',
    currency: 'RUB',
    origin: 'https://market.yandex.ru',
    hosts: ['market.yandex.ru'],
    searchPath: '/search?text={q}',
    productPathRe: /^\/(?:product--|card\/)[^/]+/i,
    linkRe: /href=["']((?:https:\/\/market\.yandex\.ru)?\/(?:product--|card\/)[^"'?]+)/gi,
    fiyatReListe: [/([\d\s\u00a0]{2,10})\s*(?:₽|руб\.?)/i],
  }),
];

export const regionalGlobalSiteler = [
  ...cinSiteleri,
  ...rusyaSiteleri,
];
