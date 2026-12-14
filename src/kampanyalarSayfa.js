/**
 * 🎉 /kampanyalar (ve /en/campaigns, /fr/campagnes, /ja/campaigns)
 * Resmî Marka Kampanyaları Sayfası — 2026-12-08
 */
import { kampanyalarDilIcin, kampanyaPictureHtml, MESHY_XMAS_URL, MESHY_XMAS_KODU, MESHY_XMAS_BITIS_MS } from './kampanyalar.js';
import { sayfaIskeleti, htmlKacis } from './seoSayfalar.js';
import { PARTNER_KUPONLARI, afiliyeLink } from './afiliye.js';

export const KAMPANYA_YOLLARI = Object.freeze({
  tr: '/kampanyalar',
  en: '/en/campaigns',
  fr: '/fr/campagnes',
  ja: '/ja/campaigns',
  ru: '/ru/campaigns',
  it: '/it/campaigns',
  cn: '/cn/campaigns',
  'x-default': '/en/campaigns',
});

const KOPYA = Object.freeze({
  tr: {
    title: 'Kampanyalar — 3D Yazıcı & Filament Resmî Fırsatları | Baskı Hesap',
    desc: 'Türkiye bölgesi 3D yazıcı ve filament resmî mağaza kampanyaları, aktif indirim kodları ve ön sipariş fırsatları.',
    anaSayfa: 'Ana Sayfa',
    sayfaAdi: 'Kampanyalar',
    h1: 'Kampanyalar',
    alt: 'Creality, ELEGOO, Longer ve Polymaker resmî mağaza kampanyaları.',
    filtreHepsi: 'Tümü',
    polyRozet: '🎁 İlk Siparişte %15 İndirim · Kod: ERDALKESKIN',
    polyBaslik: 'Polymaker (shop.polymaker.com)',
    polyAciklama: 'İlk siparişinizde ödeme ekranında ERDALKESKIN kodunu kullanarak %15 indirim kazanabilirsiniz.',
    polyKopyala: 'Kodu Kopyala',
    polyKopyalandi: 'Kopyalandı ✓',
    polyGit: 'shop.polymaker.com ↗',
    seffafNot: 'Bağlantılar resmî iş ortaklığı referansı içerebilir; ek maliyet yüklemez ve fiyat karşılaştırma sıralamasını değiştirmez.',
    anaSayfaBtn: '← Ana Sayfaya Dön',
    bosBaslik: 'Şu anda Türkiye için aktif kampanya bulunmuyor',
    bosAciklama: 'Türkiye (TR) bölgesine ait aktif resmî marka kampanyası şu an tanımlı değil. Eklendiğinde burada görüntülenecektir.',
  },
  en: {
    title: 'Campaigns — Official 3D Printer & Filament Deals | Baskı Hesap',
    desc: 'Active official-store campaigns and discount codes from Creality, ELEGOO, Longer, Polymaker, and Meshy AI.',
    anaSayfa: 'Home',
    sayfaAdi: 'Campaigns',
    h1: 'Campaigns',
    alt: 'Official brand campaigns from Creality, ELEGOO, Longer, Polymaker, and Meshy AI.',
    filtreHepsi: 'All',
    polyRozet: '🎁 15% OFF First Order · Code: ERDALKESKIN',
    polyBaslik: 'Polymaker (shop.polymaker.com)',
    polyAciklama: 'Use code ERDALKESKIN at checkout on your first order for 15% off.',
    polyKopyala: 'Copy Code',
    polyKopyalandi: 'Copied ✓',
    polyGit: 'shop.polymaker.com ↗',
    meshyRozet: '🎁 70% OFF First Month · Until Dec 31, 2026',
    meshyBaslik: 'Meshy AI — AI 3D Modeling (Pro / Premium / Ultra)',
    meshyAciklama: 'New customers get 70% off their first month of subscription with code XMASGIFT70 until December 31, 2026.',
    meshyGit: 'Claim 70% Off ↗',
    seffafNot: 'Links may contain official partner referral parameters at zero extra cost to you.',
    anaSayfaBtn: '← Back to Home',
    bosBaslik: 'No active campaigns right now',
    bosAciklama: 'There are no active brand campaigns for this region at the moment.',
  },
  fr: {
    title: 'Promotions — Offres Officielles Impression 3D | Baskı Hesap',
    desc: 'Campagnes officielles et codes promo pour la France (ELEGOO, Meshy AI, Polymaker).',
    anaSayfa: 'Accueil',
    sayfaAdi: 'Promotions',
    h1: 'Promotions',
    alt: 'Campagnes officielles pour la région France et Europe.',
    filtreHepsi: 'Tout',
    polyRozet: '🎁 -15 % 1re Commande · Code : ERDALKESKIN',
    polyBaslik: 'Polymaker (shop.polymaker.com)',
    polyAciklama: 'Utilisez le code ERDALKESKIN lors de votre première commande pour profiter de -15 %.',
    polyKopyala: 'Copier le code',
    polyKopyalandi: 'Copié ✓',
    polyGit: 'shop.polymaker.com ↗',
    meshyRozet: '🎁 -70 % 1er Mois · Jusqu’au 31 déc. 2026',
    meshyBaslik: 'Meshy AI — Modélisation 3D par IA (Pro / Premium / Ultra)',
    meshyAciklama: 'Nouveaux clients : -70 % sur le 1er mois d’abonnement avec le code XMASGIFT70 jusqu’au 31 décembre 2026.',
    meshyGit: 'Profiter de -70 % ↗',
    seffafNot: 'Les liens peuvent contenir un paramètre partenaire officiel sans aucun surcoût.',
    anaSayfaBtn: '← Retour à l’accueil',
    bosBaslik: 'Aucune campagne active pour le moment',
    bosAciklama: 'Aucune campagne de marque active n’est disponible pour cette région actuellement.',
  },
  ja: {
    title: 'キャンペーン一覧 — 3Dプリンター＆フィラメント公式オファー | Baskı Hesap',
    desc: '日本向けの3Dプリンター＆フィラメント公式キャンペーン情報（ELEGOO・Meshy AI・Polymaker）。',
    anaSayfa: 'ホーム',
    sayfaAdi: 'キャンペーン',
    h1: 'キャンペーン一覧',
    alt: '日本地域向けの公式キャンペーン（ELEGOO・Meshy AI）。',
    filtreHepsi: 'すべて',
    polyRozet: '🎁 初回注文15%OFF · コード: ERDALKESKIN',
    polyBaslik: 'Polymaker (shop.polymaker.com)',
    polyAciklama: '初回購入時にコード ERDALKESKIN を入力すると15%割引が適用されます。',
    polyKopyala: 'コードをコピー',
    polyKopyalandi: 'コピー済み ✓',
    polyGit: 'shop.polymaker.com ↗',
    meshyRozet: '🎁 初月70%OFF · 2026年12月31日まで',
    meshyBaslik: 'Meshy AI — AI 3Dモデリング (Pro / Premium / Ultra)',
    meshyAciklama: '新規ユーザー限定：2026年12月31日までクーポンコード XMASGIFT70 で初月70% OFF。',
    meshyGit: '70% OFFを利用 ↗',
    seffafNot: 'リンクには公式パートナーパラメータが含まれる場合がありますが、追加費用はありません。',
    anaSayfaBtn: '← トップへ戻る',
    bosBaslik: '現在開催中のキャンペーンはありません',
    bosAciklama: '現在この地域向けのアクティブな公式キャンペーンはありません。',
  },
  ru: {
    title: 'Акции и скидки — 3D-принтеры и филамент | Baski Hesap',
    desc: 'Официальные акции, скидки и промокоды на 3D-принтеры и филамент для региона Россия.',
    anaSayfa: 'Главная',
    sayfaAdi: 'Акции',
    h1: 'Официальные акции',
    alt: 'Актуальные акции и промокоды на 3D-принтеры и расходники.',
    filtreHepsi: 'Все',
    polyRozet: '🎁 Скидка 15% на 1-й заказ · Код: ERDALKESKIN',
    polyBaslik: 'Polymaker (shop.polymaker.com)',
    polyAciklama: 'Используйте промокод ERDALKESKIN при первом заказе для скидки 15%.',
    polyKopyala: 'Копировать код',
    polyKopyalandi: 'Скопировано ✓',
    polyGit: 'shop.polymaker.com ↗',
    seffafNot: 'Ссылки могут содержать партнёрские параметры без доплат для покупателя и без влияния на рейтинг цен.',
    anaSayfaBtn: '← На главную',
    bosBaslik: 'Активных акций для России пока нет',
    bosAciklama: 'Региональные акции для России появятся здесь сразу после подключения российских магазинов.',
  },
  it: {
    title: 'Offerte e Promozioni — Stampanti 3D e Filamenti | Baski Hesap',
    desc: 'Promozioni ufficiali, sconti e codici coupon su stampanti 3D e filamenti per l’Italia.',
    anaSayfa: 'Home',
    sayfaAdi: 'Offerte',
    h1: 'Offerte ufficiali',
    alt: 'Promozioni ufficiali e codici sconto per stampanti 3D e filamenti.',
    filtreHepsi: 'Tutte',
    polyRozet: '🎁 -15% sul 1° Ordine · Codice: ERDALKESKIN',
    polyBaslik: 'Polymaker (shop.polymaker.com)',
    polyAciklama: 'Usa il codice ERDALKESKIN al checkout sul tuo primo ordine per ottenere il 15% di sconto.',
    polyKopyala: 'Copia codice',
    polyKopyalandi: 'Copiato ✓',
    polyGit: 'shop.polymaker.com ↗',
    seffafNot: 'I link possono contenere parametri di affiliazione ufficiali senza alcun costo aggiuntivo per te.',
    anaSayfaBtn: '← Torna alla Home',
    bosBaslik: 'Nessuna promozione attiva per l’Italia al momento',
    bosAciklama: 'Le offerte ufficiali dedicate ai negozi italiani appariranno qui non appena saranno collegate.',
  },
  cn: {
    title: '官方促销与优惠码 — 3D 打印机与耗材 | Baski Hesap',
    desc: '中国地区 3D 打印机、PLA/PETG 耗材与光敏树脂官方促销活动及优惠码汇总。',
    anaSayfa: '首页',
    sayfaAdi: '促销活动',
    h1: '官方促销活动',
    alt: '3D 打印机、耗材与光敏树脂官方品牌活动与优惠码。',
    filtreHepsi: '全部',
    polyRozet: '🎁 首单立减 15% · 优惠码：ERDALKESKIN',
    polyBaslik: 'Polymaker (shop.polymaker.com)',
    polyAciklama: '首次下单结账时输入优惠码 ERDALKESKIN 即可享 15% 折扣。',
    polyKopyala: '复制优惠码',
    polyKopyalandi: '已复制 ✓',
    polyGit: 'shop.polymaker.com ↗',
    seffafNot: '部分链接可能包含官方合作返佣参数，不会增加您的购机成本，也不会影响客观比价排序。',
    anaSayfaBtn: '← 返回首页',
    bosBaslik: '中国区当前暂无进行中的官方活动',
    bosAciklama: '中国区接入店铺的官方促销与优惠码上线后将第一时间在此展示。',
  },
});

export function kampanyalarSitemapKayitlari() {
  const bugun = new Date().toISOString().slice(0, 10);
  return Object.entries(KAMPANYA_YOLLARI)
    .filter(([k]) => ['tr', 'en', 'fr', 'ja', 'ru', 'it', 'cn'].includes(k))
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
  const kod = ['tr', 'en', 'fr', 'ja', 'ru', 'it', 'cn'].includes(dil) ? dil : 'tr';
  const c = KOPYA[kod];
  const anaYol = kod === 'tr' ? '/' : `/${kod}`;
  const tamKok = String(tabanUrl || 'https://baskihesap.tech').replace(/\/+$/, '');
  const yol = KAMPANYA_YOLLARI[kod];
  const canonicalUrl = `${tamKok}${yol}`;

  const liste = kampanyalarDilIcin(kod);
  const markalar = [...new Set(liste.map((k) => k.marka))];
  const genisler = liste.filter((k) => k.tip === 'wide');
  const seritler = liste.filter((k) => k.tip === 'strip');
  const kompaktlar = liste.filter((k) => k.tip === 'compact');

  const polyKupon = PARTNER_KUPONLARI.polymaker_us;
  const polyUrl = afiliyeLink('polymaker_us', 'https://shop.polymaker.com/') || 'https://shop.polymaker.com/ERDALKESKIN';
  const iiidKupon = PARTNER_KUPONLARI.iiidmax;
  const iiidUrl = afiliyeLink('iiidmax', 'https://iiidmax.com/') || 'https://iiidmax.com/?ref=erdalkeskin';

  const jsonLdList = [
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: c.h1,
      description: c.desc,
      url: canonicalUrl,
      inLanguage: kod === 'cn' ? 'zh-CN' : kod,
      numberOfItems: liste.length,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: c.anaSayfa, item: `${tamKok}${anaYol}` },
        { '@type': 'ListItem', position: 2, name: c.sayfaAdi, item: canonicalUrl },
      ],
    },
    ...(liste.length ? [{
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: c.h1,
      numberOfItems: liste.length,
      itemListElement: liste.map((k, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: k.alt,
        url: k.url,
      })),
    }] : []),
  ];

  const genisHtml = genisler.map((k) => `
    <article class="kp-banner-kart" data-kp-marka="${htmlKacis(k.marka)}">
      <div class="kp-kart-etiket">
        <span class="kp-marka-chip">${htmlKacis(k.marka)}</span>
        <span class="kp-bolge-chip">${htmlKacis(k.bolge)}</span>
      </div>
      <a class="kp-banner-link"
         href="${htmlKacis(k.url)}"
         target="_blank"
         rel="noopener sponsored nofollow"
         data-afiliye-site="${htmlKacis(k.siteId)}">
        ${kampanyaPictureHtml({ gorsel: k.gorsel, alt: k.alt, width: k.width, height: k.height, eager: true, fetchpriority: 'high' })}
      </a>
    </article>
  `).join('');

  const seritHtml = seritler.map((k) => `
    <article class="kp-serit-kart" data-kp-marka="${htmlKacis(k.marka)}">
      <div class="kp-kart-etiket">
        <span class="kp-marka-chip">${htmlKacis(k.marka)}</span>
        <span class="kp-bolge-chip">${htmlKacis(k.bolge)}</span>
      </div>
      <a class="kp-serit-banner-link"
         href="${htmlKacis(k.url)}"
         target="_blank"
         rel="noopener sponsored nofollow"
         data-afiliye-site="${htmlKacis(k.siteId)}">
        ${kampanyaPictureHtml({ gorsel: k.gorsel, alt: k.alt, width: k.width, height: k.height, eager: false })}
      </a>
    </article>
  `).join('');

  const kompaktHtml = kompaktlar.map((k) => `
    <article class="kp-kompakt-kart" data-kp-marka="${htmlKacis(k.marka)}">
      <div class="kp-kart-etiket">
        <span class="kp-marka-chip">${htmlKacis(k.marka)}</span>
        <span class="kp-bolge-chip">${htmlKacis(k.bolge)}</span>
      </div>
      <a class="kp-kompakt-link"
         href="${htmlKacis(k.url)}"
         target="_blank"
         rel="noopener sponsored nofollow"
         data-afiliye-site="${htmlKacis(k.siteId)}">
        ${kampanyaPictureHtml({ gorsel: k.gorsel, alt: k.alt, width: k.width, height: k.height, eager: false })}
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
      <div class="kp-hero-ust">
        <div>
          <h1>${htmlKacis(c.h1)}</h1>
          <p class="kp-hero-alt">${htmlKacis(liste.length ? c.alt : c.bosAciklama)}</p>
        </div>
        ${markalar.length > 1 ? `<div class="kp-filtre-bar" role="group" aria-label="${htmlKacis(c.filtreHepsi)}">
          <button type="button" class="kp-filtre-btn aktif" data-kp-filtre="hepsi">${htmlKacis(c.filtreHepsi)}</button>
          ${markalar.map((m) => `<button type="button" class="kp-filtre-btn" data-kp-filtre="${htmlKacis(m)}">${htmlKacis(m)}</button>`).join('')}
        </div>` : ''}
      </div>
    </section>

    ${!liste.length ? `<section class="kp-bos-durum" aria-live="polite">
      <h2>${htmlKacis(c.bosBaslik)}</h2>
      <p>${htmlKacis(c.bosAciklama)}</p>
      <a class="kp-cta" href="${htmlKacis(anaYol)}">${htmlKacis(c.anaSayfaBtn)}</a>
    </section>${kod === 'it' ? `<section class="kp-poly-kart" aria-label="eBay Italia Programma Ricondizionato" style="margin-top:16px">
      <div class="kp-poly-sol">
        <span class="kp-rozet">♻️ eBay Italia · Programma Ricondizionato</span>
        <h3>eBay Italia — Stampanti 3D e Elettronica Ricondizionata</h3>
        <p>Scopri le offerte ufficiali del Programma Ricondizionato su eBay.it con link tracciato ufficiale.</p>
      </div>
      <div class="kp-poly-eylemler">
        <a class="kp-cta" href="https://www.ebay.it/e/campagne-speciali/programma-ricondizionato?mkcid=1&amp;mkrid=724-53478-19255-0&amp;siteid=101&amp;campid=5339259915&amp;toolid=20014&amp;customid=&amp;mkevt=1" target="_blank" rel="noopener sponsored nofollow" data-afiliye-site="ebay_it">ebay.it Ricondizionato ↗</a>
      </div>
    </section>` : ''}` : `
    ${genisler.length ? `<section class="kp-bolum" aria-label="${htmlKacis(c.sayfaAdi)}">
      <div class="kp-izgara">
        ${genisHtml}
      </div>
    </section>` : ''}

    ${(seritler.length + kompaktlar.length) ? `<section class="kp-serit-bolum" id="kpSeritBolum" aria-label="${htmlKacis(c.sayfaAdi)}">
      <div class="kp-serit-liste">
        ${seritHtml}
        ${kompaktHtml}
      </div>
    </section>` : ''}

    <section class="kp-poly-kart" aria-label="Polymaker ERDALKESKIN">
      <div class="kp-poly-sol">
        <span class="kp-rozet">${htmlKacis(c.polyRozet)}</span>
        <h3>${htmlKacis(c.polyBaslik)}</h3>
        <p>${htmlKacis(c.polyAciklama)}</p>
      </div>
      <div class="kp-poly-eylemler">
        <button type="button" class="kp-kod-kopyala" id="kpPolyKopyalaBtn" data-kp-kopyala data-kod="${htmlKacis(polyKupon.kodu)}" data-etiket-ok="${htmlKacis(c.polyKopyalandi)}">${htmlKacis(c.polyKopyala)}: <b>${htmlKacis(polyKupon.kodu)}</b></button>
        <a class="kp-cta" href="${htmlKacis(polyUrl)}" target="_blank" rel="noopener sponsored nofollow" data-afiliye-site="polymaker_us">${htmlKacis(c.polyGit)}</a>
      </div>
    </section>

    ${iiidKupon ? `<section class="kp-poly-kart" aria-label="IIID Max ERDALKESKIN">
      <div class="kp-poly-sol">
        <span class="kp-rozet">${htmlKacis(iiidKupon.kisa[kod] || iiidKupon.kisa.en)}</span>
        <h3>${htmlKacis(`${iiidKupon.magazaAd} (iiidmax.com)`)}</h3>
        <p>${htmlKacis(`${iiidKupon.metin[kod] || iiidKupon.metin.en} — ${iiidKupon.kosul[kod] || iiidKupon.kosul.en} (${iiidKupon.kodu})`)}</p>
      </div>
      <div class="kp-poly-eylemler">
        <button type="button" class="kp-kod-kopyala" id="kpIiidKopyalaBtn" data-kp-kopyala data-kod="${htmlKacis(iiidKupon.kodu)}" data-etiket-ok="${htmlKacis(c.polyKopyalandi)}">${htmlKacis(c.polyKopyala)}: <b>${htmlKacis(iiidKupon.kodu)}</b></button>
        <a class="kp-cta" href="${htmlKacis(iiidUrl)}" target="_blank" rel="noopener sponsored nofollow" data-afiliye-site="iiidmax">iiidmax.com ↗</a>
      </div>
    </section>` : ''}

    ${Date.now() <= MESHY_XMAS_BITIS_MS && c.meshyBaslik ? `<section class="kp-poly-kart" aria-label="Meshy AI XMASGIFT70">
      <div class="kp-poly-sol">
        <span class="kp-rozet">${htmlKacis(c.meshyRozet)}</span>
        <h3>${htmlKacis(c.meshyBaslik)}</h3>
        <p>${htmlKacis(c.meshyAciklama)}</p>
      </div>
      <div class="kp-poly-eylemler">
        <button type="button" class="kp-kod-kopyala" id="kpMeshyKopyalaBtn" data-kp-kopyala data-kod="${htmlKacis(MESHY_XMAS_KODU)}" data-etiket-ok="${htmlKacis(c.polyKopyalandi)}">${htmlKacis(c.polyKopyala)}: <b>${htmlKacis(MESHY_XMAS_KODU)}</b></button>
        <a class="kp-cta" href="${htmlKacis(MESHY_XMAS_URL)}" target="_blank" rel="noopener sponsored nofollow" data-afiliye-site="meshy">${htmlKacis(c.meshyGit)}</a>
      </div>
    </section>` : ''}

    <p class="kp-seffaf-not">
      ${htmlKacis(c.seffafNot)} · <a href="${htmlKacis(anaYol)}">${htmlKacis(c.anaSayfaBtn)}</a>
    </p>

    <script>
      (function () {
        var btns = document.querySelectorAll('[data-kp-filtre]');
        var cards = document.querySelectorAll('[data-kp-marka]');
        var seritBolum = document.getElementById('kpSeritBolum');
        btns.forEach(function (b) {
          b.addEventListener('click', function () {
            var m = b.getAttribute('data-kp-filtre');
            btns.forEach(function (x) { x.classList.toggle('aktif', x === b); });
            cards.forEach(function (card) {
              card.hidden = !(m === 'hepsi' || card.getAttribute('data-kp-marka') === m);
            });
            if (seritBolum) {
              seritBolum.hidden = seritBolum.querySelectorAll('[data-kp-marka]:not([hidden])').length === 0;
            }
          });
        });
        document.querySelectorAll('[data-kp-kopyala]').forEach(function (kopya) {
          kopya.addEventListener('click', function () {
            var kod = kopya.getAttribute('data-kod') || '';
            var okTxt = kopya.getAttribute('data-etiket-ok') || 'Copied';
            if (kod && navigator.clipboard) navigator.clipboard.writeText(kod).catch(function () {});
            var eski = kopya.innerHTML;
            kopya.textContent = okTxt;
            setTimeout(function () { kopya.innerHTML = eski; }, 2200);
          });
        });
      })();
    </script>`}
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
