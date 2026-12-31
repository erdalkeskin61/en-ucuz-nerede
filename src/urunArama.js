/**
 * ⚡ Hızlı Kaynak Ürün Arama Modñlü (2026-11-01)
 *
 * Amaç: Kullanıcı bir link yerine doğrudan ürün adı yazdığında örn: "eSun PLA+",
 * "iPhone 15", "Bambu Lab P1S"), en uygun kaynak ürün URL'sini 1-3 saniyede bulup
 * tek bir tam karş�laştırma akışına yönlendirmek.
 */
import { adapterById, adaptersByMarket, taramaAdaptersByMarket, marketSiteIds, taramaMarketSiteIds, normalizeMarket, PAZARLAR } from './sites/index.js';
import { katalogUrunleriAra, kelimeEsAnlamlari, tamGenislikFold } from './katalogSync.js';
import {
  titleSimilarity, modelSerisiCakismasi, hatCakismasi, kapasiteCakismasi,
  extractColors, sameColor, brandAyni, toLowerTr, parcaMi, kritikVaryantCakismasi,
} from './util.js';

// Bellek içi hızlı önbellek (aynı arama tekrarlanırsa 0 ms)
const KAYNAK_CACHE = new Map();
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 saat

const _3D_KELIMELER = /\b(filament|pla|petg|abs|tpu|asa|pc|pa|cf|reçine|recine|resin|r[ée]sine|imprimante|bobine|ender|bambu|bambulab|creality|elegoo|anycubic|prusa|prusament|esun|sunlu|porima|microzey|polymaker|kingroon|overture|qidi|flashforge|phrozen|valment|abg|filameon|uzaras|xpla|hpla|epla|kobra|neptune|saturn|mars|centauri|k1|k1c|k2|p1s|p1p|p2s|a1|a2l|x1c|h2d|hyper|silk|nozzle|hotend|extruder|tabla|pei|3d|yazıcı|yazici|baskı|baski|arianeplast|francofil|azurefilm|dasfilament|redline|rosa3d|protopasta|hatchbox|inland|atomic|jessie|3dfuel|iiidmax|colorfabb|formfutura|sainsmart|biqu|e3d|sovol|snapmaker|longer|uniformation|siraya|resione)\b|(フィラメント|レジン|プリンター|プリンタ|ノズル|バンブー|エレグー|クリアリティ)/i;

/**
 * Sık yapılan 3D baskı marka/malzeme yazım hatalarını (TR / EN / FR / JA) düzeltir.
 * Örnek: "bambulab p1s" → "Bambu Lab p1s", "polymakr petg" → "Polymaker petg", "バンブー A1" → "Bambu Lab A1".
 */
const YAZIM_DUZELTME_SOZLUGU = new Map([
  ['bambulab', 'Bambu Lab'],
  ['bambolab', 'Bambu Lab'],
  ['bambualb', 'Bambu Lab'],
  ['banbu', 'Bambu'],
  ['bambuu', 'Bambu'],
  ['crealty', 'Creality'],
  ['crelity', 'Creality'],
  ['crealiy', 'Creality'],
  ['crealiti', 'Creality'],
  ['krealiti', 'Creality'],
  ['elego', 'Elegoo'],
  ['elgoo', 'Elegoo'],
  ['elegogo', 'Elegoo'],
  ['anycubik', 'Anycubic'],
  ['anycubc', 'Anycubic'],
  ['anykubic', 'Anycubic'],
  ['porim', 'Porima'],
  ['porimma', 'Porima'],
  ['prorima', 'Porima'],
  ['esunn', 'eSun'],
  ['polimaker', 'Polymaker'],
  ['polymakr', 'Polymaker'],
  ['polymker', 'Polymaker'],
  ['overtue', 'Overture'],
  ['overtur', 'Overture'],
  ['prusmant', 'Prusament'],
  ['prusment', 'Prusament'],
  ['arianeplas', 'Arianeplast'],
  ['arianeplst', 'Arianeplast'],
  ['francofill', 'Francofil'],
  ['hatchbx', 'Hatchbox'],
  ['hatchbok', 'Hatchbox'],
  ['protopast', 'Proto-pasta'],
  ['sainsmrt', 'SainSmart'],
  ['qiddi', 'Qidi'],
  ['ankermak', 'AnkerMake'],
  ['snapmakr', 'Snapmaker'],
  ['uniformaton', 'Uniformation'],
  ['phrozn', 'Phrozen'],
  ['sirayatech', 'Siraya Tech'],
  ['resion', 'Resione'],
  ['colorfab', 'ColorFabb'],
  ['formfutur', 'FormFutura'],
  ['azurefil', 'AzureFilm'],
  ['dasfilamnt', 'DasFilament'],
  ['sunluu', 'Sunlu'],
  ['sunllu', 'Sunlu'],
  ['mikrozey', 'Microzey'],
  ['microzei', 'Microzey'],
  ['kingron', 'Kingroon'],
  ['kingrooon', 'Kingroon'],
  ['flasforge', 'Flashforge'],
  ['flashforje', 'Flashforge'],
  ['filamnet', 'filament'],
  ['flament', 'filament'],
  ['filamant', 'filament'],
  ['filamet', 'filament'],
  ['imprimant', 'imprimante'],
  ['plaa', 'PLA'],
  ['petgg', 'PETG'],
  ['yazci', 'yazıcı'],
  ['recin', 'reçine'],
  // Türkçe ve İngilizce renk yazım hataları ("sunlu yeşi pla" → "sunlu yeşil pla")
  ['yesi', 'yeşil'],
  ['yesl', 'yeşil'],
  ['yeshil', 'yeşil'],
  ['yesili', 'yeşil'],
  ['gren', 'green'],
  ['grn', 'green'],
  ['grean', 'green'],
  ['greeen', 'green'],
  ['siyh', 'siyah'],
  ['siya', 'siyah'],
  ['siyha', 'siyah'],
  ['blak', 'black'],
  ['blck', 'black'],
  ['beya', 'beyaz'],
  ['byaz', 'beyaz'],
  ['beyz', 'beyaz'],
  ['whte', 'white'],
  ['wite', 'white'],
  ['kirmz', 'kırmızı'],
  ['kirmiz', 'kırmızı'],
  ['krmz', 'kırmızı'],
  ['krmizi', 'kırmızı'],
  ['kirmzi', 'kırmızı'],
  ['maiv', 'mavi'],
  ['mvi', 'mavi'],
  ['blu', 'blue'],
  ['sar', 'sarı'],
  ['yelow', 'yellow'],
  ['yellw', 'yellow'],
  ['turunc', 'turuncu'],
  ['truncu', 'turuncu'],
  ['orang', 'orange'],
  ['ornage', 'orange'],
  ['pemb', 'pembe'],
  ['pmbe', 'pembe'],
  ['pnk', 'pink'],
  ['kahvereng', 'kahverengi'],
  ['brwn', 'brown'],
  ['turkuza', 'turkuaz'],
  ['lacivertt', 'lacivert'],
  ['purpl', 'purple'],
  ['prple', 'purple'],
  ['gry', 'grey'],
  ['slver', 'silver'],
  ['silvr', 'silver'],
  ['beig', 'beige'],
  // Japonca katakana marka yazımları → katalogla doğrudan eşleşen marka adı
  ['バンブー', 'Bambu Lab'],
  ['バンブーラボ', 'Bambu Lab'],
  ['エレグー', 'Elegoo'],
  ['クリアリティ', 'Creality'],
  ['エニーキュービック', 'Anycubic'],
  ['ポリメーカー', 'Polymaker'],
  ['フラッシュフォージ', 'Flashforge'],
  ['サンルー', 'Sunlu'],
]);

export function yazimDuzelt(sorgu) {
  const ham = tamGenislikFold(String(sorgu || '')).trim();
  if (!ham || /^https?:\/\//i.test(ham)) return ham;
  const kelimeler = ham.split(/\s+/);
  let degisti = false;
  const yeni = kelimeler.map((k) => {
    const kFold = toLowerTr(k)
      .replace(/[ıİ]/g, 'i').replace(/[şŞ]/g, 's').replace(/[ğĞ]/g, 'g')
      .replace(/[üÜùû]/g, 'u').replace(/[öÖô]/g, 'o').replace(/[çÇ]/g, 'c')
      .replace(/[éèêë]/g, 'e').replace(/[àâä]/g, 'a').replace(/[îï]/g, 'i')
      .replace(/^[^\p{L}\p{N}+]+|[^\p{L}\p{N}+]+$/gu, '');
    const duz = YAZIM_DUZELTME_SOZLUGU.get(kFold) || YAZIM_DUZELTME_SOZLUGU.get(k);
    if (duz) {
      degisti = true;
      return duz;
    }
    return k;
  });
  return degisti ? yeni.join(' ').replace(/\s+/g, ' ').trim() : ham;
}

/**
 * Sorgu içindeki doğal dil bütçe üst sınırını çıkarır (EN / FR / JA / TR).
 * Örnekler:
 *   "PETG under $20"           → { temizSorgu: "PETG", maxFiyat: 20, paraBirimi: "USD" }
 *   "PLA sous 20€"             → { temizSorgu: "PLA", maxFiyat: 20, paraBirimi: "EUR" }
 *   "3D printer under $400"    → { temizSorgu: "3D printer", maxFiyat: 400, paraBirimi: "USD" }
 *   "PLA フィラメント 2500円以下" → { temizSorgu: "PLA フィラメント", maxFiyat: 2500, paraBirimi: "JPY" }
 *   "3Dプリンター 5万円以下"      → { temizSorgu: "3Dプリンター", maxFiyat: 50000, paraBirimi: "JPY" }
 */
export function butceCikar(sorgu) {
  const ham = tamGenislikFold(String(sorgu || '')).trim();
  const bos = { temizSorgu: ham, maxFiyat: null, paraBirimi: null, hamEslesme: null };
  if (!ham || /^https?:\/\//i.test(ham)) return bos;

  const paraCoz = (simge) => {
    const s = String(simge || '').toLowerCase().trim();
    if (!s) return null;
    if (s === '$' || s === 'usd' || s.startsWith('dollar')) return 'USD';
    if (s === '€' || s === 'eur' || s.startsWith('euro')) return 'EUR';
    if (s === '¥' || s === '￥' || s === 'jpy' || s === 'yen' || s.includes('円')) return 'JPY';
    if (s === '₽' || s === 'rub' || s.startsWith('руб')) return 'RUB';
    if (s === '₺' || s === 'tl' || s === 'try') return 'TRY';
    return null;
  };
  const sayiCoz = (str) => {
    const temiz = String(str || '').trim();
    if (!temiz) return null;
    // "3,000" veya "1.200" binlik ayracı vs "20,5" / "20.5" ondalık ayracı
    let norm = temiz;
    if (/^\d{1,3}(?:,\d{3})+(?:\.\d+)?$/.test(temiz)) norm = temiz.replace(/,/g, '');
    else if (/^\d{1,3}(?:\.\d{3})+(?:,\d+)?$/.test(temiz)) norm = temiz.replace(/\./g, '').replace(',', '.');
    else norm = temiz.replace(',', '.');
    const n = Number(norm);
    return Number.isFinite(n) && n > 0 ? n : null;
  };

  // 1) Japonca: "5万円以下", "3.5万円以内", "2500円以下", "¥3,000以下"
  const jaMan = ham.match(/(?:[¥￥]\s*)?(\d+(?:[.,]\d+)?)\s*万円\s*(?:以下|以内|未満|まで)/);
  if (jaMan) {
    const n = sayiCoz(jaMan[1]);
    if (n && n > 0) {
      const temizSorgu = ham.replace(jaMan[0], ' ').replace(/\s+/g, ' ').trim();
      return { temizSorgu, maxFiyat: Math.round(n * 10000), paraBirimi: 'JPY', hamEslesme: jaMan[0].trim() };
    }
  }
  const jaYen = ham.match(/(?:[¥￥]\s*)?(\d{1,3}(?:,\d{3})+|\d+)\s*円\s*(?:以下|以内|未満|まで)/);
  if (jaYen) {
    const n = sayiCoz(jaYen[1]);
    if (n && n > 0) {
      const temizSorgu = ham.replace(jaYen[0], ' ').replace(/\s+/g, ' ').trim();
      return { temizSorgu, maxFiyat: Math.round(n), paraBirimi: 'JPY', hamEslesme: jaYen[0].trim() };
    }
  }
  const jaSembol = ham.match(/[¥￥]\s*(\d{1,3}(?:,\d{3})+|\d+)\s*(?:以下|以内|未満|まで)/);
  if (jaSembol) {
    const n = sayiCoz(jaSembol[1]);
    if (n && n > 0) {
      const temizSorgu = ham.replace(jaSembol[0], ' ').replace(/\s+/g, ' ').trim();
      return { temizSorgu, maxFiyat: Math.round(n), paraBirimi: 'JPY', hamEslesme: jaSembol[0].trim() };
    }
  }
  // 1b) Çince: "100元以内", "100元以下", "低于100元", "不超过200元", "¥100以内"
  const cnYuan = ham.match(/(?:[¥￥]\s*)?(\d{1,3}(?:,\d{3})+|\d+(?:\.\d{1,2})?)\s*(?:元|块|rmb|cny)\s*(?:以下|以内|之内|封顶)/i);
  if (cnYuan) {
    const n = sayiCoz(cnYuan[1]);
    if (n && n > 0) {
      const temizSorgu = ham.replace(cnYuan[0], ' ').replace(/\s+/g, ' ').trim();
      return { temizSorgu, maxFiyat: n, paraBirimi: 'CNY', hamEslesme: cnYuan[0].trim() };
    }
  }
  const cnAlt = ham.match(/(?:低于|不超过|最多|预算)\s*(?:[¥￥]\s*)?(\d{1,3}(?:,\d{3})+|\d+(?:\.\d{1,2})?)\s*(?:元|块|rmb|cny)?/i);
  if (cnAlt) {
    const n = sayiCoz(cnAlt[1]);
    if (n && n > 0) {
      const temizSorgu = ham.replace(cnAlt[0], ' ').replace(/\s+/g, ' ').trim();
      return { temizSorgu, maxFiyat: n, paraBirimi: 'CNY', hamEslesme: cnAlt[0].trim() };
    }
  }

  // 1c) Türkçe bütçe kalıpları: "600 TL altı", "1.500 TL ve altı", "15000 TL altında",
  //     "1000 TL'ye kadar", "750₺ altı", "en fazla 600 TL", "maksimum 15000 TL"
  const trSonRe = /(?:^|\s)((?:₺\s*)?(\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d{1,2})?)\s*(tl|₺|try)?\s*(?:['’]?(?:ye|ya|e|a)\s+kadar|(?:ve\s+)?alt[ıi](?:nda)?|(?:dan|den|ten|tan)\s+(?:az|d[üu][şs][üu]k)|(?:tl|₺)?\s*(?:max|maks(?:imum)?)))(?=$|\s|[,;!?])/i;
  const mTr = ham.match(trSonRe);
  if (mTr) {
    const tamTr = mTr[1];
    const sayiTr = mTr[2];
    const paraTr = mTr[3];
    const nTr = sayiCoz(sayiTr);
    if (nTr && (paraTr || /₺/.test(tamTr) || nTr >= 50)) {
      const temizSorgu = ham.replace(tamTr, ' ').replace(/\s+/g, ' ').trim();
      return { temizSorgu, maxFiyat: nTr, paraBirimi: 'TRY', hamEslesme: tamTr.trim() };
    }
  }
  const trOnRe = /(?:^|\s)((?:en\s+fazla|maks(?:imum)?|max|b[üu]t[çc]e(?:m)?)\s*(?:₺\s*)?(\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d{1,2})?)\s*(tl|₺|try)?)(?=$|\s|[,;!?])/i;
  const mTrOn = ham.match(trOnRe);
  if (mTrOn) {
    const nTrOn = sayiCoz(mTrOn[2]);
    if (nTrOn && nTrOn >= 10) {
      const temizSorgu = ham.replace(mTrOn[1], ' ').replace(/\s+/g, ' ').trim();
      return { temizSorgu, maxFiyat: nTrOn, paraBirimi: 'TRY', hamEslesme: mTrOn[1].trim() };
    }
  }

  // 2) EN / FR / RU / IT karşılaştırıcı + tutar: "under $20", "moins de 20€", "до 2000₽", "sotto 20€", "meno di 20€", "fino a 20€"
  const enFrRe = /(?:^|\s)((?:under|below|less\s+than|up\s+to|max(?:imum)?|budget|<=?|≤|sous|(?:[àa]\s+)?moins\s+de|jusqu['’]?[àa]|sotto|meno\s+di|fino\s+a|до|дешевле|не\s+дороже|макс(?:имум)?)\s*([$€¥￥₺₽])?\s*(\d{1,3}(?:[\s.,]\d{3})+|\d+(?:[.,]\d{1,2})?)\s*([$€¥￥₺₽]|usd|eur|euros?|dollars?|yen|jpy|rub|руб\.?|рублей|рубля|tl|try)?)(?=$|\s|[,;!?])/i;
  const m = ham.match(enFrRe);
  if (m) {
    const tam = m[1];
    const onPara = m[2] || '';
    const sayiHam = m[3] || '';
    const sonPara = m[4] || '';
    // Sayının hemen ardından fiziksel ölçü birimi geliyorsa (ör. "under 250g" değil) atla
    const indeks = ham.indexOf(tam) + tam.length;
    const devam = ham.slice(indeks);
    if (!/^\s*(?:mm|cm|kg|gr?|ml|lt?|w|v|k|a|hz|fps|db|°?c|nm)\b/i.test(devam)) {
      const n = sayiCoz(sayiHam);
      const para = paraCoz(onPara) || paraCoz(sonPara);
      if (n && n >= 1) {
        const temizSorgu = ham.replace(tam, ' ').replace(/\s+/g, ' ').trim();
        return { temizSorgu, maxFiyat: n, paraBirimi: para, hamEslesme: tam.trim() };
      }
    }
  }

  // 3) Sonda max: "PETG $20 max", "PLA 20€ max", "PLA 25 eur max"
  const sonMaxRe = /(?:^|\s)(([$€¥￥₺])?\s*(\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d{1,2})?)\s*([$€¥￥₺]|usd|eur|euros?|dollars?|yen|jpy)?\s*(?:max|maximum|or\s+less))(?=$|\s|[,;!?])/i;
  const m2 = ham.match(sonMaxRe);
  if (m2 && (m2[2] || m2[4])) {
    const n = sayiCoz(m2[3]);
    if (n && n >= 1) {
      const temizSorgu = ham.replace(m2[1], ' ').replace(/\s+/g, ' ').trim();
      return { temizSorgu, maxFiyat: n, paraBirimi: paraCoz(m2[2]) || paraCoz(m2[4]), hamEslesme: m2[1].trim() };
    }
  }

  return bos;
}

export function dogalDilTavsiyeMi(metin) {
  if (!metin || typeof metin !== 'string') return false;
  const s = tamGenislikFold(metin).trim().toLocaleLowerCase('tr-TR');
  if (!s) return false;

  // 0) Açık tavsiye/karar soruları (TR / EN / FR / JA) → danışman
  const tavsiyeKelimeleriTR = /\b(bütçe|bütçem|bütçeli|bütçesi|öneri|önerir|öner|tavsiye|tavsiyesi|almak istiyorum|almalıyım|alsam|hangi|hangisi|hangisini|en iyi|ne alabilirim|ne alsam|kararsızım|fikir ver|daha iyi|mi daha|karşılaştırır mısın)\b/i;
  const tavsiyeKelimeleriGlobal = /\b(which\b.*\b(?:buy|get|pick|choose|better|best)|recommend(?:\s+me)?|what\s+(?:is|are)\s+the\s+best|best\s+[\w\s]{2,25}\s+for\s+(?:beginners?|home|kids|miniatures|start)|should\s+i\s+(?:buy|get)|help\s+me\s+(?:choose|pick|decide)|need\s+advice|quel(?:le)?s?\s+(?:imprimante(?:\s*3d)?|filament|r[ée]sine(?:\s*3d)?)\s+(?:[\w-]+\s+){0,2}(?:choisir|acheter|prendre)|recommandez?|conseil(?:lez)?|meilleur(?:e)?\s+pour\s+d[ée]butant|que\s+choisir|j'h[ée]site)\b|(おすすめ|オススメ|どれがいい|どれがおすすめ|初心者向け|選び方|アドバイス)/i;
  if (tavsiyeKelimeleriTR.test(s) || tavsiyeKelimeleriGlobal.test(s)) return true;

  // 1) Satır içi bütçeli ürün aramaları ("PETG under $20", "PLA sous 20€", "3D printer under $400", "PLA 2500円以下")
  //    danışmana değil hızlı ürün karşılaştırmasına gitmeli!
  const butce = butceCikar(metin);
  const kontrolMetin = butce.maxFiyat != null && butce.temizSorgu ? butce.temizSorgu.toLocaleLowerCase('tr-TR') : s;

  // 2) Net ürün/model işareti varsa (marka/model/3D terimi + sayısal ölçü)
  //    uzunluk ne olursa olsun DANIŞMAN DEĞİL.
  const urunIsareti = /\b(filament|pla|petg|abs|asa|tpu|reçine|recine|resin|r[ée]sine|imprimante|nozzle|hotend|extruder|kurutucu|dryer|ender|bambu|creality|elegoo|anycubic|prusa|prusament|esun|sunlu|porima|microzey|polymaker|overture|kingroon|qidi|flashforge|arianeplast|francofil|hatchbox|protopasta|kobra|neptune|saturn|mars|centauri|k1|p1s|a1|3d|yazıcı|yazici|printer)\b|(フィラメント|レジン|プリンター|プリンタ|耗材|线材|光敏树脂|树脂|打印机|喷嘴|拓竹|创想三维|纵维立方|爱乐酷|易生|三绿)/i;
  const olcu = /\b\d+(?:[.,]\d+)?\s*(?:kg|g|mm|cm|ml|l|w|°c)\b/i;
  if (urunIsareti.test(kontrolMetin) || olcu.test(kontrolMetin)) {
    return false;
  }

  // 3) Uzun, yapılandırılmamış cümle → danışman
  const kelimeler = s.split(/\s+/).filter(Boolean);
  if (s.includes('?') && kelimeler.length >= 4) return true;
  if (kelimeler.length >= 9) return true;
  return false;
}

const AKSESUAR_REGEX = /\b(silikon\s*çorap|silikon\s*corap|silicone\s*sock|çorap|corap|termistör|termistor|thermistor|ısıtıcı\s*blok|isitici\s*blok|ısıtıcı|isitici|heater|hotend|nozzle|nozül|nozul|buse|tabla|pei|build\s*plate|plateau|yay\s*çeliği|kayış|kayis|belt|courroie|kasnak|pulley|step\s*motor|stepper|anakart(?:[ıi]|lar[ıi]?)?|mainboard|motherboard|kontrol\s*kart[ıi]|sürücü(?:sü)?|surucu(?:su)?|step\s*driver|driver[ıi]?|pcb|güç\s*kaynağ[ıi]|guc\s*kaynag[ıi]|psu|power\s*supply|ekran(?:[ıi]|\s*modül[üu]?)?|lcd|screen\s*protector|protection\s*d['’]?[ée]cran|dokunmatik\s*ekran|touchscreen|modül[üu]?|modul[u]?|kamera(?:s[ıi])?|anten[i]?|antenna|panel[i]?|kapak|kapağ[ıi]|bltouch|sensör|sensor|prob|probe|fan(?:[ıi]|lar[ıi]?)?|ventilateur|yedek\s*parça|yedek\s*parca|spare\s*part|pi[èe]ce\s*d[ée]tach[ée]e|kit\s*de\s*remplacement|racleur|t[êe]te\s*d['’]?impression|print\s*core|removal\s*station|filament\s*(?:cutter|guide|sensor|holder|rack|buffer|clip)|nozzle\s*(?:brush|wiper|blocker)|kablo(?:su)?|cable|adaptör|adaptor|hepa\s*filter|magnetic\s*sheet)\b|(ノズル|ビルドプレート|エクストルーダー|交換用|用部品|シリーズ用|プリンター用|空気清浄機|プリンタースタンド|保証プラン|保護フィルム|ブラシ|スクレーパー|シリコン|料槽|樹脂槽|树脂槽|螺帽|離型膜|离型膜|保護膜|保护膜|保護貼|保护贴|螢幕|屏幕|主板|刮刀|漏斗|濾網|滤网|噴頭|喷头|熱端|热端|平台板|磁貼|磁贴|色漿|色浆|清洗機|固化機|保護殼|保护壳|零件|配件)/i;

/**
 * Tire normalizasyonu (2026-11-10).
 *
 * Ölçülen sorun: "Anycubic Kobra 2 Neo" sorgusu ile ilan başlığındaki
 * "Kobra-2 Neo" eşleşmiyordu — kelime örtüşmesi düşük kalıyor, doğru yazıcı
 * eleniyordu. Aynı şekilde "Ender-3 V3 KE" ↔ "Ender 3 V3 KE".
 *
 * Kural: tire/uzun tire/en-dash ve alt çizgi boşluğa çevrilir; ardından
 * ardışık boşluklar tekleştirilir. Böylece "kobra-2" ≡ "kobra 2".
 *
 * NOT: `+` KORUNUR (PLA+ ile PLA farklı üründür); yalnızca ayırıcılar normalize
 * edilir. Marka/model kimliği bozulmaz.
 */
export function tireNormalize(metin) {
  return String(metin ?? '')
    .replace(/[-–—_]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function sorguPuanla(urunBaslik, sorgu) {
  if (!urunBaslik || !sorgu) return 0;
  // Tire normalizasyonu (2026-11-10): "Kobra-2" ≡ "Kobra 2", "Ender-3" ≡ "Ender 3".
  // Kimlik denetimleri (modelSerisiCakismasi vb.) ham metinle çalışır; yalnızca
  // KELİME ÖRTÜŞMESİ normalleştirilmiş metin üzerinden hesaplanır.
  const b = tireNormalize(String(urunBaslik).toLocaleLowerCase('tr-TR'));
  const s = tireNormalize(String(sorgu).toLocaleLowerCase('tr-TR'));

  // Sorgu ile aday aynı kategoride olmalı: yazıcı ararken elektronik/mekanik parça, parça ararken tam yazıcı seçilmez.
  const sorguParca = parcaMi(sorgu) || AKSESUAR_REGEX.test(s);
  const adayParca = parcaMi(urunBaslik) || AKSESUAR_REGEX.test(b);
  if (sorguParca !== adayParca) {
    return 0;
  }

  // MODEL SERİSİ ÇAKIŞMASI & VARYANT FARKI → aday bu sorgunun ürünü DEĞİLDİR.
  if (modelSerisiCakismasi(urunBaslik, sorgu)) return 0;
  if (kritikVaryantCakismasi(urunBaslik, sorgu)) return 0;
  // ÜRÜN HATTI / MALZEME (2026-11-04): "eSun PLA+ Beyaz" sorgusunda kaynak
  // "eSun Hyper PLA" seçiliyordu; "Sunlu PLA+ Filament 1kg" sorgusunda ise
  // "Sunlu Silk PLA+" — ikisi de farklı ürün, fiyatları kıyaslanamaz.
  if (hatCakismasi(urunBaslik, sorgu)) return 0;
  // KAPASİTE (8GB ↔ 16GB gibi) farklı üründür.
  if (kapasiteCakismasi(urunBaslik, sorgu)) return 0;

  const kelimeler = s.split(/\s+/).filter(w => w.length >= 2);
  if (!kelimeler.length) return 0;
  
  const bRenkler = extractColors(urunBaslik);
  let eslesenKelime = 0;
  for (const k of kelimeler) {
    if (b.includes(k)) {
      eslesenKelime++;
    } else if (bRenkler.length) {
      const kRenk = extractColors(k);
      if (kRenk.length && bRenkler.some(br => kRenk.some(kr => sameColor(kr, br)))) {
        eslesenKelime++;
      }
    }
  }
  const kelimeOrani = eslesenKelime / kelimeler.length;
  const benzerlik = titleSimilarity(urunBaslik, sorgu);
  
  // Tüm kelimeler geçiyorsa büyük bonus
  const tamKelimeBonusu = kelimeOrani === 1 ? 0.3 : 0;
  return (kelimeOrani * 0.5) + (benzerlik * 0.2) + tamKelimeBonusu;
}

/**
 * Kaynak adayı gerçekten sorgudaki ürün mü? (2026-11-04)
 *
 * `sorguPuanla` kelime örtüşmesine bakar; MARKA ve RENK farkını göremez.
 * Ölçülen hata: "Sunlu PLA+ Filament 1kg" sorgusunda **"Solid Hyper PLA+
 * Nane Yeşili"** (farklı marka + farklı renk) kaynak seçildi ve borsada
 * Sunlu ürünü gibi ₺674'e gösterildi.
 *
 * Neden tam `matchProducts` değil? Katalog adları kısaltılmış olabiliyor
 * ("Microzey PLA Filament Gri" ↔ gerçek "Microzey PLA Pro Max …"); tam
 * eşleştirici bunları varyant farkı sayıp eliyor ve meşru ürün kayboluyordu.
 * Bu yüzden yalnızca iki güçlü sinyal uygulanır: MARKA ve RENK.
 */
const MARKA_GENEL = new Set([
  'filament', 'yazici', 'yazıcı', 'printer', 'imprimante', 'stampante', 'baski', 'baskı', 'set', 'paket',
  'adet', 'combo', 'model', 'seri', 'renk', 'pla', 'pla+', 'epla', 'xpla', 'hpla',
  'petg', 'abs', 'tpu', 'asa', 'pa', 'pc', 'resin', 'reçine', 'recine', 'resine', 'resina', 'filamento', '3d',
  'yeni', 'orijinal', 'original', 'bobine',
  'филамент', 'пластик', 'нить', 'нити', 'смола', 'принтер', 'фотополимерная', 'катушка',
  'フィラメント', 'レジン', 'プリンター', 'プリンタ',
  '耗材', '线材', '树脂', '樹脂', '光敏树脂', '打印机', '列印機', '套装',
]);

const GENEL_CEKIRDEK = new Set([
  'filament', 'filamento', 'pla', 'pla+', 'epla', 'xpla', 'hpla', 'petg', 'abs', 'tpu', 'asa',
  'pc', 'pa', 'pa6', 'pa12', 'nylon', 'hips', 'pva', 'pp', 'resin', 'recine', 'resine', 'resina', '3d',
  'филамент', 'филаменты', 'пластик', 'пластика', 'нить', 'нити', 'смола', 'смолы', 'фотополимерная', 'фотополимер',
  'フィラメント', 'レジン',
  '耗材', '线材', '树脂', '樹脂', '光敏树脂',
]);

const GENEL_NITELEYICI = new Set([
  '1kg', '2kg', '3kg', '5kg', '10kg', '250g', '500g', '750g', '1000g', 'kg', 'gr', 'gram',
  '1l', '500ml', '250ml', 'ml', '1.75', '1.75mm', '2.85', '2.85mm', 'mm',
  'spool', 'makara', 'bobine', 'refill', 'matte', 'mat', 'silk', 'ipek', 'soie', 'glossy', 'parlak', 'satin',
  'translucent', 'transparent', 'translucide', 'seffaf', 'high', 'speed', 'yuksek', 'hizli', 'hyper', 'smart',
  'rapid', 'rapide', 'fast', 'hf', 'hs', 'pro', 'plus', 'ultra', 'eco', 'pastel', 'cf', 'gf', 'carbon', 'carbone', 'fiber', 'karbon',
  'glow', 'marble', 'marbre', 'wood', 'ahsap', 'bois', 'rainbow', 'gokkusagi', 'tough', 'hard', 'uv',
  'flexible', 'souple', 'esnek', 'water', 'washable', 'lavable', 'yikanabilir', 'suyla', 'standard', 'standart', 'basic', 'temel',
  'like', '8k', '4k', '12k', '14k', '16k', '85a', '90a', '95a', '98a', 'fdm', 'sla', 'msla', 'dlp', 'lcd', 'corexy',
  'yazici', 'printer', 'imprimante', 'stampante', 'baski', 'renk', 'color', 'couleur', 'pack', 'bundle', 'set', 'lot',
  'glitter', 'sparkle', 'paillete', 'esd', 'metalik', 'metallic', 'dual', 'tri', 'tricolor', 'chameleon', 'bukalemun',
  'kapali', 'kasa', 'enclosed', 'combo', 'ams',
  // Rusça niteleyiciler
  'принтер', '3d-принтер', '3dпринтер', 'принтера', 'принтеров', 'фотополимерный', 'катушка', 'катушке',
  '1кг', '500г', '250г', '1000г', '1л', 'кг', 'г', 'мм', 'матовый', 'матовая', 'шелковый', 'карбон', 'гибкий', 'быстрый',
  // Japonca & Çince niteleyiciler
  'プリンター', 'プリンタ', '高速', 'マット', 'シルク', 'カーボン', 'グリッター', '水洗い', 'フレキシブル', 'ウッド', 'マーブル',
  '打印机', '列印機', '1公斤', '套装', '光固化',
]);

/**
 * Sorgu tekil bir marka/model değil, "PETG", "PLA", "Black PETG", "TPU 95A",
 * "PETG under $20", "Résine 3D", "PLA フィラメント 2500円以下" gibi genel bir 3D malzeme/kategori araması mı?
 *
 * Tekil marka/model içeren aramalar ("eSun PETG", "Polymaker PLA", "Bambu Lab P1S")
 * false döner (`markaMalzemeGenisSorguMu` marka+malzeme için ayrıca kontrol edilir).
 */
export function genelKategoriSorgusuMu(sorgu) {
  const ham = String(sorgu || '').trim();
  if (ham.length < 2 || /^https?:\/\//i.test(ham)) return false;
  if (dogalDilTavsiyeMi(ham)) return false;
  const { temizSorgu } = butceCikar(ham);
  const duzTemiz = yazimDuzelt(temizSorgu);
  if (!duzTemiz || duzTemiz.length < 2) return false;

  const kelimeler = katla(duzTemiz)
    .replace(/([a-z0-9])\+(?=[^a-z0-9]|$)/g, '$1 plus')
    .replace(/[^\p{L}\p{N}.+_-]+/gu, ' ')
    .trim()
    .split(/\s+/)
    .map(w => w.replace(/^[._-]+|[._-]+$/g, ''))
    .filter(Boolean);
  if (!kelimeler.length || kelimeler.length > 6) return false;

  let cekirdekVar = false;
  let ucdVar = false;
  let yaziciVar = false;
  for (const w of kelimeler) {
    const parcalar = w.includes('-') ? w.split('-').filter(Boolean) : [w];
    for (const p of parcalar) {
      if (GENEL_CEKIRDEK.has(p)) {
        if (p === '3d') ucdVar = true;
        else cekirdekVar = true;
      } else if (GENEL_NITELEYICI.has(p)) {
        if (p === 'yazici' || p === 'printer' || p === 'imprimante' || p === 'stampante' || p === 'принтер' || p === '3d-принтер' || p === '3dпринтер' || p === 'プリンター' || p === 'プリンタ' || p === '打印机' || p === '3d打印机' || p === '列印機' || p === '3d列印機') yaziciVar = true;
      } else if (extractColors(p).length > 0) {
        // Sadece saf renk kelimesi kabul (ör. "black petg", "siyah pla", "pla noir", "pla 黒")
      } else {
        return false;
      }
    }
  }
  return cekirdekVar || (ucdVar && yaziciVar);
}

const BILINEN_FILAMENT_MARKALARI = new Set([
  'porima', 'esun', 'sunlu', 'polymaker', 'microzey', 'kingroon', 'overture',
  'creality', 'elegoo', 'bambu', 'anycubic', 'prusament', 'prusa', 'flashforge',
  'qidi', 'fiberlogy', 'abg', 'valment', 'filameon', 'uzaras', '3dortgen',
  'eryone', 'jayo', 'geeetech', 'hatchbox', 'inland', 'protopasta', 'colorfabb',
  'formfutura', 'amolen', 'tinmorry', 'cc3d', 'phrozen', 'siraya', 'resione',
  'jamghe', 'chitu', 'nova3d', 'baskimarket', 'filamenteria', 'filamenthane',
  'soleyin', 'rfturkiye',
  // Global US / FR / EU / JP markaları
  'arianeplast', 'francofil', 'dailyfil', 'azurefilm', 'dasfilament', 'redline',
  'rosa3d', 'wanhao', 'jessie', 'printedsolid', 'iiidmax', 'iiid', '3dfuel',
  'atomic', 'atomicfilament', 'sainsmart', 'matterhackers', 'fillamentum',
  'filamentum', 'devil', 'recyclingfabrik', 'ultimaker', 'raise3d', 'biqu',
  'e3d', 'sovol', 'snapmaker', 'longer', 'kexcelled', 'sunstella', 'skhonpo',
  'kremen', 'bestfilament', 'filamentarno', 'greenplast', 'inslogic', 'siraya',
  'バンブー', 'エレグー', 'クリアリティ', 'ポリメーカー', 'エニーキュービック',
]);

const BILINEN_MARKA_SERILERI = new Set([
  'lab', 'polylite', 'polyterra', 'panchroma', 'polymax', 'polysonic', 'polyflex', 'fiberon',
  'eco', 'xpla', 'epla', 'hpla', 'hyper', 'rapid', 'rapide', 'meta', 'hs', 'hf', 'pro',
  'basic', 'plus', 'ultra', 'max', 'speed', 'high', 'tough', 'tech', 'super', 'starter',
  'prime', 'cr', 'ender', 'rf', 'turkiye', '3d', 'lite', 'premium', 'series', 'design',
  'pasta', 'proto', 'fuel', 'printed', 'solid', 'mh', 'build', 'g', 'flex',
]);

const YAZICI_MODEL_DISLAMA = new Set([
  'p1s', 'p1p', 'p2s', 'x1c', 'x1e', 'a1', 'a2l', 'h2d', 'h2s',
  'k1', 'k1c', 'k2', 'v3', 'ke', 'se', 'neo', 'kobra', 'neptune',
  'saturn', 'mars', 'centauri', 'combo', 'ams', 'mini', 'ad5m', 'q1', 'plus4', 'plus5',
  'mk4', 'mk4s', 'core', 'one', 'sv08', 'gk3', 'photon', 'halot',
]);

const FILAMENT_MALZEME_CEKIRDEK = new Set([
  'pla', 'pla+', 'xpla', 'epla', 'hpla', 'petg', 'abs', 'tpu', 'asa',
  'pc', 'pa', 'pa6', 'pa12', 'nylon', 'hips', 'pva', 'pp', 'peek',
  'resin', 'recine', 'resine', 'resina', 'filament', 'filamento', 'bobine',
  'филамент', 'пластик', 'смола', 'фотополимерная', 'фотополимер',
  'フィラメント', 'レジン',
  '耗材', '线材', '树脂',
]);

/**
 * "Porima PLA", "eSun PLA+ Siyah", "Polymaker PETG under $25", "Arianeplast PLA Noir",
 * "Elegoo Rapid PETG", "ポリメーカー PLA" gibi marka + malzeme aramalarını tek bir SKU'ya
 * kilitlemeden tüm bölge mağazalarında geniş çapta karşılaştırmak için tanır.
 *
 * `genelKategoriSorgusuMu()` sözleşmesi korunur; yazıcı modelleri ve aksesuarlar
 * daima false döner.
 */
export function markaMalzemeGenisSorguMu(sorgu) {
  const hamHam = String(sorgu || '').trim();
  if (hamHam.length < 4 || /^https?:\/\//i.test(hamHam)) return false;
  if (dogalDilTavsiyeMi(hamHam)) return false;
  const { temizSorgu } = butceCikar(hamHam);
  const ham = yazimDuzelt(temizSorgu);
  if (ham.length < 4) return false;
  if (yaziciSorgusuMu(ham)) return false;
  if (parcaMi(ham) || AKSESUAR_REGEX.test(ham)) return false;

  const kelimeler = katla(ham)
    .replace(/([a-z0-9])\+(?=[^a-z0-9]|$)/g, '$1 plus')
    .replace(/[^\p{L}\p{N}._-]+/gu, ' ')
    .trim()
    .split(/\s+/)
    .map(w => w.replace(/^[._-]+|[._-]+$/g, ''))
    .filter(Boolean);
  if (kelimeler.length < 2 || kelimeler.length > 7) return false;

  let markaVar = false;
  let malzemeVar = false;
  for (const w of kelimeler) {
    const parcalar = w.includes('-') ? w.split('-').filter(Boolean) : [w];
    for (const p of parcalar) {
      if (YAZICI_MODEL_DISLAMA.has(p)) return false;
      if (BILINEN_FILAMENT_MARKALARI.has(p)) {
        markaVar = true;
      } else if (FILAMENT_MALZEME_CEKIRDEK.has(p)) {
        malzemeVar = true;
      } else if (BILINEN_MARKA_SERILERI.has(p) || GENEL_NITELEYICI.has(p)) {
        // geçerli alt seri / niteleyici
      } else if (extractColors(p).length > 0) {
        // geçerli renk
      } else if (/^\d+(?:\.\d+)?(?:kg|g|gr|ml|l|mm)?$/.test(p)) {
        // gramaj / çap
      } else {
        return false;
      }
    }
  }
  return markaVar && malzemeVar;
}

/** Hem genel malzeme ("PETG", "PETG under $20") hem marka+malzeme ("Porima PLA", "Polymaker PETG") aramaları. */
export function genisUrunAramasiMi(sorgu) {
  return genelKategoriSorgusuMu(sorgu) || markaMalzemeGenisSorguMu(sorgu);
}

function katla(s) {
  return toLowerTr(tamGenislikFold(s))
    .replace(/[ёЁ]/g, 'е')
    .replace(/[ıİ]/g, 'i').replace(/[şŞ]/g, 's').replace(/[ğĞ]/g, 'g')
    .replace(/[üÜùû]/g, 'u').replace(/[öÖô]/g, 'o').replace(/[çÇ]/g, 'c')
    .replace(/[éèêë]/g, 'e').replace(/[àâä]/g, 'a').replace(/[îï]/g, 'i')
    .replace(/[ÿ]/g, 'y').replace(/œ/g, 'oe').replace(/æ/g, 'ae')
    .replace(/ñ/g, 'n').replace(/ß/g, 'ss')
    .replace(/(\d),(\d)/g, '$1.$2')
    .replace(/([a-z0-9])([\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}])/gu, '$1 $2')
    .replace(/([\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}])([a-z0-9])/gu, '$1 $2');
}

/** Sorgudaki ilk anlamlı kelimeyi "muhtemel marka" sayar. */
function muhtemelMarka(sorgu) {
  const kelimeler = katla(sorgu).replace(/[^\p{L}\p{N}\s+]/gu, ' ').split(/\s+/).filter(Boolean);
  for (const w of kelimeler) {
    if (w.length < 3) continue;
    if (/^\d/.test(w)) continue;
    if (MARKA_GENEL.has(w)) continue;
    if (extractColors(w).length) continue;
    return w;
  }
  return null;
}

/** Katalogda "yazıcı" olarak aranan bir sorgu mu? (yedek parça filtresi için) */
export function yaziciSorgusuMu(sorgu) {
  const s = katla(tireNormalize(String(sorgu || '')));
  return /\b(yazici|printer|3d\s*printer|imprimante|stampante)\b/.test(s)
    || /(?:принтер|3d[\s-]*принтер|プリンター|プリンタ|打印机|列印機)/i.test(s)
    || /\b(ender|kobra|neptune|k1c|k1\s*max|p1s|a1\s*mini|x1c|k1|k2\s*plus|saturn|mars\s*\d|centauri|mk4s?|plus\s*4)\b/.test(s);
}

/**
 * Adayın yedek parça/aksesuar olup olmadığını söyler.
 * Sorgu bir YAZICI ise, aksesuar kelimesi geçen aday ASLA kaynak olamaz
 * (2026-11-10: "Anycubic Kobra 2 Neo" aramasında ₺187'lik silikon çorap
 * dönüyordu; sıkı filtre bunu eliyor ve geriye ürün kalmıyordu).
 */
export function aksesuarAdayMi(sorgu, adayBaslik) {
  const baslik = String(adayBaslik || '');
  if (!baslik) return false;
  // Kullanıcı zaten parça arıyorsa parça sonucu geçerlidir.
  if (parcaMi(sorgu) || AKSESUAR_REGEX.test(String(sorgu || ''))) return false;
  // Sorgu ana ürün (yazıcı/filament) ise, başlığında parça geçen aday elenir.
  return parcaMi(baslik) || AKSESUAR_REGEX.test(baslik);
}

const GENEL_GURULTU_REGEX = /\b(dryer|dry\s*box|sechoir|kurutma|kurutucu|vacuum\s*bag|vakum|silica|desiccant|nem\s*alici|swatch|sample(?:\s*(?:pack|kit|spool|coil|roll))?|mini\s*spool|numune|glue|yapistirici|build\s*plate|pei\s*plate|plateau|enclosure|kabin|caisson|rack|raf|shelf|holder|tutucu|support\s*de\s*bobine|adapter|adaptor|connector|conduit|sensor|hub|ams\s*(?:lite|2\s*pro)?\s*mount|filament\s*(?:cutter|guide|dryer|holder|rack|sensor|buffer)|screen\s*protector|protection\s*d['’]?ecran|removal\s*station|warranty|garantie|wash\s*(?:&|and)\s*cure|3d\s*kalem\w*|3d\s*pen\b|kalem\s*filamenti|kalem\s*icin|kalem\s*seti|makyaj\s*kutusu|kalemlik|organizer|organiser|makyaj|vazo|saksi|biblo|figur|heykel|anahtarlik|bardak\s*altlig|kulaklik\s*stand|telefon\s*stand|kumbara|gece\s*lambas|abajur|dekoratif|hediyelik|oyuncak|kulluk|mumluk|cerceve|duzenleyici|baski\s*hizmeti)\b|(乾燥機|シリカゲル|サンプル|お試し|保証プラン|空気清浄機|プリンタースタンド|保護フィルム|ビルドプレート|スクレーパー|料槽|樹脂槽|树脂槽|螺帽|離型膜|离型膜|保護膜|保护膜|保護貼|保护贴|螢幕|屏幕|主板|刮刀|漏斗|濾網|滤网|色漿|色浆|清洗機|固化機|保護殼|保护壳|配件)/i;
const YAZICI_BUNDLE_REGEX = /\b(3d\s*printer|fdm\s*printer|resin\s*printer|sla\s*printer|lcd\s*printer|3d\s*yazici|imprimante\s*3d)\b|(3d\s*プリンター|3d\s*プリンタ|3d\s*打印机|3d\s*列印機)/i;
// "Overture PLA+ 3D Printer Filament" veya "XYZ PLA 3D Yazıcı Filamenti" gibi gerçek filament/reçine
// başlıklarındaki "3D printer / 3D yazıcı" niteleyicisi, yazıcı bundle değildir.
const FILAMENT_ICIN_YAZICI_IFADE_RE = /\b(?:(?:for\s+)?(?:3d|fdm|resin|sla|lcd)\s*(?:printer|yazici|imprimante\s*3d)s?\s*(?:icin\s+)?(?:filament\w*|recine\w*|resin\w*|spool|makara)|(?:filament\w*|recine\w*|resin\w*)\s*(?:for|icin)\s*(?:3d|fdm|resin|sla|lcd)\s*(?:printer|yazici|imprimante\s*3d)s?)\b/gi;
const HAM_FILAMENT_KANIT_RE = /\b(filament\w*|filamento|makara|spool|bobine|refill|1[.,]75\s*mm|2[.,]85\s*mm|1\s*kg|1000\s*g|500\s*g|750\s*g|250\s*g|2\s*kg|3\s*kg|5\s*kg|recine|resin|resine|resina|1\s*l|500\s*ml|1000\s*ml)\b|(フィラメント|レジン|耗材|线材|树脂|филамент|пластик|смола|катушка)/i;
const BITMIS_BASKI_URUN_RE = /\b(3d\s*baski|3d\s*printed|baski\s*urun)\b/i;

/**
 * Genel malzeme/kategori aramalarında ("PETG", "PLA", "TPU", "Résine", "PLA フィラメント")
 * adayın alakasız parça, kurutucu, vakum poşeti veya alt-string çakışması
 * ("Build Plate" içindeki "pla") olup olmadığını kontrol eder.
 */
export function genelAdayUygunMu(sorgu, adayBaslik) {
  const baslik = String(adayBaslik || '').trim();
  if (!baslik) return false;
  const { temizSorgu } = butceCikar(String(sorgu || ''));
  const etkinSorgu = yazimDuzelt(temizSorgu || String(sorgu || ''));
  if (aksesuarAdayMi(etkinSorgu, baslik)) return false;

  const plusAc = (s) => s
    .replace(/\b(pla|petg|abs|tpu|asa|epla|xpla|hpla)\+(?=[a-z0-9])/g, '$1 plus ')
    .replace(/([a-z0-9])\+(?=[^a-z0-9]|$)/g, '$1 plus');
  const qKat = plusAc(katla(etkinSorgu));
  const bKat = plusAc(katla(baslik));

  if (!GENEL_GURULTU_REGEX.test(qKat) && GENEL_GURULTU_REGEX.test(bKat)) return false;
  if (!yaziciSorgusuMu(etkinSorgu)) {
    const bYaziciTemiz = bKat.replace(FILAMENT_ICIN_YAZICI_IFADE_RE, ' filament ');
    if (YAZICI_BUNDLE_REGEX.test(bYaziciTemiz)) return false;
    // Pazaryerlerinde "3D Baskı PLA Kalemlik / Organizer / Biblo" gibi bitmiş 3D baskı objeleri
    // (makara/filament/gramaj/çap kanıtı yoksa) filament aramasına sızmasın.
    if (BITMIS_BASKI_URUN_RE.test(bKat) && !HAM_FILAMENT_KANIT_RE.test(bKat)) return false;
  }

  // Sorgudaki anlamlı malzeme/kelimeler başlıkta kelime sınırı içinde geçmeli
  // (ör. "PLA" araması "Build Plate" veya "Plastic" ile eşleşmesin).
  const qTokens = qKat
    .replace(/[^\p{L}\p{N}._-]+/gu, ' ')
    .trim()
    .split(/\s+/)
    .filter(t => t.length >= 2 || /^[\p{Script=Han}]$/u.test(t));
  const bTokens = new Set(
    bKat
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean),
  );

  for (const qt of qTokens) {
    if (qt === 'filament' || qt === 'филамент' || qt === 'филаменты' || qt === 'пластик' || qt === 'пластика' || qt === 'нить' || qt === 'нити' || qt === 'filamento' || qt === 'フィラメント' || qt === 'bobine' || qt === '耗材' || qt === '线材') {
      const esl = bTokens.has('filament') || bKat.includes('filament')
        || bKat.includes('филамент') || bKat.includes('пластик') || bKat.includes('plastik') || bKat.includes('нить')
        || bKat.includes('filamento') || bKat.includes('耗材') || bKat.includes('线材')
        || bTokens.has('フィラメント') || bKat.includes('フィラメント')
        || bTokens.has('bobine')
        || /\b(?:pla|petg|abs|tpu|asa|pa6|pa12|hips|pva)\b/.test(bKat);
      if (!esl) return false;
      continue;
    }
    if (qt === 'resin' || qt === 'recine' || qt === 'resine' || qt === 'resina' || qt === 'смола' || qt === 'смолы' || qt === 'фотополимерная' || qt === 'фотополимер' || qt === 'レジン' || qt === '树脂' || qt === '樹脂' || qt === '光敏树脂') {
      const esl = bTokens.has('resin') || bTokens.has('recine') || bTokens.has('resine') || bTokens.has('resina') || bTokens.has('レジン')
        || bKat.includes('resin') || bKat.includes('recine') || bKat.includes('resine') || bKat.includes('resina') || bKat.includes('レジン')
        || bKat.includes('смол') || bKat.includes('фотополимер') || bKat.includes('fotopolimer') || bKat.includes('smol')
        || bKat.includes('树脂') || bKat.includes('樹脂') || bKat.includes('光敏') || bKat.includes('光固化');
      if (!esl) return false;
      continue;
    }
    if (qt === '1кг' || qt === '1kg') {
      // Pek çok üretici katalog başlığında standart 1kg makaralar için "1kg" ibaresini yazmaz;
      // açıkça uyumsuz gramaj/çoklu paketler elenir, 1kg ibaresi taşıyanlar ise sıralamada öne çıkar.
      const kucukVeyaCoklu = /\b(?:50|100|200|250|300|500)\s*(?:g|г|克)\b|\b(?:0\.[2568]|[2-9]|1\d)\s*(?:kg|кг|公斤)\b/i.test(bKat);
      if (kucukVeyaCoklu) return false;
      continue;
    }
    if (qt === '打印机' || qt === '3d打印机' || qt === '列印機' || qt === '3d列印機' || qt === 'yazici' || qt === 'printer' || qt === 'imprimante' || qt === 'stampante') {
      const prEsles = bTokens.has('printer') || bTokens.has('yazici') || bTokens.has('imprimante') || bTokens.has('stampante')
        || bKat.includes('printer') || bKat.includes('yazici') || bKat.includes('打印机') || bKat.includes('列印機') || bKat.includes('принтер');
      if (!prEsles) return false;
      continue;
    }
    if (qt === 'pla') {
      const plaEsles = bTokens.has('pla') || bTokens.has('plaplus')
        || bTokens.has('epla') || bTokens.has('hpla') || bTokens.has('xpla')
        || /\bpla(?:cf|gf|matte|silk|pro|plus)?\b/.test(bKat);
      if (!plaEsles) return false;
      continue;
    }
    if (qt === 'plus') {
      const plusEsles = bTokens.has('plus') || bTokens.has('plaplus') || /\b(?:pla|epla|petg|abs)plus\b/.test(bKat);
      if (!plusEsles) return false;
      continue;
    }
    const parcalar = qt.includes('-') ? qt.split('-').filter(Boolean) : [qt];
    for (const p of parcalar) {
      if (extractColors(p).length > 0) continue; // renk ayrıca soft-tercih/filtre olarak ele alınabilir
      const varyantlar = kelimeEsAnlamlari(p);
      const eslesti = varyantlar.some((v) => {
        const tv = katla(v).trim();
        if (!tv) return false;
        if (/[^\x00-\x7F]/.test(tv)) {
          return bTokens.has(tv) || bKat.includes(tv);
        }
        const escV = tv.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const re = new RegExp(`(?:^|[^a-z0-9])${escV}(?:$|[^a-z0-9])`);
        return re.test(bKat);
      });
      if (!eslesti) return false;
    }
  }

  // Eğer kullanıcı açık renk yazdıysa ("black petg", "pla noir", "pla 黒"), başlıkta bambaşka bir renk geçmesin.
  const qRenk = extractColors(etkinSorgu);
  const bRenk = extractColors(baslik);
  if (qRenk.length && bRenk.length && !qRenk.some(r => bRenk.includes(r))) {
    return false;
  }

  return true;
}

export function kaynakEslesirMi(sorgu, aday) {
  const baslik = String(aday?.title || '');
  if (!baslik) return false;

  // 0) YEDEK PARÇA KORUMASI: yazıcı ↔ elektronik parça çapraz eşleşmesini engelle
  //    (varyant çakışması çağıran taraftaki sorguPuanla >= 0.35 filtresinde elenir).
  if (aksesuarAdayMi(sorgu, baslik)) return false;
  const sorguParca = parcaMi(sorgu) || AKSESUAR_REGEX.test(String(sorgu || ''));
  const adayParca = parcaMi(baslik) || AKSESUAR_REGEX.test(baslik);
  if (sorguParca !== adayParca) return false;

  // 1) RENK: iki tarafta da bilinen renk varsa ve kesişmiyorsa farklı ürün.
  const qRenk = extractColors(sorgu);
  const cRenk = extractColors(baslik);
  if (qRenk.length && cRenk.length) {
    const ortak = qRenk.some(r => cRenk.includes(r));
    if (!ortak) return false;
  }

  // 2) MARKA: adayın marka alanı (yoksa başlık tahmini) sorgunun markasıyla çelişiyorsa farklı ürün.
  //    İstisna: sorgunun markası aday başlığında geçiyorsa (satıcı adı marka
  //    alanına yazılmış olabilir) veya markalar birbirini kapsıyorsa kabul.
  const qb = muhtemelMarka(sorgu);
  const cb = aday?.brand ? String(aday.brand) : muhtemelMarka(baslik);
  if (qb && cb && !brandAyni(qb, cb)) {
    const qf = katla(qb);
    const cf = katla(cb);
    const bas = katla(baslik);
    const kanit = bas.includes(qf) || qf.includes(cf) || cf.includes(qf);
    if (!kanit) return false;
  }

  return true;
}

/**
 * KADEMELİ SORGU ÜRETİCİ (2026-11-05)
 *
 * PROBLEM: radar kataloğundaki "eSun ePLA-HS (High Speed) PLA Siyah 1kg" gibi
 * niş ürünlerde mağaza arama motorları 0 sonuç döndürüyordu. Ürün mağazalarda
 * "eSun ePLA HS Siyah", "Esun Pla-hs Yüksek Hızlı Siyah" gibi FARKLI yazımlarla
 * duruyor. Tek sorguyla arama yapmak bu ürünleri kaybediyordu.
 *
 * Çözüm: en özelden en gene doğru esnetilmiş sorgu kademeleri üretilir. Çağıran
 * taraf sırayla dener ve İLK BAŞARILI kademede durur (fazladan ağ isteği yok).
 *
 * Örnek — "eSun ePLA-HS (High Speed) PLA Siyah 1kg":
 *   0) "eSun ePLA-HS (High Speed) PLA Siyah 1kg"   orijinal
 *   1) "eSun ePLA-HS PLA Siyah 1kg"                parantez içi atıldı
 *   2) "eSun ePLA HS PLA Siyah"                    tire→boşluk, ölçü atıldı
 *   3) "eSun ePLA HS Siyah"                        gereksiz "PLA" atıldı (ePLA içinde)
 *   4) "eSun ePLA-HS Siyah"                        tire korunmuş çekirdek
 *
 * VARYANT KORUMASI: renk (Siyah ↔ Beyaz) ve malzeme (PLA ↔ PETG/ABS) ASLA
 * esnetilmez — bunlar farklı üründür. Yalnızca yazım/ölçü/gürültü esnetilir.
 *
 * @param {string} sorgu
 * @returns {string[]} tekilleştirilmiş kademeler (en fazla 5)
 */
export function sorguKademeleriUret(sorgu) {
  const orijinal = String(sorgu || '').replace(/\s+/g, ' ').trim();
  if (orijinal.length < 2) return [];

  const kademeler = [];
  const ekle = (x) => {
    const t = String(x || '').replace(/\s+/g, ' ').trim();
    if (t.length >= 2 && !kademeler.some(k => k.toLowerCase() === t.toLowerCase())) {
      kademeler.push(t);
    }
  };

  // 0) Orijinal — hiç bozulmadan
  ekle(orijinal);

  // 1) Parantez içi açıklamalar atılır: "(High Speed)"
  const parantezsiz = orijinal.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
  ekle(parantezsiz);

  // 2) Tire → boşluk, ölçü/gürültü (1kg, 1.75mm, ml) atılır
  const tiresiz = parantezsiz
    .replace(/([A-Za-z0-9])[-–—]([A-Za-z0-9])/g, '$1 $2')
    .replace(/\b\d+[.,]?\d*\s*(kg|kgs|gr|g|mm|cm|mt|ml|lt|l)\b/gi, ' ')
    .replace(/\b(yüksek|yuksek|high)\s+(hızlı|hizli|speed)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  ekle(tiresiz);

  // 3) Gereksiz malzeme kelimesi atılır: "ePLA" varken ayrıca "PLA" yazmak gürültü.
  //    ("ePLA HS PLA Siyah" → "ePLA HS Siyah") — arama motoru için daha temiz.
  const MALZEME = ['pla', 'petg', 'abs', 'tpu', 'asa', 'pc', 'pa'];
  const kelimeler = tiresiz.split(' ').filter(Boolean);
  const malzemeVar = kelimeler.filter(w => MALZEME.includes(w.toLowerCase()));
  let cekirdek = tiresiz;
  if (malzemeVar.length) {
    const kalan = kelimeler.filter((w) => {
      if (!MALZEME.includes(w.toLowerCase())) return true;
      // Başka bir token bu malzeme adını içeriyorsa (ePLA ⊃ PLA) at.
      return !kelimeler.some(o => o !== w && o.toLowerCase().includes(w.toLowerCase()));
    });
    cekirdek = kalan.join(' ');
    ekle(cekirdek);
  }

  // 4) Tire korunmuş çekirdek: "eSun ePLA-HS Siyah"
  //    Çekirdekte modelin TİRESİZ hâli ("ePLA HS") varsa, onu tireli biçimle
  //    DEĞİŞTİR — yanına eklemek "ePLA-HS ePLA HS" gibi bozuk sorgu üretiyordu.
  const tireliModel = orijinal.match(/\b[A-Za-z]+[-–—][A-Za-z0-9]+\b/);
  if (tireliModel) {
    const model = tireliModel[0];
    const modelTiresiz = model.replace(/[-–—]/g, ' ');
    const taban = cekirdek || tiresiz;
    // Tiresiz biçimi tireliyle değiştir (yanına eklemek sorguyu bozuyordu:
    // "ePLA-HS ePLA HS Siyah"). Kelime çifti eşleşirse tireli model yazılır.
    const modelTiresizKucuk = modelTiresiz.toLowerCase();
    const parcalar = taban.split(' ').filter(Boolean);
    let degisti = false;
    for (let i = 0; i < parcalar.length - 1; i++) {
      if ((parcalar[i] + ' ' + parcalar[i + 1]).toLowerCase() === modelTiresizKucuk) {
        parcalar.splice(i, 2, model);
        degisti = true;
        break;
      }
    }
    if (degisti) {
      ekle(parcalar.join(' '));
    } else if (!taban.toLowerCase().includes(model.toLowerCase())) {
      const govde = taban.split(' ').filter(Boolean);
      if (govde[0]) ekle([govde[0], model, ...govde.slice(1)].join(' '));
    }
  }

  return kademeler.slice(0, 5);
}

/**
 * 🗂️ KATMAN 0 — Yerel katalog indeksinden kaynak aday (2026-11-17).
 *
 * Mağazaların kendi beslemelerinden (Shopify products.json, sitemap, XML)
 * toplanan `katalog_urunleri` tablosuna bakar. Kayıt TAZEyse dış mağazaya
 * HİÇ HTTP/Chromium isteği atmadan kaynak URL döner.
 *
 * Dürüstlük:
 *  - Yalnızca GFresh (TTL içindeki) kayıtlar kullanılır.
 *  - Ürün kimliği `kaynakEslesirMi()` + `sorguPuanla()` ile doğrulanır;
 *    eşleşme yoksa `null` döner (yanlış kaynak seçilmez).
 *  - Fiyat beslemede yoksa `price: null` kalır; uydurulmaz.
 *  - `guncellemeTs`/`katalogYasMs` çağırana taşınır → arayüz tarama zamanını
 *    açıkça yazabilir.
 *
 * @param {string} sorgu
 * @param {{ttlMs?:number}} [opts]
 */
/**
 * Veri merkezi IP'lerinde (Azure/AWS/Oracle) getProduct sayfası sık 403/WAF
 * engeline takılan mağazalar. Ürün adı aramasında kaynak seçerken açık 3D/teknoloji
 * mağazaları her zaman bunların ÖNÜNE alınır (yine de karşılaştırmada taranırlar).
 */
export const KIRILGAN_KAYNAK_SITELER = new Set([
  'trendyol', 'amazon', 'n11', 'hepsiburada', 'ciceksepeti',
  'teknosa', 'pttavm', 'vatan', 'mediamarkt', 'itopya',
  'amazon_us', 'amazon_fr', 'amazon_jp', 'amazon_it', 'walmart_us', 'bestbuy_us', 'target_us',
  'ebay_us', 'ebay_fr', 'ebay_it', '3dprintersonlinestore_us', 'rakuten_jp', 'yodobashi', 'boulanger',
]);

function kaynakOncelikSirala(liste) {
  return [...liste].sort((a, b) => {
    // Stokta olduğu bilinen adaylar stokta olmayanların (stokta:0 veya inStock:false) önüne geçer
    const aStokDisi = (a.stokta === 0 || a.stokta === false || a.inStock === false) ? 1 : 0;
    const bStokDisi = (b.stokta === 0 || b.stokta === false || b.inStock === false) ? 1 : 0;
    if (aStokDisi !== bStokDisi) return aStokDisi - bStokDisi;
    const aKirilgan = KIRILGAN_KAYNAK_SITELER.has(a.siteId) ? 1 : 0;
    const bKirilgan = KIRILGAN_KAYNAK_SITELER.has(b.siteId) ? 1 : 0;
    if (aKirilgan !== bKirilgan) return aKirilgan - bKirilgan;
    const puanFark = (b.puan || 0) - (a.puan || 0);
    if (Math.abs(puanFark) > 1e-6) return puanFark;
    const af = a.fiyat != null ? 0 : (a.price != null ? 0 : 1);
    const bf = b.fiyat != null ? 0 : (b.price != null ? 0 : 1);
    if (af !== bf) return af - bf;
    return (a.fiyat ?? a.price ?? Infinity) - (b.fiyat ?? b.price ?? Infinity);
  });
}

function benzersizSiteAdaylari(siraliListe, max = 5) {
  const goruldu = new Set();
  const out = [];
  for (const x of siraliListe) {
    if (!x || !x.url) continue;
    const anahtar = x.siteId || x.url;
    if (goruldu.has(anahtar)) continue;
    goruldu.add(anahtar);
    out.push(x);
    if (out.length >= max) break;
  }
  return out;
}

export function katalogdanKaynakAdayi(sorgu, opts = {}) {
  const { temizSorgu } = butceCikar(String(sorgu || ''));
  const temiz = temizSorgu.trim();
  if (temiz.length < 2) return null;
  const market = normalizeMarket(opts.market || 'tr');
  const izinliSiteler = taramaMarketSiteIds(market);
  const beklenenPara = PAZARLAR[market]?.currency || 'TRY';

  const denemeSorgulari = [...sorguKademeleriUret(temiz)];
  const duz = yazimDuzelt(temiz);
  if (duz && duz.toLowerCase() !== temiz.toLowerCase()) {
    for (const k of sorguKademeleriUret(duz)) {
      if (!denemeSorgulari.some(x => x.toLowerCase() === k.toLowerCase())) {
        denemeSorgulari.push(k);
      }
    }
  }
  if (!denemeSorgulari.length) denemeSorgulari.push(temiz);

  let secilen = null;
  let benzersiz = [];
  let eslesenSorgu = temiz;

  for (const adaySorgu of denemeSorgulari) {
    let adaylar = [];
    try {
      adaylar = katalogUrunleriAra(adaySorgu, {
        limit: 40,
        perSiteLimit: 4,
        ttlMs: opts.ttlMs,
        market,
      });
    } catch {
      continue;
    }
    if (!Array.isArray(adaylar) || !adaylar.length) continue;

    const istenenRenk = extractColors(adaySorgu)[0] || null;
    const puanli = adaylar
      .filter(a => (!a.siteId || izinliSiteler.has(a.siteId) || (market === 'tr' && !adapterById(a.siteId)))
        && (!a.paraBirimi || a.paraBirimi === beklenenPara)
        && (a.fiyat == null || Number(a.fiyat) > 0))
      .map(a => {
        const renkBonus = (istenenRenk && a.gorselRenk && a.gorselRenk === istenenRenk) ? 0.08 : 0;
        return { ...a, url: a.urunUrl, puan: sorguPuanla(a.baslik, adaySorgu) + (a.fiyat != null ? 0.03 : 0) + renkBonus };
      })
      .filter(a => a.puan >= 0.35);

    const eslesenler = kaynakOncelikSirala(
      puanli.filter(a => kaynakEslesirMi(adaySorgu, {
        title: a.baslik, brand: a.marka, url: a.urunUrl, color: a.gorselRenk || undefined,
      }))
    );
    const grup = benzersizSiteAdaylari(eslesenler, 5);
    if (grup.length) {
      benzersiz = grup;
      secilen = grup[0];
      eslesenSorgu = adaySorgu;
      break;
    }
  }
  if (!secilen) return null;

  const cevir = (x) => {
    const adapter = adapterById(x.siteId);
    return {
      url: x.urunUrl,
      title: x.baslik,
      price: x.fiyat ?? null,
      brand: x.marka ?? null,
      siteId: x.siteId,
      siteName: adapter?.name || x.siteId,
      stokta: x.stokta,
      gorselUrl: x.gorselUrl || null,
      paraBirimi: x.paraBirimi || null,
      // 🗂️ Katalogdan geldiğini AÇIKÇA işaretle (uydurma "canlı tarama" görüntüsü yok).
      kaynak: 'katalog',
      kaynakTur: x.kaynakTur || null,
      guncellemeTs: x.guncellemeTs || null,
      katalogYasMs: x.yasMs ?? null,
      aramaKademesi: 0,
      aramaSorgusu: eslesenSorgu,
    };
  };

  return {
    ...cevir(secilen),
    yedekAdaylar: benzersiz.slice(1).map(cevir),
  };
}

export async function hizliKaynakUrunBul(sorgu, { timeoutMs = 6500, signal: disSinyal = null, katalogTtlMs = undefined, taze = false, market = 'tr' } = {}) {
  const { temizSorgu: butcesiz } = butceCikar(String(sorgu || ''));
  const temizSorgu = butcesiz.trim();
  if (!temizSorgu || temizSorgu.length < 2) return null;
  const etkinMarket = normalizeMarket(market);
  const izinliSiteler = taramaMarketSiteIds(etkinMarket);

  const key = `${etkinMarket}:${temizSorgu.toLocaleLowerCase('tr-TR')}`;
  const cached = taze ? null : KAYNAK_CACHE.get(key);
  if (cached && (Date.now() - cached.ts < CACHE_TTL_MS)) {
    return cached.urun;
  }

  // 🗂️ KATMAN 0: yerel katalog indeksi — stokta ürün varsa ağ isteği yok, milisaniyeler sürer.
  // Katalog adayı yalnızca tükendiyse (stokta: 0/false) hemen kilitlenmeyiz; canlı
  // mağazalar taranır, yine bulunamazsa en sonda yedek olarak döner.
  const katalogAdayi = katalogdanKaynakAdayi(temizSorgu, { ttlMs: katalogTtlMs, market: etkinMarket });
  const katalogStokta = katalogAdayi && katalogAdayi.stokta !== 0 && katalogAdayi.stokta !== false;
  if (katalogAdayi && katalogStokta) {
    KAYNAK_CACHE.set(key, { ts: Date.now(), urun: katalogAdayi });
    console.log('[urunArama] kaynak katalog indeksinden bulundu (ağ isteği yok): "'
      + katalogAdayi.title.slice(0, 60) + '"');
    return katalogAdayi;
  }

  // Dış iptal: çağıran (job worker) iptal ederse tarama durur.
  const iptal = disSinyal || new AbortController().signal;

  // 3D kategorisinde n11 de taranır (2026-11-05): eSun ePLA-HS gibi niş
  // filamentler yalnız n11'de stokta olabiliyor.
  const is3D = _3D_KELIMELER.test(temizSorgu);
  const hedefSiteler = etkinMarket === 'tr'
    ? (is3D
      ? ['porima3d', '3dteknomarket', 'bilgitoptan', '3dream', 'filamenthane', 'filamenteria', 'robotistan', '3dcim', '3dhocasi', 'matersan', 'rfturkiye', 'filamentdepom', '3dortgen', 'filamentsan', 'kirpilab', 'efilament', 'makerpazar', '3dmarketim', 'samm', 'filamentmarketim', 'domirobot', 'robolinkmarket', 'fixx3d', 'hepsiburada', 'trendyol', 'n11']
      : ['robotistan', 'samm', 'direnc', 'hepsiburada', 'vatan', 'mediamarkt', 'trendyol', 'amazon', 'n11']
    ).filter(id => izinliSiteler.has(id))
    : taramaAdaptersByMarket(etkinMarket).map(a => a.id);

  // 🛑 2026-11-14: AbortController yayılımı. Zaman aşımında promise'i yalnızca
  // reddetmek yetmiyordu — altındaki fetch/tarayıcı isteği arka planda çalışmaya
  // devam ediyordu (zombi istek birikmesi). Artık sinyal adaptöre iletilir.
  const sureli = (promise, ms, signal = null) => new Promise((resolve, reject) => {
    let bitti = false;
    const bitir = (fn, arg) => { if (bitti) return; bitti = true; clearTimeout(t); fn(arg); };
    const t = setTimeout(() => bitir(reject, new Error('zaman aşımı')), ms);
    if (signal && typeof signal.addEventListener === 'function') {
      signal.addEventListener('abort', () => bitir(reject, new Error('iptal edildi')), { once: true });
    }
    promise.then(v => bitir(resolve, v), e => bitir(reject, e));
  });

  /**
   * Tek bir sorguyla hedef siteleri tarar ve en iyi adayı döndürür.
   * Bulunamazsa `null` (çağıran bir sonraki kademeyi dener).
   */
  const tekSorguAra = async (aramaSorgusu) => {
    const istekler = hedefSiteler.map(async (siteId) => {
      try {
        const adapter = adapterById(siteId);
        if (!adapter || typeof adapter.searchProducts !== 'function') return [];
        const sonuclar = await sureli(
          adapter.searchProducts(aramaSorgusu, { spend: 0, signal: iptal }),
          timeoutMs,
          iptal,
        );
        return (sonuclar || []).map(u => ({ ...u, siteId, siteName: adapter.name }));
      } catch {
        return [];
      }
    });

    const gruplar = await Promise.allSettled(istekler);
    const tumAdaylar = [];
    for (const g of gruplar) {
      if (g.status === 'fulfilled' && Array.isArray(g.value)) {
        tumAdaylar.push(...g.value);
      }
    }
    if (!tumAdaylar.length) return null;

    // Adayları puanla
    // NOT (2026-11-03): fiyat ZORUNLU DEĞİL. İkas mağazaları fiyatı mağaza para
    // biriminde (ör. USD) döndürebiliyor; adaptör o durumda price:null verir ve TL
    // sanılmaz. Kaynak URL seçimi BAŞLIK puanına dayanır, fiyata değil.
    const puanli = tumAdaylar
      .filter(a => a && a.url && a.title && (a.price == null || Number(a.price) > 0))
      .map(a => ({
        ...a,
        puan: sorguPuanla(a.title, aramaSorgusu),
      }))
      .filter(a => a.puan >= 0.35);

    // Sıralamadan sonra ÜRÜN KİMLİĞİ doğrulaması: açık mağazalar (non-WAF)
    // her zaman kırılgan pazaryerlerinin (Trendyol/Amazon/HB) önüne alınır.
    // İlk kaynak okunamazsa (403) yedek adaylar sırayla denenebilir.
    const eslesenler = kaynakOncelikSirala(
      puanli.filter(a => kaynakEslesirMi(aramaSorgusu, a))
    );
    const benzersiz = benzersizSiteAdaylari(eslesenler, 5);
    if (!benzersiz.length) return null;
    return {
      ...benzersiz[0],
      yedekAdaylar: benzersiz.slice(1),
    };
  };

  // KADEMELİ ARAMA (2026-11-05): ilk kademede bulunursa DUR (fazladan istek yok).
  const kademeler = [...sorguKademeleriUret(temizSorgu)];
  const duzSorgu = yazimDuzelt(temizSorgu);
  if (duzSorgu && duzSorgu.toLowerCase() !== temizSorgu.toLowerCase()) {
    for (const k of sorguKademeleriUret(duzSorgu)) {
      if (!kademeler.some(x => x.toLowerCase() === k.toLowerCase())) {
        kademeler.push(k);
      }
    }
  }
  for (let i = 0; i < kademeler.length; i++) {
    const sonuc = await tekSorguAra(kademeler[i]);
    if (sonuc) {
      const enIyi = { ...sonuc, aramaKademesi: i, aramaSorgusu: kademeler[i] };
      // Önbellek: orijinal sorgu anahtarıyla saklanır (aynı ürün için tekrar arama yok).
      KAYNAK_CACHE.set(key, { ts: Date.now(), urun: enIyi });
      if (i > 0) {
        console.log('[urunArama] kaynak kademeli aramayla bulundu'
          + ' (kademe ' + (i + 1) + '/' + kademeler.length + '): "' + kademeler[i] + '"');
      }
      return enIyi;
    }
  }

  if (katalogAdayi) {
    return katalogAdayi;
  }
  return null;
}
