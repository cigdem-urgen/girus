/* =========================================================
   girus · Stok ortak verisi
   Stok kartları (js/e-belge-data.js STOK) + depo açılışları. Stok miktarı,
   açılış ile irsaliye ve irsaliyesiz fatura hareketlerinden hesaplanır.
   ========================================================= */
(() => {
  // Stok, bakiye ve muhasebe hesabı veri yetkisinden etkilenmez: süzülmemiş kayıtlar okunur
  const tam = (D) => (D._tam || D.load)();
  const E = window.EBELGE, F = window.FATURA, I = window.IRSALIYE, SP = window.SIPARIS;
  const T = window.TANIM;
  // Kategori, en az ve en çok stok
  const EK = { 'KOL-00000000001': ['Kolye', 60, 1500], 'KOL-00000000002': ['Küpe', 60, 1500], 'BLZ-002': ['Bileklik', 80, 1200], 'YZK-010': ['Yüzük', 40, 600], 'KUP-005': ['Küpe', 60, 900], 'SET-001': ['Set', 50, 500], 'HLH-012': ['Halhal', 100, 900], 'BRS-003': ['Broş', 80, 900] };
  T.SEED.stok = E.STOK.map((s, i) => ({ id: i + 1, kod: s.v, ad: s.n, unit: s.unit, maliyet: s.maliyet, kategori: EK[s.v][0], emniyet: EK[s.v][1], max: EK[s.v][2], marka: 'GİRUS', model: '', tip: s.v.startsWith('SET') ? 'MM' : 'TM', tedarik: s.v.startsWith('SET') ? 'URT' : 'SAT', fiyatGrup: 'STANDART', vadeGrup: 'STD', ambalaj: '', kdv: '20', gtip: '', ent: '153 01 001', oz1: s.v.startsWith('SET') ? 'SET' : 'TEK', aktif: true, barkodlar: [{ kod: T.uret('869000000', i + 1), birim: s.unit, carpan: 1 }], ...({ 'KOL-00000000001': { birimler: [{ birim: 'Koli', miktar: 48 }], netAg: 6, dara: 2, en: 6, boy: 6, yuk: 3 }, 'HLH-012': { satFazla: 10, satEksik: 5 }, 'YZK-010': { satMin: 5 } }[s.v] || {}) }));
  // Müstahsil makbuzuyla alınan zirai ürünler de stok kartıdır. Daha önce kaydedilmiş listede yoksa bir kez eklenir
  if (window.MUSTAHSIL) {
    const ZK = (n0) => window.MUSTAHSIL.URUN.map((s, i) => ({ id: n0 + i + 1, kod: s.v, ad: s.n, unit: s.unit, maliyet: s.price, kategori: 'Zirai Ürün', emniyet: 0, max: 0, marka: '', model: '', tip: 'TM', tedarik: 'SAT', fiyatGrup: 'STANDART', vadeGrup: 'STD', ambalaj: '', kdv: '1', gtip: '', ent: '153 01 001', oz1: 'TEK', aktif: true, barkodlar: [{ kod: T.uret('869000000', 101 + i), birim: s.unit, carpan: 1 }] }));
    T.SEED.stok.push(...ZK(T.SEED.stok.length)); const Z0 = 'girus.zirai.v1', O1 = window.ORTAK;
    if (!O1.read(Z0, 0)) {
      const l = T.load('stok'), e = ZK(l.reduce((m, x) => Math.max(m, x.id), 0)).filter((x) => !l.some((y) => y.kod === x.kod)); if (e.length) T.save('stok', [...l, ...e]);
      const d = T.load('depo'); if (!d.some((x) => x.kod === 'DP003')) T.save('depo', [...d, { id: d.reduce((m, x) => Math.max(m, x.id), 0) + 1, aktif: true, kod: 'DP003', ad: 'Hammadde Depo', isyeri: 'ZDTEST', negatif: 'Uyar' }]);
      O1.write(Z0, 1);
    }
  }
  // Kartlar tek dizidir; tanım ekranında kaydedilince yerinde tazelenir
  const KART = [], KATEGORI = [], SECIM = [];
  function kartTazele() {
    const l = T.load('stok').map((r) => ({ ...r, v: r.kod, n: r.ad, barkod: (r.barkodlar && r.barkodlar[0] || {}).kod || '' })); KART.splice(0, KART.length, ...l); SECIM.splice(0, SECIM.length, ...l.filter((k) => k.aktif)); KATEGORI.splice(0, KATEGORI.length, ...new Set(l.map((k) => k.kategori).filter(Boolean))); E.STOK.splice(0, E.STOK.length, ...l);
    E.DEPOLAR.splice(0, E.DEPOLAR.length, ...T.load('depo').filter((d) => d.aktif).map((d) => ({ v: d.kod, n: d.ad })));
  }
  kartTazele();
  // Depo + stok bazında en az / en çok miktar ve eksiye düşme kuralı
  const depoStok = () => O().read('girus.depoStok', {}), negatif = (code, depo) => { const gp = T.param && T.param('stok.eksi'); if (gp && gp !== 'Depo tanımındaki gibi') return gp === 'Kontrol etme' ? 'İzin ver' : gp; const x = (depoStok()[`${code}|${depo}`] || {}).negatif; const iy = (T.load('isyeriStok').find((r) => r.aktif !== false && r.stok === code) || {}).negatif; return x && x !== 'Depodaki gibi' ? x : iy && iy !== 'Depodaki gibi' ? iy : (T.load('depo').find((d) => d.kod === depo) || {}).negatif || 'Uyar'; };
  /* Birim çevrimi: 1 birimin içindeki stok takip birimi miktarı. Önce stok kartı, sonra Birim Tanım'daki temel birim; çevrilemiyorsa 0 */
  function birimKat(code, unit) {
    const k = KART.find((x) => x.v === code); if (!k || !unit || unit === k.unit) return 1;
    const b = (k.birimler || []).find((x) => x.birim === unit); if (b) return +b.miktar || 1;
    const B = T.load('birim'), a = B.find((x) => x.kod === unit), c = B.find((x) => x.kod === k.unit); return a && c && a.tip === c.tip && +a.temel && +c.temel ? a.temel / c.temel : 0;
  }
  const birimler = (code) => { const k = KART.find((x) => x.v === code); return k ? [...new Set([k.unit, ...(k.birimler || []).map((x) => x.birim), ...T.load('birim').filter((b) => b.aktif !== false && +b.temel && birimKat(code, b.kod)).map((b) => b.kod)])] : []; };
  // Stok kartındaki alış / satış kuralları. qty stok takip birimindedir; uygunsa boş döner
  function kural(code, yon, qty) {
    const k = KART.find((x) => x.v === code); if (!k) return ''; const s = yon === 'Satış', o = s ? 'sat' : 'al', iy = T.load('isyeriStok').find((r) => r.aktif !== false && r.stok === code) || {}, n = (v) => new Intl.NumberFormat('tr-TR').format(v);
    if (k[`${o}Yok`] || iy[`${o}Yok`]) return `${k.n} ${s ? 'satışa' : 'alışa'} kapalı`;
    if (qty !== undefined && +k[`${o}Min`] && qty < +k[`${o}Min`]) return `${k.n}: en az ${n(k[`${o}Min`])} ${k.unit} sipariş edilir`;
    if (qty !== undefined && +k[`${o}Max`] && qty > +k[`${o}Max`]) return `${k.n}: en çok ${n(k[`${o}Max`])} ${k.unit} sipariş edilir`; return '';
  }
  // [stok, depo, miktar]: yıl başı devri
  const ACILIS = [['KOL-00000000001', 'DP001', 620], ['KOL-00000000002', 'DP001', 540], ['BLZ-002', 'DP001', 40], ['BLZ-002', 'DP002', 180], ['YZK-010', 'DP002', 260], ['KUP-005', 'DP001', 410], ['SET-001', 'DP001', 240], ['HLH-012', 'DP002', 150], ['BRS-003', 'DP002', 90], ['BRS-003', 'DP001', 0], ['KOL-00000000001', 'DP002', 60]];
  const giris = (h) => /^(IRS-201|IRS-105|FTS-105)/.test(h) || (h.startsWith('FTA') && !h.startsWith('FTA-204'));
  // Tarih sırasında bütün hareketler; irsaliyeli fatura ikinci kez sayılmaz
  function hareketler(haric = {}) {
    const y = String(new Date().getFullYear()), var1 = (c) => KART.some((k) => k.v === c), h = ACILIS.filter((a) => a[2]).map(([code, depot, qty], i) => ({ id: 'A' + i, tarih: y + '-01-01', no: 'DEVİR', kaynak: 'Devir', yon: 'Giriş', code, depot, qty, price: KART.find((k) => k.v === code).maliyet, para: 'TRY', kur: 1, cari: '', isyeri: 'ZDTEST' }));
    const ekle = (r, kaynak, H) => r.lines.forEach((l, i) => { if (var1(l.code)) h.push({ id: `${kaynak}${r.id}-${i}`, belgeId: r.id, tarih: r.tarih, no: r.no, kaynak, tur: H[r.hareket], yon: giris(r.hareket) ? 'Giriş' : 'Çıkış', code: l.code, depot: l.depot || 'DP001', qty: l.qty * (+l.carpan || 1), price: l.price / (+l.carpan || 1), para: r.para, kur: r.kur || 1, cari: r.cari, isyeri: r.isyeri }); });
    tam(I).forEach((r) => ekle(r, 'İrsaliye', I.HAREKET));
    tam(F).filter((r) => r.durum !== 'İptal' && !r.irs && r.kaynak !== 'İrsaliye' && !(F.kod && F.kod(r.hareket).stoksuz)).forEach((r) => ekle(r, 'Fatura', F.HAREKET));
    // Müstahsil makbuzu alıştır; stoğa makbuzdaki depodan girer
    const MU = window.MUSTAHSIL; if (MU) tam(MU).filter((r) => r.durum !== 'İptal').forEach((r) => r.lines.forEach((l, i) => { if (l.tip === 'Stok' && var1(l.code)) h.push({ id: `M${r.id}-${i}`, belgeId: r.id, tarih: r.tarih, no: r.no, kaynak: 'Müstahsil', tur: MU.HAREKET[r.hareket], yon: r.hareket === 'MM-110' ? 'Çıkış' : 'Giriş', code: l.code, depot: l.depot || 'DP003', qty: l.qty, price: l.price, para: r.para || 'TRY', kur: r.kur || 1, cari: r.cari, isyeri: r.isyeri }); }));
    if (!haric.dis) h.push(...fisHareket(haric.fis));
    return h.sort((a, b) => a.tarih.localeCompare(b.tarih) || (a.no === 'DEVİR' ? -1 : b.no === 'DEVİR' ? 1 : a.no.localeCompare(b.no)));
  }
  // Depo bazında durum
  function durum(isyeri = 'ZDTEST') {
    const DS = depoStok(), g = new Map(), al = (code, depot) => { const k = `${code}|${depot}`; if (!g.has(k)) { const s = KART.find((x) => x.v === code); g.set(k, { id: k, code, depot, name: s.n, unit: s.unit, kart: { ...s, ...(({ min, max }) => ({ ...(min !== undefined ? { emniyet: min } : {}), ...(max !== undefined ? { max } : {}) }))(DS[k] || {}) }, giren: 0, cikan: 0, girenTutar: 0, alinanSip: 0 }); } return g.get(k); };
    if (isyeri !== 'ZDTEST') return [];
    ACILIS.forEach(([c, d]) => al(c, d));
    hareketler().forEach((h) => { const x = al(h.code, h.depot); if (h.yon === 'Giriş') { x.giren += h.qty; x.girenTutar += h.qty * h.price * h.kur; } else x.cikan += h.qty; });
    if (SP) tam(SP).filter((r) => r.durum === 'Açık').forEach((r) => r.lines.forEach((l) => { if (KART.some((k) => k.v === l.code)) al(l.code, l.depot || 'DP001').alinanSip += SP.kalan(l) * (+l.carpan || 1); }));
    return [...g.values()].map((x) => ({ ...x, miktar: x.giren - x.cikan, serbest: x.giren - x.cikan - x.alinanSip }));
  }

  /* ---------- Stok fişleri: hareket, dönüştürme, kit, sayım ----------
     Hepsi stok miktarını değiştirir (sayım yalnız fark fişi oluşunca). */
  const YIL = new Date().getFullYear(), O = () => window.ORTAK;
  const FKEY = 'girus.stokFis.v1', SKEY = 'girus.seriFis.v1', BKEY = 'girus.seriBilgi.v1';
  const HAREKET = [{ v: 'STG-101', n: 'Stok girişi', yon: 'Giriş' }, { v: 'STG-102', n: 'Üretimden giriş', yon: 'Giriş' }, { v: 'STD-101', n: 'Devir', yon: 'Giriş' }, { v: 'STC-101', n: 'Sarf çıkışı', yon: 'Çıkış' }, { v: 'STC-102', n: 'Fire çıkışı', yon: 'Çıkış' }, { v: 'STT-101', n: 'Depolar arası transfer', yon: 'Transfer' }];
  const KIT = [{ v: 'SET-001', bilesen: [['KOL-00000000001', 1], ['KOL-00000000002', 1]] }];
  const kart = (c) => KART.find((k) => k.v === c);
  const L = (l) => l.map(([code, qty, price]) => ({ code, qty, price: price ?? kart(code).maliyet }));
  const g = (ay, gun) => `${YIL}-${ay}-${gun}`;
  const FIS = [
    { id: 1, tur: 'hareket', no: `STK${YIL}000001`, tarih: g('10', '14'), hareket: 'STT-101', depo: 'DP001', depo2: 'DP002', acik: 'Şube vitrini için', lines: L([['KUP-005', 40], ['KOL-00000000002', 30]]) },
    { id: 2, tur: 'hareket', no: `STK${YIL}000002`, tarih: g('11', '05'), hareket: 'STC-102', depo: 'DP001', depo2: '', acik: 'Kaplaması çizilen ürünler', lines: L([['KOL-00000000001', 4], ['KUP-005', 2]]) },
    { id: 3, tur: 'hareket', no: `STK${YIL}000003`, tarih: g('12', '03'), hareket: 'STG-102', depo: 'DP002', depo2: '', acik: 'Atölyeden teslim', lines: L([['HLH-012', 60], ['BRS-003', 25]]) },
    { id: 4, tur: 'donusum', no: `DNS${YIL}000001`, tarih: g('11', '18'), depo: 'DP002', depo2: 'DP002', acik: 'Broş taşları yüzüğe aktarıldı', cikan: L([['BRS-003', 20]]), giren: L([['YZK-010', 4, 190]]) },
    { id: 5, tur: 'kit', no: `KIT${YIL}000001`, tarih: g('11', '25'), islem: 'Oluştur', kit: 'SET-001', adet: 20, depo: 'DP001', depo2: 'DP001', acik: 'Yılbaşı hediye setleri', lines: L([['KOL-00000000001', 20], ['KOL-00000000002', 20]]) },
    { id: 6, tur: 'sayim', no: `SYM${YIL}000001`, tarih: g('09', '30'), depo: 'DP002', acik: '3. çeyrek sayımı', durum: 'Stoğa işlendi', fark: 'Fark çıkmadı', lines: [{ code: 'YZK-010', qty: 260 }] },
    { id: 7, tur: 'sayim', no: `SYM${YIL}000002`, tarih: g('12', '27'), depo: 'DP001', acik: 'Yıl sonu sayımı', durum: 'Açık', lines: [{ code: 'KOL-00000000002', qty: 199 }, { code: 'BLZ-002', qty: 43 }, { code: 'KUP-005', qty: 111 }, { code: 'SET-001', qty: 86 }] },
  ].map((r) => ({ isyeri: 'ZDTEST', ...r }));
  const fisler = (tur) => O().read(FKEY, FIS).filter((r) => !tur || r.tur === tur);
  const fisYaz = (r) => { const l = O().read(FKEY, FIS), i = l.findIndex((x) => x.id === r.id); if (i >= 0) l[i] = r; else l.push(r); O().write(FKEY, l); };
  const fisSil = (id) => O().write(FKEY, O().read(FKEY, FIS).filter((r) => r.id !== id));
  const ON = { hareket: 'STK', donusum: 'DNS', kit: 'KIT', sayim: 'SYM' };
  function yeniFis(tur, x) { const l = fisler(), n = l.filter((r) => r.tur === tur).reduce((m, r) => Math.max(m, +r.no.slice(-6)), 0) + 1; return { id: l.reduce((m, r) => Math.max(m, r.id), 0) + 1, tur, no: `${ON[tur]}${YIL}${String(n).padStart(6, '0')}`, isyeri: 'ZDTEST', ...x }; }
  const yonOf = (r) => (HAREKET.find((h) => h.v === r.hareket) || {}).yon;
  function fisHareket(haric) {
    const out = [], ekle = (r, kaynak, yon, depot, l, i, tur) => out.push({ id: `F${r.id}-${yon}-${i}`, belgeId: r.id, tarih: r.tarih, no: r.no, kaynak, tur, yon, code: l.code, depot, qty: l.qty, price: l.price, para: 'TRY', kur: 1, cari: r.cari || '', acik: r.acik, isyeri: r.isyeri });
    fisler().forEach((r) => {
      if (r.id === haric || r.tur === 'sayim') return;
      if (r.tur === 'hareket') { const h = HAREKET.find((x) => x.v === r.hareket); r.lines.forEach((l, i) => { if (h.yon === 'Transfer') { ekle(r, 'Transfer', 'Çıkış', r.depo, l, i, h.n); ekle(r, 'Transfer', 'Giriş', r.depo2, l, i, h.n); } else ekle(r, r.sayimId ? 'Sayım Farkı' : 'Stok Fişi', h.yon, r.depo, l, i, r.sayimId ? 'Sayım farkı' : h.n); }); }
      if (r.tur === 'donusum') { r.cikan.forEach((l, i) => ekle(r, 'Dönüştürme', 'Çıkış', r.depo, l, i, 'Stok dönüştürme')); r.giren.forEach((l, i) => ekle(r, 'Dönüştürme', 'Giriş', r.depo2, l, i, 'Stok dönüştürme')); }
      if (r.tur === 'kit') { const kur = r.islem === 'Oluştur', mal = r.lines.reduce((s, l) => s + l.qty * l.price, 0) / r.adet; r.lines.forEach((l, i) => ekle(r, 'Kit', kur ? 'Çıkış' : 'Giriş', r.depo, l, i, kur ? 'Kit oluşturma' : 'Kit bozma')); ekle(r, 'Kit', kur ? 'Giriş' : 'Çıkış', r.depo2, { code: r.kit, qty: r.adet, price: mal }, 'k', kur ? 'Kit oluşturma' : 'Kit bozma'); }
    });
    return out;
  }
  // Tarih itibarıyla mevcut (depo boşsa toplam). haric: hesaba katılmayacak fiş
  const topla = (l) => l.reduce((s, h) => s + (h.yon === 'Giriş' ? h.qty : -h.qty), 0);
  const mevcut = (code, depot, tarih = '', haric = null) => topla(hareketler({ fis: haric }).filter((h) => h.code === code && (!depot || h.depot === depot) && (!tarih || h.tarih <= tarih)));
  // Hangi hareketlerin maliyete katılacağı (Hareket Kodları Maliyet Durumu ekranı)
  const malHar = () => O().read('girus.malHar', {}), malDahil = (tur, M = malHar()) => { const x = tur || 'Devir'; return M[x] !== undefined ? M[x] : !/İade|transfer/i.test(x); };
  const kilit = () => O().read('girus.malKilit', '');
  // Ağırlıklı ortalama maliyet: devir, alış ve fiş girişleri; satış iadesi ve transfer katılmaz
  function maliyet(code, tarih = '', H = hareketler()) {
    let q = 0, t = 0; const M = malHar(); H.forEach((h) => { if (h.code === code && h.yon === 'Giriş' && (!tarih || h.tarih <= tarih) && malDahil(h.tur, M)) { q += h.qty; t += h.qty * h.price * h.kur; } });
    return O().round2(q ? t / q : kart(code).maliyet);
  }
  // Fiş silinir ya da değişirse eksiye düşecek stoklar
  const eksiler = (degisim) => [...degisim].filter(([k, q]) => { const [c, d] = k.split('|'); return q < 0 && mevcut(c, d) + q < 0; }).map(([k]) => k.split('|'));

  /* ---------- Seri numaraları ---------- */
  const SH = (tarih, yon, cari, no, acik = '') => ({ tarih, yon, cari, no, acik }), DV = SH(YIL + '-01-01', 'Giriş', '', 'DEVİR');
  const SERI = [['SR-SET-0001', 'SET-001', 'A-01', [DV, SH(g('12', '01'), 'Çıkış', '120 1 003', `ZDI${YIL}000000027`)]], ['SR-SET-0002', 'SET-001', 'A-01', [DV, SH(g('12', '15'), 'Çıkış', '120 1 006', `ZDI${YIL}000000033`)]], ['SR-SET-0003', 'SET-001', 'A-02', [DV]], ['SR-YZK-0101', 'YZK-010', 'B-04', [DV, SH(g('12', '05'), 'Çıkış', '120 1 010', `ZDI${YIL}000000029`), SH(g('12', '16'), 'Giriş', '120 1 002', `ZDI${YIL}000000034`, 'Satış iadesi')]], ['SR-YZK-0102', 'YZK-010', 'B-04', [DV]], ['SR-YZK-0103', 'YZK-010', 'B-05', [DV, SH(g('12', '24'), 'Çıkış', '120 1 002', `ZDI${YIL}000000044`)]]];
  const SFIS = [{ id: 1, no: `SRF${YIL}000001`, tarih: g('12', '10'), yon: 'Giriş', depot: 'DP001', code: 'SET-001', seriler: ['SR-SET-0004', 'SR-SET-0005'], acik: 'Etiketlenmemiş setler', isyeri: 'ZDTEST' }];
  const seriFis = () => O().read(SKEY, SFIS), seriFisYaz = (l) => O().write(SKEY, l);
  const seriBilgiYaz = (no, x) => { const b = O().read(BKEY, {}); b[no] = x; O().write(BKEY, b); };
  function seriler(haric) {
    const m = new Map(), B = O().read(BKEY, {});
    SERI.forEach(([no, code, raf, har]) => m.set(no, { no, code, raf, depot: code === 'SET-001' ? 'DP001' : 'DP002', har: [...har] }));
    [...seriFis()].filter((r) => r.id !== haric).sort((a, b) => a.tarih.localeCompare(b.tarih) || a.id - b.id).forEach((r) => r.seriler.forEach((no) => { const h = { ...SH(r.tarih, r.yon, r.cari || '', r.no, r.acik), fis: r.id }; if (!m.has(no)) m.set(no, { no, code: r.code, raf: '', depot: r.depot, har: [] }); const x = m.get(no); x.har.push(h); x.har.sort((a, b) => a.tarih.localeCompare(b.tarih)); if (r.yon === 'Giriş') x.depot = r.depot; }));
    return [...m.values()].map((x, i) => { const s = x.har[x.har.length - 1]; return { id: i + 1, seri2: `T${1000 + i}`, ust: '', garanti: '', not: '', ...x, ...B[x.no], name: kart(x.code).n, yon: s.yon, cari: s.yon === 'Çıkış' ? s.cari : '', tarih: s.tarih, isyeri: 'ZDTEST', ...(s.yon === 'Çıkış' ? { raf: '' } : {}) }; });
  }
  // Satılan malın maliyetine giren hareketler: satış çıkışı artı, satış iadesi eksi; konsinye ve alış iadesi girmez
  const satisMi = (h) => h.qty > 0 && ['Fatura', 'İrsaliye'].includes(h.kaynak) && (h.yon === 'Çıkış' ? !/Konsinye|Alış İade/.test(h.tur) : /Satış İade/.test(h.tur));
  window.STOK = { birimKat, birimler, kural, satisMi, KART, SECIM, KATEGORI, kartTazele, depoStok, negatif, malHar, malDahil, kilit, HAREKET, KIT, kart, hareketler, durum, giris, fisler, fisYaz, fisSil, yeniFis, yonOf, mevcut, maliyet, eksiler, seriler, seriFis, seriFisYaz, seriBilgiYaz };
})();
