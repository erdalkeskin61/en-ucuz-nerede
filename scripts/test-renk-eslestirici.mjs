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
import { shopifyUrunleriCoz } from '../src/katalogSync.js';
import { cssKucult, jsKucultGuvenli } from '../src/statikOpt.js';

let gecen = 0;
function test(ad, fn) {
  fn();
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

test('7 dilde SSR sayfası, hreflang, Schema.org, AMS paleti ve istemci varlıkları geçerli üretilir', () => {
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

console.log(`\nRenk & Doku Eşleştirici testi: ${gecen}/${gecen} kontrol geçti ✅\n`);
