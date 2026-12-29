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

const BOT_DUVAR_RE = /showcaptcha|risk_handler|login\.taobao\.com|login\.tmall\.com|sec\.1688\.com|baxia|rgv587|punish|windvane\.js|__cf_chl|verify\s*you\s*are\s*human|sen\s*robot\s*de[ğg]il\s*misin|robot\s*de[ğg]il\s*misin|smartcaptcha|доступ\s*ограничен|подозрительная\s*активность|подтвердите,\s*что\s*вы\s*не\s*робот|вы\s*не\s*робот/i;

function mutlak(href, origin) {
  if (!href) return null;
  if (/^https?:\/\//i.test(href)) return href;
  if (href.startsWith('//')) return 'https:' + href;
  return origin + (href.startsWith('/') ? '' : '/') + href;
}

function engelKontrolGenis(html, finalUrl, ad) {
  htmlEngelKontrol(html, ad);
  if (BOT_DUVAR_RE.test(String(finalUrl || '')) || BOT_DUVAR_RE.test(String(html || '').slice(0, 48000))) {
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
  (() => {
    const temel = perakendeciAdaptor({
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
    });
    return {
      ...temel,
      async getProduct(url, ctx, opts = {}) {
        const p = await temel.getProduct(url, ctx, opts);
        if (p && p.sellingPrice == null) {
          p.inStock = false;
          p.stockNote = 'eSUN CN katalog/vitrin sayfası (resmî satış Tmall/JD mağazası üzerinden)';
        }
        return p;
      },
    };
  })(),
  {
    id: 'bambulab_cn',
    name: 'Bambu Lab (CN)',
    market: 'cn',
    currency: 'CNY',
    hosts: ['bambulab.com', 'www.bambulab.com', 'bambulab.cn', 'www.bambulab.cn', 'store.bambulab.cn', 'cn.store.bambulab.com'],
    matchesUrl: (u) => /bambulab\.(?:com|cn)$/i.test(u.hostname) && (
      u.hostname.startsWith('store.bambulab.cn')
      || u.hostname.startsWith('cn.')
      || /^\/(?:zh|zh-cn)(?:\/|$)/i.test(u.pathname)
      || /^\/products\//i.test(u.pathname)
    ),
    isProductUrl(url) {
      return /^\/(?:(?:zh|zh-cn)\/)?products\/[a-z0-9-]+/i.test(url.pathname);
    },
    searchUrl(q) {
      return `https://store.bambulab.cn/search?q=${encodeURIComponent(q)}`;
    },
    async searchProducts(query, ctx) {
      const q = String(query || '').toLowerCase();
      const yaziciMi = /\b(?:printer|p1|x1|a1|h2|p3|mini|ams|принтер|打印机)\b/i.test(q);
      const colUrls = yaziciMi
        ? ['https://store.bambulab.cn/collections/3d-printer', 'https://store.bambulab.cn/collections/filament']
        : ['https://store.bambulab.cn/collections/filament', 'https://store.bambulab.cn/collections/3d-printer'];
      const slugs = new Set();
      for (const cu of colUrls) {
        try {
          const r = await fetchPage(cu, { site: 'bambulab_cn', purpose: 'arama' });
          ctx.spend += r.requestsSpent || 0;
          engelKontrolGenis(r.body, cu, 'Bambu Lab (CN)');
          for (const m of String(r.body || '').matchAll(/\/products\/([a-z0-9][a-z0-9-]{1,60})/gi)) {
            slugs.add(m[1].toLowerCase());
          }
        } catch { /* koleksiyon yedek deneme */ }
        if (slugs.size >= 15 && !yaziciMi) break;
      }
      const tokens = q.split(/[^a-z0-9]+/).filter(w => w.length >= 2);
      const tum = [...slugs].map((slug) => ({
        title: `Bambu Lab ${slug.replace(/-/g, ' ').toUpperCase()}`,
        url: `https://store.bambulab.cn/products/${slug}`,
        price: null,
        paraBirimi: 'CNY',
        brand: 'Bambu Lab',
      }));
      const eslesen = tum.filter(x => tokens.some(t => x.url.includes(t)));
      return (eslesen.length ? eslesen : tum).slice(0, 20);
    },
    async getProduct(url, ctx, opts = {}) {
      let hedef = String(url || '');
      try {
        const u = new URL(hedef);
        if (!u.hostname.includes('store.bambulab.cn') && /\/products\/([a-z0-9-]+)/i.test(u.pathname)) {
          hedef = `https://store.bambulab.cn/products/${RegExp.$1}`;
        }
      } catch {}
      const { body: html, finalUrl } = await sayfaCek(hedef, { id: 'bambulab_cn', name: 'Bambu Lab (CN)', purpose: 'urun', fresh: !!opts.fresh, ctx });
      engelKontrolGenis(html, finalUrl, 'Bambu Lab (CN)');
      const ld = findJsonLdProduct(html);
      const teklif = ld ? teklifBilgisi(ld, 'CNY') : { sellingPrice: null, currency: 'CNY', inStock: true };
      let sellingPrice = teklif.sellingPrice;
      if (sellingPrice == null) {
        sellingPrice = fiyatHtmlOku(html, 'CNY', [/¥\s*([\d,.]+)/, /￥\s*([\d,.]+)/, /"price"\s*:\s*([\d.]+)/]);
      }
      const title = decodeEntities(
        ld?.name
        || metaTag(html, 'og:title')
        || stripTags((html.match(/<title[^>]*>([^<]+)<\/title>/i) || [])[1] || ''),
      ).replace(/\s*\|\s*Bambu Lab.*$/i, '').trim() || null;
      const gorsel = (typeof ld?.image === 'string' ? ld.image : (Array.isArray(ld?.image) ? ld.image[0] : ld?.image?.url))
        || metaTag(html, 'og:image')
        || null;
      return {
        site: 'bambulab_cn',
        siteName: 'Bambu Lab (CN)',
        market: 'cn',
        url: hedef,
        title,
        brand: 'Bambu Lab',
        modelCode: ld?.sku || null,
        barcode: ld?.gtin13 || ld?.gtin || null,
        color: dominantColor(title),
        listPrice: null,
        sellingPrice,
        currency: teklif.currency || 'CNY',
        inStock: sellingPrice != null && teklif.inStock,
        seller: 'Bambu Lab (CN)',
        image: gorsel,
        campaigns: [],
        shipping: kargoCikar(html, 'bambulab_cn', { currency: 'CNY' }),
        category: /printer|x1|p1|a1|h2|p3/i.test(hedef) ? 'yazici' : 'filament',
      };
    },
  },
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
    searchPath: '/search/index.php?q={q}',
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
    searchPath: '/catalog/pla_pla/',
    searchUrl(q) {
      const s = String(q || '').toLowerCase();
      if (/\bpetg\b/.test(s)) return 'https://esun-3d.ru/catalog/petg/';
      if (/\babs\b/.test(s)) return 'https://esun-3d.ru/catalog/abs/';
      if (/\bhips\b/.test(s)) return 'https://esun-3d.ru/catalog/hips/';
      if (/\b(tpu|flex)\b/.test(s)) return 'https://esun-3d.ru/catalog/dizaynerskiy/';
      if (/\b(resin|смол)\b/.test(s)) return 'https://esun-3d.ru/catalog/fotopolimernye_smoly/';
      return 'https://esun-3d.ru/catalog/pla_pla/';
    },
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
    searchPath: '/catalog/pla-plastik-dlya-3d-printera/',
    searchUrl(q) {
      const s = String(q || '').toLowerCase();
      if (/\bpetg\b/.test(s)) return 'https://cartridge.ru/catalog/petg-plastik-dlya-3d-printera/';
      if (/\babs\b/.test(s)) return 'https://cartridge.ru/catalog/abs-plastik-dlya-3d-printera/';
      if (/\basa\b/.test(s)) return 'https://cartridge.ru/catalog/asa-plastik-dlya-3d-printera/';
      if (/\btpu\b/.test(s)) return 'https://cartridge.ru/catalog/tpu-plastik-dlya-3d-printera/';
      return 'https://cartridge.ru/catalog/pla-plastik-dlya-3d-printera/';
    },
    productPathRe: /^\/catalog\/(?:pla|petg|abs|asa|tpu|hips|peek|sbs|pp|pa)-plastik-[^/]+\/?$/i,
    linkRe: /href=["']((?:https:\/\/cartridge\.ru)?\/catalog\/(?:pla|petg|abs|asa|tpu|hips|peek|sbs|pp|pa)-plastik-[^/"'?]+\/?)["']/gi,
    skipLinkRe: /\/(?:filter|compare|search)\b|-dlya-3d-printera\/?$/i,
    fiyatReListe: [/([\d\s\u00a0]{2,10})\s*(?:₽|руб\.?|р\.)/i],
  }),
  {
    id: 'greenplastik_ru',
    name: 'Green PLAST',
    market: 'ru',
    currency: 'RUB',
    hosts: ['greenplastik.ru', 'www.greenplastik.ru'],
    isProductUrl(url) {
      return /^\/(?:pla|petg|abs|tpu|tproduct)\b/i.test(url.pathname) || /\/tproduct\//i.test(url.pathname);
    },
    searchUrl(q) {
      const m = String(q || '').toLowerCase().match(/\b(pla|petg|abs|tpu)\b/);
      return m ? `https://greenplastik.ru/${m[1]}` : 'https://greenplastik.ru/pla';
    },
    async _katalogCek(ctx, fresh = false) {
      const apiUrl = 'https://store.tildaapi.com/api/getproductslist/?storepartuid=525124508622&getparts=true&slice=1&size=100';
      const r = await fetchPage(apiUrl, { site: 'greenplastik_ru', purpose: 'arama', fresh });
      if (ctx) ctx.spend = (ctx.spend || 0) + (r.requestsSpent || 0);
      const j = JSON.parse(r.body);
      const parcaAd = new Map((j.parts || []).map(p => [String(p.uid), String(p.title || '').trim()]));
      return (j.products || []).map((p) => {
        let partIds = [];
        try { partIds = JSON.parse(p.partuids || '[]'); } catch {}
        const katAd = partIds.map(id => parcaAd.get(String(id))).filter(Boolean)[0] || '';
        const hamBaslik = decodeEntities(String(p.title || '').trim());
        const title = katAd && !hamBaslik.toUpperCase().includes(katAd.toUpperCase())
          ? `Green PLAST ${katAd} ${hamBaslik}`
          : `Green PLAST ${hamBaslik}`;
        const sellingPrice = Number(p.price) > 0 ? Math.round(Number(p.price) * 100) / 100 : null;
        let gorsel = null;
        try {
          const gal = JSON.parse(p.gallery || '[]');
          gorsel = gal[0]?.img || null;
        } catch {}
        return {
          uid: String(p.uid || ''),
          sku: p.sku || null,
          title,
          url: mutlak(p.url || '/pla', 'https://greenplastik.ru'),
          sellingPrice,
          image: gorsel,
          inStock: sellingPrice != null && (p.quantity === '' || Number(p.quantity) > 0),
        };
      });
    },
    async searchProducts(query, ctx) {
      const urunler = await this._katalogCek(ctx, false);
      const q = String(query || '').toLowerCase();
      const mat = q.match(/\b(pla|petg|abs|tpu)\b/i)?.[1]?.toLowerCase();
      const secili = mat
        ? urunler.filter(u => u.title.toLowerCase().includes(mat) || u.url.toLowerCase().includes(`/${mat}/`))
        : urunler;
      const liste = secili.length ? secili : urunler;
      return liste.slice(0, 24).map(u => ({
        title: u.title,
        url: u.url,
        price: u.sellingPrice,
        paraBirimi: 'RUB',
        currency: 'RUB',
        brand: 'Green PLAST',
        titleHint: u.title,
        priceHint: u.sellingPrice,
        imageHint: u.image,
      }));
    },
    async getProduct(url, ctx, opts = {}) {
      const urunler = await this._katalogCek(ctx, !!opts.fresh);
      const pathStr = (() => { try { return new URL(url).pathname.toLowerCase(); } catch { return String(url || '').toLowerCase(); } })();
      const tUid = pathStr.match(/\/tproduct\/(\d+)-/)?.[1];
      let bulunan = urunler.find(u => u.url.toLowerCase() === String(url || '').toLowerCase())
        || (tUid ? urunler.find(u => u.url.includes(tUid) || u.uid === tUid) : null)
        || (/\/petg\b/.test(pathStr) ? urunler.find(u => u.url.includes('/petg/')) : null)
        || urunler[0];
      if (!bulunan) throw new Error('Green PLAST ürün katalogda bulunamadı.');
      return {
        site: 'greenplastik_ru',
        siteName: 'Green PLAST',
        market: 'ru',
        url: bulunan.url,
        title: bulunan.title,
        brand: 'Green PLAST',
        modelCode: bulunan.sku,
        barcode: null,
        color: dominantColor(bulunan.title),
        listPrice: null,
        sellingPrice: bulunan.sellingPrice,
        currency: 'RUB',
        inStock: bulunan.inStock,
        seller: 'Green PLAST',
        image: bulunan.image,
        campaigns: [],
        shipping: kargoCikar('', 'greenplastik_ru', { currency: 'RUB' }),
        category: 'filament',
      };
    },
  },
  {
    id: 'filamentarno_ru',
    name: 'Filamentarno!',
    market: 'ru',
    currency: 'RUB',
    hosts: ['filamentarno.ru', 'www.filamentarno.ru'],
    isProductUrl(url) {
      return /^\/(?:catalog\.html|tov_|product_|catalog\/)/i.test(url.pathname);
    },
    searchUrl() {
      return 'https://filamentarno.ru/catalog.html';
    },
    async _kartlariCek(ctx, fresh = false) {
      const { body: html } = await sayfaCek('https://filamentarno.ru/catalog.html', {
        id: 'filamentarno_ru', name: 'Filamentarno!', charset: 'windows-1251', purpose: 'arama', fresh, ctx,
      });
      const out = [];
      const goruldu = new Set();
      for (const hamBlok of String(html || '').split(/class="product-link-modal"/i).slice(1)) {
        const blok = hamBlok.slice(0, 1400);
        const idM = blok.match(/href="id=(\d+)"/i);
        const titleM = blok.match(/title="([^"]+)"/i);
        const priceBlok = blok.match(/<p[^>]+class="price"[^>]*>([\s\S]{0,250}?)<\/p>/i)?.[1] || '';
        if (!idM || !titleM || !priceBlok) continue;
        const pid = idM[1];
        if (goruldu.has(pid)) continue;
        goruldu.add(pid);
        const rawTitle = decodeEntities(titleM[1]).replace(/&laquo;|&raquo;|[«»]/gi, ' ').replace(/\s+/g, ' ').trim();
        const fiyatM = priceBlok.replace(/<[^>]+>/g, ' ').match(/(\d[\d\s]{1,8})\s*(?:Р|р|руб)/i);
        const price = fiyatM ? Number(fiyatM[1].replace(/\s+/g, '')) : null;
        if (!rawTitle || !(price > 0)) continue;
        out.push({
          id: pid,
          title: `Filamentarno! ${rawTitle}`,
          url: `https://filamentarno.ru/catalog.html?id=${pid}`,
          price,
        });
      }
      return out;
    },
    async searchProducts(query, ctx) {
      const kartlar = await this._kartlariCek(ctx, false);
      const q = String(query || '').toLowerCase();
      const mat = q.match(/\b(pla|petg|abs|tpu|sbs|total)\b/i)?.[1]?.toLowerCase();
      const secili = mat ? kartlar.filter(k => k.title.toLowerCase().includes(mat)) : kartlar;
      const liste = secili.length ? secili : kartlar;
      return liste.slice(0, 24).map(k => ({
        title: k.title,
        url: k.url,
        price: k.price,
        paraBirimi: 'RUB',
        currency: 'RUB',
        brand: 'Filamentarno',
        titleHint: k.title,
        priceHint: k.price,
        imageHint: null,
      }));
    },
    async getProduct(url, ctx, opts = {}) {
      const kartlar = await this._kartlariCek(ctx, !!opts.fresh);
      const pid = String(url || '').match(/[?&#]id=(\d+)/i)?.[1] || null;
      const bulunan = (pid ? kartlar.find(k => k.id === pid) : null) || kartlar[0];
      if (!bulunan) throw new Error('Filamentarno! katalog ürünü bulunamadı.');
      return {
        site: 'filamentarno_ru',
        siteName: 'Filamentarno!',
        market: 'ru',
        url: bulunan.url,
        title: bulunan.title,
        brand: 'Filamentarno',
        modelCode: bulunan.id,
        barcode: null,
        color: dominantColor(bulunan.title),
        listPrice: null,
        sellingPrice: bulunan.price,
        currency: 'RUB',
        inStock: bulunan.price != null,
        seller: 'Filamentarno!',
        image: null,
        campaigns: [],
        shipping: kargoCikar('', 'filamentarno_ru', { currency: 'RUB' }),
        category: 'filament',
      };
    },
  },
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
