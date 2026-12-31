/**
 * IdeaSoft klasik teması — matersan.com.tr.
 *
 * Arama: /tumu-c-0?k=<sorgu> (sunucu tarafında render edilir).
 *   Kartlar: <div class="showcase-title"><a href="/urun/<slug>" title="BAŞLIK">,
 *   fiyat: <div class="showcase-price-new"> 102.000,00 TL </div>
 * Ürün sayfası: fiyat <div class="product-price-new"> TL metninde; "havale" fiyatı
 * (product-money-order) koşullu kampanya olarak eklenir.
 */
import { fetchPage } from '../scraper.js';
import { kargoCikar } from '../kargo.js';
import { dominantColor, decodeEntities, parseNum, absUrl } from '../util.js';

function kartlariCoz(html, base) {
  const gorulen = new Map();
  const re = /<div class="showcase-title">\s*<a[^>]+href="(\/urun\/[^"]+)"[^>]*title="([^"]{5,200})"/gi;
  let m;
  while ((m = re.exec(html))) {
    const url = absUrl(base, m[1]);
    gorulen.set(url, { title: decodeEntities(m[2]).trim(), url });
  }

  // fiyatlar: kart başlığı ile aynı kart içindeki showcase-price-new değeri
  // (biçim değişkendir: "102.000,00 TL", "<span>₺125</span>", "560,29 ₺" gibi)
  const fiyatKonumlari = [...html.matchAll(/<div class="showcase-title">[\s\S]{0,1200}?showcase-price-new">\s*(?:<span[^>]*>)?\s*₺?\s*([\d.,]+)/gi)];
  const sonuclar = [...gorulen.values()];
  for (const k of sonuclar) {
    const konum = html.indexOf('"' + k.title + '"');
    const uygun = fiyatKonumlari.find(x => x.index > konum - 600 && x.index < konum + 2500);
    if (uygun) k.price = parseNum(uygun[1]);
    if (konum >= 0) {
      const kartBlok = html.slice(Math.max(0, konum - 1200), konum + 1800);
      const imgM = kartBlok.match(/data-src="([^"]*myassets\/products\/[^"]+)"/i)
        || kartBlok.match(/src="([^"]*myassets\/products\/[^"]+)"/i);
      if (imgM) k.image = absUrl(base, imgM[1]);
      if (/class="[^"]*(?:out-of-stock|sold-out|stokta-yok)[^"]*"|data-selector="remind-me"|>\s*(?:Tükendi|Stokta\s*Yok|Gelince\s*Haber\s*Ver)\s*</i.test(kartBlok)) {
        k.inStock = false;
      } else if (/data-selector="add-to-cart"/i.test(kartBlok)) {
        k.inStock = true;
      }
    }
  }
  sonuclar.sort((a, b) => (a.inStock === false ? 1 : 0) - (b.inStock === false ? 1 : 0));
  return sonuclar.slice(0, 30);
}

export function ideasoftKlasikSite(cfg) {
  const { id, name, hosts, base, aramaYolu } = cfg;
  const yol = aramaYolu || '/tumu-c-0?k=';
  return {
    id,
    name,
    hosts,

    isProductUrl(url) {
      return /^\/urun\/[^/]+/.test(url.pathname);
    },

    searchUrl(q) {
      return base + yol + encodeURIComponent(q);
    },

    async searchProducts(query, ctx) {
      const r = await fetchPage(this.searchUrl(query), { site: this.id, purpose: 'arama' });
      ctx.spend += r.requestsSpent;
      let sonuclar = kartlariCoz(r.body, base);
      // IdeaSoft /arama/ "1kg" vs "1 kg" farkında sıfır sonuç verebilir; birim ekini atıp 1 kez dene.
      if (!sonuclar.length && yol.startsWith('/arama')) {
        const sade = String(query || '').replace(/\b\d+(?:[.,]\d+)?\s*(?:kg|gr|g|mm)\b/gi, ' ').replace(/\s+/g, ' ').trim();
        if (sade && sade.length >= 4 && sade !== String(query || '').trim()) {
          const r2 = await fetchPage(this.searchUrl(sade), { site: this.id, purpose: 'arama' });
          ctx.spend += r2.requestsSpent;
          sonuclar = kartlariCoz(r2.body, base);
        }
      }
      return sonuclar;
    },

    async getProduct(url, ctx, opts = {}) {
      const r = await fetchPage(url, { site: this.id, purpose: 'urun', fresh: !!opts.fresh });
      ctx.spend += r.requestsSpent;
      const html = r.body;

      const fiyatM = html.match(/class="product-price-new"[^>]*>\s*(?:<span[^>]*>)?\s*₺?\s*([\d.,]+)/i)
        || html.match(/class="product-price"[\s\S]{0,300}?₺?\s*([\d.,]+)/i)
        // son çare: bazı temalar (ör. robitshop) fiyatı product-price-old içinde gösterir
        || html.match(/class="product-price-old"[^>]*>\s*₺?\s*([\d.,]+)/i);
      if (!fiyatM) throw new Error('IdeaSoft ürün fiyatı sayfada bulunamadı (fiyat JS ile yükleniyor olabilir).');
      const price = parseNum(fiyatM[1]);

      const baslikM = html.match(/<h1[^>]*>([\s\S]{5,200}?)<\/h1>/i)
        || html.match(/<meta[^>]+property=['"]og:title['"][^>]+content=['"]([^'"]{5,200})['"]/i)
        || html.match(/<meta[^>]+content=['"]([^'"]{5,200})['"][^>]+property=['"]og:title['"]/i);
      const title = baslikM ? decodeEntities(baslikM[1].replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim() : null;
      if (!title) throw new Error('IdeaSoft ürün başlığı bulunamadı.');

      // Havale indirimi (varsa) koşullu kampanyadır: "Havale: 99.960,00 TL"
      const havaleM = html.match(/<div class="product-money-order">[\s\S]{0,200}?([\d.,]+)\s*TL/i)
        || html.match(/<div class="product-list-title">\s*Havale[\s\S]{0,200}?<div class="product-list-content">\s*₺?\s*([\d.,]+)/i);
      const kampanyalar = [];
      let listPrice = null;
      if (havaleM) {
        const havale = parseNum(havaleM[1]);
        if (havale && price && havale < price) {
          kampanyalar.push('Havale/EFT ile ' + havale.toLocaleString('tr-TR') + ' TL (yalnızca havale ödemesinde)');
        }
      }
      // İndirim öncesi fiyat (üstü çizili) varsa liste fiyatı olarak alınır
      const eskiM = html.match(/<div class="product-price-old">\s*(?:<span[^>]*>)?\s*₺?\s*([\d.,]+)/i);
      if (eskiM) {
        const eski = parseNum(eskiM[1]);
        if (eski && price && eski > price) {
          listPrice = eski;
          kampanyalar.push('Liste fiyatından indirimli');
        }
      }

      const htmlTemiz = html
        .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
        .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ');
      const anaBlok = htmlTemiz.split(/<div[^>]+class=['"][^'"]*\b(?:showcase-products|similar-products|related-products)\b/i)[0] || htmlTemiz;
      const semadakiDurum = htmlTemiz.match(/itemprop=['"]availability['"][^>]+href=['"][^'"]*\/(OutOfStock|InStock)['"]/i)?.[1]
        || htmlTemiz.match(/href=['"][^'"]*\/(OutOfStock|InStock)['"][^>]+itemprop=['"]availability['"]/i)?.[1]
        || null;
      const stokYok = semadakiDurum
        ? semadakiDurum.toLowerCase() === 'outofstock'
        : /class="[^"]*out-of-stock|remind-me-button|data-selector=['"]stock-warning['"]|gelince haber ver|tükendi|stokta yok/i.test(anaBlok);

      // Marka: temaya göre farklı yerlerde (2026-10-25: robitshop "product-brands"
      // satırını kullanıyor — yalnız product-brand arandığı için marka null kalıyordu).
      const markaM = html.match(/<div class="product-brand[^"]*"[^>]*>\s*<a[^>]*>\s*([^<]{2,50})\s*<\/a>/i)
        || html.match(/class="[^"]*product-brands[^"]*"[\s\S]{0,300}?<a[^>]*>\s*([^<]{2,50})\s*<\/a>/i)
        || html.match(/<div class="product-list-title">\s*Marka\s*<\/div>\s*<div class="product-list-content">\s*<a[^>]*>\s*([^<]{2,50})\s*<\/a>/i)
        || html.match(/"brand"\s*:\s*\{\s*"name"\s*:\s*"([^"]{2,50})"/i);

      return {
        site: this.id,
        siteName: this.name,
        url,
        title,
        brand: markaM ? decodeEntities(markaM[1]).trim() : null,
        modelCode: (html.match(/Stok Kodu[:\s]*<\/[^>]+>\s*<[^>]+>\s*([A-Z0-9][A-Z0-9\-./]{3,30})/i)?.[1]) || null,
        barcode: null,
        color: dominantColor(title),
        listPrice,
        sellingPrice: price,
        currency: 'TRY',
        inStock: !stokYok,
        seller: null,
        image: (html.match(/<meta[^>]+property=['"]og:image['"][^>]+content=['"]([^'"]+)['"]/i)?.[1])
          || (html.match(/<meta[^>]+content=['"]([^'"]+)['"][^>]+property=['"]og:image['"]/i)?.[1])
          || (html.match(/<img[^>]+class=['"][^'"]*product-image[^'"]*['"][^>]+src=['"]([^'"]+)['"]/i)?.[1])
          || null,
        campaigns: kampanyalar,
        shipping: kargoCikar(r.body, this.id),
      };
    },
  };
}
