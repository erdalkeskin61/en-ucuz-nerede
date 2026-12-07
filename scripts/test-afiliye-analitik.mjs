/**
 * Satış ortaklığı tıklama analitiği & reklam stratejisi testi.
 * Çalıştır: node scripts/test-afiliye-analitik.mjs
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { dbBaglantisi } from '../src/store.js';
import { olayKaydet, yerelGun } from '../src/ziyaretciAnalitik.js';
import {
  magazaAffiliateMeta,
  afiliyeTiklamaKaydet,
  afiliyeDetayRaporu,
  afiliyeBirlesikOzet30g,
  afiliyeCsvUret,
} from '../src/afiliyeAnalitik.js';

let gecen = 0;
function test(ad, fn) {
  fn();
  gecen++;
  console.log(`  ✓ ${ad}`);
}

console.log('\n1) 🏷️ Mağaza affiliate meta ve kupon çözümü');

test('Polymaker, Elegoo, Meshy aktif komisyonlu; yapılandırılmamış yerel mağaza anlaşmasız döner', () => {
  const poly = magazaAffiliateMeta('polymaker_us');
  assert.equal(poly.komisyonluMu, true);
  assert.equal(poly.pazar, 'US');
  assert.equal(poly.agEtiket, 'Superfiliate');
  assert.equal(poly.kuponKodu, 'ERDALKESKIN');
  assert.equal(poly.kuponYuzde, 15);
  assert.equal(poly.tahminiKomisyonOran, 0.05);

  const elegoo = magazaAffiliateMeta('elegoo_us');
  assert.equal(elegoo.komisyonluMu, true);
  assert.equal(elegoo.agEtiket, 'Impact.com');

  const meshy = magazaAffiliateMeta('meshy');
  assert.equal(meshy.komisyonluMu, true);
  assert.equal(meshy.pazar, 'Global');

  const yerel = magazaAffiliateMeta('fixx3d');
  assert.equal(yerel.komisyonluMu, false);
  assert.equal(yerel.pazar, 'TR');
  assert.ok(yerel.basvuruOneri && yerel.basvuruOneri.length > 5);
});

console.log('\n2) 🗄️ Detaylı tıklama kaydı, dedup, birleştirme ve filtreler');

const vidA = 'Z-AFTT01';
const vidB = 'Z-AFTT02';
const vidBot = 'Z-AFTTBT';
const db = dbBaglantisi();
const gun = yerelGun();

function temizle() {
  try { db.prepare('DELETE FROM afiliye_tiklama WHERE ziyaretciId IN (?, ?, ?)').run(vidA, vidB, vidBot); } catch { /* yok */ }
  try { db.prepare('DELETE FROM ziyaretci_olay WHERE ziyaretciId IN (?, ?, ?)').run(vidA, vidB, vidBot); } catch { /* yok */ }
  try { db.prepare('DELETE FROM ziyaretci_oturum WHERE ziyaretciId IN (?, ?, ?)').run(vidA, vidB, vidBot); } catch { /* yok */ }
}

temizle();
try {
  const reqUs = {
    headers: {
      host: 'baskihesap.tech',
      'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130.0.0.0 Safari/537.36',
      'cf-connecting-ip': '203.0.113.42',
      'cf-ipcountry': 'US',
      referer: 'https://www.reddit.com/r/3Dprinting/',
      'accept-language': 'en-US,en;q=0.9',
    },
  };
  const reqTr = {
    headers: {
      host: 'baskihesap.tech',
      'user-agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile/15E148 Safari/604.1',
      'cf-connecting-ip': '88.241.77.19',
      'cf-ipcountry': 'TR',
      referer: 'https://l.facebook.com/',
      'accept-language': 'tr-TR,tr;q=0.9',
    },
  };
  const reqBot = {
    headers: {
      host: 'baskihesap.tech',
      'user-agent': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
      'cf-connecting-ip': '66.249.66.1',
      'cf-ipcountry': 'US',
    },
  };

  const simdi = Date.now();
  test('afiliyeTiklamaKaydet tam IP saklamaz, 2.5 sn içi çift kaydı engeller ve sosyal siteleri reddeder', () => {
    const r1 = afiliyeTiklamaKaydet(reqUs, {
      site: 'polymaker_us',
      vid: vidA,
      yol: '/en/cost-calculator',
      tamYol: '/en/cost-calculator?utm_source=reddit&utm_campaign=poly-test',
      urun: '=HYPERLINK("PolyLite ABS")',
      hedef: 'https://shop.polymaker.com/products/polylite-abs?ref=superfiliate-ERDALKESKIN',
      ekran: '1920x1080',
      ts: simdi,
    });
    assert.ok(r1 && r1.id > 0);
    assert.equal(r1.komisyonluMu, true);

    const dup = afiliyeTiklamaKaydet(reqUs, {
      site: 'polymaker_us',
      vid: vidA,
      yol: '/en/cost-calculator',
      ts: simdi + 1000,
    });
    assert.equal(dup.tekrar, true);

    const sosyal = afiliyeTiklamaKaydet(reqUs, { site: 'facebook', vid: vidA, yol: '/' });
    assert.equal(sosyal, null);

    // İkinci farklı mağaza (vidA sıcak alıcı olsun)
    afiliyeTiklamaKaydet(reqUs, {
      site: 'elegoo_us',
      vid: vidA,
      yol: '/en',
      urun: 'Elegoo Centauri Carbon',
      hedef: 'https://elegoo.sjv.io/c/8295867/1692726/19663',
      ts: simdi - 60000,
    });

    // TR anlaşmasız mağaza (vidB)
    afiliyeTiklamaKaydet(reqTr, {
      site: 'fixx3d',
      vid: vidB,
      yol: '/borsa',
      urun: 'Fixx3D PLA+ Siyah 1kg',
      hedef: 'https://fixx3d.com/urun',
      ts: simdi - 30000,
    });

    // Bot tıklaması (varsayılan raporda gizlenmeli)
    afiliyeTiklamaKaydet(reqBot, { site: 'polymaker_us', vid: vidBot, yol: '/en', ts: simdi - 10000 });

    // ziyaretci_olay içinden gelen hem çakışan (dedup edilmeli) hem benzersiz eski kayıt
    olayKaydet(reqUs, { vid: vidA, tur: 'sayfa', yol: '/en/cost-calculator', istemci: true });
    olayKaydet(reqTr, { vid: vidB, tur: 'sayfa', yol: '/borsa', istemci: true });
    olayKaydet(reqTr, {
      vid: vidB,
      tur: 'magaza',
      yol: '/rehber/meshy-vs-hi3d-3d-baski-maliyeti',
      etiket: 'Meshy AI',
      hedef: 'https://meshy.sjv.io/c/8295867/3948820/54581',
      siteId: 'meshy',
    });
  });

  test('afiliyeDetayRaporu kaynakları doğru birleştirir, CTR, ısı haritası ve strateji üretir', () => {
    const rapor = afiliyeDetayRaporu({ gunSayisi: 30, seciliGun: gun, eskiOzetDahil: false, kendiVid: vidB });
    assert.equal(rapor.ok, true);
    assert.equal(rapor.ozet.toplamTiklama >= 4, true, `beklenen >=4, gelen ${rapor.ozet.toplamTiklama}`);
    assert.equal(rapor.isiHaritasi.length, 7);
    assert.equal(rapor.isiHaritasi[0].length, 24);
    assert.equal(rapor.saatlikDagilim.length, 24);

    // Bot gizli olmalı
    assert.equal(rapor.tiklamaLogu.some((r) => r.ziyaretciId === vidBot), false);

    // IP maskelenmiş olmalı
    const polyRow = rapor.tiklamaLogu.find((r) => r.ziyaretciId === vidA && r.siteId === 'polymaker_us');
    assert.ok(polyRow);
    assert.equal(polyRow.ipMask, '203.0.x.x');
    assert.equal(polyRow.ulke, 'US');
    assert.equal(polyRow.kaynak, 'Reddit');
    assert.equal(polyRow.utmKaynak, 'reddit / poly-test');
    assert.equal(polyRow.kuponKodu, 'ERDALKESKIN');

    // ziyaretci_olay'dan Meshy AI birleşmiş olmalı
    const meshyRow = rapor.tiklamaLogu.find((r) => r.ziyaretciId === vidB && r.siteId === 'meshy');
    assert.ok(meshyRow, 'ziyaretci_olay magaza olayı birleştirilmeli');
    assert.equal(meshyRow.komisyonluMu, true);
    assert.equal(meshyRow.kendiMi, true);

    // Kendi hariç filtresi
    const kendiHaric = afiliyeDetayRaporu({ gunSayisi: 30, seciliGun: gun, eskiOzetDahil: false, kendiVid: vidB, kendiHaric: true });
    assert.equal(kendiHaric.tiklamaLogu.some((r) => r.ziyaretciId === vidB), false);

    // Durum filtresi: sadece komisyonlu
    const kom = afiliyeDetayRaporu({ gunSayisi: 30, seciliGun: gun, eskiOzetDahil: false, durum: 'komisyonlu' });
    assert.ok(kom.tiklamaLogu.every((r) => r.komisyonluMu === true));

    // Sıcak alıcılar profili
    const pA = rapor.ziyaretciProfilleri.find((v) => v.ziyaretciId === vidA);
    assert.ok(pA && pA.tiklama >= 2 && pA.farkliMagaza >= 2);

    // Aktif ortaklar envanteri (0 tıklananlar dahil)
    assert.ok(rapor.aktifOrtaklar.length >= 10);
    assert.ok(rapor.aktifOrtaklar.some((o) => o.siteId === 'polymaker_us'));

    // Reklam stratejisi & Polymaker uyumluluk kuralı
    assert.ok(rapor.strateji.oncelikliAksiyonlar.length >= 2);
    assert.equal(rapor.strateji.haftalikTakvim.length, 7);
    assert.ok(rapor.strateji.kanalPlani.reduce((t, k) => t + k.butcePayiYuzde, 0) === 100);
    assert.ok(rapor.strateji.uyumlulukKurallari.some((u) => /Google Ads/i.test(u) && /Polymaker/i.test(u)));
  });

  test('afiliyeBirlesikOzet30g hızlı KPI özetini döner', () => {
    const oz = afiliyeBirlesikOzet30g();
    assert.ok(oz.toplamTiklama >= 4);
    assert.ok(oz.komisyonluTiklama >= 3);
    assert.ok(oz.tekilTiklayan >= 2);
  });

  test('afiliyeCsvUret UTF-8 BOM içerir ve Excel formül enjeksiyonunu etkisizleştirir', () => {
    const rapor = afiliyeDetayRaporu({ gunSayisi: 30, seciliGun: gun, eskiOzetDahil: false });
    const csv = afiliyeCsvUret(rapor);
    assert.ok(csv.startsWith('\uFEFF'), 'UTF-8 BOM eksik');
    assert.ok(csv.includes("'=HYPERLINK("), 'Formül enjeksiyonu öneklenmedi');
  });
} finally {
  temizle();
}

console.log('\n3) 🛡️ Sayfa, route ve güvenlik sözleşmeleri');

test('admin-afiliye.html noindex, giriş kapısı, grafikler ve admin.html bağlantıları eksiksiz', () => {
  const oku = (rel) => fs.readFileSync(path.join(process.cwd(), rel), 'utf8');
  const afHtml = oku('public/admin-afiliye.html');
  const adminHtml = oku('public/admin.html');
  const srv = oku('server.js');

  assert.ok(afHtml.includes('<meta name="robots" content="noindex, nofollow"'));
  assert.ok(afHtml.includes('id="adminGirisAlani"'));
  assert.ok(afHtml.includes('id="afTrendCanvas"'));
  assert.ok(afHtml.includes('id="afIsiHaritasi"'));
  assert.ok(afHtml.includes('id="afZiyaretciModal"'));
  assert.ok(afHtml.includes('id="afUtmCikti"'));
  assert.ok(afHtml.includes('id="afAiStratejiBtn"'));

  assert.ok(adminHtml.includes('id="kpiAfiliyeKart"'));
  assert.ok(adminHtml.includes('href="/admin-afiliye.html"'));

  assert.ok(srv.includes("app.get(['/admin/afiliye', '/admin-afiliye', '/admin-afiliye.html']"));
  assert.ok(srv.includes("app.get('/api/admin/afiliye-rapor', adminGerekli"));
  assert.ok(srv.includes("app.get('/api/admin/afiliye-rapor.csv', adminGerekli"));
  assert.ok(srv.includes("app.post('/api/admin/afiliye-strateji-ai', adminGerekli"));
});

console.log(`\n────────────────────────────────────────────────\nAfiliye Analitik: ${gecen}/${gecen} kontrol geçti ✅\n`);
