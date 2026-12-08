/**
 * 🎉 Kampanyalar Sayfası & 4 Saatlik Rotasyon Testi
 * Çalıştır: node scripts/test-kampanyalar.mjs
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { KAMPANYALAR, KAMPANYA_ROTASYON_MS, kampanyalarDilIcin, aktifKampanyaSloti, anaSayfaKampanyaBannerHtml, kampanyaApiVerisi } from '../src/kampanyalar.js';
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

test('4 saatte bir her dil kendi kampanyaları arasında sırayla döner', () => {
  const baz = 1700000000000 - (1700000000000 % KAMPANYA_ROTASYON_MS);
  for (const dil of ['tr', 'en', 'fr', 'ja']) {
    const liste = kampanyalarDilIcin(dil);
    assert.ok(liste.length >= 3, `${dil}: en az 3 kampanya olmalı`);
    const gorulen = new Set();
    for (let i = 0; i < liste.length; i++) {
      const s = aktifKampanyaSloti(baz + i * KAMPANYA_ROTASYON_MS, dil);
      gorulen.add(s.kampanya.id);
      assert.ok(liste.some((k) => k.id === s.kampanya.id), `${dil}: yabancı kampanya döndü (${s.kampanya.id})`);
    }
    assert.equal(gorulen.size, liste.length, `${dil}: 4 saatlik rotasyon kendi kampanyalarını gezmiyor`);
    const ayni = aktifKampanyaSloti(baz + 120000, dil);
    assert.equal(ayni.index, aktifKampanyaSloti(baz, dil).index, `${dil}: aynı 4 saatlik pencerede indeks sabit kalmalı`);
  }
});

test('Ana sayfa banner HTML yalnızca temiz orijinal görseli gösterir ve ülkeye göre filtreler', () => {
  for (const dil of ['tr', 'en', 'fr', 'ja']) {
    const beklenen = kampanyalarDilIcin(dil);
    const h = anaSayfaKampanyaBannerHtml(dil, Date.now());
    assert.ok(h.includes('id="crealityKampanyaAlani"'));
    assert.ok(h.includes('data-afiliye-site='));
    assert.ok(h.includes('rel="noopener sponsored nofollow"'));
    assert.ok(!/4 saatte bir|8\/8|Rotates every/i.test(h), 'Son kullanıcıya rotasyon metni gösterilmemeli');
    assert.ok(!/<a\b(?:(?!<\/a>)[\s\S])*<a\b/i.test(h), 'İç içe <a> etiketi olmamalı');
    const api = kampanyaApiVerisi(dil);
    assert.equal(api.ok, true);
    assert.equal(api.dil, dil);
    assert.equal(api.rotasyonSaat, 4);
    assert.equal(api.kampanyalar.length, beklenen.length);
  }
  assert.ok(kampanyalarDilIcin('fr').some((k) => k.id === 'elegoo-fr-728'));
  assert.ok(!kampanyalarDilIcin('fr').some((k) => k.id === 'elegoo-jp-728' || k.id === 'elegoo-en-us-728'));
  assert.ok(kampanyalarDilIcin('ja').some((k) => k.id === 'elegoo-jp-728'));
  assert.ok(!kampanyalarDilIcin('ja').some((k) => k.id === 'elegoo-fr-728'));
  assert.ok(!kampanyalarDilIcin('tr').some((k) => k.id === 'elegoo-fr-728' || k.id === 'elegoo-jp-728'));
});

test('/kampanyalar sayfası 4 dilde yalnızca kendi ülkesinin kampanyalarını gösterir', () => {
  for (const dil of ['tr', 'en', 'fr', 'ja']) {
    const html = kampanyalarSayfasiHtml(dil, 'https://baskihesap.tech');
    const izinli = kampanyalarDilIcin(dil);
    const haric = KAMPANYALAR.filter((k) => !izinli.some((x) => x.id === k.id));
    assert.ok(html.includes('ca-pub-5290089711270021'), `${dil}: AdSense eksik`);
    assert.ok(html.includes('ERDALKESKIN'), `${dil}: Polymaker kodu eksik`);
    for (const k of izinli) {
      assert.ok(html.includes(k.url), `${dil}: kampanya URL eksik (${k.url})`);
      assert.ok(html.includes(k.gorsel), `${dil}: kampanya görseli eksik (${k.gorsel})`);
    }
    for (const k of haric) {
      assert.ok(!html.includes(k.gorsel), `${dil}: başka ülkenin kampanyası sızmış (${k.id})`);
    }
  }
  const sm = kampanyalarSitemapKayitlari();
  assert.equal(sm.length, 4);
  assert.ok(KAMPANYA_YOLLARI.tr === '/kampanyalar' && KAMPANYA_YOLLARI.en === '/en/campaigns');
});

console.log(`\nKampanyalar testi: ${gecen}/${gecen} kontrol geçti ✅\n`);
