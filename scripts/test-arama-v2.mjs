/**
 * 🔎 Ana Sayfa & Ürün Adıyla Arama v2 Test Paketi — 2026-12-10
 *
 * Doğrular:
 *  1) TR↔EN & yazım eş anlamlı katalog araması (siyah↔black, PLA+↔PLA Plus, reçine↔resin, 1kg↔1000g)
 *  2) Yazım hatası düzeltme ("bambulab p1s", "crealty k1 max", "porim pla")
 *  3) Marka + malzeme geniş karşılaştırma ("Porima PLA", "Porima xPLA", "eSun PLA+", "Polymaker PETG")
 *  4) Canlı fiyatlı, çok kelimeli, yedek parça filtreli typeahead + <10 ms hız
 *  5) Arayüz sözleşmeleri (temizle butonu, "/" kısayolu, hızlı filtre oluşturucu, sonuç içi arama, dogalDilTavsiyeMi)
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { kelimeEsAnlamlari, katalogUrunleriAra } from '../src/katalogSync.js';
import {
  yazimDuzelt,
  genelKategoriSorgusuMu,
  markaMalzemeGenisSorguMu,
  genisUrunAramasiMi,
  genelAdayUygunMu,
} from '../src/urunArama.js';
import { onerileriGetir, yazimOnerisiGetir, kategoriBul, puanla } from '../src/oneriler.js';
import { runBroadCategoryComparison } from '../src/pipeline.js';

let gecen = 0;
async function test(ad, fn) {
  try {
    await fn();
    gecen++;
    console.log(`✅ ${ad}`);
  } catch (e) {
    console.error(`❌ ${ad}:`, e?.stack || e);
    process.exitCode = 1;
  }
}

await test('kelimeEsAnlamlari TR↔EN ve gramaj eş anlamlarını döndürür', () => {
  assert.ok(kelimeEsAnlamlari('siyah').includes('black'));
  assert.ok(kelimeEsAnlamlari('black').includes('siyah'));
  assert.ok(kelimeEsAnlamlari('reçine').includes('resin'));
  assert.ok(kelimeEsAnlamlari('1kg').includes('1000g'));
  assert.ok(!kelimeEsAnlamlari('altın').includes('or'), '"or" yanlış alt-string eşleşmesi içermemeli');
});

await test('yazimDuzelt ve yazimOnerisiGetir yaygın 3D yazım hatalarını düzeltir', () => {
  assert.equal(yazimDuzelt('bambulab p1s'), 'Bambu Lab p1s');
  assert.equal(yazimDuzelt('crealty k1 max'), 'Creality k1 max');
  assert.equal(yazimDuzelt('porim pla'), 'Porima pla');
  assert.equal(yazimDuzelt('filamnet petgg'), 'filament PETG');
  assert.equal(yazimOnerisiGetir('bambulab a1'), 'Bambu Lab a1');
  assert.equal(yazimOnerisiGetir('Bambu Lab P1S'), null);
});

await test('markaMalzemeGenisSorguMu marka+malzeme ile yazıcı/aksesuarı ayırır', () => {
  for (const q of [
    'Porima PLA', 'Porima xPLA', 'Porima Eco PLA Siyah', 'eSun PLA+',
    'eSun PLA+ Siyah 1kg', 'eSun PETG', 'Polymaker PolyLite PETG',
    'Sunlu PETG', 'Microzey PLA Beyaz', 'Creality Hyper PLA',
    'Bambu Lab PLA Basic', 'Elegoo Standard Reçine',
  ]) {
    assert.equal(markaMalzemeGenisSorguMu(q), true, `Marka+malzeme geniş arama olmalı: "${q}"`);
    assert.equal(genisUrunAramasiMi(q), true, `genisUrunAramasiMi true olmalı: "${q}"`);
  }
  for (const q of [
    'Bambu Lab P1S', 'Bambu Lab A1 Combo', 'Creality K1 Max',
    'Elegoo Saturn 4 Ultra 16K', 'Sunlu Filament Kurutucu', 'eSun Nozzle 0.4mm',
    '20 bin TL altı 3D yazıcı öner', 'https://porima3d.com/products/pla',
  ]) {
    assert.equal(markaMalzemeGenisSorguMu(q), false, `Geniş marka+malzeme OLMAMALI: "${q}"`);
  }
  // Mevcut genelKategoriSorgusuMu sözleşmesi bozulmadı:
  assert.equal(genelKategoriSorgusuMu('eSun PETG'), false);
  assert.equal(genelKategoriSorgusuMu('PETG'), true);
});

await test('genelAdayUygunMu PLA+ ↔ PLA Plus, Reçine ↔ Resin ve xPLA ↔ Eco PLA ayrımını korur', () => {
  assert.equal(genelAdayUygunMu('eSun PLA+', 'eSUN PLA Plus Siyah 1kg'), true);
  assert.equal(genelAdayUygunMu('eSun PLA Plus', 'eSUN PLA+ Black 1kg'), true);
  assert.equal(genelAdayUygunMu('eSun PLA+', 'eSUN PLA Basic Siyah 1kg'), false);
  assert.equal(genelAdayUygunMu('Porima xPLA', 'Porima xPLA Filament Siyah 1kg'), true);
  assert.equal(genelAdayUygunMu('Porima xPLA', 'Porima Eco PLA Filament Siyah 1kg'), false);
  assert.equal(genelAdayUygunMu('Reçine', 'Elegoo Standard Resin 1kg Grey'), true);
});

await test('katalogUrunleriAra TR↔EN eş anlamlı katalog sorgusu döndürür', () => {
  const trSiyah = katalogUrunleriAra('Porima Siyah', { market: 'tr', ttlMs: 0, limit: 20 });
  const trBlack = katalogUrunleriAra('Porima Black', { market: 'tr', ttlMs: 0, limit: 20 });
  assert.ok(trSiyah.length >= 1, 'Porima Siyah katalog sonucu bekleniyordu');
  assert.ok(trBlack.length >= 1, 'Porima Black eş anlamlı sonucu bekleniyordu');
});

await test('runBroadCategoryComparison("Porima PLA", tr) ve ("Polymaker PETG", us) çoklu mağaza döndürür', async () => {
  const tr = await runBroadCategoryComparison('Porima PLA', {
    market: 'tr',
    canliAtla: true,
    katalogTtlMs: 0,
  });
  const trBulunan = (tr.sonuclar || []).filter(r => r.status === 'found' && r.product);
  assert.ok(trBulunan.length >= 2, `Porima PLA TR için >=2 mağaza bekleniyordu, gelen: ${trBulunan.length}`);
  assert.equal(tr.kaynak.currency, 'TRY');

  const us = await runBroadCategoryComparison('Polymaker PETG', {
    market: 'us',
    canliAtla: true,
    katalogTtlMs: 0,
  });
  const usBulunan = (us.sonuclar || []).filter(r => r.status === 'found' && r.product);
  assert.ok(usBulunan.length >= 2, `Polymaker PETG US için >=2 mağaza bekleniyordu, gelen: ${usBulunan.length}`);
  assert.equal(us.kaynak.currency, 'USD');
  console.log(`   ℹ️ Porima PLA (TR): ${trBulunan.length} mağaza (en ucuz ${tr.ozet.enUcuzSite}: ₺${tr.ozet.enUcuzFiyat}) | Polymaker PETG (US): ${usBulunan.length} mağaza`);
});

await test('typeahead v2 çok kelimeli sorgu, yazım hatası, yedek parça ayrımı ve gerçek fiyat tabanı', () => {
  // Çok kelimeli
  const porimaSiyah = onerileriGetir('porima siyah', { limit: 6 });
  assert.ok(porimaSiyah.length >= 2, `porima siyah için >=2 öneri bekleniyordu, gelen: ${porimaSiyah.length}`);
  assert.ok(porimaSiyah.some(x => x.fiyat > 250), 'Porima siyah önerisinde canlı katalog fiyatı bekleniyordu');

  // Yazım hatasında yazıcılar üstte, yedek parçalar geride
  const bambulabA1 = onerileriGetir('bambulab a1', { limit: 5 });
  assert.ok(bambulabA1.length >= 3);
  assert.equal(bambulabA1[0].kategori, 'yazici', `İlk öneri yazıcı olmalı: ${JSON.stringify(bambulabA1[0])}`);
  assert.ok(/Bambu Lab A1/i.test(bambulabA1[0].metin));

  // Yedek parça sorgusu → 🔧 parça kategorisi
  const a1Nozzle = onerileriGetir('a1 nozzle', { limit: 4 });
  assert.ok(a1Nozzle.length >= 1 && a1Nozzle[0].kategori === 'parca' && a1Nozzle[0].ikon === '🔧');
  assert.equal(kategoriBul('Bambu Lab A1 Silicone Sock'), 'parca');

  // Yazıcı fiyat tabanı: ₺49 gibi aksesuar fiyatı asla yazıcıya yapışmasın
  const bamb = onerileriGetir('bamb', { limit: 6 });
  assert.ok(/^Bambu Lab P1S/.test(bamb[0].metin), `İlk sırada P1S olmalı: ${bamb[0]?.metin}`);
  for (const x of bamb) {
    if (x.kategori === 'yazici' && x.fiyat != null) {
      assert.ok(x.fiyat >= 7500, `Yazıcıda gerçekçi olmayan düşük fiyat: ${x.metin} → ${x.fiyat}`);
    }
  }

  // Çok kelimeli puanlama
  assert.ok(puanla('Porima xPLA Filament Siyah 1kg', 'porima siyah') >= 70);
  assert.ok(puanla('eSUN PLA+ Black 1kg', 'esun siyah') >= 60);

  // Isınmış performans < 10 ms
  onerileriGetir('warm');
  const t0 = process.hrtime.bigint();
  for (let i = 0; i < 30; i++) onerileriGetir('porima pla');
  const ort = Number(process.hrtime.bigint() - t0) / 1e6 / 30;
  assert.ok(ort < 10, `Typeahead çok yavaş: ${ort.toFixed(2)} ms`);
  console.log(`   ℹ️ Isınmış çok kelimeli typeahead ortalama: ${ort.toFixed(2)} ms`);
});

await test('Arayüz sözleşmeleri (HTML/JS/CSS) ve dogalDilTavsiyeMi senkronu', () => {
  const html = fs.readFileSync(path.join(process.cwd(), 'public/index.html'), 'utf8');
  const app = fs.readFileSync(path.join(process.cwd(), 'public/app.js'), 'utf8');
  const css = fs.readFileSync(path.join(process.cwd(), 'public/style.css'), 'utf8');

  assert.ok(html.includes('id="aramaTemizleBtn"'));
  assert.ok(html.includes('id="aramaKisayol"'));
  assert.ok(html.includes('id="adAramaAracCubugu"'));
  assert.ok(html.includes('id="hizliFiltreToggle"'));
  assert.ok(html.includes('id="sonucIcindeAra"'));
  assert.ok(html.includes('id="heroSiteSayisi">86<'));
  assert.ok(!app.includes('iPhone 15'), 'Placeholder içindeki eski iPhone 15 örneği kaldırılmalı');
  assert.ok(/function dogalDilTavsiyeMi[\s\S]{0,900}urunIsareti/.test(app), 'Frontend dogalDilTavsiyeMi ürün işareti korumasına sahip olmalı');
  assert.ok(app.includes('sonAramaKaydet') && app.includes('bosOnerileriGoster') && app.includes('sonucAramaMetni'));
  assert.ok(css.includes('.hibrit-form button.hibrit-temizle') && css.includes('.ad-arama-araclar') && css.includes('.filtre-ara-input'));
});

if (!process.exitCode) {
  console.log(`\n🎉 Arama v2 testlerinin tamamı geçti (${gecen}/${gecen}).`);
}
