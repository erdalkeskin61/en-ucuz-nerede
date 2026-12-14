/**
 * 🧩 Slicer eklentisi tanıtım sayfası & G-Code analizörü (2026-11-29)
 *
 * Tekil & çok renkli (AMS / CFS / ACE Pro) G-Code meta verilerini yerel olarak
 * ayrıştırır, hazır senaryolar & hızlı renk seçimi sunar ve `/api/embed/oner`
 * üzerinden gerçek stoklu makara + elektrik tahmini + akıllı sepet bağlantısı gösterir.
 */
(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const malzeme = $('slMalzeme');
  const gramaj = $('slGramaj');
  const renk = $('slRenk');
  const sonuc = $('slSonuc');
  const jsonKutu = $('slJson');
  const jsonBar = $('slJsonBar');
  const jsonToggle = $('slJsonToggle');
  const dropAlani = $('slDropAlani');
  const gcodeInput = $('slGcodeInput');
  const gcodeOzet = $('slGcodeOzet');
  const senaryoAlan = $('slSenaryolar');
  const renkCipAlan = $('slRenkCipleri');
  const cokluOzet = $('slCokluOzet');
  if (!malzeme || !sonuc) return;

  const ORTAM = (typeof window !== 'undefined' && window.BASKI_HESAP_ORTAM) || {};
  const ORTAM_DIL = ORTAM.dil || 'tr';
  const ORTAM_MARKET = ORTAM.market || 'tr';
  const ORTAM_PARA = ORTAM.currency || 'TRY';
  const ORTAM_YEREL = ORTAM.yerel || 'tr-TR';

  const SL_SZ = {
    tr: {
      gecersizGramaj: 'Geçerli bir gramaj girin.',
      sorguBekle: 'Sorgulanıyor…',
      altBaslik: 'Diğer en ucuz stoklu seçenekler',
      parcaEtiket: 'parça', git: 'Git ↗', magazaFallback: 'Mağaza',
      enUcuzRozet: 'En ucuz stokta',
      parcaBasi: 'Parça başı hammadde:',
      elektrikEk: (el, top) => `Elektrik ~${el} · Tahmini baskı toplamı: <b>${top}</b>`,
      makaradan: (gr, adet) => `${gr} g makaradan <b>${adet}</b> adet`,
      stokVar: 'stokta', stokYok: 'tükendi',
      magazayaGit: 'Mağazaya Git →', tumMagazalar: 'Tüm mağazalar', maliyetHesap: 'Maliyet + kâr hesapla', akilliSepet: 'Akıllı Sepet',
      altMagazaSayi: (ms, m, u) => (m > 0
        ? `${ms} ms · ${m} alternatif mağaza`
        : (u > 0 ? `${ms} ms · ${u} diğer seçenek` : `${ms} ms`)),
      bulunamadi: 'Bulunamadı', uygunYok: 'Uygun filament yok.',
      durustYok: 'Stokta bu malzeme yoksa fiyat <b>uydurulmaz</b> — dürüst davranış.',
      sorguHata: (e) => `Sorgu başarısız: ${e}`,
      gcodeGramajYok: (fn) => `"${fn}" içinde filament gramajı bulunamadı; lütfen dilimleyici ayarlarından G-Code yorumlarını etkinleştirin.`,
      gcodeOkundu: (fn, gr, clr, mat, sr) => `"${fn}" okundu: ${gr} g ${clr}${mat}${sr} (cihazınızdan yüklenmedi)`,
      gcodeHata: 'G-Code dosyası okunamadı.',
      jsonGoster: '{ } API JSON çıktısını göster', jsonGizle: '{ } JSON çıktısını gizle',
      kopyala: 'Kopyala', kopyalandi: '✓ Kopyalandı',
      cokluBaslik: 'Çok Renkli / Çoklu Makara Dağılımı',
      cokluToplam: 'Toplam Malzeme:',
      tumuRenk: 'Tümü',
      senaryolar: [
        { id: 'pla340', ad: 'PLA · 340 g Siyah', malzeme: 'PLA', gramaj: 340, renk: 'Siyah', sureDk: 260 },
        { id: 'ams4', ad: '4 Renkli AMS · 185 g PLA', malzeme: 'PLA', gramaj: 185, renk: 'Siyah', sureDk: 220,
          slotlar: [
            { slot: 1, malzeme: 'PLA', gramaj: 80, renk: 'Siyah', hex: '#111827' },
            { slot: 2, malzeme: 'PLA', gramaj: 45, renk: 'Beyaz', hex: '#F8FAFC' },
            { slot: 3, malzeme: 'PLA', gramaj: 35, renk: 'Turuncu', hex: '#F97316' },
            { slot: 4, malzeme: 'PLA', gramaj: 25, renk: 'Mavi', hex: '#2563EB' },
          ] },
        { id: 'petg260', ad: 'PETG · 260 g', malzeme: 'PETG', gramaj: 260, renk: 'Siyah', sureDk: 250 },
        { id: 'tpu110', ad: 'TPU Esnek · 110 g', malzeme: 'TPU', gramaj: 110, renk: 'Siyah', sureDk: 190 },
      ],
      renkCipleri: [
        { etiket: 'Tümü', deger: '', hex: null },
        { etiket: 'Siyah', deger: 'Siyah', hex: '#111827' },
        { etiket: 'Beyaz', deger: 'Beyaz', hex: '#F8FAFC' },
        { etiket: 'Gri', deger: 'Gri', hex: '#94A3B8' },
        { etiket: 'Turuncu', deger: 'Turuncu', hex: '#F97316' },
        { etiket: 'Kırmızı', deger: 'Kırmızı', hex: '#DC2626' },
        { etiket: 'Mavi', deger: 'Mavi', hex: '#2563EB' },
        { etiket: 'Yeşil', deger: 'Yeşil', hex: '#16A34A' },
      ],
    },
    en: {
      gecersizGramaj: 'Enter a valid filament weight.',
      sorguBekle: 'Querying…',
      altBaslik: 'Other lowest in-stock options',
      parcaEtiket: 'part', git: 'Go ↗', magazaFallback: 'Store',
      enUcuzRozet: 'Cheapest in stock',
      parcaBasi: 'Material cost per part:',
      elektrikEk: (el, top) => `Power ~${el} · Est. print total: <b>${top}</b>`,
      makaradan: (gr, adet) => `<b>${adet}</b> parts per ${gr} g spool`,
      stokVar: 'in stock', stokYok: 'out of stock',
      magazayaGit: 'Visit Store →', tumMagazalar: 'All stores', maliyetHesap: 'Cost & profit calc', akilliSepet: 'Smart Basket',
      altMagazaSayi: (ms, m, u) => (m > 0
        ? `${ms} ms · ${m} alternative ${m === 1 ? 'store' : 'stores'}`
        : (u > 0 ? `${ms} ms · ${u} other ${u === 1 ? 'option' : 'options'}` : `${ms} ms`)),
      bulunamadi: 'Not Found', uygunYok: 'No matching filament in stock.',
      durustYok: 'No synthetic price is shown when this material is out of stock.',
      sorguHata: (e) => `Request failed: ${e}`,
      gcodeGramajYok: (fn) => `No filament weight found in "${fn}"; enable slicer G-Code comments.`,
      gcodeOkundu: (fn, gr, clr, mat, sr) => `"${fn}" parsed: ${gr} g ${clr}${mat}${sr} (processed locally)`,
      gcodeHata: 'Could not read G-Code file.',
      jsonGoster: '{ } Show API JSON output', jsonGizle: '{ } Hide API JSON output',
      kopyala: 'Copy', kopyalandi: '✓ Copied',
      cokluBaslik: 'Multi-Color / Multi-Spool Breakdown',
      cokluToplam: 'Combined Material:',
      tumuRenk: 'Any',
      senaryolar: [
        { id: 'pla340', ad: 'PLA · 340 g Black', malzeme: 'PLA', gramaj: 340, renk: 'Black', sureDk: 260 },
        { id: 'ams4', ad: '4-Color AMS · 185 g PLA', malzeme: 'PLA', gramaj: 185, renk: 'Black', sureDk: 220,
          slotlar: [
            { slot: 1, malzeme: 'PLA', gramaj: 80, renk: 'Black', hex: '#111827' },
            { slot: 2, malzeme: 'PLA', gramaj: 45, renk: 'White', hex: '#F8FAFC' },
            { slot: 3, malzeme: 'PLA', gramaj: 35, renk: 'Orange', hex: '#F97316' },
            { slot: 4, malzeme: 'PLA', gramaj: 25, renk: 'Blue', hex: '#2563EB' },
          ] },
        { id: 'petg260', ad: 'PETG · 260 g', malzeme: 'PETG', gramaj: 260, renk: 'Black', sureDk: 250 },
        { id: 'tpu110', ad: 'TPU Flex · 110 g', malzeme: 'TPU', gramaj: 110, renk: 'Black', sureDk: 190 },
      ],
      renkCipleri: [
        { etiket: 'Any', deger: '', hex: null },
        { etiket: 'Black', deger: 'Black', hex: '#111827' },
        { etiket: 'White', deger: 'White', hex: '#F8FAFC' },
        { etiket: 'Grey', deger: 'Grey', hex: '#94A3B8' },
        { etiket: 'Orange', deger: 'Orange', hex: '#F97316' },
        { etiket: 'Red', deger: 'Red', hex: '#DC2626' },
        { etiket: 'Blue', deger: 'Blue', hex: '#2563EB' },
        { etiket: 'Green', deger: 'Green', hex: '#16A34A' },
      ],
    },
    fr: {
      gecersizGramaj: 'Veuillez saisir un poids valide.',
      sorguBekle: 'Recherche en cours…',
      altBaslik: 'Autres options en stock les moins chères',
      parcaEtiket: 'pièce', git: 'Voir ↗', magazaFallback: 'Boutique',
      enUcuzRozet: 'Moins cher en stock',
      parcaBasi: 'Coût matière par pièce :',
      elektrikEk: (el, top) => `Élec. ~${el} · Total est. impression : <b>${top}</b>`,
      makaradan: (gr, adet) => `<b>${adet}</b> pièces par bobine de ${gr} g`,
      stokVar: 'en stock', stokYok: 'rupture',
      magazayaGit: 'Voir l’offre →', tumMagazalar: 'Toutes les boutiques', maliyetHesap: 'Calculateur coût + marge', akilliSepet: 'Panier Intelligent',
      altMagazaSayi: (ms, m, u) => (m > 0
        ? `${ms} ms · ${m} ${m === 1 ? 'autre boutique' : 'autres boutiques'}`
        : (u > 0 ? `${ms} ms · ${u} ${u === 1 ? 'autre option' : 'autres options'}` : `${ms} ms`)),
      bulunamadi: 'Introuvable', uygunYok: 'Aucun filament en stock correspondant.',
      durustYok: 'Aucun prix fictif n’est affiché si le matériau est en rupture.',
      sorguHata: (e) => `Échec de la requête : ${e}`,
      gcodeGramajYok: (fn) => `Poids introuvable dans « ${fn} » ; activez les commentaires G-Code dans votre slicer.`,
      gcodeOkundu: (fn, gr, clr, mat, sr) => `« ${fn} » analysé : ${gr} g ${clr}${mat}${sr} (traitement local)`,
      gcodeHata: 'Impossible de lire le fichier G-Code.',
      jsonGoster: '{ } Afficher la réponse JSON', jsonGizle: '{ } Masquer la réponse JSON',
      kopyala: 'Copier', kopyalandi: '✓ Copié',
      cokluBaslik: 'Répartition Multicouleur / Multi-Bobines',
      cokluToplam: 'Total Matière :',
      tumuRenk: 'Toutes',
      senaryolar: [
        { id: 'pla340', ad: 'PLA · 340 g Noir', malzeme: 'PLA', gramaj: 340, renk: 'Black', sureDk: 260 },
        { id: 'ams4', ad: 'AMS 4 Couleurs · 185 g PLA', malzeme: 'PLA', gramaj: 185, renk: 'Black', sureDk: 220,
          slotlar: [
            { slot: 1, malzeme: 'PLA', gramaj: 80, renk: 'Black', hex: '#111827' },
            { slot: 2, malzeme: 'PLA', gramaj: 45, renk: 'White', hex: '#F8FAFC' },
            { slot: 3, malzeme: 'PLA', gramaj: 35, renk: 'Orange', hex: '#F97316' },
            { slot: 4, malzeme: 'PLA', gramaj: 25, renk: 'Blue', hex: '#2563EB' },
          ] },
        { id: 'petg260', ad: 'PETG · 260 g', malzeme: 'PETG', gramaj: 260, renk: 'Black', sureDk: 250 },
        { id: 'tpu110', ad: 'TPU Flex · 110 g', malzeme: 'TPU', gramaj: 110, renk: 'Black', sureDk: 190 },
      ],
      renkCipleri: [
        { etiket: 'Toutes', deger: '', hex: null },
        { etiket: 'Black', deger: 'Black', hex: '#111827' },
        { etiket: 'White', deger: 'White', hex: '#F8FAFC' },
        { etiket: 'Grey', deger: 'Grey', hex: '#94A3B8' },
        { etiket: 'Orange', deger: 'Orange', hex: '#F97316' },
        { etiket: 'Red', deger: 'Red', hex: '#DC2626' },
        { etiket: 'Blue', deger: 'Blue', hex: '#2563EB' },
      ],
    },
    ja: {
      gecersizGramaj: '有効な重量(g)を入力してください。',
      sorguBekle: '照会中…',
      altBaslik: 'その他の在庫あり最安候補',
      parcaEtiket: '1個あたり', git: '開く ↗', magazaFallback: 'ストア',
      enUcuzRozet: '在庫あり最安値',
      parcaBasi: '1個あたりの材料費:',
      elektrikEk: (el, top) => `電気代目安 ~${el} · 造形合計目安: <b>${top}</b>`,
      makaradan: (gr, adet) => `${gr} g スプールから <b>${adet}</b> 個出力可能`,
      stokVar: '在庫あり', stokYok: '在庫切れ',
      magazayaGit: 'ショップへ →', tumMagazalar: '全ストアを見る', maliyetHesap: '原価＋利益を計算', akilliSepet: 'まとめ買い最適化',
      altMagazaSayi: (ms, m, u) => (m > 0
        ? `${ms} ms · 他 ${m} 店舗`
        : (u > 0 ? `${ms} ms · 他 ${u} 件の候補` : `${ms} ms`)),
      bulunamadi: '見つかりません', uygunYok: '在庫のある該当フィラメントがありません。',
      durustYok: '在庫がない場合は架空の価格を表示しません。',
      sorguHata: (e) => `照会エラー: ${e}`,
      gcodeGramajYok: (fn) => `「${fn}」内にフィラメント重量が見つかりません。スライサーでG-Codeコメント出力を有効にしてください。`,
      gcodeOkundu: (fn, gr, clr, mat, sr) => `「${fn}」解析完了: ${gr} g ${clr}${mat}${sr}（ローカル処理）`,
      gcodeHata: 'G-Codeファイルを読み込めませんでした。',
      jsonGoster: '{ } API JSON出力を表示', jsonGizle: '{ } API JSON出力を隠す',
      kopyala: 'コピー', kopyalandi: '✓ コピー済み',
      cokluBaslik: 'マルチカラー・複数スプール内訳',
      cokluToplam: '材料費合計:',
      tumuRenk: '指定なし',
      senaryolar: [
        { id: 'pla340', ad: 'PLA · 340 g 黒', malzeme: 'PLA', gramaj: 340, renk: 'Black', sureDk: 260 },
        { id: 'ams4', ad: '4色AMS · 185 g PLA', malzeme: 'PLA', gramaj: 185, renk: 'Black', sureDk: 220,
          slotlar: [
            { slot: 1, malzeme: 'PLA', gramaj: 80, renk: 'Black', hex: '#111827' },
            { slot: 2, malzeme: 'PLA', gramaj: 45, renk: 'White', hex: '#F8FAFC' },
            { slot: 3, malzeme: 'PLA', gramaj: 35, renk: 'Orange', hex: '#F97316' },
            { slot: 4, malzeme: 'PLA', gramaj: 25, renk: 'Blue', hex: '#2563EB' },
          ] },
        { id: 'petg260', ad: 'PETG · 260 g', malzeme: 'PETG', gramaj: 260, renk: 'Black', sureDk: 250 },
        { id: 'tpu110', ad: 'TPU 軟質 · 110 g', malzeme: 'TPU', gramaj: 110, renk: 'Black', sureDk: 190 },
      ],
      renkCipleri: [
        { etiket: '指定なし', deger: '', hex: null },
        { etiket: 'Black', deger: 'Black', hex: '#111827' },
        { etiket: 'White', deger: 'White', hex: '#F8FAFC' },
        { etiket: 'Grey', deger: 'Grey', hex: '#94A3B8' },
        { etiket: 'Orange', deger: 'Orange', hex: '#F97316' },
        { etiket: 'Red', deger: 'Red', hex: '#DC2626' },
        { etiket: 'Blue', deger: 'Blue', hex: '#2563EB' },
      ],
    },
    ru: {
      gecersizGramaj: 'Введите корректный вес в граммах.',
      sorguBekle: 'Запрос…',
      altBaslik: 'Другие выгодные варианты в наличии',
      parcaEtiket: 'за деталь', git: 'Открыть ↗', magazaFallback: 'Магазин',
      enUcuzRozet: 'Лучшая цена в наличии',
      parcaBasi: 'Стоимость материала на деталь:',
      elektrikEk: (el, top) => `Электричество ~${el} · Оценка итого: <b>${top}</b>`,
      makaradan: (gr, adet) => `Из катушки ${gr} г выйдет <b>${adet}</b> шт.`,
      stokVar: 'В наличии', stokYok: 'Нет в наличии',
      magazayaGit: 'В магазин →', tumMagazalar: 'Все магазины', maliyetHesap: 'Калькулятор себестоимости', akilliSepet: 'Умная корзина',
      altMagazaSayi: (ms, m, u) => (m > 0
        ? `${ms} мс · ещё маг.: ${m}`
        : (u > 0 ? `${ms} мс · ещё вариантов: ${u}` : `${ms} мс`)),
      bulunamadi: 'Не найдено', uygunYok: 'В этом регионе пока нет подходящего филамента в наличии.',
      durustYok: 'При отсутствии катушек вымышленные цены не показываются.',
      sorguHata: (e) => `Ошибка запроса: ${e}`,
      gcodeGramajYok: (fn) => `Вес филамента не найден в «${fn}». Включите экспорт комментариев в слайсере.`,
      gcodeOkundu: (fn, gr, clr, mat, sr) => `Файл «${fn}» прочитан локально: ${gr} г ${clr}${mat}${sr}`,
      gcodeHata: 'Не удалось прочитать файл G-Code.',
      jsonGoster: '{ } Показать JSON API', jsonGizle: '{ } Скрыть JSON API',
      kopyala: 'Копировать', kopyalandi: '✓ Скопировано',
      cokluBaslik: 'Разбивка по слотам AMS / мультицвет',
      cokluToplam: 'Итого материал:',
      tumuRenk: 'Любой',
      senaryolar: [
        { id: 'pla340', ad: 'PLA · 340 г Чёрный', malzeme: 'PLA', gramaj: 340, renk: 'Black', sureDk: 260 },
        { id: 'ams4', ad: '4-цвет. AMS · 185 г PLA', malzeme: 'PLA', gramaj: 185, renk: 'Black', sureDk: 220,
          slotlar: [
            { slot: 1, malzeme: 'PLA', gramaj: 80, renk: 'Black', hex: '#111827' },
            { slot: 2, malzeme: 'PLA', gramaj: 45, renk: 'White', hex: '#F8FAFC' },
            { slot: 3, malzeme: 'PLA', gramaj: 35, renk: 'Orange', hex: '#F97316' },
            { slot: 4, malzeme: 'PLA', gramaj: 25, renk: 'Blue', hex: '#2563EB' },
          ] },
        { id: 'petg260', ad: 'PETG · 260 г', malzeme: 'PETG', gramaj: 260, renk: 'Black', sureDk: 250 },
        { id: 'tpu110', ad: 'TPU Гибкий · 110 г', malzeme: 'TPU', gramaj: 110, renk: 'Black', sureDk: 190 },
      ],
      renkCipleri: [
        { etiket: 'Любой', deger: '', hex: null },
        { etiket: 'Чёрный', deger: 'Black', hex: '#111827' },
        { etiket: 'Белый', deger: 'White', hex: '#F8FAFC' },
        { etiket: 'Серый', deger: 'Grey', hex: '#94A3B8' },
        { etiket: 'Оранжевый', deger: 'Orange', hex: '#F97316' },
        { etiket: 'Красный', deger: 'Red', hex: '#DC2626' },
        { etiket: 'Синий', deger: 'Blue', hex: '#2563EB' },
      ],
    },
    it: {
      gecersizGramaj: 'Inserisci un peso valido in grammi.',
      sorguBekle: 'Ricerca…',
      altBaslik: 'Altre offerte convenienti disponibili',
      parcaEtiket: 'per pezzo', git: 'Apri ↗', magazaFallback: 'Negozio',
      enUcuzRozet: 'Miglior prezzo disponibile',
      parcaBasi: 'Costo materiale per pezzo:',
      elektrikEk: (el, top) => `Elettricità ~${el} · Totale stimato: <b>${top}</b>`,
      makaradan: (gr, adet) => `Da una bobina da ${gr} g ottieni <b>${adet}</b> pezzi.`,
      stokVar: 'Disponibile', stokYok: 'Esaurito',
      magazayaGit: 'Vai al negozio →', tumMagazalar: 'Tutti i negozi', maliyetHesap: 'Calcolatore costi', akilliSepet: 'Carrello intelligente',
      altMagazaSayi: (ms, m, u) => (m > 0
        ? `${ms} ms · altri ${m} negozi`
        : (u > 0 ? `${ms} ms · altre ${u} opzioni` : `${ms} ms`)),
      bulunamadi: 'Non trovato', uygunYok: 'Nessun filamento disponibile trovato in questa regione al momento.',
      durustYok: 'Se non ci sono bobine in stock non vengono mostrati prezzi stimati.',
      sorguHata: (e) => `Errore richiesta: ${e}`,
      gcodeGramajYok: (fn) => `Peso del filamento non trovato in "${fn}". Abilita i commenti nel tuo slicer.`,
      gcodeOkundu: (fn, gr, clr, mat, sr) => `"${fn}" letto in locale: ${gr} g ${clr}${mat}${sr}`,
      gcodeHata: 'Impossibile leggere il file G-Code.',
      jsonGoster: '{ } Mostra JSON API', jsonGizle: '{ } Nascondi JSON API',
      kopyala: 'Copia', kopyalandi: '✓ Copiato',
      cokluBaslik: 'Ripartizione slot AMS / multicolore',
      cokluToplam: 'Totale materiale:',
      tumuRenk: 'Qualsiasi',
      senaryolar: [
        { id: 'pla340', ad: 'PLA · 340 g Nero', malzeme: 'PLA', gramaj: 340, renk: 'Black', sureDk: 260 },
        { id: 'ams4', ad: 'AMS 4 colori · 185 g PLA', malzeme: 'PLA', gramaj: 185, renk: 'Black', sureDk: 220,
          slotlar: [
            { slot: 1, malzeme: 'PLA', gramaj: 80, renk: 'Black', hex: '#111827' },
            { slot: 2, malzeme: 'PLA', gramaj: 45, renk: 'White', hex: '#F8FAFC' },
            { slot: 3, malzeme: 'PLA', gramaj: 35, renk: 'Orange', hex: '#F97316' },
            { slot: 4, malzeme: 'PLA', gramaj: 25, renk: 'Blue', hex: '#2563EB' },
          ] },
        { id: 'petg260', ad: 'PETG · 260 g', malzeme: 'PETG', gramaj: 260, renk: 'Black', sureDk: 250 },
        { id: 'tpu110', ad: 'TPU Flessibile · 110 g', malzeme: 'TPU', gramaj: 110, renk: 'Black', sureDk: 190 },
      ],
      renkCipleri: [
        { etiket: 'Qualsiasi', deger: '', hex: null },
        { etiket: 'Nero', deger: 'Black', hex: '#111827' },
        { etiket: 'Bianco', deger: 'White', hex: '#F8FAFC' },
        { etiket: 'Grigio', deger: 'Grey', hex: '#94A3B8' },
        { etiket: 'Arancione', deger: 'Orange', hex: '#F97316' },
        { etiket: 'Rosso', deger: 'Red', hex: '#DC2626' },
        { etiket: 'Blu', deger: 'Blue', hex: '#2563EB' },
      ],
    },
    cn: {
      gecersizGramaj: '请输入有效的耗材重量（克）。',
      sorguBekle: '正在查询…',
      altBaslik: '其他有货低价选项',
      parcaEtiket: '单件', git: '前往 ↗', magazaFallback: '店铺',
      enUcuzRozet: '有货最低价',
      parcaBasi: '单件材料成本：',
      elektrikEk: (el, top) => `电费约 ${el} · 预计打印总成本：<b>${top}</b>`,
      makaradan: (gr, adet) => `每卷 ${gr} g 料盘可打 <b>${adet}</b> 件`,
      stokVar: '有货', stokYok: '缺货',
      magazayaGit: '前往店铺 →', tumMagazalar: '查看全部店铺', maliyetHesap: '成本与利润计算', akilliSepet: '智能购物车',
      altMagazaSayi: (ms, m, u) => (m > 0
        ? `${ms} ms · 另外 ${m} 家店铺`
        : (u > 0 ? `${ms} ms · 另外 ${u} 个选项` : `${ms} ms`)),
      bulunamadi: '未找到', uygunYok: '当前区域暂无符合条件的有货耗材。',
      durustYok: '若该材料缺货，系统绝不编造虚构价格。',
      sorguHata: (e) => `请求失败：${e}`,
      gcodeGramajYok: (fn) => `在「${fn}」中未找到耗材重量，请在切片软件中开启 G-Code 注释导出。`,
      gcodeOkundu: (fn, gr, clr, mat, sr) => `已在本地解析「${fn}」：${gr} g ${clr}${mat}${sr}`,
      gcodeHata: '无法读取 G-Code 文件。',
      jsonGoster: '{ } 显示 API JSON 返回', jsonGizle: '{ } 隐藏 API JSON',
      kopyala: '复制', kopyalandi: '✓ 已复制',
      cokluBaslik: '多色 / AMS 多料盘费用明细',
      cokluToplam: '合计材料费：',
      tumuRenk: '不限',
      senaryolar: [
        { id: 'pla340', ad: 'PLA · 340 g 黑色', malzeme: 'PLA', gramaj: 340, renk: 'Black', sureDk: 260 },
        { id: 'ams4', ad: '4色 AMS · 185 g PLA', malzeme: 'PLA', gramaj: 185, renk: 'Black', sureDk: 220,
          slotlar: [
            { slot: 1, malzeme: 'PLA', gramaj: 80, renk: 'Black', hex: '#111827' },
            { slot: 2, malzeme: 'PLA', gramaj: 45, renk: 'White', hex: '#F8FAFC' },
            { slot: 3, malzeme: 'PLA', gramaj: 35, renk: 'Orange', hex: '#F97316' },
            { slot: 4, malzeme: 'PLA', gramaj: 25, renk: 'Blue', hex: '#2563EB' },
          ] },
        { id: 'petg260', ad: 'PETG · 260 g', malzeme: 'PETG', gramaj: 260, renk: 'Black', sureDk: 250 },
        { id: 'tpu110', ad: 'TPU 柔性 · 110 g', malzeme: 'TPU', gramaj: 110, renk: 'Black', sureDk: 190 },
      ],
      renkCipleri: [
        { etiket: '不限', deger: '', hex: null },
        { etiket: '黑色', deger: 'Black', hex: '#111827' },
        { etiket: '白色', deger: 'White', hex: '#F8FAFC' },
        { etiket: '灰色', deger: 'Grey', hex: '#94A3B8' },
        { etiket: '橙色', deger: 'Orange', hex: '#F97316' },
        { etiket: '红色', deger: 'Red', hex: '#DC2626' },
        { etiket: '蓝色', deger: 'Blue', hex: '#2563EB' },
      ],
    },
  }[ORTAM_DIL] || {};

  let aktifSureDk = null;
  let aktifSlotlar = null;
  let aktifSenaryoId = null;

  const tl = (n) => Number(n || 0).toLocaleString('tr-TR', {
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  });
  const fPara = (n) => (ORTAM_DIL === 'tr'
    ? ('₺' + tl(n))
    : (typeof window.formatPara === 'function'
      ? window.formatPara(n, ORTAM_PARA, ORTAM_YEREL)
      : Number(n || 0).toLocaleString(ORTAM_YEREL, { style: 'currency', currency: ORTAM_PARA })));

  const kac = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));

  const RENK_ADLARI = {
    '000000': 'Siyah', ffffff: 'Beyaz', ff0000: 'Kırmızı', '00ff00': 'Yeşil',
    '0000ff': 'Mavi', ffff00: 'Sarı', ffa500: 'Turuncu', '800080': 'Mor',
    ffc0cb: 'Pembe', '808080': 'Gri', c0c0c0: 'Gümüş', a52a2a: 'Kahverengi',
  };

  function gcodeHexRenk(hex) {
    const k = String(hex || '').replace('#', '').toLowerCase();
    if (!/^[0-9a-f]{6}$/.test(k)) return '';
    if (RENK_ADLARI[k]) return RENK_ADLARI[k];
    const h = [parseInt(k.slice(0, 2), 16), parseInt(k.slice(2, 4), 16), parseInt(k.slice(4, 6), 16)];
    let en = '';
    let minD = 1e9;
    for (const [kod, ad] of Object.entries(RENK_ADLARI)) {
      const r = [parseInt(kod.slice(0, 2), 16), parseInt(kod.slice(2, 4), 16), parseInt(kod.slice(4, 6), 16)];
      const d = (h[0] - r[0]) ** 2 + (h[1] - r[1]) ** 2 + (h[2] - r[2]) ** 2;
      if (d < minD) { minD = d; en = ad; }
    }
    return minD <= 3 * (45 ** 2) ? en : '';
  }

  function gcodeMetinAyr(metin) {
    const sayiListesi = (str) => (String(str || '').match(/\d+(?:[.,]\d+)?/g) || [])
      .map((x) => parseFloat(x.replace(',', '.')))
      .filter((n) => Number.isFinite(n) && n >= 0);
    const sayiTopla = (str) => {
      const nums = sayiListesi(str).filter((n) => n > 0);
      return nums.length ? Math.round(nums.reduce((a, b) => a + b, 0) * 100) / 100 : null;
    };

    let slicerAdi = null;
    if (/BambuStudio|Bambu Studio/i.test(metin)) slicerAdi = 'Bambu Studio';
    else if (/OrcaSlicer/i.test(metin)) slicerAdi = 'OrcaSlicer';
    else if (/PrusaSlicer/i.test(metin)) slicerAdi = 'PrusaSlicer';
    else if (/Creality[\s_-]*Print/i.test(metin)) slicerAdi = 'Creality Print';
    else if (/Cura_SteamEngine|UltiMaker Cura|;\s*Filament used:|;\s*FLAVOR:/i.test(metin)) slicerAdi = 'UltiMaker Cura';

    let hamGramListesi = [];
    let g = null;
    for (const re of [
      /;\s*filament used \[g\]\s*[:=]\s*([^\r\n]+)/gi,
      /;\s*total filament (?:used|weight) \[g\]\s*[:=]\s*([^\r\n]+)/gi,
      /;\s*filament_used_g\s*[:=]\s*([^\r\n]+)/gi,
    ]) {
      for (const m of metin.matchAll(re)) {
        const l = sayiListesi(m[1]);
        const v = sayiTopla(m[1]);
        if (/filament used \[g\]|filament_used_g/i.test(re.source) && l.length >= 1 && !hamGramListesi.length) {
          hamGramListesi = l;
        }
        if (v && (g == null || v > g)) g = v;
      }
    }

    let metre = null;
    for (const m of metin.matchAll(/;\s*filament used \[mm\]\s*[:=]\s*([^\r\n]+)/gi)) {
      const mm = sayiTopla(m[1]);
      if (mm) {
        metre = Math.round((mm / 1000) * 100) / 100;
        if (g == null) g = Math.round(metre * 2.98 * 100) / 100;
      }
    }
    if (metre == null) {
      const cm = metin.match(/;\s*Filament used:\s*([\d.,]+)\s*m\b/i);
      if (cm) {
        const mtr = parseFloat(cm[1].replace(',', '.'));
        if (Number.isFinite(mtr) && mtr > 0) {
          metre = Math.round(mtr * 100) / 100;
          if (g == null) g = Math.round(mtr * 2.98 * 100) / 100;
        }
      }
    }

    const mmMat = metin.match(/;\s*filament_type\s*=\s*([^\r\n]+)/i);
    const matListesi = mmMat
      ? mmMat[1].trim().split(/[;,]+/).map(s => s.trim().replace(/[^A-Za-z0-9+\-]/g, '').toUpperCase()).filter(Boolean)
      : [];

    const rmRenk = metin.match(/;\s*filament_colou?r\s*=\s*([^\r\n]+)/i);
    const hexListesi = rmRenk ? (rmRenk[1].match(/#[0-9a-f]{6}/gi) || []) : [];

    // Çoklu ekstrüder / AMS slotlarını birleştir
    const slotlar = [];
    if (hamGramListesi.length > 1) {
      hamGramListesi.forEach((sg, idx) => {
        if (sg > 0.1) {
          const hex = hexListesi[idx] || null;
          slotlar.push({
            slot: idx + 1,
            gramaj: Math.round(sg * 100) / 100,
            malzeme: matListesi[idx] || matListesi[0] || 'PLA',
            hex,
            renk: hex ? gcodeHexRenk(hex) : '',
          });
        }
      });
    }

    // Baskın slot: en fazla gram harcanan malzeme ve rengi
    const baskin = slotlar.length
      ? [...slotlar].sort((a, b) => b.gramaj - a.gramaj)[0]
      : null;
    const mat = (baskin && baskin.malzeme) || matListesi[0] || '';
    const clr = (baskin && baskin.renk) || (hexListesi[0] ? gcodeHexRenk(hexListesi[0]) : '');

    let sureDk = null;
    const tm = metin.match(/;\s*estimated printing time[^:=\r\n]*[:=]\s*([^\r\n]+)/i);
    if (tm) {
      const s = tm[1];
      const d = s.match(/(\d+)\s*d/i);
      const h = s.match(/(\d+)\s*h/i);
      const m = s.match(/(\d+)\s*m\b/i);
      const top = (d ? +d[1] * 1440 : 0) + (h ? +h[1] * 60 : 0) + (m ? +m[1] : 0);
      if (top > 0) sureDk = top;
    } else {
      const ct = metin.match(/;\s*TIME:\s*(\d+)/i);
      if (ct && Number(ct[1]) > 0) sureDk = Math.round(Number(ct[1]) / 60);
    }

    const katmanM = metin.match(/;\s*layer_height\s*[:=]\s*([\d.,]+)/i);
    const nozulM = metin.match(/;\s*nozzle_diameter\s*[:=]\s*([\d.,]+)/i);

    return {
      gramaj: g,
      malzeme: mat,
      renk: clr,
      sureDk,
      slicerAdi,
      metre,
      katmanMm: katmanM ? katmanM[1].replace(',', '.') : null,
      nozulMm: nozulM ? nozulM[1].replace(',', '.') : null,
      slotlar,
    };
  }

  function senaryoButonlariniCiz() {
    if (!senaryoAlan || !Array.isArray(SL_SZ.senaryolar)) return;
    senaryoAlan.innerHTML = SL_SZ.senaryolar.map((s) =>
      `<button type="button" class="sl-senaryo-btn${aktifSenaryoId === s.id ? ' etkin' : ''}" data-senaryo="${kac(s.id)}">${kac(s.ad)}</button>`
    ).join('');
    senaryoAlan.querySelectorAll('.sl-senaryo-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const s = SL_SZ.senaryolar.find((x) => x.id === btn.dataset.senaryo);
        if (!s) return;
        aktifSenaryoId = s.id;
        if (malzeme) malzeme.value = s.malzeme;
        if (gramaj) gramaj.value = String(s.gramaj);
        if (renk) renk.value = s.renk || '';
        aktifSureDk = s.sureDk || null;
        aktifSlotlar = Array.isArray(s.slotlar) ? s.slotlar : null;
        senaryoButonlariniCiz();
        renkCipleriniCiz();
        if (aktifSlotlar && gcodeOzet) {
          gcodeOzetiGoster({
            dosyaAdi: s.ad,
            slicerAdi: 'AMS / Multi-Color',
            gramaj: s.gramaj,
            malzeme: s.malzeme,
            renk: s.renk,
            sureDk: s.sureDk,
            slotlar: aktifSlotlar,
          });
        } else if (gcodeOzet) {
          gcodeOzet.hidden = true;
        }
        sorgula();
      });
    });
  }

  function renkCipleriniCiz() {
    if (!renkCipAlan || !Array.isArray(SL_SZ.renkCipleri)) return;
    const mevcut = String(renk?.value || '').trim().toLowerCase();
    renkCipAlan.innerHTML = SL_SZ.renkCipleri.map((c) => {
      const etkin = c.deger.toLowerCase() === mevcut;
      const nokta = c.hex ? `<span class="sl-renk-nokta" style="background:${c.hex}"></span>` : '';
      return `<button type="button" class="sl-renk-cip${etkin ? ' etkin' : ''}" data-renk="${kac(c.deger)}">${nokta}${kac(c.etiket)}</button>`;
    }).join('');
    renkCipAlan.querySelectorAll('.sl-renk-cip').forEach((btn) => {
      btn.addEventListener('click', () => {
        aktifSenaryoId = null;
        aktifSlotlar = null;
        if (renk) renk.value = btn.dataset.renk || '';
        senaryoButonlariniCiz();
        renkCipleriniCiz();
        sorgula();
      });
    });
  }

  function gcodeOzetiGoster({ dosyaAdi, slicerAdi, gramaj: gr, malzeme: mat, renk: clr, sureDk, katmanMm, nozulMm, metre, slotlar }) {
    if (!gcodeOzet) return;
    gcodeOzet.hidden = false;
    gcodeOzet.className = 'sl-gcode-ozet';
    const sureTxt = sureDk ? ` · ⏱️ ${Math.floor(sureDk / 60)} sa ${sureDk % 60} dk` : '';
    const bas = SL_SZ.gcodeOkundu(dosyaAdi, gr, clr ? clr + ' ' : '', mat || 'PLA', sureTxt);
    const metaParcalari = [
      slicerAdi ? `<span class="sl-slot-cip">🧩 ${kac(slicerAdi)}</span>` : '',
      katmanMm ? `<span class="sl-slot-cip">📐 ${kac(katmanMm)} mm</span>` : '',
      nozulMm ? `<span class="sl-slot-cip">🕳️ ${kac(nozulMm)} mm</span>` : '',
      metre ? `<span class="sl-slot-cip">🧵 ${kac(metre)} m</span>` : '',
    ];
    if (Array.isArray(slotlar) && slotlar.length > 1) {
      for (const sl of slotlar) {
        const nokta = sl.hex ? `<span class="sl-renk-nokta" style="background:${kac(sl.hex)}"></span>` : '';
        metaParcalari.push(`<span class="sl-slot-cip">${nokta}T${sl.slot}: ${sl.gramaj}g ${kac(sl.malzeme)}</span>`);
      }
    }
    gcodeOzet.innerHTML = `<div>${kac(bas)}</div>`
      + (metaParcalari.filter(Boolean).length ? `<div class="sl-gcode-meta">${metaParcalari.join('')}</div>` : '');
  }

  async function cokluSlotSorgula(slotlar, istekId) {
    if (!cokluOzet) return;
    if (!Array.isArray(slotlar) || slotlar.length < 2) {
      cokluOzet.hidden = true;
      cokluOzet.innerHTML = '';
      return;
    }
    try {
      const yanitlar = await Promise.all(slotlar.map(async (sl) => {
        const qs = new URLSearchParams({ malzeme: sl.malzeme || 'PLA', gramaj: String(sl.gramaj), kaynak: 'web-ams' });
        if (sl.renk) qs.set('renk', sl.renk);
        if (ORTAM_MARKET !== 'tr') qs.set('market', ORTAM_MARKET);
        const r = await fetch('/api/embed/oner?' + qs.toString());
        const d = await r.json();
        return { sl, d };
      }));
      if (istekId !== istekNo) return;
      let toplamMaliyet = 0;
      const satirlar = yanitlar.map(({ sl, d }) => {
        const u = d?.status === 'success' ? d.enUcuz : null;
        if (u && Number(u.parcaBasiMaliyet) > 0) toplamMaliyet += Number(u.parcaBasiMaliyet);
        const nokta = sl.hex ? `<span class="sl-renk-nokta" style="background:${kac(sl.hex)}"></span>` : '';
        return `<div class="sl-coklu-satir">
          <span class="sl-coklu-slot-etiket">${nokta}Slot ${sl.slot} · ${sl.gramaj} g ${kac(sl.malzeme)}</span>
          <span class="sl-coklu-urun">${u ? `${kac(u.magaza)} · ${kac(u.urunAdi)}` : kac(SL_SZ.uygunYok)}</span>
          <span class="sl-coklu-tutar">${u ? kac(fPara(u.parcaBasiMaliyet)) : '—'}</span>
          ${u ? `<a class="sl-alt-link" href="${kac(u.yonlendirmeLinki || u.hamLink)}" target="_blank" rel="noopener sponsored">${SL_SZ.git}</a>` : ''}
        </div>`;
      }).join('');
      cokluOzet.hidden = false;
      cokluOzet.innerHTML = `
        <div class="sl-coklu-ust">
          <span class="sl-coklu-baslik">🎨 ${kac(SL_SZ.cokluBaslik)} (${slotlar.length})</span>
          <span class="sl-coklu-toplam">${kac(SL_SZ.cokluToplam)} ${kac(fPara(toplamMaliyet))}</span>
        </div>
        ${satirlar}`;
    } catch {
      cokluOzet.hidden = true;
    }
  }

  let istekNo = 0;

  async function sorgula() {
    const g = Number(gramaj?.value);
    if (!Number.isFinite(g) || g <= 0) {
      sonuc.innerHTML = `<span class="sl-hata">${kac(SL_SZ.gecersizGramaj)}</span>`;
      if (cokluOzet) cokluOzet.hidden = true;
      return;
    }

    const benim = ++istekNo;
    sonuc.innerHTML = `<span class="sl-bekle">${kac(SL_SZ.sorguBekle)}</span>`;

    const qs = new URLSearchParams({
      malzeme: malzeme.value || 'PLA',
      gramaj: String(g),
      kaynak: 'web-demo',
    });
    const r = String(renk?.value || '').trim();
    if (r) qs.set('renk', r);
    if (aktifSureDk) qs.set('sureDk', String(aktifSureDk));
    if (ORTAM_MARKET !== 'tr') qs.set('market', ORTAM_MARKET);

    try {
      const t0 = performance.now();
      const res = await fetch('/api/embed/oner?' + qs.toString());
      const ms = Math.round(performance.now() - t0);
      const v = await res.json();
      if (benim !== istekNo) return;

      if (v.status === 'success' && v.enUcuz) {
        const u = v.enUcuz;
        const altlar = Array.isArray(v.enIyiAlternatifler) ? v.enIyiAlternatifler.slice(1, 4) : [];
        const altHtml = altlar.length ? `
          <div class="sl-alt-kutu">
            <div class="sl-alt-baslik">${SL_SZ.altBaslik}</div>
            <div class="sl-alt-liste">
              ${altlar.map((a) => `
                <div class="sl-alt-satir">
                  <span class="sl-alt-ad"><b>${kac(a.magaza || SL_SZ.magazaFallback)}</b> · ${kac(a.urunAdi)}</span>
                  <span class="sl-alt-fiyat">${kac(fPara(a.fiyat))} <small>(${SL_SZ.parcaEtiket} ${kac(fPara(a.parcaBasiMaliyet))})</small></span>
                  <a class="sl-alt-link" href="${kac(a.yonlendirmeLinki || a.hamLink)}" target="_blank" rel="noopener sponsored">${SL_SZ.git}</a>
                </div>
              `).join('')}
            </div>
          </div>` : '';

        const elektrikSatir = (v.elektrikTahmini != null && v.toplamBaskiMaliyeti != null)
          ? `<span class="sl-sonuc-detay">⚡ ${SL_SZ.elektrikEk(kac(fPara(v.elektrikTahmini)), kac(fPara(v.toplamBaskiMaliyeti)))}</span>`
          : '';

        sonuc.innerHTML = `
          <div class="sl-sonuc-kart">
            <div class="sl-sonuc-sol">
              <span class="sl-sonuc-rozet">${SL_SZ.enUcuzRozet}</span>
              <span class="sl-sonuc-site">${kac(u.magaza)}</span>
              <span class="sl-sonuc-fiyat">${kac(fPara(u.fiyat))} <small style="font-size:13px;font-weight:600">(${kac(fPara(u.tlKg))}/kg)</small></span>
              <span class="sl-sonuc-urun">${kac(u.urunAdi)}</span>
              <span class="sl-sonuc-detay">
                ${SL_SZ.parcaBasi} <b>${kac(fPara(u.parcaBasiMaliyet))}</b>
                · ${SL_SZ.makaradan(u.makaraGram || 1000, u.makaradanCikanAdet)}
                · ${u.stok ? SL_SZ.stokVar : SL_SZ.stokYok}
              </span>
              ${elektrikSatir}
            </div>
            <div class="sl-sonuc-aksiyonlar">
              <a class="sl-sonuc-btn" href="${kac(u.yonlendirmeLinki || u.hamLink)}"
                 target="_blank" rel="noopener sponsored">${SL_SZ.magazayaGit}</a>
              <div class="sl-sonuc-alt-btnler">
                ${u.karsilastirmaUrl ? `<a class="sl-mini-link" href="${kac(u.karsilastirmaUrl)}">${SL_SZ.tumMagazalar}</a>` : ''}
                ${v.maliyetUrl ? `<a class="sl-mini-link" href="${kac(v.maliyetUrl)}">${SL_SZ.maliyetHesap}</a>` : ''}
                ${v.sepetUrl ? `<a class="sl-mini-link" href="${kac(v.sepetUrl)}">${SL_SZ.akilliSepet}</a>` : ''}
              </div>
            </div>
          </div>
          <p class="sl-sonuc-not">${kac(v.bildirimMetni)}</p>
          ${altHtml}
          <p class="sl-sonuc-sure">${SL_SZ.altMagazaSayi(ms, Number(v.alternatifMagazaSayisi) || 0, Number(v.alternatifSayisi) || 0)}</p>`;
      } else {
        sonuc.innerHTML = `
          <div class="sl-sonuc-kart sl-bos-kart">
            <div class="sl-sonuc-sol">
              <span class="sl-sonuc-rozet sl-rozet-uyari">${SL_SZ.bulunamadi}</span>
              <span class="sl-sonuc-detay">${kac(v.bildirimMetni || v.hata || SL_SZ.uygunYok)}</span>
              <span class="sl-sonuc-detay">${SL_SZ.durustYok}</span>
            </div>
          </div>
          <p class="sl-sonuc-sure">⚡ ${ms} ms</p>`;
      }
      if (jsonKutu) jsonKutu.textContent = JSON.stringify(v, null, 2);
      if (jsonBar) jsonBar.hidden = false;
      cokluSlotSorgula(aktifSlotlar, benim);
    } catch (e) {
      if (benim !== istekNo) return;
      sonuc.innerHTML = `<span class="sl-hata">${SL_SZ.sorguHata(kac(String(e?.message || e)))}</span>`;
    }
  }

  async function gcodeDosyaOku(file) {
    if (!file) return;
    try {
      const bas = await file.slice(0, 16384).text();
      const son = file.size > 16384 ? await file.slice(Math.max(0, file.size - 65536)).text() : '';
      const meta = gcodeMetinAyr(bas + '\n' + son);
      if (!meta.gramaj) {
        if (gcodeOzet) {
          gcodeOzet.hidden = false;
          gcodeOzet.className = 'sl-gcode-ozet uyari';
          gcodeOzet.textContent = SL_SZ.gcodeGramajYok(file.name);
        }
        return;
      }
      aktifSenaryoId = null;
      aktifSlotlar = meta.slotlar && meta.slotlar.length > 1 ? meta.slotlar : null;
      if (gramaj) gramaj.value = String(Math.round(meta.gramaj));
      if (meta.malzeme && malzeme) {
        const eslesen = [...malzeme.options].find((o) => o.value.toUpperCase() === meta.malzeme
          || (meta.malzeme.startsWith('PLA') && !meta.malzeme.includes('CF') && o.value === 'PLA'));
        if (eslesen) malzeme.value = eslesen.value;
      }
      if (renk) renk.value = meta.renk || '';
      aktifSureDk = meta.sureDk || null;
      senaryoButonlariniCiz();
      renkCipleriniCiz();
      gcodeOzetiGoster({ dosyaAdi: file.name, ...meta });
      sorgula();
    } catch {
      if (gcodeOzet) {
        gcodeOzet.hidden = false;
        gcodeOzet.className = 'sl-gcode-ozet uyari';
        gcodeOzet.textContent = SL_SZ.gcodeHata;
      }
    }
  }

  if (dropAlani && gcodeInput) {
    dropAlani.addEventListener('click', () => gcodeInput.click());
    dropAlani.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); gcodeInput.click(); }
    });
    dropAlani.addEventListener('dragover', (e) => { e.preventDefault(); dropAlani.classList.add('uzerinde'); });
    dropAlani.addEventListener('dragleave', () => dropAlani.classList.remove('uzerinde'));
    dropAlani.addEventListener('drop', (e) => {
      e.preventDefault();
      dropAlani.classList.remove('uzerinde');
      const f = e.dataTransfer?.files?.[0];
      if (f) gcodeDosyaOku(f);
    });
    gcodeInput.addEventListener('change', () => {
      const f = gcodeInput.files?.[0];
      if (f) gcodeDosyaOku(f);
    });
  }

  if (jsonToggle && jsonKutu) {
    jsonToggle.addEventListener('click', () => {
      jsonKutu.hidden = !jsonKutu.hidden;
      jsonToggle.textContent = jsonKutu.hidden ? SL_SZ.jsonGoster : SL_SZ.jsonGizle;
    });
  }

  document.querySelectorAll('pre.sl-kod').forEach((pre) => {
    const sar = document.createElement('div');
    sar.className = 'sl-kod-sar';
    pre.parentNode.insertBefore(sar, pre);
    sar.appendChild(pre);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'sl-kopyala-btn';
    btn.textContent = SL_SZ.kopyala;
    btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(pre.textContent || '');
        btn.textContent = SL_SZ.kopyalandi;
        setTimeout(() => { btn.textContent = SL_SZ.kopyala; }, 1500);
      } catch { /* yoksay */ }
    });
    sar.appendChild(btn);
  });

  const manuelDegisiklik = () => {
    aktifSenaryoId = null;
    aktifSlotlar = null;
    senaryoButonlariniCiz();
    renkCipleriniCiz();
    sorgula();
  };
  malzeme.addEventListener('change', manuelDegisiklik);
  gramaj.addEventListener('change', manuelDegisiklik);
  renk.addEventListener('input', () => renkCipleriniCiz());
  renk.addEventListener('change', manuelDegisiklik);

  senaryoButonlariniCiz();
  renkCipleriniCiz();
  sorgula();
})();
