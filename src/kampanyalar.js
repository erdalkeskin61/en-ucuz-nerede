/**
 * 🎉 Resmî Marka Kampanyaları & 4 Saatlik Otomatik Ana Sayfa Rotasyonu — 2026-12-08
 *
 * Tüm banner görselleri `/public` altında yerel barındırılır; giden tüm bağlantılar
 * `rel="noopener sponsored nofollow"` ve `data-afiliye-site` tıklama takibi taşır.
 */

export const KAMPANYA_ROTASYON_MS = 4 * 60 * 60 * 1000;

export const KAMPANYALAR = Object.freeze([
  {
    id: 'longer-christmas',
    sira: 1,
    marka: 'Longer',
    siteId: 'longer_us',
    bolgeKod: 'GLOBAL',
    bolgeEtiket: { tr: '🌍 Global · USD', en: '🌍 Global · USD', fr: '🌍 Global · USD', ja: '🌍 グローバル · USD' },
    tip: 'wide',
    tema: 'crimson',
    gorsel: '/kampanyalar/longer-christmas.jpg',
    width: 1024,
    height: 535,
    url: 'https://longertechnologyhongkonglimited.pxf.io/c/8295867/4200208/52934',
    alt: 'Longer Christmas Sale — Up to $2048 Off Create Personalized Gifts This Christmas',
    rozet: {
      tr: '🎄 Longer Resmî Mağaza · Yılbaşı İndirimi',
      en: '🎄 Longer Official Store · Christmas Sale',
      fr: '🎄 Boutique Officielle Longer · Soldes de Noël',
      ja: '🎄 Longer 公式ストア · クリスマスセール',
    },
    baslik: {
      tr: '2.048 $’a Varan Yılbaşı İndirimi — Yazıcı & Lazer Fırsatları',
      en: 'Up to $2,048 Off — Create Personalized Gifts This Christmas',
      fr: 'Jusqu’à 2 048 $ de remise — Offres de Noël Longer',
      ja: '最大$2,048 OFF — Longer クリスマス特別セール',
    },
    aciklama: {
      tr: 'Longer 3D yazıcılar, UV yazıcı ve lazer gravür makinelerinde resmî yılbaşı indirimlerini keşfedin.',
      en: 'Official holiday savings across Longer 3D printers, UV printers, and laser engravers.',
      fr: 'Remises officielles sur les imprimantes 3D, imprimantes UV et graveurs laser Longer.',
      ja: 'Longer 3Dプリンター・UVプリンター・レーザー加工機の公式ホリデー割引をチェック。',
    },
    cta: { tr: 'Mağazayı Aç ↗', en: 'Shop Now ↗', fr: 'Voir les offres ↗', ja: '今すぐ確認 ↗' },
  },
  {
    id: 'creality-k3-preorder',
    sira: 2,
    marka: 'Creality',
    siteId: 'creality',
    bolgeKod: 'AU',
    bolgeEtiket: { tr: '🇦🇺 Avustralya / Global · AUD', en: '🇦🇺 Australia / Global · AUD', fr: '🇦🇺 Australie / Global · AUD', ja: '🇦🇺 オーストラリア / Global' },
    tip: 'wide',
    tema: 'emerald',
    gorsel: '/kampanyalar/creality-k3-preorder.jpg',
    width: 800,
    height: 400,
    url: 'https://crealityofficialstore.sjv.io/c/8295867/4180653/25652',
    alt: 'Creality K3 Pre-Order — Early Bird Price $1299 AUD + 4 FREE Spools of Hyper PLA',
    rozet: {
      tr: '🚀 Creality K3 Ön Sipariş · 4 Makara Hyper PLA Hediye',
      en: '🚀 Creality K3 Pre-Order · 4 FREE Hyper PLA Spools',
      fr: '🚀 Précommande Creality K3 · 4 bobines Hyper PLA offertes',
      ja: '🚀 Creality K3 先行予約 · Hyper PLA 4本無料特典',
    },
    baslik: {
      tr: 'Creality K3 Ön Sipariş — $1299 AUD + 4 Ücretsiz Filament',
      en: 'Creality K3 Pre-Order — Early Bird $1299 AUD + 4 Free Spools',
      fr: 'Précommande Creality K3 — 1 299 $ AUD + 4 bobines offertes',
      ja: 'Creality K3 先行予約 — $1,299 AUD + フィラメント4巻付',
    },
    aciklama: {
      tr: '1–31 Aralık 2026 arası ön siparişe özel erken dönem fiyatı, 3 ay değişim garantisi ve 4 hediye Hyper PLA makara.',
      en: 'Dec 01–31, 2026: Early Bird pricing with 3-month replacement guarantee and 4 free spools of Hyper PLA.',
      fr: 'Du 1er au 31 déc. 2026 : tarif Early Bird, garantie de remplacement 3 mois et 4 bobines Hyper PLA offertes.',
      ja: '2026年12月31日まで：早期予約特別価格＋3か月交換保証＋Hyper PLA 4本無料プレゼント。',
    },
    cta: { tr: 'Ön Siparişi Gör ↗', en: 'Order Now ↗', fr: 'Commander ↗', ja: '予約ページへ ↗' },
  },
  {
    id: 'elegoo-en-us-728',
    sira: 3,
    marka: 'ELEGOO',
    siteId: 'elegoo_us',
    bolgeKod: 'US',
    bolgeEtiket: { tr: '🇺🇸 ABD / Global (EN)', en: '🇺🇸 US / Global (EN)', fr: '🇺🇸 États-Unis / Global', ja: '🇺🇸 米国 / グローバル' },
    tip: 'strip',
    tema: 'elegoo',
    gorsel: '/kampanyalar/elegoo-en-us-728.png',
    width: 728,
    height: 90,
    url: 'https://elegoo.sjv.io/c/8295867/4180642/19663',
    alt: 'ELEGOO Christmas Sale — It’s Printmas Season (US)',
    rozet: {
      tr: '🎅 ELEGOO US · Christmas Sale (Printmas)',
      en: '🎅 ELEGOO US · Christmas Sale (Printmas)',
      fr: '🎅 ELEGOO US · Christmas Sale (Printmas)',
      ja: '🎅 ELEGOO 米国 · クリスマスセール',
    },
    baslik: {
      tr: 'ELEGOO ABD Yılbaşı İndirimi — Centauri, Saturn & Neptune',
      en: 'ELEGOO US Christmas Sale — It’s Printmas Season',
      fr: 'Soldes de Noël ELEGOO US — Saison Printmas',
      ja: 'ELEGOO 米国クリスマスセール — Printmas 特価開催中',
    },
    aciklama: {
      tr: 'ELEGOO ABD resmî mağazasında FDM/reçine yazıcılar, kürleme istasyonları ve filament paketlerinde sezon fırsatları.',
      en: 'Official US store deals on ELEGOO FDM & MSLA resin printers, Wash & Cure stations, and filament bundles.',
      fr: 'Offres officielles US sur les imprimantes ELEGOO FDM/résine et packs de filaments.',
      ja: 'ELEGOO 米国公式ストアのFDM・光造形プリンター＆レジン・フィラメントホリデー特価。',
    },
    cta: { tr: 'ELEGOO US’e Git ↗', en: 'Shop ELEGOO US ↗', fr: 'Voir ELEGOO US ↗', ja: '米国ストアを見る ↗' },
  },
  {
    id: 'elegoo-fr-728',
    sira: 4,
    marka: 'ELEGOO',
    siteId: 'elegoo_eu',
    bolgeKod: 'FR',
    bolgeEtiket: { tr: '🇫🇷 Fransa / FR', en: '🇫🇷 France / FR', fr: '🇫🇷 France / FR', ja: '🇫🇷 フランス / FR' },
    tip: 'strip',
    tema: 'elegoo',
    gorsel: '/kampanyalar/elegoo-fr-728.png',
    width: 728,
    height: 90,
    url: 'https://elegoo.sjv.io/c/8295867/4180514/19663',
    alt: 'ELEGOO Soldes de Noël — C’est la saison du Printmas',
    rozet: {
      tr: '🇫🇷 ELEGOO Fransa · Soldes de Noël',
      en: '🇫🇷 ELEGOO France · Soldes de Noël',
      fr: '🇫🇷 ELEGOO France · Soldes de Noël',
      ja: '🇫🇷 ELEGOO フランス · クリスマスセール',
    },
    baslik: {
      tr: 'ELEGOO Fransa Yılbaşı İndirimleri — EUR Depo Gönderimi',
      en: 'ELEGOO France Holiday Deals — Soldes de Noël (EUR)',
      fr: 'ELEGOO Soldes de Noël — C’est la saison du Printmas',
      ja: 'ELEGOO フランス公式セール（EUR発送）',
    },
    aciklama: {
      tr: 'Avrupa/Fransa deposundan hızlı teslimatla ELEGOO yılbaşı kampanyaları ve filament paketleri.',
      en: 'French & EU-warehouse ELEGOO Christmas offers with fast European shipping in EUR.',
      fr: 'Promotions officielles ELEGOO France avec expédition rapide depuis l’entrepôt européen.',
      ja: '欧州倉庫からの迅速配送対応、ELEGOO フランス公式クリスマスセール。',
    },
    cta: { tr: 'ELEGOO FR’yi Aç ↗', en: 'Shop ELEGOO FR ↗', fr: 'Acheter maintenant ↗', ja: 'フランス店を見る ↗' },
  },
  {
    id: 'elegoo-eu-728',
    sira: 5,
    marka: 'ELEGOO',
    siteId: 'elegoo_eu',
    bolgeKod: 'EU',
    bolgeEtiket: { tr: '🇪🇺 Avrupa / EU (EN)', en: '🇪🇺 Europe / EU (EN)', fr: '🇪🇺 Europe / EU (EN)', ja: '🇪🇺 欧州 / EU (EN)' },
    tip: 'strip',
    tema: 'elegoo',
    gorsel: '/kampanyalar/elegoo-eu-728.png',
    width: 728,
    height: 90,
    url: 'https://elegoo.sjv.io/c/8295867/4178114/19663',
    alt: 'ELEGOO EU Christmas Sale — It’s Printmas Season',
    rozet: {
      tr: '🇪🇺 ELEGOO Avrupa (EU) · Printmas',
      en: '🇪🇺 ELEGOO Europe (EU) · Christmas Sale',
      fr: '🇪🇺 ELEGOO Europe (EU) · Christmas Sale',
      ja: '🇪🇺 ELEGOO 欧州 (EU) · クリスマスセール',
    },
    baslik: {
      tr: 'ELEGOO Avrupa (EU) Yılbaşı Kampanyası',
      en: 'ELEGOO Europe (EU) Christmas Sale — Printmas Deals',
      fr: 'ELEGOO Europe (EU) — Offres de Noël en anglais',
      ja: 'ELEGOO ヨーロッパ公式（EU倉庫）ホリデーセール',
    },
    aciklama: {
      tr: 'Tüm Avrupa Birliği gönderimli ELEGOO yılbaşı fırsatları, 3D yazıcılar ve sarf setleri.',
      en: 'EU-wide official ELEGOO holiday promotions shipped from European warehouses.',
      fr: 'Offres de Noël ELEGOO livrées dans toute l’Union européenne depuis les entrepôts UE.',
      ja: 'EU全域発送対応のELEGOO 公式クリスマスセール・限定バンドル。',
    },
    cta: { tr: 'ELEGOO EU’yu Aç ↗', en: 'Shop ELEGOO EU ↗', fr: 'Voir ELEGOO EU ↗', ja: '欧州ストアを見る ↗' },
  },
  {
    id: 'elegoo-jp-728',
    sira: 6,
    marka: 'ELEGOO',
    siteId: 'elegoo_jp',
    bolgeKod: 'JP',
    bolgeEtiket: { tr: '🇯🇵 Japonya / JP (JPY)', en: '🇯🇵 Japan / JP (JPY)', fr: '🇯🇵 Japon / JP (JPY)', ja: '🇯🇵 日本公式 (JPY)' },
    tip: 'strip',
    tema: 'elegoo',
    gorsel: '/kampanyalar/elegoo-jp-728.png',
    width: 728,
    height: 90,
    url: 'https://elegoo.sjv.io/c/8295867/4178096/19663',
    alt: 'ELEGOO クリスマスセール — プリントシーズン到来',
    rozet: {
      tr: '🇯🇵 ELEGOO Japonya · クリスマスセール',
      en: '🇯🇵 ELEGOO Japan · Christmas Sale',
      fr: '🇯🇵 ELEGOO Japon · Vente de Noël',
      ja: '🇯🇵 ELEGOO 日本公式 · クリスマスセール',
    },
    baslik: {
      tr: 'ELEGOO Japonya Resmî Mağaza Yılbaşı İndirimi',
      en: 'ELEGOO Japan Christmas Sale — Official JP Store',
      fr: 'ELEGOO Japon — Soldes de Noël (Boutique JP)',
      ja: 'ELEGOO クリスマスセール — プリントシーズン到来！',
    },
    aciklama: {
      tr: 'ELEGOO Japonya mağazasında yen bazlı resmî yılbaşı kampanyaları ve yazıcı setleri.',
      en: 'Official ELEGOO Japan holiday savings in JPY across resin and FDM printers.',
      fr: 'Promotions de Noël sur la boutique officielle japonaise ELEGOO.',
      ja: 'ELEGOO 日本公式ストア限定のクリスマス特価・各種3Dプリンター＆レジンセット。',
    },
    cta: { tr: 'ELEGOO JP’yi Aç ↗', en: 'Shop ELEGOO JP ↗', fr: 'Voir ELEGOO JP ↗', ja: '今すぐ購入 ↗' },
  },
  {
    id: 'elegoo-compact',
    sira: 7,
    marka: 'ELEGOO',
    siteId: 'elegoo_us',
    bolgeKod: 'GLOBAL',
    bolgeEtiket: { tr: '🎁 ELEGOO Printmas Özel', en: '🎁 ELEGOO Printmas Special', fr: '🎁 Spécial Printmas ELEGOO', ja: '🎁 ELEGOO 特別ピックアップ' },
    tip: 'compact',
    tema: 'elegoo',
    gorsel: '/kampanyalar/elegoo-180.png',
    width: 180,
    height: 150,
    url: 'https://elegoo.sjv.io/c/8295867/4178079/19663',
    alt: 'ELEGOO Christmas Sale — It’s Printmas Season',
    rozet: {
      tr: '🎁 ELEGOO Resmî · Printmas Vitrini',
      en: '🎁 ELEGOO Official · Printmas Spotlight',
      fr: '🎁 ELEGOO Officiel · Vitrine Printmas',
      ja: '🎁 ELEGOO 公式 · プリントマス特集',
    },
    baslik: {
      tr: 'ELEGOO Yılbaşı Fırsatları — Printmas Sezonu Açıldı',
      en: 'ELEGOO Christmas Sale — It’s Printmas Season',
      fr: 'ELEGOO Christmas Sale — C’est la saison Printmas',
      ja: 'ELEGOO クリスマスセール — 人気機種＆レジン特集',
    },
    aciklama: {
      tr: 'Yeni nesil ELEGOO 3D yazıcılar, çok renkli sistemler ve reçine setlerinde sezonluk hediye indirimleri.',
      en: 'Seasonal gift-ready discounts on ELEGOO 3D printers, resin curing kits, and multicolor bundles.',
      fr: 'Réductions saisonnières sur les imprimantes 3D ELEGOO, stations de nettoyage et résines.',
      ja: 'ELEGOO の人気3Dプリンター・硬化ステーション・多色関連アイテムの季節限定オファー。',
    },
    cta: { tr: 'Fırsatı Gör ↗', en: 'Shop Now ↗', fr: 'Découvrir ↗', ja: 'セールを見る ↗' },
  },
  {
    id: 'creality-mega-sale',
    sira: 8,
    marka: 'Creality',
    siteId: 'creality',
    bolgeKod: 'GLOBAL',
    bolgeEtiket: { tr: '🌍 Global · USD', en: '🌍 Global · USD', fr: '🌍 Global · USD', ja: '🌍 グローバル · USD' },
    tip: 'wide',
    tema: 'navy',
    gorsel: '/creality-kampanya.jpg',
    width: 800,
    height: 400,
    url: 'https://crealityofficialstore.sjv.io/c/8295867/4180641/25652',
    alt: 'Creality Official Store — 24 Days 24 Surprises Christmas Mega Sale',
    rozet: {
      tr: '🎄 Creality Resmî Mağaza · Yılbaşı Mega İndirimi',
      en: '🎄 Creality Official Store · Christmas Mega Sale',
      fr: '🎄 Boutique Officielle Creality · Méga Promo de Noël',
      ja: '🎄 Creality 公式ストア · クリスマスセール',
    },
    baslik: {
      tr: '24 Gün, 24 Sürpriz — Sınırlı Süreli Yılbaşı Fırsatları',
      en: '24 Days, 24 Surprises — Limited-Time Holiday Deals',
      fr: '24 Jours, 24 Surprises — Offres Limitées des Fêtes',
      ja: '24日間・24のサプライズ — 期間限定ホリデー特価',
    },
    aciklama: {
      tr: 'Creality K2 Plus, Hi Combo, Ender-3 V3 ve reçine 3D yazıcılarda resmî mağaza indirimlerini ve günlük sürprizleri kaçırmayın.',
      en: 'Explore official-store offers and daily surprises on Creality K2 Plus, Hi Combo, Ender-3 V3, and resin 3D printers.',
      fr: 'Découvrez les promotions officielles sur les imprimantes 3D Creality K2 Plus, Hi Combo, Ender-3 V3 et résine.',
      ja: 'Creality K2 Plus・Hi Combo・Ender-3 V3・光造形3Dプリンターの公式ストア限定オファーをチェック。',
    },
    cta: { tr: 'Fırsatları Aç ↗', en: 'Unlock Now ↗', fr: 'Débloquer les offres ↗', ja: '今すぐ確認 ↗' },
  },
]);

function dilSec(obj, dil) {
  if (!obj || typeof obj !== 'object') return String(obj || '');
  return obj[dil] || obj.en || obj.tr || '';
}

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
 * Sırayla 1 → 8 → 1 döner.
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
 * Ana sayfa (`/`, `/borsa`, `/en`, `/fr`, `/ja`) üzerindeki 4 saatte bir dönen
 * `#crealityKampanyaAlani` HTML bloğunu üretir.
 */
export function anaSayfaKampanyaBannerHtml(dil = 'tr', ts = Date.now()) {
  const kod = ['tr', 'en', 'fr', 'ja'].includes(dil) ? dil : 'tr';
  const { index, toplam, kampanya } = aktifKampanyaSloti(ts);
  const k = kampanya;

  const tumuYol = {
    tr: '/kampanyalar',
    en: '/en/campaigns',
    fr: '/fr/campagnes',
    ja: '/ja/campaigns',
  }[kod];

  const etiketler = {
    tr: {
      rotasyon: `Kampanya ${index + 1}/${toplam} · 4 saatte bir güncellenir`,
      onceki: 'Önceki kampanya',
      sonraki: 'Sonraki kampanya',
      tumu: `Tüm Kampanyalar (${toplam}) →`,
      not: 'Resmî iş ortağı · Ek maliyet yok',
    },
    en: {
      rotasyon: `Deal ${index + 1}/${toplam} · Rotates every 4h`,
      onceki: 'Previous deal',
      sonraki: 'Next deal',
      tumu: `All Campaigns (${toplam}) →`,
      not: 'Official partner link · No extra cost to you',
    },
    fr: {
      rotasyon: `Offre ${index + 1}/${toplam} · Rotation toutes les 4h`,
      onceki: 'Offre précédente',
      sonraki: 'Offre suivante',
      tumu: `Toutes les promos (${toplam}) →`,
      not: 'Lien partenaire officiel · Sans surcoût',
    },
    ja: {
      rotasyon: `特集 ${index + 1}/${toplam} · 4時間ごとに自動切替`,
      onceki: '前のセール',
      sonraki: '次のセール',
      tumu: `全キャンペーン (${toplam}) →`,
      not: '公式パートナーリンク · 追加費用なし',
    },
  }[kod];

  return `<section id="crealityKampanyaAlani"
         class="partner-kampanya-banner pk-tip-${esc(k.tip)} pk-tema-${esc(k.tema)}"
         data-kampanya-id="${esc(k.id)}"
         data-kampanya-index="${index}"
         data-kampanya-dil="${kod}"
         aria-label="${esc(dilSec(k.baslik, kod))}">
      <div class="partner-kampanya-ustbar">
        <span class="partner-kampanya-slot" id="pkSlotBilgi">${esc(etiketler.rotasyon)}</span>
        <div class="partner-kampanya-ustsag">
          <div class="partner-kampanya-oklar">
            <button type="button" class="pk-ok-btn" id="pkOncekiBtn" aria-label="${esc(etiketler.onceki)}" title="${esc(etiketler.onceki)}">‹</button>
            <button type="button" class="pk-ok-btn" id="pkSonrakiBtn" aria-label="${esc(etiketler.sonraki)}" title="${esc(etiketler.sonraki)}">›</button>
          </div>
          <a class="partner-kampanya-tumu" href="${esc(tumuYol)}">${esc(etiketler.tumu)}</a>
        </div>
      </div>
      <a class="partner-kampanya-link"
         id="pkAnaLink"
         href="${esc(k.url)}"
         target="_blank"
         rel="noopener sponsored nofollow"
         data-afiliye-site="${esc(k.siteId)}">
        <div class="partner-kampanya-medya">
          <img id="pkGorsel"
               src="${esc(k.gorsel)}"
               alt="${esc(k.alt)}"
               width="${k.width}" height="${k.height}"
               loading="eager" decoding="async" />
        </div>
        <div class="partner-kampanya-metin">
          <span class="partner-kampanya-rozet" id="pkRozet">${esc(dilSec(k.rozet, kod))}</span>
          <h2 class="partner-kampanya-baslik" id="pkBaslik">${esc(dilSec(k.baslik, kod))}</h2>
          <p class="partner-kampanya-aciklama" id="pkAciklama">${esc(dilSec(k.aciklama, kod))}</p>
          <div class="partner-kampanya-alt">
            <span class="partner-kampanya-cta" id="pkCta">${esc(dilSec(k.cta, kod))}</span>
            <span class="partner-kampanya-not">${esc(etiketler.not)}</span>
          </div>
        </div>
      </a>
    </section>`;
}

/** İstemci/API için hafif kampanya listesi döndürür. */
export function kampanyaApiVerisi(dil = 'tr', ts = Date.now()) {
  const kod = ['tr', 'en', 'fr', 'ja'].includes(dil) ? dil : 'tr';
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
      bolgeKod: k.bolgeKod,
      bolgeEtiket: dilSec(k.bolgeEtiket, kod),
      tip: k.tip,
      tema: k.tema,
      gorsel: k.gorsel,
      width: k.width,
      height: k.height,
      url: k.url,
      alt: k.alt,
      rozet: dilSec(k.rozet, kod),
      baslik: dilSec(k.baslik, kod),
      aciklama: dilSec(k.aciklama, kod),
      cta: dilSec(k.cta, kod),
    })),
  };
}
