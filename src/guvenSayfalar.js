/**
 * Güven, Şeffaflık, Gizlilik & İletişim Sayfaları (TR / EN / FR / JA) — 2026-11-27
 *
 * Amaç: Ziyaretçiler, arama motorları (Google E-E-A-T) ve iş ortaklığı ağları
 * (Awin, Impact, Amazon Associates, eBay Partner Network vb.) için açık kimlik,
 * veri gizliliği, şeffaf fiyatlandırma metodolojisi, affiliate açıklaması ve
 * kurumsal iletişim (info@baskihesap.tech) sayfaları sunar.
 */
import { htmlKacis, sayfaIskeleti, navYollariGetir } from './seoSayfalar.js';
import { normalizeDil, sozlukGetir } from './i18n/index.js';

export const KURUMSAL_EPOSTA = 'info@baskihesap.tech';

export const GUVEN_YOLLARI = Object.freeze({
  hakkimizda: Object.freeze({
    tr: '/hakkimizda',
    en: '/en/about',
    fr: '/fr/a-propos',
    ja: '/ja/about',
    ru: '/ru/about',
    it: '/it/about',
    cn: '/cn/about',
  }),
  gizlilik: Object.freeze({
    tr: '/gizlilik',
    en: '/en/privacy',
    fr: '/fr/confidentialite',
    ja: '/ja/privacy',
    ru: '/ru/privacy',
    it: '/it/privacy',
    cn: '/cn/privacy',
  }),
  iletisim: Object.freeze({
    tr: '/iletisim',
    en: '/en/contact',
    fr: '/fr/contact',
    ja: '/ja/contact',
    ru: '/ru/contact',
    it: '/it/contact',
    cn: '/cn/contact',
  }),
});

const KOPYA = Object.freeze({
  hakkimizda: {
    tr: {
      title: 'Hakkımızda & Metodoloji — Baskı Hesap (baskihesap.tech)',
      desc: 'Baskı Hesap, 3D yazıcı, filament, reçine ve yedek parça fiyatlarını kargo dahil ve birim kg/L bazında şeffaf biçimde karşılaştıran bağımsız bir platformdur.',
      schemaType: 'AboutPage',
      crumb: 'Hakkımızda',
      rozet: 'Bağımsız 3D Baskı Karşılaştırma & Maliyet Platformu',
      h1: 'Baskı Hesap Hakkında',
      giris: 'Baskı Hesap (<b>baskihesap.tech</b>), Türkiye, ABD, Fransa/Avrupa (FR/EU), İtalya, Rusya, Çin ve Japonya dahil 8 bölgesel pazardaki 220+ resmi 3D yazıcı üreticisi ile uzman mağazanın fiyatlarını <b>gerçek ödeme tutarı</b> üzerinden şeffaf biçimde karşılaştıran bağımsız bir yazılım projesidir.',
      bolumler: [
        {
          baslik: 'Fiyatları Nasıl Karşılaştırıyoruz?',
          maddeler: [
            '<b>Kargo dahil gerçek tutar (sabit & kademeli):</b> Yalnızca vitrin/etiket fiyatını değil, mağazanın bilinen sabit veya sepet tutarına göre kademeli kargo ücretini, ücretsiz kargo eşiklerini ve herkesin erişebildiği genel indirimleri hesaba katarız.',
            '<b>Stok, sıfır ürün ve numune disiplini:</b> Tükenen ürünler en ucuz olarak gösterilmez; 50g–250g numune bobinleri ile ikinci el/yenilenmiş ilanlar tam boy sıfır ürünlerin önünde listelenmez.',
            '<b>Birim fiyat normalizasyonu (₺/kg, $/kg, €/kg, ¥/kg):</b> Farklı makara gramajları (250 g, 500 g, 1 kg, 2.5 kg, 1 L reçine) otomatik normalize edilir.',
            '<b>Akıllı hibrit & bütçe araması:</b> Genel malzeme ("PETG"), marka+malzeme ("Porima PLA", "Polymaker PETG") ve satır içi bütçe ("PETG under $20") sorguları 44.500+ ürünlük yerel katalogda anında kıyaslanır; yazıcı aramalarında yedek parçalar ve uyumsuz voltajlar ayrıştırılır.',
          ],
        },
        {
          baslik: 'Tarayıcı İçi STL / 3MF & Slicer Araçları',
          maddeler: [
            '<b>Sıfır yükleme garantisi:</b> STL/3MF maliyet hesaplayıcı ve G-Code okuyucu tamamen kullanıcının kendi tarayıcısında çalışır; 3D modelleriniz sunucuya yüklenmez.',
            '<b>Slicer entegrasyonu:</b> Cura, OrcaSlicer, Bambu Studio ve PrusaSlicer için açık kaynaklı/ücretsiz eklenti ile dilimleme sonrası parça başına malzeme maliyetini anında görebilirsiniz.',
          ],
        },
        {
          baslik: 'Editoryal Bağımsızlık & İşletici Bilgisi',
          paragraflar: [
            'Platform <b>Erdal Keskin</b> tarafından geliştirilmekte ve işletilmektedir. Sitedeki sıralama ve "en ucuz" seçimi hiçbir mağaza veya satış ortaklığı anlaşması tarafından değiştirilmez.',
            `Mağaza ekleme, veri doğrulama veya iş birliği talepleri için resmi adresimiz: <a href="mailto:${KURUMSAL_EPOSTA}">${KURUMSAL_EPOSTA}</a>.`,
          ],
        },
      ],
    },
    en: {
      title: 'About & Methodology — Baski Hesap (baskihesap.tech)',
      desc: 'Learn how Baski Hesap compares 3D printer, filament, and resin checkout totals transparently with normalized $/kg pricing and local browser STL tools.',
      schemaType: 'AboutPage',
      crumb: 'About Us',
      rozet: 'Independent 3D Printing Comparison & Cost Platform',
      h1: 'About Baski Hesap',
      giris: 'Baski Hesap (<b>baskihesap.tech</b>) is an independent 3D printing price comparison platform and maker toolkit built to surface <b>true checkout prices</b> across verified official manufacturers and specialty stores in the US, France/EU, UK, Italy, Russia, China, Japan, and Turkey (8 regional markets, 220+ stores).',
      bolumler: [
        {
          baslik: 'How Our Price Engine Works',
          maddeler: [
            '<b>Checkout-inclusive totals (flat &amp; tiered shipping):</b> Beyond headline prices, we account for known store flat or bracketed shipping fees, free-shipping thresholds, and publicly available discounts.',
            '<b>In-stock, condition &amp; sample accuracy:</b> Out-of-stock listings are excluded from winner selection, and brand-new 1 kg spools rank cleanly ahead of pre-owned/refurbished hardware or &lt;400 g sample coils.',
            '<b>Unit-price normalization ($/kg, €/kg, ¥/kg):</b> Spools of different weights (250 g, 500 g, 1 kg, multi-packs) and resins are normalized cleanly for fair comparisons.',
            '<b>Hybrid search, US ↔ EU &amp; inline budgets:</b> Supports generic materials (<code>PETG</code>), brand+material queries (<code>Polymaker PETG</code>), natural-language budgets (<code>PETG under $20</code>, <code>PLA sous 20€</code>, <code>PLA 2500円以下</code>), and one-click US/EU region switching with market-aware voltage &amp; spare-part separation.',
          ],
        },
        {
          baslik: 'Zero-Upload STL/3MF Cost & Slicer Tools',
          maddeler: [
            '<b>100% client-side geometry parsing:</b> Our STL/3MF weight calculator and G-Code parser run entirely inside your browser—your 3D files are never uploaded to any server.',
            '<b>Desktop slicer workflow:</b> Free post-processing integration for Cura, OrcaSlicer, Bambu Studio, and PrusaSlicer.',
          ],
        },
        {
          baslik: 'Editorial Independence & Operator',
          paragraflar: [
            'Baski Hesap is developed and operated by <b>Erdal Keskin</b>. Merchant partnerships or affiliate links never influence product rankings, price sorting, or lowest-price selection.',
            `For merchant onboarding, editorial inquiries, or feedback, contact us at <a href="mailto:${KURUMSAL_EPOSTA}">${KURUMSAL_EPOSTA}</a>.`,
          ],
        },
      ],
    },
    fr: {
      title: 'À propos & Méthodologie — Baski Hesap (baskihesap.tech)',
      desc: 'Découvrez comment Baski Hesap compare les prix réels livraison incluse des imprimantes 3D et filaments au €/kg avec calculateur STL local.',
      schemaType: 'AboutPage',
      crumb: 'À propos',
      rozet: 'Comparateur Indépendant Impression 3D & Coûts',
      h1: 'À propos de Baski Hesap',
      giris: 'Baski Hesap (<b>baskihesap.tech</b>) est une plateforme indépendante de comparaison de prix et de calcul de coûts dédiée à l’impression 3D dans 8 marchés régionaux : France, Europe (UE), Italie, États-Unis, Russie, Chine, Japon et Turquie.',
      bolumler: [
        {
          baslik: 'Notre méthode de comparaison',
          maddeler: [
            '<b>Prix réel port inclus :</b> Nous intégrons les frais de livraison connus, les seuils de franco de port et les remises publiques accessibles à tous sur plus de 39 boutiques françaises et européennes.',
            '<b>Neuf, ruptures &amp; échantillons séparés :</b> Les articles en rupture sont exclus et les bobines neuves 1 kg priment sur le reconditionné ou les échantillons (&lt;400 g).',
            '<b>Coût normalisé au €/kg :</b> Les bobines de 250 g, 500 g, 1 kg ou lots multiples sont ramenées au prix par kilogramme.',
            '<b>Recherche hybride &amp; budget intégré :</b> Recherche par matériau (<code>PETG</code>), marque+matériau (<code>Arianeplast PLA</code>) ou budget (<code>PETG sous 20€</code>) avec gestion des accents et décimales européennes (1,75 mm).',
          ],
        },
        {
          baslik: 'Outils STL / 3MF et Slicer 100 % locaux',
          maddeler: [
            '<b>Confidentialité totale :</b> L’analyse des fichiers STL, 3MF et G-Code s’effectue intégralement dans votre navigateur sans aucun téléversement vers nos serveurs.',
          ],
        },
        {
          baslik: 'Indépendance éditoriale & Éditeur',
          paragraflar: [
            'Le site est conçu et géré par <b>Erdal Keskin</b>. Aucun partenariat d’affiliation ne modifie le classement des offres ni la transparence des prix.',
            `Contact professionnel et presse : <a href="mailto:${KURUMSAL_EPOSTA}">${KURUMSAL_EPOSTA}</a>.`,
          ],
        },
      ],
    },
    ja: {
      title: '運営情報・比較ロジック — Baski Hesap (baskihesap.tech)',
      desc: 'Baski Hesapの3Dプリンター・フィラメント実質価格比較ロジック、単位価格(¥/kg)算出、ブラウザ完結STL原価計算ツールについて。',
      schemaType: 'AboutPage',
      crumb: 'サイトについて',
      rozet: '独立系 3Dプリント価格比較＆原価計算プラットフォーム',
      h1: 'Baski Hesap について',
      giris: 'Baski Hesap（<b>baskihesap.tech</b>）は、日本・米国・欧州（FR/EU）・イタリア・ロシア・中国・トルコの8地域における公式3Dプリンターメーカーおよび専門ストアの在庫状況・送料を含めた<b>実質支払額</b>を比較できる独立系プラットフォームです。',
      bolumler: [
        {
          baslik: '価格比較と公平性の基準',
          maddeler: [
            '<b>送料込みの実質価格:</b> 本体価格だけでなく各ストアの送料条件・送料無料ライン・一般割引を加味して比較します。',
            '<b>在庫・新品・サンプル分離:</b> 在庫切れ商品・中古/訳あり・50g〜250gの小容量サンプルが1kg新品の最安順位を歪めないよう分離して評価します。',
            '<b>単位価格 (¥/kg) 正規化:</b> 内容量の異なるスプールやレジンを1kgあたりに換算して比較します。',
            '<b>日本語・予算検索対応:</b> 全角/半角・カタカナ（<code>PLAフィラメント</code>、<code>レジン</code>、<code>エレグー</code>）と予算指定（<code>2500円以下</code>、<code>5万円以下</code>）に対応します。',
          ],
        },
        {
          baslik: 'ブラウザ完結 STL / 3MF・スライサー連携',
          maddeler: [
            '<b>サーバー送信ゼロ:</b> STL / 3MF原価計算およびG-Code解析はお使いのブラウザ内のみで処理され、3Dデータが外部へアップロードされることはありません。',
          ],
        },
        {
          baslik: '運営者情報・お問い合わせ',
          paragraflar: [
            '本サービスは <b>Erdal Keskin</b> により開発・運営されています。アフィリエイト提携の有無によって価格や順位が操作されることはありません。',
            `お問い合わせ・掲載希望ストアのご連絡先: <a href="mailto:${KURUMSAL_EPOSTA}">${KURUMSAL_EPOSTA}</a>`,
          ],
        },
      ],
    },
    ru: {
      title: 'О проекте и методика сравнения — Baski Hesap (baskihesap.tech)',
      desc: 'Как Baski Hesap сравнивает реальные цены с доставкой на 3D-принтеры и филамент в рублях (₽/кг) и рассчитывает себестоимость STL локально в браузере.',
      schemaType: 'AboutPage',
      crumb: 'О проекте',
      rozet: 'Независимая платформа сравнения цен и инструментов для 3D-печати',
      h1: 'О проекте Baski Hesap',
      giris: 'Baski Hesap (<b>baskihesap.tech</b>) — независимый сервис для сравнения <b>реальных цен с учётом доставки и наличия</b> на 3D-принтеры, филамент, фотополимерную смолу и запчасти в России, США, Европе (FR/EU), Италии, Китае, Японии и Турции.',
      bolumler: [
        {
          baslik: 'Принципы честного сравнения цен',
          maddeler: [
            '<b>Реальная цена с доставкой:</b> учитываем стоимость доставки, пороги бесплатной доставки и открытые скидки.',
            '<b>Только в наличии и новое:</b> отсутствующие позиции, б/у и мини-пробники (<400 г) не искажают рейтинг новых катушек 1 кг.',
            '<b>Единица ₽/кг и ₽/л:</b> пересчитываем катушки разного веса и объёма в цену за килограмм или литр.',
            '<b>Поиск с бюджетом:</b> поддерживаем запросы на русском языке и ограничения вроде <code>PETG до 2000₽</code> или <code>3D-принтер до 45000 руб</code>.',
          ],
        },
        {
          baslik: 'Калькулятор STL / 3MF и интеграция со слайсерами',
          maddeler: [
            '<b>100% в браузере:</b> ваши файлы STL, 3MF и G-Code обрабатываются локально на устройстве и никогда не загружаются на сервер.',
          ],
        },
        {
          baslik: 'Редакционная независимость и контакты',
          paragraflar: [
            'Проект развивается <b>Erdal Keskin</b>. Партнёрские ссылки никогда не влияют на сортировку цен или выбор самого выгодного предложения.',
            `По вопросам сотрудничества и добавления магазинов: <a href="mailto:${KURUMSAL_EPOSTA}">${KURUMSAL_EPOSTA}</a>.`,
          ],
        },
      ],
    },
    it: {
      title: 'Chi siamo e metodologia — Baski Hesap (baskihesap.tech)',
      desc: 'Come Baski Hesap confronta i prezzi reali spedizione inclusa su stampanti 3D e filamenti in Euro (€/kg) e calcola i costi STL localmente nel browser.',
      schemaType: 'AboutPage',
      crumb: 'Chi siamo',
      rozet: 'Piattaforma indipendente di confronto prezzi e strumenti per la stampa 3D',
      h1: 'Chi siamo — Baski Hesap',
      giris: 'Baski Hesap (<b>baskihesap.tech</b>) è un comparatore indipendente focalizzato sui <b>prezzi reali spedizione inclusa e disponibilità effettiva</b> per stampanti 3D, filamenti, resine UV e ricambi in Italia, Europa, USA, Giappone, Russia e Turchia.',
      bolumler: [
        {
          baslik: 'Principi di confronto trasparente',
          maddeler: [
            '<b>Totale reale con spedizione:</b> includiamo spese di spedizione note, soglie di spedizione gratuita e sconti pubblici.',
            '<b>Solo disponibili e nuovi:</b> articoli esauriti, usati o piccoli campioni (<400 g) non distorcono la classifica delle bobine nuove da 1 kg.',
            '<b>Prezzo unitario €/kg e €/L:</b> normalizziamo formati diversi per un confronto equo al chilogrammo o al litro.',
            '<b>Ricerca con budget:</b> supportiamo ricerche naturali in italiano come <code>PETG sotto 20€</code> o <code>Stampante 3D sotto 400€</code>.',
          ],
        },
        {
          baslik: 'Calcolatore STL / 3MF e integrazione Slicer',
          maddeler: [
            '<b>100% locale nel browser:</b> i file STL, 3MF e G-Code vengono analizzati sul tuo dispositivo e non vengono mai caricati sul server.',
          ],
        },
        {
          baslik: 'Indipendenza editoriale e contatti',
          paragraflar: [
            'Il progetto è sviluppato da <b>Erdal Keskin</b>. Eventuali link di affiliazione non alterano mai il prezzo né l’ordine del più conveniente.',
            `Per collaborazioni o aggiunta di negozi italiani: <a href="mailto:${KURUMSAL_EPOSTA}">${KURUMSAL_EPOSTA}</a>.`,
          ],
        },
      ],
    },
    cn: {
      title: '关于我们与比价方法 — Baski Hesap (baskihesap.tech)',
      desc: '了解 Baski Hesap 如何以人民币（¥/kg）对比 3D 打印机与耗材含运费真实到手价，并在本地浏览器无上传估算 STL/3MF 成本。',
      schemaType: 'AboutPage',
      crumb: '关于我们',
      rozet: '独立 3D 打印比价与创客工具平台',
      h1: '关于我们 — Baski Hesap',
      giris: 'Baski Hesap（<b>baskihesap.tech</b>）是一个独立的 3D 打印比价与工具平台，专注于对比中国、欧洲、美国、日本、俄罗斯、意大利与土耳其地区 3D 打印机、PLA/PETG 耗材、光敏树脂与配件的<b>真实现货与含运费到手价</b>。',
      bolumler: [
        {
          baslik: '透明客观的比价原则',
          maddeler: [
            '<b>真实含运费到手价：</b>综合展示公开满减、店铺运费与包邮门槛，拒绝仅看虚高标价。',
            '<b>仅排现货全新商品：</b>缺货商品、二手设备或 400g 以下小样不参与 1kg 常规卷材最低价排名。',
            '<b>统一折算每公斤单价（¥/kg）：</b>不同克重规格自动换算为每公斤/每升单价，一眼辨别性价比。',
            '<b>自然语言预算搜索：</b>支持中文预算筛选，例如 <code>PETG 80元以内</code> 或 <code>3D打印机 2000元以下</code>。',
          ],
        },
        {
          baslik: 'STL / 3MF 本地成本计算与切片插件',
          maddeler: [
            '<b>100% 本地浏览器解析：</b>您的 STL、3MF 与 G-Code 模型文件完全在本地设备计算体积与重量，绝不上传至服务器。',
          ],
        },
        {
          baslik: '编辑独立性与联系方式',
          paragraflar: [
            '本平台由 <b>Erdal Keskin</b> 开发维护。任何官方联盟返佣链接均不改变商品价格或最低价客观排序。',
            `商务合作或推荐接入中国区 3D 打印店铺，请发邮件至 <a href="mailto:${KURUMSAL_EPOSTA}">${KURUMSAL_EPOSTA}</a>。`,
          ],
        },
      ],
    },
  },
  gizlilik: {
    tr: {
      title: 'Gizlilik Politikası & Satış Ortaklığı Açıklaması — Baskı Hesap',
      desc: 'Baskı Hesap gizlilik politikası, çerez kullanımı, tarayıcı içi STL dosya gizliliği ve şeffaf satış ortaklığı (affiliate) bildirimi.',
      schemaType: 'WebPage',
      crumb: 'Gizlilik & Şeffaflık',
      rozet: 'KVKK / GDPR & Satış Ortaklığı Şeffaflığı',
      h1: 'Gizlilik Politikası &amp; Satış Ortaklığı Açıklaması',
      giris: 'Kullanıcı gizliliği ve ticari şeffaflık Baskı Hesap’ın (<b>baskihesap.tech</b>) temel çalışma ilkesidir. Son güncelleme: 2026-12-15.',
      bolumler: [
        {
          baslik: 'Satış Ortaklığı (Affiliate) Açıklaması',
          paragraflar: [
            '<b>baskihesap.tech</b> üzerindeki mağaza bağlantılarının bir kısmı; <b>Impact.com</b> (Creality, ELEGOO, Snapmaker, Flashforge, Sovol, HeyGears, Meshy AI vb.), <b>Amazon Associates</b>, <b>eBay Partner Network</b>, <b>Awin</b>, <b>UpPromote / GoAffPro</b> (QIDI Tech, Siraya Tech, LANDU 3D, Inslogic, ERYONE vb.) veya bölgesel/doğrudan mağaza iş ortaklığı programları (Sunstella / Affitch, 3D Printers Online Store vb.) kapsamında referans parametreleri içerebilir.',
            'Bu bağlantılar üzerinden alışveriş yaptığınızda size <b>hiçbir ek maliyet yüklenmez</b>; platform bu sayede ücretsiz sunulur. Hiçbir iş ortaklığı ücreti veya komisyon oranı mağaza sıralamasını, fiyatı ya da en ucuz öneriyi etkilemez.',
          ],
        },
        {
          baslik: 'Toplanan ve Toplanmayan Veriler',
          maddeler: [
            '<b>Üyelik / kişisel hesap zorunluluğu yoktur:</b> Fiyat karşılaştırma, maliyet hesaplayıcı ve sepet optimizeri kayıt olmadan çalışır.',
            '<b>3D modeller ve G-Code gizliliği:</b> Yüklediğiniz <code>.stl</code>, <code>.3mf</code> veya <code>.gcode</code> dosyaları sunucuya aktarılmaz, yalnızca tarayıcınızın belleğinde ayrıştırılır.',
            '<b>Tarayıcı depolama & çerezler:</b> Tema tercihiniz, akıllı sepet öğeleriniz ve dil seçiminiz (<code>bh_lang</code>) cihazınızda saklanır.',
            '<b>Bildirim & alarm:</b> Fiyat alarmı veya Web Push aboneliği yalnızca sizin açık onayınızla tarayıcınızdan alınan anonim push anahtarını kaydeder ve istediğiniz an kapatılabilir.',
            '<b>Analitik & güvenlik:</b> Trafik istatistikleri ve DDoS koruması için Cloudflare ve yapılandırılmışsa Google Analytics (GA4) kullanılabilir.',
            '<b>Google AdSense & üçüncü taraf reklam çerezleri:</b> Sitemizde Google AdSense üzerinden reklam gösterildiğinde Google dahil üçüncü taraf satıcılar, kullanıcıların sitemize veya diğer web sitelerine yaptığı önceki ziyaretlere dayalı reklam sunmak için çerezler kullanabilir. Google’ın reklam çerezlerini kullanması, size ilgi alanlarınıza uygun reklamlar gösterilmesini sağlar. Kişiselleştirilmiş reklamcılığı <a href="https://www.google.com/settings/ads" target="_blank" rel="noopener nofollow">Google Reklam Ayarları</a> veya <a href="https://www.aboutads.info/choices/" target="_blank" rel="noopener nofollow">aboutads.info</a> üzerinden dilediğiniz zaman devre dışı bırakabilirsiniz.',
          ],
        },
        {
          baslik: 'Haklarınız & Veri Talepleri',
          paragraflar: [
            `Kişisel veri, çerez, KVKK/GDPR veya içerik kaldırma talepleriniz için doğrudan <a href="mailto:${KURUMSAL_EPOSTA}">${KURUMSAL_EPOSTA}</a> adresine yazabilirsiniz.`,
          ],
        },
      ],
    },
    en: {
      title: 'Privacy Policy & Affiliate Disclosure — Baski Hesap',
      desc: 'Privacy policy, cookie notice, client-side STL processing guarantee, and FTC-compliant affiliate disclosure for baskihesap.tech.',
      schemaType: 'WebPage',
      crumb: 'Privacy & Disclosure',
      rozet: 'Privacy, Cookies & Affiliate Compliance',
      h1: 'Privacy Policy &amp; Affiliate Disclosure',
      giris: 'We respect your privacy and operate with full commercial transparency across <b>baskihesap.tech</b>. Last updated: December 15, 2026.',
      bolumler: [
        {
          baslik: 'Affiliate & Partner Disclosure',
          paragraflar: [
            'Some outbound merchant links on <b>baskihesap.tech</b> contain affiliate tracking parameters through networks and direct brand programs including <b>Impact.com</b> (such as Creality, ELEGOO, Snapmaker, Flashforge, Sovol, HeyGears, and Meshy AI), <b>Amazon Associates</b>, <b>eBay Partner Network</b> (including eBay US &amp; eBay Italia), <b>Awin</b>, and official brand/regional referral programs (such as QIDI Tech, Siraya Tech, LANDU 3D, Inslogic, ERYONE, IIID Max, Sunstella / Affitch, and 3D Printers Online Store).',
            'When you click an outbound store link and complete a purchase, Baski Hesap may earn a small commission at <b>zero additional cost to you</b>. Affiliate partnerships never alter listed prices, ranking logic, or lowest-price selection.',
          ],
        },
        {
          baslik: 'Data & File Privacy',
          maddeler: [
            '<b>No mandatory accounts:</b> All price comparison, cost estimation, and basket optimization tools work without user registration.',
            '<b>Zero server upload for 3D files:</b> Any <code>.stl</code>, <code>.3mf</code>, or <code>.gcode</code> files dropped into our calculators are processed locally in browser memory and are never uploaded to our servers.',
            '<b>Local storage & essential cookies:</b> We store theme preference, recent searches, basket links locally on your device, plus a language cookie (<code>bh_lang</code>) to keep your chosen regional edition.',
            '<b>Optional Web Push alerts:</b> Device price alerts store only your browser push subscription endpoint after explicit permission and can be revoked anytime.',
            '<b>Security & analytics:</b> Standard server logs, security edge protection, and optional privacy-respecting usage telemetry (Google Analytics if enabled) help keep service reliable and prevent abuse.',
            '<b>Google AdSense & third-party advertising cookies:</b> Third-party vendors, including Google, use cookies to serve ads based on your prior visits to this website or other websites. Users may opt out of personalized advertising by visiting <a href="https://www.google.com/settings/ads" target="_blank" rel="noopener nofollow">Google Ads Settings</a> or <a href="https://www.aboutads.info/choices/" target="_blank" rel="noopener nofollow">aboutads.info</a>.',
          ],
        },
        {
          baslik: 'GDPR / CCPA / Data Requests',
          paragraflar: [
            `If you have any privacy questions, data deletion requests, or compliance inquiries, please contact <a href="mailto:${KURUMSAL_EPOSTA}">${KURUMSAL_EPOSTA}</a>.`,
          ],
        },
      ],
    },
    fr: {
      title: 'Politique de confidentialité & Affiliation — Baski Hesap',
      desc: 'Politique de confidentialité RGPD, gestion des cookies, traitement local STL sans envoi et transparence des liens affiliés sur baskihesap.tech.',
      schemaType: 'WebPage',
      crumb: 'Confidentialité & Affiliation',
      rozet: 'Conformité RGPD & Transparence Affiliation',
      h1: 'Politique de confidentialité &amp; Affiliation',
      giris: 'Baski Hesap (<b>baskihesap.tech</b>) applique les principes de minimisation des données et de transparence commerciale. Dernière mise à jour : 15 décembre 2026.',
      bolumler: [
        {
          baslik: 'Transparence sur les liens d’affiliation',
          paragraflar: [
            'Certains liens marchands sortants sur <b>baskihesap.tech</b> contiennent des paramètres de suivi affilié (<b>Impact.com</b> dont Creality, ELEGOO, Snapmaker, Flashforge, Sovol, HeyGears et Meshy AI, ainsi que <b>Amazon Partenaires</b>, <b>eBay Partner Network</b>, <b>Awin</b> ou programmes directs comme QIDI Tech, LANDU 3D, Inslogic et ERYONE).',
            'Ces commissions n’entraînent <b>aucun surcoût pour l’acheteur</b> et ne modifient jamais le prix affiché ni l’ordre de classement des boutiques.',
          ],
        },
        {
          baslik: 'Données personnelles & fichiers 3D',
          maddeler: [
            '<b>Sans création de compte :</b> Tous les comparateurs et calculateurs fonctionnent librement sans inscription.',
            '<b>Fichiers STL/3MF/G-Code 100 % locaux :</b> Vos modèles ne quittent jamais votre navigateur.',
            '<b>Cookies & stockage local :</b> Seuls la préférence linguistique (<code>bh_lang</code>), le thème et votre panier local sont mémorisés sur votre appareil (avec mesure d’audience anonymisée si activée).',
            '<b>Google AdSense & cookies publicitaires tiers :</b> Des fournisseurs tiers, dont Google, utilisent des cookies pour diffuser des annonces en fonction des visites précédentes sur ce site ou d’autres sites. Vous pouvez désactiver la publicité personnalisée via <a href="https://www.google.com/settings/ads" target="_blank" rel="noopener nofollow">les paramètres des annonces Google</a>.',
          ],
        },
        {
          baslik: 'Vos droits (RGPD)',
          paragraflar: [
            `Pour toute demande d’information ou de suppression de données : <a href="mailto:${KURUMSAL_EPOSTA}">${KURUMSAL_EPOSTA}</a>.`,
          ],
        },
      ],
    },
    ja: {
      title: 'プライバシーポリシー・アフィリエイト表記 — Baski Hesap',
      desc: 'baskihesap.techのプライバシーポリシー、Cookie利用、ブラウザ内STL処理保証、およびアフィリエイト提携の透明性ポリシー。',
      schemaType: 'WebPage',
      crumb: 'プライバシー・開示表記',
      rozet: 'プライバシー保護・アフィリエイト透明性ポリシー',
      h1: 'プライバシーポリシー・アフィリエイト表記',
      giris: 'Baski Hesap（<b>baskihesap.tech</b>）における個人データの取り扱いおよび広告・アフィリエイト提携に関する方針です。（最終更新: 2026年12月15日）',
      bolumler: [
        {
          baslik: 'アフィリエイトプログラムに関する表記',
          paragraflar: [
            '<b>baskihesap.tech</b> 内の一部ストアリンクには、<b>Impact.com</b>（Creality、ELEGOO、Snapmaker、Flashforge、Sovol、HeyGears、Meshy AI等）、<b>Amazonアソシエイト</b>、<b>eBay Partner Network</b>、<b>Awin</b>、または各メーカー公式・地域別紹介プログラム（QIDI Tech、Inslogic、サンステラ / Affitch等）のトラッキングパラメータが含まれる場合があります。',
            '紹介リンク経由で購入されても<b>購入者の支払額が増えることはなく</b>、提携の有無によって価格順や最安値判定が変更されることも一切ありません。',
          ],
        },
        {
          baslik: 'データおよび3Dファイルの取り扱い',
          maddeler: [
            '<b>登録不要:</b> アカウント登録や個人情報の入力なしですべての比較・原価ツールを利用できます。',
            '<b>3Dデータの非送信:</b> STL / 3MF / G-Code ファイルはブラウザ内のみで解析され、サーバーへ送信・保存されません。',
            '<b>Cookie・ローカル保存:</b> 言語設定（<code>bh_lang</code>）・表示テーマ・カート機能のみ端末内に保存されます。',
            '<b>Google AdSense・第三者配信の広告Cookie:</b> Google などの第三者配信事業者は、ユーザーの過去のアクセス情報に基づいて広告を配信するため Cookie を使用することがあります。パーソナライズ広告は <a href="https://www.google.com/settings/ads" target="_blank" rel="noopener nofollow">Google 広告設定</a> から無効化できます。',
          ],
        },
        {
          baslik: 'お問い合わせ窓口',
          paragraflar: [
            `プライバシーやデータ削除に関するお問い合わせ: <a href="mailto:${KURUMSAL_EPOSTA}">${KURUMSAL_EPOSTA}</a>`,
          ],
        },
      ],
    },
    ru: {
      title: 'Политика конфиденциальности и партнёрские ссылки — Baski Hesap',
      desc: 'Политика конфиденциальности baskihesap.tech, локальная обработка STL/3MF, использование cookies и прозрачность партнёрских ссылок.',
      schemaType: 'WebPage',
      crumb: 'Конфиденциальность',
      rozet: 'Защита данных и прозрачность партнёрских ссылок',
      h1: 'Конфиденциальность и партнёрские программы',
      giris: 'Принципы обработки данных и использования партнёрских ссылок на <b>baskihesap.tech</b>. (Обновлено: 15 декабря 2026)',
      bolumler: [
        {
          baslik: 'Прозрачность партнёрских ссылок',
          paragraflar: [
            'Некоторые внешние ссылки на магазины могут содержать партнёрские параметры официальных программ производителей и торговых площадок (<b>Impact.com</b> — Creality RU, ELEGOO, Snapmaker, Flashforge, Meshy AI; а также QIDI Tech, LANDU 3D, Inslogic и др.).',
            'Это <b>не увеличивает цену для покупателя</b> и <b>не влияет на рейтинг</b> самых дешёвых предложений.',
          ],
        },
        {
          baslik: 'Обработка данных и 3D-файлов',
          maddeler: [
            '<b>Без регистрации:</b> все инструменты сравнения и расчёта работают без создания аккаунта.',
            '<b>Локальный анализ STL / 3MF / G-Code:</b> модели обрабатываются исключительно в вашем браузере и не передаются на сервер.',
            '<b>Cookies и хранилище:</b> сохраняются только выбранный язык (<code>bh_lang</code>), тема оформления и локальная корзина.',
            '<b>Google AdSense и рекламные файлы cookie:</b> Сторонние поставщики, включая Google, могут использовать файлы cookie для показа объявлений на основе прошлых посещений этого или других сайтов. Персонализацию рекламы можно отключить в <a href="https://www.google.com/settings/ads" target="_blank" rel="noopener nofollow">настройках рекламы Google</a>.',
          ],
        },
        {
          baslik: 'Связь по вопросам данных',
          paragraflar: [
            `По любым вопросам конфиденциальности пишите на <a href="mailto:${KURUMSAL_EPOSTA}">${KURUMSAL_EPOSTA}</a>.`,
          ],
        },
      ],
    },
    it: {
      title: 'Privacy Policy e Trasparenza Affiliazione — Baski Hesap',
      desc: 'Informativa sulla privacy GDPR di baskihesap.tech, elaborazione locale STL/3MF, cookie e trasparenza sui link di affiliazione.',
      schemaType: 'WebPage',
      crumb: 'Privacy & Affiliazione',
      rozet: 'Conformità GDPR e Trasparenza Commerciale',
      h1: 'Privacy Policy e Trasparenza Affiliazione',
      giris: 'Principi di protezione dei dati e trasparenza commerciale su <b>baskihesap.tech</b>. (Aggiornato: 15 dicembre 2026)',
      bolumler: [
        {
          baslik: 'Trasparenza sui link di affiliazione',
          paragraflar: [
            'Alcuni link verso negozi esterni possono contenere parametri di affiliazione di programmi ufficiali dei produttori o marketplace (<b>Amazon</b>, <b>eBay Partner Network / eBay.it</b>, <b>Impact.com</b> — Creality, ELEGOO, Snapmaker, Flashforge, Meshy AI — oltre a QIDI Tech, LANDU 3D, Inslogic, ecc.).',
            'Ciò <b>non comporta alcun costo aggiuntivo per l’utente</b> e <b>non modifica mai il prezzo né l’ordinamento</b> del più conveniente.',
          ],
        },
        {
          baslik: 'Dati personali e file 3D',
          maddeler: [
            '<b>Nessuna registrazione:</b> tutti i comparatori e calcolatori funzionano senza account.',
            '<b>Analisi locale STL / 3MF / G-Code:</b> i tuoi modelli restano nel browser e non vengono mai trasmessi al server.',
            '<b>Cookie e memoria locale:</b> salviamo solo la lingua scelta (<code>bh_lang</code>), il tema e il carrello locale sul dispositivo.',
            '<b>Google AdSense e cookie pubblicitari di terze parti:</b> Fornitori terzi, tra cui Google, utilizzano cookie per pubblicare annunci in base alle visite precedenti su questo o altri siti web. Puoi disattivare la pubblicità personalizzata nelle <a href="https://www.google.com/settings/ads" target="_blank" rel="noopener nofollow">Impostazioni annunci Google</a>.',
          ],
        },
        {
          baslik: 'Diritti GDPR e contatti',
          paragraflar: [
            `Per richieste relative ai dati personali scrivi a <a href="mailto:${KURUMSAL_EPOSTA}">${KURUMSAL_EPOSTA}</a>.`,
          ],
        },
      ],
    },
    cn: {
      title: '隐私政策与联盟透明声明 — Baski Hesap',
      desc: 'baskihesap.tech 隐私保护说明：免注册使用、STL/3MF 本地浏览器解析、Cookie 用途与联盟链接透明声明。',
      schemaType: 'WebPage',
      crumb: '隐私与声明',
      rozet: '隐私保护与商业透明原则',
      h1: '隐私政策与联盟透明声明',
      giris: '以下为 <b>baskihesap.tech</b> 的数据隐私保护与商业透明准则。（更新日期：2026年12月15日）',
      bolumler: [
        {
          baslik: '联盟返佣链接透明说明',
          paragraflar: [
            '前往外部官方商城或电商平台的部分链接可能包含官方推广参数（如 Impact.com 联盟下的 Creality、ELEGOO、Snapmaker、Flashforge、Meshy AI，以及 Amazon、eBay Partner Network、QIDI Tech、LANDU 3D、Inslogic 等官方项目）。',
            '这<b>不会向您收取任何额外费用</b>，也<b>绝不会影响真实价格或最低价客观排序</b>。',
          ],
        },
        {
          baslik: '个人数据与 3D 模型文件安全',
          maddeler: [
            '<b>无需注册账号：</b>全部比价、选色、成本计算与购物车功能均免登录免费使用。',
            '<b>STL / 3MF / G-Code 本地解析：</b>模型文件仅在本地浏览器内存中读取，绝不上传至任何服务器。',
            '<b>Cookie 与本地存储：</b>仅用于保存您选择的语言（<code>bh_lang</code>）、深浅色主题与本地购物车清单。',
            '<b>Google AdSense 与第三方广告 Cookie：</b>包括 Google 在内的第三方广告服务商可能会使用 Cookie，根据您过往对本网站或其他网站的访问记录为您展示相关广告。您可随时在 <a href="https://www.google.com/settings/ads" target="_blank" rel="noopener nofollow">Google 广告设置</a> 中管理或停用个性化广告。',
          ],
        },
        {
          baslik: '联系我们',
          paragraflar: [
            `如有隐私或数据相关疑问，请联系 <a href="mailto:${KURUMSAL_EPOSTA}">${KURUMSAL_EPOSTA}</a>。`,
          ],
        },
      ],
    },
  },
  iletisim: {
    tr: {
      title: 'İletişim & Mağaza İş Birliği — Baskı Hesap',
      desc: 'Baskı Hesap resmi iletişim sayfası: mağaza ekleme, affiliate iş birlikleri, hatalı fiyat/stok bildirimi için info@baskihesap.tech.',
      schemaType: 'ContactPage',
      crumb: 'İletişim',
      rozet: 'Resmi İletişim & İş Ortaklığı',
      h1: 'İletişim',
      giris: 'Mağaza ekleme, satış ortaklığı (affiliate) programları, hatalı fiyat/stok bildirimi ve genel sorularınız için doğrudan bizimle iletişime geçebilirsiniz.',
      bolumler: [
        {
          baslik: 'Doğrudan E-posta',
          paragraflar: [
            `Resmi kurumsal e-posta adresimiz: <b><a href="mailto:${KURUMSAL_EPOSTA}">${KURUMSAL_EPOSTA}</a></b>`,
            'Platform Sahibi & Geliştirici: <b>Erdal Keskin</b> · Alan adı: <b>https://baskihesap.tech</b>',
          ],
        },
        {
          baslik: 'Hangi Konularda Yazabilirsiniz?',
          maddeler: [
            '<b>Satış ortaklığı & mağaza entegrasyonu:</b> Awin, Impact, Admitad, GelirOrtakları, Shopify Collabs veya kendi mağazanızın XML/API beslemesini bağlamak için.',
            '<b>Hatalı eşleşme veya fiyat/kargo bildirimi:</b> Yanlış ürün eşleşmesi, değişen kargo ücreti ya da stok düzeltmesi talepleri için.',
            '<b>Basın, gömülü widget (`/widget`) ve topluluk geri bildirimi.</b>',
          ],
        },
      ],
    },
    en: {
      title: 'Contact & Partnerships — Baski Hesap',
      desc: 'Official contact page for Baski Hesap (baskihesap.tech). Reach Erdal Keskin at info@baskihesap.tech for merchant partnerships, affiliate networks, or support.',
      schemaType: 'ContactPage',
      crumb: 'Contact',
      rozet: 'Official Contact & Merchant Onboarding',
      h1: 'Contact Us',
      giris: 'Have a question about merchant listings, affiliate partnerships (Awin, Impact, direct programs), price accuracy, or feature requests? Reach us directly below.',
      bolumler: [
        {
          baslik: 'Direct Email & Ownership',
          paragraflar: [
            `Official email: <b><a href="mailto:${KURUMSAL_EPOSTA}">${KURUMSAL_EPOSTA}</a></b>`,
            'Founder & Operator: <b>Erdal Keskin</b> · Website: <b>https://baskihesap.tech</b>',
          ],
        },
        {
          baslik: 'How Can We Help?',
          maddeler: [
            '<b>Merchant & Affiliate Partnerships:</b> Onboarding 3D printer, filament, or resin stores via feed, API, Impact, Awin, or direct referral.',
            '<b>Listing & Shipping Corrections:</b> Reporting mismatched models, outdated shipping thresholds, or store availability issues.',
            '<b>Compliance, Privacy & Embeds:</b> Inquiries regarding GDPR/privacy compliance or embedding our live price widget.',
          ],
        },
      ],
    },
    fr: {
      title: 'Contact & Partenariats — Baski Hesap',
      desc: 'Contact officiel Baski Hesap (baskihesap.tech) — partenariats marchands, affiliation et support via info@baskihesap.tech.',
      schemaType: 'ContactPage',
      crumb: 'Contact',
      rozet: 'Contact Officiel & Partenariats',
      h1: 'Contact',
      giris: 'Pour proposer une boutique française/européenne, discuter d’un programme d’affiliation (Impact, Awin, direct) ou signaler une erreur de prix, écrivez-nous directement.',
      bolumler: [
        {
          baslik: 'Adresse e-mail officielle',
          paragraflar: [
            `Contact direct : <b><a href="mailto:${KURUMSAL_EPOSTA}">${KURUMSAL_EPOSTA}</a></b>`,
            'Éditeur : <b>Erdal Keskin</b> · Site : <b>https://baskihesap.tech</b>',
          ],
        },
        {
          baslik: 'Sujets traités',
          maddeler: [
            '<b>Boutiques & Affiliation :</b> Intégration de catalogues 3D ou partenariats marchands.',
            '<b>Qualité des données :</b> Signalement d’un tarif, d’un seuil de livraison ou d’un modèle mal associé.',
          ],
        },
      ],
    },
    ja: {
      title: 'お問い合わせ — Baski Hesap',
      desc: 'Baski Hesap (baskihesap.tech) へのお問い合わせ、ストア掲載・アフィリエイト提携のご相談は info@baskihesap.tech まで。',
      schemaType: 'ContactPage',
      crumb: 'お問い合わせ',
      rozet: '公式お問い合わせ・パートナー窓口',
      h1: 'お問い合わせ',
      giris: '対応ストアの追加要望、アフィリエイト提携（Impact / Awin / Amazon等）、価格・送料情報の修正依頼は下記までご連絡ください。',
      bolumler: [
        {
          baslik: '公式メールアドレス',
          paragraflar: [
            `連絡先メール: <b><a href="mailto:${KURUMSAL_EPOSTA}">${KURUMSAL_EPOSTA}</a></b>`,
            '運営責任者: <b>Erdal Keskin</b> · サイト: <b>https://baskihesap.tech</b>',
          ],
        },
        {
          baslik: '主な受付内容',
          maddeler: [
            '<b>ストア掲載・提携のご相談:</b> 3Dプリンター・フィラメント販売店の追加や提携プログラム連携。',
            '<b>掲載情報の修正:</b> 型番の誤一致・送料条件の変更・在庫情報の修正依頼。',
          ],
        },
      ],
    },
    ru: {
      title: 'Контакты и подключение магазинов — Baski Hesap',
      desc: 'Официальные контакты Baski Hesap (baskihesap.tech): подключение российских магазинов 3D-печати, партнёрства и исправление цен — info@baskihesap.tech.',
      schemaType: 'ContactPage',
      crumb: 'Контакты',
      rozet: 'Официальная связь и партнёрство',
      h1: 'Контакты',
      giris: 'Напишите нам по вопросам добавления российских магазинов 3D-печати, партнёрских программ, исправления цен или условий доставки.',
      bolumler: [
        {
          baslik: 'Официальная почта',
          paragraflar: [
            `Электронная почта: <b><a href="mailto:${KURUMSAL_EPOSTA}">${KURUMSAL_EPOSTA}</a></b>`,
            'Основатель: <b>Erdal Keskin</b> · Сайт: <b>https://baskihesap.tech</b>',
          ],
        },
        {
          baslik: 'По каким вопросам можно обратиться',
          maddeler: [
            '<b>Магазины и партнёрства:</b> подключение каталогов 3D-принтеров, филамента и смол в России.',
            '<b>Качество данных:</b> сообщения об ошибках в цене, доставке или сопоставлении моделей.',
          ],
        },
      ],
    },
    it: {
      title: 'Contatti e Partnership Negozi — Baski Hesap',
      desc: 'Contatti ufficiali Baski Hesap (baskihesap.tech): aggiunta negozi italiani di stampa 3D, partnership e segnalazioni — info@baskihesap.tech.',
      schemaType: 'ContactPage',
      crumb: 'Contatti',
      rozet: 'Contatto Ufficiale e Partnership',
      h1: 'Contatti',
      giris: 'Scrivici per proporre negozi italiani di stampa 3D, collaborazioni di affiliazione o segnalare correzioni di prezzo e spedizione.',
      bolumler: [
        {
          baslik: 'Email ufficiale',
          paragraflar: [
            `Email diretta: <b><a href="mailto:${KURUMSAL_EPOSTA}">${KURUMSAL_EPOSTA}</a></b>`,
            'Fondatore: <b>Erdal Keskin</b> · Sito: <b>https://baskihesap.tech</b>',
          ],
        },
        {
          baslik: 'Come possiamo aiutarti',
          maddeler: [
            '<b>Negozi e Partnership:</b> integrazione di cataloghi italiani di stampanti 3D, filamenti e resine.',
            '<b>Qualità dei dati:</b> segnalazione di errori di prezzo, soglie di spedizione o abbinamento modelli.',
          ],
        },
      ],
    },
    cn: {
      title: '联系我们与店铺合作 — Baski Hesap',
      desc: 'Baski Hesap (baskihesap.tech) 官方联系方式：中国区 3D 打印店铺接入、联盟合作与价格纠错 — info@baskihesap.tech。',
      schemaType: 'ContactPage',
      crumb: '联系我们',
      rozet: '官方联系与店铺合作',
      h1: '联系我们',
      giris: '欢迎联系我们申请接入中国区 3D 打印店铺、洽谈品牌联盟合作或反馈价格与运费数据纠错。',
      bolumler: [
        {
          baslik: '官方邮箱',
          paragraflar: [
            `联系邮箱：<b><a href="mailto:${KURUMSAL_EPOSTA}">${KURUMSAL_EPOSTA}</a></b>`,
            '平台开发者：<b>Erdal Keskin</b> · 官网：<b>https://baskihesap.tech</b>',
          ],
        },
        {
          baslik: '合作与支持范围',
          maddeler: [
            '<b>店铺与品牌接入：</b>接入中国区 3D 打印机、PLA/PETG 耗材与光敏树脂官方及零售目录。',
            '<b>数据纠错：</b>反馈商品价格偏差、包邮门槛或型号匹配建议。',
          ],
        },
      ],
    },
  },
});

export function guvenSayfasiHtml(tur, dil = 'tr', tabanUrl = '') {
  const kod = normalizeDil(dil);
  const icerik = KOPYA[tur]?.[kod] || KOPYA[tur]?.en;
  if (!icerik) return null;
  const harita = GUVEN_YOLLARI[tur];
  const sz = sozlukGetir(kod);
  const nav = navYollariGetir(kod);
  const canonicalUrl = `${tabanUrl}${harita[kod]}`;

  const bolumHtml = icerik.bolumler.map(b => `
    <section class="seo-kart">
      <h2 style="margin-top:0">${b.baslik}</h2>
      ${Array.isArray(b.paragraflar) ? b.paragraflar.map(p => `<p class="seo-alt">${p}</p>`).join('') : ''}
      ${Array.isArray(b.maddeler) ? `<ul style="margin:0;padding-left:20px;line-height:1.7;color:var(--metin);font-size:14.5px">${b.maddeler.map(m => `<li style="margin-bottom:8px">${m}</li>`).join('')}</ul>` : ''}
    </section>`).join('');

  const altLinkler = `
    <section class="seo-kart">
      <div class="seo-ic-linkler">
        <a class="seo-ic-link" href="${htmlKacis(GUVEN_YOLLARI.hakkimizda[kod])}">${htmlKacis(KOPYA.hakkimizda[kod].crumb)}</a>
        <a class="seo-ic-link" href="${htmlKacis(GUVEN_YOLLARI.gizlilik[kod])}">${htmlKacis(KOPYA.gizlilik[kod].crumb)}</a>
        <a class="seo-ic-link" href="${htmlKacis(GUVEN_YOLLARI.iletisim[kod])}">${htmlKacis(KOPYA.iletisim[kod].crumb)}</a>
        <a class="seo-ic-link" href="mailto:${KURUMSAL_EPOSTA}">${KURUMSAL_EPOSTA}</a>
      </div>
    </section>`;

  const govdeHtml = `
    <nav class="seo-yol" aria-label="Breadcrumb">
      <a href="${htmlKacis(nav.ana)}">${htmlKacis(sz.nav.anaSayfa)}</a> › <span>${htmlKacis(icerik.crumb)}</span>
    </nav>
    <section class="seo-kart">
      <span class="hero-rozet" style="color:var(--ana);background:var(--ana-acik);border-color:var(--cizgi);margin-bottom:10px">${htmlKacis(icerik.rozet)}</span>
      <h1 class="seo-baslik" style="margin-top:4px">${icerik.h1}</h1>
      <p class="seo-alt" style="margin-bottom:0">${icerik.giris}</p>
    </section>
    ${bolumHtml}
    ${altLinkler}
  `;

  const jsonLdList = [
    {
      '@context': 'https://schema.org',
      '@type': icerik.schemaType,
      name: icerik.title,
      description: icerik.desc,
      url: canonicalUrl,
      inLanguage: kod === 'cn' ? 'zh-CN' : kod,
      publisher: {
        '@type': 'Organization',
        name: 'Baski Hesap',
        url: tabanUrl || 'https://baskihesap.tech',
        email: KURUMSAL_EPOSTA,
        founder: { '@type': 'Person', name: 'Erdal Keskin' },
        publishingPrinciples: `${tabanUrl || 'https://baskihesap.tech'}/hakkimizda`,
        areaServed: ['TR', 'US', 'FR', 'EU', 'JP', 'RU', 'IT', 'CN'],
        knowsAbout: ['3D Printing', 'FDM', 'Resin Printing', 'Filament Pricing', '3D Print Cost Calculation', 'Filament Color Matching'],
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: sz.nav.anaSayfa, item: `${tabanUrl}${nav.ana}` },
        { '@type': 'ListItem', position: 2, name: icerik.crumb, item: canonicalUrl },
      ],
    },
  ];

  return sayfaIskeleti({
    title: icerik.title,
    description: icerik.desc,
    canonicalUrl,
    ogImage: `${tabanUrl}/og-gorsel.png`,
    ogType: 'website',
    jsonLdList,
    govdeHtml,
    aktifNav: 'karsilastir',
    dil: kod,
    dilYolHaritasi: harita,
  });
}

const ROTA_HARITASI = (() => {
  const map = new Map();
  for (const [tur, harita] of Object.entries(GUVEN_YOLLARI)) {
    for (const [dil, yol] of Object.entries(harita)) {
      map.set(yol, { tur, dil, olustur: (tabanUrl) => guvenSayfasiHtml(tur, dil, tabanUrl) });
    }
  }
  return map;
})();

export function guvenSayfasiBul(yol) {
  const temiz = String(yol || '').replace(/\/+$/, '').toLowerCase() || '/';
  return ROTA_HARITASI.get(temiz) || null;
}

export function guvenSayfaSitemapKayitlari(dil = null) {
  const bugun = new Date().toISOString().slice(0, 10);
  const hedefler = dil ? [normalizeDil(dil)] : ['tr', 'en', 'fr', 'ja', 'ru', 'it', 'cn'];
  const liste = [];
  for (const [tur, harita] of Object.entries(GUVEN_YOLLARI)) {
    const alternates = { ...harita, 'x-default': harita.en };
    for (const d of hedefler) {
      if (!harita[d]) continue;
      liste.push({
        dil: d,
        yol: harita[d],
        oncelik: tur === 'hakkimizda' ? '0.6' : '0.5',
        siklik: 'monthly',
        lastmod: bugun,
        alternates,
      });
    }
  }
  return liste;
}
