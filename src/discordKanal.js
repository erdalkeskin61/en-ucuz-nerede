/**
 * 🎮 Global Discord Fırsat & Kampanya Kanalı (US / EU Webhook — 2026-12-08)
 *
 * Amaç:
 *  - ABD & Avrupa 3D baskı topluluklarına yönelik kendi Discord sunucuna
 *    otomatik, saatli ve spamsız dip fiyat + resmî marka kampanyası paylaşır.
 *  - `/borsa-kart.html` stüdyosundan tek tıkla PNG görsel + metin göndermeyi destekler.
 *
 * Güvenlik & Anti-Spam:
 *  - Yalnızca doğrulanmış `https://discord.com/api/webhooks/...` adreslerine çıkış (SSRF koruması).
 *  - Webhook URL'leri dışa veya log'lara tam hâliyle yazılmaz (`discordWebhookMaskele`).
 *  - ABD Doğu Saati (America/New_York, ET) yayın planı: gece 00:00–07:59 ET sessiz.
 *  - Ardışık otomatik paylaşımlar arası en az 60 dk bekleme, günde max 6 ileti,
 *    aynı ürün 48 sa, aynı marka 3 sa, aynı marka kampanyası 24 sa (günde max 1 kampanya).
 */
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { config } from './config.js';
import { getSettings } from './store.js';
import { slugYap } from './util.js';
import { globalVitrinVerisi } from './seoSayfalar.js';
import { aktifKampanyaSloti } from './kampanyalar.js';
import { markaCikar } from './telegramPolitika.js';

const DB_YOLU = path.join(config.dataDir, 'en_ucuz_nerede.db');
const WEBHOOK_RE = /^https:\/\/(?:(?:ptb|canary)\.)?discord(?:app)?\.com\/api\/webhooks\/\d{15,25}\/[A-Za-z0-9_-]{20,140}(?:\?[^\s]{0,60})?$/i;

export const DISCORD_VARSAYILAN = Object.freeze({
  enabled: false,
  webhookUrl: '',
  borsaWebhookUrl: '',
  kampanyaWebhookUrl: '',
  davetUrl: '',
  minIndirim: 15,
  gunlukMax: 6,
  saatAraligi: 3,
  market: 'us',
  minAralikDk: 60,
  urunCooldownSaat: 48,
  markaCooldownSaat: 3,
  kampanyaCooldownSaat: 24,
  geceGecMinIndirim: 25,
});

export const DISCORD_PENCERELERI = Object.freeze([
  {
    kod: 'gece_sessiz',
    basSaat: 0,
    bitSaat: 8,
    izin: false,
    pencereMax: 0,
    sadeceGuclu: false,
    kampanyaSaati: false,
    etiket: '🌙 Gece Sessiz (00:00–08:00 ET)',
    neAtilir: 'ABD uyku saatleri — otomatik Discord yayını kapalı',
  },
  {
    kod: 'sabah_acilis',
    basSaat: 8,
    bitSaat: 12,
    izin: true,
    pencereMax: 2,
    sadeceGuclu: false,
    kampanyaSaati: false,
    etiket: '☀️ Sabah Açılışı (08:00–12:00 ET)',
    neAtilir: 'US / EU stoktaki en ucuz dip filament ve 3D yazıcı fırsatları',
  },
  {
    kod: 'gunduz_takip',
    basSaat: 12,
    bitSaat: 17,
    izin: true,
    pencereMax: 2,
    sadeceGuclu: false,
    kampanyaSaati: true,
    etiket: '🌤️ Gün İçi + Kampanya (12:00–17:00 ET)',
    neAtilir: 'Canlı fiyat düşüşleri ve günde 1 kez resmî marka kampanyası',
  },
  {
    kod: 'aksam_prime',
    basSaat: 17,
    bitSaat: 22,
    izin: true,
    pencereMax: 2,
    sadeceGuclu: false,
    kampanyaSaati: true,
    etiket: '🌆 Akşam Prime Time (17:00–22:00 ET)',
    neAtilir: 'En aktif US/EU akşam saatleri — doğrulanmış dip fırsatlar',
  },
  {
    kod: 'gece_gec',
    basSaat: 22,
    bitSaat: 24,
    izin: true,
    pencereMax: 1,
    sadeceGuclu: true,
    kampanyaSaati: false,
    etiket: '🌃 Gece Kapanışı (22:00–00:00 ET)',
    neAtilir: 'Yalnızca güçlü fırsatlar (%25+ gerçek indirim)',
  },
]);

let db = null;
let zamanlayici = null;
let ilkTurZamanlayici = null;
let calisiyor = false;
let sonCalisma = null;

export function discordKapat() {
  discordZamanlayiciDurdur();
  try { db?.close(); } catch { /* kapalı */ }
  db = null;
}

function veritabani() {
  if (db) return db;
  db = new DatabaseSync(DB_YOLU);
  db.exec(`
    CREATE TABLE IF NOT EXISTS discord_gonderim (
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
    );
    CREATE INDEX IF NOT EXISTS idx_discord_gonderim_gun ON discord_gonderim (gun, durum);
    CREATE INDEX IF NOT EXISTS idx_discord_gonderim_anahtar ON discord_gonderim (anahtar, ts DESC);
  `);
  return db;
}

export function discordWebhookGecerliMi(url) {
  return WEBHOOK_RE.test(String(url || '').trim());
}

export function discordWebhookMaskele(url) {
  const s = String(url || '').trim();
  if (!s) return '';
  const m = s.match(/^(https:\/\/[^/]+\/api\/webhooks\/\d{4})\d*(\/).+$/i);
  if (!m) return '••••';
  return `${m[1]}…${m[2]}••••••••`;
}

/** America/New_York (ET) saat, dakika ve gün anahtarı. */
export function discordSaatBilgisi(ts = Date.now()) {
  const d = new Date(Number(ts) || Date.now());
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/New_York',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(d);
    const al = (t) => parts.find((p) => p.type === t)?.value || '00';
    const yil = al('year');
    const ay = al('month');
    const gun = al('day');
    const saat = Number(al('hour')) % 24;
    const dakika = Number(al('minute')) % 60;
    return {
      saat,
      dakika,
      gunAnahtari: `${yil}-${ay}-${gun}`,
      saatMetni: `${String(saat).padStart(2, '0')}:${String(dakika).padStart(2, '0')}`,
    };
  } catch {
    const et = new Date(d.getTime() - 5 * 3600 * 1000);
    const saat = et.getUTCHours();
    const dakika = et.getUTCMinutes();
    return {
      saat,
      dakika,
      gunAnahtari: et.toISOString().slice(0, 10),
      saatMetni: `${String(saat).padStart(2, '0')}:${String(dakika).padStart(2, '0')}`,
    };
  }
}

export function discordYayinPenceresi(ts = Date.now()) {
  const bilgi = discordSaatBilgisi(ts);
  const p = DISCORD_PENCERELERI.find((x) => bilgi.saat >= x.basSaat && bilgi.saat < x.bitSaat)
    || DISCORD_PENCERELERI[0];
  return { ...p, ...bilgi };
}

export function discordAyar(override = null) {
  const ham = override || getSettings().discord || {};
  const v = DISCORD_VARSAYILAN;
  const sayi = (x, def, min, max) => {
    const n = Number(x);
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def;
  };
  return {
    enabled: ham.enabled === true,
    webhookUrl: String(ham.webhookUrl || '').trim(),
    borsaWebhookUrl: String(ham.borsaWebhookUrl || '').trim(),
    kampanyaWebhookUrl: String(ham.kampanyaWebhookUrl || '').trim(),
    davetUrl: String(ham.davetUrl || '').trim(),
    minIndirim: sayi(ham.minIndirim, v.minIndirim, 5, 90),
    gunlukMax: Math.round(sayi(ham.gunlukMax, v.gunlukMax, 1, 20)),
    saatAraligi: sayi(ham.saatAraligi, v.saatAraligi, 1, 24),
    market: ['us', 'eu'].includes(String(ham.market || '').toLowerCase()) ? String(ham.market).toLowerCase() : 'us',
  };
}

function fiyatFormat(tutar, currency = 'USD') {
  const n = Number(tutar);
  if (!Number.isFinite(n) || n <= 0) return '—';
  try {
    return new Intl.NumberFormat(currency === 'EUR' ? 'de-DE' : 'en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: 2,
    }).format(n);
  } catch {
    return `$${n.toFixed(2)}`;
  }
}

/** Birleşik Discord anti-spam ve ET saat penceresi kontrolü. */
export function discordSpamKontrolu({
  anahtar = '',
  marka = null,
  tip = 'firsat',
  indirim = 0,
  simdi = Date.now(),
  gunlukMax = DISCORD_VARSAYILAN.gunlukMax,
  saatKuraliAtla = false,
  test = false,
} = {}) {
  const pencere = discordYayinPenceresi(simdi);
  if (test) return { uygun: true, test: true, pencere };

  if (!saatKuraliAtla) {
    if (!pencere.izin) {
      return { uygun: false, neden: `gece sessiz penceresi (00:00–08:00 ET · şu an ${pencere.saatMetni} ET)`, pencere };
    }
    if (pencere.sadeceGuclu && tip !== 'kampanya' && Number(indirim || 0) < DISCORD_VARSAYILAN.geceGecMinIndirim) {
      return {
        uygun: false,
        neden: `gece kapanışında yalnızca %${DISCORD_VARSAYILAN.geceGecMinIndirim}+ fırsat atılır`,
        pencere,
      };
    }
  }

  const store = veritabani();
  const gun = pencere.gunAnahtari;

  const bugun = Number(store.prepare(`
    SELECT COUNT(*) adet FROM discord_gonderim
    WHERE gun = ? AND durum = 'gonderildi' AND tip IN ('firsat', 'kampanya')
  `).get(gun)?.adet || 0);
  if (bugun >= gunlukMax) {
    return { uygun: false, neden: `günlük Discord kotası (${bugun}/${gunlukMax}) doldu`, pencere, bugun };
  }

  if (!saatKuraliAtla && pencere.pencereMax > 0) {
    const pSayi = Number(store.prepare(`
      SELECT COUNT(*) adet FROM discord_gonderim
      WHERE gun = ? AND pencere = ? AND durum = 'gonderildi' AND tip IN ('firsat', 'kampanya')
    `).get(gun, pencere.kod)?.adet || 0);
    if (pSayi >= pencere.pencereMax) {
      return { uygun: false, neden: `${pencere.etiket} kotası doldu (${pSayi}/${pencere.pencereMax})`, pencere, bugun };
    }
  }

  const son = store.prepare(`
    SELECT ts FROM discord_gonderim
    WHERE durum = 'gonderildi' AND tip IN ('firsat', 'kampanya')
    ORDER BY ts DESC LIMIT 1
  `).get();
  if (son) {
    const gecenDk = Math.floor((simdi - Number(son.ts)) / 60000);
    if (gecenDk >= 0 && gecenDk < DISCORD_VARSAYILAN.minAralikDk) {
      return {
        uygun: false,
        neden: `Discord soğuma süresi (${gecenDk}/${DISCORD_VARSAYILAN.minAralikDk} dk geçti)`,
        pencere,
        bugun,
      };
    }
  }

  if (tip === 'kampanya') {
    const bugunKamp = Number(store.prepare(`
      SELECT COUNT(*) adet FROM discord_gonderim
      WHERE gun = ? AND durum = 'gonderildi' AND tip = 'kampanya'
    `).get(gun)?.adet || 0);
    if (bugunKamp >= 1) {
      return { uygun: false, neden: 'bugün resmî marka kampanyası zaten paylaşıldı (günde max 1)', pencere, bugun };
    }
  }

  if (anahtar) {
    const saatLimit = tip === 'kampanya'
      ? DISCORD_VARSAYILAN.kampanyaCooldownSaat
      : DISCORD_VARSAYILAN.urunCooldownSaat;
    const esik = simdi - saatLimit * 3600 * 1000;
    const ayni = store.prepare(`
      SELECT ts FROM discord_gonderim
      WHERE anahtar = ? AND durum = 'gonderildi' AND ts >= ? LIMIT 1
    `).get(String(anahtar), esik);
    if (ayni) {
      return { uygun: false, neden: `aynı kayıt son ${saatLimit} saat içinde paylaşıldı`, pencere, bugun };
    }
  }

  if (marka && tip !== 'kampanya') {
    const esik = simdi - DISCORD_VARSAYILAN.markaCooldownSaat * 3600 * 1000;
    const ayniMarka = store.prepare(`
      SELECT ts FROM discord_gonderim
      WHERE marka = ? AND durum = 'gonderildi' AND tip = 'firsat' AND ts >= ? LIMIT 1
    `).get(String(marka), esik);
    if (ayniMarka) {
      return { uygun: false, neden: `marka çeşitliliği (${marka} son ${DISCORD_VARSAYILAN.markaCooldownSaat} sa içinde atıldı)`, pencere, bugun };
    }
  }

  return { uygun: true, pencere, bugun };
}

export function discordGonderimKaydet({
  tip = 'firsat', anahtar = '', marka = null, baslik = '', fiyat = null, indirim = null,
  durum = 'gonderildi', hata = null, ts = Date.now(),
} = {}) {
  const p = discordYayinPenceresi(ts);
  veritabani().prepare(`
    INSERT INTO discord_gonderim (tip, anahtar, marka, baslik, fiyat, indirim, gun, pencere, durum, hata, ts)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    String(tip || 'firsat'),
    String(anahtar || slugYap(baslik) || 'genel'),
    marka ? String(marka) : null,
    String(baslik || '').slice(0, 180),
    Number.isFinite(Number(fiyat)) ? Number(fiyat) : null,
    Number.isFinite(Number(indirim)) ? Number(indirim) : null,
    p.gunAnahtari,
    p.kod,
    String(durum || 'gonderildi'),
    hata ? String(hata).slice(0, 220) : null,
    Number(ts) || Date.now(),
  );
}

/** Discord Webhook'a düz JSON (Embed) veya PNG dosya ekli multipart gönderir. */
export async function discordWebhookGonder({
  webhookUrl,
  content = '',
  embeds = [],
  dosyaBuffer = null,
  dosyaAdi = 'baskihesap-board.png',
  kuru = false,
} = {}) {
  const url = String(webhookUrl || '').trim();
  if (!discordWebhookGecerliMi(url)) {
    throw new Error('Geçerli bir Discord Webhook URL tanımlı değil (https://discord.com/api/webhooks/...).');
  }

  const payload = {
    username: 'Baskı Hesap · Live 3D Deals',
    ...(content ? { content: String(content).slice(0, 1950) } : {}),
    ...(Array.isArray(embeds) && embeds.length ? { embeds: embeds.slice(0, 5) } : {}),
  };

  if (kuru) {
    return {
      ok: true,
      mock: true,
      yontem: dosyaBuffer ? 'multipart' : 'json',
      payload,
      dosyaBoyut: dosyaBuffer ? dosyaBuffer.length : 0,
    };
  }

  const waitUrl = url.includes('?') ? `${url}&wait=true` : `${url}?wait=true`;
  let res;
  if (dosyaBuffer && Buffer.isBuffer(dosyaBuffer) && dosyaBuffer.length > 0) {
    const form = new FormData();
    form.append('payload_json', JSON.stringify(payload));
    form.append('files[0]', new Blob([dosyaBuffer], { type: 'image/png' }), String(dosyaAdi || 'board.png'));
    res = await fetch(waitUrl, {
      method: 'POST',
      body: form,
      signal: AbortSignal.timeout(25000),
    });
  } else {
    res = await fetch(waitUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(20000),
    });
  }

  if (!res.ok) {
    const errTxt = await res.text().catch(() => '');
    throw new Error(`Discord Webhook hatası (${res.status}): ${errTxt.slice(0, 160)}`);
  }
  const veri = await res.json().catch(() => ({}));
  return {
    ok: true,
    yontem: dosyaBuffer ? 'multipart' : 'json',
    messageId: veri.id || null,
  };
}

export function discordFirsatEmbedOlustur(u, { currency = 'USD', siteKok = 'https://baskihesap.tech' } = {}) {
  const polymaker = u.siteId === 'polymaker_us' || /polymaker\.com/i.test(u.url || '');
  const normalFiyat = Number(u.fiyat);
  const etkinFiyat = polymaker ? Math.round(normalFiyat * 0.85 * 100) / 100 : normalFiyat;
  const indirim = Math.max(Number(u.indirimYuzde || 0), polymaker ? 15 : 0);
  const fields = [
    { name: '💰 Price', value: `**${fiyatFormat(etkinFiyat, currency)}**${polymaker ? ` ~~${fiyatFormat(normalFiyat, currency)}~~` : ''}`, inline: true },
    { name: '🏪 Store', value: String(u.site || 'Verified Store'), inline: true },
    { name: '📦 Stock & Shipping', value: u.kargo ? `In Stock · ${u.kargo}` : 'Verified In Stock', inline: true },
  ];
  if (indirim > 0) {
    fields.push({ name: '📉 Deal Signal', value: `${indirim}% below store/market average`, inline: true });
  }
  if (polymaker) {
    fields.push({ name: '🎁 Promo Code', value: '`ERDALKESKIN` (-15% 1st order)', inline: true });
  }
  return {
    title: `🔥 ${String(u.ad || '3D Printing Deal').slice(0, 220)}`,
    url: u.url || `${siteKok}/en/exchange`,
    color: 0x10B981,
    fields,
    description: `Compare live in-stock prices & 30-day charts: [Baskı Hesap Live Board](${siteKok}/en/exchange)`,
    footer: { text: 'Baskı Hesap · Verified In-Stock 3D Price Radar' },
    timestamp: new Date().toISOString(),
  };
}

export function discordKampanyaEmbedOlustur(k, { siteKok = 'https://baskihesap.tech' } = {}) {
  const imgUrl = k.gorsel && k.gorsel.startsWith('/') ? `${siteKok}${k.gorsel}` : (k.gorsel || null);
  return {
    title: `🎉 ${k.marka} Official Promo — ${k.alt}`,
    url: k.url || `${siteKok}/en/campaigns`,
    color: 0xF59E0B,
    description: `Official regional manufacturer promotion (**${k.bolge}**).\n\n👉 [Open Official Offer](${k.url}) · [All Active Campaigns](${siteKok}/en/campaigns)`,
    ...(imgUrl ? { image: { url: imgUrl } } : {}),
    footer: { text: 'Baskı Hesap · Official 3D Brand Campaigns' },
    timestamp: new Date().toISOString(),
  };
}

/**
 * Otomatik Global (US/EU) Discord fırsat & kampanya tarayıcısı.
 * Her döngüde en fazla 1 kaliteli paylaşım yapar (spam yok).
 */
export async function discordFirsatTara(opts = {}) {
  if (calisiyor && !opts.zorla) return { atlandi: true, neden: 'zaten çalışıyor' };
  const ayar = discordAyar(opts.ayar);
  const simdi = Number.isFinite(Number(opts.simdi)) ? Number(opts.simdi) : Date.now();
  const siteKok = String(opts.siteKok || 'https://baskihesap.tech').replace(/\/+$/, '');
  const anaWebhook = String(opts.webhookUrl || ayar.webhookUrl || '').trim();
  const kampWebhook = String(opts.kampanyaWebhookUrl || ayar.kampanyaWebhookUrl || anaWebhook).trim();

  if (!opts.zorla && !opts.kuru && !ayar.enabled) {
    return { atlandi: true, neden: 'Discord fırsat kanalı kapalı' };
  }
  if (!opts.kuru && !discordWebhookGecerliMi(anaWebhook) && !discordWebhookGecerliMi(kampWebhook)) {
    return { atlandi: true, neden: 'geçerli Discord Webhook URL tanımlı değil' };
  }

  calisiyor = true;
  try {
    const pencere = discordYayinPenceresi(simdi);
    const saatKuraliAtla = Boolean(opts.saatKuraliAtla || opts.test || opts.kuru);

    // 1. Önce canlı stoklu global fırsat adaylarını topla
    const vitrin = globalVitrinVerisi({ limit: 36, market: ayar.market, markaSiniri: 2 });
    const currency = vitrin?.paraBirimi || (ayar.market === 'eu' ? 'EUR' : 'USD');
    const adaylar = (vitrin?.urunler || [])
      .filter((u) => u && u.url && Number(u.fiyat) > 0 && u.stokta !== false)
      .filter((u) => {
        const polymaker = u.siteId === 'polymaker_us' || /polymaker\.com/i.test(u.url || '');
        const ind = Math.max(Number(u.indirimYuzde || 0), polymaker ? 15 : 0);
        return ind >= ayar.minIndirim || u.dip || u.gercekFirsat;
      })
      .sort((a, b) => (Number(b.indirimYuzde || 0) - Number(a.indirimYuzde || 0)) || (Number(a.fiyat) - Number(b.fiyat)));

    for (const u of adaylar) {
      const anahtar = `deal:${slugYap(u.ad || u.id)}`;
      const marka = markaCikar(u.ad);
      const ind = Math.max(Number(u.indirimYuzde || 0), /polymaker\.com/i.test(u.url || '') ? 15 : 0);
      const spam = discordSpamKontrolu({
        anahtar,
        marka,
        tip: 'firsat',
        indirim: ind,
        simdi,
        gunlukMax: ayar.gunlukMax,
        saatKuraliAtla,
        test: opts.test === true,
      });
      if (!spam.uygun) continue;

      if (!discordWebhookGecerliMi(anaWebhook) && !opts.kuru) break;
      const embed = discordFirsatEmbedOlustur(u, { currency, siteKok });
      const r = await discordWebhookGonder({
        webhookUrl: anaWebhook || 'https://discord.com/api/webhooks/123456789012345678/mocktokenmocktokenmocktoken123',
        embeds: [embed],
        kuru: opts.kuru === true,
      });
      if (!opts.kuru && !opts.test) {
        discordGonderimKaydet({
          tip: 'firsat',
          anahtar,
          marka,
          baslik: u.ad,
          fiyat: u.fiyat,
          indirim: ind,
          durum: 'gonderildi',
          ts: simdi,
        });
      }
      sonCalisma = new Date(simdi).toISOString();
      return { ok: true, gonderilen: 1, tip: 'firsat', baslik: u.ad, pencere: pencere.kod, sonuc: r };
    }

    // 2. Uygun fırsat yoksa (veya kampanya penceresindeyse) günde 1 kez resmî EN marka kampanyası paylaş
    if (pencere.kampanyaSaati || saatKuraliAtla) {
      const slot = aktifKampanyaSloti(simdi, 'en');
      const km = slot?.kampanya || null;
      if (km && (opts.kuru || discordWebhookGecerliMi(kampWebhook))) {
        const spam = discordSpamKontrolu({
          anahtar: `kampanya:${km.id}`,
          marka: markaCikar(km.marka),
          tip: 'kampanya',
          indirim: 25,
          simdi,
          gunlukMax: ayar.gunlukMax,
          saatKuraliAtla,
          test: opts.test === true,
        });
        if (spam.uygun) {
          const embed = discordKampanyaEmbedOlustur(km, { siteKok });
          const r = await discordWebhookGonder({
            webhookUrl: kampWebhook || 'https://discord.com/api/webhooks/123456789012345678/mocktokenmocktokenmocktoken123',
            embeds: [embed],
            kuru: opts.kuru === true,
          });
          if (!opts.kuru && !opts.test) {
            discordGonderimKaydet({
              tip: 'kampanya',
              anahtar: `kampanya:${km.id}`,
              marka: markaCikar(km.marka),
              baslik: `${km.marka} — ${km.alt}`,
              durum: 'gonderildi',
              ts: simdi,
            });
          }
          sonCalisma = new Date(simdi).toISOString();
          return { ok: true, gonderilen: 1, tip: 'kampanya', baslik: km.alt, pencere: pencere.kod, sonuc: r };
        }
      }
    }

    sonCalisma = new Date(simdi).toISOString();
    return { ok: true, gonderilen: 0, pencere: pencere.kod, neden: 'uygun yeni fırsat/kampanya yok veya spam kalkanı aktif' };
  } finally {
    calisiyor = false;
  }
}

/** `/borsa-kart.html` stüdyosundan tek tıkla PNG + Discord metni gönderir. */
export async function discordKartGonder({
  content = '',
  pngBase64 = '',
  dosyaAdi = 'baskihesap-board.png',
  kanal = 'borsa',
  webhookUrl = '',
  kuru = false,
} = {}) {
  const ayar = discordAyar();
  let hedef = String(webhookUrl || '').trim();
  if (!hedef) {
    if (kanal === 'kampanya') hedef = ayar.kampanyaWebhookUrl || ayar.webhookUrl;
    else if (kanal === 'borsa') hedef = ayar.borsaWebhookUrl || ayar.webhookUrl;
    else hedef = ayar.webhookUrl || ayar.borsaWebhookUrl;
  }
  if (!kuru && !discordWebhookGecerliMi(hedef)) {
    throw new Error('Önce Admin Paneli → Discord Kanalı bölümünden geçerli bir Webhook URL kaydedin.');
  }

  let dosyaBuffer = null;
  if (pngBase64) {
    const temiz = String(pngBase64).replace(/^data:image\/png;base64,/i, '').trim();
    const buf = Buffer.from(temiz, 'base64');
    if (buf.length > 8 * 1024 * 1024) {
      throw new Error('PNG dosyası 8 MB sınırını aşıyor.');
    }
    if (buf.length > 0) dosyaBuffer = buf;
  }

  const r = await discordWebhookGonder({
    webhookUrl: hedef || 'https://discord.com/api/webhooks/123456789012345678/mocktokenmocktokenmocktoken123',
    content: String(content || '').trim(),
    dosyaBuffer,
    dosyaAdi: String(dosyaAdi || 'baskihesap-board.png').replace(/[^a-zA-Z0-9._-]/g, '-').slice(0, 80),
    kuru,
  });

  if (!kuru) {
    discordGonderimKaydet({
      tip: 'kart',
      anahtar: `kart:${Date.now()}`,
      baslik: `Borsa Kartı (${kanal})`,
      durum: 'gonderildi',
    });
  }
  return r;
}

export async function discordTestGonder(opts = {}) {
  const ayar = discordAyar();
  const hedef = String(opts.webhookUrl || ayar.webhookUrl || ayar.borsaWebhookUrl || ayar.kampanyaWebhookUrl || '').trim();
  if (!discordWebhookGecerliMi(hedef)) {
    throw new Error('Önce geçerli bir Discord Webhook URL kaydedin (https://discord.com/api/webhooks/...).');
  }
  const pencere = discordYayinPenceresi();
  const embed = {
    title: '✅ Baskı Hesap Discord Webhook Connected!',
    color: 0x10B981,
    description: 'Your server is now connected to **Baskı Hesap** live 3D printing price & campaign radar.',
    fields: [
      { name: '🕒 Active Window (ET)', value: pencere.etiket, inline: true },
      { name: '🛡️ Anti-Spam Cap', value: `Max ${ayar.gunlukMax}/day · 60 min cooldown`, inline: true },
    ],
    footer: { text: 'Baskı Hesap · Test Message' },
    timestamp: new Date().toISOString(),
  };
  return discordWebhookGonder({ webhookUrl: hedef, embeds: [embed], kuru: opts.kuru === true });
}

export function discordIstatistik(ts = Date.now()) {
  const ayar = discordAyar();
  const pencere = discordYayinPenceresi(ts);
  let bugun = 0;
  let toplam = 0;
  let son = [];
  let kalanCooldownDk = 0;

  try {
    const store = veritabani();
    bugun = Number(store.prepare(`
      SELECT COUNT(*) adet FROM discord_gonderim
      WHERE gun = ? AND durum = 'gonderildi' AND tip IN ('firsat', 'kampanya')
    `).get(pencere.gunAnahtari)?.adet || 0);
    toplam = Number(store.prepare(`
      SELECT COUNT(*) adet FROM discord_gonderim WHERE durum = 'gonderildi'
    `).get()?.adet || 0);
    son = store.prepare(`
      SELECT tip, baslik, fiyat, indirim, durum, ts FROM discord_gonderim
      ORDER BY ts DESC LIMIT 8
    `).all().map((r) => ({
      tip: r.tip,
      baslik: r.baslik,
      fiyat: r.fiyat,
      indirim: r.indirim,
      durum: r.durum,
      ts: new Date(Number(r.ts)).toISOString(),
    }));
    const sonOtom = store.prepare(`
      SELECT ts FROM discord_gonderim
      WHERE durum = 'gonderildi' AND tip IN ('firsat', 'kampanya')
      ORDER BY ts DESC LIMIT 1
    `).get();
    if (sonOtom) {
      kalanCooldownDk = Math.max(0, DISCORD_VARSAYILAN.minAralikDk - Math.floor((ts - Number(sonOtom.ts)) / 60000));
    }
  } catch { /* sessiz */ }

  return {
    bugun,
    toplam,
    son,
    calisiyor,
    sonCalisma,
    webhookKayitli: discordWebhookGecerliMi(ayar.webhookUrl),
    borsaWebhookKayitli: discordWebhookGecerliMi(ayar.borsaWebhookUrl),
    kampanyaWebhookKayitli: discordWebhookGecerliMi(ayar.kampanyaWebhookUrl),
    ayar: {
      enabled: ayar.enabled,
      webhookMaskeli: discordWebhookMaskele(ayar.webhookUrl),
      borsaWebhookMaskeli: discordWebhookMaskele(ayar.borsaWebhookUrl),
      kampanyaWebhookMaskeli: discordWebhookMaskele(ayar.kampanyaWebhookUrl),
      davetUrl: ayar.davetUrl,
      minIndirim: ayar.minIndirim,
      gunlukMax: ayar.gunlukMax,
      saatAraligi: ayar.saatAraligi,
      market: ayar.market,
    },
    yayinPlani: {
      saatMetni: pencere.saatMetni,
      aktifPencere: {
        kod: pencere.kod,
        etiket: pencere.etiket,
        neAtilir: pencere.neAtilir,
        izin: pencere.izin,
        pencereMax: pencere.pencereMax,
      },
      bugunKanal: bugun,
      gunlukMax: ayar.gunlukMax,
      kalanCooldownDk,
    },
  };
}

export function discordZamanlayiciDurdur() {
  if (zamanlayici) { clearInterval(zamanlayici); zamanlayici = null; }
  if (ilkTurZamanlayici) { clearTimeout(ilkTurZamanlayici); ilkTurZamanlayici = null; }
}

export function startDiscordScheduler({ ilkGecikmeMs = 8 * 60 * 1000 } = {}) {
  discordZamanlayiciDurdur();
  const ayar = discordAyar();
  const periyotMs = Math.max(1, ayar.saatAraligi) * 3600 * 1000;
  const tetikle = async () => {
    try {
      const a = discordAyar();
      if (!a.enabled) return;
      const r = await discordFirsatTara();
      if (r.gonderilen > 0) {
        console.log(`[discord] otomatik paylaşım: ${r.tip} — ${r.baslik}`);
      }
    } catch (e) {
      console.warn('[discord] otomatik tur hatası:', e?.message || e);
    }
  };
  ilkTurZamanlayici = setTimeout(tetikle, ilkGecikmeMs);
  ilkTurZamanlayici.unref?.();
  zamanlayici = setInterval(tetikle, periyotMs);
  zamanlayici.unref?.();
  console.log(`[discord] zamanlayıcı kuruldu — ${ayar.enabled ? 'AÇIK' : 'kapalı'}, her ${ayar.saatAraligi} sa`);
}
