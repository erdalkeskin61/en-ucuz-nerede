/**
 * 🎉 Kampanyalar Sayfası & 4 Saatlik Rotasyon Testi
 * Çalıştır: node scripts/test-kampanyalar.mjs
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  KAMPANYALAR, KAMPANYA_ROTASYON_MS, MESHY_XMAS_URL, MESHY_OYUN_URL, MESHY_XMAS_KODU, MESHY_XMAS_BITIS_MS,
  MESHY_MALIYET_BANNERLAR, MESHY_OYUN_BANNERLAR,
  kampanyalarDilIcin, aktifKampanyaSloti, anaSayfaKampanyaBannerHtml, kampanyaApiVerisi,
  maliyetMeshySlotlari, maliyetMeshyApiVerisi, maliyetMeshyBannerHtml,
} from '../src/kampanyalar.js';
import { kampanyalarSayfasiHtml, kampanyalarSitemapKayitlari, KAMPANYA_YOLLARI } from '../src/kampanyalarSayfa.js';

const TEST_SIMDI_MS = Math.min(Date.now(), MESHY_XMAS_BITIS_MS - 60000);
const TEST_SONRA_MS = MESHY_XMAS_BITIS_MS + 60000;

let gecen = 0;
function test(ad, fn) {
  fn();
  gecen++;
  console.log(`  ✓ ${ad}`);
}

test('14 kampanya ve yerel görsel dosyalarının tamamı (TR + global 720x90 Meshy Oyun Partisi bannerları dahil) mevcut', () => {
  assert.equal(KAMPANYALAR.length, 14);
  const beklenenUrller = [
    'https://longertechnologyhongkonglimited.pxf.io/c/8295867/4200208/52934',
    'https://crealityofficialstore.sjv.io/c/8295867/4180653/25652',
    'https://elegoo.sjv.io/c/8295867/4180642/19663',
    'https://elegoo.sjv.io/c/8295867/4180514/19663',
    'https://elegoo.sjv.io/c/8295867/4178114/19663',
    'https://elegoo.sjv.io/c/8295867/4178096/19663',
    'https://elegoo.sjv.io/c/8295867/4178079/19663',
    'https://crealityofficialstore.sjv.io/c/8295867/4180641/25652',
    MESHY_XMAS_URL,
    MESHY_OYUN_URL,
  ];
  for (const url of beklenenUrller) {
    assert.ok(KAMPANYALAR.some(k => k.url === url), `URL eksik: ${url}`);
  }
  for (const k of KAMPANYALAR) {
    const p = path.join(process.cwd(), 'public', k.gorsel.replace(/^\//, ''));
    assert.ok(fs.existsSync(p), `Görsel dosyası yok: ${p}`);
  }
  for (const dil of ['tr', 'en', 'fr', 'ja']) {
    const p1 = path.join(process.cwd(), 'public', MESHY_MALIYET_BANNERLAR[dil].gorsel.replace(/^\//, ''));
    const p2 = path.join(process.cwd(), 'public', MESHY_OYUN_BANNERLAR[dil].gorsel.replace(/^\//, ''));
    const w2 = p2.replace(/\.png$/i, '.webp');
    assert.ok(fs.existsSync(p1), `Maliyet Meshy görseli yok (${dil}): ${p1}`);
    assert.ok(fs.existsSync(p2), `Maliyet Meshy 720x90 görseli yok (${dil}): ${p2}`);
    assert.ok(fs.existsSync(w2), `Maliyet Meshy 720x90 WebP yok (${dil}): ${w2}`);
  }
});

test('4 saatte bir her ülke yalnızca kendi aktif kampanyaları arasında sırayla döner (TR kampanyasızsa null; 31 Aralık 2026 sonrası Meshy düşer)', () => {
  const baz = TEST_SIMDI_MS - (TEST_SIMDI_MS % KAMPANYA_ROTASYON_MS);
  assert.equal(kampanyalarDilIcin('tr', baz).length, 0, 'TR için tanımlı kampanya yokken boş dizi dönmeli');
  assert.equal(aktifKampanyaSloti(baz, 'tr'), null, 'TR kampanyasızken aktif slot null dönmeli');

  assert.equal(kampanyalarDilIcin('en', baz).length, 8, 'EN için 8 aktif İngilizce kampanya olmalı');
  assert.deepEqual(kampanyalarDilIcin('fr', baz).map((k) => k.id), ['elegoo-fr-728', 'meshy-70-fr', 'meshy-oyun-720-fr']);
  assert.deepEqual(kampanyalarDilIcin('ja', baz).map((k) => k.id), ['elegoo-jp-728', 'meshy-70-ja', 'meshy-oyun-720-ja']);

  // 31 Aralık 2026 bitişi geçince Meshy otomatik düşer
  assert.equal(kampanyalarDilIcin('en', TEST_SONRA_MS).length, 6, 'Süre dolunca EN 6 daimi kampanyaya dönmeli');
  assert.deepEqual(kampanyalarDilIcin('fr', TEST_SONRA_MS).map((k) => k.id), ['elegoo-fr-728']);
  assert.deepEqual(kampanyalarDilIcin('ja', TEST_SONRA_MS).map((k) => k.id), ['elegoo-jp-728']);

  for (const dil of ['en', 'fr', 'ja']) {
    const liste = kampanyalarDilIcin(dil, baz);
    const gorulen = new Set();
    for (let i = 0; i < liste.length; i++) {
      const s = aktifKampanyaSloti(baz + i * KAMPANYA_ROTASYON_MS, dil);
      assert.ok(s && s.kampanya, `${dil}: slot dönmeli`);
      gorulen.add(s.kampanya.id);
      assert.ok(liste.some((k) => k.id === s.kampanya.id), `${dil}: yabancı kampanya döndü (${s.kampanya.id})`);
    }
    assert.equal(gorulen.size, liste.length, `${dil}: 4 saatlik rotasyon kendi kampanyalarını gezmiyor`);
    const ayni = aktifKampanyaSloti(baz + 120000, dil);
    assert.equal(ayni.index, aktifKampanyaSloti(baz, dil).index, `${dil}: aynı 4 saatlik pencerede indeks sabit kalmalı`);
  }
});

test('Ana sayfa banner HTML TR kampanyasızken boş döner; diğer ülkelerde yalnızca kendi orijinal görseli gösterir', () => {
  assert.equal(anaSayfaKampanyaBannerHtml('tr', TEST_SIMDI_MS), '', 'TR ana sayfada yabancı kampanya gösterilmemeli');
  const trApi = kampanyaApiVerisi('tr', TEST_SIMDI_MS);
  assert.equal(trApi.ok, true);
  assert.equal(trApi.toplam, 0);
  assert.equal(trApi.kampanyalar.length, 0);

  for (const dil of ['en', 'fr', 'ja']) {
    const beklenen = kampanyalarDilIcin(dil, TEST_SIMDI_MS);
    const h = anaSayfaKampanyaBannerHtml(dil, TEST_SIMDI_MS);
    assert.ok(h.includes('id="crealityKampanyaAlani"'));
    assert.ok(h.includes('data-afiliye-site='));
    assert.ok(h.includes('rel="noopener sponsored nofollow"'));
    assert.ok(!/4 saatte bir|8\/8|Rotates every/i.test(h), 'Son kullanıcıya rotasyon metni gösterilmemeli');
    assert.ok(!/<a\b(?:(?!<\/a>)[\s\S])*<a\b/i.test(h), 'İç içe <a> etiketi olmamalı');
    const api = kampanyaApiVerisi(dil, TEST_SIMDI_MS);
    assert.equal(api.ok, true);
    assert.equal(api.dil, dil);
    assert.equal(api.rotasyonSaat, 4);
    assert.equal(api.kampanyalar.length, beklenen.length);
  }
});

test('Maliyet sayfası Meshy bannerı TR/EN/FR/JA dillerinde 4 saatte bir genel %70 ve 720x90 Oyun Partisi bannerı arasında döner', () => {
  const ciftSlotBaz = Math.floor(TEST_SIMDI_MS / KAMPANYA_ROTASYON_MS);
  const slot0Ts = (ciftSlotBaz % 2 === 0 ? ciftSlotBaz : ciftSlotBaz - 1) * KAMPANYA_ROTASYON_MS + 1000;
  const slot1Ts = slot0Ts + KAMPANYA_ROTASYON_MS;

  for (const dil of ['tr', 'en', 'fr', 'ja']) {
    const slotlar = maliyetMeshySlotlari(dil, slot0Ts);
    assert.equal(slotlar.length, 2, `${dil}: maliyet sayfası 2 Meshy slotuna sahip olmalı`);

    const h0 = maliyetMeshyBannerHtml(dil, slot0Ts);
    assert.ok(h0.includes(MESHY_MALIYET_BANNERLAR[dil].gorsel), `${dil}: slot 0 genel banner görseli eksik`);
    assert.ok(h0.includes(MESHY_XMAS_URL), `${dil}: slot 0 Meshy URL eksik`);
    assert.ok(h0.includes('data-boyut="1024x128"'), `${dil}: slot 0 boyut eksik`);

    const h1 = maliyetMeshyBannerHtml(dil, slot1Ts);
    assert.ok(h1.includes(MESHY_OYUN_BANNERLAR[dil].gorsel), `${dil}: slot 1 720x90 Oyun Partisi görseli eksik`);
    assert.ok(h1.includes(MESHY_OYUN_URL.replace(/&/g, '&amp;')), `${dil}: slot 1 Meshy Oyun URL eksik`);
    assert.ok(h1.includes('data-boyut="720x90"'), `${dil}: slot 1 720x90 boyut eksik`);
    assert.ok(h1.includes('width="720" height="90"'), `${dil}: 720x90 img boyut öznitelikleri eksik`);
    assert.ok(h1.includes(MESHY_XMAS_KODU), `${dil}: XMASGIFT70 kodu eksik`);
    assert.ok(h1.includes('data-afiliye-site="meshy"'), `${dil}: affiliate attribute eksik`);

    const api = maliyetMeshyApiVerisi(dil, slot1Ts);
    assert.equal(api.aktif, true);
    assert.equal(api.rotasyonSaat, 4);
    assert.equal(api.aktifIndex, 1);
    assert.equal(api.bannerlar.length, 2);

    assert.equal(maliyetMeshyBannerHtml(dil, TEST_SONRA_MS), '', `${dil}: 31 Aralık 2026 sonrası gizlenmeli`);
  }
});

test('/kampanyalar sayfası TR’de boş durum gösterir; EN/FR/JA kendi ülkesinin kampanyalarını gösterir', () => {
  const trHtml = kampanyalarSayfasiHtml('tr', 'https://baskihesap.tech');
  assert.ok(trHtml.includes('kp-bos-durum'), 'TR boş durum mesajı olmalı');
  assert.ok(!trHtml.includes('ERDALKESKIN'), 'TR kampanyasızken yabancı mağaza kodu göstermemeli');
  for (const k of KAMPANYALAR) {
    assert.ok(!trHtml.includes(k.gorsel), `TR’de yabancı kampanya görseli sızmış (${k.id})`);
  }

  for (const dil of ['en', 'fr', 'ja']) {
    const html = kampanyalarSayfasiHtml(dil, 'https://baskihesap.tech');
    const izinli = kampanyalarDilIcin(dil);
    const haric = KAMPANYALAR.filter((k) => !izinli.some((x) => x.id === k.id));
    assert.ok(html.includes('ca-pub-5290089711270021'), `${dil}: AdSense eksik`);
    assert.ok(html.includes('ERDALKESKIN'), `${dil}: Polymaker kodu eksik`);
    for (const k of izinli) {
      assert.ok(html.includes(k.url.replace(/&/g, '&amp;')), `${dil}: kampanya URL eksik (${k.url})`);
      assert.ok(html.includes(k.gorsel), `${dil}: kampanya görseli eksik (${k.gorsel})`);
    }
    for (const k of haric) {
      assert.ok(!html.includes(k.gorsel), `${dil}: başka ülkenin kampanyası sızmış (${k.id})`);
    }
  }
  const ruHtml = kampanyalarSayfasiHtml('ru', 'https://baskihesap.tech');
  assert.ok(ruHtml.includes('kp-bos-durum'), 'RU boş durum mesajı olmalı');
  assert.ok(ruHtml.includes('hreflang="ru"'), 'RU hreflang olmalı');

  const itHtml = kampanyalarSayfasiHtml('it', 'https://baskihesap.tech');
  assert.ok(itHtml.includes('kp-bos-durum'), 'IT boş durum mesajı olmalı');
  assert.ok(itHtml.includes('hreflang="it"'), 'IT hreflang olmalı');

  const cnHtml = kampanyalarSayfasiHtml('cn', 'https://baskihesap.tech');
  assert.ok(cnHtml.includes('kp-bos-durum'), 'CN boş durum mesajı olmalı');
  assert.ok(cnHtml.includes('hreflang="zh-CN"'), 'CN hreflang="zh-CN" olmalı');

  const sm = kampanyalarSitemapKayitlari();
  assert.equal(sm.length, 7);
  assert.ok(KAMPANYA_YOLLARI.tr === '/kampanyalar' && KAMPANYA_YOLLARI.en === '/en/campaigns' && KAMPANYA_YOLLARI.ru === '/ru/campaigns' && KAMPANYA_YOLLARI.it === '/it/campaigns' && KAMPANYA_YOLLARI.cn === '/cn/campaigns');
});

console.log(`\nKampanyalar testi: ${gecen}/${gecen} kontrol geçti ✅\n`);
