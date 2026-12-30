/* =========================================================
   girus · Finans ve muhasebe verisi
   Finans fişleri, çek/senet pozisyonları ve krediler tarayıcıda saklanır. Kasa, banka, cari ve
   muhasebe bakiyelerinin hepsi buradaki yevmiye() satırlarından hesaplanır; ayrıca bakiye tutulmaz.
   Tanımlar (kasa, banka hesabı, cari kart…) js/tanim-data.js deposundadır. Kayıtlar örnektir.
   ========================================================= */
(() => {
  // Stok, bakiye ve muhasebe hesabı veri yetkisinden etkilenmez: süzülmemiş kayıtlar okunur
  const tam = (D) => (D._tam || D.load)();
  const E = window.EBELGE, F = window.FATURA, I = window.IRSALIYE, T = window.TANIM, O = window.ORTAK, { round2, read, write } = O;
  const y = String(new Date().getFullYear()), KUR = T.sonKur ? T.sonKur() : { TRY: 1, EUR: 38.6215, USD: 35.184 };
  // Aynı ekran çizimi içinde yevmiye bir kez hesaplanır; her kayıtta sıfırlanır
  let onbellek = null; const sifirla = () => { onbellek = null; };

  /* ---------- Tanımların ilk kayıtları ---------- */
  const L = (alanlar, l) => l.map((x, i) => ({ id: i + 1, aktif: true, ...Object.fromEntries(alanlar.split(' ').map((a, j) => [a, x[j]])) }));
  const GR = { '120 1 001': ['TOPTAN', 'ELMAS', 'V30'], '120 1 002': ['PERAKENDE', '', 'PSN'], '120 1 003': ['TOPTAN', '', 'V30'], '120 1 004': ['TOPTAN', '', 'V30'], '120 1 006': ['TOPTAN', '', 'V3060'], '120 2 001': ['IHRACAT', '', 'V60'], '120 3 001': ['IHRACAT', '', 'V30'], '320 1 001': ['TEDARIK', '', 'V60'], '320 1 002': ['TEDARIK', '', 'V60'] };
  // Müstahsil üreticileri de caridir: makbuzları cari hesaba ve muhasebeye işlenir
  const URET = () => (window.MUSTAHSIL ? window.MUSTAHSIL.URETICI : {}), uretTc = (kod) => (Object.entries((window.MUSTAHSIL || {}).TC || {}).find(([, k]) => k === kod) || [''])[0], uretKart = (kod, ad) => ({ aktif: true, kod, ad, tur: 'Tedarikçi', grup: 'TEDARIK', kisi: 'G', vkn: uretTc(kod), gercekAd: ad.split(' ').slice(0, -1).join(' ') || ad, gercekSoyad: ad.split(' ').pop(), vd: '', ulke: 'Türkiye', il: '', adres: '', tel: '', mail: '', temsilci: '', odeme: 'PSN', para: 'TRY', riskGrup: '', kara: false, muh: kod, acik: 'Müstahsil üreticisi' });
  T.SEED.cari = Object.keys(I.CARI).filter((k) => !(k in URET())).map((kod, i) => { const k = E.CK[kod] || {}, g = GR[kod] || ['PERAKENDE', '', 'V30']; return { id: i + 1, aktif: true, kod, ad: I.CARI[kod], tur: kod.startsWith('320') ? 'Tedarikçi' : 'Müşteri', grup: g[0], vkn: k.vkn || '', vd: k.vkn ? 'Örnek V.D.' : '', ulke: k.ulke || 'Türkiye', il: k.il === '-' ? '' : k.il || '', adres: `Örnek Mah. Deneme Cad. No: ${i + 3}`, tel: '', mail: k.mail || '', temsilci: k.tem || '', odeme: g[2], para: kod.startsWith('120 2') ? 'EUR' : kod.startsWith('120 3') ? 'USD' : 'TRY', riskGrup: '', kara: false, muh: kod, acik: '' }; });
  { const y0 = new Date().getFullYear(), C = (k, x) => { const c = T.SEED.cari.find((r) => r.kod === k); if (c) Object.assign(c, x); };
    C('120 1 001', { sevkAdres: [{ tur: 'SEV', ad: 'Merkez depo', adres: 'Örnek Mah. Depo Sok. No: 4', il: 'İstanbul', ilce: 'Ümraniye', posta: '34760', vars: true }, { tur: 'SUB', ad: 'Kadıköy mağaza', adres: 'Deneme Cad. No: 12', il: 'İstanbul', ilce: 'Kadıköy', posta: '34710' }] });
    C('120 1 006', { iskonto: [{ yon: 'Satış', bas: `${y0}-01-01`, bit: `${y0 + 1}-12-31`, k1: 'KMP5', k2: '', k3: '' }] }); }
  Object.assign(T.SEED, {
    kasa: L('kod ad para muh firma negatif', [['TRL KASA', 'TL Kasa İşlemleri', 'TRY', '100 1 1 00', 'ZDTEST', 'Engelle'], ['EUR KASA', 'EUR Kasa İşlemleri', 'EUR', '100 2 002', 'ZDTEST', 'Engelle'], ['USD KASA', 'USD Kasa İşlemleri', 'USD', '100 2 001', 'ZDTEST', 'Engelle']]).concat([{ id: 4, kod: 'ESKİ KASA', ad: 'Kapatılan Şube Kasası', para: 'TRY', muh: '100 1 1 00', firma: 'ZDTEST', negatif: 'Engelle', aktif: false }]),
    banka: [
      { id: 11, kod: '1000000001', ad: 'Örnek Banka TL Vadesiz', iban: 'TR00 0000 0000 0010 0000 0000 01', para: 'TRY', bkod: '9001', bad: 'Örnek Banka A.Ş.', skod: '001', sad: 'Merkez Şube', muh: '102 1 001', tip: 'VDZ', nakit: true, limit: 0, firma: 'ZDTEST', aktif: true },
      { id: 12, kod: '1000000002', ad: 'Örnek Banka USD', iban: 'TR00 0000 0000 0010 0000 0000 02', para: 'USD', bkod: '9001', bad: 'Örnek Banka A.Ş.', skod: '001', sad: 'Merkez Şube', muh: '102 2 001', tip: 'VDZ', nakit: true, limit: 0, firma: 'ZDTEST', aktif: true },
      { id: 13, kod: '2000000001', ad: 'Deneme Katılım TL', iban: 'TR00 0000 0000 0020 0000 0000 01', para: 'TRY', bkod: '9002', bad: 'Deneme Katılım Bankası', skod: '014', sad: 'Sanayi Şubesi', muh: '102 1 002', tip: 'CEK', nakit: true, limit: 50000, firma: 'ZDTEST', aktif: true },
      { id: 14, kod: '1000000009', ad: 'Örnek Banka eski hesap', iban: '', para: 'TRY', bkod: '9001', bad: 'Örnek Banka A.Ş.', skod: '001', sad: 'Merkez Şube', muh: '102 1 001', tip: 'VDZ', nakit: false, limit: 0, firma: 'ZDTEST', aktif: false },
    ],
    hesapTip: L('kod ad', [['VDZ', 'Vadesiz'], ['VDL', 'Vadeli'], ['CEK', 'Çek hesabı'], ['KRD', 'Kredi hesabı']]),
    cariGrup: L('kod ad tur', [['TOPTAN', 'Toptan müşteriler', 'Müşteri'], ['PERAKENDE', 'Mağaza müşterileri', 'Müşteri'], ['IHRACAT', 'İhracat müşterileri', 'Müşteri'], ['TEDARIK', 'Mal tedarikçileri', 'Tedarikçi']]),
    riskGrup: L('kod ad limit para', [['BIJU', 'Bijüteri zinciri', 150000, 'TRY']]),
    riskLimit: L('cari limit acikLimit cekLimit para davranis', [['120 1 001', 150000, 60000, 100000, 'TRY', 'Uyar'], ['120 1 003', 80000, 30000, 20000, 'TRY', 'Uyar'], ['120 1 004', 40000, 15000, 25000, 'TRY', 'Engelle'], ['120 2 001', 2500, 0, 0, 'EUR', 'Uyar']]),
    odemePlan: L('kod ad satir', [['PSN', 'Peşin', [{ gun: 0, oran: 100 }]], ['V30', '30 gün', [{ gun: 30, oran: 100 }]], ['V60', '60 gün', [{ gun: 60, oran: 100 }]], ['V3060', '30/60 gün iki taksit', [{ gun: 30, oran: 50 }, { gun: 60, oran: 50 }]]]).concat([{ id: 5, aktif: true, kod: 'AY15', ad: 'İzleyen ayın 15’i', tip: 'ay', izAy: 1, izGun: 15, satir: [{ gun: 0, oran: 100 }] }]),
    cariBanka: L('cari banka sube iban para varsayilan', [['320 1 001', 'Örnek Banka A.Ş.', 'Merkez Şube', 'TR00 0000 0000 0030 0000 0000 11', 'TRY', true], ['320 1 002', 'Deneme Katılım Bankası', 'Sanayi Şubesi', 'TR00 0000 0000 0030 0000 0000 12', 'TRY', true]]),
    adresTur: L('kod ad', [['FAT', 'Fatura adresi'], ['SEV', 'Sevk adresi'], ['MRK', 'Merkez'], ['SUB', 'Şube']]),
    aktiviteTur: L('kod ad', [['ARM', 'Telefon görüşmesi'], ['ZYR', 'Müşteri ziyareti'], ['TAH', 'Tahsilat takibi'], ['FUR', 'Fuar'], ['RSK', 'Risk limiti']]),
    aktivite: [{ id: 1, tarih: `${y}-12-22`, tur: 'TAH', cari: '120 1 004', temsilci: 'AYILMAZ', konu: 'Vadesi geçen fatura', sonuc: 'Hafta sonuna kadar ödeyecek', sonraki: `${y}-12-30`, durum: 'Açık' }, { id: 2, tarih: `${y}-12-15`, tur: 'ZYR', cari: '120 1 001', temsilci: 'CURGEN', konu: 'Yeni koleksiyon tanıtımı', sonuc: 'Numune istendi', sonraki: '', durum: 'Tamamlandı' }],
    bankaParam: L('bkod kod ad tip karsi', [['9001', 'NTRF', 'Havale / EFT', 'Havale', ''], ['9001', 'NCHG', 'Masraf ve komisyon', 'Banka Masrafı', '780 01 001'], ['9001', 'NINT', 'Faiz', 'Mahsup', '642 01 001'], ['9002', 'NTRF', 'Havale / EFT', 'Havale', ''], ['9002', 'NCHG', 'Masraf ve komisyon', 'Banka Masrafı', '780 01 001']]),
    bankaPara: L('bkod bpara para', [['9001', 'TL', 'TRY'], ['9001', 'USD', 'USD'], ['9002', 'TRL', 'TRY']]),
    isyeriBanka: L('isyeri hesap', [['ZDTEST', '1000000001'], ['ZDTEST', '1000000002'], ['ZDTEST', '2000000001']]),
    kesideci: L('ad vkn vd il tel limit', [['Elmas Bijüteri', '1111111101', 'Örnek V.D.', 'İstanbul', '', 100000], ['Yıldız Aksesuar A.Ş.', '1111111104', 'Örnek V.D.', 'Bursa', '', 50000], ['Lale Bijüteri', '1111111102', 'Örnek V.D.', 'Ankara', '', 0]]),
    pozGrup: L('kod ad', [['BEKLEYEN', 'Vadesi beklenenler'], ['KAPANAN', 'Kapananlar'], ['SORUNLU', 'Takipteki belgeler']]),
    poz: L('kod ad grup yon risk', [['PRT', 'Portföyde', 'BEKLEYEN', 'Alınan', true], ['BNK', 'Tahsile Verildi', 'BEKLEYEN', 'Alınan', true], ['TEM', 'Teminata Verildi', 'BEKLEYEN', 'Alınan', true], ['CIR', 'Ciro Edildi', 'BEKLEYEN', 'Alınan', true], ['TAH', 'Tahsil Edildi', 'KAPANAN', 'Alınan', false], ['IAD', 'İade Edildi', 'KAPANAN', 'Alınan', false], ['KRS', 'Karşılıksız', 'SORUNLU', 'Alınan', false], ['VRL', 'Verildi', 'BEKLEYEN', 'Verilen', false], ['ODN', 'Ödendi', 'KAPANAN', 'Verilen', false], ['DON', 'Geri Alındı', 'KAPANAN', 'Verilen', false], ['BOS', 'Kullanılmadı', 'BEKLEYEN', 'Verilen', false], ['IPT', 'İptal Edildi', 'KAPANAN', 'Verilen', false]]),
    firmaPoz: L('firma poz hesap', [['ZDTEST', 'PRT', '101 01 001'], ['ZDTEST', 'BNK', '101 02 001'], ['ZDTEST', 'TEM', '101 03 001'], ['ZDTEST', 'VRL', '103 01 001']]),
    portfoyNo: L('isyeri tur yon seri son', [['ZDTEST', 'Çek', 'Alınan', 'PF-', 122], ['ZDTEST', 'Senet', 'Alınan', 'SN-', 42], ['ZDTEST', 'Çek', 'Verilen', 'FÇ-', 5], ['ZDTEST', 'Senet', 'Verilen', 'FS-', 0]]),
    nakitGrup: L('kod ad yon', [['TAHSILAT', 'Müşteri tahsilatları', 'Giriş'], ['TEDARIKCI', 'Tedarikçi ödemeleri', 'Çıkış'], ['SABIT', 'Sabit giderler', 'Çıkış'], ['FINANS', 'Kredi ve finansman', 'Çıkış']]),
    nakitKod: L('kod ad grup kesin', [['TH01', 'Cari tahsilat', 'TAHSILAT', 'Kesin'], ['OD01', 'Tedarikçi ödemesi', 'TEDARIKCI', 'Kesin'], ['KR01', 'Kira', 'SABIT', 'Tahmini'], ['MS01', 'Maaş ve SGK', 'SABIT', 'Tahmini'], ['VR01', 'Vergi', 'SABIT', 'Tahmini'], ['FN01', 'Kredi taksiti', 'FINANS', 'Kesin']]),
    firmaNakit: L('firma nakit', [['ZDTEST', 'KR01'], ['ZDTEST', 'MS01'], ['ZDTEST', 'VR01']]),
    tahminiNakit: L('isyeri nakit vade para tutar odenen karsi acik', [['ZDTEST', 'KR01', `${+y + 1}-01-05`, 'TRY', 45000, 0, '770 01 010', 'Mağaza kirası'], ['ZDTEST', 'MS01', `${+y + 1}-01-08`, 'TRY', 128000, 0, '770 01 010', 'Ocak maaşları'], ['ZDTEST', 'VR01', `${+y + 1}-01-28`, 'TRY', 36500, 0, '391 01 020', 'KDV ödemesi'], ['ZDTEST', 'TH01', `${+y + 1}-01-20`, 'EUR', 1500, 0, '120 2 001', 'Fuar siparişi avansı']]),
    nakitSablon: L('kod ad fatura cek kredi tahmini siparis', [['GENEL', 'Bütün kaynaklar', true, true, true, true, false], ['KESIN', 'Yalnız kesinleşenler', true, true, true, false, false], ['GENIS', 'Açık siparişler dahil', true, true, true, true, true]]),
    kurDonem: L('ad bas bit kurTip', [['3. çeyrek', `${y}-07-01`, `${y}-09-30`, 'Döviz Alış'], ['4. çeyrek', `${y}-10-01`, `${y}-12-31`, 'Döviz Alış']]),
    bankaSablon: L('ad ara yon karsi islem', [['Havale masrafı', 'masraf', 'Çıkış', '780 01 001', 'Banka Masrafı'], ['Kart tahsilatı', 'pos', 'Giriş', '120 1 002', 'Gelen Havale'], ['Faiz geliri', 'faiz', 'Giriş', '642 01 001', 'Mahsup']]),
    bankaBakiyem: L('firma mail isyeriBazli yeni', [['ZDTEST', 'finans@zdtest.example', false, true]]),
    firmaCari: Object.keys(I.CARI).map((kod, i) => ({ id: i + 1, aktif: true, firma: 'ZDTEST', cari: kod, muh: kod })),
    firmaKasa: L('firma kasa', [['ZDTEST', 'TRL KASA'], ['ZDTEST', 'EUR KASA'], ['ZDTEST', 'USD KASA']]),
    karMerkezi: L('kod ad grup', [['KM01', 'Mağaza Satış', 'SATIS'], ['KM02', 'Toptan Satış', 'SATIS'], ['KM03', 'İhracat ve Kurumsal', 'IHR']]),
    kmGrup: L('kod ad', [['SATIS', 'Yurt içi satış'], ['IHR', 'İhracat']]),
    firmaKm: L('isyeri km', [['ZDTEST', 'KM01'], ['ZDTEST', 'KM02'], ['ZDTEST', 'KM03']]),
    planTip: L('kod ad taraf', [['Aktif', 'Varlık hesapları', 'Borç'], ['Pasif', 'Kaynak hesapları', 'Alacak'], ['Gelir', 'Gelir hesapları', 'Alacak'], ['Gider', 'Gider hesapları', 'Borç'], ['Maliyet', 'Maliyet hesapları (7/A)', 'Borç'], ['Nazım', 'Nazım hesaplar', 'Borç']]),
    ggGrup: L('kod ad tur', [['SAT', 'Satış gelirleri', 'Gelir'], ['GYG', 'Genel giderler', 'Gider'], ['PAZ', 'Pazarlama giderleri', 'Gider']]),
    ggTip: L('kod ad grup hesap', [['YISAT', 'Yurt içi satış', 'SAT', '600 01 001'], ['IHRAC', 'İhracat', 'SAT', '601 01 001'], ['OFIS', 'Ofis gideri', 'GYG', '770 01 010'], ['NAKL', 'Nakliye', 'PAZ', '760 01 001']]),
    yansitma: L('kod ad satir', [['7A', '7/A gider yansıtma', [{ kaynak: '760', yans: '761 01 001', gider: '631 01 001', oran: 100 }, { kaynak: '770', yans: '771 01 001', gider: '632 01 001', oran: 100 }, { kaynak: '780', yans: '781 01 001', gider: '660 01 001', oran: 100 }]]]),
    maliDonem: L('ad bas bit', [[`${+y - 1}`, `${+y - 1}-01-01`, `${+y - 1}-12-31`], [`${y}`, `${y}-01-01`, `${y}-12-31`]]),
    beyanTip: L('kod ad periyot', [['KDV1', 'Katma Değer Vergisi (1)', 'Aylık'], ['KDV2', 'Katma Değer Vergisi (2)', 'Aylık'], ['MUHSGK', 'Muhtasar ve Prim Hizmet', 'Aylık'], ['BABS', 'Form Ba-Bs', 'Aylık'], ['GECICI', 'Geçici Vergi', '3 aylık'], ['KURUM', 'Kurumlar Vergisi', 'Yıllık']]),
    beyanSablon: L('tip kod ad hesap', [['KDV1', '391', 'Hesaplanan KDV', '391'], ['KDV1', '191', 'İndirilecek KDV', '191'], ['KDV1', '190', 'Devreden KDV', '190']]),
    beyanSorumlu: L('ad gorev tckn tel mail', [['Çiğdem Ürgen', 'Hazırlayan', '', '', 'cigdem@zdtest.example'], ['Örnek Mali Müşavir', 'Serbest Muhasebeci Mali Müşavir', '', '', 'musavir@zdtest.example']]),
    edefterParam: L('firma isyeri adres', [['ZDTEST', 'ZDTEST', 'https://edefter.ornek.example/servis']]),
    eenvanterParam: L('firma isyeri adres', [['ZDTEST', 'ZDTEST', 'https://eenvanter.ornek.example/servis']]),
    eMukellef: L('firma isyeri efatura earsiv edefter eirsaliye', [['ZDTEST', 'ZDTEST', `${+y - 3}-07-01`, `${+y - 3}-07-01`, `${+y - 2}-01-01`, `${+y - 2}-07-01`]]),
    ufe: Array.from({ length: 24 }, (_, i) => ({ id: i + 1, yil: +y - 1 + Math.floor(i / 12), ay: (i % 12) + 1, endeks: round2(4000 * 1.021 ** i) })).filter((r) => `${r.yil}-${String(r.ay).padStart(2, '0')}` <= O.today().slice(0, 7)),
    enfHesap: L('hesap tur fark', [['500 1 001', 'Özsermaye', '502 01 001'], ['255 01 001', 'Sabit kıymet', '255 01 001'], ['153 01 001', 'Stok', '153 01 001']]),
    enfStok: L('isyeri yil stok yontem', [['ZDTEST', '', '', 'Hareketli ağırlıklı ortalama']]),
    sabitKiymet: L('kod ad hesap amort tarih tutar birikmis omur', [['DMB-001', 'Mağaza vitrini', '255 01 001', '257 01 001', `${+y - 1}-03-10`, 60000, 12000, 5], ['DMB-002', 'Yazar kasa ve POS', '255 01 001', '257 01 001', `${+y - 1}-09-22`, 25000, 5000, 5]]),
    teslimSekli: L('kod ad tasima tip', [['EXW', 'İşyerinde teslim', 'Alıcı', 'EXW'], ['FOB', 'Gemi bordasında teslim', 'Alıcı', 'FOB'], ['CIF', 'Mal bedeli, sigorta ve navlun', 'Satıcı', 'CIF'], ['DAP', 'Belirlenen yerde teslim', 'Satıcı', 'DAP']]),
    odemeSekli: L('kod ad pesin tip', [['PES', 'Peşin ödeme', true, 'Peşin'], ['MAL', 'Mal mukabili', false, 'Mal mukabili'], ['VES', 'Vesaik mukabili', false, 'Vesaik mukabili'], ['AKR', 'Akreditif', false, 'Akreditif']]),
    temsilci: E.TEMSILCI.map((t, i) => ({ id: i + 1, aktif: true, kod: t.v, ad: t.n, gorev: i === 3 ? 'Satınalma' : 'Satış', tel: '', mail: '', prim: [3, 2.5, 2, 0][i] || 0 })),
  });
  // Temsilci tanımı bütün ekranlardaki seçim listelerini besler
  const temEsitle = () => { const l = T.ops('temsilci'); [E.TEMSILCI, window.SIPARIS && window.SIPARIS.TEMSILCI].filter(Boolean).forEach((a) => a.splice(0, a.length, ...l.map((x) => ({ ...x })))); }; temEsitle();
  // Cari kart kaydı: ad ve iletişim bilgisi diğer ekranlara da işlenir
  function cariEsitle() { let l = T.load('cari'); { const y = Object.entries(URET()).filter(([k]) => !l.some((c) => c.kod === k)); if (y.length) { let n = l.reduce((m, c) => Math.max(m, c.id), 0); l = [...l, ...y.map(([k, ad]) => ({ id: ++n, ...uretKart(k, ad) }))]; T.save('cari', l); } } Object.keys(I.CARI).forEach((k) => { if (!l.some((c) => c.kod === k)) delete I.CARI[k]; }); l.forEach((c) => { I.CARI[c.kod] = c.ad; if (!E.CK[c.kod]) E.CK[c.kod] = { vkn: '', il: '', mail: '', ef: false, ei: false, tem: '', tarih: '', ulke: 'Türkiye', son: '' }; }); }
  const hesapTipAd = (k) => T.ad('hesapTip', k);
  const kasalar = () => T.load('kasa').map((r) => ({ ...r, kur: KUR[r.para] || 1 })), bankalar = () => T.load('banka').map((r) => ({ ...r, kur: KUR[r.para] || 1, tipAd: hesapTipAd(r.tip) }));

  const planTip = (k) => ({ 1: 'Aktif', 2: 'Aktif', 3: 'Pasif', 4: 'Pasif', 5: 'Pasif', 6: /^6(0|4|67)/.test(k) ? 'Gelir' : 'Gider', 7: 'Maliyet', 9: 'Nazım' }[k[0]] || 'Nazım');

  /* ---------- Finans fişleri ----------
     fiş: { id, no, tarih, isyeri, tip, acik, kaynak, lines: [{ hesap, b, a, para, kur, vade, acik, km, nakit }] }
     hesap: kasa kodu, banka hesap no, cari kodu ya da muhasebe hesabı. b/a satırın para biriminde. */
  const TIP = { 'Kasa Tahsilat': 'KT', 'Kasa Ödeme': 'KO', 'Gelen Havale': 'GH', 'Giden Havale': 'HV', Virman: 'VR', 'Banka Masrafı': 'BM', Mahsup: 'MH', 'Kur Farkı': 'KF', Kredi: 'KR', Açılış: 'AÇ', 'Mahsup Fişi': 'MF', 'Tahsil Fişi': 'MF', 'Tediye Fişi': 'MF', 'Düzeltme Fişi': 'MF', 'Yansıtma Fişi': 'MF', 'KDV Mahsup Fişi': 'MF', 'Enflasyon Düzeltme Fişi': 'MF', 'Dönem Sonu Fişi': 'MF', 'Kapanış Fişi': 'MF', 'Açılış Fişi': 'MF' };
  let n = 0; const H = (hesap, gun, no, tur, karsi, borc, alacak, acik) => ({ id: ++n, hesap, tarih: `${y}-${gun}`, no, tur, karsi, borc, alacak, acik });
  const H0 = [
    H('TRL KASA', '01-01', 'AÇ-001', 'Açılış', '500 1 001', 25000, 0, 'Devir'), H('TRL KASA', '11-05', 'KS-041', 'Kasa Tahsilat', '120 1 002', 6200, 0, 'Lale Bijüteri tahsilat'), H('TRL KASA', '11-18', 'KS-042', 'Kasa Ödeme', '770 01 010', 0, 1840, 'Ofis giderleri'), H('TRL KASA', '12-03', 'KS-043', 'Virman', '1000000001', 0, 15000, 'Bankaya yatırılan'), H('TRL KASA', '12-12', 'KS-044', 'Kasa Tahsilat', '120 1 002', 4044, 0, 'Kapalı satış faturası'), H('TRL KASA', '12-22', 'KS-045', 'Kasa Ödeme', '760 01 001', 0, 2650, 'Nakliye'),
    H('EUR KASA', '01-01', 'AÇ-002', 'Açılış', '500 1 001', 1200, 0, 'Devir'), H('EUR KASA', '12-09', 'KS-E07', 'Kasa Ödeme', '770 01 010', 0, 180, 'Fuar gideri'), H('USD KASA', '01-01', 'AÇ-003', 'Açılış', '500 1 001', 900, 0, 'Devir'), H('USD KASA', '12-15', 'KS-U04', 'Kasa Tahsilat', '120 3 001', 300, 0, 'Coral Accessories'),
    H('1000000001', '01-01', 'AÇ-101', 'Açılış', '500 1 001', 180000, 0, 'Devir'), H('1000000001', '11-12', 'BN-210', 'Gelen Havale', '120 1 001', 48500, 0, 'Elmas Bijüteri havale'), H('1000000001', '11-28', 'BN-214', 'Giden Havale', '320 1 001', 0, 32000, 'Tedarikçi 1 ödeme'), H('1000000001', '12-16', 'BN-223', 'Gelen Havale', '120 1 006', 21400, 0, 'Atlas Moda havale'), H('1000000001', '12-20', 'BN-226', 'Banka Masrafı', '780 01 001', 0, 145.5, 'Havale masrafı'), H('1000000001', '12-24', 'BN-229', 'Giden Havale', '320 1 002', 0, 18240, 'Çelik Takı ödeme'),
    H('1000000002', '01-01', 'AÇ-102', 'Açılış', '500 1 001', 4200, 0, 'Devir'), H('1000000002', '12-11', 'BN-D14', 'Gelen Havale', '120 3 001', 640, 0, 'Coral Accessories'), H('2000000001', '01-01', 'AÇ-103', 'Açılış', '500 1 001', 60000, 0, 'Devir'),
    // Serbest meslek makbuzu tahsilatları ve müstahsil ödemeleri
    ...[['11-03', 'BN-205', '120 1 003', 24000, 'SMM015 tahsilatı'], ['11-11', 'BN-209', '120 1 001', 45000, 'SMM016 tahsilatı'], ['11-20', 'BN-212', '120 1 002', 36000, 'SMM017 tahsilatı'], ['12-02', 'BN-216', '120 1 003', 24000, 'SMM019 tahsilatı'], ['12-09', 'BN-219', '120 1 010', 10080, 'SMM020 tahsilatı'], ['12-18', 'BN-224', '120 1 001', 57000, 'SMM022 tahsilatı']].map(([g, no, c, t, a]) => H('1000000001', g, no, 'Gelen Havale', c, t, 0, a)),
    ...[['11-16', 'BN-211', '320 5 006', 89007.6, 'MSB037 ödemesi'], ['11-27', 'BN-213', '320 5 003', 77246.4, 'MSB039 ödemesi'], ['12-04', 'BN-217', '320 5 004', 38093.1, 'MSB041 ödemesi'], ['12-14', 'BN-221', '320 5 006', 56144, 'MSB043 ödemesi']].map(([g, no, c, t, a]) => H('1000000001', g, no, 'Giden Havale', c, 0, t, a)),
  ];
  const hesapBul = (k) => [...kasalar(), ...bankalar()].find((x) => x.kod === k);
  const SEEDF = () => H0.map((h) => { const x = hesapBul(h.hesap), o = { para: x.para, kur: x.kur }; return { id: h.id, no: h.no, tarih: h.tarih, isyeri: 'ZDTEST', tip: h.tur, acik: h.acik, kaynak: 'Elle', lines: [{ hesap: h.hesap, b: h.borc, a: h.alacak, ...o }, { hesap: h.karsi, b: h.alacak, a: h.borc, ...o }] }; });
  const FK = 'girus.finansFis.v1', fisLoad = () => read(FK, null) || [...SEEDF(), ...devirFis(), ...krediFis()], fisSave = (l) => { write(FK, l); sifirla(); };
  const fisNo = (tip, l = fisLoad()) => { const on = `${TIP[tip] || 'MH'}${y}`; return on + String(l.filter((r) => r.no.startsWith(on)).reduce((m, r) => Math.max(m, +r.no.slice(on.length) || 0), 0) + 1).padStart(6, '0'); };
  function fisEkle(r) { const l = fisLoad(), x = { isyeri: 'ZDTEST', kaynak: 'Elle', acik: '', ...r }; x.id = l.reduce((m, z) => Math.max(m, z.id), 0) + 1; x.no = r.no || fisNo(r.tip, l); fisSave([...l, x]); return x; }
  const fisGuncelle = (id, x) => fisSave(fisLoad().map((r) => (r.id === id ? { ...r, ...x } : r)));
  const fisSil = (id) => { fisSave(fisLoad().filter((r) => r.id !== id)); const k = new RegExp(`^F${id}:`); esSave(esLoad().filter((e) => !k.test(e.b) && !k.test(e.a))); };

  /* ---------- Çek/Senet ----------
     Her pozisyon değişikliği bir bordroyla olur; muhasebe karşılığı eski ve yeni pozisyonun hesabından çıkar. */
  const POZ = { PRT: 'Portföyde', BNK: 'Tahsile Verildi', TEM: 'Teminata Verildi', TAH: 'Tahsil Edildi', CIR: 'Ciro Edildi', KRS: 'Karşılıksız', IAD: 'İade Edildi', VRL: 'Verildi', ODN: 'Ödendi', DON: 'Geri Alındı', BOS: 'Kullanılmadı', IPT: 'İptal Edildi' };
  const C = (o) => ({ isyeri: 'ZDTEST', para: 'TRY', kur: 1, tur: 'Çek', keside: 'Müşteri', grup: 'ALINAN', cikis: '', ...o });
  const P = (gun, kod, hesap = '') => ({ tarih: `${y}-${gun}`, kod, ad: POZ[kod], hesap });
  const CEK0 = [
    C({ id: 501, no: 'PF-0121', seri: 'A 1000121', vade: `${+y + 1}-01-31`, tutar: 42000, giris: '120 1 001', borclu: 'Elmas Bijüteri', yer: 'İstanbul', poz: [P('12-10', 'PRT', '120 1 001')] }),
    C({ id: 502, no: 'PF-0120', seri: 'A 1000120', vade: `${+y + 1}-01-15`, tutar: 18500, giris: '120 1 004', borclu: 'Yıldız Aksesuar A.Ş.', yer: 'Bursa', poz: [P('12-05', 'PRT', '120 1 004'), P('12-21', 'BNK', '1000000001')], cikis: '1000000001' }),
    C({ id: 503, no: 'PF-0118', seri: 'A 1000118', vade: `${y}-12-20`, tutar: 9750, giris: '120 1 002', borclu: 'Lale Bijüteri', yer: 'Ankara', poz: [P('11-08', 'PRT', '120 1 002'), P('12-14', 'BNK', '1000000001'), P('12-21', 'KRS', '1000000001')], cikis: '1000000001' }),
    C({ id: 504, no: 'PF-0115', seri: 'A 1000115', vade: `${y}-12-10`, tutar: 26400, giris: '120 1 006', borclu: 'Atlas Moda Tekstil', yer: 'İstanbul', poz: [P('10-20', 'PRT', '120 1 006'), P('11-15', 'CIR', '320 1 001')], cikis: '320 1 001' }),
    C({ id: 505, no: 'SN-0042', seri: 'S 42', tur: 'Senet', vade: `${+y + 1}-02-28`, tutar: 12000, giris: '120 1 005', borclu: 'Defne Mücevherat', yer: 'Antalya', poz: [P('12-18', 'PRT', '120 1 005')] }),
    C({ id: 506, no: 'PF-0122', seri: 'E 2000009', vade: `${+y + 1}-03-15`, tutar: 850, para: 'EUR', kur: 38.6215, giris: '120 2 001', borclu: 'Bella Bijoux GmbH', yer: '-', poz: [P('12-22', 'PRT', '120 2 001')] }),
    C({ id: 511, no: 'FÇ-0004', seri: 'F 3000004', keside: 'Firma', grup: 'VERİLEN', vade: `${+y + 1}-02-10`, tutar: 31000, giris: '2000000001', cikis: '320 1 002', borclu: 'ZD TEST FİRMASI', yer: 'İstanbul', poz: [P('12-12', 'VRL', '320 1 002')] }),
    C({ id: 512, no: 'FÇ-0003', seri: 'F 3000003', keside: 'Firma', grup: 'VERİLEN', vade: `${y}-12-18`, tutar: 27500, giris: '2000000001', cikis: '320 1 001', borclu: 'ZD TEST FİRMASI', yer: 'İstanbul', poz: [P('11-02', 'VRL', '320 1 001'), P('12-18', 'ODN', '2000000001')] }),
    C({ id: 513, no: 'FÇ-0005', seri: 'F 3000005', keside: 'Firma', grup: 'VERİLEN', vade: '', tutar: 0, giris: '2000000001', borclu: 'ZD TEST FİRMASI', yer: '', poz: [P('11-02', 'BOS', '2000000001')], bos: true }),
  ];
  const ISLEM = { PRT: 'Giriş', BNK: 'Tahsil', TEM: 'Çıkış', TAH: 'Tahsil', KRS: 'Tahsil', ODN: 'Tahsil', CIR: 'Çıkış', VRL: 'Çıkış', IAD: 'İade', DON: 'İade', BOS: 'Karne', IPT: 'Karne' };
  const CK = 'girus.cekSenet.v1', BK = 'girus.cekBordro.v1';
  // Örnek çeklerin geçmiş pozisyonları birer bordro sayılır
  const SEEDB = (() => { const l = []; CEK0.flatMap((c) => c.poz.map((p) => ({ c, p }))).sort((a, b) => a.p.tarih.localeCompare(b.p.tarih)).forEach(({ c, p }) => { const id = l.length + 1; p.bordro = id; l.push({ id, no: `BRD${y}${String(id).padStart(5, '0')}`, tarih: p.tarih, isyeri: 'ZDTEST', islem: ISLEM[p.kod], poz: p.kod, hesap: p.hesap, cekler: [c.id], acik: '' }); }); return l; })();
  const cekLoad = () => read(CK, null) || CEK0.map((c) => ({ ...c, poz: c.poz.map((p) => ({ ...p })) })), cekSave = (l) => { write(CK, l); sifirla(); }, borLoad = () => read(BK, null) || SEEDB, borSave = (l) => { write(BK, l); sifirla(); };
  const sonPoz = (c) => c.poz[c.poz.length - 1];
  const portfoyNo = (tur, yon) => { const l = T.load('portfoyNo'), r = l.find((x) => x.tur === tur && x.yon === yon) || { seri: 'PF-', son: 0 }; const son = Math.max(+r.son || 0, ...cekLoad().filter((c) => c.no.startsWith(r.seri)).map((c) => +c.no.slice(r.seri.length) || 0)); return (i = 1) => r.seri + String(son + i).padStart(4, '0'); };
  // Bordro: seçilen çekleri yeni pozisyona taşır; yeni çekler verilirse önce onları kaydeder
  function bordro({ tarih, poz, hesap, cekler = [], yeni = [], acik = '', devir = false, isyeri = 'ZDTEST', islem }) {
    const l = cekLoad(), B = borLoad(), id = B.reduce((m, r) => Math.max(m, r.id), 0) + 1, no = `BRD${tarih.slice(0, 4)}${String(id).padStart(5, '0')}`, p = { tarih, kod: poz, ad: POZ[poz], hesap, bordro: id }; let son = l.reduce((m, r) => Math.max(m, r.id), 0);
    const ids = [...cekler, ...yeni.map((c) => { l.push(C({ ...c, id: ++son, devir, poz: [] })); return son; })];
    l.forEach((c) => { if (!ids.includes(c.id)) return; c.poz.push({ ...p }); if (['BNK', 'TEM', 'CIR', 'VRL', 'TAH'].includes(poz)) c.cikis = hesap; if (poz === 'VRL') { delete c.bos; } });
    cekSave(l); const r = { id, no, tarih, isyeri, islem: islem || ISLEM[poz], poz, hesap, cekler: ids, acik, devir }; borSave([...B, r]); return r;
  }
  // Bordro ancak çeklerin son hareketiyse geri alınır
  const bordroNeden = (b) => { const s = cekLoad().filter((c) => b.cekler.includes(c.id) && sonPoz(c).bordro !== b.id); return s.length ? `${s.map((c) => c.no).join(', ')} sonradan işlem gördü` : ''; };
  function bordroSil(id) { const b = borLoad().find((r) => r.id === id); cekSave(cekLoad().map((c) => (b.cekler.includes(c.id) ? { ...c, poz: c.poz.slice(0, -1) } : c)).filter((c) => c.poz.length).map((c) => { const s = sonPoz(c); return s.kod === 'BOS' ? { ...c, bos: true, tutar: 0, vade: '', cikis: '' } : c; })); borSave(borLoad().filter((r) => r.id !== id)); }
  const cekHesap = (c, p) => { const s = c.tur === 'Senet'; return { PRT: s ? '121 01 001' : '101 01 001', BNK: s ? '121 02 001' : '101 02 001', TEM: s ? '121 03 001' : '101 03 001', TAH: p.hesap, CIR: p.hesap, KRS: c.giris, IAD: c.giris, VRL: s ? '321 01 001' : '103 01 001', ODN: p.hesap, DON: c.cikis }[p.kod]; };
  // Pozisyon hareketlerinin fiş karşılığı (saklanmaz, her seferinde türetilir)
  function cekFis() {
    const l = [];
    cekLoad().forEach((c) => c.poz.forEach((p, i) => {
      if (['BOS', 'IPT'].includes(p.kod)) return; const v = c.grup === 'VERİLEN', o = { para: c.para, kur: c.kur || 1, vade: c.vade }, e = c.poz[i - 1]; let b, a;
      if (v) { const s = c.tur === 'Senet' ? '321 01 001' : '103 01 001'; [b, a] = p.kod === 'VRL' ? [c.devir ? '500 1 001' : p.hesap, s] : p.kod === 'ODN' ? [s, p.hesap] : [s, c.cikis]; }
      else { b = cekHesap(c, p); a = e ? cekHesap(c, e) : c.devir ? '500 1 001' : c.giris; }
      if (b === a) return; const dg = e ? round2((c.deg || []).filter((d) => d.tarih <= p.tarih).reduce((t, d) => t + d.fark, 0)) : 0, K = (h, t) => ({ hesap: h, b: Math.max(0, t), a: Math.max(0, -t), para: 'TRY', kur: 1, kf: true });
      l.push({ id: `C${c.id}-${i}`, no: c.no, tarih: p.tarih, isyeri: c.isyeri, tip: `${c.tur} · ${p.ad}`, acik: `${c.no} · ${c.borclu}`, kaynak: 'Çek/Senet', lines: [{ hesap: b, b: c.tutar, a: 0, ...o }, { hesap: a, b: 0, a: c.tutar, ...o }, ...(dg ? [K(b, v ? -dg : dg), K(a, v ? dg : -dg)] : [])] });
    }));
    return l;
  }
  const fisler = () => [...fisLoad(), ...cekFis()];
  const hesapAd = (k) => { if (!k) return ''; const h = hesapBul(k); return h ? h.ad : I.CARI[k] || (PLAN.find((p) => p.kod === k) || {}).ad || k; };

  /* ---------- Krediler ---------- */
  const taksitler = (ana, oran, ay, ilk) => { const f = oran / 100, t = f ? (ana * f) / (1 - (1 + f) ** -ay) : ana / ay; let k = ana; return Array.from({ length: ay }, (_, i) => { const faiz = round2(k * f), a = i === ay - 1 ? round2(k) : round2(t - faiz); k = round2(k - a); const d = new Date(+ilk.slice(0, 4), +ilk.slice(5, 7) - 1 + i, 1), g = Math.min(+ilk.slice(8), new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()); return { n: i + 1, tarih: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(g).padStart(2, '0')}`, ana: a, faiz, tutar: round2(a + faiz) }; }); };
  const KR = 'girus.kredi.v1', krediLoad = () => read(KR, null) || [{ id: 1, no: 'KRD-0001', tarih: `${y}-10-15`, isyeri: 'ZDTEST', hesap: '1000000001', tur: 'Eşit taksitli', para: 'TRY', tutar: 120000, oran: 3.2, ay: 12, durum: 'Açık', acik: 'Vitrin yenileme', plan: taksitler(120000, 3.2, 12, `${y}-11-15`).map((t, i) => (i < 2 ? { ...t, odeme: t.tarih } : t)) }], krediSave = (l) => write(KR, l);
  // Örnek kredinin geçmiş hareketleri
  // Yıl başı cari devirleri
  const devirFis = () => { const D = [['120 1 001', 100000, 'TRY', '02-15'], ['120 1 002', 8000, 'TRY', '02-10'], ['120 1 004', 15000, 'TRY', '02-20'], ['120 1 006', 30000, 'TRY', '03-05'], ['120 3 001', 500, 'USD', '02-28'], ['320 1 001', -70000, 'TRY', '02-28'], ['320 1 002', -45000, 'TRY', '03-10']], DM = (hesap, b, a) => ({ hesap, b, a, para: 'TRY', kur: 1 }); return [{ id: 889, no: 'AÇ-301', tarih: `${y}-01-01`, isyeri: 'ZDTEST', tip: 'Açılış Fişi', acik: 'Demirbaş devri', kaynak: 'Muhasebe', lines: [DM('255 01 001', 85000, 0), DM('257 01 001', 0, 17000), DM('500 1 001', 0, 68000)] }, { id: 890, no: 'AÇ-201', tarih: `${y}-01-01`, isyeri: 'ZDTEST', tip: 'Açılış', acik: 'Cari devirleri', kaynak: 'Elle', lines: D.flatMap(([hesap, t, para, v]) => { const o = { para, kur: KUR[para], vade: `${y}-${v}` }, b = Math.max(0, t), a = Math.max(0, -t); return [{ hesap, b, a, ...o }, { hesap: '500 1 001', b: a, a: b, ...o }]; }) }]; };
  const krediFis = () => { const p = taksitler(120000, 3.2, 12, `${y}-11-15`), t = (id, no, tarih, acik, lines) => ({ id, no: `KR${y}00000${no}`, tarih, isyeri: 'ZDTEST', tip: 'Kredi', acik, kaynak: 'Kredi', kredi: 1, lines: lines.map(([hesap, b, a]) => ({ hesap, b, a, para: 'TRY', kur: 1 })) }); return [t(901, 1, `${y}-10-15`, 'KRD-0001 kredi kullanımı', [['1000000001', 120000, 0], ['300 01 001', 0, 120000]]), ...p.slice(0, 2).map((x, i) => t(902 + i, 2 + i, x.tarih, `KRD-0001 ${x.n}. taksit`, [['300 01 001', x.ana, 0], ['780 01 002', x.faiz, 0], ['1000000001', 0, x.tutar]]))]; };

  const PLAN = `1|Dönen Varlıklar;10|Hazır Değerler;100|Kasa;100 1|TL Kasa;100 1 1|Merkez TL Kasa;100 1 1 00|Merkez Ana Kasa;100 2|Döviz Kasası;100 2 001|USD Kasa;100 2 002|EUR Kasa;102|Bankalar;102 1|TL Banka Hesapları;102 1 001|Örnek Banka TL Vadesiz;102 1 002|Deneme Katılım TL;102 2|Döviz Banka Hesapları;102 2 001|Örnek Banka USD;12|Ticari Alacaklar;120|Alıcılar;120 1|Yurt İçi Alıcılar;120 2|Yurt Dışı Alıcılar (EUR);120 3|Yurt Dışı Alıcılar (USD);15|Stoklar;153|Ticari Mallar;153 01 001|Ticari Mal Alışları;19|Diğer Dönen Varlıklar;191|İndirilecek KDV;191 01 020|İndirilecek KDV %20;3|Kısa Vadeli Yabancı Kaynaklar;32|Ticari Borçlar;320|Satıcılar;320 1|Yurt İçi Satıcılar;39|Diğer Kısa Vadeli Yabancı Kaynaklar;391|Hesaplanan KDV;391 01 020|Hesaplanan KDV %20;5|Özkaynaklar;50|Ödenmiş Sermaye;500|Sermaye;500 1 001|Açılış Sermayesi;6|Gelir Tablosu Hesapları;60|Brüt Satışlar;600|Yurt İçi Satışlar;600 01 001|Yurt İçi Mal Satışları;601|Yurt Dışı Satışlar;601 01 001|İhracat Satışları;610|Satıştan İadeler;610 01 001|Mal Satış İadeleri;7|Maliyet Hesapları;76|Pazarlama Satış Dağıtım Giderleri;760|Pazarlama Giderleri;760 01 001|Nakliye Gideri;77|Genel Yönetim Giderleri;770|Genel Yönetim Giderleri;770 01 010|Ofis Giderleri;78|Finansman Giderleri;780|Finansman Giderleri;780 01 001|Banka Masrafları`.split(';').map((s) => { const [kod, ad] = s.split('|'); return { kod, ad, firma: 'ZDTEST', aktif: true }; });
  [['197', 'Sayım ve Tesellüm Noksanları'], ['197 01 001', 'Stok sayım noksanları'], ['397', 'Sayım ve Tesellüm Fazlaları'], ['397 01 001', 'Stok sayım fazlaları'], ['62', 'Satışların Maliyeti'], ['621', 'Satılan Ticari Mallar Maliyeti'], ['621 01 001', 'Yurt içi satış maliyeti'], ['68', 'Olağandışı Gider ve Zararlar'], ['689', 'Diğer Olağandışı Gider ve Zararlar'], ['689 01 001', 'Fire ve zayiat'], ['711', 'Üretim Giderleri Yansıtma'], ['711 01 001', 'Atölye üretim yansıtma'], ['770 01 020', 'Sarf Malzemesi Giderleri'], ['611', 'Satış İskontoları'], ['611 01 001', 'Satış iskontoları'], ['649', 'Diğer Olağan Gelir ve Kârlar'], ['649 01 001', 'Kuruş yuvarlama farkı geliri'], ['659', 'Diğer Olağan Gider ve Zararlar'], ['659 01 001', 'Kuruş yuvarlama farkı gideri']].forEach(([kod, ad]) => { if (!PLAN.some((p) => p.kod === kod)) PLAN.push({ kod, ad, firma: 'ZDTEST', aktif: true }); });
  [['101', 'Alınan Çekler'], ['101 01 001', 'Portföydeki çekler'], ['101 02 001', 'Tahsildeki çekler'], ['101 03 001', 'Teminattaki çekler'], ['103', 'Verilen Çekler ve Ödeme Emirleri'], ['103 01 001', 'Verilen çekler'], ['121', 'Alacak Senetleri'], ['121 01 001', 'Portföydeki senetler'], ['121 02 001', 'Tahsildeki senetler'], ['121 03 001', 'Teminattaki senetler'], ['30', 'Mali Borçlar'], ['300', 'Banka Kredileri'], ['300 01 001', 'Kullanılan krediler'], ['321', 'Borç Senetleri'], ['321 01 001', 'Verilen senetler'], ['64', 'Diğer Olağan Gelirler'], ['642', 'Faiz Gelirleri'], ['642 01 001', 'Mevduat faizi'], ['646', 'Kambiyo Kârları'], ['646 01 001', 'Kur farkı geliri'], ['65', 'Diğer Olağan Giderler'], ['656', 'Kambiyo Zararları'], ['656 01 001', 'Kur farkı gideri'], ['780 01 002', 'Kredi faiz giderleri'], ['190', 'Devreden KDV'], ['190 01 001', 'Devreden KDV'], ['25', 'Maddi Duran Varlıklar'], ['2', 'Duran Varlıklar'], ['255', 'Demirbaşlar'], ['255 01 001', 'Mağaza demirbaşları'], ['257', 'Birikmiş Amortismanlar'], ['257 01 001', 'Demirbaş birikmiş amortismanı'], ['36', 'Ödenecek Vergi ve Diğer Yükümlülükler'], ['360', 'Ödenecek Vergi ve Fonlar'], ['360 01 001', 'Ödenecek KDV'], ['360 01 002', 'Sorumlu sıfatıyla ödenecek KDV'], ['360 01 003', 'Ödenecek müstahsil stopajı'], ['360 01 004', 'Ödenecek mera fonu'], ['361', 'Ödenecek Sosyal Güvenlik Kesintileri'], ['361 01 001', 'Ödenecek tarım Bağ-Kur kesintisi'], ['33', 'Diğer Borçlar'], ['336', 'Diğer Çeşitli Borçlar'], ['336 01 001', 'Borsa tescil kesintileri'], ['193', 'Peşin Ödenen Vergiler ve Fonlar'], ['193 01 001', 'Müşterilerin kestiği stopaj'], ['600 05', 'Serbest Meslek Gelirleri'], ['600 05 001', 'Serbest meslek geliri'], ['600 05 002', 'Danışmanlık geliri'], ['600 05 003', 'Eğitim geliri'], ['770 01 004', 'Hamaliye gideri'], ['502', 'Sermaye Düzeltmesi Olumlu Farkları'], ['502 01 001', 'Enflasyon düzeltme farkı'], ['59', 'Dönem Net Kârı / Zararı'], ['590', 'Dönem Net Kârı'], ['590 01 001', 'Dönem net kârı'], ['591', 'Dönem Net Zararı'], ['591 01 001', 'Dönem net zararı'], ['63', 'Faaliyet Giderleri'], ['631', 'Pazarlama Satış ve Dağıtım Giderleri'], ['631 01 001', 'Pazarlama giderleri'], ['632', 'Genel Yönetim Giderleri'], ['632 01 001', 'Genel yönetim giderleri'], ['66', 'Finansman Giderleri'], ['660', 'Kısa Vadeli Borçlanma Giderleri'], ['660 01 001', 'Finansman giderleri'], ['69', 'Dönem Kârı / Zararı'], ['690', 'Dönem Kârı veya Zararı'], ['690 01 001', 'Dönem kârı veya zararı'], ['698', 'Enflasyon Düzeltme Hesabı'], ['698 01 001', 'Enflasyon düzeltme hesabı'], ['761', 'Pazarlama Giderleri Yansıtma'], ['761 01 001', 'Pazarlama giderleri yansıtma'], ['771', 'Genel Yönetim Giderleri Yansıtma'], ['771 01 001', 'Genel yönetim giderleri yansıtma'], ['781', 'Finansman Giderleri Yansıtma'], ['781 01 001', 'Finansman giderleri yansıtma']].forEach(([kod, ad]) => { if (!PLAN.some((p) => p.kod === kod)) PLAN.push({ kod, ad, firma: 'ZDTEST', aktif: true }); });
  PLAN.push({ kod: '770 01 099', ad: 'Kullanılmayan Gider Hesabı', firma: 'ZDTEST', aktif: false });
  // Hesap planı tanımı (hesap-plani.html) ve cariler tek listede birleşir; dizi aynı kalır, içi yenilenir
  T.SEED.hesapPlan = PLAN.map((p, i) => ({ id: i + 1, tip: '', ...p, tip: planTip(p.kod) }));
  T.SEED.firmaPlan = PLAN.filter((p) => p.kod.split(' ').length > 2).map((p, i) => ({ id: i + 1, aktif: true, firma: 'ZDTEST', hesap: p.kod, deger: true }));
  function planEsitle() { cariEsitle(); PLAN.splice(0, PLAN.length, ...T.load('hesapPlan').map((p) => ({ firma: 'ZDTEST', aktif: true, ...p }))); Object.entries(I.CARI).forEach(([kod, ad]) => { if (!PLAN.some((p) => p.kod === kod)) PLAN.push({ kod, ad, firma: 'ZDTEST', aktif: true, cari: true, tip: planTip(kod) }); }); PLAN.sort((a, b) => a.kod.localeCompare(b.kod)); }
  planEsitle();

  /* ---------- Yevmiye: bütün satırlar TL karşılığıyla ----------
     satır: { key, tarih, no, kod, borc, alacak, acik, kaynak, tip, para, kur, db, da, vade } — db/da belge parasında */
  /* Entegrasyon tanımları: faturanın hangi hesaplara yazılacağı
     mal → stok kartı (stok hesabı, entegrasyon kodu) ve Stok/Hizmet Entegrasyon · KDV → Vergi Entegrasyon
     iskonto → İskonto Entegrasyon (tanımlıysa ayrı satır) · yuvarlama → Muhasebe Entegrasyon (hareket kodundan) */
  function entegre() {
    const yk = (d) => T.load(d).filter((x) => x.aktif !== false), ES = yk('entStok'), EV = yk('entVergi'), EI = yk('entIskonto'), EM = yk('entMuh'), VR = yk('vergi'), HK = yk('hareketKod').filter((x) => x.modul === 'Fatura'), SB = yk('acikSablon'), st = new Map(T.load('stok').map((x) => [x.kod, x])), hz = new Map(T.load('hizmet').map((x) => [x.kod, x])), planda = new Set(PLAN.map((p) => p.kod));
    const ihr = (r) => !!F.kod && F.kod(r.hareket).ftip === 'İhracat';
    const hk = (r) => HK.find((x) => x.kod === r.hareket) || {}, ent = (l, r) => { const k = st.get(l.code); return k ? ES.find((x) => x.tur === 'Stok' && x.kod === (k.entS || (r.para !== 'TRY' || ihr(r) ? 'IHR' : 'TM'))) : null; };
    const malHesap = (l, yon, r) => {
      const k = st.get(l.code), h = !k && hz.get(l.code), e = ent(l, r) || {}, sat = yon.startsWith('satis'); if (!sat && planda.has(l.code)) return l.code; if (sat && planda.has(l.code) && /^6/.test(l.code)) return l.code;
      if (yon === 'alis') return (k && k.ent) || e.alis || (h && h.ent && !/^6/.test(h.ent) ? h.ent : '') || '153 01 001'; if (yon === 'alisIade') return e.alisIade || (k && k.ent) || '153 01 001'; if (yon === 'satisIade') return e.satisIade || '610 01 001';
      return e.satis || (h && /^6/.test(h.ent || '') && r.para === 'TRY' ? h.ent : '') || (r.para === 'TRY' ? '600 01 001' : '601 01 001');
    };
    const w = (l) => Math.abs(l.tutar ?? (l.mal || l.qty * l.price) * (1 - (l.disc || 0) / 100)), oran = (l) => (l.vatCode ? +String(l.vatCode).replace(/\D/g, '') : l.kdv != null ? +l.kdv : 20);
    // Tutarı satır ağırlıklarıyla hesaplara böler; kuruş farkı son hesaba kalır
    const dagit = (tutar, l, hes, ag) => { const m = new Map(); l.forEach((x) => { const h = hes(x); m.set(h, (m.get(h) || 0) + ag(x)); }); const A = [...m], t = A.reduce((s, x) => s + x[1], 0); let kl = tutar; return A.map(([h, x], i) => { const y = i === A.length - 1 ? round2(kl) : round2(t ? (tutar * x) / t : 0); kl = round2(kl - y); return [h, y]; }).filter(([, y]) => y); };
    const kdvHes = (o, yon) => { const v = VR.find((x) => x.tip === 'KDV' && +x.oran === o), e = v && EV.find((x) => x.vergi === v.kod); return (e && e[yon]) || (yon === 'alis' || yon === 'satisIade' ? '191 01 020' : '391 01 020'); };
    return { malHesap, mal: (r, yon, t) => dagit(t, r.lines, (l) => malHesap(l, yon, r), w), kdv: (r, yon, t) => { const l = r.lines.filter((x) => oran(x) > 0); return t ? dagit(t, l.length ? l : [{ kdv: 20, tutar: 1 }], (x) => kdvHes(oran(x), yon), (x) => w(x) * oran(x)) : []; },
      isk: (r, yon, net, k) => { const c = r.form && r.form.isk1, e = c && EI.find((x) => x.iskonto === c); if (!e || !e[yon] || r.matrah == null) return null; const t = round2(r.lines.reduce((s, l) => s + w(l), 0) * k - net); return t > 0 ? { h: e[yon], t } : null; },
      yuvar: (r, k) => { const y = r.form && r.form.yuvarlatma ? O.parseNum(r.form.yuvarlatma) || 0 : 0; if (!y || F.iade(r.hareket)) return { t: 0 }; const e = EM.find((x) => x.kod === (hk(r).entK || 'STD') && x.isyeri === r.isyeri) || {}, h = y > 0 ? e.yArti : e.yEksi; return h ? { h, t: round2(y * k) } : { t: 0 }; },
      acik: (r) => { const s = hk(r).sablon && SB.find((x) => x.ad === hk(r).sablon); return s ? s.metin.replace('{belgeNo}', r.no).replace('{cari}', E.cariAd(r.cari)).replace('{tarih}', O.fmtDate(r.tarih)).replace('{tutar}', O.money(Math.abs(F.total(r)), r.para)) : `${E.cariAd(r.cari)} · ${F.HAREKET[r.hareket]}`; } };
  }
  const malHesap = (l, yon, r) => (l ? entegre().malHesap(l, yon, r) : ''), smmHesap = (code) => { const k = T.load('stok').find((x) => x.kod === code), e = T.load('entStok').find((x) => x.aktif !== false && x.tur === 'Stok' && x.kod === ((k && k.entS) || 'TM')); return (e && e.smm) || '621 01 001'; };
  function yevmiye() {
    if (onbellek) return onbellek; const G = entegre();
    const l = []; let id = 0; const ekle = (tarih, no, kod, borc, alacak, acik, kaynak, o = {}) => { if (borc || alacak || o.db || o.da) l.push({ id: ++id, tarih, no, kod, borc: round2(borc), alacak: round2(alacak), acik, kaynak, para: 'TRY', kur: 1, db: round2(borc), da: round2(alacak), ...o }); };
    tam(F).filter((r) => r.durum !== 'İptal' && r.durum !== 'Taslak').forEach((r) => {
      const k = r.kur || 1, top = round2(F.total(r) * k), net = round2(F.net(r) * k), yv = G.yuvar(r, k), kdv = round2(top - net - yv.t), a = G.acik(r), o = { belge: r, tip: F.HAREKET[r.hareket] }, D = { para: r.para, kur: k, vade: r.vade || r.tarih, key: `B${r.id}` }, dt = round2(F.total(r));
      const yaz = (l, borc, x = {}) => l.forEach(([h, t]) => ekle(r.tarih, r.no, h, borc ? t : 0, borc ? 0 : t, a, 'Fatura', { ...o, ...x }));
      if (F.iade(r.hareket)) { // iade: cari ters yönde; mal ve KDV entegrasyondaki iade hesaplarına yazılır
        const T1 = Math.abs(top), N1 = Math.abs(net), K1 = round2(T1 - N1), D1 = Math.abs(dt);
        if (F.tipOf(r.hareket) === 'Satış') { yaz(G.mal(r, 'satisIade', N1), true, { km: r.km }); yaz(G.kdv(r, 'satisIade', K1), true); ekle(r.tarih, r.no, r.cari, 0, T1, a, 'Fatura', { ...o, ...D, db: 0, da: D1 }); }
        else { ekle(r.tarih, r.no, r.cari, T1, 0, a, 'Fatura', { ...o, ...D, db: D1, da: 0 }); yaz(G.mal(r, 'alisIade', N1), false); yaz(G.kdv(r, 'alisIade', K1), false); }
      } else if (F.tipOf(r.hareket) === 'Satış') { const s = G.isk(r, 'satis', net, k); ekle(r.tarih, r.no, r.cari, top, 0, a, 'Fatura', { ...o, ...D, db: dt, da: 0 }); if (s) yaz([[s.h, s.t]], true, { km: r.km }); yaz(r.ent ? [[r.ent, round2(net + (s ? s.t : 0))]] : G.mal(r, 'satis', round2(net + (s ? s.t : 0))), false, { km: r.km }); yaz(G.kdv(r, 'satis', kdv), false); if (yv.t) yaz([[yv.h, Math.abs(yv.t)]], yv.t < 0); }
      else { const s = G.isk(r, 'alis', net, k); yaz(G.mal(r, 'alis', round2(net + (s ? s.t : 0))), true); if (s) yaz([[s.h, s.t]], false); yaz(G.kdv(r, 'alis', kdv), true); { const tv = round2(F.kdvSatir(r).reduce((x, y1) => x + y1.tevk, 0) * k); if (tv) { yaz(G.kdv(r, 'alis', tv), true); yaz([['360 01 002', tv]], false); } } if (yv.t) yaz([[yv.h, Math.abs(yv.t)]], yv.t > 0); ekle(r.tarih, r.no, r.cari, 0, top, a, 'Fatura', { ...o, ...D, db: 0, da: dt }); }
    });
    // Müstahsil makbuzu: mal alışı borç; kesilen vergi, Bağ-Kur, borsa ve fon ilgili borç hesaplarına, kalanı üreticinin carisine alacak
    const MU = window.MUSTAHSIL, SM = window.SMM, makbuz = (r, mak, kaynak, D) => { const k = r.kur || 1, o = { belge: { ...r, _mak: mak }, mak, tip: D.HAREKET[r.hareket] || kaynak }, ad = (D.URETICI || {})[r.cari] || E.cariAd(r.cari), a = `${ad} · ${o.tip}`; return { k, o, yz: (h, t, borc, x) => ekle(r.tarih, r.no, h, borc ? round2(t * k) : 0, borc ? 0 : round2(t * k), a, kaynak, { ...o, ...x }), cari: (t, borc) => ekle(r.tarih, r.no, r.cari, borc ? round2(t * k) : 0, borc ? 0 : round2(t * k), a, kaynak, { ...o, para: r.para || 'TRY', kur: k, vade: r.tarih, key: `${mak}${r.id}`, db: borc ? t : 0, da: borc ? 0 : t }) }; };
    if (MU) tam(MU).filter((r) => r.durum !== 'İptal').forEach((r) => {
      const c = MU.calc(r), ters = r.hareket === 'MM-110', { k, yz, cari } = makbuz(r, 'M', 'Müstahsil', MU), ks = [['360 01 003', c.stopaj], ['361 01 001', c.bagkur], ['336 01 001', c.borsa], ['360 01 004', c.fon]].map(([h, t]) => [h, round2(t * k)]).filter(([, t]) => t), ode = round2(c.odenecek * k), yv = round2((r.yuv || 0) * k), mal = round2(ode - yv + ks.reduce((t, x) => t + x[1], 0));
      G.mal({ ...r, lines: r.lines.map((x) => ({ ...x, code: x.tip === 'Hizmet' ? `_${x.code}` : x.code })) }, 'alis', mal).forEach(([h, t]) => yz(h, t / k, !ters)); ks.forEach(([h, t]) => yz(h, t / k, ters)); if (yv) yz(yv > 0 ? '659 01 001' : '649 01 001', Math.abs(yv) / k, yv > 0 !== ters); cari(c.odenecek, ters);
    });
    // Serbest meslek makbuzu: tahsil edilecek tutar cariye, müşterinin kestiği stopaj 193'e borç; gelir ve KDV alacak
    if (SM) tam(SM).filter((r) => r.durum !== 'İptal').forEach((r) => {
      const c = SM.calc(r), { k, yz, cari } = makbuz(r, 'S', 'SM Makbuzu', SM), t = (n) => round2(n * k), yv = t(r.yuv || 0), gelir = round2(t(c.tahsil) + t(c.stopaj) - t(c.kdv) - yv), o = SM.rateOf('kdv', r.kdv);
      cari(c.tahsil, true); if (c.stopaj) yz('193 01 001', c.stopaj, true); G.mal({ ...r, lines: r.lines.map((x) => ({ ...x, code: x.tip === 'Muhasebe' ? x.code : '600 05 001' })) }, 'satis', gelir).forEach(([h, x]) => yz(h, x / k, false)); if (c.kdv) G.kdv({ lines: [{ kdv: o, tutar: 1 }] }, 'satis', t(c.kdv)).forEach(([h, x]) => yz(h, x / k, false)); if (yv) yz(yv > 0 ? '649 01 001' : '659 01 001', Math.abs(yv) / k, yv < 0);
    });
    const KB = new Map([...kasalar().map((x) => [x.kod, { ...x, kn: 'Kasa' }]), ...bankalar().map((x) => [x.kod, { ...x, kn: 'Banka' }])]);
    fisler().forEach((r) => { const kn = r.kaynak !== 'Elle' ? r.kaynak : (r.lines.map((x) => KB.get(x.hesap)).find(Boolean) || { kn: 'Mahsup' }).kn; r.lines.forEach((x, i) => { const h = KB.get(x.hesap), k = x.kur || 1; ekle(r.tarih, r.no, h ? h.muh : x.hesap, x.b * k, x.a * k, x.acik || r.acik, kn, { hesap: x.hesap, tip: r.tip, fis: r.id, key: `${typeof r.id === 'number' ? 'F' : ''}${r.id}:${i}`, para: x.para || 'TRY', kur: k, db: x.kf ? 0 : x.b, da: x.kf ? 0 : x.a, vade: x.vade || r.tarih, nakit: x.nakit, km: x.km, ...(r.devir ? { devir: true } : {}), ...(r.konu ? { konu: r.konu } : {}) }); }); });
    // Stok maliyet fişleri (js/ekran-maliyet.js)
    read('girus.stokMuh', []).forEach((r) => r.satir.forEach((x) => ekle(r.tarih, r.no, x.hesap, x.borc, x.alacak, r.acik, r.kaynak, { tip: 'Maliyet Fişi', stokFis: r.no })));
    onbellek = l.sort((a, b) => a.tarih.localeCompare(b.tarih) || a.id - b.id); setTimeout(sifirla); return onbellek;
  }
  // Üst hesap, alt hesaplarının hareketlerini kapsar
  const altinda = (ust, kod) => kod === ust || kod.startsWith(ust + ' ') || (/^\d{1,2}$/.test(ust) && kod.startsWith(ust));
  // Kasa ya da banka hesabının kendi parasındaki hareketleri
  function hareket(kod) { const m = new Map(fisler().map((f) => [String(f.id), f])); return yevmiye().filter((h) => h.hesap === kod && !h.devir && (h.db || h.da)).map((h) => { const f = m.get(String(h.fis)), k = f.lines.filter((x) => x.hesap !== kod); return { id: h.key, fis: h.fis, tarih: h.tarih, no: h.no, tur: h.tip, karsi: k.length ? k[0].hesap : '', borc: h.db, alacak: h.da, acik: h.acik, kaynak: f.kaynak }; }); }
  const bakiye = (kod) => round2(hareket(kod).reduce((s, h) => s + h.borc - h.alacak, 0));
  const cariHareket = (cari, once) => yevmiye().filter((h) => h.kod === cari && !h.devir && (!once || h.tarih <= once));
  // Carinin para birimi bazında bakiyesi: { TRY: { d, tl }, … }
  const cariBakiye = (cari, once) => { const m = {}; cariHareket(cari, once).forEach((h) => { const x = (m[h.para] = m[h.para] || { d: 0, tl: 0 }); x.d = round2(x.d + h.db - h.da); x.tl = round2(x.tl + h.borc - h.alacak); }); return m; };
  const cariTl = (cari, once) => round2(cariHareket(cari, once).reduce((s, h) => s + h.borc - h.alacak, 0));

  /* ---------- Eşleme (fatura ↔ tahsilat/ödeme) ----------
     { id, cari, b: borç satırı, a: alacak satırı, tl, tarih } — açık kalan, satır tutarından eşlenen düşülerek bulunur */
  const EK1 = 'girus.finansEsleme.v1', esLoad = () => read(EK1, []), esSave = (l) => write(EK1, l);
  const eslenen = () => { const m = {}; esLoad().forEach((e) => { m[e.b] = round2((m[e.b] || 0) + e.tl); m[e.a] = round2((m[e.a] || 0) + (e.tla ?? e.tl)); }); return m; };
  // Açık satırlar: kalan TL ve belge parasında
  function acikSatir(cari) { const m = eslenen(); return cariHareket(cari).map((h) => { const t = h.borc || h.alacak, e = Math.min(t, m[h.key] || 0), k = round2(t - e); return { ...h, yon: h.borc ? 'B' : 'A', tutar: t, eslenen: e, kalan: k, dkalan: round2(k / (h.kur || 1)) }; }); }
  // Eşleme yapılmamışsa en eski belgeden başlayarak kapatır; vade raporları bunu kullanır
  function yaslandir(cari, once) { const l = acikSatir(cari).filter((h) => !once || h.tarih <= once), B = l.filter((h) => h.yon === 'B' && h.kalan > 0).sort((a, b) => a.vade.localeCompare(b.vade)), A = l.filter((h) => h.yon === 'A' && h.kalan > 0).sort((a, b) => a.vade.localeCompare(b.vade)), kap = []; let i = 0, j = 0; B.forEach((x) => { x.k = x.kalan; }); A.forEach((x) => { x.k = x.kalan; }); while (i < B.length && j < A.length) { const t = Math.min(B[i].k, A[j].k); kap.push({ b: B[i], a: A[j], tl: round2(t) }); B[i].k = round2(B[i].k - t); A[j].k = round2(A[j].k - t); if (B[i].k <= 0) i += 1; if (A[j] && A[j].k <= 0) j += 1; } return { acikB: B.filter((x) => x.k > 0), acikA: A.filter((x) => x.k > 0), kap }; }

  // Ödeme planının belge tarihine göre vadeleri. tip 'ay': ayın belirli gününde tek ödeme (izAy: kaç ay sonra, izGun: ayın günü; ay kısaysa son günü)
  function planVadeler(p, tarih) {
    const t0 = new Date(`${tarih}T12:00:00`), gunSay = (d) => Math.round((d - t0) / 864e5);
    if (p.tip === 'ay') { const f = (n) => { const y1 = t0.getFullYear(), m = t0.getMonth() + n; return new Date(y1, m, Math.min(+p.izGun || 1, new Date(y1, m + 1, 0).getDate()), 12); }; let d = f(+p.izAy || 0); if (d < t0) d = f((+p.izAy || 0) + 1); return [{ tarih: O.iso(d), gun: gunSay(d), oran: 100 }]; }
    return p.satir.map((s) => { const d = new Date(t0); d.setDate(d.getDate() + (+s.gun || 0)); return { tarih: O.iso(d), gun: +s.gun || 0, oran: +s.oran }; }).sort((a, b) => a.gun - b.gun);
  }
  // Fatura ile ödeme hangi tutarla kapanır: 'belge' (kendi parası) ya da 'TL'
  const esTip = (cari) => ((T.load('cari').find((c) => c.kod === cari) || {}).eslTip === 'TL' ? 'TL' : 'belge');

  // Cari riski (TL): açık hesap, bekleyen çek/senet, faturalanmamış irsaliye, açık sipariş; tanımlı limitle birlikte
  function risk(cari) {
    const poz = new Set(T.load('poz').filter((p) => p.risk && p.yon === 'Alınan').map((p) => p.kod)), bugun = O.today(), SP = window.SIPARIS, kr = (r) => r.kur || 1;
    const bek = cekLoad().filter((k) => k.giris === cari && poz.has(sonPoz(k).kod) && !(sonPoz(k).kod === 'CIR' && k.vade < bugun)), top = (l) => round2(l.reduce((t, k) => t + k.tutar * kr(k), 0));
    const acik = Math.max(0, cariTl(cari)), cek = top(bek), irs = round2(tam(I).filter((r) => r.cari === cari && r.durum === 'İrsaliye' && !/IRS-(105|201|205)/.test(r.hareket)).reduce((t, r) => t + I.total(r) * kr(r) * 1.2, 0)), sip = SP ? round2(tam(SP).filter((r) => r.cari === cari && r.durum === 'Açık').reduce((t, r) => t + SP.kalanTutar(r) * kr(r), 0)) : 0;
    const l = T.load('riskLimit').find((x) => x.aktif !== false && x.cari === cari), k = l ? KUR[l.para] : 0;
    return { acik, cek, irs, sip, ciro: top(bek.filter((c) => c.keside === 'Ciro')), sahsi: top(bek.filter((c) => c.keside !== 'Ciro' && c.tur === 'Çek')), senet: top(bek.filter((c) => c.tur === 'Senet')), kars: top(cekLoad().filter((c) => c.giris === cari && sonPoz(c).kod === 'KRS')), limit: l ? { top: round2(l.limit * k), acik: round2((l.acikLimit || 0) * k), cek: round2((l.cekLimit || 0) * k), sahsi: round2((l.sahsiLimit || 0) * k), ciro: round2((l.ciroLimit || 0) * k), senet: round2((l.senetLimit || 0) * k), sipYok: !!l.sipYok, davranis: l.davranis } : null };
  }
  // Limitle karşılaştırılan tutarlar. Açık hesap = cari borcu + faturalanmamış irsaliye + açık sipariş; tutar limite ulaşınca aşılmış sayılır
  function riskDurum(cari, yeni = 0, sipHaric) {
    const r = risk(cari), L = r.limit, acik = round2(r.acik + r.irs + (sipHaric || (L && L.sipYok) ? 0 : r.sip) + yeni), top = round2(acik + r.cek);
    const asan = L ? [['Toplam risk', top, L.top], ['Açık hesap', acik, L.acik], ['Çek/senet', r.cek, L.cek], ['Müşteri çeki', r.sahsi, L.sahsi], ['Ciro çeki', r.ciro, L.ciro], ['Senet', r.senet, L.senet]].filter(([, t, l]) => l > 0 && t >= l) : [];
    return { ...r, acikTop: acik, top, asan };
  }
  // Belge kaydında risk denetimi. yeni: belgenin riske eklediği TL (daha önce riske girmiş kısmı düşülmüş)
  function riskKontrol(cari, yeni, tur) {
    if (!cari || !(yeni > 0) || !T.param || !T.param(`risk.${tur}`)) return null;
    const r = riskDurum(cari, yeni > 0.01 ? yeni : 0); if (!r.limit || r.limit.davranis === 'Kontrol etme' || !r.asan.length) return null;
    const [ad, t, l] = r.asan[0]; return { davranis: r.limit.davranis, mesaj: `${ad} limiti aşılıyor: bu belgeyle ${O.money(t)}, limit ${O.money(l)}` };
  }

  /* ---------- Muhasebe fişleri, kilit ve madde numarası ----------
     Fiş, aynı belgeden doğan yevmiye satırlarının toplamıdır. */
  const KL = 'girus.muhKilit.v1', MN = 'girus.maddeNo.v1', kilit = () => read(KL, { tarih: '', fis: {} }), kilitYaz = (k) => write(KL, k), madde = () => read(MN, {}), maddeYaz = (m) => write(MN, m);
  // Satırın kaynağı olan belgenin sayfası
  const belgeYol = (h) => (h.belge._mak === 'M' ? `mustahsil.html?id=${h.belge.id}&mod=incele` : h.belge._mak === 'S' ? `sm-makbuz.html?id=${h.belge.id}&mod=incele` : `fatura.html?sec=${h.belge.id}`);
  const fisKey = (h) => (h.belge ? `${h.mak || 'B'}${h.belge.id}` : h.fis !== undefined ? `F${h.fis}` : `S${h.no}`);
  function muhFis() { const m = new Map(), K = kilit(), M = madde(); yevmiye().forEach((h) => { const id = fisKey(h); let x = m.get(id); if (!x) { x = { id, no: h.no, tarih: h.tarih, isyeri: 'ZDTEST', kaynak: h.kaynak, tip: h.tip || 'Mahsup', acik: h.acik, borc: 0, alacak: 0, lines: [], konu: h.konu, devir: h.devir, madde: M[id] || '', kilit: K.fis[id] || (K.tarih && h.tarih <= K.tarih ? 'Dönem kilidi' : ''), fis: h.fis, belge: h.belge, mak: h.mak }; m.set(id, x); } x.borc = round2(x.borc + h.borc); x.alacak = round2(x.alacak + h.alacak); x.lines.push(h); }); return [...m.values()]; }
  // Kilitli ya da defteri numaralanmış fiş değiştirilemez
  function kilitNeden(id, tarih) { const K = kilit(); return K.fis[id] ? 'Fiş kilitli' : K.tarih && tarih <= K.tarih ? `${O.fmtDate(K.tarih)} ve öncesi muhasebede kilitli` : madde()[id] ? 'Fişe yevmiye madde numarası verilmiş' : ''; }
  // Firma Hesap Planı kuralları: kâr merkezi zorunluluğu ve hesap kilit tarihi. Uygunsa boş döner
  function hesapKural(hesap, tarih, km) { const h = hesapBul(hesap), kod = h ? h.muh : hesap, r = T.load('firmaPlan').find((x) => x.aktif !== false && x.hesap === kod); if (T.firma && T.firma().kmZor && /^[67]/.test(kod || '') && !km) return `${kod} hesabında kar merkezi zorunlu (firma tanımı)`; if (!r) return ''; return r.kilitT && tarih > r.kilitT ? `${kod} hesabı ${O.fmtDate(r.kilitT)} sonrası için kilitli` : r.kmZor && !km ? `${kod} hesabı kâr merkezi ister` : ''; }
  const kmIster = (hesap) => T.load('firmaPlan').some((x) => x.aktif !== false && x.kmZor && x.hesap === hesap);
  window.FINANS = { get KASA() { return kasalar(); }, get BANKA() { return bankalar(); }, get CEK() { return cekLoad(); }, KUR, TIP, hareket, bakiye, hesapAd, hesapBul, POZ, PLAN, yevmiye, altinda, get KM() { return T.ops('karMerkezi', true); }, planTip, planEsitle, muhFis, kilit, kilitYaz, madde, maddeYaz, kilitNeden, sifirla, fisler, fis: { load: fisLoad, save: fisSave, ekle: fisEkle, guncelle: fisGuncelle, sil: fisSil, nextNo: fisNo }, cek: { load: cekLoad, save: cekSave, sonPoz, portfoyNo, bordro, bordrolar: borLoad, bordroNeden, bordroSil }, kredi: { load: krediLoad, save: krediSave, taksitler }, esleme: { load: esLoad, save: esSave }, acikSatir, yaslandir, cariHareket, cariBakiye, cariTl, belgeYol, malHesap, smmHesap, hesapKural, kmIster, planVadeler, esTip, risk, riskDurum, riskKontrol, cariEsitle, temEsitle };
  if (T.raporSuz) T.raporSuz();
})();
