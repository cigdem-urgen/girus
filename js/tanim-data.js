/* =========================================================
   girus · Tanım kayıtları (birim, marka, depo, fiyat listesi…) ve barkod çizimi
   Her tanım localStorage'da girus.tanim.<ad> altında durur; ilk açılışta SEED kullanılır.
   ========================================================= */
(() => {
  const O = window.ORTAK, Y = String(new Date().getFullYear());
  const C128 = '1740 1644 1638 1176 1164 1100 1224 1220 1124 1608 1604 1572 1436 1244 1230 1484 1260 1254 1650 1628 1614 1764 1652 1902 1868 1836 1830 1892 1844 1842 1752 1734 1590 1304 1112 1094 1416 1128 1122 1672 1576 1570 1464 1422 1134 1496 1478 1142 1910 1678 1582 1768 1762 1774 1880 1862 1814 1896 1890 1818 1914 1602 1930 1328 1292 1200 1158 1068 1062 1424 1412 1232 1218 1076 1074 1554 1616 1978 1556 1146 1340 1212 1182 1508 1268 1266 1956 1940 1938 1758 1782 1974 1400 1310 1118 1512 1506 1960 1954 1502 1518 1886 1966 1668 1680 1692'.split(' ').map((n) => (+n).toString(2).padStart(11, '0'));
  const EL = 'LLLLLL LLGLGG LLGGLG LLGGGL LGLLGG LGGLLG LGGGLL LGLGLG LGLGGL LGGLGL'.split(' '), ES = '0001101 0011001 0010011 0111101 0100011 0110001 0101111 0111011 0110111 0001011'.split(' ');
  const ters = (s) => [...s].map((c) => (c === '1' ? '0' : '1')).join(''), cevir = (s) => [...s].reverse().join('');
  /* ---------- Barkod ---------- */
  const kontrol = (s) => (10 - ([...s].reverse().reduce((t, c, i) => t + +c * (i % 2 ? 1 : 3), 0) % 10)) % 10;
  const eanMi = (s) => /^\d{13}$/.test(s) && kontrol(s.slice(0, 12)) === +s[12];
  const uret = (onek, no) => { const g = onek + String(no).padStart(12 - onek.length, '0'); return g + kontrol(g); };
  function bitler(s) {
    if (eanMi(s)) { const d = [...s].map(Number), p = EL[d[0]]; return '101' + d.slice(1, 7).map((n, i) => (p[i] === 'L' ? ES[n] : cevir(ters(ES[n])))).join('') + '01010' + d.slice(7).map((n) => ters(ES[n])).join('') + '101'; }
    // EAN-13 değilse Code 128 (B)
    const v = [...s].map((c) => c.charCodeAt(0) - 32); if (!s || v.some((n) => n < 0 || n > 94)) return '';
    return [104, ...v, v.reduce((t, n, i) => t + n * (i + 1), 104) % 103].map((n) => C128[n]).join('') + '1100011101011';
  }
  function barkodSvg(s, boy = 40) {
    const b = bitler(s), n = b.length + 20; if (!b) return ''; let x = '';
    for (let i = 0; i < b.length; i += 1) if (b[i] === '1') { let w = 1; while (b[i + w] === '1') w += 1; x += `<rect x="${i + 10}" y="0" width="${w}" height="${boy}"/>`; i += w; }
    return `<svg viewBox="0 0 ${n} ${boy}" preserveAspectRatio="none" shape-rendering="crispEdges" role="img" aria-label="Barkod ${O.esc(s)}">${x}</svg>`;
  }

  /* ---------- İlk kayıtlar (örnek) ---------- */
  const L = (alanlar, l) => l.map((x, i) => ({ id: i + 1, aktif: true, ...Object.fromEntries(alanlar.split(' ').map((a, j) => [a, x[j]])) }));
  const FL = (l) => l.map(([code, fiyat]) => ({ code, fiyat, isk: 0 })), F1 = [['KOL-00000000001', 200], ['KOL-00000000002', 200], ['BLZ-002', 145], ['YZK-010', 320], ['KUP-005', 180], ['SET-001', 540], ['HLH-012', 110], ['BRS-003', 95]];
  const SEED = {
    birimTip: L('kod ad kategori', [['ADET', 'Adet birimleri', 'Sayılabilir'], ['AGIRLIK', 'Ağırlık birimleri', 'Ağırlık'], ['UZUNLUK', 'Uzunluk birimleri', 'Uzunluk']]),
    birim: L('kod ad tip hassasiyet ulus temel', [['Adet', 'Adet', 'ADET', 0, 'C62', ''], ['Çift', 'Çift', 'ADET', 0, 'PR', ''], ['Set', 'Set', 'ADET', 0, 'SET', ''], ['Koli', 'Koli', 'ADET', 0, 'CT', ''], ['Gr', 'Gram', 'AGIRLIK', 2, 'GRM', 1], ['Kg', 'Kilogram', 'AGIRLIK', 3, 'KGM', 1000], ['Mt', 'Metre', 'UZUNLUK', 2, 'MTR', 1]]),
    marka: L('kod ad b2b', [['GİRUS', 'Girus Takı', true], ['LUNA', 'Luna Örnek Marka', true], ['PERA', 'Pera Örnek Marka', false]]),
    model: L('kod ad marka', [['MNM', 'Minimal', 'GİRUS'], ['KLS', 'Klasik', 'GİRUS'], ['YAZ', 'Yaz Koleksiyonu', 'LUNA']]),
    depo: L('kod ad isyeri negatif', [['DP001', 'Merkez Depo', 'ZDTEST', 'Uyar'], ['DP002', 'Şube Depo', 'ZDTEST', 'Uyar'], ['DP003', 'Hammadde Depo', 'ZDTEST', 'Uyar']]),
    parti: L('kod stok isyeri min max bas bit', [['PRT-2601', 'YZK-010', 'ZDTEST', 10, 300, `${Y}-01-01`, `${Y}-12-31`], ['PRT-2602', 'SET-001', 'ZDTEST', 5, 250, `${Y}-11-01`, '']]),
    hizmetGrup: L('kod ad', [['HIZMET', 'Satılan hizmetler'], ['GIDER', 'Giderler'], ['MALZEME', 'Sarf malzemeleri']]),
    hizmet: L('kod ad tip grup birim kdv ent', [['HZM-201', 'Hediye Paketleme', 'Satış', 'HIZMET', 'Adet', '20', '600 01 001'], ['HZM-202', 'Kişiye Özel Yazı', 'Satış', 'HIZMET', 'Adet', '20', '600 01 001'], ['760 01 001', 'Nakliye Gideri', 'Alış', 'GIDER', 'Adet', '20', '760 01 001'], ['770 01 010', 'Ofis Giderleri', 'Alış', 'GIDER', 'Adet', '20', '770 01 010']]),
    isyeriHizmet: L('isyeri hizmet ent ihracat', [['ZDTEST', 'HZM-201', '600 01 001', ''], ['ZDTEST', '760 01 001', '760 01 001', 'Nakliye']]),
    ambalaj: L('kod ad en boy yuk agirlik stoklar', [['KUTU-S', 'Küçük takı kutusu', 8, 8, 4, 0.05, [{ code: 'KUP-005' }, { code: 'YZK-010' }]], ['KUTU-M', 'Set kutusu', 16, 16, 5, 0.12, [{ code: 'SET-001' }]]]),
    tedarik: L('kod ad tur', [['SAT', 'Satın alınan ürün', 'Satınalma'], ['URT', 'Atölyede üretilen', 'Üretim']]),
    vadeGrup: L('kod ad gun isk', [['STD', 'Standart ürünler', 30, 0], ['KMP', 'Kampanyalı ürünler', 0, 5]]),
    stokTip: L('kod ad tip grup', [['TM', 'Ticari mal', 'Ticari Mal', 'Satılabilir'], ['MM', 'Mamul', 'Mamul', 'Satılabilir'], ['SRF', 'Sarf malzemesi', 'Sarf', 'İç kullanım']]),
    etiket: L('isyeri tur ad', [['ZDTEST', 'Özellik 1', 'Renk'], ['ZDTEST', 'Özellik 2', 'Ölçü'], ['ZDTEST', 'Özellik 3', 'Taş']]),
    ozellik: L('kod ad grup stok acik', [['ALTIN', 'Altın', 'Özellik 1', '', ''], ['GUMUS', 'Gümüş', 'Özellik 1', '', ''], ['ROSE', 'Rose', 'Özellik 1', '', ''], ['14', '14 numara', 'Özellik 2', 'YZK-010', 'Yalnız yüzük'], ['16', '16 numara', 'Özellik 2', 'YZK-010', 'Yalnız yüzük'], ['ZRK', 'Zirkon', 'Özellik 3', '', '']]),
    firmaOzellik: L('firma ozellik acik', [['ZDTEST', 'ALTIN', ''], ['ZDTEST', 'GUMUS', ''], ['ZDTEST', 'ROSE', '']]),
    bagimsizBirim: L('kod stok', [['PALET', 'SET-001'], ['ASKI', 'KOL-00000000001']]),
    caprazTip: L('kod ad tur cari', [['MUS', 'Müşteri stok kodu', 'Müşteri', true], ['TED', 'Tedarikçi stok kodu', 'Tedarikçi', true], ['PZR', 'Pazaryeri kodu', 'Genel', false]]),
    capraz: L('cari tip acik lines', [['120 1 001', 'MUS', 'Elmas sipariş kodları', [{ code: 'KOL-00000000001', ckod: 'ELM-KLY-40' }, { code: 'SET-001', ckod: 'ELM-SET-1' }]], ['320 1 001', 'TED', 'Tedarikçi katalog kodları', [{ code: 'BLZ-002', ckod: 'T1-8842' }]]]),
    kodSablon: L('kod ad onek ayrac hane son', [['KOLYE', 'Kolye kodları', 'KOL', '-', 11, 2], ['YUZUK', 'Yüzük kodları', 'YZK', '-', 3, 10], ['GENEL', 'Diğer ürünler', 'URN', '-', 5, 0]]),
    firmaStok: L('firma stok', F1.map(([c]) => ['ZDTEST', c])),
    isyeriStok: L('isyeri stok tedarik negatif ent', F1.map(([c]) => ['ZDTEST', c, 'SAT', 'Depodaki gibi', '153 01 001'])),
    kullanilabilir: L('ad sira eticaret rezerv', [['Eldeki stok', 1, false, false], ['Satılabilir stok', 2, true, true]]),
    fiyatKod: L('kod ad', [['PRK', 'Perakende satış'], ['TPT', 'Toptan satış'], ['IHR', 'İhracat (EUR)'], ['ALS', 'Tedarikçi alış']]),
    cariFiyatGrup: L('kod ad tip cariler', [['TOPTAN', 'Toptan müşteriler', 'Müşteri', [{ cari: '120 1 004' }, { cari: '120 1 001' }]], ['IHRACAT', 'İhracat müşterileri', 'Müşteri', [{ cari: '120 2 001' }]], ['TEDARIK', 'Ana tedarikçiler', 'Tedarikçi', [{ cari: '320 1 001' }, { cari: '320 1 002' }]]]),
    stokFiyatGrup: L('kod ad', [['STANDART', 'Standart fiyatlı ürünler'], ['OZEL', 'Özel fiyatlı ürünler']]),
    fiyatKosul: L('kod ad alan islem dO dM', [['PESIN', 'Peşin ödeme fiyatı', 'odeme', 'Eşit', 'PES', ''], ['TOP100', '100 adet ve üzeri', 'miktar', 'En az', '', 100]]),
    fiyatListe: L('kod ad yon para kdv grup bas bit lines', [
      ['PRK', 'Perakende satış', 'Satış', 'TRY', 'Hariç', '', `${Y}-01-01`, '', FL(F1)], ['TPT', 'Toptan satış', 'Satış', 'TRY', 'Hariç', 'TOPTAN', `${Y}-01-01`, '', FL(F1.map(([c, f]) => [c, f * 0.9]))],
      ['IHR', 'İhracat (EUR)', 'Satış', 'EUR', 'Hariç', 'IHRACAT', `${Y}-01-01`, `${Y}-12-31`, FL([['KOL-00000000001', 5.4], ['KOL-00000000002', 5.4], ['SET-001', 14.2]])], ['ALS', 'Tedarikçi alış', 'Alış', 'TRY', 'Hariç', 'TEDARIK', `${Y}-01-01`, `${Y}-11-30`, FL([['KOL-00000000001', 118], ['BLZ-002', 62], ['KUP-005', 104]])]]),
    nakliyeci: L('kod ad yetkili tel mail acik', [['NK001', 'Örnek Kargo A.Ş.', 'Selin Ak', '0212 000 10 10', 'operasyon@ornekkargo.example', ''], ['NK002', 'Deneme Lojistik Ltd.', 'Okan Er', '0216 000 20 20', 'sevkiyat@denemelojistik.example', 'Parça yük']]),
    nakliyeSekli: L('kod ad tip', [['KRG', 'Kargo', 'Karayolu'], ['KMY', 'Kendi aracımız', 'Karayolu'], ['ALC', 'Alıcı teslim alır', 'Teslim'], ['HVA', 'Hava kargo', 'Havayolu']]),
    sofor: L('ad cari tel acik', [['Mehmet Kaya', '', '0532 000 11 22', ''], ['Ali Demir', '', '0533 000 33 44', 'SRC-4 belgeli']]),
    arac: L('kod ad cari sofor acik', [['34 ABC 123', 'Kamyonet', '', 'Mehmet Kaya', ''], ['34 TIR 45', 'Çekici', '', 'Ali Demir', 'Dorse: 34 DRS 45']]),
    teklifRef: L('seri isyeri bas bit son', [['TRF', 'ZDTEST', `${Y}-01-01`, `${+Y + 1}-12-31`, 5]]),
    barkodParam: L('marka parti oz1 oz2 oz3', [['GİRUS', false, true, true, false]]),
    barkodSablon: L('ad onek son isyeri kategori', [['Genel ürün barkodu', '869000000', 8, 'ZDTEST', '']]),
    terazi: L('ad firma onek kodHane agHane', [['Gram ile satılan zincirler', 'ZDTEST', '27', 5, 5]]),
  };
  const AD = (k) => 'girus.tanim.' + k, load = (k) => O.read(AD(k), null) || SEED[k] || [], save = (k, l) => O.write(AD(k), l);
  const ops = (k, hepsi) => load(k).filter((r) => hepsi || r.aktif !== false).map((r) => ({ v: r.kod, n: r.ad })), ad = (k, v) => (load(k).find((r) => r.kod === v) || { ad: v || '' }).ad;
  const ekle = (k, r) => { const l = load(k), x = { ...r, id: l.reduce((m, y) => Math.max(m, y.id), 0) + 1 }; save(k, [...l, x]); return x; };
  const guncelle = (k, id, x) => save(k, load(k).map((r) => (r.id === id ? { ...r, ...x } : r)));
  const etiket = (n) => (load('etiket').find((r) => r.tur === `Özellik ${n}` && r.aktif !== false) || { ad: `Özellik ${n}` }).ad;
  // Cari kartta değişen adlar ve yeni cariler bütün ekranlara yansır
  if (window.IRSALIYE) load('cari').forEach((c) => { window.IRSALIYE.CARI[c.kod] = c.ad; });
  window.TANIM = { SEED, load, save, ops, ad, ekle, guncelle, etiket, eanMi, uret, bitler, barkodSvg };
})();
