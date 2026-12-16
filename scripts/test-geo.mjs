/**
 * 🤖 GEO (Generative Engine Optimization) Sözleşme Testleri (2026-11-28)
 *
 * Kapsam:
 *  1) /llms.txt ve /llms-full.txt içerik, metodoloji, kanonik URL ve gizlilik
 *  2) piyasaEndeksiVerisi() gerçek veri dürüstlüğü (sahte/sıfır/negatif fiyat yok)
 *  3) /piyasa-endeksi & /en/market-index HTML + Dataset JSON-LD
 *  4) public/robots.txt AI tarayıcı politikası + tam Sitemap URL
 *  5) Answer-First (.geo-ozet), Organization & WebSite Schema.org zenginleştirmeleri
 *
 * Kullanım: node scripts/test-geo.mjs
 */
import fs from 'node:fs';
import {
  llmsTxtOlustur, llmsFullTxtOlustur, piyasaEndeksiVerisi,
  piyasaEndeksiSayfasiHtml, geoSitemapKayitlari,
} from '../src/geo.js';
import { globalDuelloBul } from '../src/globalDuelloRehberleri.js';
import { globalAnaSayfaHtml } from '../src/globalAracSayfalar.js';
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
const bolum = (ad) => console.log(`\n${ad}`);

bolum('1) 📄 llms.txt & llms-full.txt');
const llms = llmsTxtOlustur('https://baskihesap.tech');
const llmsFull = llmsFullTxtOlustur('https://baskihesap.tech');

kontrol('llms.txt Markdown başlığı ve özet taşır',
  llms.startsWith('# Baskı Hesap (baskihesap.tech)') && llms.includes('## Methodology & Data Integrity'));
kontrol('llms.txt ana araç URL’lerini içerir',
  llms.includes('https://baskihesap.tech/en/cost-calculator')
  && llms.includes('https://baskihesap.tech/en/slicer')
  && llms.includes('https://baskihesap.tech/en/embed')
  && llms.includes('https://baskihesap.tech/en/market-index'));
kontrol('llms-full.txt 8 bölgesel pazarı içerir',
  llmsFull.includes('(TR · TRY)') && llmsFull.includes('(US · USD)')
  && llmsFull.includes('(FR · EUR)') && llmsFull.includes('(EU · EUR)')
  && llmsFull.includes('(JP · JPY)') && llmsFull.includes('(RU · RUB)')
  && llmsFull.includes('(IT · EUR)') && llmsFull.includes('(CN · CNY)'));
kontrol('llms-full.txt gizli alan sızdırmaz',
  !/token|chatId|chat_id|botToken|kaynakUrl|adminAnahtari|erisimAnahtari|"?pid"?\s*:/i.test(llms + llmsFull));

bolum('2) 📊 piyasaEndeksiVerisi — gerçek veri dürüstlüğü');
for (const mk of ['tr', 'us', 'fr', 'jp']) {
  const e = piyasaEndeksiVerisi(mk);
  const katlar = Object.values(e.kategoriler);
  const tutarli = katlar.every(k =>
    (k.adet === 0 && k.enDusuk === null && k.medyan === null)
    || (k.adet > 0 && k.enDusuk > 0 && k.medyan >= k.enDusuk));
  kontrol(`${mk.toUpperCase()} piyasa endeksi tutarlı ve sahte değer yok`,
    e.market === mk && /^\d{4}-\d{2}-\d{2}$/.test(e.guncelleme) && tutarli,
    JSON.stringify(e.kategoriler));
}

bolum('3) 🌐 /piyasa-endeksi & /en/market-index + Dataset JSON-LD');
for (const [dil, bekH1] of [['tr', 'Fiyat Endeksi'], ['en', 'Price Index']]) {
  const html = piyasaEndeksiSayfasiHtml(dil, 'https://baskihesap.tech');
  kontrol(`${dil.toUpperCase()} endeks sayfası HTML + Dataset JSON-LD içerir`,
    html.includes(bekH1)
    && html.includes('"@type":"Dataset"')
    && html.includes('"temporalCoverage"')
    && html.includes('"measurementTechnique"')
    && html.includes('"variableMeasured"')
    && html.includes('geo-ozet'));
}
const sm = geoSitemapKayitlari();
kontrol('geoSitemapKayitlari TR + EN döndürür', sm.length === 2 && sm.some(x => x.yol === '/piyasa-endeksi') && sm.some(x => x.yol === '/en/market-index'));

bolum('4) 🤖 robots.txt & server.js GEO rotaları');
const robots = fs.readFileSync('public/robots.txt', 'utf8');
for (const bot of ['OAI-SearchBot', 'ChatGPT-User', 'GPTBot', 'PerplexityBot', 'ClaudeBot', 'Google-Extended', 'Applebot-Extended']) {
  kontrol(`robots.txt ${bot} kuralı var`, robots.includes(`User-agent: ${bot}`));
}
kontrol('robots.txt /llms.txt ve /llms-full.txt izni',
  robots.includes('Allow: /llms.txt') && robots.includes('Allow: /llms-full.txt'));
kontrol('robots.txt tam Sitemap URL’si',
  robots.includes('Sitemap: https://baskihesap.tech/sitemap.xml'));
kontrol('robots.txt admin/api/widget kısıtları korunuyor',
  robots.includes('Disallow: /admin') && robots.includes('Disallow: /api/') && robots.includes('Disallow: /widget'));

const srv = fs.readFileSync('server.js', 'utf8');
kontrol('server.js /llms.txt ve /llms-full.txt rotaları',
  srv.includes("app.get('/llms.txt'") && srv.includes("app.get('/llms-full.txt'"));
kontrol('server.js /piyasa-endeksi ve /en/market-index rotaları',
  srv.includes("app.get(['/piyasa-endeksi', '/en/market-index']"));

bolum('5) ✨ Answer-First (.geo-ozet) & Schema.org Zenginleştirme');
const idxHtml = fs.readFileSync('public/index.html', 'utf8');
const guvenSrc = fs.readFileSync('src/guvenSayfalar.js', 'utf8');
const rehberSrc = fs.readFileSync('src/rehberSayfalar.js', 'utf8');
const seoSrc = fs.readFileSync('src/seoSayfalar.js', 'utf8');
const duelloKayit = globalDuelloBul('/en/guides/heygears-reflex-rs-vs-elegoo-saturn-4-ultra');
const duelloHtml = duelloKayit ? duelloKayit.olustur('https://baskihesap.tech', []) : '';

kontrol('index.html WebSite JSON-LD knowsAbout + areaServed + publishingPrinciples',
  idxHtml.includes('"knowsAbout"') && idxHtml.includes('"areaServed"') && idxHtml.includes('"publishingPrinciples"'));
kontrol('guvenSayfalar Organization knowsAbout + areaServed + publishingPrinciples',
  guvenSrc.includes('knowsAbout:') && guvenSrc.includes('areaServed:') && guvenSrc.includes('publishingPrinciples:'));
kontrol('globalDuelloRehberleri Quick Answer (.geo-ozet) + speakable',
  duelloHtml.includes('geo-ozet') && duelloHtml.includes('Quick Answer') && duelloHtml.includes('SpeakableSpecification'));
kontrol('rehberSayfalar Answer-First (.geo-ozet) + speakable',
  rehberSrc.includes('geo-ozet') && rehberSrc.includes('SpeakableSpecification'));
kontrol('seoSayfalar ürün detay tek cümlelik fiyat özeti (.geo-ozet)',
  seoSrc.includes('class="geo-ozet"') && seoSrc.includes('geoTekCumle'));

bolum('6) 📊 Canlı Borsa (/borsa) GEO — Answer-First, Dataset & AI Bot Kuralları');
kontrol('llms.txt ve llms-full.txt /borsa atıfını ve canlı öne çıkanları içerir',
  llms.includes('https://baskihesap.tech/borsa')
  && llmsFull.includes('Live Market Ticker Board (TR): https://baskihesap.tech/borsa'));
kontrol('/piyasa-endeksi TR sayfası /borsa canlı ekranına bağlanır',
  piyasaEndeksiSayfasiHtml('tr', 'https://baskihesap.tech').includes('href="/borsa"'));
kontrol('robots.txt tüm AI bot blokları /borsa izinli ve /borsa-kart.html engelli tutar',
  (robots.match(/Allow: \/borsa/g) || []).length >= 8
  && (robots.match(/Disallow: \/borsa-kart\.html/g) || []).length >= 8);
kontrol('server.js /borsa için Answer-First (.geo-ozet), SpeakableSpecification, Dataset ve FAQPage üretir',
  srv.includes('class="geo-ozet"')
  && srv.includes('SpeakableSpecification')
  && srv.includes("'@type': 'Dataset'")
  && srv.includes("'@type': 'FAQPage'"));

bolum('7) 🌍 Global Borsa (/en/exchange, /fr/bourse, /ja/exchange), EU Endeks & Güncel GEO');
kontrol('llms.txt 87+ TR mağazası, 45+ US, yeni bölge sayıları, Auto genel malzeme araması ve #2 mağaza fark metodolojisini içerir',
  /\b(?:8[7-9]|9\d|1\d\d)\+ Turkish/.test(llms)
  && llms.includes('45+ US')
  && llms.includes('39+ French')
  && llms.includes('11+ Russian')
  && llms.includes('14+ Italian')
  && llms.includes('10+ Chinese')
  && llms.includes('Phrozen 3D')
  && llms.includes('3D Prima UK')
  && llms.includes('#2 cheapest competing store')
  && llms.includes('Auto mode'));
kontrol('llms-full.txt EU, RU, IT, CN pazarlarını, global borsa öne çıkanlarını ve güncel resmî kampanyaları içerir',
  llmsFull.includes('(EU · EUR)')
  && llmsFull.includes('Live Exchange Highlights — US (https://baskihesap.tech/en/exchange)')
  && llmsFull.includes('Live Exchange Highlights — EU (https://baskihesap.tech/fr/bourse)')
  && llmsFull.includes('Live Exchange Highlights — JP (https://baskihesap.tech/ja/exchange)')
  && llmsFull.includes('https://baskihesap.tech/ru/exchange')
  && llmsFull.includes('https://baskihesap.tech/it/exchange')
  && llmsFull.includes('https://baskihesap.tech/cn/exchange')
  && llmsFull.includes('IIID Max')
  && llmsFull.includes('eBay Italia Programma Ricondizionato')
  && llmsFull.includes('Verified Official Manufacturer Campaigns'));
kontrol('llms.txt çoklu faktörlü global sıralama, satır içi bütçe, US↔EU geçişi ve kademeli kargo metodolojisini içerir',
  llms.includes('PETG under $20')
  && llms.includes('US ↔ EU')
  && llms.includes('Pre-owned')
  && llms.includes('tiered subtotal bracket rules')
  && llms.includes('Hepsivar'));
kontrol('/en/market-index HTML EU satırını ve markdown alternatif bağlantılarını taşır',
  piyasaEndeksiSayfasiHtml('en', 'https://baskihesap.tech').includes('(EUR)')
  && piyasaEndeksiSayfasiHtml('en', 'https://baskihesap.tech').includes('href="/llms.txt"'));
kontrol('robots.txt tüm AI botlarında /en/exchange ve /en/market-index izinlerini içerir',
  (robots.match(/Allow: \/en\/exchange/g) || []).length >= 8
  && (robots.match(/Allow: \/en\/market-index/g) || []).length >= 8
  && (robots.match(/Allow: \/en\/color-matcher/g) || []).length >= 8
  && (robots.match(/Allow: \/renk-eslestirici/g) || []).length >= 8);
kontrol('llms.txt ve llms-full.txt Renk & Doku Eşleştirici metodoloji ve canlı havuz sayılarını içerir',
  llms.includes(`${'https://baskihesap.tech'}/en/color-matcher`)
  && llms.includes('CIEDE2000')
  && llmsFull.includes('## Filament Color & Finish Matcher Coverage')
  && llmsFull.includes('[TR · TRY]')
  && llmsFull.includes('[EU · EUR]'));
kontrol('/piyasa-endeksi ve /en/market-index Renk Eşleştirici CTA bağlantısını içerir',
  piyasaEndeksiSayfasiHtml('tr', 'https://baskihesap.tech').includes('href="/renk-eslestirici"')
  && piyasaEndeksiSayfasiHtml('en', 'https://baskihesap.tech').includes('href="/en/color-matcher"'));
kontrol('index.html /llms.txt bağlantısını, 86+ mağaza bilgisini ve 8 bölge areaServed şemasını taşır',
  idxHtml.includes('href="/llms.txt"')
  && idxHtml.includes('86+ mağaza')
  && idxHtml.includes('"RU", "IT", "CN"'));
kontrol('piyasa-endeksi TR/EN ve guvenSayfalar 8 bölgesel pazar ile güncel affiliate programlarını içerir',
  piyasaEndeksiSayfasiHtml('en', 'https://baskihesap.tech').includes('8 regional markets')
  && piyasaEndeksiSayfasiHtml('tr', 'https://baskihesap.tech').includes('8 bölgesel')
  && guvenSrc.includes('8 regional markets')
  && guvenSrc.includes('QIDI Tech'));

for (const [dil, bekH1] of [
  ['en', 'Live Filament &amp; 3D Printer Exchange'],
  ['fr', 'Bourse Filaments &amp; Imprimantes 3D'],
  ['ja', 'ライブ 3Dプリンター・フィラメント相場ボード'],
  ['ru', 'Биржа цен на 3D-принтеры и филамент'],
  ['it', 'Borsa Prezzi Stampanti 3D e Filamenti'],
  ['cn', '3D 打印机与耗材实时行情板'],
]) {
  const html = globalAnaSayfaHtml(dil, 'https://baskihesap.tech', { borsaOdak: true });
  kontrol(`/${dil} borsa sayfası .geo-ozet, Dataset, SpeakableSpecification ve FAQPage içerir`,
    html.includes(bekH1)
    && html.includes('class="geo-ozet"')
    && html.includes('"@type":"Dataset"')
    && html.includes('"@type":"SpeakableSpecification"')
    && html.includes('"@type":"FAQPage"')
    && html.includes('href="/llms.txt"'));
}

console.log('\n' + '─'.repeat(46));
console.log(`Sonuç: ${gecen}/${toplam} kontrol geçti`);
if (hatalar.length) {
  console.log(`Başarısız (${hatalar.length}):`);
  for (const h of hatalar) console.log(' - ' + h);
} else {
  console.log('✅ Tüm GEO sözleşme testleri geçti.');
}
closeDatabase();
process.exitCode = hatalar.length ? 1 : 0;
