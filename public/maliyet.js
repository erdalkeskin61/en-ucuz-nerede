/**
 * 🧮 3D Baskı Maliyet & Kârlılık Hesaplayıcı (2026-11-04)
 *
 * Tasarım hedefi: slider oynarken 0 ms gecikmeyle güncellenen bento panel.
 * Bu yüzden hesap TAMAMEN istemcide yapılır; sunucuya yalnızca (a) yazıcı
 * şablonları, (b) canlı filament fiyatları için ve (c) teklif doğrulaması
 * için gidilir. Kritik kural: hesap formülü `src/baskiMaliyet.js` ile BİREBİR
 * aynıdır — sunucu doğrulaması ile istemci sonucu tutmazsa kullanıcı yanıltılmış
 * olur.
 *
 * DÜRÜSTLÜK: canlı filament listesi boşsa uydurma fiyat gösterilmez; manuel
 * girişe yönlendirilir. CTA yalnızca gerçek, stoklu bir kayıt varsa görünür.
 */
(() => {
  'use strict';

  /* ---------------- Bölgesel Ortam & Sabitler ---------------- */
  const ORTAM = (typeof window !== 'undefined' && window.BASKI_HESAP_ORTAM) || {};
  const ORTAM_DIL = ORTAM.dil || 'tr';
  const ORTAM_MARKET = ORTAM.market || 'tr';
  const ORTAM_PARA = ORTAM.currency || 'TRY';
  const ORTAM_YEREL = ORTAM.yerel || 'tr-TR';
  const M_VAR = ORTAM.maliyetVarsayilan || {};

  const M_SZ = {
    tr: {
      sureTahmini: (s) => `süre tahmini (${s} sa) · hammadde + elektrik + amortisman`,
      maliyetBas: 'Maliyet (Başabaş)', hobi: 'Dost İşi / Hobi', atolye: 'Standart Atölye', ticari: 'Ticari / Özel Tasarım',
      karsiz: 'kârsız', karOran: (y, x) => `%${y} kâr · ${x}x`,
      ctaMetin: (fKg, site) => `Bu modeli en ekonomik maliyetle basabileceğiniz filament şu anda <b>${fKg}/kg</b> ile <b>${site || 'mağaza'}</b> mağazasında stokta.`,
      ctaBtn: (fKg) => `En Ucuz Filamenti Satın Al (${fKg}) →`,
      varsayim: (guc, el, amp, sureTah, gs) => `<b>Kullanılan varsayımlar:</b> ${guc} W yazıcı gücü · ${el}/kWh elektrik · ${amp}/saat amortisman${sureTah ? ` · süre gramajdan tahmin edildi (${gs} g/sa)` : ''}. Fiyatlar <b>KDV hariçtir</b>. Filament fiyatı canlı radar taramasından gelir.`,
      sureIpucuTah: (gs) => `Tahmini süre — gramajdan hesaplandı (${gs} g/saat). Dilimleyiciden okuduğunuz süreyi girin.`,
      sureIpucuN: 'Dilimleyicideki tahmini süre.',
      canliYok: 'Canlı filamente ulaşılamadı. <a href="#" id="manuelGec">Manuel fiyat girin</a> ya da radarın taranmasını bekleyin.',
      ozelAd: 'Özel / Manuel giriş', ozelKisa: 'Özel',
      sunucuHata: 'Canlı filament fiyatları alınamadı (sunucuya ulaşılamadı).',
    },
    en: {
      sureTahmini: (s) => `est. time (${s} hr) · material + electricity + depreciation`,
      maliyetBas: 'Break-even Cost', hobi: 'Hobby / Friend', atolye: 'Standard Workshop', ticari: 'Commercial / Custom',
      karsiz: 'no profit', karOran: (y, x) => `${y}% margin · ${x}x`,
      dolulukKel: 'infill', karDahil: (yuz, kr) => `Includes ${yuz} workshop margin · profit ${kr}`,
      ctaMetin: (fKg, site) => `Lowest-cost in-stock spool for this print is currently <b>${fKg}/kg</b> at <b>${site || 'store'}</b>.`,
      ctaBtn: (fKg) => `Buy Cheapest Filament (${fKg}) →`,
      varsayim: (guc, el, amp, sureTah, gs) => `<b>Assumptions:</b> ${guc} W printer power · ${el}/kWh electricity · ${amp}/hr depreciation${sureTah ? ` · time estimated from weight (${gs} g/hr)` : ''}. Prices exclude tax and reflect live regional scans.`,
      sureIpucuTah: (gs) => `Estimated print time from weight (${gs} g/hr). Enter your slicer time for exact results.`,
      sureIpucuN: 'Estimated print time from slicer.',
      canliYok: 'No cached live filament in this region yet. <a href="#" id="manuelGec">Enter manual price</a> or wait for scan updates.',
      ozelAd: 'Custom / Manual input', ozelKisa: 'Custom',
      sunucuHata: 'Could not reach server for live filament prices.',
    },
    fr: {
      sureTahmini: (s) => `durée est. (${s} h) · matière + électricité + amortissement`,
      maliyetBas: 'Prix coûtant', hobi: 'Loisir / Ami', atolye: 'Atelier Standard', ticari: 'Commercial / Pro',
      karsiz: 'sans marge', karOran: (y, x) => `marge ${y} % · ${x}x`,
      dolulukKel: 'remplissage', karDahil: (yuz, kr) => `Marge atelier ${yuz} incluse · marge ${kr}`,
      ctaMetin: (fKg, site) => `La bobine la plus économique en stock est actuellement à <b>${fKg}/kg</b> chez <b>${site || 'boutique'}</b>.`,
      ctaBtn: (fKg) => `Acheter le filament le moins cher (${fKg}) →`,
      varsayim: (guc, el, amp, sureTah, gs) => `<b>Hypothèses :</b> puissance ${guc} W · électricité ${el}/kWh · amortissement ${amp}/h${sureTah ? ` · durée estimée (${gs} g/h)` : ''}. Prix hors TVA issus de l’analyse régionale.`,
      sureIpucuTah: (gs) => `Durée estimée d’après le poids (${gs} g/h). Saisissez la durée du slicer pour plus de précision.`,
      sureIpucuN: 'Durée estimée issue du slicer.',
      canliYok: 'Aucune bobine en cache pour cette région. <a href="#" id="manuelGec">Saisir un prix manuel</a> ou patienter.',
      ozelAd: 'Personnalisé / Saisie manuelle', ozelKisa: 'Manuel',
      sunucuHata: 'Impossible de charger les prix des filaments.',
    },
    ja: {
      sureTahmini: (s) => `予想時間 (${s} 時間) · 材料 + 電気 + 償却`,
      maliyetBas: '原価（損益分岐）', hobi: '趣味・実費', atolye: '標準工房価格', ticari: '商用・受注販売',
      karsiz: '利益なし', karOran: (y, x) => `利益 ${y}% · ${x}倍`,
      dolulukKel: 'インフィル', karDahil: (yuz, kr) => `工房利益 ${yuz} 込み · 利益 ${kr}`,
      ctaMetin: (fKg, site) => `このモデルに最安の在庫ありフィラメントは <b>${site || 'ショップ'}</b> の <b>${fKg}/kg</b> です。`,
      ctaBtn: (fKg) => `最安フィラメントを購入 (${fKg}) →`,
      varsayim: (guc, el, amp, sureTah, gs) => `<b>計算前提:</b> 消費電力 ${guc} W · 電気代 ${el}/kWh · 償却費 ${amp}/時間${sureTah ? ` · 重量から推定 (${gs} g/h)` : ''}。税抜参考値（地域スキャン連動）。`,
      sureIpucuTah: (gs) => `重量から推定された時間 (${gs} g/h)。スライサーの時間を入力するとより正確です。`,
      sureIpucuN: 'スライサーの予想時間。',
      canliYok: 'この地域のライブ価格がまだ取得されていません。<a href="#" id="manuelGec">手動価格を入力</a>してください。',
      ozelAd: 'カスタム / 手動入力', ozelKisa: 'カスタム',
      sunucuHata: 'ライブフィラメント価格を取得できませんでした。',
    },
    ru: {
      sureTahmini: (s) => `оценка времени (${s} ч) · материал + электричество + амортизация`,
      maliyetBas: 'Себестоимость (в ноль)', hobi: 'Хобби / Для друзей', atolye: 'Стандарт мастерской', ticari: 'Коммерческая / На заказ',
      karsiz: 'без наценки', karOran: (y, x) => `наценка ${y}% · ${x}x`,
      dolulukKel: 'заполнение', karDahil: (yuz, kr) => `Включая наценку ${yuz} · прибыль ${kr}`,
      ctaMetin: (fKg, site) => `Самая выгодная катушка в наличии — <b>${fKg}/кг</b> в магазине <b>${site || 'магазин'}</b>.`,
      ctaBtn: (fKg) => `Купить выгодный филамент (${fKg}) →`,
      varsayim: (guc, el, amp, sureTah, gs) => `<b>Допущения:</b> мощность ${guc} Вт · электричество ${el}/кВт·ч · амортизация ${amp}/ч${sureTah ? ` · время оценено по весу (${gs} г/ч)` : ''}. Цены ориентировочные, по данным регионального сканирования.`,
      sureIpucuTah: (gs) => `Оценка времени по весу (${gs} г/ч). Для точности введите время из слайсера.`,
      sureIpucuN: 'Расчётное время печати из слайсера.',
      canliYok: 'В этом регионе пока нет кэшированных катушек. <a href="#" id="manuelGec">Введите цену вручную</a>.',
      ozelAd: 'Своя / Ручная цена', ozelKisa: 'Вручную',
      sunucuHata: 'Не удалось загрузить живые цены филамента.',
    },
    it: {
      sureTahmini: (s) => `tempo stimato (${s} h) · materiale + elettricità + ammortamento`,
      maliyetBas: 'Solo costo (pareggio)', hobi: 'Hobby / Amici', atolye: 'Standard laboratorio', ticari: 'Commerciale / Su misura',
      karsiz: 'senza margine', karOran: (y, x) => `margine ${y}% · ${x}x`,
      dolulukKel: 'riempimento', karDahil: (yuz, kr) => `Incluso margine ${yuz} · profitto ${kr}`,
      ctaMetin: (fKg, site) => `La bobina più conveniente disponibile è <b>${fKg}/kg</b> su <b>${site || 'negozio'}</b>.`,
      ctaBtn: (fKg) => `Acquista filamento al miglior prezzo (${fKg}) →`,
      varsayim: (guc, el, amp, sureTah, gs) => `<b>Ipotesi:</b> potenza ${guc} W · elettricità ${el}/kWh · usura ${amp}/h${sureTah ? ` · durata stimata dal peso (${gs} g/h)` : ''}. Prezzi indicativi dai negozi regionali.`,
      sureIpucuTah: (gs) => `Durata stimata dal peso (${gs} g/h). Per maggiore precisione inserisci il tempo dello slicer.`,
      sureIpucuN: 'Tempo di stampa stimato dallo slicer.',
      canliYok: 'Nessuna bobina in cache per questa regione al momento. <a href="#" id="manuelGec">Inserisci il prezzo manualmente</a>.',
      ozelAd: 'Prezzo personalizzato / manuale', ozelKisa: 'Manuale',
      sunucuHata: 'Impossibile caricare i prezzi live dei filamenti.',
    },
    cn: {
      sureTahmini: (s) => `估算耗时（${s} 小时）· 材料 + 电费 + 折旧`,
      maliyetBas: '纯成本（保本）', hobi: '亲友 / 爱好价', atolye: '标准工作室价', ticari: '商用 / 定制价',
      karsiz: '无利润', karOran: (y, x) => `利润率 ${y}% · ${x}x`,
      dolulukKel: '填充率', karDahil: (yuz, kr) => `含利润率 ${yuz} · 利润 ${kr}`,
      ctaMetin: (fKg, site) => `当前有货最低价料盘为 <b>${site || '店铺'}</b> 的 <b>${fKg}/kg</b>。`,
      ctaBtn: (fKg) => `购买最低价耗材（${fKg}）→`,
      varsayim: (guc, el, amp, sureTah, gs) => `<b>计算假设：</b>功率 ${guc} W · 电价 ${el}/kWh · 设备折旧 ${amp}/小时${sureTah ? ` · 耗时按克重估算（${gs} g/小时）` : ''}。价格参考本区实时抓取数据。`,
      sureIpucuTah: (gs) => `按克重自动估算耗时（${gs} g/小时）。如需更精准，请输入切片软件预估时间。`,
      sureIpucuN: '切片软件预估的打印时间。',
      canliYok: '本区域暂未缓存实时耗材数据。<a href="#" id="manuelGec">手动输入每公斤单价</a>。',
      ozelAd: '自定义 / 手动单价', ozelKisa: '手动',
      sunucuHata: '暂时无法加载实时耗材价格。',
    },
  }[ORTAM_DIL] || {};

  const GRAM_SAAT = 12.5;
  const VARSAYILAN = {
    gramaj: 160,
    sureSaat: 4,
    gucW: 150,
    kwhTl: Number(M_VAR.kwhTl) > 0 ? Number(M_VAR.kwhTl) : 2.9,
    yipranmaSaatTl: Number(M_VAR.yipranmaSaatTl) >= 0 ? Number(M_VAR.yipranmaSaatTl) : 3,
    karCarpani: 2.5,
  };

  /* ---------------- Durum ---------------- */
  const durum = {
    yazicilar: [],
    karSablonlari: {},
    filamentler: [],
    filamentModu: 'canli', // 'canli' | 'manuel'
    secilenFilamentId: null,
    manuelTlKg: Number(M_VAR.manuelTlKg) > 0 ? Number(M_VAR.manuelTlKg) : 600,
    manuelAd: 'PLA',
    // form
    gramaj: VARSAYILAN.gramaj,
    sureSaat: VARSAYILAN.sureSaat,
    sureOtomatik: false, // "✨ Tahmin et" ile mi belirlendi?
    gucW: VARSAYILAN.gucW,
    kwhTl: VARSAYILAN.kwhTl,
    yipranmaSaatTl: VARSAYILAN.yipranmaSaatTl,
    fireYuzde: 0,
    malzemeFiltre: 'all',
    karCarpani: VARSAYILAN.karCarpani,
    seciliKar: 'atolye',
  };

  /* ---------------- Kısa yardımcılar ---------------- */
  const BASAMAK = (ORTAM_PARA === 'JPY' || ORTAM_PARA === 'RUB') ? 0 : 2;
  const CARPAN_BASAMAK = 10 ** BASAMAK;
  const paraYuvarla = (n) => Math.round((Number(n) || 0) * CARPAN_BASAMAK) / CARPAN_BASAMAK;

  const $ = (id) => document.getElementById(id);
  const tl = (n) => Number(n || 0).toLocaleString('tr-TR', {
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  });
  const fPara = (n) => (ORTAM_DIL === 'tr'
    ? ('₺' + tl(n))
    : (typeof window.formatPara === 'function'
      ? window.formatPara(n, ORTAM_PARA, ORTAM_YEREL)
      : Number(n || 0).toLocaleString(ORTAM_YEREL, { style: 'currency', currency: ORTAM_PARA })));

  const MALZEME_CEVIRI = {
    en: {
      'TPU (Esnek)': 'TPU (Flexible)', 'Karbon Fiber (CF)': 'Carbon Fiber (CF)',
      'Hyper / Yüksek Hız': 'Hyper / High-Speed', 'PVA (Destek)': 'PVA (Support)',
      'Standart Reçine': 'Standard Resin', 'ABS-Like Reçine': 'ABS-Like Resin',
      'Tough / Dayanıklı': 'Tough Resin', Support: 'Support',
    },
    fr: {
      'TPU (Esnek)': 'TPU (Souple)', 'Karbon Fiber (CF)': 'Fibre de carbone (CF)',
      'Hyper / Yüksek Hız': 'Hyper / Haute Vitesse', 'PVA (Destek)': 'PVA (Support)',
      'Standart Reçine': 'Résine standard', 'ABS-Like Reçine': 'Résine ABS-Like',
      'Tough / Dayanıklı': 'Résine Tough', Support: 'Support',
    },
    ja: {
      'TPU (Esnek)': 'TPU（柔軟）', 'Karbon Fiber (CF)': 'カーボン配合 (CF)',
      'Hyper / Yüksek Hız': 'Hyper / 高速印刷', 'PVA (Destek)': 'PVA（サポート）',
      'Standart Reçine': '標準レジン', 'ABS-Like Reçine': 'ABSライクレジン',
      'Tough / Dayanıklı': '高強度レジン', Support: 'サポート材',
    },
    ru: {
      'TPU (Esnek)': 'TPU (Гибкий)', 'Karbon Fiber (CF)': 'Углеволокно (CF)',
      'Hyper / Yüksek Hız': 'Hyper / Высокоскоростной', 'PVA (Destek)': 'PVA (Поддержка)',
      'Standart Reçine': 'Стандартная смола', 'ABS-Like Reçine': 'ABS-Like смола',
      'Tough / Dayanıklı': 'Прочная смола', Support: 'Поддержка',
    },
    it: {
      'TPU (Esnek)': 'TPU (Flessibile)', 'Karbon Fiber (CF)': 'Fibra di carbonio (CF)',
      'Hyper / Yüksek Hız': 'Hyper / Alta velocità', 'PVA (Destek)': 'PVA (Supporto)',
      'Standart Reçine': 'Resina standard', 'ABS-Like Reçine': 'Resina ABS-Like',
      'Tough / Dayanıklı': 'Resina Tough', Support: 'Supporto',
    },
    cn: {
      'TPU (Esnek)': 'TPU（柔性）', 'Karbon Fiber (CF)': '碳纤维增强 (CF)',
      'Hyper / Yüksek Hız': '高速打印 (Hyper)', 'PVA (Destek)': 'PVA（水溶支撑）',
      'Standart Reçine': '标准光敏树脂', 'ABS-Like Reçine': '类 ABS 树脂',
      'Tough / Dayanıklı': '高韧性树脂', Support: '支撑材料',
    },
  };
  const RENK_CEVIRI = {
    en: {
      siyah: 'Black', beyaz: 'White', gri: 'Grey', 'açık gri': 'Light Grey', 'koyu gri': 'Dark Grey',
      kırmızı: 'Red', mavi: 'Blue', yeşil: 'Green', sarı: 'Yellow', turuncu: 'Orange',
      mor: 'Purple', pembe: 'Pink', altın: 'Gold', bakır: 'Copper', bronz: 'Bronze',
      ten: 'Skin', bej: 'Beige', latte: 'Latte', antrasit: 'Anthracite', gümüş: 'Silver',
      lacivert: 'Navy', turkuaz: 'Teal', bordo: 'Burgundy', mermer: 'Marble', naturel: 'Natural',
      kum: 'Sand', mokka: 'Mocha', 'nane yeşili': 'Mint Green', şeffaf: 'Clear', ipek: 'Silk',
    },
    fr: {
      siyah: 'Noir', beyaz: 'Blanc', gri: 'Gris', 'açık gri': 'Gris clair', 'koyu gri': 'Gris foncé',
      kırmızı: 'Rouge', mavi: 'Bleu', yeşil: 'Vert', sarı: 'Jaune', turuncu: 'Orange',
      mor: 'Violet', pembe: 'Rose', altın: 'Or', bakır: 'Cuivre', bronz: 'Bronze',
      ten: 'Chair', bej: 'Beige', latte: 'Latte', antrasit: 'Anthracite', gümüş: 'Argent',
      lacivert: 'Bleu marine', turkuaz: 'Turquoise', bordo: 'Bordeaux', mermer: 'Marbre', naturel: 'Naturel',
      kum: 'Sable', mokka: 'Moka', 'nane yeşili': 'Menthe', şeffaf: 'Transparent', ipek: 'Soie',
    },
    ja: {
      siyah: 'ブラック', beyaz: 'ホワイト', gri: 'グレー', 'açık gri': 'ライトグレー', 'koyu gri': 'ダークグレー',
      kırmızı: 'レッド', mavi: 'ブルー', yeşil: 'グリーン', sarı: 'イエロー', turuncu: 'オレンジ',
      mor: 'パープル', pembe: 'ピンク', altın: 'ゴールド', bakır: 'カッパー', bronz: 'ブロンズ',
      ten: 'スキン', bej: 'ベージュ', latte: 'ラテ', antrasit: 'アンスラサイト', gümüş: 'シルバー',
      lacivert: 'ネイビー', turkuaz: 'ターコイズ', bordo: 'ワインレッド', mermer: 'マーブル', naturel: 'ナチュラル',
      kum: 'サンド', mokka: 'モカ', 'nane yeşili': 'ミント', şeffaf: 'クリア', ipek: 'シルク',
    },
    ru: {
      siyah: 'Чёрный', beyaz: 'Белый', gri: 'Серый', 'açık gri': 'Светло-серый', 'koyu gri': 'Тёмно-серый',
      kırmızı: 'Красный', mavi: 'Синий', yeşil: 'Зелёный', sarı: 'Жёлтый', turuncu: 'Оранжевый',
      mor: 'Фиолетовый', pembe: 'Розовый', altın: 'Золотой', bakır: 'Медный', bronz: 'Бронзовый',
      ten: 'Телесный', bej: 'Бежевый', latte: 'Латте', antrasit: 'Антрацит', gümüş: 'Серебристый',
      lacivert: 'Тёмно-синий', turkuaz: 'Бирюзовый', bordo: 'Бордовый', mermer: 'Мрамор', naturel: 'Натуральный',
      kum: 'Песочный', mokka: 'Мокко', 'nane yeşili': 'Мятный', şeffaf: 'Прозрачный', ipek: 'Шёлк',
    },
    it: {
      siyah: 'Nero', beyaz: 'Bianco', gri: 'Grigio', 'açık gri': 'Grigio chiaro', 'koyu gri': 'Grigio scuro',
      kırmızı: 'Rosso', mavi: 'Blu', yeşil: 'Verde', sarı: 'Giallo', turuncu: 'Arancione',
      mor: 'Viola', pembe: 'Rosa', altın: 'Oro', bakır: 'Rame', bronz: 'Bronzo',
      ten: 'Pelle', bej: 'Beige', latte: 'Latte', antrasit: 'Antracite', gümüş: 'Argento',
      lacivert: 'Blu navy', turkuaz: 'Turchese', bordo: 'Bordeaux', mermer: 'Marmo', naturel: 'Naturale',
      kum: 'Sabbia', mokka: 'Moka', 'nane yeşili': 'Verde menta', şeffaf: 'Trasparente', ipek: 'Seta',
    },
    cn: {
      siyah: '黑色', beyaz: '白色', gri: '灰色', 'açık gri': '浅灰', 'koyu gri': '深灰',
      kırmızı: '红色', mavi: '蓝色', yeşil: '绿色', sarı: '黄色', turuncu: '橙色',
      mor: '紫色', pembe: '粉色', altın: '金色', bakır: '古铜', bronz: '青铜',
      ten: '肤色', bej: '米色', latte: '拿铁棕', antrasit: '炭灰', gümüş: '银色',
      lacivert: '藏青', turkuaz: '青绿', bordo: '酒红', mermer: '大理石', naturel: '本色',
      kum: '沙色', mokka: '摩卡棕', 'nane yeşili': '薄荷绿', şeffaf: '透明', ipek: '丝绸',
    },
  };
  const malzemeYerel = (m) => {
    const s = String(m || '').trim();
    if (!s || ORTAM_DIL === 'tr') return s;
    return MALZEME_CEVIRI[ORTAM_DIL]?.[s] || s;
  };
  const renkYerel = (r) => {
    const s = String(r || '').trim();
    if (!s || ORTAM_DIL === 'tr') return s;
    const k = s.toLocaleLowerCase('tr-TR');
    return RENK_CEVIRI[ORTAM_DIL]?.[k] || s;
  };

  function el(tag, sinif, metin) {
    const d = document.createElement(tag);
    if (sinif) d.className = sinif;
    if (metin != null) d.textContent = metin;
    return d;
  }

  /** Renk adından CSS rengi (yoksa nötr gri). */
  const RENK_HEX = {
    siyah: '#1f2937', beyaz: '#f8fafc', gri: '#94a3b8', 'açık gri': '#cbd5e1',
    'koyu gri': '#475569', kırmızı: '#dc2626', mavi: '#2563eb', yeşil: '#16a34a',
    sarı: '#eab308', turuncu: '#ea580c', mor: '#7c3aed', pembe: '#ec4899',
    altın: '#d4af37', bakır: '#b87333', bronz: '#cd7f32', ten: '#e8c39e',
    bej: '#d9c7a7', latte: '#c8a882', antrasit: '#374151', gümüş: '#c0c0c0',
    'lacivert': '#1e3a8a', turkuaz: '#14b8a6', bordo: '#7f1d1d', mermer: '#e5e7eb',
    naturel: '#e5e0d5', kum: '#d2b48c', mokka: '#6f4e37', 'nane yeşili': '#a7d8b0',
    şeffaf: '#e2e8f0', ipek: '#d8b4fe',
  };
  const renkHex = (ad) => RENK_HEX[String(ad || '').toLocaleLowerCase('tr-TR')] || '#9ca3af';

  /* ================= HESAP (para birimi hassasiyetiyle tutarlı) ================= */
  function hesapla() {
    const g = Number(durum.gramaj);
    const sure = Number(durum.sureSaat) > 0 ? Number(durum.sureSaat) : g / GRAM_SAAT;
    const guc = Number(durum.gucW);
    const kwhTl = Number(durum.kwhTl);
    const yipranma = Number(durum.yipranmaSaatTl);
    const tlKg = aktifTlKg();
    const carpan = Number(durum.karCarpani) || 2;

    const kwh = (guc * sure) / 1000;
    // Görünür kalemler ve net maliyet aynı kuruş/Yen basamağına yuvarlanır:
    // böylece kalem toplamı == Net Maliyet ve Net × 2 == 2× kartı her zaman tutar.
    const hammadde = paraYuvarla((g / 1000) * tlKg);
    const elektrik = paraYuvarla(kwh * kwhTl);
    const amortisman = paraYuvarla(sure * yipranma);
    const net = paraYuvarla(hammadde + elektrik + amortisman);
    const fireYuzde = Math.max(0, Math.min(100, Number(durum.fireYuzde) || 0));
    const fireTutar = fireYuzde > 0 ? paraYuvarla(net * (fireYuzde / 100)) : 0;
    const toplamMaliyet = paraYuvarla(net + fireTutar);

    const fiyat = (c) => {
      const fTutar = paraYuvarla(net * c);
      const nihaiFiyat = fireTutar > 0 ? paraYuvarla(toplamMaliyet * c) : fTutar;
      return {
        carpan: c,
        fiyat: nihaiFiyat,
        kar: paraYuvarla(nihaiFiyat - toplamMaliyet),
        karYuzde: Math.round((c - 1) * 100),
      };
    };

    const secilenFiyat = paraYuvarla(toplamMaliyet * carpan);
    return {
      gramaj: g, sureSaat: Math.round(sure * 100) / 100,
      sureTahmini: durum.sureOtomatik === true || !(Number(durum.sureSaat) > 0),
      gucW: guc, kwhTl, yipranmaSaatTl: yipranma, tlKg, kwh,
      hammadde, elektrik, amortisman, fireYuzde, fireTutar, net: toplamMaliyet,
      carpan,
      secilen: secilenFiyat,
      karTl: paraYuvarla(secilenFiyat - toplamMaliyet),
      satis: {
        maliyet: fiyat(1), hobi: fiyat(2), atolye: fiyat(2.5), ticari: fiyat(3),
      },
    };
  }

  function aktifFilament() {
    if (durum.filamentModu === 'manuel') return null;
    return durum.filamentler.find(f => f.id === durum.secilenFilamentId) || durum.filamentler[0] || null;
  }

  function aktifTlKg() {
    if (durum.filamentModu === 'manuel') return Number(durum.manuelTlKg) || 0;
    const f = aktifFilament();
    return f ? Number(f.tlKg) : (Number(durum.manuelTlKg) || 0);
  }

  /* ================= RENDER ================= */
  let sonDegerler = {};

  /** Değer değiştiyse kısa vurgu animasyonu uygular. */
  function vurgula(id, yeni) {
    const d = $(id);
    if (!d) return;
    const onceki = sonDegerler[id];
    d.textContent = yeni;
    if (onceki !== undefined && onceki !== yeni) {
      d.classList.remove('mz-degisti');
      void d.offsetWidth;
      d.classList.add('mz-degisti');
    }
    sonDegerler[id] = yeni;
  }

  function render() {
    const h = hesapla();
    const f = aktifFilament();

    // --- Bento kartları ---
    vurgula('ciktiHammadde', fPara(h.hammadde));
    $('ciktiHammaddeAlt').textContent = `${h.gramaj} g × ${fPara(h.tlKg)}/kg`;
    vurgula('ciktiElektrik', fPara(h.elektrik));
    $('ciktiElektrikAlt').textContent = `${h.kwh.toFixed(2).replace('.', ORTAM_DIL === 'en' || ORTAM_DIL === 'ja' || ORTAM_DIL === 'cn' ? '.' : ',')} kWh × ${fPara(h.kwhTl)}`;
    vurgula('ciktiAmortisman', fPara(h.amortisman));
    const saBirim = ORTAM_DIL === 'ja' ? '時間' : (ORTAM_DIL === 'cn' ? '小时' : (ORTAM_DIL === 'fr' || ORTAM_DIL === 'it' ? 'h' : (ORTAM_DIL === 'en' ? 'hr' : (ORTAM_DIL === 'ru' ? 'ч' : 'sa'))));
    const netNormal = ORTAM_DIL === 'ja' ? '材料 + 電気 + 償却' : (ORTAM_DIL === 'cn' ? '材料 + 电费 + 折旧' : (ORTAM_DIL === 'fr' ? 'matière + électricité + amortissement' : (ORTAM_DIL === 'en' ? 'material + electricity + depreciation' : (ORTAM_DIL === 'ru' ? 'материал + электричество + амортизация' : (ORTAM_DIL === 'it' ? 'materiale + elettricità + ammortamento' : 'hammadde + elektrik + amortisman')))));
    $('ciktiAmortismanAlt').textContent = `${h.sureSaat} ${saBirim} × ${fPara(h.yipranmaSaatTl)}`;
    vurgula('ciktiNet', fPara(h.net));
    const fireEki = h.fireYuzde > 0 ? ` + ${yuzdeMetni(h.fireYuzde)}` : '';
    $('ciktiNetAlt').textContent = (h.sureTahmini
      ? (M_SZ.sureTahmini ? M_SZ.sureTahmini(h.sureSaat) : `süre tahmini (${h.sureSaat} sa) · hammadde + elektrik + amortisman`)
      : netNormal) + fireEki;

    // --- Donut Maliyet Dağılımı ---
    const dToplam = Math.max(0.0001, h.hammadde + h.elektrik + h.amortisman + h.fireTutar);
    const C = 326.73;
    const paylar = [
      ['donutHammadde', 'legHamYuzde', 'legHamTutar', h.hammadde],
      ['donutElektrik', 'legElYuzde', 'legElTutar', h.elektrik],
      ['donutAmort', 'legAmYuzde', 'legAmTutar', h.amortisman],
      ['donutFire', 'legFireYuzde', 'legFireTutar', h.fireTutar],
    ];
    let birikim = 0;
    for (const [cId, yId, tId, deger] of paylar) {
      const oran = h.net > 0 ? deger / dToplam : 0;
      const yay = Math.max(0, oran * C);
      const circle = $(cId);
      if (circle) {
        circle.setAttribute('stroke-dasharray', `${yay.toFixed(2)} ${C}`);
        circle.setAttribute('stroke-dashoffset', (-birikim).toFixed(2));
      }
      birikim += yay;
      const yEl = $(yId);
      if (yEl) yEl.textContent = yuzdeMetni(Math.round(oran * 100));
      const tEl = $(tId);
      if (tEl) tEl.textContent = fPara(deger);
    }
    const dTopEl = $('donutToplam');
    if (dTopEl) dTopEl.textContent = fPara(h.net);

    // --- Fiyat panosu ---
    const pano = $('fiyatPanosu');
    const sira = [
      ['maliyet', M_SZ.maliyetBas || 'Maliyet (Başabaş)'],
      ['hobi', M_SZ.hobi || 'Dost İşi / Hobi'],
      ['atolye', M_SZ.atolye || 'Standart Atölye'],
      ['ticari', M_SZ.ticari || 'Ticari / Özel Tasarım'],
    ];
    pano.innerHTML = '';
    for (const [anahtar, ad] of sira) {
      const v = h.satis[anahtar];
      const kutu = el('div', `mz-fiyat f-${anahtar}` + (durum.seciliKar === anahtar ? ' secili' : ''));
      kutu.innerHTML = `
        <span class="mz-fiyat-ad">${ad}</span>
        <span class="mz-fiyat-tutar">${kacis(fPara(v.fiyat))}</span>
        <span class="mz-fiyat-kar">${v.karYuzde === 0 ? (M_SZ.karsiz || 'kârsız') : (M_SZ.karOran ? M_SZ.karOran(v.karYuzde, v.carpan) : `%${v.karYuzde} kâr · ${v.carpan}x`)} · +${kacis(fPara(v.kar))}</span>`;
      kutu.setAttribute('role', 'button');
      kutu.tabIndex = 0;
      const sec = () => {
        durum.seciliKar = anahtar;
        durum.karCarpani = v.carpan;
        // Slider'ı da eşitle (yüzde karşılığı)
        const yuzde = v.karYuzde;
        if (yuzde >= 50 && yuzde <= 300) $('karKaydirici').value = String(yuzde);
        $('karEtiket').textContent = `${yuzdeMetni(v.karYuzde)} · ${v.carpan}x`;
        render();
      };
      kutu.addEventListener('click', sec);
      kutu.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sec(); }
      });
      pano.appendChild(kutu);
    }

    // --- Seçili fiyat + KPI Üst Şerit ---
    const secili = h.satis[durum.seciliKar] || h.satis.atolye;
    vurgula('secilenFiyat', fPara(secili.fiyat));
    vurgula('secilenKar', fPara(secili.kar));

    const netMarjYuzde = secili.fiyat > 0 ? Math.round((secili.kar / secili.fiyat) * 1000) / 10 : 0;
    vurgula('kpiMaliyet', fPara(h.net));
    vurgula('kpiKar', fPara(secili.kar));
    vurgula('kpiSatis', fPara(secili.fiyat));
    vurgula('kpiMarj', yuzdeMetni(netMarjYuzde));
    if ($('kpiMaliyetAlt')) $('kpiMaliyetAlt').textContent = $('ciktiNetAlt').textContent;
    if ($('kpiMarjAlt')) $('kpiMarjAlt').textContent = `${h.carpan}x · +${yuzdeMetni(Math.round((h.carpan - 1) * 100))}`;
    if ($('kpiBarMaliyet')) $('kpiBarMaliyet').style.width = `${secili.fiyat > 0 ? Math.max(10, Math.min(100, Math.round((h.net / secili.fiyat) * 100))) : 35}%`;
    if ($('kpiBarKar')) $('kpiBarKar').style.width = `${Math.max(10, Math.min(100, Math.round(netMarjYuzde)))}%`;
    if ($('kpiBarSatis')) $('kpiBarSatis').style.width = `${Math.max(20, Math.min(100, Math.round((h.carpan / 4) * 100)))}%`;
    if ($('kpiBarMarj')) $('kpiBarMarj').style.width = `${Math.max(10, Math.min(100, Math.round(netMarjYuzde)))}%`;
    if ($('fireEtiket')) $('fireEtiket').textContent = yuzdeMetni(h.fireYuzde);

    // --- CTA: yalnızca canlı filament seçili ve gerçek kayıt varsa ---
    const cta = $('ctaKart');
    if (f && durum.filamentModu === 'canli') {
      cta.hidden = false;
      $('ctaMetin').innerHTML = M_SZ.ctaMetin
        ? M_SZ.ctaMetin(kacis(fPara(f.tlKg)), kacis(f.site))
        : (`Bu modeli en ekonomik maliyetle basabileceğiniz filament şu anda <b>${kacis(fPara(f.tlKg))}/kg</b> ile <b>${kacis(f.site || 'mağaza')}</b> mağazasında stokta.`);
      const btn = $('ctaBtn');
      btn.href = f.url;
      btn.textContent = M_SZ.ctaBtn ? M_SZ.ctaBtn(fPara(f.tlKg)) : `En Ucuz Filamenti Satın Al (${fPara(f.tlKg)}) →`;
    } else {
      cta.hidden = true;
    }

    // --- Varsayım kutusu ---
    if (stlDurum?.model) stlDolulukKiyasCiz();
    $('varsayimKutu').innerHTML = M_SZ.varsayim
      ? M_SZ.varsayim(h.gucW, kacis(fPara(h.kwhTl)), kacis(fPara(h.yipranmaSaatTl)), h.sureTahmini, GRAM_SAAT)
      : (`<b>Kullanılan varsayımlar:</b> ${h.gucW} W yazıcı gücü · `
        + `${kacis(fPara(h.kwhTl))}/kWh elektrik · ${kacis(fPara(h.yipranmaSaatTl))}/saat amortisman`
        + `${h.sureTahmini ? ` · süre gramajdan tahmin edildi (${GRAM_SAAT} g/sa)` : ''}. `
        + `Fiyatlar <b>KDV hariçtir</b>. Filament fiyatı canlı radar taramasından gelir.`);

    // --- Etiketler ---
    $('gramajEtiket').textContent = `${h.gramaj} g`;
    $('gucEtiket').textContent = `${h.gucW} W`;
    $('karEtiket').textContent = `${yuzdeMetni(Math.round((h.carpan - 1) * 100))} · ${h.carpan}x`;
    $('sureIpucu').textContent = h.sureTahmini
      ? (M_SZ.sureIpucuTah ? M_SZ.sureIpucuTah(GRAM_SAAT) : `Tahmini süre — gramajdan hesaplandı (${GRAM_SAAT} g/saat). Dilimleyiciden okuduğunuz süreyi girin.`)
      : (M_SZ.sureIpucuN || 'Dilimleyicideki tahmini süre.');

    return h;
  }

  const kacis = (s) => String(s || '').replace(/[&<>"]/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;',
  }[c]));

  const yuzdeMetni = (y) => (ORTAM_DIL === 'tr'
    ? `%${y}`
    : (ORTAM_DIL === 'fr' ? `${y} %` : `${y}%`));

  function filamentMalzemeUygunMu(f, filtre) {
    if (!filtre || filtre === 'all') return true;
    const baglam = `${f.malzeme || ''} ${f.ad || ''}`.toLowerCase();
    if (filtre === 'PLA+') return /\bpla\+|pla\s*plus/i.test(baglam);
    if (filtre === 'PLA') return /\bpla\b/i.test(baglam) && !/\bpla\+|pla\s*plus|pla-cf/i.test(baglam);
    if (filtre === 'CF') return /\bcf\b|karbon|carbon/i.test(baglam);
    if (filtre === 'Resin') return /reçine|recine|resin/i.test(baglam);
    return baglam.includes(filtre.toLowerCase());
  }

  /* ================= FİLAMENT LİSTESİ ================= */
  function filamentleriCiz() {
    const kap = $('filamentCanli');
    kap.innerHTML = '';

    const gosterilecek = durum.filamentler.filter(f => filamentMalzemeUygunMu(f, durum.malzemeFiltre));
    if (!gosterilecek.length) {
      const p = el('p', 'mz-bos');
      p.innerHTML = durum.filamentler.length
        ? (`${kacis(durum.malzemeFiltre)} · ` + (M_SZ.canliYok || 'Canlı stokta eşleşen makara yok. <a href="#" id="manuelGec">Manuel fiyat girin</a>.'))
        : (M_SZ.canliYok || ('Canlı filamente ulaşılamadı. '
          + '<a href="#" id="manuelGec">Manuel fiyat girin</a> ya da radarın taranmasını bekleyin.'));
      kap.appendChild(p);
      const a = $('manuelGec');
      if (a) a.addEventListener('click', (e) => { e.preventDefault(); modSec('manuel'); });
      return;
    }

    if (!gosterilecek.some(f => f.id === durum.secilenFilamentId)) {
      durum.secilenFilamentId = gosterilecek[0].id;
    }

    for (const f of gosterilecek) {
      const btn = el('button', 'mz-fil' + (f.id === durum.secilenFilamentId ? ' aktif' : ''));
      btn.type = 'button';
      btn.setAttribute('aria-pressed', f.id === durum.secilenFilamentId ? 'true' : 'false');

      const nokta = el('span', 'mz-fil-renk');
      nokta.style.background = renkHex(f.renk);

      const govde = el('span', 'mz-fil-govde');
      govde.appendChild(el('span', 'mz-fil-ad', f.ad));
      const alt = [f.site, malzemeYerel(f.malzeme), renkYerel(f.renk)].filter(Boolean).join(' · ');
      govde.appendChild(el('span', 'mz-fil-alt', alt));

      btn.appendChild(nokta);
      btn.appendChild(govde);
      btn.appendChild(el('span', 'mz-fil-fiyat', `${fPara(f.tlKg)}/kg`));

      btn.addEventListener('click', () => {
        durum.secilenFilamentId = f.id;
        durum.filamentModu = 'canli';
        modSec('canli', { yenidenCizme: true });
        filamentleriCiz();
        render();
      });
      kap.appendChild(btn);
    }
  }

  /* ================= MOD SEÇİMİ ================= */
  function modSec(mod, opts = {}) {
    durum.filamentModu = mod;
    document.querySelectorAll('.mz-sekme-btn').forEach(b => {
      const secili = b.dataset.mod === mod;
      b.classList.toggle('aktif', secili);
      b.setAttribute('aria-selected', secili ? 'true' : 'false');
    });
    $('filamentCanli').hidden = mod !== 'canli';
    $('filamentManuel').hidden = mod !== 'manuel';
    if (!opts.yenidenCizme) render();
  }

  /* ================= YAZICI ŞABLONLARI ================= */
  function yazicilariCiz() {
    const sel = $('yazici');
    const hizli = $('yaziciHizli');
    sel.innerHTML = '';
    hizli.innerHTML = '';

    for (const y of durum.yazicilar) {
      const opt = document.createElement('option');
      opt.value = y.id;
      const ad = y.id === 'ozel' && M_SZ.ozelAd ? M_SZ.ozelAd : y.ad;
      opt.textContent = `${ad}${y.gucW ? ` (${y.gucW} W)` : ''}`;
      sel.appendChild(opt);
    }

    // Hızlı butonlar (özel hariç ilk 5)
    for (const y of durum.yazicilar) {
      if (y.id === 'ozel') continue;
      const b = el('button', '', y.kisa || y.ad);
      b.type = 'button';
      b.dataset.yazici = y.id;
      b.addEventListener('click', () => yaziciSec(y.id));
      hizli.appendChild(b);
    }
  }

  function yaziciSec(id) {
    const y = durum.yazicilar.find(x => x.id === id);
    if (!y) return;
    $('yazici').value = id;
    document.querySelectorAll('#yaziciHizli button').forEach(b => {
      b.classList.toggle('aktif', b.dataset.yazici === id);
    });
    if (y.gucW) {
      durum.gucW = y.gucW;
      $('gucW').value = String(y.gucW);
      $('gucManuel').hidden = true;
      $('gucEtiket').textContent = `${y.gucW} W`;
    } else {
      $('gucManuel').hidden = false;
      $('gucW').focus();
    }
    render();
  }

  /* ================= KOPYALA ================= */
  async function teklifKopyala() {
    const h = render();
    const f = aktifFilament();
    const malzeme = durum.filamentModu === 'manuel'
      ? (durum.manuelAd || 'PLA')
      : [f?.ad, f?.renk].filter(Boolean).join(' · ') || 'PLA';

    const metin = [
      '🖨️ 3D BASKI FİYAT TEKLİFİ',
      `• Model Ağırlığı: ${h.gramaj} gram`,
      `• Malzeme: ${malzeme}`,
      `• Baskı Süresi: ~${h.sureSaat} saat`,
      `• Birim Fiyat: ${fPara(h.satis[durum.seciliKar]?.fiyat || h.secilen)} (KDV Hariç)`,
      '',
      'Hazırlayan: Baskı Hesap Baskı Asistanı',
    ].join('\n');

    const durumEl = $('kopyalaDurum');

    /** Gizli textarea ile kopyalama (eski tarayıcı + güvenli olmayan bağlam yedeği). */
    const yedekKopyala = () => {
      const ta = document.createElement('textarea');
      ta.value = metin;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      ta.setSelectionRange(0, metin.length);
      let ok = false;
      try { ok = document.execCommand('copy'); } catch { ok = false; }
      document.body.removeChild(ta);
      return ok;
    };

    let kopyalandi = false;
    // 1) Modern API — izin/bağlam yoksa sessizce düşer, yedeğe geçilir.
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(metin);
        kopyalandi = true;
      }
    } catch { kopyalandi = false; }
    // 2) Yedek yol
    if (!kopyalandi) kopyalandi = yedekKopyala();

    if (kopyalandi) {
      durumEl.textContent = '✅ Teklif panoya kopyalandı.';
      durumEl.style.color = 'var(--yesil)';
    } else {
      durumEl.textContent = '⚠️ Kopyalanamadı — teklif metni aşağıda, seçip kopyalayabilirsiniz.';
      durumEl.style.color = 'var(--kirmizi)';
      const onizleme = $('teklifOnizleme');
      if (onizleme) { onizleme.textContent = metin; onizleme.hidden = false; }
    }
    setTimeout(() => { durumEl.textContent = ''; }, 3600);
  }

  /* ================= OLAY BAĞLAMA ================= */
  function olaylariBagla() {
    // Gramaj: slider + sayı iki yönlü
    const gSlider = $('gramajKaydirici');
    const gSayi = $('gramaj');
    const gramajUygula = (val, kaynak) => {
      const n = Math.max(1, Math.min(100000, Number(val) || 0));
      durum.gramaj = n;
      if (kaynak !== 'slider') gSlider.value = String(Math.min(1000, n));
      if (kaynak !== 'sayi') gSayi.value = String(n);
      render();
    };
    gSlider.addEventListener('input', (e) => gramajUygula(e.target.value, 'slider'));
    gSayi.addEventListener('input', (e) => gramajUygula(e.target.value, 'sayi'));

    // Süre
    const sSlider = $('sureKaydirici');
    const sSayi = $('sure');
    const sureUygula = (val, kaynak) => {
      const n = Math.max(0.1, Math.min(720, Number(val) || 0));
      durum.sureSaat = n;
      // Elle giriş tahmini geçersiz kılar; "Tahmin et" butonu bayrağı açar.
      if (kaynak !== 'tahmin') durum.sureOtomatik = false;
      if (kaynak !== 'slider') sSlider.value = String(Math.min(72, n));
      if (kaynak !== 'sayi') sSayi.value = String(n);
      render();
    };
    sSlider.addEventListener('input', (e) => sureUygula(e.target.value, 'slider'));
    sSayi.addEventListener('input', (e) => sureUygula(e.target.value, 'sayi'));

    $('sureTahmin').addEventListener('click', () => {
      const tahmin = Math.round((durum.gramaj / GRAM_SAAT) * 10) / 10;
      durum.sureOtomatik = true;
      sureUygula(tahmin, 'tahmin');
    });

    // Yazıcı
    $('yazici').addEventListener('change', (e) => yaziciSec(e.target.value));
    $('gucW').addEventListener('input', (e) => {
      durum.gucW = Math.max(10, Math.min(3000, Number(e.target.value) || 0));
      render();
    });

    // Filament modu
    document.querySelectorAll('.mz-sekme-btn').forEach(b => {
      b.addEventListener('click', () => modSec(b.dataset.mod));
    });
    $('manuelTlKg').addEventListener('input', (e) => {
      durum.manuelTlKg = Number(e.target.value) || 0;
      render();
    });
    $('manuelAd').addEventListener('input', (e) => {
      durum.manuelAd = e.target.value;
      render();
    });

    // Gelişmiş
    $('kwhTl').addEventListener('input', (e) => {
      durum.kwhTl = Number(e.target.value) || 0;
      render();
    });
    $('yipranma').addEventListener('input', (e) => {
      durum.yipranmaSaatTl = Number(e.target.value) || 0;
      render();
    });

    // Atık & baskı hatası koruma payı (%)
    const fireUygula = (v) => {
      const y = Math.max(0, Math.min(100, Math.round(Number(v) || 0)));
      durum.fireYuzde = y;
      if ($('fireKaydirici')) $('fireKaydirici').value = String(Math.min(40, y));
      if ($('fireYuzde')) $('fireYuzde').value = String(y);
      document.querySelectorAll('#firePresetler button').forEach(b => {
        b.classList.toggle('aktif', Number(b.dataset.fire) === y);
      });
      render();
    };
    $('fireKaydirici')?.addEventListener('input', (e) => fireUygula(e.target.value));
    $('fireYuzde')?.addEventListener('input', (e) => fireUygula(e.target.value));
    document.querySelectorAll('#firePresetler button').forEach(b => {
      b.addEventListener('click', () => fireUygula(b.dataset.fire));
    });

    // Hızlı malzeme filtre hapları
    document.querySelectorAll('#mzMalzemeHizli button').forEach(b => {
      b.addEventListener('click', () => {
        const mat = b.dataset.mat || 'all';
        durum.malzemeFiltre = mat;
        document.querySelectorAll('#mzMalzemeHizli button').forEach(x => x.classList.toggle('aktif', x === b));
        if (mat !== 'all') {
          durum.manuelAd = mat;
          if ($('manuelAd')) $('manuelAd').value = mat;
        }
        filamentleriCiz();
        render();
      });
    });

    // Kâr marjı slider (yüzde) + hızlı çarpanlar
    $('karKaydirici').addEventListener('input', (e) => {
      const yuzde = Number(e.target.value) || 150;
      durum.karCarpani = Math.round((1 + yuzde / 100) * 100) / 100;
      // En yakın şablona işaret koy
      const c = durum.karCarpani;
      durum.seciliKar = c === 1 ? 'maliyet' : c === 2 ? 'hobi' : c === 3 ? 'ticari' : 'atolye';
      document.querySelectorAll('#karCarpanlar button').forEach(b => {
        b.classList.toggle('aktif', Math.abs(Number(b.dataset.carpan) - c) < 0.01);
      });
      render();
    });

    document.querySelectorAll('#karCarpanlar button').forEach(b => {
      b.addEventListener('click', () => {
        const c = Number(b.dataset.carpan);
        durum.karCarpani = c;
        durum.seciliKar = c === 1 ? 'maliyet' : c === 2 ? 'hobi' : c === 2.5 ? 'atolye' : 'ticari';
        $('karKaydirici').value = String(Math.round((c - 1) * 100));
        document.querySelectorAll('#karCarpanlar button').forEach(x => {
          x.classList.toggle('aktif', x === b);
        });
        render();
      });
    });

    $('kopyalaBtn').addEventListener('click', teklifKopyala);
  }

  /* ================= VERİ YÜKLEME ================= */
  async function yazicilariYukle() {
    try {
      const r = await fetch('/api/baski/yazicilar');
      const v = await r.json();
      if (v?.ok) {
        durum.yazicilar = v.yazicilar || [];
        durum.karSablonlari = v.karSablonlari || {};
        const vars = v.varsayilan || {};
        // Sunucu varsayılanı geldiyse uygula (yalnız TR varsayılan para biriminde)
        if (Number.isFinite(Number(vars.gucW))) durum.gucW = Number(vars.gucW);
        if (ORTAM_DIL === 'tr') {
          if (Number.isFinite(Number(vars.kwhTl))) durum.kwhTl = Number(vars.kwhTl);
          if (Number.isFinite(Number(vars.yipranmaSaatTl))) durum.yipranmaSaatTl = Number(vars.yipranmaSaatTl);
        }
        $('gucW').value = String(durum.gucW);
        $('kwhTl').value = String(durum.kwhTl);
        $('yipranma').value = String(durum.yipranmaSaatTl);
        $('manuelTlKg').value = String(durum.manuelTlKg);
      }
    } catch {
      durum.yazicilar = [
        { id: 'bambu-p1s', ad: 'Bambu Lab P1S / X1C', kisa: 'P1S / X1C', gucW: 150 },
        { id: 'bambu-a1mini', ad: 'Bambu Lab A1 Mini', kisa: 'A1 Mini', gucW: 100 },
        { id: 'creality-k1', ad: 'Creality K1C / K1 Max', kisa: 'K1C / K1 Max', gucW: 350 },
        { id: 'creality-ender3v3ke', ad: 'Creality Ender 3 V3 KE', kisa: 'Ender 3 V3 KE', gucW: 150 },
        { id: 'anycubic-kobra2neo', ad: 'Anycubic Kobra 2 Neo', kisa: 'Kobra 2 Neo', gucW: 120 },
        { id: 'ozel', ad: M_SZ.ozelAd || 'Özel / Manuel giriş', kisa: M_SZ.ozelKisa || 'Özel', gucW: null },
      ];
    }
    yazicilariCiz();
    // Varsayılan olarak sunucudaki watt ile eşleşen şablonu seç
    const eslesen = durum.yazicilar.find(y => y.gucW === durum.gucW && y.id !== 'ozel');
    if (eslesen) {
      $('yazici').value = eslesen.id;
      document.querySelectorAll('#yaziciHizli button').forEach(b => {
        b.classList.toggle('aktif', b.dataset.yazici === eslesen.id);
      });
    }
  }

  async function filamentleriYukle() {
    const kap = $('filamentCanli');
    try {
      const qs = ORTAM_MARKET !== 'tr' ? `&market=${encodeURIComponent(ORTAM_MARKET)}` : '';
      const r = await fetch('/api/baski/en-ucuz-filamentler?limit=20' + qs);
      const v = await r.json();
      if (v?.ok && Array.isArray(v.filamentler)) {
        durum.filamentler = v.filamentler;
        durum.secilenFilamentId = v.filamentler[0]?.id ?? null;
      } else {
        durum.filamentler = [];
      }
    } catch {
      durum.filamentler = [];
      kap.innerHTML = '';
      const p = el('p', 'mz-bos');
      p.textContent = M_SZ.sunucuHata || 'Canlı filament fiyatları alınamadı (sunucuya ulaşılamadı).';
      kap.appendChild(p);
      return;
    }
    filamentleriCiz();
    if (ORTAM_DIL !== 'tr' && !durum.filamentler.length) {
      modSec('manuel');
    } else {
      render();
    }
  }

  /* ================= BAŞLAT ================= */
  /* ================================================================== */
  /* 🧩 STL / 3MF Model Radarı (2026-11-06)                             */
  /*                                                                    */
  /* Dosya TAMAMEN tarayıcıda ayrıştırılır: hiçbir sunucuya yüklenmez.   */
  /* Yalnızca filament FİYATI için mevcut /api/baski uçları kullanılır. */
  /* ================================================================== */

  const STL_MAKS_BAYT = 100 * 1024 * 1024; // 100 MB
  let stlParser = null;        // /stlParser.js (hacim/gramaj çekirdeği)
  let stlMaliyetModul = null;  // /stlMaliyet.js (fiyat/özet/CTA — TEK KAYNAK)
  const stlDurum = {
    model: null,    // parse çıktısı (hacimCm3, boyutlar…)
    dosyaAdi: null,
    rawBuffer: null, // 🎨 silüet için ham baytlar (cihazda kalır)
    doluluk: 20,
    malzeme: 'PLA',
  };

  /** Parser + maliyet modülünü bir kez yükler (ilk dosya bırakıldığında). */
  async function stlParserYukle() {
    if (!stlParser) stlParser = await import('/stlParser.js');
    if (!stlMaliyetModul) stlMaliyetModul = await import('/stlMaliyet.js');
    return stlParser;
  }

  /* Aşağıdaki sarmalayıcılar tek kaynak modülü kullanır; modül yüklenmeden
     çağrılırsa güvenli (boş) değer döner — çökme yok. */
  function para(n) {
    if (ORTAM_DIL !== 'tr') return fPara(n);
    return stlMaliyetModul ? stlMaliyetModul.para(n) : '—';
  }
  function turkceAblatif(ad) { return stlMaliyetModul ? stlMaliyetModul.turkceAblatif(ad) : "'den"; }
  function stlOzetMetni(h) { return stlMaliyetModul ? stlMaliyetModul.ozetMetni(h) : ''; }
  function stlCtaMetni(h) { return stlMaliyetModul ? stlMaliyetModul.ctaMetni(h) : '⚡ Bu Filamenti Satın Al ➔'; }
  function stlVerimMetni(h) { return stlMaliyetModul ? stlMaliyetModul.verimMetni(h) : ''; }

  /** Malzeme seçimine en yakın canlı filamenti bulur (stokta + fiyatlı). */
  function stlEnUcuzFilament() {
    return stlMaliyetModul
      ? stlMaliyetModul.enUcuzFilament(durum.filamentler || [], stlDurum.malzeme)
      : null;
  }

  /**
   * Gramaj → maliyet + makara verimi (formül tek kaynakta: /stlMaliyet.js).
   * Makara fiyatı ürünün GERÇEK satış fiyatıdır; makara gramajı fiyat ÷ ₺/kg
   * oranından doğrulanır (500 g makarada verim yanlış çıkmaz).
   */
  function stlHesap() {
    if (!stlDurum.model || !stlParser || !stlMaliyetModul) return null;
    return stlMaliyetModul.hesaplaMaliyet({
      hacimCm3: stlDurum.model.hacimCm3,
      doluluk: stlDurum.doluluk,
      malzeme: stlDurum.malzeme,
      filament: stlEnUcuzFilament(),
      hesaplaGramaj: stlParser.hesaplaGramaj,
    });
  }

  function stlDolulukKiyasVerisi() {
    const m = stlDurum.model;
    if (!m || !stlParser || typeof stlParser.hesaplaGramaj !== 'function') return [];
    const tlKg = aktifTlKg();
    const guc = Number(durum.gucW) || 150;
    const kwhTl = Number(durum.kwhTl) || 0;
    const yipranma = Number(durum.yipranmaSaatTl) || 0;
    const fire = Math.max(0, Math.min(100, Number(durum.fireYuzde) || 0));
    return [10, 15, 25, 50].map((oran) => {
      const gh = stlParser.hesaplaGramaj(m.hacimCm3, oran, stlDurum.malzeme);
      const gram = Math.max(0.5, Number(gh?.gram || 0));
      const sureSa = Math.max(0.1, Math.round((gram / GRAM_SAAT) * 10) / 10);
      const hammadde = paraYuvarla((gram / 1000) * tlKg);
      const elektrik = paraYuvarla(((guc * sureSa) / 1000) * kwhTl);
      const amortisman = paraYuvarla(sureSa * yipranma);
      const net = paraYuvarla(hammadde + elektrik + amortisman);
      const toplam = fire > 0 ? paraYuvarla(net * (1 + fire / 100)) : net;
      return { oran, gram, sureSa, hammadde, toplam };
    });
  }

  function stlDolulukKiyasCiz() {
    const kutu = $('stlDolulukKiyas');
    const izgara = $('stlDolulukIzgara');
    if (!kutu || !izgara) return;
    const satirlar = stlDolulukKiyasVerisi();
    if (!satirlar.length) {
      kutu.hidden = true;
      return;
    }
    kutu.hidden = false;
    const etiketDil = ORTAM_DIL === 'fr' ? 'remplissage' : (ORTAM_DIL === 'ja' ? '充填率' : (ORTAM_DIL === 'cn' ? '填充率' : (ORTAM_DIL === 'ru' ? 'заполнение' : (ORTAM_DIL === 'it' ? 'riempimento' : (ORTAM_DIL === 'en' ? 'infill' : 'doluluk')))));
    const saBir = ORTAM_DIL === 'ja' ? '時間' : (ORTAM_DIL === 'cn' ? '小时' : (ORTAM_DIL === 'fr' || ORTAM_DIL === 'it' ? 'h' : (ORTAM_DIL === 'ru' ? 'ч' : (ORTAM_DIL === 'en' ? 'h' : 'sa'))));
    const yuzdeGoster = (o) => (ORTAM_DIL === 'tr' ? `%${o}` : `${o}%`);

    izgara.innerHTML = '';
    for (const s of satirlar) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('role', 'listitem');
      btn.className = 'stl-infill-kart' + (Math.abs(Number(stlDurum.doluluk) - s.oran) <= 2 ? ' aktif' : '');
      const gramMetin = s.gram >= 100 ? Math.round(s.gram) : (Math.round(s.gram * 10) / 10);
      btn.innerHTML = `
        <span class="stl-infill-oran">${kacis(yuzdeGoster(s.oran))} ${kacis(etiketDil)}</span>
        <strong class="stl-infill-gram">${gramMetin} g</strong>
        <span class="stl-infill-tutar">${kacis(fPara(s.toplam))}</span>
        <span class="stl-infill-meta">~${s.sureSa} ${kacis(saBir)} · ${kacis(fPara(s.hammadde))}</span>`;
      btn.addEventListener('click', () => {
        stlDurum.doluluk = s.oran;
        const sel = $('stlDoluluk');
        if (sel) {
          const secenek = [...(sel.options || [])].find(o => Number(o.value) === s.oran);
          if (secenek) sel.value = secenek.value;
        }
        const kay = $('stlDolulukKaydirici');
        if (kay) kay.value = String(s.oran);
        const dlEt = $('stlDolulukEtiket');
        if (dlEt) dlEt.textContent = yuzdeGoster(s.oran);
        const g = Math.max(1, Math.round(s.gram * 10) / 10);
        durum.gramaj = g;
        durum.sureSaat = s.sureSa;
        durum.sureTahmini = true;
        const gs = $('gramajKaydirici');
        const gn = $('gramaj');
        const ss = $('sureKaydirici');
        const sn = $('sure');
        if (gs) gs.value = String(Math.min(1000, g));
        if (gn) gn.value = String(g);
        if (ss) ss.value = String(Math.min(72, s.sureSa));
        if (sn) sn.value = String(s.sureSa);
        stlCiz();
        render();
      });
      izgara.appendChild(btn);
    }
  }

  function stlMakeOzetiMetni() {
    const h = stlHesap();
    const mCalc = hesapla();
    const gram = h ? (Math.round(h.gram * 10) / 10) : mCalc.gramaj;
    const sure = Math.max(0.1, Math.round((gram / GRAM_SAAT) * 10) / 10);
    const tlKg = aktifTlKg();
    const mat = paraYuvarla((gram / 1000) * tlKg);
    const elT = paraYuvarla((((Number(durum.gucW) || 150) * sure) / 1000) * (Number(durum.kwhTl) || 0));
    const amT = paraYuvarla(sure * (Number(durum.yipranmaSaatTl) || 0));
    const netT = paraYuvarla(mat + elT + amT);
    const tot = durum.fireYuzde > 0 ? paraYuvarla(netT * (1 + durum.fireYuzde / 100)) : netT;
    const yol = ORTAM_DIL === 'fr' ? 'baskihesap.tech/fr/calculateur-cout'
      : (ORTAM_DIL === 'ja' ? 'baskihesap.tech/ja/cost-calculator'
        : (ORTAM_DIL === 'ru' ? 'baskihesap.tech/ru/cost-calculator'
          : (ORTAM_DIL === 'it' ? 'baskihesap.tech/it/cost-calculator'
            : (ORTAM_DIL === 'cn' ? 'baskihesap.tech/cn/cost-calculator'
              : (ORTAM_DIL === 'en' ? 'baskihesap.tech/en/cost-calculator' : 'baskihesap.tech/maliyet.html')))));
    if (ORTAM_DIL === 'fr') {
      return `Filament : ${stlDurum.malzeme} · ${gram}g (remplissage ${stlDurum.doluluk} %) · Coût total estimé (bobine + électricité + usure) : ${fPara(tot)} — calculé sur ${yol}`;
    }
    if (ORTAM_DIL === 'ja') {
      return `フィラメント: ${stlDurum.malzeme} · ${gram}g (充填率 ${stlDurum.doluluk}%) · 造形総原価 (材料+電気+償却): ${fPara(tot)} — ${yol}`;
    }
    if (ORTAM_DIL === 'ru') {
      return `Филамент: ${stlDurum.malzeme} · ${gram} г (заполнение ${stlDurum.doluluk}%) · Расчётная себестоимость (пластик + электричество + износ): ${fPara(tot)} — ${yol}`;
    }
    if (ORTAM_DIL === 'it') {
      return `Filamento: ${stlDurum.malzeme} · ${gram} g (riempimento ${stlDurum.doluluk}%) · Costo stimato di stampa (bobina + elettricità + usura): ${fPara(tot)} — ${yol}`;
    }
    if (ORTAM_DIL === 'cn') {
      return `耗材：${stlDurum.malzeme} · ${gram} g（填充率 ${stlDurum.doluluk}%）· 预估打印成本（耗材 + 电费 + 折旧）：${fPara(tot)} — ${yol}`;
    }
    if (ORTAM_DIL === 'en') {
      return `Filament: ${stlDurum.malzeme} · ${gram}g (${stlDurum.doluluk}% infill) · Est. print cost (spool + electricity + wear): ${fPara(tot)} — verified on ${yol}`;
    }
    return `Filament: ${stlDurum.malzeme} · ${gram}g (%${stlDurum.doluluk} doluluk) · Tahmini baskı maliyeti (makara + elektrik + amortisman): ${fPara(tot)} — ${yol}`;
  }

  /** Model sonuç kartını çizer. */
  function stlCiz() {
    const m = stlDurum.model;
    if (!m) return;

    const b = m.boyutlar || {};
    const sayi = (n, bd = 1) => Number(n || 0).toLocaleString('tr-TR', {
      minimumFractionDigits: bd, maximumFractionDigits: bd,
    });

    const dosyaEl = $('stlDosyaAd');
    if (dosyaEl) {
      const turEtiket = m.tur === '3mf' ? '3MF' : (m.format === 'binary' ? 'Binary STL' : 'ASCII STL');
      dosyaEl.textContent = (stlDurum.dosyaAdi || 'model') + ' · ' + turEtiket
        + ' · ' + Number(m.ucgenSayisi || 0).toLocaleString('tr-TR') + ' üçgen';
    }

    $('stlBoyut').textContent = sayi(b.genislik) + ' × ' + sayi(b.derinlik) + ' × ' + sayi(b.yukseklik);
    $('stlBoyutAlt').textContent = 'G × D × Y mm';
    $('stlHacim').textContent = sayi(m.hacimCm3, 2) + ' cm³';
    $('stlHacimAlt').textContent = sayi(m.hacimMm3, 0) + ' mm³ katı hacim';

    const h = stlHesap();
    if (h) {
      $('stlGram').textContent = sayi(h.gram, 1) + ' g';
      $('stlGramAlt').textContent = '%' + stlDurum.doluluk + ' doluluk · ' + stlDurum.malzeme
        + ' · etkin %' + Math.round(h.etkinDoluluk * 100);
      // Slider + etiket her zaman gerçek durumu göstersin (select/slider senkron).
      const kay = $('stlDolulukKaydirici');
      if (kay && Number(kay.value) !== Number(stlDurum.doluluk)) kay.value = String(stlDurum.doluluk);
      const dlEtiket = $('stlDolulukEtiket');
      if (dlEtiket) dlEtiket.textContent = '%' + stlDurum.doluluk;

      // Görsel: STL içindeki doluluk → gramaj & maliyet karşılaştırma matrisi
      stlDolulukKiyasCiz();

      // Akıllı satın alma kartı
      const satin = $('stlSatin');
      if (h.filament) {
        satin.hidden = false;
        $('stlSatinSite').textContent = (h.filament.site || 'Mağaza')
          + (h.filament.kargo ? ' · ' + h.filament.kargo : '');
        $('stlSatinUrun').textContent = h.filament.ad || 'Filament';
        $('stlSatinFiyat').textContent = para(h.makaraFiyat)
          + (h.makaraGram && h.makaraGram !== 1000 ? ` / ${h.makaraGram} g` : ' / 1 kg makara');
        $('stlSatinParca').textContent = h.parcaMaliyet != null
          ? para(h.parcaMaliyet) + ' / parça'
          : '—';
        $('stlSatinDetay').textContent = stlVerimMetni(h);
        const ozetEl = $('stlSatinOzet');
        if (ozetEl) ozetEl.textContent = stlOzetMetni(h);

        const btn = $('stlSatinBtn');
        btn.href = h.filament.url;
        btn.textContent = stlCtaMetni(h);
        btn.setAttribute('rel', 'noopener sponsored');
        btn.setAttribute('target', '_blank');
        btn.dataset.siteId = h.filament.siteId || '';
        btn.dataset.fiyat = String(h.makaraFiyat || '');
      } else {
        satin.hidden = true;
        const ozetEl = $('stlSatinOzet');
        if (ozetEl) ozetEl.textContent = stlOzetMetni(h);
      }
    }

    $('stlSonuc').hidden = false;
    // 🎨 Silüet + 🧾 teklif fişi (2026-11-12)
    stlSiluetCiz().catch(() => { /* opsiyonel */ });
    const teklifBtn = $('stlTeklifFisBtn');
    if (teklifBtn) teklifBtn.hidden = false;
  }

  /* ================= 🎨 Silüet + 🧾 Teklif fişi (2026-11-12) ================= */

  let teklifModul = null;
  async function teklifModulleriniYukle() {
    if (!teklifModul) {
      teklifModul = {
        teklif: await import('/stlTeklif.js'),
        siluet: await import('/stlSiluet.js'),
      };
    }
    return teklifModul;
  }

  async function stlSiluetCiz() {
    const canvas = $('stlSiluetCanvas');
    if (!canvas || !stlDurum.model) return;
    const { siluet } = await teklifModulleriniYukle();
    siluet.cizModelSilueti(canvas, stlDurum.rawBuffer, stlDurum.model.boyutlar || {}, {
      ucgenSayisi: stlDurum.model.ucgenSayisi,
      format: stlDurum.model.format,
    });
  }

  /** Formdaki gramaj + canlı filament ₺/kg ile fiş verisini üretir. */
  async function teklifFisiniAc() {
    const modal = $('teklifFisModal');
    if (!modal) return;
    const { teklif } = await teklifModulleriniYukle();
    const h = hesapla(); // maliyet.js çekirdeği — tek kaynak
    const t = teklif.teklifHesapla({
      gram: h.gramaj,
      tlKg: Number(h.tlKg) || 0,
      malzeme: stlDurum.malzeme,
      doluluk: stlDurum.doluluk,
      sureSaat: h.sureSaat,
      dosyaAdi: stlDurum.dosyaAdi || '3D Parça',
      boyutlar: stlDurum.model?.boyutlar || null,
      gucW: h.gucW,
      kwhTl: h.kwhTl,
      yipranmaSaatTl: h.yipranmaSaatTl,
      karCarpani: durum.karCarpani,
    });
    if (!t) return;

    const yaz = (id, deger) => { const el = $(id); if (el) el.textContent = deger; };
    const p = (n) => (ORTAM_DIL === 'tr' ? ('₺' + teklif.para(n)) : fPara(n));

    yaz('fisTarih', teklif.tarihMetni(new Date()));
    yaz('fisModelAd', t.dosyaAdi);
    yaz('fisEbat', teklif.ebatMetni(t.boyutlar));
    yaz('fisGramaj', `${Math.round(t.gram)} g · ${yuzdeMetni(t.doluluk)} ${M_SZ.dolulukKel || 'doluluk'}`);
    yaz('fisMalzeme', t.malzeme);
    yaz('fisSure', `≈ ${t.sureSaat.toLocaleString('tr-TR')} saat${t.sureTahmini ? ' (tahmini)' : ''}`);
    yaz('fisFilamentMaliyet', t.fiyatBilgisiVar ? `${p(t.hammadde)} · ${p(t.tlKg)}/kg` : 'canlı fiyat alınamadı');
    yaz('fisElektrikMaliyet', `${p(t.elektrik)} · ${t.kwh} kWh`);
    yaz('fisYipranmaMaliyet', p(t.amortisman));
    yaz('fisNetMaliyet', p(t.net));
    yaz('fisSatisFiyat', p(t.satisFiyati));
    yaz('fisKarNotu', M_SZ.karDahil ? M_SZ.karDahil(yuzdeMetni(t.karYuzde), p(t.kar)) : `Atölye kâr marjı %${t.karYuzde} dahil · kâr ${p(t.kar)}`);

    const metin = teklif.teklifMetni(t);
    const wa = $('fisWhatsappBtn');
    if (wa) {
      wa.onclick = () => window.open(
        `https://api.whatsapp.com/send?text=${encodeURIComponent(metin)}`, '_blank', 'noopener',
      );
    }
    const kopyala = $('fisKopyalaBtn');
    if (kopyala) {
      kopyala.onclick = async () => {
        try {
          await navigator.clipboard.writeText(metin);
          kopyala.textContent = '✓ Kopyalandı';
          setTimeout(() => { kopyala.textContent = '📋 Fişi Kopyala'; }, 1500);
        } catch { /* metin seçilebilir */ }
      };
    }
    const yazdir = $('fisYazdirBtn');
    if (yazdir) yazdir.onclick = () => window.print();

    modal.hidden = false;
  }

  function teklifFisiniBagla() {
    const btn = $('stlTeklifFisBtn');
    if (btn) btn.onclick = () => { teklifFisiniAc(); };
    const modal = $('teklifFisModal');
    if (!modal) return;
    const kapat = () => { modal.hidden = true; };
    $('fisKapatBtn')?.addEventListener('click', kapat);
    $('teklifModalKapat')?.addEventListener('click', kapat);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !modal.hidden) kapat();
    });
  }

  /** Dosyayı ayrıştırır (tamamı bellekte). */
  async function stlDosyaIsle(dosya) {
    const durumEl = $('stlDurum');
    if (!dosya) return;

    if (!/\.(stl|3mf)$/i.test(dosya.name || '')) {
      durumEl.textContent = '⚠️ Yalnızca .stl ve .3mf dosyaları desteklenir.';
      durumEl.className = 'stl-durum hata';
      return;
    }
    if (dosya.size > STL_MAKS_BAYT) {
      durumEl.textContent = '⚠️ Dosya çok büyük (' + (dosya.size / 1048576).toFixed(1)
        + ' MB). En fazla 100 MB.';
      durumEl.className = 'stl-durum hata';
      return;
    }

    const okumaMetni = {
      en: '⏳ Reading model… (' + (dosya.size / 1048576).toFixed(2) + ' MB)',
      fr: '⏳ Lecture du modèle… (' + (dosya.size / 1048576).toFixed(2) + ' Mo)',
      ja: '⏳ モデルを読み込み中… (' + (dosya.size / 1048576).toFixed(2) + ' MB)',
    }[ORTAM_DIL] || ('⏳ Model okunuyor… (' + (dosya.size / 1048576).toFixed(1) + ' MB)');
    durumEl.textContent = okumaMetni;
    durumEl.className = 'stl-durum';

    try {
      const parser = await stlParserYukle();
      const tampon = await dosya.arrayBuffer();
      const t0 = performance.now();
      const model = await parser.parseModel(tampon, { ad: dosya.name });
      const sureMs = Math.round(performance.now() - t0);

      stlDurum.model = model;
      stlDurum.dosyaAdi = dosya.name;
      stlDurum.rawBuffer = tampon;
      stlCiz();
      const ucgenStr = Number(model.ucgenSayisi).toLocaleString(ORTAM_YEREL || 'tr-TR');
      durumEl.textContent = ({
        en: `✅ ${ucgenStr} triangles parsed · ${sureMs} ms · processed locally`,
        fr: `✅ ${ucgenStr} triangles analysés · ${sureMs} ms · traitement local`,
        ja: `✅ ${ucgenStr} ポリゴン解析完了 · ${sureMs} ms · ブラウザ内処理`,
      }[ORTAM_DIL] || `✅ ${ucgenStr} üçgen ayrıştırıldı · ${sureMs} ms · dosya cihazınızdan çıkmadı`);
      durumEl.className = 'stl-durum basarili';
    } catch (e) {
      stlDurum.model = null;
      $('stlSonuc').hidden = true;
      durumEl.textContent = '❌ ' + String(e?.message || e).slice(0, 160);
      durumEl.className = 'stl-durum hata';
    }
  }

  function stlOlaylariBagla() {
    const birak = $('stlBirak');
    const girdi = $('stlDosya');
    if (!birak || !girdi) return;

    // Tıklama / klavye ile dosya seçimi
    birak.addEventListener('click', () => girdi.click());
    birak.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); girdi.click(); }
    });
    girdi.addEventListener('change', async () => {
      await stlDosyaIsle(girdi.files?.[0]);
      girdi.value = ''; // aynı dosya tekrar seçilebilsin
    });

    // Sürükle-bırak
    let derinlik = 0;
    const vurgula = (ac) => birak.classList.toggle('uzerinde', ac);
    birak.addEventListener('dragenter', (e) => {
      e.preventDefault(); derinlik++; vurgula(true);
    });
    birak.addEventListener('dragover', (e) => {
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
    });
    birak.addEventListener('dragleave', (e) => {
      e.preventDefault(); derinlik = Math.max(0, derinlik - 1);
      if (!derinlik) vurgula(false);
    });
    birak.addEventListener('drop', async (e) => {
      e.preventDefault(); derinlik = 0; vurgula(false);
      await stlDosyaIsle(e.dataTransfer?.files?.[0]);
    });

    // Kontroller: anında yeniden hesapla (select + slider aynı yolu kullanır).
    const dolulukUygula = (val) => {
      const n = Number(val);
      if (!Number.isFinite(n) || n < 1 || n > 100) return;
      stlDurum.doluluk = Math.round(n);
      const sel = $('stlDoluluk');
      if (sel) {
        const secenek = [...(sel.options || [])].find(o => Number(o.value) === stlDurum.doluluk);
        if (secenek) sel.value = secenek.value;
      }
      const kay = $('stlDolulukKaydirici');
      if (kay && Number(kay.value) !== stlDurum.doluluk) kay.value = String(stlDurum.doluluk);
      const etiket = $('stlDolulukEtiket');
      if (etiket) etiket.textContent = '%' + stlDurum.doluluk;
      stlCiz();
    };
    const malzemeUygula = (val) => {
      stlDurum.malzeme = String(val || 'PLA').toUpperCase();
      const sel = $('stlMalzeme');
      if (sel && sel.value !== stlDurum.malzeme) {
        const secenek = [...(sel.options || [])].find(o => o.value.toUpperCase() === stlDurum.malzeme);
        if (secenek) sel.value = secenek.value;
      }
      stlCiz();
    };
    const dolulukEl = $('stlDoluluk');
    if (dolulukEl) {
      dolulukEl.addEventListener('input', (e) => dolulukUygula(e.target.value));
      dolulukEl.addEventListener('change', (e) => dolulukUygula(e.target.value));
    }
    // Canlı slider (varsa) — yüzde 1..100 arası anlık güncelleme.
    const dolulukKaydirici = $('stlDolulukKaydirici');
    if (dolulukKaydirici) {
      dolulukKaydirici.addEventListener('input', (e) => dolulukUygula(e.target.value));
      dolulukKaydirici.addEventListener('change', (e) => dolulukUygula(e.target.value));
    }
    const malzemeEl = $('stlMalzeme');
    if (malzemeEl) {
      malzemeEl.addEventListener('input', (e) => malzemeUygula(e.target.value));
      malzemeEl.addEventListener('change', (e) => malzemeUygula(e.target.value));
    }
    // Malzeme çipleri (varsa): tıklayınca aynı akış.
    document.querySelectorAll('[data-stl-malzeme]').forEach(btn => {
      btn.addEventListener('click', () => malzemeUygula(btn.dataset.stlMalzeme));
    });

    $('stlTemizle')?.addEventListener('click', () => {
      stlDurum.model = null;
      stlDurum.dosyaAdi = null;
      $('stlSonuc').hidden = true;
      const d = $('stlDurum');
      if (d) { d.textContent = ''; d.className = 'stl-durum'; }
    });

    // Örnek AI / test STL modelleri: 1 tıkla indirip bellekte ayrıştır ve hesaplayıcıya uygula
    document.querySelectorAll('[data-stl-ornek]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const yol = btn.getAttribute('data-stl-ornek');
        const ad = btn.getAttribute('data-stl-ad') || 'ornek.stl';
        if (!yol) return;
        const eskiMetin = btn.textContent;
        btn.disabled = true;
        try {
          const yanit = await fetch(yol);
          if (!yanit.ok) throw new Error('HTTP ' + yanit.status);
          const buf = await yanit.arrayBuffer();
          const dosya = new File([buf], ad, { type: 'model/stl' });
          await stlDosyaIsle(dosya);
          const h = stlHesap();
          if (h && h.gram > 0) {
            const g = Math.max(1, Math.round(h.gram * 10) / 10);
            durum.gramaj = g;
            const tahminiSure = Math.max(0.2, Math.round((g / GRAM_SAAT) * 10) / 10);
            durum.sureSaat = tahminiSure;
            durum.sureTahmini = true;
            const gs = $('gramajKaydirici');
            const gn = $('gramaj');
            const ss = $('sureKaydirici');
            const sn = $('sure');
            if (gs) gs.value = String(Math.min(1000, g));
            if (gn) gn.value = String(g);
            if (ss) ss.value = String(Math.min(72, tahminiSure));
            if (sn) sn.value = String(tahminiSure);
            render();
          }
        } catch (e) {
          const d = $('stlDurum');
          if (d) {
            d.textContent = '❌ ' + String(e?.message || e).slice(0, 120);
            d.className = 'stl-durum hata';
          }
        } finally {
          btn.disabled = false;
          if (btn.textContent !== eskiMetin) btn.textContent = eskiMetin;
        }
      });
    });

    // Gramajı hesaplayıcıya aktar (manuel girişe gerek kalmasın)
    $('stlAktar')?.addEventListener('click', () => {
      const h = stlHesap();
      if (!h || !(h.gram > 0)) return;
      const g = Math.max(1, Math.round(h.gram * 10) / 10);
      durum.gramaj = g;
      const gs = $('gramajKaydirici');
      const gn = $('gramaj');
      if (gs) gs.value = String(Math.min(1000, g));
      if (gn) gn.value = String(g);
      render();
      const d = $('stlDurum');
      if (d) {
        d.textContent = '✅ ' + g + ' g hesaplayıcıya aktarıldı — aşağıdaki maliyet dökümü güncellendi.';
        d.className = 'stl-durum basarili';
      }
      document.querySelector('.mz-duzen')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    $('stlMakeKopyalaBtn')?.addEventListener('click', async () => {
      const metin = stlMakeOzetiMetni();
      const durumEl = $('stlMakeDurum');
      let ok = false;
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(metin);
          ok = true;
        }
      } catch { ok = false; }
      if (!ok) {
        const ta = document.createElement('textarea');
        ta.value = metin;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try { ok = document.execCommand('copy'); } catch { ok = false; }
        document.body.removeChild(ta);
      }
      if (durumEl) {
        durumEl.textContent = ok
          ? ({ en: '✅ Print breakdown copied to clipboard.', fr: '✅ Résumé copié dans le presse-papiers.', ja: '✅ コピーしました。' }[ORTAM_DIL] || '✅ Baskı özeti panoya kopyalandı.')
          : metin;
      }
    });
  }

  /**
   * Ana sayfadaki mikro dropzone'dan gelen model özetini devralır (2026-11-08).
   * Dosyanın kendisi taşınmaz (100 MB'a kadar olabilir); yalnızca hacim/ebat
   * özeti sessionStorage'da tutulur — böylece ağ isteği yine YOK.
   */
  function stlDevral() {
    try {
      const ham = sessionStorage.getItem('stlModelOzet');
      if (!ham) return false;
      sessionStorage.removeItem('stlModelOzet');
      const veri = JSON.parse(ham);
      if (!veri || !(Number(veri.hacimCm3) > 0)) return false;
      stlDurum.model = {
        hacimCm3: Number(veri.hacimCm3),
        hacimMm3: Number(veri.hacimMm3) || Number(veri.hacimCm3) * 1000,
        boyutlar: veri.boyutlar || {},
        ucgenSayisi: Number(veri.ucgenSayisi) || 0,
        tur: veri.tur || 'stl',
        format: veri.format || 'binary',
        devralindi: true,
      };
      stlDurum.dosyaAdi = veri.dosyaAdi || 'model.stl';
      if (veri.doluluk) stlDurum.doluluk = Math.round(Number(veri.doluluk)) || 20;
      if (veri.malzeme) stlDurum.malzeme = String(veri.malzeme).toUpperCase();
      // Kontrolleri devralınan değerlerle senkronla (kullanıcı aynı ayarla devam etsin).
      const sel = $('stlDoluluk');
      if (sel) {
        const secenek = [...(sel.options || [])].find(o => Number(o.value) === stlDurum.doluluk);
        if (secenek) sel.value = secenek.value;
      }
      const kay = $('stlDolulukKaydirici');
      if (kay) kay.value = String(stlDurum.doluluk);
      const etiket = $('stlDolulukEtiket');
      if (etiket) etiket.textContent = '%' + stlDurum.doluluk;
      const malzemeSel = $('stlMalzeme');
      if (malzemeSel) {
        const secenek = [...(malzemeSel.options || [])]
          .find(o => o.value.toUpperCase() === stlDurum.malzeme);
        if (secenek) malzemeSel.value = secenek.value;
      }
      const d = $('stlDurum');
      if (d) {
        d.textContent = '✅ Model ana sayfadan devralındı — dosya cihazınızdan çıkmadı.';
        d.className = 'stl-durum basarili';
      }
      return true;
    } catch {
      return false;
    }
  }

  async function meshyMaliyetRotasyonBaslat() {
    const slotEl = document.getElementById('meshyMaliyetBannerSlot') || document.getElementById('meshyMaliyetBanner')?.parentElement;
    if (!slotEl) return;

    slotEl.addEventListener('click', (e) => {
      const btn = e.target.closest('#meshyKodKopyalaBtn');
      if (!btn) return;
      const kod = btn.getAttribute('data-meshy-kod') || 'XMASGIFT70';
      const okTxt = btn.getAttribute('data-etiket-ok') || 'Copied ✓';
      if (navigator.clipboard) navigator.clipboard.writeText(kod).catch(() => {});
      const eski = btn.innerHTML;
      btn.textContent = okTxt;
      setTimeout(() => { if (btn.isConnected) btn.innerHTML = eski; }, 2200);
    });

    const bannerEl = document.getElementById('meshyMaliyetBanner');
    if (!bannerEl) return;
    const dil = bannerEl.getAttribute('data-dil') || 'tr';

    const uygula = (mb, idx) => {
      if (!mb?.aktif || !Array.isArray(mb.bannerlar) || !mb.bannerlar.length) return;
      const b = mb.bannerlar[((idx % mb.bannerlar.length) + mb.bannerlar.length) % mb.bannerlar.length];
      const box = document.getElementById('meshyMaliyetBanner');
      if (!box || !b) return;
      box.setAttribute('data-banner-id', b.id);
      box.setAttribute('data-banner-index', String(idx));
      box.setAttribute('data-boyut', `${b.width}x${b.height}`);
      box.setAttribute('aria-label', b.alt || '');
      const link = document.getElementById('meshyMaliyetLink');
      if (link && b.url) link.href = b.url;
      const srcEl = document.getElementById('meshyMaliyetKaynak');
      if (srcEl) {
        if (b.webpSrcset) srcEl.setAttribute('srcset', b.webpSrcset);
        if (b.webpSizes) srcEl.setAttribute('sizes', b.webpSizes);
        else srcEl.removeAttribute('sizes');
      }
      const img = document.getElementById('meshyMaliyetImg');
      if (img) {
        img.src = b.gorsel;
        img.alt = b.alt || '';
        img.width = b.width;
        img.height = b.height;
      }
      const notEl = document.getElementById('meshyMaliyetNot');
      if (notEl && b.not) notEl.textContent = b.not;
      const btn = document.getElementById('meshyKodKopyalaBtn');
      if (btn && b.kopyalandiMetin) btn.setAttribute('data-etiket-ok', b.kopyalandiMetin);
    };

    try {
      const res = await fetch('/api/kampanyalar?dil=' + encodeURIComponent(dil), { credentials: 'same-origin' });
      const d = await res.json().catch(() => null);
      const mb = d?.maliyetBanner;
      if (!res.ok || !mb?.aktif || !Array.isArray(mb.bannerlar) || !mb.bannerlar.length) {
        if (mb && mb.aktif === false) bannerEl.remove();
        return;
      }
      const mevcutIdx = Number(bannerEl.getAttribute('data-banner-index'));
      const aktifIdx = Math.floor(Date.now() / (4 * 3600000)) % mb.bannerlar.length;
      if (mevcutIdx !== aktifIdx) uygula(mb, aktifIdx);

      const sonrakiPlanla = () => {
        const pencere = 4 * 3600000;
        const kalanMs = Math.max(15000, Math.min(pencere + 2000, (Math.floor(Date.now() / pencere) + 1) * pencere - Date.now() + 1000));
        setTimeout(() => {
          const yeniIdx = Math.floor(Date.now() / pencere) % mb.bannerlar.length;
          uygula(mb, yeniIdx);
          sonrakiPlanla();
        }, kalanMs);
      };
      sonrakiPlanla();
    } catch { /* sunucu HTML'i zaten aktif slotta kalır */ }
  }

  async function baslat() {
    olaylariBagla();
    stlOlaylariBagla();
    teklifFisiniBagla();
    meshyMaliyetRotasyonBaslat();

    // Slicer sayfasından/eklentiden gelen ?gramaj=...&sure=...&tlKg=... ön doldurması
    try {
      const qs = new URLSearchParams(location.search);
      const qg = Number(qs.get('gramaj'));
      const qSure = Number(qs.get('sure'));
      const qTlKg = Number(qs.get('tlKg'));
      if (Number.isFinite(qg) && qg >= 1 && qg <= 50000) durum.gramaj = Math.round(qg * 10) / 10;
      if (Number.isFinite(qSure) && qSure > 0 && qSure <= 500) durum.sureSaat = Math.round(qSure * 100) / 100;
      if (Number.isFinite(qTlKg) && qTlKg >= 1 && qTlKg <= 50000) durum.manuelTlKg = Math.round(qTlKg * 100) / 100;
    } catch { /* yoksay */ }

    // İlk boyama: JS yüklenmeden önce de anlamlı görünsün
    $('gramaj').value = String(durum.gramaj);
    $('gramajKaydirici').value = String(durum.gramaj);
    $('sure').value = String(durum.sureSaat);
    $('sureKaydirici').value = String(durum.sureSaat);
    $('kwhTl').value = String(durum.kwhTl);
    $('yipranma').value = String(durum.yipranmaSaatTl);
    $('manuelTlKg').value = String(durum.manuelTlKg);
    $('karKaydirici').value = String(Math.round((durum.karCarpani - 1) * 100));
    render();

    await yazicilariYukle();
    render();
    await filamentleriYukle();
    // Filament fiyatları geldikten SONRA devralınan modeli çiz (fiyat kartı dolu olsun).
    // Devralmada dosya yeniden ayrıştırılmaz; hacim/ebat özeti hazır gelir, fakat
    // gramaj/maliyet için parser + maliyet modülü yine de yüklenmelidir.
    if (stlDevral()) {
      try {
        await stlParserYukle();
        stlCiz();
      } catch (e) {
        const d = $('stlDurum');
        if (d) {
          d.textContent = '⚠️ Model devralındı ancak hesaplayıcı yüklenemedi: '
            + String(e?.message || e).slice(0, 120);
          d.className = 'stl-durum hata';
        }
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', baslat);
  } else {
    baslat();
  }

  // Testler için (ağ olmadan hesap doğrulaması)
  window.__maliyetTest = {
    hesapla, durum, stlDurum, stlHesap, stlCiz, stlDosyaIsle,
    stlOzetMetni, stlCtaMetni, turkceAblatif, para, stlEnUcuzFilament,
    stlParserAyarla: (p) => { stlParser = p; },
    stlModelAyarla: (model, ek = {}) => { stlDurum.model = model; Object.assign(stlDurum, ek); },
    ayarla: (patch) => { Object.assign(durum, patch); return hesapla(); },
  };
})();
