/**
 * T-Soft platformu (Türk e-ticaret altyapısı).
 *
 * Kullanıcı istediği üzerine eklenen 3D baskı sitelerinden 6'sı bu platformu kullanıyor:
 *   robotistan, robolinkmarket, direnc, motorobit, filamentsan, 3dortgen (shop.3dortgen.com)
 *
 * Arama: /arama?q=<sorgu>
 *   1) Yeni temalar sayfaya JSON-LD ItemList gömer: her öge tam Product verisi içerir
 *      (name, sku, gtin13, brand, offers.price) — robotistan, robolinkmarket, filamentsan.
 *   2) Eski/yeni temalarda DOM kartları: "baslik" (product-title bağlantıları) ya da
 *      "url" (data-toggle="product-url" + title) — direnc, motorobit, 3dortgen.
 *
 * Ürün sayfası:
 *   1) JSON-LD @graph içinde Product (name, sku, gtin13, brand, offers.price).
 *   2) Vue temaları bazı durumlarda sayfa yerine T-Soft "blog JSON"u döndürür:
 *      [{BLOCK_NAME:"Ürün Detayı", VARIABLES:{P:{TITLE, PRICE_SELL, VAT, DISPLAY_VAT, ...}}}]
 */
import { fetchPage } from '../scraper.js';
import { kargoCikar } from '../kargo.js';
import { findJsonLdProduct, extractJsonLd, dominantColor, extractColors, toLowerTr, decodeEntities, parseNum, absUrl } from '../util.js';
import { kdvDahilFiyat, kdvOraniBul, VARSAYILAN_KDV_ORANI } from '../kdv.js';
import { gorselDosyaAdindanTonBul } from '../gorselRenkAnaliz.js';
import {
  extractSelfHealingPrice, extractSelfHealingTitle,
  extractSelfHealingImage, extractSelfHealingBrand,
} from '../selfHealingParser.js';

/** T-Soft'ta ürün olmayan sayfa yolları (kategori, marka, yardımcı sayfalar). */
const TSOFT_HARIC_YOLLAR = /^\/(arama|sepet|kategori|marka|sayfa|uyelik|uyye|iletisim|kampanya|blog|magaza|hakkimizda|gizlilik|kvkk|odeme|kargo|iade|siparis|favori|indirim|yeni|tumu|firsatlar|destek|sss|sozluk|coin|cookie|live-search)/i;

/** Sayfadaki JSON-LD ItemList ürünlerini tam veriyle çıkarır. */
function itemListUrunleri(html) {
  const dugumler = extractJsonLd(html).flatMap(d => d['@graph'] || (Array.isArray(d) ? d : [d]));
  const listeler = dugumler.filter(o => o?.['@type'] === 'ItemList');
  const urunler = [];
  for (const liste of listeler) {
    for (const e of (liste.itemListElement || [])) {
      const p = e?.item || e;
      if (p?.['@type'] === 'Product' && p.name && p.url) urunler.push(p);
    }
  }
  return urunler;
}

/** T-Soft blog-JSON yanıtından ürün nesnesi çıkarır (yoksa null). */
function blogJsonUrunu(body) {
  let bloklar;
  try { bloklar = JSON.parse(body); } catch { return null; }
  if (!Array.isArray(bloklar)) return null;
  const P = bloklar.find(b => b?.VARIABLES?.P?.TITLE)?.VARIABLES.P;
  return P || null;
}

/** T-Soft mağaza aramalarında (ör. Robolink Market) ürün başlıkları İngilizce
 *  olduğu için "yeşil" gibi Türkçe renk kelimeleri bazen 0 eşleşme döndürür. */
const TSOFT_TR_EN_RENK = [
  ['siyah', 'black'], ['beyaz', 'white'], ['kırmızı', 'red'], ['kirmizi', 'red'],
  ['mavi', 'blue'], ['yeşil', 'green'], ['yesil', 'green'], ['sarı', 'yellow'], ['sari', 'yellow'],
  ['turuncu', 'orange'], ['mor', 'purple'], ['pembe', 'pink'], ['gri', 'grey'],
  ['kahverengi', 'brown'], ['bej', 'beige'], ['altın', 'gold'], ['altin', 'gold'],
  ['gümüş', 'silver'], ['gumus', 'silver'], ['şeffaf', 'transparent'], ['seffaf', 'transparent'],
  ['lacivert', 'navy'], ['turkuaz', 'turquoise'], ['bordo', 'burgundy'],
  ['bakır', 'copper'], ['bakir', 'copper'], ['bronz', 'bronze'], ['haki', 'olive'],
  ['zümrüt', 'emerald'], ['zumrut', 'emerald'], ['nane', 'mint'], ['zeytin', 'olive'],
  ['krem', 'cream'], ['lavanta', 'lavender'], ['lila', 'lilac'],
];

function tsoftIngilizceRenkSorgusu(sorgu) {
  const kelimeler = String(sorgu || '').trim().split(/\s+/);
  let degisti = false;
  const yeni = kelimeler.map((k) => {
    const kl = toLowerTr(k);
    for (const [tr, en] of TSOFT_TR_EN_RENK) {
      if (kl === tr || kl === `${tr}i` || kl === `${tr}ı`) {
        degisti = true;
        return en;
      }
    }
    return k;
  });
  return degisti ? yeni.join(' ') : null;
}

function tsoftRenkListesiniCoz(html, base, tema, kdvDahil) {
  // 1) JSON-LD ItemList — tam ürün verisi (fiyat, stok, görsel, model kodu, barkod dahil)
  const liste = itemListUrunleri(html);
  if (liste.length) {
    const oran = kdvOraniBul(html) ?? VARSAYILAN_KDV_ORANI;
    const kdvCarpan = kdvDahil ? (1 + oran / 100) : 1;
    const cozulmus = liste.map(p => {
      const ham = parseNum(p.offers?.price);
      const avail = String(p.offers?.availability || '');
      let inStock;
      if (/OutOfStock|SoldOut|Discontinued/i.test(avail)) inStock = false;
      else if (/InStock|LimitedAvailability|OnlineOnly/i.test(avail)) inStock = true;
      const rawImg = Array.isArray(p.image)
        ? (typeof p.image[0] === 'string' ? p.image[0] : p.image[0]?.url || null)
        : (typeof p.image === 'string' ? p.image : p.image?.url || null);
      return {
        title: p.name,
        url: p.url,
        price: ham != null && kdvCarpan !== 1
          ? Math.round(ham * kdvCarpan * 100) / 100
          : ham,
        brand: p.brand?.name || null,
        modelCode: p.sku || null,
        barcode: p.gtin13 || null,
        color: dominantColor(p.name) || dominantColor(p.url) || null,
        image: rawImg ? absUrl(base, rawImg) : null,
        ...(inStock !== undefined ? { inStock } : {}),
      };
    });
    // Stokta olan ürünler tükenmiş ürünlerin önüne geçer (örn. Robo90 tükenmiş ürün stokluyu ezmesin).
    cozulmus.sort((a, b) => (a.inStock === false ? 1 : 0) - (b.inStock === false ? 1 : 0));
    return cozulmus;
  }

  // 2) DOM kartları
  const gorulen = new Map();
  if (tema === 'baslik') {
    const re = /<a[^>]*href="([^"]+)"[^>]*class="[^"]*product-title[^"]*"[^>]*>([\s\S]*?)<\/a>/gi;
    let m;
    while ((m = re.exec(html))) {
      const url = absUrl(base, m[1]);
      const title = decodeEntities(m[2].replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
      if (title.length > 3) gorulen.set(url, { title, url, color: dominantColor(title) || dominantColor(url) || null });
    }
  } else {
    const re = /<a[^>]*data-toggle="product-url"[^>]*title="([^"]{5,200})"[^>]*href="([^"]+)"/gi;
    const re2 = /<a[^>]*href="([^"]+)"[^>]*data-toggle="product-url"[^>]*title="([^"]{5,200})"/gi;
    let m;
    while ((m = re.exec(html))) {
      const url = absUrl(base, m[2]);
      const title = decodeEntities(m[1]).trim();
      if (!TSOFT_HARIC_YOLLAR.test(new URL(url).pathname)) gorulen.set(url, { title, url, color: dominantColor(title) || dominantColor(url) || null });
    }
    while ((m = re2.exec(html))) {
      const url = absUrl(base, m[1]);
      const title = decodeEntities(m[2]).trim();
      if (!TSOFT_HARIC_YOLLAR.test(new URL(url).pathname)) gorulen.set(url, { title, url, color: dominantColor(title) || dominantColor(url) || null });
    }
  }
  return [...gorulen.values()];
}

export function tsoftSite(cfg) {
  const { id, name, hosts, base, tema = 'url', aramaYolu = '/arama?q=', kdvDahil = false } = cfg;
  return {
    id,
    name,
    hosts,

    isProductUrl(url) {
      const p = url.pathname;
      if (TSOFT_HARIC_YOLLAR.test(p)) return false;
      if (/\.(aspx|html?|php|shtml|xhtml|jpg|png|webp|css|js)$/i.test(p)) return false;
      // ürünler tek parçalı slug: /urun-adi-1-75mm-siyah
      const parca = p.split('/').filter(Boolean);
      return parca.length === 1 && p.length > 10;
    },

    searchUrl(q) {
      return base + aramaYolu + encodeURIComponent(q);
    },

    async searchProducts(query, ctx, opts = {}) {
      const r = await fetchPage(this.searchUrl(query), { site: this.id, purpose: 'arama', fresh: !!opts?.fresh });
      ctx.spend += r.requestsSpent;
      const ilkSonuclar = tsoftRenkListesiniCoz(r.body, base, tema, kdvDahil);

      // Türkçe renk aramasında T-Soft İngilizce başlıkları kaçırıyorsa (ör. Robolink Market:
      // "sunlu yeşil pla" → başka markaların yeşil ürünlerini veya Sunlu'nun turuncu/gri ürünlerini döner,
      // "sunlu green pla" → Sunlu Olive/Sprout/Green ürünlerini döner)
      // İngilizce renk karşılığıyla 1 yedek arama yapıp tam eşleşenleri öne al.
      const qRenk = extractColors(query);
      const enSorgu = qRenk.length ? tsoftIngilizceRenkSorgusu(query) : null;
      const renkEslesti = (u) => {
        const uRenk = extractColors(`${u.title || ''} ${String(u.url || '').replace(/[-_/]+/g, ' ')}`);
        return qRenk.some(renk => uRenk.includes(renk));
      };
      const sorguAnaKelimeler = toLowerTr(query)
        .replace(/[^\p{L}\p{N}+]+/gu, ' ')
        .trim()
        .split(/\s+/)
        .filter(w => w.length >= 2 && extractColors(w).length === 0);
      const tamEslesirMi = (u) => {
        if (!renkEslesti(u)) return false;
        const hay = toLowerTr(`${u.title || ''} ${String(u.url || '').replace(/[-_/]+/g, ' ')}`);
        return sorguAnaKelimeler.every(w => hay.includes(w));
      };
      if (enSorgu && enSorgu.toLowerCase() !== String(query).toLowerCase() && !ilkSonuclar.some(tamEslesirMi)) {
        try {
          const r2 = await fetchPage(this.searchUrl(enSorgu), { site: this.id, purpose: 'arama', fresh: !!opts?.fresh });
          ctx.spend += r2.requestsSpent;
          const enSonuclar = tsoftRenkListesiniCoz(r2.body, base, tema, kdvDahil);
          if (enSonuclar.length) {
            const birlesik = new Map();
            for (const u of enSonuclar) birlesik.set(u.url, u);
            for (const u of ilkSonuclar) if (!birlesik.has(u.url)) birlesik.set(u.url, u);
            return [...birlesik.values()]
              .sort((a, b) => (tamEslesirMi(b) ? 2 : (renkEslesti(b) ? 1 : 0)) - (tamEslesirMi(a) ? 2 : (renkEslesti(a) ? 1 : 0)))
              .slice(0, 30);
          }
        } catch {
          // yedek arama başarısızsa ilk sonuçları döndür
        }
      }
      return ilkSonuclar.slice(0, 30);
    },

    async getProduct(url, ctx, opts = {}) {
      const r = await fetchPage(url, { site: this.id, purpose: 'urun', fresh: !!opts.fresh });
      ctx.spend += r.requestsSpent;

      // 1) JSON-LD Product
      const p = findJsonLdProduct(r.body);
      if (p?.name) {
        const hamFiyat = parseNum(p.offers?.price);
        // 🧾 KDV: sayfada "KDV Dahil" varsa o kullanılır; yalnızca "+ KDV" varsa
        // ya da mağaza KDV hariç yayımlıyorsa (direnc.net) KDV eklenir.
        const kdv = kdvDahilFiyat(r.body, hamFiyat, { zorunlu: kdvDahil });
        const price = kdv.fiyat;
        const hamListe = parseNum(p.offers?.priceSpecification?.price) || null;
        // Liste fiyatı da KDV hariç yayımlanmışsa aynı oranla yükseltilir.
        const listeAyarli = hamListe != null && kdv.uygulandi && kdv.haric != null && hamListe <= kdv.haric
          ? Math.round(hamListe * (1 + kdv.oran / 100) * 100) / 100
          : hamListe;
        const listPrice = listeAyarli != null && price && listeAyarli > price ? listeAyarli : null;
        const gorsel = Array.isArray(p.image) ? (typeof p.image[0] === 'string' ? p.image[0] : p.image[0]?.url || null) : (p.image || null);
        return {
          site: this.id,
          siteName: this.name,
          url,
          title: p.name,
          brand: p.brand?.name || null,
          modelCode: p.sku || p.mpn || null,
          barcode: p.gtin13 || p.gtin || null,
          color: dominantColor(p.name) || (gorsel ? gorselDosyaAdindanTonBul(gorsel)?.renkAilesi : null) || null,
          listPrice,
          sellingPrice: price,
          // KDV şeffaflığı (2026-10-31): fiyat KDV dahil; hariç tutar varsa taşınır.
          vatIncluded: kdv.fiyat != null ? true : null,
          vatRate: kdv.uygulandi ? kdv.oran : null,
          priceExVat: kdv.haric,
          currency: p.offers?.priceCurrency || 'TRY',
          inStock: /InStock/i.test(p.offers?.availability || '') || p.offers?.availability == null,
          seller: p.seller?.name || null,
          image: gorsel,
          campaigns: [],
          shipping: kargoCikar(r.body, this.id),
        };
      }

      // 2) T-Soft blog-JSON (Vue temaları)
      const P = blogJsonUrunu(r.body);
      if (P?.TITLE) {
        // DISPLAY_VAT=1: PRICE_SELL KDV hariçtir, gösterimde KDV eklenir (558 * 1.20 = 669.6 gibi).
        const kdvOran = parseNum(P.VAT) || kdvOraniBul(r.body) || VARSAYILAN_KDV_ORANI;
        const fiyatHam = parseNum(P.PRICE_SELL);
        let price = fiyatHam != null
          ? (P.DISPLAY_VAT === '1' ? fiyatHam * (1 + kdvOran / 100) : fiyatHam)
          : null;
        // Sayfadaki görünür "KDV Dahil / + KDV" ifadesi blog JSON'dan daha güvenilir.
        const sayfaKdv = kdvDahilFiyat(r.body, price, { zorunlu: kdvDahil });
        if (sayfaKdv.uygulandi && sayfaKdv.fiyat != null) price = sayfaKdv.fiyat;
        const listeHam = parseNum(P.PRICE_NOT_DISCOUNTED);
        const liste = listeHam != null && sayfaKdv.uygulandi && sayfaKdv.haric != null && listeHam <= sayfaKdv.haric
          ? Math.round(listeHam * (1 + (sayfaKdv.oran || kdvOran) / 100) * 100) / 100
          : listeHam;
        const kampanyalar = [];
        const havale = parseNum(P.PRICE_MONEY_ORDER);
        if (havale && price && havale < price) kampanyalar.push('Havale/EFT ile ' + havale.toLocaleString('tr-TR') + ' TL (yalnızca havale ödemesinde)');
        if (P.DISCOUNT_PERCENT > 0) kampanyalar.push('Liste fiyatından %' + P.DISCOUNT_PERCENT + ' indirim');
        return {
          site: this.id,
          siteName: this.name,
          url,
          title: P.TITLE,
          brand: typeof P.BRAND === 'string' ? P.BRAND : (P.BRAND?.name || null),
          modelCode: P.PRODUCT_CODE || P.MODEL || null,
          barcode: P.BARCODE || P.MPN || null,
          color: dominantColor(P.TITLE),
          listPrice: liste != null && price && liste > price ? liste : null,
          sellingPrice: price,
          // KDV şeffaflığı (2026-10-31)
          vatIncluded: price != null ? true : null,
          vatRate: sayfaKdv.uygulandi ? sayfaKdv.oran : kdvOran,
          priceExVat: sayfaKdv.haric,
          currency: 'TRY',
          inStock: P.IN_STOCK !== false && P.IN_STOCK !== '0' && P.IS_ACTIVE !== '0',
          seller: null,
          image: P.IMAGE?.MEDIUM || P.IMAGE?.SMALL || null,
          campaigns: kampanyalar,
          shipping: P.IS_CARGO_FREE
            ? { fee: 0, freeOver: null, applies: false, note: 'Kargo bedava' }
            : kargoCikar(r.body, this.id),
        };
      }

      // 3) 2026-11-13: self-healing kaskad — JSON-LD/blog JSON ikisi de yoksa
      // (tema değişti, Vue blog nesnesi kaldırıldı) fiyatı 5 kademeli ağdan kurtar.
      const html = r.body || '';
      const kurtarilan = extractSelfHealingPrice(html, null, this.name);
      const kurtarilanBaslik = extractSelfHealingTitle(html);
      if (kurtarilan.fiyat != null && kurtarilanBaslik) {
        return {
          site: this.id,
          siteName: this.name,
          url,
          title: kurtarilanBaslik,
          brand: extractSelfHealingBrand(html),
          modelCode: null,
          barcode: null,
          color: dominantColor(kurtarilanBaslik),
          listPrice: null,
          sellingPrice: kurtarilan.fiyat,
          vatIncluded: true,
          vatRate: null,
          priceExVat: null,
          currency: 'TRY',
          inStock: !/tükendi|stokta yok|out-of-stock|sold-out/i.test(html),
          seller: null,
          image: extractSelfHealingImage(html),
          campaigns: [],
          shipping: kargoCikar(html, this.id),
        };
      }

      throw new Error('T-Soft ürün verisi sayfada bulunamadı (JSON-LD ya da blog JSON yok).');
    },
  };
}
