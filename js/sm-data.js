/* =========================================================
   girus · Serbest meslek makbuzu örnek kayıtları
   SM Makbuz İşlemleri ve e-Müstahsil ekranları aynı kayıtları kullanır.
   ========================================================= */
(() => {
  const KEY = 'girus.smMakbuzList.v1';
  const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

  /* ---------- Listeler ---------- */
  const ISYERI = ((l) => { const T = window.TANIM, y = T && T.isyerleri ? T.isyerleri() : []; return [...y, ...l.filter((x) => !y.some((i) => i.v === x.v))]; })([{ v: 'ZDTEST', n: 'ZD TEST FİRMASI' }, { v: 'UYUM01', n: 'UYUMSOFT MERKEZ' }]);
  const HAREKET = { 'SMM-101': 'Serbest Meslek Kazancı', 'SMM-102': 'Danışmanlık Hizmeti', 'SMM-103': 'Eğitim Hizmeti' };
  const CARI = { '120 1 001': 'Elmas Bijüteri', '120 1 002': 'Lale Bijüteri', '120 1 003': 'Mavi Takı Ltd. Şti.', '120 1 004': 'Yıldız Aksesuar A.Ş.', '120 1 005': 'Defne Mücevherat', '120 1 006': 'Atlas Moda Tekstil', '120 1 010': 'Pembe Bijüteri' };
  const PARA = [{ v: 'TRY', n: 'Türk Lirası' }, { v: 'USD', n: 'ABD Doları' }, { v: 'EUR', n: 'Avro' }];
  const KUR = { TRY: 1, USD: 35.184, EUR: 38.6215 };
  const MUH = [{ v: '600 05 001', n: 'Serbest Meslek Geliri', unit: 'Adet', price: 0 }, { v: '600 05 002', n: 'Danışmanlık Geliri', unit: 'Saat', price: 1500 }, { v: '600 05 003', n: 'Eğitim Geliri', unit: 'Gün', price: 12000 }];
  const HIZ = [{ v: 'HZM-101', n: 'Yazılım Danışmanlığı', unit: 'Saat', price: 1800 }, { v: 'HZM-102', n: 'Tasarım Hizmeti', unit: 'Saat', price: 1400 }, { v: 'HZM-103', n: 'Kullanıcı Eğitimi', unit: 'Gün', price: 12500 }];
  const ENT = [{ v: 'ESM-01', n: 'e-SMM Entegratörü (Uyumsoft)' }, { v: 'ESM-02', n: 'GİB Portal' }];
  const OZ = [{ v: 'PRJ', n: 'Proje Bazlı' }, { v: 'AYL', n: 'Aylık Hizmet' }, { v: 'TEK', n: 'Tek Seferlik' }];
  const STOPAJ = [{ v: 'STP-20', n: 'Serbest meslek stopajı', r: 20 }, { v: 'STP-0', n: 'Stopaj yok', r: 0 }];
  const KDV = [{ v: 'KDV-20', n: 'Genel oran', r: 20 }, { v: 'KDV-10', n: 'İndirimli oran', r: 10 }, { v: 'KDV-0', n: 'KDV yok', r: 0 }];
  const KES = { stopaj: STOPAJ, kdv: KDV };
  const rateOf = (k, code) => (KES[k].find((x) => x.v === code) || { r: 0 }).r;
  const STATE = { Hazır: 'open', Gönderildi: 'done', Onaylandı: 'done', İptal: 'cancel' };

  /* ---------- Kayıtlar ---------- */
  const L = (code, qty, price) => { const m = MUH.find((x) => x.v === code), x = m || HIZ.find((h) => h.v === code); return { tip: m ? 'Muhasebe' : 'Hizmet', code, name: x.n, unit: x.unit, qty, price: price || x.price }; };
  const M = (o) => ({ isyeri: 'ZDTEST', hareket: 'SMM-101', para: 'TRY', kur: 1, tipi: 'Asıl', entKod: 'ESM-01', oz1: '', oz2: '', stopaj: 'STP-20', kdv: 'KDV-20', yuv: 0, aciklama: '', not: '', gib: '', durum: 'Onaylandı', iptalTarih: '', seri: 'SMM', ...o, sira: String(+o.no.slice(7)) });
  const SEED = [
    M({ id: 4112, tarih: '2026-12-28', saat: '09:40', no: 'SMM2026000000024', cari: '120 1 003', hareket: 'SMM-102', durum: 'Hazır', lines: [L('600 05 002', 12)], aciklama: 'Aralık danışmanlık' }),
    M({ id: 4111, tarih: '2026-12-24', saat: '14:05', no: 'SMM2026000000023', cari: '120 1 004', hareket: 'SMM-103', durum: 'Gönderildi', oz1: 'TEK', lines: [L('HZM-103', 2)] }),
    M({ id: 4110, tarih: '2026-12-18', saat: '11:20', no: 'SMM2026000000022', cari: '120 1 001', oz1: 'PRJ', lines: [L('HZM-101', 20), L('HZM-102', 15)] }),
    M({ id: 4109, tarih: '2026-12-15', saat: '16:30', no: 'SMM2026000000021', cari: '120 1 006', lines: [L('600 05 001', 1, 18500)] }),
    M({ id: 4108, tarih: '2026-12-09', saat: '10:10', no: 'SMM2026000000020', cari: '120 1 010', stopaj: 'STP-0', lines: [L('HZM-102', 6)] }),
    M({ id: 4107, tarih: '2026-12-02', saat: '13:45', no: 'SMM2026000000019', cari: '120 1 003', hareket: 'SMM-102', oz1: 'AYL', lines: [L('600 05 002', 16)] }),
    M({ id: 4106, tarih: '2026-11-27', saat: '09:15', no: 'SMM2026000000018', cari: '120 1 005', durum: 'İptal', iptalTarih: '2026-11-28', lines: [L('600 05 001', 1, 9000)], aciklama: 'Yanlış cari, iptal edildi' }),
    M({ id: 4105, tarih: '2026-11-20', saat: '15:00', no: 'SMM2026000000017', cari: '120 1 002', hareket: 'SMM-103', lines: [L('600 05 003', 3)] }),
    M({ id: 4104, tarih: '2026-11-11', saat: '10:50', no: 'SMM2026000000016', cari: '120 1 001', lines: [L('HZM-101', 25)] }),
    M({ id: 4103, tarih: '2026-11-03', saat: '12:25', no: 'SMM2026000000015', cari: '120 1 003', hareket: 'SMM-102', oz1: 'AYL', lines: [L('600 05 002', 16)] }),
  ];
  // Gönderilen makbuzun GİB numarası belge numarasıyla aynıdır
  SEED.forEach((r) => { if (r.durum !== 'Hazır') r.gib = r.no; });
  const load = () => { try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (Array.isArray(s)) return s; } catch (e) { /* yoksay */ } return JSON.parse(JSON.stringify(SEED)); };
  const save = (l) => { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch (e) { /* yoksay */ } };

  // Makbuz hesabı: belge para biriminde, kuruşa yuvarlanır
  function calc(r) {
    const mal = round2(r.lines.reduce((s, l) => s + (l.qty || 0) * (l.price || 0), 0));
    const stopaj = round2(mal * rateOf('stopaj', r.stopaj) / 100), kdv = round2(mal * rateOf('kdv', r.kdv) / 100);
    const net = round2(mal - stopaj);
    return { mal, stopaj, net, kdv, tahsil: round2(net + kdv + (r.yuv || 0)) };
  }

  window.SMM = { ISYERI, HAREKET, CARI, PARA, KUR, MUH, HIZ, ENT, OZ, KES, STATE, rateOf, load, save, calc };
})();
