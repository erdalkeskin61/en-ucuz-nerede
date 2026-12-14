/**
 * 🎉 Resmî Marka Kampanyaları & 4 Saatlik Otomatik Ülke Bazlı Rotasyon — 2026-12-08
 *
 * Her ülke/dil (`tr`, `en`, `fr`, `ja`) yalnızca kendi pazarına uygun
 * kampanyaları görür. Tüm görseller `/public` altında yerel barındırılır ve
 * her giden bağlantı `rel="noopener sponsored nofollow"` + `data-afiliye-site` taşır.
 */

export const KAMPANYA_ROTASYON_MS = 4 * 60 * 60 * 1000;

export const MESHY_XMAS_URL = 'https://meshy.sjv.io/c/8295867/4204436/54581';
export const MESHY_OYUN_URL = 'https://meshy.sjv.io/c/8295867/3948820/54581?u=https%3A%2F%2Fwww.meshy.ai%2F%3Futm_source%3Dimpact%26utm_medium%3Daffiliate&ccid=13675&postid=13675-253179-340373&sowid=253179&taskid=340373';
export const MESHY_XMAS_KODU = 'XMASGIFT70';
export const MESHY_XMAS_BITIS_ISO = '2026-12-31T23:59:59Z';
export const MESHY_XMAS_BITIS_MS = Date.parse(MESHY_XMAS_BITIS_ISO);

export const MESHY_OYUN_BANNERLAR = Object.freeze({
  tr: Object.freeze({
    gorsel: '/kampanyalar/meshy-game-720-tr.png',
    alt: 'Meshy AI Noel Oyun Partisi — Ücretsiz Oynanabilir 3D Oyunlar + Meshy Pro %70 İndirim (Kod: XMASGIFT70 · 31 Aralık 2026’ya kadar)',
    not: 'Noel Oyun Partisi: Ücretsiz 3D oyunlar + Meshy Pro’da %70 indirim (Kod: XMASGIFT70)',
    kopyalaEtiket: 'Kod',
    kopyalandiMetin: 'Kopyalandı ✓',
  }),
  en: Object.freeze({
    gorsel: '/kampanyalar/meshy-game-720-en.png',
    alt: 'Meshy AI Christmas Game Party — Free Playable 3D Games + 70% OFF Meshy Pro (Code: XMASGIFT70 · Until Dec 31, 2026)',
    not: 'Christmas Game Party: Free playable 3D games + 70% off Meshy Pro (Code: XMASGIFT70)',
    kopyalaEtiket: 'Code',
    kopyalandiMetin: 'Copied ✓',
  }),
  fr: Object.freeze({
    gorsel: '/kampanyalar/meshy-game-720-fr.png',
    alt: 'Meshy AI Fête du Jeu de Noël — Jeux 3D Gratuits + -70 % sur Meshy Pro (Code : XMASGIFT70 · jusqu’au 31 déc. 2026)',
    not: 'Fête du Jeu de Noël : jeux 3D gratuits + -70 % sur Meshy Pro (Code : XMASGIFT70)',
    kopyalaEtiket: 'Code',
    kopyalandiMetin: 'Copié ✓',
  }),
  ja: Object.freeze({
    gorsel: '/kampanyalar/meshy-game-720-ja.png',
    alt: 'Meshy AI クリスマスゲームパーティー — 無料プレイ3Dゲーム + Meshy Pro 70% OFF（コード: XMASGIFT70・2026年12月31日まで）',
    not: 'クリスマスゲームパーティー：無料3Dゲーム公開中＋Meshy Pro 70% OFF（コード: XMASGIFT70）',
    kopyalaEtiket: 'コード',
    kopyalandiMetin: 'コピー済み ✓',
  }),
  ru: Object.freeze({
    gorsel: '/kampanyalar/meshy-game-720-en.png',
    alt: 'Meshy AI Christmas Game Party — Бесплатные 3D-игры + скидка 70% на Meshy Pro (Код: XMASGIFT70 · до 31 дек. 2026)',
    not: 'Новогодняя акция: бесплатные 3D-игры + скидка 70% на Meshy Pro (Код: XMASGIFT70)',
    kopyalaEtiket: 'Код',
    kopyalandiMetin: 'Скопировано ✓',
  }),
  it: Object.freeze({
    gorsel: '/kampanyalar/meshy-game-720-en.png',
    alt: 'Meshy AI Christmas Game Party — Giochi 3D gratuiti + 70% di sconto su Meshy Pro (Codice: XMASGIFT70 · fino al 31 dic 2026)',
    not: 'Speciale Natale: giochi 3D gratuiti + 70% di sconto su Meshy Pro (Codice: XMASGIFT70)',
    kopyalaEtiket: 'Codice',
    kopyalandiMetin: 'Copiato ✓',
  }),
  cn: Object.freeze({
    gorsel: '/kampanyalar/meshy-game-720-en.png',
    alt: 'Meshy AI 圣诞游戏派对 — 免费 3D 游戏 + Meshy Pro 限时 3 折（优惠码：XMASGIFT70 · 截至 2026 年 12 月 31 日）',
    not: '圣诞特别活动：免费 3D 游戏 + Meshy Pro 限时 70% 折扣（优惠码：XMASGIFT70）',
    kopyalaEtiket: '优惠码',
    kopyalandiMetin: '已复制 ✓',
  }),
});

export const MESHY_MALIYET_BANNERLAR = Object.freeze({
  tr: Object.freeze({
    gorsel: '/kampanyalar/meshy-70-tr.jpg',
    alt: 'Meshy AI — 3D Yapay Zeka Modellemede Tüm Planlarda %70 İndirim (Kod: XMASGIFT70 · 31 Aralık 2026’ya kadar)',
    not: 'İlk ay abonelikte %70 indirim (31 Aralık 2026’ya kadar geçerli)',
    kopyalaEtiket: 'Kod',
    kopyalandiMetin: 'Kopyalandı ✓',
  }),
  en: Object.freeze({
    gorsel: '/kampanyalar/meshy-70-en.jpg',
    alt: 'Meshy AI — 70% OFF All Plans AI 3D Modeling (Code: XMASGIFT70 · Valid until Dec 31, 2026)',
    not: '70% off your 1st month subscription (valid through Dec 31, 2026)',
    kopyalaEtiket: 'Code',
    kopyalandiMetin: 'Copied ✓',
  }),
  fr: Object.freeze({
    gorsel: '/kampanyalar/meshy-70-fr.jpg',
    alt: 'Meshy AI — -70 % sur tous les plans Modélisation 3D par IA (Code : XMASGIFT70 · jusqu’au 31 déc. 2026)',
    not: '-70 % sur le 1er mois d’abonnement (valable jusqu’au 31 déc. 2026)',
    kopyalaEtiket: 'Code',
    kopyalandiMetin: 'Copié ✓',
  }),
  ja: Object.freeze({
    gorsel: '/kampanyalar/meshy-70-ja.jpg',
    alt: 'Meshy AI — AI 3Dモデリング 全プラン70% OFF（コード: XMASGIFT70・2026年12月31日まで）',
    not: '初月サブスクリプション70% OFF（2026年12月31日まで有効）',
    kopyalaEtiket: 'コード',
    kopyalandiMetin: 'コピー済み ✓',
  }),
  ru: Object.freeze({
    gorsel: '/kampanyalar/meshy-70-en.jpg',
    alt: 'Meshy AI — Скидка 70% на все тарифы AI 3D-моделирования (Код: XMASGIFT70 · до 31 дек. 2026)',
    not: 'Скидка 70% на первый месяц подписки (действует до 31 дек. 2026)',
    kopyalaEtiket: 'Код',
    kopyalandiMetin: 'Скопировано ✓',
  }),
  it: Object.freeze({
    gorsel: '/kampanyalar/meshy-70-en.jpg',
    alt: 'Meshy AI — 70% di sconto su tutti i piani di modellazione 3D AI (Codice: XMASGIFT70 · fino al 31 dic 2026)',
    not: '70% di sconto sul 1° mese di abbonamento (valido fino al 31 dic 2026)',
    kopyalaEtiket: 'Codice',
    kopyalandiMetin: 'Copiato ✓',
  }),
  cn: Object.freeze({
    gorsel: '/kampanyalar/meshy-70-en.jpg',
    alt: 'Meshy AI — AI 3D 建模全方案首月 3 折（优惠码：XMASGIFT70 · 截至 2026 年 12 月 31 日）',
    not: '首月订阅立减 70%（有效期至 2026 年 12 月 31 日）',
    kopyalaEtiket: '优惠码',
    kopyalandiMetin: '已复制 ✓',
  }),
});

export const KAMPANYALAR = Object.freeze([
  {
    id: 'longer-christmas',
    sira: 1,
    marka: 'Longer',
    siteId: 'longer_us',
    bolge: 'Global / EN',
    diller: ['en'],
    tip: 'wide',
    gorsel: '/kampanyalar/longer-christmas.jpg',
    width: 1024,
    height: 535,
    url: 'https://longertechnologyhongkonglimited.pxf.io/c/8295867/4200208/52934',
    alt: 'Longer Christmas Sale — Up to $2048 Off',
  },
  {
    id: 'creality-k3-preorder',
    sira: 2,
    marka: 'Creality',
    siteId: 'creality',
    bolge: 'AU / EN',
    diller: ['en'],
    tip: 'wide',
    gorsel: '/kampanyalar/creality-k3-preorder.jpg',
    width: 800,
    height: 400,
    url: 'https://crealityofficialstore.sjv.io/c/8295867/4180653/25652',
    alt: 'Creality K3 Pre-Order — Early Bird Price $1299 AUD',
  },
  {
    id: 'elegoo-en-us-728',
    sira: 3,
    marka: 'ELEGOO',
    siteId: 'elegoo_us',
    bolge: 'US',
    diller: ['en'],
    tip: 'strip',
    gorsel: '/kampanyalar/elegoo-en-us-728.png',
    width: 728,
    height: 90,
    url: 'https://elegoo.sjv.io/c/8295867/4180642/19663',
    alt: 'ELEGOO Christmas Sale — It’s Printmas Season (US)',
  },
  {
    id: 'elegoo-fr-728',
    sira: 4,
    marka: 'ELEGOO',
    siteId: 'elegoo_eu',
    bolge: 'FR',
    diller: ['fr'],
    tip: 'strip',
    gorsel: '/kampanyalar/elegoo-fr-728.png',
    width: 728,
    height: 90,
    url: 'https://elegoo.sjv.io/c/8295867/4180514/19663',
    alt: 'ELEGOO Soldes de Noël — C’est la saison du Printmas',
  },
  {
    id: 'elegoo-eu-728',
    sira: 5,
    marka: 'ELEGOO',
    siteId: 'elegoo_eu',
    bolge: 'EU',
    diller: ['en'],
    tip: 'strip',
    gorsel: '/kampanyalar/elegoo-eu-728.png',
    width: 728,
    height: 90,
    url: 'https://elegoo.sjv.io/c/8295867/4178114/19663',
    alt: 'ELEGOO Christmas Sale — It’s Printmas Season (EU)',
  },
  {
    id: 'elegoo-jp-728',
    sira: 6,
    marka: 'ELEGOO',
    siteId: 'elegoo_jp',
    bolge: 'JP',
    diller: ['ja'],
    tip: 'strip',
    gorsel: '/kampanyalar/elegoo-jp-728.png',
    width: 728,
    height: 90,
    url: 'https://elegoo.sjv.io/c/8295867/4178096/19663',
    alt: 'ELEGOO クリスマスセール — プリントシーズン到来',
  },
  {
    id: 'elegoo-compact',
    sira: 7,
    marka: 'ELEGOO',
    siteId: 'elegoo_us',
    bolge: 'Global / EN',
    diller: ['en'],
    tip: 'compact',
    gorsel: '/kampanyalar/elegoo-180.png',
    width: 180,
    height: 150,
    url: 'https://elegoo.sjv.io/c/8295867/4178079/19663',
    alt: 'ELEGOO Christmas Sale — It’s Printmas Season',
  },
  {
    id: 'creality-mega-sale',
    sira: 8,
    marka: 'Creality',
    siteId: 'creality',
    bolge: 'Global / EN',
    diller: ['en'],
    tip: 'wide',
    gorsel: '/creality-kampanya.jpg',
    width: 800,
    height: 400,
    url: 'https://crealityofficialstore.sjv.io/c/8295867/4180641/25652',
    alt: 'Creality Christmas Mega Sale — 24 Days, 24 Surprises',
  },
  {
    id: 'meshy-70-en',
    sira: 9,
    marka: 'Meshy AI',
    siteId: 'meshy',
    bolge: 'Global / EN',
    diller: ['en'],
    tip: 'strip',
    gorsel: MESHY_MALIYET_BANNERLAR.en.gorsel,
    width: 1024,
    height: 128,
    url: MESHY_XMAS_URL,
    kuponKodu: MESHY_XMAS_KODU,
    bitisTarihi: MESHY_XMAS_BITIS_ISO,
    alt: MESHY_MALIYET_BANNERLAR.en.alt,
  },
  {
    id: 'meshy-70-fr',
    sira: 10,
    marka: 'Meshy AI',
    siteId: 'meshy',
    bolge: 'FR / EU',
    diller: ['fr'],
    tip: 'strip',
    gorsel: MESHY_MALIYET_BANNERLAR.fr.gorsel,
    width: 1024,
    height: 128,
    url: MESHY_XMAS_URL,
    kuponKodu: MESHY_XMAS_KODU,
    bitisTarihi: MESHY_XMAS_BITIS_ISO,
    alt: MESHY_MALIYET_BANNERLAR.fr.alt,
  },
  {
    id: 'meshy-70-ja',
    sira: 11,
    marka: 'Meshy AI',
    siteId: 'meshy',
    bolge: 'JP / JA',
    diller: ['ja'],
    tip: 'strip',
    gorsel: MESHY_MALIYET_BANNERLAR.ja.gorsel,
    width: 1024,
    height: 128,
    url: MESHY_XMAS_URL,
    kuponKodu: MESHY_XMAS_KODU,
    bitisTarihi: MESHY_XMAS_BITIS_ISO,
    alt: MESHY_MALIYET_BANNERLAR.ja.alt,
  },
  {
    id: 'meshy-oyun-720-en',
    sira: 12,
    marka: 'Meshy AI',
    siteId: 'meshy',
    bolge: 'Global / EN',
    diller: ['en'],
    tip: 'strip',
    gorsel: MESHY_OYUN_BANNERLAR.en.gorsel,
    width: 720,
    height: 90,
    url: MESHY_OYUN_URL,
    kuponKodu: MESHY_XMAS_KODU,
    bitisTarihi: MESHY_XMAS_BITIS_ISO,
    alt: MESHY_OYUN_BANNERLAR.en.alt,
  },
  {
    id: 'meshy-oyun-720-fr',
    sira: 13,
    marka: 'Meshy AI',
    siteId: 'meshy',
    bolge: 'FR',
    diller: ['fr'],
    tip: 'strip',
    gorsel: MESHY_OYUN_BANNERLAR.fr.gorsel,
    width: 720,
    height: 90,
    url: MESHY_OYUN_URL,
    kuponKodu: MESHY_XMAS_KODU,
    bitisTarihi: MESHY_XMAS_BITIS_ISO,
    alt: MESHY_OYUN_BANNERLAR.fr.alt,
  },
  {
    id: 'meshy-oyun-720-ja',
    sira: 14,
    marka: 'Meshy AI',
    siteId: 'meshy',
    bolge: 'JP / JA',
    diller: ['ja'],
    tip: 'strip',
    gorsel: MESHY_OYUN_BANNERLAR.ja.gorsel,
    width: 720,
    height: 90,
    url: MESHY_OYUN_URL,
    kuponKodu: MESHY_XMAS_KODU,
    bitisTarihi: MESHY_XMAS_BITIS_ISO,
    alt: MESHY_OYUN_BANNERLAR.ja.alt,
  },
]);

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Kampanyanın bitiş tarihi varsa verilen zaman damgası itibarıyla hâlâ geçerli olup olmadığını kontrol eder. */
export function kampanyaAktifMi(kampanya, ts = Date.now()) {
  if (!kampanya) return false;
  if (!kampanya.bitisTarihi) return true;
  const bitisMs = Date.parse(kampanya.bitisTarihi);
  if (!Number.isFinite(bitisMs)) return true;
  const simdi = Number.isFinite(Number(ts)) ? Number(ts) : Date.now();
  return simdi <= bitisMs;
}

/** Verilen ülke/dil (`tr`, `en`, `fr`, `ja`) için geçerli kampanyaları döndürür. Ülkede kampanya yoksa boş dizi döner. */
export function kampanyalarDilIcin(dil = 'tr', ts = Date.now()) {
  const kod = ['tr', 'en', 'fr', 'ja', 'ru', 'it', 'cn'].includes(dil) ? dil : 'tr';
  return KAMPANYALAR.filter((k) => Array.isArray(k.diller) && k.diller.includes(kod) && kampanyaAktifMi(k, ts));
}

/**
 * Verilen ülke/dil ve zaman damgası için aktif 4 saatlik kampanya slotunu döndürür.
 * İlgili ülkede kampanya yoksa `null` döner.
 */
export function aktifKampanyaSloti(ts = Date.now(), dil = 'tr', offset = 0) {
  const liste = kampanyalarDilIcin(dil, ts);
  const toplam = liste.length;
  if (!toplam) return null;
  const hamSlot = Math.floor(Number(ts || Date.now()) / KAMPANYA_ROTASYON_MS);
  const index = (((hamSlot + (Number(offset) || 0)) % toplam) + toplam) % toplam;
  const sonrakiDegisimTs = (hamSlot + 1) * KAMPANYA_ROTASYON_MS;
  const kalanMs = Math.max(0, sonrakiDegisimTs - Number(ts || Date.now()));
  return {
    slot: hamSlot,
    index,
    toplam,
    sonrakiDegisimTs,
    kalanMs,
    kampanya: liste[index],
  };
}

export function kampanyaWebpSrcset(gorsel, width = 840) {
  const yol = String(gorsel || '');
  const webp = yol.replace(/\.(?:jpg|jpeg|png)$/i, '.webp');
  if (webp === yol) return '';
  if (/longer-christmas|creality-k3-preorder|creality-kampanya|meshy-70-/.test(webp)) {
    const mob = webp.replace(/\.webp$/, '-m.webp');
    const maxW = Math.min(Number(width) || 840, 840);
    return `${mob} 480w, ${webp} ${maxW}w`;
  }
  return webp;
}

export function kampanyaWebpSizes(width = 840) {
  const maxW = Math.min(Number(width) || 840, 840);
  return maxW > 480 ? `(max-width: 640px) calc(100vw - 32px), ${maxW}px` : '';
}

/** Kampanya bannerları için ortak WebP `<picture>` bileşeni (LCP + mobil bant genişliği tasarrufu). */
export function kampanyaPictureHtml({ gorsel, alt, width, height, imgId = '', kaynakId = '', eager = true, fetchpriority = '' }) {
  const srcset = kampanyaWebpSrcset(gorsel, width);
  const sizes = /480w,/.test(srcset) ? kampanyaWebpSizes(width) : '';
  const idAttr = imgId ? ` id="${esc(imgId)}"` : '';
  const srcIdAttr = kaynakId ? ` id="${esc(kaynakId)}"` : '';
  const fpAttr = fetchpriority ? ` fetchpriority="${esc(fetchpriority)}"` : '';
  const sizesAttr = sizes ? ` sizes="${esc(sizes)}"` : '';
  const imgTag = `<img${idAttr} src="${esc(gorsel)}" alt="${esc(alt)}" width="${width}" height="${height}"${fpAttr} loading="${eager ? 'eager' : 'lazy'}" decoding="async" />`;
  if (!srcset) return imgTag;
  return `<picture><source${srcIdAttr} srcset="${esc(srcset)}"${sizesAttr} type="image/webp" />${imgTag}</picture>`;
}

/**
 * Ana sayfa (`/`, `/borsa`, `/en`, `/fr`, `/ja`) üzerindeki 4 saatte bir sessizce
 * o ülkenin kampanyaları arasında dönen `#crealityKampanyaAlani` HTML bloğunu üretir.
 * İlgili ülkede aktif kampanya yoksa boş string (`''`) döndürür.
 */
export function anaSayfaKampanyaBannerHtml(dil = 'tr', ts = Date.now()) {
  const kod = ['tr', 'en', 'fr', 'ja', 'ru', 'it', 'cn'].includes(dil) ? dil : 'tr';
  const slotBilgi = aktifKampanyaSloti(ts, kod);
  if (!slotBilgi) return '';
  const { index, kampanya: k } = slotBilgi;

  return `<section id="crealityKampanyaAlani"
         class="partner-kampanya-banner pk-tip-${esc(k.tip)}"
         data-kampanya-id="${esc(k.id)}"
         data-kampanya-index="${index}"
         data-kampanya-dil="${kod}"
         aria-label="${esc(k.alt)}">
      <a class="partner-kampanya-link"
         id="pkAnaLink"
         href="${esc(k.url)}"
         target="_blank"
         rel="noopener sponsored nofollow"
         data-afiliye-site="${esc(k.siteId)}">
        ${kampanyaPictureHtml({ gorsel: k.gorsel, alt: k.alt, width: k.width, height: k.height, imgId: 'pkGorsel', kaynakId: 'pkKaynak', eager: true, fetchpriority: 'high' })}
      </a>
    </section>`;
}

/** İstemci/API için seçili ülkeye özel kampanya rotasyon verisi döndürür. */
export function kampanyaApiVerisi(dil = 'tr', ts = Date.now()) {
  const kod = ['tr', 'en', 'fr', 'ja', 'ru', 'it', 'cn'].includes(dil) ? dil : 'tr';
  const liste = kampanyalarDilIcin(kod, ts);
  const s = aktifKampanyaSloti(ts, kod);
  const sonrakiDegisimTs = s?.sonrakiDegisimTs || (Math.floor(Date.now() / KAMPANYA_ROTASYON_MS) + 1) * KAMPANYA_ROTASYON_MS;
  return {
    ok: true,
    dil: kod,
    rotasyonSaat: 4,
    aktifIndex: s ? s.index : -1,
    toplam: liste.length,
    sonrakiDegisimTs,
    maliyetBanner: maliyetMeshyApiVerisi(kod, ts),
    kampanyalar: liste.map((k) => {
      const webpSrcset = kampanyaWebpSrcset(k.gorsel, k.width);
      return {
        id: k.id,
        sira: k.sira,
        marka: k.marka,
        siteId: k.siteId,
        bolge: k.bolge,
        tip: k.tip,
        gorsel: k.gorsel,
        webpSrcset,
        webpSizes: /480w,/.test(webpSrcset) ? kampanyaWebpSizes(k.width) : '',
        width: k.width,
        height: k.height,
        url: k.url,
        alt: k.alt,
      };
    }),
  };
}

/**
 * Maliyet sayfaları (`/maliyet.html`, `/en/cost-calculator`, `/fr/calculateur-cout`, `/ja/cost-calculator`)
 * için 4 saatlik Meshy banner rotasyon listesini döndürür (slot 0: 70% OFF genel, slot 1: Noel Oyun Partisi 720x90).
 */
export function maliyetMeshySlotlari(dil = 'tr', ts = Date.now()) {
  const simdi = Number.isFinite(Number(ts)) ? Number(ts) : Date.now();
  if (simdi > MESHY_XMAS_BITIS_MS) return [];
  const kod = ['tr', 'en', 'fr', 'ja', 'ru', 'it', 'cn'].includes(dil) ? dil : 'tr';
  const genel = MESHY_MALIYET_BANNERLAR[kod] || MESHY_MALIYET_BANNERLAR.en;
  const oyun = MESHY_OYUN_BANNERLAR[kod] || MESHY_OYUN_BANNERLAR.en;
  return [
    {
      id: `meshy-70-${kod}`,
      url: MESHY_XMAS_URL,
      gorsel: genel.gorsel,
      width: 1024,
      height: 128,
      alt: genel.alt,
      not: genel.not,
      kopyalaEtiket: genel.kopyalaEtiket,
      kopyalandiMetin: genel.kopyalandiMetin,
    },
    {
      id: `meshy-oyun-720-${kod}`,
      url: MESHY_OYUN_URL,
      gorsel: oyun.gorsel,
      width: 720,
      height: 90,
      alt: oyun.alt,
      not: oyun.not,
      kopyalaEtiket: oyun.kopyalaEtiket,
      kopyalandiMetin: oyun.kopyalandiMetin,
    },
  ];
}

export function maliyetMeshyApiVerisi(dil = 'tr', ts = Date.now()) {
  const simdi = Number.isFinite(Number(ts)) ? Number(ts) : Date.now();
  const kod = ['tr', 'en', 'fr', 'ja', 'ru', 'it', 'cn'].includes(dil) ? dil : 'tr';
  const slotlar = maliyetMeshySlotlari(kod, simdi);
  const hamSlot = Math.floor(simdi / KAMPANYA_ROTASYON_MS);
  const sonrakiDegisimTs = (hamSlot + 1) * KAMPANYA_ROTASYON_MS;
  if (!slotlar.length) {
    return { aktif: false, dil: kod, rotasyonSaat: 4, aktifIndex: -1, sonrakiDegisimTs, kuponKodu: MESHY_XMAS_KODU, bannerlar: [] };
  }
  const aktifIndex = ((hamSlot % slotlar.length) + slotlar.length) % slotlar.length;
  return {
    aktif: true,
    dil: kod,
    rotasyonSaat: 4,
    aktifIndex,
    sonrakiDegisimTs,
    kuponKodu: MESHY_XMAS_KODU,
    bannerlar: slotlar.map((b) => {
      const webpSrcset = kampanyaWebpSrcset(b.gorsel, b.width);
      return {
        ...b,
        webpSrcset,
        webpSizes: /480w,/.test(webpSrcset) ? kampanyaWebpSizes(b.width) : '',
      };
    }),
  };
}

/**
 * Maliyet hesaplayıcı sayfalarında (`/maliyet.html`, `/en/cost-calculator`, `/fr/calculateur-cout`, `/ja/cost-calculator`)
 * 31 Aralık 2026 tarihine kadar 4 saatte bir genel %70 indirim ve 720x90 Noel Oyun Partisi banner'ları arasında döner.
 * Süre dolduğunda otomatik olarak boş string (`''`) döndürür.
 */
export function maliyetMeshyBannerHtml(dil = 'tr', ts = Date.now()) {
  const veri = maliyetMeshyApiVerisi(dil, ts);
  if (!veri.aktif || !veri.bannerlar.length) return '';
  const kod = veri.dil;
  const idx = veri.aktifIndex;
  const b = veri.bannerlar[idx] || veri.bannerlar[0];
  return `<section class="meshy-maliyet-banner" id="meshyMaliyetBanner" data-dil="${kod}" data-banner-id="${esc(b.id)}" data-banner-index="${idx}" data-boyut="${b.width}x${b.height}" aria-label="${esc(b.alt)}">
      <a class="meshy-maliyet-link"
         id="meshyMaliyetLink"
         href="${esc(b.url)}"
         target="_blank"
         rel="noopener sponsored nofollow"
         data-afiliye-site="meshy">
        ${kampanyaPictureHtml({ gorsel: b.gorsel, alt: b.alt, width: b.width, height: b.height, imgId: 'meshyMaliyetImg', kaynakId: 'meshyMaliyetKaynak', eager: true, fetchpriority: 'high' })}
      </a>
      <div class="meshy-maliyet-alt">
        <span class="meshy-maliyet-not" id="meshyMaliyetNot">${esc(b.not)}</span>
        <button type="button" class="meshy-kod-kopyala" id="meshyKodKopyalaBtn" data-meshy-kod="${esc(MESHY_XMAS_KODU)}" data-etiket-ok="${esc(b.kopyalandiMetin)}">🎁 ${esc(b.kopyalaEtiket)}: <b>${esc(MESHY_XMAS_KODU)}</b></button>
      </div>
    </section>`;
}
