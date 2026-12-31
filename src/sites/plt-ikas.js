/**
 * İkas platformu — market.samm.com.
 *
 * Arama: /search?s=<sorgu>. Next.js SSR: kartlar <a href="/slug"> içinde başlık div'i
 * ve "214,84 ₺" biçiminde fiyat div'i ile sunucu tarafında gelir.
 * Ürün sayfası: JSON-LD Product (offers dizi içinde; fiyat KDV dahil).
 */
import { fetchPage } from '../scraper.js';
import { kargoCikar } from '../kargo.js';
import { findJsonLdProduct, dominantColor, sameColor, normalizeBarcode, decodeEntities, parseNum, absUrl } from '../util.js';
import { gorselDosyaAdindanTonBul, hexEnYakinFilamentTonu } from '../gorselRenkAnaliz.js';

/** İkas __NEXT_DATA__ içinden ana ürün nesnesini ve tüm aktif varyantlarını çözer. */
function ikasUrunVaryantlariniCoz(html, jsonLdProduct = null) {
  const m = String(html || '').match(/<script[^>]+id=["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i);
  if (!m) return null;
  let nd;
  try { nd = JSON.parse(m[1]); } catch { return null; }

  const jp = jsonLdProduct || findJsonLdProduct(html);
  const hedefPid = jp?.productId || null;
  const hedefSku = jp?.sku || null;
  const hedefAd = String(jp?.name || '').trim().toLowerCase();
  const jpOffer = Array.isArray(jp?.offers) ? jp.offers[0] : jp?.offers;
  const ldFiyat = String(jpOffer?.priceCurrency || 'TRY').toUpperCase() === 'TRY'
    ? parseNum(jpOffer?.price)
    : null;
  const tercihPlId = String(html || '').match(/"priceListId":"([0-9a-f-]{36})"/i)?.[1] || null;

  const goruldu = new Set();
  const urunBul = (dugum) => {
    if (!dugum || typeof dugum !== 'object' || goruldu.has(dugum)) return null;
    goruldu.add(dugum);
    if (Array.isArray(dugum.variants) && dugum.variants.length > 0 && typeof dugum.name === 'string') {
      const idTuttu = hedefPid && dugum.variants.some((v) => v?.id === hedefPid);
      const skuTuttu = hedefSku && dugum.variants.some((v) => v?.sku === hedefSku);
      const adTuttu = hedefAd && dugum.name.trim().toLowerCase() === hedefAd;
      if (idTuttu || skuTuttu || adTuttu) return dugum;
    }
    for (const v of Object.values(dugum)) {
      const r = urunBul(v);
      if (r) return r;
    }
    return null;
  };

  const prod = urunBul(nd);
  if (!prod || !Array.isArray(prod.variants) || !prod.variants.length) return null;

  // Varyant değer kimliklerini (renk adı + colorCode HEX) haritala
  const degerHaritasi = new Map();
  const tipListeleri = [prod.productVariantTypes, prod.variantTypes, prod.displayedVariantTypes].filter(Array.isArray);
  for (const tipler of tipListeleri) {
    for (const t of tipler) {
      const vt = t?.variantType || t;
      const degerler = vt?.values || t?.variantValues || [];
      for (const dv of degerler) {
        if (dv?.id) {
          degerHaritasi.set(dv.id, {
            name: String(dv.name || '').trim(),
            colorCode: dv.colorCode || null,
          });
        }
      }
    }
  }

  const ldImgRaw = Array.isArray(jp?.image)
    ? (typeof jp.image[0] === 'string' ? jp.image[0] : jp.image[0]?.url || null)
    : (jp?.image || null);
  const cdnPrefix = (ldImgRaw && String(ldImgRaw).match(/https:\/\/cdn\.myikas\.com\/images\/[0-9a-f-]{36}/i)?.[0])
    || String(html || '').match(/https:\/\/cdn\.myikas\.com\/images\/[0-9a-f-]{36}/i)?.[0]
    || null;

  const varyantBilgi = (v) => {
    const adlar = [];
    let colorCode = null;
    for (const vv of (v.variantValues || [])) {
      const d = degerHaritasi.get(vv?.variantValueId || vv?.id);
      if (d?.name) adlar.push(d.name);
      if (!colorCode && d?.colorCode) colorCode = d.colorCode;
    }
    const imgObj = (v.images || []).find((i) => i?.isMain) || v.images?.[0] || null;
    const imgFile = imgObj?.fileName || null;
    const imgId = imgObj?.imageId || imgObj?.image?.id || null;
    const imgExt = /\.[a-z0-9]{2,5}$/i.test(String(imgFile || '')) ? '' : '.webp';
    const image = (cdnPrefix && imgId && imgFile)
      ? `${cdnPrefix}/${imgId}/1080/${imgFile}${imgExt}`
      : null;
    const stokToplam = Array.isArray(v.stocks)
      ? v.stocks.reduce((t, s) => t + (Number(s?.stockCount) || 0), 0)
      : (typeof v.stock === 'number' ? v.stock : null);
    const stokta = stokToplam == null ? v.isActive !== false : (stokToplam > 0 || v.sellIfOutOfStock === true);
    const { fiyat: hamVarFiyat } = tryFiyati(v.prices, ['discountPrice', 'sellPrice'], {
      priceListId: tercihPlId,
      hedefFiyat: (hedefPid && v.id === hedefPid) ? ldFiyat : null,
    });
    const fiyat = hamVarFiyat != null ? Math.round(hamVarFiyat * 100) / 100 : null;
    const barcode = (v.barcodeList || []).find((b) => String(b || '').trim().length >= 8) || null;
    const adMetni = adlar.join(' ').trim();
    const renk = dominantColor(adMetni)
      || (colorCode ? hexEnYakinFilamentTonu(colorCode)?.renkAilesi : null)
      || (imgFile ? gorselDosyaAdindanTonBul(imgFile)?.renkAilesi || dominantColor(String(imgFile).replace(/[-_]+/g, ' ')) : null);
    return { v, id: v.id, adMetni, colorCode, imgFile, image, stokta, fiyat, barcode, renk };
  };

  const adaylar = prod.variants.filter((v) => v && v.deleted !== true).map(varyantBilgi);
  if (!adaylar.length) return null;
  return { prod, jp, hedefPid, adaylar, ldImgRaw };
}

/** İkas __NEXT_DATA__ içinden ürünün gerçek varyant/renk/barkod bilgisini çözer. */
function ikasVaryantCoz(html, jsonLdProduct, kaynak = null, productUrl = null) {
  const cozum = ikasUrunVaryantlariniCoz(html, jsonLdProduct);
  if (!cozum) return null;
  const { hedefPid, adaylar } = cozum;

  // 0) Doğrudan URL ?vid=<variantId> seçilmişse (FIXX3D / Robocombo / İkas renk linkleri)
  if (productUrl) {
    try {
      const vid = new URL(productUrl).searchParams.get('vid');
      if (vid) {
        const vidEslesen = adaylar.find((a) => a.id === vid);
        if (vidEslesen) return vidEslesen;
      }
    } catch {}
  }

  const kaynakBarkod = normalizeBarcode(kaynak?.barcode);
  const kaynakSku = String(kaynak?.modelCode || '').trim().toUpperCase();
  const kaynakRenk = kaynak?.color || dominantColor(kaynak?.title || '');

  // 1) Kaynak ürünle barkod / SKU / renk eşleşmesi
  if (kaynakBarkod || kaynakSku || kaynakRenk) {
    let enIyi = null;
    let enIyiPuan = -Infinity;
    for (const a of adaylar) {
      let puan = 0;
      if (kaynakBarkod && a.barcode && normalizeBarcode(a.barcode) === kaynakBarkod) puan += 100;
      if (kaynakSku && a.v.sku && String(a.v.sku).trim().toUpperCase() === kaynakSku) puan += 90;
      if (kaynakRenk && a.renk) {
        if (sameColor(kaynakRenk, a.renk)) puan += 20;
        else puan -= 20;
      }
      if (a.stokta) puan += 2;
      if (puan > enIyiPuan) { enIyiPuan = puan; enIyi = a; }
    }
    if (enIyi && enIyiPuan > 2) return enIyi;
  }

  // 2) JSON-LD productId ile eşleşen stoklu varyant, yoksa stoklu ilk varyant, yoksa ilk varyant
  const ldEslesen = hedefPid ? adaylar.find((a) => a.v.id === hedefPid) : null;
  if (ldEslesen && ldEslesen.stokta) return ldEslesen;
  return adaylar.find((a) => a.stokta) || ldEslesen || adaylar[0];
}

/**
 * İkas ürün HTML'inden katalog senkronizasyonu için tüm aktif varyantları (?vid=<id>) çıkarır.
 */
export function ikasTumVaryantlariCoz(html, pageUrl) {
  const cozum = ikasUrunVaryantlariniCoz(html);
  if (!cozum) return null;
  const { prod, jp, adaylar, ldImgRaw } = cozum;
  const baseUrl = String(pageUrl || '').split('?')[0].split('#')[0];
  const anaBaslik = String(prod.name || jp?.name || '').trim();
  if (!anaBaslik) return null;
  const marka = prod.brand?.name || jp?.brand?.name || null;

  const coklu = adaylar.length > 1;
  return {
    title: anaBaslik,
    brand: marka,
    variants: adaylar.map((a) => {
      const ek = a.adMetni && !anaBaslik.toLocaleLowerCase('tr-TR').includes(a.adMetni.toLocaleLowerCase('tr-TR'))
        ? ` — ${a.adMetni}`
        : '';
      const varyantUrl = (coklu && a.id && baseUrl) ? `${baseUrl}?vid=${a.id}` : baseUrl;
      return {
        id: a.id,
        url: varyantUrl,
        baslik: `${anaBaslik}${ek}`,
        marka,
        fiyat: a.fiyat,
        stokta: a.stokta,
        gorselUrl: a.image || ldImgRaw || null,
        renk: a.renk,
        colorCode: a.colorCode,
        barcode: a.barcode,
      };
    }),
  };
}

const IKAS_HARIC_YOLLAR = /^\/(search|arama|sepet|cart|checkout|kategori|category|marka|brand|sayfa|page|hesabim|account|iletisim|contact|blog|kampanya|odeme|kargo|iade|siparis|gizlilik|kvkk|hakkimizda|magaza|destek|sss|login|signup)/i;

/**
 * Mağaza başına GraphQL kimliği (JWT + satış kanalı) ÖNBELLEĞİ — 2026-11-03.
 *
 * Neden: her aramada önce arama HTML'i çekilip içinden JWT ayıklanıyordu (site
 * başına 2-4 istek). 61 site paralel taranırken bu ek yük artıyor, HTML soft-block
 * yediğinde JWT bulunamıyor ve adaptör sorguyu YOK SAYAN render yedeğine düşüyordu.
 * Sonuç: aynı ürün yerine aksesuarlar inceleniyor, ürün "bulunamadı" sayılıyordu
 * (fixx3d / Creality K1 Max olayı). Kimlik 30 dk önbelleklenir.
 */
const IKAS_KIMLIK_TTL_MS = 30 * 60 * 1000;
const ikasKimlik = new Map(); // base -> { jwt, sf, sl, ts }

function ikasVaryantStoktaMi(v) {
  if (!v) return null;
  if (v.sellIfOutOfStock === true) return true;
  if (Array.isArray(v.stocks) && v.stocks.length > 0) {
    const toplam = v.stocks.reduce((t, s) => t + (Number(s?.stockCount) || 0), 0);
    return toplam > 0;
  }
  return null;
}

/**
 * Fiyatı yalnızca TRY ise döndürür; başka para birimi (ör. USD) TL sanılmaz.
 * SAMM Market gibi mağazalarda `prices[0]` (`priceListId: null`) USD tutarı (ör. 16.66)
 * TRY koduyla taşıyabilirken asıl TL KDV dahil tutar (`845.01`) ikinci fiyat listesi
 * kaydındadır; bu yüzden `hedefFiyat` (JSON-LD), `priceListId` ve kur oranı kontrol edilir.
 */
function tryFiyati(prices, alanlar, { priceListId = null, hedefFiyat = null } = {}) {
  const dizi = Array.isArray(prices) ? prices.filter(Boolean) : (prices ? [prices] : []);
  if (!dizi.length) return { fiyat: null, paraBirimi: null };

  const tryAdaylar = [];
  let ilkKod = null;
  for (const p of dizi) {
    const kod = String(p.currencyCode || p.currency || '').toUpperCase();
    if (!ilkKod && kod) ilkKod = kod;
    const deger = alanlar.map(a => Number(p[a])).find(v => Number.isFinite(v) && v > 0) ?? null;
    if (deger == null || kod !== 'TRY') continue;
    tryAdaylar.push({ deger, priceListId: p.priceListId || null });
  }
  if (!tryAdaylar.length) return { fiyat: null, paraBirimi: ilkKod || null };
  if (tryAdaylar.length === 1) return { fiyat: tryAdaylar[0].deger, paraBirimi: 'TRY' };

  // 1) JSON-LD hedef fiyatına uyan aday varsa en güvenilir kaynak odur
  if (Number.isFinite(hedefFiyat) && hedefFiyat > 0) {
    const yakin = tryAdaylar.find(a => Math.abs(a.deger - hedefFiyat) / hedefFiyat < 0.03);
    if (yakin) return { fiyat: yakin.deger, paraBirimi: 'TRY' };
  }
  // 2) Sayfada aktif mağaza priceListId'si biliniyorsa ve o listede belirgin yüksek TL çevirisi varsa seç
  if (priceListId) {
    const plAday = tryAdaylar.find(a => a.priceListId === priceListId);
    if (plAday) return { fiyat: plAday.deger, paraBirimi: 'TRY' };
  }
  // 3) Null listeye kıyasla >=5 kat fark olan priceListId kaydı (USD→TRY çevrimi; % indirim değil)
  const nullAday = tryAdaylar.find(a => !a.priceListId);
  const listeAday = tryAdaylar.find(a => a.priceListId && nullAday && a.deger >= nullAday.deger * 5);
  if (listeAday) return { fiyat: listeAday.deger, paraBirimi: 'TRY' };

  return { fiyat: tryAdaylar[0].deger, paraBirimi: 'TRY' };
}

export function ikasSite(cfg) {
  // İkas aramaları VARSAYILAN OLARAK render gerektirir: ürünler istemci tarafında
  // GraphQL ile yüklenir, sunucu HTML'i `?s=` sorgusunu yok sayıp varsayılan listeyi
  // döndürür (2026-10-25 ölçümü: "pla filament" → Raspberry Pi aksesuarları).
  // SSR arama döndüren bir site bulunursa `render: false` ile kapatılabilir.
  const { id, name, hosts, base, render = true } = cfg;
  return {
    id,
    name,
    hosts,

    isProductUrl(url) {
      const p = url.pathname;
      if (IKAS_HARIC_YOLLAR.test(p)) return false;
      if (/\.(html?|php|css|js|jpg|png|webp)$/i.test(p)) return false;
      const parca = p.split('/').filter(Boolean);
      return parca.length === 1 && p.length > 10;
    },

    searchUrl(q) {
      return base + '/search?s=' + encodeURIComponent(q);
    },

    async searchProducts(query, ctx) {
      // 1) Mağaza kimliği (JWT + satış kanalı) — 30 dk ÖNBELLEKLİ (2026-11-03).
      //    Aksi hâlde her aramada HTML çekilip JWT ayıklanıyordu; site yük altında
      //    soft-block yiyince JWT bulunamıyor ve sorguyu yok sayan render yedeğine
      //    düşülüyordu (fixx3d / Creality K1 Max: ürün yerine aksesuar inceleniyordu).
      const kimlik = await this.ikasKimlikGetir(ctx).catch(() => null);

      if (kimlik?.jwt && kimlik?.sf && kimlik?.sl) {
        const gql = {
          query: `query searchProducts($input: SearchInput!) {
            searchProducts(input: $input) {
              count
              results {
                id
                name
                brand { name }
                metaData { slug }
                variants {
                  prices { currencyCode priceListId discountPrice sellPrice buyPrice }
                  stocks { stockCount }
                  sellIfOutOfStock
                  images { imageId fileName isMain }
                }
              }
            }
          }`,
          variables: {
            input: {
              locale: 'tr',
              page: 1,
              perPage: 25,
              filterList: [],
              facetList: [],
              salesChannelId: kimlik.sl,
              ...(kimlik.pl ? { priceListId: kimlik.pl } : {}),
              query: query,
              order: [{ direction: 'DESC', type: 'CREATED_AT' }],
              showStockOption: 'SHOW_ALL',
            },
          },
        };

        // 2 deneme: kısa bir ağ hatasında hemen render yedeğine düşmeyelim.
        for (let deneme = 0; deneme < 2; deneme++) {
          try {
            const gqlRes = await fetch('https://api.myikas.com/api/sf/graphql?op=searchProducts', {
              method: 'POST',
              headers: {
                'content-type': 'application/json',
                'x-api-key': kimlik.jwt,
                'x-sfid': kimlik.sf,
                'referer': base + '/',
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
              },
              body: JSON.stringify(gql),
              signal: AbortSignal.timeout(8000),
            });

            if (gqlRes.status === 401 || gqlRes.status === 403) {
              ikasKimlik.delete(base); // anahtar bayat → bir sonraki çağrıda yenilenir
              break;
            }
            if (gqlRes.ok) {
              const resJson = await gqlRes.json();
              const items = resJson.data?.searchProducts?.results || [];
              if (items.length > 0) {
                const liste = items.map(item => {
                  const variants = Array.isArray(item.variants) ? item.variants : [];
                  const durumlar = variants.map(ikasVaryantStoktaMi);
                  const stokluVar = variants.find((_, i) => durumlar[i] === true);
                  const v = stokluVar || variants[0] || {};
                  let inStock;
                  if (durumlar.includes(true)) inStock = true;
                  else if (durumlar.length > 0 && durumlar.every(d => d === false)) inStock = false;
                  const { fiyat: hamAramaFiyat, paraBirimi } = tryFiyati(v.prices, ['discountPrice', 'sellPrice'], {
                    priceListId: kimlik.pl || null,
                  });
                  const fiyat = hamAramaFiyat != null ? Math.round(hamAramaFiyat * 100) / 100 : null;
                  const imgObj = (v.images || []).find(i => i?.isMain) || v.images?.[0]
                    || variants.flatMap(vr => vr?.images || [])[0] || null;
                  const imgFile = imgObj?.fileName || null;
                  const imgId = imgObj?.imageId || null;
                  const imgExt = /\.[a-z0-9]{2,5}$/i.test(String(imgFile || '')) ? '' : '.webp';
                  const image = (kimlik.cdn && imgId && imgFile)
                    ? `${kimlik.cdn}/${imgId}/384/${imgFile}${imgExt}`
                    : null;
                  return {
                    title: item.name,
                    url: absUrl(base, '/' + item.metaData?.slug),
                    // Fiyat YALNIZCA TL ise dolu. İkas bazı mağazalarda fiyatı mağaza
                    // para biriminde (ör. USD) döner; 725 USD'yi 725 TL sanmak
                    // "sahte ucuz" üretirdi (2026-11-03).
                    price: fiyat,
                    paraBirimi,
                    brand: item.brand?.name || null,
                    ...(image ? { image } : {}),
                    ...(inStock !== undefined ? { inStock } : {}),
                  };
                }).filter(x => x.title && x.url);
                // Stoklu ürünleri tükenmiş ürünlerin önüne al (kaynak seçiminde ve kıyaslamada).
                liste.sort((a, b) => (a.inStock === false ? 1 : 0) - (b.inStock === false ? 1 : 0));
                return liste;
              }
              // Sonuç yok: ikinci deneme anlamsız → yedeğe düş.
              break;
            }
            // 5xx / 429 → kısa bekle, tekrar dene
            await new Promise(r => setTimeout(r, 400));
          } catch {
            await new Promise(r => setTimeout(r, 400));
          }
        }
      }

      // 3) Yedek: arama sayfasını render ederek oku.
      //    DİKKAT: İkas'ın sunucu HTML'i "?s=" sorgusunu yok sayar (varsayılan liste).
      //    Bu yüzden yedek sonuçlar SORGU KELİMELERİYLE süzülür; aksi hâlde alakasız
      //    aksesuarlar aday havuzunu doldurup gerçek ürünü dışarıda bırakıyordu.
      const r = await fetchPage(this.searchUrl(query), { site: this.id, purpose: 'arama', render });
      ctx.spend += r.requestsSpent;
      const html = r.body;
      const gorulen = new Map();

      // Kart: <a href="/slug" ...> ... <div>BAŞLIK</div> ... <div ...>214,84 ₺</div> ... </a>
      // Fiyat biçimi siteye göre değişir: "214,84 ₺" ya da "₺ 214,84" (2026-10-25).
      const re = /<a[^>]+href="(\/[a-z0-9-]{10,120})"[^>]*>([\s\S]{50,2500}?)<\/a>/gi;
      let m;
      while ((m = re.exec(html))) {
        const href = m[1];
        if (IKAS_HARIC_YOLLAR.test(href)) continue;
        const ic = m[2];
        const fiyatM = ic.match(/₺\s*([\d][\d.,]{1,10})/) || ic.match(/([\d][\d.,]{1,10})\s*₺/);
        if (!fiyatM) continue;
        const kes = ic.search(/₺/);
        const onBaslik = ic.slice(0, kes >= 0 ? kes : ic.indexOf(fiyatM[0]));
        const baslik = decodeEntities(onBaslik.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
        if (baslik.length < 8) continue;
        gorulen.set(absUrl(base, href), { title: baslik, url: absUrl(base, href), price: parseNum(fiyatM[1]), paraBirimi: 'TRY' });
      }

      const kelimeler = String(query || '').toLocaleLowerCase('tr-TR')
        .split(/[^a-z0-9çğıöşü]+/i).filter(w => w.length >= 3);
      const ilgili = [...gorulen.values()].filter(x => {
        if (!kelimeler.length) return true;
        const t = String(x.title).toLocaleLowerCase('tr-TR');
        return kelimeler.some(w => t.includes(w));
      });
      return (ilgili.length ? ilgili : [...gorulen.values()]).slice(0, 30);
    },

    /**
     * İkas mağaza kimliği: sayfadaki JWT + satış kanalı (sf/sl).
     * 30 dk önbelleklenir; 401/403 alınırsa temizlenir.
     */
    async ikasKimlikGetir(ctx) {
      const kayit = ikasKimlik.get(base);
      if (kayit && Date.now() - kayit.ts < IKAS_KIMLIK_TTL_MS) return kayit;

      const rDirect = await fetchPage(this.searchUrl('a'), { site: this.id, purpose: 'arama', render: false });
      if (ctx) ctx.spend += rDirect.requestsSpent;
      const jwtM = rDirect.body.match(/eyJ[a-zA-Z0-9_-]{10,}\.[a-zA-Z0-9_-]{10,}\.[a-zA-Z0-9_-]{10,}/);
      if (!jwtM) return null;
      const jwt = jwtM[0];
      let payload;
      try { payload = JSON.parse(Buffer.from(jwt.split('.')[1], 'base64').toString('utf8')); } catch { return null; }
      const pl = rDirect.body.match(/"priceListId":"([0-9a-f-]{36})"/i)?.[1] || null;
      const cdn = rDirect.body.match(/https:\/\/cdn\.myikas\.com\/images\/[0-9a-f-]{36}/i)?.[0] || null;
      const veri = { jwt, sf: payload.sf, sl: payload.sl, pl, cdn, ts: Date.now() };
      if (!veri.sf || !veri.sl) return null;
      ikasKimlik.set(base, veri);
      return veri;
    },

    async getProduct(url, ctx, opts = {}) {
      const r = await fetchPage(url, { site: this.id, purpose: 'urun', fresh: !!opts.fresh });
      ctx.spend += r.requestsSpent;
      const p = findJsonLdProduct(r.body);
      if (!p?.name) throw new Error('İkas ürün verisi (JSON-LD) sayfada bulunamadı.');

      const varyant = ikasVaryantCoz(r.body, p, opts.kaynak || null, url);
      const ldOffer = Array.isArray(p.offers) ? p.offers[0] : p.offers;
      const ldPara = String(ldOffer?.priceCurrency || 'TRY').toUpperCase();
      const ldFiyat = ldPara === 'TRY' ? parseNum(ldOffer?.price) : null;
      let hamPrice = varyant?.fiyat ?? ldFiyat;
      // Varyant fiyatı sayfada döviz işaretiyle (ör. "$ 16.66") geçiyorsa veya TRY JSON-LD fiyatının 5'te 1'inden küçükse döviz sızıntısıdır.
      if (hamPrice != null && ldFiyat > 0) {
        const kacisFiyat = String(Math.round(hamPrice * 100) / 100).replace('.', '[.,]');
        const dovizEtiketi = new RegExp(`(?:[$€£]|\\b(?:USD|EUR|GBP)\\b)\\s*${kacisFiyat}\\b`, 'i').test(r.body);
        if (dovizEtiketi || ldFiyat >= hamPrice * 5) {
          hamPrice = ldFiyat;
        }
      }
      if (hamPrice == null) throw new Error('İkas ürün fiyatı JSON-LD içinde bulunamadı.');
      const price = Math.round(hamPrice * 100) / 100;

      // "520,83 ₺ + KDV" gibi KDV hariç gösterim varsa JSON-LD fiyatı (KDV dahil) esas alınır.
      const kampanyalar = [];
      const kdvsizM = r.body.match(/([\d.,]+)\s*₺\s*(?:<!-- -->\s*)?\+\s*KDV/);
      if (kdvsizM) kampanyalar.push('Fiyat KDV dahildir; KDV hariç ' + kdvsizM[1] + ' ₺');

      const ldImage = Array.isArray(p.image) ? (typeof p.image[0] === 'string' ? p.image[0] : p.image[0]?.url || null) : (p.image || null);
      const image = varyant?.image || ldImage;
      const hamBaslik = String(p.name || '').trim();
      const varyantEki = varyant?.adMetni && !hamBaslik.toLocaleLowerCase('tr-TR').includes(varyant.adMetni.toLocaleLowerCase('tr-TR'))
        ? ` - ${varyant.adMetni}`
        : '';
      const title = `${hamBaslik}${varyantEki}`;
      const renk = varyant?.renk
        || dominantColor(title)
        || (image ? gorselDosyaAdindanTonBul(image)?.renkAilesi : null)
        || null;
      const mpnBarkod = p.mpn && /^\d{8,14}$/.test(String(p.mpn).trim()) ? String(p.mpn).trim() : null;
      const barcode = varyant?.barcode || p.gtin13 || p.gtin || mpnBarkod || null;

      return {
        site: this.id,
        siteName: this.name,
        url,
        title,
        brand: p.brand?.name || null,
        modelCode: varyant?.v?.sku || p.sku || p.mpn || null,
        barcode,
        color: renk,
        colorHex: varyant?.colorCode || null,
        listPrice: null,
        sellingPrice: price,
        currency: p.offers?.priceCurrency || 'TRY',
        inStock: varyant != null ? varyant.stokta : (/InStock/i.test(p.offers?.availability || '') || p.offers?.availability == null),
        seller: null,
        image,
        campaigns: kampanyalar,
        shipping: kargoCikar(r.body, this.id),
      };
    },
  };
}
