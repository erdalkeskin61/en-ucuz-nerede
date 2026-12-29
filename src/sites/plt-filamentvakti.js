/**
 * Filament Vakti (filamentvakti.com) — Laravel mağaza altyapısı (/ara?q= + /urun/...).
 */
import { fetchPage } from '../scraper.js';
import { kargoCikar } from '../kargo.js';
import { findJsonLdProduct, dominantColor, decodeEntities, absUrl, parseNum } from '../util.js';

/** "1,152.97" (İngiliz) veya "666,29" / "666.29" sayılarına uyumlu fiyat okuyucu. */
function esnekFiyat(s) {
  if (s == null) return null;
  if (typeof s === 'number') return Number.isFinite(s) && s > 0 ? s : null;
  const t = String(s).replace(/&nbsp;|\s|₺|TL/gi, '').trim();
  if (!t) return null;
  if (/^\d+\.\d{1,2}$/.test(t)) {
    const n = parseFloat(t);
    return Number.isFinite(n) && n > 0 ? n : null;
  }
  if (/^\d{1,3}(?:,\d{3})+\.\d{1,2}$/.test(t)) {
    const n = parseFloat(t.replace(/,/g, ''));
    return Number.isFinite(n) && n > 0 ? n : null;
  }
  const n = parseNum(t);
  return Number.isFinite(n) && n > 0 ? n : null;
}

export function filamentVaktiSite(cfg) {
  const { id, name, hosts, base } = cfg;
  return {
    id,
    name,
    hosts,

    isProductUrl(url) {
      const p = url.pathname;
      if (/\.(php|css|js|jpg|png|webp)$/i.test(p)) return false;
      if (/^\/urun\/[^/]+/i.test(p)) return true;
      if (/^\/(index|account|giris|kayit|favories|orders|kampanyalar|kvkk|tr$|ara$|kategori|etiket|sepet)/i.test(p)) return false;
      const parca = p.split('/').filter(Boolean);
      return parca.length === 1 && /-\d+$|-/.test(parca[0]) && parca[0].length > 8;
    },

    searchUrl(q) {
      return base + '/ara?q=' + encodeURIComponent(q);
    },

    async searchProducts(query, ctx) {
      const r = await fetchPage(this.searchUrl(query), { site: this.id, purpose: 'arama' });
      ctx.spend += r.requestsSpent;
      const html = (r.body || '').replace(/[\t\r\n]+/g, ' ');
      const gorulen = new Map();

      // Yeni tema (<article class="card">): <a class="card__title" href="...">...</a> + <span class="card__price"><strong>666,29 ₺</strong>
      for (const blok of html.split(/<article\s+class="card(?:\s|")/i).slice(1)) {
        const kart = blok.split(/<\/article>/i)[0] || '';
        const linkM = kart.match(/<a[^>]+class="[^"]*card__title[^"]*"[^>]+href="([^"]+)"[^>]*>([\s\S]{3,220}?)<\/a>/i)
          || kart.match(/<a[^>]+href="([^"]*\/urun\/[^"]+)"[^>]*>[\s\S]{0,400}?alt="([^"]{3,220})"/i);
        if (!linkM) continue;
        const url = absUrl(base, linkM[1]);
        const title = decodeEntities(linkM[2].replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
        if (!url || !title || gorulen.has(url)) continue;
        const fM = kart.match(/<span[^>]+class="[^"]*card__price[^"]*"[^>]*>[\s\S]{0,120}?<strong>([^<]{2,40})<\/strong>/i);
        gorulen.set(url, { title, url, price: fM ? esnekFiyat(decodeEntities(fM[1])) : null });
      }

      // Eski tema yedeği
      if (!gorulen.size) {
        const re = /<a href="([^"]+)" class="[^"]*urun-title[^"]*">\s*([^<]{4,200}?)\s*<\/a>\s*<div class="[^"]*urun-fiyat[^"]*"[^>]*>\s*([^<]{0,40})</gi;
        let m;
        while ((m = re.exec(html))) {
          const url = absUrl(base, m[1].replace(/^(\.\.\/)+/, '/'));
          if (gorulen.has(url)) continue;
          gorulen.set(url, { title: decodeEntities(m[2]).trim(), url, price: esnekFiyat(decodeEntities(m[3])) });
        }
      }
      return [...gorulen.values()].slice(0, 30);
    },

    async getProduct(url, ctx, opts = {}) {
      const r = await fetchPage(url, { site: this.id, purpose: 'urun', fresh: !!opts.fresh });
      ctx.spend += r.requestsSpent;
      const html = r.body || '';
      const p = findJsonLdProduct(html);
      const offer = Array.isArray(p?.offers) ? p.offers[0] : p?.offers;
      const price = esnekFiyat(offer?.price);
      if (!p?.name || price == null) throw new Error('Filament Vakti ürün verisi (JSON-LD) sayfada bulunamadı.');

      const liste = esnekFiyat(offer?.priceSpecification?.price);
      return {
        site: this.id,
        siteName: this.name,
        url,
        title: String(p.name).trim(),
        brand: p.brand?.name || null,
        modelCode: p.sku || p.mpn || null,
        barcode: p.gtin13 || p.gtin || null,
        color: dominantColor(p.name),
        listPrice: liste && liste > price ? liste : null,
        sellingPrice: price,
        currency: offer?.priceCurrency || 'TRY',
        inStock: /InStock/i.test(offer?.availability || '') || (offer?.availability == null && !/<[^>]*class="[^"]*(tukendi|stok-yok)[^"]*"/i.test(html)),
        seller: null,
        image: Array.isArray(p.image) ? (typeof p.image[0] === 'string' ? p.image[0] : p.image[0]?.url || null) : (p.image || null),
        campaigns: [],
        shipping: kargoCikar(html, this.id),
      };
    },
  };
}