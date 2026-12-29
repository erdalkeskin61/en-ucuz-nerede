/**
 * 🌍 Küresel Büyük Perakendeciler & Pazaryerleri (US / FR / EU / JP) — 2026-11-23
 *
 * Doğrudan 200 HTTP + JSON-LD/HTML ile canlı çalışan devler:
 *   🇺🇸 Adafruit     (www.adafruit.com, USD)
 *   🇫🇷 LDLC         (www.ldlc.com, EUR — Bambu Lab, Creality vb.)
 *   🇫🇷 Boulanger    (www.boulanger.com, EUR — Creality vb.)
 *   🇫🇷 3DJake FR    (www.3djake.fr, EUR)
 *   🇪🇺 3DJake EU/DE (www.3djake.de, EUR)
 *   🇯🇵 Rakuten JP   (search.rakuten.co.jp / item.rakuten.co.jp, JPY)
 *   🇯🇵 Yodobashi    (www.yodobashi.com, JPY)
 *
 * Ek `fetchPage` (proxy/tarayıcı katmanı uyumlu) genel perakendeci & pazaryerleri:
 *   🇺🇸 Walmart US, BestBuy US, Target US, eBay US
 *   🇫🇷 eBay FR
 *
 * Her adaptör yalnızca gerçek sayfa verisinden fiyat okur; anti-bot/CAPTCHA
 * kapısına denk gelindiğinde asla uydurma fiyat dönmez, açık hata fırlatır.
 */
import { fetchPage } from '../scraper.js';
import { decodeEntities, dominantColor, fiyatCikar, paraBirimiNormalize, stripTags } from '../util.js';
import { kargoCikar } from '../kargo.js';
import { jsonLdUrunBul, parseGlobalFiyat } from './creality-global.js';
import { ebayApiEtkinMi, ebayBrowseAra, ebayBrowseUrunGetir } from './ebay-api.js';
import { guvenliJsonAyristir } from './plt-shopify.js';

function mutlakUrl(href, origin) {
  try { return new URL(href, origin).href.split('#')[0]; } catch { return null; }
}

export function teklifBilgisi(ld, currency) {
  const liste = Array.isArray(ld?.offers) ? ld.offers : (ld?.offers ? [ld.offers] : []);
  const stoklu = liste.find(o => /InStock/i.test(String(o?.availability || ''))) || liste[0] || {};
  const etkinPara = paraBirimiNormalize(stoklu.priceCurrency || currency);
  const rawPrice = stoklu.price ?? stoklu.lowPrice ?? stoklu.highPrice ?? null;
  const sellingPrice = parseGlobalFiyat(rawPrice, etkinPara);
  const inStock = /InStock|OnlineOnly|LimitedAvailability/i.test(String(stoklu.availability || ''))
    || !/OutOfStock|SoldOut|Discontinued/i.test(String(stoklu.availability || ''));
  return { sellingPrice, currency: etkinPara, inStock };
}

export function htmlEngelKontrol(html, name) {
  const s = String(html || '');
  if (s.length < 60000 && /Robot or human\??|Access Denied|validateCaptcha|Pardon Our Interruption|Sorry, something went wrong/i.test(s)) {
    throw new Error(`${name}: Erişim engeli / bot doğrulaması.`);
  }
  const gercekCfEngeli = /cf-browser-verification|_cf_chl_opt|<title>\s*Just a moment/i.test(s)
    || (s.length < 40000 && /challenge-platform/i.test(s));
  if (gercekCfEngeli && !jsonLdUrunBul(s)) {
    throw new Error(`${name}: Bot koruma doğrulaması aşılamadı.`);
  }
}

/**
 * Standart JSON-LD `@type: Product` perakendeci fabrikası (LDLC, Boulanger,
 * Adafruit, 3DJake FR/DE, BestBuy, Walmart, Target, eBay).
 */
export function perakendeciAdaptor({
  id, name, market, currency, origin, hosts,
  searchPath, productPathRe, linkRe, skipLinkRe = null, preserveQuery = false, render = false, priceReList = [],
}) {
  const para = paraBirimiNormalize(currency);
  return {
    id,
    name,
    market,
    currency: para,
    hosts,

    isProductUrl(url) {
      return productPathRe.test(url.pathname);
    },

    searchUrl(q) {
      return `${origin}${searchPath.replace('{q}', encodeURIComponent(q))}`;
    },

    async searchProducts(query, ctx) {
      const r = await fetchPage(this.searchUrl(query), { site: id, purpose: 'arama', ...(render ? { render: true } : {}) });
      ctx.spend += r.requestsSpent;
      const html = r.body;
      htmlEngelKontrol(html, name);

      const out = [];
      const seen = new Set();
      for (const m of html.matchAll(linkRe)) {
        const full = mutlakUrl(m[1] || m[0], origin);
        if (!full) continue;
        if (skipLinkRe && skipLinkRe.test(full)) continue;
        let uObj;
        try { uObj = new URL(full); } catch { continue; }
        if (!productPathRe.test(uObj.pathname)) continue;
        const temizFull = preserveQuery ? full : full.split('?')[0];
        if (seen.has(temizFull)) continue;

        const cevre = html.slice(m.index, m.index + 650);
        const temizAday = (x) => decodeEntities(String(x || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
        const adaylar = [
          cevre.match(/title=["']([^"']{4,180})["']/i)?.[1],
          cevre.match(/aria-label=["']([^"']{4,180})["']/i)?.[1],
          cevre.match(/^[^<]*>([\s\S]{4,220}?)<\/a>/i)?.[1],
          cevre.match(/alt=["']([^"']{4,180})["']/i)?.[1],
        ].map(temizAday).filter(x => x.length >= 4 && !/^(?:see details|voir le produit|photo)/i.test(x));
        const slugBaslik = decodeURIComponent(uObj.pathname.split('/').filter(Boolean).pop() || '')
          .replace(/\.html?$/i, '').replace(/[-_]+/g, ' ').trim();
        const title = adaylar[0] || slugBaslik;
        if (!title || title.length < 3) continue;
        seen.add(temizFull);
        out.push({ title, url: temizFull, price: null, brand: null });
        if (out.length >= 10) break;
      }
      return out;
    },

    async getProduct(url, ctx, opts = {}) {
      const r = await fetchPage(url, { site: id, purpose: 'urun', fresh: !!opts.fresh, ...(render ? { render: true } : {}) });
      ctx.spend += r.requestsSpent;
      const html = r.body;
      htmlEngelKontrol(html, name);

      const ld = jsonLdUrunBul(html);
      let title = ld?.name ? decodeEntities(String(ld.name).trim()) : null;
      if (!title) {
        title = decodeEntities(
          html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']{3,220})["']/i)?.[1]
          || html.match(/<h1[^>]*>([\s\S]{3,200}?)<\/h1>/i)?.[1]?.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
          || '',
        );
      }
      if (!title) throw new Error(`${name}: Ürün başlığı okunamadı.`);

      const teklif = ld ? teklifBilgisi(ld, para) : { sellingPrice: null, currency: para, inStock: true };
      let selling = teklif.sellingPrice;
      if (selling == null) {
        const metaFiyat = html.match(/property=["'](?:product|og):price:amount["'][^>]+content=["']([^"']+)["']/i)?.[1];
        selling = metaFiyat ? parseGlobalFiyat(metaFiyat, para) : null;
      }
      if (selling == null && Array.isArray(priceReList) && priceReList.length) {
        const govdeTemiz = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ');
        for (const pre of priceReList) {
          const pm = govdeTemiz.match(pre);
          if (pm) {
            const p = parseGlobalFiyat(pm[1] || pm[0], para);
            if (p != null && p > 0) { selling = p; break; }
          }
        }
      }

      const rawImg = Array.isArray(ld?.image)
        ? (typeof ld.image[0] === 'string' ? ld.image[0] : ld.image[0]?.url)
        : (ld?.image?.url || ld?.image);
      const image = rawImg || html.match(/property=["']og:image["'][^>]+content=["']([^"']+)["']/i)?.[1] || null;
      const brand = (typeof ld?.brand === 'string' ? ld.brand : ld?.brand?.name) || null;
      const inStock = teklif.inStock && !/out of stock|en rupture|indisponible|在庫切れ/i.test(
        html.match(/class=["'][^"']*stock[^"']*["'][^>]*>([^<]{2,60})</i)?.[1] || '',
      );

      return {
        site: id,
        siteName: name,
        market,
        url,
        title,
        brand,
        modelCode: ld?.sku || ld?.mpn || null,
        barcode: ld?.gtin13 || ld?.gtin || null,
        color: dominantColor(title),
        listPrice: null,
        sellingPrice: teklif.currency === 'JPY' && selling != null ? Math.round(selling) : selling,
        currency: teklif.currency,
        inStock,
        seller: name,
        image,
        campaigns: [],
        shipping: kargoCikar(html, id, { currency: teklif.currency }),
      };
    },
  };
}

/** 🇯🇵 Rakuten Japan (UTF-8 arama + EUC-JP ürün sayfası uyumlu). */
const rakutenJp = {
  id: 'rakuten_jp',
  name: '楽天市場 (Rakuten)',
  market: 'jp',
  currency: 'JPY',
  hosts: ['rakuten.co.jp', 'item.rakuten.co.jp', 'search.rakuten.co.jp'],

  isProductUrl(url) {
    return url.hostname === 'item.rakuten.co.jp' && /^\/[a-z0-9_-]+\/[a-z0-9_-]+/i.test(url.pathname);
  },

  searchUrl(q) {
    return `https://search.rakuten.co.jp/search/mall/${encodeURIComponent(q)}/`;
  },

  async searchProducts(query, ctx) {
    const r = await fetchPage(this.searchUrl(query), { site: this.id, purpose: 'arama' });
    ctx.spend += r.requestsSpent;
    const html = r.body;
    const out = [];
    const seen = new Set();
    for (const m of html.matchAll(/<a[^>]+href="(https:\/\/item\.rakuten\.co\.jp\/[a-z0-9_-]+\/[a-z0-9_-]+\/?)"[^>]*>([\s\S]{3,320}?)<\/a>/gi)) {
      const url = m[1];
      if (seen.has(url)) continue;
      const title = decodeEntities(stripTags(m[2])).replace(/\s+/g, ' ').trim();
      if (!title || title.length < 5) continue;
      seen.add(url);
      out.push({ title, url, price: null, brand: null });
      if (out.length >= 10) break;
    }
    return out;
  },

  async getProduct(url, ctx, opts = {}) {
    const cleanUrl = url.split('?')[0];
    let html = '';
    // item.rakuten.co.jp sayfaları çoğunlukla EUC-JP kodlamalıdır; doğrudan
    // byte akışıyla doğru charset çözümü yapıp `fetchPage` yedeğine düşeriz.
    try {
      const resp = await fetch(cleanUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
          Accept: 'text/html,*/*',
        },
        signal: AbortSignal.timeout(9000),
      });
      ctx.spend += 1;
      if (resp.ok) {
        const buf = await resp.arrayBuffer();
        const ctype = resp.headers.get('content-type') || '';
        const enc = /euc-jp/i.test(ctype) ? 'euc-jp' : (/shift_jis|sjis/i.test(ctype) ? 'shift_jis' : 'utf-8');
        html = new TextDecoder(enc).decode(buf);
        if (enc === 'utf-8' && /charset=["']?euc-jp/i.test(html.slice(0, 1500))) {
          html = new TextDecoder('euc-jp').decode(buf);
        }
      }
    } catch { /* fetchPage yedeğine düş */ }

    if (!html) {
      const r = await fetchPage(cleanUrl, { site: this.id, purpose: 'urun', fresh: !!opts.fresh });
      ctx.spend += r.requestsSpent;
      html = r.body;
    }

    const ld = jsonLdUrunBul(html);
    let title = ld?.name || opts.kaynak?.title || null;
    if (!title) {
      title = html.match(/property=["']og:title["'][^>]+content=["']([^"']{4,220})["']/i)?.[1]
        || html.match(/<title>([^<]{4,220})<\/title>/i)?.[1]
        || null;
    }
    if (!title) throw new Error('Rakuten: Ürün başlığı okunamadı.');
    title = decodeEntities(String(title).replace(/^【楽天市場】/, '').trim());

    const rawPrice = html.match(/itemprop=["']price["'][^>]+content=["']([\d,]+)["']/i)?.[1]
      || (Array.isArray(ld?.offers) ? ld.offers[0]?.price : ld?.offers?.price);
    const selling = parseGlobalFiyat(rawPrice, 'JPY');
    const img = html.match(/property=["']og:image["'][^>]+content=["']([^"']+)["']/i)?.[1] || null;
    const soldOut = /売り切れ|在庫なし|品切れ/.test(html.match(/class="[^"]*soldout[^"]*"[^>]*>([^<]+)</i)?.[1] || '');

    return {
      site: this.id,
      siteName: this.name,
      market: 'jp',
      url: cleanUrl,
      title,
      brand: null,
      modelCode: null,
      barcode: null,
      color: dominantColor(title),
      listPrice: null,
      sellingPrice: selling != null ? Math.round(selling) : null,
      currency: 'JPY',
      inStock: !soldOut,
      seller: '楽天市場',
      image: img,
      campaigns: [],
      shipping: kargoCikar(html, this.id, { currency: 'JPY' }),
    };
  },
};

/** 🇯🇵 Yodobashi Camera (www.yodobashi.com, JPY). */
const yodobashiJp = {
  id: 'yodobashi',
  name: 'ヨドバシ.com (Yodobashi)',
  market: 'jp',
  currency: 'JPY',
  hosts: ['yodobashi.com', 'www.yodobashi.com'],

  isProductUrl(url) {
    return /^\/product\/\d+\/?/i.test(url.pathname);
  },

  searchUrl(q) {
    return `https://www.yodobashi.com/?word=${encodeURIComponent(q)}`;
  },

  async searchProducts(query, ctx) {
    const r = await fetchPage(this.searchUrl(query), { site: this.id, purpose: 'arama' });
    ctx.spend += r.requestsSpent;
    const html = r.body;
    const out = [];
    const seen = new Set();
    const bloklar = html.split(/class=["'][^"']*\bpListBlock\b/i).slice(1);
    for (const blk of bloklar) {
      const mUrl = blk.match(/href=["'](\/product\/\d+\/)["']/i);
      if (!mUrl) continue;
      const url = 'https://www.yodobashi.com' + mUrl[1];
      if (seen.has(url)) continue;
      const t = blk.match(/class=["']pName[^"']*["'][^>]*>([\s\S]{3,200}?)<\/div>/i)?.[1];
      const title = decodeEntities(stripTags(t || '')).trim();
      if (!title || title.length < 3) continue;
      const pr = blk.match(/￥([\d,]+)|([\d,]+)円/);
      const fiyat = pr ? parseGlobalFiyat(pr[1] || pr[2], 'JPY') : null;
      seen.add(url);
      out.push({ title, url, price: fiyat, brand: null });
      if (out.length >= 10) break;
    }
    return out;
  },

  async getProduct(url, ctx, opts = {}) {
    const r = await fetchPage(url, { site: this.id, purpose: 'urun', fresh: !!opts.fresh });
    ctx.spend += r.requestsSpent;
    const html = r.body;
    const h1 = html.match(/<h1[^>]*>([\s\S]{3,220}?)<\/h1>/i)?.[1];
    const title = decodeEntities(stripTags(h1 || '')).trim()
      || decodeEntities(html.match(/property=["']og:title["'][^>]+content=["']([^"']+)["']/i)?.[1] || '').trim();
    if (!title) throw new Error('Yodobashi: Ürün başlığı okunamadı.');

    const rawPrice = html.match(/id=["']js_scl_unitPrice["'][^>]*>([\s\S]{1,40}?)<\/span>/i)?.[1];
    const selling = parseGlobalFiyat(stripTags(rawPrice || ''), 'JPY');
    const stockTxt = stripTags(html.match(/id=["']salesInfoTxt["'][^>]*>([\s\S]{1,120}?)<\/div>/i)?.[1] || '');
    const inStock = !/販売休止|予定数の販売を終了|販売を終了/i.test(stockTxt);
    const img = html.match(/id=["']mainImg["'][^>]+src=["']([^"']+)["']/i)?.[1]
      || html.match(/property=["']og:image["'][^>]+content=["']([^"']+)["']/i)?.[1]
      || null;

    return {
      site: this.id,
      siteName: this.name,
      market: 'jp',
      url,
      title,
      brand: null,
      modelCode: null,
      barcode: null,
      color: dominantColor(title),
      listPrice: null,
      sellingPrice: selling != null ? Math.round(selling) : null,
      currency: 'JPY',
      inStock,
      seller: 'ヨドバシカメラ',
      image: img,
      campaigns: [],
      shipping: kargoCikar(html, this.id, { currency: 'JPY' }),
    };
  },
};

/** eBay US/FR adaptörü: anahtarlar tanımlıysa resmî Browse API, değilse HTML kazıma yedeği kullanır. */
function ebayAdaptor(cfg) {
  const yedek = perakendeciAdaptor({
    ...cfg,
    searchPath: '/sch/i.html?_nkw={q}&LH_BIN=1',
    productPathRe: /^\/itm\/(?:[^/]+\/)?\d+/i,
  });
  return {
    ...yedek,
    async searchProducts(query, ctx) {
      if (ebayApiEtkinMi()) {
        return ebayBrowseAra(cfg.id, query, ctx);
      }
      return yedek.searchProducts(query, ctx);
    },
    async getProduct(url, ctx, opts = {}) {
      if (ebayApiEtkinMi()) {
        return ebayBrowseUrunGetir(cfg.id, url, ctx, opts);
      }
      return yedek.getProduct(url, ctx, opts);
    },
  };
}

export const retailGlobalSiteler = [
  // 🇺🇸 ABD (USD)
  perakendeciAdaptor({
    id: 'adafruit',
    name: 'Adafruit',
    market: 'us',
    currency: 'USD',
    origin: 'https://www.adafruit.com',
    hosts: ['adafruit.com', 'www.adafruit.com'],
    searchPath: '/search?q={q}',
    productPathRe: /^\/product\/\d+/i,
    linkRe: /href=["']((?:https:\/\/www\.adafruit\.com)?\/product\/\d+)["']/gi,
  }),
  perakendeciAdaptor({
    id: 'walmart_us',
    name: 'Walmart',
    market: 'us',
    currency: 'USD',
    origin: 'https://www.walmart.com',
    hosts: ['walmart.com', 'www.walmart.com'],
    searchPath: '/search?q={q}',
    productPathRe: /^\/ip\/[^/?#]+/i,
    linkRe: /href=["']((?:https:\/\/www\.walmart\.com)?\/ip\/[^"'?#]+)/gi,
  }),
  perakendeciAdaptor({
    id: 'bestbuy_us',
    name: 'Best Buy',
    market: 'us',
    currency: 'USD',
    origin: 'https://www.bestbuy.com',
    hosts: ['bestbuy.com', 'www.bestbuy.com'],
    searchPath: '/site/searchpage.jsp?st={q}&intl=nosplash',
    productPathRe: /^\/(?:site\/[^/]+\/\d+\.p|product\/[a-z0-9-]+\/[a-z0-9]+)/i,
    linkRe: /href=["']((?:https:\/\/www\.bestbuy\.com)?\/(?:site\/[^"'?#]+\/\d+\.p|product\/[a-z0-9-]+\/[a-z0-9]+))(?:\?[^"']*)?["']/gi,
    skipLinkRe: /\/(?:intl=|customer|account|cart)/i,
  }),
  {
    id: 'target_us',
    name: 'Target',
    market: 'us',
    currency: 'USD',
    hosts: ['target.com', 'www.target.com'],

    isProductUrl(url) {
      return /^\/p\/[^/?#]+/i.test(url.pathname);
    },

    searchUrl(q) {
      return `https://www.target.com/s?searchTerm=${encodeURIComponent(q)}`;
    },

    async searchProducts(query, ctx) {
      const apiUrl = 'https://redsky.target.com/redsky_aggregations/v1/web/plp_search_v2?'
        + new URLSearchParams({
          key: '9f36aeafbe60771e321a7cc95a78140772ab3e96',
          keyword: String(query || ''),
          channel: 'WEB',
          count: '12',
          offset: '0',
          page: `/s/${encodeURIComponent(String(query || ''))}`,
          pricing_store_id: '3991',
          visitor_id: '0193a1b2c3d40000',
        }).toString();
      const r = await fetchPage(apiUrl, {
        site: 'target_us',
        purpose: 'arama',
        headers: { Accept: 'application/json', Referer: 'https://www.target.com/' },
      });
      ctx.spend += r.requestsSpent;
      if (/px-captcha|captcha\.px-cdn|access denied|<!doctype html|<html/i.test(String(r.body || '').slice(0, 1000))) {
        throw new Error('Target: bot koruması / CAPTCHA doğrulaması (PerimeterX)');
      }
      const j = guvenliJsonAyristir(r.body, 'Target Redsky yanıtı JSON değil.');
      const prods = j?.data?.search?.products || [];
      const out = [];
      for (const p of prods) {
        const title = decodeEntities(String(p?.item?.product_description?.title || '').trim());
        const rawUrl = p?.item?.enrichment?.buy_url;
        const full = rawUrl ? mutlakUrl(rawUrl, 'https://www.target.com') : null;
        if (!title || !full) continue;
        const num = Number(p?.price?.current_retail ?? p?.price?.current_retail_min);
        const selling = Number.isFinite(num) && num > 0
          ? num
          : parseGlobalFiyat(p?.price?.formatted_current_price, 'USD');
        out.push({
          title,
          url: full.split('#')[0],
          price: selling ?? null,
          brand: p?.item?.primary_brand?.name || null,
        });
        if (out.length >= 12) break;
      }
      return out;
    },

    async getProduct(url, ctx, opts = {}) {
      const tcin = String(url || '').match(/\/A-(\d+)/i)?.[1] || null;
      if (tcin) {
        try {
          const pdpUrl = 'https://redsky.target.com/redsky_aggregations/v1/web/pdp_client_v1?'
            + new URLSearchParams({
              key: '9f36aeafbe60771e321a7cc95a78140772ab3e96',
              tcin,
              pricing_store_id: '3991',
              has_pricing_store_id: 'true',
            }).toString();
          const r = await fetchPage(pdpUrl, {
            site: 'target_us',
            purpose: 'urun',
            fresh: !!opts.fresh,
            headers: { Accept: 'application/json', Referer: 'https://www.target.com/' },
          });
          ctx.spend += r.requestsSpent;
          const j = guvenliJsonAyristir(r.body, 'Target PDP yanıtı JSON değil.');
          const prod = j?.data?.product;
          const title = decodeEntities(String(prod?.item?.product_description?.title || '').trim());
          const pr = prod?.price || {};
          const num = Number(pr.current_retail ?? pr.current_retail_min ?? pr.reg_retail_max);
          const selling = Number.isFinite(num) && num > 0 ? num : parseGlobalFiyat(pr.formatted_current_price, 'USD');
          if (title) {
            const avail = String(prod?.fulfillment?.shipping_options?.availability_status || '');
            const inStock = avail ? !/OUT_OF_STOCK|UNAVAILABLE/i.test(avail) : true;
            return {
              site: 'target_us',
              siteName: 'Target',
              market: 'us',
              url,
              title,
              brand: prod?.item?.primary_brand?.name || null,
              modelCode: tcin,
              barcode: prod?.item?.upc || null,
              color: dominantColor(title),
              listPrice: null,
              sellingPrice: selling ?? null,
              currency: 'USD',
              inStock: selling != null && inStock,
              seller: 'Target',
              image: prod?.item?.enrichment?.images?.primary_image_url || null,
              campaigns: [],
              shipping: kargoCikar('', 'target_us', { currency: 'USD' }),
            };
          }
        } catch { /* Redsky PDP başarısızsa HTML yedeğine düş */ }
      }
      const r = await fetchPage(url, { site: 'target_us', purpose: 'urun', fresh: !!opts.fresh });
      ctx.spend += r.requestsSpent;
      const html = r.body;
      htmlEngelKontrol(html, 'Target');
      const ld = jsonLdUrunBul(html);
      const title = decodeEntities(
        ld?.name
        || html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']{3,220})["']/i)?.[1]
        || html.match(/<h1[^>]*>([\s\S]{3,200}?)<\/h1>/i)?.[1]?.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
        || '',
      );
      if (!title) throw new Error('Target: Ürün başlığı okunamadı.');
      const teklif = ld ? teklifBilgisi(ld, 'USD') : { sellingPrice: null, currency: 'USD', inStock: true };
      const metaFiyat = html.match(/property=["'](?:product|og):price:amount["'][^>]+content=["']([^"']+)["']/i)?.[1];
      const selling = teklif.sellingPrice ?? (metaFiyat ? parseGlobalFiyat(metaFiyat, 'USD') : null);
      return {
        site: 'target_us',
        siteName: 'Target',
        market: 'us',
        url,
        title,
        brand: (typeof ld?.brand === 'string' ? ld.brand : ld?.brand?.name) || null,
        modelCode: ld?.sku || tcin || null,
        barcode: ld?.gtin13 || ld?.gtin || null,
        color: dominantColor(title),
        listPrice: null,
        sellingPrice: selling,
        currency: 'USD',
        inStock: selling != null && teklif.inStock,
        seller: 'Target',
        image: html.match(/property=["']og:image["'][^>]+content=["']([^"']+)["']/i)?.[1] || null,
        campaigns: [],
        shipping: kargoCikar(html, 'target_us', { currency: 'USD' }),
      };
    },
  },
  perakendeciAdaptor({
    id: '3dprintersonlinestore_us',
    name: '3D Printers Online Store',
    market: 'us',
    currency: 'USD',
    origin: 'https://www.3dprintersonlinestore.com',
    hosts: ['3dprintersonlinestore.com', 'www.3dprintersonlinestore.com'],
    searchPath: '/index.php?route=product/search&search={q}',
    productPathRe: /^\/[a-z0-9][a-z0-9-]+$/i,
    linkRe: /product__inside__name[\s\S]{0,200}?href=["']((?:https:\/\/www\.3dprintersonlinestore\.com)?\/[^"'?]+)(?:\?[^"']*)?["']/gi,
    skipLinkRe: /\/(?:search|contact|login|register|account|cart|checkout|wishlist|compare|about-us|privacy|terms|3d-printers|diy-kit|resin|3d-scanners|corexy-3d-printers|professional|i3-3d-printers|product)$/i,
    render: true,
  }),
  ebayAdaptor({
    id: 'ebay_us',
    name: 'eBay (US)',
    market: 'us',
    currency: 'USD',
    origin: 'https://www.ebay.com',
    hosts: ['ebay.com', 'www.ebay.com'],
    linkRe: /href=["'](https:\/\/www\.ebay\.com\/itm\/\d+)[^"']*/gi,
  }),

  // 🇫🇷 Fransa (EUR)
  perakendeciAdaptor({
    id: 'ldlc',
    name: 'LDLC',
    market: 'fr',
    currency: 'EUR',
    origin: 'https://www.ldlc.com',
    hosts: ['ldlc.com', 'www.ldlc.com'],
    searchPath: '/recherche/{q}/',
    productPathRe: /^\/fiche\/PB\d+\.html$/i,
    linkRe: /href=["']((?:https:\/\/www\.ldlc\.com)?\/fiche\/PB\d+\.html)["']/gi,
  }),
  perakendeciAdaptor({
    id: 'boulanger',
    name: 'Boulanger',
    market: 'fr',
    currency: 'EUR',
    origin: 'https://www.boulanger.com',
    hosts: ['boulanger.com', 'www.boulanger.com'],
    searchPath: '/resultats?tr={q}',
    productPathRe: /^\/ref\/\d+/i,
    linkRe: /href=["']((?:https:\/\/www\.boulanger\.com)?\/ref\/\d+)["']/gi,
  }),
  perakendeciAdaptor({
    id: '3djake_fr',
    name: '3DJake (FR)',
    market: 'fr',
    currency: 'EUR',
    origin: 'https://www.3djake.fr',
    hosts: ['3djake.fr', 'www.3djake.fr'],
    searchPath: '/recherche?keyword={q}',
    productPathRe: /^\/[a-z0-9-]+\/[a-z0-9-]+$/i,
    linkRe: /href=["']((?:https:\/\/www\.3djake\.fr)?\/[a-z0-9-]+\/[a-z0-9-]+)["']/gi,
    skipLinkRe: /\/(?:kunden|info|recherche|marques|aide|connexion|panier)\b/i,
  }),
  ebayAdaptor({
    id: 'ebay_fr',
    name: 'eBay (FR)',
    market: 'fr',
    currency: 'EUR',
    origin: 'https://www.ebay.fr',
    hosts: ['ebay.fr', 'www.ebay.fr'],
    linkRe: /href=["'](https:\/\/www\.ebay\.fr\/itm\/\d+)[^"']*/gi,
  }),

  // 🇪🇺 Avrupa (EUR)
  perakendeciAdaptor({
    id: '3djake_de',
    name: '3DJake (EU/DE)',
    market: 'eu',
    currency: 'EUR',
    origin: 'https://www.3djake.de',
    hosts: ['3djake.de', 'www.3djake.de'],
    searchPath: '/suche?keyword={q}',
    productPathRe: /^\/[a-z0-9-]+\/[a-z0-9-]+$/i,
    linkRe: /href=["']((?:https:\/\/www\.3djake\.de)?\/[a-z0-9-]+\/[a-z0-9-]+)["']/gi,
    skipLinkRe: /\/(?:kunden|info|suche|marken|hilfe|warenkorb)\b/i,
  }),
  // 🇬🇧 Birleşik Krallık (GBP) — 3D Prima UK (Magento 2 /graphql + HTML meta)
  (() => {
    const PRIMA_SKIP_RE = /^\/(?:3d-printers-more|filament-resin|accessories|spare-parts|post-processing|brand|search|checkout|customer|amasty_quote|newsletter|stores|blog|delivery-info|warranty-and-returns|klarna-faqs|about-us|contact|graphql)(?:\/|$)/i;
    return {
      id: '3dprima_uk',
      name: '3D Prima (UK)',
      market: 'eu',
      currency: 'GBP',
      hosts: ['3dprima.co.uk', 'www.3dprima.co.uk'],

      isProductUrl(url) {
        return url.pathname.length > 2 && !PRIMA_SKIP_RE.test(url.pathname);
      },

      searchUrl(q) {
        return 'https://www.3dprima.co.uk/search/' + encodeURIComponent(q);
      },

      async searchProducts(query, ctx) {
        const gqQuery = `{ products(search: ${JSON.stringify(String(query || ''))}, pageSize: 12) { items { name url_key url_suffix stock_status price_range { minimum_price { final_price { value currency } } } } } }`;
        const gqUrl = 'https://www.3dprima.co.uk/graphql?query=' + encodeURIComponent(gqQuery);
        const r = await fetchPage(gqUrl, { site: '3dprima_uk', purpose: 'arama' });
        ctx.spend += r.requestsSpent;
        const veri = guvenliJsonAyristir(r.body, '3D Prima UK GraphQL yanıtı JSON değil.');
        const items = veri?.data?.products?.items || [];
        return items
          .map((item) => {
            const val = Number(item?.price_range?.minimum_price?.final_price?.value);
            if (!item?.name || !item?.url_key || !Number.isFinite(val) || val <= 0 || val >= 100000) return null;
            return {
              title: decodeEntities(String(item.name).trim()),
              url: `https://www.3dprima.co.uk/${String(item.url_key).replace(/^\/+/, '')}${item.url_suffix || ''}`,
              price: val,
              brand: null,
            };
          })
          .filter(Boolean);
      },

      async getProduct(url, ctx, opts = {}) {
        const r = await fetchPage(url, { site: '3dprima_uk', purpose: 'urun', fresh: !!opts.fresh });
        ctx.spend += r.requestsSpent;
        const html = r.body;
        htmlEngelKontrol(html, '3D Prima (UK)');

        const metaPara = html.match(/<meta[^>]+property=["']product:price:currency["'][^>]+content=["']([^"']+)["']/i)?.[1] || 'GBP';
        const para = paraBirimiNormalize(metaPara);
        const rawFiyat = html.match(/<meta[^>]+property=["']product:price:amount["'][^>]+content=["']([^"']+)["']/i)?.[1]
          || html.match(/itemprop=["']price["'][^>]*content=["']([^"']+)["']/i)?.[1]
          || html.match(/content=["']([^"']+)["'][^>]*itemprop=["']price["']/i)?.[1];
        const sellingPrice = parseGlobalFiyat(rawFiyat, para);

        const title = decodeEntities(
          html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']{3,220})["']/i)?.[1]
          || html.match(/<h1[^>]*>([\s\S]{3,200}?)<\/h1>/i)?.[1]?.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
          || '',
        );
        if (!title) throw new Error('3D Prima (UK): Ürün başlığı okunamadı.');

        const avail = html.match(/<link[^>]+itemprop=["']availability["'][^>]+href=["']([^"']+)["']/i)?.[1] || '';
        const inStock = avail ? /InStock/i.test(avail) : true;
        const sku = html.match(/itemprop=["']sku["'][^>]*>([^<]{2,64})</i)?.[1]?.trim() || null;
        const image = html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)?.[1] || null;

        return {
          site: '3dprima_uk',
          siteName: '3D Prima (UK)',
          market: 'eu',
          url,
          title,
          brand: null,
          modelCode: sku,
          barcode: null,
          color: dominantColor(title),
          listPrice: null,
          sellingPrice,
          currency: para,
          inStock,
          seller: null,
          image,
          campaigns: [],
          shipping: kargoCikar(html, '3dprima_uk', { currency: para }),
        };
      },
    };
  })(),

  // 🇫🇷 Fransa (EUR) — ek fiyat karşılaştırma
  perakendeciAdaptor({
    id: 'bigshopper_fr',
    name: 'Bigshopper (FR)',
    market: 'fr',
    currency: 'EUR',
    origin: 'https://bigshopper.fr',
    hosts: ['bigshopper.fr', 'www.bigshopper.fr'],
    searchPath: '/search?q={q}',
    productPathRe: /^\/(?:product|produit|offer|item|p)\/[^/]+/i,
    linkRe: /href=["']((?:https:\/\/bigshopper\.fr)?\/(?:product|produit|offer|item|p)\/[^"']+)["']/gi,
    skipLinkRe: /\/(?:login|privacy|terms|about)\b/i,
  }),

  // 🇮🇹 İtalya (EUR) — Perakendeci & fiyat karşılaştırma mağazaları
  perakendeciAdaptor({
    id: '3djake_it',
    name: '3DJake Italia',
    market: 'it',
    currency: 'EUR',
    origin: 'https://www.3djake.it',
    hosts: ['3djake.it', 'www.3djake.it'],
    searchPath: '/cerca?keyword={q}',
    productPathRe: /^\/[a-z0-9-]+\/[a-z0-9-]+$/i,
    linkRe: /href=["']((?:https:\/\/www\.3djake\.it)?\/[a-z0-9-]+\/[a-z0-9-]+\?sai=\d+)["']/gi,
    skipLinkRe: /\/(?:kunden|account|clienti|info|ricerca|cerca|marche|aiuto|carrello|filamenti-per-la-stampa-3d|stampanti-3d|accessori|resine)\b/i,
    preserveQuery: true,
  }),
  perakendeciAdaptor({
    id: 'idealo_it',
    name: 'idealo.it',
    market: 'it',
    currency: 'EUR',
    origin: 'https://www.idealo.it',
    hosts: ['idealo.it', 'www.idealo.it'],
    searchPath: '/risultati.html?q={q}',
    productPathRe: /^\/confronta-prezzi\/\d+\/[^/]+\.html$/i,
    linkRe: /href=["']((?:https:\/\/www\.idealo\.it)?\/confronta-prezzi\/\d+\/[^"']+\.html)["']/gi,
    skipLinkRe: /\/(?:privacy|aiuto|info|login)\b/i,
  }),
  perakendeciAdaptor({
    id: 'i3d_it',
    name: 'I3D Italia',
    market: 'it',
    currency: 'EUR',
    origin: 'https://www.i3d.it',
    hosts: ['i3d.it', 'www.i3d.it'],
    searchPath: '/?s={q}',
    productPathRe: /^\/(?:stampanti-3d[^/]*|materiali-per-la-stampa-3d)\/[a-z0-9-]+\/?$/i,
    linkRe: /href=["']((?:https:\/\/www\.i3d\.it)?\/(?:stampanti-3d[^/"']*|materiali-per-la-stampa-3d)\/[a-z0-9-]+\/?)["']/gi,
    skipLinkRe: /\/(?:wp-|category|tag|page)\b/i,
    priceReList: [/€\s*([\d.,]+)(?:\s*(?:iva|€|\bEUR\b))?/i, /([\d.,]+)\s*€/i],
  }),
  perakendeciAdaptor({
    id: '3ditalyshop_it',
    name: '3DItaly Shop',
    market: 'it',
    currency: 'EUR',
    origin: 'https://www.3ditalyshop.it',
    hosts: ['3ditalyshop.it', 'www.3ditalyshop.it'],
    searchPath: '/?s={q}&post_type=product',
    productPathRe: /^\/(?:prodotto|product|shop|negozio|filamenti)\/[^/]+/i,
    linkRe: /href=["']((?:https:\/\/www\.3ditalyshop\.it)?\/(?:prodotto|product|shop|negozio|filamenti)\/[^"']+)["']/gi,
    skipLinkRe: /\/(?:carrello|account|checkout|wp-|categorie)\b/i,
  }),
  perakendeciAdaptor({
    id: '3dstoremonza_it',
    name: '3D Store Monza',
    market: 'it',
    currency: 'EUR',
    origin: 'https://www.3dstoremonza.it',
    hosts: ['3dstoremonza.it', 'www.3dstoremonza.it'],
    searchPath: '/?s={q}&post_type=product',
    productPathRe: /^\/(?:prodotto|product|shop|negozio|filamenti)\/[^/]+/i,
    linkRe: /href=["']((?:https:\/\/www\.3dstoremonza\.it)?\/(?:prodotto|product|shop|negozio|filamenti)\/[^"']+)["']/gi,
    skipLinkRe: /\/(?:carrello|account|checkout|wp-|categorie)\b/i,
    priceReList: [/€\s*([\d.,]+)/i, /([\d.,]+)\s*€/i],
  }),
  perakendeciAdaptor({
    id: 'bigshopper_it',
    name: 'Bigshopper (IT)',
    market: 'it',
    currency: 'EUR',
    origin: 'https://bigshopper.it',
    hosts: ['bigshopper.it', 'www.bigshopper.it'],
    searchPath: '/search?q={q}',
    productPathRe: /^\/(?:product|prodotto|offer|item|p)\/[^/]+/i,
    linkRe: /href=["']((?:https:\/\/bigshopper\.it)?\/(?:product|prodotto|offer|item|p)\/[^"']+)["']/gi,
    skipLinkRe: /\/(?:login|privacy|terms|about)\b/i,
  }),
  ebayAdaptor({
    id: 'ebay_it',
    name: 'eBay (IT)',
    market: 'it',
    currency: 'EUR',
    origin: 'https://www.ebay.it',
    hosts: ['ebay.it', 'www.ebay.it'],
    linkRe: /href=["'](https:\/\/www\.ebay\.it\/itm\/\d+)[^"']*/gi,
  }),

  // 🇯🇵 Japonya (JPY)
  rakutenJp,
  yodobashiJp,
];
