/**
 * 🔍 Teknik SEO Sözleşme Testleri (2026-11-29)
 *
 * Kapsam:
 *  1) Statik TR sayfalarında robots (max-image-preview:large), OG ve Twitter eksiksizliği
 *  2) server.js kanonik 301 (www., /index.html, sondaki /), X-Robots-Tag ve koşulsuz canonical/hreflang
 *  3) Sitemap karşılıklı hreflang bütünlüğü (TR kategoriler + /rehber + EN/FR/JA eşleri)
 *  4) sayfaIskeleti meta etiketleri + Product/AggregateOffer/OfferShippingDetails + BreadcrumbList/ItemList
 *  5) Alt menü (footer) iç link ağı (TR/EN/FR/JA blog, piyasa endeksi, widget)
 *
 * Kullanım: node scripts/test-seo.mjs
 */
import fs from 'node:fs';
import {
  SEO_KATEGORILER, sitemapKayitlari, katalogDiziniHtml, globalKatalogDiziniHtml,
  globalKategoriSayfasiHtml, urunSayfasiHtml, FOOTER_HUB_HTML, footerHubHtml,
} from '../src/seoSayfalar.js';
import {
  rehberSitemapKayitlari, rehberDiziniHtml, globalRehberDiziniHtml,
} from '../src/rehberSayfalar.js';
import { globalKategoriSitemapKayitlari, globalAracSitemapKayitlari, globalAnaSayfaHtml, globalAracSayfasiBul } from '../src/globalAracSayfalar.js';
import { kampanyalarSayfasiHtml } from '../src/kampanyalarSayfa.js';
import { RENK_ESLESTIRICI_YOLLARI, renkEslestiriciSayfasiHtml, renkEslestiriciSitemapKayitlari } from '../src/renkSayfa.js';
import { closeDatabase } from '../src/store.js';

let gecen = 0; let toplam = 0;
const hatalar = [];
const kontrol = (ad, kosul, ek = '') => {
  toplam++;
  if (kosul) { gecen++; return true; }
  hatalar.push(ad + (ek ? ` — ${ek}` : ''));
  console.log(`  ✗ ${ad}${ek ? ' — ' + ek : ''}`);
  return false;
};

const KOK = 'https://baskihesap.tech';

console.log('\n1) 🏷️ Statik HTML meta & sosyal etiket eksiksizliği');
for (const dosya of ['public/index.html', 'public/maliyet.html', 'public/sepet.html', 'public/slicer.html']) {
  const html = fs.readFileSync(dosya, 'utf8');
  kontrol(`${dosya}: robots max-image-preview:large`,
    html.includes('content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"'));
  kontrol(`${dosya}: og:locale, og:image:width/height/alt ve twitter:title/description`,
    html.includes('property="og:locale"')
    && html.includes('property="og:image:width"')
    && html.includes('property="og:image:height"')
    && html.includes('property="og:image:alt"')
    && html.includes('name="twitter:title"')
    && html.includes('name="twitter:description"'));
}

console.log('\n2) 🔁 server.js 301 kanonikleştirme, X-Robots-Tag & koşulsuz canonical');
{
  const srv = fs.readFileSync('server.js', 'utf8');
  kontrol('www. → kök alan adı 301 yönlendirmesi var', srv.includes("hamHost.startsWith('www.')") && srv.includes('res.redirect(301,'));
  kontrol('/index.html → / 301 yönlendirmesi var', srv.includes("req.path === '/index.html'") && srv.includes("res.redirect(301, '/' + qs)"));
  kontrol('sondaki / → temiz yol 301 yönlendirmesi var', srv.includes("req.path.endsWith('/')") && srv.includes('res.redirect(301, temiz + qs)'));
  kontrol('/api/* ve /widget için X-Robots-Tag: noindex, nofollow var',
    srv.includes("req.path.startsWith('/api/')")
    && srv.includes("req.path === '/widget'")
    && srv.includes("res.setHeader('X-Robots-Tag', 'noindex, nofollow')"));
  kontrol('statikHtmlSun PUBLIC_URL boş olsa da yayinKoku(req) ile canonical/hreflang yazar',
    srv.includes('const tamKok = yayinKoku(req);')
    && !srv.includes('if (acik && canonicalEkle)'));
}

console.log('\n3) 🌐 Sitemap karşılıklı hreflang bütünlüğü');
{
  const trSm = sitemapKayitlari();
  const enKatSm = globalKategoriSitemapKayitlari('en');
  for (const kat of SEO_KATEGORILER) {
    const trKayit = trSm.find(x => x.yol === `/kategori/${kat.slug}`);
    const enKayit = enKatSm.find(x => x.alternates?.tr === `/kategori/${kat.slug}`);
    kontrol(`/kategori/${kat.slug} TR sitemap alternates 4 dil + x-default taşır ve EN ile birebir örtüşür`,
      !!trKayit?.alternates
      && !!enKayit?.alternates
      && trKayit.alternates.tr === enKayit.alternates.tr
      && trKayit.alternates.en === enKayit.alternates.en
      && trKayit.alternates.fr === enKayit.alternates.fr
      && trKayit.alternates.ja === enKayit.alternates.ja
      && trKayit.alternates['x-default'] === enKayit.alternates['x-default']);
  }

  const rehberSm = rehberSitemapKayitlari();
  const rehberAna = rehberSm.find(x => x.yol === '/rehber');
  kontrol('/rehber sitemap kaydı 4 dil + x-default alternates taşır',
    rehberAna?.alternates?.tr === '/rehber'
    && rehberAna?.alternates?.en === '/en/guides'
    && rehberAna?.alternates?.fr === '/fr/guides'
    && rehberAna?.alternates?.ja === '/ja/guides'
    && rehberAna?.alternates?.['x-default'] === '/en/guides');
}

console.log('\n4) 🧩 Schema.org (BreadcrumbList, ItemList, AggregateOffer, OfferShippingDetails)');
{
  const trKat = katalogDiziniHtml([], KOK);
  kontrol('/urunler BreadcrumbList + ItemList + robots max-image-preview + og:image:width taşır',
    trKat.includes('"@type":"BreadcrumbList"')
    && trKat.includes('"@type":"ItemList"')
    && trKat.includes('max-image-preview:large')
    && trKat.includes('property="og:image:width"'));

  for (const dil of ['en', 'fr', 'ja']) {
    const gk = globalKatalogDiziniHtml(dil, [], KOK);
    kontrol(`/${dil} katalog dizini BreadcrumbList + ItemList taşır`,
      gk.includes('"@type":"BreadcrumbList"') && gk.includes('"@type":"ItemList"'));

    const gkat = globalKategoriSayfasiHtml(dil, SEO_KATEGORILER[0], [], KOK);
    kontrol(`/${dil} kategori sayfası BreadcrumbList + ItemList taşır`,
      gkat.includes('"@type":"BreadcrumbList"') && gkat.includes('"@type":"ItemList"'));

    const greh = globalRehberDiziniHtml(dil, KOK, []);
    kontrol(`/${dil}/guides BreadcrumbList + ItemList taşır`,
      greh.includes('"@type":"BreadcrumbList"') && greh.includes('"@type":"ItemList"'));
  }

  const trReh = rehberDiziniHtml(KOK, []);
  kontrol('/rehber BreadcrumbList + ItemList taşır',
    trReh.includes('"@type":"BreadcrumbList"') && trReh.includes('"@type":"ItemList"'));

  const ornekUrun = {
    id: 999001,
    slug: 'anycubic-pla-filament-1-75-mm',
    yol: '/urun/anycubic-pla-filament-1-75-mm',
    ad: 'Anycubic PLA Filament 1.75 Mm Turuncu',
    sorgu: 'Anycubic PLA Filament Turuncu',
    marka: 'Anycubic',
    modelKodu: 'ANY260106-02',
    kategori: 'filament',
    kategoriSlug: 'pla-filament',
    enUcuzFiyat: 695.8,
    enPahaliFiyat: 749,
    enUcuzSite: '3Dream',
    stokluSayisi: 2,
    paraBirimi: 'TRY',
    teklifler: [
      { site: '3Dream', baslik: 'Anycubic PLA Turuncu', kargo: 'Ücretsiz Kargo', stokta: true, fiyat: 695.8, paraBirimi: 'TRY', url: 'https://store.3dream.com.tr/products/anycubic-pla-filament-1-75-mm-1' },
      { site: 'Mağaza B', baslik: 'Anycubic PLA Turuncu', kargo: 'Kargo sepette', stokta: true, fiyat: 749, paraBirimi: 'TRY', url: 'https://example.com/b' },
    ],
  };
  const urunHtml = urunSayfasiHtml(ornekUrun, KOK, [ornekUrun], 'tr');
  kontrol('Ürün sayfası AggregateOffer priceValidUntil + ücretsiz kargolu teklifte OfferShippingDetails taşır',
    urunHtml.includes('"@type":"AggregateOffer"')
    && urunHtml.includes('"@type":"OfferShippingDetails"')
    && urunHtml.includes('"addressCountry":"TR"')
    && urunHtml.includes('"value":"0"'));
}

console.log('\n5) 🔗 Alt menü (footer) iç link ağı');
{
  const idxHtml = fs.readFileSync('public/index.html', 'utf8');
  kontrol('TR index.html ve SSR footer /rehber/blog ve /piyasa-endeksi linklerini içerir',
    idxHtml.includes('href="/rehber/blog"')
    && idxHtml.includes('href="/piyasa-endeksi"')
    && FOOTER_HUB_HTML.includes('href="/rehber/blog"')
    && FOOTER_HUB_HTML.includes('href="/piyasa-endeksi"'));

  for (const [dil, blogYol, embedYol] of [
    ['en', '/en/guides/blog', '/en/embed'],
    ['fr', '/fr/guides/blog', '/fr/embed'],
    ['ja', '/ja/guides/blog', '/ja/embed'],
  ]) {
    const f = footerHubHtml(dil);
    kontrol(`${dil.toUpperCase()} footer blog, market-index ve embed linklerini içerir`,
      f.includes(`href="${blogYol}"`) && f.includes('href="/en/market-index"') && f.includes(`href="${embedYol}"`));
  }
}

console.log('\n6) 📊 Canlı Borsa (/borsa) SEO, Schema.org & /borsa-kart.html noindex');
{
  const { llmsTxtOlustur } = await import('../src/geo.js');
  const srv = fs.readFileSync('server.js', 'utf8');
  const idxHtml = fs.readFileSync('public/index.html', 'utf8');
  const robots = fs.readFileSync('public/robots.txt', 'utf8');
  const trSm = sitemapKayitlari();

  kontrol('sitemapKayitlari /borsa içerir', trSm.some(x => x.yol === '/borsa'));
  kontrol('TR footer hub ve index.html /borsa iç linkini taşır',
    idxHtml.includes('href="/borsa"') && FOOTER_HUB_HTML.includes('href="/borsa"'));
  kontrol('robots.txt /borsa izinli, /borsa-kart.html engelli',
    robots.includes('Allow: /borsa') && robots.includes('Disallow: /borsa-kart.html'));
  kontrol('llms.txt /borsa atıfını içerir', llmsTxtOlustur(KOK).includes(`${KOK}/borsa`));
  kontrol('server.js /borsa için benzersiz H1, CollectionPage, BreadcrumbList, ItemList ve Product.image üretir',
    srv.includes('function borsaSsrHazirla')
    && srv.includes("'@type': 'CollectionPage'")
    && srv.includes("'@type': 'BreadcrumbList'")
    && srv.includes("'@type': 'ItemList'")
    && srv.includes("'@type': 'Product'")
    && srv.includes('validFrom:')
    && srv.includes('priceValidUntil:')
    && srv.includes('image: [(u.gorsel')
    && srv.includes("req.path === '/borsa-kart.html'"));

  for (const [dil, borsaYol] of [['en', '/en/exchange'], ['fr', '/fr/bourse'], ['ja', '/ja/exchange']]) {
    const gsm = globalAracSitemapKayitlari(dil);
    const borsaHtml = globalAnaSayfaHtml(dil, KOK, { borsaOdak: true });
    const anaHtml = globalAnaSayfaHtml(dil, KOK);
    const borsaLdEslesme = [...borsaHtml.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
    const borsaUrunler = borsaLdEslesme.flatMap((m) => {
      try {
        const d = JSON.parse(m[1]);
        const graf = Array.isArray(d['@graph']) ? d['@graph'] : [d];
        const il = graf.find((g) => g['@type'] === 'ItemList');
        return Array.isArray(il?.itemListElement) ? il.itemListElement.map((x) => x.item).filter(Boolean) : [];
      } catch { return []; }
    });
    const urunlerGecerli = borsaUrunler.length > 0 && borsaUrunler.every((p) =>
      p['@type'] === 'Product' && Array.isArray(p.image) && p.image[0] && /^https:\/\//.test(p.image[0]) && p.offers?.validFrom && p.offers?.priceValidUntil,
    );
    kontrol(`${dil.toUpperCase()} sitemap, footer, robots ve SSR ${borsaYol} içerir (Product.image tam, Türkçe JSON-LD sızıntısı yok)`,
      gsm.some(x => x.yol === borsaYol)
      && footerHubHtml(dil).includes(`href="${borsaYol}"`)
      && robots.includes(`Allow: ${borsaYol}`)
      && borsaHtml.includes('data-borsa-odak="1"')
      && urunlerGecerli
      && anaHtml.includes('"publishingPrinciples"')
      && anaHtml.includes('"description"')
      && !/60\+\s*mağazada|Baskı Hesap fiyatları nasıl hesaplar/i.test(borsaHtml)
      && !/60\+\s*mağazada|Baskı Hesap fiyatları nasıl hesaplar/i.test(anaHtml));
  }
  kontrol('TR index.html ve /en, /fr, /ja görünür FAQ (.seo-sss) ve JSON-LD senkronu güncel arama/kargo özelliklerini taşır',
    idxHtml.includes('Kademeli kargo ve ücretsiz kargo eşiği fiyatlara nasıl yansır?')
    && idxHtml.includes('Kademeli kargo ve marka + malzeme araması')
    && globalAnaSayfaHtml('en', KOK).includes('PETG under $20')
    && globalAnaSayfaHtml('fr', KOK).includes('PETG sous 20€')
    && globalAnaSayfaHtml('ja', KOK).includes('2500円以下'));

  for (const yol of ['/en/cost-calculator', '/fr/calculateur-cout', '/ja/cost-calculator', '/en/basket', '/en/slicer', '/en/alerts']) {
    const h = globalAracSayfasiBul(yol).olustur(KOK);
    kontrol(`${yol} canonical, og:url ve tam URL og:image taşır`,
      h.includes(`<link rel="canonical" href="${KOK}${yol}" />`)
      && h.includes(`<meta property="og:url" content="${KOK}${yol}" />`)
      && h.includes(`content="${KOK}/og-gorsel.png"`));
  }

  const trKampHtml = kampanyalarSayfasiHtml('tr', KOK);
  kontrol('/kampanyalar (TR) boş ItemList JSON-LD üretmez, CollectionPage taşır',
    trKampHtml.includes('"@type":"CollectionPage"') && !trKampHtml.includes('"itemListElement":[]'));

  const llms = llmsTxtOlustur(KOK);
  kontrol('llms.txt global borsa ve kampanya merkezlerini içerir',
    llms.includes(`${KOK}/en/exchange`)
    && llms.includes(`${KOK}/fr/bourse`)
    && llms.includes(`${KOK}/ja/exchange`)
    && llms.includes(`${KOK}/en/campaigns`));

  const renkSm = renkEslestiriciSitemapKayitlari();
  for (const [dil, rYol] of Object.entries(RENK_ESLESTIRICI_YOLLARI).filter(([k]) => ['tr', 'en', 'fr', 'ja'].includes(k))) {
    const rHtml = renkEslestiriciSayfasiHtml(dil, KOK, { hex: 'D4AF37', market: dil === 'en' ? 'eu' : undefined });
    kontrol(`Renk Eşleştirici ${dil.toUpperCase()} (${rYol}) temiz canonical, sitemap, footer, robots ve Speakable WebApplication taşır`,
      renkSm.some((x) => x.yol === rYol)
      && footerHubHtml(dil).includes(`href="${rYol}"`)
      && robots.includes(`Allow: ${rYol}`)
      && rHtml.includes(`<link rel="canonical" href="${KOK}${rYol}" />`)
      && rHtml.includes('"@type":"WebApplication"')
      && rHtml.includes('"@type":"SpeakableSpecification"')
      && rHtml.includes('hreflang="x-default"'));
  }
  kontrol('TR ve Global ana sayfalar Renk Eşleştirici iç linkini ve FAQ sorusunu taşır',
    idxHtml.includes('href="/renk-eslestirici"')
    && idxHtml.includes('Fotoğraftan veya paletten filament rengi')
    && globalAnaSayfaHtml('en', KOK).includes('href="/en/color-matcher"')
    && globalAnaSayfaHtml('fr', KOK).includes('href="/fr/nuancier-filament"')
    && globalAnaSayfaHtml('ja', KOK).includes('href="/ja/color-matcher"')
    && globalAnaSayfaHtml('ru', KOK).includes('href="/ru/color-matcher"')
    && globalAnaSayfaHtml('it', KOK).includes('href="/it/color-matcher"')
    && globalAnaSayfaHtml('cn', KOK).includes('href="/cn/color-matcher"'));

  console.log('\n7) 🌍 Global Ülke İzolasyonu (BASKI_HESAP_ORTAM, Bölgesel Mağaza & Borsa Ayrımı)');
  const globalPazarRotalari = [
    ['/en', 'en', 'us', 'USD'],
    ['/fr', 'fr', 'fr', 'EUR'],
    ['/ja', 'ja', 'jp', 'JPY'],
    ['/ru', 'ru', 'ru', 'RUB'],
    ['/it', 'it', 'it', 'EUR'],
    ['/cn', 'cn', 'cn', 'CNY'],
    ['/en/exchange', 'en', 'us', 'USD'],
    ['/fr/bourse', 'fr', 'fr', 'EUR'],
    ['/ja/exchange', 'ja', 'jp', 'JPY'],
    ['/ru/exchange', 'ru', 'ru', 'RUB'],
    ['/it/exchange', 'it', 'it', 'EUR'],
    ['/cn/exchange', 'cn', 'cn', 'CNY'],
    ['/en/cost-calculator', 'en', 'us', 'USD'],
    ['/fr/calculateur-cout', 'fr', 'fr', 'EUR'],
    ['/ja/cost-calculator', 'ja', 'jp', 'JPY'],
    ['/ru/cost-calculator', 'ru', 'ru', 'RUB'],
    ['/it/cost-calculator', 'it', 'it', 'EUR'],
    ['/cn/cost-calculator', 'cn', 'cn', 'CNY'],
    ['/en/basket', 'en', 'us', 'USD'],
    ['/fr/panier', 'fr', 'fr', 'EUR'],
    ['/ja/basket', 'ja', 'jp', 'JPY'],
    ['/ru/basket', 'ru', 'ru', 'RUB'],
    ['/it/basket', 'it', 'it', 'EUR'],
    ['/cn/basket', 'cn', 'cn', 'CNY'],
    ['/en/slicer', 'en', 'us', 'USD'],
    ['/fr/slicer', 'fr', 'fr', 'EUR'],
    ['/ja/slicer', 'ja', 'jp', 'JPY'],
    ['/ru/slicer', 'ru', 'ru', 'RUB'],
    ['/it/slicer', 'it', 'it', 'EUR'],
    ['/cn/slicer', 'cn', 'cn', 'CNY'],
    ['/en/alerts', 'en', 'us', 'USD'],
    ['/fr/alertes', 'fr', 'fr', 'EUR'],
    ['/ja/alerts', 'ja', 'jp', 'JPY'],
    ['/ru/alerts', 'ru', 'ru', 'RUB'],
    ['/it/alerts', 'it', 'it', 'EUR'],
    ['/cn/alerts', 'cn', 'cn', 'CNY'],
  ];
  let tumRotalarIzole = true;
  for (const [yol, beklenenDil, beklenenMarket, beklenenPara] of globalPazarRotalari) {
    const h = globalAracSayfasiBul(yol).olustur(KOK);
    const m = h.match(/window\.BASKI_HESAP_ORTAM\s*=\s*(\{[^\n<]+\});/);
    let ortam = null;
    try { ortam = m ? JSON.parse(m[1]) : null; } catch { ortam = null; }
    const trMagazaSizintisi = /<li>(?:Trendyol|Hepsiburada|Amazon\.tr|Robotistan|Porima 3D)<\/li>/.test(h);
    if (!ortam
      || ortam.dil !== beklenenDil
      || ortam.market !== beklenenMarket
      || ortam.currency !== beklenenPara
      || !h.includes('/i18n-global.js')
      || !h.includes('/para.js')
      || trMagazaSizintisi) {
      tumRotalarIzole = false;
      console.error('İzolasyon hatası:', yol, { ortam: !!ortam, trMagazaSizintisi });
    }
  }
  kontrol('36 yabancı ülke rotasının tamamı (/en, /fr, /ja, /ru, /it, /cn ana sayfa, borsa ve araçlar) kendi pazar/para birimini ve BASKI_HESAP_ORTAM betiğini eksiksiz taşır, TR mağazası sızdırmaz', tumRotalarIzole);
}

try { closeDatabase(); } catch { /* kapalı */ }

console.log('\n' + '─'.repeat(48));
console.log(`SEO: ${gecen}/${toplam} kontrol geçti`);
if (hatalar.length) {
  console.log('Başarısız:', hatalar);
  process.exitCode = 1;
}
