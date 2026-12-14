/**
 * 📝 Ülkelere Göre Detaylı 3D Baskı Rehber Blogu (TR / US-EN / FR / JA) — 2026-11-29
 *
 * Her ülke/dil için (`/rehber/blog`, `/en/guides/blog`, `/fr/guides/blog`, `/ja/guides/blog`)
 * yerel mağaza ekosistemi, kargo/vergi eşikleri, elektrik tarifesi, iklim/nem yönetimi ve
 * baskı çiftliği fiyatlandırması üzerine kapsamlı, canlı veritabanı verisiyle destekli
 * teknik blog yazıları üretir.
 *
 * Dürüstlük ilkesi: Hiçbir canlı mağaza fiyatı uydurulmaz; yalnızca `piyasaEndeksiVerisi` ve
 * `seoUrunListesi({ market })` içindeki gerçek stoklu kayıtlar gösterilir.
 */
import { htmlKacis, sayfaIskeleti, GLOBAL_REHBER_YOLLARI } from './seoSayfalar.js';
import { formatPara } from './util.js';
import { GLOBAL_MALIYET_YOLLARI, GLOBAL_AI_REHBER_YOLLARI } from './globalAracSayfalar.js';
import { piyasaEndeksiVerisi, GEO_ENDEKS_YOLLARI } from './geo.js';

export const GLOBAL_BLOG_DIZIN_YOLLARI = Object.freeze({
  tr: '/rehber/blog',
  en: '/en/guides/blog',
  fr: '/fr/guides/blog',
  ja: '/ja/guides/blog',
  ru: '/ru/guides/blog',
  it: '/it/guides/blog',
  cn: '/cn/guides/blog',
});

const DIL_PAZAR = Object.freeze({ tr: 'tr', en: 'us', fr: 'fr', ja: 'jp', ru: 'ru', it: 'it', cn: 'cn' });

const UI = Object.freeze({
  tr: {
    anaSayfa: 'Ana Sayfa',
    rehberler: 'Rehberler',
    blog: 'Bölge Blogu',
    ulkeEtiket: '🇹🇷 Türkiye (TRY)',
    dizinTitle: 'Türkiye 3D Baskı Blogu: Filament & Maliyet Rehberleri | Baskı Hesap',
    dizinDesc: 'Türkiye 3D baskı piyasası, mağaza kargo baremleri, nemli şehirlerde filament kurutma ve STL maliyet fiyatlandırması üzerine detaylı teknik yazılar.',
    dizinRozet: 'Türkiye Teknik Blogu · 2026',
    dizinH1: 'Türkiye 3D Baskı <b>Piyasa &amp; Teknik Blogu</b>',
    dizinAlt: 'Statik çeviri içerikler değil: Türkiye mağaza kargo eşikleri, yerel elektrik tarifesi, kıyı şehirleri için nem yönetimi ve canlı veritabanı fiyatlarıyla hazırlanmış derinlemesine rehberler.',
    bolumBaslik: '🇹🇷 Türkiye Rehber Blogu — Derinlemesine Analizler',
    bolumAlt: 'Alım rehberlerimizin arkasındaki kargo baremleri, nem/kurutma protokolleri ve gerçek baskı maliyeti matematiği.',
    tumBlogBtn: 'Tüm Türkiye Blog Yazıları →',
    okuCta: 'Detaylı Yazıyı Oku →',
    sureEtiket: 'dk okuma',
    bolumEtiket: 'bölüm',
    icindekiler: 'Yazı İçindekileri',
    hizliCevap: 'Özet Cevap',
    piyasaBaslik: 'Canlı Türkiye Piyasa Göstergesi (Stoklu Kayıtlar)',
    piyasaNot: 'Aşağıdaki rakamlar veritabanımızdaki yalnızca stoklu yerel kayıtlardan anlık hesaplanır; tahmini fiyat yazılmaz.',
    magazaSayi: 'Aktif TR mağaza adaptörü',
    izlenenUrun: 'Fiyatlı ürün kaydı',
    plaTaban: 'PLA Taban / Medyan',
    petgTaban: 'PETG Taban / Medyan',
    yaziciTaban: '3D Yazıcı Taban / Medyan',
    stokYokNot: 'Canlı veri bekleniyor',
    ornekUrunler: 'Güncel Stoklu Öne Çıkanlar',
    araclarBaslik: 'Yazıdaki Formülleri Hemen Uygula',
    maliyetBtn: 'STL Maliyet Hesaplayıcı (TL)',
    sepetBtn: 'Akıllı Sepet Optimizasyonu',
    slicerBtn: 'Cura Slicer Eklentisi',
    endeksBtn: 'Canlı Piyasa Endeksi',
    sssBaslik: 'Sık Sorulan Sorular',
    digerYazilar: 'Bu Ülkedeki Diğer Detaylı Yazılar',
    digerUlkeler: 'Diğer Ülke Blogları',
    rehbereDon: '← Tüm Türkiye Rehberlerine Dön',
    blogaDon: '← Türkiye Blog Dizini',
    konuBasliklari: 'Kapsanan Başlıklar',
  },
  en: {
    anaSayfa: 'Home',
    rehberler: 'Guides',
    blog: 'Country Blog',
    ulkeEtiket: '🇺🇸 United States (USD)',
    dizinTitle: 'US 3D Printing Blog: Filament Economics & Pricing | Baski Hesap',
    dizinDesc: 'In-depth US 3D printing articles covering domestic warehouse shipping thresholds, moisture control, engineering filaments, and STL print farm pricing.',
    dizinRozet: 'US Technical Blog · 2026',
    dizinH1: 'United States 3D Printing <b>Market &amp; Engineering Blog</b>',
    dizinAlt: 'Deep dives tailored to US makers and print farms: OEM warehouse shipping rules, USD/kWh electricity math, coastal humidity drying curves, and repeatable Etsy/client quoting.',
    bolumBaslik: '🇺🇸 US Guides Blog — Deep-Dive Technical Articles',
    bolumAlt: 'Go beyond spec tables with verified US market economics, moisture control protocols, and workshop quoting formulas.',
    tumBlogBtn: 'All US Blog Articles →',
    okuCta: 'Read Full Article →',
    sureEtiket: 'min read',
    bolumEtiket: 'sections',
    icindekiler: 'Table of Contents',
    hizliCevap: 'Quick Answer',
    piyasaBaslik: 'Live US Market Snapshot (In-Stock Listings)',
    piyasaNot: 'Figures below are computed strictly from verified in-stock US records in our database; zero estimated prices.',
    magazaSayi: 'Active US store adapters',
    izlenenUrun: 'Tracked priced products',
    plaTaban: 'PLA Floor / Median',
    petgTaban: 'PETG Floor / Median',
    yaziciTaban: '3D Printer Floor / Median',
    stokYokNot: 'Live index updating',
    ornekUrunler: 'Live In-Stock Reference Items',
    araclarBaslik: 'Apply These Numbers Directly',
    maliyetBtn: 'STL Cost Calculator ($)',
    sepetBtn: 'Smart Basket Optimizer',
    slicerBtn: 'Cura Slicer Plugin',
    endeksBtn: 'Live Market Index',
    sssBaslik: 'Frequently Asked Questions',
    digerYazilar: 'More US Deep-Dive Articles',
    digerUlkeler: 'Country Editions',
    rehbereDon: '← Back to All US Guides',
    blogaDon: '← US Blog Index',
    konuBasliklari: 'Key Sections',
  },
  fr: {
    anaSayfa: 'Accueil',
    rehberler: 'Guides',
    blog: 'Blog France/UE',
    ulkeEtiket: '🇫🇷 France & Europe (EUR)',
    dizinTitle: 'Blog Impression 3D France : TVA, Séchage & Marge | Baski Hesap',
    dizinDesc: 'Articles techniques détaillés pour la France et l’Europe : TVA 20 %, entrepôts UE, coût électrique en €/kWh, contrôle d’humidité et tarification STL.',
    dizinRozet: 'Blog Technique France & UE · 2026',
    dizinH1: 'Blog Impression 3D <b>France &amp; Europe (EUR)</b>',
    dizinAlt: 'Analyses approfondies adaptées au marché européen : achats hors douane en entrepôt UE, impact du kWh français sur les impressions longues, séchage PETG/PA-CF et calcul de marge.',
    bolumBaslik: '🇫🇷 Blog Guides France & Europe — Analyses Détaillées',
    bolumAlt: 'Coût réel au kilo TVA incluse, protocoles d’atelier anti-humidité et méthode de devis client en euros.',
    tumBlogBtn: 'Tous les articles France/UE →',
    okuCta: 'Lire l’article complet →',
    sureEtiket: 'min de lecture',
    bolumEtiket: 'sections',
    icindekiler: 'Sommaire de l’article',
    hizliCevap: 'Réponse rapide',
    piyasaBaslik: 'Instantané du Marché UE/France (Stock vérifié)',
    piyasaNot: 'Les chiffres ci-dessous proviennent uniquement d’offres en stock vérifiées dans notre base de données.',
    magazaSayi: 'Boutiques FR/UE suivies',
    izlenenUrun: 'Références tarifées',
    plaTaban: 'Plancher / Médiane PLA',
    petgTaban: 'Plancher / Médiane PETG',
    yaziciTaban: 'Plancher / Médiane Imprimantes',
    stokYokNot: 'Données en cours de collecte',
    ornekUrunler: 'Références en Stock du Jour',
    araclarBaslik: 'Passez de la théorie au calcul réel',
    maliyetBtn: 'Calculateur de Coût STL (€)',
    sepetBtn: 'Optimiseur de Panier',
    slicerBtn: 'Plugin Cura Slicer',
    endeksBtn: 'Indice des Prix en Direct',
    sssBaslik: 'Questions Fréquentes',
    digerYazilar: 'Autres articles pour la France & l’UE',
    digerUlkeler: 'Éditions par pays',
    rehbereDon: '← Retour aux Guides FR',
    blogaDon: '← Index du Blog FR',
    konuBasliklari: 'Points clés abordés',
  },
  ja: {
    anaSayfa: 'ホーム',
    rehberler: 'ガイド',
    blog: '日本向けブログ',
    ulkeEtiket: '🇯🇵 日本 (JPY)',
    dizinTitle: '日本3Dプリント技術ブログ：国内価格・梅雨対策・STL原価計算 | Baski Hesap',
    dizinDesc: '日本の3Dプリンター・フィラメント市場の配送料比較、梅雨時の乾燥プロトコル、電気代31円/kWh基準の受託造形価格計算を詳細解説。',
    dizinRozet: '日本 技術ブログ · 2026',
    dizinH1: '日本3Dプリンター <b>市場・技術ブログ</b>',
    dizinAlt: '日本の造形環境向けに特化した詳細ガイド：国内公式ストアとAmazon JPの価格差、梅雨・高湿度期の乾燥温度、31円/kWh基準の実原価と販売価格の決め方。',
    bolumBaslik: '🇯🇵 日本向けガイドブログ — 詳細技術解説',
    bolumAlt: '国内配送料ライン、梅雨の湿気対策（PLA/PETG/TPU）、BOOTH・受託製造の価格設計を体系的に解説します。',
    tumBlogBtn: '日本ブログ記事一覧へ →',
    okuCta: '記事全文を読む →',
    sureEtiket: '分で読めます',
    bolumEtiket: 'セクション',
    icindekiler: '目次',
    hizliCevap: '要点まとめ',
    piyasaBaslik: '日本国内マーケット参考指標（在庫ありのみ）',
    piyasaNot: '以下の数値はデータベース内の実在庫データのみから算出しています（架空の価格は表示しません）。',
    magazaSayi: '監視対象ストア数',
    izlenenUrun: '価格追跡製品数',
    plaTaban: 'PLA 最安 / 中央値',
    petgTaban: 'PETG 最安 / 中央値',
    yaziciTaban: '3Dプリンター 最安 / 中央値',
    stokYokNot: 'データ集計中',
    ornekUrunler: '国内在庫ピックアップ製品',
    araclarBaslik: '計算ツールで今すぐ試算する',
    maliyetBtn: 'STL原価計算機 (JPY)',
    sepetBtn: 'まとめ買い最適化',
    slicerBtn: 'Curaプラグイン',
    endeksBtn: '価格インデックスを見る',
    sssBaslik: 'よくある質問',
    digerYazilar: '日本向けの他の詳細記事',
    digerUlkeler: '国別ブログ',
    rehbereDon: '← ガイド一覧へ戻る',
    blogaDon: '← 日本ブログ一覧',
    konuBasliklari: '主な内容',
  },
  ru: {
    anaSayfa: 'Главная',
    rehberler: 'Гайды',
    blog: 'Блог о 3D-печати',
    ulkeEtiket: '🇷🇺 Россия (RUB)',
    dizinTitle: 'Блог о 3D-печати в России: экономика, сушка и цены | Baski Hesap',
    dizinDesc: 'Практические статьи по 3D-печати для России: расчёт себестоимости в рублях (₽), сушка PETG/TPU, доставка катушек и ценообразование мастерской.',
    dizinRozet: 'Технический блог Россия · 2026',
    dizinH1: 'Блог о 3D-печати <b>для России (RUB)</b>',
    dizinAlt: 'Глубокие разборы экономики печати в рублях: пороги доставки, тарифы на электроэнергию (~6 ₽/кВт·ч), хранение гигроскопичных пластиков и формулы сметы.',
    bolumBaslik: '🇷🇺 Блог и аналитика 3D-печати (Россия)',
    bolumAlt: 'Реальная математика себестоимости в рублях, сушка филамента и советы для мастерских.',
    tumBlogBtn: 'Все статьи блога →',
    okuCta: 'Читать полностью →',
    sureEtiket: 'мин чтения',
    bolumEtiket: 'разделов',
    icindekiler: 'Содержание статьи',
    hizliCevap: 'Краткий ответ',
    piyasaBaslik: 'Живой срез рынка России (в наличии)',
    piyasaNot: 'Показатели рассчитываются только по проверенным товарам в наличии в базе данных.',
    magazaSayi: 'Подключено магазинов РФ',
    izlenenUrun: 'Отслеживаемых товаров',
    plaTaban: 'PLA минимум / медиана',
    petgTaban: 'PETG минимум / медиана',
    yaziciTaban: '3D-принтеры мин. / мед.',
    stokYokNot: 'Магазины подключаются',
    ornekUrunler: 'Актуальные позиции в наличии',
    araclarBaslik: 'Примените расчёты на практике',
    maliyetBtn: 'Калькулятор STL (₽)',
    sepetBtn: 'Умная корзина',
    slicerBtn: 'Плагин для Cura',
    endeksBtn: 'Индекс цен',
    sssBaslik: 'Частые вопросы',
    digerYazilar: 'Другие статьи для России',
    digerUlkeler: 'Другие регионы',
    rehbereDon: '← Ко всем гайдам',
    blogaDon: '← Все статьи блога',
    konuBasliklari: 'Основные темы',
  },
  it: {
    anaSayfa: 'Home',
    rehberler: 'Guide',
    blog: 'Blog Stampa 3D',
    ulkeEtiket: '🇮🇹 Italia (EUR)',
    dizinTitle: 'Blog Stampa 3D Italia: Costi, Essiccazione e Filamenti | Baski Hesap',
    dizinDesc: 'Articoli tecnici sulla stampa 3D per l’Italia: calcolo costi in Euro (€), essiccazione PETG/TPU, spedizione bobine e listini per laboratori.',
    dizinRozet: 'Blog Tecnico Italia · 2026',
    dizinH1: 'Blog Stampa 3D <b>per l’Italia (EUR)</b>',
    dizinAlt: 'Analisi pratiche sull’economia della stampa 3D in Euro: soglie di spedizione gratuita, tariffe elettriche (~0,28 €/kWh), gestione dell’umidità e calcolo preventivi.',
    bolumBaslik: '🇮🇹 Blog e Analisi Stampa 3D (Italia)',
    bolumAlt: 'Matematica reale dei costi in Euro, essiccazione filamenti e strategie per laboratori 3D.',
    tumBlogBtn: 'Tutti gli articoli →',
    okuCta: 'Leggi l’articolo →',
    sureEtiket: 'min di lettura',
    bolumEtiket: 'sezioni',
    icindekiler: 'Indice dell’articolo',
    hizliCevap: 'Risposta rapida',
    piyasaBaslik: 'Fotografia del mercato Italia (disponibili)',
    piyasaNot: 'I dati sono calcolati esclusivamente sui prodotti verificati e disponibili nel database.',
    magazaSayi: 'Negozi Italia collegati',
    izlenenUrun: 'Prodotti monitorati',
    plaTaban: 'PLA minimo / mediana',
    petgTaban: 'PETG minimo / mediana',
    yaziciTaban: 'Stampanti 3D min / med',
    stokYokNot: 'Negozi in fase di collegamento',
    ornekUrunler: 'Offerte disponibili recenti',
    araclarBaslik: 'Metti in pratica questi calcoli',
    maliyetBtn: 'Calcolatore STL (€)',
    sepetBtn: 'Carrello Intelligente',
    slicerBtn: 'Plugin per Cura',
    endeksBtn: 'Indice Prezzi',
    sssBaslik: 'Domande frequenti',
    digerYazilar: 'Altri articoli per l’Italia',
    digerUlkeler: 'Altre regioni',
    rehbereDon: '← Tutte le guide',
    blogaDon: '← Tutti gli articoli del blog',
    konuBasliklari: 'Temi principali',
  },
  cn: {
    anaSayfa: '首页',
    rehberler: '选购指南',
    blog: '技术博客',
    ulkeEtiket: '🇨🇳 中国 (CNY)',
    dizinTitle: '中国 3D 打印技术博客：成本精算、耗材烘干与避坑指南 | Baski Hesap',
    dizinDesc: '面向中国 3D 打印玩家与工作室的深度技术专栏：人民币（¥）打印报价公式、PLA/PETG/TPU 防潮烘干参数及每公斤耗材经济性解析。',
    dizinRozet: '中国区 3D 打印技术专栏 · 2026',
    dizinH1: '3D 打印技术博客 <b>中国区 (CNY)</b>',
    dizinAlt: '深度拆解人民币（¥）3D 打印成本核算、包邮门槛凑单、电费与折旧（~¥0.60/kWh）以及回南天/梅雨季耗材防潮技巧。',
    bolumBaslik: '🇨🇳 中国区 3D 打印技术博客与解析',
    bolumAlt: '人民币真实单价算法、耗材防潮烘干温度与工作室批量打印报价策略。',
    tumBlogBtn: '全部专栏文章 →',
    okuCta: '阅读全文 →',
    sureEtiket: '分钟阅读',
    bolumEtiket: '个章节',
    icindekiler: '文章目录',
    hizliCevap: '核心速览',
    piyasaBaslik: '中国区 3D 打印市场快照（现货）',
    piyasaNot: '所有数据均基于数据库内核验在售报价自动汇总，绝无虚构价格。',
    magazaSayi: '已接入中国区店铺',
    izlenenUrun: '追踪商品数',
    plaTaban: 'PLA 最低价 / 中位数',
    petgTaban: 'PETG 最低价 / 中位数',
    yaziciTaban: '3D 打印机最低 / 中位数',
    stokYokNot: '店铺接入筹备中',
    ornekUrunler: '最新在售参考报价',
    araclarBaslik: '立即使用对应工具实测',
    maliyetBtn: 'STL 成本计算器 (¥)',
    sepetBtn: '智能凑单购物车',
    slicerBtn: 'Cura 切片插件',
    endeksBtn: '全球价格指数',
    sssBaslik: '常见问题',
    digerYazilar: '更多中国区技术文章',
    digerUlkeler: '切换其他地区专栏',
    rehbereDon: '← 返回全部指南',
    blogaDon: '← 返回博客列表',
    konuBasliklari: '核心要点',
  },
});

const ULKE_BAGLARI = [
  { dil: 'tr', etiket: '🇹🇷 Türkiye', yol: GLOBAL_BLOG_DIZIN_YOLLARI.tr },
  { dil: 'en', etiket: '🇺🇸 US / Global', yol: GLOBAL_BLOG_DIZIN_YOLLARI.en },
  { dil: 'fr', etiket: '🇫🇷 France / UE', yol: GLOBAL_BLOG_DIZIN_YOLLARI.fr },
  { dil: 'ja', etiket: '🇯🇵 日本', yol: GLOBAL_BLOG_DIZIN_YOLLARI.ja },
  { dil: 'ru', etiket: '🇷🇺 Россия', yol: GLOBAL_BLOG_DIZIN_YOLLARI.ru },
  { dil: 'it', etiket: '🇮🇹 Italia', yol: GLOBAL_BLOG_DIZIN_YOLLARI.it },
  { dil: 'cn', etiket: '🇨🇳 中国', yol: GLOBAL_BLOG_DIZIN_YOLLARI.cn },
];

/**
 * Her ülke için 3 derinlemesine teknik blog yazısı.
 * `konuAnahtari` (`piyasa-ekonomisi` | `nem-malzeme` | `fiyatlandirma`) ile diller arası
 * hreflang alternatifi deterministik kurulur.
 */
const BLOG_YAZILARI = [
  // ===================== TÜRKİYE (TR) =====================
  {
    dil: 'tr',
    konuAnahtari: 'piyasa-ekonomisi',
    slug: 'turkiye-3d-baski-piyasasi-kargo-ve-filament-ekonomisi',
    kategori: 'Piyasa Analizi',
    okumaDk: 8,
    tarih: '2026-11-29',
    baslik: 'Türkiye’de 3D Baskı Ekonomisi: 79+ Mağazada Kargo Baremleri, Döviz Etkisi ve Gerçek Kg Maliyeti',
    ozet: 'Türkiye’de tek makara PLA veya PETG alırken ürün etiketi kadar kargo eşiği, paket gramajı (800g/1kg) ve pazaryeri komisyonu belirleyicidir. Kargo dahil gerçek birim maliyet matematiğini ve akıllı sepet stratejisini inceliyoruz.',
    hizliCevap: 'Türkiye mağazalarında tekli makara alımlarında 89 TL ile 238 TL arasındaki kargo ücretleri birim maliyeti %15–30 şişirebilir; 1.500–2.500 TL ücretsiz kargo eşiklerini birleştirerek ve 800 g tuzaklarına karşı ₺/kg kıyası yaparak yıllık filament harcamasında %18–26 tasarruf sağlanır.',
    anahtarKonular: ['89–238 TL kargo eşiği etkisi', '800g vs 1kg birim fiyat tuzağı', 'Doğrudan 3D mağaza vs pazaryeri farkı', 'Çoklu makara sepet bölme stratejisi'],
    bolumler: [
      {
        baslik: '1. Etiket Fiyatı Neden Yanıltıcıdır? Kargo Eşiği ve Paket Gramajı Etkisi',
        icerik: [
          'Türkiye 3D baskı pazarında kullanıcıların en sık düştüğü iki maliyet hatası vardır: kargo hariç etiket fiyatına bakmak ve makaraların tamamını 1 kg varsaymak. Bugün Türkiye’deki bağımsız 3D mağazalarının bir kısmı tamamen ücretsiz kargo sunarken (ör. 3Dream veya belirli kampanyalı üreticiler), pek çok mağazada tekli sipariş kargo ücreti 89 TL ile 238 TL arasında değişir ve ücretsiz kargo baremi çoğunlukla 1.500 TL ila 2.500 TL bandındadır.',
          'Örneğin 580 TL etiketli bir PLA makaraya 140 TL kargo eklendiğinde gerçek maliyetiniz 720 TL olur. Eğer 695 TL’ye ücretsiz kargo sunan başka bir mağaza varsa, kargo dahil karşılaştırmada daha pahalı görünen ikinci mağaza fiilen 25 TL daha ucuzdur. Benzer biçimde 800 gramlık bir makara 500 TL iken 1 kilogramlık başka bir makara 580 TL olabilir: 800 g ürünün gerçek birim fiyatı 625 TL/kg iken 1 kg ürün 580 TL/kg seviyesindedir.',
        ],
        tablo: {
          baslik: 'Örnek Türkiye Sipariş Senaryoları (Birim Maliyet Matematiği)',
          sutunlar: ['Senaryo', 'Etiket Fiyatı', 'Net Ağırlık', 'Kargo Etkisi', 'Gerçek Birim Maliyet'],
          satirlar: [
            ['Tekli 1 kg makara + yüksek kargo', '590 TL', '1.000 g', '+167 TL', '757,00 TL/kg'],
            ['Ücretsiz kargolu mağaza (tek makara)', '695 TL', '1.000 g', '0 TL', '695,00 TL/kg'],
            ['800 g paket tuzağı (+kargo)', '520 TL', '800 g', '+120 TL', '800,00 TL/kg'],
            ['3+ makara ile 2.000 TL baremini aşmak', '3 × 610 TL', '3.000 g', '0 TL (eşik aşıldı)', '610,00 TL/kg'],
          ],
        },
      },
      {
        baslik: '2. Yerli Üretici Mağazalar, İthalatçı Bayiler ve Pazaryeri Farkı',
        icerik: [
          'Türkiye pazarında üç temel kanal rekabet eder: Porima ve Microzey gibi doğrudan yerli üreticiler; Robotistan, Robomil, MakerPazar, 3Dörtgen, Filetto3D, HobiMekatronik, Flexis3D, Turbexa3D, BilgiToptan ve EGC Teknoloji gibi uzman 3D/elektronik mağazaları; ile Hepsiburada, Trendyol, Amazon TR ve N11 gibi büyük pazaryerleri.',
          'Pazaryerleri tek makara siparişlerde ücretsiz kargo kampanyaları sayesinde zaman zaman en düşük teslimatlı toplamı sunabilse de çoklu alımlarda (3–10 makara) pazaryeri komisyonu toplam faturayı yukarı taşır. Uzman 3D mağazalarında sepeti 2.000 TL–2.500 TL bareminin üzerine çıkararak kargoyu sıfırlamak çoğu durumda makara başı maliyeti pazaryerlerinin altına indirir.',
        ],
      },
      {
        baslik: '3. Elektrik, Makine Yıpranması ve Baskı Maliyetinde Filament Payı',
        icerik: [
          'Bir FDM 3D yazıcının gerçek çalışma gideri üç kalemden oluşur: filament gramajı, elektrik tüketimi ve nozul/tabla/kayış aşınması. Türkiye’de ortalama konut elektrik tarifesi (kademeye bağlı yaklaşık 2,6–3,5 TL/kWh bandı) üzerinden hesaplandığında 120 W ortalama güç çeken modern bir CoreXY yazıcı 10 saatlik baskıda yaklaşık 1,2 kWh enerji harcar; bu da yalnızca 3–4,5 TL elektrik tutarına karşılık gelir.',
          'Buna karşın aynı 10 saatlik baskıda harcanan 220 gram PLA filament (%10 destek firesiyle ~242 g), 650 TL/kg birim fiyatla 157 TL tutar. Yani Türkiye koşullarında standart baskı maliyetinin %85’ten fazlasını doğrudan filament birim fiyatı ve fire oranı belirler. Bu nedenle ucuz, nemli veya çap toleransı bozuk makarayla yaşanan tek bir tıkanma/baskı hatası, makara başına yapılan 50 TL tasarrufu anında siler.',
        ],
      },
      {
        baslik: '4. Türkiye’de Akıllı Satın Alma Kontrol Listesi',
        icerik: [
          '1) Aynı markanın spesifik rengi (örneğin Turuncu / Vibrant Orange veya Mat Siyah) seçildiğinde mağaza sayfasındaki varyant stoğunu mutlaka kontrol edin; stok dışı varyant yerine farklı rengin ucuz fiyatı baz alınmamalıdır.',
          '2) İki makarayı tek mağazada birleştirmek yerine sepet optimizasyon aracıyla kargo baremi dahil kombinasyonu hesaplayın: bazen iki farklı mağazadan ücretsiz kargoyla almak tek mağaza + 150 TL kargodan ucuzdur.',
          '3) Baskı öncesi STL veya 3MF dosyanızı tarayıcı içi hesaplayıcıya atarak gerçek gramajı ve saatlik amortisman payını doğrulayın.',
        ],
      },
    ],
    sss: [
      { soru: 'Türkiye’de 1 kg PLA filamentte ücretsiz kargo için genelde kaç TL gerekir?', cevap: 'Uzman 3D mağazalarının çoğunda ücretsiz kargo baremi 1.500 TL ile 2.500 TL arasındadır (yaklaşık 3–4 makara). Bazı mağazalar alt limitsiz ücretsiz kargo sunarken, barem altındaki siparişlerde 89 TL–238 TL kargo eklenebilir.' },
      { soru: '800 g ve 1 kg filamentleri nasıl kıyaslamalıyım?', cevap: 'Her zaman (Ürün Fiyatı + Kargo) ÷ (Gram / 1000) formülüyle ₺/kg birim fiyatına çevirin. Baskı Hesap tüm mağaza sonuçlarında ₺/kg normalizasyonunu otomatik uygular.' },
      { soru: 'Türkiye’de 3D baskıda elektrik mi filament mi daha pahalı?', cevap: 'Açık farkla filament daha pahalıdır. 10 saatlik ortalama bir FDM baskıda elektrik yaklaşık 3–5 TL tutarken, harcanan 200–250 g filament 130–200 TL arası yer tutar.' },
    ],
  },
  {
    dil: 'tr',
    konuAnahtari: 'nem-malzeme',
    slug: 'turkiye-ikliminde-filament-kurutma-petg-tpu-rehberi',
    kategori: 'Malzeme & Kurutma',
    okumaDk: 7,
    tarih: '2026-11-29',
    baslik: 'Türkiye Şehirlerine Göre Nem Yönetimi: PLA Kırılması, PETG İpliklenmesi ve TPU Kurutma Protokolleri',
    ozet: 'İstanbul, İzmir, Antalya veya Karadeniz kıyılarında %65–85 bağıl nem filamentleri haftalar içinde bozar. Hangi malzemenin kaç °C’de kaç saat kurutulacağını ve kurutma elektriğinin gerçek kuruş maliyetini inceliyoruz.',
    hizliCevap: 'PETG ve TPU makaralar kıyı şehirlerinde paket açıldıktan 48–72 saat sonra nem çekmeye başlar; 55–65 °C’de 4–6 saat aktif kurutma, baskı fire oranını düşürerek harcanan yaklaşık 1–2 TL’lik kurutma elektriğinin onlarca katını kurtarır.',
    anahtarKonular: ['Kıyı illeri vs İç Anadolu nem farkı', 'PLA/PETG/TPU/ABS kurutma sıcaklıkları', 'Vakum poşet + silika jel maliyet hesabı', 'Baskı hatası fire maliyeti analizi'],
    bolumler: [
      {
        baslik: '1. Nem Filament İçinde Ne Yapar? Kırılganlık ve İpliklenme Mekaniği',
        icerik: [
          'FDM filamentlerin tamamı higroskopiktir; yani havadaki su buharını polimer zincirlerinin arasına emer. İstanbul, İzmir, Mersin, Antalya ve Trabzon gibi bağıl nemin yılın büyük kısmında %65’in üzerinde seyrettiği şehirlerde açıkta bırakılan bir PLA makara 2–3 hafta içinde besleme borusunda çıtır çıtır kırılmaya başlar. PETG, TPU ve özellikle Naylon (PA/PA-CF) ise çok daha hızlı etkilenir.',
          'Emilen su 200–260 °C sıcaklıktaki nozula girdiğinde aniden buhara dönüşür ve mikro patlamalar yaratır. Bunun ekrandaki belirtileri yüzeyde pürüzlü baloncuklar (zits), katmanlar arası zayıf yapışma, retraksiyon ayarı yapılsa bile durmayan örümcek ağı ipliklenme (stringing) ve matlaşmış soluk renktir.',
        ],
        tablo: {
          baslik: 'Malzemeye Göre Güvenli Kurutma Sıcaklığı, Süre ve Saklama Standardı',
          sutunlar: ['Malzeme', 'Kurutma Sıcaklığı', 'Önerilen Süre', 'Maksimum Tavsiye Edilen Ortam Nemi', 'Kurutma Gücü Yaklaşık Maliyet (TR)'],
          satirlar: [
            ['PLA / PLA+', '45–50 °C', '4 saat', '< %35 RH', '~0,7 TL (50 W × 4 sa)'],
            ['PETG / HS-PETG', '60–65 °C', '4–6 saat', '< %25 RH', '~1,1 TL (60 W × 6 sa)'],
            ['TPU (85A / 95A)', '55–60 °C', '6 saat', '< %20 RH', '~1,0 TL (55 W × 6 sa)'],
            ['ABS / ASA', '70–80 °C', '4–6 saat', '< %25 RH', '~1,4 TL (75 W × 6 sa)'],
            ['PA (Naylon) / PA-CF', '80–85 °C (endüstriyel)', '8–12 saat', '< %15 RH (baskı sırasında da kuru kutu)', '~2,8 TL'],
          ],
        },
      },
      {
        baslik: '2. Kritik Hata Sınırı: PLA Cam Geçiş Sıcaklığını (Tg) Aşmayın',
        icerik: [
          'Kullanıcıların kurutucuda yaptığı en pahalı hata, tüm filamentleri 65–70 °C’ye ayarlamaktır. PLA’nın cam geçiş sıcaklığı (Tg) yaklaşık 55–60 °C civarındadır. Makara 60 °C üzerinde kurutulursa teller birbirine hafifçe kaynaşır ("spool welding") ve baskı sırasında ekstrüder makarayı çekemeyip boşa döner. Bu durum 1 kg’lık tam bir makaranın çöpe gitmesine yol açabilir.',
          'Bu yüzden aktif filament kurutucuda mutlaka NTC sensörlü hassas termostat kullanılmalı; ev tipi fırınlarda kesinlikle PLA kurutulmamalıdır (ev fırınlarının sıcaklık dalgalanması ±15–20 °C’ye ulaşır).',
        ],
      },
      {
        baslik: '3. Ekonomik Kurutma ve Depolama: Elektrik vs Fire Maliyeti',
        icerik: [
          'Bir tekil/çiftli filament kurutucu çalışma esnasında ortalama 45 W ila 85 W elektrik çeker. 6 saatlik bir PETG kurutma döngüsü yalnızca ~0,35 kWh (yaklaşık 1 TL civarı) tüketir. Oysa nemli PETG yüzünden 7. saatte fail olan 250 gramlık bir fonksiyonel parça, 180 TL filament + 7 saat yazıcı meşguliyeti + yeniden baskı maliyeti doğurur.',
          'Uzun ömürlü saklama için makara başına yeniden kullanılabilir turuncu-yeşil indikatörlü silika jel (50 g poşet) ve kalın fermuarlı vakum torbası veya contalı 4 litrelik gıda saklama kutusu kullanmak, kurutucu çalıştırma sıklığını %70 azaltır.',
        ],
      },
      {
        baslik: '4. Hızlı Teşhis Tablosu: Ayar Sorunu mu, Nem Sorunu mu?',
        icerik: [
          '• Nozuldan çıt/pıt sesleri geliyor ve yüzey pütürlüyse → %95 nem sorunu (geri çekme ayarını kurcalamadan kurutun).',
          '• Aynı G-code geçen hafta tertemiz basarken bu hafta ipliklenme başladıysa → %90 ortam nemi artmıştır.',
          '• İlk katman tutuyor ama yüksek hızda köşeler kalkıyorsa → bu genellikle tabla ısısı, hava akımı veya brim eksikliğidir (nem değil).',
        ],
      },
    ],
    sss: [
      { soru: 'Yeni açılmış vakumlu filament paketi yine de nemli olabilir mi?', cevap: 'Evet. Üretim hattındaki soğutma banyosundan kaynaklı eser nem veya depolamada mikro delinmiş poşet nedeniyle bazı yeni makaralar, özellikle TPU ve PETG tarafında ilk günden ipliklenme yapabilir.' },
      { soru: 'Silika jel nemli filamenti tek başına kurutur mu?', cevap: 'Hayır. Silika jel yalnızca kapalı kutu içindeki havayı kuru tutar ve mevcut kuruluğu korur; polimer içine işlemiş nemi çıkarmak için 45–80 °C aktif ısıtma şarttır.' },
      { soru: 'Yazıcı ısıtmalı tablası üzerinde filament kurutulur mu?', cevap: 'Acil durumda karton kutu (üstünde küçük buhar delikleri açılmış) kapatılarak 50–60 °C tablada geçici kurutma yapılabilir ancak ısı dağılımı eşitsiz olduğu için düzenli kullanım adına termostatlı kurutucu çok daha güvenlidir.' },
    ],
  },
  {
    dil: 'tr',
    konuAnahtari: 'fiyatlandirma',
    slug: '3d-baski-hizmeti-fiyatlandirma-ve-stl-maliyet-formulu',
    kategori: 'Maliyet & İşletme',
    okumaDk: 9,
    tarih: '2026-11-29',
    baslik: 'Türkiye’de 3D Baskı Satışı ve Teklif Formülü: STL Hacmi, Fire, Elektrik, Amortisman ve Kâr Marjı',
    ozet: 'Freelance 3D baskı hizmeti verirken ya da e-ticarette parça satarken yalnızca gramaj × filament fiyatı almak neden zarar ettirir? Gerçekçi atölye teklif formülünü, çok renkli purge ekini ve kâr marjı aralıklarını adım adım kuruyoruz.',
    hizliCevap: 'Sürdürülebilir bir Türkiye 3D baskı teklifi yalnızca ham filamentten oluşmaz: net filament + %10–25 destek/purge firesi + saatlik elektrik/amortisman + işçilik/destek sökme + pazaryeri/kargo payı toplanıp üzerine hedef marj eklenmelidir; aksi hâlde %30–40 gizli zarar oluşur.',
    anahtarKonular: ['Tam atölye teklif denklemi', 'Tek renk vs çok renkli (AMS/Combo) farkı', 'Baskı hatası risk tamponu (%10–15)', 'STL/3MF dilimleyici entegrasyonu'],
    bolumler: [
      {
        baslik: '1. Yanlış Tekliflerin Anatomisi: "Gramı 3 TL" Kuralı Neden Çöker?',
        icerik: [
          'Pek çok yeni atölye "gramı X TL" şeklinde sabit çarpanla fiyat verir. Ancak 150 gramlık içi dolu kaba bir braket 2 saatte biterken, aynı 150 gramlık ince detaylı bir minyatür 0.08 mm katmanda 14 saat sürer ve yoğun destek temizliği ister. İki işe aynı birim fiyatı vermek ya kaba parçada pahalı kalıp işi kaçırmanıza ya da detaylı işte makineyi saatte zararına çalıştırmanıza yol açar.',
          'Doğru yaklaşım; malzeme maliyetini (gram bazlı) makine zaman maliyetinden (saat bazlı) ve insan emeğinden (dakika bazlı) kesin çizgiyle ayırmaktır.',
        ],
        tablo: {
          baslik: 'Örnek Teklif Hesabı: Aynı 120 g Ağırlıkta 3 Farklı İş',
          sutunlar: ['İş Tipi', 'Baskı Süresi', 'Ham + Fire/Purge', 'Enerji + Amortisman (12 TL/sa)', 'Gerçek Atölye Maliyeti', 'Önerilen Satış (2.2× / Pazar)'],
          satirlar: [
            ['Hızlı fonksiyonel braket (0.28 mm, tek renk)', '2,5 saat', '128 g (~88 TL)', '30 TL', '118 TL (+işçilik 25 TL = 143 TL)', '280–340 TL'],
            ['Detaylı figür (0.12 mm, ağaç destekli)', '11 saat', '135 g (~93 TL)', '132 TL', '225 TL (+destek temizliği 60 TL = 285 TL)', '580–680 TL'],
            ['4 renkli rozet/büst (AMS / Combo)', '14 saat', '150 g (+%25 purge = ~108 TL)', '168 TL', '276 TL (+hazırlık 45 TL = 321 TL)', '650–780 TL'],
          ],
        },
      },
      {
        baslik: '2. Çekirdek Türkiye Baskı Maliyet Formülü',
        icerik: [
          'Atölye net üretim maliyetini şu 5 bileşenin toplamı olarak modelleyebilirsiniz:',
          '1) Malzeme + Fire: (Parça Gramı × (1 + Fire Oranı)) × (Gerçek Kargo Dahil Makara Fiyatı ÷ 1000). Tek renkte destek/brim için %8–12, çok renkli sistemlerde (AMS, CFS, ACE Pro) purge kulesi ve atık için %18–28 fire eklenmelidir.',
          '2) Elektrik: Baskı Saati × Ortalama kW (CoreXY ~0.12 kW, büyük yataklı 400mm ~0.22 kW) × Yerel kWh Tarifesi.',
          '3) Makine Amortismanı ve Bakım: (Yazıcı Alım Bedeli ÷ 2.500 verimli saat) + saatlik sarf (nozul, PTFE, PEI tabla, kayış). 25.000 TL’lik bir yazıcıda bu kalem gerçekçi olarak saatte 10–15 TL bandındadır.',
          '4) Operatör İşçiliği: Dilimleme, tabla hazırlama, destek sökme, zımpara/paketleme dakikaları.',
          '5) Başarısız Baskı Riski (%8–12) ve Platform/Kargo Kesintisi (Shopier/Trendyol/Etsy satışlarında komisyon + stopaj + kargo).',
        ],
      },
      {
        baslik: '3. Seri Üretimde Doluluk, Yükseklik ve Çoklu Yerleşim (Nesting) Kazancı',
        icerik: [
          'Müşteri sizden 20 adet özel kutu veya aparat istediğinde her birini tek tek basmak yerine tablayı doldurmak (nesting) her şeyden önce baskı başı ısıtma/kalibrasyon süresini (her seferde 6–8 dakika) bir kez ödetir. Çok renkli baskılarda ise aynı tablaya 8 adet nesne dizdiğinizde purge atığı 8’e bölünür: tek adette %25 olan renk değişim israfı parça başına %3–4 seviyesine düşer!',
        ],
      },
      {
        baslik: '4. STL / 3MF ve Cura Slicer İle Anında Maliyet Çıkarma',
        icerik: [
          'Müşteriden gelen STL veya çok parçalı Bambu/Orca 3MF dosyasını doğrudan Baskı Hesap STL Maliyet Hesaplayıcı’ya sürükleyip %10/%15/%25/%50 doluluk matrisini saniyeler içinde görebilir; Cura kullanıyorsanız açık kaynaklı Cura eklentimiz ile dilimlenen gramaja en uygun stoklu filament makarasını tek tıkla eşleştirebilirsiniz.',
        ],
      },
    ],
    sss: [
      { soru: 'Ev tipi tek yazıcıda saatlik amortisman kaç TL yazılmalı?', cevap: 'Yazıcı bedelini ~2.000–2.500 çalışma saatine bölüp üzerine nozul/tabla/kayış bakımı için %25 ekleyerek hesaplamak gerçekçidir (örneğin 24.000 TL cihaz için yaklaşık 12–14 TL/saat).' },
      { soru: 'Çok renkli (AMS/Combo) baskılarda renk sayısı arttıkça maliyet neden sıçrar?', cevap: 'Her katmanda renk değiştiğinde nozul içi erimiş plastik temizlenir (purge). Katman başına sadece 1 değişiklik bile 300 katmanlı modelde ekstra 100–250 g filament atığı üretebilir.' },
      { soru: 'Pazaryeri veya e-ticaret üzerinden satarken KDV ve komisyon nereye eklenir?', cevap: 'Üretim maliyeti × hedef kâr katsayısı belirlendikten sonra bulunan ara toplam, (1 - Komisyon Oranı) değerine bölünerek net satış fiyatı korunmalıdır; aksi hâlde komisyon kâr marjınızdan yenir.' },
    ],
  },

  // ===================== UNITED STATES / GLOBAL (EN) =====================
  {
    dil: 'en',
    konuAnahtari: 'piyasa-ekonomisi',
    slug: 'us-3d-printing-filament-economics-shipping-and-tariffs',
    kategori: 'Market Economics',
    okumaDk: 8,
    tarih: '2026-11-29',
    baslik: 'US 3D Printing Market Breakdown: Free-Shipping Thresholds, Micro Center vs OEM Warehouses & Per-Kg Economics',
    ozet: 'Why a "$14 spool" in the US frequently costs $22 at checkout once shipping is added—and how domestic warehouse pricing, bulk OEM bundles, and $0.16/kWh power actually stack up.',
    hizliCevap: 'In the US market, OEM direct warehouses (Bambu Lab, Creality US, Elegoo US, Anycubic US) typically beat Amazon on multi-spool bulk pricing once $49–$79 free-shipping thresholds are met, whereas Prime wins single-spool urgent top-ups.',
    anahtarKonular: ['US OEM vs Amazon & MatterHackers pricing', '$49–$79 free-shipping threshold math', 'Bulk 4–10 kg refill vs single-spool economics', 'US $0.16/kWh power share in print cost'],
    bolumler: [
      {
        baslik: '1. The Single-Spool Shipping Illusion Across US Retailers',
        icerik: [
          'Searching for cheap PLA or PETG across US online stores often surfaces aggressive $12.99–$14.99 base tags on OEM storefronts or specialty resellers. Yet for a single 1 kg spool, US ground shipping frequently adds $7.99 to $11.50 below free-shipping thresholds (typically $35 on Amazon Prime, $49–$55 on Elegoo/Anycubic US, and $59–$79 on many brand stores).',
          'At checkout, a "$14.99" spool plus $9.95 shipping totals $24.94/kg—more expensive than a $21.99 Prime-shipped or local Micro Center Inland spool. Only delivered, threshold-adjusted totals reflect what your workshop actually pays per kilogram.',
        ],
        tablo: {
          baslik: 'US Purchasing Channels Compared (Delivered USD/kg Reality)',
          sutunlar: ['Channel Type', 'Typical 1-Spool Checkout', '4+ Spool Bulk Rate', 'Delivery Speed', 'Best Use Case'],
          satirlar: [
            ['Amazon US (Prime / Marketplace)', '$18–$25/kg shipped', '$15–$20/kg (multipacks)', '1–2 days', 'Urgent single-color replacements & same-day jobs'],
            ['OEM US Stores (Bambu, Elegoo, Creality, Sunlu)', '$19–$27/kg (+shipping under threshold)', '$11–$16/kg (free threshold cleared)', '3–6 days', 'Restocking core black/white/gray inventory & refills'],
            ['Specialty / Pro US (MatterHackers, Prusa US)', '$24–$35/kg', '$22–$30/kg (PRO/quant tiers)', '2–5 days', 'Certified engineering grades, tolerances & color consistency'],
            ['Local Walk-In (Micro Center)', '$16–$22/kg (sales tax only)', '$15–$19/kg', 'Instant', 'Zero-wait filament pickups & emergency nozzles'],
          ],
        },
      },
      {
        baslik: '2. US Residential Electricity ($0.16/kWh) vs Filament Spend',
        icerik: [
          'US makers often overestimate electricity overhead on modern printers. Assuming the US national average of ~$0.16/kWh, a CoreXY printer averaging 115 W consumes 1.15 kWh across a 10-hour print—roughly $0.18 in electricity. Even a large heated bed running high-temp ABS at 240 W adds only ~$0.38 over 10 hours.',
          'Meanwhile, 250 g of filament (with 10% support overhead) at $20/kg costs $5.00—over 25× the electricity bill. Investing effort in delivered $/kg comparison and reducing failed prints delivers massively higher ROI than tweaking standby watts.',
        ],
      },
      {
        baslik: '3. Reusable Spools, Cardstock Cores & Multi-Color AMS Overhead',
        icerik: [
          'US retail has shifted heavily toward cardboard spools and Bambu-compatible refill coils ($11–$15/kg in bulk). For AMS users, always check whether a cheap cardboard rim needs printed edge rings or respooling—one jammed AMS retraction mid-night ruins both time and $6+ of plastic.',
        ],
      },
      {
        baslik: '4. Tactical US Sourcing Checklist',
        icerik: [
          '• Split orders intentionally with a Basket Optimizer instead of forcing everything into one store when shipping thresholds differ.',
          '• Track verified multi-observation price dips ("Lowest Seen") before restocking 5–10 kg studio runs.',
          '• Separate everyday prototype spools ($12–$15/kg bulk PLA) from client-facing matte/engineering grades ($22–$32/kg).',
        ],
      },
    ],
    sss: [
      { soru: 'Are OEM bulk filament deals on Bambu, Elegoo, or Sunlu US worth it?', cevap: 'Yes, once you cross their $49–$79 free domestic warehouse shipping minimum, bulk bundles regularly cut delivered cost per kg by 25–38% versus single-spool retail.' },
      { soru: 'How much does US electricity actually add to a 10-hour 3D print?', cevap: 'At $0.16/kWh and ~115 W average draw, a 10-hour PLA print uses about $0.18–$0.22 of electricity—less than 5% of total production cost.' },
      { soru: 'Why track unit price per kg instead of spool price?', cevap: 'US listings mix 250 g sample packs, 500 g specialty spools, 1 kg standards, and 2–5 kg farm spools. Normalizing to delivered $/kg prevents mispricing parts.' },
    ],
  },
  {
    dil: 'en',
    konuAnahtari: 'nem-malzeme',
    slug: 'us-filament-drying-moisture-control-petg-tpu-pa-guide',
    kategori: 'Materials & Drying',
    okumaDk: 7,
    tarih: '2026-11-29',
    baslik: 'US Climate Moisture Control: Stopping Brittle PLA, Stringy PETG, and Porous Nylon (PA-CF)',
    ozet: 'From humid Gulf Coast garages (75%+ RH) to dry Southwest workshops, moisture absorption dictates print reliability. Here are safe drying temperatures, cost per drying cycle, and failure math.',
    hizliCevap: 'In humid US regions, unsealed PETG and TPU absorb print-degrading moisture within 48–72 hours; a 6-hour active dry cycle at 55–65°C uses under $0.06 of electricity while saving $5–$25 in failed prints.',
    anahtarKonular: ['US regional humidity impact', 'Safe Tg limits to avoid spool fusion', 'Drying temperature & hour table', 'Sealed dry-box storage ROI'],
    bolumler: [
      {
        baslik: '1. Why Coastal & Southern US Garages Ruin Open Spools Quickly',
        icerik: [
          'Makers in Florida, Texas, Louisiana, the Carolinas, or the Pacific Northwest deal with ambient relative humidity between 65% and 85% for large portions of the year. Hygroscopic polymers—especially PETG, TPU, PVA, and PA (Nylon)—pull atmospheric water molecules rapidly. Once inside the hotend above 200°C, moisture flashes to steam, causing popping sounds, zits, poor layer bonding, and excessive stringing.',
          'Even basic PLA, which resists surface bubbling longer than PETG, suffers hydrolytic embrittlement in warm humid rooms: filament snaps cleanly inside PTFE bowden tubes during standby.',
        ],
        tablo: {
          baslik: 'Active Filament Drying Protocol & US Electricity Cost ($0.16/kWh)',
          sutunlar: ['Polymer', 'Dry Temp', 'Duration', 'Target Storage RH', 'Est. Electricity Cost / Cycle'],
          satirlar: [
            ['PLA / PLA+', '45–50 °C (113–122 °F)', '4 hours', '< 35% RH', '~$0.03'],
            ['PETG', '60–65 °C (140–149 °F)', '4–6 hours', '< 25% RH', '~$0.05'],
            ['TPU (95A / 85A)', '55–60 °C (131–140 °F)', '6 hours', '< 20% RH', '~$0.05'],
            ['ABS / ASA', '70–80 °C (158–176 °F)', '4–6 hours', '< 25% RH', '~$0.07'],
            ['PA / PA-CF (Nylon)', '80–85 °C (176–185 °F)', '8–12 hours', '< 15% RH (print from drybox)', '~$0.14'],
          ],
        },
      },
      {
        baslik: '2. Never Cross PLA’s Glass Transition (~55–60°C)',
        icerik: [
          'Setting a filament dryer to 65°C for PLA is the fastest way to fuse an entire spool solid. Softened strands stick together under tension ("spool welding"), stalling the extruder mid-print. Stick strictly to 45–50°C for PLA and avoid conventional kitchen ovens whose thermostat hysteresis swings ±25°F.',
        ],
      },
      {
        baslik: '3. Silica Gel Maintains Dryness—Heat Removes Moisture',
        icerik: [
          'Desiccant packs cannot pull deeply bound water out of saturated Nylon or PETG on their own. Always actively dry first with airflow + heat, then immediately seal spools inside gasketed 4L cereal dryboxes or vacuum bags with color-indicating silica beads.',
        ],
      },
      {
        baslik: '4. Fast Workshop Triage: Moisture vs Slicer Settings',
        icerik: [
          '• Popping/crackling from nozzle + blistered outer walls → Wet filament; dry before tuning retraction.',
          '• Sudden stringing on a profile that printed cleanly last week → Humidity spike.',
          '• Corner warping without popping noises → Bed temp, draft, or missing brim (not wet spool).',
        ],
      },
    ],
    sss: [
      { soru: 'Can brand-new factory-sealed spools still arrive wet?', cevap: 'Yes. Water-bath cooling during extrusion and pinhole vacuum-bag leaks mean fresh TPU, PETG, and Nylon spools frequently improve noticeably after an initial dry cycle.' },
      { soru: 'Is printing directly from a heated drybox worth it for Nylon and TPU?', cevap: 'Essential for PA/Nylon and flexible TPU on prints lasting over 4 hours in humid rooms—they re-absorb moisture mid-print if exposed to open room air.' },
    ],
  },
  {
    dil: 'en',
    konuAnahtari: 'fiyatlandirma',
    slug: '3d-print-farm-pricing-formula-stl-to-customer-quote',
    kategori: 'Print Farm Pricing',
    okumaDk: 9,
    tarih: '2026-11-29',
    baslik: 'How to Price 3D Prints for Etsy & Local Clients: STL Volume, Wear, Purge & Margin Math',
    ozet: 'A fixed "$/gram" rule destroys margins on slow high-detail jobs and overprices chunky brackets. Use this battle-tested US print farm pricing equation from STL slice to final customer invoice.',
    hizliCevap: 'Separate material cost ($/g including 10–25% support/purge waste) from machine time ($/hr wear + power) and hands-on labor—then divide your target post-margin net by (1 − marketplace fee %) so Etsy/Stripe fees never eat your profit.',
    anahtarKonular: ['Material vs machine-hour split formula', 'Multi-color AMS purge surcharge math', 'Batch nesting waste reduction', 'Marketplace fee gross-up calculation'],
    bolumler: [
      {
        baslik: '1. Why Flat Per-Gram Pricing Fails Print Farms',
        icerik: [
          'Imagine two 120 g customer orders: Part A is a functional bracket at 0.28 mm layer height taking 2 hours; Part B is a 0.08 mm tabletop bust taking 14 hours plus careful tree-support cleanup. Charging $0.15/g yields $18 for both—yet Part B consumes 7× the printer capacity and real technician minutes.',
        ],
        tablo: {
          baslik: 'Three 120 g US Print Farm Orders Compared',
          sutunlar: ['Job Profile', 'Print Time', 'Plastic (incl. waste)', 'Power + Wear ($1.25/hr)', 'Labor + Buffer', 'Workshop Floor / Target Retail'],
          satirlar: [
            ['Draft Bracket (0.28 mm, single color)', '2.2 hrs', '128 g (~$2.82)', '$2.75', '$2.50', '$8.07 floor → $18–$24 retail'],
            ['Detailed Display Piece (0.12 mm)', '11.0 hrs', '135 g (~$2.97)', '$13.75', '$8.00', '$24.72 floor → $49–$65 retail'],
            ['4-Color AMS Character (purge tower)', '14.0 hrs', '152 g (+26% purge ~$3.40)', '$17.50', '$6.50', '$27.40 floor → $55–$75 retail'],
          ],
        },
      },
      {
        baslik: '2. Complete US Quote Equation',
        icerik: [
          'Net Cost = (Model Grams × (1 + Waste%) × Delivered Spool Price / 1000) + (Hours × (kW × $0.16 + Machine Depreciation/hr)) + (Prep/Cleanup Minutes × Hourly Labor Rate) + Failure Buffer (8–12%).',
          'For multi-color jobs on Bambu AMS or Creality CFS/ACE Pro, measure purge tower + poop chute grams inside your slicer instead of guessing—high color-change prints regularly add +20% to +35% plastic weight.',
        ],
      },
      {
        baslik: '3. How Plate Nesting Slashes Multi-Color Cost Per Unit',
        icerik: [
          'Because a filament swap purges roughly the same volume per layer regardless of whether 1 or 8 copies sit on the bed, batching 8 keychains or badges together divides purge waste per unit by 8× while also amortizing bed leveling and warm-up minutes.',
        ],
      },
      {
        baslik: '4. Grossing Up for Marketplace & Payment Fees',
        icerik: [
          'If your platform (Etsy, Shopify + Stripe, local invoicing) takes ~10–14% in transaction/listing fees, never simply add 10% to your target price—divide by (1 − FeeRate). Plug your STL or 3MF straight into Baski Hesap’s browser-side Cost Calculator to test 10/15/25/50% infill scenarios in seconds.',
        ],
      },
    ],
    sss: [
      { soru: 'What hourly machine wear rate should I use for a $600–$800 CoreXY printer?', cevap: 'Dividing hardware cost over 2,500 productive hours plus ~25% for nozzles, build plates, belts, and grease yields roughly $0.30–$0.40/hr hard depreciation; many shops price machine capacity at $1.00–$1.75/hr to cover idle time and upgrades.' },
      { soru: 'Does my STL get uploaded when using Baski Hesap’s Cost Calculator?', cevap: 'No. Volume, triangle count, infill weights, and margin calculations run 100% client-side in your browser.' },
    ],
  },

  // ===================== FRANCE / EUROPE (FR) =====================
  {
    dil: 'fr',
    konuAnahtari: 'piyasa-ekonomisi',
    slug: 'marche-impression-3d-france-europe-tva-et-cout-reel',
    kategori: 'Analyse Marché UE',
    okumaDk: 8,
    tarih: '2026-11-29',
    baslik: 'Marché de l’Impression 3D en France & Europe : TVA 20 %, Entrepôts UE, Électricité et Coût Réel au Kilo',
    ozet: 'Acheter du filament ou une imprimante en France et en Europe sans mauvaise surprise douanière : impact des entrepôts UE, franco de port, tarif EDF à 0,25 €/kWh et vrai prix au kilogramme TTC.',
    hizliCevap: 'Privilégier les boutiques livrant depuis un entrepôt UE (TVA 20 % incluse) évite frais de dossier et délais douaniers ; regrouper 3 à 4 bobines pour franchir le franco de port (49–79 €) réduit le coût réel du PLA/PETG de 15 à 28 %.',
    anahtarKonular: ['Entrepôts UE vs import hors-UE (TVA/douane)', 'Franco de port des boutiques européennes', 'Impact du tarif électrique ~0,25 €/kWh', 'Comparaison réelle TTC au kilogramme'],
    bolumler: [
      {
        baslik: '1. Entrepôts UE TTC vs Importation : Éviter les Frais Cachés à la Réception',
        icerik: [
          'En France et dans l’Union européenne, un prix affiché hors taxes ou expédié hors UE expose à 20 % de TVA française à l’importation plus des frais de dossier transporteur (souvent 8 à 18 € fixes). Sélectionner des vendeurs disposant de stocks en Allemagne, Pologne, Espagne, Pays-Bas ou France (Creality EU, Elegoo EU, Bambu Lab EU, 3DJake, 3DPrima, PolyFab3D, Amazon FR) garantit un prix TTC net sans surprise.',
          'Toutefois, les seuils de livraison gratuite varient fortement : autour de 49 € à 79 € chez les spécialistes européens contre 25–35 € (ou Prime) sur les places de marché. Sur une bobine unique à 16 €, 8,90 € de port font grimper le kilo livré à 24,90 €.',
        ],
        tablo: {
          baslik: 'Comparatif des Canaux d’Achat en France / Europe (EUR TTC)',
          sutunlar: ['Canal', '1 bobine livrée', 'Lot 4+ bobines', 'Risque douane', 'Usage recommandé'],
          satirlar: [
            ['Boutiques officielles UE (Bambu, Elegoo, Creality EU)', '18–26 €/kg (+port si < seuil)', '12–16 €/kg (franco atteint)', 'Aucun (stock UE)', 'Réassort atelier & recharges spoolless'],
            ['Spécialistes EU (3DJake, 3DPrima, PolyFab3D)', '21–32 €/kg', '18–27 €/kg', 'Aucun', 'Matériaux techniques (ASA, PA-CF, résines Pro)'],
            ['Amazon FR', '17–24 €/kg', '15–20 €/kg', 'Aucun (expédié EU)', 'Dépannage rapide 24–48 h'],
          ],
        },
      },
      {
        baslik: '2. Électricité en France (~0,25 €/kWh) : Quelle Part dans une Impression ?',
        icerik: [
          'Avec un tarif réglementé proche de 0,25 €/kWh, la France reste mieux positionnée que certains voisins européens, tout en ayant un coût énergétique supérieur aux États-Unis. Une imprimante CoreXY moderne consommant 120 W moyens dépense 1,2 kWh sur 10 heures, soit environ 0,30 € d’électricité.',
          'Pour une pièce de 250 g en PLA (~22 €/kg TTC soit 5,50 € de matière), l’électricité représente donc moins de 6 % du coût matière. En revanche, sur des impressions ABS/ASA nécessitant un plateau à 100–110 °C pendant 18 heures (~260 W moyens), l’énergie approche 1,17 € — un poste à intégrer dans vos devis professionnels.',
        ],
      },
      {
        baslik: '3. Bonnes Pratiques pour Optimiser Votre Budget Bobines en Euros',
        icerik: [
          '• Vérifiez toujours la masse nette (750 g ou 850 g vs 1 000 g sont fréquents chez certaines marques européennes historiques) en comparant uniquement en €/kg port compris.',
          '• Utilisez notre optimiseur de panier pour arbitrer entre franco de port d’une seule boutique et fractionnement sur deux enseignes.',
          '• Validez chaque fichier STL/3MF localement dans le calculateur en euros avant de lancer une série.',
        ],
      },
    ],
    sss: [
      { soru: 'Pourquoi certaines marques européennes vendent-elles des bobines de 750 g ou 850 g ?', cevap: 'Historiquement, plusieurs fabricants UE (Prusament 1 kg ou certains gammes industrielles 750 g) utilisent des formats différents ; la normalisation en €/kg port inclus élimine toute confusion.' },
      { soru: 'Le tarif électrique français rend-il l’impression longue non rentable ?', cevap: 'Non sur le PLA/PETG (0,03 €/heure environ). Seuls les grands plateaux chauffants à 100–110 °C méritent un suivi horaire précis en €/kWh.' },
    ],
  },
  {
    dil: 'fr',
    konuAnahtari: 'nem-malzeme',
    slug: 'gestion-humidite-filament-sechage-petg-tpu-nylon-france',
    kategori: 'Matériaux & Séchage',
    okumaDk: 7,
    tarih: '2026-11-29',
    baslik: 'Humidité & Matériaux Techniques : Séchage PLA/PETG/TPU/PA-CF et Contrôle du Gaspillage en Atelier',
    ozet: 'Façade atlantique, vallées humides ou garages non chauffés : comment prévenir la casse du PLA, le filage du PETG et la perte de résistance mécanique sur vos pièces techniques en Europe.',
    hizliCevap: 'Un cycle de séchage de 6 h à 60 °C pour du PETG ou TPU ne coûte qu’environ 0,09 € d’électricité en France tout en évitant le rebut de pièces à 5–20 €.',
    anahtarKonular: ['Seuils de température par polymère', 'Coût réel du séchage à 0,25 €/kWh', 'Conservation sous vide & gel de silice', 'Diagnostic rapide humidité vs rétraction'],
    bolumler: [
      {
        baslik: '1. L’Humidité Ambiante : Premier Ennemi Silencieux de l’Atelier',
        icerik: [
          'Dans une grande partie de la France (Bretagne, Normandie, Nord, régions côtières ou ateliers en sous-sol), l’hygrométrie dépasse régulièrement 65–75 %. Les filaments PETG, TPU et Polyamide (PA/PA-CF) absorbent rapidement l’humidité ambiante, provoquant micro-bulles dans la buse, surface rugueuse, délaminage et cheveux d’ange impossibles à corriger dans le trancheur.',
        ],
        tablo: {
          baslik: 'Barème de Séchage Recommandé & Coût Énergétique (0,25 €/kWh)',
          sutunlar: ['Polymère', 'Température', 'Durée', 'Hygrométrie cible', 'Coût élec. estimé / cycle'],
          satirlar: [
            ['PLA / PLA+', '45–50 °C', '4 h', '< 35 % HR', '~0,05 €'],
            ['PETG', '60–65 °C', '4–6 h', '< 25 % HR', '~0,09 €'],
            ['TPU (85A / 95A)', '55–60 °C', '6 h', '< 20 % HR', '~0,08 €'],
            ['ABS / ASA', '70–80 °C', '4–6 h', '< 25 % HR', '~0,11 €'],
            ['PA / PA-CF (Nylon)', '80–85 °C', '8–12 h', '< 15 % HR (boîte sèche)', '~0,22 €'],
          ],
        },
      },
      {
        baslik: '2. Ne Jamais Dépasser 55 °C sur le PLA (Transition Vitreuse)',
        icerik: [
          'Chauffer du PLA au-dessus de 55–60 °C ramollit les spires qui se collent entre elles sur la bobine. Respectez 45–50 °C maximum avec un déshydrateur dédié plutôt qu’un four ménager aux écarts thermiques imprécis.',
        ],
      },
      {
        baslik: '3. Combiner Chaleur + Stockage Étanche',
        icerik: [
          'Le gel de silice maintient une bobine sèche ; seule la chaleur + ventilation extrait l’eau déjà absorbée dans le polymère. Séchez avant stockage, puis enfermez en sac sous vide ou boîte hermétique avec indicateur d’humidité.',
        ],
      },
    ],
    sss: [
      { soru: 'Une bobine neuve sous vide peut-elle contenir de l’humidité ?', cevap: 'Oui, surtout pour le TPU, le PETG et le Nylon : un passage de quelques heures au sécheur améliore souvent la qualité de surface dès l’ouverture.' },
      { soru: 'Combien coûte l’utilisation régulière d’un sécheur de filament en France ?', cevap: 'Environ 0,05 € à 0,11 € par cycle complet de 4 à 6 heures — insignifiant face au prix d’une impression ratée.' },
    ],
  },
  {
    dil: 'fr',
    konuAnahtari: 'fiyatlandirma',
    slug: 'calculer-prix-vente-impression-3d-stl-marge-atelier',
    kategori: 'Devis & Rentabilité',
    okumaDk: 9,
    tarih: '2026-11-29',
    baslik: 'Fixer le Prix de Vente d’une Impression 3D en France : Formule STL, Main-d’Œuvre, Usure et Marge Nette',
    ozet: 'Facturer uniquement au poids ne couvre ni le temps machine ni le post-traitement. Voici une méthode claire en euros intégrant pertes, énergie, amortissement, purges multicouleurs et commissions.',
    hizliCevap: 'Un devis fiable sépare le coût matière (grammes + 10–25 % pertes/purges), l’occupation horaire machine (usure + €/kWh) et la main-d’œuvre, puis intègre un tampon aléas de 10 % et les frais de plateforme.',
    anahtarKonular: ['Équation de devis complète en EUR', 'Surcoût réel des purges multicouleurs', 'Amortissement machine par heure', 'Calculateur STL & optimisation Cura'],
    bolumler: [
      {
        baslik: '1. Pourquoi le Tarif Unique au Gramme Fausse Vos Devis',
        icerik: [
          'Deux pièces de 120 g peuvent demander 2 h30 en couches de 0,28 mm ou 13 heures en 0,08 mm avec retrait minutieux de supports. Les facturer au même prix au gramme décourage les commandes simples tout en faisant travailler vos imprimantes à perte sur les pièces détaillées.',
        ],
        tablo: {
          baslik: 'Comparaison de 3 Commandes Atelier de 120 g (France / UE)',
          sutunlar: ['Profil de pièce', 'Durée', 'Matière (+pertes)', 'Énergie + Usure (1,15 €/h)', 'Coût atelier complet', 'Prix conseillé'],
          satirlar: [
            ['Support mécanique 0,28 mm', '2,5 h', '128 g (~2,85 €)', '2,88 €', '5,73 € + MO 3 € = 8,73 €', '19–25 €'],
            ['Figurine fine 0,12 mm + supports', '11 h', '135 g (~3,00 €)', '12,65 €', '15,65 € + MO 8 € = 23,65 €', '48–62 €'],
            ['Objet 4 couleurs AMS / Combo', '14 h', '152 g (+26 % purge ~3,45 €)', '16,10 €', '19,55 € + MO 6 € = 25,55 €', '52–68 €'],
          ],
        },
      },
      {
        baslik: '2. Formule de Base Pour Calculer Votre Prix de Revient',
        icerik: [
          'Coût de revient = [Poids STL × (1 + Pertes %) × Prix €/kg port inclus / 1000] + [Heures × (kW × €/kWh + Amortissement/h)] + [Minutes opérateur] + [Marge casse 8–12 %].',
          'Testez instantanément vos fichiers STL ou 3MF dans le calculateur client Baski Hesap (zéro téléversement sur serveur) avant de remettre un devis.',
        ],
      },
      {
        baslik: '3. Réduire le Surcoût Multicouleur par Imbrication (Batch)',
        icerik: [
          'Imprimer 8 badges ou porte-clés simultanément sur le même plateau divise le poids des purges de changement de filament par 8 tout en rentabilisant la chauffe et le nivellement initial.',
        ],
      },
    ],
    sss: [
      { soru: 'Quel taux horaire machine prévoir pour une imprimante CoreXY à 600–800 € ?', cevap: 'L’amortissement matériel sur 2 500 heures plus les consommables (buses, PEI, courroies) représente environ 0,35 €/h ; la plupart des ateliers facturent 1,00 à 1,50 €/h d’occupation machine.' },
      { soru: 'Mes fichiers STL restent-ils confidentiels dans le calculateur Baski Hesap ?', cevap: 'Oui, l’analyse géométrique et le calcul de masse/coût s’exécutent entièrement en local dans votre navigateur.' },
    ],
  },

  // ===================== JAPAN (JA) =====================
  {
    dil: 'ja',
    konuAnahtari: 'piyasa-ekonomisi',
    slug: 'japan-3d-printing-filament-market-shipping-and-cost-guide',
    kategori: '日本市場分析',
    okumaDk: 8,
    tarih: '2026-11-29',
    baslik: '日本の3Dプリンター・フィラメント市場分析：公式ストア vs Amazon JP、配送料、電気代込み実原価ガイド',
    ozet: '日本国内でPLA・PETG・プリンターを購入する際の公式直販ストア（ELEGOO/Creality/Bambu JP）とAmazon・楽天・ヨドバシの実質価格差、送料無料ライン、そして1kWh=31円基準の造形原価構造を詳しく解説します。',
    hizliCevap: '単発1巻の急ぎ補充ではAmazon JPやヨドバシの送料無料が有利な一方、3巻以上のまとめ買いでは公式JPストアの送料無料ラインを超えたバンドル購入により1kgあたり20〜35%安く抑えられます。電気代は10時間造形で約35〜45円にとどまり、原価の9割近くをフィラメント単価と歩留まりが占めます。',
    anahtarKonular: ['公式JPストア vs Amazon JP・楽天・ヨドバシ', '送料無料ラインとまとめ買い単価', '1kWh=31円基準の電力コスト実測', '1kgあたり実質JPY単価の比較方法'],
    bolumler: [
      {
        baslik: '1. 日本国内ストアごとの購入チャネル比較（送料・ポイント・納期）',
        icerik: [
          '日本国内の3Dプリント用品市場では、①Bambu Lab JP・ELEGOO JP・Creality JP・SK本舗などの公式／専門ショップ、②Amazon.co.jp、③楽天市場・ヨドバシ.comなどの総合ECという3つの主要ルートがあります。公式ストアでは複数本バンドルやセール時の本体価格が非常に安い反面、少額注文では送料がかかる場合があります。',
          '逆にAmazon JPやヨドバシは1本からの翌日配送と実質送料無料が強みですが、タイムセール外では単価が高止まりしやすい傾向にあります。常に「商品価格＋送料」を1kgあたり（¥/kg）へ正規化して比較することが不可欠です。',
        ],
        tablo: {
          baslik: '日本の主な購入チャネル比較（1kg実質コスト目安）',
          sutunlar: ['購入チャネル', '1巻単品購入時', '3〜5巻まとめ買い', '配送スピード', '向いている用途'],
          satirlar: [
            ['Amazon JP', '2,200〜3,300円/kg（送料無料条件内）', '2,000〜2,800円/kg', '当日〜翌日', '急ぎの色補充・単発テスト造形'],
            ['公式JPストア (Bambu / ELEGOO / Creality)', '送料加算で割高な場合あり', '1,650〜2,400円/kg（送料無料達成）', '2〜5営業日', '黒・白・グレー等の常用フィラメント補充'],
            ['国内専門・総合店 (SK本舗・ヨドバシ・楽天)', '2,500〜4,200円/kg', 'ポイント実質割引あり', '1〜4日', 'エンジニアリングレジン・国産高品質材'],
          ],
        },
      },
      {
        baslik: '2. 日本の電気代（31円/kWh基準）が造形原価に占める割合',
        icerik: [
          '全国家庭電気製品公正取引協議会の目安単価（31円/kWh）を基準にすると、平均消費電力115WのCoreXYプリンターを10時間連続稼働させた場合の電気代は 0.115kW × 10h × 31円 ＝ 約35.7円 です。',
          '同条件でサポート材込み240gのPLA（2,600円/kg）を消費すると材料費は624円になるため、一般的なPLA/PETG造形では原価の90%以上がフィラメントと歩留まりで決まります。一方、100℃超の加熱ベッドでABS/ASAを長時間印刷する大型機（平均250W前後）では10時間で約78円となり、原価試算に含める価値が出ます。',
        ],
      },
      {
        baslik: '3. 日本環境ならではのチェックポイント（スプール径・リフィル・在庫）',
        icerik: [
          '• 500g・750g・800gなど変則容量スプールが増えており、見かけの安さに惑わされず必ず1kg換算単価（¥/kg）で比較してください。',
          '• AMSや各種マルチカラー機を使う場合は、紙スプール縁の摩耗やリフィル巻き替えの手間も考慮して選ぶと夜間印刷の失敗を防げます。',
        ],
      },
    ],
    sss: [
      { soru: '日本の3Dプリンター電気代は1時間あたりいくらですか？', cevap: '標準的なCoreXY（PLA造形・平均115W前後）で1時間あたり約3.5〜4円（31円/kWh換算）です。一晩10時間動かしても缶ジュース1本未満の金額です。' },
      { soru: '公式JPストアとAmazon JPのどちらで買うべきですか？', cevap: '1〜2本をすぐ使いたい時はAmazon JPが便利で、3本以上まとめて在庫補充する時は公式ストアのまとめ買い＋送料無料ライン活用が最安になりやすいです。' },
    ],
  },
  {
    dil: 'ja',
    konuAnahtari: 'nem-malzeme',
    slug: 'japan-humidity-filament-drying-petg-tpu-nylon-guide',
    kategori: '湿気対策・乾燥',
    okumaDk: 7,
    tarih: '2026-11-29',
    baslik: '日本の梅雨・高湿度対策：PLA折損・PETG糸引きを防ぐ乾燥温度と密閉保管完全ガイド',
    ozet: '梅雨時期に室内湿度が70〜85%に達する日本では、未開封後のPETG・TPU・ナイロンが数日で吸湿します。安全な乾燥温度・時間と電気代（数円レベル）を整理します。',
    hizliCevap: 'PETGやTPUは日本の梅雨期には開封後2〜3日で吸湿による糸引き・表面荒れが出始めます。60℃・6時間のフィラメント乾燥機稼働は電気代約11円程度で、数百〜数千円の造形失敗を防げます。',
    anahtarKonular: ['梅雨・夏場の吸湿メカニズム', 'PLA熱変形を防ぐ温度上限（Tg）', '素材別乾燥温度＆電気代一覧', '密閉ボックス＋シリカゲルの正しい運用'],
    bolumler: [
      {
        baslik: '1. 日本の気候で吸湿トラブルが多発する理由',
        icerik: [
          '日本の梅雨から夏場にかけては室内でも相対湿度70%超が珍しくありません。PETG、TPU、PVA、ナイロン（PA/PA-CF）といった吸湿性の高い樹脂は空気中の水分を急速に吸収し、200℃以上のノズル内で水蒸気が発泡して「パチパチ」という異音・表面のブツブツ・深刻な糸引き・層間剥離を引き起こします。',
          'またPLAも長期間湿気にさらされると加水分解により硬く脆くなり、ボーデンチューブ内でポキッと折れる原因になります。',
        ],
        tablo: {
          baslik: '素材別 フィラメント乾燥プロトコルと電気代目安（31円/kWh）',
          sutunlar: ['素材', '乾燥温度', '目安時間', '推奨保管湿度', '1サイクル電気代目安'],
          satirlar: [
            ['PLA / PLA+', '45〜50 ℃', '4時間', '35% RH以下', '約6円'],
            ['PETG', '60〜65 ℃', '4〜6時間', '25% RH以下', '約11円'],
            ['TPU (85A / 95A)', '55〜60 ℃', '6時間', '20% RH以下', '約10円'],
            ['ABS / ASA', '70〜80 ℃', '4〜6時間', '25% RH以下', '約14円'],
            ['PA (ナイロン) / PA-CF', '80〜85 ℃', '8〜12時間', '15% RH以下（ドライボックス直結）', '約28円'],
          ],
        },
      },
      {
        baslik: '2. PLAを60℃以上で乾かしてはいけない理由',
        icerik: [
          'PLAのガラス転移温度（Tg）は約55〜60℃です。65℃以上で長時間加熱すると巻かれたフィラメント同士が熱融着し、押し出し時にスプールから引き出せなくなってプリントが途中で停止します。必ず専用ドライヤーを使い45〜50℃を守ってください。',
        ],
      },
      {
        baslik: '3. シリカゲルは「乾燥機」ではなく「維持装置」',
        icerik: [
          '密閉容器にシリカゲルを入れても、すでにポリマー内部へ吸い込まれた水分は抜けません。必ず「温風ドライヤーで乾燥 → すぐドライボックス／圧縮袋＋シリカゲルで密閉」という順序で運用してください。',
        ],
      },
    ],
    sss: [
      { soru: '新品で真空パックされたフィラメントも乾燥が必要ですか？', cevap: 'はい。製造時の冷却工程や配送中の微細なピンホールにより、特にPETG・TPU・PA系は開封直後に一度乾燥させると表面品質が大きく安定します。' },
      { soru: '乾燥機を毎回使うと電気代が高くなりませんか？', cevap: '消費電力は50〜80W程度なので6時間回しても10〜14円前後です。1回の印刷失敗（数百円分のロス）を防ぐだけで十分元が取れます。' },
    ],
  },
  {
    dil: 'ja',
    konuAnahtari: 'fiyatlandirma',
    slug: '3d-print-pricing-formula-stl-cost-and-profit-japan',
    kategori: '原価計算・価格設定',
    okumaDk: 9,
    tarih: '2026-11-29',
    baslik: '3Dプリント受託造形・販売の価格設定完全ガイド：STL体積・電気代・減価償却・歩留まり計算',
    ozet: 'BOOTHやメルカリ、受託製造で「重さ×単価」だけで価格を決めると長時間造形ほど赤字になります。日本基準の電気代・償却費・サポート除去工数・多色パージロス・送料手数料まで含めた実践式を解説します。',
    hizliCevap: '赤字を出さない価格設計には、①材料費（サポート/パージ増分+10〜25%込み）、②稼働時間ベース原価（電気31円/kWh＋償却費）、③後処理人件費、④プラットフォーム手数料・送料逆算を分けて計算する必要があります。',
    anahtarKonular: ['時間軸と重量軸を分けた原価式', '多色印刷パージロスの正しい見積もり', '複数個同時配置（ネスティング）の効果', 'STLブラウザ計算機＆Cura連携'],
    bolumler: [
      {
        baslik: '1. 「1g＝◯円」の単純計算が危険な理由',
        icerik: [
          '同じ120gの造形物でも、0.28mm積層の実用ブラケットは2.5時間で終わる一方、0.10mm積層の細密フィギュアは12時間以上かかりサポート除去の手間も大きく異なります。同じグラム単価では長時間品がすべて実質赤字になります。',
        ],
        tablo: {
          baslik: '同じ120gの3案件における日本円（JPY）原価シミュレーション',
          sutunlar: ['案件タイプ', '造形時間', '材料費（ロス込み）', '電力＋償却 (150円/h目安)', '総製造原価（人件費込み）', '販売目安 (手数料・送料別)'],
          satirlar: [
            ['実用ブラケット (0.28mm・単色)', '2.5時間', '128g（約330円）', '375円', '705円＋工数300円＝1,005円', '2,200〜2,800円'],
            ['高精細フィギュア (0.12mm・サポート多)', '11時間', '135g（約350円）', '1,650円', '2,000円＋後処理900円＝2,900円', '5,800〜7,200円'],
            ['4色マルチカラー造形 (AMS/Combo)', '14時間', '152g（+26%パージ 約400円）', '2,100円', '2,500円＋工数600円＝3,100円', '6,200〜7,800円'],
          ],
        },
      },
      {
        baslik: '2. 日本国内向けの標準見積もり数式',
        icerik: [
          '製造原価 ＝ [モデル重量 × (1＋ロス率) × (送料込みスプール価格÷1000)] ＋ [稼働時間 × (電力kW×31円 ＋ 時間あたり減価償却・保守費)] ＋ [作業時間人件費] ＋ [失敗リスク予備費10%]。',
          'STLまたは3MFファイルをBaski Hesapのコスト計算機にドロップすれば、インフィル10/15/25/50%ごとの重量と原価をブラウザ上でサーバー送信ゼロのまま即座に比較できます。',
        ],
      },
      {
        baslik: '3. まとめ印刷（ネスティング）による多色パージ削減',
        icerik: [
          '色替えパージは「何個並べるか」ではなく「高さ方向の切り替え回数」で決まります。同じキーホルダーやバッジをプレート上に8個並べて同時印刷すれば、1個あたりのパージロスと初期キャリブレーション時間を8分の1に圧縮できます。',
        ],
      },
    ],
    sss: [
      { soru: '本体価格8万円〜12万円クラスのプリンターでは減価償却費は1時間いくら見込むべきですか？', cevap: '2,500時間稼働＋ノズル・ビルドプレート・ベルト交換などの保守費を合わせると、実費として45〜60円/時間が目安です。受注価格の試算では稼働枠確保のため120〜180円/時間として組む工房が多く見られます。' },
      { soru: 'STL原価計算ツールを使うとモデルデータがサーバーに保存されますか？', cevap: 'いいえ。STLおよび3MFの体積・重量計算はすべてお客様のブラウザ内で完結し、外部へ送信されません。' },
    ],
  },
  // ===================== РОССИЯ (RU) =====================
  {
    dil: 'ru',
    konuAnahtari: 'piyasa-ekonomisi',
    slug: 'ekonomika-filamenta-v-rossii-cena-za-kg-i-dostavka',
    kategori: 'Рынок и цены',
    okumaDk: 7,
    tarih: '2026-12-14',
    baslik: 'Экономика филамента в России: реальная цена за кг с доставкой и сравнение катушек',
    ozet: 'Почему ценник на карточке часто обманчив: как учитывать вес нетто (500 г / 750 г / 1 кг), стоимость доставки и пороги бесплатной пересылки при покупке PLA и PETG.',
    hizliCevap: 'Всегда приводите цену катушки к реальной стоимости за 1 кг с учётом доставки: катушка 750 г за 1 150 ₽ обходится в 1 533 ₽/кг — дороже, чем 1 кг за 1 450 ₽ с бесплатной доставкой.',
    anahtarKonular: ['Пересчёт ₽/кг для катушек 500–2000 г', 'Пороги бесплатной доставки', 'Оптимизация закупки через Умную корзину'],
    bolumler: [
      {
        baslik: '1. Ловушка нестандартного веса катушек',
        icerik: [
          'На рынке встречаются катушки 500 г, 750 г, 800 г и 1 кг в похожих коробках. Сравнение только по ценнику создаёт иллюзию экономии, поэтому Baski Hesap автоматически нормализует все предложения к ₽/кг.',
        ],
      },
      {
        baslik: '2. Как доставка меняет победителя при покупке 1–2 катушек',
        icerik: [
          'При заказе одной катушки доставка 300–450 ₽ добавляет до 25% к стоимости килограмма. Объединение 3–4 цветов в одном магазине с бесплатной доставкой часто выгоднее, чем охота за минимальной ценой на каждую катушку отдельно.',
        ],
      },
    ],
    sss: [
      { soru: 'Как быстро сравнить заказ из нескольких катушек?', cevap: 'Используйте Умную корзину (/ru/basket): добавьте 2–10 позиций и сравните покупку в одном магазине, гибридное разделение и минимум по каждой позиции.' },
    ],
  },
  {
    dil: 'ru',
    konuAnahtari: 'nem-malzeme',
    slug: 'sushka-filamenta-pla-petg-tpu-rezhimy-i-hranenie',
    kategori: 'Материалы и сушка',
    okumaDk: 8,
    tarih: '2026-12-14',
    baslik: 'Сушка и хранение филамента PLA, PETG, TPU и нейлона: температуры и защита от влаги',
    ozet: 'Почему новый PETG или TPU тянет паутину и щёлкает в сопле: проверенные режимы сушки по материалам и организация герметичного хранения.',
    hizliCevap: 'Большинство дефектов поверхности на PETG, TPU и PA связано с влагой. Сушка PETG при 60–65 °C в течение 4–6 часов полностью восстанавливает качество экструзии и прочность слоёв.',
    anahtarKonular: ['Температуры и время сушки PLA / PETG / TPU / ABS / PA', 'Признаки влажного пластика', 'Вакуумные пакеты и силикагель'],
    bolumler: [
      {
        baslik: '1. Рекомендуемые режимы сушки по материалам',
        icerik: [
          'PLA: 45–50 °C (3–4 ч). PETG: 60–65 °C (4–6 ч). TPU: 50–55 °C (4–6 ч). ABS/ASA: 70–80 °C (4–6 ч). Нейлон (PA): 75–85 °C (8–12 ч). Не превышайте температуру размягчения, чтобы витки не слиплись.',
        ],
      },
      {
        baslik: '2. Как хранить открытые катушки дома и в мастерской',
        icerik: [
          'После печати убирайте катушку в герметичный контейнер или вакуумный пакет с индикаторным силикагелем. При влажности ниже 20% PETG остаётся сухим месяцами.',
        ],
      },
    ],
    sss: [
      { soru: 'Нужно ли сушить абсолютно новую запечатанную катушку?', cevap: 'Для TPU, нейлона и иногда PETG — да: на производстве нить охлаждается в водяной ванне, поэтому контрольная сушка 3–4 часа избавляет от пузырьков и нитей.' },
    ],
  },
  {
    dil: 'ru',
    konuAnahtari: 'fiyatlandirma',
    slug: 'raschet-sebestoimosti-3d-pechati-stl-v-rublyah',
    kategori: 'Себестоимость и прайс',
    okumaDk: 8,
    tarih: '2026-12-14',
    baslik: 'Расчёт себестоимости 3D-печати в рублях: формула STL, электричество, амортизация и маржа',
    ozet: 'Почему расценка «рублей за грамм» приводит к убыткам на долгих печатях с тонким слоем. Полная формула сметы для заказной 3D-печати в России.',
    hizliCevap: 'Честная смета разделяет стоимость материала (с запасом +10–25% на поддержки/очистку) и машинное время (электричество ~6 ₽/кВт·ч + амортизация и обслуживание принтера 20–40 ₽/ч).',
    anahtarKonular: ['Почему формула по граммам ошибочна', 'Учёт времени принтера и электроэнергии', 'Локальный расчёт STL/3MF в браузере'],
    bolumler: [
      {
        baslik: '1. Базовая формула себестоимости детали',
        icerik: [
          'Себестоимость = [Вес × (1 + % брака) × (Цена катушки / 1000)] + [Часы × (Мощность кВт × 6 ₽ + Амортизация ₽/ч)] + Постобработка. Загрузите STL или 3MF в калькулятор Baski Hesap (/ru/cost-calculator) — файл не отправляется на сервер.',
        ],
      },
      {
        baslik: '2. Оптимизация многоцветной печати партиями',
        icerik: [
          'Количество смен цвета зависит от высоты модели, а не от числа копий на столе. Размещение 6–8 одинаковых брелоков за один запуск снижает удельный отход башни очистки в 6–8 раз.',
        ],
      },
    ],
    sss: [
      { soru: 'Передаются ли мои STL/3MF файлы на сервер в калькуляторе?', cevap: 'Нет, весь расчёт объёма, габаритов и веса выполняется локально в вашем браузере.' },
    ],
  },
  // ===================== ITALIA (IT) =====================
  {
    dil: 'it',
    konuAnahtari: 'piyasa-ekonomisi',
    slug: 'economia-filamento-italia-prezzo-al-kg-e-spedizione',
    kategori: 'Mercato e Prezzi',
    okumaDk: 7,
    tarih: '2026-12-14',
    baslik: 'Economia del filamento in Italia: prezzo reale al €/kg con spedizione e confronto bobine',
    ozet: 'Perché il prezzo di listino inganna: come valutare peso netto (500 g / 750 g / 1 kg), tariffe di spedizione e soglie gratuite su PLA e PETG.',
    hizliCevap: 'Confronta sempre il totale spedizione inclusa normalizzato a €/kg: una bobina da 750 g a 16,90 € costa 22,53 €/kg, più di una bobina da 1 kg a 19,90 € con spedizione gratuita.',
    anahtarKonular: ['Conversione €/kg per bobine 500–2000 g', 'Soglie spedizione gratuita in Italia', 'Ottimizzazione con Carrello Intelligente'],
    bolumler: [
      {
        baslik: '1. La trappola dei formati da 500 g e 750 g',
        icerik: [
          'Molti filamenti tecnici e PLA speciali sono venduti in bobine da 500 g o 750 g con confezioni identiche a quelle da 1 kg. Baski Hesap normalizza automaticamente ogni offerta in €/kg reale.',
        ],
      },
      {
        baslik: '2. Quanto incide la spedizione su 1 o 2 bobine',
        icerik: [
          'Su una singola bobina da 18 €, una spedizione da 6,90 € aggiunge quasi il 38% al prezzo unitario. Raggiungere la soglia di spedizione gratuita raggruppando 3–4 colori spesso fa risparmiare più di uno sconto del 10%.',
        ],
      },
    ],
    sss: [
      { soru: 'Come ottimizzare un ordine di più bobine in un clic?', cevap: 'Usa il Carrello Intelligente (/it/basket): aggiungi 2–10 articoli e confronta negozio singolo, divisione intelligente e minimo assoluto.' },
    ],
  },
  {
    dil: 'it',
    konuAnahtari: 'nem-malzeme',
    slug: 'essiccazione-filamento-pla-petg-tpu-temperature-conservazione',
    kategori: 'Materiali e Essiccazione',
    okumaDk: 8,
    tarih: '2026-12-14',
    baslik: 'Essiccazione e conservazione di PLA, PETG, TPU e Nylon: temperature e controllo umidità',
    ozet: 'Perché PETG e TPU fanno fili e scoppiettii sull’ugello anche da nuovi: tabella temperature di essiccazione e conservazione ermetica.',
    hizliCevap: 'La maggior parte dei difetti su PETG, TPU e PA dipende dall’umidità assorbita. Essiccare il PETG a 60–65 °C per 4–6 ore ripristina finitura superficiale e adesione tra i layer.',
    anahtarKonular: ['Temperature di essiccazione PLA / PETG / TPU / ABS / PA', 'Segnali di filamento umido', 'Sacchetti sottovuoto e gel di silice'],
    bolumler: [
      {
        baslik: '1. Temperature consigliate per ciascun materiale',
        icerik: [
          'PLA: 45–50 °C (3–4 h). PETG: 60–65 °C (4–6 h). TPU: 50–55 °C (4–6 h). ABS/ASA: 70–80 °C (4–6 h). Nylon (PA): 75–85 °C (8–12 h). Non superare mai la temperatura di transizione vetrosa per evitare che le spire si incollino.',
        ],
      },
      {
        baslik: '2. Conservazione tra una stampa e l’altra',
        icerik: [
          'Riponi subito le bobine aperte in drybox o sacchetti sottovuoto con silica gel indicatore. Mantenendo l’umidità sotto il 20% il filamento resta pronto alla stampa per mesi.',
        ],
      },
    ],
    sss: [
      { soru: 'Serve essiccare una bobina appena aperta dal sottovuoto?', cevap: 'Per TPU, Nylon e spesso PETG sì: il raffreddamento ad acqua in produzione lascia umidità residua che sparisce con 3–4 ore di essiccazione.' },
    ],
  },
  {
    dil: 'it',
    konuAnahtari: 'fiyatlandirma',
    slug: 'calcolo-costi-stampa-3d-stl-euro-elettricita-ammortamento',
    kategori: 'Costi e Preventivi',
    okumaDk: 8,
    tarih: '2026-12-14',
    baslik: 'Calcolo costi stampa 3D in Euro: formula STL, elettricità, ammortamento e margine',
    ozet: 'Perché tariffare «a grammo» fa perdere denaro sulle stampe lente ad alta risoluzione. La formula completa per preventivi 3D in Italia.',
    hizliCevap: 'Un preventivo sano separa costo materiale (con +10–25% per supporti/spurgo) e tempo macchina (elettricità ~0,28 €/kWh + usura/manutenzione 0,25–0,45 €/ora).',
    anahtarKonular: ['Perché il prezzo al grammo è rischioso', 'Calcolo energia elettrica e usura', 'Analisi locale STL/3MF nel browser'],
    bolumler: [
      {
        baslik: '1. Formula base del costo di produzione',
        icerik: [
          'Costo netto = [Grammi × (1 + % scarto) × (€/kg ÷ 1000)] + [Ore × (Potenza kW × 0,28 € + Usura €/h)] + Post-produzione. Trascina il tuo STL o 3MF nel calcolatore Baski Hesap (/it/cost-calculator) senza caricare file sul server.',
        ],
      },
      {
        baslik: '2. Stampare lotti multicolore sullo stesso piatto',
        icerik: [
          'Il numero di cambi colore dipende dall’altezza Z, non dal numero di copie. Stampare 6–8 portachiavi uguali insieme riduce lo scarto della torre di spurgo di 6–8 volte per pezzo.',
        ],
      },
    ],
    sss: [
      { soru: 'I miei file STL/3MF vengono caricati sui vostri server?', cevap: 'No, il calcolo di volume, dimensioni e peso avviene interamente in locale nel tuo browser.' },
    ],
  },
  // ===================== ÇİN (CN) =====================
  {
    dil: 'cn',
    konuAnahtari: 'piyasa-ekonomisi',
    slug: 'china-filament-economics-price-per-kg-and-shipping',
    kategori: '耗材经济学',
    okumaDk: 7,
    tarih: '2026-12-14',
    baslik: '中国 3D 打印耗材避坑指南：为何必须看含运费每公斤单价（¥/kg）？',
    ozet: '为什么 500g 小卷或不包邮低标价并不一定划算？教你用含运费 ¥/kg 单价与智能凑单购物车省下真实开支。',
    hizliCevap: '只看商品标价容易踩坑：小克重卷材或单卷运费会悄悄抬高单价。按 1kg 净重折算含运费 ¥/kg 并合理凑单包邮，每卷常可省 10%–25%。',
    anahtarKonular: ['每公斤单价 (¥/kg) 计算方法', '包邮门槛与整单拆分策略', '远离小样与缺货虚低价'],
    bolumler: [
      {
        baslik: '1. 标价低不等于每公斤便宜',
        icerik: [
          '市面常见 250g、500g、750g、1kg 及多卷装规格，加上不同店铺满减与偏远地区运费差异，直接比标价很容易误判。',
          'Baski Hesap 自动识别净重与运费规则，将其统一折算为 ¥/kg 含运费到手价，一眼锁定真低价。',
        ],
      },
      {
        baslik: '2. 3–4 卷多色耗材一次性凑单更划算',
        icerik: [
          '针对拓竹 AMS、创想 CFS 等多色用户，一次性凑齐黑/白/灰或主色调 3–4 卷，往往能跨过店铺满减与包邮门槛，摊薄每卷综合成本。',
        ],
      },
    ],
    sss: [
      { soru: '如何一键对比多卷耗材在不同店铺的包邮方案？', cevap: '打开智能购物车（/cn/basket），添加 2–10 件所需耗材，即可同时对比单店凑单、智能拆单与全网最低价三种方案。' },
    ],
  },
  {
    dil: 'cn',
    konuAnahtari: 'nem-malzeme',
    slug: 'filament-drying-guide-pla-petg-tpu-temperatures',
    kategori: '材料与防潮',
    okumaDk: 6,
    tarih: '2026-12-14',
    baslik: 'PLA、PETG 与 TPU 耗材受潮烘干全指南：温度、时长与回南天密封保存',
    ozet: '打印拉丝、起泡、层间发脆？一文掌握主流耗材安全烘干温度表与低成本防潮箱保存技巧。',
    hizliCevap: '耗材受潮是拉丝与喷嘴噼啪异响的头号元凶：PLA 建议 45–50 °C 烘 4–6 小时，PETG 60–65 °C 烘 5–6 小时，TPU 50–55 °C 烘 6 小时。',
    anahtarKonular: ['PLA / PETG / TPU 烘干温度对照表', '南方潮湿季节密封保存', '防潮如何减少打印废件'],
    bolumler: [
      {
        baslik: '1. 常见 3D 耗材安全烘干参数',
        icerik: [
          'PLA / PLA+：45–50 °C 烘干 4–6 小时（超过 55 °C 易软化粘卷）。PETG：60–65 °C 烘干 5–6 小时。TPU：50–55 °C 烘干 6 小时，且建议打印全程放在烘干盒内直接出丝。',
        ],
      },
      {
        baslik: '2. 烘干后的日常密封储存',
        icerik: [
          '烘干结束后立即装入配带硅胶干燥剂与湿度计的密封箱或真空袋中，将相对湿度保持在 20% 以下，避免反复受潮脆断。',
        ],
      },
    ],
    sss: [
      { soru: '刚拆封的全新真空包装耗材需要烘干吗？', cevap: '部分 PETG 和 TPU 工厂水冷拉丝后可能残留微量水分，若开打出现轻微拉丝或气泡，先烘干 4 小时往往立竿见影。' },
    ],
  },
  {
    dil: 'cn',
    konuAnahtari: 'fiyatlandirma',
    slug: '3d-printing-cost-formula-cny-stl-electricity-depreciation',
    kategori: '成本与报价',
    okumaDk: 8,
    tarih: '2026-12-14',
    baslik: '3D 打印人民币报价公式：STL 克重、电费、机器折旧与利润率精算',
    ozet: '为什么按“每克几毛钱”接单在慢速精细件上会亏本？完整拆解中国 3D 打印工作室报价模型。',
    hizliCevap: '稳健报价应拆分材料成本（计入 10%–25% 支撑与换色损耗）与机时成本（电费约 ¥0.60/kWh + 喷嘴皮带折旧约 ¥1.5–¥3.0/小时）。',
    anahtarKonular: ['为什么不能只按克重定价', '电费与机时折旧算法', '浏览器本地 STL/3MF 无上传估算'],
    bolumler: [
      {
        baslik: '1. 标准生产净成本公式',
        icerik: [
          '净成本 = [克重 × (1 + 损耗率) × (¥/kg ÷ 1000)] + [时长 × (功率 kW × ¥0.60 + 折旧 ¥/h)] + 后处理工时。将 STL 或 3MF 直接拖入 Baski Hesap 成本计算器（/cn/cost-calculator），文件全程不上传即可秒算。',
        ],
      },
      {
        baslik: '2. 满盘批量排布大幅摊薄多色废料',
        icerik: [
          '多色打印的换色次数只取决于模型 Z 轴高度，与同盘摆放数量无关。同盘一次打印 6–8 个同款挂件，单件冲料损耗可直降 6–8 倍。',
        ],
      },
    ],
    sss: [
      { soru: '使用 STL/3MF 成本计算器会上传我的图纸文件吗？', cevap: '不会。模型尺寸、体积与耗材克重均在您的本地浏览器内完成计算，绝不上传至服务器。' },
    ],
  },
];

function yaziUrl(y) {
  return `${GLOBAL_BLOG_DIZIN_YOLLARI[y.dil]}/${y.slug}`;
}

function alternatifHaritasi(y) {
  const esler = BLOG_YAZILARI.filter(x => x.konuAnahtari === y.konuAnahtari);
  const out = {};
  for (const x of esler) out[x.dil] = yaziUrl(x);
  if (out.en) out['x-default'] = out.en;
  return out;
}

function blogYaziBul(dil, slug) {
  const s = String(slug || '').replace(/\/+$/, '').toLowerCase();
  return BLOG_YAZILARI.find(y => y.dil === dil && y.slug === s) || null;
}

function bolgeselYazilar(dil) {
  return BLOG_YAZILARI.filter(y => y.dil === dil);
}

/**
 * Ülke rehber sayfası (`/rehber`, `/en/guides`, `/fr/guides`, `/ja/guides`) içine yerleştirilen
 * editoryal blog vitrini bloğu.
 */
export function rehberBlogBolumuHtml(dil = 'tr') {
  const kod = UI[dil] ? dil : 'tr';
  const t = UI[kod];
  const yazilar = bolgeselYazilar(kod);
  const dizinYolu = GLOBAL_BLOG_DIZIN_YOLLARI[kod];

  const kartlar = yazilar.map(y => `
    <article class="rehber-kart">
      <div class="rehber-kart-ust">
        <span class="rehber-rozet">${htmlKacis(y.kategori)} · ${y.okumaDk} ${htmlKacis(t.sureEtiket)}</span>
        <span class="seo-mini-alt">${htmlKacis(y.tarih)}</span>
      </div>
      <h3 class="rehber-baslik" style="font-size:16px">${htmlKacis(y.baslik)}</h3>
      <p class="rehber-ozet">${htmlKacis(y.ozet)}</p>
      <div class="rehber-canli-band notr">${htmlKacis(y.anahtarKonular.slice(0, 3).join(' · '))}</div>
      <a class="rehber-cta" href="${htmlKacis(yaziUrl(y))}">${htmlKacis(t.okuCta)}</a>
    </article>`).join('');

  const ulkeLinkleri = ULKE_BAGLARI.map(u =>
    `<a class="seo-kat-hap${u.dil === kod ? ' etkin' : ''}" href="${htmlKacis(u.yol)}">${htmlKacis(u.etiket)}</a>`
  ).join('');

  return `<section class="seo-kart" style="margin-top:24px" aria-label="${htmlKacis(t.bolumBaslik)}">
    <div class="seo-rehber-ust" style="margin-bottom:14px">
      <div>
        <h2 class="bolum-baslik" style="margin:0 0 4px">${htmlKacis(t.bolumBaslik)}</h2>
        <p class="ipucu" style="margin:0">${htmlKacis(t.bolumAlt)}</p>
      </div>
      <a class="seo-cta" style="padding:8px 14px;font-size:13px" href="${htmlKacis(dizinYolu)}">${htmlKacis(t.tumBlogBtn)}</a>
    </div>
    <div class="seo-kat-bar" aria-label="${htmlKacis(t.digerUlkeler)}">${ulkeLinkleri}</div>
    <div class="rehber-izgara">${kartlar}</div>
  </section>`;
}

/** Gerçek veritabanı piyasa göstergesi (sıfır uydurma veri). */
function canliPiyasaBlokuHtml(market, dil, tumUrunler = []) {
  const t = UI[dil] || UI.tr;
  const yerel = market === 'tr' ? 'tr-TR' : (market === 'fr' ? 'fr-FR' : (market === 'jp' ? 'ja-JP' : 'en-US'));
  const endeks = piyasaEndeksiVerisi(market);
  const katFormat = (k) => (k && k.enDusuk > 0)
    ? `${formatPara(k.enDusuk, endeks.currency, yerel)}${k.medyan > 0 ? ` / ${formatPara(k.medyan, endeks.currency, yerel)}` : ''}`
    : t.stokYokNot;

  const ornekler = (Array.isArray(tumUrunler) ? tumUrunler : [])
    .filter(u => u && Number(u.enUcuzFiyat) > 0 && u.stokluSayisi > 0)
    .slice(0, 3);

  const ornekHtml = ornekler.length
    ? `<div style="margin-top:12px">
        <div class="seo-piyasa-etiket" style="margin-bottom:8px">${htmlKacis(t.ornekUrunler)}:</div>
        <div class="seo-ic-linkler">
          ${ornekler.map(u => `<a class="seo-ic-link" href="${htmlKacis(u.yol)}">${htmlKacis(u.ad)} · <b>${htmlKacis(formatPara(u.enUcuzFiyat, u.paraBirimi || endeks.currency, yerel))}</b></a>`).join('')}
        </div>
      </div>`
    : '';

  return `<section class="seo-kart" id="piyasa" aria-label="${htmlKacis(t.piyasaBaslik)}">
    <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-bottom:8px">
      <h2 style="margin:0;font-size:18px">${htmlKacis(t.piyasaBaslik)}</h2>
      <span class="rehber-rozet">${htmlKacis(endeks.guncelleme)}</span>
    </div>
    <p class="ipucu" style="margin:0 0 10px">${htmlKacis(t.piyasaNot)}</p>
    <div class="seo-piyasa-izgara">
      <div class="seo-piyasa-kutu"><div class="seo-piyasa-etiket">${htmlKacis(t.magazaSayi)}</div><div class="seo-piyasa-deger">${endeks.magazaSayisi}</div></div>
      <div class="seo-piyasa-kutu"><div class="seo-piyasa-etiket">${htmlKacis(t.izlenenUrun)}</div><div class="seo-piyasa-deger">${endeks.toplamUrun}</div></div>
      <div class="seo-piyasa-kutu"><div class="seo-piyasa-etiket">${htmlKacis(t.plaTaban)}</div><div class="seo-piyasa-deger">${htmlKacis(katFormat(endeks.kategoriler.pla))}</div></div>
      <div class="seo-piyasa-kutu"><div class="seo-piyasa-etiket">${htmlKacis(t.petgTaban)}</div><div class="seo-piyasa-deger">${htmlKacis(katFormat(endeks.kategoriler.petg))}</div></div>
      <div class="seo-piyasa-kutu"><div class="seo-piyasa-etiket">${htmlKacis(t.yaziciTaban)}</div><div class="seo-piyasa-deger">${htmlKacis(katFormat(endeks.kategoriler.yazici))}</div></div>
    </div>
    ${ornekHtml}
  </section>`;
}

function araclarCubuguHtml(dil) {
  const t = UI[dil] || UI.tr;
  const malYol = dil === 'tr' ? '/maliyet.html' : (GLOBAL_MALIYET_YOLLARI[dil] || '/en/cost-calculator');
  const sepYol = dil === 'tr' ? '/sepet.html' : (dil === 'fr' ? '/fr/panier' : `/${dil}/basket`);
  const slcYol = dil === 'tr' ? '/slicer.html' : `/${dil}/slicer`;
  const endYol = dil === 'tr' ? GEO_ENDEKS_YOLLARI.tr : GEO_ENDEKS_YOLLARI.en;
  return `<section class="seo-rehber-kart" style="margin-top:8px" aria-label="${htmlKacis(t.araclarBaslik)}">
    <div class="seo-rehber-ust">
      <div>
        <h2 class="bolum-baslik" style="margin:0 0 4px">${htmlKacis(t.araclarBaslik)}</h2>
      </div>
      <a class="seo-tum-link" href="${htmlKacis(GLOBAL_REHBER_YOLLARI[dil])}">${htmlKacis(t.rehbereDon)}</a>
    </div>
    <div class="seo-rehber-baglar">
      <a href="${htmlKacis(malYol)}">${htmlKacis(t.maliyetBtn)}</a>
      <a href="${htmlKacis(sepYol)}">${htmlKacis(t.sepetBtn)}</a>
      <a href="${htmlKacis(slcYol)}">${htmlKacis(t.slicerBtn)}</a>
      <a href="${htmlKacis(endYol)}">${htmlKacis(t.endeksBtn)}</a>
      <a href="${htmlKacis(GLOBAL_AI_REHBER_YOLLARI[dil] || GLOBAL_AI_REHBER_YOLLARI.en)}">Meshy vs Hi3D</a>
    </div>
  </section>`;
}

/** Ülke blog dizini (`/rehber/blog`, `/en/guides/blog`, `/fr/guides/blog`, `/ja/guides/blog`). */
export function blogDiziniHtml(dil = 'tr', tabanUrl = 'https://baskihesap.tech', tumUrunler = []) {
  const kod = UI[dil] ? dil : 'tr';
  const t = UI[kod];
  const market = DIL_PAZAR[kod];
  const kok = String(tabanUrl || 'https://baskihesap.tech').replace(/\/+$/, '');
  const anaYol = kod === 'tr' ? '/' : `/${kod}`;
  const rehberYol = GLOBAL_REHBER_YOLLARI[kod];
  const canonicalUrl = `${kok}${GLOBAL_BLOG_DIZIN_YOLLARI[kod]}`;
  const alternates = { ...GLOBAL_BLOG_DIZIN_YOLLARI, 'x-default': GLOBAL_BLOG_DIZIN_YOLLARI.en };
  const yazilar = bolgeselYazilar(kod);

  const kartlar = yazilar.map(y => `
    <article class="rehber-kart">
      <div class="rehber-kart-ust">
        <span class="rehber-rozet">${htmlKacis(y.kategori)} · ${y.okumaDk} ${htmlKacis(t.sureEtiket)}</span>
        <span class="seo-mini-alt">${htmlKacis(y.tarih)}</span>
      </div>
      <h2 class="rehber-baslik">${htmlKacis(y.baslik)}</h2>
      <p class="rehber-ozet">${htmlKacis(y.ozet)}</p>
      <div style="font-size:12.5px;color:var(--gri-metin);line-height:1.55">
        <b>${htmlKacis(t.konuBasliklari)}:</b>
        <ul style="margin:6px 0 0 18px;padding:0">
          ${y.anahtarKonular.map(m => `<li>${htmlKacis(m)}</li>`).join('')}
        </ul>
      </div>
      <a class="rehber-cta" style="margin-top:auto" href="${htmlKacis(yaziUrl(y))}">${htmlKacis(t.okuCta)}</a>
    </article>`).join('');

  const ulkeSecici = ULKE_BAGLARI.map(u =>
    `<a class="seo-kat-hap${u.dil === kod ? ' etkin' : ''}" href="${htmlKacis(u.yol)}">${htmlKacis(u.etiket)}</a>`
  ).join('');

  return sayfaIskeleti({
    title: t.dizinTitle,
    description: t.dizinDesc,
    canonicalUrl,
    ogImage: `${kok}/og-gorsel.png`,
    aktifNav: 'rehber',
    dil: kod,
    dilYolHaritasi: alternates,
    jsonLdList: [
      {
        '@context': 'https://schema.org',
        '@type': 'Blog',
        name: t.dizinTitle.replace(/ \| .+$/, ''),
        description: t.dizinDesc,
        inLanguage: kod === 'cn' ? 'zh-CN' : kod,
        url: canonicalUrl,
        blogPost: yazilar.map(y => ({
          '@type': 'BlogPosting',
          headline: y.baslik,
          url: `${kok}${yaziUrl(y)}`,
          datePublished: y.tarih,
          dateModified: y.tarih,
        })),
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: t.anaSayfa, item: `${kok}${anaYol}` },
          { '@type': 'ListItem', position: 2, name: t.rehberler, item: `${kok}${rehberYol}` },
          { '@type': 'ListItem', position: 3, name: t.blog, item: canonicalUrl },
        ],
      },
    ],
    govdeHtml: `
      <nav class="seo-yol"><a href="${anaYol}">${htmlKacis(t.anaSayfa)}</a> › <a href="${rehberYol}">${htmlKacis(t.rehberler)}</a> › <span>${htmlKacis(t.blog)}</span></nav>
      <section class="hero seo-hero">
        <div class="hero-ic">
          <span class="hero-rozet">${t.dizinRozet}</span>
          <h1>${t.dizinH1}</h1>
          <p>${htmlKacis(t.dizinAlt)}</p>
          <div class="hero-istatistik">
            <span><b>${yazilar.length}</b> ${htmlKacis(t.blog)}</span>
            <span>${htmlKacis(t.ulkeEtiket)}</span>
          </div>
        </div>
      </section>
      <div class="seo-kat-bar" aria-label="${htmlKacis(t.digerUlkeler)}">${ulkeSecici}</div>
      ${canliPiyasaBlokuHtml(market, kod, tumUrunler)}
      <div class="rehber-izgara">${kartlar}</div>
      ${araclarCubuguHtml(kod)}`,
  });
}

/** Tekil detaylı blog yazısı sayfası. Bulunamazsa `null` döner. */
export function blogYazisiHtml(dil = 'tr', slug = '', tabanUrl = 'https://baskihesap.tech', tumUrunler = []) {
  const kod = UI[dil] ? dil : 'tr';
  const y = blogYaziBul(kod, slug);
  if (!y) return null;

  const t = UI[kod];
  const market = DIL_PAZAR[kod];
  const kok = String(tabanUrl || 'https://baskihesap.tech').replace(/\/+$/, '');
  const anaYol = kod === 'tr' ? '/' : `/${kod}`;
  const rehberYol = GLOBAL_REHBER_YOLLARI[kod];
  const blogDizinYol = GLOBAL_BLOG_DIZIN_YOLLARI[kod];
  const canonicalUrl = `${kok}${yaziUrl(y)}`;
  const alternates = alternatifHaritasi(y);

  const duzMetinUzunluk = y.bolumler
    .flatMap(b => [...b.icerik, b.baslik])
    .join(' ').split(/\s+/).filter(Boolean).length;

  const icindekilerHtml = `<nav class="seo-kart" aria-label="${htmlKacis(t.icindekiler)}">
    <div style="font-size:13px;font-weight:600;margin-bottom:8px;color:var(--metin)">${htmlKacis(t.icindekiler)}</div>
    <div class="seo-ic-linkler">
      ${y.bolumler.map((b, i) => `<a class="seo-ic-link" href="#b${i + 1}">${htmlKacis(b.baslik)}</a>`).join('')}
      <a class="seo-ic-link" href="#piyasa">${htmlKacis(t.piyasaBaslik)}</a>
      <a class="seo-ic-link" href="#sss">${htmlKacis(t.sssBaslik)}</a>
    </div>
  </nav>`;

  const bolumlerHtml = y.bolumler.map((b, i) => {
    const tabloHtml = b.tablo
      ? `<div style="margin-top:16px">
          <h3 style="margin:0 0 8px;font-size:15.5px">${htmlKacis(b.tablo.baslik)}</h3>
          <div style="overflow-x:auto">
            <table class="seo-tablo">
              <thead><tr>${b.tablo.sutunlar.map(s => `<th>${htmlKacis(s)}</th>`).join('')}</tr></thead>
              <tbody>${b.tablo.satirlar.map(satir => `<tr>${satir.map((h, idx) => `<td>${idx === 0 ? `<b>${htmlKacis(h)}</b>` : htmlKacis(h)}</td>`).join('')}</tr>`).join('')}</tbody>
            </table>
          </div>
        </div>`
      : '';
    return `<section class="seo-kart blog-makale" id="b${i + 1}">
      <h2 style="margin-top:0;font-size:20px">${htmlKacis(b.baslik)}</h2>
      ${b.icerik.map(p => `<p style="line-height:1.7;margin:10px 0">${htmlKacis(p)}</p>`).join('')}
      ${tabloHtml}
    </section>`;
  }).join('');

  const sssHtml = y.sss?.length
    ? `<section class="seo-kart" id="sss">
        <h2 style="margin-top:0">${htmlKacis(t.sssBaslik)}</h2>
        <div class="seo-sss">
          ${y.sss.map((s, idx) => `<details${idx === 0 ? ' open' : ''}>
            <summary>${htmlKacis(s.soru)}</summary>
            <p>${htmlKacis(s.cevap)}</p>
          </details>`).join('')}
        </div>
      </section>`
    : '';

  const digerYazilar = bolgeselYazilar(kod).filter(x => x.slug !== y.slug);
  const digerHtml = `<section class="seo-kart" aria-label="${htmlKacis(t.digerYazilar)}">
    <h2 style="margin-top:0;font-size:18px">${htmlKacis(t.digerYazilar)}</h2>
    <div class="rehber-izgara">
      ${digerYazilar.map(d => `<a class="rehber-kart" href="${htmlKacis(yaziUrl(d))}">
        <span class="rehber-rozet">${htmlKacis(d.kategori)} · ${d.okumaDk} ${htmlKacis(t.sureEtiket)}</span>
        <div class="rehber-baslik" style="font-size:15.5px">${htmlKacis(d.baslik)}</div>
        <div class="rehber-ozet">${htmlKacis(d.ozet)}</div>
        <span class="rehber-cta">${htmlKacis(t.okuCta)}</span>
      </a>`).join('')}
    </div>
    <div class="seo-butonlar" style="margin-top:16px">
      <a class="seo-cta ikincil" href="${htmlKacis(blogDizinYol)}">${htmlKacis(t.blogaDon)}</a>
      <a class="seo-cta ikincil" href="${htmlKacis(rehberYol)}">${htmlKacis(t.rehbereDon)}</a>
    </div>
  </section>`;

  const ulkeAlternatifCubuk = ULKE_BAGLARI.map(u => {
    const hedef = alternates[u.dil] || u.yol;
    return `<a class="seo-kat-hap${u.dil === kod ? ' etkin' : ''}" href="${htmlKacis(hedef)}">${htmlKacis(u.etiket)}</a>`;
  }).join('');

  return sayfaIskeleti({
    title: `${y.baslik} | ${kod === 'tr' ? 'Baskı Hesap' : 'Baski Hesap'}`,
    description: y.ozet,
    canonicalUrl,
    ogImage: `${kok}/og-gorsel.png`,
    ogType: 'article',
    aktifNav: 'rehber',
    dil: kod,
    dilYolHaritasi: alternates,
    jsonLdList: [
      {
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: y.baslik,
        description: y.ozet,
        articleSection: y.kategori,
        inLanguage: kod === 'cn' ? 'zh-CN' : kod,
        datePublished: y.tarih,
        dateModified: y.tarih,
        wordCount: duzMetinUzunluk,
        mainEntityOfPage: canonicalUrl,
        speakable: { '@type': 'SpeakableSpecification', cssSelector: ['h1', '.geo-ozet'] },
        author: { '@type': 'Organization', name: 'Baskı Hesap' },
        publisher: { '@type': 'Organization', name: 'Baskı Hesap' },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: t.anaSayfa, item: `${kok}${anaYol}` },
          { '@type': 'ListItem', position: 2, name: t.rehberler, item: `${kok}${rehberYol}` },
          { '@type': 'ListItem', position: 3, name: t.blog, item: `${kok}${blogDizinYol}` },
          { '@type': 'ListItem', position: 4, name: y.baslik, item: canonicalUrl },
        ],
      },
      ...(y.sss?.length ? [{
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: y.sss.map(s => ({
          '@type': 'Question',
          name: s.soru,
          acceptedAnswer: { '@type': 'Answer', text: s.cevap },
        })),
      }] : []),
    ],
    govdeHtml: `
      <nav class="seo-yol"><a href="${anaYol}">${htmlKacis(t.anaSayfa)}</a> › <a href="${rehberYol}">${htmlKacis(t.rehberler)}</a> › <a href="${blogDizinYol}">${htmlKacis(t.blog)}</a> › <span>${htmlKacis(y.kategori)}</span></nav>
      <article>
        <section class="hero seo-hero">
          <div class="hero-ic">
            <span class="hero-rozet">${htmlKacis(t.ulkeEtiket)} · ${htmlKacis(y.kategori)} · ${y.okumaDk} ${htmlKacis(t.sureEtiket)}</span>
            <h1>${htmlKacis(y.baslik)}</h1>
            <p>${htmlKacis(y.ozet)}</p>
            <div class="hero-istatistik">
              <span>${htmlKacis(y.tarih)}</span>
              <span>${y.bolumler.length} ${htmlKacis(t.bolumEtiket)}</span>
            </div>
          </div>
        </section>
        <div class="seo-kat-bar" aria-label="${htmlKacis(t.digerUlkeler)}">${ulkeAlternatifCubuk}</div>
        <div class="seo-fiyat-kutu geo-ozet">
          <div><b>${htmlKacis(t.hizliCevap)} (${htmlKacis(y.tarih)}):</b> ${htmlKacis(y.hizliCevap)}</div>
        </div>
        ${icindekilerHtml}
        ${bolumlerHtml}
        ${canliPiyasaBlokuHtml(market, kod, tumUrunler)}
        ${sssHtml}
      </article>
      ${digerHtml}
      ${araclarCubuguHtml(kod)}`,
  });
}

export function blogSitemapKayitlari(dil = null) {
  const bugun = new Date().toISOString().slice(0, 10);
  const diller = dil ? [dil] : ['tr', 'en', 'fr', 'ja', 'ru', 'it', 'cn'];
  const dizinAlternates = { ...GLOBAL_BLOG_DIZIN_YOLLARI, 'x-default': GLOBAL_BLOG_DIZIN_YOLLARI.en };
  const liste = [];
  for (const d of diller) {
    if (!GLOBAL_BLOG_DIZIN_YOLLARI[d]) continue;
    liste.push({
      dil: d,
      yol: GLOBAL_BLOG_DIZIN_YOLLARI[d],
      oncelik: '0.85',
      siklik: 'weekly',
      lastmod: bugun,
      alternates: dizinAlternates,
    });
    for (const y of bolgeselYazilar(d)) {
      liste.push({
        dil: d,
        yol: yaziUrl(y),
        oncelik: '0.80',
        siklik: 'weekly',
        lastmod: y.tarih || bugun,
        alternates: alternatifHaritasi(y),
      });
    }
  }
  return liste;
}
