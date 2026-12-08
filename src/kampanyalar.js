/**
 * 🎉 Resmî Marka Kampanyaları & 4 Saatlik Otomatik Ana Sayfa Rotasyonu — 2026-12-08
 *
 * Tüm banner görselleri `/public` altında yerel barındırılır; orijinal görsel
 * oldukları gibi (ek yapay metin/çeviri olmadan) gösterilir ve her giden
 * bağlantı `rel="noopener sponsored nofollow"` + `data-afiliye-site` taşır.
 */

export const KAMPANYA_ROTASYON_MS = 4 * 60 * 60 * 1000;

export const KAMPANYALAR = Object.freeze([
  {
    id: 'longer-christmas',
    sira: 1,
    marka: 'Longer',
    siteId: 'longer_us',
    bolge: 'Global',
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
    bolge: 'AU / Global',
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
    bolge: 'US / Global',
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
    bolge: 'Global',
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
    bolge: 'Global',
    tip: 'wide',
    gorsel: '/creality-kampanya.jpg',
    width: 800,
    height: 400,
    url: 'https://crealityofficialstore.sjv.io/c/8295867/4180641/25652',
    alt: 'Creality Christmas Mega Sale — 24 Days, 24 Surprises',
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

/**
 * Verilen zaman damgası için aktif 4 saatlik kampanya slotunu döndürür.
 * Sırayla 1 → 8 → 1 döner (arka planda sessiz rotasyon).
 */
export function aktifKampanyaSloti(ts = Date.now(), offset = 0) {
  const toplam = KAMPANYALAR.length;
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
    kampanya: KAMPANYALAR[index],
  };
}

/**
 * Ana sayfa (`/`, `/borsa`, `/en`, `/fr`, `/ja`) üzerindeki 4 saatte bir sessizce
 * dönen `#crealityKampanyaAlani` orijinal banner HTML bloğunu üretir.
 */
export function anaSayfaKampanyaBannerHtml(dil = 'tr', ts = Date.now()) {
  const kod = ['tr', 'en', 'fr', 'ja'].includes(dil) ? dil : 'tr';
  const { index, kampanya: k } = aktifKampanyaSloti(ts);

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
        <img id="pkGorsel"
             src="${esc(k.gorsel)}"
             alt="${esc(k.alt)}"
             width="${k.width}" height="${k.height}"
             loading="eager" decoding="async" />
      </a>
    </section>`;
}

/** İstemci/API için hafif kampanya rotasyon verisi döndürür. */
export function kampanyaApiVerisi(_dil = 'tr', ts = Date.now()) {
  const s = aktifKampanyaSloti(ts);
  return {
    ok: true,
    rotasyonSaat: 4,
    aktifIndex: s.index,
    toplam: s.toplam,
    sonrakiDegisimTs: s.sonrakiDegisimTs,
    kampanyalar: KAMPANYALAR.map((k) => ({
      id: k.id,
      sira: k.sira,
      marka: k.marka,
      siteId: k.siteId,
      bolge: k.bolge,
      tip: k.tip,
      gorsel: k.gorsel,
      width: k.width,
      height: k.height,
      url: k.url,
      alt: k.alt,
    })),
  };
}
