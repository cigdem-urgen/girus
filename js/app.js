/* =========================================================
   girus · Fatura Oluştur — sayfa mantığı
   Bağımlılık yok; düz JavaScript.
   ========================================================= */
(function () {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  // Aynı şablon fatura ve irsaliye için kullanılır (body data-doc="irsaliye")
  const DOC = document.body.dataset.doc || 'fatura';
  const IRS = DOC === 'irsaliye';
  const DOC_LBL = IRS ? 'irsaliye' : 'fatura';

  /* ---------- Sayı biçimlendirme (tr-TR) ---------- */
  const fmt2 = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fmtMoney = (n) => fmt2.format(n);

  /** "4.500,00" / "%5,00" / "4500.5" → sayı */
  function parseNum(value) {
    if (typeof value === 'number') return value;
    let s = String(value || '').replace(/[%₺\s]/g, '');
    if (!s) return 0;
    if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
    const n = parseFloat(s);
    return Number.isFinite(n) ? n : 0;
  }
  const fmtPct = (n) => '%' + fmt2.format(n);
  // Birim fiyat: tutardan geri hesaplanınca küsurat kaybolmasın diye 6 haneye kadar gösterilir
  const fmtP = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 6 });
  const fmtPrice = (n) => fmtP.format(n);

  /* ---------- Ana veriler ---------- */
  const DEPOTS = ['DP001', 'DP002', 'DP003'];
  const UNITS = [...new Set([...(window.TANIM ? window.TANIM.load('birim').filter((b) => b.aktif !== false).map((b) => b.kod) : []), 'Adet', 'Saat', 'Paket'])];
  // Stokta yalnız kartındaki birimler seçilir; diğer satırlarda bütün birimler
  const birimOps = (l) => { const b = l.type === 'Stok' && window.STOK ? window.STOK.birimler(l.code) : []; return [...new Set([...(b.length ? b : UNITS), l.unit])].filter(Boolean); };
  // Tip: S = Stok, H = Hizmet, M = Muhasebe (PDF: Detay Alanlar)
  const TYPES = ['Stok', 'Hizmet', 'Muhasebe'];
  const TYPE_ICONS = { Stok: 'i-box', Hizmet: 'i-cloud', Muhasebe: 'i-book' };
  // KDV Kodu seçilince oran Vergi Tanımlarından otomatik gelir
const VAT_CODES = (window.TANIM && window.TANIM.kdvler ? [...new Set([...window.TANIM.kdvler(), 20, 10, 1, 0])] : [20, 10, 1, 0]).map((rate) => ({ code: `KDV${String(rate).padStart(2, '0')}`, rate }));
  const vatRate = (code) => (VAT_CODES.find((v) => v.code === code) || { rate: 0 }).rate;
  const VAT_MODES = ['Hariç', 'Dahil'];
  const PROFIT_CENTERS = ['', 'KM01', 'KM02', 'KM03'];
  const CURRENCIES = ['TRY', 'USD', 'EUR'];
  const RATE_TYPES = ['Döviz Satış', 'Döviz Alış', 'Efektif Satış', 'Efektif Alış'];
  const SYMBOLS = { TRY: '₺', USD: '$', EUR: '€' };
  // Türkiye kullanımı: para simgesi tutardan sonra gelir (1.140,00 ₺)
  const money = (n, cur = 'TRY') => fmtMoney(n) + (SYMBOLS[cur] ? '\u00a0' + SYMBOLS[cur] : '');
  // Satır detay listeleri (örnek; gerçekte ilgili tanım ekranlarından gelir)
  // İskontolar elle yazılmaz, İskonto Tanım'daki kayıtlardan seçilir (eski kayıtlarda kalan kodlar korunur)
  const ISK_TAN = (() => {
    const T = window.TANIM, g = window.ORTAK ? window.ORTAK.today() : '';
    const l = T ? T.load('iskonto').filter((x) => x.aktif !== false && x.sekil !== 'Tutar' && (!x.bas || x.bas <= g) && (!x.bit || x.bit >= g)).map((x) => ({ code: x.kod, ad: x.ad, rate: +x.oran || 0 })) : [];
    let ham = ''; try { ham = (localStorage.getItem('girus.faturaList.v1') || '') + Object.keys(localStorage).filter((k) => /fatura|irsaliye/i.test(k)).map((k) => localStorage.getItem(k)).join(''); } catch (e) { /* yoksay */ }
    [['ISK001', 5], ['ISK002', 10], ['ISK003', 15], ['FA001', 1], ['FA002', 3]].forEach(([code, rate]) => { if (ham.includes(`"${code}"`)) l.push({ code, ad: 'Eski kayıt', rate }); });
    return l;
  })();
  const LINE_DISC = [{ code: '', rate: 0 }, ...ISK_TAN];
  const TEVK_CODES = [
    { code: '', label: '—', a: 0, b: 1 },
    { code: '601', label: '601 · Yapım işleri (4/10)', a: 4, b: 10 },
    { code: '602', label: '602 · Etüt, proje, danışmanlık (9/10)', a: 9, b: 10 },
    { code: '603', label: '603 · Bakım onarım (7/10)', a: 7, b: 10 },
    { code: '604', label: '604 · Yemek servis (5/10)', a: 5, b: 10 },
    { code: '624', label: '624 · Yük taşımacılığı (2/10)', a: 2, b: 10 },
  ];
  const OZEL_CODES = ['', 'OZ01', 'OZ02', 'OZ03'];
  const LOTS = ['', 'PRT-2412', 'PRT-2501', 'PRT-2502'];
  const PACKS = ['', 'KOLI', 'PALET', 'POSET'];
  const FEATURES = [['', 'Siyah', 'Beyaz', 'Gri'], ['', 'Küçük', 'Orta', 'Büyük'], ['', 'Ahşap', 'Metal', 'Plastik']];
  const RESERVATIONS = ["Satış Siparişi'ne Göre", 'Serbest', 'Rezervasyonsuz'];
  const MOVE_MODES = ['Stok Hareketi Yapılacak', 'Stok Hareketi Yapılmayacak'];

  // Kolon grupları = Kalem Detayı panelindeki bölümler. Grup açılınca o bölümün tüm alanları tabloya gelir.
  // (İskonto Oranı ve KDV Kodu zaten temel kolon olduğu için gruplarda tekrar edilmez.)
  const dashL = (v) => v || '—';
  const COL_GROUPS = [
    { id: 'doviz', title: 'Fiyat ve Döviz', cols: [
      { k: 'priceList', t: 'Fiyat Liste Kodu', kind: 'text', w: 130, ph: 'Liste' },
      { k: 'currency', t: 'Para Birimi', kind: 'calc', text: 1, w: 90 },
      { k: 'rateType', t: 'Kur Tipi', kind: 'calc', text: 1, w: 120 },
      { k: 'rate', t: 'Kur', kind: 'calc', w: 100 },
      { k: 'ypPrice', t: 'YP Birim Fiyat', kind: 'calc', w: 120 },
      { k: 'ypNet', t: 'YP Mal Tutar', kind: 'calc', w: 120 },
      { k: 'localNet', t: 'Yerel Tutar (TRY)', kind: 'calc', w: 130 }] },
    { id: 'iskonto', title: 'İskonto', cols: [
      { k: 'discCode', t: 'İskonto Kodu', kind: 'select', list: () => LINE_DISC.map((d) => d.code), lab: dashL, w: 110 },
      { k: 'discAmt', t: 'İskonto Tutarı', kind: 'calc', w: 120 },
      { k: 'discNet', t: 'İskontolu Tutar', kind: 'calc', w: 120 },
      { k: 'netPrice', t: 'Net Birim Fiyat', kind: 'calc', w: 120 },
      { k: 'ypDisc', t: 'YP İskonto Tutarı', kind: 'calc', w: 130 }] },
    { id: 'vergi', title: 'Vergi', cols: [
      { k: 'vatMode', t: 'KDV Durumu', kind: 'select', list: () => VAT_MODES, w: 100 },
      { k: 'vatRate', t: 'KDV Oranı', kind: 'calc', w: 84 },
      { k: 'kdvAmt', t: 'KDV Tutarı', kind: 'calc', w: 110 },
      { k: 'ypKdv', t: 'YP KDV Tutarı', kind: 'calc', w: 120 },
      { k: 'tevkifat', t: 'Tevkifat Kodu', kind: 'select', list: () => TEVK_CODES.map((x) => x.code), lab: dashL, w: 110 },
      { k: 'tevkRate', t: 'Tevkifat Oranı', kind: 'calc', w: 110 },
      { k: 'tevkAmt', t: 'Tevkifat Tutarı', kind: 'calc', w: 120 },
      { k: 'otv', t: 'Maktu ÖTV Tutarı', kind: 'num', w: 130 }] },
    { id: 'referans', title: 'Referans ve Açıklama', cols: [
      { k: 'refNo', t: 'Referans Belge No', kind: 'text', w: 140 },
      { k: 'returnDate', t: 'İade Tarihi', kind: 'date', w: 140 },
      { k: 'note1', t: 'Açıklama', kind: 'text', w: 180, max: 100 },
      { k: 'note', t: 'Not', kind: 'text', w: 140 },
      { k: 'ozel1', t: 'Özel Kod 1', kind: 'select', list: () => OZEL_CODES, lab: dashL, w: 110 },
      { k: 'ozel2', t: 'Özel Kod 2', kind: 'select', list: () => OZEL_CODES, lab: dashL, w: 110 },
      { k: 'profitCenter', t: 'Kar Merkezi', kind: 'select', list: () => PROFIT_CENTERS, lab: dashL, w: 110 },
      { k: 'dagitim', t: 'Belge Dağıtım Tutarı', kind: 'calc', w: 150 }] },
    { id: 'stok', title: 'Stok Detayı', stockOnly: true, cols: [
      { k: 'manualName', t: 'Manuel Stok Adı', kind: 'text', w: 160 },
      { k: 'serialNo', t: 'Kimlik Seri No', kind: 'text', w: 130 },
      { k: 'lot', t: 'Parti Kodu', kind: 'select', list: () => LOTS, lab: dashL, w: 120 },
      { k: 'pack', t: 'Ambalaj Tip Kodu', kind: 'select', list: () => PACKS, lab: dashL, w: 130 },
      { k: 'feat1', t: 'Özellik 1', kind: 'select', list: () => FEATURES[0], lab: dashL, w: 100 },
      { k: 'feat2', t: 'Özellik 2', kind: 'select', list: () => FEATURES[1], lab: dashL, w: 100 },
      { k: 'feat3', t: 'Özellik 3', kind: 'select', list: () => FEATURES[2], lab: dashL, w: 100 },
      { k: 'bomAlt', t: 'Ürün Ağacı Alternatif No', kind: 'text', w: 170 },
      { k: 'bomRev', t: 'Ürün Ağacı Rev. No', kind: 'text', w: 140 },
      { k: 'stockQty', t: 'Stok Takip Br. Çevrim Miktarı', kind: 'calc', w: 200 },
      { k: 'reservation', t: 'Rezervasyon Tipi', kind: 'select', list: () => RESERVATIONS, w: 170 }] },
  ];
  // İrsaliye kalemlerinde ek alanlar (eski ekrandaki kolonlar)
  if (IRS) {
    const ref = COL_GROUPS.find((g) => g.id === 'referans').cols;
    ref.splice(ref.findIndex((c) => c.k === 'note') + 1, 0,
      { k: 'custRef', t: 'Müşteri Referans Kod', kind: 'text', w: 160 },
      { k: 'sellerCode', t: 'Satıcı Kodu', kind: 'text', w: 120 });
    COL_GROUPS.find((g) => g.id === 'stok').cols.push(
      { k: 'resRel', t: 'Rezervasyon İlişki No', kind: 'text', w: 170 },
      { k: 'soNo', t: 'Stş. Spr. No', kind: 'text', w: 150 },
      { k: 'fason', t: 'Fason?', kind: 'select', list: () => ['Hayır', 'Evet'], w: 90 },
      { k: 'moveMode', t: 'Hareket Şekli', kind: 'select', list: () => MOVE_MODES, w: 200 },
      { k: 'scrap', t: 'Hurda Miktarı', kind: 'num', w: 120 });
    COL_GROUPS.push({ id: 'maliyet', title: 'Maliyet ve Faturalama', cols: [
      { k: 'invQty', t: 'Fatura Edilen Miktar', kind: 'calc', w: 150 },
      { k: 'cost', t: 'İş Maliyet Tutarı', kind: 'calc', w: 140 },
      { k: 'cost2', t: '2. Para Maliyet Tutarı', kind: 'calc', w: 160 },
      { k: 'costYp', t: 'YPB Maliyet Tutarı', kind: 'calc', w: 150 },
      { k: 'costRank', t: 'Maliyet Sıralaması', kind: 'calc', text: 1, w: 140 }] });
  }

  let nextId = 1;
  // id her zaman en sonda atanır; kopyalanan satır yeni id alır
  const newLine = (over = {}) => ({
    type: 'Stok',
    code: '',
    name: '',
    depot: 'DP001',
    qty: farkMi() ? 0 : 1,
    unit: 'Adet',
    price: 0,
    disc: 0,
    vatMode: 'Hariç',
    vatCode: 'KDV20',
    profitCenter: '',
    priceList: '',
    currency: ($('#paraBirimi') && $('#paraBirimi').value) || 'TRY',
    rateType: ($('#kurTipi') && $('#kurTipi').value) || '',
    // Satır detayı (yan panel)
    discCode: '', tevkifat: '', otv: 0,
    refNo: '', returnDate: '', note1: '', note: '', ozel1: '', ozel2: '',
    manualName: '', serialNo: '', lot: '', pack: '', feat1: '', feat2: '', feat3: '',
    bomAlt: '', bomRev: '', reservation: RESERVATIONS[0],
    // İrsaliye kalem alanları
    custRef: '', sellerCode: '', resRel: '', soNo: '', fason: 'Hayır', moveMode: MOVE_MODES[0], scrap: 0,
    selected: false,
    ...over,
    id: nextId++,
  });

  const state = {
    lines: [], // Yeni fatura: kalem alanı boş başlar
    // Kolon grupları: tabloda yalnızca temel kolonlar; gruplar Kolonlar menüsünden açılır
    cols: Object.fromEntries(COL_GROUPS.map((g) => [g.id, false])),
    colsUser: false, // kullanıcı kolon seçimini kendisi yaptıysa otomatik açma devre dışı
    drawerId: null,
    kdv: 0,
  };
  try {
    const saved = JSON.parse(localStorage.getItem('girus.lineCols') || 'null');
    if (saved) {
      if ('diger' in saved) saved.referans = saved.diger; // eski grup adı
      Object.keys(state.cols).forEach((k) => { if (k in saved) state.cols[k] = !!saved[k]; });
      state.colsUser = true;
    }
  } catch (e) { /* yoksay */ }

  // Satır tutarı KDV hariç tutulur; KDV Durumu "Dahil" ise fiyatın içindeki KDV ayrılır
  const lineVat = (l) => vatRate(l.vatCode);
  // Fiyat, vade ve kur farkında miktar 0 kalır, tutar doğrudan yazılır (l.mal); stok etkilenmez
  const lineNet = (l) => {
    const gross = lineGross(l) * (1 - l.disc / 100);
    return l.vatMode === 'Dahil' ? gross / (1 + lineVat(l) / 100) : gross;
  };
  const lineGross = (l) => (l.qty > 0 ? l.qty * l.price : l.mal || 0);
  const farkMi = (h = ($('#hareketKodu') || {}).value) => !!(window.FATURA && window.FATURA.kod && h && !String(h).startsWith('IRS') && window.FATURA.kod(h).fark);
  const kurFarkMi = () => { const h = $('#hareketKodu').value; return farkMi(h) && window.FATURA.kod(h).ftip === 'Kur Farkı'; };
  const doluMu = (l) => l.code.trim() && (l.qty > 0 || l.mal > 0);
  const lineDiscAmt = (l) => lineGross(l) * l.disc / 100;
  const lineKdvAmt = (l) => lineNet(l) * lineVat(l) / 100;
  const tevkOf = (code) => TEVK_CODES.find((t) => t.code === code) || TEVK_CODES[0];
  const lineTevk = (l) => { const t = tevkOf(l.tevkifat); return lineKdvAmt(l) * t.a / t.b; };
  const isFx = () => $('#paraBirimi').value !== 'TRY';
  const docRate = () => (isFx() ? parseNum($('#kur').value) || 0 : 1);
  const fmt6l = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 6, maximumFractionDigits: 6 });
  const fmt5 = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 5, maximumFractionDigits: 5 });
  const DETAIL_KEYS = ['priceList', 'discCode', 'tevkifat', 'otv', 'refNo', 'returnDate', 'note1', 'note', 'ozel1', 'ozel2',
    'profitCenter', 'manualName', 'serialNo', 'lot', 'pack', 'feat1', 'feat2', 'feat3', 'bomAlt', 'bomRev'];
  const detailCount = (l) => DETAIL_KEYS.filter((k) => !!l[k]).length + (l.reservation !== RESERVATIONS[0] ? 1 : 0);

  // Satırdaki ve paneldeki hesaplanan (salt okunur) değerler
  function lineCalcs(l) {
    const fx = isFx();
    const t = tevkOf(l.tevkifat);
    const discNet = lineGross(l) - lineDiscAmt(l);
    return {
      amount: fmtMoney(lineNet(l)),
      gross: fmtMoney(lineNet(l) + lineKdvAmt(l)),
      vatRate: '%' + lineVat(l),
      kdvAmt: fmtMoney(lineKdvAmt(l)),
      lineTotal: fmtMoney(lineNet(l) + lineKdvAmt(l) + (l.otv || 0)),
      discAmt: fmtMoney(lineDiscAmt(l)),
      discNet: fmtMoney(discNet),
      netPrice: fmtMoney(l.qty ? discNet / l.qty : 0),
      tevkRate: l.tevkifat ? `${t.a}/${t.b}` : '',
      tevkAmt: fmtMoney(lineTevk(l)),
      currency: $('#paraBirimi').value,
      rateType: fx ? ($('#kurTipi').value || 'Manuel') : '—',
      rate: fmt6l.format(docRate()),
      ypPrice: fmtMoney(fx ? l.price : 0),
      ypNet: fmtMoney(fx ? lineNet(l) : 0),
      ypKdv: fmtMoney(fx ? lineKdvAmt(l) : 0),
      ypDisc: fmtMoney(fx ? lineDiscAmt(l) : 0),
      localNet: fmtMoney(lineNet(l) * docRate()),
      stockQty: fmt5.format(l.type === 'Stok' ? l.qty : 0),
      dagitim: fmtMoney(0),
      // Maliyet stok çıkışında hesaplanır; fatura edilen miktar irsaliye faturalanınca dolar
      invQty: fmt5.format($('#faturaDurumu') && $('#faturaDurumu').value === 'Faturalandı' ? l.qty : 0),
      cost: fmtMoney(0), cost2: fmtMoney(0), costYp: fmtMoney(0), costRank: '—',
    };
  }

  /* ---------- Kalem tablosu ---------- */
  const body = $('#linesBody');
  const isNumCol = (col) => col.kind === 'num' || (col.kind === 'calc' && !col.text);
  $('.lines thead th.col-actions').insertAdjacentHTML('beforebegin', COL_GROUPS.map((g) => g.cols.map((col, i) =>
    `<th class="${isNumCol(col) ? 'col-num' : ''}${i === 0 ? ' col-group-start' : ''}" data-col="${g.id}" style="width:${col.w}px;min-width:${col.w}px" title="${g.title}">${col.t}</th>`).join('')).join(''));
  $('#colGroupList').innerHTML = COL_GROUPS.map((g) =>
    `<label><input type="checkbox" data-col-toggle="${g.id}"><span><b>${g.title}</b><small>${g.cols.length} alan · ${g.cols.map((c) => c.t).join(', ')}</small></span></label>`).join('');

  function groupCell(g, col, i, l, c) {
    const attr = `data-col="${g.id}"`;
    const start = i === 0 ? ' col-group-start' : '';
    if (g.stockOnly && l.type !== 'Stok') return `<td ${attr} class="cell-muted cell-passive${start}" title="Yalnızca stok kalemlerinde">–</td>`;
    const al = `aria-label="${col.t}"`;
    if (col.kind === 'calc') return `<td ${attr} class="${col.text ? 'cell-muted' : 'cell-amount'} cell-passive${start}" data-calc="${col.k}">${c[col.k]}</td>`;
    if (col.kind === 'select') return `<td ${attr} class="${start}"><div class="cell-select${col.yellow ? ' cell-select--yellow' : ''}"><select data-f="${col.k}" ${al}>${options(col.list(), l[col.k], col.lab)}</select></div></td>`;
    if (col.kind === 'num') return `<td ${attr} class="${start}"><input class="cell-input num" data-f="${col.k}" data-num value="${fmtMoney(l[col.k] || 0)}" inputmode="decimal" ${al}></td>`;
    if (col.kind === 'date') return `<td ${attr} class="${start}"><input class="cell-input" type="date" data-f="${col.k}" value="${esc(l[col.k])}" ${al}></td>`;
    return `<td ${attr} class="${start}"><input class="cell-input" data-f="${col.k}" value="${esc(l[col.k])}"${col.ph ? ` placeholder="${col.ph}"` : ''}${col.max ? ` maxlength="${col.max}"` : ''} ${al}></td>`;
  }
  function detailBtnHtml(l) {
    const dc = detailCount(l);
    return `<button type="button" class="row-detail-btn${dc ? ' has-detail' : ''}" data-row-action="detail" title="${dc ? `${dc} detay alanı dolu · paneli aç` : 'Kalemin tüm alanlarını yan panelde aç'}">
            <span>Detay</span>${dc ? `<span class="row-detail-btn__count">${dc}</span>` : ''}<svg class="ic ic--xs"><use href="#i-chevron-right"/></svg>
          </button>`;
  }

  const options = (list, current, label = (x) => x) =>
    list.map((v) => `<option value="${v}"${String(v) === String(current) ? ' selected' : ''}>${label(v)}</option>`).join('');

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function rowHtml(l, index) {
    const c = lineCalcs(l);
    const noDepot = l.type !== 'Stok'; // H ve M'de depo pasif
    const codeHint = { Stok: 'Stok kodu', Hizmet: 'Hizmet kodu', Muhasebe: 'Hesap kodu' }[l.type];
    return `
      <tr data-id="${l.id}" class="${l.selected ? 'is-selected' : ''}${state.drawerId === l.id ? ' is-active' : ''}">
        <td class="col-check"><input type="checkbox" data-f="selected" ${l.selected ? 'checked' : ''} aria-label="Satır ${index + 1} seç"></td>
        <td class="cell-muted">${(index + 1) * 10}</td>
        <td>
          <div class="cell-type">
            <svg class="ic ic--sm"><use href="#${TYPE_ICONS[l.type]}"/></svg>
            <div class="cell-select"><select data-f="type" aria-label="Tip">${options(TYPES, l.type)}</select></div>
          </div>
        </td>
        <td><input class="cell-input" data-f="code" value="${esc(l.code)}" placeholder="${codeHint}" list="${l.type === 'Stok' ? 'urunStok' : l.type === 'Hizmet' ? 'urunHizmet' : ''}" autocomplete="off" aria-label="Stok/Muhasebe Kodu"></td>
        <td><input class="cell-input" data-f="name" value="${esc(l.name)}" placeholder="Ad" aria-label="Stok/Hizmet Adı"></td>
        <td>${noDepot
          ? '<span class="cell-muted" title="Hizmet ve Muhasebe satırlarında depo seçilmez">–</span>'
          : `<div class="cell-select"><select data-f="depot" aria-label="Depo Kodu">${options(DEPOTS, l.depot)}</select></div>`}
        </td>
        <td><input class="cell-input num" data-f="qty" data-num value="${fmtMoney(l.qty)}" inputmode="decimal" aria-label="Miktar"></td>
        <td><div class="cell-select"><select data-f="unit" aria-label="Birim">${options(birimOps(l), l.unit)}</select></div></td>
        <td><input class="cell-input num" data-f="price" data-num value="${fmtPrice(l.price)}" inputmode="decimal" aria-label="Birim Fiyat"></td>
        <td><input class="cell-input num" data-f="disc" data-num value="${fmtMoney(l.disc)}" inputmode="decimal" aria-label="İskonto yüzdesi"></td>
        <td><div class="cell-select"><select data-f="vatCode" aria-label="KDV Kodu">${options(VAT_CODES.map((v) => v.code), l.vatCode)}</select></div></td>
        <td><input class="cell-input num cell-input--amount" data-f="amount" data-num data-calc="amount" value="${c.amount}" inputmode="decimal" aria-label="Tutar" title="KDV hariç tutar · girilirse birim fiyat hesaplanır"></td>
        <td><input class="cell-input num cell-input--amount" data-f="gross" data-num data-calc="gross" value="${c.gross}" inputmode="decimal" aria-label="KDV Dahil Tutar" title="KDV dahil tutar · girilirse KDV ayrılıp birim fiyat hesaplanır"></td>
        ${COL_GROUPS.map((g) => g.cols.map((col, i) => groupCell(g, col, i, l, c)).join('')).join('')}
        <td class="col-menu">
          <div class="row-actions">
          ${detailBtnHtml(l)}
          </div>
        </td>
      </tr>`;
  }

  function renderLines() {
    body.innerHTML = state.lines.length
      ? state.lines.map(rowHtml).join('')
      : `<tr class="empty"><td colspan="999">
          <div class="empty-state">
            <span class="empty-state__icon"><svg class="ic"><use href="#i-receipt"/></svg></span>
            <strong>Henüz kalem eklenmedi</strong>
          </div>
        </td></tr>`;
    const isEmpty = !state.lines.length;
    $('#linesCard').classList.toggle('is-empty', isEmpty);
    applySearch();
    applyCols();
    syncCheckAll();
    recalc();
    if (state.drawerId) buildDrawer();
  }

  // Tek satırı yeniden çiz (panelden yapılan değişikliklerde odak panelde kalır)
  function updateRow(line) {
    const tr = body.querySelector(`tr[data-id="${line.id}"]`);
    if (!tr) return;
    const tmp = document.createElement('tbody');
    tmp.innerHTML = rowHtml(line, state.lines.indexOf(line));
    tr.replaceWith(tmp.firstElementChild);
    applySearch();
    applyCols();
  }
  function updateRowCalc(tr, line) {
    const c = lineCalcs(line);
    $$('[data-calc]', tr).forEach((el) => {
      if (el.tagName === 'INPUT') { if (el !== document.activeElement) el.value = c[el.dataset.calc]; }
      else el.textContent = c[el.dataset.calc];
    });
    const price = tr.querySelector('[data-f="price"]');
    if (price && price !== document.activeElement) price.value = fmtPrice(line.price);
  }

  // Kolon grupları: göster/gizle, kullanıcı seçimini hatırla
  const COL_WIDTHS = Object.fromEntries(COL_GROUPS.map((g) => [g.id, g.cols.reduce((w, c) => w + c.w, 0)]));
  function applyCols() {
    $$('#linesCard [data-col]').forEach((el) => el.classList.toggle('col-off', !state.cols[el.dataset.col]));
    const extra = Object.keys(COL_WIDTHS).reduce((w, k) => w + (state.cols[k] ? COL_WIDTHS[k] : 0), 0);
    $('.lines').style.minWidth = 1360 + extra + 'px';
    $$('[data-col-toggle]').forEach((cb) => (cb.checked = !!state.cols[cb.dataset.colToggle]));
  }
  $$('[data-col-toggle]').forEach((cb) =>
    cb.addEventListener('change', () => {
      state.cols[cb.dataset.colToggle] = cb.checked;
      state.colsUser = true;
      try { localStorage.setItem('girus.lineCols', JSON.stringify(state.cols)); } catch (e) { /* yoksay */ }
      applyCols();
    })
  );
  // Akıllı gösterim: döviz seçilince döviz kolonları, tevkifat girilince vergi kolonları açılır
  function autoCols() {
    if (state.colsUser) return;
    state.cols.doviz = isFx();
    if (state.lines.some((l) => l.tevkifat)) state.cols.vergi = true;
    applyCols();
  }
  $('#colsReset').addEventListener('click', () => {
    try { localStorage.removeItem('girus.lineCols'); } catch (e) { /* yoksay */ }
    state.colsUser = false;
    Object.keys(state.cols).forEach((k) => (state.cols[k] = false));
    autoCols();
    closeMenus();
    toast('Kolonlar varsayılana döndü');
  });

  const findLine = (el) => {
    const tr = el.closest('tr[data-id]');
    return tr ? state.lines.find((l) => l.id === Number(tr.dataset.id)) : null;
  };

  // Ürün kartları: kod seçilince ad, birim, depo ve fiyat dolar
  const alisMi = () => /^(FTA|IRS-2)/.test($('#hareketKodu') ? $('#hareketKodu').value : ''), tarihOf = () => ($('#belgeTarihi') && $('#belgeTarihi').value) || new Date().toISOString().slice(0, 10);
  const listeFiyati = (l) => (window.SIPARIS && window.SIPARIS.fiyat && l.code && (alisMi() || !window.TANIM.param || window.TANIM.param('fiyat.oto') !== false) ? window.SIPARIS.fiyat({ code: l.code, cari: ($('#hesapKodu') || {}).value || '', para: ($('#paraBirimi') || {}).value || 'TRY', tarih: tarihOf(), yon: alisMi() ? 'Alış' : 'Satış', odeme: ($('#odemeSekli') || {}).value || '', teslim: ($('#teslimSekli') || {}).value || '', miktar: (l.qty || 1) * (+l.carpan || 1) }) : null), katFiyat = (l) => { const f = listeFiyati(l); return f && { ...f, fiyat: Math.round(f.fiyat * (+l.carpan || 1) * 1e6) / 1e6, isk: l.iskYok ? 0 : f.isk }; };
  // Birim değişince miktar aynı kalır, fiyat yeni birime göre çevrilir
  function birimDegis(l, v) {
    const S1 = window.STOK, e = +l.carpan || 1, y = l.type === 'Stok' && S1 && S1.kart(l.code) ? S1.birimKat(l.code, v) : 1; l.unit = v; if (!y) return; const oto = l.listeF !== undefined && l.price === l.listeF; if (y === 1) delete l.carpan; else l.carpan = y;
    const f = oto ? katFiyat(l) : null; l.price = f ? f.fiyat : Math.round((l.price / e) * y * 1e6) / 1e6; if (oto) l.listeF = l.price;
  }
  if (window.STOK && window.TANIM) document.body.insertAdjacentHTML('beforeend', `<datalist id="urunStok">${window.STOK.SECIM.map((k) => `<option value="${esc(k.v)}">${esc(k.n)}</option>`).join('')}</datalist><datalist id="urunHizmet">${window.TANIM.load('hizmet').filter((h) => h.aktif !== false).map((h) => `<option value="${esc(h.kod)}">${esc(h.ad)}</option>`).join('')}</datalist>`);
  function urunDoldur(line) {
    if (!window.STOK || line.urun === line.code) return false;
    const k = line.type === 'Stok' ? window.STOK.SECIM.find((x) => x.v === line.code) : line.type === 'Hizmet' ? window.TANIM.load('hizmet').find((h) => h.kod === line.code) : null; if (!k) return false;
    line.urun = line.code; line.name = k.n || k.ad; line.unit = k.unit || k.birim || 'Adet'; line.vatCode = (VAT_CODES.find((v) => String(v.rate) === String((alisMi() && k.kdvAlis) || k.kdv)) || { code: line.vatCode }).code; delete line.carpan; delete line.iskYok;
    if (line.type === 'Stok') { const b = alisMi() ? k.alBirim : k.satBirim, y = b && b !== k.unit && window.STOK.birimKat(line.code, b); if (y) { line.unit = b; line.carpan = y; } if (!alisMi() && k.iskYok) { line.iskYok = true; line.disc = 0; line.discCode = ''; } const h = window.STOK.kural(line.code, alisMi() ? 'Alış' : 'Satış'); if (h) toast(h, 'error'); }
    const f = katFiyat(line); if (f) { line.price = f.fiyat; line.disc = f.isk; line.listeF = f.fiyat; } return true;
  }

  // Hücre düzenleme
  body.addEventListener('input', (e) => {
    const f = e.target.dataset.f;
    const line = findLine(e.target);
    if (!f || !line || f === 'selected') return;
    if (f === 'amount' || f === 'gross') {
      // Tutar (KDV hariç) ya da KDV Dahil Tutar girildi → birim fiyat geri hesaplanır
      //   net   = KDV dahil tutar ÷ (1 + KDV oranı)
      //   fiyat = net ÷ (miktar × (1 − iskonto)); satırın KDV Durumu "Dahil" ise fiyata KDV eklenir
      const base = line.qty * (1 - line.disc / 100);
      const k = 1 + lineVat(line) / 100;
      if (base > 0) {
        const net = f === 'gross' ? parseNum(e.target.value) / k : parseNum(e.target.value);
        let p = net / base;
        if (line.vatMode === 'Dahil') p *= k;
        line.price = p;
      } else {
        const net = (f === 'gross' ? parseNum(e.target.value) / k : parseNum(e.target.value)) / (1 - line.disc / 100 || 1);
        line.mal = krs(line.vatMode === 'Dahil' ? net * k : net); line.price = 0;
      }
      updateRowCalc(e.target.closest('tr'), line);
      recalc();
    } else if (e.target.hasAttribute('data-num')) {
      line[f] = parseNum(e.target.value);
      if (f === 'qty' && line.qty > 0 && line.mal) { line.price = line.price || line.mal / line.qty; delete line.mal; const pi = e.target.closest('tr').querySelector('[data-f="price"]'); if (pi) pi.value = fmtPrice(line.price); }
      if (f === 'disc') { line.disc = line.iskYok ? 0 : Math.min(100, Math.max(0, line.disc)); line.discCode = ''; if (line.iskYok) { e.target.value = ''; toast('Bu ürünün stok kartında iskonto kapalı', 'error'); } }
      updateRowCalc(e.target.closest('tr'), line);
      recalc();
    } else if (e.target.tagName === 'INPUT') {
      line[f] = e.target.value;
      if (f === 'code' && urunDoldur(line)) { const id = line.id; renderLines(); recalc(); if (state.drawerId === id) syncDrawer(); const q = body.querySelector(`tr[data-id="${id}"] [data-f="qty"]`); if (q) q.focus(); return; }
      const btn = e.target.closest('tr').querySelector('.row-detail-btn');
      if (btn) btn.outerHTML = detailBtnHtml(line);
      if (state.drawerId === line.id) syncDrawer();
    }
  });

  body.addEventListener('change', (e) => {
    const f = e.target.dataset.f;
    const line = findLine(e.target);
    if (!f || !line) return;
    // Miktara bağlı liste fiyatı: elle değiştirilmemişse yenilenir
    if (f === 'qty' && line.listeF !== undefined && line.price === line.listeF) { const y = katFiyat(line); if (y && y.fiyat !== line.price) { line.price = y.fiyat; line.disc = y.isk; line.listeF = y.fiyat; const tr = e.target.closest('tr'); tr.querySelector('[data-f="price"]').value = fmtPrice(line.price); tr.querySelector('[data-f="disc"]').value = fmtMoney(line.disc); updateRowCalc(tr, line); recalc(); } }
    if (f === 'selected') {
      line.selected = e.target.checked;
      e.target.closest('tr').classList.toggle('is-selected', line.selected);
      syncCheckAll();
    } else if (f === 'type') {
      line.type = e.target.value;
      line.depot = line.type === 'Stok' ? (line.depot || 'DP001') : '';
      renderLines();
    } else if (f === 'unit') { birimDegis(line, e.target.value); renderLines(); recalc();
    } else if (e.target.tagName === 'SELECT') {
      line[f] = e.target.value; if (f === 'discCode' && line.iskYok && line.discCode) { line.discCode = ''; e.target.value = ''; toast('Bu ürünün stok kartında iskonto kapalı', 'error'); }
      if (f === 'discCode') {
        line.disc = (LINE_DISC.find((d) => d.code === line.discCode) || LINE_DISC[0]).rate;
        e.target.closest('tr').querySelector('[data-f="disc"]').value = fmtMoney(line.disc);
      }
      if (f === 'tevkifat') autoCols();
      updateRowCalc(e.target.closest('tr'), line);
      updateRow(line); // detay noktası güncellensin
      recalc();
    }
  });

  // Sayı alanını odaktan çıkınca biçimlendir
  body.addEventListener('focusout', (e) => {
    if (!e.target.hasAttribute('data-num')) return;
    const line = findLine(e.target);
    if (!line) return;
    const f = e.target.dataset.f;
    e.target.value = f === 'amount' ? fmtMoney(lineNet(line)) : f === 'gross' ? fmtMoney(lineNet(line) + lineKdvAmt(line)) : f === 'price' ? fmtPrice(line.price) : fmtMoney(line[f]);
  });
  body.addEventListener('focusin', (e) => {
    if (e.target.hasAttribute('data-num')) e.target.select();
  });

  // Satır menüsü
  body.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-row-action]');
    if (!btn) return;
    const line = findLine(btn);
    if (!line) return;
    if (btn.dataset.rowAction === 'detail') return openDrawer(line.id);
    lineAction(line, btn.dataset.rowAction);
  });

  // Satır işlemleri (detay panelinden)
  function lineAction(line, act) {
    if (act === 'price') { const f = listeFiyati(line); if (!f) return toast(line.code ? `${line.code} için geçerli fiyat listesi yok` : 'Önce stok kodunu seçin', 'error'); line.price = f.fiyat; line.disc = f.isk; renderLines(); recalc(); if (state.drawerId) syncDrawer(); return toast(`${f.liste} fiyatı uygulandı`, 'success'); }
    if (act === 'delete') {
      state.lines = state.lines.filter((l) => l !== line);
      toast('Kalem silindi');
    } else if (act === 'copy') {
      const idx = state.lines.indexOf(line);
      const copy = newLine({ ...line, selected: false });
      state.lines.splice(idx + 1, 0, copy);
      if (state.drawerId) state.drawerId = copy.id;
      toast('Kalem kopyalandı');
    }
    renderLines();
    if (state.drawerId) markActive();
  }

  // Tümünü seç
  const checkAll = $('#checkAll');
  function syncCheckAll() {
    const total = state.lines.length;
    const sel = state.lines.filter((l) => l.selected).length;
    checkAll.checked = total > 0 && sel === total;
    checkAll.indeterminate = sel > 0 && sel < total;
  }
  checkAll.addEventListener('change', () => {
    state.lines.forEach((l) => (l.selected = checkAll.checked));
    renderLines();
  });

  // Satır ekleme
  function addLine(over) {
    state.lines.push(newLine(over));
    renderLines();
    const last = body.querySelector('tr[data-id]:last-child [data-f="code"]');
    if (last) last.focus();
  }
  $('#btnAddRow').addEventListener('click', () => addLine());
  $('#btnAddStock').addEventListener('click', () => addLine({ type: 'Stok' }));
  $('#btnAddService').addEventListener('click', () => addLine({ type: 'Hizmet', depot: '', unit: 'Saat' }));

  // Toplu işlemler
  $$('[data-bulk]').forEach((btn) =>
    btn.addEventListener('click', () => {
      const selected = state.lines.filter((l) => l.selected);
      closeMenus();
      if (!selected.length) return toast('Önce satır seçin', 'error');
      if (btn.dataset.bulk === 'delete') {
        state.lines = state.lines.filter((l) => !l.selected);
        toast(`${selected.length} satır silindi`);
      } else {
        selected.forEach((l) => state.lines.push(newLine({ ...l, selected: false })));
        toast(`${selected.length} satır kopyalandı`);
      }
      renderLines();
    })
  );

  // Arama
  const search = $('#lineSearch');
  function applySearch() {
    const q = search.value.trim().toLocaleLowerCase('tr-TR');
    $$('tr[data-id]', body).forEach((tr) => {
      const l = state.lines.find((x) => x.id === Number(tr.dataset.id));
      const hay = `${l.code} ${l.name}`.toLocaleLowerCase('tr-TR');
      tr.classList.toggle('is-hidden', !!q && !hay.includes(q));
    });
  }
  search.addEventListener('input', applySearch);

  // Tam ekran
  $('#btnExpand').addEventListener('click', () => $('#linesCard').classList.toggle('is-fullscreen'));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!$('#lookup').hidden) { closeLookup(true); return; }
      if (rp.steps.length) { rpBack(); return; }
      if (state.drawerId) closeDrawer();
      $('#linesCard').classList.remove('is-fullscreen');
      closeMenus();
    }
  });

  $$('[data-soon]').forEach((b) =>
    b.addEventListener('click', () => {
      closeMenus();
      toast('Bu özellik yakında');
    })
  );

  /* ---------- Satır detay paneli ----------
     Tabloda yalnızca temel kolonlar durur; kalemin tüm alanları burada gruplar halinde düzenlenir. */
  const drawer = $('#lineDrawer');
  const drawerBody = $('#drawerBody');
  const drawerLine = () => state.lines.find((l) => l.id === state.drawerId);

  const dRow = (label, ctrl, id) => `<label class="form__label" for="${id || ''}">${label}</label><div class="form__fields form__fields--1">${ctrl}</div>`;
  const dText = (k, label, attrs = '') => dRow(label, `<input class="input" id="d-${k}" data-df="${k}" ${attrs}>`, 'd-' + k);
  const dNum = (k, label) => dRow(label, `<input class="input num" id="d-${k}" data-df="${k}" data-dnum inputmode="decimal">`, 'd-' + k);
  const dSel = (k, label, list, lab, yellow) => dRow(label,
    `<div class="select${yellow ? ' select--yellow' : ''}"><select id="d-${k}" data-df="${k}">${options(list, '', lab)}</select></div>`, 'd-' + k);
  const dCalc = (k, label, title) => dRow(label, `<input class="input num" id="dc-${k}" data-dc="${k}" readonly tabindex="-1" title="${title || 'Hesaplanan alan'}">`, 'dc-' + k);
  const dash = (v) => v || '—';

  const SECTIONS = [
    { id: 'fiyat', title: 'Fiyat ve Döviz', html: () =>
      dText('priceList', 'Fiyat Liste Kodu', 'placeholder="Liste kodu"') +
      dCalc('currency', 'Para Birimi', 'Belge para biriminden gelir') +
      dCalc('rateType', 'Kur Tipi', 'Belge kur tipinden gelir') +
      dCalc('rate', 'Kur', 'Belge kurundan gelir') +
      dCalc('ypPrice', 'YP Birim Fiyat') +
      dCalc('ypNet', 'YP Mal Tutar') +
      dCalc('localNet', 'Yerel Tutar (TRY)') },
    { id: 'iskonto', title: 'İskonto', html: () =>
      dSel('discCode', 'İskonto Kodu', LINE_DISC.map((d) => d.code), (v) => v ? `${v} · %${LINE_DISC.find((d) => d.code === v).rate}` : '—') +
      dNum('disc', 'İskonto Oranı (%)') +
      dCalc('discAmt', 'İskonto Tutarı') +
      dCalc('discNet', 'İskontolu Tutar') +
      dCalc('netPrice', 'Net Birim Fiyat') +
      dCalc('ypDisc', 'YP İskonto Tutarı') },
    { id: 'vergi', title: 'Vergi', html: () =>
      dSel('vatMode', 'KDV Durumu', VAT_MODES) +
      dSel('vatCode', 'KDV Kodu', VAT_CODES.map((v) => v.code), (v) => v) +
      dCalc('vatRate', 'KDV Oranı', 'KDV kodundan gelir') +
      dCalc('kdvAmt', 'KDV Tutarı') +
      dCalc('ypKdv', 'YP KDV Tutarı') +
      dSel('tevkifat', 'Tevkifat Kodu', TEVK_CODES.map((t) => t.code), (v) => tevkOf(v).label) +
      dCalc('tevkRate', 'Tevkifat Oranı', 'Tevkifat kodundan gelir') +
      dCalc('tevkAmt', 'Tevkifat Tutarı') +
      dNum('otv', 'Maktu ÖTV Tutarı') },
    { id: 'referans', title: 'Referans ve Açıklama', html: () =>
      dText('refNo', 'Referans Belge No') +
      dText('returnDate', 'İade Tarihi', 'type="date"') +
      dText('note1', 'Açıklama', 'maxlength="100"') +
      dText('note', 'Not') +
      dSel('ozel1', 'Özel Kod 1', OZEL_CODES, dash) +
      dSel('ozel2', 'Özel Kod 2', OZEL_CODES, dash) +
      dSel('profitCenter', 'Kar Merkezi', PROFIT_CENTERS, dash) +
      dCalc('dagitim', 'Belge Dağıtım Tutarı', 'Dağıtım şablonundan gelir') },
    { id: 'stok', title: 'Stok Detayı', stockOnly: true, html: () =>
      dText('manualName', 'Manuel Stok Adı', 'placeholder="Stok adından farklıysa"') +
      dText('serialNo', 'Kimlik Seri No') +
      dSel('lot', 'Parti Kodu', LOTS, dash) +
      dSel('pack', 'Ambalaj Tip Kodu', PACKS, dash) +
      dSel('feat1', 'Özellik 1', FEATURES[0], dash) +
      dSel('feat2', 'Özellik 2', FEATURES[1], dash) +
      dSel('feat3', 'Özellik 3', FEATURES[2], dash) +
      dText('bomAlt', 'Ürün Ağacı Alternatif No') +
      dText('bomRev', 'Ürün Ağacı Rev. No') +
      dCalc('stockQty', 'Stok Takip Br. Çevrim Miktarı') +
      dSel('reservation', 'Rezervasyon Tipi', RESERVATIONS) },
  ];
  if (IRS) {
    const ref = SECTIONS.find((x) => x.id === 'referans'), r0 = ref.html;
    ref.html = () => r0() + dText('custRef', 'Müşteri Referans Kod') + dText('sellerCode', 'Satıcı Kodu');
    const st = SECTIONS.find((x) => x.id === 'stok'), s0 = st.html;
    st.html = () => s0() + dText('resRel', 'Rezervasyon İlişki No') + dText('soNo', 'Stş. Spr. No') +
      dSel('fason', 'Fason?', ['Hayır', 'Evet']) + dSel('moveMode', 'Hareket Şekli', MOVE_MODES) + dNum('scrap', 'Hurda Miktarı');
    SECTIONS.push({ id: 'maliyet', title: 'Maliyet ve Faturalama', html: () =>
      dCalc('invQty', 'Fatura Edilen Miktar', 'İrsaliye faturalanınca dolar') + dCalc('cost', 'İş Maliyet Tutarı', 'Stok çıkışında hesaplanır') +
      dCalc('cost2', '2. Para Maliyet Tutarı', 'Stok çıkışında hesaplanır') + dCalc('costYp', 'YPB Maliyet Tutarı', 'Stok çıkışında hesaplanır') +
      dCalc('costRank', 'Maliyet Sıralaması', 'Maliyet çalıştırılınca dolar') });
  }

  function buildDrawer() {
    const l = drawerLine();
    if (!l) return closeDrawer();
    const idx = state.lines.indexOf(l);
    $('#drawerSub').textContent = `Sıra ${(idx + 1) * 10} · ${l.type} · ${l.code || 'Kod girilmedi'}${l.name ? ' · ' + l.name : ''}`;
    $('#drawerPrev').disabled = idx === 0;
    $('#drawerNext').disabled = idx === state.lines.length - 1;
    const scroll = drawerBody.scrollTop;
    drawerBody.innerHTML = `
      <div class="drawer__summary">
        <div><span>Tutar</span><b data-dc="amount"></b></div>
        <div><span>KDV</span><b data-dc="kdvAmt"></b></div>
        <div><span>Satır Toplamı</span><b data-dc="lineTotal"></b></div>
      </div>` + SECTIONS.map((sec) => `
      <section class="drawer__sec" id="ds-${sec.id}">
        <h3 class="drawer__title">${sec.title}</h3>
        ${sec.stockOnly && l.type !== 'Stok'
          ? '<p class="drawer__note">Bu alanlar yalnızca stok kalemlerinde kullanılır.</p>'
          : `<div class="form form--drawer">${sec.html()}</div>`}
      </section>`).join('');
    drawerBody.scrollTop = scroll;
    syncDrawer(true);
  }

  // Panel alanlarını satır verisinden doldur (odaktaki alana dokunma)
  function syncDrawer(all) {
    const l = drawerLine();
    if (!l || drawer.hidden) return;
    $$('[data-df]', drawerBody).forEach((el) => {
      if (!all && el === document.activeElement) return;
      const v = l[el.dataset.df];
      el.value = el.hasAttribute('data-dnum') ? fmtMoney(v || 0) : (v ?? '');
    });
    const c = lineCalcs(l);
    $$('[data-dc]', drawerBody).forEach((el) => {
      const v = c[el.dataset.dc];
      if (el.tagName === 'INPUT') el.value = v; else el.textContent = v;
    });
    const sub = state.lines.indexOf(l);
    $('#drawerSub').textContent = `Sıra ${(sub + 1) * 10} · ${l.type} · ${l.code || 'Kod girilmedi'}${l.name ? ' · ' + l.name : ''}`;
  }

  function markActive() {
    $$('tr[data-id]', body).forEach((tr) => tr.classList.toggle('is-active', Number(tr.dataset.id) === state.drawerId));
  }
  function openDrawer(id) {
    state.drawerId = id;
    drawer.hidden = false;
    buildDrawer();
    requestAnimationFrame(() => drawer.classList.add('is-open'));
    markActive();
    const tr = body.querySelector(`tr[data-id="${id}"]`);
    if (tr) tr.scrollIntoView({ block: 'nearest' });
  }
  function closeDrawer() {
    state.drawerId = null;
    drawer.classList.remove('is-open');
    markActive();
    setTimeout(() => { if (!state.drawerId) drawer.hidden = true; }, 200);
  }

  drawer.addEventListener('input', (e) => {
    const el = e.target;
    const k = el.dataset.df;
    const l = drawerLine();
    if (!k || !l) return;
    if (el.hasAttribute('data-dnum')) {
      l[k] = Math.max(0, parseNum(el.value));
      if (k === 'disc') { l.disc = l.iskYok ? 0 : Math.min(100, l.disc); l.discCode = ''; }
    } else if (k === 'unit') birimDegis(l, el.value);
    else {
      l[k] = el.value; if (k === 'discCode' && l.iskYok) l.discCode = '';
      if (k === 'discCode') l.disc = (LINE_DISC.find((d) => d.code === l.discCode) || LINE_DISC[0]).rate;
      if (k === 'tevkifat') autoCols();
    }
    updateRow(l);
    recalc();
  });
  drawer.addEventListener('focusout', (e) => {
    if (e.target.hasAttribute('data-dnum')) syncDrawer(true);
  });
  drawer.addEventListener('focusin', (e) => {
    if (e.target.hasAttribute('data-dnum')) e.target.select();
  });
  drawer.addEventListener('click', (e) => {
    if (e.target.closest('[data-drawer-close]')) return closeDrawer();
    const act = e.target.closest('[data-drawer-act]');
    if (act) { const l = drawerLine(); if (l) lineAction(l, act.dataset.drawerAct); return; }
    const nav = e.target.closest('[data-drawer-nav]');
    if (nav) {
      const idx = state.lines.indexOf(drawerLine()) + Number(nav.dataset.drawerNav);
      if (state.lines[idx]) openDrawer(state.lines[idx].id);
      return;
    }
    const jump = e.target.closest('[data-jump]');
    if (jump) {
      const sec = $('#ds-' + jump.dataset.jump);
      if (sec) drawerBody.scrollTo({ top: sec.offsetTop - drawerBody.offsetTop - 8, behavior: 'smooth' });
    }
  });

  /* ---------- Belge iskontoları ---------- */
  const discRates = ['#iskRate1', '#iskRate2', '#iskRate3', '#iskRateAlt'].map((s) => $(s));

  $$('[data-disc-code]').forEach((sel) => {
    sel.innerHTML = '<option value="" data-rate="0"></option>' + ISK_TAN.map((x) => `<option value="${esc(x.code)}" data-rate="${x.rate}">${esc(x.ad === 'Eski kayıt' ? x.code : x.ad)}</option>`).join('');
    $('#iskRate' + sel.dataset.discCode).value = fmtPct(0);
  });
  $$('[data-disc-code]').forEach((sel) =>
    sel.addEventListener('change', () => {
      const rate = Number(sel.selectedOptions[0].dataset.rate || 0);
      $('#iskRate' + sel.dataset.discCode).value = fmtPct(rate);
      recalc();
    })
  );
  discRates.forEach((inp) => {
    inp.addEventListener('input', recalc);
    inp.addEventListener('blur', () => {
      inp.value = fmtPct(Math.min(100, Math.max(0, parseNum(inp.value))));
      recalc();
    });
  });

  /* ---------- Tutar hesabı ----------
     Mal Tutar          = Σ satır tutarı (miktar × fiyat × (1 − satır iskontosu))
     İskonto Tutar      = belge iskontoları Kod1 → Kod2 → Kod3 (kademeli)
     Fat.Altı İsk.      = kalan tutara fatura altı iskonto oranı
     KDV                = her satırın iskontolar sonrası payı × satırın KDV oranı
     ÖTV / ÖİV / Diğer  = kalemlerde bu vergiler tanımlanınca dolacak (şimdilik 0)
     Genel Toplam       = Mal − İskonto − Fat.Altı + ÖTV + ÖİV + KDV + Diğer + Yuvarlatma
     Belge para birimi TRY değilse ikinci sütunda yerel para (TRY) karşılığı gösterilir.
  */
  let odemePlaniReady = false;
  const rateOf = (inp) => Math.min(100, Math.max(0, parseNum(inp.value))) / 100;

  function krs(n) { return Math.round((n + Number.EPSILON) * 100) / 100; }
  // Genel Bilgiler'deki "5/10" yazımı
  function belgeTevkOrani() { const e = $('#tevkifatOrani'), m = e && e.value.trim().match(/^(\d+)\s*\/\s*(\d+)$/); return m && +m[2] ? Math.min(1, m[1] / m[2]) : 0; }

  function recalc() {
    // Satır tutarı belge para biriminde 2 haneye yuvarlanır, toplamlar yuvarlanmış tutarlardan oluşur
    const mal = krs(state.lines.reduce((s, l) => s + krs(lineNet(l)), 0));

    const [r1, r2, r3, rAlt] = discRates.map(rateOf);
    const fCodes = (1 - r1) * (1 - r2) * (1 - r3);
    const sbt = krs(state.lines.reduce((s, l) => s + (l.iskYok ? krs(lineNet(l)) : 0), 0)); // iskonto uygulanmayan ürünler
    const isk = krs((mal - sbt) * (1 - fCodes));
    const fatAlt = krs((mal - sbt - isk) * rAlt);
    const factor = fCodes * (1 - rAlt);

    const satirKdv = (l) => krs(krs(lineNet(l)) * (l.iskYok ? 1 : factor) * (lineVat(l) / 100));
    const kdv = krs(state.lines.reduce((s, l) => s + satirKdv(l), 0));
    // Tevkifat: satırdaki kod; satırlarda yoksa Genel Bilgiler'deki belge oranı. Genel Toplam'dan düşülür
    const satirTevk = krs(state.lines.reduce((s, l) => { const t = tevkOf(l.tevkifat); return s + krs(satirKdv(l) * t.a / t.b); }, 0));
    const tevk = satirTevk || krs(kdv * belgeTevkOrani());
    const otv = state.lines.reduce((s, l) => s + (l.otv || 0), 0), oiv = 0, diger = 0;
    const yuv = parseNum($('#yuvarlatma').value);
    const genel = krs(mal - isk - fatAlt + otv + oiv + kdv - tevk + diger + yuv);

    const rates = [...new Set(state.lines.filter((l) => lineNet(l) > 0).map(lineVat))];
    $('#tKdvLabel').textContent = rates.length === 1 ? `KDV Tutar (%${rates[0]})` : 'KDV Tutar';

    const cur = $('#paraBirimi').value;
    const kur = cur === 'TRY' ? 1 : parseNum($('#kur').value) || 0;
    const neg = (n) => (n ? '-' + fmtMoney(n) : fmtMoney(0));
    const vals = { mal, isk: -isk, fatAlt: -fatAlt, otv, oiv, kdv, tevk: -tevk, diger, yuv };

    Object.entries(vals).forEach(([k, v]) => {
      const main = $(`[data-t="${k}"]`);
      if (main) main.textContent = v < 0 ? neg(-v) : fmtMoney(v || 0);
      const local = $(`[data-tl="${k}"]`);
      if (local) local.textContent = v < 0 ? neg(krs(-v * kur)) : fmtMoney(krs(v * kur) || 0);
    });

    $('#tCurDoc').textContent = cur;
    $('#tGenel').textContent = money(genel, cur);
    // Yerel karşılık, tek tek çevrilip yuvarlanan kalemlerin toplamıdır
    $('#tGenelLocal').textContent = money(krs(Object.values(vals).reduce((s, v) => s + krs(v * kur), 0)));
    $('.totals').classList.toggle('is-fx', cur !== 'TRY');

    // Tablo alt toplamı
    $('#footQty').textContent = fmtMoney(state.lines.reduce((s, l) => s + l.qty, 0));
    $('#footAmount').textContent = fmtMoney(mal);
    // Sağdaki Tutar Bilgileri ile aynı rakamlar: Mal Tutar ve Genel Toplam
    $('#footGross').textContent = money(genel, cur);
    $('#footNote').hidden = !(isk + fatAlt);
    $('#footCount').textContent = `${state.lines.length} kalem`;

    state.kdv = kdv; state.tevk = tevk; state.satirTevk = satirTevk;
    state.matrah = krs(mal - isk - fatAlt);
    state.genel = genel;
    state.cur = cur;
    updateTevkifat();
    if (typeof renderPlan === 'function' && odemePlaniReady) renderPlan();
    if (state.drawerId) syncDrawer();
    if (window.__draftSave) window.__draftSave();
  }

  $('#yuvarlatma').addEventListener('input', recalc);
  $('#yuvarlatma').addEventListener('blur', (e) => {
    e.target.value = fmtMoney(parseNum(e.target.value));
    recalc();
  });

  /* ---------- Başlık alanları ---------- */
  // İşyeri adı

  // Vade tarihi ↔ gün
  const belgeTarihi = $('#belgeTarihi');
  const vadeTarihi = $('#vadeTarihi');
  const vadeGun = $('#vadeGun');
  const DAY = 86400000;
  const toDate = (v) => (v ? new Date(v + 'T00:00:00') : null);
  const toIso = (d) => {
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  };
  function syncVadeFromGun() {
    if ($('#odemePlani').value) return; // ödeme planı seçiliyken vade plandan gelir
    const b = toDate(belgeTarihi.value);
    if (!b) return;
    vadeTarihi.value = toIso(new Date(b.getTime() + parseNum(vadeGun.value) * DAY));
  }
  vadeGun.addEventListener('input', syncVadeFromGun);
  belgeTarihi.addEventListener('change', syncVadeFromGun);
  vadeTarihi.addEventListener('change', () => {
    const b = toDate(belgeTarihi.value);
    const v = toDate(vadeTarihi.value);
    if (b && v) vadeGun.value = Math.round((v - b) / DAY);
  });
  syncVadeFromGun();

  // Para birimi → kur
  /* ---------- Kur kuralları (PDF) ----------
     TRY seçiliyse kur 1 ve pasif, Kur Tipi kapalı.
     Kur Tipi seçiliyse kur otomatik gelir ve pasif; elle girmek için Kur Tipi "Manuel" seçilir.
     Kur değerleri örnek; gerçekte TCMB Kur Aktarımı / Günlük Kur Girişi ekranından gelir. */
  const RATES = {
    USD: { 'Döviz Satış': 34.85, 'Döviz Alış': 34.71, 'Efektif Satış': 34.92, 'Efektif Alış': 34.64 },
    EUR: { 'Döviz Satış': 36.42, 'Döviz Alış': 36.27, 'Efektif Satış': 36.5, 'Efektif Alış': 36.2 },
  };
  // Günlük Kur ekranındaki son değerler varsa onlar kullanılır
  if (window.TANIM) try { window.TANIM.load('kur').slice().sort((a, b) => a.tarih.localeCompare(b.tarih)).forEach((r) => { if (RATES[r.doviz] && r.kur) RATES[r.doviz][r.tip] = +r.kur; }); } catch (e) { /* tanım yoksa örnek kurlar kalır */ }
  const fmt6 = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 6, maximumFractionDigits: 6 });
  const paraBirimi = $('#paraBirimi');
  const kurTipi = $('#kurTipi');
  const kur = $('#kur');
  function applyCurrency() {
    const cur = paraBirimi.value;
    const isLocal = cur === 'TRY';
    kurTipi.disabled = isLocal;
    if (isLocal) kur.value = fmt6.format(1);
    else if (kurTipi.value) kur.value = fmt6.format(RATES[cur][kurTipi.value]);
    kur.readOnly = isLocal || !!kurTipi.value;
    kur.title = isLocal ? 'Yerel para biriminde kur 1’dir' : kurTipi.value ? 'Kur Tipinden otomatik gelir' : 'Manuel kur girişi';
  }
  paraBirimi.addEventListener('change', () => {
    const fk = window.TANIM && window.TANIM.firma && window.TANIM.firma().kurTip; if (fk && paraBirimi.value !== 'TRY' && !kurTipi.value && [...kurTipi.options].some((o) => o.value === fk)) kurTipi.value = fk; // firma tanımındaki kur tipi
    applyCurrency();
    state.lines.forEach((l) => (l.currency = paraBirimi.value));
    autoCols();
    renderLines();
  });
  kurTipi.addEventListener('change', () => {
    applyCurrency();
    state.lines.forEach((l) => (l.rateType = kurTipi.value));
    renderLines();
  });
  kur.addEventListener('input', recalc);
  kur.addEventListener('blur', () => { if (!kur.readOnly) { kur.value = fmt6.format(parseNum(kur.value)); recalc(); } });
  applyCurrency();

  /* ---------- Ödeme Planı ↔ Vade Tarihi ----------
     İkisi aynı anda seçilemez. Plan seçilince vade plandan hesaplanır (son taksit) ve kilitlenir,
     ekranın altında tutar vadelere ve oranlara göre bölünmüş plan görünür. */
  // Ödeme Planı Tanım kayıtları (sağ panelden yenisi eklenebilir)
  // Taksit satırı: { sira, oran }. Oranlar fatura toplamı üzerindendir: Peşinat + taksit oranları = %100.
  // Taksitin vadesi = Vade Günü + (sıra − 1) × 30 gün. İzleyen Ay / Gün yalnız Tek Ödeme'de: ödeme o ayın o gününde yapılır.
  function genTaksit(n, pesinat = 0) {
    const rows = [];
    const total = krs(100 - (Number(pesinat) || 0));
    let left = total;
    for (let i = 1; i <= n; i++) {
      const oran = i === n ? krs(left) : krs(total / n);
      left = krs(left - oran);
      rows.push({ sira: i, oran });
    }
    return rows;
  }
  const dueDay = (rec, sira) => parseNum(rec.vadeGun) + (Math.max(1, parseNum(sira)) - 1) * 30;
  const normTaksit = (rows) => (rows || []).map((t, i) => ({ sira: t.sira ?? i + 1, oran: parseNum(t.oran) }));
  const SEKILLER = ['Peşin', 'Tek Ödeme', 'Taksitli', 'Vadeli'];
  const hasTaksitTable = (sekil) => sekil === 'Taksitli' || sekil === 'Vadeli';
  const PLAN_RECORDS = {
    P30: { kod: 'P30', aciklama: '30 Gün Vadeli', sekil: 'Tek Ödeme', vadeGun: '30', izAy: '0', izGun: '0', pesinat: '0', vergiPesinat: false, pasif: false, taksitler: [] },
    P50: { kod: 'P50', aciklama: '%50 Peşin, %50 30 Gün', sekil: 'Vadeli', vadeGun: '30', izAy: '0', izGun: '0', pesinat: '50', vergiPesinat: false, pasif: false, taksitler: genTaksit(1, 50) },
    T3: { kod: 'T3', aciklama: '3 Taksit (30/60/90)', sekil: 'Taksitli', vadeGun: '30', izAy: '1', izGun: '0', pesinat: '0', vergiPesinat: false, pasif: false, taksitler: genTaksit(3) },
    T6: { kod: 'T6', aciklama: '6 Taksit', sekil: 'Taksitli', vadeGun: '30', izAy: '1', izGun: '0', pesinat: '0', vergiPesinat: false, pasif: false, taksitler: genTaksit(6) },
  };
  // Ödeme Planı Tanım ekranındaki planlar; buradan eklenen plan oraya da yazılır
  const planKaydi = (p) => { const tek = p.tip === 'ay' || p.satir.length === 1, g = tek ? +p.satir[0].gun || 0 : Math.min(...p.satir.map((x) => +x.gun || 0)); return { kod: p.kod, aciklama: p.ad, sekil: tek ? (p.tip !== 'ay' && !g ? 'Peşin' : 'Tek Ödeme') : 'Vadeli', vadeGun: String(g), izAy: String(p.tip === 'ay' ? p.izAy : 0), izGun: String(p.tip === 'ay' ? p.izGun : 0), pesinat: '0', vergiPesinat: false, pasif: false, taksitler: tek ? [] : p.satir.map((x, i) => ({ sira: i + 1, oran: x.oran })), plan: p }; };
  if (window.TANIM && window.FINANS) { Object.keys(PLAN_RECORDS).forEach((k) => delete PLAN_RECORDS[k]); window.TANIM.load('odemePlan').filter((p) => p.aktif !== false).forEach((p) => { PLAN_RECORDS[p.kod] = planKaydi(p); }); }
  function kayitPlan(rec) {
    if (rec.plan) return rec.plan;
    const o = { kod: rec.kod, ad: rec.aciklama || rec.kod, tip: '', izAy: '', izGun: '' }, g = parseNum(rec.vadeGun);
    if (rec.sekil === 'Peşin') return { ...o, satir: [{ gun: 0, oran: 100 }] };
    if (rec.sekil === 'Tek Ödeme') return parseNum(rec.izGun) > 0 ? { ...o, tip: 'ay', izAy: parseNum(rec.izAy), izGun: parseNum(rec.izGun), satir: [{ gun: 0, oran: 100 }] } : { ...o, satir: [{ gun: g, oran: 100 }] };
    const p = Math.min(100, parseNum(rec.pesinat)), t = normTaksit(rec.taksitler);
    return { ...o, satir: [...(p > 0 ? [{ gun: 0, oran: p }] : []), ...(t.length ? t.map((x) => ({ gun: dueDay(rec, x.sira), oran: x.oran })) : [{ gun: g, oran: 100 - p }])] };
  }
  const planParts = (rec) => (rec && window.FINANS ? window.FINANS.planVadeler(kayitPlan(rec), belgeTarihi.value || window.ORTAK.today()) : null);
  function FORMS_ODEME(d) { return [d.kod, d.aciklama || '', d.sekil, d.sekil === 'Peşin' ? '0' : parseNum(d.izGun) > 0 && d.sekil === 'Tek Ödeme' ? `Ayın ${parseNum(d.izGun)}. günü` : String(parseNum(d.vadeGun)), `%${fmt2.format(parseNum(d.pesinat)).replace(',00', '')}`]; }
  const planOf = (v) => PLAN_RECORDS[String(v || '').trim().toLocaleUpperCase('tr-TR')];
  const odemePlani = $('#odemePlani');
  const fmtDate = (d) => d.toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  function applyPlan() {
    const rec = planOf(odemePlani.value);
    $('#odemePlaniAdi').value = rec ? rec.aciklama : '';
    const on = !!rec;
    vadeTarihi.readOnly = on;
    vadeGun.readOnly = on;
    if (!on && !vadeGun.value) { vadeGun.value = '30'; syncVadeFromGun(); }
    $('#vadeHint').hidden = !on;
    const pc = planParts(rec); $('#planCard').hidden = !on || !pc || pc.length < 2;
    renderPlan();
  }
  function renderPlan() {
    const rec = planOf(odemePlani.value);
    const parts = planParts(rec);
    if (!parts) return;
    const total = state.genel || 0, son = parts[parts.length - 1];
    vadeTarihi.value = son.tarih; vadeGun.value = son.gun;
    let left = Math.round(total * 100);
    const rows = parts.map(({ gun: days, oran: pct, tarih }, i) => {
      const cents = i === parts.length - 1 ? left : Math.round(total * pct);
      left -= cents;
      const hasP = parts.length > 1 && parts[0].gun === 0;
      return `<tr><td>${hasP && i === 0 ? 'Peşinat' : `${i + (hasP ? 0 : 1)}. taksit`}</td><td>${fmtDate(toDate(tarih))}</td><td>${days}</td><td class="num">%${fmt2.format(pct)}</td><td class="num"><b>${money(cents / 100, state.cur)}</b></td></tr>`;
    });
    $('#planBody').innerHTML = rows.join('');
    $('#planHint').textContent = `${rec.kod} · ${rec.aciklama} · Genel toplam ${money(total, state.cur)}`;
  }
  odemePlani.addEventListener('input', applyPlan);
  belgeTarihi.addEventListener('change', renderPlan);

  /* ---------- Sekmeler ---------- */
  const tabs = $$('.tab');
  tabs.forEach((tab) =>
    tab.addEventListener('click', () => {
      tabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
        $('#' + t.getAttribute('aria-controls')).hidden = !active;
      });
    })
  );

  /* ---------- Daraltılabilir kartlar ---------- */
  $$('[data-collapsible] .card__toggle').forEach((btn) =>
    btn.addEventListener('click', () => {
      const card = btn.closest('.card');
      const collapsed = card.classList.toggle('is-collapsed');
      btn.setAttribute('aria-expanded', String(!collapsed));
      btn.setAttribute('aria-label', collapsed ? 'Bölümü genişlet' : 'Bölümü daralt');
    })
  );

  /* ---------- Açılır menüler ---------- */
  function closeMenus(except) {
    $$('.dropdown.is-open').forEach((d) => {
      if (d === except) return;
      d.classList.remove('is-open');
      const t = d.querySelector('[data-dropdown]');
      if (t) t.setAttribute('aria-expanded', 'false');
    });
  }
  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-dropdown]');
    if (trigger) {
      const dd = trigger.closest('.dropdown');
      closeMenus(dd);
      const open = dd.classList.toggle('is-open');
      trigger.setAttribute('aria-expanded', String(open));
      return;
    }
    if (!e.target.closest('.menu')) closeMenus();
  });

  /* ---------- Karakter sayaçları ---------- */
  $$('textarea[data-counter]').forEach((ta) => {
    const counter = ta.parentElement.querySelector('.textarea__count');
    const update = () => (counter.textContent = `${ta.value.length}/${ta.maxLength}`);
    ta.addEventListener('input', update);
    update();
  });

  /* ---------- Sol menü ---------- */
  $('#sidebarToggle').addEventListener('click', (e) => {
    const open = $('#app').classList.toggle('is-nav-open');
    e.currentTarget.setAttribute('aria-expanded', String(open));
    e.currentTarget.setAttribute('aria-label', open ? 'Menüyü daralt' : 'Menüyü genişlet');
  });

  /* ---------- Bildirim ---------- */
  const toastEl = $('#toast');
  let toastTimer;
  function toast(msg, kind) {
    toastEl.textContent = msg;
    toastEl.className = 'toast is-visible' + (kind ? ' is-' + kind : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), 2600);
  }

  // İade faturasında satırın bağlı olduğu faturadan (Referans Belge No) iade edilebilecek kalan miktar
  function iadeKalan(refNo, code, haricId) {
    const F = window.FATURA, l = F.load(), a = l.find((r) => r.no === refNo && r.durum !== 'İptal'); if (!a || F.iade(a.hareket)) return null; const say = (r, uy) => r.lines.filter((x) => x.code === code && uy(x)).reduce((t, x) => t + x.qty * (+x.carpan || 1), 0);
    return Math.round((say(a, () => true) - l.filter((r) => r.id !== haricId && r.durum !== 'İptal' && F.iade(r.hareket)).reduce((t, r) => t + say(r, (x) => x.refNo === refNo), 0)) * 1e6) / 1e6;
  }
  function iadeFazla() {
    const F = window.FATURA; if (IRS || !F || !F.iade($('#hareketKodu').value.trim())) return ''; const m = new Map(); state.lines.filter((l) => doluMu(l) && l.refNo).forEach((l) => { const k = `${l.refNo}|${l.code}`; m.set(k, [(m.get(k) || [0])[0] + l.qty * (+l.carpan || 1), l]); });
    for (const [t, l] of m.values()) { const k = iadeKalan(l.refNo, l.code, irsRec && irsRec.id); if (k !== null && t > k + 1e-6) return k > 0 ? `${l.name}: ${l.refNo} faturasından en çok ${k} iade edilebilir` : `${l.name}: ${l.refNo} faturasındaki miktarın tamamı iade edilmiş`; } return '';
  }

  /* ---------- Başlık butonları ---------- */
  function validate() {
    const required = ['#isyeriKodu', '#hareketKodu', '#belgeTarihi', '#hesapKodu'].map((s) => $(s));
    let ok = true;
    const yok = ['#hareketKodu', '#hesapKodu', '#isyeriKodu'].map((s) => $(s)).find((el) => el.value.trim() && el.classList.contains('is-invalid'));
    // Alışta belge numarasını satıcı verir
    if (window.EBELGE && window.EBELGE.yon($('#hareketKodu').value) === 'Alış' && $('#hareketKodu').value !== 'FTA-203' && !$('#belgeNo').value.trim()) { $('#belgeNo').classList.add('is-invalid'); return $('#hareketKodu').value === 'FTS-105' ? 'Müşterinin iade faturası numarasını girin' : `Tedarikçinin ${DOC_LBL} numarasını girin`; }
    if (yok) { yok.focus(); return `${yok.value.trim()} listede yok`; }
    required.forEach((el) => {
      const bad = !String(el.value).trim();
      el.classList.toggle('is-invalid', bad);
      if (bad) ok = false;
    });
    if (!ok) return 'Zorunlu alanları doldurun';
    const tk = window.TANIM && window.TANIM.tarihKural && window.TANIM.tarihKural(IRS ? 'İrsaliye' : 'Fatura', $('#belgeTarihi').value, $('#isyeriKodu').value.trim()); if (tk) { $('#belgeTarihi').classList.add('is-invalid'); return tk; }
    const filled = state.lines.filter(doluMu);
    if (!filled.length) return state.lines.some((l) => l.code.trim()) ? 'Kaleme miktar ya da tutar girin' : `En az bir ${DOC_LBL} kalemi ekleyin`;
    if (!IRS && kurFarkMi() && !$('#farkPara').value) { $('#farkPara').classList.add('is-invalid'); return 'Kur farkı para birimini seçin'; }
    // İhracat faturasında irsaliye kuralları (Dış Ticaret parametreleri)
    if (!IRS && window.FATURA && window.FATURA.kod && window.TANIM && window.TANIM.param && window.FATURA.kod($('#hareketKodu').value.trim()).ftip === 'İhracat') {
      const irsN = kaynakIrs ? kaynakIrs.no : irsRec ? irsRec.irs || '' : ''; if (!irsN && !window.TANIM.param('dis.irssiz')) return 'İhracat faturası irsaliyeden oluşturulmalı (modül parametresi)';
      const it = irsN && window.IRSALIYE.load().find((x) => x.no === irsN); if (it && $('#belgeTarihi').value < it.tarih && !window.TANIM.param('dis.once')) { $('#belgeTarihi').classList.add('is-invalid'); return `Fatura tarihi ${window.ORTAK.fmtDate(it.tarih)} tarihli irsaliyeden önce olamaz`; }
    }
    const fz = iadeFazla(); if (fz) return fz;
    const fk = window.TANIM && window.TANIM.formKural && window.TANIM.formKural(IRS ? 'İrsaliye' : 'Fatura'); if (fk) { fk.el.classList.add('is-invalid'); if (fk.el.focus) fk.el.focus(); return fk.m; }
    return null;
  }

  $('#btnPreview').addEventListener('click', () => toast('Önizleme hazırlanıyor…'));
  // Kaydeder; başarılıysa kaydın id'sini döner
  function belgeKaydet() {
    kodKural(); const err = validate();
    if (err) { $('#t-fatura').click(); toast(err, 'error'); return false; }
    return (IRS ? saveIrsaliye() : saveFatura()) || false;
  }
  $('#btnCreate').addEventListener('click', belgeKaydet);


  /* ---------- Otomatik dolan alanlar (PDF: Alan Açıklamaları) ----------
     Cari seçilince: vergi bilgileri, fatura adresi ve satış temsilcisi cari karttan gelir.
     Sevk Cari seçilince: sevk adresi gelir.
     Hareket Kodu seçilince: muhasebe entegrasyon kodu ve kapalı fatura bilgileri gelir.
     Veriler örnek; gerçek sistemde Firma Cari Kart ve Hareket Kodu tanımlarından gelir. */
  const cariBilgi = (kod) => {
    const T = window.TANIM, k = (T && T.load('cari').find((x) => x.kod === kod)) || {}, m = (window.EBELGE && window.EBELGE.CK[kod]) || {};
    if (!k.kod && !m.vkn && !m.tem) return null;
    const il = k.il || (m.il === '-' ? '' : m.il) || '';
    return { vkn: k.vkn || m.vkn || '', vd: k.vd || k.vergiDairesi || '', tms: k.temsilci || m.tem || '', kara: !!k.kara, odeme: k.odeme || '', sevk: k.sevkAdres || [], adr: k.adres || '', ulke: k.ulke || m.ulke || 'Türkiye', il, ilce: k.ilce || '', posta: k.posta || '' };
  };
  const HAREKET_INFO = {
    'FTS-101': { ent: '600' }, 'FTS-103': { ent: '642' }, 'FTS-104': { ent: '646' }, 'FTS-105': { ent: '610' }, 'FTA-204': { ent: '153' }, 'FTS-106': { ent: '600' }, 'FTS-107': { ent: '600' }, 'FTA-201': { ent: '153' }, 'FTA-203': { ent: '770' }, 'FTA-206': { ent: '153' },
    'FTA-202': { ent: '153', closed: 'Banka' }, 'FTS-110': { ent: '600', closed: 'Kasa' },
  };
  const setVal = (sel, v) => { const el = $(sel); if (el) el.value = v; };
  // Cari karttaki vergi, adres ve temsilci bilgileri boş alanlara yazılır
  function cariDoldur(kod) { const c = cariBilgi(kod); if (c) [['#vergiNo', c.vkn], ['#vergiDairesi', c.vd], ['#satisTemsilcisi', c.tms], ['#fAdres1', c.adr], ['#fUlke', c.ulke], ['#fIl', c.il], ['#fIlce', c.ilce], ['#fPosta', c.posta], ['#fVkn', c.vkn], ['#eVergiNo', c.vkn], ['#eVergiDairesi', c.vd]].forEach(([k, v]) => { const e = $(k); if (e && !e.value) e.value = v; }); }
  // Cari karttaki sevk adresleri "Sevk Adres Tipi" listesinde seçilir
  const adresAd = (a) => a.ad || (window.TANIM ? window.TANIM.ad('adresTur', a.tur) : a.tur);
  const sevkCari = () => cariBilgi(($('#sevkCari') && $('#sevkCari').value.trim()) || $('#hesapKodu').value.trim());
  function adresListe() { const c = sevkCari(); if (!c) return; LISTS.adresTipi.cols = ['Adres', 'Açıklama']; LISTS.adresTipi.title = 'Sevk Adresleri'; LISTS.adresTipi.rows = [['MERKEZ', ['Cari karttaki adres', c.il].filter(Boolean).join(' · ')], ...c.sevk.map((a) => [adresAd(a), [a.adres, a.ilce, a.il].filter(Boolean).join(', ')])]; }
  function sevkYaz(a, c) { const x = a || { adres: c.adr, il: c.il, ilce: c.ilce, posta: c.posta }; setVal('#sevkAdresTipi', a ? adresAd(a) : 'MERKEZ'); setVal('#sevkAdres1', x.adres || ''); setVal('#sevkAdres2', ''); setVal('#sevkAdres3', ''); setVal('#sevkUlke', c.ulke); setVal('#sevkIl', x.il || ''); setVal('#sevkIlce', x.ilce || ''); setVal('#sevkPosta', x.posta || ''); }
  // Satış irsaliyesi ve faturasında risk limiti; siparişten ya da irsaliyeden gelen kısım zaten riskin içindedir
  function riskUyar(cari, tl) {
    const N = window.FINANS, h = $('#hareketKodu').value.trim(); if (!N || !N.riskKontrol || !/^(IRS|FTS)-1/.test(h) || /-105(-|$)/.test(h)) return null;
    return N.riskKontrol(cari, tl, h.startsWith('IRS') ? 'irsaliye' : 'fatura');
  }
  // Kendi başına satış yapan belgede stok kartı ve depo kuralları: { hata } kaydı durdurur, { uyari } mesaja eklenir
  function stokUyar() {
    const S1 = window.STOK, h = $('#hareketKodu').value.trim(), sat = /^(IRS|FTS)-1/.test(h) && !/-105(-|$)/.test(h) && !farkMi(h), al = /^(IRS-2|FTA-2)/.test(h) && !/-(105|204|205|206)(-|$)/.test(h); if (!S1 || (!sat && !al)) return {};
    const L = satirAl().filter((l) => S1.kart(l.code)), sip = sipNo(); if (!sip && !kaynakIrs && !irsRec) for (const l of L) { const k = S1.kural(l.code, sat ? 'Satış' : 'Alış'); if (k) return { hata: k }; }
    if (!sat || kaynakIrs || (irsRec && irsRec.irs)) return {}; const eski = irsRec ? irsRec.lines : [], T1 = (x) => x.reduce((m, l) => { const k = `${l.code}|${l.depot || 'DP001'}`; m[k] = (m[k] || 0) + l.qty * (+l.carpan || 1); return m; }, {}), a = T1(L), b = T1(eski), ek = Object.keys(a).filter((k) => { const [c, d] = k.split('|'); return a[k] > S1.mevcut(c, d) + (b[k] || 0) && a[k] > (b[k] || 0); });
    const y = ek.find((k) => S1.negatif(...k.split('|')) === 'Engelle'), u = ek.filter((k) => S1.negatif(...k.split('|')) === 'Uyar').map((k) => S1.kart(k.split('|')[0]).n); return y ? { hata: `${S1.kart(y.split('|')[0]).n}: depoda yeterli stok yok, bu depoda eksiye izin verilmiyor` } : u.length ? { uyari: `Stok eksiye düştü: ${u.join(', ')}` } : {};
  }
  // Satış faturasında vade tatil gününe gelirse haber verir (fat.tatil parametresi)
  const vadeTatil = () => { const T1 = window.TANIM, v = $('#vadeTarihi') && $('#vadeTarihi').value; if (IRS || !v || !T1 || !T1.tatilAdi || !T1.param('fat.tatil') || !/^FTS-1/.test($('#hareketKodu').value)) return ''; const a = T1.tatilAdi(v); return a ? `. Vade ${window.ORTAK.fmtDate(v)} iş günü değil (${a})` : ''; };
  function belgeRisk() {
    const kur = $('#paraBirimi').value === 'TRY' ? 1 : parseNum($('#kur').value) || 1, eski = irsRec && irsRec.cari === $('#hesapKodu').value.trim() ? (irsRec.total || 0) * (irsRec.kur || 1) : 0;
    return riskUyar($('#hesapKodu').value.trim(), kaynakIrs || sipNo() || (irsRec && irsRec.irs) ? 0 : state.genel * kur - eski);
  }
  const AFTER_PICK = {
    sevkAdresTipi(row) { const c = sevkCari(); if (!c) return; sevkYaz(c.sevk.find((a) => adresAd(a) === row[0]), c); if ($('#adresAyni').checked) $('#adresAyni').dispatchEvent(new Event('change')); toast('Sevk adresi değişti'); },
    hesapKodu(row) {
      const c = cariBilgi(row[0]);
      if (!c) return;
      setVal('#vergiNo', c.vkn); setVal('#vergiDairesi', c.vd); setVal('#satisTemsilcisi', c.tms);
      setVal('#fAdres1', c.adr); setVal('#fAdres2', ''); setVal('#fAdres3', '');
      setVal('#fUlke', c.ulke); setVal('#fIl', c.il); setVal('#fIlce', c.ilce); setVal('#fPosta', c.posta); setVal('#fVkn', c.vkn);
      const rk = c.kara ? `${row[1] || 'Cari'} kara listede` : riskUyar(row[0], 0.01); toast(rk ? (rk.mesaj ? rk.mesaj.replace(': bu belgeyle ', ': ') : rk) : 'Vergi bilgileri, fatura adresi ve satış temsilcisi cari karttan getirildi', rk ? 'error' : undefined); adresListe();
      if (c.odeme && planOf(c.odeme) && odemePlani.value !== c.odeme) { odemePlani.value = c.odeme; applyPlan(); }
    },
    sevkCari(row) {
      const c = cariBilgi(row[0]);
      if (!c) return;
      adresListe(); sevkYaz(c.sevk.find((a) => a.vars), c);
      if ($('#adresAyni').checked) $('#adresAyni').dispatchEvent(new Event('change'));
      toast('Sevk adresi cari karttan getirildi');
    },
    hareketKodu(row) {
      const h = HAREKET_INFO[row[0]] || HAREKET_INFO[row[0].slice(0, 7)] || {};
      farkCiz(); kodKural(true);
      setVal('#mEntegrasyon', h.ent || '');
      const closed = !!h.closed;
      setVal('#kapaliTip', closed ? h.closed : '');
      setVal('#kapaliHesTipi', closed ? 'Banka' : 'Cari');
      const kod = $('#kapaliHesKodu');
      $('#belgeNo').placeholder = `Otomatik · ${row[0]} serisi`;
      if (!kod) return;
      $('label[for="kapaliHesTipi"]').classList.toggle('is-required', closed);
      kod.closest('.input-group').querySelector('.input-group__btn').disabled = !closed;
      kod.readOnly = !closed;
      if (!closed) kod.value = '';
      $('#belgeNo').placeholder = `Otomatik · ${row[0]} serisi`;
      if (closed) toast('Kapalı fatura: Genel Bilgiler sekmesinde Kapalı Fat.Hes. Kodu zorunlu');
    },
  };
  // Kur farkında farkın para birimi sorulur; vade ve kur farkında kalemler miktarsız açılır
  // İhracat faturasında KDV yoktur; bedelsiz faturada iskonto %100 olur: stok çıkar, cariye borç yazılmaz
  var kodHazir = false; setTimeout(() => { kodHazir = true; }, 0); // sayfa açılırken çalışmaz
  function kodKural(bildir) {
    if (!kodHazir || IRS || draftLoading || !window.FATURA || !window.FATURA.kod) return; const k = window.FATURA.kod($('#hareketKodu').value.trim()), l = state.lines.filter((x) => x.code.trim()), ih = k.ftip === 'İhracat', kt = window.TANIM && window.TANIM.param && bildir && $('#kurTipi') && (ih ? window.TANIM.param('dis.ihKur') : k.ftip === 'İthalat' ? window.TANIM.param('dis.kur') : ''), y = l.filter((x) => (ih && x.vatCode !== 'KDV00') || (k.bedelsiz && x.disc !== 100)); if (kt && $('#kurTipi').value !== kt) { $('#kurTipi').value = kt; applyCurrency(); } if (!ih && !k.bedelsiz) return;
    y.forEach((x) => { if (ih) x.vatCode = 'KDV00'; if (k.bedelsiz) x.disc = 100; }); if (y.length) renderLines(); if (bildir) toast(ih ? 'İhracat faturası: kalemlerin KDV’si %0 olur' : 'Bedelsiz fatura: kalemlere %100 iskonto uygulanır, cariye borç yazılmaz');
  }
  function farkCiz() {
    const s = $('#farkParaSatir'); if (s) s.hidden = !kurFarkMi();
    if (farkMi() && !draftLoading) { let n = 0; state.lines.forEach((l) => { if (!l.code.trim() && l.qty) { l.qty = 0; n += 1; } }); if (n) renderLines(); }
  }
  // Başlangıçta kapalı fatura hesap kodu pasif
  AFTER_PICK.hareketKodu([$('#hareketKodu').value]);

  // Düzenleme Zamanı bilgisayar saatinden
  (() => {
    const d = new Date();
    if ($('#duzenlemeZamani')) $('#duzenlemeZamani').value = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  })();

  // Açıklama 1-2-3: toplam 150 karakter (PDF)
  const ACIK_MAX = 150;
  const acik = $$('textarea[data-share="aciklama"]');
  function updateAcik() {
    const total = acik.reduce((n, t) => n + t.value.length, 0);
    const left = Math.max(0, ACIK_MAX - total);
    acik.forEach((t) => {
      t.maxLength = t.value.length + left;
      t.parentElement.querySelector('.textarea__count').textContent = `Toplam ${total}/${ACIK_MAX}`;
    });
  }
  acik.forEach((t) => t.addEventListener('input', updateAcik));
  updateAcik();

  /* ---------- Genel Bilgiler sekmesi ---------- */
  // Tevkifat: "5/10" gibi oran → KDV × 5/10
  const tevkifatOrani = $('#tevkifatOrani');
  const tevkifatTutari = $('#tevkifatTutari');
  function updateTevkifat() {
    if (!tevkifatOrani) return;
    const m = tevkifatOrani.value.trim().match(/^(\d+)\s*\/\s*(\d+)$/);
    const tevk = state.tevk || 0;
    tevkifatTutari.value = fmtMoney(tevk);
    tevkifatOrani.classList.toggle('is-invalid', !!tevkifatOrani.value.trim() && !m);
    // Tutar Bilgileri: tevkifat varsa satırı açılır, e-Belge Tipi TEVKİFAT olur
    const sat = $('#tevkRow'); if (sat) sat.hidden = !(tevk > 0);
    if ($('#tTevkLabel')) $('#tTevkLabel').textContent = m && !state.satirTevk ? `KDV Tevkifatı (${m[1]}/${m[2]})` : 'KDV Tevkifatı';
    const bt = $('#belgeTipi'), to = bt && [...bt.options].find((x) => /tevk/i.test(x.text));
    if (to && tevk > 0 && bt.value !== to.value) { bt.dataset.once = bt.value; bt.value = to.value; } else if (to && !(tevk > 0) && bt.value === to.value && bt.dataset.once !== undefined) bt.value = bt.dataset.once;
  }
  tevkifatOrani.addEventListener('input', recalc);

  // Fatura adresi = sevk adresi
  const adresAyni = $('#adresAyni');
  function copyAddress() {
    $$('[data-faddr]').forEach((f) => {
      const src = $(`[data-addr="${f.dataset.faddr}"]`);
      if (adresAyni.checked && src) f.value = src.value;
      f.readOnly = adresAyni.checked;
    });
  }
  adresAyni.addEventListener('change', copyAddress);
  $$('[data-addr]').forEach((f) => f.addEventListener('input', () => adresAyni.checked && copyAddress()));

  /* ---------- Açıklamalar sekmesi (Genel Açıklama 1–10) ---------- */
  const descGrid = $('#descGrid');
  const DESC_MAX = 200;
  descGrid.innerHTML = Array.from({ length: 10 }, (_, i) => `
    <div class="desc-row">
      <span class="desc-row__no" aria-hidden="true">${i + 1}</span>
      <input class="input" type="text" maxlength="${DESC_MAX}" placeholder="Genel Açıklama${i + 1}" aria-label="Genel Açıklama${i + 1}">
      <span class="desc-row__count">0/${DESC_MAX}</span>
    </div>`).join('');
  descGrid.addEventListener('input', (e) => {
    const row = e.target.closest('.desc-row');
    if (!row) return;
    row.querySelector('.desc-row__count').textContent = `${e.target.value.length}/${DESC_MAX}`;
    row.classList.toggle('is-filled', !!e.target.value.trim());
  });

  /* ---------- Araç sekmesi ---------- */
  $$('[data-upper]').forEach((inp) =>
    inp.addEventListener('input', () => {
      const pos = inp.selectionStart;
      inp.value = inp.value.toLocaleUpperCase('tr-TR');
      inp.setSelectionRange(pos, pos);
    })
  );
  $('#soforTckn').addEventListener('input', (e) => (e.target.value = e.target.value.replace(/\D/g, '').slice(0, 11)));

  /* =========================================================
     Listeyi Aç (sarı alanlar)
     ⋯ butonu ya da alan içinde ↓ ile açılır.
     Arama kuralları (Uyumsoft kısayol rehberi):
       "A Fir"   → 1. sütunda ile başlayan
       "* A Fir" → 2. sütunda ile başlayan
       "** A Fir"→ 3. sütunda ile başlayan
       "% Fir"   → 1. sütunda içinde geçen
       "*% Fir"  → 2. sütunda içinde geçen
     Alan içinde SHIFT + (yani "+") yeni kayıt kısayoludur.
     Listeler örnek veridir; gerçek sistemde servisten gelir.
     ========================================================= */
  const LISTS = {
    hareket: { title: 'Hareket Kodları', cols: ['Kod', 'Açıklama', 'Tür'], fill: { 1: '#hareketAdi' }, rows: [
      ['SAT', 'Satış Faturası', 'Satış'], ['SATIADE', 'Satış İade Faturası', 'Satış'], ['FTS-104', 'Satış Kur Farkı', 'Satış'],
      ['ALS', 'Alış Faturası', 'Alış'], ['FTA-202', 'Kapalı Alış (Banka)', 'Alış'], ['GIDPSL', 'Gider Pusulası', 'Alış'],
      ['SMM', 'Serbest Meslek Makbuzu', 'Alış'], ['PRK', 'Perakende Fatura', 'Satış']] },
    cari: { title: 'Cari Hesaplar', cols: ['Kod', 'Ünvan', 'Şehir'], fill: { 1: '#cariAdi' }, rows: [
      ['CR0001', 'ABC Ltd. Şti.', 'İstanbul'], ['CR0002', 'Cebeci Mobilya A.Ş.', 'Ankara'], ['CR0003', 'Akdeniz Yapı Ltd.', 'Antalya'],
      ['CR0004', 'Demir Lojistik A.Ş.', 'İzmir'], ['CR0005', 'A Firması', 'Bursa'], ['CR0006', 'Kaya Mali Müşavirlik', 'İstanbul'],
      ['CR0007', 'Anadolu Gıda San.', 'Konya']] },
    temsilci: { title: 'Satış Temsilcileri', cols: ['Kod', 'Ad Soyad', 'Bölge'], rows: [
      ['TMS01', 'Ahmet Yılmaz', 'Marmara'], ['TMS02', 'Elif Demir', 'İç Anadolu'], ['TMS03', 'Mert Kaya', 'Ege'], ['TMS04', 'Zeynep Arslan', 'Akdeniz']] },
    teslim: { title: 'Teslim Şekilleri', cols: ['Kod', 'Açıklama'], rows: [['EXW', 'Fabrikada Teslim'], ['FOB', 'Gemide Teslim'], ['CIF', 'Masraflar, Sigorta ve Navlun'], ['DAP', 'Belirlenen Yerde Teslim']] },
    odeme: { title: 'Ödeme Şekilleri', cols: ['Kod', 'Açıklama'], rows: [['NKT', 'Nakit'], ['HVL', 'Havale / EFT'], ['KK', 'Kredi Kartı'], ['CEK', 'Çek'], ['SNT', 'Senet']] },
    nakliye: { title: 'Nakliye Şekilleri', cols: ['Kod', 'Açıklama'], rows: [['KRG', 'Kargo'], ['KND', 'Kendi Aracımız'], ['AMB', 'Ambar'], ['DNZ', 'Deniz Yolu']] },
    nakliyeci: { title: 'Nakliyeciler', cols: ['Kod', 'Ünvan', 'Telefon'], rows: [['NK01', 'Hızlı Nakliyat', '0212 000 00 01'], ['NK02', 'Anadolu Lojistik', '0312 000 00 02'], ['NK03', 'Ege Taşımacılık', '0232 000 00 03']] },
    ozel: { title: 'Özel Kodlar', entity: 'Özel Kod', quick: true, cols: ['Kod', 'Açıklama'], rows: [['OK01', 'Kampanya'], ['OK02', 'Proje'], ['OK03', 'Bayi'], ['OK04', 'İhracat']] },
    entegrasyon: { title: 'Entegrasyon Kodları', cols: ['Kod', 'Açıklama'], rows: [['120', 'Alıcılar'], ['320', 'Satıcılar'], ['600', 'Yurt İçi Satışlar'], ['153', 'Ticari Mallar']] },
    ulke: { title: 'Ülkeler', cols: ['Kod', 'Ülke'], value: 1, rows: [['TR', 'Türkiye'], ['DE', 'Almanya'], ['NL', 'Hollanda'], ['US', 'ABD'], ['AZ', 'Azerbaycan']] },
    il: { title: 'İller', cols: ['Plaka', 'İl'], value: 1, rows: [['34', 'İstanbul'], ['06', 'Ankara'], ['35', 'İzmir'], ['16', 'Bursa'], ['07', 'Antalya'], ['42', 'Konya']] },
    ilce: { title: 'İlçeler', cols: ['İlçe', 'İl'], rows: [['Kadıköy', 'İstanbul'], ['Beşiktaş', 'İstanbul'], ['Ümraniye', 'İstanbul'], ['Çankaya', 'Ankara'], ['Karşıyaka', 'İzmir'], ['Nilüfer', 'Bursa']] },
    adresTipi: { title: 'Sevk Adres Tipleri', cols: ['Kod', 'Açıklama'], rows: [['MERKEZ', 'Merkez Adres'], ['DEPO', 'Depo Adresi'], ['SUBE1', 'Şube 1']] },
    tevkifat: { title: 'Tevkifat Kodları', cols: ['Kod', 'Açıklama', 'Oran'], fill: { 2: '#tevkifatOrani' }, rows: [
      ['601', 'Yapım işleri', '4/10'], ['602', 'Etüt, plan-proje, danışmanlık', '9/10'], ['603', 'Makine, teçhizat bakım onarım', '7/10'],
      ['604', 'Yemek servis hizmeti', '5/10'], ['624', 'Yük taşımacılığı', '2/10']] },
    vergiSema: { title: 'Vergi Şemaları', cols: ['Kod', 'Açıklama'], rows: [['STOPAJ', 'Gelir Vergisi Stopajı %20'], ['KONAK', 'Konaklama Vergisi'], ['DAMGA', 'Damga Vergisi']] },
    muhtasar: { title: 'Muhtasar Kodları', cols: ['Kod', 'Açıklama'], rows: [['011', 'Serbest meslek kazançları'], ['021', 'Kira ödemeleri'], ['041', 'Ücret ödemeleri']] },
    alias: { title: 'Posta Kutuları', cols: ['Etiket', 'Ünvan'], rows: [['urn:mail:defaultpk@abc.com.tr', 'ABC Ltd. Şti.'], ['urn:mail:faturapk@abc.com.tr', 'ABC Ltd. Şti. (Fatura)']] },
    arac: { title: 'Araçlar', cols: ['Kod', 'Plaka', 'Tür'], fill: { 1: '#aracPlaka' }, rows: [['ARC01', '34 ABC 123', 'Kamyonet'], ['ARC02', '06 DEF 456', 'Tır'], ['ARC03', '35 GHI 789', 'Panelvan']] },
    hesap: { title: 'Hesaplar', cols: ['Kod', 'Ünvan'], rows: [['CR0001', 'ABC Ltd. Şti.'], ['BNK01', 'Garanti Bankası'], ['KAS01', 'Merkez Kasa']] },
    isyeri: { title: 'İşyerleri', entity: 'İşyeri', create: 'isyeri', attach: true, cols: ['Kod', 'İşyeri Adı', 'Vergi No'], fill: { 1: '#isyeriAdi' }, rows: [
      ['ZDTEST', 'ZD TEST FİRMASI', '9000068418'], ['UYUM01', 'UYUMSOFT MERKEZ', '8880012345'], ['UYUM02', 'UYUMSOFT ANKARA', '8880012346']] },
    firma: { title: 'Firmalar', cols: ['Kod', 'Firma Adı'], fill: { 1: '#rp-firmaAdi' }, rows: [['ZDTEST', 'ZD Test Firması'], ['UYUMSOFT', 'Uyumsoft Bilgi Sistemleri']] },
    vergiDairesi: { title: 'Vergi Daireleri', entity: 'Vergi Dairesi', create: 'vergiDairesi', value: 1, cols: ['Kod', 'Vergi Dairesi', 'İl'], rows: [
      ['034250', 'Kadıköy', 'İstanbul'], ['034252', 'Kozyatağı', 'İstanbul'], ['006260', 'Çankaya', 'Ankara'], ['035270', 'Karşıyaka', 'İzmir']] },
    odemePlani: { title: 'Ödeme Planları', entity: 'Ödeme Planı', create: 'odemePlani', attach: true, cols: ['Kod', 'Açıklama', 'Ödeme Şekli', 'Vade Gün', 'Peşinat'], rows: [
      ['P30', '30 Gün Vadeli', 'Tek Ödeme', '30', '%0'], ['P50', '%50 Peşin, %50 30 Gün', 'Vadeli', '30', '%50'], ['T3', '3 Taksit (30/60/90)', 'Taksitli', '30', '%0'], ['T6', '6 Taksit', 'Taksitli', '30', '%0']] },
    kullanici: { title: 'Kullanıcılar', cols: ['Kullanıcı', 'Ad Soyad', 'E-posta'], value: 1, fill: { 2: '#tf-mail' }, rows: [
      ['CURGEN', 'Çiğdem Ürgen', 'cigdem.urgen@ornek.com'], ['AYILMAZ', 'Ahmet Yılmaz', 'ahmet.yilmaz@ornek.com'], ['EDEMIR', 'Elif Demir', 'elif.demir@ornek.com'], ['MKAYA', 'Mert Kaya', 'mert.kaya@ornek.com']] },
    nace: { title: 'NACE Kodları', cols: ['Kod', 'Açıklama'], rows: [['62.01', 'Bilgisayar programlama'], ['46.90', 'Belirli bir mala tahsis edilmemiş toptan ticaret'], ['47.11', 'Gıda ağırlıklı perakende']] },
    onFatura: { title: 'Gelen e-Faturalar', cols: ['Belge No', 'Gönderen', 'Tutar'], rows: [['GIB2026000123', 'Demir Lojistik A.Ş.', '660,00'], ['GIB2026000131', 'Akdeniz Yapı Ltd.', '175.000,00']] },
  };
  // Cari listesi bütün ekranlardaki cari kartlardan gelir
  if (window.TANIM && window.TANIM.numara) { const TL = (k, f) => window.TANIM.load(k).filter((x) => x.aktif !== false).map(f); LISTS.nakliye.rows = TL('nakliyeSekli', (x) => [x.kod, x.ad]); LISTS.nakliyeci.rows = TL('nakliyeci', (x) => [x.kod, x.ad, x.tel || '']); }
  if (window.TANIM && window.FINANS) { LISTS.teslim.rows = window.TANIM.ops('teslimSekli').map((x) => [x.v, x.n]); LISTS.odeme.rows = window.TANIM.ops('odemeSekli').map((x) => [x.v, x.n]); }
  if (window.TANIM && window.FINANS) LISTS.odemePlani.rows = Object.values(PLAN_RECORDS).map((d) => FORMS_ODEME(d));
  if (window.EBELGE) LISTS.temsilci.rows = window.EBELGE.TEMSILCI.map((x) => [x.v, x.n, '']);
  function cariSatir() { const E = window.EBELGE; return E ? E.cariler().map((x) => [x.v, x.n, (E.CK[x.v] || {}).il || '']) : Object.entries(window.IRSALIYE.CARI).map(([k, n]) => [k, n, '']); }
  if (!IRS && window.FATURA) {
    // Fatura İşlemleri listesindeki hareket kodları ve cariler
    LISTS.hareket.rows = Object.entries(window.FATURA.HAREKET).map(([k, n]) => [k, n, window.FATURA.tipOf(k)]);
    LISTS.cari.rows = cariSatir();
  }
  if (IRS) {
    // İrsaliye hareket kodları ve Mal Sevk ile aynı cariler
    LISTS.hareket.rows = Object.entries(window.IRSALIYE.HAREKET).map(([k, n]) => [k, n, k.startsWith('IRS-2') ? 'Alış' : 'Satış']);
    LISTS.cari.rows = cariSatir();
    Object.assign(LISTS, {
      gumruk: { title: 'Gümrükler', cols: ['Kod', 'Gümrük Müdürlüğü'], rows: window.TANIM && window.TANIM.numara ? window.TANIM.load('gumruk').filter((x) => x.aktif !== false).map((x) => [x.kod, x.ad]) : [['340100', 'Halkalı Gümrük Müdürlüğü'], ['340200', 'Ambarlı Gümrük Müdürlüğü'], ['060100', 'Ankara Gümrük Müdürlüğü']] },
      onIrsaliye: { title: 'Gelen e-İrsaliyeler', cols: ['Belge No', 'Gönderen', 'Tarih'], rows: [['GIB2026000000412', 'Tedarikçi 1', '20.12.2026'], ['GIB2026000000418', 'Tedarikçi 1', '24.12.2026']] },
      personel: { title: 'Personel', cols: ['Kod', 'Ad', 'Soyad'], value: 1, fill: { 2: '#soforSoyad' }, rows: [['PRS01', 'Mehmet', 'Kaya'], ['PRS02', 'Ali', 'Demir'], ['PRS03', 'Ayşe', 'Yıldız']] },
    });
  }
  // Alan → liste eşlemesi
  const FIELD_LISTS = {
    gumruk: 'gumruk', onIrsaliye: 'onIrsaliye', teslimEden: ['personel', 1], soforAd: 'personel',
    hareketKodu: 'hareket', odemePlani: 'odemePlani', 'tf-user': 'kullanici', hesapKodu: 'cari', sevkCari: 'cari', eCariUnvan: ['cari', 1],
    satisTemsilcisi: 'temsilci', teslimSekli: 'teslim', odemeSekli: 'odeme', nakliyeSekli: 'nakliye', nakliyeci: 'nakliyeci',
    ozelKod1: 'ozel', ozelKod2: 'ozel', cEntegrasyon: 'entegrasyon', mEntegrasyon: 'entegrasyon',
    sevkUlke: 'ulke', fUlke: 'ulke', sevkIl: 'il', fIl: 'il', sevkIlce: 'ilce', fIlce: 'ilce', sevkAdresTipi: 'adresTipi',
    tevkifatKodu: 'tevkifat', vergiSemasi: 'vergiSema', muhtasar: 'muhtasar', alias: 'alias', aracKodu: 'arac',
    kapaliHesKodu: 'hesap', onFatura: 'onFatura', isyeriKodu: 'isyeri',
    'rp-firmaKodu': 'firma', 'rp-vergiDairesi': 'vergiDairesi', 'rp-nace': 'nace', 'rp-ulke': 'ulke', 'rp-il': 'il', 'rp-ilce': 'ilce', 'rp-vdIl': 'il',
  };

  const lk = {
    el: $('#lookup'), input: $('#lookupInput'), head: $('#lookupHead'), body: $('#lookupBody'),
    title: $('#lookupTitle'),
    field: null, list: null, valueCol: 0, rows: [], active: 0,
  };

  function parseQuery(raw) {
    let q = raw.replace(/^\s+/, '');
    let col = 0, mode = 'start';
    if (q.startsWith('*%')) { col = 1; mode = 'contains'; q = q.slice(2); }
    else if (q.startsWith('**')) { col = 2; q = q.slice(2); }
    else if (q.startsWith('*')) { col = 1; q = q.slice(1); }
    else if (q.startsWith('%')) { mode = 'contains'; q = q.slice(1); }
    return { col, mode, term: q.trim().toLocaleLowerCase('tr-TR') };
  }

  function lookupLabel(field) {
    const lbl = field.id && $(`label[for="${field.id}"]`);
    return (lbl && lbl.textContent.trim()) || field.getAttribute('aria-label') || 'Alan';
  }

  function renderLookup() {
    const { col, mode, term } = parseQuery(lk.input.value);
    const c = Math.min(col, lk.list.cols.length - 1);
    lk.head.innerHTML = '<tr>' + lk.list.cols.map((h, i) => `<th class="${i === c ? 'is-search-col' : ''}">${h}</th>`).join('') + (lk.list.create ? `<th class="lookup__view-col${lk.list.attach ? ' lookup__view-col--3' : ''}"><span class="sr-only">İşlemler</span></th>` : '') + '</tr>';
    lk.rows = lk.list.rows.filter((r) => {
      if (!term) return true;
      const v = String(r[c] || '').toLocaleLowerCase('tr-TR');
      return mode === 'start' ? v.startsWith(term) : v.includes(term);
    });
    const current = lk.field.value;
    lk.active = Math.max(0, lk.rows.findIndex((r) => r[lk.valueCol] === current));
    const mark = (text, i) => {
      if (!term || i !== c) return esc(text);
      const low = String(text).toLocaleLowerCase('tr-TR');
      const at = mode === 'start' ? 0 : low.indexOf(term);
      if (at < 0) return esc(text);
      return esc(text.slice(0, at)) + '<mark>' + esc(text.slice(at, at + term.length)) + '</mark>' + esc(text.slice(at + term.length));
    };
    lk.body.innerHTML = lk.rows.length
      ? lk.rows.map((r, ri) => `<tr data-i="${ri}" class="${ri === lk.active ? 'is-active' : ''}${r[lk.valueCol] === current ? ' is-current' : ''}">${r.map((v, i) => `<td>${mark(String(v), i)}</td>`).join('')}${lk.list.create ? `<td class="lookup__view-col${lk.list.attach ? ' lookup__view-col--3' : ''}"><div class="lookup__acts">${lk.list.attach ? attachBtns(lk.key, r[0], ri) : ''}<button type="button" class="lookup__view" data-view="${ri}" title="Kaydı incele" aria-label="Kaydı incele"><svg class="ic ic--sm"><use href="#i-eye-sm"/></svg></button></div></td>` : ''}</tr>`).join('')
      : `<tr class="lookup__empty"><td colspan="${lk.list.cols.length + (lk.list.create ? 1 : 0)}">Kayıt bulunamadı.${lk.list.create || lk.list.quick ? ' Aşağıdan yeni kayıt açabilirsiniz.' : ''}</td></tr>`;
    const canNew = lk.list.create || lk.list.quick;
    $('#lookupActions').innerHTML = canNew
      ? `<button type="button" class="lookup__new" data-lookup-new><svg class="ic ic--sm"><use href="#i-plus"/></svg>Yeni ${lk.list.entity}</button>` : '';
  }

  function positionLookup() {
    const anchor = lk.field.closest('.input-group') || lk.field;
    const r = anchor.getBoundingClientRect();
    const w = Math.max(r.width, 520);
    const left = Math.min(r.left, window.innerWidth - w - 12);
    lk.el.style.width = w + 'px';
    lk.el.style.left = Math.max(12, left) + 'px';
    const h = lk.el.offsetHeight;
    const below = r.bottom + 6;
    lk.el.style.top = (below + h > window.innerHeight - 12 ? Math.max(12, r.top - h - 6) : below) + 'px';
  }

  function openLookup(field) {
    const map = FIELD_LISTS[field.id];
    if (!map) return toast(`${lookupLabel(field)}: bu alan için örnek liste tanımlanmadı`);
    const [key, valueCol] = Array.isArray(map) ? map : [map, LISTS[map].value || 0];
    lk.field = field; lk.list = LISTS[key]; lk.valueCol = valueCol; lk.key = key;
    lk.title.textContent = lk.list.title;
    // Alanda tam eşleşen bir değer varsa tüm listeyi göster; yoksa yazılanla ara (eski ekrandaki gibi)
    const exact = lk.list.rows.some((r) => r[valueCol] === field.value);
    lk.input.value = exact ? '' : field.value;
    lk.el.hidden = false;
    $('#lookupQuick').hidden = true;
    $('.lookup__table-wrap').hidden = false;
    renderLookup();
    positionLookup();
    lk.input.focus();
    lk.body.querySelector('.is-active')?.scrollIntoView({ block: 'nearest' });
  }

  function closeLookup(refocus) {
    if (lk.el.hidden) return;
    lk.el.hidden = true;
    if (refocus && lk.field) lk.field.focus();
  }

  // Bir liste satırını alana yaz (listeden seçim, yeni kayıt ve benzer kayıttan seçim ortak kullanır)
  function listOf(field) {
    const map = FIELD_LISTS[field.id];
    if (!map) return null;
    const [key, valueCol] = Array.isArray(map) ? map : [map, LISTS[map].value || 0];
    return { key, list: LISTS[key], valueCol };
  }
  function applyRow(field, row) {
    const m = listOf(field);
    if (!m || !row) return;
    field.value = row[m.valueCol];
    Object.entries(m.list.fill || {}).forEach(([col, sel]) => {
      const t = $(sel);
      if (t) { t.value = row[col]; t.dispatchEvent(new Event('input', { bubbles: true })); }
    });
    field.classList.remove('is-invalid');
    field.dispatchEvent(new Event('input', { bubbles: true }));
    if (AFTER_PICK[field.id]) AFTER_PICK[field.id](row);
  }
  // Kod elle yazılıp alandan çıkılınca adı ve bağlı bilgiler gelir; listede yoksa alan kırmızı olur
  ['hareketKodu', 'hesapKodu', 'isyeriKodu', 'sevkCari'].forEach((k) => { const f = $('#' + k); if (f) f.addEventListener('change', () => {
    const v = f.value.trim(), m = listOf(f); if (!m) return; const r = v && m.list.rows.find((x) => String(x[m.valueCol]).toLocaleLowerCase('tr-TR') === v.toLocaleLowerCase('tr-TR'));
    if (r) return applyRow(f, r); f.classList.toggle('is-invalid', !!v); Object.values(m.list.fill || {}).forEach((x) => { if (k !== 'sevkCari' && $(x)) $(x).value = ''; });
  }); });
  function pickLookup(i) {
    const row = lk.rows[i];
    if (!row) return;
    applyRow(lk.field, row);
    closeLookup(true);
  }

  // Yeni kayıt: büyük kartlar sağ panelde, basit tanımlar liste içinde kısa formla açılır
  const searchTerm = () => lk.input.value.replace(/^\s*(\*%|\*\*|\*|%)/, '').trim();
  function newRecord(field) {
    const m = listOf(field);
    if (m && m.list.create) {
      const term = !lk.el.hidden && lk.field === field ? searchTerm() : '';
      closeLookup(false);
      return openRecord(m.list.create, { field, mode: 'new', term });
    }
    if (m && m.list.quick) {
      if (lk.el.hidden || lk.field !== field) openLookup(field);
      return openQuick();
    }
    toast(`${lookupLabel(field)}: bu liste için yeni kayıt tanımlanmadı`);
  }

  // Basit tanım: liste penceresinde kısa form
  function openQuick() {
    const box = $('#lookupQuick');
    const term = searchTerm();
    box.innerHTML = `<div class="lookup__quick-title">Yeni ${lk.list.entity}</div>
      <div class="form form--drawer">${lk.list.cols.map((c, i) =>
        `<label class="form__label${i < 2 ? ' is-required' : ''}" for="lq-${i}">${c}</label><div class="form__fields form__fields--1"><input class="input" id="lq-${i}" data-lq="${i}" value="${i === 1 ? esc(term) : ''}" autocomplete="off"></div>`).join('')}
      </div>
      <div class="lookup__quick-acts"><button type="button" class="btn btn--sm" data-lq-cancel>Listeye dön</button><button type="button" class="btn btn--blue btn--sm" data-lq-save>Kaydet ve Seç</button></div>`;
    $('.lookup__table-wrap').hidden = true;
    box.hidden = false;
    $('#lookupActions').innerHTML = '';
    positionLookup();
    $('#lq-0').focus();
  }
  function closeQuick() {
    $('#lookupQuick').hidden = true;
    $('.lookup__table-wrap').hidden = false;
    renderLookup();
    positionLookup();
    lk.input.focus();
  }
  function saveQuick() {
    const vals = $$('[data-lq]').map((i) => i.value.trim());
    const bad = $$('[data-lq]').filter((i, k) => k < 2 && !i.value.trim());
    $$('[data-lq]').forEach((i) => i.classList.toggle('is-invalid', bad.includes(i)));
    if (bad.length) return toast('Zorunlu alanları doldurun', 'error');
    if (lk.list.rows.some((r) => r[0].toLocaleLowerCase('tr-TR') === vals[0].toLocaleLowerCase('tr-TR'))) {
      $('#lq-0').classList.add('is-invalid');
      return toast('Bu kod zaten kayıtlı', 'error');
    }
    lk.list.rows.push(vals);
    applyRow(lk.field, vals);
    closeLookup(true);
    toast(`${lk.list.entity} kaydedildi ve seçildi: ${vals[0]}`, 'success');
  }
  $('#lookupQuick').addEventListener('click', (e) => {
    if (e.target.closest('[data-lq-cancel]')) closeQuick();
    if (e.target.closest('[data-lq-save]')) saveQuick();
  });
  $('#lookupQuick').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); saveQuick(); }
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeQuick(); }
  });
  $('#lookupActions').addEventListener('click', (e) => {
    if (e.target.closest('[data-lookup-new]')) newRecord(lk.field);
  });

  // ⋯ butonu
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.input-group__btn');
    if (btn) {
      const field = btn.parentElement.querySelector('.input');
      if (field) openLookup(field);
      return;
    }
    if (!lk.el.hidden && !e.target.closest('#lookup')) closeLookup(false);
  });

  // Alan içinde ↓ listeyi açar, "+" yeni kayıt
  document.addEventListener('keydown', (e) => {
    const field = e.target.closest && e.target.closest('.input-group .input');
    if (!field || field.readOnly) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); openLookup(field); }
    else if (e.key === '+') { e.preventDefault(); newRecord(field); }
  });

  lk.input.addEventListener('input', renderLookup);
  lk.input.addEventListener('keydown', (e) => {
    const n = lk.rows.length;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!n) return;
      lk.active = (lk.active + (e.key === 'ArrowDown' ? 1 : -1) + n) % n;
      $$('tr', lk.body).forEach((tr, i) => tr.classList.toggle('is-active', i === lk.active));
      lk.body.querySelector('.is-active')?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') { e.preventDefault(); pickLookup(lk.active); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeLookup(true); }
    else if (e.key === '+') { e.preventDefault(); newRecord(lk.field); }
  });
  lk.body.addEventListener('click', (e) => {
    const tool = e.target.closest('[data-tool]');
    if (tool) {
      const row = lk.rows[Number(tool.dataset.i)];
      const field = lk.field, key = lk.key;
      closeLookup(false);
      return openTool(tool.dataset.tool, { listKey: key, code: row[0], name: row[1], field });
    }
    const view = e.target.closest('[data-view]');
    if (view) {
      const row = lk.rows[Number(view.dataset.view)];
      const field = lk.field;
      closeLookup(false);
      return openRecord(lk.list.create, { field, mode: 'view', row });
    }
    const tr = e.target.closest('tr[data-i]');
    if (tr) pickLookup(Number(tr.dataset.i));
  });
  window.addEventListener('resize', () => closeLookup(false));
  document.addEventListener('scroll', (e) => { if (!lk.el.contains(e.target)) closeLookup(false); }, true);


  /* =========================================================
     Kayıt kartı paneli (yeni kayıt / inceleme)
     Kural: alan → liste → panel. Panel içinden yeni kayıt gerekirse
     üçüncü bir pencere açılmaz; aynı panelde bir sonraki adım olarak açılır.
     ========================================================= */
  const ISYERI_RECORDS = {
    ZDTEST: { kod: 'ZDTEST', ad: 'ZD TEST FİRMASI', unvan: 'ZD Test Firması A.Ş.', kisa: 'ZD TEST', firmaKodu: 'ZDTEST', firmaAdi: 'ZD Test Firması',
      vergiDairesi: 'Kadıköy', vergiNo: '9000068418', cadde: 'Eski Londra Asfaltı', ulke: 'Türkiye', il: 'İstanbul', ilce: 'Kadıköy',
      efaturaTarih: '2020-01-01', efatura: true, earsivTarih: '2020-01-01', earsiv: true },
  };

  // İşyeri Tanım kayıtları belgede de seçilir
  if (window.TANIM && window.TANIM.isyeri) window.TANIM.load('isyeri').filter((r) => r.aktif !== false).forEach((r) => { const i = window.TANIM.isyeri(r.kod), f = window.TANIM.firma(r.firma), s = LISTS.isyeri.rows, k = s.findIndex((x) => x[0] === r.kod), y = [r.kod, r.ad, i.vkn || i.tckn || '']; if (k >= 0) s[k] = y; else s.push(y); ISYERI_RECORDS[r.kod] = { ...(ISYERI_RECORDS[r.kod] || {}), kod: r.kod, ad: r.ad, unvan: i.unvan, kisa: r.kisa || '', firmaKodu: r.firma, firmaAdi: f.ad, vergiDairesi: i.vd, vergiNo: i.vkn, cadde: i.adres, ulke: 'Türkiye', il: i.il, ilce: i.ilce || '', efaturaTarih: i.ef, efatura: !!i.ef, earsivTarih: i.ea, earsiv: !!i.ea, eirsaliyeTarih: i.ei, eirsaliye: !!i.ei }; });

  // Alan tanımı: [anahtar, etiket, seçenekler]
  const FORMS = {
    isyeri: {
      entity: 'İşyeri', list: 'isyeri', records: ISYERI_RECORDS,
      head: [
        [['kod', 'İşyeri Kodu', { req: 1, pink: 1, upper: 1 }], ['ad', 'İşyeri Adı', { req: 1, pink: 1 }], ['unvan', 'Unvan'], ['kisa', 'Kısa Adı']],
        [['sicil', 'Sicil No'], ['mersis', 'Mersis No', { digits: 16 }], ['nace', 'Nace Kodu', { lookup: 1, blue: 1 }], ['sube', 'Firma Şube No', { digits: 4 }]],
      ],
      tabs: [
        { id: 'tanim', title: 'Tanım', groups: [
          { cols: [[['firmaKodu', 'Firma Kodu', { req: 1, lookup: 1, name: 'firmaAdi' }], ['vergiDairesi', 'Vergi Dairesi', { req: 1, lookup: 1 }],
            ['vergiNo', 'Vergi No', { digits: 10 }], ['tckn', 'TC Kimlik No', { digits: 11 }], ['adSoyad', 'Ad Soyad', { pair: ['soyad', 'Soyad'], ph: 'Ad' }]]] },
          { title: 'Ulaşım Bilgileri', cols: [[['cadde', 'Cadde'], ['sokak', 'Sokak'], ['kapi', 'Kapı No']],
            [['ulke', 'Ülke', { req: 1, lookup: 1 }], ['il', 'İl', { lookup: 1 }], ['ilce', 'İlçe', { lookup: 1 }]]] },
          { title: 'İletişim Bilgileri', cols: [[['tel1', 'Telefon 1', { tel: 1 }], ['tel2', 'Telefon 2', { tel: 1 }], ['cep', 'Cep Telefonu', { tel: 1 }], ['faks', 'Faks', { tel: 1 }]],
            [['eposta', 'E-posta', { type: 'email' }], ['eposta2', 'E-posta 2', { type: 'email' }], ['web', 'Web Adresi'], ['pasif', '', { sw: 'Pasif' }]]] },
        ] },
        { id: 'euyum', title: 'e-Uyum', groups: [
          { cols: [[
            ['efaturaTarih', 'e-Fatura Geçiş Tarihi', { auto: ['efatura', 'e-Fatura uygulaması vardır'] }],
            ['earsivTarih', 'e-Arşiv Geçiş Tarihi', { auto: ['earsiv', 'e-Arşiv uygulaması vardır'] }],
            ['edefterTarih', 'e-Defter Geçiş Tarihi', { auto: ['edefter', 'e-Defter uygulaması vardır'] }],
            ['eihracatTarih', 'e-İhracat Geçiş Tarihi', { auto: ['eihracat', 'e-İhracat uygulaması vardır'] }],
            ['eirsaliyeTarih', 'e-İrsaliye Geçiş Tarihi', { auto: ['eirsaliye', 'e-İrsaliye uygulaması vardır'] }],
            ['watermark', '', { sw: "Watermark'lar pasif" }]]] },
        ] },
        { id: 'sifre', title: 'Şifre Bilgileri', groups: [
          { title: 'IVD Kullanıcı Bilgileri', cols: [[['ivdKod', 'Tckn/Vkn/K. Kodu', { digits: 11 }], ['ivdSifre', 'Şifre', { type: 'password' }]]] },
        ] },
      ],
      row: (d) => [d.kod, d.ad, d.vergiNo || ''],
    },
    odemePlani: {
      entity: 'Ödeme Planı', list: 'odemePlani', records: PLAN_RECORDS, nameKey: 'aciklama', narrow: true,
      tabs: [{ id: 'genel', groups: [{ cols: [[
        ['kod', 'Ödeme Planı', { req: 1, pink: 1, upper: 1 }],
        ['aciklama', 'Açıklama', { pink: 1 }],
        ['sekil', 'Ödeme Şekli', { req: 1, options: SEKILLER }],
        ['vadeGun', 'Vade Günü', { num: 1 }],
        ['izAy', 'İzleyen Ay / Ayın Günü', { num: 1, pair: ['izGun', 'Gün'], ph: 'Ay' }],
        ['pesinat', 'Peşinat Oranı (%)', { num: 1 }],
        ['vergiPesinat', '', { sw: 'Vergi peşinat olarak hesaplanacak' }],
        ['pasif', '', { sw: 'Pasif' }]]] }] }],
      defaults: { sekil: 'Peşin', vadeGun: '0', izAy: '0', izGun: '0', pesinat: '0', taksitler: [] },
      extra: (d, ro) => `<div class="rp-taksit" data-taksit>
          <div class="form__group">Taksitler</div>
          ${ro ? '' : `<div class="rp-taksit__bar">
            <label for="rp-taksitSay">Taksit sayısı</label><input class="input num" id="rp-taksitSay" inputmode="numeric" value="${d.taksitler.length || 3}">
            <button type="button" class="btn btn--sm" data-rp-act="genTaksit">Eşit böl</button>
            <span class="rp-taksit__hint">Oranlar fatura toplamı üzerindendir: Peşinat + taksitler = %100.</span></div>`}
          <table class="plan-table rp-taksit__table"><thead><tr><th>Taksit/Sıra No</th><th class="num">Vade</th><th class="num">Oran %</th><th></th></tr></thead>
            <tbody>${taksitRows(normTaksit(d.taksitler), ro)}</tbody>
            <tfoot><tr><td>${ro ? '' : '<button type="button" class="link-btn" data-rp-act="addTaksit">+ Taksit ekle</button>'}</td><td></td><td class="num" data-taksit-sum></td><td></td></tr></tfoot></table>
        </div>`,
      afterRender: () => syncPlanForm(),
      onInput: (el) => { if (['sekil', 'pesinat', 'vadeGun', 'izAy', 'izGun'].includes(el.dataset.rf) || el.dataset.tk) syncPlanForm(); },
      collectExtra: (d) => {
        if (!rpBody.querySelector('[data-taksit]')) return;
        d.taksitler = $$('tr[data-tk-row]', rpBody).map((tr) => ({ sira: parseNum(tr.querySelector('[data-tk=sira]').value), oran: parseNum(tr.querySelector('[data-tk=oran]').value) }));
      },
      validate: (d) => {
        if (!hasTaksitTable(d.sekil)) { d.taksitler = []; return d.sekil === 'Tek Ödeme' && parseNum(d.izGun) > 31 ? 'Ayın günü 1–31 arasında olmalı' : ''; }
        if (parseNum(d.pesinat) > 100) return 'Peşinat oranı %100\'den büyük olamaz';
        if (d.sekil === 'Taksitli' && !d.taksitler.length) return 'Taksitli ödeme planında en az bir taksit olmalı';
        if (!d.taksitler.length) return '';
        if (d.taksitler.some((t) => !t.sira || !t.oran)) return 'Her taksitte Sıra No ve Oran dolu olmalı';
        const sira = d.taksitler.map((t) => t.sira);
        if (new Set(sira).size !== sira.length) return 'Aynı Sıra No iki taksitte kullanılamaz';
        const sum = krs(d.taksitler.reduce((a, t) => a + t.oran, 0));
        const want = krs(100 - parseNum(d.pesinat));
        return sum === want ? '' : `Peşinat %${fmt2.format(parseNum(d.pesinat))} ile taksit oranları toplamı %100 olmalı: taksitler %${fmt2.format(want)} olmalı, şu an %${fmt2.format(sum)}`;
      },
      row: (d) => FORMS_ODEME(d),
    },
    files: { tool: true, title: () => 'Dosya Ekleme', render: (st) => renderFiles(st) },
    follow: { tool: true, title: () => 'Takip Et', render: (st) => renderFollow(st) },
    comment: { tool: true, title: () => 'Yorum', render: (st) => renderComment(st) },
    tag: { tool: true, title: () => 'Etiket Ekleme', render: (st) => renderTag(st) },
    vergiDairesi: {
      entity: 'Vergi Dairesi', list: 'vergiDairesi',
      tabs: [{ id: 'genel', groups: [{ cols: [[['vdKod', 'Vergi Dairesi Kodu', { req: 1, digits: 6 }], ['vdAd', 'Vergi Dairesi Adı', { req: 1, pink: 1 }], ['vdIl', 'İl', { lookup: 1 }]]] }] }],
      row: (d) => [d.vdKod, d.vdAd, d.vdIl || ''],
    },
  };

  function taksitRows(rows, ro) {
    if (!rows.length) return `<tr class="rp-taksit__empty"><td colspan="4">Taksit yok. Taksit sayısını girip "Eşit böl"e basın ya da taksit ekleyin.</td></tr>`;
    return rows.map((t, i) => `<tr data-tk-row>
      <td><input class="input num" data-tk="sira" value="${t.sira}" inputmode="numeric"${ro ? ' readonly' : ''} aria-label="${i + 1}. satır sıra no"></td>
      <td class="num cell-muted" data-tk-due></td>
      <td class="num"><input class="input num" data-tk="oran" value="${fmt2.format(t.oran)}" inputmode="decimal"${ro ? ' readonly' : ''} aria-label="${i + 1}. satır oran"></td>
      <td>${ro ? '' : `<button type="button" class="icon-btn" data-rp-act="delTaksit" aria-label="Taksiti sil"><svg class="ic ic--sm"><use href="#i-trash"/></svg></button>`}</td></tr>`).join('');
  }
  // Ödeme Şekli'ne göre alanları aç/kapat (eski ekrandaki gibi), taksit vadelerini ve toplamı göster
  function syncPlanForm() {
    const q = (k) => rpBody.querySelector('#rp-' + k);
    if (!q('sekil')) return;
    const ro = rpStep().mode === 'view';
    const sekil = q('sekil').value;
    const table = hasTaksitTable(sekil);
    const lock = { vadeGun: sekil === 'Peşin', izAy: sekil !== 'Tek Ödeme', izGun: sekil !== 'Tek Ödeme', pesinat: !table };
    Object.entries(lock).forEach(([k, l]) => { if (!ro) q(k).readOnly = l; q(k).closest('.form__fields').classList.toggle('is-locked', l); });
    const vp = q('vergiPesinat');
    const vOn = sekil === 'Taksitli';
    vp.disabled = ro || !vOn;
    if (!vOn) vp.checked = false;
    vp.closest('.switch').classList.toggle('is-disabled', !vOn);
    const box = rpBody.querySelector('[data-taksit]');
    box.hidden = !table;
    const rec = { vadeGun: q('vadeGun').value, izAy: q('izAy').value, izGun: q('izGun').value };
    $$('tr[data-tk-row]', rpBody).forEach((tr) => {
      const sira = parseNum(tr.querySelector('[data-tk=sira]').value);
      tr.querySelector('[data-tk-due]').textContent = sira ? `${dueDay(rec, sira)}. gün` : '–';
    });
    const sum = krs($$('[data-tk=oran]', rpBody).reduce((a, el) => a + parseNum(el.value), 0));
    const pes = table ? parseNum(q('pesinat').value) : 0;
    const sc = box.querySelector('[data-taksit-sum]');
    sc.textContent = pes > 0 ? `Taksitler %${fmt2.format(sum)} + Peşinat %${fmt2.format(pes)} = %${fmt2.format(krs(sum + pes))}` : `Toplam %${fmt2.format(sum)}`;
    sc.classList.toggle('is-bad', !!$$('[data-tk-row]', rpBody).length && krs(sum + pes) !== 100);
  }
  function redrawTaksit(rows) {
    const tb = rpBody.querySelector('.rp-taksit__table tbody');
    tb.innerHTML = taksitRows(rows, false);
    rpStep().dirty = true;
    syncPlanForm();
  }

  /* ---------- Dosya Ekleme ve Takip Et ----------
     Listede ve kayıt kartında her kayda dosya/bağlantı eklenebilir ve takip (hatırlatma) atanabilir.
     İkisi de aynı sağ panelde bir adım olarak açılır. */
  const ATTACH = {};
  const attachOf = (listKey, code) => {
    const a = (ATTACH[`${listKey}:${code}`] ||= { files: [], follows: [] });
    a.comments ||= []; a.tags ||= [];
    return a;
  };
  const openFollows = (a) => a.follows.filter((x) => !x.done).length;
  const me = () => ($('.user__name')?.textContent || '').trim();
  const nowIso = () => toIso(new Date());
  const nowTime = () => new Date().toTimeString().slice(0, 5);
  const fmtIsoDate = (v) => (v ? fmtDate(new Date(v + 'T00:00:00')) : '–');
  const fmtSize = (b) => (b >= 1048576 ? `${fmt2.format(b / 1048576)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);
  function attachBtns(listKey, code, ri) {
    const a = ATTACH[`${listKey}:${code}`] || { files: [], follows: [] };
    const nf = a.files.length, nt = openFollows(a);
    return `<button type="button" class="lookup__view${nf ? ' has-count' : ''}" data-tool="files" data-i="${ri}" title="Dosyalar${nf ? ` (${nf})` : ''}" aria-label="Dosyalar"><svg class="ic ic--sm"><use href="#i-clip"/></svg>${nf ? `<span class="lookup__count">${nf}</span>` : ''}</button>
      <button type="button" class="lookup__view${nt ? ' has-count' : ''}" data-tool="follow" data-i="${ri}" title="Takip Et${nt ? ` (${nt} açık)` : ''}" aria-label="Takip Et"><svg class="ic ic--sm"><use href="#i-message"/></svg>${nt ? `<span class="lookup__count">${nt}</span>` : ''}</button>`;
  }
  const BELGE_TIPI = ['Genel', 'Sözleşme', 'Teklif', 'Fatura', 'Teknik Doküman', 'Diğer'];
  const BELGE_TIPI2 = ['', 'Asıl', 'Kopya', 'Taslak'];
  const tv = (id) => rpBody.querySelector('#' + id);
  // Ekrandaki yarım kalmış girişleri adım verisine al (tür değişince ya da yeniden çizimde kaybolmasın)
  function keepTool(step) {
    ['tf-src', 'tf-desc', 'tf-valid', 'tf-type', 'tf-type2', 'tf-user', 'tf-date', 'tf-time', 'tf-mail'].forEach((id) => { const el = tv(id); if (el) step.data[id] = el.value; });
    const m = tv('tf-mailOn'); if (m) step.data['tf-mailOn'] = m.checked;
    const sd = tv('tf-showDone'); if (sd) step.data['tf-showDone'] = sd.checked;
  }
  const targetLine = (t) => `<div class="rp-target"><span>${esc(t.entity)}</span><b>${esc(t.code)}</b><span>${esc(t.name || '')}</span></div>`;

  function renderFiles(step) {
    const d = step.data, t = step.target, a = attachOf(t.listKey, t.code);
    const m = d.mode || 'dosya';
    const pick = d.picked || [];
    const src = m === 'dosya'
      ? `<label class="dropzone${pick.length ? ' has-file' : ''}" data-drop><input type="file" id="tf-file" multiple><svg class="ic"><use href="#i-clip"/></svg><span>${pick.length ? pick.map((f) => `<b>${esc(f.name)}</b> · ${fmtSize(f.size)}`).join('<br>') : 'Dosyaları buraya bırakın ya da <u>seçin</u>'}</span></label>`
      : `<input class="input" id="tf-src" value="${esc(d['tf-src'] || '')}" placeholder="${m === 'link' ? 'https://…' : '\\\\sunucu\\klasör\\dosya.pdf'}" autocomplete="off">`;
    const rows = a.files.map((f, i) => `<tr>
        <td><div class="rp-att-name"><svg class="ic ic--sm"><use href="#${f.kind === 'dosya' ? 'i-clip' : 'i-file'}"/></svg><div><b>${esc(f.name)}</b>${f.desc ? `<small>${esc(f.desc)}</small>` : ''}</div></div></td>
        <td>${esc(f.type)}${f.type2 ? ` · ${esc(f.type2)}` : ''}</td>
        <td>${fmtIsoDate(f.valid)}</td>
        <td><span class="cell-muted">${esc(f.user)}<br>${fmtIsoDate(f.date)}</span></td>
        <td><button type="button" class="icon-btn" data-rp-act="fileDel" data-i="${i}" aria-label="Dosyayı sil"><svg class="ic ic--sm"><use href="#i-trash"/></svg></button></td></tr>`).join('');
    return targetLine(t) + `
      <div class="form__group">Yeni dosya</div>
      <div class="form form--drawer">
        <span class="form__label">Tür</span>
        <div class="form__fields form__fields--1"><div class="seg" role="radiogroup" aria-label="Ek türü">${[['dosya', 'Dosya'], ['link', 'Link'], ['path', 'Path']].map(([k, l]) =>
          `<button type="button" role="radio" aria-checked="${k === m}" data-rp-act="fileMode" data-mode="${k}">${l}</button>`).join('')}</div></div>
        <label class="form__label is-required" for="${m === 'dosya' ? 'tf-file' : 'tf-src'}">${m === 'dosya' ? 'Dosya' : m === 'link' ? 'Bağlantı' : 'Dosya Yolu'}</label>
        <div class="form__fields form__fields--1">${src}</div>
        <label class="form__label" for="tf-desc">Açıklama</label>
        <div class="form__fields form__fields--1"><textarea class="textarea" id="tf-desc" rows="2">${esc(d['tf-desc'] || '')}</textarea></div>
        <label class="form__label" for="tf-valid">Geçerlilik Tarihi</label>
        <div class="form__fields form__fields--1"><input class="input" type="date" id="tf-valid" value="${esc(d['tf-valid'] || '')}"></div>
        <label class="form__label" for="tf-type">Belge Tipi / Tipi 2</label>
        <div class="form__fields">
          <div class="select"><select id="tf-type">${BELGE_TIPI.map((x) => `<option${(d['tf-type'] || 'Genel') === x ? ' selected' : ''}>${x}</option>`).join('')}</select></div>
          <div class="select"><select id="tf-type2" aria-label="Belge Tipi 2">${BELGE_TIPI2.map((x) => `<option value="${x}"${(d['tf-type2'] || '') === x ? ' selected' : ''}>${x || '—'}</option>`).join('')}</select></div>
        </div>
        <span></span>
        <div class="form__fields form__fields--1"><div><button type="button" class="btn btn--blue btn--sm" data-rp-act="fileAdd"><svg class="ic ic--sm"><use href="#i-plus"/></svg>Ekle</button></div></div>
      </div>
      <div class="form__group">Ekli dosyalar · ${a.files.length}</div>
      ${a.files.length ? `<table class="plan-table rp-att-table"><thead><tr><th>Dosya Adı</th><th>Doküman Tipi</th><th>Geçerlilik</th><th>Ekleyen</th><th></th></tr></thead><tbody>${rows}</tbody></table>`
        : '<div class="rp-att-empty">Bu kayda eklenmiş dosya yok.</div>'}`;
  }

  function renderFollow(step) {
    const d = step.data, t = step.target, a = attachOf(t.listKey, t.code);
    const showDone = !!d['tf-showDone'];
    const list = a.follows.map((x, i) => ({ ...x, i })).filter((x) => showDone || !x.done);
    const doneCount = a.follows.filter((x) => x.done).length;
    const mailOn = !!d['tf-mailOn'];
    const rows = list.map((x) => `<tr class="${x.done ? 'is-done' : ''}">
        <td><input type="checkbox" class="check" data-fl-done="${x.i}" ${x.done ? 'checked' : ''} aria-label="Tamamlandı"></td>
        <td><b>${esc(x.desc)}</b>${x.mail ? `<small>Mail: ${esc(x.mail)}</small>` : ''}</td>
        <td>${esc(x.user)}</td>
        <td><span class="cell-muted">${esc(x.by)}</span></td>
        <td>${fmtIsoDate(x.date)} ${esc(x.time || '')}</td></tr>`).join('');
    return targetLine(t) + `
      <div class="form__group">Yeni takip</div>
      <div class="form form--drawer">
        <label class="form__label is-required" for="tf-user">Takip Edecek Kullanıcı</label>
        <div class="form__fields form__fields--1"><div class="input-group"><input class="input" id="tf-user" value="${esc(d['tf-user'] || '')}" placeholder="Kullanıcı seçin" autocomplete="off"><button type="button" class="input-group__btn" aria-label="Kullanıcı listesini aç"><svg class="ic ic--sm"><use href="#i-more"/></svg></button></div></div>
        <label class="form__label" for="tf-date">Takip Tarihi / Saati</label>
        <div class="form__fields"><input class="input" type="date" id="tf-date" value="${esc(d['tf-date'] || nowIso())}"><input class="input" type="time" id="tf-time" value="${esc(d['tf-time'] || nowTime())}" aria-label="Takip saati"></div>
        <label class="form__label is-required" for="tf-desc">Açıklama</label>
        <div class="form__fields form__fields--1"><textarea class="textarea" id="tf-desc" rows="2" placeholder="Ne takip edilecek?">${esc(d['tf-desc'] || '')}</textarea></div>
        <label class="form__label" for="tf-mail">Mail Adres</label>
        <div class="form__fields form__fields--auto"><input class="input" type="email" id="tf-mail" value="${esc(d['tf-mail'] || '')}"${mailOn ? '' : ' disabled'} placeholder="ornek@firma.com"><label class="switch"><input type="checkbox" id="tf-mailOn" ${mailOn ? 'checked' : ''}><span class="switch__track" aria-hidden="true"></span><span>Mail gönder</span></label></div>
        <span></span>
        <div class="form__fields form__fields--1"><div><button type="button" class="btn btn--blue btn--sm" data-rp-act="followAdd"><svg class="ic ic--sm"><use href="#i-plus"/></svg>Takibi Ekle</button></div></div>
      </div>
      <div class="form__group form__group--row">Takipler · ${openFollows(a)} açık
        <label class="switch"><input type="checkbox" id="tf-showDone" ${showDone ? 'checked' : ''}${doneCount ? '' : ' disabled'}><span class="switch__track" aria-hidden="true"></span><span>Tamamlananları göster${doneCount ? ` (${doneCount})` : ''}</span></label></div>
      ${list.length ? `<table class="plan-table rp-att-table"><thead><tr><th class="col-check">✓</th><th>Açıklama</th><th>Takip Edecek</th><th>Atayan</th><th>Takip Tarihi</th></tr></thead><tbody>${rows}</tbody></table>`
        : `<div class="rp-att-empty">${a.follows.length ? 'Açık takip yok.' : 'Bu kayıt için takip yok.'}</div>`}`;
  }

  // Yorum: solda yorum akışı, sağda yeni yorum
  function renderComment(step) {
    const d = step.data, a = attachOf(step.target.listKey, step.target.code);
    const items = a.comments.slice().reverse().map((c) => `<li><div class="rp-cm__head"><b>${esc(c.user)}</b><span>${fmtIsoDate(c.date)} ${esc(c.time)}</span></div><p>${esc(c.text)}</p></li>`).join('');
    return targetLine(step.target) + `
      <div class="form__group">Yeni yorum</div>
      <textarea class="textarea rp-cm__input" id="tf-desc" rows="4" placeholder="Yorumunuzu yazın">${esc(d['tf-desc'] || '')}</textarea>
      <div class="rp-cm__act"><button type="button" class="btn btn--blue btn--sm" data-rp-act="commentAdd"><svg class="ic ic--sm"><use href="#i-plus"/></svg>Ekle</button></div>
      <div class="form__group">Yorumlar · ${a.comments.length}</div>
      ${a.comments.length ? `<ul class="rp-cm">${items}</ul>` : '<div class="rp-att-empty">Bu belgede yorum yok.</div>'}`;
  }
  // Etiket: yaz + Enter, çıkarmak için ×
  function renderTag(step) {
    const d = step.data, a = attachOf(step.target.listKey, step.target.code);
    const all = [...new Set(Object.values(ATTACH).flatMap((x) => x.tags || []))].filter((t) => !a.tags.includes(t));
    return targetLine(step.target) + `
      <div class="form__group">Etiketler · ${a.tags.length}</div>
      ${a.tags.length ? `<div class="rp-tags">${a.tags.map((t, i) => `<span class="rp-tag">${esc(t)}<button type="button" data-rp-act="tagDel" data-i="${i}" aria-label="${esc(t)} etiketini çıkar"><svg class="ic ic--xs"><use href="#i-x"/></svg></button></span>`).join('')}</div>` : '<div class="rp-att-empty">Bu belgede etiket yok.</div>'}
      <div class="form__group">Etiket ekle</div>
      <div class="rp-tag-add"><input class="input" id="tf-src" value="${esc(d['tf-src'] || '')}" placeholder="Etiket yazıp Enter'a basın" autocomplete="off" maxlength="40"><button type="button" class="btn btn--blue btn--sm" data-rp-act="tagAdd">Ekle</button></div>
      ${all.length ? `<div class="rp-tags rp-tags--suggest">${all.map((t) => `<button type="button" class="rp-tag rp-tag--ghost" data-rp-act="tagPick" data-t="${esc(t)}">+ ${esc(t)}</button>`).join('')}</div>` : ''}`;
  }

  function openTool(kind, { listKey, code, name, field, nest }) {
    if (state.drawerId) closeDrawer();
    const step = { kind, mode: 'tool', field, label: '', data: {}, dirty: false, target: { listKey, code, name, entity: LISTS[listKey].entity } };
    if (nest && rp.steps.length) { collect(); rp.steps.push(step); } else rp.steps = [step];
    rpEl.hidden = false;
    requestAnimationFrame(() => rpEl.classList.add('is-open'));
    renderStep();
  }

  function toolAction(a, act) {
    const step = rpStep();
    keepTool(step);
    const d = step.data, t = step.target, at = attachOf(t.listKey, t.code);
    if (a === 'fileMode') { d.mode = act.dataset.mode; return renderStep(); }
    if (a === 'fileDel') {
      const f = at.files.splice(Number(act.dataset.i), 1)[0];
      toast(`Dosya silindi: ${f.name}`);
    } else if (a === 'fileAdd') {
      const m = d.mode || 'dosya';
      const base = { kind: m, desc: (d['tf-desc'] || '').trim(), valid: d['tf-valid'] || '', type: d['tf-type'] || 'Genel', type2: d['tf-type2'] || '', user: me(), date: nowIso() };
      let added = [];
      if (m === 'dosya') {
        if (!(d.picked || []).length) return toast('Eklenecek dosyayı seçin', 'error');
        added = d.picked.map((f) => ({ ...base, name: f.name, size: f.size }));
      } else {
        const v = (d['tf-src'] || '').trim();
        if (!v) { tv('tf-src').classList.add('is-invalid'); tv('tf-src').focus(); return toast(m === 'link' ? 'Bağlantı adresini girin' : 'Dosya yolunu girin', 'error'); }
        if (m === 'link' && !/^https?:\/\//i.test(v)) { tv('tf-src').classList.add('is-invalid'); return toast('Bağlantı http:// ya da https:// ile başlamalı', 'error'); }
        added = [{ ...base, name: v }];
      }
      at.files.push(...added);
      step.data = { mode: m, 'tf-type': base.type };
      toast(`${added.length} dosya eklendi`, 'success');
    } else if (a === 'commentAdd') {
      const text = (d['tf-desc'] || '').trim();
      if (!text) { tv('tf-desc').classList.add('is-invalid'); tv('tf-desc').focus(); return toast('Yorum yazın', 'error'); }
      at.comments.push({ text, user: me(), date: nowIso(), time: nowTime() });
      step.data = {};
      toast('Yorum eklendi', 'success');
    } else if (a === 'tagAdd' || a === 'tagPick') {
      const t = (a === 'tagPick' ? act.dataset.t : (d['tf-src'] || '')).trim();
      if (!t) { tv('tf-src').focus(); return toast('Etiket yazın', 'error'); }
      if (at.tags.some((x) => x.toLocaleLowerCase('tr-TR') === t.toLocaleLowerCase('tr-TR'))) return toast(`"${t}" etiketi zaten var`, 'error');
      at.tags.push(t);
      step.data = {};
    } else if (a === 'tagDel') {
      at.tags.splice(Number(act.dataset.i), 1);
    } else if (a === 'followAdd') {
      const user = (d['tf-user'] || '').trim(), desc = (d['tf-desc'] || '').trim();
      const miss = [!user && 'Takip Edecek Kullanıcı', !desc && 'Açıklama'].filter(Boolean);
      if (miss.length) {
        (user ? tv('tf-desc') : tv('tf-user')).focus();
        if (!user) tv('tf-user').classList.add('is-invalid');
        if (!desc) tv('tf-desc').classList.add('is-invalid');
        return toast('Zorunlu alanları doldurun: ' + miss.join(', '), 'error');
      }
      const mail = d['tf-mailOn'] ? (d['tf-mail'] || '').trim() : '';
      if (d['tf-mailOn'] && !/^\S+@\S+\.\S+$/.test(mail)) { tv('tf-mail').classList.add('is-invalid'); tv('tf-mail').focus(); return toast('Geçerli bir mail adresi girin', 'error'); }
      at.follows.push({ user, desc, date: d['tf-date'] || nowIso(), time: d['tf-time'] || '', mail, by: me(), done: false });
      step.data = { 'tf-showDone': d['tf-showDone'] };
      toast(mail ? `Takip eklendi, ${mail} adresine mail gönderilecek` : 'Takip eklendi', 'success');
    }
    renderStep();
    if (window.__draftSave) window.__draftSave();
    syncDocTools();
    if (a === 'tagAdd' || a === 'tagPick') { const i = tv('tf-src'); if (i) i.focus(); }
  }

  /* ---------- Belge araçları: Dosya, Takip, Yorum, Etiket (belgenin kendisi için) ---------- */
  LISTS.belge = { title: 'Belge', entity: IRS ? 'İrsaliye' : 'Fatura', cols: [], rows: [] };
  const docCode = () => ($('#belgeNo').value.trim() || 'Taslak');
  function syncDocTools() {
    const a = ATTACH[`belge:${docCode()}`] || {};
    const n = { files: (a.files || []).length, follow: (a.follows || []).filter((x) => !x.done).length, comment: (a.comments || []).length, tag: (a.tags || []).length };
    $$('[data-doc-tool]').forEach((b) => {
      const c = n[b.dataset.docTool], el = b.querySelector('.doc-tools__n');
      el.hidden = !c; el.textContent = c;
      b.title = b.getAttribute('aria-label') + (c ? ` (${c})` : '');
    });
  }
  window.__syncDocTools = syncDocTools;
  $$('[data-doc-tool]').forEach((b) => b.addEventListener('click', () => {
    openTool(b.dataset.docTool, { listKey: 'belge', code: docCode(), name: $('#cariAdi').value || '' });
  }));
  // Etiket alanında Enter = Ekle
  $('#rpBody').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.id === 'tf-src' && rpStep() && rpStep().kind === 'tag') { e.preventDefault(); toolAction('tagAdd', e.target); }
  });

  const rp = { steps: [], confirm: false };
  const rpEl = $('#recordPanel');
  const rpBody = $('#rpBody');
  const rpStep = () => rp.steps[rp.steps.length - 1];

  function rpField([key, label, o = {}], data, ro) {
    const id = 'rp-' + key;
    const v = esc(data[key] ?? '');
    const lab = label ? `<label class="form__label${o.req ? ' is-required' : ''}" for="${id}">${label}</label>` : '<span></span>';
    const attrs = `id="${id}" data-rf="${key}"${ro ? ' readonly' : ''} autocomplete="off"`;
    let ctrl;
    if (o.sw) {
      ctrl = `<label class="switch"><input type="checkbox" ${attrs.replace(' readonly', '')} ${data[key] ? 'checked' : ''}${ro ? ' disabled' : ''}><span class="switch__track" aria-hidden="true"></span><span>${o.sw}</span></label>`;
      return `${lab}<div class="form__fields form__fields--1">${ctrl}</div>`;
    }
    if (o.lookup) {
      ctrl = `<div class="input-group"><input class="input${o.blue ? ' input--blue' : ''}" type="text" ${attrs} value="${v}"><button type="button" class="input-group__btn" aria-label="${label} listesini aç"${ro ? ' disabled' : ''}><svg class="ic ic--sm"><use href="#i-more"/></svg></button></div>`;
      if (o.name) ctrl += `<input class="input" id="rp-${o.name}" data-rf="${o.name}" value="${esc(data[o.name] ?? '')}" readonly tabindex="-1" aria-label="${label} adı">`;
      return `${lab}<div class="form__fields${o.name ? '' : ' form__fields--1'}">${ctrl}</div>`;
    }
    if (o.options) {
      ctrl = `<div class="select"><select ${attrs.replace(' readonly', '')}${ro ? ' disabled' : ''}>${o.options.map((x) => `<option${String(data[key] ?? '') === x ? ' selected' : ''}>${x}</option>`).join('')}</select></div>`;
      return `${lab}<div class="form__fields form__fields--1">${ctrl}</div>`;
    }
    const type = o.type || (o.auto ? 'date' : 'text');
    const extra = (o.num ? ' inputmode="decimal"' : '') + (o.digits || o.tel ? ' inputmode="numeric"' : '') + (o.digits ? ` maxlength="${o.digits}" data-digits` : '') + (o.upper ? ' data-upper' : '') + (o.ph ? ` placeholder="${o.ph}"` : '');
    ctrl = `<input class="input${o.pink ? ' input--pink' : ''}${o.num ? ' num' : ''}" type="${type}" ${attrs} value="${v}"${extra}>`;
    if (o.pair) {
      ctrl += `<input class="input${o.num ? ' num' : ''}"${o.num ? ' inputmode="decimal"' : ''} type="text" id="rp-${o.pair[0]}" data-rf="${o.pair[0]}" value="${esc(data[o.pair[0]] ?? '')}" placeholder="${o.pair[1]}"${ro ? ' readonly' : ''} aria-label="${o.pair[1]}">`;
      return `${lab}<div class="form__fields">${ctrl}</div>`;
    }
    if (o.auto) {
      const [sk, st] = o.auto;
      ctrl += `<label class="switch is-disabled" title="Geçiş tarihi girilince açılır"><input type="checkbox" id="rp-${sk}" data-rf="${sk}" disabled ${data[sk] ? 'checked' : ''}><span class="switch__track" aria-hidden="true"></span><span>${st}</span></label>`;
      return `${lab}<div class="form__fields form__fields--auto">${ctrl}</div>`;
    }
    if (o.pink) ctrl += `<div class="rp-similar" data-similar="${key}" hidden></div>`;
    return `${lab}<div class="form__fields form__fields--1">${ctrl}</div>`;
  }
  const rpCols = (cols, data, ro) => `<div class="rp-split${cols.length > 1 ? '' : ' rp-split--1'}">${cols.map((c) =>
    `<div class="form form--drawer">${c.map((f) => rpField(f, data, ro)).join('')}</div>`).join('')}</div>`;

  function rpTitle(step) {
    const f = FORMS[step.kind];
    if (f.tool) return `${f.title(step)} · ${step.target.code}`;
    return step.mode === 'view' ? `${f.entity} · ${step.data.kod || step.data.vdKod || ''}` : `Yeni ${f.entity}`;
  }

  function renderStep() {
    const step = rpStep();
    const f = FORMS[step.kind];
    const ro = step.mode === 'view';
    const d = step.data;
    rp.confirm = false;
    const parent = rp.steps[rp.steps.length - 2];
    if (f.tool) {
      $('#rpCrumbs').innerHTML = rp.steps.length > 1 ? rp.steps.map((s, i) => `<span${i === rp.steps.length - 1 ? ' aria-current="step"' : ''}>${rpTitle(s)}</span>`).join('<span class="rp-crumbs__sep">›</span>') : '';
      $('#rpTitle').textContent = f.title(step);
      $('#rpSub').textContent = `${step.target.entity} ${step.target.code}${step.target.name ? ' · ' + step.target.name : ''}`;
      $('#rpBack').hidden = rp.steps.length < 2;
      rpEl.classList.add('drawer--mid');
      const top = rpBody.scrollTop;
      rpBody.innerHTML = f.render(step);
      rpBody.scrollTop = top;
      $('#rpFoot').innerHTML = `<button type="button" class="btn btn--sm" data-rp-act="cancel">${rp.steps.length > 1 ? '‹ Geri' : 'Kapat'}</button>`;
      return;
    }
    $('#rpCrumbs').innerHTML = rp.steps.length > 1 ? rp.steps.map((s, i) => `<span${i === rp.steps.length - 1 ? ' aria-current="step"' : ''}>${rpTitle(s)}</span>`).join('<span class="rp-crumbs__sep">›</span>') : '';
    $('#rpTitle').textContent = ro ? `${f.entity} Kartı` : `Yeni ${f.entity}`;
    const target = parent ? `${FORMS[parent.kind].entity} kartındaki ${step.label}` : `faturadaki ${step.label}`;
    $('#rpSub').textContent = ro ? `${d.kod || d.vdKod || ''} kaydı salt okunur gösteriliyor.` : `Kaydedince ${target} alanına yazılır.`;
    $('#rpBack').hidden = rp.steps.length < 2;
    const tabs = f.tabs.filter((t) => t.title);
    rpEl.classList.toggle('drawer--mid', !!f.narrow);
    const listDef = f.list && LISTS[f.list];
    let tools = '';
    if (listDef && listDef.attach) {
      const code = ro ? (step.row ? step.row[0] : d.kod) : '';
      const at = code ? attachOf(f.list, code) : null;
      const dis = code ? '' : ' disabled title="Kayıt kaydedildikten sonra dosya ve takip eklenebilir"';
      tools = `<div class="rp-tools">
        <button type="button" class="btn btn--sm" data-rp-act="openFiles"${dis}><svg class="ic ic--sm"><use href="#i-clip"/></svg>Dosyalar${at && at.files.length ? `<span class="rp-tools__count">${at.files.length}</span>` : ''}</button>
        <button type="button" class="btn btn--sm" data-rp-act="openFollow"${dis}><svg class="ic ic--sm"><use href="#i-message"/></svg>Takip Et${at && openFollows(at) ? `<span class="rp-tools__count">${openFollows(at)}</span>` : ''}</button>
      </div>`;
    }
    rpBody.innerHTML = tools +
      (f.head ? `<div class="rp-head">${rpCols(f.head, d, ro)}</div>` : '') +
      (tabs.length ? `<div class="rp-tabs" role="tablist">${tabs.map((t) => `<button type="button" role="tab" data-rp-tab="${t.id}" aria-selected="${t.id === step.tab}">${t.title}</button>`).join('')}</div>` : '') +
      f.tabs.map((t) => `<div class="rp-pane" data-pane="${t.id}"${t.title && t.id !== step.tab ? ' hidden' : ''}>${t.groups.map((g) =>
        (g.title ? `<div class="form__group">${g.title}</div>` : '') + rpCols(g.cols, d, ro)).join('')}</div>`).join('') +
      (f.extra ? f.extra(d, ro) : '');
    renderFoot();
    if (f.afterRender) f.afterRender(step);
    rpBody.scrollTop = 0;
    if (!ro && !rp.noFocus) setTimeout(() => { const first = rpBody.querySelector('input:not([readonly]):not([disabled])'); if (first) first.focus(); }, 220);
  }

  function renderFoot() {
    const step = rpStep();
    const nested = rp.steps.length > 1;
    $('#rpFoot').innerHTML = rp.confirm
      ? `<span class="rp-confirm">Kaydedilmemiş değişiklikler var.</span>
         <div class="drawer__acts"><button type="button" class="btn btn--sm" data-rp-act="stay">Düzenlemeye dön</button>
         <button type="button" class="btn btn--sm btn--danger-ghost" data-rp-act="discard">Kaydetmeden çık</button></div>`
      : step.mode === 'view'
        ? `<button type="button" class="btn btn--sm" data-rp-act="cancel">Kapat</button>
           <button type="button" class="btn btn--blue btn--sm" data-rp-act="pickView"><svg class="ic ic--sm"><use href="#i-check"/></svg>Bu kaydı seç</button>`
        : `<button type="button" class="btn btn--sm" data-rp-act="cancel">${nested ? '‹ Geri' : 'Vazgeç'}</button>
           <div class="drawer__acts">${nested ? '' : '<button type="button" class="btn btn--sm" data-rp-act="saveNew">Kaydet ve Yeni</button>'}
           <button type="button" class="btn btn--blue btn--sm" data-rp-act="save"><svg class="ic ic--sm"><use href="#i-check"/></svg>Kaydet ve Seç</button></div>`;
  }

  function collect() {
    const step = rpStep();
    if (FORMS[step.kind].tool) { keepTool(step); return step.data; }
    $$('[data-rf]', rpBody).forEach((el) => (step.data[el.dataset.rf] = el.type === 'checkbox' ? el.checked : el.value.trim()));
    const f = FORMS[step.kind];
    if (f.collectExtra) f.collectExtra(step.data);
    return step.data;
  }

  function openRecord(kind, { field, mode, term, row }) {
    if (state.drawerId) closeDrawer();
    const f = FORMS[kind];
    const fieldLabel = lookupLabel(field);
    let data = {};
    if (mode === 'view') {
      data = (f.records && f.records[row[0]]) || Object.fromEntries(f.tabs[0].groups[0].cols[0].map(([k], i) => [k, row[i] || '']));
      if (kind === 'isyeri' && !f.records[row[0]]) data = { kod: row[0], ad: row[1], vergiNo: row[2] };
    } else if (term) {
      const nameKey = f.nameKey || (kind === 'isyeri' ? 'ad' : 'vdAd');
      data[nameKey] = term;
    }
    if (mode !== 'view' && f.defaults) data = { ...JSON.parse(JSON.stringify(f.defaults)), ...data };
    if (data.taksitler) data = { ...data, taksitler: normTaksit(data.taksitler) };
    const step = { kind, mode, field, label: fieldLabel, data: { ...data }, tab: (f.tabs.find((t) => t.title) || f.tabs[0]).id, dirty: false, row };
    if (rp.steps.length && rpEl.contains(field)) {
      collect();
      rp.steps.push(step);
    } else {
      rp.steps = [step];
    }
    rpEl.hidden = false;
    requestAnimationFrame(() => rpEl.classList.add('is-open'));
    renderStep();
  }

  function closeRecord() {
    const first = rp.steps[0];
    rp.steps = [];
    rpEl.classList.remove('is-open');
    setTimeout(() => { if (!rp.steps.length) rpEl.hidden = true; }, 200);
    if (first && first.field) first.field.focus();
  }

  // Geri / kapat: kaydedilmemiş değişiklik varsa önce sor
  function rpBack(force) {
    const step = rpStep();
    if (!step) return;
    if (!force && step.dirty && step.mode !== 'view') { rp.confirm = true; return renderFoot(); }
    if (rp.steps.length > 1) {
      rp.steps.pop();
      rp.noFocus = true;
      renderStep();
      rp.noFocus = false;
      const back = step.field && step.field.id && $('#' + step.field.id);
      if (back) back.focus();
    } else closeRecord();
  }

  function finishWith(step, row) {
    if (rp.steps.length > 1) {
      rp.steps.pop();
      rp.noFocus = true;
      renderStep();
      rp.noFocus = false;
      const field = $('#' + step.field.id);
      if (field) { applyRow(field, row); collect(); rpStep().dirty = true; field.focus(); }
    } else {
      applyRow(step.field, row);
      closeRecord();
    }
  }

  function saveStep(andNew) {
    const step = rpStep();
    const f = FORMS[step.kind];
    const d = collect();
    const list = LISTS[f.list];
    const reqKeys = [...(f.head || []).flat(), ...f.tabs.flatMap((t) => t.groups.flatMap((g) => g.cols.flat()))].filter((x) => x[2] && x[2].req);
    const missing = reqKeys.filter(([k]) => !d[k]);
    $$('[data-rf]', rpBody).forEach((el) => el.classList.toggle('is-invalid', missing.some(([k]) => k === el.dataset.rf)));
    if (missing.length) {
      const k0 = missing[0][0];
      const pane = rpBody.querySelector(`#rp-${k0}`).closest('.rp-pane');
      if (pane && pane.hidden) switchTab(pane.dataset.pane);
      rpBody.querySelector(`#rp-${k0}`).focus();
      return toast('Zorunlu alanları doldurun: ' + missing.map((m) => m[1]).join(', '), 'error');
    }
    const bad = f.validate && f.validate(d);
    if (bad) return toast(bad, 'error');
    const row = f.row(d);
    if (list.rows.some((r) => r[0].toLocaleLowerCase('tr-TR') === row[0].toLocaleLowerCase('tr-TR'))) {
      const el = rpBody.querySelector('[data-rf]');
      el.classList.add('is-invalid'); el.focus();
      return toast('Bu kod zaten kayıtlı', 'error');
    }
    list.rows.push(row);
    if (f.records) f.records[row[0]] = JSON.parse(JSON.stringify(d));
    if (f.list === 'odemePlani' && window.TANIM) window.TANIM.ekle('odemePlan', { aktif: true, ...kayitPlan(d) });
    if (andNew) {
      step.data = f.defaults ? JSON.parse(JSON.stringify(f.defaults)) : {}; step.dirty = false; step.tab = (f.tabs.find((t) => t.title) || f.tabs[0]).id;
      renderStep();
      return toast(`${f.entity} kaydedildi: ${row[0]} · yeni kayıt açıldı`, 'success');
    }
    toast(`${f.entity} kaydedildi ve seçildi: ${row[0]}`, 'success');
    finishWith(step, row);
  }

  function switchTab(id) {
    rpStep().tab = id;
    $$('[data-rp-tab]', rpBody).forEach((b) => b.setAttribute('aria-selected', String(b.dataset.rpTab === id)));
    $$('.rp-pane', rpBody).forEach((p) => (p.hidden = p.dataset.pane !== id));
  }

  // Pembe alan: yazarken benzer kayıtları göster, mükerrer kaydı önle
  function showSimilar(input) {
    const box = rpBody.querySelector(`[data-similar="${input.dataset.rf}"]`);
    if (!box) return;
    const step = rpStep();
    const list = LISTS[FORMS[step.kind].list];
    const term = input.value.trim().toLocaleLowerCase('tr-TR');
    const hits = term.length < 2 ? [] : list.rows.filter((r) => [r[0], r[1]].some((v) => String(v).toLocaleLowerCase('tr-TR').includes(term))).slice(0, 4);
    box.hidden = !hits.length;
    box.innerHTML = hits.length ? `<div class="rp-similar__title">Benzer kayıtlar · aynı kaydı tekrar açmayın</div>` + hits.map((r, i) =>
      `<div class="rp-similar__row"><div><b>${esc(r[0])}</b><span>${esc(r[1])}</span></div><button type="button" class="link-btn" data-similar-pick="${list.rows.indexOf(r)}">Bunu seç</button></div>`).join('') : '';
  }

  rpEl.addEventListener('input', (e) => {
    const el = e.target;
    if (!el.dataset.rf) return;
    const step = rpStep();
    step.dirty = true;
    if (rp.confirm) { rp.confirm = false; renderFoot(); }
    if (el.hasAttribute('data-digits')) el.value = el.value.replace(/\D/g, '');
    if (el.hasAttribute('data-upper')) el.value = el.value.toLocaleUpperCase('tr-TR');
    el.classList.remove('is-invalid');
    const sw = el.type === 'date' && el.closest('.form__fields--auto')?.querySelector('input[type="checkbox"]');
    if (sw) sw.checked = !!el.value;
    if (el.classList.contains('input--pink')) showSimilar(el);
  });
  // Ödeme şekli (select) gibi alanlar ve taksit satırları için form kuralları
  ['input', 'change'].forEach((t) => rpEl.addEventListener(t, (e) => {
    const step = rpStep();
    if (!step) return;
    if (e.target.dataset.tk) step.dirty = true;
    const f = FORMS[step.kind];
    if (f.onInput && (e.target.dataset.rf || e.target.dataset.tk)) f.onInput(e.target);
  }));
  rpEl.addEventListener('click', (e) => {
    const t = e.target;
    if (t.closest('[data-rp-close]')) return rpBack();
    if (t.closest('#rpBack')) return rpBack();
    const tab = t.closest('[data-rp-tab]');
    if (tab) return switchTab(tab.dataset.rpTab);
    const pick = t.closest('[data-similar-pick]');
    if (pick) {
      const step = rpStep();
      const row = LISTS[FORMS[step.kind].list].rows[Number(pick.dataset.similarPick)];
      toast(`Mevcut kayıt seçildi: ${row[0]}`);
      return finishWith(step, row);
    }
    const act = t.closest('[data-rp-act]');
    if (!act) return;
    const a = act.dataset.rpAct;
    if (a === 'save') saveStep(false);
    else if (a === 'saveNew') saveStep(true);
    else if (a === 'cancel') rpBack();
    else if (a === 'stay') { rp.confirm = false; renderFoot(); }
    else if (a === 'discard') rpBack(true);
    else if (a === 'pickView') { const step = rpStep(); finishWith(step, step.row); }
    else if (['fileMode', 'fileAdd', 'fileDel', 'followAdd'].includes(a)) toolAction(a, act);
    else if (a === 'openFiles' || a === 'openFollow') {
      const step = rpStep();
      const f = FORMS[step.kind];
      const code = step.row ? step.row[0] : step.data.kod;
      const row = LISTS[f.list].rows.find((r) => r[0] === code);
      openTool(a === 'openFiles' ? 'files' : 'follow', { listKey: f.list, code, name: row ? row[1] : '', field: step.field, nest: true });
    }
    else if (a === 'genTaksit' || a === 'addTaksit' || a === 'delTaksit') {
      const d = collect();
      if (a === 'genTaksit') {
        const n = Math.max(1, Math.min(60, parseNum(rpBody.querySelector('#rp-taksitSay').value) || 1));
        redrawTaksit(genTaksit(n, parseNum(d.pesinat)));
      } else if (a === 'addTaksit') {
        const sum = krs(d.taksitler.reduce((x, t) => x + t.oran, 0));
        const next = d.taksitler.reduce((m, t) => Math.max(m, t.sira), 0) + 1;
        redrawTaksit([...d.taksitler, { sira: next, oran: Math.max(0, krs(100 - parseNum(d.pesinat) - sum)) }]);
      } else {
        const i = $$('tr[data-tk-row]', rpBody).indexOf(act.closest('tr'));
        d.taksitler.splice(i, 1);
        redrawTaksit(d.taksitler);
      }
    }
  });
  rpEl.addEventListener('change', (e) => {
    const step = rpStep();
    if (!step || step.mode !== 'tool') return;
    const t = e.target;
    if (t.id === 'tf-file') {
      keepTool(step);
      step.data.picked = [...t.files].map((f) => ({ name: f.name, size: f.size }));
      renderStep();
    } else if (t.id === 'tf-mailOn') {
      const m = tv('tf-mail');
      m.disabled = !t.checked;
      if (t.checked) { if (!m.value) { const u = LISTS.kullanici.rows.find((r) => r[1] === tv('tf-user').value); if (u) m.value = u[2]; } m.focus(); }
    } else if (t.id === 'tf-showDone') { keepTool(step); renderStep(); }
    else if (t.dataset.flDone != null) {
      const at = attachOf(step.target.listKey, step.target.code);
      at.follows[Number(t.dataset.flDone)].done = t.checked;
      keepTool(step);
      renderStep();
      toast(t.checked ? 'Takip tamamlandı' : 'Takip yeniden açıldı');
      if (window.__draftSave) window.__draftSave();
    }
  });
  rpEl.addEventListener('input', (e) => { if (e.target.id && e.target.id.startsWith('tf-')) e.target.classList.remove('is-invalid'); });
  rpEl.addEventListener('dragover', (e) => { const z = e.target.closest('[data-drop]'); if (z) { e.preventDefault(); z.classList.add('is-over'); } });
  rpEl.addEventListener('dragleave', (e) => { const z = e.target.closest('[data-drop]'); if (z) z.classList.remove('is-over'); });
  rpEl.addEventListener('drop', (e) => {
    const z = e.target.closest('[data-drop]');
    if (!z) return;
    e.preventDefault();
    const step = rpStep();
    keepTool(step);
    step.data.picked = [...e.dataTransfer.files].map((f) => ({ name: f.name, size: f.size }));
    renderStep();
  });

  rpEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && rpStep() && !['view', 'tool'].includes(rpStep().mode)) { e.preventDefault(); saveStep(false); }
  });


  /* =========================================================
     Taslak: form ve kalemler tarayıcıda otomatik saklanır,
     sayfa yenilenince aynı haliyle geri gelir.
     ========================================================= */
  const DRAFT_KEY = IRS ? 'girus.irsaliyeDraft.v1' : 'girus.faturaDraft.v1';
  const draftStatus = $('#draftStatus');
  let draftTimer = null;
  let draftLoading = false;
  let draftArmed = false;
  // Kayıtlı bir irsaliye açıkken taslak yazılmaz (yeni irsaliye taslağını ezmesin)
  let noDraft = /[?&](id|kopya|irsaliye|siparis)=/.test(location.search); // ilk açılıştaki hesaplamalar taslak yazmasın; kullanıcı bir şey değiştirince başlar

  const draftFields = () => $$('#page input[id], #page select[id], #page textarea[id]')
    .filter((el) => el.id !== 'lineSearch' && !el.closest('#linesBody') && el.type !== 'file');
  const hhmm = (t) => new Date(t).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });

  function saveDraft() {
    clearTimeout(draftTimer);
    if (draftLoading || noDraft) return;
    const fields = {};
    draftFields().forEach((el) => (fields[el.id] = el.type === 'checkbox' ? el.checked : el.value));
    const data = {
      savedAt: Date.now(),
      fields,
      lines: state.lines.map(({ selected, ...l }) => l),
      lists: { isyeri: LISTS.isyeri.rows, vergiDairesi: LISTS.vergiDairesi.rows, ozel: LISTS.ozel.rows, odemePlani: LISTS.odemePlani.rows },
      isyeriRecords: ISYERI_RECORDS,
      planRecords: PLAN_RECORDS,
      attach: ATTACH,
    };
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(data));
      showDraftStatus(data.savedAt);
    } catch (e) { /* depolama dolu / kapalı: sessizce geç */ }
  }
  function scheduleSave() {
    if (draftLoading || !draftArmed || noDraft) return;
    clearTimeout(draftTimer);
    draftTimer = setTimeout(saveDraft, 500);
  }
  window.__draftSave = scheduleSave;

  function showDraftStatus(t) {
    draftStatus.hidden = false;
    draftStatus.querySelector('span').textContent = `Taslak kaydedildi · ${hhmm(t)}`;
  }

  function applyFields(fields) {
    Object.entries(fields).forEach(([id, v]) => {
      const el = document.getElementById(id);
      if (!el || !el.closest('#page')) return;
      if (el.type === 'checkbox') el.checked = !!v; else el.value = v;
    });
  }

  function loadDraft() {
    let d = null;
    try { d = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null'); } catch (e) { d = null; }
    if (!d || !d.fields) return null;
    draftLoading = true;
    Object.entries(d.lists || {}).forEach(([k, rows]) => { if (LISTS[k] && !(k === 'odemePlani' && window.FINANS) && Array.isArray(rows)) LISTS[k].rows = rows; });
    Object.assign(ISYERI_RECORDS, d.isyeriRecords || {});
    if (!window.FINANS) Object.assign(PLAN_RECORDS, d.planRecords || {});
    Object.assign(ATTACH, d.attach || {});
    // eski taslaklarda Ödeme Planı listesi 3 kolonluydu
    LISTS.odemePlani.rows = LISTS.odemePlani.rows.map((r) => (r.length >= 5 ? r : (PLAN_RECORDS[r[0]] ? FORMS.odemePlani.row(PLAN_RECORDS[r[0]]) : [...r, '', ''])));
    applyFields(d.fields);
    // Hareket koduna bağlı kurallar (kapalı fatura alanları vb.) yeniden uygulanır, sonra kayıtlı değerler geri yazılır
    const hrow = LISTS.hareket.rows.find((r) => r[0] === $('#hareketKodu').value);
    if (hrow) AFTER_PICK.hareketKodu(hrow);
    applyFields(d.fields);
    state.lines = (d.lines || []).map((l) => ({ ...newLine(), ...l, selected: false }));
    nextId = state.lines.reduce((m, l) => Math.max(m, l.id + 1), nextId);
    applyCurrency();
    if ($('#adresAyni').checked) $('#adresAyni').dispatchEvent(new Event('change'));
    $$('textarea[data-counter], textarea[data-share], #descGrid input').forEach((el) => el.dispatchEvent(new Event('input', { bubbles: true })));
    draftLoading = false;
    return d.savedAt;
  }

  // Elle yazılan her değişiklik ve kalem işlemleri taslağı günceller
  ['input', 'change'].forEach((t) => $('#page').addEventListener(t, scheduleSave));
  $('#recordPanel').addEventListener('click', scheduleSave);

  $('#btnKayitBilgisi').addEventListener('click', () => {
    closeMenus();
    const at = draftStatus.hidden ? 'kaydedilmedi' : draftStatus.textContent.trim();
    toast(`${IRS ? 'İrsaliye' : 'Fatura'} ${docCode()} · Oluşturan: ${me()} · ${at}`);
  });

  $('#btnDraft').addEventListener('click', () => {
    saveDraft();
    toast('Taslak kaydedildi', 'success');
  });
  $('#btnNewInvoice').addEventListener('click', () => {
    closeMenus();
    if (!confirm(`Ekrandaki ${DOC_LBL} bilgileri ve kalemler silinip boş bir ${DOC_LBL} açılacak. Devam edilsin mi?`)) return;
    clearTimeout(draftTimer);
    try { localStorage.removeItem(DRAFT_KEY); } catch (e) { /* yoksay */ }
    draftLoading = true; // yeniden yüklemede eski taslak tekrar yazılmasın
    location.reload();
  });

  /* ---------- İrsaliye: listeden açılan kayıt, kaydet, faturaya dönüştür ---------- */
  const qs = new URLSearchParams(location.search);
  // Kayıtlı belge: irsaliye formunda IRSALIYE, fatura formunda FATURA kayıtları
  const STORE = IRS ? window.IRSALIYE : window.FATURA;
  const irsId = STORE ? +(qs.get('id') || qs.get('kopya')) : 0;
  const irsMode = !STORE ? '' : qs.get('kopya') ? 'kopya' : qs.get('mod') === 'incele' ? 'incele' : qs.get('id') ? 'duzelt' : 'yeni';
  let irsRec = null;

  // Kayıt, formun bütün alanlarını ve kalemlerin bütün ayrıntılarını (KDV durumu, iskonto, tevkifat…) taşır
  const formAl = () => { const f = {}; draftFields().forEach((el) => (f[el.id] = el.type === 'checkbox' ? el.checked : el.value)); return f; };
  const satirAl = () => state.lines.filter(doluMu).map(({ selected, id, ...l }) => ({ ...l, tutar: krs(lineNet(l)), ...(irsRec && irsRec.lines.some((x) => x.code === l.code && x.muh) ? { muh: true } : {}) }));
  // ?kopya=ID&ters: faturanın hareket kodundaki ters kodla iade faturası
  const tersMi = (r) => !IRS && irsMode === 'kopya' && qs.has('ters') && !!window.FATURA.kod(r.hareket).ters;
  function loadIrsaliye(r) {
    draftLoading = true;
    const D = STORE;
    const isyAdi = (LISTS.isyeri.rows.find((x) => x[0] === r.isyeri) || [])[1] || '';
    setVal('#isyeriKodu', r.isyeri); setVal('#isyeriAdi', isyAdi);
    setVal('#hareketKodu', r.hareket); setVal('#hareketAdi', D.HAREKET[r.hareket] || '');
    setVal('#hesapKodu', r.cari); setVal('#cariAdi', D.CARI[r.cari] || '');
    setVal('#sevkCari', r.cari); setVal('#eCariUnvan', D.CARI[r.cari] || '');
    if (tersMi(r)) { const h = window.FATURA.kod(r.hareket).ters; setVal('#hareketKodu', h); setVal('#hareketAdi', D.HAREKET[h] || ''); }
    if (irsMode === 'kopya') {
      setVal('#belgeTarihi', window.ORTAK.today()); setVal('#belgeNo', '');
    } else {
      setVal('#belgeTarihi', r.tarih); setVal('#belgeNo', r.no);
      setVal('#seri', r.no.slice(0, 3));
      setVal('#ettn', '5cf2984b-0e6f-475e-a2ba-' + String(r.id).padStart(12, '0'));
      if (IRS) {
        setVal('#belgeSaat', r.saat || '');
        setVal('#fiiliSevk', r.tarih); setVal('#fiiliSevkSaat', r.saat || '');
        setVal('#faturaDurumu', r.durum);
        $('#faturalandi').checked = r.durum === 'Faturalandı';
      } else {
        if (r.vade) { setVal('#vadeTarihi', r.vade); setVal('#vadeGun', Math.max(0, Math.round((new Date(r.vade) - new Date(r.tarih)) / 864e5))); }
        setVal('#kaynak', r.kaynak === 'Elle' ? 'Fatura' : r.kaynak || 'Fatura');
      }
    }
    if (!IRS) {
      // Şablondaki örnek cariye ait bilgiler ve varsayılan iskonto temizlenir
      ['#vergiNo', '#vergiDairesi', '#satisTemsilcisi', '#fAdres1', '#fVkn', '#sevkAdres1', '#eVergiDairesi', '#eVergiNo'].forEach((x) => setVal(x, ''));
      setVal('#isk1', ''); $('#isk1')?.dispatchEvent(new Event('change', { bubbles: true }));
      if (r.kur) setVal('#kur', fmtKur(r.kur));
    }
    setVal('#paraBirimi', r.para);
    if (r.form) {
      const f = { ...r.form };
      if (irsMode === 'kopya') ['belgeTarihi', 'belgeNo', 'seri', 'sira', 'gibNo', 'ettn', 'vadeTarihi', 'faturaDurumu', 'faturalandi', ...(tersMi(r) ? ['hareketKodu', 'hareketAdi', 'mEntegrasyon'] : [])].forEach((k) => delete f[k]);
      applyFields(f);
    }
    farkCiz();
    state.lines = r.lines.map(({ id, tutar, ...l }) => newLine({ ...l, currency: r.para, ...(tersMi(r) ? { refNo: r.no } : {}) }));
    // Daha önce iade edilen miktar düşülür
    if (tersMi(r)) { const kl = {}; state.lines.forEach((l) => { const kt = +l.carpan || 1; if (!(l.code in kl)) kl[l.code] = iadeKalan(r.no, l.code) ?? Infinity; const q = Math.min(l.qty * kt, kl[l.code]); kl[l.code] -= q; l.qty = q / kt; }); state.lines = state.lines.filter((l) => l.qty > 0); if (!state.lines.length) { state.lines.push(newLine()); setTimeout(() => toast(`${r.no} faturasının tamamı iade edilmiş`, 'error'), 300); } }
    applyCurrency();
    // Belgenin kendi kuru korunur; günlük kur yalnız yeni belgede gelir
    if (irsMode !== 'kopya' && r.para !== 'TRY' && r.kur) setVal('#kur', fmtKur(r.kur));
    const E = window.EBELGE, ed = $('#ebelgeDurum');
    if (E && ed && irsMode !== 'kopya') { const d = E.yon(r.hareket) === 'Alış' ? 'Hazır' : E.durum(IRS ? 'irsaliye' : 'fatura', r); let op = [...ed.options].find((x) => x.text === d); if (!op) { op = new Option(d, d); ed.add(op); } if (op) ed.value = op.value; }
    draftLoading = false;
  }
  const fmtKur = (n) => new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 6, maximumFractionDigits: 6 }).format(n);

  function nextNo(list) {
    if (window.TANIM && window.TANIM.numara) return window.TANIM.numara('İrsaliye', 'ZDI', $('#belgeTarihi').value, list.map((r) => r.no));
    const y = $('#belgeTarihi').value.slice(0, 4) || '2026';
    const max = list.filter((r) => r.no.startsWith('ZDI' + y)).reduce((m, r) => Math.max(m, +r.no.slice(7)), 0);
    return `ZDI${y}${String(max + 1).padStart(9, '0')}`;
  }

  function saveIrsaliye() {
    const D = window.IRSALIYE;
    const list = D.load();
    const no = $('#belgeNo').value.trim() || nextNo(list); if (!no) return toast('İrsaliye numara aralığı doldu. Belge Numara Tanım ekranından yeni aralık ekleyin', 'error');
    if (list.some((r) => r.no === no && (!irsRec || r.id !== irsRec.id))) {
      $('#belgeNo').classList.add('is-invalid');
      $('#t-fatura').click();
      return toast(`${no} numaralı irsaliye zaten var`, 'error');
    }
    const eskiL = irsRec ? irsRec.lines : [], sip = sipNo(), fz = sip && window.SIPARIS.sevkFazla(sip, eskiL, satirAl()); if (fz) return toast(fz, 'error');
    const rk = belgeRisk(); if (rk && rk.davranis === 'Engelle') return toast(`Kaydedilemez. ${rk.mesaj}`, 'error'); const su = stokUyar(); if (su.hata) return toast(su.hata, 'error');
    const rec = {
      ...(irsRec || { id: list.reduce((m, r) => Math.max(m, r.id), 0) + 1, durum: 'İrsaliye', ...(sip ? { siparis: sip } : {}) }),
      isyeri: $('#isyeriKodu').value.trim(), hareket: $('#hareketKodu').value.trim(), cari: $('#hesapKodu').value.trim(),
      tarih: $('#belgeTarihi').value, saat: $('#belgeSaat').value, no, para: $('#paraBirimi').value, kur: parseNum($('#kur').value) || 1,
      matrah: state.matrah, total: state.genel, form: formAl(), lines: satirAl(),
    };
    const i = list.findIndex((r) => r.id === rec.id);
    if (i >= 0) list[i] = rec; else list.push(rec);
    D.save(list);
    if (sip) window.SIPARIS.sevkFark(sip, eskiL, rec.lines);
    const isNew = !irsRec;
    irsRec = rec;
    noDraft = true;
    setVal('#belgeNo', no);
    clearTimeout(draftTimer);
    try { localStorage.removeItem(DRAFT_KEY); } catch (e) { /* yoksay */ }
    draftStatus.hidden = true;
    history.replaceState(null, '', `?id=${rec.id}`);
    setIrsHead('duzelt'); kartKur('duzelt');
    toast(`İrsaliye ${isNew ? 'kaydedildi' : 'güncellendi'} · ${no}${sip && isNew ? ` · ${sip} siparişine işlendi` : ''}${rk ? `. ${rk.mesaj}` : ''}${su.uyari ? `. ${su.uyari}` : ''}${vadeTatil()}`, rk || su.uyari ? 'error' : 'success');
    return rec.id;
  }

  /* ---------- Fatura kaydı (Fatura İşlemleri listesi) ---------- */
  function saveFatura() {
    const F = window.FATURA;
    if (!F) return toast('Fatura oluşturuldu · ' + $('#tGenel').textContent, 'success');
    const list = F.load();
    const hareket = $('#hareketKodu').value.trim();
    const tip = F.tipOf(hareket);
    const typed = $('#belgeNo').value.trim();
    if (typed && list.some((r) => r.no === typed && (!irsRec || r.id !== irsRec.id))) {
      $('#belgeNo').classList.add('is-invalid');
      $('#t-fatura').click();
      return toast(`${typed} numaralı fatura zaten var`, 'error');
    }
    const no = typed || (irsRec ? irsRec.no : F.nextNo(list, tip, $('#belgeTarihi').value || '2026')); if (!no) return toast('Satış faturası numara aralığı doldu. Belge Numara Tanım ekranından yeni aralık ekleyin', 'error');
    const en = kaynakIrs && window.IRSALIYE.faturaEngel(kaynakIrs, $('#belgeTarihi').value); if (en) { $('#belgeTarihi').classList.add('is-invalid'); return toast(en, 'error'); }
    const eskiL = irsRec ? irsRec.lines : [], sip = irsRec && irsRec.irs ? '' : sipNo(), fz = sip && window.SIPARIS.sevkFazla(sip, eskiL, satirAl()); if (fz) return toast(fz, 'error');
    const rk = belgeRisk(); if (rk && rk.davranis === 'Engelle') return toast(`Kaydedilemez. ${rk.mesaj}`, 'error'); const su = stokUyar(); if (su.hata) return toast(su.hata, 'error');
    const rec = {
      ...(irsRec || { id: F.nextId(list), durum: 'Taslak', ...(sip ? { siparis: sip } : {}) }),
      isyeri: $('#isyeriKodu').value.trim(), hareket, tip, cari: $('#hesapKodu').value.trim(),
      tarih: $('#belgeTarihi').value, vade: $('#vadeTarihi').value || $('#belgeTarihi').value, no,
      para: $('#paraBirimi').value, kurTip: $('#kurTipi') ? $('#kurTipi').value : '', kur: parseNum($('#kur').value) || 1,
      kaynak: kaynakIrs ? 'İrsaliye' : kaynakSip ? 'Sipariş' : irsRec ? irsRec.kaynak : 'Elle', irs: kaynakIrs ? kaynakIrs.no : irsRec ? irsRec.irs || '' : '',
      matrah: state.matrah, total: state.genel, form: formAl(), lines: satirAl(),
    };
    const i = list.findIndex((r) => r.id === rec.id);
    if (i >= 0) list[i] = rec; else list.push(rec);
    F.save(list);
    if (sip) window.SIPARIS.sevkFark(sip, eskiL, rec.lines);
    if (kaynakIrs && window.IRSALIYE) {
      const il = window.IRSALIYE.load();
      const x = il.find((r) => r.id === kaynakIrs.id);
      if (x) { x.durum = 'Faturalandı'; window.IRSALIYE.save(il); }
    }
    const isNew = !irsRec;
    irsRec = rec;
    noDraft = true;
    setVal('#belgeNo', no);
    clearTimeout(draftTimer);
    try { localStorage.removeItem(DRAFT_KEY); } catch (e) { /* yoksay */ }
    draftStatus.hidden = true;
    history.replaceState(null, '', `?id=${rec.id}`);
    setFatHead('duzelt'); kartKur('duzelt');
    toast(`Fatura ${isNew ? 'oluşturuldu' : 'güncellendi'} · ${no} · ${$('#tGenel').textContent}${kaynakIrs && isNew ? ` · ${kaynakIrs.no} faturalandı` : sip && isNew ? ` · ${sip} siparişine işlendi` : ''}${rk ? `. ${rk.mesaj}` : ''}${su.uyari ? `. ${su.uyari}` : ''}${vadeTatil()}`, rk || su.uyari ? 'error' : 'success');
    return rec.id;
  }

  // Fatura formu başlığı: liste bağlantısı, mod (yeni/düzelt/incele/kopya)
  function setFatHead(mode) {
    const F = window.FATURA;
    const crumbs = $$('.breadcrumb a');
    if (crumbs[1]) crumbs[1].href = 'fatura.html';
    let back = $('#btnListe');
    if (!back) {
      back = document.createElement('a');
      back.className = 'btn'; back.id = 'btnListe';
      back.innerHTML = '<svg class="ic"><use href="#i-list"/></svg>Listeye Dön';
      $('#btnCreate').before(back);
    }
    back.href = irsRec ? `fatura.html?sec=${irsRec.id}` : 'fatura.html';
    if ((kaynakIrs || kaynakSip) && !irsRec) return;
    const no = irsRec ? irsRec.no : '';
    const cur = $('.breadcrumb [aria-current]');
    if (cur) cur.textContent = mode === 'incele' ? 'İncele' : mode === 'duzelt' ? 'Düzelt' : 'Yeni Fatura';
    document.title = `${mode === 'yeni' || mode === 'kopya' ? 'Yeni Fatura' : `Fatura ${no}`} · girus`;
    $('.page-head h1').textContent = { yeni: 'Yeni Fatura', kopya: 'Yeni Fatura (kopya)', duzelt: `Fatura · ${no}`, incele: `Fatura · ${no}` }[mode];
    if (mode === 'kopya') $('.page-head p').textContent = 'Kalemler kopyalandı; belge numarası kaydedilince verilir.';
    if (mode === 'kopya' && qs.has('ters')) { const k0 = window.FATURA.load().find((x) => x.id === +qs.get('kopya')); if (k0) { $('.page-head h1').textContent = 'Yeni İade Faturası'; $('.page-head p').textContent = `${k0.no} faturasının kalemleri getirildi. İade edilmeyen satırları silin, miktarları düzeltin.`; } }
    else if (irsRec) $('.page-head p').textContent = `${(F && F.CARI[irsRec.cari]) || irsRec.cari} · ${irsRec.durum}${irsRec.irs ? ` · İrsaliye ${irsRec.irs}` : ''}`;
  }

  function setIrsHead(mode) {
    const D = window.IRSALIYE;
    const no = irsRec ? irsRec.no : '';
    $('#docTitle').textContent = { yeni: 'Yeni İrsaliye', kopya: 'Yeni İrsaliye (kopya)', duzelt: `İrsaliye · ${no}`, incele: `İrsaliye · ${no}` }[mode];
    $('#crumbCur').textContent = mode === 'incele' ? 'İncele' : mode === 'duzelt' ? 'Düzelt' : 'Yeni İrsaliye';
    if (kaynakSip && !irsRec) { $('#docTitle').textContent = 'İrsaliye Oluştur · Siparişten'; $('#docSub').textContent = `${kaynakSip.no} siparişinde kalan miktarlar getirildi. İstemediğiniz satırı silin ya da miktarı azaltın; kalanı siparişte bekler.`; }
    if (mode === 'kopya') $('#docSub').textContent = 'Kalemler kopyalandı; belge numarası kaydedilince verilir.';
    if (irsRec && (mode === 'duzelt' || mode === 'incele')) $('#docSub').textContent = `${D.CARI[irsRec.cari] || irsRec.cari} · ${irsRec.durum}`;
    $('#btnListe').href = irsRec ? `irsaliye.html?sec=${irsRec.id}` : 'irsaliye.html';
    const fb = $('#btnFaturaOlustur');
    const canInv = !!irsRec && irsRec.durum !== 'Faturalandı';
    fb.disabled = !canInv;
    fb.title = !irsRec ? 'Önce irsaliyeyi kaydedin' : canInv ? '' : 'İrsaliye faturalanmış';
  }

  /* ---------- Kart modu: İncele · Düzelt · Yeni · Kopya (js/kart-modu.js) ---------- */
  function kartKur(mod) {
    const E = window.EBELGE, tur = IRS ? 'irsaliye' : 'fatura', kilit = irsRec && E ? E.kilit(tur, irsRec) : '';
    const goster = irsRec && mod === 'duzelt' && kilit ? 'incele' : mod;
    // Verilmiş belge numarası ve e-Belge durumu elle değişmez (alışta numara satıcınındır, düzeltilebilir)
    const ed = $('#ebelgeDurum'); if (ed) { ed.disabled = true; ed.title = 'e-Belge gönderiminden otomatik gelir'; }
    if (irsRec && goster === 'duzelt' && E.yon(irsRec.hareket) === 'Satış') ['#belgeNo', '#seri', '#siraNo', '#sira', '#gibNo'].forEach((x) => { const e = $(x); if (e) { e.readOnly = true; e.title = 'Belge numarası kaydedildikten sonra değişmez'; } });
    // Yardım dokümanı: belge tarihi kayıttan sonra değişmez; faturada işyeri ve hesap da değişmez
    if (irsRec && goster === 'duzelt') ['#belgeTarihi', ...(IRS ? [] : ['#isyeriKodu', '#hesapKodu'])].forEach((x) => { const e = $(x), b = e.closest('.input-group'); e.readOnly = true; e.title = 'Kayıttan sonra değişmez'; if (b) $$('button', b).forEach((y) => { y.disabled = true; }); });
    if (goster === 'incele') $$('#page input, #page select, #page textarea, #page .input-group__btn').forEach((el) => { if (el.type === 'search') return; if (el.tagName === 'INPUT' && el.type !== 'checkbox') el.readOnly = true; else el.disabled = true; });
    window.KARTMODU.kur({
      mod: goster, ad: IRS ? 'İrsaliye' : 'Fatura', form: IRS ? 'irsaliye-giris.html' : 'index.html', liste: IRS ? 'irsaliye.html' : 'fatura.html',
      id: irsRec && irsRec.id, no: irsRec && irsRec.no, kilit, silinmez: kilit,
      idler: STORE ? STORE.load().sort((a, b) => b.tarih.localeCompare(a.tarih) || b.no.localeCompare(a.no)).map((r) => r.id) : [],
      ek: !IRS && irsRec && E.yon(irsRec.hareket) === 'Satış' && irsRec.durum !== 'İptal' && kilit ? { ad: 'İptal Et', ikon: 'x', git: `fatura-iptal.html?yeni&belge=${encodeURIComponent(irsRec.no)}` } : null,
      ek2: !IRS && irsRec && irsRec.durum !== 'İptal' && window.FATURA.kod(irsRec.hareket).ters && !farkMi(irsRec.hareket) ? { ad: 'İade Faturası Oluştur', ikon: 'receipt', git: `index.html?kopya=${irsRec.id}&ters` } : null,
      kaydet: belgeKaydet, taslak: !!restoredAt && !irsRec,
      vazgec: () => { clearTimeout(draftTimer); noDraft = true; if (!irsRec) try { localStorage.removeItem(DRAFT_KEY); } catch (e) { /* yoksay */ } },
      sil: () => STORE.sil(irsRec.id),
      silMetni: IRS ? 'İrsaliye kalıcı olarak silinir. Siparişten geldiyse miktarı siparişe geri döner.' : 'Fatura kalıcı olarak silinir. İrsaliyeden geldiyse irsaliyesi yeniden faturalanabilir, siparişten geldiyse miktarı siparişe geri döner.',
      imza: () => JSON.stringify([formAl(), state.lines.map(({ selected, id, ...l }) => l)]),
    });
  }

  let restoredAt = null;
  // Faturaya dönüştürme: index.html?irsaliye=ID → irsaliye bilgileriyle dolu yeni fatura
  const kaynakIrs = !IRS && qs.get('irsaliye') && window.IRSALIYE ? window.IRSALIYE.load().find((x) => x.id === +qs.get('irsaliye')) : null;
  const kaynakSip = !irsId && qs.get('siparis') && window.SIPARIS ? (qs.has('alis') ? window.ALISSIPARIS : window.SIPARIS).load().find((x) => x.id === +qs.get('siparis') && x.durum === 'Açık') : null;
  function sipNo() { return irsRec ? irsRec.siparis || '' : kaynakSip ? kaynakSip.no : ''; }
  // Yeni belge bugünün tarihiyle açılır
  if (!irsId) { const g = window.ORTAK.today(); setVal('#belgeTarihi', g); setVal('#fiiliSevk', g); if (vadeGun.value) syncVadeFromGun(); }
  if (kaynakIrs || kaynakSip) { const al = kaynakSip ? qs.has('alis') : window.EBELGE.yon(kaynakIrs.hareket) === 'Alış', h = IRS ? (al ? 'IRS-201' : 'IRS-101') : { 'IRS-105': 'FTS-105', 'IRS-205': 'FTA-204' }[kaynakIrs && kaynakIrs.hareket] || (al ? 'FTA-201' : 'FTS-101'); setVal('#hareketKodu', h); setVal('#hareketAdi', STORE.HAREKET[h]); }
  if (kaynakIrs) {
    LISTS.cari.rows = cariSatir();
    const r = kaynakIrs;
    draftLoading = true;
    setVal('#hesapKodu', r.cari); setVal('#cariAdi', window.IRSALIYE.CARI[r.cari] || '');
    setVal('#sevkCari', r.cari); setVal('#eCariUnvan', window.IRSALIYE.CARI[r.cari] || '');
    // Şablondaki örnek cariye ait bilgiler temizlenir
    ['#vergiNo', '#vergiDairesi', '#satisTemsilcisi', '#fAdres1', '#fVkn', '#sevkAdres1', '#eVergiDairesi', '#eVergiNo'].forEach((x) => setVal(x, ''));
    setVal('#paraBirimi', r.para);
    setVal('#kaynak', 'İrsaliye');
    // Belge iskontosu irsaliyeden gelir (örnek kayıtlarda yok); şablondaki varsayılan iskonto uygulanmaz
    setVal('#isk1', ''); $('#isk1').dispatchEvent(new Event('change', { bubbles: true }));
    // İrsaliyedeki iskonto, KDV, tevkifat, adres ve ödeme bilgileri faturaya taşınır
    const f0 = r.form || {}, TASI = ['isk1', 'isk2', 'isk3', 'iskAltKod', 'iskRate1', 'iskRate2', 'iskRate3', 'iskRateAlt', 'sevkCari', 'sevkAdresTipi', 'sevkAdres1', 'sevkAdres2', 'sevkAdres3', 'sevkUlke', 'sevkIl', 'sevkIlce', 'sevkPosta', 'fAdres1', 'fAdres2', 'fAdres3', 'fUlke', 'fIl', 'fIlce', 'fPosta', 'fVkn', 'vergiNo', 'vergiDairesi', 'satisTemsilcisi', 'teslimSekli', 'odemeSekli', 'nakliyeSekli', 'nakliyeci', 'yerelPara', 'vadeGun'];
    applyFields(Object.fromEntries(TASI.filter((k) => f0[k] !== undefined).map((k) => [k, f0[k]])));
    state.lines = r.lines.map(({ id, tutar, ...l }) => newLine({ ...l, currency: r.para, refNo: r.no }));
    cariDoldur(r.cari); applyCurrency(); if (vadeGun.value) syncVadeFromGun();
    // Kur seçeneği "Belge tarihindeki" ise irsaliyenin kuru kalır; öbürlerinde fatura tarihinin kuru gelir
    if (r.para !== 'TRY' && f0.kurSecenegi === 'Belge Tarihindeki Kur' && r.kur) { setVal('#kurTipi', ''); applyCurrency(); setVal('#kur', fmtKur(r.kur)); }
    draftLoading = false;
    $('.page-head h1').textContent = 'Fatura Oluştur · İrsaliyeden';
    $('.page-head p').textContent = `${r.no} numaralı irsaliyenin cari ve kalemleri getirildi. Faturayı oluşturunca irsaliye faturalandı olarak işaretlenir.`;
  }
  // Siparişten irsaliye ya da fatura: ?siparis=ID → siparişte kalan miktarlarla dolu yeni belge
  if (kaynakSip) {
    const r = kaynakSip, SP = window.SIPARIS, C = window.IRSALIYE.CARI, K = { 20: 'KDV20', 10: 'KDV10', 1: 'KDV01', 0: 'KDV00' };
    draftLoading = true;
    setVal('#hesapKodu', r.cari); setVal('#cariAdi', C[r.cari] || ''); setVal('#sevkCari', r.cari); setVal('#eCariUnvan', C[r.cari] || '');
    ['#vergiNo', '#vergiDairesi', '#satisTemsilcisi', '#fAdres1', '#fVkn', '#sevkAdres1', '#eVergiDairesi', '#eVergiNo'].forEach((x) => setVal(x, ''));
    if (r.sevkAdres) r.sevkAdres.forEach((a, i) => setVal(`#sevkAdres${i + 1}`, a));
    setVal('#paraBirimi', r.para); setVal('#kaynak', 'Sipariş');
    setVal('#isk1', ''); if ($('#isk1')) $('#isk1').dispatchEvent(new Event('change', { bubbles: true }));
    // Sipariş iskontoları satır iskontosunda toplanır
    const isk = (l) => Math.round((1 - (SP.birimNet(r, l) / (l.price / (r.kdvDahil ? 1 + SP.kdvOr(l) / 100 : 1)) || 0)) * 1e8) / 1e6;
    state.lines = r.lines.filter((l) => SP.kalan(l) > 0).map((l) => newLine({ code: l.code, name: l.name, depot: l.depot || r.depo || 'DP001', unit: l.unit, qty: SP.kalan(l), price: l.price, disc: l.price ? isk(l) : 0, vatMode: r.kdvDahil ? 'Dahil' : 'Hariç', vatCode: K[SP.kdvOr(l)] || 'KDV20', currency: r.para, refNo: r.no, soNo: r.no, ...(l.carpan ? { carpan: l.carpan } : {}), ...(l.iskYok ? { iskYok: true } : {}), ...(l.muh ? { type: 'Hizmet' } : {}) }));
    applyCurrency();
    cariDoldur(r.cari); if (r.temsilci) setVal('#satisTemsilcisi', r.temsilci);
    if (r.para !== 'TRY' && r.kurSec === 'siparis') { setVal('#kurTipi', ''); applyCurrency(); setVal('#kur', fmtKur(r.kur)); }
    const sp = !IRS && r.odemePlan && planOf(r.odemePlan), sg = sp && window.FINANS.planVadeler(kayitPlan(sp), r.tarih).pop().gun;
    if (sp && +sg === +r.vade) odemePlani.value = r.odemePlan;
    else if (!IRS && r.vade != null) { setVal('#vadeGun', r.vade); $('#vadeGun').dispatchEvent(new Event('input', { bubbles: true })); $('#vadeGun').dispatchEvent(new Event('change', { bubbles: true })); }
    draftLoading = false;
    if (!IRS) {
      $('.page-head h1').textContent = 'Fatura Oluştur · Siparişten';
      $('.page-head p').textContent = `${r.no} siparişinde kalan miktarlar getirildi. İstemediğiniz satırı silin ya da miktarı azaltın; kalanı siparişte bekler.`;
    }
  }
  if (STORE && irsId && !kaynakIrs) {
    const r = STORE.load().find((x) => x.id === irsId);
    if (r) {
      loadIrsaliye(r);
      if (irsMode !== 'kopya') irsRec = r;
    } else {
      toast(`${IRS ? 'İrsaliye' : 'Fatura'} bulunamadı; yeni ${DOC_LBL} açıldı`, 'error');
    }
  } else if (!kaynakIrs && !kaynakSip) {
    restoredAt = loadDraft();
  }
  if (!IRS && STORE) setFatHead(irsRec ? irsMode : irsMode === 'kopya' ? 'kopya' : 'yeni');
  if (IRS) {
    setIrsHead(irsRec ? irsMode : irsMode === 'kopya' ? 'kopya' : 'yeni');
    $('#btnFaturaOlustur').addEventListener('click', () => {
      closeMenus();
      if (irsRec) location.href = `index.html?irsaliye=${irsRec.id}`;
    });
  }

  autoCols();
  odemePlaniReady = true;
  renderLines();
  applyPlan();
  if (restoredAt) {
    showDraftStatus(restoredAt);
    toast(`Taslak geri yüklendi · ${hhmm(restoredAt)}`);
  }
  kartKur(irsRec ? irsMode : irsMode === 'kopya' ? 'kopya' : 'yeni');
  draftArmed = true;
  syncDocTools();

  /* Sabit sekmeler ve tutar kartı üst barın gerçek yüksekliğine göre durur
     (dar ekranda üst bar iki satıra iner). */
  const topbar = $('.topbar'), tabsBar = $('.tabs');
  const syncStickyOffsets = () => {
    const root = document.documentElement.style;
    if (topbar) root.setProperty('--topbar-h', topbar.offsetHeight + 'px');
    if (tabsBar) root.setProperty('--tabs-h', tabsBar.offsetHeight + 'px');
  };
  syncStickyOffsets();
  if (window.ResizeObserver) {
    const ro = new ResizeObserver(syncStickyOffsets);
    if (topbar) ro.observe(topbar);
    if (tabsBar) ro.observe(tabsBar);
  }
  if (window.TANIM && window.TANIM.zorunluIsaret) { window.TANIM.zorunluIsaret(IRS ? 'İrsaliye' : 'Fatura'); window.TANIM.yetkiUygula(IRS ? 'İrsaliye' : 'Fatura'); }
})();
