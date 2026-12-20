/**
 * Özel Türk e-ticaret HTML katalog / arama kartı ayrıştırıcıları.
 * Hem mağaza adaptörleri (`yeni2.js`) hem katalog senkronizasyonu (`katalogSync.js`)
 * tarafından döngüsel import oluşmadan paylaşılır.
 */
import { decodeEntities, parseNum, absUrl, gercekMarkaBul } from '../util.js';

/** Craft 3D Online kategori ve arama HTML'indeki .product-cart-wrap kartlarını ayıklar. */
export function craft3dKartlariAyikla(html, base = 'https://www.craft3donline.com.tr') {
  const ham = String(html || '');
  if (!ham.includes('product-cart-wrap')) return [];
  const gorulen = new Set();
  const sonuc = [];
  for (const blok of ham.split('<div class="product-cart-wrap').slice(1)) {
    const baslikEsles = blok.match(/<h2[^>]*>\s*<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/i);
    if (!baslikEsles) continue;
    const url = absUrl(base, baslikEsles[1].trim());
    if (!url || gorulen.has(url)) continue;
    const title = decodeEntities(baslikEsles[2].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ')).trim();
    if (!title) continue;

    const fiyatBlok = blok.match(/<div[^>]*class=["'][^"']*product-price[^"']*["'][^>]*>([\s\S]*?)<\/div>/i)?.[1] || '';
    const eskiHam = fiyatBlok.match(/<span[^>]*class=["'][^"']*old-price[^"']*["'][^>]*>([\s\S]*?)<\/span>/i)?.[1] || '';
    const eskiFiyat = eskiHam ? parseNum(eskiHam) : null;
    const temizFiyatBlok = fiyatBlok
      .replace(/<span[^>]*class=["'][^"']*(?:old-price|indirim)[^"']*["'][^>]*>[\s\S]*?<\/span>/gi, ' ');
    const spanlar = [...temizFiyatBlok.matchAll(/<span[^>]*>([\s\S]*?)<\/span>/gi)];
    let sellingPrice = null;
    for (let i = spanlar.length - 1; i >= 0; i--) {
      const n = parseNum(spanlar[i][1]);
      if (n && n > 0) { sellingPrice = n; break; }
    }
    if (!(sellingPrice > 0)) continue;

    const imgHam = blok.match(/<img[^>]+data-src=["']([^"']+)["']/i)?.[1]
      || blok.match(/<img[^>]+src=["'](?!upload\/lazy\.svg)([^"']+)["']/i)?.[1]
      || '';
    const image = imgHam ? absUrl(base, imgHam.trim()) : null;

    gorulen.add(url);
    sonuc.push({
      url,
      title,
      image,
      listPrice: (eskiFiyat && eskiFiyat > sellingPrice) ? eskiFiyat : null,
      sellingPrice,
    });
  }
  return sonuc;
}

/** Flexis3D kategori ve arama HTML'indeki .box urun kartlarını ayıklar. */
export function flexis3dKartlariAyikla(html, base = 'https://flexis3d.com') {
  const ham = String(html || '');
  if (!ham.includes('box urun')) return [];
  const gorulen = new Map();
  for (const b of ham.split('<div class="box urun"').slice(1)) {
    const linkM = b.match(/<a[^>]+href=["'](https?:\/\/(?:www\.)?flexis3d\.com\/[^"']+|\/[^"']+)["'][^>]*class=["']title["'][^>]*>([\s\S]{3,200}?)<\/a>/i)
      || b.match(/<a[^>]+class=["']title["'][^>]*href=["'](https?:\/\/(?:www\.)?flexis3d\.com\/[^"']+|\/[^"']+)["'][^>]*>([\s\S]{3,200}?)<\/a>/i);
    if (!linkM) continue;
    const url = absUrl(base, linkM[1]);
    if (!url || gorulen.has(url)) continue;
    const rawTitle = decodeEntities(linkM[2].replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
    if (!rawTitle) continue;

    const brandHam = b.match(/<img[^>]+class=["'][^"']*markalogo[^"']*["'][^>]*alt=["']([^"']+)["']/i)?.[1]
      || b.match(/<a[^>]+title=["']([^"']+)["'][^>]*>\s*<img[^>]+class=["'][^"']*markalogo/i)?.[1]
      || '';
    const brand = decodeEntities(brandHam).trim() || gercekMarkaBul(null, rawTitle) || null;
    const title = (brand && !rawTitle.toLowerCase().includes(brand.toLowerCase()))
      ? `${brand} ${rawTitle}`
      : rawTitle;
    const fiyatM = b.match(/<span class=["']price["']>\s*([\d.,]+)\s*(?:TL|₺)/i);
    const imgM = b.match(/<img[^>]+src=["'](https?:\/\/(?:www\.)?flexis3d\.com\/upload\/thumbs\/[^"']+|\/?upload\/thumbs\/[^"']+)["']/i)?.[1] || '';
    const inStock = /Sepete\s*Ekle/i.test(b) && !/T[üu]kendi|Stokta\s*Yok/i.test(b);
    gorulen.set(url, {
      title,
      url,
      brand,
      price: fiyatM ? parseNum(fiyatM[1]) : null,
      image: imgM ? absUrl(base, imgM) : null,
      inStock,
    });
  }
  return [...gorulen.values()];
}
