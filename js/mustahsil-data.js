/* =========================================================
   girus · Müstahsil örnek kayıtları
   Müstahsil Makbuz İşlemleri (mustahsil.html) ve Hızlı Müstahsil Girişi
   (hizli-mustahsil.html) aynı listeleri ve makbuzları kullanır.
   ========================================================= */
(() => {
  const KEY = 'girus.mustahsilList.v1';
  const KEY_URETICI = 'girus.ureticiList.v1';

  /* ---------- Listeler ---------- */
  const ISYERI = ((l) => { const T = window.TANIM, y = T && T.isyerleri ? T.isyerleri() : []; return [...y, ...l.filter((x) => !y.some((i) => i.v === x.v))]; })([{ v: 'ZDTEST', n: 'ZD TEST FİRMASI' }, { v: 'UYUM01', n: 'UYUMSOFT MERKEZ' }]);
  const HAREKET = { 'MM-101': 'Müstahsil Alış (Bitkisel Ürün)', 'MM-102': 'Müstahsil Alış (Hayvansal Ürün)', 'MM-110': 'Müstahsil Alış İadesi' };
  const URETICI = { '320 5 001': 'Mehmet Yıldırım', '320 5 002': 'Ayşe Demirtaş', '320 5 003': 'Hasan Öztürk', '320 5 004': 'Fatma Kılıç', '320 5 005': 'İbrahim Aydın', '320 5 006': 'Zeynep Arslan' };
  const PARA = [{ v: 'TRY', n: 'Türk Lirası' }, { v: 'USD', n: 'ABD Doları' }, { v: 'EUR', n: 'Avro' }];
  const KUR = { TRY: 1, USD: 35.184, EUR: 38.6215 };
  // Tanım ekranlarında kaydedilen liste; hiç kaydedilmediyse boş
  const tanim = (k) => { try { return (JSON.parse(localStorage.getItem('girus.tanim.' + k) || 'null') || []).filter((x) => x.aktif !== false); } catch (e) { return []; } };
  const DEPO = ((l) => (l.length ? l.map((d) => ({ v: d.kod, n: d.ad })) : [{ v: 'DP001', n: 'Merkez Depo' }, { v: 'DP002', n: 'Şube Depo' }, { v: 'DP003', n: 'Hammadde Depo' }]))(tanim('depo'));
  const URUN = [
    { v: 'TRM-001', n: 'Kabuklu Fındık', unit: 'Kg', price: 92 }, { v: 'TRM-002', n: 'Kuru İncir', unit: 'Kg', price: 145 },
    { v: 'TRM-003', n: 'Sofralık Zeytin', unit: 'Kg', price: 78 }, { v: 'TRM-004', n: 'Süzme Çiçek Balı', unit: 'Kg', price: 410 },
    { v: 'TRM-005', n: 'Ceviz İçi', unit: 'Kg', price: 380 }, { v: 'TRM-006', n: 'Yumurta (Köy)', unit: 'Adet', price: 6.5 },
  ];
  // Seçilebilen ürünler: stok kartlarında "Zirai Ürün" kategorisindekiler
  const STOK = ((l) => (l.length ? l.map((k) => ({ v: k.kod, n: k.ad, unit: k.unit, price: (URUN.find((u) => u.v === k.kod) || {}).price || +k.maliyet || 0 })) : URUN))(tanim('stok').filter((k) => k.kategori === 'Zirai Ürün'));
  const MUH = [{ v: '760 01 001', n: 'Nakliye Gideri', unit: 'Adet', price: 0 }, { v: '770 01 004', n: 'Hamaliye Gideri', unit: 'Adet', price: 0 }];
  const HIZ = [{ v: 'HZM-001', n: 'Ürün Eleme Hizmeti', unit: 'Kg', price: 0 }, { v: 'HZM-002', n: 'Paketleme Hizmeti', unit: 'Adet', price: 0 }];
  const ENT = [{ v: 'EMM-01', n: 'e-Müstahsil Entegratörü (Uyumsoft)' }, { v: 'EMM-02', n: 'GİB Portal' }];
  const OZ = [{ v: 'KOOP', n: 'Kooperatif Üyesi' }, { v: 'BRS', n: 'Borsaya Tescilli' }, { v: 'SZL', n: 'Sözleşmeli Üretim' }];
  const STOPAJ = [{ v: 'STP-2', n: 'Bitkisel ürün alımı', r: 2 }, { v: 'STP-1', n: 'Hayvansal ürün alımı', r: 1 }, { v: 'STP-4', n: 'Diğer zirai hizmet', r: 4 }, { v: 'STP-0', n: 'Stopajdan muaf', r: 0 }];
  const BORSA = [{ v: 'BRS-02', n: 'Ticaret borsası tescil', r: 0.2 }, { v: 'BRS-0', n: 'Borsa kesintisi yok', r: 0 }];
  const BAGKUR = [{ v: 'BGK-1', n: 'Tarım Bağ-Kur kesintisi', r: 1 }, { v: 'BGK-0', n: 'Bağ-Kur kesintisi yok', r: 0 }];
  const FON = [{ v: 'FON-01', n: 'Mera fonu', r: 0.1 }, { v: 'FON-0', n: 'Fon kesintisi yok', r: 0 }];
  const KES = { stopaj: STOPAJ, borsa: BORSA, bagkur: BAGKUR, fon: FON };
  const rateOf = (k, code) => (KES[k].find((x) => x.v === code) || { r: 0 }).r;
  const STATE = { Hazır: 'open', Gönderildi: 'done', Onaylandı: 'done', İptal: 'cancel' };

  /* ---------- Kayıtlar ---------- */
  const L = (code, qty, o = {}) => { const s = URUN.find((x) => x.v === code); return { tip: 'Stok', depot: 'DP003', code, name: s.n, unit: s.unit, qty, price: s.price, ...o }; };
  const M = (o) => ({ isyeri: 'ZDTEST', hareket: 'MM-101', para: 'TRY', kur: 1, tipi: 'Asıl', entKod: 'EMM-01', oz1: '', oz2: '', stopaj: 'STP-2', borsa: 'BRS-02', bagkur: 'BGK-1', fon: 'FON-0', yuv: 0, aciklama: '', not: '', durum: 'Onaylandı', iptalTarih: '', ...o });
  const SEED = [
    M({ id: 3108, tarih: '2026-12-26', saat: '10:42', no: 'MSB2026000000048', seri: 'MSB', sira: '48', cari: '320 5 001', durum: 'Hazır', lines: [L('TRM-001', 1250)], aciklama: 'Aralık hasadı 2. parti' }),
    M({ id: 3107, tarih: '2026-12-23', saat: '15:10', no: 'MSB2026000000047', seri: 'MSB', sira: '47', cari: '320 5 004', hareket: 'MM-102', stopaj: 'STP-1', lines: [L('TRM-004', 180), L('TRM-006', 2400, { depot: 'DP001' })] }),
    M({ id: 3106, tarih: '2026-12-19', saat: '09:05', no: 'MSB2026000000046', seri: 'MSB', sira: '46', cari: '320 5 002', durum: 'Gönderildi', lines: [L('TRM-002', 640), L('TRM-005', 120)], yuv: -0.4 }),
    M({ id: 3105, tarih: '2026-12-16', saat: '11:30', no: 'MSB2026000000045', seri: 'MSB', sira: '45', cari: '320 5 003', oz1: 'KOOP', lines: [L('TRM-003', 2200)] }),
    M({ id: 3104, tarih: '2026-12-11', saat: '14:18', no: 'MSB2026000000044', seri: 'MSB', sira: '44', cari: '320 5 005', borsa: 'BRS-0', lines: [L('TRM-001', 800), L('TRM-005', 60)] }),
    M({ id: 3103, tarih: '2026-12-05', saat: '08:50', no: 'MSB2026000000043', seri: 'MSB', sira: '43', cari: '320 5 006', oz1: 'SZL', lines: [L('TRM-002', 400)] }),
    M({ id: 3102, tarih: '2026-11-28', saat: '16:02', no: 'MSB2026000000042', seri: 'MSB', sira: '42', cari: '320 5 001', durum: 'İptal', iptalTarih: '2026-11-29', lines: [L('TRM-001', 300)], aciklama: 'Yanlış miktar, iptal edildi' }),
    M({ id: 3101, tarih: '2026-11-24', saat: '10:15', no: 'MSB2026000000041', seri: 'MSB', sira: '41', cari: '320 5 004', hareket: 'MM-102', stopaj: 'STP-1', lines: [L('TRM-004', 95)] }),
    M({ id: 3100, tarih: '2026-11-20', saat: '13:40', no: 'MSB2026000000040', seri: 'MSB', sira: '40', cari: '320 5 002', lines: [L('TRM-003', 1500), L('TRM-002', 220)] }),
    M({ id: 3099, tarih: '2026-11-14', saat: '09:25', no: 'MSB2026000000039', seri: 'MSB', sira: '39', cari: '320 5 003', lines: [L('TRM-005', 210)] }),
    M({ id: 3098, tarih: '2026-11-07', saat: '11:55', no: 'MSB2026000000038', seri: 'MSB', sira: '38', cari: '320 5 005', lines: [L('TRM-001', 1600)] }),
    M({ id: 3097, tarih: '2026-11-02', saat: '15:35', no: 'MSB2026000000037', seri: 'MSB', sira: '37', cari: '320 5 006', lines: [L('TRM-003', 900), L('TRM-002', 150)] }),
  ];
  const load = () => { try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (Array.isArray(s)) return s; } catch (e) { /* yoksay */ } return JSON.parse(JSON.stringify(SEED)); };
  const save = (l) => { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch (e) { /* yoksay */ } };

  // TC Kimlik No → üretici (örnek numaralar)
  const TC = { '11111111101': '320 5 001', '11111111102': '320 5 002', '11111111103': '320 5 003', '11111111104': '320 5 004', '11111111105': '320 5 005', '11111111106': '320 5 006' };
  // Hızlı girişte açılan yeni üreticiler tarayıcıda saklanır
  try { (JSON.parse(localStorage.getItem(KEY_URETICI) || 'null') || []).forEach((u) => { URETICI[u.kod] = u.ad; TC[u.tc] = u.kod; }); } catch (e) { /* yoksay */ }
  function addUretici(tc, ad) {
    const max = Object.keys(URETICI).reduce((m, k) => Math.max(m, +k.split(' ').pop() || 0), 0);
    const kod = `320 5 ${String(max + 1).padStart(3, '0')}`;
    URETICI[kod] = ad; TC[tc] = kod;
    try { const l = JSON.parse(localStorage.getItem(KEY_URETICI) || 'null') || []; l.push({ kod, ad, tc }); localStorage.setItem(KEY_URETICI, JSON.stringify(l)); } catch (e) { /* yoksay */ }
    return kod;
  }
  function nextNo(list, year) {
    const T = window.TANIM, t = window.ORTAK ? window.ORTAK.today() : ''; if (T && T.numara && t) { const n = T.numara('Müstahsil Makbuzu', 'MSB', t.startsWith(year) ? t : `${year}-12-31`, list.map((x) => x.no)); if (n) return n; }
    const max = list.filter((x) => x.no.startsWith('MSB' + year)).reduce((m, x) => Math.max(m, +x.no.slice(7) || 0), 0);
    return `MSB${year}${String(max + 1).padStart(9, '0')}`;
  }

  const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
  // Makbuz hesabı: kesintiler belge para biriminde, kuruşa yuvarlanır
  function calc(r) {
    const mal = round2(r.lines.reduce((s, l) => s + (l.qty || 0) * (l.price || 0), 0));
    const k = {}; let kesinti = 0;
    Object.keys(KES).forEach((x) => { k[x] = round2(mal * rateOf(x, r[x]) / 100); kesinti += k[x]; });
    kesinti = round2(kesinti);
    const net = round2(mal - kesinti);
    return { mal, ...k, kesinti, net, odenecek: round2(net + (r.yuv || 0)) };
  }

  window.MUSTAHSIL = { calc, ISYERI, HAREKET, URETICI, TC, PARA, KUR, DEPO, URUN, STOK, MUH, HIZ, ENT, OZ, KES, STATE, rateOf, load, save, addUretici, nextNo };
})();
