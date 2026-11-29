/**
 * 📝 Ülkelere Göre Rehber Blogu Test Paketi (2026-11-29)
 *
 * Kullanım: node scripts/test-rehber-blog.mjs
 */
import fs from 'node:fs';
import {
  GLOBAL_BLOG_DIZIN_YOLLARI, blogDiziniHtml, blogYazisiHtml,
  blogSitemapKayitlari, rehberBlogBolumuHtml,
} from '../src/rehberBlog.js';
import { rehberDiziniHtml, globalRehberDiziniHtml } from '../src/rehberSayfalar.js';
import { llmsTxtOlustur } from '../src/geo.js';
import { closeDatabase } from '../src/store.js';

let gecen = 0; let toplam = 0;
const hatalar = [];
const kontrol = (ad, kosul, ek = '') => {
  toplam++;
  if (kosul) { gecen++; return true; }
  hatalar.push(ad + (ek ? ` — ${ek}` : ''));
  console.log(`  ✗ ${ad}${ek ? ' — ' + ek : ''}`);
  return false;
};

const KOK = 'https://baskihesap.tech';

console.log('\n1) 🗺️ Ülke rehber dizinlerinde blog entegrasyonu');
{
  const trRehber = rehberDiziniHtml(KOK, []);
  kontrol('TR /rehber içinde blog bölümü ve /rehber/blog linki var',
    trRehber.includes('Türkiye Rehber Blogu') && trRehber.includes('href="/rehber/blog"'));

  for (const [dil, bekli] of [
    ['en', 'US Guides Blog'],
    ['fr', 'Blog Guides France'],
    ['ja', '日本向けガイドブログ'],
  ]) {
    const html = globalRehberDiziniHtml(dil, KOK, []);
    kontrol(`${dil.toUpperCase()} /${dil}/guides içinde bölge blogu var`,
      html.includes(bekli) && html.includes(`href="${GLOBAL_BLOG_DIZIN_YOLLARI[dil]}"`));
  }
}

console.log('\n2) 🗂️ 4 ülke blog dizini + hreflang + Schema.org Blog');
for (const [dil, bekliH1] of [
  ['tr', 'Türkiye 3D Baskı'],
  ['en', 'United States 3D Printing'],
  ['fr', 'France &amp; Europe'],
  ['ja', '日本3Dプリンター'],
]) {
  const html = blogDiziniHtml(dil, KOK, []);
  kontrol(`${dil.toUpperCase()} blog dizini başlık, Blog JSON-LD, BreadcrumbList ve hreflang taşır`,
    html.includes(bekliH1)
    && html.includes('"@type":"Blog"')
    && html.includes('"@type":"BreadcrumbList"')
    && html.includes('rel="alternate" hreflang="tr"')
    && html.includes('rel="alternate" hreflang="en"')
    && html.includes('rel="alternate" hreflang="fr"')
    && html.includes('rel="alternate" hreflang="ja"')
    && html.includes('id="piyasa"'));
}

console.log('\n3) 📖 12 detaylı makale: BlogPosting + FAQPage + geo-ozet + tablo');
const sitemap = blogSitemapKayitlari();
kontrol('blogSitemapKayitlari 4 dizin + 12 yazı = 16 kayıt döndürür', sitemap.length === 16, String(sitemap.length));

const yazilar = sitemap.filter(x => x.yol !== GLOBAL_BLOG_DIZIN_YOLLARI[x.dil]);
kontrol('Her ülkede tam 3 blog yazısı vardır',
  ['tr', 'en', 'fr', 'ja'].every(d => yazilar.filter(y => y.dil === d).length === 3));

for (const y of yazilar) {
  const slug = y.yol.split('/').pop();
  const html = blogYazisiHtml(y.dil, slug, KOK, []);
  kontrol(`${y.dil}/${slug} eksiksiz render olur`,
    typeof html === 'string'
    && html.includes('"@type":"BlogPosting"')
    && html.includes('"speakable"')
    && html.includes('"@type":"FAQPage"')
    && html.includes('class="seo-fiyat-kutu geo-ozet"')
    && html.includes('class="seo-tablo"')
    && html.includes('id="b1"')
    && html.includes('id="piyasa"')
    && html.includes('id="sss"')
    && html.includes(`hreflang="x-default"`));
}

kontrol('olmayan blog slug için null döner',
  blogYazisiHtml('tr', 'olmayan-yazi-slug', KOK, []) === null
  && blogYazisiHtml('en', 'missing-post', KOK, []) === null);

console.log('\n4) 🔌 server.js rota sırası & llms.txt');
const srv = fs.readFileSync('server.js', 'utf8');
const idxBlog = srv.indexOf("app.get('/rehber/blog'");
const idxSlug = srv.indexOf("app.get(['/rehber/:slug'");
kontrol('/rehber/blog rotası /rehber/:slug öncesinde tanımlı',
  idxBlog > 0 && idxSlug > idxBlog, `${idxBlog} vs ${idxSlug}`);
kontrol('global blog dizini ve :slug rotaları tanımlı',
  srv.includes("app.get(['/en/guides/blog', '/fr/guides/blog', '/ja/guides/blog']")
  && srv.includes("app.get(['/en/guides/blog/:slug', '/fr/guides/blog/:slug', '/ja/guides/blog/:slug']")
  && srv.includes('blogSitemapKayitlari'));

const llms = llmsTxtOlustur(KOK);
kontrol('llms.txt 4 ülke blog hub URL’lerini listeler',
  ['/rehber/blog', '/en/guides/blog', '/fr/guides/blog', '/ja/guides/blog'].every(p => llms.includes(KOK + p)));

kontrol('rehberBlogBolumuHtml geçersiz dilde TR yedeğine düşer',
  rehberBlogBolumuHtml('xx').includes('/rehber/blog'));

try { closeDatabase(); } catch { /* kapalı */ }

console.log('\n' + '─'.repeat(48));
console.log(`REHBER-BLOG: ${gecen}/${toplam} kontrol geçti`);
if (hatalar.length) {
  console.log('Başarısız:', hatalar);
  process.exitCode = 1;
}
