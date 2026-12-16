/**
 * Filament Renk & Doku Eşleştirici — Birim, SSR & Sözleşme Testleri
 * Çalıştır: node scripts/test-renk-eslestirici.mjs
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {
  hexNormalize,
  hexToLab,
  deltaE2000,
  renkUyumPuani,
  enYakinFilamentTonu,
  gercekFilamentMi,
  malzemeAlgila,
  dokuAlgila,
  filamentRengiAlgila,
  filamentRenkEslestir,
  HAZIR_ATOLYE_PALETI,
} from '../src/renkEslestirici.js';
import {
  RENK_ESLESTIRICI_YOLLARI,
  renkEslestiriciSayfasiHtml,
  renkEslestiriciSitemapKayitlari,
} from '../src/renkSayfa.js';
import { shopifyUrunleriCoz, katalogUrunleriAra, katalogSatirlariYaz } from '../src/katalogSync.js';
import { ikasTumVaryantlariCoz } from '../src/sites/plt-ikas.js';
import { genelAdayUygunMu } from '../src/urunArama.js';
import { dbBaglantisi, gorselRenkKaydet } from '../src/store.js';
import { cssKucult, jsKucultGuvenli } from '../src/statikOpt.js';
import {
  gorselDosyaAdindanTonBul,
  hexEnYakinFilamentTonu,
  gorselTampondanMakaraRengi,
} from '../src/gorselRenkAnaliz.js';
import sharp from 'sharp';

let gecen = 0;
async function test(ad, fn) {
  await fn();
  gecen++;
  console.log(`  ✓ ${ad}`);
}

test('CIE Lab ve CIEDE2000 (ΔE00) algısal renk matematiği tutarlı çalışır', () => {
  assert.equal(hexNormalize('556246'), '#556246');
  assert.equal(hexNormalize('#abc'), '#AABBCC');
  assert.equal(hexNormalize('gecersiz'), null);

  const haki = hexToLab('#556246');
  const adacayi = hexToLab('#8FA68E');
  const kirmizi = hexToLab('#C8232C');
  assert.equal(deltaE2000(haki, haki), 0);
  assert.equal(renkUyumPuani(0), 100);
  assert.ok(Math.abs(deltaE2000(haki, adacayi) - deltaE2000(adacayi, haki)) < 1e-9, 'ΔE00 simetrik olmalı');
  assert.ok(deltaE2000(haki, adacayi) < deltaE2000(haki, kirmizi), 'Haki yeşil adaçayına kırmızıdan çok daha yakın olmalı');

  const yakin = enYakinFilamentTonu('#D4AF37', 'tr');
  assert.equal(yakin.kod, 'ipek-altin');
  assert.ok(HAZIR_ATOLYE_PALETI.length >= 16);
});

test('Gerçek filament süzgeci yazıcı, yedek parça, reçine ve 50g numuneleri eler', () => {
  assert.equal(gercekFilamentMi('Porima PLA+ Filament Mat Haki 1.75mm 1kg', 'https://porima3d.com/p/1', 620, 'TRY'), true);
  assert.equal(gercekFilamentMi('Bambu Lab P1S Combo 3D Yazıcı', 'https://store.com/p1s', 35000, 'TRY'), false);
  assert.equal(gercekFilamentMi('Creality Extruder Arka Plaka - CR-10S Pro', 'https://store.com/plaka', 900, 'TRY'), false);
  assert.equal(gercekFilamentMi('Anycubic Plant-Based UV Resin Grey 1kg', 'https://store.com/resin', 850, 'TRY'), false);
  assert.equal(gercekFilamentMi('50g Sample Coil PLA - Army Green 1.75mm', 'https://atomic.com/s', 3.99, 'USD'), false);
});

test('Çok dilli (TR / EN / FR / DE / JA) renk, malzeme ve doku çıkarımı doğru çalışır', () => {
  assert.equal(malzemeAlgila('Filamix Hyper PETG Kahve Filament 1kg'), 'petg');
  assert.equal(malzemeAlgila('Polymaker PolyLite ASA Black'), 'asa');
  assert.equal(malzemeAlgila('eSUN PLA+ Silk Gold 1.75mm'), 'pla');
  assert.equal(malzemeAlgila('Filamix Kirmizi TPU 95A Filament'), 'tpu');

  assert.equal(dokuAlgila('eSUN ePLA-Silk Gold Filament'), 'silk');
  assert.equal(dokuAlgila('Panchroma Matte PLA Olive'), 'matte');
  assert.equal(dokuAlgila('Formfutura Easy Wood PLA Birch | Birke'), 'marble_wood');
  assert.equal(dokuAlgila('AzureFilm PETG Hyper Speed Transparent'), 'translucent');
  assert.equal(dokuAlgila('Bambu Lab PETG-CF Carbon Fiber'), 'cf_glow');
  assert.equal(dokuAlgila('Porima PLA Basic Siyah 1kg'), 'standart');

  assert.equal(filamentRengiAlgila('Beta PLA-Silk Filament Gold')?.kod, 'ipek-altin');
  assert.equal(filamentRengiAlgila('VOXELPLA PLA+ Army Green 1.75mm')?.kod, 'haki');
  assert.equal(filamentRengiAlgila('Porima PLA Ten Rengi Filament 1kg')?.kod, 'ten');
  assert.equal(filamentRengiAlgila('DAS FILAMENT PLA Anthrazit V2 1 kg')?.kod, 'antrasit');
  assert.equal(filamentRengiAlgila('PETG Filament 1,75 mm Grasgrün 1 kg')?.kod, 'fistik-yesili');
  assert.equal(filamentRengiAlgila('eSun PLA-Rock Schiste Bleu (Blueschist)')?.kod, 'buz-mavisi');
  assert.equal(filamentRengiAlgila('Bambu Lab PLA ベーシック — マットチャコール / スプール付き')?.kod, 'antrasit');
  assert.equal(filamentRengiAlgila('QIDI PLA Matte Basic — サクラピンク / 1kg')?.kod, 'pastel-pembe');
  assert.equal(filamentRengiAlgila('ELEGOO PLA+ — Olive Green / 1kg')?.kod, 'haki');
  assert.equal(filamentRengiAlgila('PLA', 'https://us.elegoo.com/products/pla-filament-1-75mm-colored-1kg'), null, 'Genel çok renkli sayfaya uydurma renk atanmamalı');
});

test('Shopify çoklu renk varyantı genişletmesi her ülke mağazasındaki renkleri ayrıştırır', () => {
  const coklu = shopifyUrunleriCoz({
    products: [{
      handle: 'bambu-pla-basic',
      title: 'Bambu Lab PLA ベーシック',
      vendor: 'Bambu Lab',
      images: [{ src: 'https://ornek.test/ana.jpg' }],
      variants: [
        { id: 101, title: 'ブラック / 1kg', option1: 'ブラック', price: '2800', available: true },
        { id: 102, title: 'サクラピンク / 1kg', option1: 'サクラピンク', price: '2950', available: true },
        { id: 103, title: 'レッド / 1kg', option1: 'レッド', price: '2800', available: false },
      ],
    }],
  }, { siteId: 'skhonpo_jp', base: 'https://skhonpo.com', paraBirimi: 'JPY', simdi: 1700000000000 });

  assert.equal(coklu[0].urunUrl, 'https://skhonpo.com/products/bambu-pla-basic');
  assert.ok(coklu.some((r) => r.urunUrl.endsWith('?variant=101') && r.fiyat === 2800), 'Stoklu Siyah varyantı eklenmeli');
  assert.ok(coklu.some((r) => r.urunUrl.endsWith('?variant=102') && r.fiyat === 2950), 'Stoklu Sakura Pembe varyantı eklenmeli');
  assert.ok(!coklu.some((r) => r.urunUrl.endsWith('?variant=103')), 'Stoksuz varyant eklenmemeli');
});

test('Canlı mağaza havuzunda kargo dahil sıralama ve ton kademesi çalışır', () => {
  const tr = filamentRenkEslestir({ hex: '#556246', malzeme: 'tumu', doku: 'tumu', siralama: 'fiyat', market: 'tr', dil: 'tr' });
  assert.equal(tr.ok, true);
  assert.equal(tr.paraBirimi, 'TRY');
  for (let i = 1; i < tr.sonuclar.length; i++) {
    const onceki = tr.sonuclar[i - 1];
    const simdiki = tr.sonuclar[i];
    if (onceki.dokuTam === simdiki.dokuTam && onceki.miniMakara === simdiki.miniMakara && onceki.tonKademesi === simdiki.tonKademesi) {
      assert.ok(onceki.kiyasFiyat <= simdiki.kiyasFiyat, `Kargo dahil fiyat sırası bozuk: ${onceki.kiyasFiyat} > ${simdiki.kiyasFiyat}`);
    }
  }

  const tonSirali = filamentRenkEslestir({ hex: '#D4AF37', malzeme: 'pla', doku: 'tumu', siralama: 'ton', market: 'us', dil: 'en' });
  assert.equal(tonSirali.ok, true);
  for (let i = 1; i < tonSirali.sonuclar.length; i++) {
    const onceki = tonSirali.sonuclar[i - 1];
    const simdiki = tonSirali.sonuclar[i];
    if (onceki.dokuTam === simdiki.dokuTam && onceki.miniMakara === simdiki.miniMakara) {
      assert.ok(onceki.deltaE <= simdiki.deltaE, `Ton sırası bozuk: ${onceki.deltaE} > ${simdiki.deltaE}`);
    }
  }
});

await test('7 dilde SSR sayfası, hreflang, Schema.org, AMS paleti ve istemci varlıkları geçerli üretilir', () => {
  const sm = renkEslestiriciSitemapKayitlari();
  assert.equal(sm.length, 7);
  for (const dil of ['tr', 'en', 'fr', 'ja', 'ru', 'it', 'cn']) {
    const html = renkEslestiriciSayfasiHtml(dil, 'https://baskihesap.tech', { hex: 'D4AF37', doku: 'silk' });
    assert.ok(html.includes(RENK_ESLESTIRICI_YOLLARI[dil]), `${dil}: canonical yol eksik`);
    assert.ok(html.includes('hreflang="x-default" href="https://baskihesap.tech/en/color-matcher"'), `${dil}: x-default hreflang eksik`);
    assert.ok(html.includes('"@type":"WebApplication"'), `${dil}: WebApplication JSON-LD eksik`);
    assert.ok(html.includes('"@type":"FAQPage"'), `${dil}: FAQPage JSON-LD eksik`);
    assert.ok(html.includes('class="geo-ozet rk-geo-ozet"'), `${dil}: Answer-First .geo-ozet eksik`);
    assert.ok(html.includes('id="rkAmsSlotlar"'), `${dil}: 4'lü AMS palet alanı eksik`);
    assert.ok(html.includes('id="rkFotoTuval"'), `${dil}: fotoğraf damlalık tuvali eksik`);
    assert.ok(html.includes('value="#D4AF37"'), `${dil}: URL query hex parametresi SSR'a yansımadı`);
  }

  const enEuHtml = renkEslestiriciSayfasiHtml('en', 'https://baskihesap.tech', { market: 'eu' });
  assert.ok(enEuHtml.includes('id="rkBolgeSecici"'), 'EN sayfada US/EU bölge seçicisi olmalı');
  assert.ok(enEuHtml.includes('"market":"eu","paraBirimi":"EUR"'), 'EN ?market=eu EU (EUR) pazarını yüklemeli');

  const jsHam = fs.readFileSync('public/renk-eslestirici.js', 'utf8');
  const cssHam = fs.readFileSync('public/renk-eslestirici.css', 'utf8');
  const jsMin = jsKucultGuvenli(jsHam);
  const cssMin = cssKucult(cssHam);
  new vm.Script(jsMin);
  assert.ok(jsMin.length > 1000 && jsMin.length < jsHam.length);
  assert.ok(cssMin.length > 1000 && cssMin.length < cssHam.length);
});

await test('Görsel dosya adı, HEX swatch ve CIE Lab makara piksel analizi renksiz ilanları doğru çözer', async () => {
  // 1) Dosya adı çıkarımı + UUID/placeholder koruması
  assert.equal(gorselDosyaAdindanTonBul('https://cdn.myikas.com/images/fa378fd0-5531-49f0-aef2-8520a4cd81d2/67761393/1080/gri.webp')?.tonKod, 'gri');
  assert.equal(gorselDosyaAdindanTonBul('https://cdn.shopify.com/files/eco_xpla_kirmizi_jpg.jpg')?.tonKod, 'kirmizi');
  assert.equal(gorselDosyaAdindanTonBul('https://cdn.myikas.com/images/12345/image_1080.webp'), null);
  assert.equal(filamentRengiAlgila('Creality CR-PLA Matte Filament 1.75 mm 1 kg', 'https://fixx3d.com/creality-cr-pla-matte', 'https://cdn.myikas.com/1080/gri.webp')?.kod, 'gri');
  assert.equal(filamentRengiAlgila('Porima Eco PLA Army Filament')?.kod, 'haki');
  assert.equal(gercekFilamentMi('Spool Holder - Anycubic Kobra S1 Series', '', 450, 'TRY'), false);

  // 2) HEX swatch -> gri (asla mermer veya şeffaf değil)
  const griHex = hexEnYakinFilamentTonu('#91a2ac');
  assert.equal(griHex?.tonKod, 'gri');
  assert.equal(griHex?.renkAilesi, 'gri');

  // 3) Sentetik makara görselleri: beyaz arka plan + karton yanak + gri filament → gri
  const svgGriMakara = `<svg width="128" height="128" xmlns="http://www.w3.org/2000/svg">
    <rect width="128" height="128" fill="#FFFFFF"/>
    <circle cx="52" cy="64" r="44" fill="#8E9298"/>
    <circle cx="72" cy="64" r="36" fill="#C9A26B"/>
    <circle cx="72" cy="64" r="14" fill="#FFFFFF"/>
  </svg>`;
  const bufGri = await sharp(Buffer.from(svgGriMakara)).png().toBuffer();
  const resGri = await gorselTampondanMakaraRengi(bufGri, { baslik: 'ELEGOO PLA+ Filament' });
  assert.equal(resGri?.renkAilesi, 'gri', `Gri makara yanlış sınıflandı: ${JSON.stringify(resGri)}`);

  // 4) Sentetik Bambu Lab makarası: beyaz arka plan + açık gri plastik yanak + turuncu filament → turuncu
  const svgTuruncuMakara = `<svg width="128" height="128" xmlns="http://www.w3.org/2000/svg">
    <rect width="128" height="128" fill="#FFFFFF"/>
    <circle cx="50" cy="64" r="44" fill="#EC6A20"/>
    <circle cx="72" cy="64" r="36" fill="#CAC8C6"/>
    <circle cx="72" cy="64" r="14" fill="#FFFFFF"/>
  </svg>`;
  const bufTuruncu = await sharp(Buffer.from(svgTuruncuMakara)).png().toBuffer();
  const resTuruncu = await gorselTampondanMakaraRengi(bufTuruncu, { baslik: 'PLA Matte Filament 1kg' });
  assert.equal(resTuruncu?.renkAilesi, 'turuncu', `Turuncu makara yanlış sınıflandı: ${JSON.stringify(resTuruncu)}`);

  // 5) Çok renkli / rainbow ilanlara tek renk uydurulmaz
  assert.equal(await gorselTampondanMakaraRengi(bufTuruncu, { baslik: 'Sunlu Rainbow PLA Filament' }), null);
});

await test('İkas çoklu renk varyantı (?vid=) ve renksiz başlık görsel renk araması çalışır', async () => {
  // 1) İkas __NEXT_DATA__ tüm renk varyantlarını ?vid= olarak açar
  const sahteIkasHtml = `
    <script type="application/ld+json">${JSON.stringify({
      '@type': 'Product',
      name: 'Creality Ender PLA+ Filament 1.75 mm 1 kg',
      productId: 'vid-beyaz',
      image: ['https://cdn.myikas.com/images/fa378fd0-5531-49f0-aef2-8520a4cd81d2/aaa/1080/ender-beyaz.webp'],
      offers: { '@type': 'Offer', price: 563.91, priceCurrency: 'TRY' },
    })}</script>
    <script id="__NEXT_DATA__" type="application/json">${JSON.stringify({
      props: {
        pageProps: {
          product: {
            name: 'Creality Ender PLA+ Filament 1.75 mm 1 kg',
            brand: { name: 'CREALITY' },
            productVariantTypes: [{
              variantType: {
                values: [
                  { id: 'dv-b', name: 'Beyaz', colorCode: '#FFFFFF' },
                  { id: 'dv-g', name: 'Gri', colorCode: '#8E9298' },
                ],
              },
            }],
            variants: [
              {
                id: 'vid-beyaz', deleted: false, isActive: true,
                variantValues: [{ variantValueId: 'dv-b' }],
                prices: [{ sellPrice: 563.91, currencyCode: 'TRY' }],
                stocks: [{ stockCount: 5 }],
                images: [{ imageId: 'img-b', isMain: true, fileName: 'ender-beyaz' }],
              },
              {
                id: 'vid-gri', deleted: false, isActive: true,
                variantValues: [{ variantValueId: 'dv-g' }],
                prices: [{ sellPrice: 563.91, currencyCode: 'TRY' }],
                stocks: [{ stockCount: 3 }],
                images: [{ imageId: 'img-g', isMain: true, fileName: 'ender-gri' }],
              },
            ],
          },
        },
      },
    })}</script>
  `;
  const cozum = ikasTumVaryantlariCoz(sahteIkasHtml, 'https://www.fixx3d.com/creality-ender-pla');
  assert.equal(cozum?.variants?.length, 2);
  assert.equal(cozum.variants[0].url, 'https://www.fixx3d.com/creality-ender-pla?vid=vid-beyaz');
  assert.equal(cozum.variants[0].renk, 'beyaz');
  assert.equal(cozum.variants[1].renk, 'gri');
  assert.ok(cozum.variants[1].gorselUrl.includes('ender-gri.webp'));

  // 2) genelAdayUygunMu renk yazmayan başlığı geçirir, zıt rengi eler
  assert.equal(genelAdayUygunMu('beyaz pla', 'Creality Ender PLA+ Filament 1.75 mm 1 kg'), true);
  assert.equal(genelAdayUygunMu('beyaz pla', 'Creality Ender PLA+ Filament Siyah 1 kg'), false);

  // 3) katalogUrunleriAra renksiz başlıklı kaydı gorsel_renk_onbellek üzerinden bulur
  const testSite = '__test_renksiz_renk__';
  const testImg = 'https://example.com/test-spool-renksiz-9999.jpg';
  const testUrl = 'https://example.com/urun/test-pla-9999';
  const db = dbBaglantisi();
  try {
    katalogSatirlariYaz([{
      siteId: testSite,
      urunUrl: testUrl,
      baslik: 'Porima Eco Smart PLA Filament 1 kg',
      temizBaslik: 'porima eco smart pla filament 1 kg',
      marka: 'Porima',
      fiyat: 599,
      stokta: 1,
      gorselUrl: testImg,
      paraBirimi: 'TRY',
      kaynakTur: 'shopify',
      guncellemeTs: Date.now(),
    }]);
    gorselRenkKaydet({
      gorselUrl: testImg,
      tonKod: 'beyaz',
      renkAilesi: 'beyaz',
      tonHex: '#F4F4F0',
      guven: 0.92,
      kaynak: 'piksel',
    });
    const bulunanlar = katalogUrunleriAra('beyaz pla', { siteId: testSite, ttlMs: 86400000, kelimeSiniri: true });
    assert.equal(bulunanlar.length, 1, 'Görsel renk önbellekli renksiz başlık beyaz pla aramasında bulunmalı');
    assert.equal(bulunanlar[0].gorselRenk, 'beyaz');
  } finally {
    db.prepare('DELETE FROM katalog_urunleri WHERE siteId = ?').run(testSite);
    db.prepare('DELETE FROM gorsel_renk_onbellek WHERE gorselUrl = ?').run(testImg);
  }
});

console.log(`\nRenk & Doku Eşleştirici testi: ${gecen}/${gecen} kontrol geçti ✅\n`);
