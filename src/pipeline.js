import { semanticMatch, explainCheapest } from './ai.js';
/**
 * Karşılaştırma işlem hattı.
 *
 * Akış:
 *  1. Kaynak URL'den site tespit edilir, ürün verisi çekilir (model kodu, barkod, renk, fiyat...).
 *  2. Diğer 6 site PARALEL araştırılır:
 *     - Sorgular önce model kodu üzerinden kurulur (kullanıcı kuralı).
 *     - Adaylar başlık benzerliğine göre sıralanır, en iyi adayların sayfaları çekilir.
 *     - Eşleştirme: model kodu -> barkod -> başlık benzerliği (renk kelimeleri ayıklanarak).
 *  3. Renk kontrolü: adayın rengi kaynak üründen farklıysa "farklı renk" olarak işaretlenir ve
 *     en ucuz yarışından çıkarılır (kartta rengi gösterilir).
 *  4. Kampanya metinleri YZ ile sınıflandırılır (ham HTML asla YZ'ye gitmez).
 *  5. Gerçek ödenecek fiyat hesaplanır: satış fiyatı + herkesin alabileceği ek indirimler
 *     - koşullular hariç + gerçekten uygulanan kargo.
 *  6. Aynı renktekiler arasında en ucuz işaretlenir.
 */
import { config } from './config.js';
import { adapters, detectSite, adapterById, adaptersByMarket, taramaAdaptersByMarket, adapterMarket, adapterCurrency, normalizeMarket, PAZARLAR } from './sites/index.js';
import { classifyCampaigns } from './ai.js';
import {
  computePricing, enUcuzFiyatDegerlendir, sahteIndirimleriIsaretle, zamanlamaTahminiYap,
} from './pricing.js';
import { getFiyatAnalizi } from './store.js';
import { urunIcinKampanyalar } from './kuponlar.js';
import { matchProducts, sameColor, titleSimilarity, titleTokens, countTokenOverlap, kritikVaryantCakismasi, hatCakismasi, toLowerTr, normalizeModelCode, normalizeBarcode, brandAyni, brandWords, extractColors, dominantColor, magazaAdiMarkaMi, gercekMarkaBul } from './util.js';
import { gorselUrlRenkCoz, gorselDosyaAdindanTonBul } from './gorselRenkAnaliz.js';
import { gorselRenkOku } from './store.js';

const FILAMENT_GORSEL_RE = /\b(filament|filaman|pla\+?|petg|abs|asa|tpu|tpe|hips|silk|matte|epla|xpla|polyterra|panchroma)\b/i;

/**
 * Başlığında renk yazmayan tekil filament ürünlerinde görsel dosya adı ve
 * CIE L*a*b* makara piksel analiziyle eksik rengi tamamlar (önbellekli, zaman sınırlı).
 */
async function filamentGorselRengiZenginlestir(urun, { zamanAsimiMs = 3000 } = {}) {
  if (!urun || urun.color) return urun;
  const baslik = String(urun.title || '');
  if (!FILAMENT_GORSEL_RE.test(baslik)) return urun;
  const gorsel = urun.image || urun.gorselUrl || null;
  if (!gorsel || !/^https?:\/\//i.test(gorsel)) return urun;
  try {
    const dosyadan = gorselDosyaAdindanTonBul(gorsel);
    if (dosyadan?.renkAilesi) {
      urun.color = dosyadan.renkAilesi;
      urun.colorHex = urun.colorHex || dosyadan.tonHex;
      urun.renkKaynagi = 'dosya';
      return urun;
    }
    const res = await gorselUrlRenkCoz(gorsel, { baslik, zamanAsimiMs });
    if (res?.renkAilesi) {
      urun.color = res.renkAilesi;
      urun.colorHex = urun.colorHex || res.rgbHex || res.tonHex;
      urun.renkKaynagi = res.kaynak || 'gorsel';
    }
  } catch { /* görsel renk kurtarma opsiyoneldir, akışı durdurmaz */ }
  return urun;
}
import { afiliyeLink, afiliyeAyarlari } from './afiliye.js';
import { birimFiyat, birimSirala, birimFiyatHesapla } from './birimFiyat.js';
import {
  baskiKartiBilgisi, yuksekBirimMaliyet, baskiOzeti,
} from './baskiMaliyet.js';
import { stokSirala, stokOzet, karsilastirmaFiyati } from './stokSirala.js';
import { HIZLI_SITELER } from './basketOptimizer.js';
import { kuyrukDurumu } from './scraper.js';
import { katalogSiteAdayi, katalogUrunleriAra, katalogAkilliArama, temizBaslik } from './katalogSync.js';
import { kargoCikar } from './kargo.js';
import {
  sorguKademeleriUret, genelKategoriSorgusuMu, genisUrunAramasiMi,
  genelAdayUygunMu, aksesuarAdayMi, yaziciSorgusuMu, yazimDuzelt, butceCikar,
  KIRILGAN_KAYNAK_SITELER,
} from './urunArama.js';

/** Kaynak üründen arama sorguları üretir: önce model kodu, yoksa marka + başlık anahtar kelimeleri. */
// Renk ton belirteçleri: tek başına renk DEĞİL ama renk ifadesinin parçasıdır
// ("açık gri", "koyu mavi"). Arama sorgusuna tek başına sızmamalı — 2026-10-25 hatası:
// "Esun Açık Gri PLA Basic Filament" → sorgu "esun açık" oluyordu, çoğu site 0 sonuç.
// DİKKAT: "matte"/"silk"/"parlak" ürün SERİSİ adıdır, ton değil — sorguda kalmalı.
const RENK_TONLARI = new Set(['acik', 'koyu', 'pastel', 'light', 'dark']);

/** Türkçe diakritikleri sadeleştirip küçük harfe indirir (açık → acik). */
function sadeKucuk(s) {
  return toLowerTr(s).replace(/[ıİ]/g, 'i').replace(/[şŞ]/g, 's').replace(/[ğĞ]/g, 'g')
    .replace(/[üÜ]/g, 'u').replace(/[öÖ]/g, 'o').replace(/[çÇ]/g, 'c');
}

/**
 * Kaynak üründen arama sorguları üretir.
 *
 * Sıra: model kodu → marka + model çizgisi (geniş) → marka + model çizgisi + renk (dar)
 * → yalnız marka. Renk, ilk sorguya KONMAZ: geniş sorgu tüm varyantları getirir, renk
 * eşleştirme aşamasında zaten denetlenir. Dar sorgu, geniş sorgunun alakasız liste
 * döndürdüğü siteler için yedektir.
 */
export function buildQueries(src) {
  const qs = [];
  const model = (src.modelCode || '').trim();
  const brand = (src.brand || '').trim();
  // Model kodu kaynağın KENDİ başlığında geçmiyorsa bu büyük olasılıkla bir mağaza içi
  // SKU'dur (küçük mağazalar kendi kodlarını yazar); başka sitelerde arama yapmak için
  // kullanılmaz — hiç sonuç getirmez. Bunun yerine marka + başlık kelimeleri kullanılır.
  const modelKodu = model && normalizeModelCode(src.title || '').includes(normalizeModelCode(model)) ? model : null;
  if (brand && modelKodu) qs.push(brand + ' ' + modelKodu);
  if (modelKodu) qs.push(model);

  if (qs.length < 2) {
    // Marka + başlıktaki en ayırt edici kelimeler — HAM haliyle (arama motorları kendi
    // tokenizasyonlarını yapar; "PLA+" -> "PLA" gibi). Marka sözcükleri, renkler ve renk
    // tonları ayıklanır; spec/sayı gürültüsü (10, 9, 000dpi) atılır.
    const markaKelimeleri = new Set(toLowerTr(brand).split(/\s+/).filter(Boolean));
    // "filament"/"yazıcı" gibi tür kelimeleri ayırt edici değildir; yeterli başka kelime
    // varsa sorguya girmez (aksi halde "esun filament" gibi zayıf sorgular oluşur).
    const TUR_KELIMELERI = new Set(['filament', 'yazici', 'printer', 'baski', 'urun', 'fiyati', 'resmi']);
    const kelimeler = toLowerTr(src.title || '').replace(/[^\p{L}\p{N}+\s-]/gu, ' ').split(/[\s-]+/)
      .filter(w => w.length >= 3 && !/^\d/.test(w) && !markaKelimeleri.has(w) && extractColors(w).length === 0)
      // Arama motorları "+" gibi karakterlerde farklı davranır (bazı T-Soft aramaları
      // "pla+" sorgusunu hiç sonuç döndürmez); sorguda yalnız harf/rakam kalsın.
      .map(w => w.replace(/[^a-z0-9çğıöşü]/gi, ''))
      .filter(w => w.length >= 3 && !RENK_TONLARI.has(sadeKucuk(w)));

    const ayirtEdici = [...new Set(kelimeler.filter(w => !TUR_KELIMELERI.has(sadeKucuk(w))))];
    const havuz = ayirtEdici.length >= 1 ? ayirtEdici : [...new Set(kelimeler)];
    const secilen = havuz.slice(0, 3);

    if (brand && secilen.length) qs.push([brand, ...secilen.slice(0, 2)].join(' '));
    else if (secilen.length >= 2) qs.push(secilen.join(' '));

    // Dar sorgu: model çizgisi + renk (geniş sorgu alakasız liste döndürürse).
    const renk = (src.color || dominantColor(src.title || '') || '').trim();
    if (renk && qs.length) {
      const tonlu = toLowerTr(src.title || '').match(/\b(acik|koyu|pastel)\s+([a-zçğıöşü]+)/);
      const renkIfade = tonlu && extractColors(tonlu[0]).length ? tonlu[0] : renk;
      const taban = brand ? [brand, ...secilen.slice(0, 2)].join(' ') : secilen.join(' ');
      const dar = (taban + ' ' + renkIfade).trim();
      if (dar !== qs[qs.length - 1]) qs.push(dar);
    }

    // Yedek sorgu: yalnız marka. Uzun sorgular bazı arama motorlarında eşleşme
    // bulamayınca genel/popüler liste döndürür; marka sorgusu markanın ürünlerini
    // getirir (adaylar benzerlikle sıralandığı için bu da işe yarar).
    if (brand && qs.length && !qs.includes(brand)) qs.push(brand);
  }
  return [...new Set(qs.filter(q => q && q.trim().length >= 3))].slice(0, 4);
}

/**
 * İLERLEME TEMELLİ ZAMAN AŞIMI (2026-11-03).
 *
 * Önceki davranış: site zaman aşımı işin BAŞLANGICINDAN itibaren duvar saatiyle
 * ölçülüyordu. 61 site paralel taranırken istekler MAX_CONCURRENT (8) yuvalık
 * genel kuyruğa giriyor; sırada bekleyen site hiç çalışmadan "10 sn içinde yanıt
 * vermedi" diye düşürülüyordu. Ölçüm: 61 sitenin 38'i timeout; en ucuz teklifi
 * veren mağazalar (ör. fixx3d) sonuçta hiç görünmüyordu.
 *
 * Yeni kural:
 *  - Kuyrukta beklerken (sistem dolu) süre SAYILMAZ,
 *  - Site gerçek ilerleme kaydettikçe (aktivite.deger artar) sayaç sıfırlanır,
 *  - Yalnızca kuyruk boşken sınır boyunca HİÇ ilerleme olmazsa timeout.
 */
function zamanAsimliCalistir(calisma, sinirMs, site, aktivite) {
  if (!(sinirMs > 0)) return calisma();

  return new Promise((resolve) => {
    let cozuldu = false;
    let biriken = 0;              // kuyruk dışında geçen, ilerlemesiz süre
    let sonKontrol = Date.now();
    let sonAktivite = aktivite ? aktivite.deger : 0;
    const baslangic = Date.now();
    // SERT ÜST SINIR (2026-11-03): kuyruk sayaçları bir şekilde tıkanırsa
    // (ör. yuva sızıntısı) iş sonsuza kadar asılı kalmasın. Bu sınır kuyruk
    // durumundan BAĞIMSIZDIR.
    const sertSinir = Math.max(sinirMs * 4, 90000);

    const bitir = (deger) => {
      if (cozuldu) return;
      cozuldu = true;
      clearInterval(izleyici);
      resolve(deger);
    };

    const izleyici = setInterval(() => {
      if (cozuldu) return;
      const simdi = Date.now();
      const gecen = simdi - sonKontrol;
      sonKontrol = simdi;

      if (aktivite && aktivite.deger !== sonAktivite) {
        sonAktivite = aktivite.deger;
        biriken = 0;
        return;
      }

      if (simdi - baslangic >= sertSinir) {
        bitir({
          site: site.id, siteName: site.name, status: 'timeout',
          reason: 'Bu site ' + Math.round(sinirMs / 1000) + ' sn boyunca ilerleme kaydetmedi (üst sınır aşıldı)',
          product: null, matchBasis: null, renkAyni: null,
          examined: [], queriesTried: [], requestsSpent: 0,
        });
        return;
      }

      let kuyruk = 0;
      try { kuyruk = kuyrukDurumu().bekleyen; } catch { kuyruk = 0; }
      if (kuyruk > 0) return;     // sistem dolu → bekleme sahibine yazılmaz

      biriken += gecen;
      if (biriken >= sinirMs) {
        bitir({
          site: site.id, siteName: site.name, status: 'timeout',
          reason: 'Bu site ' + Math.round(sinirMs / 1000) + ' sn boyunca ilerleme kaydetmedi',
          product: null, matchBasis: null, renkAyni: null,
          examined: [], queriesTried: [], requestsSpent: 0,
        });
      }
    }, 400);
    if (izleyici.unref) izleyici.unref();

    Promise.resolve(calisma).then(bitir, (e) => {
      bitir({
        site: site.id, siteName: site.name, status: 'error',
        reason: String((e && e.message) || e).slice(0, 200),
        product: null, matchBasis: null, renkAyni: null,
        examined: [], queriesTried: [], requestsSpent: 0,
      });
    });
  });
}

/** Adayları kaynak ürüne benzerliğe göre sıralar. */
function rankCandidates(candidates, src) {
  // Marka disiplini: kaynak markası biliniyorsa, başlığında marka sözcüklerinden
  // hiçbiri geçmeyen adaylar geriye sıralanır (bazı mağazalar markayı başlığa
  // yazmaz — bu yüzden tamamen elenmez, yalnız öncelik kaybeder).
  const srcMarkaKelimeleri = brandWords(src.brand);
  return candidates
    .map(c => {
      let score = titleSimilarity(src.title, c.title, src.brand, c.brand);
      if (brandAyni(src.brand, c.brand)) score += 0.1;
      if (srcMarkaKelimeleri.length && !srcMarkaKelimeleri.some(w => toLowerTr(c.title || '').includes(w))) {
        score -= 0.25;
      }
      // Renk disiplini: arama sonucu renk alanı taşımıyorsa başlıktan çıkar
      // (ör. "eSun PLA Basic Beton Gri" → gri). Kaynak rengiyle aynı olan adaylar
      // renkli varyantların önüne geçer — eşleşen renk önce incelenir.
      const adayRenk = c.color || dominantColor(c.title || '');
      if (src.color && adayRenk) {
        const renkEsles = sameColor(src.color, adayRenk);
        if (renkEsles === false) score -= 0.15;
        else if (renkEsles === true) score += 0.08;
      }
      // Hat/varyant çelişkisi (ör. düz PLA ↔ PLA+ / PLA Matte / PLA Silk):
      // gerçek eşleşme maxCandidates=3 kotası dışında kalmasın diye alta atılır.
      if (!normalizeBarcode(c.barcode) && (hatCakismasi(src.title, c.title) || kritikVaryantCakismasi(src.title, c.title))) {
        score -= 0.45;
      }
      return { ...c, score };
    })
    .sort((a, b) => b.score - a.score);
}

/**
 * 🗂️ Katalog kaydından pipeline ürün nesnesi üretir (2026-11-17).
 *
 * Fiyat YALNIZCA beslemede yazıyorsa kullanılır; `fiyatKaynagi: 'katalog'` ve
 * `katalogTs` alanları sonuçla birlikte taşınır → arayüz "X dk önceki katalog
 * taraması" diyebilir. Kargo, mağaza kurallarından okunur (uydurma değil;
 * beslemede kargo yoksa "Sepette belli" görünür).
 */
function katalogUrunuOlustur(kayit, adapter) {
  const metinRenk = dominantColor(kayit.baslik || '');
  const dosyaRenk = !metinRenk && kayit.gorselUrl ? gorselDosyaAdindanTonBul(kayit.gorselUrl)?.renkAilesi : null;
  const onbellekRenk = !metinRenk && !dosyaRenk
    ? (kayit.gorselRenk || (kayit.gorselUrl ? gorselRenkOku(kayit.gorselUrl)?.renkAilesi : null))
    : null;
  const product = {
    site: adapter.id,
    siteName: adapter.name,
    url: kayit.urunUrl,
    title: kayit.baslik,
    brand: kayit.marka || null,
    modelCode: null,
    barcode: null,
    color: metinRenk || dosyaRenk || onbellekRenk || null,
    listPrice: null,
    sellingPrice: Number(kayit.fiyat),
    currency: kayit.paraBirimi || 'TRY',
    inStock: kayit.stokta === null || kayit.stokta === undefined ? null : !!kayit.stokta,
    seller: null,
    image: kayit.gorselUrl || null,
    campaigns: [],
    shipping: kargoCikar('', adapter.id),
    fiyatKaynagi: 'katalog',
    katalogTs: kayit.guncellemeTs || null,
    katalogYasMs: kayit.yasMs ?? null,
    katalogTur: kayit.kaynakTur || null,
  };
  fiyatlaHizli(product);
  return product;
}

/** Bir sitede kaynak ürünü arar; eşleşen ürünü (varsa) döndürür.
 *  Sorgu yedeklemesi: bir sorgunun adayları eşleşme üretmezse sıradaki sorgu
 *  denenir (ilk sorgu bazı arama motorlarında alakasız/popüler liste döndürebilir). */
async function findOnSite(adapter, src, queries, onProgress, maxCandidates = config.maxCandidatesPerSite, iptalMi = null, opts = {}) {  // İlerleme sinyali: zaman aşımı izleyicisi bu sayacın artmasını "çalışıyor" sayar.
  const aktivite = opts.aktivite || null;
  const dokun = () => { if (aktivite) aktivite.deger++; };
  const result = {
    site: adapter.id,
    siteName: adapter.name,
    status: 'not_found',
    reason: '',
    product: null,
    matchBasis: null,
    renkAyni: null,
    examined: [],
    queriesTried: [],
    requestsSpent: 0,
  };
  const ctx = { spend: 0 };
  // Arka plan tazelemesi (2026-10-29): sayfa önbelleğini atla, gerçekten siteye git.
  // Aksi hâlde 6 saatlik sayfa önbelleği tazelemeyi "değişiklik yok" gibi gösteriyordu.
  const tazeOpts = opts && opts.taze ? { fresh: true } : {};
  const durduruldu = () => !!(iptalMi && iptalMi());
  const renkEsnek = opts.renkEsnek === true;

  /* ---- 🗂️ KATALOG KISAYOLU (2026-11-17) -------------------------------
   * Mağazanın kendi beslemesinden gelen TAZE kayıt varsa arama sayfasını
   * (ve varsa Chromium'u) hiç açmayız:
   *   • Kayıtta fiyat VAR   → doğrudan fiyatlı aday (kaynak: katalog).
   *   • Kayıtta fiyat YOKSA → yalnızca URL keşfi: arama isteği atlanır,
   *     ürün sayfası bir kez okunur (fiyat oradan gelir).
   * Kimlik doğrulaması her iki yolda da `matchProducts` ile yapılır.
   */
  if (opts.katalog !== false && !durduruldu()) {
    try {
      const kayit = katalogSiteAdayi(adapter.id, src, { ttlMs: opts.katalogTtlMs });
      if (kayit && process.env.KATALOG_DEBUG === '1') {
        console.log(`[pipeline:katalog] ${adapter.id} aday bulundu: "${kayit.baslik}" fiyat=${kayit.fiyat} para=${kayit.paraBirimi}`);
      }
      if (!kayit && process.env.KATALOG_DEBUG === '1') {
        console.log(`[pipeline:katalog] ${adapter.id} aday YOK — kaynak: "${String(src?.title || '').slice(0, 70)}"`);
      }
      const beklenenPara = String(src?.currency || adapterCurrency(adapter) || 'TRY').toUpperCase();
      if (kayit) {
        const para = String(kayit.paraBirimi || beklenenPara).toUpperCase();
        // Farklı para birimindeki fiyat karıştırılırsa kıyas bozulur → sayfayı oku.
        // Ayrıca Shopify kataloğunda renksiz ana ürün kaydı varsa ve kaynak rengi
        // biliniyorsa doğru renk varyantını (?variant=...) çözmek için sayfayı oku.
        const shopifyVaryantGerekli = kayit.kaynakTur === 'shopify'
          && !!src.color
          && !dominantColor(kayit.baslik || '')
          && !String(kayit.urunUrl || '').includes('variant=');
        if (kayit.fiyat != null && para === beklenenPara && !shopifyVaryantGerekli) {
          const product = katalogUrunuOlustur(kayit, adapter);
          const match = matchProducts(src, product);
          if (match) {
            if (!product.color && src.color && product.image) {
        await filamentGorselRengiZenginlestir(product, { zamanAsimiMs: 2500 });
      }
      if (!product.color && src.color && match.eslesme === 'barkod') {
        product.color = src.color;
        product.renkKaynagi = 'barkod';
      }
      const colorSame = sameColor(src.color, product.color);
            const etkinRenkAyni = (renkEsnek && colorSame === false) ? null : colorSame;
            product.renkAyni = etkinRenkAyni;
            product.matchBasis = match.eslesme;
            result.status = 'found';
            result.product = product;
            result.matchBasis = match.eslesme;
            result.renkAyni = etkinRenkAyni;
            result.katalog = {
              kaynakTur: kayit.kaynakTur,
              guncellemeTs: kayit.guncellemeTs,
              yasMs: kayit.yasMs ?? null,
              fiyatKaynagi: 'katalog',
            };
            result.reason = etkinRenkAyni === false
              ? 'Katalogda aynı ürün bulundu ancak rengi farklı: ' + (product.color || '?')
              : '';
            if (onProgress) onProgress(adapter.id, result);
            return result;
          }
        } else {
          // Fiyatsız/başka para birimi: URL keşfi + tek sayfa okuması.
          dokun();
          const product = await adapter.getProduct(kayit.urunUrl, ctx, { ...tazeOpts, kaynak: src });
          const match = matchProducts(src, product);
          if (match) {
            if (!product.color && src.color && product.image) {
        await filamentGorselRengiZenginlestir(product, { zamanAsimiMs: 2500 });
      }
      if (!product.color && src.color && match.eslesme === 'barkod') {
        product.color = src.color;
        product.renkKaynagi = 'barkod';
      }
      const colorSame = sameColor(src.color, product.color);
            const etkinRenkAyni = (renkEsnek && colorSame === false) ? null : colorSame;
            product.renkAyni = etkinRenkAyni;
            product.matchBasis = match.eslesme;
            result.status = 'found';
            result.product = product;
            result.matchBasis = match.eslesme;
            result.renkAyni = etkinRenkAyni;
            result.katalog = {
              kaynakTur: kayit.kaynakTur,
              guncellemeTs: kayit.guncellemeTs,
              yasMs: kayit.yasMs ?? null,
              fiyatKaynagi: 'urun-sayfasi',
            };
            result.reason = etkinRenkAyni === false
              ? 'Aynı ürün bulundu ancak rengi farklı: ' + (product.color || '?')
              : '';
            result.queriesTried.push('katalog:' + adapter.id);
            if (onProgress) onProgress(adapter.id, result);
            return result;
          }
        }
      }
    } catch {
      // Katalog yolu başarısız → normal arama akışına düş (davranış değişmez).
    }
  }

  /** Sıralı adayları ön elemeden geçirip en iyi N tanesini inceler; seçilen ürünü döndürür. */
  const adaylariIncele = async (candidates) => {
    // Model kodu ön eleme: kaynak ürünün model kodu KENDİ başlığında geçiyorsa gerçek
    // bir model kodudur (mağaza SKU'su değil — buildQueries ile aynı kural); başlığında/
    // modelinde bu kod geçmeyen adaylar sayfa çekilmeden elenir (kredi tasarrufu).
    // Yalnızca barkod eşleşen ya da markası tutan adaylar elenmez: küçük mağazalar
    // aynı ürün için kendi SKU'larını "model kodu" olarak yazar.
    const srcModel = normalizeModelCode(src.modelCode);
    const srcBarcode = normalizeBarcode(src.barcode);
    const modelGercek = srcModel && srcModel.length >= 3 && normalizeModelCode(src.title || '').includes(srcModel);
    let pool = candidates;
    if (modelGercek) {
      const filtered = candidates.filter(c => {
        const t = normalizeModelCode(c.title || '');
        const cm = normalizeModelCode(c.modelCode || '');
        if (t.includes(srcModel) || (cm.length >= 3 && (cm === srcModel || cm.includes(srcModel) || srcModel.includes(cm)))) return true;
        const cb = normalizeBarcode(c.barcode || '');
        if (srcBarcode && cb && cb === srcBarcode) return true;
        if (brandAyni(src.brand, c.brand)) return true;
        // Markanın ayırt edici sözcükleri ("Beta Filament" -> "beta") aday başlığında geçiyorsa korunur
        const mw = brandWords(src.brand);
        if (mw.length && mw.some(w => toLowerTr(c.title || '').includes(w))) return true;
        return false;
      });
      if (!filtered.length) {
        result.reason = 'Aramada ' + candidates.length + ' sonuç var ancak hiçbiri model kodunu (' + src.modelCode + ') içermiyor';
        return { chosen: null, kesin: true };
      }
      pool = filtered;
    }

    let sameColorMatch = null;
    let diffColorMatch = null;
    // YZ bir adayı "farklı ürün" diye REDDETTİYSE, ondan DAHA ZAYIF benzerlikli bir
    // adayı kabul etmek yanlış ürünü seçmek demektir (2026-11-03: K1 Max reddedildi,
    // yerine "Ender 5 Max" eşleşti). En yüksek reddedilen benzerliği tutarız.
    let llmRedSkor = 0;
    const bakilanUrl = new Set(result.examined.map(e => e.url)); // sorgular arası tekrar inceleme yok
    // Şablon/boş URL koruması: bazı temalar arama listesinde işlenmemiş şablon
    // bağlantısı basıyor (ör. robotizmo "https://robotizmo.net/{{seoName}}"). Böyle bir
    // URL'yi çekmek anlamsızdır (404/403) ve gerçek adayları sıradan düşürür.
    const gecerliUrl = (u) => typeof u === 'string' && u.startsWith('http') && !u.includes('{{') && !u.includes('}}');
    for (const cand of pool.filter(c => gecerliUrl(c.url)).slice(0, maxCandidates)) {
      // Hız ön elemesi: başlık benzerliği aşırı düşük (<%20) ve kelime kesişimi yoksa sayfayı çekme
      const candBenzerlik = titleSimilarity(src.title, cand.title);
      const candOverlap = countTokenOverlap(src.title, cand.title);
      if (candBenzerlik < 0.20 && candOverlap === 0 && !normalizeBarcode(cand.barcode)) {
        result.examined.push({ url: cand.url, sonuc: 'başlık ilgisiz (%' + Math.round(candBenzerlik * 100) + ')' });
        continue;
      }
      if (durduruldu()) break;
      if (bakilanUrl.has(cand.url)) continue;
      bakilanUrl.add(cand.url);
      dokun();
      let product;
      try {
        // `opts.taze` → sayfa önbelleğini atla (arka plan tazelemesi gerçekten
        // siteye gitsin; 2026-10-29: aksi hâlde 6 saatlik sayfa önbelleği
        // tazelemeyi "hiçbir şey değişmedi" gibi gösteriyordu).
        // `kaynak` (2026-11-03): çok varyantlı mağazalar (Shopify) doğru rengi/
        // ağırlığı seçebilsin diye kaynak ürün bağlamı adaptöre iletilir. Adaptörler
        // bu alanı yok sayabilir — geriye dönük uyumlu.
        product = await adapter.getProduct(cand.url, ctx, { ...tazeOpts, kaynak: src });
      } catch (e) {
        result.examined.push({ url: cand.url, sonuc: 'sayfa okunamadı: ' + String(e.message || e).slice(0, 120) });
        continue;
      }
      const beklenenPara = String(src?.currency || adapterCurrency(adapter) || 'TRY').toUpperCase();
      if (product?.currency && String(product.currency).toUpperCase() !== beklenenPara) {
        result.examined.push({ url: cand.url, sonuc: `para birimi ${beklenenPara} değil (${product.currency})` });
        continue;
      }
      magazaMarkasiniTemizle(product, adapter);
      let match = matchProducts(src, product);

      // Belirsiz / Gri Alan Kontrolü:
      // (1) match.griAlan ise (skor 0.35 - 0.85)
      // (2) VEYA match kuralda null döndüğü halde marka aynı ve başlıkta en az 2 kelime örtüşüyor (string similarity'nin yanıldığı durumlar)
      const markaAyni = brandAyni(src.brand, product.brand);
      const overlapTokens = countTokenOverlap(src.title, product.title);
      const varyantCakisma = kritikVaryantCakismasi(src.title, product.title);
      const belirsizAday = !varyantCakisma && ((match && match.griAlan) || (!match && markaAyni && overlapTokens >= 3));

      // Semantik YZ eşleştirmesi: PAHALI ve YAVAŞ (çağrı başına 120 sn'ye kadar).
      // Sepet gibi toplu işlerde `semantik:false` ile kapatılır — kural tabanlı
      // eşleştirme yeterlidir ve dürüsttür (marka/renk disiplini zaten devrede).
      const semantikAcik = opts.semantik !== false;
      if (belirsizAday && semantikAcik && config.matching?.enableSemanticLLM && config.ai.apiKey) {
        try {
          const sem = await Promise.race([
            semanticMatch(src, product),
            new Promise((_, rej) => setTimeout(() => rej(new Error('semantik YZ zaman aşımı')), 3000))
          ]);
          if (sem.ayniUrun) {
            match = {
              eslesme: 'semantik_yz (%' + Math.round((sem.guven || 0.95) * 100) + ')',
              skor: sem.guven || 0.95,
              aciklama: sem.aciklama,
              semantik: true,
            };
          } else {
            llmRedSkor = Math.max(llmRedSkor, candBenzerlik);
            result.examined.push({
              url: cand.url,
              sonuc: 'farklı ürün (DeepSeek YZ: ' + (sem.aciklama || 'model uyuşmazlığı') + ')',
            });
            continue;
          }
        } catch (e) {
          // LLM çağrısı başarısızsa kural tabanlı karara güven
        }
      }

      if (!match) {
        result.examined.push({ url: cand.url, sonuc: 'aynı ürün değil' });
        dokun();
        continue;
      }
      // YZ daha güçlü bir adayı reddettiyse ve bu aday yalnızca BAŞLIK benzerliğiyle
      // eşleşiyorsa ürünü seçmeyiz: aynı site için dürüst cevap "bulunamadı"dır.
      // (Model kodu / barkod eşleşmesi bu korumanın DIŞINDADIR — onlar kesin kanıttır.)
      if (match.eslesme === 'benzerlik' && llmRedSkor > 0 && candBenzerlik <= llmRedSkor + 0.05) {
        result.examined.push({
          url: cand.url,
          sonuc: 'elendi: YZ daha yüksek benzerlikli adayı farklı ürün saydı',
        });
        continue;
      }

      if (!product.color && src.color && product.image) {
        await filamentGorselRengiZenginlestir(product, { zamanAsimiMs: 2500 });
      }
      if (!product.color && src.color && match.eslesme === 'barkod') {
        product.color = src.color;
        product.renkKaynagi = 'barkod';
      }
      const colorSame = sameColor(src.color, product.color);
      result.examined.push({
        url: cand.url,
        sonuc: colorSame === false ? 'aynı ürün, farklı renk (' + (product.color || '?') + ')' : 'eşleşti (' + match.eslesme + ')',
      });
      if (colorSame === false) {
        if (!diffColorMatch) {
          diffColorMatch = product;
          diffColorMatch.renkAyni = renkEsnek ? null : false;
          diffColorMatch.matchBasis = match.eslesme;
        }
      } else {
        sameColorMatch = product;
        sameColorMatch.renkAyni = colorSame; // true ya da null (bilinmiyor)
        sameColorMatch.matchBasis = match.eslesme;
        break; // aynı renkte eşleşme bulundu
      }
    }
    return { chosen: sameColorMatch || diffColorMatch, kesin: false };
  };

  try {
    for (const q of queries) {
      if (durduruldu()) break;
      result.queriesTried.push(q);
      dokun();
      let found;
      try {
        found = await adapter.searchProducts(q, ctx);
      } catch (e) {
        // Bu sorgunun araması patladı. Daha önce incelenmiş aday varsa (kısmi sonuç:
        // örn. farklı renk eşleşmesi) sonuç korunur — hata yalnız hiçbir şey
        // öğrenilmediyse raporlanır.
        if (result.examined.length) {
          result.reason += (result.reason ? ' · ' : '') + 'Sonraki sorgu okunamadı (' + q + '): ' + String(e.message || e).slice(0, 80);
          break;
        }
        result.reason = 'Arama sayfası okunamadı: ' + (e.message || e);
        result.status = 'error';
        break;
      }
      const candidates = rankCandidates(found, src);
      if (!candidates.length) continue; // bu sorgu sonuç vermedi → sıradaki sorgu
      const { chosen, kesin } = await adaylariIncele(candidates);
      if (chosen) {
        result.status = 'found';
        result.product = chosen;
        result.matchBasis = chosen.matchBasis;
        result.renkAyni = chosen.renkAyni;
        result.reason = chosen.renkAyni === false
          ? 'Aynı ürün bulundu ancak rengi farklı: ' + (chosen.color || '?')
          : '';
        break;
      }
      if (kesin) {
        // Model kodu ön elemesi tüm adayları eledi — gerçek model koduyla eşleşen
        // bu sitede yok; diğer sorguları denemek anlamsız.
        result.status = 'not_found';
        break;
      }
      // Bu sorgunun adayları eşleşmedi → sıradaki sorgu denenecek
    }
    if (result.status === 'not_found' && !result.reason) {
      result.reason = result.examined.length
        ? 'Aday ürünler incelendi ancak aynı ürün bulunamadı'
        : 'Aramada hiç sonuç bulunamadı (' + result.queriesTried.join(' / ') + ')';
    }
  } catch (e) {
    result.status = 'error';
    result.reason = String(e.message || e).slice(0, 300);
  }
  result.requestsSpent = ctx.spend;
  if (onProgress) onProgress(adapter.id, result);
  return result;
}

/**
 * Ürünü YZ'ye gitmeden fiyatlar (sepet optimizasyonu gibi toplu işler için).
 * Kampanya sınıflandırması yapılmaz → koşullu/koşulsuz kampanya indirimleri
 * uygulanmaz. Bu muhafazakâr bir varsayımdır: fiyat asla olduğundan UCUZ görünmez.
 */
function magazaMarkasiniTemizle(urun, adapter) {
  if (!urun || !adapter) return;
  if (!magazaAdiMarkaMi(urun.brand, adapter.id, adapter.name)) return;
  const gMarka = gercekMarkaBul(urun.brand, urun.title, adapter.id, adapter.name);
  if (gMarka && !magazaAdiMarkaMi(gMarka, adapter.id, adapter.name)) {
    const bEsc = String(urun.brand || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (bEsc) urun.title = String(urun.title || '').replace(new RegExp(`^${bEsc}[\\s\\-–—:|]+`, 'i'), '').trim();
    urun.brand = gMarka;
  }
}

function fiyatlaHizli(product) {
  product.siteKampanyalari = [];
  product.classifiedCampaigns = [];
  product.pricing = computePricing(product, []);
}

/**
 * Bulunan bir ürünün kampanya metinlerini YZ ile sınıflandırır ve gerçek fiyatını
 * hesaplar. Karşılaştırma sırasında site sonuçlandığı anda çağrılır — kalan
 * sitelerin taraması sürerken arka planda çalışır (toplam süreye eklenmez).
 */
async function classifyAndPrice(product, siteName) {
  // Ventatek özel kargo kuralı: 129 TL sabit kargo, 3000 TL üzeri ücretsiz
  if ((product.site === 'ventatek' || /ventatek/i.test(siteName || '') || /ventatek\.com/i.test(product.url || '')) &&
      (!product.shipping || product.shipping.fee == null)) {
    product.shipping = {
      fee: 129,
      freeOver: 3000,
      applies: true,
      note: 'Kargo 129 TL · 3.000 TL üzeri ücretsiz',
    };
  }

  // Site geneli kampanya/kuponları ürüne bağla (kupon toplayıcıdan). Fiyat motoru
  // koşulsuz site kampanyalarını uygular, kodlu olanları "kuponla X TL" gösterir,
  // koşulluları ayrı listeler.
  try {
    product.siteKampanyalari = urunIcinKampanyalar(product);
  } catch {
    product.siteKampanyalari = [];
  }
  let classified = [];
  try {
    classified = await classifyCampaigns({
      site: siteName,
      urunBasligi: product.title,
      fiyatlar: { etiket: product.listPrice, satis: product.sellingPrice },
      kampanyalar: product.campaigns || [],
    });
  } catch (e) {
    classified = (product.campaigns || []).map(m => ({ metin: m, tur: 'bilgi', kosul: null, kosul_aciklamasi: null, fiyata_dahil: true, indirim: null, not: 'Sınıflandırılamadı' }));
  }
  product.classifiedCampaigns = classified;
  product.pricing = computePricing(product, classified);
}

/**
 * Piyasa medyanının %20'sinden daha düşük kalan aşırı düşük (döviz/aksesuar
 * kaynaklı) sahte fiyatları temizler (en az 3 mağaza eşleştiğinde).
 */
export function asiriDusukFiyatlariAyikla(siteResults, sourceResult = null, onProgress = null) {
  const havuz = sourceResult ? [sourceResult, ...siteResults] : siteResults;
  const gecerli = (liste) => liste
    .filter(r => r && r.status === 'found' && r.product && Number.isFinite(karsilastirmaFiyati(r)) && karsilastirmaFiyati(r) > 0);

  let referans = gecerli(havuz).filter(r => r.product.inStock !== false && r.renkAyni !== false);
  if (referans.length < 3) referans = gecerli(havuz);
  if (referans.length < 3) return [];

  const fiyatlar = referans.map(r => karsilastirmaFiyati(r)).sort((a, b) => a - b);
  const orta = Math.floor(fiyatlar.length / 2);
  const medyan = fiyatlar.length % 2 === 1
    ? fiyatlar[orta]
    : (fiyatlar[orta - 1] + fiyatlar[orta]) / 2;
  if (!Number.isFinite(medyan) || medyan <= 0) return [];

  const altSinir = medyan * 0.20;
  const elenenler = [];
  for (const r of siteResults) {
    if (!r || r.status !== 'found' || !r.product) continue;
    const fiyat = karsilastirmaFiyati(r);
    if (!Number.isFinite(fiyat) || fiyat <= 0 || fiyat >= altSinir) continue;
    r.status = 'error';
    r.reason = `Hatalı/tutarsız fiyat algılandı (${Math.round(fiyat)} TL — piyasa medyanının %20 altında)`;
    r.product = null;
    r.enUcuz = false;
    elenenler.push(r.site);
    if (typeof onProgress === 'function') onProgress(r.site, r);
  }
  return elenenler;
}

/**
 * Ortak tarama & sonuç derleme hattı (`runComparison` ve `runComparisonByQuery` paylaşır).
 */
async function karsilastirmaAkisiniTamamla({
  adapter = null,
  sourceUrl = null,
  srcProduct,
  sourceResult = null,
  queries,
  others,
  opts = {},
  startedAt,
  onProgress,
  iptalMi,
  maxCandidates,
  siniflandir,
  signal,
  sorguMetni = null,
}) {
  for (const a of others) {
    onProgress(a.id, { site: a.id, status: 'running', note: 'Aranıyor: ' + (queries[0] || '') });
  }

  // Kaynak ürünün YZ sınıflandırması arama sürerken başlar (kritik yola eklenmez)
  const kaynakSiniflandirma = (sourceResult && adapter)
    ? (siniflandir
      ? classifyAndPrice(srcProduct, adapter.name)
      : Promise.resolve().then(() => fiyatlaHizli(srcProduct)))
      .then(() => onProgress(adapter.id, sourceResult))
    : Promise.resolve();

  // 3) Siteler paralel araştırılır; bir sitede ürün bulunduğu anda o sitenin YZ
  //    kampanya sınıflandırması + fiyat hesabı çalışır (tarama sürerken).
  const tamamlananlar = [];
  const isler = others.map(a => (async () => {
    if (iptalMi()) return null;
    const siteZamanAsimi = Math.max(3000, Number(opts.siteTimeoutMs) || config.siteTimeoutMs);
    const aktivite = { deger: 0 };
    const arama = findOnSite(a, srcProduct, queries, (id, r) => {
      onProgress(id, r.status === 'found' || r.status === 'error' || r.status === 'not_found'
        ? r
        : { site: id, status: 'running', note: 'Aranıyor...' });
    }, maxCandidates, iptalMi, {
      semantik: opts.semantik !== false,
      taze: opts.taze === true,
      renkEsnek: opts.renkEsnek === true,
      aktivite,
    });

    const res = await zamanAsimliCalistir(arama, siteZamanAsimi, a, aktivite);
    if (iptalMi() && res.status !== 'found') {
      return { ...res, status: 'iptal', reason: 'Kullanıcı iptal etti' };
    }
    if (res.status === 'found' && res.product) {
      fiyatlaHizli(res.product);
      onProgress(a.id, res);
      if (siniflandir) {
        classifyAndPrice(res.product, res.siteName)
          .then(() => onProgress(a.id, res))
          .catch(() => {});
      }
    } else if (res.status === 'timeout' || res.status === 'error') {
      onProgress(a.id, res);
    }
    tamamlananlar.push(res);
    return res;
  })().catch(() => null));

  if (signal) {
    await new Promise((resolve) => {
      if (iptalMi()) return resolve();
      let kalan = isler.length;
      if (!kalan) return resolve();
      isler.forEach(p => p.then(() => { if (--kalan <= 0) resolve(); }, () => { if (--kalan <= 0) resolve(); }));
      signal.addEventListener('abort', () => resolve(), { once: true });
    });
    if (iptalMi()) kaynakSiniflandirma.catch(() => {});
    else await Promise.race([kaynakSiniflandirma, new Promise(r => setTimeout(r, 4000))]);
  } else {
    await Promise.all(isler);
    await Promise.race([kaynakSiniflandirma, new Promise(r => setTimeout(r, 4000))]);
  }

  const iptalEdilenler = others
    .filter(a => !tamamlananlar.some(r => r && r.site === a.id))
    .map(a => ({
      site: a.id, siteName: a.name, status: 'iptal', reason: 'Kullanıcı iptal etti',
      product: null, matchBasis: null, renkAyni: null, examined: [], queriesTried: [], requestsSpent: 0,
    }));

  const siteResults = [...tamamlananlar.filter(Boolean), ...iptalEdilenler];
  return sonucuTamamla({
    adapter,
    sourceUrl,
    srcProduct,
    sourceResult,
    queries,
    siteResults,
    opts,
    startedAt,
    onProgress,
    iptalMi,
    sorguMetni,
  });
}

/**
 * Ortak sonuç derleme yardımcısı: stok/birim sıralaması, en ucuz işaretleme,
 * fiyat zekâsı, baskı uzmanlığı özeti ve zaman serisi yanıt nesnesini oluşturur.
 */
async function sonucuTamamla({
  adapter = null,
  sourceUrl = null,
  srcProduct,
  sourceResult = null,
  queries = [],
  siteResults,
  opts = {},
  startedAt = Date.now(),
  onProgress = () => {},
  iptalMi = () => false,
  sorguMetni = '',
  genelBaslik = null,
  butce = null,
}) {
  if (!genelBaslik) {
    asiriDusukFiyatlariAyikla(siteResults, sourceResult, onProgress);
  }

  // Doğrudan ürün adıyla arama modunda tek bir ön-kaynak yoktu: bulunan ilk
  // stoklu/uygun gerçek mağaza sonucunu referans kaynak olarak terfi ettir.
  let etkinAdapterId = adapter?.id || null;
  let etkinAdapterAd = adapter?.name || null;
  let etkinSourceUrl = sourceUrl;
  let etkinSrcProduct = srcProduct;
  const allResults = sourceResult ? [sourceResult, ...siteResults] : [...siteResults];

  if (!sourceResult) {
    const bulunanlar = stokSirala(siteResults).filter(r => r.status === 'found' && r.product);
    if (!bulunanlar.length) {
      throw new Error(`"${sorguMetni || srcProduct?.title || ''}" için açık mağazalarda eşleşen ürün bulunamadı. `
        + 'Marka ve modeli biraz daha detaylı yazarak tekrar deneyin.');
    }
    const secilenKaynak = bulunanlar.find(r => r.product.inStock !== false && r.renkAyni !== false && Number.isFinite(karsilastirmaFiyati(r)))
      || bulunanlar[0];
    etkinAdapterId = secilenKaynak.site;
    etkinAdapterAd = secilenKaynak.siteName;
    etkinSourceUrl = secilenKaynak.product.url || '';
    etkinSrcProduct = secilenKaynak.product;
    if (genelBaslik) {
      onProgress(secilenKaynak.site, {
        ...secilenKaynak,
        matchBasis: 'kaynak',
        product: { ...secilenKaynak.product, title: genelBaslik, brand: null, modelCode: null, barcode: null },
      });
      onProgress(secilenKaynak.site, secilenKaynak);
    } else {
      onProgress(secilenKaynak.site, { ...secilenKaynak, matchBasis: 'kaynak' });
    }
  }

  const found = allResults.filter(r => r.status === 'found' && r.product);
  const stok = stokOzet(allResults);
  const siraliResults = stokSirala(allResults);

  let fiyatAnalizi = null;
  let fiyatZekasi = null;
  try {
    const pid = etkinSrcProduct?.modelCode || etkinSrcProduct?.barcode || etkinSrcProduct?.title || '';
    fiyatAnalizi = getFiyatAnalizi(pid, etkinSrcProduct?.barcode, etkinSourceUrl);
    fiyatZekasi = enUcuzFiyatDegerlendir(allResults, fiyatAnalizi);
    sahteIndirimleriIsaretle(allResults, fiyatAnalizi);
  } catch (e) {
    fiyatZekasi = { tavsiye: 'veri_yok', durum: null, neden: 'Fiyat geçmişi okunamadı: ' + String(e.message || e).slice(0, 80) };
  }

  const etkinMarket = opts.market
    ? normalizeMarket(opts.market)
    : (adapter ? adapterMarket(adapter) : 'tr');
  const kiyasTutar = (r) => {
    const f = karsilastirmaFiyati(r);
    if (!Number.isFinite(f)) return Infinity;
    if (etkinMarket !== 'cn') return f;
    const p = String(r?.product?.currency || 'CNY').toUpperCase();
    return f * (CNY_KURLAR[p] || 1);
  };

  const uygunFiyatli = (r) => {
    const f = karsilastirmaFiyati(r);
    return Number.isFinite(f) && f > 0;
  };
  const eligible = found.filter(r => r.renkAyni !== false && uygunFiyatli(r) && r.product.inStock !== false);
  let cheapest = null;
  for (const r of eligible) {
    if (!cheapest || kiyasTutar(r) < kiyasTutar(cheapest)) cheapest = r;
  }
  if (cheapest) cheapest.enUcuz = true;

  const sortedEligible = [...eligible].sort((a, b) => kiyasTutar(a) - kiyasTutar(b));
  const runnerUp = sortedEligible.length > 1 ? sortedEligible[1] : null;
  let nedenDahaUcuz = null;
  if (cheapest && runnerUp && !iptalMi() && !genelBaslik) {
    try {
      nedenDahaUcuz = await Promise.race([
        explainCheapest(cheapest, runnerUp, etkinSrcProduct),
        new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 2500)),
      ]);
    } catch {}
  }

  let zamanlamaTavsiyesi = null;
  try {
    const enUcuzTutar = cheapest?.product?.pricing?.toplam ?? cheapest?.product?.sellingPrice ?? null;
    zamanlamaTavsiyesi = zamanlamaTahminiYap({
      guncelFiyat: enUcuzTutar,
      analiz: fiyatAnalizi,
      magazaId: cheapest?.site,
    });
  } catch {}

  const totalRequests = allResults.reduce((s, r) => s + (r.requestsSpent || 0), 0);
  const afiliyeAyar = afiliyeAyarlari();
  const etkinCurrency = etkinSrcProduct?.currency
    || (adapter ? adapterCurrency(adapter) : PAZARLAR[etkinMarket]?.currency)
    || 'TRY';

  const sonuc = {
    kaynak: {
      site: etkinAdapterId,
      siteName: etkinAdapterAd,
      url: etkinSourceUrl,
      afiliyeUrl: afiliyeLink(etkinAdapterId, etkinSourceUrl, afiliyeAyar),
      urun: genelBaslik || etkinSrcProduct.title,
      marka: genelBaslik ? null : etkinSrcProduct.brand,
      modelKodu: genelBaslik ? null : etkinSrcProduct.modelCode,
      barkod: genelBaslik ? null : etkinSrcProduct.barcode,
      renk: genelBaslik ? (dominantColor(sorguMetni) || null) : etkinSrcProduct.color,
      fiyat: etkinSrcProduct.pricing?.toplam ?? etkinSrcProduct.sellingPrice,
      currency: etkinCurrency,
      market: etkinMarket,
      resim: etkinSrcProduct.image,
      aramaSorgulari: queries,
      ...(genelBaslik ? { genelKategori: true } : {}),
      ...(Number.isFinite(butce) && butce > 0 ? { butce } : {}),
    },
    sonuclar: siraliResults.map(r => ({
      site: r.site,
      siteName: r.siteName,
      status: r.status,
      reason: r.reason,
      matchBasis: r.matchBasis,
      renkAyni: r.renkAyni,
      enUcuz: !!r.enUcuz,
      baski: r.product ? baskiKartiBilgisi({
        ...r.product,
        birim: birimFiyat(r.product),
      }) : null,
      kargoBedava: r.product ? (
        r.product.pricing?.kargo?.uygulanir === false ||
        r.product.shipping?.applies === false
      ) : false,
      resmiSatici: r.product ? (
        ['trendyol', 'hepsiburada', 'amazon', 'vatan', 'mediamarkt', 'teknosa', 'itopya', 'koctas', 'robitshop', 'robotistan', 'direnc', 'samm'].includes(r.site) &&
        (!r.product.seller || /trendyol|hepsiburada|amazon|vatan|mediamarkt|teknosa|itopya|robitshop|robotistan|direnc|samm/i.test(r.product.seller) ||
         (r.product.brand && String(r.product.seller).toLowerCase().includes(String(r.product.brand).toLowerCase())))
      ) : false,
      vadeFarksizTaksit: r.product ? (
        (r.product.campaigns || []).some(c => /vade farksız|faizsiz|peşin fiyatına/i.test(c)) ||
        (r.product.pricing?.kampanyaTaksit || []).length > 0 ||
        /vade farksız|peşin fiyatına/i.test(r.product.title || '')
      ) : false,
      requestsSpent: r.requestsSpent,
      queriesTried: r.queriesTried,
      incelenen: r.examined,
      sisirilmisEtiket: !!r.sisirilmisEtiket,
      etiketOrani: r.etiketOrani ?? null,
      product: r.product ? {
        url: r.product.url,
        afiliyeUrl: (() => {
          const bag = afiliyeLink(r.site, r.product.url, afiliyeAyar);
          return (bag && bag !== r.product.url) ? bag : (r.product.afiliyeUrl || bag);
        })(),
        title: r.product.title,
        brand: r.product.brand,
        modelCode: r.product.modelCode,
        barcode: r.product.barcode,
        color: r.product.color,
        inStock: r.product.inStock,
        seller: r.product.seller,
        image: r.product.image,
        sellingPrice: r.product.sellingPrice,
        listPrice: r.product.listPrice,
        shipping: r.product.shipping,
        currency: r.product.currency || etkinCurrency,
        campaigns: r.product.campaigns,
        classifiedCampaigns: r.product.classifiedCampaigns,
        pricing: r.product.pricing,
        vatIncluded: r.product.vatIncluded ?? null,
        vatRate: r.product.vatRate ?? null,
        priceExVat: r.product.priceExVat ?? null,
        birim: birimFiyat(r.product),
        varyant: r.product.varyant || null,
        enDusukFiyatNotu: r.product.enDusukFiyatNotu || null,
        kalanStok: r.product.kalanStok ?? null,
        birimHesap: birimFiyatHesapla(
          r.product.title,
          r.product.pricing?.toplam ?? r.product.sellingPrice,
          r.product.currency || etkinCurrency,
        ),
      } : null,
    })),
    ozet: {
      market: etkinMarket,
      currency: etkinCurrency,
      ...(Number.isFinite(butce) && butce > 0 ? { butce } : {}),
      toplamSureMs: Date.now() - startedAt,
      harcananIstek: totalRequests,
      bulunanSiteSayisi: stok.bulunanSiteSayisi,
      stoktaVarSayisi: stok.stoktaVarSayisi,
      stoktaYokSayisi: stok.stoktaYokSayisi,
      tamamiTukendi: stok.tamamiTukendi,
      ayniRenkSayisi: eligible.length,
      enUcuzSite: cheapest ? cheapest.siteName : null,
      enUcuzFiyat: cheapest ? karsilastirmaFiyati(cheapest) : null,
      nedenDahaUcuz,
      fiyatZekasi: fiyatZekasi || null,
      zamanlamaTavsiyesi: zamanlamaTavsiyesi || null,
      sahteIndirim: (() => {
        const uygun = allResults.filter(r => {
          if (!r || r.status !== 'found' || !r.product) return false;
          if (r.product.inStock === false || r.renkAyni === false) return false;
          const ham = r.product.pricing?.toplam ?? r.product.sellingPrice;
          return ham != null && Number.isFinite(Number(ham)) && Number(ham) > 0;
        });
        if (!uygun.length) return null;
        const enUcuz = uygun.reduce((a, b) => (
          Number(b.product.pricing?.toplam ?? b.product.sellingPrice)
            < Number(a.product.pricing?.toplam ?? a.product.sellingPrice) ? b : a));
        return enUcuz.sahteIndirim || null;
      })(),
      fiyatAnalizi: fiyatAnalizi || null,
      birimFiyat: (() => {
        try {
          const liste = allResults
            .filter(r => r.status === 'found' && r.product)
            .map(r => ({
              site: r.site,
              siteName: r.siteName,
              title: r.product.title,
              sellingPrice: r.product.sellingPrice,
              pricing: r.product.pricing,
              renkAyni: r.renkAyni !== false,
            }));
          const b = birimSirala(liste, {
            referansGram: birimFiyat({ title: etkinSrcProduct.title }).gram,
          });
          return {
            referansGram: b.referansGram,
            enIyiKg: b.enIyiKg ? {
              site: b.enIyiKg.site,
              siteName: b.enIyiKg.siteName,
              tlKg: b.enIyiKg.birim.tlKg,
              gram: b.enIyiKg.birim.gram,
              fiyat: b.enIyiKg.birim.fiyat,
              tahmini: b.enIyiKg.birim.tlKgTahmini,
            } : null,
            enIyiL: b.enIyiL ? {
              site: b.enIyiL.site,
              siteName: b.enIyiL.siteName,
              tlL: b.enIyiL.birim.tlL,
              ml: b.enIyiL.birim.ml,
              fiyat: b.enIyiL.birim.fiyat,
            } : null,
            tuzaklar: b.tuzaklar,
            okunamayan: b.okunamayan,
            toplam: b.toplam,
          };
        } catch {
          return null;
        }
      })(),
      iptalEdildi: iptalMi(),
      taranmayanSiteSayisi: allResults.filter(r => r.status === 'iptal').length,
    },
  };

  sonuc.zamanlama = zamanlamaTavsiyesi || null;

  try {
    const medyanKg = sonuc.ozet?.birimFiyat?.medyanKg ?? null;
    for (const r of sonuc.sonuclar) {
      if (r?.product?.birim) {
        r.birimUyari = yuksekBirimMaliyet(r.product.birim, medyanKg);
      }
    }
    sonuc.ozet.baskiOzet = {
      ...baskiOzeti(sonuc.sonuclar),
      yuksekBirimSayisi: sonuc.sonuclar.filter(r => r.birimUyari).length,
    };
  } catch { /* 3D özeti başarısız olsa da ana sonuç döner */ }

  return sonuc;
}

/**
 * Tek bir kaynak ürün sayfası (örn. Trendyol 403) okunamadığında veya hiç kaynak
 * URL seçilemediğinde doğrudan ürün adı sorgusuyla tüm açık mağazaları tarar.
 *
 * @param {string} sorgu kullanıcının aradığı ürün adı
 * @param {{onProgress?: Function, maxCandidates?: number}} opts
 */
export async function runComparisonByQuery(sorgu, opts = {}) {
  const temizSorgu = yazimDuzelt(String(sorgu || '').trim());
  if (!temizSorgu || temizSorgu.length < 2) {
    throw new Error('Aranacak ürün adı çok kısa.');
  }
  const onProgress = opts.onProgress || (() => {});
  const maxCandidates = opts.maxCandidates || config.maxCandidatesPerSite;
  const signal = opts.signal || null;
  const iptalMi = () => !!(signal && signal.aborted);
  const siniflandir = opts.siniflandir !== false;
  const startedAt = Date.now();

  const sanalKaynak = {
    site: 'arama',
    siteName: 'Ürün Adı Araması',
    url: '',
    title: temizSorgu,
    brand: null,
    modelCode: null,
    barcode: null,
    color: dominantColor(temizSorgu) || null,
    sellingPrice: null,
    listPrice: null,
    inStock: true,
    shipping: null,
    campaigns: [],
  };

  const kademeler = sorguKademeleriUret(temizSorgu);
  const tumSorgular = [];
  for (const q of [temizSorgu, ...kademeler, ...buildQueries(sanalKaynak)]) {
    const s = String(q || '').trim();
    if (s.length >= 2 && !tumSorgular.some(x => x.toLowerCase() === s.toLowerCase())) {
      tumSorgular.push(s);
    }
  }
  const sorguSiniri = Number.isFinite(opts.maxQueries) && opts.maxQueries > 0
    ? Math.floor(opts.maxQueries)
    : 3;
  const queries = tumSorgular.slice(0, sorguSiniri);

  const etkinMarket = normalizeMarket(opts.market || 'tr');
  const siteFiltresi = Array.isArray(opts.siteler) && opts.siteler.length ? new Set(opts.siteler) : null;
  const hizliKume = new Set(HIZLI_SITELER);
  const others = taramaAdaptersByMarket(etkinMarket)
    .filter(a => (!siteFiltresi || siteFiltresi.has(a.id)))
    .sort((a, b) => {
      const ak = KIRILGAN_KAYNAK_SITELER.has(a.id) ? 1 : 0;
      const bk = KIRILGAN_KAYNAK_SITELER.has(b.id) ? 1 : 0;
      if (ak !== bk) return ak - bk;
      return (hizliKume.has(b.id) ? 1 : 0) - (hizliKume.has(a.id) ? 1 : 0);
    });

  sanalKaynak.market = etkinMarket;
  sanalKaynak.currency = PAZARLAR[etkinMarket]?.currency || 'TRY';

  return karsilastirmaAkisiniTamamla({
    adapter: null,
    sourceUrl: null,
    srcProduct: sanalKaynak,
    sourceResult: null,
    queries,
    others,
    opts,
    startedAt,
    onProgress,
    iptalMi,
    maxCandidates,
    siniflandir,
    signal,
    sorguMetni: temizSorgu,
  });
}

/**
 * Tam karşılaştırma çalıştırır.
 * @param {string} sourceUrl kullanıcının yapıştırdığı ürün linki
 * @param {{onProgress?: Function, maxCandidates?: number}} opts
 */
export async function runComparison(sourceUrl, opts = {}) {
  const onProgress = opts.onProgress || (() => {});
  const maxCandidates = opts.maxCandidates || config.maxCandidatesPerSite;
  const signal = opts.signal || null;
  const iptalMi = () => !!(signal && signal.aborted);
  const siniflandir = opts.siniflandir !== false;
  const startedAt = Date.now();

  const adapter = detectSite(sourceUrl);
  if (!adapter) {
    throw new Error('Bu site desteklenmiyor. Desteklenen siteler: ' + adapters.map(a => a.name).join(', '));
  }
  const u = new URL(sourceUrl);
  if (!adapter.isProductUrl(u)) {
    throw new Error('Bu bağlantı ' + adapter.name + ' ürün sayfası gibi görünmüyor. Lütfen doğrudan ürün linkini yapıştırın.');
  }

  onProgress(adapter.id, { site: adapter.id, status: 'running', note: 'Kaynak ürün okunuyor...' });
  const srcCtx = { spend: 0 };
  const kaynakOpts = (opts.tazeKaynak || opts.taze) ? { fresh: true } : {};
  if (opts.arananSorgu) {
    kaynakOpts.kaynak = {
      title: String(opts.arananSorgu),
      color: dominantColor(opts.arananSorgu) || null,
    };
  }
  let srcProduct;
  try {
    srcProduct = await adapter.getProduct(sourceUrl, srcCtx, kaynakOpts);
  } catch (e) {
    const ilkHata = e;
    await new Promise((r) => setTimeout(r, 1200 + Math.floor(Math.random() * 1300)));
    try {
      onProgress(adapter.id, { site: adapter.id, status: 'running', note: 'Kaynak ürün yeniden okunuyor...' });
      srcProduct = await adapter.getProduct(sourceUrl, srcCtx, { ...kaynakOpts, fresh: true });
    } catch (e2) {
      console.error('[pipeline] kaynak okunamadı', adapter.id,
        '| 1. deneme:', (ilkHata.message || '').slice(0, 90),
        '| 2. deneme (taze):', (e2.message || '').slice(0, 90));
      const mesaj = (ilkHata.message || String(ilkHata));
      const ayrinti = /HTTP 40[34]|HTTP 410/.test(mesaj)
        ? 'site bu ürün sayfasını geçici olarak engelledi (HTTP ' + (mesaj.match(/HTTP (\d+)/)?.[1] || '40x') + '). Birkaç dakika sonra "tekrar dene" ile yeniden taranabilir.'
        : mesaj;
      throw new Error('Kaynak ürün okunamadı (' + adapter.name + '): ' + ayrinti);
    }
  }
  // Kaynak marka mağazanın kendi adıysa ("Filamenthane eSUN PLA+"), sorgu ve eşleşmede
  // sahte marka bozulmasın diye başlıktan gerçek üretici markasını çıkar.
  magazaMarkasiniTemizle(srcProduct, adapter);
  await filamentGorselRengiZenginlestir(srcProduct, { zamanAsimiMs: 3500 });
  const sourceResult = {
    site: adapter.id,
    siteName: adapter.name,
    status: 'found',
    reason: '',
    product: srcProduct,
    matchBasis: 'kaynak',
    renkAyni: true,
    examined: [],
    queriesTried: [],
    requestsSpent: srcCtx.spend,
  };
  onProgress(adapter.id, sourceResult);

  const arananSorgu = opts.arananSorgu ? String(opts.arananSorgu).trim() : null;
  const kullaniciRenkBelirtmedi = !!arananSorgu && extractColors(arananSorgu).length === 0;
  const uretilenSorgular = buildQueries(srcProduct);
  const tumSorgular = kullaniciRenkBelirtmedi
    ? [...new Set([arananSorgu, ...sorguKademeleriUret(arananSorgu), ...uretilenSorgular]
        .map(q => String(q || '').trim())
        .filter(q => q.length >= 2))]
    : uretilenSorgular;
  const sorguSiniri = Number.isFinite(opts.maxQueries) && opts.maxQueries > 0
    ? Math.floor(opts.maxQueries)
    : tumSorgular.length;
  const queries = tumSorgular.slice(0, sorguSiniri);
  const kaynakMarket = opts.market ? normalizeMarket(opts.market) : adapterMarket(adapter);
  const siteFiltresi = Array.isArray(opts.siteler) && opts.siteler.length ? new Set(opts.siteler) : null;
  const hizliKume = new Set(HIZLI_SITELER);
  const others = taramaAdaptersByMarket(kaynakMarket)
    .filter(a => a.id !== adapter.id && (!siteFiltresi || siteFiltresi.has(a.id)))
    .sort((a, b) => (hizliKume.has(b.id) ? 1 : 0) - (hizliKume.has(a.id) ? 1 : 0));

  return karsilastirmaAkisiniTamamla({
    adapter,
    sourceUrl,
    srcProduct,
    sourceResult,
    queries,
    others,
    opts: { ...opts, renkEsnek: opts.renkEsnek ?? kullaniciRenkBelirtmedi },
    startedAt,
    onProgress,
    iptalMi,
    maxCandidates,
    siniflandir,
    signal,
  });
}

function genelKategoriBasligiFormatla(sorgu) {
  const KISALTMALAR = new Set([
    'pla', 'pla+', 'epla', 'xpla', 'hpla', 'petg', 'abs', 'tpu', 'asa',
    'pc', 'pa', 'pa6', 'pa12', 'hips', 'pva', 'pp', 'cf', 'gf', '3d', 'hs', 'hf',
  ]);
  const OZEL_AD = new Map([
    ['esun', 'eSun'], ['xpla', 'xPLA'], ['epla', 'ePLA'], ['hpla', 'hPLA'],
    ['polylite', 'PolyLite'], ['polyterra', 'PolyTerra'], ['polymax', 'PolyMax'],
    ['panchroma', 'Panchroma'], ['3dortgen', '3Dörtgen'],
  ]);
  return String(sorgu || '').trim().split(/\s+/).map((w) => {
    const k = w.toLowerCase();
    if (OZEL_AD.has(k)) return OZEL_AD.get(k);
    if (k.includes('-')) {
      return k.split('-').map(p => (OZEL_AD.get(p) || (KISALTMALAR.has(p) ? p.toUpperCase() : p.charAt(0).toUpperCase() + p.slice(1)))).join('-');
    }
    if (KISALTMALAR.has(k)) return k.toUpperCase();
    if (/^\d+(?:[.,]\d+)?(?:kg|g|gr|ml|l|mm)$/i.test(k)) return k;
    return k.charAt(0).toUpperCase() + k.slice(1);
  }).join(' ');
}

const IKINCI_EL_RE = /\b(pre[-\s]?owned|refurbished|renewed|open[-\s]?box|second[-\s]?hand|used\b|reconditionn[ée]|d['’]?occasion|occasion\b|b[-\s]?ware|clearance\s*return|damaged)\b|(中古|訳あり|アウトレット|整備済)/i;
const ORNEK_MINI_RE = /\b(sample|coil\b|swatch|mini\s*spool|trial\s*pack|numune|[ée]chantillon|echantillon|50\s*g\b|100\s*g\b|150\s*g\b|200\s*g\b|250\s*g\b|300\s*g\b)\b|(サンプル|お試し|50g|100g|200g|250g)/i;
const REFILL_RE = /\b(refill|spoolless|sans\s*bobine|rechargement)\b|(リフィル|スプールなし)/i;
const TOPLU_PAKET_RE = /\b(?:pack\s*(?:de\s*)?(?:[3-9]|1\d)\b|(?:[3-9]|1\d)\s*(?:x\s*1\s*kg|kg|spools?|rolls?|pack|bobines?)|mega\s*pack|bulk\s*pack|wholesale|100\s*kg|bundle\s*(?:of\s*)?(?:[3-9]|1\d))\b|(5kg|10kg|セット|批發|批发)/i;
const FILAMENT_NUMUNE_TABAN = Object.freeze({ TRY: 220, USD: 7.5, EUR: 7.5, JPY: 1000, RUB: 550, CNY: 35, TWD: 220 });
const YAZICI_MIN_TABAN = Object.freeze({ TRY: 4000, USD: 85, EUR: 85, JPY: 12000, RUB: 7000, CNY: 600, TWD: 3000 });

/**
 * Pazara duyarlı bölge-dışı etiket ve voltaj filtresi (US / EU / FR / JP / RU / IT / CN / TR).
 * Örnek: `[EU Only]` US'te elenir ama FR/EU'da kabul edilir; `[US Only]` FR/EU/JP/CN'de elenir;
 * `[Japan Only]` JP'de kabul edilir ama US/EU'da elenir.
 */
export function bolgeDisiEtiketMi(baslik, market = 'tr') {
  const s = String(baslik || '');
  if (!s) return false;
  const m = normalizeMarket(market);

  const disBolgeHarita = {
    us: 'australia|au|canada|ca|uk|europe|eu|japan|jp|china|cn',
    eu: 'us|usa|america|australia|au|canada|ca|uk|japan|jp|china|cn',
    fr: 'us|usa|america|australia|au|canada|ca|uk|japan|jp|china|cn',
    it: 'us|usa|america|australia|au|canada|ca|uk|japan|jp|china|cn',
    jp: 'us|usa|america|australia|au|canada|ca|uk|europe|eu|china|cn',
    ru: 'us|usa|america|australia|au|canada|ca|uk|europe|eu|japan|jp|china|cn',
    cn: 'us|usa|america|australia|au|canada|ca|uk|europe|eu|japan|jp',
    tr: 'us|usa|america|australia|au|canada|ca|uk|europe|eu|japan|jp|china|cn',
  };
  const dis = disBolgeHarita[m] || disBolgeHarita.tr;
  const onlyRe = new RegExp(
    `(?:\\[|\\()\\s*(?:${dis})(?:\\s+only)?\\s*(?:\\]|\\))|\\b(?:${dis})\\s+only\\b|\\b(?:for|ship(?:s|ping)?\\s+to)\\s+(?:${dis})\\b|(?:—|\\||/)\\s*(?:${dis})\\s*(?=/|$)`,
    'i',
  );
  if (onlyRe.test(s)) return true;

  // Voltaj uyumsuzluğu (yalnızca tek voltaj belirtilmişse; dual-voltage "100-240V" / "110V/220V" serbest)
  const dualVolt = /\b(?:100|110)\s*[-/~]\s*(?:220|230|240)\s*v\b/i.test(s);
  if (!dualVolt) {
    if (m === 'us' && /\b2[234]0\s*v\b/i.test(s) && !/\b1[012]0\s*v\b/i.test(s)) return true;
    if (m === 'jp' && /\b2[234]0\s*v\b/i.test(s) && !/\b1[01]0\s*v\b/i.test(s)) return true;
    if ((m === 'eu' || m === 'fr' || m === 'it' || m === 'ru' || m === 'cn') && /\b1[012]0\s*v\b/i.test(s) && !/\b2[234]0\s*v\b/i.test(s)) return true;
  }
  return false;
}

/**
 * Çok faktörlü global değer + alaka öncelik puanı (düşük skor = daha iyi teklif).
 *
 * Sıralama katmanları:
 *   1) Stok durumu (stokta olanlar daima önce)
 *   2) Ürün durumu (sıfır ürünler Pre-owned / Refurbished / Open-Box / 中古 önünde)
 *   3) Tam makara / standart gramaj (50g-250g sample/coil ve istenmeyen 5-10kg bulk cezalı)
 *   4) Renk uyumu (istenen renkle eşleşmeyen cezalı, eşleşen küçük bonuslu)
 *   5) Gerçek teslim birim değeri (filament/reçinede teslim $/kg · €/kg · ¥/kg; yazıcıda teslim toplam)
 *   6) Sorgu marka/seri tam kelime alakası (eşit fiyatta tam eşleşen ürün öne çıkar)
 */
const PAZAR_KABUL_PARALARI = {
  cn: new Set(['CNY', 'USD', 'TWD']),
};
const CNY_KURLAR = { CNY: 1, USD: 7.25, TWD: 0.225, EUR: 7.85, GBP: 9.2 };
const cnyEsdegeri = (tutar, para) => Number(tutar) * (CNY_KURLAR[String(para || 'CNY').toUpperCase()] || 1);

export function genelUrunOncelikSkoru(product, istenenRenk, sorgu = '', market = 'tr') {
  const baslik = `${product?.brand || ''} ${product?.title || ''}`.trim();
  const sorguStr = String(sorgu || '');
  const m = normalizeMarket(market);
  const para = String(product?.currency || PAZARLAR[m]?.currency || 'TRY').toUpperCase();
  const yaziciMi = yaziciSorgusuMu(sorguStr);

  const stokCeza = product?.inStock === false ? 1e9 : 0;

  // İkinci el / yenilenmiş ürünler kullanıcı açıkça istemedikçe sıfır ürünlerin gerisine düşer
  const ikinciElIstendi = IKINCI_EL_RE.test(sorguStr);
  const durumCeza = (!ikinciElIstendi && IKINCI_EL_RE.test(baslik)) ? 5e7 : 0;

  const birim = birimFiyat(product);
  const gram = birim?.gram ?? null;
  const ml = birim?.ml ?? null;
  const toplam = Number(product?.pricing?.toplam ?? product?.sellingPrice ?? Infinity);
  const tabanUrunFiyati = Number(product?.sellingPrice ?? toplam);

  let boyutCeza = 0;
  if (yaziciMi) {
    const minYazici = YAZICI_MIN_TABAN[para] || 85;
    if (Number.isFinite(tabanUrunFiyati) && tabanUrunFiyati < minYazici) boyutCeza += 2e7;
  } else {
    const ornekIstendi = ORNEK_MINI_RE.test(sorguStr);
    const topluIstendi = TOPLU_PAKET_RE.test(sorguStr);
    const refillIstendi = REFILL_RE.test(sorguStr);
    const minFil = FILAMENT_NUMUNE_TABAN[para] || 7.5;
    const kucukGram = (gram != null && gram < 400) || (ml != null && ml < 350);
    const numune = !ornekIstendi && (ORNEK_MINI_RE.test(baslik) || kucukGram || (Number.isFinite(tabanUrunFiyati) && tabanUrunFiyati < minFil));
    const toplu = !topluIstendi && ((gram != null && gram > 2500) || (ml != null && ml > 2500) || TOPLU_PAKET_RE.test(baslik));
    const refill = !refillIstendi && REFILL_RE.test(baslik);
    if (numune) boyutCeza += 8e6;
    else if (toplu) boyutCeza += 2e6;
    else if (refill) boyutCeza += 5e5;
  }

  let renkCeza = 0;
  if (istenenRenk && product?.color) {
    if (!sameColor(istenenRenk, product.color)) renkCeza = 1e6;
    else renkCeza = -5; // tam renk eşleşmesine hafif öncelik
  }

  // Değer metriği: filament/reçinede standart boyutta teslim birim fiyat ($/kg, €/kg, ¥/kg)
  // böylece $12/500g ($24/kg) makara, $14.99/1kg ($14.99/kg) makarayı geçemez.
  let degerFiyati = Number.isFinite(toplam) ? toplam : 1e5;
  if (!yaziciMi && boyutCeza === 0) {
    const birimDeger = birim?.tlKg || birim?.tlL || null;
    if (Number.isFinite(birimDeger) && birimDeger > 0) {
      degerFiyati = birimDeger;
    }
  }
  if (m === 'cn' && para !== 'CNY') {
    degerFiyati = cnyEsdegeri(degerFiyati, para);
  }

  // Sorgu marka/seri alaka ince ayarı (fiyatı bozmadan yakın tekliflerde doğru ürünü seçer)
  let alakaAyar = 0;
  if (sorguStr) {
    const qTok = temizBaslik(sorguStr).split(' ').filter(w => w.length >= 2);
    const bSet = new Set(temizBaslik(baslik).split(' ').filter(Boolean));
    if (qTok.length) {
      let eslesen = 0;
      for (const t of qTok) if (bSet.has(t)) eslesen++;
      const eksikOran = 1 - (eslesen / qTok.length);
      alakaAyar = eksikOran * Math.min(degerFiyati * 0.12, 50);
    }
  }

  return stokCeza + durumCeza + boyutCeza + renkCeza + degerFiyati + alakaAyar;
}

/**
 * Genel malzeme/kategori ve marka+malzeme aramalarını ("PETG", "PLA", "TPU",
 * "Black PETG", "PETG under $20", "PLA sous 20€", "PLA フィラメント 2500円以下")
 * tek bir ürün URL'sine kilitlemeden pazardaki tüm mağazalar üzerinden karşılaştırır.
 *
 * 1. Satır içi bütçeyi (`butceCikar`) ayırır ve pazardaki tüm eşleşen mağazaları
 *    yerel katalog indeksinden (FR+EU birleşik dahil) anında getirir.
 * 2. Çok faktörlü puanlamayla (stok + sıfır/ikinci el + 1kg birim değer + alaka)
 *    her mağaza için en değerli stoklu teklifi seçer; 50g numuneleri / ikinci elleri
 *    gerçek 1kg sıfır ürünlerin önüne geçirtmez.
 * 3. Katalogda bulunmayan açık bölge mağazalarını kısa zaman aşımıyla paralel tarar.
 */
export async function runBroadCategoryComparison(sorgu, opts = {}) {
  const startedAt = Date.now();
  const onProgress = opts.onProgress || (() => {});
  const signal = opts.signal || null;
  const iptalMi = () => !!(signal && signal.aborted);

  const butceBilgi = butceCikar(String(sorgu || ''));
  const maxFiyat = Number.isFinite(Number(opts.maxFiyat)) && Number(opts.maxFiyat) > 0
    ? Number(opts.maxFiyat)
    : butceBilgi.maxFiyat;
  const sorguTemiz = yazimDuzelt((butceBilgi.temizSorgu || String(sorgu || '')).trim());
  if (sorguTemiz.length < 2) {
    throw new Error('Arama sorgusu en az 2 karakter olmalı.');
  }

  const etkinMarket = opts.market ? normalizeMarket(opts.market) : 'tr';
  const etkinCurrency = PAZARLAR[etkinMarket]?.currency || 'TRY';
  const siteFiltresi = Array.isArray(opts.siteler) && opts.siteler.length ? new Set(opts.siteler) : null;
  const istenenRenk = dominantColor(sorguTemiz) || null;
  const genelBaslik = genelKategoriBasligiFormatla(sorguTemiz);
  const yaziciMi = yaziciSorgusuMu(sorguTemiz);
  const ikinciElIstendi = IKINCI_EL_RE.test(sorguTemiz);
  const ornekIstendi = ORNEK_MINI_RE.test(sorguTemiz);
  const minFilamentTaban = FILAMENT_NUMUNE_TABAN[etkinCurrency] || 7.5;
  const minYaziciTaban = YAZICI_MIN_TABAN[etkinCurrency] || 85;

  const numuneVeyaKusurluMu = (product, tamBaslik) => {
    const urunFiyat = Number(product?.sellingPrice ?? product?.pricing?.toplam ?? 0);
    const urunPara = String(product?.pricing?.currency || product?.currency || etkinCurrency).toUpperCase();
    const urunMinYazici = YAZICI_MIN_TABAN[urunPara] ?? minYaziciTaban;
    const urunMinFil = FILAMENT_NUMUNE_TABAN[urunPara] ?? minFilamentTaban;
    if (yaziciMi) {
      if (urunFiyat < urunMinYazici) return 'dusuk_fiyat';
      if (!ikinciElIstendi && IKINCI_EL_RE.test(tamBaslik)) return 'ikinci_el';
      return null;
    }
    if (!ikinciElIstendi && IKINCI_EL_RE.test(tamBaslik)) return 'ikinci_el';
    const gram = birimFiyat(product)?.gram ?? null;
    const ml = birimFiyat(product)?.ml ?? null;
    const kucuk = (gram != null && gram < 400) || (ml != null && ml < 350);
    if (!ornekIstendi && (kucuk || ORNEK_MINI_RE.test(tamBaslik) || urunFiyat < urunMinFil)) {
      return 'numune';
    }
    return null;
  };

  const sorguMarkasi = gercekMarkaBul(null, sorguTemiz) || null;
  const magazaBasinaLimit = sorguMarkasi ? 1 : 3;
  const urunMarkaAnahtari = (product, adapter) => {
    if (sorguMarkasi) return adapter.id;
    const ham = gercekMarkaBul(product?.brand, product?.title, adapter?.id, adapter?.name)
      || product?.brand
      || String(product?.title || '').trim().split(/[\s\-–—/]+/)[0]
      || 'genel';
    const slug = toLowerTr(String(ham))
      .replace(/[ıİ]/g, 'i').replace(/[şŞ]/g, 's').replace(/[ğĞ]/g, 'g')
      .replace(/[üÜ]/g, 'u').replace(/[öÖ]/g, 'o').replace(/[çÇ]/g, 'c')
      .replace(/[^a-z0-9]/g, '') || 'genel';
    return `${adapter.id}::${slug}`;
  };

  // 1) Katalog beslemelerinden pazardaki mağazaları anında topla
  const katalogKayitlar = opts.katalog === false
    ? []
    : katalogUrunleriAra(sorguTemiz, {
        market: etkinMarket,
        limit: 700,
        perSiteLimit: 20,
        ttlMs: opts.katalogTtlMs ?? (14 * 86400000),
        stokta: true,
        kelimeSiniri: true,
      });

  const magazaSecimleri = new Map();
  for (const kayit of katalogKayitlar) {
    const adapter = adapterById(kayit.siteId)
      || (etkinMarket === 'tr' ? { id: kayit.siteId, name: kayit.siteId, market: 'tr', currency: 'TRY' } : null);
    if (!adapter) continue;
    if (siteFiltresi && !siteFiltresi.has(adapter.id)) continue;
    if (kayit.fiyat == null || !(Number(kayit.fiyat) > 0)) continue;
    if (bolgeDisiEtiketMi(kayit.baslik, etkinMarket)) continue;

    const kabulParalari = PAZAR_KABUL_PARALARI[etkinMarket] || new Set([etkinCurrency]);
    const para = String(kayit.paraBirimi || etkinCurrency).toUpperCase();
    if (!kabulParalari.has(para)) continue;
    const adayMarka = String(kayit.marka || '').trim();
    const adayTamBaslik = (adayMarka && !String(kayit.baslik || '').toLowerCase().includes(adayMarka.toLowerCase()))
      ? `${adayMarka} ${kayit.baslik}`
      : kayit.baslik;
    if (!genelAdayUygunMu(sorguTemiz, adayTamBaslik)) continue;

    const product = katalogUrunuOlustur(kayit, adapter);
    const toplam = product.pricing?.toplam ?? product.sellingPrice;
    if (!(Number(toplam) > 0)) continue;
    const butceKiyas = etkinMarket === 'cn' ? cnyEsdegeri(toplam, para) : Number(toplam);
    if (maxFiyat != null && butceKiyas > maxFiyat) continue;

    const skor = genelUrunOncelikSkoru(product, istenenRenk, sorguTemiz, etkinMarket);
    const anahtar = urunMarkaAnahtari(product, adapter);
    const mevcut = magazaSecimleri.get(anahtar);
    if (!mevcut || skor < mevcut.skor) {
      magazaSecimleri.set(anahtar, {
        siteId: adapter.id,
        adapter,
        product,
        skor,
        kusur: numuneVeyaKusurluMu(product, adayTamBaslik),
      });
    }
  }

  // Mağaza başına en iyi `magazaBasinaLimit` farklı markayı tut; mağazada stoklu ürün varsa tükenmişleri ele.
  const magazaGruplari = new Map();
  for (const secim of magazaSecimleri.values()) {
    const sid = secim.siteId || secim.adapter.id;
    if (!magazaGruplari.has(sid)) magazaGruplari.set(sid, []);
    magazaGruplari.get(sid).push(secim);
  }
  let secimListesi = [];
  const katalogMagazalari = new Set();
  for (const [sid, grup] of magazaGruplari.entries()) {
    grup.sort((a, b) => a.skor - b.skor);
    const stoklular = grup.filter(s => s.product?.inStock !== false);
    const secilenler = (stoklular.length ? stoklular : grup.slice(0, 1)).slice(0, magazaBasinaLimit);
    if (stoklular.length) katalogMagazalari.add(sid);
    for (const s of secilenler) secimListesi.push([sid, s]);
  }

  // Mağazalar arası numune / ikinci el / kırık döviz fiyatı koruması:
  // yeterli tam boy sıfır teklif varsa 50g sample coil, [Pre-owned] veya <220 TL
  // hatalı filament kayıtları #1 en ucuz rozetini çalmasın (TR dahil tüm pazarlar).
  const temizSecimler = secimListesi.filter(([, s]) => !s.kusur);
  if (temizSecimler.length >= 2) {
    secimListesi = temizSecimler;
  }

  const siteResults = [];
  for (const [siteId, secim] of secimListesi) {
    const sonucSatiri = {
      site: siteId,
      siteName: secim.adapter.name,
      status: 'found',
      reason: '',
      matchBasis: 'kategori',
      renkAyni: !istenenRenk || !secim.product.color || sameColor(istenenRenk, secim.product.color),
      product: secim.product,
      examined: [secim.product.url],
      queriesTried: [sorguTemiz],
      requestsSpent: 0,
    };
    siteResults.push(sonucSatiri);
    onProgress(siteId, sonucSatiri);
  }

  // 2) Katalogda henüz stoklu ürünü çıkmayan açık bölge mağazalarını canlı ara
  const canliAtla = opts.canliAtla === true || iptalMi();
  if (!canliAtla) {
    const hizliKume = new Set(HIZLI_SITELER);
    const eksikAdapterler = taramaAdaptersByMarket(etkinMarket)
      .filter(a => (!siteFiltresi || siteFiltresi.has(a.id)) && !katalogMagazalari.has(a.id))
      .sort((a, b) => (hizliKume.has(b.id) ? 1 : 0) - (hizliKume.has(a.id) ? 1 : 0));

    const tazeOpts = opts.taze ? { fresh: true } : {};
    const zamanAsimiMs = Math.min(Number(opts.siteTimeoutMs) || 7000, 9000);

    const canliGorevler = eksikAdapterler.map((adapter) => {
      const ctx = { spend: 0 };
      const tekMagaza = (async () => {
        if (iptalMi()) return null;
        onProgress(adapter.id, { status: 'searching' });
        let adaylar = [];
        try {
          adaylar = await adapter.searchProducts(sorguTemiz, ctx, tazeOpts) || [];
        } catch {
          adaylar = [];
        }
        const adayBaslikKontrol = (c) => {
          if (!c?.title || !c?.url) return false;
          if (bolgeDisiEtiketMi(c.title, etkinMarket)) return false;
          if (genelAdayUygunMu(sorguTemiz, c.title)) return true;
          try {
            const yolMetni = decodeURIComponent(new URL(c.url).pathname).replace(/[-_/]+/g, ' ').trim();
            return !!yolMetni && genelAdayUygunMu(sorguTemiz, `${c.title} ${yolMetni}`);
          } catch {
            return false;
          }
        };
        const uygunlar = adaylar.filter(adayBaslikKontrol);
        if (!uygunlar.length) return null;

        const kabulParalari = PAZAR_KABUL_PARALARI[etkinMarket] || new Set([etkinCurrency]);
        const markaEnIyiler = new Map();
        for (const c of uygunlar) {
          const kartFiyat = Number(c.sellingPrice ?? c.price ?? 0);
          if (!(kartFiyat > 0)) continue;
          const para = String(c.currency || c.paraBirimi || adapterCurrency(adapter) || etkinCurrency).toUpperCase();
          if (!kabulParalari.has(para)) continue;
          const kartRenk = c.color
            || dominantColor(c.title)
            || (c.image ? gorselDosyaAdindanTonBul(c.image)?.renkAilesi : null)
            || null;
          const cozulmusMarka = gercekMarkaBul(c.brand, c.title, adapter.id, adapter.name) || c.brand || null;
          const p = {
            site: adapter.id,
            siteName: adapter.name,
            url: c.url,
            title: c.title,
            brand: cozulmusMarka,
            modelCode: c.modelCode || null,
            barcode: c.barcode || null,
            color: kartRenk,
            listPrice: c.listPrice || null,
            sellingPrice: kartFiyat,
            currency: para,
            inStock: c.inStock === undefined ? null : c.inStock,
            seller: c.seller || null,
            image: c.image || null,
            campaigns: Array.isArray(c.campaigns) ? c.campaigns : [],
            shipping: c.shipping || kargoCikar('', adapter.id),
          };
          fiyatlaHizli(p);
          const toplam = Number(p.pricing?.toplam ?? p.sellingPrice ?? 0);
          const butceKiyas = etkinMarket === 'cn' ? cnyEsdegeri(toplam, para) : toplam;
          if (maxFiyat != null && butceKiyas > maxFiyat) continue;
          const s = genelUrunOncelikSkoru(p, istenenRenk, sorguTemiz, etkinMarket);
          const anahtar = urunMarkaAnahtari(p, adapter);
          const mevcut = markaEnIyiler.get(anahtar);
          if (!mevcut || s < mevcut.skor) {
            markaEnIyiler.set(anahtar, { product: p, skor: s });
          }
        }

        const tumSecilen = [...markaEnIyiler.values()].sort((a, b) => a.skor - b.skor);
        const stokluSecilen = tumSecilen.filter(x => x.product.inStock !== false);
        let canliUrunler = (stokluSecilen.length ? stokluSecilen : tumSecilen.slice(0, 1))
          .slice(0, magazaBasinaLimit)
          .map(x => x.product);

        for (const u of canliUrunler) {
          if (istenenRenk && !u.color) {
            await filamentGorselRengiZenginlestir(u, { zamanAsimiMs: 2200 });
          }
        }

        // Arama kartında TRY fiyat yoksa (ör. İkas GraphQL / Woo fiyatsız kart / IdeaSoft),
        // renk + 1 kg önceliğiyle sıralı ilk 2 adayın ürün sayfasını oku.
        if (!canliUrunler.length && uygunlar.length && !iptalMi()) {
          const adaySirala = (c) => {
            const bas = String(c.title || '');
            let p = 0;
            if (c.inStock === false) p += 200;
            if (istenenRenk) {
              const r = dominantColor(bas) || (c.url ? dominantColor(String(c.url).replace(/[-_/]+/g, ' ')) : null);
              if (r && sameColor(istenenRenk, r)) p -= 50;
              else if (r) p += 50;
            }
            if (/\b(?:3\s*kg|5\s*kg|10\s*kg|2\s*kg|bundle|set)\b/i.test(bas)) p += 25;
            if (/(?:\b0[.,]?5\s*(?:kg|кг)|500\s*(?:g|г)|05[\s-]kg)/i.test(bas)) p += 15;
            if (/(?:\b1\s*(?:kg|кг)|1000\s*(?:g|г))/i.test(bas)) p -= 15;
            if (ORNEK_MINI_RE.test(bas)) p += 40;
            return p;
          };
          const siraliAdaylar = [...uygunlar].sort((a, b) => adaySirala(a) - adaySirala(b)).slice(0, 2);
          const sayfaOpts = istenenRenk ? { ...tazeOpts, kaynak: { color: istenenRenk } } : tazeOpts;
          let yedekUrun = null;
          for (const aday of siraliAdaylar) {
            if (iptalMi()) break;
            try {
              const p = await adapter.getProduct(aday.url, ctx, sayfaOpts);
              if (!p || !(Number(p.sellingPrice) > 0)) continue;
              if (bolgeDisiEtiketMi(p.title || '', etkinMarket)) continue;
              if (!adayBaslikKontrol(p)) continue;
              if (istenenRenk && !p.color) {
                await filamentGorselRengiZenginlestir(p, { zamanAsimiMs: 2200 });
              }
              p.site = adapter.id;
              p.siteName = adapter.name;
              p.shipping = p.shipping || kargoCikar('', adapter.id);
              fiyatlaHizli(p);
              const toplam = Number(p.pricing?.toplam ?? p.sellingPrice ?? 0);
              const sayfaPara = String(p.currency || adapterCurrency(adapter) || etkinCurrency).toUpperCase();
              const butceKiyas = etkinMarket === 'cn' ? cnyEsdegeri(toplam, sayfaPara) : toplam;
              if (maxFiyat != null && butceKiyas > maxFiyat) continue;
              const renkTamam = !istenenRenk || !p.color || sameColor(istenenRenk, p.color);
              const stokTamam = p.inStock !== false;
              if (renkTamam && stokTamam) {
                canliUrunler = [p];
                break;
              }
              if (!yedekUrun) yedekUrun = p;
            } catch {}
          }
          if (!canliUrunler.length && yedekUrun) canliUrunler = [yedekUrun];
        }

        if (siteResults.length >= 2) {
          canliUrunler = canliUrunler.filter(u => !numuneVeyaKusurluMu(u, u.title));
        }
        if (!canliUrunler.length) return null;

        const uretilenSatirlar = canliUrunler.map((u, idx) => {
          const r = {
            site: adapter.id,
            siteName: adapter.name,
            status: 'found',
            reason: '',
            matchBasis: 'kategori',
            renkAyni: !istenenRenk || !u.color || sameColor(istenenRenk, u.color),
            product: u,
            examined: [u.url],
            queriesTried: [sorguTemiz],
            requestsSpent: idx === 0 ? ctx.spend : 0,
          };
          onProgress(adapter.id, r);
          return r;
        });
        return uretilenSatirlar;
      })();

      return Promise.race([
        tekMagaza,
        new Promise(res => setTimeout(() => res(null), zamanAsimiMs)),
      ]).catch(() => null);
    });

    const canliSonuclar = await Promise.all(canliGorevler);
    const mevcutUrller = new Set(siteResults.map(s => s.product?.url).filter(Boolean));
    for (const grup of canliSonuclar) {
      if (!grup) continue;
      const satirlar = Array.isArray(grup) ? grup : [grup];
      for (const r of satirlar) {
        if (r && r.product?.url && !mevcutUrller.has(r.product.url)) {
          // Katalogda yalnızca tükenmiş ürün kalmışsa ve canlı aramada stoklu çıktıysa tükenmiş kaydı kaldır
          if (r.product.inStock !== false) {
            for (let i = siteResults.length - 1; i >= 0; i--) {
              if (siteResults[i].site === r.site && siteResults[i].product?.inStock === false) {
                siteResults.splice(i, 1);
              }
            }
          }
          mevcutUrller.add(r.product.url);
          siteResults.push(r);
        }
      }
    }
  }

  return sonucuTamamla({
    srcProduct: { title: genelBaslik },
    queries: [sorguTemiz],
    siteResults,
    opts,
    startedAt,
    onProgress,
    iptalMi,
    sorguMetni: sorguTemiz,
    genelBaslik,
    butce: maxFiyat,
  });
}

/**
 * 🎯 Global Akıllı Katalog Yedek Karşılaştırması (non-TR sıfır-sonuç koruması) — 2026-12-11
 *
 * US / EU / FR / JP pazarlarında tekil SKU araması sonuç üretemediğinde
 * BM25/IDF ağırlıklı `katalogAkilliArama()` ile bölgesel katalogdaki en alakalı
 * stoklu teklifleri mağaza bazlı tekilleştirip karşılaştırma sonucu döndürür.
 */
export async function runGlobalFallbackComparison(sorgu, opts = {}) {
  const startedAt = Date.now();
  const onProgress = opts.onProgress || (() => {});
  const signal = opts.signal || null;
  const iptalMi = () => !!(signal && signal.aborted);

  const butceBilgi = butceCikar(String(sorgu || ''));
  const maxFiyat = Number.isFinite(Number(opts.maxFiyat)) && Number(opts.maxFiyat) > 0
    ? Number(opts.maxFiyat)
    : butceBilgi.maxFiyat;
  const sorguTemiz = yazimDuzelt((butceBilgi.temizSorgu || String(sorgu || '')).trim());
  if (sorguTemiz.length < 2) {
    throw new Error('Arama sorgusu en az 2 karakter olmalı.');
  }

  const etkinMarket = normalizeMarket(opts.market || 'us');
  const etkinCurrency = PAZARLAR[etkinMarket]?.currency || 'USD';
  const istenenRenk = dominantColor(sorguTemiz) || null;
  const genelBaslik = genelKategoriBasligiFormatla(sorguTemiz);
  const yaziciMi = yaziciSorgusuMu(sorguTemiz);
  const ikinciElIstendi = IKINCI_EL_RE.test(sorguTemiz);

  const adaylar = katalogAkilliArama(sorguTemiz, {
    market: etkinMarket,
    limit: 120,
    ttlMs: opts.katalogTtlMs ?? (21 * 86400000),
    stokta: true,
  });

  const magazaSecimleri = new Map();
  for (const kayit of adaylar) {
    const adapter = adapterById(kayit.siteId);
    if (!adapter) continue;
    if (kayit.fiyat == null || !(Number(kayit.fiyat) > 0)) continue;
    if (bolgeDisiEtiketMi(kayit.baslik, etkinMarket)) continue;
    const kabulParalari = PAZAR_KABUL_PARALARI[etkinMarket] || new Set([etkinCurrency]);
    const para = String(kayit.paraBirimi || etkinCurrency).toUpperCase();
    if (!kabulParalari.has(para)) continue;

    const adayMarka = String(kayit.marka || '').trim();
    const adayTamBaslik = (adayMarka && !String(kayit.baslik || '').toLowerCase().includes(adayMarka.toLowerCase()))
      ? `${adayMarka} ${kayit.baslik}`
      : kayit.baslik;
    if (aksesuarAdayMi(sorguTemiz, adayTamBaslik)) continue;
    if (yaziciMi && Number(kayit.fiyat) < (YAZICI_MIN_TABAN[para] || 85)) continue;

    const product = katalogUrunuOlustur(kayit, adapter);
    const toplam = Number(product.pricing?.toplam ?? product.sellingPrice ?? 0);
    if (!(toplam > 0)) continue;
    const butceKiyas = etkinMarket === 'cn' ? cnyEsdegeri(toplam, para) : toplam;
    if (maxFiyat != null && butceKiyas > maxFiyat) continue;

    // Alaka skoru birincil, çok faktörlü değer skoru ikincil: yüksek alakalı gerçek ürün kazanır
    const degerSkor = genelUrunOncelikSkoru(product, istenenRenk, sorguTemiz, etkinMarket);
    const ikinciElCeza = (!ikinciElIstendi && IKINCI_EL_RE.test(adayTamBaslik)) ? 1 : 0;
    const mevcut = magazaSecimleri.get(adapter.id);
    const dahaIyi = !mevcut
      || (ikinciElCeza < mevcut.ikinciElCeza)
      || (ikinciElCeza === mevcut.ikinciElCeza && kayit.skor > mevcut.alakaSkoru + 0.12)
      || (ikinciElCeza === mevcut.ikinciElCeza && Math.abs(kayit.skor - mevcut.alakaSkoru) <= 0.12 && degerSkor < mevcut.degerSkor);
    if (dahaIyi) {
      magazaSecimleri.set(adapter.id, { adapter, product, alakaSkoru: kayit.skor, degerSkor, ikinciElCeza });
    }
  }

  let secimler = [...magazaSecimleri.entries()];
  const sifirlar = secimler.filter(([, s]) => s.ikinciElCeza === 0);
  if (sifirlar.length >= 2) secimler = sifirlar;

  // En yüksek alaka + değer dengesine göre ilk 24 mağazayı al
  secimler.sort((a, b) => (b[1].alakaSkoru - a[1].alakaSkoru) || (a[1].degerSkor - b[1].degerSkor));
  const siteResults = secimler.slice(0, 24).map(([siteId, secim]) => {
    const satir = {
      site: siteId,
      siteName: secim.adapter.name,
      status: 'found',
      reason: '',
      matchBasis: 'akilli_katalog',
      renkAyni: !istenenRenk || !secim.product.color || sameColor(istenenRenk, secim.product.color),
      product: secim.product,
      examined: [secim.product.url],
      queriesTried: [sorguTemiz],
      requestsSpent: 0,
    };
    onProgress(siteId, satir);
    return satir;
  });

  return sonucuTamamla({
    srcProduct: { title: genelBaslik },
    queries: [sorguTemiz],
    siteResults,
    opts,
    startedAt,
    onProgress,
    iptalMi,
    sorguMetni: sorguTemiz,
    genelBaslik,
    butce: maxFiyat,
  });
}

/**
 * Fiyat alarmı kontrolü için: kayıtlı ürün URL'lerini tazeler ve fiyatları döndürür.
 * Kurallar:
 *  - İstekler önbelleği bypas eder (fresh) — güncel fiyat için.
 *  - Hata olursa bir kez tekrar denenir; yine olmazsa o site "kontrol edilemedi" işaretlenir.
 *  - Asla tahmini fiyat üretilmez; hatalı sitelerde son bilinen fiyat tarihineyle korunur.
 * @param {Array<{site:string, url:string}>} items
 * @param {{fresh?: boolean}} opts
 */
export async function refreshPrices(items, opts = {}) {
  const fresh = opts.fresh !== false;
  const { adapterById } = await import('./sites/index.js');
  const out = [];
  await Promise.all(items.map(async (item) => {
    const adapter = adapterById(item.site);
    if (!adapter) return;
    const ctx = { spend: 0 };
    let product = null;
    let hata = null;
    // İlk deneme + bir kez tekrar
    for (let deneme = 0; deneme < 2 && !product; deneme++) {
      try {
        product = await adapter.getProduct(item.url, ctx, { fresh });
      } catch (e) {
        hata = String(e.message || e).slice(0, 200);
      }
    }
    if (!product) {
      out.push({ site: item.site, siteName: adapter.name, url: item.url, product: null, pricing: null, requestsSpent: ctx.spend, hata: hata || 'kontrol edilemedi' });
      return;
    }
    let pricing = null;
    try {
      await classifyAndPrice(product, adapter.name);
      pricing = product.pricing;
    } catch (e) {
      hata = 'fiyat hesaplanamadı: ' + String(e.message || e).slice(0, 120);
    }
    out.push({ site: item.site, siteName: adapter.name, url: item.url, product, pricing, requestsSpent: ctx.spend, hata });
  }));
  return out;
}

