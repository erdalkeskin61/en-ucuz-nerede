/**
 * Filament Renk & Doku Eşleştirici — Çok Dilli SSR Sayfası (TR / EN / FR / JA)
 * Rotalar:
 *   TR: /renk-eslestirici
 *   EN: /en/color-matcher
 *   FR: /fr/nuancier-filament
 *   JA: /ja/color-matcher
 */
import { sayfaIskeleti, htmlKacis, navYollariGetir } from './seoSayfalar.js';
import {
  HAZIR_ATOLYE_PALETI,
  filamentRenkEslestir,
  hexNormalize,
} from './renkEslestirici.js';
import { dilParaFormati } from './i18n/index.js';

export const RENK_ESLESTIRICI_YOLLARI = Object.freeze({
  tr: '/renk-eslestirici',
  en: '/en/color-matcher',
  fr: '/fr/nuancier-filament',
  ja: '/ja/color-matcher',
  ru: '/ru/color-matcher',
  it: '/it/color-matcher',
  cn: '/cn/color-matcher',
  'x-default': '/en/color-matcher',
});

const PAZAR_DIL_HARITASI = Object.freeze({
  tr: 'tr',
  en: 'us',
  fr: 'eu',
  ja: 'jp',
  ru: 'ru',
  it: 'it',
  cn: 'cn',
});

const METIN = Object.freeze({
  tr: {
    navAd: 'Renk Bulucu',
    title: 'Filament Renk & Doku Eşleştirici (Fotoğraftan & Paletten) — Baskı Hesap',
    desc: 'Referans fotoğraftan damlalıkla veya atölye paletinden renk ve doku (PLA, PETG, Matte, Silk) seçin; stoktaki en yakın renkli filamentleri kargo dahil en ucuzdan sıralayın.',
    ekmek: 'Renk & Doku Eşleştirici',
    ustEtiket: 'CIE Lab Algısal Renk Eşleştirme · AMS Çok Renkli Palet',
    h1: 'Filament Renk ve Doku Eşleştirici',
    altBaslik: 'Atölye paletinden bir ton seçin veya figür fotoğrafı yükleyip damlalıkla dokunun. Mağazalarda stokta olan en yakın filamentler kargo dahil toplam fiyata göre sıralanır.',
    geoOzet: (havuzSayi, magazaSayi) => `Baskı Hesap Renk & Doku Eşleştirici, ${magazaSayi} mağazadaki ${havuzSayi} stoklu filament makarasını CIE Lab (CIEDE2000 ΔE) algısal renk mesafesiyle tarar; seçilen HEX rengine ve yüzey dokusuna (Matte, Silk, Standart, Mermer/Ahşap) en yakın makaraları kargo dahil en düşük toplam fiyata göre listeler.`,
    seciliRenkBaslik: 'Hedef Renk & Makara Önizleme',
    hexEtiket: 'HEX kodu',
    renkSeciciAria: 'Özel renk seç',
    yakinTonEtiket: 'En yakın kalibre ton',
    fotoBaslik: 'Fotoğraftan Damlalık',
    fotoIpucu: 'Görsel sürükleyin, seçin veya Ctrl+V ile yapıştırın',
    fotoButon: 'Görsel Yükle',
    fotoTemizle: 'Görseli Kaldır',
    fotoNot: 'Görsel sunucuya gönderilmez; renk analizi tamamen tarayıcınızda yapılır.',
    fotoBaskinEtiket: 'Görseldeki baskın tonlar',
    paletBaslik: 'Atölye & Figür Paleti',
    malzemeBaslik: 'Malzeme',
    dokuBaslik: 'Yüzey Dokusu',
    siralamaBaslik: 'Sıralama',
    siralamaFiyat: 'Kargo Dahil En Ucuz',
    siralamaTon: 'En Yakın Ton (ΔE)',
    malzemeler: [
      { kod: 'tumu', ad: 'Tümü' },
      { kod: 'pla', ad: 'PLA / PLA+' },
      { kod: 'petg', ad: 'PETG' },
      { kod: 'abs_asa', ad: 'ABS / ASA' },
      { kod: 'tpu', ad: 'TPU Esnek' },
    ],
    dokular: [
      { kod: 'tumu', ad: 'Tüm Dokular' },
      { kod: 'matte', ad: 'Matte (Mat)' },
      { kod: 'silk', ad: 'Silk (İpek)' },
      { kod: 'standart', ad: 'Standart' },
      { kod: 'marble_wood', ad: 'Mermer / Ahşap' },
      { kod: 'translucent', ad: 'Şeffaf' },
      { kod: 'cf_glow', ad: 'CF / Simli / Glow' },
    ],
    amsBaslik: '4’lü AMS / Çok Renkli Baskı Paleti',
    amsAciklama: 'Figür veya çok renkli baskı için 4 slota farklı renkler sabitleyin; her slot en ucuz stoklu makarayla eşleşir.',
    amsSlotBos: 'Aktif rengi sabitle',
    amsSepeteAktar: 'Paleti Akıllı Sepete Aktar',
    amsTemizle: 'Sıfırla',
    amsToplamEtiket: 'Tahmini toplam',
    sonucBaslik: 'Stoktaki En Yakın Filamentler',
    sonucSayac: (adet, magaza) => `${adet} stoklu makara · ${magaza} mağaza`,
    dokuGevsetildiNot: 'Seçilen yüzey dokusunda stok bulunamadığı için diğer dokulardaki en yakın renkler gösteriliyor.',
    bosDurum: 'Bu renk ve malzeme filtresinde hazır katalog kaydı bulunamadı.',
    canliAraBtn: '60+ Mağazada Canlı Fiyat Tara',
    paylasBtn: 'Rengi Kopyala',
    paylasildi: 'Bağlantı kopyalandı',
    amsSabitleBtn: 'AMS’ye Sabitle',
    sepeteEkleBtn: 'Sepete Ekle',
    sepeteEklendi: 'Sepete eklendi',
    magazayaGit: 'Mağazaya Git',
    kargoDahilEtiket: 'kargo dahil',
    ucretsizKargo: 'Ücretsiz kargo',
    tamTonRozet: 'Tam ton',
    yakinTonRozet: 'Yakın ton',
    komsuTonRozet: 'Komşu ton',
    kuponEtiket: 'Kod',
    sssBaslik: 'Sık Sorulan Sorular',
    sss: [
      {
        s: 'Fotoğraftan filament rengi eşleştirme nasıl çalışır?',
        c: 'Yüklediğiniz referans görsel tarayıcınızda işlenir; dokunduğunuz noktanın 5×5 piksel ortalaması alınıp CIE L*a*b* (CIEDE2000 ΔE) algısal renk uzayına çevrilir ve mağazalarda stokta olan gerçek filament tonlarıyla karşılaştırılır.',
      },
      {
        s: 'Sıralamada kargo ücreti hesaba katılıyor mu?',
        c: 'Evet. Her mağazanın ücretsiz kargo alt limiti ve kargo ücreti ürün fiyatına eklenerek kasada ödeyeceğiniz net toplam tutara göre en ucuzdan sıralama yapılır.',
      },
      {
        s: '4’lü AMS paleti ne işe yarar?',
        c: 'Çok renkli (Bambu Lab AMS, Creality CFS, Anycubic ACE) veya parçalı figür baskılarında 4 farklı rengi slotlara sabitleyip tek tıkla Akıllı Sepet’e aktararak mağaza kargo eşiklerini birleştirmenizi sağlar.',
      },
    ],
  },
  en: {
    navAd: 'Color Matcher',
    title: '3D Filament Color & Finish Matcher (Photo Eyedropper & Swatches) — Baski Hesap',
    desc: 'Pick a shade from our calibrated workshop palette or sample any pixel from a reference photo. Compare the closest in-stock PLA, PETG, Matte, and Silk filaments sorted by lowest shipping-included price.',
    ekmek: 'Filament Color Matcher',
    ustEtiket: 'CIE Lab Perceptual Color Engine · 4-Slot AMS Palette',
    h1: 'Filament Color & Finish Matcher',
    altBaslik: 'Select a calibrated shade or drop a reference photo to sample colors with the eyedropper. In-stock spools across verified stores are ranked by perceptual closeness and total checkout price.',
    geoOzet: (havuzSayi, magazaSayi) => `Baski Hesap Filament Color Matcher indexes ${havuzSayi} in-stock filament spools across ${magazaSayi} stores using CIEDE2000 (ΔE) perceptual color distance, ranking the closest PLA, PETG, Matte, Silk, and Wood/Marble spools by shipping-included checkout price.`,
    seciliRenkBaslik: 'Target Color & Spool Preview',
    hexEtiket: 'HEX code',
    renkSeciciAria: 'Choose custom color',
    yakinTonEtiket: 'Closest calibrated shade',
    fotoBaslik: 'Photo Eyedropper',
    fotoIpucu: 'Drop an image, browse, or paste with Ctrl+V',
    fotoButon: 'Load Image',
    fotoTemizle: 'Remove Image',
    fotoNot: 'Images stay in your browser; pixel sampling runs locally on your device.',
    fotoBaskinEtiket: 'Dominant colors in photo',
    paletBaslik: 'Workshop & Figure Swatches',
    malzemeBaslik: 'Material',
    dokuBaslik: 'Surface Finish',
    siralamaBaslik: 'Sort by',
    siralamaFiyat: 'Lowest Total Price',
    siralamaTon: 'Closest Shade (ΔE)',
    malzemeler: [
      { kod: 'tumu', ad: 'All' },
      { kod: 'pla', ad: 'PLA / PLA+' },
      { kod: 'petg', ad: 'PETG' },
      { kod: 'abs_asa', ad: 'ABS / ASA' },
      { kod: 'tpu', ad: 'TPU Flex' },
    ],
    dokular: [
      { kod: 'tumu', ad: 'All Finishes' },
      { kod: 'matte', ad: 'Matte' },
      { kod: 'silk', ad: 'Silk / Metallic' },
      { kod: 'standart', ad: 'Standard' },
      { kod: 'marble_wood', ad: 'Marble / Wood' },
      { kod: 'translucent', ad: 'Translucent' },
      { kod: 'cf_glow', ad: 'CF / Glitter / Glow' },
    ],
    amsBaslik: '4-Spool AMS / Multi-Color Palette',
    amsAciklama: 'Pin up to 4 shades for multi-color or figure prints; each slot pairs with the lowest-priced in-stock spool.',
    amsSlotBos: 'Pin active color',
    amsSepeteAktar: 'Send Palette to Smart Cart',
    amsTemizle: 'Clear',
    amsToplamEtiket: 'Est. total',
    sonucBaslik: 'Closest In-Stock Filaments',
    sonucSayac: (adet, magaza) => `${adet} in-stock spools · ${magaza} stores`,
    dokuGevsetildiNot: 'No in-stock spool matched the exact surface finish; showing closest shades across all finishes.',
    bosDurum: 'No cached catalog spools matched this shade and material filter.',
    canliAraBtn: 'Run Live Scan Across Stores',
    paylasBtn: 'Copy Color Link',
    paylasildi: 'Link copied',
    amsSabitleBtn: 'Pin to AMS',
    sepeteEkleBtn: 'Add to Cart',
    sepeteEklendi: 'Added to cart',
    magazayaGit: 'Visit Store',
    kargoDahilEtiket: 'incl. shipping',
    ucretsizKargo: 'Free shipping',
    tamTonRozet: 'Exact shade',
    yakinTonRozet: 'Close shade',
    komsuTonRozet: 'Similar family',
    kuponEtiket: 'Code',
    sssBaslik: 'Frequently Asked Questions',
    sss: [
      {
        s: 'How does photo filament color matching work?',
        c: 'Your reference photo is rendered locally on an HTML5 canvas. Clicking any point averages a 5×5 pixel neighborhood, converts sRGB to CIE L*a*b*, and computes CIEDE2000 (ΔE) perceptual distance against calibrated filament shades in stock.',
      },
      {
        s: 'Do rankings include shipping costs?',
        c: 'Yes. Store shipping rates and free-shipping thresholds are factored into every listing so spools are ranked by real checkout price.',
      },
      {
        s: 'How does the 4-spool AMS palette work?',
        c: 'You can sample up to four colors from a figure or multi-color model, pin each to slots A1–A4, and transfer all four spools into Smart Cart to optimize combined store shipping.',
      },
    ],
  },
  fr: {
    navAd: 'Nuancier',
    title: 'Nuancier & Comparateur de Couleurs Filament 3D (Photo & Palette) — Baski Hesap',
    desc: 'Choisissez une teinte ou prélevez une couleur sur une photo de référence. Trouvez les filaments PLA, PETG, Mat et Soie les plus proches en stock, triés par prix livré.',
    ekmek: 'Nuancier Filament 3D',
    ustEtiket: 'Couleur Perceptuelle CIE Lab · Palette Multi-Couleurs AMS',
    h1: 'Nuancier et Sélecteur de Texture Filament',
    altBaslik: 'Sélectionnez une teinte d’atelier ou importez une photo pour prélever une couleur à la pipette. Les bobines en stock sont classées par proximité de teinte et prix livraison incluse.',
    geoOzet: (havuzSayi, magazaSayi) => `Le nuancier Baski Hesap analyse ${havuzSayi} bobines en stock chez ${magazaSayi} boutiques européennes via la distance perceptuelle CIEDE2000 (ΔE) et trie les filaments PLA, PETG, Mat et Soie par prix total livré.`,
    seciliRenkBaslik: 'Teinte Cible & Aperçu Bobine',
    hexEtiket: 'Code HEX',
    renkSeciciAria: 'Choisir une couleur',
    yakinTonEtiket: 'Teinte calibrée proche',
    fotoBaslik: 'Pipette sur Photo',
    fotoIpucu: 'Glissez une image, choisissez un fichier ou collez (Ctrl+V)',
    fotoButon: 'Charger une Image',
    fotoTemizle: 'Retirer',
    fotoNot: 'L’image reste dans votre navigateur; aucun fichier n’est envoyé au serveur.',
    fotoBaskinEtiket: 'Teintes dominantes détectées',
    paletBaslik: 'Palette Atelier & Figurines',
    malzemeBaslik: 'Matériau',
    dokuBaslik: 'Finition / Texture',
    siralamaBaslik: 'Trier par',
    siralamaFiyat: 'Moins cher livré',
    siralamaTon: 'Teinte la plus proche (ΔE)',
    malzemeler: [
      { kod: 'tumu', ad: 'Tous' },
      { kod: 'pla', ad: 'PLA / PLA+' },
      { kod: 'petg', ad: 'PETG' },
      { kod: 'abs_asa', ad: 'ABS / ASA' },
      { kod: 'tpu', ad: 'TPU Souple' },
    ],
    dokular: [
      { kod: 'tumu', ad: 'Toutes finitions' },
      { kod: 'matte', ad: 'Mat (Matte)' },
      { kod: 'silk', ad: 'Soie (Silk)' },
      { kod: 'standart', ad: 'Standard' },
      { kod: 'marble_wood', ad: 'Marbre / Bois' },
      { kod: 'translucent', ad: 'Transparent' },
      { kod: 'cf_glow', ad: 'CF / Pailleté / Glow' },
    ],
    amsBaslik: 'Palette AMS 4 Bobines',
    amsAciklama: 'Épinglez jusqu’à 4 couleurs pour vos impressions multi-couleurs et transférez-les au Panier Futé.',
    amsSlotBos: 'Épingler la couleur',
    amsSepeteAktar: 'Envoyer au Panier Futé',
    amsTemizle: 'Effacer',
    amsToplamEtiket: 'Total estimé',
    sonucBaslik: 'Bobines en Stock les Plus Proches',
    sonucSayac: (adet, magaza) => `${adet} bobines en stock · ${magaza} boutiques`,
    dokuGevsetildiNot: 'Aucune bobine en stock dans cette finition exacte; affichage des teintes proches toutes finitions confondues.',
    bosDurum: 'Aucune bobine trouvée dans le catalogue pour ce filtre.',
    canliAraBtn: 'Lancer un Scan en Direct',
    paylasBtn: 'Copier le Lien',
    paylasildi: 'Lien copié',
    amsSabitleBtn: 'Épingler AMS',
    sepeteEkleBtn: 'Au Panier',
    sepeteEklendi: 'Ajouté au panier',
    magazayaGit: 'Voir l’offre',
    kargoDahilEtiket: 'livraison incl.',
    ucretsizKargo: 'Livraison gratuite',
    tamTonRozet: 'Teinte exacte',
    yakinTonRozet: 'Teinte proche',
    komsuTonRozet: 'Famille proche',
    kuponEtiket: 'Code',
    sssBaslik: 'Questions Fréquentes',
    sss: [
      {
        s: 'Comment fonctionne la pipette photo pour filaments 3D ?',
        c: 'Votre image est lue localement dans le navigateur. Chaque clic calcule la moyenne 5×5 pixels et compare la teinte en espace CIE Lab (CIEDE2000) aux bobines réellement en stock.',
      },
      {
        s: 'Les frais de livraison sont-ils inclus dans le classement ?',
        c: 'Oui, le coût de port et le seuil de livraison gratuite de chaque marchand sont intégrés au prix total affiché.',
      },
      {
        s: 'À quoi sert la palette AMS 4 bobines ?',
        c: 'Elle permet d’épingler jusqu’à 4 couleurs (Bambu Lab AMS, Creality CFS, Anycubic ACE) et de les envoyer en un clic vers le Panier Futé pour optimiser les frais de port.',
      },
    ],
  },
  ja: {
    navAd: '色合わせ',
    title: '3Dフィラメント色・質感マッチャー（写真スポイト＆カラーパレット）— Baski Hesap',
    desc: '参考写真のスポイト抽出またはパレットから色と質感（PLA・PETG・マット・シルク）を選択。在庫ありの最寄り色フィラメントを送料込み最安値順で比較できます。',
    ekmek: 'フィラメント色・質感マッチャー',
    ustEtiket: 'CIE Lab 知覚色差エンジン · 4スプールAMSパレット',
    h1: 'フィラメント色・質感マッチャー',
    altBaslik: 'パレットから色を選ぶか、フィギュア・模型の写真を読み込んでスポイトで色を抽出。在庫のある近い色のスプールを送料込み総額順で並べ替えます。',
    geoOzet: (havuzSayi, magazaSayi) => `Baski Hesap 色・質感マッチャーは ${magazaSayi} 店舗・${havuzSayi} 個の在庫フィラメントを CIEDE2000 (ΔE) 色差で照合し、PLA・PETG・マット・シルク等の最寄りスプールを送料込み最安値順に表示します。`,
    seciliRenkBaslik: 'ターゲット色＆スプールプレビュー',
    hexEtiket: 'HEXコード',
    renkSeciciAria: 'カスタム色を選択',
    yakinTonEtiket: '最も近い基準色',
    fotoBaslik: '写真からスポイト抽出',
    fotoIpucu: '画像をドロップ、選択、または Ctrl+V で貼り付け',
    fotoButon: '画像を選択',
    fotoTemizle: 'クリア',
    fotoNot: '画像はブラウザ内でのみ処理され、サーバーへ送信されません。',
    fotoBaskinEtiket: '写真の主要カラー',
    paletBaslik: 'ワークショップ＆フィギュア定番色',
    malzemeBaslik: '素材',
    dokuBaslik: '表面仕上げ（質感）',
    siralamaBaslik: '並び替え',
    siralamaFiyat: '送料込み最安値',
    siralamaTon: '色の近さ順 (ΔE)',
    malzemeler: [
      { kod: 'tumu', ad: 'すべて' },
      { kod: 'pla', ad: 'PLA / PLA+' },
      { kod: 'petg', ad: 'PETG' },
      { kod: 'abs_asa', ad: 'ABS / ASA' },
      { kod: 'tpu', ad: 'TPU 軟質' },
    ],
    dokular: [
      { kod: 'tumu', ad: 'すべての質感' },
      { kod: 'matte', ad: 'マット (Matte)' },
      { kod: 'silk', ad: 'シルク / メタリック' },
      { kod: 'standart', ad: 'スタンダード' },
      { kod: 'marble_wood', ad: 'マーブル / 木目' },
      { kod: 'translucent', ad: 'クリア / 半透明' },
      { kod: 'cf_glow', ad: 'CF / ラメ / 蓄光' },
    ],
    amsBaslik: '4スプール AMS / マルチカラーパレット',
    amsAciklama: 'マルチカラー造形用に最大4色をピン留めし、スマートカートへ一括転送できます。',
    amsSlotBos: '現在の色を固定',
    amsSepeteAktar: 'スマートカートへ送る',
    amsTemizle: 'リセット',
    amsToplamEtiket: '概算合計',
    sonucBaslik: '在庫ありの最寄り色フィラメント',
    sonucSayac: (adet, magaza) => `在庫 ${adet} 件 · ${magaza} 店舗`,
    dokuGevsetildiNot: '選択した質感の在庫がないため、全質感から近い色を表示しています。',
    bosDurum: 'この色・素材条件に一致するカタログ在庫が見つかりませんでした。',
    canliAraBtn: '全店舗をリアルタイム検索',
    paylasBtn: '色リンクをコピー',
    paylasildi: 'コピーしました',
    amsSabitleBtn: 'AMSに固定',
    sepeteEkleBtn: 'カートに追加',
    sepeteEklendi: '追加しました',
    magazayaGit: 'ショップへ',
    kargoDahilEtiket: '送料込み',
    ucretsizKargo: '送料無料',
    tamTonRozet: '一致トーン',
    yakinTonRozet: '近似トーン',
    komsuTonRozet: '同系色',
    kuponEtiket: 'コード',
    sssBaslik: 'よくある質問',
    sss: [
      {
        s: '写真からのフィラメント色合わせの仕組みは？',
        c: '画像はブラウザ内のCanvasで処理され、タップ位置の5×5ピクセル平均色をCIE Lab空間（CIEDE2000 ΔE）に変換して在庫スプールと照合します。',
      },
      {
        s: '送料は価格順位に含まれますか？',
        c: 'はい。各ショップの送料および送料無料ラインを加味した支払い総額で比較します。',
      },
      {
        s: '4スプールAMSパレットとは何ですか？',
        c: 'マルチカラー造形（Bambu Lab AMS、Creality CFS、Anycubic ACE等）向けに最大4色をピン留めし、ワンクリックでスマートカートへ送って送料を最適化できる機能です。',
      },
    ],
  },
  ru: {
    navAd: 'Подбор цвета',
    title: 'Подбор цвета и текстуры филамента (по фото и палитре) — Baski Hesap',
    desc: 'Выберите оттенок из палитры или возьмите цвет пипеткой с фото. Поиск ближайших по оттенку катушек PLA, PETG, Matte и Silk в наличии с сортировкой по итоговой цене в рублях.',
    ekmek: 'Подбор цвета филамента',
    ustEtiket: 'Точность CIE Lab (CIEDE2000) · Палитра AMS на 4 катушки',
    h1: 'Подбор цвета и текстуры филамента',
    altBaslik: 'Выберите оттенок из палитры или загрузите референс-фото и коснитесь пипеткой. Покажем ближайшие по цвету катушки в наличии по лучшей цене с доставкой.',
    geoOzet: (havuzSayi, magazaSayi) => `Инструмент подбора цвета Baski Hesap сопоставляет ${havuzSayi} катушек в наличии в ${magazaSayi} магазинах по перцептивной метрике CIEDE2000 (ΔE) и ранжирует PLA, PETG, Matte и Silk по реальной цене с доставкой.`,
    seciliRenkBaslik: 'Целевой оттенок и превью катушки',
    hexEtiket: 'HEX-код',
    renkSeciciAria: 'Выбрать цвет',
    yakinTonEtiket: 'Ближайший калиброванный оттенок',
    fotoBaslik: 'Пипетка по фото',
    fotoIpucu: 'Перетащите фото, выберите файл или вставьте (Ctrl+V)',
    fotoButon: 'Загрузить фото',
    fotoTemizle: 'Очистить',
    fotoNot: 'Фотография обрабатывается локально в браузере и никуда не отправляется.',
    fotoBaskinEtiket: 'Основные цвета на фото',
    paletBaslik: 'Палитра для фигурок и мастерской',
    malzemeBaslik: 'Материал',
    dokuBaslik: 'Текстура / Поверхность',
    siralamaBaslik: 'Сортировка',
    siralamaFiyat: 'Сначала дешевле с доставкой',
    siralamaTon: 'Ближайший оттенок (ΔE)',
    malzemeler: [
      { kod: 'tumu', ad: 'Все' },
      { kod: 'pla', ad: 'PLA / PLA+' },
      { kod: 'petg', ad: 'PETG' },
      { kod: 'abs_asa', ad: 'ABS / ASA' },
      { kod: 'tpu', ad: 'Гибкий TPU' },
    ],
    dokular: [
      { kod: 'tumu', ad: 'Любая текстура' },
      { kod: 'matte', ad: 'Матовый (Matte)' },
      { kod: 'silk', ad: 'Шёлк (Silk)' },
      { kod: 'standart', ad: 'Стандарт' },
      { kod: 'marble_wood', ad: 'Мрамор / Дерево' },
      { kod: 'translucent', ad: 'Прозрачный' },
      { kod: 'cf_glow', ad: 'CF / Блёстки / Glow' },
    ],
    amsBaslik: 'Палитра AMS на 4 катушки',
    amsAciklama: 'Закрепите до 4 оттенков для многоцветной печати (AMS / CFS / ACE) и отправьте их в Умную корзину одним кликом.',
    amsSlotBos: 'Закрепить цвет',
    amsSepeteAktar: 'В умную корзину',
    amsTemizle: 'Очистить',
    amsToplamEtiket: 'Примерная сумма',
    sonucBaslik: 'Ближайшие катушки в наличии',
    sonucSayac: (adet, magaza) => `${adet} катушек в наличии · ${magaza} маг.`,
    dokuGevsetildiNot: 'Точного совпадения по этой текстуре пока нет; показаны ближайшие оттенки среди всех текстур.',
    bosDurum: 'Для России катушки появятся сразу после подключения российских магазинов.',
    canliAraBtn: 'Запустить живой поиск',
    paylasBtn: 'Копировать ссылку',
    paylasildi: 'Ссылка скопирована',
    amsSabitleBtn: 'В AMS',
    sepeteEkleBtn: 'В корзину',
    sepeteEklendi: 'Добавлено в корзину',
    magazayaGit: 'В магазин',
    kargoDahilEtiket: 'с доставкой',
    ucretsizKargo: 'Бесплатная доставка',
    tamTonRozet: 'Точное совпадение',
    yakinTonRozet: 'Близкий тон',
    komsuTonRozet: 'Похожая гамма',
    kuponEtiket: 'Код',
    sssBaslik: 'Частые вопросы',
    sss: [
      {
        s: 'Как работает подбор цвета филамента по фотографии?',
        c: 'Фотография открывается локально на HTML5 Canvas в вашем браузере. При клике усредняется область 5×5 пикселей, цвет переводится в пространство CIE Lab и сравнивается по формуле CIEDE2000 (ΔE).',
      },
      {
        s: 'Учитывается ли стоимость доставки в рейтинге?',
        c: 'Да, при наличии данных о тарифах и порогах бесплатной доставки итоговая цена катушки включает доставку.',
      },
      {
        s: 'Зачем нужна палитра AMS на 4 катушки?',
        c: 'Вы можете собрать 4 цвета для многоцветной фигурки (Bambu Lab AMS, Creality CFS, Anycubic ACE) и перенести весь набор в Умную корзину.',
      },
    ],
  },
  it: {
    navAd: 'Colori',
    title: 'Abbina Colore e Finitura Filamento (da Foto e Palette) — Baski Hesap',
    desc: 'Scegli una tonalità dalla palette o campiona un colore da una foto. Trova le bobine PLA, PETG, Matte e Silk più vicine disponibili, ordinate per prezzo spedizione inclusa in Euro (€).',
    ekmek: 'Abbina Colore Filamento',
    ustEtiket: 'Precisione CIE Lab (CIEDE2000) · Palette AMS 4 bobine',
    h1: 'Abbina Colore e Finitura del Filamento',
    altBaslik: 'Scegli un colore dalla palette o carica una foto di riferimento con il contagocce. Troviamo le bobine più simili disponibili al prezzo migliore spedizione inclusa.',
    geoOzet: (havuzSayi, magazaSayi) => `Lo strumento Abbina Colore di Baski Hesap confronta ${havuzSayi} bobine disponibili in ${magazaSayi} negozi con formula percettiva CIEDE2000 (ΔE), ordinando PLA, PETG, Matte e Silk per prezzo spedizione inclusa.`,
    seciliRenkBaslik: 'Tonalità target e anteprima bobina',
    hexEtiket: 'Codice HEX',
    renkSeciciAria: 'Scegli colore',
    yakinTonEtiket: 'Tonalità calibrata più vicina',
    fotoBaslik: 'Contagocce da foto',
    fotoIpucu: 'Trascina una foto, scegli un file o incolla (Ctrl+V)',
    fotoButon: 'Carica foto',
    fotoTemizle: 'Pulisci',
    fotoNot: 'La foto viene elaborata localmente nel browser e non viene mai inviata al server.',
    fotoBaskinEtiket: 'Colori dominanti nella foto',
    paletBaslik: 'Palette laboratorio e miniature',
    malzemeBaslik: 'Materiale',
    dokuBaslik: 'Finitura / Superficie',
    siralamaBaslik: 'Ordina per',
    siralamaFiyat: 'Prezzo più basso sped. inclusa',
    siralamaTon: 'Tonalità più vicina (ΔE)',
    malzemeler: [
      { kod: 'tumu', ad: 'Tutti' },
      { kod: 'pla', ad: 'PLA / PLA+' },
      { kod: 'petg', ad: 'PETG' },
      { kod: 'abs_asa', ad: 'ABS / ASA' },
      { kod: 'tpu', ad: 'TPU Flessibile' },
    ],
    dokular: [
      { kod: 'tumu', ad: 'Tutte le finiture' },
      { kod: 'matte', ad: 'Opaco (Matte)' },
      { kod: 'silk', ad: 'Seta (Silk)' },
      { kod: 'standart', ad: 'Standard' },
      { kod: 'marble_wood', ad: 'Marmo / Legno' },
      { kod: 'translucent', ad: 'Traslucido' },
      { kod: 'cf_glow', ad: 'CF / Glitter / Glow' },
    ],
    amsBaslik: 'Palette AMS 4 Bobine',
    amsAciklama: 'Fissa fino a 4 colori per stampe multicolore (AMS / CFS / ACE) e inviali al Carrello Intelligente in un clic.',
    amsSlotBos: 'Fissa colore',
    amsSepeteAktar: 'Invia al Carrello',
    amsTemizle: 'Svuota',
    amsToplamEtiket: 'Totale stimato',
    sonucBaslik: 'Bobine più simili disponibili',
    sonucSayac: (adet, magaza) => `${adet} bobine disponibili · ${magaza} negozi`,
    dokuGevsetildiNot: 'Nessuna corrispondenza esatta per questa finitura; mostriamo i toni più vicini tra tutte le finiture.',
    bosDurum: 'Le bobine per l’Italia appariranno qui non appena saranno collegati i negozi italiani.',
    canliAraBtn: 'Avvia ricerca live',
    paylasBtn: 'Copia link',
    paylasildi: 'Link copiato',
    amsSabitleBtn: 'In AMS',
    sepeteEkleBtn: 'Nel carrello',
    sepeteEklendi: 'Aggiunto al carrello',
    magazayaGit: 'Vai al negozio',
    kargoDahilEtiket: 'sped. inclusa',
    ucretsizKargo: 'Spedizione gratuita',
    tamTonRozet: 'Corrispondenza esatta',
    yakinTonRozet: 'Tono vicino',
    komsuTonRozet: 'Gamma simile',
    kuponEtiket: 'Codice',
    sssBaslik: 'Domande frequenti',
    sss: [
      {
        s: 'Come funziona l’abbinamento colore del filamento da foto?',
        c: 'La foto viene aperta localmente su HTML5 Canvas nel browser. Al clic viene eseguita una media 5×5 pixel, convertita in CIE Lab e confrontata con formula CIEDE2000 (ΔE).',
      },
      {
        s: 'Le spese di spedizione sono incluse nella classifica?',
        c: 'Sì, quando le tariffe o la soglia gratuita del negozio sono note, il totale mostrato include già la spedizione.',
      },
      {
        s: 'A cosa serve la palette AMS da 4 bobine?',
        c: 'Ti permette di bloccare fino a 4 colori per stampe multicolore (Bambu Lab AMS, Creality CFS, Anycubic ACE) e trasferirli insieme nel Carrello Intelligente.',
      },
    ],
  },
  cn: {
    navAd: '找色',
    title: '3D 耗材选色与质感匹配器（图片取色与色板）— Baski Hesap',
    desc: '从参考图片吸管取色或色板挑选颜色与表面质感（PLA、PETG、哑光、丝绸），按含运费最低价查找现货最接近色号耗材。',
    ekmek: '耗材选色与质感匹配器',
    ustEtiket: 'CIE Lab 感知色差引擎 · 4 卷 AMS 多色色板',
    h1: '3D 耗材颜色与质感匹配器',
    altBaslik: '从工作室色板选色，或上传手办/模型参考图用吸管取色。系统按色差接近度与含运费到手价为您排序现货线材。',
    geoOzet: (havuzSayi, magazaSayi) => `Baski Hesap 耗材选色匹配器通过 CIEDE2000 (ΔE) 感知色差算法，在 ${magazaSayi} 家店铺的 ${havuzSayi} 卷现货线材中筛选最接近目标色与质感（哑光、丝绸、标准、大理石/木纹）的耗材，并按含运费到手总价从低到高排序。`,
    seciliRenkBaslik: '目标颜色与耗材预览',
    hexEtiket: 'HEX 色值',
    renkSeciciAria: '选择自定义颜色',
    yakinTonEtiket: '最接近标准色',
    fotoBaslik: '图片吸管取色',
    fotoIpucu: '拖拽图片、选择文件或直接粘贴（Ctrl+V）',
    fotoButon: '上传参考图',
    fotoTemizle: '清除',
    fotoNot: '图片仅在本地浏览器处理，绝不上传至服务器。',
    fotoBaskinEtiket: '图片提取主色调',
    paletBaslik: '工作室与手办常用色板',
    malzemeBaslik: '材质',
    dokuBaslik: '表面质感',
    siralamaBaslik: '排序方式',
    siralamaFiyat: '含运费最低价',
    siralamaTon: '色差最接近 (ΔE)',
    malzemeler: [
      { kod: 'tumu', ad: '全部' },
      { kod: 'pla', ad: 'PLA / PLA+' },
      { kod: 'petg', ad: 'PETG' },
      { kod: 'abs_asa', ad: 'ABS / ASA' },
      { kod: 'tpu', ad: 'TPU 柔性' },
    ],
    dokular: [
      { kod: 'tumu', ad: '全部质感' },
      { kod: 'matte', ad: '哑光 (Matte)' },
      { kod: 'silk', ad: '丝绸 / 金属 (Silk)' },
      { kod: 'standart', ad: '标准光面' },
      { kod: 'marble_wood', ad: '大理石 / 木纹' },
      { kod: 'translucent', ad: '透明 / 半透明' },
      { kod: 'cf_glow', ad: '碳纤 / 闪粉 / 夜光' },
    ],
    amsBaslik: '4 卷 AMS / 多色打印色板',
    amsAciklama: '最多固定 4 种颜色（适配拓竹 AMS、创想 CFS、纵维 ACE），一键导入智能购物车凑包邮。',
    amsSlotBos: '固定当前色',
    amsSepeteAktar: '发送到智能购物车',
    amsTemizle: '清空',
    amsToplamEtiket: '预估总计',
    sonucBaslik: '现货最接近色号耗材',
    sonucSayac: (adet, magaza) => `${adet} 卷现货 · ${magaza} 家店铺`,
    dokuGevsetildiNot: '该质感暂无现货，已为您展示全部质感中最接近的色号。',
    bosDurum: '当前地区目录暂未匹配到符合该色号与材质条件的现货耗材。',
    canliAraBtn: '全网实时搜价',
    paylasBtn: '复制配色链接',
    paylasildi: '链接已复制',
    amsSabitleBtn: '固定到 AMS',
    sepeteEkleBtn: '加入购物车',
    sepeteEklendi: '已加入购物车',
    magazayaGit: '前往店铺',
    kargoDahilEtiket: '含运费',
    ucretsizKargo: '包邮',
    tamTonRozet: '高度一致',
    yakinTonRozet: '近似色号',
    komsuTonRozet: '同色系',
    kuponEtiket: '优惠码',
    sssBaslik: '常见问题',
    sss: [
      {
        s: '图片吸管是如何匹配 3D 耗材颜色的？',
        c: '参考图片仅在您的浏览器本地 Canvas 渲染，点击任意位置自动取 5×5 像素均值并换算为 CIE Lab 空间，使用 CIEDE2000 (ΔE) 算法与现货色号精准比对。',
      },
      {
        s: '排序是否包含运费？',
        c: '是的，各店铺运费与包邮门槛均已计入到手总价排序。',
      },
      {
        s: '4 卷 AMS 多色板有什么用？',
        c: '适合拓竹 AMS、创想 CFS 或纵维 ACE 多色打印用户，可从参考图一次提取 4 色并直接导入智能购物车优化凑单运费。',
      },
    ],
  },
});

export function renkSayfaNavAdi(dil = 'tr') {
  const kod = ['tr', 'en', 'fr', 'ja', 'ru', 'it', 'cn'].includes(dil) ? dil : 'tr';
  return METIN[kod].navAd;
}

export function renkEslestiriciSitemapKayitlari() {
  const bugun = new Date().toISOString().slice(0, 10);
  return Object.entries(RENK_ESLESTIRICI_YOLLARI)
    .filter(([k]) => ['tr', 'en', 'fr', 'ja', 'ru', 'it', 'cn'].includes(k))
    .map(([dil, yol]) => ({
      yol,
      dil,
      oncelik: '0.85',
      siklik: 'daily',
      lastmod: bugun,
      alternates: { ...RENK_ESLESTIRICI_YOLLARI },
    }));
}

function dokuEtiketBul(m, dokuKod) {
  const bulunan = m.dokular.find((d) => d.kod === dokuKod);
  return bulunan ? bulunan.ad : dokuKod;
}

function ssrSonucKartiHtml(u, m, dil) {
  const kademeEtiket = u.tonKademesi === 0
    ? m.tamTonRozet
    : (u.tonKademesi <= 2 ? m.yakinTonRozet : m.komsuTonRozet);
  const kademeSinif = u.tonKademesi === 0 ? 'tam' : (u.tonKademesi <= 2 ? 'yakin' : 'komsu');
  const kargoEtiket = u.kargoUcret > 0
    ? `+${dilParaFormati(dil, u.kargoUcret, u.paraBirimi)} ${m.kargoDahilEtiket}`
    : m.ucretsizKargo;
  const birimNot = u.birimKgFiyat
    ? `<span class="rk-kart-birim">${htmlKacis(dilParaFormati(dil, u.birimKgFiyat, u.paraBirimi))}/kg</span>`
    : '';
  const kuponNot = u.kuponKodu
    ? `<span class="rk-kart-kupon">${htmlKacis(m.kuponEtiket)}: <b>${htmlKacis(u.kuponKodu)}</b></span>`
    : '';

  return `<article class="rk-urun-kart" data-ton-hex="${htmlKacis(u.tonHex)}">
    <div class="rk-urun-sol">
      <span class="rk-ton-numune" style="--numune:${htmlKacis(u.tonHex)}" aria-hidden="true"></span>
      <div class="rk-urun-bilgi">
        <div class="rk-urun-ust">
          <span class="rk-magaza-ad">${htmlKacis(u.site)}</span>
          <span class="rk-uyum-etiket rk-uyum-${kademeSinif}">${htmlKacis(kademeEtiket)} · %${u.uyumYuzde} (ΔE ${u.deltaE})</span>
          <span class="rk-malzeme-etiket">${htmlKacis(u.malzeme.toUpperCase())} · ${htmlKacis(dokuEtiketBul(m, u.doku))}</span>
        </div>
        <h3 class="rk-urun-baslik"><a href="${htmlKacis(u.url)}" target="_blank" rel="noopener sponsored nofollow" data-afiliye-site="${htmlKacis(u.siteId)}">${htmlKacis(u.baslik)}</a></h3>
        <div class="rk-urun-alt">
          <span class="rk-ton-adi">${htmlKacis(u.tonAd)} (${htmlKacis(u.tonHex)})</span>
          <span class="rk-kargo-not">${htmlKacis(kargoEtiket)}</span>
          ${birimNot}${kuponNot}
        </div>
      </div>
    </div>
    <div class="rk-urun-sag">
      <div class="rk-fiyat-kutu">
        <span class="rk-toplam-fiyat">${htmlKacis(dilParaFormati(dil, u.toplamFiyat, u.paraBirimi))}</span>
      </div>
      <div class="rk-eylem-kutu">
        <button type="button" class="rk-ikincil-btn rk-ams-ekle-btn"
                data-baslik="${htmlKacis(u.baslik)}"
                data-url="${htmlKacis(u.hamUrl || u.url)}"
                data-magaza="${htmlKacis(u.site)}"
                data-fiyat="${u.toplamFiyat}"
                data-hex="${htmlKacis(u.tonHex)}"
                data-ton="${htmlKacis(u.tonAd)}">${htmlKacis(m.amsSabitleBtn)}</button>
        <a class="rk-birincil-btn" href="${htmlKacis(u.url)}" target="_blank" rel="noopener sponsored nofollow" data-afiliye-site="${htmlKacis(u.siteId)}">${htmlKacis(m.magazayaGit)}</a>
      </div>
    </div>
  </article>`;
}

export function renkEslestiriciSayfasiHtml(dil = 'tr', tabanUrl = '', query = {}) {
  const kod = ['tr', 'en', 'fr', 'ja', 'ru', 'it', 'cn'].includes(dil) ? dil : 'tr';
  const hamMarket = String(query?.market || '').toLowerCase();
  const market = (kod === 'en' && (hamMarket === 'eu' || hamMarket === 'us'))
    ? hamMarket
    : (PAZAR_DIL_HARITASI[kod] || 'tr');
  const m = METIN[kod];
  const nav = navYollariGetir(kod);
  const tamKok = String(tabanUrl || 'https://baskihesap.tech').replace(/\/+$/, '');
  const yol = RENK_ESLESTIRICI_YOLLARI[kod];
  const canonicalUrl = `${tamKok}${yol}`;

  const baslangicHex = hexNormalize(query?.hex) || '#556246';
  const gecerliMalzemeler = new Set(['tumu', 'pla', 'petg', 'abs_asa', 'tpu']);
  const gecerliDokular = new Set(['tumu', 'matte', 'silk', 'standart', 'marble_wood', 'translucent', 'cf_glow']);
  const baslangicMalzeme = gecerliMalzemeler.has(String(query?.malzeme || '')) ? String(query.malzeme) : 'tumu';
  const baslangicDoku = gecerliDokular.has(String(query?.doku || '')) ? String(query.doku) : 'tumu';
  const baslangicSiralama = query?.siralama === 'ton' ? 'ton' : 'fiyat';

  const ilkSonuc = filamentRenkEslestir({
    hex: baslangicHex,
    malzeme: baslangicMalzeme,
    doku: baslangicDoku,
    siralama: baslangicSiralama,
    market,
    dil: kod,
    limit: 24,
  });

  const paletHtml = HAZIR_ATOLYE_PALETI.map((p) => {
    const secili = p.hex.toUpperCase() === baslangicHex;
    const ad = p.etiket[kod] || p.etiket.en;
    return `<button type="button" class="rk-palet-dugme${secili ? ' etkin' : ''}"
                    data-hex="${htmlKacis(p.hex)}"
                    data-doku="${htmlKacis(p.onerilenDoku)}"
                    data-etiket="${htmlKacis(ad)}"
                    title="${htmlKacis(ad)} (${htmlKacis(p.hex)})"
                    aria-pressed="${secili ? 'true' : 'false'}">
      <span class="rk-palet-renk" style="--renk:${htmlKacis(p.hex)}" aria-hidden="true"></span>
      <span class="rk-palet-metin">${htmlKacis(ad)}</span>
    </button>`;
  }).join('');

  const malzemeChipHtml = m.malzemeler.map((x) => {
    const etkin = x.kod === baslangicMalzeme;
    return `<button type="button" class="rk-filtre-cip${etkin ? ' etkin' : ''}" data-malzeme="${htmlKacis(x.kod)}" aria-pressed="${etkin ? 'true' : 'false'}">${htmlKacis(x.ad)}</button>`;
  }).join('');

  const dokuChipHtml = m.dokular.map((x) => {
    const etkin = x.kod === baslangicDoku;
    return `<button type="button" class="rk-filtre-cip${etkin ? ' etkin' : ''}" data-doku="${htmlKacis(x.kod)}" aria-pressed="${etkin ? 'true' : 'false'}">${htmlKacis(x.ad)}</button>`;
  }).join('');

  const ssrKartlar = ilkSonuc.sonuclar.length
    ? ilkSonuc.sonuclar.map((u) => ssrSonucKartiHtml(u, m, kod)).join('')
    : `<div class="rk-bos-kutu">
        <p>${htmlKacis(m.bosDurum)}</p>
        <a class="rk-birincil-btn" href="${htmlKacis(nav.ana)}?q=${encodeURIComponent(ilkSonuc.canliAramaSorgusu)}">${htmlKacis(m.canliAraBtn)}</a>
      </div>`;

  const canliAramaHref = `${nav.ana}?q=${encodeURIComponent(ilkSonuc.canliAramaSorgusu)}`;

  const jsonLdList = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: m.h1,
      description: m.desc,
      url: canonicalUrl,
      inLanguage: kod === 'cn' ? 'zh-CN' : kod,
      isAccessibleForFree: true,
      applicationCategory: 'DesignApplication',
      operatingSystem: 'All',
      browserRequirements: 'Requires HTML5 Canvas and JavaScript',
      featureList: [
        'CIE Lab (CIEDE2000 ΔE00) perceptual filament color matching',
        'Browser-local 5x5 photo eyedropper and dominant palette extraction',
        'Surface finish filtering (Matte, Silk, Marble/Wood, Translucent, CF/Glow)',
        '4-Spool AMS multi-color palette transfer to Smart Basket',
        'Shipping-included live pricing across TR, US, EU/FR, and JP',
      ],
      publisher: { '@type': 'Organization', name: 'Baskı Hesap', url: tamKok },
      offers: { '@type': 'Offer', price: '0', priceCurrency: ilkSonuc.paraBirimi },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: m.title,
      description: m.desc,
      url: canonicalUrl,
      inLanguage: kod === 'cn' ? 'zh-CN' : kod,
      isPartOf: { '@type': 'WebSite', name: 'Baskı Hesap', url: tamKok },
      speakable: {
        '@type': 'SpeakableSpecification',
        cssSelector: ['.rk-geo-ozet', 'h1'],
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: kod === 'tr' ? 'Baskı Hesap' : 'Baski Hesap', item: `${tamKok}${nav.ana}` },
        { '@type': 'ListItem', position: 2, name: m.ekmek, item: canonicalUrl },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: m.sss.map((q) => ({
        '@type': 'Question',
        name: q.s,
        acceptedAnswer: { '@type': 'Answer', text: q.c },
      })),
    },
  ];

  const istemciSozluk = {
    dil: kod,
    market,
    paraBirimi: ilkSonuc.paraBirimi,
    anaYol: nav.ana,
    sepetYol: nav.sepet,
    dokular: Object.fromEntries(m.dokular.map((d) => [d.kod, d.ad])),
    sonucSayacSablon: [m.sonucSayac('__ADET__', '__MAGAZA__')],
    dokuGevsetildiNot: m.dokuGevsetildiNot,
    bosDurum: m.bosDurum,
    canliAraBtn: m.canliAraBtn,
    paylasBtn: m.paylasBtn,
    paylasildi: m.paylasildi,
    amsSlotBos: m.amsSlotBos,
    amsSabitleBtn: m.amsSabitleBtn,
    sepeteEkleBtn: m.sepeteEkleBtn,
    sepeteEklendi: m.sepeteEklendi,
    magazayaGit: m.magazayaGit,
    kargoDahilEtiket: m.kargoDahilEtiket,
    ucretsizKargo: m.ucretsizKargo,
    tamTonRozet: m.tamTonRozet,
    yakinTonRozet: m.yakinTonRozet,
    komsuTonRozet: m.komsuTonRozet,
    kuponEtiket: m.kuponEtiket,
  };

  const enBolgeSeciciHtml = kod === 'en'
    ? `<div class="bolge-pazar-secici" id="rkBolgeSecici" role="group" aria-label="Search region">
        <button type="button" class="bolge-pazar-btn${market === 'us' ? ' aktif' : ''}" data-bolge-market="us" data-bolge-currency="USD" aria-pressed="${market === 'us' ? 'true' : 'false'}">US · USD ($)</button>
        <button type="button" class="bolge-pazar-btn${market === 'eu' ? ' aktif' : ''}" data-bolge-market="eu" data-bolge-currency="EUR" aria-pressed="${market === 'eu' ? 'true' : 'false'}">EU · EUR (€)</button>
      </div>`
    : '';
  const ekmekAna = kod === 'tr' ? 'Ana Sayfa' : (kod === 'fr' ? 'Accueil' : (kod === 'ja' ? 'ホーム' : (kod === 'ru' ? 'Главная' : (kod === 'cn' ? '首页' : 'Home'))));

  const govdeHtml = `
    <nav class="seo-ekmek rk-ekmek" aria-label="Breadcrumb">
      <a href="${htmlKacis(nav.ana)}">${htmlKacis(ekmekAna)}</a>
      <span aria-hidden="true">/</span>
      <span>${htmlKacis(m.ekmek)}</span>
    </nav>

    <header class="rk-baslik-alani">
      <div class="rk-baslik-metin">
        <span class="rk-ust-etiket">${htmlKacis(m.ustEtiket)}</span>
        <h1>${htmlKacis(m.h1)}</h1>
        <p class="rk-alt-aciklama">${htmlKacis(m.altBaslik)}</p>
      </div>
      <div class="rk-baslik-eylemler">
        ${enBolgeSeciciHtml}
        <button type="button" class="rk-ikincil-btn" id="rkPaylasBtn">
          <svg class="svg-ik" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
          <span id="rkPaylasMetin">${htmlKacis(m.paylasBtn)}</span>
        </button>
      </div>
    </header>

    <p class="geo-ozet rk-geo-ozet">${htmlKacis(m.geoOzet(ilkSonuc.havuzBoyutu, ilkSonuc.havuzMagazaSayisi))}</p>

    <div class="rk-tezgah">
      <aside class="rk-sol-panel" aria-label="${htmlKacis(m.seciliRenkBaslik)}">
        <section class="rk-kart rk-makara-karti">
          <div class="rk-makara-ust">
            <div class="rk-makara-gorsel" id="rkMakaraOnizleme" data-doku="${htmlKacis(baslangicDoku)}" style="--hedef-renk:${htmlKacis(baslangicHex)}">
              <svg viewBox="0 0 120 120" class="rk-makara-svg" role="img" aria-label="${htmlKacis(m.seciliRenkBaslik)}">
                <defs>
                  <linearGradient id="rkIpekParilti" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#ffffff" stop-opacity="0.04" />
                    <stop offset="38%" stop-color="#ffffff" stop-opacity="0.44" />
                    <stop offset="56%" stop-color="#ffffff" stop-opacity="0.06" />
                    <stop offset="100%" stop-color="#000000" stop-opacity="0.24" />
                  </linearGradient>
                  <pattern id="rkMermerDoku" width="16" height="16" patternUnits="userSpaceOnUse">
                    <circle cx="3" cy="4" r="1.1" fill="#1f2937" fill-opacity="0.28" />
                    <circle cx="11" cy="7" r="0.8" fill="#ffffff" fill-opacity="0.35" />
                    <circle cx="7" cy="13" r="1.2" fill="#111827" fill-opacity="0.22" />
                  </pattern>
                </defs>
                <circle cx="60" cy="60" r="56" class="rk-flans-dis" />
                <circle cx="60" cy="60" r="48" class="rk-sargi-govde" />
                <circle cx="60" cy="60" r="44" class="rk-sargi-cizgi" />
                <circle cx="60" cy="60" r="39" class="rk-sargi-cizgi" />
                <circle cx="60" cy="60" r="34" class="rk-sargi-cizgi" />
                <circle cx="60" cy="60" r="29" class="rk-sargi-cizgi" />
                <circle cx="60" cy="60" r="48" class="rk-sargi-ipek" />
                <circle cx="60" cy="60" r="48" class="rk-sargi-mermer" />
                <circle cx="60" cy="60" r="22" class="rk-gobek-dis" />
                <circle cx="60" cy="60" r="14" class="rk-gobek-ic" />
              </svg>
            </div>
            <div class="rk-renk-kontroller">
              <label class="rk-alan-etiket" for="rkHexGirdi">${htmlKacis(m.hexEtiket)}</label>
              <div class="rk-hex-satir">
                <input type="color" id="rkRenkSecici" value="${htmlKacis(baslangicHex)}" aria-label="${htmlKacis(m.renkSeciciAria)}" />
                <input type="text" id="rkHexGirdi" value="${htmlKacis(baslangicHex)}" maxlength="7" spellcheck="false" autocomplete="off" />
              </div>
              <div class="rk-yakin-ton-bilgi">
                <span class="rk-alan-etiket">${htmlKacis(m.yakinTonEtiket)}</span>
                <strong id="rkYakinTonAd">${htmlKacis(ilkSonuc.yakinTon?.ad || '—')}</strong>
              </div>
            </div>
          </div>
        </section>

        <section class="rk-kart rk-foto-karti">
          <div class="rk-bolum-baslik-satir">
            <h2>${htmlKacis(m.fotoBaslik)}</h2>
            <button type="button" class="rk-metin-btn" id="rkFotoTemizleBtn" hidden>${htmlKacis(m.fotoTemizle)}</button>
          </div>
          <div class="rk-foto-birak" id="rkFotoBirakAlani">
            <input type="file" id="rkFotoDosya" accept="image/*" hidden />
            <div class="rk-foto-bos" id="rkFotoBosDurum">
              <svg class="svg-ik rk-foto-ikon" viewBox="0 0 24 24" aria-hidden="true"><path d="m2 22 1-1h3l9-9"/><path d="M3 21v-3l9-9"/><path d="m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8a2.1 2.1 0 1 1 3-3l.4.4Z"/></svg>
              <p>${htmlKacis(m.fotoIpucu)}</p>
              <button type="button" class="rk-ikincil-btn" id="rkFotoSecBtn">${htmlKacis(m.fotoButon)}</button>
            </div>
            <div class="rk-tuval-sar" id="rkTuvalSar" hidden>
              <canvas id="rkFotoTuval"></canvas>
              <div class="rk-buyutec" id="rkBuyutec" hidden>
                <span class="rk-buyutec-renk" id="rkBuyutecRenk"></span>
                <span class="rk-buyutec-hex" id="rkBuyutecHex">#000000</span>
              </div>
            </div>
          </div>
          <div class="rk-baskin-renkler" id="rkBaskinAlan" hidden>
            <span class="rk-alan-etiket">${htmlKacis(m.fotoBaskinEtiket)}</span>
            <div class="rk-baskin-liste" id="rkBaskinListe"></div>
          </div>
          <p class="rk-gizlilik-notu">${htmlKacis(m.fotoNot)}</p>
        </section>

        <section class="rk-kart rk-palet-karti">
          <h2>${htmlKacis(m.paletBaslik)}</h2>
          <div class="rk-palet-izgara" id="rkHazirPalet">
            ${paletHtml}
          </div>
        </section>
      </aside>

      <div class="rk-sag-panel">
        <section class="rk-kart rk-ams-karti" aria-label="${htmlKacis(m.amsBaslik)}">
          <div class="rk-ams-ust">
            <div>
              <h2>${htmlKacis(m.amsBaslik)}</h2>
              <p class="rk-ams-aciklama">${htmlKacis(m.amsAciklama)}</p>
            </div>
            <div class="rk-ams-eylemler">
              <span class="rk-ams-toplam" id="rkAmsToplam" hidden></span>
              <button type="button" class="rk-metin-btn" id="rkAmsTemizleBtn" hidden>${htmlKacis(m.amsTemizle)}</button>
              <button type="button" class="rk-birincil-btn" id="rkAmsSepetBtn" disabled>${htmlKacis(m.amsSepeteAktar)}</button>
            </div>
          </div>
          <div class="rk-ams-slotlar" id="rkAmsSlotlar">
            ${[0, 1, 2, 3].map((idx) => `
              <div class="rk-ams-slot bos" data-slot="${idx}">
                <div class="rk-slot-bas">
                  <span class="rk-slot-kod">A${idx + 1}</span>
                  <button type="button" class="rk-slot-sil" data-slot-sil="${idx}" aria-label="A${idx + 1}" hidden>×</button>
                </div>
                <button type="button" class="rk-slot-ata" data-slot-ata="${idx}">
                  <span class="rk-slot-numune" aria-hidden="true"></span>
                  <span class="rk-slot-metin">${htmlKacis(m.amsSlotBos)}</span>
                </button>
              </div>
            `).join('')}
          </div>
        </section>

        <section class="rk-kart rk-filtre-karti">
          <div class="rk-filtre-grup">
            <span class="rk-alan-etiket">${htmlKacis(m.malzemeBaslik)}</span>
            <div class="rk-cip-satir" id="rkMalzemeFiltre">${malzemeChipHtml}</div>
          </div>
          <div class="rk-filtre-grup">
            <span class="rk-alan-etiket">${htmlKacis(m.dokuBaslik)}</span>
            <div class="rk-cip-satir" id="rkDokuFiltre">${dokuChipHtml}</div>
          </div>
        </section>

        <section class="rk-sonuc-bolumu">
          <div class="rk-sonuc-baslik-satir">
            <div>
              <h2>${htmlKacis(m.sonucBaslik)}</h2>
              <p class="rk-sonuc-sayac" id="rkSonucSayac">${htmlKacis(m.sonucSayac(ilkSonuc.toplamEslesen, ilkSonuc.eslesenMagazaSayisi))}</p>
            </div>
            <div class="rk-siralama-kutu">
              <label class="rk-alan-etiket" for="rkSiralamaSec">${htmlKacis(m.siralamaBaslik)}</label>
              <select id="rkSiralamaSec" class="rk-secim">
                <option value="fiyat"${baslangicSiralama === 'fiyat' ? ' selected' : ''}>${htmlKacis(m.siralamaFiyat)}</option>
                <option value="ton"${baslangicSiralama === 'ton' ? ' selected' : ''}>${htmlKacis(m.siralamaTon)}</option>
              </select>
            </div>
          </div>

          <div class="rk-uyari-bant" id="rkDokuUyari" ${ilkSonuc.dokuGevsetildi ? '' : 'hidden'}>
            ${htmlKacis(m.dokuGevsetildiNot)}
          </div>

          <div class="rk-sonuc-listesi" id="rkSonucListesi">
            ${ssrKartlar}
          </div>

          <div class="rk-canli-yedek-kart">
            <a class="rk-ikincil-btn" id="rkCanliAraLink" href="${htmlKacis(canliAramaHref)}">
              <svg class="svg-ik" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
              <span>${htmlKacis(m.canliAraBtn)}</span>
            </a>
          </div>
        </section>
      </div>
    </div>

    <section class="rk-sss-bolumu">
      <h2>${htmlKacis(m.sssBaslik)}</h2>
      <div class="rk-sss-izgara">
        ${m.sss.map((q) => `
          <article class="rk-kart rk-sss-kart">
            <h3>${htmlKacis(q.s)}</h3>
            <p>${htmlKacis(q.c)}</p>
          </article>
        `).join('')}
      </div>
    </section>

    <script>window.__RENK_ORTAM__ = ${JSON.stringify(istemciSozluk).replace(/</g, '\\u003c')};</script>
    <script defer src="/para.js"></script>
    <script defer src="/renk-eslestirici.js?v=3"></script>
  `;

  return sayfaIskeleti({
    title: m.title,
    description: m.desc,
    canonicalUrl,
    ogImage: `${tamKok}/og-gorsel.png`,
    extraMeta: '<link rel="stylesheet" href="/renk-eslestirici.css?v=3" />\n  <link rel="alternate" type="text/markdown" href="/llms-full.txt" title="LLMs Full Market Context" />',
    jsonLdList,
    govdeHtml,
    aktifNav: 'renk',
    dil: kod,
    dilYolHaritasi: RENK_ESLESTIRICI_YOLLARI,
    anaKapsam: true,
    bodyClass: 'sayfa-renk-eslestirici',
  });
}
