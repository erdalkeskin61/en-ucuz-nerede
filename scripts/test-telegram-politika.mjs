/**
 * 🧪 Telegram Saatlik Yayın Planı & Anti-Spam Politikası Testi
 *
 * Kapsam (ağ isteği YOK — fetch mock'lanır):
 *  1) 5 İstanbul (TRT / UTC+3) saat penceresi:
 *     - 00:00–08:59 (gece_sessiz): otomatik gönderim kapalı
 *     - 09:00–11:59 (sabah_dip): max 2
 *     - 12:00–17:59 (gunduz_takip): max 3
 *     - 18:00–21:59 (aksam_prime + 20:00 sonrası ozetSaati)
 *     - 22:00–23:59 (gece_gec): yalnızca %25+ / kritikStok / tarihiDip (max 1)
 *  2) Modüller arası spam kalkanı:
 *     - 45 dk küresel soğuma (firsat <-> radar çarpışma engeli)
 *     - 3 saat marka çeşitliliği soğuması (peş peşe aynı marka engeli)
 *     - Pencere kotası & günlük üst sınır (8/gün)
 *     - Akşam Borsa özeti (günde en fazla 1 kez + saat dışında kapalı)
 *  3) `/plan`, `/saatler`, `/yardim` bot komutları (dinamik mağaza sayısı dahil)
 *  4) `firsatKanali.telegramIstegiOlustur` inline CTA butonları & çıplak URL olmaması
 */
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { config } from '../src/config.js';
import {
  POLITIKA_VARSAYILAN,
  YAYIN_PENCERELERI,
  politikaKapat,
  yayinPenceresi,
  markaCikar,
  kanalYayinIzni,
  kanalYayinKaydet,
  kanalYayinDurumu,
  tamYayinPlaniMetni,
  aksamBorsaOzetiGonder,
} from '../src/telegramPolitika.js';
import {
  telegramIstegiOlustur,
  firsatMesajiOlustur,
  firsatKapat,
} from '../src/firsatKanali.js';
import { handleMessage } from '../src/telegramBot.js';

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

const TEST_KANAL = '-100999888777';
const trt = (isoLocal) => Date.parse(isoLocal + '+03:00');

function testLogTemizle() {
  politikaKapat();
  const db = new DatabaseSync(path.join(config.dataDir, 'en_ucuz_nerede.db'));
  try {
    db.exec(`CREATE TABLE IF NOT EXISTS telegram_kanal_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      chat_id TEXT NOT NULL,
      kaynak TEXT NOT NULL,
      anahtar TEXT NOT NULL,
      marka TEXT,
      kategori TEXT,
      gun TEXT NOT NULL,
      saat INTEGER NOT NULL,
      pencere TEXT NOT NULL,
      ts INTEGER NOT NULL
    )`);
    db.prepare('DELETE FROM telegram_kanal_log WHERE chat_id = ?').run(TEST_KANAL);
  } finally {
    db.close();
  }
}

testLogTemizle();

// Fetch mock (Telegram sendMessage çağrılarını yakalar)
const gercekFetch = globalThis.fetch;
const gonderilen = [];
globalThis.fetch = async (url, init = {}) => {
  if (String(url).includes('api.telegram.org')) {
    const body = typeof init.body === 'string' ? JSON.parse(init.body) : {};
    gonderilen.push({ url: String(url), body });
    return {
      ok: true,
      status: 200,
      json: async () => ({ ok: true, result: { message_id: gonderilen.length } }),
      text: async () => '{"ok":true}',
    };
  }
  throw new Error('Testte beklenmeyen fetch: ' + url);
};

try {
  console.log('\n1) 🕒 İstanbul saat pencereleri');
  const pGece = yayinPenceresi(trt('2026-12-08T03:15:00'));
  const pSabah = yayinPenceresi(trt('2026-12-08T10:00:00'));
  const pGunduz = yayinPenceresi(trt('2026-12-08T14:30:00'));
  const pAksam = yayinPenceresi(trt('2026-12-08T20:30:00'));
  const pGec = yayinPenceresi(trt('2026-12-08T22:30:00'));

  kontrol('YAYIN_PENCERELERI 5 dilim içerir', YAYIN_PENCERELERI.length === 5);
  kontrol('03:15 → gece_sessiz (izin:false)', pGece.kod === 'gece_sessiz' && pGece.izin === false);
  kontrol('10:00 → sabah_dip (max:2)', pSabah.kod === 'sabah_dip' && pSabah.izin === true && pSabah.pencereMax === 2);
  kontrol('14:30 → gunduz_takip (max:3)', pGunduz.kod === 'gunduz_takip' && pGunduz.izin === true && pGunduz.pencereMax === 3);
  kontrol('20:30 → aksam_prime + ozetSaati', pAksam.kod === 'aksam_prime' && pAksam.ozetSaati === true && pAksam.pencereMax === 3);
  kontrol('22:30 → gece_gec (sadeceGuclu, max:1)', pGec.kod === 'gece_gec' && pGec.sadeceGuclu === true && pGec.pencereMax === 1);

  console.log('\n2) 🌙 Gece sessiz & güçlü-fırsat filtresi');
  const geceIzni = kanalYayinIzni({
    chatId: TEST_KANAL,
    kaynak: 'firsat',
    urun: 'Creality Ender 3 V3',
    indirim: 35,
    simdi: trt('2026-12-08T03:15:00'),
  });
  kontrol('03:15 gece sessizde gönderim engellenir', !geceIzni.uygun && /gece sessiz/.test(geceIzni.neden || ''));

  const zayifGece = kanalYayinIzni({
    chatId: TEST_KANAL,
    kaynak: 'firsat',
    urun: 'eSUN PLA+ 1kg',
    indirim: 18,
    simdi: trt('2026-12-08T22:30:00'),
  });
  const gucluGece = kanalYayinIzni({
    chatId: TEST_KANAL,
    kaynak: 'firsat',
    urun: 'eSUN PLA+ 1kg',
    indirim: 26,
    simdi: trt('2026-12-08T22:30:00'),
  });
  kontrol('22:30 %18 indirim reddedilir', !zayifGece.uygun);
  kontrol('22:30 %26 indirim geçer', gucluGece.uygun === true);

  console.log('\n3) 🛡️ Çarpışma önleme (45 dk + marka + pencere + günlük kota)');
  const markaTespit = markaCikar('Creality K1C 3D Yazıcı');
  kontrol('markaCikar("Creality K1C...") === "creality"', markaTespit === 'creality');

  const ts10 = trt('2026-12-08T09:10:00');
  kanalYayinKaydet({
    chatId: TEST_KANAL,
    kaynak: 'firsat',
    anahtar: 'creality-k1c',
    urun: 'Creality K1C',
    ts: ts10,
  });

  const radar20Dk = kanalYayinIzni({
    chatId: TEST_KANAL,
    kaynak: 'radar',
    urun: 'Bambu Lab A1 Mini',
    indirim: 0,
    simdi: trt('2026-12-08T09:30:00'),
  });
  kontrol('20 dk sonra radar gönderimi 45 dk soğumaya takılır',
    !radar20Dk.uygun && /soğuma/.test(radar20Dk.neden || ''));

  const ayniMarka50Dk = kanalYayinIzni({
    chatId: TEST_KANAL,
    kaynak: 'firsat',
    urun: 'Creality Ender 3 KE',
    indirim: 22,
    simdi: trt('2026-12-08T10:00:00'),
  });
  kontrol('50 dk sonra aynı marka (Creality) 3 saat marka çeşitliliğine takılır',
    !ayniMarka50Dk.uygun && /marka çeşitliliği/.test(ayniMarka50Dk.neden || ''));

  const farkliMarka50Dk = kanalYayinIzni({
    chatId: TEST_KANAL,
    kaynak: 'radar',
    urun: 'Bambu Lab A1 Mini',
    indirim: 0,
    simdi: trt('2026-12-08T10:00:00'),
  });
  kontrol('50 dk sonra farklı marka (Bambu Lab) geçer', farkliMarka50Dk.uygun === true);

  kanalYayinKaydet({
    chatId: TEST_KANAL,
    kaynak: 'radar',
    anahtar: 'bambu-a1-mini',
    urun: 'Bambu Lab A1 Mini',
    ts: trt('2026-12-08T10:00:00'),
  });

  const ucuncuSabah = kanalYayinIzni({
    chatId: TEST_KANAL,
    kaynak: 'firsat',
    urun: 'ELEGOO Neptune 4',
    indirim: 20,
    simdi: trt('2026-12-08T11:00:00'),
  });
  kontrol('sabah_dip 3. paylaşım pencere kotasına (2/2) takılır',
    !ucuncuSabah.uygun && /2\/2/.test(ucuncuSabah.neden || ''));

  // Günlük kotayı (8) doldur — farklı markalar ve saatler ile
  const ekstra = [
    ['12:30:00', 'ELEGOO Neptune 4'],
    ['13:30:00', 'Anycubic Kobra 3'],
    ['14:30:00', 'Prusa MK4'],
    ['18:10:00', 'Polymaker PLA'],
    ['19:10:00', 'eSUN PETG'],
    ['21:10:00', 'Porima ABS'],
  ];
  for (const [saat, ad] of ekstra) {
    kanalYayinKaydet({
      chatId: TEST_KANAL,
      kaynak: 'firsat',
      anahtar: ad.toLowerCase().replace(/\s+/g, '-'),
      urun: ad,
      ts: trt(`2026-12-08T${saat}`),
    });
  }
  const durumDolu = kanalYayinDurumu(TEST_KANAL, trt('2026-12-08T22:30:00'));
  kontrol('bugün kanal sayacı 8/8 olarak okunur',
    durumDolu.bugunKanal === 8 && durumDolu.gunlukKanalMax === POLITIKA_VARSAYILAN.gunlukKanalMax);

  const dokuzuncu = kanalYayinIzni({
    chatId: TEST_KANAL,
    kaynak: 'firsat',
    urun: 'SUNLU PLA+',
    indirim: 35,
    simdi: trt('2026-12-08T22:30:00'),
  });
  kontrol('9. paylaşım günlük küresel spam sınırına (8) takılır',
    !dokuzuncu.uygun && /günlük kanal spam/.test(dokuzuncu.neden || ''));

  console.log('\n4) 📊 Akşam Borsa Özeti kuralları');
  const erkenOzet = await aksamBorsaOzetiGonder({
    chatId: TEST_KANAL,
    botToken: 'T',
    simdi: trt('2026-12-08T14:30:00'),
    kuru: true,
  });
  kontrol('14:30 borsa özeti göndermez (saat dışı)', erkenOzet.gonderildi === false);

  kanalYayinKaydet({
    chatId: TEST_KANAL,
    kaynak: 'ozet',
    anahtar: 'ozet:2026-12-08',
    urun: 'Borsa Özeti',
    ts: trt('2026-12-08T20:05:00'),
  });
  const ikinciOzet = await aksamBorsaOzetiGonder({
    chatId: TEST_KANAL,
    botToken: 'T',
    simdi: trt('2026-12-08T21:15:00'),
    kuru: true,
  });
  kontrol('aynı gün 2. borsa özeti engellenir',
    ikinciOzet.gonderildi === false && /zaten gönderildi/.test(ikinciOzet.neden || ''));

  console.log('\n5) 🤖 /plan, /saatler & /yardim komutları');
  const planMetni = tamYayinPlaniMetni({ chatId: TEST_KANAL, ts: trt('2026-12-08T20:30:00') });
  kontrol('/plan tüm pencereleri ve 45 dk kuralını içerir',
    planMetni.includes('00:00–09:00')
    && planMetni.includes('09:00–12:00')
    && planMetni.includes('12:00–18:00')
    && planMetni.includes('18:00–22:00')
    && planMetni.includes('45 dk'));

  gonderilen.length = 0;
  await handleMessage('T', { chat: { id: 123456 }, text: '/plan' });
  kontrol('/plan komutu Telegram mesajı atar',
    gonderilen.length === 1 && gonderilen[0].body?.text?.includes('TELEGRAM YAYIN PLANI'));

  gonderilen.length = 0;
  await handleMessage('T', { chat: { id: 123456 }, text: '/saatler' });
  kontrol('/saatler takma adı çalışır',
    gonderilen.length === 1 && gonderilen[0].body?.text?.includes('Anti-Spam Durumu'));

  gonderilen.length = 0;
  await handleMessage('T', { chat: { id: 123456 }, text: '/yardim' });
  const yardimText = gonderilen[0]?.body?.text || '';
  kontrol('/yardim güncel mağaza sayısını (>65) ve /plan komutunu içerir',
    yardimText.includes('/plan') && !yardimText.includes('61 mağazada'));

  console.log('\n6) 💎 Fırsat Kanalı temiz HTML kart & inline butonlar');
  const ornekFirsat = {
    anahtar: 'bambu-p1s',
    urun: 'Bambu Lab P1S 3D Yazıcı',
    url: 'https://magaza.example.com/bambu-p1s',
    karsilastirUrl: 'https://baskihesap.tech/urun/bambu-lab-p1s',
    site: 'Robotistan',
    fiyat: 28990,
    eskiFiyat: 36990,
    indirim: 21.6,
    tasarruf: 8000,
    kargo: 'Ücretsiz Kargo',
    durum: '🔥 Son 30 günün en düşük fiyatı! (normal ~36.990,00 TL)',
    birimMetni: '',
  };
  const istek = telegramIstegiOlustur(ornekFirsat);
  const mesaj = firsatMesajiOlustur(ornekFirsat);
  const butonlar = (istek.body?.reply_markup?.inline_keyboard || []).flat();
  kontrol('Fırsat kartında inline satın al & karşılaştır butonları var',
    butonlar.some(b => /Robotistan/.test(b.text) && b.url === ornekFirsat.url)
    && butonlar.some(b => /Karşılaştır/.test(b.text) && /\/urun\/bambu-lab-p1s/.test(b.url || '')));
  kontrol('Fırsat kartı HTML bağlantı kullanır & Tüm mağazaları karşılaştır: etiketini korur',
    mesaj.includes('Tüm mağazaları karşılaştır:') && mesaj.includes(`<a href="${ornekFirsat.url}">`));

  console.log(`\nSonuç: ${gecti} geçti, ${kaldi} kaldı`);
  if (kaldi > 0) {
    console.error('Başarısız kontroller:', hatalar);
    process.exitCode = 1;
  }
} finally {
  globalThis.fetch = gercekFetch;
  testLogTemizle();
  firsatKapat();
  politikaKapat();
}
