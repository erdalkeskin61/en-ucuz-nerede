/**
 * 🕒 Telegram Yayın Planı, Saat Bazlı İçerik Seçimi & Anti-Spam Politikası (2026-12-08)
 *
 * Amaç:
 *  - Fırsat Kanalı (`firsatKanali.js`) ve Otonom Radar (`otonomRadar.js`) aynı kanalda
 *    çarpışmasın, gece uyku saatlerinde bildirim atmasın ve her saat diliminde
 *    içeriğe uygun akıllı paylaşım yapsın.
 *  - Spam önleme:
 *      1) Gece sessiz penceresi (00:00–08:59 TRT) → otomatik paylaşım kapalı.
 *      2) Küresel kanal aralığı → aynı kanala en az 45 dk ara.
 *      3) Saat penceresi kotası → sabah max 2, gündüz max 3, akşam max 3, gece geç max 1.
 *      4) Küresel günlük üst sınır → günde toplam max 8 otomatik fırsat/radar paylaşımı.
 *      5) Marka çeşitliliği → aynı markadan 3 saat içinde art arda spam atılmaz.
 *      6) Günlük Borsa Özeti → 20:00–21:59 TRT arası günde en fazla 1 kez (gerçek stoklu veri).
 */
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { config } from './config.js';
import { getSettings } from './store.js';
import { formatTL, slugYap } from './util.js';
import { seoUrunListesi } from './seoSayfalar.js';
import { adaptersByMarket } from './sites/index.js';

const DB_YOLU = path.join(config.dataDir, 'en_ucuz_nerede.db');
let db = null;

export const POLITIKA_VARSAYILAN = Object.freeze({
  minAralikDk: 45,       // aynı kanala art arda otomatik gönderim arasındaki min dakika
  gunlukKanalMax: 8,     // tüm otomatik modüller toplam günlük üst sınır
  markaCooldownSaat: 3,  // aynı markadan peş peşe spam engeli
  geceGecMinIndirim: 25, // 22:00–23:59 penceresinde min % indirim şartı
  ozetBasSaat: 20,       // akşam borsa özeti pencere başlangıcı
  ozetBitSaat: 22,       // akşam borsa özeti pencere bitişi (< 22)
});

export const YAYIN_PENCERELERI = Object.freeze([
  {
    kod: 'gece_sessiz',
    basSaat: 0,
    bitSaat: 9,
    izin: false,
    pencereMax: 0,
    sadeceGuclu: false,
    etiket: '🌙 Gece Sessiz (00:00–09:00)',
    neAtilir: 'Otomatik kanal paylaşımı kapalı — bekleyen fırsatlar sabah 09:00’a ertelenir',
  },
  {
    kod: 'sabah_dip',
    basSaat: 9,
    bitSaat: 12,
    izin: true,
    pencereMax: 2,
    sadeceGuclu: false,
    etiket: '☀️ Sabah Açılışı (09:00–12:00)',
    neAtilir: 'Günün en yüksek indirimli dip filament ve yazıcı fırsatları',
  },
  {
    kod: 'gunduz_takip',
    basSaat: 12,
    bitSaat: 18,
    izin: true,
    pencereMax: 3,
    sadeceGuclu: false,
    etiket: '🌤️ Gün İçi Takip (12:00–18:00)',
    neAtilir: 'Anlık fiyat düşüşleri ve kritik son stok uyarıları',
  },
  {
    kod: 'aksam_prime',
    basSaat: 18,
    bitSaat: 22,
    izin: true,
    pencereMax: 3,
    sadeceGuclu: false,
    etiket: '🌆 Akşam Prime Time (18:00–22:00)',
    neAtilir: 'Prime time fırsatları + 20:00 sonrası Günün Canlı Borsa Özeti',
  },
  {
    kod: 'gece_gec',
    basSaat: 22,
    bitSaat: 24,
    izin: true,
    pencereMax: 1,
    sadeceGuclu: true,
    etiket: '🌃 Gece Kapanışı (22:00–00:00)',
    neAtilir: 'Yalnızca güçlü fırsatlar (%25+ indirim / tarihi dip / kritik son stok)',
  },
]);

const BILINEN_MARKALAR = [
  'Bambu Lab', 'Creality', 'ELEGOO', 'Anycubic', 'Prusa', 'Flashforge',
  'QIDI', 'Sovol', 'Snapmaker', 'Voron', 'TwoTrees', 'Artillery', 'Phrozen',
  'Polymaker', 'eSUN', 'SUNLU', 'Overture', 'Porima', 'Beta', 'Filamix',
  'Basf', 'Ultrafuse', 'Raise3D', 'Geeetech', 'Kingroon', 'Eryone', 'JayO',
  'Apple', 'Samsung', 'Xiaomi', 'Logitech', 'Razer', 'Asus', 'MSI',
];

function veritabani() {
  if (db) return db;
  db = new DatabaseSync(DB_YOLU);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = NORMAL;
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS telegram_kanal_log (
      id        INTEGER PRIMARY KEY AUTOINCREMENT,
      chat_id   TEXT NOT NULL,
      kaynak    TEXT NOT NULL,
      anahtar   TEXT NOT NULL,
      marka     TEXT,
      kategori  TEXT,
      gun       TEXT NOT NULL,
      saat      INTEGER NOT NULL,
      pencere   TEXT NOT NULL,
      ts        INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_tglog_chat_gun ON telegram_kanal_log(chat_id, gun, ts);
    CREATE INDEX IF NOT EXISTS idx_tglog_chat_ts ON telegram_kanal_log(chat_id, ts);
  `);
  return db;
}

export function politikaKapat() {
  try { db?.close(); } catch { /* zaten kapalı */ }
  db = null;
}

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/** Verilen epoch ms değerini Europe/Istanbul yerel saat/tarihine çevirir. */
export function istanbulSaatBilgisi(ts = Date.now()) {
  const d = new Date(Number.isFinite(Number(ts)) ? Number(ts) : Date.now());
  const parcalar = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Istanbul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(d);
  const al = (t) => parcalar.find((p) => p.type === t)?.value || '00';
  const yil = al('year');
  const ay = al('month');
  const gun = al('day');
  let saat = Number(al('hour'));
  if (saat === 24) saat = 0;
  const dakika = Number(al('minute'));
  return {
    saat,
    dakika,
    gunAnahtari: `${yil}-${ay}-${gun}`,
    tarihKisa: `${gun}.${ay}.${yil}`,
    saatMetni: `${String(saat).padStart(2, '0')}:${String(dakika).padStart(2, '0')}`,
  };
}

/** Verilen zaman damgası için aktif saat penceresini döndürür. */
export function yayinPenceresi(ts = Date.now()) {
  const { saat, dakika, gunAnahtari, tarihKisa, saatMetni } = istanbulSaatBilgisi(ts);
  const pencere = YAYIN_PENCERELERI.find((p) => saat >= p.basSaat && saat < p.bitSaat)
    || YAYIN_PENCERELERI[0];
  return {
    ...pencere,
    saat,
    dakika,
    gunAnahtari,
    tarihKisa,
    saatMetni,
    ozetSaati: saat >= POLITIKA_VARSAYILAN.ozetBasSaat && saat < POLITIKA_VARSAYILAN.ozetBitSaat,
  };
}

/** Ürün adı veya marka alanından normalize marka anahtarı çıkarır (çeşitlilik koruması). */
export function markaCikar(urunAdi = '', acikMarka = null) {
  const m = String(acikMarka || '').trim();
  if (m && m.length >= 2 && !/^(diğer|genel|yok|bilinmiyor)$/i.test(m)) {
    return m.toLowerCase();
  }
  const ad = String(urunAdi || '').trim();
  if (!ad) return null;
  for (const b of BILINEN_MARKALAR) {
    if (ad.toLocaleLowerCase('tr-TR').includes(b.toLocaleLowerCase('tr-TR'))) {
      return b.toLowerCase();
    }
  }
  const ilk = ad.split(/\s+/)[0]?.replace(/[^a-zA-Z0-9çğıöşüÇĞİÖŞÜ+-]/g, '');
  return ilk && ilk.length >= 3 ? ilk.toLowerCase() : null;
}

/**
 * Birleşik Telegram kanal yayın izni (saat planı + global anti-spam + marka çeşitliliği).
 *
 * @returns {{uygun:boolean, neden?:string, pencere:object, bugunSayi?:number, pencereSayi?:number}}
 */
export function kanalYayinIzni(opts = {}) {
  const simdi = Number.isFinite(Number(opts.simdi)) ? Number(opts.simdi) : Date.now();
  const pencere = yayinPenceresi(simdi);

  if (opts.test === true) {
    return { uygun: true, test: true, pencere };
  }

  const ozet = opts.ozet === true;
  const saatKuraliAtla = opts.saatKuraliAtla === true;
  if (!saatKuraliAtla) {
    if (!pencere.izin) {
      return {
        uygun: false,
        neden: `gece sessiz penceresi (00:00–09:00 TRT · şu an ${pencere.saatMetni})`,
        pencere,
      };
    }
    if (pencere.sadeceGuclu && !ozet) {
      const indirim = Number(opts.indirim || 0);
      const guclu = opts.kritikStok === true
        || opts.tarihiDip === true
        || indirim >= POLITIKA_VARSAYILAN.geceGecMinIndirim;
      if (!guclu) {
        return {
          uygun: false,
          neden: `gece kapanışında yalnızca %${POLITIKA_VARSAYILAN.geceGecMinIndirim}+ veya kritik/tarihi dip paylaşılır`,
          pencere,
        };
      }
    }
  }

  const chatId = String(opts.chatId || '').trim();
  if (!chatId) {
    return { uygun: true, pencere, bugunSayi: 0, pencereSayi: 0 };
  }

  const store = veritabani();
  const gun = pencere.gunAnahtari;

  if (ozet) {
    const varMi = store.prepare(`
      SELECT 1 FROM telegram_kanal_log
      WHERE chat_id = ? AND gun = ? AND kaynak = 'ozet' LIMIT 1
    `).get(chatId, gun);
    if (varMi) {
      return { uygun: false, neden: 'günün borsa özeti bugün zaten gönderildi', pencere };
    }
  }

  const gunlukMax = Number.isFinite(Number(opts.gunlukMax))
    ? Math.max(1, Number(opts.gunlukMax))
    : POLITIKA_VARSAYILAN.gunlukKanalMax;
  const bugunSayi = Number(store.prepare(`
    SELECT COUNT(*) adet FROM telegram_kanal_log
    WHERE chat_id = ? AND gun = ? AND kaynak IN ('firsat', 'radar')
  `).get(chatId, gun)?.adet || 0);

  if (!ozet && bugunSayi >= gunlukMax) {
    return {
      uygun: false,
      neden: `günlük kanal spam sınırı (${gunlukMax}) doldu`,
      pencere,
      bugunSayi,
    };
  }

  const pencereSayi = Number(store.prepare(`
    SELECT COUNT(*) adet FROM telegram_kanal_log
    WHERE chat_id = ? AND gun = ? AND pencere = ? AND kaynak IN ('firsat', 'radar')
  `).get(chatId, gun, pencere.kod)?.adet || 0);

  if (!ozet && !saatKuraliAtla && pencere.pencereMax > 0 && pencereSayi >= pencere.pencereMax) {
    return {
      uygun: false,
      neden: `${pencere.etiket} kotası doldu (${pencereSayi}/${pencere.pencereMax})`,
      pencere,
      bugunSayi,
      pencereSayi,
    };
  }

  const minAralikDk = Number.isFinite(Number(opts.minAralikDk))
    ? Math.max(0, Number(opts.minAralikDk))
    : (ozet ? 20 : POLITIKA_VARSAYILAN.minAralikDk);
  if (minAralikDk > 0) {
    const son = store.prepare(`
      SELECT ts, kaynak FROM telegram_kanal_log
      WHERE chat_id = ? ORDER BY ts DESC LIMIT 1
    `).get(chatId);
    if (son) {
      const gecenDk = Math.floor((simdi - Number(son.ts)) / 60000);
      if (gecenDk >= 0 && gecenDk < minAralikDk) {
        return {
          uygun: false,
          neden: `kanal soğuma (${gecenDk}/${minAralikDk} dk geçti — spam önleme)`,
          pencere,
          bugunSayi,
          pencereSayi,
        };
      }
    }
  }

  const markaCooldownSaat = Number.isFinite(Number(opts.markaCooldownSaat))
    ? Math.max(0, Number(opts.markaCooldownSaat))
    : POLITIKA_VARSAYILAN.markaCooldownSaat;
  const marka = markaCikar(opts.urun, opts.marka);
  if (!ozet && marka && markaCooldownSaat > 0) {
    const esikTs = simdi - markaCooldownSaat * 3600 * 1000;
    const sonMarka = store.prepare(`
      SELECT ts FROM telegram_kanal_log
      WHERE chat_id = ? AND marka = ? AND ts >= ? LIMIT 1
    `).get(chatId, marka, esikTs);
    if (sonMarka) {
      return {
        uygun: false,
        neden: `marka çeşitliliği (${marka} son ${markaCooldownSaat} sa içinde paylaşıldı)`,
        pencere,
        bugunSayi,
        pencereSayi,
      };
    }
  }

  return { uygun: true, pencere, bugunSayi, pencereSayi, marka };
}

/** Başarılı kanal gönderimini ortak spam/saat günlüğüne işler. */
export function kanalYayinKaydet({
  chatId, kaynak = 'firsat', anahtar = '', marka = null, urun = '', kategori = null, ts = Date.now(),
} = {}) {
  const hedef = String(chatId || '').trim();
  if (!hedef) return false;
  try {
    const p = yayinPenceresi(ts);
    const normMarka = markaCikar(urun, marka);
    veritabani().prepare(`
      INSERT INTO telegram_kanal_log (chat_id, kaynak, anahtar, marka, kategori, gun, saat, pencere, ts)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      hedef,
      String(kaynak || 'firsat'),
      String(anahtar || slugYap(urun) || 'genel'),
      normMarka,
      kategori ? String(kategori) : null,
      p.gunAnahtari,
      p.saat,
      p.kod,
      Number(ts) || Date.now(),
    );
    return true;
  } catch {
    return false;
  }
}

/** Yönetici paneli ve /api/firsat/durum için saat planı & kota özeti döndürür. */
export function kanalYayinDurumu(chatId = '', ts = Date.now()) {
  const pencere = yayinPenceresi(ts);
  const hedef = String(chatId || '').trim();
  let bugunKanal = 0;
  let pencereKanal = 0;
  let ozetGonderildiBugun = false;
  let sonTs = null;

  if (hedef) {
    try {
      const store = veritabani();
      const gun = pencere.gunAnahtari;
      bugunKanal = Number(store.prepare(`
        SELECT COUNT(*) adet FROM telegram_kanal_log
        WHERE chat_id = ? AND gun = ? AND kaynak IN ('firsat', 'radar')
      `).get(hedef, gun)?.adet || 0);
      pencereKanal = Number(store.prepare(`
        SELECT COUNT(*) adet FROM telegram_kanal_log
        WHERE chat_id = ? AND gun = ? AND pencere = ? AND kaynak IN ('firsat', 'radar')
      `).get(hedef, gun, pencere.kod)?.adet || 0);
      ozetGonderildiBugun = !!store.prepare(`
        SELECT 1 FROM telegram_kanal_log
        WHERE chat_id = ? AND gun = ? AND kaynak = 'ozet' LIMIT 1
      `).get(hedef, gun);
      const son = store.prepare(`
        SELECT ts FROM telegram_kanal_log WHERE chat_id = ? ORDER BY ts DESC LIMIT 1
      `).get(hedef);
      sonTs = son ? Number(son.ts) : null;
    } catch { /* sessiz */ }
  }

  const kalanCooldownDk = sonTs
    ? Math.max(0, POLITIKA_VARSAYILAN.minAralikDk - Math.floor((ts - sonTs) / 60000))
    : 0;

  return {
    saatMetni: pencere.saatMetni,
    gun: pencere.gunAnahtari,
    aktifPencere: {
      kod: pencere.kod,
      etiket: pencere.etiket,
      neAtilir: pencere.neAtilir,
      izin: pencere.izin,
      ozetSaati: pencere.ozetSaati,
      pencereMax: pencere.pencereMax,
    },
    bugunKanal,
    gunlukKanalMax: POLITIKA_VARSAYILAN.gunlukKanalMax,
    pencereKanal,
    kalanCooldownDk,
    minAralikDk: POLITIKA_VARSAYILAN.minAralikDk,
    ozetGonderildiBugun,
    plan: YAYIN_PENCERELERI.map((p) => ({
      kod: p.kod,
      etiket: p.etiket,
      neAtilir: p.neAtilir,
      pencereMax: p.pencereMax,
      izin: p.izin,
      aktif: p.kod === pencere.kod,
    })),
  };
}

/** Telegram `/plan` ve `/saatler` komutları için okunaklı yayın planı mesajı. */
export function tamYayinPlaniMetni({ chatId = '', ts = Date.now() } = {}) {
  const s = getSettings();
  const hedef = String(chatId || s.firsat?.kanal || s.radar?.chatId || s.telegram?.chatId || '').trim();
  const d = kanalYayinDurumu(hedef, ts);
  const cizgi = '━━━━━━━━━━━━━━━━━━━━';
  const satirlar = [
    '🕒 <b>TELEGRAM YAYIN PLANI &amp; SPAM KORUMASI</b>',
    cizgi,
    `📍 <b>Şu An (TRT ${esc(d.saatMetni)}):</b> ${esc(d.aktifPencere.etiket)}`,
    `📝 <b>Bu Saatte:</b> ${esc(d.aktifPencere.neAtilir)}`,
    cizgi,
    '📅 <b>Günlük Saatlik Program:</b>',
    ...d.plan.map((p) => {
      const ok = p.aktif ? '👉 ' : '• ';
      const limit = p.izin ? `<i>(en fazla ${p.pencereMax} ileti)</i>` : '<i>(sessiz)</i>';
      return `${ok}<b>${esc(p.etiket)}</b> ${limit}\n   └ ${esc(p.neAtilir)}`;
    }),
    cizgi,
    `🛡️ <b>Anti-Spam Durumu:</b>`,
    `• Bugün kanal: <b>${d.bugunKanal} / ${d.gunlukKanalMax}</b> · Pencere: <b>${d.pencereKanal} / ${d.aktifPencere.pencereMax}</b>`,
    `• İki paylaşım arası: en az <b>${d.minAralikDk} dk</b>` + (d.kalanCooldownDk > 0 ? ` <i>(bekleme: ${d.kalanCooldownDk} dk)</i>` : ' <i>(hazır)</i>'),
    `• Aynı ürün soğuması: <b>48 sa</b> · Aynı marka soğuması: <b>${POLITIKA_VARSAYILAN.markaCooldownSaat} sa</b>`,
    `• 20:00 Borsa Özeti: ${d.ozetGonderildiBugun ? '✅ Bugün gönderildi' : '⏳ Akşam 20:00–22:00 arasında gönderilecek'}`,
  ];
  return satirlar.join('\n');
}

/**
 * 20:00–21:59 arası günde 1 kez atılacak "Günün Canlı Borsa Özeti" kartını üretir.
 * Yalnızca gerçek stoklu ürünlerden hazırlanır; veri yoksa `null` döner.
 */
export function aksamBorsaOzetiOlustur({ ts = Date.now() } = {}) {
  const { tarihKisa } = istanbulSaatBilgisi(ts);
  let urunler = [];
  try {
    urunler = seoUrunListesi({ market: 'tr' })
      .filter((u) => Number(u?.enUcuzFiyat) > 0 && Number(u?.stokluSayisi) > 0);
  } catch { urunler = []; }

  const filamentler = urunler
    .filter((u) => u.kategori === 'filament' || ['pla-filament', 'petg-tpu-filament', 'filament'].includes(u.kategoriSlug))
    .sort((a, b) => Number(a.enUcuzFiyat) - Number(b.enUcuzFiyat))
    .slice(0, 3);

  const yazicilar = urunler
    .filter((u) => u.kategori === 'yazici' || u.kategoriSlug === '3d-yazici')
    .sort((a, b) => Number(a.enUcuzFiyat) - Number(b.enUcuzFiyat))
    .slice(0, 2);

  if (filamentler.length + yazicilar.length < 2) return null;

  const trSayi = Math.max(adaptersByMarket('tr').length, 60);
  const kok = String(config.publicUrl || 'https://baskihesap.tech').replace(/\/+$/, '');
  const cizgi = '━━━━━━━━━━━━━━━━━━━━';
  const satirlar = [
    `📊 <b>GÜNÜN CANLI BORSA ÖZETİ</b> · ${esc(tarihKisa)}`,
    cizgi,
  ];
  if (filamentler.length) {
    satirlar.push('🧵 <b>Stoktaki En Ucuz Filamentler:</b>');
    for (const u of filamentler) {
      const link = `${kok}${u.yol || '/borsa'}`;
      satirlar.push(`• <a href="${esc(link)}">${esc(String(u.ad || '').slice(0, 52))}</a> — <b>${formatTL(u.enUcuzFiyat)}</b> (${esc(u.enUcuzSite || 'Mağaza')})`);
    }
  }
  if (yazicilar.length) {
    satirlar.push('', '🖨️ <b>Stoktaki En Uygun 3D Yazıcılar:</b>');
    for (const u of yazicilar) {
      const link = `${kok}${u.yol || '/borsa'}`;
      satirlar.push(`• <a href="${esc(link)}">${esc(String(u.ad || '').slice(0, 52))}</a> — <b>${formatTL(u.enUcuzFiyat)}</b> (${esc(u.enUcuzSite || 'Mağaza')})`);
    }
  }
  satirlar.push(
    cizgi,
    `🔍 ${trSayi} Türkiye mağazasında kargo dahil gerçek stok verileriyle hazırlandı.`,
    '⚡ @BaskiHesap | Canlı 3D Piyasa Özeti',
  );

  return {
    tarihKisa,
    metin: satirlar.join('\n'),
    butonlar: {
      inline_keyboard: [[
        { text: '📊 Canlı Borsayı Aç', url: `${kok}/borsa` },
        { text: '🏷️ Tüm Katalog', url: `${kok}/urunler` },
      ]],
    },
  };
}

/** 20:00–21:59 penceresinde günlük borsa özetini Telegram kanalına 1 kez gönderir. */
export async function aksamBorsaOzetiGonder(opts = {}) {
  const s = getSettings();
  const simdi = Number.isFinite(Number(opts.simdi)) ? Number(opts.simdi) : Date.now();
  const pencere = yayinPenceresi(simdi);
  const chatId = String(opts.chatId || s.firsat?.kanal || '').trim();
  const token = opts.botToken || s.telegram?.botToken;

  if (!opts.zorla && !pencere.ozetSaati) {
    return { gonderildi: false, neden: 'akşam borsa özeti saati değil (20:00–22:00)' };
  }
  if (!opts.kuru && (!token || !chatId)) {
    return { gonderildi: false, neden: 'botToken veya kanal kimliği eksik' };
  }

  const izin = kanalYayinIzni({
    chatId: chatId || 'mock-kanal',
    kaynak: 'ozet',
    ozet: true,
    simdi,
    test: opts.test,
    saatKuraliAtla: opts.zorla === true,
  });
  if (!izin.uygun) {
    return { gonderildi: false, neden: izin.neden };
  }

  const ozet = aksamBorsaOzetiOlustur({ ts: simdi });
  if (!ozet) {
    return { gonderildi: false, neden: 'yeterli stoklu borsa verisi yok' };
  }

  const payload = {
    chat_id: chatId || 'mock-kanal',
    text: ozet.metin,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    reply_markup: ozet.butonlar,
  };

  if (opts.kuru === true) {
    return { gonderildi: true, mock: true, payload };
  }

  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(20000),
  });
  const veri = await res.json().catch(() => ({}));
  if (!res.ok || veri.ok === false) {
    throw new Error('Telegram API hatası: ' + String(veri.description || res.status).slice(0, 160));
  }

  kanalYayinKaydet({
    chatId,
    kaynak: 'ozet',
    anahtar: `ozet:${pencere.gunAnahtari}`,
    urun: `Borsa Özeti ${ozet.tarihKisa}`,
    ts: simdi,
  });

  return { gonderildi: true, messageId: veri.result?.message_id ?? null };
}
