/**
 * 🎉 Kampanyalar Sayfası & 4 Saatlik Rotasyon Testi
 * Çalıştır: node scripts/test-kampanyalar.mjs
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { KAMPANYALAR, KAMPANYA_ROTASYON_MS, aktifKampanyaSloti, anaSayfaKampanyaBannerHtml, kampanyaApiVerisi } from '../src/kampanyalar.js';
import { kampanyalarSayfasiHtml, kampanyalarSitemapKayitlari, KAMPANYA_YOLLARI } from '../src/kampanyalarSayfa.js';

let gecen = 0;
function test(ad, fn) {
  fn();
  gecen++;
  console.log(`  ✓ ${ad}`);
}

test('8 kampanya ve yerel görsel dosyalarının tamamı mevcut', () => {
  assert.equal(KAMPANYALAR.length, 8);
  const beklenenUrller = [
    'https://longertechnologyhongkonglimited.pxf.io/c/8295867/4200208/52934',
    'https://crealityofficialstore.sjv.io/c/8295867/4180653/25652',
    'https://elegoo.sjv.io/c/8295867/4180642/19663',
    'https://elegoo.sjv.io/c/8295867/4180514/19663',
    'https://elegoo.sjv.io/c/8295867/4178114/19663',
    'https://elegoo.sjv.io/c/8295867/4178096/19663',
    'https://elegoo.sjv.io/c/8295867/4178079/19663',
    'https://crealityofficialstore.sjv.io/c/8295867/4180641/25652',
  ];
  for (const url of beklenenUrller) {
    assert.ok(KAMPANYALAR.some(k => k.url === url), `URL eksik: ${url}`);
  }
  for (const k of KAMPANYALAR) {
    const p = path.join(process.cwd(), 'public', k.gorsel.replace(/^\//, ''));
    assert.ok(fs.existsSync(p), `Görsel dosyası yok: ${p}`);
  }
});

test('4 saatte bir tüm kampanyalar sırayla döner', () => {
  const gorulen = new Set();
  const baz = 1700000000000 - (1700000000000 % KAMPANYA_ROTASYON_MS);
  for (let i = 0; i < KAMPANYALAR.length; i++) {
    const s = aktifKampanyaSloti(baz + i * KAMPANYA_ROTASYON_MS);
    gorulen.add(s.kampanya.id);
  }
  assert.equal(gorulen.size, KAMPANYALAR.length, '4 saatlik rotasyon tüm 8 kampanyayı gezmiyor');
  const ayni = aktifKampanyaSloti(baz + 120000);
  assert.equal(ayni.index, aktifKampanyaSloti(baz).index, 'Aynı 4 saatlik pencerede indeks sabit kalmalı');
});

test('Ana sayfa banner HTML yalnızca temiz orijinal görseli gösterir, rotasyon yazısı göstermez', () => {
  for (const dil of ['tr', 'en', 'fr', 'ja']) {
    const h = anaSayfaKampanyaBannerHtml(dil, Date.now());
    assert.ok(h.includes('id="crealityKampanyaAlani"'));
    assert.ok(h.includes('data-afiliye-site='));
    assert.ok(h.includes('rel="noopener sponsored nofollow"'));
    assert.ok(!/4 saatte bir|8\/8|Rotates every/i.test(h), 'Son kullanıcıya rotasyon metni gösterilmemeli');
    assert.ok(!/<a\b(?:(?!<\/a>)[\s\S])*<a\b/i.test(h), 'İç içe <a> etiketi olmamalı');
    const api = kampanyaApiVerisi(dil);
    assert.equal(api.ok, true);
    assert.equal(api.rotasyonSaat, 4);
    assert.equal(api.kampanyalar.length, 8);
  }
});

test('/kampanyalar sayfası 4 dilde AdSense, hreflang, Polymaker kodu ve 8 kampanyayı içerir', () => {
  for (const dil of ['tr', 'en', 'fr', 'ja']) {
    const html = kampanyalarSayfasiHtml(dil, 'https://baskihesap.tech');
    assert.ok(html.includes('ca-pub-5290089711270021'), `${dil}: AdSense eksik`);
    assert.ok(html.includes('ERDALKESKIN'), `${dil}: Polymaker kodu eksik`);
    for (const k of KAMPANYALAR) {
      assert.ok(html.includes(k.url), `${dil}: kampanya URL eksik (${k.url})`);
      assert.ok(html.includes(k.gorsel), `${dil}: kampanya görseli eksik (${k.gorsel})`);
    }
  }
  const sm = kampanyalarSitemapKayitlari();
  assert.equal(sm.length, 4);
  assert.ok(KAMPANYA_YOLLARI.tr === '/kampanyalar' && KAMPANYA_YOLLARI.en === '/en/campaigns');
});

console.log(`\nKampanyalar testi: ${gecen}/${gecen} kontrol geçti ✅\n`);
