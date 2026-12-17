/**
 * 🌍 Global (US / EU / FR / JP) Arama Motoru, Sıralama Algoritması & UX Test Paketi
 *
 * Doğrular:
 *  1) FR + EU birleşik EUR kataloğu (`taramaMarketSiteIds`) & para birimi izolasyonu
 *  2) Pazara duyarlı bölge/voltaj filtresi (`bolgeDisiEtiketMi`)
 *  3) Fransızca aksanlar, Avrupa virgüllü ondalıklar ve Japonca full-width/CJK sınırları
 *  4) Satır içi bütçe çıkarımı (`butceCikar`) ve çok dilli danışman ayrımı (`dogalDilTavsiyeMi`)
 *  5) Çok faktörlü global değer algoritması (sıfır > Pre-owned, 1kg $/kg > 500g / 50g sample)
 *  6) Gerçek SQLite kataloğu üzerinde US, EU, FR, JP geniş kategori + bütçeli aramalar
 *  7) Ağırlıklı akıllı katalog yedek motoru (`katalogAkilliArama`, `runGlobalFallbackComparison`)
 *  8) Yerelleştirilmiş global typeahead (sıfır Türkçe sızıntısı, bütçeli typeahead, < 10 ms)
 *  9) `/en`, `/fr`, `/ja` SSR HTML doğrulaması (US↔EU geçişi, bütçe çipleri, sıfır TR sızıntısı)
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { marketSiteIds, taramaMarketSiteIds } from '../src/sites/index.js';
import { extractColors } from '../src/util.js';
import { temizBaslik, kelimeEsAnlamlari, katalogUrunleriAra, katalogAkilliArama } from '../src/katalogSync.js';
import {
  butceCikar, dogalDilTavsiyeMi, yazimDuzelt,
  genelKategoriSorgusuMu, markaMalzemeGenisSorguMu, genisUrunAramasiMi,
  genelAdayUygunMu,
} from '../src/urunArama.js';
import {
  bolgeDisiEtiketMi, genelUrunOncelikSkoru,
  runBroadCategoryComparison, runGlobalFallbackComparison,
} from '../src/pipeline.js';
import { onerileriGetir, oneriOnbelleginiTemizle } from '../src/oneriler.js';
import { globalAnaSayfaHtml } from '../src/globalAracSayfalar.js';

let gecen = 0;
let kalan = 0;
async function test(ad, fn) {
  try {
    await fn();
    gecen++;
    console.log(`  ✓ ${ad}`);
  } catch (e) {
    kalan++;
    console.error(`  ✗ ${ad}\n    ${e.stack || e.message}`);
  }
}

console.log('🌍 Global Arama Motoru & Algoritma Testleri (US / EU / FR / JP)');

// 1) FR + EU birleşik havuz
await test('taramaMarketSiteIds: FR ve EU birleşik 38+ EUR mağazasını kapsar, marketSiteIds sözleşmesi korunur', () => {
  const frBirincil = marketSiteIds('fr');
  const frTarama = taramaMarketSiteIds('fr');
  const euTarama = taramaMarketSiteIds('eu');
  assert.ok(frTarama.size > frBirincil.size, `FR tarama (${frTarama.size}) > birincil (${frBirincil.size}) olmalı`);
  assert.ok(frTarama.has('elegoo_eu') || frTarama.has('redline_eu') || frTarama.has('azurefilm_eu'), 'FR havuzu EU EUR mağazalarını içermeli');
  assert.ok(euTarama.has('atome3d') || euTarama.has('arianeplast'), 'EU havuzu FR EUR mağazalarını içermeli');
  const frPetg = katalogUrunleriAra('PETG', { market: 'fr', limit: 200, perSiteLimit: 5, ttlMs: 0 });
  assert.ok(frPetg.length >= 20, `FR birleşik PETG sonucu yeterli olmalı (${frPetg.length})`);
  assert.ok(frPetg.every(r => !r.paraBirimi || r.paraBirimi === 'EUR'), 'FR sonuçları yalnızca EUR olmalı');
});

// 2) Pazara duyarlı bölge & voltaj filtresi
await test('bolgeDisiEtiketMi: pazara duyarlı bölge etiketleri ve voltaj koruması', () => {
  assert.equal(bolgeDisiEtiketMi('[EU Only] Elegoo Neptune 4', 'us'), true);
  assert.equal(bolgeDisiEtiketMi('[EU Only] Elegoo Neptune 4', 'eu'), false);
  assert.equal(bolgeDisiEtiketMi('[EU Only] Elegoo Neptune 4', 'fr'), false);
  assert.equal(bolgeDisiEtiketMi('[EU Only] Elegoo Neptune 4', 'jp'), true);

  assert.equal(bolgeDisiEtiketMi('[US Only] Creality K1C', 'us'), false);
  assert.equal(bolgeDisiEtiketMi('[US Only] Creality K1C', 'eu'), true);
  assert.equal(bolgeDisiEtiketMi('[US Only] Creality K1C', 'fr'), true);
  assert.equal(bolgeDisiEtiketMi('UltiMaker PVA Removal Station (US)', 'jp'), true);

  assert.equal(bolgeDisiEtiketMi('[Japan Only] Bambu Lab A1', 'jp'), false);
  assert.equal(bolgeDisiEtiketMi('[Japan Only] Bambu Lab A1', 'us'), true);

  // Voltaj kontrolleri
  assert.equal(bolgeDisiEtiketMi('Filament Dryer 220V', 'us'), true);
  assert.equal(bolgeDisiEtiketMi('Filament Dryer 220V', 'eu'), false);
  assert.equal(bolgeDisiEtiketMi('Filament Dryer 110V', 'fr'), true);
  assert.equal(bolgeDisiEtiketMi('Filament Dryer 100-240V', 'us'), false);
  assert.equal(bolgeDisiEtiketMi('Filament Dryer 100-240V', 'eu'), false);
  assert.equal(bolgeDisiEtiketMi('Filament Dryer 100-240V', 'jp'), false);
});

// 3) Çok dilli normalizasyon & eş anlamlılar (FR / JA)
await test('temizBaslik + yazimDuzelt + eş anlamlılar: FR aksan, virgüllü ondalık, JA full-width & CJK', () => {
  assert.equal(temizBaslik('Résine 3D Écran Tête 1,75 mm'), 'resine 3d ecran tete 1.75 mm');
  assert.equal(temizBaslik('ＰＬＡフィラメント １ｋｇ'), 'pla フィラメント 1kg');
  assert.equal(temizBaslik('高速PLA+'), '高速 pla plus');

  assert.equal(yazimDuzelt('polymakr petg'), 'Polymaker petg');
  assert.equal(yazimDuzelt('arianeplas pla'), 'Arianeplast pla');
  assert.equal(yazimDuzelt('エレグー PLA'), 'Elegoo PLA');
  assert.equal(yazimDuzelt('バンブー A1'), 'Bambu Lab A1');

  const resEs = kelimeEsAnlamlari('résine');
  assert.ok(resEs.includes('resin') && resEs.includes('レジン') && resEs.includes('résine'));
  const filEs = kelimeEsAnlamlari('フィラメント');
  assert.ok(filEs.includes('filament'));
});

// 4) Satır içi bütçe çıkarımı & çok dilli danışman ayrımı
await test('butceCikar + dogalDilTavsiyeMi: EN/FR/JA bütçeli aramalar ürün araması olarak kalır', () => {
  const bUs = butceCikar('PETG under $20');
  assert.equal(bUs.temizSorgu, 'PETG');
  assert.equal(bUs.maxFiyat, 20);
  assert.equal(bUs.paraBirimi, 'USD');
  assert.equal(dogalDilTavsiyeMi('PETG under $20'), false);
  assert.equal(genisUrunAramasiMi('PETG under $20'), true);

  const bFr = butceCikar('PLA sous 20€');
  assert.equal(bFr.temizSorgu, 'PLA');
  assert.equal(bFr.maxFiyat, 20);
  assert.equal(bFr.paraBirimi, 'EUR');
  assert.equal(dogalDilTavsiyeMi('PLA sous 20€'), false);
  assert.equal(genisUrunAramasiMi('PLA sous 20€'), true);

  const bJa1 = butceCikar('PLA フィラメント 2500円以下');
  assert.equal(bJa1.temizSorgu, 'PLA フィラメント');
  assert.equal(bJa1.maxFiyat, 2500);
  assert.equal(bJa1.paraBirimi, 'JPY');
  assert.equal(dogalDilTavsiyeMi('PLA フィラメント 2500円以下'), false);
  assert.equal(genisUrunAramasiMi('PLA フィラメント 2500円以下'), true);

  const bJa2 = butceCikar('3Dプリンター 5万円以下');
  assert.equal(bJa2.temizSorgu, '3Dプリンター');
  assert.equal(bJa2.maxFiyat, 50000);
  assert.equal(genisUrunAramasiMi('3Dプリンター 5万円以下'), true);

  const bPr = butceCikar('3D Printer under $400');
  assert.equal(bPr.temizSorgu, '3D Printer');
  assert.equal(bPr.maxFiyat, 400);
  assert.equal(genelKategoriSorgusuMu('3D Printer under $400'), true);

  // Mevcut TR/global sözleşmeler korunur
  assert.equal(genelKategoriSorgusuMu('eSun PETG'), false);
  assert.equal(markaMalzemeGenisSorguMu('Polymaker PETG under $25'), true);
  assert.equal(markaMalzemeGenisSorguMu('Arianeplast PLA Noir'), true);

  // Gerçek danışman soruları yakalanır
  assert.equal(dogalDilTavsiyeMi('Which 3D printer should I buy for beginners?'), true);
  assert.equal(dogalDilTavsiyeMi('Quelle imprimante 3D choisir pour débutant ?'), true);
  assert.equal(dogalDilTavsiyeMi('初心者向け3Dプリンターおすすめ'), true);

  // FR & JA aksesuar koruması
  assert.equal(genelAdayUygunMu('PLA', 'Elegoo - Saturn 4 - Lot de 2 Protection d\'Écran'), false);
  assert.equal(genelAdayUygunMu('PLA', 'Centauri シリーズ用｜シリコンノズルブラシ'), false);
  assert.equal(genelAdayUygunMu('PLA', 'Flashforge Filament Cutter for Creator 5 Series'), false);
});

// 5) Çok faktörlü global değer algoritması (birim test)
await test('genelUrunOncelikSkoru: sıfır > Pre-owned, 1kg ($/kg) > 500g > 50g sample', () => {
  const sample50g = { title: 'Atomic 50g Sample Coil PETG', sellingPrice: 3.69, currency: 'USD', inStock: true, pricing: { toplam: 3.69 } };
  const spool500g = { title: 'Proto PETG 500g Black', sellingPrice: 12.00, currency: 'USD', inStock: true, pricing: { toplam: 12.00 } };
  const spool1kg = { title: 'Elegoo Rapid PETG 1kg Black', sellingPrice: 14.99, currency: 'USD', inStock: true, pricing: { toplam: 14.99 } };
  const refill1kg = { title: 'Bambu PETG HF Refill 1kg', sellingPrice: 14.99, currency: 'USD', inStock: true, pricing: { toplam: 14.99 } };

  const sSample = genelUrunOncelikSkoru(sample50g, null, 'PETG', 'us');
  const s500 = genelUrunOncelikSkoru(spool500g, null, 'PETG', 'us');
  const s1kg = genelUrunOncelikSkoru(spool1kg, null, 'PETG', 'us');
  const sRefill = genelUrunOncelikSkoru(refill1kg, null, 'PETG', 'us');

  assert.ok(s1kg < s500, `1kg ($14.99/kg -> ${s1kg}) 500g ($24/kg -> ${s500}) önünde olmalı`);
  assert.ok(s1kg < sRefill, `Tam makara (${s1kg}) Refill (${sRefill}) önünde olmalı`);
  assert.ok(s500 < sSample, `Gerçek 500g makara (${s500}) 50g sample coil (${sSample}) önünde olmalı`);

  const preOwned = { title: '[Pre-owned] Elegoo Mars 5 3D Printer', sellingPrice: 116.99, currency: 'USD', inStock: true, pricing: { toplam: 116.99 } };
  const brandNew = { title: 'Elegoo Mars 5 3D Printer', sellingPrice: 199.99, currency: 'USD', inStock: true, pricing: { toplam: 199.99 } };
  assert.ok(
    genelUrunOncelikSkoru(brandNew, null, '3D Printer', 'us') < genelUrunOncelikSkoru(preOwned, null, '3D Printer', 'us'),
    'Sıfır yazıcı Pre-owned yazıcıdan önce gelmeli',
  );
});

// 6) Canlı SQLite verisiyle US, EU, FR, JP geniş & bütçeli aramalar
await test('US PETG geniş araması: 50g sample coil #1 olamaz, gerçek 1kg USD teklifleri döner', async () => {
  const s = await runBroadCategoryComparison('PETG', { market: 'us', canliAtla: true, katalogTtlMs: 0 });
  const bul = s.sonuclar.filter(r => r.status === 'found' && r.product);
  assert.ok(bul.length >= 8, `US PETG >= 8 mağaza beklenirdi (${bul.length})`);
  assert.equal(s.ozet.currency, 'USD');
  assert.ok(Number(s.ozet.enUcuzFiyat) >= 7.5, `US PETG #1 fiyatı sample coil olmamalı ($${s.ozet.enUcuzFiyat})`);
  console.log(`    ↳ US PETG: ${bul.length} mağaza · #1 ${s.ozet.enUcuzSite} $${s.ozet.enUcuzFiyat}`);
});

await test('US "PETG under $20": tüm sonuçlar <= $20 ve kaynak.butce === 20', async () => {
  const s = await runBroadCategoryComparison('PETG under $20', { market: 'us', canliAtla: true, katalogTtlMs: 0 });
  const bul = s.sonuclar.filter(r => r.status === 'found' && r.product);
  assert.ok(bul.length >= 2, `US PETG under $20 en az 2 mağaza beklenirdi (${bul.length})`);
  assert.equal(s.kaynak.butce, 20);
  for (const r of bul) {
    const f = Number(r.product.pricing?.toplam ?? r.product.sellingPrice);
    assert.ok(f <= 20.01, `${r.siteName} bütçeyi aştı: $${f}`);
  }
  console.log(`    ↳ US PETG under $20: ${bul.length} mağaza · #1 ${s.ozet.enUcuzSite} $${s.ozet.enUcuzFiyat}`);
});

await test('FR "PETG sous 20€" + "Résine": FR+EU birleşik EUR mağazaları döner', async () => {
  const s = await runBroadCategoryComparison('PETG sous 20€', { market: 'fr', canliAtla: true, katalogTtlMs: 0 });
  const bul = s.sonuclar.filter(r => r.status === 'found' && r.product);
  assert.ok(bul.length >= 3, `FR PETG sous 20€ >= 3 mağaza beklenirdi (${bul.length})`);
  assert.equal(s.ozet.currency, 'EUR');
  assert.equal(s.kaynak.butce, 20);
  for (const r of bul) {
    const f = Number(r.product.pricing?.toplam ?? r.product.sellingPrice);
    assert.ok(f <= 20.01, `${r.siteName} €20 bütçesini aştı: €${f}`);
  }
  const resFr = await runBroadCategoryComparison('Résine', { market: 'fr', canliAtla: true, katalogTtlMs: 0 });
  const resBul = resFr.sonuclar.filter(r => r.status === 'found' && r.product);
  assert.ok(resBul.length >= 3, `FR Résine >= 3 mağaza beklenirdi (${resBul.length})`);
  console.log(`    ↳ FR PETG ≤ 20€: ${bul.length} mağaza (#1 ${s.ozet.enUcuzSite} €${s.ozet.enUcuzFiyat}) | FR Résine: ${resBul.length} mağaza`);
});

await test('EU "PLA" & JP "PLA フィラメント": bölgesel para birimi ve stoklu sonuçlar', async () => {
  const eu = await runBroadCategoryComparison('PLA', { market: 'eu', canliAtla: true, katalogTtlMs: 0 });
  const euBul = eu.sonuclar.filter(r => r.status === 'found' && r.product);
  assert.ok(euBul.length >= 10, `EU PLA >= 10 mağaza beklenirdi (${euBul.length})`);
  assert.equal(eu.ozet.currency, 'EUR');

  const jp = await runBroadCategoryComparison('PLA フィラメント', { market: 'jp', canliAtla: true, katalogTtlMs: 0 });
  const jpBul = jp.sonuclar.filter(r => r.status === 'found' && r.product);
  assert.ok(jpBul.length >= 2, `JP PLA フィラメント >= 2 mağaza beklenirdi (${jpBul.length})`);
  assert.equal(jp.ozet.currency, 'JPY');
  console.log(`    ↳ EU PLA: ${euBul.length} mağaza (#1 €${eu.ozet.enUcuzFiyat}) | JP PLA フィラメント: ${jpBul.length} mağaza (#1 ¥${jp.ozet.enUcuzFiyat})`);
});

// 7) Akıllı ağırlıklı katalog yedek motoru (sıfır sonuç koruması)
await test('katalogAkilliArama + runGlobalFallbackComparison: US / FR / JP yedek eşleşme', async () => {
  const usFallback = await runGlobalFallbackComparison('Polymaker PolyLite PETG', { market: 'us', katalogTtlMs: 0 });
  assert.ok(usFallback.sonuclar.filter(r => r.status === 'found').length >= 1, 'US fallback sonuç döndürmeli');

  const frFallback = await runGlobalFallbackComparison('Elegoo Saturn 4 Ultra', { market: 'fr', katalogTtlMs: 0 });
  assert.ok(frFallback.sonuclar.filter(r => r.status === 'found').length >= 1, 'FR fallback sonuç döndürmeli');

  const jpHam = katalogAkilliArama('Polymaker Fiberon PETG', { market: 'jp', ttlMs: 0 });
  assert.ok(jpHam.length >= 1, 'JP akıllı katalog arama sonuç döndürmeli');
  console.log(`    ↳ Fallback: US=${usFallback.sonuclar.length} | FR=${frFallback.sonuclar.length} | JP=${jpHam.length}`);
});

// 8) Yerelleştirilmiş global typeahead — sıfır Türkçe sızıntısı + < 10 ms hız + bütçeli typeahead
await test('Global typeahead (US/EU/FR/JP): sıfır Türkçe sızıntısı, bütçeli filtre ve < 10 ms yanıt', () => {
  oneriOnbelleginiTemizle();
  const TR_YASAK = /\b(mağaza|Popüler|Canlı katalog|Son arama|Takipte|Taranmış)\b/i;

  for (const mkt of ['us', 'eu', 'fr', 'jp']) {
    const bos = onerileriGetir('', { market: mkt, limit: 8 });
    assert.ok(bos.length >= 5, `${mkt} boş odak önerileri dolu olmalı`);
    for (const o of bos) {
      assert.equal(TR_YASAK.test(o.etiket || ''), false, `${mkt} etiketinde TR sızıntısı: "${o.etiket}"`);
    }
  }

  // Bütçeli typeahead: "PETG under $20"
  const butceli = onerileriGetir('PETG under $20', { market: 'us', limit: 6 });
  assert.ok(butceli.length >= 1, 'US "PETG under $20" typeahead önerisi dönmeli');
  for (const o of butceli) {
    assert.ok(o.fiyat != null && o.fiyat <= 20, `Bütçeli typeahead $20 üstü döndü: ${o.metin} ($${o.fiyat})`);
    assert.equal(TR_YASAK.test(o.etiket || ''), false, `US bütçeli etiketinde TR sızıntısı: "${o.etiket}"`);
  }

  // Fransızca aksanlı & Japonca katakana typeahead
  const frRes = onerileriGetir('résine', { market: 'fr', limit: 6 });
  assert.ok(frRes.length >= 1, 'FR "résine" typeahead sonuç döndürmeli');
  assert.ok(frRes.every(o => !TR_YASAK.test(o.etiket || '')), 'FR etiketinde TR sızıntısı olmamalı');

  const jpFil = onerileriGetir('フィラメント', { market: 'jp', limit: 6 });
  assert.ok(jpFil.length >= 1, 'JP "フィラメント" typeahead sonuç döndürmeli');
  assert.ok(jpFil.every(o => !TR_YASAK.test(o.etiket || '')), 'JP etiketinde TR sızıntısı olmamalı');

  // Isınmış ortalama hız < 10 ms
  const sorgular = [
    ['petg', 'us'], ['polymaker pla', 'us'], ['PETG under $20', 'us'],
    ['pla', 'eu'], ['résine', 'fr'], ['arianeplast', 'fr'],
    ['フィラメント', 'jp'], ['elegoo', 'jp'],
  ];
  const t0 = performance.now();
  for (let i = 0; i < 40; i++) {
    const [q, m] = sorgular[i % sorgular.length];
    onerileriGetir(q, { market: m, limit: 8 });
  }
  const ortMs = (performance.now() - t0) / 40;
  assert.ok(ortMs < 10, `Global typeahead çok yavaş: ${ortMs.toFixed(2)} ms`);
  console.log(`    ↳ Global typeahead ısınmış ortalama: ${ortMs.toFixed(2)} ms (< 10 ms)`);
});

// 9) SSR HTML doğrulaması (/en, /fr, /ja)
await test('SSR HTML (/en, /fr, /ja): US↔EU seçici, bütçe çipleri, yerelleştirilmiş filtreler ve sıfır TR sızıntısı', () => {
  const enHtml = globalAnaSayfaHtml('en', 'https://baskihesap.tech');
  assert.ok(enHtml.includes('id="bolgePazarSecici"'), '/en US↔EU seçici bulunmalı');
  assert.ok(enHtml.includes('US · USD ($)') && enHtml.includes('EU · EUR (€)'), '/en US/EU butonları bulunmalı');
  assert.ok(enHtml.includes('data-ekle="under $15"') && enHtml.includes('data-ekle-eu="under €15"'), '/en bütçe çipleri US/EU çift verili olmalı');
  assert.ok(enHtml.includes('Quick Filters'), '/en Hızlı Filtre butonu İngilizce olmalı');
  assert.ok(!enHtml.includes('Porima xPLA'), '/en HTML içinde TR placeholder sızıntısı olmamalı');
  assert.ok(!enHtml.includes('₺/kg En Ucuz'), '/en filtre barında TR sızıntısı olmamalı');

  const frHtml = globalAnaSayfaHtml('fr', 'https://baskihesap.tech');
  assert.ok(frHtml.includes('data-ekle="sous 15€"'), '/fr bütçe çipleri bulunmalı');
  assert.ok(frHtml.includes('Filtres rapides'), '/fr Hızlı Filtre butonu Fransızca olmalı');
  assert.ok(frHtml.includes('€/kg Moins cher'), '/fr birim fiyat filtresi Fransızca olmalı');
  assert.ok(!frHtml.includes('Porima xPLA'), '/fr HTML içinde TR placeholder sızıntısı olmamalı');

  const jaHtml = globalAnaSayfaHtml('ja', 'https://baskihesap.tech');
  assert.ok(jaHtml.includes('data-ekle="2500円以下"'), '/ja bütçe çipleri bulunmalı');
  assert.ok(jaHtml.includes('クイック絞り込み'), '/ja Hızlı Filtre butonu Japonca olmalı');
  assert.ok(jaHtml.includes('¥/kg 最安'), '/ja birim fiyat filtresi Japonca olmalı');
  assert.ok(!jaHtml.includes('Porima xPLA'), '/ja HTML içinde TR placeholder sızıntısı olmamalı');
});

// 10) Rusça (/ru) Kiril renk/malzeme araması ve yerelleştirilmiş hata kutusu
await test('Rusça (/ru): Kiril renk/malzeme çözümlemesi, genel arama ve app.js yerelleştirmesi', () => {
  assert.deepEqual(extractColors('красный филамент'), ['kırmızı']);
  assert.deepEqual(extractColors('чёрный пластик'), ['siyah']);
  assert.deepEqual(extractColors('Filament Start PLA Krasnyy Na Plastike 1kg'), ['kırmızı']);
  assert.equal(genisUrunAramasiMi('красный филамент'), true);
  assert.equal(genisUrunAramasiMi('чёрный филамент'), true);
  assert.equal(genisUrunAramasiMi('PLA пластик 1кг'), true);
  assert.equal(genisUrunAramasiMi('Фотополимерная смола'), true);
  assert.equal(genelAdayUygunMu('красный филамент', 'PETG пластик для 3D-принтеров Bestfilament. Цвет красный 1 кг.'), true);
  assert.equal(genelAdayUygunMu('красный филамент', 'Филамент Start by KREMEN PLA Черный 1кг'), false);
  assert.ok(kelimeEsAnlamlari('филамент').includes('пластик'));

  const appJs = fs.readFileSync('public/app.js', 'utf8');
  assert.ok(appJs.includes('REHBER_ORNEK_HARITA') && appJs.includes('Совпадений по названию не найдено'), 'app.js /ru boş durum mesajı Rusça olmalı');
});

// 11) Çince (/cn) bütçe/malzeme/reçine/renk aramaları ve çoklu para birimi (CNY/USD/TWD) eşleştirme
await test('Çince (/cn): Basitleştirilmiş/Geleneksel Çince eşleştirme, aksesuar eleme ve canlı/katalog arama', async () => {
  assert.deepEqual(butceCikar('PETG 80元以内'), {
    temizSorgu: 'PETG',
    maxFiyat: 80,
    paraBirimi: 'CNY',
    hamEslesme: '80元以内',
  });
  assert.equal(genisUrunAramasiMi('PLA 耗材 1kg'), true);
  assert.equal(genisUrunAramasiMi('光敏树脂'), true);
  assert.equal(genisUrunAramasiMi('3D打印机'), true);
  assert.equal(genisUrunAramasiMi('黑色 耗材'), true);

  assert.equal(genelAdayUygunMu('光敏树脂', 'Phrozen 標準湖水藍樹脂'), true);
  assert.equal(genelAdayUygunMu('光敏树脂', '樹脂料槽高筒螺帽  (Sonic Mighty 4K)'), false);
  assert.equal(genelAdayUygunMu('光敏树脂', 'Phrozen 快拆膜樹脂槽組 Mighty Revo 16K MAX 適用'), false);
  assert.equal(genelAdayUygunMu('PLA 耗材 1kg', 'Flashforge PLA基礎'), true);
  assert.equal(genelAdayUygunMu('PLA 耗材 1kg', 'KINGROON PETG Basic 250g'), false);
  assert.equal(genelAdayUygunMu('3D打印机', 'Flashforge Adventurer 5M Pro 3D Printer'), true);

  assert.equal(bolgeDisiEtiketMi('SUNLU Basic Filament Collection for USA — Ship to USA', 'cn'), true);
  assert.equal(bolgeDisiEtiketMi('BIQU PLA HS Filament 1KG — China / Black', 'cn'), false);

  const cnTarama = taramaMarketSiteIds('cn');
  const cnBirincil = marketSiteIds('cn');
  assert.ok(!cnBirincil.has('kingroon_us'), 'marketSiteIds(cn) birincil pazar izolasyonunu korumalı');
  assert.ok(cnTarama.has('phrozen_cn') && cnTarama.has('sunlu_us'), 'taramaMarketSiteIds(cn) yerel + açık Çin üretici kataloglarını kapsamalı');

  for (const q of ['PLA 耗材 1kg', 'PETG 80元以内', '光敏树脂', '黑色 耗材', '3D打印机']) {
    const res = await runBroadCategoryComparison(q, { market: 'cn', canliAtla: true });
    const bulunan = (res.sonuclar || []).filter(s => s.status === 'found');
    assert.ok(bulunan.length >= 1, `/cn "${q}" için en az 1 katalog sonucu dönmeli`);
  }

  const appJs = fs.readFileSync('public/app.js', 'utf8');
  assert.ok(appJs.includes('未找到匹配商品'), 'app.js /cn boş durum mesajı Çince olmalı');
});

console.log(`\nSonuç: ${gecen} geçti, ${kalan} kaldı.`);
process.exit(kalan > 0 ? 1 : 0);
