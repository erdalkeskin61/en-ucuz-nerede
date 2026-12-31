/**
 * Adaptör Sağlık Nöbetçisi (Health Pulse) — 2026-10-29
 *
 * NE YAPAR: desteklenen tüm mağaza adaptörlerini hafif bir testle yoklar ve
 * sonucu SQLite `adapter_health` tablosuna yazar.
 *
 * Her adaptör için:
 *   a) Arama motoru yanıt veriyor mu?        → searchProducts()
 *   b) Ürün başlığı ve fiyatı (price > 0) okunabiliyor mu? → getProduct()
 *   c) Bot korumasına takılıyor mu?          → FetchError 403/429 + challenge metni
 *
 * ZAMANLAMA: her gece 04:00 (yerel saat). Ayrıca `POST /api/health/check` ile elle.
 *
 * DÜRÜSTLÜK KURALLARI:
 *  - "ok" YALNIZCA gerçekten ürün + fiyat okunduysa verilir.
 *  - Arama 200 dönüp 0 sonuç verdiyse bu "bozuk" demek değildir (mağaza o sorguda
 *    ürün satmıyor olabilir) → `bos_sonuc` (uyarı). İki farklı sorgu da boşsa yine
 *    `bos_sonuc`; HTML değişikliği şüphesi ayrı `format_suphesi` ile bildirilir.
 *  - Sorgu, ürünün kendi kategorisine uygun seçilir (3D mağazasına "kablo" atmak
 *    yanlış alarm üretirdi).
 *  - Bot koruması ayrı sınıflanır; "mağaza bozuk" diye yanlış raporlanmaz.
 *
 * YÜK: günde bir kez, adaptör başına ~2 istek, eşzamanlılık 4. Tek kullanıcı
 * karşılaştırmasından (60 site) daha hafiftir.
 */
import { adapters } from './sites/index.js';
import { GLOBAL_MAGAZA_TANIMLARI } from './sites/global.js';
import { saglikYoklamaBaglami } from './scraper.js';
import {
  addAdapterHealth, getAdapterHealthLatest, getAdapterHealthHistory,
  pruneAdapterHealth, getSettings,
} from './store.js';
import { telegramGonder } from './alarms.js';
import { dbBakimCalistir, onbellekBudamayiTetikle } from './dbBakim.js';
import { renksizFilamentleriZenginlestir } from './gorselRenkAnaliz.js';

/** Kontrol saati (yerel). */
export const KONTROL_SAATI = 4;

/** Eşzamanlı adaptör sayısı (mağazaları dövmemek için düşük). */
const ESZAMANLI = 4;
/** Adaptör başına toplam süre sınırı. */
const ADAPTOR_ZAMAN_ASIMI_MS = 45000;
/** Sağlık kayıtlarının saklama süresi (gün). */
const KAYIT_SAKLAMA_GUN = 30;
/** Tek tek Telegram uyarısı gönderilecek en fazla mağaza (spam olmasın). */
const TEK_UYARI_LIMIT = 5;

/**
 * Kategoriye uygun sağlık sorguları.
 * İlk sorgu 0 sonuç verirse ikincisi denenir.
 */
const SAGLIK_SORGULARI = {
  // 3D baskı / filament mağazaları
  _3d: ['pla filament', 'filament'],
  // 3D lamba / Bambu LED kit aksesuar mağazaları
  _led_3d: ['led', 'bambu'],
};

/** Hangi adaptör hangi sorgu grubunu kullanır. */
export function sorguGrubu(siteId) {
  // 2026-11-10: kimlik karşılaştırması önce kırpılır ve küçük harfe çevrilir.
  // Panelden elle yazılan/URL'den gelen değerlerde baştaki-sondaki boşluk
  // yüzünden mağaza yanlış gruba düşmesin.
  const t = String(siteId ?? '').trim().toLowerCase();
  if (t === '3dgamelab' || t === 'blockandbricks') return SAGLIK_SORGULARI._led_3d;
  if (t === 'switchscience_jp') return ['usb', 'pla'];
  const d3 = [
    'filamentsan', '3dmarketim', 'filamentdepom', 'robo90', 'domirobot', 'robitshop',
    'robotzade', 'kurumsalit', 'mintengo', 'rhino3dprinter', '3dultra', 'robotizmo',
    '3dcim', 'makerfabrika', 'pusula3d', 'print3d', 'ventatek', 'umr3d',
    'teknikfilament3d', 'sivasrobotik', 'robolinkmarket', 'robomer', 'robocombo',
    'tou3d', 'fixx3d', '3dprinterankara', 'filamentmarketim', 'filamenthane',
    'filamentvakti', 'artyteknoloji', 'ileri3d', 'mikron3d', '3dcopycenter',
    'antalya3dmarket', 'teknobilsem', '3dteknomarket', 'matersan', '3dortgen',
    'nmosphere', 'hepsivar', 'deneystore', 'bisiparisver', 'trendruum', 'robotistan',
    'direnc', 'motorobit', 'samm',
    // 2026-11-09: Porima 3D listede yoktu → gece kontrolünde 'kablo' aranıyordu,
    // 3D ürünü bulunamayınca mağaza haksız yere "fiyat_yok" görünüyordu.
    'porima3d',
    // 2026-11-10: URHANSHOP da saf 3D/filament mağazası (Shopify). Genel grupta
    // 'kablo' arandığı için ürün bulunamıyor, sağlık kaydı yanlışlıkla kırmızıya
    // düşüyordu.
    'urhanshop',
    // 2026-11-13: Yeni eklenen 3D / filament mağazaları
    'kirpilab', '3dteknobiz', 'makerpazar', 'efilament', 'zzrobot3d', 'sermenkreatif', 'metatechtr', 'rfturkiye',
    // 2026-11-29: Yeni eklenen Türkiye mağazaları
    'turbexa3d', 'robomil', '3dream', 'flexis3d', 'hobimekatronik', 'filetto3d', '3eksen', 'bilgitoptan', 'egcteknoloji', 'polimer3d', 'bizimhangar',
    // 2026-12-08: Kullanıcı isteğiyle eklenen mağazalar
    '3dhocasi', 'filamenteria', 'bigbang3d', 'robottr', 'proff3d', 'egiteklab', 'craft3donline',
    // 2026-12-20: Kullanıcı tarafından eklenen 8 yeni TR 3D / Filament mağazası
    'elas3d', 'seninfabrikan', 'robotsepeti', '3dprintermarketi', 'microzey', 'primac', 'fibromast', 'atlas3boyut',
    // 2026-12-21: Kullanıcı tarafından eklenen 11 yeni TR 3D / Filament mağazası
    '3dgrande', '3ddepom', 'alp3dprinter', '3d3teknoloji', '3boyutshop', 'pozitronlabs', 'smyrna3d', 'myledteknoloji', 'toner', 'makerslab3d', '3dmanya',
    // 2026-12-31: Kullanıcı tarafından eklenen 5 yeni TR 3D / Filament mağazası
    'elektronikport', 'filatekmarket', '3dmalzemem', 'pastfilament', 'filamenttr',
    // 2026-12-31 (2. grup): Kullanıcı tarafından eklenen 9 yeni TR mağaza
    'f1depo', 'kartalotomasyon', 'aykon', 'hepsiyazici', '3donno', 'filameta3d', '3dprin', 'jumbum', 'komponentci',
    // 2026-12-31 (3. grup): Kullanıcı tarafından eklenen 6 yeni TR mağaza
    '3dmakers', 'birfigurum', 'tulparmekanik', 'teknodiyar', 'robiduck', 'hobitronik',
    // 2026-11-23: Global (US / FR / EU / JP) 3D yazıcı & filament mağazaları
    ...GLOBAL_MAGAZA_TANIMLARI.map(m => m.id),
    'creality_us', 'creality_fr', 'creality_eu', 'creality_jp',
    'prusa_us', 'prusa_fr', 'prusa_ja', '3djake_fr', '3djake_de', 'matterhackers',
    // 2026-12: Küresel bölgesel & IT/CN/RU/UK/US/FR/JP mağazalar (Türkçe 'kablo' araması 404/boş dönüyordu)
    '3djake_it', 'i3d_it', '3ditalyshop_it', '3dstoremonza_it',
    '3dprima_uk', '3dprintersonlinestore_us',
    'sunlu_cn', 'esunchina_cn', 'bambulab_cn',
    'creality_ru', 'kremen_ru', 'esun_ru', 'bestfilament_ru', 'greenplastik_ru', 'filamentarno_ru',
    'target_us', 'walmart_us', 'bestbuy_us', 'adafruit', 'ebay_us',
    'ldlc', 'boulanger', 'ebay_fr', 'bigshopper_fr',
    'amazon_it', 'idealo_it', 'bigshopper_it', 'ebay_it',
    'rakuten_jp', 'yodobashi',
    'alibaba1688_cn', 'taobao_cn', 'jd_cn', 'tmall_cn',
    'aliexpress_ru', 'ozon_ru', 'wildberries_ru', 'yandex_market_ru', 'cartridge_ru',
  ];
  if (d3.includes(t)) return SAGLIK_SORGULARI._3d;
  if (t === 'amazon_us' || t === 'amazon_fr' || t === 'amazon_jp') {
    return ['usb cable', 'pla filament'];
  }
  // Pazaryerleri ve elektronik: genel bir ürün
  return ['kablo', 'kulaklık'];
}

/** Süre sınırlı söz. */
function sureli(promise, ms, etiket) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(etiket + ' zaman aşımı')), ms);
    promise.then(
      (v) => { clearTimeout(t); resolve(v); },
      (e) => { clearTimeout(t); reject(e); },
    );
  });
}

/**
 * Hatanın türünü sınıflar.
 * @returns {{durum:string, hata:string, botMu:boolean}}
 */
export function hataSinifla(e) {
  const mesaj = String(e?.message || e || '').slice(0, 400);
  const durumKodu = Number(e?.status) || null;

  // Bot koruması: 403/429, Cloudflare/PerimeterX metinleri, challenge ifadeleri
  const botMetni = /bot|cloudflare|challenge|korumal|erişim engellendi|access denied|captcha|403|429|just a moment|attention required|security check|are you a robot|verify you are human/i;
  if (durumKodu === 403 || durumKodu === 429 || botMetni.test(mesaj)) {
    return { durum: 'bot_korumasi', hata: mesaj || 'Bot koruması', botMu: true };
  }
  return { durum: 'hata', hata: mesaj || 'Bilinmeyen hata', botMu: false };
}

/**
 * TEK adaptörü yoklar.
 *
 * @param {object} adapter
 * @returns {Promise<{
 *   site:string, siteName:string, durum:'ok'|'bos_sonuc'|'fiyat_yok'|'bot_korumasi'|'hata',
 *   aramaMs:number|null, urunMs:number|null, adet:number|null,
 *   ornekBaslik:string|null, ornekFiyat:number|null, aramaUrl:string|null,
 *   hata:string|null, sorgu:string|null, kontrolTs:string
 * }>}
 */
export async function adaptorKontrol(adapter) {
  const baslangic = Date.now();
  const ts = new Date().toISOString();
  const taban = {
    site: adapter.id,
    siteName: adapter.name,
    durum: 'hata',
    aramaMs: null,
    urunMs: null,
    adet: null,
    ornekBaslik: null,
    ornekFiyat: null,
    aramaUrl: null,
    hata: null,
    sorgu: null,
    kontrolTs: ts,
  };

  const sorgular = sorguGrubu(adapter.id);

  // ---- a) Arama motoru ----
  let adaylar = [];
  let kullanilanSorgu = null;
  let aramaHatasi = null;
  const aramaBas = Date.now();

  for (const sorgu of sorgular) {
    try {
      const r = await sureli(
        saglikYoklamaBaglami(() => adapter.searchProducts(sorgu, { spend: 0 })).then(x => x || []),
        ADAPTOR_ZAMAN_ASIMI_MS,
        'arama',
      );
      if (r.length) {
        adaylar = r;
        kullanilanSorgu = sorgu;
        break;
      }
      // 0 sonuç: sonraki sorguyu dene
      kullanilanSorgu = kullanilanSorgu || sorgu;
    } catch (e) {
      aramaHatasi = e;
      // Bot korumasıysa diğer sorguyu denemenin anlamı yok
      const s = hataSinifla(e);
      if (s.durum === 'bot_korumasi') break;
    }
  }

  taban.aramaMs = Date.now() - aramaBas;
  taban.sorgu = kullanilanSorgu;

  if (aramaHatasi && !adaylar.length) {
    const s = hataSinifla(aramaHatasi);
    return { ...taban, durum: s.durum, hata: 'Arama: ' + s.hata, urunMs: null };
  }

  if (!adaylar.length) {
    // Arama çalışıyor ama sonuç yok → mağaza bozuk DEĞİL (uyarı)
    return {
      ...taban,
      durum: 'bos_sonuc',
      adet: 0,
      hata: `Arama yanıt verdi ama 0 sonuç ("${kullanilanSorgu}")`,
    };
  }

  taban.adet = adaylar.length;

  // ---- b) Ürün sayfası: başlık + fiyat ----
  // İlk 3 aday denenir (ilk ürün tükenmiş/eksik olabilir).
  const denenecek = adaylar.filter(a => a && a.url).slice(0, 3);
  if (!denenecek.length) {
    return { ...taban, durum: 'fiyat_yok', hata: 'Arama sonuçlarında ürün URL\'si yok (HTML yapısı değişmiş olabilir)' };
  }

  let sonHata = null;
  for (const aday of denenecek) {
    const urunBas = Date.now();
    try {
      const p = await sureli(
        saglikYoklamaBaglami(() => adapter.getProduct(aday.url, { spend: 0 }, { fresh: true })),
        ADAPTOR_ZAMAN_ASIMI_MS,
        'ürün',
      );
      const urunMs = Date.now() - urunBas;

      const baslik = String(p?.title || '').trim();
      const fiyat = Number(p?.pricing?.toplam ?? p?.sellingPrice);

      // Format bozulması: başlık yok ya da fiyat yok/0
      if (!baslik) {
        sonHata = 'Ürün başlığı okunamadı (HTML yapısı değişmiş olabilir)';
        continue;
      }
      if (!Number.isFinite(fiyat) || fiyat <= 0) {
        sonHata = (p?.stockNote && /vitrin|katalog/i.test(p.stockNote))
          ? `Online fiyat yok (${p.stockNote})`
          : `Fiyat okunamadı (bulunan: ${p?.sellingPrice ?? 'yok'}) — fiyat > 0 olmalı`;
        continue;
      }

      // Sayfa fiyat yerine hata sayfası döndüyse format bozuk
      if (/^(404|sayfa bulunamadı|not found|page not found)/i.test(baslik) || baslik.length < 3) {
        sonHata = 'Ürün sayfası "bulunamadı" içeriği döndürdü';
        continue;
      }

      return {
        ...taban,
        durum: 'ok',
        urunMs,
        ornekBaslik: baslik.slice(0, 200),
        ornekFiyat: Math.round(fiyat * 100) / 100,
        aramaUrl: aday.url,
        hata: null,
      };
    } catch (e) {
      const s = hataSinifla(e);
      if (s.durum === 'bot_korumasi') {
        return {
          ...taban,
          durum: 'bot_korumasi',
          urunMs: Date.now() - urunBas,
          aramaUrl: aday.url,
          hata: 'Ürün sayfası: ' + s.hata,
        };
      }
      sonHata = s.hata;
    }
  }

  return {
    ...taban,
    durum: 'fiyat_yok',
    urunMs: null,
    aramaUrl: denenecek[0]?.url || null,
    hata: sonHata || 'Ürün sayfasından başlık/fiyat alınamadı',
  };
}

/* ------------------------------ çalıştırma ------------------------------ */

let calisiyor = false;
let sonCalisma = null;
let sonSonuc = null;
let aktifIlerleme = null;

/** Telegram mesajı için HTML kaçışı (parse_mode=HTML). */
function tgKac(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

const DURUM_ETIKET = {
  ok: 'aktif',
  bos_sonuc: 'sonuç yok',
  fiyat_yok: 'fiyat okunamadı',
  bot_korumasi: 'bot koruması',
  hata: 'hata',
};

/**
 * Tek mağaza uyarı metni (2026-10-29).
 * Biçim kullanıcı isteğiyle sabittir: "⚠️ [Mağaza Adı] adaptörü hata verdi!
 * Hata: [Sebep]. Lütfen HTML yapısını kontrol edin."
 *
 * @param {{siteName:string, durum:string, hata?:string|null}} b
 * @returns {{konu:string, icerik:string}}
 */
export function tekUyariMetni(b) {
  const ad = b?.siteName || b?.site || 'Bilinmeyen mağaza';
  const sebep = b?.hata || DURUM_ETIKET[b?.durum] || b?.durum || 'bilinmeyen hata';
  return {
    // Mağaza adı da kaçışlanır: Telegram parse_mode=HTML olduğu için "<" içeren
    // bir ad mesajı bozardı (2026-10-29 testiyle yakalandı).
    konu: `⚠️ ${tgKac(ad)} adaptörü hata verdi!`,
    icerik: `Hata: ${tgKac(sebep)}\nLütfen HTML yapısını kontrol edin.`,
  };
}

/**
 * Tüm testler bittiğinde gönderilen tek özet rapor.
 * "59/61 mağaza aktif, 2 mağaza inceleme bekliyor" biçimi.
 *
 * @param {{sonuclar:Array, bekleyen:Array, sonucsuz:number, aktif:number}} r
 * @returns {{konu:string, icerik:string}}
 */
export function ozetMetni(r) {
  const sonuclar = r?.sonuclar || [];
  const bekleyen = r?.bekleyen || [];
  const sonucsuz = Number(r?.sonucsuz || 0);
  const aktif = Number(r?.aktif || 0);

  const satirlar = [`${sonuclar.length} mağaza yoklandı.`];
  let ana = `${aktif}/${sonuclar.length} mağaza aktif`;
  ana += bekleyen.length
    ? `, ${bekleyen.length} mağaza inceleme bekliyor.`
    : ', inceleme bekleyen mağaza yok.';
  satirlar.push(ana);

  if (sonucsuz) {
    satirlar.push(`${sonucsuz} mağaza o sorguda sonuç döndürmedi (bozuk olmayabilir).`);
  }
  if (bekleyen.length) {
    satirlar.push('');
    satirlar.push(...bekleyen.slice(0, 12).map(b =>
      `• ${tgKac(b.siteName)}: ${tgKac(DURUM_ETIKET[b.durum] || b.durum)}`));
    if (bekleyen.length > 12) satirlar.push(`… +${bekleyen.length - 12} mağaza`);
  }

  return { konu: '🩺 Adaptör sağlık raporu', icerik: satirlar.join('\n') };
}

/** Telegram gönderilebilir mi? (token + chatId tanımlı mı) */
function telegramHazirMi() {
  const s = getSettings();
  return !!(s.telegram?.enabled && s.telegram?.botToken && s.telegram?.chatId);
}

/**
 * Tüm adaptörleri (ya da verilen alt kümeyi) yoklar.
 *
 * @param {{siteIds?:string[], bildir?:boolean, kaydet?:boolean, onProgress?:Function}} opts
 * @returns {Promise<{
 *   ts:string, toplam:number, aktif:number, sorunlu:number, sonucsuz:number,
 *   sureMs:number, sonuclar:Array<object>, ozet:object, bildirim:object|null,
 *   bekleyen:Array<{site:string, siteName:string, durum:string, hata:string|null}>
 * }>}
 */
export async function saglikKontrolu(opts = {}) {
  if (calisiyor) {
    throw new Error('Sağlık kontrolü zaten çalışıyor');
  }
  calisiyor = true;
  const basladi = Date.now();
  const onProgress = typeof opts.onProgress === 'function' ? opts.onProgress : () => {};
  const kaydet = opts.kaydet !== false;
  const bildir = opts.bildir === true;

  const liste = Array.isArray(opts.siteIds) && opts.siteIds.length
    ? adapters.filter(a => opts.siteIds.includes(a.id))
    : adapters;

  const sonuclar = [];
  let imlec = 0;
  let biten = 0;
  aktifIlerleme = { toplam: liste.length, biten: 0, aktif: 0, sorunlu: 0, bos: 0, sonSite: null, basladiTs: new Date(basladi).toISOString() };

  try {
    onProgress({ faz: 'baslangic', toplam: liste.length, not: 'Adaptörler yoklanıyor…' });

    // 🛡️ Katalog + SQLite bütünlük nöbeti (2026-11-11). Hızlı ve yerel;
    // adaptör taramasından önce çalışır ki bozuk katalog gece raporunda görünsün.
    const katalog = await katalogNobetiCalistir({
      bildir: opts.bildir === true && opts.katalogBildir !== false,
      db: opts.db,
    });
    if (katalog) {
      onProgress({
        faz: 'katalog',
        toplam: liste.length,
        not: katalog.ok
          ? `Katalog tamam (${katalog.aktif} aktif, NULL URL 0)`
          : `Katalog HATASI: ${(katalog.hatalar || []).length} sorun`,
      });
    }

    const isci = async () => {
      while (true) {
        const i = imlec++;
        if (i >= liste.length) return;
        const adapter = liste[i];
        let sonuc;
        try {
          sonuc = await adaptorKontrol(adapter);
        } catch (e) {
          sonuc = {
            site: adapter.id,
            siteName: adapter.name,
            durum: 'hata',
            aramaMs: null, urunMs: null, adet: null,
            ornekBaslik: null, ornekFiyat: null, aramaUrl: null,
            hata: String(e.message || e).slice(0, 300),
            sorgu: null,
            kontrolTs: new Date().toISOString(),
          };
        }
        sonuclar.push(sonuc);
        if (kaydet) addAdapterHealth(sonuc);
        biten++;
        if (aktifIlerleme) {
          aktifIlerleme.biten = biten;
          aktifIlerleme.sonSite = adapter.name;
          if (sonuc.durum === 'ok') aktifIlerleme.aktif++;
          else if (sonuc.durum === 'bos_sonuc') aktifIlerleme.bos++;
          else aktifIlerleme.sorunlu++;
        }
        onProgress({
          faz: 'kontrol', biten, toplam: liste.length,
          site: adapter.id, durum: sonuc.durum, not: `${adapter.name}: ${DURUM_ETIKET[sonuc.durum] || sonuc.durum}`,
        });
      }
    };

    await Promise.all(Array.from({ length: Math.min(ESZAMANLI, liste.length) }, () => isci()));

    // Eski kayıtları temizle (günde bir kez yeterli; ucuz sorgu)
    if (kaydet) {
      try { pruneAdapterHealth(KAYIT_SAKLAMA_GUN); } catch { /* yoksay */ }
    }

    // --- Özet ---
    const aktif = sonuclar.filter(s => s.durum === 'ok').length;
    const sonucsuz = sonuclar.filter(s => s.durum === 'bos_sonuc').length;
    const bekleyen = sonuclar
      .filter(s => s.durum !== 'ok' && s.durum !== 'bos_sonuc')
      .map(s => ({
        site: s.site,
        siteName: s.siteName,
        durum: s.durum,
        hata: s.hata,
        ornekBaslik: s.ornekBaslik,
      }));

    const ozet = {
      toplam: sonuclar.length,
      aktif,
      sonucsuz,
      sorunlu: bekleyen.length,
      botKorumasi: sonuclar.filter(s => s.durum === 'bot_korumasi').length,
      fiyatYok: sonuclar.filter(s => s.durum === 'fiyat_yok').length,
      hata: sonuclar.filter(s => s.durum === 'hata').length,
      ortalamaAramaMs: Math.round(
        sonuclar.filter(s => Number.isFinite(s.aramaMs)).reduce((t, s) => t + s.aramaMs, 0)
        / Math.max(1, sonuclar.filter(s => Number.isFinite(s.aramaMs)).length),
      ),
    };

    // --- Telegram bildirimleri ---
    let bildirim = null;
    if (bildir && telegramHazirMi()) {
      bildirim = { tekUyari: 0, ozetGitti: false, hatalar: [] };

      // 1) Sorunlu mağazalar için tek tek uyarı (en fazla TEK_UYARI_LIMIT)
      for (const b of bekleyen.slice(0, TEK_UYARI_LIMIT)) {
        const { konu, icerik } = tekUyariMetni(b);
        try {
          await telegramGonder(konu, icerik);
          bildirim.tekUyari++;
        } catch (e) {
          bildirim.hatalar.push(String(e.message || e).slice(0, 100));
        }
      }

      // 2) Tek özet rapor
      try {
        const { konu, icerik } = ozetMetni({ sonuclar, bekleyen, sonucsuz, aktif });
        await telegramGonder(konu, icerik);
        bildirim.ozetGitti = true;
      } catch (e) {
        bildirim.hatalar.push(String(e.message || e).slice(0, 100));
      }
      if (bildirim.hatalar.length) {
        console.warn('[health] Telegram bildirim hatası:', bildirim.hatalar[0]);
      } else {
        console.log(`[health] Telegram: ${bildirim.tekUyari} tek uyarı + özet rapor gönderildi`);
      }
    }

    sonCalisma = new Date().toISOString();
    sonSonuc = { ts: sonCalisma, ozet, sonuclar, katalog, sureMs: Date.now() - basladi };

    return {
      ts: sonCalisma,
      ...ozet,
      sureMs: Date.now() - basladi,
      sonuclar,
      ozet,
      bekleyen,
      bildirim,
      katalog,
    };
  } finally {
    calisiyor = false;
    aktifIlerleme = null;
  }
}

/* --------------------------- zamanlayıcı --------------------------- */

/**
 * 🛡️ Katalog bütünlük nöbeti (2026-11-11).
 *
 * Gece 04:00 sağlık kontrolünün parçasıdır. `katalogDogrula()` ile
 * SQLite integrity_check, sıfır-NULL URL, gerekçeli pasif ve kategori
 * kotası denetlenir. Hata varsa konsola yazılır ve (bildirim açıksa)
 * yöneticiye acil Telegram uyarısı gider. Nöbetçiyi asla durdurmaz.
 *
 * @param {{bildir?: boolean, db?: object}} [opts]
 * @returns {Promise<object|null>} doğrulama raporu (hata olursa null)
 */
export async function katalogNobetiCalistir(opts = {}) {
  let dogrula = null;
  try {
    const radar = await import('./otonomRadar.js');
    dogrula = radar.katalogDogrula;
  } catch (e) {
    console.warn('[HealthPulse] katalogDogrula yüklenemedi:', String(e?.message || e).slice(0, 160));
    return null;
  }
  if (typeof dogrula !== 'function') return null;

  let sonuc = null;
  try {
    sonuc = dogrula(opts.db ? { db: opts.db } : {});
  } catch (e) {
    sonuc = { ok: false, hatalar: [`katalogDogrula çalıştırılamadı: ${String(e?.message || e).slice(0, 160)}`] };
  }

  if (sonuc?.ok) {
    console.log(`[HealthPulse] katalog tamam: ${sonuc.aktif} aktif / ${sonuc.pasif} pasif `
      + `(filament ${sonuc.dagilim?.filament || 0}, yazıcı ${sonuc.dagilim?.yazici || 0}, `
      + `genel ${sonuc.dagilim?.genel || 0}) · NULL URL yok · integrity ok`);
    return sonuc;
  }

  console.error('[HealthPulse] Katalog bütünlük hatası:', sonuc?.hatalar || ['bilinmeyen hata']);

  if (opts.bildir !== false && telegramHazirMi()) {
    try {
      const liste = (sonuc?.hatalar || []).slice(0, 8)
        .map(h => '• ' + String(h).replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c])))
        .join('\n');
      await telegramGonder(
        '⚠️ Katalog Bütünlük Uyarısı',
        `⚠️ <b>Katalog Bütünlük Uyarısı:</b>\n${liste}\n\n`
        + `<i>Aktif: ${sonuc?.aktif ?? '?'} · Pasif: ${sonuc?.pasif ?? '?'} · `
        + `NULL URL: ${sonuc?.bosUrlSayisi ?? '?'}</i>\n`
        + '<i>Radar kataloğu kontrol edilmeli (Ayarlar → Radar).</i>',
      );
    } catch (e) {
      console.warn('[HealthPulse] katalog uyarısı gönderilemedi:', String(e?.message || e).slice(0, 120));
    }
  }
  return sonuc;
}

let zamanlayici = null;
let onbellekZamanlayici = null;
let onbellekIlkZamanlayici = null;
let sonCalistirilanGun = null;

/** Saat 04:00'e (yerel) kalan milisaniye. */
function sonrakiKontrolMs() {
  const simdi = new Date();
  const hedef = new Date(simdi);
  hedef.setHours(KONTROL_SAATI, 0, 0, 0);
  if (hedef.getTime() <= simdi.getTime()) hedef.setDate(hedef.getDate() + 1);
  return hedef.getTime() - simdi.getTime();
}

/**
 * 🧹 Gece bakımı (2026-11-01): WAL checkpoint + optimize + eski kayıt/önbellek
 * temizliği. Sağlık kontrolünden SONRA çalışır; sağlık akışını etkilemez.
 * Hata olsa bile nöbetçi durmaz.
 */
export async function geceBakiminiCalistir(opts = {}) {
  try {
    const r = await dbBakimCalistir(opts);
    console.log(`[bakim] tamamlandı: WAL ${r.db.once.walMb}→${r.db.sonra.walMb} MB, `
      + `${r.temizlenenOnbellekDosyaSayisi} önbellek dosyası silindi `
      + `(${r.kazanilanDiskMb} MB), ${r.silinenSnapshotSayisi} snapshot, `
      + `${r.sureMs} ms${r.hatalar.length ? ` · ${r.hatalar.length} uyarı` : ''}`);
    if (r.hatalar.length) console.warn('[bakim] uyarılar:', r.hatalar.join(' | ').slice(0, 300));
    // Başlığında renk yazmayan stoklu filament makaralarının görsel renk önbelleğini zenginleştir
    try {
      let toplamCozulen = 0;
      for (const m of ['tr', 'us', 'eu', 'jp', 'it']) {
        const zr = await renksizFilamentleriZenginlestir({ market: m, limit: 45, eszamanli: 4 });
        toplamCozulen += zr.cozulen || 0;
      }
      if (toplamCozulen > 0) console.log(`[bakim] görsel makara renk analizi: ${toplamCozulen} renksiz filament çözüldü`);
    } catch (ze) {
      console.warn('[bakim] görsel renk zenginleştirme uyarısı:', String(ze?.message || ze).slice(0, 140));
    }
    return r;
  } catch (e) {
    console.warn('[bakim] gece bakımı başarısız:', String(e.message || e).slice(0, 180));
    return null;
  }
}

/**
 * Gece nöbetçisini başlatır (her gece 04:00).
 * Uygulama yeniden başlarsa zamanlayıcı yeniden kurulur; aynı gün 04:00'i
 * kaçırmışsak (ör. sunucu kapalıydı) açılışta bir kez telafi eder.
 */
export function saglikNobetcisiBaslat(opts = {}) {
  durdurHealthPulse();
  const bildir = opts.bildir !== false;

  // Açılış telafisi: bugün 04:00 geçtiyse ve bugün hiç çalışmadıysa çalıştır.
  const simdi = new Date();
  const bugun = simdi.toISOString().slice(0, 10);
  const bugunNobetGecti = simdi.getHours() >= KONTROL_SAATI;
  if (bugunNobetGecti && sonCalistirilanGun !== bugun) {
    const son = getAdapterHealthLatest();
    // Son kayıt 20 saatten eskiyse (ya da hiç yoksa) telafi et
    const enYeni = son.reduce((acc, s) => {
      const t = Date.parse(s.kontrolTs || '');
      return Number.isFinite(t) && t > acc ? t : acc;
    }, 0);
    const yasSaat = enYeni ? (Date.now() - enYeni) / 3600000 : Infinity;
    if (yasSaat > 20) {
      sonCalistirilanGun = bugun;
      const gecikme = 3 * 60 * 1000; // açılış yükünü bekle
      setTimeout(() => {
        saglikKontrolu({ bildir })
          .then(r => {
            console.log(`[health] telafi kontrolü tamamlandı: ${r.aktif}/${r.toplam} aktif, `
              + `${r.bekleyen.length} inceleme bekliyor (${Math.round(r.sureMs / 1000)} sn)`
              + (r.katalog ? ` · katalog ${r.katalog.ok ? 'tamam' : `HATA (${(r.katalog.hatalar || []).length})`}` : '')
              + (r.bildirim ? ` · Telegram: ${r.bildirim.tekUyari} tek uyarı, özet ${r.bildirim.ozetGitti ? 'gitti' : 'gitmedi'}` : ''));
          })
          .catch(e => {
            console.warn('[health] telafi kontrolü başarısız:', String(e.message || e).slice(0, 120));
          })
          .finally(() => { geceBakiminiCalistir().catch(() => {}); });
      }, gecikme).unref();
      console.log(`[health] açılış telafisi: bugünün ${KONTROL_SAATI}:00 kontrolü yapılmamış, ${gecikme / 60000} dk sonra çalışacak`);
    }
  }

  const kur = () => {
    const ms = sonrakiKontrolMs();
    zamanlayici = setTimeout(async () => {
      try {
        const gun = new Date().toISOString().slice(0, 10);
        if (sonCalistirilanGun !== gun) {
          sonCalistirilanGun = gun;
          console.log('[health] gece kontrolü başladı (' + gun + ')');
          const r = await saglikKontrolu({ bildir });
          console.log(`[health] tamamlandı: ${r.aktif}/${r.toplam} aktif, ${r.bekleyen.length} inceleme bekliyor (${Math.round(r.sureMs / 1000)} sn)`
            + (r.katalog ? ` · katalog ${r.katalog.ok ? 'tamam' : `HATA (${(r.katalog.hatalar || []).length})`}` : ''));
          // 🧹 Sağlık kontrolünden SONRA gece bakımı (WAL/önbellek temizliği).
          await geceBakiminiCalistir();
        }
      } catch (e) {
        console.warn('[health] gece kontrolü hatası:', String(e.message || e).slice(0, 150));
      } finally {
        kur(); // bir sonraki güne kur
      }
    }, ms);
    if (zamanlayici.unref) zamanlayici.unref();
  };

  kur();

  // 🧹 Kalıcı disk koruması (2026-12-06): data/cache/ dizininin yeniden başlama ve
  // 04:00 arası 17 GB'a şişmesini önlemek için açılıştan 15 sn sonra + 30 dk'da bir buda.
  const buda = () => {
    onbellekBudamayiTetikle().then((r) => {
      if (r && r.silinen > 0) {
        const mb = Math.round((r.kazanilanBayt / (1024 * 1024)) * 10) / 10;
        console.log(`[bakim] periyodik önbellek budama: ${r.silinen} dosya silindi (${mb} MB), kalan ${Math.round((r.kalanBayt / (1024 * 1024)) * 10) / 10} MB`);
      }
    }).catch(() => {});
  };
  onbellekIlkZamanlayici = setTimeout(buda, 15000);
  if (onbellekIlkZamanlayici.unref) onbellekIlkZamanlayici.unref();
  onbellekZamanlayici = setInterval(buda, 30 * 60 * 1000);
  if (onbellekZamanlayici.unref) onbellekZamanlayici.unref();

  return { basladi: true, sonrakiKontrolMs: sonrakiKontrolMs(), saat: KONTROL_SAATI };
}

/** Zamanlayıcıyı durdurur (testler ve kapanış için). */
export function durdurHealthPulse() {
  if (zamanlayici) {
    clearTimeout(zamanlayici);
    zamanlayici = null;
  }
  if (onbellekIlkZamanlayici) {
    clearTimeout(onbellekIlkZamanlayici);
    onbellekIlkZamanlayici = null;
  }
  if (onbellekZamanlayici) {
    clearInterval(onbellekZamanlayici);
    onbellekZamanlayici = null;
  }
}

/** Durum bilgisi (/api/durum için). */
export function saglikDurumu() {
  const son = getAdapterHealthLatest();
  const harita = {};
  for (const s of son) {
    harita[s.site] = {
      durum: s.durum,
      etiket: DURUM_ETIKET[s.durum] || s.durum,
      kontrolTs: s.kontrolTs,
      aramaMs: s.aramaMs,
      urunMs: s.urunMs,
      // 2026-11-10: hangi sorguyla yoklandığı panelde görünsün (ör. 'pla filament'
      // yerine yanlışlıkla 'kablo' aranıyorsa anında fark edilir).
      sorgu: s.sorgu ?? null,
      adet: s.adet ?? null,
      ornekBaslik: s.ornekBaslik ?? null,
      ornekFiyat: s.ornekFiyat,
      hata: s.hata,
    };
  }

  const aktif = son.filter(s => s.durum === 'ok').length;
  const sonucsuz = son.filter(s => s.durum === 'bos_sonuc').length;
  const bekleyen = son.filter(s => s.durum !== 'ok' && s.durum !== 'bos_sonuc');
  const enYeniKontrol = son.reduce((max, s) => (!max || (s.kontrolTs && s.kontrolTs > max)) ? s.kontrolTs : max, null);

  return {
    sonKontrol: sonCalisma || enYeniKontrol || null,
    kontrolSaati: KONTROL_SAATI + ':00',
    calisiyor,
    ilerleme: aktifIlerleme ? { ...aktifIlerleme } : null,
    kayitliSite: son.length,
    aktif,
    sonucsuz,
    incelenecek: bekleyen.length,
    siteDurumlari: harita,
    bekleyen: bekleyen.map(s => ({
      site: s.site,
      siteName: s.siteName,
      durum: s.durum,
      hata: s.hata,
    })),
    sonSonuc: sonSonuc ? { ts: sonSonuc.ts, ozet: sonSonuc.ozet, sureMs: sonSonuc.sureMs } : null,
  };
}

/** Test/teşhis: bir adaptörün sağlık geçmişi. */
export { getAdapterHealthHistory, getAdapterHealthLatest };
