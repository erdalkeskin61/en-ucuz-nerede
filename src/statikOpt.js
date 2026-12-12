/**
 * Statik varlık küçültme (CSS/JS), Brotli/Gzip ön-sıkıştırma ve önbellek katmanı.
 *
 * Diskteki okunabilir kaynak dosyaları (`public/style.css`, `public/app.js` vb.)
 * bozulmadan kalır; istemciye veya CDN'e ilk istekte mtime anahtarlı bellek
 * önbelleğinde küçültülür ve `br`/`gzip` olarak uzun ömürlü Cache-Control ile sunulur.
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import zlib from 'node:zlib';

const KATMAN_UZANTILARI = Object.freeze({
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
});

const GORSEL_UZANTILARI = new Set(['.png', '.jpg', '.jpeg', '.webp', '.avif', '.gif', '.ico', '.woff2']);
const REGEX_ONCEKI_KELIMELER = new Set([
  'return', 'typeof', 'void', 'delete', 'throw', 'case', 'in',
  'instanceof', 'of', 'await', 'yield', 'else', 'do', 'new', 'export', 'default',
]);

/** Yorumları ve gereksiz boşlukları temizleyerek güvenli CSS küçültmesi uygular. */
export function cssKucult(kaynak) {
  const src = String(kaynak || '');
  const parcalar = [];
  let i = 0;
  const n = src.length;

  while (i < n) {
    const ch = src[i];
    const next = src[i + 1];

    // String literalleri aynen koru
    if (ch === '"' || ch === "'") {
      const q = ch;
      let j = i + 1;
      while (j < n) {
        if (src[j] === '\\') { j += 2; continue; }
        if (src[j] === q) { j++; break; }
        j++;
      }
      parcalar.push(src.slice(i, j));
      i = j;
      continue;
    }

    // Yorumları atla
    if (ch === '/' && next === '*') {
      const bitis = src.indexOf('*/', i + 2);
      i = bitis === -1 ? n : bitis + 2;
      continue;
    }

    // url(...) içeriğini (özellikle data: URI) bozmadan koru
    if ((ch === 'u' || ch === 'U') && src.slice(i, i + 4).toLowerCase() === 'url(') {
      const q = src[i + 4];
      if (q !== '"' && q !== "'") {
        const kapanis = src.indexOf(')', i + 4);
        if (kapanis !== -1) {
          parcalar.push(src.slice(i, kapanis + 1));
          i = kapanis + 1;
          continue;
        }
      }
    }

    // Yatay/dikey boşlukları tek boşluğa indirge
    if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') {
      let j = i + 1;
      while (j < n && (src[j] === ' ' || src[j] === '\t' || src[j] === '\n' || src[j] === '\r')) j++;
      parcalar.push(' ');
      i = j;
      continue;
    }

    parcalar.push(ch);
    i++;
  }

  return parcalar
    .join('')
    .replace(/ *([{}:;,]) */g, (_m, sym) => sym)
    .replace(/;}/g, '}')
    .trim();
}

function slashRegexBaslatirMi(prevKind, prevWord) {
  if (!prevKind) return true;
  if (prevKind === 'punct') return true;
  if (prevKind === 'word') return REGEX_ONCEKI_KELIMELER.has(prevWord);
  return false;
}

/**
 * Karakter tarayıcıyla string, şablon literali (`...`) ve `/regex/` yapısını bozmadan
 * yalnızca JS yorumlarını ve satır içi gereksiz boşlukları/girintiyi temizler.
 */
export function jsYorumTemizle(kaynak) {
  const src = String(kaynak || '');
  const out = [];
  const tplBraceStack = [];
  let i = 0;
  const n = src.length;
  let prevKind = '';
  let prevWord = '';

  const okuString = (q) => {
    const start = i;
    i++;
    while (i < n) {
      if (src[i] === '\\') { i += 2; continue; }
      if (src[i] === q) { i++; break; }
      i++;
    }
    out.push(src.slice(start, i));
    prevKind = 'value';
    prevWord = '';
  };

  const okuTemplateDevam = (baslangicIndeksi) => {
    while (i < n) {
      const c = src[i];
      if (c === '\\') { i += 2; continue; }
      if (c === '`') {
        i++;
        out.push(src.slice(baslangicIndeksi, i));
        prevKind = 'value';
        prevWord = '';
        return;
      }
      if (c === '$' && src[i + 1] === '{') {
        i += 2;
        out.push(src.slice(baslangicIndeksi, i));
        tplBraceStack.push(1);
        prevKind = 'punct';
        prevWord = '';
        return;
      }
      i++;
    }
    out.push(src.slice(baslangicIndeksi, i));
  };

  const okuRegex = () => {
    const start = i;
    i++;
    let inClass = false;
    while (i < n) {
      const c = src[i];
      if (c === '\\') { i += 2; continue; }
      if (c === '[') { inClass = true; i++; continue; }
      if (c === ']') { inClass = false; i++; continue; }
      if (c === '\n' || c === '\r') break;
      if (c === '/' && !inClass) { i++; break; }
      i++;
    }
    while (i < n && /[a-z]/i.test(src[i])) i++;
    out.push(src.slice(start, i));
    prevKind = 'value';
    prevWord = '';
  };

  while (i < n) {
    const c = src[i];
    const next = src[i + 1];

    if (c === '"' || c === "'") { okuString(c); continue; }
    if (c === '`') {
      const s = i;
      i++;
      okuTemplateDevam(s);
      continue;
    }

    if (c === '/' && next === '/') {
      i += 2;
      while (i < n && src[i] !== '\n') i++;
      continue;
    }

    if (c === '/' && next === '*') {
      const bitis = src.indexOf('*/', i + 2);
      i = bitis === -1 ? n : bitis + 2;
      out.push(' ');
      continue;
    }

    if (c === '/' && slashRegexBaslatirMi(prevKind, prevWord)) {
      okuRegex();
      continue;
    }

    if (c === '{' && tplBraceStack.length > 0) {
      tplBraceStack[tplBraceStack.length - 1]++;
    } else if (c === '}' && tplBraceStack.length > 0) {
      tplBraceStack[tplBraceStack.length - 1]--;
      if (tplBraceStack[tplBraceStack.length - 1] === 0) {
        tplBraceStack.pop();
        const s = i;
        i++;
        okuTemplateDevam(s);
        continue;
      }
    }

    if (c === '\r') { i++; continue; }
    if (c === '\n') {
      out.push('\n');
      i++;
      // Satır sonundan sonra `)` veya `]` yoksa tek satırlık regex güvenliği korunur
      if (prevKind === 'word' && (prevWord === 'return' || prevWord === 'throw' || prevWord === 'break' || prevWord === 'continue')) {
        prevKind = 'punct';
        prevWord = '';
      }
      continue;
    }

    if (c === ' ' || c === '\t') {
      while (i < n && (src[i] === ' ' || src[i] === '\t')) i++;
      out.push(' ');
      continue;
    }

    if (/[A-Za-z_$]/.test(c)) {
      let j = i + 1;
      while (j < n && /[A-Za-z0-9_$]/.test(src[j])) j++;
      const word = src.slice(i, j);
      out.push(word);
      prevKind = 'word';
      prevWord = word;
      i = j;
      continue;
    }

    if (/[0-9]/.test(c)) {
      let j = i + 1;
      while (j < n && /[0-9A-Za-z_.]/.test(src[j])) j++;
      out.push(src.slice(i, j));
      prevKind = 'value';
      prevWord = '';
      i = j;
      continue;
    }

    if (c === ')' || c === ']') {
      out.push(c);
      prevKind = 'value';
      prevWord = '';
      i++;
      continue;
    }

    if ((c === '+' && next === '+') || (c === '-' && next === '-')) {
      out.push(c + next);
      prevKind = 'value';
      prevWord = '';
      i += 2;
      continue;
    }

    out.push(c);
    prevKind = 'punct';
    prevWord = '';
    i++;
  }

  return out
    .join('')
    .split('\n')
    .map((satir) => satir.trim())
    .filter(Boolean)
    .join('\n');
}

/** Klasik JS dosyalarını VM derlemesiyle doğrular; sorun varsa ham içeriğe geri döner. */
export function jsKucultGuvenli(kaynak) {
  const ham = String(kaynak || '');
  const esmMi = /^\s*(?:import|export)\s/m.test(ham);
  try {
    const temiz = jsYorumTemizle(ham);
    if (!temiz) return ham;
    if (!esmMi) new vm.Script(temiz);
    return temiz;
  } catch {
    return ham;
  }
}

function varlikHazirla(tamYol, ext, baseAdi, mtimeMs) {
  const hamBuffer = fs.readFileSync(tamYol);
  const zatenMin = /\.min\.(?:js|css)$/i.test(baseAdi);
  let ciktiBuffer = hamBuffer;

  if (!zatenMin && ext === '.css') {
    ciktiBuffer = Buffer.from(cssKucult(hamBuffer.toString('utf8')), 'utf8');
  } else if (!zatenMin && (ext === '.js' || ext === '.mjs')) {
    ciktiBuffer = Buffer.from(jsKucultGuvenli(hamBuffer.toString('utf8')), 'utf8');
  }

  const br = ciktiBuffer.length >= 512
    ? zlib.brotliCompressSync(ciktiBuffer, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 } })
    : null;
  const gz = ciktiBuffer.length >= 512
    ? zlib.gzipSync(ciktiBuffer, { level: 7 })
    : null;
  const etag = `W/"${mtimeMs.toString(36)}-${ciktiBuffer.length.toString(36)}"`;

  return { mtimeMs, contentType: KATMAN_UZANTILARI[ext], raw: ciktiBuffer, br, gz, etag };
}

/**
 * `public/` dizinindeki metin tabanlı statik varlıkları küçültülmüş + Brotli/Gzip
 * sıkıştırılmış ve uzun ömürlü önbellek başlıklarıyla sunar.
 */
export function statikVarlikKatmani(publicDir) {
  const kok = path.resolve(publicDir);
  const onbellek = new Map();

  return function statikOptMiddleware(req, res, next) {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    if (req.headers.range) return next();

    const temizYol = String(req.path || '/');
    if (temizYol === '/sw.js' || temizYol === '/') return next();

    const ext = path.extname(temizYol).toLowerCase();
    if (!KATMAN_UZANTILARI[ext]) return next();

    let cozulmus;
    try {
      cozulmus = path.resolve(kok, '.' + path.posix.normalize('/' + temizYol));
    } catch {
      return next();
    }
    if (!cozulmus.startsWith(kok + path.sep)) return next();

    let stat;
    try {
      stat = fs.statSync(cozulmus);
      if (!stat.isFile()) return next();
    } catch {
      return next();
    }

    let kayit = onbellek.get(cozulmus);
    if (!kayit || kayit.mtimeMs !== stat.mtimeMs) {
      kayit = varlikHazirla(cozulmus, ext, path.basename(cozulmus), stat.mtimeMs);
      if (onbellek.size > 250) onbellek.clear();
      onbellek.set(cozulmus, kayit);
    }

    const surumParam = typeof req.query?.v === 'string' && req.query.v.length > 0;
    const cacheHeader = (surumParam || /\.min\./i.test(temizYol))
      ? 'public, max-age=31536000, immutable'
      : 'public, max-age=2592000, stale-while-revalidate=604800';

    res.setHeader('Content-Type', kayit.contentType);
    res.setHeader('Cache-Control', cacheHeader);
    res.setHeader('ETag', kayit.etag);
    res.setHeader('Vary', 'Accept-Encoding');

    if (req.headers['if-none-match'] === kayit.etag) {
      return res.status(304).end();
    }

    const accept = String(req.headers['accept-encoding'] || '').toLowerCase();
    let payload = kayit.raw;
    if (accept.includes('br') && kayit.br && kayit.br.length < kayit.raw.length) {
      res.setHeader('Content-Encoding', 'br');
      payload = kayit.br;
    } else if (accept.includes('gzip') && kayit.gz && kayit.gz.length < kayit.raw.length) {
      res.setHeader('Content-Encoding', 'gzip');
      payload = kayit.gz;
    }

    res.setHeader('Content-Length', String(payload.length));
    if (req.method === 'HEAD') return res.status(200).end();
    return res.status(200).send(payload);
  };
}

/** `express.static` için görsel/font/HTML önbellek başlığı ayarlayıcısı. */
export function statikBaslikAyarla(res, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.html') {
    res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
    return;
  }
  if (GORSEL_UZANTILARI.has(ext) || filePath.includes(`${path.sep}vendor${path.sep}`)) {
    res.setHeader('Cache-Control', 'public, max-age=2592000, stale-while-revalidate=604800');
  }
}
