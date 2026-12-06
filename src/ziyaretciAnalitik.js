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

const BOT_RE = /bot\b|crawler|spider|slurp|mediapartners|facebookexternalhit|meta-externalagent|whatsapp|telegrambot|discordbot|linkedinbot|slackbot|twitterbot|pinterest|curl\/|wget\/|python-requests|python-urllib|httpx|go-http-client|axios\/|node-fetch|undici|okhttp|java\/|headlesschrome|playwright|puppeteer|phantomjs|selenium|lighthouse|pagespeed|uptimerobot|pingdom|statuscake|betterstack|hetrixtools|ahrefs|semrush|mj12bot|dotbot|petalbot|amazonbot|bytespider|barkrowler|dataforseo|censys|shodan|zgrab|gptbot|oai-searchbot|claudebot|perplexitybot|applebot|yandex|bingpreview|duckduckbot|google-inspectiontool|googleother/i;

const TR_TARIH_FMT = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Istanbul',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const TR_SAAT_FMT = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Istanbul',
  hour: '2-digit',
  hour12: false,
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

/** Verilen zaman damgasının İstanbul yerel saatini (`0`–`23`) döndürür. */
export function yerelSaat(ts = Date.now()) {
  try {
    const h = Number(TR_SAAT_FMT.format(new Date(ts)));
    return Number.isFinite(h) ? h % 24 : new Date(ts).getHours();
  } catch {
    return new Date(ts).getHours();
  }
}

function kolonlariGarantile(db, tablo, ekler) {
  const mevcut = new Set(db.prepare(`PRAGMA table_info(${tablo})`).all().map(r => r.name));
  for (const [ad, tanim] of ekler) {
    if (!mevcut.has(ad)) {
      db.exec(`ALTER TABLE ${tablo} ADD COLUMN ${ad} ${tanim};`);
    }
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
      ilkTamYol      TEXT,
      sonTamYol      TEXT,
      ekran          TEXT,
      jsDogrulandi   INTEGER NOT NULL DEFAULT 0,
      aktifSureSn    INTEGER NOT NULL DEFAULT 0,
      maksKaydirma   INTEGER NOT NULL DEFAULT 0,
      utmKaynak      TEXT,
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
      tamYol         TEXT,
      hedef          TEXT,
      etiket         TEXT,
      siteId         TEXT,
      botMu          INTEGER NOT NULL DEFAULT 0
    );

    CREATE INDEX IF NOT EXISTS idx_zo_gun_ts ON ziyaretci_oturum(gun, sonTs DESC);
    CREATE INDEX IF NOT EXISTS idx_zo_vid_gun ON ziyaretci_oturum(ziyaretciId, gun);
    CREATE INDEX IF NOT EXISTS idx_ze_gun_ts ON ziyaretci_olay(gun, ts DESC);
    CREATE INDEX IF NOT EXISTS idx_ze_gun_vid ON ziyaretci_olay(gun, ziyaretciId, ts ASC);
  `);
  kolonlariGarantile(db, 'ziyaretci_oturum', [
    ['ilkTamYol', 'TEXT'],
    ['sonTamYol', 'TEXT'],
    ['ekran', 'TEXT'],
    ['jsDogrulandi', 'INTEGER NOT NULL DEFAULT 0'],
    ['aktifSureSn', 'INTEGER NOT NULL DEFAULT 0'],
    ['maksKaydirma', 'INTEGER NOT NULL DEFAULT 0'],
    ['utmKaynak', 'TEXT'],
  ]);
  kolonlariGarantile(db, 'ziyaretci_olay', [
    ['tamYol', 'TEXT'],
  ]);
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

const TUTULAN_SORGULAR = ['q', 'url', 'kategori', 'category', 'sirala', 'utm_source', 'utm_campaign'];

function tamYolTemizle(tamYol, temizYol) {
  const s = String(tamYol || '').trim();
  if (!s) return temizYol;
  try {
    const u = s.startsWith('http') ? new URL(s) : new URL(s, 'https://baskihesap.tech');
    const secili = new URLSearchParams();
    for (const k of TUTULAN_SORGULAR) {
      const v = u.searchParams.get(k);
      if (v) secili.set(k, v.slice(0, 80));
    }
    const qs = secili.toString();
    return (qs ? `${temizYol}?${qs}` : temizYol).slice(0, 220);
  } catch {
    return temizYol;
  }
}

function ekranTemizle(ekran) {
  const s = String(ekran || '').trim();
  return /^\d{3,4}x\d{3,4}$/i.test(s) ? s.toLowerCase() : null;
}

function utmCikar(tamYol) {
  try {
    if (!tamYol || !String(tamYol).includes('utm_')) return null;
    const u = String(tamYol).startsWith('http') ? new URL(tamYol) : new URL(tamYol, 'https://baskihesap.tech');
    const src = (u.searchParams.get('utm_source') || '').trim().slice(0, 40);
    const cmp = (u.searchParams.get('utm_campaign') || '').trim().slice(0, 40);
    if (!src && !cmp) return null;
    return [src, cmp].filter(Boolean).join(' / ').slice(0, 80);
  } catch {
    return null;
  }
}

/** Ziyaretçi sayfa görüntüleme, tıklama veya okuma süresi (`cikis`) olayını kaydeder. */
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

    const db = dbBaglantisi();

    // Gerçek okuma süresi + kaydırma derinliği bildirimi (tıklama/sayfa sayısını şişirmez)
    if (veri.tur === 'cikis') {
      const ekSure = Math.max(0, Math.min(1800, Math.round(Number(veri.sureSn) || 0)));
      const kaydirma = Math.max(0, Math.min(100, Math.round(Number(veri.kaydirma) || 0)));
      const ekran = ekranTemizle(veri.ekran);
      if (ekSure > 0 || kaydirma > 0) {
        db.prepare(`
          UPDATE ziyaretci_oturum
          SET aktifSureSn = MIN(14400, aktifSureSn + ?),
              maksKaydirma = MAX(maksKaydirma, ?),
              jsDogrulandi = 1,
              ekran = COALESCE(?, ekran),
              sonTs = MAX(sonTs, ?)
          WHERE gun = ? AND ziyaretciId = ?
        `).run(ekSure, kaydirma, ekran, ts, gun, ziyaretciId);
      }
      return { ziyaretciId, gun, tur: 'cikis', ekSure, kaydirma };
    }

    const tamYol = tamYolTemizle(veri.tamYol || req?.originalUrl || veri.yol || req?.path || '/', yol);
    const utmKaynak = utmCikar(tamYol);
    const ekran = ekranTemizle(veri.ekran);
    const jsMi = veri.istemci === true || Boolean(ekran) || (veri.tur && veri.tur !== 'sayfa') ? 1 : 0;
    const tur = ['sayfa', 'tiklama', 'magaza', 'buton', 'arama'].includes(veri.tur) ? veri.tur : 'sayfa';
    const kaynak = kaynakCoz(veri.ref || req?.headers?.referer || '', req?.headers?.host || '');
    const hedef = veri.hedef ? String(veri.hedef).trim().slice(0, 260) : null;
    const etiket = veri.etiket ? String(veri.etiket).trim().replace(/\s+/g, ' ').slice(0, 120) : null;
    const siteId = veri.siteId ? String(veri.siteId).trim().toLowerCase().slice(0, 40) : null;

    // Sunucu + istemci çift sayfa kaydını engelle (8 sn içinde aynı ziyaretçi + aynı yol).
    // İstemci JS doğrulaması/ekran çözünürlüğü gelirse oturum satırını yine de günceller.
    if (tur === 'sayfa') {
      const son = db.prepare(`
        SELECT id FROM ziyaretci_olay
        WHERE gun = ? AND ziyaretciId = ? AND tur = 'sayfa' AND yol = ? AND ts >= ?
        LIMIT 1
      `).get(gun, ziyaretciId, yol, ts - 8000);
      if (son) {
        if (jsMi || ekran || tamYol !== yol || utmKaynak) {
          db.prepare(`
            UPDATE ziyaretci_oturum
            SET jsDogrulandi = MAX(jsDogrulandi, ?),
                ekran = COALESCE(?, ekran),
                utmKaynak = COALESCE(utmKaynak, ?),
                ilkTamYol = CASE WHEN ilkTamYol IS NULL OR ilkTamYol = ilkYol THEN ? ELSE ilkTamYol END,
                sonTamYol = ?,
                sonTs = MAX(sonTs, ?)
            WHERE gun = ? AND ziyaretciId = ?
          `).run(jsMi, ekran, utmKaynak, tamYol, tamYol, ts, gun, ziyaretciId);
        }
        return { ziyaretciId, tekrar: true, jsDogrulandi: Boolean(jsMi) };
      }
    }

    const sayfaArtis = tur === 'sayfa' ? 1 : 0;
    const tikArtis = tur === 'sayfa' ? 0 : 1;
    const oturumKaynak = kaynak === 'Site İçi' ? 'Doğrudan' : kaynak;

    db.prepare(`
      INSERT INTO ziyaretci_oturum (
        gun, ziyaretciId, ipMask, ulke, cihaz, isletim, tarayici, dil,
        kaynak, ilkYol, sonYol, ilkTamYol, sonTamYol, ekran, jsDogrulandi, utmKaynak,
        ilkTs, sonTs, sayfaSayisi, tiklamaSayisi, botMu
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(gun, ziyaretciId) DO UPDATE SET
        sonYol = excluded.sonYol,
        sonTamYol = excluded.sonTamYol,
        ekran = COALESCE(excluded.ekran, ziyaretci_oturum.ekran),
        utmKaynak = COALESCE(ziyaretci_oturum.utmKaynak, excluded.utmKaynak),
        jsDogrulandi = MAX(ziyaretci_oturum.jsDogrulandi, excluded.jsDogrulandi),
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
      oturumKaynak, yol, yol, tamYol, tamYol, ekran, jsMi, utmKaynak,
      ts, ts, sayfaArtis, tikArtis, botMu ? 1 : 0,
    );

    db.prepare(`
      INSERT INTO ziyaretci_olay (gun, ts, ziyaretciId, tur, yol, tamYol, hedef, etiket, siteId, botMu)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(gun, ts, ziyaretciId, tur, yol, tamYol, hedef, etiket, siteId, botMu ? 1 : 0);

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
        SUM(CASE WHEN jsDogrulandi = 1 THEN 1 ELSE 0 END) AS gercekTekil,
        COALESCE(SUM(CASE WHEN jsDogrulandi = 1 THEN sayfaSayisi ELSE 0 END), 0) AS gercekSayfa,
        COALESCE(SUM(sayfaSayisi), 0) AS sayfa,
        COALESCE(SUM(tiklamaSayisi), 0) AS tiklama
      FROM ziyaretci_oturum
      WHERE gun = ? AND botMu = 0
    `).get(gun);
    const aktif15 = db.prepare(`
      SELECT COUNT(*) AS c FROM ziyaretci_oturum
      WHERE gun = ? AND botMu = 0 AND jsDogrulandi = 1 AND sonTs >= ?
    `).get(gun, Date.now() - 15 * 60 * 1000);
    return {
      gun,
      tekil: Number(r?.tekil || 0),
      gercekTekil: Number(r?.gercekTekil || 0),
      gercekSayfa: Number(r?.gercekSayfa || 0),
      sayfa: Number(r?.sayfa || 0),
      tiklama: Number(r?.tiklama || 0),
      aktifSon15Dk: Number(aktif15?.c || 0),
    };
  } catch {
    return { gun: yerelGun(), tekil: 0, gercekTekil: 0, gercekSayfa: 0, sayfa: 0, tiklama: 0, aktifSon15Dk: 0 };
  }
}

/** Admin paneli için kapsamlı günlük ziyaretçi, tıklama, saatlik dağılım ve canlı akış raporu. */
export function ziyaretciRaporu({
  gun = null,
  gunSayisi = 14,
  botDahil = false,
  sadeceJs = false,
  kendiVid = null,
  kendiHaric = false,
} = {}) {
  semaOlustur();
  const db = dbBaglantisi();
  const bugun = yerelGun();
  const seciliGun = /^\d{4}-\d{2}-\d{2}$/.test(String(gun || '')) ? String(gun) : bugun;
  const pencere = Math.max(3, Math.min(30, Number(gunSayisi) || 14));
  const temizKendi = temizVid(kendiVid);

  const oturumKosul = [];
  const olayKosul = [];
  const oturumPar = [seciliGun];
  const olayPar = [seciliGun];

  if (!botDahil) {
    oturumKosul.push('botMu = 0');
    olayKosul.push('botMu = 0');
  }
  if (sadeceJs) {
    oturumKosul.push('jsDogrulandi = 1');
    olayKosul.push(`ziyaretciId IN (SELECT ziyaretciId FROM ziyaretci_oturum WHERE gun = ? AND jsDogrulandi = 1)`);
    olayPar.push(seciliGun);
  }
  if (kendiHaric && temizKendi) {
    oturumKosul.push('ziyaretciId != ?');
    olayKosul.push('ziyaretciId != ?');
    oturumPar.push(temizKendi);
    olayPar.push(temizKendi);
  }

  const oturumWhere = oturumKosul.length ? 'AND ' + oturumKosul.join(' AND ') : '';
  const olayWhere = olayKosul.length ? 'AND ' + olayKosul.join(' AND ') : '';

  // 1) Son N gün trendi (boş günler 0 ile doldurulur)
  const gunListesi = [];
  const simdi = Date.now();
  for (let i = pencere - 1; i >= 0; i--) {
    gunListesi.push(yerelGun(simdi - i * GUN_MS));
  }
  const ilkGun = gunListesi[0];
  const trendMap = new Map();
  const trendKendiFiltre = (kendiHaric && temizKendi) ? 'AND ziyaretciId != ?' : '';
  const trendPar = (kendiHaric && temizKendi) ? [ilkGun, temizKendi] : [ilkGun];
  for (const r of db.prepare(`
    SELECT gun,
      SUM(CASE WHEN botMu = 0 THEN 1 ELSE 0 END) AS tekil,
      SUM(CASE WHEN botMu = 0 AND jsDogrulandi = 1 THEN 1 ELSE 0 END) AS jsTekil,
      SUM(CASE WHEN botMu = 0 THEN sayfaSayisi ELSE 0 END) AS sayfa,
      SUM(CASE WHEN botMu = 0 THEN tiklamaSayisi ELSE 0 END) AS tiklama,
      SUM(CASE WHEN botMu = 1 THEN 1 ELSE 0 END) AS bot
    FROM ziyaretci_oturum
    WHERE gun >= ? ${trendKendiFiltre}
    GROUP BY gun
  `).all(...trendPar)) {
    trendMap.set(r.gun, r);
  }
  const gunlukTrend = gunListesi.map((g) => {
    const r = trendMap.get(g);
    return {
      gun: g,
      tekilZiyaretci: Number(r?.tekil || 0),
      jsTekil: Number(r?.jsTekil || 0),
      sayfaGoruntuleme: Number(r?.sayfa || 0),
      tiklama: Number(r?.tiklama || 0),
      bot: Number(r?.bot || 0),
    };
  });

  // 2) Seçili gün özeti (daima şeffaf kırılımla)
  const ozKendi = (kendiHaric && temizKendi) ? 'AND ziyaretciId != ?' : '';
  const ozPar = (kendiHaric && temizKendi) ? [seciliGun, temizKendi] : [seciliGun];
  const oz = db.prepare(`
    SELECT
      SUM(CASE WHEN botMu = 0 THEN 1 ELSE 0 END) AS hamTekil,
      SUM(CASE WHEN botMu = 0 AND jsDogrulandi = 1 THEN 1 ELSE 0 END) AS jsDogrulandiSayisi,
      SUM(CASE WHEN botMu = 0 AND jsDogrulandi = 0 THEN 1 ELSE 0 END) AS jsYokSayisi,
      SUM(CASE WHEN botMu = 1 THEN 1 ELSE 0 END) AS bot
    FROM ziyaretci_oturum
    WHERE gun = ? ${ozKendi}
  `).get(...ozPar);

  const aktifOzet = db.prepare(`
    SELECT
      COUNT(*) AS tekil,
      COALESCE(SUM(sayfaSayisi), 0) AS sayfa,
      COALESCE(SUM(tiklamaSayisi), 0) AS tiklama
    FROM ziyaretci_oturum
    WHERE gun = ? ${oturumWhere}
  `).get(...oturumPar);

  const turDagilimi = { sayfa: 0, buton: 0, tiklama: 0, arama: 0, magaza: 0 };
  for (const r of db.prepare(`
    SELECT tur, COUNT(*) AS c FROM ziyaretci_olay
    WHERE gun = ? ${olayWhere}
    GROUP BY tur
  `).all(...olayPar)) {
    if (r.tur in turDagilimi) turDagilimi[r.tur] = Number(r.c || 0);
  }

  const donusumluZiyaretci = db.prepare(`
    SELECT COUNT(DISTINCT ziyaretciId) AS c FROM ziyaretci_olay
    WHERE gun = ? AND tur = 'magaza' ${olayWhere}
  `).get(...olayPar);

  const aktif15 = seciliGun === bugun
    ? db.prepare(`
        SELECT COUNT(*) AS c FROM ziyaretci_oturum
        WHERE gun = ? ${oturumWhere} AND sonTs >= ?
      `).get(...oturumPar, simdi - 15 * 60 * 1000)
    : { c: 0 };

  // 2b) Seçili gün için 24 saatlik dağılım
  const saatlikBuckets = Array.from({ length: 24 }, (_, h) => ({
    saat: h,
    etiket: String(h).padStart(2, '0') + ':00',
    _z: new Set(),
    sayfa: 0,
    tiklama: 0,
  }));
  for (const ev of db.prepare(`
    SELECT ts, ziyaretciId, tur FROM ziyaretci_olay
    WHERE gun = ? ${olayWhere}
  `).all(...olayPar)) {
    const h = yerelSaat(ev.ts);
    const b = saatlikBuckets[h];
    if (!b) continue;
    b._z.add(ev.ziyaretciId);
    if (ev.tur === 'sayfa') b.sayfa++;
    else b.tiklama++;
  }
  const saatlikDagilim = saatlikBuckets.map(b => ({
    saat: b.saat,
    etiket: b.etiket,
    tekil: b._z.size,
    sayfa: b.sayfa,
    tiklama: b.tiklama,
  }));

  // 3) Seçili gündeki tekil ziyaretçiler (her biri ayırt edici verilerle)
  const ziyaretciSatirlari = db.prepare(`
    SELECT ziyaretciId, ipMask, ulke, cihaz, isletim, tarayici, dil,
           kaynak, ilkYol, sonYol, ilkTamYol, sonTamYol, ekran, jsDogrulandi,
           aktifSureSn, maksKaydirma, utmKaynak,
           ilkTs, sonTs, sayfaSayisi, tiklamaSayisi, botMu,
           EXISTS(
             SELECT 1 FROM ziyaretci_oturum onceki
             WHERE onceki.ziyaretciId = ziyaretci_oturum.ziyaretciId AND onceki.gun < ziyaretci_oturum.gun
           ) AS tekrarGelen
    FROM ziyaretci_oturum
    WHERE gun = ? ${oturumWhere}
    ORDER BY sonTs DESC
    LIMIT 150
  `).all(...oturumPar);

  const sonOlayStmt = db.prepare(`
    SELECT tur, yol, tamYol, etiket, hedef, siteId, ts
    FROM ziyaretci_olay
    WHERE gun = ? AND ziyaretciId = ? AND tur != 'sayfa'
    ORDER BY ts DESC
    LIMIT 4
  `);
  const sayimStmt = db.prepare(`
    SELECT
      SUM(CASE WHEN tur = 'magaza' THEN 1 ELSE 0 END) AS magaza,
      SUM(CASE WHEN tur = 'arama' THEN 1 ELSE 0 END) AS arama
    FROM ziyaretci_olay
    WHERE gun = ? AND ziyaretciId = ?
  `);

  const ziyaretciler = ziyaretciSatirlari.map((z) => {
    const tiklar = sonOlayStmt.all(seciliGun, z.ziyaretciId);
    const say = sayimStmt.get(seciliGun, z.ziyaretciId) || {};
    const zamanFarkiSn = Math.max(0, Math.round((Number(z.sonTs) - Number(z.ilkTs)) / 1000));
    const aktifSureSn = Math.max(0, Number(z.aktifSureSn || 0));
    const sureSn = Math.max(zamanFarkiSn, aktifSureSn);
    const maksKaydirma = Math.max(0, Math.min(100, Number(z.maksKaydirma || 0)));
    const aktifSimdi = seciliGun === bugun && (simdi - Number(z.sonTs || 0)) <= 15 * 60 * 1000;
    return {
      ...z,
      botMu: z.botMu === 1,
      jsDogrulandi: z.jsDogrulandi === 1 || Number(z.tiklamaSayisi || 0) > 0,
      tekrarGelen: z.tekrarGelen === 1,
      kendiMi: Boolean(temizKendi && z.ziyaretciId === temizKendi),
      aktifSimdi,
      sureSn,
      aktifSureSn,
      maksKaydirma,
      magazaTiklama: Number(say.magaza || 0),
      aramaSayisi: Number(say.arama || 0),
      sonTiklamalar: tiklar.map(t => ({
        tur: t.tur,
        etiket: t.etiket || t.siteId || t.hedef || t.yol,
        hedef: t.hedef,
        siteId: t.siteId,
        yol: t.yol,
        ts: t.ts,
      })),
    };
  });

  // 3a) Dönüşüm hunisi, ortalama kalış/okuma ve bir önceki gün kıyaslaması
  const dunTarih = (() => {
    const t = Date.parse(`${seciliGun}T12:00:00Z`);
    return Number.isFinite(t) ? yerelGun(t - GUN_MS) : null;
  })();
  let dunOzet = { gun: dunTarih, tekil: 0, sayfa: 0, tiklama: 0, magaza: 0 };
  if (dunTarih) {
    const dunPar = [dunTarih, ...oturumPar.slice(1)];
    const dOz = db.prepare(`
      SELECT COUNT(*) AS tekil, COALESCE(SUM(sayfaSayisi), 0) AS sayfa, COALESCE(SUM(tiklamaSayisi), 0) AS tiklama
      FROM ziyaretci_oturum
      WHERE gun = ? ${oturumWhere}
    `).get(...dunPar);
    const dunOlayPar = [dunTarih, ...olayPar.slice(1).map((p, i) => (sadeceJs && i === 0 ? dunTarih : p))];
    const dMag = db.prepare(`
      SELECT COUNT(*) AS c FROM ziyaretci_olay
      WHERE gun = ? AND tur = 'magaza' ${olayWhere}
    `).get(...dunOlayPar);
    dunOzet = {
      gun: dunTarih,
      tekil: Number(dOz?.tekil || 0),
      sayfa: Number(dOz?.sayfa || 0),
      tiklama: Number(dOz?.tiklama || 0),
      magaza: Number(dMag?.c || 0),
    };
  }

  const giren = ziyaretciler.length;
  const inceleyen = ziyaretciler.filter(z => z.sayfaSayisi >= 2 || z.sureSn >= 15 || z.maksKaydirma >= 40 || z.tiklamaSayisi >= 1).length;
  const etkilesen = ziyaretciler.filter(z => z.tiklamaSayisi >= 1).length;
  const magazaGiden = ziyaretciler.filter(z => z.magazaTiklama >= 1).length;
  const tekrarGelenSayisi = ziyaretciler.filter(z => z.tekrarGelen).length;
  const yeniSayisi = Math.max(0, giren - tekrarGelenSayisi);
  const sureli = ziyaretciler.filter(z => z.sureSn > 0);
  const ortSureSn = sureli.length ? Math.round(sureli.reduce((s, z) => s + z.sureSn, 0) / sureli.length) : 0;
  const kaydirmali = ziyaretciler.filter(z => z.maksKaydirma > 0);
  const ortKaydirma = kaydirmali.length ? Math.round(kaydirmali.reduce((s, z) => s + z.maksKaydirma, 0) / kaydirmali.length) : 0;
  const hemenCikmaOrani = giren > 0 ? Math.round(((giren - inceleyen) / giren) * 100) : 0;

  const huni = {
    giren,
    inceleyen,
    etkilesen,
    magazaGiden,
    hemenCikmaOrani,
    ortSureSn,
    ortKaydirma,
    tekrarGelenSayisi,
    yeniSayisi,
  };

  // 3b) Canlı hareket akışı (seçili günün son 40 eylemi, tüm ziyaretçiler bir arada)
  const canliKosul = [];
  const canliPar = [seciliGun];
  if (!botDahil) canliKosul.push('e.botMu = 0');
  if (sadeceJs) canliKosul.push('o.jsDogrulandi = 1');
  if (kendiHaric && temizKendi) {
    canliKosul.push('e.ziyaretciId != ?');
    canliPar.push(temizKendi);
  }
  const canliWhere = canliKosul.length ? 'AND ' + canliKosul.join(' AND ') : '';

  const canliAkis = db.prepare(`
    SELECT e.ts, e.ziyaretciId, e.tur, e.yol, e.tamYol, e.hedef, e.etiket, e.siteId,
           o.ulke, o.ipMask, o.cihaz, o.tarayici, o.kaynak, o.jsDogrulandi, o.botMu
    FROM ziyaretci_olay e
    LEFT JOIN ziyaretci_oturum o ON o.gun = e.gun AND o.ziyaretciId = e.ziyaretciId
    WHERE e.gun = ? ${canliWhere}
    ORDER BY e.ts DESC
    LIMIT 40
  `).all(...canliPar).map(r => ({
    ...r,
    botMu: r.botMu === 1,
    jsDogrulandi: r.jsDogrulandi === 1,
    kendiMi: Boolean(temizKendi && r.ziyaretciId === temizKendi),
  }));

  // 4) En çok ziyaret edilen sayfalar
  const enCokSayfalar = db.prepare(`
    SELECT yol, COUNT(*) AS goruntuleme, COUNT(DISTINCT ziyaretciId) AS tekil
    FROM ziyaretci_olay
    WHERE gun = ? AND tur = 'sayfa' ${olayWhere}
    GROUP BY yol
    ORDER BY goruntuleme DESC
    LIMIT 15
  `).all(...olayPar);

  // 5) En çok gidilen mağazalar (ayrı gelir/dönüşüm analizi)
  const enCokMagazalar = db.prepare(`
    SELECT
      COALESCE(NULLIF(siteId, ''), NULLIF(etiket, ''), NULLIF(hedef, ''), 'Mağaza') AS magaza,
      MAX(etiket) AS ornekUrun,
      COUNT(*) AS adet,
      COUNT(DISTINCT ziyaretciId) AS tekil
    FROM ziyaretci_olay
    WHERE gun = ? AND tur = 'magaza' ${olayWhere}
    GROUP BY magaza
    ORDER BY adet DESC
    LIMIT 12
  `).all(...olayPar);

  // 5b) En çok yapılan aramalar (kullanıcı talebi)
  const enCokAramalar = db.prepare(`
    SELECT
      COALESCE(NULLIF(etiket, ''), NULLIF(hedef, ''), '—') AS sorgu,
      COUNT(*) AS adet,
      COUNT(DISTINCT ziyaretciId) AS tekil
    FROM ziyaretci_olay
    WHERE gun = ? AND tur = 'arama' ${olayWhere}
    GROUP BY LOWER(sorgu)
    ORDER BY adet DESC
    LIMIT 12
  `).all(...olayPar);

  // 5c) En çok tıklanan öğeler & mağazalar (genel)
  const enCokTiklananlar = db.prepare(`
    SELECT
      tur,
      COALESCE(NULLIF(etiket, ''), NULLIF(siteId, ''), NULLIF(hedef, ''), yol) AS ad,
      MAX(hedef) AS hedef,
      MAX(siteId) AS siteId,
      COUNT(*) AS adet,
      COUNT(DISTINCT ziyaretciId) AS tekil
    FROM ziyaretci_olay
    WHERE gun = ? AND tur != 'sayfa' ${olayWhere}
    GROUP BY tur, ad
    ORDER BY adet DESC
    LIMIT 20
  `).all(...olayPar);

  // 6) Trafik kaynakları & cihaz / ülke dağılımı
  const kaynaklar = db.prepare(`
    SELECT COALESCE(NULLIF(kaynak, ''), 'Doğrudan') AS kaynak, COUNT(*) AS tekil
    FROM ziyaretci_oturum
    WHERE gun = ? ${oturumWhere}
    GROUP BY kaynak
    ORDER BY tekil DESC
    LIMIT 10
  `).all(...oturumPar);

  const cihazlar = db.prepare(`
    SELECT COALESCE(NULLIF(cihaz, ''), 'Diğer') AS cihaz, COUNT(*) AS tekil
    FROM ziyaretci_oturum
    WHERE gun = ? ${oturumWhere}
    GROUP BY cihaz
    ORDER BY tekil DESC
  `).all(...oturumPar);

  const ulkeler = db.prepare(`
    SELECT COALESCE(NULLIF(ulke, ''), '—') AS ulke, COUNT(*) AS tekil
    FROM ziyaretci_oturum
    WHERE gun = ? ${oturumWhere}
    GROUP BY ulke
    ORDER BY tekil DESC
    LIMIT 10
  `).all(...oturumPar);

  return {
    ok: true,
    bugun,
    simdiSaat: yerelSaat(simdi),
    seciliGun,
    kendiVid: temizKendi || null,
    filtreler: {
      botDahil: Boolean(botDahil),
      sadeceJs: Boolean(sadeceJs),
      kendiHaric: Boolean(kendiHaric),
    },
    ozet: {
      tekilZiyaretci: Number(aktifOzet?.tekil || 0),
      hamTekil: Number(oz?.hamTekil || 0),
      jsDogrulandiSayisi: Number(oz?.jsDogrulandiSayisi || 0),
      jsYokSayisi: Number(oz?.jsYokSayisi || 0),
      sayfaGoruntuleme: Number(aktifOzet?.sayfa || 0),
      tiklama: Number(aktifOzet?.tiklama || 0),
      magazaTiklama: turDagilimi.magaza,
      aramaSayisi: turDagilimi.arama,
      butonTiklama: turDagilimi.buton,
      linkTiklama: turDagilimi.tiklama,
      donusumluZiyaretci: Number(donusumluZiyaretci?.c || 0),
      botZiyaretci: Number(oz?.bot || 0),
      aktifSon15Dk: Number(aktif15?.c || 0),
    },
    dunOzet,
    huni,
    gunlukTrend,
    saatlikDagilim,
    ziyaretciler,
    canliAkis,
    enCokSayfalar,
    enCokMagazalar,
    enCokAramalar,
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
           kaynak, ilkYol, sonYol, ilkTamYol, sonTamYol, ekran, jsDogrulandi,
           ilkTs, sonTs, sayfaSayisi, tiklamaSayisi, botMu
    FROM ziyaretci_oturum
    WHERE gun = ? AND ziyaretciId = ?
  `).get(seciliGun, vid);
  const olaylar = db.prepare(`
    SELECT ts, tur, yol, tamYol, hedef, etiket, siteId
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
