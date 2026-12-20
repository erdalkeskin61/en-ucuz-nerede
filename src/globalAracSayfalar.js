/**
 * 🌍 Çok Dilli Global Araç Sayfaları (EN / FR / JA) — 2026-11-23
 *
 * Amaç: Dil bağımsız iki teknik aracı (tarayıcı içi STL/3MF Maliyet Hesaplayıcı
 * ve Cura Slicer Eklentisi) küresel organik trafiğe ve Impact / global mağaza
 * dönüşümlerine açmak:
 *   - GET /en/cost-calculator
 *   - GET /fr/calculateur-cout
 *   - GET /ja/cost-calculator
 *   - GET /en/slicer
 *   - GET /fr/slicer
 *   - GET /ja/slicer
 *
 * DÜRÜSTLÜK:
 *  - STL/3MF ve G-Code ayrıştırma tamamen tarayıcıda çalışır (sıfır yükleme).
 *  - Varsayılan filament/elektrik değerleri düzenlenebilir girdi olarak açıkça
 *    etiketlenir; uydurma canlı fiyat basılmaz.
 *  - Global mağaza CTA bağlantıları yapılandırılmış Impact şablonu (`afiliyeLink`)
 *    üzerinden geçer ve `rel="noopener sponsored"` taşır.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  htmlKacis, sayfaIskeleti, dilSeciciHtml, ga4HeadSnip, temaDugmesiHtml, hreflangKodu,
  GLOBAL_KATALOG_YOLLARI, GLOBAL_REHBER_YOLLARI, GLOBAL_SEPET_YOLLARI, BORSA_YOLLARI,
  footerHubHtml, navYollariGetir, SEO_KATEGORILER, kategoriYoluGetir, globalVitrinVerisi,
} from './seoSayfalar.js';
import { formatPara } from './util.js';
import { normalizeDil, sozlukGetir } from './i18n/index.js';
import { afiliyeLink, afiliyeAyarlari, aiModelPartnerLinkleri } from './afiliye.js';
import { adaptersByMarket, taramaAdaptersByMarket } from './sites/index.js';
import { globalDuelloAlternatifHaritasi } from './globalDuelloRehberleri.js';
import { anaSayfaKampanyaBannerHtml, maliyetMeshyBannerHtml } from './kampanyalar.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
let _indexSablon = null;
let _maliyetSablon = null;
let _sepetSablon = null;
let _slicerSablon = null;
let _ayarlarSablon = null;
function sablonOku(dosya) {
  return fs.readFileSync(path.join(__dirname, '..', 'public', dosya), 'utf8');
}
function indexSablonOku() {
  if (!_indexSablon || process.env.NODE_ENV !== 'production') _indexSablon = sablonOku('index.html');
  return _indexSablon;
}
function maliyetSablonOku() {
  if (!_maliyetSablon || process.env.NODE_ENV !== 'production') _maliyetSablon = sablonOku('maliyet.html');
  return _maliyetSablon;
}
function sepetSablonOku() {
  if (!_sepetSablon || process.env.NODE_ENV !== 'production') _sepetSablon = sablonOku('sepet.html');
  return _sepetSablon;
}
function slicerSablonOku() {
  if (!_slicerSablon || process.env.NODE_ENV !== 'production') _slicerSablon = sablonOku('slicer.html');
  return _slicerSablon;
}
function ayarlarSablonOku() {
  if (!_ayarlarSablon || process.env.NODE_ENV !== 'production') _ayarlarSablon = sablonOku('ayarlar.html');
  return _ayarlarSablon;
}

export const GLOBAL_URUNLER_YOLLARI = GLOBAL_KATALOG_YOLLARI;
export { GLOBAL_REHBER_YOLLARI, GLOBAL_SEPET_YOLLARI };

export const GLOBAL_ANA_YOLLARI = Object.freeze({
  en: '/en',
  fr: '/fr',
  ja: '/ja',
  ru: '/ru',
  it: '/it',
  cn: '/cn',
});

export const GLOBAL_BORSA_YOLLARI = Object.freeze({
  en: BORSA_YOLLARI.en,
  fr: BORSA_YOLLARI.fr,
  ja: BORSA_YOLLARI.ja,
  ru: BORSA_YOLLARI.ru,
  it: BORSA_YOLLARI.it,
  cn: BORSA_YOLLARI.cn,
});

export const BORSA_YOL_HARITASI = BORSA_YOLLARI;

export const GLOBAL_MALIYET_YOLLARI = Object.freeze({
  en: '/en/cost-calculator',
  fr: '/fr/calculateur-cout',
  ja: '/ja/cost-calculator',
  ru: '/ru/cost-calculator',
  it: '/it/cost-calculator',
  cn: '/cn/cost-calculator',
});

export const GLOBAL_SLICER_YOLLARI = Object.freeze({
  en: '/en/slicer',
  fr: '/fr/slicer',
  ja: '/ja/slicer',
  ru: '/ru/slicer',
  it: '/it/slicer',
  cn: '/cn/slicer',
});

export const GLOBAL_AYARLAR_YOLLARI = Object.freeze({
  en: '/en/alerts',
  fr: '/fr/alertes',
  ja: '/ja/alerts',
  ru: '/ru/alerts',
  it: '/it/alerts',
  cn: '/cn/alerts',
});

export const GLOBAL_EMBED_YOLLARI = Object.freeze({
  en: '/en/embed',
  fr: '/fr/embed',
  ja: '/ja/embed',
  ru: '/ru/embed',
  it: '/it/embed',
  cn: '/cn/embed',
});

const CREALITY_MAGAZA_KOK = Object.freeze({
  en: { siteId: 'creality_us', base: 'https://store.creality.com', searchYol: '/search?q=' },
  fr: { siteId: 'creality_fr', base: 'https://store.creality.com/fr', searchYol: '/search?q=' },
  ja: { siteId: 'creality_jp', base: 'https://store.creality.com/jp', searchYol: '/search?q=' },
  ru: { siteId: 'creality_us', base: 'https://store.creality.com', searchYol: '/search?q=' },
  it: { siteId: 'creality_eu', base: 'https://store.creality.com/eu', searchYol: '/search?q=' },
  cn: { siteId: 'creality_us', base: 'https://store.creality.com', searchYol: '/search?q=' },
});

function hreflangEtiketleri(tabanUrl, yolHaritasi) {
  const satirlar = [
    `<link rel="alternate" hreflang="tr" href="${htmlKacis(tabanUrl + yolHaritasi.tr)}" />`,
    `<link rel="alternate" hreflang="en" href="${htmlKacis(tabanUrl + yolHaritasi.en)}" />`,
    `<link rel="alternate" hreflang="fr" href="${htmlKacis(tabanUrl + yolHaritasi.fr)}" />`,
    `<link rel="alternate" hreflang="ja" href="${htmlKacis(tabanUrl + yolHaritasi.ja)}" />`,
    ...(yolHaritasi.ru ? [`<link rel="alternate" hreflang="ru" href="${htmlKacis(tabanUrl + yolHaritasi.ru)}" />`] : []),
    ...(yolHaritasi.it ? [`<link rel="alternate" hreflang="it" href="${htmlKacis(tabanUrl + yolHaritasi.it)}" />`] : []),
    ...(yolHaritasi.cn ? [`<link rel="alternate" hreflang="zh-CN" href="${htmlKacis(tabanUrl + yolHaritasi.cn)}" />`] : []),
    `<link rel="alternate" hreflang="x-default" href="${htmlKacis(tabanUrl + yolHaritasi.en)}" />`,
  ];
  return satirlar.join('\n  ');
}

function dilSeciciCubugu(aktifDil, yolHaritasi) {
  const ogeler = [
    { dil: 'tr', etiket: 'TR' },
    { dil: 'en', etiket: 'EN' },
    { dil: 'fr', etiket: 'FR' },
    { dil: 'ja', etiket: 'JA' },
    { dil: 'ru', etiket: 'RU' },
    { dil: 'it', etiket: 'IT' },
    { dil: 'cn', etiket: 'CN' },
  ];
  return `<div class="seo-ic-linkler" aria-label="Language" style="margin:0 0 14px">
    ${ogeler.map(o => `<a class="seo-ic-link"${o.dil === aktifDil ? ' style="background:var(--ana);color:#fff;border-color:var(--ana)"' : ''} href="${htmlKacis(yolHaritasi[o.dil])}">${o.etiket}</a>`).join('')}
  </div>`;
}

function crealityAracLinki(dil, sorgu = 'PLA Filament') {
  const hedef = CREALITY_MAGAZA_KOK[dil] || CREALITY_MAGAZA_KOK.en;
  const hamUrl = `${hedef.base}${hedef.searchYol}${encodeURIComponent(sorgu)}`;
  const ayarlar = afiliyeAyarlari();
  const bagli = afiliyeLink(hedef.siteId, hamUrl, ayarlar);
  const k3Ham = 'https://store.creality.com/products/k3-multi-material-multicolor-3d-printer';
  return {
    siteId: hedef.siteId,
    storeUrl: bagli || hamUrl,
    base: hedef.base,
    k3Url: afiliyeLink(hedef.siteId, k3Ham, ayarlar) || k3Ham,
    afiliyeAktif: !!(bagli && bagli !== hamUrl),
  };
}

const MALIYET_KOPYA = Object.freeze({
  en: {
    title: '3D Print Cost & Profit Calculator (STL / 3MF) — Baski Hesap',
    desc: 'Drop an STL or multi-object Bambu/Orca 3MF file in your browser (zero upload) or test 1-click sample STLs to compute weight, electricity, margin, and cheapest in-stock spools.',
    rozet: 'Global Workshop Tool · 100% Client-Side',
    h1: 'Calculate your <b>3D print cost</b> &amp; selling price in seconds',
    alt: 'Drop any STL/3MF file or enter slicer weight &amp; hours. Everything runs locally in your browser with editable filament, electricity and margin settings.',
    stlBaslik: 'Drop your STL / 3MF file for instant weight estimate',
    stlGizlilik: 'Processed 100% on your device',
    stlBirakAna: 'Drag & drop an STL or 3MF file here',
    stlBirakAlt: 'or click to browse · max 100 MB · never uploaded to a server',
    ornekEtiket: 'Try 1-click with a sample STL:',
    ornekFigur: 'Tabletop Figurine (~43 g)',
    ornekRozet: 'Multi-Color Badge (~36 g)',
    aiIpucu: 'No STL yet? Create from text or photo:',
    akisBaslik: 'Photo-to-Print &amp; Sell Workflow (3 Steps)',
    akisRehberLink: 'Meshy vs Hi3D Cost Guide →',
    akisAdim1Bas: '1. Photo / Idea → 3D Printable Model',
    akisAdim1Aciklama: (m, h) => `Turn a customer photo or prompt into an <code>.stl/.3mf</code> mesh using ${m} (figurines &amp; prototypes) or ${h} (no-split multi-color prints).`,
    akisAdim2Bas: '2. Calculate Cost + Target Margin',
    akisAdim2Aciklama: 'Drop the model above to compute material grams, waste, electricity, machine wear, and your instant customer quote.',
    akisAdim3Bas: '3. Pick the Cheapest Spools in Stock',
    akisAdim3Aciklama: (ana, sep) => `Compare <a href="${ana}">live regional spool prices</a> or bundle 3–4 colors with <a href="${sep}">Smart Basket</a>.`,
    boyut: 'Dimensions',
    hacim: 'Volume',
    agirlik: 'Est. Weight',
    dolulukLabel: 'Infill',
    malzemeLabel: 'Material',
    inceAyar: 'Fine tune:',
    aktarBtn: 'Apply this weight to cost calculator',
    girdiBaslik: 'Print Inputs (Editable)',
    gramajLabel: 'Model Weight (g)',
    sureLabel: 'Print Time (hours)',
    gucLabel: 'Printer Power (W)',
    filamentFiyatLabel: 'Filament Price ($ / kg)',
    elektrikLabel: 'Electricity ($ / kWh)',
    yipranmaLabel: 'Machine Wear ($ / hour)',
    fireLabel: 'Waste / Failure Allowance (%)',
    varsayilanFilamentKg: 20,
    varsayilanElektrikKwh: 0.16,
    varsayilanYipranma: 0.25,
    varsayilanPara: 'USD',
    varsayilanYerel: 'en-US',
    ciktiBaslik: 'Cost Breakdown &amp; Retail Pricing',
    hammadde: 'Material + Waste',
    elektrik: 'Electricity',
    amortisman: 'Machine Wear',
    netMaliyet: 'Net Print Cost',
    satisBaslik: 'Suggested Selling Price (Margin Tiers)',
    magazaBaslik: 'Official Creality Store &amp; Supplies',
    magazaMetin: 'Need filament, hardened nozzles, or a multicolor 3D printer for this print?',
    magazaButonFilament: 'Shop Filament on Creality Store ↗',
    magazaButonK3: 'Creality K3 Multi-Color Printer ↗',
    slicerPromo: 'Want automated estimates directly inside UltiMaker Cura?',
    slicerPromoBtn: 'Get Free Cura Plugin →',
    sss: [
      { soru: 'Are my STL or 3MF files uploaded to a server?', cevap: 'No. Volume, bounding box dimensions, and weight estimation run 100% locally in your browser using JavaScript.' },
      { soru: 'How is 3D print net cost calculated?', cevap: 'Net cost sums filament weight adjusted for waste percentage, estimated electricity consumption (kW × hours × tariff), and hourly printer depreciation.' },
    ],
  },
  fr: {
    title: 'Calculateur de Coût &amp; Rentabilité Impression 3D (STL / 3MF) — Baski Hesap',
    desc: 'Glissez un fichier STL ou 3MF dans votre navigateur (zéro envoi serveur) pour calculer le poids, le filament, l’électricité, l’usure et le prix de vente conseillé.',
    rozet: 'Outil Atelier · 100% Local dans le Navigateur',
    h1: 'Calculez le <b>coût réel</b> et le prix de vente de vos impressions 3D',
    alt: 'Déposez un fichier STL/3MF ou saisissez les grammes et la durée. Le calcul s’exécute localement avec vos propres tarifs en euros (€).',
    stlBaslik: 'Déposez votre fichier STL / 3MF pour estimer le poids',
    stlGizlilik: 'Traité à 100% sur votre appareil',
    stlBirakAna: 'Glissez-déposez un fichier STL ou 3MF ici',
    stlBirakAlt: 'ou cliquez pour choisir · max 100 Mo · aucun envoi serveur',
    ornekEtiket: 'Tester en 1 clic avec un STL :',
    ornekFigur: 'Figurine bureau (~43 g)',
    ornekRozet: 'Badge multicouleur (~36 g)',
    aiIpucu: 'Pas de STL ? Générez-en un :',
    akisBaslik: 'Flux Photo-à-Vente 3D (en 3 étapes)',
    akisRehberLink: 'Guide Coût Meshy vs Hi3D →',
    akisAdim1Bas: '1. Photo / Idée → Modèle 3D imprimable',
    akisAdim1Aciklama: (m, h) => `Transformez une photo client en <code>.stl/.3mf</code> avec ${m} (figurines/prototypes) ou ${h} (impression multicouleur sans découpe).`,
    akisAdim2Bas: '2. Calculer coût réel + marge atelier',
    akisAdim2Aciklama: 'Déposez le STL ci-dessus pour chiffrer grammes, pertes, électricité, usure machine et prix de vente conseillé.',
    akisAdim3Bas: '3. Trouver les bobines les moins chères',
    akisAdim3Aciklama: (ana, sep) => `Comparez <a href="${ana}">les prix EUR en direct</a> ou regroupez 3–4 couleurs via <a href="${sep}">Panier Intelligent</a>.`,
    boyut: 'Dimensions',
    hacim: 'Volume',
    agirlik: 'Poids estimé',
    dolulukLabel: 'Remplissage',
    malzemeLabel: 'Matériau',
    inceAyar: 'Réglage fin :',
    aktarBtn: 'Appliquer ce poids au calculateur',
    girdiBaslik: 'Paramètres d’impression',
    gramajLabel: 'Poids du modèle (g)',
    sureLabel: 'Durée d’impression (h)',
    gucLabel: 'Puissance imprimante (W)',
    filamentFiyatLabel: 'Prix du filament (€ / kg)',
    elektrikLabel: 'Électricité (€ / kWh)',
    yipranmaLabel: 'Usure machine (€ / heure)',
    fireLabel: 'Marge de perte / supports (%)',
    varsayilanFilamentKg: 20,
    varsayilanElektrikKwh: 0.25,
    varsayilanYipranma: 0.25,
    varsayilanPara: 'EUR',
    varsayilanYerel: 'fr-FR',
    ciktiBaslik: 'Détail des Coûts &amp; Prix de Vente',
    hammadde: 'Filament + pertes',
    elektrik: 'Électricité',
    amortisman: 'Amortissement',
    netMaliyet: 'Coût de revient net',
    satisBaslik: 'Prix de vente conseillés (selon marge)',
    magazaBaslik: 'Boutique Officielle Creality (FR / EU)',
    magazaMetin: 'Besoin de bobines, buses ou d’une imprimante 3D rapide ?',
    magazaButonFilament: 'Voir les filaments sur Creality FR ↗',
    magazaButonK3: 'Découvrir Creality K3 Multi-Color ↗',
    slicerPromo: 'Obtenez vos estimations directement dans UltiMaker Cura :',
    slicerPromoBtn: 'Télécharger l’extension Cura →',
    sss: [
      { soru: 'Mes fichiers STL ou 3MF sont-ils envoyés sur un serveur ?', cevap: 'Non. L’analyse géométrique et le calcul du volume s’effectuent entièrement dans votre navigateur sans aucun transfert.' },
      { soru: 'Comment calculer le prix de vente d’une pièce 3D ?', cevap: 'Additionnez le coût matière (avec 10 % de pertes), l’électricité et l’amortissement machine, puis appliquez un coefficient de marge (2x à 3x selon la finition).' },
    ],
  },
  ja: {
    title: '3Dプリント原価・販売価格シミュレーター (STL / 3MF) — Baski Hesap',
    desc: 'STL・3MFファイルをブラウザにドロップするだけで重量・フィラメント代・電気代・減価償却費・推奨販売価格を即時計算（サーバー送信なし）。',
    rozet: 'ブラウザ完結ツール · 100% ローカル処理',
    h1: '3Dプリントの<b>実質原価</b>と推奨販売価格を数秒で計算',
    alt: 'STL/3MFモデルを読み込むか、スライサーのグラム数と造形時間を入力してください。すべてブラウザ内で計算され、円（¥）単位で利益率まで確認できます。',
    stlBaslik: 'STL / 3MFファイルをドロップして重量を自動見積り',
    stlGizlilik: '端末内で100%処理（送信なし）',
    stlBirakAna: 'STL または 3MF ファイルをここにドロップ',
    stlBirakAlt: 'またはクリックして選択 · 最大 100 MB · サーバーへアップロードされません',
    ornekEtiket: 'サンプルSTLで1クリック試算:',
    ornekFigur: 'フィギュア例 (~43 g)',
    ornekRozet: '多色バッジ例 (~36 g)',
    aiIpucu: 'STLがない場合はAIで作成:',
    akisBaslik: '写真・アイデアから造形＆販売ワークフロー（3ステップ）',
    akisRehberLink: 'Meshy vs Hi3D 原価ガイド →',
    akisAdim1Bas: '1. 写真・アイデア → 造形用3Dモデル',
    akisAdim1Aciklama: (m, h) => `顧客の写真や案を ${m}（フィギュア・試作）または ${h}（分割不要の多色造形）で <code>.stl/.3mf</code> 化します。`,
    akisAdim2Bas: '2. 実質原価・利益率・見積書を算出',
    akisAdim2Aciklama: '上のSTL解析エリアにドロップすると、材料重量・電気代・償却費と推奨販売価格が即座に計算されます。',
    akisAdim3Bas: '3. 最安フィラメントをストア横断で調達',
    akisAdim3Aciklama: (ana, sep) => `<a href="${ana}">国内ストアの最安価格比較</a>や、<a href="${sep}">スマートカート</a>で多色用スプールを一括手配できます。`,
    boyut: 'サイズ',
    hacim: '体積',
    agirlik: '推定重量',
    dolulukLabel: 'インフィル密度',
    malzemeLabel: '素材',
    inceAyar: '微調整:',
    aktarBtn: 'この重量を原価計算に反映する',
    girdiBaslik: '造形条件の入力',
    gramajLabel: '使用フィラメント量 (g)',
    sureLabel: '造形時間 (時間)',
    gucLabel: '消費電力 (W)',
    filamentFiyatLabel: 'フィラメント単価 (¥ / kg)',
    elektrikLabel: '電気料金単価 (¥ / kWh)',
    yipranmaLabel: '機体消耗・保守費 (¥ / 時間)',
    fireLabel: 'サポート・ロス率 (%)',
    varsayilanFilamentKg: 2800,
    varsayilanElektrikKwh: 31,
    varsayilanYipranma: 40,
    varsayilanPara: 'JPY',
    varsayilanYerel: 'ja-JP',
    ciktiBaslik: 'コスト内訳と推奨販売価格',
    hammadde: '材料費（ロス含む）',
    elektrik: '電気代',
    amortisman: '機体償却費',
    netMaliyet: '合計製造原価',
    satisBaslik: '推奨販売価格（利益倍率別）',
    magazaBaslik: 'Creality 公式ストア（日本）',
    magazaMetin: 'この造形に必要なフィラメントや高速3Dプリンターを探す：',
    magazaButonFilament: 'Creality JP でフィラメントを見る ↗',
    magazaButonK3: 'Creality K3 マルチカラー ↗',
    slicerPromo: 'UltiMaker Cura 上で造形コストとフィラメントをすぐ確認：',
    slicerPromoBtn: 'Cura プラグインを入手 →',
    sss: [
      { soru: 'STLや3MFファイルはサーバーに送信されますか？', cevap: 'いいえ。メッシュの体積計算と寸法解析はすべてご利用のブラウザ内で実行され、外部へ送信されることはありません。' },
      { soru: '3Dプリントの原価はどのように計算されますか？', cevap: '材料費（失敗・サポート分のロス率加算）＋ 電気代（消費電力×時間×電力単価）＋ プリンター消耗費の合計で算出されます。' },
    ],
  },
  ru: {
    title: 'Калькулятор себестоимости 3D-печати (STL / 3MF) — Baski Hesap',
    desc: 'Загрузите файл STL или 3MF в браузере (без отправки на сервер) и рассчитайте вес пластика, электроэнергию (₽/кВт·ч), амортизацию и цену продажи в рублях.',
    rozet: 'Мастерская и хобби · 100% локально в браузере',
    h1: 'Рассчитайте <b>реальную себестоимость</b> и цену продажи 3D-детали',
    alt: 'Перетащите STL/3MF-модель или введите граммы и часы из слайсера. Полный расчёт материала, электричества, износа и маржи в рублях (₽).',
    stlBaslik: 'Перетащите STL / 3MF для мгновенной оценки веса',
    stlGizlilik: 'Обрабатывается 100% на вашем устройстве',
    stlBirakAna: 'Перетащите файл STL / 3MF сюда',
    stlBirakAlt: 'или выберите файл · до 100 МБ · не загружается на сервер',
    ornekEtiket: 'Попробуйте на тестовом STL в 1 клик:',
    ornekFigur: 'Фигурка (~43 г)',
    ornekRozet: 'Цветной значок (~36 г)',
    aiIpucu: 'Нет STL? Создайте с помощью ИИ:',
    akisBaslik: 'От идеи или фото к печати и смете за 3 шага',
    akisRehberLink: 'Гайд Meshy vs Hi3D →',
    akisAdim1Bas: '1. Фото / идея → 3D-модель',
    akisAdim1Aciklama: (m, h) => `Сгенерируйте <code>.stl/.3mf</code> из фото или текста в ${m} (фигурки) или ${h} (многоцветные модели без разделения).`,
    akisAdim2Bas: '2. Себестоимость, прибыль и смета',
    akisAdim2Aciklama: 'Перетащите модель выше — мгновенно рассчитаем вес пластика, электричество, амортизацию и цену для клиента.',
    akisAdim3Bas: '3. Выгодный филамент с доставкой',
    akisAdim3Aciklama: (ana, sep) => `<a href="${ana}">Сравните цены в рублях</a> или соберите набор в <a href="${sep}">Умной корзине</a>.`,
    boyut: 'Габариты',
    hacim: 'Объём',
    agirlik: 'Расчётный вес',
    dolulukLabel: 'Заполнение',
    malzemeLabel: 'Материал',
    inceAyar: 'Точно:',
    aktarBtn: 'Перенести вес в калькулятор',
    girdiBaslik: 'Параметры печати',
    gramajLabel: 'Вес модели (г)',
    sureLabel: 'Время печати (ч)',
    gucLabel: 'Мощность (Вт)',
    filamentFiyatLabel: 'Цена филамента (₽ / кг)',
    elektrikLabel: 'Электричество (₽ / кВт·ч)',
    yipranmaLabel: 'Амортизация (₽ / час)',
    fireLabel: 'Запас на брак и поддержки (%)',
    varsayilanFilamentKg: 1500,
    varsayilanElektrikKwh: 6.0,
    varsayilanYipranma: 25,
    varsayilanPara: 'RUB',
    varsayilanYerel: 'ru-RU',
    ciktiBaslik: 'Структура затрат и цена продажи',
    hammadde: 'Пластик (с запасом)',
    elektrik: 'Электричество',
    amortisman: 'Амортизация принтера',
    netMaliyet: 'Итоговая себестоимость',
    satisBaslik: 'Рекомендуемая цена продажи',
    magazaBaslik: 'Официальный магазин Creality',
    magazaMetin: 'Подберите филамент и скоростные 3D-принтеры:',
    magazaButonFilament: 'Смотреть филамент Creality ↗',
    magazaButonK3: 'Creality K3 Multi-Color ↗',
    slicerPromo: 'Рассчитывайте стоимость сразу после нарезки в UltiMaker Cura:',
    slicerPromoBtn: 'Скачать плагин Cura →',
    sss: [
      { soru: 'Отправляются ли мои STL / 3MF файлы на сервер?', cevap: 'Нет. Весь расчёт геометрии, объёма и веса выполняется локально в вашем браузере.' },
      { soru: 'Как считается себестоимость 3D-печати?', cevap: 'Складывается стоимость пластика (с учётом процента брака и поддержек), расход электроэнергии и почасовая амортизация принтера.' },
    ],
  },
  it: {
    title: 'Calcolatore Costi Stampa 3D (STL / 3MF) — Baski Hesap',
    desc: 'Trascina un file STL o 3MF nel browser (zero caricamenti) per calcolare peso del filamento, elettricità (€/kWh), ammortamento e prezzo di vendita in Euro.',
    rozet: 'Laboratorio e Hobby · 100% locale nel browser',
    h1: 'Calcola il <b>costo reale</b> e il prezzo di vendita della tua stampa 3D',
    alt: 'Carica un file STL/3MF o inserisci grammi e ore dallo slicer. Calcolo completo di filamento, elettricità, usura e margine in Euro (€).',
    stlBaslik: 'Trascina un file STL / 3MF per la stima istantanea del peso',
    stlGizlilik: 'Elaborato al 100% sul tuo dispositivo',
    stlBirakAna: 'Trascina qui il file STL / 3MF',
    stlBirakAlt: 'oppure scegli un file · fino a 100 MB · mai inviato al server',
    ornekEtiket: 'Prova con uno STL di test in 1 clic:',
    ornekFigur: 'Statuetta (~43 g)',
    ornekRozet: 'Badge multicolore (~36 g)',
    aiIpucu: 'Non hai uno STL? Crealo con l’IA:',
    akisBaslik: 'Dall’idea o foto alla stampa e preventivo in 3 passaggi',
    akisRehberLink: 'Guida Meshy vs Hi3D →',
    akisAdim1Bas: '1. Foto / idea → Modello 3D',
    akisAdim1Aciklama: (m, h) => `Genera un <code>.stl/.3mf</code> da foto o testo con ${m} (miniature) oppure ${h} (multicolore senza tagli).`,
    akisAdim2Bas: '2. Costo, margine e preventivo',
    akisAdim2Aciklama: 'Trascina il file qui sopra: calcoliamo subito peso, elettricità, ammortamento e prezzo consigliato al cliente.',
    akisAdim3Bas: '3. Filamento conveniente spedizione inclusa',
    akisAdim3Aciklama: (ana, sep) => `<a href="${ana}">Confronta i prezzi in Euro</a> oppure ottimizza l’ordine nel <a href="${sep}">Carrello Intelligente</a>.`,
    boyut: 'Dimensioni',
    hacim: 'Volume',
    agirlik: 'Peso stimato',
    dolulukLabel: 'Riempimento',
    malzemeLabel: 'Materiale',
    inceAyar: 'Fine:',
    aktarBtn: 'Trasferisci peso nel calcolatore',
    girdiBaslik: 'Parametri di stampa',
    gramajLabel: 'Peso modello (g)',
    sureLabel: 'Durata stampa (ore)',
    gucLabel: 'Potenza (W)',
    filamentFiyatLabel: 'Prezzo filamento (€ / kg)',
    elektrikLabel: 'Elettricità (€ / kWh)',
    yipranmaLabel: 'Ammortamento (€ / ora)',
    fireLabel: 'Scarto e supporti (%)',
    varsayilanFilamentKg: 19,
    varsayilanElektrikKwh: 0.28,
    varsayilanYipranma: 0.3,
    varsayilanPara: 'EUR',
    varsayilanYerel: 'it-IT',
    ciktiBaslik: 'Dettaglio costi e prezzo di vendita',
    hammadde: 'Filamento (con scarto)',
    elektrik: 'Elettricità',
    amortisman: 'Ammortamento stampante',
    netMaliyet: 'Costo netto di produzione',
    satisBaslik: 'Prezzo di vendita consigliato',
    magazaBaslik: 'Negozio Ufficiale Creality EU',
    magazaMetin: 'Scopri filamenti e stampanti 3D ad alta velocità:',
    magazaButonFilament: 'Esplora filamenti Creality ↗',
    magazaButonK3: 'Creality K3 Multi-Color ↗',
    slicerPromo: 'Calcola i costi subito dopo lo slicing in UltiMaker Cura:',
    slicerPromoBtn: 'Scarica plugin Cura →',
    sss: [
      { soru: 'I miei file STL / 3MF vengono caricati sul server?', cevap: 'No. Tutta l’analisi di geometria, volume e peso avviene localmente nel tuo browser.' },
      { soru: 'Come viene calcolato il costo di una stampa 3D?', cevap: 'Somma il costo del materiale (con margine di scarto e supporti), l’energia elettrica consumata e l’ammortamento orario della stampante.' },
    ],
  },
  cn: {
    title: '3D 打印成本与报价计算器（STL / 3MF 本地解析）— Baski Hesap',
    desc: '拖入 STL 或 3MF 模型文件（100% 本地浏览器运行、绝不上传），以人民币（¥）精准核算耗材克重、电费、折旧与建议售价。',
    rozet: '工作室与创客 · 100% 本地浏览器计算',
    h1: '精准计算 3D 打印<b>真实成本</b>与合理售价',
    alt: '拖入 STL/3MF 模型或直接输入切片软件克重与打印时长，完整核算人民币（¥）耗材、电费、设备折旧与利润率。',
    stlBaslik: '拖入 STL / 3MF 文件即刻估算克重与成本',
    stlGizlilik: '100% 本地设备处理，绝不上传',
    stlBirakAna: '将 STL / 3MF 文件拖放到此处',
    stlBirakAlt: '或点击选择文件 · 最大 100 MB · 模型永不离开您的电脑',
    ornekEtiket: '一键试用内置测试 STL：',
    ornekFigur: '手办摆件（约 43 g）',
    ornekRozet: '多色徽章（约 36 g）',
    aiIpucu: '还没有 STL 模型？用 AI 一键生成：',
    akisBaslik: '从创意/照片到 3D 打印报价只需 3 步',
    akisRehberLink: 'Meshy vs Hi3D 对比指南 →',
    akisAdim1Bas: '1. 照片/文字 → 3D 模型',
    akisAdim1Aciklama: (m, h) => `用 ${m}（单色手办）或 ${h}（免拆件多色模型）生成 <code>.stl/.3mf</code> 文件。`,
    akisAdim2Bas: '2. 成本、利润与报价单',
    akisAdim2Aciklama: '将模型拖入上方区域，秒出克重、电费、折旧与客户参考报价。',
    akisAdim3Bas: '3. 对比含运费低价耗材',
    akisAdim3Aciklama: (ana, sep) => `<a href="${ana}">按人民币对比耗材单价</a>，或前往 <a href="${sep}">智能购物车</a> 优化凑单包邮。`,
    boyut: '尺寸',
    hacim: '体积',
    agirlik: '预估克重',
    dolulukLabel: '填充率',
    malzemeLabel: '材料',
    inceAyar: '微调：',
    aktarBtn: '将克重导入计算器',
    girdiBaslik: '打印参数设置',
    gramajLabel: '模型克重 (g)',
    sureLabel: '打印时长 (小时)',
    gucLabel: '打印功率 (W)',
    filamentFiyatLabel: '耗材单价 (¥ / kg)',
    elektrikLabel: '电价 (¥ / kWh)',
    yipranmaLabel: '设备折旧 (¥ / 小时)',
    fireLabel: '废品与支撑损耗 (%)',
    varsayilanFilamentKg: 69,
    varsayilanElektrikKwh: 0.6,
    varsayilanYipranma: 1.5,
    varsayilanPara: 'CNY',
    varsayilanYerel: 'zh-CN',
    ciktiBaslik: '成本明细与建议售价',
    hammadde: '耗材成本（含损耗）',
    elektrik: '电费成本',
    amortisman: '设备折旧',
    netMaliyet: '生产净成本',
    satisBaslik: '建议对外售价',
    magazaBaslik: 'Creality 创想三维官方商城',
    magazaMetin: '查看高速 3D 打印机与官方耗材：',
    magazaButonFilament: '查看创想官方耗材 ↗',
    magazaButonK3: 'Creality K3 多色机型 ↗',
    slicerPromo: '在 UltiMaker Cura 切片完成后直接弹出单件成本：',
    slicerPromoBtn: '下载 Cura 插件 →',
    sss: [
      { soru: '我的 STL / 3MF 模型文件会上传到服务器吗？', cevap: '不会。所有网格几何体积与耗材克重计算均完全在本地浏览器内完成。' },
      { soru: '3D 打印真实成本是如何核算的？', cevap: '综合耗材克重（含支撑与损耗率）、打印耗电量以及每小时设备折旧维护成本。' },
    ],
  },
});

const SLICER_KOPYA = Object.freeze({
  en: {
    title: 'UltiMaker Cura &amp; Slicer Plugin — Baski Hesap',
    desc: 'Free plugin for UltiMaker Cura, OrcaSlicer, Bambu Studio and PrusaSlicer. Read filament weight directly after slicing and open the cost calculator or store links.',
    rozet: 'Cura · OrcaSlicer · Bambu Studio · PrusaSlicer',
    h1: 'See print weight &amp; filament deals <b>right after slicing</b>',
    alt: 'Install BaskiHesap.curapackage in UltiMaker Cura or drop any .gcode file below to inspect filament usage instantly.',
    dropBaslik: 'Drop a .gcode file here (or click) for instant client-side inspection',
    dropAlt: 'Reads ; filament used [g] and material tags locally in your browser.',
    indirBaslik: 'Download &amp; Install',
    curaBtn: 'Download Cura Plugin (BaskiHesap.curapackage)',
    pyBtn: 'Download Python Post-Processor (en_ucuz_slicer.py)',
    maliyetBtn: 'Open STL Cost Calculator →',
    magazaBtn: 'Check Creality Official Store ↗',
    adimlar: [
      'Download <b>BaskiHesap.curapackage</b> and drag it into the UltiMaker Cura window (or install from UltiMaker Marketplace).',
      'Restart Cura, slice any 3D model, and click <b>Extensions → Baski Hesap</b>.',
      'For OrcaSlicer, Bambu Studio, or PrusaSlicer, add <b>en_ucuz_slicer.py</b> under <i>Post-processing scripts</i>.',
    ],
  },
  fr: {
    title: 'Extension UltiMaker Cura &amp; Slicer — Baski Hesap',
    desc: 'Plugin gratuit pour UltiMaker Cura, OrcaSlicer, Bambu Studio et PrusaSlicer. Affiche la consommation de filament juste après le tranchage.',
    rozet: 'Cura · OrcaSlicer · Bambu Studio · PrusaSlicer',
    h1: 'Affichez le poids et le prix du filament <b>dès le tranchage</b>',
    alt: 'Installez BaskiHesap.curapackage dans UltiMaker Cura ou déposez un fichier .gcode ci-dessous pour analyser votre impression.',
    dropBaslik: 'Déposez un fichier .gcode ici (ou cliquez) pour l’analyser localement',
    dropAlt: 'Lit les métadonnées ; filament used [g] directement dans votre navigateur.',
    indirBaslik: 'Téléchargement &amp; Installation',
    curaBtn: 'Télécharger l’extension Cura (BaskiHesap.curapackage)',
    pyBtn: 'Script Post-Traitement Python (en_ucuz_slicer.py)',
    maliyetBtn: 'Ouvrir le Calculateur de Coût STL →',
    magazaBtn: 'Boutique Officielle Creality FR ↗',
    adimlar: [
      'Téléchargez <b>BaskiHesap.curapackage</b> et glissez le fichier dans UltiMaker Cura.',
      'Redémarrez Cura, tranchez un modèle 3D et ouvrez <b>Extensions → Baski Hesap</b>.',
      'Pour OrcaSlicer, Bambu Studio ou PrusaSlicer, ajoutez <b>en_ucuz_slicer.py</b> dans <i>Post-processing scripts</i>.',
    ],
  },
  ja: {
    title: 'UltiMaker Cura &amp; スライサー連携プラグイン — Baski Hesap',
    desc: 'UltiMaker Cura、OrcaSlicer、Bambu Studio、PrusaSlicer対応の無料プラグイン。スライス直後にフィラメント消費量と原価・ショップリンクを確認できます。',
    rozet: 'Cura · OrcaSlicer · Bambu Studio · PrusaSlicer',
    h1: 'スライス完了と同時に<b>フィラメント消費量とコスト</b>を表示',
    alt: 'BaskiHesap.curapackage を UltiMaker Cura に導入するか、下のボックスに .gcode ファイルをドロップして即座に解析できます。',
    dropBaslik: '.gcode ファイルをドロップ（またはクリック）してブラウザ内で解析',
    dropAlt: '使用フィラメント量・素材・造形時間メタデータをローカルで読み取ります。',
    indirBaslik: 'ダウンロード・導入手順',
    curaBtn: 'Cura プラグインを入手 (BaskiHesap.curapackage)',
    pyBtn: 'Python ポスト処理スクリプト (en_ucuz_slicer.py)',
    maliyetBtn: 'STL 原価シミュレーターを開く →',
    magazaBtn: 'Creality 公式ストア（日本）を見る ↗',
    adimlar: [
      '<b>BaskiHesap.curapackage</b> をダウンロードし、UltiMaker Cura のウィンドウへドラッグ＆ドロップします。',
      'Cura を再起動してモデルをスライス後、メニューの <b>Extensions → Baski Hesap</b> を開きます。',
      'OrcaSlicer / Bambu Studio / PrusaSlicer では <i>Post-processing scripts</i> に <b>en_ucuz_slicer.py</b> を指定します。',
    ],
  },
  ru: {
    title: 'Плагин для UltiMaker Cura и слайсеров — Baski Hesap',
    desc: 'Бесплатный плагин для UltiMaker Cura, OrcaSlicer, Bambu Studio и PrusaSlicer. Показывает вес пластика и стоимость печати сразу после нарезки.',
    rozet: 'Cura · OrcaSlicer · Bambu Studio · PrusaSlicer',
    h1: 'Узнавайте вес и стоимость филамента <b>сразу после нарезки</b>',
    alt: 'Установите BaskiHesap.curapackage в UltiMaker Cura или перетащите файл .gcode ниже для мгновенного локального анализа.',
    dropBaslik: 'Перетащите .gcode сюда (или нажмите) для локального разбора',
    dropAlt: 'Читает ; filament used [g] и материал прямо в вашем браузере.',
    indirBaslik: 'Скачивание и установка',
    curaBtn: 'Скачать плагин Cura (BaskiHesap.curapackage)',
    pyBtn: 'Скачать скрипт Python (en_ucuz_slicer.py)',
    maliyetBtn: 'Открыть калькулятор STL →',
    magazaBtn: 'Официальный магазин Creality ↗',
    adimlar: [
      'Скачайте <b>BaskiHesap.curapackage</b> и перетащите файл в окно UltiMaker Cura.',
      'Перезапустите Cura, нарежьте модель и откройте <b>Extensions → Baski Hesap</b>.',
      'Для OrcaSlicer, Bambu Studio или PrusaSlicer укажите <b>en_ucuz_slicer.py</b> в <i>Post-processing scripts</i>.',
    ],
  },
  it: {
    title: 'Plugin per UltiMaker Cura e Slicer — Baski Hesap',
    desc: 'Plugin gratuito per UltiMaker Cura, OrcaSlicer, Bambu Studio e PrusaSlicer. Leggi peso del filamento e costo stimato subito dopo lo slicing.',
    rozet: 'Cura · OrcaSlicer · Bambu Studio · PrusaSlicer',
    h1: 'Scopri peso e miglior prezzo del filamento <b>subito dopo lo slicing</b>',
    alt: 'Installa BaskiHesap.curapackage in UltiMaker Cura oppure trascina un file .gcode qui sotto per analizzarlo localmente.',
    dropBaslik: 'Trascina un file .gcode qui (o clicca) per l’analisi locale',
    dropAlt: 'Legge ; filament used [g] e materiale direttamente nel browser.',
    indirBaslik: 'Download e Installazione',
    curaBtn: 'Scarica plugin Cura (BaskiHesap.curapackage)',
    pyBtn: 'Scarica script Python (en_ucuz_slicer.py)',
    maliyetBtn: 'Apri Calcolatore STL →',
    magazaBtn: 'Negozio Ufficiale Creality EU ↗',
    adimlar: [
      'Scarica <b>BaskiHesap.curapackage</b> e trascinalo nella finestra di UltiMaker Cura.',
      'Riavvia Cura, fai lo slicing di un modello e apri <b>Extensions → Baski Hesap</b>.',
      'Per OrcaSlicer, Bambu Studio o PrusaSlicer aggiungi <b>en_ucuz_slicer.py</b> in <i>Post-processing scripts</i>.',
    ],
  },
  cn: {
    title: 'UltiMaker Cura 与切片软件计价插件 — Baski Hesap',
    desc: '免费支持 UltiMaker Cura、OrcaSlicer、Bambu Studio 与 PrusaSlicer：切片完成后即时获取耗材克重、单件成本与现货最低价。',
    rozet: 'Cura · OrcaSlicer · Bambu Studio · PrusaSlicer',
    h1: '切片完成瞬间，立即查看<b>单件耗材成本与最低价</b>',
    alt: '在 UltiMaker Cura 安装 BaskiHesap.curapackage，或将任意 .gcode 文件拖入下方进行本地浏览器解析。',
    dropBaslik: '将 .gcode 文件拖入此处（或点击选择）进行本地解析',
    dropAlt: '直接读取 ; filament used [g] 与材质信息，无需上传。',
    indirBaslik: '下载与安装说明',
    curaBtn: '下载 Cura 插件 (BaskiHesap.curapackage)',
    pyBtn: '下载 Python 脚本 (en_ucuz_slicer.py)',
    maliyetBtn: '打开 STL 成本计算器 →',
    magazaBtn: 'Creality 官方商城 ↗',
    adimlar: [
      '下载 <b>BaskiHesap.curapackage</b> 并直接拖入 UltiMaker Cura 窗口完成安装。',
      '重启 Cura，切片任意模型后在顶部菜单打开 <b>Extensions → Baski Hesap</b>。',
      '使用 OrcaSlicer、Bambu Studio 或 PrusaSlicer 时，将 <b>en_ucuz_slicer.py</b> 添加到 <i>后处理脚本（Post-processing scripts）</i> 即可。',
    ],
  },
});

export const ANA_YOL_HARITASI = Object.freeze({
  tr: '/',
  ...GLOBAL_ANA_YOLLARI,
});

export const MALIYET_YOL_HARITASI = Object.freeze({
  tr: '/maliyet.html',
  ...GLOBAL_MALIYET_YOLLARI,
});

export const SLICER_YOL_HARITASI = Object.freeze({
  tr: '/slicer.html',
  ...GLOBAL_SLICER_YOLLARI,
});

export const AYARLAR_YOL_HARITASI = Object.freeze({
  tr: '/ayarlar.html',
  ...GLOBAL_AYARLAR_YOLLARI,
});

export const SEPET_YOL_HARITASI = GLOBAL_SEPET_YOLLARI;

const GLOBAL_ARIA_NITELIK = Object.freeze({
  en: [
    ['aria-label="Arama önerileri"', 'aria-label="Search suggestions"'],
    ['aria-label="Ürün önerileri"', 'aria-label="Product suggestions"'],
    ['aria-label="Borsayı yenile"', 'aria-label="Refresh deals"'],
    ['aria-label="Sonucu kapat"', 'aria-label="Close result"'],
    ['aria-label="Modeli kaldır"', 'aria-label="Remove model"'],
    ['aria-label="Teklif fişini kapat"', 'aria-label="Close quote receipt"'],
    ['aria-label="G-Code dosyasını sürükleyip bırakın veya seçin"', 'aria-label="Drag & drop or select a G-Code file"'],
    ['aria-label="STL veya 3MF dosyasını sürükleyip bırakın ya da seçin"', 'aria-label="Drag & drop or select an STL or 3MF file"'],
    ['aria-label="Modelin izometrik tel çerçeve silüeti"', 'aria-label="Isometric wireframe silhouette of the model"'],
    ['aria-label="Doluluk oranı ince ayar (%)"', 'aria-label="Fine-tune infill (%)"'],
    ['aria-label="Model gramajı kaydırıcı"', 'aria-label="Model weight slider"'],
    ['aria-label="Model gramajı (gram)"', 'aria-label="Model weight (grams)"'],
    ['aria-label="Baskı süresi kaydırıcı"', 'aria-label="Print time slider"'],
    ['aria-label="Baskı süresi (saat)"', 'aria-label="Print time (hours)"'],
    ['aria-label="3D yazıcı modeli"', 'aria-label="3D printer model"'],
    ['aria-label="Hızlı yazıcı seçimi"', 'aria-label="Quick printer selection"'],
    ['aria-label="Filament fiyat kaynağı"', 'aria-label="Filament price source"'],
    ['aria-label="Kâr marjı kaydırıcı"', 'aria-label="Profit margin slider"'],
    ['aria-label="Hızlı kâr çarpanı"', 'aria-label="Quick profit multiplier"'],
    ['aria-label="Karanlık / aydınlık temayı değiştir"', 'aria-label="Toggle dark / light theme"'],
    ['aria-label="Özet Finansal Göstergeler"', 'aria-label="Summary Financial KPIs"'],
    ['aria-label="Hızlı malzeme seçimi"', 'aria-label="Quick material selection"'],
    ['aria-label="Atık ve baskı hatası koruma payı (%)"', 'aria-label="Waste and failure protection (%)"'],
    ['aria-label="Hızlı atık ve hata payı"', 'aria-label="Quick waste and failure presets"'],
    ['aria-label="Maliyet Dağılım Grafiği"', 'aria-label="Cost Breakdown Chart"'],
    ['aria-label="Hızlı ürün filtresi ekle"', 'aria-label="Add quick product filters"'],
    ['aria-label="Aramayı temizle"', 'aria-label="Clear search"'],
    ['title="Aramaya odaklanmak için / tuşuna bas"', 'title="Press / to focus search"'],
    ['aria-label="Sonuçlar içinde filtrele"', 'aria-label="Filter within results"'],
    ['placeholder="Sonuçlarda ara (mağaza, renk, seri)…"', 'placeholder="Filter results (store, color, series)…"'],
    ['aria-label="Hazır baskı senaryoları"', 'aria-label="Preset print scenarios"'],
    ['aria-label="Hızlı renk seçimi"', 'aria-label="Quick color selection"'],
    ['placeholder="ör. PETG Siyah"', 'placeholder="e.g. PETG Black"'],
    ['placeholder="Örn. sessiz başlangıç 3D yazıcısı, bütçem 15.000 TL"', 'placeholder="e.g. quiet beginner 3D printer under $400"'],
    ['>%150 · 2.5x<', '>150% · 2.5x<'],
  ],
  fr: [
    ['aria-label="Arama önerileri"', 'aria-label="Suggestions de recherche"'],
    ['aria-label="Ürün önerileri"', 'aria-label="Suggestions de produits"'],
    ['aria-label="Borsayı yenile"', 'aria-label="Actualiser les offres"'],
    ['aria-label="Sonucu kapat"', 'aria-label="Fermer le résultat"'],
    ['aria-label="Modeli kaldır"', 'aria-label="Retirer le modèle"'],
    ['aria-label="Teklif fişini kapat"', 'aria-label="Fermer le devis"'],
    ['aria-label="G-Code dosyasını sürükleyip bırakın veya seçin"', 'aria-label="Glissez ou sélectionnez un fichier G-Code"'],
    ['aria-label="STL veya 3MF dosyasını sürükleyip bırakın ya da seçin"', 'aria-label="Glissez ou sélectionnez un fichier STL ou 3MF"'],
    ['aria-label="Modelin izometrik tel çerçeve silüeti"', 'aria-label="Aperçu filaire isométrique du modèle"'],
    ['aria-label="Doluluk oranı ince ayar (%)"', 'aria-label="Réglage fin du remplissage (%)"'],
    ['aria-label="Model gramajı kaydırıcı"', 'aria-label="Curseur poids du modèle"'],
    ['aria-label="Model gramajı (gram)"', 'aria-label="Poids du modèle (grammes)"'],
    ['aria-label="Baskı süresi kaydırıcı"', 'aria-label="Curseur durée d’impression"'],
    ['aria-label="Baskı süresi (saat)"', 'aria-label="Durée d’impression (heures)"'],
    ['aria-label="3D yazıcı modeli"', 'aria-label="Modèle d’imprimante 3D"'],
    ['aria-label="Hızlı yazıcı seçimi"', 'aria-label="Sélection rapide d’imprimante"'],
    ['aria-label="Filament fiyat kaynağı"', 'aria-label="Source du prix filament"'],
    ['aria-label="Kâr marjı kaydırıcı"', 'aria-label="Curseur marge bénéficiaire"'],
    ['aria-label="Hızlı kâr çarpanı"', 'aria-label="Multiplicateur de marge rapide"'],
    ['aria-label="Karanlık / aydınlık temayı değiştir"', 'aria-label="Changer de thème clair / sombre"'],
    ['aria-label="Özet Finansal Göstergeler"', 'aria-label="Indicateurs financiers résumés"'],
    ['aria-label="Hızlı malzeme seçimi"', 'aria-label="Sélection rapide de matériau"'],
    ['aria-label="Atık ve baskı hatası koruma payı (%)"', 'aria-label="Marge pertes et échecs (%)"'],
    ['aria-label="Hızlı atık ve hata payı"', 'aria-label="Préréglages pertes et échecs"'],
    ['aria-label="Maliyet Dağılım Grafiği"', 'aria-label="Graphique de répartition des coûts"'],
    ['aria-label="Hızlı ürün filtresi ekle"', 'aria-label="Ajouter des filtres produits rapides"'],
    ['aria-label="Aramayı temizle"', 'aria-label="Effacer la recherche"'],
    ['title="Aramaya odaklanmak için / tuşuna bas"', 'title="Appuyez sur / pour rechercher"'],
    ['aria-label="Sonuçlar içinde filtrele"', 'aria-label="Filtrer dans les résultats"'],
    ['placeholder="Sonuçlarda ara (mağaza, renk, seri)…"', 'placeholder="Filtrer les résultats (boutique, couleur, série)…"'],
    ['aria-label="Hazır baskı senaryoları"', 'aria-label="Scénarios d’impression prédéfinis"'],
    ['aria-label="Hızlı renk seçimi"', 'aria-label="Sélection rapide de couleur"'],
    ['placeholder="ör. PETG Siyah"', 'placeholder="ex. PETG Noir"'],
    ['placeholder="Örn. sessiz başlangıç 3D yazıcısı, bütçem 15.000 TL"', 'placeholder="ex. imprimante 3D silencieuse pour débuter, budget 400 €"'],
    ['>%150 · 2.5x<', '>150 % · 2,5x<'],
  ],
  ja: [
    ['aria-label="Arama önerileri"', 'aria-label="検索候補"'],
    ['aria-label="Ürün önerileri"', 'aria-label="商品候補"'],
    ['aria-label="Borsayı yenile"', 'aria-label="相場を更新"'],
    ['aria-label="Sonucu kapat"', 'aria-label="結果を閉じる"'],
    ['aria-label="Modeli kaldır"', 'aria-label="モデルを削除"'],
    ['aria-label="Teklif fişini kapat"', 'aria-label="見積書を閉じる"'],
    ['aria-label="G-Code dosyasını sürükleyip bırakın veya seçin"', 'aria-label="G-Codeファイルをドロップまたは選択"'],
    ['aria-label="STL veya 3MF dosyasını sürükleyip bırakın ya da seçin"', 'aria-label="STLまたは3MFファイルをドロップまたは選択"'],
    ['aria-label="Modelin izometrik tel çerçeve silüeti"', 'aria-label="モデルの等角ワイヤーフレーム"'],
    ['aria-label="Doluluk oranı ince ayar (%)"', 'aria-label="インフィル微調整 (%)"'],
    ['aria-label="Model gramajı kaydırıcı"', 'aria-label="モデル重量スライダー"'],
    ['aria-label="Model gramajı (gram)"', 'aria-label="モデル重量 (g)"'],
    ['aria-label="Baskı süresi kaydırıcı"', 'aria-label="印刷時間スライダー"'],
    ['aria-label="Baskı süresi (saat)"', 'aria-label="印刷時間 (時間)"'],
    ['aria-label="3D yazıcı modeli"', 'aria-label="3Dプリンター機種"'],
    ['aria-label="Hızlı yazıcı seçimi"', 'aria-label="クイック機種選択"'],
    ['aria-label="Filament fiyat kaynağı"', 'aria-label="フィラメント価格ソース"'],
    ['aria-label="Kâr marjı kaydırıcı"', 'aria-label="利益率スライダー"'],
    ['aria-label="Hızlı kâr çarpanı"', 'aria-label="利益倍率プリセット"'],
    ['aria-label="Karanlık / aydınlık temayı değiştir"', 'aria-label="ライト／ダークテーマ切替"'],
    ['aria-label="Özet Finansal Göstergeler"', 'aria-label="収益・原価サマリー"'],
    ['aria-label="Hızlı malzeme seçimi"', 'aria-label="クイック素材選択"'],
    ['aria-label="Atık ve baskı hatası koruma payı (%)"', 'aria-label="ロス・造形失敗バッファ (%)"'],
    ['aria-label="Hızlı atık ve hata payı"', 'aria-label="クイックロス率設定"'],
    ['aria-label="Maliyet Dağılım Grafiği"', 'aria-label="原価内訳グラフ"'],
    ['aria-label="Hızlı ürün filtresi ekle"', 'aria-label="クイック絞り込みフィルター"'],
    ['aria-label="Aramayı temizle"', 'aria-label="検索をクリア"'],
    ['title="Aramaya odaklanmak için / tuşuna bas"', 'title="/ キーで検索欄にフォーカス"'],
    ['aria-label="Sonuçlar içinde filtrele"', 'aria-label="結果内を絞り込む"'],
    ['placeholder="Sonuçlarda ara (mağaza, renk, seri)…"', 'placeholder="結果内を検索（ストア・色・シリーズ）…"'],
    ['aria-label="Hazır baskı senaryoları"', 'aria-label="プリセット印刷シナリオ"'],
    ['aria-label="Hızlı renk seçimi"', 'aria-label="クイックカラー選択"'],
    ['placeholder="ör. PETG Siyah"', 'placeholder="例: PETG ブラック"'],
    ['placeholder="Örn. sessiz başlangıç 3D yazıcısı, bütçem 15.000 TL"', 'placeholder="例: 予算5万円以内、静音な初心者向け3Dプリンター"'],
    ['>%150 · 2.5x<', '>150% · 2.5x<'],
  ],
  ru: [
    ['aria-label="Arama önerileri"', 'aria-label="Подсказки поиска"'],
    ['aria-label="Ürün önerileri"', 'aria-label="Подсказки товаров"'],
    ['aria-label="Borsayı yenile"', 'aria-label="Обновить биржу"'],
    ['aria-label="Sonucu kapat"', 'aria-label="Закрыть результат"'],
    ['aria-label="Modeli kaldır"', 'aria-label="Удалить модель"'],
    ['aria-label="Teklif fişini kapat"', 'aria-label="Закрыть смету"'],
    ['aria-label="G-Code dosyasını sürükleyip bırakın veya seçin"', 'aria-label="Перетащите или выберите файл G-Code"'],
    ['aria-label="STL veya 3MF dosyasını sürükleyip bırakın ya da seçin"', 'aria-label="Перетащите или выберите файл STL/3MF"'],
    ['aria-label="Modelin izometrik tel çerçeve silüeti"', 'aria-label="Изометрический каркас модели"'],
    ['aria-label="Doluluk oranı ince ayar (%)"', 'aria-label="Точная настройка заполнения (%)"'],
    ['aria-label="Model gramajı kaydırıcı"', 'aria-label="Ползунок веса модели"'],
    ['aria-label="Model gramajı (gram)"', 'aria-label="Вес модели (г)"'],
    ['aria-label="Baskı süresi kaydırıcı"', 'aria-label="Ползунок времени печати"'],
    ['aria-label="Baskı süresi (saat)"', 'aria-label="Время печати (ч)"'],
    ['aria-label="3D yazıcı modeli"', 'aria-label="Модель 3D-принтера"'],
    ['aria-label="Hızlı yazıcı seçimi"', 'aria-label="Быстрый выбор принтера"'],
    ['aria-label="Filament fiyat kaynağı"', 'aria-label="Источник цены филамента"'],
    ['aria-label="Kâr marjı kaydırıcı"', 'aria-label="Ползунок маржи"'],
    ['aria-label="Hızlı kâr çarpanı"', 'aria-label="Быстрый множитель прибыли"'],
    ['aria-label="Karanlık / aydınlık temayı değiştir"', 'aria-label="Переключить светлую / тёмную тему"'],
    ['aria-label="Özet Finansal Göstergeler"', 'aria-label="Сводка затрат и прибыли"'],
    ['aria-label="Hızlı malzeme seçimi"', 'aria-label="Быстрый выбор материала"'],
    ['aria-label="Atık ve baskı hatası koruma payı (%)"', 'aria-label="Запас на брак и поддержки (%)"'],
    ['aria-label="Hızlı atık ve hata payı"', 'aria-label="Быстрый выбор запаса на брак"'],
    ['aria-label="Maliyet Dağılım Grafiği"', 'aria-label="Диаграмма структуры затрат"'],
    ['aria-label="Hızlı ürün filtresi ekle"', 'aria-label="Добавить быстрый фильтр"'],
    ['aria-label="Aramayı temizle"', 'aria-label="Очистить поиск"'],
    ['title="Aramaya odaklanmak için / tuşuna bas"', 'title="Нажмите / для перехода к поиску"'],
    ['aria-label="Sonuçlar içinde filtrele"', 'aria-label="Фильтр в результатах"'],
    ['placeholder="Sonuçlarda ara (mağaza, renk, seri)…"', 'placeholder="Поиск в результатах (магазин, цвет, серия)…"'],
    ['aria-label="Hazır baskı senaryoları"', 'aria-label="Готовые сценарии печати"'],
    ['aria-label="Hızlı renk seçimi"', 'aria-label="Быстрый выбор цвета"'],
    ['placeholder="ör. PETG Siyah"', 'placeholder="напр. PETG Чёрный"'],
    ['placeholder="Örn. sessiz başlangıç 3D yazıcısı, bütçem 15.000 TL"', 'placeholder="Напр. тихий 3D-принтер для новичка до 40 000 ₽"'],
    ['>%150 · 2.5x<', '>150% · 2.5x<'],
  ],
  it: [
    ['aria-label="Arama önerileri"', 'aria-label="Suggerimenti di ricerca"'],
    ['aria-label="Ürün önerileri"', 'aria-label="Suggerimenti prodotti"'],
    ['aria-label="Borsayı yenile"', 'aria-label="Aggiorna offerte"'],
    ['aria-label="Sonucu kapat"', 'aria-label="Chiudi risultato"'],
    ['aria-label="Modeli kaldır"', 'aria-label="Rimuovi modello"'],
    ['aria-label="Teklif fişini kapat"', 'aria-label="Chiudi preventivo"'],
    ['aria-label="G-Code dosyasını sürükleyip bırakın veya seçin"', 'aria-label="Trascina o seleziona un file G-Code"'],
    ['aria-label="STL veya 3MF dosyasını sürükleyip bırakın ya da seçin"', 'aria-label="Trascina o seleziona un file STL/3MF"'],
    ['aria-label="Modelin izometrik tel çerçeve silüeti"', 'aria-label="Anteprima wireframe isometrica del modello"'],
    ['aria-label="Doluluk oranı ince ayar (%)"', 'aria-label="Regolazione fine riempimento (%)"'],
    ['aria-label="Model gramajı kaydırıcı"', 'aria-label="Cursore peso modello"'],
    ['aria-label="Model gramajı (gram)"', 'aria-label="Peso modello (g)"'],
    ['aria-label="Baskı süresi kaydırıcı"', 'aria-label="Cursore durata stampa"'],
    ['aria-label="Baskı süresi (saat)"', 'aria-label="Durata stampa (ore)"'],
    ['aria-label="3D yazıcı modeli"', 'aria-label="Modello stampante 3D"'],
    ['aria-label="Hızlı yazıcı seçimi"', 'aria-label="Scelta rapida stampante"'],
    ['aria-label="Filament fiyat kaynağı"', 'aria-label="Fonte prezzo filamento"'],
    ['aria-label="Kâr marjı kaydırıcı"', 'aria-label="Cursore margine"'],
    ['aria-label="Hızlı kâr çarpanı"', 'aria-label="Moltiplicatore rapido margine"'],
    ['aria-label="Karanlık / aydınlık temayı değiştir"', 'aria-label="Cambia tema chiaro / scuro"'],
    ['aria-label="Özet Finansal Göstergeler"', 'aria-label="Riepilogo costi e margini"'],
    ['aria-label="Hızlı malzeme seçimi"', 'aria-label="Scelta rapida materiale"'],
    ['aria-label="Atık ve baskı hatası koruma payı (%)"', 'aria-label="Margine scarto ed errori (%)"'],
    ['aria-label="Hızlı atık ve hata payı"', 'aria-label="Scelta rapida margine scarto"'],
    ['aria-label="Maliyet Dağılım Grafiği"', 'aria-label="Grafico ripartizione costi"'],
    ['aria-label="Hızlı ürün filtresi ekle"', 'aria-label="Aggiungi filtro rapido"'],
    ['aria-label="Aramayı temizle"', 'aria-label="Pulisci ricerca"'],
    ['title="Aramaya odaklanmak için / tuşuna bas"', 'title="Premi / per cercare"'],
    ['aria-label="Sonuçlar içinde filtrele"', 'aria-label="Filtra nei risultati"'],
    ['placeholder="Sonuçlarda ara (mağaza, renk, seri)…"', 'placeholder="Filtra nei risultati (negozio, colore, serie)…"'],
    ['aria-label="Hazır baskı senaryoları"', 'aria-label="Scenari di stampa pronti"'],
    ['aria-label="Hızlı renk seçimi"', 'aria-label="Scelta rapida colore"'],
    ['placeholder="ör. PETG Siyah"', 'placeholder="es. PETG Nero"'],
    ['placeholder="Örn. sessiz başlangıç 3D yazıcısı, bütçem 15.000 TL"', 'placeholder="Es. stampante 3D silenziosa per principianti sotto 350€"'],
    ['>%150 · 2.5x<', '>150% · 2.5x<'],
  ],
  cn: [
    ['aria-label="Arama önerileri"', 'aria-label="搜索建议"'],
    ['aria-label="Ürün önerileri"', 'aria-label="商品推荐"'],
    ['aria-label="Borsayı yenile"', 'aria-label="刷新实时行情"'],
    ['aria-label="Sonucu kapat"', 'aria-label="关闭结果"'],
    ['aria-label="Modeli kaldır"', 'aria-label="移除模型"'],
    ['aria-label="Teklif fişini kapat"', 'aria-label="关闭报价单"'],
    ['aria-label="G-Code dosyasını sürükleyip bırakın veya seçin"', 'aria-label="拖放或选择 G-Code 文件"'],
    ['aria-label="STL veya 3MF dosyasını sürükleyip bırakın ya da seçin"', 'aria-label="拖放或选择 STL / 3MF 文件"'],
    ['aria-label="Modelin izometrik tel çerçeve silüeti"', 'aria-label="模型等轴测线框预览"'],
    ['aria-label="Doluluk oranı ince ayar (%)"', 'aria-label="微调填充率 (%)"'],
    ['aria-label="Model gramajı kaydırıcı"', 'aria-label="模型克重滑块"'],
    ['aria-label="Model gramajı (gram)"', 'aria-label="模型克重 (g)"'],
    ['aria-label="Baskı süresi kaydırıcı"', 'aria-label="打印时长滑块"'],
    ['aria-label="Baskı süresi (saat)"', 'aria-label="打印时长 (小时)"'],
    ['aria-label="3D yazıcı modeli"', 'aria-label="3D 打印机型号"'],
    ['aria-label="Hızlı yazıcı seçimi"', 'aria-label="快速选择机型"'],
    ['aria-label="Filament fiyat kaynağı"', 'aria-label="耗材价格来源"'],
    ['aria-label="Kâr marjı kaydırıcı"', 'aria-label="利润率滑块"'],
    ['aria-label="Hızlı kâr çarpanı"', 'aria-label="快捷利润倍率"'],
    ['aria-label="Karanlık / aydınlık temayı değiştir"', 'aria-label="切换浅色 / 深色主题"'],
    ['aria-label="Özet Finansal Göstergeler"', 'aria-label="成本与利润汇总"'],
    ['aria-label="Hızlı malzeme seçimi"', 'aria-label="快速选择材料"'],
    ['aria-label="Atık ve baskı hatası koruma payı (%)"', 'aria-label="废品与支撑损耗 (%)"'],
    ['aria-label="Hızlı atık ve hata payı"', 'aria-label="快捷损耗比例"'],
    ['aria-label="Maliyet Dağılım Grafiği"', 'aria-label="成本构成图表"'],
    ['aria-label="Hızlı ürün filtresi ekle"', 'aria-label="添加快捷筛选"'],
    ['aria-label="Aramayı temizle"', 'aria-label="清空搜索"'],
    ['title="Aramaya odaklanmak için / tuşuna bas"', 'title="按 / 快速聚焦搜索框"'],
    ['aria-label="Sonuçlar içinde filtrele"', 'aria-label="在结果中筛选"'],
    ['placeholder="Sonuçlarda ara (mağaza, renk, seri)…"', 'placeholder="在结果中筛选（店铺、颜色、系列）…"'],
    ['aria-label="Hazır baskı senaryoları"', 'aria-label="预设打印场景"'],
    ['aria-label="Hızlı renk seçimi"', 'aria-label="快速选色"'],
    ['placeholder="ör. PETG Siyah"', 'placeholder="例如：PETG 黑色"'],
    ['placeholder="Örn. sessiz başlangıç 3D yazıcısı, bütçem 15.000 TL"', 'placeholder="例如：适合新手的静音 3D 打印机，预算 2000 元以内"'],
    ['>%150 · 2.5x<', '>150% · 2.5x<'],
  ],
});

function nitelikAriaYerellestir(html, kod) {
  let out = String(html || '');
  for (const [tr, hedef] of GLOBAL_ARIA_NITELIK[kod] || []) {
    out = out.split(tr).join(hedef);
  }
  return out;
}

/**
 * Bölgesel ortam nesnesini (`window.BASKI_HESAP_ORTAM`) ve yardımcı betikleri
 * (`defer` / `type="module"` / `?v=...` özniteliklerinden bağımsız olarak) hedef
 * betikten hemen önce güvenli biçimde enjekte eder.
 */
function ortamBetigiEnjekteEt(html, hedefDosya, ortam, ekBetikler = []) {
  const kaynak = String(html || '');
  const ortamSatiri = `<script>window.BASKI_HESAP_ORTAM = ${JSON.stringify(ortam)};</script>`;
  const eksikBetikler = ekBetikler
    .filter((src) => !new RegExp(`<script\\b[^>]*\\bsrc="${src.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:\\?[^"]*)?"`, 'i').test(kaynak))
    .map((src) => `  <script defer src="${src}"></script>`);
  const re = new RegExp(`<script\\b[^>]*\\bsrc="\\/${hedefDosya.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:\\?[^"]*)?"[^>]*>\\s*<\\/script>`, 'i');
  if (re.test(kaynak)) {
    return kaynak.replace(re, (eslesen) => [ortamSatiri, ...eksikBetikler, `  ${eslesen.trim()}`].join('\n'));
  }
  const yedek = [ortamSatiri, ...eksikBetikler].join('\n') + '\n</body>';
  return kaynak.includes('</body>') ? kaynak.replace('</body>', yedek) : `${kaynak}\n${ortamSatiri}`;
}

function ortakKlonSayfaHazirla(sablon, {
  kod, tabanUrl, yolHaritasi, aktifNav, title, desc, ogTitle, ogDesc, faqListe = null,
}) {
  const sz = sozlukGetir(kod);
  const nav = navYollariGetir(kod);
  const tamKok = String(tabanUrl || 'https://baskihesap.tech').replace(/\/+$/, '');
  const canonicalUrl = `${tamKok}${yolHaritasi[kod]}`;
  const ogGorselUrl = `${tamKok}/og-gorsel.png`;
  const temizBaslik = String(title || '').replace(/&amp;/g, '&').replace(/\s*[—|–-]\s*Bask[ıi]\s*Hesap\s*$/i, '').trim();
  let cikti = String(sablon)
    .replace(/<html lang="tr"( data-theme="light")?>/, `<html lang="${htmlKacis(hreflangKodu(kod))}" data-theme="light">`)
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${title}</title>`)
    .replace(/<meta name="description" content="[^"]*"\s*\/>/, `<meta name="description" content="${htmlKacis(desc)}" />`)
    .replace(/<meta property="og:locale" content="[^"]*"\s*\/>/, `<meta property="og:locale" content="${htmlKacis(sz.meta.ogLocale)}" />`)
    .replace(/<meta property="og:title" content="[^"]*"\s*\/>/, `<meta property="og:title" content="${ogTitle || title}" />`)
    .replace(/<meta property="og:description" content="[^"]*"\s*\/>/, `<meta property="og:description" content="${htmlKacis(ogDesc || desc)}" />`)
    .replace(/<meta property="og:image:alt" content="[^"]*"\s*\/>/, `<meta property="og:image:alt" content="${ogTitle || title}" />`)
    .replace(/<meta name="twitter:title" content="[^"]*"\s*\/>/, `<meta name="twitter:title" content="${ogTitle || title}" />`)
    .replace(/<meta name="twitter:description" content="[^"]*"\s*\/>/, `<meta name="twitter:description" content="${htmlKacis(ogDesc || desc)}" />`)
    .replace(/<meta name="twitter:image:alt" content="[^"]*"\s*\/>/, `<meta name="twitter:image:alt" content="${ogTitle || title}" />`);

  let faqIslendi = false;
  cikti = cikti.replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g, (tam, icerik) => {
    try {
      const veri = JSON.parse(icerik);
      if (veri?.['@type'] === 'SoftwareApplication') {
        veri.name = temizBaslik || veri.name;
        veri.url = canonicalUrl;
        veri.inLanguage = hreflangKodu(kod);
        if (desc) veri.description = String(desc);
        if (veri.offers && typeof veri.offers === 'object') {
          veri.offers.priceCurrency = sz.para.kod;
        }
        return `<script type="application/ld+json">${JSON.stringify(veri)}</script>`;
      }
      if (veri?.['@type'] === 'FAQPage' && Array.isArray(faqListe) && faqListe.length) {
        faqIslendi = true;
        return `<script type="application/ld+json">${JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: faqListe.map(q => ({
            '@type': 'Question',
            name: q.soru,
            acceptedAnswer: { '@type': 'Answer', text: q.cevap },
          })),
        })}</script>`;
      }
    } catch { /* geçerli JSON değilse dokunma */ }
    return tam;
  });

  if (!faqIslendi && Array.isArray(faqListe) && faqListe.length) {
    const faqScript = `<script type="application/ld+json">${JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqListe.map(q => ({
        '@type': 'Question',
        name: q.soru,
        acceptedAnswer: { '@type': 'Answer', text: q.cevap },
      })),
    })}</script>`;
    cikti = cikti.replace('</head>', `  ${faqScript}\n</head>`);
  }

  cikti = cikti.replace(/content="\/og-gorsel\.png"/g, `content="${htmlKacis(ogGorselUrl)}"`);
  const eksikMeta = [];
  if (!/<meta\s+name="description"/i.test(cikti) && desc) {
    eksikMeta.push(`<meta name="description" content="${htmlKacis(desc)}" />`);
  }
  if (!/<meta\s+property="og:image"\b/i.test(cikti)) {
    eksikMeta.push(`<meta property="og:type" content="website" />`);
    eksikMeta.push(`<meta property="og:site_name" content="${htmlKacis(sz.meta.siteAdi)}" />`);
    eksikMeta.push(`<meta property="og:locale" content="${htmlKacis(sz.meta.ogLocale)}" />`);
    eksikMeta.push(`<meta property="og:title" content="${ogTitle || title}" />`);
    eksikMeta.push(`<meta property="og:description" content="${htmlKacis(ogDesc || desc)}" />`);
    eksikMeta.push(`<meta property="og:image" content="${htmlKacis(ogGorselUrl)}" />`);
    eksikMeta.push(`<meta property="og:image:width" content="1200" />`);
    eksikMeta.push(`<meta property="og:image:height" content="630" />`);
    eksikMeta.push(`<meta property="og:image:alt" content="${ogTitle || title}" />`);
  }
  if (!/<meta\s+name="twitter:image"\b/i.test(cikti)) {
    eksikMeta.push(`<meta name="twitter:card" content="summary_large_image" />`);
    eksikMeta.push(`<meta name="twitter:title" content="${ogTitle || title}" />`);
    eksikMeta.push(`<meta name="twitter:description" content="${htmlKacis(ogDesc || desc)}" />`);
    eksikMeta.push(`<meta name="twitter:image" content="${htmlKacis(ogGorselUrl)}" />`);
  }
  const ekHead = [
    ...eksikMeta,
    canonicalUrl ? `<link rel="canonical" href="${htmlKacis(canonicalUrl)}" />` : '',
    canonicalUrl ? `<meta property="og:url" content="${htmlKacis(canonicalUrl)}" />` : '',
    hreflangEtiketleri(tamKok, yolHaritasi),
    ga4HeadSnip(),
  ].filter(Boolean).join('\n  ');
  cikti = cikti.replace('</head>', `  ${ekHead}\n</head>`);

  cikti = cikti.replace(
    /<header class="ustbar">[\s\S]*?<\/header>/,
    `<header class="ustbar">
    <div class="kap">
      <a class="logo" href="${htmlKacis(nav.ana)}" aria-label="${htmlKacis(sz.meta.siteAdi)}">
        <img class="logo-gorsel" src="/logo-nav.png" alt="${htmlKacis(sz.meta.siteAdi)}" width="36" height="30" decoding="async" />
      </a>
      <nav class="menu">
        <a href="${htmlKacis(nav.ana)}"${aktifNav === 'karsilastir' ? ' class="etkin"' : ''}>${htmlKacis(sz.nav.karsilastir)}</a>
        <a href="${htmlKacis(nav.borsa)}"${aktifNav === 'borsa' ? ' class="etkin"' : ''}>${htmlKacis(nav.borsaAd)}</a>
        <a href="${htmlKacis(nav.katalog)}"${aktifNav === 'katalog' ? ' class="etkin"' : ''}>${htmlKacis(sz.nav.katalog)}</a>
        <a href="${htmlKacis(nav.rehber)}"${aktifNav === 'rehber' ? ' class="etkin"' : ''}>${htmlKacis(sz.nav.rehberler)}</a>
        <a href="${htmlKacis(nav.kampanyalar)}"${aktifNav === 'kampanyalar' ? ' class="etkin"' : ''}>${htmlKacis(nav.kampanyaAd)}</a>
        <a href="${htmlKacis(nav.renk)}"${aktifNav === 'renk' ? ' class="etkin"' : ''}>${htmlKacis(nav.renkAd)}</a>
        <a href="${htmlKacis(nav.maliyet)}"${aktifNav === 'maliyet' ? ' class="etkin"' : ''}>${htmlKacis(sz.nav.maliyet)}</a>
        <a href="${htmlKacis(nav.sepet)}"${aktifNav === 'sepet' ? ' class="etkin"' : ''}>${htmlKacis(sz.nav.akilliSepet)}</a>
        <a href="${htmlKacis(nav.slicer)}"${aktifNav === 'eklenti' ? ' class="etkin"' : ''}>${htmlKacis(sz.nav.eklenti)}</a>
        <a href="${htmlKacis(nav.ayarlar)}"${aktifNav === 'ayarlar' ? ' class="etkin"' : ''}>${htmlKacis(sz.nav.alarmlar)}</a>
      </nav>
      ${dilSeciciHtml(kod, yolHaritasi)}
      ${temaDugmesiHtml(kod)}
    </div>
  </header>`,
  );

  cikti = cikti
    .replace(/<nav class="footer-hub"[\s\S]*?<\/nav>/, footerHubHtml(kod))
    .replace('<a class="footer-marka-alan" href="/" rel="home">baskihesap.tech</a>', `<a class="footer-marka-alan" href="${htmlKacis(nav.ana)}" rel="home">baskihesap.tech</a>`);

  return nitelikAriaYerellestir(cikti, kod);
}

const SEPET_KOPYA = Object.freeze({
  en: {
    title: 'Smart Basket &amp; Shipping Optimizer — Baski Hesap',
    desc: 'Compare single-store convenience, hybrid 2-3 store split, and absolute cheapest multi-store checkout across US 3D print retailers.',
    rozet: 'Shipping thresholds · 3 scenarios · 1-click packs',
    h1: 'Split smart, <b>zero out shipping</b>, see real checkout totals',
    alt: 'Each US retailer has a different free-shipping threshold. Compare single-store checkout vs smart split vs cheapest per item side by side.',
    paketBaslik: 'Ready Filament Packs',
    paketIpucu: '1-click fill · live regional catalog prices',
    paketYukle: 'Reading live filament catalog…',
    sepetim: 'My Basket',
    temizle: 'Clear basket',
    aramaPh: 'Type product name (e.g. eSun PLA+ black) or paste a product URL…',
    ekleBtn: 'Add',
    bosAna: 'Your basket is empty. Pick a ready pack above or search products.',
    bosAlt: 'Compare between 2 and 10 items.',
    tahminiEtiket: 'Estimated item subtotal',
    altNot: 'Shipping varies by chosen scenario',
    hesaplaBtn: 'Compare 3 Scenarios',
    fazBekle: 'Preparing…',
    durdur: 'Stop',
    senaryoBaslik: '3 Scenarios, 3 Real Totals',
    paylasBtn: 'Share Basket',
    dipnot: 'Prices come from live store scans; store availability and shipping rules apply at checkout. Affiliate links may earn commission at zero extra cost.',
    kargoBaslik: 'Free Shipping Saver',
    kargoIpucu: 'Add a small item instead of paying shipping',
    footerNot: 'Multi-item shipping thresholds and stock counts are checked live across regional stores.',
  },
  fr: {
    title: 'Panier Intelligent &amp; Optimisation Port — Baski Hesap',
    desc: 'Comparez achat mono-boutique, panier hybride (2–3 boutiques) et prix le plus bas frais de port compris sur les boutiques FR/EU.',
    rozet: 'Seuils de port · 3 scénarios · packs 1-clic',
    h1: 'Répartissez le panier, <b>annulez le port</b>, payez le vrai total',
    alt: 'Chaque boutique fixe ses frais et seuils de livraison gratuite. Comparez l’achat groupé, le panier optimisé et le moins cher par article.',
    paketBaslik: 'Packs Filaments Prêts',
    paketIpucu: 'Ajout en 1 clic · prix catalogue en direct',
    paketYukle: 'Chargement du catalogue filaments…',
    sepetim: 'Mon Panier',
    temizle: 'Vider le panier',
    aramaPh: 'Nom du produit (ex. eSun PLA+ noir) ou collez un lien produit…',
    ekleBtn: 'Ajouter',
    bosAna: 'Votre panier est vide. Choisissez un pack ci-dessus ou cherchez un article.',
    bosAlt: 'Comparez de 2 à 10 articles.',
    tahminiEtiket: 'Sous-total articles estimé',
    altNot: 'Les frais de port dépendent du scénario choisi',
    hesaplaBtn: 'Comparer les 3 Scénarios',
    fazBekle: 'Préparation…',
    durdur: 'Arrêter',
    senaryoBaslik: '3 Scénarios, 3 Totaux Réels',
    paylasBtn: 'Partager le Panier',
    dipnot: 'Prix issus d’un scan en direct ; les conditions réelles de livraison s’appliquent au panier marchand. Les liens affiliés ne changent pas votre prix.',
    kargoBaslik: 'Optimisation Seuil de Port Gratuit',
    kargoIpucu: 'Ajoutez un article plutôt que de payer la livraison',
    footerNot: 'Les seuils de livraison gratuite et stocks sont vérifiés en direct selon les boutiques européennes.',
  },
  ja: {
    title: 'スマートカート＆送料最適化シミュレーター — Baski Hesap',
    desc: '1店舗まとめ買い・2〜3店舗ハイブリッド・最安分散の3シナリオで送料込の実質支払額を比較。',
    rozet: '送料無料ライン計算 · 3シナリオ · ワンクリックセット',
    h1: 'カートを最適化して<b>送料をゼロ</b>に、実質総額を比較',
    alt: 'ショップごとに送料無料ラインや送料が異なります。1店舗まとめ買い・最適分割・単品最安の3通りを横並びで比較できます。',
    paketBaslik: 'おすすめフィラメントセット',
    paketIpucu: 'ワンクリック追加 · リアルタイム価格連動',
    paketYukle: 'ライブカタログを読み込み中…',
    sepetim: 'カート内容',
    temizle: 'カートを空にする',
    aramaPh: '商品名を入力（例: eSun PLA+ ブラック）または商品URLを貼付…',
    ekleBtn: '追加',
    bosAna: 'カートは空です。上のセットを選ぶか商品を検索してください。',
    bosAlt: '2〜10点の商品で比較できます。',
    tahminiEtiket: '商品小計（目安）',
    altNot: '送料は選択した購入シナリオにより変動します',
    hesaplaBtn: '3つのシナリオを比較',
    fazBekle: '準備中…',
    durdur: '停止',
    senaryoBaslik: '3つの購入シナリオ比較',
    paylasBtn: 'カートを共有',
    dipnot: '価格はリアルタイム取得結果です。最終金額・送料条件は各ストアのレジにてご確認ください。',
    kargoBaslik: '送料無料ライン達成アドバイス',
    kargoIpucu: '送料を払う代わりに小物追加で送料無料に',
    footerNot: '複数ショップの送料無料条件と在庫状況をリアルタイムで照合しています。',
  },
  ru: {
    title: 'Умная корзина и оптимизация доставки — Baski Hesap',
    desc: 'Сравните покупку в одном магазине, гибридную корзину из 2–3 магазинов и минимум по каждой позиции с учётом доставки в рублях.',
    rozet: 'Пороги доставки · 3 сценария · готовые наборы',
    h1: 'Соберите корзину, <b>обнулите доставку</b>, сравните реальный итог',
    alt: 'У каждого магазина свой порог бесплатной доставки. Сравните покупку в одном месте, умное разделение и минимум по товарам.',
    paketBaslik: 'Готовые наборы филамента',
    paketIpucu: 'Заполнение в 1 клик · актуальные цены каталога',
    paketYukle: 'Загружаем каталог филамента…',
    sepetim: 'Моя корзина',
    temizle: 'Очистить корзину',
    aramaPh: 'Введите название (напр. eSun PLA+ чёрный) или вставьте ссылку…',
    ekleBtn: 'Добавить',
    bosAna: 'Корзина пуста. Выберите готовый набор выше или найдите товары.',
    bosAlt: 'Сравнение от 2 до 10 позиций.',
    tahminiEtiket: 'Предварительная сумма товаров',
    altNot: 'Доставка зависит от выбранного сценария',
    hesaplaBtn: 'Сравнить 3 сценария',
    fazBekle: 'Подготовка…',
    durdur: 'Остановить',
    senaryoBaslik: '3 сценария — 3 реальных итога',
    paylasBtn: 'Поделиться корзиной',
    dipnot: 'Цены проверяются напрямую в магазинах; финальные условия доставки действуют на кассе магазина.',
    kargoBaslik: 'Добор до бесплатной доставки',
    kargoIpucu: 'Добавьте полезную мелочь вместо оплаты доставки',
    footerNot: 'Пороги бесплатной доставки и наличие проверяются по подключённым магазинам.',
  },
  it: {
    title: 'Carrello Intelligente e Ottimizzazione Spedizione — Baski Hesap',
    desc: 'Confronta acquisto in negozio singolo, carrello diviso in 2–3 negozi e minimo per articolo con soglie di spedizione gratuita in Euro.',
    rozet: 'Soglie spedizione · 3 scenari · pacchetti pronti',
    h1: 'Dividi il carrello, <b>azzera la spedizione</b>, scopri il totale reale',
    alt: 'Ogni negozio ha soglie di spedizione gratuita diverse. Confronta negozio singolo, divisione intelligente e minimo assoluto.',
    paketBaslik: 'Pacchetti Filamento Pronti',
    paketIpucu: 'Riempi in 1 clic · prezzi live dal catalogo',
    paketYukle: 'Caricamento catalogo filamenti…',
    sepetim: 'Il mio Carrello',
    temizle: 'Svuota carrello',
    aramaPh: 'Scrivi un prodotto (es. eSun PLA+ nero) o incolla un link…',
    ekleBtn: 'Aggiungi',
    bosAna: 'Il carrello è vuoto. Scegli un pacchetto qui sopra o cerca un prodotto.',
    bosAlt: 'Confronto da 2 a 10 articoli.',
    tahminiEtiket: 'Subtotale stimato articoli',
    altNot: 'La spedizione varia in base allo scenario',
    hesaplaBtn: 'Confronta i 3 scenari',
    fazBekle: 'Preparazione…',
    durdur: 'Ferma',
    senaryoBaslik: '3 Scenari — 3 Totali Reali',
    paylasBtn: 'Condividi carrello',
    dipnot: 'I prezzi derivano da scansioni live; le condizioni finali si applicano al checkout del negozio.',
    kargoBaslik: 'Raggiungi la Spedizione Gratuita',
    kargoIpucu: 'Aggiungi un accessorio utile invece di pagare la spedizione',
    footerNot: 'Soglie di spedizione gratuita e disponibilità verificate sui negozi collegati.',
  },
  cn: {
    title: '智能凑单购物车与运费优化 — Baski Hesap',
    desc: '一次性对比单店购齐、智能 2–3 店拆单与全网逐件最低价，结合包邮门槛算出人民币（¥）真实最低总价。',
    rozet: '包邮门槛 · 3 种方案对比 · 一键套餐',
    h1: '智能拆单凑包邮，<b>省掉运费</b>，看清真实总价',
    alt: '不同店铺包邮门槛各不相同。系统自动对比单店购齐、智能拆单与全网最低价三种方案。',
    paketBaslik: '一键常用耗材套餐',
    paketIpucu: '一键填满购物车 · 实时目录报价',
    paketYukle: '正在读取地区耗材目录…',
    sepetim: '我的购物车',
    temizle: '清空购物车',
    aramaPh: '输入商品名（如 eSun PLA+ 黑色）或粘贴链接…',
    ekleBtn: '添加',
    bosAna: '购物车为空。可点击上方一键套餐，或在下方搜索添加商品。',
    bosAlt: '支持 2 至 10 件商品同屏凑单对比。',
    tahminiEtiket: '预估商品小计',
    altNot: '运费随所选凑单方案而变化',
    hesaplaBtn: '对比 3 种凑单方案',
    fazBekle: '准备中…',
    durdur: '停止',
    senaryoBaslik: '3 种方案 — 3 个真实总价',
    paylasBtn: '分享购物车',
    dipnot: '报价基于实时扫描结果；最终价格与包邮规则以店铺结算页为准。',
    kargoBaslik: '包邮门槛凑单助手',
    kargoIpucu: '与其付运费，不如凑一件实用小配件直接包邮',
    footerNot: '包邮门槛与库存状态实时核验自已接入店铺。',
  },
});

export function globalSepetSayfasiHtml(dil = 'en', tabanUrl = '') {
  const kod = ['en', 'fr', 'ja', 'ru', 'it', 'cn'].includes(normalizeDil(dil)) ? normalizeDil(dil) : 'en';
  const c = SEPET_KOPYA[kod];
  const sz = sozlukGetir(kod);
  const nav = navYollariGetir(kod);
  const sifirPara = kod === 'ja' ? '¥0' : (kod === 'cn' ? '¥0.00' : ((kod === 'fr' || kod === 'it') ? '0,00 €' : (kod === 'ru' ? '0 ₽' : '$0.00')));
  const ortam = {
    dil: kod,
    market: sz.meta.market,
    currency: sz.para.kod,
    yerel: sz.para.yerel,
    tabanYol: nav.ana,
  };

  let cikti = ortakKlonSayfaHazirla(sepetSablonOku(), {
    kod, tabanUrl, yolHaritasi: SEPET_YOL_HARITASI, aktifNav: 'sepet',
    title: c.title, desc: c.desc, ogTitle: c.title, ogDesc: c.desc,
  });

  const renkCta = {
    en: 'Pick via Color Matcher →',
    fr: 'Choisir au Nuancier →',
    ja: '色合わせから選ぶ →',
    ru: 'Подобрать по цвету →',
    it: 'Scegli per Colore →',
    cn: '去选色匹配器挑色 →',
  }[kod];

  cikti = cikti
    .replace('<span class="hero-rozet">Kargo eşikleri · 3 senaryo · tek tıkla paket</span>', `<span class="hero-rozet">${c.rozet}</span>`)
    .replace('<h1>Sepeti böl, <b>kargoyu sıfırla</b>, gerçek toplamı gör</h1>', `<h1>${c.h1}</h1>`)
    .replace(/Birden fazla filament alırken her mağazanın kargo eşiği ayrı hesaplanır\.[\s\S]*?<\/p>/, `${c.alt}</p>`)
    .replace('<h2 id="paketBaslik" class="sepet-baslik">Hazır Filament Paketleri</h2>', `<h2 id="paketBaslik" class="sepet-baslik">${c.paketBaslik}</h2>`)
    .replace(/<span class="sepet-ipucu">Tek tıkla sepete dolar[\s\S]*?<\/span>/, `<span class="sepet-ipucu">${c.paketIpucu} · <a href="${htmlKacis(nav.renk)}" style="color:var(--ana);font-weight:600;text-decoration:none">${htmlKacis(renkCta)}</a></span>`)
    .replace('<div class="paket-kart paket-yukleniyor">Canlı filament kataloğu okunuyor…</div>', `<div class="paket-kart paket-yukleniyor">${c.paketYukle}</div>`)
    .replace('<h2 id="sepetBaslik" class="sepet-baslik">Sepetim <span class="sepet-sayac" id="sepetSayac">0/10</span></h2>', `<h2 id="sepetBaslik" class="sepet-baslik">${c.sepetim} <span class="sepet-sayac" id="sepetSayac">0/10</span></h2>`)
    .replace('Sepeti boşalt</button>', `${c.temizle}</button>`)
    .replace('placeholder="Ürün adı yaz (ör. Porima PLA siyah) ya da ürün linki yapıştır…"', `placeholder="${htmlKacis(c.aramaPh)}"`)
    .replace('>Ekle</button>', `>${c.ekleBtn}</button>`)
    .replace('<p>Sepetiniz boş. Yukarıdan hazır bir paket seçin ya da ürün arayın.</p>', `<p>${c.bosAna}</p>`)
    .replace('<p class="sepet-bos-alt">En az 2, en fazla 10 ürün karşılaştırılır.</p>', `<p class="sepet-bos-alt">${c.bosAlt}</p>`)
    .replace('<span class="sepet-alt-etiket">Tahmini ürün toplamı</span>', `<span class="sepet-alt-etiket">${c.tahminiEtiket}</span>`)
    .replace('<strong id="sepetToplam">0,00 TL</strong>', `<strong id="sepetToplam">${sifirPara}</strong>`)
    .replace('<span class="sepet-alt-alt" id="sepetAltNot">Kargo seçilen senaryoya göre değişir</span>', `<span class="sepet-alt-alt" id="sepetAltNot">${c.altNot}</span>`)
    .replace('3 Senaryoyu Karşılaştır', c.hesaplaBtn)
    .replace('<span id="sepetFaz">Hazırlanıyor…</span>', `<span id="sepetFaz">${c.fazBekle}</span>`)
    .replace('>Durdur</button>', `>${c.durdur}</button>`)
    .replace('<h2 id="senaryoBaslik" class="sepet-baslik">3 Senaryo, 3 Farklı Toplam</h2>', `<h2 id="senaryoBaslik" class="sepet-baslik">${c.senaryoBaslik}</h2>`)
    .replace('>Sepeti Paylaş</button>', `>${c.paylasBtn}</button>`)
    .replace(/Fiyatlar canlı tarama sonucudur;[\s\S]*?<\/p>/, `${c.dipnot}</p>`)
    .replace('<h2 id="kargoBaslik" class="sepet-baslik">Kargo Eşiği Kurtarıcı</h2>', `<h2 id="kargoBaslik" class="sepet-baslik">${c.kargoBaslik}</h2>`)
    .replace('<span class="sepet-ipucu">Eşiğe az kaldıysa kargo yerine ürün alın</span>', `<span class="sepet-ipucu">${c.kargoIpucu}</span>`)
    .replace('<p>Çoklu ürün alımlarında mağazaların güncel kargo eşiği ve stok bilgisi gerçek taramadan okunur.</p>', `<p>${htmlKacis(c.footerNot)}</p>`);

  cikti = ortamBetigiEnjekteEt(cikti, 'sepet.js', ortam, ['/para.js', '/i18n-global.js']);

  return cikti;
}

export function globalMaliyetSayfasiHtml(dil = 'en', tabanUrl = '') {
  const kod = ['en', 'fr', 'ja', 'ru', 'it', 'cn'].includes(normalizeDil(dil)) ? normalizeDil(dil) : 'en';
  const c = MALIYET_KOPYA[kod];
  const sz = sozlukGetir(kod);
  const nav = navYollariGetir(kod);
  const cr = crealityAracLinki(kod, 'PLA Filament');
  const aiLink = aiModelPartnerLinkleri();
  const meshyRel = aiLink.meshyAfiliye ? 'noopener sponsored' : 'noopener';
  const hi3dRel = aiLink.hi3dAfiliye ? 'noopener sponsored' : 'noopener';
  const meshyPromoHtml = aiLink.meshyPromo ? ` <span class="stl-promo-rozet">${htmlKacis(aiLink.meshyPromo)}</span>` : '';
  const hi3dPromoHtml = aiLink.hi3dPromo ? ` <span class="stl-promo-rozet">${htmlKacis(aiLink.hi3dPromo)}</span>` : '';
  const sembol = sz.para.sembol;
  const sifirPara = kod === 'ja' ? '¥0' : (kod === 'cn' ? '¥0.00' : ((kod === 'fr' || kod === 'it') ? '0,00 €' : (kod === 'ru' ? '0 ₽' : '$0.00')));
  const k = {
    en: {
      eylemSatis: 'Recommended selling price', secili: 'Selected price', kar: 'Profit',
      canliPiyasa: 'Live market', manuel: 'Manual',
      modelYukleAlt: 'Model file left unchanged; 100% client-side',
      girdi: 'Inputs', cikti: 'Cost Breakdown', hammaddeAd: 'Material', elektrikAd: 'Electricity', amortAd: 'Depreciation', netAd: 'Net Cost',
      kopyala: 'Copy Customer Quote',
      varsayimAlt: 'Electricity & depreciation are estimates shown alongside net cost. Live filament prices update from regional scans.',
      crealityBtn: 'Shop Official Creality Store ↗',
      gramajIpucu: '“Filament used” value reported by Bambu Studio, Cura, or OrcaSlicer.',
      yaziciLbl: '3D printer model',
      malzemeAdLbl: 'Material name',
      gelismisSum: 'Advanced settings (electricity · depreciation · waste · profit margin)',
      hedefKarLbl: 'Target profit margin',
      footerUstNot: 'Live filament pricing is scanned from regional stores; always verify final checkout totals.',
      birimSira: ['Weight', 'Time', 'Printer power', 'Filament', 'Advanced settings (electricity · depreciation · waste · profit margin)', 'Target profit margin', 'Material price', 'Material name', 'Estimated print time.', 'Filament Used from your slicer.'],
      dolulukSecenek: ['10% — draft', '20% — standard', '40% — strong', '100% — solid'],
      sureTahminBtn: 'Estimate', sureTahminTitle: 'Auto-estimate print time from weight',
      filamentLbl: 'Filament', filamentAria: 'Filament price source', gucLbl: 'Power (W)',
      kaydiriciAria: 'Profit margin slider', carpanAria: 'Quick profit multiplier',
      ctaNot: 'Affiliate links may earn a commission at zero extra cost to you.',
      fisBaslik: '3D Print Cost &amp; Quote Summary', fisOnerilen: 'Recommended selling price',
      fisWa: 'Share via WhatsApp', fisKopya: 'Copy Quote', fisYaz: 'Print / PDF',
      kpiMaliyet: 'Total Real Cost', kpiKar: 'Estimated Net Profit', kpiKarAlt: 'selected price tier',
      kpiSatis: 'Suggested Selling Price', kpiSatisAlt: 'excl. tax quote', kpiMarj: 'Net Profit Margin',
      donutBaslik: 'Cost Breakdown Chart', donutAlt: 'Per-part cost shares', donutOrta: 'Net Cost',
      fireBaslik: 'Waste &amp; Failure Protection (%)', fireAd: 'Waste / Failure',
      matTumu: 'All', matRecine: 'Resin',
    },
    fr: {
      eylemSatis: 'Prix de vente conseillé', secili: 'Prix retenu', kar: 'Marge',
      canliPiyasa: 'Marché en direct', manuel: 'Manuel',
      modelYukleAlt: 'Fichier traité à 100% dans votre navigateur',
      girdi: 'Paramètres', cikti: 'Détail des Coûts', hammaddeAd: 'Matière', elektrikAd: 'Électricité', amortAd: 'Amortissement', netAd: 'Coût net total',
      kopyala: 'Copier le devis client',
      varsayimAlt: 'L’électricité et l’amortissement sont estimés localement (hors TVA). Les tarifs bobines proviennent des scans régionaux.',
      crealityBtn: 'Boutique Officielle Creality FR ↗',
      gramajIpucu: 'Valeur « Filament used » indiquée par Bambu Studio, Cura ou OrcaSlicer.',
      yaziciLbl: 'Modèle d’imprimante 3D',
      malzemeAdLbl: 'Nom du matériau',
      gelismisSum: 'Paramètres avancés (électricité · amortissement · pertes · marge)',
      hedefKarLbl: 'Marge bénéficiaire cible',
      footerUstNot: 'Les prix des filaments proviennent de l’analyse régionale en direct ; vérifiez toujours chez le marchand.',
      dolulukSecenek: ['10 % — brouillon', '20 % — standard', '40 % — solide', '100 % — plein'],
      sureTahminBtn: 'Estimer', sureTahminTitle: 'Estimer automatiquement depuis le poids',
      filamentLbl: 'Filament', filamentAria: 'Source de prix du filament', gucLbl: 'Puissance (W)',
      kaydiriciAria: 'Curseur de marge bénéficiaire', carpanAria: 'Multiplicateur de marge rapide',
      ctaNot: 'Liens possiblement affiliés ; votre prix reste inchangé.',
      fisBaslik: 'Résumé Coût &amp; Devis Impression 3D', fisOnerilen: 'Prix de vente conseillé',
      fisWa: 'Envoyer sur WhatsApp', fisKopya: 'Copier le devis', fisYaz: 'Imprimer / PDF',
      kpiMaliyet: 'Coût Réel Total', kpiKar: 'Bénéfice Net Estimé', kpiKarAlt: 'palier de vente choisi',
      kpiSatis: 'Prix de Vente Conseillé', kpiSatisAlt: 'devis hors TVA', kpiMarj: 'Marge Nette',
      donutBaslik: 'Répartition des Coûts', donutAlt: 'Parts par pièce', donutOrta: 'Coût Net',
      fireBaslik: 'Pertes &amp; Échecs (%)', fireAd: 'Pertes / Échecs',
      matTumu: 'Tous', matRecine: 'Résine',
    },
    ja: {
      eylemSatis: '推奨販売価格', secili: '選択中の販売価格', kar: '利益',
      canliPiyasa: 'ライブ相場', manuel: '手動入力',
      modelYukleAlt: 'ファイルはサーバー送信されません',
      girdi: '入力条件', cikti: 'コスト内訳', hammaddeAd: 'フィラメント材料費', elektrikAd: '電気代', amortAd: '機体償却費', netAd: '合計製造原価',
      kopyala: '見積もりテキストをコピー',
      varsayimAlt: '電気代・償却費は参考設定値です（いつでも変更可）。税抜原価として表示されます。',
      crealityBtn: 'Creality 日本公式ストアを見る ↗',
      gramajIpucu: 'Bambu Studio・Cura・OrcaSlicerに表示される「Filament used」の値を入力してください。',
      yaziciLbl: '3Dプリンター機種',
      malzemeAdLbl: '素材名',
      gelismisSum: '詳細設定（電気代・償却費・ロス・目標利益率）',
      hedefKarLbl: '目標利益率',
      footerUstNot: 'フィラメント価格は地域ライブスキャン結果です。購入前にショップ画面で最終金額をご確認ください。',
      dolulukSecenek: ['10% — 下書き', '20% — 標準', '40% — 高強度', '100% — ソリッド'],
      sureTahminBtn: '自動推定', sureTahminTitle: 'モデル重量から印刷時間を自動推定',
      filamentLbl: 'フィラメント', filamentAria: 'フィラメント価格ソース', gucLbl: '消費電力 (W)',
      kaydiriciAria: '利益率スライダー', carpanAria: '利益倍率プリセット',
      ctaNot: '※一部アフィリエイトリンクを含みますが、購入価格は変わりません。',
      fisBaslik: '3Dプリント原価・お見積り書', fisOnerilen: '推奨販売価格',
      fisWa: 'WhatsAppで共有', fisKopya: '見積書をコピー', fisYaz: '印刷 / PDF',
      kpiMaliyet: '合計製造原価', kpiKar: '想定純利益', kpiKarAlt: '選択中の販売価格帯',
      kpiSatis: '推奨販売価格', kpiSatisAlt: '税抜見積り', kpiMarj: '粗利益率',
      donutBaslik: '原価内訳グラフ', donutAlt: '1個あたりの構成比', donutOrta: '合計原価',
      fireBaslik: 'ロス・造形失敗バッファ (%)', fireAd: 'ロス・失敗予備',
      matTumu: 'すべて', matRecine: 'レジン',
    },
    ru: {
      eylemSatis: 'Рекомендуемая цена продажи', secili: 'Выбранная цена', kar: 'Прибыль',
      canliPiyasa: 'Рынок онлайн', manuel: 'Вручную',
      modelYukleAlt: 'Файл остаётся на устройстве · 100% локально',
      girdi: 'Входные данные', cikti: 'Детализация затрат', hammaddeAd: 'Пластик', elektrikAd: 'Электричество', amortAd: 'Амортизация', netAd: 'Себестоимость',
      kopyala: 'Скопировать смету для клиента',
      varsayimAlt: 'Электроэнергия и амортизация — расчётные ориентиры; их можно изменить в любой момент.',
      crealityBtn: 'Официальный магазин Creality ↗',
      gramajIpucu: 'Значение «Filament used» из Bambu Studio, Cura или OrcaSlicer.',
      yaziciLbl: 'Модель 3D-принтера',
      malzemeAdLbl: 'Название материала',
      gelismisSum: 'Расширенные настройки (электричество · износ · брак · маржа)',
      hedefKarLbl: 'Целевая маржа',
      footerUstNot: 'Цены филамента обновляются по региональному каталогу; проверяйте итог в магазине.',
      dolulukSecenek: ['10% — черновик', '20% — стандарт', '40% — прочный', '100% — монолит'],
      sureTahminBtn: 'Оценить', sureTahminTitle: 'Автооценка времени по весу',
      filamentLbl: 'Филамент', filamentAria: 'Источник цены филамента', gucLbl: 'Мощность (Вт)',
      kaydiriciAria: 'Ползунок маржи', carpanAria: 'Быстрый множитель прибыли',
      ctaNot: 'Партнёрские ссылки не увеличивают вашу цену.',
      fisBaslik: 'Смета и себестоимость 3D-печати', fisOnerilen: 'Рекомендуемая цена',
      fisWa: 'Отправить в WhatsApp', fisKopya: 'Копировать смету', fisYaz: 'Печать / PDF',
      kpiMaliyet: 'Итоговая себестоимость', kpiKar: 'Чистая прибыль', kpiKarAlt: 'выбранный уровень цены',
      kpiSatis: 'Цена для клиента', kpiSatisAlt: 'ориентир без НДС', kpiMarj: 'Рентабельность',
      donutBaslik: 'Структура себестоимости', donutAlt: 'Доли на 1 деталь', donutOrta: 'Себестоимость',
      fireBaslik: 'Запас на брак и поддержки (%)', fireAd: 'Брак / Поддержки',
      matTumu: 'Все', matRecine: 'Смола',
    },
    it: {
      eylemSatis: 'Prezzo di vendita consigliato', secili: 'Prezzo selezionato', kar: 'Margine',
      canliPiyasa: 'Mercato live', manuel: 'Manuale',
      modelYukleAlt: 'Il file resta sul dispositivo · 100% locale',
      girdi: 'Parametri', cikti: 'Ripartizione costi', hammaddeAd: 'Filamento', elektrikAd: 'Elettricità', amortAd: 'Ammortamento', netAd: 'Costo netto',
      kopyala: 'Copia preventivo cliente',
      varsayimAlt: 'Elettricità e usura sono valori stimati modificabili liberamente.',
      crealityBtn: 'Negozio Ufficiale Creality EU ↗',
      gramajIpucu: 'Valore «Filament used» da Bambu Studio, Cura o OrcaSlicer.',
      yaziciLbl: 'Modello stampante 3D',
      malzemeAdLbl: 'Nome materiale',
      gelismisSum: 'Impostazioni avanzate (elettricità · usura · scarto · margine)',
      hedefKarLbl: 'Margine desiderato',
      footerUstNot: 'I prezzi del filamento sono aggiornati dal catalogo regionale; verifica il totale al checkout.',
      dolulukSecenek: ['10% — bozza', '20% — standard', '40% — resistente', '100% — pieno'],
      sureTahminBtn: 'Stima', sureTahminTitle: 'Stima automatica durata dal peso',
      filamentLbl: 'Filamento', filamentAria: 'Fonte prezzo filamento', gucLbl: 'Potenza (W)',
      kaydiriciAria: 'Cursore margine', carpanAria: 'Moltiplicatore rapido margine',
      ctaNot: 'I link partner non comportano alcun costo aggiuntivo.',
      fisBaslik: 'Preventivo e Costo Stampa 3D', fisOnerilen: 'Prezzo consigliato',
      fisWa: 'Invia su WhatsApp', fisKopya: 'Copia preventivo', fisYaz: 'Stampa / PDF',
      kpiMaliyet: 'Costo netto totale', kpiKar: 'Utile netto', kpiKarAlt: 'livello prezzo scelto',
      kpiSatis: 'Prezzo al cliente', kpiSatisAlt: 'riferimento IVA esclusa', kpiMarj: 'Margine',
      donutBaslik: 'Ripartizione dei costi', donutAlt: 'Quota per singolo pezzo', donutOrta: 'Costo netto',
      fireBaslik: 'Scarto e stampe fallite (%)', fireAd: 'Scarto / Supporti',
      matTumu: 'Tutti', matRecine: 'Resina',
    },
    cn: {
      eylemSatis: '建议对外售价', secili: '当前所选售价', kar: '毛利润',
      canliPiyasa: '实时行情', manuel: '手动输入',
      modelYukleAlt: '模型保留在本地设备 · 100% 不上传',
      girdi: '参数输入', cikti: '成本明细', hammaddeAd: '耗材', elektrikAd: '电费', amortAd: '折旧', netAd: '净成本',
      kopyala: '复制客户报价单',
      varsayimAlt: '电价与每小时折旧为可自由修改的参考预设。',
      crealityBtn: 'Creality 官方商城 ↗',
      gramajIpucu: '来自 Bambu Studio、Cura 或 OrcaSlicer 的耗材预估克重。',
      yaziciLbl: '3D 打印机型号',
      malzemeAdLbl: '材料名称',
      gelismisSum: '高级参数（电价 · 设备折旧 · 损耗率 · 利润率）',
      hedefKarLbl: '目标利润率',
      footerUstNot: '耗材单价参考地区目录数据；实际采购请以店铺结算页为准。',
      dolulukSecenek: ['10% — 草稿', '20% — 标准', '40% — 高强度', '100% — 实心'],
      sureTahminBtn: '自动估算', sureTahminTitle: '按模型克重自动估算打印时长',
      filamentLbl: '耗材', filamentAria: '耗材价格来源', gucLbl: '功率 (W)',
      kaydiriciAria: '利润率滑块', carpanAria: '快捷利润倍率',
      ctaNot: '合作链接不增加您的任何额外购机费用。',
      fisBaslik: '3D 打印成本与报价单', fisOnerilen: '建议售价',
      fisWa: '通过 WhatsApp 发送', fisKopya: '复制报价单', fisYaz: '打印 / 导出 PDF',
      kpiMaliyet: '生产净成本', kpiKar: '预估净利润', kpiKarAlt: '按当前所选档位',
      kpiSatis: '建议客户报价', kpiSatisAlt: '不含税参考价', kpiMarj: '利润率',
      donutBaslik: '成本构成占比', donutAlt: '单件打印分项占比', donutOrta: '净成本',
      fireBaslik: '废品与支撑损耗 (%)', fireAd: '损耗 / 支撑',
      matTumu: '全部', matRecine: '树脂',
    },
  }[kod];

  const ortam = {
    dil: kod,
    market: sz.meta.market,
    currency: sz.para.kod,
    yerel: sz.para.yerel,
    tabanYol: nav.ana,
    maliyetVarsayilan: {
      kwhTl: c.varsayilanElektrikKwh,
      yipranmaSaatTl: c.varsayilanYipranma,
      manuelTlKg: c.varsayilanFilamentKg,
    },
  };

  let cikti = ortakKlonSayfaHazirla(maliyetSablonOku(), {
    kod, tabanUrl, yolHaritasi: MALIYET_YOL_HARITASI, aktifNav: 'maliyet',
    title: c.title, desc: c.desc, ogTitle: c.title, ogDesc: c.desc, faqListe: c.sss,
  });

  cikti = cikti
    .replace('<div id="meshyMaliyetBannerSlot"></div>', maliyetMeshyBannerHtml(kod))
    .replace('<span class="hero-rozet">Atölye &amp; Maker · Gerçek Maliyet Hesabı</span>', `<span class="hero-rozet">${c.rozet}</span>`)
    .replace('<h1>Parçanın <b>gerçek maliyetini</b> ve satış fiyatını hesapla</h1>', `<h1>${c.h1}</h1>`)
    .replace(/Dilimleyiciden aldığınız gramaj ve süreyi girin[\s\S]*?<\/p>/, `${c.alt}</p>`)
    .replace('<h2 id="stlBaslik" class="stl-baslik">Model dosyanı bırak, gramajı görelim</h2>', `<h2 id="stlBaslik" class="stl-baslik">${c.stlBaslik}</h2>`)
    .replace('%100 cihazında işlenir', c.stlGizlilik)
    .replace('<b>STL / 3MF dosyasını buraya sürükleyin</b>', `<b>${c.stlBirakAna}</b>`)
    .replace('<span class="stl-birak-alt">ya da tıklayıp seçin · en fazla 100 MB · sunucuya yüklenmez</span>', `<span class="stl-birak-alt">${c.stlBirakAlt}</span>`)
    .replace('Örnek STL ile 1 tıkta dene:', c.ornekEtiket)
    .replace('Masaüstü Figür (~43 g)', c.ornekFigur)
    .replace('Çok Renkli Rozet (~36 g)', c.ornekRozet)
    .replace(
      /<span class="stl-ai-ipucu" id="stlAiIpucu">[\s\S]*?<\/span>/,
      `<span class="stl-ai-ipucu" id="stlAiIpucu">${c.aiIpucu} <a href="${htmlKacis(aiLink.meshyUrl)}" id="aiLinkMeshy" target="_blank" rel="${meshyRel}" data-afiliye-site="meshy">Meshy AI</a>${meshyPromoHtml} · <a href="${htmlKacis(aiLink.hi3dUrl)}" id="aiLinkHi3d" target="_blank" rel="${hi3dRel}" data-afiliye-site="hi3d">Hi3D</a>${hi3dPromoHtml}</span>`,
    )
    .replace(
      /<section class="mz-akis-kart" id="mzAkisKart"[\s\S]*?<\/section>/,
      `<section class="mz-akis-kart" id="mzAkisKart" aria-labelledby="mzAkisBaslik">
      <div class="mz-akis-ust">
        <h2 id="mzAkisBaslik">${c.akisBaslik}</h2>
        <a class="mz-akis-rehber-link" href="${htmlKacis(GLOBAL_AI_REHBER_YOLLARI[kod])}">${c.akisRehberLink}</a>
      </div>
      <div class="mz-akis-adimlar">
        <article class="mz-akis-adim">
          <div class="mz-akis-no">${c.akisAdim1Bas}</div>
          <p>${c.akisAdim1Aciklama(
            `<a href="${htmlKacis(aiLink.meshyUrl)}" target="_blank" rel="${meshyRel}" data-afiliye-site="meshy">Meshy AI</a>${meshyPromoHtml}`,
            `<a href="${htmlKacis(aiLink.hi3dUrl)}" target="_blank" rel="${hi3dRel}" data-afiliye-site="hi3d">Hi3D</a>${hi3dPromoHtml}`,
          )}</p>
        </article>
        <article class="mz-akis-adim">
          <div class="mz-akis-no">${c.akisAdim2Bas}</div>
          <p>${c.akisAdim2Aciklama}</p>
        </article>
        <article class="mz-akis-adim">
          <div class="mz-akis-no">${c.akisAdim3Bas}</div>
          <p>${c.akisAdim3Aciklama(htmlKacis(nav.ana), htmlKacis(nav.sepet))}</p>
        </article>
      </div>
    </section>`,
    )
    .replace('<span class="stl-metrik-ad">Boyutlar</span>', `<span class="stl-metrik-ad">${c.boyut}</span>`)
    .replace('<span class="stl-metrik-ad">Hacim</span>', `<span class="stl-metrik-ad">${c.hacim}</span>`)
    .replace('<span class="stl-metrik-ad">Ağırlık</span>', `<span class="stl-metrik-ad">${c.agirlik}</span>`)
    .replace('<label for="stlDoluluk">Doluluk</label>', `<label for="stlDoluluk">${c.dolulukLabel}</label>`)
    .replace('<option value="10">%10 — taslak</option>', `<option value="10">${k.dolulukSecenek[0]}</option>`)
    .replace('<option value="20" selected>%20 — standart</option>', `<option value="20" selected>${k.dolulukSecenek[1]}</option>`)
    .replace('<option value="40">%40 — dayanıklı</option>', `<option value="40">${k.dolulukSecenek[2]}</option>`)
    .replace('<option value="100">%100 — katı</option>', `<option value="100">${k.dolulukSecenek[3]}</option>`)
    .replace('<label for="stlMalzeme">Malzeme</label>', `<label for="stlMalzeme">${c.malzemeLabel}</label>`)
    .replace('İnce ayar: <b id="stlDolulukEtiket">%20</b>', `${c.inceAyar} <b id="stlDolulukEtiket">20%</b>`)
    .replace('<h3 class="stl-infill-baslik" id="stlInfillBaslik">Doluluk Oranına Göre Gramaj &amp; Maliyet</h3>', `<h3 class="stl-infill-baslik" id="stlInfillBaslik">${kod === 'fr' ? 'Poids &amp; Coût selon le Remplissage (%)' : (kod === 'ja' ? 'インフィル率ごとの重量・原価比較' : (kod === 'ru' ? 'Заполнение % → Вес и себестоимость' : (kod === 'it' ? 'Riempimento % → Peso e Costo Reale' : (kod === 'cn' ? '不同填充率 (%) 克重与成本对照' : 'Infill % → Weight &amp; Real Cost Matrix'))))}</h3>`)
    .replace('<p class="stl-infill-alt" id="stlInfillAlt">Bir doluluk kartına tıklayarak anında uygula · kWh ve makara fiyatına göre canlı güncellenir</p>', `<p class="stl-infill-alt" id="stlInfillAlt">${kod === 'fr' ? 'Cliquez sur un palier pour l’appliquer · calculé en direct' : (kod === 'ja' ? 'カードをクリックして充填率と原価を即時反映' : (kod === 'ru' ? 'Нажмите на карточку для применения · пересчитывается мгновенно' : (kod === 'it' ? 'Clicca una scheda per applicare · ricalcolato in diretta' : (kod === 'cn' ? '点击任意卡片立即应用 · 随单价与电费实时联动' : 'Click any infill card to apply · scales live with spool &amp; kWh rates'))))}</p>`)
    .replace('<button type="button" class="stl-make-kopyala" id="stlMakeKopyalaBtn">📋 Baskı Kartını Kopyala</button>', `<button type="button" class="stl-make-kopyala" id="stlMakeKopyalaBtn">${kod === 'fr' ? '📋 Copier la fiche Make' : (kod === 'ja' ? '📋 造形コストをコピー' : (kod === 'ru' ? '📋 Копировать карточку' : (kod === 'it' ? '📋 Copia Scheda Stampa' : (kod === 'cn' ? '📋 复制打印成本卡片' : '📋 Copy Print Card'))))}</button>`)
    .replace('Bu gramajı hesaplayıcıya aktar', c.aktarBtn)
    .replace('<h2 id="girdiBaslik" class="mz-baslik">Girdiler</h2>', `<h2 id="girdiBaslik" class="mz-baslik">${k.girdi}</h2>`)
    .replace('<label for="gramaj">Model gramajı</label>', `<label for="gramaj">${c.gramajLabel}</label>`)
    .replace('<p class="mz-ipucu">Dilimleyicide (Bambu Studio, Cura, OrcaSlicer) “Filament used” değeri.</p>', `<p class="mz-ipucu">${k.gramajIpucu}</p>`)
    .replace('<label for="sure">Baskı süresi (saat)</label>', `<label for="sure">${c.sureLabel}</label>`)
    .replace('<button type="button" class="mz-mini-btn" id="sureTahmin" title="Gramajdan otomatik tahmin et">Tahmin et</button>', `<button type="button" class="mz-mini-btn" id="sureTahmin" title="${htmlKacis(k.sureTahminTitle)}">${k.sureTahminBtn}</button>`)
    .replace('<label for="yazici">3D yazıcı modeli</label>', `<label for="yazici">${k.yaziciLbl}</label>`)
    .replace('<label for="gucW">Güç (W)</label>', `<label for="gucW">${k.gucLbl}</label>`)
    .replace('<label>Filament</label>', `<label>${k.filamentLbl}</label>`)
    .replace('aria-label="Filament fiyat kaynağı"', `aria-label="${htmlKacis(k.filamentAria)}"`)
    .replace('<button type="button" class="mz-sekme-btn aktif" data-mod="canli" role="tab" aria-selected="true">Canlı piyasa</button>', `<button type="button" class="mz-sekme-btn aktif" data-mod="canli" role="tab" aria-selected="true">${k.canliPiyasa}</button>`)
    .replace('<button type="button" class="mz-sekme-btn" data-mod="manuel" role="tab" aria-selected="false">Manuel</button>', `<button type="button" class="mz-sekme-btn" data-mod="manuel" role="tab" aria-selected="false">${k.manuel}</button>`)
    .replace('<label for="manuelTlKg">Fiyat (₺/kg)</label>', `<label for="manuelTlKg">${c.filamentFiyatLabel}</label>`)
    .replace('<label for="manuelAd">Malzeme adı</label>', `<label for="manuelAd">${k.malzemeAdLbl}</label>`)
    .replace('<summary>Gelişmiş ayarlar (elektrik · amortisman · atık · kâr marjı)</summary>', `<summary>${k.gelismisSum}</summary>`)
    .replace('<label for="karCarpani">Hedef kâr marjı</label>', `<label for="karCarpani">${k.hedefKarLbl}</label>`)
    .replace('aria-label="Kâr marjı kaydırıcı"', `aria-label="${htmlKacis(k.kaydiriciAria)}"`)
    .replace('aria-label="Hızlı kâr çarpanı"', `aria-label="${htmlKacis(k.carpanAria)}"`)
    .replace('value="600" inputmode="decimal"', `value="${c.varsayilanFilamentKg}" inputmode="decimal"`)
    .replace('<label for="kwhTl">Elektrik (₺/kWh)</label>', `<label for="kwhTl">${c.elektrikLabel}</label>`)
    .replace('value="2.90" inputmode="decimal"', `value="${c.varsayilanElektrikKwh}" inputmode="decimal"`)
    .replace('<label for="yipranma">Yıpranma (₺/saat)</label>', `<label for="yipranma">${c.yipranmaLabel}</label>`)
    .replace('value="3.00" inputmode="decimal"', `value="${c.varsayilanYipranma}" inputmode="decimal"`)
    .replace('Filament fiyatları canlı radar taramasından gelir; her zaman mağazada doğrulayın.', k.footerUstNot)
    .replace('<h2 id="ciktiBaslik" class="mz-baslik">Maliyet dökümü</h2>', `<h2 id="ciktiBaslik" class="mz-baslik">${k.cikti}</h2>`)
    .replace('<span class="mz-kpi-ad">Toplam Gerçek Maliyet</span>', `<span class="mz-kpi-ad">${k.kpiMaliyet}</span>`)
    .replace('<span class="mz-kpi-ad">Tahmini Net Kâr</span>', `<span class="mz-kpi-ad">${k.kpiKar}</span>`)
    .replace('<span class="mz-kpi-alt" id="kpiKarAlt">seçili satış kademesi</span>', `<span class="mz-kpi-alt" id="kpiKarAlt">${k.kpiKarAlt}</span>`)
    .replace('<span class="mz-kpi-ad">Önerilen Satış Fiyatı</span>', `<span class="mz-kpi-ad">${k.kpiSatis}</span>`)
    .replace('<span class="mz-kpi-alt" id="kpiSatisAlt">KDV hariç teklif</span>', `<span class="mz-kpi-alt" id="kpiSatisAlt">${k.kpiSatisAlt}</span>`)
    .replace('<span class="mz-kpi-ad">Net Kâr Marjı</span>', `<span class="mz-kpi-ad">${k.kpiMarj}</span>`)
    .replace('<strong class="mz-kpi-deger" id="kpiMaliyet">₺0,00</strong>', `<strong class="mz-kpi-deger" id="kpiMaliyet">${sifirPara}</strong>`)
    .replace('<strong class="mz-kpi-deger" id="kpiKar">₺0,00</strong>', `<strong class="mz-kpi-deger" id="kpiKar">${sifirPara}</strong>`)
    .replace('<strong class="mz-kpi-deger" id="kpiSatis">₺0,00</strong>', `<strong class="mz-kpi-deger" id="kpiSatis">${sifirPara}</strong>`)
    .replace('<button type="button" class="aktif" data-mat="all">Tümü</button>', `<button type="button" class="aktif" data-mat="all">${k.matTumu}</button>`)
    .replace('<button type="button" data-mat="Resin">Reçine</button>', `<button type="button" data-mat="Resin">${k.matRecine}</button>`)
    .replace('⏳ Canlı filament fiyatları yükleniyor…', kod === 'fr' ? '⏳ Chargement des prix en direct…' : (kod === 'ja' ? '⏳ リアルタイム価格を読み込み中…' : (kod === 'ru' ? '⏳ Загрузка живых цен филамента…' : (kod === 'it' ? '⏳ Caricamento prezzi live dei filamenti…' : (kod === 'cn' ? '⏳ 正在加载实时耗材价格…' : '⏳ Loading live filament prices…')))))
    .replace('<label for="fireYuzde">Atık &amp; Baskı Hatası Payı (%)</label>', `<label for="fireYuzde">${k.fireBaslik}</label>`)
    .replace('<h3 class="mz-alt-baslik" style="margin:0">Maliyet Dağılımı</h3>', `<h3 class="mz-alt-baslik" style="margin:0">${k.donutBaslik}</h3>`)
    .replace('<span class="mz-donut-etiket" id="donutAltEtiket">Parça başı paylar</span>', `<span class="mz-donut-etiket" id="donutAltEtiket">${k.donutAlt}</span>`)
    .replace('<strong id="donutToplam">₺0,00</strong>', `<strong id="donutToplam">${sifirPara}</strong>`)
    .replace('<span id="donutOrtaAlt">Net Maliyet</span>', `<span id="donutOrtaAlt">${k.donutOrta}</span>`)
    .replace('<span id="legHamAd">Hammadde</span>', `<span id="legHamAd">${k.hammaddeAd}</span>`)
    .replace('<span id="legElAd">Elektrik</span>', `<span id="legElAd">${k.elektrikAd}</span>`)
    .replace('<span id="legAmAd">Amortisman</span>', `<span id="legAmAd">${k.amortAd}</span>`)
    .replace('<span id="legFireAd">Atık / Hata</span>', `<span id="legFireAd">${k.fireAd}</span>`)
    .replace(/id="(legHamTutar|legElTutar|legAmTutar|legFireTutar)">₺0,00<\/span>/g, (_, id) => `id="${id}">${sifirPara}</span>`)
    .replace(/<span class="mz-kart-ad">Hammadde<\/span>/, `<span class="mz-kart-ad">${k.hammaddeAd}</span>`)
    .replace('<strong class="mz-kart-deger" id="ciktiHammadde">₺0,00</strong>', `<strong class="mz-kart-deger" id="ciktiHammadde">${sifirPara}</strong>`)
    .replace('<span class="mz-kart-alt" id="ciktiHammaddeAlt">160 g × ₺0/kg</span>', `<span class="mz-kart-alt" id="ciktiHammaddeAlt">160 g × ${sembol}0/kg</span>`)
    .replace('<span class="mz-kart-ad">Elektrik</span>', `<span class="mz-kart-ad">${k.elektrikAd}</span>`)
    .replace('<strong class="mz-kart-deger" id="ciktiElektrik">₺0,00</strong>', `<strong class="mz-kart-deger" id="ciktiElektrik">${sifirPara}</strong>`)
    .replace('<span class="mz-kart-ad">Amortisman</span>', `<span class="mz-kart-ad">${k.amortAd}</span>`)
    .replace('<strong class="mz-kart-deger" id="ciktiAmortisman">₺0,00</strong>', `<strong class="mz-kart-deger" id="ciktiAmortisman">${sifirPara}</strong>`)
    .replace('<span class="mz-kart-ad">Toplam net maliyet</span>', `<span class="mz-kart-ad">${k.netAd}</span>`)
    .replace('<strong class="mz-kart-deger" id="ciktiNet">₺0,00</strong>', `<strong class="mz-kart-deger" id="ciktiNet">${sifirPara}</strong>`)
    .replace('<h3 class="mz-alt-baslik">Önerilen satış fiyatı</h3>', `<h3 class="mz-alt-baslik">${k.eylemSatis}</h3>`)
    .replace('<span class="mz-secilen-ad">Seçili fiyat</span>', `<span class="mz-secilen-ad">${k.secili}</span>`)
    .replace('<strong id="secilenFiyat">₺0,00</strong>', `<strong id="secilenFiyat">${sifirPara}</strong>`)
    .replace('<span>Kâr</span>', `<span>${k.kar}</span>`)
    .replace('<strong id="secilenKar">₺0,00</strong>', `<strong id="secilenKar">${sifirPara}</strong>`)
    .replace('<p class="mz-cta-not">Bağlantı komisyonlu olabilir; fiyatınızı değiştirmez.</p>', `<p class="mz-cta-not">${k.ctaNot}</p>`)
    .replace('<button type="button" class="mz-kopyala" id="kopyalaBtn">Müşteri Fiyat Teklifini Kopyala</button>', `<button type="button" class="mz-kopyala" id="kopyalaBtn">${k.kopyala}</button>`)
    .replace('<aside class="mz-varsayim" id="varsayimKutu"></aside>', `<aside class="mz-varsayim" id="varsayimKutu"></aside>\n        <div class="mz-cta" style="margin-top:12px">\n          <p class="mz-cta-metin">${c.magazaMetin}</p>\n          <a class="mz-cta-btn" href="${htmlKacis(cr.storeUrl)}" target="_blank" rel="noopener sponsored nofollow" data-afiliye-site="${htmlKacis(cr.siteId)}">${k.crealityBtn}</a>\n        </div>`)
    .replace(/Elektrik ve amortisman <b>varsayımdır<\/b>[\s\S]*?<\/p>/, `${k.varsayimAlt}</p>`)
    .replace('<h3 id="fisBaslik" class="fis-baslik">3D Baskı Maliyet &amp; Teklif Özeti</h3>', `<h3 id="fisBaslik" class="fis-baslik">${k.fisBaslik}</h3>`)
    .replace('<div class="fis-fiyat-etiket">Önerilen satış fiyatı</div>', `<div class="fis-fiyat-etiket">${k.fisOnerilen}</div>`)
    .replace('<div class="fis-fiyat-tutar" id="fisSatisFiyat">₺0,00</div>', `<div class="fis-fiyat-tutar" id="fisSatisFiyat">${sifirPara}</div>`)
    .replace('>WhatsApp ile Gönder</button>', `>${k.fisWa}</button>`)
    .replace('>Fişi Kopyala</button>', `>${k.fisKopya}</button>`)
    .replace('>Yazdır / PDF</button>', `>${k.fisYaz}</button>`);

  cikti = ortamBetigiEnjekteEt(cikti, 'maliyet.js', ortam, ['/para.js', '/i18n-global.js']);

  return cikti;
}

export function globalSlicerSayfasiHtml(dil = 'en', tabanUrl = '') {
  const kod = ['en', 'fr', 'ja', 'ru', 'it', 'cn'].includes(normalizeDil(dil)) ? normalizeDil(dil) : 'en';
  const c = SLICER_KOPYA[kod];
  const sz = sozlukGetir(kod);
  const nav = navYollariGetir(kod);
  const cr = crealityAracLinki(kod, '3D Printer');
  const k = {
    en: {
      canliBaslik: 'Live API Demo &amp; Instant G-Code Inspector',
      canliEtiket: 'Regional stores · live data',
      dropMeta: 'Reads Bambu Studio, OrcaSlicer, PrusaSlicer, and Cura metadata locally in your browser.',
      malzemeLbl: 'Material', gramajLbl: 'Weight (g)', renkLbl: 'Color (optional)', renkVal: 'Black',
      indirmeBaslik: 'Download &amp; Install',
      curaAlt: 'Cura 4.13 and newer',
      bambuAlt: 'Post-processing script',
      nasilBaslik: 'How It Works',
      adim1t: 'Slicing finishes', adim1d: 'Slicer writes filament weight & type into the G-Code header.',
      adim2t: 'Plugin reads', adim2d: 'Reads only filament_used [g], filament_type, and optional color.',
      adim3t: 'API lookup', adim3d: 'Fetches cheapest in-stock spool across regional stores (<50 ms).',
      adim4t: 'Instant tip', adim4d: 'Shows exact per-part filament cost and cheapest store checkout link.',
      guvenBaslik: 'Privacy &amp; Honesty',
      apiBaslik: 'Public API (for your own tools)',
      apiNot: 'Public, CORS-enabled, 60s cached.',
      crealityBtn: 'Shop Official Creality Store ↗',
      footerNot: 'The slicer plugin is free and needs no account. Outbound affiliate links never affect your price.',
      heroGuven1: 'Only weight + material sent',
      heroGuven2: 'Free, no account needed',
      jsonBtn: '{ } Show API JSON output',
      curaAdim1: '<code>.curapackage</code> file: <b>drag &amp; drop</b> into Cura window.',
      curaAdim2: '<b>Restart</b> Cura.',
      curaAdim3: 'Slice a model — instant filament alert appears.',
      bambuAdim1: 'Save the script locally (e.g. <code>C:\\BaskiHesap\\en_ucuz_slicer.py</code>).',
      bambuAdim2: 'Paste full path in <b>Print Settings → Output options → Post-processing scripts</b>.',
      bambuAdim3: 'Slice and save — price notification appears automatically.',
      pySum: 'No Python installed? (Windows)',
      pyP1: 'The script requires Python 3. Install from <a href="https://www.python.org/downloads/" target="_blank" rel="noopener">python.org</a>, check <b>"Add python.exe to PATH"</b>, then enter:',
      pyP2: 'Optional standalone <code>.exe</code> build:',
      pyP3: 'With <code>--noconsole</code>, <code>--test</code> prints no terminal output; alerts still work.',
      testSum: 'Verify setup',
      testP1: 'Run in terminal:',
      testP2: 'Shows a test notification if reachable; prints <code>RESULT: API unreachable</code> offline — slicing never fails.',
      guvenHtml: `<li><b>What is sent:</b> only material type (PLA/PETG…), weight, and source tag (<code>cura</code>, <code>bambu</code>…). Color is optional.</li>
        <li><b>What is never sent:</b> file name, 3D geometry, G-Code, or personal data beyond standard IP.</li>
        <li><b>G-Code untouched:</b> post-processor is strictly <b>read-only</b>; never modifies slices.</li>
        <li><b>Zero slicer lag:</b> HTTP request and toast run asynchronously; finishes in milliseconds.</li>
        <li><b>Silent offline:</b> if API is unreachable, nothing interrupts slicing.</li>
        <li><b>Honest results:</b> if no matching spool is in stock, returns not found — never synthetic prices.</li>`,
      apiParamHtml: 'Parameters: <code>malzeme</code> · <code>gramaj</code> (required) · <code>renk</code> · <code>market</code> · <code>kaynak</code>. Missing weight returns <code>400</code>; no stock returns <code>status:"bulunamadi"</code>.',
      apiOrnek: `GET /api/embed/oner?malzeme=PLA&amp;gramaj=340&amp;market=us&amp;kaynak=cura

{
  "status": "success",
  "talep": { "malzeme": "PLA", "gramaj": 340, "renk": "Black" },
  "enUcuz": {
    "urunAdi": "PolyLite PLA Filament Black 1kg",
    "magaza": "Polymaker (US)",
    "fiyat": 19.99,
    "parcaBasiMaliyet": 6.80,
    "makaradanCikanAdet": 2,
    "stok": true,
    "yonlendirmeLinki": "https://baskihesap.tech/yonlendir?urunId=4&amp;kaynak=cura"
  },
  "bildirimMetni": "This print requires 340 g Black PLA ($6.80 at Polymaker US)."`,
    },
    fr: {
      canliBaslik: 'Exemple API en Direct &amp; Analyseur G-Code',
      canliEtiket: 'Boutiques EU · données réelles',
      dropMeta: 'Lit les métadonnées Bambu Studio, OrcaSlicer, PrusaSlicer et Cura localement sans envoi serveur.',
      malzemeLbl: 'Matériau', gramajLbl: 'Poids (g)', renkLbl: 'Couleur (optionnel)', renkVal: 'Black',
      indirmeBaslik: 'Télécharger &amp; Installer',
      curaAlt: 'Cura 4.13 et supérieur',
      bambuAlt: 'Script post-traitement',
      nasilBaslik: 'Comment ça marche ?',
      adim1t: 'Fin du tranchage', adim1d: 'Le slicer inscrit le poids et le matériau dans l’en-tête G-Code.',
      adim2t: 'L’extension lit', adim2d: 'Lit uniquement filament used [g], filament_type et la couleur.',
      adim3t: 'Requête API', adim3d: 'Interroge les boutiques européennes en stock en moins de 50 ms.',
      adim4t: 'Notification directe', adim4d: 'Affiche le coût matière de la pièce et le lien du meilleur marchand.',
      guvenBaslik: 'Confidentialité &amp; Transparence',
      apiBaslik: 'API Publique (intégrations libres)',
      apiNot: 'Ouverte, compatible CORS, cache 60 s.',
      crealityBtn: 'Boutique Officielle Creality FR ↗',
      footerNot: 'L’extension slicer est 100 % gratuite et sans compte. Les liens affiliés n’augmentent jamais votre prix.',
      heroGuven1: 'Seuls poids + matériau envoyés',
      heroGuven2: 'Gratuit, sans compte',
      jsonBtn: '{ } Afficher la réponse JSON',
      curaAdim1: 'Glissez-déposez le fichier <code>.curapackage</code> dans la fenêtre Cura.',
      curaAdim2: '<b>Redémarrez</b> Cura.',
      curaAdim3: 'Tranchez un modèle — la notification s’affiche aussitôt.',
      bambuAdim1: 'Enregistrez le script (ex. <code>C:\\BaskiHesap\\en_ucuz_slicer.py</code>).',
      bambuAdim2: 'Collez le chemin dans <b>Print Settings → Output options → Post-processing scripts</b>.',
      bambuAdim3: 'Tranchez et exportez — le meilleur prix s’affiche.',
      pySum: 'Python absent ? (Windows)',
      pyP1: 'Le script requiert Python 3. Installez-le sur <a href="https://www.python.org/downloads/" target="_blank" rel="noopener">python.org</a> en cochant <b>« Add python.exe to PATH »</b>, puis saisissez :',
      pyP2: 'Optionnel — générer un <code>.exe</code> autonome :',
      pyP3: 'Avec <code>--noconsole</code>, <code>--test</code> reste silencieux en console mais les notifications fonctionnent.',
      testSum: 'Vérifier l’installation',
      testP1: 'Exécutez dans un terminal :',
      testP2: 'Affiche une notification test si l’API répond ; sinon n’interrompt jamais le tranchage.',
      guvenHtml: `<li><b>Données envoyées :</b> uniquement matériau (PLA/PETG…), poids et source (<code>cura</code>, <code>bambu</code>…).</li>
        <li><b>Jamais envoyé :</b> nom de fichier, modèle 3D, G-Code ni donnée personnelle.</li>
        <li><b>G-Code intact :</b> lecture seule uniquement ; le fichier tranché n’est jamais modifié.</li>
        <li><b>Aucun ralentissement :</b> requête exécutée en tâche de fond en quelques millisecondes.</li>
        <li><b>Silencieux hors ligne :</b> aucune erreur bloquante si la connexion est absente.</li>
        <li><b>Aucun prix fictif :</b> si le stock est épuisé, l’API renvoie simplement indisponible.</li>`,
      apiParamHtml: 'Paramètres : <code>malzeme</code> · <code>gramaj</code> (requis) · <code>renk</code> · <code>market</code> · <code>kaynak</code>. Retourne <code>status:"bulunamadi"</code> si rupture.',
      apiOrnek: `GET /api/embed/oner?malzeme=PLA&amp;gramaj=340&amp;market=fr&amp;kaynak=cura

{
  "status": "success",
  "talep": { "malzeme": "PLA", "gramaj": 340, "renk": "Black" },
  "enUcuz": {
    "urunAdi": "Overture PLA Filament Noir 1kg",
    "magaza": "Overture 3D (EU/FR)",
    "fiyat": 18.99,
    "parcaBasiMaliyet": 6.46,
    "makaradanCikanAdet": 2,
    "stok": true,
    "yonlendirmeLinki": "https://baskihesap.tech/yonlendir?urunId=4&amp;kaynak=cura"
  },
  "bildirimMetni": "Cette impression nécessite 340 g de PLA Noir (6,46 € chez Overture FR)."`,
    },
    ja: {
      canliBaslik: 'リアルタイムAPIデモ＆G-Code解析',
      canliEtiket: '日本向けストア対応 · 実データ',
      dropMeta: 'Bambu Studio / OrcaSlicer / PrusaSlicer / Cura のG-Codeヘッダをブラウザ内のみで解析します。',
      malzemeLbl: '素材', gramajLbl: '重量 (g)', renkLbl: '色（任意）', renkVal: 'Black',
      indirmeBaslik: 'ダウンロード・導入手順',
      curaAlt: 'Cura 4.13以降対応',
      bambuAlt: 'ポストプロセススクリプト',
      nasilBaslik: '仕組み（4ステップ）',
      adim1t: 'スライス完了', adim1d: 'スライサーがG-Code先頭に使用グラム数と素材名を書き出します。',
      adim2t: 'プラグイン取得', adim2d: 'filament used [g]・filament_type・色コードのみを取得。',
      adim3t: 'API照会', adim3d: '対応ストアの在庫あり最安フィラメントを 50 ms 以内で取得。',
      adim4t: '即時通知', adim4d: '1個あたりの材料原価と最安ショップURLをすぐ表示します。',
      guvenBaslik: 'プライバシー保護',
      apiBaslik: '公開API仕様（外部連携用）',
      apiNot: 'CORS対応・認証不要・60秒キャッシュ。',
      crealityBtn: 'Creality 日本公式ストアを見る ↗',
      footerNot: 'スライサー連携プラグインは完全無料・登録不要です。アフィリエイトリンクにより価格が上がることはありません。',
      heroGuven1: '重量と素材名のみ送信',
      heroGuven2: '完全無料・登録不要',
      jsonBtn: '{ } API JSON出力を表示',
      curaAdim1: '<code>.curapackage</code> ファイルを Cura ウィンドウへドラッグ＆ドロップ。',
      curaAdim2: 'Cura を<b>再起動</b>します。',
      curaAdim3: 'モデルをスライスすると最安価格が通知されます。',
      bambuAdim1: 'スクリプトを保存（例: <code>C:\\BaskiHesap\\en_ucuz_slicer.py</code>）。',
      bambuAdim2: '<b>Print Settings → Output options → Post-processing scripts</b> にフルパスを貼付。',
      bambuAdim3: 'スライス保存で通知が表示されます。',
      pySum: 'Python未導入の場合（Windows）',
      pyP1: 'Python 3 が必要です。<a href="https://www.python.org/downloads/" target="_blank" rel="noopener">python.org</a> から <b>「Add python.exe to PATH」</b> にチェックを入れて導入後、以下を入力:',
      pyP2: '任意（単体 <code>.exe</code> 化コマンド）:',
      pyP3: '<code>--noconsole</code> 指定時は <code>--test</code> 出力が見えませんが通知は動作します。',
      testSum: '動作確認',
      testP1: 'ターミナルで実行:',
      testP2: 'API接続時にテスト通知を表示します（オフライン時でもスライスは中断しません）。',
      guvenHtml: `<li><b>送信内容:</b> 素材種別 (PLA/PETG…)、重量(g)、呼び出し元 (<code>cura</code>等) のみ。</li>
        <li><b>非送信:</b> ファイル名・3Dモデル・G-Code本体や個人情報は一切送信しません。</li>
        <li><b>G-Code非改変:</b> 読み取り専用で、スライス結果を書き換えません。</li>
        <li><b>高速動作:</b> 別プロセス実行のためスライス処理が遅くなりません。</li>
        <li><b>オフライン安全:</b> 通信エラー時は無音で終了し作業を妨げません。</li>
        <li><b>実在庫のみ:</b> 在庫切れ時に架空価格を表示しません。</li>`,
      apiParamHtml: 'パラメータ: <code>malzeme</code> · <code>gramaj</code>（必須）· <code>renk</code> · <code>market</code> · <code>kaynak</code>。在庫なし時は <code>status:"bulunamadi"</code>。',
      apiOrnek: `GET /api/embed/oner?malzeme=PLA&amp;gramaj=340&amp;market=jp&amp;kaynak=cura

{
  "status": "success",
  "talep": { "malzeme": "PLA", "gramaj": 340, "renk": "Black" },
  "enUcuz": {
    "urunAdi": "Creality Hyper PLA ブラック 1kg",
    "magaza": "Creality (JP)",
    "fiyat": 2980,
    "parcaBasiMaliyet": 1013,
    "makaradanCikanAdet": 2,
    "stok": true,
    "yonlendirmeLinki": "https://baskihesap.tech/yonlendir?urunId=4&amp;kaynak=cura"
  },
  "bildirimMetni": "この造形には 340 g のブラック PLA が必要です（最安 ¥1,013）。"`,
    },
    ru: {
      canliBaslik: 'Живое API-демо и анализ G-Code',
      canliEtiket: 'Регион Россия · реальные данные',
      dropMeta: 'Читает заголовки G-Code из Bambu Studio, OrcaSlicer, PrusaSlicer и Cura локально в браузере.',
      malzemeLbl: 'Материал', gramajLbl: 'Вес (г)', renkLbl: 'Цвет (опционально)', renkVal: 'Чёрный',
      indirmeBaslik: 'Скачивание и установка',
      curaAlt: 'Cura 4.13 и новее',
      bambuAlt: 'Скрипт постобработки',
      nasilBaslik: 'Как это работает',
      adim1t: 'Нарезка завершена', adim1d: 'Слайсер записывает вес и тип филамента в заголовок G-Code.',
      adim2t: 'Плагин читает', adim2d: 'Считываются только filament_used [g], filament_type и цвет.',
      adim3t: 'Запрос к API', adim3d: 'Находит самую дешёвую катушку в наличии (<50 мс).',
      adim4t: 'Уведомление', adim4d: 'Показывает себестоимость детали и ссылку на магазин.',
      guvenBaslik: 'Приватность и честность',
      apiBaslik: 'Публичное API (для ваших скриптов)',
      apiNot: 'Открытое, с CORS, кэш 60 сек.',
      crealityBtn: 'Официальный магазин Creality ↗',
      footerNot: 'Плагин бесплатен и не требует регистрации. Партнёрские ссылки не влияют на цену.',
      heroGuven1: 'Передаются только вес и материал',
      heroGuven2: 'Бесплатно, без аккаунта',
      jsonBtn: '{ } Показать JSON-ответ API',
      curaAdim1: 'Перетащите файл <code>.curapackage</code> в окно UltiMaker Cura.',
      curaAdim2: '<b>Перезапустите</b> Cura.',
      curaAdim3: 'После нарезки модели появится уведомление с лучшей ценой.',
      bambuAdim1: 'Сохраните скрипт (напр. <code>C:\\BaskiHesap\\en_ucuz_slicer.py</code>).',
      bambuAdim2: 'Добавьте путь в <b>Print Settings → Output options → Post-processing scripts</b>.',
      bambuAdim3: 'При сохранении G-Code отобразится расчёт.',
      pySum: 'Нет Python? (Windows)',
      pyP1: 'Установите Python 3 с <a href="https://www.python.org/downloads/" target="_blank" rel="noopener">python.org</a> с галочкой <b>Add python.exe to PATH</b>:',
      pyP2: 'Опционально — сборка в <code>.exe</code>:',
      pyP3: 'С флагом <code>--noconsole</code> вывод теста скрыт, но уведомления работают.',
      testSum: 'Проверка установки',
      testP1: 'Запустите в терминале:',
      testP2: 'Показывает тестовое уведомление (без интернета нарезка не прерывается).',
      guvenHtml: `<li><b>Что передаётся:</b> только материал (PLA/PETG…), вес (г) и источник (<code>cura</code>).</li>
        <li><b>Что НЕ передаётся:</b> имена файлов, 3D-модели, G-Code и личные данные.</li>
        <li><b>Безопасность G-Code:</b> режим только чтения — файл печати не меняется.</li>
        <li><b>Без задержек:</b> выполняется фоном и не тормозит слайсер.</li>
        <li><b>Офлайн-режим:</b> при отсутствии сети тихо завершается без ошибок.</li>
        <li><b>Только в наличии:</b> при отсутствии катушек вымышленные цены не показываются.</li>`,
      apiParamHtml: 'Параметры: <code>malzeme</code> · <code>gramaj</code> (обязательно) · <code>renk</code> · <code>market</code> · <code>kaynak</code>.',
      apiOrnek: `GET /api/embed/oner?malzeme=PLA&amp;gramaj=340&amp;market=ru&amp;kaynak=cura

{
  "status": "success",
  "talep": { "malzeme": "PLA", "gramaj": 340, "renk": "Чёрный" },
  "enUcuz": {
    "urunAdi": "PLA+ Чёрный 1 кг",
    "magaza": "Магазин РФ",
    "fiyat": 1490,
    "parcaBasiMaliyet": 507,
    "makaradanCikanAdet": 2,
    "stok": true,
    "yonlendirmeLinki": "https://baskihesap.tech/yonlendir?urunId=4&amp;kaynak=cura"
  },
  "bildirimMetni": "Для печати требуется 340 г PLA (от 507 ₽ за деталь)."`,
    },
    it: {
      canliBaslik: 'Demo API Live e Analisi G-Code',
      canliEtiket: 'Regione Italia · dati reali',
      dropMeta: 'Legge i metadati G-Code da Bambu Studio, OrcaSlicer, PrusaSlicer e Cura localmente nel browser.',
      malzemeLbl: 'Materiale', gramajLbl: 'Peso (g)', renkLbl: 'Colore (opzionale)', renkVal: 'Nero',
      indirmeBaslik: 'Download e Installazione',
      curaAlt: 'Cura 4.13 e versioni successive',
      bambuAlt: 'Script post-processing',
      nasilBaslik: 'Come funziona',
      adim1t: 'Slicing completato', adim1d: 'Lo slicer scrive peso e tipo di filamento nell’intestazione del G-Code.',
      adim2t: 'Il plugin legge', adim2d: 'Estrae solo filament_used [g], filament_type e colore.',
      adim3t: 'Interroga l’API', adim3d: 'Trova la bobina più conveniente disponibile (<50 ms).',
      adim4t: 'Notifica istantanea', adim4d: 'Mostra costo per pezzo e link al negozio più economico.',
      guvenBaslik: 'Privacy e trasparenza',
      apiBaslik: 'API Pubblica (per le tue integrazioni)',
      apiNot: 'Aperta, con CORS e cache 60 s.',
      crealityBtn: 'Negozio Ufficiale Creality EU ↗',
      footerNot: 'Il plugin è gratuito e senza registrazione. I link partner non aumentano il prezzo.',
      heroGuven1: 'Invia solo grammi + materiale',
      heroGuven2: 'Gratuito, senza account',
      jsonBtn: '{ } Mostra JSON risposta API',
      curaAdim1: 'Trascina il file <code>.curapackage</code> nella finestra di UltiMaker Cura.',
      curaAdim2: '<b>Riavvia</b> Cura.',
      curaAdim3: 'Dopo lo slicing comparirà la notifica con il miglior prezzo.',
      bambuAdim1: 'Salva lo script (es. <code>C:\\BaskiHesap\\en_ucuz_slicer.py</code>).',
      bambuAdim2: 'Aggiungi il percorso in <b>Print Settings → Output options → Post-processing scripts</b>.',
      bambuAdim3: 'Al salvataggio del G-Code vedrai subito la stima.',
      pySum: 'Non hai Python? (Windows)',
      pyP1: 'Installa Python 3 da <a href="https://www.python.org/downloads/" target="_blank" rel="noopener">python.org</a> spuntando <b>Add python.exe to PATH</b>:',
      pyP2: 'Opzionale — crea un <code>.exe</code>:',
      pyP3: 'Con <code>--noconsole</code> la console è nascosta ma le notifiche funzionano.',
      testSum: 'Verifica installazione',
      testP1: 'Esegui nel terminale:',
      testP2: 'Mostra una notifica di test (offline lo slicing non viene mai bloccato).',
      guvenHtml: `<li><b>Cosa viene inviato:</b> solo materiale (PLA/PETG…), peso (g) e sorgente (<code>cura</code>).</li>
        <li><b>Cosa NON viene inviato:</b> nomi file, modelli 3D, G-Code o dati personali.</li>
        <li><b>Sicurezza G-Code:</b> sola lettura — il file di stampa non viene mai modificato.</li>
        <li><b>Zero rallentamenti:</b> esecuzione in background senza bloccare lo slicer.</li>
        <li><b>Modalità offline:</b> senza connessione si chiude in silenzio senza errori.</li>
        <li><b>Solo disponibili:</b> se non ci sono bobine in stock non vengono mostrati prezzi inventati.</li>`,
      apiParamHtml: 'Parametri: <code>malzeme</code> · <code>gramaj</code> (obbligatorio) · <code>renk</code> · <code>market</code> · <code>kaynak</code>.',
      apiOrnek: `GET /api/embed/oner?malzeme=PLA&amp;gramaj=340&amp;market=it&amp;kaynak=cura

{
  "status": "success",
  "talep": { "malzeme": "PLA", "gramaj": 340, "renk": "Nero" },
  "enUcuz": {
    "urunAdi": "PLA+ Nero 1 kg",
    "magaza": "Negozio IT",
    "fiyat": 18.90,
    "parcaBasiMaliyet": 6.43,
    "makaradanCikanAdet": 2,
    "stok": true,
    "yonlendirmeLinki": "https://baskihesap.tech/yonlendir?urunId=4&amp;kaynak=cura"
  },
  "bildirimMetni": "Questa stampa richiede 340 g di PLA (da 6,43 € per pezzo)."`,
    },
    cn: {
      canliBaslik: '实时 API 演示与 G-Code 解析',
      canliEtiket: '中国区 (CNY) · 实时数据',
      dropMeta: '本地浏览器直接读取 Bambu Studio、OrcaSlicer、PrusaSlicer 与 Cura 的 G-Code 元数据。',
      malzemeLbl: '材料', gramajLbl: '克重 (g)', renkLbl: '颜色（可选）', renkVal: '黑色',
      indirmeBaslik: '下载与安装',
      curaAlt: '支持 Cura 4.13 及更高版本',
      bambuAlt: '切片后处理脚本',
      nasilBaslik: '工作原理',
      adim1t: '完成切片', adim1d: '切片软件在 G-Code 注释中写入耗材克重与材质类型。',
      adim2t: '插件读取', adim2d: '仅提取 filament_used [g]、filament_type 与颜色。',
      adim3t: '查询实时低价', adim3d: '毫秒级匹配当前地区现货最低价卷材（<50 ms）。',
      adim4t: '弹窗提醒', adim4d: '显示单件耗材成本与最低价店铺直达链接。',
      guvenBaslik: '隐私与安全透明',
      apiBaslik: '开放 API（可用于自建脚本）',
      apiNot: '免费开放，支持 CORS 与 60 秒缓存。',
      crealityBtn: 'Creality 官方商城 ↗',
      footerNot: '插件永久免费、无需登录。合作链接不会抬高商品价格。',
      heroGuven1: '仅发送克重 + 材质',
      heroGuven2: '免费开源，免注册',
      jsonBtn: '{ } 显示 API JSON 响应',
      curaAdim1: '将下载的 <code>.curapackage</code> 拖入 UltiMaker Cura 窗口。',
      curaAdim2: '<b>重启</b> Cura。',
      curaAdim3: '切片完成后自动弹出单件成本与现货最低价提示。',
      bambuAdim1: '保存脚本（如 <code>C:\\BaskiHesap\\en_ucuz_slicer.py</code>）。',
      bambuAdim2: '在 <b>打印设置 → 输出选项 → 后处理脚本</b> 中填入脚本路径。',
      bambuAdim3: '保存 G-Code 时即可实时看到成本估算。',
      pySum: '未安装 Python？（Windows）',
      pyP1: '从 <a href="https://www.python.org/downloads/" target="_blank" rel="noopener">python.org</a> 安装 Python 3 并勾选 <b>Add python.exe to PATH</b>：',
      pyP2: '可选 — 打包为独立 <code>.exe</code>：',
      pyP3: '加上 <code>--noconsole</code> 可隐藏黑框窗口且正常弹窗。',
      testSum: '验证安装',
      testP1: '在终端运行以下命令：',
      testP2: '将弹出测试提醒（离线状态下绝不阻塞切片流程）。',
      guvenHtml: `<li><b>仅传输：</b>材质（PLA/PETG…）、克重（g）与来源（<code>cura</code>）。</li>
        <li><b>绝不传输：</b>文件名、3D 模型、G-Code 内容或个人身份信息。</li>
        <li><b>只读安全：</b>绝不修改您的打印 G-Code 文件。</li>
        <li><b>零卡顿：</b>后台异步查询，不影响切片速度。</li>
        <li><b>离线静默：</b>无网络时静默退出，绝不报错打断打印。</li>
        <li><b>真实库存：</b>无现货时绝不展示虚构价格。</li>`,
      apiParamHtml: '参数：<code>malzeme</code> · <code>gramaj</code>（必填）· <code>renk</code> · <code>market</code> · <code>kaynak</code>。',
      apiOrnek: `GET /api/embed/oner?malzeme=PLA&amp;gramaj=340&amp;market=cn&amp;kaynak=cura

{
  "status": "success",
  "talep": { "malzeme": "PLA", "gramaj": 340, "renk": "黑色" },
  "enUcuz": {
    "urunAdi": "PLA+ 黑色 1 kg",
    "magaza": "中国区店铺",
    "fiyat": 69.00,
    "parcaBasiMaliyet": 23.46,
    "makaradanCikanAdet": 2,
    "stok": true,
    "yonlendirmeLinki": "https://baskihesap.tech/yonlendir?urunId=4&amp;kaynak=cura"
  },
  "bildirimMetni": "本次打印需要 340 g PLA（单件约 ¥23.46）。"`,
    },
  }[kod];

  const ortam = {
    dil: kod,
    market: sz.meta.market,
    currency: sz.para.kod,
    yerel: sz.para.yerel,
    tabanYol: nav.ana,
  };

  let cikti = ortakKlonSayfaHazirla(slicerSablonOku(), {
    kod, tabanUrl, yolHaritasi: SLICER_YOL_HARITASI, aktifNav: 'eklenti',
    title: c.title, desc: c.desc, ogTitle: c.title, ogDesc: c.desc,
  });

  cikti = cikti
    .replace('<span class="hero-rozet">Cura · Bambu Studio · OrcaSlicer · PrusaSlicer</span>', `<span class="hero-rozet">${c.rozet}</span>`)
    .replace('<h1>Dilimleme bittiği anda<br><b>en ucuz filamenti</b> göster</h1>', `<h1>${c.h1}</h1>`)
    .replace(/Web sitesine gitmeye gerek yok\.[\s\S]*?<\/p>/, `${c.alt}</p>`)
    .replace('<span>Yalnızca gramaj + malzeme gönderilir</span>', `<span>${k.heroGuven1}</span>`)
    .replace('<span>Ücretsiz, hesap gerekmez</span>', `<span>${k.heroGuven2}</span>`)
    .replace('<h2 id="slCanliBaslik">Canlı örnek &amp; anında G-Code analizi</h2>', `<h2 id="slCanliBaslik">${k.canliBaslik}</h2>`)
    .replace('<span class="sl-canli-etiket">79 mağaza · gerçek veri</span>', `<span class="sl-canli-etiket">${k.canliEtiket}</span>`)
    .replace('<b>İsterseniz bir <code>.gcode</code> dosyasını buraya bırakın (veya tıklayın)</b>', `<b>${c.dropBaslik}</b>`)
    .replace('<span>Bambu Studio, OrcaSlicer, PrusaSlicer, Cura meta verisi tarayıcıda okunur; dosya sunucuya yüklenmez.</span>', `<span>${k.dropMeta}</span>`)
    .replace(/<label>\s*Malzeme\b/, `<label>\n          ${k.malzemeLbl}`)
    .replace('PA (Naylon)', kod === 'ja' ? 'PA（ナイロン）' : (kod === 'ru' ? 'PA (Нейлон)' : (kod === 'cn' ? 'PA (尼龙)' : 'PA (Nylon)')))
    .replace(/<label>\s*Gramaj \(g\)/, `<label>\n          ${k.gramajLbl}`)
    .replace('Renk (isteğe bağlı)', k.renkLbl)
    .replace('value="Siyah" maxlength="30" placeholder="Siyah"', `value="${k.renkVal}" maxlength="30" placeholder="${k.renkVal}"`)
    .replace('>{ } API JSON çıktısını göster</button>', `>${k.jsonBtn}</button>`)
    .replace('<h2 id="slIndirmeBaslik" class="sl-bolum-baslik">İndir ve kur</h2>', `<h2 id="slIndirmeBaslik" class="sl-bolum-baslik">${k.indirmeBaslik}</h2>`)
    .replace('<p class="sl-kart-alt">Cura 4.13 ve üzeri</p>', `<p class="sl-kart-alt">${k.curaAlt}</p>`)
    .replace('Baskı Hesap — Cura paketi indir', c.curaBtn)
    .replace('<p class="sl-kart-alt">Post-processing script</p>', `<p class="sl-kart-alt">${k.bambuAlt}</p>`)
    .replace('en_ucuz_slicer.py indir', c.pyBtn)
    .replace(/<li><code>\.curapackage<\/code>[\s\S]*?<\/ol>/, `<li>${k.curaAdim1}</li><li>${k.curaAdim2}</li><li>${k.curaAdim3}</li></ol>`)
    .replace(/<li>Dosyayı bilgisayarınıza kaydedin[\s\S]*?<\/ol>/, `<li>${k.bambuAdim1}</li><li>${k.bambuAdim2}</li><li>${k.bambuAdim3}</li></ol>`)
    .replace(/<summary>Python yok mu\? \(Windows\)<\/summary>[\s\S]*?<\/details>/, `<summary>${k.pySum}</summary><p>${k.pyP1}</p><pre class="sl-kod">python "C:\\BaskiHesap\\en_ucuz_slicer.py"</pre><p class="sl-not">${k.pyP2}</p><pre class="sl-kod">pip install pyinstaller\npyinstaller --onefile --noconsole en_ucuz_slicer.py</pre><p class="sl-not">${k.pyP3}</p></details>`)
    .replace(/<summary>Kurulumu doğrula<\/summary>[\s\S]*?<\/details>/, `<summary>${k.testSum}</summary><p>${k.testP1}</p><pre class="sl-kod">python en_ucuz_slicer.py --test</pre><p class="sl-not">${k.testP2}</p></details>`)
    .replace('<h2 id="slNasilBaslik" class="sl-bolum-baslik">Nasıl çalışır</h2>', `<h2 id="slNasilBaslik" class="sl-bolum-baslik">${k.nasilBaslik}</h2>`)
    .replace(/<b>Dilimleme biter<\/b>[\s\S]*?<span>Slicer gramajı[\s\S]*?<\/span>/, `<b>${k.adim1t}</b>\n          <span>${k.adim1d}</span>`)
    .replace(/<b>Eklenti okur<\/b>[\s\S]*?<span>Yalnızca[\s\S]*?<\/span>/, `<b>${k.adim2t}</b>\n          <span>${k.adim2d}</span>`)
    .replace(/<b>API sorgular<\/b>[\s\S]*?<span>79 mağazadaki[\s\S]*?<\/span>/, `<b>${k.adim3t}</b>\n          <span>${k.adim3d}</span>`)
    .replace(/<b>Bildirim gelir<\/b>[\s\S]*?<span>“Bu baskı[\s\S]*?<\/span>/, `<b>${k.adim4t}</b>\n          <span>${k.adim4d}</span>`)
    .replace('<h2 id="slGuvenBaslik" class="sl-bolum-baslik">Gizlilik ve dürüstlük</h2>', `<h2 id="slGuvenBaslik" class="sl-bolum-baslik">${k.guvenBaslik}</h2>`)
    .replace(/<ul class="sl-liste">[\s\S]*?<\/ul>/, `<ul class="sl-liste">${k.guvenHtml}</ul>`)
    .replace('<h2 id="slApiBaslik" class="sl-bolum-baslik">API (kendi entegrasyonunuz için)</h2>', `<h2 id="slApiBaslik" class="sl-bolum-baslik">${k.apiBaslik}</h2>`)
    .replace('<p class="sl-api-not">Herkese açık, CORS destekli, 60 sn önbellekli.</p>', `<p class="sl-api-not">${k.apiNot} <a href="${htmlKacis(cr.storeUrl)}" target="_blank" rel="noopener sponsored nofollow" data-afiliye-site="${htmlKacis(cr.siteId)}">${k.crealityBtn}</a></p>`)
    .replace(/GET \/api\/embed\/oner\?malzeme=PLA[\s\S]*?"bildirimMetni": "[^"]*"/, k.apiOrnek)
    .replace(/<p class="sl-api-not">Parametreler:[\s\S]*?<\/p>/, `<p class="sl-api-not">${k.apiParamHtml}</p>`)
    .replace(/Slicer eklentisi ücretsizdir ve hesap gerektirmez\.[\s\S]*?<\/p>/, `${htmlKacis(k.footerNot)}</p>`);

  cikti = ortamBetigiEnjekteEt(cikti, 'slicer.js', ortam, ['/para.js', '/i18n-global.js']);

  return cikti;
}

const ANA_KOPYA = Object.freeze({
  en: {
    market: 'us',
    currency: 'USD',
    title: 'Baski Hesap Global — Find the Real Lowest Price on 3D Printers &amp; Filaments',
    desc: 'Compare live in-stock 3D printer, filament &amp; resin prices across US (USD) &amp; EU (EUR) official stores with 1-click region switching, $/kg unit ranking, and inline budget filtering (e.g. PETG under $20).',
    rozet: '3D Printing &amp; Makers · Live Stock &amp; Real Prices (USD)',
    h1: 'Find the <b>real lowest price</b> on 3D printers &amp; filament',
    alt: 'Not just list prices — we check live stock, shipping thresholds, and $/kg unit cost across verified US 3D printing manufacturers &amp; stores.',
    statMagaza: 'stores scanned',
    statBirim: 'In-stock + $/kg unit price',
    statEslesme: 'Model + color match',
    modOto: 'Auto',
    modLink: 'Search by link',
    modAd: 'Search by name',
    placeholderOto: 'Paste a store link or type a product, brand or budget… e.g. "PETG under $20", "Polymaker PLA", "Bambu Lab A1"',
    placeholderLink: 'Paste product URL from store.creality.com, us.polymaker.com, printedsolid.com…',
    placeholderAd: 'Type product, material or budget… e.g. "PETG under $20", "Polymaker PolyLite", "3D Printer under $400"',
    araBtn: 'Find Prices',
    populerEtiket: 'Popular:',
    ornekler: ['Polymaker PLA', 'PETG under $20', 'Creality K1C', 'Elegoo PLA', '3D Printer under $400'],
    ipucu: 'Paste a link or type any product, brand or budget (e.g. "PETG under $20") to compare live in-stock total prices across verified stores',
    durumBaslik: 'Scanning regional stores…',
    iptalBtn: '✕ Cancel',
    ozetEnUcuz: 'Best Total Price',
    stoktaLabel: 'In Stock',
    tukendiLabel: 'Out of Stock',
    fiyatYokLabel: 'Price on store',
    stlBaslik: 'Drop your 3D model, see <b>part cost</b>',
    stlGizlilik: 'Never leaves your device',
    stlBirakAna: 'Drop an STL / 3MF file here',
    stlBirakAlt: 'Instant local weight, volume &amp; filament estimate — zero server upload',
    stlRozet: 'Instant · Serverless',
    stlDetay: 'Full profit, electricity &amp; depreciation calculator →',
    aracBaslik: 'Global Maker Toolkit',
    kartMaliyetBaslik: 'STL / 3MF Cost Calculator',
    kartMaliyetMetin: 'Calculate filament weight, electricity, machine wear and suggested selling price in USD/EUR/JPY — 100% locally.',
    kartSlicerBaslik: 'UltiMaker Cura &amp; Slicer Plugin',
    kartSlicerMetin: 'Automatically read filament usage right after slicing in Cura, OrcaSlicer, Bambu Studio or PrusaSlicer.',
    kartStoreBaslik: 'Creality Official Store (US)',
    kartStoreMetin: 'Browse K3 Multi-Color, K1C, Ender 3 V3 series and official filaments directly on store.creality.com.',
    araniyor: 'Scanning regional stores…',
    bulunamadi: 'No in-stock matching offer found for this query right now. Try browsing the official store directly:',
    git: 'Visit Store ↗',
    magazaListeBaslik: 'Compared stores in this region',
  },
  fr: {
    market: 'fr',
    currency: 'EUR',
    title: 'Comparateur Prix Imprimantes 3D &amp; Filaments — Baski Hesap',
    desc: 'Comparez en direct les prix TTC en euros (€) chez 39+ fabricants et boutiques françaises &amp; européennes (Creality FR, Phrozen FR, Arianeplast, Francofil, Atome3D, QIDI EU, Geeetech, Elegoo EU, BigShopper FR) avec €/kg réel et filtre budget (ex. PETG sous 20€).',
    rozet: 'Impression 3D &amp; Makers · Stock en direct &amp; prix réels (EUR)',
    h1: 'Trouvez le <b>vrai meilleur prix</b> imprimante 3D &amp; filament',
    alt: 'Plus que le prix affiché — nous comparons stock réel, frais de port et coût au €/kg chez les fabricants et distributeurs français.',
    statMagaza: 'boutiques analysées',
    statBirim: 'En stock + prix €/kg',
    statEslesme: 'Modèle + couleur',
    modOto: 'Automatique',
    modLink: 'Par lien',
    modAd: 'Par nom de produit',
    placeholderOto: 'Collez un lien ou tapez un produit, marque ou budget… ex. "PETG sous 20€", "Arianeplast PLA", "Creality K1C"',
    placeholderLink: 'Collez l’URL d’un produit (store.creality.com/fr, makershop.fr, arianeplast.com…)',
    placeholderAd: 'Tapez un modèle, matériau ou budget… ex. "PETG sous 20€", "PLA Noir 1kg", "Résine 3D"',
    araBtn: 'Trouver les prix',
    populerEtiket: 'Populaires :',
    ornekler: ['Arianeplast PLA', 'PETG sous 20€', 'Polymaker PLA', 'Creality K1C', 'Résine 3D'],
    ipucu: 'Collez un lien ou saisissez un produit, marque ou budget (ex. « PETG sous 20€ ») pour comparer 39+ boutiques françaises &amp; européennes en stock',
    durumBaslik: 'Analyse des boutiques françaises…',
    iptalBtn: '✕ Annuler',
    ozetEnUcuz: 'Meilleur Prix Total',
    stoktaLabel: 'En stock',
    tukendiLabel: 'Rupture',
    fiyatYokLabel: 'Voir boutique',
    stlBaslik: 'Déposez votre modèle 3D, voyez le <b>coût réel</b>',
    stlGizlilik: 'Reste sur votre appareil',
    stlBirakAna: 'Glissez un fichier STL / 3MF ici',
    stlBirakAlt: 'Estimation locale instantanée du poids, du volume et du coût matière sans envoi serveur',
    stlRozet: 'Instantané · Local',
    stlDetay: 'Calculateur complet électricité, usure &amp; marge (€) →',
    aracBaslik: 'Outils Gratuits Impression 3D',
    kartMaliyetBaslik: 'Calculateur de Coût STL / 3MF',
    kartMaliyetMetin: 'Calculez poids, électricité, amortissement et prix de vente en € — 100 % local dans votre navigateur.',
    kartSlicerBaslik: 'Extension UltiMaker Cura &amp; Slicer',
    kartSlicerMetin: 'Obtenez la consommation exacte dès le tranchage sur Cura, OrcaSlicer, Bambu Studio ou PrusaSlicer.',
    kartStoreBaslik: 'Boutique Officielle Creality FR',
    kartStoreMetin: 'Découvrez les imprimantes, plateaux PEI, buses et filaments sur store.creality.com/fr.',
    araniyor: 'Analyse en cours…',
    bulunamadi: 'Aucune offre correspondante en stock pour le moment. Consultez la boutique officielle :',
    git: 'Voir l’offre ↗',
    magazaListeBaslik: 'Boutiques comparées dans cette région',
  },
  ja: {
    market: 'jp',
    currency: 'JPY',
    title: 'Baski Hesap 日本 — 3Dプリンター＆フィラメント実質最安値比較',
    desc: '日本国内の3Dプリンター・フィラメント・レジン専門店（Creality公式、SK本舗、サンステラ、ELEGOO JP等）の在庫と¥/kg単価を一括比較。予算検索（2500円以下・5万円以下）や日本語検索にも対応。',
    rozet: '3Dプリント最安値比較 · リアルタイム在庫＆実質価格 (JPY)',
    h1: '3Dプリンター・フィラメントの<b>実質最安値</b>を比較',
    alt: '表示価格だけでなく在庫状況や¥/kg単価までチェック。日本国内の公式ストア・専門店をリアルタイムに比較します。',
    statMagaza: 'ストアを検索',
    statBirim: '在庫あり + ¥/kg 単価',
    statEslesme: '型番 + カラー一致',
    modOto: '自動判定',
    modLink: 'URLで検索',
    modAd: '商品名で検索',
    placeholderOto: 'URLを貼り付け、または商品名・予算を入力… 例: "PETG 2500円以下", "Polymaker PLA", "Creality K1C"',
    placeholderLink: 'store.creality.com/jp、skhonpo.com、sunstella.co.jp 等の商品URLを入力',
    placeholderAd: '商品名・素材・予算を入力… 例: "PLA フィラメント", "PETG 2500円以下", "ELEGOO レジン"',
    araBtn: '最安値を検索',
    populerEtiket: '人気検索:',
    ornekler: ['PLA フィラメント', 'PETG 2500円以下', 'Polymaker PLA', 'Creality K1C', 'ELEGOO PETG'],
    ipucu: 'URLまたは商品名・予算（例:「PETG 2500円以下」）を入力して国内ストアの在庫と実質価格を比較',
    durumBaslik: '国内ストアを検索中…',
    iptalBtn: '✕ 中止',
    ozetEnUcuz: '実質最安値',
    stoktaLabel: '在庫あり',
    tukendiLabel: '在庫切れ',
    fiyatYokLabel: 'ショップで確認',
    stlBaslik: '3Dモデルをドロップして<b>印刷コスト</b>を試算',
    stlGizlilik: '端末内で完結（アップロードなし）',
    stlBirakAna: 'STL / 3MF ファイルをここにドロップ',
    stlBirakAlt: 'ブラウザ上で瞬時に体積・重量・フィラメント消費量を計算します',
    stlRozet: '即時計算 · ローカル',
    stlDetay: '電気代・償却費・利益率を含む詳細原価計算 →',
    aracBaslik: '無料3Dプリントツール',
    kartMaliyetBaslik: 'STL / 3MF 原価シミュレーター',
    kartMaliyetMetin: 'STL/3MFを読み込んでフィラメント代・電気代・償却費・推奨販売価格を円（¥）で即時計算します。',
    kartSlicerBaslik: 'UltiMaker Cura &amp; スライサープラグイン',
    kartSlicerMetin: 'Cura、OrcaSlicer、Bambu Studio等でのスライス直後に使用グラム数を自動取得します。',
    kartStoreBaslik: 'Creality 公式ストア（日本）',
    kartStoreMetin: 'store.creality.com/jp で3Dプリンター本体や純正ノズル・フィラメントを確認。',
    araniyor: 'ストアを確認中…',
    bulunamadi: '現在一致する在庫オファーが見つかりませんでした。公式ストアをご確認ください:',
    git: 'ショップへ ↗',
    magazaListeBaslik: 'この地域の比較対象ストア',
  },
  ru: {
    market: 'ru',
    currency: 'RUB',
    title: 'Baski Hesap Россия — Реальные лучшие цены на 3D-принтеры и филамент (₽)',
    desc: 'Сравнивайте цены в рублях (₽) на 3D-принтеры, филамент PLA/PETG/TPU/ABS и смолы в 11+ российских магазинах (Ozon, Wildberries, Яндекс Маркет, AliExpress RU, KREMEN, Bestfilament, eSUN RU, Creality RU) с учётом доставки, цены за кг (₽/кг) и фильтра бюджета (напр. PETG до 2000₽).',
    rozet: '3D-печать · Актуальное наличие и реальные цены (RUB)',
    h1: 'Найдите <b>реально лучшую цену</b> на 3D-принтеры и филамент',
    alt: 'Не только ценник на витрине — мы проверяем наличие, условия доставки и стоимость за кг (₽/кг) среди подключённых магазинов региона Россия.',
    statMagaza: 'магазинов подключено',
    statBirim: 'В наличии + цена ₽/кг',
    statEslesme: 'Модель + цвет',
    modOto: 'Авто',
    modLink: 'По ссылке',
    modAd: 'По названию',
    placeholderOto: 'Вставьте ссылку или введите товар, бренд или бюджет… напр. "PETG до 2000₽", "PLA пластик 1кг", "Creality K1C"',
    placeholderLink: 'Вставьте ссылку на товар (Ozon, Wildberries, Яндекс Маркет, KREMEN, Creality RU)…',
    placeholderAd: 'Введите товар, материал или бюджет… напр. "PETG до 2000₽", "PLA Чёрный 1кг", "Bambu Lab A1 Mini"',
    araBtn: 'Найти цены',
    populerEtiket: 'Популярное:',
    ornekler: ['PLA пластик 1кг', 'PETG до 2000₽', 'Creality K1C', 'Bambu Lab A1 Mini', 'Фотополимерная смола'],
    ipucu: 'Вставьте ссылку или введите название, материал или бюджет (напр. «PETG до 2000₽») для сравнения реальных цен с доставкой',
    durumBaslik: 'Сканируем магазины региона…',
    iptalBtn: '✕ Отмена',
    ozetEnUcuz: 'Лучшая итоговая цена',
    stoktaLabel: 'В наличии',
    tukendiLabel: 'Нет в наличии',
    fiyatYokLabel: 'Цена в магазине',
    stlBaslik: 'Перетащите 3D-модель и узнайте <b>себестоимость детали</b>',
    stlGizlilik: 'Файл не покидает устройство',
    stlBirakAna: 'Перетащите файл STL / 3MF сюда',
    stlBirakAlt: 'Мгновенный локальный расчёт веса, объёма и расхода филамента — без загрузки на сервер',
    stlRozet: 'Мгновенно · Локально',
    stlDetay: 'Полный калькулятор электричества, амортизации и наценки (₽) →',
    aracBaslik: 'Бесплатные инструменты 3D-печати',
    kartMaliyetBaslik: 'Калькулятор стоимости STL / 3MF',
    kartMaliyetMetin: 'Рассчитайте вес, расход филамента, электричество, износ принтера и цену продажи в рублях (₽) локально.',
    kartSlicerBaslik: 'Плагин для UltiMaker Cura и слайсеров',
    kartSlicerMetin: 'Автоматически получает расход пластика сразу после нарезки в Cura, OrcaSlicer, Bambu Studio и PrusaSlicer.',
    kartStoreBaslik: 'Официальный магазин Creality',
    kartStoreMetin: 'Смотрите 3D-принтеры, хотэнды, сопла и фирменный филамент Creality.',
    araniyor: 'Проверяем магазины региона…',
    bulunamadi: 'По этому запросу пока нет предложений в наличии. Попробуйте изменить запрос или проверьте позже:',
    git: 'В магазин ↗',
    magazaListeBaslik: 'Сравниваемые магазины региона',
  },
  it: {
    market: 'it',
    currency: 'EUR',
    title: 'Baski Hesap Italia — Trova il Vero Miglior Prezzo su Stampanti 3D e Filamenti (€)',
    desc: 'Confronta i prezzi reali in Euro (€) spedizione inclusa su stampanti 3D, filamenti PLA/PETG/TPU/ABS e resine UV in 14+ negozi italiani ed europei (Amazon.it, eBay.it, 3DJake Italia, idealo.it, Filoprint, Phrozen IT, Polymaker EU, SUNLU IT, Anycubic IT) con classifica €/kg e filtro budget (es. PETG sotto 20€).',
    rozet: 'Stampa 3D · Disponibilità live e prezzi reali (EUR)',
    h1: 'Trova il <b>vero miglior prezzo</b> su stampanti 3D e filamenti',
    alt: 'Non solo il prezzo di listino — verifichiamo disponibilità reale, spese di spedizione e costo unitario €/kg nei negozi collegati in Italia.',
    statMagaza: 'negozi collegati',
    statBirim: 'Disponibile + prezzo €/kg',
    statEslesme: 'Modello + colore',
    modOto: 'Auto',
    modLink: 'Da link',
    modAd: 'Per nome',
    placeholderOto: 'Incolla un link o scrivi prodotto, marca o budget… es. "PETG sotto 20€", "PLA 1kg", "Creality K1C"',
    placeholderLink: 'Incolla l’URL del prodotto (Amazon.it, eBay.it, 3DJake.it, Filoprint, Anycubic IT)…',
    placeholderAd: 'Scrivi prodotto, materiale o budget… es. "PETG sotto 20€", "PLA Nero 1kg", "Bambu Lab A1 Mini"',
    araBtn: 'Trova prezzi',
    populerEtiket: 'Popolari:',
    ornekler: ['Filamento PLA 1kg', 'PETG sotto 20€', 'Creality K1C', 'Bambu Lab A1 Mini', 'Resina UV'],
    ipucu: 'Incolla un link o digita prodotto, materiale o budget (es. «PETG sotto 20€») per confrontare i prezzi reali spedizione inclusa',
    durumBaslik: 'Scansione negozi della regione…',
    iptalBtn: '✕ Annulla',
    ozetEnUcuz: 'Miglior Prezzo Totale',
    stoktaLabel: 'Disponibile',
    tukendiLabel: 'Esaurito',
    fiyatYokLabel: 'Vedi negozio',
    stlBaslik: 'Trascina il modello 3D e scopri il <b>costo del pezzo</b>',
    stlGizlilik: 'Non lascia mai il dispositivo',
    stlBirakAna: 'Trascina qui un file STL / 3MF',
    stlBirakAlt: 'Stima locale istantanea di peso, volume e filamento — zero caricamenti sul server',
    stlRozet: 'Istantaneo · Locale',
    stlDetay: 'Calcolatore completo elettricità, usura e margine (€) →',
    aracBaslik: 'Strumenti Gratuiti per la Stampa 3D',
    kartMaliyetBaslik: 'Calcolatore Costi STL / 3MF',
    kartMaliyetMetin: 'Calcola peso, consumo filamento, elettricità, usura stampante e prezzo di vendita in Euro (€) localmente.',
    kartSlicerBaslik: 'Plugin UltiMaker Cura e Slicer',
    kartSlicerMetin: 'Legge automaticamente il consumo di plastica subito dopo lo slicing in Cura, OrcaSlicer, Bambu Studio o PrusaSlicer.',
    kartStoreBaslik: 'Negozio Ufficiale Creality EU',
    kartStoreMetin: 'Esplora stampanti 3D, hotend, ugelli e filamenti ufficiali Creality.',
    araniyor: 'Verifica negozi in corso…',
    bulunamadi: 'Nessuna offerta disponibile trovata al momento per questa ricerca. Riprova o cambia parole chiave:',
    git: 'Vai al negozio ↗',
    magazaListeBaslik: 'Negozi confrontati in questa regione',
  },
  cn: {
    market: 'cn',
    currency: 'CNY',
    title: 'Baski Hesap 中国 — 3D 打印机与耗材真实含运费最低价对比 (¥)',
    desc: '按人民币（¥）对比 10+ 中国及繁体官方商城与电商平台（拓竹 Bambu Lab、Phrozen 普罗森、eSUN 易生、SUNLU 三绿、Kexcelled、Flashforge、京东、淘宝、天猫、1688）的 3D 打印机、PLA/PETG/TPU/ABS 耗材与光敏树脂含运费真实到手价，支持 ¥/kg 单价排序与预算筛选（如 PETG 80元以内）。',
    rozet: '3D 打印比价 · 实时库存与含运费实价 (CNY)',
    h1: '查找 3D 打印机与耗材的<b>真实最低到手价</b>',
    alt: '不只看商品标价 — 综合核验现货库存、运费与每公斤单价（¥/kg），帮您找到中国区接入店铺的真正低价。',
    statMagaza: '家已接入店铺',
    statBirim: '现货 + ¥/kg 单价',
    statEslesme: '型号 + 颜色匹配',
    modOto: '智能',
    modLink: '按链接',
    modAd: '按名称',
    placeholderOto: '粘贴商品链接，或输入型号、材质、预算… 例如 "PETG 80元以内"、"PLA 1kg"、"Creality K1C"',
    placeholderLink: '粘贴商品链接（拓竹、eSUN、SUNLU、Flashforge、京东、淘宝、1688）…',
    placeholderAd: '输入商品、耗材材质或预算… 例如 "PETG 80元以内"、"PLA 黑色 1kg"、"拓竹 A1 Mini"',
    araBtn: '查找低价',
    populerEtiket: '热门：',
    ornekler: ['PLA 耗材 1kg', 'PETG 80元以内', 'Creality K1C', 'Bambu Lab A1 Mini', '光敏树脂'],
    ipucu: '粘贴链接或输入商品、材质、预算（如“PETG 80元以内”），一键对比含运费真实到手价',
    durumBaslik: '正在扫描地区店铺…',
    iptalBtn: '✕ 取消',
    ozetEnUcuz: '含运费最低价',
    stoktaLabel: '有货',
    tukendiLabel: '缺货',
    fiyatYokLabel: '前往店铺',
    stlBaslik: '拖入 3D 模型文件，秒算<b>单件打印成本</b>',
    stlGizlilik: '文件绝不离开您的设备',
    stlBirakAna: '将 STL / 3MF 文件拖放到此处',
    stlBirakAlt: '浏览器本地即时测算克重、体积与耗材用量 — 绝不上传至服务器',
    stlRozet: '秒算 · 本地解析',
    stlDetay: '含电费、折旧与利润率的完整计算器 (¥) →',
    aracBaslik: '免费 3D 打印创客工具',
    kartMaliyetBaslik: 'STL / 3MF 成本计算器',
    kartMaliyetMetin: '本地测算模型克重、耗材费用、电费、设备折旧与人民币（¥）建议报价。',
    kartSlicerBaslik: 'UltiMaker Cura 与切片插件',
    kartSlicerMetin: '在 Cura、OrcaSlicer、Bambu Studio 或 PrusaSlicer 切片后即时获取耗材单件成本。',
    kartStoreBaslik: 'Creality 创想三维官方商城',
    kartStoreMetin: '浏览官方 3D 打印机、热端、硬化喷嘴与原厂耗材。',
    araniyor: '正在核验店铺报价…',
    bulunamadi: '当前地区暂未找到匹配现货报价，请更换关键词重试：',
    git: '前往店铺 ↗',
    magazaListeBaslik: '当前地区已接入比价店铺',
  },
});

function anaSeoRehberKartHtml(kod) {
  const nav = navYollariGetir(kod);
  const k = {
    en: {
      aria: 'Categories and Frequently Asked Questions',
      baslik: '3D Printer &amp; Filament Categories',
      alt: 'Browse tracked 3D printer, filament, resin &amp; part category pages with shipping included:',
      tum: 'Full Catalog →',
      y: '3D Printer Prices',
      pla: 'PLA &amp; PLA+ Filament',
      petg: 'PETG, TPU &amp; ABS Filament',
      yedek: 'Spare Parts (Nozzle, Hotend, Board)',
      recine: 'UV Resin &amp; Dryers',
      mal: '3D Print Cost Calculator',
      renk: 'Filament Color Matcher',
      sep: 'Smart Basket Optimizer',
      reh: 'Guides &amp; Versus',
      ucuzPla: 'Cheapest PLA ($/kg)',
      vs: 'P1S vs K1C',
      q1: 'Is shipping included in shown prices?',
      a1: 'Yes. For stores with known shipping fees or free-shipping thresholds, delivery costs are automatically factored into the total; stores that calculate shipping only at checkout are clearly marked "+Shipping calculated at checkout".',
      q2: 'How is filament unit price ($/kg) compared?',
      a2: 'Spool weight and resin volume (500 g, 1 kg, 2.5 kg, 1 L) are parsed automatically to rank offers by $/kg and $/L, while sample coils (<400 g) and Pre-owned/Refurbished listings never outrank brand-new 1 kg spools.',
      q3: 'Can I search generic materials, inline budgets (e.g. PETG under $20) or switch US ↔ EU?',
      a3: 'Yes. Under Auto mode you can search generic materials (PETG, PLA), brand+material (Polymaker PETG), or inline budgets like "PETG under $20" and switch between US (USD) and EU (EUR) stores directly in the search box.',
      q4: 'How does the Photo & Palette Filament Color Matcher work?',
      a4: 'Sample any pixel from a reference photo locally in your browser (5×5 averaging) or pick a shade; CIE Lab (CIEDE2000) matches in-stock PLA, PETG, Matte, and Silk spools across US ($) and EU (€) stores sorted by shipping-included price.',
    },
    fr: {
      aria: 'Catégories et Questions Fréquentes',
      baslik: 'Catégories Imprimantes 3D &amp; Filaments',
      alt: 'Parcourez tous nos comparatifs produits et catégories livraison incluse en EUR (€) :',
      tum: 'Catalogue complet →',
      y: 'Prix Imprimantes 3D',
      pla: 'Filament PLA &amp; PLA+',
      petg: 'Filament PETG, TPU &amp; ABS',
      yedek: 'Pièces Détachées (Buses, Hotends)',
      recine: 'Résine UV &amp; Séchoirs',
      mal: 'Calculateur de Coût STL',
      renk: 'Nuancier &amp; Couleurs Filament',
      sep: 'Panier Intelligent',
      reh: 'Guides &amp; Comparatifs',
      ucuzPla: 'PLA le moins cher (€/kg)',
      vs: 'P1S vs K1C',
      q1: 'Les frais de livraison sont-ils inclus dans les prix ?',
      a1: 'Oui. Dès que les frais ou seuils de gratuité sont connus, la livraison est intégrée au total ; les boutiques qui calculent le port uniquement au panier affichent clairement « +Frais de port calculés au panier ».',
      q2: 'Comment le prix au kilo (€/kg) et l’état neuf sont-ils classés ?',
      a2: 'Le poids net ou volume (500 g, 1 kg, 2,5 kg, 1 L) est extrait automatiquement pour classer les offres par €/kg et €/L, et les échantillons (<400 g) ou articles reconditionnés sont isolés des bobines neuves 1 kg.',
      q3: 'Puis-je chercher par matériau, marque+matériau ou budget (ex. PETG sous 20€) ?',
      a3: 'Oui. La recherche compare plus de 35 boutiques françaises et européennes en EUR avec prise en charge des accents (résine), décimales (1,75 mm) et budgets directs comme « PETG sous 20€ » ou « Arianeplast PLA ».',
      q4: 'Comment fonctionne le Nuancier & Sélecteur de couleur filament ?',
      a4: 'Importez une photo dans votre navigateur pour prélever une teinte à la pipette ou choisissez un fini (Mat, Soie, Marbre) : les bobines en stock en France et en Europe sont classées par proximité CIEDE2000 et prix livré.',
    },
    ja: {
      aria: 'カテゴリーとよくある質問',
      baslik: '3Dプリンター・フィラメント カテゴリー',
      alt: '送料込みの実勢価格を追跡している製品カテゴリー・購入ガイドをご覧ください:',
      tum: '製品カタログ一覧 →',
      y: '3Dプリンター価格',
      pla: 'PLA・PLA+ フィラメント',
      petg: 'PETG・TPU・ABS フィラメント',
      yedek: '交換パーツ（ノズル・ホットエンド）',
      recine: 'UVレジン＆乾燥機',
      mal: '3Dプリント原価計算',
      renk: 'フィラメント色合わせ',
      sep: 'スマートカート＆送料最適化',
      reh: '比較ガイド＆記事一覧',
      ucuzPla: '最安PLA (¥/kg)',
      vs: 'P1S vs K1C',
      q1: '表示価格に送料は含まれていますか？',
      a1: 'はい。送料や送料無料ラインが公開されているストアでは送料込みの実質総額を計算して比較し、レジ計算のみ対応のストアには「レジ計算（送料別途）」と明記しています。',
      q2: 'フィラメントのkg単価（¥/kg）や中古品・サンプルはどう扱われますか？',
      a2: '商品名から容量（500g・1kg・2.5kg・1L等）を自動判別し ¥/kg・¥/L で正規化します。50g〜250gの小容量サンプルや中古・訳あり品が1kg新品の最安順位を歪めないよう分離して評価します。',
      q3: '日本語（カタカナ）や「2500円以下」などの予算指定で検索できますか？',
      a3: 'はい。「PLAフィラメント」「レジン」「エレグー」などの日本語表記に加え、「PETG 2500円以下」「3Dプリンター 5万円以下」といった予算条件を直接入力して国内ストアの在庫品を絞り込めます。',
      q4: '写真スポイトで近い色のフィラメントを探すには？',
      a4: '「フィラメント色・質感マッチャー」で写真を読み込みタップするだけで、CIE Lab（CIEDE2000）色差により在庫のあるPLA・PETG・マット・シルク等を送料込み最安値順に表示し、4色AMSパレットをスマートカートへ送れます。',
    },
    ru: {
      aria: 'Категории и частые вопросы',
      baslik: 'Категории 3D-принтеров и филамента',
      alt: 'Просматривайте отслеживаемые категории 3D-принтеров, филамента, смол и запчастей в рублях (₽):',
      tum: 'Весь каталог →',
      y: 'Цены на 3D-принтеры',
      pla: 'PLA и PLA+ филамент',
      petg: 'PETG, TPU и ABS филамент',
      yedek: 'Запчасти (сопла, хотэнды)',
      recine: 'UV-смолы и сушилки',
      mal: 'Калькулятор себестоимости 3D',
      renk: 'Подбор цвета филамента',
      sep: 'Умная корзина',
      reh: 'Гайды и сравнения',
      ucuzPla: 'Дешёвый PLA (₽/кг)',
      vs: 'P1S vs K1C',
      q1: 'Учитывается ли доставка в итоговой цене?',
      a1: 'Да. Если для магазина известны тариф доставки или порог бесплатной доставки, система автоматически включает их в итог; иначе отображается пометка о расчёте при оформлении.',
      q2: 'Как сравнивается цена за килограмм (₽/кг) и отсеиваются пробники?',
      a2: 'Вес катушки и объём смолы (500 г, 1 кг, 2,5 кг, 1 л) распознаются автоматически для ранжирования по ₽/кг и ₽/л, а пробники (<400 г) и б/у товары не смешиваются с новыми катушками 1 кг.',
      q3: 'Можно ли искать по материалу и бюджету (например, «PETG до 2000₽»)?',
      a3: 'Да. В режиме «Авто» можно искать материалы (PLA, PETG, TPU, ABS), бренд + материал или указывать бюджет прямо в запросе — например, «PETG до 2000₽» или «3D-принтер до 40000₽».',
      q4: 'Как работает подбор цвета филамента по фото и палитре?',
      a4: 'Загрузите референсное фото локально в браузер и возьмите цвет пипеткой (усреднение 5×5) или выберите готовый оттенок: алгоритм CIE Lab (CIEDE2000) подберёт ближайшие PLA, PETG, Matte и Silk катушки и отсортирует их по цене с доставкой.',
    },
    it: {
      aria: 'Categorie e domande frequenti',
      baslik: 'Categorie Stampanti 3D e Filamenti',
      alt: 'Esplora le categorie monitorate di stampanti 3D, filamenti, resine e ricambi in Euro (€):',
      tum: 'Catalogo completo →',
      y: 'Prezzi Stampanti 3D',
      pla: 'Filamenti PLA e PLA+',
      petg: 'Filamenti PETG, TPU e ABS',
      yedek: 'Ricambi (ugelli, hotend)',
      recine: 'Resine UV ed Essiccatori',
      mal: 'Calcolatore Costi Stampa 3D',
      renk: 'Abbina Colore Filamento',
      sep: 'Carrello Intelligente',
      reh: 'Guide e Confronti',
      ucuzPla: 'PLA più conveniente (€/kg)',
      vs: 'P1S vs K1C',
      q1: 'La spedizione è inclusa nei prezzi mostrati?',
      a1: 'Sì. Quando tariffe o soglie di spedizione gratuita del negozio sono note, il totale le include automaticamente; altrimenti è chiaramente indicato il calcolo al carrello.',
      q2: 'Come viene confrontato il prezzo al chilo (€/kg) e gestiti i campioni?',
      a2: 'Peso della bobina e volume resina (500 g, 1 kg, 2,5 kg, 1 L) sono normalizzati automaticamente in €/kg e €/L, mentre campioni (<400 g) e usati non alterano la classifica delle bobine nuove da 1 kg.',
      q3: 'Posso cercare per materiale e budget (es. «PETG sotto 20€»)?',
      a3: 'Sì. In modalità Auto puoi cercare materiali (PLA, PETG, TPU, ABS), marca + materiale o indicare direttamente un budget come «PETG sotto 20€» o «Stampante 3D sotto 400€».',
      q4: 'Come funziona l’Abbina Colore Filamento da foto e palette?',
      a4: 'Carica una foto localmente nel browser, preleva una tinta con il contagocce (media 5×5) o scegli dalla palette: CIE Lab (CIEDE2000) trova le bobine PLA, PETG, Matte e Silk più vicine per prezzo spedizione inclusa.',
    },
    cn: {
      aria: '商品分类与常见问题',
      baslik: '3D 打印机与耗材分类',
      alt: '按分类浏览人民币（¥）3D 打印机、PLA/PETG 耗材、光敏树脂与配件行情：',
      tum: '查看全部目录 →',
      y: '3D 打印机价格',
      pla: 'PLA 与 PLA+ 耗材',
      petg: 'PETG / TPU / ABS 耗材',
      yedek: '喷嘴与热端配件',
      recine: '光敏树脂与烘干箱',
      mal: '3D 打印成本计算器',
      renk: '耗材颜色匹配器',
      sep: '智能凑单购物车',
      reh: '选购指南与横评',
      ucuzPla: '高性价比 PLA (¥/kg)',
      vs: 'P1S vs K1C',
      q1: '展示价格包含运费吗？',
      a1: '是的。对于已公布运费或包邮门槛的店铺，系统自动计入真实到手总价；按地址结算的店铺也会明确标注。',
      q2: '如何折算每公斤单价（¥/kg）并过滤小样？',
      a2: '自动识别 500g、1kg、2.5kg、1L 等规格并换算为 ¥/kg 或 ¥/L，同时隔离 400g 以下体验装与二手设备，确保 1kg 正装排名公正。',
      q3: '支持按材质和预算直接搜索吗（如“PETG 80元以内”）？',
      a3: '支持。在智能模式下可直接搜索材质（PLA、PETG、TPU、ABS）、品牌+材质或中文预算条件（如“PETG 80元以内”）。',
      q4: '图片吸管与色板选色匹配器如何使用？',
      a4: '在本地浏览器上传参考图用吸管取色（5×5 像素均值）或从色板选色，CIE Lab（CIEDE2000）算法自动找出最接近的 PLA/PETG/哑光/丝绸现货卷材并按到手价排序。',
    },
  }[kod];
  const bilgiMetni = {
    en: 'Comparing filament and 3D printer prices purely by product card tags is misleading because single-spool ground shipping ($6–$15) and multi-spool free-shipping thresholds ($35–$79) dramatically change delivered totals. Baski Hesap parses package weight (250 g, 500 g, 1 kg, 2 kg) into true $/kg unit rates across verified regional storefronts while checking live variant stock, voltage compatibility, and client-side STL/3MF print economics.',
    fr: 'Comparer le prix d’une bobine uniquement sur l’étiquette produit fausse souvent le calcul réel, car les frais de port (5 € à 12 €) et les seuils de livraison offerte (39 € à 89 €) pèsent fortement sur un achat de 1 à 2 kg. Baski Hesap normalise chaque annonce en €/kg livré tout en vérifiant la disponibilité réelle des variantes et le coût complet de vos impressions STL/3MF.',
    ja: 'フィラメントや3Dプリンターの価格は本体表示だけでは比較できません。単品購入時の送料（¥500〜¥1,200）や送料無料ライン、500g・1kgなどの容量差を含めた実質「¥/kg」で比較することが重要です。Baski Hesapは国内正規ストア・公式ショップの実在庫と送料を自動計算し、STL/3MF原価計算や色マッチングまで一括で提供します。',
    ru: 'Сравнивать филамент и 3D-принтеры только по цене на карточке некорректно: доставка одного-двух килограммов, пороги бесплатной доставки и нестандартная фасовка (500 г / 750 г / 1 кг) сильно меняют итоговую стоимость килограмма. Baski Hesap пересчитывает цену за реальный кг с учётом доставки, наличия нужного цвета и себестоимости моделей STL/3MF.',
    it: 'Confrontare filamenti e stampanti 3D solo dal prezzo di listino è fuorviante perché spese di spedizione, soglie per la consegna gratuita e formati da 500 g, 750 g o 1 kg cambiano il costo reale al chilogrammo. Baski Hesap normalizza tutte le offerte dei negozi italiani ed europei in €/kg effettivo e verifica disponibilità, costi STL/3MF e corrispondenze colore.',
    cn: '选购 3D 打印耗材和整机时，仅看商品标价容易忽略单卷运费、满额包邮门槛以及 250g/1kg/2kg 规格差异。Baski Hesap 实时汇总官方商城与开放渠道的含运费实际到手价及每公斤单价，并提供免上传浏览器的 STL/3MF 成本精算与 CIE Lab 耗材找色工具。',
  }[kod];
  return `<section class="seo-rehber-kart" aria-label="${htmlKacis(k.aria)}">
      <div class="seo-rehber-ust">
        <div>
          <h2 class="bolum-baslik" style="margin:0 0 6px">${k.baslik}</h2>
          <p class="ipucu" style="margin:0">${k.alt}</p>
        </div>
        <a class="seo-tum-link" href="${htmlKacis(nav.katalog)}">${k.tum}</a>
      </div>
      <div class="seo-rehber-baglar">
        <a href="${htmlKacis(kategoriYoluGetir('3d-yazici', kod))}">${k.y}</a>
        <a href="${htmlKacis(kategoriYoluGetir('pla-filament', kod))}">${k.pla}</a>
        <a href="${htmlKacis(kategoriYoluGetir('petg-tpu-filament', kod))}">${k.petg}</a>
        <a href="${htmlKacis(kategoriYoluGetir('3d-yazici-yedek-parca', kod))}">${k.yedek}</a>
        <a href="${htmlKacis(kategoriYoluGetir('recine-ve-sarf', kod))}">${k.recine}</a>
        <a href="${htmlKacis(nav.renk)}">${k.renk}</a>
        <a href="${htmlKacis(nav.maliyet)}">${k.mal}</a>
        <a href="${htmlKacis(nav.sepet)}">${k.sep}</a>
        <a href="${htmlKacis(nav.rehber)}">${k.reh}</a>
        <a href="${htmlKacis(nav.rehber)}#guide-pla">${k.ucuzPla}</a>
        <a href="${htmlKacis(nav.rehber)}#vs-p1s-k1c">${k.vs}</a>
      </div>
      ${bilgiMetni ? `<p class="seo-aciklama-metin" style="margin:12px 0 16px;font-size:14px;line-height:1.68;color:var(--gri-metin)">${htmlKacis(bilgiMetni)}</p>` : ''}
      <div class="seo-sss">
        <details>
          <summary>${htmlKacis(k.q1)}</summary>
          <p>${htmlKacis(k.a1)}</p>
        </details>
        <details>
          <summary>${htmlKacis(k.q2)}</summary>
          <p>${htmlKacis(k.a2)}</p>
        </details>
        <details>
          <summary>${htmlKacis(k.q3)}</summary>
          <p>${htmlKacis(k.a3)}</p>
        </details>
        <details>
          <summary>${htmlKacis(k.q4)}</summary>
          <p>${htmlKacis(k.a4)}</p>
        </details>
      </div>
    </section>`;
}

const ANA_BOLUM_KOPYA = Object.freeze({
  en: {
    vitrinBaslik: 'Live Filament &amp; 3D Printer Deals',
    vitrinAlt: 'Latest in-stock low prices tracked regionally',
    vitrinKatalog: 'Full Catalog',
    vitrinFirsat: 'Deals',
    vitrinYenileAria: 'Refresh deals board',
    vitrinYenileTitle: 'Refresh',
    vitrinKatAria: 'Deal categories',
    vitrinHepsi: 'All',
    vitrinFilament: 'Filament',
    vitrinYazici: '3D Printers',
    vitrinParca: 'Parts &amp; Resin',
    vitrinBosBaslik: 'No regional deals cached yet.',
    vitrinBosAlt: 'Once regional scanning completes, the lowest in-stock prices appear here.',
    vitrinDipnot: 'Prices come from the latest regional scan',
    sepetBaslik: 'Split your basket — pay less',
    sepetAciklama: 'Paste 2–10 product links. Our engine checks each item across stores, <b>calculates shipping thresholds</b>, and builds three scenarios: single-store convenience, smart split basket, and maximum savings.',
    sepetIpucu: 'Each product is scanned individually: 2 items ≈ 2–4 min, 5 items ≈ 8–10 min. Track progress below or cancel anytime.',
    sepetPh: 'One product link per line\nhttps://www.amazon.com/...\nhttps://us.store.bambulab.com/...',
    sepetBtn: 'Optimize basket',
    sepetHizliTitle: 'Fast mode checks ~30 top stores; disable to scan all stores in this region.',
    sepetHizliEtiket: 'Fast mode (30 sites)',
    sepetSayac: '0/10 items',
    sepetDurumBaslik: 'Calculating basket…',
    sepetSonucBaslik: 'Basket scenarios',
    sepetKuponBaslik: 'Matching coupons',
    sepetKuponAlt: 'Copy code in one click and paste at checkout',
    sepetPaylasBaslik: 'Share basket',
    sepetPaylasAlt: 'Send list via WhatsApp or create a shareable link',
    sepetWaBtn: 'Share via WhatsApp',
    sepetLinkBtn: 'Create Share Link',
    sepetKopyaBtn: 'Copy Link',
    sepetNot: 'Prices reflect item totals before shipping; each scenario calculates the store free-shipping threshold separately. Coupon discounts appear in the panel above.',
    tarayiciBaslik: 'In-store? Scan the barcode',
    tarayiciAciklama: 'Point your camera at the product barcode (EAN-13/UPC) to check live online prices in seconds. Enter the shelf price to see <b>how much you save</b>.',
    sekmeBarkod: 'Scan barcode',
    sekmeGorsel: 'Search by photo',
    sekmeElle: 'Enter barcode',
    kameraBaslat: 'Start camera',
    kameraDurdur: 'Stop camera',
    rafEtiket: 'Shelf price ($):',
    rafPh: 'e.g. 24.99',
    kameraNot: 'Camera permission required. Must run over HTTPS or localhost.',
    gorselSecHtml: '<b>Take a photo</b>, drag &amp; drop, or paste with <kbd>Ctrl</kbd>+<kbd>V</kbd>',
    gorselAltIpucu: '3D part, hotend, nozzle, stepper motor, or filament spool (max 4 MB)',
    gorselBirak: 'Drop photo here',
    gorselOnizlemeAlt: 'Selected part photo',
    gorselIpucuEtiket: 'Hint (optional):',
    gorselIpucuPh: 'e.g. Bambu P1S hotend 0.4mm, Polymaker PLA black',
    gorselAraBtn: 'Search by photo',
    ellePh: '6938936709664',
    elleAraBtn: 'Search',
    elleIpucu: 'Barcodes are on the back/bottom of the box (usually 12–13 digits). Enter manually if you cannot use the camera.',
    barkodDurum: 'Searching barcode…',
    gorselDurum: 'Analyzing photo…',
    gecmisBaslik: 'Recent searches',
    altNavAria: 'Quick navigation',
    altAra: 'Search &amp; Compare',
    altBorsa: 'Live Deals',
    altBorsaAria: 'Daily lowest prices — live deals board',
    altAlarm: 'Price Alerts',
    altAlarmAria: 'My price alerts — tracked products',
    altTercih: 'Preferences',
    modalKapatAria: 'Close',
    fisRozet: '3D Print Quote Receipt',
    fisKapatAria: 'Close quote receipt',
    fisBaslik: '3D Print Cost &amp; Quote Summary',
    fisModel: 'Model:',
    fisEbat: 'Dimensions:',
    fisGramaj: 'Weight:',
    fisMalzeme: 'Material:',
    fisSure: 'Est. Time:',
    fisFilament: 'Filament Cost:',
    fisElektrik: 'Electricity Cost:',
    fisAmortisman: 'Printer Depreciation:',
    fisNet: 'Net Production Cost:',
    fisOnerilen: 'Recommended Selling Price',
    fisKarNot: 'Includes workshop profit margin',
    fisDipnot: 'Price Verification: <b>Baskı Hesap</b> · live multi-store radar',
    fisWa: 'Send via WhatsApp',
    fisKopyala: 'Copy Receipt',
    fisYazdir: 'Print / PDF',
    oneriBaslik: 'Recommended models for you',
    oneriDurdur: 'Stop &amp; Show Found',
    sifirdanTara: '↻ Fresh Rescan',
    dogrulama: 'Just verified live across regional stores',
    nedenUcuz: 'Why Is It Cheaper (Price Analysis)',
    birimBaslik: 'Price per kilogram',
    muadilBaslik: 'Alternative product suggestions',
    muadilBtn: 'Search alternatives',
    trendBaslik: '30-Day Price Trend &amp; Discount Analysis',
    trendAlt: 'Price fluctuations and market analytics',
    trendRozet: 'At Lowest Level',
    trendDusuk: '30-Day Low',
    trendDusukAlt: 'Market floor',
    trendOrt: '30-Day Average',
    trendYuksek: '30-Day High',
    trendYuksekAlt: 'Market ceiling',
    trendIndirim: 'Discount Rate',
    trendIndirimAlt: 'Vs. 30-day average',
    filtreEtiket: 'Filter:',
    filtreTumu: 'All',
    filtreStokta: 'In Stock',
    filtreYok: 'Out of Stock',
    filtreKargo: 'Free Shipping',
    filtreResmi: 'Official Store',
    filtreTaksit: '0% APR Installments',
    filtreBirim: 'Lowest $/kg',
    lejant1: '<span class="ok-isaret">✓</span> <b>Real price</b> = list price − universal discounts + shipping',
    lejant2: '<span class="uyari-isaret">!</span> <b>Conditional promos</b> (app / card / membership) are excluded',
    lejant3: '<span class="uyari-isaret">•</span> Shipping: known rates &amp; free-shipping thresholds are factored in',
    lejant4: '<span class="uyari-isaret">•</span> Different colors are excluded from the lowest-price comparison',
    tabloOzet: 'Summary table (store, item, color, stock, total, promos, shipping, requests)',
    thSite: 'Store', thUrun: 'Found Item', thRenk: 'Color', thStok: 'Stock', thToplam: 'Total (incl. shipping)', thKamp: 'Promos', thKargo: 'Shipping', thIstek: 'Req',
    alarmBaslik: 'Set a price alert',
    alarmHedef: 'Target price ($):',
    alarmPh: 'e.g. 25.00',
    alarmBtn: 'Track this product',
    alarmIpucu: 'Configure notification email or Telegram in Alerts.',
    pushBtn: 'Send Alert to This Device',
    stlDoluluk: 'Infill',
    stlMalzeme: 'Material',
    stlEbatKucuk: 'size (mm)',
    stlHacimKucuk: 'volume',
    stlGramKucuk: 'filament',
    stlCta: 'Buy This Filament →',
    stlTeklif: 'Generate Print Quote',
    sponsorRozet: 'Featured Deal of the Week',
    sponsorCta: 'View Deal',
  },
  fr: {
    vitrinBaslik: 'Offres Filaments &amp; Imprimantes 3D en Direct',
    vitrinAlt: 'Derniers prix bas en stock relevés en Europe',
    vitrinKatalog: 'Catalogue complet',
    vitrinFirsat: 'Bons plans',
    vitrinYenileAria: 'Actualiser les offres',
    vitrinYenileTitle: 'Actualiser',
    vitrinKatAria: 'Catégories d’offres',
    vitrinHepsi: 'Tout',
    vitrinFilament: 'Filaments',
    vitrinYazici: 'Imprimantes 3D',
    vitrinParca: 'Pièces &amp; Résine',
    vitrinBosBaslik: 'Aucune offre régionale en cache pour l’instant.',
    vitrinBosAlt: 'Les meilleurs prix en stock apparaîtront ici dès la fin de l’analyse régionale.',
    vitrinDipnot: 'Prix issus de la dernière analyse régionale',
    sepetBaslik: 'Divisez votre panier — payez moins',
    sepetAciklama: 'Ajoutez 2 à 10 liens produits. Le moteur compare chaque article, <b>calcule les seuils de port gratuit</b> et propose trois scénarios : boutique unique, panier divisé intelligent et économie maximale.',
    sepetIpucu: 'Chaque article est vérifié séparément : 2 articles ≈ 2–4 min, 5 articles ≈ 8–10 min. Suivez l’avancement ou annulez à tout moment.',
    sepetPh: 'Une URL produit par ligne\nhttps://www.amazon.fr/...\nhttps://eu.store.bambulab.com/...',
    sepetBtn: 'Optimiser le panier',
    sepetHizliTitle: 'Le mode rapide vérifie ~30 boutiques phares ; désactivez pour analyser toute la région.',
    sepetHizliEtiket: 'Mode rapide (30 sites)',
    sepetSayac: '0/10 produits',
    sepetDurumBaslik: 'Calcul du panier…',
    sepetSonucBaslik: 'Scénarios de panier',
    sepetKuponBaslik: 'Codes promo compatibles',
    sepetKuponAlt: 'Copiez le code en un clic et collez-le au paiement',
    sepetPaylasBaslik: 'Partager le panier',
    sepetPaylasAlt: 'Envoyez la liste sur WhatsApp ou créez un lien public',
    sepetWaBtn: 'Partager sur WhatsApp',
    sepetLinkBtn: 'Créer un lien de partage',
    sepetKopyaBtn: 'Copier le lien',
    sepetNot: 'Prix hors frais de port ; chaque scénario calcule le seuil de livraison gratuite de chaque boutique séparément. Les codes promo sont affichés à part.',
    tarayiciBaslik: 'En magasin ? Scannez le code-barres',
    tarayiciAciklama: 'Visez le code-barres (EAN-13/UPC) avec votre caméra pour voir le prix en ligne en quelques secondes. Indiquez le prix en rayon pour calculer <b>vos économies</b>.',
    sekmeBarkod: 'Scanner code-barres',
    sekmeGorsel: 'Chercher par photo',
    sekmeElle: 'Saisir le code',
    kameraBaslat: 'Activer la caméra',
    kameraDurdur: 'Arrêter la caméra',
    rafEtiket: 'Prix rayon (€) :',
    rafPh: 'ex. 24,90',
    kameraNot: 'Autorisation caméra requise. Doit fonctionner en HTTPS ou localhost.',
    gorselSecHtml: '<b>Prenez une photo</b>, glissez-déposez ou collez avec <kbd>Ctrl</kbd>+<kbd>V</kbd>',
    gorselAltIpucu: 'Pièce 3D, buse, hotend, moteur pas à pas ou bobine de filament (max 4 Mo)',
    gorselBirak: 'Déposez la photo ici',
    gorselOnizlemeAlt: 'Photo sélectionnée',
    gorselIpucuEtiket: 'Indice (facultatif) :',
    gorselIpucuPh: 'ex. Buse Bambulab 0.4mm, Polymaker PLA noir',
    gorselAraBtn: 'Rechercher par photo',
    ellePh: '6938936709664',
    elleAraBtn: 'Rechercher',
    elleIpucu: 'Le code-barres figure au dos/dessous de la boîte (souvent 13 chiffres). Saisissez-le si vous n’utilisez pas la caméra.',
    barkodDurum: 'Recherche du code-barres…',
    gorselDurum: 'Analyse de l’image…',
    gecmisBaslik: 'Recherches récentes',
    altNavAria: 'Navigation rapide',
    altAra: 'Rechercher &amp; Comparer',
    altBorsa: 'Bons plans',
    altBorsaAria: 'Meilleurs prix du jour — offres en direct',
    altAlarm: 'Mes alertes',
    altAlarmAria: 'Mes alertes prix — produits suivis',
    altTercih: 'Préférences',
    modalKapatAria: 'Fermer',
    fisRozet: 'Devis d’impression 3D',
    fisKapatAria: 'Fermer le devis',
    fisBaslik: 'Résumé Coût &amp; Devis 3D',
    fisModel: 'Modèle :',
    fisEbat: 'Dimensions :',
    fisGramaj: 'Masse :',
    fisMalzeme: 'Matériau :',
    fisSure: 'Durée est. :',
    fisFilament: 'Coût filament :',
    fisElektrik: 'Électricité :',
    fisAmortisman: 'Amortissement :',
    fisNet: 'Coût de revient net :',
    fisOnerilen: 'Prix de vente recommandé',
    fisKarNot: 'Inclut la marge de l’atelier',
    fisDipnot: 'Vérification : <b>Baskı Hesap</b> · radar boutiques Europe',
    fisWa: 'Envoyer sur WhatsApp',
    fisKopyala: 'Copier le devis',
    fisYazdir: 'Imprimer / PDF',
    oneriBaslik: 'Modèles recommandés pour vous',
    oneriDurdur: 'Arrêter &amp; Afficher',
    sifirdanTara: '↻ Nouvelle analyse',
    dogrulama: 'Vérifié en direct auprès des boutiques européennes',
    nedenUcuz: 'Pourquoi est-ce moins cher (Analyse)',
    birimBaslik: 'Prix au kilogramme',
    muadilBaslik: 'Alternatives en stock',
    muadilBtn: 'Chercher des alternatives',
    trendBaslik: 'Tendance sur 30 jours &amp; Analyse',
    trendAlt: 'Variations de prix et historique du marché',
    trendRozet: 'Au plus bas',
    trendDusuk: 'Plus bas (30j)',
    trendDusukAlt: 'Plancher du marché',
    trendOrt: 'Moyenne (30j)',
    trendYuksek: 'Plus haut (30j)',
    trendYuksekAlt: 'Plafond du marché',
    trendIndirim: 'Remise',
    trendIndirimAlt: 'Par rapport à la moyenne',
    filtreEtiket: 'Filtrer :',
    filtreTumu: 'Tout',
    filtreStokta: 'En stock',
    filtreYok: 'Rupture',
    filtreKargo: 'Port gratuit',
    filtreResmi: 'Boutique officielle',
    filtreTaksit: 'Paiement sans frais',
    filtreBirim: '€/kg le moins cher',
    lejant1: '<span class="ok-isaret">✓</span> <b>Prix réel</b> = prix affiché − remises publiques + livraison',
    lejant2: '<span class="uyari-isaret">!</span> <b>Offres conditionnelles</b> (appli / carte / membre) exclues',
    lejant3: '<span class="uyari-isaret">•</span> Livraison : tarifs connus et seuils de gratuité intégrés au total',
    lejant4: '<span class="uyari-isaret">•</span> Les coloris différents sont exclus de la comparaison directe',
    tabloOzet: 'Tableau récapitulatif (boutique, article, couleur, stock, total, promos, livraison, req.)',
    thSite: 'Boutique', thUrun: 'Article trouvé', thRenk: 'Couleur', thStok: 'Stock', thToplam: 'Total (port inclus)', thKamp: 'Promos', thKargo: 'Livraison', thIstek: 'Req',
    alarmBaslik: 'Créer une alerte prix',
    alarmHedef: 'Prix cible (€) :',
    alarmPh: 'ex. 24,00',
    alarmBtn: 'Suivre ce produit',
    alarmIpucu: 'Configurez votre e-mail ou Telegram dans Alertes.',
    pushBtn: 'Recevoir une alerte sur cet appareil',
    stlDoluluk: 'Remplissage',
    stlMalzeme: 'Matériau',
    stlEbatKucuk: 'taille (mm)',
    stlHacimKucuk: 'volume',
    stlGramKucuk: 'filament',
    stlCta: 'Acheter ce filament →',
    stlTeklif: 'Générer un devis',
    sponsorRozet: 'Offre sponsorisée de la semaine',
    sponsorCta: 'Voir l’offre',
  },
  ja: {
    vitrinBaslik: 'ライブ 3Dプリンター・フィラメント特価ボード',
    vitrinAlt: '日本向けストアで追跡中の最安値速報',
    vitrinKatalog: 'カタログ一覧',
    vitrinFirsat: '特価情報',
    vitrinYenileAria: '特価ボードを更新',
    vitrinYenileTitle: '更新',
    vitrinKatAria: '特価カテゴリ',
    vitrinHepsi: 'すべて',
    vitrinFilament: 'フィラメント',
    vitrinYazici: '3Dプリンター',
    vitrinParca: 'パーツ・レジン',
    vitrinBosBaslik: 'この地域の特価キャッシュはまだありません。',
    vitrinBosAlt: '地域スキャンが完了すると在庫ありの最安値がここに表示されます。',
    vitrinDipnot: '最新の地域スキャン結果に基づく価格です',
    sepetBaslik: '複数ショップ分割で最安購入',
    sepetAciklama: '2〜10件の商品リンクを入力。各ショップの価格と<b>送料無料ライン</b>を計算し、1店舗まとめ・分割購入・最安プランを比較します。',
    sepetIpucu: '商品ごとにライブ検索します（2件≈2〜4分、5件≈8〜10分）。進行状況は下に表示され、いつでも中断できます。',
    sepetPh: '1行に1つの商品URL\nhttps://www.amazon.co.jp/...\nhttps://jp.store.bambulab.com/...',
    sepetBtn: 'カート最適化',
    sepetHizliTitle: '高速モードは主要ショップを優先スキャンします。オフにすると地域の全店舗を検索します。',
    sepetHizliEtiket: '高速モード (主要店舗)',
    sepetSayac: '0/10 件',
    sepetDurumBaslik: 'カートを計算中…',
    sepetSonucBaslik: 'カート購入プラン',
    sepetKuponBaslik: '利用可能なクーポン',
    sepetKuponAlt: 'ワンクリックでコピーして決済画面で入力',
    sepetPaylasBaslik: 'カートを共有',
    sepetPaylasAlt: 'WhatsAppで送信または共有リンクを作成',
    sepetWaBtn: 'WhatsAppで共有',
    sepetLinkBtn: '共有リンクを作成',
    sepetKopyaBtn: 'リンクをコピー',
    sepetNot: '価格は送料込み条件計算前の商品合計です。送料無料ラインは各プランで自動計算され、クーポン割引は別枠で表示されます。',
    tarayiciBaslik: '店頭でお買い物中？バーコードをスキャン',
    tarayiciAciklama: 'パッケージのバーコード（JAN/EAN/UPC）をカメラにかざすと数秒でネット最安値を表示。店頭価格を入力すると<b>節約額</b>も計算できます。',
    sekmeBarkod: 'バーコードスキャン',
    sekmeGorsel: '写真から検索',
    sekmeElle: 'コード手入力',
    kameraBaslat: 'カメラを起動',
    kameraDurdur: 'カメラを停止',
    rafEtiket: '店頭価格 (¥):',
    rafPh: '例: 3980',
    kameraNot: 'カメラの許可が必要です。HTTPS または localhost で動作します。',
    gorselSecHtml: '<b>写真を撮影</b>、ドラッグ＆ドロップ、または <kbd>Ctrl</kbd>+<kbd>V</kbd> で貼り付け',
    gorselAltIpucu: '3Dパーツ・ホットエンド・ノズル・ステッピングモーター・スプール等（最大4MB）',
    gorselBirak: 'ここに写真をドロップ',
    gorselOnizlemeAlt: '選択した写真',
    gorselIpucuEtiket: 'ヒント (任意):',
    gorselIpucuPh: '例: Bambu P1S ノズル 0.4mm, PLA ブラック',
    gorselAraBtn: '写真から検索',
    ellePh: '6938936709664',
    elleAraBtn: '検索',
    elleIpucu: '箱の裏面・底面の12〜13桁のバーコード番号を入力してください。',
    barkodDurum: 'バーコードを検索中…',
    gorselDurum: '画像を解析中…',
    gecmisBaslik: '最近の検索',
    altNavAria: 'クイックナビ',
    altAra: '検索・比較',
    altBorsa: 'ライブ特価',
    altBorsaAria: '本日の最安値ボード',
    altAlarm: '価格アラート',
    altAlarmAria: '追跡中の価格アラート',
    altTercih: '設定',
    modalKapatAria: '閉じる',
    fisRozet: '3Dプリントお見積書',
    fisKapatAria: '見積書を閉じる',
    fisBaslik: '3Dプリント原価・お見積り概要',
    fisModel: 'モデル:',
    fisEbat: 'サイズ:',
    fisGramaj: '重量:',
    fisMalzeme: '素材:',
    fisSure: '予想時間:',
    fisFilament: 'フィラメント代:',
    fisElektrik: '電気代:',
    fisAmortisman: '機体償却費:',
    fisNet: '製造原価合計:',
    fisOnerilen: '推奨販売価格',
    fisKarNot: '工房マージン込み',
    fisDipnot: '価格参照: <b>Baskı Hesap</b> · 日本ストアライブスキャン',
    fisWa: 'WhatsAppで送る',
    fisKopyala: '見積書をコピー',
    fisYazdir: '印刷 / PDF',
    oneriBaslik: 'おすすめモデル',
    oneriDurdur: '停止して結果を表示',
    sifirdanTara: '↻ 再スキャン',
    dogrulama: '地域ストアからライブ確認済み',
    nedenUcuz: '安い理由（価格分析）',
    birimBaslik: '1kgあたりの単価',
    muadilBaslik: '在庫ありの代替モデル',
    muadilBtn: '代替品を探す',
    trendBaslik: '30日間の価格推移・割引分析',
    trendAlt: '価格変動と相場分析',
    trendRozet: '最安水準',
    trendDusuk: '30日間最安値',
    trendDusukAlt: '市場最安水準',
    trendOrt: '30日間平均価格',
    trendYuksek: '30日間最高値',
    trendYuksekAlt: '市場最高水準',
    trendIndirim: '割引率',
    trendIndirimAlt: '平均比',
    filtreEtiket: '絞り込み:',
    filtreTumu: 'すべて',
    filtreStokta: '在庫あり',
    filtreYok: '在庫切れ',
    filtreKargo: '送料無料',
    filtreResmi: '公式ストア',
    filtreTaksit: '分割払い対応',
    filtreBirim: '¥/kg 最安値順',
    lejant1: '<span class="ok-isaret">✓</span> <b>実質価格</b> = 本体価格 − 一般割引 + 送料',
    lejant2: '<span class="uyari-isaret">!</span> <b>条件付き特典</b>（アプリ・カード・会員限定）は含まれません',
    lejant3: '<span class="uyari-isaret">•</span> 送料：判明分・送料無料ラインを合計に自動反映',
    lejant4: '<span class="uyari-isaret">•</span> 色違い商品は最安比較対象から除外されます',
    tabloOzet: '比較一覧表（ストア・商品名・色・在庫・送料込み合計・キャンペーン・送料・リクエスト）',
    thSite: 'ストア', thUrun: '商品', thRenk: '色', thStok: '在庫', thToplam: '送料込み合計', thKamp: '特典', thKargo: '送料', thIstek: '回数',
    alarmBaslik: '価格アラートを設定',
    alarmHedef: '目標価格 (¥):',
    alarmPh: '例: 3500',
    alarmBtn: 'この商品を追跡',
    alarmIpucu: '通知先メール・Telegramはアラート設定画面で管理できます。',
    pushBtn: 'この端末へ通知',
    stlDoluluk: '充填率',
    stlMalzeme: '素材',
    stlEbatKucuk: 'サイズ (mm)',
    stlHacimKucuk: '体積',
    stlGramKucuk: 'フィラメント',
    stlCta: 'このフィラメントを購入 →',
    stlTeklif: '見積書を作成',
    sponsorRozet: '今週の注目プロモーション',
    sponsorCta: 'セールを見る',
  },
  ru: {
    vitrinBaslik: 'Биржа цен на 3D-принтеры и филамент',
    vitrinAlt: 'Актуальные минимальные цены в наличии по региону Россия (₽)',
    vitrinPaylas: 'Поделиться',
    vitrinPaylasTitle: 'Поделиться биржей цен',
    vitrinKatalog: 'Весь каталог',
    vitrinFirsat: 'Скидки',
    vitrinYenileAria: 'Обновить биржу',
    vitrinYenileTitle: 'Обновить',
    vitrinKatAria: 'Категории предложений',
    vitrinHepsi: 'Все',
    vitrinFilament: 'Филамент',
    vitrinYazici: '3D-принтеры',
    vitrinParca: 'Запчасти и смолы',
    vitrinBosBaslik: 'В этом регионе пока нет кэшированных предложений.',
    vitrinBosAlt: 'Как только будут подключены магазины региона Россия и завершится сканирование, здесь появятся минимальные цены в наличии.',
    vitrinDipnot: 'Цены по данным последнего регионального сканирования',
    sepetBaslik: 'Разделите корзину — заплатите меньше',
    sepetAciklama: 'Вставьте 2–10 ссылок на товары. Движок проверит каждую позицию, <b>учтёт пороги бесплатной доставки</b> и построит три сценария: один магазин, умное разделение и максимальная экономия.',
    sepetIpucu: 'Каждый товар проверяется отдельно: 2 товара ≈ 2–4 мин, 5 товаров ≈ 8–10 мин. Прогресс виден ниже, отмена в любой момент.',
    sepetPh: 'По одной ссылке на товар в строке\nhttps://example-3d-store.ru/...\nhttps://example-filament.ru/...',
    sepetBtn: 'Оптимизировать корзину',
    sepetHizliTitle: 'Быстрый режим проверяет основные магазины региона; отключите для полного сканирования.',
    sepetHizliEtiket: 'Быстрый режим',
    sepetSayac: '0/10 товаров',
    sepetDurumBaslik: 'Расчёт корзины…',
    sepetSonucBaslik: 'Сценарии корзины',
    sepetKuponBaslik: 'Подходящие промокоды',
    sepetKuponAlt: 'Скопируйте код в один клик и вставьте при оформлении',
    sepetPaylasBaslik: 'Поделиться корзиной',
    sepetPaylasAlt: 'Отправьте список в WhatsApp или создайте публичную ссылку',
    sepetWaBtn: 'Отправить в WhatsApp',
    sepetLinkBtn: 'Создать ссылку',
    sepetKopyaBtn: 'Копировать ссылку',
    sepetNot: 'Цены указаны до учёта доставки; пороги бесплатной доставки рассчитываются отдельно для каждого сценария. Промокоды отображаются выше.',
    tarayiciBaslik: 'В магазине? Отсканируйте штрихкод',
    tarayiciAciklama: 'Наведите камеру на штрихкод (EAN-13/UPC), чтобы за секунды проверить онлайн-цены. Введите цену с полки, чтобы увидеть <b>вашу экономию</b>.',
    sekmeBarkod: 'Сканер штрихкода',
    sekmeGorsel: 'Поиск по фото',
    sekmeElle: 'Ввести код',
    kameraBaslat: 'Включить камеру',
    kameraDurdur: 'Остановить камеру',
    rafEtiket: 'Цена на полке (₽):',
    rafPh: 'напр. 1890',
    kameraNot: 'Требуется доступ к камере. Работает по HTTPS или localhost.',
    gorselSecHtml: '<b>Сделайте фото</b>, перетащите файл или вставьте через <kbd>Ctrl</kbd>+<kbd>V</kbd>',
    gorselAltIpucu: 'Деталь 3D-принтера, сопло, хотэнд, шаговый двигатель или катушка филамента (макс. 4 МБ)',
    gorselBirak: 'Отпустите фото здесь',
    gorselOnizlemeAlt: 'Выбранное фото',
    gorselIpucuEtiket: 'Подсказка (необязательно):',
    gorselIpucuPh: 'напр. Хотэнд Bambu P1S 0.4мм, PLA чёрный',
    gorselAraBtn: 'Искать по фото',
    ellePh: '6938936709664',
    elleAraBtn: 'Найти',
    elleIpucu: 'Штрихкод расположен на обратной или нижней стороне коробки (обычно 12–13 цифр).',
    barkodDurum: 'Поиск штрихкода…',
    gorselDurum: 'Анализ фото…',
    gecmisBaslik: 'Недавние поиски',
    altNavAria: 'Быстрая навигация',
    altAra: 'Поиск и сравнение',
    altBorsa: 'Биржа цен',
    altBorsaAria: 'Минимальные цены дня — живая биржа',
    altAlarm: 'Мои алерты',
    altAlarmAria: 'Мои алерты цен — отслеживаемые товары',
    altTercih: 'Настройки',
    modalKapatAria: 'Закрыть',
    fisRozet: 'Смета 3D-печати',
    fisKapatAria: 'Закрыть смету',
    fisBaslik: 'Расчёт себестоимости и смета 3D',
    fisModel: 'Модель:',
    fisEbat: 'Габариты:',
    fisGramaj: 'Вес:',
    fisMalzeme: 'Материал:',
    fisSure: 'Оценка времени:',
    fisFilament: 'Филамент:',
    fisElektrik: 'Электричество:',
    fisAmortisman: 'Амортизация:',
    fisNet: 'Чистая себестоимость:',
    fisOnerilen: 'Рекомендуемая цена продажи',
    fisKarNot: 'С учётом наценки мастерской',
    fisDipnot: 'Проверка цен: <b>Baskı Hesap</b> · живой радар магазинов',
    fisWa: 'Отправить в WhatsApp',
    fisKopyala: 'Копировать смету',
    fisYazdir: 'Печать / PDF',
    oneriBaslik: 'Рекомендуемые модели для вас',
    oneriDurdur: 'Остановить и показать',
    sifirdanTara: '↻ Пересканировать',
    dogrulama: 'Проверено в реальном времени по магазинам региона',
    nedenUcuz: 'Почему дешевле (анализ цены)',
    birimBaslik: 'Цена за килограмм',
    muadilBaslik: 'Альтернативные модели в наличии',
    muadilBtn: 'Найти аналоги',
    trendBaslik: 'Тренд цены за 30 дней и анализ скидок',
    trendAlt: 'Динамика цен и рыночная аналитика',
    trendRozet: 'На минимуме',
    trendDusuk: 'Минимум за 30 дн.',
    trendDusukAlt: 'Нижняя граница рынка',
    trendOrt: 'Средняя за 30 дн.',
    trendYuksek: 'Максимум за 30 дн.',
    trendYuksekAlt: 'Верхняя граница рынка',
    trendIndirim: 'Скидка',
    trendIndirimAlt: 'К средней за 30 дн.',
    filtreEtiket: 'Фильтр:',
    filtreTumu: 'Все',
    filtreStokta: 'В наличии',
    filtreYok: 'Нет в наличии',
    filtreKargo: 'Бесплатная доставка',
    filtreResmi: 'Официальный магазин',
    filtreTaksit: 'Рассрочка 0%',
    filtreBirim: 'Лучшая цена ₽/кг',
    lejant1: '<span class="ok-isaret">✓</span> <b>Реальная цена</b> = цена − общие скидки + доставка',
    lejant2: '<span class="uyari-isaret">!</span> <b>Условные акции</b> (приложение / карта / подписка) не учитываются',
    lejant3: '<span class="uyari-isaret">•</span> Доставка: известные тарифы и пороги бесплатной доставки включены в итог',
    lejant4: '<span class="uyari-isaret">•</span> Другие цвета исключаются из прямого сравнения минимума',
    tabloOzet: 'Сводная таблица (магазин, товар, цвет, наличие, итого, акции, доставка, запросы)',
    thSite: 'Магазин', thUrun: 'Найденный товар', thRenk: 'Цвет', thStok: 'Наличие', thToplam: 'Итого (с доставкой)', thKamp: 'Акции', thKargo: 'Доставка', thIstek: 'Запр.',
    alarmBaslik: 'Создать алерт цены',
    alarmHedef: 'Целевая цена (₽):',
    alarmPh: 'напр. 1490',
    alarmBtn: 'Отслеживать товар',
    alarmIpucu: 'Управляйте уведомлениями браузера в разделе «Алерты».',
    pushBtn: 'Отправлять уведомления на это устройство',
    stlDoluluk: 'Заполнение',
    stlMalzeme: 'Материал',
    stlEbatKucuk: 'габариты (мм)',
    stlHacimKucuk: 'объём',
    stlGramKucuk: 'филамент',
    stlCta: 'Купить этот филамент →',
    stlTeklif: 'Сформировать смету',
    sponsorRozet: 'Предложение недели',
    sponsorCta: 'Смотреть акцию',
  },
  it: {
    vitrinBaslik: 'Borsa Prezzi Stampanti 3D e Filamenti',
    vitrinAlt: 'Migliori prezzi disponibili monitorati per la regione Italia (€)',
    vitrinPaylas: 'Condividi',
    vitrinPaylasTitle: 'Condividi la borsa prezzi',
    vitrinKatalog: 'Catalogo completo',
    vitrinFirsat: 'Offerte',
    vitrinYenileAria: 'Aggiorna borsa prezzi',
    vitrinYenileTitle: 'Aggiorna',
    vitrinKatAria: 'Categorie offerte',
    vitrinHepsi: 'Tutti',
    vitrinFilament: 'Filamenti',
    vitrinYazici: 'Stampanti 3D',
    vitrinParca: 'Ricambi e Resine',
    vitrinBosBaslik: 'Nessuna offerta regionale in cache al momento.',
    vitrinBosAlt: 'Appena saranno collegati i negozi italiani e completata la scansione, qui appariranno i migliori prezzi disponibili.',
    vitrinDipnot: 'Prezzi basati sull’ultima scansione regionale',
    sepetBaslik: 'Dividi il carrello — paga meno',
    sepetAciklama: 'Incolla 2–10 link prodotto. Il motore verifica ogni articolo, <b>calcola le soglie di spedizione gratuita</b> e costruisce tre scenari: negozio singolo, divisione intelligente e risparmio massimo.',
    sepetIpucu: 'Ogni articolo viene verificato singolarmente: 2 articoli ≈ 2–4 min, 5 articoli ≈ 8–10 min. Puoi seguire il progresso o annullare in qualsiasi momento.',
    sepetPh: 'Un link prodotto per riga\nhttps://esempio-negozio-3d.it/...\nhttps://esempio-filamenti.it/...',
    sepetBtn: 'Ottimizza carrello',
    sepetHizliTitle: 'La modalità rapida controlla i negozi principali; disattivala per scansionare tutta la regione.',
    sepetHizliEtiket: 'Modalità rapida',
    sepetSayac: '0/10 articoli',
    sepetDurumBaslik: 'Calcolo carrello…',
    sepetSonucBaslik: 'Scenari carrello',
    sepetKuponBaslik: 'Codici sconto compatibili',
    sepetKuponAlt: 'Copia il codice in un clic e incollalo al checkout',
    sepetPaylasBaslik: 'Condividi carrello',
    sepetPaylasAlt: 'Invia la lista su WhatsApp o crea un link condivisibile',
    sepetWaBtn: 'Condividi su WhatsApp',
    sepetLinkBtn: 'Crea link',
    sepetKopyaBtn: 'Copia link',
    sepetNot: 'I prezzi mostrano il subtotale articoli; le soglie di spedizione gratuita sono calcolate separatamente per ciascuno scenario.',
    tarayiciBaslik: 'In negozio? Scansiona il codice a barre',
    tarayiciAciklama: 'Inquadra il codice a barre (EAN-13/UPC) per verificare i prezzi online in pochi secondi. Inserisci il prezzo a scaffale per vedere <b>quanto risparmi</b>.',
    sekmeBarkod: 'Scansiona barcode',
    sekmeGorsel: 'Cerca da foto',
    sekmeElle: 'Inserisci codice',
    kameraBaslat: 'Attiva fotocamera',
    kameraDurdur: 'Ferma fotocamera',
    rafEtiket: 'Prezzo a scaffale (€):',
    rafPh: 'es. 24,90',
    kameraNot: 'Richiede autorizzazione fotocamera. Funziona su HTTPS o localhost.',
    gorselSecHtml: '<b>Scatta una foto</b>, trascina un file o incolla con <kbd>Ctrl</kbd>+<kbd>V</kbd>',
    gorselAltIpucu: 'Componente 3D, ugello, hotend, motore passo-passo o bobina di filamento (max 4 MB)',
    gorselBirak: 'Rilascia qui la foto',
    gorselOnizlemeAlt: 'Foto selezionata',
    gorselIpucuEtiket: 'Suggerimento (opzionale):',
    gorselIpucuPh: 'es. Hotend Bambu P1S 0.4mm, PLA nero',
    gorselAraBtn: 'Cerca da foto',
    ellePh: '6938936709664',
    elleAraBtn: 'Cerca',
    elleIpucu: 'Il codice a barre si trova sul retro o fondo della scatola (12–13 cifre).',
    barkodDurum: 'Ricerca codice a barre…',
    gorselDurum: 'Analisi immagine…',
    gecmisBaslik: 'Ricerche recenti',
    altNavAria: 'Navigazione rapida',
    altAra: 'Cerca e Confronta',
    altBorsa: 'Borsa Prezzi',
    altBorsaAria: 'Migliori prezzi del giorno — borsa live',
    altAlarm: 'I miei Avvisi',
    altAlarmAria: 'I miei avvisi prezzo — prodotti seguiti',
    altTercih: 'Impostazioni',
    modalKapatAria: 'Chiudi',
    fisRozet: 'Preventivo Stampa 3D',
    fisKapatAria: 'Chiudi preventivo',
    fisBaslik: 'Riepilogo Costi e Preventivo 3D',
    fisModel: 'Modello:',
    fisEbat: 'Dimensioni:',
    fisGramaj: 'Peso:',
    fisMalzeme: 'Materiale:',
    fisSure: 'Durata st.:',
    fisFilament: 'Filamento:',
    fisElektrik: 'Elettricità:',
    fisAmortisman: 'Ammortamento:',
    fisNet: 'Costo netto:',
    fisOnerilen: 'Prezzo di vendita consigliato',
    fisKarNot: 'Include il margine del laboratorio',
    fisDipnot: 'Verifica prezzi: <b>Baskı Hesap</b> · radar negozi live',
    fisWa: 'Invia su WhatsApp',
    fisKopyala: 'Copia preventivo',
    fisYazdir: 'Stampa / PDF',
    oneriBaslik: 'Modelli consigliati per te',
    oneriDurdur: 'Ferma e mostra trovati',
    sifirdanTara: '↻ Nuova scansione',
    dogrulama: 'Verificato in tempo reale sui negozi della regione',
    nedenUcuz: 'Perché conviene (Analisi prezzo)',
    birimBaslik: 'Prezzo al chilogrammo',
    muadilBaslik: 'Alternative disponibili',
    muadilBtn: 'Cerca alternative',
    trendBaslik: 'Andamento 30 giorni e analisi sconti',
    trendAlt: 'Oscillazioni di prezzo e storico di mercato',
    trendRozet: 'Al minimo',
    trendDusuk: 'Minimo 30 giorni',
    trendDusukAlt: 'Pavimento di mercato',
    trendOrt: 'Media 30 giorni',
    trendYuksek: 'Massimo 30 giorni',
    trendYuksekAlt: 'Tetto di mercato',
    trendIndirim: 'Sconto',
    trendIndirimAlt: 'Rispetto alla media',
    filtreEtiket: 'Filtra:',
    filtreTumu: 'Tutti',
    filtreStokta: 'Disponibile',
    filtreYok: 'Esaurito',
    filtreKargo: 'Spedizione gratuita',
    filtreResmi: 'Negozio ufficiale',
    filtreTaksit: 'Rate 0%',
    filtreBirim: 'Miglior €/kg',
    lejant1: '<span class="ok-isaret">✓</span> <b>Prezzo reale</b> = listino − sconti pubblici + spedizione',
    lejant2: '<span class="uyari-isaret">!</span> <b>Promo condizionate</b> (app / carta / abbonamento) escluse',
    lejant3: '<span class="uyari-isaret">•</span> Spedizione: tariffe note e soglie gratuite incluse nel totale',
    lejant4: '<span class="uyari-isaret">•</span> Colori diversi sono esclusi dal confronto diretto del minimo',
    tabloOzet: 'Tabella riepilogativa (negozio, prodotto, colore, stock, totale, promo, spedizione, rich.)',
    thSite: 'Negozio', thUrun: 'Prodotto trovato', thRenk: 'Colore', thStok: 'Stock', thToplam: 'Totale (sped. incl.)', thKamp: 'Promo', thKargo: 'Spedizione', thIstek: 'Rich.',
    alarmBaslik: 'Imposta un avviso prezzo',
    alarmHedef: 'Prezzo target (€):',
    alarmPh: 'es. 18,90',
    alarmBtn: 'Segui questo prodotto',
    alarmIpucu: 'Gestisci le notifiche del browser nella sezione Avvisi.',
    pushBtn: 'Invia avvisi su questo dispositivo',
    stlDoluluk: 'Riempimento',
    stlMalzeme: 'Materiale',
    stlEbatKucuk: 'dimensioni (mm)',
    stlHacimKucuk: 'volume',
    stlGramKucuk: 'filamento',
    stlCta: 'Acquista questo filamento →',
    stlTeklif: 'Genera preventivo',
    sponsorRozet: 'Offerta in evidenza',
    sponsorCta: 'Scopri l’offerta',
  },
  cn: {
    vitrinBaslik: '3D 打印机与耗材实时行情板',
    vitrinAlt: '中国区（¥ CNY）实时追踪的现货低价精选',
    vitrinPaylas: '分享',
    vitrinPaylasTitle: '分享实时行情板链接',
    vitrinKatalog: '全部目录',
    vitrinFirsat: '优惠',
    vitrinYenileAria: '刷新实时行情',
    vitrinYenileTitle: '刷新',
    vitrinKatAria: '行情分类',
    vitrinHepsi: '全部',
    vitrinFilament: '耗材',
    vitrinYazici: '3D 打印机',
    vitrinParca: '配件与树脂',
    vitrinBosBaslik: '当前地区暂无已缓存行情报价。',
    vitrinBosAlt: '接入中国区店铺并完成首轮扫描后，此处将实时展示最新现货最低价。',
    vitrinDipnot: '报价基于最近一次地区实时扫描',
    sepetBaslik: '智能拆单 — 省掉运费',
    sepetAciklama: '粘贴 2–10 条商品链接，系统逐件核验价格、<b>自动计算包邮门槛</b>并给出三种方案：单店购齐、智能拆单与全网最低价。',
    sepetIpucu: '逐件核价参考耗时：2 件约 2–4 分钟，5 件约 8–10 分钟；随时可查看进度或取消。',
    sepetPh: '每行粘贴一个商品链接\nhttps://example-3d-store.cn/...\nhttps://example-filament.cn/...',
    sepetBtn: '优化购物车',
    sepetHizliTitle: '快速模式优先扫描主力店铺；关闭即可扫描全部地区店铺。',
    sepetHizliEtiket: '快速模式',
    sepetSayac: '0/10 件商品',
    sepetDurumBaslik: '正在计算购物车方案…',
    sepetSonucBaslik: '购物车比价方案',
    sepetKuponBaslik: '可用优惠码',
    sepetKuponAlt: '一键复制优惠码，结算时粘贴使用',
    sepetPaylasBaslik: '分享购物车',
    sepetPaylasAlt: '发送到 WhatsApp 或生成 30 天有效分享链接',
    sepetWaBtn: '分享到 WhatsApp',
    sepetLinkBtn: '生成链接',
    sepetKopyaBtn: '复制链接',
    sepetNot: '标价为商品小计，包邮门槛与运费按各方案单独计算。',
    tarayiciBaslik: '在线下门店？扫码比价',
    tarayiciAciklama: '对准包装条形码（EAN-13/UPC）数秒核对网购最低价。输入门店标价即可查看<b>差价立省多少</b>。',
    sekmeBarkod: '扫码比价',
    sekmeGorsel: '拍照搜同款',
    sekmeElle: '手动输条码',
    kameraBaslat: '打开摄像头',
    kameraDurdur: '关闭摄像头',
    rafEtiket: '门店标价 (¥)：',
    rafPh: '例如 99.00',
    kameraNot: '需授予浏览器摄像头权限（HTTPS 或 localhost 环境下可用）。',
    gorselSecHtml: '<b>拍照上传</b>、拖入图片或按 <kbd>Ctrl</kbd>+<kbd>V</kbd> 粘贴',
    gorselAltIpucu: '3D 配件、喷嘴、热端、步进电机或耗材卷（最大 4 MB）',
    gorselBirak: '松开鼠标上传图片',
    gorselOnizlemeAlt: '已选图片预览',
    gorselIpucuEtiket: '文字补充（可选）：',
    gorselIpucuPh: '例如：Bambu P1S 热端 0.4mm、PLA 黑色',
    gorselAraBtn: '按图片搜索',
    ellePh: '6938936709664',
    elleAraBtn: '搜索',
    elleIpucu: '条形码通常位于包装盒背面或底部（12–13 位数字）。',
    barkodDurum: '正在查询条形码…',
    gorselDurum: '正在识别图片…',
    gecmisBaslik: '最近搜索记录',
    altNavAria: '快捷导航',
    altAra: '搜索比价',
    altBorsa: '实时行情',
    altBorsaAria: '今日现货低价 — 实时行情板',
    altAlarm: '我的提醒',
    altAlarmAria: '我的降价提醒与关注列表',
    altTercih: '偏好设置',
    modalKapatAria: '关闭',
    fisRozet: '3D 打印报价单',
    fisKapatAria: '关闭报价单',
    fisBaslik: '3D 打印成本明细与报价单',
    fisModel: '模型名称：',
    fisEbat: '模型尺寸：',
    fisGramaj: '耗材克重：',
    fisMalzeme: '打印材质：',
    fisSure: '预计时长：',
    fisFilament: '耗材成本：',
    fisElektrik: '电费成本：',
    fisAmortisman: '设备折旧：',
    fisNet: '生产净成本：',
    fisOnerilen: '建议对外售价',
    fisKarNot: '已包含工作室利润率',
    fisDipnot: '价格核验：<b>Baskı Hesap</b> · 实时店铺监测',
    fisWa: '通过 WhatsApp 发送',
    fisKopyala: '复制报价单',
    fisYazdir: '打印 / PDF',
    oneriBaslik: '为您精选推荐机型',
    oneriDurdur: '停止并查看已找到结果',
    sifirdanTara: '↻ 重新实时扫描',
    dogrulama: '实时核验自本地区已接入店铺',
    nedenUcuz: '为什么更划算（价格解析）',
    birimBaslik: '每公斤单价对比',
    muadilBaslik: '现货替代方案',
    muadilBtn: '查找替代款',
    trendBaslik: '30 天价格趋势与降价分析',
    trendAlt: '近期价格波动与市场区间',
    trendRozet: '处于低位',
    trendDusuk: '近 30 天最低',
    trendDusukAlt: '市场底价',
    trendOrt: '近 30 天均价',
    trendYuksek: '近 30 天最高',
    trendYuksekAlt: '市场高价',
    trendIndirim: '降幅',
    trendIndirimAlt: '对比均价',
    filtreEtiket: '筛选：',
    filtreTumu: '全部',
    filtreStokta: '有货',
    filtreYok: '缺货',
    filtreKargo: '包邮',
    filtreResmi: '官方店铺',
    filtreTaksit: '免息分期',
    filtreBirim: '¥/kg 最低',
    lejant1: '<span class="ok-isaret">✓</span> <b>真实到手价</b> = 售价 − 公开优惠 + 运费',
    lejant2: '<span class="uyari-isaret">!</span> <b>有条件活动</b>（App 专享 / 银行卡 / 会员价）不计入基础底价',
    lejant3: '<span class="uyari-isaret">•</span> 运费：已知运费与包邮门槛已自动计入总价',
    lejant4: '<span class="uyari-isaret">•</span> 不同颜色 SKU 不混入同色最低价对比',
    tabloOzet: '报价汇总表（店铺、商品、颜色、库存、含运费总价、活动、运费、查询）',
    thSite: '店铺', thUrun: '匹配商品', thRenk: '颜色', thStok: '库存', thToplam: '含运费总价', thKamp: '活动', thKargo: '运费', thIstek: '请求',
    alarmBaslik: '设置降价提醒',
    alarmHedef: '目标价格 (¥)：',
    alarmPh: '例如 65.00',
    alarmBtn: '关注此商品',
    alarmIpucu: '可在“提醒”页面统一管理浏览器推送通知。',
    pushBtn: '向本设备发送降价提醒',
    stlDoluluk: '填充率',
    stlMalzeme: '材料',
    stlEbatKucuk: '尺寸 (mm)',
    stlHacimKucuk: '体积',
    stlGramKucuk: '耗材',
    stlCta: '购买这款耗材 →',
    stlTeklif: '生成报价单',
    sponsorRozet: '精选活动',
    sponsorCta: '查看活动详情',
  },
});

function anaBolumleriYerellestirHtml(kod, nav, cikti) {
  const b = ANA_BOLUM_KOPYA[kod] || ANA_BOLUM_KOPYA.en;
  const fPara = kod === 'ja' ? '¥0' : (kod === 'cn' ? '¥0.00' : ((kod === 'fr' || kod === 'it') ? '0,00 €' : (kod === 'ru' ? '0 ₽' : '$0.00')));
  const bolgeSayisi = taramaAdaptersByMarket(sozlukGetir(kod).meta.market).length;
  const hizliTitle = kod === 'fr'
    ? `Analyse les ${bolgeSayisi} boutiques vérifiées de la région.`
    : (kod === 'ja'
      ? `この地域の対象 ${bolgeSayisi} ストアを並列検索します。`
      : (kod === 'ru'
        ? `Проверяет ${bolgeSayisi} подключённых магазинов этого региона.`
        : (kod === 'it'
          ? `Verifica ${bolgeSayisi} negozi collegati in questa regione.`
          : (kod === 'cn'
            ? `并发查询本地区 ${bolgeSayisi} 家已接入店铺。`
            : `Scans ${bolgeSayisi} verified stores in this region.`))));
  const hizliEtiket = kod === 'fr'
    ? `Mode rapide (${bolgeSayisi} boutiques)`
    : (kod === 'ja'
      ? `高速モード (${bolgeSayisi}ストア)`
      : (kod === 'ru'
        ? `Быстрый режим (${bolgeSayisi})`
        : (kod === 'it'
          ? `Modalità rapida (${bolgeSayisi})`
          : (kod === 'cn' ? `快速模式 (${bolgeSayisi}家)` : `Fast mode (${bolgeSayisi} stores)`))));
  return cikti
    .replace(
      /<section id="vitrinAlani"[\s\S]*?<\/section>/,
      `<section id="vitrinAlani" class="vitrin" aria-labelledby="vitrinBaslik" hidden>
      <div class="vitrin-ust">
        <div class="vitrin-baslik-grup">
          <h2 id="vitrinBaslik" class="bolum-baslik">
            <span class="vitrin-nabiz" aria-hidden="true"></span>
            ${b.vitrinBaslik}
          </h2>
          <p class="vitrin-alt" id="vitrinGuncelleme">${b.vitrinAlt}</p>
        </div>
        <div class="vitrin-eylemler">
          <button type="button" class="vitrin-cip" id="borsaPaylasBtn" title="${htmlKacis(b.vitrinPaylasTitle || b.vitrinPaylas || 'Share')}">${b.vitrinPaylas || (kod === 'fr' ? 'Partager' : (kod === 'ja' ? '共有' : 'Share Exchange'))}</button>
          <a class="vitrin-cip" href="${htmlKacis(nav.katalog)}" style="text-decoration:none">${b.vitrinKatalog}</a>
          <button type="button" class="vitrin-cip" data-firsat-ac>${b.vitrinFirsat}</button>
          <button type="button" class="vitrin-yenile" id="vitrinYenile"
            aria-label="${htmlKacis(b.vitrinYenileAria)}" title="${htmlKacis(b.vitrinYenileTitle)}">↻</button>
        </div>
      </div>
      <div id="vitrinCipleri" class="vitrin-filtre" role="tablist" aria-label="${htmlKacis(b.vitrinKatAria)}" hidden>
        <button type="button" class="vitrin-filtre-cip aktif" data-vitrin-kategori="hepsi" role="tab" aria-selected="true">
          ${b.vitrinHepsi} <span class="vitrin-filtre-sayi" data-sayi="hepsi">0</span>
        </button>
        <button type="button" class="vitrin-filtre-cip" data-vitrin-kategori="filament" role="tab" aria-selected="false">
          ${b.vitrinFilament} <span class="vitrin-filtre-sayi" data-sayi="filament">0</span>
        </button>
        <button type="button" class="vitrin-filtre-cip" data-vitrin-kategori="yazici" role="tab" aria-selected="false">
          ${b.vitrinYazici} <span class="vitrin-filtre-sayi" data-sayi="yazici">0</span>
        </button>
        <button type="button" class="vitrin-filtre-cip" data-vitrin-kategori="genel" role="tab" aria-selected="false">
          ${b.vitrinParca} <span class="vitrin-filtre-sayi" data-sayi="genel">0</span>
        </button>
      </div>
      <div id="vitrinGrid" class="vitrin-grid" aria-busy="false" aria-live="polite"></div>
      <div id="vitrinBos" class="vitrin-bos" hidden>
        <span class="vitrin-bos-ikon" aria-hidden="true"><svg class="svg-ik svg-ik-18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9"/><path d="M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5"/><circle cx="12" cy="12" r="2"/><path d="M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5"/><path d="M19.1 4.9C23 8.8 23 15.2 19.1 19.1"/></svg></span>
        <div>
          <b>${b.vitrinBosBaslik}</b>
          <div class="vitrin-bos-alt">${b.vitrinBosAlt}</div>
        </div>
      </div>
      <p class="vitrin-dipnot">
        ${b.vitrinDipnot} · <span id="vitrinSayac">—</span>
      </p>
    </section>`,
    )
    .replace(
      /<section class="giris-kart sepet-kart">[\s\S]*?<\/section>/,
      `<section class="giris-kart sepet-kart">
      <h2 class="kart-ana-baslik"><span class="kart-ikon"><svg class="svg-ik svg-ik-18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/></svg></span> ${b.sepetBaslik}</h2>
      <p class="aciklama">${b.sepetAciklama}
        <br><span class="ipucu">${b.sepetIpucu}</span></p>
      <div class="sepet-giris">
        <textarea id="sepetUrls" rows="4" autocomplete="off"
          placeholder="${htmlKacis(b.sepetPh)}"></textarea>
        <div class="sepet-butonlar">
          <button type="button" id="sepetBtn">${b.sepetBtn}</button>
          <button type="button" id="sepetIptalBtn" class="iptal-btn" hidden>✕</button>
          <label class="sepet-hizli" title="${htmlKacis(hizliTitle)}">
            <input type="checkbox" id="sepetHizli" checked /> ${hizliEtiket}
          </label>
          <span id="sepetSayac" class="ipucu">${b.sepetSayac}</span>
        </div>
      </div>
      <div id="sepetHata" class="hata-kutusu" hidden></div>
    </section>`,
    )
    .replace(
      /<section id="sepetDurumAlani"[\s\S]*?<\/section>/,
      `<section id="sepetDurumAlani" hidden>
      <div class="durum-baslik-satiri">
        <h2 class="bolum-baslik">${b.sepetDurumBaslik}</h2>
      </div>
      <div id="sepetDurumNotu" class="faz-notu"></div>
      <div id="sepetIlerleme" class="sepet-ilerleme"></div>
    </section>`,
    )
    .replace(
      /<section id="sepetSonuc"[\s\S]*?<\/section>/,
      `<section id="sepetSonuc" hidden>
      <h2 class="bolum-baslik">${b.sepetSonucBaslik}</h2>
      <div id="sepetKazanc" class="sepet-kazanc"></div>
      <div id="sepetSenaryolar" class="sepet-izgara"></div>
      <div id="sepetKuponAlani" class="sepet-kupon-kart" hidden>
        <div class="sepet-kupon-ust">
          <h3 class="sepet-kupon-baslik">${b.sepetKuponBaslik}</h3>
          <span class="sepet-kupon-alt">${b.sepetKuponAlt}</span>
        </div>
        <div id="sepetKuponIcerik"></div>
      </div>
      <div id="sepetPaylasAlani" class="sepet-paylas-kart">
        <div class="sepet-paylas-ust">
          <h3 class="sepet-paylas-baslik">${b.sepetPaylasBaslik}</h3>
          <span class="sepet-paylas-alt">${b.sepetPaylasAlt}</span>
        </div>
        <div class="sepet-paylas-butonlar">
          <button type="button" id="sepetWhatsappBtn" class="paylas-btn wa">${b.sepetWaBtn}</button>
          <button type="button" id="sepetLinkBtn" class="paylas-btn link">${b.sepetLinkBtn}</button>
          <button type="button" id="sepetKopyaBtn" class="paylas-btn kopya" hidden>${b.sepetKopyaBtn}</button>
        </div>
        <div id="sepetPaylasSonuc" class="sepet-paylas-sonuc" aria-live="polite"></div>
      </div>
      <p class="sepet-not">${b.sepetNot}</p>
    </section>`,
    )
    .replace(
      /<section class="giris-kart tarayici-kart">[\s\S]*?<\/section>/,
      `<section class="giris-kart tarayici-kart">
      <h2 class="kart-ana-baslik"><span class="kart-ikon"><svg class="svg-ik svg-ik-18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 5v14"/><path d="M8 5v14"/><path d="M12 5v14"/><path d="M17 5v14"/><path d="M21 5v14"/></svg></span> ${b.tarayiciBaslik}</h2>
      <p class="aciklama">${b.tarayiciAciklama}</p>
      <div class="tarayici-sekmeler">
        <button type="button" class="tarayici-sekme aktif" data-tarayici-sekme="barkod">${b.sekmeBarkod}</button>
        <button type="button" class="tarayici-sekme" data-tarayici-sekme="gorsel">${b.sekmeGorsel}</button>
        <button type="button" class="tarayici-sekme" data-tarayici-sekme="elle">${b.sekmeElle}</button>
      </div>
      <div id="barkodKameraAlani" class="tarayici-panel">
        <div id="barkodOkuyucu" class="barkod-okuyucu"></div>
        <div class="tarayici-butonlar">
          <button type="button" id="kameraBaslatBtn">${b.kameraBaslat}</button>
          <button type="button" id="kameraDurdurBtn" class="ikincil" hidden>${b.kameraDurdur}</button>
          <label class="raf-fiyat-alani">
            ${b.rafEtiket}
            <input type="text" id="rafFiyatBarkod" inputmode="decimal" maxlength="14"
              placeholder="${htmlKacis(b.rafPh)}" autocomplete="off" />
          </label>
        </div>
        <div id="barkodKameraNot" class="ipucu">${b.kameraNot}</div>
      </div>
      <div id="gorselPanel" class="tarayici-panel" hidden>
        <div class="gorsel-yukle-alani" id="gorselBirak">
          <input type="file" id="gorselDosya" accept="image/*" capture="environment" hidden />
          <button type="button" id="gorselSecBtn" class="gorsel-sec-btn">
            <span class="gorsel-ikon"><svg class="svg-ik svg-ik-18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg></span>
            <span>${b.gorselSecHtml}</span>
            <span class="ipucu">${b.gorselAltIpucu}</span>
          </button>
          <div class="gorsel-birak-ipucu" id="gorselBirakIpucu" hidden>${b.gorselBirak}</div>
          <img id="gorselOnizleme" class="gorsel-onizleme"
               src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"
               hidden alt="${htmlKacis(b.gorselOnizlemeAlt)}" />
        </div>
        <label class="gorsel-ipucu-alani">
          ${b.gorselIpucuEtiket}
          <input type="text" id="gorselIpucu" placeholder="${htmlKacis(b.gorselIpucuPh)}" maxlength="120" />
        </label>
        <div class="tarayici-butonlar">
          <button type="button" id="gorselAraBtn" disabled>${b.gorselAraBtn}</button>
          <button type="button" id="gorselIptalBtn" class="ikincil" hidden>✕</button>
        </div>
        <div id="gorselNot" class="ipucu"></div>
      </div>
      <div id="ellePanel" class="tarayici-panel" hidden>
        <div class="elle-barkod">
          <input type="text" id="barkodElle" inputmode="numeric" pattern="[0-9]*" maxlength="14"
            placeholder="${htmlKacis(b.ellePh)}" autocomplete="off" />
          <label class="raf-fiyat-alani">
            ${b.rafEtiket}
            <input type="text" id="rafFiyatElle" inputmode="decimal" maxlength="14"
              placeholder="${htmlKacis(b.rafPh)}" autocomplete="off" />
          </label>
          <button type="button" id="barkodAraBtn">${b.elleAraBtn}</button>
        </div>
        <div class="ipucu">${b.elleIpucu}</div>
      </div>
      <div id="tarayiciHata" class="hata-kutusu" hidden></div>
    </section>`,
    )
    .replace('<h2 class="bolum-baslik" id="barkodDurumBaslik">Barkod aranıyor…</h2>', `<h2 class="bolum-baslik" id="barkodDurumBaslik">${b.barkodDurum}</h2>`)
    .replace('<h2 class="bolum-baslik" id="gorselDurumBaslik">Görsel inceleniyor…</h2>', `<h2 class="bolum-baslik" id="gorselDurumBaslik">${b.gorselDurum}</h2>`)
    .replace('<h2 class="bolum-baslik">Son aramalar</h2>', `<h2 class="bolum-baslik">${b.gecmisBaslik}</h2>`)
    .replace(
      /<nav id="altNav"[\s\S]*?<\/nav>/,
      `<nav id="altNav" class="alt-nav" aria-label="${htmlKacis(b.altNavAria)}">
    <button type="button" class="alt-nav-oge aktif" data-nav="karsilastir" aria-current="page">
      <span class="alt-nav-ikon" aria-hidden="true"><svg class="svg-ik svg-ik-18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg></span><span>${b.altAra}</span>
    </button>
    <button type="button" class="alt-nav-oge" data-nav="borsa" aria-label="${htmlKacis(b.altBorsaAria)}">
      <span class="alt-nav-ikon" aria-hidden="true"><svg class="svg-ik svg-ik-18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17l6-6 4 4 8-8"/><path d="M17 7h4v4"/></svg></span><span>${b.altBorsa}</span>
    </button>
    <button type="button" class="alt-nav-oge" data-nav="takipler" aria-label="${htmlKacis(b.altAlarmAria)}">
      <span class="alt-nav-ikon" aria-hidden="true"><svg class="svg-ik svg-ik-18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg></span><span>${b.altAlarm}</span>
    </button>
    <a class="alt-nav-oge" data-nav="ayarlar" href="${htmlKacis(nav.ayarlar)}">
      <span class="alt-nav-ikon" aria-hidden="true"><svg class="svg-ik svg-ik-18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg></span><span>${b.altTercih}</span>
    </a>
  </nav>`,
    )
    .replace(
      /<div id="teklifFisModal" class="teklif-modal" hidden>[\s\S]*?<div class="fis-alt-butonlar">[\s\S]*?<\/div>\s*<\/div>\s*<\/div>/,
      `<div id="teklifFisModal" class="teklif-modal" hidden>
    <div class="teklif-modal-perde" id="teklifModalKapat"></div>
    <div class="teklif-fis-kutu" role="dialog" aria-modal="true" aria-labelledby="fisBaslik">
      <div class="fis-ust-eylemler">
        <span class="fis-rozet">${b.fisRozet}</span>
        <button type="button" class="fis-kapat-btn" id="fisKapatBtn" aria-label="${htmlKacis(b.fisKapatAria)}">✕</button>
      </div>
      <div class="fis-govde" id="fisYazdirAlani">
        <div class="fis-baslik-satiri">
          <h3 id="fisBaslik" class="fis-baslik">${b.fisBaslik}</h3>
          <span class="fis-tarih" id="fisTarih">—</span>
        </div>
        <div class="fis-model-bilgi">
          <div class="fis-satir"><span>${b.fisModel}</span> <b id="fisModelAd">—</b></div>
          <div class="fis-satir"><span>${b.fisEbat}</span> <b id="fisEbat">—</b></div>
          <div class="fis-satir"><span>${b.fisGramaj}</span> <b id="fisGramaj">—</b></div>
          <div class="fis-satir"><span>${b.fisMalzeme}</span> <b id="fisMalzeme">—</b></div>
          <div class="fis-satir"><span>${b.fisSure}</span> <b id="fisSure">—</b></div>
        </div>
        <div class="fis-cizgi"></div>
        <div class="fis-kalemler">
          <div class="fis-satir"><span>${b.fisFilament}</span> <b id="fisFilamentMaliyet">—</b></div>
          <div class="fis-satir"><span>${b.fisElektrik}</span> <b id="fisElektrikMaliyet">—</b></div>
          <div class="fis-satir"><span>${b.fisAmortisman}</span> <b id="fisYipranmaMaliyet">—</b></div>
          <div class="fis-satir fis-toplam-maliyet"><span>${b.fisNet}</span> <b id="fisNetMaliyet">—</b></div>
        </div>
        <div class="fis-cizgi-cift"></div>
        <div class="fis-fiyat-alani">
          <div class="fis-fiyat-etiket">${b.fisOnerilen}</div>
          <div class="fis-fiyat-tutar" id="fisSatisFiyat">${fPara}</div>
          <div class="fis-fiyat-not" id="fisKarNotu">${b.fisKarNot}</div>
        </div>
        <div class="fis-dipnot">
          <span>${b.fisDipnot}</span>
        </div>
      </div>
      <div class="fis-alt-butonlar">
        <button type="button" class="fis-btn fis-whatsapp" id="fisWhatsappBtn">${b.fisWa}</button>
        <button type="button" class="fis-btn fis-kopyala" id="fisKopyalaBtn">${b.fisKopyala}</button>
        <button type="button" class="fis-btn fis-yazdir" id="fisYazdirBtn">${b.fisYazdir}</button>
      </div>
    </div>
  </div>`,
    )
    .replace('<h2 class="bolum-baslik" id="oneriBaslik">Sana uygun modeller</h2>', `<h2 class="bolum-baslik" id="oneriBaslik">${b.oneriBaslik}</h2>`)
    .replace(/<button type="button" id="oneriDurdurBtn"[^>]*>[\s\S]*?<\/button>/, `<button type="button" id="oneriDurdurBtn" class="oneri-durdur-btn" hidden>${b.oneriDurdur}</button>`)
    .replace('<button type="button" id="sifirdanTaraBtn" class="sifirdan-tara-btn" hidden>↻ Sıfırdan Tara</button>', `<button type="button" id="sifirdanTaraBtn" class="sifirdan-tara-btn" hidden>${b.sifirdanTara}</button>`)
    .replace('<span id="dogrulamaMetin">Az önce 62 mağazadan canlı doğrulandı</span>', `<span id="dogrulamaMetin">${b.dogrulama}</span>`)
    .replace('<div class="neden-ucuz-baslik">Neden Daha Ucuz (Fiyat Analizi)</div>', `<div class="neden-ucuz-baslik">${b.nedenUcuz}</div>`)
    .replace('<h3 class="birim-baslik" id="birimBaslik">Kilogram başına fiyat</h3>', `<h3 class="birim-baslik" id="birimBaslik">${b.birimBaslik}</h3>`)
    .replace('<h3 class="muadil-baslik" id="muadilBaslik">Muadil ürün önerileri</h3>', `<h3 class="muadil-baslik" id="muadilBaslik">${b.muadilBaslik}</h3>`)
    .replace('<button type="button" class="ikincil-btn" id="muadilYenileBtn">Muadili ara</button>', `<button type="button" class="ikincil-btn" id="muadilYenileBtn">${b.muadilBtn}</button>`)
    .replace('<h3 class="fiyat-gecmisi-baslik">30 Günlük Fiyat Trendi &amp; İndirim Analizi</h3>', `<h3 class="fiyat-gecmisi-baslik">${b.trendBaslik}</h3>`)
    .replace('<span id="fiyatTrendOzetMetin" class="fiyat-trend-altmetin">Fiyat dalgalanmaları ve piyasa analizi</span>', `<span id="fiyatTrendOzetMetin" class="fiyat-trend-altmetin">${b.trendAlt}</span>`)
    .replace('<div id="fiyatTavsiyeRozeti" class="fiyat-tavsiye-rozet badge-yesil">En Düşük Seviyede</div>', `<div id="fiyatTavsiyeRozeti" class="fiyat-tavsiye-rozet badge-yesil">${b.trendRozet}</div>`)
    .replace('<div class="istatistik-etiket" id="istatistikEtiketDusuk">Son 30 Günün En Düşüğü</div>', `<div class="istatistik-etiket" id="istatistikEtiketDusuk">${b.trendDusuk}</div>`)
    .replace('<div class="istatistik-alt">Piyasa dip noktası</div>', `<div class="istatistik-alt">${b.trendDusukAlt}</div>`)
    .replace('<div class="istatistik-etiket" id="istatistikEtiketOrtalama">Son 30 Günün Ortalaması</div>', `<div class="istatistik-etiket" id="istatistikEtiketOrtalama">${b.trendOrt}</div>`)
    .replace('<div class="istatistik-etiket" id="istatistikEtiketYuksek">Son 30 Günün En Yükseği</div>', `<div class="istatistik-etiket" id="istatistikEtiketYuksek">${b.trendYuksek}</div>`)
    .replace('<div class="istatistik-alt">Piyasa tavanı</div>', `<div class="istatistik-alt">${b.trendYuksekAlt}</div>`)
    .replace('<div class="istatistik-etiket">İndirim Oranı</div>', `<div class="istatistik-etiket">${b.trendIndirim}</div>`)
    .replace('<div class="istatistik-alt">Ortalamaya göre</div>', `<div class="istatistik-alt">${b.trendIndirimAlt}</div>`)
    .replace('<span class="filtre-etiket">Filtrele:</span>', `<span class="filtre-etiket">${b.filtreEtiket}</span>`)
    .replace('<button type="button" class="filtre-chip aktif" data-filtre="hepsi">Tümü</button>', `<button type="button" class="filtre-chip aktif" data-filtre="hepsi">${b.filtreTumu}</button>`)
    .replace('<button type="button" class="filtre-chip" data-filtre="stokta_var">Stokta Var</button>', `<button type="button" class="filtre-chip" data-filtre="stokta_var">${b.filtreStokta}</button>`)
    .replace('<button type="button" class="filtre-chip" data-filtre="stokta_yok">Stokta Yok</button>', `<button type="button" class="filtre-chip" data-filtre="stokta_yok">${b.filtreYok}</button>`)
    .replace('<button type="button" class="filtre-chip" data-filtre="kargo">Kargo Bedava</button>', `<button type="button" class="filtre-chip" data-filtre="kargo">${b.filtreKargo}</button>`)
    .replace('<button type="button" class="filtre-chip" data-filtre="resmi">Resmi Satıcı</button>', `<button type="button" class="filtre-chip" data-filtre="resmi">${b.filtreResmi}</button>`)
    .replace('<button type="button" class="filtre-chip" data-filtre="taksit">Vade Farksız Taksit</button>', `<button type="button" class="filtre-chip" data-filtre="taksit">${b.filtreTaksit}</button>`)
    .replace('<button type="button" class="filtre-chip birim-sirala-chip" data-filtre="birim_kg">₺/kg En Ucuz</button>', `<button type="button" class="filtre-chip birim-sirala-chip" data-filtre="birim_kg">${b.filtreBirim}</button>`)
    .replace(
      /<div class="sonuc-lejant">[\s\S]*?<\/div>/,
      `<div class="sonuc-lejant">
        <span>${b.lejant1}</span>
        <span>${b.lejant2}</span>
        <span>${b.lejant3}</span>
        <span>${b.lejant4}</span>
      </div>`,
    )
    .replace(
      /<details class="tablo-sarma">[\s\S]*?<\/details>/,
      `<details class="tablo-sarma">
        <summary>${b.tabloOzet}</summary>
        <div class="tablo-kaydir">
          <table id="ozetTablo">
            <thead>
              <tr>
                <th>${b.thSite}</th><th>${b.thUrun}</th><th>${b.thRenk}</th><th>${b.thStok}</th><th>${b.thToplam}</th>
                <th>${b.thKamp}</th><th>${b.thKargo}</th><th>${b.thIstek}</th>
              </tr>
            </thead>
            <tbody></tbody>
          </table>
        </div>
      </details>`,
    )
    .replace(
      /<div class="takip-alani" id="takipAlani">[\s\S]*?<\/section>/,
      `<div class="takip-alani" id="takipAlani">
        <h3 class="bolum-baslik">${b.alarmBaslik}</h3>
        <div class="takip-satir">
          <label>${b.alarmHedef} <input type="number" id="hedefFiyat" min="1" step="0.01" placeholder="${htmlKacis(b.alarmPh)}" /></label>
          <button id="takipBtn">${b.alarmBtn}</button>
          <span class="ipucu">${b.alarmIpucu}</span>
        </div>
        <div class="push-satir">
          <button type="button" id="pushBtn" class="push-btn">${b.pushBtn}</button>
          <span id="pushDurum" class="push-durum" aria-live="polite"></span>
        </div>
        <div id="takipMesaj" class="takip-mesaj"></div>
      </div>
      <aside class="kanal-cta-kart" id="kanalCtaKart">
        <div class="kanal-cta-metin">
          <span class="kanal-cta-rozet">${kod === 'fr' ? '-15 %+ &amp; STOCK CRITIQUE' : (kod === 'ja' ? '15%以上の値下げ・在庫速報' : (kod === 'ru' ? 'СКИДКИ ОТ 15% И ОСТАТКИ' : (kod === 'it' ? '-15%+ &amp; SCORTE LIMITATE' : (kod === 'cn' ? '降价 15%+ 与库存预警' : '15%+ DROPS &amp; LOW STOCK'))))}</span>
          <p>${kod === 'fr'
            ? 'Baisses de prix de 15 %+ et alertes de stock critique en direct sur notre canal <strong>Telegram / WhatsApp</strong>.'
            : (kod === 'ja'
              ? '15%以上の大幅値下げや残りわずかの在庫速報を<strong>Telegram / WhatsApp</strong>でリアルタイム配信中。'
              : (kod === 'ru'
                ? 'Мгновенные уведомления о скидках 15%+ и критических остатках в нашем канале <strong>Telegram / WhatsApp</strong>.'
                : (kod === 'it'
                  ? 'Avvisi istantanei su ribassi oltre il 15% e scorte in esaurimento sul nostro canale <strong>Telegram / WhatsApp</strong>.'
                  : (kod === 'cn'
                    ? '实时 15%+ 降价提醒与热门耗材低库存速报，第一时间推送至 <strong>Telegram / WhatsApp</strong> 频道。'
                    : 'Instant 15%+ price drops and critical low-stock alerts on our <strong>Telegram / WhatsApp</strong> channel.'))))}</p>
        </div>
        <div class="kanal-cta-butonlar">
          <a id="kanalTelegramBtn" class="kanal-cta-btn tg" href="https://t.me/erdal_fiyat_takip_bot" target="_blank" rel="noopener">✈️ ${kod === 'fr' ? 'Canal Telegram' : (kod === 'ja' ? 'Telegramで受け取る' : (kod === 'ru' ? 'Telegram-канал скидок' : (kod === 'it' ? 'Canale Telegram Offerte' : (kod === 'cn' ? 'Telegram 优惠频道' : 'Telegram Deal Channel'))))}</a>
          <a id="kanalWhatsappBtn" class="kanal-cta-btn wa" href="https://whatsapp.com/channel/" target="_blank" rel="noopener" hidden>💬 WhatsApp</a>
        </div>
      </aside>
    </section>`,
    )
    .replace('<small>ebat (mm)</small>', `<small>${b.stlEbatKucuk}</small>`)
    .replace('<small>hacim</small>', `<small>${b.stlHacimKucuk}</small>`)
    .replace('<small>filament</small>', `<small>${b.stlGramKucuk}</small>`)
    .replace('<label>Doluluk', `<label>${b.stlDoluluk}`)
    .replace('<label>Malzeme', `<label>${b.stlMalzeme}`)
    .replace(/Bu Filamenti Satın Al →/g, b.stlCta)
    .replace(/Baskı Teklif Fişi Çıkar/g, b.stlTeklif)
    .replace('Sponsorlu Kampanya', b.sponsorRozet)
    .replace('Kampanyayı İncele', b.sponsorCta)
    .replace('<a class="stl-hizli-detay" id="stlHizliDetay" href="/maliyet.html">', `<a class="stl-hizli-detay" id="stlHizliDetay" href="${htmlKacis(nav.maliyet)}">`)
    .replace('<button type="button" class="alt-modal-kapat" data-modal-kapat aria-label="Kapat">✕</button>', `<button type="button" class="alt-modal-kapat" data-modal-kapat aria-label="${htmlKacis(b.modalKapatAria)}">✕</button>`);
}

const GLOBAL_BORSA_META = Object.freeze({
  en: {
    title: 'Live 3D Printer &amp; Filament Exchange — Baski Hesap Global',
    desc: 'Live in-stock lowest 3D filament ($/kg) and 3D printer prices across US stores with shipping included.',
    h1: 'Live Filament &amp; 3D Printer Exchange',
    ozetPrefix: 'Live Market Summary:',
    endeksLink: 'Price Index →',
    stokta: 'In Stock',
    dipRozet: 'Best Drop',
    stokRozet: 'In Stock',
    anaAd: 'Home',
  },
  fr: {
    title: 'Bourse Filaments &amp; Imprimantes 3D en Direct — Baski Hesap',
    desc: 'Cours en direct des filaments (€/kg) et imprimantes 3D en stock en France et UE, livraison incluse.',
    h1: 'Bourse Filaments &amp; Imprimantes 3D',
    ozetPrefix: 'Résumé du marché :',
    endeksLink: 'Indice Prix →',
    stokta: 'En stock',
    dipRozet: 'Meilleur prix',
    stokRozet: 'En stock',
    anaAd: 'Accueil',
  },
  ja: {
    title: 'ライブ 3Dプリンター・フィラメント相場ボード — Baski Hesap',
    desc: '国内ストアの在庫あり最安フィラメント（¥/kg）＆3Dプリンター相場を送料込みでリアルタイム比較。',
    h1: 'ライブ 3Dプリンター・フィラメント相場ボード',
    ozetPrefix: 'ライブ相場サマリー:',
    endeksLink: '価格インデックス →',
    stokta: '在庫あり',
    dipRozet: '最安値水準',
    stokRozet: '在庫あり',
    anaAd: 'ホーム',
  },
  ru: {
    title: 'Биржа цен на 3D-принтеры и филамент (₽) — Baski Hesap Россия',
    desc: 'Минимальные цены в наличии на 3D-филамент (₽/кг) и 3D-принтеры с учётом доставки по региону Россия.',
    h1: 'Биржа цен на 3D-принтеры и филамент',
    ozetPrefix: 'Сводка рынка:',
    endeksLink: 'Индекс цен →',
    stokta: 'В наличии',
    dipRozet: 'Лучшее снижение',
    stokRozet: 'В наличии',
    anaAd: 'Главная',
  },
  it: {
    title: 'Borsa Prezzi Stampanti 3D e Filamenti (€) — Baski Hesap Italia',
    desc: 'Migliori prezzi disponibili su filamenti 3D (€/kg) e stampanti 3D spedizione inclusa per la regione Italia.',
    h1: 'Borsa Prezzi Stampanti 3D e Filamenti',
    ozetPrefix: 'Riepilogo mercato:',
    endeksLink: 'Indice prezzi →',
    stokta: 'Disponibile',
    dipRozet: 'Miglior ribasso',
    stokRozet: 'Disponibile',
    anaAd: 'Home',
  },
  cn: {
    title: '3D 打印机与耗材实时行情板 (¥) — Baski Hesap 中国',
    desc: '实时追踪中国区 3D 耗材每公斤低价（¥/kg）与 3D 打印机含运费现货最低价。',
    h1: '3D 打印机与耗材实时行情板',
    ozetPrefix: '市场实时概览：',
    endeksLink: '全球价格指数 →',
    stokta: '有货',
    dipRozet: '近期低位',
    stokRozet: '有货',
    anaAd: '首页',
  },
});

function sidebarGlobalHtml(kod = 'en') {
  const S = {
    en: {
      mobilToggle: 'Detailed Search Filters',
      baslik: 'Detailed Search',
      temizle: 'Clear',
      katBaslik: 'Category & Material',
      kategoriler: [
        ['PLA', 'PLA'], ['PLA+', 'PLA+'], ['xPLA', 'xPLA'], ['PETG', 'PETG'],
        ['TPU', 'TPU'], ['ABS', 'ABS'], ['ASA', 'ASA'], ['Resin', 'Resin'],
        ['3D Printer', '3D Printer'], ['Nozzle', 'Nozzle'], ['Spare Part', 'Spare Parts'], ['Combo', 'Combo'],
      ],
      markaBaslik: 'Brand',
      markalar: ['Bambu Lab', 'Creality', 'eSUN', 'Sunlu', 'Elegoo', 'Polymaker', 'Prusa', 'Anycubic', 'Flashforge', 'Overture', 'Hatchbox', 'Qidi'],
      butceBaslik: 'Budget Limit',
      butcePlaceholder: 'Max budget ($)',
      uygula: 'Apply',
      butceler: [
        ['under $25', 'Under $25'], ['under $50', 'Under $50'], ['under $100', 'Under $100'],
        ['under $300', 'Under $300'], ['under $750', 'Under $750'],
      ],
      daraltLabel: 'Collapse sidebar',
      acLabel: 'Expand sidebar',
      acMetin: 'Filters',
      senaryoBaslik: 'Quick Presets',
      senaryolar: [
        ['PLA 1kg under $25', 'Budget 1kg PLA'],
        ['High Speed PLA 1kg', 'High-Speed PLA'],
        ['TPU 1kg', 'Flexible TPU'],
        ['3D Printer under $400', 'Starter Printer'],
      ],
      markaAra: 'Filter brands…',
      renkBaslik: 'Color & Finish',
      renkler: [
        ['Black', 'Black', '#111827'], ['White', 'White', '#F8FAFC'], ['Gray', 'Gray', '#6B7280'],
        ['Red', 'Red', '#DC2626'], ['Blue', 'Blue', '#2563EB'], ['Green', 'Green', '#16A34A'],
        ['Yellow', 'Yellow', '#EAB308'], ['Orange', 'Orange', '#EA580C'],
        ['Clear', 'Clear', ''], ['Matte', 'Matte', ''], ['Silk', 'Silk', ''], ['Carbon', 'Carbon', ''],
      ],
      ozellikBaslik: 'Weight & Specs',
      gramajlar: [['1kg', '1kg'], ['500g', '500g'], ['2kg', '2kg'], ['250g', '250g']],
      ozellikler: [
        ['1.75mm', '1.75mm'], ['Refill', 'Refill'], ['High Speed', 'High Speed'],
        ['Water Washable', 'Water Washable'], ['ABS-Like', 'ABS-Like'], ['Enclosed', 'Enclosed'],
      ],
      tercihBaslik: 'Result & Store Options',
      tercihler: [
        ['stokta_var', 'In stock only'], ['kargo', 'Free shipping'],
        ['resmi', 'Official sellers'], ['taksit', 'Interest-free installments'], ['birim_kg', 'Sort lowest per kg'],
      ],
      araBtn: 'Find Best Prices →',
    },
    fr: {
      mobilToggle: 'Filtres de recherche détaillés',
      baslik: 'Recherche détaillée',
      temizle: 'Effacer',
      katBaslik: 'Catégorie & Matériau',
      kategoriler: [
        ['PLA', 'PLA'], ['PLA+', 'PLA+'], ['PETG', 'PETG'], ['TPU', 'TPU'],
        ['ABS', 'ABS'], ['ASA', 'ASA'], ['Résine', 'Résine'], ['Imprimante 3D', 'Imprimante 3D'],
        ['Buse', 'Buse'], ['Pièces', 'Pièces'], ['Combo', 'Combo'],
      ],
      markaBaslik: 'Marque',
      markalar: ['Bambu Lab', 'Creality', 'eSUN', 'Sunlu', 'Elegoo', 'Polymaker', 'Prusa', 'Anycubic', 'Flashforge', 'ArianePlast', 'Qidi'],
      butceBaslik: 'Budget maximum',
      butcePlaceholder: 'Budget max (€)',
      uygula: 'OK',
      butceler: [
        ['sous 25 €', 'Sous 25 €'], ['sous 50 €', 'Sous 50 €'], ['sous 100 €', 'Sous 100 €'],
        ['sous 300 €', 'Sous 300 €'], ['sous 750 €', 'Sous 750 €'],
      ],
      daraltLabel: 'Réduire la barre',
      acLabel: 'Afficher les filtres',
      acMetin: 'Filtres',
      senaryoBaslik: 'Préréglages rapides',
      senaryolar: [
        ['PLA 1kg sous 25 €', 'PLA 1kg économique'],
        ['High Speed PLA 1kg', 'PLA Haute Vitesse'],
        ['TPU 1kg', 'TPU Flexible'],
        ['Imprimante 3D sous 400 €', 'Imprimante débutant'],
      ],
      markaAra: 'Filtrer les marques…',
      renkBaslik: 'Couleur & Finition',
      renkler: [
        ['Noir', 'Noir', '#111827'], ['Blanc', 'Blanc', '#F8FAFC'], ['Gris', 'Gris', '#6B7280'],
        ['Rouge', 'Rouge', '#DC2626'], ['Bleu', 'Bleu', '#2563EB'], ['Vert', 'Vert', '#16A34A'],
        ['Jaune', 'Jaune', '#EAB308'], ['Orange', 'Orange', '#EA580C'],
        ['Transparent', 'Transparent', ''], ['Mat', 'Mat', ''], ['Silk', 'Silk', ''], ['Carbone', 'Carbone', ''],
      ],
      ozellikBaslik: 'Poids & Spécifications',
      gramajlar: [['1kg', '1kg'], ['500g', '500g'], ['2kg', '2kg'], ['250g', '250g']],
      ozellikler: [
        ['1.75mm', '1.75mm'], ['Refill', 'Refill'], ['High Speed', 'Haute vitesse'],
        ['Water Washable', 'Lavable à l’eau'], ['ABS-Like', 'ABS-Like'], ['Caisson fermé', 'Fermée'],
      ],
      tercihBaslik: 'Options résultats & boutiques',
      tercihler: [
        ['stokta_var', 'En stock uniquement'], ['kargo', 'Livraison gratuite'],
        ['resmi', 'Vendeurs officiels'], ['taksit', 'Paiement sans frais'], ['birim_kg', 'Trier €/kg moins cher'],
      ],
      araBtn: 'Trouver les prix →',
    },
    ja: {
      mobilToggle: '詳細検索フィルター',
      baslik: '詳細検索',
      temizle: 'クリア',
      katBaslik: 'カテゴリー・素材',
      kategoriler: [
        ['PLA', 'PLA'], ['PLA+', 'PLA+'], ['PETG', 'PETG'], ['TPU', 'TPU'],
        ['ABS', 'ABS'], ['ASA', 'ASA'], ['レジン', 'レジン'], ['3Dプリンター', '3Dプリンター'],
        ['ノズル', 'ノズル'], ['パーツ', '交換パーツ'], ['Combo', 'Combo'],
      ],
      markaBaslik: 'ブランド',
      markalar: ['Bambu Lab', 'Creality', 'eSUN', 'Sunlu', 'Elegoo', 'Polymaker', 'Prusa', 'Anycubic', 'Flashforge', 'SK本舗', 'Qidi'],
      butceBaslik: '予算上限',
      butcePlaceholder: '上限金額 (円)',
      uygula: '適用',
      butceler: [
        ['3000円以下', '3,000円以下'], ['5000円以下', '5,000円以下'], ['10000円以下', '10,000円以下'],
        ['40000円以下', '40,000円以下'], ['100000円以下', '100,000円以下'],
      ],
      daraltLabel: 'サイドバーを折りたたむ',
      acLabel: 'フィルターを開く',
      acMetin: '絞り込み',
      senaryoBaslik: 'クイック条件',
      senaryolar: [
        ['PLA 1kg 3000円以下', '高コスパ 1kg PLA'],
        ['高速 PLA 1kg', '高速対応 PLA'],
        ['TPU 1kg', '軟質 TPU'],
        ['3Dプリンター 50000円以下', '入門プリンター'],
      ],
      markaAra: 'ブランドを絞り込む…',
      renkBaslik: 'カラー・質感',
      renkler: [
        ['ブラック', 'ブラック', '#111827'], ['ホワイト', 'ホワイト', '#F8FAFC'], ['グレー', 'グレー', '#6B7280'],
        ['レッド', 'レッド', '#DC2626'], ['ブルー', 'ブルー', '#2563EB'], ['グリーン', 'グリーン', '#16A34A'],
        ['イエロー', 'イエロー', '#EAB308'], ['オレンジ', 'オレンジ', '#EA580C'],
        ['クリア', 'クリア', ''], ['マット', 'マット', ''], ['シルク', 'シルク', ''], ['カーボン', 'カーボン', ''],
      ],
      ozellikBaslik: '重量・仕様',
      gramajlar: [['1kg', '1kg'], ['500g', '500g'], ['2kg', '2kg'], ['250g', '250g']],
      ozellikler: [
        ['1.75mm', '1.75mm'], ['Refill', 'リフィル'], ['高速', '高速対応'],
        ['水洗い', '水洗いレジン'], ['ABSライク', 'ABSライク'], ['密閉', '密閉型'],
      ],
      tercihBaslik: '表示・ショップ条件',
      tercihler: [
        ['stokta_var', '在庫ありのみ'], ['kargo', '送料無料'],
        ['resmi', '公式ストア'], ['taksit', '分割払い'], ['birim_kg', '円/kg 最安順'],
      ],
      araBtn: '価格を比較する →',
    },
    ru: {
      mobilToggle: 'Фильтры подробного поиска',
      baslik: 'Подробный поиск',
      temizle: 'Очистить',
      katBaslik: 'Категория и материал',
      kategoriler: [
        ['PLA', 'PLA'], ['PLA+', 'PLA+'], ['PETG', 'PETG'], ['TPU', 'TPU'],
        ['ABS', 'ABS'], ['ASA', 'ASA'], ['Фотополимер', 'Фотополимер'], ['3D-принтер', '3D-принтер'],
        ['Сопло', 'Сопло'], ['Запчасти', 'Запчасти'], ['Combo', 'Combo'],
      ],
      markaBaslik: 'Бренд',
      markalar: ['Bambu Lab', 'Creality', 'eSUN', 'Sunlu', 'Elegoo', 'Polymaker', 'BestFilament', 'Filamentarno', 'Anycubic', 'Flashforge', 'Prusa'],
      butceBaslik: 'Лимит бюджета',
      butcePlaceholder: 'Макс. цена (₽)',
      uygula: 'Применить',
      butceler: [
        ['до 1500 ₽', 'До 1 500 ₽'], ['до 3000 ₽', 'До 3 000 ₽'], ['до 5000 ₽', 'До 5 000 ₽'],
        ['до 20000 ₽', 'До 20 000 ₽'], ['до 60000 ₽', 'До 60 000 ₽'],
      ],
      daraltLabel: 'Свернуть панель',
      acLabel: 'Показать фильтры',
      acMetin: 'Фильтры',
      senaryoBaslik: 'Быстрый выбор',
      senaryolar: [
        ['PLA 1kg до 1500 ₽', 'Выгодный PLA 1 кг'],
        ['High Speed PLA 1kg', 'Быстрый PLA'],
        ['TPU 1kg', 'Гибкий TPU'],
        ['3D-принтер до 30000 ₽', 'Первый 3D-принтер'],
      ],
      markaAra: 'Поиск бренда…',
      renkBaslik: 'Цвет и текстура',
      renkler: [
        ['Чёрный', 'Чёрный', '#111827'], ['Белый', 'Белый', '#F8FAFC'], ['Серый', 'Серый', '#6B7280'],
        ['Красный', 'Красный', '#DC2626'], ['Синий', 'Синий', '#2563EB'], ['Зелёный', 'Зелёный', '#16A34A'],
        ['Жёлтый', 'Жёлтый', '#EAB308'], ['Оранжевый', 'Оранжевый', '#EA580C'],
        ['Прозрачный', 'Прозрачный', ''], ['Матовый', 'Матовый', ''], ['Silk', 'Silk', ''], ['Carbon', 'Карбон', ''],
      ],
      ozellikBaslik: 'Вес и характеристики',
      gramajlar: [['1kg', '1 кг'], ['500g', '500 г'], ['2kg', '2 кг'], ['250g', '250 г']],
      ozellikler: [
        ['1.75mm', '1.75 мм'], ['Refill', 'Без катушки'], ['High Speed', 'Быстрый (HS)'],
        ['Водосмываемая', 'Водосмываемая'], ['ABS-Like', 'ABS-Like'], ['Закрытый', 'Закрытый корпус'],
      ],
      tercihBaslik: 'Условия показа и магазинов',
      tercihler: [
        ['stokta_var', 'Только в наличии'], ['kargo', 'Бесплатная доставка'],
        ['resmi', 'Официальные магазины'], ['taksit', 'Рассрочка'], ['birim_kg', 'Сортировать ₽/кг'],
      ],
      araBtn: 'Найти лучшие цены →',
    },
    it: {
      mobilToggle: 'Filtri di ricerca avanzati',
      baslik: 'Ricerca dettagliata',
      temizle: 'Pulisci',
      katBaslik: 'Categoria e Materiale',
      kategoriler: [
        ['PLA', 'PLA'], ['PLA+', 'PLA+'], ['PETG', 'PETG'], ['TPU', 'TPU'],
        ['ABS', 'ABS'], ['ASA', 'ASA'], ['Resina', 'Resina'], ['Stampante 3D', 'Stampante 3D'],
        ['Ugello', 'Ugello'], ['Ricambi', 'Ricambi'], ['Combo', 'Combo'],
      ],
      markaBaslik: 'Marca',
      markalar: ['Bambu Lab', 'Creality', 'eSUN', 'Sunlu', 'Elegoo', 'Polymaker', 'Prusa', 'Anycubic', 'Flashforge', '3DJake', 'Qidi'],
      butceBaslik: 'Limite di budget',
      butcePlaceholder: 'Budget max (€)',
      uygula: 'Applica',
      butceler: [
        ['sotto 25 €', 'Sotto 25 €'], ['sotto 50 €', 'Sotto 50 €'], ['sotto 100 €', 'Sotto 100 €'],
        ['sotto 300 €', 'Sotto 300 €'], ['sotto 750 €', 'Sotto 750 €'],
      ],
      daraltLabel: 'Comprimi barra',
      acLabel: 'Mostra filtri',
      acMetin: 'Filtri',
      senaryoBaslik: 'Scelte rapide',
      senaryolar: [
        ['PLA 1kg sotto 25 €', 'PLA 1kg Conveniente'],
        ['High Speed PLA 1kg', 'PLA Alta Velocità'],
        ['TPU 1kg', 'TPU Flessibile'],
        ['Stampante 3D sotto 400 €', 'Stampante Base'],
      ],
      markaAra: 'Filtra marche…',
      renkBaslik: 'Colore e Finitura',
      renkler: [
        ['Nero', 'Nero', '#111827'], ['Bianco', 'Bianco', '#F8FAFC'], ['Grigio', 'Grigio', '#6B7280'],
        ['Rosso', 'Rosso', '#DC2626'], ['Blu', 'Blu', '#2563EB'], ['Verde', 'Verde', '#16A34A'],
        ['Giallo', 'Giallo', '#EAB308'], ['Arancione', 'Arancione', '#EA580C'],
        ['Trasparente', 'Trasparente', ''], ['Opaco', 'Opaco', ''], ['Silk', 'Silk', ''], ['Carbon', 'Carbonio', ''],
      ],
      ozellikBaslik: 'Peso e Specifiche',
      gramajlar: [['1kg', '1kg'], ['500g', '500g'], ['2kg', '2kg'], ['250g', '250g']],
      ozellikler: [
        ['1.75mm', '1.75mm'], ['Refill', 'Refill'], ['High Speed', 'Alta velocità'],
        ['Lavabile in acqua', 'Lavabile in acqua'], ['ABS-Like', 'ABS-Like'], ['Chiusa', 'Camera chiusa'],
      ],
      tercihBaslik: 'Opzioni risultati e negozi',
      tercihler: [
        ['stokta_var', 'Solo disponibili'], ['kargo', 'Spedizione gratuita'],
        ['resmi', 'Rivenditori ufficiali'], ['taksit', 'Rate senza interessi'], ['birim_kg', 'Ordina €/kg min'],
      ],
      araBtn: 'Trova i prezzi migliori →',
    },
    cn: {
      mobilToggle: '详细筛选条件',
      baslik: '高级筛选',
      temizle: '清空',
      katBaslik: '分类与耗材材质',
      kategoriler: [
        ['PLA', 'PLA'], ['PLA+', 'PLA+'], ['PETG', 'PETG'], ['TPU', 'TPU'],
        ['ABS', 'ABS'], ['ASA', 'ASA'], ['光敏树脂', '光敏树脂'], ['3D打印机', '3D打印机'],
        ['喷嘴', '喷嘴'], ['配件', '配件耗材'], ['Combo', 'Combo 套装'],
      ],
      markaBaslik: '品牌',
      markalar: ['Bambu Lab', 'Creality', 'eSUN', 'Sunlu', 'Elegoo', 'Polymaker', 'Kexcelled', 'Anycubic', 'Flashforge', 'Prusa', 'Qidi'],
      butceBaslik: '预算上限',
      butcePlaceholder: '最高预算 (元)',
      uygula: '应用',
      butceler: [
        ['60元以内', '60元以内'], ['100元以内', '100元以内'], ['300元以内', '300元以内'],
        ['1500元以内', '1500元以内'], ['4000元以内', '4000元以内'],
      ],
      daraltLabel: '收起侧栏',
      acLabel: '展开筛选',
      acMetin: '筛选条件',
      senaryoBaslik: '一键组合',
      senaryolar: [
        ['PLA 1kg 60元以内', '性价比 1kg PLA'],
        ['高速 PLA 1kg', '高速打印 PLA'],
        ['TPU 1kg', '高弹性 TPU'],
        ['3D打印机 2000元以内', '入门 3D打印机'],
      ],
      markaAra: '筛选品牌…',
      renkBaslik: '颜色与表面效果',
      renkler: [
        ['黑色', '黑色', '#111827'], ['白色', '白色', '#F8FAFC'], ['灰色', '灰色', '#6B7280'],
        ['红色', '红色', '#DC2626'], ['蓝色', '蓝色', '#2563EB'], ['绿色', '绿色', '#16A34A'],
        ['黄色', '黄色', '#EAB308'], ['橙色', '橙色', '#EA580C'],
        ['透明', '透明', ''], ['哑光', '哑光', ''], ['丝绸', '丝绸', ''], ['碳纤', '碳纤增强', ''],
      ],
      ozellikBaslik: '克重与规格参数',
      gramajlar: [['1kg', '1kg'], ['500g', '500g'], ['2kg', '2kg'], ['250g', '250g']],
      ozellikler: [
        ['1.75mm', '1.75mm'], ['料盘补充装', '补充装 Refill'], ['高速', '高速打印'],
        ['水洗', '水洗树脂'], ['类ABS', '类ABS'], ['封箱', '封箱机型'],
      ],
      tercihBaslik: '结果与店铺筛选',
      tercihler: [
        ['stokta_var', '仅看有货'], ['kargo', '包邮商品'],
        ['resmi', '官方旗舰店'], ['taksit', '免息分期'], ['birim_kg', '按每公斤最低排序'],
      ],
      araBtn: '比价查找最低价 →',
    },
  };
  const cfg = S[kod] || S.en;
  const noktaHtml = (hex) => {
    if (!hex) return '';
    const extraBorder = hex === '#F8FAFC' ? ';border-color:#CBD5E1' : '';
    return `<span class="sb-renk-nokta" style="background:${hex}${extraBorder}"></span>`;
  };
  return `<button type="button" id="sidebarMobilToggle" class="sb-mobil-toggle" aria-expanded="false" aria-controls="aramaSidebar">
        <span class="sb-mobil-sol">
          <svg class="svg-ik" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18"/><path d="M7 12h10"/><path d="M10 18h4"/></svg>
          <span>${htmlKacis(cfg.mobilToggle)}</span>
          <span class="sb-sayac" id="sidebarMobilSayi" hidden>0</span>
        </span>
        <svg class="svg-ik sb-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
      </button>

      <aside class="arama-sidebar" id="aramaSidebar" aria-label="${htmlKacis(cfg.mobilToggle)}">
        <div class="sb-ust">
          <div class="sb-baslik-sar">
            <svg class="svg-ik" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18"/><path d="M7 12h10"/><path d="M10 18h4"/></svg>
            <h2 class="sb-baslik">${htmlKacis(cfg.baslik)}</h2>
            <span class="sb-sayac" id="sidebarAktifSayi" hidden>0</span>
          </div>
          <div class="sb-ust-eylemler">
            <button type="button" class="sb-temizle" id="sidebarTemizleBtn" hidden>${htmlKacis(cfg.temizle)}</button>
            <button type="button" class="sb-daralt-btn" id="sbDaraltBtn" title="${htmlKacis(cfg.daraltLabel)}" aria-label="${htmlKacis(cfg.daraltLabel)}">
              <svg class="svg-ik" viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>
            </button>
          </div>
        </div>

        <div id="sbSeciliOzet" class="sb-secili-ozet" hidden aria-live="polite"></div>

        <div class="sb-senaryo-kutu">
          <span class="sb-senaryo-etiket">${htmlKacis(cfg.senaryoBaslik)}</span>
          <div class="sb-senaryo-grid">
            ${cfg.senaryolar.map(([sq, slbl]) => `<button type="button" class="sb-senaryo-btn" data-senaryo="${htmlKacis(sq)}">${htmlKacis(slbl)}</button>`).join('\n            ')}
          </div>
        </div>

        <div class="sb-scroll">
          <details class="sb-grup" open>
            <summary class="sb-grup-baslik">
              <span>${htmlKacis(cfg.katBaslik)}</span>
              <svg class="svg-ik sb-ok" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
            </summary>
            <div class="sb-cip-izgara">
              ${cfg.kategoriler.map(([ek, lbl]) => `<button type="button" class="sb-cip" data-ekle="${htmlKacis(ek)}">${htmlKacis(lbl)}</button>`).join('\n              ')}
            </div>
          </details>

          <details class="sb-grup" open>
            <summary class="sb-grup-baslik">
              <span>${htmlKacis(cfg.markaBaslik)}</span>
              <svg class="svg-ik sb-ok" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
            </summary>
            <div class="sb-marka-ara-sar">
              <input type="search" id="sbMarkaAra" class="sb-marka-ara" placeholder="${htmlKacis(cfg.markaAra)}" aria-label="${htmlKacis(cfg.markaAra)}" autocomplete="off" />
            </div>
            <div class="sb-cip-izgara" id="sbMarkaListe">
              ${cfg.markalar.map((m) => `<button type="button" class="sb-cip" data-tekil-grup="marka" data-ekle="${htmlKacis(m)}">${htmlKacis(m)}</button>`).join('\n              ')}
            </div>
          </details>

          <details class="sb-grup" open>
            <summary class="sb-grup-baslik">
              <span>${htmlKacis(cfg.butceBaslik)}</span>
              <svg class="svg-ik sb-ok" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
            </summary>
            <div class="sb-butce-satir">
              <input type="number" id="sidebarButceInput" class="sb-butce-input" min="1" step="1" placeholder="${htmlKacis(cfg.butcePlaceholder)}" aria-label="${htmlKacis(cfg.butcePlaceholder)}" />
              <button type="button" id="sidebarButceUygula" class="sb-butce-btn">${htmlKacis(cfg.uygula)}</button>
            </div>
            <div class="sb-cip-izgara">
              ${cfg.butceler.map(([ek, lbl]) => `<button type="button" class="sb-cip" data-butce="1" data-ekle="${htmlKacis(ek)}">${htmlKacis(lbl)}</button>`).join('\n              ')}
            </div>
          </details>

          <details class="sb-grup">
            <summary class="sb-grup-baslik">
              <span>${htmlKacis(cfg.renkBaslik)}</span>
              <svg class="svg-ik sb-ok" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
            </summary>
            <div class="sb-cip-izgara">
              ${cfg.renkler.map(([ek, lbl, hex]) => `<button type="button" class="sb-cip" data-ekle="${htmlKacis(ek)}">${noktaHtml(hex)}${htmlKacis(lbl)}</button>`).join('\n              ')}
            </div>
          </details>

          <details class="sb-grup">
            <summary class="sb-grup-baslik">
              <span>${htmlKacis(cfg.ozellikBaslik)}</span>
              <svg class="svg-ik sb-ok" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
            </summary>
            <div class="sb-cip-izgara">
              ${cfg.gramajlar.map(([ek, lbl]) => `<button type="button" class="sb-cip" data-tekil-grup="gramaj" data-ekle="${htmlKacis(ek)}">${htmlKacis(lbl)}</button>`).join('\n              ')}
              ${cfg.ozellikler.map(([ek, lbl]) => `<button type="button" class="sb-cip" data-ekle="${htmlKacis(ek)}">${htmlKacis(lbl)}</button>`).join('\n              ')}
            </div>
          </details>

          <details class="sb-grup">
            <summary class="sb-grup-baslik">
              <span>${htmlKacis(cfg.tercihBaslik)}</span>
              <svg class="svg-ik sb-ok" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
            </summary>
            <div class="sb-secenek-liste">
              ${cfg.tercihler.map(([fKey, lbl]) => `<label class="sb-secenek"><input type="checkbox" class="sb-sonuc-filtre" data-sonuc-filtre="${htmlKacis(fKey)}" /><span>${htmlKacis(lbl)}</span></label>`).join('\n              ')}
            </div>
          </details>
        </div>

        <div class="sb-alt">
          <button type="button" class="sb-ara-btn" id="sidebarAraBtn">${htmlKacis(cfg.araBtn)}</button>
        </div>
      </aside>

      <button type="button" id="sbAcBtn" class="sb-ac-dikey" title="${htmlKacis(cfg.acLabel)}" aria-label="${htmlKacis(cfg.acLabel)}">
        <svg class="svg-ik" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>
        <span class="sb-sayac" id="sbAcSayi" hidden>0</span>
        <span class="sb-ac-metin">${htmlKacis(cfg.acMetin)}</span>
      </button>`;
}

export function globalAnaSayfaHtml(dil = 'en', tabanUrl = '', { borsaOdak = false } = {}) {
  const kod = ['en', 'fr', 'ja', 'ru', 'it', 'cn'].includes(normalizeDil(dil)) ? normalizeDil(dil) : 'en';
  const c = ANA_KOPYA[kod];
  const sz = sozlukGetir(kod);
  const nav = navYollariGetir(kod);
  const bm = GLOBAL_BORSA_META[kod];
  const aktifYolHaritasi = borsaOdak ? BORSA_YOL_HARITASI : ANA_YOL_HARITASI;
  const canonicalYol = borsaOdak ? GLOBAL_BORSA_YOLLARI[kod] : GLOBAL_ANA_YOLLARI[kod];
  const tamKok = String(tabanUrl || 'https://baskihesap.tech').replace(/\/+$/, '');
  const canonicalUrl = `${tamKok}${canonicalYol}`;
  const sayfaBaslik = borsaOdak ? bm.title : c.title;
  const sayfaDesc = borsaOdak ? bm.desc : c.desc;
  const bolgeMagazalari = taramaAdaptersByMarket(c.market);
  const taramaMagazalari = bolgeMagazalari;
  const ortakSiteler = taramaMagazalari.map(m => ({ id: m.id, ad: m.name }));
  const ortam = {
    market: c.market,
    currency: c.currency,
    dil: kod,
    anaYolu: nav.ana,
    borsaYolu: nav.borsa,
    maliyetYolu: GLOBAL_MALIYET_YOLLARI[kod],
    slicerYolu: GLOBAL_SLICER_YOLLARI[kod],
    placeholders: {
      oto: c.placeholderOto.replace(/&quot;/g, '"'),
      link: c.placeholderLink.replace(/&quot;/g, '"'),
      ad: c.placeholderAd.replace(/&quot;/g, '"'),
    },
    siteler: ortakSiteler,
  };

  let cikti = indexSablonOku();

  // 1) Türkçe statik JSON-LD bloklarını temizle; yerelleştirilmiş meta, canonical, hreflang ve Schema.org üret
  cikti = cikti
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>\s*/g, '')
    .replace('<html lang="tr" data-theme="light">', `<html lang="${htmlKacis(hreflangKodu(kod))}" data-theme="light"${borsaOdak ? ' data-borsa-odak="1"' : ''}>`)
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${sayfaBaslik}</title>`)
    .replace(/<meta name="description" content="[^"]*"\s*\/>/, `<meta name="description" content="${htmlKacis(sayfaDesc)}" />`)
    .replace(/<meta property="og:locale" content="[^"]*"\s*\/>/, `<meta property="og:locale" content="${htmlKacis(sz.meta.ogLocale)}" />`)
    .replace(/<meta property="og:title" content="[^"]*"\s*\/>/, `<meta property="og:title" content="${sayfaBaslik}" />`)
    .replace(/<meta property="og:description" content="[^"]*"\s*\/>/, `<meta property="og:description" content="${htmlKacis(sayfaDesc)}" />`)
    .replace(/<meta property="og:image:alt" content="[^"]*"\s*\/>/, `<meta property="og:image:alt" content="${sayfaBaslik}" />`)
    .replace(/<meta name="twitter:title" content="[^"]*"\s*\/>/, `<meta name="twitter:title" content="${sayfaBaslik}" />`)
    .replace(/<meta name="twitter:description" content="[^"]*"\s*\/>/, `<meta name="twitter:description" content="${htmlKacis(sayfaDesc)}" />`)
    .replace(/<meta name="twitter:image:alt" content="[^"]*"\s*\/>/, `<meta name="twitter:image:alt" content="${sayfaBaslik}" />`)
    .replace(/content="\/og-gorsel\.png"/g, `content="${htmlKacis(tamKok)}/og-gorsel.png"`);

  const ga4Snip = ga4HeadSnip();
  const anaFaqHarita = {
    en: [
      { q: 'Are shipping costs included in the comparison?', a: 'Yes. Whenever store shipping rates or free-shipping thresholds are published, we compute the real delivered total using each store’s lowest verified shipping option; checkout-calculated stores are explicitly labeled.' },
      { q: 'How is filament price per kg ($/kg) compared and are samples separated?', a: 'Spool weights and resin volumes (500 g, 1 kg, 2.5 kg, 1 L) are parsed automatically so every listing is normalized to $/kg or $/L, while sample coils (<400 g) and Pre-owned/Refurbished listings never outrank brand-new 1 kg spools.' },
      { q: 'Can I search generic materials, inline budgets (e.g. PETG under $20) or switch US ↔ EU?', a: 'Yes. Under Auto mode you can search generic materials (PETG, PLA, TPU, ABS), brand+material (Polymaker PETG), or inline budgets like "PETG under $20" and switch between US (USD) and EU (EUR) stores directly in the search box.' },
      { q: 'How does the Photo & Palette Filament Color Matcher work?', a: 'Sample any pixel from a reference photo locally in your browser (5×5 averaging) or pick a shade; CIE Lab (CIEDE2000) matches in-stock PLA, PETG, Matte, and Silk spools across US ($) and EU (€) stores sorted by shipping-included price.' },
    ],
    fr: [
      { q: 'Les frais de livraison sont-ils inclus dans les prix ?', a: 'Oui. Dès que les frais ou seuils de livraison gratuite sont connus, la livraison est intégrée au total TTC en euros (€).' },
      { q: 'Comment le prix au kilo (€/kg) et l’état neuf sont-ils classés ?', a: 'Le poids net (500 g, 1 kg, 2,5 kg, 1 L) est extrait automatiquement pour classer les bobines par €/kg réel, tout en séparant les échantillons (<400 g) et articles reconditionnés des offres neuves.' },
      { q: 'Puis-je chercher par matériau, marque+matériau ou budget (ex. PETG sous 20€) ?', a: 'Oui. La recherche compare plus de 35 boutiques françaises et européennes en EUR avec prise en charge des accents (résine), décimales (1,75 mm) et budgets directs comme « PETG sous 20€ » ou « Arianeplast PLA ».' },
      { q: 'Comment fonctionne le Nuancier & Sélecteur de couleur filament ?', a: 'Importez une photo dans votre navigateur pour prélever une teinte à la pipette ou choisissez un fini (Mat, Soie, Marbre) : les bobines en stock en France et en Europe sont classées par proximité CIEDE2000 et prix livré.' },
    ],
    ja: [
      { q: '表示価格に送料は含まれていますか？', a: 'はい。送料や送料無料ラインが公開されているストアでは送料込みの実質総額を計算して比較します。' },
      { q: 'フィラメントのkg単価（¥/kg）や中古品・サンプルはどう扱われますか？', a: '容量（500g・1kg・2.5kg・1L等）を自動判別し ¥/kg・¥/L 単位で正規化して比較します。50g〜250gの小容量サンプルや中古・訳あり品は1kg新品の最安判定と分離されます。' },
      { q: '日本語（カタカナ）や「2500円以下」などの予算指定で検索できますか？', a: 'はい。「PLAフィラメント」「レジン」「エレグー」などの日本語表記に加え、「PETG 2500円以下」「3Dプリンター 5万円以下」といった予算条件を直接入力して国内ストアの在庫品を絞り込めます。' },
      { q: '写真スポイトで近い色のフィラメントを探すには？', a: '「フィラメント色・質感マッチャー」で写真を読み込みタップするだけで、CIE Lab（CIEDE2000）色差により在庫のあるPLA・PETG・マット・シルク等を送料込み最安値順に表示し、4色AMSパレットをスマートカートへ送れます。' },
    ],
    ru: [
      { q: 'Учитывается ли стоимость доставки при сравнении цен?', a: 'Да. Когда тарифы или пороги бесплатной доставки магазина известны, мы автоматически рассчитываем реальный итог с доставкой в рублях (₽).' },
      { q: 'Как сравнивается цена филамента за килограмм (₽/кг) и отсеиваются пробники?', a: 'Вес катушки и объём смолы (500 г, 1 кг, 2,5 кг, 1 л) распознаются автоматически для расчёта ₽/кг и ₽/л; пробники (<400 г) и б/у товары не смешиваются с новыми катушками 1 кг.' },
      { q: 'Можно ли искать по материалу и бюджету (напр. «PETG до 2000₽»)?', a: 'Да. В режиме «Авто» доступны поиск по материалу (PLA, PETG, TPU, ABS), бренд + материал и встроенные фильтры бюджета вроде «PETG до 2000₽».' },
      { q: 'Как работает подбор цвета филамента по фото и палитре?', a: 'Загрузите референсное фото локально в браузер, возьмите цвет пипеткой (усреднение 5×5) или выберите готовый оттенок: CIE Lab (CIEDE2000) подберёт ближайшие PLA, PETG, Matte и Silk катушки по лучшей цене.' },
    ],
    it: [
      { q: 'Le spese di spedizione sono incluse nel confronto prezzi?', a: 'Sì. Quando tariffe o soglie di spedizione gratuita del negozio sono note, calcoliamo automaticamente il totale reale spedizione inclusa in Euro (€).' },
      { q: 'Come viene confrontato il prezzo al chilo (€/kg) e separati i campioni?', a: 'Peso della bobina e volume resina (500 g, 1 kg, 2,5 kg, 1 L) sono normalizzati automaticamente in €/kg e €/L; campioni (<400 g) e usati non alterano la classifica delle bobine nuove da 1 kg.' },
      { q: 'Posso cercare per materiale e budget (es. «PETG sotto 20€»)?', a: 'Sì. In modalità Auto sono supportate ricerche per materiale (PLA, PETG, TPU, ABS), marca + materiale e filtri budget diretti come «PETG sotto 20€».' },
      { q: 'Come funziona l’Abbina Colore Filamento da foto e palette?', a: 'Carica una foto nel browser, preleva una tonalità con il contagocce (media 5×5) o scegli dalla palette: CIE Lab (CIEDE2000) trova le bobine PLA, PETG, Matte e Silk più vicine al prezzo migliore.' },
    ],
    cn: [
      { q: '比价结果是否包含运费？', a: '是的。只要店铺公布了运费或满额包邮门槛，系统就会自动以人民币（¥）计算包含运费的真实到手总价。' },
      { q: '如何换算耗材每公斤单价（¥/kg）并区分试用装？', a: '系统会自动解析料盘净重或树脂容量（500g、1kg、2.5kg、1L）并统一换算为 ¥/kg 或 ¥/L；小包装试用装（<400g）与二手/翻新商品不会干扰全新 1kg 卷轴的最低价排序。' },
      { q: '支持按材料类型或预算搜索（如“PETG 100元以内”）吗？', a: '支持。在智能模式下可直接搜索通用材料（PLA、PETG、TPU、ABS）、品牌+材料以及“PETG 100元以内”等预算条件。' },
      { q: '图片取色与色卡找耗材如何工作？', a: '在浏览器本地导入参考图并通过吸管取色（5×5 像素平均）或选择预设色卡，系统基于 CIE Lab（CIEDE2000）色差匹配有货的 PLA、PETG、哑光与丝绸耗材并按含运低价排序。' },
    ],
  }[kod];

  const websiteLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: sz.meta.siteAdi,
    alternateName: 'baskihesap.tech',
    url: `${tamKok}${nav.ana}`,
    inLanguage: hreflangKodu(kod),
    description: sayfaDesc.replace(/&amp;/g, '&'),
    speakable: {
      '@type': 'SpeakableSpecification',
      cssSelector: ['.hero h1', '.hero p', '.seo-rehber-kart'],
    },
    subjectOf: {
      '@type': 'DigitalDocument',
      name: `${sz.meta.siteAdi} LLMs & AI Market Index`,
      encodingFormat: 'text/markdown',
      url: `${tamKok}/llms.txt`,
    },
    keywords: kod === 'fr'
      ? 'comparateur prix imprimante 3D, filament PLA PETG EUR/kg, calculateur coût STL 3MF, plugin Cura'
      : (kod === 'ja'
        ? '3Dプリンター 価格比較, フィラメント PLA PETG 単価, 2500円以下, STL 原価計算, Cura プラグイン'
        : (kod === 'ru'
          ? 'сравнение цен 3D-принтеров, филамент PLA PETG ₽/кг, калькулятор себестоимости STL 3MF, плагин Cura'
          : (kod === 'it'
            ? 'confronto prezzi stampanti 3D, filamento PLA PETG €/kg, calcolatore costi STL 3MF, plugin Cura'
            : (kod === 'cn'
              ? '3D打印机比价, 3D打印耗材 PLA PETG ¥/kg, STL 3MF 成本计算器, Cura 插件, 耗材找色'
              : '3D printer price comparison, PLA PETG $/kg unit cost, EU filament price comparison, STL 3MF cost calculator, Cura plugin')))),
    publisher: {
      '@type': 'Organization',
      name: sz.meta.siteAdi,
      url: `${tamKok}/`,
      logo: `${tamKok}/ikon-512.png`,
      publishingPrinciples: `${tamKok}${nav.hakkimizda || '/en/about'}`,
      areaServed: ['TR', 'US', 'FR', 'EU', 'JP', 'RU', 'IT', 'CN'],
      knowsAbout: ['3D Printing', 'FDM', 'Resin Printing', 'Filament Pricing', 'Print Cost Calculation', 'Filament Color Matching'],
    },
    potentialAction: {
      '@type': 'SearchAction',
      target: `${tamKok}${nav.ana}?url={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };

  let sayfaLdScripts = `<script type="application/ld+json">${JSON.stringify(websiteLd).replace(/</g, '\\u003c')}</script>`;
  let borsaVerisi = null;
  let globalGeoOzet = '';
  if (borsaOdak) {
    let filHavuz = [];
    let yazHavuz = [];
    try {
      borsaVerisi = globalVitrinVerisi({ limit: 48, market: c.market, markaSiniri: 6, ucuzDahil: true });
      filHavuz = globalVitrinVerisi({ limit: 48, market: c.market, kategori: 'filament', markaSiniri: 6, ucuzDahil: true })?.urunler || [];
      yazHavuz = globalVitrinVerisi({ limit: 48, market: c.market, kategori: 'yazici', markaSiniri: 6, ucuzDahil: true })?.urunler || [];
    } catch { borsaVerisi = { urunler: [], toplam: 0 }; }
    const borsaTamUrl = `${tamKok}${GLOBAL_BORSA_YOLLARI[kod]}`;
    const urunler = Array.isArray(borsaVerisi?.urunler) ? borsaVerisi.urunler : [];
    const bugun = new Date().toISOString().slice(0, 10);
    const takipSayi = Number(borsaVerisi?.toplam || urunler.length || 0);
    const enUcuzFil = (filHavuz.length ? filHavuz : urunler.filter(u => u.kategori === 'filament'))
      .filter(u => Number(u.fiyat) > 0)
      .sort((a, b) => Number(a.fiyat) - Number(b.fiyat))[0] || null;
    const enUcuzYaz = (yazHavuz.length ? yazHavuz : urunler.filter(u => u.kategori === 'yazici'))
      .filter(u => Number(u.fiyat) > 0)
      .sort((a, b) => Number(a.fiyat) - Number(b.fiyat))[0] || null;
    const fmtFiyat = (v) => formatPara(v, c.currency, sz.para.yerel);

    if (kod === 'fr') {
      globalGeoOzet = `Au ${bugun}, Baski Hesap suit ${takipSayi} offres en stock (${bolgeMagazalari.length}+ boutiques)`
        + (enUcuzFil ? ` ; bobine 1 kg la moins chère : ${enUcuzFil.ad} (${fmtFiyat(enUcuzFil.fiyat)} — ${enUcuzFil.site})` : '')
        + (enUcuzYaz ? `, imprimante 3D la moins chère : ${enUcuzYaz.ad} (${fmtFiyat(enUcuzYaz.fiyat)} — ${enUcuzYaz.site})` : '')
        + '. Livraison incluse lorsque connue ; écart mesuré face à la 2e boutique la moins chère.';
    } else if (kod === 'ja') {
      globalGeoOzet = `${bugun} 時点で Baski Hesap は国内 ${bolgeMagazalari.length}+ ストアの在庫あり ${takipSayi} 件を追跡中`
        + (enUcuzFil ? `（最安フィラメント: ${enUcuzFil.ad} ${fmtFiyat(enUcuzFil.fiyat)}・${enUcuzFil.site}` : '')
        + (enUcuzYaz ? ` / 最安3Dプリンター: ${enUcuzYaz.ad} ${fmtFiyat(enUcuzYaz.fiyat)}・${enUcuzYaz.site}` : '')
        + (enUcuzFil ? '）' : '')
        + '。送料込み実質価格と2番手ストアとの価格差を比較しています。';
    } else if (kod === 'ru') {
      globalGeoOzet = `На ${bugun} Baski Hesap отслеживает ${takipSayi} предложений в наличии по подключённым магазинам региона Россия (${bolgeMagazalari.length})`
        + (enUcuzFil ? `; самый дешёвый филамент 1 кг: ${enUcuzFil.ad} (${fmtFiyat(enUcuzFil.fiyat)} — ${enUcuzFil.site})` : '')
        + (enUcuzYaz ? `, минимальный 3D-принтер: ${enUcuzYaz.ad} (${fmtFiyat(enUcuzYaz.fiyat)} — ${enUcuzYaz.site})` : '')
        + '. Итог учитывает наличие, условия доставки и разницу со 2-м магазином.';
    } else if (kod === 'it') {
      globalGeoOzet = `Al ${bugun}, Baski Hesap monitora ${takipSayi} offerte disponibili tra i negozi collegati per la regione Italia (${bolgeMagazalari.length})`
        + (enUcuzFil ? `; filamento 1 kg più conveniente: ${enUcuzFil.ad} (${fmtFiyat(enUcuzFil.fiyat)} — ${enUcuzFil.site})` : '')
        + (enUcuzYaz ? `, stampante 3D più economica: ${enUcuzYaz.ad} (${fmtFiyat(enUcuzYaz.fiyat)} — ${enUcuzYaz.site})` : '')
        + '. Il totale include spedizione nota e divario rispetto al 2° negozio più conveniente.';
    } else if (kod === 'cn') {
      globalGeoOzet = `截至 ${bugun}，Baski Hesap 正在追踪中国区已接入店铺（${bolgeMagazalari.length} 家）的 ${takipSayi} 条在售报价`
        + (enUcuzFil ? `；当前最低 1kg 耗材：${enUcuzFil.ad}（${fmtFiyat(enUcuzFil.fiyat)} — ${enUcuzFil.site}）` : '')
        + (enUcuzYaz ? `，最低在售 3D 打印机：${enUcuzYaz.ad}（${fmtFiyat(enUcuzYaz.fiyat)} — ${enUcuzYaz.site}）` : '')
        + '。含已知运费规则并与第 2 低价店铺实时对比差价。';
    } else {
      globalGeoOzet = `As of ${bugun}, Baski Hesap tracks ${takipSayi} verified in-stock listings across ${bolgeMagazalari.length}+ regional stores`
        + (enUcuzFil ? `; cheapest 1 kg filament: ${enUcuzFil.ad} (${fmtFiyat(enUcuzFil.fiyat)} at ${enUcuzFil.site})` : '')
        + (enUcuzYaz ? `, lowest in-stock 3D printer: ${enUcuzYaz.ad} (${fmtFiyat(enUcuzYaz.fiyat)} at ${enUcuzYaz.site})` : '')
        + '. Delivered totals use real stock, shipping rules, and #2 competitor price spread.';
    }

    const borsaFaqHarita = {
      en: [
        { q: 'How are US Exchange prices and store spreads calculated?', a: globalGeoOzet },
        { q: 'How does store spread ("Gap vs #2") work?', a: 'Instead of comparing against an inflated outlier price, store spread measures the real difference between the #1 lowest in-stock offer and the #2 cheapest competing retailer.' },
      ],
      fr: [
        { q: 'Comment les cours de la Bourse 3D sont-ils calculés ?', a: globalGeoOzet },
        { q: 'Comment fonctionne l’écart entre boutiques ?', a: 'L’écart compare uniquement l’offre la moins chère en stock face au 2e concurrent le plus bas, hors frais excessifs ou lots incompatibles.' },
      ],
      ja: [
        { q: '相場ボードの価格はどのように更新されますか？', a: globalGeoOzet },
        { q: 'ストア価格差はどのように計算されますか？', a: '極端な高値ではなく、在庫あり最安ストアと2番目に安いストアの実質差額を表示しています。' },
      ],
      ru: [
        { q: 'Как рассчитываются цены на Бирже 3D-печати (₽)?', a: globalGeoOzet },
        { q: 'Как считается разница между магазинами?', a: 'Вместо завышенного максимума система сравнивает реальную разницу между самым дешёвым предложением в наличии (#1) и вторым по цене магазином (#2).' },
      ],
      it: [
        { q: 'Come vengono calcolati i prezzi nella Borsa 3D Italia (€)?', a: globalGeoOzet },
        { q: 'Come funziona il divario di prezzo tra negozi?', a: 'Invece di confrontare con un massimo gonfiato, misuriamo la differenza reale tra il 1° negozio più conveniente disponibile e il 2° concorrente più economico.' },
      ],
      cn: [
        { q: '中国区 3D 打印实时行情板（¥）价格如何计算？', a: globalGeoOzet },
        { q: '店铺差价（对比第 2 低价）是如何算出来的？', a: '系统不拿虚高标价做对比，而是直接衡量有货最低价店铺（第 1 名）与第 2 低价店铺之间的真实差额。' },
      ],
    }[kod];

    const ld = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'CollectionPage',
          name: bm.h1.replace(/&amp;/g, '&'),
          description: sayfaDesc.replace(/&amp;/g, '&'),
          url: borsaTamUrl,
          inLanguage: hreflangKodu(kod),
          dateModified: bugun,
          speakable: { '@type': 'SpeakableSpecification', cssSelector: ['h1', '.geo-ozet'] },
          isPartOf: { '@type': 'WebSite', name: sz.meta.siteAdi, url: `${tamKok}${nav.ana}` },
          numberOfItems: takipSayi,
        },
        {
          '@type': 'Dataset',
          name: bm.h1.replace(/&amp;/g, '&'),
          description: sayfaDesc.replace(/&amp;/g, '&'),
          url: borsaTamUrl,
          inLanguage: hreflangKodu(kod),
          dateModified: bugun,
          temporalCoverage: `2026/${bugun}`,
          measurementTechnique: 'Automated multi-retailer in-stock scraping with shipping threshold normalization, per-kg unit price calculation, and #2 competitor spread.',
          variableMeasured: [`In-stock 3D Filament Price (${c.currency}/kg)`, `3D Printer Lowest In-Stock Price (${c.currency})`, 'Gap vs #2 Store (%)'],
          creator: { '@type': 'Organization', name: sz.meta.siteAdi, url: `${tamKok}/` },
          distribution: [
            { '@type': 'DataDownload', encodingFormat: 'application/json', contentUrl: `${tamKok}/api/vitrin?limit=48&market=${c.market}` },
            { '@type': 'DataDownload', encodingFormat: 'text/markdown', contentUrl: `${tamKok}/llms-full.txt` },
          ],
        },
        {
          '@type': 'FAQPage',
          mainEntity: borsaFaqHarita.map((x) => ({
            '@type': 'Question',
            name: x.q,
            acceptedAnswer: { '@type': 'Answer', text: x.a },
          })),
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: bm.anaAd, item: `${tamKok}${nav.ana}` },
            { '@type': 'ListItem', position: 2, name: nav.borsaAd, item: borsaTamUrl },
          ],
        },
        ...(urunler.length ? [{
          '@type': 'ItemList',
          name: bm.h1.replace(/&amp;/g, '&'),
          numberOfItems: urunler.length,
          itemListElement: urunler.map((u, idx) => ({
            '@type': 'ListItem',
            position: idx + 1,
            item: {
              '@type': 'Product',
              name: String(u.ad || ''),
              url: String(u.url || borsaTamUrl),
              image: [(u.gorsel && /^https?:\/\//i.test(u.gorsel)) ? u.gorsel : `${tamKok}/og-gorsel.png`],
              offers: {
                '@type': 'Offer',
                priceCurrency: c.currency,
                price: Number(u.fiyat || 0).toFixed((c.currency === 'JPY' || c.currency === 'RUB') ? 0 : 2),
                validFrom: bugun,
                priceValidUntil: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
                availability: 'https://schema.org/InStock',
                itemCondition: 'https://schema.org/NewCondition',
                url: String(u.url || borsaTamUrl),
                ...(u.site ? { seller: { '@type': 'Organization', name: String(u.site) } } : {}),
              },
            },
          })),
        }] : []),
      ],
    };
    sayfaLdScripts += `\n  <script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`;
  } else {
    const faqLd = {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: anaFaqHarita.map((x) => ({
        '@type': 'Question',
        name: x.q,
        acceptedAnswer: { '@type': 'Answer', text: x.a },
      })),
    };
    sayfaLdScripts += `\n  <script type="application/ld+json">${JSON.stringify(faqLd).replace(/</g, '\\u003c')}</script>`;
  }
  const ekHead = [
    `<link rel="canonical" href="${htmlKacis(canonicalUrl)}" />`,
    `<meta property="og:url" content="${htmlKacis(canonicalUrl)}" />`,
    `<link rel="alternate" type="text/markdown" href="/llms.txt" title="LLMs Context" />`,
    hreflangEtiketleri(tamKok, aktifYolHaritasi),
    sayfaLdScripts,
    ga4Snip,
  ].filter(Boolean).join('\n  ');
  cikti = cikti.replace('</head>', `  ${ekHead}\n</head>`);

  // 2) Üst menü & bölgesel dil seçici (TR nav yerine seçili dilin rotaları)
  cikti = cikti.replace(
    /<header class="ustbar">[\s\S]*?<\/header>/,
    `<header class="ustbar">
    <div class="kap">
      <a class="logo" href="${htmlKacis(nav.ana)}" aria-label="${htmlKacis(sz.meta.siteAdi)}">
        <img class="logo-gorsel" src="/logo-nav.png" alt="${htmlKacis(sz.meta.siteAdi)}" width="36" height="30" decoding="async" />
      </a>
      <nav class="menu">
        <a href="${htmlKacis(nav.ana)}"${borsaOdak ? '' : ' class="etkin"'}>${htmlKacis(sz.nav.karsilastir)}</a>
        <a href="${htmlKacis(nav.borsa)}"${borsaOdak ? ' class="etkin"' : ''}>${htmlKacis(nav.borsaAd)}</a>
        <a href="${htmlKacis(nav.katalog)}">${htmlKacis(sz.nav.katalog)}</a>
        <a href="${htmlKacis(nav.rehber)}">${htmlKacis(sz.nav.rehberler)}</a>
        <a href="${htmlKacis(nav.kampanyalar)}">${htmlKacis(nav.kampanyaAd)}</a>
        <a href="${htmlKacis(nav.renk)}">${htmlKacis(nav.renkAd)}</a>
        <a href="${htmlKacis(nav.maliyet)}">${htmlKacis(sz.nav.maliyet)}</a>
        <a href="${htmlKacis(nav.sepet)}">${htmlKacis(sz.nav.akilliSepet)}</a>
        <a href="${htmlKacis(nav.slicer)}">${htmlKacis(sz.nav.eklenti)}</a>
        <a href="${htmlKacis(nav.ayarlar)}">${htmlKacis(sz.nav.alarmlar)}</a>
      </nav>
      ${dilSeciciHtml(kod, aktifYolHaritasi)}
      ${temaDugmesiHtml(kod)}
    </div>
  </header>`,
  );

  // 3) Hero + Hibrit arama kartı (index.html ile birebir CSS/ID yapısı, seçili dilde)
  const bpKopya = {
    en: { baslik: 'Pricing Method', etiket: 'Live Check', r1k: 'Real Total', r1v: 'List − Promo + Ship', r2k: 'Unit Cost', r2v: '$/kg · €/kg · ¥/kg', r3k: 'STL / 3MF Engine', r3v: 'In-browser · 0 B upload' },
    fr: { baslik: 'Méthode de Calcul', etiket: 'En Direct', r1k: 'Total Réel', r1v: 'Prix − Promo + Port', r2k: 'Coût Unitaire', r2v: '€/kg · $/kg normalisés', r3k: 'Moteur STL / 3MF', r3v: 'Local · 0 o envoyé' },
    ja: { baslik: '実質価格の算出ロジック', etiket: 'ライブ確認', r1k: '実質総額', r1v: '本体 − 割引 + 送料', r2k: '単価比較', r2v: '¥/kg・¥/L 正規化', r3k: 'STL / 3MF 解析', r3v: 'ブラウザ完結 · 送信なし' },
    ru: { baslik: 'Методика расчёта', etiket: 'В реальном времени', r1k: 'Итоговая цена', r1v: 'Цена − Скидка + Доставка', r2k: 'Цена за ед.', r2v: '₽/кг · ₽/л нормализация', r3k: 'Движок STL / 3MF', r3v: 'В браузере · 0 Б загрузки' },
    it: { baslik: 'Metodo di Calcolo', etiket: 'Verifica Live', r1k: 'Totale Reale', r1v: 'Prezzo − Sconto + Sped.', r2k: 'Costo Unitario', r2v: '€/kg · €/L normalizzato', r3k: 'Motore STL / 3MF', r3v: 'Nel browser · 0 B inviati' },
    cn: { baslik: '到手价计算逻辑', etiket: '实时校验', r1k: '真实总价', r1v: '售价 − 优惠 + 运费', r2k: '单位单价', r2v: '¥/kg · ¥/L 标准化', r3k: 'STL / 3MF 引擎', r3v: '纯浏览器本地 · 0 上传' },
  }[kod];
  const heroEtiket = borsaOdak ? 'h2' : 'h1';
  cikti = cikti.replace(
    /<section class="hero">[\s\S]*?<\/section>/,
    `<section class="hero">
      <div class="hero-ic hero-ic-split">
        <div class="hero-sol">
          <span class="hero-rozet">${c.rozet}</span>
          <${heroEtiket}>${c.h1}</${heroEtiket}>
          <p>${c.alt}</p>
          <div class="hero-istatistik">
            <span><b id="heroSiteSayisi">${taramaMagazalari.length}</b> ${c.statMagaza}</span>
            <span>${c.statBirim}</span>
            <span>${c.statEslesme}</span>
          </div>
        </div>
        <aside class="hero-sag" aria-label="${htmlKacis(bpKopya.baslik)}">
          <div class="hero-blueprint">
            <div class="hero-bp-ust">
              <span class="hero-bp-baslik"><svg class="svg-ik" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg> ${htmlKacis(bpKopya.baslik)}</span>
              <span class="hero-bp-etiket">${htmlKacis(bpKopya.etiket)}</span>
            </div>
            <div class="hero-bp-satirlar">
              <div class="hero-bp-satir">
                <span class="hero-bp-ad">${htmlKacis(bpKopya.r1k)}</span>
                <span class="hero-bp-deger">${htmlKacis(bpKopya.r1v)}</span>
              </div>
              <div class="hero-bp-satir">
                <span class="hero-bp-ad">${htmlKacis(bpKopya.r2k)}</span>
                <span class="hero-bp-deger">${htmlKacis(bpKopya.r2v)}</span>
              </div>
              <div class="hero-bp-satir">
                <span class="hero-bp-ad">${htmlKacis(bpKopya.r3k)}</span>
                <span class="hero-bp-deger">${htmlKacis(bpKopya.r3v)}</span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </section>`,
  );

  // Akıllı ürün filtre oluşturucu + bütçe çipleri (SSR yerelleştirilmiş, TR sızıntısız)
  const filtreKopya = {
    en: {
      aria: 'Add quick product filters',
      toggle: 'Quick Filters',
      g1: 'Material',
      m: [
        ['PLA', 'PLA'], ['PLA+', 'PLA+'], ['PETG', 'PETG'], ['TPU', 'TPU'],
        ['ABS', 'ABS'], ['ASA', 'ASA'], ['Resin', 'Resin'],
      ],
      g2: 'Color / Type',
      r: [
        ['Black', 'Black'], ['White', 'White'], ['Gray', 'Gray'], ['Red', 'Red'],
        ['Blue', 'Blue'], ['1kg', '1kg'], ['3D Printer', '3D Printer'], ['Combo', 'Combo'],
      ],
      g3: 'Budget',
      b: [
        { ekle: 'under $15', us: 'under $15', eu: 'under €15', lbl: '≤ $15', usLbl: '≤ $15', euLbl: '≤ €15' },
        { ekle: 'under $25', us: 'under $25', eu: 'under €25', lbl: '≤ $25', usLbl: '≤ $25', euLbl: '≤ €25' },
        { ekle: 'under $400', us: 'under $400', eu: 'under €400', lbl: '≤ $400', usLbl: '≤ $400', euLbl: '≤ €400' },
        { ekle: 'under $800', us: 'under $800', eu: 'under €800', lbl: '≤ $800', usLbl: '≤ $800', euLbl: '≤ €800' },
      ],
      barEtiket: 'Filter:',
      barTumu: 'All',
      barStokVar: 'In Stock',
      barStokYok: 'Out of Stock',
      barKargo: 'Free Shipping',
      barResmi: 'Official Store',
      barTaksit: '0% Installments',
      barBirim: '$/kg Best Value',
    },
    fr: {
      aria: 'Ajouter des filtres produits rapides',
      toggle: 'Filtres rapides',
      g1: 'Matériau',
      m: [
        ['PLA', 'PLA'], ['PLA+', 'PLA+'], ['PETG', 'PETG'], ['TPU', 'TPU'],
        ['ABS', 'ABS'], ['ASA', 'ASA'], ['Résine', 'Résine'],
      ],
      g2: 'Couleur / Type',
      r: [
        ['Noir', 'Noir'], ['Blanc', 'Blanc'], ['Gris', 'Gris'], ['Rouge', 'Rouge'],
        ['Bleu', 'Bleu'], ['1kg', '1kg'], ['Imprimante 3D', 'Imprimante 3D'], ['Combo', 'Combo'],
      ],
      g3: 'Budget',
      b: [
        { ekle: 'sous 15€', lbl: '≤ 15 €' },
        { ekle: 'sous 25€', lbl: '≤ 25 €' },
        { ekle: 'sous 400€', lbl: '≤ 400 €' },
        { ekle: 'sous 800€', lbl: '≤ 800 €' },
      ],
      barEtiket: 'Filtrer :',
      barTumu: 'Tous',
      barStokVar: 'En stock',
      barStokYok: 'Rupture',
      barKargo: 'Livraison gratuite',
      barResmi: 'Boutique officielle',
      barTaksit: 'Paiement en fois',
      barBirim: '€/kg Moins cher',
    },
    ja: {
      aria: 'クイック絞り込みフィルター',
      toggle: 'クイック絞り込み',
      g1: '素材',
      m: [
        ['PLA', 'PLA'], ['PLA+', 'PLA+'], ['PETG', 'PETG'], ['TPU', 'TPU'],
        ['ABS', 'ABS'], ['ASA', 'ASA'], ['レジン', 'レジン'],
      ],
      g2: '色 / タイプ',
      r: [
        ['ブラック', 'ブラック'], ['ホワイト', 'ホワイト'], ['グレー', 'グレー'], ['レッド', 'レッド'],
        ['ブルー', 'ブルー'], ['1kg', '1kg'], ['3Dプリンター', '3Dプリンター'], ['Combo', 'Combo'],
      ],
      g3: '予算',
      b: [
        { ekle: '2500円以下', lbl: '¥2,500以下' },
        { ekle: '4000円以下', lbl: '¥4,000以下' },
        { ekle: '6万円以下', lbl: '6万円以下' },
        { ekle: '10万円以下', lbl: '10万円以下' },
      ],
      barEtiket: '絞り込み:',
      barTumu: 'すべて',
      barStokVar: '在庫あり',
      barStokYok: '在庫切れ',
      barKargo: '送料無料',
      barResmi: '公式ストア',
      barTaksit: '分割払い',
      barBirim: '¥/kg 最安',
    },
    ru: {
      aria: 'Быстрые фильтры поиска',
      toggle: 'Быстрые фильтры',
      g1: 'Материал',
      m: [
        ['PLA', 'PLA'], ['PLA+', 'PLA+'], ['PETG', 'PETG'], ['TPU', 'TPU'],
        ['ABS', 'ABS'], ['ASA', 'ASA'], ['Смола', 'Смола'],
      ],
      g2: 'Цвет / Тип',
      r: [
        ['Чёрный', 'Чёрный'], ['Белый', 'Белый'], ['Серый', 'Серый'], ['Красный', 'Красный'],
        ['Синий', 'Синий'], ['1кг', '1кг'], ['3D-принтер', '3D-принтер'], ['Combo', 'Combo'],
      ],
      g3: 'Бюджет',
      b: [
        { ekle: 'до 1500₽', lbl: '≤ 1 500 ₽' },
        { ekle: 'до 2500₽', lbl: '≤ 2 500 ₽' },
        { ekle: 'до 40000₽', lbl: '≤ 40 000 ₽' },
        { ekle: 'до 80000₽', lbl: '≤ 80 000 ₽' },
      ],
      barEtiket: 'Фильтр:',
      barTumu: 'Все',
      barStokVar: 'В наличии',
      barStokYok: 'Нет в наличии',
      barKargo: 'Бесплатная доставка',
      barResmi: 'Официальный магазин',
      barTaksit: 'Рассрочка 0%',
      barBirim: 'Лучшая цена ₽/кг',
    },
    it: {
      aria: 'Aggiungi filtri rapidi',
      toggle: 'Filtri rapidi',
      g1: 'Materiale',
      m: [
        ['PLA', 'PLA'], ['PLA+', 'PLA+'], ['PETG', 'PETG'], ['TPU', 'TPU'],
        ['ABS', 'ABS'], ['ASA', 'ASA'], ['Resina', 'Resina'],
      ],
      g2: 'Colore / Tipo',
      r: [
        ['Nero', 'Nero'], ['Bianco', 'Bianco'], ['Grigio', 'Grigio'], ['Rosso', 'Rosso'],
        ['Blu', 'Blu'], ['1kg', '1kg'], ['Stampante 3D', 'Stampante 3D'], ['Combo', 'Combo'],
      ],
      g3: 'Budget',
      b: [
        { ekle: 'sotto 15€', lbl: '≤ 15 €' },
        { ekle: 'sotto 25€', lbl: '≤ 25 €' },
        { ekle: 'sotto 400€', lbl: '≤ 400 €' },
        { ekle: 'sotto 800€', lbl: '≤ 800 €' },
      ],
      barEtiket: 'Filtra:',
      barTumu: 'Tutti',
      barStokVar: 'Disponibile',
      barStokYok: 'Esaurito',
      barKargo: 'Spedizione gratuita',
      barResmi: 'Negozio ufficiale',
      barTaksit: 'Rate 0%',
      barBirim: 'Miglior €/kg',
    },
    cn: {
      aria: '添加快捷筛选条件',
      toggle: '快捷筛选',
      g1: '材料',
      m: [
        ['PLA', 'PLA'], ['PLA+', 'PLA+'], ['PETG', 'PETG'], ['TPU', 'TPU'],
        ['ABS', 'ABS'], ['ASA', 'ASA'], ['光敏树脂', '光敏树脂'],
      ],
      g2: '颜色 / 类型',
      r: [
        ['黑色', '黑色'], ['白色', '白色'], ['灰色', '灰色'], ['红色', '红色'],
        ['蓝色', '蓝色'], ['1kg', '1kg'], ['3D打印机', '3D打印机'], ['套装', '套装'],
      ],
      g3: '预算',
      b: [
        { ekle: '80元以内', lbl: '≤ ¥80' },
        { ekle: '150元以内', lbl: '≤ ¥150' },
        { ekle: '2500元以内', lbl: '≤ ¥2500' },
        { ekle: '5000元以内', lbl: '≤ ¥5000' },
      ],
      barEtiket: '筛选：',
      barTumu: '全部',
      barStokVar: '有货',
      barStokYok: '缺货',
      barKargo: '包邮',
      barResmi: '官方旗舰店',
      barTaksit: '免息分期',
      barBirim: '¥/kg 最低单价',
    },
  }[kod];

  const adAramaAracHtml = `<div id="adAramaAracCubugu" class="ad-arama-araclar" aria-label="${htmlKacis(filtreKopya.aria)}" hidden>
        <div class="ad-filtre-satir">
          <span class="ad-filtre-grup-etiket">${htmlKacis(filtreKopya.g1)}</span>
          ${filtreKopya.m.map(([v, l]) => `<button type="button" class="ad-filtre-cip" data-ekle="${htmlKacis(v)}">${htmlKacis(l)}</button>`).join('\n          ')}
        </div>
        <div class="ad-filtre-satir">
          <span class="ad-filtre-grup-etiket">${htmlKacis(filtreKopya.g2)}</span>
          ${filtreKopya.r.map(([v, l]) => `<button type="button" class="ad-filtre-cip" data-ekle="${htmlKacis(v)}">${htmlKacis(l)}</button>`).join('\n          ')}
        </div>
        <div class="ad-filtre-satir">
          <span class="ad-filtre-grup-etiket">${htmlKacis(filtreKopya.g3)}</span>
          ${filtreKopya.b.map(x => `<button type="button" class="ad-filtre-cip ad-filtre-butce" data-butce="1" data-ekle="${htmlKacis(x.ekle)}"${x.us ? ` data-ekle-us="${htmlKacis(x.us)}" data-ekle-eu="${htmlKacis(x.eu)}" data-lbl-us="${htmlKacis(x.usLbl)}" data-lbl-eu="${htmlKacis(x.euLbl)}"` : ''}>${htmlKacis(x.lbl)}</button>`).join('\n          ')}
        </div>
      </div>`;

  // /en sayfasında US (USD) ↔ EU (EUR) anlık bölge geçişi
  if (kod === 'en') {
    cikti = cikti.replace(
      /<div class="arama-modu"[\s\S]*?<\/div>/,
      (eslesen) => `<div class="arama-modu-ust">
        ${eslesen}
        <div class="bolge-pazar-secici" id="bolgePazarSecici" role="group" aria-label="Search region">
          <button type="button" class="bolge-pazar-btn aktif" data-bolge-market="us" data-bolge-currency="USD" aria-pressed="true">US · USD ($)</button>
          <button type="button" class="bolge-pazar-btn" data-bolge-market="eu" data-bolge-currency="EUR" aria-pressed="false">EU · EUR (€)</button>
        </div>
      </div>`,
    );
  }

  cikti = cikti
    .replace('aria-label="Arama modu"', `aria-label="${htmlKacis(kod === 'fr' ? 'Mode de recherche' : (kod === 'ja' ? '検索モード' : (kod === 'ru' ? 'Режим поиска' : (kod === 'it' ? 'Modalità di ricerca' : (kod === 'cn' ? '搜索模式' : 'Search mode')))))}"`)
    .replace('Otomatik', c.modOto)
    .replaceAll('Linkte ara', c.modLink)
    .replaceAll('Ürün adıyla ara', c.modAd)
    .replace(/<div id="adAramaAracCubugu"[\s\S]*?(?=\s*<div class="hibrit-sarmal">)/, adAramaAracHtml + '\n')
    .replace(/(<input[^>]*id="urunUrl"[^>]*placeholder=")[^"]*(")/, `$1${htmlKacis(c.placeholderOto)}$2`)
    .replace('<button type="submit" id="araBtn">Fiyatları Bul</button>', `<button type="submit" id="araBtn">${c.araBtn}</button>`)
    .replace(
      /<div class="hizli-arama">[\s\S]*?<\/div>/,
      `<div class="hizli-arama">
        <span class="hizli-etiket">${c.populerEtiket}</span>
        ${c.ornekler.map(o => `<button type="button" class="hizli-cip" data-hizli="${htmlKacis(o)}">${htmlKacis(o)}</button>`).join('\n        ')}
        <button type="button" id="hizliFiltreToggle" class="hizli-filtre-toggle" aria-expanded="false" aria-controls="adAramaAracCubugu">${htmlKacis(filtreKopya.toggle)}</button>
        <a class="hizli-filtre-toggle" href="${htmlKacis(nav.renk)}">${htmlKacis(nav.renkAd)}</a>
      </div>`,
    )
    .replace(
      /<p class="hibrit-ipucu">[\s\S]*?<\/p>/,
      `<p class="hibrit-ipucu">${c.ipucu} (<b id="kartSiteSayisi">${taramaMagazalari.length}</b> ${c.statMagaza})</p>`,
    )
    .replace('<span class="filtre-etiket">Filtrele:</span>', `<span class="filtre-etiket">${htmlKacis(filtreKopya.barEtiket)}</span>`)
    .replace('<button type="button" class="filtre-chip aktif" data-filtre="hepsi">Tümü</button>', `<button type="button" class="filtre-chip aktif" data-filtre="hepsi">${htmlKacis(filtreKopya.barTumu)}</button>`)
    .replace('<button type="button" class="filtre-chip" data-filtre="stokta_var">Stokta Var</button>', `<button type="button" class="filtre-chip" data-filtre="stokta_var">${htmlKacis(filtreKopya.barStokVar)}</button>`)
    .replace('<button type="button" class="filtre-chip" data-filtre="stokta_yok">Stokta Yok</button>', `<button type="button" class="filtre-chip" data-filtre="stokta_yok">${htmlKacis(filtreKopya.barStokYok)}</button>`)
    .replace('<button type="button" class="filtre-chip" data-filtre="kargo">Kargo Bedava</button>', `<button type="button" class="filtre-chip" data-filtre="kargo">${htmlKacis(filtreKopya.barKargo)}</button>`)
    .replace('<button type="button" class="filtre-chip" data-filtre="resmi">Resmi Satıcı</button>', `<button type="button" class="filtre-chip" data-filtre="resmi">${htmlKacis(filtreKopya.barResmi)}</button>`)
    .replace('<button type="button" class="filtre-chip" data-filtre="taksit">Vade Farksız Taksit</button>', `<button type="button" class="filtre-chip" data-filtre="taksit">${htmlKacis(filtreKopya.barTaksit)}</button>`)
    .replace(/<button type="button" id="sidebarMobilToggle"[\s\S]*?<\/aside>(?:\s*<button type="button" id="sbAcBtn"[\s\S]*?<\/button>)?/, sidebarGlobalHtml(kod))
    .replace('<button type="button" class="filtre-chip birim-sirala-chip" data-filtre="birim_kg">₺/kg En Ucuz</button>', `<button type="button" class="filtre-chip birim-sirala-chip" data-filtre="birim_kg">${htmlKacis(filtreKopya.barBirim)}</button>`);

  // 4) STL hızlı hesap kutusu + Alt mağaza listesi başlığı
  cikti = cikti
    .replace(/<h2 id="stlHizliBaslik" class="stl-hizli-baslik">[\s\S]*?<\/h2>/, `<h2 id="stlHizliBaslik" class="stl-hizli-baslik">${c.stlBaslik}</h2>`)
    .replace('<span class="stl-hizli-gizlilik">Dosya cihazından çıkmaz</span>', `<span class="stl-hizli-gizlilik">${c.stlGizlilik}</span>`)
    .replace('<b>STL / 3MF dosyanı buraya bırak</b>', `<b>${c.stlBirakAna}</b>`)
    .replace('<span class="stl-hizli-alt">Modeline yetecek en ucuz filamenti ve parça başı maliyeti anında hesaplarız</span>', `<span class="stl-hizli-alt">${c.stlBirakAlt}</span>`)
    .replace('<span class="stl-hizli-rozet">Anında · sunucusuz</span>', `<span class="stl-hizli-rozet">${c.stlRozet}</span>`)
    .replace(/Kâr, elektrik ve amortismanla tam maliyet hesabı →/g, c.stlDetay)
    .replace('<h2 class="bolum-baslik">Siteler araştırılıyor…</h2>', `<h2 class="bolum-baslik">${c.durumBaslik}</h2>`)
    .replace('<button type="button" id="iptalBtn" class="iptal-btn">✕ İptal</button>', `<button type="button" id="iptalBtn" class="iptal-btn">${c.iptalBtn}</button>`)
    .replace(/<section class="seo-rehber-kart"[\s\S]*?<\/section>/, anaSeoRehberKartHtml(kod))
    .replace(/<p>\s*Fiyatlar sitelerden anlık okunur;[\s\S]*?<\/p>/, `<p>${htmlKacis(sz.baslik.footerNot)}</p>`)
    .replace(/<p class="afiliye-bildirim" id="afiliyeBildirim" hidden>[\s\S]*?<\/p>/, `<p class="afiliye-bildirim" id="afiliyeBildirim" hidden>${
      kod === 'fr'
        ? '<b>Transparence :</b> Les liens « Voir l’offre » peuvent contenir un paramètre d’affiliation. Cela <b>ne modifie jamais le prix, le classement ni le choix du moins cher</b> et n’entraîne <b>aucun surcoût</b>.'
        : (kod === 'ja'
          ? '<b>透明性ポリシー:</b> 「ショップへ」リンクにはアフィリエイト紹介パラメータが含まれる場合がありますが、<b>価格・順位・最安判定には一切影響せず</b>、購入者への<b>追加費用もありません</b>。'
          : (kod === 'ru'
            ? '<b>Прозрачность:</b> Ссылки на магазины могут содержать партнёрский параметр. Это <b>никогда не влияет на цену, сортировку и выбор самого дешёвого предложения</b> и не добавляет <b>никаких наценок</b>.'
            : (kod === 'it'
              ? '<b>Trasparenza:</b> I link verso i negozi possono contenere parametri di affiliazione. Ciò <b>non modifica mai il prezzo, la classifica né la scelta del più conveniente</b> e non aggiunge <b>alcun costo</b>.'
              : (kod === 'cn'
                ? '<b>透明度声明：</b>部分跳转链接可能包含推广参数，但这<b>绝不影响商品价格、排序或最低价判定</b>，且不会向您收取任何<b>额外费用</b>。'
                : '<b>Transparency:</b> Outbound store links may contain affiliate referral parameters. This <b>never changes prices, rankings, or lowest-price selection</b> and adds <b>zero extra cost</b> to you.'))))
    }</p>`)
    .replace('Karşılaştırılan siteler (<span id="footerSiteSayisi">—</span>):', `${c.magazaListeBaslik} (<span id="footerSiteSayisi">${taramaMagazalari.length}</span>):`)
    .replace('<a class="footer-marka-alan" href="/" rel="home">baskihesap.tech</a>', `<a class="footer-marka-alan" href="${htmlKacis(GLOBAL_ANA_YOLLARI[kod])}" rel="home">baskihesap.tech</a>`)
    .replace(/<nav class="footer-hub"[\s\S]*?<\/nav>/, footerHubHtml(kod))
    .replace('<span id="genelToastMetin" class="mikro-toast-metin">Bağlantı kopyalandı!</span>', `<span id="genelToastMetin" class="mikro-toast-metin">${kod === 'fr' ? 'Lien copié !' : (kod === 'ja' ? 'リンクをコピーしました！' : (kod === 'ru' ? 'Ссылка скопирована!' : (kod === 'it' ? 'Link copiato!' : (kod === 'cn' ? '链接已复制！' : 'Link copied!'))))}</span>`)
    .replace('<ul id="footerSiteler" class="footer-siteler"></ul>', `<ul id="footerSiteler" class="footer-siteler">${bolgeMagazalari.length ? bolgeMagazalari.map(m => `<li>${htmlKacis(m.name)}</li>`).join('') : `<li>${htmlKacis(kod === 'ru' ? 'Магазины региона Россия скоро будут добавлены' : (kod === 'it' ? 'I negozi della regione Italia saranno aggiunti a breve' : (kod === 'cn' ? '中国区店铺即将陆续接入' : 'Regional stores coming soon')))}</li>`}</ul>`);

  cikti = cikti.replace(
    /<section id="crealityKampanyaAlani"[\s\S]*?<\/section>/,
    anaSayfaKampanyaBannerHtml(kod),
  );

  cikti = anaBolumleriYerellestirHtml(kod, nav, cikti);

  if (borsaOdak) {
    const urunler = Array.isArray(borsaVerisi?.urunler) ? borsaVerisi.urunler : [];
    const ssrKartlar = urunler.map((u) => {
      const fiyatStr = Number.isFinite(Number(u.fiyat)) ? formatPara(u.fiyat, c.currency, sz.para.yerel) : '—';
      const href = htmlKacis(u.url || nav.borsa);
      return `<a class="vitrin-kart" href="${href}" target="_blank" rel="noopener sponsored">`
        + `<div class="vitrin-kart-ust"><span class="vitrin-site">${htmlKacis(u.site || '')}</span>`
        + `<span class="vitrin-rozet">${u.dip ? bm.dipRozet : bm.stokRozet}</span></div>`
        + `<div class="vitrin-urun">${htmlKacis(u.ad || '')}</div>`
        + `<div class="vitrin-fiyat-satir"><strong class="vitrin-fiyat">${htmlKacis(fiyatStr)}</strong>`
        + `<span class="vitrin-kargo">${htmlKacis(u.birimMetni || u.kargo || bm.stokta)}</span></div>`
        + `</a>`;
    }).join('');

    cikti = cikti
      .replace('<section id="vitrinAlani" class="vitrin" aria-labelledby="vitrinBaslik" hidden>', '<section id="vitrinAlani" class="vitrin" aria-labelledby="vitrinBaslik">')
      .replace('<h2 id="vitrinBaslik" class="bolum-baslik">', '<h1 id="vitrinBaslik" class="bolum-baslik">')
      .replace(new RegExp(`${ANA_BOLUM_KOPYA[kod].vitrinBaslik.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*</h2>`), `${bm.h1}\n          </h1>`)
      .replace(
        '<div id="vitrinCipleri"',
        `<div class="geo-ozet" style="margin:0 0 12px;padding:10px 14px;border-radius:10px;border:1px solid var(--cizgi);font-size:13.5px;line-height:1.55"><b>${htmlKacis(bm.ozetPrefix)}</b> ${htmlKacis(globalGeoOzet)} <a href="/en/market-index">${htmlKacis(bm.endeksLink)}</a></div>\n      <div id="vitrinCipleri"`,
      )
      .replace('<div id="vitrinGrid" class="vitrin-grid" aria-busy="false" aria-live="polite"></div>', `<div id="vitrinGrid" class="vitrin-grid" aria-busy="false" aria-live="polite">${ssrKartlar}</div>`);
  }

  // 5) Gerçek app.js ortam nesnesi + dinamik UI çevirmeni
  cikti = ortamBetigiEnjekteEt(cikti, 'app.js', ortam, ['/para.js', '/i18n-global.js']);

  cikti = nitelikAriaYerellestir(cikti, kod);

  return cikti;
}

export function globalAyarlarSayfasiHtml(dil = 'en', tabanUrl = '') {
  const kod = ['en', 'fr', 'ja', 'ru', 'it', 'cn'].includes(normalizeDil(dil)) ? normalizeDil(dil) : 'en';
  const sz = sozlukGetir(kod);
  const nav = navYollariGetir(kod);
  const taramaMagazalari = taramaAdaptersByMarket(sz.meta.market);
  const c = {
    en: {
      title: 'Price Alerts &amp; Preferences — Baski Hesap',
      h1a: 'Tracked Products &amp; Price Alerts',
      p1: 'Tracked product prices are re-checked automatically throughout the day; you receive an instant browser notification whenever a price drops below your target or the cheapest store changes. You can update target prices anytime.',
      yukleniyor: 'Loading…',
      h1b: 'Notifications &amp; Display Preferences',
      p2: 'No sign-up or email required: receive instant price-drop alerts via browser Web Push on this device and switch between light or dark themes.',
      durumBekle: 'Checking browser notification status…',
      aboneBtn: 'Enable Notifications',
      testBtn: 'Send Test Notification',
      temaBtn: 'Toggle Theme',
      footerSitelerBaslik: 'Stores compared in this region',
    },
    fr: {
      title: 'Alertes Prix &amp; Préférences — Baski Hesap',
      h1a: 'Produits suivis &amp; Alertes prix',
      p1: 'Les prix des produits suivis sont vérifiés régulièrement ; vous recevez une alerte navigateur instantanée dès que le tarif passe sous votre prix cible ou qu’une boutique moins chère apparaît. Modifiez votre prix cible à tout moment.',
      yukleniyor: 'Chargement…',
      h1b: 'Notifications &amp; Apparence',
      p2: 'Aucun compte ni e-mail requis : activez les alertes Web Push directement sur cet appareil et choisissez le thème clair ou sombre.',
      durumBekle: 'Vérification de l’état des notifications…',
      aboneBtn: 'Activer les notifications',
      testBtn: 'Envoyer une notification test',
      temaBtn: 'Changer de thème',
      footerSitelerBaslik: 'Boutiques comparées dans cette région',
    },
    ja: {
      title: '価格アラート &amp; 設定 — Baski Hesap',
      h1a: '追跡中の商品 &amp; 価格アラート',
      p1: '追跡設定した商品の価格は日中に定期チェックされ、目標価格を下回った際や最安ショップが入れ替わった際にブラウザへ即時通知されます。目標価格はいつでも更新できます。',
      yukleniyor: '読み込み中…',
      h1b: '通知 &amp; 表示設定',
      p2: '会員登録やメールアドレスは不要です。この端末のブラウザ通知（Web Push）で値下げを受け取り、ライト／ダークテーマを切り替えられます。',
      durumBekle: 'ブラウザ通知の状態を確認中…',
      aboneBtn: '通知を有効にする',
      testBtn: 'テスト通知を送信',
      temaBtn: 'テーマを切り替え',
      footerSitelerBaslik: 'この地域の比較対象ストア',
    },
    ru: {
      title: 'Алерты цен и настройки — Baski Hesap Россия',
      h1a: 'Отслеживаемые товары и алерты цен',
      p1: 'Цены отслеживаемых товаров регулярно перепроверяются в течение дня: вы получите мгновенное уведомление в браузере, как только цена опустится ниже целевой или изменится самый выгодный магазин.',
      yukleniyor: 'Загрузка…',
      h1b: 'Уведомления и оформление',
      p2: 'Без регистрации и e-mail: включите мгновенные Web Push уведомления о снижении цен на этом устройстве и переключите светлую или тёмную тему.',
      durumBekle: 'Проверка статуса уведомлений браузера…',
      aboneBtn: 'Включить уведомления',
      testBtn: 'Отправить тестовое уведомление',
      temaBtn: 'Переключить тему',
      footerSitelerBaslik: 'Сравниваемые магазины региона',
    },
    it: {
      title: 'Avvisi Prezzo e Preferenze — Baski Hesap Italia',
      h1a: 'Prodotti seguiti e Avvisi di prezzo',
      p1: 'I prezzi dei prodotti seguiti vengono ricontrollati automaticamente durante la giornata: riceverai una notifica istantanea nel browser appena il prezzo scende sotto il tuo obiettivo o cambia il negozio più conveniente.',
      yukleniyor: 'Caricamento…',
      h1b: 'Notifiche e Aspetto',
      p2: 'Senza account né e-mail: attiva le notifiche Web Push su questo dispositivo per i ribassi e scegli tra tema chiaro e scuro.',
      durumBekle: 'Verifica stato notifiche browser…',
      aboneBtn: 'Attiva notifiche',
      testBtn: 'Invia notifica di test',
      temaBtn: 'Cambia tema',
      footerSitelerBaslik: 'Negozi confrontati in questa regione',
    },
    cn: {
      title: '降价提醒与偏好设置 — Baski Hesap 中国',
      h1a: '正在追踪的商品与降价提醒',
      p1: '系统每日自动复检您追踪的商品价格；当价格跌破目标价或最低价店铺发生变更时，您将立即收到浏览器降价通知，随时可修改目标价。',
      yukleniyor: '加载中…',
      h1b: '通知与界面设置',
      p2: '无需注册或邮箱：直接在当前设备开启 Web Push 浏览器降价提醒，并自由切换浅色或深色主题。',
      durumBekle: '正在检测浏览器通知状态…',
      aboneBtn: '开启降价通知',
      testBtn: '发送测试通知',
      temaBtn: '切换主题',
      footerSitelerBaslik: '本区域比价店铺',
    },
  }[kod];

  const ortam = {
    dil: kod,
    market: sz.meta.market,
    currency: sz.para.kod,
    yerel: sz.para.yerel,
    tabanYol: nav.ana,
  };

  let cikti = ortakKlonSayfaHazirla(ayarlarSablonOku(), {
    kod, tabanUrl, yolHaritasi: AYARLAR_YOL_HARITASI, aktifNav: 'ayarlar',
    title: c.title, desc: c.p2, ogTitle: c.title, ogDesc: c.p2,
  });

  cikti = cikti
    .replace('<h1>Takip edilen ürünler &amp; fiyat alarmlarım</h1>', `<h1>${c.h1a}</h1>`)
    .replace(/Takibe aldığınız ürünlerin fiyatları gün içinde düzenli kontrol edilir;[\s\S]*?<\/p>/, `${c.p1}</p>`)
    .replace('<div id="takipListesi"><p class="alt-not">Yükleniyor…</p></div>', `<div id="takipListesi"><p class="alt-not">${c.yukleniyor}</p></div>`)
    .replace('<h2>Bildirimler &amp; görünüm tercihleri</h2>', `<h2>${c.h1b}</h2>`)
    .replace(/Üyelik veya e-posta gerekmez:[\s\S]*?<\/p>/, `${c.p2}</p>`)
    .replace('<div class="gorev-durumu" id="pushDurumKutusu">Tarayıcı bildirim durumu kontrol ediliyor…</div>', `<div class="gorev-durumu" id="pushDurumKutusu">${c.durumBekle}</div>`)
    .replace('<button type="button" class="kaydet-btn" id="pushAboneBtn">Bildirimleri Etkinleştir</button>', `<button type="button" class="kaydet-btn" id="pushAboneBtn">${c.aboneBtn}</button>`)
    .replace('<button type="button" class="kaydet-btn ikincil" id="pushTestBtn">Örnek Bildirim Gönder</button>', `<button type="button" class="kaydet-btn ikincil" id="pushTestBtn">${c.testBtn}</button>`)
    .replace('<button type="button" class="ikincil-btn" id="temaTercihBtn">Temayı Değiştir</button>', `<button type="button" class="ikincil-btn" id="temaTercihBtn">${c.temaBtn}</button>`)
    .replace(/<p>\s*Fiyatlar sitelerden anlık okunur;[\s\S]*?<\/p>/, `<p>${htmlKacis(sz.baslik.footerNot)}</p>`)
    .replace('Karşılaştırılan siteler (<span id="footerSiteSayisi">—</span>):', `${htmlKacis(c.footerSitelerBaslik)} (<span id="footerSiteSayisi">${taramaMagazalari.length}</span>):`)
    .replace('<ul id="footerSiteler" class="footer-siteler"></ul>', `<ul id="footerSiteler" class="footer-siteler">${taramaMagazalari.length ? taramaMagazalari.map(m => `<li>${htmlKacis(m.name)}</li>`).join('') : `<li>${htmlKacis(kod === 'ru' ? 'Магазины региона Россия скоро будут добавлены' : (kod === 'it' ? 'I negozi della regione Italia saranno aggiunti a breve' : (kod === 'cn' ? '中国区店铺即将陆续接入' : 'Regional stores coming soon')))}</li>`}</ul>`);

  cikti = ortamBetigiEnjekteEt(cikti, 'ayarlar.js', ortam, ['/para.js', '/i18n-global.js']);

  return cikti;
}

const EMBED_KOPYA = Object.freeze({
  en: {
    title: 'Embed Live 3D Printer & Filament Price Widget — Baski Hesap',
    desc: 'Add a lightweight (<15 KB), zero-tracker live price widget to your 3D printing review blog. Shows real-time lowest in-stock prices across US, EU/FR, JP and TR stores.',
    rozet: 'For 3D Printing Blogs, Reviewers & YouTubers',
    h1: 'Embed a <b>Live Price Box</b> that never goes out of date',
    alt: 'Stop maintaining broken store links in older 3D printer reviews. Drop one 320x180 iframe and show readers live stock, shipping, and currency-localized pricing.',
    ayarBaslik: '1. Configure your widget',
    marketLbl: 'Region & Currency',
    modLbl: 'Button Mode (Affiliate-Friendly)',
    modTam: 'Full Card — Cheapest Store Buy CTA',
    modSade: 'Blogger-Friendly — "Compare all stores" only (keeps your Buy button primary)',
    temaLbl: 'Theme',
    temaKoyu: 'Dark',
    temaAcik: 'Light',
    urunLbl: 'Product name or slug',
    urunPh: 'e.g. Bambu Lab P1S, ELEGOO Saturn 4 Ultra, eSUN PLA+',
    refLbl: 'Your blog tag (optional ref)',
    refPh: 'e.g. my-3d-blog',
    ornekBaslik: 'Live tracked products in this region (click to load):',
    ornekYukle: 'Loading live products…',
    ornekBos: 'No pre-cached items in this market yet — type any product query above.',
    onizlemeBaslik: '2. Live preview & iframe code',
    kopyalaBtn: 'Copy <iframe> HTML',
    kopyalandi: 'Copied!',
    notBaslik: 'Optional editorial credit snippet:',
    kopyalaAtifBtn: 'Copy credit',
    nedenBaslik: 'Why reviewers & editors add Baski Hesap',
    nedenler: [
      ['<15 KB & Zero Trackers', 'Pure vanilla HTML/CSS/JS inside a sandboxed iframe. No cookies, no third-party analytics, lazy-loaded by default.'],
      ['Keep Your Primary Affiliate Link', 'Switch Mode to "Compare all stores" so readers keep clicking your main Buy button while seeing multi-store price verification alongside it.'],
      ['US · FR/EU · JP · TR Multi-Currency', 'Automatically formats USD ($), EUR (€), JPY (¥), or TRY (₺) from verified live store inventory.'],
    ],
  },
  fr: {
    title: 'Intégrer un Widget Prix Imprimante 3D & Filament en Direct — Baski Hesap',
    desc: 'Ajoutez un encart prix léger (<15 Ko, zéro traceur) dans vos tests d’imprimantes 3D : stock et meilleur tarif en direct.',
    rozet: 'Pour Blogs Impression 3D & Testeurs',
    h1: 'Intégrez un <b>bloc prix en direct</b> toujours à jour',
    alt: 'Fini les liens cassés dans vos anciens tests. Une seule balise iframe affiche le stock et le tarif le plus bas en € / $ / ¥.',
    ayarBaslik: '1. Configurer le widget',
    marketLbl: 'Région & Devise',
    modLbl: 'Mode du bouton CTA',
    modTam: 'Complet — Bouton Boutique la moins chère',
    modSade: 'Mode Blogueur — "Comparer les boutiques" uniquement (préserve votre lien principal)',
    temaLbl: 'Thème',
    temaKoyu: 'Sombre',
    temaAcik: 'Clair',
    urunLbl: 'Produit ou mot-clé',
    urunPh: 'ex: Bambu Lab P1S, ELEGOO Saturn 4 Ultra',
    refLbl: 'Identifiant blog (ref optionnel)',
    refPh: 'ex: mon-blog-3d',
    ornekBaslik: 'Produits suivis en direct dans cette région :',
    ornekYukle: 'Chargement des produits…',
    ornekBos: 'Saisissez un nom de produit ci-dessus pour prévisualiser.',
    onizlemeBaslik: '2. Aperçu en direct & code iframe',
    kopyalaBtn: 'Copier le code <iframe>',
    kopyalandi: 'Copié !',
    notBaslik: 'Mention éditoriale optionnelle :',
    kopyalaAtifBtn: 'Copier la mention',
    nedenBaslik: 'Pourquoi les testeurs l’adoptent',
    nedenler: [
      ['<15 Ko sans traceur', 'Aucun script externe ni cookie : chargement différé (`loading="lazy"`).'],
      ['Compatible avec vos liens affiliés', 'Le mode « Comparer les boutiques » complète votre bouton d’achat principal sans le concurrencer.'],
      ['Multi-devises (€ / $ / ¥ / ₺)', 'Affichage automatique selon la région choisie.'],
    ],
  },
  ja: {
    title: '3Dプリンター・フィラメントリアルタイム価格ウィジェット埋め込み — Baski Hesap',
    desc: 'ブログやレビュー記事に軽量（15KB未満・トラッカー無し）のリアルタイム最安値iframeカードを1行で埋め込めます。',
    rozet: '3Dプリンターレビュー・ブログ編集者向け',
    h1: '記事の価格リンク切れを防ぐ<b>リアルタイム価格ウィジェット</b>',
    alt: '過去のレビュー記事でも常に最新の在庫と最安ショップを表示。アフィリエイトリンクと競合しない「全ショップ比較」モードにも対応。',
    ayarBaslik: '1. ウィジェット設定',
    marketLbl: '地域・通貨',
    modLbl: 'CTAボタンモード',
    modTam: '標準 — 最安ショップ購入ボタン',
    modSade: 'ブロガー向け — 「全ショップを比較」のみ（既存リンクと競合しません）',
    temaLbl: 'テーマ',
    temaKoyu: 'ダーク',
    temaAcik: 'ライト',
    urunLbl: '商品名・検索キーワード',
    urunPh: '例: Bambu Lab P1S, eSUN PLA+',
    refLbl: 'ブログ識別タグ（任意 ref）',
    refPh: '例: my-3d-blog',
    ornekBaslik: 'この地域の追跡中商品（クリックで選択）:',
    ornekYukle: '読み込み中…',
    ornekBos: '上の入力欄に商品名を入力してください。',
    onizlemeBaslik: '2. ライブプレビュー & iframeコード',
    kopyalaBtn: '<iframe> コードをコピー',
    kopyalandi: 'コピーしました',
    notBaslik: '任意の出典クレジット表記:',
    kopyalaAtifBtn: '表記をコピー',
    nedenBaslik: '導入メリット',
    nedenler: [
      ['15KB未満・外部トラッカー無し', '軽量なスタンドアロンiframeでページ表示速度に影響しません。'],
      ['既存アフィリエイトと両立', '「全ショップを比較」モードを使えば、記事内のメイン購入ボタンを邪魔しません。'],
      ['多通貨対応（$ / € / ¥ / ₺）', '市場に合わせて自動通貨フォーマット。'],
    ],
  },
  ru: {
    title: 'Встраиваемый виджет живых цен 3D-принтеров и филамента — Baski Hesap',
    desc: 'Добавьте лёгкий (<15 КБ, без трекеров) виджет актуальных цен в ваш блог или обзор 3D-принтеров в рублях (₽), USD, EUR или JPY.',
    rozet: 'Для блогов, обзорщиков и YouTube-каналов о 3D-печати',
    h1: 'Встройте <b>блок живых цен</b>, который никогда не устареет',
    alt: 'Забудьте о битых ссылках в старых обзорах. Один компактный iframe 320×180 показывает актуальное наличие и лучшую цену в ₽ / $ / € / ¥.',
    ayarBaslik: '1. Настройте виджет',
    marketLbl: 'Регион и валюта',
    modLbl: 'Режим кнопки CTA',
    modTam: 'Полная карточка — переход в самый дешёвый магазин',
    modSade: 'Для блогеров — только «Сравнить магазины» (не мешает вашей основной ссылке)',
    temaLbl: 'Тема',
    temaKoyu: 'Тёмная',
    temaAcik: 'Светлая',
    urunLbl: 'Название товара или slug',
    urunPh: 'напр. Bambu Lab P1S, ELEGOO Saturn 4 Ultra, eSUN PLA+',
    refLbl: 'Тег блога (необязательный ref)',
    refPh: 'напр. my-3d-blog',
    ornekBaslik: 'Отслеживаемые товары региона (нажмите для выбора):',
    ornekYukle: 'Загрузка товаров…',
    ornekBos: 'В этом регионе пока нет кэшированных товаров — введите любой запрос выше.',
    onizlemeBaslik: '2. Живой предпросмотр и код iframe',
    kopyalaBtn: 'Копировать HTML <iframe>',
    kopyalandi: 'Скопировано!',
    notBaslik: 'Необязательная подпись источника:',
    kopyalaAtifBtn: 'Копировать подпись',
    nedenBaslik: 'Почему авторы обзоров выбирают Baski Hesap',
    nedenler: [
      ['<15 КБ и без трекеров', 'Чистый HTML/CSS/JS внутри iframe, без cookies и сторонней аналитики, с отложенной загрузкой.'],
      ['Совместим с вашими партнёрскими ссылками', 'Режим «Сравнить магазины» дополняет вашу главную кнопку покупки проверкой цен по рынку.'],
      ['Мультивалютность (₽ / $ / € / ¥ / ₺)', 'Автоматическое форматирование цен под выбранный регион.'],
    ],
  },
  it: {
    title: 'Widget Prezzi Live Stampanti 3D e Filamenti da Incorporare — Baski Hesap',
    desc: 'Aggiungi un widget leggero (<15 KB, zero tracker) con i prezzi in tempo reale al tuo blog o recensione di stampanti 3D in Euro (€), USD, JPY o RUB.',
    rozet: 'Per Blog di Stampa 3D, Recensori e YouTuber',
    h1: 'Incorpora un <b>riquadro prezzi live</b> sempre aggiornato',
    alt: 'Basta link rotti nelle vecchie recensioni. Un solo iframe 320×180 mostra disponibilità reale e miglior prezzo in € / $ / ¥ / ₽.',
    ayarBaslik: '1. Configura il widget',
    marketLbl: 'Regione e Valuta',
    modLbl: 'Modalità pulsante CTA',
    modTam: 'Scheda completa — vai al negozio più conveniente',
    modSade: 'Modalità Blogger — solo «Confronta negozi» (mantiene il tuo link principale)',
    temaLbl: 'Tema',
    temaKoyu: 'Scuro',
    temaAcik: 'Chiaro',
    urunLbl: 'Nome prodotto o slug',
    urunPh: 'es. Bambu Lab P1S, ELEGOO Saturn 4 Ultra, eSUN PLA+',
    refLbl: 'Tag del tuo blog (ref opzionale)',
    refPh: 'es. mio-blog-3d',
    ornekBaslik: 'Prodotti monitorati nella regione (clicca per caricare):',
    ornekYukle: 'Caricamento prodotti…',
    ornekBos: 'Nessun prodotto in cache per questa regione — digita una ricerca qui sopra.',
    onizlemeBaslik: '2. Anteprima live e codice iframe',
    kopyalaBtn: 'Copia HTML <iframe>',
    kopyalandi: 'Copiato!',
    notBaslik: 'Credito editoriale opzionale:',
    kopyalaAtifBtn: 'Copia credito',
    nedenBaslik: 'Perché i recensori scelgono Baski Hesap',
    nedenler: [
      ['<15 KB e zero tracker', 'HTML/CSS/JS puro in iframe isolato, senza cookie né script di terze parti, con caricamento lazy.'],
      ['Compatibile con i tuoi link affiliati', 'La modalità «Confronta negozi» affianca il tuo pulsante acquisto principale senza sostituirlo.'],
      ['Multi-valuta (€ / $ / ¥ / ₽ / ₺)', 'Formattazione automatica dei prezzi per la regione scelta.'],
    ],
  },
  cn: {
    title: '嵌入 3D 打印机与耗材实时价格挂件 — Baski Hesap',
    desc: '在您的 3D 打印评测博客中添加轻量（<15 KB，零追踪器）实时价格挂件，支持人民币（¥）、USD、EUR、JPY 等多币种。',
    rozet: '专为 3D 打印博主、评测作者与视频创作者打造',
    h1: '嵌入永不过期的<b>实时价格卡片</b>',
    alt: '告别旧评测文章里的失效店铺链接。仅需一段 320×180 iframe 即可向读者展示实时库存与 ¥ / $ / € / ₽ 最低价。',
    ayarBaslik: '1. 配置您的挂件',
    marketLbl: '地区与货币',
    modLbl: '按钮模式（兼容推广链接）',
    modTam: '完整卡片 — 直达最低价店铺',
    modSade: '博主友好模式 — 仅显示“比价全部店铺”（保留您的主购买按钮）',
    temaLbl: '主题',
    temaKoyu: '深色',
    temaAcik: '浅色',
    urunLbl: '商品名称或 slug',
    urunPh: '例如：Bambu Lab P1S、ELEGOO Saturn 4 Ultra、eSUN PLA+',
    refLbl: '您的博客标识（可选 ref）',
    refPh: '例如：my-3d-blog',
    ornekBaslik: '该区域实时追踪商品（点击加载）：',
    ornekYukle: '正在加载实时商品…',
    ornekBos: '该市场暂无预缓存商品 — 请在上方输入任意商品关键词。',
    onizlemeBaslik: '2. 实时预览与 iframe 代码',
    kopyalaBtn: '复制 <iframe> HTML',
    kopyalandi: '已复制！',
    notBaslik: '可选数据来源标注：',
    kopyalaAtifBtn: '复制标注',
    nedenBaslik: '为什么评测作者选择 Baski Hesap',
    nedenler: [
      ['<15 KB 且零追踪器', '独立沙箱 iframe 中的纯原生 HTML/CSS/JS，无 Cookie、无第三方统计、默认懒加载。'],
      ['保留您的主推广链接', '切换到“比价全部店铺”模式，既为读者提供多店核价，又不影响您原有的主购买按钮。'],
      ['多币种支持（¥ / $ / € / ₽ / ₺）', '按所选地区自动格式化实时库存价格。'],
    ],
  },
});

export function globalEmbedSayfasiHtml(dil = 'en', tabanUrl = '') {
  const kod = EMBED_KOPYA[dil] ? normalizeDil(dil) : 'en';
  const c = EMBED_KOPYA[kod] || EMBED_KOPYA.en;
  const yol = GLOBAL_EMBED_YOLLARI[kod] || '/en/embed';
  const canonicalUrl = `${tabanUrl}${yol}`;
  const varsayilanMarket = kod === 'fr' ? 'fr' : (kod === 'ja' ? 'jp' : (kod === 'ru' ? 'ru' : (kod === 'it' ? 'it' : (kod === 'cn' ? 'cn' : 'us'))));

  const govdeHtml = `
    <style>
      .emb-grid{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(320px,.85fr);gap:20px;align-items:start;margin-top:18px}
      @media(max-width:860px){.emb-grid{grid-template-columns:1fr}}
      .emb-panel{background:var(--kart);border:1px solid var(--cizgi);border-radius:16px;padding:18px;box-shadow:var(--golge-yumusak)}
      .emb-panel h2{margin:0 0 12px;font-size:17px}
      .emb-row{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:12px}
      @media(max-width:560px){.emb-row{grid-template-columns:1fr}}
      .emb-field{display:flex;flex-direction:column;gap:5px;margin-bottom:12px}
      .emb-field label{font-size:12.5px;font-weight:700;color:var(--metin-hafif)}
      .emb-field input,.emb-field select{font:inherit;font-size:13.5px;padding:9px 11px;border-radius:10px;border:1px solid var(--cizgi-koyu);background:var(--zemin-2);color:var(--metin)}
      .emb-pills{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}
      .emb-pill{font:inherit;font-size:11.5px;font-weight:600;padding:5px 10px;border-radius:999px;border:1px solid var(--cizgi-koyu);background:var(--zemin-2);color:var(--metin-hafif);cursor:pointer}
      .emb-pill:hover,.emb-pill.aktif{background:var(--ana);color:#fff;border-color:var(--ana)}
      .emb-prev-wrap{display:flex;justify-content:center;padding:18px 12px;border-radius:14px;background:var(--zemin-2);border:1px dashed var(--cizgi-koyu);margin-bottom:14px}
      .emb-code{width:100%;min-height:86px;padding:10px 12px;border-radius:10px;border:1px solid var(--cizgi);background:var(--zemin-2);color:var(--metin);font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12px;resize:vertical}
      .emb-actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:10px}
      .emb-cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin-top:22px}
      @media(max-width:780px){.emb-cards{grid-template-columns:1fr}}
      .emb-card{background:var(--kart);border:1px solid var(--cizgi);border-radius:14px;padding:15px}
      .emb-card h3{margin:0 0 6px;font-size:14.5px}
      .emb-card p{margin:0;font-size:13px;color:var(--gri-metin);line-height:1.55}
    </style>
    <section class="hero seo-hero">
      <div class="hero-ic">
        <span class="hero-rozet">${c.rozet}</span>
        <h1>${c.h1}</h1>
        <p>${htmlKacis(c.alt)}</p>
      </div>
    </section>

    <div class="emb-grid">
      <section class="emb-panel">
        <h2>${htmlKacis(c.ayarBaslik)}</h2>
        <div class="emb-row">
          <div class="emb-field">
            <label for="embMarket">${htmlKacis(c.marketLbl)}</label>
            <select id="embMarket">
              <option value="us|en"${varsayilanMarket === 'us' ? ' selected' : ''}>🇺🇸 US · USD ($) · English</option>
              <option value="fr|fr"${varsayilanMarket === 'fr' ? ' selected' : ''}>🇫🇷 France / EU · EUR (€) · Français</option>
              <option value="jp|ja"${varsayilanMarket === 'jp' ? ' selected' : ''}>🇯🇵 Japan · JPY (¥) · 日本語</option>
              <option value="ru|ru"${varsayilanMarket === 'ru' ? ' selected' : ''}>🇷🇺 Россия · RUB (₽) · Русский</option>
              <option value="it|it"${varsayilanMarket === 'it' ? ' selected' : ''}>🇮🇹 Italia · EUR (€) · Italiano</option>
              <option value="cn|cn"${varsayilanMarket === 'cn' ? ' selected' : ''}>🇨🇳 中国 · CNY (¥) · 简体中文</option>
              <option value="tr|tr">🇹🇷 Turkey · TRY (₺) · Türkçe</option>
            </select>
          </div>
          <div class="emb-field">
            <label for="embTheme">${htmlKacis(c.temaLbl)}</label>
            <select id="embTheme">
              <option value="dark">${htmlKacis(c.temaKoyu)}</option>
              <option value="light">${htmlKacis(c.temaAcik)}</option>
            </select>
          </div>
        </div>
        <div class="emb-field">
          <label for="embMode">${htmlKacis(c.modLbl)}</label>
          <select id="embMode">
            <option value="varsayilan">${htmlKacis(c.modTam)}</option>
            <option value="karsilastir">${htmlKacis(c.modSade)}</option>
          </select>
        </div>
        <div class="emb-row">
          <div class="emb-field">
            <label for="embQuery">${htmlKacis(c.urunLbl)}</label>
            <input id="embQuery" type="text" placeholder="${htmlKacis(c.urunPh)}" value="Bambu Lab P1S" />
          </div>
          <div class="emb-field">
            <label for="embRef">${htmlKacis(c.refLbl)}</label>
            <input id="embRef" type="text" placeholder="${htmlKacis(c.refPh)}" />
          </div>
        </div>
        <div class="emb-field" style="margin-bottom:0">
          <label>${htmlKacis(c.ornekBaslik)}</label>
          <div id="embExamples" class="emb-pills">${htmlKacis(c.ornekYukle)}</div>
        </div>
      </section>

      <section class="emb-panel">
        <h2>${htmlKacis(c.onizlemeBaslik)}</h2>
        <div class="emb-prev-wrap">
          <iframe id="embPrev" width="320" height="180" frameborder="0" title="Live 3D Price Widget Preview"></iframe>
        </div>
        <textarea id="embCode" class="emb-code" readonly aria-label="Iframe HTML snippet"></textarea>
        <div class="emb-actions">
          <button type="button" id="embCopyBtn" class="seo-cta">${htmlKacis(c.kopyalaBtn)}</button>
          <span id="embStatus" style="font-size:12.5px;font-weight:700;color:var(--yesil)"></span>
        </div>
        <div class="emb-field" style="margin-top:14px;margin-bottom:0">
          <label for="embAttr">${htmlKacis(c.notBaslik)}</label>
          <textarea id="embAttr" class="emb-code" style="min-height:54px" readonly></textarea>
        </div>
      </section>
    </div>

    <section style="margin-top:24px">
      <h2 class="bolum-baslik">${htmlKacis(c.nedenBaslik)}</h2>
      <div class="emb-cards">
        ${c.nedenler.map(([b, ac]) => `<article class="emb-card"><h3>${htmlKacis(b)}</h3><p>${htmlKacis(ac)}</p></article>`).join('')}
      </div>
    </section>

    <script>
      (function () {
        var marketEl = document.getElementById('embMarket');
        var themeEl = document.getElementById('embTheme');
        var modeEl = document.getElementById('embMode');
        var queryEl = document.getElementById('embQuery');
        var refEl = document.getElementById('embRef');
        var prevEl = document.getElementById('embPrev');
        var codeEl = document.getElementById('embCode');
        var attrEl = document.getElementById('embAttr');
        var exEl = document.getElementById('embExamples');
        var copyBtn = document.getElementById('embCopyBtn');
        var statusEl = document.getElementById('embStatus');
        var emptyTxt = ${JSON.stringify(c.ornekBos)};
        var copiedTxt = ${JSON.stringify(c.kopyalandi)};
        var baseUrl = location.origin;
        var selectedSlug = '';

        function render() {
          var pair = String(marketEl.value || 'us|en').split('|');
          var market = pair[0] || 'us';
          var lang = pair[1] || 'en';
          var qs = new URLSearchParams();
          qs.set('market', market);
          qs.set('lang', lang);
          if (selectedSlug) qs.set('urun', selectedSlug);
          else if (queryEl.value.trim()) qs.set('q', queryEl.value.trim());
          if (modeEl.value === 'karsilastir') qs.set('mod', 'karsilastir');
          if (themeEl.value === 'light') qs.set('tema', 'light');
          var refVal = refEl.value.trim().replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 40);
          if (refVal) qs.set('ref', refVal);

          var rel = '/widget?' + qs.toString();
          var full = baseUrl + rel;
          prevEl.src = rel;
          codeEl.value = '<iframe src="' + full + '" width="320" height="180" frameborder="0" loading="lazy" title="' + (queryEl.value.trim() || 'Live 3D Printer & Filament Price').replace(/"/g, '') + '"></iframe>';
          var creditUrl = baseUrl + (lang === 'tr' ? '/' : '/' + lang);
          attrEl.value = '<p style="font-size:12px">Live stock & store comparison via <a href="' + creditUrl + '" rel="noopener">Baski Hesap</a></p>';
        }

        function loadExamples() {
          var market = String(marketEl.value || 'us|en').split('|')[0];
          fetch('/api/widget/ornekler?market=' + encodeURIComponent(market) + '&limit=10')
            .then(function (r) { return r.json(); })
            .then(function (d) {
              var list = d && Array.isArray(d.urunler) ? d.urunler : [];
              exEl.innerHTML = '';
              if (!list.length) {
                exEl.textContent = emptyTxt;
                return;
              }
              list.forEach(function (u, idx) {
                var btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'emb-pill' + (idx === 0 ? ' aktif' : '');
                btn.textContent = u.ad.slice(0, 42);
                btn.addEventListener('click', function () {
                  selectedSlug = u.slug || '';
                  queryEl.value = u.ad || '';
                  exEl.querySelectorAll('.emb-pill').forEach(function (x) { x.classList.remove('aktif'); });
                  btn.classList.add('aktif');
                  render();
                });
                exEl.appendChild(btn);
              });
              selectedSlug = list[0].slug || '';
              queryEl.value = list[0].ad || queryEl.value;
              render();
            })
            .catch(function () { exEl.textContent = emptyTxt; render(); });
        }

        marketEl.addEventListener('change', function () { selectedSlug = ''; loadExamples(); });
        themeEl.addEventListener('change', render);
        modeEl.addEventListener('change', render);
        refEl.addEventListener('input', render);
        queryEl.addEventListener('input', function () { selectedSlug = ''; render(); });
        copyBtn.addEventListener('click', function () {
          codeEl.select();
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(codeEl.value).catch(function () { document.execCommand('copy'); });
          } else {
            document.execCommand('copy');
          }
          statusEl.textContent = copiedTxt;
          setTimeout(function () { statusEl.textContent = ''; }, 2000);
        });

        loadExamples();
      })();
    </script>`;

  return sayfaIskeleti({
    title: c.title,
    description: c.desc,
    canonicalUrl,
    ogImage: `${tabanUrl}/og-gorsel.png`,
    dil: kod,
    dilYolHaritasi: { ...GLOBAL_EMBED_YOLLARI, 'x-default': GLOBAL_EMBED_YOLLARI.en },
    aktifNav: 'rehber',
    govdeHtml,
  });
}

export function globalAracSayfasiBul(yol) {
  const temiz = String(yol || '').replace(/\/+$/, '');
  for (const [dil, rYol] of Object.entries(GLOBAL_ANA_YOLLARI)) {
    if (rYol === temiz) return { dil, tur: 'ana', olustur: (tabanUrl) => globalAnaSayfaHtml(dil, tabanUrl) };
  }
  for (const [dil, rYol] of Object.entries(GLOBAL_BORSA_YOLLARI)) {
    if (rYol === temiz) return { dil, tur: 'borsa', olustur: (tabanUrl) => globalAnaSayfaHtml(dil, tabanUrl, { borsaOdak: true }) };
  }
  for (const [dil, rYol] of Object.entries(GLOBAL_MALIYET_YOLLARI)) {
    if (rYol === temiz) return { dil, tur: 'maliyet', olustur: (tabanUrl) => globalMaliyetSayfasiHtml(dil, tabanUrl) };
  }
  for (const [dil, rYol] of Object.entries(GLOBAL_SEPET_YOLLARI)) {
    if (dil !== 'tr' && rYol === temiz) return { dil, tur: 'sepet', olustur: (tabanUrl) => globalSepetSayfasiHtml(dil, tabanUrl) };
  }
  for (const [dil, rYol] of Object.entries(GLOBAL_SLICER_YOLLARI)) {
    if (rYol === temiz) return { dil, tur: 'slicer', olustur: (tabanUrl) => globalSlicerSayfasiHtml(dil, tabanUrl) };
  }
  for (const [dil, rYol] of Object.entries(GLOBAL_AYARLAR_YOLLARI)) {
    if (rYol === temiz) return { dil, tur: 'ayarlar', olustur: (tabanUrl) => globalAyarlarSayfasiHtml(dil, tabanUrl) };
  }
  for (const [dil, rYol] of Object.entries(GLOBAL_EMBED_YOLLARI)) {
    if (rYol === temiz) return { dil, tur: 'embed', olustur: (tabanUrl) => globalEmbedSayfasiHtml(dil, tabanUrl) };
  }
  return null;
}

export const GLOBAL_AI_REHBER_YOLLARI = Object.freeze({
  tr: '/rehber/meshy-vs-hi3d-3d-baski-maliyeti',
  en: '/en/guides/meshy-vs-hi3d-3d-printing-cost',
  fr: '/fr/guides/meshy-vs-hi3d-cout-impression-3d',
  ja: '/ja/guides/meshy-vs-hi3d-3d-printing-cost',
  ru: '/ru/guides/meshy-vs-hi3d-3d-printing-cost',
  it: '/it/guides/meshy-vs-hi3d-3d-printing-cost',
  cn: '/cn/guides/meshy-vs-hi3d-3d-printing-cost',
});

/** Çok dilli alternatif haritası (TR + EN + FR + JA + RU + IT + CN + x-default). */
export function globalAracAlternatifHaritasi() {
  const ana = { ...ANA_YOL_HARITASI, 'x-default': '/' };
  const borsa = { ...BORSA_YOL_HARITASI, 'x-default': GLOBAL_BORSA_YOLLARI.en };
  const maliyet = { ...MALIYET_YOL_HARITASI, 'x-default': GLOBAL_MALIYET_YOLLARI.en };
  const sepet = { ...SEPET_YOL_HARITASI, 'x-default': GLOBAL_SEPET_YOLLARI.en };
  const slicer = { ...SLICER_YOL_HARITASI, 'x-default': GLOBAL_SLICER_YOLLARI.en };
  const ayarlar = { ...AYARLAR_YOL_HARITASI, 'x-default': GLOBAL_AYARLAR_YOLLARI.en };
  const katalog = { ...GLOBAL_KATALOG_YOLLARI, 'x-default': '/' + GLOBAL_KATALOG_YOLLARI.en.replace(/^\//, '') };
  const rehber = { ...GLOBAL_REHBER_YOLLARI, 'x-default': '/' + GLOBAL_REHBER_YOLLARI.en.replace(/^\//, '') };
  const aiRehber = { ...GLOBAL_AI_REHBER_YOLLARI, 'x-default': GLOBAL_AI_REHBER_YOLLARI.en };
  const embed = { ...GLOBAL_EMBED_YOLLARI, 'x-default': GLOBAL_EMBED_YOLLARI.en };
  return {
    '/': ana,
    '/en': ana,
    '/fr': ana,
    '/ja': ana,
    '/ru': ana,
    '/it': ana,
    '/cn': ana,
    '/borsa': borsa,
    '/en/exchange': borsa,
    '/fr/bourse': borsa,
    '/ja/exchange': borsa,
    '/ru/exchange': borsa,
    '/it/exchange': borsa,
    '/cn/exchange': borsa,
    '/maliyet.html': maliyet,
    '/en/cost-calculator': maliyet,
    '/fr/calculateur-cout': maliyet,
    '/ja/cost-calculator': maliyet,
    '/ru/cost-calculator': maliyet,
    '/it/cost-calculator': maliyet,
    '/cn/cost-calculator': maliyet,
    '/sepet.html': sepet,
    '/en/basket': sepet,
    '/fr/panier': sepet,
    '/ja/basket': sepet,
    '/ru/basket': sepet,
    '/it/basket': sepet,
    '/cn/basket': sepet,
    '/slicer.html': slicer,
    '/en/slicer': slicer,
    '/fr/slicer': slicer,
    '/ja/slicer': slicer,
    '/ru/slicer': slicer,
    '/it/slicer': slicer,
    '/cn/slicer': slicer,
    '/urunler': katalog,
    '/en/products': katalog,
    '/fr/produits': katalog,
    '/ja/products': katalog,
    '/ru/products': katalog,
    '/it/products': katalog,
    '/cn/products': katalog,
    '/rehber': rehber,
    '/en/guides': rehber,
    '/fr/guides': rehber,
    '/ja/guides': rehber,
    '/ru/guides': rehber,
    '/it/guides': rehber,
    '/cn/guides': rehber,
    '/rehber/meshy-vs-hi3d-3d-baski-maliyeti': aiRehber,
    '/en/guides/meshy-vs-hi3d-3d-printing-cost': aiRehber,
    '/fr/guides/meshy-vs-hi3d-cout-impression-3d': aiRehber,
    '/ja/guides/meshy-vs-hi3d-3d-printing-cost': aiRehber,
    '/ru/guides/meshy-vs-hi3d-3d-printing-cost': aiRehber,
    '/it/guides/meshy-vs-hi3d-3d-printing-cost': aiRehber,
    '/cn/guides/meshy-vs-hi3d-3d-printing-cost': aiRehber,
    '/ayarlar.html': ayarlar,
    '/en/alerts': ayarlar,
    '/fr/alertes': ayarlar,
    '/ja/alerts': ayarlar,
    '/ru/alerts': ayarlar,
    '/it/alerts': ayarlar,
    '/cn/alerts': ayarlar,
    '/en/embed': embed,
    '/fr/embed': embed,
    '/ja/embed': embed,
    '/ru/embed': embed,
    '/it/embed': embed,
    '/cn/embed': embed,
    ...globalDuelloAlternatifHaritasi(),
  };
}

export function globalAracSitemapKayitlari(dil = null) {
  const bugun = new Date().toISOString().slice(0, 10);
  const altHarita = globalAracAlternatifHaritasi();
  const yalnizGlobal = (harita) => Object.fromEntries(
    Object.entries(harita).filter(([d]) => d !== 'tr'),
  );
  const gruplar = [
    { yollar: GLOBAL_ANA_YOLLARI, oncelik: '0.95', siklik: 'daily' },
    { yollar: GLOBAL_BORSA_YOLLARI, oncelik: '0.95', siklik: 'daily' },
    { yollar: yalnizGlobal(GLOBAL_KATALOG_YOLLARI), oncelik: '0.90', siklik: 'daily' },
    { yollar: yalnizGlobal(GLOBAL_REHBER_YOLLARI), oncelik: '0.85', siklik: 'weekly' },
    { yollar: GLOBAL_MALIYET_YOLLARI, oncelik: '0.85', siklik: 'weekly' },
    { yollar: yalnizGlobal(GLOBAL_SEPET_YOLLARI), oncelik: '0.85', siklik: 'weekly' },
    { yollar: GLOBAL_SLICER_YOLLARI, oncelik: '0.80', siklik: 'weekly' },
  ];
  const hepsi = [];
  for (const g of gruplar) {
    for (const [d, yol] of Object.entries(g.yollar)) {
      hepsi.push({ dil: d, yol, oncelik: g.oncelik, siklik: g.siklik, lastmod: bugun, alternates: altHarita[yol] });
    }
  }
  if (!dil) return hepsi;
  const hedef = normalizeDil(dil);
  return hepsi.filter(x => x.dil === hedef);
}

/** Çok dilli widget oluşturucu (/en/embed, /fr/embed, /ja/embed) sitemap kayıtları. */
export function globalEmbedSitemapKayitlari(dil = null) {
  const bugun = new Date().toISOString().slice(0, 10);
  const altHarita = globalAracAlternatifHaritasi();
  const hepsi = Object.entries(GLOBAL_EMBED_YOLLARI).map(([d, yol]) => ({
    dil: d, yol, oncelik: '0.80', siklik: 'weekly', lastmod: bugun, alternates: altHarita[yol],
  }));
  if (!dil) return hepsi;
  const hedef = normalizeDil(dil);
  return hepsi.filter(x => x.dil === hedef);
}

/** Bölgesel (EN / FR / JA / RU / IT / CN) kategori sayfaları için sitemap kayıtlarını üretir. */
export function globalKategoriSitemapKayitlari(dil = null) {
  const bugun = new Date().toISOString().slice(0, 10);
  const hepsi = [];
  for (const kat of SEO_KATEGORILER) {
    const alternates = {
      tr: kategoriYoluGetir(kat.slug, 'tr'),
      en: kategoriYoluGetir(kat.slug, 'en'),
      fr: kategoriYoluGetir(kat.slug, 'fr'),
      ja: kategoriYoluGetir(kat.slug, 'ja'),
      ru: kategoriYoluGetir(kat.slug, 'ru'),
      it: kategoriYoluGetir(kat.slug, 'it'),
      cn: kategoriYoluGetir(kat.slug, 'cn'),
      'x-default': kategoriYoluGetir(kat.slug, 'en'),
    };
    for (const d of ['en', 'fr', 'ja', 'ru', 'it', 'cn']) {
      hepsi.push({ dil: d, yol: alternates[d], oncelik: '0.85', siklik: 'daily', lastmod: bugun, alternates });
    }
  }
  if (!dil) return hepsi;
  const hedef = normalizeDil(dil);
  return hepsi.filter(x => x.dil === hedef);
}
