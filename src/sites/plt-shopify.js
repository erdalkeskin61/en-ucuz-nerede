/**
 * Shopify platformu — 3dteknomarket.com, porima3d.com.
 *
 * Arama: /search/suggest.json (resmî Shopify arama ucu; JSON döner, fiyat içerir).
 * Ürün sayfası: /products/<handle>.js (resmî JSON ucu; varyant fiyatları kuruş cinsinden).
 *
 * VARYANT SEÇİMİ (2026-11-03)
 * ---------------------------
 * Ölçülen sorun: porima3d.com'da "Porima PLA Filament" ürününün **36 varyantı** var
 * (18 renk × 1kg/3kg). Eski kod yalnızca `variants[0]` okuyordu; bu çoğu zaman
 * "Naturel 1kg" idi. Sonuç: kaynak ürün "Beyaz" iken aday "Naturel" sayılıyor,
 * renk uyuşmazlığı yüzünden doğru fiyat "en ucuz" listesine girmiyordu.
 * Ayrıca 3kg varyantı seçilirse gramaj koruması ürünü tamamen reddediyordu.
 *
 * Seçim sırası:
 *   1. URL'de `?variant=<id>` varsa → o varyant (kullanıcı zaten onu açmış).
 *   2. `opts.kaynak` (pipeline'ın kaynak ürünü) varsa → renk + net ağırlık
 *      eşleşmesine göre en iyi varyant. Uydurma yok: puan yalnızca gerçek
 *      eşleşmeden gelir; eşleşme yoksa stokta olan ilk varyant seçilir.
 *   3. Shopify'ın `selected_or_first_available_variant` alanı, yoksa stokta
 *      olan ilk varyant, yoksa ilk varyant.
 */
import { fetchPage } from '../scraper.js';
import { kargoCikar } from '../kargo.js';
import { dominantColor, extractColors, sameColor, magazaAdiMarkaMi, gercekMarkaBul, fiyatCikar, paraBirimiNormalize } from '../util.js';
import { miktarCikar } from '../birimFiyat.js';

/** Marka adını başlığa yalnızca başlıkta geçmiyorsa ve mağaza kendi adını
 *  satıcı alanı olarak basmamışsa ekler ("Filamenthane eSUN PLA+" hatasını önler). */
function markaliBaslik(vendor, title, siteId = null, siteName = null) {
  const t = String(title || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const v = String(vendor || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  if (!v) return t;
  if (siteId && magazaAdiMarkaMi(v, siteId, siteName)) {
    const gercek = gercekMarkaBul(v, t, siteId, siteName);
    if (!gercek || !magazaAdiMarkaMi(gercek, siteId, siteName)) return t;
  }
  const norm = (x) => x.toLocaleLowerCase('tr-TR');
  return norm(t).includes(norm(v)) ? t : (v + ' ' + t);
}

/**
 * HTML `<pre>` sarmalaması veya HTML entity kaçışı içeren yanıtları güvenle
 * JSON nesnesine çevirir (2026-11-09).
 *
 * NEDEN: ScraperAPI kredisi bittiğinde/doğrudan istek engellendiğinde devreye
 * giren yerel Chromium, `/products/x.js` ve `/search/suggest.json` gibi saf JSON
 * uçlarını kendi görüntüleyicisiyle `<pre>` içine sarıyor. `JSON.parse` `<`
 * görünce SyntaxError atıyor ve 3 mağazadan (porima3d, 3dteknomarket,
 * filamenthane) fiyat okunamıyordu.
 *
 * Sıra: ham metin → `<pre>` içi → entity çözümü. Hiçbiri tutmazsa ilk 120
 * karakteri hata mesajına koyar (teşhis için, sessiz yutma yok).
 *
 * @param {string} metin yanıt gövdesi
 * @param {string} hataMesaji fırlatılacak hatanın başlığı
 * @returns {any} ayrıştırılmış JSON
 */
export function guvenliJsonAyristir(metin, hataMesaji) {
  const ham = String(metin ?? '');
  const adaylar = [];
  const ekle = (x) => {
    const s = String(x ?? '').trim();
    if (s && !adaylar.includes(s)) adaylar.push(s);
  };

  ekle(ham);

  // <pre> sarmalaması: içeriği çıkar.
  const pre = ham.match(/<pre[^>]*>([\s\S]*?)<\/pre>/i);
  if (pre) ekle(pre[1]);

  // Entity kaçışları (&quot;, &amp;, &lt;, &gt;) — yalnızca gerekirse.
  for (const aday of [...adaylar]) {
    if (aday.includes('&')) {
      ekle(aday
        .replace(/&quot;/g, '"')
        .replace(/&#0*39;|&apos;/g, "'")
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&'));
    }
  }

  const nesneMi = (v) => v !== null && typeof v === 'object';

  // 1) Nesne/dizi döndüren ilk adayı kullan.
  let sonHata = null;
  let ilkBasari = null;
  for (const aday of adaylar) {
    try {
      const v = JSON.parse(aday);
      if (ilkBasari === null) ilkBasari = v;
      if (nesneMi(v)) return v;
    } catch (e) {
      sonHata = e;
    }
  }

  // 2) Çift kodlanmış JSON dizesi ("{\"id\":1}") → bir kez daha çöz.
  for (const aday of adaylar) {
    try {
      const birinci = JSON.parse(aday);
      if (typeof birinci === 'string') {
        const ikinci = JSON.parse(birinci);
        if (nesneMi(ikinci)) return ikinci;
      }
    } catch { /* sonraki aday */ }
  }

  // 3) Nesne değil ama geçerli JSON (sayı/true) → yine de döndür.
  if (ilkBasari !== null) return ilkBasari;

  const ornek = String(ham).replace(/\s+/g, ' ').trim().slice(0, 120) || '(boş yanıt)';
  const ayrinti = sonHata?.message ? ` — ${sonHata.message}` : '';
  throw new Error(`${hataMesaji} (Gelen veri: ${ornek}…)${ayrinti}`);
}

/** Varyant başlığı + option değerlerinden renk ve net ağırlığı (gram) çıkarır. */
function varyantBilgisi(v) {
  const parcalar = [v?.title, v?.option1, v?.option2, v?.option3]
    .filter(x => x && !/^default\s+title$/i.test(String(x).trim()));
  const baslik = parcalar.join(' ');
  const m = miktarCikar(baslik);
  return {
    renk: dominantColor(baslik),
    gram: m.gram,
  };
}

/**
 * Kaynak ürünle en iyi eşleşen varyantı seçer.
 * @param {Array} variants Shopify varyantları
 * @param {object|null} kaynak pipeline kaynak ürünü ({title, color, modelCode, barcode})
 */
export function enIyiVaryant(variants, kaynak = null) {
  const liste = Array.isArray(variants) ? variants.filter(Boolean) : [];
  if (!liste.length) return null;
  if (!kaynak?.title) {
    // Kaynak yok: stokta olan ilk varyant, yoksa ilk varyant.
    return liste.find(v => v.available !== false) || liste[0];
  }

  const kaynakMiktar = miktarCikar(kaynak.title);
  const kaynakRenk = kaynak.color || dominantColor(kaynak.title || '');
  const kaynakSku = String(kaynak.modelCode || '').trim().toUpperCase();
  const kaynakBarkod = String(kaynak.barcode || '').trim();

  let enIyi = null;
  let enIyiPuan = -Infinity;
  for (const v of liste) {
    const vb = varyantBilgisi(v);
    let puan = 0;
    let kanit = false;
    let kesinKimlik = false;
    let renkCakisma = false;

    // Barkod / SKU birebir → kesin kanıt, tartışmasız.
    if (kaynakBarkod && v.barcode && String(v.barcode).trim() === kaynakBarkod) {
      puan += 100; kanit = true; kesinKimlik = true;
    }
    if (kaynakSku && v.sku && String(v.sku).trim().toUpperCase() === kaynakSku) {
      puan += 100; kanit = true; kesinKimlik = true;
    }

    // Net ağırlık: iki tarafta da okunabiliyorsa belirleyici.
    if (kaynakMiktar.gram != null && vb.gram != null) {
      const oran = vb.gram / kaynakMiktar.gram;
      if (Math.abs(oran - 1) <= 0.02) { puan += 10; kanit = true; }
      else puan -= 20;                       // 3kg ↔ 1kg: kesin farklı paket
    }

    // Renk: yalnızca iki tarafta da okunabiliyorsa.
    if (kaynakRenk && vb.renk) {
      if (sameColor(kaynakRenk, vb.renk)) { puan += 8; kanit = true; }
      else { puan -= 12; renkCakisma = true; }
    }

    // Stokta olan tercih edilir (ama kanıtın önüne geçmez).
    if (v.available !== false) puan += 1;

    if (puan > enIyiPuan) {
      enIyiPuan = puan;
      enIyi = {
        ...v,
        _kanit: kanit && (kesinKimlik || (!renkCakisma && puan > 0)),
        _puan: puan,
        _renkCakisma: renkCakisma,
      };
    }
  }

  // Hiçbir kanıt yoksa (renk/ağırlık okunamadı): stokta olan ilk varyant.
  // Renk çakışsa da gramaj tercihini koru (_kanit=false → stokta-ilk olarak işaretlenir).
  if (!enIyi || (!enIyi._kanit && !enIyi._renkCakisma)) {
    return liste.find(v => v.available !== false) || liste[0];
  }
  return enIyi;
}

const TERIM_ESANLAMLILARI = {
  filament: ['filament', 'フィラメント', 'bobine', '耗材', '线材', 'пластик', 'филамент'],
  耗材: ['filament', 'pla', 'petg', 'abs', 'tpu', 'asa', '耗材', '线材'],
  线材: ['filament', 'pla', 'petg', 'abs', 'tpu', 'asa', '耗材', '线材'],
  树脂: ['resin', '樹脂', '树脂', '光敏'],
  光敏树脂: ['resin', '樹脂', '树脂', '光敏'],
  打印机: ['printer', '列印機', '打印机', '3d printer'],
  '3d打印机': ['printer', '列印機', '3d'],
  套装: ['combo', 'kit', 'bundle', 'pack', '套装'],
  '1kg': ['1kg', '1 kg', '1000g', '1公斤'],
};

/**
 * `/products.json` yedeğinde çok dilli ürün ve varyant/renk eşleşmesi (başlık, tip, marka, etiket, varyantlar).
 * `filament` gibi sorgular JP (`フィラメント`) / FR (`bobine`) kataloglarını, `turuncu` ise `Vibrant Orange` varyantını da kapsar.
 */
const MALZEME_SOZLUGU = new Set(['pla', 'petg', 'abs', 'tpu', 'asa', 'pa', 'pa12', 'pc', 'hips', 'pva', 'peek', 'pei']);

function shopifyUrunSorguyaUyar(p, kelimeler) {
  if (!kelimeler.length) return true;
  const varyantMetni = Array.isArray(p.variants)
    ? p.variants.map(v => `${v?.title || ''} ${v?.option1 || ''} ${v?.option2 || ''} ${v?.option3 || ''}`).join(' ')
    : '';
  const bas = `${p.vendor || ''} ${p.title || ''} ${p.product_type || ''} ${(p.tags || []).join(' ')} ${varyantMetni}`.toLowerCase();
  const basRenkler = extractColors(bas);
  // "pla filament" gibi aramalarda başlığında yalnız "THE K6™ PLA" yazan mağazalar için
  // yanında malzeme kelimesi varsa jenerik "filament" kelimesini zorunlu tutma.
  const baskaSomutVar = kelimeler.some(w => MALZEME_SOZLUGU.has(w));
  return kelimeler.every(w => {
    if (w === 'filament' && baskaSomutVar && [...MALZEME_SOZLUGU].some(m => bas.includes(m))) {
      return true;
    }
    const alternatifler = TERIM_ESANLAMLILARI[w];
    if (alternatifler ? alternatifler.some(t => bas.includes(t)) : bas.includes(w)) return true;
    if (basRenkler.length) {
      const wRenk = extractColors(w);
      if (wRenk.length && basRenkler.some(br => wRenk.some(wr => sameColor(wr, br)))) return true;
    }
    return false;
  });
}

/** Seçilen Shopify varyantının kendi görselini döndürür; yoksa ana ürün görseline düşer. */
function shopifyVaryantGorseli(js, v) {
  const raw = (src) => {
    if (!src) return null;
    const s = typeof src === 'string' ? src : (src.src || src.url || null);
    if (!s) return null;
    return s.startsWith('//') ? 'https:' + s : s;
  };
  if (v) {
    const direkt = raw(v.featured_image) || raw(v.featured_media?.preview_image);
    if (direkt) return direkt;
    const imgs = Array.isArray(js?.images) ? js.images : [];
    const eslesen = imgs.find(img =>
      img && typeof img === 'object'
      && ((v.image_id && img.id === v.image_id)
        || (v.id && Array.isArray(img.variant_ids) && img.variant_ids.includes(v.id)))
    );
    const eslesenUrl = raw(eslesen);
    if (eslesenUrl) return eslesenUrl;
  }
  return raw(js?.images?.[0]) || raw(js?.featured_image) || null;
}

export function shopifySite(cfg) {
  const { id, name, hosts, base, pathPrefix = null, currencyQuery = false } = cfg;
  const market = cfg.market || 'tr';
  const currency = paraBirimiNormalize(cfg.currency || 'TRY');
  const temizPrefix = pathPrefix ? '/' + String(pathPrefix).replace(/^\/+|\/+$/g, '') : '';
  const paraParam = currencyQuery ? ('?currency=' + encodeURIComponent(currency)) : '';

  const jsonFiyatOku = (ham, bolYuz = false) => {
    if (ham == null || ham === '') return null;
    if (typeof ham === 'number') {
      if (!Number.isFinite(ham) || ham <= 0) return null;
      return bolYuz ? ham / 100 : ham;
    }
    const n = parseFloat(String(ham).replace(/,/g, ''));
    if (!Number.isFinite(n) || n <= 0) return null;
    return bolYuz ? n / 100 : n;
  };

  return {
    id,
    name,
    market,
    currency,
    hosts,

    isProductUrl(url) {
      return /^(?:\/[a-z]{2}(?:-[a-z]{2})?)?\/products\/[^/]+/i.test(url.pathname);
    },

    ...(typeof cfg.matchesUrl === 'function'
      ? { matchesUrl: cfg.matchesUrl }
      : temizPrefix
        ? {
            matchesUrl(url) {
              const p = url.pathname.toLowerCase();
              const pf = temizPrefix.toLowerCase();
              return p === pf || p.startsWith(pf + '/');
            },
          }
        : {}),

    searchUrl(q) {
      return base + '/search?q=' + encodeURIComponent(q);
    },

    async searchProducts(query, ctx) {
      // Shopify JP/TW/CN mağazaları `/search/suggest.json` ucunda HTTP 417
      // ("Unsupported buyer locale") döndürebilir; JP/CN/JPY/TWD için doğrudan /products.json'a geç.
      if (market !== 'jp' && market !== 'cn' && currency !== 'JPY' && currency !== 'TWD') {
        const url = base + '/search/suggest.json?q=' + encodeURIComponent(query)
          + '&resources[type]=product&resources[limit]=10&resources[options][fields]=title,product_type,variants.title,tag';
        try {
          const r = await fetchPage(url, { site: this.id, purpose: 'arama' });
          ctx.spend += r.requestsSpent;
          const data = guvenliJsonAyristir(r.body, 'Shopify arama yanıtı JSON değil.');
          const urunler = data?.resources?.results?.products || [];
          if (urunler.length) {
            return urunler.map(u => ({
              title: markaliBaslik(u.vendor, u.title, this.id, this.name),
              url: base + '/products/' + u.handle,
              price: u.price != null ? jsonFiyatOku(u.price, false) : null,
              brand: gercekMarkaBul(u.vendor, u.title, this.id, this.name),
              image: u.featured_image?.url || (typeof u.image === 'string' ? u.image : null) || null,
              ...(typeof u.available === 'boolean' ? { inStock: u.available } : {}),
            })).filter(u => u.title && u.url)
              .sort((a, b) => (a.inStock === false ? 1 : 0) - (b.inStock === false ? 1 : 0));
          }
        } catch { /* suggest.json devre dışı: products.json yedeğine geç */ }
      }

      // Yedek: /products.json?limit=250 içinden sorgu kelimeleriyle eşleşen ürünleri çıkar.
      const rp = await fetchPage(base + '/products.json?limit=250', { site: this.id, purpose: 'arama' });
      ctx.spend += rp.requestsSpent;
      const pJson = guvenliJsonAyristir(rp.body, 'Shopify products.json yanıtı JSON değil.');
      const tumu = Array.isArray(pJson?.products) ? pJson.products : [];
      const kelimeler = String(query || '').toLowerCase().split(/\s+/).filter(w => w.length >= 2);
      const sorguRenk = dominantColor(query);
      return tumu
        .filter(p => shopifyUrunSorguyaUyar(p, kelimeler))
        .map(p => {
          const v0 = sorguRenk
            ? (enIyiVaryant(p.variants, { title: query, color: sorguRenk }) || {})
            : ((p.variants || []).find(v => v.available !== false) || p.variants?.[0] || {});
          return {
            title: markaliBaslik(p.vendor, p.title, this.id, this.name),
            url: base + '/products/' + p.handle,
            price: jsonFiyatOku(v0.price, false),
            brand: gercekMarkaBul(p.vendor, p.title, this.id, this.name),
            inStock: v0.available !== false,
            image: shopifyVaryantGorseli(p, v0),
          };
        })
        .filter(u => u.title && u.url && u.price > 0)
        .sort((a, b) => (a.inStock === false ? 1 : 0) - (b.inStock === false ? 1 : 0))
        .slice(0, 12);
    },

    async getProduct(url, ctx, opts = {}) {
      const u = new URL(url);
      const handle = u.pathname.match(/\/products\/([^/?#]+)/)?.[1];
      if (!handle) throw new Error('Shopify ürün bağlantısı anlaşılamadı.');

      // JPY gibi sıfır-ondalıklı para birimlerinde REST `.json` daima kuruşsuz tam Yen döndürür;
      // diğerlerinde Ajax `.js` önce denenir, hata/engel varsa `.json` yedeğine düşülür.
      let js = null;
      let restMod = false;
      let kargoHtml = '';
      if (currency !== 'JPY') {
        try {
          const r = await fetchPage(base + '/products/' + handle + '.js' + paraParam, { site: this.id, purpose: 'urun', fresh: !!opts.fresh });
          ctx.spend += r.requestsSpent;
          kargoHtml = r.body;
          js = guvenliJsonAyristir(r.body, 'Shopify ürün yanıtı (.js ucu) JSON değil.');
        } catch { js = null; }
      }
      if (!js?.title) {
        const r2 = await fetchPage(base + '/products/' + handle + '.json' + paraParam, { site: this.id, purpose: 'urun', fresh: !!opts.fresh });
        ctx.spend += r2.requestsSpent;
        kargoHtml = r2.body;
        const d2 = guvenliJsonAyristir(r2.body, 'Shopify ürün yanıtı (.json ucu) JSON değil.');
        js = d2?.product || null;
        restMod = true;
      }
      if (!js?.title) throw new Error('Shopify ürün verisi alınamadı.');

      const variants = Array.isArray(js.variants) ? js.variants : [];

      // 1) URL'de açık varyant kimliği varsa o kullanılır.
      let v = null;
      let kaynakSecim = null;
      const vid = Number(u.searchParams.get('variant'));
      if (Number.isFinite(vid) && vid > 0) {
        v = variants.find(x => Number(x.id) === vid) || null;
        if (v) kaynakSecim = 'url';
      }
      // 2) Kaynak ürünle renk/ağırlık eşleşmesi.
      if (!v && opts.kaynak) {
        const aday = enIyiVaryant(variants, opts.kaynak);
        if (aday) { v = aday; kaynakSecim = aday._kanit ? 'kaynak-eşleşmesi' : 'stokta-ilk'; }
      }
      // 3) Stokta olan seçili / ilk stoklu varyant / yoksa ilk varyant.
      if (!v) {
        const secili = variants.find(x => x.id === js.selected_or_first_available_variant?.id);
        v = (secili && secili.available !== false ? secili : null)
          || variants.find(x => x.available !== false)
          || secili
          || variants[0]
          || {};
        kaynakSecim = 'varsayılan';
      }

      const bolYuz = !restMod && currency !== 'JPY';
      const price = jsonFiyatOku(v.price, bolYuz);
      const compare = jsonFiyatOku(v.compare_at_price, bolYuz);
      const varyantAdi = String(v.title || '').trim();
      const tamBaslik = (markaliBaslik(js.vendor, js.title, this.id, this.name)
        + (varyantAdi && !/^default title$/i.test(varyantAdi) ? ' - ' + varyantAdi : '')).trim();
      const fiyatKodu = paraBirimiNormalize(v.currency || currency);
      let sonucUrl = url;
      if (kaynakSecim === 'kaynak-eşleşmesi' && v?.id && !u.searchParams.has('variant')) {
        try {
          const nu = new URL(u.href);
          nu.searchParams.set('variant', String(v.id));
          sonucUrl = nu.href;
        } catch { /* ham url */ }
      }

      return {
        site: this.id,
        siteName: this.name,
        market,
        url: sonucUrl,
        title: tamBaslik,
        brand: gercekMarkaBul(js.vendor, js.title, this.id, this.name),
        modelCode: v.sku || null,
        barcode: v.barcode || null,
        color: dominantColor(`${js.title} ${varyantAdi}`),
        listPrice: compare && price && compare > price ? compare : null,
        sellingPrice: fiyatKodu === 'JPY' && price != null ? Math.round(price) : price,
        currency: fiyatKodu,
        inStock: v.available !== false,
        seller: null,
        image: shopifyVaryantGorseli(js, v),
        campaigns: [],
        shipping: kargoCikar(kargoHtml, this.id, { currency: fiyatKodu }),
        // Teşhis/şeffaflık: hangi varyantın neden seçildiği.
        varyant: {
          id: v.id ?? null,
          title: varyantAdi || null,
          secim: kaynakSecim,
          toplam: variants.length,
        },
      };
    },
  };
}
