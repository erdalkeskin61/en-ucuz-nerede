/**
 * 🎨 Akıllı Filament Makara Görsel Renk Çözümleyicisi (2026-12-16)
 *
 * PROBLEM:
 *  Bazı mağaza ilanlarında ("ELEGOO PLA+ Filament", "Creality CR-PLA Matte Filament 1.75 mm 1 kg")
 *  ürün başlığında ve URL slug'ında renk adı yazmaz; ancak ürün fotoğrafında veya
 *  varyant görselinde makara üzerindeki filamentin rengi açıkça görünür.
 *
 * ÇÖZÜM (Sıfır dış API maliyeti, CIE L*a*b* + CIEDE2000 tabanlı):
 *  1) Görsel URL dosya adında güvenli renk sinyali varsa (örn. `gri.webp`, `eco_xpla_kirmizi.jpg`)
 *     sıfır ağ isteğiyle çözer.
 *  2) Yoksa ürün fotoğrafını `sharp` ile 64×64 RGB ham tampona indirger:
 *     - Dört kenardan flood-fill ile stüdyo arka planını (beyaz/açık gri) soyar
 *       (böylece beyaz filament makarasının kendisi silinmez).
 *     - Karton/kraft makara yanaklarını (sıcak kahve/bej: L 42..78, a 2..22, b 15..44)
 *       ve siyah plastik gövdeyi filament bandından ayırmak için ağırlıklandırır.
 *     - CIE L*a*b* kümeleme + komşu küme birleştirme ile en baskın filament tonunu çıkarır.
 *     - CIEDE2000 (ΔE00) ile kalibre `FILAMENT_TONLARI` paletine ve `util.js` renk ailesine eşler.
 *  3) Sonuçları SQLite `gorsel_renk_onbellek` tablosunda kalıcı saklar (negatifler dahil).
 *
 * DÜRÜSTLÜK KURALI:
 *  - Çok renkli / gökkuşağı / paket / set ilanlarına tek renk UYDURULMAZ.
 *  - Güven eşiği (guven >= 0.50) altında kalan belirsiz görseller `null` döner.
 */
import {
  FILAMENT_TONLARI,
  rgbToHex,
  rgbToLab,
  hexToLab,
  deltaE2000,
  gercekFilamentMi,
  filamentRengiAlgila,
} from './renkEslestirici.js';
import { dbBaglantisi, gorselRenkOku, gorselRenkKaydet } from './store.js';
import { taramaMarketSiteIds, normalizeMarket, PAZARLAR } from './sites/index.js';
import { decodeEntities } from './util.js';

let _sharpYuklendi = false;
let _sharpMod = null;

async function sharpGetir() {
  if (_sharpYuklendi) return _sharpMod;
  _sharpYuklendi = true;
  try {
    const m = await import('sharp');
    _sharpMod = m.default || m;
  } catch {
    _sharpMod = null;
  }
  return _sharpMod;
}

/**
 * Kalibre `FILAMENT_TONLARI` kodunu `util.js` (sameColor / dominantColor) ile uyumlu
 * kanonik ana renk adına indirger.
 */
export const TON_RENK_AILESI = Object.freeze({
  'siyah': 'siyah',
  'beyaz': 'beyaz',
  'kirik-beyaz': 'beyaz',
  'gri': 'gri',
  'acik-gri': 'gri',
  'koyu-gri': 'gri',
  'antrasit': 'gri',
  'mavi': 'mavi',
  'buz-mavisi': 'mavi',
  'lacivert': 'lacivert',
  'turkuaz': 'turkuaz',
  'kirmizi': 'kırmızı',
  'bordo': 'bordo',
  'yesil': 'yeşil',
  'orman-yesili': 'yeşil',
  'zumrut': 'yeşil',
  'fistik-yesili': 'yeşil',
  'adacayi': 'yeşil',
  'haki': 'yeşil',
  'nane': 'yeşil',
  'sari': 'sarı',
  'hardal': 'sarı',
  'turuncu': 'turuncu',
  'mercan': 'turuncu',
  'kiremit': 'turuncu',
  'mor': 'mor',
  'lavanta': 'mor',
  'pembe': 'pembe',
  'pastel-pembe': 'pembe',
  'fusya': 'pembe',
  'kahverengi': 'kahverengi',
  'latte': 'kahverengi',
  'ahsap-koyu': 'kahverengi',
  'ahsap-acik': 'kahverengi',
  'bronz': 'kahverengi',
  'bakir': 'kahverengi',
  'bej': 'bej',
  'ten': 'bej',
  'ipek-altin': 'altın',
  'rose-gold': 'altın',
  'mermer': 'mermer',
  'seffaf': 'şeffaf',
});

export function tonKoddanRenkAilesi(tonKod) {
  return TON_RENK_AILESI[String(tonKod || '').trim().toLowerCase()] || null;
}

/**
 * Görsel RGB/HEX analizinde yanlış eşleşmeye yol açan doku-özel tonları
 * (ör. şeffaf/mermer/metalik) dışarıda tutar; böylece gri bir makara asla
 * "mermer" veya "şeffaf" sanılmaz.
 */
const GORSEL_HARIC_TONLAR = new Set([
  'seffaf', 'mermer', 'ahsap-acik', 'ahsap-koyu',
  'ipek-altin', 'rose-gold', 'bakir', 'bronz',
]);

let _gorselPalet = null;
function gorselPaletGetir() {
  if (!_gorselPalet) {
    _gorselPalet = FILAMENT_TONLARI.filter((t) => !GORSEL_HARIC_TONLAR.has(t.kod));
  }
  return _gorselPalet;
}

/** Verilen HEX rengini (örn. İkas swatch `#91a2ac` veya görsel kümesi `#858483`) en yakın kalibre filament tonuna eşler. */
export function hexEnYakinFilamentTonu(hex, { sadeceDuzTonlar = true } = {}) {
  const lab = hexToLab(hex);
  if (!lab) return null;
  const havuz = sadeceDuzTonlar ? gorselPaletGetir() : FILAMENT_TONLARI;
  let enIyi = null;
  let enKucukDe = Infinity;
  for (const ton of havuz) {
    const de = deltaE2000(lab, ton.lab);
    if (de < enKucukDe) {
      enKucukDe = de;
      enIyi = ton;
    }
  }
  if (!enIyi) return null;
  return {
    ton: enIyi,
    tonKod: enIyi.kod,
    tonHex: enIyi.hex,
    renkAilesi: tonKoddanRenkAilesi(enIyi.kod),
    deltaE: Math.round(enKucukDe * 10) / 10,
  };
}

const COK_RENKLI_RE = /\b(rainbow|gokkusagi|gökkuşağı|multicolor|multi[\s-]*color|colorshift|renk\s*gecis|renk\s*geçiş|chameleon|bicolor|tricolor|dual[\s-]*color|tri[\s-]*color|bundle|combo|paket|seti|starter\s*pack|sample\s*pack|4\s*pack|5\s*pack|10\s*pack|karma|karisik|karışık)\b/i;
const KARTON_IZINLI_RE = /\b(wood|ahsap|ahşap|kahve|brown|bej|beige|kraft|tan|sand|kum|altin|altın|gold|bronze|bronz|bakir|bakır|copper|latte|mokka|mocha|walnut|ceviz|birch|kiremit|terracotta)\b/i;

/**
 * Görsel URL'sinin yalnızca dosya adından (basename) güvenli renk çıkarımı yapar.
 * UUID/hash parçalarını ve genel yer tutucu adları atlar.
 */
export function gorselDosyaAdindanTonBul(gorselUrl) {
  if (!gorselUrl || typeof gorselUrl !== 'string') return null;
  try {
    const u = new URL(gorselUrl);
    const sonParca = decodeURIComponent(u.pathname.split('/').filter(Boolean).pop() || '');
    if (!sonParca || sonParca.length < 3) return null;
    const kok = sonParca.replace(/\.[a-z0-9]{2,5}$/i, '');
    if (/^(?:image|img|photo|pic|product|urun|default|placeholder|noimage|thumb|banner|logo)(?:[-_]\d+)*$/i.test(kok)) {
      return null;
    }
    // UUID / uzun hex hash bloklarını temizle (ör. 31e573c2-1f14-4af0-b9cc-3f61e5e22291)
    const temiz = kok
      .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, ' ')
      .replace(/\b[0-9a-f]{10,}\b/gi, ' ')
      .replace(/[-_+.]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!temiz || temiz.length < 3) return null;
    if (COK_RENKLI_RE.test(temiz)) return null;
    const ton = filamentRengiAlgila(temiz, '');
    if (!ton) return null;
    return {
      tonKod: ton.kod,
      tonHex: ton.hex,
      rgbHex: ton.hex,
      renkAilesi: tonKoddanRenkAilesi(ton.kod),
      guven: 0.94,
      kaynak: 'dosya',
    };
  } catch {
    return null;
  }
}

/**
 * Ham görüntü tamponundan (JPEG/PNG/WebP/AVIF) makara üzerindeki filament rengini
 * CIE L*a*b* kümeleme + karton/arka plan maskelemesiyle çıkarır.
 */
export async function gorselTampondanMakaraRengi(buffer, { baslik = '' } = {}) {
  if (!buffer || buffer.length < 120) return null;
  if (baslik && COK_RENKLI_RE.test(decodeEntities(String(baslik)))) return null;

  const sharp = await sharpGetir();
  if (!sharp) return null;

  let data, width, height;
  try {
    const out = await sharp(buffer, { failOn: 'none' })
      .rotate()
      .resize(64, 64, { fit: 'inside', withoutEnlargement: false })
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    data = out.data;
    width = out.info.width;
    height = out.info.height;
  } catch {
    return null;
  }
  if (!data || width < 12 || height < 12) return null;

  const toplamPiksel = width * height;
  const pxAt = (x, y) => {
    const o = (y * width + x) * 3;
    return [data[o], data[o + 1], data[o + 2]];
  };

  // 1) Dış çerçeveden stüdyo arka plan rengini bul
  const kenarR = [], kenarG = [], kenarB = [];
  for (let x = 0; x < width; x++) {
    for (const y of [0, 1, height - 2, height - 1]) {
      const [r, g, b] = pxAt(x, y);
      kenarR.push(r); kenarG.push(g); kenarB.push(b);
    }
  }
  for (let y = 2; y < height - 2; y++) {
    for (const x of [0, 1, width - 2, width - 1]) {
      const [r, g, b] = pxAt(x, y);
      kenarR.push(r); kenarG.push(g); kenarB.push(b);
    }
  }
  const medyan = (arr) => {
    const s = [...arr].sort((a, b) => a - b);
    return s[Math.floor(s.length / 2)] || 0;
  };
  const bgLab = rgbToLab(medyan(kenarR), medyan(kenarG), medyan(kenarB));

  // 2) Dört kenardan flood-fill ile bağlantılı arka planı maskele
  const arkaPlan = new Uint8Array(toplamPiksel);
  const yigin = [];
  const sinirEkle = (x, y) => {
    const idx = y * width + x;
    if (arkaPlan[idx]) return;
    const [r, g, b] = pxAt(x, y);
    const lab = rgbToLab(r, g, b);
    const de = Math.hypot(lab.L - bgLab.L, lab.a - bgLab.a, lab.b - bgLab.b);
    if (de < 18) {
      arkaPlan[idx] = 1;
      yigin.push(idx);
    }
  };
  for (let x = 0; x < width; x++) { sinirEkle(x, 0); sinirEkle(x, height - 1); }
  for (let y = 1; y < height - 1; y++) { sinirEkle(0, y); sinirEkle(width - 1, y); }

  while (yigin.length) {
    const cur = yigin.pop();
    const cx = cur % width;
    const cy = (cur - cx) / width;
    const komsular = [[cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]];
    for (const [nx, ny] of komsular) {
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
      const nIdx = ny * width + nx;
      if (arkaPlan[nIdx]) continue;
      const [r, g, b] = pxAt(nx, ny);
      const lab = rgbToLab(r, g, b);
      const de = Math.hypot(lab.L - bgLab.L, lab.a - bgLab.a, lab.b - bgLab.b);
      if (de < 14) {
        arkaPlan[nIdx] = 1;
        yigin.push(nIdx);
      }
    }
  }

  // 3) Ön plan piksellerini analiz et
  let onPlanSayi = 0;
  let koyuSiyahSayi = 0;
  let kartonSayi = 0;
  const onPlan = [];
  const kartonIzinli = KARTON_IZINLI_RE.test(decodeEntities(String(baslik || '')));

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (arkaPlan[y * width + x]) continue;
      onPlanSayi++;
      const [r, g, b] = pxAt(x, y);
      const lab = rgbToLab(r, g, b);
      const C = Math.hypot(lab.a, lab.b);
      const hue = ((Math.atan2(lab.b, lab.a) * 180) / Math.PI + 360) % 360;
      // Karton/kraft makara yanağı (gölge L=24'ten parlama L=86'ya tüm sıcak kahve/bej dilimi;
      // canlı sarı C*>50 ve canlı turuncu C*>48 dışarıda bırakılır).
      const karton = !kartonIzinli && lab.L >= 24 && lab.L <= 86 && hue >= 40 && hue <= 86 && C >= 10 && C <= 46;
      const siyah = lab.L < 20 && C < 9;
      if (karton) kartonSayi++;
      if (siyah) koyuSiyahSayi++;
      onPlan.push({ r, g, b, L: lab.L, a: lab.a, bb: lab.b, C, karton, siyah });
    }
  }

  const onPlanOran = onPlanSayi / toplamPiksel;
  if (onPlanSayi < 60 || onPlanOran < 0.06 || onPlanOran > 0.97) return null;

  // Gerçekten siyah filament mi yoksa yalnızca siyah plastik makara yanağı mı?
  const kartonHaricSayi = Math.max(onPlanSayi - kartonSayi, 1);
  const siyahFilamentBaskin = (koyuSiyahSayi / kartonHaricSayi) >= 0.48;
  // Karton oranının aşırı yüksek olduğu durumlarda (örn. ahşap/kraft filament ama başlıkta yazmıyor)
  // karton dışı anlamlı bir küme yoksa karton baskılaması gevşetilir.
  const kartonDisiOran = 1 - (kartonSayi / onPlanSayi);

  // 4) Kuantize Lab kutuları (12 birimlik adım) + ham renkli piksel yoğunluğu ölçümü
  // Bambu Lab / Anycubic gibi gri veya siyah plastik makaralarda yanağın kapladığı alan
  // büyük olabilir; ancak belirgin kromatik bir küme (C* >= 24 — turuncu, kırmızı, mavi,
  // yeşil, sarı, mor, pembe) makara yanağı değil, doğrudan FİLAMENT bandının kendisidir.
  const kutular = new Map();
  let toplamAgirlik = 0;
  let kromatikPiksel = 0;
  for (const p of onPlan) {
    if (!p.karton && p.C >= 24 && p.L >= 16 && p.L <= 92) kromatikPiksel++;
  }
  const belirginKromatikVar = (kromatikPiksel / kartonHaricSayi) >= 0.14;

  for (const p of onPlan) {
    let w = 1.0;
    if (p.karton && kartonDisiOran >= 0.22) w = 0.06;
    else if (p.siyah && !siyahFilamentBaskin) w = 0.26;
    else if (belirginKromatikVar && p.C < 14) w = 0.22; // nötr plastik makara yanağını bastır
    else if (belirginKromatikVar && p.C >= 24) w = 2.4; // canlı filament rengini öne çıkar

    const anahtar = `${Math.floor(p.L / 12)}:${Math.floor((p.a + 128) / 12)}:${Math.floor((p.bb + 128) / 12)}`;
    let k = kutular.get(anahtar);
    if (!k) {
      k = { w: 0, ham: 0, r: 0, g: 0, b: 0, L: 0, a: 0, bb: 0 };
      kutular.set(anahtar, k);
    }
    k.w += w;
    k.ham += 1;
    k.r += p.r * w;
    k.g += p.g * w;
    k.b += p.b * w;
    k.L += p.L * w;
    k.a += p.a * w;
    k.bb += p.bb * w;
    toplamAgirlik += w;
  }
  if (!(toplamAgirlik > 0)) return null;

  const sirali = [...kutular.values()]
    .map((k) => ({
      w: k.w,
      ham: k.ham,
      r: k.r / k.w,
      g: k.g / k.w,
      b: k.b / k.w,
      L: k.L / k.w,
      a: k.a / k.w,
      bb: k.bb / k.w,
    }))
    .sort((x, y) => y.w - x.w);

  const lider = sirali[0];
  if (!lider) return null;

  // 5) Liderin ΔE76 <= 16 komşularını birleştir (makara üzerindeki ışık/gölge gradyanını tek renkte toplar)
  let bW = 0, bHam = 0, bR = 0, bG = 0, bB = 0;
  for (const k of sirali) {
    const de = Math.hypot(k.L - lider.L, k.a - lider.a, k.bb - lider.bb);
    if (de <= 16) {
      bW += k.w;
      bHam += k.ham;
      bR += k.r * k.w;
      bG += k.g * k.w;
      bB += k.b * k.w;
    }
  }
  const pay = bW / toplamAgirlik;
  const hamPay = bHam / onPlanSayi;
  const ortR = Math.round(bR / bW);
  const ortG = Math.round(bG / bW);
  const ortB = Math.round(bB / bW);
  const rgbHex = rgbToHex(ortR, ortG, ortB);

  const eslesme = hexEnYakinFilamentTonu(rgbHex, { sadeceDuzTonlar: true });
  if (!eslesme) return null;

  // Güven puanı: birleşik küme payı + palet yakınlığı
  const paletYakinlik = Math.max(0, 1 - (eslesme.deltaE / 35));
  const guven = Math.round(Math.min(0.95, (pay * 1.35) * 0.65 + paletYakinlik * 0.35) * 100) / 100;
  if (pay < 0.22 || hamPay < 0.08 || guven < 0.50) return null;

  return {
    tonKod: eslesme.tonKod,
    tonHex: eslesme.tonHex,
    rgbHex,
    renkAilesi: eslesme.renkAilesi,
    deltaE: eslesme.deltaE,
    pay: Math.round(pay * 100) / 100,
    guven,
    kaynak: 'gorsel',
  };
}

/**
 * Bir görsel URL'sinden filament rengini çözer (SQLite önbellek -> dosya adı -> piksel analizi).
 */
export async function gorselUrlRenkCoz(gorselUrl, { baslik = '', taze = false, zamanAsimiMs = 6000 } = {}) {
  const url = String(gorselUrl || '').trim();
  if (!url || !/^https?:\/\//i.test(url)) return null;
  if (baslik && COK_RENKLI_RE.test(decodeEntities(String(baslik)))) return null;

  if (!taze) {
    const onb = gorselRenkOku(url);
    if (onb) return onb.tonKod ? onb : null;
  }

  // 1) Dosya adında açık renk adı varsa 0 ağ maliyetiyle hemen çöz
  const dosyadan = gorselDosyaAdindanTonBul(url);
  if (dosyadan) {
    gorselRenkKaydet({ gorselUrl: url, ...dosyadan });
    return { gorselUrl: url, ...dosyadan };
  }

  // 2) Görseli indirip makara piksel analizini çalıştır
  try {
    const res = await fetch(url, {
      redirect: 'follow',
      signal: AbortSignal.timeout(zamanAsimiMs),
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        'Accept': 'image/webp,image/png,image/jpeg,image/*,*/*;q=0.8',
      },
    });
    if (!res.ok) {
      gorselRenkKaydet({ gorselUrl: url, tonKod: null, kaynak: 'http_hata' });
      return null;
    }
    const ct = String(res.headers.get('content-type') || '').toLowerCase();
    if (ct && !ct.includes('image') && !ct.includes('octet-stream')) {
      gorselRenkKaydet({ gorselUrl: url, tonKod: null, kaynak: 'gorsel_degil' });
      return null;
    }
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > 4 * 1024 * 1024) {
      gorselRenkKaydet({ gorselUrl: url, tonKod: null, kaynak: 'buyuk_gorsel' });
      return null;
    }
    const sonuc = await gorselTampondanMakaraRengi(buf, { baslik });
    if (sonuc) {
      gorselRenkKaydet({ gorselUrl: url, ...sonuc });
      return { gorselUrl: url, ...sonuc };
    }
    gorselRenkKaydet({ gorselUrl: url, tonKod: null, kaynak: 'belirsiz' });
    return null;
  } catch {
    return null;
  }
}

/**
 * Katalogdaki başlığı renksiz ama görselli gerçek filamentleri topluca zenginleştirir
 * ve sonuçları `gorsel_renk_onbellek` tablosuna yazar.
 */
export async function renksizFilamentleriZenginlestir({ market = 'tr', limit = 40, eszamanli = 4 } = {}) {
  const etkinMarket = normalizeMarket(market);
  const beklenenPara = PAZARLAR[etkinMarket]?.currency || 'TRY';
  const izinliSiteler = taramaMarketSiteIds(etkinMarket);
  const db = dbBaglantisi();

  const siteler = [...izinliSiteler];
  if (!siteler.length) return { taranan: 0, cozulen: 0, dosyadan: 0, gorselden: 0 };
  const ph = siteler.map(() => '?').join(',');
  const satirlar = db.prepare(`
    SELECT k.siteId, k.urunUrl, k.baslik, k.fiyat, k.gorselUrl
    FROM katalog_urunleri k
    LEFT JOIN gorsel_renk_onbellek g ON g.gorselUrl = k.gorselUrl
    WHERE k.siteId IN (${ph})
      AND k.fiyat IS NOT NULL AND k.fiyat > 0
      AND (k.stokta IS NULL OR k.stokta != 0)
      AND (k.paraBirimi IS NULL OR k.paraBirimi = ?)
      AND k.gorselUrl IS NOT NULL AND k.gorselUrl != ''
      AND g.gorselUrl IS NULL
    ORDER BY k.guncellemeTs DESC
    LIMIT 2500
  `).all(...siteler, beklenenPara);

  const adaylar = [];
  const gorulenUrl = new Set();
  for (const r of satirlar) {
    if (!r.gorselUrl || gorulenUrl.has(r.gorselUrl)) continue;
    if (!gercekFilamentMi(r.baslik, r.urunUrl, r.fiyat, beklenenPara)) continue;
    if (filamentRengiAlgila(r.baslik, r.urunUrl)) continue;
    if (COK_RENKLI_RE.test(r.baslik || '')) continue;
    gorulenUrl.add(r.gorselUrl);
    adaylar.push(r);
    if (adaylar.length >= limit) break;
  }

  let cozulen = 0;
  let dosyadan = 0;
  let gorselden = 0;
  let idx = 0;
  const isci = async () => {
    while (idx < adaylar.length) {
      const sira = idx++;
      const a = adaylar[sira];
      const res = await gorselUrlRenkCoz(a.gorselUrl, { baslik: a.baslik });
      if (res?.tonKod) {
        cozulen++;
        if (res.kaynak === 'dosya') dosyadan++;
        else gorselden++;
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(eszamanli, adaylar.length || 1) }, isci));
  return { taranan: adaylar.length, cozulen, dosyadan, gorselden };
}
