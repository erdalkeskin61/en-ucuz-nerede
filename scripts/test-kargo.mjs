/**
 * Kargo kuralları testi (ağa çıkmaz).
 *   node scripts/test-kargo.mjs
 *
 * 2026-10-26: Kullanıcı üç mağazanın gerçek kargo tarifesini bildirdi ve
 * "sepette belli" yerine bu ücretlerin kaydedilmesini istedi:
 *   - 3dmarketim: 3.000 TL altı 145 TL
 *   - 3dultra   : 3.000 TL altı 150 TL
 *   - robitshop : 2.000 TL altı 179,90 TL
 *
 * Bu sırada iki gerçek hata bulundu ve düzeltildi:
 *   1) Adaptörlerin 19'u `kargoCikar(html)` çağırıyordu (siteId YOK) → site kuralları
 *      hiç devreye girmiyordu ("Kargo: sepette belli" kalıyordu).
 *   2) `kargo bedava` desenleri sayfadaki ÇEVİRİ SÖZLÜĞÜNE takılıyordu
 *      ("Global_KargoBedava":"Kargo Bedava") → 3dultra/robitshop/ventatek'te HER ürün
 *      kargo bedava sanılıyordu (fee=0). Artık script/style blokları temizleniyor ve
 *      doğrulanmış site tarifesi "bedava" işaretinden önce geliyor.
 */
import { kargoCikar, SITE_KARGO_VARSAYILANLARI } from '../src/kargo.js';
import { computePricing } from '../src/pricing.js';
import { kargoKurus } from '../src/basketOptimizer.js';
import { kargoAcigi } from '../src/kargoTamamlayici.js';

let gecen = 0, toplam = 0;
function kontrol(ad, kosul, ek = '') {
  toplam++;
  if (kosul) { gecen++; return; }
  console.log(`  ✗ ${ad}${ek ? ' — ' + ek : ''}`);
}

// ---- 1) Beklenen kurallar kayıtlı mı? ----
const BEKLENEN = {
  '3dmarketim': { fee: 145, freeOver: 3000 },
  '3dultra': { fee: 150, freeOver: 3000 },
  robitshop: { fee: 179.9, freeOver: 2000 },
  ventatek: { fee: 129, freeOver: 3000 },
  // 2026-10-26 ikinci grup
  'fixx3d': { fee: 99.9, freeOver: 3000 },
  'robo90': { fee: 99.99, freeOver: 1500 },
  robolinkmarket: { fee: 119.9, freeOver: 1500 },
  robomer: { fee: 129.99, freeOver: 2000 },
  // 2026-10-26 üçüncü grup
  'teknikfilament3d': { fee: 150, freeOver: 2000 },
  '3dprinterankara': { fee: 250, freeOver: 2000 },
  '3dcim': { fee: 99, freeOver: 2000 },
  'pusula3d': { fee: 130, freeOver: 2000 },
  filamentsan: { fee: 95, freeOver: 1500 },
  // 2026-10-26 dördüncü grup
  teknosa: { fee: 0, freeOver: null, bedava: true },
  robocombo: { fee: 150, freeOver: 2000, esikHaric: true },
  tou3d: { fee: 175, freeOver: 2000 },
  // 2026-10-28 beşinci grup
  deneystore: { fee: 199.99, freeOver: 3000 },
  // 2026-11-27 kullanıcı bildirimi
  filamentvakti: { fee: 149, freeOver: 3500 },
  filamenthane: { fee: 99.9, freeOver: 2000 },
  // 2026-11-29 kullanıcı bildirimi (8 mağaza)
  turbexa3d: { fee: 238, freeOver: 2500 },
  robomil: { fee: 129, freeOver: 2500 },
  '3dream': { fee: 0, freeOver: null, bedava: true },
  flexis3d: { fee: 99.99, freeOver: 2000 },
  hobimekatronik: { fee: 120, freeOver: 1500 },
  filetto3d: { fee: 89, freeOver: 1500 },
  '3eksen': { fee: 167, freeOver: null, sabitUcret: true },
  bilgitoptan: { fee: 100, freeOver: 1500 },
  egcteknoloji: { fee: 139.99, freeOver: 2500 },
  bizimhangar: { fee: 150, freeOver: 2500 },
  polimer3d: { fee: 140, freeOver: 2000 },
  // 2026-12-06 kullanıcı bildirimi
  '3dortgen': { fee: 170, freeOver: 2000 },
  porima3d: { fee: 150, freeOver: 1500 },
  '3dteknomarket': { fee: 100, freeOver: 1500 },
  matersan: { fee: 159.99, freeOver: 2000 },
  // 2026-12-08 kullanıcı bildirimi
  '3dhocasi': { fee: 110, freeOver: 2500 },
  filamenteria: { fee: 100, freeOver: 2000 },
  bigbang3d: { fee: 149, freeOver: 2000 },
  robottr: { fee: 120, freeOver: 2000 },
  proff3d: { fee: 170, freeOver: 2000 },
  // 2026-12-11 kullanıcı bildirimi
  '3dteknobiz': { fee: 150, freeOver: 2500 },
  makerpazar: { fee: 100, freeOver: 2000 },
  antalya3dmarket: { fee: 200, freeOver: 2000 },
  hepsivar: { fee: 150, freeOver: 2500 },
  artyteknoloji: { fee: 100, freeOver: 2000 },
  egiteklab: { fee: 130, freeOver: null, sabitUcret: true },
  rhino3dprinter: { fee: 149, freeOver: 2500 },
  robotzade: { fee: 149, freeOver: 3000 },
  // 2026-12-21 kullanıcı bildirimi
  trendruum: { fee: 0, freeOver: null, bedava: true },
  microzey: { fee: 160, freeOver: 2660 },
  primac: { fee: 150, freeOver: 1500 },
  '3ddepom': { fee: 120, freeOver: 2000 },
  nmosphere: { fee: 90, freeOver: 1500 },
  craft3donline: { fee: 100, freeOver: 3000 },
  elas3d: { fee: 90, freeOver: 2000 },
  fibromast: { fee: 99, freeOver: 1500 },
  robotistan: { fee: 149, freeOver: 1500 },
  bisiparisver: { fee: 149, freeOver: 2000 },
  sivasrobotik: { fee: 150, freeOver: null, sabitUcret: true },
  smyrna3d: { fee: 150, freeOver: null, sabitUcret: true },
  '3boyutshop': { fee: 150, freeOver: 2000 },
  metatechtr: { fee: 150, freeOver: 2000 },
  atlas3boyut: { fee: 110, freeOver: 1500 },
  seninfabrikan: { fee: 100, freeOver: 2000 },
  '3dgamelab': { fee: 129.9, freeOver: 1750 },
  blockandbricks: { fee: 175, freeOver: 2500 },
  // 2026-12-31 kullanıcı bildirimi
  elektronikport: { fee: 150, freeOver: 2000 },
  filatekmarket: { fee: 130, freeOver: 1500 },
  '3dmalzemem': { fee: 120, freeOver: 1500 },
  pastfilament: { fee: 129.9, freeOver: 1500 },
  filamenttr: { fee: 0, freeOver: null, bedava: true },
  // 2026-12-31 (2. grup) kullanıcı bildirimi
  f1depo: { fee: 150, freeOver: 4000 },
  kartalotomasyon: { fee: 0, freeOver: null, bedava: true },
  aykon: { fee: 0, freeOver: null, bedava: true },
  hepsiyazici: { fee: 350, freeOver: 10000 },
  '3donno': { fee: 99, freeOver: null, sabitUcret: true },
  filameta3d: { fee: 99, freeOver: 2000 },
  '3dprin': { fee: null, freeOver: 2000 },
  jumbum: { fee: 171.6, freeOver: null, sabitUcret: true },
  komponentci: { fee: 135, freeOver: 2000 },
  // 2026-12-31 (3. grup) kullanıcı bildirimi
  '3dmakers': { fee: 240, freeOver: 2000 },
  birfigurum: { fee: 127, freeOver: null, sabitUcret: true },
  tulparmekanik: { fee: 150, freeOver: 3000 },
  teknodiyar: { fee: 118, freeOver: 2000 },
  robiduck: { fee: 139, freeOver: 2000 },
  hobitronik: { fee: 190, freeOver: 2500 },
  '3dmanya': { fee: 99.9, freeOver: 2000 },
};
for (const [site, b] of Object.entries(BEKLENEN)) {
  const k = SITE_KARGO_VARSAYILANLARI[site];
  kontrol(`${site} kuralı tanımlı`, !!k);
  if (!k) continue;
  kontrol(`${site} ücreti ${b.fee} TL`, k.fee === b.fee, `bulunan ${k.fee}`);
  kontrol(`${site} eşiği ${b.freeOver} TL`, k.freeOver === b.freeOver, `bulunan ${k.freeOver}`);
}

// ---- 2) siteId verilince kural devreye giriyor mu? ----
for (const [site, b] of Object.entries(BEKLENEN)) {
  const s = kargoCikar('', site);
  kontrol(`${site}: boş HTML'de bile kural dönüyor`, s.fee === b.fee && s.freeOver === b.freeOver,
    JSON.stringify(s));
}

// ---- 3) Eşik altı: kargo toplama ekleniyor mu? ----
const ALT = 800;
for (const [site, b] of Object.entries(BEKLENEN)) {
  const p = computePricing({
    siteName: site, sellingPrice: ALT, listPrice: null,
    shipping: SITE_KARGO_VARSAYILANLARI[site], campaigns: [], classifiedCampaigns: [],
  });
  if (b.bedava) {
    // Hiç kargo alınmayan site (teknosa): toplam = ürün fiyatı, "uygulanır" false
    kontrol(`${site}: ${ALT} TL ürün → kargo yok (bedava)`, Math.abs(p.toplam - ALT) < 0.02,
      `bulunan ${p.toplam}`);
    kontrol(`${site}: kargo "uygulanmaz" işaretli`, p.kargo?.uygulanir === false,
      `uygulanir=${p.kargo?.uygulanir}`);
    continue;
  }
  if (b.fee == null) {
    kontrol(`${site}: ${ALT} TL ürün → kargo sepette netleşir`, Math.abs(p.toplam - ALT) < 0.02,
      `bulunan ${p.toplam}`);
    kontrol(`${site}: eşik altı kargo bedava sayılmaz`, p.kargo?.uygulanir !== false,
      `uygulanir=${p.kargo?.uygulanir}`);
    continue;
  }
  kontrol(`${site}: ${ALT} TL ürün → toplam ${ALT + b.fee}`, Math.abs(p.toplam - (ALT + b.fee)) < 0.02,
    `bulunan ${p.toplam}`);
  kontrol(`${site}: kargo "uygulanır" işaretli`, p.kargo?.uygulanir === true);
}

// ---- 4) Eşik üstü: kargo eklenmiyor mu? (sabit ücretli veya eşiği 3500 üstündeki mağazalarda ücret sürer) ----
const UST = 3500;
for (const [site, b] of Object.entries(BEKLENEN)) {
  const p = computePricing({
    siteName: site, sellingPrice: UST, listPrice: null,
    shipping: SITE_KARGO_VARSAYILANLARI[site], campaigns: [], classifiedCampaigns: [],
  });
  const esikAltiMi = b.freeOver != null && UST < b.freeOver;
  const beklenen = (!b.bedava && (b.sabitUcret || esikAltiMi)) ? UST + (b.fee || 0) : UST;
  kontrol(`${site}: ${UST} TL ürün → ${(b.sabitUcret || esikAltiMi) ? 'kargo ' + (b.fee ?? 'sepette') + ' TL' : 'kargo yok'}`,
    Math.abs(p.toplam - beklenen) < 0.02, `bulunan ${p.toplam}`);
}

// ---- 5) Tam eşik: "ve üzeri" ise ücretsiz; "üzeri" (esikHaric) ise ücretli ----
for (const [site, b] of Object.entries(BEKLENEN)) {
  if (b.freeOver == null) continue; // eşiksiz site (teknosa)
  const p = computePricing({
    siteName: site, sellingPrice: b.freeOver, listPrice: null,
    shipping: SITE_KARGO_VARSAYILANLARI[site], campaigns: [], classifiedCampaigns: [],
  });
  const beklenen = b.esikHaric ? b.freeOver + b.fee : b.freeOver;
  kontrol(`${site}: tam eşik (${b.freeOver}) → ${b.esikHaric ? 'ücret ' + b.fee + ' TL' : 'kargo yok'}`,
    Math.abs(p.toplam - beklenen) < 0.02, `bulunan ${p.toplam}`);
}

// ---- 6) Çeviri sözlüğü / script içeriği yanlış pozitif vermemeli ----
const sahte = `<html><body><div>Ürün 582,12 TL</div>
<script>var t={"Global_KargoBedava":"Kargo Bedava","Siparis_KargoUcreti":"Kargo Ücreti"};</script>
</body></html>`;
const s1 = kargoCikar(sahte, '3dultra');
kontrol('script içindeki "Kargo Bedava" yok sayılıyor', s1.fee === 150, `fee=${s1.fee}`);
kontrol('script içindeki bedava metni freeOver sıfırlamıyor', s1.freeOver === 3000, `freeOver=${s1.freeOver}`);

// Görünür metindeki gerçek bedava beyanı hâlâ çalışmalı (kural tanımlı olmayan site)
const gercek = `<html><body><div>Tüm siparişlerinizde ücretsiz kargo!</div></body></html>`;
const s2 = kargoCikar(gercek, 'bilinmeyen-site');
kontrol('görünür metindeki bedava beyanı çalışıyor', s2.fee === 0, `fee=${s2.fee}`);

// Site kuralı varken HTML'den net ücret okunursa o ücret korunur
const acikUcret = `<html><body><div>Kargo ücreti: 99,90 TL</div>
<div>3000 TL üzeri kargo bedava</div></body></html>`;
const s3 = kargoCikar(acikUcret, '3dmarketim');
kontrol('HTML\'deki açık ücret site kuralından önce gelir', s3.fee === 99.9, `fee=${s3.fee}`);

// Site kuralı olmayan sitede ücret bilinmiyorsa "sepette belli" dürüst davranışı korunur
const belirsiz = kargoCikar('<html><body><div>Ürün</div></body></html>', 'bilinmeyen-site');
kontrol('bilinmeyen sitede uydurma ücret yok', belirsiz.fee === null, `fee=${belirsiz.fee}`);

// ---- 7) Kademeli kargo (hepsivar: <1250 -> 150, 1250..1849 -> 300, 1850..2499 -> 450, >=2500 -> 0) ----
const hepsivarKural = SITE_KARGO_VARSAYILANLARI.hepsivar;
const kademeDurumlari = [
  [500, 150],
  [1249.99, 150],
  [1250, 300],
  [1849.99, 300],
  [1850, 450],
  [2499.99, 450],
  [2500, 0],
  [3200, 0],
];
for (const [fiyat, beklenenKargo] of kademeDurumlari) {
  const p = computePricing({
    siteName: 'hepsivar', sellingPrice: fiyat, listPrice: null,
    shipping: hepsivarKural, campaigns: [], classifiedCampaigns: [],
  });
  kontrol(`hepsivar ${fiyat} TL → kargo ${beklenenKargo} TL (toplam ${fiyat + beklenenKargo})`,
    Math.abs((p.kargo?.ucret ?? -1) - beklenenKargo) < 0.02 && Math.abs(p.toplam - (fiyat + beklenenKargo)) < 0.02,
    `kargo=${p.kargo?.ucret}, toplam=${p.toplam}`);
  const sepetKargoTl = kargoKurus(Math.round(fiyat * 100), hepsivarKural) / 100;
  kontrol(`hepsivar sepet optimizer ${fiyat} TL → ${beklenenKargo} TL`,
    Math.abs(sepetKargoTl - beklenenKargo) < 0.02, `gelen=${sepetKargoTl}`);
}
// HTML'deki düz "Kargo 150 TL" metni hepsivar'ın kademeli tarifesini ezmemeli
const hepsivarHtml = '<html><body><div>Kargo 150 TL · 2500 TL üzeri ücretsiz</div></body></html>';
const hk = kargoCikar(hepsivarHtml, 'hepsivar');
kontrol('hepsivar HTML banner kademeleri ezmez', Array.isArray(hk.tiers) && hk.tiers.length === 3);
const hkAcik = kargoAcigi({ sepetToplam: 2150, kargo: hepsivarKural });
kontrol('hepsivar 2150 TL kargo açığı 450 TL kargoya göre hesaplanır',
  hkAcik.var === true && hkAcik.eksik === 350 && hkAcik.kargoUcreti === 450,
  JSON.stringify(hkAcik));

// hepsivar HTML banner kademeleri ezmez (son satırlar üstünde ek doğrulama: craft3donline)
const craftKural = SITE_KARGO_VARSAYILANLARI.craft3donline;
kontrol('craft3donline kuralı tanımlı (fee: 100, freeOver: 3000)',
  !!craftKural && craftKural.fee === 100 && craftKural.freeOver === 3000);
const craftAlt = computePricing({
  siteName: 'craft3donline', sellingPrice: 800, listPrice: null,
  shipping: craftKural, campaigns: [], classifiedCampaigns: [],
});
kontrol('craft3donline 800 TL (< 3000) → 100 TL kargo (toplam 900)',
  craftAlt.kargo?.uygulanir === true && craftAlt.kargo?.ucret === 100 && craftAlt.kargo?.freeOver === 3000 && craftAlt.toplam === 900,
  JSON.stringify(craftAlt.kargo));
const craftUst = computePricing({
  siteName: 'craft3donline', sellingPrice: 3500, listPrice: null,
  shipping: craftKural, campaigns: [], classifiedCampaigns: [],
});
kontrol('craft3donline 3500 TL (>= 3000) → ücretsiz kargo (ucret 0)',
  craftUst.kargo?.ucret === 0 && craftUst.toplam === 3500,
  JSON.stringify(craftUst.kargo));

console.log(`KARGO ${gecen}/${toplam}`);
process.exit(gecen === toplam ? 0 : 1);
