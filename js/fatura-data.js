/* =========================================================
   girus · Fatura örnek kayıtları
   Fatura listesi (fatura.html), fatura formu (index.html) ve
   Toplu Faturalandırma aynı kayıtları kullanır; kaydedilen fatura tarayıcıda saklanır.
   Cari adları js/irsaliye-data.js'ten gelir (önce o yüklenir).
   ========================================================= */
(() => {
  const KEY = 'girus.faturaList.v1';
  const K1 = { code: 'KOL-00000000001', name: 'Altın Kaplama Çelik Zirkon Minimal Kolye 40cm', unit: 'Adet', depot: 'DP001', price: 200 };
  const K2 = { code: 'KOL-00000000002', name: 'Altın Kaplama Çelik Zirkon Minimal Küpe', unit: 'Adet', depot: 'DP001', price: 200 };
  const B1 = { code: 'BLZ-002', name: 'Çelik Bileklik', unit: 'Adet', depot: 'DP002', price: 145 };
  const Y1 = { code: 'YZK-010', name: 'Taşlı Yüzük', unit: 'Adet', depot: 'DP002', price: 320 };
  const U1 = { code: 'KUP-005', name: 'Gümüş Halka Küpe', unit: 'Çift', depot: 'DP001', price: 180 };
  const S1 = { code: 'SET-001', name: 'Kolye-Küpe Hediye Seti', unit: 'Set', depot: 'DP001', price: 540 };
  const H1 = { code: 'HLH-012', name: 'İnce Zincir Halhal', unit: 'Adet', depot: 'DP002', price: 110 };
  const R1 = { code: 'BRS-003', name: 'İncili Broş', unit: 'Adet', depot: 'DP002', price: 95 };
  const NK = { code: '760 01 001', name: 'Nakliye Gideri Yansıtma', unit: 'Adet', depot: '', price: 350, muh: true };
  const ln = (base, qty, over = {}) => ({ ...base, qty, ...over });
  const addDays = (iso, d) => { const t = new Date(iso + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + d); return t.toISOString().slice(0, 10); };
  const F = (o) => ({ isyeri: 'ZDTEST', hareket: 'FTS-101', tip: 'Satış', cari: '120 1 001', para: 'TRY', kurTip: 'Döviz Satış', kur: 1, kaynak: 'İrsaliye', irs: '', vadeGun: 30, durum: 'Onaylandı', ...o, vade: o.vade || addDays(o.tarih, o.vadeGun ?? 30) });
  const EUR = { para: 'EUR', kur: 38.6215, kurTip: 'Döviz Satış' }, USD = { para: 'USD', kur: 35.1840, kurTip: 'Döviz Satış' };

  const SEED = [
    F({ id: 52041, tarih: '2026-12-27', no: 'FTS2026000000118', cari: '120 1 004', kaynak: 'Sipariş', durum: 'Taslak', lines: [ln(H1, 40), ln(R1, 40), ln(NK, 1)] }),
    F({ id: 52040, tarih: '2026-12-24', no: 'FTS2026000000117', cari: '120 1 003', irs: 'ZDI2026000000027', lines: [ln(K1, 18), ln(S1, 8)] }),
    F({ id: 52039, tarih: '2026-12-23', no: 'FTS2026000000116', cari: '120 1 006', irs: 'ZDI2026000000033', vadeGun: 45, lines: [ln(S1, 20)] }),
    F({ id: 52038, tarih: '2026-12-22', no: 'FTA2026000000041', hareket: 'FTA-201', tip: 'Alış', cari: '320 1 002', irs: 'ZDI2026000000028', vadeGun: 60, lines: [ln(R1, 400, { price: 38 })] }),
    F({ id: 52037, tarih: '2026-12-19', no: 'FTS2026000000115', cari: '120 2 001', ...EUR, irs: 'ZDI2026000000030', vadeGun: 60, durum: 'Gönderildi', lines: [ln(S1, 60, { price: 14.2 })] }),
    F({ id: 52036, tarih: '2026-12-16', no: 'FTS2026000000114', cari: '120 1 005', irs: 'ZDI2026000000032', lines: [ln(K1, 25), ln(K2, 25)] }),
    F({ id: 52035, tarih: '2026-12-15', no: 'FTS2026000000113', cari: '120 1 010', irs: 'ZDI2026000000029', lines: [ln(U1, 35), ln(Y1, 10)] }),
    F({ id: 52034, tarih: '2026-12-12', no: 'FTS2026000000112', hareket: 'FTS-110', cari: '120 1 002', kaynak: 'Elle', vadeGun: 0, lines: [ln(Y1, 6), ln(B1, 10)] }),
    F({ id: 52033, tarih: '2026-12-11', no: 'FTS2026000000111', cari: '120 1 001', irs: 'ZDI2026000000031', lines: [ln(B1, 40), ln(H1, 30)] }),
    F({ id: 52032, tarih: '2026-12-09', no: 'FTS2026000000110', hareket: 'FTS-102', cari: '120 3 001', ...USD, kaynak: 'Sipariş', vadeGun: 30, durum: 'Gönderildi', lines: [ln(K2, 120, { price: 4.9 })] }),
    F({ id: 52031, tarih: '2026-12-05', no: 'FTS2026000000109', cari: '120 1 004', kaynak: 'Sipariş', lines: [ln(H1, 80), ln(NK, 1)] }),
    F({ id: 52030, tarih: '2026-12-03', no: 'FTA2026000000040', hareket: 'FTA-201', tip: 'Alış', cari: '320 1 001', kaynak: 'Elle', vadeGun: 60, lines: [ln(K1, 200, { price: 120 }), ln(K2, 150, { price: 118 })] }),
    F({ id: 52029, tarih: '2026-12-01', no: 'FTS2026000000108', cari: '120 1 002', irs: 'ZDI2026000000025', lines: [ln(K2, 14), ln(B1, 14)] }),
    F({ id: 52028, tarih: '2026-11-27', no: 'FTS2026000000107', hareket: 'FTS-104', cari: '120 2 001', ...EUR, kaynak: 'Elle', vadeGun: 30, lines: [ln(NK, 1, { name: 'Kur Farkı', price: 86.4 })] }),
    F({ id: 52027, tarih: '2026-11-24', no: 'FTS2026000000106', cari: '120 1 003', kaynak: 'Sipariş', durum: 'İptal', lines: [ln(Y1, 20)] }),
    F({ id: 52026, tarih: '2026-11-20', no: 'FTS2026000000105', cari: '120 1 006', kaynak: 'Sipariş', lines: [ln(K1, 30), ln(R1, 30)] }),
    F({ id: 52025, tarih: '2026-11-18', no: 'FTS2026000000104', cari: '120 1 010', lines: [ln(S1, 15), ln(U1, 20)] }),
    F({ id: 52024, tarih: '2026-11-14', no: 'FTS2026000000103', cari: '120 1 005', kaynak: 'Elle', lines: [ln(B1, 25)] }),
  ];

  const HAREKET = {
    'FTS-101': 'Satış Faturası', 'FTS-101-01': 'Satış Faturası (İhracat Kayıtlı)', 'FTS-101-02': 'İhracat Faturası', 'FTS-101-03': 'Bedelsiz Satış Faturası', 'FTS-102': 'İnternet Satış Faturası',
    'FTS-103': 'Satış Vade Farkı', 'FTS-104': 'Satış Kur Farkı', 'FTS-105': 'Satış İade Faturası', 'FTS-106': 'Satış Fiyat Farkı', 'FTS-107': 'Perakende Satış Faturası', 'FTS-110': 'Kapalı Satış Faturası (Kasa)',
    'FTA-201': 'Alış Faturası', 'FTA-202': 'Kapalı Alış Faturası (Banka)', 'FTA-203': 'Gider Pusulası', 'FTA-204': 'Alış İade Faturası', 'FTA-206': 'Alış Fiyat Farkı',
  };
  const tipOf = (hareket) => (String(hareket).startsWith('FTA') ? 'Alış' : 'Satış');
  // İade faturaları stoğu ve cariyi ters yönde etkiler; toplamlarda eksi görünür
  // Alt kodlar (ör. FTS-105-01) da iadedir
  const iade = (hareket) => /^(FTS-105|FTA-204)(-|$)/.test(hareket);
  // Hareket kodu tanımı: fatura tipi, ters kod, bedelsiz. Tanımda boşsa kodun kendi varsayılanı
  const FTIP = { 'FTS-101-01': 'İhraç Kayıtlı', 'FTS-101-02': 'İhracat', 'FTS-103': 'Vade Farkı', 'FTS-104': 'Kur Farkı', 'FTS-106': 'Fiyat Farkı', 'FTA-206': 'Fiyat Farkı' };
  function kod(h) {
    const T = window.TANIM, r = (T && T.load('hareketKod').find((x) => x.modul === 'Fatura' && x.kod === h)) || {}, ftip = r.ftip || FTIP[h] || FTIP[String(h).slice(0, 7)] || 'Normal';
    return { ftip, fark: /Farkı$/.test(ftip), bedelsiz: r.bedelsiz ?? h === 'FTS-101-03', stoksuz: r.stoksuz ?? ftip === 'İthalat', ters: iade(h) ? '' : r.ters || (tipOf(h) === 'Alış' ? 'FTA-204' : 'FTS-105') };
  }
  const CARI = (window.IRSALIYE && window.IRSALIYE.CARI) || {};
  const KDV = 0.2;

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (Array.isArray(saved)) return saved;
    } catch (e) { /* yoksay */ }
    return SEED.map((r) => ({ ...r, lines: r.lines.map((l) => ({ ...l })) }));
  }
  function save(list) {
    try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) { /* yoksay */ }
  }
  // Formdan kaydedilen faturada matrah hazırdır (iskonto, KDV dahil fiyat düşülmüş)
  const net = (r) => (iade(r.hareket) ? -1 : 1) * (r.matrah != null ? r.matrah : r.lines.reduce((s, l) => s + (l.mal || l.qty * l.price), 0));
  // Siler; irsaliyeden geldiyse irsaliyesi yeniden faturalanabilir olur
  function sil(id) {
    const l = load(), r = l.find((x) => x.id === id); if (!r) return; save(l.filter((x) => x.id !== id));
    const I = window.IRSALIYE; if (r.irs && I) { const n = String(r.irs).split(/,\s*/), il = I.load(); il.forEach((x) => { if (n.includes(x.no)) x.durum = 'İrsaliye'; }); I.save(il); }
    // Doğrudan siparişten kesildiyse miktar siparişe geri döner
    if (r.siparis && !r.irs && window.SIPARIS && window.SIPARIS.sevkFark) window.SIPARIS.sevkFark(r.siparis, r.lines, []);
  }
  const total = (r) => (r.total != null ? (iade(r.hareket) ? -r.total : r.total) : net(r) * (1 + KDV));
  // Sıradaki fatura numarası: FTS/FTA + yıl + 9 hane
  function nextNo(list, tip, year) {
    const T = window.TANIM; if (tip !== 'Alış' && T && T.numara) { const t = window.ORTAK.today(); return T.numara('Satış Faturası', 'FTS', String(year).length > 4 ? year : t.startsWith(year) ? t : `${year}-12-31`, list.map((r) => r.no)); }
    const pre = (tip === 'Alış' ? 'FTA' : 'FTS') + String(year).slice(0, 4);
    const max = list.filter((r) => r.no.startsWith(pre)).reduce((m, r) => Math.max(m, +r.no.slice(7) || 0), 0);
    return `${pre}${String(max + 1).padStart(9, '0')}`;
  }
  // KDV tevkifat kodları ve oranları
  const TEVK = [
    { code: '', label: '—', a: 0, b: 1 },
    { code: '601', label: '601 · Yapım işleri (4/10)', a: 4, b: 10 },
    { code: '602', label: '602 · Etüt, proje, danışmanlık (9/10)', a: 9, b: 10 },
    { code: '603', label: '603 · Bakım onarım (7/10)', a: 7, b: 10 },
    { code: '604', label: '604 · Yemek servis (5/10)', a: 5, b: 10 },
    { code: '624', label: '624 · Yük taşımacılığı (2/10)', a: 2, b: 10 },
  ];
  /* Satır bazında matrah, KDV ve tevkifat (belge parasında, artı işaretli). Belge iskontosu satırlara orantılı dağılır;
     kuruş farkı son satıra kalır. Tevkifat: satırdaki kod, yoksa Genel Bilgiler'deki belge oranı */
  function kdvSatir(r) {
    const y2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100, L = r.lines.filter((l) => l.qty || l.mal), w = (l) => Math.abs(l.tutar ?? (l.mal || l.qty * l.price) * (1 - (l.disc || 0) / 100)), T = L.reduce((s, l) => s + w(l), 0), M = Math.abs(net(r)), bo = String((r.form || {}).tevkifatOrani || '').match(/^\s*(\d+)\s*\/\s*(\d+)\s*$/), satirda = L.some((l) => l.tevkifat); let kal = M;
    const O1 = L.map((l, i) => { const oran = l.vatCode ? +String(l.vatCode).replace(/\D/g, '') : l.kdv != null ? +l.kdv : KDV * 100, m = i === L.length - 1 ? y2(kal) : y2(T ? (M * w(l)) / T : 0); kal -= m; const kdv = y2((m * oran) / 100), t = TEVK.find((x) => l.tevkifat && x.code === l.tevkifat), p = t ? t.a / t.b : !satirda && bo && +bo[2] ? Math.min(1, bo[1] / bo[2]) : 0; return { l, code: l.code, name: l.name, oran, matrah: m, kdv, tevk: y2(kdv * p), tevkAd: p ? (t ? t.label : `Belge oranı (${bo[1]}/${bo[2]})`) : '' }; });
    // Eski kayıtta KDV toplamı satırlarla tutmuyorsa fark KDV'li son satıra yazılır
    const yuv = +String((r.form || {}).yuvarlatma || '0').replace(/\./g, '').replace(',', '.') || 0, f = y2(Math.abs(total(r)) - M - yuv - O1.reduce((s, x) => s + x.kdv - x.tevk, 0)), son = O1.filter((x) => x.oran).pop(); if (f && Math.abs(f) < 1 && son) son.kdv = y2(son.kdv + f); return O1;
  }
  const nextId = (list) => list.reduce((m, r) => Math.max(m, r.id), 0) + 1;
  // Yeni faturayı listeye ekler (form ve Toplu Faturalandırma kullanır)
  function add(rec) {
    const list = load();
    const r = { isyeri: 'ZDTEST', kurTip: 'Döviz Satış', kur: 1, durum: 'Taslak', ...rec };
    r.id = r.id || nextId(list);
    r.no = r.no || nextNo(list, r.tip || tipOf(r.hareket), (r.tarih || '2026').slice(0, 4));
    const i = list.findIndex((x) => x.id === r.id);
    if (i >= 0) list[i] = r; else list.push(r);
    save(list);
    return r;
  }

  window.FATURA = { sil, load, save, add, net, total, nextNo, nextId, tipOf, iade, kod, TEVK, kdvSatir, HAREKET, CARI, KDV, KEY };
})();
