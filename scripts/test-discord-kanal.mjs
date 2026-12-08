/**
 * 🧪 Global Discord Fırsat & Borsa Kartı Kanalı Testi
 *
 * Kapsam (gerçek ağ isteği YOK — fetch mock'lanır):
 *  1) Webhook SSRF koruması ve maskeleme
 *  2) ABD Doğu Saati (America/New_York, ET) 5 saat penceresi
 *  3) Anti-spam: 60 dk soğuma, 3 sa marka çeşitliliği, günde max 1 kampanya, günlük kota (6)
 *  4) Rich Discord Embed (Fırsat + Polymaker kodu & Marka Kampanyası) + PNG multipart yükleme
 *  5) /en footer Discord davet linki ve kanallarPublicOzet güvenliği
 */
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { config } from '../src/config.js';
import { getSettings, saveSettings, kanallarPublicOzet } from '../src/store.js';
import { footerHubHtml } from '../src/seoSayfalar.js';
import {
  DISCORD_PENCERELERI,
  discordWebhookGecerliMi,
  discordWebhookMaskele,
  discordYayinPenceresi,
  discordSpamKontrolu,
  discordGonderimKaydet,
  discordFirsatEmbedOlustur,
  discordKampanyaEmbedOlustur,
  discordKartGonder,
  discordKapat,
} from '../src/discordKanal.js';

let gecti = 0;
let kaldi = 0;
const hatalar = [];

function kontrol(ad, kosul, detay = '') {
  if (kosul) {
    gecti++;
    console.log('  ✅', ad);
  } else {
    kaldi++;
    hatalar.push(ad + (detay ? ` (${detay})` : ''));
    console.log('  ❌', ad, detay ? '— ' + detay : '');
  }
}

const TEST_WEBHOOK = 'https://discord.com/api/webhooks/123456789012345678/AbCdEfGhIjKlMnOpQrStUvWxYz1234567890';
// Aralık ayında America/New_York = EST (UTC-5)
const et = (isoLocal) => Date.parse(isoLocal + '-05:00');
const TEST_ANAHTAR_ONEK = 'test-dc-';

function testKayitTemizle() {
  discordKapat();
  const db = new DatabaseSync(path.join(config.dataDir, 'en_ucuz_nerede.db'));
  try {
    db.exec(`CREATE TABLE IF NOT EXISTS discord_gonderim (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tip TEXT NOT NULL,
      anahtar TEXT NOT NULL,
      marka TEXT,
      baslik TEXT,
      fiyat REAL,
      indirim REAL,
      gun TEXT NOT NULL,
      pencere TEXT NOT NULL,
      durum TEXT NOT NULL,
      hata TEXT,
      ts INTEGER NOT NULL
    )`);
    db.prepare("DELETE FROM discord_gonderim WHERE gun = '2026-12-08' OR anahtar LIKE 'test-dc-%' OR tip = 'kart'").run();
  } finally {
    db.close();
  }
}

const eskiAyar = getSettings();
testKayitTemizle();

const gercekFetch = globalThis.fetch;
const istekler = [];
globalThis.fetch = async (url, init = {}) => {
  if (String(url).startsWith('https://discord.com/api/webhooks/')) {
    istekler.push({ url: String(url), body: init.body });
    return {
      ok: true,
      status: 200,
      json: async () => ({ id: 'msg-dc-' + istekler.length }),
      text: async () => '{"id":"ok"}',
    };
  }
  throw new Error('Beklenmeyen fetch: ' + url);
};

try {
  console.log('\n1) 🔒 Webhook SSRF koruması ve maskeleme');
  kontrol('geçerli Discord webhook kabul edilir', discordWebhookGecerliMi(TEST_WEBHOOK));
  kontrol('localhost / harici URL reddedilir',
    !discordWebhookGecerliMi('http://127.0.0.1:3000/api/webhooks/123456789012345678/token12345678901234567890')
    && !discordWebhookGecerliMi('https://evil.example.com/api/webhooks/123456789012345678/token12345678901234567890'));
  const mask = discordWebhookMaskele(TEST_WEBHOOK);
  kontrol('maskeli webhook token sızdırmaz', mask.includes('1234') && !mask.includes('AbCdEfGh'));

  console.log('\n2) 🕒 ABD Doğu Saati (ET) yayın pencereleri');
  kontrol('5 pencere tanımlı', DISCORD_PENCERELERI.length === 5);
  const pGece = discordYayinPenceresi(et('2026-12-08T03:30:00'));
  const pSabah = discordYayinPenceresi(et('2026-12-08T10:00:00'));
  const pGunduz = discordYayinPenceresi(et('2026-12-08T14:00:00'));
  const pPrime = discordYayinPenceresi(et('2026-12-08T19:00:00'));
  const pGec = discordYayinPenceresi(et('2026-12-08T23:00:00'));

  kontrol('03:30 ET → gece_sessiz (izin:false)', pGece.kod === 'gece_sessiz' && pGece.izin === false);
  kontrol('10:00 ET → sabah_acilis (max:2)', pSabah.kod === 'sabah_acilis' && pSabah.izin === true);
  kontrol('14:00 ET → gunduz_takip + kampanyaSaati', pGunduz.kod === 'gunduz_takip' && pGunduz.kampanyaSaati === true);
  kontrol('19:00 ET → aksam_prime', pPrime.kod === 'aksam_prime' && pPrime.izin === true);
  kontrol('23:00 ET → gece_gec (sadeceGuclu)', pGec.kod === 'gece_gec' && pGec.sadeceGuclu === true);

  kontrol('03:30 ET gece gönderimi reddedilir',
    !discordSpamKontrolu({ anahtar: 'test-dc-1', indirim: 40, simdi: et('2026-12-08T03:30:00') }).uygun);
  kontrol('23:00 ET %18 reddedilir, %26 geçer',
    !discordSpamKontrolu({ anahtar: 'test-dc-1', indirim: 18, simdi: et('2026-12-08T23:00:00') }).uygun
    && discordSpamKontrolu({ anahtar: 'test-dc-1', indirim: 26, simdi: et('2026-12-08T23:00:00') }).uygun);

  console.log('\n3) 🛡️ Anti-spam: 60 dk soğuma, marka çeşitliliği, günde max 1 kampanya, kota');
  discordGonderimKaydet({
    tip: 'firsat',
    anahtar: TEST_ANAHTAR_ONEK + 'creality-k1c',
    marka: 'creality',
    baslik: 'Creality K1C',
    fiyat: 479,
    indirim: 22,
    ts: et('2026-12-08T09:00:00'),
  });
  const erken = discordSpamKontrolu({
    anahtar: TEST_ANAHTAR_ONEK + 'bambu-a1',
    marka: 'bambu lab',
    indirim: 20,
    simdi: et('2026-12-08T09:30:00'),
  });
  kontrol('30 dk sonraki gönderim 60 dk soğumaya takılır', !erken.uygun && /soğuma/.test(erken.neden || ''));

  const ayniMarka = discordSpamKontrolu({
    anahtar: TEST_ANAHTAR_ONEK + 'creality-ender3',
    marka: 'creality',
    indirim: 20,
    simdi: et('2026-12-08T10:15:00'),
  });
  kontrol('75 dk sonra aynı marka (creality) 3 sa kuralına takılır',
    !ayniMarka.uygun && /marka çeşitliliği/.test(ayniMarka.neden || ''));

  const farkliMarka = discordSpamKontrolu({
    anahtar: TEST_ANAHTAR_ONEK + 'bambu-a1',
    marka: 'bambu lab',
    indirim: 20,
    simdi: et('2026-12-08T10:15:00'),
  });
  kontrol('75 dk sonra farklı marka (bambu lab) geçer', farkliMarka.uygun === true);

  discordGonderimKaydet({
    tip: 'kampanya',
    anahtar: TEST_ANAHTAR_ONEK + 'kamp-longer',
    marka: 'longer',
    baslik: 'Longer Christmas Sale',
    ts: et('2026-12-08T12:30:00'),
  });
  const ikinciKamp = discordSpamKontrolu({
    tip: 'kampanya',
    anahtar: TEST_ANAHTAR_ONEK + 'kamp-elegoo',
    marka: 'elegoo',
    simdi: et('2026-12-08T14:30:00'),
  });
  kontrol('aynı gün 2. marka kampanyası reddedilir', !ikinciKamp.uygun && /max 1/.test(ikinciKamp.neden || ''));

  for (const [saat, ad, mrk] of [
    ['14:00:00', 'eSUN PLA+', 'esun'],
    ['17:15:00', 'ELEGOO Mars 5', 'elegoo'],
    ['19:15:00', 'Polymaker ABS', 'polymaker'],
    ['21:15:00', 'Anycubic Kobra 3', 'anycubic'],
  ]) {
    discordGonderimKaydet({
      tip: 'firsat',
      anahtar: TEST_ANAHTAR_ONEK + mrk,
      marka: mrk,
      baslik: ad,
      ts: et(`2026-12-08T${saat}`),
    });
  }
  const yedinci = discordSpamKontrolu({
    anahtar: TEST_ANAHTAR_ONEK + 'prusa-mk4',
    marka: 'prusa',
    indirim: 35,
    simdi: et('2026-12-08T22:30:00'),
    gunlukMax: 6,
  });
  kontrol('7. paylaşım günlük kotaya (6/6) takılır', !yedinci.uygun && /kotası/.test(yedinci.neden || ''));

  console.log('\n4) 🎨 Rich Embed & PNG Multipart Gönderim');
  const polyEmbed = discordFirsatEmbedOlustur({
    ad: 'PolyLite ABS 1kg',
    site: 'Polymaker US',
    siteId: 'polymaker_us',
    fiyat: 20,
    url: 'https://shop.polymaker.com/products/polylite-abs',
  });
  kontrol('Polymaker embedinde ERDALKESKIN kupon alanı ve $17 fiyat var',
    polyEmbed.fields.some((f) => /ERDALKESKIN/.test(f.value))
    && polyEmbed.fields.some((f) => /\$17\.00/.test(f.value)));

  const kampEmbed = discordKampanyaEmbedOlustur({
    marka: 'Longer',
    bolge: 'Global / EN',
    alt: 'Longer Christmas Sale — Up to $2048 Off',
    gorsel: '/kampanyalar/longer-christmas.jpg',
    url: 'https://longertechnologyhongkonglimited.pxf.io/c/8295867/4200208/52934',
  });
  kontrol('Kampanya embedi tam görsel URL ve altın renk taşır',
    kampEmbed.image?.url === 'https://baskihesap.tech/kampanyalar/longer-christmas.jpg'
    && kampEmbed.color === 0xF59E0B);

  // 1x1 şeffaf PNG base64
  const miniPng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
  istekler.length = 0;
  const rKart = await discordKartGonder({
    content: '📊 **Live 3D Board Test**',
    pngBase64: miniPng,
    dosyaAdi: 'board-test.png',
    webhookUrl: TEST_WEBHOOK,
  });
  kontrol('discordKartGonder FormData multipart PNG yükler',
    rKart.ok === true && rKart.yontem === 'multipart' && istekler.length === 1 && istekler[0].body instanceof FormData);

  console.log('\n5) 🌐 /en Footer Discord Davet Linki & Güvenlik');
  saveSettings({
    discord: {
      ...(eskiAyar.discord || {}),
      webhookUrl: TEST_WEBHOOK,
      davetUrl: 'https://discord.gg/baskihesap',
    },
  });
  const pub = kanallarPublicOzet();
  kontrol('kanallarPublicOzet yalnızca discordUrl döner (webhook sızmaz)',
    pub.discordUrl === 'https://discord.gg/baskihesap' && !JSON.stringify(pub).includes('webhooks'));
  const enFooter = footerHubHtml('en');
  kontrol('/en footer Discord davet bağlantısını içerir',
    enFooter.includes('https://discord.gg/baskihesap') && enFooter.includes('Join Live 3D Deals Discord'));

  console.log(`\nSonuç: ${gecti} geçti, ${kaldi} kaldı`);
  if (kaldi > 0) {
    console.error('Başarısız kontroller:', hatalar);
    process.exitCode = 1;
  }
} finally {
  globalThis.fetch = gercekFetch;
  saveSettings({ discord: eskiAyar.discord || {} });
  testKayitTemizle();
  discordKapat();
}
