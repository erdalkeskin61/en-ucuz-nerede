/**
 * 👥 Ziyaretçi & Tıklama Analitiği — 2026-12-05
 *
 * Her gün siteye kaç tekil ziyaretçi geldiğini, her ziyaretçiyi ayırt edici
 * bir kimlik (`Z-XXXXXX` + maskeli IP + ülke + cihaz/tarayıcı + trafik kaynağı)
 * ile izleyip sayfa ve tıklama istatistiklerini yönetici paneline sunar.
 *
 * Gizlilik & Hafiflik:
 *  - Tam IP adresi düz metin saklanmaz; yalnızca maskeli önek (`88.241.x.x`) ve
 *    günlük tuzlanmış kimlik tutulur.
 *  - `/admin`, `/api/*` ve statik dosyalar izlenmez.
 *  - 30 günden eski kayıtlar otomatik temizlenir.
 */
import crypto from 'node:crypto';
import { dbBaglantisi } from './store.js';

const GUN_MS = 24 * 60 * 60 * 1000;
const SAKLAMA_GUN = Math.max(7, Number(process.env.ANALITIK_GUN) || 30);

const BOT_RE = /bot\b|crawler|spider|slurp|mediapartners|facebookexternalhit|whatsapp|telegrambot|discordbot|linkedinbot|pinterest|curl\/|wget\/|python-requests|go-http-client|axios\/|node-fetch|headlesschrome|lighthouse|pagespeed|uptimerobot|pingdom|ahrefs|semrush|mj12bot|dotbot|bytespider|gptbot|oai-searchbot|claudebot|perplexitybot|applebot|yandex|bingpreview|duckduckbot|google-inspectiontool|googleother/i;

const TR_TARIH_FMT = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Istanbul',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

let semaHazir = false;
let sonTemizlikTs = 0;

/** Verilen zaman damgasının İstanbul yerel takvim gününü (`YYYY-MM-DD`) döndürür. */
export function yerelGun(ts = Date.now()) {
  try {
    return TR_TARIH_FMT.format(new Date(ts));
  } catch {
    return new Date(ts).toISOString().slice(0, 10);
  }
}

function semaOlustur() {
  if (semaHazir) return;
  const db = dbBaglantisi();
  db.exec(`
    CREATE TABLE IF NOT EXISTS ziyaretci_oturum (
      gun            TEXT NOT NULL,
      ziyaretciId    TEXT NOT NULL,
      ipMask         TEXT,
      ulke           TEXT,
      cihaz          TEXT,
      isletim        TEXT,
      tarayici       TEXT,
      dil            TEXT,
      kaynak         TEXT,
      ilkYol         TEXT,
      sonYol         TEXT,
      ilkTs          INTEGER NOT NULL,
      sonTs          INTEGER NOT NULL,
      sayfaSayisi    INTEGER NOT NULL DEFAULT 0,
      tiklamaSayisi  INTEGER NOT NULL DEFAULT 0,
      botMu          INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (gun, ziyaretciId)
    );

    CREATE TABLE IF NOT EXISTS ziyaretci_olay (
      id             INTEGER PRIMARY KEY AUTOINCREMENT,
      gun            TEXT NOT NULL,
      ts             INTEGER NOT NULL,
      ziyaretciId    TEXT NOT NULL,
      tur            TEXT NOT NULL,
      yol            TEXT NOT NULL,
      hedef          TEXT,
      etiket         TEXT,
      siteId         TEXT,
      botMu          INTEGER NOT NULL DEFAULT 0
    );

    CREATE INDEX IF NOT EXISTS idx_zo_gun_ts ON ziyaretci_oturum(gun, sonTs DESC);
    CREATE INDEX IF NOT EXISTS idx_ze_gun_ts ON ziyaretci_olay(gun, ts DESC);
    CREATE INDEX IF NOT EXISTS idx_ze_gun_vid ON ziyaretci_olay(gun, ziyaretciId, ts ASC);
  `);
  semaHazir = true;
}

/** Ham IP'yi gizlilik için maskeler (`88.241.12.5` → `88.241.x.x`, IPv6 → ilk 3 blok). */
export function ipMaskele(ip) {
  let s = String(ip || '').split(',')[0].trim();
  if (!s) return 'Bilinmiyor';
  if (s.startsWith('::ffff:')) s = s.slice(7);
  if (s === '::1' || s === '127.0.0.1') return '127.0.0.1 (Yerel)';
  if (s.includes('.')) {
    const p = s.split('.');
    if (p.length === 4) return `${p[0]}.${p[1]}.x.x`;
  }
  if (s.includes(':')) {
    const p = s.split(':').filter(Boolean);
    return p.slice(0, 3).join(':') + '::*';
  }
  return 'Gizli';
}

/** User-Agent'tan cihaz, işletim sistemi, tarayıcı ve bot bilgisini çıkarır. */
export function uaCoz(ua = '') {
  const s = String(ua || '');
  const botMu = !s || BOT_RE.test(s);
  let cihaz = botMu ? 'Bot' : 'Masaüstü';
  if (!botMu) {
    if (/ipad|tablet|playbook|silk|(android(?!.*mobile))/i.test(s)) cihaz = 'Tablet';
    else if (/mobile|iphone|ipod|android.*mobile|windows phone|opera mini|blackberry/i.test(s)) cihaz = 'Mobil';
  }

  let isletim = 'Diğer';
  if (/windows nt/i.test(s)) isletim = 'Windows';
  else if (/android/i.test(s)) isletim = 'Android';
  else if (/iphone|ipad|ipod/i.test(s)) isletim = 'iOS';
  else if (/mac os x|macintosh/i.test(s)) isletim = 'macOS';
  else if (/linux/i.test(s)) isletim = 'Linux';

  let tarayici = 'Diğer';
  if (botMu) {
    const m = s.match(/(Googlebot|Bingbot|GPTBot|OAI-SearchBot|ClaudeBot|PerplexityBot|YandexBot|Applebot|FacebookExternalHit|WhatsApp|TelegramBot|AhrefsBot|SemrushBot|curl)/i);
    tarayici = m ? m[1] : 'Bot';
  } else if (/edg\//i.test(s)) tarayici = 'Edge';
  else if (/opr\/|opera/i.test(s)) tarayici = 'Opera';
  else if (/samsungbrowser/i.test(s)) tarayici = 'Samsung';
  else if (/chrome|crios/i.test(s)) tarayici = 'Chrome';
  else if (/firefox|fxios/i.test(s)) tarayici = 'Firefox';
  else if (/safari/i.test(s)) tarayici = 'Safari';

  return { cihaz, isletim, tarayici, botMu };
}

/** Referrer başlığından okunaklı trafik kaynağı (domain) üretir. */
export function kaynakCoz(referer, kendiHost = '') {
  const ham = String(referer || '').trim();
  if (!ham) return 'Doğrudan';
  try {
    const u = new URL(ham);
    const host = u.hostname.replace(/^www\./i, '').toLowerCase();
    const yerel = String(kendiHost || '').split(':')[0].replace(/^www\./i, '').toLowerCase();
    if (!host || host === yerel || host === 'baskihesap.tech' || host === 'localhost' || host === '127.0.0.1') {
      return 'Site İçi';
    }
    if (/google\./i.test(host)) return 'Google';
    if (/facebook\.|fb\.|m\.facebook/i.test(host)) return 'Facebook';
    if (/instagram\./i.test(host)) return 'Instagram';
    if (/t\.co$|twitter\.|x\.com$/i.test(host)) return 'X / Twitter';
    if (/bing\.com$/i.test(host)) return 'Bing';
    if (/yandex\./i.test(host)) return 'Yandex';
    if (/youtube\.|youtu\.be$/i.test(host)) return 'YouTube';
    if (/reddit\.com$/i.test(host)) return 'Reddit';
    if (/chatgpt\.com|openai\.com/i.test(host)) return 'ChatGPT';
    if (/perplexity\.ai/i.test(host)) return 'Perplexity';
    return host.slice(0, 60);
  } catch {
    return 'Doğrudan';
  }
}

function cerezOku(req, ad) {
  const ham = String(req?.headers?.cookie || '');
  const m = ham.match(new RegExp(`(?:^|;\\s*)${ad}=([^;]+)`));
  return m ? decodeURIComponent(m[1]).trim() : '';
}

function temizVid(v) {
  const s = String(v || '').trim().toUpperCase();
  return /^Z-[A-Z0-9]{6,12}$/.test(s) ? s : '';
}

/** İstekten deterministik veya çerez tabanlı ayırt edici ziyaretçi kodu (`Z-XXXXXX`) üretir. */
export function ziyaretciKimligiCoz(req, clientVid = '') {
  const istemci = temizVid(clientVid) || temizVid(cerezOku(req, 'bh_vid'));
  if (istemci) return { ziyaretciId: istemci, cerezden: true };
  const ip = String(req?.headers?.['cf-connecting-ip'] || req?.headers?.['x-forwarded-for'] || req?.ip || req?.socket?.remoteAddress || '').split(',')[0].trim();
  const ua = String(req?.headers?.['user-agent'] || '').slice(0, 180);
  const gun = yerelGun();
  const ozet = crypto.createHash('sha256')
    .update(`${gun}|${ip}|${ua}|bh-vid-v1`)
    .digest('hex')
    .slice(0, 6)
    .toUpperCase();
  return { ziyaretciId: `Z-${ozet}`, cerezden: false };
}

function gercekIp(req) {
  return String(
    req?.headers?.['cf-connecting-ip']
    || req?.headers?.['x-forwarded-for']
    || req?.ip
    || req?.socket?.remoteAddress
    || '',
  ).split(',')[0].trim();
}

function yolTemizle(yol) {
  const s = String(yol || '/').trim();
  if (!s) return '/';
  try {
    const u = s.startsWith('http') ? new URL(s) : new URL(s, 'https://baskihesap.tech');
    return (u.pathname || '/').slice(0, 180);
  } catch {
    return s.split('?')[0].split('#')[0].slice(0, 180) || '/';
  }
}

/** Ziyaretçi sayfa görüntüleme veya tıklama olayını kaydeder. */
export function olayKaydet(req, veri = {}) {
  try {
    semaOlustur();
    const ts = Date.now();
    const gun = yerelGun(ts);
    const { ziyaretciId } = ziyaretciKimligiCoz(req, veri.vid);
    const ua = String(req?.headers?.['user-agent'] || '');
    const { cihaz, isletim, tarayici, botMu } = uaCoz(ua);
    const ipMask = ipMaskele(gercekIp(req));
    const ulke = String(req?.headers?.['cf-ipcountry'] || '').trim().toUpperCase().slice(0, 4) || (ipMask.includes('Yerel') ? 'TR' : '—');
    const dil = String(veri.dil || req?.headers?.['accept-language'] || 'tr').slice(0, 2).toLowerCase();
    const yol = yolTemizle(veri.yol || req?.path || '/');
    if (yol.startsWith('/admin') || yol.startsWith('/api/')) return null;

    const tur = ['sayfa', 'tiklama', 'magaza', 'buton', 'arama'].includes(veri.tur) ? veri.tur : 'sayfa';
    const kaynak = kaynakCoz(veri.ref || req?.headers?.referer || '', req?.headers?.host || '');
    const hedef = veri.hedef ? String(veri.hedef).trim().slice(0, 260) : null;
    const etiket = veri.etiket ? String(veri.etiket).trim().replace(/\s+/g, ' ').slice(0, 120) : null;
    const siteId = veri.siteId ? String(veri.siteId).trim().toLowerCase().slice(0, 40) : null;

    const db = dbBaglantisi();

    // Sunucu + istemci çift sayfa kaydını engelle (8 sn içinde aynı ziyaretçi + aynı yol)
    if (tur === 'sayfa') {
      const son = db.prepare(`
        SELECT id FROM ziyaretci_olay
        WHERE gun = ? AND ziyaretciId = ? AND tur = 'sayfa' AND yol = ? AND ts >= ?
        LIMIT 1
      `).get(gun, ziyaretciId, yol, ts - 8000);
      if (son) return { ziyaretciId, tekrar: true };
    }

    const sayfaArtis = tur === 'sayfa' ? 1 : 0;
    const tikArtis = tur === 'sayfa' ? 0 : 1;
    const oturumKaynak = kaynak === 'Site İçi' ? 'Doğrudan' : kaynak;

    db.prepare(`
      INSERT INTO ziyaretci_oturum (
        gun, ziyaretciId, ipMask, ulke, cihaz, isletim, tarayici, dil,
        kaynak, ilkYol, sonYol, ilkTs, sonTs, sayfaSayisi, tiklamaSayisi, botMu
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(gun, ziyaretciId) DO UPDATE SET
        sonYol = excluded.sonYol,
        sonTs = excluded.sonTs,
        sayfaSayisi = ziyaretci_oturum.sayfaSayisi + excluded.sayfaSayisi,
        tiklamaSayisi = ziyaretci_oturum.tiklamaSayisi + excluded.tiklamaSayisi,
        kaynak = CASE
          WHEN ziyaretci_oturum.kaynak = 'Doğrudan' AND excluded.kaynak != 'Doğrudan' THEN excluded.kaynak
          ELSE ziyaretci_oturum.kaynak
        END,
        ulke = CASE WHEN ziyaretci_oturum.ulke = '—' THEN excluded.ulke ELSE ziyaretci_oturum.ulke END
    `).run(
      gun, ziyaretciId, ipMask, ulke, cihaz, isletim, tarayici, dil,
      oturumKaynak, yol, yol, ts, ts, sayfaArtis, tikArtis, botMu ? 1 : 0,
    );

    db.prepare(`
      INSERT INTO ziyaretci_olay (gun, ts, ziyaretciId, tur, yol, hedef, etiket, siteId, botMu)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(gun, ts, ziyaretciId, tur, yol, hedef, etiket, siteId, botMu ? 1 : 0);

    // 6 saatte bir 30 günden eski kayıtları temizle
    if (ts - sonTemizlikTs > 6 * 3600000) {
      sonTemizlikTs = ts;
      eskiKayitlariTemizle(SAKLAMA_GUN);
    }

    return { ziyaretciId, gun, tur };
  } catch {
    return null;
  }
}

/** 30 günden (varsayılan) eski ziyaretçi kayıtlarını siler. */
export function eskiKayitlariTemizle(gun = SAKLAMA_GUN) {
  try {
    semaOlustur();
    const esik = Date.now() - Math.max(1, Number(gun) || 30) * GUN_MS;
    const db = dbBaglantisi();
    const o = db.prepare('DELETE FROM ziyaretci_olay WHERE ts < ?').run(esik);
    const s = db.prepare('DELETE FROM ziyaretci_oturum WHERE sonTs < ?').run(esik);
    return { silinenOlay: Number(o?.changes || 0), silinenOturum: Number(s?.changes || 0) };
  } catch {
    return { silinenOlay: 0, silinenOturum: 0 };
  }
}

/** Admin üst KPI şeridi için bugünün hızlı özeti. */
export function bugunOzet() {
  try {
    semaOlustur();
    const gun = yerelGun();
    const db = dbBaglantisi();
    const r = db.prepare(`
      SELECT
        COUNT(*) AS tekil,
        COALESCE(SUM(sayfaSayisi), 0) AS sayfa,
        COALESCE(SUM(tiklamaSayisi), 0) AS tiklama
      FROM ziyaretci_oturum
      WHERE gun = ? AND botMu = 0
    `).get(gun);
    const aktif15 = db.prepare(`
      SELECT COUNT(*) AS c FROM ziyaretci_oturum
      WHERE gun = ? AND botMu = 0 AND sonTs >= ?
    `).get(gun, Date.now() - 15 * 60 * 1000);
    return {
      gun,
      tekil: Number(r?.tekil || 0),
      sayfa: Number(r?.sayfa || 0),
      tiklama: Number(r?.tiklama || 0),
      aktifSon15Dk: Number(aktif15?.c || 0),
    };
  } catch {
    return { gun: yerelGun(), tekil: 0, sayfa: 0, tiklama: 0, aktifSon15Dk: 0 };
  }
}

/** Admin paneli için kapsamlı günlük ziyaretçi, tıklama ve trend raporu. */
export function ziyaretciRaporu({ gun = null, gunSayisi = 14, botDahil = false } = {}) {
  semaOlustur();
  const db = dbBaglantisi();
  const bugun = yerelGun();
  const seciliGun = /^\d{4}-\d{2}-\d{2}$/.test(String(gun || '')) ? String(gun) : bugun;
  const pencere = Math.max(3, Math.min(30, Number(gunSayisi) || 14));
  const botFiltre = botDahil ? '' : 'AND botMu = 0';

  // 1) Son N gün trendi (boş günler 0 ile doldurulur)
  const gunListesi = [];
  const simdi = Date.now();
  for (let i = pencere - 1; i >= 0; i--) {
    gunListesi.push(yerelGun(simdi - i * GUN_MS));
  }
  const ilkGun = gunListesi[0];
  const trendMap = new Map();
  for (const r of db.prepare(`
    SELECT gun,
      SUM(CASE WHEN botMu = 0 THEN 1 ELSE 0 END) AS tekil,
      SUM(CASE WHEN botMu = 0 THEN sayfaSayisi ELSE 0 END) AS sayfa,
      SUM(CASE WHEN botMu = 0 THEN tiklamaSayisi ELSE 0 END) AS tiklama,
      SUM(CASE WHEN botMu = 1 THEN 1 ELSE 0 END) AS bot
    FROM ziyaretci_oturum
    WHERE gun >= ?
    GROUP BY gun
  `).all(ilkGun)) {
    trendMap.set(r.gun, r);
  }
  const gunlukTrend = gunListesi.map((g) => {
    const r = trendMap.get(g);
    return {
      gun: g,
      tekilZiyaretci: Number(r?.tekil || 0),
      sayfaGoruntuleme: Number(r?.sayfa || 0),
      tiklama: Number(r?.tiklama || 0),
      bot: Number(r?.bot || 0),
    };
  });

  // 2) Seçili gün özeti
  const oz = db.prepare(`
    SELECT
      SUM(CASE WHEN botMu = 0 THEN 1 ELSE 0 END) AS tekil,
      SUM(CASE WHEN botMu = 0 THEN sayfaSayisi ELSE 0 END) AS sayfa,
      SUM(CASE WHEN botMu = 0 THEN tiklamaSayisi ELSE 0 END) AS tiklama,
      SUM(CASE WHEN botMu = 1 THEN 1 ELSE 0 END) AS bot
    FROM ziyaretci_oturum
    WHERE gun = ?
  `).get(seciliGun);

  const magazaTik = db.prepare(`
    SELECT COUNT(*) AS c FROM ziyaretci_olay
    WHERE gun = ? AND tur = 'magaza' ${botFiltre}
  `).get(seciliGun);

  const aktif15 = seciliGun === bugun
    ? db.prepare(`
        SELECT COUNT(*) AS c FROM ziyaretci_oturum
        WHERE gun = ? AND botMu = 0 AND sonTs >= ?
      `).get(seciliGun, simdi - 15 * 60 * 1000)
    : { c: 0 };

  // 3) Seçili gündeki tekil ziyaretçiler (her biri ayırt edici verilerle)
  const ziyaretciSatirlari = db.prepare(`
    SELECT ziyaretciId, ipMask, ulke, cihaz, isletim, tarayici, dil,
           kaynak, ilkYol, sonYol, ilkTs, sonTs, sayfaSayisi, tiklamaSayisi, botMu
    FROM ziyaretci_oturum
    WHERE gun = ? ${botFiltre}
    ORDER BY sonTs DESC
    LIMIT 150
  `).all(seciliGun);

  // Her ziyaretçinin son 3 tıklama/eylem özetini tek sorguda çek
  const sonOlayStmt = db.prepare(`
    SELECT tur, yol, etiket, hedef, siteId, ts
    FROM ziyaretci_olay
    WHERE gun = ? AND ziyaretciId = ? AND tur != 'sayfa'
    ORDER BY ts DESC
    LIMIT 3
  `);

  const ziyaretciler = ziyaretciSatirlari.map((z) => {
    const tiklar = sonOlayStmt.all(seciliGun, z.ziyaretciId);
    const sureSn = Math.max(0, Math.round((Number(z.sonTs) - Number(z.ilkTs)) / 1000));
    return {
      ...z,
      botMu: z.botMu === 1,
      sureSn,
      sonTiklamalar: tiklar.map(t => ({
        tur: t.tur,
        etiket: t.etiket || t.siteId || t.hedef || t.yol,
        hedef: t.hedef,
        siteId: t.siteId,
        ts: t.ts,
      })),
    };
  });

  // 4) En çok ziyaret edilen sayfalar
  const enCokSayfalar = db.prepare(`
    SELECT yol, COUNT(*) AS goruntuleme, COUNT(DISTINCT ziyaretciId) AS tekil
    FROM ziyaretci_olay
    WHERE gun = ? AND tur = 'sayfa' ${botFiltre}
    GROUP BY yol
    ORDER BY goruntuleme DESC
    LIMIT 15
  `).all(seciliGun);

  // 5) En çok tıklanan öğeler & mağazalar
  const enCokTiklananlar = db.prepare(`
    SELECT
      tur,
      COALESCE(NULLIF(etiket, ''), NULLIF(siteId, ''), NULLIF(hedef, ''), yol) AS ad,
      MAX(hedef) AS hedef,
      MAX(siteId) AS siteId,
      COUNT(*) AS adet,
      COUNT(DISTINCT ziyaretciId) AS tekil
    FROM ziyaretci_olay
    WHERE gun = ? AND tur != 'sayfa' ${botFiltre}
    GROUP BY tur, ad
    ORDER BY adet DESC
    LIMIT 20
  `).all(seciliGun);

  // 6) Trafik kaynakları & cihaz / ülke dağılımı
  const kaynaklar = db.prepare(`
    SELECT COALESCE(NULLIF(kaynak, ''), 'Doğrudan') AS kaynak, COUNT(*) AS tekil
    FROM ziyaretci_oturum
    WHERE gun = ? ${botFiltre}
    GROUP BY kaynak
    ORDER BY tekil DESC
    LIMIT 10
  `).all(seciliGun);

  const cihazlar = db.prepare(`
    SELECT COALESCE(NULLIF(cihaz, ''), 'Diğer') AS cihaz, COUNT(*) AS tekil
    FROM ziyaretci_oturum
    WHERE gun = ? ${botFiltre}
    GROUP BY cihaz
    ORDER BY tekil DESC
  `).all(seciliGun);

  const ulkeler = db.prepare(`
    SELECT COALESCE(NULLIF(ulke, ''), '—') AS ulke, COUNT(*) AS tekil
    FROM ziyaretci_oturum
    WHERE gun = ? ${botFiltre}
    GROUP BY ulke
    ORDER BY tekil DESC
    LIMIT 10
  `).all(seciliGun);

  return {
    ok: true,
    bugun,
    seciliGun,
    botDahil: Boolean(botDahil),
    ozet: {
      tekilZiyaretci: Number(oz?.tekil || 0),
      sayfaGoruntuleme: Number(oz?.sayfa || 0),
      tiklama: Number(oz?.tiklama || 0),
      magazaTiklama: Number(magazaTik?.c || 0),
      botZiyaretci: Number(oz?.bot || 0),
      aktifSon15Dk: Number(aktif15?.c || 0),
    },
    gunlukTrend,
    ziyaretciler,
    enCokSayfalar,
    enCokTiklananlar,
    kaynaklar,
    cihazlar,
    ulkeler,
  };
}

/** Tek bir ziyaretçinin seçili gündeki tüm sayfa ve tıklama kronolojisini döndürür. */
export function ziyaretciDetay(ziyaretciId, gun = null) {
  semaOlustur();
  const vid = temizVid(ziyaretciId);
  if (!vid) return null;
  const seciliGun = /^\d{4}-\d{2}-\d{2}$/.test(String(gun || '')) ? String(gun) : yerelGun();
  const db = dbBaglantisi();
  const oturum = db.prepare(`
    SELECT ziyaretciId, ipMask, ulke, cihaz, isletim, tarayici, dil,
           kaynak, ilkYol, sonYol, ilkTs, sonTs, sayfaSayisi, tiklamaSayisi, botMu
    FROM ziyaretci_oturum
    WHERE gun = ? AND ziyaretciId = ?
  `).get(seciliGun, vid);
  const olaylar = db.prepare(`
    SELECT ts, tur, yol, hedef, etiket, siteId
    FROM ziyaretci_olay
    WHERE gun = ? AND ziyaretciId = ?
    ORDER BY ts ASC
    LIMIT 200
  `).all(seciliGun, vid);
  return {
    ok: true,
    gun: seciliGun,
    oturum: oturum || null,
    olaylar,
  };
}
