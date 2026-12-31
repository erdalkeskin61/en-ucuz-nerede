/**
 * Kargo bilgisi çıkarıcı — "Bilinmiyor" yerine net fiyat/eşik bulma sistemi.
 *
 * İlke: ek istek ATMAZ. Ürün sayfası zaten getProduct sırasında çekilir; site
 * genelinde her sayfada duran kargo banner'ları ("1500 TL ve Üzeri Kargo Bedava",
 * "Yurtiçi Kargo 139TL"...) ve ürün rozetleri bu HTML'den okunur.
 *
 * Çıkarılanlar (muhafazakâr desenlerle; sahte veri üretilmez):
 *  - freeOver: "N TL üzeri/üstü ... kargo bedava/ücretsiz" eşik tutarı
 *  - fee:      "Kargo [ücreti] N TL", "Kargo N TL'den başlar" (alt sınır),
 *              "N TL altı siparişlerde M TL" (eşik altı sabit ücret)
 *
 * Eşik kararı fiyat hesaplama sırasında (pricing.js) ürün fiyatıyla karşılaştırılarak
 * verilir: fiyat eşiği aşarsa kargo bedava sayılır, aşmıyasa bilinen ücret uygulanır.
 */
import { parseNum, fiyatCikar, formatTL, formatPara, paraBirimiNormalize, decodeEntities } from './util.js';

// "1.500 TL ve Üzeri Alışverişlerinizde Kargo Bedava" / "2.000₺ üzeri ücretsiz kargo"
// / "1000 TL ve üzeri ... kargo ücreti bizden" biçimleri (etiketleri atılmış metinde).
const ESIK_RE = [
  { para: 'TRY', re: /([\d][\d.,]*)\s*(?:tl|₺)\s*(?:ve\s*)?(?:üzeri|üstü|alışveriş(?:leriniz)?de)[^{}]{0,100}?(?:kargo|gönderim)[^{}]{0,40}?(?:bedava|ücretsiz|bizden)/ },
  { para: 'TRY', re: /([\d][\d.,]*)\s*(?:tl|₺)\s*(?:ve\s*)?(?:üzeri|üstü|alışveriş(?:leriniz)?de)[^{}]{0,100}?(?:bedava|ücretsiz)[^{}]{0,40}?(?:kargo|gönderim)/ },
  // EN / US ($)
  { para: 'USD', re: /free\s+(?:standard\s+)?shipping\s+(?:on\s+)?(?:all\s+)?orders?\s+(?:over|above)\s*\$\s*([\d][\d.,]*)/ },
  { para: 'USD', re: /orders?\s+(?:over|above)\s*\$\s*([\d][\d.,]*)\s+(?:ship\s+free|qualify\s+for\s+free\s+shipping)/ },
  // UK (£)
  { para: 'GBP', re: /free\s+(?:next\s+(?:working\s+)?day\s+|standard\s+)?(?:uk\s+)?(?:delivery|shipping)\s+(?:on\s+)?(?:all\s+)?(?:orders?\s+)?(?:over|above)\s*£\s*([\d][\d.,]*)/ },
  { para: 'GBP', re: /orders?\s+(?:over|above)\s*£\s*([\d][\d.,]*)\s+(?:ship\s+free|qualify\s+for\s+free)/ },
  // FR / EU (€)
  { para: 'EUR', re: /livraison\s*(?:gratuite|offerte)\s*(?:d[èe]s|[àa]\s*partir\s*de)\s*([\d][\d\s\u00a0.,]*)\s*(?:€|eur)/ },
  { para: 'EUR', re: /d[èe]s\s*([\d][\d\s\u00a0.,]*)\s*(?:€|eur)[^{}]{0,40}?livraison\s*(?:gratuite|offerte)/ },
  // JP (¥ / 円)
  { para: 'JPY', re: /(?:¥\s*([\d][\d,]*)|([\d][\d,]*)\s*円)\s*(?:以上|から)[^{}]{0,25}?送料\s*無料/ },
  { para: 'JPY', re: /送料\s*無料[^{}]{0,25}?(?:¥\s*([\d][\d,]*)|([\d][\d,]*)\s*円)\s*(?:以上|から)/ },
  // RU (₽ / руб.)
  { para: 'RUB', re: /бесплатн\w*\s+доставк\w*[^{}]{0,40}?от\s*([\d][\d\s\u00a0.,]*)\s*(?:₽|руб\.?|rub)/ },
  { para: 'RUB', re: /от\s*([\d][\d\s\u00a0.,]*)\s*(?:₽|руб\.?|rub)[^{}]{0,40}?бесплатн\w*\s+доставк\w*/ },
  // IT (€)
  { para: 'EUR', re: /spedizion[ei]\s+(?:gratuita|gratis)[^{}]{0,40}?(?:da|oltre|sopra\s*i?|per\s+ordini\s+(?:da|superiori\s+a))\s*(?:€\s*([\d][\d\s\u00a0.,]*)|([\d][\d\s\u00a0.,]*)\s*(?:€|eur))/ },
  { para: 'EUR', re: /(?:da|oltre|sopra\s*i?)\s*(?:€\s*([\d][\d\s\u00a0.,]*)|([\d][\d\s\u00a0.,]*)\s*(?:€|eur))[^{}]{0,40}?spedizion[ei]\s+(?:gratuita|gratis)/ },
  // CN (¥ / 元)
  { para: 'CNY', re: /满\s*(?:¥|￥)?\s*([\d][\d,.]*)\s*元?[^{}]{0,20}?(?:包邮|免运费|免邮)/ },
  { para: 'CNY', re: /(?:包邮|免运费|免邮)[^{}]{0,20}?满\s*(?:¥|￥)?\s*([\d][\d,.]*)\s*元?/ },
];

// "Kargo 149 TL" / "Shipping: $9.99" / "Livraison: 7,90 €" / "送料 ¥800" / "Доставка 350 ₽" / "Spedizione: 6,90 €" / "运费 ¥12".
const UCRET_RE = [
  { para: 'TRY', re: /(?:kargo|gönderim|teslimat)\s*(?:ücreti|bedeli|fiyatı)?\s*[:\-–]?\s*([\d][\d.,]*)\s*(?:tl|₺)/g },
  { para: 'USD', re: /(?:shipping|delivery)\s*(?:fee|cost)?\s*[:\-–]?\s*\$\s*([\d][\d.,]*)/g },
  { para: 'EUR', re: /(?:frais\s*de\s*port|livraison|spedizion[ei]|spese\s*di\s*spedizione)\s*[:\-–]?\s*(?:€\s*([\d][\d\s\u00a0.,]*)|([\d][\d\s\u00a0.,]*)\s*(?:€|eur))/g },
  { para: 'JPY', re: /送料\s*[:\-–]?\s*(?:¥\s*([\d][\d,]*)|([\d][\d,]*)\s*円)/g },
  { para: 'RUB', re: /доставк\w*\s*[:\-–]?\s*(?:от\s*)?([\d][\d\s\u00a0.,]*)\s*(?:₽|руб\.?|rub)/g },
  { para: 'CNY', re: /(?:运费|快递费)\s*[:：\-–]?\s*(?:[¥￥]\s*([\d][\d,.]*)|([\d][\d,.]*)\s*元)/g },
];

// "Kargo 109 TL'den başlar" — alt sınır ücreti (Hepsijet/DHL başlangıç tarifesi).
const UCRET_BASLAR_RE = /kargo\s*(?:ücreti)?\s*[:\-]?\s*([\d][\d.,]*)\s*(?:tl|₺)\s*['’]?\s*(?:den|dan)\s*başlar/;

// "1000 TL altı siparişlerinizde 49.90 TL" — eşik altı sabit ücret beyanı.
const UCRET_ALTI_RE = /([\d][\d.,]*)\s*(?:tl|₺)\s*alt[ıi][^{}]{0,60}?([\d][\d.,]*)\s*(?:tl|₺)/;

// Eşiksiz, site geneli bedava beyanı (TR / EN / FR / JP — eşik koşulu varsa hariç tutar).
const TAMAMEN_BEDAVA_RE = /(?:t[üu]m\s+sipari[şs]ler(?:inizde|de)[^{}]{0,80}?(?:ücretsiz\s*kargo|kargo\s*(?:bedava|ücretsiz))|free\s+(?:standard\s+)?shipping\s+on\s+all\s+orders(?![^{}]{0,25}(?:over|above|\$))|livraison\s+(?:gratuite|offerte)\s+(?:sur\s+)?toutes?\s+(?:les\s+)?commandes?(?![^{}]{0,25}(?:d[èe]s|partir|€))|(?:全品|全商品)\s*送料\s*無料(?![^{}]{0,15}以上))/;

// Ürün kartında kargo-bedava işaret sınıfı: class="kargo_bedavali_urun_ikon",
// class="ucretsiz-kargo-badge" vb. (CSS tanımları değil — yalnız etiket kullanımı)
const BEDAVA_SINIF_RE = /class="[^"]*(?:kargo[_-]?bedava(?:li)?|bedava[_-]?kargo|ucretsiz[_-]?kargo|kargo[_-]?ucretsiz|free[_-]?shipping)[^"]*"/;

const KARGO_SINIRLARI = {
  TRY: { ucretMin: 5, ucretMax: 500, esikMin: 50, esikMax: 20000 },
  USD: { ucretMin: 1, ucretMax: 150, esikMin: 15, esikMax: 2000 },
  EUR: { ucretMin: 1, ucretMax: 150, esikMin: 15, esikMax: 2000 },
  GBP: { ucretMin: 1, ucretMax: 150, esikMin: 15, esikMax: 1500 },
  JPY: { ucretMin: 100, ucretMax: 15000, esikMin: 1500, esikMax: 200000 },
  RUB: { ucretMin: 50, ucretMax: 10000, esikMin: 500, esikMax: 100000 },
  CNY: { ucretMin: 3, ucretMax: 300, esikMin: 39, esikMax: 5000 },
  TWD: { ucretMin: 20, ucretMax: 2000, esikMin: 200, esikMax: 30000 },
};

function tutarBicimle(tutar, paraBirimi = 'TRY') {
  return paraBirimi === 'TRY' ? formatTL(tutar) : formatPara(tutar, paraBirimi);
}

/**
 * Metni kargo desenleri için hazırlar: HTML yorumlarını atar, varlıkları çözer
 * (&uuml; → ü), kodlama bozukluklarını (mojibake) düzeltir, küçük harfe çevirir
 * (Türkçe İ, U+0130, /i regex bayrağıyla eşleşmez — küçük harf + birleştirici
 * nokta temizliği şart) ve U+0307 birleştirici noktayı atar.
 */
function temizle(html) {
  let t = String(html)
    // SCRIPT/STYLE bloklarını at: Ticimax ve IdeaSoft sayfaları her ürün sayfasında
    // koca bir ÇEVİRİ SÖZLÜĞÜ taşıyor ("Global_KargoBedava":"Kargo Bedava"). Bu metin
    // görünmez ama "kargo bedava" desenlerine takılıp HER ürünü kargo bedava sayıyordu
    // (2026-10-26: 3dultra, robitshop, ventatek'te fee=0 hatası). Karar yalnızca
    // kullanıcının GÖRDÜĞÜ metinden verilmeli.
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi, ' ');
  t = decodeEntities(t.replace(/<!--[\s\S]*?-->/g, ' '));
  // UTF-8'in Latin-1 olarak yanlış çözülmesi (PlatinMarket vb.): "ã¼" → ü, "åŸ" → ş ...
  t = t
    .replace(/Ã¼/g, 'ü').replace(/Ã¶/g, 'ö').replace(/Ã§/g, 'ç').replace(/Ãœ/g, 'Ü').replace(/Ã–/g, 'Ö').replace(/Ã‡/g, 'Ç')
    .replace(/ã¼/g, 'ü').replace(/ã¶/g, 'ö').replace(/ã§/g, 'ç').replace(/ãœ/g, 'Ü').replace(/ã–/g, 'Ö').replace(/ã‡/g, 'Ç')
    .replace(/ä±/g, 'ı').replace(/ä°/g, 'İ').replace(/ÅŸ/g, 'ş').replace(/åŸ/g, 'ş').replace(/Åž/g, 'Ş').replace(/åž/g, 'Ş')
    .replace(/ÄŸ/g, 'ğ').replace(/äŸ/g, 'ğ').replace(/Äž/g, 'Ğ');
  // Küçük harf + birleştirici nokta temizliği (Türkçe İ sorunu)
  return t.toLowerCase().replace(/\u0307/g, '');
}

/**
 * Ürün sayfası HTML'inden kargo bilgisini çıkarır.
 * @param {string} html ürün sayfası (ham)
 * @returns {{fee:number|null, freeOver:number|null, applies:boolean|null, note:string}}
 */
/**
 * Site geneli kargo kuralları — kullanıcı tarafından doğrulanmış gerçek tarifeler.
 *
 * Neden gerekli: sitelerin çoğu kargo ücretini yalnızca SEPET adımında gösteriyor;
 * ürün sayfasında yalnızca "3000 TL üzeri bedava" banner'ı var. Ücret bilinmeyince
 * karşılaştırma eksik kalıyordu ("Sepette belli").
 *
 * Kullanıcı 2026-10-26'da bu üç mağazanın gerçek tarifesini bildirdi:
 *  - 3dmarketim: 3.000 TL altı 145 TL, üzeri ücretsiz
 *  - 3dultra   : 3.000 TL altı 150 TL, üzeri ücretsiz
 *  - robitshop : 2.000 TL altı 179,90 TL, üzeri ücretsiz
 *  - ventatek  : 3.000 TL altı 129 TL, üzeri ücretsiz (daha önce eklendi)
 *
 * Kural, HTML'den okunan AÇIK bir ücretten sonra gelir; ama sayfadaki "bedava"
 * işaretlerinden ÖNCE gelir (o işaretler çeviri sözlüğü yüzünden yanlış pozitif
 * verebiliyor — bkz. temizle()).
 */
export const SITE_KARGO_VARSAYILANLARI = {
  // 2026-12-08 canlı kargo kontrolü (/cart/shipping_rates.json): porima3d.com
  // 1.500 TL altı en ucuz kargo Kolay Gelsin 150 TL (HepsiJet 200 TL, Yurtiçi 300 TL).
  'porima3d': {
    fee: 150,
    freeOver: 1500,
    applies: true,
    note: 'Kargo 150 TL (Kolay Gelsin) · 1.500 TL ve üzeri ücretsiz',
  },
  // 2026-11-23: rfturkiye.com (Shopify). Ücretsiz kargo eşiği sitenin kendi
  // sepet çekmecesinden okundu (free-shipping-bar "2,000.00TL").
  'rfturkiye': {
    fee: null,
    freeOver: 2000,
    applies: true,
    note: '2.000 TL üzeri ücretsiz kargo · altında kargo ücreti ödeme adımında hesaplanır',
  },
  // 2026-11-03: mintengo.com (IdeaSoft). 2.000 TL ve üzeri ücretsiz kargo.
  // Altında ücret sepette hesaplanır (sitede sabit tutar yayımlanmıyor).
  'mintengo': {
    fee: null,
    freeOver: 2000,
    applies: true,
    note: '2.000 TL ve üzeri ücretsiz kargo · altında kargo ücreti sepette hesaplanır',
  },
  '3dmarketim': {
    fee: 145,
    freeOver: 3000,
    applies: true,
    note: 'Kargo 145 TL · 3.000 TL ve üzeri ücretsiz',
  },
  '3dultra': {
    fee: 150,
    freeOver: 3000,
    applies: true,
    note: 'Kargo 150 TL · 3.000 TL ve üzeri ücretsiz',
  },
  robitshop: {
    fee: 179.90,
    freeOver: 2000,
    applies: true,
    note: 'Kargo 179,90 TL · 2.000 TL ve üzeri ücretsiz',
  },
  ventatek: {
    fee: 129,
    freeOver: 3000,
    applies: true,
    note: 'Kargo 129 TL · 3.000 TL üzeri ücretsiz',
  },
  // ---- 2026-11-21 (kullanıcı bildirimi) ----
  'filamentdepom': {
    fee: 120,
    freeOver: 2000,
    applies: true,
    note: 'Kargo 120 TL · 2.000 TL ve üzeri ücretsiz',
  },
  'sermenkreatif': {
    fee: 190,
    freeOver: 2000,
    applies: true,
    note: 'Kargo 190 TL · 2.000 TL ve üzeri ücretsiz',
  },
  'pttavm': {
    fee: 85,
    freeOver: 300,
    applies: true,
    note: 'Kargo 85 TL · 300 TL ve üzeri ücretsiz',
  },
  'print3d': {
    fee: 120,
    freeOver: 2000,
    applies: true,
    note: 'Kargo 120 TL · 2.000 TL ve üzeri ücretsiz',
  },
  // ---- 2026-10-26 (2. grup, kullanıcı bildirimi) ----
  // NOT: fixx3d kendi sayfalarında "2000 TL ve üzeri ücretsiz kargo" yazıyor
  // (ürün + ana sayfa + footer). Kullanıcı 3.000 TL / 99,90 TL bildirdi; kullanıcı
  // bilgisi esas alındı (banner eski kalmış olabilir). Değişirse tek satır burasıdır.
  'fixx3d': {
    fee: 99.90,
    freeOver: 3000,
    applies: true,
    note: 'Kargo 99,90 TL · 3.000 TL ve üzeri ücretsiz',
  },
  'robo90': {
    fee: 99.99,
    freeOver: 1500,
    applies: true,
    note: 'Kargo 99,99 TL · 1.500 TL ve üzeri ücretsiz',
  },
  // Kullanıcı yalnız ücreti (119,90 TL) bildirdi; sitenin kendi beyanı
  // "Ücretsiz Kargo 1500 TL ve üzeri alışverişlerinizde kargo ücreti ödemezsiniz".
  'robolinkmarket': {
    fee: 119.90,
    freeOver: 1500,
    applies: true,
    note: 'Kargo 119,90 TL · 1.500 TL ve üzeri ücretsiz',
  },
  'robomer': {
    fee: 129.99,
    freeOver: 2000,
    applies: true,
    note: 'Kargo 129,99 TL · 2.000 TL ve üzeri ücretsiz',
  },
  // ---- 2026-10-26 (3. grup, kullanıcı bildirimi) ----
  // teknikfilament3d: site beyanı "2000₺ ve üzeri siparişlerinizde ÜCRETSİZ KARGO" ✓ uyumlu
  'teknikfilament3d': {
    fee: 150,
    freeOver: 2000,
    applies: true,
    note: 'Kargo 150 TL · 2.000 TL ve üzeri ücretsiz',
  },
  // 3dprinterankara: site "DHL Kargo ile gönderim (2500₺ üzeri ücretsiz)" diyor;
  // kullanıcı 2.000 TL bildirdi → kullanıcı bilgisi esas alındı (banner eski olabilir).
  '3dprinterankara': {
    fee: 250,
    freeOver: 2000,
    applies: true,
    note: 'Kargo 250 TL · 2.000 TL ve üzeri ücretsiz',
  },
  // 3dcim: site beyanı "2000₺ Üzeri Kargo Ücretsiz" ✓ uyumlu
  '3dcim': {
    fee: 99,
    freeOver: 2000,
    applies: true,
    note: 'Kargo 99 TL · 2.000 TL ve üzeri ücretsiz',
  },
  // pusula3d: site beyanı "2000 TL ve üzeri siparişlerinizde kargo ücretsiz" ✓ uyumlu
  'pusula3d': {
    fee: 130,
    freeOver: 2000,
    applies: true,
    note: 'Kargo 130 TL · 2.000 TL ve üzeri ücretsiz',
  },
  // filamentsan: kullanıcı yalnız ücreti (95 TL) bildirdi; eşik sitenin kendi
  // beyanından alındı: "1500 TL Üzeri Siparişlerde Kargo Bedava".
  filamentsan: {
    fee: 95,
    freeOver: 1500,
    applies: true,
    note: 'Kargo 95 TL · 1.500 TL ve üzeri ücretsiz',
  },
  // ---- 2026-10-26 (4. grup, kullanıcı bildirimi) ----
  // teknosa: kullanıcı "kargo ücretsiz" diyor. Site de "Bugüne özel: Tüm
  // siparişlerde ücretsiz kargo" / "Teknosa'da Ücretsiz Kargo" yazıyor (ayrıca
  // eski bir "2.500 TL üzeri" banner'ı da var — kullanıcı bilgisi esas).
  teknosa: {
    fee: 0,
    freeOver: null,
    applies: false,
    note: 'Ücretsiz kargo (site beyanı: tüm siparişlerde)',
  },
  // robocombo: site "HEPSİJET VE ARAS KARGO İLE YALNIZCA 150₺ — 2000₺ ÜZERİ
  // ÜCRETSİZ KARGO" diyor; kullanıcı "2000 TL ve altı 150 TL" → tam 2.000 TL'de
  // ücret alınır, bu yüzden freeOverExclusive (eşik HARİÇ).
  robocombo: {
    fee: 150,
    freeOver: 2000,
    freeOverExclusive: true,
    applies: true,
    note: 'Kargo 150 TL · 2.000 TL üzeri ücretsiz (2.000 TL dahil değil)',
  },
  // tou3d: site "1850 TL üzeri ücretsiz kargo" diyor; kullanıcı 2.000 TL / 175 TL
  // bildirdi → kullanıcı bilgisi esas alındı.
  tou3d: {
    fee: 175,
    freeOver: 2000,
    applies: true,
    note: 'Kargo 175 TL · 2.000 TL ve üzeri ücretsiz',
  },
  // ---- 2026-10-28 (5. grup, kullanıcı bildirimi) ----
  // deneystore: kullanıcı "3.000 TL üzeri ücretsiz, altı 199,99 TL" bildirdi.
  // Tam 3.000 TL'de site beyanı olmadığı için standart "ve üzeri" (dahil) kabul edildi.
  deneystore: {
    fee: 199.99,
    freeOver: 3000,
    applies: true,
    note: 'Kargo 199,99 TL · 3.000 TL ve üzeri ücretsiz',
  },
  // ---- 2026-11-22 (kullanıcı bildirimi) ----
  'zzrobot3d': {
    fee: 150,
    freeOver: 2600,
    applies: true,
    note: 'Kargo 150 TL · 2.600 TL ve üzeri ücretsiz',
  },
  'kirpilab': {
    fee: 150,
    freeOver: 1500,
    applies: true,
    note: 'Kargo 150 TL · 1.500 TL ve üzeri ücretsiz',
  },
  'teknobilsem': {
    fee: 150,
    freeOver: 2500,
    applies: true,
    note: 'Kargo 150 TL · 2.500 TL ve üzeri ücretsiz',
  },
  'makerfabrika': {
    fee: 150,
    freeOver: 2000,
    applies: true,
    note: 'Kargo 150 TL · 2.000 TL ve üzeri ücretsiz',
  },
  'samm': {
    fee: 99,
    freeOver: 1500,
    applies: true,
    note: 'Kargo 99 TL · 1.500 TL ve üzeri ücretsiz',
  },
  // ---- 2026-11-27 (kullanıcı bildirimi) ----
  'filamentvakti': {
    fee: 149,
    freeOver: 3500,
    applies: true,
    note: 'Kargo 149 TL · 3.500 TL ve üzeri ücretsiz',
  },
  'filamenthane': {
    fee: 99.9,
    freeOver: 2000,
    applies: true,
    note: 'Kargo 99.90 TL · 2.000 TL ve üzeri ücretsiz',
  },
  // ---- 2026-11-29 (kullanıcı bildirimi) ----
  'turbexa3d': {
    fee: 238,
    freeOver: 2500,
    applies: true,
    note: 'Kargo 238 TL · 2.500 TL ve üzeri ücretsiz',
  },
  'robomil': {
    fee: 129,
    freeOver: 2500,
    applies: true,
    note: 'Kargo 129 TL · 2.500 TL ve üzeri ücretsiz',
  },
  '3dream': {
    fee: 0,
    freeOver: null,
    applies: false,
    note: 'Tüm siparişlerde ücretsiz kargo',
  },
  'flexis3d': {
    fee: 99.99,
    freeOver: 2000,
    applies: true,
    note: 'Kargo 99,99 TL · 2.000 TL ve üzeri ücretsiz',
  },
  'hobimekatronik': {
    fee: 120,
    freeOver: 1500,
    applies: true,
    note: 'Kargo 120 TL · 1.500 TL ve üzeri ücretsiz',
  },
  'filetto3d': {
    fee: 89,
    freeOver: 1500,
    applies: true,
    note: 'Kargo 89 TL · 1.500 TL ve üzeri ücretsiz',
  },
  '3eksen': {
    fee: 167,
    freeOver: null,
    applies: true,
    note: 'Kargo 167 TL (sabit)',
  },
  'bilgitoptan': {
    fee: 100,
    freeOver: 1500,
    applies: true,
    note: 'Kargo 100 TL · 1.500 TL ve üzeri ücretsiz',
  },
  'egcteknoloji': {
    fee: 139.99,
    freeOver: 2500,
    applies: true,
    note: 'Kargo 139,99 TL · 2.500 TL ve üzeri ücretsiz',
  },
  'bizimhangar': {
    fee: 150,
    freeOver: 2500,
    applies: true,
    note: 'Kargo 150 TL · 2.500 TL ve üzeri ücretsiz',
  },
  'polimer3d': {
    fee: 140,
    freeOver: 2000,
    applies: true,
    note: 'Kargo 140 TL · 2.000 TL ve üzeri ücretsiz',
  },
  // ---- 2026-12-06 (kullanıcı bildirimi) ----
  '3dortgen': {
    fee: 170,
    freeOver: 2000,
    applies: true,
    note: 'Kargo 170 TL · 2.000 TL ve üzeri ücretsiz',
  },
  '3dteknomarket': {
    fee: 100,
    freeOver: 1500,
    applies: true,
    note: 'Kargo 100 TL · 1.500 TL ve üzeri ücretsiz',
  },
  'matersan': {
    fee: 159.99,
    freeOver: 2000,
    applies: true,
    note: 'Kargo 159,99 TL · 2.000 TL ve üzeri ücretsiz',
  },
  // ---- 2026-12-08 (kullanıcı bildirimi) ----
  '3dhocasi': {
    fee: 110,
    freeOver: 2500,
    applies: true,
    note: 'Kargo 110 TL · 2.500 TL ve üzeri ücretsiz',
  },
  'filamenteria': {
    fee: 100,
    freeOver: 2000,
    applies: true,
    note: 'Kargo 100 TL · 2.000 TL ve üzeri ücretsiz',
  },
  'bigbang3d': {
    fee: 149,
    freeOver: 2000,
    applies: true,
    note: 'Kargo 149 TL · 2.000 TL ve üzeri ücretsiz',
  },
  'robottr': {
    fee: 120,
    freeOver: 2000,
    applies: true,
    note: 'Kargo 120 TL · 2.000 TL ve üzeri ücretsiz',
  },
  'proff3d': {
    fee: 170,
    freeOver: 2000,
    applies: true,
    note: 'Kargo 170 TL · 2.000 TL ve üzeri ücretsiz',
  },
  // ---- 2026-12-11 (kullanıcı bildirimi) ----
  '3dteknobiz': {
    fee: 150,
    freeOver: 2500,
    applies: true,
    note: 'Kargo 150 TL · 2.500 TL ve üzeri ücretsiz',
  },
  'makerpazar': {
    fee: 100,
    freeOver: 2000,
    applies: true,
    note: 'Kargo 100 TL · 2.000 TL ve üzeri ücretsiz',
  },
  'antalya3dmarket': {
    fee: 200,
    freeOver: 2000,
    applies: true,
    note: 'Kargo 200 TL · 2.000 TL ve üzeri ücretsiz',
  },
  'hepsivar': {
    fee: 150,
    freeOver: 2500,
    applies: true,
    tiers: [
      { maxUnder: 1250, fee: 150 },
      { maxUnder: 1850, fee: 300 },
      { maxUnder: 2500, fee: 450 },
    ],
    note: 'Kargo kademeli (150/300/450 TL) · 2.500 TL ve üzeri ücretsiz',
  },
  'artyteknoloji': {
    fee: 100,
    freeOver: 2000,
    applies: true,
    note: 'Kargo 100 TL · 2.000 TL ve üzeri ücretsiz',
  },
  // 2026-12-16: www.3dprima.co.uk/delivery-info ("Free Next Day Delivery over £60")
  '3dprima_uk': {
    fee: null,
    freeOver: 60,
    applies: true,
    note: 'Free next-day UK delivery on orders over £60 (shipping calculated at checkout below £60)',
  },
  // 2026-12-16 (kullanıcı bildirimi)
  'egiteklab': {
    fee: 130,
    freeOver: null,
    applies: true,
    note: 'Kargo 130 TL (sabit)',
  },
  // 2026-12-21 (kullanıcı bildirimi): 100 TL · 3.000 TL üzeri ücretsiz
  'craft3donline': {
    fee: 100,
    freeOver: 3000,
    applies: true,
    note: 'Kargo 100 TL · 3.000 TL ve üzeri ücretsiz',
  },
  // 2026-12-19: kullanıcı bildirimi (149 TL) + site ücretsiz kargo barı (FSB_LIMIT = 2500)
  'rhino3dprinter': {
    fee: 149,
    freeOver: 2500,
    applies: true,
    note: 'Kargo 149 TL · 2.500 TL ve üzeri ücretsiz',
  },
  // 2026-12-21 (kullanıcı bildirimi): kargo ücret ve eşikleri
  'elas3d': {
    fee: 90,
    freeOver: 2000,
    applies: true,
    note: 'Kargo 90 TL · 2.000 TL ve üzeri ücretsiz',
  },
  'fibromast': {
    fee: 99,
    freeOver: 1500,
    applies: true,
    note: 'Kargo 99 TL · 1.500 TL ve üzeri ücretsiz',
  },
  '3dprintermarketi': {
    fee: null,
    freeOver: 2000,
    applies: true,
    note: '2.000 TL üzeri ücretsiz kargo · altında kargo ücreti sepette netleşir',
  },
  'microzey': {
    fee: 160,
    freeOver: 2660,
    applies: true,
    note: 'Kargo 160 TL · 2.660 TL ve üzeri ücretsiz',
  },
  'robotsepeti': {
    fee: null,
    freeOver: 2500,
    applies: true,
    note: '2.500 TL üzeri ücretsiz kargo · altında kargo ücreti sepette netleşir',
  },
  'atlas3boyut': {
    fee: 110,
    freeOver: 1500,
    applies: true,
    note: 'Kargo 110 TL · 1.500 TL ve üzeri ücretsiz',
  },
  'primac': {
    fee: 150,
    freeOver: 1500,
    applies: true,
    note: 'Kargo 150 TL · 1.500 TL ve üzeri ücretsiz',
  },
  'seninfabrikan': {
    fee: 100,
    freeOver: 2000,
    applies: true,
    note: 'Kargo 100 TL · 2.000 TL ve üzeri ücretsiz',
  },
  // 2026-12-21: Kullanıcı tarafından eklenen 11 yeni TR 3D / Filament mağazası
  '3dgrande': {
    fee: 150,
    freeOver: null,
    applies: true,
    note: 'Kargo 150 TL (Yurtiçi Kargo / JSON-LD)',
  },
  '3ddepom': {
    fee: 120,
    freeOver: 2000,
    applies: true,
    note: 'Kargo 120 TL · 2.000 TL ve üzeri ücretsiz',
  },
  'alp3dprinter': {
    fee: null,
    freeOver: null,
    applies: null,
    note: 'Kargo ücreti sepette netleşir (Ankara mağazadan teslim seçeneği)',
  },
  '3d3teknoloji': {
    fee: null,
    freeOver: null,
    applies: null,
    note: 'Kargo ücreti sepette netleşir',
  },
  '3boyutshop': {
    fee: 150,
    freeOver: 2000,
    applies: true,
    note: 'Kargo 150 TL · 2.000 TL ve üzeri ücretsiz',
  },
  'pozitronlabs': {
    fee: null,
    freeOver: null,
    applies: null,
    note: 'Kargo ücreti sepette netleşir',
  },
  'smyrna3d': {
    fee: 150,
    freeOver: null,
    applies: true,
    note: 'Kargo 150 TL (sabit)',
  },
  'myledteknoloji': {
    fee: 99,
    freeOver: 2000,
    applies: true,
    note: 'Kargo 99 TL · 2.000 TL ve üzeri ücretsiz',
  },
  'toner': {
    fee: null,
    freeOver: 1500,
    applies: true,
    note: '1.500 TL üzeri ücretsiz kargo · altında kargo ücreti sepette netleşir',
  },
  'makerslab3d': {
    fee: null,
    freeOver: 2500,
    applies: true,
    note: '2.500 TL üzeri ücretsiz kargo · altında kargo ücreti sepette netleşir',
  },
  '3dmanya': {
    fee: null,
    freeOver: 2000,
    applies: true,
    note: '2.000 TL üzeri ücretsiz kargo · altında kargo ücreti sepette netleşir',
  },
  // 2026-12-21: kullanıcı bildirimi (149 TL) + site banner'ı (3.000 TL üzeri ücretsiz)
  'robotzade': {
    fee: 149,
    freeOver: 3000,
    applies: true,
    note: 'Kargo 149 TL · 3.000 TL ve üzeri ücretsiz',
  },
  // 2026-12-21 (kullanıcı bildirimi)
  'trendruum': {
    fee: 0,
    freeOver: null,
    applies: false,
    note: 'Tüm siparişlerde ücretsiz kargo',
  },
  'nmosphere': {
    fee: 90,
    freeOver: 1500,
    applies: true,
    note: 'Kargo 90 TL · 1.500 TL ve üzeri ücretsiz',
  },
  'robotistan': {
    fee: 149,
    freeOver: 1500,
    applies: true,
    note: 'Kargo 149 TL · 1.500 TL ve üzeri ücretsiz',
  },
  'bisiparisver': {
    fee: 149,
    freeOver: 2000,
    applies: true,
    note: 'Kargo 149 TL · 2.000 TL ve üzeri ücretsiz',
  },
  'sivasrobotik': {
    fee: 150,
    freeOver: null,
    applies: true,
    note: 'Kargo 150 TL (sabit)',
  },
  'metatechtr': {
    fee: 150,
    freeOver: 2000,
    applies: true,
    note: 'Kargo 150 TL · 2.000 TL ve üzeri ücretsiz',
  },
  // 2026-12-29 (kullanıcı bildirimi)
  '3dgamelab': {
    fee: 129.9,
    freeOver: 1750,
    applies: true,
    note: 'Kargo 129,90 TL · 1.750 TL ve üzeri ücretsiz',
  },
  'blockandbricks': {
    fee: 175,
    freeOver: 2500,
    applies: true,
    note: 'Kargo 175 TL · 2.500 TL ve üzeri ücretsiz',
  },
  // ---- 2026-12-31 (kullanıcı bildirimi) ----
  'elektronikport': {
    fee: 150,
    freeOver: 2000,
    applies: true,
    note: 'Kargo 150 TL · 2.000 TL ve üzeri ücretsiz',
  },
  'filatekmarket': {
    fee: 130,
    freeOver: 1500,
    applies: true,
    note: 'Kargo 130 TL · 1.500 TL ve üzeri ücretsiz',
  },
  '3dmalzemem': {
    fee: 120,
    freeOver: 1500,
    applies: true,
    note: 'Kargo 120 TL · 1.500 TL ve üzeri ücretsiz',
  },
  'pastfilament': {
    fee: 129.9,
    freeOver: 1500,
    applies: true,
    note: 'Kargo 129,90 TL · 1.500 TL ve üzeri ücretsiz',
  },
  'filamenttr': {
    fee: 0,
    freeOver: null,
    applies: false,
    note: 'Tüm siparişlerde ücretsiz kargo',
  },
  // ---- 2026-12-31 (2. grup kullanıcı bildirimi) ----
  'f1depo': {
    fee: 150,
    freeOver: 4000,
    applies: true,
    note: 'Kargo 150 TL · 4.000 TL ve üzeri ücretsiz',
  },
  'kartalotomasyon': {
    fee: 0,
    freeOver: null,
    applies: false,
    note: 'Tüm siparişlerde ücretsiz kargo',
  },
  'aykon': {
    fee: 0,
    freeOver: null,
    applies: false,
    note: 'Tüm siparişlerde ücretsiz kargo',
  },
  'hepsiyazici': {
    fee: 350,
    freeOver: 10000,
    applies: true,
    note: 'Kargo 350 TL · 10.000 TL ve üzeri ücretsiz',
  },
  '3donno': {
    fee: 99,
    freeOver: null,
    applies: true,
    note: 'Kargo 99 TL (sabit)',
  },
  'filameta3d': {
    fee: 99,
    freeOver: 2000,
    applies: true,
    note: 'Kargo 99 TL · 2.000 TL ve üzeri ücretsiz',
  },
  '3dprin': {
    fee: null,
    freeOver: 2000,
    applies: true,
    note: '2.000 TL ve üzeri ücretsiz kargo (altında ücret sepette netleşir)',
  },
  'jumbum': {
    fee: 171.6,
    freeOver: null,
    applies: true,
    note: 'Kargo 171,60 TL (sabit)',
  },
  'komponentci': {
    fee: 135,
    freeOver: 2000,
    applies: true,
    note: 'Kargo 135 TL · 2.000 TL ve üzeri ücretsiz',
  },
  // ---- 2026-12-31 (3. grup kullanıcı bildirimi) ----
  '3dmakers': {
    fee: 240,
    freeOver: 2000,
    applies: true,
    note: 'Kargo 240 TL · 2.000 TL ve üzeri ücretsiz',
  },
  'birfigurum': {
    fee: 127,
    freeOver: null,
    applies: true,
    note: 'Kargo 127 TL (sabit)',
  },
  'tulparmekanik': {
    fee: 150,
    freeOver: 3000,
    applies: true,
    note: 'Kargo 150 TL · 3.000 TL ve üzeri ücretsiz',
  },
  'teknodiyar': {
    fee: 118,
    freeOver: 2000,
    applies: true,
    note: 'Kargo 118 TL · 2.000 TL ve üzeri ücretsiz',
  },
  'robiduck': {
    fee: 139,
    freeOver: 2000,
    applies: true,
    note: 'Kargo 139 TL · 2.000 TL ve üzeri ücretsiz',
  },
  'hobitronik': {
    fee: 190,
    freeOver: 2500,
    applies: true,
    note: 'Kargo 190 TL · 2.500 TL ve üzeri ücretsiz',
  },
};

/**
 * Kademeli kargo tarifesinde tutara (kuruş) karşılık gelen kargo ücretini (kuruş) döner.
 * @param {Array<{maxUnder:number, fee:number}>} tiers
 * @param {number} tutarKurus
 */
export function kademeKargoKurus(tiers, tutarKurus) {
  if (!Array.isArray(tiers) || !tiers.length || tutarKurus == null || !Number.isFinite(tutarKurus)) return null;
  const sirali = [...tiers]
    .filter(t => t && Number.isFinite(Number(t.maxUnder)) && Number.isFinite(Number(t.fee)))
    .sort((a, b) => Number(a.maxUnder) - Number(b.maxUnder));
  if (!sirali.length) return null;
  for (const t of sirali) {
    if (tutarKurus < Math.round(Number(t.maxUnder) * 100)) {
      return Math.round(Number(t.fee) * 100);
    }
  }
  return Math.round(Number(sirali[sirali.length - 1].fee) * 100);
}

const KARGO_DAHIL_YAZI_RE = /\+[\d.,]+\s*(?:tl|₺|\$|€|¥)\s*kargo|kargo\s*dahil/i;
const KARGO_BEDAVA_YAZI_RE = /ücretsiz\s*kargo|kargo\s*bedava|free\s*shipping|livraison\s*gratuite|送料無料/i;
const KARGO_BELIRSIZ_YAZI_RE = /sepette|bilinmiyor|checkout|calcul[ée]e|会計時/i;

/**
 * Tek ürün fiyatı için mağazanın doğrulanmış kargo kuralını uygular.
 * Kargo dahil toplam tutarı, kullanıcıya gösterilecek etiketi ve `kargoDahil` bayrağını döner.
 */
export function kargoDahilTeklifHesapla(siteId, urunFiyati) {
  const baz = Math.round(Number(urunFiyati) * 100) / 100;
  const kural = siteId ? SITE_KARGO_VARSAYILANLARI[siteId] : null;
  if (!kural) {
    return { fiyat: baz, kargo: 'Kargo sepette', kargoDahil: false, kargoUcret: null };
  }
  if (kural.fee === 0 && kural.applies === false) {
    return { fiyat: baz, kargo: 'Ücretsiz Kargo', kargoDahil: true, kargoUcret: 0 };
  }
  const esik = Number(kural.freeOver);
  if (Number.isFinite(esik) && esik > 0) {
    const ucretsizMi = kural.freeOverExclusive ? baz > esik : baz >= esik;
    if (ucretsizMi) {
      return { fiyat: baz, kargo: 'Ücretsiz Kargo', kargoDahil: true, kargoUcret: 0 };
    }
  }
  let ucret = Number(kural.fee);
  if (Array.isArray(kural.tiers) && kural.tiers.length) {
    const kademe = kademeKargoKurus(kural.tiers, Math.round(baz * 100));
    if (kademe != null) ucret = kademe / 100;
  }
  if (Number.isFinite(ucret) && ucret > 0) {
    return {
      fiyat: Math.round((baz + ucret) * 100) / 100,
      kargo: `+${formatTL(ucret)} kargo dahil`,
      kargoDahil: true,
      kargoUcret: Math.round(ucret * 100) / 100,
    };
  }
  if (Number.isFinite(esik) && esik > 0) {
    return { fiyat: baz, kargo: `${formatTL(esik)} üzeri ücretsiz · Sepette`, kargoDahil: false, kargoUcret: null };
  }
  return { fiyat: baz, kargo: 'Kargo sepette', kargoDahil: false, kargoUcret: null };
}

/**
 * Önbellekteki (ör. `radar_durum`) bir teklifin fiyat ve kargo metnini güncel
 * `SITE_KARGO_VARSAYILANLARI` kuralına göre doğrular.
 * - Zaten "+X TL kargo dahil" veya "+X TL Kargo" içeriyorsa çift kargo eklemez.
 * - Eski taramadan kalma hatalı "Ücretsiz Kargo" / "Sepette belli" kayıtlarında
 *   mağazanın bilinen kargo ücretini toplama ekler.
 */
export function kargoDurumuNormalize(siteId, fiyat, kargoMetni = null, { eskiKayitMi = false } = {}) {
  const baz = Math.round(Number(fiyat) * 100) / 100;
  const metin = String(kargoMetni || '').trim();
  if (KARGO_DAHIL_YAZI_RE.test(metin)) {
    const m = metin.match(/\+([\d.,]+)/);
    const parsed = m ? parseNum(m[1]) : null;
    const temizMetin = /kargo\s*dahil/i.test(metin)
      ? metin
      : (Number.isFinite(parsed) && parsed > 0 ? `+${formatTL(parsed)} kargo dahil` : metin);
    return {
      fiyat: baz,
      kargo: temizMetin,
      kargoDahil: true,
      kargoUcret: Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed * 100) / 100 : null,
    };
  }
  const bedavaYazi = KARGO_BEDAVA_YAZI_RE.test(metin) && !KARGO_BELIRSIZ_YAZI_RE.test(metin);
  if (siteId && SITE_KARGO_VARSAYILANLARI[siteId]) {
    if (!bedavaYazi || eskiKayitMi) {
      return kargoDahilTeklifHesapla(siteId, baz);
    }
    return { fiyat: baz, kargo: 'Ücretsiz Kargo', kargoDahil: true, kargoUcret: 0 };
  }
  return {
    fiyat: baz,
    kargo: bedavaYazi ? 'Ücretsiz Kargo' : (metin || 'Kargo sepette'),
    kargoDahil: bedavaYazi,
    kargoUcret: bedavaYazi ? 0 : null,
  };
}

/**
 * Ürün sayfası HTML'inden kargo bilgisini çıkarır.
 * @param {string} html ürün sayfası (ham)
 * @param {string|null} siteId site kimliği (varsayılan kargo kuralları için)
 * @returns {{fee:number|null, freeOver:number|null, applies:boolean|null, note:string}}
 */
export function kargoCikar(html, siteId = null, opts = {}) {
  const siteDef = siteId ? SITE_KARGO_VARSAYILANLARI[siteId] : null;
  let etkinPara = opts?.currency ? paraBirimiNormalize(opts.currency) : 'TRY';
  const bos = siteDef ? { ...siteDef } : { fee: null, freeOver: null, applies: null, note: 'Kargo bilgisi ürün sayfasında bulunamadı' };
  if (!html) return bos;
  const ham = temizle(html);
  const metin = ham.replace(/<[^>]*>/g, ' '); // metin desenleri için etiketleri at

  // 1) Ücretsiz kargo eşiği
  let freeOver = null;
  for (const { para, re } of ESIK_RE) {
    const m = metin.match(re);
    if (m) {
      const eslesmePara = opts?.currency ? etkinPara : para;
      const sinir = KARGO_SINIRLARI[eslesmePara] || KARGO_SINIRLARI.TRY;
      const raw = m[1] || m[2];
      const esik = fiyatCikar(raw, eslesmePara);
      if (esik != null && esik >= sinir.esikMin && esik <= sinir.esikMax) {
        freeOver = esik;
        if (!opts?.currency) etkinPara = para;
        break;
      }
    }
  }

  // 2) Açık kargo ücreti — eşik tutarıyla aynı olanlar atlanır
  let fee = null;
  let feeNot = null;
  for (const { para, re } of UCRET_RE) {
    const eslesmePara = opts?.currency ? etkinPara : para;
    const sinir = KARGO_SINIRLARI[eslesmePara] || KARGO_SINIRLARI.TRY;
    for (const m of metin.matchAll(re)) {
      const raw = m[1] || m[2];
      const tutar = fiyatCikar(raw, eslesmePara);
      if (tutar == null || tutar < sinir.ucretMin || tutar > sinir.ucretMax) continue;
      if (freeOver != null && Math.abs(tutar - freeOver) < 0.01) continue;
      fee = tutar;
      if (!opts?.currency) etkinPara = para;
      break;
    }
    if (fee != null) break;
  }
  const trySinir = KARGO_SINIRLARI.TRY;
  // "Kargo N TL'den başlar" (alt sınır tarifesi)
  if (fee == null) {
    const m = metin.match(UCRET_BASLAR_RE);
    const tutar = m ? parseNum(m[1]) : null;
    if (tutar != null && tutar >= trySinir.ucretMin && tutar <= trySinir.ucretMax) {
      fee = tutar;
      feeNot = `Kargo ${formatTL(tutar)}'den başlar (alt sınır, sepette netleşir)`;
    }
  }
  // "N TL altı siparişlerde M TL" — eşik altı sabit ücret (eşik de çıkar)
  if (fee == null) {
    const m = metin.match(UCRET_ALTI_RE);
    if (m) {
      const esik = parseNum(m[1]);
      const tutar = parseNum(m[2]);
      if (esik != null && tutar != null && tutar >= trySinir.ucretMin && tutar <= trySinir.ucretMax
          && esik >= trySinir.esikMin && esik <= trySinir.esikMax) {
        fee = tutar;
        if (freeOver == null) freeOver = esik;
      }
    }
  }

  // 3) Eşiksiz, site geneli bedava beyanı ("tüm siparişlerde ücretsiz kargo" / "free shipping on all orders")
  const tamamenBedava = TAMAMEN_BEDAVA_RE.test(metin);
  // Ürün kartında kargo-bedava işareti (class kullanımı — etiketli metinde)
  const bedavaIsaret = BEDAVA_SINIF_RE.test(ham);

  // 4) SİTE KURALI ÖNCELİĞİ
  if (siteDef) {
    if (siteDef.fee === 0 && siteDef.applies === false) {
      return { ...siteDef };
    }
    if (Array.isArray(siteDef.tiers) && siteDef.tiers.length) {
      return { ...siteDef, tiers: siteDef.tiers.map(t => ({ ...t })) };
    }
    if (fee != null) {
      if (freeOver == null) freeOver = siteDef.freeOver;
      return {
        fee,
        freeOver,
        freeOverExclusive: siteDef.freeOverExclusive === true,
        applies: true,
        note: feeNot || (freeOver != null
          ? `Kargo ${tutarBicimle(fee, etkinPara)} · ${tutarBicimle(freeOver, etkinPara)} ${siteDef.freeOverExclusive ? 'üzeri' : 've üzeri'} ücretsiz`
          : `Kargo ${tutarBicimle(fee, etkinPara)}`),
      };
    }
    return { ...siteDef };
  }

  if (tamamenBedava) {
    return { fee: 0, freeOver: null, applies: false, note: 'Tüm siparişlerde ücretsiz kargo (site beyanı)' };
  }
  if (bedavaIsaret) {
    return { fee: 0, freeOver: null, applies: false, note: 'Ürün sayfasında kargo bedava işareti' };
  }

  if (fee != null && freeOver != null) {
    return { fee, freeOver, applies: true, note: feeNot || `Kargo ${tutarBicimle(fee, etkinPara)} · ${tutarBicimle(freeOver, etkinPara)} üzeri ücretsiz` };
  }
  if (fee != null) {
    return { fee, freeOver: null, applies: true, note: feeNot || `Kargo ${tutarBicimle(fee, etkinPara)} (site bilgisi)` };
  }
  if (freeOver != null) {
    return { fee: null, freeOver, applies: null, note: `${tutarBicimle(freeOver, etkinPara)} üzeri ücretsiz kargo (ürün eşiğin altındaysa ücret sepette netleşir)` };
  }
  return bos;
}

