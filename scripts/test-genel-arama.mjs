import assert from 'node:assert/strict';
import { katalogUrunleriAra } from '../src/katalogSync.js';
import { genelKategoriSorgusuMu, genelAdayUygunMu } from '../src/urunArama.js';
import { runBroadCategoryComparison } from '../src/pipeline.js';

let gecen = 0;
function test(ad, fn) {
  return Promise.resolve()
    .then(fn)
    .then(() => {
      gecen++;
      console.log(`✅ ${ad}`);
    })
    .catch((e) => {
      console.error(`❌ ${ad}:`, e?.stack || e);
      process.exitCode = 1;
    });
}

await test('katalogUrunleriAra market=us HTTP/SQL LIMIT 400 açlığı olmadan USD sonuç döndürür', () => {
  const sonuclar = katalogUrunleriAra('Petg', { market: 'us', ttlMs: 0, limit: 40 });
  assert.ok(sonuclar.length >= 10, `US market için en az 10 PETG katalog kaydı bekleniyordu, gelen: ${sonuclar.length}`);
  for (const r of sonuclar) {
    assert.equal(r.paraBirimi, 'USD', `Beklenmeyen para birimi (${r.siteId}): ${r.paraBirimi}`);
  }
});

await test('katalogUrunleriAra market=tr ve market=eu ayrı pazarları döndürür', () => {
  const tr = katalogUrunleriAra('Petg', { market: 'tr', ttlMs: 0, limit: 20 });
  const eu = katalogUrunleriAra('Petg', { market: 'eu', ttlMs: 0, limit: 20 });
  assert.ok(tr.length >= 5, `TR PETG bekleniyordu, gelen: ${tr.length}`);
  assert.ok(eu.length >= 5, `EU PETG bekleniyordu, gelen: ${eu.length}`);
  for (const r of tr) assert.equal(r.paraBirimi, 'TRY');
  for (const r of eu) assert.equal(r.paraBirimi, 'EUR');
});

await test('genelKategoriSorgusuMu genel malzeme ve marka/model sorgularını doğru ayırır', () => {
  for (const q of ['Petg', 'PETG', 'pla', 'PLA+', 'TPU', 'ABS', 'ASA', 'Resin', 'Filament', 'Black PETG', 'PETG 1kg', 'High Speed PETG', 'PETG-CF', '3d printer']) {
    assert.equal(genelKategoriSorgusuMu(q), true, `Genel kategori olmalı: "${q}"`);
  }
  for (const q of [
    'eSun PETG',
    'Polymaker PolyLite PETG',
    'Overture PETG Black',
    'Bambu Lab A1',
    'Creality K1C',
    'ELEGOO Mars 5',
    'Prusament PETG',
    'hangi petg filament almalıyım',
    'https://shop.elegoo.com/products/petg',
    '',
    'p',
  ]) {
    assert.equal(genelKategoriSorgusuMu(q), false, `Tekil/markalı veya danışman kalmalı: "${q}"`);
  }
});

await test('genelAdayUygunMu aksesuar, kurutucu ve yanlış renk/alt-string eşleşmelerini eler', () => {
  assert.equal(genelAdayUygunMu('Petg', 'ELEGOO Rapid PETG Filament 1.75mm 1kg'), true);
  assert.equal(genelAdayUygunMu('PLA', 'Bambu Textured PEI Build Plate'), false);
  assert.equal(genelAdayUygunMu('Petg', 'SUNLU Filament Dryer Box S2 for PLA PETG ABS'), false);
  assert.equal(genelAdayUygunMu('Petg', 'E3D Hardened Nozzle 0.4mm'), false);
  assert.equal(genelAdayUygunMu('Black PETG', 'White PETG Filament 1kg'), false);
  assert.equal(genelAdayUygunMu('Black PETG', 'Matte Black PETG Filament 1kg'), true);
});

await test('runBroadCategoryComparison("Petg", market="us") 10+ ABD mağazasından sonuç döndürür', async () => {
  const ilerleme = [];
  const sonuc = await runBroadCategoryComparison('Petg', {
    market: 'us',
    canliAtla: true,
    katalogTtlMs: 0,
    onProgress: (site, info) => {
      if (info?.status === 'found') ilerleme.push(site);
    },
  });

  assert.equal(sonuc.kaynak.urun, 'PETG');
  assert.equal(sonuc.kaynak.genelKategori, true);
  assert.equal(sonuc.kaynak.market, 'us');
  assert.equal(sonuc.kaynak.currency, 'USD');

  const bulunanlar = (sonuc.sonuclar || []).filter(r => r.status === 'found' && r.product);
  assert.ok(bulunanlar.length >= 10, `US PETG aramasında >= 10 mağaza bekleniyordu, gelen: ${bulunanlar.length}`);
  assert.ok(sonuc.ozet.enUcuzSite && Number(sonuc.ozet.enUcuzFiyat) > 0, 'En ucuz teklif özeti dolu olmalı');
  assert.ok(ilerleme.length >= 10, 'onProgress canlı yayınları tetiklenmeli');
  for (const r of bulunanlar) {
    assert.equal(r.matchBasis, 'kategori');
    assert.equal(r.product.currency, 'USD');
  }
  console.log(`   ℹ️ US PETG mağaza sayısı: ${bulunanlar.length}, en ucuz: ${sonuc.ozet.enUcuzSite} ($${sonuc.ozet.enUcuzFiyat})`);
});

if (!process.exitCode) {
  console.log(`\nTüm ${gecen} test başarıyla geçti.`);
}
