/**
 * 🎉 /kampanyalar (ve /en/campaigns, /fr/campagnes, /ja/campaigns)
 * Resmî Marka Kampanyaları Sayfası — 2026-12-08
 */
import { KAMPANYALAR, aktifKampanyaSloti } from './kampanyalar.js';
import { sayfaIskeleti, htmlKacis } from './seoSayfalar.js';
import { PARTNER_KUPONLARI, afiliyeLink } from './afiliye.js';

export const KAMPANYA_YOLLARI = Object.freeze({
  tr: '/kampanyalar',
  en: '/en/campaigns',
  fr: '/fr/campagnes',
  ja: '/ja/campaigns',
  'x-default': '/en/campaigns',
});

const KOPYA = Object.freeze({
  tr: {
    title: '3D Yazıcı & Filament Kampanyaları — Resmî Mağaza Fırsatları | Baskı Hesap',
    desc: 'Creality, ELEGOO ve Longer resmî mağazalarının aktif yılbaşı indirimleri, K3 ön sipariş fırsatları, bölgesel bannerlar ve Polymaker %15 ilk sipariş kodu.',
    anaSayfa: 'Ana Sayfa',
    sayfaAdi: 'Kampanyalar',
    rozet: 'Resmî İş Ortağı Kampanya Merkezi',
    h1: '3D Yazıcı & Filament Kampanyaları',
    alt: 'Creality, ELEGOO ve Longer resmî mağazalarının doğrulanmış yılbaşı fırsatları, erken dönem ön siparişleri ve özel indirim kodları tek sayfada.',
    canliEtiket: (sira, toplam, saat, dk, ad) => `Ana sayfa vitrininde şu an: #${sira}/${toplam} (${ad}) · Sonraki değişime ${saat} sa ${dk} dk`,
    filtreHepsi: 'Tümü',
    oneCikanBaslik: 'Öne Çıkan Resmî Kampanyalar',
    oneCikanAlt: 'Yılbaşı mega indirimleri, K3 ön sipariş avantajları ve öne çıkan 3D yazıcı fırsatları.',
    bolgeBaslik: 'Bölgesel Mağaza Kampanyaları (ELEGOO Printmas · US / FR / EU / JP)',
    bolgeAlt: 'Bulunduğunuz bölgeye göre doğru depodan ve yerel para birimiyle gönderilen resmî ELEGOO yılbaşı vitrinleri.',
    polyRozet: '🎁 İlk Siparişte %15 İndirim · Kod: ERDALKESKIN',
    polyBaslik: 'Polymaker Resmî Mağaza (shop.polymaker.com) — Tüm Filamentlerde %15 Hoş Geldin İndirimi',
    polyAciklama: 'İlk siparişinizde ödeme ekranında ERDALKESKIN kodunu kullanın veya aşağıdaki resmî bağlantıyla açın.',
    polyKopyala: 'Kodu Kopyala',
    polyKopyalandi: 'Kopyalandı ✓',
    polyGit: 'shop.polymaker.com’a Git ↗',
    seffafNot: 'Tüm kampanya bağlantıları resmî iş ortaklığı (affiliate) referansı taşır; size ek maliyet yüklemez ve sitedeki tarafsız fiyat karşılaştırma sıralamasını değiştirmez.',
    anaSayfaBtn: '← Canlı Fiyat Borsasına Dön',
  },
  en: {
    title: '3D Printer & Filament Campaigns — Official Store Deals | Baskı Hesap',
    desc: 'Verified official holiday deals from Creality, ELEGOO, and Longer, Creality K3 pre-order perks, regional EU/US/FR/JP offers, and 15% off Polymaker first orders.',
    anaSayfa: 'Home',
    sayfaAdi: 'Campaigns',
    rozet: 'Official Partner Campaign Hub',
    h1: '3D Printer & Filament Holiday Campaigns',
    alt: 'Verified official-store holiday sales, early-bird pre-orders, regional offers, and promo codes from Creality, ELEGOO, Longer, and Polymaker.',
    canliEtiket: (sira, toplam, saat, dk, ad) => `Live on homepage spotlight now: #${sira}/${toplam} (${ad}) · Next rotation in ${saat}h ${dk}m`,
    filtreHepsi: 'All',
    oneCikanBaslik: 'Featured Official Store Campaigns',
    oneCikanAlt: 'Flagship holiday mega sales, K3 pre-order bundles, and official brand promotions.',
    bolgeBaslik: 'Regional Store Banners (ELEGOO Printmas · US / FR / EU / JP)',
    bolgeAlt: 'Choose your shipping region for official local-currency ELEGOO Christmas offers.',
    polyRozet: '🎁 15% OFF First Order · Code: ERDALKESKIN',
    polyBaslik: 'Polymaker Official Store (shop.polymaker.com) — 15% OFF Your First Order',
    polyAciklama: 'Apply code ERDALKESKIN at checkout on your first Polymaker order or open with our official partner link.',
    polyKopyala: 'Copy Code',
    polyKopyalandi: 'Copied ✓',
    polyGit: 'Visit shop.polymaker.com ↗',
    seffafNot: 'All campaign links are official partner affiliate links at zero extra cost to you. Price comparison rankings across the site remain strictly impartial.',
    anaSayfaBtn: '← Back to Live Price Board',
  },
  fr: {
    title: 'Promotions Imprimantes 3D & Filaments — Offres Officielles | Baskı Hesap',
    desc: 'Promotions officielles de Noël Creality, ELEGOO et Longer, précommande Creality K3, offres régionales US/FR/EU/JP et code -15 % Polymaker.',
    anaSayfa: 'Accueil',
    sayfaAdi: 'Promotions',
    rozet: 'Portail des Campagnes Officielles',
    h1: 'Promotions Imprimantes 3D & Filaments',
    alt: 'Soldes officielles des fêtes, précommandes exclusives et codes promo vérifiés chez Creality, ELEGOO, Longer et Polymaker.',
    canliEtiket: (sira, toplam, saat, dk, ad) => `Actuellement en une : #${sira}/${toplam} (${ad}) · Prochaine rotation dans ${saat}h ${dk}min`,
    filtreHepsi: 'Tout',
    oneCikanBaslik: 'Campagnes Officielles à la Une',
    oneCikanAlt: 'Méga promos des fêtes, offres de précommande K3 et réductions constructeurs.',
    bolgeBaslik: 'Bannières Régionales (ELEGOO Printmas · US / FR / EU / JP)',
    bolgeAlt: 'Accédez à la boutique officielle ELEGOO correspondant à votre zone d’expédition.',
    polyRozet: '🎁 -15 % 1re Commande · Code : ERDALKESKIN',
    polyBaslik: 'Boutique Officielle Polymaker (shop.polymaker.com) — -15 % sur votre 1re commande',
    polyAciklama: 'Utilisez le code ERDALKESKIN lors de votre première commande sur shop.polymaker.com.',
    polyKopyala: 'Copier le code',
    polyKopyalandi: 'Copié ✓',
    polyGit: 'Aller sur shop.polymaker.com ↗',
    seffafNot: 'Tous les liens de campagne sont des liens partenaires officiels sans aucun surcoût pour vous.',
    anaSayfaBtn: '← Retour au comparateur',
  },
  ja: {
    title: '3Dプリンター＆フィラメント 公式キャンペーン一覧 | Baskı Hesap',
    desc: 'Creality・ELEGOO・Longer の公式クリスマスセール、Creality K3 先行予約特典、地域別バナー、Polymaker 初回15%OFFクーポン。',
    anaSayfa: 'ホーム',
    sayfaAdi: 'キャンペーン',
    rozet: '公式パートナーキャンペーン特集',
    h1: '3Dプリンター＆フィラメント キャンペーン一覧',
    alt: 'Creality・ELEGOO・Longer・Polymaker の公式ホリデーセール、先行予約、限定クーポンをまとめてチェック。',
    canliEtiket: (sira, toplam, saat, dk, ad) => `トップページ掲載中: #${sira}/${toplam} (${ad}) · 次の自動切替まで ${saat}時間${dk}分`,
    filtreHepsi: 'すべて',
    oneCikanBaslik: '注目の公式キャンペーン',
    oneCikanAlt: 'メーカー公式のホリデー特価や先行予約特典。',
    bolgeBaslik: '地域別ストアバナー (ELEGOO Printmas · US / FR / EU / JP)',
    bolgeAlt: '配送地域・現地通貨に応じた公式 ELEGOO クリスマスセールバナー。',
    polyRozet: '🎁 初回注文15%OFF · コード: ERDALKESKIN',
    polyBaslik: 'Polymaker 公式ストア (shop.polymaker.com) — 初回注文 15% OFF',
    polyAciklama: '初回購入時のチェックアウトでクーポンコード ERDALKESKIN を入力すると15%割引になります。',
    polyKopyala: 'コードをコピー',
    polyKopyalandi: 'コピー済み ✓',
    polyGit: 'shop.polymaker.com へ ↗',
    seffafNot: '掲載リンクはすべて公式アフィリエイトパートナーリンクです。購入者への追加費用は一切ありません。',
    anaSayfaBtn: '← 価格比較トップへ戻る',
  },
});

function dilMetin(obj, kod) {
  if (!obj || typeof obj !== 'object') return String(obj || '');
  return obj[kod] || obj.en || obj.tr || '';
}

export function kampanyalarSitemapKayitlari() {
  const bugun = new Date().toISOString().slice(0, 10);
  return Object.entries(KAMPANYA_YOLLARI)
    .filter(([k]) => ['tr', 'en', 'fr', 'ja'].includes(k))
    .map(([dil, yol]) => ({
      yol,
      dil,
      oncelik: '0.8',
      siklik: 'daily',
      lastmod: bugun,
      alternates: { ...KAMPANYA_YOLLARI },
    }));
}

export function kampanyalarSayfasiHtml(dil = 'tr', tabanUrl = '') {
  const kod = ['tr', 'en', 'fr', 'ja'].includes(dil) ? dil : 'tr';
  const c = KOPYA[kod];
  const anaYol = kod === 'tr' ? '/' : `/${kod}`;
  const tamKok = String(tabanUrl || 'https://baskihesap.tech').replace(/\/+$/, '');
  const yol = KAMPANYA_YOLLARI[kod];
  const canonicalUrl = `${tamKok}${yol}`;

  const aktifSlot = aktifKampanyaSloti();
  const kalanSaat = Math.floor(aktifSlot.kalanMs / 3600000);
  const kalanDk = Math.max(1, Math.floor((aktifSlot.kalanMs % 3600000) / 60000));

  const markalar = [...new Set(KAMPANYALAR.map((k) => k.marka))];
  const oneCikanlar = KAMPANYALAR.filter((k) => k.tip !== 'strip');
  const seritler = KAMPANYALAR.filter((k) => k.tip === 'strip');

  const polyKupon = PARTNER_KUPONLARI.polymaker_us;
  const polyUrl = afiliyeLink('polymaker_us', 'https://shop.polymaker.com/') || 'https://shop.polymaker.com/ERDALKESKIN';

  const jsonLdList = [
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: c.anaSayfa, item: `${tamKok}${anaYol}` },
        { '@type': 'ListItem', position: 2, name: c.sayfaAdi, item: canonicalUrl },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: c.h1,
      itemListElement: KAMPANYALAR.map((k, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: dilMetin(k.baslik, kod),
        url: k.url,
      })),
    },
  ];

  const oneCikanHtml = oneCikanlar.map((k) => `
    <article class="kp-kart pk-tema-${htmlKacis(k.tema)}${k.tip === 'compact' ? ' kp-kart-kompakt' : ''}" data-kp-marka="${htmlKacis(k.marka)}">
      <a class="kp-kart-link"
         href="${htmlKacis(k.url)}"
         target="_blank"
         rel="noopener sponsored nofollow"
         data-afiliye-site="${htmlKacis(k.siteId)}">
        <div class="kp-gorsel-sar">
          <img src="${htmlKacis(k.gorsel)}"
               alt="${htmlKacis(k.alt)}"
               width="${k.width}" height="${k.height}"
               loading="eager" decoding="async" />
        </div>
        <div class="kp-govde">
          <div class="kp-meta">
            <span class="kp-marka-chip">${htmlKacis(k.marka)}</span>
            <span class="kp-bolge-chip">${htmlKacis(dilMetin(k.bolgeEtiket, kod))}</span>
          </div>
          <span class="kp-rozet">${htmlKacis(dilMetin(k.rozet, kod))}</span>
          <h2 class="kp-kart-baslik">${htmlKacis(dilMetin(k.baslik, kod))}</h2>
          <p class="kp-kart-aciklama">${htmlKacis(dilMetin(k.aciklama, kod))}</p>
          <span class="kp-cta">${htmlKacis(dilMetin(k.cta, kod))}</span>
        </div>
      </a>
    </article>
  `).join('');

  const seritHtml = seritler.map((k) => `
    <article class="kp-serit-kart" data-kp-marka="${htmlKacis(k.marka)}">
      <a class="kp-serit-link"
         href="${htmlKacis(k.url)}"
         target="_blank"
         rel="noopener sponsored nofollow"
         data-afiliye-site="${htmlKacis(k.siteId)}">
        <div class="kp-serit-ust">
          <div class="kp-meta">
            <span class="kp-marka-chip">${htmlKacis(k.marka)}</span>
            <span class="kp-bolge-chip">${htmlKacis(dilMetin(k.bolgeEtiket, kod))}</span>
          </div>
          <span class="kp-serit-baslik">${htmlKacis(dilMetin(k.baslik, kod))}</span>
          <span class="kp-cta kp-cta-kucuk">${htmlKacis(dilMetin(k.cta, kod))}</span>
        </div>
        <div class="kp-serit-banner">
          <img src="${htmlKacis(k.gorsel)}"
               alt="${htmlKacis(k.alt)}"
               width="${k.width}" height="${k.height}"
               loading="lazy" decoding="async" />
        </div>
        <p class="kp-serit-aciklama">${htmlKacis(dilMetin(k.aciklama, kod))}</p>
      </a>
    </article>
  `).join('');

  const govdeHtml = `
    <nav class="seo-ekmek" aria-label="Breadcrumb">
      <a href="${htmlKacis(anaYol)}">${htmlKacis(c.anaSayfa)}</a>
      <span aria-hidden="true">›</span>
      <span>${htmlKacis(c.sayfaAdi)}</span>
    </nav>

    <section class="kp-hero">
      <span class="kp-hero-rozet">${htmlKacis(c.rozet)}</span>
      <h1>${htmlKacis(c.h1)}</h1>
      <p class="kp-hero-alt">${htmlKacis(c.alt)}</p>
      <div class="kp-rotasyon-hap">
        <span class="kp-nabiz" aria-hidden="true"></span>
        <span>${htmlKacis(c.canliEtiket(aktifSlot.index + 1, aktifSlot.toplam, kalanSaat, kalanDk, aktifSlot.kampanya.marka))}</span>
      </div>
      <div class="kp-filtre-bar" role="group" aria-label="${htmlKacis(c.filtreHepsi)}">
        <button type="button" class="kp-filtre-btn aktif" data-kp-filtre="hepsi">${htmlKacis(c.filtreHepsi)} (${KAMPANYALAR.length})</button>
        ${markalar.map((m) => {
          const adet = KAMPANYALAR.filter((x) => x.marka === m).length;
          return `<button type="button" class="kp-filtre-btn" data-kp-filtre="${htmlKacis(m)}">${htmlKacis(m)} (${adet})</button>`;
        }).join('')}
      </div>
    </section>

    <section class="kp-bolum" aria-labelledby="kpOneCikanBaslik">
      <div class="kp-bolum-baslik">
        <h2 id="kpOneCikanBaslik">${htmlKacis(c.oneCikanBaslik)}</h2>
        <p>${htmlKacis(c.oneCikanAlt)}</p>
      </div>
      <div class="kp-izgara">
        ${oneCikanHtml}
      </div>
    </section>

    <section class="kp-poly-kart" aria-label="Polymaker ERDALKESKIN">
      <div class="kp-poly-sol">
        <span class="kp-rozet">${htmlKacis(c.polyRozet)}</span>
        <h3>${htmlKacis(c.polyBaslik)}</h3>
        <p>${htmlKacis(c.polyAciklama)}</p>
      </div>
      <div class="kp-poly-eylemler">
        <button type="button" class="kp-kod-kopyala" id="kpPolyKopyalaBtn" data-kod="${htmlKacis(polyKupon.kodu)}" data-etiket-ok="${htmlKacis(c.polyKopyalandi)}">${htmlKacis(c.polyKopyala)}: <b>${htmlKacis(polyKupon.kodu)}</b></button>
        <a class="kp-cta" href="${htmlKacis(polyUrl)}" target="_blank" rel="noopener sponsored nofollow" data-afiliye-site="polymaker_us">${htmlKacis(c.polyGit)}</a>
      </div>
    </section>

    <section class="kp-bolum" id="kpBolgeBolum" aria-labelledby="kpBolgeBaslik">
      <div class="kp-bolum-baslik">
        <h2 id="kpBolgeBaslik">${htmlKacis(c.bolgeBaslik)}</h2>
        <p>${htmlKacis(c.bolgeAlt)}</p>
      </div>
      <div class="kp-serit-liste">
        ${seritHtml}
      </div>
    </section>

    <p class="kp-seffaf-not">
      ${htmlKacis(c.seffafNot)} · <a href="${htmlKacis(anaYol)}">${htmlKacis(c.anaSayfaBtn)}</a>
    </p>

    <script>
      (function () {
        var btns = document.querySelectorAll('[data-kp-filtre]');
        var cards = document.querySelectorAll('[data-kp-marka]');
        var bolgeBolum = document.getElementById('kpBolgeBolum');
        btns.forEach(function (b) {
          b.addEventListener('click', function () {
            var m = b.getAttribute('data-kp-filtre');
            btns.forEach(function (x) { x.classList.toggle('aktif', x === b); });
            cards.forEach(function (card) {
              card.hidden = !(m === 'hepsi' || card.getAttribute('data-kp-marka') === m);
            });
            if (bolgeBolum) {
              var acikSerit = bolgeBolum.querySelectorAll('.kp-serit-kart:not([hidden])').length;
              bolgeBolum.hidden = acikSerit === 0;
            }
          });
        });
        var kopya = document.getElementById('kpPolyKopyalaBtn');
        if (kopya) {
          kopya.addEventListener('click', function () {
            var kod = kopya.getAttribute('data-kod') || 'ERDALKESKIN';
            var okTxt = kopya.getAttribute('data-etiket-ok') || 'Copied';
            if (navigator.clipboard) navigator.clipboard.writeText(kod).catch(function () {});
            var eski = kopya.innerHTML;
            kopya.textContent = okTxt;
            setTimeout(function () { kopya.innerHTML = eski; }, 2200);
          });
        }
      })();
    </script>
  `;

  return sayfaIskeleti({
    title: c.title,
    description: c.desc,
    canonicalUrl,
    ogImage: `${tamKok}/og-gorsel.png`,
    jsonLdList,
    govdeHtml,
    aktifNav: 'kampanyalar',
    dil: kod,
    dilYolHaritasi: KAMPANYA_YOLLARI,
    anaKapsam: true,
    bodyClass: 'sayfa-kampanyalar',
  });
}
