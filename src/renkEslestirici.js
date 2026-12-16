/**
 * Filament Renk & Doku Eşleştirici — CIE Lab (CIEDE2000) Perseptüel Renk Motoru
 *
 * Amaç:
 *  - Kullanıcının paletten seçtiği, HEX girdiği veya referans fotoğraftan damlalıkla
 *    aldığı hedef rengi (#RRGGBB), CIE L*a*b* uzayında CIEDE2000 (ΔE00) algısal renk
 *    mesafesiyle mağazalardaki gerçek, stoklu filament makaralarıyla eşleştirmek.
 *  - DÜRÜSTLÜK: Başlığında veya ürün URL slug'ında açık renk sinyali olmayan genel
 *    ilanlara rastgele renk UYDURULMAZ (elenir). Yalnızca stokta olan gerçek fiyatlı
 *    filamentler kargo dahil toplam tutara göre sıralanır.
 */
import { dbBaglantisi, gorselRenkTopluOku } from './store.js';
import { adapterById, adapterMarket, taramaMarketSiteIds, normalizeMarket, PAZARLAR } from './sites/index.js';
import { kargoDahilTeklifHesapla } from './kargo.js';
import { afiliyeAyarlari, afiliyeLink, magazaIndirimKodu } from './afiliye.js';
import { birimFiyatHesapla } from './birimFiyat.js';
import { katalogGetir, radarDurumVerisi } from './otonomRadar.js';
import { anlikAl, sorgudanAnlikAl, BAYAT_SWR_MAX_YAS_MS } from './anlikOnbellek.js';
import { decodeEntities, toLowerTr } from './util.js';

const HAVUZ_TTL_MS = 60 * 1000;
const _havuzOnbellek = new Map();

/* ========================================================================== */
/* 1) CIE L*a*b* & CIEDE2000 (ΔE00) Algısal Renk Matematiği                   */
/* ========================================================================== */

export function hexNormalize(girdi) {
  const s = String(girdi || '').trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(s)) {
    return ('#' + s[0] + s[0] + s[1] + s[1] + s[2] + s[2]).toUpperCase();
  }
  if (/^[0-9a-fA-F]{6}$/.test(s)) {
    return ('#' + s).toUpperCase();
  }
  return null;
}

export function hexToRgb(hex) {
  const h = hexNormalize(hex);
  if (!h) return null;
  return {
    r: parseInt(h.slice(1, 3), 16),
    g: parseInt(h.slice(3, 5), 16),
    b: parseInt(h.slice(5, 7), 16),
  };
}

export function rgbToHex(r, g, b) {
  const kelepce = (v) => Math.max(0, Math.min(255, Math.round(Number(v) || 0)));
  return '#' + [kelepce(r), kelepce(g), kelepce(b)]
    .map((x) => x.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
}

export function rgbToLab(r, g, b) {
  const lin = (c) => {
    const v = Math.max(0, Math.min(255, c)) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  const rl = lin(r);
  const gl = lin(g);
  const bl = lin(b);

  // sRGB -> XYZ (D65 beyaz noktası)
  const x = (rl * 0.4124564 + gl * 0.3575761 + bl * 0.1804375) / 0.95047;
  const y = (rl * 0.2126729 + gl * 0.7151522 + bl * 0.0721750) / 1.00000;
  const z = (rl * 0.0193339 + gl * 0.1191920 + bl * 0.9503041) / 1.08883;

  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : (7.787 * t) + (16 / 116));
  const fx = f(x);
  const fy = f(y);
  const fz = f(z);

  return {
    L: (116 * fy) - 16,
    a: 500 * (fx - fy),
    b: 200 * (fy - fz),
  };
}

export function hexToLab(hex) {
  const rgb = hexToRgb(hex);
  return rgb ? rgbToLab(rgb.r, rgb.g, rgb.b) : null;
}

/** CIEDE2000 (ΔE00) algısal renk farkı (0 = özdeş ton, <10 çok yakın, <24 yakın aile). */
export function deltaE2000(lab1, lab2) {
  if (!lab1 || !lab2) return 999;
  const rad = (deg) => (deg * Math.PI) / 180;
  const deg = (r) => (r * 180) / Math.PI;

  const { L: L1, a: a1, b: b1 } = lab1;
  const { L: L2, a: a2, b: b2 } = lab2;

  const C1 = Math.hypot(a1, b1);
  const C2 = Math.hypot(a2, b2);
  const Cbar = (C1 + C2) / 2;
  const Cbar7 = Cbar ** 7;
  const G = 0.5 * (1 - Math.sqrt(Cbar7 / (Cbar7 + (25 ** 7))));

  const a1p = (1 + G) * a1;
  const a2p = (1 + G) * a2;
  const C1p = Math.hypot(a1p, b1);
  const C2p = Math.hypot(a2p, b2);

  const aci = (ap, b) => {
    if (ap === 0 && b === 0) return 0;
    const h = deg(Math.atan2(b, ap));
    return h >= 0 ? h : h + 360;
  };
  const h1p = aci(a1p, b1);
  const h2p = aci(a2p, b2);

  const dLp = L2 - L1;
  const dCp = C2p - C1p;

  let dhp = 0;
  if (C1p * C2p !== 0) {
    if (Math.abs(h2p - h1p) <= 180) dhp = h2p - h1p;
    else if (h2p - h1p > 180) dhp = h2p - h1p - 360;
    else dhp = h2p - h1p + 360;
  }
  const dHp = 2 * Math.sqrt(C1p * C2p) * Math.sin(rad(dhp / 2));

  const Lbarp = (L1 + L2) / 2;
  const Cbarp = (C1p + C2p) / 2;
  let hbarp = h1p + h2p;
  if (C1p * C2p !== 0) {
    if (Math.abs(h1p - h2p) <= 180) hbarp = (h1p + h2p) / 2;
    else if (h1p + h2p < 360) hbarp = (h1p + h2p + 360) / 2;
    else hbarp = (h1p + h2p - 360) / 2;
  }

  const T = 1
    - 0.17 * Math.cos(rad(hbarp - 30))
    + 0.24 * Math.cos(rad(2 * hbarp))
    + 0.32 * Math.cos(rad(3 * hbarp + 6))
    - 0.20 * Math.cos(rad(4 * hbarp - 63));

  const dTheta = 30 * Math.exp(-(((hbarp - 275) / 25) ** 2));
  const Cbarp7 = Cbarp ** 7;
  const RC = 2 * Math.sqrt(Cbarp7 / (Cbarp7 + (25 ** 7)));
  const Lbarp50 = (Lbarp - 50) ** 2;
  const SL = 1 + ((0.015 * Lbarp50) / Math.sqrt(20 + Lbarp50));
  const SC = 1 + 0.045 * Cbarp;
  const SH = 1 + 0.015 * Cbarp * T;
  const RT = -Math.sin(rad(2 * dTheta)) * RC;

  const lTerm = dLp / SL;
  const cTerm = dCp / SC;
  const hTerm = dHp / SH;

  return Math.sqrt((lTerm ** 2) + (cTerm ** 2) + (hTerm ** 2) + RT * cTerm * hTerm);
}

/** ΔE00 mesafesini 0..100 arası sezgisel renk uyum yüzdesine dönüştürür. */
export function renkUyumPuani(deltaE) {
  if (!Number.isFinite(deltaE) || deltaE < 0) return 0;
  if (deltaE <= 1.2) return 100;
  const puan = Math.round(100 * Math.exp(-deltaE / 26));
  return Math.max(0, Math.min(99, puan));
}

/* ========================================================================== */
/* 2) Kalibre 3D Filament Renk Tonları & Hazır Atölye Paleti                  */
/* ========================================================================== */

/**
 * Gerçek 3D baskı makaralarına göre kalibre edilmiş ton sözlüğü.
 * Uzun/özel tamlamalar önce eşleşir (ör. "mat haki" / "olive green" -> haki, "yeşil"den önce).
 */
export const FILAMENT_TONLARI = Object.freeze([
  // --- Özel çok kelimeli ve karakteristik atölye tonları ---
  {
    kod: 'haki',
    hex: '#556246',
    ad: { tr: 'Haki Yeşil', en: 'Matte Olive / Khaki', fr: 'Vert Kaki / Olive', ja: 'オリーブカーキ', cn: '哑光军绿 / 卡其色' },
    kaliplar: ['mat haki', 'haki yesil', 'haki', 'olive green', 'olive drab', 'army green', 'army', 'ordu yesili', 'military green', 'khaki', 'olivgrun', 'olivgruen', 'oliv', 'vert olive', 'vert militaire', 'kaki', 'nefti', 'カーキ', 'オリーブ', 'オリーブグリーン', 'モスグリーン'],
  },
  {
    kod: 'adacayi',
    hex: '#8FA68E',
    ad: { tr: 'Adaçayı Yeşili', en: 'Sage / Pastel Green', fr: 'Vert Sauge', ja: 'セージグリーン', cn: '鼠尾草绿 / 浅绿' },
    kaliplar: ['adacayi', 'sage green', 'sage', 'pastel yesil', 'pastel green', 'celadon', 'pistachio', 'sauge', 'vert sauge', 'ミントグリーン', 'セージ', 'ピスタチオ'],
  },
  {
    kod: 'ipek-altin',
    hex: '#D4AF37',
    ad: { tr: 'İpek Altın', en: 'Silk Gold', fr: 'Or Soie', ja: 'シルクゴールド', cn: '丝绸金' },
    kaliplar: ['ipek altin', 'silk gold', 'harvest gold', 'shiny gold', 'metallic gold', 'champagne gold', 'altin', 'gold', 'golden', 'couleur or', 'dore', 'doree', 'oro', 'シルクゴールド', 'シャンパンゴールド', 'ゴールド', '金色'],
  },
  {
    kod: 'rose-gold',
    hex: '#D69A8E',
    ad: { tr: 'Rose Gold', en: 'Rose Gold', fr: 'Or Rose', ja: 'ローズゴールド', cn: '玫瑰金' },
    kaliplar: ['rose gold', 'rosegold', 'pembe altin', 'or rose', 'kupferrosa', 'ローズゴールド', 'ローズピンク'],
  },
  {
    kod: 'bakir',
    hex: '#B86B43',
    ad: { tr: 'Bakır', en: 'Copper', fr: 'Cuivre', ja: 'カッパー（銅）', cn: '古铜色' },
    kaliplar: ['ipek bakir', 'silk copper', 'bakir', 'copper', 'cuivre', 'kupfer', 'rame', 'カッパー', '銅色'],
  },
  {
    kod: 'bronz',
    hex: '#8C6A3E',
    ad: { tr: 'Antik Bronz', en: 'Bronze', fr: 'Bronze', ja: 'ブロンズ', cn: '青铜色' },
    kaliplar: ['bronz', 'bronze', 'brass', 'pirinc', 'bronzo', 'ブロンズ'],
  },
  {
    kod: 'ten',
    hex: '#E4B393',
    ad: { tr: 'Ten Rengi', en: 'Skin / Peach', fr: 'Chair / Pêche', ja: 'スキン（肌色）', cn: '肤色 / 蜜桃粉' },
    kaliplar: ['ten rengi', 'ten', 'skin tone', 'skin', 'flesh', 'hautfarbe', 'chair', 'peche', 'peach', 'yavruagzi', 'apricot', 'スキン', '肌色', 'ピーチ', 'アプリコット', 'ベージュピンク'],
  },
  {
    kod: 'antrasit',
    hex: '#2E3238',
    ad: { tr: 'Bambu Antrasit', en: 'Charcoal / Anthracite', fr: 'Anthracite', ja: 'チャコールグレー', cn: '哑光炭灰' },
    kaliplar: ['bambu antrasit', 'antrasit', 'anthracite', 'anthrazit', 'antracite', 'charcoal', 'komur', 'grafit', 'graphite', 'iron grey', 'iron gray', 'space grey', 'space gray', 'uzay grisi', 'マットチャコール', 'チャコール', 'アンスラサイト'],
  },
  {
    kod: 'koyu-gri',
    hex: '#555B64',
    ad: { tr: 'Koyu Gri', en: 'Dark Grey', fr: 'Gris Foncé', ja: 'ダークグレー', cn: '深灰色' },
    kaliplar: ['koyu gri', 'dark grey', 'dark gray', 'dunkelgrau', 'gris fonce', 'fume', 'kursun grisi', 'gunmetal', 'titanyum', 'titanium', 'celik', 'steel', 'ダークグレー', 'ガンメタル'],
  },
  {
    kod: 'acik-gri',
    hex: '#C4C9D0',
    ad: { tr: 'Açık Gri / Gümüş', en: 'Light Grey / Silver', fr: 'Gris Clair / Argent', ja: 'シルバー / ライトグレー', cn: '浅灰 / 银色' },
    kaliplar: ['acik gri', 'light grey', 'light gray', 'hellgrau', 'gris clair', 'ash grey', 'ash gray', 'gumus', 'silver', 'silber', 'argent', 'argente', 'argento', 'platinum', 'platin', 'シルバー', '銀色', 'ライトグレー', 'アッシュグレー'],
  },
  {
    kod: 'kirik-beyaz',
    hex: '#EFECE4',
    ad: { tr: 'Kırık Beyaz / Kemik', en: 'Bone / Ivory White', fr: 'Ivoire / Blanc Cassé', ja: 'アイボリー / ボーンホワイト', cn: '象牙白 / 骨白' },
    kaliplar: ['kirik beyaz', 'kemik', 'bone white', 'bone', 'ivory', 'ivoire', 'elfenbein', 'blanc casse', 'off white', 'off-white', 'ekru', 'ecru', 'krem', 'cream', 'creme', 'warm white', 'jade white', 'オフホワイト', 'アイボリー', 'クリーム', 'ジェイドホワイト'],
  },
  {
    kod: 'ahsap-koyu',
    hex: '#6E4B32',
    ad: { tr: 'Ceviz / Koyu Ahşap', en: 'Walnut / Dark Wood', fr: 'Noyer / Bois Foncé', ja: 'ダークウッド', cn: '胡桃木 / 深木色' },
    kaliplar: ['walnut', 'ceviz', 'dark wood', 'ebony', 'mahogany', 'noyer'],
  },
  {
    kod: 'kiremit',
    hex: '#B85A3A',
    ad: { tr: 'Kiremit / Terracotta', en: 'Terracotta', fr: 'Terre Cuite', ja: 'テラコッタ', cn: '陶土砖红' },
    kaliplar: ['kiremit', 'terracotta', 'terra cotta', 'terre cuite', 'brick red', 'rust', 'テラコッタ'],
  },
  {
    kod: 'latte',
    hex: '#A38268',
    ad: { tr: 'Latte / Mokka', en: 'Latte / Mocha', fr: 'Latte / Moka', ja: 'ラテ / モカ', cn: '拿铁棕 / 摩卡' },
    kaliplar: ['latte', 'mokka', 'mocha', 'moka', 'taupe', 'vizon', 'cappuccino', 'caramel', 'karamel', 'モカ', 'ラテ'],
  },
  {
    kod: 'bej',
    hex: '#D6C3A5',
    ad: { tr: 'Bej / Kum Rengi', en: 'Beige / Sand', fr: 'Beige / Sable', ja: 'ベージュ / サンド', cn: '米色 / 沙漠黄' },
    kaliplar: ['kum rengi', 'kum', 'desert tan', 'sand', 'sable', 'tan', 'bej', 'beige', 'ベージュ', 'サンド'],
  },
  {
    kod: 'kahverengi',
    hex: '#593C28',
    ad: { tr: 'Kahverengi', en: 'Brown / Chocolate', fr: 'Marron / Chocolat', ja: 'ブラウン（茶）', cn: '深棕色 / 巧克力' },
    kaliplar: ['kahverengi', 'kahve', 'brown', 'braun', 'marron', 'brun', 'chocolate', 'cikolata', 'cocoa', 'coffee', 'espresso', 'ブラウン', '茶色'],
  },
  {
    kod: 'orman-yesili',
    hex: '#22543A',
    ad: { tr: 'Orman Yeşili', en: 'Forest / Pine Green', fr: 'Vert Forêt', ja: 'フォレストグリーン', cn: '森林绿' },
    kaliplar: ['orman yesili', 'forest green', 'pine green', 'dark green', 'dunkelgrun', 'dunkelgruen', 'vert foret', 'vert sapin', 'british racing', 'hunter green', 'ダークグリーン'],
  },
  {
    kod: 'zumrut',
    hex: '#1B7F5C',
    ad: { tr: 'Zümrüt / Yeşim', en: 'Emerald / Jade Green', fr: 'Émeraude / Jade', ja: 'エメラルド / ジェイド', cn: '祖母绿 / 翡翠绿' },
    kaliplar: ['zumrut', 'emerald', 'yesim', 'jade green', 'jade', 'cloverleaf', 'mistletoe', 'bambu green', 'エメラルド'],
  },
  {
    kod: 'nane',
    hex: '#84D6BE',
    ad: { tr: 'Nane Yeşili', en: 'Mint / Aqua', fr: 'Menthe', ja: 'ミント', cn: '薄荷绿' },
    kaliplar: ['nane yesili', 'nane', 'mint green', 'mint', 'menthe', 'seafoam', 'aqua green', 'ミント'],
  },
  {
    kod: 'fistik-yesili',
    hex: '#7AC93B',
    ad: { tr: 'Fıstık / Neon Yeşil', en: 'Lime / Chartreuse', fr: 'Citron Vert', ja: 'ライムグリーン', cn: '青柠绿 / 荧光绿' },
    kaliplar: ['fistik yesili', 'fistik', 'lime green', 'neon green', 'neon yesil', 'chartreuse', 'gamer green', 'peak green', 'apple green', 'lime', 'grasgrun', 'grasgruen', 'grass green', 'ライム', '蛍光グリーン'],
  },
  {
    kod: 'turkuaz',
    hex: '#1E98A3',
    ad: { tr: 'Turkuaz / Teal', en: 'Turquoise / Teal', fr: 'Turquoise', ja: 'ターコイズ / ティール', cn: '青绿 / 松石蓝' },
    kaliplar: ['turkuaz', 'turquoise', 'teal', 'petrol', 'cyan', 'camgobegi', 'ターコイズ', 'シアン', 'ティール'],
  },
  {
    kod: 'buz-mavisi',
    hex: '#7EBCE8',
    ad: { tr: 'Buz / Gök Mavisi', en: 'Ice / Sky Blue', fr: 'Bleu Ciel / Glace', ja: 'スカイブルー / アイスブルー', cn: '冰蓝 / 天蓝色' },
    kaliplar: ['buz mavisi', 'gok mavisi', 'bebe mavisi', 'acik mavi', 'pastel mavi', 'ice blue', 'sky blue', 'baby blue', 'light blue', 'pastel blue', 'hellblau', 'bleu ciel', 'blueschist', 'schiste bleu', 'スカイブルー', 'ライトブルー', '水色'],
  },
  {
    kod: 'lacivert',
    hex: '#1F3158',
    ad: { tr: 'Gece Laciverti', en: 'Navy / Midnight Blue', fr: 'Bleu Marine', ja: 'ネイビー（紺）', cn: '藏青 / 午夜蓝' },
    kaliplar: ['gece mavisi', 'lacivert', 'navy blue', 'navy', 'midnight blue', 'dark blue', 'dunkelblau', 'bleu marine', 'bleu nuit', 'sapphire blue', 'sapphire', 'indigo', 'ネイビー', '紺色'],
  },
  {
    kod: 'mavi',
    hex: '#2259BD',
    ad: { tr: 'Kobalt / Saks Mavisi', en: 'Cobalt / Royal Blue', fr: 'Bleu Roi / Cobalt', ja: 'ブルー（青）', cn: '钴蓝 / 宝蓝色' },
    kaliplar: ['saks mavisi', 'kobalt', 'cobalt', 'royal blue', 'highfive blue', 'mavi', 'blue', 'blau', 'bleu', 'bleue', 'ブルー', '青色'],
  },
  {
    kod: 'lavanta',
    hex: '#A98FD8',
    ad: { tr: 'Lavanta / Lila', en: 'Lavender / Lilac', fr: 'Lavande / Lilas', ja: 'ラベンダー / ライラック', cn: '薰衣草紫 / 丁香紫' },
    kaliplar: ['lavanta', 'lavender', 'lavande', 'lila', 'lilac', 'lilas', 'pastel mor', 'eflatun', 'taro', 'ラベンダー', 'ライラック'],
  },
  {
    kod: 'mor',
    hex: '#5E3591',
    ad: { tr: 'Mor / Viyole', en: 'Purple / Violet', fr: 'Violet / Pourpre', ja: 'パープル（紫）', cn: '紫色' },
    kaliplar: ['mor', 'purple', 'violet', 'violette', 'violett', 'plum', 'amethyst', 'eggplant', 'パープル', '紫色'],
  },
  {
    kod: 'pastel-pembe',
    hex: '#F2B6C6',
    ad: { tr: 'Pastel / Sakura Pembe', en: 'Sakura / Pastel Pink', fr: 'Rose Pastel', ja: 'サクラピンク', cn: '樱花粉' },
    kaliplar: ['sakura', 'pastel pembe', 'pastel pink', 'baby pink', 'light pink', 'blush', 'rose clair', 'hellrosa', 'サクラピンク', 'パステルピンク'],
  },
  {
    kod: 'fusya',
    hex: '#C92B7B',
    ad: { tr: 'Fuşya / Magenta', en: 'Magenta / Fuchsia', fr: 'Fuchsia / Magenta', ja: 'マゼンタ', cn: '洋红 / 玫红' },
    kaliplar: ['fusya', 'fuchsia', 'magenta', 'hot pink', 'neon pink', 'マゼンタ'],
  },
  {
    kod: 'pembe',
    hex: '#E66397',
    ad: { tr: 'Pembe', en: 'Pink', fr: 'Rose', ja: 'ピンク', cn: '粉色' },
    kaliplar: ['pembe', 'pink', 'rosa', 'rose', 'ピンク'],
  },
  {
    kod: 'bordo',
    hex: '#6E1E2A',
    ad: { tr: 'Bordo / Vişne', en: 'Burgundy / Wine Red', fr: 'Bordeaux', ja: 'ワインレッド', cn: '酒红色' },
    kaliplar: ['bordo', 'visne', 'burgundy', 'bordeaux', 'wine red', 'maroon', 'crimson', 'dark red', 'dunkelrot', 'cherry red', 'ワインレッド', 'ボルドー'],
  },
  {
    kod: 'mercan',
    hex: '#E8735F',
    ad: { tr: 'Mercan / Somon', en: 'Coral / Salmon', fr: 'Corail / Saumon', ja: 'コーラル / サーモン', cn: '珊瑚橙 / 鲑鱼粉' },
    kaliplar: ['mercan', 'somon', 'coral', 'salmon', 'corail', 'saumon', 'watermelon', 'コーラル', 'サーモン'],
  },
  {
    kod: 'kirmizi',
    hex: '#C8232C',
    ad: { tr: 'Kırmızı', en: 'Fire Red', fr: 'Rouge', ja: 'レッド（赤）', cn: '正红色' },
    kaliplar: ['kirmizi', 'fire engine red', 'scarlet', 'red', 'rot', 'rouge', 'レッド', '赤色'],
  },
  {
    kod: 'turuncu',
    hex: '#EA6A1F',
    ad: { tr: 'Turuncu', en: 'Mandarin / Orange', fr: 'Orange', ja: 'オレンジ', cn: '橙色' },
    kaliplar: ['turuncu', 'mandarin', 'pumpkin', 'tangerine', 'orange', 'オレンジ', '橙色'],
  },
  {
    kod: 'hardal',
    hex: '#D19B26',
    ad: { tr: 'Hardal / Kehribar', en: 'Mustard / Amber', fr: 'Moutarde / Ambre', ja: 'マスタード / アンバー', cn: '芥末黄 / 琥珀色' },
    kaliplar: ['hardal', 'mustard', 'moutarde', 'amber', 'ochre', 'sunflower', 'マスタード'],
  },
  {
    kod: 'sari',
    hex: '#F0C829',
    ad: { tr: 'Sarı', en: 'Lemon Yellow', fr: 'Jaune', ja: 'イエロー（黄）', cn: '柠檬黄' },
    kaliplar: ['sari', 'lemon yellow', 'yellow', 'gelb', 'jaune', 'イエロー', '黄色'],
  },
  {
    kod: 'yesil',
    hex: '#2E8B49',
    ad: { tr: 'Yeşil', en: 'Green', fr: 'Vert', ja: 'グリーン（緑）', cn: '绿色' },
    kaliplar: ['yesil', 'green', 'grun', 'gruen', 'vert', 'verte', 'グリーン', '緑色'],
  },
  {
    kod: 'mermer',
    hex: '#D8D7D2',
    ad: { tr: 'Mermer / Taş', en: 'Marble / Stone', fr: 'Marbre / Pierre', ja: 'マーブル（大理石）', cn: '大理石 / 岩石纹' },
    kaliplar: ['mermer', 'marble', 'marbre', 'marmor', 'tas rengi', 'stone', 'granit', 'granite', 'rock', 'cement', 'マーブル', '大理石'],
  },
  {
    kod: 'ahsap-acik',
    hex: '#CFAF82',
    ad: { tr: 'Açık Ahşap / Huş', en: 'Birch / Light Wood', fr: 'Bois Clair / Bouleau', ja: 'ライトウッド（木目）', cn: '浅木色 / 白桦木' },
    kaliplar: ['birch', 'birke', 'bamboo wood', 'pine', 'light wood', 'bouleau', 'ahsap', 'wood', 'bois', 'holz', 'ウッド', '木目'],
  },
  {
    kod: 'gri',
    hex: '#8C929B',
    ad: { tr: 'Kül Gri', en: 'Neutral Grey', fr: 'Gris', ja: 'グレー（灰）', cn: '中性灰' },
    kaliplar: ['gri', 'grey', 'gray', 'grau', 'gris', 'grise', 'グレー', 'グレイ', '灰色'],
  },
  {
    kod: 'siyah',
    hex: '#17181A',
    ad: { tr: 'Jet Siyah', en: 'Jet Black', fr: 'Noir', ja: 'ブラック（黒）', cn: '纯黑色' },
    kaliplar: ['jet black', 'siyah', 'black', 'schwarz', 'noir', 'noire', 'ブラック', '黒色'],
  },
  {
    kod: 'beyaz',
    hex: '#F5F6F8',
    ad: { tr: 'Soğuk Beyaz', en: 'Pure / Cold White', fr: 'Blanc Pur', ja: 'ホワイト（白）', cn: '冷白 / 纯白色' },
    kaliplar: ['cold white', 'cool white', 'pure white', 'polar white', 'beyaz', 'white', 'weiss', 'blanc', 'blanche', 'ホワイト', '白色'],
  },
  {
    kod: 'seffaf',
    hex: '#DCE8EE',
    ad: { tr: 'Şeffaf / Naturel', en: 'Translucent / Natural', fr: 'Transparent / Naturel', ja: 'クリア / ナチュラル', cn: '透明 / 本色' },
    kaliplar: ['seffaf', 'transparan', 'transparent', 'transparente', 'translucent', 'translucide', 'clear', 'naturel', 'natural', 'natur', 'クリア', '透明', 'ナチュラル'],
  },
].map((ton) => Object.freeze({
  ...ton,
  lab: Object.freeze(hexToLab(ton.hex)),
})));

const TON_HARITASI = new Map(FILAMENT_TONLARI.map((t) => [t.kod, t]));

/** Arayüzde tek tıkla seçilebilen 16 küratörlü atölye ve figür rengi. */
export const HAZIR_ATOLYE_PALETI = Object.freeze([
  { kod: 'haki', hex: '#556246', onerilenDoku: 'matte', etiket: { tr: 'Mat Haki Yeşil', en: 'Matte Olive', fr: 'Kaki Mat', ja: 'マットカーキ', ru: 'Матовый хаки', it: 'Verde Oliva Opaco', cn: '哑光军绿' } },
  { kod: 'ipek-altin', hex: '#D4AF37', onerilenDoku: 'silk', etiket: { tr: 'İpek Altın', en: 'Silk Gold', fr: 'Or Soie', ja: 'シルクゴールド', ru: 'Шёлковое золото', it: 'Oro Seta', cn: '丝绸金' } },
  { kod: 'ten', hex: '#E4B393', onerilenDoku: 'matte', etiket: { tr: 'Ten Rengi', en: 'Skin Tone', fr: 'Teinte Chair', ja: 'スキン（肌色）', ru: 'Телесный', it: 'Colore Pelle', cn: '肤色' } },
  { kod: 'antrasit', hex: '#2E3238', onerilenDoku: 'matte', etiket: { tr: 'Bambu Antrasit', en: 'Charcoal', fr: 'Anthracite', ja: 'チャコール', ru: 'Антрацит', it: 'Antracite', cn: '炭灰' } },
  { kod: 'kirik-beyaz', hex: '#EFECE4', onerilenDoku: 'tumu', etiket: { tr: 'Kemik / Lithophane', en: 'Bone White', fr: 'Blanc Ivoire', ja: 'ボーンホワイト', ru: 'Слоновая кость', it: 'Bianco Avorio', cn: '象牙白' } },
  { kod: 'siyah', hex: '#17181A', onerilenDoku: 'tumu', etiket: { tr: 'Jet Siyah', en: 'Jet Black', fr: 'Noir Pur', ja: 'ジェットブラック', ru: 'Глубокий чёрный', it: 'Nero Intenso', cn: '纯黑' } },
  { kod: 'beyaz', hex: '#F5F6F8', onerilenDoku: 'tumu', etiket: { tr: 'Soğuk Beyaz', en: 'Pure White', fr: 'Blanc Pur', ja: 'ピュアホワイト', ru: 'Чистый белый', it: 'Bianco Puro', cn: '纯白' } },
  { kod: 'acik-gri', hex: '#C4C9D0', onerilenDoku: 'tumu', etiket: { tr: 'Gümüş / Açık Gri', en: 'Silver Grey', fr: 'Gris Argent', ja: 'シルバーグレー', ru: 'Серебристо-серый', it: 'Grigio Argento', cn: '银灰' } },
  { kod: 'bakir', hex: '#B86B43', onerilenDoku: 'silk', etiket: { tr: 'İpek Bakır', en: 'Silk Copper', fr: 'Cuivre Soie', ja: 'シルクカッパー', ru: 'Шёлковая медь', it: 'Rame Seta', cn: '丝绸古铜' } },
  { kod: 'kiremit', hex: '#B85A3A', onerilenDoku: 'matte', etiket: { tr: 'Kiremit / Terracotta', en: 'Terracotta', fr: 'Terre Cuite', ja: 'テラコッタ', ru: 'Терракотовый', it: 'Terracotta', cn: '陶土红' } },
  { kod: 'kirmizi', hex: '#C8232C', onerilenDoku: 'tumu', etiket: { tr: 'İtfaiye Kırmızısı', en: 'Fire Red', fr: 'Rouge Vif', ja: 'ファイアレッド', ru: 'Ярко-красный', it: 'Rosso Fuoco', cn: '正红' } },
  { kod: 'turuncu', hex: '#EA6A1F', onerilenDoku: 'tumu', etiket: { tr: 'Atölye Turuncusu', en: 'Workshop Orange', fr: 'Orange Atelier', ja: 'オレンジ', ru: 'Оранжевый', it: 'Arancione', cn: '活力橙' } },
  { kod: 'sari', hex: '#F0C829', onerilenDoku: 'tumu', etiket: { tr: 'Limon Sarısı', en: 'Lemon Yellow', fr: 'Jaune Citron', ja: 'レモンイエロー', ru: 'Лимонно-жёлтый', it: 'Giallo Limone', cn: '柠檬黄' } },
  { kod: 'adacayi', hex: '#8FA68E', onerilenDoku: 'matte', etiket: { tr: 'Adaçayı Yeşili', en: 'Sage Green', fr: 'Vert Sauge', ja: 'セージグリーン', ru: 'Шалфейно-зелёный', it: 'Verde Salvia', cn: '鼠尾草绿' } },
  { kod: 'lacivert', hex: '#1F3158', onerilenDoku: 'tumu', etiket: { tr: 'Gece Laciverti', en: 'Midnight Navy', fr: 'Bleu Marine', ja: 'ネイビー', ru: 'Тёмно-синий', it: 'Blu Notte', cn: '深海蓝' } },
  { kod: 'buz-mavisi', hex: '#7EBCE8', onerilenDoku: 'tumu', etiket: { tr: 'Buz Mavisi', en: 'Ice Blue', fr: 'Bleu Glace', ja: 'アイスブルー', ru: 'Ледяной голубой', it: 'Azzurro Ghiaccio', cn: '冰川蓝' } },
  { kod: 'lavanta', hex: '#A98FD8', onerilenDoku: 'matte', etiket: { tr: 'Lavanta', en: 'Lavender', fr: 'Lavande', ja: 'ラベンダー', ru: 'Лавандовый', it: 'Lavanda', cn: '薰衣草紫' } },
  { kod: 'pastel-pembe', hex: '#F2B6C6', onerilenDoku: 'matte', etiket: { tr: 'Sakura Pembe', en: 'Sakura Pink', fr: 'Rose Sakura', ja: 'サクラピンク', ru: 'Розовая сакура', it: 'Rosa Sakura', cn: '樱花粉' } },
  { kod: 'mermer', hex: '#D8D7D2', onerilenDoku: 'marble_wood', etiket: { tr: 'Mermer Dokulu', en: 'Marble', fr: 'Marbre', ja: 'マーブル', ru: 'Мраморный', it: 'Effetto Marmo', cn: '大理石纹' } },
  { kod: 'ahsap-acik', hex: '#CFAF82', onerilenDoku: 'marble_wood', etiket: { tr: 'Huş Ahşap', en: 'Birch Wood', fr: 'Bois Bouleau', ja: 'ウッド（木目）', ru: 'Дерево (берёза)', it: 'Legno Betulla', cn: '木纹色' } },
]);

/** Verilen herhangi bir #HEX rengine en yakın kalibre filament ton adını döndürür. */
export function enYakinFilamentTonu(hex, dil = 'tr') {
  const lab = hexToLab(hex);
  if (!lab) return null;
  let enIyi = null;
  let enKucuk = Infinity;
  for (const ton of FILAMENT_TONLARI) {
    const d = deltaE2000(lab, ton.lab);
    if (d < enKucuk) {
      enKucuk = d;
      enIyi = ton;
    }
  }
  if (!enIyi) return null;
  return {
    kod: enIyi.kod,
    hex: enIyi.hex,
    ad: enIyi.ad[dil] || enIyi.ad.en,
    deltaE: Math.round(enKucuk * 10) / 10,
  };
}

/* ========================================================================== */
/* 3) Başlık + URL'den Gerçek Filament, Malzeme, Doku & Renk Çıkarımı         */
/* ========================================================================== */

function metinDuzlestir(ham) {
  return toLowerTr(decodeEntities(String(ham || '')))
    .replace(/ı/g, 'i')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/ä/g, 'ae')
    .replace(/ß/g, 'ss')
    .replace(/[éèêë]/g, 'e')
    .replace(/[àâ]/g, 'a')
    .replace(/[îï]/g, 'i')
    .replace(/[ô]/g, 'o')
    .replace(/[ùû]/g, 'u')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

const FILAMENT_KABUL_RE = /\b(filament|bobine|spool|pla\+?|htpla|epla|xpla|polyterra|polylite|panchroma|prusament|petg|tpu|tpe|abs\+?|asa)\b|フィラメント|филамент|пластик\s+для\s+3d|катушк/i;
const FILAMENT_RED_RE = /\b(yazici|yazıcı|printer|imprimante|tarayici|tarayıcı|scanner|lazer|laser|gravur|gravür|recine|reçine|resin|resine|plaka|cover\s*plate|build\s*plate|pei|peo|pey|tabla|board|anakart|motherboard|toolhead|hotend|nozzle|nozul|extruder|buffer|cutter|sensor|sensör|dryer|kurutucu|ptfe|teflon|rulman|bearing|belt|kayis|kayış|step\s*motor|fan|blower|gift\s*card|hediye\s*ceki|hediye\s*çeki|shipping\s*insurance|safeguard|tungsten|carbide|lathe|voron|kabelbaum|platine|run[\s-]*out|components\s*kit|puck\s*light|piano\s*box|wireless\s*mouse|spool\s*holder|makara\s*tutucu|filament\s*tube|filament\s*hub|outlet|teshir|teşhir|refurbished|kusurlu|sample\s*coil|sample\s*pack|numune|echantillon|échantillon)\b|プリンタ|レジン|ノズル|ホットエンド|バッファー|カッター|センサー|ドライヤー|プレート|принтер|фотополимер|смола|сопло|хотэнд|экструдер|сушилка/i;
const COKLU_TOPTAN_RE = /\b(?:moq\s*:\s*\d+|10\s*rolls|10\s*pack|20\s*kg|10\s*kg|5\s*パック|10\s*set|(?:25|50|100)\s*g(?:r|ram)?)\b/i;
const MINI_MAKARA_RE = /\b(?:200|250|300|330|350)\s*g(?:r|ram)?\b|\b0[.,]25\s*kg\b/i;

export function gercekFilamentMi(baslik, urunUrl = '', fiyat = 0, paraBirimi = 'TRY') {
  const temiz = decodeEntities(String(baslik || '')).trim();
  if (temiz.length < 4) return false;
  if (!FILAMENT_KABUL_RE.test(temiz)) return false;
  if (FILAMENT_RED_RE.test(temiz)) return false;
  if (COKLU_TOPTAN_RE.test(temiz)) return false;
  if (/(?:^|[-_/])(?:outlet|teshir|refurbished|open-box)(?:$|[-_/])/i.test(String(urunUrl || ''))) return false;

  const n = Number(fiyat);
  if (!Number.isFinite(n) || n <= 0) return false;
  if (paraBirimi === 'TRY' && (n < 110 || n > 6500)) return false;
  if (paraBirimi === 'USD' && (n < 3.5 || n > 240)) return false;
  if (paraBirimi === 'EUR' && (n < 3.5 || n > 240)) return false;
  if (paraBirimi === 'JPY' && (n < 600 || n > 38000)) return false;
  if (paraBirimi === 'RUB' && (n < 300 || n > 25000)) return false;
  if (paraBirimi === 'CNY' && (n < 20 || n > 1800)) return false;
  return true;
}

export function malzemeAlgila(baslik, urunUrl = '') {
  const birlesik = `${decodeEntities(String(baslik || ''))} ${String(urunUrl || '')}`.toLowerCase();
  if (/\b(petg|pet-g|pctg)\b/.test(birlesik)) return 'petg';
  if (/\b(tpu|tpe|flex|flexible)\b/.test(birlesik)) return 'tpu';
  if (/\b(asa)\b/.test(birlesik)) return 'asa';
  if (/\b(abs)\b/.test(birlesik)) return 'abs';
  if (/\b(pla|htpla|epla|xpla|polyterra|panchroma|lw-pla)\b/.test(birlesik)) return 'pla';
  return 'diger';
}

export function dokuAlgila(baslik, urunUrl = '') {
  const ham = `${decodeEntities(String(baslik || ''))} ${String(urunUrl || '')}`;
  const duz = metinDuzlestir(ham);
  const pad = ` ${duz} `;

  if (/\b(marble|mermer|marbre|marmor|rock|stone|granite|granit|wood|ahsap|bois|holz|birch|birke|walnut|ceviz|bamboo)\b/.test(pad)
    || /マーブル|ウッド|木目/.test(ham)) {
    return 'marble_wood';
  }
  if (/\b(silk|ipek|soie|seide|metallic|metalik|dual color|tri color|bicolor|tricolor|rainbow|chameleon|magic)\b/.test(pad)
    || /シルク|メタリック/.test(ham)) {
    return 'silk';
  }
  if (/\b(matte|matt|mat|polyterra|panchroma|pastel|satin)\b/.test(pad)
    || /マット/.test(ham)) {
    return 'matte';
  }
  if (/\b(transparent|translucent|translucide|seffaf|transparan|clear|glass)\b/.test(pad)
    || /クリア|透明/.test(ham)) {
    return 'translucent';
  }
  if (/\b(cf|carbon|karbon|gf|glass fiber|glow|fosfor|fosforlu|luminous|noctilucent|glitter|simli|sparkle|galaxy|twinkling)\b/.test(pad)
    || /カーボン|蓄光|グリッター/.test(ham)) {
    return 'cf_glow';
  }
  return 'standart';
}

function metindenTonBul(hamMetin) {
  if (!hamMetin) return null;
  const duz = ` ${metinDuzlestir(hamMetin)} `;
  // Çok renkli belirsiz paketleri tek bir renge atama
  if (/\b(cok renkli|multicolor|multi color|random color|rastgele|assorted|mixable)\b/.test(duz)) {
    return null;
  }
  for (const ton of FILAMENT_TONLARI) {
    for (const kalip of ton.kaliplar) {
      if (/[^\x00-\x7F]/.test(kalip)) {
        if (hamMetin.includes(kalip)) return ton;
      } else if (duz.includes(` ${kalip} `)) {
        return ton;
      } else if (!kalip.includes(' ') && kalip.length >= 4) {
        // Almanca/Türkçe bitişik veya iyelik ekli yazımlar ("grasgrun", "mavisi", "yesili")
        for (const ek of ['i', 'u', 'si', 'su', 'yi']) {
          if (duz.includes(` ${kalip}${ek} `)) return ton;
        }
      }
    }
  }
  // Japonca tek karakterli temel renkler (黒, 白, 赤, 青, 緑, 黄, 紫, 茶, 灰, 桃, 紺, 金, 銀)
  const tekKanji = [
    ['黒', 'siyah'], ['白', 'beyaz'], ['赤', 'kirmizi'], ['青', 'mavi'],
    ['緑', 'yesil'], ['黄', 'sari'], ['紫', 'mor'], ['茶', 'kahverengi'], ['灰', 'gri'],
    ['桃', 'pembe'], ['紺', 'lacivert'], ['金', 'ipek-altin'], ['銀', 'acik-gri'],
  ];
  for (const [kanji, kod] of tekKanji) {
    if (new RegExp(`(?:^|[^\\p{Script=Han}])${kanji}(?:色)?(?=$|[^\\p{Script=Han}])`, 'u').test(hamMetin)) {
      return TON_HARITASI.get(kod) || null;
    }
  }
  return null;
}

/** Ürün başlığından, URL slug sonundan veya görsel dosya adından kalibre filament rengini bulur; belirsizse null döner. */
export function filamentRengiAlgila(baslik, urunUrl = '', gorselUrl = '') {
  const temizBaslik = decodeEntities(String(baslik || ''));
  const basliktan = metindenTonBul(temizBaslik);
  if (basliktan) return basliktan;

  if (urunUrl) {
    try {
      const u = new URL(urunUrl);
      const sonParca = decodeURIComponent(u.pathname.split('/').filter(Boolean).pop() || '');
      // Genel "colored-1kg" gibi çok varyantlı tek sayfaları ele
      if (!/\bcolored\b/i.test(sonParca)) {
        const urlTon = metindenTonBul(sonParca.replace(/[-_]+/g, ' '));
        if (urlTon) return urlTon;
      }
    } catch {
      /* geçersiz URL */
    }
  }

  // Çok renkli/paket ilanları dosya adından tek renge zorlama
  if (gorselUrl && !/\b(rainbow|gokkusagi|gökkuşağı|multicolor|colorshift|paket|seti|bundle|combo|pack)\b/i.test(temizBaslik)) {
    try {
      const gu = new URL(gorselUrl);
      const dosya = decodeURIComponent(gu.pathname.split('/').filter(Boolean).pop() || '')
        .replace(/\.[a-z0-9]{2,5}$/i, '');
      if (dosya.length >= 3 && !/^(?:image|img|photo|pic|product|urun|default|placeholder|noimage|thumb|banner|logo)(?:[-_]\d+)*$/i.test(dosya)) {
        const temizDosya = dosya
          .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, ' ')
          .replace(/\b[0-9a-f]{10,}\b/gi, ' ')
          .replace(/[-_+.]+/g, ' ')
          .trim();
        if (temizDosya.length >= 3) {
          const dosyaTon = metindenTonBul(temizDosya);
          if (dosyaTon) return dosyaTon;
        }
      }
    } catch {
      /* geçersiz görsel URL */
    }
  }
  return null;
}

/* ========================================================================== */
/* 4) Canlı Mağaza Havuzu & Kargo Dahil Sıralama Motoru                       */
/* ========================================================================== */

function siteGorunenAdi(siteId) {
  const a = siteId ? adapterById(siteId) : null;
  return a?.name || siteId || 'Mağaza';
}

function marketFilamentHavuzu(market = 'tr', { taze = false } = {}) {
  const etkinMarket = normalizeMarket(market);
  const beklenenPara = PAZARLAR[etkinMarket]?.currency || 'TRY';
  const simdi = Date.now();
  const mevcut = _havuzOnbellek.get(etkinMarket);
  if (!taze && mevcut && (simdi - mevcut.ts) < HAVUZ_TTL_MS) {
    return mevcut.havuz;
  }

  const izinliSiteler = taramaMarketSiteIds(etkinMarket);
  const afiliyeAyar = afiliyeAyarlari();
  const gorselRenkHaritasi = gorselRenkTopluOku();
  const dil = etkinMarket === 'tr' ? 'tr' : (etkinMarket === 'jp' ? 'ja' : (etkinMarket === 'ru' ? 'ru' : (etkinMarket === 'it' ? 'it' : (etkinMarket === 'cn' ? 'cn' : 'en'))));
  const tekilAnahtar = new Set();
  const havuz = [];

  const kayitEkle = ({ siteId, hamUrl, baslik, marka, urunFiyati, gorsel, guncellemeTs }) => {
    if (!siteId || !hamUrl) return;
    const temizBaslik = decodeEntities(String(baslik || '')).replace(/\s+/g, ' ').trim();
    if (!gercekFilamentMi(temizBaslik, hamUrl, urunFiyati, beklenenPara)) return;

    let renkKaynagi = 'metin';
    let ton = filamentRengiAlgila(temizBaslik, hamUrl, gorsel);
    let ozelHex = null;
    if (!ton && gorsel) {
      const gKayit = gorselRenkHaritasi.get(gorsel);
      const gTon = gKayit?.tonKod ? TON_HARITASI.get(gKayit.tonKod) : null;
      if (gTon && (gKayit.guven == null || gKayit.guven >= 0.50)) {
        ton = gTon;
        ozelHex = gKayit.rgbHex || gTon.hex;
        renkKaynagi = gKayit.kaynak || 'gorsel';
      }
    }
    if (!ton) return;

    const anahtar = `${siteId}::${hamUrl}`;
    if (tekilAnahtar.has(anahtar)) return;
    tekilAnahtar.add(anahtar);

    const malzeme = malzemeAlgila(temizBaslik, hamUrl);
    if (malzeme === 'diger') return;
    const doku = dokuAlgila(temizBaslik, hamUrl);
    const kargoHesap = kargoDahilTeklifHesapla(siteId, Number(urunFiyati));
    const netToplam = Number(kargoHesap.fiyat) || Number(urunFiyati);

    let birimKgFiyat = null;
    try {
      const bf = birimFiyatHesapla(temizBaslik, netToplam);
      if (bf && bf.birim === 'kg' && Number.isFinite(bf.birimFiyat) && bf.birimFiyat > 0) {
        birimKgFiyat = Math.round(bf.birimFiyat * 100) / 100;
      }
    } catch { /* opsiyonel */ }

    let url = hamUrl;
    try { url = afiliyeLink(siteId, hamUrl, afiliyeAyar) || hamUrl; } catch { url = hamUrl; }
    const kupon = magazaIndirimKodu(siteId, dil, hamUrl);
    const miniMakara = MINI_MAKARA_RE.test(temizBaslik);
    // 2kg/3kg büyük makaraların 1kg makaralarla adil kıyaslanması için kıyas fiyatı
    const kiyasFiyat = (birimKgFiyat && birimKgFiyat < netToplam * 0.72) ? birimKgFiyat : Math.round(netToplam * 100) / 100;

    havuz.push({
      siteId,
      site: siteGorunenAdi(siteId),
      baslik: temizBaslik,
      marka: marka ? decodeEntities(String(marka)).trim() : null,
      malzeme,
      doku,
      miniMakara,
      tonKod: ton.kod,
      tonHex: ozelHex || ton.hex,
      tonAd: ton.ad,
      tonLab: (ozelHex && hexToLab(ozelHex)) || ton.lab,
      renkKaynagi,
      urunFiyati: Math.round(Number(urunFiyati) * 100) / 100,
      toplamFiyat: Math.round(netToplam * 100) / 100,
      kiyasFiyat,
      kargoUcret: Number(kargoHesap.kargoUcret || 0),
      kargoDahil: Boolean(kargoHesap.kargoDahil),
      kargoMetni: kargoHesap.kargo || '',
      birimKgFiyat,
      paraBirimi: beklenenPara,
      gorsel: gorsel && /^https?:\/\//i.test(gorsel) ? gorsel : null,
      url,
      hamUrl,
      kuponKodu: kupon?.kod || null,
      kuponOran: kupon?.oran || null,
      guncellemeTs: Number(guncellemeTs) || null,
    });
  };

  // 1) Katalog beslemeleri (Shopify, WooCommerce, XML — binlerce stoklu varyant)
  try {
    const db = dbBaglantisi();
    const minFiyat = etkinMarket === 'tr' ? 110 : (etkinMarket === 'jp' ? 600 : (etkinMarket === 'ru' ? 300 : (etkinMarket === 'cn' ? 20 : 3.5)));
    const siteDizisi = [...izinliSiteler];
    let rows = [];
    if (etkinMarket === 'tr') {
      const ph = siteDizisi.length ? siteDizisi.map(() => '?').join(',') : "''";
      rows = db.prepare(`
        SELECT siteId, urunUrl, baslik, marka, fiyat, paraBirimi, gorselUrl, guncellemeTs
        FROM katalog_urunleri
        WHERE stokta = 1 AND fiyat >= ?
          AND (paraBirimi = 'TRY' OR siteId IN (${ph}))
        ORDER BY guncellemeTs DESC
      `).all(minFiyat, ...siteDizisi);
    } else if (siteDizisi.length > 0) {
      const ph = siteDizisi.map(() => '?').join(',');
      rows = db.prepare(`
        SELECT siteId, urunUrl, baslik, marka, fiyat, paraBirimi, gorselUrl, guncellemeTs
        FROM katalog_urunleri
        WHERE stokta = 1 AND fiyat >= ?
          AND siteId IN (${ph})
          AND (paraBirimi IS NULL OR paraBirimi = ?)
        ORDER BY guncellemeTs DESC
      `).all(minFiyat, ...siteDizisi, beklenenPara);
    }

    for (const r of rows) {
      if (etkinMarket === 'tr' && r.siteId) {
        const a = adapterById(r.siteId);
        if (a && adapterMarket(a) !== 'tr') continue;
      }
      kayitEkle({
        siteId: r.siteId,
        hamUrl: r.urunUrl,
        baslik: r.baslik,
        marka: r.marka,
        urunFiyati: r.fiyat,
        gorsel: r.gorselUrl,
        guncellemeTs: r.guncellemeTs,
      });
    }
  } catch {
    /* DB okunamazsa radar yedeğine geç */
  }

  // 2) Otonom Radar + Anlık Önbellek çoklu mağaza teklifleri (Trendyol, Hepsiburada, Robotistan, Robo90 vb.)
  try {
    const radarKayitlar = katalogGetir({ sadeceAktif: true });
    for (const k of radarKayitlar) {
      const kMarket = k.market ? normalizeMarket(k.market) : 'tr';
      if (kMarket !== etkinMarket) continue;

      let snap = null;
      try {
        snap = (k.url ? anlikAl(k.url, { maxYasMs: BAYAT_SWR_MAX_YAS_MS }) : null)
          || sorgudanAnlikAl(k.sorgu || k.ad, { maxYasMs: BAYAT_SWR_MAX_YAS_MS });
      } catch { snap = null; }

      const snapSonuclar = Array.isArray(snap?.payload?.sonuclar) ? snap.payload.sonuclar : [];
      for (const s of snapSonuclar) {
        if (!s || s.stokta === false || !(Number(s.fiyat) > 0) || !s.siteId || !s.url) continue;
        if (etkinMarket === 'tr') {
          const a = adapterById(s.siteId);
          if (a && adapterMarket(a) !== 'tr') continue;
        } else if (!izinliSiteler.has(s.siteId)) {
          continue;
        }
        kayitEkle({
          siteId: s.siteId,
          hamUrl: s.url,
          baslik: s.baslik || k.ad,
          marka: s.marka || snap?.payload?.kaynak?.brand || null,
          urunFiyati: s.urunFiyati || s.fiyat,
          gorsel: s.gorsel || snap?.payload?.kaynak?.image || null,
          guncellemeTs: snap?.ts || null,
        });
      }

      const d = radarDurumVerisi(k.id);
      if (d && d.stokta && Number(d.fiyat) > 0) {
        const hamUrl = d.hamUrl || d.afiliyeUrl || k.url;
        if (d.siteId && hamUrl) {
          kayitEkle({
            siteId: d.siteId,
            hamUrl,
            baslik: k.ad,
            marka: null,
            urunFiyati: d.fiyat,
            gorsel: null,
            guncellemeTs: d.ts,
          });
        }
      }
    }
  } catch {
    /* opsiyonel */
  }

  _havuzOnbellek.set(etkinMarket, { ts: simdi, havuz });
  return havuz;
}

export function renkHavuzOnbelleginiTemizle() {
  _havuzOnbellek.clear();
}

/**
 * Hedef #HEX rengi, malzeme ve doku tercihine göre en yakın stoklu filamentleri
 * kargo dahil en ucuzdan (veya en yakın tondan) sıralar.
 */
export function filamentRenkEslestir({
  hex = '#556246',
  malzeme = 'tumu',
  doku = 'tumu',
  siralama = 'fiyat',
  market = 'tr',
  dil = 'tr',
  limit = 36,
  maxDeltaE = 26,
  taze = false,
} = {}) {
  const temizHex = hexNormalize(hex) || '#556246';
  const hedefLab = hexToLab(temizHex);
  const etkinMarket = normalizeMarket(market);
  const etkinDil = ['tr', 'en', 'fr', 'ja', 'ru', 'it', 'cn'].includes(dil) ? dil : 'tr';
  const ustLimit = Math.max(1, Math.min(80, Number(limit) || 36));
  const esik = Math.max(8, Math.min(45, Number(maxDeltaE) || 26));

  const havuz = marketFilamentHavuzu(etkinMarket, { taze });
  const magazaKumesi = new Set(havuz.map((x) => x.siteId));

  const malzemeFiltreli = havuz.filter((u) => {
    if (!malzeme || malzeme === 'tumu') return true;
    if (malzeme === 'abs_asa') return u.malzeme === 'abs' || u.malzeme === 'asa';
    return u.malzeme === malzeme;
  });

  const dokuFiltreli = malzemeFiltreli.filter((u) => {
    if (!doku || doku === 'tumu') return true;
    return u.doku === doku;
  });

  const havuzuPuanla = (liste) => {
    const out = [];
    for (const u of liste) {
      const de = deltaE2000(hedefLab, u.tonLab);
      if (de > esik) continue;
      const uyum = renkUyumPuani(de);
      // 4 algısal ton kademesi: 0 = Birebir Ton (≤4.5), 1 = Çok Yakın (≤11.5), 2 = Yakın (≤18.5), 3 = Komşu Aile (≤26)
      const tonKademesi = de <= 4.5 ? 0 : (de <= 11.5 ? 1 : (de <= 18.5 ? 2 : 3));
      const dokuTam = !doku || doku === 'tumu' || u.doku === doku;
      out.push({
        siteId: u.siteId,
        site: u.site,
        baslik: u.baslik,
        marka: u.marka,
        malzeme: u.malzeme,
        doku: u.doku,
        dokuTam,
        miniMakara: u.miniMakara,
        tonKod: u.tonKod,
        tonHex: u.tonHex,
        tonAd: u.tonAd[etkinDil] || u.tonAd.en,
        deltaE: Math.round(de * 10) / 10,
        uyumYuzde: uyum,
        tonKademesi,
        urunFiyati: u.urunFiyati,
        toplamFiyat: u.toplamFiyat,
        kiyasFiyat: u.kiyasFiyat,
        kargoUcret: u.kargoUcret,
        kargoDahil: u.kargoDahil,
        kargoMetni: u.kargoMetni,
        birimKgFiyat: u.birimKgFiyat,
        paraBirimi: u.paraBirimi,
        gorsel: u.gorsel,
        url: u.url,
        hamUrl: u.hamUrl,
        kuponKodu: u.kuponKodu,
        kuponOran: u.kuponOran,
        guncellemeTs: u.guncellemeTs,
      });
    }
    return out;
  };

  let puanlilar = havuzuPuanla(dokuFiltreli);
  let dokuGevsetildi = false;
  if (doku && doku !== 'tumu' && puanlilar.length === 0 && malzemeFiltreli.length > dokuFiltreli.length) {
    puanlilar = havuzuPuanla(malzemeFiltreli);
    dokuGevsetildi = puanlilar.length > 0;
  }

  puanlilar.sort((a, b) => {
    if (a.dokuTam !== b.dokuTam) return a.dokuTam ? -1 : 1;
    if (a.miniMakara !== b.miniMakara) return a.miniMakara ? 1 : -1;
    if (siralama === 'ton') {
      if (a.deltaE !== b.deltaE) return a.deltaE - b.deltaE;
      return a.kiyasFiyat - b.kiyasFiyat;
    }
    if (a.tonKademesi !== b.tonKademesi) return a.tonKademesi - b.tonKademesi;
    if (a.kiyasFiyat !== b.kiyasFiyat) return a.kiyasFiyat - b.kiyasFiyat;
    return a.deltaE - b.deltaE;
  });

  const yakinTon = enYakinFilamentTonu(temizHex, etkinDil);
  const sonuclar = puanlilar.slice(0, ustLimit);
  const eslesenMagazaSayisi = new Set(puanlilar.map((x) => x.siteId)).size;

  // Canlı mağaza tarama yedeği için temiz arama sorgusu (nadir bir tonda tüm 60+ adaptörü tetiklemek isteyenler için)
  const malzemeEtiketi = malzeme === 'petg' ? 'PETG' : (malzeme === 'tpu' ? 'TPU' : (malzeme === 'abs_asa' ? 'ASA' : 'PLA'));
  const dokuEtiketi = doku === 'silk' ? 'Silk ' : (doku === 'matte' ? 'Matte ' : '');
  const canliAramaSorgusu = `${dokuEtiketi}${malzemeEtiketi} ${yakinTon?.ad || ''} filament`.replace(/\s+/g, ' ').trim();

  return {
    ok: true,
    hedefHex: temizHex,
    yakinTon,
    market: etkinMarket,
    paraBirimi: PAZARLAR[etkinMarket]?.currency || 'TRY',
    malzeme,
    doku,
    dokuGevsetildi,
    siralama,
    havuzBoyutu: havuz.length,
    havuzMagazaSayisi: magazaKumesi.size,
    toplamEslesen: puanlilar.length,
    eslesenMagazaSayisi,
    canliAramaSorgusu,
    sonuclar,
  };
}
