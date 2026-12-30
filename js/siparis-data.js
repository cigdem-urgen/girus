/* =========================================================
   girus · Sipariş, teklif ve talep kayıtları (satış ve satınalma)
   Talep → teklif → sipariş → irsaliye zinciri satırlardaki kaynak bilgisiyle izlenir.
   Satırda sevk: sevk edilen miktar, kapali: kalan miktar kapatıldı demektir.
   ========================================================= */
(() => {
  const KEY = 'girus.siparisList.v1';
  /* ---------- Örnek siparişler ---------- */
  const K1 = { code: 'KOL-00000000001', name: 'Altın Kaplama Çelik Zirkon Minimal Kolye 40cm', unit: 'Adet', depot: 'DP001', price: 200 };
  const K2 = { code: 'KOL-00000000002', name: 'Altın Kaplama Çelik Zirkon Minimal Küpe', unit: 'Adet', depot: 'DP001', price: 200 };
  const B1 = { code: 'BLZ-002', name: 'Çelik Bileklik', unit: 'Adet', depot: 'DP002', price: 145 };
  const Y1 = { code: 'YZK-010', name: 'Taşlı Yüzük', unit: 'Adet', depot: 'DP002', price: 320 };
  const U1 = { code: 'KUP-005', name: 'Gümüş Halka Küpe', unit: 'Çift', depot: 'DP001', price: 180 };
  const S1 = { code: 'SET-001', name: 'Kolye-Küpe Hediye Seti', unit: 'Set', depot: 'DP001', price: 540 };
  const H1 = { code: 'HLH-012', name: 'İnce Zincir Halhal', unit: 'Adet', depot: 'DP002', price: 110 };
  const ln = (b, qty, o = {}) => ({ ...b, qty, ...o });
  const O = (o) => ({ isyeri: 'ZDTEST', hareket: 'SSP-101', para: 'TRY', kurTip: 'Döviz Satış', kur: 1, temsilci: 'CURGEN', durum: 'Açık', ...o });
  const EUR = { para: 'EUR', kur: 38.6215 }, USD = { para: 'USD', kur: 35.1840 };
  const SEED = [
    O({ id: 7101, no: 'SSP2026000000231', tarih: '2026-12-28', cari: '120 1 001', lines: [ln(K1, 40), ln(K2, 40)] }),
    O({ id: 7102, no: 'SSP2026000000230', tarih: '2026-12-27', cari: '120 1 004', temsilci: 'AYILMAZ', lines: [ln(H1, 120), ln(B1, 60)] }),
    O({ id: 7103, no: 'SSP2026000000229', tarih: '2026-12-27', cari: '120 1 002', lines: [ln(Y1, 24)] }),
    O({ id: 7104, no: 'SSP2026000000228', tarih: '2026-12-26', cari: '120 2 001', hareket: 'SSP-102', ...EUR, temsilci: 'EDEMIR', lines: [ln(S1, 80, { price: 14.2 })] }),
    O({ id: 7105, no: 'SSP2026000000227', tarih: '2026-12-24', cari: '120 1 003', lines: [ln(U1, 50), ln(S1, 12)] }),
    O({ id: 7106, no: 'SSP2026000000226', tarih: '2026-12-23', cari: '120 1 006', temsilci: 'AYILMAZ', lines: [ln(K2, 36), ln(B1, 36)] }),
    O({ id: 7107, no: 'SSP2026000000225', tarih: '2026-12-22', cari: '120 3 001', hareket: 'SSP-102', ...USD, temsilci: 'EDEMIR', lines: [ln(K1, 150, { price: 5.1 })] }),
    O({ id: 7108, no: 'SSP2026000000224', tarih: '2026-12-20', cari: '120 1 010', lines: [ln(Y1, 10), ln(U1, 20), ln(H1, 30)] }),
    O({ id: 7109, no: 'SSP2026000000223', tarih: '2026-12-19', cari: '120 1 005', temsilci: 'MKAYA', lines: [ln(S1, 18)] }),
    O({ id: 7110, no: 'SSP2026000000222', tarih: '2026-12-18', cari: '120 1 001', hareket: 'SSP-103', lines: [ln(B1, 80)] }),
    O({ id: 7111, no: 'SSP2026000000221', tarih: '2026-12-16', cari: '120 1 004', temsilci: 'AYILMAZ', durum: 'Sevk Edildi', lines: [ln(K1, 20, { sevk: 20 })] }),
  ];
  const HAREKET = { 'SSP-101': 'Yurt İçi Satış Siparişi', 'SSP-102': 'İhracat Siparişi', 'SSP-103': 'Bayi Siparişi' };
  const CARI = (window.IRSALIYE && window.IRSALIYE.CARI) || {}, Y = '2026';
  const kalan = (l) => (l.kapali ? 0 : Math.max(0, l.qty - (l.sevk || 0)));

  /* ---------- Tutar hesabı ----------
     Satır: miktar × fiyat (KDV dahilse vergi ayrılır) − satır iskontosu, belge para biriminde 2 haneye yuvarlanır.
     Belge iskontoları (isk1 → isk2 → isk3) sırayla, sipariş altı iskonto en son düşülür; KDV kalan tutardan hesaplanır.
     TL karşılığı: mal tutarı satır satır çevrilip toplanır, diğer tutarlar kurla çarpılıp yuvarlanır. */
  const r2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
  const kdvOr = (l) => { if (l.kdv != null) return +l.kdv; const S = window.STOK, T = window.TANIM, k = (S && S.KART.find((x) => x.v === l.code)) || (T && T.load('hizmet').find((x) => x.kod === l.code)); return k && k.kdv != null ? +k.kdv : 20; };
  const belgeCarpan = (r) => (r.iskler || []).reduce((c, x) => c * (1 - (+x || 0) / 100), 1);
  const haric = (r, l) => (+l.price || 0) / (r.kdvDahil ? 1 + kdvOr(l) / 100 : 1);
  // Bütün iskontolardan sonraki KDV hariç birim fiyat
  const birimNet = (r, l) => haric(r, l) * (1 - (l.isk || 0) / 100) * (l.iskYok ? 1 : belgeCarpan(r) * (1 - (+r.altIsk || 0) / 100));
  function hesap(r) {
    const kur = r.para === 'TRY' ? 1 : +r.kur || 1, f = belgeCarpan(r), a = 1 - (+r.altIsk || 0) / 100; let brut = 0, net0 = 0, kdv = 0, brutTl = 0, sbt = 0;
    const satir = r.lines.map((l) => { const b = r2((+l.qty || 0) * haric(r, l)), n = r2((+l.qty || 0) * haric(r, l) * (1 - (l.isk || 0) / 100)), k = r2(n * (l.iskYok ? 1 : f * a) * kdvOr(l) / 100); if (l.iskYok) sbt += n; brut += b; net0 += n; kdv += k; brutTl += r2(b * kur); return { brut: b, net: n, kdv: k }; });
    brut = r2(brut); net0 = r2(net0); kdv = r2(kdv); const bi = r2((net0 - sbt) * (1 - f)), alt = r2((net0 - sbt - bi) * (1 - a)), isk = r2(brut - net0 + bi), net = r2(net0 - bi - alt), genel = r2(net + kdv);
    const tl = { brut: r2(brutTl), isk: r2(isk * kur), alt: r2(alt * kur), kdv: r2(kdv * kur) }; tl.genel = r2(tl.brut - tl.isk - tl.alt + tl.kdv);
    return { brut, isk, alt, net, kdv, genel, tl, satir };
  }
  const net = (r) => hesap(r).net, kalanNet = (r) => r.lines.reduce((t, l) => t + kalan(l) * birimNet(r, l), 0), kalanTutar = (r) => r2(r.lines.reduce((t, l) => t + kalan(l) * birimNet(r, l) * (1 + kdvOr(l) / 100), 0));
  const TEMSILCI = [{ v: 'CURGEN', n: 'Çiğdem Ürgen' }, { v: 'AYILMAZ', n: 'Ahmet Yılmaz' }, { v: 'EDEMIR', n: 'Elif Demir' }, { v: 'MKAYA', n: 'Mert Kaya' }];
  // Aynı arayüzle çalışan kayıt deposu
  function depo(key, on, seed, o = {}) {
    const ld = () => { try { const x = JSON.parse(localStorage.getItem(key) || 'null'); if (Array.isArray(x)) return x; } catch (e) { /* yoksay */ } return JSON.parse(JSON.stringify(seed)); }, sv = (l) => { try { localStorage.setItem(key, JSON.stringify(l)); } catch (e) { /* yoksay */ } };
    const KN = { SSP: 'Satış Siparişi', SAS: 'Satınalma Siparişi', TKL: 'Satış Teklifi', ATK: 'Satınalma Teklifi' }[on], no = (l, y) => (KN && window.TANIM && window.TANIM.numara && window.TANIM.numara(KN, on, window.ORTAK.today().startsWith(y) ? window.ORTAK.today() : `${y}-12-31`, l.map((r) => r.no))) || `${on}${y}${String(l.filter((r) => r.no.startsWith(on + y)).reduce((m, r) => Math.max(m, +r.no.slice(7) || 0), 0) + 1).padStart(9, '0')}`;
    return { CARI, load: ld, save: sv, nextNo: no, net, total: (r) => hesap(r).genel, kalan, hesap, birimNet, kdvOr, kalanNet, kalanTutar, ...o,
      ekle(r) { const l = ld(), x = { isyeri: 'ZDTEST', ...r, id: l.reduce((m, y) => Math.max(m, y.id), o.ilk || 0) + 1, no: r.no || no(l, r.tarih.slice(0, 4)) }; l.push(x); sv(l); return x; },
      guncelle(id, f) { const l = ld(), r = l.find((x) => x.id === id); if (!r) return null; f(r); sv(l); return r; } };
  }
  // Satırlardan belge durumu: açık satır kalmadıysa sevk edildi ya da kapalı
  const durumla = (r) => { r.durum = r.lines.some((l) => kalan(l) > 0) ? 'Açık' : r.lines.some((l) => l.sevk) || r.lines.every((l) => !l.kapali) ? 'Sevk Edildi' : 'Kapalı'; return r; };
  const etiket = (r, alis) => (r.durum === 'Açık' ? (r.lines.some((l) => l.sevk) ? (alis ? 'Kısmi teslim' : 'Kısmi sevk') : 'Açık') : r.durum === 'Kapalı' || r.lines.some((l) => l.kapali) ? 'Kapalı' : alis ? 'Teslim alındı' : 'Sevk edildi');
  // Satır miktarı stok takip biriminde: miktar × carpan. Stok kartındaki fazla / eksik sevk payları burada uygulanır
  const kat = (l) => +l.carpan || 1, temiz = (n) => Math.round(n * 1e6) / 1e6, PAY = 'Eksik sevk payı içinde kapandı';
  const alisNo = (no) => !!(window.ALISSIPARIS && window.ALISSIPARIS.load().some((r) => r.no === no));
  const pay = (no, code, ne) => +(((window.STOK && window.STOK.KART.find((k) => k.v === code)) || {})[(alisNo(no) ? 'al' : 'sat') + ne]) || 0;
  const eksikKapat = (no, l) => { const p = pay(no, l.code, 'Eksik'); if (p && kalan(l) > 0 && (l.sevk || 0) >= l.qty * (1 - p / 100)) { l.kapali = true; l.neden = PAY; } };
  // L: [{ code, qty }] sevk edilen miktarları sipariş satırlarına işler
  function sevkIsle(D, no, L) { const l = D.load(), r = l.find((x) => x.no === no); if (!r) return; L.forEach((s) => { let q = s.qty * kat(s); r.lines.filter((x) => x.code === s.code).forEach((x) => { const m = Math.min(q, kalan(x) * kat(x)); x.sevk = temiz((x.sevk || 0) + m / kat(x)); q -= m; if (m) eksikKapat(no, x); }); }); durumla(r); D.save(l); }
  /* Siparişten gelen irsaliye ya da fatura değişince sipariş de güncellenir.
     eski / yeni: belgenin önceki ve şimdiki satırları; silmede yeni boştur. */
  const depoOf = (no) => (alisNo(no) ? window.ALISSIPARIS : window.SIPARIS), topla = (L) => (L || []).reduce((m, l) => { m[l.code] = temiz((m[l.code] || 0) + (+l.qty || 0) * kat(l)); return m; }, {});
  function sevkFark(no, eski, yeni) {
    const D = depoOf(no), r = D.load().find((x) => x.no === no); if (!r) return; const a = topla(eski), b = topla(yeni);
    D.guncelle(r.id, (x) => { new Set([...Object.keys(a), ...Object.keys(b)]).forEach((code) => { let f = (b[code] || 0) - (a[code] || 0); x.lines.filter((l) => l.code === code).forEach((l) => { const k = kat(l), m = f > 0 ? Math.min(f, Math.max(0, l.qty - (l.sevk || 0)) * k) : -Math.min(-f, (l.sevk || 0) * k); l.sevk = temiz((l.sevk || 0) + m / k); f = temiz(f - m); if (m < 0 && l.neden === PAY) { delete l.kapali; delete l.neden; } if (m > 0) eksikKapat(no, l); }); }); durumla(x); });
  }
  // Siparişte kalandan fazlası istenirse uyarı metni döner
  function sevkFazla(no, eski, yeni) {
    const r = depoOf(no).load().find((x) => x.no === no); if (!r) return ''; const a = topla(eski), b = topla(yeni);
    for (const code of Object.keys(b)) { const L = r.lines.filter((l) => l.code === code), p = pay(no, code, 'Fazla'), k = temiz(L.reduce((t, l) => t + (l.neden === PAY ? l.qty - (l.sevk || 0) : kalan(l)) * kat(l) + (l.qty * kat(l) * p) / 100, 0) + (a[code] || 0)), sb = (window.STOK && window.STOK.KART.find((x) => x.v === code)) || L[0]; if (L.length && b[code] > k) return `${L[0].name}: ${no} siparişinde en çok ${new Intl.NumberFormat('tr-TR').format(k)} ${sb.unit} kaldı${p ? ` (%${p} fazla sevk payı dahil)` : ''}`; } return '';
  }

  const A = (o) => ({ isyeri: 'ZDTEST', hareket: 'SAS-101', para: 'TRY', kur: 1, temsilci: 'CURGEN', durum: 'Açık', ...o });
  const SATIS = depo(KEY, 'SSP', SEED, { HAREKET, TEMSILCI, durumla, etiket, sevkIsle, tipOf: () => 'Satış' });
  const ALIS = depo('girus.alisSiparisList.v1', 'SAS', [
    A({ id: 8101, no: `SAS${Y}000000028`, tarih: `${Y}-12-08`, cari: '320 1 001', teslim: `${Y}-12-20`, lines: [ln(K1, 250, { price: 120, sevk: 150 })] }),
    A({ id: 8102, no: `SAS${Y}000000029`, tarih: `${Y}-12-14`, cari: '320 1 002', teslim: `${Y}-12-24`, durum: 'Sevk Edildi', lines: [ln(B1, 300, { price: 62, sevk: 300 }), ln(H1, 200, { price: 41, sevk: 200 })] }),
    A({ id: 8103, no: `SAS${Y}000000030`, tarih: `${Y}-12-21`, cari: '320 1 002', teslim: `${Y}-12-30`, teklif: `ATK${Y}000000011`, lines: [ln(Y1, 100, { price: 198, talep: `TLP${Y}000000014`, teklif: `ATK${Y}000000011` })] }),
    A({ id: 8104, no: `SAS${Y}000000031`, tarih: `${Y}-12-26`, cari: '320 1 001', teslim: `${Y}-12-15`, lines: [ln(U1, 200, { price: 104 })] }),
  ], { HAREKET: { 'SAS-101': 'Yurt İçi Alış Siparişi', 'SAS-102': 'İthalat Siparişi' }, TEMSILCI, durumla, etiket, sevkIsle, tipOf: () => 'Alış' });
  const S = (o) => ({ isyeri: 'ZDTEST', hareket: 'TKL-101', para: 'TRY', kur: 1, temsilci: 'CURGEN', rev: 0, durum: 'Açık', ...o });
  const SATISTEKLIF = depo('girus.teklifList.v1', 'TKL', [
    S({ id: 9001, no: `TKL${Y}000000061`, tarih: `${Y}-12-22`, gecer: `${Y}-12-31`, cari: '120 1 003', rev: 1, lines: [ln(S1, 60, { isk: 5 }), ln(K2, 40)] }),
    S({ id: 9002, no: `TKL${Y}000000062`, tarih: `${Y}-12-26`, gecer: `${+Y + 1}-01-10`, cari: '120 2 001', hareket: 'TKL-102', ...EUR, temsilci: 'EDEMIR', lines: [ln(S1, 150, { price: 14 })] }),
    S({ id: 9003, no: `TKL${Y}000000058`, tarih: `${Y}-12-12`, gecer: `${Y}-12-20`, cari: '120 1 004', temsilci: 'AYILMAZ', durum: 'Kapalı', neden: 'Fiyat yüksek bulundu', lines: [ln(H1, 300, { isk: 10, kapali: true, neden: 'Fiyat yüksek bulundu' })] }),
  ], { HAREKET: { 'TKL-101': 'Satış Teklifi', 'TKL-102': 'İhracat Teklifi' }, TEMSILCI, tipOf: () => 'Satış', ilk: 9000 });
  const T0 = (o) => S({ hareket: 'ATK-101', ...o }), REF = `TRF${Y}000005`;
  const ALISTEKLIF = depo('girus.alisTeklifList.v1', 'ATK', [
    T0({ id: 9501, no: `ATK${Y}000000010`, ref: `TRF${Y}000004`, tarih: `${Y}-12-18`, cari: '320 1 001', durum: 'Reddedildi', neden: 'Fiyat yüksek', teslim: `${Y}-12-29`, lines: [ln(Y1, 100, { price: 205, talep: `TLP${Y}000000014` })] }),
    T0({ id: 9502, no: `ATK${Y}000000011`, ref: `TRF${Y}000004`, tarih: `${Y}-12-18`, cari: '320 1 002', durum: 'Siparişe dönüştü', siparis: `SAS${Y}000000030`, teslim: `${Y}-12-30`, lines: [ln(Y1, 100, { price: 198, talep: `TLP${Y}000000014` })] }),
    T0({ id: 9503, no: `ATK${Y}000000012`, ref: REF, tarih: `${Y}-12-27`, cari: '320 1 001', teslim: `${+Y + 1}-01-08`, lines: [ln(K2, 300, { price: 109, talep: `TLP${Y}000000015` }), ln(S1, 100, { price: 312, talep: `TLP${Y}000000015` })] }),
    T0({ id: 9504, no: `ATK${Y}000000013`, ref: REF, tarih: `${Y}-12-27`, cari: '320 1 002', teslim: `${+Y + 1}-01-05`, lines: [ln(K2, 300, { price: 111.5, talep: `TLP${Y}000000015` }), ln(S1, 100, { price: 298, talep: `TLP${Y}000000015` })] }),
  ], { HAREKET: { 'ATK-101': 'Alış Teklifi', 'ATK-102': 'İthalat Teklifi' }, TEMSILCI, tipOf: () => 'Alış', ilk: 9500 });
  // Satınalma talebi: sip = siparişe bağlanan miktar. Talep formu: karsi = karşılanan miktar, iz = nasıl karşılandığı
  const P = (o) => ({ isyeri: 'ZDTEST', depo: 'DP001', isteyen: 'Elif Demir', onay: 'Onaylandı', acik: '', ...o }), pl = (b, qty, o = {}) => ({ code: b.code, name: b.name, unit: b.unit, qty, fiyat: 0, sip: 0, ...o });
  const TALEP = depo('girus.talepList.v1', 'TLP', [
    P({ id: 6101, no: `TLP${Y}000000014`, tarih: `${Y}-12-16`, ihtiyac: `${Y}-12-30`, acik: 'Yılbaşı stoku', lines: [pl(Y1, 100, { fiyat: 205, sip: 100 })] }),
    P({ id: 6102, no: `TLP${Y}000000015`, tarih: `${Y}-12-26`, ihtiyac: `${+Y + 1}-01-10`, form: `TFR${Y}000000007`, acik: 'Ocak kampanyası', lines: [pl(K2, 300, { fiyat: 112 }), pl(S1, 100, { fiyat: 322 })] }),
    P({ id: 6103, no: `TLP${Y}000000016`, tarih: `${Y}-12-27`, ihtiyac: `${+Y + 1}-01-15`, depo: 'DP002', isteyen: 'Mert Kaya', onay: 'Onay bekliyor', lines: [pl(H1, 250, { fiyat: 41 })] }),
    P({ id: 6104, no: `TLP${Y}000000017`, tarih: `${Y}-12-28`, ihtiyac: `${+Y + 1}-01-20`, isteyen: 'Ahmet Yılmaz', lines: [pl(B1, 200, { fiyat: 62, cari: '320 1 002' })] }),
  ], { kalan: (l) => (l.kapali ? 0 : Math.max(0, l.qty - (l.sip || 0))), ilk: 6100 });
  const FORM = depo('girus.talepForm.v1', 'TFR', [
    P({ id: 5101, no: `TFR${Y}000000007`, tarih: `${Y}-12-24`, ihtiyac: `${+Y + 1}-01-10`, depo: 'DP001', bolum: 'Pazarlama', acik: 'Ocak kampanyası', lines: [pl(K2, 300, { karsi: 300, iz: [{ tur: 'Satınalma talebi', no: `TLP${Y}000000015`, qty: 300, tarih: `${Y}-12-26` }] }), pl(S1, 100, { karsi: 100, iz: [{ tur: 'Satınalma talebi', no: `TLP${Y}000000015`, qty: 100, tarih: `${Y}-12-26` }] })] }),
    P({ id: 5102, no: `TFR${Y}000000008`, tarih: `${Y}-12-27`, ihtiyac: `${Y}-12-31`, depo: 'DP002', bolum: 'Şube mağaza', isteyen: 'Mert Kaya', acik: 'Vitrin yenileme', lines: [pl(K1, 80), pl(U1, 60)] }),
    P({ id: 5103, no: `TFR${Y}000000009`, tarih: `${Y}-12-28`, ihtiyac: `${+Y + 1}-01-05`, depo: 'DP001', bolum: 'Atölye', isteyen: 'Ahmet Yılmaz', lines: [pl(H1, 150)] }),
  ], { kalan: (l) => (l.kapali ? 0 : Math.max(0, l.qty - (l.karsi || 0))), ilk: 5100 });

  /* ---------- Fiyat listesinden fiyat ----------
     Öncelik: cariye özel liste → carinin fiyat grubu → herkese açık liste; eşitlikte yeni başlayan.
     Listede koşulu sağlanan satır koşulsuzdan, stoka yazılan fiyat stok fiyat grubundan (#GRUP) önce gelir.
     Listeler KDV hariç fiyat döndürür; KDV dahil listede vergi ayrılır. */
  const KOSUL = { odeme: 'Ödeme şekli', teslim: 'Teslim şekli', miktar: 'Miktar' };
  function kosulUyar(kod, d) {
    const k = window.TANIM.load('fiyatKosul').find((x) => x.kod === kod); if (!k || k.aktif === false || !k.alan) return false;
    if (k.alan !== 'miktar') return !!d[k.alan] && d[k.alan] === (k.alan === 'odeme' ? k.dO : k.dT);
    const q = +d.miktar || 0, v = +k.dM || 0; return k.islem === 'En az' ? q >= v : k.islem === 'En çok' ? q > 0 && q <= v : q === v;
  }
  function fiyat({ code, cari = '', para = 'TRY', tarih, yon = 'Satış', isyeri = 'ZDTEST', ...d }) {
    const T = window.TANIM; if (!T) return null;
    const G = T.load('cariFiyatGrup').filter((g) => g.aktif !== false && (g.cariler || []).some((c) => c.cari === cari)).map((g) => g.kod), arada = (x) => (!x.bas || x.bas <= tarih) && (!x.bit || x.bit >= tarih);
    const st = T.load('stok').find((x) => x.kod === code) || T.load('hizmet').find((x) => x.kod === code) || {}, sg = st.fiyatGrup ? `#${st.fiyatGrup}` : '', kdv = +(st.kdv ?? 20), sira = (l) => (l.cari ? 2 : l.grup ? 1 : 0);
    const L = T.load('fiyatListe').filter((l) => l.aktif !== false && l.yon === yon && l.para === para && arada(l) && (!l.isyeri || l.isyeri === isyeri) && (!l.cari || l.cari === cari) && (!l.grup || G.includes(l.grup))).sort((a, b) => sira(b) - sira(a) || b.bas.localeCompare(a.bas));
    for (const l of L) {
      const x = l.lines.filter((y) => (y.code === code || (sg && y.code === sg)) && arada(y) && (!y.kosul || kosulUyar(y.kosul, d))).sort((a, b) => !!b.kosul - !!a.kosul || (b.code === code) - (a.code === code))[0];
      if (x) return { fiyat: l.kdv === 'Dahil' ? Math.round((x.fiyat / (1 + kdv / 100)) * 1e4) / 1e4 : x.fiyat, isk: x.isk || 0, liste: l.ad, kosul: x.kosul || '' };
    } return null;
  }
  // Teklifi siparişe çevirir: fiyat, iskonto, adres ve ödeme bilgileri taşınır
  function tekliften(t, ek = {}) {
    const { id, no, durum, rev, revTar, gecmis, gecer, siparis, neden, ref, lines, ...b } = t;
    const g = (window.FINANS && window.FINANS.KUR) || {}; // Sevk tarihindeki kur seçiliyse sipariş kendi tarihinin kuruyla açılır
    return SATIS.ekle({ ...b, kur: t.para === 'TRY' ? 1 : t.kurSec === 'siparis' ? t.kur : g[t.para] || t.kur, hareket: t.hareket === 'TKL-102' ? 'SSP-102' : 'SSP-101', tarih: window.ORTAK.today(), teslim: t.teslim || '', depo: t.depo || lines[0].depot || 'DP001', vade: t.vade ?? 30, acik: t.acik || '', teklif: no, durum: 'Açık', lines: lines.filter((l) => !l.kapali).map((l) => ({ ...l, depot: l.depot || 'DP001', sevk: 0, teklif: no })), ...ek });
  }
  // Siparişe bağlanan miktar satınalma talebine işlenir (q eksi olabilir)
  function talebeIsle(no, code, q) { const t = TALEP.load().find((x) => x.no === no); if (t && q) TALEP.guncelle(t.id, (x) => { const l = x.lines.find((y) => y.code === code); if (l) l.sip = Math.max(0, Math.min(l.qty, (l.sip || 0) + q)); }); }
  // Alış siparişinin eski ve yeni satırları arasındaki fark taleplere yansır
  function talepFark(eski, yeni) { const m = {}; [[eski, -1], [yeni, 1]].forEach(([L, k]) => (L || []).filter((l) => l.talep).forEach((l) => { const a = `${l.talep}|${l.code}`; m[a] = (m[a] || 0) + k * l.qty; })); Object.entries(m).forEach(([a, q]) => { const [no, code] = a.split('|'); talebeIsle(no, code, q); }); }
  ALIS.tekliften = (t, ek = {}) => {
    const { id, no, durum, rev, revTar, gecmis, gecer, siparis, neden, ref, lines, ...b } = t, g = (window.FINANS && window.FINANS.KUR) || {};
    const y = ALIS.ekle({ ...b, kur: t.para === 'TRY' ? 1 : t.kurSec === 'siparis' ? t.kur : g[t.para] || t.kur, hareket: t.hareket === 'ATK-102' ? 'SAS-102' : 'SAS-101', tarih: window.ORTAK.today(), teslim: t.teslim || '', depo: t.depo || lines[0].depot || 'DP001', vade: t.vade ?? 30, acik: t.acik || '', teklif: no, durum: 'Açık', lines: lines.filter((l) => !l.kapali).map((l) => ({ ...l, depot: l.depot || 'DP001', sevk: 0, teklif: no })), ...ek });
    talepFark([], y.lines); return y;
  };
  // Alış siparişi silinince teklifi yeniden açılır, talepteki miktar serbest kalır
  ALIS.sil = (id) => { const r = ALIS.load().find((x) => x.id === id); if (!r) return; ALIS.save(ALIS.load().filter((x) => x.id !== id)); ALISTEKLIF.load().filter((t) => t.siparis === r.no).forEach((t) => ALISTEKLIF.guncelle(t.id, (x) => { x.durum = 'Açık'; delete x.siparis; })); talepFark(r.lines, []); };
  // Siparişi siler; geldiği teklif yeniden açılır
  function sil(id) { const l = SATIS.load(), r = l.find((x) => x.id === id); if (!r) return; SATIS.save(l.filter((x) => x.id !== id)); SATISTEKLIF.load().filter((t) => t.siparis === r.no).forEach((t) => SATISTEKLIF.guncelle(t.id, (x) => { x.durum = 'Açık'; delete x.siparis; })); }
  function yazdirHtml(r, baslik) {
    const { esc, fmtDate, money, fmt2 } = window.ORTAK, h = hesap(r), ad = (n) => fmt2.format(n).replace(/,00$/, '');
    return `<article class="ek-belge"><header><div><b>${esc(window.TANIM && window.TANIM.firma ? window.TANIM.firma().ad : 'ZD TEST FİRMASI')}</b><span>${esc(r.isyeri)}</span></div><div><b>${esc(baslik)}</b><span>${esc(r.no)}</span><span>${fmtDate(r.tarih)}</span></div></header><p><b>Sayın</b> ${esc(window.EBELGE.cariAd(r.cari))}${r.teslim ? `<br>Teslim: ${fmtDate(r.teslim)}` : ''}${r.gecer ? `<br>Geçerlilik: ${fmtDate(r.gecer)}` : ''}</p><table><thead><tr><th>Kod</th><th>Ad</th><th class="num">Miktar</th><th class="num">Birim Fiyat${r.kdvDahil ? ' (KDV dahil)' : ''}</th><th class="num">İsk.</th><th class="num">Tutar</th></tr></thead><tbody>${r.lines.map((l, i) => `<tr><td>${esc(l.code)}</td><td>${esc(l.name)}</td><td class="num">${ad(l.qty)} ${esc(l.unit)}</td><td class="num">${money(l.price, r.para)}</td><td class="num">%${ad(l.isk || 0)}</td><td class="num">${money(h.satir[i].net, r.para)}</td></tr>`).join('')}</tbody></table><p class="num">Mal tutarı ${money(h.brut, r.para)}${h.isk ? `<br>İskonto −${money(h.isk, r.para)}` : ''}${h.alt ? `<br>Belge altı iskonto −${money(h.alt, r.para)}` : ''}<br>KDV ${money(h.kdv, r.para)}<br><b>Genel toplam ${money(h.genel, r.para)}</b></p></article>`;
  }
  window.SIPARIS = { ...SATIS, fiyat, KOSUL, sevkFark, sevkFazla, talebeIsle, talepFark, tekliften, sil, yazdirHtml }; window.ALISSIPARIS = ALIS; window.SATISTEKLIF = SATISTEKLIF; window.ALISTEKLIF = ALISTEKLIF; window.TALEP = TALEP; window.TALEPFORM = FORM;
})();
