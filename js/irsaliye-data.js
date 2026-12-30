/* =========================================================
   girus · İrsaliye örnek kayıtları
   Liste (irsaliye.html) ve form (irsaliye-giris.html) aynı kayıtları kullanır.
   Formda kaydedilen irsaliye tarayıcıda saklanır ve listede görünür.
   ========================================================= */
(() => {
  const KEY = 'girus.irsaliyeList.v2';
  const K1 = { code: 'KOL-00000000001', name: 'Altın Kaplama Çelik Zirkon Minimal Kolye 40cm', unit: 'Adet', depot: 'DP001', price: 200 };
  const K2 = { code: 'KOL-00000000002', name: 'Altın Kaplama Çelik Zirkon Minimal Küpe', unit: 'Adet', depot: 'DP001', price: 200 };
  const B1 = { code: 'BLZ-002', name: 'Çelik Bileklik', unit: 'Adet', depot: 'DP002', price: 145 };
  const Y1 = { code: 'YZK-010', name: 'Taşlı Yüzük', unit: 'Adet', depot: 'DP002', price: 320 };
  const U1 = { code: 'KUP-005', name: 'Gümüş Halka Küpe', unit: 'Çift', depot: 'DP001', price: 180 };
  const S1 = { code: 'SET-001', name: 'Kolye-Küpe Hediye Seti', unit: 'Set', depot: 'DP001', price: 540 };
  const H1 = { code: 'HLH-012', name: 'İnce Zincir Halhal', unit: 'Adet', depot: 'DP002', price: 110 };
  const R1 = { code: 'BRS-003', name: 'İncili Broş', unit: 'Adet', depot: 'DP002', price: 95 };
  const ln = (base, qty, over = {}) => ({ ...base, qty, ...over });
  const R = (o) => ({ isyeri: 'ZDTEST', hareket: 'IRS-101', cari: '120 1 001', para: 'TRY', kur: 1, durum: 'İrsaliye', saat: '10:41', km: 'KM01', ...o });
  const EUR = { para: 'EUR', kur: 38.6215 }, USD = { para: 'USD', kur: 35.1840 };

  const SEED = [
    R({ id: 36024, tarih: '2026-12-26', saat: '16:05', no: 'ZDI2026000000048', cari: '120 1 003', km: 'KM03', lines: [ln(S1, 24), ln(U1, 40)] }),
    R({ id: 36023, tarih: '2026-12-26', saat: '11:20', no: 'ZDI2026000000047', cari: '120 1 001', lines: [ln(K1, 30), ln(K2, 30), ln(B1, 12)] }),
    R({ id: 36022, tarih: '2026-12-25', saat: '15:42', no: 'ZDI2026000000046', cari: '120 1 004', km: 'KM02', lines: [ln(H1, 60), ln(R1, 25)] }),
    R({ id: 36021, tarih: '2026-12-25', saat: '09:10', no: 'ZDI2026000000045', cari: '120 2 001', ...EUR, km: 'KM03', lines: [ln(K1, 120, { price: 5.4 }), ln(S1, 40, { price: 14.2 })] }),
    R({ id: 36020, tarih: '2026-12-24', saat: '17:30', no: 'ZDI2026000000044', cari: '120 1 002', lines: [ln(Y1, 18), ln(U1, 22)] }),
    R({ id: 36019, tarih: '2026-12-24', saat: '13:55', no: 'ZDI2026000000043', cari: '120 1 005', hareket: 'IRS-104', km: 'KM03', lines: [ln(Y1, 35), ln(S1, 10)] }),
    R({ id: 36018, tarih: '2026-12-23', saat: '10:12', no: 'ZDI2026000000042', siparis: 'SAS2026000000029', cari: '320 1 002', hareket: 'IRS-201', lines: [ln(B1, 300, { price: 62 }), ln(H1, 200, { price: 41 })] }),
    R({ id: 36017, tarih: '2026-12-22', saat: '14:48', no: 'ZDI2026000000041', cari: '120 1 006', km: 'KM02', lines: [ln(K2, 45), ln(R1, 30)] }),
    R({ id: 36016, tarih: '2026-12-22', saat: '09:35', no: 'ZDI2026000000040', cari: '120 1 010', lines: [ln(K1, 16), ln(B1, 16), ln(U1, 16)] }),
    R({ id: 36015, tarih: '2026-12-20', saat: '16:20', no: 'ZDI2026000000039', cari: '120 1 001', lines: [ln(S1, 12)] }),
    R({ id: 36014, tarih: '2026-12-19', saat: '11:05', no: 'ZDI2026000000038', cari: '120 1 003', km: 'KM03', lines: [ln(Y1, 28), ln(H1, 40)] }),
    R({ id: 36013, tarih: '2026-12-18', saat: '15:15', no: 'ZDI2026000000037', cari: '120 3 001', ...USD, km: 'KM02', lines: [ln(K2, 200, { price: 4.9 }), ln(U1, 150, { price: 4.3 })] }),
    R({ id: 36012, tarih: '2026-12-18', saat: '10:00', no: 'ZDI2026000000036', siparis: 'SAS2026000000028', cari: '320 1 001', hareket: 'IRS-201', lines: [ln(K1, 150, { price: 120 })] }),
    R({ id: 36011, tarih: '2026-12-17', saat: '13:40', no: 'ZDI2026000000035', cari: '120 1 004', km: 'KM02', lines: [ln(B1, 50), ln(R1, 20)] }),
    R({ id: 36010, tarih: '2026-12-16', saat: '09:25', no: 'ZDI2026000000034', cari: '120 1 002', hareket: 'IRS-105', lines: [ln(Y1, 4), ln(U1, 6)] }),
    R({ id: 36009, tarih: '2026-12-15', saat: '16:50', no: 'ZDI2026000000033', cari: '120 1 006', km: 'KM02', durum: 'Faturalandı', lines: [ln(S1, 20)] }),
    R({ id: 36008, tarih: '2026-12-12', saat: '12:30', no: 'ZDI2026000000032', cari: '120 1 005', durum: 'Faturalandı', lines: [ln(K1, 25), ln(K2, 25)] }),
    R({ id: 36007, tarih: '2026-12-10', saat: '10:45', no: 'ZDI2026000000031', cari: '120 1 001', durum: 'Faturalandı', lines: [ln(B1, 40), ln(H1, 30)] }),
    R({ id: 36006, tarih: '2026-12-08', saat: '14:05', no: 'ZDI2026000000030', cari: '120 2 001', ...EUR, km: 'KM03', durum: 'Faturalandı', lines: [ln(S1, 60, { price: 14.2 })] }),
    R({ id: 36005, tarih: '2026-12-05', saat: '11:15', no: 'ZDI2026000000029', cari: '120 1 010', durum: 'Faturalandı', lines: [ln(U1, 35), ln(Y1, 10)] }),
    R({ id: 36004, tarih: '2026-12-03', saat: '09:50', no: 'ZDI2026000000028', cari: '320 1 002', hareket: 'IRS-201', durum: 'Faturalandı', lines: [ln(R1, 400, { price: 38 })] }),
    R({ id: 36003, tarih: '2026-12-01', saat: '15:30', no: 'ZDI2026000000027', cari: '120 1 003', km: 'KM03', durum: 'Faturalandı', lines: [ln(K1, 18), ln(S1, 8)] }),
    R({ id: 35998, tarih: '2026-11-28', saat: '13:10', no: 'ZDI2026000000026', cari: '120 1 004', km: 'KM02', durum: 'Faturalandı', lines: [ln(H1, 80)] }),
    R({ id: 35992, tarih: '2026-11-25', saat: '10:20', no: 'ZDI2026000000025', cari: '120 1 002', durum: 'Faturalandı', lines: [ln(K2, 14), ln(B1, 14)] }),
  ];

  const CARI = {
    '120 1 001': 'Elmas Bijüteri', '120 1 002': 'Lale Bijüteri', '120 1 003': 'Mavi Takı Ltd. Şti.', '120 1 004': 'Yıldız Aksesuar A.Ş.',
    '120 1 005': 'Defne Mücevherat', '120 1 006': 'Atlas Moda Tekstil', '120 1 010': 'Pembe Bijüteri',
    '120 2 001': 'Bella Bijoux GmbH', '120 3 001': 'Coral Accessories LLC', '320 1 001': 'Tedarikçi 1', '320 1 002': 'Çelik Takı Üretim A.Ş.',
  };
  const HAREKET = { 'IRS-101': 'Satış İrsaliyesi', 'IRS-104': 'Konsinye Çıkış İrsaliyesi', 'IRS-105': 'Satış İade İrsaliyesi', 'IRS-201': 'Alış İrsaliyesi', 'IRS-205': 'Alış İade İrsaliyesi' };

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
  const total = (r) => (r.matrah != null ? r.matrah : 0) || r.lines.reduce((s, l) => s + l.qty * l.price, 0);

  // Siler; siparişten geldiyse sevk edilen miktar siparişe geri döner
  function sil(id) { const l = load(), r = l.find((x) => x.id === id); if (!r) return; save(l.filter((x) => x.id !== id)); if (r.siparis && window.SIPARIS && window.SIPARIS.sevkFark) window.SIPARIS.sevkFark(r.siparis, r.lines, []); }

  // Modül parametreleri: irsaliye ne zamana kadar faturalanabilir? Engel yoksa boş döner
  function faturaEngel(r, t) {
    const p = (k) => window.TANIM && window.TANIM.param && window.TANIM.param(k), gun = Math.round((new Date(t) - new Date(r.tarih)) / 864e5), sure = parseInt(p('irs.sure'), 10);
    if (t < r.tarih) return `${r.no}: fatura tarihi irsaliye tarihinden önce olamaz`;
    if (p('irs.yil') && t.slice(0, 4) !== r.tarih.slice(0, 4)) return `${r.no} başka yıla ait; yıl atlayan irsaliye faturalanamaz (modül parametresi)`;
    if (p('irs.ay') && t.slice(0, 7) !== r.tarih.slice(0, 7)) return `${r.no} başka aya ait; ay atlayan irsaliye faturalanamaz (modül parametresi)`;
    return sure && gun > sure ? `${r.no} üzerinden ${gun} gün geçti; en geç ${sure} günde faturalanabilir (modül parametresi)` : '';
  }

  window.IRSALIYE = { faturaEngel, sil, load, save, total, CARI, HAREKET, KEY };
})();
