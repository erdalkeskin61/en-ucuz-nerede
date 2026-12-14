/**
 * ⚔️ Global Yüksek Niyetli Marka Düelloları (EN / FR / JA) — 2026-11-28
 *
 * Aktif Impact / resmî mağaza ortaklıklarına (HeyGears, ELEGOO, Snapmaker,
 * Creality, Sovol, Flashforge) yönelik derin teknik karşılaştırma ve baskı
 * maliyeti rehberleri:
 *   1) HeyGears Reflex RS vs ELEGOO Saturn 4 Ultra
 *   2) Snapmaker Artisan / U1 vs Creality K1 Max
 *   3) Sovol SV08 vs Flashforge AD5M Pro vs ELEGOO Neptune 4 Max
 *
 * Dürüstlük: Hiçbir canlı mağaza fiyatı uydurulmaz; DB'de (`seoUrunListesi`)
 * eşleşen canlı kayıt varsa gösterilir, yoksa canlı arama ve doğrudan resmî
 * ortaklık bağlantısı (`afiliyeLink`) sunulur.
 */
import { htmlKacis, sayfaIskeleti, GLOBAL_REHBER_YOLLARI } from './seoSayfalar.js';
import { formatPara } from './util.js';
import { afiliyeLink } from './afiliye.js';

export const GLOBAL_DUELLO_YOLLARI = Object.freeze({
  'heygears-vs-saturn': {
    en: '/en/guides/heygears-reflex-rs-vs-elegoo-saturn-4-ultra',
    fr: '/fr/guides/heygears-reflex-rs-vs-elegoo-saturn-4-ultra',
    ja: '/ja/guides/heygears-reflex-rs-vs-elegoo-saturn-4-ultra',
    ru: '/ru/guides/heygears-reflex-rs-vs-elegoo-saturn-4-ultra',
    it: '/it/guides/heygears-reflex-rs-vs-elegoo-saturn-4-ultra',
    cn: '/cn/guides/heygears-reflex-rs-vs-elegoo-saturn-4-ultra',
  },
  'snapmaker-vs-k1max': {
    en: '/en/guides/snapmaker-artisan-u1-vs-creality-k1-max',
    fr: '/fr/guides/snapmaker-artisan-u1-vs-creality-k1-max',
    ja: '/ja/guides/snapmaker-artisan-u1-vs-creality-k1-max',
    ru: '/ru/guides/snapmaker-artisan-u1-vs-creality-k1-max',
    it: '/it/guides/snapmaker-artisan-u1-vs-creality-k1-max',
    cn: '/cn/guides/snapmaker-artisan-u1-vs-creality-k1-max',
  },
  'sv08-vs-ad5m-vs-n4max': {
    en: '/en/guides/sovol-sv08-vs-flashforge-ad5m-pro-vs-elegoo-neptune-4-max',
    fr: '/fr/guides/sovol-sv08-vs-flashforge-ad5m-pro-vs-elegoo-neptune-4-max',
    ja: '/ja/guides/sovol-sv08-vs-flashforge-ad5m-pro-vs-elegoo-neptune-4-max',
    ru: '/ru/guides/sovol-sv08-vs-flashforge-ad5m-pro-vs-elegoo-neptune-4-max',
    it: '/it/guides/sovol-sv08-vs-flashforge-ad5m-pro-vs-elegoo-neptune-4-max',
    cn: '/cn/guides/sovol-sv08-vs-flashforge-ad5m-pro-vs-elegoo-neptune-4-max',
  },
});

const MALIYET_YOLLARI = Object.freeze({
  en: '/en/cost-calculator',
  fr: '/fr/calculateur-cout',
  ja: '/ja/cost-calculator',
  ru: '/ru/cost-calculator',
  it: '/it/cost-calculator',
  cn: '/cn/cost-calculator',
});

const UI_KOPYA = Object.freeze({
  en: {
    home: 'Home',
    guides: 'Guides',
    liveSearch: 'Live Store Check →',
    liveBadge: 'Verified live price:',
    officialStore: 'Official Store',
    calcBtn: 'Calculate Print Cost (STL/3MF) →',
    allGuides: '← All Buying Guides',
    faqTitle: 'Frequently Asked Questions',
    verdictTitle: 'Which Should You Choose?',
  },
  fr: {
    home: 'Accueil',
    guides: 'Guides',
    liveSearch: 'Vérifier les prix →',
    liveBadge: 'Prix vérifié en direct :',
    officialStore: 'Boutique Officielle',
    calcBtn: 'Calculer le coût réel (STL/3MF) →',
    allGuides: '← Tous les guides',
    faqTitle: 'Questions Fréquentes',
    verdictTitle: 'Quel modèle choisir selon votre usage ?',
  },
  ja: {
    home: 'ホーム',
    guides: 'ガイド',
    liveSearch: '最新価格を検索 →',
    liveBadge: '国内ストア参考価格:',
    officialStore: '公式ストア',
    calcBtn: 'STL/3MF原価を試算する →',
    allGuides: '← ガイド一覧へ戻る',
    faqTitle: 'よくある質問',
    verdictTitle: '用途別のおすすめ選び方',
  },
  ru: {
    home: 'Главная',
    guides: 'Гайды',
    liveSearch: 'Проверить цены →',
    liveBadge: 'Актуальная цена:',
    officialStore: 'Официальный магазин',
    calcBtn: 'Рассчитать себестоимость (STL/3MF) →',
    allGuides: '← Все гайды по выбору',
    faqTitle: 'Частые вопросы',
    verdictTitle: 'Какую модель выбрать?',
  },
  it: {
    home: 'Home',
    guides: 'Guide',
    liveSearch: 'Verifica prezzi →',
    liveBadge: 'Prezzo verificato live:',
    officialStore: 'Negozio Ufficiale',
    calcBtn: 'Calcola il costo stampa (STL/3MF) →',
    allGuides: '← Tutte le guide all’acquisto',
    faqTitle: 'Domande frequenti',
    verdictTitle: 'Quale modello scegliere?',
  },
  cn: {
    home: '首页',
    guides: '选购指南',
    liveSearch: '实时查价 →',
    liveBadge: '核验实时价：',
    officialStore: '官方商城',
    calcBtn: '计算 STL/3MF 打印成本 →',
    allGuides: '← 返回全部指南',
    faqTitle: '常见问题',
    verdictTitle: '如何按需选购？',
  },
});

const DUELLOLAR = [
  {
    id: 'heygears-vs-saturn',
    yollar: GLOBAL_DUELLO_YOLLARI['heygears-vs-saturn'],
    modeller: [
      {
        ad: 'HeyGears Reflex RS',
        sorgu: 'HeyGears Reflex RS',
        regex: /reflex\s*rs/i,
        marka: 'HeyGears',
        bolge: {
          en: { site: 'heygears_us', url: 'https://store.heygears.com/products/ultracraft-reflex-rs-3d-printer' },
          fr: { site: 'heygears_us', url: 'https://store.heygears.com/products/ultracraft-reflex-rs-3d-printer' },
          ja: { site: 'heygears_us', url: 'https://store.heygears.com/products/ultracraft-reflex-rs-3d-printer' },
        },
        etiket: { en: 'HeyGears Reflex RS ↗', fr: 'HeyGears Reflex RS ↗', ja: 'HeyGears Reflex RS 公式 ↗' },
      },
      {
        ad: 'ELEGOO Saturn 4 Ultra',
        sorgu: 'ELEGOO Saturn 4 Ultra',
        regex: /saturn\s*4\s*ultra/i,
        marka: 'ELEGOO',
        bolge: {
          en: { site: 'elegoo_us', url: 'https://us.elegoo.com/products/saturn-4-ultra-12k-10inch-monochrome-lcd-resin-3d-printer' },
          fr: { site: 'elegoo_eu', url: 'https://eu.elegoo.com/products/saturn-4-ultra-12k-10inch-monochrome-lcd-resin-3d-printer' },
          ja: { site: 'elegoo_jp', url: 'https://jp.elegoo.com/products/saturn-4-ultra-16k-m1-ultra' },
        },
        etiket: { en: 'ELEGOO Saturn 4 Ultra ↗', fr: 'ELEGOO Saturn 4 Ultra EU ↗', ja: 'ELEGOO Saturn 4 Ultra JP ↗' },
      },
    ],
    diller: {
      en: {
        title: 'HeyGears Reflex RS vs ELEGOO Saturn 4 Ultra: Resin Cost & Workflow Breakdown | Baski Hesap',
        desc: 'Compare HeyGears UltraCraft Reflex RS and ELEGOO Saturn 4 Ultra: 8K industrial automation vs 12K tilt-release speed, resin workflow costs, and live official pricing.',
        crumb: 'HeyGears Reflex RS vs Saturn 4 Ultra',
        rozet: 'Resin MSLA Showdown · 2026',
        h1: 'HeyGears Reflex RS vs ELEGOO Saturn 4 Ultra: <b>Resin Workflow &amp; Real Cost</b>',
        alt: 'Industrial smart resin automation (floating auto-leveling, force-sensor residue detection) versus high-speed 12K tilt-release open workflow.',
        stats: ['222×122×230 vs 219×123×220 mm', '8K 29.7 µm vs 12K 19×24 µm', 'Official Store Links'],
        specTitle: 'Head-to-Head Specifications',
        headers: ['Specification', 'HeyGears Reflex RS', 'ELEGOO Saturn 4 Ultra (12K)'],
        rows: [
          ['Build Volume', '222 × 122 × 230 mm', '218.88 × 122.88 × 220 mm'],
          ['LCD Panel &amp; XY Pixel', '10.3" 8K Mono · 29.7 µm', '10" 12K Mono · 19 × 24 µm'],
          ['Z-Axis Accuracy', 'C5-Grade Module (±15 µm system)', '0.02 mm ball-screw guide'],
          ['Release &amp; Speed', '~4.5 s/layer high-speed dynamic control', 'Tilt-release VAT up to 150 mm/h (~5.5 s/layer)'],
          ['Sensors &amp; Safety', '0.1 N force residue sensor, optional heated vat &amp; auto-refill', 'AI camera failure detection &amp; mechanical level sensor'],
          ['Resin Ecosystem', 'Tuned UltraCraft resins &amp; Blueprint Studio presets', 'Open third-party resin market ($20–$45/kg)'],
        ],
        costTitle: 'Resin Per-Print Cost &amp; Consumable Reality',
        costBody: 'Printer purchase price is only part of resin economics. A typical 60 ml miniature batch consumes roughly 6–8% of a 1 kg bottle plus IPA/wash solvent, nitrile gloves, and release film wear. HeyGears streamlines repeat production with minimal failed-print scrap through force sensing and calibrated profiles, while ELEGOO Saturn 4 Ultra lets you source lower-cost third-party 8K/12K resins and rapid tilt-release cycles.',
        verdicts: [
          ['Choose HeyGears Reflex RS if:', 'You run small-batch commercial dental, jewelry, or figurine jobs where predictable calibration, force-sensor screen protection, and optional heated/auto-refill resin handling cut failure waste.'],
          ['Choose ELEGOO Saturn 4 Ultra if:', 'You want sharper 19 × 24 µm 12K XY detail, fast tilt-release cycle times, AI print camera monitoring, and full freedom to shop lower-cost third-party resins.'],
        ],
        faq: [
          { soru: 'Which has finer pixel resolution: Reflex RS or Saturn 4 Ultra?', cevap: 'ELEGOO Saturn 4 Ultra uses a 10-inch 12K panel (19 × 24 µm XY), while HeyGears Reflex RS pairs a 10.3-inch 8K panel (29.7 µm) with C5-grade Z mechanics (±15 µm system accuracy).' },
          { soru: 'Why does HeyGears reduce failed-print resin waste?', cevap: 'Its 0.1 N force-sensing residue detection stops the build plate before crushed debris damages the LCD or FEP, avoiding ruined full-plate batches.' },
        ],
      },
      fr: {
        title: 'HeyGears Reflex RS vs ELEGOO Saturn 4 Ultra : Comparatif Résine & Coût | Baski Hesap',
        desc: 'Duel résine MSLA : HeyGears UltraCraft Reflex RS (automatisation, capteur de force) face à l’ELEGOO Saturn 4 Ultra 12K (tilt-release 150 mm/h) et liens boutiques officielles.',
        crumb: 'HeyGears Reflex RS vs Saturn 4 Ultra',
        rozet: 'Duel Résine MSLA · 2026',
        h1: 'HeyGears Reflex RS vs ELEGOO Saturn 4 Ultra : <b>Flux Résine &amp; Coût Réel</b>',
        alt: 'Automatisation de précision et détection de résidus par capteur de force contre vitesse tilt-release 12K et liberté totale sur le prix des résines.',
        stats: ['222×122×230 vs 219×123×220 mm', '8K 29,7 µm vs 12K 19×24 µm', 'Boutiques Officielles'],
        specTitle: 'Fiche Technique Comparée',
        headers: ['Critère', 'HeyGears Reflex RS', 'ELEGOO Saturn 4 Ultra (12K)'],
        rows: [
          ['Volume d’impression', '222 × 122 × 230 mm', '218,88 × 122,88 × 220 mm'],
          ['Écran LCD &amp; Pixel XY', '10,3" 8K Mono · 29,7 µm', '10" 12K Mono · 19 × 24 µm'],
          ['Précision Axe Z', 'Module C5 (±15 µm système)', '0,02 mm'],
          ['Mécanisme &amp; Vitesse', '~4,5 s/couche, contrôle dynamique', 'Tilt-release jusqu’à 150 mm/h (~5,5 s/couche)'],
          ['Capteurs &amp; Sécurité', 'Capteur de force 0,1 N, bac chauffant/remplissage en option', 'Caméra IA anti-échec &amp; capteur mécanique'],
          ['Écosystème Résine', 'Profils calibrés UltraCraft &amp; Blueprint Studio', 'Toutes résines tierces compatibles (20–45 €/kg)'],
        ],
        costTitle: 'Coût Réel par Tirage &amp; Pertes Résine',
        costBody: 'Sur un plateau de figurines de 60 ml, le coût matière reste modéré mais les échecs d’impression doublent vite la facture (résine perdue + alcool IPA + film FEP). La HeyGears Reflex RS limite les casses grâce au capteur de force 0,1 N et au nivellement flottant, tandis que la Saturn 4 Ultra excelle sur le coût au litre grâce à sa compatibilité avec toutes les résines 8K/12K du marché.',
        verdicts: [
          ['Choisir la HeyGears Reflex RS si :', 'Vous recherchez une répétabilité type atelier/pro, des profils pré-calibrés et une protection active contre les résidus dans le bac.'],
          ['Choisir l’ELEGOO Saturn 4 Ultra si :', 'Vous privilégiez la finesse 12K (19 × 24 µm), le décollement rapide par basculement et la liberté d’utiliser des résines économiques en EUR.'],
        ],
        faq: [
          { soru: 'Quelle imprimante offre la meilleure résolution XY ?', cevap: 'L’ELEGOO Saturn 4 Ultra affiche 19 × 24 µm (12K) contre 29,7 µm (8K) pour la Reflex RS, qui mise en contrepartie sur sa mécanique Z de classe C5 (±15 µm).' },
          { soru: 'Peut-on utiliser des résines tierces moins chères ?', cevap: 'Oui, la Saturn 4 Ultra est totalement ouverte aux résines standards et lavables à l’eau ; HeyGears optimise son workflow autour des résines et profils UltraCraft.' },
        ],
      },
      ja: {
        title: 'HeyGears Reflex RS vs ELEGOO Saturn 4 Ultra：光造形ワークフローと実原価比較 | Baski Hesap',
        desc: '産業級自動化のHeyGears Reflex RS（8K・圧力センサー）とチルトリリース高速12K機ELEGOO Saturn 4 Ultraのスペック・レジンコスト比較。',
        crumb: 'HeyGears Reflex RS vs Saturn 4 Ultra',
        rozet: '光造形MSLA徹底比較 · 2026',
        h1: 'HeyGears Reflex RS vs ELEGOO Saturn 4 Ultra：<b>自動化とレジン単価比較</b>',
        alt: '圧力センサーによる残渣検知と自動供給ワークフローか、19×24 µm 12K高精細＆チルトリリース高速造形か。',
        stats: ['222×122×230 vs 219×123×220 mm', '8K 29.7 µm vs 12K 19×24 µm', '公式ストア対応'],
        specTitle: '主要スペック比較表',
        headers: ['比較項目', 'HeyGears Reflex RS', 'ELEGOO Saturn 4 Ultra (12K)'],
        rows: [
          ['造形サイズ', '222 × 122 × 230 mm', '218.88 × 122.88 × 220 mm'],
          ['LCD・XY解像度', '10.3型 8Kモノクロ · 29.7 µm', '10型 12Kモノクロ · 19 × 24 µm'],
          ['Z軸精度', 'C5グレード（システム精度 ±15 µm）', '0.02 mm'],
          ['離型・造形速度', '約4.5秒/層', 'チルトリリース最大150 mm/h（約5.5秒/層）'],
          ['安全・自動機能', '0.1N圧力残渣検知・自動供給/ヒーター対応', 'AIカメラ失敗検知・ワンタッチ自動レベリング'],
          ['レジン対応', 'UltraCraft最適化プロファイル', '汎用サードパーティ製レジン対応'],
        ],
        costTitle: 'レジン消耗品と造形失敗コストの違い',
        costBody: '光造形の実質コストでは、1kgあたりのレジン単価だけでなく造形失敗による廃棄ロスとIPA・フィルム交換頻度が大きく影響します。Reflex RSは0.1N圧力センサーにより残渣での画面破損や連続失敗を防ぎ、Saturn 4 Ultraはオープンな汎用レジン選択とチルトリリースによる時短で1回あたりのコストを下げやすい設計です。',
        verdicts: [
          ['HeyGears Reflex RSが向く方:', '試作や小ロット販売でプロファイル調整の手間を減らし、LCD破損リスクや失敗ロスを抑えたいケース。'],
          ['ELEGOO Saturn 4 Ultraが向く方:', '19×24 µmの12K高精細、AI監視、手頃な汎用レジンによる低ランニングコストを重視するケース。'],
        ],
        faq: [
          { soru: 'XYピクセルの細かさはどちらが上ですか？', cevap: 'ELEGOO Saturn 4 Ultraは12K（19×24 µm）、HeyGears Reflex RSは8K（29.7 µm）ですが、Reflex RSはC5グレードZ軸による寸法安定性が強みです。' },
        ],
      },
      ru: {
        title: 'HeyGears Reflex RS vs ELEGOO Saturn 4 Ultra: сравнение фотополимерных принтеров | Baski Hesap',
        desc: 'Сравнение HeyGears Reflex RS (8K, датчик давления) и ELEGOO Saturn 4 Ultra (12K, поворотная ванна): точность, автоматизация и расход смолы.',
        crumb: 'HeyGears Reflex RS vs Saturn 4 Ultra',
        rozet: 'Сравнение MSLA-принтеров · 2026',
        h1: 'HeyGears Reflex RS vs ELEGOO Saturn 4 Ultra: <b>автоматизация или 12K?</b>',
        alt: 'Датчик остатков 0.1N и промышленная стабильность против 12K-матрицы 19×24 мкм и быстрой отрывной ванны.',
        stats: ['222×122×230 vs 219×123×220 мм', '8K 29.7 мкм vs 12K 19×24 мкм', 'Официальные магазины'],
        specTitle: 'Сравнение характеристик',
        headers: ['Параметр', 'HeyGears Reflex RS', 'ELEGOO Saturn 4 Ultra (12K)'],
        rows: [
          ['Область печати', '222 × 122 × 230 мм', '218.88 × 122.88 × 220 мм'],
          ['Экран и XY-разрешение', '10.3" 8K моно · 29.7 мкм', '10" 12K моно · 19 × 24 мкм'],
          ['Точность по оси Z', 'ШВП класса C5 (±15 мкм)', '0.02 мм'],
          ['Скорость печати', '≈ 4.5 с/слой', 'Поворотная ванна до 150 мм/ч'],
          ['Автоматизация', 'Датчик остатков 0.1N, автоподача и нагрев', 'AI-камера, автокалибровка в 1 клик'],
          ['Совместимость смол', 'Оптимизация под UltraCraft', 'Открытая работа со сторонними смолами'],
        ],
        costTitle: 'Стоимость смолы и цена брака',
        costBody: 'В фотополимерной печати итоговая себестоимость зависит не только от цены литра смолы, но и от доли неудачных печатей и ресурса плёнки. Reflex RS снижает риск повреждения экрана за счёт датчика остатков, а Saturn 4 Ultra выигрывает за счёт открытого выбора недорогих смол.',
        verdicts: [
          ['Выбирайте HeyGears Reflex RS:', 'если важны стабильная геометрия для коммерческой печати и минимум ручной настройки профилей.'],
          ['Выбирайте ELEGOO Saturn 4 Ultra:', 'если нужны 12K-детализация, быстрая отрывная ванна и доступные сторонние фотополимеры.'],
        ],
        faq: [
          { soru: 'Какой принтер даёт более мелкий пиксель?', cevap: 'У ELEGOO Saturn 4 Ultra матрица 12K (19×24 мкм), а у HeyGears Reflex RS — 8K (29.7 мкм) с повышенной точностью механики оси Z.' },
        ],
      },
      it: {
        title: 'HeyGears Reflex RS vs ELEGOO Saturn 4 Ultra: confronto stampanti a resina | Baski Hesap',
        desc: 'Confronto tra HeyGears Reflex RS (8K, sensore forza 0.1N) ed ELEGOO Saturn 4 Ultra (12K, vasca basculante): precisione, automazione e costi resina.',
        crumb: 'HeyGears Reflex RS vs Saturn 4 Ultra',
        rozet: 'Confronto Stampanti MSLA · 2026',
        h1: 'HeyGears Reflex RS vs ELEGOO Saturn 4 Ultra: <b>automazione o 12K?</b>',
        alt: 'Sensore residui da 0.1N e stabilità industriale contro display 12K 19×24 µm e vasca basculante ad alta velocità.',
        stats: ['222×122×230 vs 219×123×220 mm', '8K 29.7 µm vs 12K 19×24 µm', 'Negozi ufficiali'],
        specTitle: 'Confronto specifiche',
        headers: ['Parametro', 'HeyGears Reflex RS', 'ELEGOO Saturn 4 Ultra (12K)'],
        rows: [
          ['Volume di stampa', '222 × 122 × 230 mm', '218.88 × 122.88 × 220 mm'],
          ['Display e risoluzione XY', '10.3" 8K mono · 29.7 µm', '10" 12K mono · 19 × 24 µm'],
          ['Precisione asse Z', 'Vite a ricircolo classe C5 (±15 µm)', '0.02 mm'],
          ['Velocità di stampa', '≈ 4.5 s/layer', 'Tilt-release fino a 150 mm/h'],
          ['Automazione', 'Sensore forza 0.1N, riempimento e riscaldamento', 'Fotocamera AI, autolivellamento 1 clic'],
          ['Compatibilità resine', 'Ottimizzata per UltraCraft', 'Aperta a resine di terze parti'],
        ],
        costTitle: 'Costo della resina e stampe fallite',
        costBody: 'Nella stampa a resina il costo reale dipende non solo dal prezzo al litro, ma anche dalla percentuale di stampe fallite e dall’usura del film FEP/PFA. Reflex RS protegge lo schermo tramite sensore residui, mentre Saturn 4 Ultra vince per libertà di scelta tra resine economiche.',
        verdicts: [
          ['Scegli HeyGears Reflex RS:', 'se cerchi ripetibilità dimensionale professionale e pochissima calibrazione manuale.'],
          ['Scegli ELEGOO Saturn 4 Ultra:', 'se desideri dettaglio 12K, vasca tilt-release veloce e massima libertà con resine di terze parti.'],
        ],
        faq: [
          { soru: 'Quale stampante ha pixel XY più fini?', cevap: 'ELEGOO Saturn 4 Ultra offre un display 12K (19×24 µm), mentre HeyGears Reflex RS è 8K (29.7 µm) ma punta su una meccanica asse Z di classe C5.' },
        ],
      },
      cn: {
        title: '黑格 HeyGears Reflex RS vs 爱乐酷 ELEGOO Saturn 4 Ultra：光固化 3D 打印机深度对比 | Baski Hesap',
        desc: '对比黑格 Reflex RS（8K、0.1N 力学残渣检测）与 ELEGOO Saturn 4 Ultra（12K 倾斜离型料槽）：精度、自动化程度与树脂长期耗材成本。',
        crumb: 'HeyGears Reflex RS vs Saturn 4 Ultra',
        rozet: '光固化 MSLA 深度横评 · 2026',
        h1: 'HeyGears Reflex RS vs ELEGOO Saturn 4 Ultra：<b>工业自动化还是 12K 性价比？</b>',
        alt: '0.1N 力学检测与 C5 级丝杆稳定输出，对比 12K 19×24 µm 高分屏与高速倾斜离型料槽。',
        stats: ['222×122×230 vs 219×123×220 mm', '8K 29.7 µm vs 12K 19×24 µm', '官方商城参考'],
        specTitle: '核心参数对比',
        headers: ['参数项目', 'HeyGears Reflex RS', 'ELEGOO Saturn 4 Ultra (12K)'],
        rows: [
          ['成型尺寸', '222 × 122 × 230 mm', '218.88 × 122.88 × 220 mm'],
          ['屏幕与 XY 精度', '10.3 英寸 8K 黑白屏 · 29.7 µm', '10 英寸 12K 黑白屏 · 19 × 24 µm'],
          ['Z 轴精度', 'C5 级滚珠丝杆（±15 µm）', '0.02 mm'],
          ['打印速度', '约 4.5 秒/层', '倾斜离型最高 150 mm/h'],
          ['自动化配置', '0.1N 残渣力学检测、自动加料与加热', 'AI 监控摄像头、一键自动调平'],
          ['树脂兼容性', '深度适配 UltraCraft 体系', '开放兼容第三方 405nm 光敏树脂'],
        ],
        costTitle: '树脂单价与失败率隐性成本',
        costBody: '光固化打印的真实成本不仅看每升树脂标价，更取决于失败率与离型膜损耗。Reflex RS 通过残渣检测显著降低爆屏与废件风险；Saturn 4 Ultra 则胜在可自由选用高性价比第三方树脂。',
        verdicts: [
          ['适合选择 HeyGears Reflex RS：', '需要商业工作室级一致性、低维护成本与高成品率。'],
          ['适合选择 ELEGOO Saturn 4 Ultra：', '看重 12K 细腻模型细节、倾斜离型速度与开放树脂生态。'],
        ],
        faq: [
          { soru: '两款机型哪台 XY 像素更细腻？', cevap: 'ELEGOO Saturn 4 Ultra 配备 12K 屏幕（19×24 µm），HeyGears Reflex RS 为 8K（29.7 µm）但采用更高刚性的 C5 级 Z 轴机械结构。' },
        ],
      },
    },
  },
  {
    id: 'snapmaker-vs-k1max',
    yollar: GLOBAL_DUELLO_YOLLARI['snapmaker-vs-k1max'],
    modeller: [
      {
        ad: 'Snapmaker U1',
        sorgu: 'Snapmaker U1',
        regex: /snapmaker\s*u1/i,
        marka: 'Snapmaker',
        bolge: {
          en: { site: 'snapmaker_us', url: 'https://us.snapmaker.com/products/snapmaker-u1-3d-printer' },
          fr: { site: 'snapmaker_fr', url: 'https://eu.snapmaker.com/fr/products/snapmaker-u1-3d-printer' },
          ja: { site: 'snapmaker_us', url: 'https://us.snapmaker.com/products/snapmaker-u1-3d-printer' },
        },
        etiket: { en: 'Snapmaker U1 (4-Toolhead) ↗', fr: 'Snapmaker U1 (4 Têtes) ↗', ja: 'Snapmaker U1 公式 ↗' },
      },
      {
        ad: 'Snapmaker Artisan',
        sorgu: 'Snapmaker Artisan',
        regex: /artisan/i,
        marka: 'Snapmaker',
        bolge: {
          en: { site: 'snapmaker_us', url: 'https://us.snapmaker.com/products/snapmaker-artisan-3-in-1-3d-printer' },
          fr: { site: 'snapmaker_fr', url: 'https://eu.snapmaker.com/fr/products/snapmaker-artisan-3-in-1-3d-printer' },
          ja: { site: 'snapmaker_us', url: 'https://us.snapmaker.com/products/snapmaker-artisan-3-in-1-3d-printer' },
        },
        etiket: { en: 'Snapmaker Artisan 3-in-1 ↗', fr: 'Snapmaker Artisan 3-en-1 ↗', ja: 'Snapmaker Artisan 公式 ↗' },
      },
      {
        ad: 'Creality K1 Max',
        sorgu: 'Creality K1 Max',
        regex: /k1\s*max/i,
        marka: 'Creality',
        bolge: {
          en: { site: 'creality_us', url: 'https://store.creality.com/products/k1-max-3d-printer' },
          fr: { site: 'creality_fr', url: 'https://store.creality.com/fr/products/imprimante-3d-rapide-k1-max-ai' },
          ja: { site: 'creality_jp', url: 'https://store.creality.com/jp/search?q=K1%20Max' },
        },
        etiket: { en: 'Creality K1 Max ↗', fr: 'Creality K1 Max FR ↗', ja: 'Creality K1 Max JP ↗' },
      },
    ],
    diller: {
      en: {
        title: 'Snapmaker Artisan / U1 vs Creality K1 Max: Multi-Function & Toolchanger vs Speed | Baski Hesap',
        desc: 'Compare Snapmaker U1 (4-toolhead CoreXY), Snapmaker Artisan (400mm 3-in-1 CNC/Laser/FDM), and Creality K1 Max (600 mm/s enclosed CoreXY) with print cost analysis.',
        crumb: 'Snapmaker Artisan / U1 vs K1 Max',
        rozet: 'Multi-Tool &amp; High-Speed FDM · 2026',
        h1: 'Snapmaker Artisan / U1 vs Creality K1 Max: <b>Toolchanger, 3-in-1 or Pure Speed?</b>',
        alt: 'Zero-purge 4-toolhead multi-material printing (Snapmaker U1), 400 mm 3-in-1 CNC/Laser workstation (Artisan), or 600 mm/s enclosed engineering FDM (Creality K1 Max).',
        stats: ['400 / 270 / 300 mm Volumes', '4 Toolheads vs Single Extruder', '180 / 500 / 600 mm/s'],
        specTitle: '3-Way Technical Comparison',
        headers: ['Specification', 'Snapmaker U1', 'Snapmaker Artisan 3-in-1', 'Creality K1 Max'],
        rows: [
          ['Architecture', 'CoreXY 4-Independent Toolchanger', 'Modular 3-in-1 (FDM / 10W Laser / 200W CNC)', 'Enclosed CoreXY (Single Direct Drive)'],
          ['Build Volume', '270 × 270 × 270 mm', '400 × 400 × 400 mm', '300 × 300 × 300 mm'],
          ['Max Print Speed', '500 mm/s · 20,000 mm/s²', '180 mm/s recommended · ~2,000 mm/s²', '600 mm/s · 20,000 mm/s²'],
          ['Nozzle &amp; Bed Max', '300 °C / 100 °C', '300 °C (Dual Extrusion) / 110 °C', '300 °C / 120 °C'],
          ['Enclosure', 'Open standard (Top cover optional)', 'Full safety enclosure included', 'Fully enclosed with air filtration'],
          ['Standout Feature', 'SnapSwap™ 4-toolhead multi-material without purge waste', '64 L workspace + CNC carving &amp; laser cutting', 'AI LiDAR first-layer scan &amp; AI spaghetti camera'],
        ],
        costTitle: 'Filament Waste &amp; Print Time Economics',
        costBody: 'Single-nozzle color changers typically flush 15–25% extra filament on multi-color models. Because Snapmaker U1 swaps 4 independent toolheads mechanically, multi-material or soluble-support parts avoid heavy flush towers and cut tool-change delays dramatically. Creality K1 Max wins when printing single-color ABS, ASA, or PLA parts fast at 300×300 mm, while Snapmaker Artisan pays off only if your workshop uses its 200W CNC and 10W laser modules alongside 400 mm FDM.',
        verdicts: [
          ['Choose Snapmaker U1 if:', 'You print multi-color models or rigid + soluble support combinations regularly and want to slash purge-tower filament waste at 500 mm/s CoreXY speed.'],
          ['Choose Snapmaker Artisan if:', 'You need one heavy-duty 400 × 400 × 400 mm enclosure combining dual-extrusion FDM with 10W laser and 200W CNC machining.'],
          ['Choose Creality K1 Max if:', 'You want fast 600 mm/s single-material engineering prints (ABS/ASA/PLA) in a 300 mm heated chamber with LiDAR calibration at a mainstream budget.'],
        ],
        faq: [
          { soru: 'Does Snapmaker U1 really save filament compared to single-nozzle systems?', cevap: 'Yes. Dedicated toolheads stay loaded with each filament, avoiding repeated nozzle cut-and-purge cycles that add 15–25% waste on color-heavy prints.' },
          { soru: 'Is Snapmaker Artisan faster than Creality K1 Max?', cevap: 'No—Artisan uses rigid CNC-capable linear rails tuned for ~180 mm/s accuracy and multi-craft versatility, whereas K1 Max is built for 600 mm/s CoreXY speed.' },
        ],
      },
      fr: {
        title: 'Snapmaker Artisan / U1 vs Creality K1 Max : Multi-têtes & 3-en-1 contre Vitesse CoreXY | Baski Hesap',
        desc: 'Comparatif Snapmaker U1 (4 têtes indépendantes), Snapmaker Artisan (400 mm FDM/Laser/CNC) et Creality K1 Max (CoreXY fermée 600 mm/s) : specs et coût filament.',
        crumb: 'Snapmaker Artisan / U1 vs K1 Max',
        rozet: 'Multi-outils &amp; CoreXY Rapide · 2026',
        h1: 'Snapmaker Artisan / U1 vs Creality K1 Max : <b>Multi-matériaux, CNC ou Vitesse Pure ?</b>',
        alt: 'Changeur 4 têtes sans purge massive (U1), station 3-en-1 de 400 mm (Artisan) ou CoreXY fermée à 600 mm/s (K1 Max).',
        stats: ['Volumes 270 / 400 / 300 mm', '4 têtes vs mono-extrudeur', '500 / 180 / 600 mm/s'],
        specTitle: 'Tableau Comparatif 3 Machines',
        headers: ['Critère', 'Snapmaker U1', 'Snapmaker Artisan 3-en-1', 'Creality K1 Max'],
        rows: [
          ['Architecture', 'CoreXY à 4 têtes indépendantes', 'Modulaire 3-en-1 (FDM / Laser 10W / CNC 200W)', 'CoreXY fermée (Direct Drive simple)'],
          ['Volume utile', '270 × 270 × 270 mm', '400 × 400 × 400 mm', '300 × 300 × 300 mm'],
          ['Vitesse / Accél.', '500 mm/s · 20 000 mm/s²', '180 mm/s rec. · ~2 000 mm/s²', '600 mm/s · 20 000 mm/s²'],
          ['Temp. Buse / Lit', '300 °C / 100 °C', '300 °C (Double extrusion) / 110 °C', '300 °C / 120 °C'],
          ['Caisson', 'Châssis ouvert (couvercle en option)', 'Caisson intégral sécurisé inclus', 'Caisson fermé avec filtration d’air'],
          ['Atout majeur', 'Changement SnapSwap™ sans purge excessive', '64 L + gravure laser et fraisage CNC', 'LiDAR IA &amp; caméra de détection d’échec'],
        ],
        costTitle: 'Impact sur les Pertes Filament (€/kg) et le Temps',
        costBody: 'Sur une impression multicouleur complexe, un système mono-buse classique gaspille 15 à 25 % de bobine en purges. Le Snapmaker U1 bascule mécaniquement entre 4 têtes prêtes à imprimer, réduisant fortement les déchets et le temps mort. La Creality K1 Max domine en productivité mono-matériau haute température (ABS/ASA/Hyper PLA), tandis que l’Artisan se rentabilise si vous exploitez vraiment le laser 10W et la CNC 200W.',
        verdicts: [
          ['Choisir le Snapmaker U1 si :', 'Vous imprimez souvent en 2 à 4 couleurs ou avec supports solubles et voulez éviter les tours de purge coûteuses.'],
          ['Choisir le Snapmaker Artisan si :', 'Vous cherchez un seul poste d’atelier de 400 mm capable de faire FDM double buse, découpe laser et usinage CNC.'],
          ['Choisir la Creality K1 Max si :', 'Vous voulez imprimer vite (600 mm/s) en volume 300 × 300 mm fermé pour pièces techniques ABS/PLA à budget maîtrisé.'],
        ],
        faq: [
          { soru: 'Le Snapmaker U1 réduit-il vraiment le gaspillage de filament ?', cevap: 'Oui, chaque tête conserve son filament chargé, évitant les coupes et purges répétitives à chaque changement de couleur.' },
        ],
      },
      ja: {
        title: 'Snapmaker Artisan / U1 vs Creality K1 Max：多ヘッド・3in1・高速CoreXY徹底比較 | Baski Hesap',
        desc: '4独立ツールヘッドのSnapmaker U1、400mm 3-in-1のArtisan、600mm/s密閉型Creality K1 Maxの造形サイズ・速度・ランニングコスト比較。',
        crumb: 'Snapmaker Artisan / U1 vs K1 Max',
        rozet: 'マルチツール vs 高速CoreXY · 2026',
        h1: 'Snapmaker Artisan / U1 vs Creality K1 Max：<b>多素材交換・CNC兼用・超高速の選択</b>',
        alt: 'パージロスを極小化する4ヘッド交換式U1、レーザー/CNC対応400mm大型Artisan、600mm/s密閉型CoreXYのK1 Maxを比較。',
        stats: ['270 / 400 / 300 mm 造形サイズ', '4ヘッド交換 vs 単一ヘッド', '500 / 180 / 600 mm/s'],
        specTitle: '3機種スペック比較表',
        headers: ['比較項目', 'Snapmaker U1', 'Snapmaker Artisan 3-in-1', 'Creality K1 Max'],
        rows: [
          ['構造', 'CoreXY 4独立ツールチェンジャー', '3-in-1 (FDM / 10Wレーザー / 200W CNC)', '密閉型CoreXY（シングルダイレクト）'],
          ['造形体積', '270 × 270 × 270 mm', '400 × 400 × 400 mm', '300 × 300 × 300 mm'],
          ['最大速度', '500 mm/s · 20,000 mm/s²', '推奨180 mm/s · 約2,000 mm/s²', '600 mm/s · 20,000 mm/s²'],
          ['ノズル / ベッド', '300 °C / 100 °C', '300 °C（デュアル押出）/ 110 °C', '300 °C / 120 °C'],
          ['強み', '色替えパージ大幅削減', '64L大型造形＋切削・レーザー加工', 'AI LiDAR自動補正＋空気清浄'],
        ],
        costTitle: 'パージロスと時間コストの観点',
        costBody: 'シングルノズルでの多色印刷ではパージで15〜25%のフィラメントロスが発生しますが、4ヘッド独立交換式のSnapmaker U1は色替え待ち時間と廃棄樹脂を大幅に削減できます。単色ABS/ASAや大型試作の高速量産ならCreality K1 Max、1台で木工CNCやレーザー加工までこなす工房用途ならArtisanが最適です。',
        verdicts: [
          ['Snapmaker U1が向く方:', '多色プリントや水溶性サポート材を低いフィラメントロス・高速で回したい方。'],
          ['Snapmaker Artisanが向く方:', '400mmの大型造形に加えて10Wレーザーと200W CNCを1台にまとめたい方。'],
          ['Creality K1 Maxが向く方:', '300mm密閉チャンバーでABS/PLAを最高600mm/sで素早く出力したい方。'],
        ],
        faq: [
          { soru: 'Snapmaker U1はなぜ多色印刷の材料費を抑えられますか？', cevap: '各色に専用ツールヘッドが割り当てられるため、切り替えのたびにノズル内フィラメントを切り捨ててパージする必要が減るためです。' },
        ],
      },
      ru: {
        title: 'Snapmaker Artisan / U1 vs Creality K1 Max: сравнение форматов и скорости | Baski Hesap',
        desc: 'Сравнение 4-экструдерного Snapmaker U1, комбайна 3-в-1 Snapmaker Artisan (400 мм) и скоростного закрытого CoreXY Creality K1 Max.',
        crumb: 'Snapmaker Artisan / U1 vs K1 Max',
        rozet: 'Мультитул vs Скоростной CoreXY · 2026',
        h1: 'Snapmaker Artisan / U1 vs Creality K1 Max: <b>смена голов, CNC или 600 мм/с?</b>',
        alt: 'Минимальный отход при многоцветной печати (U1), гигантский стол 400 мм с лазером и ЧПУ (Artisan) или закрытый CoreXY 600 мм/с (K1 Max).',
        stats: ['270 / 400 / 300 мм', '4 головы vs 1 экструдер', '500 / 180 / 600 мм/с'],
        specTitle: 'Сравнение 3 моделей',
        headers: ['Параметр', 'Snapmaker U1', 'Snapmaker Artisan 3-in-1', 'Creality K1 Max'],
        rows: [
          ['Конструкция', 'CoreXY с 4 сменными головами', '3-в-1 (FDM / лазер 10 Вт / ЧПУ 200 Вт)', 'Закрытый CoreXY (1 директ-экструдер)'],
          ['Область печати', '270 × 270 × 270 мм', '400 × 400 × 400 мм', '300 × 300 × 300 мм'],
          ['Макс. скорость', '500 мм/с · 20 000 мм/с²', '180 мм/с · 2 000 мм/с²', '600 мм/с · 20 000 мм/с²'],
          ['Сопло / Стол', '300 °C / 100 °C', '300 °C (двойной) / 110 °C', '300 °C / 120 °C'],
          ['Ключевой плюс', 'Почти нет отходов при смене цветов', 'Объём 64 л + лазер и фрезер', 'AI LiDAR и быстрая печать ABS/PLA'],
        ],
        costTitle: 'Экономия пластика и времени',
        costBody: 'Обычные односопловые системы тратят 15–25% пластика на башню очистки при многоцветной печати; 4 независимые головы Snapmaker U1 радикально сокращают отходы. Для быстрой одноцветной печати ABS/ASA в закрытой камере лучше подходит Creality K1 Max, а для мастерской с лазером и ЧПУ — Artisan.',
        verdicts: [
          ['Snapmaker U1:', 'для регулярной многоцветной печати и растворимых поддержек с минимальными потерями филамента.'],
          ['Snapmaker Artisan:', 'если нужен один станок для крупной 3D-печати 400 мм, лазера и фрезеровки.'],
          ['Creality K1 Max:', 'для скоростной печати прототипов и ABS в закрытой камере 300 мм.'],
        ],
        faq: [
          { soru: 'Почему Snapmaker U1 экономит филамент при цветной печати?', cevap: 'Каждый цвет закреплён за отдельной печатающей головой, поэтому не нужно каждый раз обрезать и прочищать сопло.' },
        ],
      },
      it: {
        title: 'Snapmaker Artisan / U1 vs Creality K1 Max: confronto velocità e formati | Baski Hesap',
        desc: 'Confronto tra Snapmaker U1 a 4 testine, Snapmaker Artisan 3-in-1 da 400 mm e Creality K1 Max CoreXY chiusa ad alta velocità.',
        crumb: 'Snapmaker Artisan / U1 vs K1 Max',
        rozet: 'Multi-Toolhead vs CoreXY Veloce · 2026',
        h1: 'Snapmaker Artisan / U1 vs Creality K1 Max: <b>4 testine, CNC o 600 mm/s?</b>',
        alt: 'Scarti minimi nel multicolore (U1), piatto 400 mm con laser e CNC (Artisan) oppure CoreXY chiusa da 600 mm/s (K1 Max).',
        stats: ['270 / 400 / 300 mm', '4 testine vs 1 estrusore', '500 / 180 / 600 mm/s'],
        specTitle: 'Confronto dei 3 modelli',
        headers: ['Parametro', 'Snapmaker U1', 'Snapmaker Artisan 3-in-1', 'Creality K1 Max'],
        rows: [
          ['Architettura', 'CoreXY con 4 testine indipendenti', '3-in-1 (FDM / laser 10W / CNC 200W)', 'CoreXY chiusa (estrusore singolo)'],
          ['Volume di stampa', '270 × 270 × 270 mm', '400 × 400 × 400 mm', '300 × 300 × 300 mm'],
          ['Velocità max', '500 mm/s · 20.000 mm/s²', '180 mm/s · 2.000 mm/s²', '600 mm/s · 20.000 mm/s²'],
          ['Ugello / Piatto', '300 °C / 100 °C', '300 °C (doppio) / 110 °C', '300 °C / 120 °C'],
          ['Punto di forza', 'Quasi zero sprechi nei cambi colore', 'Volume 64 L + laser e fresa', 'AI LiDAR e stampa rapida ABS/PLA'],
        ],
        costTitle: 'Risparmio di filamento e tempi di stampa',
        costBody: 'I sistemi multicolore a ugello singolo sprecano il 15–25% del filamento nella torre di spurgo; le 4 testine indipendenti della Snapmaker U1 abbattono gli scarti. Per prototipazione rapida monocolore in ABS/ASA in camera chiusa conviene la Creality K1 Max, mentre Artisan domina nei laboratori 3-in-1.',
        verdicts: [
          ['Snapmaker U1:', 'per stampa multicolore frequente e supporti solubili con scarto minimo.'],
          ['Snapmaker Artisan:', 'se ti serve un’unica macchina per stampa 400 mm, incisione laser e CNC.'],
          ['Creality K1 Max:', 'per velocità CoreXY 300 mm in camera chiusa su PLA, PETG e ABS.'],
        ],
        faq: [
          { soru: 'Perché Snapmaker U1 risparmia filamento nel multicolore?', cevap: 'Ogni colore usa la propria testina dedicata, evitando di tagliare e spurgare l’ugello a ogni cambio layer.' },
        ],
      },
      cn: {
        title: 'Snapmaker Artisan / U1 vs 创想三维 Creality K1 Max：多打印头、三合一与高速 CoreXY 对比 | Baski Hesap',
        desc: '全面对比 Snapmaker U1 四独立打印头、Snapmaker Artisan 400mm 三合一与 Creality K1 Max 600mm/s 封闭 CoreXY。',
        crumb: 'Snapmaker Artisan / U1 vs K1 Max',
        rozet: '多打印头 vs 高速 CoreXY · 2026',
        h1: 'Snapmaker Artisan / U1 vs Creality K1 Max：<b>四喷头省料、激光 CNC 还是 600 mm/s？</b>',
        alt: '几乎零冲料损耗的四喷头多色打印（U1）、400mm 三合一平台（Artisan）或 600mm/s 封闭式 CoreXY（K1 Max）。',
        stats: ['270 / 400 / 300 mm', '4 独立打印头 vs 单挤出', '500 / 180 / 600 mm/s'],
        specTitle: '三款机型参数横评',
        headers: ['参数项目', 'Snapmaker U1', 'Snapmaker Artisan 3-in-1', 'Creality K1 Max'],
        rows: [
          ['机械架构', 'CoreXY 四独立打印头', '三合一（FDM / 10W 激光 / 200W CNC）', '封闭式 CoreXY（单挤出）'],
          ['成型尺寸', '270 × 270 × 270 mm', '400 × 400 × 400 mm', '300 × 300 × 300 mm'],
          ['最高速度', '500 mm/s · 20,000 mm/s²', '180 mm/s · 2,000 mm/s²', '600 mm/s · 20,000 mm/s²'],
          ['喷嘴 / 热床', '300 °C / 100 °C', '300 °C 双喷头 / 110 °C', '300 °C / 120 °C'],
          ['核心优势', '多色换料几乎零冲刷损耗', '64L 大行程 + 激光雕刻与 CNC', 'AI 激光雷达 + 高速封闭 ABS/PLA'],
        ],
        costTitle: '多色耗材损耗与打印效率',
        costBody: '单喷嘴多色系统每次换色都会产生 15%–25% 的冲料废丝；Snapmaker U1 通过四独立打印头大幅省料。若以单色快速原型和 ABS/ASA 封闭打印为主，Creality K1 Max 性价比突出；Artisan 则是综合创客工坊的全能选择。',
        verdicts: [
          ['Snapmaker U1：', '高频多色打印及可溶性支撑用户的省料利器。'],
          ['Snapmaker Artisan：', '一机整合 400mm 打印、激光雕刻与 CNC 加工。'],
          ['Creality K1 Max：', '主打 300mm 大尺寸高速封闭式 PLA/PETG/ABS 打印。'],
        ],
        faq: [
          { soru: '为什么 Snapmaker U1 多色打印更省耗材？', cevap: '每种颜色使用独立打印头，换层时无需反复切断并冲洗喷嘴，大幅减少冲料塔废料。' },
        ],
      },
    },
  },
  {
    id: 'sv08-vs-ad5m-vs-n4max',
    yollar: GLOBAL_DUELLO_YOLLARI['sv08-vs-ad5m-vs-n4max'],
    modeller: [
      {
        ad: 'Sovol SV08',
        sorgu: 'Sovol SV08',
        regex: /sovol\s*sv08(?!\s*max)/i,
        marka: 'Sovol',
        bolge: {
          en: { site: 'sovol_us', url: 'https://www.sovol3d.com/products/sovol-sv08-3d-printer' },
          fr: { site: 'sovol_us', url: 'https://www.sovol3d.com/products/sovol-sv08-3d-printer' },
          ja: { site: 'sovol_us', url: 'https://www.sovol3d.com/products/sovol-sv08-3d-printer' },
        },
        etiket: { en: 'Sovol SV08 ↗', fr: 'Sovol SV08 Officiel ↗', ja: 'Sovol SV08 公式 ↗' },
      },
      {
        ad: 'Flashforge Adventurer 5M Pro',
        sorgu: 'Flashforge Adventurer 5M Pro',
        regex: /(adventurer\s*5m\s*pro|ad5m\s*pro)/i,
        marka: 'Flashforge',
        bolge: {
          en: { site: 'flashforge_us', url: 'https://flashforge.com/products/adventurer-5m-pro-3d-printer' },
          fr: { site: 'flashforge_fr', url: 'https://eu.flashforge.com/fr/products/imprimante-3d-pro-aventurier-5m' },
          ja: { site: 'flashforge_us', url: 'https://flashforge.com/products/adventurer-5m-pro-3d-printer' },
        },
        etiket: { en: 'Flashforge AD5M Pro ↗', fr: 'Flashforge AD5M Pro FR ↗', ja: 'Flashforge AD5M Pro 公式 ↗' },
      },
      {
        ad: 'ELEGOO Neptune 4 Max',
        sorgu: 'ELEGOO Neptune 4 Max',
        regex: /neptune\s*4\s*max/i,
        marka: 'ELEGOO',
        bolge: {
          en: { site: 'elegoo_us', url: 'https://us.elegoo.com/products/neptune-4-max-fdm-3d-printer' },
          fr: { site: 'elegoo_eu', url: 'https://eu.elegoo.com/products/neptune-4-max-fdm-3d-printer' },
          ja: { site: 'elegoo_jp', url: 'https://jp.elegoo.com/search?q=Neptune%204%20Max' },
        },
        etiket: { en: 'ELEGOO Neptune 4 Max ↗', fr: 'ELEGOO Neptune 4 Max EU ↗', ja: 'ELEGOO Neptune 4 Max JP ↗' },
      },
    ],
    diller: {
      en: {
        title: 'Sovol SV08 vs Flashforge AD5M Pro vs ELEGOO Neptune 4 Max: Volume & Speed | Baski Hesap',
        desc: 'Compare Sovol SV08 (350mm CoreXY Voron-style, 700 mm/s), Flashforge Adventurer 5M Pro (enclosed 220mm CoreXY), and ELEGOO Neptune 4 Max (420mm giant bed-slinger).',
        crumb: 'SV08 vs AD5M Pro vs Neptune 4 Max',
        rozet: 'CoreXY vs Enclosed vs Giant Format · 2026',
        h1: 'Sovol SV08 vs Flashforge AD5M Pro vs ELEGOO Neptune 4 Max: <b>Which Wins Value?</b>',
        alt: 'Three completely different philosophies under $600: open-source 350mm CoreXY (SV08), HEPA-filtered plug-and-play chamber (AD5M Pro), or 420×420×480 mm cosplay giant (Neptune 4 Max).',
        stats: ['350 / 220 / 420 mm Beds', '700 / 600 / 500 mm/s', 'Klipper vs Enclosed HEPA'],
        specTitle: 'Side-by-Side Specs',
        headers: ['Criterion', 'Sovol SV08', 'Flashforge AD5M Pro', 'ELEGOO Neptune 4 Max'],
        rows: [
          ['Build Volume', '350 × 350 × 345 mm', '220 × 220 × 220 mm', '420 × 420 × 480 mm'],
          ['Motion System', 'Open-frame CoreXY (Voron-inspired)', 'Enclosed CoreXY', 'Bed Slinger'],
          ['Max Speed / Accel', '700 mm/s · 40,000 mm/s²', '600 mm/s · 20,000 mm/s²', '500 mm/s (250 rec.) · 8,000 mm/s²'],
          ['Firmware', 'Open-source Vanilla Klipper', 'Proprietary (Orca-Flashforge ready)', 'Klipper'],
          ['Max Nozzle Temp', '300 °C', '280 °C', '300 °C'],
          ['Enclosure &amp; Air', 'Open frame (Optional enclosure kit)', 'Fully enclosed + HEPA &amp; Carbon filter', 'Open frame'],
        ],
        costTitle: 'Electricity, Nozzle Speed &amp; Print Cost Impact',
        costBody: 'Large open 420 × 420 mm heated beds (Neptune 4 Max) draw noticeably more wattage to maintain 60–80 °C than compact enclosed 220 mm chambers (AD5M Pro), increasing kWh electricity cost on 20-hour cosplay helmets. Meanwhile, Sovol SV08 pairs a 350 mm square plate with CoreXY 40,000 mm/s² acceleration so heavy functional parts finish hours sooner, keeping machine-hour depreciation low.',
        verdicts: [
          ['Choose Sovol SV08 if:', 'You want a huge 350 mm Voron-style CoreXY with open Klipper firmware and the fastest kinematic ceiling (700 mm/s, 40,000 mm/s²).'],
          ['Choose Flashforge AD5M Pro if:', 'You print indoors/classrooms and need an enclosed, HEPA-filtered, reliable plug-and-play CoreXY for PLA, PETG, and ABS under 220 mm.'],
          ['Choose ELEGOO Neptune 4 Max if:', 'Maximum 420 × 420 × 480 mm height and width for single-piece helmets, props, or architectural molds is non-negotiable.'],
        ],
        faq: [
          { soru: 'Which prints fastest in real multi-hour jobs: SV08, AD5M Pro, or Neptune 4 Max?', cevap: 'Both CoreXY machines (Sovol SV08 at 40,000 mm/s² and AD5M Pro at 20,000 mm/s²) maintain higher real speeds on tall parts than a heavy 420 mm bed-slinger like Neptune 4 Max.' },
          { soru: 'Can Flashforge AD5M Pro print ABS safely indoors?', cevap: 'Yes, its enclosed chamber and dual HEPA/activated-carbon filtration are specifically designed for cleaner indoor ABS/ASA printing.' },
        ],
      },
      fr: {
        title: 'Sovol SV08 vs Flashforge AD5M Pro vs ELEGOO Neptune 4 Max | Baski Hesap',
        desc: 'Comparatif Sovol SV08 (CoreXY 350 mm open-source 700 mm/s), Flashforge Adventurer 5M Pro (caisson HEPA 220 mm) et ELEGOO Neptune 4 Max (géante 420×420×480 mm).',
        crumb: 'SV08 vs AD5M Pro vs Neptune 4 Max',
        rozet: 'Grand Volume &amp; CoreXY · 2026',
        h1: 'Sovol SV08 vs Flashforge AD5M Pro vs ELEGOO Neptune 4 Max : <b>Le Bon Compromis</b>',
        alt: 'CoreXY Voron open-source 350 mm (SV08), caisson filtré HEPA prêt à imprimer (AD5M Pro) ou plateau géant 420×420×480 mm (Neptune 4 Max).',
        stats: ['350 / 220 / 420 mm', '700 / 600 / 500 mm/s', 'Klipper vs Caisson HEPA'],
        specTitle: 'Comparatif Technique Détaillé',
        headers: ['Critère', 'Sovol SV08', 'Flashforge AD5M Pro', 'ELEGOO Neptune 4 Max'],
        rows: [
          ['Volume d’impression', '350 × 350 × 345 mm', '220 × 220 × 220 mm', '420 × 420 × 480 mm'],
          ['Cinématique', 'CoreXY ouverte (architecture Voron)', 'CoreXY fermée', 'Cartésienne (lit mobile)'],
          ['Vitesse / Accél.', '700 mm/s · 40 000 mm/s²', '600 mm/s · 20 000 mm/s²', '500 mm/s (250 rec.) · 8 000 mm/s²'],
          ['Firmware', 'Klipper Vanilla Open Source', 'Propriétaire (Orca-Flashforge)', 'Klipper'],
          ['Temp. Buse Max', '300 °C', '280 °C', '300 °C'],
          ['Caisson &amp; Air', 'Ouverte (kit caisson en option)', 'Fermée + filtres HEPA &amp; Charbon', 'Ouverte'],
        ],
        costTitle: 'Consommation Électrique (0,25 €/kWh) &amp; Productivité',
        costBody: 'Maintenir un lit ouvert de 420 × 420 mm (Neptune 4 Max) à 60–80 °C pendant 24 h consomme sensiblement plus d’électricité qu’une chambre fermée compacte de 220 mm (AD5M Pro). La Sovol SV08 combine un grand plateau carré de 350 mm et une accélération CoreXY de 40 000 mm/s² pour réduire fortement la durée machine.',
        verdicts: [
          ['Choisir la Sovol SV08 si :', 'Vous voulez une grande CoreXY 350 mm inspirée Voron sous Klipper ouvert avec la plus forte accélération.'],
          ['Choisir la Flashforge AD5M Pro si :', 'Vous imprimez en intérieur/bureau et privilégiez un caisson fermé filtré HEPA sans bricolage.'],
          ['Choisir l’ELEGOO Neptune 4 Max si :', 'Le volume XXL 420 × 420 × 480 mm pour casques ou décors en une pièce est prioritaire.'],
        ],
        faq: [
          { soru: 'La Flashforge AD5M Pro convient-elle pour l’ABS en appartement ?', cevap: 'Oui, son enceinte fermée et sa filtration HEPA + charbon actif limitent odeurs et particules.' },
        ],
      },
      ja: {
        title: 'Sovol SV08 vs Flashforge AD5M Pro vs ELEGOO Neptune 4 Max 徹底比較 | Baski Hesap',
        desc: 'Voron系350mm CoreXYのSovol SV08（700mm/s）、HEPA密閉型Flashforge AD5M Pro、420mm超大型ELEGOO Neptune 4 Maxを比較。',
        crumb: 'SV08 vs AD5M Pro vs Neptune 4 Max',
        rozet: '大型・密閉・超高速FDM比較 · 2026',
        h1: 'Sovol SV08 vs Flashforge AD5M Pro vs ELEGOO Neptune 4 Max',
        alt: 'オープンソース350mm CoreXY（SV08）、HEPA密閉型220mm機（AD5M Pro）、420×420×480mm超大型ベッドスリンガー（Neptune 4 Max）の特徴と電気代比較。',
        stats: ['350 / 220 / 420 mm', '700 / 600 / 500 mm/s', 'Klipper vs HEPA密閉'],
        specTitle: '3機種スペック比較表',
        headers: ['比較項目', 'Sovol SV08', 'Flashforge AD5M Pro', 'ELEGOO Neptune 4 Max'],
        rows: [
          ['造形体積', '350 × 350 × 345 mm', '220 × 220 × 220 mm', '420 × 420 × 480 mm'],
          ['駆動方式', 'オープンCoreXY（Voron設計思想）', '密閉型CoreXY', 'ベッドスリンガー'],
          ['最大速度 / 加速度', '700 mm/s · 40,000 mm/s²', '600 mm/s · 20,000 mm/s²', '500 mm/s（推奨250）· 8,000 mm/s²'],
          ['ファームウェア', 'オープンKlipper', '独自（Orca-Flashforge対応）', 'Klipper'],
          ['ノズル上限温度', '300 °C', '280 °C', '300 °C'],
          ['エンクロージャ', 'オープン（別売エンクロージャ対応）', '完全密閉＋HEPA・活性炭フィルター', 'オープン'],
        ],
        costTitle: 'ベッドサイズと電気代・造形時間の違い',
        costBody: '420×420mmの大型加熱ベッド（Neptune 4 Max）は220mm密閉機（AD5M Pro）より保温時の消費電力が高くなりやすく、長時間の大型印刷では31円/kWh環境での電気代に差が出ます。Sovol SV08はCoreXYと40,000 mm/s²により大型造形でも印刷時間を短縮できます。',
        verdicts: [
          ['Sovol SV08が向く方:', '350mmの大画面でオープンKlipper調整と700mm/s級CoreXY速度を求める方。'],
          ['Flashforge AD5M Proが向く方:', '室内・教育現場でHEPA密閉型によりABS等も安全に手軽に出力したい方。'],
          ['ELEGOO Neptune 4 Maxが向く方:', 'ヘルメット等の超大型一体造形（420×420×480mm）が最優先の方。'],
        ],
        faq: [
          { soru: '室内でABSを印刷する場合どれが一番向いていますか？', cevap: '標準で完全密閉構造とHEPA＋活性炭フィルターを備えるFlashforge Adventurer 5M Proが最も適しています。' },
        ],
      },
      ru: {
        title: 'Sovol SV08 vs Flashforge AD5M Pro vs ELEGOO Neptune 4 Max | Baski Hesap',
        desc: 'Сравнение открытого CoreXY 350 мм Sovol SV08 (700 мм/с), закрытого Flashforge AD5M Pro с HEPA и гигантского ELEGOO Neptune 4 Max (420 мм).',
        crumb: 'SV08 vs AD5M Pro vs Neptune 4 Max',
        rozet: 'Большой стол, закрытая камера и Klipper · 2026',
        h1: 'Sovol SV08 vs Flashforge AD5M Pro vs ELEGOO Neptune 4 Max',
        alt: 'Открытый CoreXY в духе Voron (350 мм), тихая закрытая камера с HEPA (220 мм) или дрыгостол 420×420×480 мм — сравниваем скорость и расход энергии.',
        stats: ['350 / 220 / 420 мм', '700 / 600 / 500 мм/с', 'Klipper vs HEPA'],
        specTitle: 'Сравнительная таблица',
        headers: ['Параметр', 'Sovol SV08', 'Flashforge AD5M Pro', 'ELEGOO Neptune 4 Max'],
        rows: [
          ['Область печати', '350 × 350 × 345 мм', '220 × 220 × 220 мм', '420 × 420 × 480 мм'],
          ['Кинематика', 'Открытый CoreXY (Voron 2.4)', 'Закрытый CoreXY', 'Дрыгостол (Bedslinger)'],
          ['Скорость / Ускорение', '700 мм/с · 40 000 мм/с²', '600 мм/с · 20 000 мм/с²', '500 мм/с · 8 000 мм/с²'],
          ['Прошивка', 'Открытый Klipper', 'Фирменная (Orca-Flashforge)', 'Klipper'],
          ['Макс. сопло', '300 °C', '280 °C', '300 °C'],
          ['Камера', 'Открытая (корпус опционально)', 'Полностью закрытая + HEPA/уголь', 'Открытая'],
        ],
        costTitle: 'Энергопотребление и время печати',
        costBody: 'Огромный нагреваемый стол 420×420 мм (Neptune 4 Max) потребляет ощутимо больше электроэнергии на длинных задачах, чем закрытый 220-мм AD5M Pro. Sovol SV08 за счёт лёгкого портала CoreXY и ускорений до 40 000 мм/с² позволяет быстро печатать крупные детали.',
        verdicts: [
          ['Sovol SV08:', 'для тех, кто хочет 350 мм, открытый Klipper и максимальную скорость CoreXY.'],
          ['Flashforge AD5M Pro:', 'для квартиры или офиса с фильтрацией HEPA и печатью ABS/ASA из коробки.'],
          ['ELEGOO Neptune 4 Max:', 'когда критична цельная печать шлемов и реквизита до 420×420×480 мм.'],
        ],
        faq: [
          { soru: 'Какой из трёх лучше подходит для печати ABS дома?', cevap: 'Flashforge Adventurer 5M Pro — у него штатная закрытая камера и двойная фильтрация HEPA + угольный фильтр.' },
        ],
      },
      it: {
        title: 'Sovol SV08 vs Flashforge AD5M Pro vs ELEGOO Neptune 4 Max | Baski Hesap',
        desc: 'Confronto tra CoreXY open-source 350 mm Sovol SV08 (700 mm/s), Flashforge AD5M Pro chiusa con filtro HEPA ed ELEGOO Neptune 4 Max da 420 mm.',
        crumb: 'SV08 vs AD5M Pro vs Neptune 4 Max',
        rozet: 'Grande Formato, Camera Chiusa e Klipper · 2026',
        h1: 'Sovol SV08 vs Flashforge AD5M Pro vs ELEGOO Neptune 4 Max',
        alt: 'CoreXY ispirata a Voron (350 mm), camera chiusa silenziosa con HEPA (220 mm) o piatto gigante 420×420×480 mm — confrontiamo velocità e consumi.',
        stats: ['350 / 220 / 420 mm', '700 / 600 / 500 mm/s', 'Klipper vs HEPA'],
        specTitle: 'Tabella comparativa',
        headers: ['Parametro', 'Sovol SV08', 'Flashforge AD5M Pro', 'ELEGOO Neptune 4 Max'],
        rows: [
          ['Volume di stampa', '350 × 350 × 345 mm', '220 × 220 × 220 mm', '420 × 420 × 480 mm'],
          ['Cinematica', 'CoreXY aperta (Voron 2.4)', 'CoreXY chiusa', 'Piatto mobile (Bedslinger)'],
          ['Velocità / Accelerazione', '700 mm/s · 40.000 mm/s²', '600 mm/s · 20.000 mm/s²', '500 mm/s · 8.000 mm/s²'],
          ['Firmware', 'Klipper open-source', 'Proprietario (Orca-Flashforge)', 'Klipper'],
          ['Ugello max', '300 °C', '280 °C', '300 °C'],
          ['Camera', 'Aperta (kit chiusura opzionale)', 'Chiusa + filtro HEPA/carboni', 'Aperta'],
        ],
        costTitle: 'Consumo elettrico e tempi di stampa',
        costBody: 'Il piatto riscaldato da 420×420 mm della Neptune 4 Max consuma sensibilmente più energia elettrica rispetto alla compatta AD5M Pro da 220 mm. Sovol SV08 unisce un ampio volume da 350 mm alla cinematica CoreXY fino a 40.000 mm/s².',
        verdicts: [
          ['Sovol SV08:', 'ideale per chi cerca 350 mm, Klipper aperto e massima velocità CoreXY.'],
          ['Flashforge AD5M Pro:', 'perfetta in casa o ufficio grazie a camera chiusa e filtrazione HEPA pronta per ABS/ASA.'],
          ['ELEGOO Neptune 4 Max:', 'imbattibile per elmi, cosplay e grandi pezzi monolitici fino a 420×420×480 mm.'],
        ],
        faq: [
          { soru: 'Quale delle tre è più sicura per stampare ABS in casa?', cevap: 'Flashforge Adventurer 5M Pro, dotata di camera chiusa di serie e doppio filtro HEPA + carboni attivi.' },
        ],
      },
      cn: {
        title: 'Sovol SV08 vs 闪铸 Flashforge AD5M Pro vs 爱乐酷 ELEGOO Neptune 4 Max | Baski Hesap',
        desc: '对比 350mm 开源 Voron 架构 Sovol SV08（700 mm/s）、闪铸 AD5M Pro 封闭 HEPA 过滤机型与 ELEGOO Neptune 4 Max 420mm 巨型平台。',
        crumb: 'SV08 vs AD5M Pro vs Neptune 4 Max',
        rozet: '大尺寸、封闭式与 Klipper 横评 · 2026',
        h1: 'Sovol SV08 vs Flashforge AD5M Pro vs ELEGOO Neptune 4 Max',
        alt: '开源 Voron 风格 CoreXY（350 mm）、家用静音 HEPA 封箱（220 mm）或 420×420×480 mm 巨型热床 — 速度与电费全对比。',
        stats: ['350 / 220 / 420 mm', '700 / 600 / 500 mm/s', '开源 Klipper vs HEPA 过滤'],
        specTitle: '参数对比表',
        headers: ['参数项目', 'Sovol SV08', 'Flashforge AD5M Pro', 'ELEGOO Neptune 4 Max'],
        rows: [
          ['成型尺寸', '350 × 350 × 345 mm', '220 × 220 × 220 mm', '420 × 420 × 480 mm'],
          ['运动结构', '开放式 CoreXY（Voron 2.4 架构）', '封闭式 CoreXY', '龙门式（热床前后移动）'],
          ['速度 / 加速度', '700 mm/s · 40,000 mm/s²', '600 mm/s · 20,000 mm/s²', '500 mm/s · 8,000 mm/s²'],
          ['固件系统', '开源 Klipper', '官方固件（支持 Orca-Flashforge）', 'Klipper'],
          ['最高喷嘴温度', '300 °C', '280 °C', '300 °C'],
          ['机箱结构', '开放式（可选封箱套件）', '全封闭 + HEPA/活性炭双过滤', '开放式'],
        ],
        costTitle: '功耗电费与整件成型效率',
        costBody: 'Neptune 4 Max 的 420×420 mm 大热床持续加热功耗明显高于 220 mm 的 AD5M Pro。Sovol SV08 则凭借 350 mm CoreXY 与 40,000 mm/s² 加速度在大件快速打印中兼顾效率。',
        verdicts: [
          ['Sovol SV08：', '适合折腾党与追求 350mm 开源 Klipper 高速 CoreXY 的创客。'],
          ['Flashforge AD5M Pro：', '自带封箱与 HEPA 过滤，适合卧室、书房及 ABS/ASA 打印。'],
          ['ELEGOO Neptune 4 Max：', '头盔、Cosplay 道具及 420×420×480 mm 一体大件首选。'],
        ],
        faq: [
          { soru: '三款机型中哪款最适合在室内打印 ABS？', cevap: '闪铸 Adventurer 5M Pro 原厂自带封闭机箱以及 HEPA + 活性炭双层过滤系统，室内安全性最好。' },
        ],
      },
    },
  },
];

function modelKartHtml(m, kod, tumUrunler, tabanUrl) {
  const ui = UI_KOPYA[kod];
  const canli = Array.isArray(tumUrunler)
    ? tumUrunler.find(u => u && Number(u.enUcuzFiyat) > 0 && m.regex.test(`${u.ad} ${u.slug} ${u.sorgu}`))
    : null;
  const bolge = m.bolge[kod] || m.bolge.en;
  const affUrl = afiliyeLink(bolge.site, bolge.url);
  const aramaHref = `/${kod}?url=${encodeURIComponent(m.sorgu)}`;

  const fiyatSatir = canli
    ? `<div class="seo-mini-fiyat">${formatPara(canli.enUcuzFiyat, canli.paraBirimi)}</div>
       <div class="seo-mini-alt">${htmlKacis(ui.liveBadge)} ${htmlKacis(canli.enUcuzSite || m.marka)}</div>`
    : `<div class="seo-mini-fiyat" style="font-size:16px">${htmlKacis(m.marka)} ${htmlKacis(ui.officialStore)}</div>
       <div class="seo-mini-alt">${htmlKacis(m.sorgu)}</div>`;

  const detayBtn = canli?.yol
    ? `<a class="seo-cta ikincil" style="padding:8px 12px;font-size:13px" href="${htmlKacis(canli.yol)}">${htmlKacis(ui.liveSearch)}</a>`
    : `<a class="seo-cta ikincil" style="padding:8px 12px;font-size:13px" href="${htmlKacis(aramaHref)}" rel="nofollow">${htmlKacis(ui.liveSearch)}</a>`;

  return `<div class="seo-mini-kart" style="gap:10px">
    <div class="seo-mini-ad">${htmlKacis(m.ad)}</div>
    ${fiyatSatir}
    <div class="seo-butonlar" style="margin-top:auto">
      <a class="seo-cta" style="padding:8px 14px;font-size:13px" href="${htmlKacis(affUrl)}" target="_blank" rel="noopener sponsored nofollow" data-afiliye-site="${htmlKacis(bolge.site)}">${htmlKacis(m.etiket[kod] || m.etiket.en)}</a>
      ${detayBtn}
    </div>
  </div>`;
}

function duelloHtmlOlustur(duello, dil = 'en', tabanUrl = '', tumUrunler = []) {
  const kod = ['fr', 'ja', 'ru', 'it', 'cn'].includes(dil) ? dil : 'en';
  const t = duello.diller[kod];
  const ui = UI_KOPYA[kod];
  const canonicalUrl = `${tabanUrl}${duello.yollar[kod]}`;
  const alternates = { ...duello.yollar, 'x-default': duello.yollar.en };
  const guidesIndex = GLOBAL_REHBER_YOLLARI[kod];
  const malYol = MALIYET_YOLLARI[kod];

  const faqHtml = t.faq.length ? `<section class="seo-kart">
    <h2 style="margin-top:0">${htmlKacis(ui.faqTitle)}</h2>
    ${t.faq.map((q, i) => `<details class="seo-sss-oge"${i === 0 ? ' open' : ''}>
      <summary>${htmlKacis(q.soru)}</summary>
      <p>${htmlKacis(q.cevap)}</p>
    </details>`).join('')}
  </section>` : '';

  const faqJsonLd = t.faq.length ? {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: t.faq.map(q => ({
      '@type': 'Question',
      name: q.soru,
      acceptedAnswer: { '@type': 'Answer', text: q.cevap },
    })),
  } : null;

  return sayfaIskeleti({
    title: t.title,
    description: t.desc,
    canonicalUrl,
    ogImage: `${tabanUrl}/og-gorsel.png`,
    ogType: 'article',
    aktifNav: 'rehber',
    dil: kod,
    dilYolHaritasi: alternates,
    jsonLdList: [
      {
        '@context': 'https://schema.org',
        '@type': 'TechArticle',
        headline: t.title.replace(/ \| Baski Hesap$/, ''),
        description: t.desc,
        inLanguage: kod === 'cn' ? 'zh-CN' : kod,
        mainEntityOfPage: canonicalUrl,
        dateModified: new Date().toISOString().slice(0, 10),
        speakable: { '@type': 'SpeakableSpecification', cssSelector: ['h1', '.geo-ozet'] },
        author: { '@type': 'Organization', name: 'Baskı Hesap' },
        publisher: { '@type': 'Organization', name: 'Baskı Hesap' },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: ui.home, item: `${tabanUrl}/${kod}` },
          { '@type': 'ListItem', position: 2, name: ui.guides, item: `${tabanUrl}${guidesIndex}` },
          { '@type': 'ListItem', position: 3, name: t.crumb, item: canonicalUrl },
        ],
      },
      ...(faqJsonLd ? [faqJsonLd] : []),
    ],
    govdeHtml: `
      <nav class="seo-yol"><a href="/${kod}">${htmlKacis(ui.home)}</a> › <a href="${htmlKacis(guidesIndex)}">${htmlKacis(ui.guides)}</a> › <span>${htmlKacis(t.crumb)}</span></nav>
      <section class="hero seo-hero">
        <div class="hero-ic">
          <span class="hero-rozet">${t.rozet}</span>
          <h1>${t.h1}</h1>
          <p>${htmlKacis(t.alt)}</p>
          <div class="hero-istatistik">${t.stats.map(s => `<span>${htmlKacis(s)}</span>`).join('')}</div>
        </div>
      </section>
      <section class="seo-kart">
        <div class="seo-fiyat-kutu geo-ozet" style="margin-bottom:14px">
          <div><b>${kod === 'fr' ? 'Réponse rapide' : (kod === 'ja' ? '要点まとめ' : (kod === 'ru' ? 'Краткий вывод' : (kod === 'it' ? 'Risposta rapida' : (kod === 'cn' ? '核心结论' : 'Quick Answer'))))} (${new Date().toISOString().slice(0, 10)}):</b> ${htmlKacis(t.alt)}</div>
        </div>
        <div class="seo-izgara" style="grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:14px">
          ${duello.modeller.map(m => modelKartHtml(m, kod, tumUrunler, tabanUrl)).join('')}
        </div>
        <div class="seo-butonlar" style="margin-top:14px">
          <a class="seo-cta ikincil" href="${htmlKacis(malYol)}">${htmlKacis(ui.calcBtn)}</a>
          <a class="seo-cta ikincil" href="${htmlKacis(guidesIndex)}">${htmlKacis(ui.allGuides)}</a>
        </div>
      </section>
      <section class="seo-kart">
        <h2 style="margin-top:0">${htmlKacis(t.specTitle)}</h2>
        <div style="overflow-x:auto">
          <table class="seo-tablo">
            <thead><tr>${t.headers.map(h => `<th>${htmlKacis(h)}</th>`).join('')}</tr></thead>
            <tbody>${t.rows.map(cols => `<tr>${cols.map((c, idx) => `<td>${idx === 0 ? `<b>${c}</b>` : c}</td>`).join('')}</tr>`).join('')}</tbody>
          </table>
        </div>
      </section>
      <section class="seo-kart">
        <h2 style="margin-top:0">${t.costTitle}</h2>
        <p style="margin:0;line-height:1.65">${htmlKacis(t.costBody)}</p>
      </section>
      <section class="seo-kart">
        <h2 style="margin-top:0">${htmlKacis(ui.verdictTitle)}</h2>
        <div class="seo-izgara" style="grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px">
          ${t.verdicts.map(([baslik, aciklama]) => `<div class="seo-mini-kart">
            <div class="seo-mini-ad">${htmlKacis(baslik)}</div>
            <div class="seo-mini-alt" style="font-size:13px;line-height:1.55">${htmlKacis(aciklama)}</div>
          </div>`).join('')}
        </div>
      </section>
      ${faqHtml}`,
  });
}

const ROTA_HARITASI = (() => {
  const m = new Map();
  for (const d of DUELLOLAR) {
    for (const [dil, yol] of Object.entries(d.yollar)) {
      m.set(yol, { id: d.id, dil, duello: d });
    }
  }
  return m;
})();

export const GLOBAL_DUELLO_TUM_YOLLAR = [...ROTA_HARITASI.keys()];

export function globalDuelloBul(yol) {
  const temiz = String(yol || '').replace(/\/+$/, '').toLowerCase();
  const kayit = ROTA_HARITASI.get(temiz);
  if (!kayit) return null;
  return {
    id: kayit.id,
    dil: kayit.dil,
    olustur: (tabanUrl = '', tumUrunler = []) => duelloHtmlOlustur(kayit.duello, kayit.dil, tabanUrl, tumUrunler),
  };
}

export function globalDuelloAlternatifHaritasi() {
  const out = {};
  for (const d of DUELLOLAR) {
    const alternates = { ...d.yollar, 'x-default': d.yollar.en };
    for (const yol of Object.values(d.yollar)) {
      out[yol] = alternates;
    }
  }
  return out;
}

export function globalDuelloSitemapKayitlari(dil = null) {
  const bugun = new Date().toISOString().slice(0, 10);
  const liste = [];
  for (const d of DUELLOLAR) {
    const alternates = { ...d.yollar, 'x-default': d.yollar.en };
    for (const [lang, yol] of Object.entries(d.yollar)) {
      liste.push({ dil: lang, yol, oncelik: '0.85', siklik: 'weekly', lastmod: bugun, alternates });
    }
  }
  if (!dil) return liste;
  return liste.filter(x => x.dil === dil);
}
