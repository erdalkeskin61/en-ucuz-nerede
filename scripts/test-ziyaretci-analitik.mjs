/**
 * Ziyaretçi & tıklama analitik modülü birim/entegrasyon testi.
 * Çalıştır: node scripts/test-ziyaretci-analitik.mjs
 */
import assert from 'node:assert/strict';
import { dbBaglantisi } from '../src/store.js';
import {
  ipMaskele,
  uaCoz,
  kaynakCoz,
  ziyaretciKimligiCoz,
  olayKaydet,
  ziyaretciRaporu,
  ziyaretciDetay,
  bugunOzet,
  yerelGun,
} from '../src/ziyaretciAnalitik.js';

let gecen = 0;
function test(ad, fn) {
  fn();
  gecen++;
  console.log(`  ✓ ${ad}`);
}

console.log('\n1) 🪪 Yardımcı fonksiyonlar (IP maskeleme, UA, kaynak, kimlik)');

test('IPv4 son 2 oktet gizlenir, yerel IP işaretlenir', () => {
  assert.equal(ipMaskele('88.241.12.34'), '88.241.x.x');
  assert.equal(ipMaskele('::ffff:176.234.99.5'), '176.234.x.x');
  assert.equal(ipMaskele('127.0.0.1'), '127.0.0.1 (Yerel)');
  assert.equal(ipMaskele('::1'), '127.0.0.1 (Yerel)');
});

test('User-Agent cihaz, işletim sistemi, tarayıcı ve bot ayrımı', () => {
  const mob = uaCoz('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1');
  assert.equal(mob.cihaz, 'Mobil');
  assert.equal(mob.isletim, 'iOS');
  assert.equal(mob.tarayici, 'Safari');
  assert.equal(mob.botMu, false);

  const pc = uaCoz('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36');
  assert.equal(pc.cihaz, 'Masaüstü');
  assert.equal(pc.isletim, 'Windows');
  assert.equal(pc.tarayici, 'Chrome');
  assert.equal(pc.botMu, false);

  const bot = uaCoz('Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)');
  assert.equal(bot.botMu, true);
  assert.equal(bot.cihaz, 'Bot');
});

test('Trafik kaynağı çözücü (Google, Instagram, X, site içi, doğrudan)', () => {
  assert.equal(kaynakCoz('https://www.google.com.tr/search?q=pla', 'baskihesap.tech'), 'Google');
  assert.equal(kaynakCoz('https://l.instagram.com/', 'baskihesap.tech'), 'Instagram');
  assert.equal(kaynakCoz('https://t.co/xyz', 'baskihesap.tech'), 'X / Twitter');
  assert.equal(kaynakCoz('https://baskihesap.tech/borsa', 'baskihesap.tech'), 'Site İçi');
  assert.equal(kaynakCoz('', 'baskihesap.tech'), 'Doğrudan');
});

test('Ziyaretçi kodu Z-XXXXXX formatında kararlı üretilir', () => {
  const req = {
    headers: { 'user-agent': 'TestBrowser/1.0', 'x-forwarded-for': '88.241.10.20' },
    socket: { remoteAddress: '88.241.10.20' },
  };
  const a = ziyaretciKimligiCoz(req, null);
  const b = ziyaretciKimligiCoz(req, null);
  assert.match(a.ziyaretciId, /^Z-[0-9A-F]{6}$/);
  assert.equal(a.ziyaretciId, b.ziyaretciId);
  const c = ziyaretciKimligiCoz(req, 'Z-A1B2C3');
  assert.equal(c.ziyaretciId, 'Z-A1B2C3');
});

console.log('\n2) 🗄️ Olay kaydı, mükerrer sayfa engeli, bot ayrımı ve raporlama');

const testVid1 = 'Z-TST001';
const testVid2 = 'Z-TST002';
const testVidJsYok = 'Z-TST003';
const testBot = 'Z-TSTBOT';
const gun = yerelGun();
const db = dbBaglantisi();

function temizle() {
  bugunOzet();
  db.prepare('DELETE FROM ziyaretci_olay WHERE ziyaretciId IN (?, ?, ?, ?)').run(testVid1, testVid2, testVidJsYok, testBot);
  db.prepare('DELETE FROM ziyaretci_oturum WHERE ziyaretciId IN (?, ?, ?, ?)').run(testVid1, testVid2, testVidJsYok, testBot);
}

temizle();
try {
  const req1 = {
    path: '/borsa',
    originalUrl: '/borsa?kategori=filament',
    headers: {
      host: 'baskihesap.tech',
      'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/128.0.0.0 Safari/537.36',
      'cf-connecting-ip': '88.241.55.12',
      'cf-ipcountry': 'TR',
      referer: 'https://www.google.com/',
      'accept-language': 'tr-TR,tr;q=0.9',
    },
  };
  const req2 = {
    path: '/',
    originalUrl: '/?q=Bambu%20Lab%20A1',
    headers: {
      host: 'baskihesap.tech',
      'user-agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) Version/17.4 Mobile Safari/604.1',
      'cf-connecting-ip': '176.88.20.44',
      'cf-ipcountry': 'DE',
      referer: 'https://l.instagram.com/',
      'accept-language': 'tr-TR,tr;q=0.9',
    },
  };
  const reqBot = {
    path: '/borsa',
    headers: {
      host: 'baskihesap.tech',
      'user-agent': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
      'cf-connecting-ip': '66.249.66.1',
      'cf-ipcountry': 'US',
    },
  };

  test('Ziyaretçi 1 sayfa + çift sayfa dedup + JS doğrulama + buton + mağaza tıklaması + okuma süresi', () => {
    const r1 = olayKaydet(req1, { vid: testVid1, tur: 'sayfa', yol: '/borsa', tamYol: '/borsa?kategori=filament&utm_source=facebook&utm_campaign=gunluk' });
    assert.equal(r1.ziyaretciId, testVid1);
    const r1Dup = olayKaydet(req1, { vid: testVid1, tur: 'sayfa', yol: '/borsa', tamYol: '/borsa?kategori=filament&utm_source=facebook&utm_campaign=gunluk', ekran: '1920x1080', istemci: true });
    assert.equal(r1Dup.tekrar, true);
    assert.equal(r1Dup.jsDogrulandi, true);
    olayKaydet(req1, { vid: testVid1, tur: 'buton', yol: '/borsa', etiket: 'Filament' });
    olayKaydet(req1, {
      vid: testVid1,
      tur: 'magaza',
      yol: '/borsa',
      etiket: 'Microzey PETG Siyah 1kg · Pusula3D',
      hedef: 'https://pusula3d.com/urun',
      siteId: 'pusula3d',
    });
    const cik = olayKaydet(req1, { vid: testVid1, tur: 'cikis', yol: '/borsa', sureSn: 95, kaydirma: 82 });
    assert.equal(cik.ekSure, 95);
    assert.equal(cik.kaydirma, 82);
  });

  test('Ziyaretçi 2, JS-yok tekil istek ve Bot kaydı (admin yolları reddedilir)', () => {
    olayKaydet(req2, { vid: testVid2, tur: 'sayfa', yol: '/', tamYol: '/?q=Bambu%20Lab%20A1', istemci: true, ekran: '390x844' });
    olayKaydet(req2, { vid: testVid2, tur: 'arama', yol: '/', etiket: 'Bambu Lab A1' });
    olayKaydet(req1, { vid: testVidJsYok, tur: 'sayfa', yol: '/urunler' });
    olayKaydet(reqBot, { vid: testBot, tur: 'sayfa', yol: '/borsa' });
    const adminEngel = olayKaydet(req1, { vid: testVid1, tur: 'sayfa', yol: '/admin.html' });
    assert.equal(adminEngel, null);
  });

  test('ziyaretciRaporu ayırt edici listeyi, saatlik dağılımı, canlı akışı ve filtreleri doğru döner', () => {
    const rapor = ziyaretciRaporu({ gun, gunSayisi: 14, botDahil: false, kendiVid: testVid2 });
    assert.equal(rapor.ok, true);
    assert.equal(rapor.gunlukTrend.length, 14);
    assert.equal(rapor.saatlikDagilim.length, 24);
    assert.ok(Array.isArray(rapor.canliAkis) && rapor.canliAkis.length >= 4, 'canliAkis dolu olmalı');

    const v1 = rapor.ziyaretciler.find(z => z.ziyaretciId === testVid1);
    const v2 = rapor.ziyaretciler.find(z => z.ziyaretciId === testVid2);
    const v3 = rapor.ziyaretciler.find(z => z.ziyaretciId === testVidJsYok);
    const vb = rapor.ziyaretciler.find(z => z.ziyaretciId === testBot);
    assert.ok(v1 && v2 && v3, 'Z-TST001, Z-TST002, Z-TST003 bulunmalı');
    assert.equal(vb, undefined, 'Bot varsayılan raporda gizli olmalı');
    assert.equal(v1.ipMask, '88.241.x.x');
    assert.equal(v1.ulke, 'TR');
    assert.equal(v1.kaynak, 'Google');
    assert.equal(v1.ekran, '1920x1080');
    assert.equal(v1.jsDogrulandi, true);
    assert.equal(v1.ilkTamYol, '/borsa?kategori=filament&utm_source=facebook&utm_campaign=gunluk');
    assert.equal(v1.utmKaynak, 'facebook / gunluk');
    assert.equal(v1.aktifSureSn, 95);
    assert.ok(v1.sureSn >= 95);
    assert.equal(v1.maksKaydirma, 82);
    assert.equal(v1.magazaTiklama, 1);
    assert.equal(v2.kendiMi, true);
    assert.equal(v2.aramaSayisi, 1);
    assert.equal(v3.jsDogrulandi, false, 'Sadece HTML isteği atan oturum JS-yok işaretlenmeli');
    assert.ok(rapor.huni && rapor.huni.magazaGiden >= 1 && rapor.huni.ortKaydirma >= 82, 'Huni ve okuma oranı hesaplanmalı');
    assert.ok(rapor.enCokMagazalar.some(m => m.magaza === 'pusula3d'), 'enCokMagazalar pusula3d içermeli');
    assert.ok(rapor.enCokAramalar.some(a => a.sorgu === 'Bambu Lab A1'), 'enCokAramalar Bambu Lab A1 içermeli');
    assert.ok(rapor.dunOzet && typeof rapor.dunOzet.tekil === 'number', 'dunOzet dönmeli');

    const jsRapor = ziyaretciRaporu({ gun, gunSayisi: 14, botDahil: false, sadeceJs: true, kendiVid: testVid2, kendiHaric: true });
    assert.ok(jsRapor.ziyaretciler.find(z => z.ziyaretciId === testVid1));
    assert.equal(jsRapor.ziyaretciler.find(z => z.ziyaretciId === testVid2), undefined, 'kendiHaric=true iken kendi oturumu gizlenmeli');
    assert.equal(jsRapor.ziyaretciler.find(z => z.ziyaretciId === testVidJsYok), undefined, 'sadeceJs=true iken JS-yok oturumu gizlenmeli');

    const raporBotlu = ziyaretciRaporu({ gun, gunSayisi: 14, botDahil: true });
    assert.ok(raporBotlu.ziyaretciler.find(z => z.ziyaretciId === testBot), 'botDahil=true iken bot görünmeli');
  });

  test('ziyaretciDetay tek kişinin kronolojik hareketlerini döner', () => {
    const detay = ziyaretciDetay(testVid1, gun);
    assert.equal(detay.ok, true);
    assert.equal(detay.oturum.ziyaretciId, testVid1);
    assert.equal(detay.olaylar.length, 3);
    assert.deepEqual(detay.olaylar.map(o => o.tur), ['sayfa', 'buton', 'magaza']);
    assert.equal(detay.olaylar[2].siteId, 'pusula3d');
  });

  test('bugunOzet sağlıklı sayısal özet döner', () => {
    const oz = bugunOzet();
    assert.equal(oz.gun, gun);
    assert.ok(oz.tekil >= 2);
    assert.ok(oz.tiklama >= 3);
  });
} finally {
  temizle();
}

console.log(`\n────────────────────────────────────────────────\nZiyaretçi Analitik: ${gecen}/${gecen} kontrol geçti ✅\n`);
